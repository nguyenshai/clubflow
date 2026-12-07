CREATE TABLE users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('executive', 'applicant', 'interviewer')),
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL
);

CREATE UNIQUE INDEX users_email_lower_unique ON users (lower(email));

CREATE TABLE campaigns (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  club TEXT,
  description TEXT,
  instructions TEXT,
  status TEXT NOT NULL CHECK (status IN ('draft', 'open', 'closed')),
  opens_at TIMESTAMPTZ,
  closes_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  opened_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX campaigns_single_open ON campaigns (status) WHERE status = 'open';

CREATE TABLE departments (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  name TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE (campaign_id, id)
);

CREATE TABLE positions (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL,
  department_id TEXT NOT NULL,
  title TEXT,
  quota INTEGER,
  description TEXT,
  requirements TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (campaign_id, department_id) REFERENCES departments(campaign_id, id) ON DELETE CASCADE,
  UNIQUE (campaign_id, id)
);

-- New ids c-draft-N, d-draft-N, p-draft-N (docs/api/02-campaigns.md) come from these counters, which only
-- go up, like the mock's db.seq. Owned by the id columns, so the seed's TRUNCATE ... RESTART IDENTITY starts
-- them at 1 again.
CREATE SEQUENCE campaign_draft_id_seq OWNED BY campaigns.id;
CREATE SEQUENCE department_draft_id_seq OWNED BY departments.id;
CREATE SEQUENCE position_draft_id_seq OWNED BY positions.id;

CREATE TABLE rooms (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL
);

CREATE TABLE interview_setups (
  campaign_id TEXT PRIMARY KEY REFERENCES campaigns(id) ON DELETE CASCADE,
  interview_date DATE,
  window_start TIME,
  window_end TIME,
  slot_duration_minutes INTEGER,
  schedule_status TEXT NOT NULL DEFAULT 'none' CHECK (schedule_status IN ('none', 'draft', 'confirmed')),
  saved_at TIMESTAMPTZ,
  confirmed_at TIMESTAMPTZ
);

CREATE TABLE interview_setup_rooms (
  campaign_id TEXT NOT NULL REFERENCES interview_setups(campaign_id) ON DELETE CASCADE,
  room_id TEXT NOT NULL REFERENCES rooms(id),
  PRIMARY KEY (campaign_id, room_id)
);

CREATE TABLE interview_slots (
  campaign_id TEXT NOT NULL REFERENCES interview_setups(campaign_id) ON DELETE CASCADE,
  id TEXT NOT NULL,
  starts_at TIME NOT NULL,
  ends_at TIME NOT NULL,
  PRIMARY KEY (campaign_id, id),
  CHECK (starts_at < ends_at)
);

CREATE TABLE interviewer_position_qualifications (
  campaign_id TEXT NOT NULL REFERENCES interview_setups(campaign_id) ON DELETE CASCADE,
  interviewer_id TEXT NOT NULL REFERENCES users(id),
  position_id TEXT NOT NULL,
  PRIMARY KEY (campaign_id, interviewer_id, position_id),
  FOREIGN KEY (campaign_id, position_id) REFERENCES positions(campaign_id, id) ON DELETE CASCADE
);

CREATE TABLE interviewer_availability (
  campaign_id TEXT NOT NULL REFERENCES interview_setups(campaign_id) ON DELETE CASCADE,
  interviewer_id TEXT NOT NULL REFERENCES users(id),
  starts_at TIME NOT NULL,
  ends_at TIME NOT NULL,
  PRIMARY KEY (campaign_id, interviewer_id, starts_at, ends_at),
  CHECK (starts_at < ends_at)
);

CREATE TABLE applications (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id),
  applicant_id TEXT NOT NULL REFERENCES users(id),
  position_id TEXT NOT NULL,
  full_name TEXT,
  student_id TEXT,
  email TEXT,
  phone TEXT,
  faculty TEXT,
  study_year INTEGER,
  status TEXT NOT NULL CHECK (status IN ('submitted', 'shortlisted', 'rejected')),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  statement TEXT,
  cv_original_name TEXT,
  cv_storage_name TEXT,
  cv_size_bytes BIGINT,
  note TEXT,
  FOREIGN KEY (campaign_id, position_id) REFERENCES positions(campaign_id, id),
  UNIQUE (campaign_id, applicant_id, position_id)
);

CREATE TABLE application_availability (
  application_id TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  campaign_id TEXT NOT NULL,
  slot_id TEXT NOT NULL,
  PRIMARY KEY (application_id, slot_id),
  FOREIGN KEY (campaign_id, slot_id) REFERENCES interview_slots(campaign_id, id)
);

CREATE TABLE interviews (
  id TEXT PRIMARY KEY,
  application_id TEXT NOT NULL UNIQUE REFERENCES applications(id),
  campaign_id TEXT NOT NULL,
  slot_id TEXT,
  room_id TEXT REFERENCES rooms(id),
  interviewer_id TEXT REFERENCES users(id),
  state TEXT NOT NULL CHECK (state IN ('proposed', 'unassigned', 'conflict', 'confirmed')),
  reason TEXT,
  FOREIGN KEY (campaign_id, slot_id) REFERENCES interview_slots(campaign_id, id)
);

CREATE TABLE assessments (
  interview_id TEXT PRIMARY KEY REFERENCES interviews(id),
  interviewer_id TEXT NOT NULL REFERENCES users(id),
  answers JSONB NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE application_results (
  application_id TEXT PRIMARY KEY REFERENCES applications(id),
  decision TEXT NOT NULL CHECK (decision IN ('pass', 'fail')),
  note TEXT,
  published_at TIMESTAMPTZ
);

CREATE TABLE notifications (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  type TEXT,
  application_id TEXT REFERENCES applications(id),
  title TEXT,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at TIMESTAMPTZ
);
