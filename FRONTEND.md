# ClubFlow PA#3 front end

## 1. Team

| Full name | Student ID | PA#3 work |
|---|---:|---|
| Nguyễn Sơn Hải | 24127163 | C1–C4, shared React foundation, mock core and integration |
| Châu Vũ Trung | 24127256 | C5–C7, applications and review |
| Nguyễn Cát Huy | 21127300 | C8–C11, schedule, assessments and results |

## 2. How to run it

From the repository root, start the mock:

```powershell
node mock/server.mjs
```

In another terminal:

```powershell
Set-Location client
npm ci
npm run dev
```

Open `http://localhost:5173`. Vite proxies relative `/api` requests to the mock on port 3001.
To build and preview the committed production version, run these commands from `client/`:

```powershell
npm run build
npx vite preview
```

The mock defaults to `MOCK_MODE=normal`. It also supports `slow`, `error` and `empty`; set
`$env:MOCK_MODE = 'slow'` (or another mode) before starting/restarting the mock.

## 3. Demo accounts

These are local mock credentials, not production accounts.

| Name in examples | Role | E-mail | Password |
|---|---|---|---|
| `exec` | Executive | `exec@clubflow.test` | `exec-demo` |
| `studentA` | Applicant; seeded applications A01 and A02 | `studenta@clubflow.test` | `studenta-demo` |
| `studentB` | Applicant; seeded application A12 | `studentb@clubflow.test` | `studentb-demo` |
| `int-content` | Interviewer for Content | `int-content@clubflow.test` | `int-content-demo` |
| `int-comms` | Interviewer for Communications | `int-comms@clubflow.test` | `int-comms-demo` |

## 4. Routes

Protected routes redirect signed-out visitors to sign-in and return them to the requested route.
Opening a protected route with the wrong role shows the access-denied screen. On a fresh mock,
the seeded IDs include campaign `c-2026`, positions `p-content`, `p-comms`, `p-events`,
`p-design`, applications `A01`–`A12`, and interviews `I01`–`I06` after schedule generation.
Rows marked "after" have useful data only after that step; opening them earlier shows the
described empty or prerequisite message rather than a blank screen.

