# Applications (C5, C6, C7)

Owner: Châu Vũ Trung. Base path, the auth header and the error shape are in [README.md](README.md).

An application is one applicant applying for one position of the campaign. A student who applies for two positions has two applications (A01 and A02 in the examples), and a decision on one never changes the other.

Each role gets its own **view** of an application:

| View | Returned by | Fields |
|---|---|---|
| `ApplicantView` | `/api/me/applications…`, `POST /api/applications` | `id`, `position {id, title, department}`, `status`, `submittedAt`, `interview`, `result` |
| `ListItem` | `GET /api/applications` | `id`, `applicant {id, name, studentId}`, `position {id, title}`, `status`, `submittedAt`, `result` |
| `ExecView` | `GET /api/applications/:id`, note, decision | `id`, `campaignId`, `applicant {id, name, studentId, email, phone, faculty, studyYear}`, `position {id, title, department}`, `status`, `submittedAt`, `statement`, `availability [slotId]`, `cv {fileName, size}`, `note`, `interview`, `result` |

The internal `note` never appears in an `ApplicantView`.

Field values:

| Field | Values |
|---|---|
| `status` | CV screening only: `submitted`, `shortlisted` or `rejected` |
| `submittedAt` | ISO 8601 with offset, e.g. `2026-11-20T09:15:00+07:00` |
| `interview` | `null` until the schedule is confirmed (see `05-schedule.md`), then `{"id", "start", "end", "room": {"id", "name"}, "interviewer": {"id", "name"}}` |
| `result` | `null`, or `{"decision": "pass" \| "fail", "publishedAt": null \| ISO date}` (see `06-assessments-results.md`). In an `ApplicantView` it stays `null` until published |

Every list and every count in these answers is computed from the applications the answer is built from. With `MOCK_MODE=empty`, lists are `[]`, `total` is `0` and every `stats` value is `0`.

## Endpoints

| Method | Path | Roles | Success |
|---|---|---|---|
| POST | `/api/applications` | applicant | 201 `{"application": ApplicantView}` |
| GET | `/api/me/applications` | applicant | 200 `{"items": [ApplicantView]}` |
| GET | `/api/me/applications/:id` | applicant (owner) | 200 `{"application": ApplicantView}` |
| GET | `/api/applications` | executive | 200 list with `stats` |
| GET | `/api/applications/export` | executive | 200 `text/csv` |
| GET | `/api/applications/:id` | executive | 200 `{"application": ExecView}` |
| GET | `/api/applications/:id/cv` | executive; applicant who owns it; interviewer assigned to it | 200 `application/pdf` |
| PUT | `/api/applications/:id/note` | executive | 200 `{"application": ExecView}` |
| POST | `/api/applications/:id/decision` | executive | 200 `{"application": ExecView}` |

Errors that any endpoint here can answer:

| Status | `error.code` | When |
|---|---|---|
| 401 | `UNAUTHENTICATED` | no `Authorization` header, or an unknown token |
| 403 | `FORBIDDEN` | the caller's role is not in the Roles column, or the caller has no access to that application |
| 500 | `SERVER_ERROR` | `MOCK_MODE=error` |

---

## GET /api/applications — review list (C7)

**Roles:** executive.

| Query | Type | Default | Limits |
|---|---|---|---|
| `q` | string | none | at most 100 characters; matches the applicant name, student id or application id, ignoring case |
| `position` | string | all | a position id |
| `status` | string | all | `submitted`, `shortlisted` or `rejected` |
| `sort` | string | `submittedAt` | `submittedAt`, `name`, `position` or `status` |
| `order` | string | `desc` | `asc` or `desc` |
| `page` | integer | 1 | at least 1 |
| `pageSize` | integer | 10 | 1–50 |

**Success:** `200 OK`.

| Field | Meaning |
|---|---|
| `items` | the `ListItem`s of the requested page, after filtering and sorting |
| `page`, `pageSize` | as requested |
| `total` | number of applications matching the filters, across all pages |
| `stats` | campaign-wide counts, not affected by the filters: `applications` (all applications), `applicants` (distinct applicants), `submitted`, `shortlisted`, `rejected` |

