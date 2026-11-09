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
---

## Trung — Application Review

Tool: ChatGPT / Codex.

Use Screen 2 of the ClubFlow final brief as the visual reference. Build Application Review with static HTML and local Bootstrap CSS. Keep the navigation, campaign statistics, labelled filter controls, six application rows and applicant profile visible at 360, 768 and 1280 px. Place the list and profile side by side on desktop and stack them on smaller screens. Use the agreed campaign dates, correct page title and ordinary relative links. The applicant profile must never cover the list.

Keep APP-001 selected and link to its local CV PDF. Show the screening controls as part of the prototype. The list, profile, notes and navigation must be available without JavaScript. Keep the mock records in data/review.json as a separate reference. Refresh the Review screenshots and W3C upload result for the final HTML.

---

## Huy — schedule.html, css/schedule.css

### Prompt #1

> **Tool:**  
> **Goal:**

**Prompt text:**

```text

```
