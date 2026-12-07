# ClubFlow PA#3 self-assessment

**Proposed total: 87 / 100.** This is a conservative team self-assessment, not a predicted
lecturer's grade. Evidence points to repository files, automated checks, and the production-preview
walkthrough.

| # | Criterion | Marks | Evidence and basis |
|---|---|---:|---|
| 1 | The whole main flow, in React | 21 / 25 | `FRONTEND.md` records the implemented C1–C11 routes. C1–C7 were browser-walked through campaign draft creation/edit/preview, setup save, a validated PDF application, applicant detail, and executive note/reject; C8–C11 were walked through schedule confirmation, six assessments, six published results, and applicant notifications. In a fresh normal mock, the Executive closed `c-2026`, saved a valid new draft, published it successfully, and verified the closed/open statuses in the campaign list and the new campaign on the public page. A separate publish attempt while the old campaign remained open returned the expected 409. |
| 2 | Routing, sign-in and shared state | 9 / 10 | `client/src/routes/routeTable.js`, `client/src/auth/AuthContext.jsx`, and the route table in `FRONTEND.md`; Executive, Applicant and Interviewer sign-ins and role-specific routes were checked, the review CTA reached `/executive/schedule`, an unknown path showed not-found, and the Executive was denied `/interviews`. All documented routes rendered at the three checked widths. |
| 3 | Data from the API | 7 / 10 | Client and mock tests cover loading/error/empty behavior and all four mock modes. All 17 documented routes were loaded in normal, slow, error and empty modes; slow-mode review-list and drawer loading were explicitly observed. Retry recovery was verified on the interview screen and review drawer after restoring normal mode, but was not clicked on every data route. |
| 4 | Forms | 9 / 10 | Browser checks covered campaign draft save/edit/preview, successful publication after closing the active campaign and the expected publish conflict, interview setup save, invalid and successful application submission with a PDF, executive note save and rejection, plus the previously recorded schedule, assessment and result flows. |
| 5 | The contract and the mock | 14 / 15 | `docs/api/README.md` and `docs/api/01-*.md`–`07-*.md`; the supplied checker passed 104/104 examples with 0 FAIL and examples for 36/36 endpoints. The mock test suite passed 114/114 and covers normal, slow, error and empty modes. |
| 6 | Responsive, semantic, valid | 5 / 5 | All 17 concrete route paths were checked at 360, 768 and 1280 px in the production preview (51 checks): all rendered a main heading, none had horizontal overflow, and visible buttons/links measured at least 44 px at 360 px. A DOM scan found no missing landmarks, extra/missing h1, skipped heading levels, unlabeled inputs or unnamed controls. A locally hosted Nu Html Checker (vnu 26.11.28) checked rendered snapshots for all 17 routes with no errors or warnings; the full application form and duplicate-application state also passed after correcting the latter's unnamed section. |
| 7 | The brief and the rules file | 9 / 10 | `brief.md` contains the PA#3 prompts and `AGENTS.md` records the React, contract, mock-mode, accessibility and verification constraints. |
| 8 | AI-LOG.md | 9 / 10 | `AI-LOG.md` has PA#3 entries by member, records issues caught by checks and changes requested, and now includes the integration and final verification. |
| 9 | Commit history | 4 / 5 | `git log` retains separate contract, mock, client and merge commits; the integration fixes and final documentation are grouped into one closing change rather than one commit per individual check. |
|   | **Total** | **87 / 100** | |

## What remains

- Repeat every C5/C7 browser interaction listed in `FRONTEND.md`; automated tests cover the cases
  not repeated in the final walkthrough.
- Click Retry on every individual data route; recovery was directly verified on representative
  routes, while all 17 routes were checked for their normal, slow, error and empty-mode states.
- The hand-in archive is named `21127300-24127163-24127256_87.zip`; it is created outside the
  repository so it does not contain itself.

# ClubFlow PA#4 self-assessment

**Assessment date: 2026-12-07. Proposed total: 89 / 100.** This is the team's estimate against the PA#4 rubric for the verified submission branch.

