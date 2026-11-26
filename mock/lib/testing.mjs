// Helpers for testing a route handler without a server (node:test, built-in modules only).
// ctx = { params, query, body, form, user, db, mode, list } is the same object server.mjs builds.
import { freshDb } from './db.mjs';
import { findRoute } from './router.mjs';

export { freshDb, findRoute };

export const users = Object.fromEntries(
  freshDb().users.map((u) => [u.key, { id: u.id, name: u.name, role: u.role }]),
);
users.intContent = users['int-content'];
users.intComms = users['int-comms'];

export function makeCtx({ user = null, params = {}, query = {}, body = null, form = null, mode = 'normal', db = freshDb() } = {}) {
  return { params, query, body, form, user, db, mode, list: (arr) => (mode === 'empty' ? [] : arr) };
}

/** Call METHOD /path on `routes`; returns the handler's { status, body, headers }. */
export async function call(routes, method, path, opts = {}) {
  const found = findRoute(routes, method, path);
  if (!found) throw new Error(`no route for ${method} ${path}`);
  return found.route.handler(makeCtx({ ...opts, params: found.params }));
}
