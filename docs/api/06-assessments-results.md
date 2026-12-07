# Assessments, Results and Notifications (C10, C11)

Owner: Nguyễn Cát Huy. Base path, the auth header and the error shape are in [README.md](README.md).

Step C10 lets an interviewer view only their assigned interviews (`GET /api/interviews` in `05-schedule.md`), open the applicant's CV (`GET /api/applications/:id/cv` in `04-applications.md`), and submit one structured assessment per interview. Step C11 lets the Executive read assessments, record a `pass` or `fail` result for each shortlisted application, and publish results so applicants see them on `/api/me/applications` and in `/api/notifications`.

## Prepare from a fresh seed

The Executive shortlists A01 and A02, closes the campaign, resolves and assigns the draft interviews, records the remaining screening decisions, and confirms the schedule. The seeded applications are sufficient for this setup.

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

```http
POST /api/campaigns/c-2026/close
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign": {"id": "c-2026", "status": "closed", …}}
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

{"schedule":{"campaignId":"c-2026","status":"draft","interviewDate":"2026-12-16","windowStart":"09:00","windowEnd":"11:00","slotDuration":20,"savedAt":null,"confirmedAt":null,"stats":{"total":6,"proposed":2,"conflict":2,"unassigned":2,"confirmed":0},"items":[{"id":"I01","applicationId":"A01","applicant":{"id":"…","name":"…","studentId":"…"},"position":{"id":"…","title":"…","department":"…"},"state":"conflict","slotId":"…","start":"…","end":"…","room":{"id":"…","name":"…"},"interviewer":{"id":"…","name":"…"},"reason":null,"conflict":{"type":"applicant_overlap","withInterviewIds":["…"],"message":"…"}},{"id":"I02","applicationId":"A02","applicant":{"id":"…","name":"…","studentId":"…"},"position":{"id":"…","title":"…","department":"…"},"state":"conflict","slotId":"…","start":"…","end":"…","room":{"id":"…","name":"…"},"interviewer":{"id":"…","name":"…"},"reason":null,"conflict":{"type":"applicant_overlap","withInterviewIds":["…"],"message":"…"}},{"id":"I03","applicationId":"A03","applicant":{"id":"…","name":"…","studentId":"…"},"position":{"id":"…","title":"…","department":"…"},"state":"proposed","slotId":"…","start":"…","end":"…","room":{"id":"…","name":"…"},"interviewer":{"id":"…","name":"…"},"reason":null,"conflict":null},{"id":"I04","applicationId":"A05","applicant":{"id":"…","name":"…","studentId":"…"},"position":{"id":"…","title":"…","department":"…"},"state":"proposed","slotId":"…","start":"…","end":"…","room":{"id":"…","name":"…"},"interviewer":{"id":"…","name":"…"},"reason":null,"conflict":null},{"id":"I05","applicationId":"A07","applicant":{"id":"…","name":"…","studentId":"…"},"position":{"id":"…","title":"…","department":"…"},"state":"unassigned","slotId":null,"start":null,"end":null,"room":null,"interviewer":null,"reason":"…","conflict":null},{"id":"I06","applicationId":"A09","applicant":{"id":"…","name":"…","studentId":"…"},"position":{"id":"…","title":"…","department":"…"},"state":"unassigned","slotId":null,"start":null,"end":null,"room":null,"interviewer":null,"reason":"…","conflict":null}]}}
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

{"interview": {"id": "I02", "applicationId": "A02", "applicant": {"id": "u-studenta", "name": "Student A", "studentId": "24120001"}, "position": {"id": "p-comms", "title": "Communications", "department": "Media & Communications"}, "state": "proposed", "slotId": "s-0940", "start": "2026-12-16T09:40:00+07:00", "end": "2026-12-16T10:00:00+07:00", "room": {"id": "room-b", "name": "Room B (Conference Room)"}, "interviewer": {"id": "u-int-comms", "name": "Lê Hải Yến"}, "reason": null, "conflict": null}}
```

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
POST /api/schedule/confirm
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"schedule": {"campaignId": "c-2026", "status": "confirmed", "interviewDate": "2026-12-16", "windowStart": "09:00", "windowEnd": "11:00", "slotDuration": 20, "savedAt": "…", "confirmedAt": "…", "stats": {"total": 6, "proposed": 0, "conflict": 0, "unassigned": 0, "confirmed": 6}, "items": […]}}
```

## Objects

**Assessment:**

| Field | Type | Meaning |
|---|---|---|
| `id` | string | assessment id (`AS01`, …) |
| `interviewId` | string | interview id (`I01`, …) |
| `applicationId` | string | application id (`A01`, …) |
| `interviewer` | object | `{id, name}` |
| `score` | integer | whole number `1`–`10` |
| `recommendation` | string | `pass` or `fail` |
| `comments` | string | 1–1000 characters |
| `submittedAt` | string | ISO 8601 date-time with `+07:00` |

**Notification:**

| Field | Type | Meaning |
|---|---|---|
| `id` | string | notification id (`N01`, …) |
| `type` | string | `schedule_confirmed` or `result_published` |
| `applicationId` | string | related application id (`A01`, …) |
| `title` | string | short heading |
| `message` | string | readable summary for the applicant |
| `createdAt` | string | ISO 8601 date-time with `+07:00` |

With `MOCK_MODE=empty`, `GET /api/notifications` answers `{"items": []}`.

## Endpoints

| Method | Path | Roles | Success |
|---|---|---|---|
| `POST` | `/api/interviews/:id/assessment` | interviewer (assigned) | 201 `{"assessment": Assessment}` |
| `GET` | `/api/interviews/:id/assessment` | executive, interviewer (assigned) | 200 `{"assessment": Assessment}` |
| `PUT` | `/api/applications/:id/result` | executive | 200 `{"application": ExecView}` |
| `POST` | `/api/applications/:id/result/publish` | executive | 200 `{"application": ExecView}` |
| `GET` | `/api/notifications` | applicant | 200 `{"items": [Notification]}` |

Common errors for all endpoints here: `401` `UNAUTHENTICATED`, `403` `FORBIDDEN`, `500` `SERVER_ERROR`.

---

## POST /api/interviews/:id/assessment

**Who:** interviewer assigned to interview `:id`. One assessment per interview; cannot be overwritten once submitted.

**Body:**

| Field | Type | Required | Limits |
|---|---|---|---|
| `score` | integer | yes | whole number from `1` to `10` |
| `recommendation` | string | yes | `pass` or `fail` |
| `comments` | string | yes | 1–1000 characters |

**Success `201`:** `{"assessment": Assessment}`.

**Errors:**

| Status | `error.code` | When |
|---|---|---|
| `400` | `VALIDATION` | `score`, `recommendation` or `comments` fails its limits |
| `403` | `FORBIDDEN` | caller is not an interviewer, or is not assigned to this interview |
| `404` | `NOT_FOUND` | interview `:id` does not exist |
| `409` | `SCHEDULE_NOT_CONFIRMED` | the schedule is not confirmed yet |
| `409` | `ASSESSMENT_EXISTS` | this interview already has an assessment |

`int-content` (Trần Quốc Bảo) submits an assessment for `I01` (`A01` — Student A, Content):

```http
POST /api/interviews/I01/assessment
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{"score": 9, "recommendation": "pass", "comments": "Clear storytelling examples and well-structured writing samples."}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"assessment": {"id": "AS01", "interviewId": "I01", "applicationId": "A01", "interviewer": {"id": "u-int-content", "name": "Trần Quốc Bảo"}, "score": 9, "recommendation": "pass", "comments": "Clear storytelling examples and well-structured writing samples.", "submittedAt": "…"}}
```

Submitting a second assessment for `I01` is refused:

```http
POST /api/interviews/I01/assessment
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{"score": 8, "recommendation": "pass", "comments": "Second try."}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "ASSESSMENT_EXISTS", "message": "An assessment has already been submitted for this interview.", "fields": {}, "details": {}}}
```

An interviewer who is not assigned to `I01` receives `403 Forbidden`:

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

Invalid `score` and blank `comments`:

```http
POST /api/interviews/I03/assessment
Authorization: Bearer {{token:int-content}}
Content-Type: application/json

