# After Schedule Confirmation (BR-14 & Interviewer CV)

Owner: Nguyễn Cát Huy. Base path, the auth header and the error shape are in [README.md](README.md).

Every mutation to the campaign, interview setup, application screening or schedule must answer `409 SCHEDULE_CONFIRMED`, and an interviewer can read the CV only for interviews assigned to them.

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

## Campaign is read-only

```http
PUT /api/campaigns/c-2026
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"name": "SAB Recruitment 2026", "club": "Student Activities Board (SAB)", "description": "Updated description.", "instructions": "Updated instructions.", "opensAt": "2026-11-16T00:00:00+07:00", "closesAt": "2026-12-14T23:59:00+07:00", "departments": [{"id": "d-media", "name": "Media & Communications", "positions": [{"id": "p-content", "title": "Content", "quota": 3, "description": "Copywriting.", "requirements": "Writing."}]}]}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "SCHEDULE_CONFIRMED", "message": "The schedule is confirmed: the campaign is read-only.", "fields": {}, "details": {}}}
```

## Interview setup is read-only

```http
PUT /api/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-12-16", "windowStart": "09:00", "windowEnd": "11:00", "slotDuration": 20, "roomIds": ["room-a", "room-b", "room-c"], "interviewers": [{"userId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "09:00", "end": "11:00"}]}]}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "SCHEDULE_CONFIRMED", "message": "The schedule is confirmed: the interview setup is read-only.", "fields": {}, "details": {}}}
```

## Application note and screening decision are read-only

```http
PUT /api/applications/A01/note
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"note": "Late edit after confirm."}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "SCHEDULE_CONFIRMED", "message": "The schedule is confirmed: applications are read-only.", "fields": {}, "details": {}}}
```

```http
POST /api/applications/A01/decision
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"status": "rejected"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "SCHEDULE_CONFIRMED", "message": "The schedule is confirmed: applications are read-only.", "fields": {}, "details": {}}}
```

## Schedule cannot be regenerated, edited or confirmed again

```http
POST /api/schedule/generate
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-12-16", "windowStart": "09:00", "windowEnd": "11:00", "slotDuration": 20}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "SCHEDULE_CONFIRMED", "message": "The schedule is confirmed and read-only.", "fields": {}, "details": {}}}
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
POST /api/schedule/confirm
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "SCHEDULE_CONFIRMED", "message": "The schedule is already confirmed.", "fields": {}, "details": {}}}
```

## Assigned interviewer can view the applicant's CV

`int-content` is assigned to `I01` (`A01`) and can open `A01`'s CV; `int-comms` is not assigned to `A01` and receives `403 Forbidden`:

```http
GET /api/applications/A01/cv
Authorization: Bearer {{token:int-content}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/pdf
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

## Changes

Once front-end code calls an endpoint in this file, every change to it gets a line here.

| Date | Change | Why |
|---|---|---|
| 2026-12-07 | Added a complete API setup for the confirmed schedule used by these examples. | Run this file on a fresh seed independently of other contract files. |
