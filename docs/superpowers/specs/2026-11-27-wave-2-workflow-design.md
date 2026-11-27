# Wave 2 workflow design — fix the product hooks

**Date:** 2026-11-27
**Status:** awaiting review
**Owner decision:** deliver as new `[auto]` backlog items, executed one per `NEXT` trigger.

## 1. Intent and evidence

The operator reported six concrete defects plus a request for product-hook ideas:

1. Both admin and regular users land on `equipment.html` after login.
2. The home anatomy diagram paints over the "Anterior · Front" and
   "Posterior · Back" labels.
3. `equipment.html` still shows a static "Sign in" button after login.
4. There is no exercise demonstration per muscle part; openGym was named as
   the visual reference.
5. The live tracker has no "started" state — "Complete set & start rest" is
   one action.
6. Workout history frequency does not show on which days the user logged in,
   so rest days cannot be read from it.

Decisions taken during brainstorming:

| Question | Decision |
| --- | --- |
| Artifact | New `[auto]` items A9–A16 in `docs/automation/BACKLOG.md`, run by `NEXT` |
| Login landing | Everyone → `home.html`; admin console remains reachable from hub/footer |
| Demo source | openGym clips, with attribution (operator accepts the licence risk for a capstone) |
| Demo scope | One featured exercise per muscle group (13 total) |
| Tracker flow | Start set → Complete set → Start rest → Next; nothing auto-advances |
| Frequency view | Login + workout + explicit rest day states |
| Auth imagery | Replace both low-quality auth hero photos with the operator's supplied image (`src/assets/img/hero-auth.jpg`, 600×400, extracted from the chat attachment) |

## 2. Scope

**In scope:** frontend-only changes in `C:\Users\ADMIN\Vs Code\WorkoutTracker`.
A new backlog group, its state transition, and the nine bounded items below.

**Out of scope:** the Laravel API, DB schema, auth contract, design-system
rewrite, and M1–M5 (already `[manual]`). No new runtime dependencies; no
changes to the `NEXT` trigger, `LOOP.md` four-step mechanics, gate commands or
commit convention.

**Constraint from LOOP.md:** each item may touch at most four files with real
logic; mechanical repetition across pages is allowed. Wide work is split
accordingly (A11/A12/A13 and A15/A16).

## 3. Deliverable mechanics

- Append a `## Wave 2 — product hooks` group to `BACKLOG.md` containing A9–A17,
  each marked `[auto]`, unchecked, with a one-line scope and file list.
- Change `STATE.md`: `Loop status: running`, `Next item: A9`, `In progress: —`,
  keep the last completed run (8) and gate counts until A9 lands.
- No new scheduler (none exists). The existing `AGENTS.md` `NEXT` rule is
  unchanged; each trigger performs exactly one item.
- Commit the backlog/state change as `chore: queue wave 2 workflow items`.

## 4. Items

### A9 — post-login landing and auth UI consistency

- `src/assets/js/auth.js`: replace `location.href = 'equipment.html'` on
  successful sign-in/sign-up with `home.html`, for every role. Do not branch on
  `role`; keep `role` in `S.auth` for the console guard.
- `src/assets/js/app.js`: add `isSignedIn()` returning
  `!!(S.auth?.signedIn && localStorage.getItem(TOKEN_KEY))`; export it on the
  shared namespace so pages can call it. Route `clearSession()` invalidation
  through this predicate where it reads.
- `src/equipment.html`: give the static `Sign in` anchor an id; hide it when
  `isSignedIn()` is true (small init hook in `builder.js` is permitted as part
  of this item).
- Tests: new e2e cases stubbing `POST /api/login` for admin and athlete and
  asserting `home.html`; two visibility assertions on `equipment.html`.
  Signed-out visual baseline stays unchanged.

### A10 — anatomy label occlusion

- Root cause: SVG paint order. In `home.html` (titles at L73–74, groups at
  L76–79) and `muscles.html` (L70–71 vs L73–76), the title `<text>` nodes
  precede the opaque head paths, who rise into the label band.
- Move both `<text class="bm-title">` nodes to be the last children of their
  `<svg>` in both files. Add `pointer-events: none` to `.bm-title` in
  `shared.css`. Do not change the viewBox or translate the labels.
- Regenerate the four home/muscles visual baselines (desktop + mobile).
- Structural anatomy tests still pass; add an assertion that each title node
  is the last child of its SVG so the regression cannot return.

### A11 — exercise demo catalogue and media

- New `src/assets/data/exercises.json`: exactly 13 featured exercises, one per
  muscle id in `app.js MUSCLES` — `chest`, `back`, `shoulders`, `traps`,
  `biceps`, `triceps`, `forearms`, `abs`, `obliques`, `quads`, `glutes`,
  `hamstrings`, `calves`. Each record:
  `{ id, name, muscle, equipment, steps: [4..7], clip }`.
- Select one openGym clip per record from `catalogue/media/clip/<id>.mp4` and
  copy into `src/assets/media/demos/`. Copy only the 13 selected clips
  (~24 KB each); never the full catalogue.
- Add `src/assets/media/demos/NOTICE.md` crediting openGym and Gym visual and
  stating the licence caveat. The operator has explicitly accepted reuse for
  this capstone; the caveat stays in the repo so it cannot be forgotten.
- Unit test: schema validation — 13 unique ids, one per muscle group, every
  clip path resolves, every exercise has 4–7 steps.

### A12 — demo viewer page

- New `src/exercises.html`, `src/assets/js/demos.js`,
  `src/assets/css/pages/demos.css`, plus a route entry in `vite.config.js`.
