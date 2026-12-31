// The screens. Colours come from rules.js and what happens to the data from workout.js.
import { exerciseColour, rescueSet, setColour, targets } from './rules.js';
import { complete, lastSets, nextSession, start } from './workout.js';
import { routine } from './routine.js';
import { updateWorkout } from './plan.js';
import { planScreen } from './sessions.js';
import { button, el, tapTwice, typed } from './ui.js';
import { keepUpdated, updateWaiting } from './updates.js';

// ---- The data, kept on this phone only
const KEY = 'gym-tracker';
let data = JSON.parse(localStorage.getItem(KEY)) ?? { routine, next: 0, log: [], current: null, bodyweight: null };
function save(changed) {
  data = changed;
  localStorage.setItem(KEY, JSON.stringify(data));
}

// ---- What is on screen. `editing` is the logged set being corrected, if any.
let view = { at: 0, editing: null, weight: null, reps: null };

// Which plan screen is open, or null for Home. A workout covers both until you leave it.
let page = null;
let inWorkout = Boolean(data.current);
const plan = {
  data: () => data,
  save: (changed) => save(updateWorkout(changed)),
  change: (how, ...args) => {
    save(updateWorkout(how(data, ...args)));
    draw();
  },
  go: (to) => {
    page = to;
    draw();
    scrollTo(0, 0);
  },
};


const show = ({ weight, reps }) => `${weight} × ${reps}`;
const words = { green: 'Beats last time', amber: 'Level with last time', red: 'Below last time' };
const verdicts = { green: 'Progress', amber: 'Level', red: 'Down' };

function draw() {
  if (updateWaiting() && !data.current && !page) return location.reload();
  document.getElementById('screen').replaceChildren(...(inWorkout ? workoutScreen() : page ? planScreen(plan, page) : homeScreen()));
  live();
}

// ---- Home
function homeScreen() {
  const now = new Date();
  const { current } = data;
  const session = current ?? nextSession(data);
  const last = data.log.at(-1);
  const empty = session.exercises.length === 0;
  return [
    el('header', {},
      button('Sessions', 'menu', () => plan.go({ name: 'sessions' })),
      el('h1', {}, now.toLocaleDateString('en-GB', { weekday: 'long' })),
      el('p', { className: 'quiet' }, `${now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}, ${time(now)}`)),
    button([
      el('span', { className: 'big' }, session.name),
      el('span', {}, session.exercises.map((exercise) => exercise.name).join(', ')),
      el('span', { className: 'go' }, current ? 'Carry on' : empty ? 'Add exercises' : 'Start'),
    ], 'session', () => {
      if (current) return carryOn();
      if (empty) return plan.go({ name: 'session', session: session.id });
      save(start(data, new Date().toISOString()));
      open(0);
    }),
    current ? tapTwice('Cancel this workout', 'Tap again to cancel. Its sets will be lost.', () => {
      save({ ...data, current: null });
      draw();
    }) : null,
    last ? el('p', { className: 'quiet' }, `Last done: ${last.name}, ${new Date(last.finished).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}`) : null,
  ].filter(Boolean);
}
const time = (date) => date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

// ---- During a workout
function open(at) {
  inWorkout = true;
  view = { at, editing: null };
  fill();
  draw();
  scrollTo(0, 0);
}

// Picks a workout back up at the last exercise with a set logged.
const carryOn = () => open(Math.max(0, data.current.exercises.findLastIndex((exercise) => exercise.sets.length)));

function leave() {
  inWorkout = false;
  draw();
  scrollTo(0, 0);
}

// Fills the boxes for the next set: last time's set first, or else the set just done.
function fill() {
  const { sets, id } = data.current.exercises[view.at];
  const from = lastSets(data, id)[sets.length] ?? sets.at(-1) ?? { weight: null, reps: null };
  view.weight = from.weight;
  view.reps = from.reps;
}

function workoutScreen() {
  const { exercises, name } = data.current;
  const exercise = exercises[view.at];
  const last = lastSets(data, exercise.id);
  const { sets } = exercise;
  const index = view.editing ?? sets.length;
  const before = last[index];
  const finished = view.editing === null && last.length > 0 && sets.length >= last.length;
  const isLast = view.at === exercises.length - 1;

  return [
    button('‹ Home', 'back', leave),
    el('nav', {},
      button('‹', 'step', () => open(view.at - 1), 'Previous exercise', view.at === 0),
      el('span', { className: 'quiet' }, `${name}, ${view.at + 1} of ${exercises.length}`),
      button('›', 'step', () => open(view.at + 1), 'Next exercise', isLast)),
    el('h1', {}, exercise.name),
    exercise.bodyweight ? bodyweightRow() : null,
    sets.length ? el('ol', { className: 'sets' }, sets.map((set, i) => setRow(set, last[i], i))) : null,
    finished ? result(last, exercise) : null,
    el('section', { className: 'entry' },
      el('h2', {}, view.editing === null ? `Set ${index + 1}` : `Correct set ${index + 1}`),
      last.length === 0 ? el('p', { className: 'quiet' }, 'First time. This sets the mark to beat.') : null,
      before ? el('p', { className: 'quiet' }, `Last time ${show(before)}. Beat it with:`) : null,
      before ? el('div', { className: 'options' }, targets(before, exercise.step).map((set) => button(show(set), 'option', () => {
        Object.assign(view, { weight: set.weight, reps: set.reps });
        draw();
      }))) : null,
      number('weight', exercise.bodyweight ? 'kg on the belt' : 'kg', exercise.step, 0),
      number('reps', 'reps', 1, 1),
      el('p', { id: 'live' }),
      button(view.editing === null ? 'Log set' : 'Save', 'main', logSet),
      view.editing === null ? null : button('Delete this set', 'plain', deleteSet)),
    button(isLast ? 'Complete session' : 'Next exercise', isLast ? 'main finish' : 'plain', () => {
      if (!isLast) return open(view.at + 1);
      save(complete(data, new Date().toISOString()));
      leave();
    }),
  ].filter(Boolean);
}

