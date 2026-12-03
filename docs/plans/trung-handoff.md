# Handoff: `trung-work` (2026-12-01)

For the next session, and for teammates whose code this branch depends on.

> **03/12/2026:** documents moved since this was written: `docs/structure.md` → `docs/team/architecture.md`, `TEAM-DECISIONS.md` → `docs/team/decisions.md`, `data-story.md`, `ui.md` and `flows/` → `docs/design/`, this file → `docs/plans/`. Paths below are as they were on 2026-12-01.

Owner: Châu Vũ Trung. Plan: `docs/.instruction/PA4-PA6-work-plan.docx` (Vietnamese, untracked).

## 1. Where things are

All paths are under `D:\School\WAD\Project\`.

| Folder | State | Use |
|---|---|---|
| `clubflow-merged\` | branch `trung-work`, head `147d47a`, 17 ahead of `origin/main` (`0b3225a`), 0 behind. Not pushed. | **Work here** |
| `clubflow\` | old branch `trung`, head `1d7c715`, uncommitted `AI-LOG.md` | Reference: the old all-in-one work |
| `_archive\clubflow-trung-2026-12-01\` | full copy of `clubflow\` at the same head, taken before the clone | Backup. Contains `server/.env`: do not share it |

The three folders are on one computer. Much of the old work may not be on GitHub: local `trung` was 114 commits ahead of `origin/trung`.

Uncommitted in `clubflow-merged\`: `docs/.instruction/` and this file.

## 2. What happened

1. Archived `clubflow\`, cloned GitHub's `main`, and first merged all of `trung` into the clone.
2. The user then chose a fresh work branch holding **only their part of the plan**, with no stand-in for teammates' code.
3. `trung-work` was reset to `origin/main`. The applications contract change was committed, then the applications commits were cherry-picked in their original order.

## 3. Scope (from the plan)

Trung: applications API (C5–C7), CV storage and reading, upload checks, R2–R4, S5, application and CV ownership in S4, `BACKEND.md` lead, evidence for C5–C7 and the applicant and executive parts of the video.

Hải: server architecture, configuration, schema and seed, sign-in and roles, campaigns and interview setup (C1–C4), S1–S3, rules files and CI.
Huy: schedule, interviews, assessments, results and notifications (C8–C11), R5–R8, interviewer ownership in S4, `HARNESS.md`.

Plan dates: Hải's base 02/12 20:00; Trung's applications part 03/12 22:00; `BACKEND.md` content 06/12 20:00; submission 07/12, aim for 18:00 (hard limit 22:00).

## 4. `docs/` on this branch

| File | State on `trung-work` | In old `trung` |
|---|---|---|
| `api/04-applications.md` | **Updated** (commit `78f2f5a`) | same |
| `api/README.md` | as on `main` | updated: seed per file, JWT, PA#4 server |
| `api/01-auth.md`, `api/03-interview-setup.md` | as on `main` | same |
| `api/02-campaigns.md` | as on `main` | 2 added lines |
| `api/05-schedule.md`, `06-assessments-results.md`, `07-after-confirm.md` | as on `main` | updated for the PA#4 server |
| `data-story.md`, `structure.md`, `ui.md`, `flows/c7-application-review.md` | as on `main` | updated |
| `flows/c5-apply.md`, `flows/c6-my-applications.md` | as on `main` | same |
| `superpowers/` (Docker hosting plan and spec) | absent | present; left out because the plan says not to deploy |

The old branch's `AGENTS.md` (not the one on this branch) assigns contract files: 01–03 Hải, 04 Trung, 05–07 Huy. Agree changes outside 04 with the owner.

Changes in `04-applications.md` (each has a line in its `## Changes`):

- The seed puts an internal screening note on `A01`.
- The CV check reads the first bytes (`%PDF-`) and the size; the file name and declared type are not trusted. The server makes up the stored name.
- The file starts from a fresh seed and leaves no state for `05-schedule.md`.

The PA#3 mock was not changed, and its tests were not run on this branch. The old change to `flows/c7-application-review.md` renames the route `/review` to `/executive/applications`. It was not carried over; check which path the client on `main` uses before changing the document.

## 5. Code on this branch

All under `server/`:

- `src/routes/applications.js`, `src/data/applications.js`
- `src/services/`: `application-rules.js`, `files.js`, `list-query.js`, `csv.js`, `time.js`
- `src/middleware/upload.js`
- Tests: `r2-apply`, `r3-duplicate`, `r4-decision`, `s1-list`, `s1-paging-params`, `s4-ownership`, `s5-upload`, `s5-filename` (`.test.js`), and `fixtures/html-as-pdf/cv.pdf`

**It does not run on its own.** There is no `package.json`, app, database or sign-in on this branch.

