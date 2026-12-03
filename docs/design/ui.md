# ClubFlow PA#3 — UI guide

How every React screen looks and behaves, so the parts built by Hải, Trung and Huy read as one app.
`FRONTEND.md` (Hải) covers setup, routing and code structure; this file covers only what the user sees.
Draft by Trung, 27/11/2026. To change something here, message the group first, as with `docs/team/decisions.md`.

The PA#2 static prototype (`index.html`, `review.html`, `schedule.html`, `css/`, screenshots) lives on the `PA2` branch and is no longer in the PA#3 tree. `AGENTS.md` still holds the PA#2 rules ("no JavaScript", "no React"); for PA#3 screens, this file and `docs/team/decisions.md` §6 apply instead.

## 1. Palette

The PA#2 pages (branch `PA2`) used three palettes (`css/index.css`, `css/review.css`, `css/schedule.css`). PA#3 uses one: the `index.css` palette, set once as Bootstrap variables on `:root` in a single tokens file in Hải's client base (proposed: `client/src/styles/tokens.css`). Components use the variables or Bootstrap classes, never raw hex values.

| Token | Value | Use | Contrast |
|---|---|---|---|
| `--cf-ink` (`--bs-body-color`) | `#1b2140` | text | 15.7:1 on white, 14.5:1 on page |
| `--cf-page` (`--bs-body-bg`) | `#f4f6fb` | page background | — |
| `--cf-surface` | `#ffffff` | panels, sidebar, top bar | — |
| `--cf-muted` | `#56657b` | helper text, labels in stats | 5.9:1 on white, 5.5:1 on page |
| `--cf-accent` (`--bs-primary`, links) | `#2634c4` | primary button, links, active nav text, focus ring | white on it 8.9:1 |
| `--cf-accent-hover` | `#1c28a3` | primary hover/active | white on it 11.2:1 |
| `--cf-accent-tint` | `#dfe6fb` | active nav background, info pill | accent on it 7.1:1 |
| `--cf-border` | `#dde4ef` | panel and table borders (decorative) | — |
| `--cf-input-border` | `#7a869a` | input, select, textarea, checkbox borders | 3.7:1 on white (≥ 3:1 for controls) |

### Status pills

One `StatusBadge` component maps every status in `docs/team/decisions.md` §3 to a label and a tone. Never show a raw value such as `shortlisted` without the component.

| Tone | Text / background | Contrast | Statuses (label shown) |
|---|---|---|---|
| neutral | `#334155` / `#f1f5f9` | 9.5:1 | campaign `draft` (Draft), schedule `none` (Not started), schedule `draft` (Draft), slot `unassigned` (Unassigned) |
| pending | `#775700` / `#fff4d6` | 6.1:1 | application `submitted` (Pending review) |
| info | `#2634c4` / `#dfe6fb` | 7.1:1 | campaign `closed` (Applications closed), slot `proposed` (Proposed) |
| success | `#176344` / `#e8f5ef` | 6.5:1 | campaign `open` (Open), application `shortlisted` (Shortlisted), slot `confirmed` (Confirmed), schedule `confirmed` (Confirmed), result `pass` (Passed) |
| danger | `#9b2639` / `#fbecee` | 6.7:1 | application `rejected` (Rejected), slot `conflict` (Conflict), result `fail` (Not passed) |

Colour is never the only signal: the pill always carries its text label.

## 2. Type, spacing, shape

- Body text 16 px (`1rem`), line height 1.5. No text smaller than 16 px, including table cells, helper text and pills.
- Headings: `h1` 2rem/700, `h2` 1.375rem/600, `h3` 1.125rem/600. One `<h1>` per screen, no skipped levels.
- Spacing: Bootstrap's scale only (0.25, 0.5, 1, 1.5, 3 rem via `p-*`, `m-*`, `gap-*`). No other values in our CSS.
- Panels: white, 1 px `--cf-border`, radius `.75rem`, padding `1.5rem` (`1rem` below 768 px).
- Buttons and inputs at least 44 px tall; buttons radius `.5rem`, weight 600.
- Focus: `3px solid var(--cf-accent)` outline, offset 3 px, on `:focus-visible`. Never remove the outline.
- No `!important`, no fixed pixel widths on containers, no `overflow-x: hidden` on `html`, `body` or a wrapper.

## 3. App shell

