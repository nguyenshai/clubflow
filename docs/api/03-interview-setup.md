# Interview setup

Step C4: the Executive assigns interviewers to positions, enters their availability, chooses rooms
from the list that already exists, and sets the interview day, the time window and one slot duration
for the whole campaign (15, 20 or 30 minutes). Applicants read the club's slots to choose the times
they are free (C5). Rooms are never created here (out of scope).

The semester has one campaign at a time, so these endpoints have no campaign id: they work on the
active campaign (`GET /api/campaigns/current`). A setup saved for an older campaign does not carry
over: until the Executive saves one for the new campaign, there is no setup and no slot.

## Objects

**Room** — `id`, `name`.

**Interviewer** (an account with role `interviewer`) — `id`, `name`.

**Setup:**

| Field | Type | Limits |
|---|---|---|
| `campaignId` | string | read-only |
| `interviewDate` | string, `YYYY-MM-DD` | required; after the day the applications close |
| `windowStart`, `windowEnd` | string, `HH:mm` | required; `windowStart` before `windowEnd` |
| `slotDuration` | integer | required; `15`, `20` or `30` |
| `roomIds` | list of strings | at least one id from `GET /api/rooms` |
| `interviewers` | list | each has `userId` (an interviewer from `GET /api/interviewers`), `name` (read-only), `positionIds` (at least one position of the campaign) and `availability` |
| `interviewers[].availability` | list | `{start, end}` in `HH:mm`, inside the window, `start` before `end` |

One interviewer may have several positions.

**Slot** — `id` (`s-0900`), `start`, `end` (ISO date-times). The slots are the window cut into pieces
of `slotDuration`; the story data has six slots, `s-0900`, `s-0920`, `s-0940`, `s-1000`, `s-1020`, `s-1040`.

## GET /api/rooms

**Who:** executive. **Success `200`:** `{"items": [ … ]}`.

```http
GET /api/rooms
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items": [{"id": "room-a", "name": "Room A (Media Lab)"}, {"id": "room-b", "name": "Room B (Conference Room)"}, {"id": "room-c", "name": "Room C (Studio)"}]}
```
## GET /api/interviewers

**Who:** executive. **Success `200`:** `{"items": [ … ]}`.

```http
GET /api/interviewers
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items": [{"id": "u-int-content", "name": "Trần Quốc Bảo"}, {"id": "u-int-comms", "name": "Lê Hải Yến"}]}
```
## GET /api/interview-setup

**Who:** executive. **Success `200`:** `{"setup": { … }}`. **Errors:** `401`, `403`, `404` `NOT_FOUND`
(no active campaign). In `empty` mode the lists inside the setup are `[]`.

```http
GET /api/interview-setup
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"setup": {"campaignId": "c-2026", "interviewDate": "2026-12-16", "windowStart": "09:00", "windowEnd": "11:00", "slotDuration": 20, "roomIds": ["room-a", "room-b", "room-c"], "interviewers": [{"userId": "u-int-content", "name": "Trần Quốc Bảo", "positionIds": ["p-content"], "availability": [{"start": "09:00", "end": "11:00"}]}, {"userId": "u-int-comms", "name": "Lê Hải Yến", "positionIds": ["p-comms"], "availability": [{"start": "09:00", "end": "11:00"}]}]}}
```
A student may not read the setup:

```http
GET /api/interview-setup
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Only the Executive can read the interview setup.", "fields": {}, "details": {}}}
```
## PUT /api/interview-setup

**Who:** executive. Saves the whole setup: the body replaces the stored one. **Body:** the setup
without `campaignId` and without `interviewers[].name`.

**Success `200`:** `{"setup": { … }}`.

**Errors:** `400` `VALIDATION` with one message per field (`slotDuration`, `roomIds`, `interviewDate`,
`interviewers.0.positionIds`, `interviewers.0.availability.0.end` …); `401`; `403`; `404` `NOT_FOUND`;
`409` `SCHEDULE_CONFIRMED` after the schedule is confirmed (BR-14; example in `07-after-confirm.md`);
`409` `SLOTS_IN_USE` when the new window or slot duration would remove a slot that an application
chose (`details.slotIds` lists them). Slot ids come from the times (`s-0900`), so a wider window is
fine, but a new duration usually is not once applications exist.

Saving the story setup (no change):

```http
PUT /api/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-12-16", "windowStart": "09:00", "windowEnd": "11:00", "slotDuration": 20, "roomIds": ["room-a", "room-b", "room-c"], "interviewers": [{"userId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "09:00", "end": "11:00"}]}, {"userId": "u-int-comms", "positionIds": ["p-comms"], "availability": [{"start": "09:00", "end": "11:00"}]}]}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"setup": {…}}
```
A duration that is not allowed, no room, and an availability that ends before it starts:

```http
PUT /api/interview-setup
Authorization: Bearer {{token:exec}}
Content-Type: application/json

{"interviewDate": "2026-12-16", "windowStart": "09:00", "windowEnd": "11:00", "slotDuration": 25, "roomIds": [], "interviewers": [{"userId": "u-int-content", "positionIds": ["p-content"], "availability": [{"start": "10:00", "end": "09:30"}]}]}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "The interview setup has fields to fix.", "fields": {"slotDuration": "Choose 15, 20 or 30 minutes.", "roomIds": "Select at least one room.", "interviewers.0.availability.0.end": "End time must be after the start time."}, "details": {}}}
```
## GET /api/interview-setup/slots

**Who:** applicant and executive. The club's slots, for the availability choice in the application
form. **Success `200`:** `{"items": [ … ]}`; with no setup it answers `{"items": []}`.
**Errors:** `401`; `403` for an interviewer.

```http
GET /api/interview-setup/slots
Authorization: Bearer {{token:studentA}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"items": [{"id": "s-0900", "start": "2026-12-16T09:00:00+07:00", "end": "2026-12-16T09:20:00+07:00"}, {"id": "s-0920", "start": "2026-12-16T09:20:00+07:00", "end": "2026-12-16T09:40:00+07:00"}, …]}
```
An interviewer does not choose slots here:

```http
GET /api/interview-setup/slots
Authorization: Bearer {{token:int-comms}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error": {"code": "FORBIDDEN", "message": "Only applicants and the Executive can read the slots.", "fields": {}, "details": {}}}
```
## Changes

- 2026-11-25: first version (Hải).
- 2026-11-25: aligned with `04-applications.md`: paths without a campaign id (`/api/interview-setup`, `/api/interview-setup/slots`), list key `items`, upper-case error codes with `fields` and `details`, six slots (09:00–11:00, 20 minutes), `SCHEDULE_CONFIRMED`.
- 2026-11-27: `PUT /api/interview-setup` answers `409` `SLOTS_IN_USE` instead of leaving applications pointing at slots that no longer exist; a setup of an older campaign is not used for a new one.
