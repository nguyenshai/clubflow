import { computeStats, dateOf, recomputeConflicts, timeOf, toVietnamIso } from '../services/schedule-rules.js';

export async function findActiveCampaign(db, forUpdate = false) {
  const lock = forUpdate ? ' FOR UPDATE' : '';
  let result = await db.query(
    `SELECT id, status, closes_at FROM campaigns
     WHERE status = 'open' ORDER BY opened_at DESC LIMIT 1${lock}`,
  );
  let campaign = result.rows[0];
  if (!campaign) {
    result = await db.query(
      `SELECT id, status, closes_at FROM campaigns
       WHERE status = 'closed' ORDER BY opened_at DESC LIMIT 1${lock}`,
    );
    campaign = result.rows[0];
  }
  return campaign ?? null;
}

export async function findSetupRow(db, campaignId, forUpdate = false) {
  const lock = forUpdate ? ' FOR UPDATE' : '';
  const result = await db.query(
    `SELECT campaign_id, interview_date, window_start, window_end,
            slot_duration_minutes, schedule_status, saved_at, confirmed_at
     FROM interview_setups WHERE campaign_id = $1${lock}`,
    [campaignId],
  );
  return result.rows[0] ?? null;
}

export async function readGenerationContext(db, campaignId) {
  const [roomResult, qualResult, availResult, appResult, appAvailResult] = await Promise.all([
    db.query(
      `SELECT r.id, r.name
       FROM interview_setup_rooms sr
       JOIN rooms r ON r.id = sr.room_id
       WHERE sr.campaign_id = $1
       ORDER BY r.id`,
      [campaignId],
    ),
    db.query(
      `SELECT q.interviewer_id, u.name, q.position_id
       FROM interviewer_position_qualifications q
       JOIN users u ON u.id = q.interviewer_id
       WHERE q.campaign_id = $1
       ORDER BY q.interviewer_id, q.position_id`,
      [campaignId],
    ),
    db.query(
      `SELECT interviewer_id, starts_at, ends_at
       FROM interviewer_availability
       WHERE campaign_id = $1
       ORDER BY interviewer_id, starts_at, ends_at`,
      [campaignId],
    ),
    db.query(
      `SELECT a.id, a.campaign_id, a.applicant_id, a.position_id, a.full_name, a.student_id,
              a.email, a.phone, a.faculty, a.study_year, a.status, a.submitted_at,
              a.statement, a.cv_original_name, a.cv_size_bytes, a.note,
              p.title AS position_title, d.name AS department_name
       FROM applications a
       JOIN positions p ON p.campaign_id = a.campaign_id AND p.id = a.position_id
       JOIN departments d ON d.campaign_id = p.campaign_id AND d.id = p.department_id
       WHERE a.campaign_id = $1
       ORDER BY a.id`,
      [campaignId],
    ),
    db.query(
      `SELECT application_id, slot_id
       FROM application_availability
       WHERE campaign_id = $1
       ORDER BY application_id, slot_id`,
      [campaignId],
    ),
  ]);

  const interviewerMap = new Map();
  for (const row of qualResult.rows) {
    let entry = interviewerMap.get(row.interviewer_id);
    if (!entry) {
      entry = {
        userId: row.interviewer_id,
        name: row.name,
        positionIds: [],
        availability: [],
      };
      interviewerMap.set(row.interviewer_id, entry);
    }
    entry.positionIds.push(row.position_id);
  }
  for (const row of availResult.rows) {
    const entry = interviewerMap.get(row.interviewer_id);
    if (entry) {
      entry.availability.push({
        start: timeOf(row.starts_at),
        end: timeOf(row.ends_at),
      });
    }
  }

  const availabilityByAppId = new Map();
  for (const row of appAvailResult.rows) {
    let set = availabilityByAppId.get(row.application_id);
    if (!set) {
      set = new Set();
      availabilityByAppId.set(row.application_id, set);
    }
    set.add(row.slot_id);
  }

  return {
    setupRooms: roomResult.rows,
    interviewers: [...interviewerMap.values()],
    applications: appResult.rows,
    availabilityByAppId,
  };
}

