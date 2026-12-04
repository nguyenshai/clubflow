import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';

const jwtSecret = 'test-secret-for-interview-setup';
const openCampaign = {
  id: 'c-open',
  status: 'open',
  closes_at: new Date('2027-02-05T16:59:00.000Z'),
  opened_at: new Date('2027-01-10T00:00:00.000Z'),
};

function createTestPool() {
  let state = {
    campaigns: [openCampaign],
    users: [
      { id: 'u-exec', name: 'Executive', role: 'executive' },
      { id: 'u-applicant', name: 'Applicant', role: 'applicant' },
      { id: 'u-int', name: 'Interviewer', role: 'interviewer' },
      { id: 'u-other', name: 'Other interviewer', role: 'interviewer' },
    ],
    rooms: [
      { id: 'room-a', name: 'Room A' },
      { id: 'room-b', name: 'Room B' },
    ],
    positions: [
      { id: 'p-open', campaign_id: 'c-open', title: 'Content' },
      { id: 'p-other', campaign_id: 'c-other', title: 'Other' },
    ],
    setups: new Map([['c-open', {
      campaign_id: 'c-open',
      interview_date: '2027-02-06',
      window_start: '09:00:00',
      window_end: '10:00:00',
      slot_duration_minutes: 20,
      schedule_status: 'none',
    }]]),
    setupRooms: new Set(['c-open:room-a']),
    slots: new Map(),
    qualifications: [
      { campaign_id: 'c-open', interviewer_id: 'u-int', position_id: 'p-open' },
    ],
    availabilities: [
      { campaign_id: 'c-open', interviewer_id: 'u-int', starts_at: '09:00:00', ends_at: '10:00:00' },
    ],
    applicationAvailability: [
      { campaign_id: 'c-open', slot_id: 's-0940' },
    ],
  };
  let transactionSnapshot;

  function addSlots(campaignId, start, end, duration) {
    const [startHour, startMinute] = start.split(':').map(Number);
    const [endHour, endMinute] = end.split(':').map(Number);
    const endMinutes = endHour * 60 + endMinute;
    for (let minute = startHour * 60 + startMinute; minute + duration <= endMinutes; minute += duration) {
      const startTime = `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}:00`;
      const slotEnd = minute + duration;
      const endTime = `${String(Math.floor(slotEnd / 60)).padStart(2, '0')}:${String(slotEnd % 60).padStart(2, '0')}:00`;
      const id = `s-${startTime.slice(0, 2)}${startTime.slice(3, 5)}`;
      state.slots.set(`${campaignId}:${id}`, {
        campaign_id: campaignId,
        id,
        starts_at: startTime,
        ends_at: endTime,
      });
    }
  }
  addSlots('c-open', '09:00', '10:00', 20);

  async function query(text, values = []) {
    const sql = text.replace(/\s+/g, ' ').trim();
    if (sql === 'BEGIN') {
      transactionSnapshot = structuredClone(state);
      return { rows: [], rowCount: 0 };
    }
    if (sql === 'COMMIT') {
      transactionSnapshot = undefined;
      return { rows: [], rowCount: 0 };
    }
    if (sql === 'ROLLBACK') {
      state = transactionSnapshot;
      transactionSnapshot = undefined;
      return { rows: [], rowCount: 0 };
    }

    if (sql.includes("FROM campaigns WHERE status = 'open'")) {
      const campaign = state.campaigns.find((item) => item.status === 'open');
      return { rows: campaign ? [campaign] : [], rowCount: campaign ? 1 : 0 };
    }
    if (sql.includes("FROM campaigns WHERE status = 'closed'")) {
      const campaign = state.campaigns
        .filter((item) => item.status === 'closed')
        .sort((left, right) => new Date(right.opened_at) - new Date(left.opened_at))[0];
      return { rows: campaign ? [campaign] : [], rowCount: campaign ? 1 : 0 };
    }
    if (sql.includes('FROM campaigns WHERE id = $1')) {
      const campaign = state.campaigns.find((item) => item.id === values[0]);
      return { rows: campaign ? [campaign] : [], rowCount: campaign ? 1 : 0 };
    }
    if (sql.includes("FROM interview_setups") && sql.includes("schedule_status = 'confirmed'")) {
      const setup = state.setups.get(values[0]);
      const rows = setup?.schedule_status === 'confirmed' ? [setup] : [];
      return { rows, rowCount: rows.length };
    }
    if (sql.includes('FROM interview_setups WHERE campaign_id = $1')) {
      const setup = state.setups.get(values[0]);
      return { rows: setup ? [setup] : [], rowCount: setup ? 1 : 0 };
    }
    if (sql.startsWith('SELECT') && sql.includes('FROM interview_setup_rooms')) {
      const rows = [...state.setupRooms]
        .filter((key) => key.startsWith(`${values[0]}:`))
        .map((key) => ({ room_id: key.slice(key.indexOf(':') + 1) }));
      return { rows, rowCount: rows.length };
    }
    if (sql.startsWith('SELECT') && sql.includes('FROM interviewer_position_qualifications')) {
      const rows = state.qualifications
        .filter((item) => item.campaign_id === values[0])
        .map((item) => ({
          user_id: item.interviewer_id,
          name: state.users.find((user) => user.id === item.interviewer_id)?.name,
          position_id: item.position_id,
        }));
      return { rows, rowCount: rows.length };
    }
    if (sql.startsWith('SELECT') && sql.includes('FROM interviewer_availability')) {
      const rows = state.availabilities
        .filter((item) => item.campaign_id === values[0])
        .map((item) => ({
          user_id: item.interviewer_id,
          starts_at: item.starts_at,
          ends_at: item.ends_at,
        }));
      return { rows, rowCount: rows.length };
    }
    if (sql.startsWith('SELECT') && sql.includes('FROM interview_slots')) {
      const rows = [...state.slots.values()]
        .filter((item) => item.campaign_id === values[0])
        .sort((left, right) => left.starts_at.localeCompare(right.starts_at));
      return { rows, rowCount: rows.length };
    }
    if (sql.startsWith('SELECT') && sql.includes('FROM application_availability')) {
      const rows = [...new Set(state.applicationAvailability
        .filter((item) => item.campaign_id === values[0])
        .map((item) => item.slot_id))]
        .map((slot_id) => ({ slot_id }));
      return { rows, rowCount: rows.length };
    }
    if (sql.includes('FROM rooms')) {
      const rows = state.rooms.filter((room) => !sql.includes('ANY') || values[0].includes(room.id));
      return { rows, rowCount: rows.length };
    }
    if (sql.includes('FROM users') && sql.includes("role = 'interviewer'")) {
      const rows = state.users.filter((user) => (
        user.role === 'interviewer' &&
        (!sql.includes('ANY') || values[0].includes(user.id))
      )).map((user) => (
        sql.startsWith('SELECT id, name') ? { id: user.id, name: user.name } : { id: user.id }
      ));
      return { rows, rowCount: rows.length };
    }
    if (sql.includes('FROM positions WHERE campaign_id = $1')) {
      const rows = state.positions.filter((position) => position.campaign_id === values[0]);
      return { rows, rowCount: rows.length };
    }

    if (sql.startsWith('INSERT INTO interview_setups')) {
      const [campaignId, date, start, end, duration] = values;
      const setup = state.setups.get(campaignId) ?? {
        campaign_id: campaignId,
        schedule_status: 'none',
      };
      Object.assign(setup, {
        interview_date: date,
        window_start: start,
        window_end: end,
        slot_duration_minutes: duration,
      });
      state.setups.set(campaignId, setup);
      return { rows: [setup], rowCount: 1 };
    }
    if (sql.startsWith('DELETE FROM interview_setup_rooms')) {
      const prefix = `${values[0]}:`;
      state.setupRooms = new Set([...state.setupRooms].filter((key) => !key.startsWith(prefix)));
      return { rows: [], rowCount: 0 };
    }
    if (sql.startsWith('INSERT INTO interview_setup_rooms')) {
      state.setupRooms.add(`${values[0]}:${values[1]}`);
      return { rows: [], rowCount: 1 };
    }
    if (sql.startsWith('INSERT INTO interview_slots')) {
      const [campaignId, id, start, end] = values;
      state.slots.set(`${campaignId}:${id}`, {
        campaign_id: campaignId,
        id,
        starts_at: start,
        ends_at: end,
      });
      return { rows: [], rowCount: 1 };
    }
    if (sql.startsWith('DELETE FROM interview_slots')) {
      const [campaignId, keptIds] = values;
      for (const [key, slot] of state.slots) {
        if (slot.campaign_id === campaignId && !keptIds.includes(slot.id)) state.slots.delete(key);
      }
      return { rows: [], rowCount: 0 };
    }
    if (sql.startsWith('DELETE FROM interviewer_position_qualifications')) {
      state.qualifications = state.qualifications.filter((item) => item.campaign_id !== values[0]);
      return { rows: [], rowCount: 0 };
    }
    if (sql.startsWith('INSERT INTO interviewer_position_qualifications')) {
      const [campaignId, interviewerId, positionId] = values;
      state.qualifications.push({
        campaign_id: campaignId,
        interviewer_id: interviewerId,
        position_id: positionId,
      });
      return { rows: [], rowCount: 1 };
    }
    if (sql.startsWith('DELETE FROM interviewer_availability')) {
      state.availabilities = state.availabilities.filter((item) => item.campaign_id !== values[0]);
      return { rows: [], rowCount: 0 };
    }
    if (sql.startsWith('INSERT INTO interviewer_availability')) {
      const [campaignId, interviewerId, start, end] = values;
      state.availabilities.push({
        campaign_id: campaignId,
        interviewer_id: interviewerId,
        starts_at: start,
        ends_at: end,
      });
      return { rows: [], rowCount: 1 };
    }

    throw new Error(`Unexpected interview setup query: ${sql}`);
  }

  return {
    query,
    async connect() {
      return { query, release() {} };
    },
    get state() {
      return state;
    },
    set state(value) {
      state = value;
    },
  };
}

