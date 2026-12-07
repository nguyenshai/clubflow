import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';

const jwtSecret = 'test-secret-for-campaign-writes';

function createDatabase() {
  const state = {
    campaigns: new Map(),
    departments: new Map(),
    positions: new Map(),
    applicationPositionIds: new Set(['p-open-applied']),
    assignedPositionIds: new Set(['p-open-assigned']),
    confirmedCampaignIds: new Set(['c-locked']),
  };

  function addCampaign({ id, status, departmentId, positions, ...fields }) {
    state.campaigns.set(id, {
      id,
      ...fields,
      status,
      opens_at: fields.opens_at ?? '2027-01-11T00:00:00+07:00',
      closes_at: fields.closes_at ?? '2027-02-05T23:59:00+07:00',
    });
    if (!departmentId) return;
    state.departments.set(departmentId, {
      id: departmentId,
      campaign_id: id,
      name: 'Media & Communications',
    });
    for (const position of positions) {
      state.positions.set(position.id, {
        ...position,
        campaign_id: id,
        department_id: departmentId,
      });
    }
  }

  addCampaign({
    id: 'c-draft',
    name: 'Draft campaign',
    club: 'Student Activities Board (SAB)',
    description: 'Existing draft.',
    instructions: 'Attach a CV.',
    status: 'draft',
    departmentId: 'd-edit',
    positions: [
      { id: 'p-keep', title: 'Content', quota: 3, description: 'Write posts.', requirements: 'Writing.' },
      { id: 'p-remove', title: 'Old role', quota: 1, description: 'Old.', requirements: 'Old.' },
    ],
  });
  addCampaign({
    id: 'c-open',
    name: 'Open campaign',
    club: 'Student Activities Board (SAB)',
    description: 'Existing open campaign.',
    instructions: 'Attach a CV.',
    status: 'open',
    departmentId: 'd-open',
    positions: [
      { id: 'p-open-unprotected', title: 'Unused role', quota: 1, description: 'Help events.', requirements: 'Planning.' },
      { id: 'p-open-applied', title: 'Applied role', quota: 3, description: 'Write posts.', requirements: 'Writing.' },
      { id: 'p-open-assigned', title: 'Assigned role', quota: 2, description: 'Make designs.', requirements: 'Design.' },
      { id: 'p-open-keep', title: 'Other role', quota: 1, description: 'Help events.', requirements: 'Planning.' },
    ],
  });
  addCampaign({
    id: 'c-locked',
    name: 'Locked draft',
    club: '',
    description: '',
    instructions: '',
    status: 'draft',
  });
  addCampaign({
    id: 'c-closed',
    name: 'Closed campaign',
    club: 'Student Activities Board (SAB)',
    description: 'Existing closed campaign.',
    instructions: 'Attach a CV.',
    status: 'closed',
    departmentId: 'd-closed',
    positions: [
      { id: 'p-closed', title: 'Closed role', quota: 1, description: 'Help events.', requirements: 'Planning.' },
    ],
  });

  return state;
}

function cloneState(state) {
  return structuredClone(state);
}

