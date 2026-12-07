# PA#6 Demo Walkthrough & Viva Preparation — Huy (C8–C11, R5–R8, S4)

Date: 2026-12-06
Owner: Nguyễn Cát Huy (21127300)

This guide covers Huy's portion of the PA#6 4-minute main-flow video, live demo on Tuesday 08/12/2026, failure-case demonstrations, and oral code defense (`vấn đáp`).

---

## 1. Pre-Demo Setup Checklist (Shared Across Both Laptops)

1. Both primary and backup laptops checked out at the `final` tagged commit; `git status` completely clean.
2. PostgreSQL 17 running locally (`DATABASE_URL`), freshly migrated and seeded (`npm --prefix server run migrate` && `npm --prefix server run seed`).
3. Express API running offline (`npm --prefix server start` on port `3001`) and production frontend served via `npx --prefix client vite preview` (proxying `/api` to `localhost:3001`).
4. Three separate browser profiles/windows open with DevTools Network tab (`Fetch/XHR`) visible:
   - **Window 1 — Executive:** `exec@clubflow.test` / `exec-demo`
   - **Window 2 — Applicant (Student A):** `studenta@clubflow.test` / `studenta-demo`
   - **Window 3 — Interviewer (Content):** `int-content@clubflow.test` / `int-content-demo` (keep `int-comms@clubflow.test` / `int-comms-demo` ready for the S4 ownership failure check)

---

## 2. Main-Flow Live Script for Steps C8–C11 (~95 seconds of the 4-minute flow)

*(Assumes Hải and Trung have shown C1–C7: `A01` and `A02` shortlisted, remaining `submitted` applications reviewed, and `c-2026` closed.)*

### Step C8 — Generate, Resolve Conflicts & Assign Unassigned Rows (`/executive/schedule`, Window 1)

1. Open `/executive/schedule` as Executive (`GET /api/schedule` -> `status: "none"`).
2. Click **Generate Draft** (`POST /api/schedule/generate`):
   - Point out the four stat cards adding up (`6 total = 2 Proposed + 2 Conflict + 2 Unassigned`).
   - Show **R5**: `A07` (Event Operations) and `A09` (Design & Media) are `Unassigned` (*"No qualified interviewer"*), **not** auto-rejected.
   - Show **R6**: `I01` (`A01`) and `I02` (`A02`) both belong to Student A at `09:00–09:20` and **both** show `Conflict` (`applicant_overlap`).
3. Click **Resolve** on `I02` -> move to `09:40–10:00` (`s-0940`), `Room B`, `Lê Hải Yến` (`POST /api/interviews/I02/resolve`) -> show **both** `I01` and `I02` turn `Proposed`.
4. Click **Assign Slot** on `I05` (`A07` -> `s-0940`, `Room C`, `Trần Quốc Bảo`) and `I06` (`A09` -> `s-1020`, `Room C`, `Lê Hải Yến`) (`PUT /api/interviews/:id`).
5. Click **Save Changes** (`POST /api/schedule/save`) and **Reload the page (`F5`)** -> prove all 6 `Proposed` rows and `savedAt` come back from PostgreSQL (`GET /api/schedule`).

### Step C9 — Confirm Schedule & Immutable Lock (`/executive/schedule`, Window 1)

1. Click **Approve & Confirm** (`POST /api/schedule/confirm`) -> all 6 rows become `Confirmed`, action buttons lock to read-only (`BR-14`).

### Step C10 — Interviewer Views Assigned Interviews & Submits Assessment (`/interviews`, Window 3)

1. Switch to **Window 3 (`int-content` — Trần Quốc Bảo)** at `/interviews` (`GET /api/interviews`):
   - Point out he sees **only his 3 assigned interviews** (`I01`, `I03`, `I05`), never `int-comms`'s interviews (`I02`, `I04`, `I06`), and never Executive internal screening notes (`S4`).
