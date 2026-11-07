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

---

# Trung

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

