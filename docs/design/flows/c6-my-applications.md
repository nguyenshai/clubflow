# C6 — My applications (applicant)

Owner: Châu Vũ Trung. Contract: [`docs/api/04-applications.md`](../../api/04-applications.md). Look and behaviour: [`docs/design/ui.md`](../ui.md).

## Purpose

Rubric step C6: "*My applications*: one row per application, with its status — submitted, shortlisted or rejected after CV screening, the interview time and room once the schedule is confirmed, the result once published. Only their own."

The applicant also reaches C11 here: the published result shows on the application (Huy adds the in-app notification).

## Routes

Rows ready for the Routes table of `FRONTEND.md`:

| Path | Role | Steps | Endpoints |
|---|---|---|---|
| `/my/applications` | applicant | C6, C11 | `GET /api/me/applications` |
| `/my/applications/A01` | applicant | C6, C11 | `GET /api/me/applications/:id`, `GET /api/applications/:id/cv` |

`/my/applications` is the applicant's home after sign-in (decision P7). Page titles: "My applications · ClubFlow" and "Application A01 · ClubFlow".

## Flow

```
sign in as studentA ──► /my/applications            GET /api/me/applications
                           ├─ card A01 Content  ─► /my/applications/A01   GET /api/me/applications/A01
                           ├─ card A02 Comms    ─► /my/applications/A02        [View my CV] → GET /api/applications/A02/cv
                           └─ [See open positions] ─► C1 (Hải's route)
```

1. The applicant signs in and lands on `/my/applications`.
2. The page loads the list once and shows one card per application, oldest first (the API's order).
3. "View details" on a card is a router link to `/my/applications/:id`; Back returns to the list.
4. The detail page loads that one application. "View my CV" fetches the PDF as a blob and opens it in a new tab.
5. After Huy's C9 (schedule confirmed) the interview line fills in; after C11 (result published) the result shows. Both come from the same endpoints, no extra request.

## Screen layout

| Width | List | Detail |
|---|---|---|
| 360 px | one column of cards; nav as a row of links above the page | panels stacked: application, progress, interview, result |
| 768 px | cards in one column, wider; sidebar still above | same as 360, more room per panel |
| 1280 px | sidebar on the left; cards in a two-column grid | application panel on the left, progress + interview + result on the right |

### List card content

- Position title (`position.title`) as the card's `<h2>`, department (`position.department`) below it.
- Application id and submitted date: "A01 · Submitted 20/11/2026 09:15" (`id`, `submittedAt`).
- `StatusBadge kind="application"`: Pending review / Shortlisted / Rejected.
- Interview line (not for rejected): "Interview time is shown once the schedule is confirmed." while `interview` is `null`; otherwise "16/12/2026 09:00–09:20 · Room A · Trần Quốc Bảo" (`interview.start`, `interview.end`, `interview.room.name`, `interview.interviewer.name`).
- Result line (not for rejected): "Result not published yet." while `result` is `null`; otherwise `StatusBadge kind="result"` Passed / Not passed.
- Link "View details".

A rejected application shows only its status: no interview or result line (`docs/team/decisions.md` §5).

### Detail content

- Breadcrumb "My applications / A01"; `<h1>` "Content — A01".
- Panel "Your application": position, department, submitted date, status badge, button "View my CV".
- Progress list (`<ol>`): Submitted → CV screening → Interview → Result. Each step says "Done", "Current" or "Waiting" in text, not only colour. A rejected application stops at "CV screening — Rejected".
- Panel "Interview" and panel "Result", same rules as the card.

## Components used

`AppShell` (applicant nav), `PageHeader` (h1, campaign pill, timeline line), `Panel`, `StatusBadge` (application and result kinds), `DataState` (list and detail). No `StatCard`, `Field` or `ConfirmButton`: C6 has no forms.

## Data and requests

| Endpoint | When | Fields shown |
|---|---|---|
| `GET /api/me/applications` | once when the list opens, and on Retry | `items[].id`, `position.title`, `position.department`, `status`, `submittedAt`, `interview`, `result` |
| `GET /api/me/applications/:id` | once when the detail opens, and on Retry | same fields for one `application` |
| `GET /api/applications/:id/cv` | only when "View my CV" is pressed | the PDF, opened in a new tab from an object URL |

There is no `note` in an `ApplicantView`, and the screens never ask for it. Dates are formatted with the shared `formatDate` / `formatTime` helpers.

## States

| State | Where | On-screen text |
|---|---|---|
| Loading | list / detail panel, `role="status"` | "Loading your applications…" / "Loading application A01…" |
| Error (500, network) | `alert-danger` + **Retry** | server `message`, or "Could not reach the server." |
| Empty | list | "You haven't applied yet." + link "See open positions" |
| 401 | any | goes to `/login?next=/my/applications…`, back after sign-in |
| 403 | any (wrong role) | "You don't have access to this page." |
| 404 | detail (e.g. A12 as studentA) | "This application was not found." + link "Back to my applications" |
| CV error | detail, under the button | "Could not open the CV." + **Retry** |
| 400 / 409 | not used: C6 only reads | — |

In `MOCK_MODE=empty` the list shows the empty message, never the seeded cards.

## Accessibility

- One `<h1>` per screen; each card title is an `<h2>`, panel titles `<h2>`.
- The card list is a `<ul>`; "View details" is a real `<a href>` with the position in its name ("View details for Content, A01").
- "View my CV" is a `<button>` (it fetches), and says "(opens in a new tab)".
- Status always has text; focus outline per `docs/design/ui.md`; tap targets at least 44 px.

## Dependencies on other members

- **Hải — `GET /api/campaigns/current`** (`02-campaigns.md`): campaign pill and the timeline line in `PageHeader`. Not called until that contract is committed; until then the header shows the h1 only.
- **Hải — C1 route** for the "See open positions" link.
- **Huy — `interview` and `result` values** (`05-schedule.md`, `06-assessments-results.md`): the shapes are fixed in our contract; Huy's endpoints fill them in. The C11 notification is Huy's.

## Done checklist

- [ ] `normal`: studentA sees A01 and A02 only; studentB sees A12 only.
- [ ] `slow`: loading text visible on the list and the detail.
- [ ] `error`: error and Retry on both; Retry works after restarting in `normal`, without a page reload.
- [ ] `empty`: "You haven't applied yet."
- [ ] `/my/applications` and `/my/applications/A01` open directly and after reload; `/my/applications/A12` as studentA shows the 404 message.
- [ ] 360, 768, 1280 px: `scrollWidth > clientWidth` prints `false`.
- [ ] `git diff -- docs/api mock` is empty.

## Changes

- 27/11/2026 — first draft (Trung).
