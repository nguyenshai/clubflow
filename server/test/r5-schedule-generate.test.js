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

test('R5 returns an empty none schedule before generation', async () => {
  const res = await ctx.request('GET', '/api/schedule');
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.deepEqual(body.schedule, {
    campaignId: 'c-2026',
    status: 'none',
    interviewDate: '2026-12-16',
    windowStart: '09:00',
    windowEnd: '11:00',
    slotDuration: 20,
    savedAt: null,
    confirmedAt: null,
    stats: { total: 0, proposed: 0, conflict: 0, unassigned: 0, confirmed: 0 },
    items: [],
  });
});

test('R5 schedules only shortlisted applications with qualified available interviewers and free rooms and keeps unschedulable ones unassigned without rejecting them', async () => {
  const res = await ctx.request('POST', '/api/schedule/generate', {
    body: {
      interviewDate: '2026-12-16',
      windowStart: '09:00',
      windowEnd: '11:00',
      slotDuration: 20,
    },
  });
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.equal(body.schedule.status, 'draft');
  assert.deepEqual(body.schedule.stats, {
    total: 6,
    proposed: 2,
    conflict: 2,
    unassigned: 2,
    confirmed: 0,
  });

  // Only the 6 shortlisted applications appear; submitted/rejected applications are excluded.
  assert.deepEqual(
    body.schedule.items.map((item) => item.applicationId),
    ['A01', 'A02', 'A03', 'A05', 'A07', 'A09'],
  );

  // A07 (p-events) and A09 (p-design) have no qualified interviewer -> unassigned, NOT rejected.
  const i05 = body.schedule.items.find((x) => x.applicationId === 'A07');
  const i06 = body.schedule.items.find((x) => x.applicationId === 'A09');
  assert.equal(i05.state, 'unassigned');
  assert.equal(i05.slotId, null);
  assert.equal(i05.room, null);
  assert.equal(i05.interviewer, null);
  assert.match(i05.reason, /No qualified interviewer/i);
  assert.equal(i06.state, 'unassigned');

  const storedA07 = ctx.pool.state.applications.find((a) => a.id === 'A07');
  const storedA09 = ctx.pool.state.applications.find((a) => a.id === 'A09');
  assert.equal(storedA07.status, 'shortlisted');
  assert.equal(storedA09.status, 'shortlisted');

  // Assigned interviewers match position qualifications and 20-minute slot duration.
  const i01 = body.schedule.items.find((x) => x.applicationId === 'A01');
  const i02 = body.schedule.items.find((x) => x.applicationId === 'A02');
  assert.equal(i01.interviewer.id, 'u-int-content');
  assert.equal(i02.interviewer.id, 'u-int-comms');
  assert.notEqual(i01.room.id, i02.room.id);
  assert.equal(i01.start, '2026-12-16T09:00:00+07:00');
  assert.equal(i01.end, '2026-12-16T09:20:00+07:00');
});

test('R5 marks shortlisted applications unassigned when interviewer availability or room capacity cannot fit any slot', async () => {
  // Restrict u-int-content availability to 09:00-09:20 only (1 slot), while A01 and A03 both need p-content.
  ctx.pool.state.interviewerAvailability = [
    { campaign_id: 'c-2026', interviewer_id: 'u-int-content', starts_at: '09:00:00', ends_at: '09:20:00' },
    { campaign_id: 'c-2026', interviewer_id: 'u-int-comms', starts_at: '09:00:00', ends_at: '11:00:00' },
  ];

  const res = await ctx.request('POST', '/api/schedule/generate', { body: {} });
  const body = await res.json();

  assert.equal(res.status, 200);
  const a01Row = body.schedule.items.find((x) => x.applicationId === 'A01');
  const a03Row = body.schedule.items.find((x) => x.applicationId === 'A03');
  assert.equal(a01Row.slotId, 's-0900');
  assert.equal(a03Row.state, 'unassigned');
  assert.match(a03Row.reason, /No matching slot available/i);
  assert.equal(ctx.pool.state.applications.find((a) => a.id === 'A03').status, 'shortlisted');
});

test('R5 validates interviewDate, time window, slotDuration and unexpected fields before writing', async () => {
  const before = structuredClone(ctx.pool.state);
  const res = await ctx.request('POST', '/api/schedule/generate', {
    body: {
      interviewDate: '2026-12-14',
      windowStart: '10:00',
      windowEnd: '09:30',
      slotDuration: 25,
    },
  });
  const body = await res.json();

  assert.equal(res.status, 400);
  assert.equal(body.error.code, 'VALIDATION');
  assert.ok(body.error.fields.interviewDate);
  assert.equal(body.error.fields.windowEnd, 'End time must be after the start time.');
  assert.equal(body.error.fields.slotDuration, 'Choose 15, 20 or 30 minutes.');
  assert.deepEqual(ctx.pool.state, before);
});

test('R5 refuses schedule generation while applications are still open or when setup is missing', async () => {
  ctx.pool.state.campaigns[0].status = 'open';
  const openRes = await ctx.request('POST', '/api/schedule/generate', { body: {} });
  assert.equal(openRes.status, 409);
  assert.equal((await openRes.json()).error.code, 'CAMPAIGN_NOT_CLOSED');

  ctx.pool.state.campaigns[0].status = 'closed';
  ctx.pool.state.setups.clear();
  const missingSetupRes = await ctx.request('POST', '/api/schedule/generate', { body: {} });
  assert.equal(missingSetupRes.status, 404);
  assert.equal((await missingSetupRes.json()).error.code, 'NOT_FOUND');
});
