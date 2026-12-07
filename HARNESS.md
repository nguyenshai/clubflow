# ClubFlow — Engineering Harness & AI Dossier (PA#5)

## 1. Team

| Full name | Student ID | Primary PA#4 / PA#5 / PA#6 ownership |
|---|---:|---|
| Nguyễn Cát Huy | 21127300 | **PA#5 lead (`HARNESS.md`, `checks/`)**; PA#4 schedule, interviews, assessments, results and notifications APIs (C8–C11, R5–R8, interviewer/applicant ownership in S4); PA#6 Interviewer & assessment/results demo flow |
| Nguyễn Sơn Hải | 24127163 | `AGENTS.md`, formatter/linter and `.github/workflows/ci.yml` gates; PA#4 Express/PostgreSQL foundation, JWT auth, campaigns and interview setup APIs (C1–C4, R1, S1–S3); system integration and Slide 2 architecture diagram |
| Châu Vũ Trung | 24127256 | **PA#4 `BACKEND.md` lead**; PA#4 applications, CV upload/storage and review APIs (C5–C7, R2–R4, S5, application/CV ownership in S4); C5–C7 browser evidence and archive packaging |

---

## 2. Automated Gates

Every automated gate configured in the repository can fail with a non-zero exit code on a real defect and runs both from the command line and in `.github/workflows/ci.yml` on `push`, `pull_request` and `workflow_dispatch`.

| Gate | Purpose | Tool | Command (from repo root) | Where it runs | Commit added | Red-run / failure evidence |
|---|---|---|---|---|---|---|
| Formatting check | Enforce consistent quote, comma and 120-column formatting on shared client code and configured feature folders | Prettier `3.10.2` (`.prettierrc.json`) | `npm --prefix client run format:check` | Local CLI & GitHub Actions (`Check formatting`) | `0a8951f` (local), `0065499` (CI) | Caught unformatted files across 22 client files when first introduced and fixed in `0a8951f` |
| Client linter | Catch undefined JSX symbols, unused variables and React Hook rule/dependency bugs across all `client/src/**/*.{js,jsx}` | ESLint `9.39.5`, `eslint-plugin-react`, `eslint-plugin-react-hooks` | `npm --prefix client run lint` | Local CLI & GitHub Actions (`Lint client`) | `0a8951f` (local), `0065499` (CI) | Verified fail-capable in `0a8951f` via an intentional unused-variable probe (exited non-zero before reverting probe; recorded in `AI-LOG.md`) |
| Client unit tests | Verify pure validation, formatting, application progress, URL query state, schedule conflict helpers and assessment validation | Node.js built-in test runner (`node --test`) | `npm --prefix client test` | Local CLI & GitHub Actions (`Test client`) | PA#3 (`3154407` et al.), CI in `0065499` | 58 unit tests across `client/src/**/*.test.js` |
| Mock contract & mode tests | Verify PA#3 contract routes, C5–C7 flows and `normal` / `slow` / `error` / `empty` mock modes without external packages | Node.js built-in test runner (`node --test`) | `node --test "mock/tests/**/*.test.mjs"` | Local CLI & GitHub Actions (`Test mock`) | PA#3 (`27e6eca`, `1e5a520`), CI in `0065499` | Caught omitted-`departments` position deletion and non-ASCII CV header crash (`27e6eca`), and `N07` notification sequence mismatch (`27bff9c`) |
| Schema migration & idempotent seed | Prove `server/db/schema.sql` applies cleanly on an empty PostgreSQL 17 database and `npm run seed` produces identical state when run twice | `pg` against disposable `postgres:17` | `npm --prefix server run migrate` then `npm --prefix server run seed` twice | Local CLI (with `DATABASE_URL` + `JWT_SECRET`) & GitHub Actions (`Migrate and seed the disposable database`) | `58d9ef6` (CLI), `0065499` (CI) | Verified on throwaway PostgreSQL 17 container (`6437733`, `7acfa3e`) and configured as a service health-checked gate in `.github/workflows/ci.yml` |
| Server HTTP & security tests | Enforce R1–R8 business rules, S1–S5 security checks, error shape, JWT verification and migration idempotency over real HTTP requests | Node.js built-in test runner (`node --test`) + Express `listen(0)` + `fetch` | `npm --prefix server test` | Local CLI (offline tests plus PostgreSQL-backed tests with `DATABASE_URL` + `JWT_SECRET`) & GitHub Actions (`Test server`, using the PostgreSQL 17 service) | `58d9ef6`, `73f5555`, `9834b80`, `3052fa8`, `5578ce9`; CI in `0065499` | Test-first red commits committed before implementation (`73f5555` -> `dd58842`, `9834b80` -> `7d1ae95`, `3052fa8` -> `7acfa3e`, `5578ce9` -> `d359fa3`) |
| Applications API integration tests | Verify real HTTP application flows, database persistence, ownership, upload refusal and schedule locks against a fresh seed | Node.js built-in test runner + Express + PostgreSQL 17 | `npm --prefix server run test:integration` | Local CLI with a fresh disposable `TEST_DATABASE_URL`; GitHub Actions (`application-integration`, isolated PostgreSQL 17 service) | Integration suite in `server/integration/applications.integration.js` | Runs in its own CI job/database so the preceding server unit suite cannot leave mutated seed state |
| Client production build | Ensure Vite compiles and bundles all routes and assets without unresolved imports or build errors | Vite `5.4.11` | `npm --prefix client run build` | Local CLI & GitHub Actions (`Build client`) | PA#3, CI in `0065499` | Caught stale import paths when `utils/format.js` was consolidated into `lib/format.js` (`0d81a40`, `0319b1a`) |

