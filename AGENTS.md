# ClubFlow — PA#2 responsive prototype

Static HTML and CSS prototype of three ClubFlow screens (CSC13008).
Main flow: `index.html` (Create Recruitment Campaign) -> `review.html` (Application Review) -> `schedule.html` (Interview Scheduling).
The screens and the "Fix these" list come from the ClubFlow final project brief; the original screens are in `docs/pa1/` and stay unchanged.

## Stack

- HTML + Bootstrap 5 (CSS file only) + our own small CSS files. One CSS framework, no second one, no icon library.
- Bootstrap's CSS is loaded with `<link rel="stylesheet">`. The built file is committed in `css/` so pages open from the folder without a build step.
- No JavaScript framework (React, Vue, ...). JavaScript is not needed: every page must show all its content with JavaScript turned off, so do not rely on Bootstrap's JavaScript.
- Content is written into the HTML: realistic ClubFlow placeholder data, no lorem ipsum, with at least one long item (a long Vietnamese name or position title) on each page where it fits.

## Layout and spacing

- Mobile first: base styles are for 360 px; add wider layouts with Bootstrap's `md` (768 px) and `xl` (1200 px, applies at 1280 px) breakpoints.
- Spacing scale: Bootstrap's own (`p-1` to `p-5`, `m-*`, `gap-*`). Avoid values outside it in our own CSS.
- The layout should change with width (one column at 360, more at 1280), not stretch the phone layout.
- Our own CSS is in `css/base.css` (shared) and `css/review.css`, `css/schedule.css` (per page).

## Always

- Landmarks `<header>`, `<nav>`, `<main>`, `<footer>`; one `<h1>` per page and no skipped heading level.
- Going to another page is an `<a href>`, or the submit button of a form with `action`. An action is a `<button>`.
- Every input has a visible `<label>`; every image has `alt`.
- Relative links to files: `index.html`, `review.html`, `schedule.html`.
- `<meta name="viewport" content="width=device-width, initial-scale=1">` on every page.
- Body text at least 16 px; text and buttons at least 4.5:1 contrast; buttons and stand-alone links at least 44 px tall at 360 px (Bootstrap's `.btn` is 38 px and `.nav-link` 40 px, so set `min-height: 44px` in `css/base.css`).
- Wide tables scroll inside their own wrapper (`table-responsive`) at 360 px; long names wrap instead of widening the page; images have `max-width: 100%`.
- Navbar: `navbar-expand` (always open), not `navbar-expand-lg` with a toggler.
- Each page has one clearly most important thing.
- Fix list from the brief, on all three pages: one timeline (applications open 15/09/2026, close 30/10/2026, interviews 07/11/2026); Screen 2 titled "Application Review"; details and list both readable at every width; Screen 3 counts add up (8 rows = 4 Proposed + 2 Conflict + 2 Unassigned), and the two Conflict rows really overlap; no person is both applicant and interviewer; no "verified" wording; no template footer text.

## Never

- Never use fixed pixel widths on containers.
- Never hide a layout problem with `overflow-x: hidden` on `html`, `body` or a wrapper.
- Never use `!important` in our own CSS.
- Never move between pages with `href="#"`, `/page.html` or `onclick`.
- Never add a framework or library besides Bootstrap's CSS.
- Never edit the files in `docs/pa1/`.

## Done means

Checked at 360, 768 and 1280 px with JavaScript turned off:
- `document.documentElement.scrollWidth > document.documentElement.clientWidth` prints `false`, and `document.documentElement.clientWidth` prints the width that was set.
- The W3C checker (validator.w3.org/nu, File upload) reports 0 errors on every page.
- DevTools Accessibility pane shows the landmarks, one heading outline and a name for every control.

When you change a file, say which of these checks to run.