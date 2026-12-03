# BACKEND.md Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Write the PA#4 `BACKEND.md` for the new server so it holds the nine sections the rubric lists, every fact in it checked against the running server, and the long request walk-throughs out of the way of sections 6–9.

**Architecture:** One file at the repository root. Sections 1–9 keep the rubric's numbers and order, and each stays short. The per-rule requests move to **Appendix A**, after section 9, with one fixed template per rule. Trung leads and merges; Hải and Huy write their own rows from their own code.

**Tech Stack:** Markdown; `tools/contract-check.mjs`; Node 24, PostgreSQL 17 (throwaway Docker container on port 55432, env vars only).

**Spec:** `docs/.instruction/pa4/PA4-rubric-express-back-end.pdf`, section "What BACKEND.md must contain". Work plan: `docs/.instruction/PA4-PA6-work-plan.docx` (Trung leads `BACKEND.md`; content due Sun 06/12 20:00; submission Mon 07/12, aim 18:00, hard limit 22:00).

## Global Constraints

- Written in English (rubric). Sections numbered 1–9 exactly as the rubric lists them: Team, How to run it, Demo accounts, Data model, Rules and checks, Uploads, Sign-in, Product owner decisions, Not done.
- Section 3 is a table with a header row that `tools/contract-check.mjs` can read (it reads `BACKEND.md` or `FRONTEND.md`; the account names `exec`, `studentA`, `studentB`, `int-content`, `int-comms` must resolve).
- Section 5 has one row for each of R1–R8 and S1–S5: file where enforced, test name, and requests "written like the contract examples" (an http pair; a curl line for an upload; for S2 the history search and starting without `JWT_SECRET`). A check that needs a state the seed lacks creates it through the API first.
- The seed's internal note on `A01` is written in full in the file.
- No secret, `.env` value, real CV or real student data in the file. Demo passwords are fine (the rubric asks for them).
- A fact goes in only after it was run or read in the code of the base that is on `main`. Test names are copied from `server/test/`, never retyped.
- Git: contract and tests are not touched by this work. One commit per finished task of this plan, `Co-Authored-By` line at the end; Trung pushes.

## Review Focus

- **A test name in the file that no longer exists** (renamed after the old base): the grader looks for it. Each name is checked by script in Task 6.
- **Demo-accounts table not readable by the checker** (renamed header, missing `studentB`): every Appendix A request using `{{token:...}}` fails.
- **A request in Appendix A that was never run:** each rule subsection starts from a fresh seed and runs top to bottom with `contract-check`.
- **Two members describe one thing two ways** (for example the CV rule in sections 5 and 6, or the token in sections 7 and the client code): one place states it, the other links.
- **"Not done" copied from the old server:** each item is reproduced on the new base or removed; unreproduced ones say "from reading the code".

## What changes from the old file

