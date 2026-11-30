# After Schedule Confirmation (BR-14 & Interviewer CV)

Owner: Nguyễn Cát Huy. Base path, the auth header and the error shape are in [README.md](README.md).

These examples run at the end of the contract-check sequence, after `05-schedule.md` has confirmed the schedule and `06-assessments-results.md` has verified assessments and results. Every mutation to the campaign, interview setup, application screening or schedule must answer `409 SCHEDULE_CONFIRMED`, and an interviewer can read the CV only for interviews assigned to them.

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
