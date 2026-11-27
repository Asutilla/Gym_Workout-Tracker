/* ============================================================
   HEZRON ASCENSION — live tracker (stage 04) + summary (stage 05)
   ============================================================ */

let TICK = null;

function say(msg) {
  const n = $('#srLive');
  if (n) n.textContent = msg;
}

function prKey(name) {
  const raw = String(name || '').trim().toLowerCase();
  const hit = Object.values(EX_BY_ID).find(e =>
    e.name.toLowerCase() === raw || String(e.short || '').toLowerCase() === raw);
  return hit?.id || raw;
}

function initTracker() {
  const host = $('#lkBody');
  if (!host) return;

  // Landing here with a routine but no running session (e.g. via the nav)
  // starts tracking instead of bouncing away — the bounce read as "broken".
  if (!S.live) {
    if (S.routine?.length) {
      S.live = startLive(S.routine);
      S.live.title = routineTitle();
      persist('live');
    } else { location.replace('routine.html'); return; }
  }
  const L = S.live;
  L.phase = globalThis.WorkoutData?.hydratePhase?.(L) ?? 'ready';
  if (!L.entries.length) {
    L.entries = L.routine.map(ex => ({ id: ex.id, sets: ex.sets.map(s => ({ ...s })) }));
  }
  // Legacy sets only carry `done`; give them an explicit status so the phase
  // machine has one source of truth after a reload.
  for (const entry of L.entries) {
    for (const set of entry.sets) {
      if (!set.status) set.status = set.done ? 'done' : 'pending';
    }
  }
  if (L.exIdx == null) L.exIdx = 0;
  if (L.setIdx == null) L.setIdx = 0;
  if (typeof L.elapsed !== 'number') L.elapsed = 0;
  if (typeof L.restLeft !== 'number') L.restLeft = 0;
  // The 1s tick is deliberately not persisted; derive the remaining time from
  // the wall-clock deadline so a reload resumes the countdown instead of
  // silently restarting it.
  if (L.resting && L.restEndsAt) L.restLeft = Math.max(0, Math.ceil((L.restEndsAt - Date.now()) / 1000));

  const cur = () => L.entries[L.exIdx];
  // Entries carry { id, sets }; rest intervals live on the routine spec, so
  // resolve them by id rather than reading a property the entry doesn't have.
  const restOf = entry => (L.routine.find(r => r.id === entry.id) || {}).rest ?? 90;
  const totalSets = () => L.entries.reduce((t, e) => t + e.sets.length, 0);
  const doneSets = () => L.entries.reduce((t, e) => t + e.sets.filter(s => s.done).length, 0);

  /* ---------------- render ---------------- */
  const render = () => {
    const e = cur();
    // Corrupt live state (stale ids, emptied entries) must bounce, never
    // crash-loop the page on every load.
    if (!e || !e.sets?.length || !EX_BY_ID[e.id]) { location.replace('routine.html'); return; }
    if (L.setIdx == null || L.setIdx < 0 || L.setIdx >= e.sets.length) {
      const f = e.sets.findIndex(s => !s.done);
      L.setIdx = f < 0 ? 0 : f;
    }
    const ex = EX_BY_ID[e.id];
    const mu = MU_BY_ID[ex.primary];
    const set = e.sets[L.setIdx];

    $('#lkKicker').textContent = `Live workout • Exercise ${L.exIdx + 1} of ${L.entries.length}`;
    $('#lkTitle').textContent = L.title || 'Workout session';
    $('#lkClock').textContent = mmss(L.elapsed);

    // stage progress
    $('#lkSteps').innerHTML = L.entries.map((en, i) => {
      const d = en.sets.filter(s => s.done).length;
      const cls = i < L.exIdx ? 'is-fill' : i === L.exIdx ? 'is-active' : '';
      return `<i class="${cls}" style="${d && i <= L.exIdx ? 'background:linear-gradient(90deg,var(--accent-deep),#ff9b78)' : ''}" title="${esc(EX_BY_ID[en.id].short)}"></i>`;
    }).join('');

    host.innerHTML = `
      <section class="rx-live">
        <div class="rx-live__hd">
          <div>
            <div class="kick">Exercise ${String(L.exIdx + 1).padStart(2, '0')} &nbsp; ${esc(mu.name)} &amp; ${esc(ex.targets[0])}</div>
            <h2>${esc(ex.name)}</h2>
          </div>
          <div class="rx-live__tools">
            <button class="rx__act" data-form>${ICONS.video}<span>Demo</span></button>
            <button class="rx__act rx__act--accent" data-swap>${ICONS.swap}<span>Swap</span></button>
          </div>
        </div>

        <table class="rx-live__sets">
          <thead><tr><th>Set</th><th>Target</th><th>Weight (${S.units === 'kg' ? 'kg' : 'lb'}) &times; reps</th><th style="text-align:right">Status</th></tr></thead>
          <tbody>
            ${e.sets.map((s, i) => `
              <tr class="${s.done ? 'is-done' : ''} ${i === L.setIdx && !s.done ? 'is-active' : ''}">
                <td class="mono">${s.n}</td>
                <td class="target">${fmtWeight(s.weight)} × ${esc(s.reps)}</td>
                <td class="target">${s.done ? `${fmtWeight(s.weight)} × ${esc(s.reps)} reps` : (i === L.setIdx ? 'Active' : 'Upcoming')}</td>
                <td style="text-align:right">
                  ${s.done
                    ? `<button class="chip chip--ok" data-undone="${i}">${ICONS.check} Done</button>`
                    : (i === L.setIdx ? `<span class="chip chip--hot">● Active</span>` : `<span class="chip">Upcoming</span>`)}
                </td>
              </tr>`).join('')}
          </tbody>
        </table>

        ${!set.done ? `
        <div class="set-active ${set.status === 'started' ? 'is-started' : ''}">
          <div class="set-active__hd">
            <span class="t"><i></i>${set.status === 'started' ? 'Set in progress' : 'Set ready'}</span>
            <span class="goal">Target: ${fmtWeight(set.weight)} × ${esc(set.reps)} reps</span>
          </div>
          <div class="stepper">
            <div class="stepper__f">
              <span class="label" style="display:block;margin-bottom:7px">Weight (${S.units === 'kg' ? 'kg' : 'lb'})</span>
              <div class="stepper__ctrl">
                <button data-step="w,-2.5" aria-label="Decrease weight">−</button>
                <input id="wIn" inputmode="decimal" value="${set.weight}" aria-label="Weight">
                <button data-step="w,2.5" aria-label="Increase weight">+</button>
              </div>
            </div>
            <div class="stepper__f">
              <span class="label" style="display:block;margin-bottom:7px">Reps</span>
              <div class="stepper__ctrl">
                <button data-step="r,-1" aria-label="Decrease reps">−</button>
                <input id="rIn" inputmode="numeric" value="${esc(String(set.reps).match(/\d+/)?.[0] || 10)}" aria-label="Reps">
                <button data-step="r,1" aria-label="Increase reps">+</button>
              </div>
            </div>
          </div>
          ${set.status === 'started'
            ? `<button class="btn btn--primary btn--block" data-complete>${ICONS.check} Complete set</button>`
            : `<button class="btn btn--primary btn--block" data-startset>${ICONS.play} Start set</button>`}
        </div>`
        : (L.exIdx < L.entries.length - 1 ? `
        <div class="set-active">
          <div class="set-active__hd">
            <span class="t"><i></i>Exercise complete</span>
            <span class="goal">${doneSets()} / ${totalSets()} sets logged</span>
          </div>
          <button class="btn btn--primary btn--block" data-next>${ICONS.arrow} Next exercise — ${esc(EX_BY_ID[L.entries[L.exIdx + 1].id].short)}</button>
        </div>` : '')}

        <div class="row row-wrap" style="margin-top:14px">
          <button class="btn btn--sm" data-addset>${ICONS.plus} Add set</button>
          <button class="btn btn--sm btn--quiet" data-note>${ICONS.note} Add note</button>
          <span class="spacer"></span>
          <span class="label">${doneSets()} / ${totalSets()} sets logged</span>
        </div>
      </section>

      <section class="rest ${L.resting ? 'is-live' : ''}">
        <div class="rest__hd">
          <span class="chip ${L.resting ? 'chip--accent' : ''}">${L.resting ? 'Rest in progress' : 'Rest timer idle'}</span>
          <span class="mono dim" style="font-size:10px">${ICONS.clock} ${restOf(e)}s programmed</span>
        </div>
        <div class="rest__clock" id="restClock">${mmss(L.restLeft || restOf(e))}</div>
        <div class="rest__state" id="restState">${L.resting ? 'Resting' : (L.restLeft ? 'Paused' : 'Awaiting next set')}</div>
        <div class="rest__ctrls">
          <button class="btn" data-rest="-15">−15s</button>
          <button class="btn" data-rest="30">+30s</button>
          ${!L.resting ? `<button class="btn" data-startrest>Start rest</button>` : ''}
          <button class="btn btn--primary" data-nextset>Next set</button>
        </div>
      </section>

      <section class="up-next">
        <div class="row" style="margin-bottom:6px">
          <span class="label">Up next</span><span class="spacer"></span>
          <span class="label">${L.entries.length - L.exIdx - 1} exercises left</span>
        </div>
        ${L.entries.slice(L.exIdx + 1).map((en, i) => {
          const ee = EX_BY_ID[en.id];
          return `<div class="up-next__row">
            <div><b>${esc(ee.name)}</b><br><span>${en.sets.length} Sets • ${esc(en.sets[0] ? fmtWeight(en.sets[0].weight) : '')}</span></div>
            <span class="chip">Ex ${String(L.exIdx + 2 + i).padStart(2, '0')}</span>
          </div>`;
        }).join('') || `<p class="dim" style="padding:14px 0">Final exercise in sequence.</p>`}
      </section>

      <div class="tracker-note">
        <p>${ICONS.swap} Next: Finish workout &amp; review summary (stage 05)</p>
        <div class="row">
          <button class="btn btn--sm" data-next>${ICONS.arrow} Next exercise</button>
          <button class="btn btn--sm btn--primary" data-finish>${ICONS.flag} Finish workout</button>
        </div>
      </div>`;

    bind(e, set);
    persist('live');
  };

  /* ---------------- interaction ---------------- */
  const bind = (e, set) => {
    $$('[data-step]', host).forEach(b => b.addEventListener('click', () => {
      const [f, d] = b.dataset.step.split(',');
      const delta = parseFloat(d);
      if (f === 'w') {
        const v = clamp(+(+$('#wIn').value || 0) + delta, 0, 500);
        $('#wIn').value = v; set.weight = v;
      } else {
        const v = clamp(+(+$('#rIn').value || 0) + delta, 0, 200);
        $('#rIn').value = v; set.reps = v;
      }
      say(delta > 0 ? 'Increased' : 'Decreased');
    }));

    $('#wIn')?.addEventListener('change', ev => { set.weight = Math.max(0, +ev.target.value || 0); });
    $('#rIn')?.addEventListener('change', ev => { set.reps = Math.max(0, +ev.target.value || 0); });

    $('[data-startset]')?.addEventListener('click', () => {
      set.status = 'started';
      set.startedAt = Date.now();
      L.phase = globalThis.WorkoutData?.advancePhase?.(L.phase, 'start') ?? 'setActive';
      say(`Set ${set.n} started`);
      render();
    });

    $('[data-complete]')?.addEventListener('click', () => {
      const weight = parseFloat($('#wIn')?.value);
      const reps = parseInt($('#rIn')?.value, 10);
      set.weight = Number.isFinite(weight) ? Math.max(0, weight) : set.weight;
      set.reps = Number.isFinite(reps) ? Math.max(0, reps) : set.reps;
      set.done = true;
      set.status = 'done';
      set.completedAt = Date.now();
      L.phase = globalThis.WorkoutData?.advancePhase?.(L.phase, 'complete') ?? 'ready';
      const key = globalThis.WorkoutData?.dayKey?.();
      if (key) {
        S.days = globalThis.WorkoutData?.upsertDay?.(S.days, key, {
          setsCompleted: (S.days?.[key]?.setsCompleted || 0) + 1,
        }) ?? (S.days || {});
        persist('days');
      }
      say(`Set ${set.n} logged`);
      toast(`Set ${set.n} logged — ${EX_BY_ID[e.id].short}`);
      render();
    });

    $$('[data-undone]', host).forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.undone;
      e.sets[i].done = false;
      e.sets[i].status = 'pending';
      L.setIdx = i;
      L.phase = 'ready';
      render();
    }));

    $('[data-addset]')?.addEventListener('click', () => {
      const last = e.sets[e.sets.length - 1];
      e.sets.push({ n: e.sets.length + 1, type: 'WORKING', weight: last?.weight ?? 10, reps: last?.reps || '10', done: false, status: 'pending' });
      render(); toast('Set added');
    });

    $('[data-note]')?.addEventListener('click', () => {
      const n = prompt('Training note for this movement:');
      if (n) { e.note = n; persist('live'); toast('Note attached'); }
    });

    // Bound to every Next control (the completion banner adds a second one).
    // The active set always resolves from the NEW entry — reading the old
    // entry's index carried a stale (sometimes out-of-range) set forward.
    const goNext = () => {
      if (L.exIdx < L.entries.length - 1) {
        L.exIdx++;
        const ne = cur();
        L.setIdx = ne.sets.findIndex(s => !s.done);
        if (L.setIdx < 0) L.setIdx = 0;
        endRest(); render(); say(`Exercise ${L.exIdx + 1}`);
      } else { toast('Last exercise — finish the workout'); }
    };
    $$('[data-next]', host).forEach(b => b.addEventListener('click', goNext));

    $('[data-form]')?.addEventListener('click', () => {
      const ex = EX_BY_ID[e.id];
      $('#fmKicker').textContent = `Exercise ${String(L.exIdx + 1).padStart(2, '0')} of ${String(L.entries.length).padStart(2, '0')} • ${MU_BY_ID[ex.primary].name}`;
      $('#fmTitle').textContent = ex.name;
      $('#fmEquip').innerHTML = `${ICONS.dumbbell}Equipment: ${esc(ex.equip.map(q => EQ_BY_ID[q]?.name || q).join(' & '))}`;
      $('#fmCueList').innerHTML =
        cueRow('down', '1. Setup & Solid Anchor', ex.cue) +
        cueRow('down', '2. Controlled Descent', 'Lower the load smoothly over 2–3 seconds until the working muscle is lengthened with control.') +
        cueRow('up', '3. Deliberate Press', 'Drive upward in a subtle inward arc. Squeeze hard at the top without banging the weights together.');
      $('#fmMistakes').innerHTML = `<h4>Common mistakes</h4>${ex.mistakes.map(m => `<div class="mistake">${ICONS.warn}<span>${esc(m)}</span></div>`).join('')}`;
      $('#fmTargets').innerHTML = `<h4 style="font-family:var(--font-mono);font-size:9.5px;letter-spacing:.15em;text-transform:uppercase;color:var(--txt-3);margin-bottom:2px">Muscles targeted</h4>
        <div class="tagset">${ex.targets.map((t, i) => `<span class="chip ${i === 0 ? 'chip--hot' : 'chip--muted'}">${esc(t)}</span>`).join('')}</div>`;
      $('#fmSwap').onclick = () => { closeModal('formModal'); toast('Swap from live session keeps logged sets'); };
      const poster = $('#formModal .video__poster');
      if (poster) {
        poster.style.cursor = 'pointer';
        poster.title = `Watch ${ex.name} form demo on YouTube`;
        poster.onclick = () => { if (!globalThis.HezronDemos?.openDemo?.(ex.id)) window.open(demoUrl(ex.name), '_blank', 'noopener'); };
      }
      openModal('formModal');
    });

    $('[data-swap]')?.addEventListener('click', () => { closeModal('formModal'); toast('Use stage 03 routine view to swap'); location.href = 'routine.html'; });

    const nextSet = () => {
      // Leave rest and move to the next set (or exercise) that still needs work.
      endRest();
      const e = cur();
      const nxt = e.sets.findIndex(s => !s.done);
      if (nxt >= 0) L.setIdx = nxt;
      else if (L.exIdx < L.entries.length - 1) {
        L.exIdx++;
        const following = cur().sets.findIndex(s => !s.done);
        L.setIdx = following >= 0 ? following : 0;
      }
    };

    $('[data-startrest]')?.addEventListener('click', () => {
      startRest(restOf(cur()));
      say('Rest started');
      render();
    });

    $('[data-nextset]')?.addEventListener('click', () => {
      nextSet();
      render();
      toast('Next set ready');
    });

    $$('[data-rest]', host).forEach(b => b.addEventListener('click', () => {
      const v = b.dataset.rest;
      if (v === 'skip') { nextSet(); render(); toast('Rest skipped'); return; }
      const d = +v;
      if (d < 0) L.restLeft = Math.max(0, (L.restLeft || 0) + d);
      else L.restLeft = (L.restLeft || L.restTotal || 60) + d;
      if (!L.resting) {
        L.resting = true;
        L.restTotal = L.restLeft;
        L.phase = globalThis.WorkoutData?.advancePhase?.(L.phase, 'rest') ?? 'resting';
      }
      L.restEndsAt = Date.now() + L.restLeft * 1000;
      render();
    }));

    $('[data-finish]')?.addEventListener('click', finish);
  };

  const cueRow = (ic, title, body) =>
    `<div class="cue"><span class="cue__ic">${ICONS[ic] || ICONS.target}</span><div><b>${title}</b><p>${body}</p></div></div>`;

  /* ---------------- rest clock ---------------- */
  function startRest(sec) {
    L.resting = true;
    L.restTotal = sec;
    L.restLeft = sec;
    L.restEndsAt = Date.now() + sec * 1000;
    L.phase = globalThis.WorkoutData?.advancePhase?.(L.phase, 'rest') ?? 'resting';
  }
  function endRest() {
    L.resting = false;
    L.restLeft = 0;
    L.restTotal = 0;
    L.restEndsAt = 0;
    L.phase = globalThis.WorkoutData?.advancePhase?.(L.phase, 'end') ?? 'ready';
  }

  $('#lkPause')?.addEventListener('click', e => {
    L.paused = !L.paused;
    e.currentTarget.innerHTML = L.paused ? `${ICONS.play}<span>Resume</span>` : `${ICONS.pause}<span>Pause</span>`;
    e.currentTarget.classList.toggle('btn--primary', L.paused);
    toast(L.paused ? 'Session paused' : 'Session resumed');
  });

  $('#lkCancel')?.addEventListener('click', () => {
    if (!confirm('Abort this session? Logged sets are discarded.')) return;
    clearInterval(TICK);
    S.live = null; persist('live');
    location.href = 'routine.html';
  });

  function finish() {
    if (!confirm('Finish this workout and save its results?')) return;
    clearInterval(TICK);
    const session = sessionFromLive({ ...L, entries: L.entries });
    session.duration = Math.max(1, Math.round(session.elapsedSec / 60));

    // Record a PR when the heaviest LOGGED set for a movement exceeds the
    // athlete's best. Both sides are normalised to kg — seeded bests were
    // recorded in pounds and the athlete may train in either standard.
    const ev = session.exercises;
    const newPrs = [];
    ev.forEach(ex => {
      const logged = ex.sets.filter(x => x.done !== false && kgOf(x.weight) > 0);
      if (!logged.length) return;
      const top = logged.reduce((best, x) => kgOf(x.weight) > kgOf(best.weight) ? x : best);
      const key = prKey(ex.name);
      const prior = (S.prs || []).find(p => prKey(p.ex) === key);
      if (!prior || kgOf(top.weight) > kgOf(prior.val)) {
        newPrs.push({ ex: ex.name, muscle: ex.muscle, top });
      }
    });
    if (newPrs.length) {
      let prs = S.prs || [];
      newPrs.forEach(({ ex, muscle, top }) => {
        const key = prKey(ex);
        prs = prs.filter(p => prKey(p.ex) !== key);
        prs.unshift({
          muscle, ex,
          val: fmtWeight(top.weight).toUpperCase(),
          sub: `x ${top.reps} reps`, when: 'Today', delta: 'Logged this session',
        });
      });
      S.prs = prs;
      persist('prs');
      session.prSets = newPrs.map(({ ex, top }) => ({ ex, n: top.n }));
      session.prSet = session.prSets[0];
    }
    session.prs = newPrs.length;

    // Keep the summary's current session and accumulate a real archive.
    S.past = [session, ...(Array.isArray(S.past) ? S.past : [])].slice(0, 30);
    persist('past');
    S.history = session; persist('history');
    const day = globalThis.WorkoutData?.dayKey?.(L.startedAt ? new Date(L.startedAt) : new Date());
    if (day) {
      S.days = globalThis.WorkoutData?.upsertDay?.(S.days, day, { workout: true, sessionStart: true }) ?? (S.days || {});
      persist('days');
    }
    S.live = null; persist('live');
    S.routine = null; persist('routine');
    location.href = 'summary.html';
  }

  /* ---------------- loop ---------------- */
  TICK = setInterval(() => {
    if (L.paused) return;
    L.elapsed++;
    $('#lkClock').textContent = mmss(L.elapsed);
    if (L.resting && L.restLeft > 0) {
      L.restLeft--;
      $('#restClock').textContent = mmss(L.restLeft);
      $('#restState').textContent = L.restLeft === 0 ? 'Rest complete' : 'Resting';
      if (L.restLeft === 0) {
        endRest();
        // advance to the next uncompleted set
        const e = cur();
        const nxt = e.sets.findIndex(s => !s.done);
        if (nxt >= 0) L.setIdx = nxt;
        render();
        toast('Rest complete — next set active');
      }
    }
  }, 1000);

  $('#lkFinishTop')?.addEventListener('click', finish);
  render();
}

