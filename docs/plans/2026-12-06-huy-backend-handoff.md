# Handoff for `BACKEND.md` & Integration — Huy (C8–C11, R5–R8, S4)

Date: 2026-12-06
Author: Nguyễn Cát Huy (21127300)
Branch: `huy` (built directly on top of `origin/main` `598a9c3`)

This handoff supplies every fact, Section 5 row, and Appendix A walkthrough that `docs/plans/2026-12-02-backend-md.md` requests from Huy for `BACKEND.md`, plus the two minimal shared-file integration notes for Hải and Trung.

---

## 1. Integration Notes for Hải and Trung

1. **`server/src/app.js` (+4 lines):** Mounts `createScheduleRouter({ pool, jwtSecret })` and `createAssessmentsRouter({ pool, jwtSecret })` under `/api`.
2. **`server/db/schema.sql` (+5 columns on existing tables; no new tables added, `migrations.test.js` still passes):**
   - `interview_setups`: added `saved_at TIMESTAMPTZ` and `confirmed_at TIMESTAMPTZ` so `Schedule.savedAt` (`POST /api/schedule/save`) and `Schedule.confirmedAt` (`POST /api/schedule/confirm`) persist across server restarts.
   - `notifications`: added `type TEXT`, `application_id TEXT REFERENCES applications(id)` and `title TEXT` alongside `id`, `user_id`, `message`, `created_at`, `read_at` to match the documented `Notification` shape in `docs/api/06-assessments-results.md`.
   - `assessments`: uses the existing `answers JSONB NOT NULL` column to store `{ "id": "AS01", "score": 9, "recommendation": "pass", "comments": "…" }` with `interview_id` as primary key.
   - `application_results`: uses the existing `(application_id, decision, note, published_at)` columns with no changes.
3. **Post-confirmation locks (`07-after-confirm.md`):**
   - `POST /api/schedule/confirm` sets `interview_setups.schedule_status = 'confirmed'`, which immediately activates the `SCHEDULE_CONFIRMED` guards already implemented in Hải's `PUT /api/campaigns/:id` and `PUT /api/interview-setup` (verified in `server/test/r7-schedule-confirm.test.js`).
   - When Trung merges `applications.js`, ensure `PUT /api/applications/:id/note` and `POST /api/applications/:id/decision` check `interview_setups.schedule_status = 'confirmed'` (`409 SCHEDULE_CONFIRMED`), and `GET /api/applications/:id/cv` allows an `interviewer` when `interviews.interviewer_id = req.user.id` and `interview_setups.schedule_status = 'confirmed'`.

---

## 2. Section 4 Data Model Notes (Schedule, Assessments, Results, Notifications)

