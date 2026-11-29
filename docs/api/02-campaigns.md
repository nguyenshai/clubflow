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
| `status` | string | `draft`, `open` or `closed` (read-only; see below) |
| `opensAt`, `closesAt` | string | ISO date-times; `opensAt` must be before `closesAt` |
| `departments` | list | each has `id`, `name` (1–80) and `positions` |
| `departments[].positions[]` | list | each has `id`, `title` (1–80), `quota` (integer 1–999), `description` (1–1000), `requirements` (1–1000) |

**Status.** A new campaign is a `draft`. Publishing it makes it `open`: applications are accepted.
`POST /api/campaigns/:id/close` makes it `closed`: no more applications, and the Executive can confirm
the schedule (BR-13). The schedule has its own status (`none`, `draft`, `confirmed`, in `05-schedule.md`);
once it is `confirmed` the campaign, its interview setup and its applications are read-only
(`409` `SCHEDULE_CONFIRMED`, BR-14).

A **draft** may be incomplete: only `name` is required to create or save one. **Publishing** checks
everything (BR-01). A draft is visible only to the Executive (BR-02); an open or closed campaign is
shown to everyone.

In a request, a department or a position that already exists keeps its `id`; one without an `id` is
new. A department or position missing from a saved body is removed (see BR-04 below).

## GET /api/campaigns/current

**Who:** public. The one active campaign: the first campaign, in the order they were created, that is not a draft. A campaign published later does not replace it.

**Success `200`:** `{"campaign": { … }}`. **Errors:** `404` `NOT_FOUND` when no campaign is published.
In `empty` mode the lists inside the campaign are `[]` and the object still answers.

```http
GET /api/campaigns/current
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign": {"id": "c-2026", "name": "SAB Recruitment 2026", "club": "Student Activities Board (SAB)", "description": "Join our student community and help organize creative campus events, lead impactful multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Submit one application per position. Attach your CV as a PDF (at most 5 MB), write a motivation statement of at most 300 words, and choose the interview times you are free.", "status": "open", "opensAt": "2026-11-16T00:00:00+07:00", "closesAt": "2026-12-14T23:59:00+07:00", "departments": [{"id": "d-media", "name": "Media & Communications", "positions": [{"id": "p-content", "title": "Content", "quota": 3, "description": "Write engaging social media posts, press copy, and thematic campaign narratives.", "requirements": "Strong copywriting skills, familiarity with university channels, creative storytelling."}, {"id": "p-comms", "title": "Communications", "quota": 2, "description": "Run the club's announcements and partner communication.", "requirements": "Clear writing, reliable follow-up, comfortable speaking in public."}]}, {"id": "d-events", "name": "Logistics & Events", "positions": [{"id": "p-events", "title": "Event Operations", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience."}]}, {"id": "d-creative", "name": "Creative Arts", "positions": [{"id": "p-design", "title": "Design & Media", "quota": 2, "description": "Produce poster designs, stage visuals, digital flyers, and event photography.", "requirements": "Proficiency in Canva or Adobe Creative Suite, basic photography, a visual design portfolio."}]}]}}
```
## GET /api/campaigns/:id

**Who:** public for an open or closed campaign; the Executive for any campaign. A draft asked for by
anyone else answers `404` (BR-02). **Success `200`:** `{"campaign": { … }}`. **Errors:** `404` `NOT_FOUND`.

```http
GET /api/campaigns/c-2026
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

{"error": {"code": "NOT_FOUND", "message": "Campaign not found.", "fields": {}, "details": {}}}
```
## GET /api/campaigns

**Who:** executive. **Success `200`:** `{"items": [ … ]}`, each item with `id`, `name`, `status`,
`opensAt` and `closesAt`.

```http
GET /api/campaigns
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items": [{"id": "c-2026", "name": "SAB Recruitment 2026", "status": "open", "opensAt": "2026-11-16T00:00:00+07:00", "closesAt": "2026-12-14T23:59:00+07:00"}]}
```
## POST /api/campaigns

