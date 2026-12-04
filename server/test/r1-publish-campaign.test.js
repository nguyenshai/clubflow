import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';

const jwtSecret = 'test-secret-for-r1-campaign';
const campaigns = new Map([
  ['c-r1-valid', {
    id: 'c-r1-valid',
    name: 'SAB Recruitment 2027',
    club: 'Student Activities Board (SAB)',
    description: 'Recruitment campaign used by the R1 test.',
    instructions: 'Submit one application for this position.',
    status: 'draft',
    opens_at: new Date('2027-01-10T17:00:00.000Z'),
    closes_at: new Date('2027-02-05T16:59:00.000Z'),
    departments: [{
      id: 'd-r1',
      name: 'Media & Communications',
      positions: [{
        id: 'p-r1',
        title: 'Content',
        quota: 3,
        description: 'Write campaign content.',
        requirements: 'Strong writing skills.',
      }],
    }],
  }],
  ['c-r1-invalid-date', {
    id: 'c-r1-invalid-date',
    name: 'SAB Recruitment 2027',
    club: 'Student Activities Board (SAB)',
    description: 'Recruitment campaign used by the R1 test.',
    instructions: 'Submit one application for this position.',
    status: 'draft',
    opens_at: '2027-01-11T00:00:00+07:00',
    closes_at: '2027-01-05T23:59:00+07:00',
    departments: [{
      id: 'd-r1',
      name: 'Media & Communications',
      positions: [{
        id: 'p-r1',
        title: 'Content',
        quota: 3,
        description: 'Write campaign content.',
        requirements: 'Strong writing skills.',
      }],
    }],
  }],
  ['c-r1-missing-fields', {
    id: 'c-r1-missing-fields',
    name: 'Incomplete campaign',
    club: null,
    description: null,
    instructions: null,
    status: 'draft',
    opens_at: null,
    closes_at: null,
    departments: [],
  }],
  ['c-r1-invalid-quota', {
    id: 'c-r1-invalid-quota',
    name: 'Invalid quota campaign',
    club: 'Student Activities Board (SAB)',
    description: 'Recruitment campaign used by the R1 test.',
    instructions: 'Submit one application for this position.',
    status: 'draft',
    opens_at: '2027-01-11T00:00:00+07:00',
    closes_at: '2027-02-05T23:59:00+07:00',
    departments: [{
      id: 'd-r1',
      name: 'Media & Communications',
      positions: [{
        id: 'p-r1',
        title: 'Content',
        quota: 0,
        description: 'Write campaign content.',
        requirements: 'Strong writing skills.',
      }],
    }],
  }],
]);
const conflictingDraft = structuredClone(campaigns.get('c-r1-valid'));
conflictingDraft.id = 'c-r1-conflict';
campaigns.set(conflictingDraft.id, conflictingDraft);
const invalidNestedFields = structuredClone(campaigns.get('c-r1-valid'));
invalidNestedFields.id = 'c-r1-invalid-nested';
invalidNestedFields.departments[0].name = '';
invalidNestedFields.departments[0].positions[0].title = '';
invalidNestedFields.departments[0].positions[0].quota = 1000;
invalidNestedFields.departments[0].positions[0].description = '';
invalidNestedFields.departments[0].positions[0].requirements = null;
campaigns.set(invalidNestedFields.id, invalidNestedFields);
const closedOlder = structuredClone(campaigns.get('c-r1-valid'));
closedOlder.id = 'c-r1-closed-older';
closedOlder.status = 'closed';
closedOlder.opened_at = new Date('2026-11-20T00:00:00.000Z');
campaigns.set(closedOlder.id, closedOlder);
const closedLatest = structuredClone(campaigns.get('c-r1-valid'));
closedLatest.id = 'c-r1-closed-latest';
closedLatest.status = 'closed';
closedLatest.opened_at = new Date('2026-11-25T00:00:00.000Z');
campaigns.set(closedLatest.id, closedLatest);
let openCampaignOverride = null;

