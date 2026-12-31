// The screens for changing the plan. What each change does is in plan.js.
import { muscles } from './exercises.js';
import * as plan from './plan.js';
import { lastSets, nextSession } from './workout.js';
import { button, el, typed } from './ui.js';

// app gives these screens the data, a way to save it, and a way to move between screens.
export function planScreen(app, page) {
  const session = app.data().routine.find(({ id }) => id === page.session);
  if (page.name === 'sessions') return sessions(app);
  if (page.name === 'session') return oneSession(app, session);
  if (page.name === 'add') return addExercise(app, session);
  return oneExercise(app, session, session.exercises.find(({ id }) => id === page.exercise));
}

const back = (text, onclick) => el('nav', {}, button(`‹ ${text}`, 'back', onclick));

// A list where tapping a row opens it, and the arrow moves it up one place.
const list = (items, detail, open, moveUp) => el('ol', { className: 'sets' }, items.map((item, i) =>
  el('li', { className: 'row' },
    button([el('span', { className: 'name' }, item.name), el('span', { className: 'quiet' }, detail(item))], 'open', () => open(item)),
    i ? button('↑', 'step', () => moveUp(item), `Move ${item.name} up`) : null)));

function sessions(app) {
  const data = app.data();
  const count = ({ exercises }) => `${exercises.length} exercise${exercises.length === 1 ? '' : 's'}`;
  return [
    back('Home', () => app.go(null)),
    el('h1', {}, 'Sessions'),
    list(data.routine, (session) => (session === nextSession(data) ? `Next, ${count(session)}` : count(session)),
      ({ id }) => app.go({ name: 'session', session: id }),
      ({ id }) => app.change(plan.moveSessionUp, id)),
    button('Add a session', 'main', () => {
      const id = crypto.randomUUID();
      app.change(plan.addSession, id);
      app.go({ name: 'session', session: id });
      document.getElementById('name').focus();
    }),
  ];
}

function oneSession(app, session) {
  const data = app.data();
  return [
    back('Sessions', () => app.go({ name: 'sessions' })),
    nameBox(session.name, 'Session name', (name) => app.save(plan.renameSession(app.data(), session.id, name))),
    session.exercises.length ? list(session.exercises, ({ muscle }) => muscle,
      ({ id }) => app.go({ name: 'exercise', session: session.id, exercise: id }),
      ({ id }) => app.change(plan.moveExerciseUp, session.id, id)) : null,
    button('Add an exercise', 'main', () => {
      app.go({ name: 'add', session: session.id });
      document.getElementById('search').focus();
    }),
    session === nextSession(data) ? el('p', { className: 'quiet middle' }, 'This session is next')
      : button('Do this one next', 'plain', () => app.change(plan.makeNext, session.id)),
    data.routine.length > 1 ? removeButton('Remove session', () => {
      app.save(plan.removeSession(app.data(), session.id));
      app.go({ name: 'sessions' });
    }) : null,
  ].filter(Boolean);
}

function addExercise(app, session) {
  const results = el('div', {});
  const search = el('input', { id: 'search', className: 'box', type: 'text', placeholder: 'Search or type a new one', label: 'Search exercises', autocomplete: 'off' });
  const add = (exercise) => {
    app.save(plan.addExercise(app.data(), session.id, exercise));
    app.go({ name: 'session', session: session.id });
  };
  const same = (text) => ({ name }) => name.toLowerCase() === text.toLowerCase();

  search.oninput = () => {
    const name = search.value.trim();
    const found = plan.choices(app.data(), session.id, name);
    const isNew = name && !found.some(same(name)) && !session.exercises.some(same(name));
    results.replaceChildren(
      ...[...new Set(found.map(({ muscle }) => muscle))].flatMap((muscle) => [
        el('h2', {}, muscle),
        el('ul', { className: 'sets' }, found.filter((exercise) => exercise.muscle === muscle)
          .map((exercise) => el('li', {}, button(exercise.name, 'logged name', () => add(exercise))))),
      ]),
      ...(isNew ? [button(`Add “${name}”`, found.length ? 'plain wide' : 'main wide', () => {
        const id = crypto.randomUUID();
        app.save(plan.addExercise(app.data(), session.id, { id, name, muscle: found[0]?.muscle ?? muscles[0], step: 2.5 }));
        app.go({ name: 'exercise', session: session.id, exercise: id }); // to set its muscle and weights
      })] : []));
  };
  search.oninput();
  return [back(session.name, () => app.go({ name: 'session', session: session.id })), el('h1', {}, 'Add an exercise'), search, results];
}

function oneExercise(app, session, exercise) {
  const change = (part) => app.save(plan.changeExercise(app.data(), exercise.id, part));
  const step = el('input', { id: 'step', type: 'text', inputMode: 'decimal', value: exercise.step, autocomplete: 'off' });
  step.oninput = () => typed(step) > 0 && change({ step: typed(step) });
  const muscle = el('select', { id: 'muscle', onchange: () => change({ muscle: muscle.value }) },
    [...new Set([...muscles, exercise.muscle])].map((name) => el('option', { selected: name === exercise.muscle }, name)));
  const counts = el('input', { id: 'counts', type: 'checkbox', checked: Boolean(exercise.bodyweight), onchange: () => change({ bodyweight: counts.checked }) });
  const isNew = lastSets(app.data(), exercise.id).length === 0;

  return [
    back(session.name, () => app.go({ name: 'session', session: session.id })),
    nameBox(exercise.name, 'Exercise name', (name) => change({ name })),
    el('div', { className: 'fields' },
      el('label', {}, 'Muscle', muscle),
      el('label', {}, 'Go up by', el('span', {}, step, ' kg')),
      // Fixed once there are sets, because old and new ones could no longer be compared.
      isNew ? el('label', {}, 'Lifts your bodyweight', counts) : null),
    button('Done', 'main', () => app.go({ name: 'session', session: session.id })),
    removeButton('Remove from session', () => {
      app.save(plan.removeExercise(app.data(), session.id, exercise.id));
      app.go({ name: 'session', session: session.id });
    }),
  ];
}

// The big title, which is also where you rename it. An empty name is ignored.
function nameBox(value, label, rename) {
  const input = el('input', { id: 'name', className: 'title', type: 'text', value, label, autocomplete: 'off' });
  input.oninput = () => input.value.trim() && rename(input.value.trim());
  input.onfocus = () => input.select();
  input.onkeydown = (event) => event.key === 'Enter' && input.blur();
  return input;
}

// Needs a second tap, and says that past workouts are safe.
function removeButton(text, remove) {
  const node = button(text, 'plain', () => {
    if (node.classList.contains('red')) return remove();
    node.classList.add('red');
    node.textContent = 'Tap again to remove. Past workouts are kept.';
  });
  return node;
}