function createTestPool() {
  let state = createDatabase();
  let transactionSnapshot;

  async function query(text, values = []) {
    if (text === 'BEGIN') {
      transactionSnapshot = cloneState(state);
      return { rows: [], rowCount: 0 };
    }
    if (text === 'COMMIT') {
      transactionSnapshot = undefined;
      return { rows: [], rowCount: 0 };
    }
    if (text === 'ROLLBACK') {
      state = transactionSnapshot;
      transactionSnapshot = undefined;
      return { rows: [], rowCount: 0 };
    }

    // New ids: c-draft-N, d-draft-N, p-draft-N after the highest stored one (docs/api/02-campaigns.md).
    if (text.startsWith('LOCK TABLE')) return { rows: [], rowCount: 0 };
    if (text.startsWith('SELECT COALESCE(MAX(substring(id')) {
      const [, prefix, table] = text.match(/\^(\w)-draft-.* FROM (\w+)$/);
      const pattern = new RegExp(`^${prefix}-draft-(\\d+)$`);
      const numbers = [...state[table].keys()].map((id) => Number(pattern.exec(id)?.[1] ?? 0));
      return { rows: [{ next: Math.max(0, ...numbers) + 1 }], rowCount: 1 };
    }
    if (text.includes('FROM campaigns') && text.includes('WHERE id = $1')) {
      const campaign = state.campaigns.get(values[0]);
      return { rows: campaign ? [campaign] : [], rowCount: campaign ? 1 : 0 };
    }
    if (text.startsWith('SELECT') && text.includes('FROM departments WHERE campaign_id = $1')) {
      const rows = [...state.departments.values()]
        .filter((department) => department.campaign_id === values[0]);
      return { rows, rowCount: rows.length };
    }
    if (text.includes('FROM positions p')) {
      const [campaignId, removedIds] = values;
      const rows = [...state.positions.values()]
        .filter((position) => position.campaign_id === campaignId && removedIds.includes(position.id))
        .map((position) => ({
          id: position.id,
          title: position.title,
          has_applications: state.applicationPositionIds.has(position.id),
          is_assigned: state.assignedPositionIds.has(position.id),
        }));
      return { rows, rowCount: rows.length };
    }
    if (text.startsWith('SELECT') && text.includes('FROM positions WHERE campaign_id = $1')) {
      const rows = [...state.positions.values()]
        .filter((position) => position.campaign_id === values[0]);
      return { rows, rowCount: rows.length };
    }
    if (text.includes('FROM interview_setups')) {
      const rows = state.confirmedCampaignIds.has(values[0])
        ? [{ schedule_status: 'confirmed' }]
        : [];
      return { rows, rowCount: rows.length };
    }

    if (text.startsWith('INSERT INTO campaigns')) {
      const [id, name, club, description, instructions, opensAt, closesAt] = values;
      const campaign = {
        id,
        name,
        club,
        description,
        instructions,
        status: 'draft',
        opens_at: opensAt,
        closes_at: closesAt,
      };
      state.campaigns.set(id, campaign);
      return { rows: [campaign], rowCount: 1 };
    }
    if (text.startsWith('INSERT INTO departments')) {
      const [id, campaignId, name] = values;
      const department = { id, campaign_id: campaignId, name };
      state.departments.set(id, department);
      return { rows: [department], rowCount: 1 };
    }
    if (text.startsWith('INSERT INTO positions')) {
      const [id, campaignId, departmentId, title, quota, description, requirements] = values;
      const position = {
        id,
        campaign_id: campaignId,
        department_id: departmentId,
        title,
        quota,
        description,
        requirements,
      };
      state.positions.set(id, position);
      return { rows: [position], rowCount: 1 };
    }
    if (text.startsWith("UPDATE campaigns SET status = 'closed'")) {
      const campaign = state.campaigns.get(values[0]);
      if (!campaign || campaign.status !== 'open') return { rows: [], rowCount: 0 };
      campaign.status = 'closed';
      return { rows: [campaign], rowCount: 1 };
    }
    if (text.startsWith('UPDATE campaigns')) {
      const [name, club, description, instructions, opensAt, closesAt, id] = values;
      const campaign = state.campaigns.get(id);
      if (!campaign) return { rows: [], rowCount: 0 };
      Object.assign(campaign, {
        name,
        club,
        description,
        instructions,
        opens_at: opensAt,
        closes_at: closesAt,
      });
      return { rows: [campaign], rowCount: 1 };
    }
    if (text.startsWith('UPDATE departments')) {
      const [name, campaignId, id] = values;
      const department = state.departments.get(id);
      if (!department || department.campaign_id !== campaignId) return { rows: [], rowCount: 0 };
      department.name = name;
      return { rows: [department], rowCount: 1 };
    }
    if (text.startsWith('UPDATE positions')) {
      const [departmentId, title, quota, description, requirements, campaignId, id] = values;
      const position = state.positions.get(id);
      if (!position || position.campaign_id !== campaignId) return { rows: [], rowCount: 0 };
      Object.assign(position, { department_id: departmentId, title, quota, description, requirements });
      return { rows: [position], rowCount: 1 };
    }
    if (text.startsWith('DELETE FROM positions')) {
      const [campaignId, keptIds] = values;
      for (const [id, position] of state.positions) {
        if (position.campaign_id === campaignId && !keptIds.includes(id)) state.positions.delete(id);
      }
      return { rows: [], rowCount: 0 };
    }
    if (text.startsWith('DELETE FROM departments')) {
      const [campaignId, keptIds] = values;
      for (const [id, department] of state.departments) {
        if (department.campaign_id === campaignId && !keptIds.includes(id)) {
          state.departments.delete(id);
        }
      }
      return { rows: [], rowCount: 0 };
    }

    throw new Error(`Unexpected campaign write query: ${text}`);
  }

  return {
    query,
    async connect() {
      return { query, release() {} };
    },
    get state() {
      return state;
    },
  };
}

