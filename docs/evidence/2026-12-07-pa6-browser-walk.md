# PA#6 browser walk, 7 December 2026

The recording uses application commit `41b30be`, its committed Vite build, Vite Preview and a real Express server with a freshly seeded disposable PostgreSQL 17 database. The upload used a test PDF and a seeded applicant account.

| Steps | Observed behavior |
|---|---|
| C1–C2 | The public page showed the 2026 campaign. A signed-out visit to Apply led to sign-in and returned to the application route. |
| C3–C4 | The Executive saved a campaign draft and previewed it. Interview setup returned HTTP 200 on save and still displayed 16 December after reload. Successful publishing is covered by the R1 server suite. |
| C5–C7 | Student A uploaded a PDF application for Design & Media. The private details page reloaded with the saved position. The Executive opened A01 and could see its internal screening note. |
| C8–C9 | The Executive generated the schedule, resolved the overlap and both unassigned rows, then saved six proposed interviews. A reload preserved the schedule. The Executive confirmed the schedule. |
| C10–C11 | The assigned interviewer submitted an assessment. Student A saw Pending before publication and PASS with a notification after publication. The published outcome remained visible after reload. |

The walkthrough prepared the remaining screening decisions and closed the demo campaign through the normal Executive HTTP routes. It used no direct database edits during the walkthrough.

| Drill | Request and response | State checked |
|---|---|---|
| R1 | Executive `POST /api/campaigns/:id/publish` with an invalid closing date returned 400 `VALIDATION` on `closesAt`. | A follow-up GET still showed a draft. |
| R7 | Executive `POST /api/schedule/confirm` before generating the schedule returned 409. | A follow-up GET showed that the schedule remained unconfirmed. |
| S4 | Student A `GET /api/me/applications/A12` returned 404. | A GET of Student A's own new application returned 200. |

Full server restart and JWT secret rotation were outside this recording.
