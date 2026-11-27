/* Exercise demos: one shared viewer for the form library and the workout flow.
   The catalogue is plain JSON so it stays auditable and easy to extend. */
(() => {
  const $ = selector => document.querySelector(selector);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const title = id => id.charAt(0).toUpperCase() + id.slice(1);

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
    grid.innerHTML = list.map(e => `
      <button class="demo-card" type="button" data-demo="${esc(e.muscle)}">
        <video class="demo-card__clip" src="${esc(e.clip)}" muted loop playsinline
               autoplay preload="metadata" aria-hidden="true" tabindex="-1"></video>
        <span class="demo-card__tag">${esc(title(e.muscle))}</span>
        <strong>${esc(e.name)}</strong>
        <span class="demo-card__meta">${esc(e.equipment)} &middot; ${e.steps.length} steps</span>
      </button>`).join('');
  };

  const close = () => {
    modal.classList.add('hide');
    trigger?.focus();
    trigger = null;
  };

  const cachedExercises = () => globalThis.HezronCatalogue?.loadCache?.() || [];

  const openDemo = id => {
    let exercise = catalogue.find(e => e.muscle === id || e.id === id);
    // Admin-edited clip and steps win over the bundled fallback.
    const cached = cachedExercises().find(e =>
      e.id === id || e.primary_muscle === id || e.primary === id);
    if (cached) {
      exercise = {
        name: cached.name || exercise?.name || id,
        muscle: cached.primary_muscle || cached.primary || exercise?.muscle || id,
        equipment: (cached.equip || []).join(', ') || exercise?.equipment || '',
        clip: cached.clip_path || exercise?.clip || '',
        steps: cached.demo_steps?.length ? cached.demo_steps : (exercise?.steps || []),
      };
    }
    if (!exercise) return false;
    trigger = document.activeElement;
    body.innerHTML = `
      <h2 id="demoTitle">${esc(exercise.name)}</h2>
      <p class="dim">${esc(title(exercise.muscle))} &middot; ${esc(exercise.equipment)}</p>
      <video src="${esc(exercise.clip || exercise.demo || '')}" controls muted playsinline preload="metadata"
             aria-label="Demonstration of ${esc(exercise.name)}"></video>
      <ol class="demo-steps">${exercise.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>`;
    modal.classList.remove('hide');
    $('#demoClose')?.focus();
    return true;
  };

  // A button without an explicit id follows the current workout context.
  const contextMuscle = () => {
    try {
      const state = JSON.parse(localStorage.getItem('hezron.ascension.v1') || '{}');
      const first = state.live?.routine?.[0] || state.routine?.[0];
      // Routine entries carry an exercise id (e.g. "inclinedb"), which is not
      // a catalogue muscle id. Prefer the selected muscle group.
      return first?.muscle || state.muscles?.[0] || catalogue[0]?.muscle || 'chest';
    } catch { return 'chest'; }
  };

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-demo]');
    if (button) openDemo(button.dataset.demo || contextMuscle());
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

  globalThis.HezronDemos = { openDemo };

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
