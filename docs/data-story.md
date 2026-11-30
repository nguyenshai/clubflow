# ClubFlow data story (shared by contract, mock and front end)

One story, one timeline. Every example in `docs/api/`, every row in `mock/data/` and every screen
uses these values. A change here is agreed by all three members and gets a line in the `## Changes`
of the files it touches.

## Timeline (one for every screen)

| What | Value |
|---|---|
| Campaign | `c-2026`, "SAB Recruitment 2026", club "Student Activities Board (SAB)" |
| Applications open | 2026-11-16 00:00 (+07:00) |
| Applications close | 2026-12-14 23:59 (+07:00) |
| Interview day | 2026-12-16, window 09:00–11:00, slot duration 20 minutes (six slots `s-0900` … `s-1040`) |
| Rooms | `room-a` Room A (Media Lab), `room-b` Room B (Conference Room), `room-c` Room C (Studio) |

The campaign starts `open`. `POST /api/campaigns/:id/close` closes it (example at the end of
`04-applications.md`). A second campaign `c-draft-1` (2027) is created and publication is attempted
in `02-campaigns.md` to show the draft flow; it remains a draft while `c-2026` is open.
`GET /api/campaigns/current` keeps answering `c-2026`.
The PA#4 server reads "today" from `APP_TODAY=2026-11-18`, which falls inside the application period.

## Positions

| Department | Position id | Title | Quota |
|---|---|---|---|
| `d-media` Media & Communications | `p-content` | Content | 3 |
| `d-media` Media & Communications | `p-comms` | Communications | 2 |
| `d-events` Logistics & Events | `p-events` | Event Operations | 5 |
| `d-creative` Creative Arts | `p-design` | Design & Media | 2 |

Interviewers: Content → Trần Quốc Bảo, Communications → Lê Hải Yến. Event Operations and Design & Media
have no interviewer, so a shortlisted application for them is Unassigned with the reason
"no qualified interviewer".

## People (nobody is both an applicant and an interviewer)

| Name in examples | Role | Display name | E-mail | Password |
|---|---|---|---|---|
| `exec` | executive | Phạm Ngọc Anh | `exec@clubflow.test` | `exec-demo` |
| `studentA` | applicant | Student A | `studenta@clubflow.test` | `studenta-demo` |
| `studentB` | applicant | Student B | `studentb@clubflow.test` | `studentb-demo` |
| `int-content` | interviewer | Trần Quốc Bảo | `int-content@clubflow.test` | `int-content-demo` |
| `int-comms` | interviewer | Lê Hải Yến | `int-comms@clubflow.test` | `int-comms-demo` |

User ids are `u-exec`, `u-studenta`, `u-studentb`, `u-int-content`, `u-int-comms`.
Copy this table into the *Demo accounts* section of `FRONTEND.md`.

## Applications

The fresh mock has twelve applications, `A01` to `A12` (`mock/data/applications.json`, Trung).
`A01` (Content) and `A02` (Communications) belong to Student A and stay two separate applications all
the way; `A12` is Student B's. A new application gets the next id (`A13` on a fresh mock). The
fields of an application are in `docs/api/04-applications.md` (views `ApplicantView`, `ListItem`, `ExecView`).
`A01` carries the internal note; it is never visible to the applicant or the interviewer.

## Decisions (no meeting needed)

1. **Closing the applications:** `POST /api/campaigns/:id/close` (Executive), team decision P4. It is not
   in the brief. The materials available to the team contain no product-owner post URL or response,
   so this behavior is a team decision, not a cited product-owner decision. If an official answer is
   supplied later, update the behavior and add a line to `## Changes`.
2. **One active campaign:** only one campaign can be open at a time; publishing another while one
   is open answers `409 CAMPAIGN_ALREADY_OPEN`. `GET /api/campaigns/current` answers the open
   campaign, or the most recently opened closed campaign when none is open. A new campaign does not
   inherit the previous campaign's interview setup or slots.
3. **After a rejection:** the applicant sees `rejected` for the CV round and nothing about interviews;
   no interview, no result.
4. **Conventions of the whole API** (error shape, `items`, status values, paths) follow
   `04-applications.md`, which already has a mock, tests and client code; `README.md` is aligned with it.
5. **Free and offline.** Nothing is deployed: the mock needs only Node, the front end is built into
   `client/dist/`, and in PA#4 the server uses a local PostgreSQL (Docker), uploads go to the local
   folder named by `UPLOAD_DIR`, and passwords are hashed with `bcryptjs`. No cloud service, no
   account, no secret to hand in.

## Changes

- 2026-11-30: aligned campaign selection and interview setup lifecycle with the contract's one-open-campaign rule.
