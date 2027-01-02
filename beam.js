// A set drawn as a line of light: it reaches last time's mark, falls short of it, or goes past.
// Every score still comes from rules.js.
import { exerciseColour, setColour, setScore } from './rules.js';
import { el } from './ui.js';

const LINE = 74, SHORTEST = 22, FURTHEST = 98, REP = 14; // where last time's mark is, as a % of the row, and how far one rep moves it
const said = { green: 'Beats last time', amber: 'Level with last time', red: 'Below last time' };

export function beam(last, sets, i) {
  const before = last[sets.slice(0, i).filter((set) => !set.warmup).length];
  // An extra set has nothing to be compared with. It's green if it lifted the exercise's colour.
  const counts = !before && exerciseColour(last, sets.slice(0, i + 1)) !== exerciseColour(last, sets.slice(0, i));
  const colour = before ? setColour(before, sets[i]) : counts ? 'green' : 'none';
  const reps = before ? (setScore(sets[i]) / setScore(before) - 1) * 40 : counts ? 1.6 : -1.6; // about 40 reps' worth doubles a score
  const length = colour === 'amber' ? LINE : colour === 'green' ? Math.max(LINE + 5, LINE + reps * REP) : Math.min(LINE - 5, LINE + reps * REP);
  const node = el('span', { className: `beam ${colour}`, role: 'img', label: before ? said[colour] : counts ? 'Extra set, and it counts' : 'Extra set' }, el('i', {}));
  node.style.setProperty('--length', `${Math.min(FURTHEST, Math.max(SHORTEST, length))}%`);
  return node;
}
