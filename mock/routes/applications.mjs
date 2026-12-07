// Applications routes for the ClubFlow mock (C5, C6, C7). Contract: docs/api/04-applications.md.
// Node built-in modules only. Route shape and ctx follow team decision P6:
//   { method, path, roles, handler(ctx) → { status, body, headers? } }
//   ctx = { params, query, body, form, user, db, mode, list }
// The server checks the token (401) and `roles` (403) before a handler runs.
// Every list and every count below is built from ctx.list(...), so MOCK_MODE=empty answers [] and 0.
import fs from 'node:fs';

const MAX_CV_BYTES = 5 * 1024 * 1024; // 5242880
const MAX_WORDS = 300;
const MAX_NOTE = 1000;
const SORTS = ['submittedAt', 'name', 'position', 'status'];
const STATUSES = ['submitted', 'shortlisted', 'rejected'];
const CSV_HEADER = 'id,applicant,studentId,position,status,submittedAt';
const SAMPLE_CV = new URL('../data/cv/sample-cv.pdf', import.meta.url);

// ------------------------------------------------------------------ helpers

const error = (status, code, message, fields = {}, details = {}) => ({
  status,
  body: { error: { code, message, fields, details } },
});
const invalid = (fields) => error(400, 'VALIDATION', 'Some fields are invalid.', fields);
const notFound = () => error(404, 'NOT_FOUND', 'Application not found.');
const forbidden = () => error(403, 'FORBIDDEN', 'You do not have access to this.');

// Team decision P5: once the schedule is confirmed, applications are read-only.
const isLocked = (db) => db.schedule?.status === 'confirmed';

const countWords = (text) => String(text ?? '').trim().split(/\s+/).filter(Boolean).length;

// Lower case, without Vietnamese diacritics, so "nguyen" finds "Nguyễn".
const fold = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

const findPosition = (db, id) => db.positions.find((p) => p.id === id);
const positionOf = (db, app) => {
  const p = findPosition(db, app.positionId) ?? { id: app.positionId, title: app.positionId, department: '' };
  return { id: p.id, title: p.title, department: p.department };
};

// Date in ISO 8601 with the Vietnam offset, e.g. 2026-11-24T21:30:00+07:00 (decision P2).
function nowVietnam() {
  const t = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 19);
  return `${t}+07:00`;
}

function nextId(db) {
  const max = Math.max(0, ...db.applications.map((a) => Number(a.id.slice(1)) || 0));
  return `A${String(max + 1).padStart(2, '0')}`;
}

// ------------------------------------------------------------------ views (decision P8)

const execView = (db, a) => ({
  id: a.id,
  campaignId: a.campaignId,
  applicant: { ...a.applicant },
  position: positionOf(db, a),
  status: a.status,
  submittedAt: a.submittedAt,
  statement: a.statement,
  availability: [...a.availability],
  cv: { ...a.cv },
  note: a.note,
  interview: a.interview,
  result: a.result,
});

const listItem = (db, a) => ({
  id: a.id,
  applicant: { id: a.applicant.id, name: a.applicant.name, studentId: a.applicant.studentId },
  position: { id: a.positionId, title: positionOf(db, a).title },
  status: a.status,
  submittedAt: a.submittedAt,
  result: a.result ?? null,
});

// No note; an unpublished result stays hidden from the applicant.
const applicantView = (db, a) => ({
  id: a.id,
  position: positionOf(db, a),
  status: a.status,
  submittedAt: a.submittedAt,
  interview: a.interview,
  result: a.result && a.result.publishedAt ? a.result : null,
});

// ------------------------------------------------------------------ list query

/** Validate the list/export query; returns { fields } on error or { opts }. */
function readQuery(query) {
  const fields = {};
  const q = query.q ?? '';
  if (q.length > 100) fields.q = 'q must be at most 100 characters.';
  const status = query.status ?? '';
  if (status && !STATUSES.includes(status)) fields.status = 'status must be submitted, shortlisted or rejected.';
  const sort = query.sort ?? 'submittedAt';
  if (!SORTS.includes(sort)) fields.sort = `sort must be one of ${SORTS.join(', ')}.`;
  const order = query.order ?? 'desc';
  if (!['asc', 'desc'].includes(order)) fields.order = 'order must be asc or desc.';
  const page = Number(query.page ?? 1);
  if (!Number.isInteger(page) || page < 1) fields.page = 'page must be a whole number of at least 1.';
  const pageSize = Number(query.pageSize ?? 10);
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 50) fields.pageSize = 'pageSize must be between 1 and 50.';
  if (Object.keys(fields).length) return { fields };
  return { opts: { q, position: query.position ?? '', status, sort, order, page, pageSize } };
}

