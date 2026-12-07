import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { startScheduleTestServer, tokenFor } from './helpers/schedule-test-pool.js';

let ctx;

async function confirmAndAssessI01(serverCtx) {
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
  await serverCtx.request('POST', '/api/schedule/confirm');
  await serverCtx.request('POST', '/api/interviews/I01/assessment', {
    account: 'intContent',
    body: { score: 9, recommendation: 'pass', comments: 'Strong portfolio.' },
  });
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

test('S4 rejects missing, wrong-secret and expired tokens with 401 across schedule, interview, assessment, result and notification endpoints', async () => {
  const badSecretToken = tokenFor('exec', { secret: 'wrong-secret' });
  const expiredToken = tokenFor('exec', { expiresIn: '-10s' });

  const endpoints = [
    ['GET', '/api/schedule'],
    ['POST', '/api/schedule/generate'],
    ['PUT', '/api/interviews/I01'],
    ['POST', '/api/interviews/I01/resolve'],
    ['POST', '/api/schedule/save'],
    ['GET', '/api/schedule/export'],
    ['POST', '/api/schedule/confirm'],
    ['GET', '/api/interviews'],
    ['POST', '/api/interviews/I01/assessment'],
    ['GET', '/api/interviews/I01/assessment'],
    ['PUT', '/api/applications/A01/result'],
    ['POST', '/api/applications/A01/result/publish'],
    ['GET', '/api/notifications'],
  ];

  for (const [method, path] of endpoints) {
    for (const token of [null, badSecretToken, expiredToken]) {
      const res = await ctx.request(method, path, { token });
      assert.equal(res.status, 401, `expected 401 for ${method} ${path}`);
      assert.equal((await res.json()).error.code, 'UNAUTHENTICATED');
    }
  }
});

test('S4 enforces role boundaries on executive schedule/result routes, personal interviews and applicant notifications', async () => {
  await confirmAndAssessI01(ctx);

  // Applicants and interviewers cannot call Executive schedule or result endpoints.
  for (const account of ['studentA', 'intContent']) {
    for (const [method, path, body] of [
      ['GET', '/api/schedule'],
      ['POST', '/api/schedule/generate', {}],
      ['PUT', '/api/interviews/I01', { slotId: 's-0900', roomId: 'room-a', interviewerId: 'u-int-content' }],
      ['POST', '/api/interviews/I01/resolve', { slotId: 's-0900', roomId: 'room-a', interviewerId: 'u-int-content' }],
      ['POST', '/api/schedule/save'],
      ['GET', '/api/schedule/export'],
      ['POST', '/api/schedule/confirm'],
      ['PUT', '/api/applications/A01/result', { decision: 'pass' }],
      ['POST', '/api/applications/A01/result/publish'],
    ]) {
      const res = await ctx.request(method, path, { account, body });
      assert.equal(res.status, 403, `expected 403 for ${account} on ${method} ${path}`);
      assert.equal((await res.json()).error.code, 'FORBIDDEN');
    }
  }

  // Executive cannot call personal /api/interviews or applicant /api/notifications.
  const execInterviews = await ctx.request('GET', '/api/interviews', { account: 'exec' });
  assert.equal(execInterviews.status, 403);
  assert.equal((await execInterviews.json()).error.message, 'Only interviewers and applicants can read their interviews.');

  const execNotifs = await ctx.request('GET', '/api/notifications', { account: 'exec' });
  assert.equal(execNotifs.status, 403);
  assert.equal((await execNotifs.json()).error.message, 'Only applicants have in-app notifications.');

  const intNotifs = await ctx.request('GET', '/api/notifications', { account: 'intContent' });
  assert.equal(intNotifs.status, 403);
});

test('S4 isolates interviewer and applicant ownership and never exposes internal application notes', async () => {
  // Before confirmation, GET /api/interviews returns empty items for both roles.
  await ctx.request('POST', '/api/schedule/generate', { body: {} });
  const preConfirm = await ctx.request('GET', '/api/interviews', { account: 'intContent' });
  assert.deepEqual(await preConfirm.json(), { items: [] });

  await ctx.request('POST', '/api/interviews/I02/resolve', {
    body: { slotId: 's-0940', roomId: 'room-b', interviewerId: 'u-int-comms' },
  });
  await ctx.request('PUT', '/api/interviews/I05', {
    body: { slotId: 's-0940', roomId: 'room-c', interviewerId: 'u-int-content' },
  });
  await ctx.request('PUT', '/api/interviews/I06', {
    body: { slotId: 's-1020', roomId: 'room-c', interviewerId: 'u-int-comms' },
  });
  await ctx.request('POST', '/api/schedule/confirm');

  // int-content sees ONLY I01, I03, I05; int-comms sees ONLY I02, I04, I06; studentA sees ONLY I01, I02; studentB sees [].
  const intContentRes = await ctx.request('GET', '/api/interviews', { account: 'intContent' });
  const intContentBody = await intContentRes.json();
  assert.deepEqual(intContentBody.items.map((x) => x.id), ['I01', 'I03', 'I05']);

  const intCommsRes = await ctx.request('GET', '/api/interviews', { account: 'intComms' });
  const intCommsBody = await intCommsRes.json();
  assert.deepEqual(intCommsBody.items.map((x) => x.id), ['I04', 'I02', 'I06']);

  const studentARes = await ctx.request('GET', '/api/interviews', { account: 'studentA' });
  const studentABody = await studentARes.json();
  assert.deepEqual(studentABody.items.map((x) => x.id), ['I01', 'I02']);

  const studentBRes = await ctx.request('GET', '/api/interviews', { account: 'studentB' });
  assert.deepEqual((await studentBRes.json()).items, []);

  // Unassigned interviewer int-comms is forbidden from submitting or reading assessment on I01 (assigned to int-content).
  const wrongIntPost = await ctx.request('POST', '/api/interviews/I01/assessment', {
    account: 'intComms',
    body: { score: 7, recommendation: 'pass', comments: 'Not mine.' },
  });
  assert.equal(wrongIntPost.status, 403);
  assert.equal((await wrongIntPost.json()).error.message, 'You are not assigned to this interview.');

  await ctx.request('POST', '/api/interviews/I01/assessment', {
    account: 'intContent',
    body: { score: 9, recommendation: 'pass', comments: 'Great work.' },
  });

  const wrongIntGet = await ctx.request('GET', '/api/interviews/I01/assessment', { account: 'intComms' });
  assert.equal(wrongIntGet.status, 403);
  assert.equal((await wrongIntGet.json()).error.message, 'You are not assigned to this interview.');

  // Applicant cannot view assessments (403).
  const applicantGetAsmt = await ctx.request('GET', '/api/interviews/I01/assessment', { account: 'studentA' });
  assert.equal(applicantGetAsmt.status, 403);
  assert.equal((await applicantGetAsmt.json()).error.message, 'Applicants cannot view interview assessments.');

  // Notifications belong strictly to each applicant: studentB sees none of studentA's notifications.
  const studentBNotifs = await ctx.request('GET', '/api/notifications', { account: 'studentB' });
  assert.deepEqual((await studentBNotifs.json()).items, []);

  // Confidential screening note on A01 ("faculty newsletter column") NEVER appears in any interviewer or applicant payload.
  const serializedPayloads = JSON.stringify([intContentBody, intCommsBody, studentABody]);
  assert.ok(!serializedPayloads.includes('faculty newsletter column'));
  assert.ok(!serializedPayloads.includes('"note"'));
});
