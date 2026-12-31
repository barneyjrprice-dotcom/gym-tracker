// The scoring rules. A set is { weight, reps }, plus two optional parts:
//   warmup: true      saved, but never scored
//   bodyweight: 80    for pull-ups and dips; weight is then what's on the belt

// When some sets went up and others went down, totals this close count as level.
const LEVEL = 0.005; // half a percent

// An extra set only counts if it was at most this many reps short of failure.
const MOST_REPS_LEFT = 4;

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

// Compares a whole exercise with last time.
export function exerciseColour(lastSets, nowSets) {
  const last = lastSets.filter((set) => !set.warmup);
  const now = nowSets.filter((set) => !set.warmup);
  if (last.length === 0 || now.length === 0) return null; // nothing to compare

  // First, only the sets that exist both times.
  const both = Math.min(last.length, now.length);
  const colour = matchedColour(last.slice(0, both), now.slice(0, both));

  // Then, whether there were more or fewer sets, ignoring any too easy to count.
  const best = Math.max(...last.map(setScore), ...now.map(setScore));
  const wasHard = (set) => repsLeft(set, best) <= MOST_REPS_LEFT;
  if (now.slice(both).some(wasHard)) return colour === 'red' ? 'amber' : 'green';
  if (last.slice(both).some(wasHard)) return colour === 'green' ? 'amber' : 'red';
  return colour;
}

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
// It asks for a rep less than your last set, or more if that's too easy to count.
// If that's more reps than you just managed, it goes back to an earlier weight
// from today, and suggests whichever asks least of you.
// Gives null when no single set would help.
export function rescueSet(lastSets, nowSets) {
  const before = exerciseColour(lastSets, nowSets);
  if (before === null || before === 'green') return null;
  const working = nowSets.filter((set) => !set.warmup);
  const best = Math.max(...[...lastSets, ...working].filter((set) => !set.warmup).map(setScore));
  const latest = new Map(working.map((set) => [load(set), set])); // the last set at each weight
  const options = [];
  for (const done of [...latest.values()].reverse()) {
    const set = { ...done, reps: Math.max(1, done.reps - 1) };
    while (repsLeft(set, best) > MOST_REPS_LEFT) set.reps += 1;
    options.push({ set, extra: set.reps - done.reps }); // extra: reps beyond what you just managed
  }
  const { set } = options[0].extra <= 0 ? options[0] : options.sort((a, b) => a.extra - b.extra)[0];
  const colour = exerciseColour(lastSets, [...nowSets, set]);
  return better[colour] > better[before] ? { set, colour } : null;
}
