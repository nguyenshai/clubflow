# ClubFlow API contract

CSC13008 · PA#3. This folder is the contract. The front end calls only what is written here.
`mock/server.mjs` answers exactly as the examples show, and the Express server of PA#4
implements the same contract. Business rules (BR-01 … BR-14) come from the ClubFlow business
description; data used in the examples is in `docs/data-story.md`.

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
| The role may not call this endpoint at all | `403` |
| The item exists but this caller may not see it (another student's application, a draft campaign) | `404` |

## One error shape

Every error answer has this body, and nothing else (no stack trace):

```json
{
  "error": {
    "code": "validation_failed",
    "message": "Some fields are invalid.",
    "fields": { "closesAt": "Closing date must be after the opening date." }
  }
}
```

- `code`: a short machine-readable word (see the table below).
- `message`: one sentence a person can read, in English.
- `fields`: only for `400`. One message per field. A field inside a list is named by its path, for
  example `departments.0.positions.1.quota`.

## Status codes in use

| Status | Meaning | `error.code` used |
|---|---|---|
| `200` | OK | |
| `201` | Created | |
| `400` | A field is missing, has the wrong type or is out of its limits | `validation_failed` |
| `401` | Not signed in, or the token is refused | `unauthorized`, `invalid_credentials` |
| `403` | Wrong role for this endpoint | `forbidden` |
| `404` | Not found, or hidden from this caller | `not_found` |
| `409` | The request conflicts with the state of the data | `position_in_use`, `campaign_locked`, `campaign_closed`, `duplicate_application`, `schedule_not_ready` … (each file lists its own) |
| `500` | Server problem (the mock's `error` mode answers this for every request except sign-in) | `server_error` |

## Conventions

- Bodies and answers are JSON (`Content-Type: application/json`), except uploads
  (`multipart/form-data`) and CSV exports (`text/csv`, only the status is compared).
- Field names are camelCase. Ids are strings (`c-sab-2026`, `p-content`, `A01`).
- Date-times are ISO 8601 with the Vietnam offset: `2026-11-16T00:00:00+07:00`.
  A day is `YYYY-MM-DD`, a time of day is `HH:mm`.
- A list is always inside an object under a plural key (`{"campaigns": [ … ]}`), so that the
  mock's `empty` mode can answer `[]` inside it. A single item is wrapped too (`{"campaign": { … }}`).
- A paginated list takes `page` (from 1) and `pageSize` and answers `page`, `pageSize` and `total`.
- Enumerations: `status` of a campaign is `draft` or `published`; `applicationsState` is
  `not_open`, `open` or `closed`; `screening` of an application is `pending_review`,
  `shortlisted` or `rejected`; an interview `state` is `proposed`, `unassigned`, `conflict` or `confirmed`.
- The internal screening `note` of an application is never in an answer to an applicant or an interviewer.

## Every endpoint

Rows for `04`, `05` and `06` are first proposals; the owner of the file confirms or changes them
and updates this table in the same commit as the file.

| Method | Path | Roles | File |
|---|---|---|---|
| `POST` | `/api/auth/login` | public | `01-auth.md` |
| `GET` | `/api/auth/me` | any signed-in role | `01-auth.md` |
| `GET` | `/api/campaigns/current` | public | `02-campaigns.md` |
| `GET` | `/api/campaigns/:id` | public (published), executive (any) | `02-campaigns.md` |
| `GET` | `/api/campaigns` | executive | `02-campaigns.md` |
| `POST` | `/api/campaigns` | executive | `02-campaigns.md` |
| `PUT` | `/api/campaigns/:id` | executive | `02-campaigns.md` |
| `POST` | `/api/campaigns/:id/publish` | executive | `02-campaigns.md` |
| `GET` | `/api/rooms` | executive | `03-interview-setup.md` |
| `GET` | `/api/interviewers` | executive | `03-interview-setup.md` |
| `GET` | `/api/campaigns/:id/interview-setup` | executive | `03-interview-setup.md` |
| `PUT` | `/api/campaigns/:id/interview-setup` | executive | `03-interview-setup.md` |
| `GET` | `/api/campaigns/:id/slots` | applicant, executive | `03-interview-setup.md` |
| `POST` | `/api/applications` | applicant | `04-applications.md` |
| `GET` | `/api/applications` | applicant (own), executive (all) | `04-applications.md` |
| `GET` | `/api/applications/stats` | executive | `04-applications.md` |
| `GET` | `/api/applications/export` | executive | `04-applications.md` |
| `GET` | `/api/applications/:id` | applicant (own), executive, interviewer (assigned) | `04-applications.md` |
| `GET` | `/api/applications/:id/cv` | applicant (own), executive, interviewer (assigned) | `04-applications.md` |
| `PUT` | `/api/applications/:id/note` | executive | `04-applications.md` |
| `POST` | `/api/applications/:id/shortlist` | executive | `04-applications.md` |
| `POST` | `/api/applications/:id/reject` | executive | `04-applications.md` |
| `POST` | `/api/campaigns/:id/close-applications` | executive | `05-schedule.md` |
| `GET` | `/api/campaigns/:id/schedule` | executive | `05-schedule.md` |
| `POST` | `/api/campaigns/:id/schedule/generate` | executive | `05-schedule.md` |
| `PUT` | `/api/interviews/:id` | executive | `05-schedule.md` |
| `POST` | `/api/interviews/:id/resolve` | executive | `05-schedule.md` |
| `POST` | `/api/campaigns/:id/schedule/save` | executive | `05-schedule.md` |
| `GET` | `/api/campaigns/:id/schedule/export` | executive | `05-schedule.md` |
| `POST` | `/api/campaigns/:id/schedule/confirm` | executive | `05-schedule.md` |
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

1. `02-campaigns.md` creates and publishes a second campaign (`c-draft-1`); the story campaign
   `c-sab-2026` is not changed there.
2. `04-applications.md` applies and screens while `c-sab-2026` is still open.
3. `05-schedule.md` closes the applications, builds and confirms the schedule.
4. `06-assessments-results.md` runs after the confirmation.
5. Examples that need the closed or the confirmed state (apply to a closed campaign, edit a
   locked campaign) come after `05-schedule.md` (for example in `07-after-close.md`).

## Changes

Once front-end code calls an endpoint, every later change to this file gets a line here: the date,
what changed, and why.

- 2026-11-25: first version of the contract (Hải).
