# M4 email verification — design spec

**Date:** 2026-11-28
**Status:** approved by operator at design briefing

## Intent

Enforce email verification for new accounts without locking out the two
existing local accounts. Reuse the log mailer and SPA-link pattern from M1.

## Backend (`hezron-api`)

- `User` implements `MustVerifyEmail`; registration sends the stock
  `VerifyEmail` notification.
- `VerifyEmail::createUrlUsing` in `AppServiceProvider` builds a signed SPA URL
  `FRONTEND_URL/verify-email.html?id=…&hash=…&expires=…&signature=…` with HMAC
  over the URL using `app.key`.
- New `EnsureEmailIsVerified` middleware returns 403 JSON
  `{"message":"Email not verified.","verified":false}` for API requests; the
  stock `verified` alias would redirect to a missing named route.
- Apply middleware to the `auth:sanctum` group but exempt `/api/user`,
  `/api/logout`, `/api/email/verify` and `/api/email/resend-verification`.
- `POST /api/email/verify` validates the signature, expiry, user id and email
  hash, then stamps `email_verified_at`. Invalid/expired → 422.
- `POST /api/email/resend-verification` requires auth + `throttle:6,1`, sends
  the notification only when unverified, always returns a generic 200.
- A data migration marks all existing users verified at deploy time so nobody
  is locked out; new accounts start unverified.
- Feature tests: unverified blocked on a gated route, verified allowed, valid
  and invalid signed links, expired link, resend generic response + throttle,
  existing users grandfathered.

## Frontend (`WorkoutTracker`)

- New `verify-email.html` (auth layout, no tabs) reads the signed query string
  and POSTs it to `/api/email/verify`; success links to sign-in, failure shows
  a toast.
- `auth.js`: after signup with `email_verified_at === null`, toast "Check your
  email to verify your account" before the normal redirect.
- Profile gets an "Unverified — resend email" button calling the resend
  endpoint; hidden when verified.
- Register both new route names in `vite.config.js` / `scripts/build.js`;
  update route-count test; add e2e stubs and visual snapshots.

## Verification

Backend `php artisan test`; frontend `npm run check`, `npx playwright test`,
`npm run audit:site`. Commit backend and frontend separately.