function createTestPool() {
  return {
    async query(text, values = []) {
      if (text.startsWith('UPDATE campaigns')) {
        const id = values.find((value) => campaigns.has(value));
        const campaign = campaigns.get(id);
        if (!campaign) return { rowCount: 0, rows: [] };
        campaign.status = 'open';
        return { rowCount: 1, rows: [campaign] };
      }

      if (text.includes('FROM campaigns') && text.includes("status = 'open'")) {
        const campaign = text.includes('id <> $1')
          ? openCampaignOverride
            ?? [...campaigns.values()].find((item) => item.status === 'open' && item.id !== values[0])
          : [...campaigns.values()]
            .filter((item) => item.status === 'open')
            .sort((left, right) => new Date(right.opened_at ?? 0) - new Date(left.opened_at ?? 0))[0];
        return { rows: campaign ? [{ id: campaign.id, name: campaign.name }] : [] };
      }

      if (text.includes('FROM campaigns') && text.includes("status = 'closed'")) {
        const campaign = [...campaigns.values()]
          .filter((item) => item.status === 'closed')
          .sort((left, right) => new Date(right.opened_at) - new Date(left.opened_at))[0];
        return { rows: campaign ? [{ id: campaign.id }] : [] };
      }

      if (text.includes('FROM campaigns') && text.includes('ORDER BY created_at')) {
        return {
          rows: [...campaigns.values()].map((campaign) => ({
            id: campaign.id,
            name: campaign.name,
            status: campaign.status,
            opens_at: campaign.opens_at,
            closes_at: campaign.closes_at,
          })),
        };
      }

      if (text.includes('FROM campaigns')) {
        const id = values.find((value) => campaigns.has(value));
        const campaign = campaigns.get(id);
        return { rows: campaign ? [campaign] : [] };
      }

      if (text.includes('FROM departments') || text.includes('FROM positions')) {
        const id = values.find((value) => campaigns.has(value));
        const campaign = campaigns.get(id);
        if (!campaign) return { rows: [] };
        const rows = campaign.departments.flatMap((department) => (
          text.includes('FROM positions')
            ? department.positions.map((position) => ({ ...position, department_id: department.id }))
            : [{ id: department.id, campaign_id: campaign.id, name: department.name }]
        ));
        return { rows };
      }

      throw new Error(`Unexpected query in R1 test: ${text}`);
    },
  };
}

let server;
let baseUrl;
let executiveToken;

