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

Tool: Claude Code (Claude Opus 5.5), run in the team repository. Prompts are in the order given. Choices made in the assistant's question dialogs are quoted as answers. Materials given to the assistant: the PA#3 assignment folder (PA3.txt, the PA#3 rubric PDF, the ClubFlow final brief PDF, contract-check.mjs and its README as PDFs) and the team split `ClubFlow-PA3-Phân-công-nhiệm-vụ-nhóm.docx`.

### Task 0: Read the assignment, plan Trung's part, propose team decisions

#### Prompt #1

```text
read @PA\PA3\ and summarize the task for this assignment
```

#### Prompt #2

```text
inspect my task (Trung) on @PA\PA3\ClubFlow-PA3-Phân-công-nhiệm-vụ-nhóm.docx . Then draft a plan step by step work to delivery these /superpowers:writing-plans
```

#### Prompt #3

```text
settle them in a doc/ folder yourself then it will be deliver to other member. Draft our your suggestion first
i mean the P1-P10, you suggest solution for each one yourself first
```

The team agreed the proposed decisions P1–P10 (error shape, ids, slots, closing the campaign, read-only lock, mock structure, client foundation, application object, sample data, timeline) on 24/11/2026.

### Task 1: Applications contract (docs/api/04-applications.md)

#### Prompt #1

```text
ok now conduct my tasks, step by step and ask me if something need resolve
```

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

### Task 4: Shared UI guide (docs/ui.md)

#### Prompt #1

```text
alright, C6 and C7 first. But first what is the current web style?
```

#### Prompt #2

```text
create a docs/ui.md plan to unify and inform other member work about creating a UI. Plan out here first
```

Answers given to the assistant's questions about the outline:

```text
1. Palette: your suggestion (Hải's index.css palette as the base)
2. Language: English
3. Only docs/ui.md now; Trung tells Hải about the tokens file and shared components
```

### Task 5: Move the PA#2 prototype to its own branch

#### Prompt #1

```text
and also clear or move old work from previous PA into somewhere and commit at initial base for PA3
```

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