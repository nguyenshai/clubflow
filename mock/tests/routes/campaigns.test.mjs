// mock/routes/campaigns.mjs, handler by handler (no server): the current campaign, publish and save.
// Run: node --test "mock/tests/**/*.test.mjs"
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { routes } from '../../routes/campaigns.mjs';
import { call, freshDb, users } from '../../lib/testing.mjs';
import { draft2027, campaignBody } from '../fixtures/campaigns.mjs';

const exec = (db) => ({ user: users.exec, db });
const createDraft = async (db, body = draft2027) => (await call(routes, 'POST', '/api/campaigns', { ...exec(db), body })).body.campaign.id;

describe('GET /api/campaigns/current', () => {
  test('is the story campaign c-2026 while it is open', async () => {
    const r = await call(routes, 'GET', '/api/campaigns/current', { db: freshDb() });
    assert.equal(r.status, 200);
    assert.equal(r.body.campaign.id, 'c-2026');
  });

  test('a campaign published after the old one closed becomes the current one', async () => {
    const db = freshDb();
    assert.equal((await call(routes, 'POST', '/api/campaigns/c-2026/close', exec(db))).status, 200);
    const id = await createDraft(db);
    assert.equal((await call(routes, 'POST', `/api/campaigns/${id}/publish`, exec(db))).status, 200);
    const current = await call(routes, 'GET', '/api/campaigns/current', { db });
    assert.equal(current.body.campaign.id, id);
    assert.equal(current.body.campaign.status, 'open');
  });
});

describe('POST /api/campaigns/:id/publish', () => {
  test('is refused with 409 CAMPAIGN_ALREADY_OPEN while another campaign is open', async () => {
    const db = freshDb();
    const id = await createDraft(db);
    const r = await call(routes, 'POST', `/api/campaigns/${id}/publish`, exec(db));
    assert.equal(r.status, 409);
    assert.equal(r.body.error.code, 'CAMPAIGN_ALREADY_OPEN');
    assert.equal(r.body.error.details.campaignId, 'c-2026');
    assert.equal(db.campaigns.find((c) => c.id === id).status, 'draft');
    assert.equal(db.campaign.id, 'c-2026');
  });

  test('a draft with field errors still answers 400 first, while another campaign is open', async () => {
    const db = freshDb();
    const id = await createDraft(db, { ...draft2027, closesAt: '2027-01-05T23:59:00+07:00' });
    const r = await call(routes, 'POST', `/api/campaigns/${id}/publish`, exec(db));
    assert.equal(r.status, 400);
    assert.ok(r.body.error.fields.closesAt);
  });
});

describe('PUT /api/campaigns/:id', () => {
  test('without departments is 400 and keeps the stored positions', async () => {
    const db = freshDb();
    const id = await createDraft(db);
    const r = await call(routes, 'PUT', `/api/campaigns/${id}`, { ...exec(db), body: { name: 'New name' } });
    assert.equal(r.status, 400);
    assert.equal(r.body.error.code, 'VALIDATION');
    assert.ok(r.body.error.fields.departments);
    const stored = db.campaigns.find((c) => c.id === id);
    assert.equal(stored.name, 'SAB Recruitment 2027');
    assert.equal(stored.departments[0].positions.length, 1);
  });

  test('with departments: [] still clears a draft', async () => {
    const db = freshDb();
    const id = await createDraft(db);
    const r = await call(routes, 'PUT', `/api/campaigns/${id}`, { ...exec(db), body: { ...draft2027, departments: [] } });
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.campaign.departments, []);
  });

  test('removing a position that has applications is 409 POSITION_IN_USE (BR-04)', async () => {
    const db = freshDb();
    const body = campaignBody(db.campaign);
    body.departments.forEach((d) => { d.positions = d.positions.filter((p) => p.id !== 'p-content'); });
    const r = await call(routes, 'PUT', '/api/campaigns/c-2026', { ...exec(db), body });
    assert.equal(r.status, 409);
    assert.equal(r.body.error.code, 'POSITION_IN_USE');
    assert.match(r.body.error.message, /applications/);
  });

  test('removing a position an interviewer is assigned to is 409 POSITION_IN_USE, even with no applications', async () => {
    const db = freshDb();
    db.applications = db.applications.filter((a) => a.positionId !== 'p-comms');
    const body = campaignBody(db.campaign);
    body.departments.forEach((d) => { d.positions = d.positions.filter((p) => p.id !== 'p-comms'); });
    const r = await call(routes, 'PUT', '/api/campaigns/c-2026', { ...exec(db), body });
    assert.equal(r.status, 409);
    assert.equal(r.body.error.code, 'POSITION_IN_USE');
    assert.match(r.body.error.message, /interview setup/);
    assert.ok(db.positions.some((p) => p.id === 'p-comms'));
  });
});
