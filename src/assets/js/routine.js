/* ============================================================
   HEZRON ASCENSION — routine stage, swap station, form modal
   ============================================================ */

function totalEst(routine) {
  if (!routine?.length) return 0;
  return Math.round(routine.reduce((t, ex) => {
    const sets = ex.sets.length;
    const work = sets * 40;
    const rest = sets * ex.rest;
    return t + work + rest;
  }, 0) / 60);
}

function initRoutine() {
  const host = $('#rxList');
  if (!host) return;

  const render = () => {
    const r = S.routine;
    if (!r || !r.length) {
      // Point at whichever prerequisite is actually missing — never backwards.
      const needsMuscles = !S.muscles.length;
      host.innerHTML = `
        <div class="panel" style="padding:44px 28px;text-align:center">
          <p class="label" style="margin-bottom:10px">No routine generated</p>
          <h3 class="display" style="font-size:24px;margin-bottom:12px">${needsMuscles ? 'Select target zones first' : 'No compatible movement for this gear + focus'}</h3>
          <p class="dim" style="max-width:44ch;margin:0 auto 20px">${needsMuscles
            ? 'Select at least one muscle group before generating the routine.'
            : 'None of the registered gear can train the selected zones. Adjust the equipment registry and regenerate.'}</p>
          <a class="btn btn--primary" href="${needsMuscles ? 'muscles.html' : 'equipment.html'}">${needsMuscles ? 'Go to stage 02 &rarr;' : 'Go to stage 01 &rarr;'}</a>
        </div>`;
      $('#rxMeta').innerHTML = '';
      return;
    }

    host.innerHTML = r.map((ex, i) => {
      const e = EX_BY_ID[ex.id];
      const mu = MU_BY_ID[e.primary];
      const logged = ex.sets.filter(s => s.done).length;
      const cued = ex.sets.length - logged;
      return `
        <article class="rx ${logged ? 'is-done' : ''} ${i === 0 ? 'is-open' : ''}" data-i="${i}">
          <button class="rx__hd" aria-expanded="${i === 0}">
            <span class="rx__grip" aria-hidden="true"><i></i><i></i><i></i></span>
            <span class="rx__no">${String(i + 1).padStart(2, '0')}</span>
            <span class="rx__title">
              <b>${esc(e.name)}</b>
              <span>${esc(mu.name)} &bull; <i>${esc(e.targets[0])}</i> &bull; ${ex.sets.length} sets &bull; ${esc(e.tier)} &bull; ${esc(String(ex.rest))}s rest</span>
            </span>
            <span class="rx__acts" onclick="event.preventDefault()">
              <span class="rx__act" data-form="${i}">${ICONS.video}<span>${i === 0 ? 'Form demo' : 'Watch video'}</span></span>
              <span class="rx__act rx__act--accent" data-swap="${i}">${ICONS.swap}<span>Swap</span></span>
              <span class="rx__act rx__act--danger" data-drop="${i}">${ICONS.x}<span>Remove</span></span>
            </span>
          </button>
          <div class="rx__bd">
            <table class="rx__table">
              <thead><tr><th>Set</th><th>Type</th><th>Target load &amp; reps</th><th style="text-align:right">Status</th></tr></thead>
              <tbody>
                ${ex.sets.map(s => `
                  <tr>
                    <td class="mono">${s.n}</td>
                    <td><span class="chip ${s.type === 'WARMUP' ? 'chip--muted' : 'chip--hot'}">${s.type}</span></td>
                    <td class="num">${fmtWeight(s.weight)} &times; ${esc(s.reps)} reps</td>
                    <td style="text-align:right"><span class="chip ${s.done ? 'chip--ok' : ''}">${s.done ? '✓ Logged' : '□ Log'}</span></td>
                  </tr>`).join('')}
              </tbody>
            </table>
            <div class="rx__cue">
              ${ICONS.target}
              <div>
                <b>Biomechanical cue</b>
                <p>${esc(e.cue)}</p>
                <div class="tagset">
                  <span class="label" style="margin-right:2px">Targets:</span>
                  ${e.targets.map((t, i) => `<span class="chip ${i === 0 ? 'chip--hot' : 'chip--muted'}">${esc(t)}</span>`).join('')}
                </div>
              </div>
            </div>
            <div class="row row-wrap" style="margin-top:14px">
              <span class="label">Status:</span>
              <span class="mono dim" style="font-size:11px">${logged}/${ex.sets.length} sets logged &bull; ${cued} remaining</span>
              <span class="spacer"></span>
              <button class="btn btn--sm" data-logall="${i}">${ICONS.check} Log all sets</button>
            </div>
          </div>
        </article>`;
    }).join('');

    const mus = [...new Set(r.map(ex => MU_BY_ID[EX_BY_ID[ex.id].primary].name))];
    $('#rxMeta').innerHTML = `
      <span class="meta">${ICONS.dumbbell}<span>${r.length} Exercises</span></span><span class="dot">•</span>
      <span class="meta">${ICONS.clock}<span>Est. Duration: ${totalEst(r)} min</span></span><span class="dot">•</span>
      <span class="meta">${ICONS.target}<span>Targeted: ${mus.join(', ')}</span></span>
      <span class="spacer"></span>
      <span class="chip chip--hot">Intensity Load: High Focus</span>`;

    bind();
  };

  const bind = () => {
    $$('.rx__hd', host).forEach(h => h.addEventListener('click', () => {
      const art = h.closest('.rx');
      art.classList.toggle('is-open');
      h.setAttribute('aria-expanded', art.classList.contains('is-open'));
    }));
    $$('[data-drop]', host).forEach(b => b.addEventListener('click', e => {
      e.stopPropagation();
      S.routine.splice(+b.dataset.drop, 1); persist('routine');
      if (!S.routine.length) S.routine = null;
      render(); toast('Exercise removed');
    }));
    $$('[data-logall]', host).forEach(b => b.addEventListener('click', e => {
      e.stopPropagation();
      const i = +b.dataset.logall;
      S.routine[i].sets.forEach(s => { s.done = true; });
      persist('routine'); render(); toast(`All sets logged for ${EX_BY_ID[S.routine[i].id].short}`);
    }));
    $$('[data-swap]', host).forEach(b => b.addEventListener('click', e => { e.stopPropagation(); openSwap(+b.dataset.swap); }));
    $$('[data-form]', host).forEach(b => b.addEventListener('click', e => { e.stopPropagation(); openForm(+b.dataset.form); }));
  };

  /* ---- generate / shuffle ---- */
  $('#rxBuild')?.addEventListener('click', () => {
    if (!S.muscles.length) { toast('Pick target muscles at stage 02 first'); return; }
    const r = generateRoutine();
    if (!r.length) { toast('No compatible movement for this gear + focus'); return; }
    S.routine = r; persist('routine'); render();
    toast(`Routine generated — ${r.length} movements`);
  });

  $('#rxShuffle')?.addEventListener('click', () => {
    if (!S.routine?.length) { toast('Nothing to shuffle'); return; }
    // Shuffle exercise order, keeping progression logic intact.
    for (let i = S.routine.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [S.routine[i], S.routine[j]] = [S.routine[j], S.routine[i]];
    }
    persist('routine'); render(); toast('Sequence randomized');
  });

  $('#rxRest')?.addEventListener('click', e => {
    const cur = e.currentTarget.dataset.v;
    const nv = cur === '90' ? '120' : '90';
    e.currentTarget.dataset.v = nv;
    e.currentTarget.innerHTML = `${ICONS.clock} Rest Timer: ${nv}s`;
    if (S.routine) S.routine.forEach(ex => { ex.rest = +nv; });
    persist('routine'); render(); toast(`Rest interval set to ${nv}s`);
  });

  $('#rxExport')?.addEventListener('click', () => {
    if (!S.routine?.length) { toast('Generate a routine first'); return; }
    const rows = [['#', 'Exercise', 'Primary muscle', 'Pattern', 'Sets', 'Load & reps', 'Rest (s)', 'Cue']];
    S.routine.forEach((ex, i) => {
      const e = EX_BY_ID[ex.id];
      rows.push([i + 1, e.name, MU_BY_ID[e.primary].name, e.pattern, ex.sets.length,
        ex.sets.map(s => `${fmtWeight(s.weight)} x ${s.reps}`).join(' | '), ex.rest, e.cue]);
    });
    exportCsv('hezron-routine.csv', rows);
  });

  $('#rxStart')?.addEventListener('click', () => {
    if (!S.routine?.length) { toast('Generate a routine first'); return; }
    S.live = startLive(S.routine);
    S.live.title = routineTitle();
    persist('live');
    location.href = 'tracker.html';
  });

  /* ---- swap station ---- */
  let swapIdx = 0, swapQuery = '', swapFilter = 'all';
  const swapBox = $('#swapList'), swapTabs = $('#swapFilters');

  // Alt rehydration lives in app.js now (it runs on every page); the swap
  // station only needs the catalogue plus altFor() below.

  // Curated lists exist for a few staples; every other movement derives
  // candidates from the catalog (same primary, compatible with owned gear) so
  // the swap station never opens empty — or shows another muscle's list.
  const altFor = id => {
    const curated = ALTERNATIVES[id];
    if (curated?.length) return [...curated];
    const ex = EX_BY_ID[id];
    if (!ex) return [];
    const pool = EXERCISES.filter(c => c.primary === ex.primary && c.id !== ex.id);
    const viable = pool.filter(c => compatible(c.id, S.equipment));
    const list = viable.length ? viable : pool;
    return list.map((c, i) => ({
      id: 'gen:' + c.id,
      name: c.name,
      equip: [...c.equip],
      match: Math.max(78, 93 - i * 3),
      kind: `${String(c.pattern).toUpperCase()} • ${c.equip.map(q => (EQ_BY_ID[q]?.name || q).toUpperCase()).join(' / ') || 'BODYWEIGHT'}`,
      tag: /isolation/i.test(c.pattern) ? 'ISOLATION' : 'MATCH',
      line: String(c.cue).split('.')[0] + '.',
      meter: 'Pattern Parity',
    }));
  };

  const isIsoAlt = a => /ISOLATION/i.test(`${a.tag || ''} ${a.kind || ''}`);

  // Sort control in the swap station header (match / load / isolation).
  let swapSort = 'match';
  const loadRank = a => /SMITH|BARBELL|LEG PRESS|MACHINE/i.test(a.kind) ? 0
    : /DUMBBELL|FREE WEIGHT/i.test(a.kind) ? 1
    : /CABLE/i.test(a.kind) ? 2 : 3;
  const sortAlts = alts => [...alts].sort((a, b) =>
    swapSort === 'load' ? loadRank(a) - loadRank(b) || b.match - a.match
    : swapSort === 'isolation' ? (isIsoAlt(a) ? 0 : 1) - (isIsoAlt(b) ? 0 : 1) || b.match - a.match
    : b.match - a.match);
  $('#swapRank')?.addEventListener('change', e => { swapSort = e.target.value; renderSwap(); });

  let swapSeed = 0;
  const hash = s => [...String(s)].reduce((t, c) => (t * 31 + c.charCodeAt(0)) | 0, 0);
  const sortAltsShuffled = alts => [...alts].sort((a, b) => hash(a.id + swapSeed) - hash(b.id + swapSeed));

  const renderSwap = () => {
    const ex = EX_BY_ID[S.routine[swapIdx].id];
    const alts = swapSort === 'shuffle' ? sortAltsShuffled(altFor(ex.id)) : sortAlts(altFor(ex.id));
    const muName = MU_BY_ID[ex.primary]?.name || 'Target';
    // Filter by unique primary equipment — one pill per gear category, not
    // one duplicate pill per alternative.
    const gear = [...new Set(alts.map(a => a.equip[0]).filter(Boolean))];

    swapTabs.innerHTML = `
      <button class="pill ${swapFilter === 'all' ? 'is-active' : ''}" data-f="all">All matching (${alts.length})</button>
      ${gear.map(q => {
        const n = alts.filter(a => a.equip[0] === q).length;
        return `<button class="pill ${swapFilter === q ? 'is-active' : ''}" data-f="${esc(q)}">${esc(EQ_BY_ID[q]?.name || q)} (${n})</button>`;
      }).join('')}`;

    const list = alts.filter(a =>
      (swapFilter === 'all' || a.equip[0] === swapFilter) &&
      (!swapQuery || (a.name + ' ' + a.line).toLowerCase().includes(swapQuery)));

    swapBox.innerHTML = list.length ? list.map((a, i) => `
      <article class="alt ${swapFilter === 'all' && i === 0 ? 'alt--top' : ''}">
        ${swapFilter === 'all' && i === 0 ? `<div style="margin-bottom:-4px"><span class="chip chip--accent">Recommended direct replacement</span></div>` : ''}
        <div class="alt__tags">
          <span class="rec">${esc(a.kind)}</span>
          <b>${esc(muName)} (${a.match}% match)</b>
          <span class="tagr">${esc(a.tag)}</span>
        </div>
        <h3>${esc(a.name)}</h3>
        <p>${esc(a.line)}</p>
        <div class="alt__ft">
          <span class="alt__meter">
            <span class="row"><span class="label">${a.match}% ${esc(a.meter)}</span></span>
            <span class="meter" style="display:block;margin-top:6px"><i style="width:${a.match}%"></i></span>
          </span>
          <span class="alt__acts">
            <button class="btn btn--sm" data-demo="${a.name}">${ICONS.play} View demo</button>
            <button class="btn btn--sm ${i === 0 && swapFilter === 'all' ? 'btn--primary' : ''}" data-pick="${a.id}">${ICONS.swap} Select &amp; swap</button>
          </span>
        </div>
      </article>`).join('') : `<p class="dim" style="padding:20px 0">No alternatives match "${esc(swapQuery)}".</p>`;

    $$('#swapFilters .pill').forEach(b => b.addEventListener('click', () => { swapFilter = b.dataset.f; renderSwap(); }));
    $$('[data-pick]', swapBox).forEach(b => b.addEventListener('click', () => doSwap(b.dataset.pick)));
    $$('[data-demo]', swapBox).forEach(b => b.addEventListener('click', () => {
      if (!globalThis.HezronDemos?.openDemo?.(b.dataset.demo)) window.open(demoUrl(b.dataset.demo), '_blank', 'noopener');
    }));

    $('#swapSub').innerHTML = `
      <span class="meta">${ICONS.dumbbell}Current Equipment: ${esc(S.equipment.map(id => EQ_BY_ID[id].name).join(', ') || 'none')}</span>
      <span class="dot">•</span>
      <span class="meta">${ICONS.target}Vector: ${esc(ex.pattern)} motion</span>`;
  };

  const doSwap = altId => {
    const alts = altFor(S.routine[swapIdx].id);
    const a = alts.find(x => x.id === altId);
    if (!a) return;
    // Swap recalibrates sets / reps / rest for the new movement.
    // A bodyweight movement stays bodyweight — no phantom kilos.
    const newSets = Array.from({ length: S.routine[swapIdx].sets.length }, (_, s) => {
      const w = S.routine[swapIdx].sets[s]?.weight ?? 10;
      return {
        n: s + 1, type: s === 0 ? 'WARMUP' : 'WORKING',
        weight: w === 0 ? 0 : Math.round(w * 1.05 * 2) / 2,
        reps: repsFor2(a), done: false,
      };
    });
    // Register the alternative as a first-class movement so downstream
    // stages (tracker, summary, CSV) all resolve the swapped name.
    const orig = EX_BY_ID[S.routine[swapIdx].id];
    const nid = 'alt:' + a.id;
    const isIso = isIsoAlt(a);
    EX_BY_ID[nid] = {
      ...orig, id: nid, name: a.name, short: a.name,
      equip: a.equip,
      // `a.tag` is a parity label ("MATCH", "COMPOUND"), not a difficulty tier.
      tier: isIso ? 'Tier I' : orig.tier,
      pattern: isIso ? 'Isolation' : orig.pattern,
      // Keep the original movement's target muscles; a 90%+ parity match
      // trains the same head, so copying them is more honest than inventing.
      targets: [...orig.targets],
      cue: `${a.name} — ${a.line}.`,
      origin: orig.id,
    };
S.alts = S.alts || {};
S.alts[nid] = EX_BY_ID[nid];
S.routine[swapIdx] = { id: nid, sets: newSets, rest: a.match > 93 ? 90 : 60 };
persist('routine', 'alts');
    closeModal('swapModal');
    render();
    toast(`${a.name} swapped in — sets recalibrated`);
  };

  const repsFor2 = a => (isIsoAlt(a) ? '12-15' : '8-12');

  function openSwap(i) {
    swapIdx = i;
    swapQuery = ''; swapFilter = 'all';
    swapSort = $('#swapRank')?.value || 'match';
    $('#swapSearch').value = '';
    const ex = EX_BY_ID[S.routine[i].id];
    $('#swapTitle').textContent = `Swap ${ex.name}`;
    $('#swapSearch').value = '';
    renderSwap();
    openModal('swapModal');
  }

  $('#swapSearch')?.addEventListener('input', e => { swapQuery = e.target.value.trim().toLowerCase(); renderSwap(); });
  $('#swapShuffle')?.addEventListener('click', () => {
    swapFilter = 'all'; swapQuery = ''; $('#swapSearch').value = '';
    swapSort = 'shuffle'; swapSeed = Math.random();
    renderSwap(); toast('Alternatives shuffled');
  });
  $('#swapCancel')?.addEventListener('click', () => closeModal('swapModal'));

  /* ---- form / video modal ---- */
  function openForm(i) {
    const e = EX_BY_ID[S.routine[i].id];
    globalThis.HezronDemos?.openDemo?.(e.id);
    $('#fmKicker').textContent = `Exercise ${String(i + 1).padStart(2, '0')} of ${String(S.routine.length).padStart(2, '0')} • Target: ${MU_BY_ID[e.primary].name} • ${e.targets[0]}`;
    $('#fmTitle').textContent = e.name;
    $('#fmEquip').innerHTML = `${ICONS.dumbbell}Equipment: ${esc(e.equip.map(q => EQ_BY_ID[q]?.name || q).join(' & '))}`;

    $('#fmCueList').innerHTML = `
      ${cueRow('down', '1. Setup & Solid Anchor', e.cue)}
      ${cueRow('down', '2. Controlled Descent', `Lower the load smoothly over 2–3 seconds until the working muscle is lengthened with control. Tuck the elbows to roughly 45°–70° relative to the torso.`)}
      ${cueRow('up', '3. Deliberate Press', `Drive upward in a subtle inward arc toward the working line. Squeeze hard at the top without banging the weights together.`)}`;

    $('#fmMistakes').innerHTML = `
      <h4>Common mistakes</h4>
      ${e.mistakes.map(m => `<div class="mistake">${ICONS.warn}<span>${esc(m)}</span></div>`).join('')}`;

    $('#fmTargets').innerHTML = `
      <h4 style="font-family:var(--font-mono);font-size:9.5px;letter-spacing:.15em;text-transform:uppercase;color:var(--txt-3);margin-bottom:2px">Muscles targeted</h4>
      <div class="tagset">${e.targets.map((t, i) => `<span class="chip ${i === 0 ? 'chip--hot' : 'chip--muted'}">${esc(t)}</span>`).join('')}</div>`;

    $('#fmSwap').onclick = () => { closeModal('formModal'); openSwap(i); };
    // The demo still is a poster, not a player — clicking it opens a real
    // form video search for this exact movement in a new tab.
    const poster = $('#formModal .video__poster');
    if (poster) {
      poster.style.cursor = 'pointer';
      poster.title = `Watch ${e.name} form demo on YouTube`;
      poster.onclick = () => globalThis.HezronDemos?.openDemo?.(e.id) ?? window.open(demoUrl(e.name), '_blank', 'noopener');
    }
    openModal('formModal');
  }

  const cueRow = (ic, title, body) => `
    <div class="cue">
      <span class="cue__ic">${ICONS[ic] || ICONS.target}</span>
      <div><b>${title}</b><p>${body}</p></div>
    </div>`;

  // First arrival with zones selected (the normal 01 -> 02 -> 03 path) lands
  // on a ready routine instead of an empty state pointing backwards.
  // Existing work (swaps, removals, a running live session) is never clobbered.
  ensureRoutine();
  render();
}

document.addEventListener('DOMContentLoaded', initRoutine);