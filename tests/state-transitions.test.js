import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const sourceDir = new URL('../src/', import.meta.url);
const source = await readFile(new URL('assets/js/data-integrity.js', sourceDir), 'utf8');
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(`${source}\nglobalThis.__data = WorkoutData;`, sandbox);
const {
  changeEquipmentSelection,
  changeMuscleSelection,
  convertWeight,
  clearHistory,
  advancePhase,
  hydratePhase,
} = sandbox.__data;

test('live phases advance only on their own action', () => {
  assert.equal(advancePhase('ready', 'start'), 'setActive');
  assert.equal(advancePhase('setActive', 'complete'), 'ready');
  assert.equal(advancePhase('ready', 'rest'), 'resting');
  assert.equal(advancePhase('resting', 'end'), 'ready');
  assert.equal(advancePhase('ready', 'complete'), 'ready', 'invalid action is a no-op');
});

test('a legacy live session hydrates to a valid phase', () => {
  assert.equal(hydratePhase({ resting: false }), 'ready');
  assert.equal(hydratePhase({ resting: true }), 'resting');
  assert.equal(hydratePhase({ phase: 'setActive' }), 'setActive');
  assert.equal(hydratePhase({
    entries: [{ sets: [{ status: 'started' }] }],
  }), 'setActive');
});

test('equipment changes invalidate a generated routine', () => {
  const previousRoutine = [{ id: 'inclinedb', sets: [] }];
  const nextState = changeEquipmentSelection(previousRoutine, ['dumbbells'], ['dumbbells', 'bench']);
  assert.equal(nextState.routine, null);
  assert.deepEqual(JSON.parse(JSON.stringify(nextState.equipment)), ['dumbbells', 'bench']);
});

test('muscle changes invalidate a generated routine', () => {
  const previousRoutine = [{ id: 'inclinedb', sets: [] }];
  const nextState = changeMuscleSelection(previousRoutine, ['chest'], ['chest', 'triceps']);
  assert.equal(nextState.routine, null);
  assert.deepEqual(JSON.parse(JSON.stringify(nextState.muscles)), ['chest', 'triceps']);
});

test('unit conversion keeps kilogram and pound values consistent', () => {
  assert.equal(convertWeight(100, 'kg', 'lb'), 220.46);
  assert.equal(convertWeight(220.462, 'lb', 'kg'), 100);
  assert.equal(convertWeight(100, 'kg', 'kg'), 100);
});

test('clearing history preserves an explicit empty state', () => {
  const state = clearHistory({ history: { title: 'Session' }, past: [{ title: 'Past' }], routine: [] });
  assert.equal(state.history, null);
  assert.deepEqual(JSON.parse(JSON.stringify(state.past)), []);
});
