# M2 Exercise Library CRUD Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Laravel DB the authoritative exercise library, give the admin real create/edit/archive/restore + cache purge, and keep the workout flow working from a synchronous localStorage cache.

**Architecture:** One string-id `exercises` table with nullable `archived_at`; JS arrays stored as JSON to preserve generator ordering. A browser cache key loaded synchronously, refreshed in the background, with `hydrateExercises()` splicing the bundled array in place so all existing synchronous consumers and VM tests keep working.

**Tech Stack:** Laravel 13 + Sanctum + PHPUnit (backend), Vite 7 vanilla JS + Node `--test` + Playwright (frontend).

**Spec:** `docs/superpowers/specs/2026-11-27-exercise-crud-design.md`

## Global Constraints

- Backend `C:\laragon\www\hezron-api`, PHP at `C:\laragon\bin\php\php-8.3.16-Win32-vs16-x64\php.exe`; frontend `C:\Users\ADMIN\Vs Code\WorkoutTracker`.
- Backend gate `php artisan test`; frontend gate `npm run check`, `npx playwright test`, `npm run audit:site`.
- Run `php artisan migrate` once on local MySQL — additive only. Never `migrate:fresh`, `db:wipe`, or rollback. Never edit `.env`, `vendor/`, `node_modules/`, `dist/` by hand.
- Archived exercises stay in the table; listings filter on `archived_at`, ids remain resolvable.
- Muscle allow-list: 13 ids from `app.js MUSCLES`; equipment allow-list: 10 ids from `EQUIPMENT`; clip allow-list: the 13 `src/assets/media/demos/<muscle>.mp4` paths.
- Commit backend and frontend separately. No new dependencies.

## Review Focus

- Old profile with no exercise cache → bundled fallback works, no crash.
- Rehydrated `alt:` swap entries after hydration → tracker/summary/CSV keep resolving them.
- Non-admin and guest cannot reach any admin endpoint → 403 / 401.
- Archived exercise hidden from listings but still resolvable by id → old sessions render.
- Purge clears only caches, never users/tokens/sessions/exercises.

---

### Task 1: Backend exercise table, model and seeder

**Files (backend):**
- Create `database/migrations/2026_11_27_000000_create_exercises_table.php`
- Create `app/Models/Exercise.php`, `database/factories/ExerciseFactory.php`
- Create `database/seeders/ExerciseSeeder.php`, `database/seeders/exercises.json`
- Modify `database/seeders/DatabaseSeeder.php`
- Test: `tests/Feature/AdminExerciseTest.php`

**Interfaces:**
- Produces: `Exercise` model with `id`, `archived_at`, JSON-cast `secondary_muscles`, `equip`, `demo_steps`, `targets`, `mistakes`.

- [ ] **Step 1: Write failing test** in `tests/Feature/AdminExerciseTest.php`: `ExerciseSeeder` populates 25 exercises with unique ids, JSON casts return arrays, re-running the seeder does not duplicate. Run `php artisan test --filter=AdminExerciseTest` → FAIL (no table/model).
- [ ] **Step 2: Implement** migration (string id PK, columns from spec, nullable `archived_at` index), model with `#[Fillable]` + `casts()` + `HasFactory`, factory, seeder reading the generated JSON snapshot. Generate `exercises.json` from the bundled `src/assets/js/app.js` `EXERCISES` records plus each primary muscle's demo clip/steps; wire into `DatabaseSeeder`.
- [ ] **Step 3: Run** focused test → PASS; `php artisan migrate` on local MySQL → green; commit backend.

### Task 2: Admin exercise endpoints

**Files (backend):**
- Create `app/Http/Controllers/Api/AdminExerciseController.php`
- Modify `routes/api.php`
- Test: `tests/Feature/AdminExerciseTest.php`

**Interfaces:**
- Produces: public `GET /api/exercises`; admin `GET/POST/PUT/DELETE /api/admin/exercises/{id?}` + `POST .../restore`.

