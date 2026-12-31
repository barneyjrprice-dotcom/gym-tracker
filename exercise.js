// The Exercises screen, the page for one exercise, and picking one to add.
import { detailsOf, muscles } from './exercises.js';
import { search } from './search.js';
import * as plan from './plan.js';
import { standing, timeline } from './stats.js';
import { line, percent, shortDate } from './charts.js';
import { status, statusLine } from './progress.js';
import { takeOut } from './sessions.js';
import { back, button, el, nameBox, tapTwice, typed } from './ui.js';

const start = { muscle: muscles[0], step: 2.5 };
const PAGE = 30;
const about = ({ id, muscle }) => el('span', { className: 'quiet' }, [muscle, detailsOf(id).equipment].filter(Boolean).join(', '));

// A search box. Empty, it shows your own exercises and the muscles to browse.
// Typing a name that isn't there offers to make it.
function picker(app, exercises, pick, { detail = about, taken = [], query = '' } = {}) {
  const data = app.data();
  const used = new Set([...data.routine, ...data.log].flatMap((session) => session.exercises.map(({ id }) => id)));
  const results = el('div', {});
  const box = el('input', { id: 'search', className: 'box', type: 'search', placeholder: 'Try “rear delts” or “db row”', label: 'Search exercises', autocomplete: 'off', value: query });
  const list = (items) => el('ul', { className: 'sets' }, items.map((exercise) => el('li', {},
    button([el('span', { className: 'name' }, exercise.name), detail(exercise)], 'logged found', () => pick(exercise, box.value)))));

  const browse = () => {
    const yours = exercises.filter(({ id }) => used.has(id));
    return [
      ...(yours.length ? [el('h2', {}, 'Yours'), list(yours)] : []),
      el('h2', {}, `All ${exercises.length}`),
      el('ul', { className: 'sets' }, muscles.map((muscle) => el('li', {}, button([
        el('span', { className: 'name' }, muscle),
        el('span', { className: 'quiet' }, String(exercises.filter((exercise) => exercise.muscle === muscle).length)),
      ], 'logged', () => {
        box.value = muscle;
        box.oninput();
        scrollTo(0, 0);
      })))),
    ];
  };
  const find = (name, many = PAGE) => {
    const { found, all } = search(exercises, name);
    const isNew = ![...exercises, ...taken].some((exercise) => exercise.name.toLowerCase() === name.toLowerCase());
    results.replaceChildren(...[
      found.length && !all ? el('p', { className: 'quiet note' }, 'Nothing fits all of that. The closest:') : null,
      found.length ? list(found.slice(0, many)) : null,
      found.length > many ? button('Show more', 'plain wide', () => find(name, many + PAGE)) : null,
      isNew ? button(`Make “${name}”`, found.length ? 'plain wide' : 'main wide', () => {
        const exercise = { id: crypto.randomUUID(), name, ...start, ...(found[0] && { muscle: found[0].muscle }) };
        app.save(plan.createExercise(app.data(), exercise));
        pick(exercise, box.value, true);
      }) : null,
    ].filter(Boolean));
  };
  box.oninput = () => {
    const name = box.value.trim();
    history.replaceState({ ...history.state, query: name }, ''); // so going back finds the same search
    if (name) find(name);
    else results.replaceChildren(...browse());
  };
  box.onkeydown = (event) => { if (event.key === 'Enter') box.blur(); };
  if (query) find(query);
  else results.replaceChildren(...browse());
  return [box, results];
}

export function exercisesScreen(app, { query } = {}) {
  const data = app.data();
  const detail = (exercise) => {
    const times = timeline(data, exercise.id);
    return times.length ? statusLine(standing(times)) : about(exercise);
  };
  return [
    el('h1', {}, 'Exercises'),
    ...picker(app, plan.allExercises(data), ({ id }, typed) => app.go({ name: 'exercise', exercise: id, from: { name: 'exercises', query: typed } }), { detail, query }),
  ];
}

// Picking an exercise for a session, from its page or in the middle of its workout.
export function addScreen(app, session, from, query) {
  const taken = session.exercises;
  const pick = (exercise, typed, isNew) => {
    app.save(plan.addExercise(app.data(), session.id, exercise));
    if (from.name === 'workout') return app.go({ name: 'workout', exercise: exercise.id });
    app.go(isNew ? { name: 'exercise', exercise: exercise.id, from } : from); // a new one opens, to set its muscle
  };
  return [
    back(from.name === 'workout' ? 'Workout' : session.name, () => app.go(from)),
    el('h1', {}, 'Add an exercise'),
    ...picker(app, plan.allExercises(app.data()).filter(({ id }) => !taken.some((exercise) => exercise.id === id)), pick, { taken, query }),
  ];
}

