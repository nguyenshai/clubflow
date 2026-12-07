# PA#4 — Trung (applications: C5, C6, C7 on the Express server)

The PA#3 brief is below, unchanged, and stays in the history of this file. This section is what Trung gave the assistant for PA#4, for his part of the work plan only. Hải's and Huy's parts of the server are in their own sections.

## How to read this section

- **Tool:** Claude Code, in the team repository on Trung's machine: Claude Opus 5.5 for the 2026-11-30 session and Claude Sonnet 5.5 from 2026-12-01.
- **Materials the assistant was pointed at:** `docs/.instruction/pa4/` (the PA#4 rubric, which is the PA#4 brief, the ClubFlow final project brief, `contract-check.mjs` and its README), the contract in `docs/api/`, the PA#3 mock in `mock/` (the reference behaviour), `docs/data-story.md`, `AGENTS.md`, and from 2026-12-01 `docs/.instruction/PA4-PA6-work-plan.docx` (the team's work plan, in Vietnamese).
- **Prompts are copied exactly as typed**, in the order given, with answers to the assistant's questions under the prompt they belong to. The order is the order of the work; two sessions used two models.
- **Only prompts that decided something in my part are listed.** Prompts about Docker, hosting, the commit hook, the rubric audit and the work of Hải and Huy are left out of this section.
- **My part (work plan):** the applications API (C5–C7), CV storage and reading and the upload checks, R2, R3, R4, S5, and application and CV ownership in S4. Others' parts (server skeleton, schema, seed, sign-in, campaigns, S1 to S3 on their own files, the schedule, assessments, R5 to R8) are not asked for here.

## Prompts, in order

### 1. Plan (2026-11-30)

```text
your plan implementing server for PA4
```

### 2. Decisions on the plan's three questions (2026-11-30)

```text
1. a
2. try commit, hook will allow when it see that the commit valid
3. use docker container to setup postgreSQL
```

(1 = the assistant builds the whole server on `trung`; 2 = commit each red test and each implementation as it is finished; 3 = PostgreSQL 17 in a Docker container. Answer 1 is replaced by prompt 6.)

### 3. Build the server (2026-11-30)

```text
continue your work with the server
```

(The applications part of what this produced is the commits from `345e7d3` to `5c72a5e` on `trung-work`.)

### 4. Fix before going on (2026-12-01)

In answer to the assistant's questions during planning, Trung picked "Fix first" for two findings. One is in my part: page size and offset were put into the SQL text of the applications list.

### 5. Fix the three bugs (2026-12-01)

```text
ok
```

(Accepts the assistant's offer to fix three bugs it had reproduced, with a failing test first for each. The CV file-name bug is in my part.)

### 6. Follow the work plan, not the whole server (2026-12-01)

```text
can you make a separate folder (archive this current work folder somewhere along with the branch, if the branch not possible use different branch instead) and clone the current main branch and merge work from my brnach to the new clone one?
```

```text
i want to ignore the old branch, start this clone as fresh new work branch from main
```

```text
my work should follow the @docs/.instruction/PA4-PA6-work-plan.docx not the full work of my work
```

(Choices in the question dialogs: documents review "Skip"; "Main plus my work"; then "Only my part (Recommended)". This replaced answer 1 of prompt 2: the assistant builds my part only.)

### 7. Handoff and scope check (2026-12-01)

```text
make a handoff document of @docs\ of our work
```

```text
what does this new branch cover, does it cover all the work marked as mine task in @docs/.instruction/PA4-PA6-work-plan.docx
```

## The constraints for my part

These come from the plan the assistant proposed and I approved on 2026-11-30, cut down to what concerns the applications work.

### What to build

The applications endpoints of `docs/api/04-applications.md`, so the PA#3 front end runs on the server instead of the mock: `POST /api/applications`, `GET /api/applications` (review list: search, filter, sort, page), `GET /api/applications/:id`, `GET /api/applications/:id/cv`, `GET /api/applications/export`, `PUT /api/applications/:id/note`, `POST /api/applications/:id/decision`, `GET /api/me/applications` and `GET /api/me/applications/:id`. The contract is the authority: when the server needs something different, change the contract first, in its own commit, with a line under `## Changes`; never change the contract to fit the code silently.

### Rules and flaws in my part, enforced by the server and proved by tests

- **R2** an application is checked before it is stored: a PDF of at most 5 MB, a statement of at most 300 words, availability only from the club's slots, the campaign open, one message per field.
- **R3** one application per position: a second one answers 409 with the existing id.
- **R4** a decision changes one application only; the note stays on its application.
- **S4** (applications) an applicant sees only their own applications and CV; another student's application answers 404; the screening note never reaches an applicant or an interviewer; the Executive reads the review list.
- **S5** uploads: at most 5 MB; the file must start with `%PDF-`; stored under a name the server makes up in `UPLOAD_DIR`; served only as `application/pdf`; a refused file does not stay stored; a Vietnamese file name is kept for display.

### Order of work

1. The test first, red, committed. Then the code, committed. One pair per rule or flaw, named with its id first (`R3 second application for the same position returns 409`).
2. Never change a test, the contract or the seed to make something pass: stop and say so. After every change, read `git diff -- server/test docs/api`.
3. Contract changes go in before the code that needs them, in their own commit.
4. `docs/api/04-applications.md` works on its own on a fresh seed.
5. No new package without a team decision. No `.env`, secret, real CV or real student data in the repository or in a prompt.

### How done is checked

- On the team's base (Hải's server): `npm ci --ignore-scripts` in `server/`, `.env` from `.env.example`, `npm test` on an empty database, `npm run seed && npm start`.
- `node tools/contract-check.mjs --base http://localhost:3001 --only 04-applications.md` on a freshly seeded server: no FAIL.
- C5, C6 and C7 walked in a browser on the real server with the demo accounts; the record is `docs/evidence/c5-c7.md`.
- On `trung-work` alone none of this can run yet, because the base is not on the branch.

---

# PA#3 — Trung (C5, C6, C7: applications)

## How to read this section

- **Tool:** Claude Code (Claude Opus 5.5), run in the team repository.
- **Materials given to the assistant:** the PA#3 assignment folder (`PA3.txt`, the PA#3 rubric PDF, the ClubFlow final brief PDF, `contract-check.mjs` and its README as PDFs), the team split `ClubFlow-PA3-Phân-công-nhiệm-vụ-nhóm.docx`, and `TEAM-DECISIONS.md`.
- **Prompts are copied exactly as typed**, typos included, in the order given. They are not rewritten afterwards. A short line under each prompt says what it was for.
- **Answers** typed into the assistant's question dialogs are quoted under the prompt they belong to. Where the dialog offered fixed options, the chosen option is given.
- **Sessions.** The work ran in separate Claude Code sessions. A new session starts without the previous conversation, so the first prompts of a session re-read the team documents and re-state the task (for example "my task on this PA" in Session 2 repeats what Session 1 had already planned). These repeated prompts are kept, because they are what the assistant was actually given.
- **Skills.** Some prompts name a Claude Code skill (`/superpowers:writing-plans`); others made the tool load one by itself (assignment workflow, executing plans, test-driven development, docx). The skill text is the tool's, not ours, so it is not copied here.

## Session 1 — 24/11/2026: plan, team decisions, contract, mock, client helpers

### Task 0: Read the assignment, plan Trung's part, propose team decisions

#### Prompt #1

```text
read @PA\PA3\ and summarize the task for this assignment
```

Purpose: get a summary of the PA#3 assignment and rubric.

#### Prompt #2

```text
inspect my task (Trung) on @PA\PA3\ClubFlow-PA3-Phân-công-nhiệm-vụ-nhóm.docx . Then draft a plan step by step work to delivery these /superpowers:writing-plans
```

Purpose: turn Trung's share of the team split into a step-by-step plan.

#### Prompt #3

```text
settle them in a doc/ folder yourself then it will be deliver to other member. Draft our your suggestion first
```

#### Prompt #4

```text
i mean the P1-P10, you suggest solution for each one yourself first
```

Purpose (#3–#4): have the assistant propose a solution for each open team question P1–P10 and write them into a document for the other members.

#### Prompt #5

```text
ok
```

Purpose: approve the proposed P1–P10 document (written as `.md` and `.docx`).

The team agreed the proposed decisions P1–P10 (error shape, ids, slots, closing the campaign, read-only lock, mock structure, client foundation, application object, sample data, timeline) on 24/11/2026.

### Task 1: Applications contract (docs/api/04-applications.md)

#### Prompt #1

```text
ok now conduct my tasks, step by step and ask me if  something need resolve
```

Purpose: carry out the plan task by task, asking before any decision that is ours to make.

Answers given to the assistant's questions before it started:

```text
P1–P10: "Make this the final decisions for these problem, they all agreed"
README rows: send the rows to Hải as a snippet, do not edit his README
Git identity: "Châu Vũ Trung" with the student e-mail, for this repository only
Next steps: write the mock handlers with their own tests after the contract; the assistant pushes to origin/trung
```

### Task 2: Applications mock routes and data

No new prompt: the assistant continued from "conduct my tasks, step by step" (Task 1) with the plan's Task 2, after the answer "write the mock handlers with their own tests after the contract".

### Task 3: Client helpers (validation, review URL state, API calls)

No new prompt: continued from the Task 1 request with the plan's Task 3.

## Session 2 — 27/11/2026: UI guide, repository clean-up and structure

### Re-reading the team context (start of a new session)

#### Prompt #1

```text
read and summarize @resources\TEAM-DECISIONS.md
```

#### Prompt #2

```text
my task on this PA
```

Purpose (#1–#2): the new session had no memory of Session 1, so these re-load the team decisions and Trung's remaining tasks (repeats Session 1, Task 0). The answer also showed that Hải's and Huy's branches had no PA#3 work yet.

### Task 4: Shared UI guide (docs/ui.md)

#### Prompt #1

```text
alright, C6 and C7 first. But first what is the current web style?
```

Purpose: describe the PA#2 style before building the C6/C7 screens.

#### Prompt #2

```text
create a docs/ui.md plan to unify and inform other member work about creating a UI. Plan out here first
```

Purpose: one UI guide for the whole team, outlined in chat before writing it.

Answer given to the assistant's questions about the outline:

```text
1. Your suggest
2. English
3. only docs/ui.md now, ill inform him
```

(1: Hải's `index.css` palette as the base; 2: write the guide in English; 3: no `client/` files yet, Trung tells Hải.)

### Task 5: Move the PA#2 prototype to its own branch

#### Prompt #1

```text
and also clear or move old work from previous PA into somewhere and commit at initial base for PA3
```

Purpose: keep only PA#3 work on the branch. Sent while the assistant was finishing Task 4.

Answer given to the assistant's question about where to move it:

```text
If you are able to retrieve and merge PA2 work from other members branches then create a new branch called "PA2" and leave it there. Then cleanup current branch for PA3
```

### Task 6: Repository structure for PA#3 (docs/structure.md)

#### Prompt #1

```text
retrieve other branch documentation and design base folder structure. Don't commit yet without asking me
```

#### Prompt #2

```text
A and setup those folder (empty if no PA3 related work exist) on my local too
```

#### Prompt #3

```text
ok, if no initial work left then commit and push to brannch
```

Purpose (#1–#3): a folder layout with owners for the whole team, built from the rubric and decisions P6/P7; empty folders created locally; committed only after approval.

### Task 7: Merge the PA#3 base into main

#### Prompt #1

```text
marge the PA2 branch to main first, then merge the current base PA3 branch to main
```

Purpose: put the PA#3 base on `main` so every member starts from the same layout (`git merge --no-ff`; PA2 was already part of `main`).

### Task 8: Make this brief easier to read

#### Prompt #1

```text
i want to adjust the brief.md to be more formal rather than my plain prompt
```

The assistant advised against rewording the prompts (the rubric asks for what was actually given) and proposed tidying the text around them instead, plus a formal brief for the next screen task.

#### Prompt #2

```text
then clarify fact that there are different session that may cause repetive prompt
```

Purpose: explain the sessions and repeated prompts (the "How to read this section" notes above).

### Task 9: C6 and C7 flows and Figma design preview

#### Prompt #1

```text
no not yet, now work on C6 and C7. Follow the principal written in @docs/ui.md and PA3 requirement. Draft our the flow for the C6 C7 and related setting then when i approved design preview UI in Figma
```

Purpose: agree the screen flow for C6 (my applications) and C7 (application review) before any design or code. "no not yet" answers the assistant's offer to commit the brief changes from Task 8.

#### Prompt #2

```text
1. OK 2. Yes, create a new one call "clubflow" Also use parralel agent to work on generating docs/flows/ for C6 and C7 feature
```

Purpose: approve the flow (1), create a new Figma file named "clubflow" for the preview (2), and write `docs/flows/c6-my-applications.md` and `docs/flows/c7-application-review.md` in parallel.

#### Prompt #3

```text
remuse your work
```

Purpose: continue after the session's context was compacted (see "How to read this section").

### Task 10: More widths and components in Figma

#### Prompt #1

```text
add 768 frames for C6 and C7, and a 360 frame for the C6 detail. Scan for missing component and provide addition ones
```

Purpose: cover all three rubric widths for both screens and turn repeated hand-built parts into components.

### Task 11: Plan the React screens for C6 and C7

#### Prompt #1

```text
Ok resolve conflict as your suggestions
In mean time work on React and coding work. Draft out a plan first and ask me if you needed smthing unclear
```

Purpose: settle the `docs/ui.md` / flow-doc conflict (under 1200 px the detail replaces the list) and plan the React work before writing it.

Answers given to the assistant's questions:

```text
Client base: Commit a temporary base on trung
C5 scope: C6 + C7 only
Commit docs: Yes, one docs commit on trung
```

### Task 12: Commit the build and add mock tests for C6 and C7

#### Prompt #1

```text
commit current one (dont push) and then create mock test for C6 and C7
```

Purpose: commit the current `client/dist` without pushing, then test the C6/C7 request flows against the mock.

### Task 13: Review Hải's contract core and merge it into `trung`

#### Prompt #1

```text
review the docs from branch "hai-..." and see how will it fit with the C5
```

Purpose: check that `hai-contract-core` (auth, campaigns, interview setup, mock core) gives C5 what it needs.

#### Prompt #2

```text
ok
```

Purpose: merge `hai-contract-core` into `trung` and switch the test helpers to Hải's shared db and router.

#### Prompt #3

```text
1. do it your self, this is our responsible task
```

Purpose: add `MOCK_SCHEDULE=confirmed` to Hải's `mock/server.mjs` ourselves, so the read-only flow test runs again.

#### Prompt #4

```text
ok push work to branch
```

Purpose: push `trung` to origin.

### Task 14: Plan C5 and design it in Figma

#### Prompt #1

```text
draft a plan for C5. After i approve work on Figma. Finally code it
```

Purpose: plan C5 (Apply), then a Figma preview, then the code.

#### Prompt #2

```text
c6-c7 test will be refined so dont commit it yet, leave it there. Brief and AI-LOG.md will be commit along with the C5
The plan sound good, Do the Figma design
Year of study include 0
Also conduct coding App.jsx too, it will server as an baseline for other member to follow
```

Purpose: approve the plan with three changes (year of study 0–6, App.jsx as the team's routing baseline, leave the C6/C7 flow test uncommitted) and build the C5 Figma preview.

### Task 15: Code C5

#### Prompt #1

```text
ok, work on the coding part
```

Purpose: carry out the code tasks of the approved C5 plan: year of study 0–6 (contract → mock → client), apply helpers with tests, App.jsx as the team's routing baseline, and the C5 Apply screen, checked in a browser at 360, 768 and 1280.

### Task 16: Fix the important findings of the code review

#### Prompt #1

```text
change the code to handle those important part. Coordinate them in the docs no notify about this changing (except the temporary one)
```

Purpose: fix the five Important findings of `/code-review medium` (four in the shared mock, one in my temporary sign-in files), record the contract changes in `docs/api`, and flag only the change to the temporary files for whoever replaces them.

### Task 17: Restructure and refine the mock tests

#### Prompt #1

```text
the mock test rearrange the structure following branch hai-contract-core structure (you may add more if missing) and refine our mock test (separate them with each flow rather than combining)
```

Purpose: lay out `mock/tests/` like Hải's `mock/` (`lib/`, `routes/`), one HTTP test file per flow doc, and refine the C6/C7 flow tests.

---

# Brief for AI Assistant — PA#3 (ClubFlow React front end, contract and mock)

## System Constraints & Context
- **Target repository:** team repository `clubflow` — React app in `client/` (Vite, React Router, Bootstrap from npm), the API contract in `docs/api/`, the mock server in `mock/` (Node built-in modules only). The PA#2 static pages stay at the root and are not edited.
- **Materials given to the assistant:** the PA#3, PA#4 and PA#5 rubrics (PDF), the ClubFlow final project brief (PDF), the ClubFlow business description (docx), `contract-check.mjs` and its README, the PA#1–PA#2 repository zip, and, for the work on the contract, the files of Trung's branch.
- **Core constraints:** the PA#3 rubric was given as the brief (the first prompt says so). It sets the rules that the assistant has to follow: follow the contract in `docs/api/`; the contract first, then the mock, then the screens; call only endpoints that are in the contract and stop and say so when one is missing; do not edit `docs/api/` or `mock/` without being asked; relative `/api` paths only; no data written into components; loading, error with Retry and empty states on every data screen; one router, one CSS framework and no new dependency without asking; the semantic and responsive rules of PA#2. They are recorded in `AGENTS.md` at the repository root (rewritten for React and the contract on 2026-11-29).
- **How done is checked:** the steps C1–C11 with the demo accounts, the four mock modes (normal, slow, error, empty), every route opened directly and after a reload, three widths (360, 768, 1280 px), `contract-check.mjs` on a freshly started mock, and `git diff -- docs/api mock` after every request.

Prompts written in Vietnamese are translated into English. Pasted documents and attachments are described in square brackets. This file lists the main task prompts; follow-up requests (corrections, questions, pasted command output) are not repeated here and are described in `AI-LOG.md`.

---

## Hải — contract, mock, foundation and campaign screens

### Task 1: Read the PA#3 to PA#5 documents and plan the work

#### Prompt #1
> **Tool:** Claude (claude.ai chat)  
> **Goal:** Read the assignments and split PA#3 among three members.

**Prompt text:**

```text
[Pasted the PA#3 announcement: "Project milestone, teams of up to 3 (your PA#1 team), 7% of the course, 100 points. The rubric is attached — read it before you start; for PA#3 it is the brief. Build the whole main flow of ClubFlow as a React app made with Vite, in client/ ... contract in docs/api/, mock/server.mjs with four modes ... Hand in by Monday, November 30, 2026, 22:00 ..." Then the PA#4 announcement (twice) and the PA#5 announcement. Attached: ClubFlow-final-project-brief.pdf, contract-check.mjs, contract-check-README.md, PA3-rubric-react-front-end.pdf, PA4-rubric-express-back-end.pdf, PA5-rubric-harness-and-ai-dossier.pdf, clubflow-main.zip.]

Assign the work to our team of 3 so that we make the deadline. Do we need a new AI-LOG? The zip I sent is from PA1–PA2 (the task was to redo the screens that most people chose). Help me design the tasks suitably.
```

#### Prompt #2
> **Tool:** Claude (claude.ai chat)  
> **Goal:** Get the plan as a file.

**Prompt text:**

```text
Export the task file.
```

#### Prompt #3
> **Tool:** Claude (claude.ai chat)  
> **Goal:** Say who I am in the team and get my own list of tasks.

**Prompt text:**

```text
OK, I am Hải, so what do I need to do to make the deadline?
```

### Task 2: API contract (README, auth, campaigns, interview setup)

#### Prompt #1
> **Tool:** Claude (claude.ai chat)  
> **Goal:** Give the assistant the business rules and ask it to write my part of the contract.

**Prompt text:**

```text
[Attached: ClubFlow_Business_Description-1.docx]

Can you help me do the work based on what you have?
```

#### Prompt #2
> **Tool:** Claude (claude.ai chat)  
> **Goal:** Let the assistant decide the shared questions without a team meeting.

**Prompt text:**

```text
[Attached: a screenshot of the Google Classroom materials list (PA#3 reading, sessions 3–9).]

In general there is no need for a meeting. Just make decisions based on what you have, suitable for students to deploy (especially free). Also, there will be teaching slides later; if needed I will send you how my teacher works.
```

#### Prompt #3
> **Tool:** Claude (claude.ai chat)  
> **Goal:** Get commit instructions and a file that I can pass on to the team.

**Prompt text:**

```text
Guide me on how to commit, how to present each file, and if any decision affects everyone, send it to me so I can give it to the others to set together.
```

### Task 3: Aligning my contract with Trung's

#### Prompt #1
> **Tool:** Claude (claude.ai chat)  
> **Goal:** Compare the contract with the one on Trung's branch.

**Prompt text:**

```text
[Pasted the output of git fetch, git log and git diff --stat for origin/trung, and later uploaded three files exported from that branch: 04-applications.md, applications.mjs, helpers.mjs.]

I have not merged anything. What should I do next?
```

### Task 4: Mock server and React foundation

#### Prompt #1
> **Tool:** Claude (claude.ai chat)  
> **Goal:** Continue with the mock core and then the front end.

**Prompt text:**

```text
Continue.
```

(The assistant had offered, in the previous answer, to write the mock core that Trung's routes plug into, and then the React foundation. The same short request was used for each step.)

### Task 5: Campaign screens (C3, C4) and the AI-LOG

#### Prompt #1
> **Tool:** Claude (claude.ai chat)  
> **Goal:** Build my remaining screens and write my AI-LOG entries.

**Prompt text:**

```text
Huy is already working on his part. Continue with what is still missing from my part. Also, my AI-LOG is gone.
```

### Task 6: AGENTS.md and brief.md for React and the contract

#### Prompt #1
> **Tool:** Claude (claude.ai chat)  
> **Goal:** Update the rules file and this brief for PA#3.

**Prompt text:**

```text
[Pasted the output of Select-String on AI-LOG.md showing that the PA#3 entries were not in the file yet.]
```

(The assistant continued with `AGENTS.md` and this `brief.md`, which it had offered in the previous answer.)

---

## Huy — PA#3 (schedule, assessments and results: C8–C11)

### Task 1: Contracts, mock routes, client helpers and AI-LOG on branch `huy`

#### Prompt #1
> **Tool:** Antigravity<br>
> **Goal:** Write `05-schedule.md`, `06-assessments-results.md`, `07-after-confirm.md`, implement the matching mock routes in the `mock/routes/*.mjs` format, add client helpers and keep `AI-LOG.md` updated on branch `huy`.

**Prompt text:**

```text
[Pasted team PA#3 task split, team decisions, and Hải's note on the mock route shape.]

Mock core is ready. When writing 05 and 06, each endpoint is a route {method, path, roles, handler(ctx)} in mock/routes/schedule.mjs, using routes/campaigns.mjs as the template.
I am Huy — complete my tasks as instructed above on branch huy, and write a natural, thorough AI-LOG.
```

### Task 2: C8–C11 React screens on top of `origin/hai-client`

#### Prompt #1
> **Tool:** Antigravity<br>
> **Goal:** Build the remaining C8, C9, C10 and C11 React screens using the shared foundation already built on `origin/hai-client`, verify the build and tests, and push to `origin/huy`.

**Prompt text:**

```text
Continue and finish the rest of my PA#3 tasks based on what the other branches have already completed.
```

---

# PA#4 — Hải (Express foundation, PostgreSQL and authentication)

### Task 1: Express/PostgreSQL foundation and authentication

#### Prompt #1
> **Tool:** Copilot SDK in VS Code
>
> **Goal:** Complete Hải's assigned PA#4 foundation work for the Express/PostgreSQL server and authentication.

**Prompt text:**

```text
Build the shared backend foundation assigned to Hải for PA#4: configure the Express server and PostgreSQL schema, make the demo seed repeatable, and implement sign-in with password hashing, expiring JWTs and role guards. Follow the existing API contract, keep the PA#3 mock unchanged, and verify the work with tests.
```

#### Completed work

- Added the `server/` package, environment example, Express application and startup path. The server applies the committed database schema before listening.
- Added PostgreSQL tables for users, campaigns, positions, interview setup, applications, interviews, assessments, results and notifications.
- Added repeatable seed data for the documented demo accounts, campaign, positions, rooms, interviewer setup and interview slots. Account passwords are stored as bcrypt hashes.
- Implemented `POST /api/auth/login` and `GET /api/auth/me`. Login issues HS256 JWTs expiring within 24 hours; authenticated roles are taken from the verified token.
- Added HTTP tests for login, invalid credentials, token refusal and expiry, role enforcement, SQL parameterization and CORS behavior.

#### Verification

- After porting to this layout, `npm ci --ignore-scripts` succeeded, `npm test` passed all 14 tests offline (including a check that the relocated schema is applied once), and all server JavaScript modules passed `node --check`.
- Before the file move, schema setup and repeated seed runs had succeeded on an isolated PostgreSQL 17 database, and the production server had authenticated a seeded account. The PostgreSQL check could not be repeated after the move because neither Docker nor a local PostgreSQL service was available.
- No changes were made to `docs/api/` or `mock/`.

#### Remaining work at this point

Campaign and interview-setup APIs and R1 validation, application APIs and CV upload/access control, schedule and assessment APIs, the full Express contract check, and C1–C11 against the real server remain unfinished.

#### PostgreSQL verification follow-up — 2026-12-04

After the Docker Engine became available, the checks were rerun on a fresh PostgreSQL 17 container:

- `npm test`: 14/14 passed.
- `npm run migrate` succeeded; `npm run seed` succeeded twice. Counts stayed at 5 users, 1 campaign, 3 departments, 4 positions, 6 interview slots and 1 schema record. All five users had bcrypt-formatted password hashes.
- The production entry point started from the relocated schema, authenticated the seeded Executive, and returned the same user from `/api/auth/me`.
- Startup without `JWT_SECRET` failed with the expected explicit error. The temporary database container was stopped and removed after verification.

## PA#4 — task-by-task prompt record

### Task 2: Campaign publication and R1 validation

#### Prompt #1
> **Tool:** Copilot SDK in VS Code
>
> **Goal:** Implement R1 campaign publishing test-first, following the API contract and preserving the draft when validation fails.

**Prompt text:**

```text
Implement the R1 campaign-publishing task on the assigned branch. First add HTTP tests for successful publication and the contract's validation failures, including the requirement that a refused campaign stays a draft. Then implement the Executive-only endpoint and recheck its behavior without changing the API contract or mock.
```

The initial four tests failed because the campaign route did not exist. The completed endpoint validates campaign and nested department/position fields, requires at least one position and a valid date order, keeps invalid drafts unchanged, and refuses an already-open or non-draft campaign. Successful responses use the documented campaign shape and `+07:00` date-time format. Eight R1 HTTP cases pass.

### Task 3: Campaign read APIs (C1/C3)

#### Prompt #1
> **Tool:** Copilot SDK in VS Code
>
> **Goal:** Implement the campaign read endpoints required by the visitor and Executive flows, using the existing API contract.

**Prompt text:**

```text
Continue with the next PA4 task on the assigned branch. Implement the documented campaign read endpoints for the visitor and Executive flows. Follow the campaign visibility rules, add HTTP tests for the expected states and roles, and recheck the work before moving on to campaign writes or interview setup.
```

The task is complete: the current campaign, campaign-by-id and Executive campaign-list endpoints are implemented, with focused HTTP cases. No contract or mock changes were needed. Campaign closing and interview-setup endpoints remain in the PA4 scope.

### Task 4: Campaign creation and full updates

#### Prompt #1
> **Tool:** Copilot SDK in VS Code
>
> **Goal:** Add the documented Executive-only campaign write operations while preserving draft flexibility and the campaign lifecycle rules.

**Prompt text:**

```text
Continue the assigned PA4 campaign backend work by implementing Executive-only draft creation and full campaign updates. Allow incomplete values for drafts, require publish-valid data for open and closed campaigns, preserve existing child IDs, and protect positions with applications or interviewer assignments. Lock edits after schedule confirmation. Add HTTP tests first, then implement without changing the contract or mock, and recheck all server tests.
```

#### Completed work

- Added `POST /api/campaigns` to create drafts with server-generated campaign, department and position IDs. A draft can be created with only its required name.
- Added `PUT /api/campaigns/:id` as a full replacement: supplied child IDs must belong to the campaign and are preserved; new children receive server-generated IDs.
- Draft updates may remain incomplete. Open and closed campaigns must satisfy the publish checks; confirmed interview schedules make campaigns read-only.
- Prevented removal of positions that already have applications or interviewer assignments. Campaign and child-record writes run in one transaction.
- Added HTTP coverage for validation, authorization, successful draft/open updates, missing position quotas on open/closed campaigns, protected positions, schedule locks and missing campaigns.

#### Verification

- `node --test test/campaign-write.test.js`: 13/13 passed.
- `npm test`: 40/40 passed.
- `git diff --check` passed; `docs/api/` and `mock/` remain unchanged.

### Task 5: Campaign close endpoint

#### Prompt #1
> **Tool:** Copilot SDK in VS Code
>
> **Goal:** Complete the documented campaign lifecycle by adding the Executive-only close operation.

**Prompt text:**

```text
Implement the documented Executive-only POST /api/campaigns/:id/close endpoint. It must close only an open campaign, reject drafts and already-closed campaigns with the documented conflict, and return the updated campaign. Add HTTP tests first, then implement and recheck without changing the contract or mock.
```

#### Completed work

- Added the close endpoint. It locks and updates the campaign in a transaction, returns `CAMPAIGN_NOT_OPEN` for drafts/already-closed campaigns, and returns `NOT_FOUND` for unknown IDs.
- Added HTTP cases for successful close, invalid campaign states, unknown campaigns and Executive-only access.

#### Verification

- The new close tests first failed because the endpoint did not exist; after implementation, campaign HTTP tests passed 17/17 and `npm test` passed 44/44.
- No changes were made to `docs/api/` or `mock/`.

### Task 6: Interview setup API and slots (C4)

#### Prompt #1
> **Tool:** Copilot SDK in VS Code
>
> **Goal:** Implement the documented C4 interview setup operations on the Express/PostgreSQL backend.

**Prompt text:**

```text
Continue Hải's PA4 backend work with the interview setup API: implement the documented room and interviewer lists, setup read/save operations, and applicant/Executive slot list. Enforce the documented roles, field validation, campaign-specific setup, confirmed-schedule lock and SLOTS_IN_USE behavior. Write HTTP tests first, then verify the routes against PostgreSQL without changing the API contract or mock.
```

#### Completed work

- Added Executive-only room, interviewer and saved-setup reads; added setup replacement with validation for date, time window, slot duration, rooms, interviewer positions and availability.
- Generated whole interview slots with the documented Vietnam offset, preserving slots already chosen by applicants and refusing a save after schedule confirmation.
- Added applicant/Executive slot access and campaign-specific setup handling so an older setup does not become the setup for a newer campaign.

#### Verification

- `node --test test/interview-setup.test.js`: 11/11 passed; `npm test`: 55/55 passed.
- On a throwaway PostgreSQL 17 database, migration, seed and live HTTP checks passed for room/interviewer/setup reads, applicant slots, setup save/slot replacement and campaign close. The temporary container was removed afterward.
- `git diff --check` passed; `docs/api/` and `mock/` remain unchanged.

## PA#5 — task-by-task prompt record

### Task 1: Formatter, linter and CI gates

#### Prompt #1
> **Tool:** Copilot SDK in VS Code
>
> **Goal:** Continue Hải's PA#5 harness work by adding formatter and linter gates, then run the same checks in CI and verify each task before moving on.

**Prompt text:**

```text
Continue.
```

(This continuation referred to Hải's PA#5 gate work: first the local formatter/linter, then the GitHub Actions workflow. It was not a request to repeat the PA#3 setup or take over Trung's `BACKEND.md`.)

#### Completed work

- Added pinned ESLint and Prettier tooling to the existing `client/` package. The linter checks all client source; the formatter checks the shared client foundation and Hải-owned feature folders, respecting the team's screen ownership.
- Added `.github/workflows/ci.yml` for pushes, pull requests and manual runs. It installs the client and server dependencies, starts a disposable PostgreSQL 17 service, applies migrations and seeds twice, runs the client, mock and server tests, and builds the client.
- Documented the commands and two incident-derived rules in `AGENTS.md`; they distinguish an omitted child collection from an explicit empty one and require SQL test doubles to handle `DELETE` separately from `SELECT`.

#### Verification

- Clean `npm ci` installs passed for both `client/` and `server/`.
- Formatter and linter passed; client tests passed 58/58, mock tests 114/114 and server tests 55/55.
- The client production build passed into an ignored temporary directory so the tracked `client/dist/` bundle was not overwritten. The workflow YAML passed Prettier parsing/formatting.
- GitHub Actions has not run yet because this branch has not been pushed; no remote green or red run is claimed.

### Task 2: PA#5 rules grounded in prior incidents

#### Prompt #1
> **Tool:** Copilot SDK in VS Code
>
> **Goal:** Continue Hải's PA#5 work by turning concrete PA#3 and PA#4 incidents into actionable rules and recording the completed work without rewriting earlier milestone history.

**Prompt text:**

```text
Continue.
```

(The continuation followed the checked CI step and referred to the remaining rule-and-evidence task, not to an unrelated new feature.)

#### Completed work

- Added a rule to validate omitted versus explicitly empty child collections before a replacement can delete stored data, grounded in the PA#3 campaign update fix (`27e6eca`).
- Added a rule requiring SQL test doubles to dispatch by operation and assert stored state, grounded in the PA#4 campaign-write test fix (`148c0d1`).
- Added PA#5 records to `brief.md` and `AI-LOG.md` without editing earlier PA3 or PA4 entries. `HARNESS.md` remains Huy's assignment.

#### Verification

- Checked the two incident references against the repository history.
- `git diff --check` passed; the earlier milestone entries remain unchanged.


# PA#4 & PA#5 — Huy (schedule, assessments, results, notifications & harness)

### Task 1: PA#4 C8–C11 backend (R5–R8, S4), PA#5 `HARNESS.md` & gates, and PA#6 demo preparation

#### Prompt #1
> **Tool:** Antigravity (Gemini 4 Carbon)
>
> **Goal:** Execute Nguyễn Cát Huy's assigned PA#4, PA#5 and PA#6 tasks as specified in the team's `PA4-PA6-work-plan.docx`, following `AGENTS.md` test-first and evidence rules on top of `origin/main`.

**Prompt text:**

```text
làm phần của Huy có quy định trong PA4-PA6
```

#### Completed work

- **PA#4 test-first HTTP suite (`5578ce9`):** Synced branch `huy` onto `origin/main` (`598a9c3`) and committed 17 failing HTTP tests first across `server/test/r5-schedule-generate.test.js`, `r6-schedule-conflicts.test.js`, `r7-schedule-confirm.test.js`, `r8-assessments-results.test.js` and `s4-schedule-assessments.test.js`, backed by a verb-dispatched test pool (`server/test/helpers/schedule-test-pool.js`).
- **PA#4 C8–C11 Express/PostgreSQL implementation (`d359fa3`):** Implemented all 13 endpoints from `05-schedule.md` and `06-assessments-results.md` in `server/src/services/schedule-rules.js`, `server/src/data/schedule.js`, `server/src/routes/schedule.js` and `server/src/routes/assessments.js`, wired into `server/src/app.js` with persistence columns for `saved_at`, `confirmed_at` and structured notifications in `server/db/schema.sql`.
- **PA#5 harness dossier & local gate log (`7b9bf68`):** Authored `HARNESS.md` with the team split, gate table, fresh-copy run guide, five-commit `AGENTS.md` timeline, four verified PA#3/PA#4 incidents, human gates and retrospective; recorded real outputs of all local gates in `checks/gates-final.txt`.
- **PA#4 `BACKEND.md` handoff & PA#6 demo/viva guide (`fc40df0`):** Added `docs/plans/2026-12-06-huy-backend-handoff.md` (exact test titles and Appendix A walkthroughs for Trung) and `docs/plans/2026-12-06-huy-pa6-demo-guide.md` (live C8–C11 script, R7/R8/S4 failure checks, and code defense notes).

#### Verification

- Red test-first run before `d359fa3`: 55 existing server tests passed and all 17 new R5–R8/S4 tests failed with 404 as expected.
- Green implementation & full gate suite: `format:check` passed, `lint` passed, `client test` passed 58/58, `mock test` passed 114/114, `server test` passed 73/73, and `client build` succeeded; `git diff -- docs/api mock server/test` after implementation remained empty.
- PostgreSQL 17 `migrate` + double `seed` and `checks/ci-runs.png` are noted honestly for execution on the integrated `main` branch and GitHub Actions (`postgres:17` service) since this Windows machine has no local PostgreSQL daemon.

## PA#6 — Hải: integration and recorded demo

### Task 1: Integrate the remaining backend work and verify Huy's C8–C11 demo

#### Prompt #1
> **Tool:** Copilot SDK in VS Code
>
> **Goal:** Integrate the compatible Huy and Trung branch work on the current main base, publish it safely, and deliver a real C8–C11 demo if a recording is missing.

**Prompt text:**

```text
Đọc các nhánh của Huy và Trung, đối chiếu với kế hoạch PA4–PA6 và tiếp tục phần tích hợp còn lại. Nếu an toàn thì đẩy lên main; kiểm tra phần demo C8–C11 của Huy và tạo bản ghi thực tế nếu còn thiếu. Sau đó cập nhật AI-LOG.md và các tài liệu trực tiếp phục vụ việc nộp, giữ nguyên những nội dung đã có.
```

#### Completed work

- Integrated Trung's applications/CV APIs, demo data and PostgreSQL integration test into the current server without merging his older-base branch wholesale; included Huy's schedule, assessment and results work.
- Fixed two issues found in the real browser run: PostgreSQL `DATE` values were displayed one day early in Vietnam, and persisted Executive result decisions were not reloaded after navigation or refresh.
- Pushed the integration as `e80efd6` and the date/result fixes as `c9b3e40` to both `main` and `hai-pa6-integration`.
- Recorded Huy's actual schedule-to-published-result walkthrough in a 49-second WebM; the complete Playwright script is retained separately as a session artifact.

#### Verification

- Server tests: 73/73; PostgreSQL integration: 1/1 on an isolated migrated and seeded regression database; client tests: 58/58.
- Prettier, ESLint and the production client build passed.
- The browser run verified schedule generation (six shortlisted applications), conflict resolution, assignment, reload persistence, confirmation, assessment submission, unpublished-result privacy, and the published applicant result and notification.
- GitHub Actions [run #6](https://github.com/nguyenshai/clubflow/actions/runs/47686111002) for `c9b3e40` succeeded.

#### Handoff

- Root `BACKEND.md` remains Trung's assigned write-up; this integration did not replace or claim completion of that deliverable. The existing PA#3 self-assessment is also left intact rather than being rewritten without the PA#6 rubric and team agreement.

### Task 2: Complete the PA#4 backend handoff and submission evidence

#### Prompt #1
> **Tool:** Copilot SDK in VS Code
>
> **Goal:** Finish Hải's remaining PA#4 backend submission work: document the integrated server, close the application-rule evidence gaps, preserve the existing history and verify the deliverables on the separate submission branch.

**Prompt text:**

```text
Hoàn thiện phần backend PA#4 còn lại của Hải để nộp: cập nhật BACKEND.md, bổ sung và kiểm chứng bằng chứng cho các quy tắc ứng dụng, giữ nguyên lịch sử sẵn có trong AI-LOG.md và brief.md, rồi lưu tiến độ trên nhánh riêng.
```

#### Completed work

- Wrote the root `BACKEND.md` with the server setup, seeded accounts, data model, rule/test mapping, representative checks and known evidence limits.
- Added PostgreSQL integration checks for R2, R3, R4, S1, S4 and S5; added the S3 arbitrary-origin check and labeled the existing missing-secret check as S2.
- Updated the application contract examples for screening-note visibility, PDF signature/storage behavior, independent seed state and the saved Executive result field; corrected the server architecture tree and README link.
- Recorded a real C7 Executive application-review walkthrough as a WebM, with its Playwright script stored as a session artifact.
- Appended this PA#4/PA#6 record without rewriting the earlier PA3–PA6 entries.

#### Verification

- `contract-check` passed all 26 examples in `04-applications.md` with no failures.
- Server unit tests passed 74/74 and PostgreSQL integration tests passed 7/7 on a freshly migrated and seeded disposable database.
- ESLint and the client production build passed. The configured Prettier check is affected by the Windows checkout's existing CRLF line endings (`core.autocrlf=true`); all checked client files pass when Prettier is told to expect CRLF, and no unrelated files were rewritten.
- `git diff --check` passed. The C7 walkthrough verified the Executive can find A01 and see its internal note; it does not replace the historical full C5–C7 evidence.

#### Updated handoff

- The earlier Task 1 handoff above was accurate when written. This task now completes root `BACKEND.md`; the PA#3 self-assessment and all earlier history remain unchanged.

### Task 3: PA#4 and PA#5 self-assessment report

#### Prompt #1
> **Tool:** Copilot SDK in VS Code
>
> **Goal:** Assess the team's PA#4 backend and PA#5 harness work against the official rubrics, with evidence for every criterion and clear disclosure of any remaining submission gaps.

**Prompt text:**

```text
Prepare the PA#4 and PA#5 self-assessment report from the official rubrics and the repository evidence, keeping the existing PA#3 assessment intact.
```

#### Completed work

- Appended separate PA#4 and PA#5 criterion tables to `SELF_ASSESSMENT_REPORT.md`, proposing 87/100 for each milestone.
- Cited the current backend tests, contract-check run, harness history and CI evidence, while distinguishing verified work from historical or incomplete evidence.
- Preserved the existing PA#3 report unchanged.

#### Verification and remaining evidence

- Read the PA#4 and PA#5 rubric PDFs and the team's PA4–PA6 work plan.
- Checked the 10 PA#4 and 6 PA#5 criterion rows and both score totals.
- Recorded that the full integrated-server contract run and C1–C11 walkthrough are incomplete, `checks/gates-final.txt` is not from the current final commit, and `checks/ci-runs.png` is absent; these are not claimed as completed.

### Task 4: Publish the assessment and list the remaining submission work

#### Prompt #1
> **Tool:** Copilot SDK in VS Code
>
> **Goal:** Publish the completed assessment changes on `main` and create an actionable DOCX inventory of remaining work in the `deadline` folder.

**Prompt text:**

```text
Push the completed assessment changes to main, then list the remaining work in a DOCX file in the deadline folder.
```

#### Completed work

- Integrated the latest `origin/main` with Hải's assessment branch without force-pushing or dropping either side's changes.
- Fixed the server-test CI environment, then isolated the API integration suite in its own PostgreSQL 17 job after the first Actions run exposed shared-seed contamination; aligned `HARNESS.md` with both gates.
- Prepared a prioritized remaining-work DOCX with owners, evidence requirements and the submission deadline.

#### Verification and remaining work

- PostgreSQL 17 migration and repeated seed passed; server tests passed 98/98 and PostgreSQL integration tests 7/7.
- Mock tests passed 114/114; client tests passed 58/58; lint, build and CRLF-aware formatting passed.
- The first GitHub Actions run passed server tests but failed integration because server tests had changed the shared seed; the isolated integration-job correction is pushed and its rerun is still pending.
- The DOCX identifies incomplete fresh-final gates, full real-server contract and C1–C11 checks, PA5 evidence, final tag/archive checks, and PA6 slide/video and rehearsal work.

### Task 5: Verify the integrated build and prepare the PA#4–PA#6 handoff

#### Prompt #1
> **Tool:** Codex in ChatGPT
>
> **Goal:** Prepare the integrated ClubFlow build and the evidence the team needs to turn in PA#4 and PA#5 and demonstrate the same application for PA#6.

**Prompt text (paraphrased in Vietnamese):**

```text
Sau khi đối chiếu các bản làm việc của Trung và Hải, tôi giao Codex hoàn tất những phần còn thiếu trước khi nộp. Hãy kiểm tra lại quy trình chạy đồ án trên Express và PostgreSQL, xử lý phần ví dụ hợp đồng còn lệch với backend, ghi lại kết quả các gate và lấy bằng chứng thật từ GitHub Actions. Chuẩn bị slide cùng video cho buổi demo, rồi hướng dẫn nhóm tách hồ sơ PA4 và PA5 để gửi đúng mục bài tập. Bổ sung brief và AI-LOG theo mẫu hiện có, giữ nguyên toàn bộ các mục trước.
```

#### Completed work

- Started from Hải's `28504a6`, which already includes Trung's `77c81c2`. Adapted the campaign ID and ordering changes from Trung's subsequent `7357881` on a local submission branch, with a forward PostgreSQL migration for existing databases.
- Refreshed the gate transcript, captured the actual Actions history, and recorded the original checker output from the integrated Express server. The earlier main run #16 passed, while run #17 on `trung-work` failed its server gate.
- Prepared the English PA#6 slides, a real browser recording on the verified application commit, and separate PA#4 and PA#5 packaging instructions.

#### Verification

- The supplied contract checker passed 104/104 examples and covered all 36 endpoints. A migration rehearsal on a database seeded by the previous build preserved all 12 existing applications.
- Fresh-checkout formatting, lint and production build gates passed. Client, mock, Express and applications integration suites passed 58/58, 114/114, 103/103 and 7/7 respectively.
- The browser recording exercised the published campaign, sign-in, draft and preview, interview setup, PDF application, private progress, review, scheduling, interview assessment and result publication. The drill also verified R1, R7 and applicant ownership refusals against the real API.
- The team's sign-off on tag `final` and Classroom upload remain separate submission steps. GitHub Actions evidence shows the previous main commit, and the gate transcript identifies the new application commit tested locally.

## PA#4 and PA#5 follow-up — independent marking checks

### Task 6: Close the gaps found in the rubric audit

#### Prompt #1
> **Tool:** Codex in ChatGPT
>
> **Goal:** Improve the submission where the rubric audit found fixable gaps and prepare both hand-in archives.

**Prompt text (English paraphrase):**

```text
Use the rubric audit to identify changes that would improve the submission. Make the PA4 checks reproducible under the marker's fresh-seed procedure, rerun the gates, update the brief, AI log and self-assessment to match the evidence, and place the PA4 and PA5 ZIP files in the deadline folder.
```

#### Completed work

- Added API setup requests to the schedule, results and confirmed-state example files so each can run from a fresh seed.
- Adapted Trung's seed reset for the integrated PostgreSQL schema. Reseeding now restores the demo state and removes discarded CVs referenced by the old application rows.
- Updated the backend and harness instructions, preserved the earlier prompt records and prepared the two separately named submission archives.

#### Verification

- Ran the course checker separately for each numbered API file after reseeding the same disposable database and restarting Express. All 130 examples passed.
- Ran all fresh-checkout gates. The Express suite passed 104/104, including the used-database reset regression. Application integration, client and mock tests passed 7/7, 58/58 and 114/114 respectively.
- The dossier uses the real Actions history through run 17. This follow-up was verified locally.
