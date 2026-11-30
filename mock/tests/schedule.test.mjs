// Tests for mock/routes/schedule.mjs — run: node --test "mock/tests/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { routes, recomputeConflicts } from '../routes/schedule.mjs';
import { routes as campaignRoutes } from '../routes/campaigns.mjs';
import { routes as applicationRoutes } from '../routes/applications.mjs';
import { call, findRoute, freshDb, users } from '../lib/testing.mjs';

const exec = { user: users.exec };

function setupClosedCampaignDb() {
  const db = freshDb();
  // Shortlist A01 & A02, close c-2026 (same state left by 04-applications.md)
  db.applications.find((a) => a.id === 'A01').status = 'shortlisted';
  db.applications.find((a) => a.id === 'A02').status = 'shortlisted';
  db.campaign.status = 'closed';
  return db;
}

function rejectRemaining(db) {
  for (const app of db.applications) {
    if (app.status === 'submitted') app.status = 'rejected';
  }
}

test('GET /api/schedule before generate returns status none and zero stats', async () => {
  const r = await call(routes, 'GET', '/api/schedule', exec);
  assert.equal(r.status, 200);
  assert.equal(r.body.schedule.status, 'none');
  assert.deepEqual(r.body.schedule.items, []);
  assert.deepEqual(r.body.schedule.stats, { total: 0, proposed: 0, conflict: 0, unassigned: 0, confirmed: 0 });
});

test('POST /api/schedule/generate fails with 409 if campaign is still open', async () => {
  const r = await call(routes, 'POST', '/api/schedule/generate', exec);
  assert.equal(r.status, 409);
  assert.equal(r.body.error.code, 'CAMPAIGN_NOT_CLOSED');
});

test('POST /api/schedule/generate validates date, time window and slotDuration', async () => {
  const db = setupClosedCampaignDb();
  const r = await call(routes, 'POST', '/api/schedule/generate', {
    ...exec,
    db,
    body: { interviewDate: '2026-12-10', windowStart: '10:00', windowEnd: '09:30', slotDuration: 25 },
  });
  assert.equal(r.status, 400);
  assert.equal(r.body.error.code, 'VALIDATION');
  assert.ok(r.body.error.fields.interviewDate);
  assert.ok(r.body.error.fields.windowEnd);
  assert.ok(r.body.error.fields.slotDuration);
});

test('generate on closed c-2026 yields 2 proposed, 2 real conflict (A01 & A02) and 2 unassigned (A07 & A09)', async () => {
  const db = setupClosedCampaignDb();
  const r = await call(routes, 'POST', '/api/schedule/generate', { ...exec, db, body: {} });
  assert.equal(r.status, 200);
  const s = r.body.schedule;
  assert.equal(s.status, 'draft');
  assert.deepEqual(s.stats, { total: 6, proposed: 2, conflict: 2, unassigned: 2, confirmed: 0 });

  const i01 = s.items.find((i) => i.applicationId === 'A01');
  const i02 = s.items.find((i) => i.applicationId === 'A02');
  assert.equal(i01.state, 'conflict');
  assert.equal(i02.state, 'conflict');
  assert.equal(i01.slotId, 's-0900');
  assert.equal(i02.slotId, 's-0900');
  assert.equal(i01.conflict.type, 'applicant_overlap');
  assert.deepEqual(i01.conflict.withInterviewIds, [i02.id]);
  assert.deepEqual(i02.conflict.withInterviewIds, [i01.id]);

  const i05 = s.items.find((i) => i.applicationId === 'A07');
  const i06 = s.items.find((i) => i.applicationId === 'A09');
  assert.equal(i05.state, 'unassigned');
  assert.equal(i06.state, 'unassigned');
});

