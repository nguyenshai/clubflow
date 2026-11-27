# Brief for AI Assistant — PA#2 (ClubFlow responsive prototype)

## System Constraints & Context
- **Target repository:** team repository `clubflow` — static HTML pages, Bootstrap 5 CSS file, own CSS in `css/`.
- **Materials given to the assistant:** the PA#2 rubric (PDF), the ClubFlow final project brief (PDF), the team's PA#1 `PROPOSAL.md`, the ClubFlow business description (docx), a reference `brief.md`, the course AI-LOG template, and the lecturer's PA#2 update (the team decides the design; React is optional).
- **Core constraints:** recorded in `AGENTS.md` at the repository root, derived from the rubric and the brief above: Bootstrap CSS only, mobile first with Bootstrap's `md` (768 px) and `xl` (1200 px) breakpoints, no fixed widths, no `!important`, relative links, landmarks, one `<h1>`, labels, buttons versus links, content visible with JavaScript off, the eight "Fix these" items, and how done is checked (three widths, W3C checker, Accessibility pane).

Prompts written in Vietnamese are translated into English. Pasted documents are described in square brackets. This file lists the main task prompts; follow-up requests (changes, corrections, questions) are not repeated here and are described in `AI-LOG.md`.

---

## Hải — setup and planning

### Task 1: Read and present the assignment documents

#### Prompt #1
> **Tool:** Claude (claude.ai chat)  
> **Goal:** Get a first reading of the PA#2 rubric.

**Prompt text:**

```text
[Pasted the PA#2 assignment announcement (team of up to 3, 3% of the course, due Monday 9 November 2026 22:00, one zip per team, required files). Attached: PA2-rubric-responsive-prototype.pdf and CSC13008_Code_That_Waits__Copy_.md.]

Skim through the requirements of the assignment.
```

#### Prompt #2
> **Tool:** Claude (claude.ai chat)  
> **Goal:** Give the assistant the ClubFlow brief.

**Prompt text:**

```text
[Attached: ClubFlow-final-project-brief.pdf. No message text.]
```

### Task 2: Team split and schedule

#### Prompt #1
> **Tool:** Claude (claude.ai chat)  
> **Goal:** Split the work among three members.

**Prompt text:**

```text
I want to divide the work among our team of 3 so we finish before the deadline.
```

#### Prompt #2
> **Tool:** Claude (claude.ai chat)  
> **Goal:** Identify the leader and divide the work so that everyone contributes.

**Prompt text:**

```text
[Attached: PROPOSAL.md]

This is from PA1, but it was done based on a personal design. Afterwards the lecturer held a vote for the project that most people wanted to do, and the brief you read is now the product we have to aim for. Read the proposal to see who the project leader is and how to divide the work appropriately (so that everyone works).
```

#### Prompt #3
> **Tool:** Claude (claude.ai chat)  
> **Goal:** A concrete schedule with tasks and deadlines.

**Prompt text:**

```text
Write out a concrete schedule and state clearly what each person does and the deadlines, so that I can check the project.
```

### Task 3: Rules file (AGENTS.md)

#### Prompt #1
> **Tool:** Claude (claude.ai chat)  
> **Goal:** First step of the project, which led to the first draft of the rules file.

**Prompt text:**

```text
Okay, guide me through doing the first thing.
```

#### Prompt #2
> **Tool:** Claude (claude.ai chat)  
> **Goal:** Rules file name, requirements checked without being too strict, Bootstrap.

**Prompt text:**

```text
Right now I want to name the file AGENT.md, and I also want to check the assignment requirements precisely, without making the rules too strict. And my team has decided to use Bootstrap.
```

### Task 4: css/base.css

No separate prompt. After I chose static HTML with Bootstrap, the assistant prepared `css/base.css`, which the team plan assigns to me.

### index.html and css/base.css
Prompts for these will be added here as they are sent.

### Task 5: index.html and css/index.css
 
#### Prompt #1
> **Tool:** Claude (claude.ai chat)  
> **Goal:** Build Screen 1 (Create Recruitment Campaign) as a static Bootstrap page.
 
**Prompt text:**
 
```text
[The ClubFlow brief with Screen 1 was already in the conversation.]
 
Build index.html (Screen 1, Create Recruitment Campaign) for the ClubFlow PA#2 prototype. The screen is attached; it is a design to improve, not to copy.
 
Constraints:
- Static HTML with Bootstrap 5 (css/bootstrap.min.css) and css/base.css. No JavaScript needed: all content must show with JavaScript off. No other library.
- Mobile first at 360 px; wider layouts with Bootstrap's md (768 px) and xl (1200 px) breakpoints. No fixed widths, no !important, no overflow-x: hidden.
- Semantic: header, nav, main, footer; one h1; a visible label on every input; going to another page is an <a href> with a relative link.
- Publish Campaign is the submit button of a form with action="review.html"; required fields have the required attribute. Save as Draft and Preview Campaign are buttons.
- Header links: Application Review -> review.html, Interview Scheduling -> schedule.html. Leave out controls that lead outside the three screens.
 
Content: campaign "SAB Recruitment 2026", host club Student Activities Board (SAB), a description, opens 15/09/2026 and closes 30/10/2026, submission instructions, and three positions (Content Team Specialist, Event Operations Coordinator, Media & Visual Designer) each with department, quota, description and requirements; one position title must be long. No wording about verified students or accounts. Footer without "© 2025 ClubFlow", Privacy Policy, Terms of Service or Support Center.
 
Done means: at 360, 768 and 1280 px with JavaScript off, document.documentElement.scrollWidth > document.documentElement.clientWidth prints false; 0 errors in the W3C checker; the Accessibility pane shows the landmarks and one heading outline.
```

