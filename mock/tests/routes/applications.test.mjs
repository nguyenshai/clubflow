// mock/routes/applications.mjs, handler by handler (no server). Run: node --test "mock/tests/**/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { routes } from '../../routes/applications.mjs';
import { call, makeCtx, findRoute, freshDb, users } from '../../lib/testing.mjs';
import { applicationForm, pdf, words } from '../fixtures/applications.mjs';

const exec = { user: users.exec };

test('seed stats are 12/11/5/4/3', async () => {
  const r = await call(routes, 'GET', '/api/applications', exec);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.stats, { applications: 12, applicants: 11, submitted: 5, shortlisted: 4, rejected: 3 });
  assert.equal(r.body.total, 12);
  assert.equal(r.body.items.length, 10);
  assert.deepEqual(Object.keys(r.body.items[0]).sort(), ['applicant', 'id', 'position', 'result', 'status', 'submittedAt']);
});

test('list in empty mode returns zero stats', async () => {
  const r = await call(routes, 'GET', '/api/applications', { ...exec, mode: 'empty' });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.items, []);
  assert.equal(r.body.total, 0);
  assert.deepEqual(r.body.stats, { applications: 0, applicants: 0, submitted: 0, shortlisted: 0, rejected: 0 });
});

test('list filters, sorts and pages', async () => {
  const query = { status: 'submitted', sort: 'name', order: 'asc', page: '2', pageSize: '2' };
  const r = await call(routes, 'GET', '/api/applications', { ...exec, query });
  assert.equal(r.status, 200);
  assert.equal(r.body.total, 5);
  assert.equal(r.body.page, 2);
  assert.equal(r.body.pageSize, 2);
  const names = r.body.items.map((i) => i.applicant.name);
  assert.equal(names.length, 2);
  assert.ok(r.body.items.every((i) => i.status === 'submitted'));
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, 'vi')));
});

test('search q matches names without diacritics and student ids', async () => {
  const byName = await call(routes, 'GET', '/api/applications', { ...exec, query: { q: 'student' } });
  assert.deepEqual(byName.body.items.map((i) => i.id).sort(), ['A01', 'A02', 'A12']);
  const noAccent = await call(routes, 'GET', '/api/applications', { ...exec, query: { q: 'nguyen hoang' } });
  assert.deepEqual(noAccent.body.items.map((i) => i.id), ['A03']);
});

test('pageSize over 50 is 400 fields.pageSize', async () => {
  const r = await call(routes, 'GET', '/api/applications', { ...exec, query: { pageSize: '500' } });
  assert.equal(r.status, 400);
  assert.deepEqual(Object.keys(r.body.error).sort(), ['code', 'details', 'fields', 'message']);
  assert.deepEqual(Object.keys(r.body.error.fields), ['pageSize']);
});

