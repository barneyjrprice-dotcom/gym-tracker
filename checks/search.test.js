import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { search } from '../search.js';
import { exercises, muscles } from '../exercises.js';

const lines = readFileSync(new URL('./search.txt', import.meta.url), 'utf8').split('\n').filter((line) => line.trim() && !line.startsWith('#'));
for (const line of lines) {
  const [typed, expected] = line.split('|').map((part) => part.trim());
  test(`search "${typed}" finds ${expected}`, () => {
    const first = search(exercises, typed).found.slice(0, 6).map(({ name }) => name);
    assert.ok(first.includes(expected), `Got: ${first.join(', ')}`);
  });
}

test('nonsense finds nothing, and an empty box shows everything', () => {
  assert.deepEqual(search(exercises, 'xqzzv').found, []);
  assert.equal(search(exercises, '  ').found.length, exercises.length);
});

test('when nothing fits everything asked for, it says so and keeps the right muscle', () => {
  const { found, all } = search(exercises, 'rear delts no equipment');
  assert.equal(all, false);
  assert.equal(found[0].name, 'Rear delt fly');
  assert.ok(!found.some(({ name }) => name === 'Dips'));
});

test('every exercise has a muscle from the list, a step and its own id and name', () => {
  for (const { name, muscle, step } of exercises) assert.ok(name && muscles.includes(muscle) && step > 0, name);
  assert.equal(new Set(exercises.map(({ id }) => id)).size, exercises.length);
  assert.equal(new Set(exercises.map(({ name }) => name.toLowerCase())).size, exercises.length);
});
