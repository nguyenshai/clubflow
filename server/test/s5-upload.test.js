// S5: uploads have limits; files are stored under names the server makes up and served only as PDF.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer, endPool, assertError, applicationForm, pdfBytes } from './helpers.js';
import { pool } from '../src/data/pool.js';
import { config } from '../src/config.js';

let api;
before(async () => { api = await startServer(); });
after(async () => { await api.close(); await endPool(); });

const apply = (overrides) => api.req('/api/applications', { as: 'studentA', method: 'POST', body: applicationForm(overrides) });
const files = () => fs.readdirSync(config.uploadDir).sort();
const rows = async () => Number((await pool.query('SELECT count(*) FROM applications')).rows[0].count);

test('S5 a PDF of 5 MB plus one byte is refused in the error shape and nothing is stored', async () => {
  const [f0, r0] = [files(), await rows()];
  const r = await apply({ cv: new Blob([pdfBytes(5 * 1024 * 1024 + 1)], { type: 'application/pdf' }), cvName: 'cv.pdf' });
  assert.ok([400, 413].includes(r.status), `status ${r.status}`);
  assertError(r, r.status, 'VALIDATION');
  assert.ok(r.data.error.fields.cv);
  assert.deepEqual(files(), f0);
  assert.equal(await rows(), r0);
  const exact = await apply({ cv: new Blob([pdfBytes(5 * 1024 * 1024)], { type: 'application/pdf' }) });
  assert.equal(exact.status, 201, 'exactly 5 MB is allowed');
});

test('S5 an HTML file named cv.pdf sent as application/pdf is refused and nothing is stored', async () => {
  const [f0, r0] = [files(), await rows()];
  const html = new Blob([Buffer.from('<!doctype html><script>alert(1)</script>')], { type: 'application/pdf' });
  const r = await apply({ positionId: 'p-design', cv: html, cvName: 'cv.pdf' });
  assertError(r, 400, 'VALIDATION');
  assert.ok(r.data.error.fields.cv);
  assert.deepEqual(files(), f0);
  assert.equal(await rows(), r0);
});

test('S5 a real PDF named ../../index.js is stored under a name the server makes up and served as application/pdf', async () => {
  const f0 = files();
  const bytes = pdfBytes(4096);
  const r = await apply({ positionId: 'p-design', cv: new Blob([bytes], { type: 'application/javascript' }), cvName: '../../index.js' });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  const added = files().filter((f) => !f0.includes(f));
  assert.equal(added.length, 1);
  assert.match(added[0], /^[0-9a-f-]{36}\.pdf$/, 'a name the server made up');
  assert.equal(fs.existsSync(path.resolve(config.uploadDir, '../../index.js')), false, 'nothing written outside UPLOAD_DIR');

  const cv = await api.req(`/api/applications/${r.data.application.id}/cv`, { as: 'studentA' });
  assert.equal(cv.status, 200);
  assert.equal(cv.headers.get('content-type'), 'application/pdf');
  assert.equal(cv.headers.get('x-content-type-options'), 'nosniff');
  assert.match(cv.headers.get('content-disposition'), /^inline; filename="[^"/\\]*"; filename\*=UTF-8''/);
  assert.deepEqual(cv.data, bytes);
  const seeded = await api.req('/api/applications/A01/cv', { as: 'exec' });
  assert.equal(seeded.status, 200);
  assert.equal(seeded.headers.get('content-type'), 'application/pdf');
});
