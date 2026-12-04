import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDate,
  formatDay,
  formatTime,
  formatTimeRange,
  formatLongDate,
  formatZonedTime,
  formatDateTime,
} from './format.js';

test('formats ISO dates in campaign time', () => {
  assert.equal(formatDate('2026-12-16T09:00:00+07:00'), '16/12/2026 09:00');
  assert.equal(formatDay('2026-12-16T09:00:00+07:00'), '16/12/2026');
  assert.equal(formatTime('2026-12-16T09:00:00+07:00'), '09:00');
  assert.equal(formatTimeRange('2026-12-16T09:00:00+07:00', '2026-12-16T09:20:00+07:00'), '09:00–09:20');
  assert.equal(formatDate('2026-12-16'), '16/12/2026');
});

test('empty for missing or bad values', () => {
  assert.equal(formatDate(null), '');
  assert.equal(formatDate('not a date'), '');
});

test('long formats show Vietnam time (C1–C4, C8–C11)', () => {
  assert.equal(formatLongDate('2026-12-16T09:00:00+07:00'), '16 Dec 2026');
  assert.equal(formatZonedTime('2026-12-16T09:20:00+07:00'), '09:20');
  assert.equal(formatDateTime('2026-12-16T09:00:00+07:00'), '16 Dec 2026, 09:00');
  assert.equal(formatZonedTime('2026-12-16T02:00:00Z'), '09:00');
  assert.equal(formatLongDate(null), '');
  assert.equal(formatDateTime(''), '');
});