function formatInterviewRow(row, interviewDate) {
  const hasSlot = Boolean(row.slot_id && row.starts_at && row.ends_at && interviewDate);
  return {
    id: row.id,
    applicationId: row.application_id,
    applicant: {
      id: row.applicant_id,
      name: row.applicant_name,
      studentId: row.student_id,
    },
    position: {
      id: row.position_id,
      title: row.position_title,
      department: row.department_name,
    },
    state: row.state,
    slotId: hasSlot ? row.slot_id : null,
    start: hasSlot ? `${interviewDate}T${timeOf(row.starts_at)}:00+07:00` : null,
    end: hasSlot ? `${interviewDate}T${timeOf(row.ends_at)}:00+07:00` : null,
    room: row.room_id && row.room_name ? { id: row.room_id, name: row.room_name } : null,
    interviewer:
      row.interviewer_id && row.interviewer_name ? { id: row.interviewer_id, name: row.interviewer_name } : null,
    reason: row.state === 'unassigned' ? (row.reason ?? null) : null,
    conflict: null,
  };
}

export async function readScheduleItems(db, campaignId, setupRow) {
  if (!setupRow || setupRow.schedule_status === 'none') return [];
  const interviewDate = dateOf(setupRow.interview_date);
  const result = await db.query(
    `SELECT i.id, i.application_id, i.campaign_id, i.slot_id, i.room_id, i.interviewer_id,
            i.state, i.reason,
            a.applicant_id, a.full_name AS applicant_name, a.student_id, a.position_id,
            p.title AS position_title, d.name AS department_name,
            sl.starts_at, sl.ends_at,
            r.name AS room_name,
            u.name AS interviewer_name
     FROM interviews i
     JOIN applications a ON a.id = i.application_id
     JOIN positions p ON p.campaign_id = a.campaign_id AND p.id = a.position_id
     JOIN departments d ON d.campaign_id = p.campaign_id AND d.id = p.department_id
     LEFT JOIN interview_slots sl ON sl.campaign_id = i.campaign_id AND sl.id = i.slot_id
     LEFT JOIN rooms r ON r.id = i.room_id
     LEFT JOIN users u ON u.id = i.interviewer_id
     WHERE i.campaign_id = $1
     ORDER BY i.id`,
    [campaignId],
  );
  const items = result.rows.map((row) => formatInterviewRow(row, interviewDate));
  return recomputeConflicts(items, setupRow.schedule_status === 'confirmed');
}

export async function buildScheduleResponse(db, campaignId, setupRow) {
  if (!campaignId) {
    return {
      campaignId: null,
      status: 'none',
      interviewDate: null,
      windowStart: null,
      windowEnd: null,
      slotDuration: 20,
      savedAt: null,
      confirmedAt: null,
      stats: computeStats([]),
      items: [],
    };
  }
  const items = await readScheduleItems(db, campaignId, setupRow);
  return {
    campaignId,
    status: setupRow?.schedule_status ?? 'none',
    interviewDate: dateOf(setupRow?.interview_date),
    windowStart: setupRow?.window_start ? timeOf(setupRow.window_start) : null,
    windowEnd: setupRow?.window_end ? timeOf(setupRow.window_end) : null,
    slotDuration: setupRow?.slot_duration_minutes ?? 20,
    savedAt: toVietnamIso(setupRow?.saved_at),
    confirmedAt: toVietnamIso(setupRow?.confirmed_at),
    stats: computeStats(items),
    items,
  };
}

