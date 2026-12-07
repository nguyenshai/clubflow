import express from 'express';
import { withTransaction } from '../db/transaction.js';
import { sendError } from '../errors.js';
import { createAuthenticate, requireRole } from '../middleware/auth.js';
import { bodyOf } from '../validate.js';

const validationMessage = 'The campaign cannot be published yet.';
const invalidFieldsMessage = 'Some fields are invalid.';

function isValidText(value, maxLength) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength;
}

function isValidDate(value) {
  return value instanceof Date
    ? !Number.isNaN(value.getTime())
    : typeof value === 'string' && value.trim() !== '' && !Number.isNaN(Date.parse(value));
}

export function toIsoString(value) {
  if (!(value instanceof Date)) return value;
  return new Date(value.getTime() + 7 * 60 * 60 * 1000)
    .toISOString()
    .replace(/\.000Z$/, '+07:00')
    .replace(/Z$/, '+07:00');
}

function campaignView(campaign, departments, positions, status = campaign.status) {
  return {
    id: campaign.id,
    name: campaign.name,
    club: campaign.club,
    description: campaign.description,
    instructions: campaign.instructions,
    status,
    opensAt: toIsoString(campaign.opens_at),
    closesAt: toIsoString(campaign.closes_at),
    departments: departments.map((department) => ({
      id: department.id,
      name: department.name,
      positions: positions
        .filter((position) => position.department_id === department.id)
        .map((position) => ({
          id: position.id,
          title: position.title,
          quota: position.quota,
          description: position.description,
          requirements: position.requirements,
        })),
    })),
  };
}

async function fetchCampaign(pool, id) {
  const campaignResult = await pool.query(
    `SELECT id, name, club, description, instructions, status, opens_at, closes_at
     FROM campaigns WHERE id = $1`,
    [id],
  );
  const campaign = campaignResult.rows[0];
  if (!campaign) return null;

  const [departmentResult, positionResult] = await Promise.all([
    pool.query(
      'SELECT id, campaign_id, name FROM departments WHERE campaign_id = $1 ORDER BY sort_order, id',
      [campaign.id],
    ),
    pool.query(
      `SELECT id, campaign_id, department_id, title, quota, description, requirements
       FROM positions WHERE campaign_id = $1 ORDER BY sort_order, id`,
      [campaign.id],
    ),
  ]);
  const departments = departmentResult.rows.map((department) => ({
    ...department,
    positions: positionResult.rows.filter((position) => position.department_id === department.id),
  }));
  return { campaign, departments, positions: positionResult.rows };
}

function validateForPublish(campaign, departments, positions) {
  const fields = Object.create(null);

  for (const [field, maxLength] of [
    ['name', 120],
    ['club', 120],
    ['description', 2000],
    ['instructions', 2000],
  ]) {
    if (!isValidText(campaign[field], maxLength)) {
      fields[field] = `This field is required and must be at most ${maxLength} characters.`;
    }
  }

  const opensAtValid = isValidDate(campaign.opens_at);
  const closesAtValid = isValidDate(campaign.closes_at);
  if (!opensAtValid) fields.opensAt = 'A valid opening date and time is required.';
  if (!closesAtValid) fields.closesAt = 'A valid closing date and time is required.';
  if (
    opensAtValid &&
    closesAtValid &&
    new Date(campaign.closes_at) <= new Date(campaign.opens_at)
  ) {
    fields.closesAt = 'Closing date must be after the opening date.';
  }

  if (positions.length === 0) {
    fields.departments = 'Add at least one position before publishing.';
  }

  departments.forEach((department, departmentIndex) => {
    if (!isValidText(department.name, 80)) {
      fields[`departments.${departmentIndex}.name`] = 'Department name is required and must be at most 80 characters.';
    }

    department.positions.forEach((position, positionIndex) => {
      const field = `departments.${departmentIndex}.positions.${positionIndex}`;
      if (!isValidText(position.title, 80)) {
        fields[`${field}.title`] = 'Position title is required and must be at most 80 characters.';
      }
      if (!Number.isInteger(position.quota) || position.quota < 1 || position.quota > 999) {
        fields[`${field}.quota`] = 'Quota must be an integer from 1 to 999.';
      }
      if (!isValidText(position.description, 1000)) {
        fields[`${field}.description`] = 'Position description is required and must be at most 1000 characters.';
      }
      if (!isValidText(position.requirements, 1000)) {
        fields[`${field}.requirements`] = 'Position requirements are required and must be at most 1000 characters.';
      }
    });
  });

  return fields;
}

