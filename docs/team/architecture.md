# ClubFlow — repository structure

Where every file lives and who owns it, for PA#3 (front end and mock) and PA#4 (Express server).
Built from the PA#3 and PA#4 rubrics, decisions P6 (mock) and P7 (client base) and `docs/team/decisions.md`.
Draft by Trung, 27/11/2026; moved here from `docs/structure.md` on 03/12/2026. To change it, message the group first.
The PA#2 static prototype is on the `PA2` branch.

## Tree

```
clubflow/
├─ README.md                  what the project is, quick start, where each document is                               all
├─ AGENTS.md                  rules file the assistant reads (PA#5 scores its history)                                Hải
├─ AI-LOG.md                  one log for the whole project: PA#2, "## PA#3", "## PA#4", "## PA#5", then per member   all
├─ brief.md                   prompts, one "## <name>" section per member per milestone                               all
├─ FRONTEND.md                PA#3: team, how to run, demo accounts, routes, decisions, libraries, not done           all (Hải collects)
├─ BACKEND.md                 PA#4: the nine sections of the rubric (not yet written)                                 Trung leads
├─ HARNESS.md                 PA#5: gates, rules-file timeline, self-review (not yet written)                         Huy leads
├─ SELF_ASSESSMENT_REPORT.md  the current milestone's self-assessment                                                 all
├─ checks/                    PA#5: gates-final.txt, ci-runs.png                                                      Huy
├─ .github/workflows/         CI (PA#5)                                                                               Hải
├─ .gitignore                 node_modules/, .env, docs/.instruction/; client/dist/ stays tracked                     Hải
│
├─ docs/
│  ├─ api/                    the contract; checked as README.md, then files in name order, on a fresh server/mock    (see below)
│  │  ├─ README.md  01-auth.md  02-campaigns.md  03-interview-setup.md                                                  Hải
│  │  ├─ 04-applications.md                                                                                            Trung
│  │  ├─ 05-schedule.md  06-assessments-results.md                                                                     Huy
│  │  └─ 07-after-confirm.md                                                                                           Huy + Trung
│  ├─ design/                 what the product looks like and does
│  │  ├─ data-story.md        the demo story: campaign, timeline, accounts, applications                               Hải
│  │  ├─ ui.md                UI guide: palette, status pills, layout, accessibility                                   Trung
│  │  └─ flows/               one file per screen flow: c5-apply.md, c6-my-applications.md, c7-application-review.md   owner of the screen
│  ├─ team/                   how the team works
│  │  ├─ decisions.md         shared decisions (Vietnamese), was TEAM-DECISIONS.md                                     Hải
│  │  └─ architecture.md      this file                                                                                Trung
│  ├─ plans/                  working plans and handoffs written with the assistant (dated file names)                 author
│  ├─ evidence/               browser walks and check records: <steps>.md (c5-c7.md)                                   owner of the steps
│  └─ .instruction/           course material (rubrics, brief PDF, work plan); not committed                           —
│
├─ mock/                      PA#3 mock, Node built-in modules only; `node mock/server.mjs`, PORT or 3001
│  ├─ server.mjs  lib/        http, token → user, roles, MOCK_MODE, shared data, errors, router, test helpers          Hải (testing-http.mjs Trung)
│  ├─ routes/                 auth, campaigns, interview-setup (Hải); applications (Trung); schedule, assessments (Huy)
│  ├─ data/                   one JSON file per area, cv/sample-cv.pdf                                                 owner of the area
│  └─ tests/                  server.test.mjs, lib/, routes/, flows/ (one per docs/design/flows file), fixtures/      owner of the area
│
├─ client/                    React + Vite; dist/ is built after the last change and committed
│  ├─ package.json  package-lock.json  vite.config.js (/api proxied in server.proxy and preview.proxy)  index.html     Hải
│  └─ src/
│     ├─ main.jsx  App.jsx    entry; BrowserRouter; `*` → NotFound                                                      Hải
│     ├─ api/client.js        the only place that calls fetch                                                          Hải
│     ├─ app/routes.jsx       aggregates each feature's route array                                                    Hải
│     ├─ auth/  hooks/  components/  pages/  styles/                                                                   Hải
│     ├─ lib/format.js        every date/time helper (numeric for C5–C7, long for C1–C4 and C8–C11)                    Hải
│     └─ features/            one folder per area, each exports its own route array
│        ├─ auth/  campaign/  (C1–C4)                                                                                  Hải
│        ├─ applications/     (C5–C7)                                                                                  Trung
│        └─ schedule/  assessments/  (C8–C11)                                                                          Huy
│
└─ server/                    PA#4 Express server
   ├─ package.json  package-lock.json  .env.example                                                                    Hải
   ├─ src/
   │  ├─ app.js  config.js  errors.js  validate.js                                                                     Hải
   │  ├─ middleware/          auth.js (Hải), upload.js (Trung)
   │  ├─ routes/              one file per contract file: applications.js (Trung), others by their owner
   │  ├─ data/                SQL per area: pool.js, campaigns.js, setup.js (Hải); applications.js (Trung); schedule (Huy)
   │  └─ services/            pure rules and helpers: application-rules, files, list-query, csv, time (Trung); slots (Hải)
   ├─ db/                     schema.sql, seed.js, seed-data/                                                          Hải
   └─ test/                   one file per rule or flaw, named by its id (r2-apply.test.js, s5-upload.test.js);
                              helpers.js, fixtures/                                                                    owner of the rule
```

