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
import { applicantView, findApplication, findPositionInCampaign, insertApplication, findDuplicate } from '../data/applications.js';

export const applicationRoutes = Router();
const applicant = requireRole(['applicant']);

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
