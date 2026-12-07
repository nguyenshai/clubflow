import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';

export const TEST_JWT_SECRET = 'test-secret-for-schedule-and-assessments';

const DEMO_USERS = [
  { id: 'u-exec', name: 'Phạm Ngọc Anh', role: 'executive', email: 'exec@clubflow.test' },
  { id: 'u-studenta', name: 'Student A', role: 'applicant', email: 'studenta@clubflow.test' },
  { id: 'u-studentb', name: 'Student B', role: 'applicant', email: 'studentb@clubflow.test' },
  { id: 'u-int-content', name: 'Trần Quốc Bảo', role: 'interviewer', email: 'int-content@clubflow.test' },
  { id: 'u-int-comms', name: 'Lê Hải Yến', role: 'interviewer', email: 'int-comms@clubflow.test' },
  { id: 'u-a03', name: 'Nguyễn Hoàng Long', role: 'applicant', email: 'long.nguyen@clubflow.test' },
  { id: 'u-a04', name: 'Lê Bảo Trâm', role: 'applicant', email: 'tram.le@clubflow.test' },
  { id: 'u-a05', name: 'Võ Minh Thư', role: 'applicant', email: 'thu.vo@clubflow.test' },
  { id: 'u-a06', name: 'Đặng Gia Hân', role: 'applicant', email: 'han.dang@clubflow.test' },
  { id: 'u-a07', name: 'Phan Tuấn Kiệt', role: 'applicant', email: 'kiet.phan@clubflow.test' },
  { id: 'u-a08', name: 'Bùi Khánh Linh', role: 'applicant', email: 'linh.bui@clubflow.test' },
  { id: 'u-a09', name: 'Huỳnh Đức Tài', role: 'applicant', email: 'tai.huynh@clubflow.test' },
  { id: 'u-a10', name: 'Trương Mỹ Duyên', role: 'applicant', email: 'duyen.truong@clubflow.test' },
  { id: 'u-a11', name: 'Ngô Thành Đạt', role: 'applicant', email: 'dat.ngo@clubflow.test' },
];

