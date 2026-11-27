/* Form library: one demonstrable movement per muscle group.
   The catalogue is plain JSON so it stays auditable and easy to extend. */
(() => {
  const $ = selector => document.querySelector(selector);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const title = id => id.charAt(0).toUpperCase() + id.slice(1);

  const grid = $('#demoGrid');
  const filters = $('#demoFilters');
  const modal = $('#demoModal');
  const body = $('#demoModalBody');
  if (!grid || !modal) return;

  let catalogue = [];
  let active = 'all';
  let trigger = null;

  const paint = () => {
    const list = catalogue.filter(e => active === 'all' || e.muscle === active);
    grid.innerHTML = list.map(e => `
      <button class="demo-card" type="button" data-demo="${esc(e.muscle)}">
        <span class="demo-card__tag">${esc(title(e.muscle))}</span>
        <strong>${esc(e.name)}</strong>
        <span class="demo-card__meta">${esc(e.equipment)} &middot; ${e.steps.length} steps</span>
      </button>`).join('');
    grid.querySelectorAll('[data-demo]').forEach(button =>
      button.addEventListener('click', () => openDemo(button.dataset.demo)));
  };

  const close = () => {
    modal.classList.add('hide');
    trigger?.focus();
    trigger = null;
  };

  const openDemo = id => {
    const exercise = catalogue.find(e => e.muscle === id || e.id === id);
    if (!exercise) return;
    trigger = document.activeElement;
    body.innerHTML = `
      <h2 id="demoTitle">${esc(exercise.name)}</h2>
      <p class="dim">${esc(title(exercise.muscle))} &middot; ${esc(exercise.equipment)}</p>
      <video src="${esc(exercise.clip)}" controls muted playsinline preload="metadata"
             aria-label="Demonstration of ${esc(exercise.name)}"></video>
      <ol class="demo-steps">${exercise.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>`;
    modal.classList.remove('hide');
    $('#demoClose')?.focus();
  };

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
      for (const id of [...new Set(catalogue.map(e => e.muscle))].sort()) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.filter = id;
        button.setAttribute('aria-pressed', 'false');
        button.textContent = title(id);
        filters?.append(button);
      }
      paint();
    })
    .catch(() => { grid.innerHTML = '<p class="dim">The form library could not be loaded.</p>'; });
})();
