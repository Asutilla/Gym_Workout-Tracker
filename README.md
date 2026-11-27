# Hezron Ascension — WorkoutTracker

A static, multi-page workout tracker (Vite + vanilla JS) paired with a small
Laravel 12 / Sanctum API. The frontend owns the UI; the backend owns accounts,
tokens and the exercise-library endpoints. They are two separate Git repos —
commit in each one independently.

## The two projects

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

## Gate

Run from the frontend root unless noted. All checks must pass before advancing
the automation backlog:

```
npm run check
npx playwright test
cd C:\laragon\www\hezron-api && C:\laragon\bin\php\php-8.3.16-Win32-vs16-x64\php.exe artisan test
npm run audit:site
```

- `npm run check` — 24 Node unit checks, then a verbatim copy of `src/` into
  `dist/`. It owns `dist/`; never edit that folder by hand.
- `npx playwright test` — 54 browser tests (routes, visual snapshots, workout
  flow and session regression) across desktop and mobile. Starts its own Vite
  server on 4173, so no running dev server is required.
- backend — 6 PHPUnit feature tests on in-memory SQLite; no real DB writes.
- `npm run audit:site` — every Vite route exists in `src/` and `dist/`, local
  assets resolve, no `<img>` without `alt`, no API host literal in `dist/`, and
  no dead `href="#"` control.

Expected green: **24/24 unit · 6/6 backend · 54/54 browser · audit ok**.
`.github/workflows/quality.yml` runs the same steps on push and pull request.

## Bootstrap the admin account

`admin@hezron.local` (role `admin`) already exists in `hezron_ascension`. The
password is operator-set; if it is lost, reset it without printing it:

```
cd C:\laragon\www\hezron-api
C:\laragon\bin\php\php-8.3.16-Win32-vs16-x64\php.exe artisan tinker --execute "App\Models\User::where('email','admin@hezron.local')->update(['password'=>'<new-password>']);"
```

The `User` model casts `password => hashed`, so pass plain text. The other test
account is `temp@gmail.com` (user).

## Layout

```
WorkoutTracker/                      # frontend repo
├─ src/                              # Vite root: 11 HTML pages + assets/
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

## Automation

`docs/automation/LOOP.md` is the source of truth for the `WorkoutTracker
self-heal` loop. There is no scheduler: say `NEXT` in chat (`NEXT A9` also
works) and the agent resumes from the exact cutoff point. The rule lives in the
project-root `AGENTS.md`, so it survives a credit or context cut — the chat
transcript is not memory. `STATE.md` holds the last run and the recovery
protocol; `BACKLOG.md` holds the queue; `runs/` holds a short log per run;
`ESCALATIONS.md` holds items a human must handle. Each trigger does one
unchecked `[auto]` item, only when the gate is green.
