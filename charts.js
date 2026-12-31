// The drawings. They're given numbers, and never work out progress themselves.
import { el } from './ui.js';

const svg = (tag, attributes, ...children) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
};
export const shortDate = (when) => new Date(when).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
export const percent = (change) => (change === null ? '' : `${change > 0 ? '+' : ''}${Math.round(change * 100) || 0}%`);

const words = { green: 'progress', amber: 'level', red: 'down', first: 'first time' };
const order = ['green', 'amber', 'red', 'first'];

// One column per workout, one block per exercise, stacked green, amber, red, grey.
export function columns(workouts, pick) {
  const most = Math.max(...workouts.map(({ colours }) => order.reduce((sum, colour) => sum + colours[colour], 0)));
  return el('div', { className: 'columns' }, workouts.map((workout) => {
    const blocks = order.flatMap((colour) => Array.from({ length: workout.colours[colour] }, () => el('i', { className: `block ${colour}` })));
    for (const block of blocks) block.style.height = `${100 / most}%`;
    return pick ? el('button', { type: 'button', className: 'column', label: describe(workout), onclick: () => pick(workout), onpointerenter: () => pick(workout), onfocus: () => pick(workout) }, blocks)
      : el('span', { className: 'column' }, blocks);
  }));
}
export const describe = ({ name, when, colours }) =>
  `${name}, ${shortDate(when)}: ${order.filter((colour) => colours[colour]).map((colour) => `${colours[colour]} ${words[colour]}`).join(', ')}`;

export const legend = (workouts) => el('p', { className: 'legend quiet' }, order
  .filter((colour) => workouts.some(({ colours }) => colours[colour]))
  .map((colour) => el('span', {}, el('i', { className: `key ${colour}` }), words[colour][0].toUpperCase() + words[colour].slice(1))));

const scale = (from, to, size, start) => (value) => start + ((value - from) / (to - from || 1)) * size;

// A tiny line with no numbers, for lists.
export function spark(values) {
  const x = scale(0, values.length - 1, 64, 4);
  const y = scale(Math.max(...values), Math.min(...values), 20, 6);
  const flat = Math.max(...values) === Math.min(...values);
  const points = values.map((value, i) => [x(i), flat ? 16 : y(value)]);
  return svg('svg', { viewBox: '0 0 76 32', class: 'spark', 'aria-hidden': 'true' },
    svg('polyline', { points: points.join(' ') }), svg('circle', { cx: points.at(-1)[0], cy: points.at(-1)[1], r: 4 }));
}

// Best set over time. Drag, tap or use the arrow keys to read any day.
export function line(times, read) {
  const [width, height, left, right, top, bottom] = [342, 190, 40, 12, 14, 30];
  const best = times.map((time) => time.best);
  const step = [1, 2, 5, 10, 20, 50, 100].find((size) => (Math.max(...best) - Math.min(...best)) / size <= 3) ?? 200;
  const low = Math.floor(Math.min(...best) / step) * step;
  const high = Math.max(Math.ceil(Math.max(...best) / step) * step, low + step);
  const dates = times.map(({ when }) => new Date(when).getTime());
  const x = scale(dates[0], dates.at(-1), width - left - right, left);
  const y = scale(high, low, height - top - bottom, top);

  const grid = Array.from({ length: Math.round((high - low) / step) + 1 }, (_, i) => low + i * step).flatMap((value) => [
    svg('line', { x1: left, x2: width - right, y1: y(value), y2: y(value), class: 'grid' }),
    svg('text', { x: left - 8, y: y(value) + 4, 'text-anchor': 'end' }, String(value)),
  ]);
  const cross = svg('line', { y1: top, y2: height - bottom, class: 'cross' });
  const dot = svg('circle', { r: 6, class: 'dot' });
  let at;
  const move = (to) => {
    at = Math.max(0, Math.min(times.length - 1, to));
    for (const end of ['x1', 'x2']) cross.setAttribute(end, x(dates[at]));
    dot.setAttribute('cx', x(dates[at]));
    dot.setAttribute('cy', y(best[at]));
    read(times[at]);
  };
  const chart = svg('svg', { viewBox: `0 0 ${width} ${height}`, class: 'line', tabindex: 0, role: 'img', 'aria-label': `Best set from ${shortDate(times[0].when)} to ${shortDate(times.at(-1).when)}. Every day is listed under Past workouts.` },
    ...grid,
    svg('text', { x: left, y: height - 8 }, shortDate(times[0].when)),
    svg('text', { x: width - right, y: height - 8, 'text-anchor': 'end' }, shortDate(times.at(-1).when)),
    cross, svg('polyline', { points: times.map((time, i) => [x(dates[i]), y(time.best)]).join(' ') }), dot);
  const nearest = (event) => {
    const box = chart.getBoundingClientRect();
    const px = ((event.clientX - box.left) / box.width) * width;
    move(dates.reduce((near, date, i) => (Math.abs(x(date) - px) < Math.abs(x(dates[near]) - px) ? i : near), 0));
  };
  chart.addEventListener('pointerdown', nearest);
  chart.addEventListener('pointermove', nearest);
  chart.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') move(at - 1);
    if (event.key === 'ArrowRight') move(at + 1);
  });
  move(times.length - 1);
  return chart;
}
