// New campaign, department and position ids (docs/api/02-campaigns.md) come from counters that only go up,
// like the mock's db.seq. A POST body has no ids, so ids sent there are ignored; lists keep the order of
// the body. Found by the code review of 8372610.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, endPool } from './helpers.js';

const position = (title) => ({ title, quota: 1, description: `${title} work.`, requirements: 'Reliable.' });
const body = (departments) => ({ name: 'SAB Recruitment 2027', departments });

let api;
before(async () => { api = await startServer(); });
after(async () => { await api.close(); await endPool(); });

const departmentIds = (r) => r.data.campaign.departments.map((d) => d.id);

test('R1 department and position ids sent in a POST are ignored, so a huge or taken id cannot break later saves', async () => {
  const first = await api.req('/api/campaigns', {
    as: 'exec',
    method: 'POST',
    body: body([
      { id: 'd-draft-3000000000', name: 'Huge', positions: [{ id: 'p-draft-9223372036854775807', ...position('Huge') }] },
      { id: 'd-media', name: 'Taken', positions: [] },
    ]),
  });
  assert.equal(first.status, 201, JSON.stringify(first.data));
  assert.deepEqual(departmentIds(first), ['d-draft-1', 'd-draft-2']);
  assert.equal(first.data.campaign.departments[0].positions[0].id, 'p-draft-1');

  const second = await api.req('/api/campaigns', {
    as: 'exec',
    method: 'POST',
    body: body([{ name: 'Next', positions: [position('Next')] }]),
  });
  assert.equal(second.status, 201, JSON.stringify(second.data));
  assert.deepEqual(departmentIds(second), ['d-draft-3']);
  assert.equal(second.data.campaign.departments[0].positions[0].id, 'p-draft-2');
});

test('R1 an id is never handed out again after its department is removed', async () => {
  const created = await api.req('/api/campaigns', {
    as: 'exec',
    method: 'POST',
    body: body([{ name: 'Keep', positions: [] }]),
  });
  assert.equal(created.status, 201, JSON.stringify(created.data));
  const id = created.data.campaign.id;
  const [keep] = departmentIds(created);

  const added = await api.req(`/api/campaigns/${id}`, {
    as: 'exec',
    method: 'PUT',
    body: body([{ id: keep, name: 'Keep', positions: [] }, { name: 'Added', positions: [] }]),
  });
  assert.equal(added.status, 200, JSON.stringify(added.data));
  const addedId = departmentIds(added)[1];

  const removed = await api.req(`/api/campaigns/${id}`, {
    as: 'exec',
    method: 'PUT',
    body: body([{ id: keep, name: 'Keep', positions: [] }]),
  });
  assert.equal(removed.status, 200, JSON.stringify(removed.data));

  const again = await api.req(`/api/campaigns/${id}`, {
    as: 'exec',
    method: 'PUT',
    body: body([{ id: keep, name: 'Keep', positions: [] }, { name: 'Added again', positions: [] }]),
  });
  assert.equal(again.status, 200, JSON.stringify(again.data));
  const againId = departmentIds(again)[1];
  assert.notEqual(againId, addedId);
  assert.ok(Number(againId.split('-').pop()) > Number(addedId.split('-').pop()), `${againId} after ${addedId}`);
});

test('R1 departments and positions come back in the order of the body, also past ten', async () => {
  const names = Array.from({ length: 12 }, (_, i) => `Department ${i + 1}`);
  const created = await api.req('/api/campaigns', {
    as: 'exec',
    method: 'POST',
    body: body(names.map((name) => ({ name, positions: [position(`${name} A`), position(`${name} B`)] }))),
  });
  assert.equal(created.status, 201, JSON.stringify(created.data));
  assert.deepEqual(created.data.campaign.departments.map((d) => d.name), names);

  const id = created.data.campaign.id;
  const reversed = [...created.data.campaign.departments].reverse().map((d) => ({
    ...d,
    positions: [...d.positions].reverse(),
  }));
  const saved = await api.req(`/api/campaigns/${id}`, { as: 'exec', method: 'PUT', body: body(reversed) });
  assert.equal(saved.status, 200, JSON.stringify(saved.data));
  const read = await api.req(`/api/campaigns/${id}`, { as: 'exec' });
  assert.deepEqual(read.data.campaign.departments.map((d) => d.name), [...names].reverse());
  assert.deepEqual(read.data.campaign.departments[0].positions.map((p) => p.title), ['Department 12 B', 'Department 12 A']);
});

test('R1 two campaigns saved at the same time both succeed (no deadlock on new ids)', async () => {
  const drafts = [];
  for (const name of ['Left', 'Right']) {
    const r = await api.req('/api/campaigns', {
      as: 'exec',
      method: 'POST',
      body: body([{ name, positions: [position(name)] }]),
    });
    assert.equal(r.status, 201, JSON.stringify(r.data));
    drafts.push(r.data.campaign);
  }

  for (let round = 0; round < 15; round += 1) {
    const results = await Promise.all(drafts.map((draft) => {
      const [kept] = draft.departments;
      return api.req(`/api/campaigns/${draft.id}`, {
        as: 'exec',
        method: 'PUT',
        body: body([
          { id: kept.id, name: `${kept.name} ${round}`, positions: [{ ...kept.positions[0], title: `T ${round}` }] },
          { name: `New ${round}`, positions: [position(`New ${round}`)] },
        ]),
      });
    }));
    for (const r of results) assert.equal(r.status, 200, `round ${round}: ${JSON.stringify(r.data)}`);
  }
});
