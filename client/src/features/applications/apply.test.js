// Run: npm --prefix client test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findPosition, slotLabel, slotDay, existingApplicationId, toApplicationFormData, readSubmitError, FORM_FIELDS, NOTICE } from './apply.js';

// GET /api/campaigns/current from docs/api/02-campaigns.md, trimmed to two departments.
const campaign = {
  id: 'c-2026',
  status: 'open',
  departments: [
    { id: 'd-media', name: 'Media & Communications', positions: [{ id: 'p-content', title: 'Content', quota: 3, description: 'Write posts.', requirements: 'Copywriting.' }] },
    { id: 'd-events', name: 'Logistics & Events', positions: [{ id: 'p-events', title: 'Event Operations', quota: 5, description: 'Support on-ground logistics.', requirements: 'Teamwork.' }] },
  ],
};
const slot0900 = { id: 's-0900', start: '2026-12-16T09:00:00+07:00', end: '2026-12-16T09:20:00+07:00' };
const cv = new File(['%PDF-1.4\n'], 'cv.pdf', { type: 'application/pdf' });
const valid = {
  positionId: 'p-events',
  fullName: 'Student A',
  studentId: '24120001',
  email: 'studenta@clubflow.test',
  phone: '0901234567',
  faculty: 'Information Technology',
  studyYear: '2',
  statement: 'I organised two orientation days.',
  availability: ['s-0900'],
  cv,
};

test('findPosition finds p-events with its department name', () => {
  assert.deepEqual(findPosition(campaign, 'p-events'), {
    id: 'p-events', title: 'Event Operations', department: 'Logistics & Events', description: 'Support on-ground logistics.', requirements: 'Teamwork.',
  });
});

test('findPosition is null for an unknown id, an empty campaign and no campaign', () => {
  assert.equal(findPosition(campaign, 'p-xyz'), null);
  assert.equal(findPosition({ ...campaign, departments: [] }, 'p-events'), null);
  assert.equal(findPosition(null, 'p-events'), null);
});

test('slotLabel is the time range only', () => assert.equal(slotLabel(slot0900), '09:00–09:20'));

test('slotDay is the day of the first slot, null for no slots', () => {
  assert.equal(slotDay([slot0900]), '16/12/2026');
  assert.equal(slotDay([]), null);
});

test('existingApplicationId finds my application for the position', () => {
  assert.equal(existingApplicationId([{ id: 'A01', position: { id: 'p-content' } }], 'p-content'), 'A01');
  assert.equal(existingApplicationId([{ id: 'A01', position: { id: 'p-content' } }], 'p-events'), null);
  assert.equal(existingApplicationId([], 'p-content'), null);
});

test('toApplicationFormData repeats availability, trims and keeps the file', () => {
  const fd = toApplicationFormData({ ...valid, fullName: '  Student A ', studyYear: 2, availability: ['s-0900', 's-1020'] });
  assert.deepEqual(fd.getAll('availability'), ['s-0900', 's-1020']);
  assert.equal(fd.get('fullName'), 'Student A');
  assert.equal(fd.get('studyYear'), '2');
  assert.equal(fd.get('cv').name, 'cv.pdf');
  assert.deepEqual([...new Set(fd.keys())].sort(), [
    'availability', 'cv', 'email', 'faculty', 'fullName', 'phone', 'positionId', 'statement', 'studentId', 'studyYear',
  ]);
});

test('toApplicationFormData sends studyYear 0 as "0"', () => {
  assert.equal(toApplicationFormData({ ...valid, studyYear: 0 }).get('studyYear'), '0');
});

test('readSubmitError maps each contract answer', () => {
  assert.deepEqual(readSubmitError({ status: 400, code: 'VALIDATION', fields: { positionId: 'Choose a position.' } }), { kind: 'fields', fields: { positionId: 'Choose a position.' } });
  assert.deepEqual(readSubmitError({ status: 409, code: 'DUPLICATE_APPLICATION', details: { applicationId: 'A13' } }), { kind: 'duplicate', applicationId: 'A13' });
  assert.deepEqual(readSubmitError({ status: 409, code: 'CAMPAIGN_CLOSED', message: 'Applications for this campaign are closed.' }), { kind: 'closed', message: 'Applications for this campaign are closed.' });
  assert.deepEqual(readSubmitError({ status: 404, code: 'NOT_FOUND' }), { kind: 'notFound' });
  assert.deepEqual(readSubmitError({ status: 0, code: 'NETWORK', message: 'x' }), { kind: 'failed', message: 'Could not reach the server.' });
  assert.deepEqual(readSubmitError({ status: 500, code: 'SERVER_ERROR', message: 'Something went wrong on the server.' }), { kind: 'failed', message: 'Something went wrong on the server.' });
});

test('positionId has no input, so it is summary-only; every other contract field has one', () => {
  assert.equal(FORM_FIELDS.includes('positionId'), false);
  assert.deepEqual([...FORM_FIELDS].sort(), ['availability', 'cv', 'email', 'faculty', 'fullName', 'phone', 'statement', 'studentId', 'studyYear']);
});

test('notices are the copy of the flow doc', () => {
  assert.deepEqual(NOTICE, { submitted: 'Application submitted. You can follow it here.', duplicate: 'You already applied for this position.' });
});

test('readSubmitError turns a 400 without field errors into a visible failure', () => {
  assert.deepEqual(readSubmitError({ status: 400, code: 'VALIDATION', message: 'The request body could not be read.', fields: {} }), { kind: 'failed', message: 'The request body could not be read.' });
  assert.deepEqual(readSubmitError({ status: 400, code: 'VALIDATION' }), { kind: 'failed', message: 'Something went wrong. Please try again.' });
});
