# Campaigns

The recruitment campaign: what visitors read (C1) and what the Executive creates, saves as a draft,
previews and publishes (C3). Business rules: BR-01 (publish checks), BR-02 (draft visibility),
BR-03 (quota is a plan, not a limit), BR-04 (a position with applications cannot be removed).

## The campaign object

| Field | Type | Notes |
|---|---|---|
| `id` | string | made by the server |
| `name` | string | 1–120 characters |
| `club` | string | host club, 1–120 characters |
| `description` | string | 1–2000 characters |
| `instructions` | string | application instructions, 1–2000 characters |
| `status` | string | `draft` or `published` (read-only) |
| `applicationsState` | string | `not_open`, `open` or `closed` (read-only; a draft is always `not_open`) |
| `opensAt`, `closesAt` | string | ISO date-times; `opensAt` must be before `closesAt` |
| `departments` | list | each has `id`, `name` (1–80) and `positions` |
| `departments[].positions[]` | list | each has `id`, `name` (1–80), `quota` (integer 1–999), `description` (1–1000), `requirements` (1–1000) |

A **draft** may be incomplete: only `name` is required to create or save one. **Publishing** checks
everything (BR-01). A published campaign is shown to everyone, even before `opensAt` (BR-02);
applications are accepted only from `opensAt` to before `closesAt`.

In a request, a department or a position that already exists keeps its `id`; one without an `id` is
new. A department or position missing from a saved body is removed (see BR-04 below).

## GET /api/campaigns/current

**Who:** public. The one active campaign: the published campaign that opens first.

**Success `200`:** `{"campaign": { … }}`. **Errors:** `404` `not_found` when nothing is published.
In `empty` mode the lists inside the campaign are `[]` and the object still answers.

```http
GET /api/campaigns/current
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign": {"id": "c-sab-2026", "name": "SAB Recruitment 2026", "club": "Student Activities Board (SAB)", "description": "Join our student community and help organize creative campus events, lead impactful multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Submit one application per position. Attach your CV as a PDF (at most 5 MB), write a motivation statement of at most 300 words, and choose the interview times you are free.", "status": "published", "applicationsState": "open", "opensAt": "2026-11-16T00:00:00+07:00", "closesAt": "2026-12-14T23:59:00+07:00", "departments": [{"id": "d-media", "name": "Media & Communications", "positions": [{"id": "p-content", "name": "Content Team Specialist", "quota": 3, "description": "Write engaging social media posts, press copy, and thematic campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling."}, {"id": "p-comms", "name": "Communications Specialist", "quota": 2, "description": "Run the club's announcements and partner communication.", "requirements": "Clear writing, reliable follow-up, comfortable speaking in public."}]}, {"id": "d-logistics", "name": "Logistics & Planning", "positions": [{"id": "p-event", "name": "Event Operations Coordinator", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience."}]}]}}
```

## GET /api/campaigns/:id

**Who:** public for a published campaign; the Executive for any campaign. A draft asked for by anyone
else answers `404` (BR-02). **Success `200`:** `{"campaign": { … }}`. **Errors:** `404` `not_found`.

```http
GET /api/campaigns/c-sab-2026
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign": {…}}
```

An id that does not exist:

```http
GET /api/campaigns/c-none
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "not_found", "message": "Campaign not found."}}
```

## GET /api/campaigns

**Who:** executive. **Success `200`:** `{"campaigns": [ … ]}`, each item with `id`, `name`, `status`,
`applicationsState`, `opensAt` and `closesAt`.

```http
GET /api/campaigns
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaigns": [{"id": "c-sab-2026", "name": "SAB Recruitment 2026", "status": "published", "applicationsState": "open", "opensAt": "2026-11-16T00:00:00+07:00", "closesAt": "2026-12-14T23:59:00+07:00"}]}
```

## POST /api/campaigns

**Who:** executive. Creates a **draft**. **Body:** the campaign object without `id`, `status` and
`applicationsState`; only `name` is required. **Success `201`:** `{"campaign": { … }}` with
`status` `draft`.

**Errors:** `400` `validation_failed` (a field has the wrong type or is out of its limits; `fields`
names it), `401`, `403` for a role other than executive.

```http
POST /api/campaigns
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"name": "SAB Recruitment 2027", "club": "Student Activities Board (SAB)", "description": "A second campaign used to show the draft flow.", "instructions": "Attach your CV as a PDF and write a short motivation statement.", "opensAt": "2027-01-11T00:00:00+07:00", "closesAt": "2027-02-05T23:59:00+07:00", "departments": [{"name": "Media & Communications", "positions": [{"name": "Content Team Specialist", "quota": 3, "description": "Write posts and press copy.", "requirements": "Strong copywriting skills."}]}]}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"campaign": {"id": "c-draft-1", "name": "SAB Recruitment 2027", "club": "Student Activities Board (SAB)", "description": "A second campaign used to show the draft flow.", "instructions": "Attach your CV as a PDF and write a short motivation statement.", "status": "draft", "applicationsState": "not_open", "opensAt": "2027-01-11T00:00:00+07:00", "closesAt": "2027-02-05T23:59:00+07:00", "departments": [{"id": "d-draft-1", "name": "Media & Communications", "positions": [{"id": "p-draft-1", "name": "Content Team Specialist", "quota": 3, "description": "Write posts and press copy.", "requirements": "Strong copywriting skills."}]}]}}
```

