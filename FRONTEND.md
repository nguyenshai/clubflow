# ClubFlow PA#3 front end

## Run locally

From the repository root, start the mock in one terminal:

```powershell
node mock/server.mjs
```

In a second terminal:

```powershell
Set-Location client
npm ci
npm run dev
```

Open `http://localhost:5173`. Vite proxies relative `/api` requests to the mock on port 3001.
To check the committed production build instead, run `npm run build` and `npx vite preview` from
`client/`; preview also proxies `/api` to the mock.

The mock accepts `MOCK_MODE=normal`, `slow`, `error`, or `empty`. In PowerShell, set the value
before starting the mock, for example:

```powershell
$env:MOCK_MODE = 'slow'
node mock/server.mjs
```

Restart the mock after changing modes. The default is `normal`.

## Demo accounts

| Name in examples | Role | E-mail | Password |
|---|---|---|---|
| `exec` | executive | `exec@clubflow.test` | `exec-demo` |
| `studentA` | applicant | `studenta@clubflow.test` | `studenta-demo` |
| `studentB` | applicant | `studentb@clubflow.test` | `studentb-demo` |
| `int-content` | interviewer | `int-content@clubflow.test` | `int-content-demo` |
| `int-comms` | interviewer | `int-comms@clubflow.test` | `int-comms-demo` |

These are local mock credentials, not production accounts.

## Routes

Open routes directly as well as through the app's links. The `:id` and `:positionId` segments are
route parameters.

| Path | Who | Step / screen |
|---|---|---|
| `/` | Visitor | C1 — current campaign and open positions |
| `/login` | Everyone | C2 — sign in |
| `/executive` | Executive | C2 — executive home |
| `/executive/campaigns` | Executive | C3 — campaign list |
| `/executive/campaigns/new` | Executive | C3 — create campaign |
| `/executive/campaigns/:id` | Executive | C3 — edit campaign |
| `/executive/campaigns/:id/preview` | Executive | C3 — preview campaign |
| `/executive/interview-setup` | Executive | C4 — interviewers, rooms and slots |
| `/apply/:positionId` | Applicant | C5 — apply for a position |
| `/my/applications` | Applicant | C6 — own applications |
| `/my/applications/:id` | Applicant | C6 — own application detail |
| `/review` | Executive | C7 — review applications |
| `/executive/schedule` | Executive | C8–C9 — generate, edit and confirm schedule |
| `/interviews` | Interviewer | C10 — assigned interviews and assessments |
| `/executive/results` | Executive | C11 — record and publish results |
| `/notifications` | Applicant | C11 — notifications and own outcomes |

An unrecognized path uses the not-found screen. Protected paths redirect signed-out visitors to
sign-in and return them to the requested path after sign-in. Role access is determined by the
authenticated user returned by the mock.

## Product decisions

- Only one campaign may be `open`. Publishing another while one is open returns
  `409 CAMPAIGN_ALREADY_OPEN`; `GET /api/campaigns/current` returns the open campaign, or the
  most recently opened closed campaign when none is open.
- A new campaign does not inherit the previous campaign's interview setup or slots.
- A rejected applicant sees the CV-round rejection only, not interview information or a final
  result.
- Schedule confirmation is refused until screening is complete and no rows are conflicted or
  unassigned. A confirmed schedule makes campaign, setup, screening and schedule changes read-only.
- Closing applications uses `POST /api/campaigns/:id/close`, as agreed in
  `TEAM-DECISIONS.md` and documented in `docs/api/`.

## Verification completed

- `npm test` in `client/`: 64 tests pass.
- `node --test "mock/tests/**/*.test.mjs"` from the repository root: 114 tests pass.
- `npm run build` in `client/`: passes; `client/dist/` is the production build.
- Production preview and the mock both returned HTTP 200. Browser checks opened and reloaded all
  listed screen paths using the relevant demo roles. The selected representative screens
  `/review`, `/executive/schedule`, `/apply/p-content`, `/notifications`, and `/interviews` had no
  horizontal overflow at 360, 768 and 1280 px.
- The assignment-supplied contract checker was run against a freshly started mock: 104/104
  examples passed, 0 FAIL, and all 36 documented endpoints had examples. Its notes for PDF and
  CSV response bodies are expected because those examples omit a body.
- The browser walkthrough completed C8–C11: reviewed the remaining applications, resolved the
  draft to six proposed interviews with no conflicts or unassigned rows, confirmed the schedule,
  submitted six interviewer assessments, and published six results. Student A saw both interview
  and result notifications for A01/A02; Student B's rejected A12 showed no interview or final result.
  The review-page CTA also opens `/executive/schedule` in the production preview.
- The production-preview browser walkthrough also covered C1–C7: public campaign, role sign-ins,
  campaign draft create/edit/preview, interview setup save, application validation and successful
  PDF submission, applicant detail, and executive note/reject. Publishing the draft returned the
  expected `409` because `c-2026` remained open; successful publication and closing were not tested.
- All 18 documented route instances (including populated parameter routes) were opened with the
  relevant role at 360, 768 and 1280 px: all rendered a main heading and none had horizontal overflow.
- A route transition from creating a campaign draft to its edit route was rechecked after fixing
  `useApi` request-key state; the saved draft rendered without the prior null-data crash.
- An unknown path showed the not-found screen; the Executive was denied `/interviews` on direct
  navigation and after reload.
- The slow/error/empty modes in the UI, tap-target measurements and W3C rendered-page checker have
  not been completed. Automated tests and browser checks do not prove those remaining checks.

The contract checker is supplied separately with the assignment. Copy it to
`tools/contract-check.mjs` if you want to use the repository command in `AGENTS.md`; run it against
a freshly started mock before submission.
