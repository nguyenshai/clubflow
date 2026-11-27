// Integrity of the shared mock data across owners: campaigns (C3), interview setup (C4) and the CV file (C5–C7).
// Each test pins one finding of the 2026-11-27 code review. Run: node --test "mock/tests/*.test.mjs"
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { routes as campaignRoutes } from '../routes/campaigns.mjs';
import { routes as setupRoutes } from '../routes/interview-setup.mjs';
import { routes as applicationRoutes } from '../routes/applications.mjs';
import { call, freshDb, users } from './helpers.mjs';
import { startMock, client } from './http.mjs';

const exec = (db) => ({ user: users.exec, db });

// The draft of docs/api/02-campaigns.md, complete enough to publish.
const draft2027 = {
  name: 'SAB Recruitment 2027',
  club: 'Student Activities Board (SAB)',
  description: 'A second campaign used to show the draft flow.',
  instructions: 'Attach your CV as a PDF and write a short motivation statement.',
  opensAt: '2027-01-11T00:00:00+07:00',
  closesAt: '2027-02-05T23:59:00+07:00',
  departments: [{ name: 'Media & Communications', positions: [{ title: 'Content', quota: 3, description: 'Write posts and press copy.', requirements: 'Strong copywriting skills.' }] }],
};

/** The stored c-2026 as a PUT body (whole replace). */
const bodyOf = (c) => ({
  name: c.name, club: c.club, description: c.description, instructions: c.instructions, opensAt: c.opensAt, closesAt: c.closesAt,
  departments: c.departments.map((d) => ({ id: d.id, name: d.name, positions: d.positions.map((p) => ({ ...p })) })),
});
const setupBody = (s, change = {}) => ({
  interviewDate: s.interviewDate, windowStart: s.windowStart, windowEnd: s.windowEnd, slotDuration: s.slotDuration,
  roomIds: [...s.roomIds], interviewers: s.interviewers.map((i) => ({ userId: i.userId, positionIds: [...i.positionIds], availability: i.availability.map((a) => ({ ...a })) })),
  ...change,
});

describe('the current campaign', () => {
  test('a campaign published after the old one closed becomes the current one', async () => {
    const db = freshDb();
    assert.equal((await call(campaignRoutes, 'POST', '/api/campaigns/c-2026/close', exec(db))).status, 200);
    const created = await call(campaignRoutes, 'POST', '/api/campaigns', { ...exec(db), body: draft2027 });
    const id = created.body.campaign.id;
    assert.equal((await call(campaignRoutes, 'POST', `/api/campaigns/${id}/publish`, exec(db))).status, 200);
    const current = await call(campaignRoutes, 'GET', '/api/campaigns/current', { db });
    assert.equal(current.body.campaign.id, id);
    assert.equal(current.body.campaign.status, 'open');
  });

  test('publishing while another campaign is open is refused with 409 CAMPAIGN_ALREADY_OPEN', async () => {
    const db = freshDb();
    const id = (await call(campaignRoutes, 'POST', '/api/campaigns', { ...exec(db), body: draft2027 })).body.campaign.id;
    const r = await call(campaignRoutes, 'POST', `/api/campaigns/${id}/publish`, exec(db));
    assert.equal(r.status, 409);
    assert.equal(r.body.error.code, 'CAMPAIGN_ALREADY_OPEN');
    assert.equal(db.campaigns.find((c) => c.id === id).status, 'draft');
    assert.equal(db.campaign.id, 'c-2026');
  });

  test('the old setup does not leak into a new campaign: no slots, no setup', async () => {
    const db = freshDb();
    await call(campaignRoutes, 'POST', '/api/campaigns/c-2026/close', exec(db));
    const id = (await call(campaignRoutes, 'POST', '/api/campaigns', { ...exec(db), body: draft2027 })).body.campaign.id;
    await call(campaignRoutes, 'POST', `/api/campaigns/${id}/publish`, exec(db));
    assert.deepEqual((await call(setupRoutes, 'GET', '/api/interview-setup/slots', { user: users.studentA, db })).body.items, []);
    assert.equal((await call(setupRoutes, 'GET', '/api/interview-setup', exec(db))).status, 404);
  });
});

