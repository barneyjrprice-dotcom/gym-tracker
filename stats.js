// What the past workouts add up to. The colours come from rules.js.
// Nothing here touches the screen or the phone's storage, so it can be checked.
import { exerciseColour, mainColour, setScore, working } from './rules.js';
import { allExercises } from './plan.js';

const WEEK = 7 * 24 * 60 * 60 * 1000;
const STALLED = 3; // this many times in a row without progress
const average = (list) => (list.length ? list.reduce((sum, value) => sum + value, 0) / list.length : null);

// Every time an exercise was done, oldest first. `best` is its best set as a one-rep max,
// and `main` is the colour of the main sets alone, without any extra ones.
export function timeline(data, id) {
  const times = [];
  for (const session of data.log) {
    const sets = working(session.exercises.find((exercise) => exercise.id === id)?.sets ?? []);
    if (!sets.length) continue;
    const before = times.at(-1)?.sets;
    times.push({ when: session.finished, sets, best: Math.max(...sets.map(setScore)), colour: before ? exerciseColour(before, sets) : null, main: before ? mainColour(before, sets) : null });
  }
  return times;
}

// Where an exercise stands: its latest colour, whether its main sets have stalled
// (extra sets don't count, or you could add one a week and never look stuck), and the
// change in its best set since the first time (0.1 means 10% stronger).
export function standing(times) {
  const latest = times.slice(-STALLED).map(({ main }) => main);
  return {
    colour: times.at(-1)?.colour ?? null,
    stalled: latest.length === STALLED && latest.every((colour) => colour === 'amber' || colour === 'red'),
    change: times.length > 1 && times[0].best > 0 ? times.at(-1).best / times[0].best - 1 : null,
  };
}

// Every exercise you've done, most improved first.
export function exerciseStats(data) {
  return allExercises(data)
    .map((exercise) => ({ exercise, times: timeline(data, exercise.id) }))
    .filter(({ times }) => times.length)
    .map((row) => ({ ...row, ...standing(row.times) }))
    .sort((a, b) => (b.change ?? -Infinity) - (a.change ?? -Infinity));
}

// Every workout, oldest first, with how many exercises got each colour.
export function workouts(data) {
  const before = new Map();
  return data.log.map(({ id, name, started, finished, exercises }) => {
    const colours = { green: 0, amber: 0, red: 0, first: 0 };
    for (const exercise of exercises.filter(({ sets }) => working(sets).length)) {
      const colour = before.has(exercise.id) ? exerciseColour(before.get(exercise.id), exercise.sets) : null;
      colours[colour ?? 'first'] += 1;
      before.set(exercise.id, exercise.sets);
    }
    return { id, name, when: finished, minutes: Math.round((new Date(finished) - new Date(started)) / 60000), colours };
  });
}

// Each muscle you've trained: sets a week over the last four weeks, and how much
// its exercises have improved on average. Most sets first.
export function muscleStats(data, now) {
  if (!data.log.length) return [];
  const weeks = Math.min(4, Math.max(1, (new Date(now) - new Date(data.log[0].finished)) / WEEK));
  const rows = new Map();
  for (const { exercise, times, change } of exerciseStats(data)) {
    const row = rows.get(exercise.muscle) ?? { muscle: exercise.muscle, sets: 0, changes: [] };
    for (const time of times) if (new Date(now) - new Date(time.when) < 4 * WEEK) row.sets += time.sets.length;
    if (change !== null) row.changes.push(change);
    rows.set(exercise.muscle, row);
  }
  return [...rows.values()]
    .map(({ muscle, sets, changes }) => ({ muscle, setsAWeek: Math.round(sets / weeks), change: average(changes) }))
    .sort((a, b) => b.setsAWeek - a.setsAWeek);
}

// Each session you've done: how often, how long it takes, and how its exercises are doing.
export function sessionStats(data) {
  const all = workouts(data);
  const change = new Map(exerciseStats(data).map((row) => [row.exercise.id, row.change]));
  return [...new Set(all.map(({ id }) => id))].map((id) => {
    const done = all.filter((workout) => workout.id === id);
    const ids = new Set(data.log.filter((session) => session.id === id).flatMap(({ exercises }) => exercises.map((exercise) => exercise.id)));
    return {
      id,
      name: data.routine.find((session) => session.id === id)?.name ?? done.at(-1).name,
      done,
      minutes: Math.round(average(done.map(({ minutes }) => minutes))),
      change: average([...ids].map((exercise) => change.get(exercise)).filter((value) => value !== null && value !== undefined)),
    };
  });
}
