// TEMPORARY stand-in for Hải's client base (decision P7), by Trung. Replace with Hải's file.
// Labels and tones from docs/design/ui.md §1 "Status pills". A raw status value is never shown without this.
const MAP = {
  campaign: { draft: ['Draft', 'neutral'], open: ['Open', 'success'], closed: ['Applications closed', 'info'] },
  application: {
    submitted: ['Pending review', 'pending'],
    shortlisted: ['Shortlisted', 'success'],
    rejected: ['Rejected', 'danger'],
  },
  schedule: { none: ['Not started', 'neutral'], draft: ['Draft', 'neutral'], confirmed: ['Confirmed', 'success'] },
  slot: {
    proposed: ['Proposed', 'info'],
    unassigned: ['Unassigned', 'neutral'],
    conflict: ['Conflict', 'danger'],
    confirmed: ['Confirmed', 'success'],
  },
  result: { pass: ['Passed', 'success'], fail: ['Not passed', 'danger'] },
};

export function statusLabel(kind, value) {
  return MAP[kind]?.[value]?.[0] ?? String(value);
}

export default function StatusBadge({ kind, value }) {
  const [label, tone] = MAP[kind]?.[value] ?? [String(value), 'neutral'];
  return <span className={`cf-pill cf-pill-${tone}`}>{label}</span>;
}