export async function saveGeneratedSchedule(client, campaignId, params, slots, items) {
  await client.query('DELETE FROM interviews WHERE campaign_id = $1', [campaignId]);

  const usedSlotsRes = await client.query(
    'SELECT DISTINCT slot_id FROM application_availability WHERE campaign_id = $1',
    [campaignId],
  );
  const usedSlotIds = usedSlotsRes.rows.map((r) => r.slot_id);

  for (const slot of slots) {
    await client.query(
      `INSERT INTO interview_slots (campaign_id, id, starts_at, ends_at)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (campaign_id, id) DO UPDATE SET
         starts_at = EXCLUDED.starts_at,
         ends_at = EXCLUDED.ends_at`,
      [campaignId, slot.id, slot.startsAt, slot.endsAt],
    );
  }

  const keepSlotIds = [...new Set([...slots.map((s) => s.id), ...usedSlotIds])];
  await client.query('DELETE FROM interview_slots WHERE campaign_id = $1 AND NOT (id = ANY($2::text[]))', [
    campaignId,
    keepSlotIds,
  ]);

  await client.query(
    `UPDATE interview_setups
     SET interview_date = $2,
         window_start = $3,
         window_end = $4,
         slot_duration_minutes = $5,
         schedule_status = 'draft',
         saved_at = NULL,
         confirmed_at = NULL
     WHERE campaign_id = $1`,
    [campaignId, params.interviewDate, params.windowStart, params.windowEnd, params.slotDuration],
  );

  for (const item of items) {
    await client.query(
      `INSERT INTO interviews
         (id, application_id, campaign_id, slot_id, room_id, interviewer_id, state, reason)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        item.id,
        item.applicationId,
        campaignId,
        item.slotId,
        item.room?.id ?? null,
        item.interviewer?.id ?? null,
        item.state,
        item.reason,
      ],
    );
  }
}

export async function readAllRoomsAndInterviewers(db) {
  const [roomsRes, interviewersRes] = await Promise.all([
    db.query('SELECT id, name FROM rooms ORDER BY id'),
    db.query("SELECT id, name FROM users WHERE role = 'interviewer' ORDER BY id"),
  ]);
  return {
    rooms: roomsRes.rows,
    interviewers: interviewersRes.rows,
  };
}

export async function persistAssignmentAndConflicts(
  client,
  targetId,
  { slotId, roomId, interviewerId },
  recomputedItems,
) {
  const target = recomputedItems.find((item) => item.id === targetId);
  await client.query(
    `UPDATE interviews
     SET slot_id = $2, room_id = $3, interviewer_id = $4, state = $5, reason = $6
     WHERE id = $1`,
    [targetId, slotId, roomId, interviewerId, target.state, null],
  );
  for (const item of recomputedItems) {
    if (item.id === targetId) continue;
    await client.query('UPDATE interviews SET state = $2 WHERE id = $1', [item.id, item.state]);
  }
}

export async function markScheduleSaved(db, campaignId, savedAt) {
  await db.query('UPDATE interview_setups SET saved_at = $2 WHERE campaign_id = $1', [campaignId, savedAt]);
}

export async function listCampaignApplications(db, campaignId) {
  const result = await db.query(
    `SELECT a.id, a.campaign_id, a.applicant_id, a.position_id, a.full_name, a.student_id,
            a.email, a.phone, a.faculty, a.study_year, a.status, a.submitted_at,
            a.statement, a.cv_original_name, a.cv_size_bytes, a.note,
            p.title AS position_title, d.name AS department_name
     FROM applications a
     JOIN positions p ON p.campaign_id = a.campaign_id AND p.id = a.position_id
     JOIN departments d ON d.campaign_id = p.campaign_id AND d.id = p.department_id
     WHERE a.campaign_id = $1
     ORDER BY a.id`,
    [campaignId],
  );
  return result.rows;
}

export async function confirmScheduleInDb(client, campaignId, confirmedAt, items, interviewDate) {
  await client.query(
    "UPDATE interview_setups SET schedule_status = 'confirmed', confirmed_at = $2 WHERE campaign_id = $1",
    [campaignId, confirmedAt],
  );
  await client.query("UPDATE interviews SET state = 'confirmed' WHERE campaign_id = $1", [campaignId]);

  for (const item of items) {
    const startClock = item.start.slice(11, 16);
    const endClock = item.end.slice(11, 16);
    const title = `Interview scheduled for ${item.position.title}`;
    const message = `Your interview for ${item.position.title} is on ${interviewDate} (${startClock}–${endClock}) in ${item.room.name} with ${item.interviewer.name}.`;
    await client.query(
      `INSERT INTO notifications (user_id, type, application_id, title, message, created_at)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [item.applicant.id, 'schedule_confirmed', item.applicationId, title, message, confirmedAt],
    );
  }
}

