// Application routes (04-applications.md): C5 apply, C6 my applications, C7 review.
import express from 'express';
import multer from 'multer';
import { withTransaction } from '../db/transaction.js';
import { sendError } from '../errors.js';
import { createAuthenticate, requireRole } from '../middleware/auth.js';
import { cvUpload } from '../middleware/upload.js';
import { bodyOf } from '../validate.js';
import { findCurrentCampaign } from './interview-setup.js';
import { storeCv, removeCv, readCv, inlineDisposition } from '../services/files.js';
import { readForm, checkForm } from '../services/application-rules.js';
import { readListQuery } from '../services/list-query.js';
import { csvRows } from '../services/csv.js';
import { toIsoString } from './campaigns.js';
import {
  applicantView, execView, listItem, findApplication, findPositionInCampaign, slotIdsOf,
  insertApplication, findDuplicate, listMine, reviewList,
} from '../data/applications.js';

/** An answer in the error shape, thrown by a handler and sent by the error handler at the end of this router. */
class ApiError extends Error {
  constructor(status, code, message, fields = {}, details = {}) {
    super(message);
    Object.assign(this, { status, code, fields, details });
  }
}
const notFound = (message = 'Application not found.') => new ApiError(404, 'NOT_FOUND', message);
/** Throws 400 VALIDATION when any field has a message. */
function check(fields) {
  if (Object.keys(fields).length > 0) throw new ApiError(400, 'VALIDATION', 'Some fields are invalid.', fields);
}
const CV_MESSAGE = 'The CV must be a PDF of at most 5 MB.';

