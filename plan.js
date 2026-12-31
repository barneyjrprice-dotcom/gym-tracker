// Changing the plan: adding, renaming, reordering and removing sessions and exercises.
// None of it touches the log, so past workouts are always kept.
// Nothing here touches the screen or the phone's storage, so it can be checked.
import { exercises as library } from './exercises.js';

const changeSession = (data, id, change) =>
  ({ ...data, routine: data.routine.map((session) => (session.id === id ? { ...session, ...change(session) } : session)) });

const without = (list, id) => list.filter((item) => item.id !== id);

function moveUp(list, id) {
  const at = list.findIndex((item) => item.id === id);
  return at < 1 ? list : [...list.slice(0, at - 1), list[at], list[at - 1], ...list.slice(at + 1)];
}

// Swaps in a changed list of sessions, keeping the same session next.
function withRoutine(data, routine) {
  const at = routine.findIndex((session) => session.id === data.routine[data.next].id);
  return { ...data, routine, next: at >= 0 ? at : data.next % routine.length };
}

// ---- Sessions
export const addSession = (data, id) => ({ ...data, routine: [...data.routine, { id, name: 'New session', exercises: [] }] });
export const renameSession = (data, id, name) => changeSession(data, id, () => ({ name }));
export const moveSessionUp = (data, id) => withRoutine(data, moveUp(data.routine, id));
export const removeSession = (data, id) => (data.routine.length > 1 ? withRoutine(data, without(data.routine, id)) : data);
export const makeNext = (data, id) => ({ ...data, next: data.routine.findIndex((session) => session.id === id) });

// ---- Exercises
export const addExercise = (data, sessionId, exercise) => changeSession(data, sessionId, ({ exercises }) => ({ exercises: [...without(exercises, exercise.id), exercise] }));
export const moveExerciseUp = (data, sessionId, id) => changeSession(data, sessionId, ({ exercises }) => ({ exercises: moveUp(exercises, id) }));
export const removeExercise = (data, sessionId, id) => changeSession(data, sessionId, ({ exercises }) => ({ exercises: without(exercises, id) }));

// `mine` holds the exercises you've made or changed, whether or not a session uses them.
const mine = (data) => data.mine ?? [];

// An exercise keeps its id, and so its history. It changes in every session that uses it.
export function changeExercise(data, id, change) {
  const changed = { ...allExercises(data).find((exercise) => exercise.id === id), ...change };
  return {
    ...data,
    mine: [...without(mine(data), id), changed],
    routine: data.routine.map((session) => ({
      ...session,
      exercises: session.exercises.map((exercise) => (exercise.id === id ? changed : exercise)),
    })),
  };
}

export const createExercise = (data, exercise) => ({ ...data, mine: [...mine(data), exercise] });

// Only for one you made and never did, so no workout is left without its exercise.
export const canDelete = (data, id) => !library.some((exercise) => exercise.id === id)
  && !data.log.some((session) => session.exercises.some((exercise) => exercise.id === id));
export const deleteExercise = (data, id) => ({
  ...data,
  mine: without(mine(data), id),
  routine: data.routine.map((session) => ({ ...session, exercises: without(session.exercises, id) })),
});

// Every exercise there is: the list, plus the ones you've done, made or changed.
export function allExercises(data) {
  const all = new Map();
  const used = [...data.log, ...data.routine].flatMap((session) => session.exercises);
  for (const { sets, ...exercise } of [...library, ...used, ...mine(data)]) all.set(exercise.id, exercise);
  return [...all.values()];
}

// Finds exercises by name or muscle.
export function search(exercises, text) {
  const wanted = text.trim().toLowerCase().split(/\s+/);
  return exercises.filter(({ name, muscle }) => wanted.every((word) => `${name} ${muscle}`.toLowerCase().includes(word)));
}

// Brings the workout you're in the middle of into line with a change to its session.
// Anything already logged stays, even if its exercise was removed.
export function updateWorkout(data) {
  const { current } = data;
  const session = data.routine.find(({ id }) => id === current?.id);
  if (!session) return data;
  const logged = (id) => current.exercises.find((exercise) => exercise.id === id)?.sets ?? [];
  const kept = current.exercises.filter(({ id, sets }) => sets.length && !session.exercises.some((exercise) => exercise.id === id));
  const exercises = [...kept, ...session.exercises.map((exercise) => ({ ...exercise, sets: logged(exercise.id) }))];
  return exercises.length ? { ...data, current: { ...current, name: session.name, exercises } } : { ...data, current: null };
}