- Gallery grouped by muscle; filter by group and equipment; selecting a card
  opens an accessible `<video>` + numbered steps modal (Escape to close,
  focus returns to the trigger). `data-pending` is not needed — this is real
  UI, so the site audit's dead-control rule must pass honestly.
- Add a nav link in `app.js` chrome/hub.

### A13 — wire demos into the workout flow

- Mechanical one-line additions: "Watch demo" buttons on `muscles.html`,
  `routine.html` and `tracker.html`, each opening the shared demo modal for the
  exercise/muscle in context; keep IDs unique.
- No new logic files. Refresh affected visual baselines.

### A14 — explicit live tracker phases

- `app.js` `startLive()` gains `phase: 'ready'`; hydrate in
  `tracker.js initTracker()` with migration for old `S.live` (default phase
  `ready`, per-set `status` derived from `done`).
- Per-set status: `pending | started | done`, replacing reliance on the lone
  `done` boolean and `L.setIdx`.
- Split the combined action in `tracker.js` into four explicit transitions:
  - **Start set** — status `started`, stamp `startedAt`, start elapsed timer.
  - **Complete set** — status `done`, stamp `completedAt`, read inputs.
  - **Start rest** — enter `resting`, begin the existing countdown.
  - **Next set** — advance exercise/set, exit rest.
- Persist `phase` and rest state on every render; stop forcing `resting=false`
  on reload in `initTracker()`. Pause/cancel/finish write the phase.
- Keep undo, PR detection and CSV export working with the new fields.
- Tests: unit coverage for phase transitions (pure helper in
  `data-integrity.js`); e2e workout-flow extension through the four actions.

### A15 — day activity log

- `app.js DEFAULTS` gains `days: {}` keyed by `YYYY-MM-DD` →
  `{ login, sessionStart, setsCompleted, workout }`. Because `load()` is a
  shallow merge, the default must be present for old profiles.
- Pure helpers (`dayKey`, activity upsert, daystats) in `data-integrity.js`;
  unit tests cover them.
- Write hooks: successful login in `auth.js` sets `login: true`; workout start
  in `app.js startLive()` sets `sessionStart: true` and stamps
  `S.live.startedAt`; each completed set in `tracker.js` increments
  `setsCompleted`; finishing sets `workout: true`. Four logic files including
  `data-integrity.js` — at the limit, no more.
- `sessionFromLive()` takes `iso` from `startedAt` rather than finish time;
  `finish()` appends to `S.past` instead of overwriting `S.history`.
- Logout/clear-profile do not erase the day log (it is activity history, not a
  credential).

### A16 — frequency calendar states

- `records.js` `sessionDates()` merges day-log keys with `history.iso` and
  `past[].iso`; calendar cells gain `.is-login`, `.is-workout`, `.is-rest`
  variants in `records.css` with an explicit legend and monthly counts.
- A day is `workout` if `days[d].workout` or a session ISO exists; `login` if
  `days[d].login` but no workout; otherwise `rest`. Today stays outlined.
- CSV export gains a day-status column. Regenerate history snapshots.

### A17 — auth page imagery refresh

- `src/index.html:26` uses `assets/img/hero-signin.jpg` and
  `src/create-account.html:24` uses `assets/img/hero-signup.jpg`. Both are the
  old, low-quality photos the operator asked to replace.
- Replace both with the operator-supplied high-quality image. If a single
  image is supplied, use it for both panes; keep the existing `alt` text
  truthful to the new picture and preserve `width`/`height` to avoid layout
  shift. Remove the two old JPGs only after the new asset is in `src/assets/img/`.
- The supplied image is now present at `src/assets/img/hero-auth.jpg`
  (600×400 JPEG, athlete with a towel and phone beside a bike). It was
  extracted from the operator's chat attachment and is ready to use.
- Refresh the four index/create-account visual baselines. The site audit must
  still pass (`<img>` needs `alt`, asset must resolve in `src/` and `dist/`).

## 5. Verification

Every item follows LOOP.md STEP 1/STEP 4: full gate before and after —
`npm run check` (unit + build), `npx playwright test` (desktop + mobile),
backend `artisan test`, `npm run audit:site`. A red gate reverts the item and
escalates it; a test is never weakened to pass. Snapshots are regenerated only
for deliberate visual changes (A10, A13, A16).

Expected counts grow: ~+1 unit test per data item, +4–6 e2e cases for
login/demo/tracker, and 13 new media files.

## 6. Hook ideas (optional, not queued)

The operator asked for suggestions because the workout flow is the site's
hook. Candidates, each a future bounded item if approved:

1. **Rest-day coach card** on `home.html` — names the next suggested muscle
   group from the frequency log and explains why.
2. **Streak motivation strip** — consecutive workout weeks and a personal
   best, driven by the day log.
3. **Demo inline during a live set** — "watch form" opens the same modal
   without leaving the tracker.
4. **Shareable session recap** on `summary.html` — a copyable text/PNG card.
5. **Equipment-aware demo filtering** carried from the selected equipment
   profile into the gallery.

## 7. Risks

| Risk | Mitigation |
| --- | --- |
| openGym media licence does not permit reuse | Attribution file; operator has accepted the risk for a capstone. If published commercially, swap clips for owned assets. |
| New `days` state breaks old profiles | Default present in `DEFAULTS`; shallow merge keeps existing keys. |
| Visual snapshots drift across four pages | Regenerate only in the items named; gate fails loudly otherwise. |
| Tracker phase migration on live sessions | Derive phase from existing `done`/`resting` fields; no data loss. |
| Item exceeds four logic files | A11/A12/A13 and A15/A16 are split; escalate rather than merge. |
| Auth image mismatch | New `hero-auth.jpg` is 600×400 landscape; keep both auth panes' existing aspect-ratio containers and verify no crop hides the subject. |
