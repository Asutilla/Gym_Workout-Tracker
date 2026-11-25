import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const sourceDir = new URL('../src/', import.meta.url);
const source = await readFile(new URL('assets/js/data-integrity.js', sourceDir), 'utf8');
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(`${source}\nglobalThis.__data = WorkoutData;`, sandbox);
const { normalizeSessionCsv, normalizeCsvRow } = sandbox.__data;

test('session CSV rows include only normalized set values', () => {
  const rows = normalizeSessionCsv({
    title: 'Chest Session',
    date: 'Nov 24, 2026',
    duration: 48,
    exercises: [
      { name: 'Incline Press', muscle: 'Chest', sets: [
        { n: 1, type: 'WARMUP', weight: 20, reps: 10 },
        { n: 2, type: 'WORKING', weight: 30, reps: 8, done: true },
      ] },
    ],
  });

  assert.deepEqual(JSON.parse(JSON.stringify(rows[0])), ['Workout', 'Chest Session']);
  assert.deepEqual(JSON.parse(JSON.stringify(rows.at(-1))), [1, 'Incline Press', 'Chest', 2, 'WORKING', 30, 8]);
});

test('CSV rows escape commas, quotes, and line breaks', () => {
  assert.deepEqual(normalizeCsvRow(['A, B', 'He said "yes"', 'line 1\nline 2']), [
    '"A, B"', '"He said ""yes"""', '"line 1\nline 2"',
  ]);
});
