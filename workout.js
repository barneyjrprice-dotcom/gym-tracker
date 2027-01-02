// What happens to the data: starting a session, logging sets, completing it.
// Nothing here touches the screen or the phone's storage, so it can be checked.

import { working } from './rules.js';
import { updateWorkout } from './plan.js';

const HOUR = 60 * 60 * 1000;

// The session that comes up when the app opens.
export const nextSession = (data) => data.routine[data.next % data.routine.length];

// The sets from the last time this exercise was done, or [] if it never was.
// Warm-ups are kept apart: ask for one kind or the other.
// While a past workout is being edited, "last time" means the time before that one.
export function lastSets(data, exerciseId, warmup = false) {
  const edited = data.log.findIndex(({ finished }) => finished === data.current?.edits);
  for (const session of data.log.slice(0, edited < 0 ? undefined : edited).reverse()) {
    const done = session.exercises.find((exercise) => exercise.id === exerciseId);
    if (done && working(done.sets).length) return done.sets.filter((set) => Boolean(set.warmup) === warmup);
  }
  return [];
}

export function start(data, now) {
  const { id, name, exercises } = nextSession(data);
  const current = { id, name, started: now, exercises: exercises.map((exercise) => ({ ...exercise, sets: [] })) };
  return { ...data, current };
}

// Saves the session with its date and times, and moves the routine on by one.
// If the plan was changed during the workout, whatever it now says is next stays next.
export function complete(data, now) {
  const { edits, carriesOn, ...current } = data.current;
  const exercises = current.exercises.filter((exercise) => exercise.sets.length);
  if (edits) {
    if (!exercises.length) return deleteWorkout(data, edits); // every set was deleted
    const changed = { ...current, finished: carriesOn ? now : edits, exercises };
    return { ...data, log: data.log.map((workout) => (workout.finished === edits ? changed : workout)), current: null };
  }
  if (!exercises.length) return { ...data, current: null }; // nothing logged, so the same session stays next
  return {
    ...data,
    log: [...data.log, { ...current, finished: now, exercises }],
    next: nextSession(data).id === current.id ? (data.next + 1) % data.routine.length : data.next,
    current: null,
  };
}

// Deletes a past workout, found by when it finished. Targets and colours follow by
// themselves, as they're always worked out from the workouts that are left.
// If it was the latest one, its session comes up again, as if it was never done.
export function deleteWorkout(before, finished) {
  const data = before.current?.edits === finished ? { ...before, current: null } : before;
  const log = data.log.filter((workout) => workout.finished !== finished);
  const latest = data.log.at(-1);
  const previous = (data.next - 1 + data.routine.length) % data.routine.length;
  const stepBack = latest?.finished === finished && !data.current && data.routine[previous].id === latest.id;
  return { ...data, log, next: stepBack ? previous : data.next };
}

// The workout completed in the last hour, which may have been by accident.
export function justDone(data, now) {
  const last = data.log.at(-1);
  return last && !data.current && new Date(now) - new Date(last.finished) < HOUR ? last : null;
}

// Opens a past workout again, to carry it on or correct it. The saved one stays in the
// log until this is completed, so backing out loses nothing. One that was only just
// completed carries on and gets a new finish time. Any other keeps its date.
export function reopen(data, finished, now) {
  const workout = data.log.find((past) => past.finished === finished);
  if (!workout || data.current) return data; // one workout at a time
  return updateWorkout({ ...data, current: { ...workout, edits: finished, carriesOn: justDone(data, now) === workout } });
}
