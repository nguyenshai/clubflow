import assert from 'node:assert/strict';
import { copyFile, mkdtemp, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { createPool } from '../src/data/pool.js';

const jwtSecret = process.env.JWT_SECRET;
const databaseUrl = process.env.TEST_DATABASE_URL;
const applicantId = `u-application-test-${process.pid}`;
const applicantToken =
  jwtSecret &&
  jwt.sign({ sub: applicantId, name: 'Integration Applicant', role: 'applicant' }, jwtSecret, {
    algorithm: 'HS256',
    expiresIn: '10m',
  });
const studentAToken =
  jwtSecret &&
  jwt.sign({ sub: 'u-studenta', name: 'Student A', role: 'applicant' }, jwtSecret, {
    algorithm: 'HS256',
    expiresIn: '10m',
  });
const studentBToken =
  jwtSecret &&
  jwt.sign({ sub: 'u-studentb', name: 'Student B', role: 'applicant' }, jwtSecret, {
    algorithm: 'HS256',
    expiresIn: '10m',
  });
const executiveToken =
  jwtSecret &&
  jwt.sign({ sub: 'u-exec', name: 'Executive', role: 'executive' }, jwtSecret, {
    algorithm: 'HS256',
    expiresIn: '10m',
  });
const assignedInterviewerToken =
  jwtSecret &&
  jwt.sign({ sub: 'u-int-content', name: 'Content Interviewer', role: 'interviewer' }, jwtSecret, {
    algorithm: 'HS256',
    expiresIn: '10m',
  });
const unassignedInterviewerToken =
  jwtSecret &&
  jwt.sign({ sub: 'u-int-comms', name: 'Comms Interviewer', role: 'interviewer' }, jwtSecret, {
    algorithm: 'HS256',
    expiresIn: '10m',
  });

let pool;
let server;
let baseUrl;
let uploadDir;
let setupStatus;

async function request(route, { token, method = 'GET', body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers,
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  });
  const contentType = response.headers.get('content-type') ?? '';
  const data = contentType.includes('application/json') ? await response.json() : await response.text();
  return { response, data };
}

function applicationForm({ positionId = 'p-events', fileName = 'CV-Nguyễn "test".pdf' } = {}) {
  const form = new FormData();
  form.set('positionId', positionId);
  form.set('fullName', 'Integration Applicant');
  form.set('studentId', '24990001');
  form.set('email', 'application-test@clubflow.test');
  form.set('phone', '0901234567');
  form.set('faculty', 'Information Technology');
  form.set('studyYear', '2');
  form.set('statement', 'I have supported student events and want to help the club.');
  form.append('availability', 's-0900');
  form.append('availability', 's-0920');
  form.set('cv', new Blob(['%PDF-1.7\nintegration test'], { type: 'application/pdf' }), fileName);
  return form;
}

before(async () => {
  assert.ok(databaseUrl, 'Set TEST_DATABASE_URL to a disposable migrated and seeded PostgreSQL database.');
  assert.ok(jwtSecret, 'Set JWT_SECRET for integration test token signing.');
  pool = createPool(databaseUrl);
  uploadDir = await mkdtemp(path.join(os.tmpdir(), 'clubflow-applications-'));

  await pool.query(
    `INSERT INTO users (id, name, role, email, password_hash)
     VALUES ($1, 'Integration Applicant', 'applicant', $2, 'integration-test')
     ON CONFLICT (id) DO NOTHING`,
    [applicantId, `${applicantId}@clubflow.test`],
  );
  const setup = await pool.query('SELECT schedule_status FROM interview_setups WHERE campaign_id = $1', ['c-2026']);
  setupStatus = setup.rows[0]?.schedule_status;
  const seededCvDir = path.resolve(process.env.UPLOAD_DIR || './uploads');
  await copyFile(path.join(seededCvDir, 'demo-a01.pdf'), path.join(uploadDir, 'demo-a01.pdf'));

  server = createApp({ pool, jwtSecret, uploadDir }).listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  if (pool) {
    await pool.query(
      'DELETE FROM interviews WHERE application_id IN (SELECT id FROM applications WHERE applicant_id = $1)',
      [applicantId],
    );
    await pool.query(
      'DELETE FROM application_results WHERE application_id IN (SELECT id FROM applications WHERE applicant_id = $1)',
      [applicantId],
    );
    await pool.query('DELETE FROM applications WHERE applicant_id = $1', [applicantId]);
    await pool.query('DELETE FROM users WHERE id = $1', [applicantId]);
    if (setupStatus) {
      await pool.query('UPDATE interview_setups SET schedule_status = $1 WHERE campaign_id = $2', [
        setupStatus,
        'c-2026',
      ]);
    }
    await pool.end();
  }
  if (uploadDir) await rm(uploadDir, { recursive: true, force: true });
});

