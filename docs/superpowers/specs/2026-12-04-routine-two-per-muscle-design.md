# Design: two exercises per selected muscle in the generated routine

Date: 2026-12-04

## Intent / why

Selecting every muscle group and every equipment option in the builder produced at
most five exercises in the generated routine. `generateRoutine()` in
`src/assets/js/app.js` picks one exercise per selected muscle and then applies
`chosen.slice(0, 5)`, so the hard cap — not the catalogue — caused the shortfall.
The requirement is at least two exercises per body part, each with a playable demo.

## Goals

- Generate up to two exercises for every selected muscle group.
- Remove the five-exercise cap; a full-body selection yields ~26 exercises.
- Every generated exercise resolves to a demo (embedded YouTube tutorial, plus
  the catalogue's `clip_path` where available).

## Non-goals

- No new exercises or demo media: both the offline `EXERCISES` array in `app.js`
  and the Laravel seeder already have 2–5 exercises per muscle (32 total), and
  `demos.js` maps all 32 IDs to YouTube videos.
- No change to the demo gallery (`exercises.html`), which still shows one card
  per muscle.
- No UI control for a configurable cap, and no backend/schema changes.

## Constraints

- `targetRows(muscleId)` already weights primary matches at 1 and secondary at
  0.35; `bestFor()` defines the ranking (weight, compound patterns, equipment
  breadth) and the `picked` set prevents duplicates across muscles.
- `S.equipment` can restrict compatibility, so a muscle may have fewer than two
  compatible primary movements; degrade gracefully rather than failing.
- Tests pin default state (four muscles) and visual snapshots for `routine.html`;
  changing the generator changes those expectations.

## Approaches

- **A (chosen): fix the generator.** Pick two compatible primary movements per
  selected muscle using the existing ranking, remove `slice(0, 5)`, and keep the
  chest fallback only when no pressing movement is present. Smallest change that
  fixes the reported symptom; reuses all existing data and demos.
- **B: also expand the demo gallery to two cards per muscle.** Rejected for now:
  separate surface, extra test churn, and it does not affect the routine selector.
- **C: configurable cap in the UI.** Rejected: more surface area for a fixed
  requirement.

## Design

In `generateRoutine()`:

1. For each selected muscle, collect compatible rows from `targetRows(muscle)`
   that are not already in `picked`, prefer primary rows (`weight === 1`), and
   take up to two in `bestFor()` order. If fewer than two primary rows are
   compatible, fill the remaining slots from secondary rows.
2. Add the chosen IDs to `picked` so an exercise is never assigned twice.
3. Keep the existing "no pressing movement" chest fallback, but only when the
   routine truly has no Press pattern or chest primary.
4. Remove `chosen.slice(0, 5)` and map the full list to routine rows as today.

No changes to `exercises.json`, the seeder, or `demos.js`: all 32 exercise IDs
have an embedded tutorial, so every generated row has a working demo.

## Tests

- Add a browser test: select all muscles and all equipment → generated routine
  contains at least 26 exercises, at least two per selected muscle, and each row
  opens a demo iframe.
- Update `tests/e2e/home.spec.js` if the repeated-workout assertion becomes
  ambiguous with more rows.
- Refresh the `routine.html` visual snapshots (default four muscles now yields
  eight exercises).
- Re-run the full gate: `npm run check`, `npx playwright test`, backend
  `artisan test`, `npm run audit:site`.

## Left to the builder

None significant; follow the existing file layout and commit message style.
