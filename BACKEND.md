# ClubFlow — PA#4 Express backend

## 1. Team

| Member | Student ID |
|---|---:|
| Nguyễn Cát Huy | 21127300 |
| Nguyễn Sơn Hải | 24127163 |
| Châu Vũ Trung | 24127256 |

## 2. How to run it

The server uses Node.js 22 or newer and PostgreSQL 17. From `server/`, install the locked
dependencies, copy the example environment file, and set its local database URL and a private
development JWT key:

```powershell
Set-Location server
npm ci --ignore-scripts
Copy-Item .env.example .env
# Edit .env for the local PostgreSQL database and a private JWT_SECRET.
npm run migrate
npm run seed
npm start
```

In another terminal, run the unit and HTTP tests:

```powershell
Set-Location server
npm test
```

`npm run test:integration` also runs the PostgreSQL application API integration checks. It requires
a disposable database that has been migrated and seeded, `TEST_DATABASE_URL`, `JWT_SECRET`, and an
`UPLOAD_DIR` containing the seeded demo CVs. Do not point that test at shared or production data.

| Variable | Use |
|---|---|
| `PORT` | HTTP port; defaults to `3001`. |
| `DATABASE_URL` | PostgreSQL connection URL; required. The value in `.env.example` is a local placeholder. |
| `JWT_SECRET` | Key used to sign and verify JWTs; required, with no fallback. |
| `UPLOAD_DIR` | Folder for uploaded CVs; defaults to `./uploads` relative to the server process. |
| `APP_TODAY` | Date used for campaign date checks; defaults to `2026-11-18` in `YYYY-MM-DD` form. |

`npm run seed` restores the full demo state, including application decisions, schedules, results,
notification IDs and draft ID sequences. Stop the server before seeding and use a disposable
database. The reset discards existing ClubFlow rows and removes uploaded CV files that belonged
to those discarded rows. `npm run migrate` applies schema changes without resetting demo data. The server scripts are
`start`, `test`, `test:integration`, `migrate`, and `seed`.

For the PA#4 checker, stop Express, run `npm run seed`, and restart Express before each of
`01-auth.md` through `07-after-confirm.md`. From the repository root run
`node <path-to-contract-check.mjs> --base http://localhost:3001 --repo . --only <file>.md`.
The numbered files include their own setup requests. Use the same fresh-seed procedure
when trying each check below.

## 3. Demo accounts

These are seeded test accounts. Do not reuse their passwords outside the local demo.

| Name in examples | Role | E-mail | Password |
|---|---|---|---|
| `exec` | executive | `exec@clubflow.test` | `exec-demo` |
| `studentA` | applicant | `studenta@clubflow.test` | `studenta-demo` |
| `studentB` | applicant | `studentb@clubflow.test` | `studentb-demo` |
| `int-content` | interviewer | `int-content@clubflow.test` | `int-content-demo` |
| `int-comms` | interviewer | `int-comms@clubflow.test` | `int-comms-demo` |

The seed also puts this internal note on application `A01`; it is visible to the Executive only:

> Screening: runs the faculty newsletter column; check the applicant can attend on 16 December.

## 4. Data model

The PostgreSQL schema is in `server/db/schema.sql`. Migrations are tracked in the additional
`schema_migrations` table created by the migration runner.

