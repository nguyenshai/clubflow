import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { startScheduleTestServer } from './helpers/schedule-test-pool.js';

let ctx;

async function confirmCleanSchedule(serverCtx) {
  await serverCtx.request('POST', '/api/schedule/generate', { body: {} });
  await serverCtx.request('POST', '/api/interviews/I02/resolve', {
    body: { slotId: 's-0940', roomId: 'room-b', interviewerId: 'u-int-comms' },
  });
  await serverCtx.request('PUT', '/api/interviews/I05', {
    body: { slotId: 's-0940', roomId: 'room-c', interviewerId: 'u-int-content' },
  });
  await serverCtx.request('PUT', '/api/interviews/I06', {
    body: { slotId: 's-1020', roomId: 'room-c', interviewerId: 'u-int-comms' },
  });
  const confirmRes = await serverCtx.request('POST', '/api/schedule/confirm');
  assert.equal(confirmRes.status, 200);
}

beforeEach(async () => {
  ctx = await startScheduleTestServer({
    campaignStatus: 'closed',
    shortlistA01A02: true,
    screenAllRemaining: true,
  });
});

afterEach(async () => {
  await ctx.close();
});

test('R8 refuses assessments and final results before the schedule is confirmed', async () => {
  await ctx.request('POST', '/api/schedule/generate', { body: {} });

  const assessmentRes = await ctx.request('POST', '/api/interviews/I01/assessment', {
    account: 'intContent',
    body: { score: 9, recommendation: 'pass', comments: 'Strong storytelling.' },
  });
  assert.equal(assessmentRes.status, 409);
  assert.equal((await assessmentRes.json()).error.code, 'SCHEDULE_NOT_CONFIRMED');

  const resultRes = await ctx.request('PUT', '/api/applications/A01/result', {
    account: 'exec',
    body: { decision: 'pass' },
  });
  assert.equal(resultRes.status, 409);
  assert.equal((await resultRes.json()).error.code, 'SCHEDULE_NOT_CONFIRMED');
});

test('R8 allows only the assigned interviewer to submit a single validated assessment after confirmation', async () => {
  await confirmCleanSchedule(ctx);

  // Invalid fields rejected with 400 without storing.
  const invalidRes = await ctx.request('POST', '/api/interviews/I03/assessment', {
    account: 'intContent',
    body: { score: 11, recommendation: 'pass', comments: '   ' },
  });
  const invalidBody = await invalidRes.json();
  assert.equal(invalidRes.status, 400);
  assert.equal(invalidBody.error.code, 'VALIDATION');
  assert.ok(invalidBody.error.fields.score);
  assert.ok(invalidBody.error.fields.comments);
  assert.equal(ctx.pool.state.assessments.size, 0);

  // Valid submission by assigned interviewer succeeds (201).
  const createRes = await ctx.request('POST', '/api/interviews/I01/assessment', {
    account: 'intContent',
    body: {
      score: 9,
      recommendation: 'pass',
      comments: 'Clear storytelling examples and well-structured writing samples.',
    },
  });
  const createBody = await createRes.json();
  assert.equal(createRes.status, 201);
  assert.equal(createBody.assessment.id, 'AS01');
  assert.equal(createBody.assessment.interviewId, 'I01');
  assert.equal(createBody.assessment.applicationId, 'A01');
  assert.deepEqual(createBody.assessment.interviewer, { id: 'u-int-content', name: 'Trần Quốc Bảo' });
  assert.equal(createBody.assessment.score, 9);
  assert.equal(createBody.assessment.recommendation, 'pass');

  // Second submission on same interview refused with 409 ASSESSMENT_EXISTS.
  const dupRes = await ctx.request('POST', '/api/interviews/I01/assessment', {
    account: 'intContent',
    body: { score: 8, recommendation: 'fail', comments: 'Second attempt.' },
  });
  assert.equal(dupRes.status, 409);
  assert.equal((await dupRes.json()).error.code, 'ASSESSMENT_EXISTS');

  // Executive and assigned interviewer can read; unassessed interview returns 404.
  const execRead = await ctx.request('GET', '/api/interviews/I01/assessment', { account: 'exec' });
  assert.equal(execRead.status, 200);
  assert.equal((await execRead.json()).assessment.id, 'AS01');

  const unassessedRead = await ctx.request('GET', '/api/interviews/I03/assessment', { account: 'exec' });
  assert.equal(unassessedRead.status, 404);
  assert.equal((await unassessedRead.json()).error.code, 'NOT_FOUND');
});

