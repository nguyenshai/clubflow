// mock/server.mjs over HTTP: what every route shares (sign-in check, modes, unknown paths, headers).
// Run: node --test "mock/tests/**/*.test.mjs"
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startMock, client, assertError } from '../lib/testing-http.mjs';

describe('normal mode', () => {
  let mock;
  let req;
  before(async () => { mock = await startMock({ MOCK_MODE: 'normal' }); req = client(mock.base); });
  after(() => mock.stop());

  test('an unknown path is 404 NOT_FOUND in the agreed shape', async () => {
    assertError(await req('/api/nothing-here'), 404, 'NOT_FOUND');
  });

  test('a protected route without a token is 401, with a wrong role 403', async () => {
    assertError(await req('/api/applications'), 401, 'UNAUTHENTICATED');
    assertError(await req('/api/applications', { as: 'studentA' }), 403, 'FORBIDDEN');
  });

  test('a body that is not valid JSON is 400 VALIDATION', async () => {
    const res = await fetch(`${mock.base}/api/applications/A01/note`, {
      method: 'PUT',
      headers: { Authorization: 'Bearer token-u-exec', 'Content-Type': 'application/json' },
      body: '{not json',
    });
    assert.equal(res.status, 400);
    assert.equal((await res.json()).error.code, 'VALIDATION');
  });

  test('a CV named CV-Nguyễn.pdf can be opened, and the mock keeps answering', async () => {
    const form = new FormData();
    const fields = { positionId: 'p-events', fullName: 'Student A', studentId: '24120001', email: 'studenta@clubflow.test', phone: '0901234567', faculty: 'Information Technology', studyYear: '2', statement: 'I organised two orientation days.' };
    for (const [k, v] of Object.entries(fields)) form.append(k, v);
    form.append('availability', 's-0900');
    form.append('cv', new File([Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(2000, 0x20)])], 'CV-Nguyễn.pdf', { type: 'application/pdf' }));
    const sent = await req('/api/applications', { as: 'studentA', method: 'POST', body: form });
    assert.equal(sent.status, 201);
    const cv = await req(`/api/applications/${sent.data.application.id}/cv`, { as: 'exec' });
    assert.equal(cv.status, 200);
    assert.ok(cv.headers.get('content-disposition').includes("filename*=UTF-8''CV-Nguy%E1%BB%85n.pdf"));
    assert.equal((await req('/api/campaigns/current')).status, 200);
  });
});

describe('error mode', () => {
  let mock;
  let req;
  before(async () => { mock = await startMock({ MOCK_MODE: 'error' }); req = client(mock.base); });
  after(() => mock.stop());

  test('every request is 500 SERVER_ERROR except sign-in, so people can still sign in', async () => {
    assertError(await req('/api/campaigns/current'), 500, 'SERVER_ERROR');
    const login = await req('/api/auth/login', { method: 'POST', body: { email: 'studenta@clubflow.test', password: 'studenta-demo' } });
    assert.equal(login.status, 200);
    assert.equal(login.data.token, 'token-u-studenta');
  });
});

describe('slow mode', () => {
  let mock;
  let req;
  before(async () => { mock = await startMock({ MOCK_MODE: 'slow' }); req = client(mock.base); });
  after(() => mock.stop());

  test('answers take about 2 s', async () => {
    const t = Date.now();
    assert.equal((await req('/api/campaigns/current')).status, 200);
    assert.ok(Date.now() - t >= 1900, `took ${Date.now() - t} ms`);
  });
});
