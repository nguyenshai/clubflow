# C7 — Application review (executive)

Owner: Châu Vũ Trung. Contract: [`docs/api/04-applications.md`](../../api/04-applications.md). Look and behaviour: [`docs/design/ui.md`](../ui.md). URL state: `client/src/features/applications/reviewQuery.js`.

## Purpose

Rubric step C7: "Application review: statistics, search, filter, sort, pagination and CSV export on the list; a drawer with the CV and the statement **beside** the list; an internal note; *Shortlist Candidate* or *Reject* changes only that application; closing the drawer keeps the filters. *Continue to Interview Scheduling* once one application is shortlisted."

## Routes

| Path | Role | Steps | Endpoints |
|---|---|---|---|
| `/review` | executive | C7 | `GET /api/applications`, `GET /api/applications/export` |
| `/review?open=A01` | executive | C7 | `GET /api/applications`, `GET /api/applications/:id`, `GET /api/applications/:id/cv`, `PUT /api/applications/:id/note`, `POST /api/applications/:id/decision` |

Page title: "Application review · ClubFlow".

All list state lives in the URL: `/review?q=&position=&status=&sort=&order=&page=&pageSize=&open=A01`. Only values that differ from the defaults (`sort=submittedAt`, `order=desc`, `page=1`, `pageSize=10`) are written. Invalid values fall back to the defaults (`readReviewQuery`). `open` never goes to the API (`toApiQuery`).

## Flow

```
exec ─► sidebar "Applications" ─► /review
          GET /api/applications?…           list + stats (again whenever the query changes)
          [Export CSV] ─► GET /api/applications/export?…   (same filters, all pages) ─► applications.csv
          row [Review] ─► ?open=A01 ─► drawer
                            GET /api/applications/A01
                            GET /api/applications/A01/cv      (blob, shown in the drawer)
                            [Save note]           PUT  /api/applications/A01/note
                            [Shortlist Candidate] POST /api/applications/A01/decision {"status":"shortlisted"}
                            [Reject] → confirm →  POST /api/applications/A01/decision {"status":"rejected"}
                            → drawer shows the answer; list + stats reload once
          [Close] / Esc ─► removes ?open only (filters stay)
          [Continue to Interview Scheduling] ─► Huy's route (enabled when stats.shortlisted ≥ 1)
```

1. The executive opens `/review`; the list and stats load in one request.
2. Typing in search updates `q` in the URL 300 ms after the last key; a new query cancels the running request.
3. Position, status, sort and rows-per-page selects update the URL at once and reset `page` to 1.
4. "Review" on a row sets `open`; the drawer loads that application and its CV.
5. A note save or a decision updates the drawer from the API's answer, then the list reloads once so the row and the stats match.
6. Close, Esc, or "Back to list" remove `open`; search, filters, sort and page stay. The browser Back button also works because every change is a URL change.

## Screen layout

| Width | Layout |
|---|---|
| 1280 px | sidebar left; list about 60 % and drawer about 40 % side by side. The drawer is a column of the page (`<aside>`), sticky at the top, scrolling on its own. No overlay. |
| 768 px | sidebar above. With `open`, the drawer replaces the table below the stats and toolbar, with "← Back to list" at its top. |
| 360 px | as 768; stat cards two per row; toolbar fields stacked; table rows become stacked cards. |

### List panel

- `PageHeader`: `<h1>` "Application review", campaign pill, timeline line.
- Five `StatCard`s from `stats`: Applications (`applications`), Applicants (`applicants`), Pending review (`submitted`), Shortlisted (`shortlisted`), Rejected (`rejected`).
- Toolbar: search "Search by name, student ID or application ID" (max 100 characters); Position select; Status select (All, Pending review, Shortlisted, Rejected); Sort select (Newest first, Oldest first, Name A–Z, Position, Status → `sort` + `order`); button "Export CSV".
- "Showing 1–10 of 12 applications", from `page`, `pageSize` and `total`.
- Table: Applicant (`applicant.name`, `applicant.studentId`, `id`) · Position (`position.title`) · Submitted (`submittedAt`) · Status (`StatusBadge`) · button "Review". The open row is highlighted and has `aria-current="true"`.
- Pagination: Previous · "Page 1 of 2" · Next; "Rows per page" 10 / 20 / 50.
- Button "Continue to Interview Scheduling" (primary of the page), disabled with the hint "Shortlist at least one application first." while `stats.shortlisted` is 0.

### Drawer (`<aside aria-labelledby>` "Application A01")

