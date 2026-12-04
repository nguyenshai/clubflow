// Pure helpers of the interview setup form (C4): the form's values, the API body and the checks of the contract.
let counter = 0;
const key = () => `range-${++counter}`;

export const DURATIONS = [15, 20, 30];
export const emptyRange = () => ({ key: key(), start: '', end: '' });

const toMin = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
const toHHmm = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

/** values = { interviewDate, windowStart, windowEnd, slotDuration, roomIds, interviewers: { [userId]: { positionIds, availability } } } */
export function fromSetup(setup, interviewers) {
  const saved = Object.fromEntries((setup?.interviewers ?? []).map((i) => [i.userId, i]));
  return {
    interviewDate: setup?.interviewDate ?? '',
    windowStart: setup?.windowStart ?? '09:00',
    windowEnd: setup?.windowEnd ?? '12:00',
    slotDuration: String(setup?.slotDuration ?? 20),
    roomIds: setup?.roomIds ?? [],
    interviewers: Object.fromEntries(
      interviewers.map((p) => [
        p.id,
        {
          positionIds: saved[p.id]?.positionIds ?? [],
          availability: (saved[p.id]?.availability ?? []).map((a) => ({ key: key(), start: a.start, end: a.end })),
        },
      ]),
    ),
  };
}

/** An interviewer is part of the setup once at least one position is ticked. */
export const includedIds = (values, interviewers) =>
  interviewers.map((p) => p.id).filter((id) => values.interviewers[id].positionIds.length > 0);

export function toBody(values, ids) {
  return {
    interviewDate: values.interviewDate,
    windowStart: values.windowStart,
    windowEnd: values.windowEnd,
    slotDuration: Number(values.slotDuration),
    roomIds: values.roomIds,
    interviewers: ids.map((id) => ({
      userId: id,
      positionIds: values.interviewers[id].positionIds,
      availability: values.interviewers[id].availability.map(({ start, end }) => ({ start, end })),
    })),
  };
}

/** The API names an interviewer by its index in the body; the form names it by user id: `iv.<userId>.<rest>`. */
export function mapApiFields(fields, ids) {
  const out = {};
  for (const [path, message] of Object.entries(fields)) {
    const m = /^interviewers\.(\d+)\.(.+)$/.exec(path);
    out[m && ids[Number(m[1])] ? `iv.${ids[Number(m[1])]}.${m[2]}` : path] = message;
  }
  return out;
}

/** How many slots the window gives: { count, first, last } (empty when the window is not usable yet). */
export function slotSummary(values) {
  const d = Number(values.slotDuration);
  if (!values.windowStart || !values.windowEnd || !DURATIONS.includes(d)) return { count: 0 };
  const start = toMin(values.windowStart);
  const end = toMin(values.windowEnd);
  if (start >= end) return { count: 0 };
  const count = Math.floor((end - start) / d);
  return { count, first: toHHmm(start), last: toHHmm(start + count * d) };
}

/** `closeDay` is the day (YYYY-MM-DD) the applications close: the interview day must come after it. */
export function validate(values, interviewers, closeDay) {
  const e = {};
  if (!values.interviewDate) e.interviewDate = 'Enter the interview day.';
  else if (closeDay && values.interviewDate <= closeDay)
    e.interviewDate = 'The interview day must be after the applications close.';
  if (!values.windowStart) e.windowStart = 'Enter the start time.';
  if (!values.windowEnd) e.windowEnd = 'Enter the end time.';
  if (values.windowStart && values.windowEnd && toMin(values.windowStart) >= toMin(values.windowEnd))
    e.windowEnd = 'End time must be after the start time.';
  if (!DURATIONS.includes(Number(values.slotDuration))) e.slotDuration = 'Choose 15, 20 or 30 minutes.';
  if (values.roomIds.length === 0) e.roomIds = 'Select at least one room.';
  const windowOk = values.windowStart && values.windowEnd && toMin(values.windowStart) < toMin(values.windowEnd);
  for (const p of interviewers) {
    const v = values.interviewers[p.id];
    if (v.positionIds.length === 0 && v.availability.length > 0)
      e[`iv.${p.id}.positionIds`] = 'Choose at least one position.';
    v.availability.forEach((a, m) => {
      const at = `iv.${p.id}.availability.${m}`;
      if (!a.start) e[`${at}.start`] = 'Enter the start time.';
      if (!a.end) e[`${at}.end`] = 'Enter the end time.';
      if (a.start && a.end) {
        if (toMin(a.start) >= toMin(a.end)) e[`${at}.end`] = 'End time must be after the start time.';
        else if (windowOk && (toMin(a.start) < toMin(values.windowStart) || toMin(a.end) > toMin(values.windowEnd))) {
          e[`${at}.start`] = 'Availability must be inside the time window.';
        }
      }
    });
  }
  return e;
}
