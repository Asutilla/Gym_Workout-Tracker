# Automation state

Written by every run of `WorkoutTracker self-heal`. This is the loop's memory
across fresh contexts — keep it short and current.

| Field | Value |
| --- | --- |
| Loop status | running |
| Runs completed | 1 |
| Last run | 2026-11-25 19:36 (dry run, operator) |
| Gate | green — check 24/24 · backend 5/5 · e2e 48/48 |
| Current item | A1 (done) |
| Next item | A2 |
| Consecutive red runs | 0 |

## Gate commands

Run from the frontend root unless noted.

1. `npm run check` — 24 unit checks + static build into `dist/`
2. `cd C:\laragon\www\hezron-api` then `C:\laragon\bin\php\php-8.3.16-Win32-vs16-x64\php.exe artisan test` — 5 feature tests on in-memory sqlite
3. `npx playwright test` — 20 browser routes; starts its own Vite server on 4173

## Standing facts

- Frontend: `C:\Users\ADMIN\Vs Code\WorkoutTracker` — Vite dev server on 5173, `npm run build` is a verbatim copy into `dist/` (gitignored). Git repo, branch `main`.
- Backend: `C:\laragon\www\hezron-api` — Laravel 12 + Sanctum, MySQL `hezron_ascension`. Git repo, branch `main`. Commit there separately from the frontend.
- Dev servers are usually already running on 8000 and 5173. Never kill them.
- Admin account: `admin@hezron.local` (role `admin`). Never print or change its password.
- Users in the database: `admin@hezron.local` (admin), `temp@gmail.com` (user).
