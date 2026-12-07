import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runMigrations } from '../src/db/migrations.js';

test('database schema is discovered and applied once from the repository db folder', async () => {
  const applied = new Set();
  const queries = [];
  const client = {
    async query(text, values = []) {
      queries.push({ text, values });
      if (text.includes('SELECT 1 FROM schema_migrations')) {
        return { rowCount: applied.has(values[0]) ? 1 : 0 };
      }
      if (text.includes('INSERT INTO schema_migrations')) {
        applied.add(values[0]);
        return { rowCount: 1 };
      }
      return { rowCount: 0 };
    },
    release() {},
  };
  const pool = { async connect() { return client; } };

  await runMigrations(pool);
  await runMigrations(pool);

  assert.deepEqual([...applied], ['schema.sql', '001_campaign_draft_ids.sql']);
  assert.equal(queries.filter(({ text }) => text.includes('CREATE TABLE users')).length, 1);
  assert.equal(queries.filter(({ text }) => text.includes('CREATE SEQUENCE campaign_draft_id_seq')).length, 1);
  assert.equal(queries.filter(({ text }) => text === 'BEGIN').length, 2);
  assert.equal(queries.filter(({ text }) => text === 'COMMIT').length, 2);
});