test('R2 validates application fields and accepts a complete application', async () => {
  const filesBefore = (await readdir(uploadDir)).sort();
  const rowsBefore = Number(
    (await pool.query('SELECT count(*) FROM applications WHERE applicant_id = $1', [applicantId])).rows[0].count,
  );

  const badStudentId = applicationForm();
  badStudentId.set('studentId', '123');
  const invalidStudentId = await request('/api/applications', {
    token: applicantToken,
    method: 'POST',
    body: badStudentId,
  });
  assert.equal(invalidStudentId.response.status, 400);
  assert.ok(invalidStudentId.data.error.fields.studentId);

  const longStatement = applicationForm();
  longStatement.set('statement', Array.from({ length: 301 }, (_, index) => `word${index}`).join(' '));
  const invalidStatement = await request('/api/applications', {
    token: applicantToken,
    method: 'POST',
    body: longStatement,
  });
  assert.equal(invalidStatement.response.status, 400);
  assert.ok(invalidStatement.data.error.fields.statement);

  const invalidSlot = applicationForm();
  invalidSlot.delete('availability');
  invalidSlot.append('availability', 's-9999');
  const invalidAvailability = await request('/api/applications', {
    token: applicantToken,
    method: 'POST',
    body: invalidSlot,
  });
  assert.equal(invalidAvailability.response.status, 400);
  assert.ok(invalidAvailability.data.error.fields.availability);
  assert.deepEqual((await readdir(uploadDir)).sort(), filesBefore);
  assert.equal(
    Number(
      (await pool.query('SELECT count(*) FROM applications WHERE applicant_id = $1', [applicantId])).rows[0].count,
    ),
    rowsBefore,
  );

  let createdId;
  try {
    const valid = await request('/api/applications', {
      token: applicantToken,
      method: 'POST',
      body: applicationForm(),
    });
    createdId = valid.data.application?.id;
    assert.equal(valid.response.status, 201, JSON.stringify(valid.data));
    assert.equal(valid.data.application.status, 'submitted');
    assert.equal('note' in valid.data.application, false);
  } finally {
    if (createdId) {
      const stored = await pool.query('SELECT cv_storage_name FROM applications WHERE id = $1', [createdId]);
      await pool.query('DELETE FROM applications WHERE id = $1', [createdId]);
      if (stored.rows[0]) await rm(path.join(uploadDir, stored.rows[0].cv_storage_name), { force: true });
    }
  }
});

test('R3 duplicate applications return the existing application id without storing another CV', async () => {
  const filesBefore = (await readdir(uploadDir)).sort();
  const duplicate = await request('/api/applications', {
    token: studentAToken,
    method: 'POST',
    body: applicationForm({ positionId: 'p-content' }),
  });

  assert.equal(duplicate.response.status, 409);
  assert.equal(duplicate.data.error.code, 'DUPLICATE_APPLICATION');
  assert.deepEqual(duplicate.data.error.details, { applicationId: 'A01' });
  assert.deepEqual((await readdir(uploadDir)).sort(), filesBefore);
});