{"score": 11, "recommendation": "pass", "comments": ""}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Some fields are invalid.", "fields": {"score": "Score must be a whole number from 1 to 10.", "comments": "Comments are required (1-1000 characters)."}, "details": {}}}
```

`int-comms` (Lê Hải Yến) submits an assessment for `I02` (`A02` — Student A, Communications):

```http
POST /api/interviews/I02/assessment
Authorization: Bearer {{token:int-comms}}
Content-Type: application/json

{"score": 5, "recommendation": "fail", "comments": "Needs more experience handling urgent communication updates."}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"assessment": {"id": "AS02", "interviewId": "I02", "applicationId": "A02", "interviewer": {"id": "u-int-comms", "name": "Lê Hải Yến"}, "score": 5, "recommendation": "fail", "comments": "Needs more experience handling urgent communication updates.", "submittedAt": "…"}}
```

---

## GET /api/interviews/:id/assessment

**Who:** executive, or the interviewer assigned to `:id`.

**Success `200`:** `{"assessment": Assessment}`.

**Errors:** `403` `FORBIDDEN` (applicant, or unassigned interviewer), `404` `NOT_FOUND` (unknown interview or no assessment submitted yet).

Executive reads the assessment for `I01`:

```http
GET /api/interviews/I01/assessment
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"assessment": {"id": "AS01", "interviewId": "I01", "applicationId": "A01", "interviewer": {"id": "u-int-content", "name": "Trần Quốc Bảo"}, "score": 9, "recommendation": "pass", "comments": "Clear storytelling examples and well-structured writing samples.", "submittedAt": "…"}}
```

Assigned interviewer reads their own assessment for `I01`:

```http
GET /api/interviews/I01/assessment
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"assessment": {"id": "AS01", "interviewId": "I01", "applicationId": "A01", …}}
```

Unassigned interviewer is refused:

```http
GET /api/interviews/I01/assessment
Authorization: Bearer {{token:int-comms}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "You are not assigned to this interview.", "fields": {}, "details": {}}}
```

An applicant cannot read interviewer assessments:

```http
GET /api/interviews/I01/assessment
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Applicants cannot view interview assessments.", "fields": {}, "details": {}}}
```

An interview that has not been assessed yet returns `404 Not Found`:

```http
GET /api/interviews/I03/assessment
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Assessment not found.", "fields": {}, "details": {}}}
```

---

## PUT /api/applications/:id/result

**Who:** executive. Records (or updates before publishing) the final `pass` or `fail` decision on a shortlisted application. The result stays hidden from the applicant (`result: null` in `ApplicantView`) until `POST /api/applications/:id/result/publish` is called.

**Body:**

| Field | Type | Required | Limits |
|---|---|---|---|
| `decision` | string | yes | `pass` or `fail` |

**Success `200`:** `{"application": ExecView}` with `result: {"decision": "pass" | "fail", "publishedAt": null}`.

**Errors:** `400` `VALIDATION`, `403` `FORBIDDEN`, `404` `NOT_FOUND`, `409` `SCHEDULE_NOT_CONFIRMED`, `409` `APPLICATION_NOT_SHORTLISTED` (e.g. a rejected application), `409` `RESULT_ALREADY_PUBLISHED`.

Record `pass` for `A01` and `fail` for `A02`:

```http
PUT /api/applications/A01/result
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"decision": "pass"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A01", "status": "shortlisted", "result": {"decision": "pass", "publishedAt": null}, …}}
```

```http
PUT /api/applications/A02/result
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"decision": "fail"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A02", "status": "shortlisted", "result": {"decision": "fail", "publishedAt": null}, …}}
```

Before publishing, Student A still sees `result: null` on `A01`:

```http
GET /api/me/applications/A01
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A01", "status": "shortlisted", "result": null, …}}
```

Invalid `decision`:

```http
PUT /api/applications/A01/result
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"decision": "maybe"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Some fields are invalid.", "fields": {"decision": "decision must be pass or fail."}, "details": {}}}
```

Recording a result on a rejected application (`A04`) is refused:

```http
PUT /api/applications/A04/result
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"decision": "pass"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "APPLICATION_NOT_SHORTLISTED", "message": "Only shortlisted applications can receive a final result.", "fields": {}, "details": {}}}
```

---

## POST /api/applications/:id/result/publish

**Who:** executive. Publishes the recorded result (`publishedAt` set to current timestamp), making it visible on `/api/me/applications` and creating an in-app notification for the applicant.

**Success `200`:** `{"application": ExecView}` with `result.publishedAt` set.

**Errors:** `403` `FORBIDDEN`, `404` `NOT_FOUND`, `409` `RESULT_NOT_SET` (no result saved yet), `409` `RESULT_ALREADY_PUBLISHED`.

Publish `A01`:

```http
POST /api/applications/A01/result/publish
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A01", "status": "shortlisted", "result": {"decision": "pass", "publishedAt": "…"}, …}}
```

Publishing `A01` a second time is refused:

```http
POST /api/applications/A01/result/publish
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "RESULT_ALREADY_PUBLISHED", "message": "This result has already been published.", "fields": {}, "details": {}}}
```

Publishing `A03` before a decision is saved is refused:

```http
POST /api/applications/A03/result/publish
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "RESULT_NOT_SET", "message": "Record a pass or fail result before publishing.", "fields": {}, "details": {}}}
```

Now Student A sees `result` on `A01` (while `A02` stays `null` because `A02` was not published):

```http
GET /api/me/applications/A01
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A01", "status": "shortlisted", "result": {"decision": "pass", "publishedAt": "…"}, …}}
```

---

## GET /api/notifications

**Who:** applicant. Returns in-app notifications for the signed-in applicant, newest first.

**Success `200`:** `{"items": [Notification]}`.

**Errors:** `401` `UNAUTHENTICATED`, `403` `FORBIDDEN` for `executive` or `interviewer`.

Student A sees the `result_published` notification for `A01` and the `schedule_confirmed` notifications for `A02` and `A01`:

```http
GET /api/notifications
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items": [{"id": "N07", "type": "result_published", "applicationId": "A01", "title": "Result published for Content", "message": "…", "createdAt": "…"}, {"id": "N02", "type": "schedule_confirmed", "applicationId": "A02", "title": "Interview scheduled for Communications", "message": "…", "createdAt": "…"}, {"id": "N01", "type": "schedule_confirmed", "applicationId": "A01", "title": "Interview scheduled for Content", "message": "…", "createdAt": "…"}]}
```

Executive cannot call the applicant notifications endpoint:

```http
GET /api/notifications
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Only applicants have in-app notifications.", "fields": {}, "details": {}}}
```

## Changes

Once front-end code calls an endpoint in this file, every change to it gets a line here.

| Date | Change | Why |
|---|---|---|
| 2026-12-07 | Added a complete API setup for the confirmed schedule used by these examples. | Run this file on a fresh seed independently of other contract files. |
