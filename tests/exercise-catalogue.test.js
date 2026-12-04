import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const sourceDir = new URL('../src/', import.meta.url);
const MUSCLES = [
  'chest', 'back', 'shoulders', 'traps', 'biceps', 'triceps', 'forearms',
  'abs', 'obliques', 'quads', 'glutes', 'hamstrings', 'calves',
];

test('demo catalogue covers every muscle group with a resolvable clip', async () => {
  const list = JSON.parse(await readFile(new URL('assets/data/exercises.json', sourceDir), 'utf8'));

  assert.equal(list.length, 13);
  assert.equal(new Set(list.map(e => e.id)).size, 13, 'ids are unique');
  assert.deepEqual(
    [...new Set(list.map(e => e.muscle))].sort(),
    [...MUSCLES].sort(),
    'exactly one demo per muscle id',
  );

  for (const exercise of list) {
    assert.ok(exercise.name && exercise.equipment, `${exercise.id} has a name and equipment`);
    assert.ok(exercise.steps.length >= 4 && exercise.steps.length <= 7,
      `${exercise.id} has 4 to 7 steps`);
    assert.match(exercise.youtube, /^[A-Za-z0-9_-]{11}$/, `${exercise.id} has a YouTube video id`);
    assert.ok(existsSync(new URL(exercise.clip, sourceDir)),
      `${exercise.id} clip resolves: ${exercise.clip}`);
  }
  assert.equal(new Set(list.map(e => e.youtube)).size, list.length, 'each demo has its own video');

  assert.ok(existsSync(new URL('assets/media/demos/NOTICE.md', sourceDir)), 'attribution notice exists');
});
