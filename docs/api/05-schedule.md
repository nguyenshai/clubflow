# Interview Schedule (C8, C9)

Owner: Nguyễn Cát Huy. Base path, the auth header and the error shape are in [README.md](README.md).

Step C8 builds a draft schedule for all `shortlisted` applications of the active campaign (`c-2026`), lets the Executive resolve time overlaps (`conflict`), assign slots to `unassigned` applications, save the draft and export it to CSV. Step C9 confirms the schedule (`confirmed`), locking the campaign, interview setup, applications and schedule against further edits (BR-14).

## Prepare from a fresh seed

Shortlist A01 and A02, submit A13 while applications are open, then close the campaign. A13 remains submitted so the refusal examples can exercise incomplete screening.

```http
POST /api/applications/A01/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "shortlisted"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A01", "status": "shortlisted", …}}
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

{"application": {"id": "A02", "status": "shortlisted", …}}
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
  -F "statement=I organised two orientation days for my faculty and want to help run SAB events on the ground." \
  -F availability=s-0900 \
  -F availability=s-1020 \
  -F "cv=@{{file:student-a-cv.pdf:200KB}};type=application/pdf"
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"application": {"id": "A13", "position": {"id": "p-events", "title": "Event Operations", "department": "Logistics & Events"}, "status": "submitted", "submittedAt": "…", "interview": null, "result": null}}
```

```http
POST /api/campaigns/c-2026/close
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign": {"id": "c-2026", "status": "closed", …}}
```

## Objects

**Schedule:**

| Field | Type | Meaning |
|---|---|---|
| `campaignId` | string | active campaign id (`c-2026`) |
| `status` | string | `none`, `draft` or `confirmed` |
| `interviewDate` | string, `YYYY-MM-DD` | interview day |
| `windowStart`, `windowEnd` | string, `HH:mm` | interview window |
| `slotDuration` | integer | `15`, `20` or `30` minutes |
| `savedAt` | string \| null | ISO 8601 timestamp when last saved, or `null` |
| `confirmedAt` | string \| null | ISO 8601 timestamp when confirmed, or `null` |
| `stats` | object | `{total, proposed, conflict, unassigned, confirmed}` — always matches the rows in `items` |
| `items` | list | list of `InterviewRow` objects |

**InterviewRow:**

| Field | Type | Meaning |
|---|---|---|
| `id` | string | interview id (`I01`, `I02`, …) |
| `applicationId` | string | application id (`A01`, …) |
| `applicant` | object | `{id, name, studentId}` |
| `position` | object | `{id, title, department}` |
| `state` | string | `proposed`, `conflict`, `unassigned` or `confirmed` |
| `slotId` | string \| null | slot id (`s-0900`, …) or `null` when `unassigned` |
| `start`, `end` | string \| null | ISO 8601 date-times with `+07:00`, or `null` when `unassigned` |
| `room` | object \| null | `{id, name}` or `null` when `unassigned` |
| `interviewer` | object \| null | `{id, name}` or `null` when `unassigned` |
| `reason` | string \| null | why the row is `unassigned`, otherwise `null` |
| `conflict` | object \| null | `{type, withInterviewIds, message}` when `state` is `conflict`, otherwise `null` |

Conflict rules:
- Two scheduled interviews conflict when their `[start, end)` intervals overlap (`a.start < b.end && b.start < a.end`) and they share the same **applicant**, the same **interviewer**, or the same **room**.
- Adjacent slots (such as `09:00–09:20` and `09:20–09:40`) do **not** conflict.
- Both overlapping rows are marked `conflict`.

Every list and every count is computed from the stored schedule rows, so `MOCK_MODE=empty` answers `items: []` and all `stats` counts `0`.

## Endpoints