/* ============================================================
   SUMMARY (stage 05)
   ============================================================ */
function initSummary() {
  const host = $('#sumBody');
  if (!host) return;
  const s = S.history;
  if (!s || !s.exercises?.length) { location.replace('history.html'); return; }

  // A session is stored in the unit standard used when it was logged; convert
  // if the athlete switched units before reopening the summary.
  const fromUnit = s.unit || S.units;
  const inCurrentUnit = v => fromUnit === S.units ? v : fromUnit === 'kg' ? v * 2.20462 : v / 2.20462;
  const vol = Math.round(inCurrentUnit(s.volume));
  const totalSets = s.totalSets;
  // Archived seeds predate per-set flags — a missing flag means logged.
  const logged = s.exercises.reduce((t, ex) => t + ex.sets.filter(x => x.done !== false).length, 0);
  const pct = Math.round((logged / Math.max(1, totalSets)) * 100);

  $('#sumKicker').textContent = 'Workout completed';
  $('#sumTitle').textContent = s.title;
  $('#sumMeta').innerHTML = `
    <span class="chip">${ICONS.clock}${s.date}, ${s.time}</span>
    <span class="chip">${ICONS.clock}${s.duration} mins total</span>`;

  $('#sumStats').innerHTML = `
    <div class="stat">
      <div class="stat__top"><span class="label">Total weight lifted</span>${ICONS.scale}</div>
      <b>${fmt(vol)}<em>${S.units === 'kg' ? 'kg' : 'lb'}</em></b>
      <p class="up">▲ recorded in this session</p>
    </div>
    <div class="stat">
      <div class="stat__top"><span class="label">Sets completed</span>${ICONS.check}</div>
      <b>${logged}<em>/ ${totalSets} total sets</em></b>
      <p>${pct}% completion rate</p>
    </div>
    <div class="stat">
      <div class="stat__top"><span class="label">Active duration</span>${ICONS.clock}</div>
      <b>${s.duration}<em>${s.duration === 1 ? 'min' : 'mins'}</em></b>
      <p>Avg time: ${Math.round(s.duration * 60 / Math.max(1, totalSets))}s per set</p>
    </div>
    <div class="stat">
      <div class="stat__top"><span class="label">Personal records</span>${ICONS.flag}</div>
      <b style="color:var(--accent)">${s.prs ?? 0}<em>new PR${s.prs === 1 ? '' : 's'}</em></b>
      <p>${esc(s.prs ? 'Session top set logged as a new best' : 'No PRs set this session')}</p>
    </div>`;

  const prSets = s.prSets || (s.prSet ? [s.prSet] : []);

  host.innerHTML = s.exercises.map((ex, i) => {
    const loggedSets = ex.sets.filter(x => x.done !== false);
    const tot = Math.round(inCurrentUnit(loggedSets.reduce((t, x) => t + (x.weight * (parseInt(x.reps, 10) || 0)), 0)));
    const top = loggedSets.length ? Math.round(inCurrentUnit(Math.max(...loggedSets.map(x => x.weight))) * 10) / 10 : 0;
    return `
      <article class="sum-ex">
        <div class="sum-ex__hd">
          <span class="sum-ex__no">${String(i + 1).padStart(2, '0')}</span>
          <div>
            <b>${esc(ex.name)}</b>
            <p>${loggedSets.length}/${ex.sets.length} sets • ${esc(ex.muscle)} • max ${fmtWeight(top)}</p>
          </div>
          <div class="sum-ex__tot">
            <b>${tot ? `${fmt(tot)} ${S.units === 'kg' ? 'kg' : 'lb'}` : 'Bodyweight'}</b>
            <span class="label">volume</span>
          </div>
        </div>
        <table class="rx__table">
          <thead><tr><th>Set</th><th>Weight</th><th>Reps</th><th style="text-align:right">Status</th></tr></thead>
          <tbody>
            ${ex.sets.map((x, n) => {
              // Only the exact set that beat the logged best gets the badge.
              const isPr = prSets.some(pr => pr.ex === ex.name && pr.n === x.n);
              const skipped = x.done === false;
              return `<tr class="${isPr ? 'is-pr' : ''}">
                <td class="mono">${x.n}</td>
                <td class="num">${fmtWeight(Math.round(inCurrentUnit(x.weight) * 10) / 10)}</td>
                <td class="num">${esc(x.reps)} reps${isPr ? ' <span class="chip chip--accent" style="margin-left:6px">PR</span>' : ''}</td>
                <td style="text-align:right" class="tick">${skipped ? '<span class="chip chip--muted">Skipped</span>' : ICONS.check}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </article>`;
  }).join('');

  $('#sumCsv').addEventListener('click', () => exportCsv('hezron-session.csv', csvOfSession(s)));
  $('#sumPrint').addEventListener('click', () => window.print());
  $('#sumShare').addEventListener('click', async () => {
    const txt = `${s.title} — ${fmt(vol)} ${S.units === 'kg' ? 'kg' : 'lb'} across ${totalSets} sets in ${s.duration} min.`;
    if (navigator.share) { try { await navigator.share({ title: 'Hezron Ascension', text: txt }); return; } catch {} }
    try { await navigator.clipboard.writeText(txt); toast('Session summary copied'); } catch { toast('Share unavailable in this browser'); }
  });
  $('#sumAgain').addEventListener('click', () => { S.history = null; persist('history'); location.href = 'equipment.html'; });
  $('#sumHistory').addEventListener('click', () => location.href = 'history.html');
}

document.addEventListener('DOMContentLoaded', () => {
  initTracker();
  initSummary();
});