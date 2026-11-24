// Calls for the applications screens (C5, C6, C7). Paths and bodies follow docs/api/04-applications.md.
// apiFetch (team decision P7) adds the Bearer token, sends a FormData as is and an object as JSON,
// and throws ApiError { status, code, message, fields, details } for any error answer.
import { apiFetch } from '../../api/client.js';

export { applicationsListPath, applicationsExportPath } from './reviewQuery.js';

export const applicationPath = (id) => `/api/applications/${encodeURIComponent(id)}`;
export const myApplicationsPath = '/api/me/applications';
export const myApplicationPath = (id) => `/api/me/applications/${encodeURIComponent(id)}`;

/** POST /api/applications (multipart) → { application } */
export const submitApplication = (formData, signal) => apiFetch('/api/applications', { method: 'POST', body: formData, signal });

/** GET /api/applications/:id/cv → Blob (application/pdf) */
export const getApplicationCv = (id, signal) => apiFetch(`${applicationPath(id)}/cv`, { responseType: 'blob', signal });

/** GET /api/applications/export?… → Blob (text/csv) */
export const exportApplicationsCsv = (path, signal) => apiFetch(path, { responseType: 'blob', signal });

/** PUT /api/applications/:id/note → { application } */
export const saveNote = (id, note) => apiFetch(`${applicationPath(id)}/note`, { method: 'PUT', body: { note } });

/** POST /api/applications/:id/decision → { application }; status is 'shortlisted' or 'rejected' */
export const decide = (id, status) => apiFetch(`${applicationPath(id)}/decision`, { method: 'POST', body: { status } });
