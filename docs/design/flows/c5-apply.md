# C5 — Apply for a position (applicant)

Owner: Châu Vũ Trung. Contract: [`docs/api/04-applications.md`](../../api/04-applications.md) (`POST /api/applications`), with Hải's [`02-campaigns.md`](../../api/02-campaigns.md) and [`03-interview-setup.md`](../../api/03-interview-setup.md). Look and behaviour: [`docs/design/ui.md`](../ui.md). Design: Figma file "clubflow", page "C5 Apply" (1280, 768, 360 and a board of states).

## Purpose

Rubric step C5: the applicant applies for one position: their details, a motivation statement of at most 300 words, the interview times they are free, and a CV (PDF, at most 5 MB). One application per position. A student who applies for two positions has two applications.

## Routes

Row ready for the Routes table of `FRONTEND.md`:

| Path | Role | Steps | Endpoints |
|---|---|---|---|
| `/apply/p-events` | applicant | C5 | `GET /api/campaigns/current`, `GET /api/interview-setup/slots`, `GET /api/me/applications`, `POST /api/applications` |

Hải's C1 page links each position's "Apply" button to `/apply/{positionId}`. Page title: "Apply: Event Operations · ClubFlow".

## Flow

```
C1 open positions ──[Apply]──► /apply/p-events
   load in parallel: GET /api/campaigns/current · GET /api/interview-setup/slots · GET /api/me/applications
   ├─ loading / error ............................ DataState (Retry reloads all three)
   ├─ position not in the campaign ............... "This position is not open for applications."
   ├─ campaign not open .......................... "Applications for this campaign are closed."
   ├─ already applied for this position .......... "You already applied for this position." → /my/applications/A01
   └─ form ──[Submit application]──► client checks ──► POST /api/applications (multipart)
         ├─ 201 ................................... /my/applications/A13 + notice "Application submitted. You can follow it here."
         ├─ 409 DUPLICATE_APPLICATION ............. /my/applications/{details.applicationId} + notice "You already applied for this position."
         ├─ 409 CAMPAIGN_CLOSED ................... warning above the form, everything kept
         ├─ 400 ................................... messages under the fields + summary
         ├─ 404 ................................... "This position is not open for applications."
         └─ 500 / network ......................... error above the button, everything kept; Submit again to retry
```

## Screen layout

| Width | Layout |
|---|---|
| 360 px | Nav as a row above the page. "About this position" panel, then the form, one column. Slots one per row. Submit and Cancel full width, stacked. |
| 768 px | Same order. In "About you" the short fields go two per row. Slots two per row. |
| 1280 px | Sidebar on the left. Form on the left (`col-xl-8`), "About this position" on the right (`col-xl-4`). Slots three per row. |

### Page header

- Breadcrumb "Open positions / Apply".
- `<h1>` "Apply: {position.title}", with the campaign `StatusBadge` beside it. At 360 the badge wraps under the title.
- Meta line: "{department} · Applications close {closesAt}", e.g. "Logistics & Events · Applications close 14/12/2026 23:59".

### About this position

`Panel` "About this position" with three blocks: "What you will do" (`position.description`), "What we look for" (`position.requirements`), "How to apply" (`campaign.instructions`).

### Form

Each section is a `<fieldset>` in a panel, its `<legend>` styled as an `h2`.

| Section | Field | Label | Input | Hint |
|---|---|---|---|---|
| About you | `fullName` | Full name (required) | text, pre-filled with the signed-in user's name | |
| | `studentId` | Student ID (required) | text, `inputmode="numeric"` | 8 digits. |
| | `email` | E-mail (required) | email | |
| | `phone` | Phone (required) | tel | 10 digits, starting with 0. |
| | `faculty` | Faculty (required) | text | |
| | `studyYear` | Year of study (required) | select: "Choose…", 0, 1, 2, 3, 4, 5, 6 | |
| Motivation | `statement` | Motivation statement (required) | textarea; live counter "{n} / 300 words" (`aria-live="polite"`) | |
| Interview availability | `availability` | one checkbox per slot, labelled with its time "09:00–09:20" | checkboxes | "Interviews are on 16/12/2026. Choose every time you are free (at least one)." |
| CV | `cv` | CV (required) | file, `accept="application/pdf"`; after choosing, "{file name} · {size}" is shown | PDF, at most 5 MB. |

Actions: `btn-primary` "Submit application" (while sending: "Submitting…" with a spinner, disabled) and an outline link "Cancel" back to open positions.

## Components used

