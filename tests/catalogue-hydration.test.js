import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const sourceDir = new URL('../src/', import.meta.url);
const noop = () => {};
const source = {
  app: await readFile(new URL('assets/js/app.js', sourceDir), 'utf8'),
  catalogue: await readFile(new URL('assets/js/catalogue.js', sourceDir), 'utf8'),
};

function loadApp(storage) {
  const sandbox = {
    console, structuredClone, fetch: async () => ({ ok: false }),
    localStorage: storage,
    window: { addEventListener: noop, HEZRON_API: 'http://127.0.0.1:8000' },
    document: {
      body: { dataset: { stage: '' } }, addEventListener: noop,
      querySelector: () => null, querySelectorAll: () => [],
      createElement: () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop }, append: noop, setAttribute: noop, addEventListener: noop }),
      createElementNS: () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop }, append: noop, setAttribute: noop, addEventListener: noop }),
    },
    location: { href: '' }, setTimeout, clearTimeout, setInterval, clearInterval,
    URLSearchParams,
  };
  vm.createContext(sandbox);
  vm.runInContext(source.app + '\nglobalThis.__api = { EXERCISES, EX_BY_ID, hydrateExercises };', sandbox);
  vm.runInContext(source.catalogue, sandbox);
  return sandbox;
}

test('hydration preserves the bundled catalogue and rebuilds the id index', async () => {
  const storage = { getItem: () => null, setItem: noop, removeItem: noop };
  const sandbox = loadApp(storage);
  const before = sandbox.__api.EXERCISES.length;

  sandbox.__api.hydrateExercises(sandbox.__api.EXERCISES.map(e => ({ ...e })));

  assert.equal(sandbox.__api.EXERCISES.length, before);
  assert.equal(Object.keys(sandbox.__api.EX_BY_ID).length, before);
  assert.equal(sandbox.__api.EX_BY_ID.inclinedb.name, 'Inclined Dumbbell Bench Press');
});

test('hydration normalises API field names to the generator shape', async () => {
  const storage = { getItem: () => null, setItem: noop, removeItem: noop };
  const sandbox = loadApp(storage);
  sandbox.__api.hydrateExercises([{
    id: 'api1', name: 'API Lift', short_name: 'API', primary_muscle: 'back',
    secondary_muscles: ['biceps'], equip: ['barbell'], pattern: 'Pull', tier: 'II',
    clip_path: 'assets/media/demos/back.mp4', cue: 'Pull', targets: ['Lats'], mistakes: [],
  }]);

  const ex = sandbox.__api.EX_BY_ID.api1;
  assert.equal(ex.primary, 'back');
  assert.deepEqual(ex.secondary, ['biceps']);
  assert.equal(ex.short, 'API');
  assert.equal(ex.video, 'assets/media/demos/back.mp4');
});

test('hydration re-applies swapped alt entries', async () => {
  const alt = { name: 'Swapped Press', primary: 'chest', secondary: [], equip: ['dumbbells'], pattern: 'Press', tier: 'I' };
  const storage = {
    getItem: key => key === 'hezron.ascension.v1' ? JSON.stringify({ alts: { 'alt:test': alt } }) : null,
    setItem: noop, removeItem: noop,
  };
  const sandbox = loadApp(storage);
  sandbox.__api.hydrateExercises(sandbox.__api.EXERCISES.map(e => ({ ...e })));

  assert.equal(sandbox.__api.EX_BY_ID['alt:test'].name, 'Swapped Press');
  assert.equal(sandbox.__api.EX_BY_ID['alt:test'].short, 'Swapped Press');
});

test('archived exercises stay resolvable by id without entering the generator', async () => {
  const storage = { getItem: () => null, setItem: noop, removeItem: noop };
  const sandbox = loadApp(storage);
  sandbox.__api.hydrateExercises([
    { id: 'live1', name: 'Live', primary_muscle: 'chest', equip: [], archived_at: null },
    { id: 'old1', name: 'Old', primary_muscle: 'back', equip: [], archived_at: '2026-11-28T00:00:00Z' },
  ]);

  assert.equal(sandbox.__api.EXERCISES.length, 1);
  assert.equal(sandbox.__api.EX_BY_ID.old1.name, 'Old');
});

test('an empty API list clears the cached index', async () => {
  const storage = { getItem: () => null, setItem: noop, removeItem: noop };
  const sandbox = loadApp(storage);
  assert.equal(sandbox.__api.hydrateExercises([]), true);
  assert.equal(sandbox.__api.EXERCISES.length, 0);
});

test('a missing cache leaves the bundled catalogue intact', async () => {
  const storage = { getItem: () => null, setItem: noop, removeItem: noop };
  const sandbox = loadApp(storage);
  assert.equal(sandbox.HezronCatalogue.loadCache(), null);
  assert.ok(sandbox.__api.EXERCISES.length > 0);
});