**Who:** executive. Creates a **draft**. **Body:** the campaign object without `id` and `status`; only
`name` is required. **Success `201`:** `{"campaign": { … }}` with `status` `draft`.

**Errors:** `400` `VALIDATION` (a field has the wrong type or is out of its limits; `fields` names it),
`401`, `403` for a role other than executive.

```http
POST /api/campaigns
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"name": "SAB Recruitment 2027", "club": "Student Activities Board (SAB)", "description": "A second campaign used to show the draft flow.", "instructions": "Attach your CV as a PDF and write a short motivation statement.", "opensAt": "2027-01-11T00:00:00+07:00", "closesAt": "2027-02-05T23:59:00+07:00", "departments": [{"name": "Media & Communications", "positions": [{"title": "Content", "quota": 3, "description": "Write posts and press copy.", "requirements": "Strong copywriting skills."}]}]}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"campaign": {"id": "c-draft-1", "name": "SAB Recruitment 2027", "club": "Student Activities Board (SAB)", "description": "A second campaign used to show the draft flow.", "instructions": "Attach your CV as a PDF and write a short motivation statement.", "status": "draft", "opensAt": "2027-01-11T00:00:00+07:00", "closesAt": "2027-02-05T23:59:00+07:00", "departments": [{"id": "d-draft-1", "name": "Media & Communications", "positions": [{"id": "p-draft-1", "title": "Content", "quota": 3, "description": "Write posts and press copy.", "requirements": "Strong copywriting skills."}]}]}}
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

{"error": {"code": "FORBIDDEN", "message": "Only the Executive can create a campaign.", "fields": {}, "details": {}}}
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

{"error": {"code": "UNAUTHENTICATED", "message": "Sign in first.", "fields": {}, "details": {}}}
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

{"error": {"code": "NOT_FOUND", "message": "Campaign not found.", "fields": {}, "details": {}}}
```
## PUT /api/campaigns/:id

**Who:** executive. Saves the whole campaign (Save as Draft): the body replaces the stored one.
**Body:** as in `POST /api/campaigns`, `name` required.

- On a **draft**, the values are stored even if they would not pass publishing.
- On an **open** campaign, the body must pass the publish checks (BR-01) and may not remove a
  position that has applications (BR-04).

**Success `200`:** `{"campaign": { … }}`.

**Errors:** `400` `VALIDATION`; `403`; `404` `NOT_FOUND`;
`409` `POSITION_IN_USE` when a removed position has applications (BR-04);
`409` `SCHEDULE_CONFIRMED` after the schedule is confirmed (BR-14, example in `07-after-confirm.md`).

Saving a draft whose closing date is before its opening date (a draft may hold it):

```http
PUT /api/campaigns/c-draft-1
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"name": "SAB Recruitment 2027", "club": "Student Activities Board (SAB)", "description": "A second campaign used to show the draft flow.", "instructions": "Attach your CV as a PDF and write a short motivation statement.", "opensAt": "2027-01-11T00:00:00+07:00", "closesAt": "2027-01-05T23:59:00+07:00", "departments": [{"id": "d-draft-1", "name": "Media & Communications", "positions": [{"id": "p-draft-1", "title": "Content", "quota": 3, "description": "Write posts and press copy.", "requirements": "Strong copywriting skills."}]}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"campaign": {…}}
```
Removing a position that already has applications (BR-04) is refused:

