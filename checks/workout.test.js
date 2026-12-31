import { test } from 'node:test';
import assert from 'node:assert/strict';
import { complete, lastSets, nextSession, start } from '../workout.js';

const fresh = () => ({
  routine: [
    { id: 'pull', name: 'Pull day', exercises: [{ id: 'row', name: 'Row' }, { id: 'curl', name: 'Curl' }] },
    { id: 'push', name: 'Push day', exercises: [{ id: 'bench', name: 'Bench' }] },
  ],
  next: 0, log: [], current: null,
});
const does = (data, sets) => {
  const going = start(data, '2027-01-01T10:00:00Z');
  going.current.exercises[0].sets = sets;
  return complete(going, '2027-01-01T11:00:00Z');
};

test('completing a session brings up the next one, then goes back to the start', () => {
  let data = fresh();
  assert.equal(nextSession(data).name, 'Pull day');
  data = does(data, [{ weight: 80, reps: 8 }]);
  assert.equal(nextSession(data).name, 'Push day');
  data = does(data, [{ weight: 60, reps: 8 }]);
  assert.equal(nextSession(data).name, 'Pull day');
});

test('a session with nothing logged is not saved, and stays next', () => {
  const data = does(fresh(), []);
  assert.equal(data.log.length, 0);
  assert.equal(nextSession(data).name, 'Pull day');
});

test('a saved session keeps its start and finish times', () => {
  const [session] = does(fresh(), [{ weight: 80, reps: 8 }]).log;
  assert.equal(session.started, '2027-01-01T10:00:00Z');
  assert.equal(session.finished, '2027-01-01T11:00:00Z');
});

test('last time means the last time that exercise was actually done', () => {
  let data = does(fresh(), [{ weight: 80, reps: 8 }]);
  data = does(data, [{ weight: 60, reps: 8 }]);
  assert.deepEqual(lastSets(data, 'row'), [{ weight: 80, reps: 8 }]);
  assert.deepEqual(lastSets(data, 'curl'), []); // skipped that day
});

test('warm-ups are remembered, but kept apart from the sets to beat', () => {
  const data = does(fresh(), [{ weight: 40, reps: 10, warmup: true }, { weight: 80, reps: 8 }]);
  assert.deepEqual(lastSets(data, 'row'), [{ weight: 80, reps: 8 }]);
  assert.deepEqual(lastSets(data, 'row', true), [{ weight: 40, reps: 10, warmup: true }]);
});