test('R8 lets Executive record pass/fail on shortlisted applications and hides outcomes from applicants until published', async () => {
  await confirmCleanSchedule(ctx);

  // Rejected application A04 cannot receive a result.
  const rejectedAppRes = await ctx.request('PUT', '/api/applications/A04/result', {
    account: 'exec',
    body: { decision: 'pass' },
  });
  assert.equal(rejectedAppRes.status, 409);
  assert.equal((await rejectedAppRes.json()).error.code, 'APPLICATION_NOT_SHORTLISTED');

  // Publishing before setting a result returns 409 RESULT_NOT_SET.
  const unsetPub = await ctx.request('POST', '/api/applications/A03/result/publish', { account: 'exec' });
  assert.equal(unsetPub.status, 409);
  assert.equal((await unsetPub.json()).error.code, 'RESULT_NOT_SET');

  // Record pass on A01 and fail on A02 (unpublished).
  const setA01 = await ctx.request('PUT', '/api/applications/A01/result', {
    account: 'exec',
    body: { decision: 'pass' },
  });
  const setA01Body = await setA01.json();
  assert.equal(setA01.status, 200);
  assert.deepEqual(setA01Body.application.result, { decision: 'pass', publishedAt: null });

  const setA02 = await ctx.request('PUT', '/api/applications/A02/result', {
    account: 'exec',
    body: { decision: 'fail' },
  });
  assert.equal(setA02.status, 200);

  // Before publishing, Student A has only the 2 schedule_confirmed notifications (no result_published).
  const beforeNotifs = (await (await ctx.request('GET', '/api/notifications', { account: 'studentA' })).json()).items;
  assert.deepEqual(beforeNotifs.map((n) => n.id), ['N02', 'N01']);
  assert.ok(beforeNotifs.every((n) => n.type === 'schedule_confirmed'));

  // Publish A01 -> sets publishedAt and creates N07 result_published notification for Student A.
  const pubA01 = await ctx.request('POST', '/api/applications/A01/result/publish', { account: 'exec' });
  const pubA01Body = await pubA01.json();
  assert.equal(pubA01.status, 200);
  assert.equal(pubA01Body.application.result.decision, 'pass');
  assert.ok(pubA01Body.application.result.publishedAt);

  // Second publish or editing an already-published result returns 409 RESULT_ALREADY_PUBLISHED.
  const rePub = await ctx.request('POST', '/api/applications/A01/result/publish', { account: 'exec' });
  assert.equal(rePub.status, 409);
  assert.equal((await rePub.json()).error.code, 'RESULT_ALREADY_PUBLISHED');

  const editAfterPub = await ctx.request('PUT', '/api/applications/A01/result', {
    account: 'exec',
    body: { decision: 'fail' },
  });
  assert.equal(editAfterPub.status, 409);
  assert.equal((await editAfterPub.json()).error.code, 'RESULT_ALREADY_PUBLISHED');

  // Student A now sees N07 (for A01), while unpublished A02 still has no result_published notification.
  const afterNotifs = (await (await ctx.request('GET', '/api/notifications', { account: 'studentA' })).json()).items;
  assert.deepEqual(afterNotifs.map((n) => n.id), ['N07', 'N02', 'N01']);
  assert.equal(afterNotifs[0].type, 'result_published');
  assert.equal(afterNotifs[0].applicationId, 'A01');
});
