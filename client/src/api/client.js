// The one place that calls fetch. Relative /api paths only; the token goes in the Authorization header.

export class ApiError extends Error {
  constructor(status, body) {
    const e = body?.error ?? {};
    super(e.message || `Request failed (${status}).`);
    this.name = 'ApiError';
    this.status = status;
    this.code = e.code ?? 'UNKNOWN';
    this.fields = e.fields ?? {}; // { fieldName: message }
    this.details = e.details ?? {};
  }
}

let getToken = () => null;
let onUnauthorized = () => {};

/** AuthContext calls this once so that every request carries the token and a 401 signs the user out. */
export function configureApi(config) {
  getToken = config.getToken ?? getToken;
  onUnauthorized = config.onUnauthorized ?? onUnauthorized;
}

/**
 * api('/api/campaigns/current')
 * api('/api/auth/login', { method: 'POST', body: { email, password } })
 * api('/api/applications', { method: 'POST', form: formData })   // multipart: the browser sets the header
 * Answers the parsed JSON (or a Blob for a file); throws ApiError for any status outside 200-299.
 */
export async function api(path, { method = 'GET', body, form, signal } = {}) {
  if (!path.startsWith('/api/')) throw new Error(`Only relative /api paths are allowed: ${path}`);
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(path, { method, headers, body: payload, signal });
  const isJson = (res.headers.get('content-type') ?? '').includes('application/json');
  const data = isJson ? await res.json().catch(() => null) : res.ok ? await res.blob() : null;
  if (!res.ok) {
    const err = new ApiError(res.status, data);
    if (res.status === 401 && token) onUnauthorized(err);
    throw err;
  }
  return data;
}
