import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { startScheduleTestServer } from './helpers/schedule-test-pool.js';

let ctx;

beforeEach(async () => {
  ctx = await startScheduleTestServer({ campaignStatus: 'closed', shortlistA01A02: true });
});

afterEach(async () => {
  await ctx.close();
});

test('R7 refuses schedule confirmation when applications are open, when no draft exists, or when unreviewed, unassigned or conflict rows remain', async () => {
  // 1. No draft schedule yet -> 409 NO_SCHEDULE
  const noDraftRes = await ctx.request('POST', '/api/schedule/confirm');
  assert.equal(noDraftRes.status, 409);
  assert.equal((await noDraftRes.json()).error.code, 'NO_SCHEDULE');

  // 2. Campaign still open -> 409 CAMPAIGN_NOT_CLOSED
  ctx.pool.state.campaigns[0].status = 'open';
  const openRes = await ctx.request('POST', '/api/schedule/confirm');
  assert.equal(openRes.status, 409);
  assert.equal((await openRes.json()).error.code, 'CAMPAIGN_NOT_CLOSED');

  // 3. Generate draft while A06, A08, A12 remain submitted, I01/I02 conflict, I05/I06 unassigned -> 409 SCHEDULE_INCOMPLETE
  ctx.pool.state.campaigns[0].status = 'closed';
  await ctx.request('POST', '/api/schedule/generate', { body: {} });

  const incompleteRes = await ctx.request('POST', '/api/schedule/confirm');
  const incompleteBody = await incompleteRes.json();
  assert.equal(incompleteRes.status, 409);
  assert.equal(incompleteBody.error.code, 'SCHEDULE_INCOMPLETE');
  assert.deepEqual(incompleteBody.error.details, {
    unassigned: ['A07', 'A09'],
    conflict: ['A01', 'A02'],
    unreviewed: ['A06', 'A08', 'A12'],
  });
  assert.equal(ctx.pool.state.setups.get('c-2026').schedule_status, 'draft');
});

test('R7 confirms schedule once all prerequisites hold, creates applicant notifications, and locks schedule, setup and campaign against further edits', async () => {
  await ctx.request('POST', '/api/schedule/generate', { body: {} });

  // Resolve I02 conflict and assign I05, I06.
  await ctx.request('POST', '/api/interviews/I02/resolve', {
    body: { slotId: 's-0940', roomId: 'room-b', interviewerId: 'u-int-comms' },
  });
  await ctx.request('PUT', '/api/interviews/I05', {
    body: { slotId: 's-0940', roomId: 'room-c', interviewerId: 'u-int-content' },
  });
  await ctx.request('PUT', '/api/interviews/I06', {
    body: { slotId: 's-1020', roomId: 'room-c', interviewerId: 'u-int-comms' },
  });

  // Still 3 unreviewed applications (A06, A08, A12) -> must still refuse!
  const stillUnreviewed = await ctx.request('POST', '/api/schedule/confirm');
  assert.equal(stillUnreviewed.status, 409);
  assert.deepEqual((await stillUnreviewed.json()).error.details, {
    unassigned: [],
    conflict: [],
    unreviewed: ['A06', 'A08', 'A12'],
  });

  // Mark remaining submitted applications as rejected.
  for (const app of ctx.pool.state.applications) {
    if (app.status === 'submitted') app.status = 'rejected';
  }

  // Confirm succeeds!
  const confirmRes = await ctx.request('POST', '/api/schedule/confirm');
  const confirmBody = await confirmRes.json();
  assert.equal(confirmRes.status, 200);
  assert.equal(confirmBody.schedule.status, 'confirmed');
  assert.ok(confirmBody.schedule.confirmedAt);
  assert.deepEqual(confirmBody.schedule.stats, {
    total: 6,
    proposed: 0,
    conflict: 0,
    unassigned: 0,
    confirmed: 6,
  });
  assert.ok(confirmBody.schedule.items.every((item) => item.state === 'confirmed'));
  assert.equal(ctx.pool.state.notifications.length, 6);

  // Snapshot confirmed state and verify immutability across all locked endpoints.
  const lockedSnapshot = structuredClone(ctx.pool.state);

  const [regenRes, editRes, resolveRes, saveRes, reconfirmRes, setupPutRes, campaignPutRes] = await Promise.all([
    ctx.request('POST', '/api/schedule/generate', { body: {} }),
    ctx.request('PUT', '/api/interviews/I01', {
      body: { slotId: 's-1000', roomId: 'room-a', interviewerId: 'u-int-content' },
    }),
    ctx.request('POST', '/api/interviews/I01/resolve', {
      body: { slotId: 's-1000', roomId: 'room-a', interviewerId: 'u-int-content' },
    }),
    ctx.request('POST', '/api/schedule/save'),
    ctx.request('POST', '/api/schedule/confirm'),
    ctx.request('PUT', '/api/interview-setup', {
      body: {
        interviewDate: '2026-12-16',
        windowStart: '09:00',
        windowEnd: '11:00',
        slotDuration: 20,
        roomIds: ['room-a', 'room-b', 'room-c'],
        interviewers: [
          { userId: 'u-int-content', positionIds: ['p-content'], availability: [{ start: '09:00', end: '11:00' }] },
        ],
      },
    }),
    ctx.request('PUT', '/api/campaigns/c-2026', {
      body: {
        name: 'Updated',
        club: 'SAB',
        description: 'Desc',
        instructions: 'Inst',
        opensAt: '2026-11-16T00:00:00+07:00',
        closesAt: '2026-12-14T23:59:00+07:00',
        departments: [
          { id: 'd-media', name: 'Media', positions: [{ id: 'p-content', title: 'Content', quota: 3, description: 'D', requirements: 'R' }] },
        ],
      },
    }),
  ]);

  for (const res of [regenRes, editRes, resolveRes, saveRes, reconfirmRes, setupPutRes, campaignPutRes]) {
    assert.equal(res.status, 409);
    assert.equal((await res.json()).error.code, 'SCHEDULE_CONFIRMED');
  }
  assert.deepEqual(ctx.pool.state, lockedSnapshot);
});
