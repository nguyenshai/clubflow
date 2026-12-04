import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';

let server;
let baseUrl;

before(async () => {
  const pool = {
    async query() {
      throw new Error('This test should not access the database.');
    },
  };
  const app = createApp({ pool, jwtSecret: 'test-secret' });
  server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

test('unknown routes return the contract error shape', async () => {
  const response = await fetch(`${baseUrl}/api/not-implemented`);

  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), {
    error: {
      code: 'NOT_FOUND',
      message: 'No route for GET /api/not-implemented.',
      fields: {},
      details: {},
    },
  });
});

test('malformed JSON returns a validation error instead of a server error', async () => {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{"email":',
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: {
      code: 'VALIDATION',
      message: 'Request body must be valid JSON.',
      fields: {},
      details: {},
    },
  });
});