### Task 6: Responsive & styling polish (css/review.css & css/schedule.css)

#### Prompt #1
> **Tool:** Claude (claude.ai chat)  
> **Goal:** Standardize font sizes, line heights, spacing scale, and contrast ratios across `css/review.css` and `css/schedule.css` to improve Criterion 4 (Design) and maintain full responsiveness.

**Prompt text:**

```text
Review and update `css/review.css` and `css/schedule.css` to align with the final design criteria:
- Enforce a minimum base font size of 16px and standard line height across primary text elements.
- Apply a consistent Bootstrap-aligned spacing scale (`rem` units) without using `!important`.
- Adjust button and status badge color contrast ratios to satisfy WCAG AA standards (minimum 4.5:1).
- Ensure no horizontal scrolling (`scrollWidth == clientWidth`) and maintain tap targets (>= 44px) at 360px, 768px, and 1280px screen widths.
---

## Trung — Application Review

Tool: ChatGPT / Codex.

Use Screen 2 of the ClubFlow final brief as the visual reference. Build Application Review with static HTML and local Bootstrap CSS. Keep the navigation, campaign statistics, labelled filter controls, six application rows and applicant profile visible at 360, 768 and 1280 px. Place the list and profile side by side on desktop and stack them on smaller screens. Use the agreed campaign dates, correct page title and ordinary relative links. The applicant profile must never cover the list.

Keep APP-001 selected and link to its local CV PDF. Show the screening controls as part of the prototype. The list, profile, notes and navigation must be available without JavaScript. Keep the mock records in data/review.json as a separate reference. Refresh the Review screenshots and W3C upload result for the final HTML.

---

## Huy — schedule.html, css/schedule.css

### Task 1: Screen 3 prototype (Interview Scheduling)

#### Prompt #1

> **Tool:** Antigravity (Gemini 3.8 Flash)  
> **Goal:** Create schedule.html and css/schedule.css following AGENTS.md, fixing brief errors 1, 4, 5, 6, and 8.

**Prompt text:**

```text
Build the initial prototype for Screen 3: schedule.html and css/schedule.css according to AGENTS.md and the team split plan for Milestone M3.
Requirements:
- Mobile-first responsive layout (360px, 768px, 1280px) using Bootstrap 5 CSS only and our own CSS.
- Landmark structure (<header>, <nav>, <main>, <footer>) with exactly one <h1>.
- Relative navigation links between index.html, review.html, and schedule.html; navbar-expand (always open).
- Statistics overview cards: Shortlisted: 8, Scheduled: 6, Conflicts: 1 (2 overlapping slots), Unassigned: 2.
- A prominent conflict banner detailing the overlap on 07/11/2026 at 09:20-09:40 with panelist ThS. Phan Thanh Hà and candidates Hoàng Thảo Vy (Room A101) and Phạm Quỳnh Nga (Room A102).
- Interview parameters form with visible <label> for each control.
- 8-row table wrapped in table-responsive: 4 Proposed, 2 Conflict, 2 Unassigned. All on 07/11/2026.
- Fix person dual role: 3 active panelists (TS. Lê Hoàng Nam, ThS. Phan Thanh Hà, Đặng Quốc Tuấn); Trần Gia Huy and Hoàng Thảo Vy are candidates only.
- Long Vietnamese name included ("Nguyễn Công Hoàng Đình Bảo") with word wrapping.
- Unassigned rows clearly state the assignment reason.
- Footer with verified count summary and no boilerplate template text.
- Full usability with JavaScript disabled; tap targets >= 44px; contrast >= 4.5:1.
```
#### Prompt #2

> **Tool:** Antigravity (Gemini 3.8 Flash)  
> **Goal:** Match the visual layout, components, and content of Screen 3 shown on Page 9 of ClubFlow-final-project-brief.pdf while maintaining responsive and rubric constraints.

**Prompt text:**

```text
Make the interface and content closely resemble the wireframe screenshot in the brief PDF (page 9, Screen 3 — Interview Scheduling). Include the top bar with SAB campaign tag and president profile, sidebar menu, breadcrumbs, 4 metric cards, amber conflict banner with ACTION NEEDED badge, automated parameters card with Auto-Assign Engine badge and 5 parameter boxes, search and filter toolbar, roster table with applicant initials avatars and pill status badges with colored dots, and table subfooter showing the 4 Proposed, 2 Conflict, 2 Unassigned breakdown.
```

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