| Method | Path | Roles | Success |
|---|---|---|---|
| `GET` | `/api/schedule` | executive | 200 `{"schedule": Schedule}` |
| `POST` | `/api/schedule/generate` | executive | 200 `{"schedule": Schedule}` |
| `PUT` | `/api/interviews/:id` | executive | 200 `{"interview": InterviewRow}` |
| `POST` | `/api/interviews/:id/resolve` | executive | 200 `{"interview": InterviewRow}` |
| `POST` | `/api/schedule/save` | executive | 200 `{"schedule": Schedule}` |
| `GET` | `/api/schedule/export` | executive | 200 `text/csv` |
| `POST` | `/api/schedule/confirm` | executive | 200 `{"schedule": Schedule}` |
| `GET` | `/api/interviews` | interviewer (assigned), applicant (own, confirmed) | 200 `{"items": [InterviewRow]}` |

Common errors for all endpoints here: `401` `UNAUTHENTICATED`, `403` `FORBIDDEN`, `500` `SERVER_ERROR`.

---

## GET /api/schedule

**Who:** executive. Returns the current schedule (`status: "none"` before generation, then `"draft"` or `"confirmed"`).

**Success `200`:** `{"schedule": Schedule}`.

Example on the freshly closed campaign before generating:

```http
GET /api/schedule
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"schedule": {"campaignId": "c-2026", "status": "none", "interviewDate": "2026-12-16", "windowStart": "09:00", "windowEnd": "11:00", "slotDuration": 20, "savedAt": null, "confirmedAt": null, "stats": {"total": 0, "proposed": 0, "conflict": 0, "unassigned": 0, "confirmed": 0}, "items": []}}
```

An applicant may not read the executive schedule:

```http
GET /api/schedule
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Only the Executive can view the schedule.", "fields": {}, "details": {}}}
```

---

## POST /api/schedule/generate

**Who:** executive. Generates (or regenerates) a `draft` schedule for all `shortlisted` applications using the setup parameters or overridden parameters in the body.

**Body** (optional — defaults come from `GET /api/interview-setup`):

| Field | Type | Required | Limits |
|---|---|---|---|
| `interviewDate` | string, `YYYY-MM-DD` | no | valid date after campaign closes |
| `windowStart` | string, `HH:mm` | no | valid time |
| `windowEnd` | string, `HH:mm` | no | valid time after `windowStart` |
| `slotDuration` | integer | no | `15`, `20` or `30` |

**Success `200`:** `{"schedule": Schedule}` with `status: "draft"`.

**Errors:**

| Status | `error.code` | When |
|---|---|---|
| `400` | `VALIDATION` | invalid date, time window or `slotDuration` |
| `404` | `NOT_FOUND` | no active campaign or no interview setup |
| `409` | `CAMPAIGN_NOT_CLOSED` | applications are still `open` |
| `409` | `SCHEDULE_CONFIRMED` | schedule is already `confirmed` |

Invalid parameters:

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

Generating the draft on the closed `c-2026` campaign (6 shortlisted applications: `A01`, `A02`, `A03`, `A05`, `A07`, `A09`) produces 2 `proposed`, 2 `conflict` (`A01` and `A02` both belong to Student A at `09:00–09:20`), and 2 `unassigned` (`A07` and `A09` have no qualified interviewer):

