# ClubFlow PA#3 self-assessment

**Proposed total: 79 / 100.** This is a conservative team self-assessment, not a predicted
lecturer's grade. Evidence points to repository files, automated checks, and the production-preview
walkthrough.

| # | Criterion | Marks | Evidence and basis |
|---|---|---:|---|
| 1 | The whole main flow, in React | 18 / 25 | `FRONTEND.md` records the implemented C1–C11 routes. C8–C11 were walked end-to-end in the production preview, including schedule confirmation, six assessments, six published results, and applicant notifications. Campaign creation/setup and an applicant's new application submission were not walked end-to-end in this final verification. |
| 2 | Routing, sign-in and shared state | 8 / 10 | `client/src/routes/routeTable.js`, `client/src/auth/AuthContext.jsx`, and the route table in `FRONTEND.md`; the production-preview CTA from review reached `/executive/schedule`, an unknown path showed not-found, and the Executive was denied `/interviews` on direct navigation and reload. The Back button and every route/reload combination were not rechecked. |
| 3 | Data from the API | 7 / 10 | Client and mock tests cover loading/error/empty behavior and all four mock modes. The full set of data screens was not exercised in each mode in the browser. |
| 4 | Forms | 7 / 10 | Client tests cover application, assessment, result and schedule validation; browser verification submitted schedule edits, interviewer assessments and final results. Campaign, setup and application-form error/success cases were not all walked in the browser. |
| 5 | The contract and the mock | 14 / 15 | `docs/api/README.md` and `docs/api/01-*.md`–`07-*.md`; the supplied checker passed 104/104 examples with 0 FAIL and examples for 36/36 endpoints. The mock test suite passed 114/114 and covers normal, slow, error and empty modes. |
| 6 | Responsive, semantic, valid | 3 / 5 | `FRONTEND.md` records 360/768/1280 px overflow checks on representative screens. The all-route matrix, tap-target measurements and W3C rendered-page check remain incomplete. |
| 7 | The brief and the rules file | 9 / 10 | `brief.md` contains the PA#3 prompts and `AGENTS.md` records the React, contract, mock-mode, accessibility and verification constraints. |
| 8 | AI-LOG.md | 9 / 10 | `AI-LOG.md` has PA#3 entries by member, records issues caught by checks and changes requested, and now includes the integration and final verification. |
| 9 | Commit history | 4 / 5 | `git log` retains separate contract, mock, client and merge commits; the integration fixes and final documentation are grouped into one closing change rather than one commit per individual check. |
|   | **Total** | **79 / 100** | |

## What remains

- Complete the browser walkthrough of C1–C7, especially creating/publishing a campaign and
  submitting a new application.
- Open every documented route at 360, 768 and 1280 px; verify tap targets and run the W3C checker
  against rendered HTML.
- Exercise the UI in slow, error and empty mock modes, including retrying after returning to normal.
- The final zip filename requires the team members' student IDs. No zip is included in this repository.