function validateCampaignShape(body, { requireDepartments = false } = {}) {
  const fields = Object.create(null);
  if (typeof body.name !== 'string' || !body.name.trim()) {
    fields.name = 'Name is required.';
  } else if (body.name.length > 120) {
    fields.name = 'Name must be at most 120 characters.';
  }

  for (const [field, label, maxLength] of [
    ['club', 'Club', 120],
    ['description', 'Description', 2000],
    ['instructions', 'Instructions', 2000],
  ]) {
    if (
      body[field] !== undefined &&
      (typeof body[field] !== 'string' || body[field].length > maxLength)
    ) {
      fields[field] = `${label} must be text of at most ${maxLength} characters.`;
    }
  }

  if (body.opensAt != null && !isValidDate(body.opensAt)) {
    fields.opensAt = 'Enter a valid opening date.';
  }
  if (body.closesAt != null && !isValidDate(body.closesAt)) {
    fields.closesAt = 'Enter a valid closing date.';
  }

  if (requireDepartments && body.departments === undefined) {
    fields.departments = 'Send the departments ([] for none).';
  }
  if (body.departments !== undefined) {
    if (!Array.isArray(body.departments)) {
      fields.departments = 'Departments must be a list.';
    } else {
      body.departments.forEach((department, departmentIndex) => {
        const departmentField = `departments.${departmentIndex}`;
        if (
          !department ||
          typeof department !== 'object' ||
          Array.isArray(department) ||
          typeof department.name !== 'string' ||
          !department.name.trim() ||
          department.name.length > 80
        ) {
          fields[`${departmentField}.name`] = 'Department name is required (at most 80 characters).';
        }
        if (department?.id !== undefined && typeof department.id !== 'string') {
          fields[`${departmentField}.id`] = 'Department id must be text.';
        }
        if (department?.positions !== undefined && !Array.isArray(department.positions)) {
          fields[`${departmentField}.positions`] = 'Positions must be a list.';
        }
        if (!Array.isArray(department?.positions)) return;

        department.positions.forEach((position, positionIndex) => {
          const positionField = `${departmentField}.positions.${positionIndex}`;
          if (!position || typeof position !== 'object' || Array.isArray(position)) {
            fields[positionField] = 'Position must be an object.';
            return;
          }
          if (position.id !== undefined && typeof position.id !== 'string') {
            fields[`${positionField}.id`] = 'Position id must be text.';
          }
          if (
            position.title !== undefined &&
            (typeof position.title !== 'string' || position.title.length > 80)
          ) {
            fields[`${positionField}.title`] = 'Title must be at most 80 characters.';
          }
          if (
            position.quota !== undefined &&
            (!Number.isInteger(position.quota) || position.quota < 1 || position.quota > 999)
          ) {
            fields[`${positionField}.quota`] = 'Quota must be a whole number from 1 to 999.';
          }
          if (
            position.description !== undefined &&
            (typeof position.description !== 'string' || position.description.length > 1000)
          ) {
            fields[`${positionField}.description`] = 'Description must be at most 1000 characters.';
          }
          if (
            position.requirements !== undefined &&
            (typeof position.requirements !== 'string' || position.requirements.length > 1000)
          ) {
            fields[`${positionField}.requirements`] = 'Requirements must be at most 1000 characters.';
          }
        });
      });
    }
  }

  return fields;
}