test('adjacent slots (09:00-09:20 and 09:20-09:40) do not conflict', () => {
  const items = [
    {
      id: 'I01',
      applicationId: 'A01',
      applicant: { id: 'u-studenta', name: 'Student A', studentId: '24120001' },
      position: { id: 'p-content', title: 'Content', department: 'Media' },
      state: 'proposed',
      slotId: 's-0900',
      start: '2026-12-16T09:00:00+07:00',
      end: '2026-12-16T09:20:00+07:00',
      room: { id: 'room-a', name: 'Room A' },
      interviewer: { id: 'u-int-content', name: 'Trần Quốc Bảo' },
      conflict: null,
    },
    {
      id: 'I02',
      applicationId: 'A02',
      applicant: { id: 'u-studenta', name: 'Student A', studentId: '24120001' },
      position: { id: 'p-comms', title: 'Communications', department: 'Media' },
      state: 'proposed',
      slotId: 's-0920',
      start: '2026-12-16T09:20:00+07:00',
      end: '2026-12-16T09:40:00+07:00',
      room: { id: 'room-a', name: 'Room A' },
      interviewer: { id: 'u-int-content', name: 'Trần Quốc Bảo' },
      conflict: null,
    },
  ];
  recomputeConflicts(items, false);
  assert.equal(items[0].state, 'proposed');
  assert.equal(items[1].state, 'proposed');
  assert.equal(items[0].conflict, null);
  assert.equal(items[1].conflict, null);
});

test('empty mode returns empty items and zero stats', async () => {
  const db = setupClosedCampaignDb();
  await call(routes, 'POST', '/api/schedule/generate', { ...exec, db, body: {} });
  const r = await call(routes, 'GET', '/api/schedule', { ...exec, db, mode: 'empty' });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.schedule.items, []);
  assert.deepEqual(r.body.schedule.stats, { total: 0, proposed: 0, conflict: 0, unassigned: 0, confirmed: 0 });
});

