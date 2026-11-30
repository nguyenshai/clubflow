// R4: a decision changes one application; the internal note stays on its application.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, endPool, assertError } from './helpers.js';

let api;
before(async () => { api = await startServer(); });
after(async () => { await api.close(); await endPool(); });

const get = (id) => api.req(`/api/applications/${id}`, { as: 'exec' });
const decide = (id, status, as = 'exec') => api.req(`/api/applications/${id}/decision`, { as, method: 'POST', body: { status } });

test('R4 shortlisting or rejecting A01 leaves A02 as it was', async () => {
  const a02 = (await get('A02')).data.application;
  assert.equal(a02.status, 'submitted');
  const s = await decide('A01', 'shortlisted');
  assert.equal(s.status, 200);
  assert.equal(s.data.application.id, 'A01');
  assert.equal(s.data.application.status, 'shortlisted');
  assert.deepEqual((await get('A02')).data.application, a02);
  const r = await decide('A01', 'rejected');
  assert.equal(r.data.application.status, 'rejected');
  assert.deepEqual((await get('A02')).data.application, a02);
  assert.equal((await get('A01')).data.application.status, 'rejected');
});

test('R4 the internal note stays with the application it was written on', async () => {
  const before = (await get('A02')).data.application.note;
  const text = 'Clear writing samples. Ask about availability during exam weeks.';
  const r = await api.req('/api/applications/A01/note', { as: 'exec', method: 'PUT', body: { note: text } });
  assert.equal(r.status, 200);
  assert.equal(r.data.application.note, text);
  assert.equal((await get('A01')).data.application.note, text);
  assert.equal((await get('A02')).data.application.note, before);
  const cleared = await api.req('/api/applications/A01/note', { as: 'exec', method: 'PUT', body: { note: '' } });
  assert.equal(cleared.data.application.note, '');
});

test('R4 a decision or a note is checked and only the Executive may make it', async () => {
  const bad = await decide('A03', 'accepted');
  assertError(bad, 400, 'VALIDATION');
  assert.equal(bad.data.error.fields.status, 'status must be shortlisted or rejected.');
  const long = await api.req('/api/applications/A01/note', { as: 'exec', method: 'PUT', body: { note: 'x'.repeat(1001) } });
  assertError(long, 400, 'VALIDATION');
  assert.equal(long.data.error.fields.note, 'The note must be at most 1000 characters.');
  assertError(await api.req('/api/applications/A01/note', { as: 'exec', method: 'PUT', body: {} }), 400, 'VALIDATION');
  assertError(await decide('A99', 'rejected'), 404, 'NOT_FOUND');
  assertError(await decide('A02', 'rejected', 'studentA'), 403, 'FORBIDDEN');
  assertError(await decide('A02', 'rejected', 'int-comms'), 403, 'FORBIDDEN');
  assert.equal((await get('A02')).data.application.status, 'submitted', 'nothing changed');
});

test('The Executive reads one application with every field of ExecView', async () => {
  const r = await get('A01');
  assert.equal(r.status, 200);
  assert.deepEqual(Object.keys(r.data.application).sort(), ['applicant', 'availability', 'campaignId', 'cv', 'id', 'interview', 'note', 'position', 'result', 'statement', 'status', 'submittedAt']);
  assert.deepEqual(r.data.application.applicant, { id: 'u-studenta', name: 'Student A', studentId: '24120001', email: 'studenta@clubflow.test', phone: '0901234567', faculty: 'Information Technology', studyYear: 2 });
  assertError(await get('A99'), 404, 'NOT_FOUND');
});