The only code change from the old final version is in `routes/applications.js`: the two uses of `rejectNul` (import and route) are gone, because the NUL check is S1 (Hải's).

## 6. What Hải's base must provide

Names and behaviour come from the old base. To read any of it: `git show 1d7c715:server/src/<file>` in `clubflow\` or the archive.

| Needed | Behaviour the applications code expects |
|---|---|
| `src/errors.js` | `check(fields)`, `invalid`, `notFound`, `forbidden`, `conflict(code, message, details)` |
| `src/data/pool.js` | `pool`; `tx(fn)` runs `fn(client)` in one transaction |
| `src/middleware/auth.js` | `requireRole(roles)` sets `req.user` = `{ id, role, name }`; 401 or 403 |
| `src/validate.js` | `bodyOf(req)` returns the JSON body, or `{}` |
| `src/data/campaigns.js` | `activeCampaignId()`: the open campaign, else the non-draft one that opened last, else `null` |
| `src/data/setup.js` | `findSetup(campaignId)`: `{ interviewDate, windowStart, windowEnd, slotDuration, … }` or `null` |
| `src/services/slots.js` | `slotsOf(setup)`: `[{ id: 's-0900', start, end }]` |
| `src/data/schedule-state.js` | `isConfirmed(campaignId, db)` |
| `src/config.js` | `config.uploadDir` (from `UPLOAD_DIR`) |
| `src/app.js` | exports `createApp()`; mounts `applicationRoutes` under `/api`; ends with the shared error handler |
| Error handler | one shape `{ error: { code, message, fields, details } }`; Multer `LIMIT_FILE_SIZE` → 400 `VALIDATION`, `fields.cv` = "The CV must be a PDF of at most 5 MB." |
| `package.json` | includes `multer` (old version `2.5.0`, with `express` `5.3.0`, `pg` `8.23.1`) |
| Database | `applications` (unique `(applicant_id, position_id)`), sequence `application_no`; queries also join `positions`, `departments`, `campaigns`, `schedules`, `interviews`, `rooms`, `users` |
| `db/seed.js` | exports `seed()`; demo accounts; `c-2026` open with its setup; `A01`–`A12` with a note and a CV file for `A01`; the `s4-ownership` test also reads `db/seed-data/applications.json` |
| `test/helpers.js` | `startServer`, `endPool`, `assertError`, `applicationForm`, `pdfBytes`; the last two exist only for applications tests |

Column names are in `git show 1d7c715:server/db/schema.sql`.

Also tell Hải to add the NUL check. The old version is commit `0957ec5` (middleware, `app.js`, and the two lines in `routes/applications.js`; the multipart route needs it after `cvUpload`). Its test is `server/test/s1-nul.test.js`.

`test/helpers.js` was not carried over: agree who commits it.

## 7. What was verified

On 2026-12-01, in a temporary copy: the old server base (`1d7c715`) with this branch's `server/` and `docs/api/` files laid over it, on a throwaway PostgreSQL 17 container.

- The 8 applications test files: **23 passed, 0 failed**.
- `contract-check.mjs --only 04-applications.md` on a fresh seed: **26/26 examples, 0 FAIL**. This also needed the old `docs/api/README.md` and `BACKEND.md` (the checker reads demo accounts from `BACKEND.md` or `FRONTEND.md`).

**Not verified:** Hải's new base (it is not on this branch); the old "(red)" commits, which cannot run here without a base; C5–C7 in a browser; the mock; the client build.

## 8. Left to do

1. Send section 6 to Hải.
2. When Hải's base is in `main`, bring it into `trung-work` with a merge, run the tests and the contract check on a freshly seeded server, and put `rejectNul` back if Hải provides it.
3. `AI-LOG.md` is as on `main`. The plan requires an entry per assistant task under `## PA#4`, so entries are missing for the applications work and for this rebuild. Old entries (including uncommitted ones) are in `clubflow\AI-LOG.md`; copy only what applies, since they also cover teammates' areas. Do not edit PA2 or PA3 entries.
4. Add your part of `brief.md`.
5. Write `BACKEND.md` with schema facts from Hải and schedule facts from Huy. The old one describes the whole old server, so do not copy it as it is.
6. Check C5–C7 in the browser on the real server, including the C5 and C7 cases that `SELF_ASSESSMENT_REPORT.md` lists as unconfirmed. The old client changes were left out, including the C5–C7 refactor and the fix that shows the server's reason on 403 and 404 (`cb1746e`).
7. Push when ready (`git push -u origin trung-work`). The member pushes and merges; the assistant does not.

## 9. For the next session

- **Setup:** `clubflow-merged\` has none of the old ignored files (`server/.env`, `node_modules/`, `.claude/`, `.superpowers/`).
- **Rules:** `AGENTS.md` here is `main`'s version, not the old rewrite. From the plan: contract first, then a failing test, then code. Never edit a test to make it pass. Stay inside section 3 and ask before adding anything else.
- **Memory:** saved notes are tied to the `clubflow` folder path, so a session opened in `clubflow-merged\` may not load them. This file carries the scope decision.
- **History:** replayed commits keep their original author dates (30/11 and 01/12); their commit dates and the contract commit are from the rebuild. Do not describe the "(red)" runs as repeated on this branch.