| Table | Main fields and links |
|---|---|
| `users` | `id`, `name`, `role`, `email`, `password_hash`; application and interview ownership points here. |
| `campaigns` | `id`, `name`, `status`, `opens_at`, `closes_at`, `opened_at`; parent of departments, positions, setup and applications. |
| `departments` | `id`, `campaign_id`, `name`; belongs to a campaign. |
| `positions` | `id`, `campaign_id`, `department_id`, `title`, `quota`, `description`, `requirements`; belongs to a department and campaign. |
| `rooms` | `id`, `name`; rooms can be enabled for an interview setup. |
| `interview_setups` | `campaign_id`, interview date/window/duration, `schedule_status`, `saved_at`, `confirmed_at`; one setup per campaign. |
| `interview_setup_rooms` | `(campaign_id, room_id)`; rooms enabled for a setup. |
| `interview_slots` | `(campaign_id, id)`, `starts_at`, `ends_at`; generated from the setup window. |
| `interviewer_position_qualifications` | campaign, interviewer and position IDs; records which positions an interviewer may assess. |
| `interviewer_availability` | campaign, interviewer and available start/end times. |
| `applications` | applicant/campaign/position IDs, submitted profile and CV metadata, `status`, `note`; one application per applicant and position in a campaign. |
| `application_availability` | application, campaign and slot IDs selected by the applicant. |
| `interviews` | `id`, unique `application_id`, campaign/slot/room/interviewer IDs, `state`, `reason`; assignments connect applications to schedule resources. |
| `assessments` | `interview_id`, `interviewer_id`, JSONB `answers`, `submitted_at`; one assessment per interview. |
| `application_results` | `application_id`, `decision`, `note`, `published_at`; `published_at` remains null until release. |
| `notifications` | `user_id`, `type`, `application_id`, `title`, `message`, timestamps; belongs to a user and, when relevant, an application. |
| `schema_migrations` | `filename`, `applied_at`; migration-runner bookkeeping. |

The demo story, campaign and seeded people are also summarized in
[`docs/design/data-story.md`](docs/design/data-story.md).

## 5. Rules and checks

The implementation locations below are relative to `server/`. The rule-specific HTTP checks run in
the application integration file; schedule, campaign and authentication tests use the named files
shown. Appendix A gives representative requests and the state each one needs.

