import bcrypt from 'bcryptjs';
import { readFile } from 'node:fs/promises';
import { runMigrations } from '../src/db/migrations.js';
import { seedApplications } from './seed-applications.js';

const demoData = JSON.parse(await readFile(new URL('./seed-data/demo.json', import.meta.url), 'utf8'));
const { users: demoUsers, campaign: demoCampaign, rooms } = demoData;
const { interviewDate, windowStart, windowEnd, slotDuration, interviewers: interviewerSetup } =
  demoData.interviewSetup;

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
    await client.query(
      'INSERT INTO rooms (id, name) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING',
      [room.id, room.name],
    );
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

export async function seedDatabase(pool) {
  await runMigrations(pool);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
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
}
