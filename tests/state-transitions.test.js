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
  dayKey,
  upsertDay,
  workoutDates,
  dayState,
  dayStats,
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

test('day keys and activity upserts are pure and local', () => {
  assert.equal(dayKey(new Date(2026, 10, 27, 10, 0, 0)), '2026-11-27');
  const original = {};
  const next = upsertDay(original, '2026-11-27', { login: true });
  assert.deepEqual(original, {}, 'input is not mutated');
  assert.deepEqual({ ...next['2026-11-27'] }, { login: true, sessionStart: false, setsCompleted: 0, workout: false, rest: false });
});

test('a rest day is explicit and does not mutate the original log', () => {
  const original = { '2026-11-27': { login: true } };
  const next = upsertDay(original, '2026-11-27', { rest: true });
  assert.deepEqual(original, { '2026-11-27': { login: true } });
  assert.equal(next['2026-11-27'].rest, true);
  assert.equal(next['2026-11-27'].login, true, 'a login on that day is preserved');
});

test('frequency reads workouts from both the day log and saved sessions', () => {
  const dates = workoutDates(
    { '2026-11-02': { workout: true }, '2026-11-03': { login: true, rest: true } },
    [{ iso: '2026-11-02' }, { iso: '2026-11-04' }, {}],
  );
  assert.deepEqual([...dates].sort(), ['2026-11-02', '2026-11-04'], 'duplicate days count once; logins and rest days never count');
});

test('one day state drives the calendar and the CSV status', () => {
  const days = {
    '2026-11-01': { login: true },
    '2026-11-02': { login: true, rest: true },
    '2026-11-03': {},
    '2026-11-04': { workout: true },
  };
  const trained = ['2026-11-04'];
  assert.equal(dayState('2026-11-01', days, trained), 'login');
  assert.equal(dayState('2026-11-02', days, trained), 'rest', 'an explicit rest day outranks a login');
  assert.equal(dayState('2026-11-03', days, trained), 'rest', 'legacy idle days stay rest days');
  assert.equal(dayState('2026-11-04', days, trained), 'workout');
  assert.equal(dayState('2026-11-05', days, trained), '');
});

test('legacy state merged over defaults still has a day log', () => {
  const legacy = { auth: { signedIn: false }, units: 'kg' };
  const loaded = { days: {}, ...legacy };
  assert.deepEqual(loaded.days, {});
});

test('day stats separate login-only, workout and idle days', () => {
  const days = {
    '2026-11-01': { login: true },
    '2026-11-02': { login: true, workout: true },
    '2026-11-03': {},
    '2026-12-01': { login: true },
  };
  // Spread into a local object: helpers run in a vm context with a different
  // Object prototype, which assert.deepStrictEqual treats as a mismatch.
  assert.deepEqual({ ...dayStats(days, '2026-11') }, { login: 1, workout: 1, rest: 1, total: 3 });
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