function campaignInputForPublish(body) {
  const departments = body.departments.map((department, departmentIndex) => ({
    id: department.id || `department-${departmentIndex}`,
    name: department.name,
    positions: (department.positions ?? []).map((position, positionIndex) => ({
      id: position.id || `position-${departmentIndex}-${positionIndex}`,
      department_id: department.id || `department-${departmentIndex}`,
      title: position.title ?? '',
      quota: position.quota,
      description: position.description ?? '',
      requirements: position.requirements ?? '',
    })),
  }));
  const positions = departments.flatMap((department) => department.positions);
  return {
    campaign: {
      name: body.name,
      club: body.club ?? '',
      description: body.description ?? '',
      instructions: body.instructions ?? '',
      opens_at: body.opensAt ?? null,
      closes_at: body.closesAt ?? null,
    },
    departments,
    positions,
  };
}

function validateSubmittedIds(body, existingDepartments, existingPositions) {
  const fields = Object.create(null);
  const departmentIds = new Set();
  const positionIds = new Set();

  body.departments.forEach((department, departmentIndex) => {
    const departmentId = department.id;
    if (departmentId) {
      if (departmentIds.has(departmentId) || !existingDepartments.has(departmentId)) {
        fields[`departments.${departmentIndex}.id`] = 'Department id does not belong to this campaign.';
      }
      departmentIds.add(departmentId);
    }

    (department.positions ?? []).forEach((position, positionIndex) => {
      const positionId = position.id;
      if (!positionId) return;
      if (positionIds.has(positionId) || !existingPositions.has(positionId)) {
        fields[`departments.${departmentIndex}.positions.${positionIndex}.id`] =
          'Position id does not belong to this campaign.';
      }
      positionIds.add(positionId);
    });
  });

  return fields;
}

function readableFields(body) {
  return {
    name: body.name,
    club: body.club ?? '',
    description: body.description ?? '',
    instructions: body.instructions ?? '',
    opens_at: body.opensAt ?? null,
    closes_at: body.closesAt ?? null,
  };
}

// New ids follow docs/api/02-campaigns.md and the mock: c-draft-N, d-draft-N, p-draft-N. N comes from a
// sequence of db/schema.sql, so it only goes up (a removed id is never handed out again) and needs no table
// lock. The sequence name comes from this fixed list, never from a request.
const DRAFT_ID_SEQUENCES = {
  c: 'campaign_draft_id_seq',
  d: 'department_draft_id_seq',
  p: 'position_draft_id_seq',
};

async function nextDraftId(client, prefix) {
  const result = await client.query(`SELECT nextval('${DRAFT_ID_SEQUENCES[prefix]}') AS next`);
  return `${prefix}-draft-${result.rows[0].next}`;
}

// A POST body has no ids (docs/api/02-campaigns.md): every department and position gets a new one, so an id
// sent by the client can never clash with a stored one. Rows keep the order of the body (sort_order).
async function insertDepartmentGraph(client, campaignId, departments) {
  for (const [departmentIndex, department] of departments.entries()) {
    const departmentId = await nextDraftId(client, 'd');
    await client.query(
      'INSERT INTO departments (id, campaign_id, name, sort_order) VALUES ($1, $2, $3, $4)',
      [departmentId, campaignId, department.name, departmentIndex],
    );

    for (const [positionIndex, position] of (department.positions ?? []).entries()) {
      const positionId = await nextDraftId(client, 'p');
      await client.query(
        `INSERT INTO positions
           (id, campaign_id, department_id, title, quota, description, requirements, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          positionId,
          campaignId,
          departmentId,
          position.title ?? '',
          position.quota ?? 1,
          position.description ?? '',
          position.requirements ?? '',
          positionIndex,
        ],
      );
    }
  }
}

async function replaceDepartmentGraph(client, campaignId, body, existingData) {
  const existingDepartmentIds = new Set(existingData.departments.map((department) => department.id));
  const existingPositionIds = new Set(existingData.positions.map((position) => position.id));
  const keptDepartmentIds = [];
  const keptPositionIds = [];

  for (const [departmentIndex, department] of body.departments.entries()) {
    const departmentId = department.id || await nextDraftId(client, 'd');
    keptDepartmentIds.push(departmentId);
    if (existingDepartmentIds.has(departmentId)) {
      await client.query(
        'UPDATE departments SET name = $1, sort_order = $4 WHERE campaign_id = $2 AND id = $3',
        [department.name, campaignId, departmentId, departmentIndex],
      );
    } else {
      await client.query(
        'INSERT INTO departments (id, campaign_id, name, sort_order) VALUES ($1, $2, $3, $4)',
        [departmentId, campaignId, department.name, departmentIndex],
      );
    }

    for (const [positionIndex, position] of (department.positions ?? []).entries()) {
      const positionId = position.id || await nextDraftId(client, 'p');
      keptPositionIds.push(positionId);
      if (existingPositionIds.has(positionId)) {
        await client.query(
          `UPDATE positions SET department_id = $1, title = $2, quota = $3,
             description = $4, requirements = $5, sort_order = $8
           WHERE campaign_id = $6 AND id = $7`,
          [
            departmentId,
            position.title ?? '',
            position.quota ?? 1,
            position.description ?? '',
            position.requirements ?? '',
            campaignId,
            positionId,
            positionIndex,
          ],
        );
      } else {
        await client.query(
          `INSERT INTO positions
             (id, campaign_id, department_id, title, quota, description, requirements, sort_order)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            positionId,
            campaignId,
            departmentId,
            position.title ?? '',
            position.quota ?? 1,
            position.description ?? '',
            position.requirements ?? '',
            positionIndex,
          ],
        );
      }
    }
  }

  await client.query(
    'DELETE FROM positions WHERE campaign_id = $1 AND NOT (id = ANY($2::text[]))',
    [campaignId, keptPositionIds],
  );
  await client.query(
    'DELETE FROM departments WHERE campaign_id = $1 AND NOT (id = ANY($2::text[]))',
    [campaignId, keptDepartmentIds],
  );
}