A student may not create a campaign:

```http
POST /api/campaigns
Authorization: Bearer {{token:studentA}}
Content-Type: application/json

{"name": "Not allowed"}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "forbidden", "message": "Only the Executive can create a campaign."}}
```

Without a token:

```http
POST /api/campaigns
Content-Type: application/json

{"name": "Not allowed"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "unauthorized", "message": "Sign in first."}}
```

The Executive can read the draft; a student gets `404` (BR-02):

```http
GET /api/campaigns/c-draft-1
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign": {…}}
```

```http
GET /api/campaigns/c-draft-1
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "not_found", "message": "Campaign not found."}}
```

## PUT /api/campaigns/:id

**Who:** executive. Saves the whole campaign (Save as Draft): the body replaces the stored one.
**Body:** as in `POST /api/campaigns`, `name` required.

- On a **draft**, the values are stored even if they would not pass publishing.
- On a **published** campaign, the body must pass the publish checks (BR-01) and may not remove a
  position that has applications (BR-04).

**Success `200`:** `{"campaign": { … }}`.

**Errors:** `400` `validation_failed`; `403`; `404` `not_found`;
`409` `position_in_use` when a removed position has applications (BR-04);
`409` `campaign_locked` after the schedule is confirmed (BR-14, example in `07-after-close.md`).

Saving a draft whose closing date is before its opening date (a draft may hold it):

```http
PUT /api/campaigns/c-draft-1
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"name": "SAB Recruitment 2027", "club": "Student Activities Board (SAB)", "description": "A second campaign used to show the draft flow.", "instructions": "Attach your CV as a PDF and write a short motivation statement.", "opensAt": "2027-01-11T00:00:00+07:00", "closesAt": "2027-01-05T23:59:00+07:00", "departments": [{"id": "d-draft-1", "name": "Media & Communications", "positions": [{"id": "p-draft-1", "name": "Content Team Specialist", "quota": 3, "description": "Write posts and press copy.", "requirements": "Strong copywriting skills."}]}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign": {…}}
```

Removing a position that already has applications (BR-04) is refused:

```http
PUT /api/campaigns/c-sab-2026
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"name": "SAB Recruitment 2026", "club": "Student Activities Board (SAB)", "description": "Join our student community.", "instructions": "Submit one application per position.", "opensAt": "2026-11-16T00:00:00+07:00", "closesAt": "2026-12-14T23:59:00+07:00", "departments": [{"id": "d-media", "name": "Media & Communications", "positions": [{"id": "p-comms", "name": "Communications Specialist", "quota": 2, "description": "Run the club's announcements and partner communication.", "requirements": "Clear writing, reliable follow-up."}]}, {"id": "d-logistics", "name": "Logistics & Planning", "positions": [{"id": "p-event", "name": "Event Operations Coordinator", "quota": 5, "description": "Support on-ground logistics.", "requirements": "Teamwork and event coordination experience."}]}]}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "position_in_use", "message": "Content Team Specialist already has applications, so it cannot be removed."}}
```

## POST /api/campaigns/:id/publish

**Who:** executive. No body. Checks BR-01: every required field is present, `opensAt` is before
`closesAt`, there is at least one position, and every `quota` is a positive integer. If a check
fails the answer is `400` with one message per field and the campaign **stays a draft**; the values
the Executive typed are not touched.

**Success `200`:** `{"campaign": { … }}` with `status` `published`.

**Errors:** `400` `validation_failed`; `403`; `404` `not_found`.

The draft above still has its closing date before its opening date:

```http
POST /api/campaigns/c-draft-1/publish
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "validation_failed", "message": "The campaign cannot be published yet.", "fields": {"closesAt": "Closing date must be after the opening date."}}}
```

Fixing the date:

```http
PUT /api/campaigns/c-draft-1
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"name": "SAB Recruitment 2027", "club": "Student Activities Board (SAB)", "description": "A second campaign used to show the draft flow.", "instructions": "Attach your CV as a PDF and write a short motivation statement.", "opensAt": "2027-01-11T00:00:00+07:00", "closesAt": "2027-02-05T23:59:00+07:00", "departments": [{"id": "d-draft-1", "name": "Media & Communications", "positions": [{"id": "p-draft-1", "name": "Content Team Specialist", "quota": 3, "description": "Write posts and press copy.", "requirements": "Strong copywriting skills."}]}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign": {…}}
```

Publishing again:

```http
POST /api/campaigns/c-draft-1/publish
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign": {…}}
```

## Changes

- 2026-11-25: first version (Hải).
