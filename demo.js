// The demo: twelve weeks of made-up workouts, and one half done to tap through.
// Nothing here is ever saved, and it can't touch real workouts.
import { exercises } from './exercises.js';
import { complete, lastSets, start } from './workout.js';

// [exercise, starting weight, reps, how fast it improves]. 0 has stalled, below 0 is slipping.
const plan = {
  'Pull day': [['barbell-row', 70, 9, 1.2], ['lat-pulldown', 60, 11, 0.7], ['pull-up', 10, 7, 1.1], ['barbell-curl', 30, 10, 0], ['hammer-curl', 14, 11, 0.8], ['face-pull', 20, 12, 0.9]],
  'Push day': [['bench-press', 80, 6, 0.6], ['incline-dumbbell-press', 28, 9, 1], ['shoulder-press', 45, 8, -0.4], ['lateral-raise', 10, 14, 0.9], ['triceps-pushdown', 30, 12, 1.1]],
  'Leg day': [['squat', 100, 7, 1.1], ['romanian-deadlift', 90, 9, 1.3], ['leg-extension', 50, 12, 0.6], ['standing-calf-raise', 60, 12, 0.5]],
};

export function demo(now) {
  let seed = 7; // the same made-up workouts every time
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let data = {
    routine: Object.entries(plan).map(([name, rows]) => ({ id: name, name, exercises: rows.map(([id]) => exercises.find((exercise) => exercise.id === id)) })),
    next: 0, log: [], current: null, bodyweight: 80,
  };
  for (let day = 84, times = 0; day > 0; day -= times % 3 ? 2 : 3, times += 1) {
    const began = new Date(now - day * 24 * 60 * 60 * 1000).setHours(18, 5, 0, 0);
    data = start(data, new Date(began).toISOString());
    const week = Math.floor(times / 3);
    data.current.exercises.forEach((exercise, i) => {
      const [, weight, reps, rate] = plan[data.current.name][i];
      const steps = Math.floor(week * rate * 0.8 + (rate ? random() * 1.2 : 0)); // a rep more, then a heavier weight, and so on
      const top = weight + Math.floor(steps / 2) * exercise.step;
      const most = reps + (((steps % 2) + 2) % 2);
      exercise.sets = [0, 1, 2].map((set) => ({ weight: top, reps: most - set, ...(exercise.bodyweight && { bodyweight: 80 }) }));
    });
    data = complete(data, new Date(began + (48 + Math.floor(random() * 20)) * 60 * 1000).toISOString());
  }
  return data;
}

// Today's workout, one exercise for each way it can go: what's done to last time's sets, and why it counts.
const today = {
  'barbell-row': { why: 'One more rep on the first set. Tap › to see the next.', sets: ([first, ...rest]) => [{ ...first, reps: first.reps + 1 }, ...rest] },
  'lat-pulldown': { why: 'Heavier, for the same reps.', sets: (last, step) => last.map((set) => ({ ...set, weight: set.weight + step })) },
  'pull-up': { why: 'Same as last time, plus an extra hard set.', sets: (last) => [...last, last.at(-1)] },
  'barbell-curl': { why: 'Exactly the same as last time.', sets: (last) => last },
  'hammer-curl': { why: 'Fewer reps than last time.', sets: ([first, ...rest]) => [first, ...rest.map((set) => ({ ...set, reps: set.reps - 1 }))] },
  'face-pull': { why: 'Your turn. Pick a way to beat last time, or slide to your own.', sets: () => [] },
};

export function demoWorkout(now) {
  const data = start(demo(now), new Date(now - 40 * 60 * 1000).toISOString());
  const exercises = data.current.exercises.map((exercise) => ({ ...exercise, sets: today[exercise.id].sets(lastSets(data, exercise.id), exercise.step) }));
  return { ...data, current: { ...data.current, exercises } };
}

// The line that says why. It goes once you change the sets, as it may no longer be true.
export function why(data, exercise) {
  const { why: line, sets } = today[exercise.id] ?? {};
  return line && JSON.stringify(sets(lastSets(data, exercise.id), exercise.step)) === JSON.stringify(exercise.sets) ? line : null;
}
