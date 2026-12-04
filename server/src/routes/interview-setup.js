import express from 'express';
import { withTransaction } from '../db/transaction.js';
import { sendError } from '../errors.js';
import { createAuthenticate, requireRole } from '../middleware/auth.js';
import { bodyOf } from '../validate.js';

const validationMessage = 'The interview setup has fields to fix.';
const dayPattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
const slotDurations = new Set([15, 20, 30]);

function isValidDay(value) {
  if (typeof value !== 'string' || !dayPattern.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function timeToMinutes(value) {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(value) {
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
}

function timeOf(value) {
  return typeof value === 'string' ? value.slice(0, 5) : '';
}

function dayInVietnam(value) {
  if (value == null) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function slotsFromSetup(setup) {
  const slots = [];
  const start = timeToMinutes(setup.windowStart);
  const end = timeToMinutes(setup.windowEnd);
  for (
    let minute = start;
    minute + setup.slotDuration <= end;
    minute += setup.slotDuration
  ) {
    const slotEnd = minute + setup.slotDuration;
    slots.push({
      id: `s-${minutesToTime(minute).replace(':', '')}`,
      start: `${setup.interviewDate}T${minutesToTime(minute)}:00+07:00`,
      end: `${setup.interviewDate}T${minutesToTime(slotEnd)}:00+07:00`,
      startsAt: minutesToTime(minute),
      endsAt: minutesToTime(slotEnd),
    });
  }
  return slots;
}

export async function findCurrentCampaign(pool, forUpdate = false) {
  let result = await pool.query(
    `SELECT id, closes_at FROM campaigns
     WHERE status = 'open' ORDER BY opened_at DESC LIMIT 1${forUpdate ? ' FOR UPDATE' : ''}`,
  );
  let campaign = result.rows[0];
  if (!campaign) {
    result = await pool.query(
      `SELECT id, closes_at FROM campaigns
       WHERE status = 'closed' ORDER BY opened_at DESC LIMIT 1${forUpdate ? ' FOR UPDATE' : ''}`,
    );
    campaign = result.rows[0];
  }
  return campaign ?? null;
}

async function readSetup(pool, campaignId) {
  const setupResult = await pool.query(
    `SELECT campaign_id, interview_date, window_start, window_end,
            slot_duration_minutes, schedule_status
     FROM interview_setups WHERE campaign_id = $1`,
    [campaignId],
  );
  const setup = setupResult.rows[0];
  if (!setup) return null;

  const [roomResult, qualificationResult, availabilityResult] = await Promise.all([
    pool.query(
      'SELECT room_id FROM interview_setup_rooms WHERE campaign_id = $1 ORDER BY room_id',
      [campaignId],
    ),
    pool.query(
      `SELECT q.interviewer_id AS user_id, u.name, q.position_id
       FROM interviewer_position_qualifications q
       JOIN users u ON u.id = q.interviewer_id
       WHERE q.campaign_id = $1
       ORDER BY q.interviewer_id, q.position_id`,
      [campaignId],
    ),
    pool.query(
      `SELECT interviewer_id AS user_id, starts_at, ends_at
       FROM interviewer_availability
       WHERE campaign_id = $1
       ORDER BY interviewer_id, starts_at, ends_at`,
      [campaignId],
    ),
  ]);
  const interviewerMap = new Map();
  for (const row of qualificationResult.rows) {
    let interviewer = interviewerMap.get(row.user_id);
    if (!interviewer) {
      interviewer = {
        userId: row.user_id,
        name: row.name,
        positionIds: [],
        availability: [],
      };
      interviewerMap.set(row.user_id, interviewer);
    }
    interviewer.positionIds.push(row.position_id);
  }
  for (const row of availabilityResult.rows) {
    const interviewer = interviewerMap.get(row.user_id);
    if (interviewer) {
      interviewer.availability.push({
        start: timeOf(row.starts_at),
        end: timeOf(row.ends_at),
      });
    }
  }

  return {
    campaignId: setup.campaign_id,
    interviewDate: typeof setup.interview_date === 'string'
      ? setup.interview_date.slice(0, 10)
      : setup.interview_date?.toISOString().slice(0, 10),
    windowStart: timeOf(setup.window_start),
    windowEnd: timeOf(setup.window_end),
    slotDuration: setup.slot_duration_minutes,
    roomIds: roomResult.rows.map((row) => row.room_id),
    interviewers: [...interviewerMap.values()],
  };
}

function validateSetup(body, closeDay, roomIds, interviewerIds, positionIds) {
  const fields = Object.create(null);
  if (!isValidDay(body.interviewDate)) {
    fields.interviewDate = 'Enter the interview day as YYYY-MM-DD.';
  } else if (closeDay && body.interviewDate <= closeDay) {
    fields.interviewDate = 'The interview day must be after the applications close.';
  }

  const startValid = typeof body.windowStart === 'string' && timePattern.test(body.windowStart);
  const endValid = typeof body.windowEnd === 'string' && timePattern.test(body.windowEnd);
  if (!startValid) fields.windowStart = 'Enter the start time as HH:mm.';
  if (!endValid) fields.windowEnd = 'Enter the end time as HH:mm.';
  if (
    startValid &&
    endValid &&
    timeToMinutes(body.windowStart) >= timeToMinutes(body.windowEnd)
  ) {
    fields.windowEnd = 'End time must be after the start time.';
  }
  if (!slotDurations.has(body.slotDuration)) {
    fields.slotDuration = 'Choose 15, 20 or 30 minutes.';
  }

  if (!Array.isArray(body.roomIds) || body.roomIds.length === 0) {
    fields.roomIds = 'Select at least one room.';
  } else if (!body.roomIds.every((id) => typeof id === 'string' && roomIds.has(id))) {
    fields.roomIds = 'Choose rooms from the list.';
  }

  if (!Array.isArray(body.interviewers)) {
    fields.interviewers = 'Interviewers must be a list.';
  } else {
    body.interviewers.forEach((interviewer, interviewerIndex) => {
      const path = `interviewers.${interviewerIndex}`;
      if (!interviewer || typeof interviewer !== 'object' || Array.isArray(interviewer)) {
        fields[`${path}.userId`] = 'Choose an interviewer from the list.';
        return;
      }
      if (!interviewerIds.has(interviewer.userId)) {
        fields[`${path}.userId`] = 'Choose an interviewer from the list.';
      }
      if (!Array.isArray(interviewer.positionIds) || interviewer.positionIds.length === 0) {
        fields[`${path}.positionIds`] = 'Choose at least one position.';
      } else if (!interviewer.positionIds.every((id) => positionIds.has(id))) {
        fields[`${path}.positionIds`] = 'Choose positions of the campaign.';
      }
      if (!Array.isArray(interviewer.availability)) {
        fields[`${path}.availability`] = 'Availability must be a list.';
        return;
      }
      interviewer.availability.forEach((range, rangeIndex) => {
        const rangePath = `${path}.availability.${rangeIndex}`;
        const rangeStartValid = typeof range?.start === 'string' && timePattern.test(range.start);
        const rangeEndValid = typeof range?.end === 'string' && timePattern.test(range.end);
        if (!rangeStartValid) fields[`${rangePath}.start`] = 'Enter the start time as HH:mm.';
        if (!rangeEndValid) fields[`${rangePath}.end`] = 'Enter the end time as HH:mm.';
        if (!rangeStartValid || !rangeEndValid) return;

        const rangeStart = timeToMinutes(range.start);
        const rangeEnd = timeToMinutes(range.end);
        if (rangeStart >= rangeEnd) {
          fields[`${rangePath}.end`] = 'End time must be after the start time.';
        } else if (
          startValid &&
          endValid &&
          (rangeStart < timeToMinutes(body.windowStart) ||
            rangeEnd > timeToMinutes(body.windowEnd))
        ) {
          fields[`${rangePath}.start`] = 'Availability must be inside the time window.';
        }
      });
    });
  }
  return fields;
}

async function saveSetup(client, campaign, body) {
  await client.query(
    `INSERT INTO interview_setups
      (campaign_id, interview_date, window_start, window_end, slot_duration_minutes)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (campaign_id) DO UPDATE SET
       interview_date = EXCLUDED.interview_date,
       window_start = EXCLUDED.window_start,
       window_end = EXCLUDED.window_end,
       slot_duration_minutes = EXCLUDED.slot_duration_minutes`,
    [
      campaign.id,
      body.interviewDate,
      body.windowStart,
      body.windowEnd,
      body.slotDuration,
    ],
  );

  await client.query(
    'DELETE FROM interview_setup_rooms WHERE campaign_id = $1',
    [campaign.id],
  );
  for (const roomId of new Set(body.roomIds)) {
    await client.query(
      'INSERT INTO interview_setup_rooms (campaign_id, room_id) VALUES ($1, $2)',
      [campaign.id, roomId],
    );
  }

  const slots = slotsFromSetup(body);
  for (const slot of slots) {
    await client.query(
      `INSERT INTO interview_slots (campaign_id, id, starts_at, ends_at)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (campaign_id, id) DO UPDATE SET
         starts_at = EXCLUDED.starts_at,
         ends_at = EXCLUDED.ends_at`,
      [campaign.id, slot.id, slot.startsAt, slot.endsAt],
    );
  }
  await client.query(
    'DELETE FROM interview_slots WHERE campaign_id = $1 AND NOT (id = ANY($2::text[]))',
    [campaign.id, slots.map((slot) => slot.id)],
  );

  await client.query(
    'DELETE FROM interviewer_position_qualifications WHERE campaign_id = $1',
    [campaign.id],
  );
  await client.query(
    'DELETE FROM interviewer_availability WHERE campaign_id = $1',
    [campaign.id],
  );
  for (const interviewer of body.interviewers) {
    for (const positionId of new Set(interviewer.positionIds)) {
      await client.query(
        `INSERT INTO interviewer_position_qualifications
           (campaign_id, interviewer_id, position_id)
         VALUES ($1, $2, $3)
         ON CONFLICT DO NOTHING`,
        [campaign.id, interviewer.userId, positionId],
      );
    }
    for (const range of interviewer.availability) {
      await client.query(
        `INSERT INTO interviewer_availability
           (campaign_id, interviewer_id, starts_at, ends_at)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT DO NOTHING`,
        [campaign.id, interviewer.userId, range.start, range.end],
      );
    }
  }
}

export function createInterviewSetupRouter({ pool, jwtSecret }) {
  if (!pool || typeof pool.query !== 'function') {
    throw new Error('A database pool is required.');
  }

  const router = express.Router();
  const authenticate = createAuthenticate({ jwtSecret });

  router.get('/rooms', authenticate, requireRole('executive'), async (req, res) => {
    const result = await pool.query('SELECT id, name FROM rooms ORDER BY id');
    return res.status(200).json({ items: result.rows });
  });

  router.get('/interviewers', authenticate, requireRole('executive'), async (req, res) => {
    const result = await pool.query(
      `SELECT id, name FROM users
       WHERE role = 'interviewer' ORDER BY id`,
    );
    return res.status(200).json({ items: result.rows });
  });

  router.get('/interview-setup', authenticate, requireRole('executive'), async (req, res) => {
    const campaign = await findCurrentCampaign(pool);
    if (!campaign) return sendError(res, 404, 'NOT_FOUND', 'No active campaign.');
    const setup = await readSetup(pool, campaign.id);
    if (!setup) return sendError(res, 404, 'NOT_FOUND', 'No interview setup yet.');
    return res.status(200).json({ setup });
  });

  router.put('/interview-setup', authenticate, requireRole('executive'), async (req, res) => {
    const body = bodyOf(req);
    const outcome = await withTransaction(pool, async (client) => {
      const campaign = await findCurrentCampaign(client, true);
      if (!campaign) {
        return { error: { status: 404, code: 'NOT_FOUND', message: 'No active campaign.' } };
      }

      const confirmedResult = await client.query(
        `SELECT schedule_status FROM interview_setups
         WHERE campaign_id = $1 AND schedule_status = 'confirmed'`,
        [campaign.id],
      );
      if (confirmedResult.rows.length) {
        return {
          error: {
            status: 409,
            code: 'SCHEDULE_CONFIRMED',
            message: 'The schedule is confirmed: the interview setup is read-only.',
          },
        };
      }

      const [roomResult, interviewerResult, positionResult] = await Promise.all([
        client.query('SELECT id FROM rooms'),
        client.query("SELECT id FROM users WHERE role = 'interviewer'"),
        client.query('SELECT id FROM positions WHERE campaign_id = $1', [campaign.id]),
      ]);
      const fields = validateSetup(
        body,
        dayInVietnam(campaign.closes_at),
        new Set(roomResult.rows.map((room) => room.id)),
        new Set(interviewerResult.rows.map((interviewer) => interviewer.id)),
        new Set(positionResult.rows.map((position) => position.id)),
      );
      if (Object.keys(fields).length) {
        return {
          error: {
            status: 400,
            code: 'VALIDATION',
            message: validationMessage,
            fields,
          },
        };
      }

      const usedSlotsResult = await client.query(
        `SELECT DISTINCT slot_id FROM application_availability
         WHERE campaign_id = $1`,
        [campaign.id],
      );
      const proposedSlots = new Set(slotsFromSetup(body).map((slot) => slot.id));
      const lostSlotIds = [...new Set(usedSlotsResult.rows
        .map((row) => row.slot_id)
        .filter((slotId) => !proposedSlots.has(slotId)))]
        .sort();
      if (lostSlotIds.length) {
        return {
          error: {
            status: 409,
            code: 'SLOTS_IN_USE',
            message: 'Applicants already chose interview times that this change would remove. Keep the window and slot duration that include them.',
            details: { slotIds: lostSlotIds },
          },
        };
      }

      await saveSetup(client, campaign, body);
      const setup = await readSetup(client, campaign.id);
      return { setup };
    });

    if (outcome.error) {
      const { status, code, message, fields, details } = outcome.error;
      return sendError(res, status, code, message, fields, details);
    }
    return res.status(200).json({ setup: outcome.setup });
  });

  router.get(
    '/interview-setup/slots',
    authenticate,
    requireRole(['applicant', 'executive']),
    async (req, res) => {
      const campaign = await findCurrentCampaign(pool);
      if (!campaign) return res.status(200).json({ items: [] });
      const setup = await readSetup(pool, campaign.id);
      if (!setup) return res.status(200).json({ items: [] });

      const result = await pool.query(
        `SELECT id, starts_at, ends_at FROM interview_slots
         WHERE campaign_id = $1 ORDER BY starts_at`,
        [campaign.id],
      );
      const items = result.rows.map((slot) => ({
        id: slot.id,
        start: `${setup.interviewDate}T${timeOf(slot.starts_at)}:00+07:00`,
        end: `${setup.interviewDate}T${timeOf(slot.ends_at)}:00+07:00`,
      }));
      return res.status(200).json({ items });
    },
  );

  return router;
}
