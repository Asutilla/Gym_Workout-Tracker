# M4 Email Verification Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enforce verified email for new accounts while grandfathering existing ones, with a signed SPA verification link and resend control.

**Tech Stack:** Laravel 13 + Sanctum, Vite vanilla JS + Playwright.

**Spec:** `docs/superpowers/specs/2026-11-28-email-verification-design.md`

## Global Constraints

- Never edit `.env`, `vendor/`, `node_modules/`, `dist/` by hand. No new dependencies.
- No destructive migrations; the data migration only stamps `email_verified_at` for existing rows.
- API responses stay JSON; no named `verification.notice` route.
- Commit backend and frontend separately.

## Review Focus

- Unverified account cannot reach gated endpoints but can read `/api/user`, logout and verify.
- Signed URL cannot be forged or replayed after expiry.
- Existing accounts are verified; new accounts are not.
- Resend does not reveal whether an email exists (auth required, generic response).

---

### Task 1: Backend verification flow

**Files:** `app/Models/User.php`, `app/Providers/AppServiceProvider.php`,
`app/Http/Middleware/EnsureEmailIsVerified.php`, `bootstrap/app.php`,
`app/Http/Controllers/Api/EmailVerificationController.php`, `routes/api.php`,
migration, `tests/Feature/EmailVerificationTest.php`.

- [ ] **Step 1: Write failing tests** for unverified blocked / verified allowed, valid and invalid signed links, expired link, resend generic + throttle, and existing users grandfathered. Run `php artisan test --filter=EmailVerificationTest` → FAIL.
- [ ] **Step 2: Implement** MustVerifyEmail, signed URL callback, JSON middleware + alias, controller endpoints, data migration, routes.
- [ ] **Step 3: Run** focused test → PASS; full backend gate → green; commit backend.

### Task 2: Frontend verification UI

**Files:** `src/verify-email.html`, `src/assets/js/verify-email.js`, `src/assets/js/auth.js`, `src/assets/js/records.js`, `vite.config.js`, `scripts/build.js`, tests.

- [ ] **Step 1: Write failing e2e assertions**: verification page posts the signed query, success link works, invalid link shows an error, signup toast, profile resend button visible only when unverified.
- [ ] **Step 2: Implement** page + script, auth toast, profile resend control, route registration.
- [ ] **Step 3: Run** full gate both repos → green; tick M4, write run log, commit frontend.

## Execution Handoff

Native inline execution (operator said "take M4"). Final whole-branch review of both repos with RED→GREEN fix pass for Critical/Important findings.
