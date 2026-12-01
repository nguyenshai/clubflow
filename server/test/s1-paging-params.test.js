// S1: page and page size are request data, so they reach PostgreSQL as parameters too.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { pool } from '../src/data/pool.js';
import { startServer, endPool } from './helpers.js';

let api;
before(async () => { api = await startServer(); });
after(async () => { await api.close(); await endPool(); });

test('S1 page and page size reach PostgreSQL as parameters, not as SQL text', async () => {
  const sent = [];
  const query = pool.query;
  pool.query = function record(text, values, ...rest) {
    sent.push({ text, values });
    return query.call(this, text, values, ...rest);
  };
  let r;
  try {
    r = await api.req('/api/applications?page=3&pageSize=4', { as: 'exec' });
  } finally {
    pool.query = query;
  }
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.items.length, 4);
  const list = sent.find((q) => typeof q.text === 'string' && q.text.includes('FROM applications a') && q.text.includes('ORDER BY'));
  assert.ok(list, 'the list query was recorded');
  assert.match(list.text, /LIMIT \$\d+ OFFSET \$\d+/);
  assert.doesNotMatch(list.text, /(LIMIT|OFFSET) \d/);
  assert.deepEqual(list.values.slice(-2), [4, 8]);
});