| ID | Rule enforced | Where | Test that proves it | Requests |
|---|---|---|---|---|
| R1 | Publishing requires complete campaign, department and position data, valid dates and quotas; an invalid publish leaves the draft unchanged. | `src/routes/campaigns.js` | `R1 rejects missing campaign requirements and leaves the campaign draft`; `R1 rejects a position with an invalid quota and leaves the campaign draft` (`test/r1-publish-campaign.test.js`) | [R1](#a-r1) |
| R2 | Application fields, campaign state, offered slots and PDF content/size are checked before an application is stored. | `src/routes/applications.js`, `src/services/application-rules.js`, `src/services/files.js` | `R2 validates application fields and accepts a complete application` (`integration/applications.integration.js`) | [R2](#a-r2) |
| R3 | A second application for the same position returns `409 DUPLICATE_APPLICATION` with the original ID; another position remains available. | `src/routes/applications.js` | `R3 duplicate applications return the existing application id without storing another CV` (`integration/applications.integration.js`) | [R3](#a-r3) |
| R4 | Notes and screening decisions update only the addressed application; screening becomes read-only after schedule confirmation. | `src/routes/applications.js` | `R4 a decision and note stay with the application they update` (`integration/applications.integration.js`) | [R4](#a-r4) |
| R5 | Generation considers shortlisted applications, interviewer qualifications/availability, rooms and slot duration; unschedulable applications remain unassigned with a reason. | `src/routes/schedule.js`, `src/services/schedule-rules.js`, `src/data/schedule.js` | `R5 returns an empty none schedule before generation`; `R5 schedules only shortlisted applications with qualified available interviewers and free rooms and keeps unschedulable ones unassigned without rejecting them` (`test/r5-schedule-generate.test.js`) | [R5](#a-r5) |
| R6 | Edits and conflict resolution recompute applicant, interviewer and room overlaps; adjacent time slots do not overlap. | `src/routes/schedule.js`, `src/services/schedule-rules.js`, `src/data/schedule.js` | `R6 detects applicant overlap on both affected rows and clears both when resolved to a non-overlapping slot` (`test/r6-schedule-conflicts.test.js`) | [R6](#a-r6) |
| R7 | Confirmation requires a closed campaign, completed screening and no conflicting or unassigned interviews; confirmation locks later edits. | `src/routes/schedule.js`, `src/routes/campaigns.js`, `src/routes/interview-setup.js` | `R7 refuses schedule confirmation when applications are open, when no draft exists, or when unreviewed, unassigned or conflict rows remain` (`test/r7-schedule-confirm.test.js`) | [R7](#a-r7) |
| R8 | Only the assigned interviewer can submit one assessment after confirmation; Executive results are hidden from applicants until published. | `src/routes/assessments.js`, `src/data/schedule.js` | `R8 allows only the assigned interviewer to submit a single validated assessment after confirmation`; `R8 lets Executive record pass/fail on shortlisted applications and hides outcomes from applicants until published` (`test/r8-assessments-results.test.js`) | [R8](#a-r8) |
| S1 | Search text is a SQL parameter; filter, sort, paging and query values are validated against allowed values. | `src/services/application-rules.js`, `src/routes/applications.js`, `src/routes/auth.js` | `S1 search treats SQL-looking text as data and rejects an unlisted sort` (`integration/applications.integration.js`) | [S1](#a-s1) |
| S2 | No real secret is committed; startup refuses to run without `JWT_SECRET`, with no weak fallback. | `src/config.js`, `src/routes/auth.js`, `src/middleware/auth.js` | `S2 configuration refuses to start without a JWT secret` (`test/config.test.js`), plus the history and startup checks in Appendix A | [S2](#a-s2) |
| S3 | The server does not enable CORS for arbitrary origins. | `src/app.js` (no permissive CORS middleware) | `S3 an arbitrary origin is not allowed by the server` (`test/auth.test.js`) | [S3](#a-s3) |
| S4 | Missing/bad tokens, wrong roles and cross-user access are rejected; private screening notes are not returned to applicants or interviewers. | `src/middleware/auth.js`, `src/routes/applications.js`, `src/routes/schedule.js`, `src/routes/assessments.js` | `S4 applicants see only their own applications and never receive the internal note` (`integration/applications.integration.js`); `S4 rejects missing, wrong-secret and expired tokens with 401 across schedule, interview, assessment, result and notification endpoints` (`test/s4-schedule-assessments.test.js`) | [S4](#a-s4) |
| S5 | CVs are limited to 5 MB, must begin with `%PDF-`, use server-generated storage names, and refused uploads leave no file or application. | `src/routes/applications.js`, `src/services/application-rules.js`, `src/services/files.js` | `S5 oversized and non-PDF CV uploads are refused without storing a file or application` (`integration/applications.integration.js`) | [S5](#a-s5) |

### Appendix A — representative checks

<a id="a-r1"></a>
#### R1 — publish validation

- **Where:** `src/routes/campaigns.js` (`POST /api/campaigns/:id/publish`).
- **Test:** `server/test/r1-publish-campaign.test.js`, including the two titles in the table.
- **State needed:** Fresh seed. Create a draft using `POST /api/campaigns`; use the returned campaign ID below.
- **Requests:**

```http
POST /api/campaigns
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"name": "Incomplete draft"}
```

```http
POST /api/campaigns/{id-returned-above}/publish
Authorization: Bearer {{token:exec}}
```

Expected: `400 VALIDATION`; the error lists missing campaign fields, and the draft remains a draft.

- **What it shows:** The server refuses incomplete campaign data before changing its status.

<a id="a-r2"></a>
#### R2 — application validation

- **Where:** `src/routes/applications.js`, `src/services/application-rules.js`.
- **Test:** `server/integration/applications.integration.js`, `R2 validates application fields and accepts a complete application`.
- **State needed:** Fresh seed and an applicant account; the test uses an isolated applicant and disposable database.
- **Requests:**

```sh
curl -i http://localhost:3001/api/applications \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F positionId=p-events -F fullName="Student A" -F studentId=24120001 \
  -F email=studenta@clubflow.test -F phone=0901234567 \
  -F faculty="Information Technology" -F studyYear=2 \
  -F statement="I have supported student events and want to help the club." \
  -F availability=s-0900 -F availability=s-0920 \
  -F "cv=@{{file:cv.pdf:50KB}};type=application/pdf"
```

Change `studentId` to `123`, use a 301-word statement, or submit a slot not in the setup to get
`400 VALIDATION`. The integration test verifies these failures create neither a row nor a file.

- **What it shows:** Validation occurs before data or uploads are persisted.

<a id="a-r3"></a>
#### R3 — duplicate application

- **Where:** `src/routes/applications.js` and the unique application constraint in `db/schema.sql`.
- **Test:** `server/integration/applications.integration.js`, `R3 duplicate applications return the existing application id without storing another CV`.
- **State needed:** Fresh seed; `studentA` already has application `A01` for `p-content`.
- **Requests:**

```sh
curl -i http://localhost:3001/api/applications \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F positionId=p-content -F fullName="Student A" -F studentId=24120001 \
  -F email=studenta@clubflow.test -F phone=0901234567 \
  -F faculty="Information Technology" -F studyYear=2 \
  -F statement="I write for the faculty newsletter." -F availability=s-0900 \
  -F "cv=@{{file:cv.pdf:50KB}};type=application/pdf"
```

Expected: `409 DUPLICATE_APPLICATION`, `details.applicationId` is `A01`; the uploaded temporary file
is removed.

- **What it shows:** One applicant cannot apply twice for the same position, and the original
application is identified without storing the duplicate.

<a id="a-r4"></a>
#### R4 — decision and note stay with their application

- **Where:** `src/routes/applications.js` (`PUT /api/applications/:id/note` and
  `POST /api/applications/:id/decision`).
- **Test:** `server/integration/applications.integration.js`, `R4 a decision and note stay with the application they update`.
- **State needed:** Fresh seed; `A01` and `A02` belong to the same applicant. The test restores `A01`
  after checking so the seed is unchanged.
- **Requests:**

```http
PUT /api/applications/A01/note
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"note": "R4 integration check"}
```

```http
POST /api/applications/A01/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "shortlisted"}
```

Then read `GET /api/applications/A02` with the Executive token; its status and note remain unchanged.

- **What it shows:** Each mutation targets one application, even when the same applicant owns
  another application.

<a id="a-r5"></a>
#### R5 — generate a draft schedule

- **Where:** `src/services/schedule-rules.js`, `src/routes/schedule.js`.
- **Test:** `server/test/r5-schedule-generate.test.js`.
- **State needed:** Fresh seed; shortlist `A01` and `A02`, then close `c-2026`.
- **Requests:**

```http
POST /api/applications/A01/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "shortlisted"}
```

```http
POST /api/applications/A02/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "shortlisted"}
```

```http
POST /api/campaigns/c-2026/close
Authorization: Bearer {{token:exec}}
```

```http
POST /api/schedule/generate
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-12-16", "windowStart": "09:00", "windowEnd": "11:00", "slotDuration": 20}
```

- **What it shows:** Only shortlisted applicants are scheduled; the response keeps unassignable
  applicants in the schedule with a reason rather than rejecting them.

<a id="a-r6"></a>
#### R6 — recompute conflicts after an edit

- **Where:** `src/services/schedule-rules.js`, `src/routes/schedule.js`.
- **Test:** `server/test/r6-schedule-conflicts.test.js`.
- **State needed:** Fresh seed; shortlist, close and generate a draft as in R5.
- **Requests:**

```http
PUT /api/interviews/I05
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"slotId": "s-0900", "roomId": "room-c", "interviewerId": "u-int-content"}
```

```http
POST /api/interviews/I02/resolve
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"slotId": "s-0940", "roomId": "room-b", "interviewerId": "u-int-comms"}
```

- **What it shows:** The edit marks both rows involved in an interviewer overlap; resolving to a
  non-overlapping slot clears the applicant conflict. Adjacent slots do not overlap.

<a id="a-r7"></a>
#### R7 — confirm only a complete schedule

- **Where:** `src/routes/schedule.js`; confirmation locks are also enforced by the campaign,
  interview-setup and applications routes.
- **Test:** `server/test/r7-schedule-confirm.test.js`.
- **State needed:** Run [R5's setup and generation requests](#a-r5) on a fresh seed.
- **Requests:**

```http
POST /api/schedule/confirm
Authorization: Bearer {{token:exec}}
```

On the initial generated schedule, expect `409 SCHEDULE_INCOMPLETE` with unreviewed,
unassigned or conflicting IDs in `details`. For the successful confirmation, start from a fresh
seed and run the requests under [Prepare from a fresh seed](docs/api/07-after-confirm.md#prepare-from-a-fresh-seed).
The following mutation examples in that file verify `409 SCHEDULE_CONFIRMED`.

- **What it shows:** A schedule cannot be confirmed until all prerequisites are satisfied, and
  confirmation makes subsequent edits read-only.

<a id="a-r8"></a>
#### R8 — assessment and publish results

- **Where:** `src/routes/assessments.js`, `src/data/schedule.js`.
- **Test:** `server/test/r8-assessments-results.test.js`.
- **State needed:** On a fresh seed, run [the setup requests](docs/api/06-assessments-results.md#prepare-from-a-fresh-seed)
  to confirm the schedule with `A01` assigned to `int-content`.
- **Requests:**

```http
POST /api/interviews/I01/assessment
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{"score": 9, "recommendation": "pass", "comments": "Clear examples."}
```

```http
PUT /api/applications/A01/result
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"decision": "pass"}
```

```http
POST /api/applications/A01/result/publish
Authorization: Bearer {{token:exec}}
```

- **What it shows:** The assigned interviewer submits one assessment; applicants only see a result
  after the Executive publishes it, at which point a result notification is created.

<a id="a-s1"></a>
#### S1 — parameterized input and allow-listed query fields

- **Where:** `src/services/application-rules.js`, `src/routes/applications.js`, `src/routes/auth.js`.
- **Test:** `server/integration/applications.integration.js`, `S1 search treats SQL-looking text as data and rejects an unlisted sort`; `server/test/auth.test.js` also checks the login lookup uses a parameter.
- **State needed:** Fresh seed.
- **Requests:**

```http
GET /api/applications?q=%27%20OR%20%271%27%3D%271
Authorization: Bearer {{token:exec}}
```

The search returns `200` with no matching items. A sort value such as
`sort=submitted_at%3BDROP%20TABLE%20users` returns `400 VALIDATION` with a `sort` field error.

- **What it shows:** Search values are data, and query choices are validated before SQL is built.

<a id="a-s2"></a>
#### S2 — secret and startup checks

- **Where:** `src/config.js` requires `JWT_SECRET`; `src/routes/auth.js` signs with it.
- **Test:** `server/test/config.test.js`, `S2 configuration refuses to start without a JWT secret`.
- **State needed:** Run the history scan from the repository root; start the server with a disposable
  local `DATABASE_URL` and no `JWT_SECRET`.
- **Requests/checks:**

```powershell
git log --all --name-only --format= -- ':(glob)**/.env' ':(glob)**/.env.*'
git log --all --format="%H" -G '(postgres|postgresql)://[^:[:space:]]+:[^@[:space:]]+@|JWT_SECRET[[:space:]]*=[^[:space:]]+' -- '*.md' '*.js' '*.mjs' '*.cjs' '*.jsx' '*.ts' '*.tsx' '*.json' '*.yml' '*.yaml' '*.sql' '*.txt' '*.toml' '*.sh' '*.ps1' '*.properties' '*.example'
Set-Location server
$env:JWT_SECRET = ""
node .\src\server.js
```

Only the placeholder `server/.env.example` should appear as an environment file. Set a throwaway
local database URL before the final two commands; startup should stop with `JWT_SECRET is required.`
The history scan on this branch found local/test-only values, not a production credential.

- **What it shows:** The server has no weak JWT fallback and the checked history contains no real
  `.env` file or production credential.

<a id="a-s3"></a>
#### S3 — no arbitrary-origin CORS

- **Where:** `src/app.js` does not install permissive CORS middleware.
- **Test:** `server/test/auth.test.js`, `S3 an arbitrary origin is not allowed by the server`.
- **State needed:** Running server; no token is required for this rejected request.
- **Requests:**

```http
GET /api/auth/me
Origin: https://attacker.example
```

Expected: `401 UNAUTHENTICATED` and no `Access-Control-Allow-Origin` response header.

- **What it shows:** The server does not echo an arbitrary origin or allow `*`; the local Vite proxy
  uses relative `/api` requests and needs no cross-origin access.

<a id="a-s4"></a>
#### S4 — authentication, role and ownership boundaries

- **Where:** `src/middleware/auth.js`, `src/routes/applications.js`, `src/routes/schedule.js`,
  `src/routes/assessments.js`.
- **Test:** `server/integration/applications.integration.js`, `S4 applicants see only their own applications and never receive the internal note`; `server/test/s4-schedule-assessments.test.js`.
- **State needed:** Fresh seed; for interviewer CV access, also confirm the schedule and assign the
  interviewer to that application.
- **Requests:**

```http
GET /api/me/applications/A12
Authorization: Bearer {{token:studentA}}
```

Expected: `404 NOT_FOUND` because `A12` belongs to `studentB`. A request for
`GET /api/applications/A01/cv` as `studentB` returns `403`; the Executive can read it, and the
assigned interviewer can read it only after schedule confirmation.

- **What it shows:** The API checks identity, role and ownership server-side; applicant and
  interviewer views omit the internal screening note.

<a id="a-s5"></a>
#### S5 — PDF upload limits and storage

- **Where:** `src/routes/applications.js`, `src/services/application-rules.js`, `src/services/files.js`.
- **Test:** `server/integration/applications.integration.js`, `S5 oversized and non-PDF CV uploads are refused without storing a file or application`.
- **State needed:** Fresh seed, open campaign and applicant token.
- **Requests:**

```sh
curl -i http://localhost:3001/api/applications \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F positionId=p-events -F fullName="Student A" -F studentId=24120001 \
  -F email=studenta@clubflow.test -F phone=0901234567 \
  -F faculty="Information Technology" -F studyYear=2 \
  -F statement="I have supported student events and want to help the club." \
  -F availability=s-0900 \
  -F "cv=@{{file:oversized.pdf:5242881B}};type=application/pdf"
```

Expected: `400 VALIDATION`; no application or upload file is kept. The integration test also sends
HTML named `cv.pdf` with a declared PDF type and verifies it is refused.

- **What it shows:** The server checks the first bytes and size, makes the storage name itself, and
  serves accepted files as `application/pdf`. The original file name is retained for display and a
  safe download header.

## 6. Uploads

The application endpoint accepts one PDF CV of at most 5 MiB (5,242,880 bytes). The server checks
that its first five bytes are `%PDF-`; the submitted name and declared MIME type are not trusted.
Multer first holds the file in memory, then the server writes accepted bytes under a UUID-based
`.pdf` name inside `UPLOAD_DIR`. Rejected files are not retained. The original, sanitized name is
kept in the database for display and the download header.

`GET /api/applications/:id/cv` returns `application/pdf` inline. An Executive, the owning applicant,
or the assigned interviewer after schedule confirmation may open it. A missing/bad token is `401`;
an authenticated caller without access receives `403`. Uploaded files are local runtime data, not
committed to the repository or stored in an object service.

## 7. Sign-in

`POST /api/auth/login` verifies the password hash and issues an HS256 JWT with an expiry no more than
24 hours away. Unknown e-mail and wrong password receive the same `401` response. Protected routes
verify the signature and expiry; roles come from the verified claims, never from request data.

The React client stores one `{ token, user }` session in `localStorage` under `clubflow.session`.
This keeps a demo session across a page reload; on reload the client calls `/api/auth/me`, and it
clears the session and shows a sign-in message after a `401` or explicit sign-out. This is a
convenience trade-off: JavaScript can read local storage, so this is not the storage choice for a
production app that needs stronger protection from cross-site scripting.

## 8. Product owner decisions

No product-owner post or response URL is recorded in the repository, so no external decision is
claimed here. The following are documented as **team decisions**, not Product Owner decisions, in
[`docs/team/decisions.md`](docs/team/decisions.md) and
[`docs/design/data-story.md`](docs/design/data-story.md):

| Team decision | Effect |
|---|---|
| Close an application campaign through the Executive-only close endpoint. | Supports both the applicant flow and scheduling after applications close. |
| Keep at most one campaign open. | A second publish is rejected while another campaign is open. |
| A rejected applicant has no interview or result. | The applicant sees only the screening outcome. |
| Confirmation requires closed applications, completed screening and a conflict-free schedule. | The confirmed schedule and dependent campaign/setup/screening data become read-only. |

## 9. Not done

- The [integrated browser walk](docs/evidence/2026-12-07-pa6-browser-walk.md) covers C5, C6
  and representative C7 review. It does not repeat every C7 interaction or every invalid request.
- The older C7 browser walk reported accent-insensitive search, narrow drawer layout, slot IDs in
  place of times, delayed read-only messaging and identical sample CV content. Those observations
  have not been rechecked on the integrated base and are not presented as current defects.
- No external Product Owner decision links were available; the listed business choices remain
  documented team decisions.