A `page` past the last page answers `200` with `items: []`.

| Status | `error.code` | When |
|---|---|---|
| 400 | `VALIDATION` | a query parameter breaks its limits; `fields` names it |
| 401 / 403 | | as above |

Example: the whole list as the Executive (the freshly started mock has 12 applications).

```http
GET /api/applications
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items": [{"id": "A12", "applicant": {"id": "u-studentb", "name": "Student B", "studentId": "24120012"}, "position": {"id": "p-content", "title": "Content"}, "status": "submitted", "submittedAt": "…", "result": null}, …], "page": 1, "pageSize": 10, "total": 12, "stats": {"applications": 12, "applicants": 11, "submitted": 5, "shortlisted": 4, "rejected": 3}}
```

Example: search, filter, sort and page together.

```http
GET /api/applications?q=student&status=submitted&sort=name&order=asc&page=1&pageSize=10
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items": [{"id": "A01", "applicant": {"id": "u-studenta", "name": "Student A", "studentId": "24120001"}, "position": {"id": "p-content", "title": "Content"}, "status": "submitted", "submittedAt": "…", "result": null}, …], "page": 1, "pageSize": 10, "total": 3, "stats": {"applications": 12, "applicants": 11, "submitted": 5, "shortlisted": 4, "rejected": 3}}
```

Example: a page size over 50.

```http
GET /api/applications?pageSize=500
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Some fields are invalid.", "fields": {"pageSize": "pageSize must be between 1 and 50."}, "details": {}}}
```

Example: not signed in.

```http
GET /api/applications
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "Sign in first.", "fields": {}, "details": {}}}
```

Example: an applicant cannot see the review list.

```http
GET /api/applications
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "You do not have access to this.", "fields": {}, "details": {}}}
```

---

## GET /api/applications/:id — one application for review (C7)

**Roles:** executive. **Success:** `200 OK`, `{"application": ExecView}`.

| Status | `error.code` | When |
|---|---|---|
| 404 | `NOT_FOUND` | no application with that id |
| 401 / 403 | | as above |

```http
GET /api/applications/A01
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A01", "campaignId": "c-2026", "applicant": {"id": "u-studenta", "name": "Student A", "studentId": "24120001", "email": "studenta@clubflow.test", "phone": "0901234567", "faculty": "Information Technology", "studyYear": 2}, "position": {"id": "p-content", "title": "Content", "department": "Media & Communications"}, "status": "submitted", "submittedAt": "…", "statement": "…", "availability": ["s-0900", …], "cv": {"fileName": "student-a-content-cv.pdf", "size": …}, "note": "Screening: runs the faculty newsletter column; check the applicant can attend on 16 December.", "interview": null, "result": null}}
```

```http
GET /api/applications/A99
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Application not found.", "fields": {}, "details": {}}}
```

---

## GET /api/applications/:id/cv — the CV file

**Roles:**
- executive: any application;
- applicant: their own applications only;
- interviewer: only applications assigned to them in the confirmed schedule.

**Success:** `200 OK`, `Content-Type: application/pdf`, with `Content-Disposition: inline; filename="<ASCII name>"; filename*=UTF-8''<encoded cv.fileName>`
(RFC 6266: `CV-Nguyễn.pdf` is sent as `filename="CV-Nguyen.pdf"; filename*=UTF-8''CV-Nguy%E1%BB%85n.pdf`;
quotes and line breaks in the name are dropped).

| Status | `error.code` | When |
|---|---|---|
| 403 | `FORBIDDEN` | an applicant asking for someone else's CV, or an interviewer not assigned to it |
| 404 | `NOT_FOUND` | no application with that id |
| 401 | `UNAUTHENTICATED` | not signed in |

