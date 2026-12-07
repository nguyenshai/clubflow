// S4: an applicant sees only their own applications; the internal note never reaches an applicant or an interviewer.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, endPool, assertError } from './helpers.js';
import fs from 'node:fs';

const seeded = JSON.parse(fs.readFileSync(new URL('../db/seed-data/applications.json', import.meta.url), 'utf8'));
const NOTE_A01 = (seeded.items ?? seeded).find((a) => a.id === 'A01').note;

let api;
before(async () => { api = await startServer(); });
after(async () => { await api.close(); await endPool(); });

const keys = ['id', 'interview', 'position', 'result', 'status', 'submittedAt'];

test('S4 my applications: only the caller\'s own, oldest first, without the note', async () => {
  const a = await api.req('/api/me/applications', { as: 'studentA' });
  assert.equal(a.status, 200);
  assert.deepEqual(a.data.items.map((x) => x.id), ['A01', 'A02']);
  for (const item of a.data.items) assert.deepEqual(Object.keys(item).sort(), keys);
  assert.equal(JSON.stringify(a.data).includes(NOTE_A01), false);
  const b = await api.req('/api/me/applications', { as: 'studentB' });
  assert.deepEqual(b.data.items.map((x) => x.id), ['A12']);
});

test('S4 another student\'s application answers 404, the caller\'s own answers 200', async () => {
  const own = await api.req('/api/me/applications/A01', { as: 'studentA' });
  assert.equal(own.status, 200);
  assert.deepEqual(Object.keys(own.data.application).sort(), keys);
  assert.equal(JSON.stringify(own.data).includes(NOTE_A01), false);
  const other = await api.req('/api/me/applications/A12', { as: 'studentA' });
  assertError(other, 404, 'NOT_FOUND');
  assert.equal(other.data.error.message, 'Application not found.');
  assertError(await api.req('/api/me/applications/A99', { as: 'studentA' }), 404, 'NOT_FOUND');
  assertError(await api.req('/api/me/applications', { as: 'exec' }), 403, 'FORBIDDEN');
});

test('S4 an applicant or an interviewer cannot read the review list, a review view or another student\'s CV', async () => {
  for (const who of ['studentA', 'int-content']) {
    assertError(await api.req('/api/applications', { as: who }), 403, 'FORBIDDEN');
    assertError(await api.req('/api/applications/A01', { as: who }), 403, 'FORBIDDEN');
    assertError(await api.req('/api/applications/export', { as: who }), 403, 'FORBIDDEN');
  }
  assertError(await api.req('/api/applications/A01/cv', { as: 'studentB' }), 403, 'FORBIDDEN');
  assertError(await api.req('/api/applications/A01/cv', { as: 'int-content' }), 403, 'FORBIDDEN'); // not before a confirmed schedule
  assert.equal((await api.req('/api/applications/A01/cv', { as: 'studentA' })).status, 200);
  const exec = await api.req('/api/applications/A01', { as: 'exec' });
  assert.equal(exec.data.application.note, NOTE_A01, 'the Executive sees the note');
});
