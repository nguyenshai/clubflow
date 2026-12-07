import express from 'express';
import { withTransaction } from '../db/transaction.js';
import { sendError } from '../errors.js';
import { createAuthenticate } from '../middleware/auth.js';
import { bodyOf } from '../validate.js';
import {
  buildScheduleResponse,
  confirmScheduleInDb,
  findActiveCampaign,
  findSetupRow,
  listCampaignApplications,
  markScheduleSaved,
  persistAssignmentAndConflicts,
  readAllRoomsAndInterviewers,
  readGenerationContext,
  readScheduleItems,
  saveGeneratedSchedule,
} from '../data/schedule.js';
import {
  dateOf,
  dayInVietnam,
  formatScheduleCsv,
  generateDraftAssignments,
  recomputeConflicts,
  slotsFromParams,
  timeOf,
  validateAssignmentInput,
  validateScheduleParams,
} from '../services/schedule-rules.js';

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

export function createScheduleRouter({ pool, jwtSecret }) {
  if (!pool || typeof pool.query !== 'function') {
    throw new Error('A database pool is required.');
  }

  const router = express.Router();
  const authenticate = createAuthenticate({ jwtSecret });
  const execOnly = allowRoles(['executive']);

  router.get(
    '/schedule',
    authenticate,
    allowRoles(['executive'], 'Only the Executive can view the schedule.'),
    async (req, res) => {
      const campaign = await findActiveCampaign(pool);
      if (!campaign) {
        return res.status(200).json({ schedule: await buildScheduleResponse(pool, null, null) });
      }
      const setupRow = await findSetupRow(pool, campaign.id);
      const schedule = await buildScheduleResponse(pool, campaign.id, setupRow);
      return res.status(200).json({ schedule });
    },
  );

  router.post('/schedule/generate', authenticate, execOnly, async (req, res) => {
    if (req.body !== undefined && (req.body === null || typeof req.body !== 'object' || Array.isArray(req.body))) {
      return sendError(res, 400, 'VALIDATION', INVALID_FIELDS_MESSAGE);
    }
    const rawBody = bodyOf(req);

    const outcome = await withTransaction(pool, async (client) => {
      const campaign = await findActiveCampaign(client, true);
      if (!campaign) {
        return { error: { status: 404, code: 'NOT_FOUND', message: 'No active campaign or interview setup.' } };
      }
      const setupRow = await findSetupRow(client, campaign.id, true);
      if (!setupRow) {
        return { error: { status: 404, code: 'NOT_FOUND', message: 'No active campaign or interview setup.' } };
      }
      if (setupRow.schedule_status === 'confirmed') {
        return {
          error: {
            status: 409,
            code: 'SCHEDULE_CONFIRMED',
            message: 'The schedule is confirmed and read-only.',
          },
        };
      }
      if (campaign.status !== 'closed') {
        return {
          error: {
            status: 409,
            code: 'CAMPAIGN_NOT_CLOSED',
            message: 'Close applications before generating the schedule.',
          },
        };
      }

      const params = {
        interviewDate: rawBody.interviewDate !== undefined ? rawBody.interviewDate : dateOf(setupRow.interview_date),
        windowStart: rawBody.windowStart !== undefined ? rawBody.windowStart : timeOf(setupRow.window_start),
        windowEnd: rawBody.windowEnd !== undefined ? rawBody.windowEnd : timeOf(setupRow.window_end),
        slotDuration: rawBody.slotDuration !== undefined ? rawBody.slotDuration : setupRow.slot_duration_minutes,
      };

      const fields = validateScheduleParams(params, dayInVietnam(campaign.closes_at), rawBody);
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

      const slots = slotsFromParams(params);
      const { setupRooms, interviewers, applications, availabilityByAppId } = await readGenerationContext(
        client,
        campaign.id,
      );
      const shortlistedApps = applications.filter((app) => app.status === 'shortlisted');

      const items = generateDraftAssignments({
        shortlistedApps,
        availabilityByAppId,
        setupRooms,
        interviewers,
        slots,
      });

      await saveGeneratedSchedule(client, campaign.id, params, slots, items);
      const updatedSetup = await findSetupRow(client, campaign.id);
      const schedule = await buildScheduleResponse(client, campaign.id, updatedSetup);
      return { schedule };
    });

    if (outcome.error) {
      const { status, code, message, fields, details } = outcome.error;
      return sendError(res, status, code, message, fields, details);
    }
    return res.status(200).json({ schedule: outcome.schedule });
  });

  async function handleInterviewAssignment(req, res, requireConflict) {
    const body = bodyOf(req);
    const outcome = await withTransaction(pool, async (client) => {
      const campaign = await findActiveCampaign(client, true);
      if (!campaign) {
        return { error: { status: 404, code: 'NOT_FOUND', message: 'Interview not found.' } };
      }
      const setupRow = await findSetupRow(client, campaign.id, true);
      if (setupRow?.schedule_status === 'confirmed') {
        return {
          error: {
            status: 409,
            code: 'SCHEDULE_CONFIRMED',
            message: 'The schedule is confirmed and read-only.',
          },
        };
      }
      if (!setupRow || setupRow.schedule_status === 'none') {
        return { error: { status: 404, code: 'NOT_FOUND', message: 'Interview not found.' } };
      }

      const items = await readScheduleItems(client, campaign.id, setupRow);
      const target = items.find((item) => item.id === req.params.id);
      if (!target) {
        return { error: { status: 404, code: 'NOT_FOUND', message: 'Interview not found.' } };
      }
      if (requireConflict && target.state !== 'conflict') {
        return {
          error: {
            status: 409,
            code: 'NOT_A_CONFLICT',
            message: 'This interview does not have a conflict to resolve.',
          },
        };
      }

      const scheduleSlots = slotsFromParams({
        interviewDate: dateOf(setupRow.interview_date),
        windowStart: timeOf(setupRow.window_start),
        windowEnd: timeOf(setupRow.window_end),
        slotDuration: setupRow.slot_duration_minutes,
      });
      const { rooms, interviewers } = await readAllRoomsAndInterviewers(client);

      const fields = validateAssignmentInput(
        body,
        new Set(scheduleSlots.map((slot) => slot.id)),
        new Set(rooms.map((room) => room.id)),
        new Set(interviewers.map((interviewer) => interviewer.id)),
      );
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

      const chosenSlot = scheduleSlots.find((slot) => slot.id === body.slotId);
      const chosenRoom = rooms.find((room) => room.id === body.roomId);
      const chosenInterviewer = interviewers.find((iv) => iv.id === body.interviewerId);

      target.slotId = chosenSlot.id;
      target.start = chosenSlot.start;
      target.end = chosenSlot.end;
      target.room = { id: chosenRoom.id, name: chosenRoom.name };
      target.interviewer = { id: chosenInterviewer.id, name: chosenInterviewer.name };
      target.reason = null;
      target.state = 'proposed';

      recomputeConflicts(items, false);
      await persistAssignmentAndConflicts(
        client,
        target.id,
        { slotId: chosenSlot.id, roomId: chosenRoom.id, interviewerId: chosenInterviewer.id },
        items,
      );

      return { interview: target };
    });

    if (outcome.error) {
      const { status, code, message, fields, details } = outcome.error;
      return sendError(res, status, code, message, fields, details);
    }
    return res.status(200).json({ interview: outcome.interview });
  }

  router.put('/interviews/:id', authenticate, execOnly, (req, res) => handleInterviewAssignment(req, res, false));

  router.post('/interviews/:id/resolve', authenticate, execOnly, (req, res) =>
    handleInterviewAssignment(req, res, true),
  );

  router.post('/schedule/save', authenticate, execOnly, async (req, res) => {
    const outcome = await withTransaction(pool, async (client) => {
      const campaign = await findActiveCampaign(client, true);
      const setupRow = campaign ? await findSetupRow(client, campaign.id, true) : null;
      if (setupRow?.schedule_status === 'confirmed') {
        return {
          error: {
            status: 409,
            code: 'SCHEDULE_CONFIRMED',
            message: 'The schedule is confirmed and read-only.',
          },
        };
      }
      if (!campaign || !setupRow || setupRow.schedule_status === 'none') {
        return {
          error: {
            status: 409,
            code: 'NO_SCHEDULE',
            message: 'Generate a schedule draft first.',
          },
        };
      }

      const savedAt = new Date();
      await markScheduleSaved(client, campaign.id, savedAt);
      const updatedSetup = await findSetupRow(client, campaign.id);
      const schedule = await buildScheduleResponse(client, campaign.id, updatedSetup);
      return { schedule };
    });

    if (outcome.error) {
      const { status, code, message, fields, details } = outcome.error;
      return sendError(res, status, code, message, fields, details);
    }
    return res.status(200).json({ schedule: outcome.schedule });
  });

  router.get('/schedule/export', authenticate, execOnly, async (req, res) => {
    const campaign = await findActiveCampaign(pool);
    const setupRow = campaign ? await findSetupRow(pool, campaign.id) : null;
    const items = campaign ? await readScheduleItems(pool, campaign.id, setupRow) : [];
    const csv = formatScheduleCsv(items);

    res.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="schedule.csv"',
    });
    return res.status(200).send(Buffer.from(csv, 'utf8'));
  });

  router.post('/schedule/confirm', authenticate, execOnly, async (req, res) => {
    const outcome = await withTransaction(pool, async (client) => {
      const campaign = await findActiveCampaign(client, true);
      const setupRow = campaign ? await findSetupRow(client, campaign.id, true) : null;

      if (setupRow?.schedule_status === 'confirmed') {
        return {
          error: {
            status: 409,
            code: 'SCHEDULE_CONFIRMED',
            message: 'The schedule is already confirmed.',
          },
        };
      }
      if (!campaign || campaign.status !== 'closed') {
        return {
          error: {
            status: 409,
            code: 'CAMPAIGN_NOT_CLOSED',
            message: 'Close applications before confirming the schedule.',
          },
        };
      }
      if (!setupRow || setupRow.schedule_status === 'none') {
        return {
          error: {
            status: 409,
            code: 'NO_SCHEDULE',
            message: 'Generate a schedule draft first.',
          },
        };
      }

      const [items, allApplications] = await Promise.all([
        readScheduleItems(client, campaign.id, setupRow),
        listCampaignApplications(client, campaign.id),
      ]);

      const scheduledAppIds = new Set(items.map((item) => item.applicationId));
      const missingShortlisted = allApplications
        .filter((app) => app.status === 'shortlisted' && !scheduledAppIds.has(app.id))
        .map((app) => app.id);

      const unassigned = [
        ...items.filter((item) => item.state === 'unassigned').map((item) => item.applicationId),
        ...missingShortlisted,
      ];
      const conflict = items.filter((item) => item.state === 'conflict').map((item) => item.applicationId);
      const unreviewed = allApplications.filter((app) => app.status === 'submitted').map((app) => app.id);

      if (unassigned.length > 0 || conflict.length > 0 || unreviewed.length > 0) {
        return {
          error: {
            status: 409,
            code: 'SCHEDULE_INCOMPLETE',
            message:
              'Cannot confirm schedule until all conflicts, unassigned rows and unreviewed applications are resolved.',
            details: { unassigned, conflict, unreviewed },
          },
        };
      }

      const confirmedAt = new Date();
      await confirmScheduleInDb(client, campaign.id, confirmedAt, items, dateOf(setupRow.interview_date));
      const updatedSetup = await findSetupRow(client, campaign.id);
      const schedule = await buildScheduleResponse(client, campaign.id, updatedSetup);
      return { schedule };
    });

    if (outcome.error) {
      const { status, code, message, fields, details } = outcome.error;
      return sendError(res, status, code, message, fields, details);
    }
    return res.status(200).json({ schedule: outcome.schedule });
  });

  router.get(
    '/interviews',
    authenticate,
    allowRoles(['interviewer', 'applicant'], 'Only interviewers and applicants can read their interviews.'),
    async (req, res) => {
      const campaign = await findActiveCampaign(pool);
      if (!campaign) return res.status(200).json({ items: [] });
      const setupRow = await findSetupRow(pool, campaign.id);
      if (!setupRow || setupRow.schedule_status !== 'confirmed') {
        return res.status(200).json({ items: [] });
      }

      const allItems = await readScheduleItems(pool, campaign.id, setupRow);
      const mine = allItems
        .filter((item) =>
          req.user.role === 'interviewer' ? item.interviewer?.id === req.user.id : item.applicant?.id === req.user.id,
        )
        .sort((a, b) => (a.start ?? '').localeCompare(b.start ?? '') || a.id.localeCompare(b.id));

      return res.status(200).json({ items: mine });
    },
  );

  return router;
}