const DEMO_APPLICATIONS = [
  {
    id: 'A01',
    campaign_id: 'c-2026',
    applicant_id: 'u-studenta',
    position_id: 'p-content',
    full_name: 'Student A',
    student_id: '24120001',
    email: 'studenta@clubflow.test',
    phone: '0901234567',
    faculty: 'Information Technology',
    study_year: 2,
    status: 'submitted',
    submitted_at: new Date('2026-11-16T02:15:00.000Z'),
    statement: 'I run the writing column of my faculty newsletter and want to help SAB tell clearer stories.',
    cv_original_name: 'student-a-content-cv.pdf',
    cv_storage_name: 'stored-a01.pdf',
    cv_size_bytes: '245760',
    note: 'Screening: runs the faculty newsletter column; check the applicant can attend on 16 December.',
    availability: ['s-0900', 's-0940'],
  },
  {
    id: 'A02',
    campaign_id: 'c-2026',
    applicant_id: 'u-studenta',
    position_id: 'p-comms',
    full_name: 'Student A',
    student_id: '24120001',
    email: 'studenta@clubflow.test',
    phone: '0901234567',
    faculty: 'Information Technology',
    study_year: 2,
    status: 'submitted',
    submitted_at: new Date('2026-11-16T02:40:00.000Z'),
    statement: 'I answer messages for my class page every week and want to keep students informed.',
    cv_original_name: 'student-a-comms-cv.pdf',
    cv_storage_name: 'stored-a02.pdf',
    cv_size_bytes: '245760',
    note: '',
    availability: ['s-0900', 's-0940'],
  },
  {
    id: 'A03',
    campaign_id: 'c-2026',
    applicant_id: 'u-a03',
    position_id: 'p-content',
    full_name: 'Nguyễn Hoàng Long',
    student_id: '24120003',
    email: 'long.nguyen@clubflow.test',
    phone: '0912000003',
    faculty: 'Journalism and Communication',
    study_year: 3,
    status: 'shortlisted',
    submitted_at: new Date('2026-11-17T01:30:00.000Z'),
    statement: 'I have written event recaps for two student clubs.',
    cv_original_name: 'nguyen-hoang-long-cv.pdf',
    cv_storage_name: 'stored-a03.pdf',
    cv_size_bytes: '312400',
    note: 'Strong portfolio of event recaps.',
    availability: ['s-0920', 's-1000'],
  },
  {
    id: 'A04',
    campaign_id: 'c-2026',
    applicant_id: 'u-a04',
    position_id: 'p-content',
    full_name: 'Lê Bảo Trâm',
    student_id: '24120004',
    email: 'tram.le@clubflow.test',
    phone: '0912000004',
    faculty: 'Linguistics',
    study_year: 1,
    status: 'rejected',
    submitted_at: new Date('2026-11-17T07:05:00.000Z'),
    statement: 'I like writing and want to learn how a student club plans its content calendar.',
    cv_original_name: 'le-bao-tram-cv.pdf',
    cv_storage_name: 'stored-a04.pdf',
    cv_size_bytes: '198000',
    note: 'No writing samples attached.',
    availability: ['s-1040'],
  },
  {
    id: 'A05',
    campaign_id: 'c-2026',
    applicant_id: 'u-a05',
    position_id: 'p-comms',
    full_name: 'Võ Minh Thư',
    student_id: '24120005',
    email: 'thu.vo@clubflow.test',
    phone: '0912000005',
    faculty: 'Business Administration',
    study_year: 2,
    status: 'shortlisted',
    submitted_at: new Date('2026-11-18T03:20:00.000Z'),
    statement: 'I coordinated sponsor messages for my faculty sports day.',
    cv_original_name: 'vo-minh-thu-cv.pdf',
    cv_storage_name: 'stored-a05.pdf',
    cv_size_bytes: '287300',
    note: 'Good experience with partners.',
    availability: ['s-0920', 's-1020'],
  },
  {
    id: 'A06',
    campaign_id: 'c-2026',
    applicant_id: 'u-a06',
    position_id: 'p-comms',
    full_name: 'Đặng Gia Hân',
    student_id: '24120006',
    email: 'han.dang@clubflow.test',
    phone: '0912000006',
    faculty: 'Marketing',
    study_year: 1,
    status: 'submitted',
    submitted_at: new Date('2026-11-19T09:45:00.000Z'),
    statement: 'I manage the social media page of my high school alumni group.',
    cv_original_name: 'dang-gia-han-cv.pdf',
    cv_storage_name: 'stored-a06.pdf',
    cv_size_bytes: '205600',
    note: '',
    availability: ['s-1000'],
  },
  {
    id: 'A07',
    campaign_id: 'c-2026',
    applicant_id: 'u-a07',
    position_id: 'p-events',
    full_name: 'Phan Tuấn Kiệt',
    student_id: '24120007',
    email: 'kiet.phan@clubflow.test',
    phone: '0912000007',
    faculty: 'Mechanical Engineering',
    study_year: 3,
    status: 'shortlisted',
    submitted_at: new Date('2026-11-20T00:55:00.000Z'),
    statement: 'I set up sound and stage equipment for three faculty concerts.',
    cv_original_name: 'phan-tuan-kiet-cv.pdf',
    cv_storage_name: 'stored-a07.pdf',
    cv_size_bytes: '265100',
    note: 'Hands-on logistics experience.',
    availability: ['s-0940', 's-1040'],
  },
  {
    id: 'A08',
    campaign_id: 'c-2026',
    applicant_id: 'u-a08',
    position_id: 'p-events',
    full_name: 'Bùi Khánh Linh',
    student_id: '24120008',
    email: 'linh.bui@clubflow.test',
    phone: '0912000008',
    faculty: 'Tourism Management',
    study_year: 2,
    status: 'submitted',
    submitted_at: new Date('2026-11-21T04:10:00.000Z'),
    statement: 'I helped plan a volunteer trip for forty students.',
    cv_original_name: 'bui-khanh-linh-cv.pdf',
    cv_storage_name: 'stored-a08.pdf',
    cv_size_bytes: '230900',
    note: '',
    availability: ['s-0900', 's-1000'],
  },
  {
    id: 'A09',
    campaign_id: 'c-2026',
    applicant_id: 'u-a09',
    position_id: 'p-design',
    full_name: 'Huỳnh Đức Tài',
    student_id: '24120009',
    email: 'tai.huynh@clubflow.test',
    phone: '0912000009',
    faculty: 'Graphic Design',
    study_year: 2,
    status: 'shortlisted',
    submitted_at: new Date('2026-11-21T12:30:00.000Z'),
    statement: 'I design posters and short videos for my faculty.',
    cv_original_name: 'huynh-duc-tai-cv.pdf',
    cv_storage_name: 'stored-a09.pdf',
    cv_size_bytes: '402700',
    note: 'Portfolio is strong; only one free slot.',
    availability: ['s-1020'],
  },
  {
    id: 'A10',
    campaign_id: 'c-2026',
    applicant_id: 'u-a10',
    position_id: 'p-design',
    full_name: 'Trương Mỹ Duyên',
    student_id: '24120010',
    email: 'duyen.truong@clubflow.test',
    phone: '0912000010',
    faculty: 'Architecture',
    study_year: 1,
    status: 'rejected',
    submitted_at: new Date('2026-11-22T02:00:00.000Z'),
    statement: 'I enjoy drawing and want to learn digital design tools.',
    cv_original_name: 'truong-my-duyen-cv.pdf',
    cv_storage_name: 'stored-a10.pdf',
    cv_size_bytes: '188200',
    note: 'Portfolio not related to the role yet.',
    availability: ['s-0900'],
  },
  {
    id: 'A11',
    campaign_id: 'c-2026',
    applicant_id: 'u-a11',
    position_id: 'p-events',
    full_name: 'Ngô Thành Đạt',
    student_id: '24120011',
    email: 'dat.ngo@clubflow.test',
    phone: '0912000011',
    faculty: 'Economics',
    study_year: 4,
    status: 'rejected',
    submitted_at: new Date('2026-11-22T08:25:00.000Z'),
    statement: 'I want to help organise events before I graduate next year.',
    cv_original_name: 'ngo-thanh-dat-cv.pdf',
    cv_storage_name: 'stored-a11.pdf',
    cv_size_bytes: '176500',
    note: 'Final-year schedule conflicts with event dates.',
    availability: ['s-1040'],
  },
  {
    id: 'A12',
    campaign_id: 'c-2026',
    applicant_id: 'u-studentb',
    position_id: 'p-content',
    full_name: 'Student B',
    student_id: '24120012',
    email: 'studentb@clubflow.test',
    phone: '0912000012',
    faculty: 'Computer Science',
    study_year: 1,
    status: 'submitted',
    submitted_at: new Date('2026-11-23T13:10:00.000Z'),
    statement: 'I write short technology explainers for my class blog.',
    cv_original_name: 'student-b-content-cv.pdf',
    cv_storage_name: 'stored-a12.pdf',
    cv_size_bytes: '221400',
    note: '',
    availability: ['s-0920', 's-1000'],
  },
];

