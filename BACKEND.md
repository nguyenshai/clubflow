# ClubFlow back end (PA#4)

The Express server in `server/` implements the contract in `docs/api/`. The PA#3 front end in `client/` calls it through relative `/api` paths.

## 1. Team

| Full name | Student ID | Server parts |
|---|---|---|
| Nguyễn Cát Huy | 21127300 | Schedule, assessments, results, notifications (R5–R8, S4 for those routes) |
| Nguyễn Sơn Hải | 24127163 | Foundation, sign-in, campaigns, interview setup (R1, S1 sign-in, S2, S3) |
| Châu Vũ Trung | 24127256 | Applications: apply, review list, decisions, notes, CVs (R2–R4, S1 lists, S4 applications, S5) |

## 2. How to run it

You need Node 22 or newer and PostgreSQL 17, with an empty database that the server reaches through `DATABASE_URL`.

```sh
cd server
npm ci --ignore-scripts
cp .env.example .env      # then set DATABASE_URL and a long random JWT_SECRET
npm run seed
npm start
npm test
```

- `npm run seed` applies `server/db/schema.sql` if the tables are missing, empties every table, loads the story data and writes one sample CV per seeded application into `UPLOAD_DIR` (`demo-a01.pdf` … `demo-a12.pdf`). It gives the same state on an empty and on a used database (test `seed run again on a used database gives the same state as on an empty one`, `server/test/seed.test.js`). In `UPLOAD_DIR` it deletes only the CVs the server stored (`<uuid>.pdf`, `demo-*.pdf`) that no application points to, so a CV sent while the seed runs stays (test `seed CV sweep keeps a CV an application points to and removes the unused ones`); other files stay.
- `schema.sql` is applied once per database. A database set up before 2026-12-07 lacks the id sequences and `sort_order` columns: empty it once (`DROP SCHEMA public CASCADE; CREATE SCHEMA public;`), then run `npm run seed`.
- `npm test` uses the database in `DATABASE_URL`; each test file resets it and seeds it again.
- Front end: in `client/`, `npm ci`, `npm run build`, `npx vite preview`. It forwards `/api` to port 3001.

Variables in `server/.env.example`:

| Variable | Meaning |
|---|---|
| `PORT` | Port the server listens on, on every interface. Default 3001. |
| `DATABASE_URL` | PostgreSQL 17 connection string. Required: without it the server stops with `DATABASE_URL is required.` |
| `JWT_SECRET` | Key that signs and verifies the tokens. Required, no fallback: without it the server stops with `JWT_SECRET is required.` |
| `UPLOAD_DIR` | Folder for uploaded CVs, outside `src/`; relative to the folder the server starts in (`server/`). Default `./uploads`. Created when missing. |
| `APP_TODAY` | The date the server treats as today (`2026-11-18`). Checked at start-up; no rule compares a date with it yet, because applications are open or closed by the campaign's status. |

## 3. Demo accounts

Created by `npm run seed` (story in `docs/design/data-story.md`).

| Name in examples | Role | E-mail | Password | Who |
|---|---|---|---|---|
| exec | executive | exec@clubflow.test | exec-demo | The club's recruitment lead (Phạm Ngọc Anh) |
| studentA | applicant | studenta@clubflow.test | studenta-demo | Student A, with A01 (Content) and A02 (Communications) |
| studentB | applicant | studentb@clubflow.test | studentb-demo | Student B, with A12 (Content) |
| int-content | interviewer | int-content@clubflow.test | int-content-demo | Trần Quốc Bảo, assigned to Content |
| int-comms | interviewer | int-comms@clubflow.test | int-comms-demo | Lê Hải Yến, assigned to Communications |

The other story applicants (A03–A11) can sign in with the password `applicant-demo`. No person is both an applicant and an interviewer.

The seed puts this internal screening note on `A01`:

```text
Screening: runs the faculty newsletter column; check the applicant can attend on 16 December.
```

## 4. Data model

PostgreSQL 17, defined in `server/db/schema.sql` and applied by `server/src/db/migrations.js`. Ids are text, except notification ids. New campaign, department and position ids (`c-draft-N`, `d-draft-N`, `p-draft-N`) take N from the sequences `campaign_draft_id_seq`, `department_draft_id_seq` and `position_draft_id_seq`, which only go up, like the mock; the seed starts them at 1 again.