let server;
let baseUrl;
let pool;
const tokens = Object.fromEntries(
  ['executive', 'applicant', 'interviewer'].map((role) => [
    role,
    jwt.sign(
      { name: role, role },
      jwtSecret,
      { subject: `u-${role}`, expiresIn: '1h' },
    ),
  ]),
);

beforeEach(async () => {
  pool = createTestPool();
  server = createApp({ pool, jwtSecret }).listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

afterEach(async () => {
  await new Promise((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

async function request(method, path, body, role = 'executive') {
  const token = role ? tokens[role] : null;
  return fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

function validSetup(overrides = {}) {
  return {
    interviewDate: '2027-02-06',
    windowStart: '09:00',
    windowEnd: '10:00',
    slotDuration: 20,
    roomIds: ['room-a'],
    interviewers: [{
      userId: 'u-int',
      positionIds: ['p-open'],
      availability: [{ start: '09:00', end: '10:00' }],
    }],
    ...overrides,
  };
}

test('Executive can list rooms and interviewers without exposing other account roles', async () => {
  const [roomsResponse, interviewersResponse] = await Promise.all([
    request('GET', '/api/rooms'),
    request('GET', '/api/interviewers'),
  ]);
  const [rooms, interviewers] = await Promise.all([
    roomsResponse.json(),
    interviewersResponse.json(),
  ]);

  assert.equal(roomsResponse.status, 200);
  assert.deepEqual(rooms.items, [
    { id: 'room-a', name: 'Room A' },
    { id: 'room-b', name: 'Room B' },
  ]);
  assert.equal(interviewersResponse.status, 200);
  assert.deepEqual(interviewers.items, [
    { id: 'u-int', name: 'Interviewer' },
    { id: 'u-other', name: 'Other interviewer' },
  ]);
});

test('Executive can read the saved setup with room, interviewer and availability details', async () => {
  const response = await request('GET', '/api/interview-setup');
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.deepEqual(body.setup, {
    campaignId: 'c-open',
    interviewDate: '2027-02-06',
    windowStart: '09:00',
    windowEnd: '10:00',
    slotDuration: 20,
    roomIds: ['room-a'],
    interviewers: [{
      userId: 'u-int',
      name: 'Interviewer',
      positionIds: ['p-open'],
      availability: [{ start: '09:00', end: '10:00' }],
    }],
  });
});

test('applicants and Executives can read generated slots; interviewers cannot', async () => {
  const [applicantResponse, executiveResponse, interviewerResponse] = await Promise.all([
    request('GET', '/api/interview-setup/slots', undefined, 'applicant'),
    request('GET', '/api/interview-setup/slots'),
    request('GET', '/api/interview-setup/slots', undefined, 'interviewer'),
  ]);
  const [applicantSlots, executiveSlots, forbidden] = await Promise.all([
    applicantResponse.json(),
    executiveResponse.json(),
    interviewerResponse.json(),
  ]);

  assert.equal(applicantResponse.status, 200);
  assert.deepEqual(applicantSlots.items.map((slot) => slot.id), ['s-0900', 's-0920', 's-0940']);
  assert.equal(applicantSlots.items[0].start, '2027-02-06T09:00:00+07:00');
  assert.equal(applicantSlots.items[2].end, '2027-02-06T10:00:00+07:00');
  assert.equal(executiveResponse.status, 200);
  assert.deepEqual(executiveSlots, applicantSlots);
  assert.equal(interviewerResponse.status, 403);
  assert.equal(forbidden.error.code, 'FORBIDDEN');
});

test('missing setup is 404 for the Executive and gives applicants an empty slot list', async () => {
  pool.state.setups.delete('c-open');
  const [setupResponse, slotsResponse] = await Promise.all([
    request('GET', '/api/interview-setup'),
    request('GET', '/api/interview-setup/slots', undefined, 'applicant'),
  ]);

  assert.equal(setupResponse.status, 404);
  assert.equal((await setupResponse.json()).error.code, 'NOT_FOUND');
  assert.equal(slotsResponse.status, 200);
  assert.deepEqual(await slotsResponse.json(), { items: [] });

  const savedResponse = await request('PUT', '/api/interview-setup', validSetup());
  assert.equal(savedResponse.status, 200);
  assert.equal((await savedResponse.json()).setup.campaignId, 'c-open');
});

test('PUT replaces setup details and regenerates slots without losing selected slots', async () => {
  const response = await request('PUT', '/api/interview-setup', validSetup({
    windowEnd: '10:20',
    roomIds: ['room-b'],
  }));
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.setup.campaignId, 'c-open');
  assert.equal(body.setup.windowEnd, '10:20');
  assert.deepEqual(body.setup.roomIds, ['room-b']);
  assert.deepEqual(body.setup.interviewers[0].availability, [{ start: '09:00', end: '10:00' }]);
  assert.deepEqual(
    [...pool.state.slots.values()]
      .filter((slot) => slot.campaign_id === 'c-open')
      .map((slot) => slot.id)
      .sort(),
    ['s-0900', 's-0920', 's-0940', 's-1000'].sort(),
  );
  assert.equal(pool.state.setupRooms.has('c-open:room-a'), false);
  assert.equal(pool.state.setupRooms.has('c-open:room-b'), true);
});

test('PUT validates all setup fields before writing any changes', async () => {
  const before = structuredClone(pool.state);
  const response = await request('PUT', '/api/interview-setup', validSetup({
    interviewDate: '2027-02-05',
    windowStart: '10:00',
    windowEnd: '09:00',
    slotDuration: 25,
    roomIds: [],
    interviewers: [{
      userId: 'u-applicant',
      positionIds: ['p-other'],
      availability: [
        { start: '08:00', end: '11:00' },
        { start: '10:00', end: '09:30' },
      ],
    }],
  }));
  const result = await response.json();

  assert.equal(response.status, 400);
  assert.equal(result.error.code, 'VALIDATION');
  assert.ok(result.error.fields.interviewDate);
  assert.ok(result.error.fields.windowEnd);
  assert.ok(result.error.fields.slotDuration);
  assert.ok(result.error.fields.roomIds);
  assert.ok(result.error.fields['interviewers.0.userId']);
  assert.ok(result.error.fields['interviewers.0.positionIds']);
  assert.ok(result.error.fields['interviewers.0.availability.0.start']);
  assert.ok(result.error.fields['interviewers.0.availability.1.end']);
  assert.deepEqual(pool.state, before);
});

test('PUT refuses to remove a slot selected by an applicant and leaves setup unchanged', async () => {
  const before = structuredClone(pool.state);
  const response = await request('PUT', '/api/interview-setup', validSetup({
    slotDuration: 30,
  }));
  const result = await response.json();

  assert.equal(response.status, 409);
  assert.equal(result.error.code, 'SLOTS_IN_USE');
  assert.deepEqual(result.error.details.slotIds, ['s-0940']);
  assert.deepEqual(pool.state, before);
});

test('PUT locks the setup after schedule confirmation', async () => {
  pool.state.setups.get('c-open').schedule_status = 'confirmed';
  const before = structuredClone(pool.state);
  const response = await request('PUT', '/api/interview-setup', validSetup({
    windowEnd: '10:20',
  }));
  const result = await response.json();

  assert.equal(response.status, 409);
  assert.equal(result.error.code, 'SCHEDULE_CONFIRMED');
  assert.deepEqual(pool.state, before);
});

test('PUT generates only whole slots and deletes unused slots', async () => {
  pool.state.applicationAvailability = [];
  const response = await request('PUT', '/api/interview-setup', validSetup({
    windowEnd: '10:10',
    slotDuration: 30,
  }));
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.setup.windowEnd, '10:10');
  assert.deepEqual(
    [...pool.state.slots.values()]
      .filter((slot) => slot.campaign_id === 'c-open')
      .map((slot) => slot.id)
      .sort(),
    ['s-0900', 's-0930'],
  );
});

test('setup endpoints require the documented roles', async () => {
  const [roomsResponse, setupResponse, slotsResponse] = await Promise.all([
    request('GET', '/api/rooms', undefined, null),
    request('GET', '/api/interview-setup', undefined, 'applicant'),
    request('PUT', '/api/interview-setup', validSetup(), 'applicant'),
  ]);

  assert.equal(roomsResponse.status, 401);
  assert.equal((await roomsResponse.json()).error.code, 'UNAUTHENTICATED');
  assert.equal(setupResponse.status, 403);
  assert.equal((await setupResponse.json()).error.code, 'FORBIDDEN');
  assert.equal(slotsResponse.status, 403);
  assert.equal((await slotsResponse.json()).error.code, 'FORBIDDEN');
});

test('setup endpoints report not found when there is no active campaign', async () => {
  pool.state.campaigns = [];
  const [setupResponse, putResponse, slotsResponse] = await Promise.all([
    request('GET', '/api/interview-setup'),
    request('PUT', '/api/interview-setup', validSetup()),
    request('GET', '/api/interview-setup/slots', undefined, 'applicant'),
  ]);

  assert.equal(setupResponse.status, 404);
  assert.equal(putResponse.status, 404);
  assert.equal(slotsResponse.status, 200);
  assert.deepEqual(await slotsResponse.json(), { items: [] });
});
