# Automation Milestone Design

## Goal

Create a repeatable system that verifies, protects, and eventually publishes the WorkoutTracker static app. The milestone prioritizes correctness and regression coverage before deployment automation.

## Scope

The milestone includes:

1. Automated test baseline
2. Workout data consistency
3. Browser regression automation
4. Visual quality automation
5. Repeatable build and deployment

It excludes payment integration, real authentication, and remote database services.

## Phase 1: Test Baseline

Create one clear quality command:

- `npm test`
- `npm run build`
- `npm run check`

The check command runs tests, builds, and verifies all static routes and local assets.

Acceptance:

- Tests fail for missing routes or assets.
- Tests fail for unresolved JavaScript references used by every page.
- Build output matches the source page inventory.

## Phase 2: Workout Data Integrity

Centralize and test state transitions for:

- Equipment selection
- Muscle selection
- Routine invalidation
- Set completion
- Unit conversion
- History seeding and clearing
- Profile persistence

Acceptance:

- Changing equipment or muscles invalidates the routine.
- Unit changes keep load and volume values consistent.
- Clearing history leaves a real empty state.
- Exported CSV and JSON data match in-app values.

## Phase 3: Browser Regression Automation

Add Playwright-based smoke and flow tests for:

- Home load
- Equipment selection
- Muscle selection
- Routine generation
- Set logging
- Tracker start/finish
- Summary rendering
- History filtering
- Profile save
- Admin local-data export

Acceptance:

- Desktop and 390px browser runs complete.
- No page-level horizontal overflow.
- Every primary CTA navigates or performs its action.
- Dialog open, Escape, close, and focus behavior are verified.

## Phase 4: Visual Quality Automation

Integrate bounded visual checks:

- Shared screenshot baselines for all 11 pages
- Desktop and mobile captures
- Impeccable audit against each surface
- Touch-target and undersized-text checks
- Contrast checks for key interactive components

Acceptance:

- Screenshots are generated deterministically.
- Intentional baselines are approved.
- Regressions fail only when rendered output changes outside the baseline policy.

## Phase 5: Deployment Automation

Create a repeatable static deployment workflow:

- Clean build
- Test suite
- Browser smoke suite
- Build artifact output
- Optional GitHub Pages or static-host deployment

Acceptance:

- A release cannot publish if tests or browser checks fail.
- The deployment artifact contains every HTML page and asset.
- Relative paths work from the deployment base.

## Sequence

1. Test and route baseline
2. Data integrity
3. Browser regression
4. Visual automation
5. Deployment

## Definition of Done

- One documented command checks the whole project.
- Browser failures produce screenshots and readable errors.
- Local workflow data has no silent stale state.
- Deployment is repeatable and gated by verification.