| Table | Main fields | Links |
|---|---|---|
| `users` | `id`, `name`, `role` (executive, applicant, interviewer), `email` (unique, case ignored), `password_hash` (bcrypt) | |
| `campaigns` | `id`, `name`, `club`, `description`, `instructions`, `status` (draft, open, closed), `opens_at`, `closes_at`, `opened_at` | at most one `open` (unique index) |
| `departments` | `id`, `name`, `sort_order` (place in the body) | `campaign_id` → `campaigns` |
| `positions` | `id`, `title`, `quota`, `description`, `requirements`, `sort_order` (place in the body) | (`campaign_id`, `department_id`) → `departments` |
| `rooms` | `id`, `name` | |
| `interview_setups` | `interview_date`, `window_start`, `window_end`, `slot_duration_minutes`, `schedule_status` (none, draft, confirmed), `saved_at`, `confirmed_at` | one per campaign: `campaign_id` is the key |
| `interview_setup_rooms` | | `campaign_id` → `interview_setups`, `room_id` → `rooms` |
| `interview_slots` | `id` (`s-0900` …), `starts_at`, `ends_at` | `campaign_id` → `interview_setups` |
| `interviewer_position_qualifications` | | `campaign_id`, `interviewer_id` → `users`, `position_id` → `positions` |
| `interviewer_availability` | `starts_at`, `ends_at` | `campaign_id`, `interviewer_id` → `users` |
| `applications` | `id` (`A01` …), form fields (`full_name`, `student_id`, `email`, `phone`, `faculty`, `study_year`), `status` (submitted, shortlisted, rejected), `submitted_at`, `statement`, `cv_original_name`, `cv_storage_name`, `cv_size_bytes`, `note` | `campaign_id`, `applicant_id` → `users`, `position_id` → `positions`; unique (`campaign_id`, `applicant_id`, `position_id`) |
| `application_availability` | | `application_id` → `applications`, (`campaign_id`, `slot_id`) → `interview_slots` |
| `interviews` | `id` (`I01` …), `state` (proposed, unassigned, conflict, confirmed), `reason` | `application_id` (unique) → `applications`, `slot_id` → `interview_slots`, `room_id` → `rooms`, `interviewer_id` → `users` |
| `assessments` | `answers` (JSON: `id`, `score`, `recommendation`, `comments`), `submitted_at` | `interview_id` (key) → `interviews`, `interviewer_id` → `users` |
| `application_results` | `decision` (pass, fail), `note`, `published_at` (empty until published) | `application_id` (key) → `applications` |
| `notifications` | `id` (shown as `N01` …), `type` (schedule_confirmed, result_published), `title`, `message`, `created_at`, `read_at` | `user_id` → `users`, `application_id` → `applications` |

## 5. Rules and checks