```http
GET /api/applications/A01/cv
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/pdf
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

---

## GET /api/applications/export — CSV export (C7)

**Roles:** executive. **Query:** the same `q`, `position`, `status`, `sort` and `order` as the list. `page` and `pageSize` are ignored: every matching application is exported.

**Success:** `200 OK`, `Content-Type: text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="applications.csv"`.
- First row: `id,applicant,studentId,position,status,submittedAt`, then one row per application.
- Values containing a comma or a quote are quoted, and inner quotes are doubled.
- In `MOCK_MODE=empty`, only the header row is sent.

| Status | `error.code` | When |
|---|---|---|
| 400 | `VALIDATION` | a query parameter breaks its limits |
| 401 / 403 | | as above |

```http
GET /api/applications/export?status=submitted
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: text/csv; charset=utf-8
```

---

## PUT /api/applications/:id/note — internal note (C7)

**Roles:** executive. **Body:** `application/json`.

| Field | Type | Required | Limits |
|---|---|---|---|
| `note` | string | yes | 0–1000 characters; `""` clears the note |

**Success:** `200 OK`, `{"application": ExecView}` with the new `note`. Only this application changes.

| Status | `error.code` | When |
|---|---|---|
| 400 | `VALIDATION` | `note` missing, not a string, or over 1000 characters |
| 404 | `NOT_FOUND` | no application with that id |
| 409 | `SCHEDULE_CONFIRMED` | the schedule is confirmed: applications are read-only |
| 401 / 403 | | as above |

```http
PUT /api/applications/A01/note
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"note": "Clear writing samples. Ask about availability during exam weeks."}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A01", "status": "submitted", "note": "Clear writing samples. Ask about availability during exam weeks.", …}}
```

```http
PUT /api/applications/A01/note
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"note": "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Some fields are invalid.", "fields": {"note": "The note must be at most 1000 characters."}, "details": {}}}
```

---

## POST /api/applications/:id/decision — Shortlist Candidate / Reject (C7)

**Roles:** executive. **Body:** `application/json`.

| Field | Type | Required | Limits |
|---|---|---|---|
| `status` | string | yes | `shortlisted` or `rejected` |

**Success:** `200 OK`, `{"application": ExecView}` with the new `status`.
- Only this application changes: a second application by the same student keeps its own status.
- A decision can be changed until the schedule is confirmed.

| Status | `error.code` | When |
|---|---|---|
| 400 | `VALIDATION` | `status` missing or not one of the two values |
| 404 | `NOT_FOUND` | no application with that id |
| 409 | `SCHEDULE_CONFIRMED` | the schedule is confirmed |
| 401 / 403 | | as above |

Example: shortlist A01.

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

Example: A02 (the same student, Communications) is unchanged.

```http
GET /api/applications/A02
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A02", "status": "submitted", …}}
```

Example: shortlist A02 too. Both go on to scheduling in `05-schedule.md`.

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

Example: a value that is not a screening decision.

```http
POST /api/applications/A03/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "accepted"}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Some fields are invalid.", "fields": {"status": "status must be shortlisted or rejected."}, "details": {}}}
```

---

## GET /api/me/applications — My applications (C6)

**Roles:** applicant. **Success:** `200 OK`, `{"items": [ApplicantView]}`.
- The list holds only the caller's own applications, oldest first.
- There is no `note`.
- `interview` is filled only after the schedule is confirmed, and `result` only after it is published.

```http
GET /api/me/applications
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items": [{"id": "A01", "position": {"id": "p-content", "title": "Content", "department": "Media & Communications"}, "status": "shortlisted", "submittedAt": "…", "interview": …, "result": …}, …]}
```

## GET /api/me/applications/:id — one of my applications (C6)

**Roles:** applicant (owner). **Success:** `200 OK`, `{"application": ApplicantView}`.

| Status | `error.code` | When |
|---|---|---|
| 404 | `NOT_FOUND` | no such application, **or** it belongs to someone else (answered as 404 so ids of other students' applications are not revealed) |
| 401 / 403 | | as above |

```http
GET /api/me/applications/A02
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"application": {"id": "A02", "position": {"id": "p-comms", "title": "Communications", "department": "Media & Communications"}, "status": "shortlisted", "submittedAt": "…", "interview": …, "result": …}}
```

```http
GET /api/me/applications/A12
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "NOT_FOUND", "message": "Application not found.", "fields": {}, "details": {}}}
```

---

## POST /api/applications — apply for a position (C5)

**Roles:** applicant. **Body:** `multipart/form-data`.

| Field | Type | Required | Limits |
|---|---|---|---|
| `positionId` | string | yes | a position of the campaign (`p-content`, `p-comms`, `p-events`, `p-design`) |
| `fullName` | string | yes | 2–100 characters after trimming |
| `studentId` | string | yes | exactly 8 digits (`^\d{8}$`) |
| `email` | string | yes | an e-mail address, at most 254 characters |
| `phone` | string | yes | 10 digits starting with 0 (`^0\d{9}$`) |
| `faculty` | string | yes | 1–100 characters |
| `studyYear` | integer | yes | 0–6 (0 is the foundation year); an empty value is refused |
| `statement` | string | yes | 1–300 words (words are separated by whitespace) |
| `availability` | string, repeated | yes | at least one slot id from `GET /api/interview-setup/slots`; send the field once per slot |
| `cv` | file | yes | a PDF: the file starts with `%PDF-` (the file name and the declared type are not trusted), at most 5 MB (5242880 bytes); stored under a name the server makes up |

The checks run in this order:

1. The campaign must be open.
2. Every field must pass the limits above.
3. There must be no existing application by this applicant for this position.

**Success:** `201 Created`, `{"application": ApplicantView}` with `status` `submitted`, `interview` `null` and `result` `null`. The new id is `A` + the next number (`A13` on a freshly started mock).

| Status | `error.code` | When | `fields` / `details` |
|---|---|---|---|
| 400 | `VALIDATION` | a field breaks its limits | one message per failing field, e.g. `{"cv": "The CV must be a PDF of at most 5 MB."}` |
| 401 | `UNAUTHENTICATED` | not signed in | |
| 403 | `FORBIDDEN` | signed in as executive or interviewer | |
| 404 | `NOT_FOUND` | `positionId` is not a position of the campaign | |
| 409 | `CAMPAIGN_CLOSED` | the campaign `status` is not `open` | |
| 409 | `DUPLICATE_APPLICATION` | this applicant already applied for this position | `details.applicationId` is the existing application's id |

Example: Student A applies for a third position.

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

Example: the same position again opens the existing application.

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
  -F "statement=Second try for the same position." \
  -F availability=s-0900 \
  -F "cv=@{{file:student-a-cv.pdf:200KB}};type=application/pdf"
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "DUPLICATE_APPLICATION", "message": "You have already applied for this position.", "fields": {}, "details": {"applicationId": "A13"}}}
```

