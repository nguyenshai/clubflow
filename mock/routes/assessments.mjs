// Assessments, results and notifications routes for the ClubFlow mock (C10, C11).
// Contract: docs/api/06-assessments-results.md.
// Node built-in modules only. Each route is { method, path, roles, forbiddenMessage?, handler(ctx) }.
import { error, forbidden, invalid, notFound } from '../lib/errors.mjs';

const EXEC = ['executive'];
const MAX_COMMENTS = 1000;

function nowVietnam() {
  const t = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 19);
  return `${t}+07:00`;
}

function positionOf(db, positionId) {
  const p = db.positions.find((x) => x.id === positionId);
  return p ? { id: p.id, title: p.title, department: p.department } : { id: positionId, title: positionId, department: '' };
}

function execView(db, a) {
  return {
    id: a.id,
    campaignId: a.campaignId,
    applicant: { ...a.applicant },
    position: positionOf(db, a.positionId),
    status: a.status,
    submittedAt: a.submittedAt,
    statement: a.statement,
    availability: [...a.availability],
    cv: { ...a.cv },
    note: a.note,
    interview: a.interview,
    result: a.result,
  };
}

function submitAssessment(ctx) {
  const { db, user } = ctx;
  if (db.schedule?.status !== 'confirmed') {
    return error(409, 'SCHEDULE_NOT_CONFIRMED', 'Assessments open after the schedule is confirmed.');
  }
  const iv = (db.schedule.items ?? []).find((x) => x.id === ctx.params.id);
  if (!iv) return notFound('Interview not found.');
  if (iv.interviewer?.id !== user.id) return forbidden('You are not assigned to this interview.');

  db.assessments ??= [];
  if (db.assessments.some((a) => a.interviewId === iv.id)) {
    return error(409, 'ASSESSMENT_EXISTS', 'An assessment has already been submitted for this interview.');
  }

  const body = ctx.body && typeof ctx.body === 'object' ? ctx.body : {};
  const fields = {};
  if (!Number.isInteger(body.score) || body.score < 1 || body.score > 10) {
    fields.score = 'Score must be a whole number from 1 to 10.';
  }
  if (!['pass', 'fail'].includes(body.recommendation)) {
    fields.recommendation = 'Recommendation must be pass or fail.';
  }
  const comments = typeof body.comments === 'string' ? body.comments.trim() : '';
  if (!comments || comments.length > MAX_COMMENTS) {
    fields.comments = 'Comments are required (1-1000 characters).';
  }
  if (Object.keys(fields).length) return invalid(fields);

  const assessment = {
    id: `AS${String(db.assessments.length + 1).padStart(2, '0')}`,
    interviewId: iv.id,
    applicationId: iv.applicationId,
    interviewer: { id: user.id, name: user.name },
    score: body.score,
    recommendation: body.recommendation,
    comments,
    submittedAt: nowVietnam(),
  };
  db.assessments.push(assessment);
  return { status: 201, body: { assessment } };
}

function getAssessment(ctx) {
  const { db, user } = ctx;
  const iv = (db.schedule?.items ?? []).find((x) => x.id === ctx.params.id);
  if (!iv) return notFound('Assessment not found.');
  if (user.role === 'interviewer' && iv.interviewer?.id !== user.id) {
    return forbidden('You are not assigned to this interview.');
  }
  const assessment = (db.assessments ?? []).find((a) => a.interviewId === iv.id);
  if (!assessment) return notFound('Assessment not found.');
  return { status: 200, body: { assessment } };
}

function setResult(ctx) {
  const { db } = ctx;
  const app = db.applications.find((a) => a.id === ctx.params.id);
  if (!app) return notFound('Application not found.');
  if (db.schedule?.status !== 'confirmed') {
    return error(409, 'SCHEDULE_NOT_CONFIRMED', 'Confirm the schedule before recording results.');
  }
  if (app.status !== 'shortlisted') {
    return error(409, 'APPLICATION_NOT_SHORTLISTED', 'Only shortlisted applications can receive a final result.');
  }
  if (app.result?.publishedAt) {
    return error(409, 'RESULT_ALREADY_PUBLISHED', 'This result has already been published.');
  }
  const decision = ctx.body?.decision;
  if (!['pass', 'fail'].includes(decision)) {
    return invalid({ decision: 'decision must be pass or fail.' });
  }
  app.result = { decision, publishedAt: null };
  return { status: 200, body: { application: execView(db, app) } };
}

function publishResult(ctx) {
  const { db } = ctx;
  const app = db.applications.find((a) => a.id === ctx.params.id);
  if (!app) return notFound('Application not found.');
  if (!app.result) {
    return error(409, 'RESULT_NOT_SET', 'Record a pass or fail result before publishing.');
  }
  if (app.result.publishedAt) {
    return error(409, 'RESULT_ALREADY_PUBLISHED', 'This result has already been published.');
  }

  app.result.publishedAt = nowVietnam();
  const pos = positionOf(db, app.positionId);
  db.notifications ??= [];
  db.notifications.push({
    id: `N${String(db.notifications.length + 1).padStart(2, '0')}`,
    userId: app.applicant.id,
    type: 'result_published',
    applicationId: app.id,
    title: `Result published for ${pos.title}`,
    message: `Your final result for ${pos.title} is ${app.result.decision}.`,
    createdAt: app.result.publishedAt,
  });

  return { status: 200, body: { application: execView(db, app) } };
}

function listNotifications(ctx) {
  const { db, user } = ctx;
  const mine = ctx
    .list(db.notifications ?? [])
    .filter((n) => n.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
    .map(({ id, type, applicationId, title, message, createdAt }) => ({
      id,
      type,
      applicationId,
      title,
      message,
      createdAt,
    }));
  return { status: 200, body: { items: mine } };
}

export const routes = [
  {
    method: 'POST',
    path: '/api/interviews/:id/assessment',
    roles: ['interviewer'],
    forbiddenMessage: 'Only assigned interviewers can submit an assessment.',
    handler: submitAssessment,
  },
  {
    method: 'GET',
    path: '/api/interviews/:id/assessment',
    roles: ['executive', 'interviewer'],
    forbiddenMessage: 'Applicants cannot view interview assessments.',
    handler: getAssessment,
  },
  { method: 'PUT', path: '/api/applications/:id/result', roles: EXEC, handler: setResult },
  { method: 'POST', path: '/api/applications/:id/result/publish', roles: EXEC, handler: publishResult },
  {
    method: 'GET',
    path: '/api/notifications',
    roles: ['applicant'],
    forbiddenMessage: 'Only applicants have in-app notifications.',
    handler: listNotifications,
  },
];

