// Pure helpers for the C5 Apply screen (docs/design/flows/c5-apply.md). No React here, so node:test covers them.
import { formatDay, formatTimeRange } from '../../lib/format.js';

/** Inputs of the form, in screen order. `positionId` comes from the URL, so its errors go only to the summary. */
export const FORM_FIELDS = ['fullName', 'studentId', 'email', 'phone', 'faculty', 'studyYear', 'statement', 'availability', 'cv'];

const TEXT_FIELDS = ['positionId', 'fullName', 'studentId', 'email', 'phone', 'faculty', 'studyYear', 'statement'];

export const NOTICE = {
  submitted: 'Application submitted. You can follow it here.',
  duplicate: 'You already applied for this position.',
};

/** The position with its department's name, or null when the campaign does not have it. */
export function findPosition(campaign, positionId) {
  for (const d of campaign?.departments ?? []) {
    const p = d.positions?.find((x) => x.id === positionId);
    if (p) return { id: p.id, title: p.title, department: d.name, description: p.description, requirements: p.requirements };
  }
  return null;
}

/** "09:00–09:20". All slots share the interview day, shown once by slotDay. */
export const slotLabel = (slot) => formatTimeRange(slot.start, slot.end);

/** "16/12/2026", or null when there are no slots. */
export const slotDay = (slots) => (slots?.length ? formatDay(slots[0].start) : null);

/** Id of my application for this position, or null. */
export function existingApplicationId(items, positionId) {
  return items?.find((a) => a.position?.id === positionId)?.id ?? null;
}

/** multipart body of POST /api/applications: text trimmed, availability once per slot, the CV with its name. */
export function toApplicationFormData(values) {
  const fd = new FormData();
  for (const k of TEXT_FIELDS) fd.append(k, String(values[k] ?? '').trim());
  for (const id of values.availability ?? []) fd.append('availability', id);
  if (values.cv) fd.append('cv', values.cv, values.cv.name);
  return fd;
}

/** What the screen does with an ApiError from POST /api/applications. */
export function readSubmitError(err) {
  // A 400 that names no field (unreadable body, a proxy) would otherwise show nothing at all.
  if (err.status === 400 && Object.keys(err.fields ?? {}).length) return { kind: 'fields', fields: err.fields };
  if (err.status === 400) return { kind: 'failed', message: err.message || 'Something went wrong. Please try again.' };
  if (err.status === 409 && err.code === 'DUPLICATE_APPLICATION') return { kind: 'duplicate', applicationId: err.details?.applicationId };
  if (err.status === 409 && err.code === 'CAMPAIGN_CLOSED') return { kind: 'closed', message: err.message };
  if (err.status === 404) return { kind: 'notFound' };
  return { kind: 'failed', message: err.status === 0 ? 'Could not reach the server.' : err.message };
}
