// The Steel look: what it draws beyond the plain screens. Its colours and shapes are in steel.css.
// Every score still comes from rules.js.
import { exerciseColour, setScore } from './rules.js';
import { el } from './ui.js';

// ---- The bar behind Home and the workout, lit by how it's going
const bar = el('div', { id: 'steel', ariaHidden: 'true' }, ['home', 'green', 'amber', 'red'].map((name) => el('i', { className: `lit-${name}` })));
document.body.prepend(bar);
export const show = (screen) => { bar.hidden = !['home', 'workout'].includes(screen); };
export function light(colour) {
  bar.dataset.colour = colour ?? 'none';
  if (document.documentElement.dataset.look !== 'steel') return;
  // Each number is only as wide as it needs to be, so its unit sits beside it.
  for (const input of document.querySelectorAll('.number input')) input.style.width = `${Math.max(1, input.value.length)}ch`;
}

// ---- A set as a beam of light that reaches last time's line, falls short, or goes past it
const LINE = 64, FURTHEST = 94, REP = 14; // the line and the longest beam, as a % of the row, and how much one rep adds
export function beam(last, sets, i) {
  if (!last.length || sets[i].warmup) return undefined;
  const before = last[sets.slice(0, i).filter((set) => !set.warmup).length];
  const now = exerciseColour(last, sets.slice(0, i + 1));
  const counts = now !== exerciseColour(last, sets.slice(0, i)); // an extra set that lifted the colour
  const reps = before ? ((setScore(sets[i]) / setScore(before)) - 1) * 40 : counts ? 1.6 : -1.6; // about 40 reps' worth doubles a score
  const colour = before ? (reps > 0.1 ? 'green' : reps < -0.1 ? 'red' : 'amber') : counts ? 'green' : 'none';
  const said = before ? { green: 'Beats last time', amber: 'Level with last time', red: 'Below last time' }[colour] : counts ? 'Extra set, and it counts' : 'Extra set';
  const node = el('span', { className: `beam beam-${colour}`, role: 'img', label: said }, el('i', {}));
  node.style.setProperty('--reach', `${Math.min(FURTHEST, Math.max(12, LINE + reps * REP))}%`);
  return node;
}

// ---- A ruler you slide with a thumb, in place of the plus and minus buttons
export function ruler({ key, step, last, read, write }) {
  const gap = key === 'weight' ? 22 : 36; // pixels for one step
  const x = (value) => (value / step) * gap;
  const marks = el('span', { className: 'marks' }, last === undefined ? null : el('i', { className: 'was' }));
  const node = el('div', { className: `ruler ${key}`, ariaHidden: 'true' }, marks, el('i', { className: 'needle' }));
  const update = () => marks.style.setProperty('--x', `${-x(read())}px`);
  if (last !== undefined) marks.style.setProperty('--was', `${x(last)}px`);
  let drag = null;
  node.onpointerdown = (event) => {
    drag = { from: read(), x: event.clientX, moved: false };
    node.setPointerCapture(event.pointerId);
  };
  node.onpointermove = (event) => {
    if (!drag) return;
    const steps = Math.round((drag.x - event.clientX) / gap);
    if (Math.abs(event.clientX - drag.x) > 4) drag.moved = true;
    if (drag.moved && drag.from + steps * step !== read()) write(drag.from + steps * step);
  };
  node.onpointerup = (event) => {
    const box = node.getBoundingClientRect();
    if (drag && !drag.moved) write(read() + (event.clientX > box.left + box.width / 2 ? step : -step)); // a tap moves one
    drag = null;
  };
  node.onpointercancel = () => { drag = null; };
  update();
  return { node, update };
}
