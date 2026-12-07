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

**Who:** public. The one active campaign: the `open` campaign, or, when none is open, the `closed`
campaign that opened last. Only one campaign can be open at a time (see publish).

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
**Body:** as in `POST /api/campaigns`, `name` and `departments` required (send `[]` for none): a body
without `departments` is `400` (`fields.departments`) instead of removing every position.

- On a **draft**, the values are stored even if they would not pass publishing.
- On an **open** campaign, the body must pass the publish checks (BR-01) and may not remove a
  position that has applications (BR-04).
- No campaign may remove a position that an interviewer is assigned to in the interview setup.

**Success `200`:** `{"campaign": { … }}`.

**Errors:** `400` `VALIDATION`; `403`; `404` `NOT_FOUND`;
`409` `POSITION_IN_USE` when a removed position has applications (BR-04) or is assigned to an
interviewer in the interview setup;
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

**Errors:** `400` `VALIDATION`; `403`; `404` `NOT_FOUND`; `409` `CAMPAIGN_NOT_DRAFT` when the campaign is already open or closed;
`409` `CAMPAIGN_ALREADY_OPEN` when the fields pass but another campaign is still open (`details.campaignId` names it; close it first).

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
Publishing again: the fields pass now, but `c-2026` is still open, so the draft stays a draft (one
campaign at a time). After `c-2026` is closed, the same request answers `200` with `status` `open`.

```http
POST /api/campaigns/c-draft-1/publish
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CAMPAIGN_ALREADY_OPEN", "message": "SAB Recruitment 2026 is still open. Close it before publishing another campaign.", "fields": {}, "details": {"campaignId": "c-2026"}}}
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
- 2026-11-27: the current campaign is the open one (else the closed one that opened last), and publishing answers `409` `CAMPAIGN_ALREADY_OPEN` while another campaign is open. Before, an old closed campaign stayed current forever and a new campaign could never take applications.
- 2026-11-27: `PUT /api/campaigns/:id` requires `departments` (`[]` clears them). Before, a body without them silently deleted every position.
- 2026-11-27: `POSITION_IN_USE` also covers a position assigned to an interviewer in the interview setup, so the setup never points at a removed position.
- 2026-12-07: Express now uses the draft ID format shown in these examples. The first POST on a fresh database returns `c-draft-1`, with generated `d-draft-N` and `p-draft-N` child IDs. Clients should use the returned IDs for subsequent requests.
