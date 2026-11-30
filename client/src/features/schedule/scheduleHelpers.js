// Pure helpers for the schedule screens (C8, C9), matching docs/api/05-schedule.md.

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
export const ALLOWED_DURATIONS = [15, 20, 30];

const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

const fold = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

/** Validate schedule generation parameters; returns { field: message } ({} when valid). */
export function validateScheduleParams({ interviewDate, windowStart, windowEnd, slotDuration }, campaignClosesAt = '') {
  const errors = {};
  const closeDay = String(campaignClosesAt ?? '').slice(0, 10);
  if (typeof interviewDate !== 'string' || !DAY.test(interviewDate) || Number.isNaN(Date.parse(interviewDate))) {
    errors.interviewDate = 'Enter the interview day as YYYY-MM-DD.';
  } else if (closeDay && interviewDate <= closeDay) {
    errors.interviewDate = 'The interview day must be after the applications close.';
  }
  const startOk = typeof windowStart === 'string' && HHMM.test(windowStart);
  const endOk = typeof windowEnd === 'string' && HHMM.test(windowEnd);
  if (!startOk) errors.windowStart = 'Enter the start time as HH:mm.';
  if (!endOk) errors.windowEnd = 'Enter the end time as HH:mm.';
  if (startOk && endOk && toMinutes(windowStart) >= toMinutes(windowEnd)) {
    errors.windowEnd = 'End time must be after the start time.';
  }
  if (!ALLOWED_DURATIONS.includes(Number(slotDuration))) {
    errors.slotDuration = 'Choose 15, 20 or 30 minutes.';
  }
  return errors;
}

/** Filter interview rows by state ('all' or specific state) and search text (applicant name, id, position). */
export function filterScheduleRows(items, { state = 'all', q = '' } = {}) {
  const needle = fold(q.trim());
  return (items ?? []).filter((row) => {
    if (state !== 'all' && row.state !== state) return false;
    if (!needle) return true;
    const fields = [row.id, row.applicationId, row.applicant?.name, row.applicant?.studentId, row.position?.title];
    return fields.some((v) => fold(v).includes(needle));
  });
}

/** Recompute summary counts from the visible items array so counts always match the table rows. */
export function summarizeScheduleRows(items) {
  const rows = items ?? [];
  const count = (s) => rows.filter((r) => r.state === s).length;
  return {
    total: rows.length,
    proposed: count('proposed'),
    conflict: count('conflict'),
    unassigned: count('unassigned'),
    confirmed: count('confirmed'),
  };
}

/** Check whether a draft schedule has zero conflict and zero unassigned rows. */
export function isScheduleReadyToConfirm(schedule) {
  if (!schedule || schedule.status !== 'draft') return false;
  const rows = schedule.items ?? [];
  return rows.length > 0 && rows.every((r) => r.state === 'proposed');
}

