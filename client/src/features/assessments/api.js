// Calls for interviewer assessments (C10), executive results and notifications (C11).
// Paths and bodies follow docs/api/06-assessments-results.md.
import { apiFetch } from '../../api/client.js';

export const assessmentPath = (interviewId) => `/api/interviews/${encodeURIComponent(interviewId)}/assessment`;
export const resultPath = (applicationId) => `/api/applications/${encodeURIComponent(applicationId)}/result`;

/** POST /api/interviews/:id/assessment → { assessment } */
export const submitAssessment = (interviewId, payload) =>
  apiFetch(assessmentPath(interviewId), { method: 'POST', body: payload });

/** GET /api/interviews/:id/assessment → { assessment } */
export const getAssessment = (interviewId, signal) => apiFetch(assessmentPath(interviewId), { signal });

/** PUT /api/applications/:id/result → { application } */
export const setApplicationResult = (applicationId, decision) =>
  apiFetch(resultPath(applicationId), { method: 'PUT', body: { decision } });

/** POST /api/applications/:id/result/publish → { application } */
export const publishApplicationResult = (applicationId) =>
  apiFetch(`${resultPath(applicationId)}/publish`, { method: 'POST' });

/** GET /api/notifications → { items } */
export const getNotifications = (signal) => apiFetch('/api/notifications', { signal });
