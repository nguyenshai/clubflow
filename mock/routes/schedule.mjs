// Schedule routes for the ClubFlow mock (C8, C9). Contract: docs/api/05-schedule.md.
// Node built-in modules only. Each route is { method, path, roles, forbiddenMessage?, handler(ctx) }.
import { error, invalid, notFound } from '../lib/errors.mjs';
import { slotsOf, toMinutes } from '../lib/db.mjs';

const EXEC = ['executive'];
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const DURATIONS = [15, 20, 30];
const CSV_HEADER = 'id,applicationId,applicant,studentId,position,state,start,end,room,interviewer';

function nowVietnam() {
  const t = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 19);
  return `${t}+07:00`;
}

function positionOf(db, positionId) {
  const p = db.positions.find((x) => x.id === positionId);
  return p ? { id: p.id, title: p.title, department: p.department } : { id: positionId, title: positionId, department: '' };
}

function computeStats(items) {
  const count = (s) => items.filter((x) => x.state === s).length;
  return {
    total: items.length,
    proposed: count('proposed'),
    conflict: count('conflict'),
    unassigned: count('unassigned'),
    confirmed: count('confirmed'),
  };
}

function scheduleView(ctx) {
  const { db } = ctx;
  const s = db.schedule ?? { status: 'none' };
  const items = s.status === 'none' ? [] : ctx.list(s.items ?? []);
  return {
    campaignId: db.campaign?.id ?? null,
    status: s.status ?? 'none',
    interviewDate: s.interviewDate ?? db.setup?.interviewDate ?? null,
    windowStart: s.windowStart ?? db.setup?.windowStart ?? null,
    windowEnd: s.windowEnd ?? db.setup?.windowEnd ?? null,
    slotDuration: s.slotDuration ?? db.setup?.slotDuration ?? 20,
    savedAt: s.savedAt ?? null,
    confirmedAt: s.confirmedAt ?? null,
    stats: computeStats(items),
    items,
  };
}

/** Recomputes real [start, end) overlap conflicts across all scheduled rows. */
export function recomputeConflicts(items, isConfirmed = false) {
  const scheduled = items.filter((x) => x.start && x.end);
  for (const item of items) {
    if (!item.start || !item.end) {
      item.state = 'unassigned';
      item.conflict = null;
      continue;
    }
    const aStart = Date.parse(item.start);
    const aEnd = Date.parse(item.end);
    const hitIds = [];
    const reasons = [];
    let type = null;

    for (const other of scheduled) {
      if (other.id === item.id) continue;
      const bStart = Date.parse(other.start);
      const bEnd = Date.parse(other.end);
      // Strict inequality: adjacent slots (e.g. 09:00-09:20 and 09:20-09:40) do NOT overlap.
      if (!(aStart < bEnd && bStart < aEnd)) continue;

      if (item.applicant.id === other.applicant.id) {
        type ??= 'applicant_overlap';
        hitIds.push(other.id);
        reasons.push(`${item.applicant.name} is double-booked (${item.position.title} in ${item.room.name} and ${other.position.title} in ${other.room.name}).`);
      } else if (item.interviewer?.id && item.interviewer.id === other.interviewer?.id) {
        type ??= 'interviewer_overlap';
        hitIds.push(other.id);
        reasons.push(`${item.interviewer.name} is double-booked with ${item.applicant.name} and ${other.applicant.name}.`);
      } else if (item.room?.id && item.room.id === other.room?.id) {
        type ??= 'room_overlap';
        hitIds.push(other.id);
        reasons.push(`${item.room.name} is double-booked for ${item.applicant.name} and ${other.applicant.name}.`);
      }
    }

    if (hitIds.length > 0 && !isConfirmed) {
      item.state = 'conflict';
      item.conflict = { type, withInterviewIds: hitIds, message: reasons[0] };
    } else {
      item.state = isConfirmed ? 'confirmed' : 'proposed';
      item.conflict = null;
    }
  }
}

