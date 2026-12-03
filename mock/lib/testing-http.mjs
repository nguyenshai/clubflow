// Helpers for tests that start mock/server.mjs over HTTP (node:test, built-in modules only).
// The HTTP partner of testing.mjs: testing.mjs calls one handler, this file talks to a whole running mock.
//   startMock(env) → { child, base, stop }: a fresh mock (fresh data) on a free port, resolved once it listens.
//   client(base)   → req(path, { as, method, body }) → { status, type, headers, data }.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// fileURLToPath, not URL.pathname: a checkout under "C:\Users\CHAU BUU TRUNG\…" must not turn into "%20".
const SERVER = fileURLToPath(new URL('../server.mjs', import.meta.url));

/** Mock tokens from docs/design/data-story.md (`token-<user id>`). */
export const TOKEN = {
  exec: 'token-u-exec',
  studentA: 'token-u-studenta',
  studentB: 'token-u-studentb',
  intContent: 'token-u-int-content',
  intComms: 'token-u-int-comms',
};

/** PORT=0: the system picks a free port and the server prints it, so test files running at once never collide. */
export function startMock(env = {}) {
  const child = spawn(process.execPath, [SERVER], { env: { ...process.env, ...env, PORT: '0' }, stdio: ['ignore', 'pipe', 'pipe'] });
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('mock did not start')), 10000);
    let out = '';
    child.stdout.on('data', (d) => {
      out += String(d);
      const port = out.match(/localhost:(\d+)/)?.[1];
      if (port) {
        clearTimeout(timer);
        child.stdout.removeAllListeners('data');
        child.stdout.resume(); // keep reading the request log so the pipe never fills up
        resolve({ child, base: `http://localhost:${port}`, stop: () => child.kill() });
      }
    });
    child.on('exit', (code) => reject(new Error(`mock exited with ${code}`)));
  });
}

/** fetch against the mock as a user: a FormData body is sent as is, an object as JSON. */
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
    return { status: res.status, type, headers: res.headers, data };
  };
}

/** The agreed error shape: { error: { code, message, fields, details } } and nothing else. */
export function assertError(r, status, code) {
  assert.equal(r.status, status);
  assert.deepEqual(Object.keys(r.data.error).sort(), ['code', 'details', 'fields', 'message']);
  assert.equal(r.data.error.code, code);
}

/** The lines of a CSV answer, without the UTF-8 BOM. */
export const csvLines = (r) => r.data.toString('utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/);