The old `BACKEND.md` (3,659 lines, on `clubflow`'s `trung` branch) has the right nine sections, but the request walk-throughs sit inside section 5 and run about 3,500 lines, so sections 6–9 start at line 3,600. It also describes the old server's file names.

| Old | New |
|---|---|
| Section 5 table, then a "How to read the requests" note, then 13 rule subsections (R1…S5) inside section 5 | Section 5 is only the table (one row per rule, with a link to its Appendix A anchor). The subsections move to Appendix A. |
| Sections 6–9 at lines ~3,600–3,659 | Sections 6–9 follow section 5 directly, so the whole file reads in rubric order in about 250 lines |
| Subsections of different shape (S4 has four sub-subsections, R1 has comments) | One template per rule: **Where**, **Test**, **State needed**, **Requests** (http pairs), **What it shows** |
| "Browser walk of 2026-12-01" under section 9 | Appendix B, linked from section 9 |
| Rows written by one person | Working column **Owner** (Hải, Huy, Trung) while writing; removed in Task 7 |
| Test names retyped by hand | Names pasted from `server/test/` and checked by script |

## File Structure

- Create: `BACKEND.md` (root of `trung-work`; does not exist on `main`).
- Create (scratch, not committed): `<scratchpad>/check-backend.mjs`: lists every backticked test name in section 5 and every `{{token:…}}` name, and fails when a name is not found in `server/test/` or in section 3.
- Modify: `AI-LOG.md` (one entry under `## PA#4`, its own commit).
- Read only: `server/` (Hải's base), `docs/api/`, `docs/design/data-story.md`, `client/src/auth/`.

## Tasks

### Task 0: Gate and inputs

**Files:** none changed.

- [ ] **Step 1:** Confirm Hải's base is on `main` (plan date 02/12 20:00). Merge `origin/main` into `trung-work`. Run `npm ci --ignore-scripts && npm test` in `server/` on the throwaway database. Expected: the applications tests pass. If they do not, stop: `BACKEND.md` is written from a base that works.
- [ ] **Step 2:** Ask Hải for: `.env.example`, `db/schema.sql`, the seed, section 5 rows and requests for R1, S1, S2, S3. Ask Huy for: schedule facts, rows and requests for R5–R8 and the interviewer part of S4. Message sent once, with the template from Task 3 attached. Each sends text in the template, not a finished file.
- [ ] **Step 3:** Ask the team (one question): does any product-owner post exist to link in section 8? The old file says there is none.

### Task 1: Skeleton

**Files:** Create `BACKEND.md`.

**Interfaces:** Produces: anchors `#a-r1` … `#a-s5` for the Appendix A subsections, used by Task 3's table.

- [ ] **Step 1:** Write the nine headings with the rubric's titles and numbers, then `## Appendix A: the checks, one rule at a time` with 13 empty subsections `### R1` … `### S5` (anchors above), then `## Appendix B: browser walk`.
- [ ] **Step 2:** Under each subsection put the five template labels (Where, Test, State needed, Requests, What it shows).
- [ ] **Step 3:** Commit: `docs(backend): the nine sections in rubric order, checks in an appendix`.

### Task 2: Sections 1–4 (Team, How to run it, Demo accounts, Data model)

**Files:** Modify `BACKEND.md`.

- [ ] **Step 1: Team.** Three members with full names and IDs (from the old section 1: Nguyễn Cát Huy 21127300, Nguyễn Sơn Hải 24127163, Châu Vũ Trung 24127256). Check each ID against the work plan.
- [ ] **Step 2: How to run it.** PostgreSQL 17 and Node version; the five commands in `server/`; **one line for each variable in the new `.env.example`**. Run the commands on a clean copy (`git archive` into an empty folder, then `npm ci --ignore-scripts`, `.env` from `.env.example`, `npm run seed`, `npm start`, `npm test`) and copy the warnings that really apply (seed and tests wipe the database and `UPLOAD_DIR`).
- [ ] **Step 3: Demo accounts.** Table from the new seed: name in examples, role, e-mail, password. Plus the `A01` note, word for word from the seed.
- [ ] **Step 4: Data model.** One row per table from the new `schema.sql`: main fields and links. Check by listing the tables in `psql` after the seed; the file has no table the database lacks and no table is missing.
- [ ] **Step 5:** Run `node tools/contract-check.mjs --only 01-auth.md` against the seeded server. Expected: it finds all accounts, 0 FAIL.
- [ ] **Step 6:** Commit: `docs(backend): sections 1 to 4 from the running server`.

### Task 3: Section 5 table and Trung's rows (R2, R3, R4, S4 applications part, S5)

**Files:** Modify `BACKEND.md`.

**Interfaces:** Row format, used by all three authors:
`| Id | What | Where enforced (files under server/src) | Test names (file in server/test) | Appendix A |`.

- [ ] **Step 1:** Write the 13-row table with the header above. Fill Trung's rows by pasting test names with `git grep -n "test('" server/test/r2-apply.test.js` and the other files. Link each row to its Appendix A anchor.
- [ ] **Step 2:** Write Appendix A for R2, R3, R4, S5 and the applications part of S4 from the old subsections (`git show 1d7c715:BACKEND.md`), changing only what the new base changes. Keep the requests that show the rule from outside: R2 refusals per field, R3 the 409 with the existing id, R4 decision on `A01` leaves `A02` alone, S4 `studentB` on `A01`'s CV answers 403 and `A12` as `studentA` answers 404, S5 over-5 MB, HTML named `cv.pdf`, a Vietnamese file name (curl lines for uploads).
- [ ] **Step 3:** Run each subsection on a fresh seed: copy it to a scratch `docs/api/` copy and run `contract-check --only <file>`. Expected: 0 FAIL; value differences are notes.
- [ ] **Step 4:** Add the Review-Focus gaps found on 2026-12-02 to the applications part of S4: a wrong-token 401 on each owned endpoint, and the assigned-interviewer CV (200 on a confirmed schedule, 403 for another interviewer). These need tests first (separate task, red then green); until then the row says what is **not** tested.
- [ ] **Step 5:** Commit: `docs(backend): section 5 table and the applications checks`.

### Task 4: Section 5 rows from Hải and Huy

**Files:** Modify `BACKEND.md`.

- [ ] **Step 1:** Paste Hải's rows (R1, S1, S2, S3) and Huy's rows (R5–R8, S4 interviewer part) into the table and Appendix A. Do not rewrite their content. Check form only: same row format, test names exist (Task 6 script), every subsection has all five labels.
- [ ] **Step 2:** S2 subsection holds the **commands** (history search for `.env`-like names, connection strings, `JWT_SECRET`, and `node` started without `JWT_SECRET`) with their real output pasted. Re-run them on the final branch; do not copy the old output.
- [ ] **Step 3:** Run each subsection of Appendix A on a fresh seed with `contract-check`. A subsection that fails goes back to its owner; Trung does not fix it in their file.
- [ ] **Step 4:** Commit: `docs(backend): the rows and checks of R1, R5-R8, S1-S3`.

### Task 5: Sections 6–9

**Files:** Modify `BACKEND.md`.

- [ ] **Step 1: Uploads.** Accepts (PDF, 5 MB, `%PDF-` check), where files go (`UPLOAD_DIR`, server-made name, no object store), who may open them (Executive, owner, assigned interviewer after confirmation; 403 and 401). Each statement is true on the new code: read `middleware/upload.js`, `services/files.js`, the CV route, and the headers in the answer to `GET /api/applications/A01/cv`.
- [ ] **Step 2: Sign-in.** Where the front end keeps the token and why. Read `client/src/auth/` on `main` for the exact key and shape; keep the trade-off and the clearing rules only if they match. The JWT facts (HS256, expiry, same answer for a wrong password and an unknown e-mail) come from Hải's code.
- [ ] **Step 3: Product owner decisions.** A link per post the team relied on, and what it decided. If Task 0 step 3 found none, keep the sentence that says so; rows stay labelled "team decisions".
- [ ] **Step 4: Not done.** Re-derive from the new base: run the old list's items, keep what reproduces, mark the rest "from reading the code" or delete. Add the test gaps of Task 3 step 4 if still open. Move the old browser walk into Appendix B only if it is repeated on the new base; otherwise write a new one.
- [ ] **Step 5:** Commit: `docs(backend): uploads, sign-in, decisions and what is not done`.

### Task 6: Check the whole file

**Files:** Create `<scratchpad>/check-backend.mjs` (not committed).

- [ ] **Step 1:** Script: for every backticked test title in section 5, find it in `server/test/*.test.js`; for every `{{token:name}}`, find `name` in section 3; for every table link, find its anchor. Expected: 0 missing.
- [ ] **Step 2:** Clean-copy run as the grader does: `git archive` the branch into an empty folder, `npm ci --ignore-scripts`, set `DATABASE_URL` and `JWT_SECRET` to throwaway values, `npm test` (must end inside 5 minutes), `npm run seed && npm start` (answers within 30 s), then every Appendix A subsection with `contract-check`. Expected: no FAIL.
- [ ] **Step 3:** Search the file for secrets: `grep -n -i -E "postgres://[^ ]*:[^ ]+@|JWT_SECRET=[A-Za-z0-9]{8,}|BEGIN .*KEY"`. Expected: no real value.
- [ ] **Step 4:** Read the file once as the grader: sections 1–9 in order, the table's test names, the `A01` note, the demo table.

### Task 7: Finish

**Files:** Modify `BACKEND.md`, `AI-LOG.md`.

- [ ] **Step 1:** Remove the working **Owner** column. Read `git diff` once.
- [ ] **Step 2:** Add the `## PA#4` entry in `AI-LOG.md` (what was asked, what the assistant wrote, **Changed** and **Rejected** lines, how it was checked). Own commit: `docs(ai-log): BACKEND.md for PA#4`.
- [ ] **Step 3:** Tell the team the file is ready (due 06/12 20:00). Trung pushes `trung-work`; the assistant does not.

## Self-Review

- **Spec coverage:** sections 1–9 → Tasks 2, 3, 4, 5. The `A01` note → Task 2 step 3. S2 commands → Task 4 step 2. Demo accounts readable by the checker → Task 2 step 5. Token location and why → Task 5 step 2.
- **Open decision for you:** whether Appendix A stays inside `BACKEND.md` (this plan) or moves to its own file. The rubric says the requests are part of `BACKEND.md`, so this plan keeps them in the one file and only changes the order.
- **Depends on others:** Tasks 2, 4, 5 need Hải's base and Huy's schedule facts. Task 1 can start before that.