test('R4 a decision and note stay with the application they update', async () => {
  const a01 = await pool.query('SELECT status, note FROM applications WHERE id = $1', ['A01']);
  const a02 = await pool.query('SELECT status, note FROM applications WHERE id = $1', ['A02']);
  const originalA01 = a01.rows[0];
  const originalA02 = a02.rows[0];

  try {
    const note = await request('/api/applications/A01/note', {
      token: executiveToken,
      method: 'PUT',
      body: { note: 'R4 integration check' },
    });
    assert.equal(note.response.status, 200);
    const decision = await request('/api/applications/A01/decision', {
      token: executiveToken,
      method: 'POST',
      body: { status: 'shortlisted' },
    });
    assert.equal(decision.response.status, 200);

    const updatedA01 = await pool.query('SELECT status, note FROM applications WHERE id = $1', ['A01']);
    const unchangedA02 = await pool.query('SELECT status, note FROM applications WHERE id = $1', ['A02']);
    assert.deepEqual(updatedA01.rows[0], { status: 'shortlisted', note: 'R4 integration check' });
    assert.deepEqual(unchangedA02.rows[0], originalA02);
  } finally {
    await pool.query('UPDATE applications SET status = $2, note = $3 WHERE id = $1', [
      'A01',
      originalA01.status,
      originalA01.note,
    ]);
  }
});

test('S1 search treats SQL-looking text as data and rejects an unlisted sort', async () => {
  const search = await request(`/api/applications?q=${encodeURIComponent("' OR '1'='1")}`, {
    token: executiveToken,
  });
  assert.equal(search.response.status, 200);
  assert.deepEqual(search.data.items, []);

  const invalidSort = await request('/api/applications?sort=submitted_at%3BDROP%20TABLE%20users', {
    token: executiveToken,
  });
  assert.equal(invalidSort.response.status, 400);
  assert.ok(invalidSort.data.error.fields.sort);
});

test('S4 applicants see only their own applications and never receive the internal note', async () => {
  const studentA = await request('/api/me/applications', { token: studentAToken });
  assert.equal(studentA.response.status, 200);
  assert.deepEqual(
    studentA.data.items.map((item) => item.id),
    ['A01', 'A02'],
  );
  assert.equal(JSON.stringify(studentA.data).includes('Screening:'), false);

  const studentB = await request('/api/me/applications', { token: studentBToken });
  assert.equal(studentB.response.status, 200);
  assert.deepEqual(
    studentB.data.items.map((item) => item.id),
    ['A12'],
  );

  const otherApplication = await request('/api/me/applications/A12', { token: studentAToken });
  assert.equal(otherApplication.response.status, 404);
  assert.equal(otherApplication.data.error.code, 'NOT_FOUND');
});

test('S5 oversized and non-PDF CV uploads are refused without storing a file or application', async () => {
  const filesBefore = (await readdir(uploadDir)).sort();
  const rowsBefore = Number(
    (await pool.query('SELECT count(*) FROM applications WHERE applicant_id = $1', [applicantId])).rows[0].count,
  );

  const oversizedForm = applicationForm();
  oversizedForm.set(
    'cv',
    new Blob([Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(5 * 1024 * 1024)])], {
      type: 'application/pdf',
    }),
    'oversized.pdf',
  );
  const oversized = await request('/api/applications', {
    token: applicantToken,
    method: 'POST',
    body: oversizedForm,
  });
  assert.equal(oversized.response.status, 400);
  assert.ok(oversized.data.error.fields.cv);

  const htmlForm = applicationForm();
  htmlForm.set('cv', new Blob(['<!doctype html>not a PDF'], { type: 'application/pdf' }), 'cv.pdf');
  const html = await request('/api/applications', {
    token: applicantToken,
    method: 'POST',
    body: htmlForm,
  });
  assert.equal(html.response.status, 400);
  assert.ok(html.data.error.fields.cv);

  assert.deepEqual((await readdir(uploadDir)).sort(), filesBefore);
  assert.equal(
    Number(
      (await pool.query('SELECT count(*) FROM applications WHERE applicant_id = $1', [applicantId])).rows[0].count,
    ),
    rowsBefore,
  );
});