```http
PUT /api/campaigns/c-2026
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"name": "SAB Recruitment 2026", "club": "Student Activities Board (SAB)", "description": "Join our student community and help organize creative campus events, lead impactful multimedia storytelling, and foster campus life across university cohorts.", "instructions": "Submit one application per position. Attach your CV as a PDF (at most 5 MB), write a motivation statement of at most 300 words, and choose the interview times you are free.", "opensAt": "2026-11-16T00:00:00+07:00", "closesAt": "2026-12-14T23:59:00+07:00", "departments": [{"id": "d-media", "name": "Media & Communications", "positions": [{"id": "p-comms", "title": "Communications", "quota": 2, "description": "Run the club's announcements and partner communication.", "requirements": "Clear writing, reliable follow-up, comfortable speaking in public."}]}, {"id": "d-events", "name": "Logistics & Events", "positions": [{"id": "p-events", "title": "Event Operations", "quota": 5, "description": "Support on-ground logistics, venue booking coordination, and stage management during events.", "requirements": "Teamwork, problem-solving under pressure, on-site event coordination experience."}]}, {"id": "d-creative", "name": "Creative Arts", "positions": [{"id": "p-design", "title": "Design & Media", "quota": 2, "description": "Produce poster designs, stage visuals, digital flyers, and event photography.", "requirements": "Proficiency in Canva or Adobe Creative Suite, basic photography, a visual design portfolio."}]}]}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "POSITION_IN_USE", "message": "Content already has applications, so it cannot be removed.", "fields": {}, "details": {}}}
```
## POST /api/campaigns/:id/publish

**Who:** executive. No body. Checks BR-01: every required field is present, `opensAt` is before
`closesAt`, there is at least one position, and every `quota` is a positive integer. If a check
fails the answer is `400` with one message per field and the campaign **stays a draft**; the values
the Executive typed are not touched.

**Success `200`:** `{"campaign": { … }}` with `status` `open`.

**Errors:** `400` `VALIDATION`; `403`; `404` `NOT_FOUND`; `409` `CAMPAIGN_NOT_DRAFT` when the campaign is already open or closed.

The draft above still has its closing date before its opening date:

```http
POST /api/campaigns/c-draft-1/publish
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "The campaign cannot be published yet.", "fields": {"closesAt": "Closing date must be after the opening date."}, "details": {}}}
```
Fixing the date:

```http
PUT /api/campaigns/c-draft-1
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"name": "SAB Recruitment 2027", "club": "Student Activities Board (SAB)", "description": "A second campaign used to show the draft flow.", "instructions": "Attach your CV as a PDF and write a short motivation statement.", "opensAt": "2027-01-11T00:00:00+07:00", "closesAt": "2027-02-05T23:59:00+07:00", "departments": [{"id": "d-draft-1", "name": "Media & Communications", "positions": [{"id": "p-draft-1", "title": "Content", "quota": 3, "description": "Write posts and press copy.", "requirements": "Strong copywriting skills."}]}]}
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
## POST /api/campaigns/:id/close

**Who:** executive. No body. Closes the applications of an open campaign (team decision P4): from then
on `POST /api/applications` answers `409` `CAMPAIGN_CLOSED`, and the Executive can confirm the schedule.

**Success `200`:** `{"campaign": { … }}` with `status` `closed`.

**Errors:** `403`; `404` `NOT_FOUND`; `409` `CAMPAIGN_NOT_OPEN` when the campaign is a draft or already closed.

The example for this endpoint is at the end of `04-applications.md`: it has to run after the
application examples (which need an open campaign) and before `05-schedule.md`.

## Changes

- 2026-11-25: first version (Hải).
- 2026-11-25: aligned with `04-applications.md`: campaign id `c-2026`, one `status` (`draft`, `open`, `closed`) instead of `status` plus `applicationsState`, position `title` instead of `name`, four positions, list key `items`, upper-case error codes with `fields` and `details`, `SCHEDULE_CONFIRMED` instead of `campaign_locked`, and `POST /api/campaigns/:id/close` instead of `close-applications`.
- 2026-11-25: `POST /api/campaigns/:id/publish` can answer `409` `CAMPAIGN_NOT_DRAFT` (found while writing the mock: publishing an open campaign twice needed an answer).
- 2026-11-29: `GET /api/campaigns/current` now answers the first non-draft campaign in creation order, not the one that opens first. Publishing a test campaign that opened earlier made it the active one and broke the interview setup, which checks positions against the active campaign.
