# M2 exercise library CRUD — design spec

**Date:** 2026-11-28 (design approved 2026-11-27)
**Status:** awaiting review
**Item:** M2 `[manual]` — taken at the operator's request, outside the auto loop.

## 1. Intent

`admin.html` shows three prototype controls: **New exercise**, **Edit / swap
demo video** and **Purge temp cache**. They only toast. Ship real admin CRUD
over a Laravel-backed exercise library, with the DB authoritative and the
browser keeping a local cache so the workout flow still works offline.

Operator decisions:

| Question | Decision |
| --- | --- |
| Source of truth | Laravel DB authoritative, localStorage cache with bundled fallback |
| Seed | Seeder imports all 25 bundled exercises from their current definitions |
| Demo edit | Pick one of the 13 existing clips + edit the demo steps; no uploads |
| Purge | Clear the browser's exercise cache and `S.alts`, then call a backend purge endpoint |
| Delete | Soft delete (archive): keep the row, hide it from the catalogue and admin list, so saved sessions still resolve by id |

## 2. Scope

**In scope:** one migration, model/seeder, five admin endpoints, feature tests,
a frontend cache layer, admin modal + CRUD wiring, demo clip/steps override,
unit and e2e coverage.

**Out of scope:** M1/M3/M4/M5, file uploads, external video URLs, design-system
changes, new dependencies, changes to `MUSCLES`/`EQUIPMENT`, changes to login /
register / reset contracts.

## 3. Backend (`hezron-api`)

### 3.1 Migration and model

New `database/migrations/2026_11_27_HHMMSS_create_exercises_table.php`
following the project's anonymous-migration convention:

- `string id` primary key — the existing slug ids (`inclinedb`, `flatdb`, …).
- `string name`, `string short_name` nullable, `string primary_muscle`,
  `json secondary_muscles`, `json equip`, `string pattern`, `string tier`,
  `string clip_path` nullable, `json demo_steps` nullable,
  `string cue` nullable, `json targets`, `json mistakes`, nullable
  `timestamp archived_at`, `timestamps()`. Index `archived_at`.

No pivot tables: muscle and equipment arrays are JSON, validated against the
allow-lists already in `app.js` (13 muscle ids, 10 equipment ids). Array order
is preserved because `bestFor()` uses `EXERCISES.indexOf` as a tie-break.

New `app/Models/Exercise.php`: `#[Fillable([...])]`, `casts()` for the four
JSON fields to `array`, `HasFactory`. A `database/seeders/ExerciseSeeder.php`
reads a generated JSON snapshot of the bundled 25 records and inserts them;
wire it into `DatabaseSeeder`. The seeder is idempotent (`updateOrCreate`).

### 3.2 Routes and controller

Inside the existing `auth:sanctum` group, add `Route::middleware('admin')`
endpoints:

- `GET /api/admin/exercises` → `{exercises: [...]}`.
- `POST /api/admin/exercises` → `201 {exercise: ...}`.
- `PUT|PATCH /api/admin/exercises/{exercise}` → `200 {exercise: ...}`.
- `DELETE /api/admin/exercises/{exercise}` → `200 {message: "Exercise archived."}` (soft delete).
- `POST /api/admin/exercises/{exercise}/restore` → `200 {exercise: ...}`.
- `POST /api/admin/cache/purge` → `200 {message: "Cache purged."}`.

Athletes need the catalogue too, so add a **public** `GET /api/exercises`
outside the auth group, returning the same list. No auth is required to read
exercise definitions.

New `AdminExerciseController` and `AdminCacheController` under
`app/Http/Controllers/Api/`, using inline `$request->validate()` per project
convention. Validation: `id` unique, name/short max lengths, `primary_muscle`
and `equip.*` in the allow-lists, `clip_path` one of the 13 bundled clip
paths, `demo_steps` array of 4–7 strings. Return Laravel's standard 422 on
validation errors, 404 for a missing model.

`DELETE` is a **soft delete**: set `archived_at`, never remove the row. Public
and admin listings exclude archived exercises, but archived ids remain
resolvable by `GET /api/admin/exercises/{id}` (and by the cached catalogue) so
old saved sessions still render. This is safer than a client-side reference
guard: the DB has no stored sessions, so no server check could see them, and a
client check only protects one browser. An optional `POST
/api/admin/exercises/{id}/restore` clears `archived_at`; if omitted, archived
items stay invisible and irreversible from the UI.

`AdminCacheController::purge()` calls `Cache::flush()` on the configured store
and returns the message. This also clears Laravel's throttle counters — an
honest, documented side effect. It must never touch users, tokens, sessions,
password resets or exercises.

### 3.3 Tests

New `tests/Feature/AdminExerciseTest.php` (`RefreshDatabase`,
`Sanctum::actingAs`):