| Browser path | Role | Step / screen | API endpoints used |
|---|---|---|---|
| `/` | Visitor | C1 — current campaign and open positions; Apply links lead to sign-in when signed out | `GET /api/campaigns/current` |
| `/login` | Everyone | C2 — sign in; a saved session is checked on reload | `POST /api/auth/login`; `GET /api/auth/me` on reload |
| `/executive` | Executive | C2 — Executive home/navigation | None |
| `/executive/campaigns` | Executive | C3 — campaign list; close an open campaign | `GET /api/campaigns`; `POST /api/campaigns/:id/close` |
| `/executive/campaigns/new` | Executive | C3 — create and save a campaign draft | `POST /api/campaigns` |
| `/executive/campaigns/c-2026` or `/executive/campaigns/:id` | Executive | C3 — edit a campaign; a newly created draft is opened here after saving | `GET /api/campaigns/:id`; `PUT /api/campaigns/:id`; `POST /api/campaigns/:id/publish` |
| `/executive/campaigns/c-2026/preview` or `/executive/campaigns/:id/preview` | Executive | C3 — preview the campaign before publishing | `GET /api/campaigns/:id` |
| `/executive/interview-setup` | Executive | C4 — configure interviewers, rooms, availability and slot duration | `GET /api/campaigns/current`; `GET /api/interview-setup`; `GET /api/rooms`; `GET /api/interviewers`; `PUT /api/interview-setup` |
| `/apply/p-content` or `/apply/:positionId` | Applicant | C5 — apply for a position; duplicate applications link to the existing application | `GET /api/campaigns/current`; `GET /api/interview-setup/slots`; `GET /api/me/applications`; `POST /api/applications` |
| `/my/applications` | Applicant | C6 — list only this applicant's applications | `GET /api/me/applications` |
| `/my/applications/A01` or `/my/applications/:id` | Applicant | C6 — view own application, progress, interview and published result; CV opens on request | `GET /api/me/applications/:id`; `GET /api/applications/:id/cv` |
| `/review` and `/review?open=A01` | Executive | C7 — review/search/filter/sort/page, open the A01 drawer, export CSV, add a note, shortlist or reject | `GET /api/applications`; `GET /api/applications/:id`; `GET /api/applications/:id/cv`; `GET /api/applications/export`; `PUT /api/applications/:id/note`; `POST /api/applications/:id/decision` |
| `/executive/schedule` | Executive | C8–C9 — generate, resolve, edit, save, export and confirm a schedule; before confirmation the page explains any unmet prerequisite | `GET /api/schedule`; `GET /api/campaigns/current`; `GET /api/interview-setup/slots`; `GET /api/rooms`; `GET /api/interviewers`; `POST /api/schedule/generate`; `PUT /api/interviews/:id`; `POST /api/interviews/:id/resolve`; `POST /api/schedule/save`; `GET /api/schedule/export`; `POST /api/schedule/confirm` |
| `/interviews` | Interviewer | C10 — after C9, view assigned confirmed interviews, their CVs and one assessment per interview; before C9 an empty-state message is shown | `GET /api/interviews`; `GET /api/applications/:id/cv`; `GET /api/interviews/:id/assessment`; `POST /api/interviews/:id/assessment` |
| `/executive/results` | Executive | C11 — after C9, review assessments, save Pass/Fail and publish each result; before a confirmed schedule a prerequisite message is shown | `GET /api/schedule`; `GET /api/applications?status=shortlisted&pageSize=50`; `GET /api/interviews/:id/assessment`; `PUT /api/applications/:id/result`; `POST /api/applications/:id/result/publish` |
| `/notifications` | Applicant | C11 — view personal notifications and application outcomes; before publication the page shows pending outcomes or an empty state | `GET /api/notifications`; `GET /api/me/applications` |

## 5. Product owner decisions

No product-owner posts were used. The repository and assignment materials available to the team
contain no post URL or product-owner response; `docs/design/data-story.md` records that asking for
confirmation was planned, not that an answer was received. The local decisions used to implement
behavior are recorded in [docs/team/decisions.md](./docs/team/decisions.md) and
[docs/design/data-story.md](./docs/design/data-story.md); they are team decisions, not product-owner post
citations. They include the single-open-campaign rule, the schedule-confirmation prerequisites,
and what a rejected applicant can see.

## 6. Libraries

- React 18 and Vite 5 — application UI and build.
- React Router DOM 6 with `BrowserRouter` — client-side routing and role-specific routes.
- Bootstrap 5.3.3 — the single CSS framework and responsive layout.
- React Hook Form 7 — application-form state and validation.
- Node.js built-in modules — mock server, without mock-side npm dependencies.
- Node's built-in test runner — client and mock tests.

## 7. Not done

- The final browser walkthrough did not repeat C5's second-position, duplicate-application and
  closed-campaign value-retention cases, or all C7 search/filter/export/shortlist actions.
  Automated client and mock tests cover these flows.
- All 17 concrete route paths were loaded in normal, slow, error and empty mock modes. Slow-mode
  loading and settlement were explicitly checked on the review list and the A01 drawer. Error-mode
  Retry recovery was verified for the interview screen and the review drawer after restoring the
  mock; Retry was not individually clicked on every data route. Automated mock-flow tests cover all
  four modes.
- A locally hosted Nu Html Checker (vnu 26.11.28) checked rendered DOM snapshots for all 17 route
  paths with no errors or warnings. The full application form and duplicate-application state were
  also checked; a warning on the duplicate-state card was fixed by rendering it as a `div`, not an
  unnamed section. After fixing undersized standalone links, all 17 concrete route paths were
  checked at 360, 768 and 1280 px (51 checks): each had a main heading, no horizontal overflow, and
  all visible buttons and links measured at least 44 px at 360 px.
