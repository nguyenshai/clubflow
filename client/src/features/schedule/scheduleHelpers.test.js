// Run: node --test "client/src/features/**/*.test.js"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALLOWED_DURATIONS,
  validateScheduleParams,
  filterScheduleRows,
  summarizeScheduleRows,
  isScheduleReadyToConfirm,
} from './scheduleHelpers.js';

test('ALLOWED_DURATIONS matches contract 15/20/30', () => {
  assert.deepEqual(ALLOWED_DURATIONS, [15, 20, 30]);
});

test('validateScheduleParams accepts valid setup after campaign close', () => {
  const errors = validateScheduleParams(
    { interviewDate: '2026-12-16', windowStart: '09:00', windowEnd: '11:00', slotDuration: 20 },
    '2026-12-14T23:59:00+07:00',
  );
  assert.deepEqual(errors, {});
});

test('validateScheduleParams catches date before close, inverted window, and bad duration', () => {
  const errors = validateScheduleParams(
    { interviewDate: '2026-12-14', windowStart: '11:00', windowEnd: '09:00', slotDuration: 25 },
    '2026-12-14T23:59:00+07:00',
  );
  assert.deepEqual(Object.keys(errors).sort(), ['interviewDate', 'slotDuration', 'windowEnd']);
});

const sampleRows = [
  { id: 'I01', applicationId: 'A01', state: 'conflict', applicant: { name: 'Student A', studentId: '24120001' }, position: { title: 'Content' } },
  { id: 'I02', applicationId: 'A03', state: 'proposed', applicant: { name: 'Nguyễn Hoàng Long', studentId: '24120003' }, position: { title: 'Content' } },
  { id: 'I03', applicationId: 'A07', state: 'unassigned', applicant: { name: 'Phan Tuấn Kiệt', studentId: '24120007' }, position: { title: 'Event Operations' } },
];

test('filterScheduleRows filters by state and Vietnamese-folded query', () => {
  assert.equal(filterScheduleRows(sampleRows, { state: 'conflict' }).length, 1);
  assert.deepEqual(filterScheduleRows(sampleRows, { q: 'nguyen hoang' }).map((r) => r.id), ['I02']);
  assert.deepEqual(filterScheduleRows(sampleRows, { q: 'A07' }).map((r) => r.id), ['I03']);
});

test('summarizeScheduleRows matches row states and returns zeros for empty list', () => {
  assert.deepEqual(summarizeScheduleRows(sampleRows), {
    total: 3,
    proposed: 1,
    conflict: 1,
    unassigned: 1,
    confirmed: 0,
  });
  assert.deepEqual(summarizeScheduleRows([]), {
    total: 0,
    proposed: 0,
    conflict: 0,
    unassigned: 0,
    confirmed: 0,
  });
});

test('isScheduleReadyToConfirm requires draft status and all rows proposed', () => {
  assert.equal(isScheduleReadyToConfirm({ status: 'draft', items: sampleRows }), false);
  assert.equal(
    isScheduleReadyToConfirm({
      status: 'draft',
      items: sampleRows.map((r) => ({ ...r, state: 'proposed' })),
    }),
    true,
  );
  assert.equal(isScheduleReadyToConfirm({ status: 'confirmed', items: [] }), false);
});

