import bcrypt from 'bcryptjs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { runMigrations } from '../src/db/migrations.js';

const demoData = JSON.parse(await readFile(new URL('./seed-data/demo.json', import.meta.url), 'utf8'));
const demoApplications = JSON.parse(await readFile(new URL('./seed-data/applications.json', import.meta.url), 'utf8'));
const { users: demoUsers, campaign: demoCampaign, rooms } = demoData;
const { interviewDate, windowStart, windowEnd, slotDuration, interviewers: interviewerSetup } = demoData.interviewSetup;

// Every table of db/schema.sql (not schema_migrations), emptied before the seed is loaded.
const APP_TABLES = [
  'notifications',
  'application_results',
  'assessments',
  'interviews',
  'application_availability',
  'applications',
  'interviewer_availability',
  'interviewer_position_qualifications',
  'interview_slots',
  'interview_setup_rooms',
  'interview_setups',
  'rooms',
  'positions',
  'departments',
  'campaigns',
  'users',
];

async function seedCampaign(client) {
  await client.query(
    `INSERT INTO campaigns (id, name, club, description, instructions, status, opens_at, closes_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (id) DO NOTHING`,
    [
      demoCampaign.id,
      demoCampaign.name,
      demoCampaign.club,
      demoCampaign.description,
      demoCampaign.instructions,
      demoCampaign.status,
      demoCampaign.opensAt,
      demoCampaign.closesAt,
    ],
  );

  for (const department of demoCampaign.departments) {
    await client.query(
      'INSERT INTO departments (id, campaign_id, name) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING',
      [department.id, demoCampaign.id, department.name],
    );
    for (const position of department.positions) {
      await client.query(
        `INSERT INTO positions (id, campaign_id, department_id, title, quota, description, requirements)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO NOTHING`,
        [
          position.id,
          demoCampaign.id,
          department.id,
          position.title,
          position.quota,
          position.description,
          position.requirements,
        ],
      );
    }
  }
}

async function seedInterviewSetup(client) {
  await client.query(
    `INSERT INTO interview_setups
      (campaign_id, interview_date, window_start, window_end, slot_duration_minutes)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (campaign_id) DO NOTHING`,
    [demoData.interviewSetup.campaignId, interviewDate, windowStart, windowEnd, slotDuration],
  );

  for (const room of rooms) {
    await client.query('INSERT INTO rooms (id, name) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING', [
      room.id,
      room.name,
    ]);
    await client.query(
      'INSERT INTO interview_setup_rooms (campaign_id, room_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [demoData.interviewSetup.campaignId, room.id],
    );
  }

  const [windowStartHour, windowStartMinute] = windowStart.split(':').map(Number);
  const [windowEndHour, windowEndMinute] = windowEnd.split(':').map(Number);
  const startMinutes = windowStartHour * 60 + windowStartMinute;
  const endMinutes = windowEndHour * 60 + windowEndMinute;
  for (let start = startMinutes; start + slotDuration <= endMinutes; start += slotDuration) {
    const end = start + slotDuration;
    const slotId = `s-${String(Math.floor(start / 60)).padStart(2, '0')}${String(start % 60).padStart(2, '0')}`;
    await client.query(
      `INSERT INTO interview_slots (campaign_id, id, starts_at, ends_at)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (campaign_id, id) DO NOTHING`,
      [
        demoData.interviewSetup.campaignId,
        slotId,
        `${String(Math.floor(start / 60)).padStart(2, '0')}:${String(start % 60).padStart(2, '0')}`,
        `${String(Math.floor(end / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`,
      ],
    );
  }

  for (const interviewer of interviewerSetup) {
    for (const positionId of interviewer.positionIds) {
      await client.query(
        `INSERT INTO interviewer_position_qualifications (campaign_id, interviewer_id, position_id)
         VALUES ($1, $2, $3)
         ON CONFLICT DO NOTHING`,
        [demoData.interviewSetup.campaignId, interviewer.userId, positionId],
      );
    }
    await client.query(
      `INSERT INTO interviewer_availability (campaign_id, interviewer_id, starts_at, ends_at)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT DO NOTHING`,
      [demoData.interviewSetup.campaignId, interviewer.userId, interviewer.start, interviewer.end],
    );
  }
}

