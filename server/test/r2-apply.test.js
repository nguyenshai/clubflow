// R2: an application is checked before it is stored (04-applications.md, POST /api/applications).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startServer, endPool, assertError, applicationForm, pdfBytes } from './helpers.js';
import { pool } from '../src/data/pool.js';
import { config } from '../src/config.js';

let api;
before(async () => { api = await startServer(); });
after(async () => { await api.close(); await endPool(); });

const apply = (overrides, as = 'studentA') => api.req('/api/applications', { as, method: 'POST', body: applicationForm(overrides) });
const stored = async () => ({
  rows: Number((await pool.query('SELECT count(*) FROM applications')).rows[0].count),
  files: fs.readdirSync(config.uploadDir).length,
});

test('R2 a complete application is stored and answered as the applicant sees it', async () => {
  const before = await stored();
  const r = await apply();
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.equal(r.data.application.id, 'A13');
  assert.deepEqual(r.data.application.position, { id: 'p-events', title: 'Event Operations', department: 'Logistics & Events' });
  assert.equal(r.data.application.status, 'submitted');
  assert.equal(r.data.application.interview, null);
  assert.equal(r.data.application.result, null);
  assert.equal(r.data.application.note, undefined, 'no note in an applicant view');
  assert.deepEqual(await stored(), { rows: before.rows + 1, files: before.files + 1 });
});

test('R2 a CV over 5 MB, a statement over 300 words or a slot the club does not offer is refused and nothing is stored', async () => {
  const before = await stored();
  const big = await apply({ positionId: 'p-design', cv: new Blob([pdfBytes(5 * 1024 * 1024 + 1)], { type: 'application/pdf' }) });
  assertError(big, 400, 'VALIDATION');
  assert.equal(big.data.error.fields.cv, 'The CV must be a PDF of at most 5 MB.');

  const words = Array.from({ length: 301 }, (_, i) => `word${i}`).join(' ');
  const long = await apply({ positionId: 'p-design', statement: words });
  assertError(long, 400, 'VALIDATION');
  assert.equal(long.data.error.fields.statement, 'The statement must be at most 300 words.');
  const exactly300 = Array.from({ length: 300 }, (_, i) => `word${i}`).join(' ');

  const slot = await apply({ positionId: 'p-design', availability: ['s-0900', 's-9999'] });
  assertError(slot, 400, 'VALIDATION');
  assert.ok(slot.data.error.fields.availability);
  const none = await apply({ positionId: 'p-design', availability: [] });
  assertError(none, 400, 'VALIDATION');

  const notPdf = await apply({ positionId: 'p-design', cv: new Blob([Buffer.from('<html>not a cv</html>')], { type: 'application/pdf' }) });
  assertError(notPdf, 400, 'VALIDATION');
  assert.ok(notPdf.data.error.fields.cv);
  const noCv = await apply({ positionId: 'p-design', cv: null });
  assertError(noCv, 400, 'VALIDATION');

  assert.deepEqual(await stored(), before, 'nothing stored');
  assert.equal((await apply({ positionId: 'p-design', statement: exactly300 })).status, 201, '300 words is allowed');
});

test('R2 every field of the form is checked, with one message per field', async () => {
  const before = await stored();
  const r = await apply({ positionId: 'p-design', fullName: 'A', studentId: '1234', email: 'not-an-email', phone: '12345', faculty: '', studyYear: '', statement: '   ' });
  assertError(r, 400, 'VALIDATION');
  for (const k of ['fullName', 'studentId', 'email', 'phone', 'faculty', 'studyYear', 'statement']) assert.ok(r.data.error.fields[k], k);
  assertError(await apply({ positionId: 'p-design', studyYear: '7' }), 400, 'VALIDATION');
  assertError(await apply({ positionId: 'p-none' }), 404, 'NOT_FOUND');
  const json = await api.req('/api/applications', { as: 'studentA', method: 'POST', body: { positionId: 'p-design' } });
  assertError(json, 400, 'VALIDATION');
  assert.deepEqual(await stored(), before);
});

test('R2 only applicants apply, and only while the campaign is open', async () => {
  assertError(await apply({ positionId: 'p-comms' }, 'exec'), 403, 'FORBIDDEN');
  assertError(await api.req('/api/applications', { method: 'POST', body: applicationForm() }), 401, 'UNAUTHENTICATED');
  const before = await stored();
  assert.equal((await api.req('/api/campaigns/c-2026/close', { as: 'exec', method: 'POST' })).status, 200);
  const closed = await apply({ positionId: 'p-comms' }, 'studentB');
  assertError(closed, 409, 'CAMPAIGN_CLOSED');
  assert.deepEqual(await stored(), before, 'nothing stored');
});