1. Header: `applicant.name`, "A01 · 24120001", `StatusBadge`, button "Close".
2. Contact: `applicant.email`, `applicant.phone`, `applicant.faculty`, "Year " + `applicant.studyYear`.
3. Position: `position.title`, `position.department`.
4. Availability: `availability` slot ids, shown as times once Hải's slots endpoint is available (see Dependencies).
5. Statement: `statement`, full text.
6. CV: `cv.fileName` and `cv.size`; the PDF in an `<iframe title="CV of Student A">`; link "Open in new tab".
7. Internal note: `Field` "Internal note (only executives see this)", textarea with "n / 1000"; button "Save note", disabled while unchanged or saving; "Note saved." after success.
8. Decision bar: "Reject" (`ConfirmButton`, outline danger: "Reject A01? You can change this until the schedule is confirmed." → "Yes, reject" / "Cancel") and "Shortlist Candidate" (primary). Both disabled while a request is out; the button for the current status is disabled.

## Components used

`AppShell`, `PageHeader`, `Panel`, `StatCard`, `StatusBadge`, `DataState` (list, drawer, and CV area separately), `Field` / `FieldError` (search and note), `ConfirmButton` (Reject).

## Data and requests

| Endpoint | When | Fields used |
|---|---|---|
| `GET /api/applications` | open, and each query change (debounced search) | `items`, `page`, `pageSize`, `total`, `stats` |
| `GET /api/applications/export` | "Export CSV" pressed | file saved as `applications.csv`; same `q`, `position`, `status`, `sort`, `order` |
| `GET /api/applications/:id` | `open` set or changed | the `ExecView` fields above |
| `GET /api/applications/:id/cv` | after the drawer loads | the PDF blob |
| `PUT /api/applications/:id/note` | "Save note" | body `{"note"}`; answer replaces the drawer data |
| `POST /api/applications/:id/decision` | Shortlist / confirmed Reject | body `{"status"}`; answer replaces the drawer data, then the list reloads |

One request per thing loaded; no polling. Counts are never computed in the component.

## States

| State | Where | On-screen text |
|---|---|---|
| Loading | list / drawer / CV, `role="status"` | "Loading applications…" / "Loading application A01…" / "Loading CV…" |
| Error (500, network) | each area, `alert-danger` + **Retry** | server `message`, or "Could not reach the server." |
| Empty, no applications | list | "No applications yet. They appear here once students apply." |
| Empty, filters match none | list | "No applications match these filters." + button "Clear filters" |
| 400 | note field via `FieldError`; list query | `fields.note` text, e.g. "The note must be at most 1000 characters." |
| 401 | any | goes to `/login?next=/review?...`, back after sign-in |
| 403 | any (wrong role) | "You don't have access to this page." |
| 404 | drawer (`?open=A99`) | "This application was not found." + button "Close" |
| 409 `SCHEDULE_CONFIRMED` | drawer, above the note | server `message` + "Schedule confirmed — read-only"; note and decision buttons stay disabled; the typed note is kept |

In `MOCK_MODE=empty` the five stats read 0 and "Showing 0 of 0" is replaced by the empty message.

## Accessibility

- One `<h1>`; "Applications" and the drawer title are `<h2>`, drawer sections `<h3>`.
- Every control has a visible `<label>`; the search label is not only a placeholder.
- Opening the drawer moves focus to its heading; closing it returns focus to that row's "Review" button. Esc closes the drawer and the Reject confirmation.
- "Review" buttons are named per row ("Review A01, Student A").
- Table header cells keep `scope="col"`; stacked rows below 768 px keep the header text for screen readers.

## Dependencies on other members

- **Hải — `GET /api/campaigns/current`** (`02-campaigns.md`): campaign pill, timeline line, and the Position filter options. Until it is committed, the header shows the h1 only and the Position filter is left out (no positions typed into the component).
- **Hải — `GET /api/interview-setup/slots`**: slot times for Availability. Until then the drawer lists the slot ids.
- **Huy — `GET /api/schedule` → `status`** (`05-schedule.md`): show "Schedule confirmed — read-only" before any click. Until then the screen relies on the 409 answer.
- **Huy — schedule route** for "Continue to Interview Scheduling" (expected `/schedule`).

## Done checklist

- [ ] `normal`: shortlisting A01 leaves A02 "Pending review"; stats and row update without a reload.
- [ ] Filters, sort and page survive Close, Back and reload.
- [ ] Typing "nguyen" sends one request after the pause (mock log), not one per key.
- [ ] `slow`: loading text in the list, drawer and CV. `error`: error + Retry in each, Retry works after restarting in `normal`. `empty`: stats 0 and the empty message.
- [ ] `/review` and `/review?open=A01` open directly and after reload; `/review?open=A99` shows the 404 message.
- [ ] 360, 768, 1280 px: no horizontal scroll; list and drawer both readable.
- [ ] `git diff -- docs/api mock` is empty.

## Changes

- 27/11/2026 — first draft (Trung).
