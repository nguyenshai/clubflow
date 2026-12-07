const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const ALLOWED_DURATIONS = new Set([15, 20, 30]);
const MAX_COMMENTS_LENGTH = 1000;
const CSV_HEADER = 'id,applicationId,applicant,studentId,position,state,start,end,room,interviewer';

export function timeToMinutes(value) {
  const [hours, minutes] = value.slice(0, 5).split(':').map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(value) {
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
}

export function timeOf(value) {
  return typeof value === 'string' ? value.slice(0, 5) : '';
}

export function dateOf(value) {
  if (value == null) return null;
  if (typeof value === 'string') return value.slice(0, 10);
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  return null;
}

export function dayInVietnam(value) {
  if (value == null) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function toVietnamIso(value) {
  if (value == null) return null;
  if (typeof value === 'string' && value.endsWith('+07:00')) return value;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Date(date.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 19).concat('+07:00');
}

export function isValidCalendarDay(value) {
  if (typeof value !== 'string' || !DAY_PATTERN.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function slotsFromParams({ interviewDate, windowStart, windowEnd, slotDuration }) {
  if (!interviewDate || !windowStart || !windowEnd || !ALLOWED_DURATIONS.has(slotDuration)) {
    return [];
  }
  const slots = [];
  const startMin = timeToMinutes(windowStart);
  const endMin = timeToMinutes(windowEnd);
  for (let minute = startMin; minute + slotDuration <= endMin; minute += slotDuration) {
    const slotEnd = minute + slotDuration;
    const startsAt = minutesToTime(minute);
    const endsAt = minutesToTime(slotEnd);
    slots.push({
      id: `s-${startsAt.replace(':', '')}`,
      start: `${interviewDate}T${startsAt}:00+07:00`,
      end: `${interviewDate}T${endsAt}:00+07:00`,
      startsAt,
      endsAt,
    });
  }
  return slots;
}

export function validateScheduleParams(params, closeDay, rawBody = {}) {
  const fields = Object.create(null);
  const allowedKeys = new Set(['interviewDate', 'windowStart', 'windowEnd', 'slotDuration']);
  for (const key of Object.keys(rawBody)) {
    if (!allowedKeys.has(key)) fields[key] = 'Unexpected field.';
  }

  if (!isValidCalendarDay(params.interviewDate)) {
    fields.interviewDate = 'Enter the interview day as YYYY-MM-DD.';
  } else if (closeDay && params.interviewDate <= closeDay) {
    fields.interviewDate = 'The interview day must be after the applications close.';
  }

  const startOk = typeof params.windowStart === 'string' && TIME_PATTERN.test(params.windowStart);
  const endOk = typeof params.windowEnd === 'string' && TIME_PATTERN.test(params.windowEnd);
  if (!startOk) fields.windowStart = 'Enter the start time as HH:mm.';
  if (!endOk) fields.windowEnd = 'Enter the end time as HH:mm.';
  if (startOk && endOk && timeToMinutes(params.windowStart) >= timeToMinutes(params.windowEnd)) {
    fields.windowEnd = 'End time must be after the start time.';
  }

  if (!ALLOWED_DURATIONS.has(params.slotDuration)) {
    fields.slotDuration = 'Choose 15, 20 or 30 minutes.';
  } else if (
    startOk &&
    endOk &&
    !fields.windowEnd &&
    timeToMinutes(params.windowEnd) - timeToMinutes(params.windowStart) < params.slotDuration
  ) {
    fields.windowEnd = 'The time window must fit at least one interview slot.';
  }

  return fields;
}

export function validateAssignmentInput(body, validSlotIds, validRoomIds, validInterviewerIds) {
  const fields = Object.create(null);
  const allowedKeys = new Set(['slotId', 'roomId', 'interviewerId']);
  for (const key of Object.keys(body)) {
    if (!allowedKeys.has(key)) fields[key] = 'Unexpected field.';
  }

  if (typeof body.slotId !== 'string' || !validSlotIds.has(body.slotId)) {
    fields.slotId = 'Choose a slot from the schedule.';
  }
  if (typeof body.roomId !== 'string' || !validRoomIds.has(body.roomId)) {
    fields.roomId = 'Choose a room from the list.';
  }
  if (typeof body.interviewerId !== 'string' || !validInterviewerIds.has(body.interviewerId)) {
    fields.interviewerId = 'Choose an interviewer from the list.';
  }
  return fields;
}

export function validateAssessmentInput(body) {
  const fields = Object.create(null);
  const allowedKeys = new Set(['score', 'recommendation', 'comments']);
  for (const key of Object.keys(body)) {
    if (!allowedKeys.has(key)) fields[key] = 'Unexpected field.';
  }

  if (!Number.isInteger(body.score) || body.score < 1 || body.score > 10) {
    fields.score = 'Score must be a whole number from 1 to 10.';
  }
  if (body.recommendation !== 'pass' && body.recommendation !== 'fail') {
    fields.recommendation = 'Recommendation must be pass or fail.';
  }
  const comments = typeof body.comments === 'string' ? body.comments.trim() : '';
  if (!comments || comments.length > MAX_COMMENTS_LENGTH) {
    fields.comments = 'Comments are required (1-1000 characters).';
  }
  return { fields, comments };
}

export function validateResultDecision(body) {
  const fields = Object.create(null);
  for (const key of Object.keys(body)) {
    if (key !== 'decision') fields[key] = 'Unexpected field.';
  }
  if (body.decision !== 'pass' && body.decision !== 'fail') {
    fields.decision = 'decision must be pass or fail.';
  }
  return fields;
}

export function computeStats(items) {
  const count = (state) => items.filter((item) => item.state === state).length;
  return {
    total: items.length,
    proposed: count('proposed'),
    conflict: count('conflict'),
    unassigned: count('unassigned'),
    confirmed: count('confirmed'),
  };
}

/**
 * Recomputes real [start, end) overlap conflicts across all scheduled rows (R6).
 * Adjacent slots (aEnd === bStart) do NOT conflict. Both overlapping rows are marked 'conflict'.
 */
export function recomputeConflicts(items, isConfirmed = false) {
  const scheduled = items.filter((item) => item.start && item.end);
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
      if (!(aStart < bEnd && bStart < aEnd)) continue;

      if (item.applicant.id === other.applicant.id) {
        type ??= 'applicant_overlap';
        hitIds.push(other.id);
        reasons.push(
          `${item.applicant.name} is double-booked (${item.position.title} in ${item.room.name} and ${other.position.title} in ${other.room.name}).`,
        );
      } else if (item.interviewer?.id && item.interviewer.id === other.interviewer?.id) {
        type ??= 'interviewer_overlap';
        hitIds.push(other.id);
        reasons.push(
          `${item.interviewer.name} is double-booked with ${item.applicant.name} and ${other.applicant.name}.`,
        );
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
  return items;
}

function slotFitsAvailability(slot, availability) {
  const slotStart = timeToMinutes(slot.startsAt);
  const slotEnd = timeToMinutes(slot.endsAt);
  return availability.some((range) => slotStart >= timeToMinutes(range.start) && slotEnd <= timeToMinutes(range.end));
}

/**
 * Generates draft interview rows for shortlisted applications (R5) and computes conflicts (R6).
 * Unschedulable applications stay 'unassigned' with a clear reason and are never rejected.
 */
export function generateDraftAssignments({ shortlistedApps, availabilityByAppId, setupRooms, interviewers, slots }) {
  const usedInterviewerSlot = new Set();
  const usedRoomSlot = new Set();
  const items = [];

  shortlistedApps.forEach((app, index) => {
    const id = `I${String(index + 1).padStart(2, '0')}`;
    const applicant = {
      id: app.applicant_id,
      name: app.full_name,
      studentId: app.student_id,
    };
    const position = {
      id: app.position_id,
      title: app.position_title,
      department: app.department_name,
    };
    const qualified = interviewers.filter((iv) => iv.positionIds.includes(app.position_id));

    if (qualified.length === 0) {
      items.push({
        id,
        applicationId: app.id,
        applicant,
        position,
        state: 'unassigned',
        slotId: null,
        start: null,
        end: null,
        room: null,
        interviewer: null,
        reason: `No qualified interviewer for ${position.title}.`,
        conflict: null,
      });
      return;
    }

    const preferred = availabilityByAppId.get(app.id) ?? new Set();
    const orderedSlots = [
      ...slots.filter((slot) => preferred.has(slot.id)),
      ...slots.filter((slot) => !preferred.has(slot.id)),
    ];

    let picked = null;
    for (const slot of orderedSlots) {
      for (const iv of qualified) {
        if (!slotFitsAvailability(slot, iv.availability)) continue;
        if (usedInterviewerSlot.has(`${iv.userId}:${slot.id}`)) continue;
        const room = setupRooms.find((candidate) => !usedRoomSlot.has(`${candidate.id}:${slot.id}`));
        if (!room) continue;
        picked = {
          slot,
          room,
          interviewer: { id: iv.userId, name: iv.name },
        };
        break;
      }
      if (picked) break;
    }

    if (!picked) {
      items.push({
        id,
        applicationId: app.id,
        applicant,
        position,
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
      position,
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
  return items;
}

function csvCell(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function formatScheduleCsv(items) {
  const rows = items.map((item) =>
    [
      item.id,
      item.applicationId,
      item.applicant.name,
      item.applicant.studentId,
      item.position.title,
      item.state,
      item.start ?? '',
      item.end ?? '',
      item.room?.name ?? '',
      item.interviewer?.name ?? '',
    ]
      .map(csvCell)
      .join(','),
  );
  return `\uFEFF${[CSV_HEADER, ...rows].join('\r\n')}\r\n`;
}
