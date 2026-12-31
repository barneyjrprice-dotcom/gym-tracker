// Twelve weeks of made-up workouts, to see what Progress looks like when it's full.
// Nothing here is ever saved, and it can't touch real workouts.
import { exercises } from './exercises.js';
import { complete, start } from './workout.js';

// [exercise, starting weight, reps, how fast it improves]. 0 has stalled, below 0 is slipping.
const plan = {
  'Pull day': [['pull-up', 10, 7, 1], ['barbell-row', 70, 9, 1.2], ['lat-pulldown', 60, 11, 0.7], ['barbell-curl', 30, 10, 0], ['hammer-curl', 14, 11, 0.8]],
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
