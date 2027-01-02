// Past workouts: the list of them, the page for one, and deleting.
import { deleteWorkout, justDone } from './workout.js';
import { timeline } from './stats.js';
import { statusLine } from './progress.js';
import { back, button, el, tapTwice } from './ui.js';

const day = (when) => new Date(when).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const time = (when) => new Date(when).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

// The workout just deleted, so it can be put back. Undo is only offered while
// nothing else has changed since.
let deleted = null;
function remove(app, workout) {
  const before = app.data();
  app.save(deleteWorkout(before, workout.finished));
  const { log, routine } = app.data();
  deleted = { workout, before, log, routine };
}

// The way in, from Home and Progress.
export function pastButton(app, from) {
  const last = app.data().log.at(-1);
  return last ? button([
    el('span', { className: 'name' }, 'Past workouts ›'),
    el('span', { className: 'quiet' }, `Last: ${last.name}, ${day(last.finished)}`),
  ], 'open', () => app.go({ name: 'past', from })) : null;
}

export function pastScreen(app, from) {
  const data = app.data();
  const here = { name: 'past', from };
  const undo = deleted && deleted.log === data.log && deleted.routine === data.routine;
  return [
    back(from.name === 'progress' ? 'Progress' : 'Home', () => app.go(from)),
    el('h1', {}, 'Past workouts'),
    undo ? el('div', { className: 'notice' }, el('span', {}, `${deleted.workout.name} deleted`), button('Undo', 'name', () => {
      app.save({ ...app.data(), log: deleted.before.log, next: deleted.before.next });
      app.go(here);
    })) : null,
    data.log.length ? null : el('p', { className: 'quiet' }, 'None yet. Complete a workout and it shows up here.'),
    data.log.length ? el('ol', { className: 'sets' }, data.log.toReversed().map((workout) => el('li', { className: 'row' },
      button([el('span', { className: 'name' }, workout.name), el('span', { className: 'quiet' }, day(workout.finished))],
        'open', () => app.go({ name: 'done', workout: workout.finished, from: here })),
      button('Edit', 'remove', () => (data.current ? app.go({ name: 'done', workout: workout.finished, from: here }) : app.reopen(workout.finished)), `Edit ${workout.name}, ${day(workout.finished)}`),
      button('Delete', 'remove', () => {
        remove(app, workout);
        app.go(here);
      }, `Delete ${workout.name}, ${day(workout.finished)}`)))) : null,
    data.log.length > 1 ? tapTwice('Delete all past workouts', `Tap again to delete all ${data.log.length} for good. Your sessions stay.`, () => {
      const current = data.current?.edits ? null : data.current;
      app.save({ ...data, log: [], current, next: current ? data.next : 0 }); // a workout you're in the middle of carries on
      app.go(here);
    }) : null,
  ].filter(Boolean);
}

export function doneScreen(app, workout, from) {
  const data = app.data();
  return [
    back('Past workouts', () => app.go(from)),
    el('header', {}, el('h1', {}, workout.name), el('p', { className: 'quiet' }, `${day(workout.finished)}, ${time(workout.started)} to ${time(workout.finished)}`)),
    data.current ? el('p', { className: 'notice' }, data.current.edits === workout.finished ? 'You’re editing this one. Finish it from Home.' : 'To edit this, first finish the workout you’re in the middle of.')
      : button(justDone(data, new Date()) === workout ? 'Carry on with this workout' : 'Edit this workout', 'main', () => app.reopen(workout.finished)),
    button('Delete this workout', 'plain outline', () => {
      remove(app, workout);
      app.go(from);
    }),
    el('ol', { className: 'sets' }, workout.exercises.map(({ id, name, sets }) => {
      const result = timeline(data, id).find(({ when }) => when === workout.finished);
      return el('li', { className: 'past' },
        el('span', { className: 'what' }, el('strong', {}, name), result ? statusLine(result) : null),
        el('span', {}, sets.map(({ weight, reps, warmup }) => el('span', { className: warmup ? 'set quiet' : 'set' }, `${warmup ? 'Warm-up ' : ''}${weight} × ${reps}`))));
    })),
  ];
}