2. Click **View CV** on `I01` (`GET /api/applications/A01/cv` -> `200 application/pdf`).
3. Open **Assess** on `I01` -> enter Score `9`, Recommendation `Pass`, Comments `"Clear storytelling examples and well-structured writing samples."` -> click **Submit Assessment** (`POST /api/interviews/I01/assessment` -> `201 Created`).
4. Show that the form switches immediately to read-only (`AS01` submitted; one assessment per interview — **R8**).

### Step C11 — Executive Records & Publishes Results; Applicant Sees Outcome (`/executive/results` & `/notifications`, Windows 1 & 2)

1. Switch to **Window 1 (Executive)** at `/executive/results`:
   - Inspect `Trần Quốc Bảo`'s `9/10 (pass)` assessment on `I01`.
   - Select **Pass** on `A01` and click **Save Result** (`PUT /api/applications/A01/result` -> `publishedAt: null`).
   - Switch briefly to **Window 2 (Student A)** at `/notifications` -> show `A01` result is **still hidden** before publication (`R8`), while `schedule_confirmed` notifications `N01` and `N02` are visible.
2. Back in **Window 1 (Executive)**, click **Publish Result** on `A01` (`POST /api/applications/A01/result/publish`).
3. Switch to **Window 2 (Student A)** and **Reload (`F5`)** `/notifications` and `/my/applications/A01`:
   - Show notification `N07` (`Result published for Content`) and final decision `Pass` persisted in PostgreSQL!

---

## 3. Prepared Failure Cases (Examiner Live Checks)

### Failure Case 1 — R7: Confirming an Incomplete Schedule (`409 SCHEDULE_INCOMPLETE`)

- **Action:** Right after `POST /api/schedule/generate` (before resolving `I01`/`I02` or assigning `I05`/`I06`), attempt `POST /api/schedule/confirm`.
- **Expected API refusal:** `409 Conflict` with `code: "SCHEDULE_INCOMPLETE"` and `details: { unassigned: ["A07", "A09"], conflict: ["A01", "A02"], unreviewed: [...] }`.
- **Database proof:** Reload `/executive/schedule` — status remains `"draft"`, no `confirmed` rows, zero `schedule_confirmed` notifications created.
- **Automated test proving it:** `R7 refuses schedule confirmation when applications are open, when no draft exists, or when unreviewed, unassigned or conflict rows remain` in `server/test/r7-schedule-confirm.test.js`.

### Failure Case 2 — R8 / R7: Mutating Schedule After Confirmation or Submitting Duplicate Assessment (`409`)

- **Action A (R7):** After confirmation, send `PUT /api/interviews/I01` or `PUT /api/interview-setup` -> `409 SCHEDULE_CONFIRMED`, database unchanged.
- **Action B (R8):** As `int-content`, send a second `POST /api/interviews/I01/assessment` -> `409 ASSESSMENT_EXISTS`, original `AS01` (`score: 9`) untouched on reload.
- **Automated tests proving it:** `R7 confirms schedule once all prerequisites hold, creates applicant notifications, and locks schedule, setup and campaign against further edits` (`r7-schedule-confirm.test.js`) and `R8 allows only the assigned interviewer to submit a single validated assessment after confirmation` (`r8-assessments-results.test.js`).

### Ownership / Role Refusal Check — S4: Unassigned Interviewer Accessing Another Interviewer's Interview (`403 FORBIDDEN`)

- **Action:** Signed in as `int-comms` (`Lê Hải Yến`), send `GET /api/interviews/I01/assessment` or `POST /api/interviews/I01/assessment` (where `I01` is assigned to `int-content`), or `GET /api/applications/A01/cv`.
- **Expected API refusal:** `403 Forbidden` with `error.code: "FORBIDDEN"` (`"You are not assigned to this interview."`).
- **Automated test proving it:** `S4 isolates interviewer and applicant ownership and never exposes internal application notes` in `server/test/s4-schedule-assessments.test.js`.