export function createApplicationRouter({ pool, jwtSecret }) {
  const router = express.Router();
  const authenticate = createAuthenticate({ jwtSecret });
  const applicant = [authenticate, requireRole('applicant')];
  const exec = [authenticate, requireRole('executive')];

  // POST /api/applications (R2). Order from the contract: campaign open, every field, position, no duplicate.
  // The file is written only after every check passed, under a name the server makes up (S5).
  router.post('/applications', applicant, cvUpload, async (req, res) => {
    const current = await findCurrentCampaign(pool);
    const campaign = current && (await pool.query('SELECT id, status FROM campaigns WHERE id = $1', [current.id])).rows[0];
    if (campaign?.status !== 'open') throw new ApiError(409, 'CAMPAIGN_CLOSED', 'Applications for this campaign are closed.');
    if (!req.is('multipart/form-data')) check({ cv: 'Send the form as multipart/form-data.' });

    const v = readForm(req.body);
    check(checkForm(v, req.file, await slotIdsOf(pool, campaign.id)));
    if (!(await findPositionInCampaign(pool, v.positionId, campaign.id))) throw notFound('Position not found.');
    // R3: one application per position; the unique index (campaign, applicant, position) backs it up.
    const duplicate = async () => new ApiError(409, 'DUPLICATE_APPLICATION', 'You have already applied for this position.', {}, {
      applicationId: await findDuplicate(pool, campaign.id, req.user.id, v.positionId),
    });
    if (await findDuplicate(pool, campaign.id, req.user.id, v.positionId)) throw await duplicate();

    const storedName = await storeCv(req.file.buffer);
    let id;
    try {
      id = await withTransaction(pool, (db) => insertApplication(db, {
        campaignId: campaign.id,
        applicantId: req.user.id,
        positionId: v.positionId,
        fullName: v.fullName,
        studentId: v.studentId,
        email: v.email,
        phone: v.phone,
        faculty: v.faculty,
        studyYear: Number(v.studyYear),
        statement: v.statement,
        availability: v.availability,
        cvFileName: (req.file.originalname || 'cv.pdf').slice(0, 200),
        cvSize: req.file.size,
        cvStoredName: storedName,
      }));
    } catch (err) {
      await removeCv(storedName); // a refused application leaves no file behind
      if (err.code === '23505') throw await duplicate(); // two requests at once: the second meets the unique index
      throw err;
    }
    res.status(201).json({ application: applicantView(await findApplication(pool, id)) });
  });

  // GET /api/applications/:id/cv: the Executive; the applicant who owns it; the interviewer assigned to it in
  // the confirmed schedule. Always served as a PDF that the browser may not sniff into HTML (S5).
  router.get('/applications/:id/cv', authenticate, requireRole(['executive', 'applicant', 'interviewer']), async (req, res) => {
    const a = await findApplication(pool, req.params.id);
    if (!a) throw notFound();
    const { role, id } = req.user;
    const allowed = role === 'executive'
      || (role === 'applicant' && a.applicant_id === id)
      || (role === 'interviewer' && a.schedule_status === 'confirmed' && a.iv_interviewer_id === id);
    if (!allowed) throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to access this resource.');
    const bytes = await readCv(a.cv_storage_name);
    if (!bytes) throw notFound('The CV file is missing.');
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': inlineDisposition(a.cv_original_name),
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    });
    res.send(bytes);
  });

  // GET /api/me/applications (C6, S4): only the caller's own, never the note.
  router.get('/me/applications', applicant, async (req, res) => {
    res.json({ items: (await listMine(pool, req.user.id)).map(applicantView) });
  });

  // GET /api/me/applications/:id (S4): someone else's application is answered like an unknown id.
  router.get('/me/applications/:id', applicant, async (req, res) => {
    const a = await findApplication(pool, req.params.id);
    if (!a || a.applicant_id !== req.user.id) throw notFound();
    res.json({ application: applicantView(a) });
  });

  // GET /api/applications (C7, S1): search, filter, sort and page; stats over the whole campaign.
  router.get('/applications', exec, async (req, res) => {
    const { value, fields } = readListQuery(req.query);
    check(fields);
    const campaign = await findCurrentCampaign(pool);
    const empty = { applications: 0, applicants: 0, submitted: 0, shortlisted: 0, rejected: 0 };
    const r = campaign ? await reviewList(pool, campaign.id, value) : { rows: [], total: 0, stats: empty };
    res.json({ items: r.rows.map(listItem), page: value.page, pageSize: value.pageSize, total: r.total, stats: r.stats });
  });

  // GET /api/applications/export (C7): the same filters, every matching row, as CSV.
  router.get('/applications/export', exec, async (req, res) => {
    const { value, fields } = readListQuery(req.query, { paging: false });
    check(fields);
    const campaign = await findCurrentCampaign(pool);
    const rows = campaign ? (await reviewList(pool, campaign.id, value, { all: true })).rows : [];
    const body = csvRows([
      ['id', 'applicant', 'studentId', 'position', 'status', 'submittedAt'],
      ...rows.map((a) => [a.id, a.full_name, a.student_id, a.position_title, a.status, toIsoString(a.submitted_at)]),
    ]);
    res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="applications.csv"' });
    res.send(body);
  });

  // GET /api/applications/:id (C7): the Executive's view, with the internal note.
  router.get('/applications/:id', exec, async (req, res) => {
    const a = await findApplication(pool, req.params.id);
    if (!a) throw notFound();
    res.json({ application: execView(a) });
  });

  /** Locks an application the Executive may still change: 404, then 409 once the schedule is confirmed. */
  async function changeable(db, id) {
    const r = await db.query(
      `SELECT a.id, st.schedule_status FROM applications a
         LEFT JOIN interview_setups st ON st.campaign_id = a.campaign_id
        WHERE a.id = $1 FOR UPDATE OF a`,
      [id],
    );
    if (!r.rows[0]) throw notFound();
    if (r.rows[0].schedule_status === 'confirmed') {
      throw new ApiError(409, 'SCHEDULE_CONFIRMED', 'The schedule is confirmed: applications are read-only.');
    }
  }

  // PUT /api/applications/:id/note (R4): the note is written on this application only (WHERE id = $1).
  router.put('/applications/:id/note', exec, async (req, res) => {
    const { note } = bodyOf(req);
    await withTransaction(pool, async (db) => {
      await changeable(db, req.params.id);
      if (typeof note !== 'string') check({ note: 'Send the note as text ("" clears it).' });
      if (note.length > 1000) check({ note: 'The note must be at most 1000 characters.' });
      await db.query('UPDATE applications SET note = $2 WHERE id = $1', [req.params.id, note]);
    });
    res.json({ application: execView(await findApplication(pool, req.params.id)) });
  });

  // POST /api/applications/:id/decision (R4): shortlisted or rejected, on this application only.
  router.post('/applications/:id/decision', exec, async (req, res) => {
    const { status } = bodyOf(req);
    await withTransaction(pool, async (db) => {
      await changeable(db, req.params.id);
      if (status !== 'shortlisted' && status !== 'rejected') check({ status: 'status must be shortlisted or rejected.' });
      await db.query('UPDATE applications SET status = $2 WHERE id = $1', [req.params.id, status]);
    });
    res.json({ application: execView(await findApplication(pool, req.params.id)) });
  });

  // Errors of this router in the one error shape; anything else goes on to the app's error handler.
  router.use((err, req, res, next) => {
    if (err instanceof ApiError) return sendError(res, err.status, err.code, err.message, err.fields, err.details);
    if (err instanceof multer.MulterError) {
      const message = err.code === 'LIMIT_FILE_SIZE' ? CV_MESSAGE : 'Send one CV file and the form fields only.';
      return sendError(res, 400, 'VALIDATION', 'Some fields are invalid.', { cv: message });
    }
    return next(err);
  });

  return router;
}
