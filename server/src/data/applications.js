// Application queries (04-applications.md) and the three views of an application.
// Request values are always $n parameters; the only SQL pieces chosen at run time come from fixed lists.
import { whereOf } from '../services/list-query.js';
import { toIsoString } from '../routes/campaigns.js';

// One application with its position, department, availability, schedule state, interview and result.
// The interview's times are the setup's day plus the slot's times, in Vietnam time.
const SELECT = `
  SELECT a.*, p.title AS position_title, d.name AS department,
         ARRAY(SELECT av.slot_id FROM application_availability av
                WHERE av.application_id = a.id ORDER BY av.slot_id) AS availability,
         st.schedule_status,
         i.id AS iv_id, i.room_id AS iv_room_id, r.name AS iv_room_name,
         i.interviewer_id AS iv_interviewer_id, u.name AS iv_interviewer_name,
         to_char(st.interview_date, 'YYYY-MM-DD') || 'T' || to_char(sl.starts_at, 'HH24:MI') || ':00+07:00' AS iv_start,
         to_char(st.interview_date, 'YYYY-MM-DD') || 'T' || to_char(sl.ends_at, 'HH24:MI') || ':00+07:00' AS iv_end,
         res.decision AS result_decision, res.published_at AS result_published_at
    FROM applications a
    JOIN positions p ON p.campaign_id = a.campaign_id AND p.id = a.position_id
    JOIN departments d ON d.campaign_id = p.campaign_id AND d.id = p.department_id
    LEFT JOIN interview_setups st ON st.campaign_id = a.campaign_id
    LEFT JOIN interviews i ON i.application_id = a.id
    LEFT JOIN interview_slots sl ON sl.campaign_id = i.campaign_id AND sl.id = i.slot_id
    LEFT JOIN rooms r ON r.id = i.room_id
    LEFT JOIN users u ON u.id = i.interviewer_id
    LEFT JOIN application_results res ON res.application_id = a.id`;

/** The interview of an application, shown once the schedule is confirmed. */
const interviewOf = (a) =>
  a.schedule_status === 'confirmed' && a.iv_id
    ? {
        id: a.iv_id,
        start: a.iv_start,
        end: a.iv_end,
        room: { id: a.iv_room_id, name: a.iv_room_name },
        interviewer: { id: a.iv_interviewer_id, name: a.iv_interviewer_name },
      }
    : null;
const resultOf = (a) =>
  a.result_decision ? { decision: a.result_decision, publishedAt: toIsoString(a.result_published_at) ?? null } : null;
const positionOf = (a) => ({ id: a.position_id, title: a.position_title, department: a.department });

/** What the applicant sees: no note, and the result only once it is published. */
export const applicantView = (a) => ({
  id: a.id,
  position: positionOf(a),
  status: a.status,
  submittedAt: toIsoString(a.submitted_at),
  interview: interviewOf(a),
  result: a.result_published_at ? resultOf(a) : null,
});

/** What the Executive sees. */
export const execView = (a) => ({
  id: a.id,
  campaignId: a.campaign_id,
  applicant: {
    id: a.applicant_id,
    name: a.full_name,
    studentId: a.student_id,
    email: a.email,
    phone: a.phone,
    faculty: a.faculty,
    studyYear: a.study_year,
  },
  position: positionOf(a),
  status: a.status,
  submittedAt: toIsoString(a.submitted_at),
  statement: a.statement,
  availability: a.availability,
  cv: { fileName: a.cv_original_name, size: Number(a.cv_size_bytes) },
  note: a.note ?? '',
  interview: interviewOf(a),
  result: resultOf(a),
});

export const listItem = (a) => ({
  id: a.id,
  applicant: { id: a.applicant_id, name: a.full_name, studentId: a.student_id },
  position: { id: a.position_id, title: a.position_title },
  status: a.status,
  submittedAt: toIsoString(a.submitted_at),
});

export async function findApplication(db, id) {
  return (await db.query(`${SELECT} WHERE a.id = $1`, [id])).rows[0] ?? null;
}

/** The position if it belongs to the campaign. */
export async function findPositionInCampaign(db, positionId, campaignId) {
  const r = await db.query('SELECT id FROM positions WHERE id = $1 AND campaign_id = $2', [positionId, campaignId]);
  return r.rows[0] ?? null;
}

/** The slot ids of the campaign's interview setup (the only values availability may take). */
export async function slotIdsOf(db, campaignId) {
  const r = await db.query('SELECT id FROM interview_slots WHERE campaign_id = $1 ORDER BY starts_at', [campaignId]);
  return r.rows.map((s) => s.id);
}

/**
 * Stores an application and its availability; returns the new id, the next number after the highest
 * (A13 on a fresh seed). The table lock makes two requests at once take numbers one after the other.
 */
export async function insertApplication(db, a) {
  await db.query('LOCK TABLE applications IN SHARE ROW EXCLUSIVE MODE');
  const n = (await db.query("SELECT coalesce(max(substring(id FROM 2)::int), 0) + 1 AS n FROM applications WHERE id ~ '^A[0-9]+$'")).rows[0].n;
  const id = `A${String(n).padStart(2, '0')}`;
  await db.query(
    `INSERT INTO applications (id, campaign_id, applicant_id, position_id, full_name, student_id, email, phone, faculty,
       study_year, status, statement, cv_original_name, cv_storage_name, cv_size_bytes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'submitted', $11, $12, $13, $14)`,
    [id, a.campaignId, a.applicantId, a.positionId, a.fullName, a.studentId, a.email, a.phone, a.faculty,
      a.studyYear, a.statement, a.cvFileName, a.cvStoredName, a.cvSize],
  );
  for (const slotId of a.availability) {
    await db.query('INSERT INTO application_availability (application_id, campaign_id, slot_id) VALUES ($1, $2, $3)', [id, a.campaignId, slotId]);
  }
  return id;
}

/** The id of this applicant's application for a position of the campaign, if there is one (R3). */
export async function findDuplicate(db, campaignId, applicantId, positionId) {
  const r = await db.query(
    'SELECT id FROM applications WHERE campaign_id = $1 AND applicant_id = $2 AND position_id = $3',
    [campaignId, applicantId, positionId],
  );
  return r.rows[0]?.id ?? null;
}

/** One applicant's applications, oldest first (S4: the WHERE clause is the caller's id from the token). */
export async function listMine(db, applicantId) {
  return (await db.query(`${SELECT} WHERE a.applicant_id = $1 ORDER BY a.submitted_at, a.id`, [applicantId])).rows;
}

/** The review list: one page (or every row when `all`), the total and the campaign-wide stats. */
export async function reviewList(db, campaignId, v, { all = false } = {}) {
  const { where, params } = whereOf(campaignId, v);
  const from = 'FROM applications a JOIN positions p ON p.campaign_id = a.campaign_id AND p.id = a.position_id';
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