function validateParams(db, body) {
  const f = {};
  const closeDay = (db.campaign?.closesAt ?? '').slice(0, 10);
  if (typeof body.interviewDate !== 'string' || !DAY.test(body.interviewDate) || Number.isNaN(Date.parse(body.interviewDate))) {
    f.interviewDate = 'Enter the interview day as YYYY-MM-DD.';
  } else if (closeDay && body.interviewDate <= closeDay) {
    f.interviewDate = 'The interview day must be after the applications close.';
  }
  const startOk = typeof body.windowStart === 'string' && HHMM.test(body.windowStart);
  const endOk = typeof body.windowEnd === 'string' && HHMM.test(body.windowEnd);
  if (!startOk) f.windowStart = 'Enter the start time as HH:mm.';
  if (!endOk) f.windowEnd = 'Enter the end time as HH:mm.';
  if (startOk && endOk && toMinutes(body.windowStart) >= toMinutes(body.windowEnd)) {
    f.windowEnd = 'End time must be after the start time.';
  }
  if (!DURATIONS.includes(body.slotDuration)) f.slotDuration = 'Choose 15, 20 or 30 minutes.';
  return f;
}

function slotFitsAvailability(slot, availability) {
  const sMin = toMinutes(slot.start.slice(11, 16));
  const eMin = toMinutes(slot.end.slice(11, 16));
  return (availability ?? []).some((a) => sMin >= toMinutes(a.start) && eMin <= toMinutes(a.end));
}

function getSchedule(ctx) {
  return { status: 200, body: { schedule: scheduleView(ctx) } };
}

function generate(ctx) {
  const { db } = ctx;
  if (!db.campaign?.id || !db.setup) return notFound('No active campaign or interview setup.');
  if (db.schedule?.status === 'confirmed') return error(409, 'SCHEDULE_CONFIRMED', 'The schedule is confirmed and read-only.');
  if (db.campaign.status !== 'closed') return error(409, 'CAMPAIGN_NOT_CLOSED', 'Close applications before generating the schedule.');

  const raw = ctx.body && typeof ctx.body === 'object' ? ctx.body : {};
  const params = {
    interviewDate: raw.interviewDate ?? db.setup.interviewDate,
    windowStart: raw.windowStart ?? db.setup.windowStart,
    windowEnd: raw.windowEnd ?? db.setup.windowEnd,
    slotDuration: raw.slotDuration ?? db.setup.slotDuration,
  };
  const fields = validateParams(db, params);
  if (Object.keys(fields).length) return invalid(fields);

  const slots = slotsOf(params);
  const setupRooms = (db.setup.roomIds ?? []).map((id) => db.rooms.find((r) => r.id === id)).filter(Boolean);
  const shortlisted = db.applications
    .filter((a) => a.status === 'shortlisted')
    .sort((a, b) => a.id.localeCompare(b.id));

  const usedInterviewerSlot = new Set();
  const usedRoomSlot = new Set();
  const items = [];

  shortlisted.forEach((app, idx) => {
    const id = `I${String(idx + 1).padStart(2, '0')}`;
    const pos = positionOf(db, app.positionId);
    const applicant = { id: app.applicant.id, name: app.applicant.name, studentId: app.applicant.studentId };
    const qualified = (db.setup.interviewers ?? []).filter((i) => i.positionIds.includes(app.positionId));

    if (qualified.length === 0) {
      items.push({
        id,
        applicationId: app.id,
        applicant,
        position: pos,
        state: 'unassigned',
        slotId: null,
        start: null,
        end: null,
        room: null,
        interviewer: null,
        reason: `No qualified interviewer for ${pos.title}.`,
        conflict: null,
      });
      return;
    }

    // Prefer slots the applicant marked as available, then fall back to any open slot.
    const preferred = new Set(app.availability ?? []);
    const orderedSlots = [...slots.filter((s) => preferred.has(s.id)), ...slots.filter((s) => !preferred.has(s.id))];

    let picked = null;
    for (const slot of orderedSlots) {
      for (const ivSetup of qualified) {
        if (!slotFitsAvailability(slot, ivSetup.availability)) continue;
        if (usedInterviewerSlot.has(`${ivSetup.userId}:${slot.id}`)) continue;
        const room = setupRooms.find((r) => !usedRoomSlot.has(`${r.id}:${slot.id}`));
        if (!room) continue;
        const user = db.users.find((u) => u.id === ivSetup.userId);
        if (!user) continue;
        picked = { slot, room, interviewer: { id: user.id, name: user.name } };
        break;
      }
      if (picked) break;
    }

    if (!picked) {
      items.push({
        id,
        applicationId: app.id,
        applicant,
        position: pos,
        state: 'unassigned',
        slotId: null,
        start: null,
        end: null,
        room: null,
        interviewer: null,
        reason: 'No matching slot available within the time window.',
        conflict: null,
      });
      return;
    }

    usedInterviewerSlot.add(`${picked.interviewer.id}:${picked.slot.id}`);
    usedRoomSlot.add(`${picked.room.id}:${picked.slot.id}`);
    items.push({
      id,
      applicationId: app.id,
      applicant,
      position: pos,
      state: 'proposed',
      slotId: picked.slot.id,
      start: picked.slot.start,
      end: picked.slot.end,
      room: { id: picked.room.id, name: picked.room.name },
      interviewer: picked.interviewer,
      reason: null,
      conflict: null,
    });
  });

  recomputeConflicts(items, false);
  db.schedule = {
    campaignId: db.campaign.id,
    status: 'draft',
    ...params,
    savedAt: null,
    confirmedAt: null,
    items,
  };
  return { status: 200, body: { schedule: scheduleView(ctx) } };
}

