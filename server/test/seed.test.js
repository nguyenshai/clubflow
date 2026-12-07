// npm run seed is run again on the same database before each check: on a used database it must give
// back exactly the state of a fresh seed (PA#4 rubric: "on an empty database and again on a seeded one").
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { startServer, endPool, applicationForm } from './helpers.js';
import { pool } from '../src/data/pool.js';
import { config } from '../src/config.js';
import { seedDatabase } from '../db/seed.js';

// Every table of db/schema.sql. Columns left out of the comparison: a default of now(), and the salted
// password hash (it differs on every run; the sign-in checks below cover it).
const TABLES = {
  users: ['password_hash'],
  campaigns: ['created_at'],
  departments: [],
  positions: [],
  rooms: [],
  interview_setups: [],
  interview_setup_rooms: [],
  interview_slots: [],
  interviewer_position_qualifications: [],
  interviewer_availability: [],
  applications: [],
  application_availability: [],
  interviews: [],
  assessments: [],
  application_results: [],
  notifications: [],
};

async function snapshot() {
  const state = {};
  for (const [table, volatile] of Object.entries(TABLES)) {
    const { rows } = await pool.query(`SELECT to_jsonb(t) AS row FROM ${table} t`);
    state[table] = rows
      .map(({ row }) => {
        for (const column of volatile) delete row[column];
        return JSON.stringify(row, Object.keys(row).sort());
      })
      .sort();
  }
  return state;
}

const seedAgain = () => seedDatabase(pool, { uploadDir: config.uploadDir });

let api;
before(async () => { api = await startServer(); });
after(async () => { await api.close(); await endPool(); });

test('seed run again on a used database gives the same state as on an empty one', async () => {
  const fresh = await snapshot();
  const freshFiles = (await fs.readdir(config.uploadDir)).sort();

  // Use the database as the app and the grader would.
  const applied = await api.req('/api/applications', { as: 'studentA', method: 'POST', body: applicationForm() });
  assert.equal(applied.status, 201, JSON.stringify(applied.data));
  assert.equal(applied.data.application.id, 'A13');
  const decided = await api.req('/api/applications/A01/decision', { as: 'exec', method: 'POST', body: { status: 'shortlisted' } });
  assert.equal(decided.status, 200, JSON.stringify(decided.data));
  const noted = await api.req('/api/applications/A01/note', { as: 'exec', method: 'PUT', body: { note: 'Changed after the seed.' } });
  assert.equal(noted.status, 200, JSON.stringify(noted.data));

  const room = (await pool.query('SELECT id FROM rooms ORDER BY id LIMIT 1')).rows[0].id;
  await pool.query(`UPDATE campaigns SET status = 'closed', opened_at = now() WHERE id = 'c-2026'`);
  await pool.query(`INSERT INTO campaigns (id, name, status) VALUES ('c-extra', 'Extra draft', 'draft')`);
  await pool.query(`UPDATE interview_setups SET schedule_status = 'confirmed', saved_at = now(), confirmed_at = now()`);
  await pool.query(`INSERT INTO rooms (id, name) VALUES ('r-extra', 'Extra room')`);
  await pool.query(`DELETE FROM interview_setup_rooms WHERE room_id = $1`, [room]);
  await pool.query(
    `INSERT INTO interviews (id, application_id, campaign_id, slot_id, room_id, interviewer_id, state)
     VALUES ('i-extra', 'A03', 'c-2026', 's-0900', $1, 'u-int-content', 'confirmed')`,
    [room],
  );
  await pool.query(`INSERT INTO assessments (interview_id, interviewer_id, answers) VALUES ('i-extra', 'u-int-content', '{}')`);
  await pool.query(`INSERT INTO application_results (application_id, decision, published_at) VALUES ('A03', 'pass', now())`);
  await pool.query(`INSERT INTO notifications (user_id, message) VALUES ('u-a03', 'one'), ('u-a03', 'two')`);
  await pool.query(`UPDATE users SET name = 'Renamed', password_hash = 'x' WHERE id = 'u-exec'`);
  await fs.writeFile(path.join(config.uploadDir, 'keep-me.txt'), 'not made by the server');
  assert.notDeepEqual(await snapshot(), fresh, 'the database was changed');

  await seedAgain();
  const second = await snapshot();
  assert.deepEqual(second, fresh, 'a second seed gives the state of a fresh seed');

  const a01 = await pool.query(`SELECT status, note FROM applications WHERE id = 'A01'`);
  const seeded = JSON.parse(fresh.applications.find((row) => JSON.parse(row).id === 'A01'));
  assert.deepEqual(a01.rows[0], { status: seeded.status, note: seeded.note });
  assert.equal((await pool.query(`SELECT status FROM campaigns WHERE id = 'c-2026'`)).rows[0].status, 'open');
  assert.equal((await pool.query(`SELECT count(*)::int AS n FROM applications WHERE id = 'A13'`)).rows[0].n, 0);
  assert.equal((await pool.query(`SELECT count(*)::int AS n FROM campaigns`)).rows[0].n, 1);
  assert.deepEqual((await pool.query('SELECT DISTINCT schedule_status FROM interview_setups')).rows, [{ schedule_status: 'none' }]);

  // Notification ids start again as on an empty database.
  await pool.query(`INSERT INTO notifications (user_id, message) VALUES ('u-a03', 'after')`);
  const ids = (await pool.query('SELECT id FROM notifications ORDER BY id')).rows.map((r) => Number(r.id));
  assert.equal(ids.at(-1), fresh.notifications.length + 1, 'notification ids restart');
  await pool.query(`DELETE FROM notifications WHERE message = 'after'`);

  // The seeded passwords work again.
  const login = await api.req('/api/auth/login', { method: 'POST', body: { email: 'exec@clubflow.test', password: 'exec-demo' } });
  assert.equal(login.status, 200, JSON.stringify(login.data));

  // The CV of the deleted application is gone; files the server did not make stay.
  const files = (await fs.readdir(config.uploadDir)).sort();
  assert.deepEqual(files, [...freshFiles, 'keep-me.txt'].sort());
  await fs.rm(path.join(config.uploadDir, 'keep-me.txt'));

  // Twice in a row gives identical contents.
  await seedAgain();
  assert.deepEqual(await snapshot(), second, 'a third seed gives the same state again');
});
