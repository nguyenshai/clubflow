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

## PA#3

### Hải

#### 2026-11-25 — reading the PA#3 to PA#5 documents, planning the work
Tool: Claude (claude.ai chat).
Asked for: a read of the PA#3, PA#4 and PA#5 rubrics, the ClubFlow brief and the business description, and a split of PA#3 for our three members with a schedule, branch rules and a commit order.
Kept: the split by role (Hải C1–C4 and the shared foundation, Trung C5–C7, Huy C8–C11), the order contract, then mock, then client code, one branch per person merged with `git merge --no-ff`, and one file for the team's shared decisions (TEAM-DECISIONS.md).
Changed: the first plan was dated one day early (it took the day for 24/11); the dates were corrected when I compared them with our calendar, and the `## Changes` lines of the contract files were corrected too.
Rejected: a team meeting to agree the shared decisions (I told it to decide from what we had); squash merge, because it would erase the one-commit-per-file history that the rubric reads.
By hand: who owns which steps, the decision not to hold a meeting, creating the branches.

#### 2026-11-25 — API contract: README, 01-auth, 02-campaigns, 03-interview-setup, data story
Tool: Claude (claude.ai chat).
Asked for: `docs/api/README.md`, `01-auth.md`, `02-campaigns.md`, `03-interview-setup.md` and a shared data file, with examples that `contract-check.mjs` can send, following the rubric and BR-01 to BR-14 of the business description.
Kept: the layout of every endpoint (who may call it, body table, success, errors, examples, `## Changes`); no `http` examples in the README so that contract-check does not send them; BR-01 (publish refused with a message per field), BR-02 (a draft is hidden from students with 404), BR-04 (removing a position that has applications gives 409); examples ordered so that they run on a freshly started mock.
Changed: after I read Trung's contract (next entry) the conventions of these files changed; the first versions are still in the history as separate commits.
Rejected: none in this entry.
By hand: reading `git diff` of every file, committing them one by one (five commits), checking the author name and e-mail with `git log --format`.

#### 2026-11-26 — aligning my contract with Trung's 04-applications.md
Tool: Claude (claude.ai chat).
Asked for: a comparison of my four contract files with Trung's `04-applications.md`, `applications.mjs` and `helpers.mjs`, which I exported from his branch with `git show origin/trung:<path>`, and a version of mine that fits his.
Kept: Trung's conventions as the standard, because his mock routes, tests and client code were already built on them: an error body that always has `code`, `message`, `fields` and `details`, upper-case codes, lists as `{"items": [...]}`, campaign id `c-2026`, position `title`, application status `submitted`, `/api/me/applications`, `/api/applications/:id/decision` and `POST /api/campaigns/:id/close`.
Changed: Claude's first version of my files used other conventions (lower-case codes, a plural key for every list, `c-sab-2026`, three positions, `close-applications`, `applicationsState`) and its endpoint table for file 04 had `/shortlist`, `/reject` and `/stats`, which Trung's contract does not have. The difference showed when it read Trung's real files from his branch. It rewrote README, 01, 02, 03 and the data story, and I committed each as its own "align" commit.
Rejected: asking Trung to change his finished mock and tests; keeping the first conventions.
By hand: exporting Trung's files (the first export was UTF-16 and unreadable, so I exported again with `Out-File -Encoding utf8`), running `git diff --stat main...origin/trung`, reading the README diff before committing.

#### 2026-11-26 — mock core (mock/server.mjs, lib, routes for 01–03, data)
Tool: Claude (claude.ai chat).
Asked for: the mock server for my part and for Trung's routes to plug into: four modes, token check, roles, one log line per request, using only Node's built-in modules.
Kept: the route shape of Trung's file (`{method, path, roles, handler(ctx)}`), the four modes, `mock/lib/testing.mjs` (the helper his `helpers.mjs` was waiting for), routes in `mock/routes/` so each member adds a file and does not edit a shared one.
Changed: Claude ran `contract-check.mjs` on a copy: 24 of 27 examples passed at first. The three failures came from missing application data (the example that removes a position with applications got 200 instead of 409); with test data all 27 passed. While writing the mock it also found that publishing an open campaign twice had no answer in the contract, so `409 CAMPAIGN_NOT_DRAFT` was added to `02-campaigns.md` and the README, committed before the mock.
Rejected: none in this entry.
By hand: starting the mock, opening `/api/campaigns/current` in the browser, committing the contract change first and the mock after.

#### 2026-11-27 — client foundation (Vite, router, auth context, API client, hooks)
Tool: Claude (claude.ai chat).
Asked for: the React foundation in `client/`: Vite with the `/api` proxy, React Router, Bootstrap, one context for the signed-in user and token, an API client with the error shape, a hook for loading, error with Retry and empty states, role-guarded routes, sign-in (C2) and the public campaign page (C1).
Kept: the structure (`api/`, `auth/`, `hooks/`, `components/`, `features/<name>/routes.jsx` so that each member registers routes in their own file), `DataState` and `Field` components, the rule that only relative `/api/` paths are accepted by the client.
Changed: Claude had no network, so the code was only checked for syntax before I received it; I ran `npm install` and `npm run dev` myself.
Rejected: `npm audit fix --force` (it would raise major versions of the build tools); the vulnerability warnings are in dev tools only.
By hand: running the checklist Claude gave me (sign-in for the three roles, sign out, reload, a protected route before and after signing in, the four mock modes with Retry, 360/768/1280 px, build and preview); everything passed.

#### 2026-11-27 — "Request failed (500)" on the campaign page
Tool: Claude (claude.ai chat).
Asked for: why the page showed "Request failed (500)" while `localhost:3001/api/campaigns/current` returned the data in the browser.
Kept: the check that separates mock from React (open the API address directly) and pressing Retry after restarting the mock.
Changed: Claude first said the Vite proxy was probably failing on IPv6 and suggested changing the target to `127.0.0.1`. The line in the Vite window, `http proxy error ... ECONNREFUSED` with `AggregateError`, showed that nothing was listening on port 3001 at that moment (both addresses refused), so it withdrew the IPv6 guess. I restarted the mock and the page loaded.
Rejected: changing `vite.config.js`, which was not needed.
By hand: running the commands and pasting the Vite log.

#### 2026-11-28 — campaign form (C3): list, form, preview, publish
Tool: Claude (claude.ai chat).
Asked for: the C3 screens: a campaign list, a form with rows of departments and positions that can be added and removed, Save as Draft, Preview Campaign, Publish Campaign, one message per field, the API's 400 messages on the matching fields, values kept after an error, no double submit.
Kept: the button names from the brief, the checks copied from the contract, field paths shared with the API (`departments.0.positions.1.quota`), the preview page that loads from the API, plain React state (no new library, since it could not test one without network).
Changed: Claude sent the form's own `validate` and `toBody` functions to the mock in a test script. It showed `POST draft 400`: the form always starts with one empty department row, so a draft with only a name could not be saved. It added `compact()` to drop rows left blank before saving, and a saved draft with no rows gets one empty row again. The same script showed the mock's message "Instructions is required", which was corrected.
Rejected: react-hook-form (the team note proposed it; not used because it could not be run before I tested).
By hand: committing the changes (the mock first, then the client); the browser checks of the form (save a draft with only a name, publish with a field missing, closing date before opening date, quota 0, preview, mock in error and empty mode).