test('export comes before :id and returns CSV with a header row', async () => {
  const found = findRoute(routes, 'GET', '/api/applications/export');
  assert.equal(found.route.path, '/api/applications/export');
  const r = await call(routes, 'GET', '/api/applications/export', { ...exec, query: { status: 'submitted' } });
  assert.equal(r.status, 200);
  assert.match(r.headers['Content-Type'], /^text\/csv/);
  const lines = r.body.toString('utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  assert.equal(lines[0], 'id,applicant,studentId,position,status,submittedAt');
  assert.equal(lines.length, 1 + 5);
});

test('export in empty mode has only the header', async () => {
  const r = await call(routes, 'GET', '/api/applications/export', { ...exec, mode: 'empty' });
  assert.equal(r.body.toString('utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/).length, 1);
});

test('exec detail has every ExecView field', async () => {
  const r = await call(routes, 'GET', '/api/applications/A01', exec);
  assert.equal(r.status, 200);
  assert.deepEqual(Object.keys(r.body.application).sort(), [
    'applicant', 'availability', 'campaignId', 'cv', 'id', 'interview', 'note', 'position', 'result', 'statement', 'status', 'submittedAt',
  ]);
  assert.deepEqual(r.body.application.position, { id: 'p-content', title: 'Content', department: 'Media & Communications' });
});

test('unknown application is 404', async () => {
  const r = await call(routes, 'GET', '/api/applications/A99', exec);
  assert.equal(r.status, 404);
  assert.equal(r.body.error.code, 'NOT_FOUND');
});

test('decision on A01 leaves A02 submitted', async () => {
  const db = freshDb();
  const r = await call(routes, 'POST', '/api/applications/A01/decision', { ...exec, db, body: { status: 'shortlisted' } });
  assert.equal(r.status, 200);
  assert.equal(r.body.application.status, 'shortlisted');
  assert.equal(db.applications.find((a) => a.id === 'A02').status, 'submitted');
});

test('decision other than shortlisted/rejected is 400 fields.status', async () => {
  const r = await call(routes, 'POST', '/api/applications/A03/decision', { ...exec, body: { status: 'accepted' } });
  assert.equal(r.status, 400);
  assert.deepEqual(Object.keys(r.body.error.fields), ['status']);
});

test('note is saved and over 1000 characters is 400', async () => {
  const db = freshDb();
  const ok = await call(routes, 'PUT', '/api/applications/A01/note', { ...exec, db, body: { note: 'Ask about exam weeks.' } });
  assert.equal(ok.status, 200);
  assert.equal(db.applications.find((a) => a.id === 'A01').note, 'Ask about exam weeks.');
  const bad = await call(routes, 'PUT', '/api/applications/A01/note', { ...exec, db, body: { note: 'x'.repeat(1001) } });
  assert.equal(bad.status, 400);
  assert.deepEqual(Object.keys(bad.body.error.fields), ['note']);
});

test('note and decision after schedule confirmed are 409', async () => {
  const db = freshDb();
  db.schedule.status = 'confirmed';
  const note = await call(routes, 'PUT', '/api/applications/A01/note', { ...exec, db, body: { note: 'late' } });
  const decision = await call(routes, 'POST', '/api/applications/A01/decision', { ...exec, db, body: { status: 'rejected' } });
  assert.equal(note.status, 409);
  assert.equal(note.body.error.code, 'SCHEDULE_CONFIRMED');
  assert.equal(decision.status, 409);
});

test('applicant view has no note', async () => {
  const r = await call(routes, 'GET', '/api/me/applications', { user: users.studentA });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.items.map((i) => i.id), ['A01', 'A02']);
  for (const item of r.body.items) {
    assert.deepEqual(Object.keys(item).sort(), ['id', 'interview', 'position', 'result', 'status', 'submittedAt']);
  }
});

test('unpublished result is hidden from the applicant', async () => {
  const db = freshDb();
  db.applications.find((a) => a.id === 'A01').result = { decision: 'pass', publishedAt: null };
  const r = await call(routes, 'GET', '/api/me/applications/A01', { user: users.studentA, db });
  assert.equal(r.body.application.result, null);
});

test('other applicant application is 404', async () => {
  const r = await call(routes, 'GET', '/api/me/applications/A12', { user: users.studentA });
  assert.equal(r.status, 404);
});

test('cv: exec and owner 200, other applicant 403', async () => {
  const ok = await call(routes, 'GET', '/api/applications/A01/cv', exec);
  assert.equal(ok.status, 200);
  assert.equal(ok.headers['Content-Type'], 'application/pdf');
  assert.equal(ok.body.subarray(0, 4).toString('latin1'), '%PDF');
  assert.equal((await call(routes, 'GET', '/api/applications/A01/cv', { user: users.studentA })).status, 200);
  assert.equal((await call(routes, 'GET', '/api/applications/A01/cv', { user: users.studentB })).status, 403);
});

test('cv: assigned interviewer 200, unassigned interviewer 403', async () => {
  const db = freshDb();
  db.applications.find((a) => a.id === 'A01').interview = {
    id: 'I01', start: '2026-12-22T09:00:00+07:00', end: '2026-12-22T09:20:00+07:00',
    room: { id: 'r-a', name: 'Room A' }, interviewer: { id: 'u-int-content', name: 'Trần Quốc Bảo' },
  };
  assert.equal((await call(routes, 'GET', '/api/applications/A01/cv', { user: users.intContent, db })).status, 200);
  assert.equal((await call(routes, 'GET', '/api/applications/A01/cv', { user: users.intComms, db })).status, 403);
});

test('apply creates A13 for a new position', async () => {
  const db = freshDb();
  const r = await call(routes, 'POST', '/api/applications', { user: users.studentA, db, form: applicationForm() });
  assert.equal(r.status, 201);
  assert.equal(r.body.application.id, 'A13');
  assert.deepEqual(Object.keys(r.body.application).sort(), ['id', 'interview', 'position', 'result', 'status', 'submittedAt']);
  const saved = db.applications.find((a) => a.id === 'A13');
  assert.deepEqual(saved.availability, ['s-0900', 's-1020']);
  assert.equal(saved.applicant.id, 'u-studenta');
  assert.match(saved.submittedAt, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+07:00$/);
});

test('duplicate position is 409 with existing id', async () => {
  const r = await call(routes, 'POST', '/api/applications', {
    user: users.studentA, form: applicationForm({ positionId: 'p-content' }),
  });
  assert.equal(r.status, 409);
  assert.equal(r.body.error.code, 'DUPLICATE_APPLICATION');
  assert.deepEqual(r.body.error.details, { applicationId: 'A01' });
});

test('cv over 5242880 bytes is 400 fields.cv', async () => {
  const r = await call(routes, 'POST', '/api/applications', {
    user: users.studentA, form: applicationForm({ positionId: 'p-design' }, pdf(5242881)),
  });
  assert.equal(r.status, 400);
  assert.deepEqual(Object.keys(r.body.error.fields), ['cv']);
});

test('cv of exactly 5242880 bytes is accepted', async () => {
  const r = await call(routes, 'POST', '/api/applications', {
    user: users.studentA, form: applicationForm({ positionId: 'p-design' }, pdf(5242880)),
  });
  assert.equal(r.status, 201);
});

test('cv not starting with %PDF is 400 fields.cv', async () => {
  const png = new File([Buffer.from('\x89PNG\r\n\x1a\n')], 'cv.pdf', { type: 'application/pdf' });
  const r = await call(routes, 'POST', '/api/applications', {
    user: users.studentA, form: applicationForm({ positionId: 'p-design' }, png),
  });
  assert.equal(r.status, 400);
  assert.deepEqual(Object.keys(r.body.error.fields), ['cv']);
});

test('statement of 301 words is 400 fields.statement, 300 words is accepted', async () => {
  const bad = await call(routes, 'POST', '/api/applications', {
    user: users.studentA, form: applicationForm({ positionId: 'p-design', statement: words(301) }),
  });
  assert.equal(bad.status, 400);
  assert.deepEqual(Object.keys(bad.body.error.fields), ['statement']);
  const ok = await call(routes, 'POST', '/api/applications', {
    user: users.studentA, form: applicationForm({ positionId: 'p-design', statement: words(300) }),
  });
  assert.equal(ok.status, 201);
});

test('every invalid field gets its own message', async () => {
  const form = applicationForm({ studentId: '123', phone: '12345', email: 'nope', studyYear: '9', fullName: 'A', availability: [] }, null);
  const r = await call(routes, 'POST', '/api/applications', { user: users.studentA, form });
  assert.equal(r.status, 400);
  assert.deepEqual(Object.keys(r.body.error.fields).sort(), ['availability', 'cv', 'email', 'fullName', 'phone', 'studentId', 'studyYear']);
});

test('studyYear 0 (foundation year) is accepted', async () => {
  const r = await call(routes, 'POST', '/api/applications', {
    user: users.studentA, form: applicationForm({ positionId: 'p-design', studyYear: '0' }),
  });
  assert.equal(r.status, 201);
});

test('studyYear empty or 7 is 400 with the 0–6 message', async () => {
  for (const studyYear of ['', '7']) {
    const r = await call(routes, 'POST', '/api/applications', {
      user: users.studentA, form: applicationForm({ positionId: 'p-design', studyYear }),
    });
    assert.equal(r.status, 400, `studyYear=${JSON.stringify(studyYear)}`);
    assert.deepEqual(r.body.error.fields, { studyYear: 'Year of study must be 0–6.' });
  }
});

test('unknown slot id in availability is 400 fields.availability', async () => {
  const r = await call(routes, 'POST', '/api/applications', {
    user: users.studentA, form: applicationForm({ positionId: 'p-design', availability: ['s-2300'] }),
  });
  assert.equal(r.status, 400);
  assert.deepEqual(Object.keys(r.body.error.fields), ['availability']);
});

test('unknown position is 404', async () => {
  const r = await call(routes, 'POST', '/api/applications', {
    user: users.studentA, form: applicationForm({ positionId: 'p-nope' }),
  });
  assert.equal(r.status, 404);
});

test('closed campaign is 409 CAMPAIGN_CLOSED', async () => {
  const db = freshDb();
  db.campaign.status = 'closed';
  const r = await call(routes, 'POST', '/api/applications', { user: users.studentA, db, form: applicationForm({ positionId: 'p-design' }) });
  assert.equal(r.status, 409);
  assert.equal(r.body.error.code, 'CAMPAIGN_CLOSED');
});

test('routes declare the roles from the contract', () => {
  const roles = Object.fromEntries(routes.map((r) => [`${r.method} ${r.path}`, r.roles]));
  assert.deepEqual(roles, {
    'POST /api/applications': ['applicant'],
    'GET /api/me/applications': ['applicant'],
    'GET /api/me/applications/:id': ['applicant'],
    'GET /api/applications': ['executive'],
    'GET /api/applications/export': ['executive'],
    'GET /api/applications/:id': ['executive'],
    'GET /api/applications/:id/cv': ['executive', 'applicant', 'interviewer'],
    'PUT /api/applications/:id/note': ['executive'],
    'POST /api/applications/:id/decision': ['executive'],
  });
});

test('CV Content-Disposition has an ASCII filename and a UTF-8 filename*, without quotes or line breaks', async () => {
  const db = freshDb();
  db.applications.find((a) => a.id === 'A01').cv.fileName = 'CV-Nguyễn "Văn"\r\nA.pdf';
  const r = await call(routes, 'GET', '/api/applications/A01/cv', { ...exec, db });
  assert.equal(r.status, 200);
  const value = r.headers['Content-Disposition'];
  assert.match(value, /^inline; filename="[\x20-\x7e]+"; filename\*=UTF-8''\S+$/);
  assert.ok(!/[\r\n]/.test(value));
  assert.ok(value.includes('filename="CV-Nguyen Van A.pdf"'), value);
  assert.ok(value.includes(`filename*=UTF-8''${encodeURIComponent('CV-Nguyễn Văn A.pdf')}`), value);
});
