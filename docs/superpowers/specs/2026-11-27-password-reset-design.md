# M1 password reset — design spec

**Date:** 2026-11-27
**Status:** awaiting review
**Item:** M1 `[manual]` in `docs/automation/BACKLOG.md` — taken manually at the operator's request, outside the auto loop.

## 1. Intent

The `Forgot password?` links on `index.html` and `create-account.html` are
inert (`href="#"` + `data-pending="M1"`). Ship a real reset flow: request a
link by email, open a tokenised SPA page, set a new password.

Operator decisions:

| Question | Decision |
| --- | --- |
| Mail delivery | Log driver locally (`MAIL_MAILER=log` already set); `array` in tests; production can switch via env |
| Email enumeration | Unknown address returns the same generic success as a known one |
| Broker | Laravel's built-in `users` broker, 60-minute expiry, 60s throttle (already configured) |
| SPA URL | New `app.frontend_url` config, default `http://127.0.0.1:5173`, no `.env` edit |

## 2. Scope

**In scope:** two guest API endpoints, one frontend URL for the reset link, two
pages that match the existing auth design, replacing the dead links, tests on
both sides, route registration.

**Out of scope:** email verification (M4), Sanctum lifetime changes (M3), admin
CRUD (M2), legal copy (M5), design-system changes, new dependencies, database
migrations (the `password_reset_tokens` table already exists).

## 3. Backend (`C:\laragon\www\hezron-api`)

### 3.1 Routes — `routes/api.php`

Add before the `auth:sanctum` group:

- `POST /api/forgot-password` → `PasswordResetController@forgotPassword`,
  middleware `throttle:6,1`.
- `POST /api/reset-password` → `PasswordResetController@resetPassword`,
  middleware `throttle:6,1`.

Both stay outside `auth:sanctum`. CORS already covers `api/*`; `api` routes
are CSRF-exempt. No `config/cors.php` change.

### 3.2 Controller — new `app/Http/Controllers/Api/PasswordResetController.php`

- `forgotPassword(Request $request)`: validate `email` required|email; call
  `Password::broker()->sendResetLink(['email' => ...])`; return
  `200 {"message": "If that account exists, a reset link has been sent."}`
  for `RESET_LINK_SENT` **and** `INVALID_USER`; `429` with that message for
  `RESET_THROTTLED`.
- `resetPassword(Request $request)`: validate `token` required|string,
  `email` required|email, `password` required|string|min:8|confirmed; call
  `Password::broker()->reset($credentials, callback)`. The callback does
  `$user->forceFill(['password' => $password])->save(); $user->tokens()->delete();`
  (the `password => hashed` cast hashes it; existing Sanctum tokens die).
  `PASSWORD_RESET` → `200 {"message": "Password reset."}`; `INVALID_TOKEN` or
  `INVALID_USER` → `422 {"message": "..."}`. No translation files exist, so
  map broker status constants to our own English strings.

### 3.3 SPA reset URL — `app/Providers/AppServiceProvider.php`

In `boot()`:

```
ResetPassword::createUrlUsing(fn ($user, $token) =>
  rtrim(config('app.frontend_url'), '/') . '/reset-password?token=' . $token
  . '&email=' . rawurlencode($user->email));
```

This uses the stock `Illuminate\Auth\Notifications\ResetPassword` mail, which
would otherwise call a non-existent named `password.reset` route. Add
`'frontend_url' => env('FRONTEND_URL', 'http://127.0.0.1:5173')` to
`config/app.php`. Do not edit `.env` or `.env.example`.

No change to `User` (already `CanResetPassword` + `Notifiable`). No migration.

### 3.4 Tests — new `tests/Feature/PasswordResetTest.php`

`namespace Tests\Feature`, `use RefreshDatabase`, `Notification::fake()`,
`postJson()`. Cover:

1. Known email → 200, notification sent to that user, hashed token row exists.
2. Unknown email → 200, no notification, no token row.
3. Six requests in a minute → 7th is 429 (broker throttle and/or route throttle).
4. Valid token → 200, password changed (Hash::check), token row deleted, old
   Sanctum tokens removed, other users' tokens untouched.
5. Invalid token → 422, password unchanged.
6. Expired token (`travel(61)`) → 422.

## 4. Frontend (`C:\Users\ADMIN\Vs Code\WorkoutTracker`)

### 4.1 Pages

New `src/forgot-password.html` and `src/reset-password.html`, cloned from the
auth page skeleton: `data-stage="auth"`, `assets/js/config.js` in `<head>`,
`main.css` + `shared.css` + `pages/auth.css`, the same `.auth__art` hero and
`.auth__panel` form layout, `data-integrity.js`/`app.js` + new `reset.js` at
the end. **No `.auth__tabs`** — `auth.js::initTabs()` rewrites the URL to
`index.html`/`create-account.html`. Do not use `form[data-auth]`, because
`auth.js::initAuthForms()` assumes `#siEmail`/`#siPw` and a `[data-submit]`.

- Forgot page: `#frEmail`, submit → `POST {HEZRON_API}/api/forgot-password`;
  always show the generic success message.
- Reset page: `#rsEmail`, `#rsToken`, `#rsPw`, `#rsPw2`; prefill `token` and
  `email` from the query string; submit → `POST {HEZRON_API}/api/reset-password`;
  on success show a toast and link to `index.html` after a short delay.
- Reuse `app.js`'s `toast`, `$`, `$$`, `esc`, and the existing field/error CSS
  (`.field`, `.field__err`, `.input-wrap`). No new CSS file.

### 4.2 Dead links

Replace `data-pending="M1"` + `onclick="return false"` with
`href="forgot-password.html"` at `src/index.html:90` and
`src/create-account.html:79`. Leave `data-pending="M5"` links alone.

### 4.3 Registration

Add both page names to `vite.config.js` `pages` and `scripts/build.js`
copy list. `tests/site-integrity.test.js` route count 13 → 15. Do **not** add
them to `tests/precision-cockpit.test.js`'s hard-coded 11-stage list — auth
pages are already exempt from its shared.css rule. Add both to
`tests/e2e/routes.spec.js` overflow smoke list and `tests/e2e/visual.spec.js`
(4 new snapshots: 2 pages × desktop/mobile).

### 4.4 E2E — extend `tests/e2e/login.spec.js`

Stub `POST /api/forgot-password` and `/api/reset-password` with the same
`page.route(API, ...)` pattern. Assert: forgot form posts the email and shows
the generic message; reset form prefills token/email from the URL, validates
matching passwords, posts the right payload, and shows the success toast.
Also assert the Forgot password link now points at the new page.

## 5. Verification

Backend: `php artisan test` (6 → 12 tests). Frontend: `npm run check`,
`npx playwright test` (84 → ~90), `npm run audit:site` (dead M1 controls gone;
new routes in `src/` and `dist/`; no hardcoded API origin outside `config.js`).
Each side commits separately: backend `feat: real password reset endpoints`,
frontend `feat: password reset pages`.

## 6. Risks

| Risk | Mitigation |
| --- | --- |
| Stock notification hits missing `password.reset` route | `ResetPassword::createUrlUsing` in `AppServiceProvider`; feature test asserts the notification URL points at the SPA |
| Account enumeration via forgot endpoint | Identical response for known and unknown addresses |
| Token reuse | Broker deletes the token on success; feature test asserts deletion |
| Existing sessions stay valid after reset | Reset callback deletes the user's Sanctum tokens |
| New pages hijacked by `initTabs()` | No `.auth__tabs` markup; e2e asserts URL stays on the reset page |
| Route/build list drift | Register in all three lists; audit and site-integrity test fail loudly |