1. Non-admin gets 403 on every admin endpoint; guest gets 401.
2. Public `GET /api/exercises` returns the seeded list for anyone.
3. Admin can create, update and delete an exercise; assert DB rows.
4. Duplicate id, invalid muscle, invalid equipment, invalid clip and bad steps
   each return 422.
5. Missing id returns 404. Soft delete hides the exercise from both listings
   but keeps the row; restore returns it; an archived id still resolves by id.
6. Purge removes a `Cache::put()` probe and leaves users/exercises untouched.

Backend gate: 12 → ~20 tests.

## 4. Frontend (`WorkoutTracker`)

### 4.1 Cache layer — new `src/assets/js/catalogue.js`

- Synchronous `loadCache()` reads key `hezron.exercises.v1`; if absent, uses
  the bundled `EXERCISES` from `app.js`.
- On `DOMContentLoaded`, `fetch(`${HEZRON_API}/api/exercises`)` refreshes the
  cache, writes it to localStorage, and calls `globalThis.HezronApp.hydrateExercises(list)`.
- A failed/offline fetch is silent; the bundled fallback stays.
- `app.js` changes `const EXERCISES = [...]` to `let EXERCISES` and adds
  `hydrateExercises(list)`: splice the array in place (preserving reference),
  rebuild `EX_BY_ID`, and re-apply the `S.alts` synthetic swaps from lines
  465–469. All existing synchronous consumers and VM tests keep working.
- New unit test asserts hydration preserves the 25-record/12-field invariant
  and rehydrates an `alt:` entry.

### 4.2 Admin UI

- `admin.html` gains one modal (reuse `.modal`/`.modal__box` from `main.css`
  and `openModal`/`closeModal` from `app.js`) with fields for id, name, short
  name, primary muscle, secondary muscles, equipment, pattern, tier, cue,
  targets, mistakes, clip picker and steps textarea.
- `records.js::initAdmin()` replaces the three stubs:
  - `#admNewEx` opens the modal empty; submit → `apiFetch('admin/exercises', POST)`.
  - `[data-edit]` opens the modal prefilled; supports clip swap + steps edit;
    submit → `apiFetch('admin/exercises/<id>', PUT)`.
  - Add an Archive button per row → `apiFetch(..., DELETE)`; archived rows show
  a Restore button → `apiFetch('.../restore', POST)`. No client-side reference
  guard is needed with soft delete.
  - `#admPurge` clears `localStorage['hezron.exercises.v1']` and `S.alts`,
    then `apiFetch('admin/cache/purge', POST)`; report success/failure via toast.
- After every mutation, re-render `#admLib`, `#admStats` and `#admPills`.
- Admin's `#admLib` data source becomes the cached catalogue, not just
  `Object.keys(EX_BY_ID)`.

### 4.3 Demo linkage

- `exercises.json` (13 demos) stays the muscle-level fallback. The cached API
  exercise record carries `clip_path` and `demo_steps`; `demos.js::openDemo(id)`
  prefers a matching exercise's clip/steps, then falls back to the JSON.
- `routine.js` / `tracker.js` currently call `demoUrl(name)` (a YouTube search
  link) from their Demo buttons. Replace that with `openDemo()` using the
  exercise's primary muscle or cached clip, so admin edits are visible in the
  workout flow.

### 4.4 Tests

- E2E: stub `GET /api/exercises`, `POST/PUT/DELETE /api/admin/exercises`,
  `POST /api/admin/exercises/{id}/restore` and `POST /api/admin/cache/purge`;
  assert modal save, list refresh, archive + restore row states, purge clearing
  the localStorage key, and non-admin 403.
- Unit: hydration invariant + swap rehydration.
- Visual snapshots: admin page gains modal markup; regenerate its two baselines.

## 5. Verification

Backend `php artisan test` (12 → ~20); frontend `npm run check`,
`npx playwright test` (98 → ~104), `npm run audit:site`. Run
`php artisan migrate` once on local MySQL (additive only — never
`migrate:fresh`, `db:wipe` or rollback). Commit backend and frontend
separately.

## 6. Risks

| Risk | Mitigation |
| --- | --- |
| Async catalogue breaks synchronous VM tests | Bundled fallback + in-place splice; `catalogue.js` is the only async piece |
| Rehydrated `alt:` entries crash tracker | `hydrateExercises()` re-applies `S.alts` after rebuilding `EX_BY_ID`; unit test pins it |
| Admin edits break routine generation | Validate muscle/equipment against existing allow-lists; keep array order |
| Archiving an exercise used by a saved session | Row and id are kept; only listings filter on `archived_at`, so old sessions still resolve by id |
| Purge also clears throttle counters | Documented; no destructive DB access from the endpoint |
| Seed drift from bundled catalogue | Seeder reads a generated JSON snapshot; unit test compares shape |
