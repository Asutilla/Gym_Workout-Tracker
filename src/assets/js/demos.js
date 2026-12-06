/* Exercise demos: one registry, one viewer, used by the form library and by
   every workout page. YouTube ids are the source of truth; the local clips in
   exercises.json remain as curated setup steps and an offline fallback. */
(() => {
  const $ = selector => document.querySelector(selector);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const title = id => String(id || '').replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  const muscleName = id => MU_BY_ID?.[id]?.name || title(id);

  // The single video registry. Every bundled movement has an id; admin-added
  // movements fall back to their curated clip or an explicit unavailable state.
  const exerciseVideos = {
    inclinedb: 'IP4oeKh1Sd4',
    flatdb: 'i1fywF_g-1U',
    decline: '4R_GwRhG0rY',
    ohp: 'C0We_bEyxlM',
    lateral: 'jlz9upE5_hE',
    rear: 'kLW7nbw4lcY',
    curl: 'Nr-sPLLOIwE',
    hammer: 'CFBZ4jN1CMI',
    inclinecurl: 'HhHHBj3qTJ4',
    pushdown: '-zLyUAo1gMw',
    skull: 'LDjMlEfAkTY',
    rows: 'dFzUjzfih7k',
    pulldown: 'SALxEARiMkw',
    deadlift: 'Ipi8_vz8_z0',
    legpress: 'cDGOn-yfKJA',
    goblet: 'nfX7IFK9UNI',
    rdl: '1srqEAPcUCc',
    hipthrust: '4hYRM_60BD4',
    calfraise: 'tr9ixdogCfQ',
    crunch: 'jjz2iRsqF9k',
    plank: '0Mwk0RRUCxE',
    sideplank: '44ND4bOB-T0',
    woodchop: 'Gwcf4TOj1hc',
    dip: 'UZ_kEpmACZ4',
    pushup: '9waNHlaKIHI',
    shrug: 'q4x4syK-eXM',
    dbshrug: 'sWeYG_I5HA4',
    wristcurl: 'ed_2jI1ofAI',
    farmers: 'E2mpouWZVzo',
    slidecurl: 'GBtdRxwdQEk',
    glutebridge: '1-EEhQDUFTY',
    seatedcalf: 'M5Pb5C7PgPc',
    inclinedb_alt1: 'i1fywF_g-1U',
    inclinedb_alt2: '2Tu5s-pl1bo',
    inclinedb_alt3: 'aUlH2SxNPPA',
    inclinedb_alt4: 'i1fywF_g-1U',
    inclinedb_alt5: 'T0Y3OBF1bNI',
    ohp_alt1: '9l7Fgzm-DZk',
    ohp_alt2: 'DeAvycNCWpw',
    ohp_alt3: 'Ftb3rlCE-zo',
    ohp_alt4: '2b5t0Cu2nQI',
    curl_alt1: 'HhHHBj3qTJ4',
    curl_alt2: 'CFBZ4jN1CMI',
    curl_alt3: 'J6KJt6Kv7Ao',
  };

  // Featured movement per muscle — a stable fallback even when the API
  // catalogue replaces the bundled EXERCISES array.
  const FEATURED_BY_MUSCLE = {
    chest: 'inclinedb', back: 'rows', shoulders: 'ohp', traps: 'shrug',
    biceps: 'curl', triceps: 'pushdown', forearms: 'wristcurl', abs: 'crunch',
    obliques: 'sideplank', quads: 'goblet', glutes: 'hipthrust',
    hamstrings: 'rdl', calves: 'calfraise',
  };

  const grid = $('#demoGrid');
  const filters = $('#demoFilters');
  const equipFilters = $('#demoEquipFilters');
  const search = $('#demoSearch');
  const count = $('#demoCount');
  let modal = $('#demoModal');
  let body = $('#demoModalBody');

  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'demoModal';
    modal.className = 'demo-modal hide';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'demoTitle');
    modal.innerHTML = '<div class="demo-modal__card">'
      + '<button class="demo-modal__close" id="demoClose" aria-label="Close demonstration">&times;</button>'
      + '<div id="demoModalBody"></div></div>';
    document.body.append(modal);
    body = $('#demoModalBody');
  }

  let curated = [];
  let registry = [];
  let active = 'all';
  let activeEquip = 'all';
  let query = '';
  let trigger = null;

  const normalize = raw => {
    const id = raw.id || raw.short_name || raw.name;
    return {
      id,
      name: raw.name || title(id),
      short: raw.short_name || raw.short || title(id),
      primary: raw.primary || raw.primary_muscle,
      secondary: raw.secondary || raw.secondary_muscles || [],
      equip: raw.equip || [],
      pattern: raw.pattern || '',
      tier: raw.tier || '',
      cue: raw.cue || '',
      targets: raw.targets || [],
      mistakes: raw.mistakes || [],
      steps: raw.steps || raw.demo_steps || [],
      clip: raw.clip || raw.clip_path || null,
      youtube: videoIdFor(id, raw.youtube, raw.primary || raw.primary_muscle),
    };
  };

  function videoIdFor(id, fallback, primary) {
    const key = String(id || '').replace(/^(?:alt:|gen:)/, '');
    if (exerciseVideos[key]) return exerciseVideos[key];
    // An admin-added movement without its own clip still gets the featured
    // demo for its primary muscle rather than a dead player.
    return exerciseVideos[FEATURED_BY_MUSCLE[primary]] || fallback || null;
  }

  const byId = id => registry.find(e => e.id === id);

  const stepsFor = exercise => {
    const featured = curated.find(e => e.muscle === exercise.primary || e.id === exercise.primary);
    if (featured?.steps?.length) return featured.steps;
    if (exercise.steps?.length) return exercise.steps;
    return [
      `Set up for ${exercise.name} using ${(exercise.equip || []).map(title).join(' and ') || 'bodyweight'}.`,
      exercise.cue || 'Brace your core and keep the movement controlled.',
      'Lower under control, then drive back to the starting position.',
      ...(exercise.mistakes || []).slice(0, 1),
    ];
  };

  const embed = (videoId, name) => `<iframe class="demo-video" title="YouTube demonstration of ${esc(name)}"
       src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0&amp;modestbranding=1"
       allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
       allowfullscreen loading="lazy"></iframe>`;

  const playerFor = exercise => {
    const video = exercise.youtube || videoIdFor(exercise.id);
    if (video) return embed(video, exercise.name);
    if (exercise.clip) {
      return `<video src="${esc(exercise.clip)}" controls muted playsinline preload="none"
        aria-label="Demonstration of ${esc(exercise.name)}"></video>`;
    }
    return `<p class="demo-unavailable">No embedded tutorial for this exercise.
      <a class="link" href="${esc(demoUrl(exercise.name))}" target="_blank" rel="noopener">Find ${esc(exercise.name)} on YouTube</a></p>`;
  };

  const paint = () => {
    if (!grid) return;
    const terms = query.split(/\s+/).filter(Boolean);
    const list = registry.filter(e => {
      const haystack = `${e.name} ${muscleName(e.primary)} ${(e.equip || []).join(' ')} ${e.pattern}`.toLowerCase();
      return (active === 'all' || e.primary === active || (e.secondary || []).includes(active))
        && (activeEquip === 'all' || (e.equip || []).includes(activeEquip))
        && terms.every(term => haystack.includes(term));
    });
    if (count) count.textContent = `${list.length} movement${list.length === 1 ? '' : 's'}`;
    grid.innerHTML = list.length ? list.map(e => {
      const thumb = e.youtube
        ? `https://i.ytimg.com/vi/${encodeURIComponent(e.youtube)}/hqdefault.jpg`
        : 'assets/img/video-poster.png';
      return `
      <button class="demo-card" type="button" data-demo-ex="${esc(e.id)}" aria-label="Show demo for ${esc(e.name)}">
        <img class="demo-card__thumb" src="${esc(thumb)}" alt="" loading="lazy" width="320" height="180">
        <span class="demo-card__tag">${esc(muscleName(e.primary))}</span>
        <strong>${esc(e.name)}</strong>
        <span class="demo-card__meta">${esc((e.equip || []).map(title).join(' · ') || 'Bodyweight')} &middot; ${e.tier || 'Movement'}</span>
      </button>`;
    }).join('') : '<p class="dim" style="grid-column:1/-1;padding:24px 0">No movements match those filters.</p>';
  };

  const close = () => {
    modal.classList.add('hide');
    body.innerHTML = '';
    trigger?.focus();
    trigger = null;
  };

  const showDemo = (name, content, keepOpen = false) => {
    trigger = document.activeElement;
    if (!keepOpen) {
      document.querySelectorAll('.modal.is-open').forEach(m => m.classList.remove('is-open'));
      document.body.style.overflow = '';
    }
    body.innerHTML = `<h2 id="demoTitle">${esc(name)}</h2>${content}`;
    modal.classList.remove('hide');
    $('#demoClose')?.focus();
    return true;
  };

  const openExerciseDemo = (exercise, keepOpen = false) => {
    if (!exercise) return false;
    const ex = normalize(exercise);
    const steps = stepsFor(ex);
    return showDemo(ex.name, `
      <p class="dim">${esc(muscleName(ex.primary))} &middot; ${esc((ex.equip || []).map(title).join(' · ') || 'Bodyweight')}</p>
      ${playerFor(ex)}
      <ol class="demo-steps">${steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>`, keepOpen);
  };

  const openDemo = id => {
    const exercise = byId(id) || registry.find(e => e.primary === id)
      || curated.find(e => e.id === id || e.muscle === id);
    return openExerciseDemo(exercise);
  };

  const clearFormEmbed = () => {
    const box = document.querySelector('#formModal .video__poster');
    if (box) box.innerHTML = '';
  };

  const exercisePlayer = exercise => playerFor(normalize(exercise));

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-demo-ex], [data-demo]');
    if (!button) return;
    if (button.dataset.demoEx) { openExerciseDemo(byId(button.dataset.demoEx)); return; }
    if (button.dataset.demo) { openDemo(button.dataset.demo); return; }
    const item = document.body.dataset.stage === '04'
      ? S.live?.routine?.[S.live.exIdx ?? 0] : S.routine?.[0];
    const exercise = EX_BY_ID[item?.id];
    if (exercise) openExerciseDemo(normalize(exercise));
    else openDemo(S.muscles?.[0] || 'chest');
  });

  const bindPills = (host, attr, setter) => {
    host?.addEventListener('click', event => {
      const button = event.target.closest(`[data-${attr}]`);
      if (!button) return;
      setter(button.dataset[attr]);
      host.querySelectorAll(`[data-${attr}]`).forEach(b => {
        const on = b === button;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      paint();
    });
  };

  bindPills(filters, 'filter', value => { active = value; });
  bindPills(equipFilters, 'equipment', value => { activeEquip = value; });
  search?.addEventListener('input', () => { query = search.value.trim().toLowerCase(); paint(); });

  $('#demoClose')?.addEventListener('click', close);
  modal.addEventListener('click', event => { if (event.target === modal) close(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !modal.classList.contains('hide')) close();
  });

  globalThis.HezronDemos = { openDemo, openExerciseDemo, exercisePlayer, clearFormEmbed, close };

  const boot = () => {
    const muscles = MUSCLES || [];
    const equipment = EQUIPMENT || [];
    if (filters && muscles.length) {
      for (const m of muscles) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.filter = m.id;
        button.setAttribute('aria-pressed', 'false');
        button.textContent = m.name;
        filters.append(button);
      }
    }
    if (equipFilters && equipment.length) {
      for (const gear of equipment) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.equipment = gear.id;
        button.setAttribute('aria-pressed', 'false');
        button.textContent = gear.name;
        equipFilters.append(button);
      }
    }
    const cached = globalThis.HezronCatalogue?.loadCache?.() || [];
    const source = cached.length ? cached : (EXERCISES || []);
    registry = source.map(normalize);
    paint();
  };

  fetch('assets/data/exercises.json')
    .then(response => response.json())
    .then(list => { curated = Array.isArray(list) ? list : []; boot(); })
    .catch(() => { curated = []; boot(); });
})();