test('resolve, edit/assign, save, export CSV, confirm refusal and confirm success', async () => {
  const db = setupClosedCampaignDb();
  await call(routes, 'POST', '/api/schedule/generate', { ...exec, db, body: {} });

  // Confirm refused while incomplete
  const refused = await call(routes, 'POST', '/api/schedule/confirm', { ...exec, db });
  assert.equal(refused.status, 409);
  assert.equal(refused.body.error.code, 'SCHEDULE_INCOMPLETE');
  assert.deepEqual(refused.body.error.details.conflict, ['A01', 'A02']);
  assert.deepEqual(refused.body.error.details.unassigned, ['A07', 'A09']);
  assert.ok(refused.body.error.details.unreviewed.includes('A06'));

  // Resolve I03 (not a conflict) -> 409
  const badResolve = await call(routes, 'POST', '/api/interviews/I03/resolve', {
    ...exec,
    db,
    body: { slotId: 's-0920', roomId: 'room-a', interviewerId: 'u-int-content' },
  });
  assert.equal(badResolve.status, 409);
  assert.equal(badResolve.body.error.code, 'NOT_A_CONFLICT');

  // Resolve I02 -> clears both I01 and I02
  const resolved = await call(routes, 'POST', '/api/interviews/I02/resolve', {
    ...exec,
    db,
    body: { slotId: 's-0940', roomId: 'room-b', interviewerId: 'u-int-comms' },
  });
  assert.equal(resolved.status, 200);
  assert.equal(resolved.body.interview.state, 'proposed');
  assert.equal(db.schedule.items.find((i) => i.id === 'I01').state, 'proposed');

  // Assign I05 and I06 via PUT /api/interviews/:id
  const a07 = await call(routes, 'PUT', '/api/interviews/I05', {
    ...exec,
    db,
    body: { slotId: 's-0940', roomId: 'room-c', interviewerId: 'u-int-content' },
  });
  assert.equal(a07.status, 200);
  assert.equal(a07.body.interview.state, 'proposed');

  const a09 = await call(routes, 'PUT', '/api/interviews/I06', {
    ...exec,
    db,
    body: { slotId: 's-1020', roomId: 'room-c', interviewerId: 'u-int-comms' },
  });
  assert.equal(a09.status, 200);

  // Save draft
  const saved = await call(routes, 'POST', '/api/schedule/save', { ...exec, db });
  assert.equal(saved.status, 200);
  assert.ok(saved.body.schedule.savedAt);
  assert.deepEqual(saved.body.schedule.stats, { total: 6, proposed: 6, conflict: 0, unassigned: 0, confirmed: 0 });

  // Export CSV (static route before :id)
  const csv = await call(routes, 'GET', '/api/schedule/export', { ...exec, db });
  assert.equal(csv.status, 200);
  assert.match(csv.headers['Content-Type'], /^text\/csv/);
  const lines = csv.body.toString('utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  assert.equal(lines.length, 7);

  // Reject remaining submitted apps and confirm
  rejectRemaining(db);
  const confirmed = await call(routes, 'POST', '/api/schedule/confirm', { ...exec, db });
  assert.equal(confirmed.status, 200);
  assert.equal(confirmed.body.schedule.status, 'confirmed');
  assert.deepEqual(confirmed.body.schedule.stats, { total: 6, proposed: 0, conflict: 0, unassigned: 0, confirmed: 6 });

  // Check synced app.interview & notifications
  const appA01 = db.applications.find((a) => a.id === 'A01');
  assert.equal(appA01.interview.id, 'I01');
  assert.equal(appA01.interview.interviewer.id, 'u-int-content');
  assert.equal(db.notifications.filter((n) => n.userId === 'u-studenta').length, 2);

  // Confirm sets read-only locks on campaign, applications, and schedule
  const lockCamp = await call(campaignRoutes, 'PUT', '/api/campaigns/c-2026', { ...exec, db, body: { name: 'x' } });
  assert.equal(lockCamp.status, 409);
  assert.equal(lockCamp.body.error.code, 'SCHEDULE_CONFIRMED');

  const lockApp = await call(applicationRoutes, 'PUT', '/api/applications/A01/note', { ...exec, db, body: { note: 'x' } });
  assert.equal(lockApp.status, 409);
  assert.equal(lockApp.body.error.code, 'SCHEDULE_CONFIRMED');

  const lockSched = await call(routes, 'PUT', '/api/interviews/I01', {
    ...exec,
    db,
    body: { slotId: 's-1000', roomId: 'room-a', interviewerId: 'u-int-content' },
  });
  assert.equal(lockSched.status, 409);
  assert.equal(lockSched.body.error.code, 'SCHEDULE_CONFIRMED');
});

test('GET /api/interviews scopes strictly to assigned interviewer or own applicant', async () => {
  const db = setupClosedCampaignDb();
  await call(routes, 'POST', '/api/schedule/generate', { ...exec, db, body: {} });
  await call(routes, 'POST', '/api/interviews/I02/resolve', { ...exec, db, body: { slotId: 's-0940', roomId: 'room-b', interviewerId: 'u-int-comms' } });
  await call(routes, 'PUT', '/api/interviews/I05', { ...exec, db, body: { slotId: 's-0940', roomId: 'room-c', interviewerId: 'u-int-content' } });
  await call(routes, 'PUT', '/api/interviews/I06', { ...exec, db, body: { slotId: 's-1020', roomId: 'room-c', interviewerId: 'u-int-comms' } });
  rejectRemaining(db);
  await call(routes, 'POST', '/api/schedule/confirm', { ...exec, db });

  const contentList = await call(routes, 'GET', '/api/interviews', { user: users.intContent, db });
  assert.equal(contentList.status, 200);
  assert.deepEqual(contentList.body.items.map((i) => i.id), ['I01', 'I03', 'I05']);

  const studentAList = await call(routes, 'GET', '/api/interviews', { user: users.studentA, db });
  assert.equal(studentAList.status, 200);
  assert.deepEqual(studentAList.body.items.map((i) => i.id), ['I01', 'I02']);

  const studentBList = await call(routes, 'GET', '/api/interviews', { user: users.studentB, db });
  assert.equal(studentBList.status, 200);
  assert.deepEqual(studentBList.body.items, []);
});

test('schedule routes declare expected roles', () => {
  assert.deepEqual(findRoute(routes, 'GET', '/api/schedule').route.roles, ['executive']);
  assert.deepEqual(findRoute(routes, 'POST', '/api/schedule/confirm').route.roles, ['executive']);
  assert.deepEqual(findRoute(routes, 'GET', '/api/interviews').route.roles, ['interviewer', 'applicant']);
});

