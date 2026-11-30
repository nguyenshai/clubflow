// Application routes (04-applications.md): C5 apply, C6 my applications, C7 review.
import { Router } from 'express';
import { check, conflict, forbidden, invalid, notFound } from '../errors.js';
import { pool, tx } from '../data/pool.js';
import { requireRole } from '../middleware/auth.js';
import { cvUpload } from '../middleware/upload.js';
import { activeCampaignId } from '../data/campaigns.js';
import { findSetup } from '../data/setup.js';
import { slotsOf } from '../services/slots.js';
import { nowVietnam } from '../services/time.js';
import { storeCv, removeCv, readCv, inlineDisposition } from '../services/files.js';
import { readForm, checkForm } from '../services/application-rules.js';
import { bodyOf } from '../validate.js';
import { isConfirmed } from '../data/schedule-state.js';
import { applicantView, execView, findApplication, findPositionInCampaign, insertApplication, findDuplicate, listMine, listItem, reviewList } from '../data/applications.js';
import { readListQuery } from '../services/list-query.js';
import { csvRows } from '../services/csv.js';

export const applicationRoutes = Router();
const applicant = requireRole(['applicant']);
const exec = requireRole(['executive']);

// POST /api/applications (R2). Order from the contract: campaign open, every field, position, no duplicate.
// The file is written only after every check passed, under a name the server makes up (S5).
applicationRoutes.post('/applications', applicant, cvUpload, async (req, res) => {
  const campaignId = await activeCampaignId();
  const campaign = campaignId ? (await pool.query('SELECT status FROM campaigns WHERE id = $1', [campaignId])).rows[0] : null;
  if (!campaign || campaign.status !== 'open') throw conflict('CAMPAIGN_CLOSED', 'Applications for this campaign are closed.');
  if (!req.is('multipart/form-data')) throw invalid({ cv: 'Send the form as multipart/form-data.' });

  const v = readForm(req.body);
  const slotIds = slotsOf(await findSetup(campaignId)).map((s) => s.id);
  check(checkForm(v, req.file, slotIds));
  if (!(await findPositionInCampaign(v.positionId, campaignId))) throw notFound('Position not found.');
  // R3: one application per position; the unique index (applicant_id, position_id) backs it up.
  const duplicate = () => conflict('DUPLICATE_APPLICATION', 'You have already applied for this position.');
  const existing = await findDuplicate(req.user.id, v.positionId);
  if (existing) throw Object.assign(duplicate(), { details: { applicationId: existing } });

  const storedName = await storeCv(req.file.buffer);
  let id;
  try {
    id = await tx((db) => insertApplication(db, {
      campaignId,
      applicantId: req.user.id,
      positionId: v.positionId,
      fullName: v.fullName,
      studentId: v.studentId,
      email: v.email,
      phone: v.phone,
      faculty: v.faculty,
      studyYear: Number(v.studyYear),
      submittedAt: nowVietnam(),
      statement: v.statement,
      availability: v.availability,
      cvFileName: (req.file.originalname || 'cv.pdf').slice(0, 200),
      cvSize: req.file.size,
      cvStoredName: storedName,
    }));
  } catch (err) {
    await removeCv(storedName); // a refused application leaves no file behind
    if (err.code === '23505') {
      // Two requests at once: the second one meets the unique index.
      throw Object.assign(duplicate(), { details: { applicationId: await findDuplicate(req.user.id, v.positionId) } });
    }
    throw err;
  }
  res.status(201).json({ application: applicantView(await findApplication(id)) });
});

// GET /api/applications/:id/cv: the Executive; the applicant who owns it; the interviewer assigned to it in
// the confirmed schedule. Always served as a PDF that the browser may not sniff into HTML (S5).
applicationRoutes.get('/applications/:id/cv', requireRole(['executive', 'applicant', 'interviewer']), async (req, res) => {
  const a = await findApplication(req.params.id);
  if (!a) throw notFound('Application not found.');
  const { role, id } = req.user;
  const allowed = role === 'executive'
    || (role === 'applicant' && a.applicant_id === id)
    || (role === 'interviewer' && a.schedule_status === 'confirmed' && a.iv_interviewer_id === id);
  if (!allowed) throw forbidden();
  const bytes = await readCv(a.cv_stored_name);
  if (!bytes) throw notFound('The CV file is missing.');
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': inlineDisposition(a.cv_file_name),
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox",
  });
  res.send(bytes);
});