function applyAssignment(ctx, requireConflict) {
  const { db } = ctx;
  if (db.schedule?.status === 'confirmed') return error(409, 'SCHEDULE_CONFIRMED', 'The schedule is confirmed and read-only.');
  const items = db.schedule?.items ?? [];
  const item = items.find((x) => x.id === ctx.params.id);
  if (!item) return notFound('Interview not found.');
  if (requireConflict && item.state !== 'conflict') {
    return error(409, 'NOT_A_CONFLICT', 'This interview does not have a conflict to resolve.');
  }

  const body = ctx.body && typeof ctx.body === 'object' ? ctx.body : {};
  const slots = slotsOf(db.schedule);
  const slot = slots.find((s) => s.id === body.slotId);
  const room = db.rooms.find((r) => r.id === body.roomId);
  const interviewer = db.users.find((u) => u.role === 'interviewer' && u.id === body.interviewerId);

  const fields = {};
  if (!slot) fields.slotId = 'Choose a slot from the schedule.';
  if (!room) fields.roomId = 'Choose a room from the list.';
  if (!interviewer) fields.interviewerId = 'Choose an interviewer from the list.';
  if (Object.keys(fields).length) return invalid(fields);

  item.slotId = slot.id;
  item.start = slot.start;
  item.end = slot.end;
  item.room = { id: room.id, name: room.name };
  item.interviewer = { id: interviewer.id, name: interviewer.name };
  item.reason = null;
  item.state = 'proposed';

  recomputeConflicts(items, false);
  return { status: 200, body: { interview: item } };
}

function saveSchedule(ctx) {
  const { db } = ctx;
  if (db.schedule?.status === 'confirmed') return error(409, 'SCHEDULE_CONFIRMED', 'The schedule is confirmed and read-only.');
  if (!db.schedule || db.schedule.status === 'none') return error(409, 'NO_SCHEDULE', 'Generate a schedule draft first.');
  db.schedule.savedAt = nowVietnam();
  return { status: 200, body: { schedule: scheduleView(ctx) } };
}