Every screen after login sits in one shared `AppShell` layout (Hải's base). Screens render only their own content inside it.

- **Skip link** "Skip to content" as the first focusable element, pointing at `<main id="main">`.
- **Sidebar** (`<nav aria-label="Main">`): brand "ClubFlow", then the links for the signed-in role. Active link: accent text, accent-tint background, `aria-current="page"`. From 1200 px it is a column on the left; below that it is a wrapping row of links above the page (always visible, no toggler).
- **Top bar** (`<header>`): screen title on the left; "Name · Role" and a Log out button on the right.
- **Main** (`<main>`): page header, then the screen.

Navigation per role (routes come from `FRONTEND.md`; the owner of each screen is in brackets):

| Role | Links |
|---|---|
| executive | Campaigns (Hải) · Applications (Trung) · Interview setup (Hải) · Schedule (Huy) · Results (Huy) |
| applicant | Open positions (Hải/Trung) · My applications (Trung) |
| interviewer | My interviews (Huy) |

### Page header

`PageHeader` = breadcrumb (optional) → `<h1>` with a campaign `StatusBadge` beside it → one muted line with the timeline:
"Applications 16/11/2026 – 14/12/2026 23:59 · Interviews 16/12/2026, 09:00–11:00".

Each screen has one clearly most important action (one `btn-primary`); the others are `btn-outline-secondary`.

## 4. Shared components

Names are proposals for Hải's base; one file each. Use them instead of re-styling Bootstrap per screen.

| Component | What it does |
|---|---|
| `AppShell` | sidebar, top bar, skip link, `<main>` (section 3) |
| `PageHeader` | breadcrumb, h1, campaign pill, timeline line |
| `Panel` | white bordered box; optional `title` rendered as `<h2>` |
| `StatCard` | big accent number + muted label; a row of them wraps 2 → 3 → 5 per row (360 / 768 / 1200 px) |
| `StatusBadge` | `<StatusBadge kind="application" value="shortlisted" />` → pill with label and tone from section 1 |
| `DataState` | loading / error with Retry / empty, from a `useApi` result (section 5) |
| `FieldError` | message under an input, linked with `aria-describedby`, input gets `is-invalid` |
| `ConfirmButton` | button that asks "Are you sure?" inline before a lasting action (reject, confirm schedule, close applications) |

Forms: every input has a visible `<label>`; required fields say "(required)" in the label; errors appear under the field and in a summary at the top that receives focus after a failed submit.

## 5. Data states (required on every screen that loads data)

| State | Look | Text |
|---|---|---|
| Loading | Bootstrap spinner + text, inside the panel that is loading, with `role="status"` | "Loading applications…" (name what is loading) |
| Error (500, network) | `alert alert-danger` + Retry button | the server `message`, or "Could not reach the server." Retry calls the same request again. |
| Empty | muted sentence + the next step as a link or button | e.g. "No applications yet. They appear here once students apply." |
| 400 | each `fields` entry goes under its input via `FieldError`; nested paths such as `departments.0.positions.1.quota` map to that row's input | summary: "Please fix the highlighted fields." |
| 401 | go to the login screen; after login, return to the page | — |
| 403 | `alert alert-warning` in place of the content | "You don't have access to this page." |
| 404 | `alert alert-warning` + link back to the list | "This item was not found." |
| 409 | `alert alert-warning` above the form, keeping everything the user typed and chose | the server `message` (e.g. closed campaign, duplicate application, schedule confirmed) |

Never clear a form after an error. Buttons that send a request are disabled with a spinner while it runs, so a double click sends one request.

## 6. Responsive rules

Mobile first: base styles are for 360 px; wider layouts use Bootstrap's `md` (768 px) and `xl` (1200 px, applies at 1280 px).

- **Tables** turn into stacked rows below 768 px (each row a small card, header cells hidden visually but kept for screen readers), or scroll inside `table-responsive` when columns must stay aligned (the schedule grid).
- **List + detail** (review drawer, schedule details): detail beside the list from 1200 px. Under 1200 px the detail takes the list's place below the page header and stats, with a "← Back to list" button at its top; filters and page stay in the URL, so going back shows the same list. No overlay or modal.
- **Forms**: one column at 360 px; two columns from 768 px where fields are short.
- **Long text** (Vietnamese names such as "Trần Nguyễn Hoàng Bảo Ngọc", position titles) wraps; it never widens the page.

## 7. Showing data

- Every value on screen comes from the mock through `/api`; no names, counts or dates written into components.
- Dates and times come from the API in ISO with `+07:00` and are shown as `16/12/2026 09:00`, a time range as `09:00–09:20`, a date alone as `16/12/2026`. One shared `formatDate` / `formatTime` helper, no other format.
- People are shown by full name; ids (`A01`, `p-content`) are shown only where the user needs them (application id in the review list).
- Counts on screen are taken from the API answer, so `MOCK_MODE=empty` shows 0, never the seeded numbers.

## 8. Checklist before merging a screen

- [ ] Opens and works in all four mock modes: `normal`, `slow` (loading visible), `error` (error + Retry works), `empty` (empty message, counts 0).
- [ ] At 360, 768 and 1280 px: `document.documentElement.scrollWidth > document.documentElement.clientWidth` prints `false`.
- [ ] Keyboard only: every action reachable with Tab, focus always visible, Esc closes any drawer or confirm.
- [ ] One `<h1>`; every input has a label; every button has a name; status pills have text.
- [ ] Uses `AppShell`, `StatusBadge`, `DataState`, and the tokens; no raw hex colours or new font sizes in the screen's CSS.
- [ ] Calls only relative `/api` paths that are in a committed contract; `git diff -- docs/api mock` shows nothing you did not intend.

## Changes

- 27/11/2026 — first draft (Trung).
- 27/11/2026 — the PA#2 files moved to the `PA2` branch; references point there (Trung).
- 27/11/2026 — list + detail under 1200 px: the detail replaces the list (with "← Back to list") instead of sitting below it, as in `docs/design/flows/c7-application-review.md` and the Figma frames (Trung).
