import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const sourceDir = new URL('../src/', import.meta.url);

async function loadAnatomy() {
  const source = await readFile(new URL('assets/js/anatomy.js', sourceDir), 'utf8');
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(`${source}\nglobalThis.__anatomy = ANATOMY;`, sandbox);
  return sandbox.__anatomy;
}

async function loadApp() {
  const source = await readFile(new URL('assets/js/app.js', sourceDir), 'utf8');
  const noop = () => {};
  const sandbox = {
    console,
    structuredClone,
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    window: { addEventListener: noop },
    document: {
      body: { dataset: { stage: '' } },
      addEventListener: noop,
      querySelector: () => null,
      querySelectorAll: () => [],
      createElement: () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop }, append: noop, setAttribute: noop, addEventListener: noop }),
      createElementNS: () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop }, append: noop, setAttribute: noop, addEventListener: noop }),
    },
    location: { href: '' },
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
  };

  vm.createContext(sandbox);
  vm.runInContext(`${source}
globalThis.__appTest = {
  MUSCLES,
  EXERCISES,
  EX_BY_ID,
  bestFor,
  generateRoutine,
  targetStats: typeof targetStats === 'function' ? targetStats : undefined,
  TARGET_WEIGHTS: typeof TARGET_WEIGHTS === 'object' ? TARGET_WEIGHTS : undefined,
  setState(patch) { Object.assign(S, patch); },
};`, sandbox);

  return sandbox.__appTest;
}

test('body targeting exposes thirteen groups with a distinct oblique region', async () => {
  const app = await loadApp();
  const anatomy = await loadAnatomy();
  const builder = await readFile(new URL('assets/js/builder.js', sourceDir), 'utf8');
  const musclesPage = await readFile(new URL('muscles.html', sourceDir), 'utf8');

  assert.equal(app.MUSCLES.length, 13);
  assert.ok(app.MUSCLES.some(m => m.id === 'abs'));
  assert.ok(app.MUSCLES.some(m => m.id === 'obliques' && m.group === 'core'));
  assert.equal(new Set(anatomy.muscles.map(m => m.group)).size, 13);
  assert.ok(anatomy.muscles.some(m => m.group === 'obliques'));
  assert.match(builder, /ANATOMY\.muscles/);
  assert.doesNotMatch(builder, /of 12|12 zones/);
  assert.match(musclesPage, /0 of 13/);
  assert.doesNotMatch(musclesPage, /0 of 12/);
});

test('every muscle group has two primary movements so swap alternatives are never empty', async () => {
  const app = await loadApp();

  for (const muscle of app.MUSCLES) {
    const primary = app.EXERCISES.filter(ex => ex.primary === muscle.id);
    assert.ok(primary.length >= 2, `${muscle.id} has at least two primary exercises`);
    assert.equal(new Set(primary.map(ex => ex.id)).size, primary.length, `${muscle.id} ids are unique`);
    assert.ok(primary.every(ex => ex.equip.length && ex.cue && ex.name), `${muscle.id} entries are complete`);
  }
});

test('target index weights primary muscles above secondary and unlocks obliques', async () => {
  const app = await loadApp();

  assert.equal(typeof app.targetStats, 'function');
  assert.equal(app.TARGET_WEIGHTS.primary, 1);
  assert.equal(app.TARGET_WEIGHTS.secondary, 0.35);

  const stats = app.targetStats('obliques', ['bodyweight']);
  assert.ok(stats.availableCount >= 1);
  assert.ok(stats.coverage > 0);
  assert.equal(app.bestFor('obliques', ['bodyweight']), 'sideplank');
  assert.equal(app.EX_BY_ID[app.bestFor('obliques', ['bodyweight'])].primary, 'obliques');
  assert.equal(app.bestFor('chest', ['dumbbells', 'bench']), 'inclinedb');
});

test('oblique movements are primary targets and support the existing core lifts', async () => {
  const app = await loadApp();

  for (const id of ['sideplank', 'woodchop']) {
    assert.equal(app.EX_BY_ID[id]?.primary, 'obliques');
  }
  for (const id of ['crunch', 'plank', 'goblet']) {
    assert.ok(app.EX_BY_ID[id].secondary.includes('obliques'));
  }
});

test('routine generation includes an oblique target when obliques are selected', async () => {
  const app = await loadApp();

  app.setState({ muscles: ['obliques'], equipment: ['bodyweight'] });
  const routine = app.generateRoutine();

  assert.ok(routine.length > 0);
  assert.ok(routine.some(item => app.EX_BY_ID[item.id].primary === 'obliques'));
  assert.equal(new Set(routine.map(item => item.id)).size, routine.length);
});
