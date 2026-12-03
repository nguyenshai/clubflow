# ClubFlow PA#3 — repository structure

Where every PA#3 file lives and who owns it. Built from the PA#3 rubric, decisions P6 (mock) and P7 (client base) and `TEAM-DECISIONS.md`.
Draft by Trung, 27/11/2026. To change it, message the group first. The PA#2 static prototype is on the `PA2` branch.

## Tree

```
clubflow/
├─ AGENTS.md                  rules file the assistant reads — rewrite for React + the contract (rubric criterion 7)   Hải
├─ FRONTEND.md                team, how to run, demo accounts, routes, product-owner decisions, libraries, not done    all (Hải collects)
├─ brief.md                   PA#3 prompts only, one "## <name>" section each (replaces the PA#2 brief)                 all
├─ AI-LOG.md                  PA#2 entries kept, then "## PA#3" → "### Hải" / "### Trung" / "### Huy"                  all
├─ SELF_ASSESSMENT_REPORT.md  PA#3 version, written last                                                                all
├─ .gitignore                 node_modules/ only — client/dist/ must stay tracked                                      Hải
├─ docs/
│  ├─ api/                    the contract; checked as README.md, then files in name order, on a fresh mock
│  │  ├─ README.md            base path, auth header, error shape, status codes, table of every endpoint                Hải
│  │  ├─ 01-auth.md                                                                                                    Hải
│  │  ├─ 02-campaigns.md                                                                                               Hải
│  │  ├─ 03-interview-setup.md                                                                                         Hải
│  │  ├─ 04-applications.md                                                                                            Trung
│  │  ├─ 05-schedule.md                                                                                                Huy
│  │  ├─ 06-assessments-results.md                                                                                     Huy
│  │  └─ 07-after-confirm.md                                                                                           Huy + Trung
│  ├─ data-story.md           the demo story: campaign, timeline, accounts, applications                               Hải
│  ├─ structure.md            this file                                                                                Trung
│  └─ ui.md                   UI guide                                                                                 Trung
│
├─ mock/                      Node built-in modules only; `node mock/server.mjs`, PORT or 3001
│  ├─ server.mjs              http, token → user, roles, MOCK_MODE (normal/slow/error/empty), one log line per request Hải
│  ├─ lib/
│  │  ├─ db.mjs  errors.mjs  router.mjs                shared data, error shape, route matching                       Hải
│  │  ├─ testing.mjs          makeCtx(), call() for route tests without a server                                       Hải
│  │  └─ testing-http.mjs     startMock() on a free port, client(), assertError() for tests over HTTP                  Trung
│  ├─ routes/
│  │  ├─ auth.mjs  campaigns.mjs  interview-setup.mjs                                                                  Hải
│  │  ├─ applications.mjs                                                                                              Trung
│  │  └─ schedule.mjs  assessments.mjs                                                                                 Huy
│  ├─ data/
│  │  ├─ users.json  campaigns.json  rooms.json  setup.json                                                            Hải
│  │  ├─ applications.json  cv/sample-cv.pdf                                                                           Trung
│  │  └─ schedule.json  assessments.json  notifications.json                                                           Huy
│  └─ tests/                  node --test "mock/tests/**/*.test.mjs"; the folders mirror mock/ and docs/flows/        each
│     ├─ server.test.mjs      what every route shares: 401/403, unknown path, bad body, modes                          each
│     ├─ lib/<name>.test.mjs  one per mock/lib file (db.test.mjs)                                                     each
│     ├─ routes/<name>.test.mjs  one per mock/routes file, handlers called directly (no server)                       owner of the route
│     ├─ flows/<flow>.test.mjs   one per docs/flows/<flow>.md, the screen's requests over HTTP in every mode         owner of the screen
│     └─ fixtures/<area>.mjs  request builders shared by the tests of one area                                         owner of the area
│
└─ client/                    React + Vite
   ├─ package.json  package-lock.json   lock file committed, so `npm ci` works                                          Hải
   ├─ vite.config.js          /api → http://localhost:3001 in BOTH server.proxy and preview.proxy                       Hải
   ├─ index.html                                                                                                        Hải
   ├─ dist/                   built after the last change and committed — this is what is graded                       all
   └─ src/
      ├─ main.jsx             imports bootstrap CSS, styles/tokens.css, styles/base.css                                Hải
      ├─ App.jsx              BrowserRouter; merges each feature's route array; `*` → NotFound                         Hải
      ├─ styles/              tokens.css (palette from docs/ui.md), base.css (from PA#2: 44 px targets, wrapping)      Hải
      ├─ api/client.js        apiFetch(path, {method, body, signal, responseType}), ApiError                           Hải
      ├─ auth/                AuthContext.jsx, RequireRole.jsx, roles.js                                                Hải
      ├─ pages/               NotFound.jsx, Forbidden.jsx, Placeholder.jsx                                              Hải
      ├─ routes/              isolated routeTable.js helper and tests (not used by the app router)                     —
      ├─ hooks/               useApi.js, usePageTitle.js, useDebouncedValue.js                                         Hải
      ├─ lib/                 format.js (application date/time helpers)                                                Hải
      ├─ utils/               format.js (campaign/schedule date/time helpers)                                          Hải
      ├─ components/          Layout, PageHeader, Panel, StatCard, StatusBadge, DataState, Field, ConfirmButton, Check Hải
      ├─ app/                 routes.jsx aggregates feature route arrays                                               Hải
      └─ features/            one folder per area; each exports its own route array
         ├─ auth/             LoginPage.jsx                                                                            Hải
         ├─ campaign/         C1 public campaign, C3 create / preview / publish, C4 interview setup                   Hải
         ├─ applications/     C5 apply, C6 my applications, C7 review list + drawer                                    Trung
         ├─ schedule/         C8 draft schedule, C9 confirm                                                            Huy
         └─ assessments/      C10 interviewer assessments, C11 results + notifications                                Huy
```

