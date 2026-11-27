# AI-LOG.md — ClubFlow PA#2

One entry per task where an assistant did part of the work, written as we go. Each member writes only their own section.

Entry format:

```md
## <YYYY-MM-DD> — <what you were working on>
Tool: <Claude Code / Copilot / Cursor / something else / none>
Asked for: <the task you gave it, in one sentence>
Kept: <what you took as it came>
Changed: <what you rewrote, and why>
Rejected: <what you threw away, and why>
By hand: <the parts you wrote yourself>
```

---

# Hải

## 2026-11-06 — reading and presenting the assignment documents
Tool: Claude (claude.ai chat).
Asked for: a read of the PA#2 rubric, the ClubFlow brief, the business description and the lecturer's PA#2 update, presented as a summary of what to build and hand in.
Kept: the list of deliverables and the eight "Fix these" items as our checklist.
Changed: no content. I asked for shorter answers without extra information.
Rejected: explanations that did not help the task (for example the table of brief errors repeated in the answer about the timeline).
By hand: I supplied the documents and the lecturer's update.

## 2026-11-06 — team split and schedule (Word file)
Tool: Claude (claude.ai chat).
Asked for: a split of the work for our three members with a concrete schedule, tasks per person and deadlines, as a .docx file.
Kept: page ownership (Hải index.html, Trung review.html, Huy schedule.html), milestones M1 to M8 with an internal deadline of Sunday 8/11 at 22:00, and cross-review between members.
Changed: the first version had generic git steps, coloured headings and shaded tables; I asked for the basics to go and for plain black text, and it was rebuilt. All non-code writing went to me as leader, then I changed it so each member writes their own brief.md and AI-LOG.md. The "common data" section was unclear, so I asked for the "Fix these" items to be described one by one; it became a table of the eight items with who fixes which page. While rewriting that table the assistant found that its own count (5 Proposed + 1 Conflict + 2 Unassigned) contradicted a real overlap, because both overlapping rows must be marked Conflict (caught by checking the brief's step 4, which labels conflicting assignments as Conflict); the count was changed to 4 + 2 + 2 = 8.
Rejected: the generic steps, the colour, and the separate "common data" section.
By hand: the decisions on who owns what (the leader writes the non-code documents, each member writes their own AI-LOG and brief section) and the decision to keep the file plain.

## 2026-11-06 — repository setup, rules file and framework (AGENTS.md)
Tool: Claude (claude.ai chat).
Asked for: guidance for the first step (repository and rules file), advice on Tailwind versus Bootstrap, where the rubric states the library rules, and then a rules file named AGENT.md that follows the rubric without being stricter, using Bootstrap.
Kept: the section layout (Stack, Layout and spacing, Always, Never, Done means), the semantic and tap-target rules, Bootstrap with the md and xl breakpoints, the repository structure and the commit order.
Changed: the first draft was CLAUDE.md using plain CSS. It became AGENTS.md because the rubric lists AGENTS.md and not AGENT.md, and its Stack was rewritten for Bootstrap. The draft was stricter than the rubric (no CDN, no library at all, no page limit, custom spacing variables). I asked where the rubric states the library rules; the assistant pointed to four places in the rubric, admitted these rules went beyond it, and relaxed the file. The Team section was removed because it repeated the assignment file, and the Screen 3 counts line was updated to 4 + 2 + 2.
Rejected: Tailwind and plain CSS (the team chose Bootstrap) and the extra rules listed above.
By hand: the decision to use Bootstrap and static HTML instead of React, and the instruction to keep the file close to the rubric.

## 2026-11-06 — shared stylesheet (css/base.css)
Tool: Claude (claude.ai chat).
Asked for: nothing separately; after I chose static HTML with Bootstrap, the assistant prepared css/base.css, which the team plan assigns to me.
Kept: the file as delivered: a minimum height of 44 px for buttons, nav links and form inputs (Bootstrap's .btn is 38 px and .nav-link 40 px), long names wrapping inside main, images and SVG limited to the container width, no !important.
Changed: none so far.
Rejected: none so far.
By hand: none so far.

## 2026-11-08 — index.html (Screen 1) and css/index.css
Tool: Claude (claude.ai chat).  
Asked for: index.html for Screen 1 from the ClubFlow brief, with Bootstrap, mobile first, semantic landmarks, a form whose Publish button submits to review.html, and no JavaScript.  
Kept: the form structure (a label and required on every field, three positions with one long title), Publish as the submit button of a form with action="review.html", the heading outline (one h1, h2 sections, h3 positions), the timeline 15/09 to 30/10/2026, the fixes for the dates, the "verified" wording and the template footer, and the inline SVG icons.  
Changed: the first version had a top navigation bar, a right-hand publish panel and a teal accent. I compared it with the wireframe screenshot and found it differed, so it was rebuilt with the menu on the left and the wireframe's colours and text. After that I listed what was still missing: the Dashboard item, the bell and help buttons in the top bar, "Club President" instead of "SAB Executive", the state bar coming before the breadcrumb, a three-level breadcrumb without "/", and the icons and logo; all were added. The page styles went into css/index.css (see the base.css entry). The Dashboard, bell and help controls are buttons that do nothing yet, so they do not link to a missing file.  
Rejected: the top navigation bar and the right-hand panel; the assistant's edits to base.css; the line "leave out controls that lead outside the three screens" from my prompt, since those controls are allowed as long as they are listed under "Not wired yet".  
By hand: comparing the page with the wireframe and listing what was missing; deciding to restore base.css. Browser checks (360, 768 and 1280 px with JavaScript off, W3C checker, Accessibility pane)

## 2026-11-09 — updating CSS spacing and contrast in css/review.css and css/schedule.css
Tool: Claude (claude.ai chat).
Asked for: Self-assessment score review and optimizing styling for criterion 4 (Design) and responsiveness across the review and schedule pages.
Kept: The unified spacing scale and text sizing.
Changed: Updated `css/review.css` and `css/schedule.css` to ensure text is at least 16px, spacing follows a consistent Bootstrap scale, and color contrasts for interactive buttons/badges meet accessibility standards without using `!important`.
Rejected: Automated styling suggestions that introduced hardcoded pixel widths or violated project constraints.
By hand: Checked all layout widths (360px, 768px, 1280px) manually, verified contrast ratios using DevTools color picker, and updated the self-assessment report and prototype documentation.
---

# Trung

## 2026-11-08 — Static Application Review
Tool: ChatGPT / Codex.
Asked for: match Screen 2 of the final brief, fix the issues identified in the brief and deliver the Review screen without JavaScript.
Kept: the application table, profile details, campaign dates and relative link to the APP-001 CV.
Changed: kept the profile beside the table at 1280 px and below it at 768 and 360 px. The first tablet render split the statistics label mid-word, so the tablet grid was changed to three columns. Removed JavaScript and embedded runtime data. Search, filters, pagination and screening controls are static. Verified all three widths with JavaScript off, six visible rows, labelled controls, 44 px targets, no horizontal overflow, in-page navigation and a valid local PDF path. W3C File upload returned no errors or warnings. Refreshed screenshots/ and checks/ for Review.
Rejected: the overlay drawer shown in the reference because it obscures the table.
By hand: I selected the brief as the design reference and requested a static implementation.

---

# Huy

## 2026-11-07 — Screen 3 prototype (schedule.html, css/schedule.css)
Tool: Antigravity (Gemini 3.8 Flash).
Asked for: Build the responsive prototype for Screen 3 (schedule.html) and css/schedule.css adhering to AGENTS.md and the brief fixes assigned to Huy (fixing errors 1, 4, 5, 6, and 8).
Kept: The mobile-first layout structure, parameter settings form, table inside table-responsive, semantic landmarks (<header>, <nav>, <main>, <footer>), breadcrumbs, single <h1>, and 8-row table composition (4 Proposed + 2 Conflict + 2 Unassigned = 8).
Changed: The initial draft had generic conflict notification text that didn't specify both rooms and candidates involved in the overlap; I updated the banner to explicitly name panelist ThS. Phan Thanh Hà double-booked between Hoàng Thảo Vy (Room A101) and Phạm Quỳnh Nga (Room A102) at 09:20–09:40 on 07/11/2026. The small action buttons in the table cells were given explicit minimum heights of 44px in css/schedule.css to ensure tap targets are fully compliant on mobile (360px).
Rejected: Using interactive JavaScript modals or scripts for conflict resolution (all content remains readable and forms functional with JavaScript disabled); template footer text ("© 2025 ClubFlow", Terms of Service, Privacy Policy).
By hand: Checked that Trần Gia Huy and Hoàng Thảo Vy only appear as applicants and never as interviewers; verified that the counts in summary cards, table, and footer exactly match (8 shortlisted = 4 proposed + 2 conflict + 2 unassigned); ensured contrast ratios for status badges are at least 4.5:1.

## 2026-11-07 — Screen 3 visual alignment with brief PDF (page 9)
Tool: Antigravity (Gemini 3.8 Flash).
Asked for: Realign the visual presentation, layout, and component styling of schedule.html and css/schedule.css to closely resemble the screenshot in ClubFlow-final-project-brief.pdf (page 9, Screen 3 — Interview Scheduling).
Kept: The two-column desktop structure (sidebar menu + main workspace), the global top bar with SAB campaign tag and Minh Anh profile, the 4 overview cards with sub-labels, the amber conflict card with ACTION NEEDED badge, the Automated Scheduling Parameters box with 5 parameter boxes, the search and status filter toolbar, the roster table with round avatar badges, and the table subfooter.
Changed: Initially the top bar used a plain div instead of a semantic navbar element, the search/filter toolbar used `.visually-hidden` on its two `<label>` tags, and `css/schedule.css` used `!important` on `.tr-conflict` and `#f59e0b` with white text (which failed the 4.5:1 contrast check). Caught by reviewing against `AGENTS.md` ("Never use !important", "Every input has a visible <label>", "at least 4.5:1 contrast"), I asked to replace the top bar with `<nav class="navbar navbar-expand">`, make all `<label>` elements visibly styled above their inputs, replace `!important` with a higher-specificity `.roster-table > tbody > tr.tr-conflict > td` selector, and darken the amber/warning colors (`#b45309`, `#92400e`) to exceed 4.5:1 contrast.
Rejected: Using fixed pixel widths for the sidebar or main content (used responsive Bootstrap grid `col-12 col-md-3 col-xl-2` and `col-12 col-md-9 col-xl-10`); template footer text.
By hand: Verified all 8 applicant rows map to the exact personas in the brief (Nguyễn Minh Anh, Lê Thu Hà, Trần Gia Huy, Phạm Quốc Bảo, Nguyễn Công Hoàng Đình Bảo, Vũ Mai Linh, Bùi Quang Huy, Hoàng Thảo Vy); confirmed that both conflict rows (Lê Thu Hà and Trần Gia Huy) accurately reflect the 09:20–09:40 overlap with panelist ThS. Phan Thanh Hà.

---

# PA#3 — Trung

## 2026-11-24 — Applications contract (docs/api/04-applications.md)
Tool: Claude Code (Claude Opus 5.5).
Asked for: write the contract for every applications endpoint used by C5–C7 (apply with a PDF CV, my applications, review list with stats/search/filter/sort/pagination, CSV export, detail with CV, internal note, Shortlist/Reject, duplicate → 409 with the old id, closed campaign → 409), following the team decisions P1–P10.
Kept: the three role views (ApplicantView without `note`, ListItem, ExecView), field limits copied from the brief (PDF ≤ 5242880 bytes, statement ≤ 300 words), 9 endpoints, and 26 examples written for contract-check (`{{token:…}}`, `…` for values that vary, curl blocks for multipart uploads, generated 6 MB and PNG files for the "too large" and "not a PDF" cases).
Changed: the first draft put the apply (POST) examples at the top of the file. contract-check sends the examples top to bottom to one mock, so the new application A13 would have existed before the list examples, and their stated counts (12 applications, 5 submitted) would have been wrong. Caught by re-reading the example order against the contract-check README. Moved the POST section after the list, review and "my applications" sections. Also added a second decision example that shortlists A02 after checking that A02 was still `submitted`, because Huy's 05-schedule examples need both A01 and A02 shortlisted.
Rejected: adding my rows straight into docs/api/README.md (Hải owns that file and had not pushed it yet). The rows were sent to him as a separate snippet instead.
By hand: agreed the team decisions P1–P10 with the team and answered the assistant's questions (README rows, git identity, push).

## 2026-11-24 — Applications mock routes and data (mock/routes/applications.mjs)
Tool: Claude Code (Claude Opus 5.5).
Asked for: the mock handlers for every endpoint in 04-applications.md, the 12 seed applications from decision P9 and tests, using Node built-in modules only, before Hải's mock/server.mjs exists.
Kept: one handler per endpoint in the route shape of decision P6; three views (applicant view without `note` and with unpublished results hidden, list item, executive view); every count computed from `ctx.list(...)`, so MOCK_MODE=empty answers `[]` and `0`; search that ignores Vietnamese diacritics ("nguyen hoang" finds Nguyễn Hoàng Long); CSV with a UTF-8 BOM for Excel; 29 node:test tests in mock/tests/.
Changed: (1) The plan's test command `node --test mock/tests/` fails on Node 24 ("Cannot find module …\mock\tests"), because Node 24 takes file globs, not folders. Changed it to `node --test "mock/tests/*.test.mjs"`. (2) The first run failed the export test: the CSV uses `\r\n` line ends (RFC 4180) but the test split lines on `\n`. The handler was right; the test was changed to split on `\r?\n`.
Rejected: waiting for Hải's server before checking the contract. Instead the assistant extracted contract-check.mjs from its PDF, ran it against a throwaway server built to decision P6 (not committed), and got 27/27 examples answered as written, 0 FAIL, no value notes. Empty and error modes were checked with curl (empty: items [] and all stats 0; error: 500 with the agreed error shape).
By hand: chose to let the assistant write the handlers before Hải's server exists, and to push to origin/trung.

## 2026-11-24 — Client helpers for the applications screens (client/src/features/applications/)
Tool: Claude Code (Claude Opus 5.5).
Asked for: the parts of the C5–C7 front end that do not need Hải's React foundation yet: form validation with the contract's limits, the review-list URL state, and the API calls.
Kept: `validation.js` (countWords, validateCv with the 5242880-byte limit, validateApplication with one message per field, using the same wording as the mock); `reviewQuery.js` (filters, sort and page kept in the URL so they survive closing the drawer, Back and reload; invalid values fall back to the defaults; the API query never carries `open`); `api.js` (one function per endpoint, built on `apiFetch` from decision P7). 18 node:test tests, watched failing (module not found) before the code was written, then passing.
Changed: the plan put the path builders in `api.js`. They moved to `reviewQuery.js`, so they can be tested without `apiFetch`, which does not exist yet. `api.js` re-exports them.
Rejected: none so far.
By hand: none yet. `api.js` cannot run until Hải's `client/src/api/client.js` lands, and it will be checked then.

## 2026-11-27 — Shared UI guide (docs/ui.md)
Tool: Claude Code (Claude Opus 5.5).
Asked for: a description of the current PA#2 style, then a UI guide so Hải, Huy and I build the PA#3 screens with one look: palette, type, app shell, shared components, loading/error/empty states, responsive rules, and a checklist before merging.
Kept: Hải's `index.css` palette as the single base (it sets Bootstrap's own `:root` variables); one `StatusBadge` tone table that covers every status in TEAM-DECISIONS §3, with each text/background pair checked by calculation (all ≥ 6.1:1); a table of the error states (400 fields under inputs, 401 to login, 403/404 alerts, 409 keeps the form); the 360/768/1280 checklist.
Changed: the first palette reused the panel border `#dde4ef` for inputs too. The assistant computed its contrast against white as 1.3:1, below the 3:1 WCAG asks for form controls, so a separate input border `#7a869a` (3.7:1) was added. One sentence in the first draft also read "Nothing smaller than 16 px except none" and was rewritten.
Rejected: drafting `client/src/styles/tokens.css` and the shared components on my branch. `client/` is Hải's base and does not exist yet, so only the guide is committed and I tell Hải.
By hand: chose the palette, English and the scope (guide only).

## 2026-11-27 — Move the PA#2 prototype to the PA2 branch
Tool: Claude Code (Claude Opus 5.5).
Asked for: keep the PA#2 work (from every member's branch) on a branch named `PA2`, and remove it from my PA#3 branch.
Kept: `origin/hai` and `origin/huy` had no commits missing from `origin/main` (checked with `git log origin/main..origin/<branch>`), so `PA2` points at `origin/main` (3206554) with nothing to merge, and was pushed. On `trung`, removed the PA#2 pages, `css/`, `checks/`, `screenshots/`, `PROTOTYPE.md`, `SELF_ASSESSMENT_REPORT.md`, `docs/pa/` and `assets/cv/` (only the prototype used that CV; the mock has its own). `docs/ui.md` now points to the `PA2` branch for the old palettes.
Changed: none.
Rejected: moving `AI-LOG.md` and `brief.md` (PA#3 entries continue in them and the PA#2 entries must stay unedited) and `AGENTS.md` (Hải's file; he rewrites it for PA#3).
By hand: decided to keep PA#2 on its own branch rather than in a folder.

## 2026-11-27 — Repository structure for PA#3 (docs/structure.md)
Tool: Claude Code (Claude Opus 5.5).
Asked for: look for PA#3 documentation on the other branches, then design the base folder structure for the whole team and create the folders locally.
Kept: a tree with an owner for every file, built from the rubric's hand-in list, decisions P6 (mock) and P7 (client base) and TEAM-DECISIONS; rules for feature folders and route arrays; the empty folders created on my machine only (git does not track empty folders).
Changed: none in the file. The search itself found that `origin/hai` and `origin/huy` hold no PA#3 documentation yet (only PA#2 files), so there was nothing to copy.
Rejected: none.
By hand: while reading the rubric for the structure, found four problems for the team, listed under "Open items" in docs/structure.md: the PA#2 prompts still in brief.md (the rubric says the PA#3 brief replaces it), the AI-LOG headings (`## PA#3` with one `###` per member), the PA#2 AGENTS.md, and no .gitignore.

## 2026-11-27 — Brief restructure (brief.md, my section only)
Tool: Claude Code (Claude Opus 5.5).
Asked for: make my brief "more formal", then explain why some prompts repeat.
Kept: the prompts exactly as sent (typos included); a "How to read this section" block; my prompts grouped by session and task, with one "Purpose" line under each; a note that a new session re-reads the team files, so the first prompts repeat.
Changed: two prompts had been merged or tidied when first copied ("i mean the P1-P10…" and a double space in Task 1); both were restored to the exact text.
Rejected: rewording the prompts themselves. The rubric marks the brief as what was actually given, so a "formal" rewrite would misreport it.
By hand: chose to keep the plain prompts and add the session note.

## 2026-11-27 — C6/C7 flows (docs/flows/) and Figma design preview
Tool: Claude Code (Claude Opus 5.5), with a parallel sub-agent for the two flow docs; Figma through the Figma MCP connector.
Asked for: the flow of C6 and C7 following docs/ui.md and the PA#3 rubric, then after my approval a design preview in a new Figma file "clubflow", and the flow docs written in parallel.
Kept: one flow doc per screen (routes, flow, layout per width, requests, the text of every state, accessibility, dependencies on Hải and Huy, a checklist); a Figma file whose colours are variables taken from docs/ui.md and whose repeated parts are components; C7 at 1280, 768 and 360 plus a board of states (loading, error + Retry, empty, no match, reject confirm, read-only after the schedule is confirmed); C6 list and detail at 1280, 768 and 360.
Changed: (1) the sub-agent showed availability as slot ids until Hải's slots contract exists, instead of times. (2) Several Figma frames came out wrong at first and were fixed after checking them: table cells clipped (fixed height), filters wrapping one per line, the textarea showing the search placeholder, the states panels stuck at 10 px tall, and the C6 detail title row too wide at 360. (3) A scan for repeated hand-built parts added 12 components (PageHeader, TableHeader, Pagination, DetailRow, InfoBlock, ProgressStep, Alert, DataState Loading/Empty, ConfirmPrompt, FieldError, SkipLink) and swapped 29 parts in the frames for instances.
Rejected: a Panel component (each panel holds different content, which a Figma component cannot take), kept as a frame style.
By hand: approved the flow; decided that under 1200 px the C7 detail replaces the list with "← Back to list" (docs/ui.md §6 changed to match the flow doc).

## 2026-11-27 — Temporary client base and mock server (TEMPORARY, replace with Hải's)
Tool: Claude Code (Claude Opus 5.5).
Asked for: a way to run C6/C7 before Hải's base exists; I chose to commit a temporary base on `trung`.
Kept: files at the paths of decision P7 / docs/structure.md, each starting with "TEMPORARY stand-in for Hải's client base": `client/package.json` (React 18, React Router 6, Bootstrap 5.3.3, react-hook-form, Vite 5), `vite.config.js` (`/api` proxy for dev and preview), `src/api/client.js` (apiFetch + ApiError), `src/auth/` (AuthContext, LoginPage), `src/hooks/` (useApi, usePageTitle, useDebouncedValue), `src/lib/format.js` (+ test), `src/components/` (AppShell, PageHeader, Panel, StatCard, StatusBadge, DataState, Field, ConfirmButton), `src/routes/` (RequireRole, NotAllowed, NotFound), `src/styles/` (tokens from docs/ui.md, base). `mock/server.mjs` follows P6 (401/403/404, 4 modes, 10 MB limit, one log line per request) and loads every `mock/routes/*.mjs`. `.gitignore` has `node_modules/` only.
Changed: sign-in does not call `/api/auth/login`: Hải's `01-auth.md` is not committed, and TEAM-DECISIONS §2.1 forbids calling an endpoint before its contract. It checks the demo accounts locally and builds the mock token `token-<user id>`.
Rejected: a first smoke test that ended by killing every `node.exe` (blocked as too broad); the server was run as a background task and stopped by id instead.
By hand: chose the temporary base over waiting; Hải replaces these files when his base lands.

## 2026-11-27 — C6 My applications and C7 Application review (client/src/features/applications/)
Tool: Claude Code (Claude Opus 5.5).
Asked for: the React screens for C6 and C7 following docs/flows/, docs/ui.md and the Figma preview, after a plan I approved.
Kept: `routes.jsx` (/my/applications, /my/applications/:id, /review); C6 list of cards and detail (application, progress, interview, result; 404 for someone else's; "View my CV" opens the PDF in a new tab); C7 stats, search (300 ms, aborts the old request), status and sort filters, table that becomes cards below 768 px, pagination and rows per page, CSV export, "Continue to Interview Scheduling" enabled once one application is shortlisted; drawer beside the list from 1200 px and in its place below, with CV preview, note (n / 1000, 400 under the field, 409 → read-only, typed text kept), Reject behind a confirm and Shortlist Candidate; Esc and Close keep the filters and return focus to the row. Pure helpers `progress.js`, `labels.js` and `withQuery` in `reviewQuery.js`, each test watched failing first; 33 client tests pass; `vite build` passes.
Changed: the Position filter is left out until Hải's campaigns contract lists the positions (the `position` URL parameter still works); availability shows slot ids for the same reason.
Rejected: none.
By hand: not yet checked in a browser — the 4 mock modes, 3 widths and keyboard pass are still to do.

## 2026-11-27 — C6/C7 flow tests against the mock (mock/tests/c6-c7-flows.test.mjs)
Tool: Claude Code (Claude Opus 5.5).
Asked for: mock tests for C6 and C7.
Kept: 24 node:test tests that start `mock/server.mjs` over HTTP in each mode (normal, empty, error, slow, and `MOCK_SCHEDULE=confirmed`) and send the requests the screens send, with paths built by the client's own `reviewQuery.js` (so client and mock cannot drift). They cover: only my own applications and no `note` (C6), 404 for someone else's, own CV 200 / other 403, 401/403 guards, default list and seed stats, filter + sort + page, stats unaffected by filters, no-match and past-the-end pages, CSV with the same filters across pages, drawer detail and 404, note save and the 1000-character 400, a decision changing only that application with the stats following, empty mode at 0, 500 in the agreed error shape, the ~2 s slow delay, and 409 SCHEDULE_CONFIRMED read-only. 53/53 mock tests pass.
Changed: none.
Rejected: none.
By hand: these run against my TEMPORARY server; rerun them when Hải's server replaces it.

## 2026-11-27 — Hải's contract core merged into `trung` (docs/api 01–03, mock core)
Tool: Claude Code (Claude Opus 5.5).
Asked for: how `hai-contract-core` fits C5, then the merge and push.
Kept: the fit check, run rather than only read. My applications routes and data on top of Hải's server pass 29/29 unit tests on his real `freshDb`/`findRoute`, and a live run (login, current campaign open with the four positions, six slots, 201 A13, 409 duplicate, close, 409 closed, interviewer 403 on slots) matches the contract. Merge commit with Hải's `mock/server.mjs` kept over my temporary one; `mock/tests/helpers.mjs` now re-exports `mock/lib/testing.mjs`.
Changed: Hải's server did not read `MOCK_SCHEDULE=confirmed`, so one C6/C7 flow test failed; I added the switch to `mock/server.mjs` myself (two lines) and all 53 mock tests pass again.
Rejected: asking Hải to add the switch (we own that test, so we made the change).
By hand: chose to do the server change ourselves; pushed `trung`.

## 2026-11-27 — C5 plan and Figma design preview (Figma file "clubflow", page "C5 Apply")
Tool: Claude Code (Claude Opus 5.5); Figma through the Figma MCP connector.
Asked for: a C5 plan, then after my approval a Figma preview, then the code.
Kept: plan `PA/PA3/plans/2026-11-27-trung-c5-apply.md` (flow doc → Figma → year 0–6 as contract → mock → client → helpers + HTTP test → App.jsx baseline → screen). In Figma: two new components, `SlotCheckbox` (Unchecked/Checked) and `FileField` (Empty/Chosen/Error); the screen at 1280, 768 and 360 built from the existing Sidebar, TopBar, MobileHeader, PageHeader, Field, Button and InfoBlock with the file's colour variables; a board of ten states (loading, error + Retry, not open, closed on open, already applied, errors after submit, submitting, 409 closed after submit with values kept, no slots, the success notice on C6 detail).
Changed: (1) slot labels show the time only ("09:00–09:20") with the day in the hint, because the date on every slot wrapped to two lines at 1280; the plan's `slotLabel` changed and `slotDay` was added. (2) the h1 was cut off at 360; the title now takes the full row and the badge wraps under it. (3) filled values were in the placeholder grey; set to ink. (4) the existing `FieldError` message was 12 px Regular, under the 16 px rule of docs/ui.md; the main component is now 16 px SemiBold, which also fixes it in C7. (5) the loading label was clipped.
Rejected: nothing yet.
By hand: asked for year of study 0–6 (a contract change, planned as contract → mock → client) and App.jsx as the routing baseline for Hải and Huy.

## 2026-11-27 — C5 Apply screen and the App.jsx routing baseline (client/src/features/applications/ApplyPage.jsx, client/src/App.jsx)
Tool: Claude Code (Claude Opus 5.5).
Asked for: the code part of the C5 plan.
Kept: year of study 0–6 in three commits (contract, then mock, then client; empty is refused). `apply.js` helpers (position lookup, slot labels, already-applied check, the multipart body, reading each submit error) with unit tests, plus an HTTP flow test against the mock in normal, empty and error modes. `App.jsx` now builds its routes from each feature's `routes.jsx` through `routes/routeTable.js`, which reports duplicate paths, bad paths and unknown roles (with tests), and each member edits only their own array. The C5 screen follows `docs/flows/c5-apply.md` and the Figma frames: all checks run in the browser before sending; a summary that takes focus and links to each field; a counter of "n / 300 words"; slots as checkboxes; Submit sends one request even on a double click. 201 goes to the new application with "Application submitted. You can follow it here.", shown once. A duplicate goes to the existing one. A closed campaign shows a warning and keeps every value and the chosen file. A 500 or network error shows an alert. C6 detail shows the one-time notice. 50 client and 63 mock tests pass, and `vite build` passes.
Changed: (1) after a failed Submit the error summary did not take focus, because react-hook-form calls the invalid handler before the summary is on screen; focus now moves on the first render where the summary exists. (2) Signing in with the demo password failed: my temporary `AuthContext` compared `studentA-demo` case-sensitively. It now calls `POST /api/auth/login` from Hải's contract, as `docs/api/01-auth.md` says.
Rejected: none.
By hand: checks M1–M12 of the flow doc run in headless Edge (Playwright) at 360, 768 and 1280, 24/24: sign-in returns to the form, field errors and the summary, the 6 MB and PNG files are refused with nothing sent, 301 words, a double click sends one POST, the notice is gone after a reload, already applied, unknown position, closed campaign after filling (everything kept), slow, error with Retry, empty mode, no sideways scroll, keyboard order. Screenshots compared with the Figma frames.

## 2026-11-27 — C5 final review fixes (client/src/features/applications/apply.js, ApplyPage.jsx)
Tool: Claude Code (Claude Opus 5.5), a separate reviewer session over the whole branch.
Asked for: the plan's final review of the C5 branch.
Kept: two Important findings, each fixed with a check that failed first. (1) A 400 naming no field (the mock's "The request body could not be read.", or a proxy error) showed nothing: `readSubmitError` now turns it into a visible failure alert (unit test). (2) The 409 "Applications for this campaign are closed." warning sat above the form, out of sight of the Submit button on a phone; it now takes focus, which also scrolls it into view (browser check M8-focus). 51 client and 63 mock tests pass; browser checks 25/25.
Changed: my first browser check for (2) passed before the fix, because it read the text of `<body>`; it now requires the focused element to be the warning itself.
Rejected: none. Seven Minor findings were left for later (listed in my report).
By hand: none.

## 2026-11-27 — Important code-review findings fixed (mock/, docs/api/, client/src/routes/)
Tool: Claude Code (Claude Opus 5.5); review by `/code-review medium` in a separate session.
Asked for: fix the Important findings and record them in the docs.
Kept: each finding has a test that failed first (`mock/tests/mock-integrity.test.mjs`, `client/src/routes/routeTable.test.js`). (1) A CV named `CV-Nguyễn.pdf` crashed the mock when opened (ECONNRESET in the test): the CV `Content-Disposition` now has an ASCII `filename` and a UTF-8 `filename*`, and `server.mjs` answers 500 instead of stopping when Node refuses a header. (2) A campaign published after the old one closed never became current: the current campaign is the open one (else the latest closed), publishing answers `409 CAMPAIGN_ALREADY_OPEN` while another is open, and an older campaign's setup and slots do not carry over. (3) `PUT /api/campaigns/:id` without `departments` deleted every position: it is now 400. (4) Changing the slot duration left applications pointing at slots that no longer exist: `PUT /api/interview-setup` answers `409 SLOTS_IN_USE`; removing a position an interviewer is assigned to is `409 POSITION_IN_USE`. (5) The Executive and Interviewers landed on "Page not found" after sign-in, because `/campaign` and `/interviews` are not built yet: `homeFor()` picks the role's preferred home when it exists, else the first page the role may open (the Executive gets `/review`); with none, a "Nothing here yet" page; the menu shows only built pages. Contract changes are in the Changes sections of `docs/api/02`, `03`, `04` and README. 54 client and 74 mock tests pass; `vite build` passes; C5 browser checks 25/25 and sign-in per role checked in the browser.
Changed: the "Publishing again" example of `02-campaigns.md` now answers 409 (c-2026 is still open there), and publish checks the fields before the one-open-campaign rule so the first example still answers 400.
Rejected: picking "the newest open campaign" instead of refusing a second open one: with two open, `04`'s applications and `05`'s schedule would move to the new campaign.
By hand: asked to flag only the change to the temporary files (`AuthContext`, `LoginPage`, `NotFound`, `NotAllowed`, `AppShell`); they now read `homeOf()`/`isRegistered()` from `routes/appRoutes.jsx`.

## 2026-11-27 — Mock tests restructured by what they test (mock/tests/, mock/lib/testing-http.mjs)
Tool: Claude Code (Claude Opus 5.5).
Asked for: the mock tests laid out like `hai-contract-core`'s `mock/` and split per flow.
Kept: `mock/tests/lib/` (one file per `mock/lib` file, new `db.test.mjs`), `mock/tests/routes/` (one per `mock/routes` file, handlers called without a server; new `campaigns.test.mjs` and `interview-setup.test.mjs` from the review-fix tests), `mock/tests/flows/` (one per `docs/flows/*.md`: `c5-apply`, `c6-my-applications`, `c7-application-review`, each in every mode it needs), `mock/tests/server.test.mjs` (what every route shares), `mock/tests/fixtures/` (request builders). The HTTP helpers moved next to Hải's `testing.mjs` as `mock/lib/testing-http.mjs`. The C6/C7 flow tests no longer copy the helpers (their URL-to-path code broke under a folder with a space). The mock starts with `PORT=0` in tests and prints the port it got, so test files running at once never share a port. Added: C5 slow mode and guards, C6 unknown id, a new application on C6, empty/error/slow per flow, C7 diacritics search, note hidden from the applicant, guards on detail/note/decision. 101/101 mock tests pass, three runs in a row. Run: `node --test "mock/tests/**/*.test.mjs"`.
Changed: (1) my first C7 decision test shortlisted A03, which the seed already has shortlisted; it now uses A06 (submitted). (2) an interviewer-403 check on the slots was written as a handler test, but the role check is in `server.mjs`; it moved to the C5 HTTP guards.
Rejected: none.
By hand: none.
