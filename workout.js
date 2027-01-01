// What happens to the data: starting a session, logging sets, completing it.
// Nothing here touches the screen or the phone's storage, so it can be checked.

import { working } from './rules.js';

// The session that comes up when the app opens.
export const nextSession = (data) => data.routine[data.next % data.routine.length];

// The sets from the last time this exercise was done, or [] if it never was.
// Warm-ups are kept apart: ask for one kind or the other.
export function lastSets(data, exerciseId, warmup = false) {
  for (const session of data.log.toReversed()) {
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
  const { current } = data;
  const exercises = current.exercises.filter((exercise) => exercise.sets.length);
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
export function deleteWorkout(data, finished) {
  const log = data.log.filter((workout) => workout.finished !== finished);
  const latest = data.log.at(-1);
  const before = (data.next - 1 + data.routine.length) % data.routine.length;
  const stepBack = latest?.finished === finished && !data.current && data.routine[before].id === latest.id;
  return { ...data, log, next: stepBack ? before : data.next };
}