`AppShell` (applicant nav, "Open positions" active), `PageHeader`, `Panel`, `StatusBadge` (campaign), `Field` (each input, hint and error), `DataState` (loading and load errors). New in this screen (Figma components `SlotCheckbox` and `FileField`): a slot checkbox row and a file field. These are plain markup in `ApplyPage.jsx`, not shared components, because no other screen uses them yet.

## Data and requests

| Endpoint | When | Used for |
|---|---|---|
| `GET /api/campaigns/current` | on open, and on Retry | campaign `status`, `closesAt`, `instructions`; the position (`title`, `description`, `requirements`) and its department name |
| `GET /api/interview-setup/slots` | on open, and on Retry | the slot checkboxes and the interview day |
| `GET /api/me/applications` | on open, and on Retry | the "already applied" check |
| `POST /api/applications` | on Submit, after the client checks pass | `multipart/form-data`; the fields in the contract, `availability` once per chosen slot |

The client checks use the contract's limits (`client/src/features/applications/validation.js`). The API checks again.

## States

| State | Where | On-screen text |
|---|---|---|
| Loading | in place of the page body, `role="status"` | "Loading the application form…" |
| Error on load (500, network) | `alert-danger` + **Retry** | "Could not load the application form." + server `message`, or "Could not reach the server." |
| Position not open | `alert-warning` + link "See open positions" | "This position is not open for applications." |
| Campaign closed (on open) | `alert-warning` + link "See my applications" | "Applications for this campaign are closed." |
| Already applied | panel + link "View application A01" | "You already applied for this position." |
| No slots | in the availability fieldset; Submit disabled | "Interview times are not set yet. Please check back later." |
| Errors after Submit | summary `alert-danger` at the top (gets focus) + message under each field | "Please fix the highlighted fields." + one link per error |
| Submitting | the Submit button | "Submitting…" |
| 409 closed after Submit | `alert-warning` above the form, `role="alert"` | server `message`; every value, slot and the file are kept |
| 500 / network after Submit | `alert-danger` above the buttons | server `message`, or "Could not reach the server." |
| 401 | any | goes to `/login?next=/apply/p-events`, back after sign-in |
| 403 | any (wrong role) | "You don't have access to this page." |
| Notice on C6 detail | `alert-success`, `role="status"`, shown once | "Application submitted. You can follow it here." / "You already applied for this position." |

In `MOCK_MODE=empty` the campaign has no departments, so the page shows "This position is not open for applications.".

## Accessibility

- One `<h1>`; each fieldset has a `<legend>`; every input has a visible `<label>`.
- Each error is in `<p id="{field}-error">`, linked from its input (or, for the slots, from the `<fieldset>`) with `aria-describedby`; the input gets `aria-invalid="true"`.
- The summary is focused after a failed submit; each item is a link to its field.
- The word counter is announced politely; the Submit button keeps its name while disabled.
- Tap targets at least 44 px; text at least 16 px; focus outline per `docs/design/ui.md`.

## Dependencies on other members

- **Hải — C1** links "Apply" to `/apply/{positionId}`; `OPEN_POSITIONS_PATH` in `links.js` points at his C1 route.
- **Hải — `FRONTEND.md`**: the Routes row above, sent as a snippet.
- **Hải — campaigns and slots** (`02-campaigns.md`, `03-interview-setup.md`): already committed and merged.

## Done checklist

- [ ] M1 studentA opens `/apply/p-events` directly and after reload: form, name pre-filled, 6 slots, position panel.
- [ ] M2 empty submit: summary focused, message under each field.
- [ ] M3 a 6 MB PDF or a PNG is refused before sending (no POST in the mock log).
- [ ] M4 301 words: counter "301 / 300 words", refused before sending.
- [ ] M5 valid submit: `/my/applications/A13` with the notice; reload drops the notice.
- [ ] M6 `/apply/p-content`: "You already applied…" with the link to A01.
- [ ] M7 `/apply/p-xyz`: "This position is not open…".
- [ ] M8 fill p-design, close the campaign, Submit: closed alert, all values, slots and file name kept.
- [ ] M9 double-click Submit: one POST.
- [ ] M10 `slow` / `error` / `empty`: loading text / Retry works / "not open".
- [ ] M11 signed out: login, then back to the form.
- [ ] M12 keyboard only: every control reachable, focus visible, summary links move to their field.
- [ ] 360, 768, 1280 px: `scrollWidth > clientWidth` prints `false`.
- [ ] `git diff -- docs/api mock/routes mock/data` shows only the year-of-study change.

## Changes

- 27/11/2026 — first draft (Trung).