The server base files (Hải's) are listed by the names the applications code expects (`docs/plans/trung-handoff.md` section 6); correct them when the base is merged.
Uploaded CVs go to the folder named by `UPLOAD_DIR`, outside `server/src/`, and are never committed.

## Rules for the tree

- **Graded files stay at the root** with the names the rubrics use; `docs/api/` stays where `contract-check` reads it.
- **Shared code is Hải's** (`client/src/` outside `features/`, `mock/server.mjs`, `mock/lib/`, the server base). Need a change there? Message him; don't edit it.
- **A feature folder holds everything for that area**: `routes.jsx`, pages, `api.js` (one function per endpoint, built on `apiFetch`), pure helpers, their `*.test.js` (run with `node --test`, no Vitest), and one `<feature>.css` for styles that `docs/design/ui.md` does not cover.
- **Routes**: each feature exports an array, and `client/src/app/routes.jsx` aggregates them, so nobody edits the same lines.
- **Role homes** (C2): executive `/executive`, applicant `/my/applications`, interviewer `/interviews`.
- **Mock routes** follow the P6 shape: `export const routes = [{ method, path, roles, handler(ctx) }]`; static paths before `/:id`; every count computed from `ctx.list(...)` so `empty` mode shows 0.
- **Server tests** send real HTTP requests, start from a fresh seed, and carry the rule id first in the test name.
- **New documents**: a plan or handoff goes in `docs/plans/` with a dated name; a record of a check goes in `docs/evidence/`; nothing new at the root unless a rubric asks for it.
- **Nothing outside this tree** without telling the group (no new top-level folders, no second `package.json` outside `client/` and `server/`).

## Changes

- 27/11/2026 — first draft (Trung).
- 27/11/2026 — mock tests split by what they test: `lib/`, `routes/`, `flows/` (one per flow doc), `server.test.mjs`; HTTP helpers moved to `mock/lib/testing-http.mjs`; the real `mock/lib` files listed (Trung).
- 30/11/2026 — merged the three member branches, fixed client integration defects, and recorded final verification limits (Hải).
- 30/11/2026 — corrected the client tree after integration and removed unreferenced legacy client modules (Hải).
- 03/12/2026 — moved from `docs/structure.md`; docs regrouped into `design/`, `team/`, `plans/`, `evidence/`; `server/`, `checks/`, `BACKEND.md`, `HARNESS.md` and `README.md` added to the tree; PA#3-only integration notes removed (they are in `FRONTEND.md`); unused `client/src/routes/` removed; `client/src/utils/format.js` merged into `lib/format.js` (Trung, agreed by the team).
