/* ============================================================
   HEZRON ASCENSION — home / equipment / muscles
   ============================================================ */

const SVG_NS = 'http://www.w3.org/2000/svg';

function anatomyPath(d, className, group) {
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', d);
  path.setAttribute('class', className);
  if (group) path.dataset.group = group;
  return path;
}

// The anatomical silhouette and its muscle regions are shared by the muscle
// selector and the home cockpit. Each muscle is one focusable group, so the
// 13 target zones stay keyboard-accessible without making every path a tab stop.
function mountBodyRegions(layers, { onPress, onHover, verb = 'Focus', toggle = false } = {}) {
  const host = layers.f;
  if (!host) return new Map();

  const svg = host.ownerSVGElement;
  const byGroup = new Map();

  if (svg) {
    svg.setAttribute('viewBox', ANATOMY.viewBox);

    const baseLayer = svg.querySelector('.bm-base-layer');
    if (baseLayer) {
      baseLayer.replaceChildren(...ANATOMY.base.map(d => anatomyPath(d, 'bm-base')));
    }

    const detailLayer = svg.querySelector('.bm-detail-layer');
    if (detailLayer) {
      detailLayer.replaceChildren(...ANATOMY.details.map(d => anatomyPath(d, 'bm-detail')));
    }
  }

  host.replaceChildren();
  layers.b?.replaceChildren();

  // Invisible hit areas sit below the painted muscles: they enlarge the
  // selectable silhouette without covering a neighbouring region.
  ANATOMY.hits.forEach(({ group, d }) => {
    const hit = anatomyPath(d, 'bm-hit', group);
    hit.setAttribute('aria-hidden', 'true');
    hit.style.pointerEvents = 'none';
    hit.addEventListener('click', () => onPress?.(group, hit));
    hit.addEventListener('mouseenter', () => onHover?.(group));
    hit.addEventListener('mouseleave', () => onHover?.(null));
    host.append(hit);
  });

  // Keep the source group order: those overlaps are intentional and make the
  // regions read as one continuous anatomy rather than stacked cut-outs.
  ANATOMY.muscles.forEach(({ group, d }) => {
    let shape = byGroup.get(group);
    if (!shape) {
      const m = MU_BY_ID[group];
      shape = document.createElementNS(SVG_NS, 'g');
      shape.setAttribute('class', 'bm-group');
      shape.dataset.group = group;
      shape.setAttribute('tabindex', '0');
      shape.setAttribute('role', 'button');
      if (toggle) shape.setAttribute('aria-pressed', 'false');
      shape.setAttribute('aria-label', `${verb} ${m?.name || group}`);
      const title = document.createElementNS(SVG_NS, 'title');
      title.textContent = m?.name || group;
      shape.append(title);
      shape.addEventListener('click', () => onPress?.(group, shape));
      shape.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPress?.(group, shape); }
      });
      shape.addEventListener('mouseenter', () => onHover?.(group));
      shape.addEventListener('mouseleave', () => onHover?.(null));
      shape.addEventListener('focus', () => onHover?.(group));
      shape.addEventListener('blur', () => onHover?.(null));
      host.append(shape);
      byGroup.set(group, shape);
    }
    shape.append(anatomyPath(d, 'bm-region'));
  });

  ANATOMY.muscleDetails.forEach(({ d }) => host.append(anatomyPath(d, 'bm-detail bm-detail--muscle')));

  return byGroup;
}

