import express from 'express';
import { withTransaction } from '../db/transaction.js';
import { sendError } from '../errors.js';
import { createAuthenticate } from '../middleware/auth.js';
import { bodyOf } from '../validate.js';
import {
  buildApplicationExecView,
  findApplicationRow,
  findAssessmentByInterviewId,
  findInterviewWithSetup,
  findResultRow,
  findSetupRow,
  insertAssessment,
  listApplicantNotifications,
  publishApplicationResultInDb,
  upsertApplicationResult,
} from '../data/schedule.js';
import { validateAssessmentInput, validateResultDecision } from '../services/schedule-rules.js';

const INVALID_FIELDS_MESSAGE = 'Some fields are invalid.';

function allowRoles(allowedRoles, forbiddenMessage = 'You do not have permission to access this resource.') {
  return (req, res, next) => {
    if (!req.user) return sendError(res, 401, 'UNAUTHENTICATED', 'Sign in first.');
    if (!allowedRoles.includes(req.user.role)) {
      return sendError(res, 403, 'FORBIDDEN', forbiddenMessage);
    }
    return next();
  };
}

export function createAssessmentsRouter({ pool, jwtSecret }) {
  if (!pool || typeof pool.query !== 'function') {
    throw new Error('A database pool is required.');
  }

  const router = express.Router();
  const authenticate = createAuthenticate({ jwtSecret });
  const execOnly = allowRoles(['executive']);

  router.post(
    '/interviews/:id/assessment',
    authenticate,
    allowRoles(['interviewer'], 'Only assigned interviewers can submit an assessment.'),
    async (req, res) => {
      const body = bodyOf(req);
      const outcome = await withTransaction(pool, async (client) => {
        const iv = await findInterviewWithSetup(client, req.params.id, true);
        if (!iv) {
          return { error: { status: 404, code: 'NOT_FOUND', message: 'Interview not found.' } };
        }
        if (iv.schedule_status !== 'confirmed') {
          return {
            error: {
              status: 409,
              code: 'SCHEDULE_NOT_CONFIRMED',
              message: 'Confirm the schedule before submitting assessments.',
            },
          };
        }
        if (iv.interviewer_id !== req.user.id) {
          return {
            error: {
              status: 403,
              code: 'FORBIDDEN',
              message: 'You are not assigned to this interview.',
            },
          };
        }

        const existing = await findAssessmentByInterviewId(client, iv.id);
        if (existing) {
          return {
            error: {
              status: 409,
              code: 'ASSESSMENT_EXISTS',
              message: 'An assessment has already been submitted for this interview.',
            },
          };
        }

        const { fields, comments } = validateAssessmentInput(body);
        if (Object.keys(fields).length > 0) {
          return {
            error: {
              status: 400,
              code: 'VALIDATION',
              message: INVALID_FIELDS_MESSAGE,
              fields,
            },
          };
        }

        const submittedAt = new Date();
        await insertAssessment(client, {
          interviewId: iv.id,
          interviewerId: req.user.id,
          score: body.score,
          recommendation: body.recommendation,
          comments,
          submittedAt,
        });
        const assessment = await findAssessmentByInterviewId(client, iv.id);
        return { assessment };
      });

      if (outcome.error) {
        const { status, code, message, fields, details } = outcome.error;
        return sendError(res, status, code, message, fields, details);
      }
      return res.status(201).json({ assessment: outcome.assessment });
    },
  );

  router.get(
    '/interviews/:id/assessment',
    authenticate,
    allowRoles(['executive', 'interviewer'], 'Applicants cannot view interview assessments.'),
    async (req, res) => {
      const iv = await findInterviewWithSetup(pool, req.params.id);
      if (!iv) {
        return sendError(res, 404, 'NOT_FOUND', 'Assessment not found.');
      }
      if (req.user.role === 'interviewer' && iv.interviewer_id !== req.user.id) {
        return sendError(res, 403, 'FORBIDDEN', 'You are not assigned to this interview.');
      }
      const assessment = await findAssessmentByInterviewId(pool, iv.id);
      if (!assessment) {
        return sendError(res, 404, 'NOT_FOUND', 'Assessment not found.');
      }
      return res.status(200).json({ assessment });
    },
  );

  router.put('/applications/:id/result', authenticate, execOnly, async (req, res) => {
    const body = bodyOf(req);
    const outcome = await withTransaction(pool, async (client) => {
      const appRow = await findApplicationRow(client, req.params.id, true);
      if (!appRow) {
        return { error: { status: 404, code: 'NOT_FOUND', message: 'Application not found.' } };
      }

      const setupRow = await findSetupRow(client, appRow.campaign_id);
      if (!setupRow || setupRow.schedule_status !== 'confirmed') {
        return {
          error: {
            status: 409,
            code: 'SCHEDULE_NOT_CONFIRMED',
            message: 'Confirm the schedule before recording results.',
          },
        };
      }
      if (appRow.status !== 'shortlisted') {
        return {
          error: {
            status: 409,
            code: 'APPLICATION_NOT_SHORTLISTED',
            message: 'Only shortlisted applications can receive a final result.',
          },
        };
      }

      const existingResult = await findResultRow(client, appRow.id);
      if (existingResult?.published_at) {
        return {
          error: {
            status: 409,
            code: 'RESULT_ALREADY_PUBLISHED',
            message: 'This result has already been published.',
          },
        };
      }

      const fields = validateResultDecision(body);
      if (Object.keys(fields).length > 0) {
        return {
          error: {
            status: 400,
            code: 'VALIDATION',
            message: INVALID_FIELDS_MESSAGE,
            fields,
          },
        };
      }

      await upsertApplicationResult(client, appRow.id, body.decision);
      const application = await buildApplicationExecView(client, appRow);
      return { application };
    });

    if (outcome.error) {
      const { status, code, message, fields, details } = outcome.error;
      return sendError(res, status, code, message, fields, details);
    }
    return res.status(200).json({ application: outcome.application });
  });

  router.post('/applications/:id/result/publish', authenticate, execOnly, async (req, res) => {
    const outcome = await withTransaction(pool, async (client) => {
      const appRow = await findApplicationRow(client, req.params.id, true);
      if (!appRow) {
        return { error: { status: 404, code: 'NOT_FOUND', message: 'Application not found.' } };
      }

      const existingResult = await findResultRow(client, appRow.id);
      if (!existingResult) {
        return {
          error: {
            status: 409,
            code: 'RESULT_NOT_SET',
            message: 'Record a pass or fail result before publishing.',
          },
        };
      }
      if (existingResult.published_at) {
        return {
          error: {
            status: 409,
            code: 'RESULT_ALREADY_PUBLISHED',
            message: 'This result has already been published.',
          },
        };
      }

      const publishedAt = new Date();
      await publishApplicationResultInDb(client, appRow, existingResult.decision, publishedAt);
      const application = await buildApplicationExecView(client, appRow);
      return { application };
    });

    if (outcome.error) {
      const { status, code, message, fields, details } = outcome.error;
      return sendError(res, status, code, message, fields, details);
    }
    return res.status(200).json({ application: outcome.application });
  });

  router.get(
    '/notifications',
    authenticate,
    allowRoles(['applicant'], 'Only applicants have in-app notifications.'),
    async (req, res) => {
      const items = await listApplicantNotifications(pool, req.user.id);
      return res.status(200).json({ items });
    },
  );

  return router;
}
