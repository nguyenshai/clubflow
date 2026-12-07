// Test helpers for the applications tests: a fresh seed and the real app on a free port, then real HTTP
// requests with fetch. Every such test file calls startServer() in before(), then close() and endPool()
// in after(). They need the PostgreSQL database in DATABASE_URL, which they empty and seed again: never
// point them at a database whose data you want to keep.
// `node --test` runs files at the same time; an advisory lock makes these files take the database in turn.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { once } from 'node:events';
import { createApp } from '../src/app.js';
import { readConfig } from '../src/config.js';
import { createPool, pool, setPool } from '../src/data/pool.js';
import { seedDatabase } from '../db/seed.js';

const DATABASE_LOCK = 930117042; // migrations use 930117041

/** The demo accounts of the seed (FRONTEND.md, docs/design/data-story.md). */
export const ACCOUNTS = {
  exec: { email: 'exec@clubflow.test', password: 'exec-demo' },
  studentA: { email: 'studenta@clubflow.test', password: 'studenta-demo' },
  studentB: { email: 'studentb@clubflow.test', password: 'studentb-demo' },
  'int-content': { email: 'int-content@clubflow.test', password: 'int-content-demo' },
  'int-comms': { email: 'int-comms@clubflow.test', password: 'int-comms-demo' },
};

let lockClient;

/** Empties the database and UPLOAD_DIR, seeds them, starts the app on a free port and returns a client for it. */
export async function startServer() {
  const config = readConfig();
  setPool(createPool(config.databaseUrl));
  lockClient = await pool.connect();
  await lockClient.query('SELECT pg_advisory_lock($1)', [DATABASE_LOCK]);
  await lockClient.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public');
  await fs.rm(config.uploadDir, { recursive: true, force: true });
  await seedDatabase(pool, { uploadDir: config.uploadDir });

  const server = createApp({ pool, jwtSecret: config.jwtSecret, uploadDir: config.uploadDir }).listen(0);
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const tokens = {};

  async function token(name) {
    if (!tokens[name]) {
      const r = await fetch(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ACCOUNTS[name]),
      });
      assert.equal(r.status, 200, `signing in as ${name}`);
      tokens[name] = (await r.json()).token;
    }
    return tokens[name];
  }

  /** req(path, { as, token, method, body, headers }): an object body is sent as JSON, FormData as is. */
  async function req(urlPath, { as, token: raw, method = 'GET', body, headers = {} } = {}) {
    const h = { ...headers };
    if (as) h.Authorization = `Bearer ${await token(as)}`;
    if (raw) h.Authorization = `Bearer ${raw}`;
    let payload = body;
    if (body !== undefined && !(body instanceof FormData) && typeof body !== 'string') {
      h['Content-Type'] = 'application/json';
      payload = JSON.stringify(body);
    }
    const res = await fetch(base + urlPath, { method, headers: h, body: payload });
    const type = res.headers.get('content-type') ?? '';
    const data = type.includes('application/json') ? await res.json() : Buffer.from(await res.arrayBuffer());
    return { status: res.status, type, headers: res.headers, data };
  }

  async function close() {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  }

  return { base, req, token, close };
}

/** Gives the database to the next test file and closes the pool, after the last test of a file. */
export async function endPool() {
  if (lockClient) {
    await lockClient.query('SELECT pg_advisory_unlock($1)', [DATABASE_LOCK]);
    lockClient.release();
    lockClient = undefined;
  }
  await pool.end();
}

/** The agreed error shape: { error: { code, message, fields, details } } and nothing else. */
export function assertError(r, status, code) {
  assert.equal(r.status, status, JSON.stringify(r.data));
  assert.deepEqual(Object.keys(r.data).sort(), ['error']);
  assert.deepEqual(Object.keys(r.data.error).sort(), ['code', 'details', 'fields', 'message']);
  assert.equal(r.data.error.code, code);
}

/** A small valid PDF (starts with %PDF-). */
export const pdfBytes = (size = 2048) => {
  const head = Buffer.from('%PDF-1.4\n% clubflow test\n', 'latin1');
  const buf = Buffer.alloc(Math.max(size, head.length), 0x20);
  head.copy(buf);
  return buf;
};

/** The multipart form of an application; override any field, `cv` is a Blob or null. */
export function applicationForm(overrides = {}) {
  const v = {
    positionId: 'p-events',
    fullName: 'Student A',
    studentId: '24120001',
    email: 'studenta@clubflow.test',
    phone: '0901234567',
    faculty: 'Information Technology',
    studyYear: '2',
    statement: 'I organised two orientation days for my faculty.',
    availability: ['s-0900', 's-1020'],
    cv: new Blob([pdfBytes()], { type: 'application/pdf' }),
    cvName: 'student-a-cv.pdf',
    ...overrides,
  };
  const f = new FormData();
  for (const [k, val] of Object.entries(v)) {
    if (k === 'cv' || k === 'cvName' || val === undefined) continue;
    if (Array.isArray(val)) val.forEach((x) => f.append(k, x));
    else f.append(k, val);
  }
  if (v.cv) f.append('cv', v.cv, v.cvName);
  return f;
}
