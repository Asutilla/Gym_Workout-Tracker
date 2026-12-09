# Hezron Ascension — Workout Tracker

Hezron Ascension builds workouts around the equipment you have and the muscles
you want to train. Log sets as you go, use the automatic rest timer, and revisit
past sessions from your workout history. You can start as a guest without an
account.

![Hezron Ascension dashboard showing the Build a Workout button and interactive muscle map](tests/e2e/visual.spec.js-snapshots/home-desktop-desktop-win32.png)

## Quick start

With Node.js 22.12 or later, run these commands from the repository root:

```sh
npm ci
npm run dev
```

Open [127.0.0.1:5173](http://127.0.0.1:5173) and choose **Continue as guest**.

1. Select the equipment you have and the muscles you want to train.
2. Review the generated routine and start your workout.
3. Log a set to start the rest timer. Finish the workout to save it to your
   history in this browser.

Guest mode uses the bundled exercise catalog and runs without the backend.
YouTube exercise tutorials require an internet connection.

## Build and deploy

Run `npm run build` to generate the static site in `dist/`.

For a public demo with accounts, set `src/assets/js/config.js` to a reachable
HTTPS API before building. Allow the deployed frontend origin in Laravel's
`config/cors.php`, set `FRONTEND_URL` and `APP_URL` to the public URLs, and
configure the mailer for verification and password reset. On static hosting,
serve `/reset-password` from `reset-password.html` so emailed links resolve.

## The two projects

This repository contains the Vite and vanilla JavaScript frontend. The Laravel
12 / Sanctum API lives in a separate repository and handles accounts, tokens,
and exercise-library endpoints. The paths below are for the local Windows
workspace.

| | Frontend | Backend |
| --- | --- | --- |
| Path | `C:\Users\ADMIN\Vs Code\WorkoutTracker` | `C:\laragon\www\hezron-api` |
| Stack | Vite 7, plain JS/CSS, no framework | Laravel 12, Sanctum, MySQL `hezron_ascension` |
| Dev URL | `http://127.0.0.1:5173` (Vite, MPA) | `http://127.0.0.1:8000` (`artisan serve`) |
| Branch | `main` | `main` |

The frontend reads the API base from `src/assets/js/config.js`
(`window.HEZRON_API`), loaded in `<head>` of every page before any other script.
Dev servers are normally already up on 8000 and 5173 — don't kill them.

To start by hand:

```
cd "C:\Users\ADMIN\Vs Code\WorkoutTracker"
npm ci
npm run dev                 # http://127.0.0.1:5173

cd C:\laragon\www\hezron-api
C:\laragon\bin\php\php-8.3.16-Win32-vs16-x64\php.exe artisan serve --host=127.0.0.1 --port=8000
```

`Hezron.code-workspace` → `.vscode/tasks.json` exposes `Laravel: Serve`,
`Laravel: Migrate`, `Laravel: Migration Status` and `Laravel: Route List`. They
all use the PHP 8.3 binary above with the backend as their working directory,
so prefer them over typing the full command.

## Quality checks

Run from the frontend root unless noted. All checks must pass before advancing
the automation backlog:

```sh
npm run check
npx playwright install chromium
npm run test:e2e
npm run audit:site
```

Run `php artisan test` separately from the Laravel repository.

- `npm run check` — Node unit checks, then a verbatim copy of `src/` into
  `dist/`. It owns `dist/`; never edit that folder by hand.
- `npm run test:e2e` — browser tests (routes, visual snapshots, workout
  flow and session regression) across desktop and mobile. Starts its own Vite
  server on 4173, so no running dev server is required.
- backend — PHPUnit feature tests on in-memory SQLite.
- `npm run audit:site` — every Vite route exists in `src/` and `dist/`, local
  assets resolve, no `<img>` without `alt`, no API host literal in `dist/`, and
  no dead `href="#"` control.

`.github/workflows/quality.yml` runs the frontend checks on push and pull request.

## Bootstrap the admin account

The local admin signs in as `admin`. Admin accounts are stored in `admins`.
To set the password for an existing local admin, open Laravel Tinker and update
the account through the `Admin` model:

```
cd C:\laragon\www\hezron-api
C:\laragon\bin\php\php-8.3.16-Win32-vs16-x64\php.exe artisan tinker
App\Models\Admin::where('email', 'admin')->firstOrFail()->update(['password' => '<new-password>']);
```

The `Admin` model hashes the password before storing it.

## Layout

```
WorkoutTracker/                      # frontend repo
├─ src/                              # Vite root: HTML pages and assets
│  └─ assets/js/config.js            # single source for the API base URL
├─ scripts/                          # build.js, check.js, audit-site.js, release.js
├─ tests/                            # Node unit tests + e2e/ (Playwright)
├─ docs/automation/                  # LOOP.md, BACKLOG.md, STATE.md, runs/
├─ .vscode/tasks.json                # Laravel helper tasks
├─ playwright.config.js              # desktop + mobile, server on 4173
└─ vite.config.js                    # MPA entries, dev server on 5173

hezron-api/                          # backend repo, separate commit
├─ routes/api.php                    # /api/login, /api/register, /api/user, /api/admin/*
├─ app/                              # models, controllers, middleware
├─ database/                         # migrations, factories, seeders
└─ tests/Feature/                    # PHPUnit feature tests
```

## Design contract

`DESIGN.md` records the colour/type tokens, component rules, accessibility
requirements and motion policy. New UI should follow it rather than introducing
one-off colours or layout patterns.

## Automation

`docs/automation/LOOP.md` is the source of truth for the `WorkoutTracker
self-heal` loop. There is no scheduler: say `NEXT` in chat (`NEXT A9` also
works) and the agent resumes from the exact cutoff point. The rule lives in the
project-root `AGENTS.md`, so it survives a credit or context cut — the chat
transcript is not memory. `STATE.md` holds the last run and the recovery
protocol; `BACKLOG.md` holds the queue; `runs/` holds a short log per run;
`ESCALATIONS.md` holds items a human must handle. Each trigger does one
unchecked `[auto]` item, only when the gate is green.
