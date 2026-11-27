// TEMPORARY stand-in for Hải's client base (decision P7), by Trung, so C6/C7 can run before his base lands.
// Replace with Hải's file; do not build on it.
//
// apiFetch(path, { method, body, signal, responseType }) adds the Bearer token, sends FormData as is and
// an object as JSON, and throws ApiError { status, code, message, fields, details } for every error answer.
// A network failure is status 0, code 'NETWORK'. A 401 also fires 'clubflow:unauthorized' so the app signs out.

export const AUTH_KEY = 'clubflow.auth';

export class ApiError extends Error {
  constructor({ status, code, message, fields = {}, details = {} }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
    this.details = details;
  }
}

const NETWORK_MESSAGE = 'Could not reach the server.';

function readToken() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_KEY) ?? 'null')?.token ?? null;
  } catch {
    return null;
  }
}

export async function apiFetch(path, { method = 'GET', body, signal, responseType = 'json' } = {}) {
  const headers = {};
  const token = readToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(path, { method, headers, body: payload, signal });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiError({ status: 0, code: 'NETWORK', message: NETWORK_MESSAGE });
  }

  if (!res.ok) {
    let err = null;
    try {
      err = (await res.json()).error ?? null;
    } catch {
      err = null;
    }
    if (res.status === 401) window.dispatchEvent(new Event('clubflow:unauthorized'));
    // No error body: the dev proxy answers like this when the mock is not running.
    if (!err) throw new ApiError({ status: res.status >= 500 ? 0 : res.status, code: 'NETWORK', message: NETWORK_MESSAGE });
    throw new ApiError({ status: res.status, code: err.code, message: err.message, fields: err.fields ?? {}, details: err.details ?? {} });
  }

  if (responseType === 'blob') return res.blob();
  if (res.status === 204) return null;
  return res.json();
}
