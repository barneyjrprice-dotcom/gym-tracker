// What goes in a backup file, and checking one before it's let in.
// Nothing here touches the screen or the phone's storage, so it can be checked.
const APP = 'gym-tracker';

// Everything except a workout you're in the middle of.
export const pack = (data, now) => JSON.stringify({ app: APP, saved: now, data: { ...data, current: null, backup: now } });

const isText = (value) => typeof value === 'string' && value !== '';
const isNumber = (value) => typeof value === 'number' && Number.isFinite(value);
const isDate = (value) => isText(value) && !Number.isNaN(Date.parse(value));
const allAre = (list, check) => Array.isArray(list) && list.every((item) => item !== null && typeof item === 'object' && check(item));
const isExercise = ({ id, name }) => isText(id) && isText(name);
const isSet = ({ weight, reps, bodyweight = 0 }) => isNumber(weight) && isNumber(reps) && isNumber(bodyweight);
const isSession = ({ id, name, exercises }) => isText(id) && isText(name) && allAre(exercises, isExercise);
const isWorkout = (workout) => isSession(workout) && isDate(workout.started) && isDate(workout.finished)
  && workout.exercises.every(({ sets }) => allAre(sets, isSet));

// Reads a backup file. Gives null if it's anything else, or damaged, so nothing bad gets in.
export function unpack(text) {
  let file;
  try { file = JSON.parse(text); } catch { return null; }
  const data = file?.app === APP && isDate(file.saved) ? file.data : null;
  const good = data && allAre(data.routine, isSession) && data.routine.length > 0 && allAre(data.log, isWorkout)
    && allAre(data.mine ?? [], isExercise) && isNumber(data.bodyweight ?? 0) && Number.isInteger(data.next) && data.next >= 0;
  return good ? { saved: file.saved, data: { ...data, next: data.next % data.routine.length } } : null;
}

// Swaps in what the backup holds. A workout you're in the middle of carries on.
export const load = (data, { saved, data: kept }) => ({ ...kept, backup: saved, current: data.current?.edits ? null : data.current ?? null });

// How many workouts would be lost if the phone was lost now.
export const notBackedUp = (data) => data.log.filter(({ finished }) => !data.backup || finished > data.backup).length;