/* ---------------- HOME ---------------- */
function initHome() {
  const stage = $('#cockpitStage');
  if (!stage) return;
  const repeat = $('#heroRepeat');
  const sessions = [S.history, ...(Array.isArray(S.past) ? S.past : [])];
  const last = sessions.find(session => session?.exercises?.some(ex => ex.sets?.some(set => set.done === true)));
  const routine = last?.exercises.flatMap(ex => {
    if (!ex.sets?.some(set => set.done === true)) return [];
    const id = ex.id ?? Object.values(EX_BY_ID).find(item => item.name === ex.name)?.id;
    if (!EX_BY_ID[id]) return [];
    const scale = last.unit === 'lb' && S.units === 'kg' ? 1 / 2.20462
      : last.unit === 'kg' && S.units === 'lb' ? 2.20462 : 1;
    return [{
      id,
      rest: ex.rest ?? restFor(id),
      sets: ex.sets.map(({ n, type, weight, reps }) => ({
        n, type, weight: Math.round(weight * scale * 10) / 10, reps, done: false,
      })),
    }];
  });
  if (repeat && (S.live?.routine?.length || routine?.length)) {
    repeat.classList.remove('hide');
    $('#heroCta')?.classList.remove('btn--primary');
    if (S.live?.routine?.length) {
      repeat.textContent = 'Resume workout';
      repeat.href = 'tracker.html';
    } else {
      repeat.addEventListener('click', () => {
        S.routine = routine;
        persist('routine');
      });
    }
  }
  const paintDashboard = () => {
    const inProgress = !!S.live?.routine?.length;
    const past = (S.past || []).filter(p => p.iso !== S.history?.iso);
    const sessions = (S.history ? 1 : 0) + past.length;
    const toUnit = (value, from) => Math.round(
      globalThis.WorkoutData?.convertWeight?.(value, from || S.units, S.units) ?? value,
    );
    const volume = toUnit(S.history?.volume || 0, S.history?.unit)
      + past.reduce((sum, p) => sum + toUnit(p.vol || 0, p.unit || 'lb'), 0);
    const recent = [...new Set([...(S.history?.iso ? [S.history.iso] : []), ...(S.past || []).map(p => p.iso)])]
      .filter(iso => iso && Date.now() - new Date(iso + 'T12:00:00').getTime() <= 7 * 86400000).length;
    const last = S.history || S.past?.[0];
    const lastUnit = last?.unit || (last === S.history ? S.units : 'lb');

    $('#dashState').textContent = inProgress ? 'Workout in progress' : sessions ? 'Ready when you are' : 'Ready to build';
    $('#dashSummary').innerHTML = inProgress
      ? `<div class="dash-lead"><b>${esc(S.live.title || 'Workout in progress')}</b>${S.live.routine.length} exercises ready. <a href="tracker.html">Resume the session &rarr;</a></div>`
      : last
        ? `<div class="dash-lead"><b>${esc(last.title || last.t || 'Last workout')}</b>${esc(last.date || last.d || '')} &middot; ${fmt(toUnit(last.volume ?? last.vol ?? 0, lastUnit))} ${S.units.toUpperCase()} &middot; ${last.loggedSets ?? last.sets ?? last.totalSets ?? 0} sets. <a href="history.html">View the log &rarr;</a></div>`
        : '<div class="dash-lead"><b>No sessions yet</b>Your first workout is three steps away. Pick your gear, choose a target, and start training.</div>';
    $('#dashStats').innerHTML = `
      <div class="dash-stat"><b>${sessions}</b><span>Sessions</span></div>
      <div class="dash-stat"><b>${recent}</b><span>Last 7 days</span></div>
      <div class="dash-stat"><b>${fmt(volume)}</b><span>${S.units === 'kg' ? 'kg' : 'lb'} moved</span></div>`;
  };
  paintDashboard();

  const cockpit = stage.closest('.cockpit');
  const layers = { f: $('#ckFront'), b: $('#ckBack') };
  if (!layers.f || !layers.b) return;

  let target = S.muscles[0] || 'chest';
  let hovered = null;

  const regions = mountBodyRegions(layers, {
    verb: 'Preview',
    onPress: group => { target = group; hovered = null; paint(); },
    onHover: group => { hovered = group; paint(); },
  });

  const paint = () => {
    const active = hovered || target;
    const mu = MU_BY_ID[active] || { name: active, sub: 'Muscle group' };
    const on = S.muscles.includes(active);
    const best = bestFor(active, S.equipment);
    const bestName = best && EX_BY_ID[best] ? EX_BY_ID[best].name : null;
    const stats = targetStats(active, S.equipment);
    const pct = stats.coverage;

    $$('.cockpit__tab', cockpit).forEach(t => {
      const isActive = t.dataset.muscle === target;
      t.classList.toggle('is-active', isActive);
      t.setAttribute('aria-pressed', String(isActive));
    });

    regions.forEach((shape, group) => {
      shape.classList.toggle('is-preview', group === active);
      shape.classList.toggle('is-on', S.muscles.includes(group));
    });

    $('#targetName').textContent = mu.name;
    $('#targetSub').textContent = mu.sub;
    $('#targetPct').textContent = pct + '%';
    $('#targetMeter').style.width = pct + '%';
    $('#targetEx').textContent = bestName
      ? `Best with ${bestName} · ${stats.availableCount} move${stats.availableCount === 1 ? '' : 's'}`
      : 'No compatible movement yet — add gear';

    const chip = $('#targetChip');
    chip.textContent = on ? 'Remove from focus' : 'Add to focus';
    chip.classList.toggle('chip--hot', on);
    chip.setAttribute('aria-pressed', String(on));
  };

  $$('.cockpit__tab', cockpit).forEach(t => t.addEventListener('click', () => {
    target = t.dataset.muscle;
    hovered = null;
    paint();
  }));

  $('#targetChip')?.addEventListener('click', () => {
    const id = hovered || target;
    const name = (MU_BY_ID[id] || {}).name || id;
    if (S.muscles.includes(id)) {
      S.muscles = S.muscles.filter(x => x !== id);
      toast(`${name} removed from focus`);
    } else {
      S.muscles = [...S.muscles, id];
      toast(`${name} added to focus`);
    }
    persist('muscles');
    S.routine = null;
    persist('routine');
    paint();
  });

  paint();
}

