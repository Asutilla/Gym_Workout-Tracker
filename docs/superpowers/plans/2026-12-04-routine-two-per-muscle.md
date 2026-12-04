# Two Exercises Per Muscle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Generate up to two exercises per selected muscle instead of at most five total, with a working demo on every generated row.

**Architecture:** All routine generation happens in the browser in `src/assets/js/app.js`. `generateRoutine()` walks `S.muscles`, calls `bestFor()` for one exercise per muscle, then truncates to five. The plan extracts the existing ranking comparator, adds a helper that picks up to two compatible primary movements per muscle (falling back to secondary rows when needed), and removes the cap. Catalogue data and demo media are already sufficient, so no data files change.

**Tech Stack:** Vanilla browser JS (ES modules via Vite), Playwright e2e tests, Node test runner.

**Spec:** `docs/superpowers/specs/2026-12-04-routine-two-per-muscle-design.md`

## Global Constraints

- Do not change `src/assets/data/exercises.json`, `database/seeders/exercises.json`, or `src/assets/js/demos.js`: all 32 exercise IDs already have an embedded tutorial.
- Keep the offline `EXERCISES` array and API-hydrated catalogue compatible: both use `{ id, name, short, primary, secondary, equip, pattern, tier, clip_path, demo_steps, cue, targets, mistakes }`.
- Preserve the existing dedupe guarantee: no exercise id appears twice in a routine.
- Keep the "no pressing movement" chest fallback, but only when the routine truly has no Press pattern and no chest primary.
- Follow commit style: `fix: <lowercase summary>`.

## Review Focus

- All 13 muscles + all 10 equipment ids: expect at least 26 rows and at least two rows per muscle display name — pinned in Task 1 Step 1.
- Equipment restriction leaving fewer than two compatible primary movements for a muscle: expect graceful degradation, no error, and no duplicate ids — pinned in Task 1 Step 1 (second test).
- Every generated row has a demo: clicking `[data-form="i"]` opens `#formModal` with an `iframe.demo-video` — pinned in Task 1 Step 1.
- Default state (chest, shoulders, biceps, abs) now yields eight rows: expect updated `routine.html` visual snapshots — pinned in Task 2 Step 1.
- Existing `home.spec.js` "Repeat last workout" assertion assumes one row: expect it to still pass because that flow seeds an explicit one-exercise routine; change it only if it fails — checked in Task 2 Step 3.

---

### Task 1: Generate two exercises per selected muscle

**Files:**
- Modify: `src/assets/js/app.js:1244-1264` (`bestFor`), `src/assets/js/app.js:1298-1330` (`generateRoutine`)
- Create: `tests/e2e/routine-generation.spec.js`

**Interfaces:**
- Consumes: `targetRows(muscleId)` → `{ ex, weight }[]`; `compatible(exId, equipSet)` → boolean; `EX_BY_ID`, `S.muscles`, `S.equipment`, `EXERCISES`.
- Produces: `rankExerciseRows(rows)` (sorts a `{ ex, weight }[]` in place with the current `bestFor` comparator and returns it); `pickForMuscle(muscleId, equipSet = [], picked = new Set(), count = 2)` → `string[]` that mutates `picked`; `generateRoutine()` → routine row objects unchanged in shape.

- [ ] **Step 1: Write the failing e2e tests**

Create `tests/e2e/routine-generation.spec.js`. Abort `**/api/exercises` so the offline catalogue is used. Seed `localStorage['hezron.ascension.v1']` with `muscles` = all 13 ids (`chest, back, shoulders, traps, biceps, triceps, forearms, abs, obliques, quads, glutes, hamstrings, calves`), `equipment` = all 10 ids (`dumbbells, barbell, bench, bodyweight, cable, bands, smith, legpress, ezbar, plates`), `routine: null`.

Test A — `all muscles and all equipment generate two exercises per muscle with demos`:
- visit `/routine.html`;
- `const rows = page.locator('#rxList .rx')`; `await expect(rows).toHaveCount(26)` (use `expect(await rows.count()).toBeGreaterThanOrEqual(26)` if more rows are produced);
- read each `.rx__title span` text, take the part before the first ` • ` (the muscle display name), and assert every distinct name occurs at least twice;
- assert `new Set(await page.evaluate(() => JSON.parse(localStorage.getItem('hezron.ascension.v1')).routine.map(r => r.id))).size === await rows.count()` to pin uniqueness;
- for each row index `i`, click `[data-form="${i}"]`, expect `#formModal .video__poster iframe.demo-video` to have count 1 and `src` matching `/youtube-nocookie\.com\/embed\//`, then press Escape.

Key assertions for Test A (write these as real Playwright code in the file):

