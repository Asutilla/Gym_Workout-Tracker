# Automation state

Written by every run of `WorkoutTracker self-heal`. This is the loop's memory
across fresh contexts — keep it short and current.

## Where things stand

| Field | Value |
| --- | --- |
| Loop status | complete |
| Runs completed | 17 |
| Last run | 2026-11-27 18:41 (run 17, A17) |
| Gate | green — unit 32/32 · backend 6/6 · e2e 80/80 · audit ok (post-review) |
| Current item | — |
| Next item | — (auto queue empty; manual items remain) |
| In progress | — |
| Consecutive red runs | 0 |

## Recovery protocol — read this first if a run was interrupted

A run can be cut mid-turn: rate limit, closed terminal, free-plan quota, machine
asleep. Nothing is lost, because every run writes here before it touches code.

1. `git status --porcelain` in **both** repos (`WorkoutTracker`, `hezron-api`).
2. Dirty tree and the table above says `In progress: —` → the previous run died
   before recording. Run `git checkout -- .` in the dirty repo(s) and take the
   `Next item` again from a clean tree.
3. `In progress` names an item → look for that run's log in `docs/automation/runs/`.
   No log → revert and retake the item. Log present → it finished, just clear the field.
4. Run the gate (below). Green → continue at `Next item`. Red → repair first.
5. Never resume from memory or from the chat transcript. The backlog and this file
   are the source of truth.

## Gate commands

Run from the frontend root unless noted.

1. `npm run check` — 24 unit checks + static build into `dist/`
2. `cd C:\laragon\www\hezron-api` then `C:\laragon\bin\php\php-8.3.16-Win32-vs16-x64\php.exe artisan test` — 5 feature tests on in-memory sqlite
3. `npx playwright test` — 48 browser tests (routes + visual, desktop + mobile); starts its own Vite server on 4173

## Restarting by hand (no automation needed)

```
cd "C:\Users\ADMIN\Vs Code\WorkoutTracker"
npm run check
cd C:\laragon\www\hezron-api && C:\laragon\bin\php\php-8.3.16-Win32-vs16-x64\php.exe artisan test
cd "C:\Users\ADMIN\Vs Code\WorkoutTracker" && npx playwright test
```

Then take the first unchecked `[auto]` item in `BACKLOG.md` and follow the loop's
four steps. Nothing else is required — the automation is a convenience, not the
only way to advance the queue.

## Standing facts

- Trigger: no scheduler. Say `NEXT` (or `NEXT A9`) in chat to resume from the cutoff; the rule is in the project-root `AGENTS.md`, the procedure in `LOOP.md`.
- Memory across a credit/context cut: `STATE.md`, `BACKLOG.md` and `runs/` only — never the chat transcript.
- Frontend: `C:\Users\ADMIN\Vs Code\WorkoutTracker` — Vite dev server on 5173, `npm run build` is a verbatim copy into `dist/` (gitignored). Git repo, branch `main`.
- Backend: `C:\laragon\www\hezron-api` — Laravel 12 + Sanctum, MySQL `hezron_ascension`. Git repo, branch `main`. Commit there separately from the frontend.
- Dev servers are usually already running on 8000 and 5173. Never kill them.
- Admin account: `admin@hezron.local` (role `admin`). Password is set by the operator; if it is lost, reset it with:
  `php artisan tinker --execute "App\Models\User::where('email','admin@hezron.local')->update(['password'=>'<new>']);"`
  (the `User` model casts `password => hashed`, so pass plain text). Never print the password in a run log.
- Users in the database: `admin@hezron.local` (admin), `temp@gmail.com` (user).
