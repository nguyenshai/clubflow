// Builders for application requests, shared by the applications route tests and the C5 flow.
// The db, users, ctx and router helpers are Hải's (mock/lib/testing.mjs, team decision P6).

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