```http
POST /api/schedule/generate
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-12-16", "windowStart": "09:00", "windowEnd": "11:00", "slotDuration": 20}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"schedule":{"campaignId":"c-2026","status":"draft","interviewDate":"2026-12-16","windowStart":"09:00","windowEnd":"11:00","slotDuration":20,"savedAt":null,"confirmedAt":null,"stats":{"total":6,"proposed":2,"conflict":2,"unassigned":2,"confirmed":0},"items":[{"id":"I01","applicationId":"A01","applicant":{"id":"…","name":"…","studentId":"…"},"position":{"id":"…","title":"…","department":"…"},"state":"conflict","slotId":"…","start":"…","end":"…","room":{"id":"…","name":"…"},"interviewer":{"id":"…","name":"…"},"reason":null,"conflict":{"type":"applicant_overlap","withInterviewIds":["…"],"message":"…"}},{"id":"I02","applicationId":"A02","applicant":{"id":"…","name":"…","studentId":"…"},"position":{"id":"…","title":"…","department":"…"},"state":"conflict","slotId":"…","start":"…","end":"…","room":{"id":"…","name":"…"},"interviewer":{"id":"…","name":"…"},"reason":null,"conflict":{"type":"applicant_overlap","withInterviewIds":["…"],"message":"…"}},{"id":"I03","applicationId":"A03","applicant":{"id":"…","name":"…","studentId":"…"},"position":{"id":"…","title":"…","department":"…"},"state":"proposed","slotId":"…","start":"…","end":"…","room":{"id":"…","name":"…"},"interviewer":{"id":"…","name":"…"},"reason":null,"conflict":null},{"id":"I04","applicationId":"A05","applicant":{"id":"…","name":"…","studentId":"…"},"position":{"id":"…","title":"…","department":"…"},"state":"proposed","slotId":"…","start":"…","end":"…","room":{"id":"…","name":"…"},"interviewer":{"id":"…","name":"…"},"reason":null,"conflict":null},{"id":"I05","applicationId":"A07","applicant":{"id":"…","name":"…","studentId":"…"},"position":{"id":"…","title":"…","department":"…"},"state":"unassigned","slotId":null,"start":null,"end":null,"room":null,"interviewer":null,"reason":"…","conflict":null},{"id":"I06","applicationId":"A09","applicant":{"id":"…","name":"…","studentId":"…"},"position":{"id":"…","title":"…","department":"…"},"state":"unassigned","slotId":null,"start":null,"end":null,"room":null,"interviewer":null,"reason":"…","conflict":null}]}}
```

Trying to confirm while `conflict`, `unassigned`, or unreviewed (`submitted`) applications still remain is refused with `409 SCHEDULE_INCOMPLETE`:

```http
POST /api/schedule/confirm
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "SCHEDULE_INCOMPLETE", "message": "…", "fields": {}, "details": {"unassigned": ["A07", "A09"], "conflict": ["A01", "A02"], "unreviewed": ["A06", "A08", "A12", "A13"]}}}
```

---

## POST /api/interviews/:id/resolve

**Who:** executive. Resolves a `conflict` interview row by moving it to a non-overlapping slot, room and interviewer, then recomputes conflicts across the draft.

**Body:**

| Field | Type | Required | Limits |
|---|---|---|---|
| `slotId` | string | yes | valid slot id of the schedule |
| `roomId` | string | yes | valid room id from `GET /api/rooms` |
| `interviewerId` | string | yes | valid interviewer user id from `GET /api/interviewers` |

**Success `200`:** `{"interview": InterviewRow}`.

**Errors:** `400` `VALIDATION`, `404` `NOT_FOUND`, `409` `NOT_A_CONFLICT` (if the row is not in `conflict` state), `409` `SCHEDULE_CONFIRMED`.

Resolving `I02` (`A02` — Student A, Communications) to `s-0940` clears the overlap on both `I01` and `I02`:

```http
POST /api/interviews/I02/resolve
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"slotId": "s-0940", "roomId": "room-b", "interviewerId": "u-int-comms"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"interview": {"id": "I02", "applicationId": "A02", "applicant": {"id": "u-studenta", "name": "Student A", "studentId": "24120001"}, "position": {"id": "p-comms", "title": "Communications", "department": "Media & Communications"}, "state": "proposed", "slotId": "s-0940", "start": "2026-12-16T09:40:00+07:00", "end": "2026-12-16T10:00:00+07:00", "room": {"id": "room-b", "name": "Room B (Conference Room)"}, "interviewer": {"id": "u-int-comms", "name": "Lê Hải Yến"}, "reason": null, "conflict": null}}
```

Calling resolve on a row that is already `proposed`:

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

---

## PUT /api/interviews/:id

