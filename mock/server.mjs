// TEMPORARY stand-in for Hải's mock server (decision P6), written by Trung so the C6/C7 screens can run
// before Hải's base lands. Replace this file with Hải's; do not build on it.
//
//   node mock/server.mjs                 PORT (default 3001), MOCK_MODE = normal | slow | error | empty
//   MOCK_SCHEDULE=confirmed              local check of the read-only (409 SCHEDULE_CONFIRMED) state
//
// Server contract (P6): every mock/routes/*.mjs exports `routes = [{ method, path, roles, handler(ctx) }]`,
// ctx = { params, query, body, form, user, db, mode, list }. The server answers 401/403/404 itself,
// delays every request, and in `empty` mode replaces every array in a JSON answer with [].
import http from 'node:http';
import fs from 'node:fs';
import { freshDb, users, findRoute } from './tests/helpers.mjs';

const PORT = Number(process.env.PORT) || 3001;
const MODE = ['normal', 'slow', 'error', 'empty'].includes(process.env.MOCK_MODE) ? process.env.MOCK_MODE : 'normal';
const DELAY = { normal: 150, slow: 2000, error: 150, empty: 150 }[MODE];
const MAX_BODY = 10 * 1024 * 1024;

const routes = [];
for (const file of fs.readdirSync(new URL('./routes/', import.meta.url)).filter((f) => f.endsWith('.mjs')).sort()) {
  routes.push(...(await import(new URL(`./routes/${file}`, import.meta.url))).routes);
}

const db = freshDb();
db.users = Object.values(users);
if (process.env.MOCK_SCHEDULE === 'confirmed') db.schedule = { status: 'confirmed' };
const tokens = new Map(db.users.map((u) => [`token-${u.id}`, u]));

const errorBody = (code, message, fields = {}, details = {}) => ({ error: { code, message, fields, details } });
const emptyArrays = (v) => (Array.isArray(v) ? [] : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, emptyArrays(x)])) : v);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function send(res, status, body, headers = {}) {
  if (Buffer.isBuffer(body) || typeof body === 'string') {
    res.writeHead(status, headers);
    res.end(body);
    return;
  }
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');
  await sleep(DELAY);
  if (MODE === 'error' && !(req.method === 'POST' && url.pathname === '/api/auth/login')) {
    return send(res, 500, errorBody('SERVER_ERROR', 'Something went wrong on the server.'));
  }
  const found = findRoute(routes, req.method, url.pathname);
  if (!found) return send(res, 404, errorBody('NOT_FOUND', 'No such endpoint.'));
  const { route, params } = found;

  const token = (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
  const user = tokens.get(token) ?? null;
  if (route.roles?.length) {
    if (!user) return send(res, 401, errorBody('UNAUTHENTICATED', 'Sign in to continue.'));
    if (!route.roles.includes(user.role)) return send(res, 403, errorBody('FORBIDDEN', "You don't have access to this."));
  }

  const raw = await readBody(req);
  if (raw === null) return send(res, 400, errorBody('VALIDATION', 'The request body is larger than 10 MB.'));
  const type = req.headers['content-type'] ?? '';
  let body = null;
  let form = null;
  if (raw.length && type.includes('application/json')) {
    try {
      body = JSON.parse(raw.toString('utf8'));
    } catch {
      return send(res, 400, errorBody('VALIDATION', 'The body is not valid JSON.'));
    }
  } else if (raw.length && type.includes('multipart/form-data')) {
    form = await new Request(url, { method: 'POST', headers: { 'content-type': type }, body: raw }).formData();
  }

  const ctx = { params, query: Object.fromEntries(url.searchParams), body, form, user, db, mode: MODE, list: (arr) => (MODE === 'empty' ? [] : arr) };
  const out = await route.handler(ctx);
  const isJson = !Buffer.isBuffer(out.body) && typeof out.body !== 'string';
  send(res, out.status, MODE === 'empty' && isJson ? emptyArrays(out.body) : out.body, out.headers);
}

http
  .createServer((req, res) => {
    res.on('finish', () => console.log(`${req.method} ${req.url.split('?')[0]} ${res.statusCode}`));
    handle(req, res).catch((e) => {
      console.error(e);
      if (!res.headersSent) send(res, 500, errorBody('SERVER_ERROR', 'Something went wrong on the server.'));
    });
  })
  .listen(PORT, () => console.log(`ClubFlow mock (TEMPORARY, Trung) on http://localhost:${PORT} · MOCK_MODE=${MODE}`));
