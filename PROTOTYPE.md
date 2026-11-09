# ClubFlow — PA#2 responsive prototype

CSC13008 · 24KTPM1. Three static pages for the ClubFlow main flow: Create Recruitment Campaign → Application Review → Interview Scheduling.

## 1. Team

| Name | Student ID | Page |
|---|---|---|
| Nguyễn Cát Huy | 21127300 | `schedule.html`, `css/schedule.css` |
| Nguyễn Sơn Hải (team leader) | 24127163 | `index.html`, `css/index.css`, `css/base.css` |
| Châu Vũ Trung | 24127256 | `review.html`, `css/review.css` |

Git author names in the history: Nguyễn Sơn Hải = "Nguyễn Sơn Hải", Châu Vũ Trung = "CVTrung", Nguyễn Cát Huy = "goby-fish".

## 2. How to open it

Open `index.html` in a browser (double-click the file). No server and no network connection are needed: Bootstrap's CSS file is committed in `css/bootstrap.min.css` and is not loaded from a CDN. No page loads a script, so everything works with JavaScript turned off.

## 3. Screens

| File | ClubFlow screen | What the user does there | Links and where they open |
|---|---|---|---|
| `index.html` | Screen 1, Create Recruitment Campaign | Fills in the campaign details and dates and edits the three positions, then publishes. | Publish Campaign (form submit, top and bottom) → `review.html`. Menu: Recruitment Campaigns → `index.html`, Application Review → `review.html`, Interview Scheduling → `schedule.html`. ClubFlow logo → `index.html`. |
| `review.html` | Screen 2, Application Review | Reads the statistics and the application list, opens an applicant's profile (APP-001) next to the list, and moves on to scheduling. | Continue to Interview Scheduling → `schedule.html`. ← Back to Campaign → `index.html`. Menu: Recruitment Campaigns → `index.html`, Applications → `review.html`, Interview Schedule → `schedule.html`. Review (APP-001) → `#application-details`, Back to list → `#application-list` (same page). View CV → `assets/cv/Nguyen-Minh-Anh-CV.pdf`. |
| `schedule.html` | Screen 3, Interview Scheduling | Checks the proposed schedule, the conflict and the unassigned applications. | Menu: Recruitment Campaigns → `index.html`, Applications → `review.html`, Interview Schedule → `schedule.html`. ClubFlow logo, Dashboard and the breadcrumb → `index.html`. Regenerate Schedule and Save Changes submit to `schedule.html` (the page reloads, no data changes). |

## 4. Changed since the brief

**All three pages (the "Fix these" list)**
- One timeline: applications open on 15 Sep 2026 and close on 30 Oct 2026, interviews are on 7 Nov 2026. The brief showed three conflicting dates (Fix 1).
- No "verified" wording anywhere (Fix 7).
- The template footer ("© 2025 ClubFlow", Privacy Policy, Terms of Service, Support Center) is removed (Fix 8).

**`index.html` (Screen 1)**
- The submission instructions say "student information" instead of "verified student credentials" and state the limits from the brief (CV as PDF, 5 MB; statement up to 300 words).
- The menu uses the screen names (Recruitment Campaigns, Application Review, Interview Scheduling) so each item opens one of the three pages. Dashboard is shown as a button that does nothing yet.
- The second position's title is long ("Event Operations Coordinator for Campus Venue Booking and On-site Stage Logistics") to test long titles. Each position card has Role Title, Department / Team, Vacancies Quota, Role Description and Requirements & Skills.
- "Back to Campaigns" and the Help & Support / user card at the bottom of the menu are left out because there is no campaign list screen.
- Publish Campaign is the submit button of a form with `action="review.html"`; the required fields use the browser's own validation, so no script is needed.
- Avatar photos are replaced by initials, and the icons and logo are inline SVG drawn for the prototype (no icon library).
- The menu is on the left from 768 px and becomes a row of links above the page at 360 px.