export function exerciseScreen(app, exercise, from) {
  const data = app.data();
  const { id } = exercise;
  const times = timeline(data, id);
  const change = (part) => app.save(plan.changeExercise(app.data(), id, part));
  const step = el('input', { id: 'step', type: 'text', inputMode: 'decimal', value: exercise.step, autocomplete: 'off' });
  step.oninput = () => typed(step) > 0 && change({ step: typed(step) });
  const muscle = el('select', { id: 'muscle', onchange: () => change({ muscle: muscle.value }) },
    [...new Set([...muscles, exercise.muscle])].map((name) => el('option', { selected: name === exercise.muscle }, name)));
  const counts = el('input', { id: 'counts', type: 'checkbox', checked: Boolean(exercise.bodyweight), onchange: () => change({ bodyweight: counts.checked }) });
  const inSession = (session) => {
    const tick = el('input', { type: 'checkbox', checked: session.exercises.some((item) => item.id === id) });
    tick.onchange = () => app.save(tick.checked
      ? plan.addExercise(app.data(), session.id, plan.allExercises(app.data()).find((item) => item.id === id))
      : plan.removeExercise(app.data(), session.id, id));
    return el('label', {}, session.name, tick);
  };
  const opener = data.routine.find((session) => session.id === from.session); // the session you came from, if you did
  const title = { exercises: 'Exercises', progress: 'Progress' }[from.name] ?? opener?.name ?? 'Sessions';

  return [
    back(title, () => app.go(from)),
    nameBox(exercise.name, 'Exercise name', (name) => change({ name })),
    from.name === 'session' && opener?.exercises.some((item) => item.id === id) ? button(`Remove from ${opener.name}`, 'plain outline', () => {
      takeOut(app, opener, exercise);
      app.go(from);
    }) : null,
    times.length ? chart(times, exercise) : null,
    el('h2', {}, 'In your sessions'),
    el('div', { className: 'fields' }, data.routine.map(inSession)),
    el('h2', {}, 'Settings'),
    el('div', { className: 'fields' },
      el('label', {}, 'Muscle', muscle),
      el('label', {}, 'Go up by', el('span', {}, step, ' kg')),
      // Fixed once there are sets, because old and new ones could no longer be compared.
      times.length ? null : el('label', {}, 'Lifts your bodyweight', counts)),
    times.length ? el('h2', {}, 'Past workouts') : null,
    times.length ? el('ol', { className: 'sets' }, times.toReversed().map((time) => el('li', { className: 'past' },
      el('span', {}, el('strong', {}, shortDate(time.when)), statusLine(time)),
      el('span', {}, time.sets.map(({ weight, reps }) => `${weight} × ${reps}`).join(', '))))) : null,
    plan.canDelete(data, id) ? tapTwice('Delete exercise', 'Tap again to delete it everywhere.', () => {
      app.save(plan.deleteExercise(app.data(), id));
      app.go(from);
    }) : null,
  ].filter(Boolean);
}

// The best set, turned into a one-rep max so any weight and reps can share one line.
function chart(times, exercise) {
  const number = el('strong', { className: 'big' });
  const about = el('span', { className: 'quiet' });
  const read = ({ best, when, sets }) => {
    number.textContent = `${Math.round(best)} kg`;
    about.textContent = `${shortDate(when)}, ${sets.map(({ weight, reps }) => `${weight} × ${reps}`).join(', ')}`;
  };
  const now = standing(times);
  const drawing = times.length > 1 ? line(times, read) : null;
  if (!drawing) read(times[0]);
  return el('section', { className: 'chart' },
    el('p', {}, el('i', { className: `key ${now.stalled ? 'red' : now.colour ?? 'first'}` }), `${status(now)}${now.change === null ? '' : `, ${percent(now.change)} since you started`}`),
    number, about, drawing,
    now.stalled ? el('p', {}, 'Your main sets haven’t improved in the last three goes. Extra sets don’t count.') : null,
    el('p', { className: 'quiet' }, `Your best set as a one-rep max${exercise.bodyweight ? ', including your bodyweight' : ''}.`));
}
