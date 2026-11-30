# ClubFlow — PA#2 responsive prototype

Static HTML and CSS prototype of three ClubFlow screens (CSC13008).
Main flow: `index.html` (Create Recruitment Campaign) -> `review.html` (Application Review) -> `schedule.html` (Interview Scheduling).
The screens and the "Fix these" list come from the ClubFlow final project brief; the original screens are in `docs/pa1/` and stay unchanged.

## Stack

- HTML + Bootstrap 5 (CSS file only) + our own small CSS files. One CSS framework, no second one, no icon library.
- Bootstrap's CSS is loaded with `<link rel="stylesheet">`. The built file is committed in `css/` so pages open from the folder without a build step.
- No JavaScript framework (React, Vue, ...). JavaScript is not needed: every page must show all its content with JavaScript turned off, so do not rely on Bootstrap's JavaScript.
- Content is written into the HTML: realistic ClubFlow placeholder data, no lorem ipsum, with at least one long item (a long Vietnamese name or position title) on each page where it fits.

## Layout and spacing

- Mobile first: base styles are for 360 px; add wider layouts with Bootstrap's `md` (768 px) and `xl` (1200 px, applies at 1280 px) breakpoints.
- Spacing scale: Bootstrap's own (`p-1` to `p-5`, `m-*`, `gap-*`). Avoid values outside it in our own CSS.
- The layout should change with width (one column at 360, more at 1280), not stretch the phone layout.
- Our own CSS is in `css/base.css` (shared) and `css/review.css`, `css/schedule.css` (per page).

## Always

- Landmarks `<header>`, `<nav>`, `<main>`, `<footer>`; one `<h1>` per page and no skipped heading level.
- Going to another page is an `<a href>`, or the submit button of a form with `action`. An action is a `<button>`.
- Every input has a visible `<label>`; every image has `alt`.
- Relative links to files: `index.html`, `review.html`, `schedule.html`.
- `<meta name="viewport" content="width=device-width, initial-scale=1">` on every page.
- Body text at least 16 px; text and buttons at least 4.5:1 contrast; buttons and stand-alone links at least 44 px tall at 360 px (Bootstrap's `.btn` is 38 px and `.nav-link` 40 px, so set `min-height: 44px` in `css/base.css`).
- Wide tables scroll inside their own wrapper (`table-responsive`) at 360 px; long names wrap instead of widening the page; images have `max-width: 100%`.
- Navbar: `navbar-expand` (always open), not `navbar-expand-lg` with a toggler.
- Each page has one clearly most important thing.
- Fix list from the brief, on all three pages: one timeline (applications open 15/09/2026, close 30/10/2026, interviews 07/11/2026); Screen 2 titled "Application Review"; details and list both readable at every width; Screen 3 counts add up (8 rows = 4 Proposed + 2 Conflict + 2 Unassigned), and the two Conflict rows really overlap; no person is both applicant and interviewer; no "verified" wording; no template footer text.

## Never

- Never use fixed pixel widths on containers.
- Never hide a layout problem with `overflow-x: hidden` on `html`, `body` or a wrapper.
- Never use `!important` in our own CSS.
- Never move between pages with `href="#"`, `/page.html` or `onclick`.
- Never add a framework or library besides Bootstrap's CSS.
- Never edit the files in `docs/pa1/`.

## Done means

Checked at 360, 768 and 1280 px with JavaScript turned off:
- `document.documentElement.scrollWidth > document.documentElement.clientWidth` prints `false`, and `document.documentElement.clientWidth` prints the width that was set.
- The W3C checker (validator.w3.org/nu, File upload) reports 0 errors on every page.
- DevTools Accessibility pane shows the landmarks, one heading outline and a name for every control.

When you change a file, say which of these checks to run.

# ClubFlow — PA#3 React front end

React app in `client/` (CSC13008). The whole main flow, steps C1–C11, for the three roles (Executive, Applicant, Interviewer).
The thing to follow is the contract in `docs/api/`; the mock in `mock/` answers exactly as the contract says; the PA#4 Express server will replace the mock without the front end changing.
The flow and the "Fix these" list come from the ClubFlow final project brief and the PA#3 rubric. The PA#2 static pages (`index.html`, `review.html`, `schedule.html`, `css/`, `docs/pa1/`) stay as they are: do not edit them.

## Stack

- React 18 with Vite, in `client/`. React Router (`BrowserRouter`). Bootstrap 5, imported from npm into the build. No other JavaScript framework (no Next.js, no Remix).
- The C5 application form uses `react-hook-form`, as agreed in `TEAM-DECISIONS.md` section 6; the C3 and C4 forms use React state. A new form library or other dependency needs a team decision first: ask, do not add it.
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
- Contract check, on a freshly started mock: the supplied checker is external and is not tracked or packaged in this repository. In the current workspace, run `node "..\docs\contract-check (1).mjs" --base http://localhost:3001 --repo .`. If that separately supplied file is unavailable, ask for it rather than assuming `tools/contract-check.mjs` exists.

## Done means

When you change something, say which of these checks to run:

- The steps C1–C11 that the change touches work with the demo accounts (`FRONTEND.md`), reached through the app's own links and buttons.
- The four mock modes: `slow` shows loading; `error` shows the problem and a Retry button that works once the mock is back in `normal`; `empty` shows an empty message and counts of 0.
- Every route in the Routes table of `FRONTEND.md` opens directly and after a reload; an unknown path shows a not-found screen.
- 360, 768 and 1280 px: no horizontal scroll (`document.documentElement.scrollWidth > document.documentElement.clientWidth` prints `false`), nothing cut off.
- `contract-check` has no FAIL on a freshly started mock, and `git diff -- docs/api mock` shows only what was asked.
- `npm run build` passes, and the build opens through `npx vite preview` with the mock running.