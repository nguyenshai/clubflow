import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import { withTransaction } from '../db/transaction.js';
import { sendError } from '../errors.js';
import { createAuthenticate, requireRoles } from '../middleware/auth.js';
import { findActiveCampaign, findApplicationRow, buildApplicationExecView } from '../data/schedule.js';
import { csvRows } from '../services/application-csv.js';
import { checkForm, readForm, readListQuery, whereOf } from '../services/application-rules.js';
import { toVietnamIso } from '../services/schedule-rules.js';

const MAX_CV_BYTES = 5 * 1024 * 1024;
const NOT_FOUND = ['NOT_FOUND', 'Application not found.'];
const CLOSED = ['CAMPAIGN_CLOSED', 'Applications for this campaign are closed.'];
const FORBIDDEN = ['FORBIDDEN', 'You do not have access to this.'];

function applicantView(application) {
  const { publishedAt, ...result } = application.result ?? {};
  return {
    id: application.id,
    position: application.position,
    status: application.status,
    submittedAt: application.submittedAt,
    interview: application.interview,
    result: publishedAt ? { ...result, publishedAt } : null,
  };
}

function cleanOriginalName(value) {
  const raw = String(value || 'cv.pdf');
  const decoded = Buffer.from(raw, 'latin1').toString('utf8');
  const name = decoded.includes('\uFFFD') ? raw : decoded;
  return name.replace(/[\\/\r\n"]/g, '').trim() || 'cv.pdf';
}

async function loadApplication(db, id) {
  const row = await findApplicationRow(db, id);
  return row ? buildApplicationExecView(db, row) : null;
}

function cvDisposition(fileName) {
  const safeName = cleanOriginalName(fileName);
  const ascii = safeName
    .replace(/Đ/g, 'D')
    .replace(/đ/g, 'd')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, '_');
  const fallback = ascii || 'cv.pdf';
  const encoded = encodeURIComponent(safeName).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `inline; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}

export function createApplicationsRouter({ pool, jwtSecret, uploadDir }) {
  const router = express.Router();
  const authenticate = createAuthenticate({ jwtSecret });
  const requireApplicant = requireRoles('applicant');
  const requireExecutive = requireRoles('executive');
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_CV_BYTES, files: 1, fields: 20, parts: 21, fieldSize: 64 * 1024 },
  }).single('cv');

  router.post(
    '/applications',
    authenticate,
    requireApplicant,
    async (req, res, next) => {
      const campaign = await findActiveCampaign(pool);
      if (!campaign || campaign.status !== 'open') return sendError(res, 409, ...CLOSED);
      req.applicationCampaign = campaign;
      return next();
    },
    (req, res, next) => {
      upload(req, res, (err) => {
        if (!err) return next();
        const message =
          err.code === 'LIMIT_FILE_SIZE' ? 'The CV must be a PDF of at most 5 MB.' : 'Attach your CV as a PDF.';
        return sendError(res, 400, 'VALIDATION', 'Some fields are invalid.', { cv: message });
      });
    },
    async (req, res) => {
      const values = readForm(req.body);
      const slotResult = await pool.query('SELECT id FROM interview_slots WHERE campaign_id = $1 ORDER BY id', [
        req.applicationCampaign.id,
      ]);
      const fields = checkForm(
        values,
        req.file,
        slotResult.rows.map((row) => row.id),
      );
      if (Object.keys(fields).length) {
        return sendError(res, 400, 'VALIDATION', 'Some fields are invalid.', fields);
      }

      const position = await pool.query('SELECT id FROM positions WHERE campaign_id = $1 AND id = $2', [
        req.applicationCampaign.id,
        values.positionId,
      ]);
      if (!position.rowCount) return sendError(res, 404, 'NOT_FOUND', 'Position not found.');

      const storageName = `${randomUUID()}.pdf`;
      const filePath = path.join(uploadDir, storageName);
      await mkdir(uploadDir, { recursive: true });
      await writeFile(filePath, req.file.buffer, { flag: 'wx' });

      let outcome;
      try {
        outcome = await withTransaction(pool, async (client) => {
          const campaignResult = await client.query('SELECT id, status FROM campaigns WHERE id = $1 FOR UPDATE', [
            req.applicationCampaign.id,
          ]);
          if (!campaignResult.rowCount || campaignResult.rows[0].status !== 'open') {
            return { kind: 'closed' };
          }

          const existing = await client.query(
            `SELECT id FROM applications
             WHERE campaign_id = $1 AND applicant_id = $2 AND position_id = $3`,
            [req.applicationCampaign.id, req.user.id, values.positionId],
          );
          if (existing.rowCount) return { kind: 'duplicate', id: existing.rows[0].id };

          const ids = await client.query("SELECT id FROM applications WHERE campaign_id = $1 AND id ~ '^A[0-9]+$'", [
            req.applicationCampaign.id,
          ]);
          const nextNumber = ids.rows.reduce((max, row) => Math.max(max, Number(row.id.slice(1))), 0) + 1;
          const id = `A${String(nextNumber).padStart(2, '0')}`;
          const inserted = await client.query(
            `INSERT INTO applications
              (id, campaign_id, applicant_id, position_id, full_name, student_id, email, phone,
               faculty, study_year, status, statement, cv_original_name, cv_storage_name, cv_size_bytes)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'submitted', $11, $12, $13, $14)
             RETURNING id`,
            [
              id,
              req.applicationCampaign.id,
              req.user.id,
              values.positionId,
              values.fullName,
              values.studentId,
              values.email,
              values.phone,
              values.faculty,
              Number(values.studyYear),
              values.statement,
              cleanOriginalName(req.file.originalname),
              storageName,
              req.file.size,
            ],
          );
          for (const slotId of values.availability) {
            await client.query(
              'INSERT INTO application_availability (application_id, campaign_id, slot_id) VALUES ($1, $2, $3)',
              [inserted.rows[0].id, req.applicationCampaign.id, slotId],
            );
          }
          return { kind: 'created', id: inserted.rows[0].id };
        });
      } catch (err) {
        await rm(filePath, { force: true });
        if (err.code === '23505') {
          const existing = await pool.query(
            `SELECT id FROM applications
             WHERE campaign_id = $1 AND applicant_id = $2 AND position_id = $3`,
            [req.applicationCampaign.id, req.user.id, values.positionId],
          );
          if (existing.rowCount) {
            return sendError(
              res,
              409,
              'DUPLICATE_APPLICATION',
              'You already applied for this position.',
              {},
              { applicationId: existing.rows[0].id },
            );
          }
        }
        throw err;
      }

      if (outcome.kind === 'closed') {
        await rm(filePath, { force: true });
        return sendError(res, 409, ...CLOSED);
      }
      if (outcome.kind === 'duplicate') {
        await rm(filePath, { force: true });
        return sendError(
          res,
          409,
          'DUPLICATE_APPLICATION',
          'You already applied for this position.',
          {},
          {
            applicationId: outcome.id,
          },
        );
      }
      const application = await loadApplication(pool, outcome.id);
      return res.status(201).json({ application: applicantView(application) });
    },
  );

  router.get('/me/applications', authenticate, requireApplicant, async (req, res) => {
    const result = await pool.query(
      `SELECT id FROM applications WHERE applicant_id = $1 ORDER BY submitted_at ASC, id ASC`,
      [req.user.id],
    );
    const items = [];
    for (const row of result.rows) {
      const application = await loadApplication(pool, row.id);
      if (application) items.push(applicantView(application));
    }
    return res.json({ items });
  });

  router.get('/me/applications/:id', authenticate, requireApplicant, async (req, res) => {
    const row = await pool.query('SELECT id FROM applications WHERE id = $1 AND applicant_id = $2', [
      req.params.id,
      req.user.id,
    ]);
    if (!row.rowCount) return sendError(res, 404, ...NOT_FOUND);
    const application = await loadApplication(pool, row.rows[0].id);
    return res.json({ application: applicantView(application) });
  });

  router.get('/applications', authenticate, requireExecutive, async (req, res) => {
    const parsed = readListQuery(req.query);
    if (Object.keys(parsed.fields).length) {
      return sendError(res, 400, 'VALIDATION', 'Some fields are invalid.', parsed.fields);
    }
    const campaign = await findActiveCampaign(pool);
    if (!campaign) {
      return res.json({
        items: [],
        page: parsed.value.page,
        pageSize: parsed.value.pageSize,
        total: 0,
        stats: { applications: 0, applicants: 0, submitted: 0, shortlisted: 0, rejected: 0 },
      });
    }

    const { where, params } = whereOf(campaign.id, parsed.value);
    const limitParam = params.length + 1;
    const offsetParam = params.length + 2;
    const [itemsResult, countResult, statsResult] = await Promise.all([
      pool.query(
        `SELECT a.id, a.applicant_id, a.full_name, a.student_id, a.status, a.submitted_at,
                ar.decision AS result_decision, ar.published_at AS result_published_at,
                p.id AS position_id, p.title AS position_title
         FROM applications a
         JOIN positions p ON p.campaign_id = a.campaign_id AND p.id = a.position_id
         LEFT JOIN application_results ar ON ar.application_id = a.id
         WHERE ${where}
         ORDER BY ${parsed.value.orderBy}, a.id ${parsed.value.order}
         LIMIT $${limitParam} OFFSET $${offsetParam}`,
        [...params, parsed.value.pageSize, (parsed.value.page - 1) * parsed.value.pageSize],
      ),
      pool.query(
        `SELECT count(*)::int AS total FROM applications a
         JOIN positions p ON p.campaign_id = a.campaign_id AND p.id = a.position_id
         WHERE ${where}`,
        params,
      ),
      pool.query(
        `SELECT count(*)::int AS applications, count(DISTINCT applicant_id)::int AS applicants,
                count(*) FILTER (WHERE status = 'submitted')::int AS submitted,
                count(*) FILTER (WHERE status = 'shortlisted')::int AS shortlisted,
                count(*) FILTER (WHERE status = 'rejected')::int AS rejected
         FROM applications WHERE campaign_id = $1`,
        [campaign.id],
      ),
    ]);

    return res.json({
      items: itemsResult.rows.map((row) => ({
        id: row.id,
        applicant: { id: row.applicant_id, name: row.full_name, studentId: row.student_id },
        position: { id: row.position_id, title: row.position_title },
        status: row.status,
        submittedAt: toVietnamIso(row.submitted_at),
        result: row.result_decision
          ? {
              decision: row.result_decision,
              publishedAt: toVietnamIso(row.result_published_at),
            }
          : null,
      })),
      page: parsed.value.page,
      pageSize: parsed.value.pageSize,
      total: countResult.rows[0].total,
      stats: statsResult.rows[0],
    });
  });

  router.get('/applications/export', authenticate, requireExecutive, async (req, res) => {
    const parsed = readListQuery(req.query, { paging: false });
    if (Object.keys(parsed.fields).length) {
      return sendError(res, 400, 'VALIDATION', 'Some fields are invalid.', parsed.fields);
    }
    const campaign = await findActiveCampaign(pool);
    let rows = [];
    if (campaign) {
      const { where, params } = whereOf(campaign.id, parsed.value);
      const result = await pool.query(
        `SELECT a.id, a.full_name, a.student_id, p.title AS position_title, a.status, a.submitted_at
         FROM applications a
         JOIN positions p ON p.campaign_id = a.campaign_id AND p.id = a.position_id
         WHERE ${where}
         ORDER BY ${parsed.value.orderBy}, a.id ${parsed.value.order}`,
        params,
      );
      rows = result.rows.map((row) => [
        row.id,
        row.full_name,
        row.student_id,
        row.position_title,
        row.status,
        toVietnamIso(row.submitted_at),
      ]);
    }
    res.set('Content-Type', 'text/csv; charset=utf-8');
    res.set('Content-Disposition', 'attachment; filename="applications.csv"');
    return res.send(csvRows([['id', 'applicant', 'studentId', 'position', 'status', 'submittedAt'], ...rows]));
  });

  router.get('/applications/:id/cv', authenticate, async (req, res) => {
    const result = await pool.query(
      `SELECT a.applicant_id, a.cv_storage_name, a.cv_original_name, i.interviewer_id,
              s.schedule_status
       FROM applications a
       LEFT JOIN interviews i ON i.application_id = a.id
       LEFT JOIN interview_setups s ON s.campaign_id = a.campaign_id
       WHERE a.id = $1`,
      [req.params.id],
    );
    if (!result.rowCount) return sendError(res, 404, ...NOT_FOUND);
    const row = result.rows[0];
    const permitted =
      req.user.role === 'executive' ||
      (req.user.role === 'applicant' && req.user.id === row.applicant_id) ||
      (req.user.role === 'interviewer' && req.user.id === row.interviewer_id && row.schedule_status === 'confirmed');
    if (!permitted) return sendError(res, 403, ...FORBIDDEN);
    if (!row.cv_storage_name) return sendError(res, 404, 'NOT_FOUND', 'CV not found.');

    let file;
    try {
      file = await readFile(path.join(uploadDir, row.cv_storage_name));
    } catch (err) {
      if (err.code === 'ENOENT') return sendError(res, 404, 'NOT_FOUND', 'CV not found.');
      throw err;
    }
    res.set('Content-Type', 'application/pdf');
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Content-Disposition', cvDisposition(row.cv_original_name));
    return res.send(file);
  });

  router.get('/applications/:id', authenticate, requireExecutive, async (req, res) => {
    const application = await loadApplication(pool, req.params.id);
    if (!application) return sendError(res, 404, ...NOT_FOUND);
    return res.json({ application });
  });

  router.put('/applications/:id/note', authenticate, requireExecutive, async (req, res) => {
    const note = req.body?.note;
    if (typeof note !== 'string' || note.length > 1000) {
      return sendError(res, 400, 'VALIDATION', 'Some fields are invalid.', {
        note: typeof note === 'string' ? 'The note must be at most 1000 characters.' : 'Enter a note.',
      });
    }
    const outcome = await withTransaction(pool, async (client) => {
      const app = await client.query('SELECT id, campaign_id FROM applications WHERE id = $1 FOR UPDATE', [
        req.params.id,
      ]);
      if (!app.rowCount) return { kind: 'missing' };
      const setup = await client.query(
        'SELECT schedule_status FROM interview_setups WHERE campaign_id = $1 FOR UPDATE',
        [app.rows[0].campaign_id],
      );
      if (setup.rows[0]?.schedule_status === 'confirmed') return { kind: 'locked' };
      await client.query('UPDATE applications SET note = $1 WHERE id = $2', [note, req.params.id]);
      return { kind: 'saved' };
    });
    if (outcome.kind === 'missing') return sendError(res, 404, ...NOT_FOUND);
    if (outcome.kind === 'locked') {
      return sendError(res, 409, 'SCHEDULE_CONFIRMED', 'Applications are read-only after schedule confirmation.');
    }
    return res.json({ application: await loadApplication(pool, req.params.id) });
  });

  router.post('/applications/:id/decision', authenticate, requireExecutive, async (req, res) => {
    const status = req.body?.status;
    if (status !== 'shortlisted' && status !== 'rejected') {
      return sendError(res, 400, 'VALIDATION', 'Some fields are invalid.', {
        status: 'status must be shortlisted or rejected.',
      });
    }
    const outcome = await withTransaction(pool, async (client) => {
      const app = await client.query('SELECT id, campaign_id FROM applications WHERE id = $1 FOR UPDATE', [
        req.params.id,
      ]);
      if (!app.rowCount) return { kind: 'missing' };
      const setup = await client.query(
        'SELECT schedule_status FROM interview_setups WHERE campaign_id = $1 FOR UPDATE',
        [app.rows[0].campaign_id],
      );
      if (setup.rows[0]?.schedule_status === 'confirmed') return { kind: 'locked' };
      await client.query('UPDATE applications SET status = $1 WHERE id = $2', [status, req.params.id]);
      return { kind: 'saved' };
    });
    if (outcome.kind === 'missing') return sendError(res, 404, ...NOT_FOUND);
    if (outcome.kind === 'locked') {
      return sendError(res, 409, 'SCHEDULE_CONFIRMED', 'Applications are read-only after schedule confirmation.');
    }
    return res.json({ application: await loadApplication(pool, req.params.id) });
  });

  return router;
}
