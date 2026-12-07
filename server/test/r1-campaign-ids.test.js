// docs/api/02-campaigns.md: on a fresh seed, the first campaign the Executive creates is c-draft-1 with
// department d-draft-1 and position p-draft-1, and the examples that follow use those ids.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, endPool } from './helpers.js';

const contractBody = {
  name: 'SAB Recruitment 2027',
  club: 'Student Activities Board (SAB)',
  description: 'A second campaign used to show the draft flow.',
  instructions: 'Attach your CV as a PDF and write a short motivation statement.',
  opensAt: '2027-01-11T00:00:00+07:00',
  closesAt: '2027-02-05T23:59:00+07:00',
  departments: [{
    name: 'Media & Communications',
    positions: [{
      title: 'Content',
      quota: 3,
      description: 'Write posts and press copy.',
      requirements: 'Strong copywriting skills.',
    }],
  }],
};

let api;
before(async () => { api = await startServer(); });
after(async () => { await api.close(); await endPool(); });

test('R1 a campaign created on a fresh seed gets the contract ids c-draft-1, d-draft-1 and p-draft-1', async () => {
  const created = await api.req('/api/campaigns', { as: 'exec', method: 'POST', body: contractBody });
  assert.equal(created.status, 201, JSON.stringify(created.data));
  assert.equal(created.data.campaign.id, 'c-draft-1');
  assert.equal(created.data.campaign.departments[0].id, 'd-draft-1');
  assert.equal(created.data.campaign.departments[0].positions[0].id, 'p-draft-1');

  const read = await api.req('/api/campaigns/c-draft-1', { as: 'exec' });
  assert.equal(read.status, 200, JSON.stringify(read.data));
  assert.equal(read.data.campaign.id, 'c-draft-1');

  const second = await api.req('/api/campaigns', { as: 'exec', method: 'POST', body: contractBody });
  assert.equal(second.status, 201, JSON.stringify(second.data));
  assert.equal(second.data.campaign.id, 'c-draft-2');
  assert.equal(second.data.campaign.departments[0].id, 'd-draft-2');
  assert.equal(second.data.campaign.departments[0].positions[0].id, 'p-draft-2');

  // A department and position added by a later save take the next numbers.
  const saved = await api.req('/api/campaigns/c-draft-1', {
    as: 'exec',
    method: 'PUT',
    body: {
      ...contractBody,
      departments: [
        { id: 'd-draft-1', name: 'Media & Communications', positions: [{ id: 'p-draft-1', ...contractBody.departments[0].positions[0] }] },
        { name: 'Events', positions: [{ title: 'Logistics', quota: 2, description: 'Run the venue.', requirements: 'Organised.' }] },
      ],
    },
  });
  assert.equal(saved.status, 200, JSON.stringify(saved.data));
  assert.deepEqual(saved.data.campaign.departments.map((d) => d.id).sort(), ['d-draft-1', 'd-draft-3']);
  assert.deepEqual(
    saved.data.campaign.departments.flatMap((d) => d.positions.map((p) => p.id)).sort(),
    ['p-draft-1', 'p-draft-3'],
  );
});