function setRow(set, before, i) {
  const colour = before ? setColour(before, set) : null;
  return el('li', {}, button([
    el('span', { className: 'numbers' }, show(set)),
    el('span', { className: colour ?? 'quiet' }, colour ? words[colour] : 'New set'),
  ], 'logged', () => {
    Object.assign(view, { editing: i, weight: set.weight, reps: set.reps });
    draw();
  }, `Set ${i + 1}, ${show(set)}. Tap to correct`));
}

// The overall colour, and the one set that would lift it.
function result(last, exercise) {
  const colour = exerciseColour(last, exercise.sets);
  const rescue = rescueSet(last, exercise.sets);
  return el('section', { className: `result ${colour}` },
    el('strong', {}, verdicts[colour]),
    rescue ? el('span', {}, `One more set of ${show(rescue.set)} makes it ${rescue.colour}.`) : null,
    rescue ? button('Use it', 'option', () => {
      Object.assign(view, { weight: rescue.set.weight, reps: rescue.set.reps });
      draw();
    }) : null);
}

// A number you can type, or nudge with the buttons.
function number(key, unit, step, least) {
  const input = el('input', { id: key, type: 'text', inputMode: key === 'weight' ? 'decimal' : 'numeric', value: view[key] ?? '', label: unit, autocomplete: 'off' });
  const set = (value) => {
    view[key] = value;
    live();
  };
  const nudge = (by) => {
    set(Math.max(least, (view[key] ?? 0) + by));
    input.value = view[key];
  };
  input.oninput = () => set(typed(input));
  input.onfocus = () => input.select();
  return el('div', { className: 'number' },
    button('−', 'step', () => nudge(-step), `Less ${unit}`),
    el('label', {}, input, el('span', { className: 'quiet' }, unit)),
    button('+', 'step', () => nudge(step), `More ${unit}`));
}

const isReady = () => view.weight !== null && view.weight >= 0 && Number.isInteger(view.reps) && view.reps > 0;

// Says how the numbers in the boxes compare, before the set is logged.
function live() {
  const line = document.getElementById('live');
  if (!line) return;
  const exercise = data.current.exercises[view.at];
  const before = lastSets(data, exercise.id)[view.editing ?? exercise.sets.length];
  const colour = before && isReady() ? setColour(before, thisSet(exercise)) : null;
  line.className = colour ?? 'quiet';
  line.textContent = colour ? words[colour] : '';
  document.querySelector('.entry .main').disabled = !isReady() || (exercise.bodyweight && !data.bodyweight);
}

// Pull-ups remember what you weighed on the day, so old sessions stay true.
const thisSet = (exercise) => ({ weight: view.weight, reps: view.reps, ...(exercise.bodyweight && { bodyweight: data.bodyweight }) });

function changeSets(change) {
  const { current } = data;
  const exercises = current.exercises.map((exercise, i) => (i === view.at ? { ...exercise, sets: change(exercise.sets, exercise) } : exercise));
  save({ ...data, current: { ...current, exercises } });
  view.editing = null;
  fill();
  draw();
}
const logSet = () => changeSets((sets, exercise) => (view.editing === null ? [...sets, thisSet(exercise)] : sets.with(view.editing, thisSet(exercise))));
const deleteSet = () => changeSets((sets) => sets.filter((_, i) => i !== view.editing));

function bodyweightRow() {
  const input = el('input', { id: 'bodyweight', type: 'text', inputMode: 'decimal', value: data.bodyweight ?? '', autocomplete: 'off' });
  input.oninput = () => {
    save({ ...data, bodyweight: typed(input) > 0 ? typed(input) : null });
    live();
  };
  return el('label', { className: 'bodyweight' }, 'Your bodyweight', input, 'kg');
}

// If the app was closed mid-workout, go straight back to it.
if (inWorkout) carryOn();
else draw();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !inWorkout && !page) draw(); // keeps the day and time right
});
keepUpdated(() => !data.current && !page && draw());
