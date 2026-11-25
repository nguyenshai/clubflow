# Interview setup

Step C4: the Executive assigns interviewers to positions, enters their availability, chooses rooms
from the list that already exists, and sets the interview day, the time window and one slot duration
for the whole campaign (15, 20 or 30 minutes). Applicants read the club's slots to choose the times
they are free (C5). Rooms are never created here (out of scope).

## Objects

**Room** — `id`, `name`.

**Interviewer** (an account with role `interviewer`) — `id`, `name`.

**Setup** — one per campaign:

| Field | Type | Limits |
|---|---|---|
| `campaignId` | string | read-only |
| `interviewDate` | string, `YYYY-MM-DD` | required; after the day the applications close |
| `windowStart`, `windowEnd` | string, `HH:mm` | required; `windowStart` before `windowEnd` |
| `slotDuration` | integer | required; `15`, `20` or `30` |
| `roomIds` | list of strings | at least one id from `GET /api/rooms` |
| `interviewers` | list | each has `userId` (an interviewer from `GET /api/interviewers`), `name` (read-only), `positionIds` (at least one position of the campaign) and `availability` |
| `interviewers[].availability` | list | `{start, end}` in `HH:mm`, inside the window, `start` before `end` |

One interviewer may have several positions (BR in the business description, section 5.1).

**Slot** — `id` (`s-0900`), `start`, `end` (ISO date-times). The slots of a campaign are the window
cut into pieces of `slotDuration`; the story data has nine slots, `s-0900` to `s-1120`.

## GET /api/rooms

**Who:** executive. **Success `200`:** `{"rooms": [ … ]}`.

```http
GET /api/rooms
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"rooms": [{"id": "room-a", "name": "Room A (Media Lab)"}, {"id": "room-b", "name": "Room B (Conference Room)"}, {"id": "room-c", "name": "Room C (Studio)"}]}
```

## GET /api/interviewers

**Who:** executive. **Success `200`:** `{"interviewers": [ … ]}`.

```http
GET /api/interviewers
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"interviewers": [{"id": "u-int-content", "name": "Phạm Minh Đức"}, {"id": "u-int-comms", "name": "Đỗ Khánh An"}]}
```

## GET /api/campaigns/:id/interview-setup

**Who:** executive. **Success `200`:** `{"setup": { … }}`. **Errors:** `401`, `403`, `404` `not_found`
(no such campaign). In `empty` mode the lists inside the setup are `[]`.

```http
GET /api/campaigns/c-sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"setup": {"campaignId": "c-sab-2026", "interviewDate": "2026-12-16", "windowStart": "09:00", "windowEnd": "12:00", "slotDuration": 20, "roomIds": ["room-a", "room-b", "room-c"], "interviewers": [{"userId": "u-int-content", "name": "Phạm Minh Đức", "positionIds": ["p-content"], "availability": [{"start": "09:00", "end": "11:00"}]}, {"userId": "u-int-comms", "name": "Đỗ Khánh An", "positionIds": ["p-comms"], "availability": [{"start": "09:00", "end": "12:00"}]}]}}
```

A student may not read the setup:

```http
GET /api/campaigns/c-sab-2026/interview-setup
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "forbidden", "message": "Only the Executive can read the interview setup."}}
```

A campaign that does not exist:

```http
GET /api/campaigns/c-none/interview-setup
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error": {"code": "not_found", "message": "Campaign not found."}}
```

## PUT /api/campaigns/:id/interview-setup

**Who:** executive. Saves the whole setup: the body replaces the stored one. **Body:** the setup
without `campaignId` and without `interviewers[].name`.

**Success `200`:** `{"setup": { … }}`.

**Errors:** `400` `validation_failed` with one message per field (`slotDuration`, `roomIds`,
`interviewDate`, `interviewers.0.positionIds`, `interviewers.0.availability.0.end` …); `401`; `403`;
`404` `not_found`; `409` `campaign_locked` after the schedule is confirmed (BR-14; example in
`07-after-close.md`).

Saving the story setup (no change):

```http
PUT /api/campaigns/c-sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-12-16", "windowStart": "09:00", "windowEnd": "12:00", "slotDuration": 20, "roomIds": ["room-a", "room-b", "room-c"], "interviewers": [{"userId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "09:00", "end": "11:00"}]}, {"userId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "09:00", "end": "12:00"}]}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"setup": {…}}
```

A duration that is not allowed, no room, and an availability that ends before it starts:

```http
PUT /api/campaigns/c-sab-2026/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-12-16", "windowStart": "09:00", "windowEnd": "12:00", "slotDuration": 25, "roomIds": [], "interviewers": [{"userId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "10:00", "end": "09:30"}]}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "validation_failed", "message": "The interview setup has fields to fix.", "fields": {"slotDuration": "Choose 15, 20 or 30 minutes.", "roomIds": "Select at least one room.", "interviewers.0.availability.0.end": "End time must be after the start time."}}}
```

## GET /api/campaigns/:id/slots

**Who:** applicant and executive. The club's slots, for the availability choice in the application
form. **Success `200`:** `{"slots": [ … ]}`; a campaign with no setup answers `{"slots": []}`.
**Errors:** `401`; `403` for an interviewer; `404` `not_found`.

```http
GET /api/campaigns/c-sab-2026/slots
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"slots": [{"id": "s-0900", "start": "2026-12-16T09:00:00+07:00", "end": "2026-12-16T09:20:00+07:00"}, {"id": "s-0920", "start": "2026-12-16T09:20:00+07:00", "end": "2026-12-16T09:40:00+07:00"}, …]}
```

An interviewer does not choose slots here:

```http
GET /api/campaigns/c-sab-2026/slots
Authorization: Bearer {{token:int-comms}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "forbidden", "message": "Only applicants and the Executive can read the slots."}}
```

## Changes

- 2026-11-25: first version (Hải).
