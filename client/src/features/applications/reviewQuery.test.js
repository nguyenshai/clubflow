// Run: node --test "client/src/features/applications/*.test.js"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, readReviewQuery, toApiQuery, applicationsListPath, withParams } from './reviewQuery.js';

test('readReviewQuery of an empty URL is the defaults', () => {
  assert.deepEqual(readReviewQuery(new URLSearchParams('')), DEFAULTS);
  assert.deepEqual(DEFAULTS, { q: '', position: '', status: '', sort: 'submittedAt', order: 'desc', page: '1', pageSize: '10' });
});

test('readReviewQuery keeps valid values', () => {
  const s = readReviewQuery(new URLSearchParams('q=an&position=p-content&status=shortlisted&sort=name&order=asc&page=3&pageSize=20'));
  assert.deepEqual(s, { q: 'an', position: 'p-content', status: 'shortlisted', sort: 'name', order: 'asc', page: '3', pageSize: '20' });
});

test('readReviewQuery falls back to defaults for invalid sort, order, status, page and pageSize', () => {
  const s = readReviewQuery(new URLSearchParams('sort=age&order=up&status=accepted&page=0&pageSize=500'));
  assert.deepEqual(s, DEFAULTS);
});

test('toApiQuery drops defaults and open', () => {
  assert.equal(toApiQuery({ ...DEFAULTS, open: 'A01' }).toString(), '');
});

test('toApiQuery keeps changed values in a stable order', () => {
  const qs = toApiQuery({ ...DEFAULTS, q: 'student', status: 'submitted', sort: 'name', order: 'asc', page: '2' }).toString();
  assert.equal(qs, 'q=student&status=submitted&sort=name&order=asc&page=2');
});

test('applicationsListPath builds the contract path', () => {
  assert.equal(applicationsListPath(DEFAULTS), '/api/applications');
  assert.equal(applicationsListPath({ ...DEFAULTS, status: 'rejected' }), '/api/applications?status=rejected');
});

test('withParams changes some params and keeps the others, including open', () => {
  const current = new URLSearchParams('q=an&page=3&open=A01');
  assert.equal(withParams(current, { open: null }).toString(), 'q=an&page=3');
  assert.equal(withParams(current, { status: 'submitted', page: null }).toString(), 'q=an&open=A01&status=submitted');
});

test('withQuery drops values equal to the defaults and keeps open', async () => {
  const { withQuery } = await import('./reviewQuery.js');
  const cur = new URLSearchParams('q=long&page=3&open=A01');
  assert.equal(withQuery(cur, { sort: 'submittedAt', order: 'desc', page: '1' }).toString(), 'q=long&open=A01');
  assert.equal(withQuery(cur, { status: 'shortlisted', page: null }).toString(), 'q=long&open=A01&status=shortlisted');
});