Files are under `server/src/`, tests under `server/test/`. The requests for each row are in [Appendix A](#appendix-a-the-checks-one-rule-at-a-time).

| Id | What | Where enforced | Test names (file) | Requests |
|---|---|---|---|---|
| R1 | A campaign publishes only when complete | `routes/campaigns.js` (`validateForPublish`, `POST /:id/publish`) | `r1-publish-campaign.test.js`:<br>`R1 publishes a complete campaign`<br>`R1 rejects a closing date before the opening date and leaves the campaign draft`<br>`R1 rejects missing campaign requirements and leaves the campaign draft`<br>`R1 rejects a position with an invalid quota and leaves the campaign draft`<br>`R1 validates all required department and position fields`<br>`R1 requires an executive and returns not found for an unknown campaign`<br>`R1 refuses an already-open campaign and leaves another draft unchanged`<br>`R1 refuses to publish a campaign that is no longer a draft`<br>`r1-campaign-ids.test.js`:<br>`R1 a campaign created on a fresh seed gets the contract ids c-draft-1, d-draft-1 and p-draft-1`<br>`r1-campaign-ids-safety.test.js`:<br>`R1 department and position ids sent in a POST are ignored, so a huge or taken id cannot break later saves`<br>`R1 an id is never handed out again after its department is removed`<br>`R1 departments and positions come back in the order of the body, also past ten`<br>`R1 two campaigns saved at the same time both succeed (no deadlock on new ids)` | [R1](#r1) |
| R2 | An application is checked before it is stored | `routes/applications.js` (`POST /applications`), `services/application-rules.js` (`checkForm`), `services/files.js` | `r2-apply.test.js`:<br>`R2 a complete application is stored and answered as the applicant sees it`<br>`R2 a CV over 5 MB, a statement over 300 words or a slot the club does not offer is refused and nothing is stored`<br>`R2 every field of the form is checked, with one message per field`<br>`R2 only applicants apply, and only while the campaign is open` | [R2](#r2) |
| R3 | One application per position | `routes/applications.js` (duplicate check in the transaction); unique constraint in `db/schema.sql` | `r3-duplicate.test.js`:<br>`R3 second application for the same position returns 409 with the existing id`<br>`R3 applying for another position of the same campaign is allowed, once` | [R3](#r3) |
| R4 | A decision changes one application | `routes/applications.js` (`POST /applications/:id/decision`, `PUT /applications/:id/note`, `WHERE id = $1`) | `r4-decision.test.js`:<br>`R4 shortlisting or rejecting A01 leaves A02 as it was`<br>`R4 the internal note stays with the application it was written on`<br>`R4 a decision or a note is checked and only the Executive may make it` | [R4](#r4) |
| R5 | The draft schedule follows the brief | `services/schedule-rules.js`, `routes/schedule.js`, `data/schedule.js` | `r5-schedule-generate.test.js`:<br>`R5 returns an empty none schedule before generation`<br>`R5 schedules only shortlisted applications with qualified available interviewers and free rooms and keeps unschedulable ones unassigned without rejecting them`<br>`R5 marks shortlisted applications unassigned when interviewer availability or room capacity cannot fit any slot`<br>`R5 validates interviewDate, time window, slotDuration and unexpected fields before writing`<br>`R5 refuses schedule generation while applications are still open or when setup is missing` | [R5](#r5) |
| R6 | Every edit is checked again | `services/schedule-rules.js` (`recomputeConflicts`), `routes/schedule.js`, `data/schedule.js` | `r6-schedule-conflicts.test.js`:<br>`R6 detects applicant overlap on both affected rows and clears both when resolved to a non-overlapping slot`<br>`R6 marks both affected rows as conflict on interviewer overlap and room overlap during schedule edits`<br>`R6 refuses resolve on non-conflict rows and validates slotId, roomId, interviewerId and unknown interviews`<br>`R6 saves draft schedule timestamp and exports UTF-8 CSV rows` | [R6](#r6) |
| R7 | Confirmation has conditions, then nothing changes | `routes/schedule.js`, `data/schedule.js`, `routes/campaigns.js`, `routes/interview-setup.js`, `routes/applications.js` (`SCHEDULE_CONFIRMED`) | `r7-schedule-confirm.test.js`:<br>`R7 refuses schedule confirmation when applications are open, when no draft exists, or when unreviewed, unassigned or conflict rows remain`<br>`R7 confirms schedule once all prerequisites hold, creates applicant notifications, and locks schedule, setup and campaign against further edits` | [R7](#r7) |
| R8 | Assessments and results | `routes/assessments.js`, `services/schedule-rules.js`, `data/schedule.js` | `r8-assessments-results.test.js`:<br>`R8 refuses assessments and final results before the schedule is confirmed`<br>`R8 allows only the assigned interviewer to submit a single validated assessment after confirmation`<br>`R8 lets Executive record pass/fail on shortlisted applications and hides outcomes from applicants until published` | [R8](#r8) |
| S1 | No query built from strings | every `pool.query` / `client.query` in `routes/` and `data/` takes `$n` parameters; `services/application-rules.js` checks `sort`, `order`, `status`, `position`, `page`, `pageSize` against lists | `s1-list.test.js`:<br>`S1 a query value outside its allow-list is refused with the field named`<br>`S1 SQL injection strings in the search box are only text: no match, no error, nothing changed`<br>`s1-paging-params.test.js`:<br>`S1 page and page size reach PostgreSQL as parameters, not as SQL text`<br>`auth.test.js` (name without the id, see section 9):<br>`auth database lookup parameterizes email and CORS is not enabled for arbitrary origins` | [S1](#s1) |
| S2 | No secret in the code | `config.js` (`readConfig` throws without `JWT_SECRET`); `server/.env.example`; `.gitignore` | `config.test.js` (name without the id, see section 9):<br>`configuration refuses to start without a JWT secret` | [S2](#s2) (commands) |
| S3 | No CORS open to every origin | `app.js`: no `cors` middleware at all, so no `Access-Control-Allow-Origin` is ever sent | `auth.test.js` (name without the id, see section 9):<br>`auth database lookup parameterizes email and CORS is not enabled for arbitrary origins` | [S3](#s3) |
| S4 | Ownership checks | `middleware/auth.js` (`jwt.verify`, HS256 only, role from the token), `routes/applications.js` (own applications, CV access), `routes/schedule.js`, `routes/assessments.js`, `data/schedule.js` | `s4-ownership.test.js`:<br>`S4 my applications: only the caller's own, oldest first, without the note`<br>`S4 another student's application answers 404, the caller's own answers 200`<br>`S4 an applicant or an interviewer cannot read the review list, a review view or another student's CV`<br>`s4-schedule-assessments.test.js`:<br>`S4 rejects missing, wrong-secret and expired tokens with 401 across schedule, interview, assessment, result and notification endpoints`<br>`S4 enforces role boundaries on executive schedule/result routes, personal interviews and applicant notifications`<br>`S4 isolates interviewer and applicant ownership and never exposes internal application notes` | [S4](#s4) |
| S5 | Upload limits | `routes/applications.js` (multer limits, CV route headers), `services/files.js` (`looksLikePdf`), `services/application-rules.js` | `s5-upload.test.js`:<br>`S5 a PDF of 5 MB plus one byte is refused in the error shape and nothing is stored`<br>`S5 an HTML file named cv.pdf sent as application/pdf is refused and nothing is stored`<br>`S5 a real PDF named ../../index.js is stored under a name the server makes up and served as application/pdf`<br>`s5-filename.test.js`:<br>`S5 a CV with a Vietnamese file name keeps that name, in the review view and in the download header` | [S5](#s5) |

## 6. Uploads

The only upload is the CV of an application: the file field `cv` of `POST /api/applications` (applicants only, while the campaign is open).

- **Accepted:** one PDF of at most 5 MB (5 242 880 bytes). The server checks that the file starts with `%PDF-` (`services/files.js`); the file name and the declared type are not trusted. Multer refuses a larger file while reading it, and the form is limited to one file, 20 fields and 64 KB per field value.
- **Where it goes:** the upload is held in memory. It is written only after every field, the position and the campaign are checked, to `UPLOAD_DIR` under a name the server makes up, `<random UUID>.pdf`. If saving the application then fails (for example a duplicate), the file is removed. The client's file name, without its path, is kept in the database only to show it. No object store is used.
- **Who may open it** (`GET /api/applications/:id/cv`): the Executive; the applicant who owns the application; the interviewer assigned to it, once the schedule is confirmed. Another signed-in user gets 403; a request without a valid token gets 401. The folder is not served as static files.
- **Served headers:** `Content-Type: application/pdf`, `X-Content-Type-Options: nosniff`, and `Content-Disposition: inline` with an ASCII `filename` and a UTF-8 `filename*` (so `Hồ sơ Nguyễn Đức.pdf` keeps its name).

## 7. Sign-in

- `POST /api/auth/login` checks the password against a bcrypt hash (`bcryptjs`) and answers a JWT signed with `JWT_SECRET` (HS256) that **expires after 24 hours**. A wrong password and an unknown e-mail get the same answer, `401 INVALID_CREDENTIALS`. The server verifies the token with `jwt.verify` and accepts HS256 only, so `alg: none` and edited tokens get 401; the role is read from the verified token (`server/src/middleware/auth.js`).
- **Where the front end keeps it:** `localStorage`, key `clubflow.session`, as `{ token, user }` (`client/src/auth/AuthContext.jsx`). Requests made while signed in send it in `Authorization: Bearer`.
- **Why:** the user stays signed in after a page reload, which the C1–C11 walk needs. The token is not a cookie, so the browser never sends it by itself with a request that another site starts (no cross-site request forgery).
- **Trade-off:** any script on the page can read `localStorage`, so a cross-site scripting hole would expose the token. React escapes what it renders, and the 24-hour expiry limits how long a stolen token works.
- **When it is cleared:** on sign-out, and when a request sent with a token answers 401; the app then shows "Your session has ended. Sign in again." on the sign-in screen.

## 8. Product owner decisions

The team has **no product-owner post or answer** to link, so none is cited. The rows below are **team decisions**.

| Team decision | Recorded in |
|---|---|
| Applications are closed with `POST /api/campaigns/:id/close` (decision P4). | `docs/design/data-story.md`, decision 1; `docs/team/decisions.md`, section 5 |
| One campaign can be open at a time; publishing another answers `409 CAMPAIGN_ALREADY_OPEN`. The current campaign is the open one, else the closed one opened last. | `docs/team/decisions.md`, section 5 |
| A rejected applicant sees `rejected` for the CV round, with no interview and no result. | `docs/team/decisions.md`, section 5 |
| Confirmation needs closed applications, every application reviewed, and no Unassigned or Conflict row. Back-to-back interviews do not conflict. | `docs/team/decisions.md`, section 5 |
| After confirmation, the campaign, the interview setup, the applications and the schedule are read-only (`409 SCHEDULE_CONFIRMED`). | `docs/team/decisions.md`, section 5 |
| A position that has applications cannot be removed (`409 POSITION_IN_USE`). | `docs/team/decisions.md`, section 5 |

`docs/team/decisions.md` was written for PA#3 and is in Vietnamese.

## 9. Not done

Every endpoint of `docs/api/README.md` has a route, and every rule and flaw has tests that pass. What does not work, or is not shown yet:

1. **S2 and S3 have tests, but their names do not start with the id:** `configuration refuses to start without a JWT secret` (`config.test.js`) and `auth database lookup parameterizes email and CORS is not enabled for arbitrary origins` (`auth.test.js`).
2. The duplicate-application message differs from the contract example: the server says "You already applied for this position.", `04-applications.md` says "You have already applied for this position." Status, code and field names match.
3. Every seeded CV is the same generated sample PDF, so the seeded `cv.size` does not match the file.
4. `APP_TODAY` is read and checked at start-up but no rule uses it (see section 2).
5. The C1–C11 browser walk has not been repeated on this commit. The last recorded walk covers C5–C7 on the applications server (`docs/evidence/c5-c7.md`, 46/46). The 401 after a restart with another `JWT_SECRET` is handled in the front end ("Your session has ended. Sign in again.") but not recorded on this commit.

## Appendix A: the checks, one rule at a time

How to read them:

- Each subsection starts on a **fresh seed** (`npm run seed`, then `npm start`) and runs from top to bottom. Where it needs a state the seed does not have, it first creates it through the API.
- `{{token:name}}` is the token of that account in section 3; `…` in an answer means "anything".
- `contract-check.mjs` reads requests only from `docs/api/`. To send a subsection with it, copy it into a Markdown file in the `docs/api/` folder of a scratch copy of the repository and run `--only <that file>`. It compares status codes and field names; differences in values are notes.

### R1

- **State needed:** a draft. The seed's `c-2026` is open, so the last request closes it first.

```http
POST /api/campaigns
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"name": "SAB Recruitment 2027", "opensAt": "2027-02-05T00:00:00+07:00", "closesAt": "2027-01-11T23:59:00+07:00", "departments": [{"name": "Media & Communications", "positions": [{"title": "Content", "description": "Write posts.", "requirements": "Copywriting."}]}]}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"campaign": {"id": "c-draft-1", "status": "draft", …}}
```

```http
POST /api/campaigns/c-draft-1/publish
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "The campaign cannot be published yet.", "fields": {"club": …, "description": …, "instructions": …, "closesAt": "Closing date must be after the opening date."}, "details": {}}}
```

```http
GET /api/campaigns/c-draft-1
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign": {"id": "c-draft-1", "status": "draft", …}}
```

- **What it shows:** every missing field and the dates in the wrong order are named in one 400, and the campaign stays a draft. A wrong quota is refused when the draft is saved (`400` from `POST /api/campaigns`), and at publish in the test `R1 rejects a position with an invalid quota and leaves the campaign draft`. The publish of a complete draft is in `docs/api/02-campaigns.md`.

### R2

```sh
curl -i http://localhost:3001/api/applications \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F positionId=p-events \
  -F "fullName=Student A" \
  -F studentId=24120001 \
  -F email=not-an-email \
  -F phone=0901234567 \
  -F "faculty=Information Technology" \
  -F studyYear=2 \
  -F "statement=I organised two orientation days." \
  -F availability=s-2300 \
  -F "cv=@{{file:student-a-cv.pdf:200KB}};type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Some fields are invalid.", "fields": {"email": …, "availability": …}, "details": {}}}
```

```http
GET /api/me/applications
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items": [{"id": "A01", …}, {"id": "A02", …}]}
```

- **What it shows:** a wrong e-mail and a slot the club does not offer are each named, and nothing is stored (Student A still has only A01 and A02). The CV over 5 MB, the PNG and the 301-word statement are in `docs/api/04-applications.md`.

### R3

```sh
curl -i http://localhost:3001/api/applications \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F positionId=p-content \
  -F "fullName=Student A" \
  -F studentId=24120001 \
  -F email=studenta@clubflow.test \
  -F phone=0901234567 \
  -F "faculty=Information Technology" \
  -F studyYear=2 \
  -F "statement=Second try for Content." \
  -F availability=s-0900 \
  -F "cv=@{{file:student-a-cv.pdf:200KB}};type=application/pdf"
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "DUPLICATE_APPLICATION", "message": "You already applied for this position.", "fields": {}, "details": {"applicationId": "A01"}}}
```

- **What it shows:** Student A applying for Content again gets 409 with the id of A01. Applying for another position (Event Operations, new id `A13`) is the first example of `POST /api/applications` in `docs/api/04-applications.md`.

### R4

```http
POST /api/applications/A01/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "rejected"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A01", "status": "rejected", …}}
```

```http
GET /api/applications/A02
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A02", "status": "submitted", "note": "", …}}
```

```http
GET /api/applications/A01
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A01", "status": "rejected", "note": "Screening: runs the faculty newsletter column; check the applicant can attend on 16 December.", …}}
```

- **What it shows:** rejecting A01 leaves A02 submitted, and the note stays on A01 only.

### R5

- **State needed:** fresh seed, then shortlist `A01` and `A02` and close `c-2026`.

```http
POST /api/applications/A01/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "shortlisted"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A01", "status": "shortlisted", …}, …}
```

```http
POST /api/applications/A02/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "shortlisted"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A02", "status": "shortlisted", …}, …}
```

```http
POST /api/campaigns/c-2026/close
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign": {"id": "c-2026", "status": "closed", …}, …}
```

```http
POST /api/schedule/generate
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-12-16", "windowStart": "10:00", "windowEnd": "09:30", "slotDuration": 25}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Some fields are invalid.", "fields": {"windowEnd": "End time must be after the start time.", "slotDuration": "Choose 15, 20 or 30 minutes."}, "details": {}}}
```

```http
POST /api/schedule/generate
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-12-16", "windowStart": "09:00", "windowEnd": "11:00", "slotDuration": 20}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"schedule": {"campaignId": "c-2026", "status": "draft", "stats": {"total": 6, "proposed": 2, "conflict": 2, "unassigned": 2, "confirmed": 0, …}, …}, …}
```

- **What it shows:** a wrong window and slot duration are refused with 400. A valid generation places only the 6 shortlisted applications, with interviewers of their position, free times and free rooms. `A07` and `A09` stay `unassigned` (not rejected): Event Operations and Design & Media have no interviewer.

### R6

- **State needed:** fresh seed, shortlist `A01` and `A02`, close `c-2026`, generate the draft (so `I01` and `I02`, both Student A's, overlap at 09:00–09:20).

```http
POST /api/applications/A01/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "shortlisted"}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/applications/A02/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "shortlisted"}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/campaigns/c-2026/close
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/schedule/generate
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-12-16", "windowStart": "09:00", "windowEnd": "11:00", "slotDuration": 20}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/interviews/I03/resolve
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"slotId": "s-0920", "roomId": "room-a", "interviewerId": "u-int-content"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "NOT_A_CONFLICT", "message": "This interview does not have a conflict to resolve.", "fields": {}, "details": {}}}
```

```http
PUT /api/interviews/I05
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"slotId": "s-0900", "roomId": "room-c", "interviewerId": "u-int-content"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"interview": {"id": "I05", "applicationId": "A07", "state": "conflict", "conflict": {"type": "interviewer_overlap", "withInterviewIds": ["I01"], …}, …}, …}
```

```http
POST /api/interviews/I02/resolve
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"slotId": "s-0940", "roomId": "room-b", "interviewerId": "u-int-comms"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"interview": {"id": "I02", "applicationId": "A02", "state": "proposed", "conflict": null, …}, …}
```

- **What it shows:** moving `I05` onto `int-content`'s 09:00–09:20 makes `I05` and `I01` both `conflict` (`interviewer_overlap`). Moving `I02` to 09:40 clears Student A's double booking; adjacent slots (09:00–09:20 and 09:20–09:40) do not conflict.

### R7

- **State needed:** fresh seed, shortlist `A01` and `A02`, close `c-2026`, generate the draft.

```http
POST /api/applications/A01/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "shortlisted"}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/applications/A02/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "shortlisted"}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/campaigns/c-2026/close
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/schedule/generate
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/schedule/confirm
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "SCHEDULE_INCOMPLETE", "message": "Cannot confirm schedule until all conflicts, unassigned rows and unreviewed applications are resolved.", "fields": {}, "details": {"unassigned": ["A07", "A09"], "conflict": ["A01", "A02"], "unreviewed": ["A06", "A08", "A12"]}}}
```

```http
POST /api/interviews/I02/resolve
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"slotId": "s-0940", "roomId": "room-b", "interviewerId": "u-int-comms"}
```

```http
HTTP/1.1 200 OK
```

```http
PUT /api/interviews/I05
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"slotId": "s-0940", "roomId": "room-c", "interviewerId": "u-int-content"}
```

```http
HTTP/1.1 200 OK
```

```http
PUT /api/interviews/I06
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"slotId": "s-1020", "roomId": "room-c", "interviewerId": "u-int-comms"}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/applications/A06/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "rejected"}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/applications/A08/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "rejected"}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/applications/A12/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "rejected"}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/schedule/confirm
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"schedule": {"campaignId": "c-2026", "status": "confirmed", "stats": {"total": 6, "proposed": 0, "conflict": 0, "unassigned": 0, "confirmed": 6, …}, …}, …}
```

```http
PUT /api/interviews/I01
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"slotId": "s-1000", "roomId": "room-a", "interviewerId": "u-int-content"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "SCHEDULE_CONFIRMED", "message": "The schedule is confirmed and read-only.", "fields": {}, "details": {}}}
```

```http
POST /api/applications/A03/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "rejected"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "SCHEDULE_CONFIRMED", "message": "Applications are read-only after schedule confirmation.", "fields": {}, "details": {}}}
```

- **What it shows:** confirming with conflicts, unassigned rows or unreviewed applications is refused with 409, naming every blocking application. Once they are resolved, confirmation passes; after it, editing the schedule or an application is refused with `409 SCHEDULE_CONFIRMED`.

### R8

- **State needed:** a confirmed schedule. The first requests are the ones of R7 that confirm it.

```http
POST /api/applications/A01/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "shortlisted"}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/applications/A02/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "shortlisted"}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/campaigns/c-2026/close
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/schedule/generate
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/schedule/confirm
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "SCHEDULE_INCOMPLETE", "message": "Cannot confirm schedule until all conflicts, unassigned rows and unreviewed applications are resolved.", "fields": {}, "details": {"unassigned": ["A07", "A09"], "conflict": ["A01", "A02"], "unreviewed": ["A06", "A08", "A12"]}}}
```

```http
POST /api/interviews/I02/resolve
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"slotId": "s-0940", "roomId": "room-b", "interviewerId": "u-int-comms"}
```

```http
HTTP/1.1 200 OK
```

```http
PUT /api/interviews/I05
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"slotId": "s-0940", "roomId": "room-c", "interviewerId": "u-int-content"}
```

```http
HTTP/1.1 200 OK
```

```http
PUT /api/interviews/I06
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"slotId": "s-1020", "roomId": "room-c", "interviewerId": "u-int-comms"}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/applications/A06/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "rejected"}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/applications/A08/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "rejected"}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/applications/A12/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "rejected"}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/schedule/confirm
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"schedule": {"campaignId": "c-2026", "status": "confirmed", "stats": {"total": 6, "proposed": 0, "conflict": 0, "unassigned": 0, "confirmed": 6, …}, …}, …}
```

Then the checks:

```http
POST /api/interviews/I01/assessment
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{"score": 9, "recommendation": "pass", "comments": "Clear storytelling examples and well-structured writing samples."}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"assessment": {"id": "AS01", "interviewId": "I01", "applicationId": "A01", "score": 9, "recommendation": "pass", …}, …}
```

```http
POST /api/interviews/I01/assessment
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{"score": 8, "recommendation": "fail", "comments": "Second try."}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "ASSESSMENT_EXISTS", "message": "An assessment has already been submitted for this interview.", "fields": {}, "details": {}}}
```

```http
PUT /api/applications/A01/result
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"decision": "pass"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A01", "status": "shortlisted", "result": {"decision": "pass", "publishedAt": null, …}, …}, …}
```

```http
POST /api/applications/A01/result/publish
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A01", "status": "shortlisted", "result": {"decision": "pass", …}, …}, …}
```

```http
GET /api/notifications
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items": [{"id": "N07", "type": "result_published", "applicationId": "A01", …}, {"id": "N02", "type": "schedule_confirmed", "applicationId": "A02", …}, {"id": "N01", "type": "schedule_confirmed", "applicationId": "A01", …}], …}
```

- **What it shows:** the assigned interviewer submits one assessment (201) and cannot submit a second (409). The Executive records Pass, publishes it, and Student A gets the `result_published` notification.

### S1

```http
POST /api/auth/login
Content-Type: application/json

{"email": "' OR '1'='1", "password": "' OR '1'='1"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "INVALID_CREDENTIALS", "message": "E-mail or password is wrong.", "fields": {}, "details": {}}}
```

```http
GET /api/applications?q=%27%3B%20DROP%20TABLE%20users%3B%20--
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items": [], …}
```

```http
GET /api/applications?sort=submitted_at%3B%20DROP%20TABLE%20users
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Some fields are invalid.", "fields": {"sort": "sort must be submittedAt, name, position or status."}, "details": {}}}
```

```http
POST /api/auth/login
Content-Type: application/json

{"email": "exec@clubflow.test", "password": "exec-demo"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"token": …, "user": …}
```

- **What it shows:** the injection strings fail to sign in, match nothing in the search, and a sort field outside the list is refused by name. Nothing answers 500, and the `users` table is still there (the last sign-in works).

### S2

Run by hand (bash, from the repository root); these are commands, not HTTP examples. Results of 2026-12-07, every branch up to `77c81c2`.

```text
# 1. every .env-like file name ever committed, on every branch
git log --all --name-only --pretty=format: | grep -E "(^|/)\.env" | sort -u
# result: server/.env.example only

# 2. connection strings with a password, in every commit
git grep -nIE 'postgres(ql)?://[^:/ "]+:[^@ "]+@' $(git rev-list --all) | cut -d: -f2- | sort -u
# result: the placeholder in server/.env.example (replace-this-password), and the throwaway
# CI database clubflow:clubflow@localhost in .github/workflows/ci.yml and HARNESS.md

# 3. every value or fallback written next to JWT_SECRET, in every commit
git grep -nIE 'JWT_SECRET[^A-Za-z_]{0,4}(=|:|\|\||\?\?)' $(git rev-list --all) | cut -d: -f2- | sort -u
# result: the empty JWT_SECRET= of server/.env.example; test-only values in .github/workflows/ci.yml
# (ci-test-only-not-a-secret), HARNESS.md (local-check-only-not-a-real-secret),
# server/test/config.test.js and server/test/helpers/schedule-test-pool.js; plan and check lines in docs.
# No fallback in server/src.

# 4. start without JWT_SECRET (node directly: "npm start" would load server/.env)
cd server
env -u JWT_SECRET DATABASE_URL=postgres://USER:PASSWORD@localhost:5432/clubflow node src/server.js
# result: exit status 1 and "Error: JWT_SECRET is required." (thrown by readConfig in src/config.js)
```

### S3

The server has no `cors` middleware, so it sends no CORS header at all; the front end reaches it through the Vite proxy. `contract-check.mjs` compares only status and field names, so check the headers with `curl -i`.

```http
GET /api/campaigns/current
Origin: http://attacker.example
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign": …}
```

```text
curl -i -H "Origin: http://attacker.example" http://localhost:3001/api/campaigns/current
curl -i -X OPTIONS -H "Origin: http://attacker.example" -H "Access-Control-Request-Method: POST" http://localhost:3001/api/auth/login
# neither answer has an Access-Control-Allow-Origin header
```

### S4

Applications part, on a fresh seed:

```http
GET /api/me/applications/A01
Authorization: Bearer {{token:studentB}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Application not found.", "fields": {}, "details": {}}}
```

```http
GET /api/applications/A01
Authorization: Bearer {{token:studentB}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "You do not have permission to access this resource.", "fields": {}, "details": {}}}
```

```http
GET /api/applications/A01/cv
Authorization: Bearer {{token:studentB}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "You do not have access to this.", "fields": {}, "details": {}}}
```

```http
GET /api/applications/A01/cv
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "Sign in first.", "fields": {}, "details": {}}}
```

```http
GET /api/applications/A01/cv
Authorization: Bearer {{token:int-comms}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "You do not have access to this.", "fields": {}, "details": {}}}
```

```http
GET /api/me/applications
Authorization: Bearer {{token:studentB}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items": [{"id": "A12", …}]}
```

```http
POST /api/applications/A01/decision
Authorization: Bearer {{token:studentA}}
Content-Type: application/json

{"status": "shortlisted"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "You do not have permission to access this resource.", "fields": {}, "details": {}}}
```

Schedule and interviewer part. First the state it needs: the R7 requests that confirm the schedule, then the first R8 assessment (`AS01` on `I01`):

```http
POST /api/applications/A01/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "shortlisted"}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/applications/A02/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "shortlisted"}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/campaigns/c-2026/close
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/schedule/generate
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/schedule/confirm
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "SCHEDULE_INCOMPLETE", "message": "Cannot confirm schedule until all conflicts, unassigned rows and unreviewed applications are resolved.", "fields": {}, "details": {"unassigned": ["A07", "A09"], "conflict": ["A01", "A02"], "unreviewed": ["A06", "A08", "A12"]}}}
```

```http
POST /api/interviews/I02/resolve
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"slotId": "s-0940", "roomId": "room-b", "interviewerId": "u-int-comms"}
```

```http
HTTP/1.1 200 OK
```

```http
PUT /api/interviews/I05
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"slotId": "s-0940", "roomId": "room-c", "interviewerId": "u-int-content"}
```

```http
HTTP/1.1 200 OK
```

```http
PUT /api/interviews/I06
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"slotId": "s-1020", "roomId": "room-c", "interviewerId": "u-int-comms"}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/applications/A06/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "rejected"}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/applications/A08/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "rejected"}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/applications/A12/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "rejected"}
```

```http
HTTP/1.1 200 OK
```

```http
POST /api/schedule/confirm
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"schedule": {"campaignId": "c-2026", "status": "confirmed", "stats": {"total": 6, "proposed": 0, "conflict": 0, "unassigned": 0, "confirmed": 6, …}, …}, …}
```

```http
POST /api/interviews/I01/assessment
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{"score": 9, "recommendation": "pass", "comments": "Clear storytelling examples and well-structured writing samples."}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"assessment": {"id": "AS01", "interviewId": "I01", "applicationId": "A01", "score": 9, "recommendation": "pass", …}, …}
```

Then the checks:

```http
POST /api/interviews/I01/assessment
Authorization: Bearer {{token:int-comms}}
Content-Type: application/json

{"score": 7, "recommendation": "pass", "comments": "Not my interview."}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "You are not assigned to this interview.", "fields": {}, "details": {}}}
```

```http
GET /api/interviews/I01/assessment
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Applicants cannot view interview assessments.", "fields": {}, "details": {}}}
```

- **What it shows:** another student, an interviewer of another position and a request without a token cannot read A01 or its CV; a list returns only the caller's own applications; an applicant cannot decide; an interviewer cannot assess someone else's interview. The note on A01 is in no answer to an applicant or an interviewer (`S4 isolates interviewer and applicant ownership and never exposes internal application notes`).

### S5

```sh
curl -i http://localhost:3001/api/applications \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F positionId=p-events \
  -F "fullName=Student A" \
  -F studentId=24120001 \
  -F email=studenta@clubflow.test \
  -F phone=0901234567 \
  -F "faculty=Information Technology" \
  -F studyYear=2 \
  -F "statement=I organised two orientation days for my faculty." \
  -F availability=s-0900 \
  -F "cv=@server/test/fixtures/html-as-pdf/cv.pdf;type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Some fields are invalid.", "fields": {"cv": "The CV must be a PDF of at most 5 MB."}, "details": {}}}
```

```sh
curl -i http://localhost:3001/api/applications \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F positionId=p-events \
  -F "fullName=Student A" \
  -F studentId=24120001 \
  -F email=studenta@clubflow.test \
  -F phone=0901234567 \
  -F "faculty=Information Technology" \
  -F studyYear=2 \
  -F "statement=I organised two orientation days for my faculty." \
  -F availability=s-0900 \
  -F "cv=@{{file:student-a-cv.pdf:200KB}};type=application/pdf;filename=../../index.js"
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"application": {"id": "A13", …}}
```

```text
curl -s -D - -o /dev/null -H "Authorization: Bearer {{token:studentA}}" http://localhost:3001/api/applications/A13/cv
# Content-Type: application/pdf
# X-Content-Type-Options: nosniff
# Content-Disposition: inline; filename="index.js"; filename*=UTF-8''index.js
ls server/uploads
# demo-a01.pdf … demo-a12.pdf and one <random UUID>.pdf; nothing named index.js, nothing outside the folder
```

- **What it shows:** an HTML file named `cv.pdf` is refused because it does not start with `%PDF-`, and nothing is stored. A real PDF named `../../index.js` is stored under a name the server makes up, inside `UPLOAD_DIR`, and served as `application/pdf`. The 5 MB + 1 byte case is the "CV larger than 5 MB" example in `docs/api/04-applications.md`.