---

## 4. Viva (`Vấn Đáp`) Code Defense Cheat Sheet

### Huy's Owned Backend & Frontend Files

| File | Responsibility | What breaks if key logic is removed |
|---|---|---|
| `server/src/services/schedule-rules.js` | Pure R5 slot generation & greedy matching (`generateDraftAssignments`), R6 interval overlap recomputation (`recomputeConflicts`), CSV escaping, and input validators | Removing `aStart < bEnd && bStart < aEnd` breaks R6 overlap detection (or falsely flags adjacent `09:00–09:20` / `09:20–09:40` slots if `<=` is used). Removing the `qualified.length === 0` unassigned branch breaks R5. |
| `server/src/data/schedule.js` | Parameterized SQL (`$1..$n`) for `interview_setups`, `interviews`, `assessments`, `application_results`, `notifications` | Removing `keepSlotIds` union with `application_availability` during regeneration would violate PostgreSQL FK `application_availability_campaign_id_slot_id_fkey`. Removing `ORDER BY created_at DESC, id DESC` breaks deterministic notification ordering (`N07`, `N02`, `N01`). |
| `server/src/routes/schedule.js` | Express routes for C8–C9 (`/api/schedule*`, `/api/interviews*`), transactional `FOR UPDATE` row locks, R7 prerequisite checks | Removing `withTransaction` + `FOR UPDATE` allows concurrent edits during `confirm`. Removing `req.user.id` filter in `GET /api/interviews` leaks other interviewers'/applicants' schedules (violates S4). |
| `server/src/routes/assessments.js` | Express routes for C10–C11 (`/api/interviews/:id/assessment`, `/api/applications/:id/result*`, `/api/notifications`) | Removing `iv.interviewer_id !== req.user.id` allows any interviewer to grade any applicant (violates R8 & S4). Returning `result` to applicants before `published_at` is set leaks unpublished pass/fail drafts (violates R8). |
| `client/src/features/schedule/SchedulePage.jsx` | Executive C8–C9 UI: generate, filter, inline conflict/assign drawer, CSV export, `Approve & Confirm` | Uses `useApi` + `DataState` for 4 modes and updates UI directly from API responses without `window.location.reload()`. |
| `client/src/features/assessments/*` | `MyInterviewsPage.jsx` (C10), `ResultsPage.jsx` (C11 Exec), `NotificationsPage.jsx` (C11 Applicant) | Client validates assessment score `1–10` and comments `1–1000` before submit while server independently enforces the same limits. |

### Key Cross-Team Code Awareness (Hải & Trung)

- **Hải (`auth.js`, `campaigns.js`, `interview-setup.js`, `transaction.js`):**
  - `middleware/auth.js` verifies HS256 JWTs (`jwt.verify(token, jwtSecret, { algorithms: ['HS256'] })`), rejecting `alg: none`, wrong secrets and expired tokens with `401 UNAUTHENTICATED`, and populates `req.user = { id: claims.sub, name: claims.name, role: claims.role }` — role **never** comes from `req.body` or query params.
  - `db/transaction.js` (`withTransaction`) wraps multi-statement writes in `BEGIN` / `COMMIT` with automatic `ROLLBACK` on error and always releases the pooled client in `finally`.
- **Trung (`applications` C5–C7, R2–R4, S5):**
  - `POST /api/applications` checks campaign `open`, validates fields + `%PDF-` magic bytes + `<= 5 MiB` (S5), checks `(applicant_id, position_id)` uniqueness returning `409 DUPLICATE_APPLICATION` with `details.applicationId` (R3), and stores CVs under a server-generated UUID filename inside `UPLOAD_DIR` (never trusting `originalname` for disk paths).
  - `applicantView` strips internal `note` (S4) and hides `result` until `result_published_at` is non-null (R8); `POST /api/applications/:id/decision` updates only the targeted application ID so Student A's `A01` and `A02` stay independent (R4).
