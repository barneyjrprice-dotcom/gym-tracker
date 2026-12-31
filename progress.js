// The Progress screen, and the small picture of it on Home.
import { exerciseStats, muscleStats, sessionStats, workouts } from './stats.js';
import { columns, describe, legend, percent, spark } from './charts.js';
import { button, el, tapTwice } from './ui.js';

const views = { exercises: 'Exercises', muscles: 'Muscles', sessions: 'Sessions' };
export const status = ({ colour, stalled }) => (stalled ? 'Stalled' : { green: 'Progress', amber: 'Level', red: 'Down' }[colour] ?? 'First time');
export const statusLine = (row) => el('span', { className: 'quiet' }, el('i', { className: `key ${row.stalled ? 'red' : row.colour ?? 'first'}` }), status(row));

export function progressScreen(app, screen) {
  const data = app.data();
  const recent = workouts(data).slice(-12);
  if (!recent.length) {
    return [
      el('h1', {}, 'Progress'),
      el('p', { className: 'quiet' }, 'Complete a workout and it shows up here.'),
      button('See an example', 'main', () => location.assign('?demo')),
    ];
  }
  const open = screen.view ?? 'exercises';
  const readout = el('p', { className: 'readout' }, describe(recent.at(-1)));
  return [
    el('h1', {}, 'Progress'),
    el('section', { className: 'chart' },
      columns(recent, (workout) => { readout.textContent = describe(workout); }),
      readout, legend(recent)),
    el('div', { className: 'switch' }, Object.entries(views).map(([view, text]) => {
      const node = button(text, '', () => app.go({ name: 'progress', view }));
      node.setAttribute('aria-pressed', view === open);
      return node;
    })),
    ...{ exercises: byExercise, muscles: byMuscle, sessions: bySession }[open](app, data),
    tapTwice('Clear all workouts', `Tap again to delete ${data.log.length} workout${data.log.length === 1 ? '' : 's'} for good. Your sessions stay.`, () => {
      app.save({ ...app.data(), log: [], current: null, next: 0 });
      app.go({ name: 'progress' });
    }),
  ];
}

const row = (name, detail, middle, value, onclick) => el('li', {}, el(onclick ? 'button' : 'div', { className: 'stat', onclick },
  el('span', { className: 'open' }, el('span', { className: 'name' }, name), detail), middle, el('span', { className: 'numbers' }, value)));

const byExercise = (app, data) => [
  el('p', { className: 'quiet' }, 'Change in your best set since you started, most improved first.'),
  el('ul', { className: 'sets' }, exerciseStats(data).map((stat) => row(stat.exercise.name, statusLine(stat),
    spark(stat.times.map(({ best }) => best)), percent(stat.change),
    () => app.go({ name: 'exercise', exercise: stat.exercise.id, from: { name: 'progress' } })))),
];

function byMuscle(app, data) {
  const stats = muscleStats(data, new Date());
  const most = Math.max(1, ...stats.map(({ setsAWeek }) => setsAWeek));
  return [
    el('p', { className: 'quiet' }, 'Sets a week over the last four weeks, and how much stronger.'),
    el('ul', { className: 'sets' }, stats.map(({ muscle, setsAWeek, change }) => {
      const bar = el('i', { className: 'bar' });
      bar.style.width = `${(setsAWeek / most) * 100}%`;
      return row(muscle, el('span', { className: 'bars' }, el('span', {}, bar), `${setsAWeek} sets`), null, percent(change));
    })),
  ];
}

const bySession = (app, data) => [
  el('p', { className: 'quiet' }, 'How often, the usual length, and how much stronger its exercises are.'),
  el('ul', { className: 'sets' }, sessionStats(data).map(({ name, done, minutes, change }) => row(name,
    el('span', { className: 'quiet' }, `${done.length} time${done.length === 1 ? '' : 's'}, ${minutes} min`),
    columns(done.slice(-8)), percent(change)))),
];

// On Home: the last twelve workouts, and anything that has stalled. Tap for the rest.
export function glance(app) {
  const recent = workouts(app.data()).slice(-12);
  if (recent.length < 2) return null;
  const stalled = exerciseStats(app.data()).filter((stat) => stat.stalled).map(({ exercise }) => exercise.name);
  return button([
    columns(recent), legend(recent),
    stalled.length ? el('span', {}, `Stalled: ${stalled.join(', ')}`) : null,
  ].filter(Boolean), 'glance', () => app.go({ name: 'progress' }), 'Your last workouts. Open Progress');
}
