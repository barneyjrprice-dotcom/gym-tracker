// The screens for your sessions. What each change does is in plan.js.
import * as plan from './plan.js';
import { nextSession } from './workout.js';
import { back, button, el, nameBox, tapTwice } from './ui.js';

// app gives these screens the data, a way to save it, and a way to move between screens.
// A list where tapping a row opens it, the arrow moves it up one place, and
// Remove (if there is one) takes it out.
const list = (items, detail, open, moveUp, remove) => el('ol', { className: 'sets' }, items.map((item, i) =>
  el('li', { className: 'row' },
    button([el('span', { className: 'name' }, item.name), el('span', { className: 'quiet' }, detail(item))], 'open', () => open(item)),
    i ? button('↑', 'step', () => moveUp(item), `Move ${item.name} up`) : null,
    remove ? button('Remove', 'remove', () => remove(item), `Remove ${item.name}`) : null)));

// The exercise just taken out of a session, so it can be put back.
let removed = null;
export function takeOut(app, session, exercise) {
  removed = { session: session.id, exercise, at: session.exercises.findIndex(({ id }) => id === exercise.id) };
  app.change(plan.removeExercise, session.id, exercise.id);
}

export function sessionsScreen(app) {
  const data = app.data();
  removed = null;
  const count = ({ exercises }) => `${exercises.length} exercise${exercises.length === 1 ? '' : 's'}`;
  return [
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

export function sessionScreen(app, session) {
  const here = { name: 'session', session: session.id };
  const data = app.data();
  const undo = removed?.session === session.id && !session.exercises.some(({ id }) => id === removed.exercise.id);
  return [
    back('Sessions', () => app.go({ name: 'sessions' })),
    nameBox(session.name, 'Session name', (name) => app.save(plan.renameSession(app.data(), session.id, name))),
    session.exercises.length ? list(session.exercises, ({ muscle }) => muscle,
      ({ id }) => app.go({ name: 'exercise', exercise: id, from: here }),
      ({ id }) => app.change(plan.moveExerciseUp, session.id, id),
      (exercise) => takeOut(app, session, exercise)) : null,
    undo ? el('div', { className: 'notice' }, el('span', {}, `${removed.exercise.name} removed`),
      button('Undo', 'name', () => app.change(plan.addExercise, session.id, removed.exercise, removed.at))) : null,
    button('Add an exercise', 'main', () => {
      app.go({ name: 'add', session: session.id, from: here });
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

const removeButton = (text, remove) => tapTwice(text, 'Tap again to remove. Past workouts are kept.', remove);