**`review.html` (Screen 2)**
- The page title is "Application Review"; the brief's top bar still said "Create Recruitment Campaign · DRAFT MODE" (Fix 2).
- The drawer that covered the list is replaced by a profile panel: beside the list from 1200 px, below the list on smaller screens, with no overlay and no JavaScript (Fix 3).
- The statistics are 12 applications from 11 unique students, 2 pending, 8 shortlisted and 2 rejected (the brief showed 24 submissions from 21 students). All 12 applications are listed, and the 8 shortlisted ones are exactly the 8 candidates in scheduling.
- "Verified Student", "100% verified" and "Verified Attachments" are removed; the attachment block is "CV attachment" with a link to a local PDF (Fix 7).
- Sorting, a CV screening filter, list export and pagination controls are added from the brief's scope; the application table turns into stacked rows at 360 px because a four-column table did not fit the phone.
- The dates shown are the shared timeline (applications Sep 15–Oct 30, interviews Nov 7).

**`schedule.html` (Screen 3)**
- The counts add up: 8 rows are 4 Proposed, 2 Conflict and 2 Unassigned (the brief showed 6 + 1 + 2 = 9 over 8 rows), and the summary cards show Shortlisted 8, Scheduled 6, Unassigned 2 and Scheduling Conflicts 1 (Fix 4).
- The conflict is a real overlap: interviewer ThS. Phan Thanh Hà has Lê Thu Hà (Room A) and Trần Gia Huy (Room B) at the same 09:20–09:40 slot, and both rows are marked Conflict (Fix 5).
- There are three interviewers (TS. Lê Hoàng Nam, ThS. Phan Thanh Hà, Đặng Quốc Tuấn) and none of them is also an applicant (Fix 6).
- Every row is on 07/11/2026 (Fix 1), and the 8 candidates are the 8 shortlisted applications of Screen 2 with the same names and student numbers. Unassigned rows state the reason.
- A long Vietnamese name ("Trần Nguyễn Hoàng Bảo Ngọc") is included and wraps; the table scrolls inside its own wrapper at 360 px.

## 5. Not wired yet

- **`index.html`:** Dashboard, the notification bell, help, + Add Position, Save as Draft and Preview Campaign (buttons with no action yet).
- **`review.html`:** search, the position, CV status and sort filters, Export application list, Previous and Next, the Review buttons of the rows other than APP-001, Save note, Reject and Shortlist Candidate (all disabled).
- **`schedule.html`:** Export Timetable, Approve & Confirm Schedule, Resolve Conflict, Edit, Resolve and + Assign Slot (buttons with no action yet). Regenerate Schedule and Save Changes reload the page without changing the data. The Dashboard link opens `index.html` as a placeholder.

## 6. CSS

- **Framework:** Bootstrap 5.3.3, CSS file only (`css/bootstrap.min.css`), no Bootstrap JavaScript and no other library.
- **Own CSS:** `css/base.css` (shared: 44 px minimum height for buttons and fields, long names wrap, images stay inside their container), `css/index.css`, `css/review.css` and `css/schedule.css` (one per page).
- **Spacing scale:** Bootstrap's spacing scale (0.25, 0.5, 1, 1.5 and 3 rem) through the `p-*`, `m-*` and `gap-*` classes, and the same five values for every `padding`, `margin` and `gap` in `css/base.css`, `css/index.css`, `css/review.css` and `css/schedule.css`.
- **Text and colour:** body text and table text are 16 px or larger, avatars and icon boxes are sized in rem, and our CSS has no `!important`. Colours set in our CSS were checked by calculation against 4.5:1 (for example white on `#b45309` is 5.0:1, helper grey `#475569` is 7.2:1, the accent `#2634c4` is 8.9:1).
- **Breakpoints:** Bootstrap's `md` (768 px) and `xl` (1200 px, which applies at 1280 px); the base layout is for 360 px.