# Self-assessment — PA#2

Submitted by:
- 21127300 — Nguyễn Cát Huy
- 24127163 — Nguyễn Sơn Hải
- 24127256 — Châu Vũ Trung

Total we claim: 89 / 100

| Criterion | Max | We claim | Evidence |
|---|---|---|---|
| 1. Three linked screens that trace back to the ClubFlow brief | 20 | 19 | `index.html` → `review.html` → `schedule.html` with relative links (PROTOTYPE.md §3). The eight "Fix these" items and every other change from the brief are listed in PROTOTYPE.md §4. The 8 candidates on `schedule.html` are the 8 Shortlisted rows of `review.html`, with the same names and student numbers. We checked each of the eight "Fix these" items on the pages themselves. |
| 2. Responsive at 360, 768 and 1280 px | 25 | 23 | `screenshots/` (index, review and schedule at 360, 768 and 1280 px). Mobile-first layouts with Bootstrap's `md` and `xl` breakpoints in `css/index.css`, `css/review.css` and `css/schedule.css`. Tables scroll inside `table-responsive` or stack into rows at 360 px. `css/base.css` sets a 44 px minimum height for buttons, links and fields. On all three pages the horizontal-scroll check prints `false` at the three widths and the tap targets measured at 360 px are at least 44 px. The nine screenshots were retaken after the last CSS change. |
| 3. Semantic, valid HTML | 20 | 18 | `checks/` holds the W3C result for each page, with 0 errors on all three. `header`, `nav`, `main`, `footer`, one `h1` per page and a label on every input in `index.html`, `review.html` and `schedule.html`. The checker was re-run after the last HTML change, and the heading outline and labels were checked in the Accessibility pane. |
| 4. Design you can check | 10 | 9 | One framework (Bootstrap 5.3.3, CSS file only) and no `!important` in our CSS. Every `padding`, `margin` and `gap` in `css/base.css`, `css/index.css`, `css/review.css` and `css/schedule.css` uses only 0.25, 0.5, 1, 1.5 or 3 rem (Bootstrap's scale), no text is below 16 px, and avatar and icon boxes are sized in rem. Contrast was checked by calculation for the colours written in our CSS: the `index.html` accent `#2634c4` is 8.9:1 with white, the amber button `.btn-resolve-row` in `css/schedule.css` is 5.0:1, and the helper grey `#475569` is 7.2:1. The main buttons and text on all three pages were also measured with the DevTools colour picker (4.5:1 or more). |
| 5. The brief and the rules file | 10 | 8 | `AGENTS.md` records the stack and a never list for the whole team. `brief.md` has the `index.html` prompt, which states the framework, breakpoints, no fixed widths, the semantic rules, relative links and how done is checked, plus the prompts for `review.html` and `schedule.html`. The constraints in the `review.html` and `schedule.html` prompts are less complete than in the `index.html` one. |
| 6. AI-LOG.md | 10 | 8 | `AI-LOG.md` has a section per member. Hải's entries record Changed and Rejected and two assistant errors with the check that caught each: edits to the shared `base.css` (noticed by comparing with the version already shared) and a first `index.html` that did not match the wireframe (caught by comparing screenshots). Part of the log was written from the chat after the work, not as we went. |
| 7. Commit history | 5 | 4 | `git log --format="%h \| %an \| %s"`: `AGENTS.md` is the first commit; each page has its own commit under its author's name (Hải: `index.html`; Trung, as CVTrung: `review.html`; Huy, as goby-fish: `schedule.html`); the final CSS commit is the responsive pass after the three-width checks. Hải also committed the schedule screenshots and W3C result. The review page is one large commit. |

## What we did not manage

- The AI-LOG for the first tasks was written afterwards, so it is thinner than it should be.
- The pages are static. The controls that do nothing yet are listed in PROTOTYPE.md §5 (search, filters, pagination, Edit, Resolve, + Assign Slot, Approve & Confirm Schedule and others).
- `review.html` shows the profile of one applicant (APP-001) only; the Review buttons of the other rows are disabled.
- The Dashboard link on `schedule.html` opens `index.html` as a placeholder.

## What we would do differently

- Agree one shared dataset (names, student numbers, dates) and one shared stylesheet before building the pages. We found the mismatch in names between Screen 2 and Screen 3, and the spacing values outside Bootstrap's scale in the page stylesheets, only when the pages were put together.
- Keep the shared `base.css` frozen once it was handed to the team, and put page styles in the page's own file from the start.
- Write each AI-LOG entry on the day of the task.
