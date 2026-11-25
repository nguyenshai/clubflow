# ClubFlow data story (shared by contract, mock and front end)

One story, one timeline. Every example in `docs/api/`, every row in `mock/data/` and every screen
uses these values. A change here is agreed by all three members and gets a line in the `## Changes`
of the files it touches.

## Timeline (one for every screen)

| What | Value |
|---|---|
| Campaign | `c-sab-2026`, "SAB Recruitment 2026", club "Student Activities Board (SAB)" |
| Applications open | 2026-11-16 00:00 (+07:00) |
| Applications close | 2026-12-14 23:59 (+07:00) |
| Interview day | 2026-12-16, window 09:00–12:00, slot duration 20 minutes |
| Rooms | `room-a` Room A (Media Lab), `room-b` Room B (Conference Room), `room-c` Room C (Studio) |

The PA#4 server reads "today" from `APP_TODAY=2026-11-18`, which falls inside this period.
The campaign starts in `applicationsState` `open`; the Executive closes the applications in
`05-schedule.md`. A second campaign `c-draft-1` (2027) is created and published in `02-campaigns.md`
only to show the draft flow; it never opens before the story campaign, so `GET /api/campaigns/current`
keeps answering `c-sab-2026`.

## Positions

| Department | Position id | Position | Quota | Interviewer |
|---|---|---|---|---|
| `d-media` Media & Communications | `p-content` | Content Team Specialist | 3 | Phạm Minh Đức |
| `d-media` Media & Communications | `p-comms` | Communications Specialist | 2 | Đỗ Khánh An |
| `d-logistics` Logistics & Planning | `p-event` | Event Operations Coordinator | 5 | none (so a shortlisted Event application is Unassigned with the reason "no qualified interviewer") |

## People (nobody is both an applicant and an interviewer)

| Name in examples | Role | Display name | E-mail | Password |
|---|---|---|---|---|
| `exec` | executive | Minh Anh | `exec@clubflow.test` | `exec-demo` |
| `studentA` | applicant | Student A | `studenta@clubflow.test` | `studenta-demo` |
| `studentB` | applicant | Student B | `studentb@clubflow.test` | `studentb-demo` |
| `int-content` | interviewer | Phạm Minh Đức | `int-content@clubflow.test` | `int-content-demo` |
| `int-comms` | interviewer | Đỗ Khánh An | `int-comms@clubflow.test` | `int-comms-demo` |

User ids are `u-exec`, `u-studenta`, `u-studentb`, `u-int-content`, `u-int-comms`.
Copy this table into the *Demo accounts* section of `FRONTEND.md`.

Extra applicants for the review list (statistics, search, sorting, pagination) are added by the
owner of `04-applications.md` from `A04` on. Their names must not be any name in the table above.

## Applications (fixed ids)

| Id | Applicant | Position | Screening at the start |
|---|---|---|---|
| `A01` | Student A | `p-content` | `pending_review` |
| `A02` | Student A | `p-comms` | `pending_review` |
| `A03` | Student B | `p-content` | `pending_review` |

`A01` and `A02` belong to one student and stay two separate applications all the way.
`A03` is there from the start so that the PA#4 seed (which has Student B's own application)
does not move any id. A new application made in an example gets the next free id (`A04` or later).
`A01` carries the internal note: "Strong writing sample in portfolio. Clear alignment with SAB values."
(never visible to the applicant or the interviewer).

The application object (first proposal for `04`–`06`): `id`, `campaignId`, `position` (`id`, `name`),
`applicant` (`id`, `name`), `submittedAt`, `screening`, `interview` (`null`, or `id`, `start`, `end`,
`room`, `interviewerName`, `state`), `result` (`null`, or `outcome` `pass`/`fail`, `publishedAt`).
`note` is added only for the Executive.

## Decisions made (the team does not need a meeting for these)

1. **Closing the applications.** C5 needs an open campaign and C9 needs a closed one, in one run of
   the mock. Decision: `POST /api/campaigns/:id/close-applications` (Executive) sets
   `applicationsState` to `closed`; it is documented in `05-schedule.md`. It is not in the brief, so we
   also ask under the product owners' post; if they answer differently we change it and add a line to
   `## Changes`.
2. **One active campaign.** The API does not refuse a second published campaign (rules R1-R8 do not
   test it). `GET /api/campaigns/current` answers the published campaign that opens first.
3. **After a rejection.** The applicant sees `rejected` for the CV round and nothing about interviews;
   no interview, no result.
4. **Order of the example files** is in `docs/api/README.md`; examples that need the closed or
   confirmed state go in `07-after-close.md`.
5. **Free and offline.** Nothing is deployed: the mock needs only Node, the front end is built into
   `client/dist/`, and in PA#4 the server uses a local PostgreSQL (Docker), uploads go to the local
   folder named by `UPLOAD_DIR`, and passwords are hashed with `bcryptjs`. No cloud service, no
   account, no secret to hand in.