**Who:** executive. Edits a scheduled interview (`Edit`) or assigns a slot, room and interviewer to an `unassigned` interview (`+ Assign Slot`), then recomputes conflicts across the draft.

**Body:**

| Field | Type | Required | Limits |
|---|---|---|---|
| `slotId` | string | yes | valid slot id of the schedule |
| `roomId` | string | yes | valid room id from `GET /api/rooms` |
| `interviewerId` | string | yes | valid interviewer user id from `GET /api/interviewers` |

**Success `200`:** `{"interview": InterviewRow}`.

**Errors:** `400` `VALIDATION`, `404` `NOT_FOUND`, `409` `SCHEDULE_CONFIRMED`.

Assigning `I05` (`A07`, Event Operations) and `I06` (`A09`, Design & Media):

```http
PUT /api/interviews/I05
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"slotId": "s-0940", "roomId": "room-c", "interviewerId": "u-int-content"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"interview": {"id": "I05", "applicationId": "A07", "applicant": {"id": "u-a07", "name": "Phan Tuấn Kiệt", "studentId": "24120007"}, "position": {"id": "p-events", "title": "Event Operations", "department": "Logistics & Events"}, "state": "proposed", "slotId": "s-0940", "start": "2026-12-16T09:40:00+07:00", "end": "2026-12-16T10:00:00+07:00", "room": {"id": "room-c", "name": "Room C (Studio)"}, "interviewer": {"id": "u-int-content", "name": "Trần Quốc Bảo"}, "reason": null, "conflict": null}}
```

```http
PUT /api/interviews/I06
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"slotId": "s-1020", "roomId": "room-c", "interviewerId": "u-int-comms"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"interview": {"id": "I06", "applicationId": "A09", "applicant": {"id": "u-a09", "name": "Huỳnh Đức Tài", "studentId": "24120009"}, "position": {"id": "p-design", "title": "Design & Media", "department": "Creative Arts"}, "state": "proposed", "slotId": "s-1020", "start": "2026-12-16T10:20:00+07:00", "end": "2026-12-16T10:40:00+07:00", "room": {"id": "room-c", "name": "Room C (Studio)"}, "interviewer": {"id": "u-int-comms", "name": "Lê Hải Yến"}, "reason": null, "conflict": null}}
```

Invalid slot, room and interviewer:

```http
PUT /api/interviews/I05
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"slotId": "s-9999", "roomId": "room-z", "interviewerId": "u-unknown"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Some fields are invalid.", "fields": {"slotId": "Choose a slot from the schedule.", "roomId": "Choose a room from the list.", "interviewerId": "Choose an interviewer from the list."}, "details": {}}}
```

Unknown interview id:

```http
PUT /api/interviews/I999
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"slotId": "s-0940", "roomId": "room-c", "interviewerId": "u-int-content"}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Interview not found.", "fields": {}, "details": {}}}
```

---

## POST /api/schedule/save

**Who:** executive. Explicitly saves the current draft schedule (`Save Changes`) and updates `savedAt`.

**Success `200`:** `{"schedule": Schedule}`.

**Errors:** `409` `NO_SCHEDULE` (if no draft exists yet), `409` `SCHEDULE_CONFIRMED`.

```http
POST /api/schedule/save
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"schedule": {"campaignId": "c-2026", "status": "draft", "interviewDate": "2026-12-16", "windowStart": "09:00", "windowEnd": "11:00", "slotDuration": 20, "savedAt": "…", "confirmedAt": null, "stats": {"total": 6, "proposed": 6, "conflict": 0, "unassigned": 0, "confirmed": 0}, "items": […]}}
```

---

## GET /api/schedule/export

**Who:** executive. Downloads the current schedule rows as UTF-8 CSV (`text/csv`).

**Success `200`:** `text/csv` with `id,applicationId,applicant,studentId,position,state,start,end,room,interviewer`.

```http
GET /api/schedule/export
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: text/csv; charset=utf-8
```

---