| # | Criterion | Marks | Evidence and basis |
|---|---|---:|---|
| 1 | The contract, served | 14 / 15 | All seven numbered files passed independently on the same Express/PostgreSQL database, resetting it and restarting Express before each file. The supplied checker passed 130/130 examples with 0 failures. See `docs/evidence/2026-12-07-express-contract.txt`. The standard checker reports value differences as notes, and malformed input checks are representative. |
| 2 | The rules R1–R8 | 14 / 15 | `server/test/` covers R1 and R5–R8; `server/integration/applications.integration.js` covers R2–R4. The fresh-checkout Express suite passed 104/104 and PostgreSQL applications integration passed 7/7. Representative API requests and state requirements are in `BACKEND.md` Appendix A. |
| 3 | The whole flow on the real API | 6 / 10 | The PA6 recording shows the real-server browser flow from the published campaign and sign-in through the published applicant result, with reloads for setup, schedule, and result. The R1, R7 and S4 refusal checks are recorded in `AI-LOG.md`. Full server-restart persistence and secret rotation were outside that recording. |
| 4 | Structure, database and seed | 5 / 5 | `server/src/` separates routes, middleware, data and services; `server/db/schema.sql` and the migration test keep schema in the repository. `server/test/seed.test.js` verifies that reseeding restores the database after application and scheduling changes and removes the discarded CV while preserving unrelated files. The same-database contract run verifies reset between files. |
| 5 | Sign-in, JWT and roles | 9 / 10 | `server/test/auth.test.js`, `server/test/config.test.js` and `server/test/s4-schedule-assessments.test.js` cover JWT verification, expiry, roles and authentication failures; `BACKEND.md` §7 explains the client's localStorage choice and sign-out. The offline Docker audit of the preceding build confirmed that a server restart preserved an edited note and rejected the old token with HTTP 401 after JWT secret rotation. A complete browser route walk after rotation remains unverified. |
| 6 | The five security flaws S1–S5 | 14 / 15 | The named S1–S5 tests in `server/test/` and `server/integration/applications.integration.js` cover parameterized search, startup without a JWT secret, arbitrary-origin CORS, ownership/note privacy and refused uploads. One point is withheld because the full rubric request matrix was not repeated manually against a fresh server. |
| 7 | Tests | 9 / 10 | The fresh-checkout server suite passed 104/104 and application integration passed 7/7. Rule-specific red-test commits precede their implementations, including `73f5555` → `dd58842` (R1), `2298adc` → `3d3de51` (R3), and `5578ce9` → `d359fa3` (R5–R8/S4). The final integrated application evidence also includes later integration checks added after the API implementation. |
| 8 | The brief and the rules file | 5 / 5 | `brief.md` preserves the earlier PA3 history and records PA4 tasks in Task/Prompt form. `AGENTS.md` states the current Express/PostgreSQL stack, test-first rules and security constraints. |
| 9 | AI-LOG.md | 9 / 10 | `AI-LOG.md` has dated PA4/PA5/PA6 task records across all three members, with tools, requests, concrete changes and checks. Earlier PA3 content was retained. |
| 10 | Commit history | 4 / 5 | `git log --all` shows separate red tests and implementation commits across the modules. The final integration/documentation work is grouped into a closing commit (`0524151`) rather than split into one commit per rule. The follow-up keeps contract (`27e6e11`), regression (`09e5e28`) and seed implementation (`28a683a`) in separate commits. |
|   | **Total** | **89 / 100** | |

# ClubFlow PA#5 self-assessment

**Assessment date: 2026-12-07. Proposed total: 87 / 100.** This is a team estimate against the
PA#5 rubric, not a predicted lecturer's grade.

| # | Criterion | Marks | Evidence and basis |
|---|---|---:|---|
| 1 | The rules file and how it changed | 14 / 15 | `AGENTS.md` and `HARNESS.md` §4 trace the rules from PA2 through PA5, including rules grounded in the PA3 replacement-update incident and PA4 SQL test-double incident. The history includes `0a8951f`, `0065499` and `598a9c3`. |
| 2 | Gates that run and can fail | 19 / 25 | `client/package.json`, `server/package.json` and `.github/workflows/ci.yml` provide formatting, lint, test, database and build gates; `HARNESS.md` names failure evidence and the successful GitHub Actions run linked from `AI-LOG.md`. `checks/gates-final.txt` contains the fresh-checkout run for the verified application commit. `checks/ci-runs.png` shows real successful and failed runs, including successful main run #16. Remote Actions has evidence for main at `28504a6`. The newer local application commit has local gate evidence. |
| 3 | Self-review: what the harness caught | 24 / 25 | `HARNESS.md` §5 gives four traceable incidents across PA3 and PA4, their checks, fix commits (`27e6eca`, `27bff9c`, `cb07eee`/`0b3225a`, `148c0d1`) and resulting rules or reasons no new rule was needed. |
| 4 | AI-LOG.md for the whole project | 18 / 20 | The root `AI-LOG.md` contains dated entries from PA2 through PA6 for Hải, Trung and Huy; `Changed` and `Rejected` record concrete work, and earlier milestone content remains intact. Some final integration evidence was appended in the closing task rather than recorded during each earlier step. |
| 5 | Human gates | 8 / 10 | `HARNESS.md` §6 names database resets, merges/pushes, irreversible schedule/result transitions, secrets and submission as human-controlled steps, with supporting project rules and log entries. Some items are assigned to a role such as “the member running integration” rather than naming a person for every individual action. |
| 6 | Commit history of the harness | 4 / 5 | Separate commits record formatter/linter setup, CI, rules updates, and the harness dossier (`0a8951f`, `0065499`, `598a9c3`, `7b9bf68`). Some related harness outputs were committed together. The closing evidence commit packages the local gate transcript and the hosted CI screenshot. The latest hosted run in that screenshot is from earlier repository history. |
|   | **Total** | **87 / 100** | |

## What remains for submission

- Review the recorded contract and browser checks. Secret rotation and server-restart persistence remain available as additional live demo checks.
- The PA5 archive includes the `final` tag. The gate transcript names the application commit tested before the evidence-only commit.
- Upload the separate archives to their matching assignments. PA4 claims 89 and PA5 claims 87.
