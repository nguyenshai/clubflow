import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { startScheduleTestServer } from './helpers/schedule-test-pool.js';

let ctx;

beforeEach(async () => {
  ctx = await startScheduleTestServer({ campaignStatus: 'closed', shortlistA01A02: true });
  const gen = await ctx.request('POST', '/api/schedule/generate', { body: {} });
  assert.equal(gen.status, 200);
});

afterEach(async () => {
  await ctx.close();
});

test('R6 detects applicant overlap on both affected rows and clears both when resolved to a non-overlapping slot', async () => {
  const initialRes = await ctx.request('GET', '/api/schedule');
  const initial = (await initialRes.json()).schedule;
  const i01Before = initial.items.find((x) => x.id === 'I01');
  const i02Before = initial.items.find((x) => x.id === 'I02');

  assert.equal(i01Before.state, 'conflict');
  assert.equal(i01Before.conflict.type, 'applicant_overlap');
  assert.deepEqual(i01Before.conflict.withInterviewIds, ['I02']);
  assert.equal(i02Before.state, 'conflict');
  assert.deepEqual(i02Before.conflict.withInterviewIds, ['I01']);

  // Move I02 to adjacent slot s-0920 or later slot s-0940 -> both I01 and I02 clear to proposed.
  const resolveRes = await ctx.request('POST', '/api/interviews/I02/resolve', {
    body: { slotId: 's-0920', roomId: 'room-c', interviewerId: 'u-int-comms' },
  });
  // Note: I04 (A05) is at s-0920 with u-int-comms, so let's verify moving I02 to s-0940 clears all conflicts!
  if (resolveRes.status === 200) {
    // At s-0920, u-int-comms overlaps with I04 -> interviewer_overlap! Let's assert that too, then resolve to s-0940.
    const movedBody = await resolveRes.json();
    assert.equal(movedBody.interview.state, 'conflict');
    assert.equal(movedBody.interview.conflict.type, 'interviewer_overlap');
    assert.deepEqual(movedBody.interview.conflict.withInterviewIds, ['I04']);
  }

  const cleanRes = await ctx.request('POST', '/api/interviews/I02/resolve', {
    body: { slotId: 's-0940', roomId: 'room-b', interviewerId: 'u-int-comms' },
  });
  const cleanBody = await cleanRes.json();
  assert.equal(cleanRes.status, 200);
  assert.equal(cleanBody.interview.state, 'proposed');
  assert.equal(cleanBody.interview.conflict, null);

  // Adjacent slots (I01 at 09:00-09:20 and I03 at 09:20-09:40 in room-a with u-int-content) do NOT conflict.
  const afterRes = await ctx.request('GET', '/api/schedule');
  const after = (await afterRes.json()).schedule;
  assert.equal(after.items.find((x) => x.id === 'I01').state, 'proposed');
  assert.equal(after.items.find((x) => x.id === 'I02').state, 'proposed');
  assert.equal(after.items.find((x) => x.id === 'I03').state, 'proposed');
  assert.equal(after.items.find((x) => x.id === 'I04').state, 'proposed');
});

test('R6 marks both affected rows as conflict on interviewer overlap and room overlap during schedule edits', async () => {
  // First resolve I02 cleanly to s-0940.
  await ctx.request('POST', '/api/interviews/I02/resolve', {
    body: { slotId: 's-0940', roomId: 'room-b', interviewerId: 'u-int-comms' },
  });

  // Assign unassigned I05 (A07) to same room-b at s-0940 with different interviewer u-int-content -> room_overlap with I02!
  const roomConflictRes = await ctx.request('PUT', '/api/interviews/I05', {
    body: { slotId: 's-0940', roomId: 'room-b', interviewerId: 'u-int-content' },
  });
  const roomConflictBody = await roomConflictRes.json();
  assert.equal(roomConflictRes.status, 200);
  assert.equal(roomConflictBody.interview.state, 'conflict');
  assert.equal(roomConflictBody.interview.conflict.type, 'room_overlap');
  assert.deepEqual(roomConflictBody.interview.conflict.withInterviewIds, ['I02']);

  const schedAfterRoom = (await (await ctx.request('GET', '/api/schedule')).json()).schedule;
  const i02Room = schedAfterRoom.items.find((x) => x.id === 'I02');
  assert.equal(i02Room.state, 'conflict');
  assert.equal(i02Room.conflict.type, 'room_overlap');
  assert.deepEqual(i02Room.conflict.withInterviewIds, ['I05']);

  // Move I05 to room-c at s-0900 with u-int-content -> interviewer_overlap with I01!
  const ivConflictRes = await ctx.request('PUT', '/api/interviews/I05', {
    body: { slotId: 's-0900', roomId: 'room-c', interviewerId: 'u-int-content' },
  });
  const ivConflictBody = await ivConflictRes.json();
  assert.equal(ivConflictRes.status, 200);
  assert.equal(ivConflictBody.interview.state, 'conflict');
  assert.equal(ivConflictBody.interview.conflict.type, 'interviewer_overlap');
  assert.deepEqual(ivConflictBody.interview.conflict.withInterviewIds, ['I01']);

  const schedAfterIv = (await (await ctx.request('GET', '/api/schedule')).json()).schedule;
  assert.equal(schedAfterIv.items.find((x) => x.id === 'I01').state, 'conflict');
  assert.equal(schedAfterIv.items.find((x) => x.id === 'I02').state, 'proposed');
});

test('R6 refuses resolve on non-conflict rows and validates slotId, roomId, interviewerId and unknown interviews', async () => {
  const notConflict = await ctx.request('POST', '/api/interviews/I03/resolve', {
    body: { slotId: 's-0920', roomId: 'room-a', interviewerId: 'u-int-content' },
  });
  assert.equal(notConflict.status, 409);
  assert.equal((await notConflict.json()).error.code, 'NOT_A_CONFLICT');

  const before = structuredClone(ctx.pool.state);
  const invalidEdit = await ctx.request('PUT', '/api/interviews/I05', {
    body: { slotId: 's-9999', roomId: 'room-z', interviewerId: 'u-unknown' },
  });
  const invalidBody = await invalidEdit.json();
  assert.equal(invalidEdit.status, 400);
  assert.deepEqual(invalidBody.error.fields, {
    slotId: 'Choose a slot from the schedule.',
    roomId: 'Choose a room from the list.',
    interviewerId: 'Choose an interviewer from the list.',
  });
  assert.deepEqual(ctx.pool.state, before);

  const missingRes = await ctx.request('PUT', '/api/interviews/I999', {
    body: { slotId: 's-0940', roomId: 'room-c', interviewerId: 'u-int-content' },
  });
  assert.equal(missingRes.status, 404);
  assert.equal((await missingRes.json()).error.code, 'NOT_FOUND');
});

test('R6 saves draft schedule timestamp and exports UTF-8 CSV rows', async () => {
  const saveRes = await ctx.request('POST', '/api/schedule/save');
  const saveBody = await saveRes.json();
  assert.equal(saveRes.status, 200);
  assert.ok(saveBody.schedule.savedAt);

  const exportRes = await ctx.request('GET', '/api/schedule/export');
  assert.equal(exportRes.status, 200);
  assert.match(exportRes.headers.get('content-type') ?? '', /^text\/csv/i);
  const text = await exportRes.text();
  assert.ok(text.includes('id,applicationId,applicant,studentId,position,state,start,end,room,interviewer'));
  assert.ok(text.includes('I01,A01,Student A,24120001,Content,conflict'));
});
