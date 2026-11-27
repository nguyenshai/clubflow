// Interview setup (docs/api/03-interview-setup.md): rooms, interviewers, one setup for the active campaign, the slots.
import { error, invalid, notFound } from '../lib/errors.mjs';
import { slotsOf, toMinutes } from '../lib/db.mjs';

const EXEC = ['executive'];
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const DURATIONS = [15, 20, 30];

const interviewers = (db) => db.users.filter((u) => u.role === 'interviewer');

/** The setup as people see it: interviewer names filled in, lists empty in `empty` mode. */
function view(ctx, setup) {
  return {
    ...setup,
    roomIds: ctx.list(setup.roomIds),
    interviewers: ctx.list(
      setup.interviewers.map((i) => ({
        userId: i.userId,
        name: ctx.db.users.find((u) => u.id === i.userId)?.name ?? '',
        positionIds: i.positionIds,
        availability: i.availability,
      })),
    ),
  };
}

function validate(db, body) {
  const f = {};
  const closeDay = (db.campaign.closesAt ?? '').slice(0, 10);
  if (typeof body.interviewDate !== 'string' || !DAY.test(body.interviewDate) || Number.isNaN(Date.parse(body.interviewDate))) {
    f.interviewDate = 'Enter the interview day as YYYY-MM-DD.';
  } else if (closeDay && body.interviewDate <= closeDay) {
    f.interviewDate = 'The interview day must be after the applications close.';
  }
  const startOk = typeof body.windowStart === 'string' && HHMM.test(body.windowStart);
  const endOk = typeof body.windowEnd === 'string' && HHMM.test(body.windowEnd);
  if (!startOk) f.windowStart = 'Enter the start time as HH:mm.';
  if (!endOk) f.windowEnd = 'Enter the end time as HH:mm.';
  if (startOk && endOk && toMinutes(body.windowStart) >= toMinutes(body.windowEnd)) f.windowEnd = 'End time must be after the start time.';
  if (!DURATIONS.includes(body.slotDuration)) f.slotDuration = 'Choose 15, 20 or 30 minutes.';
  const roomIds = body.roomIds;
  if (!Array.isArray(roomIds) || roomIds.length === 0) f.roomIds = 'Select at least one room.';
  else if (!roomIds.every((id) => db.rooms.some((r) => r.id === id))) f.roomIds = 'Choose rooms from the list.';
  if (!Array.isArray(body.interviewers)) f.interviewers = 'Interviewers must be a list.';
  else {
    body.interviewers.forEach((i, n) => {
      const at = `interviewers.${n}`;
      if (!interviewers(db).some((u) => u.id === i?.userId)) f[`${at}.userId`] = 'Choose an interviewer from the list.';
      if (!Array.isArray(i?.positionIds) || i.positionIds.length === 0) f[`${at}.positionIds`] = 'Choose at least one position.';
      else if (!i.positionIds.every((id) => db.positions.some((p) => p.id === id))) f[`${at}.positionIds`] = 'Choose positions of the campaign.';
      if (!Array.isArray(i?.availability)) f[`${at}.availability`] = 'Availability must be a list.';
      else {
        i.availability.forEach((a, m) => {
          const aOk = typeof a?.start === 'string' && HHMM.test(a.start);
          const bOk = typeof a?.end === 'string' && HHMM.test(a.end);
          if (!aOk) f[`${at}.availability.${m}.start`] = 'Enter the start time as HH:mm.';
          if (!bOk) f[`${at}.availability.${m}.end`] = 'Enter the end time as HH:mm.';
          if (aOk && bOk) {
            if (toMinutes(a.start) >= toMinutes(a.end)) f[`${at}.availability.${m}.end`] = 'End time must be after the start time.';
            else if (startOk && endOk && (toMinutes(a.start) < toMinutes(body.windowStart) || toMinutes(a.end) > toMinutes(body.windowEnd))) {
              f[`${at}.availability.${m}.start`] = 'Availability must be inside the time window.';
            }
          }
        });
      }
    });
  }
  return f;
}

function getSetup(ctx) {
  if (!ctx.db.campaign.id || !ctx.db.activeSetup) return notFound('No interview setup yet.');
  return { status: 200, body: { setup: view(ctx, ctx.db.activeSetup) } };
}

function putSetup(ctx) {
  const { db } = ctx;
  if (!db.campaign.id) return notFound('No active campaign.');
  if (db.schedule?.status === 'confirmed') return error(409, 'SCHEDULE_CONFIRMED', 'The schedule is confirmed: the interview setup is read-only.');
  const body = ctx.body && typeof ctx.body === 'object' ? ctx.body : {};
  const fields = validate(db, body);
  if (Object.keys(fields).length) return invalid(fields, 'The interview setup has fields to fix.');
  // Slot ids come from the window and the duration: a change may not drop a slot that an application chose.
  const kept = new Set(slotsOf(body).map((s) => s.id));
  const lost = [...new Set(db.applications.filter((a) => a.campaignId === db.campaign.id).flatMap((a) => a.availability ?? []))]
    .filter((id) => !kept.has(id))
    .sort();
  if (lost.length) {
    return error(409, 'SLOTS_IN_USE', 'Applicants already chose interview times that this change would remove. Keep the window and slot duration that include them.', {}, { slotIds: lost });
  }
  db.setup = {
    campaignId: db.campaign.id,
    interviewDate: body.interviewDate,
    windowStart: body.windowStart,
    windowEnd: body.windowEnd,
    slotDuration: body.slotDuration,
    roomIds: [...body.roomIds],
    interviewers: body.interviewers.map((i) => ({ userId: i.userId, positionIds: [...i.positionIds], availability: i.availability.map((a) => ({ start: a.start, end: a.end })) })),
  };
  return { status: 200, body: { setup: view(ctx, db.setup) } };
}

export const routes = [
  { method: 'GET', path: '/api/rooms', roles: EXEC, handler: (ctx) => ({ status: 200, body: { items: ctx.list(ctx.db.rooms) } }) },
  {
    method: 'GET',
    path: '/api/interviewers',
    roles: EXEC,
    handler: (ctx) => ({ status: 200, body: { items: ctx.list(interviewers(ctx.db).map((u) => ({ id: u.id, name: u.name }))) } }),
  },
  { method: 'GET', path: '/api/interview-setup', roles: EXEC, forbiddenMessage: 'Only the Executive can read the interview setup.', handler: getSetup },
  { method: 'PUT', path: '/api/interview-setup', roles: EXEC, handler: putSetup },
  {
    method: 'GET',
    path: '/api/interview-setup/slots',
    roles: ['applicant', 'executive'],
    forbiddenMessage: 'Only applicants and the Executive can read the slots.',
    handler: (ctx) => ({ status: 200, body: { items: ctx.list(ctx.db.slots) } }),
  },
];