/* ---------------- EQUIPMENT ---------------- */
function initEquipment() {
  const grid = $('#eqGrid');
  if (!grid) return;
  $('#eqSignIn')?.classList.toggle('hide', globalThis.HezronAuth?.isSignedIn?.() ?? false);
  let filter = 'all', query = '';

  const paint = () => {
    const list = EQUIPMENT.filter(e =>
      (filter === 'all' || e.cat === filter) &&
      (!query || (e.name + ' ' + e.desc).toLowerCase().includes(query)));

    grid.innerHTML = list.length ? list.map(e => {
      const on = S.equipment.includes(e.id);
      return `
        <button class="eq-card ${on ? 'is-on' : ''}" data-id="${e.id}" aria-pressed="${on}">
          <span class="eq-card__top">
            <span class="eq-card__icon">${ICONS[e.icon] || ICONS.dumbbell}</span>
            <span class="eq-card__tick">${ICONS.check}</span>
          </span>
          <h3>${esc(e.name)}</h3>
          <p>${esc(e.desc)}</p>
          <span class="eq-card__ft"><span>${esc(e.cat === 'free' ? 'Free Weights' : e.cat === 'machine' ? 'Machines' : 'Bodyweight & Bands')}</span><span>${on ? 'Selected' : 'Unselected'}</span></span>
        </button>`;
    }).join('')
      : `<p class="dim" style="grid-column:1/-1;padding:30px 0">No equipment matches "${esc(query)}".</p>`;

    $$('.eq-card', grid).forEach(c => c.addEventListener('click', () => {
      const id = c.dataset.id;
      S.equipment = S.equipment.includes(id) ? S.equipment.filter(x => x !== id) : [...S.equipment, id];
      persist('equipment');
      // Routine is derived from gear + muscles — invalidate it so stage 03 is honest.
      const changed = globalThis.WorkoutData?.changeEquipmentSelection(S.routine, S.equipment, S.equipment);
      S.routine = changed?.routine ?? null; persist('routine');
      paint();
    }));

    const n = S.equipment.length;
    $('#eqCount').textContent = `${n} unit${n === 1 ? '' : 's'} registered`;
    $('#eqNames').textContent = n ? S.equipment.map(id => EQ_BY_ID[id].name).join(' · ') : 'No equipment selected';
    $('#eqNext').disabled = n === 0;
  };

  $('#eqSearch')?.addEventListener('input', e => { query = e.target.value.trim().toLowerCase(); paint(); });
  slidingFilter($('#eqFilters'), value => { filter = value; paint(); });
  $('#eqAll')?.addEventListener('click', () => { S.equipment = EQUIPMENT.map(e => e.id); persist('equipment'); S.routine = globalThis.WorkoutData?.changeEquipmentSelection(S.routine, S.equipment, S.equipment).routine ?? null; persist('routine'); paint(); toast('All equipment registered'); });
  $('#eqClear')?.addEventListener('click', () => { S.equipment = []; persist('equipment'); S.routine = globalThis.WorkoutData?.changeEquipmentSelection(S.routine, S.equipment, S.equipment).routine ?? null; persist('routine'); paint(); toast('Gear registry cleared'); });
  $('#eqNext')?.addEventListener('click', () => { S.routine = null; persist('routine'); location.href = 'muscles.html'; });

  paint();
}

