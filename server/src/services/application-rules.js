import { looksLikePdf, MAX_CV_BYTES } from './files.js';

const MAX_WORDS = 300;

export const countWords = (text) =>
  String(text ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

export function readForm(body) {
  const one = (key) => (typeof body?.[key] === 'string' ? body[key].trim() : null);
  const rawAvailability = body?.availability;

  return {
    positionId: one('positionId'),
    fullName: one('fullName'),
    studentId: one('studentId'),
    email: one('email'),
    phone: one('phone'),
    faculty: one('faculty'),
    studyYear: one('studyYear'),
    statement: one('statement'),
    availability:
      rawAvailability === undefined ? [] : Array.isArray(rawAvailability) ? rawAvailability : [rawAvailability],
  };
}

export function checkForm(value, file, slotIds) {
  const fields = {};
  if (!value.positionId) fields.positionId = 'Choose a position.';
  if (value.fullName === null || value.fullName.length < 2 || value.fullName.length > 100) {
    fields.fullName = 'Full name must be 2–100 characters.';
  }
  if (!/^\d{8}$/.test(value.studentId ?? '')) fields.studentId = 'Student ID must be exactly 8 digits.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email ?? '') || value.email.length > 254) {
    fields.email = 'Enter a valid e-mail address.';
  }
  if (!/^0\d{9}$/.test(value.phone ?? '')) fields.phone = 'Phone must be 10 digits starting with 0.';
  if (value.faculty === null || value.faculty.length < 1 || value.faculty.length > 100) {
    fields.faculty = 'Faculty must be 1–100 characters.';
  }
  if (!/^[0-6]$/.test(value.studyYear ?? '')) fields.studyYear = 'Year of study must be 0–6.';

  const words = countWords(value.statement);
  if (words < 1) fields.statement = 'Write a motivation statement.';
  else if (words > MAX_WORDS) fields.statement = 'The statement must be at most 300 words.';

  if (value.availability.length === 0) fields.availability = 'Choose at least one time slot.';
  else if (!value.availability.every((slotId) => typeof slotId === 'string' && slotIds.includes(slotId))) {
    fields.availability = 'Choose time slots from the list.';
  } else if (new Set(value.availability).size !== value.availability.length) {
    fields.availability = 'Choose each time slot once.';
  }

  if (!file) fields.cv = 'Attach your CV as a PDF.';
  else if (file.size > MAX_CV_BYTES || !looksLikePdf(file.buffer)) {
    fields.cv = 'The CV must be a PDF of at most 5 MB.';
  }
  return fields;
}

export function readListQuery(query, { paging = true } = {}) {
  const sorts = {
    submittedAt: 'a.submitted_at',
    name: 'a.full_name',
    position: 'p.title',
    status: 'a.status',
  };
  const orders = { asc: 'ASC', desc: 'DESC' };
  const statuses = ['submitted', 'shortlisted', 'rejected'];
  const fields = {};
  const one = (key) => {
    const value = query[key];
    if (value === undefined || value === '') return undefined;
    if (typeof value !== 'string') {
      fields[key] = `Send ${key} once.`;
      return undefined;
    }
    return value;
  };

  const q = one('q');
  if (q !== undefined && q.length > 100) fields.q = 'The search must be at most 100 characters.';
  const position = one('position');
  if (position !== undefined && !/^[a-z0-9-]{1,64}$/.test(position)) {
    fields.position = 'position must be a position id.';
  }
  const status = one('status');
  if (status !== undefined && !statuses.includes(status)) {
    fields.status = 'status must be submitted, shortlisted or rejected.';
  }
  const sort = one('sort') ?? 'submittedAt';
  if (!Object.hasOwn(sorts, sort)) fields.sort = 'sort must be submittedAt, name, position or status.';
  const order = one('order') ?? 'desc';
  if (!Object.hasOwn(orders, order)) fields.order = 'order must be asc or desc.';

  let page = 1;
  let pageSize = 10;
  if (paging) {
    const requestedPage = one('page');
    if (requestedPage !== undefined) {
      if (/^[1-9]\d{0,8}$/.test(requestedPage)) page = Number(requestedPage);
      else fields.page = 'page must be a whole number of at least 1.';
    }
    const requestedSize = one('pageSize');
    if (requestedSize !== undefined) {
      if (/^\d{1,3}$/.test(requestedSize) && Number(requestedSize) >= 1 && Number(requestedSize) <= 50) {
        pageSize = Number(requestedSize);
      } else {
        fields.pageSize = 'pageSize must be between 1 and 50.';
      }
    }
  }

  return {
    fields,
    value: {
      q,
      position,
      status,
      orderBy: `${sorts[sort] ?? sorts.submittedAt} ${orders[order] ?? 'DESC'}`,
      order: orders[order] ?? 'DESC',
      page,
      pageSize,
    },
  };
}

export function whereOf(campaignId, value) {
  const params = [campaignId];
  const where = ['a.campaign_id = $1'];
  if (value.q) {
    params.push(value.q.toLowerCase());
    const n = params.length;
    where.push(
      `(strpos(lower(a.full_name), $${n}) > 0 OR strpos(lower(a.student_id), $${n}) > 0 OR strpos(lower(a.id), $${n}) > 0)`,
    );
  }
  if (value.position) {
    params.push(value.position);
    where.push(`a.position_id = $${params.length}`);
  }
  if (value.status) {
    params.push(value.status);
    where.push(`a.status = $${params.length}`);
  }
  return { where: where.join(' AND '), params };
}