export async function findInterviewWithSetup(db, interviewId, forUpdate = false) {
  const lock = forUpdate ? ' FOR UPDATE' : '';
  const result = await db.query(
    `SELECT i.id, i.application_id, i.campaign_id, i.slot_id, i.room_id, i.interviewer_id,
            i.state, i.reason, s.schedule_status, s.interview_date
     FROM interviews i
     JOIN interview_setups s ON s.campaign_id = i.campaign_id
     WHERE i.id = $1${lock}`,
    [interviewId],
  );
  return result.rows[0] ?? null;
}

export async function findAssessmentByInterviewId(db, interviewId) {
  const result = await db.query(
    `SELECT asmt.interview_id, asmt.interviewer_id, asmt.answers, asmt.submitted_at,
            i.application_id, u.name AS interviewer_name
     FROM assessments asmt
     JOIN interviews i ON i.id = asmt.interview_id
     JOIN users u ON u.id = asmt.interviewer_id
     WHERE asmt.interview_id = $1`,
    [interviewId],
  );
  const row = result.rows[0];
  if (!row) return null;
  const answers = typeof row.answers === 'string' ? JSON.parse(row.answers) : row.answers;
  return {
    id: answers.id,
    interviewId: row.interview_id,
    applicationId: row.application_id,
    interviewer: { id: row.interviewer_id, name: row.interviewer_name },
    score: answers.score,
    recommendation: answers.recommendation,
    comments: answers.comments,
    submittedAt: toVietnamIso(row.submitted_at),
  };
}

export async function insertAssessment(
  client,
  { interviewId, interviewerId, score, recommendation, comments, submittedAt },
) {
  const countRes = await client.query('SELECT count(*)::int AS count FROM assessments');
  const id = `AS${String((countRes.rows[0]?.count ?? 0) + 1).padStart(2, '0')}`;
  const answers = JSON.stringify({ id, score, recommendation, comments });
  await client.query(
    `INSERT INTO assessments (interview_id, interviewer_id, answers, submitted_at)
     VALUES ($1, $2, $3, $4)`,
    [interviewId, interviewerId, answers, submittedAt],
  );
  return id;
}

export async function findApplicationRow(db, applicationId, forUpdate = false) {
  const lock = forUpdate ? ' FOR UPDATE' : '';
  const result = await db.query(
    `SELECT a.id, a.campaign_id, a.applicant_id, a.position_id, a.full_name, a.student_id,
            a.email, a.phone, a.faculty, a.study_year, a.status, a.submitted_at,
            a.statement, a.cv_original_name, a.cv_storage_name, a.cv_size_bytes, a.note,
            p.title AS position_title, d.name AS department_name
     FROM applications a
     JOIN positions p ON p.campaign_id = a.campaign_id AND p.id = a.position_id
     JOIN departments d ON d.campaign_id = p.campaign_id AND d.id = p.department_id
     WHERE a.id = $1${lock}`,
    [applicationId],
  );
  return result.rows[0] ?? null;
}

export async function findResultRow(db, applicationId) {
  const result = await db.query(
    'SELECT application_id, decision, published_at FROM application_results WHERE application_id = $1',
    [applicationId],
  );
  return result.rows[0] ?? null;
}

