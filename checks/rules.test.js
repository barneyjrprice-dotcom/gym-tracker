import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exerciseColour, repsLeft, rescueSet, setColour, setScore, targets } from '../rules.js';

// "100 x 5, 90 x 7" -> [{ weight: 100, reps: 5 }, { weight: 90, reps: 7 }]
function readSets(text) {
  return text.split(',').map((part) => {
    const [weight, reps] = part.split('x').map((n) => Number(n.trim()));
    assert.ok(weight >= 0 && reps > 0, `Can't read the set "${part.trim()}"`);
    return { weight, reps };
  });
}

const lines = readFileSync(new URL('./examples.txt', import.meta.url), 'utf8')
  .split('\n')
  .filter((line) => line.trim() && !line.startsWith('#'));

for (const line of lines) {
  const [last, now, colour, why] = line.split('|').map((part) => part.trim());
  test(`${colour}: ${why}`, () => {
    assert.equal(exerciseColour(readSets(last), readSets(now)), colour);
  });
}

test('the first time an exercise is done it has no colour', () => {
  assert.equal(exerciseColour([], readSets('100 x 5')), null);
});

test('warm-up sets are not scored', () => {
  const last = readSets('100 x 5');
  const now = [{ weight: 60, reps: 10, warmup: true }, ...readSets('100 x 5')];
  assert.equal(exerciseColour(last, now), 'amber');
});

test('belt-weighted pull-ups count bodyweight plus the belt', () => {
  const set = { weight: 20, reps: 6, bodyweight: 80 };
  assert.equal(setScore(set), setScore({ weight: 100, reps: 6 }));
});

test('reps left in a set are worked out from the best set', () => {
  const best = setScore({ weight: 100, reps: 5 });
  assert.equal(repsLeft({ weight: 100, reps: 5 }, best), 0);
  assert.equal(repsLeft({ weight: 90, reps: 5 }, best), 3.9);
  assert.equal(repsLeft({ weight: 60, reps: 5 }, best), 23.3);
  // The fewest reps that count at each weight, and one fewer that doesn't.
  for (const [weight, reps] of [[90, 5], [80, 10], [70, 16], [60, 25]]) {
    assert.ok(repsLeft({ weight, reps }, best) <= 4, `${weight} x ${reps} should count`);
    assert.ok(repsLeft({ weight, reps: reps - 1 }, best) > 4, `${weight} x ${reps - 1} should not`);
  }
});

test('each set gets its own colour', () => {
  assert.equal(setColour({ weight: 100, reps: 5 }, { weight: 102.5, reps: 5 }), 'green');
  assert.equal(setColour({ weight: 90, reps: 7 }, { weight: 90, reps: 6 }), 'red');
  assert.equal(setColour({ weight: 80, reps: 9 }, { weight: 80, reps: 9 }), 'amber');
});

test('targets are one more rep, or the next weight up, and both are green', () => {
  const last = { weight: 100, reps: 5 };
  const options = targets(last, 2.5);
  assert.deepEqual(options, [{ weight: 100, reps: 6 }, { weight: 102.5, reps: 5 }]);
  for (const option of options) assert.equal(setColour(last, option), 'green');
});

test('from red, one hard set gets back to amber', () => {
  const last = readSets('80 x 8, 75 x 9, 70 x 11');
  const now = readSets('80 x 8, 75 x 8, 70 x 10');
  assert.equal(exerciseColour(last, now), 'red');
  assert.deepEqual(rescueSet(last, now), { set: { weight: 70, reps: 10 }, colour: 'amber' });
});

test('from amber, one hard set gets to green', () => {
  const sets = readSets('100 x 5, 100 x 5');
  assert.deepEqual(rescueSet(sets, sets), { set: { weight: 100, reps: 4 }, colour: 'green' });
});

test('nothing is suggested when already green, or when one set cannot help', () => {
  const last = readSets('100 x 5, 100 x 5');
  assert.equal(rescueSet(last, readSets('100 x 6, 100 x 5')), null);
  assert.equal(rescueSet(last, readSets('100 x 5, 100 x 4, 100 x 4')), null);
  assert.equal(rescueSet([], readSets('100 x 5')), null);
});

test('the extra set suggested is one you could really do, not a jump in reps', () => {
  const sets = [{ weight: 42.5, reps: 12 }, { weight: 42.5, reps: 10 }, { weight: 35, reps: 12 }];
  assert.deepEqual(rescueSet(sets, sets), { set: { weight: 42.5, reps: 9 }, colour: 'green' }); // it used to say 35 x 17
});