// GET /api/me/applications (C6, S4): only the caller's own, never the note.
applicationRoutes.get('/me/applications', applicant, async (req, res) => {
  res.json({ items: (await listMine(req.user.id)).map(applicantView) });
});

// GET /api/me/applications/:id (S4): someone else's application is answered like an unknown id.
applicationRoutes.get('/me/applications/:id', applicant, async (req, res) => {
  const a = await findApplication(req.params.id);
  if (!a || a.applicant_id !== req.user.id) throw notFound('Application not found.');
  res.json({ application: applicantView(a) });
});

// GET /api/applications (C7, S1): search, filter, sort and page; stats over the whole campaign.
applicationRoutes.get('/applications', exec, async (req, res) => {
  const { value, fields } = readListQuery(req.query);
  check(fields);
  const campaignId = await activeCampaignId();
  const empty = { applications: 0, applicants: 0, submitted: 0, shortlisted: 0, rejected: 0 };
  const r = campaignId ? await reviewList(campaignId, value) : { rows: [], total: 0, stats: empty };
  res.json({ items: r.rows.map(listItem), page: value.page, pageSize: value.pageSize, total: r.total, stats: r.stats });
});

// GET /api/applications/export (C7): the same filters, every matching row, as CSV.
applicationRoutes.get('/applications/export', exec, async (req, res) => {
  const { value, fields } = readListQuery(req.query, { paging: false });
  check(fields);
  const campaignId = await activeCampaignId();
  const rows = campaignId ? (await reviewList(campaignId, value, { all: true })).rows : [];
  const body = csvRows([
    ['id', 'applicant', 'studentId', 'position', 'status', 'submittedAt'],
    ...rows.map((a) => [a.id, a.full_name, a.student_id, a.position_title, a.status, a.submitted_at]),
  ]);
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="applications.csv"' });
  res.send(body);
});

/** Loads an application the Executive may still change: 404, then 409 once the schedule is confirmed. */
async function changeable(db, id) {
  const a = (await db.query('SELECT id, campaign_id FROM applications WHERE id = $1 FOR UPDATE', [id])).rows[0];
  if (!a) throw notFound('Application not found.');
  if (await isConfirmed(a.campaign_id, db)) throw conflict('SCHEDULE_CONFIRMED', 'The schedule is confirmed: applications are read-only.');
  return a;
}

// GET /api/applications/:id (C7): the Executive's view, with the internal note.
applicationRoutes.get('/applications/:id', exec, async (req, res) => {
  const a = await findApplication(req.params.id);
  if (!a) throw notFound('Application not found.');
  res.json({ application: execView(a) });
});

// PUT /api/applications/:id/note (R4): the note is written on this application only (WHERE id = $1).
applicationRoutes.put('/applications/:id/note', exec, async (req, res) => {
  const { note } = bodyOf(req);
  await tx(async (db) => {
    await changeable(db, req.params.id);
    if (typeof note !== 'string') check({ note: 'Send the note as text ("" clears it).' });
    if (note.length > 1000) check({ note: 'The note must be at most 1000 characters.' });
    await db.query('UPDATE applications SET note = $2 WHERE id = $1', [req.params.id, note]);
  });
  res.json({ application: execView(await findApplication(req.params.id)) });
});

// POST /api/applications/:id/decision (R4): shortlisted or rejected, on this application only.
applicationRoutes.post('/applications/:id/decision', exec, async (req, res) => {
  const { status } = bodyOf(req);
  await tx(async (db) => {
    await changeable(db, req.params.id);
    if (status !== 'shortlisted' && status !== 'rejected') check({ status: 'status must be shortlisted or rejected.' });
    await db.query('UPDATE applications SET status = $2 WHERE id = $1', [req.params.id, status]);
  });
  res.json({ application: execView(await findApplication(req.params.id)) });
});