let server;
let baseUrl;
let pool;
let executiveToken;

before(async () => {
  pool = createTestPool();
  const app = createApp({ pool, jwtSecret });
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

async function request(method, path, body, token = executiveToken) {
  return fetch(`${baseUrl}/api/campaigns${path}`, {
    method,
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

function completeOpenBody(positionIds = [
  'p-open-unprotected',
  'p-open-applied',
  'p-open-assigned',
  'p-open-keep',
]) {
  return {
    name: 'Open campaign revised',
    club: 'Student Activities Board (SAB)',
    description: 'Recruitment campaign description.',
    instructions: 'Attach a CV and submit a statement.',
    opensAt: '2027-01-11T00:00:00+07:00',
    closesAt: '2027-02-05T23:59:00+07:00',
    departments: [{
      id: 'd-open',
      name: 'Media & Communications',
      positions: positionIds.map((id) => {
        const titles = {
          'p-open-unprotected': 'Unused role',
          'p-open-applied': 'Applied role',
          'p-open-assigned': 'Assigned role',
          'p-open-keep': 'Other role',
        };
        return {
          id,
          title: titles[id],
          quota: 2,
          description: 'Updated position description.',
          requirements: 'Updated position requirements.',
        };
      }),
    }],
  };
}

test('campaign POST creates a complete draft with server-generated child ids', async () => {
  const response = await request('POST', '', {
    name: 'SAB Recruitment 2027',
    club: 'Student Activities Board (SAB)',
    description: 'A new campaign.',
    instructions: 'Submit an application.',
    opensAt: '2027-01-11T00:00:00+07:00',
    closesAt: '2027-02-05T23:59:00+07:00',
    departments: [{
      name: 'Media & Communications',
      positions: [{
        title: 'Content',
        quota: 3,
        description: 'Write campaign content.',
        requirements: 'Strong writing skills.',
      }],
    }],
  });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.match(body.campaign.id, /^c-draft-\d+$/);
  assert.equal(body.campaign.status, 'draft');
  assert.equal(body.campaign.departments[0].name, 'Media & Communications');
  assert.match(body.campaign.departments[0].id, /^d-draft-\d+$/);
  assert.equal(body.campaign.departments[0].positions[0].title, 'Content');
  assert.match(body.campaign.departments[0].positions[0].id, /^p-draft-\d+$/);
});

test('campaign POST accepts a name-only draft and initializes empty fields and lists', async () => {
  const response = await request('POST', '', { name: 'Planning draft' });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.campaign.name, 'Planning draft');
  assert.equal(body.campaign.status, 'draft');
  assert.equal(body.campaign.club, '');
  assert.equal(body.campaign.opensAt, null);
  assert.equal(body.campaign.closesAt, null);
  assert.deepEqual(body.campaign.departments, []);
});

test('campaign POST validates the name and nested shape before storing', async () => {
  const before = pool.state.campaigns.size;
  const [missingName, invalidPosition] = await Promise.all([
    request('POST', '', { club: 'SAB' }),
    request('POST', '', {
      name: 'Invalid draft',
      departments: [{ name: 'Media', positions: [{ quota: 0 }] }],
    }),
  ]);
  const [missingBody, invalidBody] = await Promise.all([
    missingName.json(),
    invalidPosition.json(),
  ]);

  assert.equal(missingName.status, 400);
  assert.equal(missingBody.error.fields.name, 'Name is required.');
  assert.equal(invalidPosition.status, 400);
  assert.ok('departments.0.positions.0.quota' in invalidBody.error.fields);
  assert.equal(pool.state.campaigns.size, before);
});

test('campaign POST is Executive-only', async () => {
  const applicantToken = jwt.sign(
    { name: 'Student A', role: 'applicant' },
    jwtSecret,
    { subject: 'u-studenta', expiresIn: '1h' },
  );
  const [unauthenticated, forbidden] = await Promise.all([
    request('POST', '', { name: 'Blocked' }, null),
    request('POST', '', { name: 'Blocked' }, applicantToken),
  ]);

  assert.equal(unauthenticated.status, 401);
  assert.equal((await unauthenticated.json()).error.code, 'UNAUTHENTICATED');
  assert.equal(forbidden.status, 403);
  assert.equal((await forbidden.json()).error.code, 'FORBIDDEN');
});

test('campaign PUT replaces a draft while preserving supplied ids and allowing incomplete values', async () => {
  const response = await request('PUT', '/c-draft', {
    name: 'Updated draft',
    closesAt: '2027-01-05T23:59:00+07:00',
    departments: [{
      id: 'd-edit',
      name: 'Updated department',
      positions: [
        {
          id: 'p-keep',
          title: 'Content Editor',
          quota: 4,
          description: 'Edit content.',
          requirements: 'Attention to detail.',
        },
        {
          title: 'New position',
          description: 'A draft may be incomplete.',
        },
      ],
    }, {
      name: 'New department',
      positions: [],
    }],
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.campaign.id, 'c-draft');
  assert.equal(body.campaign.status, 'draft');
  assert.equal(body.campaign.name, 'Updated draft');
  assert.equal(body.campaign.closesAt, '2027-01-05T23:59:00+07:00');
  assert.equal(body.campaign.club, '');
  assert.equal(body.campaign.departments[0].id, 'd-edit');
  assert.equal(body.campaign.departments[0].positions[0].id, 'p-keep');
  assert.match(body.campaign.departments[0].positions[1].id, /^p-draft-\d+$/);
  assert.match(body.campaign.departments[1].id, /^d-draft-\d+$/);
  assert.deepEqual(
    [...pool.state.departments.values()]
      .filter((department) => department.campaign_id === 'c-draft')
      .map((department) => department.id)
      .sort(),
    ['d-edit', body.campaign.departments[1].id].sort(),
  );
  assert.equal(pool.state.positions.has('p-remove'), false);
});

test('campaign PUT requires departments and leaves the draft unchanged on validation failure', async () => {
  const before = cloneState(pool.state);
  const response = await request('PUT', '/c-draft', { name: 'No replacement body' });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.error.code, 'VALIDATION');
  assert.ok('departments' in body.error.fields);
  assert.deepEqual(pool.state, before);
});

test('campaign PUT applies publish validation to an open campaign', async () => {
  const before = cloneState(pool.state);
  const body = completeOpenBody();
  body.closesAt = '2027-01-05T23:59:00+07:00';
  const response = await request('PUT', '/c-open', body);
  const result = await response.json();

  assert.equal(response.status, 400);
  assert.equal(result.error.fields.closesAt, 'Closing date must be after the opening date.');
  assert.deepEqual(pool.state, before);
});

test('campaign PUT allows a valid open campaign update without changing its status', async () => {
  const response = await request('PUT', '/c-open', completeOpenBody());
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.campaign.status, 'open');
  assert.equal(body.campaign.name, 'Open campaign revised');
  assert.deepEqual(
    body.campaign.departments[0].positions.map((position) => position.id),
    ['p-open-unprotected', 'p-open-applied', 'p-open-assigned', 'p-open-keep'],
  );
});

test('campaign PUT requires every position quota when updating an open campaign', async () => {
  const body = completeOpenBody();
  delete body.departments[0].positions[0].quota;
  const response = await request('PUT', '/c-open', body);
  const result = await response.json();

  assert.equal(response.status, 400);
  assert.equal(result.error.fields['departments.0.positions.0.quota'], 'Quota must be an integer from 1 to 999.');
});

test('campaign PUT requires publish-complete values when updating a closed campaign', async () => {
  const body = completeOpenBody(['p-closed']);
  body.departments[0].id = 'd-closed';
  delete body.departments[0].positions[0].quota;
  const response = await request('PUT', '/c-closed', body);
  const result = await response.json();

  assert.equal(response.status, 400);
  assert.equal(result.error.fields['departments.0.positions.0.quota'], 'Quota must be an integer from 1 to 999.');
});

test('campaign PUT refuses to remove positions with applications or interviewer assignments', async () => {
  for (const [removedId, retainedId] of [
    ['p-open-applied', 'p-open-assigned'],
    ['p-open-assigned', 'p-open-applied'],
  ]) {
    const body = completeOpenBody([retainedId, 'p-open-keep']);
    const response = await request('PUT', '/c-open', body);
    const result = await response.json();

    assert.equal(response.status, 409);
    assert.equal(result.error.code, 'POSITION_IN_USE');
    assert.match(result.error.message, removedId === 'p-open-applied' ? /applications/ : /assigned/);
    assert.ok(pool.state.positions.has(removedId));
  }
});

test('campaign PUT refuses edits after schedule confirmation', async () => {
  const response = await request('PUT', '/c-locked', {
    name: 'Locked draft',
    departments: [],
  });
  const body = await response.json();

  assert.equal(response.status, 409);
  assert.equal(body.error.code, 'SCHEDULE_CONFIRMED');
});

test('campaign PUT returns not found for missing campaigns', async () => {
  const response = await request('PUT', '/c-missing', {
    name: 'Missing',
    departments: [],
  });

  assert.equal(response.status, 404);
  assert.equal((await response.json()).error.code, 'NOT_FOUND');
});

test('campaign close closes an open campaign and returns its updated representation', async () => {
  const response = await request('POST', '/c-open/close');
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.campaign.id, 'c-open');
  assert.equal(body.campaign.status, 'closed');
  assert.equal(pool.state.campaigns.get('c-open').status, 'closed');
});

test('campaign close refuses drafts and already-closed campaigns', async () => {
  for (const id of ['c-draft', 'c-closed']) {
    const response = await request('POST', `/${id}/close`);
    const body = await response.json();

    assert.equal(response.status, 409);
    assert.equal(body.error.code, 'CAMPAIGN_NOT_OPEN');
  }
});

test('campaign close returns not found for a missing campaign', async () => {
  const response = await request('POST', '/c-missing/close');

  assert.equal(response.status, 404);
  assert.equal((await response.json()).error.code, 'NOT_FOUND');
});

test('campaign close is Executive-only', async () => {
  const applicantToken = jwt.sign(
    { name: 'Student A', role: 'applicant' },
    jwtSecret,
    { subject: 'u-studenta', expiresIn: '1h' },
  );
  const [unauthenticated, forbidden] = await Promise.all([
    request('POST', '/c-open/close', undefined, null),
    request('POST', '/c-open/close', undefined, applicantToken),
  ]);

  assert.equal(unauthenticated.status, 401);
  assert.equal((await unauthenticated.json()).error.code, 'UNAUTHENTICATED');
  assert.equal(forbidden.status, 403);
  assert.equal((await forbidden.json()).error.code, 'FORBIDDEN');
});
