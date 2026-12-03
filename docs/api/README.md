# ClubFlow API contract

CSC13008 · PA#3. This folder is the contract. The front end calls only what is written here.
`mock/server.mjs` answers exactly as the examples show, and the Express server of PA#4
implements the same contract. Business rules (BR-01 … BR-14) come from the ClubFlow business
description; data used in the examples is in `docs/design/data-story.md`.

This file has no `http` examples on purpose: the examples live in the resource files.

## Base path

Every endpoint starts with `/api`. The front end uses relative paths only (`/api/campaigns/current`).

## Who is calling

1. `POST /api/auth/login` answers with a `token` and the `user`.
2. Every later request that needs a user sends the header `Authorization: Bearer <token>`.
3. The role comes from the token, never from the body. Roles: `executive`, `applicant`, `interviewer`.
4. In the mock a token looks like `token-<user id>` and still works after the mock restarts.
   In PA#4 it becomes a JWT.

Endpoints marked **public** need no token.

| Situation | Status |
|---|---|
| No token, a bad token, an expired token | `401` |
| The role may not call this endpoint, or the caller has no access to that item | `403` |
| The item does not exist, or is hidden from this caller (a draft campaign; another student's application under `/api/me/applications`) | `404` |

## One error shape

Every error answer has this body, and nothing else (no stack trace). `fields` and `details` are always
there, empty when they do not apply:

```json
{
  "error": {
    "code": "VALIDATION",
    "message": "Some fields are invalid.",
    "fields": { "closesAt": "Closing date must be after the opening date." },
    "details": {}
  }
}
```

- `code`: a short upper-case word (see the table below).
- `message`: one sentence a person can read, in English.
- `fields`: only filled for `400`. One message per field. A field inside a list is named by its path,
  for example `departments.0.positions.1.quota`.
- `details`: extra facts for the caller, for example `{"applicationId": "A13"}` for a duplicate application.

## Status codes in use

| Status | Meaning | `error.code` used |
|---|---|---|
| `200` | OK | |
| `201` | Created | |
| `400` | A field is missing, has the wrong type or is out of its limits | `VALIDATION` |
| `401` | Not signed in, or the token is refused | `UNAUTHENTICATED`, `INVALID_CREDENTIALS` |
| `403` | Wrong role, or no access to that item | `FORBIDDEN` |
| `404` | Not found, or hidden from this caller | `NOT_FOUND` |
| `409` | The request conflicts with the state of the data | `POSITION_IN_USE`, `CAMPAIGN_NOT_DRAFT`, `CAMPAIGN_NOT_OPEN`, `CAMPAIGN_CLOSED`, `DUPLICATE_APPLICATION`, `SCHEDULE_CONFIRMED`, `CAMPAIGN_ALREADY_OPEN`, `SLOTS_IN_USE` … (each file lists its own) |
| `500` | Server problem (the mock's `error` mode answers this for every request except sign-in) | `SERVER_ERROR` |

## Conventions

- Bodies and answers are JSON (`Content-Type: application/json`), except uploads
  (`multipart/form-data`), the CV (`application/pdf`) and CSV exports (`text/csv`); for those only the
  status is compared.
- Field names are camelCase. Ids are strings (`c-2026`, `p-content`, `A01`).
- Date-times are ISO 8601 with the Vietnam offset: `2026-11-16T00:00:00+07:00`.
  A day is `YYYY-MM-DD`, a time of day is `HH:mm`.
- A list is always inside an object under the key `items` (`{"items": [ … ]}`), so that the mock's
  `empty` mode can answer `[]` inside it. A single item is wrapped under its name (`{"campaign": { … }}`).
- A paginated list takes `page` (from 1) and `pageSize` and answers `page`, `pageSize` and `total`.
- Enumerations: campaign `status` is `draft`, `open` or `closed`; application `status` (CV screening) is
  `submitted`, `shortlisted` or `rejected`; the schedule `status` is `none`, `draft` or `confirmed`; an
  interview `state` is `proposed`, `unassigned`, `conflict` or `confirmed`; a result `decision` is `pass` or `fail`.
- The internal screening `note` of an application is never in an answer to an applicant or an interviewer.

## Every endpoint

Rows for `01`–`06` are final.

| Method | Path | Roles | File |
|---|---|---|---|
| `POST` | `/api/auth/login` | public | `01-auth.md` |
| `GET` | `/api/auth/me` | any signed-in role | `01-auth.md` |
| `GET` | `/api/campaigns/current` | public | `02-campaigns.md` |
| `GET` | `/api/campaigns/:id` | public (open or closed), executive (any) | `02-campaigns.md` |
| `GET` | `/api/campaigns` | executive | `02-campaigns.md` |
| `POST` | `/api/campaigns` | executive | `02-campaigns.md` |
| `PUT` | `/api/campaigns/:id` | executive | `02-campaigns.md` |
| `POST` | `/api/campaigns/:id/publish` | executive | `02-campaigns.md` |
| `POST` | `/api/campaigns/:id/close` | executive | 02-campaigns.md (example in `04-applications.md`) |
| `GET` | `/api/rooms` | executive | `03-interview-setup.md` |
| `GET` | `/api/interviewers` | executive | `03-interview-setup.md` |
| `GET` | `/api/interview-setup` | executive | `03-interview-setup.md` |
| `PUT` | `/api/interview-setup` | executive | `03-interview-setup.md` |
| `GET` | `/api/interview-setup/slots` | applicant, executive | `03-interview-setup.md` |
| `POST` | `/api/applications` | applicant | `04-applications.md` |
| `GET` | `/api/me/applications` | applicant | `04-applications.md` |
| `GET` | `/api/me/applications/:id` | applicant (owner) | `04-applications.md` |
| `GET` | `/api/applications` | executive | `04-applications.md` |
| `GET` | `/api/applications/export` | executive | `04-applications.md` |
| `GET` | `/api/applications/:id` | executive | `04-applications.md` |
| `GET` | `/api/applications/:id/cv` | executive, applicant (owner), interviewer (assigned) | `04-applications.md` |
| `PUT` | `/api/applications/:id/note` | executive | `04-applications.md` |
| `POST` | `/api/applications/:id/decision` | executive | `04-applications.md` |
| `GET` | `/api/schedule` | executive | `05-schedule.md` |
| `POST` | `/api/schedule/generate` | executive | `05-schedule.md` |
| `PUT` | `/api/interviews/:id` | executive | `05-schedule.md` |
| `POST` | `/api/interviews/:id/resolve` | executive | `05-schedule.md` |
| `POST` | `/api/schedule/save` | executive | `05-schedule.md` |
| `GET` | `/api/schedule/export` | executive | `05-schedule.md` |
| `POST` | `/api/schedule/confirm` | executive | `05-schedule.md` |
| `GET` | `/api/interviews` | interviewer (assigned), applicant (own, confirmed) | `05-schedule.md` |
| `POST` | `/api/interviews/:id/assessment` | interviewer (assigned) | `06-assessments-results.md` |
| `GET` | `/api/interviews/:id/assessment` | executive, interviewer (assigned) | `06-assessments-results.md` |
| `PUT` | `/api/applications/:id/result` | executive | `06-assessments-results.md` |
| `POST` | `/api/applications/:id/result/publish` | executive | `06-assessments-results.md` |
| `GET` | `/api/notifications` | applicant | `06-assessments-results.md` |

## How the examples are sent

`contract-check.mjs` sends this README first, then the other files in alphabetical order, each from
top to bottom, to one freshly started mock. So the files are numbered in the order of the flow, and an
example may rely on what the examples before it created or changed. Order that matters:

1. `02-campaigns.md` creates a second campaign (`c-draft-1`) and tries to publish it; it stays a
   draft because `c-2026` is still open. The story campaign `c-2026` is not changed there.
2. `04-applications.md` applies and screens while `c-2026` is still open, and ends by closing it.
3. `05-schedule.md` builds and confirms the schedule on the closed campaign.
4. `06-assessments-results.md` runs after the confirmation.
5. Examples that need the confirmed state (edit a confirmed campaign or setup) are in
   `07-after-confirm.md`.

## Changes

Once front-end code calls an endpoint, every later change to this file gets a line here: the date,
what changed, and why.

- 2026-11-25: first version of the contract (Hải).
- 2026-11-25: aligned with `04-applications.md`: error shape with `fields` and `details` and upper-case codes, list key `items`, campaign `status` (`draft`, `open`, `closed`), paths `/api/me/applications`, `/api/applications/:id/decision`, `/api/interview-setup`, `/api/interview-setup/slots`, `POST /api/campaigns/:id/close`, application status `submitted`.
- 2026-11-25: added `CAMPAIGN_NOT_DRAFT` to the `409` codes (see `02-campaigns.md`).
- 2026-11-30: added `CAMPAIGN_ALREADY_OPEN` and `SLOTS_IN_USE` to the `409` codes; updated the example sequence for the one-open-campaign rule.
- 2026-12-03: the data story moved to `docs/design/data-story.md` (docs folder regrouped, agreed by the team). Path only; no endpoint or example changed.
