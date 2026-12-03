// The C6 progress list: Submitted → CV screening → Interview → Result, worked out from one ApplicantView.
// Each step says its state in text ("Done", "Current", "Waiting"), not only by colour.
// A rejected application stops at CV screening (docs/team/decisions.md §5).
import { formatDay, formatTimeRange } from '../../lib/format.js';

const STATE_LABEL = { done: 'Done', current: 'Current', waiting: 'Waiting' };
const step = (title, state, note) => ({ title, state, stateLabel: STATE_LABEL[state], note });

export function progressSteps(app) {
  const steps = [step('Submitted', 'done', formatDay(app.submittedAt))];
  if (app.status === 'rejected') return [...steps, step('CV screening', 'done', 'Rejected')];
  if (app.status !== 'shortlisted') {
    return [...steps, step('CV screening', 'current', 'Pending review'), step('Interview', 'waiting', ''), step('Result', 'waiting', '')];
  }
  steps.push(step('CV screening', 'done', 'Shortlisted'));
  const i = app.interview;
  const when = i ? `${formatDay(i.start)} ${formatTimeRange(i.start, i.end)}` : 'Time shown once the schedule is confirmed.';
  if (app.result) {
    steps.push(step('Interview', 'done', when));
    steps.push(step('Result', 'done', app.result.decision === 'pass' ? 'Passed' : 'Not passed'));
  } else {
    steps.push(step('Interview', 'current', when));
    steps.push(step('Result', 'waiting', i ? 'Not published yet' : ''));
  }
  return steps;
}