test('application API validates submissions, enforces ownership and supports review, CV and schedule locks', async () => {
  const seeded = await pool.query(
    `SELECT count(*)::int AS applications,
            count(DISTINCT applicant_id)::int AS applicants,
            count(*) FILTER (WHERE status = 'submitted')::int AS submitted,
            count(*) FILTER (WHERE status = 'shortlisted')::int AS shortlisted,
            count(*) FILTER (WHERE status = 'rejected')::int AS rejected
     FROM applications WHERE campaign_id = $1`,
    ['c-2026'],
  );
  assert.deepEqual(seeded.rows[0], {
    applications: 12,
    applicants: 11,
    submitted: 5,
    shortlisted: 4,
    rejected: 3,
  });

  const setup = await request('/api/interview-setup', { token: executiveToken });
  assert.equal(setup.response.status, 200);
  assert.equal(setup.data.setup.interviewDate, '2026-12-16');

  const seededDetail = await request('/api/applications/A01', { token: executiveToken });
  assert.equal(seededDetail.response.status, 200);
  assert.equal(seededDetail.data.application.applicant.id, 'u-studenta');
  const seededCv = await request('/api/applications/A01/cv', { token: executiveToken });
  assert.equal(seededCv.response.status, 200);
  assert.equal(seededCv.response.headers.get('content-type'), 'application/pdf');
  assert.match(seededCv.data, /%PDF-1\.4/);

  const denied = await request('/api/applications', { method: 'POST', body: applicationForm() });
  assert.equal(denied.response.status, 401);

  const invalidForm = applicationForm({ positionId: 'p-content' });
  invalidForm.set('studentId', '123');
  const invalid = await request('/api/applications', {
    token: applicantToken,
    method: 'POST',
    body: invalidForm,
  });
  assert.equal(invalid.response.status, 400);
  assert.equal(invalid.data.error.code, 'VALIDATION');
  assert.ok(invalid.data.error.fields.studentId);
  const filesBeforeInvalidUploads = (await readdir(uploadDir)).sort();

  const invalidCvForm = applicationForm({ positionId: 'p-content' });
  invalidCvForm.set('cv', new Blob(['not a PDF'], { type: 'application/pdf' }), 'invalid.pdf');
  const invalidCv = await request('/api/applications', {
    token: applicantToken,
    method: 'POST',
    body: invalidCvForm,
  });
  assert.equal(invalidCv.response.status, 400);
  assert.ok(invalidCv.data.error.fields.cv);

  const oversizedForm = applicationForm({ positionId: 'p-content' });
  oversizedForm.set(
    'cv',
    new Blob([Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(5 * 1024 * 1024)])], {
      type: 'application/pdf',
    }),
    'oversized.pdf',
  );
  const oversized = await request('/api/applications', {
    token: applicantToken,
    method: 'POST',
    body: oversizedForm,
  });
  assert.equal(oversized.response.status, 400);
  assert.equal(oversized.data.error.fields.cv, 'The CV must be a PDF of at most 5 MB.');
  assert.deepEqual((await readdir(uploadDir)).sort(), filesBeforeInvalidUploads);

  const created = await request('/api/applications', {
    token: applicantToken,
    method: 'POST',
    body: applicationForm(),
  });
  assert.equal(created.response.status, 201, JSON.stringify(created.data));
  const application = created.data.application;
  assert.equal(application.id, 'A13');
  assert.deepEqual(application.position, {
    id: 'p-events',
    title: 'Event Operations',
    department: 'Logistics & Events',
  });
  assert.equal(application.status, 'submitted');
  assert.equal(application.interview, null);
  assert.equal(application.result, null);
  assert.equal('note' in application, false);

  const duplicate = await request('/api/applications', {
    token: applicantToken,
    method: 'POST',
    body: applicationForm(),
  });
  assert.equal(duplicate.response.status, 409);
  assert.equal(duplicate.data.error.code, 'DUPLICATE_APPLICATION');
  assert.equal(duplicate.data.error.details.applicationId, application.id);

  const mine = await request('/api/me/applications', { token: applicantToken });
  assert.equal(mine.response.status, 200);
  assert.ok(mine.data.items.some((item) => item.id === application.id));
  const privateDetail = await request(`/api/me/applications/${application.id}`, { token: applicantToken });
  assert.equal(privateDetail.response.status, 200);
  assert.equal('note' in privateDetail.data.application, false);
  const otherApplicantCv = await request(`/api/applications/${application.id}/cv`, {
    token: jwt.sign({ sub: 'u-studentb', name: 'Student B', role: 'applicant' }, jwtSecret, {
      algorithm: 'HS256',
      expiresIn: '10m',
    }),
  });
  assert.equal(otherApplicantCv.response.status, 403);

  const cv = await request(`/api/applications/${application.id}/cv`, { token: applicantToken });
  assert.equal(cv.response.status, 200);
  assert.equal(cv.response.headers.get('content-type'), 'application/pdf');
  assert.match(cv.response.headers.get('content-disposition'), /filename\*=UTF-8''CV-Nguy%E1%BB%85n%20test\.pdf/);
  assert.match(cv.data, /%PDF-1\.7/);

  const executiveDetail = await request(`/api/applications/${application.id}`, { token: executiveToken });
  assert.equal(executiveDetail.response.status, 200);
  assert.equal(executiveDetail.data.application.applicant.id, applicantId);
  assert.equal(executiveDetail.data.application.cv.fileName, 'CV-Nguyễn test.pdf');

  const note = await request(`/api/applications/${application.id}/note`, {
    token: executiveToken,
    method: 'PUT',
    body: { note: 'Review note' },
  });
  assert.equal(note.response.status, 200);
  assert.equal(note.data.application.note, 'Review note');

  const decision = await request(`/api/applications/${application.id}/decision`, {
    token: executiveToken,
    method: 'POST',
    body: { status: 'shortlisted' },
  });
  assert.equal(decision.response.status, 200);
  assert.equal(decision.data.application.status, 'shortlisted');

  const list = await request('/api/applications?status=shortlisted&pageSize=50', {
    token: executiveToken,
  });
  assert.equal(list.response.status, 200);
  const listedApplication = list.data.items.find((item) => item.id === application.id);
  assert.ok(listedApplication, JSON.stringify(list.data));
  assert.equal(listedApplication.result, null);
  assert.ok(list.data.stats.applications >= 1);

  await pool.query('INSERT INTO application_results (application_id, decision, published_at) VALUES ($1, $2, NULL)', [
    application.id,
    'pass',
  ]);
  const listWithDraftResult = await request('/api/applications?status=shortlisted&pageSize=50', {
    token: executiveToken,
  });
  const listedDraft = listWithDraftResult.data.items.find((item) => item.id === application.id);
  assert.deepEqual(listedDraft.result, { decision: 'pass', publishedAt: null });
  const applicantView = await request(`/api/me/applications/${application.id}`, { token: applicantToken });
  assert.equal(applicantView.data.application.result, null);

  const csv = await request('/api/applications/export?status=shortlisted', { token: executiveToken });
  assert.equal(csv.response.status, 200);
  assert.match(csv.data, /id,applicant,studentId,position,status,submittedAt/);
  assert.ok(csv.data.includes(application.id));

  const leaked = await request(`/api/me/applications/${application.id}`, {
    token: jwt.sign({ sub: 'u-studentb', name: 'Student B', role: 'applicant' }, jwtSecret, {
      algorithm: 'HS256',
      expiresIn: '10m',
    }),
  });
  assert.equal(leaked.response.status, 404);

  await pool.query("UPDATE interview_setups SET schedule_status = 'confirmed' WHERE campaign_id = $1", ['c-2026']);
  await pool.query(
    `INSERT INTO interviews (id, application_id, campaign_id, slot_id, room_id, interviewer_id, state)
     VALUES ($1, $2, $3, $4, $5, $6, 'confirmed')`,
    ['I-APPLICATION-TEST', application.id, 'c-2026', 's-0900', 'room-a', 'u-int-content'],
  );
  const assignedCv = await request(`/api/applications/${application.id}/cv`, {
    token: assignedInterviewerToken,
  });
  assert.equal(assignedCv.response.status, 200);
  const unassignedCv = await request(`/api/applications/${application.id}/cv`, {
    token: unassignedInterviewerToken,
  });
  assert.equal(unassignedCv.response.status, 403);

  const lockedNote = await request(`/api/applications/${application.id}/note`, {
    token: executiveToken,
    method: 'PUT',
    body: { note: 'Changed after confirmation' },
  });
  assert.equal(lockedNote.response.status, 409);
  assert.equal(lockedNote.data.error.code, 'SCHEDULE_CONFIRMED');
  const lockedDecision = await request(`/api/applications/${application.id}/decision`, {
    token: executiveToken,
    method: 'POST',
    body: { status: 'rejected' },
  });
  assert.equal(lockedDecision.response.status, 409);
  assert.equal(lockedDecision.data.error.code, 'SCHEDULE_CONFIRMED');
});