function buildInitialSlots(campaignId, windowStart, windowEnd, duration) {
  const slots = new Map();
  const [sh, sm] = windowStart.split(':').map(Number);
  const [eh, em] = windowEnd.split(':').map(Number);
  const endMin = eh * 60 + em;
  for (let m = sh * 60 + sm; m + duration <= endMin; m += duration) {
    const startStr = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}:00`;
    const endM = m + duration;
    const endStr = `${String(Math.floor(endM / 60)).padStart(2, '0')}:${String(endM % 60).padStart(2, '0')}:00`;
    const id = `s-${startStr.slice(0, 2)}${startStr.slice(3, 5)}`;
    slots.set(`${campaignId}:${id}`, { campaign_id: campaignId, id, starts_at: startStr, ends_at: endStr });
  }
  return slots;
}

function toTimestamp(value) {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value : new Date(value);
}

/**
 * Creates a fresh seeded SQL-dispatching test pool matching schema.sql and demo.json + A01..A12.
 * Dispatches strictly by leading SQL keyword (BEGIN/COMMIT/ROLLBACK/SELECT/INSERT/UPDATE/DELETE)
 * so mutations can never fall through to SELECT handlers.
 */
export function createScheduleTestPool({ campaignStatus = 'open', shortlistA01A02 = false, screenAllRemaining = false } = {}) {
  const applications = DEMO_APPLICATIONS.map(({ availability, ...rest }) => ({
    ...rest,
    status:
      shortlistA01A02 && (rest.id === 'A01' || rest.id === 'A02')
        ? 'shortlisted'
        : screenAllRemaining && rest.status === 'submitted' && rest.id !== 'A01' && rest.id !== 'A02'
          ? 'rejected'
          : rest.status,
  }));

  const applicationAvailability = DEMO_APPLICATIONS.flatMap((app) =>
    app.availability.map((slotId) => ({
      application_id: app.id,
      campaign_id: app.campaign_id,
      slot_id: slotId,
    })),
  );

  let state = {
    users: structuredClone(DEMO_USERS),
    campaigns: [
      {
        id: 'c-2026',
        name: 'SAB Recruitment 2026',
        club: 'Student Activities Board (SAB)',
        description: 'Join our student community and help organize creative campus events.',
        instructions: 'Submit one application per position.',
        status: campaignStatus,
        opens_at: new Date('2026-11-15T17:00:00.000Z'),
        closes_at: new Date('2026-12-14T16:59:00.000Z'),
        created_at: new Date('2026-11-15T00:00:00.000Z'),
        opened_at: new Date('2026-11-15T17:00:00.000Z'),
      },
    ],
    departments: [
      { id: 'd-media', campaign_id: 'c-2026', name: 'Media & Communications' },
      { id: 'd-events', campaign_id: 'c-2026', name: 'Logistics & Events' },
      { id: 'd-creative', campaign_id: 'c-2026', name: 'Creative Arts' },
    ],
    positions: [
      {
        id: 'p-content',
        campaign_id: 'c-2026',
        department_id: 'd-media',
        title: 'Content',
        quota: 3,
        description: 'Write engaging social media posts.',
        requirements: 'Strong copywriting skills.',
      },
      {
        id: 'p-comms',
        campaign_id: 'c-2026',
        department_id: 'd-media',
        title: 'Communications',
        quota: 2,
        description: 'Run announcements and partner communication.',
        requirements: 'Clear writing, reliable follow-up.',
      },
      {
        id: 'p-events',
        campaign_id: 'c-2026',
        department_id: 'd-events',
        title: 'Event Operations',
        quota: 5,
        description: 'Support on-ground logistics.',
        requirements: 'Teamwork, problem-solving.',
      },
      {
        id: 'p-design',
        campaign_id: 'c-2026',
        department_id: 'd-creative',
        title: 'Design & Media',
        quota: 2,
        description: 'Produce poster designs and digital flyers.',
        requirements: 'Proficiency in Canva or Adobe.',
      },
    ],
    rooms: [
      { id: 'room-a', name: 'Room A (Media Lab)' },
      { id: 'room-b', name: 'Room B (Conference Room)' },
      { id: 'room-c', name: 'Room C (Studio)' },
    ],
    setups: new Map([
      [
        'c-2026',
        {
          campaign_id: 'c-2026',
          interview_date: '2026-12-16',
          window_start: '09:00:00',
          window_end: '11:00:00',
          slot_duration_minutes: 20,
          schedule_status: 'none',
          saved_at: null,
          confirmed_at: null,
        },
      ],
    ]),
    setupRooms: new Set(['c-2026:room-a', 'c-2026:room-b', 'c-2026:room-c']),
    slots: buildInitialSlots('c-2026', '09:00', '11:00', 20),
    qualifications: [
      { campaign_id: 'c-2026', interviewer_id: 'u-int-content', position_id: 'p-content' },
      { campaign_id: 'c-2026', interviewer_id: 'u-int-comms', position_id: 'p-comms' },
    ],
    interviewerAvailability: [
      { campaign_id: 'c-2026', interviewer_id: 'u-int-content', starts_at: '09:00:00', ends_at: '11:00:00' },
      { campaign_id: 'c-2026', interviewer_id: 'u-int-comms', starts_at: '09:00:00', ends_at: '11:00:00' },
    ],
    applications,
    applicationAvailability,
    interviews: [],
    assessments: new Map(),
    results: new Map(),
    notifications: [],
    nextNotificationId: 1,
  };

  let transactionSnapshot;

  function handleSelect(sql, values) {
    if (sql.includes("FROM campaigns WHERE status = 'open'")) {
      const open = state.campaigns.find((c) => c.status === 'open');
      return { rows: open ? [structuredClone(open)] : [], rowCount: open ? 1 : 0 };
    }
    if (sql.includes("FROM campaigns WHERE status = 'closed'")) {
      const closed = state.campaigns
        .filter((c) => c.status === 'closed')
        .sort((a, b) => b.opened_at - a.opened_at)[0];
      return { rows: closed ? [structuredClone(closed)] : [], rowCount: closed ? 1 : 0 };
    }
    if (sql.includes('FROM campaigns WHERE id = $1')) {
      const found = state.campaigns.find((c) => c.id === values[0]);
      return { rows: found ? [structuredClone(found)] : [], rowCount: found ? 1 : 0 };
    }
    if (sql.includes('FROM departments WHERE campaign_id = $1')) {
      const rows = state.departments
        .filter((d) => d.campaign_id === values[0])
        .sort((a, b) => a.id.localeCompare(b.id));
      return { rows: structuredClone(rows), rowCount: rows.length };
    }
    if (sql.includes('FROM positions WHERE campaign_id = $1')) {
      const rows = state.positions
        .filter((p) => p.campaign_id === values[0])
        .sort((a, b) => a.department_id.localeCompare(b.department_id) || a.id.localeCompare(b.id));
      return { rows: structuredClone(rows), rowCount: rows.length };
    }
    if (sql.includes("FROM interview_setups WHERE campaign_id = $1 AND schedule_status = 'confirmed'")) {
      const setup = state.setups.get(values[0]);
      const rows = setup?.schedule_status === 'confirmed' ? [{ schedule_status: 'confirmed' }] : [];
      return { rows, rowCount: rows.length };
    }
    if (sql.includes('FROM interview_setups WHERE campaign_id = $1')) {
      const setup = state.setups.get(values[0]);
      return { rows: setup ? [structuredClone(setup)] : [], rowCount: setup ? 1 : 0 };
    }
    if (sql.includes('FROM interview_setup_rooms sr JOIN rooms r ON r.id = sr.room_id WHERE sr.campaign_id = $1')) {
      const rows = state.rooms
        .filter((r) => state.setupRooms.has(`${values[0]}:${r.id}`))
        .sort((a, b) => a.id.localeCompare(b.id));
      return { rows: structuredClone(rows), rowCount: rows.length };
    }
    if (sql.includes('SELECT room_id FROM interview_setup_rooms WHERE campaign_id = $1')) {
      const rows = [...state.setupRooms]
        .filter((entry) => entry.startsWith(`${values[0]}:`))
        .map((entry) => ({ room_id: entry.split(':')[1] }))
        .sort((a, b) => a.room_id.localeCompare(b.room_id));
      return { rows, rowCount: rows.length };
    }
    if (sql.includes('FROM rooms')) {
      const rows = [...state.rooms].sort((a, b) => a.id.localeCompare(b.id));
      return { rows: structuredClone(rows), rowCount: rows.length };
    }
    if (sql.includes("FROM users WHERE role = 'interviewer'")) {
      const rows = state.users
        .filter((u) => u.role === 'interviewer')
        .sort((a, b) => a.id.localeCompare(b.id))
        .map((u) => ({ id: u.id, name: u.name }));
      return { rows, rowCount: rows.length };
    }
    if (sql.includes('FROM interviewer_position_qualifications q JOIN users u ON u.id = q.interviewer_id WHERE q.campaign_id = $1')) {
      const rows = state.qualifications
        .filter((q) => q.campaign_id === values[0])
        .map((q) => {
          const user = state.users.find((u) => u.id === q.interviewer_id);
          return {
            user_id: q.interviewer_id,
            interviewer_id: q.interviewer_id,
            name: user?.name ?? '',
            position_id: q.position_id,
          };
        })
        .sort((a, b) => a.interviewer_id.localeCompare(b.interviewer_id) || a.position_id.localeCompare(b.position_id));
      return { rows, rowCount: rows.length };
    }
    if (sql.includes('FROM interviewer_availability WHERE campaign_id = $1')) {
      const rows = state.interviewerAvailability
        .filter((a) => a.campaign_id === values[0])
        .map((a) => ({
          user_id: a.interviewer_id,
          interviewer_id: a.interviewer_id,
          starts_at: a.starts_at,
          ends_at: a.ends_at,
        }))
        .sort((a, b) => a.interviewer_id.localeCompare(b.interviewer_id) || a.starts_at.localeCompare(b.starts_at));
      return { rows, rowCount: rows.length };
    }
    if (sql.includes('FROM interview_slots WHERE campaign_id = $1')) {
      const rows = [...state.slots.values()]
        .filter((s) => s.campaign_id === values[0])
        .sort((a, b) => a.starts_at.localeCompare(b.starts_at) || a.id.localeCompare(b.id));
      return { rows: structuredClone(rows), rowCount: rows.length };
    }
    if (sql.includes('SELECT DISTINCT slot_id FROM application_availability WHERE campaign_id = $1')) {
      const slotIds = [...new Set(state.applicationAvailability.filter((a) => a.campaign_id === values[0]).map((a) => a.slot_id))];
      return { rows: slotIds.map((slot_id) => ({ slot_id })), rowCount: slotIds.length };
    }
    if (sql.includes('SELECT application_id, slot_id FROM application_availability WHERE campaign_id = $1')) {
      const rows = state.applicationAvailability
        .filter((a) => a.campaign_id === values[0])
        .sort((a, b) => a.application_id.localeCompare(b.application_id) || a.slot_id.localeCompare(b.slot_id));
      return { rows: structuredClone(rows), rowCount: rows.length };
    }
    if (sql.includes('SELECT slot_id FROM application_availability WHERE application_id = $1')) {
      const rows = state.applicationAvailability
        .filter((a) => a.application_id === values[0])
        .sort((a, b) => a.slot_id.localeCompare(b.slot_id))
        .map((a) => ({ slot_id: a.slot_id }));
      return { rows, rowCount: rows.length };
    }
    if (sql.includes('FROM applications a JOIN positions p') && sql.includes('WHERE a.campaign_id = $1')) {
      const rows = state.applications
        .filter((a) => a.campaign_id === values[0])
        .sort((a, b) => a.id.localeCompare(b.id))
        .map((a) => {
          const pos = state.positions.find((p) => p.campaign_id === a.campaign_id && p.id === a.position_id);
          const dept = state.departments.find((d) => d.campaign_id === a.campaign_id && d.id === pos?.department_id);
          return {
            ...structuredClone(a),
            position_title: pos?.title ?? '',
            department_name: dept?.name ?? '',
          };
        });
      return { rows, rowCount: rows.length };
    }
    if (sql.includes('FROM applications a JOIN positions p') && sql.includes('WHERE a.id = $1')) {
      const app = state.applications.find((a) => a.id === values[0]);
      if (!app) return { rows: [], rowCount: 0 };
      const pos = state.positions.find((p) => p.campaign_id === app.campaign_id && p.id === app.position_id);
      const dept = state.departments.find((d) => d.campaign_id === app.campaign_id && d.id === pos?.department_id);
      return {
        rows: [
          {
            ...structuredClone(app),
            position_title: pos?.title ?? '',
            department_name: dept?.name ?? '',
          },
        ],
        rowCount: 1,
      };
    }
    if (sql.includes('FROM interviews i JOIN applications a') && sql.includes('WHERE i.campaign_id = $1')) {
      const rows = state.interviews
        .filter((iv) => iv.campaign_id === values[0])
        .sort((a, b) => a.id.localeCompare(b.id))
        .map((iv) => {
          const app = state.applications.find((a) => a.id === iv.application_id);
          const pos = state.positions.find((p) => p.campaign_id === iv.campaign_id && p.id === app?.position_id);
          const dept = state.departments.find((d) => d.campaign_id === iv.campaign_id && d.id === pos?.department_id);
          const slot = iv.slot_id ? state.slots.get(`${iv.campaign_id}:${iv.slot_id}`) : null;
          const room = iv.room_id ? state.rooms.find((r) => r.id === iv.room_id) : null;
          const interviewer = iv.interviewer_id ? state.users.find((u) => u.id === iv.interviewer_id) : null;
          return {
            ...structuredClone(iv),
            applicant_id: app.applicant_id,
            applicant_name: app.full_name,
            student_id: app.student_id,
            position_id: app.position_id,
            position_title: pos?.title ?? '',
            department_name: dept?.name ?? '',
            starts_at: slot?.starts_at ?? null,
            ends_at: slot?.ends_at ?? null,
            room_name: room?.name ?? null,
            interviewer_name: interviewer?.name ?? null,
          };
        });
      return { rows, rowCount: rows.length };
    }
    if (sql.includes('FROM interviews i JOIN interview_setups s ON s.campaign_id = i.campaign_id LEFT JOIN interview_slots') && sql.includes('WHERE i.application_id = $1')) {
      const iv = state.interviews.find((x) => x.application_id === values[0]);
      if (!iv) return { rows: [], rowCount: 0 };
      const setup = state.setups.get(iv.campaign_id);
      const slot = iv.slot_id ? state.slots.get(`${iv.campaign_id}:${iv.slot_id}`) : null;
      const room = iv.room_id ? state.rooms.find((r) => r.id === iv.room_id) : null;
      const interviewer = iv.interviewer_id ? state.users.find((u) => u.id === iv.interviewer_id) : null;
      return {
        rows: [
          {
            id: iv.id,
            slot_id: iv.slot_id,
            room_id: iv.room_id,
            interviewer_id: iv.interviewer_id,
            state: iv.state,
            starts_at: slot?.starts_at ?? null,
            ends_at: slot?.ends_at ?? null,
            room_name: room?.name ?? null,
            interviewer_name: interviewer?.name ?? null,
            interview_date: setup?.interview_date ?? null,
            schedule_status: setup?.schedule_status ?? 'none',
          },
        ],
        rowCount: 1,
      };
    }
    if (sql.includes('FROM interviews i JOIN interview_setups s ON s.campaign_id = i.campaign_id WHERE i.id = $1')) {
      const iv = state.interviews.find((x) => x.id === values[0]);
      if (!iv) return { rows: [], rowCount: 0 };
      const setup = state.setups.get(iv.campaign_id);
      return {
        rows: [
          {
            ...structuredClone(iv),
            schedule_status: setup?.schedule_status ?? 'none',
            interview_date: setup?.interview_date ?? null,
          },
        ],
        rowCount: 1,
      };
    }
    if (sql.includes('SELECT count(*)::int AS count FROM assessments')) {
      return { rows: [{ count: state.assessments.size }], rowCount: 1 };
    }
    if (sql.includes('FROM assessments asmt JOIN interviews i ON i.id = asmt.interview_id JOIN users u ON u.id = asmt.interviewer_id WHERE asmt.interview_id = $1')) {
      const asmt = state.assessments.get(values[0]);
      if (!asmt) return { rows: [], rowCount: 0 };
      const iv = state.interviews.find((x) => x.id === values[0]);
      const user = state.users.find((u) => u.id === asmt.interviewer_id);
      return {
        rows: [
          {
            interview_id: asmt.interview_id,
            interviewer_id: asmt.interviewer_id,
            answers: structuredClone(asmt.answers),
            submitted_at: asmt.submitted_at,
            application_id: iv?.application_id ?? '',
            interviewer_name: user?.name ?? '',
          },
        ],
        rowCount: 1,
      };
    }
    if (sql.includes('FROM application_results WHERE application_id = $1')) {
      const res = state.results.get(values[0]);
      return { rows: res ? [structuredClone(res)] : [], rowCount: res ? 1 : 0 };
    }
    if (sql.includes('FROM notifications WHERE user_id = $1')) {
      const rows = state.notifications
        .filter((n) => n.user_id === values[0])
        .sort((a, b) => b.created_at - a.created_at || b.id - a.id)
        .map((n) => ({
          id: String(n.id),
          user_id: n.user_id,
          type: n.type,
          application_id: n.application_id,
          title: n.title,
          message: n.message,
          created_at: n.created_at,
        }));
      return { rows, rowCount: rows.length };
    }

    throw new Error(`Unhandled SELECT query in test pool: ${sql}`);
  }

  function handleDelete(sql, values) {
    if (sql === 'DELETE FROM interviews WHERE campaign_id = $1') {
      const beforeCount = state.interviews.length;
      state.interviews = state.interviews.filter((iv) => iv.campaign_id !== values[0]);
      return { rows: [], rowCount: beforeCount - state.interviews.length };
    }
    if (sql === 'DELETE FROM interview_slots WHERE campaign_id = $1 AND NOT (id = ANY($2::text[]))') {
      const keep = new Set(values[1] ?? []);
      let removed = 0;
      for (const [key, slot] of state.slots.entries()) {
        if (slot.campaign_id === values[0] && !keep.has(slot.id)) {
          state.slots.delete(key);
          removed += 1;
        }
      }
      return { rows: [], rowCount: removed };
    }
    throw new Error(`Unhandled DELETE query in test pool: ${sql}`);
  }

  function handleInsert(sql, values) {
    if (sql.startsWith('INSERT INTO interview_slots (campaign_id, id, starts_at, ends_at)')) {
      const [campaign_id, id, startRaw, endRaw] = values;
      const starts_at = startRaw.length === 5 ? `${startRaw}:00` : startRaw;
      const ends_at = endRaw.length === 5 ? `${endRaw}:00` : endRaw;
      state.slots.set(`${campaign_id}:${id}`, { campaign_id, id, starts_at, ends_at });
      return { rows: [], rowCount: 1 };
    }
    if (sql.startsWith('INSERT INTO interviews (id, application_id, campaign_id, slot_id, room_id, interviewer_id, state, reason)')) {
      const [id, application_id, campaign_id, slot_id, room_id, interviewer_id, rowState, reason] = values;
      if (state.interviews.some((iv) => iv.id === id || iv.application_id === application_id)) {
        const err = new Error('Duplicate interview primary key or application_id.');
        err.code = '23505';
        throw err;
      }
      if (slot_id && !state.slots.has(`${campaign_id}:${slot_id}`)) {
        const err = new Error(`Foreign key violation: missing slot ${campaign_id}:${slot_id}`);
        err.code = '23503';
        throw err;
      }
      state.interviews.push({
        id,
        application_id,
        campaign_id,
        slot_id,
        room_id,
        interviewer_id,
        state: rowState,
        reason,
      });
      return { rows: [], rowCount: 1 };
    }
    if (sql.startsWith('INSERT INTO assessments (interview_id, interviewer_id, answers, submitted_at)')) {
      const [interview_id, interviewer_id, rawAnswers, submitted_at] = values;
      if (state.assessments.has(interview_id)) {
        const err = new Error('Duplicate assessment for interview.');
        err.code = '23505';
        throw err;
      }
      const answers = typeof rawAnswers === 'string' ? JSON.parse(rawAnswers) : structuredClone(rawAnswers);
      state.assessments.set(interview_id, {
        interview_id,
        interviewer_id,
        answers,
        submitted_at: toTimestamp(submitted_at),
      });
      return { rows: [], rowCount: 1 };
    }
    if (sql.startsWith('INSERT INTO application_results (application_id, decision, published_at)')) {
      const [application_id, decision] = values;
      const existing = state.results.get(application_id);
      state.results.set(application_id, {
        application_id,
        decision,
        published_at: existing?.published_at ?? null,
      });
      return { rows: [], rowCount: 1 };
    }
    if (sql.startsWith('INSERT INTO notifications (user_id, type, application_id, title, message, created_at)')) {
      const [user_id, type, application_id, title, message, created_at] = values;
      const id = state.nextNotificationId;
      state.nextNotificationId += 1;
      state.notifications.push({
        id,
        user_id,
        type,
        application_id,
        title,
        message,
        created_at: toTimestamp(created_at),
      });
      return { rows: [{ id: String(id) }], rowCount: 1 };
    }
    throw new Error(`Unhandled INSERT query in test pool: ${sql}`);
  }

  function handleUpdate(sql, values) {
    if (sql === "UPDATE campaigns SET status = 'closed' WHERE id = $1 AND status = 'open'") {
      const campaign = state.campaigns.find((c) => c.id === values[0] && c.status === 'open');
      if (!campaign) return { rows: [], rowCount: 0 };
      campaign.status = 'closed';
      return { rows: [], rowCount: 1 };
    }
    if (sql.startsWith('UPDATE interview_setups SET interview_date = $2, window_start = $3, window_end = $4, slot_duration_minutes = $5')) {
      const [campaign_id, interview_date, winStart, winEnd, slot_duration_minutes] = values;
      const setup = state.setups.get(campaign_id);
      if (!setup) return { rows: [], rowCount: 0 };
      setup.interview_date = interview_date;
      setup.window_start = winStart.length === 5 ? `${winStart}:00` : winStart;
      setup.window_end = winEnd.length === 5 ? `${winEnd}:00` : winEnd;
      setup.slot_duration_minutes = slot_duration_minutes;
      setup.schedule_status = 'draft';
      setup.saved_at = null;
      setup.confirmed_at = null;
      return { rows: [], rowCount: 1 };
    }
    if (sql === 'UPDATE interviews SET slot_id = $2, room_id = $3, interviewer_id = $4, state = $5, reason = $6 WHERE id = $1') {
      const [id, slot_id, room_id, interviewer_id, rowState, reason] = values;
      const iv = state.interviews.find((x) => x.id === id);
      if (!iv) return { rows: [], rowCount: 0 };
      iv.slot_id = slot_id;
      iv.room_id = room_id;
      iv.interviewer_id = interviewer_id;
      iv.state = rowState;
      iv.reason = reason;
      return { rows: [], rowCount: 1 };
    }
    if (sql === 'UPDATE interviews SET state = $2 WHERE id = $1') {
      const [id, rowState] = values;
      const iv = state.interviews.find((x) => x.id === id);
      if (!iv) return { rows: [], rowCount: 0 };
      iv.state = rowState;
      return { rows: [], rowCount: 1 };
    }
    if (sql === 'UPDATE interview_setups SET saved_at = $2 WHERE campaign_id = $1') {
      const [campaign_id, saved_at] = values;
      const setup = state.setups.get(campaign_id);
      if (!setup) return { rows: [], rowCount: 0 };
      setup.saved_at = toTimestamp(saved_at);
      return { rows: [], rowCount: 1 };
    }
    if (sql === "UPDATE interview_setups SET schedule_status = 'confirmed', confirmed_at = $2 WHERE campaign_id = $1") {
      const [campaign_id, confirmed_at] = values;
      const setup = state.setups.get(campaign_id);
      if (!setup) return { rows: [], rowCount: 0 };
      setup.schedule_status = 'confirmed';
      setup.confirmed_at = toTimestamp(confirmed_at);
      return { rows: [], rowCount: 1 };
    }
    if (sql === "UPDATE interviews SET state = 'confirmed' WHERE campaign_id = $1") {
      const matches = state.interviews.filter((iv) => iv.campaign_id === values[0]);
      for (const iv of matches) iv.state = 'confirmed';
      return { rows: [], rowCount: matches.length };
    }
    if (sql === 'UPDATE application_results SET published_at = $2 WHERE application_id = $1') {
      const [application_id, published_at] = values;
      const res = state.results.get(application_id);
      if (!res) return { rows: [], rowCount: 0 };
      res.published_at = toTimestamp(published_at);
      return { rows: [], rowCount: 1 };
    }
    throw new Error(`Unhandled UPDATE query in test pool: ${sql}`);
  }

  async function query(text, values = []) {
    const sql = text.replace(/\s+/g, ' ').trim();
    const verb = sql.split(' ')[0].toUpperCase();

    if (verb === 'BEGIN') {
      transactionSnapshot = structuredClone(state);
      return { rows: [], rowCount: 0 };
    }
    if (verb === 'COMMIT') {
      transactionSnapshot = undefined;
      return { rows: [], rowCount: 0 };
    }
    if (verb === 'ROLLBACK') {
      if (transactionSnapshot) state = transactionSnapshot;
      transactionSnapshot = undefined;
      return { rows: [], rowCount: 0 };
    }
    if (verb === 'SELECT') return handleSelect(sql, values);
    if (verb === 'DELETE') return handleDelete(sql, values);
    if (verb === 'INSERT') return handleInsert(sql, values);
    if (verb === 'UPDATE') return handleUpdate(sql, values);

    throw new Error(`Unhandled SQL operation (${verb}): ${sql}`);
  }

  return {
    get state() {
      return state;
    },
    query,
    async connect() {
      return { query, release() {} };
    },
  };
}

export function tokenFor(accountKey, options = {}) {
  const map = {
    exec: { id: 'u-exec', name: 'Phạm Ngọc Anh', role: 'executive' },
    studentA: { id: 'u-studenta', name: 'Student A', role: 'applicant' },
    studentB: { id: 'u-studentb', name: 'Student B', role: 'applicant' },
    intContent: { id: 'u-int-content', name: 'Trần Quốc Bảo', role: 'interviewer' },
    intComms: { id: 'u-int-comms', name: 'Lê Hải Yến', role: 'interviewer' },
  };
  const user = map[accountKey];
  if (!user) throw new Error(`Unknown test account key: ${accountKey}`);
  return jwt.sign(
    { name: user.name, role: user.role },
    options.secret ?? TEST_JWT_SECRET,
    { subject: user.id, expiresIn: options.expiresIn ?? '1h', algorithm: 'HS256' },
  );
}

export async function startScheduleTestServer(poolOptions = {}) {
  const pool = createScheduleTestPool(poolOptions);
  const app = createApp({ pool, jwtSecret: TEST_JWT_SECRET });
  const server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  async function request(method, path, { body, account = 'exec', token } = {}) {
    const headers = {};
    const authToken = token !== undefined ? token : account ? tokenFor(account) : null;
    if (authToken) headers.authorization = `Bearer ${authToken}`;
    if (body !== undefined) headers['content-type'] = 'application/json';
    return fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  async function close() {
    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }

  return { pool, server, baseUrl, request, close };
}
