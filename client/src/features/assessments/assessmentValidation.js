// Client-side validation for C10 assessments and C11 results (docs/api/06-assessments-results.md).

export const MAX_ASSESSMENT_COMMENTS = 1000;
export const RECOMMENDATIONS = ['pass', 'fail'];

/** Validate assessment form values: { score, recommendation, comments }. */
export function validateAssessment(values) {
  const errors = {};
  const score = Number(values?.score);
  if (!Number.isInteger(score) || score < 1 || score > 10) {
    errors.score = 'Score must be a whole number from 1 to 10.';
  }
  if (!RECOMMENDATIONS.includes(values?.recommendation)) {
    errors.recommendation = 'Recommendation must be pass or fail.';
  }
  const comments = typeof values?.comments === 'string' ? values.comments.trim() : '';
  if (!comments || comments.length > MAX_ASSESSMENT_COMMENTS) {
    errors.comments = 'Comments are required (1-1000 characters).';
  }
  return errors;
}

/** Validate final result decision ('pass' | 'fail'). */
export function validateResultDecision(decision) {
  if (!RECOMMENDATIONS.includes(decision)) {
    return { decision: 'decision must be pass or fail.' };
  }
  return {};
}

