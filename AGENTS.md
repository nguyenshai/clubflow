# ClubFlow — rules for the assistant

ClubFlow (CSC13008): recruitment for a student club, steps C1–C11, three roles (Executive, Applicant, Interviewer).
`client/` is the React front end (PA#3), `mock/` the PA#3 mock, `server/` the Express server (PA#4); all three follow the contract in `docs/api/`.
The PA#2 static prototype and its rules are on the `PA2` branch.

## Documents

- Root, names fixed by the rubrics: `AGENTS.md`, `AI-LOG.md`, `brief.md`, `FRONTEND.md`, `BACKEND.md`, `HARNESS.md`, `SELF_ASSESSMENT_REPORT.md`, `checks/`. Do not rename or move them.
- `docs/api/` the contract; `docs/design/` data story, UI guide, screen flows; `docs/team/` decisions and repository structure (`architecture.md`); `docs/plans/` plans and handoffs (dated names); `docs/evidence/` records of checks.
- A new plan goes in `docs/plans/`, never in `docs/superpowers/`. Do not add a document at the root unless a rubric asks for it.
- `docs/.instruction/` is course material and is not committed. In `AI-LOG.md` and `brief.md`, never change an entry of an earlier milestone.

# ClubFlow — PA#3 React front end

React app in `client/` (CSC13008). The whole main flow, steps C1–C11, for the three roles (Executive, Applicant, Interviewer).
The thing to follow is the contract in `docs/api/`; the mock in `mock/` answers exactly as the contract says; the PA#4 Express server will replace the mock without the front end changing.
The flow and the "Fix these" list come from the ClubFlow final project brief and the PA#3 rubric.

## Stack

- React 18 with Vite, in `client/`. React Router (`BrowserRouter`). Bootstrap 5, imported from npm into the build. No other JavaScript framework (no Next.js, no Remix).
- The C5 application form uses `react-hook-form`, as agreed in `docs/team/decisions.md` section 6; the C3 and C4 forms use React state. A new form library or other dependency needs a team decision first: ask, do not add it.
- Node's built-in modules only in `mock/` (no `npm install` there).
- Where things go: `client/src/api/client.js` (the only place that calls `fetch`); route registration in `client/src/app/routes.jsx`; auth context and role guard in `auth/`; shared UI in `components/`; feature screens in `features/<name>/` with their `routes.jsx`; shared hooks in `hooks/` (`useApi`, `useDebouncedValue`, `usePageTitle`).
- Each member keeps their screens in their own `features/<name>/` folder and registers routes in its `routes.jsx`. Do not edit another member's folder.

## The contract

- `docs/api/README.md` has the base path, the error shape and the table of every endpoint. One file per resource describes its endpoints, with examples.
- Call only endpoints that are in the contract. If a screen needs one that is not there, stop and say so: do not invent it, and do not change the contract to fit the code.
- Do not edit `docs/api/` or `mock/` unless the task says so. When a task does change them, the contract is changed first, in its own commit, with a line in that file's `## Changes` (date, what, why); then the mock; then the screens.
- After every change by the assistant, read `git diff -- docs/api mock`. A change there that was not asked for is rejected.
- Relative `/api/...` paths only, never `http://localhost:3001/...`. `vite.config.js` forwards `/api` to the mock in `server.proxy` and `preview.proxy`.
- Error answers have one shape: `{ error: { code, message, fields, details } }`; lists are `{ items: [...] }`. Show the API's messages, including `fields`, on the matching inputs.

## Always

- Nothing the user sees on a main-flow screen is written into a component: names, counts, dates, options and statuses come from the API. Counts are computed from the API's data.
- Every screen that loads data shows three states: loading, an error with a Retry button, and an empty message (`useApi` + `DataState`). Retry reloads without a page reload.
- After an action (save, shortlist, publish) the screen updates from the API's answer, without a reload. A list keeps its filters when its drawer closes.
- A search box waits (`useDebouncedValue`) or cancels: one key is not one request. A screen sends one request per thing it loads.
- Forms: a visible `<label>` on every input (the `Field` component); after the first try, one message per field next to it, tied with `aria-describedby`, also inside rows of positions; values stay after an error; the submit button cannot send twice while a request is out; the application form refuses a CV that is not a PDF or is over 5 MB and a statement over 300 words before sending.
- The signed-in user and the token live in one context, read through `useAuth()`. Every request after sign-in carries `Authorization: Bearer`. A protected route sends a signed-out user to `/login` and back afterwards; a role opening another role's route is turned away.
- Landmarks `<header>`, `<nav>`, `<main>`; one `<h1>` per screen and no skipped heading level; each screen sets its own title (`usePageTitle`). Going to another screen is a `<Link>` / `<a href>`, an action is a `<button>`.
- Mobile first (360 px), with Bootstrap's `md` (768) and `xl` (1280) breakpoints. Buttons and stand-alone links at least 44 px tall at 360 px; a wide table scrolls inside its own wrapper; body text at least 16 px.
- Fix list from the brief, on every screen: one timeline (applications open 16 Nov 2026, close 14 Dec 2026, interviews 16 Dec 2026); each screen's own title; the drawer and the list both readable at every width; counts that add up; a Conflict that is a real overlap; nobody is both an applicant and an interviewer; nothing says "verified"; no template footer text.

## Never

- Never commit `.env` files or secrets. Never put a real student's CV or personal data in a prompt or in the data.
- Never use `localStorage` for anything but the session (`clubflow.session`); never read the role from the URL, a checkbox or the request body.
- Never use fixed pixel widths on containers, `overflow-x: hidden` on `html`/`body`, `!important`, `href="#"`, or `onclick` for moving between screens.
- Never call another site from the front end (the grader blocks every address except localhost).
- Never edit or skip a test, or switch off a lint rule, to make something pass: stop and say so.

## Commands

- Mock: `node mock/server.mjs` (`PORT`, `MOCK_MODE` = `normal` | `slow` | `error` | `empty`).
- Front end, in `client/`: `npm ci`, `npm run dev`, `npm run build`, `npx vite preview`.
- Contract check, on a freshly started mock or seeded server: `node <checker> --base http://localhost:3001 --repo .` (add `--only <file>.md` for one file). The checker `contract-check.mjs` is supplied with the assignment and is not in the repository (its README is in `docs/.instruction/pa4/`): ask for its path, do not assume one.

## Done means

When you change something, say which of these checks to run:

- The steps C1–C11 that the change touches work with the demo accounts (`FRONTEND.md`), reached through the app's own links and buttons.
- The four mock modes: `slow` shows loading; `error` shows the problem and a Retry button that works once the mock is back in `normal`; `empty` shows an empty message and counts of 0.
- Every route in the Routes table of `FRONTEND.md` opens directly and after a reload; an unknown path shows a not-found screen.
- 360, 768 and 1280 px: no horizontal scroll (`document.documentElement.scrollWidth > document.documentElement.clientWidth` prints `false`), nothing cut off.
- `contract-check` has no FAIL on a freshly started mock, and `git diff -- docs/api mock` shows only what was asked.
- `npm run build` passes, and the build opens through `npx vite preview` with the mock running.

# ClubFlow — PA#4 Express server

Express server in `server/`, with its own `package.json` and committed `package-lock.json`. It implements the contract in `docs/api/`, so the PA#3 front end runs on it instead of the mock. The rules R1–R8 and flaws S1–S5 come from the PA#4 rubric; who owns which is in `docs/team/architecture.md`.

## Always

- Contract first: when the server needs something different, change `docs/api/` in its own commit, with a line under `## Changes`; then the test; then the code.
- Test first: one test per rule or flaw, named with its id first (`R3 second application for the same position returns 409`), sending real HTTP requests on a fresh seed. Commit it red, then commit the code.
- After every change by the assistant, read `git diff -- docs/api server/test`. A change there that was not asked for is rejected.
- The database is reached only through `DATABASE_URL`; request data goes into queries only as parameters; sort and filter fields are checked against a list.
- The role comes from the JWT, never from the body. Errors use the one shape of `docs/api/README.md`, with no stack trace.
- Every variable is listed in `server/.env.example` with a placeholder. Uploaded CVs go under `UPLOAD_DIR`, outside `server/src/`, with a name the server makes up.

## Never

- Never commit `.env`, a secret, an uploaded file or real student data; never write a fallback for `JWT_SECRET`.
- Never edit, skip or loosen a test, or change the seed or the contract, to make something pass: stop and say so.
- Never add a package without a team decision.

## Commands

In `server/`: `npm ci --ignore-scripts`, `npm run seed`, `npm start`, `npm test` (offline, on an empty database).

## Done means

- `npm test` passes on an empty database; `npm run seed` twice gives the same state.
- `contract-check` has no FAIL on a freshly seeded server.
- The C1–C11 steps the change touches work in the browser on the real server with the demo accounts; record them in `docs/evidence/`.

# ClubFlow — PA#5 gates

The client package owns the formatter and linter dependencies. From the repository root, run:

- `npm --prefix client run format:check` checks the shared client foundation and Hải-owned feature folders against the root Prettier configuration.
- `npm --prefix client run lint` checks all client source with ESLint, including React hook rules.
- `npm --prefix client test` runs the client unit tests.
- `node --test "mock/tests/**/*.test.mjs"` runs the mock tests.
- `npm --prefix server run migrate` and `npm --prefix server run seed` apply the schema and demo data; run them against a disposable database with `DATABASE_URL` and `JWT_SECRET` set.
- `npm --prefix server test` runs the server tests.
- `npm --prefix client run build` builds the client.

The workflow in `.github/workflows/ci.yml` runs these same gates on pushes and pull requests; it uses a disposable PostgreSQL service and seeds it twice. Do not weaken lint rules or tests to make a gate pass.

## Rules added from earlier incidents

- For replacement updates with child collections, distinguish an omitted field from an explicitly empty list before deleting stored children; cover both cases in tests. This follows the PA#3 campaign update that removed positions when `departments` was omitted.
- In database test doubles, dispatch by the SQL operation and assert the stored result. A `DELETE` must not fall through to a `SELECT` handler, as happened in the PA#4 campaign-write tests.
