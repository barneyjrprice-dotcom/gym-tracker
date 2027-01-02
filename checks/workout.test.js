import { test } from 'node:test';
import assert from 'node:assert/strict';
import { complete, deleteWorkout, justDone, lastSets, nextSession, reopen, start } from '../workout.js';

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

// Three workouts on different days: Pull, Push, Pull. Push is next.
const three = () => ['01', '02', '03'].reduce((data, day, i) => {
  const going = start(data, `2027-01-${day}T10:00:00Z`);
  going.current.exercises[0].sets = [{ weight: 80 + i, reps: 8 }];
  return complete(going, `2027-01-${day}T11:00:00Z`);
}, fresh());

test('deleting the latest workout goes back to the one before, and its session comes up again', () => {
  const data = deleteWorkout(three(), '2027-01-03T11:00:00Z');
  assert.equal(data.log.length, 2);
  assert.deepEqual(lastSets(data, 'row'), [{ weight: 80, reps: 8 }]); // day one is what to beat now
  assert.equal(nextSession(data).name, 'Pull day');
});

test('deleting an older workout leaves the rest, and what is next, alone', () => {
  const data = deleteWorkout(three(), '2027-01-01T11:00:00Z');
  assert.deepEqual(data.log.map(({ name }) => name), ['Push day', 'Pull day']);
  assert.deepEqual(lastSets(data, 'row'), [{ weight: 82, reps: 8 }]);
  assert.equal(nextSession(data).name, 'Push day');
});

test('deleting a workout never touches the one you are in the middle of', () => {
  const going = start(three(), '2027-01-04T10:00:00Z');
  const data = deleteWorkout(going, '2027-01-03T11:00:00Z');
  assert.deepEqual(data.current, going.current);
  assert.equal(nextSession(data).name, 'Push day');
});

test('deleting the only workout is like starting fresh', () => {
  const one = does(fresh(), [{ weight: 80, reps: 8 }]);
  assert.deepEqual(deleteWorkout(one, one.log[0].finished), fresh());
});

const logs = (data, at, sets) => ({ ...data, current: { ...data.current, exercises: data.current.exercises.map((exercise, i) => (i === at ? { ...exercise, sets } : exercise)) } });

test('completed by accident: it carries on where it was, and the routine moves on only once', () => {
  const before = three();
  const soon = '2027-01-03T11:05:00Z';
  let data = reopen(before, justDone(before, soon).finished, soon);
  assert.deepEqual(data.current.exercises.map(({ id, sets }) => [id, sets.length]), [['row', 1], ['curl', 0]]); // the ones not done yet are back too
  assert.deepEqual(lastSets(data, 'row'), [{ weight: 80, reps: 8 }]); // compared with the time before, not with itself
  data = complete(logs(data, 1, [{ weight: 30, reps: 10 }]), '2027-01-03T11:30:00Z');
  assert.equal(data.log.length, 3);
  assert.equal(data.log[2].exercises.length, 2);
  assert.equal(data.log[2].finished, '2027-01-03T11:30:00Z');
  assert.equal(nextSession(data).name, nextSession(before).name);
  assert.deepEqual(Object.keys(data.log[2]).sort(), Object.keys(before.log[2]).sort()); // nothing left over from editing
});

test('editing an old workout changes it in place and keeps its date', () => {
  const before = three();
  let data = reopen(before, '2027-01-01T11:00:00Z', '2027-01-09T09:00:00Z');
  assert.deepEqual(lastSets(data, 'row'), []); // it was the first time
  data = complete(logs(data, 0, [{ weight: 85, reps: 8 }]), '2027-01-09T09:05:00Z');
  assert.deepEqual(data.log.map(({ finished }) => finished), before.log.map(({ finished }) => finished));
  assert.deepEqual(data.log[0].exercises[0].sets, [{ weight: 85, reps: 8 }]);
  assert.deepEqual(data.log.slice(1), before.log.slice(1));
  assert.equal(data.next, before.next);
});

test('backing out of an edit leaves the saved workout as it was', () => {
  const before = three();
  const data = logs(reopen(before, '2027-01-01T11:00:00Z', '2027-01-09T09:00:00Z'), 0, []);
  assert.deepEqual({ ...data, current: null }, before);
});

test('deleting every set while editing deletes the workout', () => {
  const data = complete(logs(reopen(three(), '2027-01-02T11:00:00Z', '2027-01-09T09:00:00Z'), 0, []), '2027-01-09T09:05:00Z');
  assert.deepEqual(data.log.map(({ name }) => name), ['Pull day', 'Pull day']);
  assert.equal(data.current, null);
});

test('a past workout cannot be opened in the middle of another one', () => {
  const going = start(three(), '2027-01-04T10:00:00Z');
  assert.equal(reopen(going, '2027-01-03T11:00:00Z', '2027-01-04T10:01:00Z'), going);
  assert.equal(justDone(going, '2027-01-03T11:01:00Z'), null);
});

test('going back in is only offered for an hour', () => {
  assert.ok(justDone(three(), '2027-01-03T11:59:00Z'));
  assert.equal(justDone(three(), '2027-01-03T12:01:00Z'), null);
});
