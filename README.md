# ClubFlow

Recruitment for a student club (CSC13008, HCMUS). An Executive opens a campaign, applicants apply with a CV, the Executive screens and schedules interviews, interviewers assess, and results are published: steps C1–C11.

Team: Nguyễn Sơn Hải (24127163), Châu Vũ Trung (24127256), Nguyễn Cát Huy (21127300).

## Parts

| Folder | What | Guide |
|---|---|---|
| `client/` | React + Vite front end (PA#3) | [FRONTEND.md](FRONTEND.md) |
| `mock/` | Mock API on Node's built-in modules (PA#3) | [FRONTEND.md](FRONTEND.md) |
| `server/` | Express + PostgreSQL server (PA#4) | `BACKEND.md` (being written) |
| `docs/api/` | The API contract all three follow | [docs/api/README.md](docs/api/README.md) |

## Quick start (front end on the mock)

```powershell
node mock/server.mjs
# in another terminal
Set-Location client
npm ci
npm run dev
```

Open `http://localhost:5173`. Demo accounts are in [FRONTEND.md](FRONTEND.md#3-demo-accounts).

## Documents

| Where | What |
|---|---|
| [AGENTS.md](AGENTS.md) | Rules the coding assistant follows |
| [AI-LOG.md](AI-LOG.md), [brief.md](brief.md) | What we asked the assistant, and what we kept, changed or rejected |
| [SELF_ASSESSMENT_REPORT.md](SELF_ASSESSMENT_REPORT.md) | Self-assessment for the current milestone |
| [docs/api/](docs/api/README.md) | The contract: endpoints, error shape, examples |
| [docs/design/](docs/design/) | [Data story](docs/design/data-story.md), [UI guide](docs/design/ui.md), [screen flows](docs/design/flows/) |
| [docs/team/](docs/team/) | [Team decisions](docs/team/decisions.md) (Vietnamese), [repository structure](docs/team/architecture.md) |
| [docs/plans/](docs/plans/) | Working plans and handoffs |
| [docs/evidence/](docs/evidence/) | Records of browser walks and checks |
