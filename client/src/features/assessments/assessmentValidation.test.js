// Run: node --test "client/src/features/**/*.test.js"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_ASSESSMENT_COMMENTS,
  validateAssessment,
  validateResultDecision,
} from './assessmentValidation.js';

test('MAX_ASSESSMENT_COMMENTS matches contract', () => {
  assert.equal(MAX_ASSESSMENT_COMMENTS, 1000);
});

test('validateAssessment accepts valid payload', () => {
  assert.deepEqual(
    validateAssessment({ score: 9, recommendation: 'pass', comments: 'Clear communication.' }),
    {},
  );
});

test('validateAssessment rejects out-of-range score, bad recommendation and blank/long comments', () => {
  const e1 = validateAssessment({ score: 11, recommendation: 'maybe', comments: '   ' });
  assert.deepEqual(Object.keys(e1).sort(), ['comments', 'recommendation', 'score']);

  const e2 = validateAssessment({ score: 7.5, recommendation: 'fail', comments: 'x'.repeat(1001) });
  assert.deepEqual(Object.keys(e2).sort(), ['comments', 'score']);
});

test('validateResultDecision accepts pass/fail and rejects anything else', () => {
  assert.deepEqual(validateResultDecision('pass'), {});
  assert.deepEqual(validateResultDecision('fail'), {});
  assert.deepEqual(Object.keys(validateResultDecision('hold')), ['decision']);
});

