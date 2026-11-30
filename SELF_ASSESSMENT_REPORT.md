# ClubFlow PA#3 self-assessment

**Proposed total: 87 / 100.** This is a conservative team self-assessment, not a predicted
lecturer's grade. Evidence points to repository files, automated checks, and the production-preview
walkthrough.

| # | Criterion | Marks | Evidence and basis |
|---|---|---:|---|
| 1 | The whole main flow, in React | 21 / 25 | `FRONTEND.md` records the implemented C1–C11 routes. C1–C7 were browser-walked through campaign draft creation/edit/preview, setup save, a validated PDF application, applicant detail, and executive note/reject; C8–C11 were walked through schedule confirmation, six assessments, six published results, and applicant notifications. In a fresh normal mock, the Executive closed `c-2026`, saved a valid new draft, published it successfully, and verified the closed/open statuses in the campaign list and the new campaign on the public page. A separate publish attempt while the old campaign remained open returned the expected 409. |
| 2 | Routing, sign-in and shared state | 9 / 10 | `client/src/routes/routeTable.js`, `client/src/auth/AuthContext.jsx`, and the route table in `FRONTEND.md`; Executive, Applicant and Interviewer sign-ins and role-specific routes were checked, the review CTA reached `/executive/schedule`, an unknown path showed not-found, and the Executive was denied `/interviews`. All documented routes rendered at the three checked widths. |
| 3 | Data from the API | 7 / 10 | Client and mock tests cover loading/error/empty behavior and all four mock modes. All 17 documented routes were loaded in normal, slow, error and empty modes; slow-mode review-list and drawer loading were explicitly observed. Retry recovery was verified on the interview screen and review drawer after restoring normal mode, but was not clicked on every data route. |
| 4 | Forms | 9 / 10 | Browser checks covered campaign draft save/edit/preview, successful publication after closing the active campaign and the expected publish conflict, interview setup save, invalid and successful application submission with a PDF, executive note save and rejection, plus the previously recorded schedule, assessment and result flows. |
| 5 | The contract and the mock | 14 / 15 | `docs/api/README.md` and `docs/api/01-*.md`–`07-*.md`; the supplied checker passed 104/104 examples with 0 FAIL and examples for 36/36 endpoints. The mock test suite passed 114/114 and covers normal, slow, error and empty modes. |
| 6 | Responsive, semantic, valid | 5 / 5 | All 17 concrete route paths were checked at 360, 768 and 1280 px in the production preview (51 checks): all rendered a main heading, none had horizontal overflow, and visible buttons/links measured at least 44 px at 360 px. A DOM scan found no missing landmarks, extra/missing h1, skipped heading levels, unlabeled inputs or unnamed controls. A locally hosted Nu Html Checker (vnu 26.11.28) checked rendered snapshots for all 17 routes with no errors or warnings; the full application form and duplicate-application state also passed after correcting the latter's unnamed section. |
| 7 | The brief and the rules file | 9 / 10 | `brief.md` contains the PA#3 prompts and `AGENTS.md` records the React, contract, mock-mode, accessibility and verification constraints. |
| 8 | AI-LOG.md | 9 / 10 | `AI-LOG.md` has PA#3 entries by member, records issues caught by checks and changes requested, and now includes the integration and final verification. |
| 9 | Commit history | 4 / 5 | `git log` retains separate contract, mock, client and merge commits; the integration fixes and final documentation are grouped into one closing change rather than one commit per individual check. |
|   | **Total** | **87 / 100** | |

## What remains

- Repeat every C5/C7 browser interaction listed in `FRONTEND.md`; automated tests cover the cases
  not repeated in the final walkthrough.
- Click Retry on every individual data route; recovery was directly verified on representative
  routes, while all 17 routes were checked for their normal, slow, error and empty-mode states.
- The hand-in archive is named `21127300-24127163-24127256_87.zip`; it is created outside the
  repository so it does not contain itself.
