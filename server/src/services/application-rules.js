// R2: the checks of the application form, in the order of the contract. Returns { field: message }.
import { looksLikePdf, MAX_CV_BYTES } from './files.js';

const MAX_WORDS = 300;
export const countWords = (text) => String(text ?? '').trim().split(/\s+/).filter(Boolean).length;

/** The form values: single fields must be one text value; availability may repeat. */
export function readForm(body) {
  const one = (k) => (typeof body?.[k] === 'string' ? body[k].trim() : null);
  const av = body?.availability;
  const availability = av === undefined ? [] : (Array.isArray(av) ? av : [av]);
  return {
    positionId: one('positionId'),
    fullName: one('fullName'),
    studentId: one('studentId'),
    email: one('email'),
    phone: one('phone'),
    faculty: one('faculty'),
    studyYear: one('studyYear'),
    statement: one('statement'),
    availability,
  };
}

export function checkForm(v, file, slotIds) {
  const f = {};
  if (!v.positionId) f.positionId = 'Choose a position.';
  if (v.fullName === null || v.fullName.length < 2 || v.fullName.length > 100) f.fullName = 'Full name must be 2–100 characters.';
  if (!/^\d{8}$/.test(v.studentId ?? '')) f.studentId = 'Student ID must be exactly 8 digits.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email ?? '') || v.email.length > 254) f.email = 'Enter a valid e-mail address.';
  if (!/^0\d{9}$/.test(v.phone ?? '')) f.phone = 'Phone must be 10 digits starting with 0.';
  if (v.faculty === null || v.faculty.length < 1 || v.faculty.length > 100) f.faculty = 'Faculty must be 1–100 characters.';
  // One digit 0–6 (0 is the foundation year); a regex so that an empty value is not read as 0.
  if (!/^[0-6]$/.test(v.studyYear ?? '')) f.studyYear = 'Year of study must be 0–6.';
  const words = countWords(v.statement);
  if (words < 1) f.statement = 'Write a motivation statement.';
  else if (words > MAX_WORDS) f.statement = 'The statement must be at most 300 words.';
  if (v.availability.length === 0) f.availability = 'Choose at least one time slot.';
  else if (!v.availability.every((s) => typeof s === 'string' && slotIds.includes(s))) f.availability = 'Choose time slots from the list.';
  else if (new Set(v.availability).size !== v.availability.length) f.availability = 'Choose each time slot once.';
  if (!file) f.cv = 'Attach your CV as a PDF.';
  else if (file.size > MAX_CV_BYTES || !looksLikePdf(file.buffer)) f.cv = 'The CV must be a PDF of at most 5 MB.';
  return f;
}