#### 2026-11-28 — interview setup (C4)
Tool: Claude (claude.ai chat).
Asked for: the C4 screen: interview day, time window, one slot duration (15, 20 or 30), rooms chosen from the list, interviewers with their positions and availability ranges, saved through `PUT /api/interview-setup`, with one message per field and the API's 400 messages on the matching fields.
Kept: loading four things (setup, rooms, interviewers, the campaign's positions) and showing them as one loading, error with Retry, or empty state; a 404 on the setup treated as "nothing saved yet" so the form starts empty; checkboxes for rooms and positions with a 44 px tap target; plain React state again (no new library).
Changed: nothing was rewritten after the check. Claude sent the form's own `validate` and `toBody` to the mock in a script: the saved setup passed with no client errors, an availability outside the window and a position-less interviewer were caught by the client, and a body that skipped the client checks got a 400 whose field paths (`interviewers.0.availability.0.end`) mapped back onto the right interviewer's fields; the client and the API gave the same messages.
Rejected: none in this entry.
By hand: committing the files; the browser checks of the screen (save the unchanged setup, add a second range, tick a second position, a range outside the window, no room ticked, the mock in error and empty mode).

#### 2026-11-29 — AGENTS.md and brief.md for React and the contract
Tool: Claude (claude.ai chat).
Asked for: the rules file and the brief for PA#3: `AGENTS.md` updated from the PA#2 static-pages version, and `brief.md` replacing the PA#2 one.
Kept: the section layout of the PA#2 file (Stack, Always, Never, Done means) and the PA#2 semantic and responsive rules; a new section for the contract (call only endpoints that are in it and stop when one is missing, do not edit `docs/api/` or `mock/`, read `git diff -- docs/api mock` after each request); the four mock modes, directly opened routes and three widths in Done means; the PA#2 `brief.md` format (system constraints, then prompts in order).
Changed: Claude rewrote `AGENTS.md` from the PA#2 file. It removed the rules that no longer apply (no JavaScript framework, content written into the HTML, relative links to `.html` files, always-open navbar), replaced the PA#2 timeline (15/09, 30/10, 07/11) with the PA#3 one (16 Nov, 14 Dec, 16 Dec), and added the contract rules and two lines to the Never list: never commit `.env` or secrets, and never edit or skip a test or switch off a lint rule to make something pass. For `brief.md` Claude did not write a constraints prompt that I never sent: it lists only the prompts I really wrote (translated into English) and says that the constraints come from the PA#3 rubric I attached to my first prompt, and that `AGENTS.md` was rewritten on 2026-11-29.
Rejected: none in this entry.
By hand: committing both files, and checking that `AI-LOG.md` has no conflict markers and that the entries are all there before committing it.

#### 2026-11-29 — two bugs found in the browser: the active campaign and a double nav link
Tool: Claude (claude.ai chat).
Asked for: why Interview setup showed one position checkbox labelled "1" with the error "Choose positions of the campaign.", and why the Executive's navigation had two "Campaign" links (I sent two screenshots).
Kept: the fix of the rule that picks the active campaign: `GET /api/campaigns/current` answers the first non-draft campaign in creation order, so a campaign published later never replaces it. The contract text and its `## Changes` line were changed first, then the mock, then the client.
Changed: Claude's first rule (the non-draft campaign that opens first) was wrong for testing: while trying C3 I had published a test campaign with one position called "1" that opened earlier than the real one, so it became the active campaign and the interview setup checked the saved positions against it. Claude reproduced it with a script (publish a campaign that opens earlier, then `PUT /api/interview-setup` gave 400 `Choose positions of the campaign.`) and, after the fix, `current` stayed `c-2026` and the PUT gave 200; `contract-check` on a freshly started mock still passed all 27 examples of files 01–03. The duplicate link came from my layout: a fixed "Campaign" link for everyone plus the Executive's own "Campaign" entry; the Executive's entry is now "Manage campaigns".
Rejected: none in this entry.
By hand: testing C3 and C4 in the browser as the Executive, taking the screenshots, restarting the mock to get its data back, committing the contract first and the mock and client after.

#### 2026-11-30 — integrating the member branches and verifying the PA#3 flow
Tool: Copilot SDK in VS Code.
Asked for: audit the `docs/` requirements against the `clubflow/` branches, identify missing member work or merge regressions, and finish the incomplete integration and verification.
Kept: the three feature areas and their ownership, Trung's C5–C7 work, Huy's C8–C11 work, the shared API contract, and the existing mock/test structure.
Changed: merged the missing C5–C7 client work into `hai-client`; fixed the null-data error path in `DataState`, the first-request token race in `AuthContext`, multi-option rendering in `Field`, the missing close-applications action, and review/schedule route links. The first browser run caught the `DataState` crash on an API error, a request sent before the token was configured, a select rendering issue, a CTA pointing to a nonexistent `/schedule`, and no UI path to close applications; each was checked again in the browser. Added the final integration status and a rubric-based, deliberately conservative self-assessment.
Rejected: adding endpoints or changing the contract to hide client defects; no new dependencies or production credentials were added.
By hand: completed the C8–C11 browser flow with the demo roles, checked that published results and notifications were private to each applicant, verified the unknown-path screen and Executive role guard in the production preview, ran 64 client tests, 114 mock tests, the production build, and the assignment checker (104/104 examples, 0 FAIL). At that point the C1–C7 browser walkthrough, all-route/width matrix, four UI mock modes, and W3C check remained unverified.

Subsequent verification: the campaign edit route exposed a stale `useApi` state when a component received a new request path; the first render after navigation could pass `null` to a page expecting the new campaign. Changed the hook to associate state and `setData` updates with the current request key, then verified the create-draft-to-edit transition in the production preview. Browser checks covered C1–C7: Executive and Applicant sign-in, draft create/edit/preview, the expected `409 CAMPAIGN_ALREADY_OPEN`, interview setup save, application validation and successful PDF upload (A13), applicant detail, and executive note/reject with the rejected status visible to the applicant. Checked 18 documented route instances at 360/768/1280 px (54 checks, no horizontal overflow). Re-ran 64 client tests, 114 mock tests and the production build; all passed. At that point, slow/error/empty UI modes, tap-target measurements, W3C validation and successful publication/closing remained unverified.

#### 2026-11-30 — final responsive, semantic and mock-mode checks
Tool: Copilot SDK in VS Code.
Asked for: a final audit against the PA#3 brief and rubric, plus a submission archive containing the committed repository and production build.
Kept: at that point, the 85/100 team self-assessment was proposed, not a grade guarantee; the W3C rendered-page checker had not yet been run.
Changed: corrected standalone link hit targets to 44 px; documented the 7-section frontend guide and the required archive name and contents; updated the self-assessment with responsive, semantic and mock-mode evidence.
Rejected: sending local rendered HTML to an external validator; claiming that every route was browser-tested in every mock mode.
By hand: checked 17 concrete routes at 360/768/1280 px (51 checks: no horizontal overflow, main heading on each page, visible controls at least 44 px at 360 px); scanned those routes for landmarks, heading structure, input labels and named controls. In slow mode, ten representative data screens showed loading states. In error mode, nine representative applicant, executive and interviewer screens showed Retry; after restoring normal mode, Retry cleared the error and rendered the empty interview state. In empty mode, nine representative routes showed empty or prerequisite UI without a server error. At that point, W3C validation and successful publication/closing remained unverified, and the archive had not yet been created.

#### 2026-11-30 — W3C result and refreshed submission archive
Tool: Copilot SDK in VS Code.
Asked for: incorporate the user's report that W3C accepted all submitted pages, update the rubric self-assessment and refresh the hand-in archive.
Kept: the W3C result is user-reported and was not independently rerun in this workspace; the 86/100 total remains a proposed self-assessment, not a grade guarantee.
Changed: updated criterion 6 and the proposed total from 85 to 86, recorded the W3C result, and changed the archive name to match the total.
Rejected: presenting the validator result as independently reproduced or marking successful campaign publication/closing as complete.
By hand: refreshed the ZIP with the new commit, verified `.git` and `client/dist/` are included, confirmed `node_modules/` is excluded, and checked that the archived HEAD matches the commit.

#### 2026-11-30 — successful campaign close and publication
Tool: Copilot SDK in VS Code.
Asked for: verify the C3 campaign closing and successful publication flows in the production preview.
Kept: use a fresh normal mock so the check does not alter saved project data; the first campaign remains open until the Executive confirms closing.
Changed: updated the main-flow evidence and proposed total from 86 to 87, removed the completed flow from `FRONTEND.md`'s not-done list, and updated the hand-in archive name.
Rejected: treating the mock's in-memory browser-test data as persistent project data or claiming the entire recruitment lifecycle was rerun end to end.
By hand: signed in as Executive, confirmed closing `c-2026` and saw its status change to `closed`; created and saved a valid draft, published it, and verified the success message and `open` status. The campaign list showed the old campaign closed and the new campaign open; the public home page displayed the newly published campaign. The mock state was isolated to this run.

#### 2026-11-30 — aligning PA#3 guidance and removing obsolete client scaffolding
Tool: Copilot SDK in VS Code.
Asked for: address the remaining PA#3 review notes while keeping the PA#2 section in `AGENTS.md`.
Kept: the PA#2 guidance; the user-reported W3C acceptance is still labeled as user-reported and was not independently rerun. No product-owner post or response is cited because none appears in the supplied materials.
Changed: corrected the PA#3 form-library guidance to match the team's `react-hook-form` decision and the current C3/C4 state-based forms; corrected the live route/hook paths and the separately supplied contract-checker instructions. Updated the tree and product-owner wording to match the repository evidence. Removed the unreferenced legacy `AppShell`, duplicate login and route guard/not-found modules, the unused `useDebounce`, and two empty feature route stubs.
Rejected: merging `lib/format.js` and `utils/format.js`, since both are actively imported and intentionally produce different date formats; deleting the route-table helper/tests, which remain an isolated tested utility.
By hand: confirmed no imports reference the deleted modules, ran the client and mock test suites, rebuilt the production client, and verified the contract/docs and API/mock diff stayed untouched.

#### 2026-11-30 — local W3C validation and final route checks
Tool: Copilot SDK in VS Code.
Asked for: run the remaining PA#3 checks, including rendered-page validation and all documented routes.
Kept: the PA#2 guidance and the product-owner decision caveat; project HTML was sent only to a locally hosted Nu Html Checker.
Changed: changed the duplicate-application card from an unnamed section to a `div` after the local checker found a warning; updated the verification evidence and remaining-limitations notes.
Rejected: claiming every Retry control was individually recovered; only the interview screen and review drawer were clicked through after restoring normal mode.
By hand: checked all 17 route paths in normal, slow, error and empty modes; explicitly observed slow loading and settlement on the review list and A01 drawer. Verified Retry recovery on the review drawer. Nu Html Checker vnu 26.11.28 reported no errors or warnings for all 17 rendered route snapshots, and both full-form and duplicate-application states passed. Re-ran 64 client tests, 114 mock tests, the production build and the contract checker (104/104 examples, 0 FAIL).

### Trung

#### 2026-11-24 — Applications contract (docs/api/04-applications.md)
Tool: Claude Code (Claude Opus 5.5).
Asked for: write the contract for every applications endpoint used by C5–C7 (apply with a PDF CV, my applications, review list with stats/search/filter/sort/pagination, CSV export, detail with CV, internal note, Shortlist/Reject, duplicate → 409 with the old id, closed campaign → 409), following the team decisions P1–P10.
Kept: the three role views (ApplicantView without `note`, ListItem, ExecView), field limits copied from the brief (PDF ≤ 5242880 bytes, statement ≤ 300 words), 9 endpoints, and 26 examples written for contract-check (`{{token:…}}`, `…` for values that vary, curl blocks for multipart uploads, generated 6 MB and PNG files for the "too large" and "not a PDF" cases).
Changed: the first draft put the apply (POST) examples at the top of the file. contract-check sends the examples top to bottom to one mock, so the new application A13 would have existed before the list examples, and their stated counts (12 applications, 5 submitted) would have been wrong. Caught by re-reading the example order against the contract-check README. Moved the POST section after the list, review and "my applications" sections. Also added a second decision example that shortlists A02 after checking that A02 was still `submitted`, because Huy's 05-schedule examples need both A01 and A02 shortlisted.
Rejected: adding my rows straight into docs/api/README.md (Hải owns that file and had not pushed it yet). The rows were sent to him as a separate snippet instead.
By hand: agreed the team decisions P1–P10 with the team and answered the assistant's questions (README rows, git identity, push).

#### 2026-11-24 — Applications mock routes and data (mock/routes/applications.mjs)
Tool: Claude Code (Claude Opus 5.5).
Asked for: the mock handlers for every endpoint in 04-applications.md, the 12 seed applications from decision P9 and tests, using Node built-in modules only, before Hải's mock/server.mjs exists.
Kept: one handler per endpoint in the route shape of decision P6; three views (applicant view without `note` and with unpublished results hidden, list item, executive view); every count computed from `ctx.list(...)`, so MOCK_MODE=empty answers `[]` and `0`; search that ignores Vietnamese diacritics ("nguyen hoang" finds Nguyễn Hoàng Long); CSV with a UTF-8 BOM for Excel; 29 node:test tests in mock/tests/.
Changed: (1) The plan's test command `node --test mock/tests/` fails on Node 24 ("Cannot find module …\mock\tests"), because Node 24 takes file globs, not folders. Changed it to `node --test "mock/tests/*.test.mjs"`. (2) The first run failed the export test: the CSV uses `\r\n` line ends (RFC 4180) but the test split lines on `\n`. The handler was right; the test was changed to split on `\r?\n`.
Rejected: waiting for Hải's server before checking the contract. Instead the assistant extracted contract-check.mjs from its PDF, ran it against a throwaway server built to decision P6 (not committed), and got 27/27 examples answered as written, 0 FAIL, no value notes. Empty and error modes were checked with curl (empty: items [] and all stats 0; error: 500 with the agreed error shape).
By hand: chose to let the assistant write the handlers before Hải's server exists, and to push to origin/trung.

#### 2026-11-24 — Client helpers for the applications screens (client/src/features/applications/)
Tool: Claude Code (Claude Opus 5.5).
Asked for: the parts of the C5–C7 front end that do not need Hải's React foundation yet: form validation with the contract's limits, the review-list URL state, and the API calls.
Kept: `validation.js` (countWords, validateCv with the 5242880-byte limit, validateApplication with one message per field, using the same wording as the mock); `reviewQuery.js` (filters, sort and page kept in the URL so they survive closing the drawer, Back and reload; invalid values fall back to the defaults; the API query never carries `open`); `api.js` (one function per endpoint, built on `apiFetch` from decision P7). 18 node:test tests, watched failing (module not found) before the code was written, then passing.
Changed: the plan put the path builders in `api.js`. They moved to `reviewQuery.js`, so they can be tested without `apiFetch`, which does not exist yet. `api.js` re-exports them.
Rejected: none so far.
By hand: none yet. `api.js` cannot run until Hải's `client/src/api/client.js` lands, and it will be checked then.

#### 2026-11-27 — Shared UI guide (docs/ui.md)
Tool: Claude Code (Claude Opus 5.5).
Asked for: a description of the current PA#2 style, then a UI guide so Hải, Huy and I build the PA#3 screens with one look: palette, type, app shell, shared components, loading/error/empty states, responsive rules, and a checklist before merging.
Kept: Hải's `index.css` palette as the single base (it sets Bootstrap's own `:root` variables); one `StatusBadge` tone table that covers every status in TEAM-DECISIONS §3, with each text/background pair checked by calculation (all ≥ 6.1:1); a table of the error states (400 fields under inputs, 401 to login, 403/404 alerts, 409 keeps the form); the 360/768/1280 checklist.
Changed: the first palette reused the panel border `#dde4ef` for inputs too. The assistant computed its contrast against white as 1.3:1, below the 3:1 WCAG asks for form controls, so a separate input border `#7a869a` (3.7:1) was added. One sentence in the first draft also read "Nothing smaller than 16 px except none" and was rewritten.
Rejected: drafting `client/src/styles/tokens.css` and the shared components on my branch. `client/` is Hải's base and does not exist yet, so only the guide is committed and I tell Hải.
By hand: chose the palette, English and the scope (guide only).

