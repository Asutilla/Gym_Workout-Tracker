# M1 Password Reset Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a real password-reset flow: Laravel broker endpoints and two SPA pages wired from the existing "Forgot password?" links.

**Architecture:** Laravel's built-in `users` broker handles tokens and expiry; the stock reset notification is redirected to the SPA with `ResetPassword::createUrlUsing`. Two standalone auth-style pages use their own `reset.js`, avoiding `auth.js`'s sign-in-specific form handler. No migration, no new dependency, no `.env` edit.

**Tech Stack:** Laravel 13 + Sanctum 4 + PHPUnit 12 (backend), Vite 7 vanilla JS/CSS + Playwright (frontend).

**Spec:** `docs/superpowers/specs/2026-11-27-password-reset-design.md`

## Global Constraints

- Backend root `C:\laragon\www\hezron-api`, PHP `C:\laragon\bin\php\php-8.3.16-Win32-vs16-x64\php.exe`; frontend root `C:\Users\ADMIN\Vs Code\WorkoutTracker`.
- Backend gate: `php artisan test`; frontend gate: `npm run check`, `npx playwright test`, `npm run audit:site`.
- Never edit `.env`, `vendor/`, `node_modules/`, `dist/` by hand. Never print or change any password (hashed or plain). No new dependencies, no migration, no auth-contract change to `/api/login` or `/api/register`.
- New pages must set `data-stage="auth"`, load `config.js` in `<head>`, omit `.auth__tabs`, and avoid `form[data-auth]`.
- Commit backend and frontend separately; backend `feat: real password reset endpoints`, frontend `feat: password reset pages`.

## Review Focus

- Unknown email must not be distinguishable from a known one → test both return the same 200 and generic message.
- Stock notification must not reference the missing `password.reset` named route → feature test asserts the SPA URL.
- Reset must revoke existing Sanctum tokens → test asserts deletion.
- New pages must not be URL-hijacked by `initTabs()` → e2e asserts the URL stays on the reset page.
- Broken new-route registration → `npm run check` + `npm run audit:site` must fail if a page is missing from `src/` or `dist/`.

---

### Task 1: Backend reset endpoints

**Files:**
- Modify: `routes/api.php`, `config/app.php`, `app/Providers/AppServiceProvider.php`
- Create: `app/Http/Controllers/Api/PasswordResetController.php`

**Interfaces:**
- Produces: `POST /api/forgot-password` and `POST /api/reset-password`, JSON responses `{message}`.

- [ ] **Step 1: Write failing feature test** in `tests/Feature/PasswordResetTest.php`: a known email returns 200, sends a notification, stores a hashed token row, and the notification URL begins with the SPA base + `/reset-password?token=`. Run `php artisan test --filter=PasswordResetTest` → FAIL (routes missing).
- [ ] **Step 2: Implement** — add `frontend_url` to `config/app.php` with `env('FRONTEND_URL', 'http://127.0.0.1:5173')`; in `AppServiceProvider::boot()` call `ResetPassword::createUrlUsing(...)`; add the two throttled guest routes; add `PasswordResetController` with `forgotPassword()` and `resetPassword()` per the spec (generic success for unknown email, 429 on throttle, 422 on invalid token, revoke Sanctum tokens on success).
- [ ] **Step 3: Run** the focused test → PASS; run `php artisan test` → green; commit backend.

### Task 2: Backend edge cases

**Files:**
- Modify: `tests/Feature/PasswordResetTest.php`

- [ ] **Step 1: Write failing tests** for: unknown email (200, no notification, no token row), six requests → 429 on the seventh, valid token resets the password (Hash::check) and deletes token + old Sanctum tokens, invalid token → 422, expired token via `travel(61)` → 422. Run focused test → FAIL.
- [ ] **Step 2: Implement** only if the controller fails a case (map broker status constants to JSON). Re-run focused test → PASS, full backend suite → green; commit backend.

### Task 3: Frontend pages and route registration

**Files:**
- Create: `src/forgot-password.html`, `src/reset-password.html`, `src/assets/js/reset.js`
- Modify: `src/index.html`, `src/create-account.html`, `vite.config.js`, `scripts/build.js`, `tests/site-integrity.test.js`

**Interfaces:**
- Consumes: `window.HEZRON_API`, `toast()` from `app.js`.
- Produces: `/forgot-password.html` and `/reset-password.html?token=…&email=…`.

- [ ] **Step 1: Write failing e2e assertions** in `tests/e2e/login.spec.js`: the Forgot link points to `forgot-password.html`, forgot form posts the email and shows the generic message, reset form prefills token/email from the query string and posts the right payload, success toast appears and URL stays on the reset page. Run focused e2e → FAIL (pages missing).
- [ ] **Step 2: Implement** — clone the auth skeleton into both pages (no tabs, no `data-auth`, unique ids `#frEmail`, `#rsEmail`, `#rsToken`, `#rsPw`, `#rsPw2`); add `reset.js` with validation, POSTs, `toast()` feedback and generic messages; replace both dead M1 links; register both pages in `vite.config.js` and `scripts/build.js`; bump `site-integrity.test.js` route count 13 → 15.
- [ ] **Step 3: Run** focused e2e → PASS; front half of gate (`npm run check`, `npm run audit:site`) → green.

### Task 4: Frontend gate and snapshots

**Files:**
- Modify: `tests/e2e/routes.spec.js`, `tests/e2e/visual.spec.js`

- [ ] **Step 1: Add** both routes to the overflow and visual specs; run `npx playwright test tests/e2e/visual.spec.js --grep "forgot|reset" --update-snapshots` to create 4 baselines.
- [ ] **Step 2: Run** the full gate: `npm run check`, `npx playwright test`, `npm run audit:site`, plus backend `php artisan test` → all green.
- [ ] **Step 3: Record** — tick M1 in `BACKLOG.md` as manual-complete, write a run log, commit frontend separately.

## Execution Handoff

Native inline execution (operator said "Implement it"). Fresh-context whole-branch review at the end; Critical/Important findings get one fix pass with RED→GREEN tests, Minor findings are ledged and reported.