async function findOpenCampaign(pool, excludeId) {
  const result = await pool.query(
    "SELECT id, name FROM campaigns WHERE status = 'open' AND id <> $1 LIMIT 1",
    [excludeId],
  );
  return result.rows[0];
}

function sendAlreadyOpen(res, campaign) {
  return sendError(
    res,
    409,
    'CAMPAIGN_ALREADY_OPEN',
    `${campaign.name} is still open. Close it before publishing another campaign.`,
    {},
    { campaignId: campaign.id },
  );
}

function allowOptionalAuthentication(authenticate) {
  return (req, res, next) => {
    if (req.get('authorization') === undefined) return next();
    return authenticate(req, res, next);
  };
}

export function createCampaignRouter({ pool, jwtSecret }) {
  if (!pool || typeof pool.query !== 'function') {
    throw new Error('A database pool is required.');
  }

  const router = express.Router();
  const authenticate = createAuthenticate({ jwtSecret });

  router.get('/current', async (req, res) => {
    let result = await pool.query(
      "SELECT id FROM campaigns WHERE status = 'open' ORDER BY opened_at DESC LIMIT 1",
    );
    let selected = result.rows[0];
    if (!selected) {
      result = await pool.query(
        "SELECT id FROM campaigns WHERE status = 'closed' ORDER BY opened_at DESC LIMIT 1",
      );
      selected = result.rows[0];
    }
    if (!selected) return sendError(res, 404, 'NOT_FOUND', 'Campaign not found.');

    const data = await fetchCampaign(pool, selected.id);
    if (!data) return sendError(res, 404, 'NOT_FOUND', 'Campaign not found.');
    return res.status(200).json({
      campaign: campaignView(data.campaign, data.departments, data.positions),
    });
  });

  router.get('/', authenticate, requireRole('executive'), async (req, res) => {
    const result = await pool.query(
      `SELECT id, name, status, opens_at, closes_at FROM campaigns
       ORDER BY created_at DESC, id`,
    );
    return res.status(200).json({
      items: result.rows.map((campaign) => ({
        id: campaign.id,
        name: campaign.name,
        status: campaign.status,
        opensAt: toIsoString(campaign.opens_at),
        closesAt: toIsoString(campaign.closes_at),
      })),
    });
  });

  router.get('/:id', allowOptionalAuthentication(authenticate), async (req, res) => {
    const data = await fetchCampaign(pool, req.params.id);
    if (!data || (
      data.campaign.status === 'draft' &&
      req.user?.role !== 'executive'
    )) {
      return sendError(res, 404, 'NOT_FOUND', 'Campaign not found.');
    }
    return res.status(200).json({
      campaign: campaignView(data.campaign, data.departments, data.positions),
    });
  });

  router.post('/', authenticate, requireRole('executive'), async (req, res) => {
    const body = bodyOf(req);
    const fields = validateCampaignShape(body);
    if (Object.keys(fields).length) {
      return sendError(res, 400, 'VALIDATION', invalidFieldsMessage, fields);
    }

    const campaign = await withTransaction(pool, async (client) => {
      const campaignId = await nextDraftId(client, 'c');
      const values = readableFields(body);
      await client.query(
        `INSERT INTO campaigns
           (id, name, club, description, instructions, status, opens_at, closes_at)
         VALUES ($1, $2, $3, $4, $5, 'draft', $6, $7)`,
        [
          campaignId,
          values.name,
          values.club,
          values.description,
          values.instructions,
          values.opens_at,
          values.closes_at,
        ],
      );
      await insertDepartmentGraph(client, campaignId, body.departments ?? []);
      const data = await fetchCampaign(client, campaignId);
      return campaignView(data.campaign, data.departments, data.positions);
    });

    return res.status(201).json({ campaign });
  });

  router.put('/:id', authenticate, requireRole('executive'), async (req, res) => {
    const body = bodyOf(req);
    const outcome = await withTransaction(pool, async (client) => {
      const result = await client.query(
        `SELECT id, name, club, description, instructions, status, opens_at, closes_at
         FROM campaigns WHERE id = $1 FOR UPDATE`,
        [req.params.id],
      );
      const campaign = result.rows[0];
      if (!campaign) {
        return { error: { status: 404, code: 'NOT_FOUND', message: 'Campaign not found.' } };
      }

      const scheduleResult = await client.query(
        `SELECT schedule_status FROM interview_setups
         WHERE campaign_id = $1 AND schedule_status = 'confirmed'`,
        [campaign.id],
      );
      if (scheduleResult.rows.length) {
        return {
          error: {
            status: 409,
            code: 'SCHEDULE_CONFIRMED',
            message: 'The schedule is confirmed: the campaign is read-only.',
          },
        };
      }

      const fields = validateCampaignShape(body, { requireDepartments: true });
      if (Object.keys(fields).length) {
        return { error: { status: 400, code: 'VALIDATION', message: invalidFieldsMessage, fields } };
      }

      const existingData = await fetchCampaign(client, campaign.id);
      if (campaign.status !== 'draft') {
        const publishData = campaignInputForPublish(body);
        Object.assign(
          fields,
          validateForPublish(
            publishData.campaign,
            publishData.departments,
            publishData.positions,
          ),
        );
      }
      if (Object.keys(fields).length) {
        return { error: { status: 400, code: 'VALIDATION', message: invalidFieldsMessage, fields } };
      }

      const idFields = validateSubmittedIds(
        body,
        new Set(existingData.departments.map((department) => department.id)),
        new Set(existingData.positions.map((position) => position.id)),
      );
      if (Object.keys(idFields).length) {
        return { error: { status: 400, code: 'VALIDATION', message: invalidFieldsMessage, fields: idFields } };
      }

      const keptPositionIds = new Set(
        body.departments.flatMap((department) => (
          (department.positions ?? [])
            .map((position) => position.id)
            .filter((id) => typeof id === 'string' && id.length > 0)
        )),
      );
      const removedPositionIds = existingData.positions
        .filter((position) => !keptPositionIds.has(position.id))
        .map((position) => position.id);
      if (removedPositionIds.length) {
        const protectedResult = await client.query(
          `SELECT p.id, p.title,
             EXISTS (SELECT 1 FROM applications a WHERE a.position_id = p.id) AS has_applications,
             EXISTS (
               SELECT 1 FROM interviewer_position_qualifications q
               WHERE q.campaign_id = p.campaign_id AND q.position_id = p.id
             ) AS is_assigned
           FROM positions p
           WHERE p.campaign_id = $1 AND p.id = ANY($2::text[])`,
          [campaign.id, removedPositionIds],
        );
        const protectedPosition = protectedResult.rows.find(
          (position) => position.has_applications || position.is_assigned,
        );
        if (protectedPosition?.has_applications) {
          return {
            error: {
              status: 409,
              code: 'POSITION_IN_USE',
              message: `${protectedPosition.title} already has applications, so it cannot be removed.`,
            },
          };
        }
        if (protectedPosition?.is_assigned) {
          return {
            error: {
              status: 409,
              code: 'POSITION_IN_USE',
              message: `${protectedPosition.title} is assigned to an interviewer in the interview setup, so it cannot be removed.`,
            },
          };
        }
      }

      const values = readableFields(body);
      await client.query(
        `UPDATE campaigns
         SET name = $1, club = $2, description = $3, instructions = $4,
             opens_at = $5, closes_at = $6
         WHERE id = $7`,
        [
          values.name,
          values.club,
          values.description,
          values.instructions,
          values.opens_at,
          values.closes_at,
          campaign.id,
        ],
      );
      await replaceDepartmentGraph(client, campaign.id, body, existingData);
      const updatedData = await fetchCampaign(client, campaign.id);
      return {
        campaign: campaignView(
          updatedData.campaign,
          updatedData.departments,
          updatedData.positions,
        ),
      };
    });

    if (outcome.error) {
      const { status, code, message, fields, details } = outcome.error;
      return sendError(res, status, code, message, fields, details);
    }
    return res.status(200).json({ campaign: outcome.campaign });
  });

  router.post('/:id/close', authenticate, requireRole('executive'), async (req, res) => {
    const outcome = await withTransaction(pool, async (client) => {
      const result = await client.query(
        `SELECT id, name, club, description, instructions, status, opens_at, closes_at
         FROM campaigns WHERE id = $1 FOR UPDATE`,
        [req.params.id],
      );
      const campaign = result.rows[0];
      if (!campaign) {
        return { error: { status: 404, code: 'NOT_FOUND', message: 'Campaign not found.' } };
      }
      if (campaign.status !== 'open') {
        return {
          error: {
            status: 409,
            code: 'CAMPAIGN_NOT_OPEN',
            message: 'Only an open campaign can be closed.',
          },
        };
      }

      await client.query(
        "UPDATE campaigns SET status = 'closed' WHERE id = $1 AND status = 'open'",
        [campaign.id],
      );
      const data = await fetchCampaign(client, campaign.id);
      return {
        campaign: campaignView(data.campaign, data.departments, data.positions),
      };
    });

    if (outcome.error) {
      const { status, code, message, fields, details } = outcome.error;
      return sendError(res, status, code, message, fields, details);
    }
    return res.status(200).json({ campaign: outcome.campaign });
  });

  router.post('/:id/publish', authenticate, requireRole('executive'), async (req, res) => {
    const data = await fetchCampaign(pool, req.params.id);
    const campaign = data?.campaign;
    if (!campaign) return sendError(res, 404, 'NOT_FOUND', 'Campaign not found.');
    if (campaign.status !== 'draft') {
      return sendError(res, 409, 'CAMPAIGN_NOT_DRAFT', 'Only a draft campaign can be published.');
    }

    const { departments, positions } = data;
    const fields = validateForPublish(campaign, departments, positions);
    if (Object.keys(fields).length) {
      return sendError(res, 400, 'VALIDATION', validationMessage, fields);
    }

    const existingCampaign = await findOpenCampaign(pool, campaign.id);
    if (existingCampaign) return sendAlreadyOpen(res, existingCampaign);

    let updateResult;
    try {
      updateResult = await pool.query(
        `UPDATE campaigns SET status = 'open', opened_at = now()
         WHERE id = $1 AND status = 'draft'`,
        [campaign.id],
      );
    } catch (err) {
      if (err.code !== '23505' || err.constraint !== 'campaigns_single_open') throw err;
      const competingCampaign = await findOpenCampaign(pool, campaign.id);
      if (!competingCampaign) throw err;
      return sendAlreadyOpen(res, competingCampaign);
    }

    if (updateResult.rowCount !== 1) {
      return sendError(res, 409, 'CAMPAIGN_NOT_DRAFT', 'Only a draft campaign can be published.');
    }

    return res.status(200).json({
      campaign: campaignView(campaign, departments, positions, 'open'),
    });
  });

  return router;
}