/* ---------------- MUSCLES ---------------- */
function initMuscles() {
  const grid = $('#muscleGrid');
  if (!grid) return;
  let filter = 'all', query = '';

  // Full card render — filter/query changes only. Selection toggles sync in
  // place (syncSelection) so the grid never re-renders under the athlete's
  // hand and keyboard focus is preserved.
  const renderGrid = () => {
    const list = MUSCLES.filter(m =>
      (filter === 'all' || m.group === filter) &&
      (!query || (m.name + ' ' + m.sub).toLowerCase().includes(query)));

    grid.innerHTML = list.length ? list.map(m => {
      const on = S.muscles.includes(m.id);
      const stats = targetStats(m.id, S.equipment);
      return `
        <button class="muscle-card ${on ? 'is-on' : ''}" data-id="${m.id}" aria-pressed="${on}">
          <span class="muscle-card__icon">${ICONS[m.icon] || ICONS.target}</span>
          <span class="muscle-card__txt">
            <b>${esc(m.name)}</b>
            <span>${esc(m.sub)}</span>
            <span class="muscle-card__meta">${stats.availableCount}/${stats.totalCount} movements · ${stats.coverage}% gear</span>
          </span>
          <span class="muscle-card__tick">${ICONS.check}</span>
          <span class="muscle-card__demo" role="button" tabindex="0" data-demo="${m.id}"
                aria-label="Watch ${esc(m.name)} demo" title="Watch ${esc(m.name)} demo">${ICONS.play || ICONS.video || ''}</span>
        </button>`;
    }).join('')
      : `<p class="dim" style="grid-column:1/-1;padding:24px 0">No muscle groups match.</p>`;

    $$('.muscle-card', grid).forEach(c => c.addEventListener('click', () => toggleSelect(c.dataset.id)));
    $$('.muscle-card__demo', grid).forEach(button => {
      const open = event => {
        event.stopPropagation();
        event.preventDefault();
        globalThis.HezronDemos?.openDemo(button.dataset.demo);
      };
      button.addEventListener('click', open);
      button.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') open(event);
      });
    });
  };

  const toggleSelect = id => {
    S.muscles = S.muscles.includes(id) ? S.muscles.filter(x => x !== id) : [...S.muscles, id];
    persist('muscles');
    S.routine = globalThis.WorkoutData?.changeMuscleSelection(S.routine, S.muscles, S.muscles).routine ?? null; persist('routine');
    syncSelection();
  };

  const syncSelection = () => {
    // Cards, regions, counters and gating — no DOM rebuild.
    $$('.muscle-card', grid).forEach(c => {
      const on = S.muscles.includes(c.dataset.id);
      c.classList.toggle('is-on', on);
      c.setAttribute('aria-pressed', String(on));
    });
    $$('#bodyMap .bm-group').forEach(shape => {
      const on = S.muscles.includes(shape.dataset.group);
      shape.classList.toggle('is-on', on);
      shape.setAttribute('aria-pressed', String(on));
    });
    updateHint();

    const n = S.muscles.length;
    $('#muCount').textContent = `${n} of ${MUSCLES.length}`;
    const status = $('#muStatus');
    if (status) { status.classList.remove('bump'); void status.offsetWidth; status.classList.add('bump'); }
    $('#muBadge').textContent = `${n} Selected`;
    $('#muBadge').className = 'chip ' + (n ? 'chip--hot' : 'chip--muted');
    $('#muFocus').textContent = n ? S.muscles.map(id => MU_BY_ID[id].name).join(' & ').toUpperCase() : 'NO FOCUS SET';
    $('#muNext').disabled = n === 0;
  };

  const paint = () => { renderGrid(); syncSelection(); };

  const hint = $('#mapHint');
  const hintDefault = () => {
    if (hint) hint.textContent = S.muscles.length
      ? `${S.muscles.length} of ${MUSCLES.length} zones engaged — hover a muscle to preview its movement`
      : 'Hover a muscle to preview its movement';
  };
  const updateHint = () => hintDefault();

  const svg = $('#bodyMap');
  if (svg) {
    mountBodyRegions({ f: $('#bmFront'), b: $('#bmBack') }, {
      verb: 'Toggle',
      toggle: true,
      onPress: group => {
        S.muscles = S.muscles.includes(group) ? S.muscles.filter(x => x !== group) : [...S.muscles, group];
        persist('muscles');
        S.routine = globalThis.WorkoutData?.changeMuscleSelection(S.routine, S.muscles, S.muscles).routine ?? null;
        persist('routine');
        syncSelection();
      },
      onHover: group => {
        if (!group) { updateHint(); return; }
        const best = bestFor(group, S.equipment);
        const stats = targetStats(group, S.equipment);
        const m = MU_BY_ID[group];
        if (hint) hint.textContent = best
          ? `${m.name} → ${EX_BY_ID[best].short} · ${stats.availableCount} moves`
          : `${m.name} · no compatible movement — add gear`;
      },
    });
  }

  // Search: clear button, kbd hint, Ctrl+K shortcut.
  const muSearch = $('#muSearch'), muClearSearch = $('#muClearSearch'), muKbd = $('#muKbd');
  muSearch?.addEventListener('input', e => {
    query = e.target.value.trim().toLowerCase();
    const has = !!e.target.value;
    muClearSearch?.classList.toggle('hide', !has);
    muKbd?.classList.toggle('hide', has);
    paint();
  });
  muClearSearch?.addEventListener('click', () => {
    muSearch.value = ''; query = '';
    muClearSearch.classList.add('hide');
    muKbd?.classList.remove('hide');
    paint(); muSearch.focus();
  });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && muSearch) {
      e.preventDefault();
      muSearch.focus(); muSearch.select();
    }
  });

  // Filter pills: aria-pressed + sliding indicator under the active pill.
  slidingFilter($('#muFilters'), value => { filter = value; paint(); });

  $('#muAll')?.addEventListener('click', () => { S.muscles = MUSCLES.map(m => m.id); persist('muscles'); S.routine = globalThis.WorkoutData?.changeMuscleSelection(S.routine, S.muscles, S.muscles).routine ?? null; persist('routine'); syncSelection(); toast('All zones engaged'); });
  $('#muClear')?.addEventListener('click', () => { S.muscles = []; persist('muscles'); S.routine = globalThis.WorkoutData?.changeMuscleSelection(S.routine, S.muscles, S.muscles).routine ?? null; persist('routine'); syncSelection(); toast('Focus cleared'); });
  $('#muPrev')?.addEventListener('click', () => { location.href = 'equipment.html'; });
  $('#muNext')?.addEventListener('click', () => { location.href = 'routine.html'; });

  paint();
}

document.addEventListener('DOMContentLoaded', () => {
  initHome();
  initEquipment();
  initMuscles();
});
