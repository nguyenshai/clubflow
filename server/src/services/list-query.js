// S1: the review list's query. Every value is checked against its allow-list; the sort column and the
// direction are chosen from fixed maps, never copied from the request; the search text is a parameter.
const SORTS = { submittedAt: 'a.submitted_at', name: 'a.full_name', position: 'p.title', status: 'a.status' };
const ORDERS = { asc: 'ASC', desc: 'DESC' };
const STATUSES = ['submitted', 'shortlisted', 'rejected'];

/** Returns { value, fields }: value is the checked query, fields the messages for the values that break their limits. */
export function readListQuery(query, { paging = true } = {}) {
  const f = {};
  const one = (k) => {
    const v = query[k];
    if (v === undefined || v === '') return undefined;
    if (typeof v !== 'string') { f[k] = `Send ${k} once.`; return undefined; }
    return v;
  };
  const q = one('q');
  if (q !== undefined && q.length > 100) f.q = 'The search must be at most 100 characters.';
  const position = one('position');
  if (position !== undefined && !/^[a-z0-9-]{1,64}$/.test(position)) f.position = 'position must be a position id.';
  const status = one('status');
  if (status !== undefined && !STATUSES.includes(status)) f.status = 'status must be submitted, shortlisted or rejected.';
  const sort = one('sort') ?? 'submittedAt';
  if (!Object.hasOwn(SORTS, sort)) f.sort = 'sort must be submittedAt, name, position or status.';
  const order = one('order') ?? 'desc';
  if (!Object.hasOwn(ORDERS, order)) f.order = 'order must be asc or desc.';
  let page = 1;
  let pageSize = 10;
  if (paging) {
    const p = one('page');
    if (p !== undefined) {
      if (/^[1-9]\d{0,8}$/.test(p)) page = Number(p);
      else f.page = 'page must be a whole number of at least 1.';
    }
    const s = one('pageSize');
    if (s !== undefined) {
      if (/^\d{1,3}$/.test(s) && Number(s) >= 1 && Number(s) <= 50) pageSize = Number(s);
      else f.pageSize = 'pageSize must be between 1 and 50.';
    }
  }
  return {
    fields: f,
    value: { q, position, status, orderBy: `${SORTS[sort] ?? SORTS.submittedAt} ${ORDERS[order] ?? 'DESC'}`, page, pageSize },
  };
}

/** WHERE clause and its parameters for a checked query. */
export function whereOf(campaignId, v) {
  const params = [campaignId];
  const where = ['a.campaign_id = $1'];
  if (v.q) {
    params.push(v.q.toLowerCase());
    const n = params.length;
    // strpos, not LIKE: % and _ in the search box are plain characters.
    where.push(`(strpos(lower(a.full_name), $${n}) > 0 OR strpos(lower(a.student_id), $${n}) > 0 OR strpos(lower(a.id), $${n}) > 0)`);
  }
  if (v.position) { params.push(v.position); where.push(`a.position_id = $${params.length}`); }
  if (v.status) { params.push(v.status); where.push(`a.status = $${params.length}`); }
  return { where: where.join(' AND '), params };
}
