// mock/routes/interview-setup.mjs, handler by handler (no server): the setup and the slots.
// Run: node --test "mock/tests/**/*.test.mjs"
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { routes } from '../../routes/interview-setup.mjs';
import { routes as campaignRoutes } from '../../routes/campaigns.mjs';
import { call, freshDb, users } from '../../lib/testing.mjs';
import { draft2027, setupBody } from '../fixtures/campaigns.mjs';

const exec = (db) => ({ user: users.exec, db });

describe('GET /api/interview-setup/slots', () => {
  test('the story setup gives six 20-minute slots from s-0900 to s-1040', async () => {
    const r = await call(routes, 'GET', '/api/interview-setup/slots', { user: users.studentA, db: freshDb() });
    assert.deepEqual(r.body.items.map((s) => s.id), ['s-0900', 's-0920', 's-0940', 's-1000', 's-1020', 's-1040']);
  });

  test('the old setup does not leak into a new campaign: no slots, no setup', async () => {
    const db = freshDb();
    await call(campaignRoutes, 'POST', '/api/campaigns/c-2026/close', exec(db));
    const id = (await call(campaignRoutes, 'POST', '/api/campaigns', { ...exec(db), body: draft2027 })).body.campaign.id;
    await call(campaignRoutes, 'POST', `/api/campaigns/${id}/publish`, exec(db));
    assert.deepEqual((await call(routes, 'GET', '/api/interview-setup/slots', { user: users.studentA, db })).body.items, []);
    assert.equal((await call(routes, 'GET', '/api/interview-setup', exec(db))).status, 404);
  });
});

describe('PUT /api/interview-setup', () => {
  test('saving the story setup unchanged is 200', async () => {
    const db = freshDb();
    const r = await call(routes, 'PUT', '/api/interview-setup', { ...exec(db), body: setupBody(db.setup) });
    assert.equal(r.status, 200);
    assert.equal(r.body.setup.campaignId, 'c-2026');
  });

  test('a new slot duration that drops slots chosen in applications is 409 SLOTS_IN_USE, setup unchanged', async () => {
    const db = freshDb();
    const before = JSON.stringify(db.setup);
    const r = await call(routes, 'PUT', '/api/interview-setup', { ...exec(db), body: setupBody(db.setup, { slotDuration: 30 }) });
    assert.equal(r.status, 409);
    assert.equal(r.body.error.code, 'SLOTS_IN_USE');
    assert.ok(r.body.error.details.slotIds.includes('s-1020'));
    assert.equal(JSON.stringify(db.setup), before);
  });

  test('a wider window keeps every chosen slot, so it is saved', async () => {
    const db = freshDb();
    const r = await call(routes, 'PUT', '/api/interview-setup', { ...exec(db), body: setupBody(db.setup, { windowEnd: '12:00' }) });
    assert.equal(r.status, 200);
    assert.equal(db.slots.length, 9);
  });

  test('field errors are 400 before the slot check', async () => {
    const db = freshDb();
    const r = await call(routes, 'PUT', '/api/interview-setup', { ...exec(db), body: setupBody(db.setup, { slotDuration: 25 }) });
    assert.equal(r.status, 400);
    assert.ok(r.body.error.fields.slotDuration);
  });
});