describe('saving a campaign', () => {
  test('a PUT without departments is 400 and keeps the stored positions', async () => {
    const db = freshDb();
    const id = (await call(campaignRoutes, 'POST', '/api/campaigns', { ...exec(db), body: draft2027 })).body.campaign.id;
    const r = await call(campaignRoutes, 'PUT', `/api/campaigns/${id}`, { ...exec(db), body: { name: 'New name' } });
    assert.equal(r.status, 400);
    assert.equal(r.body.error.code, 'VALIDATION');
    assert.ok(r.body.error.fields.departments);
    const stored = db.campaigns.find((c) => c.id === id);
    assert.equal(stored.name, 'SAB Recruitment 2027');
    assert.equal(stored.departments[0].positions.length, 1);
  });

  test('a PUT with departments: [] still clears a draft', async () => {
    const db = freshDb();
    const id = (await call(campaignRoutes, 'POST', '/api/campaigns', { ...exec(db), body: draft2027 })).body.campaign.id;
    const r = await call(campaignRoutes, 'PUT', `/api/campaigns/${id}`, { ...exec(db), body: { ...draft2027, departments: [] } });
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.campaign.departments, []);
  });

  test('removing a position an interviewer is assigned to is 409 POSITION_IN_USE, even with no applications', async () => {
    const db = freshDb();
    db.applications = db.applications.filter((a) => a.positionId !== 'p-comms');
    const body = bodyOf(db.campaign);
    body.departments.forEach((d) => { d.positions = d.positions.filter((p) => p.id !== 'p-comms'); });
    const r = await call(campaignRoutes, 'PUT', '/api/campaigns/c-2026', { ...exec(db), body });
    assert.equal(r.status, 409);
    assert.equal(r.body.error.code, 'POSITION_IN_USE');
    assert.match(r.body.error.message, /interview setup/);
    assert.ok(db.positions.some((p) => p.id === 'p-comms'));
  });
});

describe('saving the interview setup', () => {
  test('a new slot duration that drops slots chosen in applications is 409 SLOTS_IN_USE, setup unchanged', async () => {
    const db = freshDb();
    const before = JSON.stringify(db.setup);
    const r = await call(setupRoutes, 'PUT', '/api/interview-setup', { ...exec(db), body: setupBody(db.setup, { slotDuration: 30 }) });
    assert.equal(r.status, 409);
    assert.equal(r.body.error.code, 'SLOTS_IN_USE');
    assert.ok(r.body.error.details.slotIds.includes('s-1020'));
    assert.equal(JSON.stringify(db.setup), before);
  });

  test('a wider window keeps every chosen slot, so it is saved', async () => {
    const db = freshDb();
    const r = await call(setupRoutes, 'PUT', '/api/interview-setup', { ...exec(db), body: setupBody(db.setup, { windowEnd: '12:00' }) });
    assert.equal(r.status, 200);
    assert.equal(db.slots.length, 9);
  });
});

describe('the CV file name', () => {
  test('the header has an ASCII filename and a UTF-8 filename*, without quotes or line breaks', async () => {
    const db = freshDb();
    db.applications.find((a) => a.id === 'A01').cv.fileName = 'CV-Nguyễn "Văn"\r\nA.pdf';
    const r = await call(applicationRoutes, 'GET', '/api/applications/A01/cv', exec(db));
    assert.equal(r.status, 200);
    const value = r.headers['Content-Disposition'];
    assert.match(value, /^inline; filename="[\x20-\x7e]+"; filename\*=UTF-8''\S+$/);
    assert.ok(!/[\r\n]/.test(value));
    assert.ok(value.includes(`filename*=UTF-8''${encodeURIComponent('CV-Nguyễn Văn A.pdf')}`), value);
  });

  describe('over HTTP', () => {
    let mock;
    let req;
    before(async () => { mock = await startMock({ MOCK_MODE: 'normal' }); req = client(mock.base); });
    after(() => mock.stop());

    test('a CV named CV-Nguyễn.pdf can be opened, and the mock keeps answering', async () => {
      const form = new FormData();
      const fields = { positionId: 'p-events', fullName: 'Student A', studentId: '24120001', email: 'studenta@clubflow.test', phone: '0901234567', faculty: 'Information Technology', studyYear: '2', statement: 'I organised two orientation days.' };
      for (const [k, v] of Object.entries(fields)) form.append(k, v);
      form.append('availability', 's-0900');
      form.append('cv', new File([Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(2000, 0x20)])], 'CV-Nguyễn.pdf', { type: 'application/pdf' }));
      const sent = await req('/api/applications', { as: 'studentA', method: 'POST', body: form });
      assert.equal(sent.status, 201);
      const id = sent.data.application.id;
      const res = await fetch(`${mock.base}/api/applications/${id}/cv`, { headers: { Authorization: 'Bearer token-u-exec' } });
      assert.equal(res.status, 200);
      assert.ok(res.headers.get('content-disposition').includes("filename*=UTF-8''CV-Nguy%E1%BB%85n.pdf"));
      assert.equal((await req('/api/campaigns/current')).status, 200);
    });
  });
});

test('publishing a draft with field errors still answers 400 first, while another campaign is open', async () => {
  const db = freshDb();
  const id = (await call(campaignRoutes, 'POST', '/api/campaigns', { ...exec(db), body: { ...draft2027, closesAt: '2027-01-05T23:59:00+07:00' } })).body.campaign.id;
  const r = await call(campaignRoutes, 'POST', `/api/campaigns/${id}/publish`, exec(db));
  assert.equal(r.status, 400);
  assert.ok(r.body.error.fields.closesAt);
});
