# Automation Milestone Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a repeatable test, browser, visual, data-integrity, and deployment pipeline to WorkoutTracker.

**Architecture:** Keep the app static and local-first. Add a small Node quality script and Playwright browser suite, centralize testable state transitions where needed, then add an optional CI deployment workflow. Every phase ends in a runnable, independently verifiable command.

**Tech Stack:** Node.js, Vite, Node test runner, Playwright, Impeccable detector, GitHub Actions or a static-host workflow.

**Spec:** `docs/superpowers/specs/2026-11-24-automation-milestone-design.md`

## Global Constraints

- Preserve all existing workout behavior and localStorage state.
- Do not add real authentication, remote database, or payment infrastructure.
- Browser automation must use desktop and 390px mobile viewports.
- Screenshots and browser artifacts must be reproducible and ignored from source control.
- A deploy or release command may not run without passing tests and browser smoke checks.
- Exported data must match in-app values, including unit conversion.

## Review Focus

- Missing state: test initial, selected, generated, completed, cleared, and no-routine states.
- Unit conversion: exercise loads and session volumes remain correct across kg/lb switches.
- Mobile layout: no page-level horizontal overflow and primary actions remain usable.
- Browser race: wait for app state/rendering, never rely on fixed sleeps.
- Deployment base paths: all HTML and assets must load from the selected static-host base.

## Phase 1: Test Baseline

### Task 1: Route and Asset Check

**Files:**
- Create: `scripts/check.js`
- Modify: `package.json`
- Create: `tests/site-integrity.test.js`

- [ ] Write test that every page in `vite.config.js` exists, references existing local assets, and contains no duplicate IDs.
- [ ] Run it and verify it fails before implementation.
- [ ] Implement `scripts/check.js` to verify page inventory and build output.
- [ ] Add `npm run check` as `node scripts/check.js`.
- [ ] Run `npm test && npm run build && npm run check`.
- [ ] Expected: 11 pages exist, build output matches source inventory, tests pass.

### Task 2: Quality Scripts

**Files:**
- Modify: `package.json`
- Create: `scripts/check.js` internals

- [ ] Add `check:test`, `check:build`, `check:routes` scripts only if needed.
- [ ] Make `npm run check` execute tests, build, and route checks in dependency order.
- [ ] Run and verify successful end-to-end quality command.

## Phase 2: Workout Data Integrity

### Task 3: State Transition Tests

**Files:**
- Create: `tests/state-transitions.test.js`
- Modify: `src/assets/js/app.js` only if testable helpers are needed

- [ ] Write failing tests for equipment/muscle selection invalidating routines.
- [ ] Write failing tests for unit conversion and history clearing.
- [ ] Extract minimal pure helpers for state transitions.
- [ ] Run tests and verify pass.

### Task 4: Export Data Tests

**Files:**
- Create: `tests/export-data.test.js`
- Modify: `src/assets/js/app.js`
- Modify: export call sites in `builder.js`, `routine.js`, `tracker.js`, `records.js`

- [ ] Write failing tests for normalized CSV/JSON rows.
- [ ] Implement shared export-row helpers.
- [ ] Run tests and verify values match in-app values.

## Phase 3: Browser Regression

### Task 5: Playwright Setup

**Files:**
- Create: `playwright.config.js`
- Create: `tests/e2e/workout-flow.spec.js`
- Modify: `package.json`

- [ ] Install Playwright only after dependency manifest change.
- [ ] Configure two projects: desktop and mobile 390px.
- [ ] Start Vite automatically for browser tests.
- [ ] Add `test:e2e` and `test:e2e:ui`.

### Task 6: Primary Flow Tests

**Files:**
- Create: `tests/e2e/home.spec.js`
- Create: `tests/e2e/equipment.spec.js`
- Create: `tests/e2e/muscles.spec.js`
- Create: `tests/e2e/routine.spec.js`
- Create: `tests/e2e/tracker.spec.js`
- Create: `tests/e2e/history-profile.spec.js`

- [ ] Write one smoke test per page.
- [ ] Write a full home → equipment → muscles → routine → tracker → summary flow.
- [ ] Assert no page-level horizontal overflow.
- [ ] Assert all primary actions navigate or mutate state.

### Task 7: Dialog and Keyboard Tests

**Files:**
- Modify: `tests/e2e/routine.spec.js`
- Create: `tests/e2e/dialogs.spec.js`

- [ ] Test swap/form dialog open and close.
- [ ] Test Escape close and focus return.
- [ ] Test keyboard activation for muscle-region and exercise controls.

## Phase 4: Visual Automation

### Task 8: Screenshot Baselines

**Files:**
- Create: `tests/e2e/visual.spec.js`
- Create: `tests/e2e/baselines/.gitkeep`

- [ ] Capture desktop and mobile baseline screenshots for all 11 pages.
- [ ] Configure approved visual diffs rather than zero-tolerance raster diffing.
- [ ] Generate screenshots on failure and retain a readable diff report.

### Task 9: Impeccable and Touch Checks

**Files:**
- Create: `scripts/audit-site.js`
- Modify: `package.json`

- [ ] Run Impeccable against all route URLs.
- [ ] Assert no P0/P1 detector findings.
- [ ] Assert primary controls meet the approved 44px mobile target minimum.
- [ ] Add `npm run audit:site`.

## Phase 5: Deployment

### Task 10: Release Script

**Files:**
- Create: `scripts/release.js`
- Modify: `package.json`

- [ ] Clean build output.
- [ ] Run `npm run check`.
- [ ] Run browser smoke tests.
- [ ] Verify route inventory and relative asset paths.
- [ ] Add `npm run release`.

### Task 11: CI Workflow

**Files:**
- Create: `.github/workflows/quality.yml`
- Optionally modify: `.github/workflows/deploy.yml`

- [ ] Install Node dependencies.
- [ ] Run quality checks.
- [ ] Install Playwright Chromium.
- [ ] Run browser and visual tests.
- [ ] Upload failure screenshots as artifacts.
- [ ] Deploy only if every gate passes.

## Milestone Verification

- [ ] `npm run check`
- [ ] `npm run test:e2e`
- [ ] `npm run audit:site`
- [ ] `npm run release`
- [ ] No generated screenshots or browser artifacts are tracked in source.
- [ ] CI rejects regressions before deployment.

## Execution Handoff

The plan should execute one phase at a time: test baseline first, then data integrity, browser tests, visual automation, and deployment. Native execution is recommended for the first milestone because the tasks share a single static-app context and avoid independent subagent setup cost.
