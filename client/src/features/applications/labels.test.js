import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SORT_OPTIONS, sortValue, parseSort, showingText, totalPages, formatSize, interviewLine } from './labels.js';

test('sort options map to sort + order', () => {
  assert.equal(SORT_OPTIONS[0].label, 'Newest first');
  assert.equal(sortValue({ sort: 'submittedAt', order: 'desc' }), 'submittedAt:desc');
  assert.deepEqual(parseSort('name:asc'), { sort: 'name', order: 'asc' });
  assert.deepEqual(parseSort('bogus'), { sort: 'submittedAt', order: 'desc' });
});

test('a sort/order pair without an option falls back to the default option', () => {
  assert.equal(sortValue({ sort: 'name', order: 'desc' }), 'submittedAt:desc');
});

test('showing text', () => {
  assert.equal(showingText({ page: 1, pageSize: 10, total: 12 }), 'Showing 1–10 of 12 applications');
  assert.equal(showingText({ page: 2, pageSize: 10, total: 12 }), 'Showing 11–12 of 12 applications');
  assert.equal(showingText({ page: 1, pageSize: 10, total: 1 }), 'Showing 1–1 of 1 application');
  assert.equal(showingText({ page: 5, pageSize: 10, total: 12 }), 'Showing 0 of 12 applications');
});

test('total pages is at least 1', () => {
  assert.equal(totalPages(0, 10), 1);
  assert.equal(totalPages(12, 10), 2);
  assert.equal(totalPages(20, 10), 2);
});

test('file size in KB or MB', () => {
  assert.equal(formatSize(245760), '240 KB');
  assert.equal(formatSize(5242880), '5.0 MB');
});

test('interview line', () => {
  const i = { start: '2026-12-16T09:00:00+07:00', end: '2026-12-16T09:20:00+07:00', room: { name: 'Room A' }, interviewer: { name: 'Trần Quốc Bảo' } };
  assert.equal(interviewLine(i), '16/12/2026 09:00–09:20 · Room A · Trần Quốc Bảo');
});