function filterAndSort(db, apps, { q, position, status, sort, order }) {
  const needle = fold(q.trim());
  const key = {
    submittedAt: (a) => a.submittedAt,
    name: (a) => a.applicant.name,
    position: (a) => positionOf(db, a).title,
    status: (a) => a.status,
  }[sort];
  const dir = order === 'asc' ? 1 : -1;
  return apps
    .filter((a) => !position || a.positionId === position)
    .filter((a) => !status || a.status === status)
    .filter((a) => !needle || [a.applicant.name, a.applicant.studentId, a.id].some((v) => fold(v).includes(needle)))
    .sort((a, b) => dir * key(a).localeCompare(key(b), 'vi') || a.id.localeCompare(b.id));
}

function stats(apps) {
  const count = (s) => apps.filter((a) => a.status === s).length;
  return {
    applications: apps.length,
    applicants: new Set(apps.map((a) => a.applicant.id)).size,
    submitted: count('submitted'),
    shortlisted: count('shortlisted'),
    rejected: count('rejected'),
  };
}

const csvCell = (v) => (/[",\r\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));

// ------------------------------------------------------------------ handlers

function list(ctx) {
  const read = readQuery(ctx.query);
  if (read.fields) return invalid(read.fields);
  const { page, pageSize } = read.opts;
  const all = ctx.list(ctx.db.applications);
  const matching = filterAndSort(ctx.db, all, read.opts);
  const items = matching.slice((page - 1) * pageSize, page * pageSize).map((a) => listItem(ctx.db, a));
  return { status: 200, body: { items: ctx.list(items), page, pageSize, total: matching.length, stats: stats(all) } };
}

function exportCsv(ctx) {
  const read = readQuery({ ...ctx.query, page: undefined, pageSize: undefined });
  if (read.fields) return invalid(read.fields);
  const rows = filterAndSort(ctx.db, ctx.list(ctx.db.applications), read.opts).map((a) =>
    [a.id, a.applicant.name, a.applicant.studentId, positionOf(ctx.db, a).title, a.status, a.submittedAt].map(csvCell).join(','),
  );
  // The BOM lets Excel read the Vietnamese names as UTF-8.
  const csv = `﻿${[CSV_HEADER, ...rows].join('\r\n')}\r\n`;
  return {
    status: 200,
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="applications.csv"' },
    body: Buffer.from(csv, 'utf8'),
  };
}

function detail(ctx) {
  const app = ctx.db.applications.find((a) => a.id === ctx.params.id);
  if (!app) return notFound();
  return { status: 200, body: { application: execView(ctx.db, app) } };
}

/**
 * Content-Disposition for any file name (RFC 6266): an ASCII `filename` for old clients and the real name,
 * UTF-8 encoded, in `filename*`. Quotes and line breaks are dropped, so the header is always valid.
 */
export function inlineDisposition(name) {
  const clean = String(name || 'cv.pdf').replace(/[\r\n"]/g, ' ').replace(/\s+/g, ' ').trim() || 'cv.pdf';
  const ascii = clean
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // Nguyễn → Nguyen
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^\x20-\x7e]|\\/g, '_');
  return `inline; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(clean)}`;
}

function cv(ctx) {
  const app = ctx.db.applications.find((a) => a.id === ctx.params.id);
  if (!app) return notFound();
  const { role, id } = ctx.user;
  const allowed =
    role === 'executive' ||
    (role === 'applicant' && app.applicant.id === id) ||
    (role === 'interviewer' && app.interview?.interviewer?.id === id);
  if (!allowed) return forbidden();
  return {
    status: 200,
    headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': inlineDisposition(app.cv.fileName) },
    body: fs.readFileSync(SAMPLE_CV),
  };
}

function note(ctx) {
  const app = ctx.db.applications.find((a) => a.id === ctx.params.id);
  if (!app) return notFound();
  const value = ctx.body?.note;
  if (typeof value !== 'string') return invalid({ note: 'note is required and must be text.' });
  if (value.length > MAX_NOTE) return invalid({ note: 'The note must be at most 1000 characters.' });
  if (isLocked(ctx.db)) return error(409, 'SCHEDULE_CONFIRMED', 'The schedule is confirmed: applications are read-only.');
  app.note = value;
  return { status: 200, body: { application: execView(ctx.db, app) } };
}

function decision(ctx) {
  const app = ctx.db.applications.find((a) => a.id === ctx.params.id);
  if (!app) return notFound();
  const value = ctx.body?.status;
  if (!['shortlisted', 'rejected'].includes(value)) return invalid({ status: 'status must be shortlisted or rejected.' });
  if (isLocked(ctx.db)) return error(409, 'SCHEDULE_CONFIRMED', 'The schedule is confirmed: applications are read-only.');
  app.status = value; // only this application changes
  return { status: 200, body: { application: execView(ctx.db, app) } };
}

function myList(ctx) {
  const mine = ctx
    .list(ctx.db.applications)
    .filter((a) => a.applicant.id === ctx.user.id)
    .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
  return { status: 200, body: { items: mine.map((a) => applicantView(ctx.db, a)) } };
}

function myDetail(ctx) {
  const app = ctx.db.applications.find((a) => a.id === ctx.params.id && a.applicant.id === ctx.user.id);
  if (!app) return notFound(); // someone else's application answers 404 too
  return { status: 200, body: { application: applicantView(ctx.db, app) } };
}

/** Field checks for the application form; returns { field: message } (empty when valid). */
async function validateForm(db, form) {
  const get = (k) => {
    const v = form.get(k);
    return typeof v === 'string' ? v.trim() : '';
  };
  const fields = {};
  if (!get('positionId')) fields.positionId = 'Choose a position.';
  const fullName = get('fullName');
  if (fullName.length < 2 || fullName.length > 100) fields.fullName = 'Full name must be 2–100 characters.';
  if (!/^\d{8}$/.test(get('studentId'))) fields.studentId = 'Student ID must be exactly 8 digits.';
  const email = get('email');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) fields.email = 'Enter a valid e-mail address.';
  if (!/^0\d{9}$/.test(get('phone'))) fields.phone = 'Phone must be 10 digits starting with 0.';
  const faculty = get('faculty');
  if (faculty.length < 1 || faculty.length > 100) fields.faculty = 'Faculty must be 1–100 characters.';
  // One digit 0–6 (0 is the foundation year). A regex, not Number(), so an empty value is not read as 0.
  if (!/^[0-6]$/.test(get('studyYear'))) fields.studyYear = 'Year of study must be 0–6.';
  const words = countWords(get('statement'));
  if (words < 1) fields.statement = 'Write a motivation statement.';
  else if (words > MAX_WORDS) fields.statement = 'The statement must be at most 300 words.';
  const slots = form.getAll('availability').map(String);
  const known = new Set(db.slots.map((s) => s.id));
  if (slots.length === 0) fields.availability = 'Choose at least one time slot.';
  else if (!slots.every((s) => known.has(s))) fields.availability = 'Choose time slots from the list.';
  const file = form.get('cv');
  const isFile = file && typeof file === 'object' && typeof file.arrayBuffer === 'function';
  if (!isFile) fields.cv = 'Attach your CV as a PDF.';
  else {
    const head = Buffer.from(await file.slice(0, 4).arrayBuffer()).toString('latin1');
    if (file.size > MAX_CV_BYTES || file.type !== 'application/pdf' || head !== '%PDF') {
      fields.cv = 'The CV must be a PDF of at most 5 MB.';
    }
  }
  return fields;
}

async function apply(ctx) {
  const { db, form, user } = ctx;
  // Order from the contract: campaign open → field limits → position exists → no duplicate.
  if (db.campaign.status !== 'open') return error(409, 'CAMPAIGN_CLOSED', 'Applications for this campaign are closed.');
  if (!form) return invalid({ cv: 'Send the form as multipart/form-data.' });
  const fields = await validateForm(db, form);
  if (Object.keys(fields).length) return invalid(fields);
  const positionId = form.get('positionId').trim();
  if (!findPosition(db, positionId)) return error(404, 'NOT_FOUND', 'Position not found.');
  const existing = db.applications.find((a) => a.applicant.id === user.id && a.positionId === positionId);
  if (existing) {
    return error(409, 'DUPLICATE_APPLICATION', 'You have already applied for this position.', {}, { applicationId: existing.id });
  }
  const file = form.get('cv');
  const app = {
    id: nextId(db),
    campaignId: db.campaign.id,
    applicant: {
      id: user.id,
      name: form.get('fullName').trim(),
      studentId: form.get('studentId').trim(),
      email: form.get('email').trim(),
      phone: form.get('phone').trim(),
      faculty: form.get('faculty').trim(),
      studyYear: Number(form.get('studyYear')),
    },
    positionId,
    status: 'submitted',
    submittedAt: nowVietnam(),
    statement: form.get('statement').trim(),
    availability: form.getAll('availability').map(String),
    cv: { fileName: file.name || 'cv.pdf', size: file.size }, // the file itself is not kept (rubric: may be ignored)
    note: '',
    interview: null,
    result: null,
  };
  db.applications.push(app);
  return { status: 201, body: { application: applicantView(db, app) } };
}

// ------------------------------------------------------------------ routes
// Static paths come before /:id so /api/applications/export is not read as an id.

export const routes = [
  { method: 'POST', path: '/api/applications', roles: ['applicant'], handler: apply },
  { method: 'GET', path: '/api/me/applications', roles: ['applicant'], handler: myList },
  { method: 'GET', path: '/api/me/applications/:id', roles: ['applicant'], handler: myDetail },
  { method: 'GET', path: '/api/applications', roles: ['executive'], handler: list },
  { method: 'GET', path: '/api/applications/export', roles: ['executive'], handler: exportCsv },
  { method: 'GET', path: '/api/applications/:id', roles: ['executive'], handler: detail },
  { method: 'GET', path: '/api/applications/:id/cv', roles: ['executive', 'applicant', 'interviewer'], handler: cv },
  { method: 'PUT', path: '/api/applications/:id/note', roles: ['executive'], handler: note },
  { method: 'POST', path: '/api/applications/:id/decision', roles: ['executive'], handler: decision },
];