before(async () => {
  const app = createApp({ pool: createTestPool(), jwtSecret });
  server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  executiveToken = jwt.sign(
    { name: 'Phạm Ngọc Anh', role: 'executive' },
    jwtSecret,
    { subject: 'u-exec', expiresIn: '1h' },
  );
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

async function publish(campaignId, token = executiveToken) {
  return fetch(`${baseUrl}/api/campaigns/${campaignId}/publish`, {
    method: 'POST',
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
}

async function getCampaign(path, token = null) {
  return fetch(`${baseUrl}/api/campaigns${path}`, {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
}

test('campaign current returns the most recently opened closed campaign when none is open', async () => {
  const response = await getCampaign('/current');
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.campaign.id, 'c-r1-closed-latest');
  assert.equal(body.campaign.status, 'closed');
});

test('campaign current returns not found when no campaign is published', async () => {
  const statuses = new Map([...campaigns].map(([id, campaign]) => [id, campaign.status]));
  for (const campaign of campaigns.values()) campaign.status = 'draft';

  try {
    const response = await getCampaign('/current');
    const body = await response.json();

    assert.equal(response.status, 404);
    assert.equal(body.error.code, 'NOT_FOUND');
  } finally {
    for (const [id, status] of statuses) campaigns.get(id).status = status;
  }
});

test('R1 publishes a complete campaign', async () => {
  const response = await publish('c-r1-valid');
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.campaign.status, 'open');
  assert.deepEqual(body.campaign, {
    id: 'c-r1-valid',
    name: 'SAB Recruitment 2027',
    club: 'Student Activities Board (SAB)',
    description: 'Recruitment campaign used by the R1 test.',
    instructions: 'Submit one application for this position.',
    status: 'open',
    opensAt: '2027-01-11T00:00:00+07:00',
    closesAt: '2027-02-05T23:59:00+07:00',
    departments: [{
      id: 'd-r1',
      name: 'Media & Communications',
      positions: [{
        id: 'p-r1',
        title: 'Content',
        quota: 3,
        description: 'Write campaign content.',
        requirements: 'Strong writing skills.',
      }],
    }],
  });
  assert.equal(campaigns.get('c-r1-valid').status, 'open');
});

test('campaign current prefers the open campaign', async () => {
  const response = await getCampaign('/current');
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.campaign.id, 'c-r1-valid');
  assert.equal(body.campaign.status, 'open');
});

test('campaign by id is public when published and only the Executive can read drafts', async () => {
  const applicantToken = jwt.sign(
    { name: 'Student A', role: 'applicant' },
    jwtSecret,
    { subject: 'u-studenta', expiresIn: '1h' },
  );
  const [publicCampaign, closedCampaign, executiveDraft, hiddenDraft, missing] = await Promise.all([
    getCampaign('/c-r1-valid'),
    getCampaign('/c-r1-closed-latest'),
    getCampaign('/c-r1-missing-fields', executiveToken),
    getCampaign('/c-r1-missing-fields', applicantToken),
    getCampaign('/c-r1-unknown'),
  ]);

  assert.equal(publicCampaign.status, 200);
  assert.equal((await publicCampaign.json()).campaign.id, 'c-r1-valid');
  assert.equal(closedCampaign.status, 200);
  assert.equal((await closedCampaign.json()).campaign.status, 'closed');
  assert.equal(executiveDraft.status, 200);
  assert.equal((await executiveDraft.json()).campaign.status, 'draft');
  assert.equal(hiddenDraft.status, 404);
  assert.equal((await hiddenDraft.json()).error.code, 'NOT_FOUND');
  assert.equal(missing.status, 404);
  assert.equal((await missing.json()).error.code, 'NOT_FOUND');
});

test('campaign list is Executive-only and contains summary fields', async () => {
  const applicantToken = jwt.sign(
    { name: 'Student A', role: 'applicant' },
    jwtSecret,
    { subject: 'u-studenta', expiresIn: '1h' },
  );
  const [executiveList, unauthenticated, forbidden] = await Promise.all([
    getCampaign('', executiveToken),
    getCampaign(''),
    getCampaign('', applicantToken),
  ]);

  assert.equal(executiveList.status, 200);
  const body = await executiveList.json();
  assert.ok(Array.isArray(body.items));
  assert.ok(body.items.some((campaign) => campaign.id === 'c-r1-valid'));
  assert.deepEqual(Object.keys(body.items[0]).sort(), [
    'closesAt',
    'id',
    'name',
    'opensAt',
    'status',
  ]);
  assert.equal(unauthenticated.status, 401);
  assert.equal((await unauthenticated.json()).error.code, 'UNAUTHENTICATED');
  assert.equal(forbidden.status, 403);
  assert.equal((await forbidden.json()).error.code, 'FORBIDDEN');
});

test('R1 rejects a closing date before the opening date and leaves the campaign draft', async () => {
  const response = await publish('c-r1-invalid-date');
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.deepEqual(body.error, {
    code: 'VALIDATION',
    message: 'The campaign cannot be published yet.',
    fields: { closesAt: 'Closing date must be after the opening date.' },
    details: {},
  });
  assert.equal(campaigns.get('c-r1-invalid-date').status, 'draft');
});

test('R1 rejects missing campaign requirements and leaves the campaign draft', async () => {
  const response = await publish('c-r1-missing-fields');
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.error.code, 'VALIDATION');
  for (const field of ['club', 'description', 'instructions', 'opensAt', 'closesAt', 'departments']) {
    assert.ok(field in body.error.fields, `missing validation error for ${field}`);
  }
  assert.equal(campaigns.get('c-r1-missing-fields').status, 'draft');
});

test('R1 rejects a position with an invalid quota and leaves the campaign draft', async () => {
  const response = await publish('c-r1-invalid-quota');
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.error.code, 'VALIDATION');
  assert.ok('departments.0.positions.0.quota' in body.error.fields);
  assert.equal(campaigns.get('c-r1-invalid-quota').status, 'draft');
});

test('R1 validates all required department and position fields', async () => {
  const response = await publish('c-r1-invalid-nested');
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.deepEqual(Object.keys(body.error.fields).sort(), [
    'departments.0.name',
    'departments.0.positions.0.description',
    'departments.0.positions.0.quota',
    'departments.0.positions.0.requirements',
    'departments.0.positions.0.title',
  ]);
  assert.equal(campaigns.get('c-r1-invalid-nested').status, 'draft');
});

test('R1 requires an executive and returns not found for an unknown campaign', async () => {
  const applicantToken = jwt.sign(
    { name: 'Student A', role: 'applicant' },
    jwtSecret,
    { subject: 'u-studenta', expiresIn: '1h' },
  );
  const [unauthenticated, forbidden, missing] = await Promise.all([
    publish('c-r1-valid', null),
    publish('c-r1-valid', applicantToken),
    publish('c-r1-unknown'),
  ]);

  assert.equal(unauthenticated.status, 401);
  assert.equal((await unauthenticated.json()).error.code, 'UNAUTHENTICATED');
  assert.equal(forbidden.status, 403);
  assert.equal((await forbidden.json()).error.code, 'FORBIDDEN');
  assert.equal(missing.status, 404);
  assert.equal((await missing.json()).error.code, 'NOT_FOUND');
});

test('R1 refuses an already-open campaign and leaves another draft unchanged', async () => {
  openCampaignOverride = { id: 'c-r1-existing', name: 'Existing campaign' };
  try {
    const response = await publish('c-r1-conflict');
    const body = await response.json();

    assert.equal(response.status, 409);
    assert.deepEqual(body.error, {
      code: 'CAMPAIGN_ALREADY_OPEN',
      message: 'Existing campaign is still open. Close it before publishing another campaign.',
      fields: {},
      details: { campaignId: 'c-r1-existing' },
    });
    assert.equal(campaigns.get('c-r1-conflict').status, 'draft');
  } finally {
    openCampaignOverride = null;
  }
});

test('R1 refuses to publish a campaign that is no longer a draft', async () => {
  const response = await publish('c-r1-valid');

  assert.equal(response.status, 409);
  assert.equal((await response.json()).error.code, 'CAMPAIGN_NOT_DRAFT');
});