### Scope and Historical Limits of CI

- **PA#2 and PA#3 had no GitHub Actions workflow.** During PA#2 (static HTML/Bootstrap) and PA#3 (React front end + Node mock), verification ran locally via W3C Nu Html Checker (`vnu 26.11.28`), `node --test`, `contract-check.mjs` and browser viewport scripts. We do not claim remote CI runs for PA#2 or PA#3.
- **GitHub Actions CI was added on 2026-12-04 (`0065499`).** Remote workflow runs in `checks/ci-runs.png` reflect pushes and pull requests from PA#4/PA#5 onward once branches are pushed to GitHub.
- **Local gate capture (`checks/gates-final.txt`).** Formatting, lint, client tests, mock tests and the client build run offline. PostgreSQL-backed server tests and `npm --prefix server run migrate` / double `npm --prefix server run seed` require a disposable PostgreSQL 17 instance via `DATABASE_URL` (and `JWT_SECRET` for server tests); GitHub Actions supplies these through its `postgres:17` service container, as should the integration machine before tagging `final`.

---

## 3. Running Every Gate from a Fresh Copy

Prerequisites: **Node.js 22+** (tested on Node 22 in CI and Node 24 locally) and a disposable **PostgreSQL 17** database for the migration/seed gate.

From a clean checkout of the repository root (on Windows, clone with `git clone -c core.autocrlf=false <repo>` so Prettier's default `lf` line-ending check matches Linux CI):

```powershell
# 1. Clean dependency installation (no install scripts on server)
npm --prefix client ci
npm --prefix server ci --ignore-scripts

# 2. Static checks: formatting and linting
npm --prefix client run format:check
npm --prefix client run lint

# 3. Automated suites that do not require PostgreSQL
npm --prefix client test
node --test "mock/tests/**/*.test.mjs"

# 4. PostgreSQL schema migration and double-seed idempotency check
$env:DATABASE_URL = "postgres://clubflow:clubflow@localhost:5432/clubflow_ci"
$env:JWT_SECRET = "local-check-only-not-a-real-secret"
$env:UPLOAD_DIR = Join-Path ([System.IO.Path]::GetTempPath()) ("clubflow-server-" + [guid]::NewGuid())
npm --prefix server run migrate
npm --prefix server run seed
npm --prefix server run seed
# The seed includes A01–A12 and writes their demo PDFs under UPLOAD_DIR (default: server/uploads).
npm --prefix server test

# Use a second, empty disposable database and a separate scratch upload directory.
# Replace the example upload paths with fresh directories on your machine.
$env:DATABASE_URL = "postgres://clubflow:clubflow@localhost:5432/clubflow_integration"
$env:UPLOAD_DIR = Join-Path ([System.IO.Path]::GetTempPath()) ("clubflow-integration-" + [guid]::NewGuid())
npm --prefix server run migrate
npm --prefix server run seed
npm --prefix server run seed
$env:TEST_DATABASE_URL = $env:DATABASE_URL
npm --prefix server run test:integration

# 5. Production client bundle verification
npm --prefix client run build
```

The [ClubFlow Actions history](https://github.com/nguyenshai/clubflow/actions) shows real gate runs,
including the failed [run 13](https://github.com/nguyenshai/clubflow/actions/runs/47740348306)
and the successful [run 16](https://github.com/nguyenshai/clubflow/actions/runs/47740661002).
The correction `28504a6` moved the application integration suite to a clean database in a separate job.

For manual PA#4 contract verification, stop the server, reset a disposable database with
`npm --prefix server run seed`, and start it with `npm --prefix server start` before each file.
The checker is supplied with the course materials outside the repository:

```powershell
node <path-to-contract-check.mjs> --base http://localhost:3001 --repo . --only <file>.md
```

---

## 4. `AGENTS.md` Timeline

The assistant rules file at [AGENTS.md](./AGENTS.md) evolved across all four implementation milestones as the stack and failure modes changed:

| Date | Commit | Milestone | Summary of rule changes and reason |
|---|---|---|---|
| 2026-11-06 | `3f23256` | PA#2 | Created initial `AGENTS.md` for the three-screen static HTML + Bootstrap 5 prototype: mobile-first 360/768/1280 px breakpoints, semantic landmarks, 44 px minimum touch targets at 360 px, `table-responsive` wrappers, brief "Fix these" checklist, and zero-JavaScript W3C validation rules. |
| 2026-11-29 | `ec34770` | PA#3 | Rewrote `AGENTS.md` when moving `PA2` to its own branch and starting the React 18 + Vite front end: introduced contract-first development (`docs/api/` + four-mode `mock/server.mjs`), relative `/api/...` fetch boundary (`client/src/api/client.js`), `DataState` loading/error/empty handling, `react-hook-form` scope for C5, feature-folder ownership, and strict `git diff -- docs/api mock` review after every assistant edit. |
| 2026-11-30 | `0d81a40` | PA#3 | Updated PA#3 module paths (`useDebouncedValue`, `lib/format.js`, feature `routes.jsx` arrays) after integrating all three members' C1–C11 screens and removing unreferenced legacy helpers. |
| 2026-12-03 | `0319b1a` | PA#4 | Added the `# ClubFlow — PA#4 Express server` section and updated document locations (`docs/design/`, `docs/team/architecture.md`, `docs/plans/`, `docs/evidence/`): mandated contract-first commits, red-before-green HTTP tests named with rule/flaw IDs (`R1`–`R8`, `S1`–`S5`), `DATABASE_URL`-only parameterized queries, allowlisted sort/filter fields, JWT-derived roles, `UPLOAD_DIR` outside `server/src/`, no fallback for `JWT_SECRET`, and `git diff -- docs/api server/test` verification. |
| 2026-12-04 | `598a9c3` | PA#5 | Added `# ClubFlow — PA#5 gates` documenting the exact root commands and `.github/workflows/ci.yml` parity, plus `## Rules added from earlier incidents` codifying two concrete defect patterns from PA#3 (`27e6eca`) and PA#4 (`148c0d1`). |

---

## 5. Self-Review: Concrete Incidents Across Milestones

The four incidents below are drawn directly from repository commits, test suites and `AI-LOG.md` across **PA#3** and **PA#4** (no synthetic defects were staged for PA#5):

### Incident 1 — Omitted `departments` wiped stored positions & non-ASCII CV filename crashed the mock (PA#3)

- **Wrong output:** In the PA#3 mock's `PUT /api/campaigns/:id` handler, updating campaign metadata when `departments` was omitted treated the missing property like `[]` and deleted existing positions (breaking references from applications and interview setups). In the same integration pass, uploading or serving a CV with Vietnamese characters in `fileName` wrote raw UTF-8 into `Content-Disposition`, causing Node's `http` server to throw `ERR_INVALID_CHAR`.
- **Check that caught it:** Automated mock integrity tests (`mock/tests/mock-integrity.test.mjs` run with `node --test`).
- **Fix commits:** `27e6eca` (`fix(mock): CV name cannot crash the mock; new campaign becomes current; keep positions and chosen slots`, 2026-11-27) and contract update `bbc8606` (requiring `departments` on full replacement `PUT` and ASCII fallback + RFC 5987 `filename*` encoding).
- **Rule added afterward:** Added to `AGENTS.md` in `598a9c3`: *"For replacement updates with child collections, distinguish an omitted field from an explicitly empty list before deleting stored children; cover both cases in tests."*

### Incident 2 — Notification ID sequence mismatch (`N03` vs `N07`) in `06-assessments-results.md` (PA#3)

- **Wrong output:** When drafting the C11 notification example in `docs/api/06-assessments-results.md`, the assistant wrote `N03` as the ID of Student A's `result_published` notification for `A01`, overlooking that `POST /api/schedule/confirm` in `05-schedule.md` confirms 6 shortlisted interviews (`I01`–`I06`) and creates 6 `schedule_confirmed` notifications (`N01`–`N06`) before any result is published.
- **Check that caught it:** Automated mock assessment/notification tests (`mock/tests/assessments.test.mjs`, `1e5a520`) running the full confirm-then-publish flow against `mock/routes/schedule.mjs` and `mock/routes/assessments.mjs`.
- **Fix commit:** `27bff9c` (`docs(api): fix notification id N07 after 6 confirmed interviews in 06-assessments-results.md`, 2026-11-30).
- **Why no new rule was needed:** `AGENTS.md` already required every count and ID in contract examples to match sequential execution on a fresh mock/server; committing the contract fix before building the C10–C11 React screens kept client and mock aligned.

### Incident 3 — Unnamed `<section>` warning and undersized 360 px standalone links (PA#3)

- **Wrong output:** On `/apply/:positionId`, the duplicate-application card rendered an HTML `<section>` without an accessible heading/region label, and several standalone navigation links rendered at ~38–40 px height instead of the 44 px minimum touch target at 360 px width.
- **Check that caught it:** Local W3C Nu Html Checker (`vnu 26.11.28`) on rendered DOM snapshots and automated 360/768/1280 px viewport checks across all 17 routes.
- **Fix commits:** `cb07eee` (`Finalize PA3 audit and responsive fixes`, 2026-11-30) and `0b3225a` (`Fix duplicate application semantics and verify PA3 routes`, 2026-11-30).
- **Why no new rule was needed:** Both constraints were already explicit in `AGENTS.md` (*"Buttons and stand-alone links at least 44 px tall at 360 px"* and landmark/heading rules); the audit caught places where component markup drifted from the existing rule.

### Incident 4 — SQL test double `DELETE` falling through to a `SELECT` handler (PA#4)

- **Wrong output:** During PA#4 campaign creation/replacement testing (`server/test/campaign-write.test.js`), an early test-pool query handler matched table substrings without branching on the SQL operation first, allowing a `DELETE` query to fall through into a `SELECT` handler and leave stale child rows unverified.
- **Check that caught it:** Automated HTTP state assertions in `node --test test/campaign-write.test.js` verifying retained campaign-scoped departments and positions after `PUT /api/campaigns/:id`.
- **Fix commit:** `148c0d1` (`feat: add campaign draft create and update APIs`, 2026-12-04).
- **Rule added afterward:** Added to `AGENTS.md` in `598a9c3`: *"In database test doubles, dispatch by the SQL operation and assert the stored result. A `DELETE` must not fall through to a `SELECT` handler, as happened in the PA#4 campaign-write tests."* This rule was directly applied in `server/test/helpers/schedule-test-pool.js` (`5578ce9`), which switches on the leading SQL keyword (`BEGIN`/`COMMIT`/`ROLLBACK`/`SELECT`/`DELETE`/`INSERT`/`UPDATE`) and throws on any unhandled query.

---

## 6. Human Gates

The team keeps the following high-impact or irreversible operations under explicit human control rather than delegating them autonomously to an AI assistant:

1. **Secret generation and local `.env` configuration:** Each developer sets their own local `DATABASE_URL` and `JWT_SECRET` outside Git; `.gitignore` blocks `.env` files, `server/src/config.js` refuses startup when `JWT_SECRET` is empty, and `server/.env.example` holds placeholders only.
2. **Database resets and live PostgreSQL verification:** Running destructive `seed` / schema resets against a live database container and inspecting schema tables in `psql` are executed deliberately by the member running integration checks (`6437733`, `7acfa3e`, and pre-submission integration).
3. **Cross-branch merges, pushes to `main`, and final release tagging:** Each member works on their own branch (`hai-*`, `trung`, `huy`), reviews `git diff -- docs/api mock server/test` by hand after assistant tasks, and coordinates before touching shared foundation files (`server/src/app.js`, `server/db/schema.sql`) or merging into `main`. Creating the `final` Git tag is reserved for team sign-off after all gates pass on a clean clone.
4. **Irreversible domain transitions during live demos:** Publishing a campaign (`POST /api/campaigns/:id/publish`), closing applications (`POST /api/campaigns/:id/close`), confirming an interview schedule (`POST /api/schedule/confirm`, which locks campaign, setup, screening and schedule per BR-14), and publishing applicant results (`POST /api/applications/:id/result/publish`) use explicit confirmation UI (`ConfirmButton`) and human verification during the PA#6 walkthrough.
5. **Final archive inspection and Classroom submission:** Before uploading `21127300-24127163-24127256_<score>.zip`, a team member manually verifies `git status`, `.git/`, `client/dist/`, absence of `node_modules/`, `.env` and uploaded CVs, and confirms the self-assessment score matches the filename.

---

## 7. What We Would Change

If we started ClubFlow again from PA#2, we would make three concrete changes to our harness:

1. **Wire Prettier, ESLint, `.gitattributes` (`* text=auto eol=lf`) and GitHub Actions on day one of PA#3 instead of PA#5.** Adding `.github/workflows/ci.yml` (`0065499`) and Prettier (`0a8951f`) late meant formatting check globs in `client/package.json` initially covered only shared and Hải-owned folders to avoid noisy cross-branch conflicts on teammates' in-flight branches, and Windows checkouts with `core.autocrlf=true` converted LF files to CRLF until `core.autocrlf=false` was set; starting with `.gitattributes` and one repo-wide formatter/linter pre-push gate before splitting feature branches would enforce uniform style across `applications`, `schedule` and `assessments` on every OS from the first commit.
2. **Share a single disposable PostgreSQL test harness across all three PA#4 branches before writing module tests.** Because some developer machines run Windows without local Docker/PostgreSQL while others use a throwaway Docker `postgres:17` container, each branch maintained SQL test doubles alongside PostgreSQL migrations. Agreeing on one shared test-pool helper (strictly verb-dispatched) plus early branch pushes to trigger GitHub Actions' `postgres:17` service container would catch SQL dialect or column-name drift across `campaigns`, `applications` and `schedule` immediately.
3. **Automate sequential vs. per-file `contract-check` runs in CI.** Having CI boot the seeded Express server and run `contract-check` automatically on every pull request would turn manual contract verification into a continuous merge gate alongside unit and HTTP rule tests.
