# ClubFlow PA#3 self-assessment

**Proposed total: 85 / 100.** This is a conservative team self-assessment, not a predicted
lecturer's grade. Evidence points to repository files, automated checks, and the production-preview
walkthrough.

| # | Criterion | Marks | Evidence and basis |
|---|---|---:|---|
| 1 | The whole main flow, in React | 20 / 25 | `FRONTEND.md` records the implemented C1–C11 routes. C1–C7 were browser-walked through campaign draft creation/edit/preview, setup save, a validated PDF application, applicant detail, and executive note/reject; C8–C11 were walked through schedule confirmation, six assessments, six published results, and applicant notifications. A successful campaign publish was not tested because the existing campaign was still open; the expected 409 was verified. |
| 2 | Routing, sign-in and shared state | 9 / 10 | `client/src/routes/routeTable.js`, `client/src/auth/AuthContext.jsx`, and the route table in `FRONTEND.md`; Executive, Applicant and Interviewer sign-ins and role-specific routes were checked, the review CTA reached `/executive/schedule`, an unknown path showed not-found, and the Executive was denied `/interviews`. All documented routes rendered at the three checked widths. |
| 3 | Data from the API | 7 / 10 | Client and mock tests cover loading/error/empty behavior and all four mock modes. The full set of data screens was not exercised in each mode in the browser. |
| 4 | Forms | 9 / 10 | Browser checks covered campaign draft save/edit/preview and the expected publish conflict, interview setup save, invalid and successful application submission with a PDF, executive note save and rejection, plus the previously recorded schedule, assessment and result flows. |
| 5 | The contract and the mock | 14 / 15 | `docs/api/README.md` and `docs/api/01-*.md`–`07-*.md`; the supplied checker passed 104/104 examples with 0 FAIL and examples for 36/36 endpoints. The mock test suite passed 114/114 and covers normal, slow, error and empty modes. |
| 6 | Responsive, semantic, valid | 4 / 5 | All 18 documented route instances were checked at 360, 768 and 1280 px in the production preview: all rendered a main heading and none had horizontal overflow. Tap-target measurements and the W3C rendered-page check remain incomplete. |
| 7 | The brief and the rules file | 9 / 10 | `brief.md` contains the PA#3 prompts and `AGENTS.md` records the React, contract, mock-mode, accessibility and verification constraints. |
| 8 | AI-LOG.md | 9 / 10 | `AI-LOG.md` has PA#3 entries by member, records issues caught by checks and changes requested, and now includes the integration and final verification. |
| 9 | Commit history | 4 / 5 | `git log` retains separate contract, mock, client and merge commits; the integration fixes and final documentation are grouped into one closing change rather than one commit per individual check. |
|   | **Total** | **85 / 100** | |

## What remains

- Verify successful campaign publication and campaign closing in the browser; publication was
  correctly blocked while `c-2026` remained open.
- Exercise the UI in slow, error and empty mock modes, including retrying after returning to normal.
- Measure tap targets and run the W3C checker against rendered HTML.
- The final zip filename requires the team members' student IDs. No zip is included in this repository.
