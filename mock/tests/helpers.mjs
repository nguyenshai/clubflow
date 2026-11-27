// Test helpers for the applications route handlers (node:test, built-in modules only).
// The db, users, ctx and router are Hải's shared ones (mock/lib/testing.mjs, team decision P6),
// so these tests run on the same data as `node mock/server.mjs`.
// Only the application-form builders below are specific to the applications tests.
export { freshDb, findRoute, users, makeCtx, call } from '../lib/testing.mjs';

/** A valid multipart application; override fields with `fields`, the CV with `cv`. */
export function applicationForm(fields = {}, cv = pdf(200 * 1024)) {
  const form = new FormData();
  const values = {
    positionId: 'p-events',
    fullName: 'Student A',
    studentId: '24120001',
    email: 'studenta@clubflow.test',
    phone: '0901234567',
    faculty: 'Information Technology',
    studyYear: '2',
    statement: 'I organised two orientation days for my faculty.',
    ...fields,
  };
  for (const [k, v] of Object.entries(values)) if (v !== undefined) form.append(k, v);
  for (const slot of fields.availability ?? ['s-0900', 's-1020']) form.append('availability', slot);
  if (cv) form.append('cv', cv, cv.name);
  return form;
}

export function pdf(bytes, name = 'cv.pdf') {
  const buf = Buffer.alloc(bytes, 0x20);
  buf.write('%PDF-1.4\n', 0, 'latin1');
  return new File([buf], name, { type: 'application/pdf' });
}

export const words = (n) => Array.from({ length: n }, (_, i) => `word${i}`).join(' ');
