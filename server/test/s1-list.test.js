// S1 and the review list (04-applications.md, GET /api/applications and /export): filters come from
// allow-lists, search text is a parameter, so injection strings find nothing and break nothing.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, endPool, assertError } from './helpers.js';
import { pool } from '../src/data/pool.js';

let api;
before(async () => { api = await startServer(); });
after(async () => { await api.close(); await endPool(); });

const list = (query = '') => api.req(`/api/applications${query}`, { as: 'exec' });
const count = async () => Number((await pool.query('SELECT count(*) FROM applications')).rows[0].count);
const STATS = { applications: 12, applicants: 11, submitted: 5, shortlisted: 4, rejected: 3 };

test('The review list: newest first, ten per page, stats over the whole campaign', async () => {
  const r = await list();
  assert.equal(r.status, 200);
  assert.equal(r.data.items.length, 10);
  assert.equal(r.data.items[0].id, 'A12');
  assert.deepEqual(Object.keys(r.data.items[0]).sort(), ['applicant', 'id', 'position', 'result', 'status', 'submittedAt']);
  assert.deepEqual(r.data.items[0].applicant, { id: 'u-studentb', name: 'Student B', studentId: '24120012' });
  assert.deepEqual(r.data.items[0].position, { id: 'p-content', title: 'Content' });
  assert.deepEqual([r.data.page, r.data.pageSize, r.data.total], [1, 10, 12]);
  assert.deepEqual(r.data.stats, STATS);
  const times = r.data.items.map((x) => x.submittedAt);
  assert.deepEqual(times, [...times].sort().reverse());
  const page2 = await list('?page=2');
  assert.equal(page2.data.items.length, 2);
  assert.deepEqual((await list('?page=9')).data.items, []);
});

test('Search, filter, sort and page together, and the stats stay campaign-wide', async () => {
  const r = await list('?q=student&status=submitted&sort=name&order=asc&page=1&pageSize=10');
  assert.equal(r.status, 200);
  assert.equal(r.data.total, 3);
  assert.equal(r.data.items[0].id, 'A01');
  assert.ok(r.data.items.every((x) => x.status === 'submitted'));
  const names = r.data.items.map((x) => x.applicant.name);
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)));
  assert.deepEqual(r.data.stats, STATS);
  assert.deepEqual((await list('?q=a12')).data.items.map((x) => x.id), ['A12'], 'application id, any case');
  assert.deepEqual((await list('?q=24120012')).data.items.map((x) => x.id), ['A12'], 'student id');
  const pos = await list('?position=p-content&pageSize=50');
  assert.ok(pos.data.total > 0 && pos.data.items.every((x) => x.position.id === 'p-content'));
  for (const sort of ['submittedAt', 'name', 'position', 'status']) {
    for (const order of ['asc', 'desc']) assert.equal((await list(`?sort=${sort}&order=${order}`)).status, 200, `${sort} ${order}`);
  }
});

test('S1 a query value outside its allow-list is refused with the field named', async () => {
  const bad = {
    pageSize: ['500', '0', 'ten'],
    page: ['0', '-1', '1.5'],
    sort: ['full_name', 'name; DROP TABLE applications', 'submitted_at DESC'],
    order: ['DESC; --', 'up'],
    status: ['accepted', "submitted' OR '1'='1"],
    q: ['x'.repeat(101)],
  };
  for (const [field, values] of Object.entries(bad)) {
    for (const v of values) {
      const r = await list(`?${field}=${encodeURIComponent(v)}`);
      assertError(r, 400, 'VALIDATION');
      assert.ok(r.data.error.fields[field], `${field}=${v}`);
    }
  }
  const pageSize = await list('?pageSize=500');
  assert.equal(pageSize.data.error.fields.pageSize, 'pageSize must be between 1 and 50.');
  assertError(await list('?status=submitted&status=rejected'), 400, 'VALIDATION');
  assert.equal(await count(), 12);
});

test('S1 SQL injection strings in the search box are only text: no match, no error, nothing changed', async () => {
  const attacks = ["' OR '1'='1", "'; DROP TABLE applications; --", "A01' --", '%', '_', '\\', "Student%' OR 1=1 --", '") OR 1=1 --'];
  for (const q of attacks) {
    const r = await list(`?q=${encodeURIComponent(q)}&pageSize=50`);
    assert.equal(r.status, 200, q);
    assert.equal(r.data.total, 0, q);
    assert.deepEqual(r.data.stats, STATS);
  }
  const pos = await list(`?position=${encodeURIComponent("p-content' OR '1'='1")}`);
  assert.ok(pos.status === 400 || pos.data.total === 0);
  assert.equal(await count(), 12);
  assert.equal((await list()).data.total, 12, 'the table is intact');
});

test('The CSV export: the same filters, every matching row, values quoted', async () => {
  const r = await api.req('/api/applications/export?status=submitted', { as: 'exec' });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-type'), 'text/csv; charset=utf-8');
  assert.equal(r.headers.get('content-disposition'), 'attachment; filename="applications.csv"');
  const lines = Buffer.from(r.data).toString('utf8').trim().split(/\r?\n/);
  assert.equal(lines[0], 'id,applicant,studentId,position,status,submittedAt');
  assert.equal(lines.length, 1 + 5);
  assert.ok(lines.slice(1).every((l) => l.includes(',submitted,')));
  const all = await api.req('/api/applications/export?pageSize=1', { as: 'exec' });
  assert.equal(Buffer.from(all.data).toString('utf8').trim().split(/\r?\n/).length, 13, 'page and pageSize ignored');
  const amp = Buffer.from(all.data).toString('utf8');
  assert.ok(!/^[=+\-@]/m.test(amp.split(/\r?\n/).slice(1).map((l) => l.split(',')[1]).join('\n')), 'no formula cells');
  assertError(await api.req('/api/applications/export?sort=evil', { as: 'exec' }), 400, 'VALIDATION');
});