export async function buildApplicationExecView(db, appRow) {
  const [availRes, ivRes, resultRow] = await Promise.all([
    db.query('SELECT slot_id FROM application_availability WHERE application_id = $1 ORDER BY slot_id', [appRow.id]),
    db.query(
      `SELECT i.id, i.slot_id, i.room_id, i.interviewer_id, i.state,
              sl.starts_at, sl.ends_at,
              r.name AS room_name,
              u.name AS interviewer_name,
              s.interview_date, s.schedule_status
       FROM interviews i
       JOIN interview_setups s ON s.campaign_id = i.campaign_id
       LEFT JOIN interview_slots sl ON sl.campaign_id = i.campaign_id AND sl.id = i.slot_id
       LEFT JOIN rooms r ON r.id = i.room_id
       LEFT JOIN users u ON u.id = i.interviewer_id
       WHERE i.application_id = $1`,
      [appRow.id],
    ),
    findResultRow(db, appRow.id),
  ]);

  const iv = ivRes.rows[0];
  const ivDate = dateOf(iv?.interview_date);
  const interview =
    iv && iv.schedule_status === 'confirmed' && iv.starts_at && iv.ends_at && ivDate
      ? {
          id: iv.id,
          start: `${ivDate}T${timeOf(iv.starts_at)}:00+07:00`,
          end: `${ivDate}T${timeOf(iv.ends_at)}:00+07:00`,
          room: { id: iv.room_id, name: iv.room_name },
          interviewer: { id: iv.interviewer_id, name: iv.interviewer_name },
        }
      : null;

  const result = resultRow
    ? {
        decision: resultRow.decision,
        publishedAt: toVietnamIso(resultRow.published_at),
      }
    : null;

  return {
    id: appRow.id,
    campaignId: appRow.campaign_id,
    applicant: {
      id: appRow.applicant_id,
      name: appRow.full_name,
      studentId: appRow.student_id,
      email: appRow.email,
      phone: appRow.phone,
      faculty: appRow.faculty,
      studyYear: appRow.study_year,
    },
    position: {
      id: appRow.position_id,
      title: appRow.position_title,
      department: appRow.department_name,
    },
    status: appRow.status,
    submittedAt: toVietnamIso(appRow.submitted_at),
    statement: appRow.statement,
    availability: availRes.rows.map((r) => r.slot_id),
    cv: {
      fileName: appRow.cv_original_name,
      size: Number(appRow.cv_size_bytes ?? 0),
    },
    note: appRow.note ?? '',
    interview,
    result,
  };
}

export async function upsertApplicationResult(client, applicationId, decision) {
  await client.query(
    `INSERT INTO application_results (application_id, decision, published_at)
     VALUES ($1, $2, NULL)
     ON CONFLICT (application_id) DO UPDATE SET decision = EXCLUDED.decision`,
    [applicationId, decision],
  );
}

export async function publishApplicationResultInDb(client, appRow, decision, publishedAt) {
  await client.query('UPDATE application_results SET published_at = $2 WHERE application_id = $1', [
    appRow.id,
    publishedAt,
  ]);
  const title = `Result published for ${appRow.position_title}`;
  const message = `Your final result for ${appRow.position_title} is ${decision}.`;
  await client.query(
    `INSERT INTO notifications (user_id, type, application_id, title, message, created_at)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [appRow.applicant_id, 'result_published', appRow.id, title, message, publishedAt],
  );
}

export async function listApplicantNotifications(db, userId) {
  const result = await db.query(
    `SELECT id, user_id, type, application_id, title, message, created_at
     FROM notifications
     WHERE user_id = $1
     ORDER BY created_at DESC, id DESC`,
    [userId],
  );
  return result.rows.map((row) => ({
    id: `N${String(row.id).padStart(2, '0')}`,
    type: row.type,
    applicationId: row.application_id,
    title: row.title,
    message: row.message,
    createdAt: toVietnamIso(row.created_at),
  }));
}
