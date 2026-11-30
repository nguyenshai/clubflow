// Tests for mock/routes/assessments.mjs — run: node --test "mock/tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { routes } from '../routes/assessments.mjs';
import { routes as scheduleRoutes } from '../routes/schedule.mjs';
import { routes as applicationRoutes } from '../routes/applications.mjs';
import { call, findRoute, freshDb, users } from '../lib/testing.mjs';

const exec = { user: users.exec };

async function confirmedDb() {
  const db = freshDb();
  db.applications.find((a) => a.id === 'A01').status = 'shortlisted';
  db.applications.find((a) => a.id === 'A02').status = 'shortlisted';
  for (const app of db.applications) {
    if (app.status === 'submitted') app.status = 'rejected';
  }
  db.campaign.status = 'closed';
  await call(scheduleRoutes, 'POST', '/api/schedule/generate', { ...exec, db, body: {} });
  await call(scheduleRoutes, 'POST', '/api/interviews/I02/resolve', {
    ...exec,
    db,
    body: { slotId: 's-0940', roomId: 'room-b', interviewerId: 'u-int-comms' },
  });
  await call(scheduleRoutes, 'PUT', '/api/interviews/I05', {
    ...exec,
    db,
    body: { slotId: 's-0940', roomId: 'room-c', interviewerId: 'u-int-content' },
  });
  await call(scheduleRoutes, 'PUT', '/api/interviews/I06', {
    ...exec,
    db,
    body: { slotId: 's-1020', roomId: 'room-c', interviewerId: 'u-int-comms' },
  });
  await call(scheduleRoutes, 'POST', '/api/schedule/confirm', { ...exec, db });
  return db;
}

test('assigned interviewer submits assessment once; unassigned gets 403; invalid gets 400', async () => {
  const db = await confirmedDb();

  const bad = await call(routes, 'POST', '/api/interviews/I01/assessment', {
    user: users.intContent,
    db,
    body: { score: 11, recommendation: 'pass', comments: '' },
  });
  assert.equal(bad.status, 400);
  assert.ok(bad.body.error.fields.score);
  assert.ok(bad.body.error.fields.comments);

  const wrong = await call(routes, 'POST', '/api/interviews/I01/assessment', {
    user: users.intComms,
    db,
    body: { score: 8, recommendation: 'pass', comments: 'Not assigned.' },
  });
  assert.equal(wrong.status, 403);

  const ok = await call(routes, 'POST', '/api/interviews/I01/assessment', {
    user: users.intContent,
    db,
    body: { score: 9, recommendation: 'pass', comments: 'Strong portfolio.' },
  });
  assert.equal(ok.status, 201);
  assert.equal(ok.body.assessment.id, 'AS01');

  const dup = await call(routes, 'POST', '/api/interviews/I01/assessment', {
    user: users.intContent,
    db,
    body: { score: 8, recommendation: 'pass', comments: 'Second try.' },
  });
  assert.equal(dup.status, 409);
  assert.equal(dup.body.error.code, 'ASSESSMENT_EXISTS');
});

test('GET assessment allowed for executive and assigned interviewer; 403 for unassigned; 404 before submit', async () => {
  const db = await confirmedDb();
  await call(routes, 'POST', '/api/interviews/I01/assessment', {
    user: users.intContent,
    db,
    body: { score: 9, recommendation: 'pass', comments: 'Strong portfolio.' },
  });

  const byExec = await call(routes, 'GET', '/api/interviews/I01/assessment', { ...exec, db });
  assert.equal(byExec.status, 200);
  assert.equal(byExec.body.assessment.score, 9);

  const byAssigned = await call(routes, 'GET', '/api/interviews/I01/assessment', { user: users.intContent, db });
  assert.equal(byAssigned.status, 200);

  const byOther = await call(routes, 'GET', '/api/interviews/I01/assessment', { user: users.intComms, db });
  assert.equal(byOther.status, 403);

  const missing = await call(routes, 'GET', '/api/interviews/I03/assessment', { ...exec, db });
  assert.equal(missing.status, 404);
});

test('result is hidden from applicant until published, then triggers notification', async () => {
  const db = await confirmedDb();

  // Rejected app cannot receive result
  const rej = await call(routes, 'PUT', '/api/applications/A04/result', { ...exec, db, body: { decision: 'pass' } });
  assert.equal(rej.status, 409);
  assert.equal(rej.body.error.code, 'APPLICATION_NOT_SHORTLISTED');

  // Publish before setting result -> 409
  const noSet = await call(routes, 'POST', '/api/applications/A03/result/publish', { ...exec, db });
  assert.equal(noSet.status, 409);
  assert.equal(noSet.body.error.code, 'RESULT_NOT_SET');

  // Set pass on A01 and fail on A02
  const setA01 = await call(routes, 'PUT', '/api/applications/A01/result', { ...exec, db, body: { decision: 'pass' } });
  assert.equal(setA01.status, 200);
  assert.equal(setA01.body.application.result.publishedAt, null);

  await call(routes, 'PUT', '/api/applications/A02/result', { ...exec, db, body: { decision: 'fail' } });

  // Still hidden in applicant view
  const hidden = await call(applicationRoutes, 'GET', '/api/me/applications/A01', { user: users.studentA, db });
  assert.equal(hidden.body.application.result, null);

  // Publish A01
  const pub = await call(routes, 'POST', '/api/applications/A01/result/publish', { ...exec, db });
  assert.equal(pub.status, 200);
  assert.ok(pub.body.application.result.publishedAt);

  // Double publish -> 409
  const pub2 = await call(routes, 'POST', '/api/applications/A01/result/publish', { ...exec, db });
  assert.equal(pub2.status, 409);
  assert.equal(pub2.body.error.code, 'RESULT_ALREADY_PUBLISHED');

  // Now visible to studentA on A01, still null on A02
  const visA01 = await call(applicationRoutes, 'GET', '/api/me/applications/A01', { user: users.studentA, db });
  assert.equal(visA01.body.application.result.decision, 'pass');
  const visA02 = await call(applicationRoutes, 'GET', '/api/me/applications/A02', { user: users.studentA, db });
  assert.equal(visA02.body.application.result, null);

  // Notifications for studentA: N03 (result_published), N02, N01
  const notifs = await call(routes, 'GET', '/api/notifications', { user: users.studentA, db });
  assert.equal(notifs.status, 200);
  assert.equal(notifs.body.items.length, 3);
  assert.equal(notifs.body.items[0].type, 'result_published');
  assert.equal(notifs.body.items[0].applicationId, 'A01');

  // Empty mode returns []
  const emptyNotifs = await call(routes, 'GET', '/api/notifications', { user: users.studentA, db, mode: 'empty' });
  assert.deepEqual(emptyNotifs.body.items, []);
});

test('assessments routes declare expected roles', () => {
  assert.deepEqual(findRoute(routes, 'POST', '/api/interviews/:id/assessment').route.roles, ['interviewer']);
  assert.deepEqual(findRoute(routes, 'GET', '/api/interviews/:id/assessment').route.roles, ['executive', 'interviewer']);
  assert.deepEqual(findRoute(routes, 'PUT', '/api/applications/:id/result').route.roles, ['executive']);
  assert.deepEqual(findRoute(routes, 'POST', '/api/applications/:id/result/publish').route.roles, ['executive']);
  assert.deepEqual(findRoute(routes, 'GET', '/api/notifications').route.roles, ['applicant']);
});

