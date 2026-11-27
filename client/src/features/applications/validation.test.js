// Run: node --test "client/src/features/applications/*.test.js"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_CV_BYTES, MAX_WORDS, countWords, validateCv, validateApplication } from './validation.js';

const file = (size, type = 'application/pdf', name = 'cv.pdf') => ({ name, type, size });
const words = (n) => Array.from({ length: n }, (_, i) => `w${i}`).join(' ');
const valid = {
  positionId: 'p-events',
  fullName: 'Student A',
  studentId: '24120001',
  email: 'studenta@clubflow.test',
  phone: '0901234567',
  faculty: 'Information Technology',
  studyYear: '2',
  statement: 'I organised two orientation days.',
  availability: ['s-0900'],
  cv: file(200 * 1024),
};

test('limits match the contract', () => {
  assert.equal(MAX_CV_BYTES, 5242880);
  assert.equal(MAX_WORDS, 300);
});

test('countWords splits on any whitespace', () => assert.equal(countWords('  a\nb\tc  '), 3));
test('countWords of empty is 0', () => assert.equal(countWords('   '), 0));

test('validateCv rejects > 5242880 bytes', () => assert.match(validateCv(file(5242881)), /PDF of at most 5 MB/));
test('validateCv accepts exactly 5242880 bytes', () => assert.equal(validateCv(file(5242880)), null));
test('validateCv rejects non-pdf type', () => assert.match(validateCv(file(1000, 'image/png', 'cv.png')), /PDF/));
test('validateCv rejects a missing file', () => assert.match(validateCv(null), /Attach your CV/));

test('validateApplication accepts a valid form', () => assert.deepEqual(validateApplication(valid), {}));

test('validateApplication flags 301-word statement', () => {
  assert.deepEqual(Object.keys(validateApplication({ ...valid, statement: words(301) })), ['statement']);
  assert.deepEqual(validateApplication({ ...valid, statement: words(300) }), {});
});

test('validateApplication accepts exactly 300 words separated only by line breaks', () => {
  assert.deepEqual(validateApplication({ ...valid, statement: Array.from({ length: 300 }, (_, i) => `w${i}`).join('\n') }), {});
});

test('validateApplication flags studentId not 8 digits and empty availability', () => {
  const errors = validateApplication({ ...valid, studentId: '1234567', availability: [] });
  assert.deepEqual(Object.keys(errors).sort(), ['availability', 'studentId']);
});

test('validateApplication accepts studyYear 0 (foundation year)', () => {
  assert.deepEqual(validateApplication({ ...valid, studyYear: '0' }), {});
  assert.deepEqual(validateApplication({ ...valid, studyYear: 0 }), {});
});

test('validateApplication refuses an empty studyYear and 7 with the 0–6 message', () => {
  for (const studyYear of ['', undefined, '7']) {
    assert.deepEqual(validateApplication({ ...valid, studyYear }), { studyYear: 'Year of study must be 0–6.' }, `studyYear=${studyYear}`);
  }
});

test('validateApplication gives one message per invalid field', () => {
  const errors = validateApplication({
    positionId: '', fullName: 'A', studentId: 'x', email: 'nope', phone: '123', faculty: '', studyYear: '7', statement: '', availability: [], cv: null,
  });
  assert.deepEqual(Object.keys(errors).sort(), [
    'availability', 'cv', 'email', 'faculty', 'fullName', 'phone', 'positionId', 'statement', 'studentId', 'studyYear',
  ]);
});