| Table | Main fields and links (Huy's area) |
|---|---|
| `interview_setups` | `campaign_id` (PK → `campaigns`), `interview_date`, `window_start`, `window_end`, `slot_duration_minutes`, `schedule_status` (`none` \| `draft` \| `confirmed`), `saved_at`, `confirmed_at` |
| `interviews` | `id` (`I01`…, PK), `application_id` (UNIQUE → `applications`), `campaign_id`, `slot_id` (FK `(campaign_id, slot_id)` → `interview_slots`), `room_id` (→ `rooms`), `interviewer_id` (→ `users`), `state` (`proposed` \| `unassigned` \| `conflict` \| `confirmed`), `reason` |
| `assessments` | `interview_id` (PK → `interviews`), `interviewer_id` (→ `users`), `answers` (`JSONB`: `{id, score, recommendation, comments}`), `submitted_at` |
| `application_results` | `application_id` (PK → `applications`), `decision` (`pass` \| `fail`), `note`, `published_at` (`NULL` until published) |
| `notifications` | `id` (identity PK, formatted `N01`…), `user_id` (→ `users`), `type` (`schedule_confirmed` \| `result_published`), `application_id` (→ `applications`), `title`, `message`, `created_at`, `read_at` |

---

## 3. Section 5 Table Rows (Exact Test Titles from `server/test/`)

Every backticked test title below matches `server/test/r5-*.test.js` through `s4-schedule-assessments.test.js` verbatim:

| Id | What | Where enforced (files under server/src) | Test names (file in server/test) | Appendix A |
|---|---|---|---|---|
| R5 | Schedule generation includes only `shortlisted` applications, matches interviewer position qualification, availability, free setup rooms and `slotDuration` (15/20/30), and marks unschedulable rows `unassigned` with a reason instead of rejecting them | `services/schedule-rules.js`, `routes/schedule.js`, `data/schedule.js` | `R5 returns an empty none schedule before generation`, `R5 schedules only shortlisted applications with qualified available interviewers and free rooms and keeps unschedulable ones unassigned without rejecting them`, `R5 marks shortlisted applications unassigned when interviewer availability or room capacity cannot fit any slot`, `R5 validates interviewDate, time window, slotDuration and unexpected fields before writing`, `R5 refuses schedule generation while applications are still open or when setup is missing` (`r5-schedule-generate.test.js`) | [R5](#a-r5) |
| R6 | Every schedule generation, manual edit and conflict resolution recomputes `[start, end)` time overlaps across applicant, interviewer and room, marking both affected rows `conflict` (adjacent slots do not conflict) | `services/schedule-rules.js`, `routes/schedule.js`, `data/schedule.js` | `R6 detects applicant overlap on both affected rows and clears both when resolved to a non-overlapping slot`, `R6 marks both affected rows as conflict on interviewer overlap and room overlap during schedule edits`, `R6 refuses resolve on non-conflict rows and validates slotId, roomId, interviewerId and unknown interviews`, `R6 saves draft schedule timestamp and exports UTF-8 CSV rows` (`r6-schedule-conflicts.test.js`) | [R6](#a-r6) |
| R7 | Confirmation requires closed applications, a draft schedule, zero unreviewed (`submitted`) applications and zero `unassigned` or `conflict` rows; once confirmed, schedule, setup, campaign and screening become read-only (`409 SCHEDULE_CONFIRMED`) | `routes/schedule.js`, `data/schedule.js`, `routes/campaigns.js`, `routes/interview-setup.js` | `R7 refuses schedule confirmation when applications are open, when no draft exists, or when unreviewed, unassigned or conflict rows remain`, `R7 confirms schedule once all prerequisites hold, creates applicant notifications, and locks schedule, setup and campaign against further edits` (`r7-schedule-confirm.test.js`) | [R7](#a-r7) |
| R8 | Only the assigned interviewer can submit a single assessment after confirmation; Executive records `pass`/`fail` only on shortlisted applications after confirmation; applicants see results and `result_published` notifications only after publish | `routes/assessments.js`, `services/schedule-rules.js`, `data/schedule.js` | `R8 refuses assessments and final results before the schedule is confirmed`, `R8 allows only the assigned interviewer to submit a single validated assessment after confirmation`, `R8 lets Executive record pass/fail on shortlisted applications and hides outcomes from applicants until published` (`r8-assessments-results.test.js`) | [R8](#a-r8) |
| S4 (schedule & interviewer part) | `401` on missing/bad/expired JWT; role guards and per-user ownership on `/api/schedule*`, `/api/interviews*`, `/api/applications/:id/result*` and `/api/notifications`; internal `note` never included in interviewer or applicant responses | `middleware/auth.js`, `routes/schedule.js`, `routes/assessments.js`, `data/schedule.js` | `S4 rejects missing, wrong-secret and expired tokens with 401 across schedule, interview, assessment, result and notification endpoints`, `S4 enforces role boundaries on executive schedule/result routes, personal interviews and applicant notifications`, `S4 isolates interviewer and applicant ownership and never exposes internal application notes` (`s4-schedule-assessments.test.js`) | [S4](#a-s4) |

---

## 4. Appendix A Subsections (Ready to Paste)

### R5 {#a-r5}

- **Where:** `server/src/services/schedule-rules.js` (`validateScheduleParams`, `generateDraftAssignments`), `server/src/routes/schedule.js` (`POST /api/schedule/generate`).
- **Test:** `server/test/r5-schedule-generate.test.js`.
- **State needed:** Fresh seed (`A01`–`A12`), then shortlist `A01` and `A02` and close `c-2026`.
- **Requests:**

```http
POST /api/applications/A01/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "shortlisted"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A01", "status": "shortlisted"}}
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

{"application": {"id": "A02", "status": "shortlisted"}}
```

```http
POST /api/campaigns/c-2026/close
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign": {"id": "c-2026", "status": "closed"}}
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

{"schedule": {"campaignId": "c-2026", "status": "draft", "stats": {"total": 6, "proposed": 2, "conflict": 2, "unassigned": 2, "confirmed": 0}}}
```

- **What it shows:** Invalid window/slot duration is rejected with `400 VALIDATION`; valid generation schedules only the 6 `shortlisted` applications, matching position-qualified available interviewers and distinct rooms, while keeping `A07` and `A09` `unassigned` (not `rejected`) because Event Operations and Design & Media have no qualified interviewer.

### R6 {#a-r6}

- **Where:** `server/src/services/schedule-rules.js` (`recomputeConflicts`), `server/src/routes/schedule.js` (`PUT /api/interviews/:id`, `POST /api/interviews/:id/resolve`).
- **Test:** `server/test/r6-schedule-conflicts.test.js`.
- **State needed:** Fresh seed, shortlist `A01` and `A02`, close `c-2026`, generate the draft schedule (so `I01` and `I02` overlap at `09:00–09:20` for Student A).
- **Requests:**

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

{"interview": {"id": "I05", "applicationId": "A07", "state": "conflict", "conflict": {"type": "interviewer_overlap", "withInterviewIds": ["I01"]}}}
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

{"interview": {"id": "I02", "applicationId": "A02", "state": "proposed", "conflict": null}}
```

- **What it shows:** Editing `I05` onto `u-int-content`'s `09:00–09:20` slot marks both `I05` and `I01` as `conflict` (`interviewer_overlap`); resolving `I02` to `s-0940` clears Student A's double-booking, while adjacent `09:00–09:20` and `09:20–09:40` slots stay `proposed`.

### R7 {#a-r7}

- **Where:** `server/src/routes/schedule.js` (`POST /api/schedule/confirm` and `SCHEDULE_CONFIRMED` guards across schedule, setup and campaign routes).
- **Test:** `server/test/r7-schedule-confirm.test.js`.
- **State needed:** Fresh seed, shortlist `A01` and `A02`, close `c-2026`, generate the draft schedule.
- **Requests:**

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

{"error": {"code": "SCHEDULE_INCOMPLETE", "details": {"unassigned": ["A07", "A09"], "conflict": ["A01", "A02"], "unreviewed": ["A06", "A08", "A12"]}}}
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

{"schedule": {"campaignId": "c-2026", "status": "confirmed", "stats": {"total": 6, "proposed": 0, "conflict": 0, "unassigned": 0, "confirmed": 6}}}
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

- **What it shows:** Confirming while conflicts, unassigned interviews or unreviewed applications remain is refused with `409 SCHEDULE_INCOMPLETE` listing all blocking application IDs; once resolved and confirmed, subsequent edits are refused with `409 SCHEDULE_CONFIRMED`.

### R8 {#a-r8}

- **Where:** `server/src/routes/assessments.js` (`POST /api/interviews/:id/assessment`, `PUT /api/applications/:id/result`, `POST /api/applications/:id/result/publish`, `GET /api/notifications`).
- **Test:** `server/test/r8-assessments-results.test.js`.
- **State needed:** Confirmed schedule (same setup steps as R7).
- **Requests (after confirming schedule as in R7):**

```http
POST /api/interviews/I01/assessment
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{"score": 9, "recommendation": "pass", "comments": "Clear storytelling examples and well-structured writing samples."}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"assessment": {"id": "AS01", "interviewId": "I01", "applicationId": "A01", "score": 9, "recommendation": "pass"}}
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

{"application": {"id": "A01", "status": "shortlisted", "result": {"decision": "pass", "publishedAt": null}}}
```

```http
POST /api/applications/A01/result/publish
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A01", "status": "shortlisted", "result": {"decision": "pass"}}}
```

```http
GET /api/notifications
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items": [{"id": "N07", "type": "result_published", "applicationId": "A01"}, {"id": "N02", "type": "schedule_confirmed", "applicationId": "A02"}, {"id": "N01", "type": "schedule_confirmed", "applicationId": "A01"}]}
```

- **What it shows:** Assigned interviewer submits one assessment (`201`) and cannot overwrite it (`409 ASSESSMENT_EXISTS`); Executive records `pass` (`publishedAt: null`) and publishes it so `studentA` receives `N07` (`result_published`).

### S4 — Interviewer & Schedule Ownership Addition {#a-s4}

Append these requests to `#a-s4` after confirming the schedule (as in R7) and submitting `AS01` on `I01`:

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