```js
await page.goto('/routine.html');
const rows = page.locator('#rxList .rx');
expect(await rows.count()).toBeGreaterThanOrEqual(26);
const names = await page.locator('#rxList .rx__title span').allTextContents();
const counts = names.map(s => s.split(' • ')[0]);
for (const name of new Set(counts)) expect(counts.filter(n => n === name).length).toBeGreaterThanOrEqual(2);
const ids = await page.evaluate(() => JSON.parse(localStorage.getItem('hezron.ascension.v1')).routine.map(r => r.id));
expect(new Set(ids).size).toBe(ids.length);
await page.locator('[data-form="0"]').click();
await expect(page.locator('#formModal .video__poster iframe.demo-video'))
  .toHaveAttribute('src', /youtube-nocookie\.com\/embed\//);
```

Test B — `a muscle with limited compatible equipment still generates without duplicates`:
- seed `muscles: ['chest','calves']`, `equipment: ['bodyweight']`, `routine: null`; abort the API;
- visit `/routine.html`, expect at least one `.rx` row, expect all `.rx__title b` texts to be distinct, and expect no horizontal overflow (`scrollWidth <= clientWidth`).

- [ ] **Step 2: Run the new tests and verify they fail**

Run: `npx playwright test tests/e2e/routine-generation.spec.js`
Expected: FAIL — row count is 5 (or the routine is empty for the limited-equipment case), not 26.

- [ ] **Step 3: Extract `rankExerciseRows` from `bestFor` in `src/assets/js/app.js`**

Keep the comparator at lines 1251-1262 verbatim: weight descending, compound patterns first (`Press, Pull, Squat, Hinge, Push`), more equipment entries first, then `EXERCISES.indexOf` tie-break. `bestFor()` calls `rankExerciseRows(viable)[0]?.ex.id ?? null` and keeps its current signature and behavior.

- [ ] **Step 4: Add `pickForMuscle` and rewrite `generateRoutine` in `src/assets/js/app.js`**

`pickForMuscle(muscleId, equipSet = [], picked = new Set(), count = 2)`:
- from `targetRows(muscleId)`, keep rows where `!picked.has(ex.id) && compatible(ex.id, equipSet)`;
- split into primary (`weight === 1`) and the rest; run `rankExerciseRows` on each group; concatenate primary first;
- take `slice(0, count)`, add each id to `picked`, return the ids.

`generateRoutine()`:
- for each id in `S.muscles`, append `pickForMuscle(muscle, S.equipment, picked)` ids in order;
- run the existing press check over the chosen ids and `unshift` the chest fallback only if there is no Press pattern and no chest primary (the fallback call must pass the same `picked` set);
- map the full `chosen` array to `{ id, sets, rest, ... }` using the current `planSets`, `baseWeight`, `repsFor`, `restFor` calls; delete `slice(0, 5)`.

- [ ] **Step 5: Run the new tests and verify they pass**

Run: `npx playwright test tests/e2e/routine-generation.spec.js`
Expected: both tests PASS for desktop and mobile projects.

- [ ] **Step 6: Commit**

```bash
git add src/assets/js/app.js tests/e2e/routine-generation.spec.js
git commit -m "fix: generate two exercises per selected muscle"
```

---

### Task 2: Refresh visuals and run the full gate

**Files:**
- Modify: `tests/e2e/visual.spec.js-snapshots/routine-desktop-desktop-win32.png` (via `--update-snapshots`)
- Modify: `tests/e2e/visual.spec.js-snapshots/routine-mobile-mobile-win32.png` (via `--update-snapshots`)
- Verify only: `tests/e2e/home.spec.js`, `tests/e2e/workout-flow.spec.js`
- Ignore: `test-results/` is gitignored; its `*-expected.png` files are failure artifacts, not the source snapshots.

**Interfaces:**
- Consumes: Task 1's `generateRoutine()` behavior.

- [ ] **Step 1: Refresh the routine visual snapshots**

Run: `npx playwright test tests/e2e/visual.spec.js -g "routine.html visual snapshot" --update-snapshots`
Expected: 2 snapshots updated (desktop + mobile) for the default four-muscle state, which now yields eight rows.

- [ ] **Step 2: Confirm the updated snapshots are intentional**

Open `tests/e2e/visual.spec.js-snapshots/routine-desktop-desktop-win32.png` and `routine-mobile-mobile-win32.png` and confirm they show eight routine rows with no horizontal overflow or clipped controls. Do not update any other route's snapshot.

- [ ] **Step 3: Verify the existing routine-related e2e tests**

Run: `npx playwright test tests/e2e/home.spec.js tests/e2e/workout-flow.spec.js`
Expected: PASS. If `home.spec.js` fails only because `#rxList .rx__title b` now matches multiple rows, scope that assertion to `.first()`; otherwise leave it unchanged.

- [ ] **Step 4: Run the full gate**

Run each and confirm exit 0:
- `npm run check`
- `npx playwright test`
- backend: `php artisan test` in `C:\laragon\www\hezron-api`
- `npm run audit:site`

- [ ] **Step 5: Commit**

```bash
git add tests/e2e/visual.spec.js-snapshots tests/e2e/home.spec.js src/assets/js/app.js docs/superpowers/specs/2026-12-04-routine-two-per-muscle-design.md docs/superpowers/plans/2026-12-04-routine-two-per-muscle.md
git commit -m "fix: update routine snapshots and coverage for two exercises per muscle"
```
