// Helpers for tests that start mock/server.mjs over HTTP (node:test, built-in modules only).
// startMock(env) → { child, base, stop }: a fresh mock (fresh data) on its own port, resolved once it is listening.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SERVER = fileURLToPath(new URL('../server.mjs', import.meta.url));
let nextPort = 43000 + Math.floor(Math.random() * 2000);

/** Mock tokens from docs/data-story.md (`token-<user id>`). */
export const TOKEN = {
  exec: 'token-u-exec',
  studentA: 'token-u-studenta',
  studentB: 'token-u-studentb',
  intContent: 'token-u-int-content',
  intComms: 'token-u-int-comms',
};

export function startMock(env = {}) {
  const port = nextPort++;
  const child = spawn(process.execPath, [SERVER], { env: { ...process.env, PORT: String(port), ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('mock did not start')), 10000);
    child.stdout.on('data', (d) => {
      if (String(d).includes(`localhost:${port}`)) {
        clearTimeout(timer);
        resolve({ child, base: `http://localhost:${port}`, stop: () => child.kill() });
      }
    });
    child.on('exit', (code) => reject(new Error(`mock exited with ${code}`)));
  });
}

/** fetch against the mock as a user: a FormData body is sent as is, an object as JSON. Answers { status, data }. */
export function client(base) {
  return async function req(path, { as, method = 'GET', body } = {}) {
    const headers = {};
    if (as) headers.Authorization = `Bearer ${TOKEN[as]}`;
    let payload = body;
    if (body !== undefined && !(body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
      payload = JSON.stringify(body);
    }
    const res = await fetch(base + path, { method, headers, body: payload });
    const type = res.headers.get('content-type') ?? '';
    const data = type.includes('application/json') ? await res.json() : Buffer.from(await res.arrayBuffer());
    return { status: res.status, data };
  };
}

/** The agreed error shape: { error: { code, message, fields, details } } and nothing else. */
export function assertError(r, status, code) {
  assert.equal(r.status, status);
  assert.deepEqual(Object.keys(r.data.error).sort(), ['code', 'details', 'fields', 'message']);
  assert.equal(r.data.error.code, code);
}
