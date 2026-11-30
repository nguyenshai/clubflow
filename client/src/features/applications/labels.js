// Small pure helpers for the C6/C7 screens: sort options, "Showing x–y of z", sizes and the interview line.
import { formatDay, formatTimeRange } from '../../lib/format.js';

export const SORT_OPTIONS = [
  { value: 'submittedAt:desc', label: 'Newest first' },
  { value: 'submittedAt:asc', label: 'Oldest first' },
  { value: 'name:asc', label: 'Name A–Z' },
  { value: 'position:asc', label: 'Position' },
  { value: 'status:asc', label: 'Status' },
];

export const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'submitted', label: 'Pending review' },
  { value: 'shortlisted', label: 'Shortlisted' },
  { value: 'rejected', label: 'Rejected' },
];

export const PAGE_SIZES = ['10', '20', '50'];

/** The select value for a { sort, order } state; a pair without an option shows the default. */
export function sortValue({ sort, order }) {
  const v = `${sort}:${order}`;
  return SORT_OPTIONS.some((o) => o.value === v) ? v : SORT_OPTIONS[0].value;
}

export function parseSort(value) {
  const found = SORT_OPTIONS.find((o) => o.value === value) ?? SORT_OPTIONS[0];
  const [sort, order] = found.value.split(':');
  return { sort, order };
}

export function totalPages(total, pageSize) {
  return Math.max(1, Math.ceil(Number(total) / Number(pageSize)));
}

export function showingText({ page, pageSize, total }) {
  const noun = total === 1 ? 'application' : 'applications';
  const first = (page - 1) * pageSize + 1;
  if (first > total) return `Showing 0 of ${total} ${noun}`;
  return `Showing ${first}–${Math.min(page * pageSize, total)} of ${total} ${noun}`;
}

export function formatSize(bytes) {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

/** "16/12/2026 09:00–09:20 · Room A · Trần Quốc Bảo" */
export function interviewLine(i) {
  return `${formatDay(i.start)} ${formatTimeRange(i.start, i.end)} · ${i.room.name} · ${i.interviewer.name}`;
}