## Rules for the tree

- **Shared code is Hải's** (`client/src/` outside `features/`, `mock/server.mjs`, `mock/lib/`). Need a change there? Message him; don't edit it.
- **A feature folder holds everything for that area**: `routes.jsx`, pages, `api.js` (one function per endpoint, built on `apiFetch`), pure helpers, their `*.test.js` (run with `node --test`, no Vitest), and one `<feature>.css` for styles that `docs/ui.md` does not cover.
- **Routes**: each feature exports an array, and `client/src/app/routes.jsx` aggregates them, so nobody edits the same lines:
  ```js
  // client/src/features/applications/routes.jsx
  export const applicationRoutes = [
    { path: '/apply/:positionId', roles: ['applicant'], element: <ApplyPage /> },
  ];
  ```
- **Role homes** (C2): executive `/executive`, applicant `/my/applications`, interviewer `/interviews`.
- **Mock routes** follow the P6 shape: `export const routes = [{ method, path, roles, handler(ctx) }]`; static paths before `/:id`; every count computed from `ctx.list(...)` so `empty` mode shows 0.
- **Nothing outside this tree** without telling the group (no new top-level folders, no second `package.json`).

## Integration status

- `brief.md` now contains the PA#3 prompt record; the earlier PA#2 prompts remain in `AI-LOG.md`.
- `AI-LOG.md` has one `## PA#3` section with entries for Hải, Trung and Huy.
- `AGENTS.md` records the React, API-contract, mock-mode and verification rules for this milestone.
- The root `.gitignore` excludes `node_modules/`; `client/dist/` remains trackable for grading.
- The contract checker is supplied separately and is not included in this repository or hand-in ZIP.
- `FRONTEND.md` documents setup, demo accounts, routes, decisions and verification. A proposed
  self-assessment is recorded in `SELF_ASSESSMENT_REPORT.md`; the hand-in archive uses the
  ascending-ID name `21127300-24127163-24127256_87.zip`, includes `.git` and `client/dist/`, and
  excludes `node_modules/`.

## Changes

- 27/11/2026 — first draft (Trung).
- 27/11/2026 — mock tests split by what they test: `lib/`, `routes/`, `flows/` (one per flow doc), `server.test.mjs`; HTTP helpers moved to `mock/lib/testing-http.mjs`; the real `mock/lib` files listed (Trung).
- 30/11/2026 — merged the three member branches, fixed client integration defects, and recorded final verification limits (Hải).
- 30/11/2026 — corrected the client tree after integration and removed unreferenced legacy client modules (Hải).