const csvCell = (v) => (/[",\r\n]/.test(String(v ?? '')) ? `"${String(v ?? '').replace(/"/g, '""')}"` : String(v ?? ''));

function exportCsv(ctx) {
  const items = ctx.list(ctx.db.schedule?.items ?? []);
  const rows = items.map((x) =>
    [x.id, x.applicationId, x.applicant.name, x.applicant.studentId, x.position.title, x.state, x.start ?? '', x.end ?? '', x.room?.name ?? '', x.interviewer?.name ?? '']
      .map(csvCell)
      .join(','),
  );
  const csv = `\uFEFF${[CSV_HEADER, ...rows].join('\r\n')}\r\n`;
  return {
    status: 200,
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="schedule.csv"' },
    body: Buffer.from(csv, 'utf8'),
  };
}

function confirmSchedule(ctx) {
  const { db } = ctx;
  if (db.schedule?.status === 'confirmed') return error(409, 'SCHEDULE_CONFIRMED', 'The schedule is already confirmed.');
  if (db.campaign?.status !== 'closed') return error(409, 'CAMPAIGN_NOT_CLOSED', 'Close applications before confirming the schedule.');
  if (!db.schedule || db.schedule.status === 'none') return error(409, 'NO_SCHEDULE', 'Generate a schedule draft first.');

  const items = db.schedule.items ?? [];
  recomputeConflicts(items, false);

  const unassigned = items.filter((x) => x.state === 'unassigned').map((x) => x.applicationId);
  const conflict = items.filter((x) => x.state === 'conflict').map((x) => x.applicationId);
  const unreviewed = db.applications.filter((a) => a.status === 'submitted').map((a) => a.id);

  if (unassigned.length || conflict.length || unreviewed.length) {
    return error(
      409,
      'SCHEDULE_INCOMPLETE',
      'Cannot confirm schedule until all conflicts, unassigned rows and unreviewed applications are resolved.',
      {},
      { unassigned, conflict, unreviewed },
    );
  }

  db.schedule.status = 'confirmed';
  db.schedule.confirmedAt = nowVietnam();
  recomputeConflicts(items, true);

  db.notifications ??= [];
  for (const item of items) {
    const app = db.applications.find((a) => a.id === item.applicationId);
    if (app) {
      app.interview = {
        id: item.id,
        start: item.start,
        end: item.end,
        room: item.room,
        interviewer: item.interviewer,
      };
    }
    db.notifications.push({
      id: `N${String(db.notifications.length + 1).padStart(2, '0')}`,
      userId: item.applicant.id,
      type: 'schedule_confirmed',
      applicationId: item.applicationId,
      title: `Interview scheduled for ${item.position.title}`,
      message: `Your interview for ${item.position.title} is on ${db.schedule.interviewDate} (${item.start.slice(11, 16)}–${item.end.slice(11, 16)}) in ${item.room.name} with ${item.interviewer.name}.`,
      createdAt: db.schedule.confirmedAt,
    });
  }

  return { status: 200, body: { schedule: scheduleView(ctx) } };
}

function myInterviews(ctx) {
  const { db, user } = ctx;
  if (db.schedule?.status !== 'confirmed') return { status: 200, body: { items: [] } };
  const all = ctx.list(db.schedule.items ?? []);
  const mine = all
    .filter((iv) => (user.role === 'interviewer' ? iv.interviewer?.id === user.id : iv.applicant?.id === user.id))
    .sort((a, b) => (a.start ?? '').localeCompare(b.start ?? '') || a.id.localeCompare(b.id));
  return { status: 200, body: { items: mine } };
}

// Static paths first: /api/schedule/export before parameterized routes.
export const routes = [
  { method: 'GET', path: '/api/schedule', roles: EXEC, forbiddenMessage: 'Only the Executive can view the schedule.', handler: getSchedule },
  { method: 'POST', path: '/api/schedule/generate', roles: EXEC, handler: generate },
  { method: 'POST', path: '/api/schedule/save', roles: EXEC, handler: saveSchedule },
  { method: 'GET', path: '/api/schedule/export', roles: EXEC, handler: exportCsv },
  { method: 'POST', path: '/api/schedule/confirm', roles: EXEC, handler: confirmSchedule },
  { method: 'PUT', path: '/api/interviews/:id', roles: EXEC, handler: (ctx) => applyAssignment(ctx, false) },
  { method: 'POST', path: '/api/interviews/:id/resolve', roles: EXEC, handler: (ctx) => applyAssignment(ctx, true) },
  {
    method: 'GET',
    path: '/api/interviews',
    roles: ['interviewer', 'applicant'],
    forbiddenMessage: 'Only interviewers and applicants can read their interviews.',
    handler: myInterviews,
  },
];