## POST /api/schedule/confirm

**Who:** executive. Confirms the schedule (`Approve & Confirm`).

Requirements:
1. Applications must be `closed` (`409 CAMPAIGN_NOT_CLOSED` otherwise).
2. A draft schedule must exist (`409 NO_SCHEDULE` otherwise).
3. Every application must be screened — none still in `submitted` (`409 SCHEDULE_INCOMPLETE` with `details.unreviewed`).
4. No interview row may be `unassigned` or `conflict` (`409 SCHEDULE_INCOMPLETE` with `details.unassigned` and `details.conflict`).
5. Schedule must not already be confirmed (`409 SCHEDULE_CONFIRMED`).

On confirmation:
- Every row's `state` becomes `confirmed` and `confirmedAt` is set.
- Each matching application's `interview` field is populated (`{"id", "start", "end", "room", "interviewer"}`).
- Each shortlisted applicant receives an in-app `schedule_confirmed` notification.

Before confirming, screen the remaining `submitted` applications (`A06`, `A08`, `A12`, `A13`) so none are left unreviewed:

```http
POST /api/applications/A06/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "rejected"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A06", "status": "rejected", …}}
```

```http
POST /api/applications/A08/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "rejected"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A08", "status": "rejected", …}}
```

```http
POST /api/applications/A12/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "rejected"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A12", "status": "rejected", …}}
```

```http
POST /api/applications/A13/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "rejected"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A13", "status": "rejected", …}}
```

Now confirm the schedule:

```http
POST /api/schedule/confirm
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"schedule": {"campaignId": "c-2026", "status": "confirmed", "interviewDate": "2026-12-16", "windowStart": "09:00", "windowEnd": "11:00", "slotDuration": 20, "savedAt": "…", "confirmedAt": "…", "stats": {"total": 6, "proposed": 0, "conflict": 0, "unassigned": 0, "confirmed": 6}, "items": […]}}
```

---

## GET /api/interviews

**Who:** interviewer (only their assigned interviews once confirmed) and applicant (only their own confirmed interviews). Returns `items: []` before the schedule is confirmed or in `MOCK_MODE=empty`.

**Success `200`:** `{"items": [InterviewRow]}` sorted by `start`.

**Errors:** `401` `UNAUTHENTICATED`, `403` `FORBIDDEN` for `executive`.

Interviewer `int-content` sees only their 3 assigned interviews (`I01`, `I03`, `I05`):

```http
GET /api/interviews
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items": [{"id": "I01", "applicationId": "A01", "applicant": {"id": "u-studenta", "name": "Student A", "studentId": "24120001"}, "position": {"id": "p-content", "title": "Content", "department": "Media & Communications"}, "state": "confirmed", "slotId": "s-0900", "start": "2026-12-16T09:00:00+07:00", "end": "2026-12-16T09:20:00+07:00", "room": {"id": "room-a", "name": "Room A (Media Lab)"}, "interviewer": {"id": "u-int-content", "name": "Trần Quốc Bảo"}, "reason": null, "conflict": null}, {"id": "I03", …}, {"id": "I05", …}]}
```

Applicant `studentA` sees only their own confirmed interviews (`I01`, `I02`):

```http
GET /api/interviews
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items": [{"id": "I01", "applicationId": "A01", …}, {"id": "I02", "applicationId": "A02", …}]}
```

Executive cannot call the personal interviews endpoint:

```http
GET /api/interviews
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Only interviewers and applicants can read their interviews.", "fields": {}, "details": {}}}
```


## Changes

Once front-end code calls an endpoint in this file, every change to it gets a line here.

| Date | Change | Why |
|---|---|---|
| 2026-11-30 | The generation response example now includes all row states and the matching `conflict`, `room`, and `interviewer` shapes. | Keep the sample aligned with the mock contract. |
| 2026-12-07 | Added requests that prepare the closed campaign and its applications through the API. | Run this file on a fresh seed independently of other contract files. |
