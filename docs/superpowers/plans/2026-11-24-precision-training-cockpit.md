# Precision Training Cockpit Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild Hezron Ascension as one coherent precision-training experience across all 11 HTML pages.

**Architecture:** Preserve the static app and localStorage model. Add a shared page shell and semantic token/component rules, then migrate each surface from the most reusable flow outward. Keep the existing JavaScript state and exercise catalog intact; change copy, structure, CSS, and any misleading data presentation without inventing a backend.

**Tech Stack:** Static HTML, CSS, vanilla JavaScript, Vite, Node test runner.

**Spec:** `docs/superpowers/specs/2026-11-24-precision-training-cockpit-design.md`

## Global Constraints

- Preserve the incumbent dark/neutral palette and vermilion action accent.
- Use semantic CSS tokens rather than hard-coded surfaces in newly changed components.
- Preserve the existing 3-stage workout builder and localStorage behavior.
- Do not present local-only, demo, or seeded data as cloud, server, account, or athlete telemetry.
- Remove military, biometric, enterprise-security, and decorative HUD copy.
- Dense tables become responsive cards or remain inside a named horizontal scroll region.
- Focus is visible: 2px accent outline with 2px offset.
- Verification viewports are 1440px and 390px.

## Review Focus

- Missing local state: history/profile/admin must render honest empty states, not zeros or fake live metrics.
- Unit conversion: kg/lb labels and stored values must remain consistent across history, summary, and profile.
- Dialog keyboard behavior: Escape, close buttons, focus restoration, and modal state must continue to work.
- Mobile overflow: a 390px page must not gain page-level horizontal scrolling.
- Stale state: changing equipment or muscles must invalidate/refresh the routine and existing derived counts.

## File Structure

- Modify shared shell and tokens: `src/assets/css/main.css`, `src/assets/css/shared.css`, `src/assets/js/app.js`
- Modify public/auth surfaces: `src/index.html`, `src/create-account.html`, `src/assets/css/pages/auth.css`, `src/assets/js/auth.js`
- Modify home/builder surfaces: `src/home.html`, `src/equipment.html`, `src/muscles.html`, `src/routine.html`, `src/assets/css/pages/home.css`, `src/assets/css/pages/equipment.css`, `src/assets/css/pages/muscles.css`, `src/assets/css/pages/routine.css`, `src/assets/js/anatomy.js`, `src/assets/js/builder.js`, `src/assets/js/routine.js`
- Modify live/summary/history/profile/admin surfaces: `src/tracker.html`, `src/summary.html`, `src/history.html`, `src/profile.html`, `src/admin.html`, `src/assets/css/pages/tracker.css`, `src/assets/css/pages/records.css`, `src/assets/js/tracker.js`, `src/assets/js/records.js`
- Add tests under `tests/`

---

### Task 1: Shared Precision Shell and Token Cleanup

**Files:**
- Modify: `src/assets/css/main.css`
- Modify: `src/assets/css/shared.css`
- Modify: `src/assets/js/app.js`
- Test: `tests/site-system.test.js`

**Interfaces:**
- Consumes: existing `S` state and localStorage helpers in `app.js`.
- Produces: semantic `.shell`, `.page-head`, `.data-label`, `.data-value`, `.action-bar`, `.state-empty`, and `.state-error` component classes with existing button/panel compatibility.

- [ ] **Step 1: Write the failing test**

Add tests that assert shared CSS contains the approved semantic component names, the top bar no longer depends on the tactical stage navigator copy, and all HTML pages link `main.css` and `shared.css`.

- [ ] **Step 2: Run the test and verify it fails**

Run: `npm test -- tests/site-system.test.js`
Expected: FAIL because the shared precision-shell rules are not present.

- [ ] **Step 3: Replace shared navigation/chrome copy and structures**

Update `src/assets/js/app.js` so the top bar and stage navigator describe plain workout steps: Gear, Muscles, Routine, Tracker, Summary, and History. Keep existing route URLs and stage state.

Update `src/assets/css/main.css` and `src/assets/css/shared.css` with the approved semantic spacing, panel, action, empty-state, and data rules. Retain existing component classes for compatibility.

- [ ] **Step 4: Run the test and verify it passes**

Run: `npm test -- tests/site-system.test.js`
Expected: PASS with no missing shared assets.

- [ ] **Step 5: Run a build**

Run: `npm run build`
Expected: Build succeeds and copies all 11 pages plus assets.

### Task 2: Truthful Auth and Home Surfaces

**Files:**
- Modify: `src/index.html`
- Modify: `src/create-account.html`
- Modify: `src/home.html`
- Modify: `src/assets/css/pages/auth.css`
- Modify: `src/assets/css/pages/home.css`
- Modify: `src/assets/js/auth.js`
- Modify: `src/assets/js/builder.js`
- Test: `tests/public-pages.test.js`

- [ ] **Step 1: Write the failing test**

Add assertions that auth and home copy contain no `tactical`, `mil-spec`, `telemetry`, `biometric`, `hardware encrypted`, `node uptime`, `FIPS`, or `callsign` strings, and that both auth forms expose visible validation/error containers.

