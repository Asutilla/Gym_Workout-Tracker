# The loop brief

This file **is** the loop. The automation is only a scheduler that reads it, so
losing the scheduler costs nothing: any session can recreate it from the bottom
of this file, and any session can run the loop by hand.

Read `STATE.md` and `BACKLOG.md` before anything else. The backlog, not the chat
transcript, is the source of truth.

---

## STEP 0 — RECOVER (always, before touching anything)

1. `git status --porcelain` in **both** repos.
2. Dirty tree while `STATE.md` says `In progress: —` → a previous run was cut.
   Check `docs/automation/runs/` for a log covering that work.
   - Log exists and the gate is green → finish it: record, commit, continue.
   - No log, or the gate is red → `git checkout -- .` in the dirty repo and
     retake the item from a clean tree.
3. `STATE.md` names an item in `In progress` → same rule.
4. Never resume by guessing what the last run meant. The files say it.

## STEP 1 — GATE

From `C:\Users\ADMIN\Vs Code\WorkoutTracker`:

```
npm run check
npx playwright test
```

From `C:\laragon\www\hezron-api`:

```
C:\laragon\bin\php\php-8.3.16-Win32-vs16-x64\php.exe artisan test
```

Expected: 24 unit checks + build, 48 browser tests, 5 backend tests. Record the counts.

## STEP 2 — REPAIR (only if the gate is red)

Fix the single failing check, re-run the gate, at most 3 attempts. Never delete
or weaken a test to make it pass. Still red, or the fix needs the auth contract,
the DB schema or the design system changed → append an `ESCALATIONS.md` row, bump
`Consecutive red runs`, stop. Two red runs in a row → set `Loop status: paused`.

## STEP 3 — ADVANCE (only if the gate is green)

Take the first unchecked `[auto]` item in `BACKLOG.md` and implement it fully.
Re-run the whole gate. Red → `git checkout -- .` in the affected repo, escalate
the item, stop.

Never implement an item that touches the auth contract, the DB schema or the
design system, and never one whose logic spans more than 4 files. Mechanical
repetition across pages is fine. Those items go to `ESCALATIONS.md`; take the next.

## STEP 4 — RECORD AND COMMIT

- Tick the item in `BACKLOG.md` with the run id.
- Update `STATE.md`: runs completed, last run, gate counts, current item, next item,
  `In progress: —`.
- Write `docs/automation/runs/<YYYY-MM-DD-HHmm>.md`: item id, files changed, gate
  counts before/after, anything a human must know. Max 15 lines.
- Commit in each repo you touched, separately:
  `git add -A && git commit -m "loop: <item id> <short title>"`.

Set `In progress: <item>` **before** starting work, so a cut is unambiguous.

## HARD RULES

- Never edit `.env`, `vendor/`, `node_modules/` or `dist/` by hand; `npm run check` owns `dist/`.
- No destructive artisan commands (`migrate:fresh`, `db:wipe`, `migrate:rollback` on the real DB).
- No new dependencies. No changes to the API contract.
- Never print or change the admin password.
- Never touch files outside the two project paths. Never kill the dev servers on 8000 or 5173.
- Auto queue empty → `Loop status: complete`, then stop.

## Recreating the scheduler

The previous scheduler was deleted by the host, not by the loop. Recreate it with:

```
tools.automation.create({
  name: "WorkoutTracker self-heal",
  trigger: { type: "every", every: "3 hours" },
  expires: "in 3 days",
  action: {
    type: "prompt",
    to: { subagent: "general" },
    prompt: "Execute one run of the WorkoutTracker self-heal loop. Read C:\\Users\\ADMIN\\Vs Code\\WorkoutTracker\\docs\\automation\\LOOP.md and follow it exactly, starting at STEP 0. Report nothing back; write docs/automation/runs/ and commit as the brief says."
  }
})
```

Targeting a subagent instead of a chat session is deliberate: the scheduler must
survive the operator's session being closed or cut.