Example: a CV larger than 5 MB.

```sh
curl -i http://localhost:3001/api/applications \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F positionId=p-design \
  -F "fullName=Student A" \
  -F studentId=24120001 \
  -F email=studenta@clubflow.test \
  -F phone=0901234567 \
  -F "faculty=Information Technology" \
  -F studyYear=2 \
  -F "statement=I design posters for my faculty's events." \
  -F availability=s-0900 \
  -F "cv=@{{file:big-cv.pdf:6MB}};type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Some fields are invalid.", "fields": {"cv": "The CV must be a PDF of at most 5 MB."}, "details": {}}}
```

Example: a CV that is not a PDF.

```sh
curl -i http://localhost:3001/api/applications \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F positionId=p-design \
  -F "fullName=Student A" \
  -F studentId=24120001 \
  -F email=studenta@clubflow.test \
  -F phone=0901234567 \
  -F "faculty=Information Technology" \
  -F studyYear=2 \
  -F "statement=I design posters for my faculty's events." \
  -F availability=s-0900 \
  -F "cv=@{{file:portfolio.png:10KB}};type=image/png"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Some fields are invalid.", "fields": {"cv": "The CV must be a PDF of at most 5 MB."}, "details": {}}}
```

Example: a statement of 301 words.

```sh
curl -i http://localhost:3001/api/applications \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F positionId=p-design \
  -F "fullName=Student A" \
  -F studentId=24120001 \
  -F email=studenta@clubflow.test \
  -F phone=0901234567 \
  -F "faculty=Information Technology" \
  -F studyYear=2 \
  -F "statement=I want to join the Design team because I enjoy making posters and short videos for student events and learning from others I want to join the Design team because I enjoy making posters and short videos for student events and learning from others I want to join the Design team because I enjoy making posters and short videos for student events and learning from others I want to join the Design team because I enjoy making posters and short videos for student events and learning from others I want to join the Design team because I enjoy making posters and short videos for student events and learning from others I want to join the Design team because I enjoy making posters and short videos for student events and learning from others I want to join the Design team because I enjoy making posters and short videos for student events and learning from others I want to join the Design team because I enjoy making posters and short videos for student events and learning from others I want to join the Design team because I enjoy making posters and short videos for student events and learning from others I want to join the Design team because I enjoy making posters and short videos for student events and learning from others I want to join the Design team because I enjoy making posters and short videos for student events and learning from others I want to join the Design team because I enjoy making posters and short videos for student events and learning from others I want to join the Design team because I enjoy making posters and short videos for student events and learning from others I want to join the Design team because I enjoy making posters and short videos" \
  -F availability=s-0900 \
  -F "cv=@{{file:student-a-cv.pdf:200KB}};type=application/pdf"
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Some fields are invalid.", "fields": {"statement": "The statement must be at most 300 words."}, "details": {}}}
```