- [ ] **Step 2: Run the test and verify it fails**

Run: `npm test -- tests/public-pages.test.js`
Expected: FAIL on current tactical/fabricated copy.

- [ ] **Step 3: Implement the auth redesign**

Replace left-panel/status claims with a plain gym photo and concise product description. Replace protocol/security copy in both forms with sign-in/account language.

Keep local prototype behavior in `auth.js`, but rename submit outcomes to plain actions and report validation inline.

- [ ] **Step 4: Implement the home redesign**

Replace the hero status chip and CTA copy with plain "Build a workout" language. Keep the existing anatomical preview and stage cards, but remove tactical ticker and fabricated metrics.

- [ ] **Step 5: Run test and build**

Run: `npm test -- tests/public-pages.test.js && npm run build`
Expected: PASS and successful build.

### Task 3: Equipment, Muscle, and Routine Flow

**Files:**
- Modify: `src/equipment.html`
- Modify: `src/muscles.html`
- Modify: `src/routine.html`
- Modify: `src/assets/css/pages/equipment.css`
- Modify: `src/assets/css/pages/muscles.css`
- Modify: `src/assets/css/pages/routine.css`
- Modify: `src/assets/js/anatomy.js`
- Modify: `src/assets/js/builder.js`
- Modify: `src/assets/js/routine.js`
- Test: `tests/workout-builder.test.js`

- [ ] **Step 1: Write the failing test**

Add tests that assert muscle map regions are SVG groups and no map implementation creates `.map__zone` floating hotspots. Assert stale routines are invalidated when equipment or muscle selection changes.

- [ ] **Step 2: Run the test and verify it fails**

Run: `npm test -- tests/workout-builder.test.js`
Expected: FAIL on current hotspot/art and missing stale-routine assertion.

- [ ] **Step 3: Replace the muscle map interaction**

Use the existing `anatomy.js` body model as the source. Remove floating dot rendering from the muscle page and expose selectable `<g class="bm-group">` regions with clear preview, selected, and focus states.

Keep muscle cards, search, filters, count, and continue logic synchronized with map state.

- [ ] **Step 4: Quiet equipment and routine surfaces**

Rework equipment cards and sticky action bar for one clear selected state. Replace routine pseudo-protocol copy and restoreable values with exercise/muscle/equipment/set/rest language.

- [ ] **Step 5: Run test and build**

Run: `npm test -- tests/workout-builder.test.js && npm run build`
Expected: PASS and successful build.

### Task 4: Live Tracker and Session Summary

**Files:**
- Modify: `src/tracker.html`
- Modify: `src/summary.html`
- Modify: `src/assets/css/pages/tracker.css`
- Modify: `src/assets/js/tracker.js`
- Test: `tests/session-flow.test.js`

- [ ] **Step 1: Write the failing test**

Add tests that assert summary labels are real session values and tracker copy contains no `telemetry`, `protocol`, `live biomechanical`, or `hardware`.

- [ ] **Step 2: Run the test and verify it fails**

Run: `npm test -- tests/session-flow.test.js`
Expected: FAIL on current copy and structure.

- [ ] **Step 3: Implement tracker hierarchy**

Make the current exercise/set/rest controls primary. Keep form and swap actions available but visually secondary.

- [ ] **Step 4: Implement summary hierarchy**

Lead with duration, volume, sets, and PR count. Group exercise details into compact rows and cards. Remove technical status copy.

- [ ] **Step 5: Run tests and build**

Run: `npm test -- tests/session-flow.test.js && npm run build`
Expected: PASS and successful build.

### Task 5: History, Profile, and Admin

**Files:**
- Modify: `src/history.html`
- Modify: `src/profile.html`
- Modify: `src/admin.html`
- Modify: `src/assets/css/pages/records.css`
- Modify: `src/assets/js/records.js`
- Test: `tests/local-data-pages.test.js`

- [ ] **Step 1: Write the failing test**

Add tests that profile/admin/history contain no fabricated athlete/server/fleet claims and that profile/admin render data from local state or static catalog data.

- [ ] **Step 2: Run the test and verify it fails**

Run: `npm test -- tests/local-data-pages.test.js`
Expected: FAIL on current fake data copy.

- [ ] **Step 3: Implement history and profile**

Preserve seeded history behavior, but add honest empty state after clearing. Turn profile fake operator/sector/heartbeat values into name, units, rest defaults, data export, and local reset.

- [ ] **Step 4: Implement admin**

Replace fabricated athlete/server metrics with exercise count, equipment count, local storage status, and static catalog tables. Remove or replace athlete management with local profile/data tools.

- [ ] **Step 5: Run full tests and build**

Run: `npm test && npm run build`
Expected: All tests pass and all 11 pages build.

### Final Verification

- [ ] Run desktop and mobile browser screenshots for all 11 pages.
- [ ] Verify no page-level horizontal overflow at 390px.
- [ ] Verify every CTA resolves to a real route or action.
- [ ] Verify dialog Escape/close and focus behavior.
- [ ] Verify export, clear, search, filter, selection, tracker, and profile actions.
- [ ] Run `npm test && npm run build`.
