import { test } from 'node:test';
import assert from 'node:assert/strict';
import { progressSteps } from './progress.js';

const base = { id: 'A01', status: 'submitted', submittedAt: '2026-11-16T09:15:00+07:00', interview: null, result: null };
const interview = { id: 'i1', start: '2026-12-16T09:00:00+07:00', end: '2026-12-16T09:20:00+07:00', room: { id: 'r-a', name: 'Room A' }, interviewer: { id: 'u-int-content', name: 'Trần Quốc Bảo' } };
const states = (app) => progressSteps(app).map((s) => `${s.title}:${s.state}`);

test('submitted: CV screening is current, later steps waiting', () => {
  assert.deepEqual(states(base), ['Submitted:done', 'CV screening:current', 'Interview:waiting', 'Result:waiting']);
  assert.equal(progressSteps(base)[0].note, '16/11/2026');
  assert.equal(progressSteps(base)[1].note, 'Pending review');
});

test('rejected stops at CV screening', () => {
  const steps = progressSteps({ ...base, status: 'rejected' });
  assert.deepEqual(steps.map((s) => `${s.title}:${s.state}`), ['Submitted:done', 'CV screening:done']);
  assert.equal(steps[1].note, 'Rejected');
});

test('shortlisted without a confirmed schedule: interview is current', () => {
  const steps = progressSteps({ ...base, status: 'shortlisted' });
  assert.deepEqual(steps.map((s) => s.state), ['done', 'done', 'current', 'waiting']);
  assert.equal(steps[2].note, 'Time shown once the schedule is confirmed.');
});

test('interview scheduled, result not published', () => {
  const steps = progressSteps({ ...base, status: 'shortlisted', interview });
  assert.equal(steps[2].state, 'current');
  assert.equal(steps[2].note, '16/12/2026 09:00–09:20');
  assert.equal(steps[3].note, 'Not published yet');
});

test('result published: every step done', () => {
  const steps = progressSteps({ ...base, status: 'shortlisted', interview, result: { decision: 'pass', publishedAt: '2026-12-18T10:00:00+07:00' } });
  assert.deepEqual(steps.map((s) => s.state), ['done', 'done', 'done', 'done']);
  assert.equal(steps[3].note, 'Passed');
});

test('each step has a text label for its state', () => {
  assert.deepEqual(progressSteps(base).map((s) => s.stateLabel), ['Done', 'Current', 'Waiting', 'Waiting']);
});