The closed-campaign example (`409 CAMPAIGN_CLOSED`) is at the end of this file, after the campaign is closed.

---

## Closing applications, then applying to a closed campaign (C5)

`POST /api/campaigns/:id/close` is described in `02-campaigns.md`. Its example lives here, at the end of this file, so the examples above run while the campaign is open, and `05-schedule.md` runs after it is closed (team decision P4).

```http
POST /api/campaigns/c-2026/close
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign": {"id": "c-2026", "status": "closed", …}}
```

```sh
curl -i http://localhost:3001/api/applications \
  -H "Authorization: Bearer {{token:studentA}}" \
  -F positionId=p-design \
  -F "fullName=Student A" \
  -F studentId=24120001 \
  -F email=studenta@clubflow.test \
  -F phone=0901234567 \
  -F "faculty=Information Technology" \
  -F studyYear=2 \
  -F "statement=I design posters for my faculty's events." \
  -F availability=s-0900 \
  -F "cv=@{{file:student-a-cv.pdf:200KB}};type=application/pdf"
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CAMPAIGN_CLOSED", "message": "Applications for this campaign are closed.", "fields": {}, "details": {}}}
```

This file starts from the seed (the server is seeded again before each contract file); `05-schedule.md`
starts from the seed too and makes its own state.

## Changes

Once front-end code calls an endpoint in this file, every change to it gets a line here.

| Date | Change | Why |
|---|---|---|
| 2026-11-27 | `studyYear` accepts 0–6 instead of 1–6 | year-0 (foundation year) students may apply; agreed by Trung |
| 2026-11-27 | CV `Content-Disposition` has an ASCII `filename` plus a UTF-8 `filename*` | a Vietnamese file name made the header invalid and crashed the mock |
| 2026-11-30 | The seed puts an internal screening note on `A01` (shown in the `GET /api/applications/A01` example) | PA#4: the seed has a note on A01, which no applicant or interviewer answer may contain (S4) |
| 2026-11-30 | The CV check reads the file's first bytes (`%PDF-`) and its size; the name and the declared type are not trusted. The server stores the file under a name it makes up | PA#4 S5 |
| 2026-11-30 | The file starts from the seed; the closing paragraph no longer describes a state for `05-schedule.md` | PA#4: the server is seeded again before each contract file |
| 2026-12-07 | The Executive applications list includes a `result` field: the saved result `{decision, publishedAt}`, or `null` until recorded | PA#6: the C11 Results screen recovers saved decisions after reload; unpublished results remain hidden from applicants |
