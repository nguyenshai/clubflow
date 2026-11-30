// ClubFlow mock API: `node mock/server.mjs` (Node 18+, built-in modules only, no npm install).
//   PORT       port to listen on (default 3001; 0 = any free port)
//   MOCK_MODE  normal (answers after ~150 ms) | slow (2 s) | error (500 for everything except sign-in) | empty (every list is [])
//   MOCK_SCHEDULE=confirmed  start with the schedule confirmed, to check the read-only state (409 SCHEDULE_CONFIRMED, BR-14)
// Routes live in mock/routes/*.mjs; each module exports `routes`:
//   { method, path, roles?, forbiddenMessage?, handler(ctx) -> { status, body, headers? } }
// `roles` left out means public. The server checks the token (401) and the role (403) before a handler runs.
// ctx = { params, query, body, form, user, db, mode, list }.
import http from 'node:http';
import fs from 'node:fs';
import { freshDb } from './lib/db.mjs';
import { findRoute } from './lib/router.mjs';
import { error, forbidden, notFound, serverError, unauthenticated, invalid } from './lib/errors.mjs';

// PORT=0 asks the system for a free port (the tests do this, so test files never share a port).
const PORT = process.env.PORT ? Number(process.env.PORT) : 3001;
const MODES = ['normal', 'slow', 'error', 'empty'];
const MODE = MODES.includes(process.env.MOCK_MODE) ? process.env.MOCK_MODE : 'normal';
const DELAY = MODE === 'slow' ? 2000 : 150;

const db = freshDb(); // starts over when the mock restarts
if (process.env.MOCK_SCHEDULE === 'confirmed') db.schedule = { status: 'confirmed' };

async function loadRoutes() {
  const dir = new URL('./routes/', import.meta.url);
  const all = [];
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.mjs')).sort()) {
    const mod = await import(new URL(file, dir));
    all.push(...(mod.routes ?? []));
  }
  return all;
}
const routes = await loadRoutes();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

/** JSON -> body, multipart/form-data -> form (a FormData), anything else -> neither. */
async function parseBody(req, buf) {
  const type = req.headers['content-type'] ?? '';
  if (buf.length === 0) return { body: null, form: null };
  try {
    if (type.includes('application/json')) return { body: JSON.parse(buf.toString('utf8')), form: null };
    if (type.includes('multipart/form-data')) {
      return { body: null, form: await new Response(buf, { headers: { 'content-type': type } }).formData() };
    }
  } catch {
    return { bad: true };
  }
  return { body: null, form: null };
}

function whoIs(req) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const u = token.startsWith('token-') ? db.users.find((x) => `token-${x.id}` === token) : null;
  return u ? { id: u.id, name: u.name, role: u.role } : null;
}

async function answer(req, url) {
  const method = req.method;
  const isLogin = method === 'POST' && url.pathname === '/api/auth/login';
  if (MODE === 'error' && !isLogin) return serverError();
  const found = findRoute(routes, method, url.pathname);
  if (!found) return notFound('No such endpoint.');
  const { route, params } = found;
  const user = whoIs(req);
  if (route.roles) {
    if (!user) return unauthenticated();
    if (!route.roles.includes(user.role)) return forbidden(route.forbiddenMessage);
  }
  const buf = await readBody(req);
  const parsed = await parseBody(req, buf);
  if (parsed.bad) return invalid({}, 'The request body could not be read.');
  const ctx = {
    params,
    query: Object.fromEntries(url.searchParams),
    body: parsed.body,
    form: parsed.form,
    user,
    db,
    mode: MODE,
    list: (arr) => (MODE === 'empty' ? [] : arr),
  };
  return route.handler(ctx);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let result;
  try {
    await sleep(DELAY);
    result = await answer(req, url);
  } catch (err) {
    console.error(err);
    result = serverError();
  }
  const headers = { 'Cache-Control': 'no-store', ...(result.headers ?? {}) };
  let payload = result.body;
  if (payload === undefined || payload === null) payload = Buffer.alloc(0);
  else if (!Buffer.isBuffer(payload)) {
    payload = Buffer.from(JSON.stringify(payload));
    headers['Content-Type'] ??= 'application/json; charset=utf-8';
  }
  try {
    res.writeHead(result.status, headers);
  } catch (err) {
    // A header Node refuses (e.g. a character it cannot send) must not stop the mock for everyone.
    console.error(err);
    result = serverError();
    payload = Buffer.from(JSON.stringify(result.body));
    res.writeHead(result.status, { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8' });
  }
  res.end(payload);
  console.log(`${req.method} ${req.url} ${result.status}`);
});

server.listen(PORT, () => console.log(`ClubFlow mock on http://localhost:${server.address().port} (mode: ${MODE})`));
