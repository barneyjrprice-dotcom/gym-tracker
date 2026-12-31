// The screens. Colours come from rules.js and what happens to the data from workout.js.
import { exerciseColour, rescueSet, setColour, targets } from './rules.js';
import { complete, lastSets, nextSession, start } from './workout.js';
import { routine } from './routine.js';

// ---- The data, kept on this phone only
const KEY = 'gym-tracker';
let data = JSON.parse(localStorage.getItem(KEY)) ?? { routine, next: 0, log: [], current: null, bodyweight: null };
function save(changed) {
  data = changed;
  localStorage.setItem(KEY, JSON.stringify(data));
}

// ---- What is on screen. `editing` is the logged set being corrected, if any.
let view = { at: 0, editing: null, weight: null, reps: null };

// Builds one element. Text always goes in as text, never as HTML.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  if (props.label) node.setAttribute('aria-label', props.label);
  node.append(...children.flat().filter((child) => child !== null && child !== undefined));
  return node;
}
const button = (text, className, onclick, label, disabled = false) => el('button', { type: 'button', className, onclick, label, disabled }, text);
const show = ({ weight, reps }) => `${weight} × ${reps}`;
const words = { green: 'Beats last time', amber: 'Level with last time', red: 'Below last time' };
const verdicts = { green: 'Progress', amber: 'Level', red: 'Down' };

function draw() {
  document.getElementById('screen').replaceChildren(...(data.current ? workoutScreen() : homeScreen()));
  live();
}

// ---- Home
function homeScreen() {
  const now = new Date();
  const session = nextSession(data);
  const last = data.log.at(-1);
  return [
    el('header', {},
      el('h1', {}, now.toLocaleDateString('en-GB', { weekday: 'long' })),
      el('p', { className: 'quiet' }, `${now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}, ${time(now)}`)),
    button([
      el('span', { className: 'big' }, session.name),
      el('span', {}, `${session.exercises.length} exercises`),
      el('span', { className: 'go' }, 'Start'),
    ], 'session', () => {
      save(start(data, new Date().toISOString()));
      open(0);
    }),
    last ? el('p', { className: 'quiet' }, `Last done: ${last.name}, ${new Date(last.finished).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}`) : null,
  ].filter(Boolean);
}
const time = (date) => date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

// ---- During a workout
function open(at) {
  view = { at, editing: null };
  fill();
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
      draw();
      scrollTo(0, 0);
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
  input.oninput = () => {
    const value = Number(input.value.replace(',', '.'));
    set(input.value.trim() === '' || Number.isNaN(value) ? null : value);
  };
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
    const value = Number(input.value.replace(',', '.'));
    save({ ...data, bodyweight: value > 0 ? value : null });
    live();
  };
  return el('label', { className: 'bodyweight' }, 'Your bodyweight', input, 'kg');
}

if (data.current) { // the app was closed mid-workout: carry on where the last set was logged
  view.at = Math.max(0, data.current.exercises.findLastIndex((exercise) => exercise.sets.length));
  fill();
}
draw();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !data.current) draw(); // keeps the day and time right
});
