// End-to-end mock tests for the C5 Apply screen: the requests the screen sends, built with the client's own
// helpers (apply.js), against a freshly started mock/server.mjs. So client and mock cannot drift apart.
// Follows docs/design/flows/c5-apply.md. Run: node --test "mock/tests/**/*.test.mjs"
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startMock, client, assertError } from '../../lib/testing-http.mjs';
import { findPosition, slotLabel, slotDay, existingApplicationId, toApplicationFormData } from '../../../client/src/features/applications/apply.js';

const cv = new File([Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(2000, 0x20)])], 'student-a-cv.pdf', { type: 'application/pdf' });
const form = (positionId, extra = {}) => toApplicationFormData({
  positionId,
  fullName: 'Student A',
  studentId: '24120001',
  email: 'studenta@clubflow.test',
  phone: '0901234567',
  faculty: 'Information Technology',
  studyYear: '2',
  statement: 'I organised two orientation days for my faculty.',
  availability: ['s-0900', 's-1020'],
  cv,
  ...extra,
});
const APPLICANT_VIEW_KEYS = ['id', 'interview', 'position', 'result', 'status', 'submittedAt'];

describe('normal mode', () => {
  let mock;
  let req;
  before(async () => { mock = await startMock({ MOCK_MODE: 'normal' }); req = client(mock.base); });
  after(() => mock.stop());

  test('the screen finds the position and labels the six slots', async () => {
    const current = await req('/api/campaigns/current');
    assert.equal(current.status, 200);
    assert.equal(current.data.campaign.status, 'open');
    assert.equal(findPosition(current.data.campaign, 'p-events').department, 'Logistics & Events');
    const slots = await req('/api/interview-setup/slots', { as: 'studentA' });
    assert.equal(slots.data.items.length, 6);
    assert.equal(slotLabel(slots.data.items[0]), '09:00–09:20');
    assert.equal(slotDay(slots.data.items), '16/12/2026');
  });

  test('already applied: studentA has A01 for p-content', async () => {
    const me = await req('/api/me/applications', { as: 'studentA' });
    assert.equal(existingApplicationId(me.data.items, 'p-content'), 'A01');
    assert.equal(existingApplicationId(me.data.items, 'p-events'), null);
  });

  test('submit gives 201 A13 as an ApplicantView without note; the same again is 409 duplicate', async () => {
    const r = await req('/api/applications', { as: 'studentA', method: 'POST', body: form('p-events') });
    assert.equal(r.status, 201);
    assert.equal(r.data.application.id, 'A13');
    assert.deepEqual(Object.keys(r.data.application).sort(), APPLICANT_VIEW_KEYS);
    assert.equal(r.data.application.status, 'submitted');
    const again = await req('/api/applications', { as: 'studentA', method: 'POST', body: form('p-events') });
    assertError(again, 409, 'DUPLICATE_APPLICATION');
    assert.equal(again.data.error.details.applicationId, 'A13');
  });

  test('studyYear 0 is accepted by the mock', async () => {
    const r = await req('/api/applications', { as: 'studentB', method: 'POST', body: form('p-design', { studyYear: '0' }) });
    assert.equal(r.status, 201);
  });

  test('an unknown position is 404', async () => {
    assertError(await req('/api/applications', { as: 'studentA', method: 'POST', body: form('p-xyz') }), 404, 'NOT_FOUND');
  });

  test('after the Executive closes the campaign, submit is 409 CAMPAIGN_CLOSED', async () => {
    const closed = await req('/api/campaigns/c-2026/close', { as: 'exec', method: 'POST' });
    assert.equal(closed.status, 200);
    assertError(await req('/api/applications', { as: 'studentA', method: 'POST', body: form('p-design') }), 409, 'CAMPAIGN_CLOSED');
  });
});

describe('empty mode', () => {
  let mock;
  let req;
  before(async () => { mock = await startMock({ MOCK_MODE: 'empty' }); req = client(mock.base); });
  after(() => mock.stop());

  test('no position is found and there are no slots', async () => {
    const current = await req('/api/campaigns/current');
    assert.equal(findPosition(current.data.campaign, 'p-events'), null);
    const slots = await req('/api/interview-setup/slots', { as: 'studentA' });
    assert.deepEqual(slots.data, { items: [] });
    assert.equal(slotDay(slots.data.items), null);
  });
});

describe('error mode', () => {
  let mock;
  let req;
  before(async () => { mock = await startMock({ MOCK_MODE: 'error' }); req = client(mock.base); });
  after(() => mock.stop());

  test('submit is 500 SERVER_ERROR in the agreed shape', async () => {
    assertError(await req('/api/applications', { as: 'studentA', method: 'POST', body: form('p-events') }), 500, 'SERVER_ERROR');
  });
});

describe('slow mode', () => {
  let mock;
  let req;
  before(async () => { mock = await startMock({ MOCK_MODE: 'slow' }); req = client(mock.base); });
  after(() => mock.stop());

  test('the form data takes about 2 s, long enough to see "Loading the application form…"', async () => {
    const t = Date.now();
    const [current, slots] = await Promise.all([req('/api/campaigns/current'), req('/api/interview-setup/slots', { as: 'studentA' })]);
    assert.equal(current.status, 200);
    assert.equal(slots.status, 200);
    assert.ok(Date.now() - t >= 1900, `took ${Date.now() - t} ms`);
  });
});

describe('guards', () => {
  let mock;
  let req;
  before(async () => { mock = await startMock({ MOCK_MODE: 'normal' }); req = client(mock.base); });
  after(() => mock.stop());

  test('submit without a token is 401; the Executive and an interviewer get 403', async () => {
    assertError(await req('/api/applications', { method: 'POST', body: form('p-events') }), 401, 'UNAUTHENTICATED');
    assertError(await req('/api/applications', { as: 'exec', method: 'POST', body: form('p-events') }), 403, 'FORBIDDEN');
    assertError(await req('/api/applications', { as: 'intContent', method: 'POST', body: form('p-events') }), 403, 'FORBIDDEN');
  });

  test('the slots are 401 without a token and 403 for an interviewer', async () => {
    assertError(await req('/api/interview-setup/slots'), 401, 'UNAUTHENTICATED');
    assertError(await req('/api/interview-setup/slots', { as: 'intContent' }), 403, 'FORBIDDEN');
  });
});
