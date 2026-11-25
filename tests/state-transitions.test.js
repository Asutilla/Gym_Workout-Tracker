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
} = sandbox.__data;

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
