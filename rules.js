// The scoring rules. A set is { weight, reps }, plus two optional parts:
//   warmup: true      saved, but never scored
//   bodyweight: 80    for pull-ups and dips; weight is then what's on the belt

// When some sets went up and others went down, totals this close count as level.
const LEVEL = 0.005; // half a percent

// An extra set only counts if it was at most this many reps short of failure.
const MOST_REPS_LEFT = 4;

// Or if it was a back-off set: at least this much of your top set's weight, for
// the same reps. On paper that's easier, but by then you're tired.
const BACK_OFF = 0.85;

const load = (set) => set.weight + (set.bodyweight ?? 0);

// Estimated one-rep max (the Epley formula). More weight or more reps both raise it.
export const setScore = (set) => load(set) * (1 + set.reps / 30);

// Compares one set with the same set last time.
export function setColour(last, now) {
  const weight = load(now) - load(last);
  const reps = now.reps - last.reps;
  if (weight === 0 && reps === 0) return 'amber';
  if (weight >= 0 && reps >= 0) return 'green';
  if (weight <= 0 && reps <= 0) return 'red';
  return compare(setScore(last), setScore(now)); // one up, one down: the maths decides
}

// The sets that are scored: all but the warm-ups.
export const working = (sets) => sets.filter((set) => !set.warmup);

// Compares only the main sets: the ones done both times, ignoring extra or missing ones.
export function mainColour(lastSets, nowSets) {
  const last = working(lastSets);
  const now = working(nowSets);
  const both = Math.min(last.length, now.length);
  return both ? matchedColour(last.slice(0, both), now.slice(0, both)) : null;
}

// Compares a whole exercise with last time.
export function exerciseColour(lastSets, nowSets) {
  const last = working(lastSets);
  const now = working(nowSets);
  if (last.length === 0 || now.length === 0) return null; // nothing to compare

  // First, only the main sets.
  const both = Math.min(last.length, now.length);
  const colour = mainColour(last, now);

  // Then, whether there were more or fewer sets, ignoring any too easy to count.
  const top = bestOf([...last, ...now]);
  const wasHard = (set) => repsLeft(set, setScore(top)) <= MOST_REPS_LEFT
    || (load(set) >= load(top) * BACK_OFF - 1e-9 && set.reps >= top.reps);
  if (now.slice(both).some(wasHard)) return colour === 'red' ? 'amber' : 'green';
  if (last.slice(both).some(wasHard)) return colour === 'green' ? 'amber' : 'red';
  return colour;
}

const bestOf = (sets) => sets.reduce((best, set) => (setScore(set) > setScore(best) ? set : best));

// How many more reps were possible, going by the best set. Ignores tiredness
// from earlier sets, so it is slightly strict late in a workout.
export function repsLeft(set, bestScore) {
  if (load(set) === 0) return 0; // no weight recorded, so there's nothing to judge by
  const possible = 30 * (bestScore / load(set) - 1);
  return Math.round((possible - set.reps) * 10) / 10;
}

function matchedColour(last, now) {
  const colours = now.map((set, i) => setColour(last[i], set));
  const up = colours.includes('green');
  const down = colours.includes('red');
  if (up && !down) return 'green';
  if (down && !up) return 'red';
  return compare(total(last), total(now)); // some up, some down: the maths decides
}

const total = (sets) => sets.reduce((sum, set) => sum + setScore(set), 0);

function compare(before, after) {
  const change = (after - before) / before;
  if (change > LEVEL) return 'green';
  if (change < -LEVEL) return 'red';
  return 'amber';
}

// The two smallest ways to beat a set: one more rep, or the next weight up.
export const targets = (last, step) => [
  { ...last, reps: last.reps + 1 },
  { ...last, weight: last.weight + step },
];

const better = { red: 0, amber: 1, green: 2 };

// After all the sets: the one extra set that would lift the exercise a colour.
// It's a back-off set, on weights you can load: step is the smallest change.
// Gives null when no single set would help, or it would have to be your best of the day.
export function rescueSet(lastSets, nowSets, step = 2.5) {
  const before = exerciseColour(lastSets, nowSets);
  if (before === null || before === 'green') return null;
  const now = working(nowSets);
  const top = bestOf([...working(lastSets), ...now]);
  const today = now.at(-1);
  const lightest = load(top) * BACK_OFF - (today.bodyweight ?? 0);
  const steps = Math.floor((top.weight - Math.max(0, lightest)) / step + 1e-9);
  const set = { ...today, weight: top.weight - steps * step, reps: top.reps };
  if (steps < 1) Object.assign(set, { weight: top.weight, reps: Math.max(1, top.reps - 2) }); // too light to go lower
  if (setScore(set) >= setScore(bestOf(now))) return null;
  const colour = exerciseColour(lastSets, [...nowSets, set]);
  return better[colour] > better[before] ? { set, colour } : null;
}
