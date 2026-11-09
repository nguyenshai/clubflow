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
