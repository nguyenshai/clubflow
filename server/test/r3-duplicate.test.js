// R3: one application per position (04-applications.md, 409 DUPLICATE_APPLICATION).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startServer, endPool, assertError, applicationForm } from './helpers.js';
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

test('R3 second application for the same position returns 409 with the existing id', async () => {
  const before = await stored();
  const again = await apply({ positionId: 'p-content' });
  assertError(again, 409, 'DUPLICATE_APPLICATION');
  assert.deepEqual(again.data.error.details, { applicationId: 'A01' });
  assert.deepEqual(await stored(), before, 'nothing stored, no file left');
});

test('R3 applying for another position of the same campaign is allowed, once', async () => {
  const other = await apply({ positionId: 'p-events' });
  assert.equal(other.status, 201);
  const id = other.data.application.id;
  const twice = await apply({ positionId: 'p-events', statement: 'Second try.' });
  assertError(twice, 409, 'DUPLICATE_APPLICATION');
  assert.equal(twice.data.error.details.applicationId, id);
  const someoneElse = await apply({ positionId: 'p-events', fullName: 'Student B', studentId: '24120012', email: 'studentb@clubflow.test' }, 'studentB');
  assert.equal(someoneElse.status, 201, 'another applicant may apply for the same position');
});
