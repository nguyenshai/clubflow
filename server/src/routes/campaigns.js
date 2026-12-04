import express from 'express';
import { sendError } from '../errors.js';
import { createAuthenticate, requireRole } from '../middleware/auth.js';

const validationMessage = 'The campaign cannot be published yet.';

function isValidText(value, maxLength) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength;
}

function isValidDate(value) {
  return value instanceof Date
    ? !Number.isNaN(value.getTime())
    : typeof value === 'string' && value.trim() !== '' && !Number.isNaN(Date.parse(value));
}

function toIsoString(value) {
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

export function createCampaignRouter({ pool, jwtSecret }) {
  if (!pool || typeof pool.query !== 'function') {
    throw new Error('A database pool is required.');
  }

  const router = express.Router();
  const authenticate = createAuthenticate({ jwtSecret });

  router.post('/:id/publish', authenticate, requireRole('executive'), async (req, res) => {
    const campaignResult = await pool.query(
      `SELECT id, name, club, description, instructions, status, opens_at, closes_at
       FROM campaigns WHERE id = $1`,
      [req.params.id],
    );
    const campaign = campaignResult.rows[0];
    if (!campaign) return sendError(res, 404, 'NOT_FOUND', 'Campaign not found.');
    if (campaign.status !== 'draft') {
      return sendError(res, 409, 'CAMPAIGN_NOT_DRAFT', 'Only a draft campaign can be published.');
    }

    const [departmentResult, positionResult] = await Promise.all([
      pool.query(
        'SELECT id, campaign_id, name FROM departments WHERE campaign_id = $1 ORDER BY id',
        [campaign.id],
      ),
      pool.query(
        `SELECT id, campaign_id, department_id, title, quota, description, requirements
         FROM positions WHERE campaign_id = $1 ORDER BY department_id, id`,
        [campaign.id],
      ),
    ]);
    const departments = departmentResult.rows.map((department) => ({
      ...department,
      positions: positionResult.rows.filter((position) => position.department_id === department.id),
    }));
    const positions = positionResult.rows;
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
