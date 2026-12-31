import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addExercise, addSession, allExercises, canDelete, changeExercise, createExercise, deleteExercise, makeNext, moveExerciseUp, moveSessionUp, removeExercise, removeSession, renameSession, search, updateWorkout } from '../plan.js';
import { complete, lastSets, nextSession, start } from '../workout.js';
import { exercises } from '../exercises.js';

const row = { id: 'row', name: 'Row', muscle: 'Back', step: 2.5 };
const curl = { id: 'curl', name: 'Curl', muscle: 'Biceps', step: 2.5 };
const fresh = () => ({
  routine: [
    { id: 'pull', name: 'Pull day', exercises: [row, curl] },
    { id: 'push', name: 'Push day', exercises: [] },
    { id: 'legs', name: 'Leg day', exercises: [row] },
  ],
  next: 1, log: [], current: null,
});
const names = (list) => list.map((item) => item.name).join(', ');
const trained = () => {
  const going = start(makeNext(fresh(), 'pull'), '2027-01-01T10:00:00Z');
  going.current.exercises[0].sets = [{ weight: 80, reps: 8 }];
  return complete(going, '2027-01-01T11:00:00Z');
};

test('a new session goes on the end and can be named', () => {
  const data = renameSession(addSession(fresh(), 'new'), 'new', 'Arms');
  assert.equal(names(data.routine), 'Pull day, Push day, Leg day, Arms');
  assert.equal(nextSession(data).name, 'Push day');
});

test('changing the order keeps the same session next', () => {
  const data = moveSessionUp(fresh(), 'push');
  assert.equal(names(data.routine), 'Push day, Pull day, Leg day');
  assert.equal(nextSession(data).name, 'Push day');
  assert.equal(names(moveSessionUp(data, 'push').routine), 'Push day, Pull day, Leg day'); // already first
});

test('removing a session keeps the same one next, or brings up the one after', () => {
  assert.equal(nextSession(removeSession(fresh(), 'pull')).name, 'Push day');
  assert.equal(nextSession(removeSession(fresh(), 'push')).name, 'Leg day');
  assert.equal(nextSession(removeSession(makeNext(fresh(), 'legs'), 'legs')).name, 'Pull day');
});

test('the only session left cannot be removed', () => {
  const one = removeSession(removeSession(fresh(), 'pull'), 'push');
  assert.equal(names(removeSession(one, 'legs').routine), 'Leg day');
});

test('exercises can be added, reordered and removed', () => {
  let data = addExercise(fresh(), 'pull', { id: 'shrug', name: 'Shrugs' });
  data = moveExerciseUp(data, 'pull', 'shrug');
  assert.equal(names(data.routine[0].exercises), 'Row, Shrugs, Curl');
  assert.equal(names(removeExercise(data, 'pull', 'row').routine[0].exercises), 'Shrugs, Curl');
});

test('renaming an exercise keeps its history and changes it in every session', () => {
  const data = changeExercise(trained(), 'row', { name: 'Row, raised' });
  assert.equal(data.routine[0].exercises[0].name, 'Row, raised');
  assert.equal(data.routine[2].exercises[0].name, 'Row, raised');
  assert.deepEqual(lastSets(data, 'row'), [{ weight: 80, reps: 8 }]);
});

test('removing an exercise keeps its history, and it can be put back', () => {
  let data = trained();
  for (const { id } of data.routine) data = removeExercise(data, id, 'row');
  const found = allExercises(data).find((exercise) => exercise.id === 'row');
  assert.deepEqual(found, row); // the exercise, without old sets attached
  assert.deepEqual(lastSets(addExercise(data, 'pull', found), 'row'), [{ weight: 80, reps: 8 }]);
});

test('search finds exercises by name or muscle', () => {
  assert.equal(names(search(exercises, 'incline  PRESS')), 'Incline bench press, Incline dumbbell press');
  assert.equal(names(search(exercises, 'calves')), 'Standing calf raise, Seated calf raise');
});

test('an exercise can be made or changed without being in a session', () => {
  let data = createExercise(fresh(), { id: 'new', name: 'Zottman curl', muscle: 'Biceps', step: 2 });
  data = changeExercise(data, 'new', { name: 'Zottman curl, seated' });
  data = changeExercise(data, 'squat', { step: 5 });
  assert.equal(allExercises(data).find(({ id }) => id === 'new').name, 'Zottman curl, seated');
  assert.equal(allExercises(data).find(({ id }) => id === 'squat').step, 5);
});

test('only an exercise you made and never did can be deleted', () => {
  const data = addExercise(createExercise(trained(), curl), 'legs', curl);
  assert.equal(canDelete(data, 'curl'), true);
  assert.equal(canDelete(data, 'row'), false); // done before
  assert.equal(canDelete(data, 'squat'), false); // from the list
  assert.ok(!allExercises(deleteExercise(data, 'curl')).some(({ id }) => id === 'curl'));
});

test('changing a session during its workout changes the workout, and keeps what was logged', () => {
  let data = start(makeNext(fresh(), 'pull'), '2027-01-01T10:00:00Z');
  data.current.exercises[0].sets = [{ weight: 80, reps: 8 }];
  data = updateWorkout(addExercise(data, 'pull', { id: 'shrug', name: 'Shrugs' }));
  assert.equal(names(data.current.exercises), 'Row, Curl, Shrugs');
  data = updateWorkout(removeExercise(removeExercise(data, 'pull', 'row'), 'pull', 'curl'));
  assert.equal(names(data.current.exercises), 'Row, Shrugs'); // Row has a set, so it stays
  assert.deepEqual(data.current.exercises[0].sets, [{ weight: 80, reps: 8 }]);
});

test('changing a different session leaves the workout alone', () => {
  const data = start(makeNext(fresh(), 'pull'), '2027-01-01T10:00:00Z');
  assert.deepEqual(updateWorkout(renameSession(data, 'legs', 'Legs')).current, data.current);
});

test('choosing another session, or removing this one, during a workout decides what comes next', () => {
  const going = () => {
    const data = start(makeNext(fresh(), 'pull'), '2027-01-01T10:00:00Z');
    data.current.exercises[0].sets = [{ weight: 80, reps: 8 }];
    return data;
  };
  assert.equal(nextSession(complete(makeNext(going(), 'legs'), 'later')).name, 'Leg day');
  assert.equal(nextSession(complete(removeSession(going(), 'pull'), 'later')).name, 'Push day');
});

test('no two exercises in the list share an id or a name', () => {
  assert.equal(new Set(exercises.map((exercise) => exercise.id)).size, exercises.length);
  assert.equal(new Set(exercises.map((exercise) => exercise.name.toLowerCase())).size, exercises.length);
});
