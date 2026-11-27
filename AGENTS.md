# Workflow resume — WorkoutTracker

## `NEXT` = resume the self-heal loop from the cutoff

Any message containing `NEXT` (case-insensitive) — including `NEXT A`, `NEXT A9`
and `NEXT A%` — means: **resume the WorkoutTracker self-heal loop from the exact
point where it last cut off.** Run it immediately. There is no scheduler and no
timer; the message itself is the trigger. A number after `A` is only a hint —
the queue and `STATE.md` decide where to start, so an interrupted item is always
finished before a new one is taken.

The chat transcript is **not** memory. These files are, in this order:

1. `docs/automation/STATE.md` — where things stand and the recovery protocol
2. `docs/automation/BACKLOG.md` — the ordered queue; take the first unchecked
   `[auto]` item
3. `docs/automation/runs/` — logs of finished runs
4. `docs/automation/ESCALATIONS.md` — items a human must handle

Procedure — do it, don't ask:

1. Read those files, then run `git status --porcelain` in **both** repos
   (`C:\Users\ADMIN\Vs Code\WorkoutTracker` and `C:\laragon\www\hezron-api`).
2. Follow `docs/automation/LOOP.md` STEP 0 recovery exactly. Dirty tree with
   `In progress: —` → look for a run log; gate green → finish and commit the
   interrupted work, otherwise revert and retake. Set `In progress: <item>`
   **before** touching code.
3. Run the whole gate (LOOP.md STEP 1: `npm run check`, `npx playwright test`,
   backend `artisan test`, `npm run audit:site`). Advance only on green.
4. Do **one** item: implement, re-run the whole gate, then STEP 4 — tick
   `BACKLOG.md`, update `STATE.md`, write `docs/automation/runs/<timestamp>.md`,
   and commit in each repo you touched.
5. Auto queue empty → set `Loop status: complete`, report and stop. Never
   implement `[manual]` items M1–M5.

Never guess where we left off. If the files and the working trees disagree,
STEP 0 decides; if it is still ambiguous, stop and say so.
