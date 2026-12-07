// The CV keeps the name the applicant gave it (for display only), in any language.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, endPool, applicationForm } from './helpers.js';

let api;
before(async () => { api = await startServer(); });
after(async () => { await api.close(); await endPool(); });

test('S5 a CV with a Vietnamese file name keeps that name, in the review view and in the download header', async () => {
  const name = 'Hồ sơ Nguyễn Đức.pdf';
  const applied = await api.req('/api/applications', { as: 'studentA', method: 'POST', body: applicationForm({ cvName: name }) });
  assert.equal(applied.status, 201, JSON.stringify(applied.data));
  const id = applied.data.application.id;
  assert.equal((await api.req(`/api/applications/${id}`, { as: 'exec' })).data.application.cv.fileName, name);
  const cv = await api.req(`/api/applications/${id}/cv`, { as: 'exec' });
  assert.equal(cv.status, 200);
  assert.equal(cv.headers.get('content-disposition'), `inline; filename="Ho so Nguyen Duc.pdf"; filename*=UTF-8''${encodeURIComponent(name)}`);
});