async function seedApplications(client) {
  const applicantPasswordHash = await bcrypt.hash('applicant-demo', 10);
  const applicants = new Map(
    demoApplications.map((application) => [
      application.applicantId,
      {
        id: application.applicantId,
        name: application.fullName,
        email: application.email,
      },
    ]),
  );

  for (const applicant of applicants.values()) {
    await client.query(
      `INSERT INTO users (id, name, role, email, password_hash)
       VALUES ($1, $2, 'applicant', $3, $4)
       ON CONFLICT (id) DO NOTHING`,
      [applicant.id, applicant.name, applicant.email, applicantPasswordHash],
    );
  }

  for (const application of demoApplications) {
    const storageName = `demo-${application.id.toLowerCase()}.pdf`;
    await client.query(
      `INSERT INTO applications
        (id, campaign_id, applicant_id, position_id, full_name, student_id, email, phone,
         faculty, study_year, status, submitted_at, statement, cv_original_name, cv_storage_name,
         cv_size_bytes, note)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
       ON CONFLICT (id) DO NOTHING`,
      [
        application.id,
        demoCampaign.id,
        application.applicantId,
        application.positionId,
        application.fullName,
        application.studentId,
        application.email,
        application.phone,
        application.faculty,
        application.studyYear,
        application.status,
        application.submittedAt,
        application.statement,
        application.fileName,
        storageName,
        application.fileSize,
        application.note,
      ],
    );

    for (const slotId of application.availability) {
      await client.query(
        `INSERT INTO application_availability (application_id, campaign_id, slot_id)
         VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
        [application.id, demoCampaign.id, slotId],
      );
    }
  }
}

function demoPdf(label) {
  const safeLabel = label.replace(/[^\x20-\x7e]/g, '?').replace(/[\\()]/g, '\\$&');
  const stream = `BT /F1 14 Tf 72 720 Td (${safeLabel}) Tj ET\n`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}endstream`,
  ];
  let document = '%PDF-1.4\n';
  const offsets = [0];
  for (const [index, object] of objects.entries()) {
    offsets.push(Buffer.byteLength(document));
    document += `${index + 1} 0 obj\n${object}\nendobj\n`;
  }
  const xrefOffset = Buffer.byteLength(document);
  document += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) {
    document += `${String(offset).padStart(10, '0')} 00000 n \n`;
  }
  document += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(document, 'ascii');
}

// The names the server gives stored CVs: a random UUID (src/routes/applications.js) or a demo CV of the seed.
const SERVER_CV_NAME =
  /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|demo-[a-z0-9-]+)\.pdf$/i;

async function writeDemoCvs(uploadDir) {
  await mkdir(uploadDir, { recursive: true });
  for (const application of demoApplications) {
    const storageName = `demo-${application.id.toLowerCase()}.pdf`;
    await writeFile(path.join(uploadDir, storageName), demoPdf(application.fileName));
  }
}

/**
 * Remove discarded CVs using previous database references. Keep other files in the upload directory.
 */
async function removeDiscardedCvs(pool, uploadDir, previousNames) {
  const { rows } = await pool.query('SELECT cv_storage_name FROM applications WHERE cv_storage_name IS NOT NULL');
  const used = new Set(rows.map((row) => row.cv_storage_name));
  for (const name of previousNames) {
    if (SERVER_CV_NAME.test(name) && !used.has(name)) {
      await rm(path.join(uploadDir, name), { force: true });
    }
  }
}

export async function seedDatabase(pool, { uploadDir = path.resolve('./uploads') } = {}) {
  await runMigrations(pool);
  const client = await pool.connect();
  let previousNames;

  try {
    await client.query('BEGIN');
    const { rows } = await client.query('SELECT DISTINCT cv_storage_name FROM applications WHERE cv_storage_name IS NOT NULL');
    previousNames = rows.map((row) => row.cv_storage_name);
    // Start from empty tables, so a run on a used database gives the same state as on an empty one.
    // RESTART IDENTITY gives notifications the same ids as on an empty database.
    await client.query(`TRUNCATE TABLE ${APP_TABLES.join(', ')} RESTART IDENTITY CASCADE`);
    for (const user of demoUsers) {
      const passwordHash = await bcrypt.hash(user.password, 10);
      await client.query(
        `INSERT INTO users (id, name, role, email, password_hash)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO NOTHING`,
        [user.id, user.name, user.role, user.email, passwordHash],
      );
    }

    await seedCampaign(client);
    await seedInterviewSetup(client);
    await seedApplications(client);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
  await writeDemoCvs(uploadDir);
  await removeDiscardedCvs(pool, uploadDir, previousNames);
}
