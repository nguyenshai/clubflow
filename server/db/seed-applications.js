// Seed for the applications (04-applications.md, docs/design/data-story.md): A01–A12, the internal note on
// A01, their availability and a stored CV for each. Called by seed.js inside its transaction.
// Like the rest of the seed it only adds what is missing, so running it twice gives the same state.
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { config } from '../src/config.js';

const readData = (name) => new URL(`./seed-data/${name}`, import.meta.url);
const applications = JSON.parse(await fs.readFile(readData('applications.json'), 'utf8'));

/** The stored name of a seeded CV: fixed, so a second run finds the file it wrote the first time. */
const storedName = (id) => `seed-${id.toLowerCase()}.pdf`;

export async function seedApplications(client) {
  // Story applicants (A03–A11) never sign in: an account with a password nobody knows.
  const known = new Set((await client.query('SELECT id FROM users')).rows.map((u) => u.id));
  for (const { applicant } of applications) {
    if (known.has(applicant.id)) continue;
    const unusable = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
    await client.query(
      `INSERT INTO users (id, name, role, email, password_hash) VALUES ($1, $2, 'applicant', $3, $4)
       ON CONFLICT (id) DO NOTHING`,
      [applicant.id, applicant.name, applicant.email, unusable],
    );
    known.add(applicant.id);
  }

  for (const a of applications) {
    const inserted = await client.query(
      `INSERT INTO applications (id, campaign_id, applicant_id, position_id, full_name, student_id, email, phone,
         faculty, study_year, status, submitted_at, statement, cv_original_name, cv_storage_name, cv_size_bytes, note)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
       ON CONFLICT (id) DO NOTHING`,
      [a.id, a.campaignId, a.applicant.id, a.positionId, a.applicant.name, a.applicant.studentId, a.applicant.email,
        a.applicant.phone, a.applicant.faculty, a.applicant.studyYear, a.status, a.submittedAt, a.statement,
        a.cv.fileName, storedName(a.id), a.cv.size, a.note ?? ''],
    );
    if (inserted.rowCount === 0) continue;
    for (const slotId of a.availability) {
      await client.query(
        'INSERT INTO application_availability (application_id, campaign_id, slot_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
        [a.id, a.campaignId, slotId],
      );
    }
  }

  // Every seeded application has the sample CV under its fixed name in UPLOAD_DIR.
  const sampleCv = await fs.readFile(readData('sample-cv.pdf'));
  await fs.mkdir(config.uploadDir, { recursive: true });
  for (const a of applications) {
    await fs.writeFile(path.join(config.uploadDir, storedName(a.id)), sampleCv, { flag: 'w' });
  }
}
