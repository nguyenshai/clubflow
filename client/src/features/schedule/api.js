// Calls for the schedule screens (C8, C9) and assigned/own interviews (C10, C6).
// Paths and bodies follow docs/api/05-schedule.md.
import { api } from '../../api/client.js';

export const schedulePath = '/api/schedule';
export const interviewPath = (id) => `/api/interviews/${encodeURIComponent(id)}`;

/** GET /api/schedule → { schedule } */
export const getSchedule = (signal) => api(schedulePath, { signal });

/** POST /api/schedule/generate → { schedule } */
export const generateSchedule = (params = {}, signal) =>
  api(`${schedulePath}/generate`, { method: 'POST', body: params, signal });

/** PUT /api/interviews/:id → { interview } */
export const updateInterview = (id, payload) =>
  api(interviewPath(id), { method: 'PUT', body: payload });

/** POST /api/interviews/:id/resolve → { interview } */
export const resolveInterview = (id, payload) =>
  api(`${interviewPath(id)}/resolve`, { method: 'POST', body: payload });

/** POST /api/schedule/save → { schedule } */
export const saveSchedule = () => api(`${schedulePath}/save`, { method: 'POST' });

/** GET /api/schedule/export → Blob (text/csv) */
export const exportScheduleCsv = (signal) => api(`${schedulePath}/export`, { signal });

/** POST /api/schedule/confirm → { schedule } */
export const confirmSchedule = () => api(`${schedulePath}/confirm`, { method: 'POST' });

/** GET /api/interviews → { items } */
export const getMyInterviews = (signal) => api('/api/interviews', { signal });
