# Automation backlog — WorkoutTracker

Ordered work queue for the `WorkoutTracker self-heal` automation. The loop takes
**one** unchecked `auto` item per run, top to bottom, and only when the gate is green.

## Rules

- `[auto]` — the loop may implement it unattended.
- `[manual]` — the loop must never implement it; it reports status only.
- An item that turns out to touch the auth contract, the DB schema, or the design
  system is **not** auto-fixable: move it to `ESCALATIONS.md` and take the next one.
- File count is a smell, not a wall: a mechanical change repeated across pages is
  fine (A2 is pre-approved at 1 new file + 11 one-line page edits + 3 call sites),
  but anything with real logic in more than 4 files gets escalated.
- Mark finished work `[x]` with the run id, e.g. `- [x] **A1** (run 3)`.
- `data-pending="<item>"` marks an inert control that a backlog item tracks; the
  site audit allows it and flags any dead control without one.

## Auto queue

- [x] **A1** (run 1) [auto] `src/index.html` — remove the hardcoded demo credentials (`value="hezronascension@gmail.com"` on `#siEmail`, `value="ascension2026"` on `#siPw`). They match no account in `hezron_ascension`, so the form teaches wrong credentials. Keep both placeholders.
- [x] **A2** (run 2) [auto] Single source for the API base URL. `http://127.0.0.1:8000` is literal in `auth.js` (2×), `admin.html` (guard script) and `app.js` (`API_BASE`). Add `src/assets/js/config.js` (`window.HEZRON_API = 'http://127.0.0.1:8000'`), load it in `<head>` of all 11 pages before any other script (the admin guard runs before `app.js`), and point every call site at it.
- [x] **A3** (run 3) [auto] `hezron-api/routes/api.php` — throttle the credential endpoints: `throttle:6,1` on `/login`, `throttle:10,1` on `/register`. Add a feature test asserting the 7th login attempt within a minute returns 429.
- [x] **A4** (run 4) [auto] `scripts/audit-site.js` currently prints a line and exits 0, so the CI "audit" step is theatre. Make it a real gate: every route in `vite.config.js` exists in `src/` and `dist/`, no `http://127.0.0.1:8000` literal in `dist/`, no `<img>` without `alt`, no `href="#"` without `data-stub`. Non-zero exit on failure.
- [x] **A5** (run 5) [auto] `tests/e2e/session.spec.js` — regression coverage for the stale-token fix: (a) a bogus token on `admin.html` clears `hezron.api.token` and `auth.signedIn`, lands on the sign-in page with the notice; (b) no token redirects to `index.html`; (c) a valid admin session stays on `admin.html`.
- [x] **A6** (run 6) [auto] Root `README.md` — how the two projects fit together (Vite 5173, Laravel 8000, `.vscode/tasks.json`), the gate commands, the admin bootstrap command, and the project layout.
- [x] **A7** (run 7) [auto] Audit `src/assets/js/data-integrity.js` (1.7 KB, loaded on the auth pages): if nothing reads what it defines, delete it and its `<script>` tags; if it is used, add a comment naming the consumer. Report which way it went.
- [x] **A8** (run 8) [auto] `src/assets/js/app.js` `DEFAULTS.auth` — a fresh browser must not claim to be signed in as "Alex Vance". Set `{ name: '', email: '', signedIn: false, remember: true }`. **Visible first-run change** — call it out in the run log.

## Wave 2 — product hooks

- [x] **A9** (run 9) [auto] Land both roles on `home.html` after login; add one shared `isSignedIn()` predicate and hide the static Sign in button on `equipment.html` when authenticated; add login-redirect and button-visibility e2e coverage.
- [x] **A10** (run 10) [auto] Fix the anatomy label occlusion: move both `.bm-title` nodes to be the last children of the SVGs in `home.html` and `muscles.html`, add `pointer-events:none`, regenerate their snapshots, and pin the order with a structural test.
- [x] **A11** (run 11) [auto] Add a 13-exercise demo catalogue — one featured exercise per muscle id, with steps and one openGym clip each (~24 KB) plus a `NOTICE.md` crediting openGym / Gym visual; validate the schema in a unit test.
- [x] **A12** (run 12) [auto] Build the demo viewer: new `exercises.html`, `demos.js`, `demos.css` and a Vite route, with muscle/equipment filters and an accessible video + steps modal; link it from the hub.
- [x] **A13** (run 13) [auto] Wire "Watch demo" buttons into `muscles.html`, `routine.html` and `tracker.html`, calling the shared `openDemo()` modal; refresh affected snapshots.
- [x] **A14** (run 14) [auto] Make the live tracker explicit: `phase` + per-set `status`, and four separate actions — Start set → Complete set → Start rest → Next; persist across reload, keep undo/PR/CSV, test the transitions.
- [x] **A15** (run 15) [auto] Add a `days` activity log keyed by `YYYY-MM-DD` with login/session/sets/workout flags; pure helpers in `data-integrity.js`; hooks on login, workout start and completion; attribute sessions from `startedAt` and append to `S.past`.
- [x] **A16** (run 16) [auto] Show login/workout/rest states in the history frequency calendar with a legend, monthly counts and a CSV day-status column; regenerate history snapshots.
- [x] **A17** (run 17) [auto] Replace the low-quality auth heroes in `index.html` and `create-account.html` with the supplied `src/assets/img/hero-auth.jpg`, keep truthful alt text and dimensions, remove the old JPGs, refresh snapshots.
- [x] **A18** (run 18) [auto] Centre the "Anterior · Front" / "Posterior · Back" titles over their body views in `home.html` and `muscles.html` (x 115 / 412) and pin the anchors with a structural test.
- [x] **A19** (run 19) [auto] Make demos visible like openGym: looping clips on every library card and a per-muscle demo button on all 13 body-selection cards, without changing muscle selection.

## Manual only

- [x] **M1** [manual, 2026-11-27] Real password reset. Laravel password broker + mailer config + `POST /api/forgot-password` / `POST /api/reset-password` + two pages. The `Forgot password?` links on `index.html` and `create-account.html` are now real.
- [x] **M2** [manual, 2026-11-28] Real admin CRUD for the exercise library (`New exercise`, `Edit / swap demo video`, archive/restore) and a working cache purge. Laravel DB is authoritative with a local cache; soft delete keeps saved sessions safe.
- [x] **M3** [manual, 2026-11-28] Sanctum token lifetime (`config/sanctum.php` → `expiration`, 30 days) and revoke-all-on-logout. Signing out now ends every session for the account.
- [x] **M4** [manual, 2026-11-28] Email verification enforcement (`MustVerifyEmail` + JSON `verified` middleware, signed SPA link, resend). Existing accounts grandfathered by data migration.
- [ ] **M5** [manual] Legal pages. The Terms and Privacy links on both signup panes are inert (`data-pending="M5"`); they need real copy before the checkbox can honestly say "I agree".