- [ ] **Step 1: Write failing tests**: guest 401 / non-admin 403 on all admin routes; public list; create 201 + DB row; update 200; archive hides from lists but row persists and direct id resolves; restore; validation 422 for duplicate id, bad muscle, bad equipment, bad clip, bad steps; 404 missing id. Run focused test → FAIL.
- [ ] **Step 2: Implement** controller with inline validation and the allow-lists; routes inside `auth:sanctum`, `admin` middleware. Archive = set `archived_at`; restore = null it.
- [ ] **Step 3: Run** focused test → PASS, full backend suite → green; commit backend.

### Task 3: Cache purge endpoint

**Files (backend):** create `app/Http/Controllers/Api/AdminCacheController.php`, modify `routes/api.php`, test `tests/Feature/AdminCachePurgeTest.php`.

- [ ] **Step 1: Write failing test**: guest 401, non-admin 403, admin purge removes a `Cache::put()` probe and leaves users/exercises/sessions intact. Run focused → FAIL.
- [ ] **Step 2: Implement** `Cache::flush()` endpoint under `auth:sanctum` + `admin`. Document in code that throttle keys are also cleared.
- [ ] **Step 3: Run** focused → PASS, full backend suite → green; commit backend.

### Task 4: Frontend exercise cache and hydration

**Files (frontend):** create `src/assets/js/catalogue.js`, modify `src/assets/js/app.js`, create `tests/catalogue-hydration.test.js`.

**Interfaces:**
- Produces: `globalThis.HezronCatalogue` with `loadCache()`, `refresh()`, `purge()`; `globalThis.HezronApp.hydrateExercises(list)`.

- [ ] **Step 1: Write failing unit tests**: hydration from a 25-record snapshot preserves 12 fields and `EX_BY_ID`; an `alt:` swap entry survives rehydration; missing/malformed cache returns the bundled list. Run `node --test tests/catalogue-hydration.test.js` → FAIL.
- [ ] **Step 2: Implement** `catalogue.js` (sync read of `hezron.exercises.v1`, background `fetch` refresh, `purge()` clearing the key) and `hydrateExercises()` in `app.js` (splice in place, rebuild `EX_BY_ID`, re-apply `S.alts`). Keep the bundled array intact as fallback.
- [ ] **Step 3: Run** unit test → PASS; `npm run check` → green (VM tests must remain synchronous).

### Task 5: Admin CRUD UI

**Files (frontend):** modify `src/admin.html`, `src/assets/js/records.js`, create `tests/e2e/admin-exercises.spec.js`.

**Interfaces:**
- Consumes: `apiFetch`, `openModal`/`closeModal`, `globalThis.HezronCatalogue`.

- [ ] **Step 1: Write failing e2e tests** stubbing `/api/user`, `/api/admin/users`, `/api/exercises`, and CRUD routes: list renders from cache, New exercise posts, Edit modal prefills and PUTs, Archive/restore change row state, purge calls endpoint and clears the localStorage key, non-admin 403 displays an error. Run focused → FAIL.
- [ ] **Step 2: Implement** modal markup in `admin.html`; replace the three stubs in `records.js::initAdmin()`; re-render lib/stats/pills after each mutation; load `catalogue.js` on the admin page.
- [ ] **Step 3: Run** focused e2e → PASS; regenerate admin visual baselines; front gate → green.

### Task 6: Demo linkage and final gate

**Files (frontend):** modify `src/assets/js/demos.js`, `src/assets/js/routine.js`, `src/assets/js/tracker.js`, extend `tests/e2e/demos.spec.js`.

- [ ] **Step 1: Write failing assertion**: routine/tracker Demo buttons open the shared modal using the cached clip instead of a YouTube URL; admin clip/steps edits appear there. Run focused → FAIL.
- [ ] **Step 2: Implement** `openDemo()` preference for cached `clip_path`/`demo_steps`, fallback to the bundled JSON; replace `demoUrl()` calls on routine/tracker.
- [ ] **Step 3: Run** full gate on both repos: `php artisan test`, `npm run check`, `npx playwright test`, `npm run audit:site` → all green. Tick M2 in `BACKLOG.md`, write a run log, commit frontend separately.

## Execution Handoff

Native inline execution. Fresh-context whole-branch review of both repos at the end; Critical/Important findings get one RED→GREEN fix pass, Minor findings are ledgers and reported.
