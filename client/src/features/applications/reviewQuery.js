// The Application Review (C7) keeps search, filters, sort and page in the URL
// (/review?q=&position=&status=&sort=&order=&page=&pageSize=&open=A01), so they survive
// closing the drawer, the Back button and a reload. `open` only picks the drawer's application.

export const DEFAULTS = { q: '', position: '', status: '', sort: 'submittedAt', order: 'desc', page: '1', pageSize: '10' };

const STATUSES = ['submitted', 'shortlisted', 'rejected'];
const SORTS = ['submittedAt', 'name', 'position', 'status'];
const KEYS = Object.keys(DEFAULTS);

const isWhole = (s, min, max) => /^\d+$/.test(s) && Number(s) >= min && Number(s) <= max;

/** Read the review state from URLSearchParams; invalid values fall back to the defaults. */
export function readReviewQuery(params) {
  const get = (k) => params.get(k) ?? DEFAULTS[k];
  return {
    q: get('q').slice(0, 100),
    position: get('position'),
    status: STATUSES.includes(get('status')) ? get('status') : DEFAULTS.status,
    sort: SORTS.includes(get('sort')) ? get('sort') : DEFAULTS.sort,
    order: ['asc', 'desc'].includes(get('order')) ? get('order') : DEFAULTS.order,
    page: isWhole(get('page'), 1, 100000) ? String(Number(get('page'))) : DEFAULTS.page,
    pageSize: isWhole(get('pageSize'), 1, 50) ? String(Number(get('pageSize'))) : DEFAULTS.pageSize,
  };
}

/** Query string for the API: only values that differ from the defaults, never `open`. */
export function toApiQuery(state) {
  const out = new URLSearchParams();
  for (const k of KEYS) if (state[k] && state[k] !== DEFAULTS[k]) out.set(k, state[k]);
  return out;
}

export function applicationsListPath(state) {
  const qs = toApiQuery(state).toString();
  return `/api/applications${qs ? `?${qs}` : ''}`;
}

export function applicationsExportPath(state) {
  const query = toApiQuery(state);
  query.delete('page');
  query.delete('pageSize');
  const qs = query.toString();
  return `/api/applications/export${qs ? `?${qs}` : ''}`;
}

/** A copy of `current` with `changes` applied; a null or '' value removes the key. */
export function withParams(current, changes) {
  const next = new URLSearchParams(current);
  for (const [k, v] of Object.entries(changes)) {
    if (v === null || v === undefined || v === '') next.delete(k);
    else next.set(k, v);
  }
  return next;
}

/** withParams, but a value equal to its default is removed, so the URL holds only what differs. */
export function withQuery(current, changes) {
  const cleaned = {};
  for (const [k, v] of Object.entries(changes)) cleaned[k] = DEFAULTS[k] !== undefined && v === DEFAULTS[k] ? null : v;
  return withParams(current, cleaned);
}
