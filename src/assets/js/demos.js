/* Exercise demos: one shared viewer for the form library and the workout flow.
   The catalogue is plain JSON so it stays auditable and easy to extend. */
(() => {
  const $ = selector => document.querySelector(selector);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const title = id => id.charAt(0).toUpperCase() + id.slice(1);

  // Workout tutorials use exercise IDs. The separate muscle library keeps its
  // own featured examples and never supplies a fallback for a named movement.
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

  const grid = $('#demoGrid');
  const filters = $('#demoFilters');
  const equipFilters = $('#demoEquipFilters');
  let modal = $('#demoModal');
  let body = $('#demoModalBody');

  // Workout pages do not ship the library markup, so the viewer creates its
  // own dialog. That keeps openDemo() identical everywhere.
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

  let catalogue = [];
  let active = 'all';
  let activeEquip = 'all';
  let trigger = null;

  const paint = () => {
    if (!grid) return;
    const list = catalogue.filter(e =>
      (active === 'all' || e.muscle === active) &&
      (activeEquip === 'all' || e.equipment === activeEquip));
    grid.innerHTML = list.map(e => {
      const media = e.youtube
        ? `<img class="demo-card__thumb" src="https://i.ytimg.com/vi/${encodeURIComponent(e.youtube)}/hqdefault.jpg"
                alt="" loading="lazy" width="320" height="180">`
        : `<video class="demo-card__clip" src="${esc(e.clip)}" muted loop playsinline
                autoplay preload="none" aria-hidden="true" tabindex="-1"></video>`;
      return `
      <button class="demo-card" type="button" data-demo="${esc(e.muscle)}">
        ${media}
        <span class="demo-card__tag">${esc(title(e.muscle))}</span>
        <strong>${esc(e.name)}</strong>
        <span class="demo-card__meta">${esc(e.equipment)} &middot; ${e.steps.length} steps</span>
      </button>`;
    }).join('');
  };

  const close = () => {
    modal.classList.add('hide');
    // Drop the player so an embedded video cannot keep playing off-screen.
    body.innerHTML = '';
    trigger?.focus();
    trigger = null;
  };

  const embed = (videoId, name) => `<iframe class="demo-video" title="YouTube demonstration of ${esc(name)}"
       src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0&amp;modestbranding=1"
       allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
       allowfullscreen loading="lazy"></iframe>`;

  const exercisePlayer = exercise => {
    const id = exercise.id.replace(/^(?:alt:)?(?:gen:)?/, '');
    const key = Object.hasOwn(exerciseVideos, id)
      ? id : EXERCISES.find(item => item.name === exercise.name)?.id;
    const videoId = Object.hasOwn(exerciseVideos, key) ? exerciseVideos[key] : null;
    if (videoId) return embed(videoId, exercise.name);
    return `<p class="demo-unavailable">No embedded tutorial for this exercise.
      <a class="link" href="${esc(demoUrl(exercise.name))}" target="_blank" rel="noopener">Find ${esc(exercise.name)} on YouTube</a></p>`;
  };

  const clearFormEmbed = () => {
    const box = document.querySelector('#formModal .video__poster');
    if (box) box.innerHTML = '';
  };

  const showDemo = (name, content) => {
    // A demo launched from the swap or form station must appear above it,
    // not behind a modal the athlete would have to close first.
    trigger = document.activeElement;
    document.querySelectorAll('.modal.is-open').forEach(m => m.classList.remove('is-open'));
    document.body.style.overflow = '';
    body.innerHTML = `<h2 id="demoTitle">${esc(name)}</h2>${content}`;
    modal.classList.remove('hide');
    $('#demoClose')?.focus();
    return true;
  };

  const openExerciseDemo = exercise => showDemo(exercise.name, exercisePlayer(exercise));

  const openDemo = id => {
    const exercise = catalogue.find(e => e.id === id || e.muscle === id);
    if (!exercise) return false;
    const player = exercise.youtube
      ? embed(exercise.youtube, exercise.name)
      : `<video src="${esc(exercise.clip || exercise.demo || '')}" controls muted playsinline preload="none"
             aria-label="Demonstration of ${esc(exercise.name)}"></video>`;
    return showDemo(exercise.name, `
      <p class="dim">${esc(title(exercise.muscle))} &middot; ${esc(exercise.equipment)}</p>
      ${player}
      <ol class="demo-steps">${exercise.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>`);
  };

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-demo]');
    if (!button) return;
    if (button.dataset.demo) { openDemo(button.dataset.demo); return; }
    const item = document.body.dataset.stage === '04'
      ? S.live?.routine?.[S.live.exIdx ?? 0] : S.routine?.[0];
    const exercise = EX_BY_ID[item?.id];
    if (exercise) openExerciseDemo(exercise);
    else openDemo(S.muscles?.[0] || catalogue[0]?.muscle || 'chest');
  });

  filters?.addEventListener('click', event => {
    const button = event.target.closest('[data-filter]');
    if (!button) return;
    active = button.dataset.filter;
    filters.querySelectorAll('[data-filter]').forEach(b => {
      const on = b === button;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    paint();
  });

  equipFilters?.addEventListener('click', event => {
    const button = event.target.closest('[data-equipment]');
    if (!button) return;
    activeEquip = button.dataset.equipment;
    equipFilters.querySelectorAll('[data-equipment]').forEach(b => {
      const on = b === button;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    paint();
  });

  $('#demoClose')?.addEventListener('click', close);
  modal.addEventListener('click', event => { if (event.target === modal) close(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !modal.classList.contains('hide')) close();
  });

  globalThis.HezronDemos = { openDemo, openExerciseDemo, exercisePlayer, clearFormEmbed };

  fetch('assets/data/exercises.json')
    .then(response => response.json())
    .then(list => {
      catalogue = Array.isArray(list) ? list : [];
      if (grid && filters) {
        for (const id of [...new Set(catalogue.map(e => e.muscle))].sort()) {
          const button = document.createElement('button');
          button.type = 'button';
          button.dataset.filter = id;
          button.setAttribute('aria-pressed', 'false');
          button.textContent = title(id);
          filters.append(button);
        }
        for (const gear of [...new Set(catalogue.map(e => e.equipment))].sort()) {
          const button = document.createElement('button');
          button.type = 'button';
          button.dataset.equipment = gear;
          button.setAttribute('aria-pressed', 'false');
          button.textContent = title(gear);
          equipFilters?.append(button);
        }
      }
      paint();
    })
    .catch(() => { if (grid) grid.innerHTML = '<p class="dim">The form library could not be loaded.</p>'; });
})();
