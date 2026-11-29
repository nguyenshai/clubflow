// Calls for the schedule screens (C8, C9) and assigned/own interviews (C10, C6).
// Paths and bodies follow docs/api/05-schedule.md.
import { apiFetch } from '../../api/client.js';

export const schedulePath = '/api/schedule';
export const interviewPath = (id) => `/api/interviews/${encodeURIComponent(id)}`;

/** GET /api/schedule → { schedule } */
export const getSchedule = (signal) => apiFetch(schedulePath, { signal });

/** POST /api/schedule/generate → { schedule } */
export const generateSchedule = (params = {}, signal) =>
  apiFetch(`${schedulePath}/generate`, { method: 'POST', body: params, signal });

/** PUT /api/interviews/:id → { interview } */
export const updateInterview = (id, payload) =>
  apiFetch(interviewPath(id), { method: 'PUT', body: payload });

/** POST /api/interviews/:id/resolve → { interview } */
export const resolveInterview = (id, payload) =>
  apiFetch(`${interviewPath(id)}/resolve`, { method: 'POST', body: payload });

/** POST /api/schedule/save → { schedule } */
export const saveSchedule = () => apiFetch(`${schedulePath}/save`, { method: 'POST' });

/** GET /api/schedule/export → Blob (text/csv) */
export const exportScheduleCsv = (signal) =>
  apiFetch(`${schedulePath}/export`, { responseType: 'blob', signal });

/** POST /api/schedule/confirm → { schedule } */
export const confirmSchedule = () => apiFetch(`${schedulePath}/confirm`, { method: 'POST' });

/** GET /api/interviews → { items } */
export const getMyInterviews = (signal) => apiFetch('/api/interviews', { signal });
