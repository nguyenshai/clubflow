// Test helpers for mock route handlers (node:test, built-in modules only).
// Until Hải's mock/lib/testing.mjs exists, this builds the `ctx` agreed in team decision P6:
// ctx = { params, query, body, form, user, db, mode, list }.
import fs from 'node:fs';

const readJson = (rel) => JSON.parse(fs.readFileSync(new URL(rel, import.meta.url), 'utf8'));

// Data owned by Hải (campaign, positions, slots) in the shape agreed in P2/P3/P10.
// Replace with mock/data/*.json once Hải pushes them.
function hai() {
  return {
    campaign: { id: 'c-2026', status: 'open' },
    positions: [
      { id: 'p-content', title: 'Content', department: 'Media & Communications' },
      { id: 'p-comms', title: 'Communications', department: 'Media & Communications' },
      { id: 'p-events', title: 'Event Operations', department: 'Logistics & Events' },
      { id: 'p-design', title: 'Design & Media', department: 'Creative Arts' },
    ],
    slots: ['0900', '0920', '0940', '1000', '1020', '1040'].map((t) => ({ id: `s-${t}` })),
    schedule: { status: 'none' },
  };
}

export function freshDb() {
  return { ...hai(), applications: structuredClone(readJson('../data/applications.json')) };
}

export const users = {
  exec: { id: 'u-exec', name: 'Phạm Ngọc Anh', role: 'executive' },
  studentA: { id: 'u-studenta', name: 'Student A', role: 'applicant' },
  studentB: { id: 'u-studentb', name: 'Student B', role: 'applicant' },
  intContent: { id: 'u-int-content', name: 'Trần Quốc Bảo', role: 'interviewer' },
  intComms: { id: 'u-int-comms', name: 'Lê Hải Yến', role: 'interviewer' },
};

export function makeCtx({ user = null, params = {}, query = {}, body = null, form = null, mode = 'normal', db = freshDb() } = {}) {
  return { params, query, body, form, user, db, mode, list: (arr) => (mode === 'empty' ? [] : arr) };
}

/** Find the route for METHOD /path among `routes`, returning { route, params }. */
export function findRoute(routes, method, path) {
  for (const route of routes) {
    if (route.method !== method) continue;
    const want = route.path.split('/');
    const got = path.split('/');
    if (want.length !== got.length) continue;
    const params = {};
    if (want.every((seg, i) => (seg.startsWith(':') ? ((params[seg.slice(1)] = got[i]), true) : seg === got[i]))) {
      return { route, params };
    }
  }
  return null;
}

/** Call METHOD /path with the given ctx options; returns the handler's { status, body, headers }. */
export async function call(routes, method, path, opts = {}) {
  const found = findRoute(routes, method, path);
  if (!found) throw new Error(`no route for ${method} ${path}`);
  return found.route.handler(makeCtx({ ...opts, params: found.params }));
}

/** A valid multipart application; override fields with `fields`, the CV with `cv`. */
export function applicationForm(fields = {}, cv = pdf(200 * 1024)) {
  const form = new FormData();
  const values = {
    positionId: 'p-events',
    fullName: 'Student A',
    studentId: '24120001',
    email: 'studenta@clubflow.test',
    phone: '0901234567',
    faculty: 'Information Technology',
    studyYear: '2',
    statement: 'I organised two orientation days for my faculty.',
    ...fields,
  };
  for (const [k, v] of Object.entries(values)) if (v !== undefined) form.append(k, v);
  for (const slot of fields.availability ?? ['s-0900', 's-1020']) form.append('availability', slot);
  if (cv) form.append('cv', cv, cv.name);
  return form;
}

export function pdf(bytes, name = 'cv.pdf') {
  const buf = Buffer.alloc(bytes, 0x20);
  buf.write('%PDF-1.4\n', 0, 'latin1');
  return new File([buf], name, { type: 'application/pdf' });
}

export const words = (n) => Array.from({ length: n }, (_, i) => `word${i}`).join(' ');
