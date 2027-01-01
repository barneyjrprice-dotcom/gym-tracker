import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demo, demoWorkout, why } from '../demo.js';
import { exerciseColour, rescueSet } from '../rules.js';
import { exerciseStats } from '../stats.js';
import { complete, lastSets } from '../workout.js';

// On every day of a month, as the made-up dates move with the calendar.
const days = Array.from({ length: 30 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i, 9)));

test('the half-done workout shows every colour, as its captions say', () => {
  for (const now of days) {
    const data = demoWorkout(now);
    const colours = data.current.exercises.map(({ id, sets }) => exerciseColour(lastSets(data, id), sets));
    assert.deepEqual(colours, ['green', 'green', 'green', 'amber', 'red', null]);
    assert.ok(data.current.exercises.every((exercise) => why(data, exercise)));
  }
});

test('one more set would lift the amber one to green, and the red one to amber', () => {
  const data = demoWorkout(days[0]);
  const lift = (id) => rescueSet(lastSets(data, id), data.current.exercises.find((exercise) => exercise.id === id).sets, 2)?.colour;
  assert.equal(lift('barbell-curl'), 'green');
  assert.equal(lift('hammer-curl'), 'amber');
});

test('a caption goes once its sets change', () => {
  const data = demoWorkout(days[0]);
  const [row] = data.current.exercises;
  assert.equal(why(data, { ...row, sets: row.sets.slice(1) }), null);
});

test('the twelve weeks behind it have lifts going up, one slipping and one stalled', () => {
  const stats = Object.fromEntries(exerciseStats(demo(days[0])).map((stat) => [stat.exercise.id, stat]));
  assert.ok(stats['barbell-row'].change > 0.05);
  assert.ok(stats['shoulder-press'].change < 0);
  assert.equal(stats['barbell-curl'].stalled, true);
});

test('once it is completed, only the two lifts meant to be stuck say stalled', () => {
  for (const now of days) {
    const stats = exerciseStats(complete(demoWorkout(now), now.toISOString()));
    assert.deepEqual(stats.filter(({ stalled }) => stalled).map(({ exercise }) => exercise.id).sort(), ['barbell-curl', 'shoulder-press']);
  }
});