#### 2026-11-27 — Move the PA#2 prototype to the PA2 branch
Tool: Claude Code (Claude Opus 5.5).
Asked for: keep the PA#2 work (from every member's branch) on a branch named `PA2`, and remove it from my PA#3 branch.
Kept: `origin/hai` and `origin/huy` had no commits missing from `origin/main` (checked with `git log origin/main..origin/<branch>`), so `PA2` points at `origin/main` (3206554) with nothing to merge, and was pushed. On `trung`, removed the PA#2 pages, `css/`, `checks/`, `screenshots/`, `PROTOTYPE.md`, `SELF_ASSESSMENT_REPORT.md`, `docs/pa/` and `assets/cv/` (only the prototype used that CV; the mock has its own). `docs/ui.md` now points to the `PA2` branch for the old palettes.
Changed: none.
Rejected: moving `AI-LOG.md` and `brief.md` (PA#3 entries continue in them and the PA#2 entries must stay unedited) and `AGENTS.md` (Hải's file; he rewrites it for PA#3).
By hand: decided to keep PA#2 on its own branch rather than in a folder.

#### 2026-11-27 — Repository structure for PA#3 (docs/structure.md)
Tool: Claude Code (Claude Opus 5.5).
Asked for: look for PA#3 documentation on the other branches, then design the base folder structure for the whole team and create the folders locally.
Kept: a tree with an owner for every file, built from the rubric's hand-in list, decisions P6 (mock) and P7 (client base) and TEAM-DECISIONS; rules for feature folders and route arrays; the empty folders created on my machine only (git does not track empty folders).
Changed: none in the file. The search itself found that `origin/hai` and `origin/huy` hold no PA#3 documentation yet (only PA#2 files), so there was nothing to copy.
Rejected: none.
By hand: while reading the rubric for the structure, found four problems for the team, listed under "Open items" in docs/structure.md: the PA#2 prompts still in brief.md (the rubric says the PA#3 brief replaces it), the AI-LOG headings (`## PA#3` with one `###` per member), the PA#2 AGENTS.md, and no .gitignore.

#### 2026-11-27 — Brief restructure (brief.md, my section only)
Tool: Claude Code (Claude Opus 5.5).
Asked for: make my brief "more formal", then explain why some prompts repeat.
Kept: the prompts exactly as sent (typos included); a "How to read this section" block; my prompts grouped by session and task, with one "Purpose" line under each; a note that a new session re-reads the team files, so the first prompts repeat.
Changed: two prompts had been merged or tidied when first copied ("i mean the P1-P10…" and a double space in Task 1); both were restored to the exact text.
Rejected: rewording the prompts themselves. The rubric marks the brief as what was actually given, so a "formal" rewrite would misreport it.
By hand: chose to keep the plain prompts and add the session note.

#### 2026-11-27 — C6/C7 flows (docs/flows/) and Figma design preview
Tool: Claude Code (Claude Opus 5.5), with a parallel sub-agent for the two flow docs; Figma through the Figma MCP connector.
Asked for: the flow of C6 and C7 following docs/ui.md and the PA#3 rubric, then after my approval a design preview in a new Figma file "clubflow", and the flow docs written in parallel.
Kept: one flow doc per screen (routes, flow, layout per width, requests, the text of every state, accessibility, dependencies on Hải and Huy, a checklist); a Figma file whose colours are variables taken from docs/ui.md and whose repeated parts are components; C7 at 1280, 768 and 360 plus a board of states (loading, error + Retry, empty, no match, reject confirm, read-only after the schedule is confirmed); C6 list and detail at 1280, 768 and 360.
Changed: (1) the sub-agent showed availability as slot ids until Hải's slots contract exists, instead of times. (2) Several Figma frames came out wrong at first and were fixed after checking them: table cells clipped (fixed height), filters wrapping one per line, the textarea showing the search placeholder, the states panels stuck at 10 px tall, and the C6 detail title row too wide at 360. (3) A scan for repeated hand-built parts added 12 components (PageHeader, TableHeader, Pagination, DetailRow, InfoBlock, ProgressStep, Alert, DataState Loading/Empty, ConfirmPrompt, FieldError, SkipLink) and swapped 29 parts in the frames for instances.
Rejected: a Panel component (each panel holds different content, which a Figma component cannot take), kept as a frame style.
By hand: approved the flow; decided that under 1200 px the C7 detail replaces the list with "← Back to list" (docs/ui.md §6 changed to match the flow doc).

#### 2026-11-27 — Temporary client base and mock server (TEMPORARY, replace with Hải's)
Tool: Claude Code (Claude Opus 5.5).
Asked for: a way to run C6/C7 before Hải's base exists; I chose to commit a temporary base on `trung`.
Kept: files at the paths of decision P7 / docs/structure.md, each starting with "TEMPORARY stand-in for Hải's client base": `client/package.json` (React 18, React Router 6, Bootstrap 5.3.3, react-hook-form, Vite 5), `vite.config.js` (`/api` proxy for dev and preview), `src/api/client.js` (apiFetch + ApiError), `src/auth/` (AuthContext, LoginPage), `src/hooks/` (useApi, usePageTitle, useDebouncedValue), `src/lib/format.js` (+ test), `src/components/` (AppShell, PageHeader, Panel, StatCard, StatusBadge, DataState, Field, ConfirmButton), `src/routes/` (RequireRole, NotAllowed, NotFound), `src/styles/` (tokens from docs/ui.md, base). `mock/server.mjs` follows P6 (401/403/404, 4 modes, 10 MB limit, one log line per request) and loads every `mock/routes/*.mjs`. `.gitignore` has `node_modules/` only.
Changed: sign-in does not call `/api/auth/login`: Hải's `01-auth.md` is not committed, and TEAM-DECISIONS §2.1 forbids calling an endpoint before its contract. It checks the demo accounts locally and builds the mock token `token-<user id>`.
Rejected: a first smoke test that ended by killing every `node.exe` (blocked as too broad); the server was run as a background task and stopped by id instead.
By hand: chose the temporary base over waiting; Hải replaces these files when his base lands.

#### 2026-11-27 — C6 My applications and C7 Application review (client/src/features/applications/)
Tool: Claude Code (Claude Opus 5.5).
Asked for: the React screens for C6 and C7 following docs/flows/, docs/ui.md and the Figma preview, after a plan I approved.
Kept: `routes.jsx` (/my/applications, /my/applications/:id, /review); C6 list of cards and detail (application, progress, interview, result; 404 for someone else's; "View my CV" opens the PDF in a new tab); C7 stats, search (300 ms, aborts the old request), status and sort filters, table that becomes cards below 768 px, pagination and rows per page, CSV export, "Continue to Interview Scheduling" enabled once one application is shortlisted; drawer beside the list from 1200 px and in its place below, with CV preview, note (n / 1000, 400 under the field, 409 → read-only, typed text kept), Reject behind a confirm and Shortlist Candidate; Esc and Close keep the filters and return focus to the row. Pure helpers `progress.js`, `labels.js` and `withQuery` in `reviewQuery.js`, each test watched failing first; 33 client tests pass; `vite build` passes.
Changed: the Position filter is left out until Hải's campaigns contract lists the positions (the `position` URL parameter still works); availability shows slot ids for the same reason.
Rejected: none.
By hand: not yet checked in a browser — the 4 mock modes, 3 widths and keyboard pass are still to do.

#### 2026-11-27 — C6/C7 flow tests against the mock (mock/tests/c6-c7-flows.test.mjs)
Tool: Claude Code (Claude Opus 5.5).
Asked for: mock tests for C6 and C7.
Kept: 24 node:test tests that start `mock/server.mjs` over HTTP in each mode (normal, empty, error, slow, and `MOCK_SCHEDULE=confirmed`) and send the requests the screens send, with paths built by the client's own `reviewQuery.js` (so client and mock cannot drift). They cover: only my own applications and no `note` (C6), 404 for someone else's, own CV 200 / other 403, 401/403 guards, default list and seed stats, filter + sort + page, stats unaffected by filters, no-match and past-the-end pages, CSV with the same filters across pages, drawer detail and 404, note save and the 1000-character 400, a decision changing only that application with the stats following, empty mode at 0, 500 in the agreed error shape, the ~2 s slow delay, and 409 SCHEDULE_CONFIRMED read-only. 53/53 mock tests pass.
Changed: none.
Rejected: none.
By hand: these run against my TEMPORARY server; rerun them when Hải's server replaces it.

#### 2026-11-27 — Hải's contract core merged into `trung` (docs/api 01–03, mock core)
Tool: Claude Code (Claude Opus 5.5).
Asked for: how `hai-contract-core` fits C5, then the merge and push.
Kept: the fit check, run rather than only read. My applications routes and data on top of Hải's server pass 29/29 unit tests on his real `freshDb`/`findRoute`, and a live run (login, current campaign open with the four positions, six slots, 201 A13, 409 duplicate, close, 409 closed, interviewer 403 on slots) matches the contract. Merge commit with Hải's `mock/server.mjs` kept over my temporary one; `mock/tests/helpers.mjs` now re-exports `mock/lib/testing.mjs`.
Changed: Hải's server did not read `MOCK_SCHEDULE=confirmed`, so one C6/C7 flow test failed; I added the switch to `mock/server.mjs` myself (two lines) and all 53 mock tests pass again.
Rejected: asking Hải to add the switch (we own that test, so we made the change).
By hand: chose to do the server change ourselves; pushed `trung`.

#### 2026-11-27 — C5 plan and Figma design preview (Figma file "clubflow", page "C5 Apply")
Tool: Claude Code (Claude Opus 5.5); Figma through the Figma MCP connector.
Asked for: a C5 plan, then after my approval a Figma preview, then the code.
Kept: plan `PA/PA3/plans/2026-11-27-trung-c5-apply.md` (flow doc → Figma → year 0–6 as contract → mock → client → helpers + HTTP test → App.jsx baseline → screen). In Figma: two new components, `SlotCheckbox` (Unchecked/Checked) and `FileField` (Empty/Chosen/Error); the screen at 1280, 768 and 360 built from the existing Sidebar, TopBar, MobileHeader, PageHeader, Field, Button and InfoBlock with the file's colour variables; a board of ten states (loading, error + Retry, not open, closed on open, already applied, errors after submit, submitting, 409 closed after submit with values kept, no slots, the success notice on C6 detail).
Changed: (1) slot labels show the time only ("09:00–09:20") with the day in the hint, because the date on every slot wrapped to two lines at 1280; the plan's `slotLabel` changed and `slotDay` was added. (2) the h1 was cut off at 360; the title now takes the full row and the badge wraps under it. (3) filled values were in the placeholder grey; set to ink. (4) the existing `FieldError` message was 12 px Regular, under the 16 px rule of docs/ui.md; the main component is now 16 px SemiBold, which also fixes it in C7. (5) the loading label was clipped.
Rejected: nothing yet.
By hand: asked for year of study 0–6 (a contract change, planned as contract → mock → client) and App.jsx as the routing baseline for Hải and Huy.

#### 2026-11-27 — C5 Apply screen and the App.jsx routing baseline (client/src/features/applications/ApplyPage.jsx, client/src/App.jsx)
Tool: Claude Code (Claude Opus 5.5).
Asked for: the code part of the C5 plan.
Kept: year of study 0–6 in three commits (contract, then mock, then client; empty is refused). `apply.js` helpers (position lookup, slot labels, already-applied check, the multipart body, reading each submit error) with unit tests, plus an HTTP flow test against the mock in normal, empty and error modes. `App.jsx` now builds its routes from each feature's `routes.jsx` through `routes/routeTable.js`, which reports duplicate paths, bad paths and unknown roles (with tests), and each member edits only their own array. The C5 screen follows `docs/flows/c5-apply.md` and the Figma frames: all checks run in the browser before sending; a summary that takes focus and links to each field; a counter of "n / 300 words"; slots as checkboxes; Submit sends one request even on a double click. 201 goes to the new application with "Application submitted. You can follow it here.", shown once. A duplicate goes to the existing one. A closed campaign shows a warning and keeps every value and the chosen file. A 500 or network error shows an alert. C6 detail shows the one-time notice. 50 client and 63 mock tests pass, and `vite build` passes.
Changed: (1) after a failed Submit the error summary did not take focus, because react-hook-form calls the invalid handler before the summary is on screen; focus now moves on the first render where the summary exists. (2) Signing in with the demo password failed: my temporary `AuthContext` compared `studentA-demo` case-sensitively. It now calls `POST /api/auth/login` from Hải's contract, as `docs/api/01-auth.md` says.
Rejected: none.
By hand: checks M1–M12 of the flow doc run in headless Edge (Playwright) at 360, 768 and 1280, 24/24: sign-in returns to the form, field errors and the summary, the 6 MB and PNG files are refused with nothing sent, 301 words, a double click sends one POST, the notice is gone after a reload, already applied, unknown position, closed campaign after filling (everything kept), slow, error with Retry, empty mode, no sideways scroll, keyboard order. Screenshots compared with the Figma frames.

#### 2026-11-27 — C5 final review fixes (client/src/features/applications/apply.js, ApplyPage.jsx)
Tool: Claude Code (Claude Opus 5.5), a separate reviewer session over the whole branch.
Asked for: the plan's final review of the C5 branch.
Kept: two Important findings, each fixed with a check that failed first. (1) A 400 naming no field (the mock's "The request body could not be read.", or a proxy error) showed nothing: `readSubmitError` now turns it into a visible failure alert (unit test). (2) The 409 "Applications for this campaign are closed." warning sat above the form, out of sight of the Submit button on a phone; it now takes focus, which also scrolls it into view (browser check M8-focus). 51 client and 63 mock tests pass; browser checks 25/25.
Changed: my first browser check for (2) passed before the fix, because it read the text of `<body>`; it now requires the focused element to be the warning itself.
Rejected: none. Seven Minor findings were left for later (listed in my report).
By hand: none.

#### 2026-11-27 — Important code-review findings fixed (mock/, docs/api/, client/src/routes/)
Tool: Claude Code (Claude Opus 5.5); review by `/code-review medium` in a separate session.
Asked for: fix the Important findings and record them in the docs.
Kept: each finding has a test that failed first (`mock/tests/mock-integrity.test.mjs`, `client/src/routes/routeTable.test.js`). (1) A CV named `CV-Nguyễn.pdf` crashed the mock when opened (ECONNRESET in the test): the CV `Content-Disposition` now has an ASCII `filename` and a UTF-8 `filename*`, and `server.mjs` answers 500 instead of stopping when Node refuses a header. (2) A campaign published after the old one closed never became current: the current campaign is the open one (else the latest closed), publishing answers `409 CAMPAIGN_ALREADY_OPEN` while another is open, and an older campaign's setup and slots do not carry over. (3) `PUT /api/campaigns/:id` without `departments` deleted every position: it is now 400. (4) Changing the slot duration left applications pointing at slots that no longer exist: `PUT /api/interview-setup` answers `409 SLOTS_IN_USE`; removing a position an interviewer is assigned to is `409 POSITION_IN_USE`. (5) The Executive and Interviewers landed on "Page not found" after sign-in, because `/campaign` and `/interviews` are not built yet: `homeFor()` picks the role's preferred home when it exists, else the first page the role may open (the Executive gets `/review`); with none, a "Nothing here yet" page; the menu shows only built pages. Contract changes are in the Changes sections of `docs/api/02`, `03`, `04` and README. 54 client and 74 mock tests pass; `vite build` passes; C5 browser checks 25/25 and sign-in per role checked in the browser.
Changed: the "Publishing again" example of `02-campaigns.md` now answers 409 (c-2026 is still open there), and publish checks the fields before the one-open-campaign rule so the first example still answers 400.
Rejected: picking "the newest open campaign" instead of refusing a second open one: with two open, `04`'s applications and `05`'s schedule would move to the new campaign.
By hand: asked to flag only the change to the temporary files (`AuthContext`, `LoginPage`, `NotFound`, `NotAllowed`, `AppShell`); they now read `homeOf()`/`isRegistered()` from `routes/appRoutes.jsx`.

#### 2026-11-27 — Mock tests restructured by what they test (mock/tests/, mock/lib/testing-http.mjs)
Tool: Claude Code (Claude Opus 5.5).
Asked for: the mock tests laid out like `hai-contract-core`'s `mock/` and split per flow.
Kept: `mock/tests/lib/` (one file per `mock/lib` file, new `db.test.mjs`), `mock/tests/routes/` (one per `mock/routes` file, handlers called without a server; new `campaigns.test.mjs` and `interview-setup.test.mjs` from the review-fix tests), `mock/tests/flows/` (one per `docs/flows/*.md`: `c5-apply`, `c6-my-applications`, `c7-application-review`, each in every mode it needs), `mock/tests/server.test.mjs` (what every route shares), `mock/tests/fixtures/` (request builders). The HTTP helpers moved next to Hải's `testing.mjs` as `mock/lib/testing-http.mjs`. The C6/C7 flow tests no longer copy the helpers (their URL-to-path code broke under a folder with a space). The mock starts with `PORT=0` in tests and prints the port it got, so test files running at once never share a port. Added: C5 slow mode and guards, C6 unknown id, a new application on C6, empty/error/slow per flow, C7 diacritics search, note hidden from the applicant, guards on detail/note/decision. 101/101 mock tests pass, three runs in a row. Run: `node --test "mock/tests/**/*.test.mjs"`.
Changed: (1) my first C7 decision test shortlisted A03, which the seed already has shortlisted; it now uses A06 (submitted). (2) an interviewer-403 check on the slots was written as a handler test, but the role check is in `server.mjs`; it moved to the C5 HTTP guards.
Rejected: none.
By hand: none.

### Huy

#### 2026-11-30 — Interview schedule contract (docs/api/05-schedule.md)
Tool: Antigravity.
Asked for: draft `docs/api/05-schedule.md` covering C8 and C9 (schedule generation, conflict resolution, manual slot assignment, draft save, CSV export, confirmation locks, and personal `/api/interviews` view) matching the `01`–`04` conventions and `docs/data-story.md`.
Kept: the 8 endpoint paths and role restrictions already proposed in `docs/api/README.md`, the `Schedule` and `InterviewRow` schemas, the exact error shape with `fields` and `details`, and the deterministic flow from `04-applications.md` (`A01` and `A02` both belonging to Student A and colliding at `09:00–09:20` so `conflict` is a real overlap, while `A07` and `A09` start `unassigned`).
Changed: first draft returned `404 Conflict` in the unknown interview id example and missed screening the remaining `submitted` applications (`A06`, `A08`, `A12`, `A13`) before calling `POST /api/schedule/confirm`; fixed the status text to `404 Not Found` and added the four decision calls right before confirm so `05-schedule.md` passes sequential `contract-check` execution cleanly.
Rejected: introducing a separate `/api/schedule/unassign` endpoint not listed in `README.md`; kept all manual slot edits on `PUT /api/interviews/:id` and conflict fixes on `POST /api/interviews/:id/resolve`.
By hand: verified that `A01` and `A02` stay two separate applications in the schedule, checked that adjacent slots (`09:00–09:20` and `09:20–09:40`) do not count as overlaps, and confirmed the `05-schedule.md` rows in `docs/api/README.md`.

#### 2026-11-30 — Assessments, results and notifications contract (docs/api/06-assessments-results.md)
Tool: Antigravity.
Asked for: write `docs/api/06-assessments-results.md` covering C10 and C11 (interviewer assessment submission/read, executive pass/fail result recording and publishing, and applicant in-app notifications) aligned with `04-applications.md` and `05-schedule.md`.
Kept: the 5 endpoint paths from `docs/api/README.md`, single assessment per confirmed interview (`409 ASSESSMENT_EXISTS`), strict assigned-interviewer check (`403 FORBIDDEN`), and keeping unpublished `result` hidden in `ApplicantView` until `/result/publish` runs.
Changed: added explicit checks and examples for `GET /api/me/applications/A01` both right after `PUT /api/applications/A01/result` (still `null`) and after `POST /api/applications/A01/result/publish` (visible), plus `409 APPLICATION_NOT_SHORTLISTED` on `A04` and `409 RESULT_NOT_SET` on `A03`, so the contract verifies visibility boundaries directly.
Rejected: adding a `PATCH /api/notifications/:id/read` endpoint not listed in `README.md`; kept notifications read-only for PA#3 as specified.
By hand: verified `A01` (pass, published) and `A02` (fail, unpublished) remain completely independent for Student A, and confirmed the `06-assessments-results.md` rows in `docs/api/README.md`.

#### 2026-11-30 — Post-confirmation read-only locks contract (docs/api/07-after-confirm.md)
Tool: Antigravity.
Asked for: write `docs/api/07-after-confirm.md` covering BR-14 post-confirmation lock examples across campaigns, interview setup, applications, and schedule, plus assigned-interviewer CV access.
Kept: the exact `409 SCHEDULE_CONFIRMED` error messages already implemented in `mock/routes/campaigns.mjs`, `interview-setup.mjs`, and `applications.mjs`, paired with `GET /api/applications/A01/cv` checks for `int-content` (200) and `int-comms` (403).
Changed: made sure the `PUT /api/campaigns/c-2026` and `PUT /api/interview-setup` bodies use valid payloads so the server tests the lock condition rather than failing validation first.
Rejected: duplicating `04-applications.md` CV endpoint tables; referenced the existing endpoint and added only the post-confirmation sequence examples.
By hand: checked each error message string against `mock/routes/campaigns.mjs`, `mock/routes/interview-setup.mjs`, and `mock/routes/applications.mjs` so `contract-check` assertions match verbatim.

#### 2026-11-30 — Schedule and assessments mock routes (mock/routes/schedule.mjs, assessments.mjs)
Tool: Antigravity.
Asked for: implement the mock route handlers for `05-schedule.md` and `06-assessments-results.md` using only Node built-in modules in the `{ method, path, roles, handler(ctx) }` format of `mock/routes/campaigns.mjs`, plus `node:test` unit tests.
Kept: `recomputeConflicts` using strict `[start, end)` interval checks (so adjacent 20-minute slots like `09:00–09:20` and `09:20–09:40` do not conflict), computing every `stats` counter from `ctx.list(...)` so `MOCK_MODE=empty` returns `0`, syncing `app.interview` onto `db.applications` on confirm so `applications.mjs` CV access works for assigned interviewers, and 13 new unit tests in `mock/tests/schedule.test.mjs` and `assessments.test.mjs`.
Changed: running an end-to-end check across all 104 examples in `01`–`07` against a freshly started `mock/server.mjs` caught that `POST /api/schedule/confirm` creates six notifications (`N01`–`N06`, one per confirmed interview) before `A01`'s result is published, so the published notification id is `N07` rather than `N03`; updated the example in `06-assessments-results.md` to `N07` and re-ran to 104/104 passing.
Rejected: storing `schedule` or `assessments` in separate top-level JSON seed files on disk when `db.schedule` already starts as `{ status: 'none' }` in `mock/lib/db.mjs` and assessments/notifications only exist after confirmation.
By hand: reviewed `mock/lib/db.mjs` and `mock/routes/campaigns.mjs` to ensure zero edits to Hải's or Trung's files, ran all 42 tests in `mock/tests/*.test.mjs`, and checked `MOCK_MODE=empty` and `MOCK_MODE=error` against the running server.

#### 2026-11-30 — Client API modules and helpers (client/src/features/schedule/, assessments/)
Tool: Antigravity.
Asked for: add the client-side API wrappers and pure validation/filtering helpers for C8–C11 in `client/src/features/schedule/` and `client/src/features/assessments/`, matching `client/src/features/applications/` so they work without `client/src/api/client.js` merged on `main` yet.
Kept: `schedule/api.js` and `assessments/api.js` wrapping every endpoint from `05-schedule.md` and `06-assessments-results.md` over `apiFetch` with relative `/api` paths, `scheduleHelpers.js` (`validateScheduleParams`, `filterScheduleRows` with Vietnamese diacritic folding, `summarizeScheduleRows`, `isScheduleReadyToConfirm`), `assessmentValidation.js` (`validateAssessment`, `validateResultDecision`), and 10 `node:test` unit tests.
Changed: kept `apiFetch` calls isolated in `api.js` and kept all pure logic in `scheduleHelpers.js` and `assessmentValidation.js` so unit tests run directly with `node --test` before Hải's `client/src/api/client.js` lands on `main`.
Rejected: importing `React` or scaffolding C8–C11 JSX pages before Hải's React foundation (`AppShell`, `DataState`, `AuthContext`, `vite.config.js`) is merged into `main`.
By hand: checked all validation limits and error messages against `05-schedule.md` and `06-assessments-results.md`, and ran all 70 tests across `client/src/features/**/*.test.js` and `mock/tests/*.test.mjs`.

#### 2026-11-30 — C8–C11 React screens (SchedulePage, MyInterviewsPage, ResultsPage, NotificationsPage)
Tool: Antigravity.
Asked for: merge Hải's React foundation from `origin/hai-client` into `huy`, align our API wrappers to `client/src/api/client.js`, and implement the four screens for C8–C11 (`SchedulePage`, `MyInterviewsPage`, `ResultsPage`, `NotificationsPage`) wired into `client/src/features/schedule/routes.jsx`.
Kept: Hải's shared `DataState`, `Field`, `useApi`, `usePageTitle`, and `format` utilities; inline accessible editors for `Edit` / `Resolve` / `+ Assign Slot` (no Bootstrap JS modals); role-scoped `/interviews` with PDF Blob CV viewing and one-time assessment submission; Executive Pass/Fail save + publish flow on `/executive/results`; and applicant notifications + outcomes on `/notifications`.
Changed: (1) Updated `schedule/api.js` and `assessments/api.js` from the planned `apiFetch` name to Hải's actual `api(path, { method, body, form, signal })` export after merging `origin/hai-client`. (2) Replaced an inline `minWidth: '180px'` style on the decision dropdown in `ResultsPage.jsx` with responsive Bootstrap columns (`col-12 col-sm-5 col-md-4`) so there are no fixed pixel container widths.
Rejected: modifying `client/src/App.jsx`, `client/src/app/routes.jsx`, or `client/src/auth/roles.js` (owned by Hải); exported all four routes through `client/src/features/schedule/routes.jsx` instead.
By hand: verified `npm run build` in `client/` succeeds with 0 errors and all 70 tests in `client/src/features/**/*.test.js` and `mock/tests/*.test.mjs` pass.

## PA#4

### Trung

This section covers only my part of the PA#4 work plan on branch `trung-work`: the applications API (C5–C7), CV storage and upload checks, R2–R4, S5, and application and CV ownership in S4. The entries were written afterwards, on 2026-12-02, from the old `AI-LOG.md` entries on branch `trung` and from `git log`; they were not written as the work went on. "Kept" means what is committed as the assistant produced it; it does not by itself mean that I reviewed it. A "By hand" line says "none" when I sent no prompt to correct the assistant's work and agree with it; a prompt that corrected the work is quoted there.

The server code was first written on the old branch `trung`, where the assistant built the whole server from my prompt "continue your work with the server". On 2026-12-01 I decided that my branch follows the work plan, so `trung-work` was rebuilt from `origin/main` with only the applications commits, replayed in their original order. Hashes below are the ones on `trung-work`. The base (Hải's server skeleton, schema, seed, sign-in) is not on this branch yet, so the tests cannot run on it alone.

How test weakening can be checked on this branch:

- Each rule's test was committed before the code for it: `git log --reverse --format="%h %s" origin/main..HEAD` shows a "(red)" test commit before each code commit. The red runs were done on the old branch; they were not repeated on `trung-work`, which has no base to run on.
- `git log --diff-filter=MD --no-textconv --oneline -- server/test` prints nothing: no test file was changed or removed after it was committed.
- `git log --no-textconv -G"\.(skip|only|todo)\b" --oneline -- server/test` prints nothing.

#### 2026-11-30 — Applications contract (docs/api/04-applications.md)
Tool: Claude Code (Claude Opus 5.5).
Asked for: (Written afterwards.) "your plan implementing server for PA4", then the answers to its three questions, then "continue your work with the server". The contract update came before any server code.
Kept: the changes to `04-applications.md`, committed alone as `78f2f5a` (on the old branch they were part of one contract commit with files 05–07, which belong to Huy).
Changed: three `## Changes` lines (2026-11-30): the seed puts an internal screening note on `A01`; the CV check reads the first bytes (`%PDF-`) and the size, and the server makes up the stored name; the file starts from a fresh seed and leaves no state for `05-schedule.md`.
Rejected: nothing recorded.
By hand: none. No fix prompt; I agree with the work.

#### 2026-11-30 — Applications: R2, R3, R4, S4, S5 (server/src/routes/applications.js and the services around it)
Tool: Claude Code (Claude Opus 5.5).
Asked for: (Written afterwards.) The single prompt "continue your work with the server"; this entry covers contract file 04 only.
Kept: red test then code for each rule: R2 `345e7d3` then `b189529`, R3 `2298adc` then `3d3de51`, S5 `64a96a9` then `6372f27`, R4 `83a9135` then `5c72a5e`, S4 own applications `d8d8185`, and the S1 review list, filters and CSV export `2b59abe` then `445b8f2`. The last two are part of the applications API, but the plan gives S1 to Hải, so he and I must agree who keeps them.
Changed: In the S5 red run only one of three S5 tests failed (the stored name and serving test): the 5 MB and HTML-file tests already passed on the R2 code (`b189529`), so they did not show the check missing. No test file of this group was changed after it was committed.
Rejected: nothing recorded.
By hand: none. No fix prompt; I agree with the work.

#### 2026-12-01 — S1: page and page size as query parameters (applications list)
Tool: Claude Code (Claude Sonnet 5.5).
Asked for: during planning a helper agent found that page size and offset were put into the SQL text; I chose "Fix first".
Kept: red test `2b6ac3c`, code `e929ab1`. Both values were already validated, so this closes a gap against the rubric's wording and is not a proven exploit. The test records the SQL sent to PostgreSQL because the HTTP behaviour was already safe. `3837f72` adds an HTML fixture named `cv.pdf` for the S5 check.
Changed: Mistake: the first version of the new test picked the campaign lookup query, which also has `ORDER BY ... LIMIT`, so it failed for the wrong reason. The assistant saw this in the red run, narrowed the selector to the applications query, saw it fail on `LIMIT 4 OFFSET 8`, and only then committed.
Rejected: nothing recorded.
By hand: none. No fix prompt; I agree with the work.

#### 2026-12-01 — S5: a Vietnamese CV file name is kept
Tool: Claude Code (Claude Sonnet 5.5).
Asked for: the assistant reported three bugs reproduced against a running server (campaign dates, NUL characters, CV file names) and offered to fix them, each with a failing test first; I answered "ok". Only the file-name bug is in my part.
Kept: red test `bef0dd3`, code `147d47a`. Multer memory storage with `defParamCharset: 'utf8'` keeps names such as `Hồ sơ.pdf`.
Changed: nothing in my part. The date and NUL fixes of the same request are not on this branch: they belong to Hải (S1). The old NUL fix also touched `routes/applications.js`; those two lines were left out here, so the NUL check is missing on `POST /api/applications` until Hải's version arrives.
Rejected: nothing recorded.
By hand: none. No fix prompt; I agree with the work.
#### 2026-12-03 — Documentation and folder structure (docs/, README.md, AGENTS.md)
Tool: Claude Code (Claude Opus 5.5).
Asked for: a new structure for the documents and the folders, with files removed, added or combined where it helps; I chose option B (regroup `docs/`), which the other members agreed to.
Kept: `docs/` regrouped with `git mv` into `design/` (data story, UI guide, flows), `team/` (`decisions.md`, was `TEAM-DECISIONS.md`; `architecture.md`, was `structure.md`, rewritten with the server, `checks/` and the PA#4/PA#5 files), `plans/` (BACKEND.md plan and handoff), `evidence/`. Graded root files and `docs/api/` stay where the rubrics and `contract-check` look. Every reference to a moved path was updated (comments in `client/src/` and `mock/tests/`, flow links, `FRONTEND.md`); the contract got a `## Changes` line in `README.md` and `01-auth.md` for the data-story path. New `README.md` as an index. `AGENTS.md`: PA#2 section removed (it is on the `PA2` branch), a Documents section and a short PA#4 server section added, and the contract-check line no longer names a path that does not exist. `.gitignore`: `.env` files and `docs/.instruction/`.
Changed: the first proposal renamed `docs/.instruction/` to `docs/course/`; kept the old name because `brief.md` quotes it in prompts that must stay as typed.
Rejected: merging the two `format.js` files into one date format: they print dates differently (`16/12/2026 09:00` and `16 Dec 2026, 09:00`), so one format would change other members' screens. Both formats were kept in one file instead (next paragraph).
Follow-up (same day): `npm run build` said `vite` was not recognized: `client/node_modules` did not exist in this fresh clone, fixed by `npm ci`. Then, with the team's agreement, Hải's part: `client/src/utils/format.js` merged into `client/src/lib/format.js` (his functions keep their output, renamed `formatLongDate`, `formatZonedTime`, `formatDateTime` so they do not clash; imports updated in the campaign, schedule and assessments screens), new tests for them, and the unused `client/src/routes/` (`routeTable.js` and its 7 tests) removed. `client/dist/` rebuilt.
By hand: (to fill in)
Checked: no link in a Markdown file points to a missing file (script over 24 files); `git diff` shows only path text outside the new and rewritten files; mock tests 114/114 pass; client tests 58/58 pass; `npm run build` passes.

#### 2026-12-04 — Applications on Hải's server base (merge, adaptation, contract-check, browser walk)
Tool: Claude Code (Claude Opus 5.5).
Asked for: "search other branch, Hai said he pushed"; then option 1 of three ("adapt in your own files") with "remove repeat helper if possible"; in the question dialogs, "I edit, you tell Hải" for the lines needed in his files and "Add export to config.js" rather than changing the tests' imports; then "Finish main→trung-work"; then "do 1 2 and 3" (this entry, contract-check, browser walk).
Kept: merge of `origin/main` into `trung-work` (`96a01c6`, committed by me: the commit-check hook refused the assistant's commit because of a `console.log` in Hải's `migrate-cli.js`); the six conflicts were additions on one side only or Prettier reformatting of the same code, and `main`'s version was taken. `744aa98`: in Hải's files, a `config` export read on first use and `export` on `toIsoString` and `findCurrentCampaign`. `dc21926`: the applications router in his `createXRouter({ pool, jwtSecret })` pattern with an error handler for its own errors; queries on his schema (`cv_original_name`, `application_availability`, `application_results`, `interview_setups.schedule_status`); new ids as the highest + 1 under a table lock, since his schema has no sequence; seed of A01–A12 with the A01 note and a sample CV each (`db/seed-applications.js`); `test/helpers.js`; two wiring lines in his `app.js` and `seed.js`. Removed as repeats: the old `activeCampaignId`, `findSetup`/`slotsOf`, `isConfirmed`, `tx` and `services/time.js` (his helpers, or a direct read of `interview_slots` and `interview_setups`).
Changed: the assistant first planned the two wiring lines as a separate commit for Hải; the commit-check hook refused commits that left the router and seed unwired, so they went into `dc21926`, named in its message. The first two browser-walk runs failed on the walk script, not the app (it read the session before the page loaded; it read the stats before they loaded); the third run had two failing checks, both from the script ("Clear filters" exists only when no row matches; the drawer loads the CV when it opens, before any click); after fixing the script, a fresh-seed run passed 46/46.
Rejected: changing the test files' imports (I chose a `config` export in `config.js` instead); building into the tracked `client/dist/` for the walk (built into a temporary folder).
By hand: none. No fix prompt; I agree with the work.
Checked: `npm test` 79/79 on a throwaway PostgreSQL 17 (Hải's 55, applications 24); seed run twice gives the same counts; `contract-check --only 04-applications.md` 26/26, 0 FAIL; browser walk 46/46 (record in `docs/evidence/c5-c7.md`); `git diff` since the merge shows no change in `docs/api`, `mock` or an existing test file. Still to tell Hải: CI's "Test server" step has no `DATABASE_URL`/`JWT_SECRET`, so the applications tests cannot pass there yet; his PA#4 entries in this file sit under `### Trung`.

#### 2026-12-01 — PA4 Express/PostgreSQL foundation
Tool: Copilot SDK in VS Code.
Asked for: implement the PA4 shared server foundation for the assigned backend work.
Kept: the contract-driven `/api` boundary, PostgreSQL through `DATABASE_URL`, explicit configuration checks, and offline Node HTTP/configuration tests.
Changed: added the Express server package and lockfile, environment example, validated configuration, error handling, startup entry point and initial HTTP/configuration tests. The pinned Multer dependency was updated to 2.5.0 after the audit identified a vulnerability in the earlier version.
Rejected: adding endpoints not in the contract, unrestricted CORS and weak JWT-secret fallbacks.
By hand: `npm ci --ignore-scripts` succeeded; 6 initial tests passed; the production dependency audit reported no vulnerabilities; syntax, startup and missing-`JWT_SECRET` checks passed.

#### 2026-12-01 — PA4 PostgreSQL schema, repeatable seed and authentication
Tool: Copilot SDK in VS Code.
Asked for: implement the shared database schema and repeatable demo seed, login/JWT verification, role middleware, consistent errors and initial HTTP security tests.
Kept: documented demo accounts, parameterized SQL, hashed passwords, and the unchanged API contract and mock.
Changed: committed auth/security tests first (`8ff05b4`), then added the initial PostgreSQL schema, migration runner, seed command/data, login and `/auth/me`, HS256 tokens with a maximum 24-hour lifetime, JWT verification and role guards (`358224a`).
Rejected: changes to `docs/api/` or `mock/`, CORS for arbitrary origins, and claims that unfinished business APIs were implemented.
By hand: after implementation, 13 tests passed; migrations and repeated seed runs on isolated PostgreSQL 17 kept the expected 5 users, 1 campaign, 3 departments, 4 positions and 6 slots; the production entry point authenticated a seeded account; startup without `JWT_SECRET` failed explicitly.

#### 2026-12-04 — PA4 foundation ported to the current repository layout
Tool: Copilot SDK in VS Code.
Asked for: carry the completed Express/PostgreSQL foundation, schema, seed and authentication into the updated `main` layout, preserve existing project content, and keep the PA4 brief focused on assigned implementation work rather than setup exchanges.
Kept: the current `origin/main` project files and regrouped `docs/design/`, `docs/team/`, `docs/plans/` and `docs/evidence/`; the existing API contract and mock; the completed server behavior and demo data.
Changed: brought the completed server onto a separate branch based on the updated `origin/main`; placed authentication, shared middleware, config, errors, database schema, seed and seed data under the new PA4 structure; added an ignore rule for local uploads; appended a concise implementation/scope/verification section to Hải's PA4 brief without copying prompts or setup acknowledgements.
Rejected: modifying `main`, overwriting existing project documents or changing the contract/mock as part of this port.
By hand: ran `npm ci --ignore-scripts`, `npm test` (14/14, including the relocated-schema migration check), and `node --check` for all 11 server source modules after the path changes; parsed the seed JSON; verified the new branch starts at `origin/main`, the existing `brief.md` and `AI-LOG.md` contents are intact as prefixes, and `git diff -- docs/api mock` is empty. A PostgreSQL recheck after moving the schema and seed could not run because both Docker contexts and local PostgreSQL were unavailable; the PostgreSQL runtime smoke test had passed before the move.

#### 2026-12-04 — PostgreSQL recheck after Docker Engine became available
Tool: Copilot SDK in VS Code.
Asked for: repeat the PostgreSQL migration, seed and runtime checks after the database container could be started.
Kept: the isolated PostgreSQL 17 container and throwaway credentials; no repository `.env` or database service configuration was added.
Changed: no application code; added the completed post-port database verification to the PA4 progress record.
Rejected: treating the earlier temporary Docker connection failure as a code or schema failure.
By hand: `npm test` passed 14/14; `npm run migrate` and two `npm run seed` executions passed on a fresh database with stable counts of 5 users, 1 campaign, 3 departments, 4 positions, 6 interview slots and 1 schema record; verified all five password hashes, production startup, login, `/auth/me`, and startup refusal without `JWT_SECRET`; stopped and removed the temporary container. `git diff -- docs/api mock` remained empty.

#### 2026-12-04 — R1 campaign publication tests
Tool: Copilot SDK in VS Code.
Asked for: begin the next PA4 backend task by adding HTTP tests for R1 before implementing campaign publication.
Kept: the contract's validation requirements, exact invalid-date response example, and requirement that a refused campaign stays a draft.
Changed: added four HTTP tests for valid publication, required campaign fields, date order and position quota; recorded the R1 test status in the PA4 brief.
Rejected: changing `docs/api/` or `mock/`, or implementing the campaign endpoint before committing its failing tests.
By hand: ran `node --test test/r1-publish-campaign.test.js`; all four tests failed because the campaign route is not implemented (404 instead of the expected 200/400). No implementation was included in this test-first commit.

#### 2026-12-04 — R1 campaign publication implementation
Tool: Copilot SDK in VS Code.
Asked for: proceed from the committed red tests to implement campaign publishing.
Kept: the R1 contract, existing auth and error response patterns, and the one-open-campaign database constraint.
Changed: added the Executive-only `POST /api/campaigns/:id/publish` route, validation for campaign fields and nested departments/positions, the draft-to-open update, and handling for an already-open campaign; mounted the route and expanded the HTTP tests to cover success, validation, authorization, missing campaigns and state conflicts.
Rejected: changes to `docs/api/` or `mock/`.
By hand: `node --test test/r1-publish-campaign.test.js` passed 8/8; `npm test` passed 22/22. Successful publication returns the documented campaign shape and `+07:00` date-times; validation errors leave drafts unchanged.

#### 2026-12-04 — Campaign read API tests
Tool: Copilot SDK in VS Code.
Asked for: continue the PA4 campaign work with public and Executive campaign read endpoints.
Kept: the documented visibility rules for current campaigns, campaign details and the Executive list.
Changed: added HTTP tests for current-campaign selection, campaign visibility by status/role, and the Executive-only summary list.
Rejected: changes to `docs/api/` or `mock/`, and work on campaign writes or interview setup in this task.
By hand: before adding the routes, `node --test test/r1-publish-campaign.test.js` had four failures: the new read requests received 404 because those endpoints did not exist; the existing eight R1 cases still passed.

#### 2026-12-04 — Campaign read API implementation
Tool: Copilot SDK in VS Code.
Asked for: continue with the planned campaign read endpoints after the test-first commit.
Kept: the contract's open-then-latest-closed current campaign rule, public visibility for published campaigns, Executive-only draft visibility, and Executive-only campaign listing.
Changed: added the three GET routes, shared campaign loading/response mapping, and optional authentication for public campaign details; extended the HTTP tests for empty/current fallback behavior, draft visibility, published detail access, list shape and role checks; recorded the assignment in the brief using its existing Task/Prompt structure and a paraphrased task description.
Rejected: changes to `docs/api/` or `mock/`, and campaign write or interview-setup endpoints in this task.
By hand: `node --test test/r1-publish-campaign.test.js` passed 13/13; `npm test` passed 27/27. `git diff -- docs/api mock` remained empty.

#### 2026-12-04 — Campaign write API tests
Tool: Copilot SDK in VS Code.
Asked for: implement the next campaign task test-first, covering creation of drafts and full-campaign updates.
Kept: the contract's draft allowances, Executive role restriction, open-campaign publish checks, position-use protection and confirmed-schedule lock.
Changed: added ten HTTP cases for campaign creation, draft replacement, open-campaign validation, protected positions, schedule confirmation and authorization.
Rejected: changes to `docs/api/` or `mock/`; the campaign contract remains the authority.
By hand: `node --test test/campaign-write.test.js` had nine expected failures because the POST and PUT routes are not implemented yet (404); the missing-campaign case already returned its expected 404.

#### 2026-12-04 — Campaign creation and full updates
Tool: Copilot SDK in VS Code.
Asked for: implement Executive-only campaign creation and full updates while respecting draft flexibility, publish validation, protected positions and the confirmed-schedule lock.
Kept: the existing API contract, transactional database pattern and server-generated IDs for new campaign records.
Changed: added draft creation and full campaign replacement; preserved valid child IDs, validated open and closed campaign updates, and refused removal of positions with applications or interviewer assignments. Corrected the test database's SQL dispatch so DELETE statements cannot be mistaken for SELECTs, and made its retained-child assertions campaign-scoped.
Rejected: changes to `docs/api/` or `mock/`, and edits after a schedule is confirmed.
By hand: `node --test test/campaign-write.test.js` passed 13/13; `npm test` passed 40/40; `git diff --check` passed and `git diff -- docs/api mock` remained empty.

#### 2026-12-04 — Campaign close API
Tool: Copilot SDK in VS Code.
Asked for: complete the campaign lifecycle with the documented Executive-only close endpoint.
Kept: the contract's open-only transition, error codes, response shape and existing authentication.
Changed: added `POST /api/campaigns/:id/close` with a row lock and transactional status update; added HTTP coverage for success, invalid states, missing campaigns and role access.
Rejected: changes to `docs/api/` or `mock/`.
By hand: committed the close tests before implementation; campaign HTTP tests passed 17/17 and `npm test` passed 44/44.

#### 2026-12-04 — Interview setup API and slots (C4)
Tool: Copilot SDK in VS Code.
Asked for: implement the documented Express/PostgreSQL interview setup reads, save operation and applicant/Executive slot list.
Kept: the contract's roles, validation rules, `SCHEDULE_CONFIRMED` lock, `SLOTS_IN_USE` behavior and Vietnam-offset slot format.
Changed: added the room/interviewer lists, campaign-specific setup read and replacement, and generated slot routes. Extracted the shared transaction helper for the campaign and setup writes; added test coverage for roles, validation, slot preservation, no-setup and no-active-campaign cases.
Rejected: changes to `docs/api/` or `mock/`; BACKEND.md remains Trung's task.
By hand: committed the red HTTP tests first; `node --test test/interview-setup.test.js` passed 11/11 and `npm test` passed 55/55. A fresh PostgreSQL 17 migration/seed and live HTTP smoke test passed; the throwaway container was stopped and removed.

#### 2026-12-04 — PA4 brief task/prompt format
Tool: Copilot SDK in VS Code.
Asked for: present the PA4 tasks in the existing Task/Prompt format, describing the substantive work naturally rather than copying short acknowledgements.
Kept: the earlier PA3 prompt history and all existing task facts.
Changed: organized the PA4 foundation, R1 publication and campaign-read work under numbered task headings with a paraphrased prompt, tool and goal; retained completion and verification details.
Rejected: rewriting earlier PA3 entries or inventing PA5 task prompts; no standalone PA5 task section exists in the current brief or AI-LOG.
By hand: checked that the diff is confined to the newly written PA4 brief section and does not change `docs/api/` or `mock/`.

### Huy

#### 2026-12-06 — Red HTTP tests for R5–R8 and S4 (schedule and assessments)
Tool: Antigravity (Gemini 4 Carbon).
Asked for: implement Huy's assigned PA#4–PA#6 work following the team work plan, starting test-first with HTTP rule and ownership tests for C8–C11.
Kept: the existing PA#3 contracts (`05-schedule.md`, `06-assessments-results.md`, `07-after-confirm.md`), mock server, and Hải's 55 server tests on `main`.
Changed: fast-forwarded `huy` onto `origin/main` (`598a9c3`) and added `server/test/helpers/schedule-test-pool.js` (strictly verb-dispatched SQL test pool per the PA#5 rule) plus 17 HTTP tests across `r5-schedule-generate.test.js`, `r6-schedule-conflicts.test.js`, `r7-schedule-confirm.test.js`, `r8-assessments-results.test.js` and `s4-schedule-assessments.test.js`, committed red in `5578ce9`.
Rejected: combining tests and implementation in one commit, editing `docs/api/` or `mock/`, or skipping rule ID prefixes on test names.
By hand: ran `npm --prefix server test` before committing `5578ce9`; confirmed all 55 existing tests passed and all 17 new tests failed with 404 because the C8–C11 routes were not mounted yet.

#### 2026-12-06 — Schedule, interviews, assessments, results and notifications APIs (C8–C11)
Tool: Antigravity (Gemini 4 Carbon).
Asked for: implement the Express/PostgreSQL endpoints for C8–C11 so the committed R5–R8 and S4 HTTP tests pass without altering contracts, mock or test files, and prepare Huy's `BACKEND.md` handoff.
Kept: all contract status codes, field error messages, `+07:00` timestamps, parameterized SQL queries, and `interview_setups.schedule_status = 'confirmed'` lock compatibility with Hải's campaign and setup routes.
Changed: added `saved_at`/`confirmed_at` on `interview_setups` and `type`/`application_id`/`title` on `notifications` in `server/db/schema.sql`; implemented `server/src/services/schedule-rules.js`, `server/src/data/schedule.js`, `server/src/routes/schedule.js` and `server/src/routes/assessments.js`; mounted both routers in `server/src/app.js` (`d359fa3`); wrote `docs/plans/2026-12-06-huy-backend-handoff.md` with verbatim test names and Appendix A walkthroughs (`fc40df0`).
Rejected: editing any committed test in `server/test/`, adding extra npm dependencies, or adding a second `.sql` file in `server/db/` that would break `migrations.test.js`'s single-`schema.sql` assertion.
By hand: verified `npm --prefix server test` passed 73/73, `git diff -- docs/api mock server/test` was empty, and Prettier formatting passed on all new server modules.

## PA#5

### Hải

#### 2026-12-04 — formatter, linter and CI gates
Tool: Copilot SDK in VS Code.
Asked for: continue Hải's assigned PA#5 work one step at a time, rechecking each task before proceeding.
Kept: the client, mock and server test commands; the existing member ownership boundaries; the earlier PA3 and PA4 records.
Changed: added pinned ESLint/Prettier dependencies to `client/`, a fail-capable linter and formatter check, and a GitHub Actions workflow for the same gates, all three test suites and the client build. The workflow uses a disposable PostgreSQL 17 service for migration and two seed runs. Added commands to `AGENTS.md`.
Rejected: no change to `docs/api/` or `mock/`; no invented historical or remote CI runs; `HARNESS.md` remains Huy's assignment.
By hand: clean client and server installs passed; formatting and lint passed; an intentional unused-variable probe made ESLint fail as expected. Client tests passed 58/58, mock tests 114/114 and server tests 55/55. The client build passed in a temporary output directory to avoid touching the tracked bundle. `npm audit` reported advisories in the existing React Router and Vite dependency lines; no breaking upgrades were included. GitHub Actions has not run because this branch is not pushed yet.

#### 2026-12-04 — PA#5 rules from PA3 and PA4 incidents
Tool: Copilot SDK in VS Code.
Asked for: use real earlier incidents to make the assistant rules more specific while preserving all previous milestone entries.
Kept: the existing PA3 and PA4 entries in `brief.md` and `AI-LOG.md`.
Changed: added a replacement-update rule from the PA3 missing-`departments` incident (`27e6eca`), and a SQL-test-double rule from the PA4 `DELETE`/`SELECT` dispatch defect (`148c0d1`).
Rejected: rewriting earlier entries, claiming a GitHub run that has not happened, or taking over Huy's `HARNESS.md`.
By hand: checked both commit references against the repository history and verified `git diff --check`.

### Huy

#### 2026-12-06 — HARNESS.md, local gate verification and PA6 demo preparation
Tool: Antigravity (Gemini 4 Carbon).
Asked for: complete Huy's PA#5 and PA#6 deliverables from the work plan (`HARNESS.md`, `checks/gates-final.txt`, and Interviewer/assessment/results demo & viva preparation).
Kept: strict evidence rules from the work plan (no invented CI history or synthetic incidents; honest statement that PA#2/PA#3 had no GitHub Actions and that local Windows verification lacked a local PostgreSQL daemon).
Changed: wrote `HARNESS.md` covering the team, gate table, fresh-copy instructions (including Windows `core.autocrlf=false` so Prettier's LF check matches Linux CI), the five-commit `AGENTS.md` timeline (`3f23256` to `598a9c3`), four real PA#3/PA#4 incidents (`27e6eca`, `27bff9c`, `cb07eee`/`0b3225a`, `148c0d1`), human gates, and retrospective improvements; captured all six Node/Vite gates verbatim in `checks/gates-final.txt` (`7b9bf68`); added `docs/plans/2026-12-06-huy-pa6-demo-guide.md` (`fc40df0`).
Rejected: weakening Prettier's `endOfLine` rule in `.prettierrc.json` when `core.autocrlf=true` caused CRLF warnings on Windows, or fabricating `checks/ci-runs.png` before pushing to GitHub Actions.
By hand: set local `core.autocrlf=false`, refreshed working tree to exact Git LF blobs, and verified `format:check`, `lint`, `client test` (58/58), `mock test` (114/114), `server test` (73/73) and `client build` all exited 0.

## PA#6

### Hải

#### 2026-12-07 — Application API integration and Huy's C8–C11 demo
Tool: Copilot SDK in VS Code.
Asked for: review Huy's and Trung's branches against the remaining team plan, integrate the compatible work on the current main base, push when safe, and create Huy's real demo recording if one was still missing.
Kept: the current `main` base, the existing application and scheduling contracts, Huy's C8–C11 routes and tests, and the repository's existing demo seed conventions.
Changed: selectively integrated the applications/CV API work, demo records and PostgreSQL integration test from Trung's older branch rather than merging that branch wholesale. Pushed `e80efd6` to `main`. The real UI dry-run exposed two integration defects: PostgreSQL `DATE` values were parsed as local-midnight timestamps and displayed one day early in Vietnam, and the Executive results page did not reload saved results. Added a PostgreSQL DATE type parser, returned saved result state in the Executive applications list, updated the results screen to render that persisted state, and added regression assertions; pushed the fixes as `c9b3e40`. Recorded Huy's C8–C11 flow as a 49-second WebM and retained the complete Playwright script as session artifacts.
Rejected: merging Trung's entire branch, which was based on an older project revision; changing the API contract or mock; force-pushing; and treating the pre-generation empty schedule as an API failure.
By hand: server tests passed 73/73, PostgreSQL integration passed 1/1 on a separate migrated and seeded regression database, client tests passed 58/58, and Prettier, ESLint and the production build passed. The browser demo verified the six-row schedule, conflict resolution, assignments, persistence after reload, schedule confirmation, interviewer assessment, unpublished-result privacy and the applicant's published PASS notification. GitHub Actions run [#6](https://github.com/nguyenshai/clubflow/actions/runs/47686111002) for `c9b3e40` succeeded. Both `main` and `hai-pa6-integration` point to `c9b3e40`.

#### 2026-12-07 — PA#4 applications backend write-up and submission checks
Tool: Copilot SDK in VS Code.
Asked for: complete Hải's remaining PA#4 backend work for submission, document the integrated server, verify the rule and contract evidence, and preserve the existing AI-LOG and brief history.
Kept: the current `hai-pa6-submission` base, the existing application/API behavior, the earlier PA3–PA6 records, and the rule that Trung's stale branch must not be merged wholesale.
Changed: wrote the root `BACKEND.md`; added application integration checks for R2, R3, R4, S1, S4 and S5 plus the S3 CORS check and S2 test label; aligned the applications contract examples and architecture tree with the integrated server; linked `BACKEND.md` from `README.md`. Recorded a real C7 Executive review walkthrough as a WebM and retained its Playwright script in session storage.
Rejected: rewriting earlier log entries, claiming that the historical C5–C7 evidence was repeated in full, or changing files outside the backend submission scope.
By hand: `contract-check` passed all 26/26 application examples; server unit tests passed 74/74 and PostgreSQL integration tests 7/7; ESLint and the client production build passed. The repository's default Prettier check reports existing CRLF worktree line endings under global `core.autocrlf=true`; the same client files pass Prettier with CRLF specified, without mass-rewriting unrelated files. `git diff --check` passed.

#### 2026-12-07 — PA#4 and PA#5 self-assessment
Tool: Copilot SDK in VS Code.
Asked for: write an evidence-based team self-assessment for PA#4 and PA#5 against their official rubrics, retaining the existing PA#3 assessment.
Kept: the PA#3 report, the official criterion weights, the branch's test and CI evidence, and the requirement to state missing evidence rather than claim unverified work.
Changed: appended separate PA#4 and PA#5 score tables to `SELF_ASSESSMENT_REPORT.md`, with evidence per criterion and proposed totals of 87/100 for each milestone; documented the incomplete full real-API walkthrough, full contract run and PA#5 final gate/screenshot artifacts.
Rejected: treating PA#3's mock contract run as a full backend contract run, or claiming the stale `checks/gates-final.txt` and absent `checks/ci-runs.png` as current final-commit evidence.
By hand: read both rubrics and the team work plan, checked the score arithmetic and preserved the original PA#3 section; `git diff --check` passed.

#### 2026-12-07 — Publish the assessment and prepare the remaining-work checklist
Tool: Copilot SDK in VS Code.
Asked for: publish the completed assessment work on `main` and prepare a DOCX in the `deadline` folder listing the outstanding submission tasks.
Kept: the newest `origin/main` changes, the existing separate submission branch, truthful evidence boundaries, and the team's 07/12 submission schedule.
Changed: merged the latest `origin/main` into the assessment branch; supplied the PostgreSQL 17 CI service credentials to the server-test step, then isolated the API integration suite in its own PostgreSQL 17 job after the first Actions run exposed mutated seed data; corrected the `HARNESS.md` gate descriptions; prepared a prioritized checklist DOCX with owners, evidence needed and deadlines.
Rejected: force-pushing, treating the PA#3 mock contract result as a real-server run, or presenting missing final evidence as completed.
By hand: used disposable PostgreSQL 17 for migration, repeatable seed, server tests and integration tests; confirmed the final tag is absent from both local and remote refs.
Checked: server tests 98/98; PostgreSQL integration 7/7 on a separate fresh database; mock 114/114; client tests 58/58; client lint/build pass; CRLF-aware Prettier passes. The default Windows Prettier check still reports CRLF-only differences. The first remote Actions run passed through server tests but failed integration because the earlier suite had changed the shared seed; the isolated integration job is pushed and its Actions rerun remains pending. `git diff --check` passes.

#### 2026-12-07 — Integrated build evidence and PA#4–PA#6 submission handoff
Tool: Codex in ChatGPT.
Asked for: complete the remaining integrated-build checks and submission materials, append to the existing brief and log in their established format, and explain how to submit two separate PA#4 and PA#5 archives.
Kept: the integrated main base, Hải's isolated integration gate, earlier dossier entries, the published API shape, and the team's sign-off step for the final tag and Classroom submission.
Changed: brought the campaign sequences and ordering changes from Trung's `7357881` into the local submission branch. Added a forward migration so a database with the original schema can upgrade in place. Carried over the campaign ID, ordering and concurrent-save tests and extended the migration test to cover the new file. Collected fresh local gate output, contract output and an actual Actions screenshot. Prepared the PA#6 slides and browser recording and added the two-archive handoff.
Rejected: replacing Hải's workflow with the red `trung-work` workflow, adopting Trung's separate destructive seed reset or upload cleanup, altering the supplied checker, replacing old log entries, and presenting earlier GitHub Actions runs as runs of the new local commit.
By hand: the team had control of the GitHub repository visibility. After it became public, Codex verified the successful [main run #16](https://github.com/nguyenshai/clubflow/actions/runs/47740661002) and the failed [trung-work run #17](https://github.com/nguyenshai/clubflow/actions/runs/47744296238). Testing used disposable databases and sample accounts and CVs.
Checked: the fresh-clone gate run passed 58 client, 114 mock, 103 Express and 7 application integration tests plus formatting, lint, migrate, repeated seed and build. The original course checker passed 104/104 examples against Express. The migration rehearsal preserved 12 previously seeded application rows. The browser walkthrough used the production bundle, with repeat loads of interview setup, schedule and published results. The failure drills checked invalid campaign publication (R1), premature schedule confirmation (R7) and cross-applicant access (S4).

## PA#4 and PA#5 rubric audit follow-up

#### 2026-12-07 — Independent contract examples and repeatable demo seed
Tool: Codex in ChatGPT.
Asked for: fix submission gaps identified by the rubric audit, keep an accurate history, and prepare separate PA4 and PA5 ZIP files under the deadline folder.
Kept: the existing endpoint and response contracts, isolated CI jobs, earlier log entries and the existing production frontend.
Changed: `27e6e11` added standalone API setup to the schedule, results and after-confirm contract files. `09e5e28` adapted Trung's seed regression, and `28a683a` adapted the transactional database reset and restart of identity sequences. The reset removes only discarded CVs recorded by that database. Updated the backend instructions, harness, evidence and self-assessment and captured the full Actions history.
Rejected: carrying state from one API file to the next in the PA4 grading evidence, sweeping unrelated files out of the upload directory, rewriting earlier entries, and counting prior GitHub Actions runs as runs on the new local commit.
By hand: the team uploads the archives to their respective Classroom assignments. The PA5 archive contains a local `final` tag in its included repository.
Checked: all 130 independent contract examples passed with the unchanged course checker. Fresh-clone gates passed: 104 Express, 7 PostgreSQL application integration, 58 client and 114 mock tests, plus format, lint, migrate, repeated seed and build.
