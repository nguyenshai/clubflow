// Client-side checks for the application form (C5), the same limits as docs/api/04-applications.md.
// The API checks again; this only stops a bad form before it is sent.

export const MAX_CV_BYTES = 5 * 1024 * 1024; // 5242880
export const MAX_WORDS = 300;

/** Words are separated by any whitespace. */
export function countWords(text) {
  return String(text ?? '').trim().split(/\s+/).filter(Boolean).length;
}

/** Returns an error message, or null when the file is a PDF of at most 5 MB. */
export function validateCv(file) {
  if (!file) return 'Attach your CV as a PDF.';
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name ?? '');
  if (!isPdf || file.size > MAX_CV_BYTES) return 'The CV must be a PDF of at most 5 MB.';
  return null;
}

/**
 * values: { positionId, fullName, studentId, email, phone, faculty, studyYear, statement, availability: string[], cv: File | null }
 * Returns { field: message } for every invalid field ({} when valid).
 */
export function validateApplication(values) {
  const v = (k) => String(values[k] ?? '').trim();
  const errors = {};
  if (!v('positionId')) errors.positionId = 'Choose a position.';
  if (v('fullName').length < 2 || v('fullName').length > 100) errors.fullName = 'Full name must be 2–100 characters.';
  if (!/^\d{8}$/.test(v('studentId'))) errors.studentId = 'Student ID must be exactly 8 digits.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email')) || v('email').length > 254) errors.email = 'Enter a valid e-mail address.';
  if (!/^0\d{9}$/.test(v('phone'))) errors.phone = 'Phone must be 10 digits starting with 0.';
  if (v('faculty').length < 1 || v('faculty').length > 100) errors.faculty = 'Faculty must be 1–100 characters.';
  // One digit 0–6 (0 is the foundation year). A regex, not Number(), so an empty value is not read as 0.
  if (!/^[0-6]$/.test(v('studyYear'))) errors.studyYear = 'Year of study must be 0–6.';
  const words = countWords(values.statement);
  if (words < 1) errors.statement = 'Write a motivation statement.';
  else if (words > MAX_WORDS) errors.statement = 'The statement must be at most 300 words.';
  if (!Array.isArray(values.availability) || values.availability.length === 0) errors.availability = 'Choose at least one time slot.';
  const cv = validateCv(values.cv);
  if (cv) errors.cv = cv;
  return errors;
}
