// Application queries (04-applications.md) and the three views of an application.
// Request values are always $n parameters; the only SQL pieces chosen at run time come from fixed lists.
import { pool } from './pool.js';
import { whereOf } from '../services/list-query.js';

const SELECT = `
  SELECT a.*, p.title AS position_title, d.name AS department, s.status AS schedule_status,
         i.id AS iv_id, i.start_at AS iv_start, i.end_at AS iv_end, i.room_id AS iv_room_id, r.name AS iv_room_name,
         i.interviewer_id AS iv_interviewer_id, u.name AS iv_interviewer_name
    FROM applications a
    JOIN positions p ON p.id = a.position_id
    JOIN departments d ON d.id = p.department_id
    LEFT JOIN schedules s ON s.campaign_id = a.campaign_id
    LEFT JOIN interviews i ON i.application_id = a.id
    LEFT JOIN rooms r ON r.id = i.room_id
    LEFT JOIN users u ON u.id = i.interviewer_id`;

/** The interview of an application, shown once the schedule is confirmed. */
const interviewOf = (a) => (a.schedule_status === 'confirmed' && a.iv_id
  ? { id: a.iv_id, start: a.iv_start, end: a.iv_end, room: { id: a.iv_room_id, name: a.iv_room_name }, interviewer: { id: a.iv_interviewer_id, name: a.iv_interviewer_name } }
  : null);
const resultOf = (a) => (a.result_decision ? { decision: a.result_decision, publishedAt: a.result_published_at } : null);
const positionOf = (a) => ({ id: a.position_id, title: a.position_title, department: a.department });

/** What the applicant sees: no note, and the result only once it is published. */
export const applicantView = (a) => ({
  id: a.id,
  position: positionOf(a),
  status: a.status,
  submittedAt: a.submitted_at,
  interview: interviewOf(a),
  result: a.result_published_at ? resultOf(a) : null,
});

/** What the Executive sees. */
export const execView = (a) => ({
  id: a.id,
  campaignId: a.campaign_id,
  applicant: { id: a.applicant_id, name: a.full_name, studentId: a.student_id, email: a.email, phone: a.phone, faculty: a.faculty, studyYear: a.study_year },
  position: positionOf(a),
  status: a.status,
  submittedAt: a.submitted_at,
  statement: a.statement,
  availability: a.availability,
  cv: { fileName: a.cv_file_name, size: a.cv_size },
  note: a.note,
  interview: interviewOf(a),
  result: resultOf(a),
});

export async function findApplication(id, db = pool) {
  return (await db.query(`${SELECT} WHERE a.id = $1`, [id])).rows[0] ?? null;
}

/** The position if it belongs to the campaign. */
export async function findPositionInCampaign(positionId, campaignId, db = pool) {
  const r = await db.query(
    'SELECT p.id FROM positions p JOIN departments d ON d.id = p.department_id WHERE p.id = $1 AND d.campaign_id = $2',
    [positionId, campaignId],
  );
  return r.rows[0] ?? null;
}

export async function insertApplication(db, a) {
  const n = (await db.query("SELECT nextval('application_no') AS n")).rows[0].n;
  const id = `A${String(n).padStart(2, '0')}`;
  await db.query(
    `INSERT INTO applications (id, campaign_id, applicant_id, position_id, full_name, student_id, email, phone, faculty,
       study_year, status, submitted_at, statement, availability, cv_file_name, cv_size, cv_stored_name)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'submitted', $11, $12, $13, $14, $15, $16)`,
    [id, a.campaignId, a.applicantId, a.positionId, a.fullName, a.studentId, a.email, a.phone, a.faculty,
      a.studyYear, a.submittedAt, a.statement, a.availability, a.cvFileName, a.cvSize, a.cvStoredName],
  );
  return id;
}

/** The id of this applicant's application for a position, if there is one (R3). */
export async function findDuplicate(applicantId, positionId, db = pool) {
  const r = await db.query('SELECT id FROM applications WHERE applicant_id = $1 AND position_id = $2', [applicantId, positionId]);
  return r.rows[0]?.id ?? null;
}

/** One applicant's applications, oldest first (S4: the WHERE clause is the caller's id from the token). */
export async function listMine(applicantId, db = pool) {
  return (await db.query(`${SELECT} WHERE a.applicant_id = $1 ORDER BY a.submitted_at, a.id`, [applicantId])).rows;
}

export const listItem = (a) => ({
  id: a.id,
  applicant: { id: a.applicant_id, name: a.full_name, studentId: a.student_id },
  position: { id: a.position_id, title: a.position_title },
  status: a.status,
  submittedAt: a.submitted_at,
});

/** The review list: one page (or every row when page is null), the total and the campaign-wide stats. */
export async function reviewList(campaignId, v, { all = false } = {}, db = pool) {
  const { where, params } = whereOf(campaignId, v);
  const from = 'FROM applications a JOIN positions p ON p.id = a.position_id';
  // Page and page size are request data: parameters of the rows query only (the counts take none).
  const paging = all ? '' : ` LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
  const pageParams = all ? [] : [v.pageSize, (v.page - 1) * v.pageSize];
  const [rows, total, stats] = await Promise.all([
    db.query(`SELECT a.*, p.title AS position_title ${from} WHERE ${where} ORDER BY ${v.orderBy}, a.id${paging}`, [...params, ...pageParams]),
    db.query(`SELECT count(*)::int AS n ${from} WHERE ${where}`, params),
    db.query(
      `SELECT count(*)::int AS applications, count(DISTINCT applicant_id)::int AS applicants,
              count(*) FILTER (WHERE status = 'submitted')::int AS submitted,
              count(*) FILTER (WHERE status = 'shortlisted')::int AS shortlisted,
              count(*) FILTER (WHERE status = 'rejected')::int AS rejected
         FROM applications WHERE campaign_id = $1`,
      [campaignId],
    ),
  ]);
  return { rows: rows.rows, total: total.rows[0].n, stats: stats.rows[0] };
}
