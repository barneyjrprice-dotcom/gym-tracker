// The screens. Colours come from rules.js and what happens to the data from workout.js.
import { exerciseColour, rescueSet, setColour, targets, working } from './rules.js';
import { complete, justDone, lastSets, nextSession, reopen, start } from './workout.js';
import { routine } from './routine.js';
import { allExercises, updateWorkout } from './plan.js';
import { sessionScreen, sessionsScreen } from './sessions.js';
import { addScreen, exerciseScreen, exercisesScreen } from './exercise.js';
import { glance, progressScreen } from './progress.js';
import { doneScreen, pastButton, pastScreen } from './past.js';
import { backupButton, backupScreen } from './keep.js';
import { button, el, tapTwice, typed } from './ui.js';
import { keepUpdated, updateWaiting } from './updates.js';

// ---- The data, kept on this phone only
const KEY = 'gym-tracker';
const isDemo = new URLSearchParams(location.search).has('demo'); // made-up workouts, never saved
const demo = isDemo ? await import('./demo.js') : null;
const page = document.documentElement.dataset;
const steel = page.look ? await import('./steel.js') : null; // the bar, for the looks that show it
const isSteel = page.look === 'steel'; // the full look, with its beams and rulers
let data = isDemo ? demo.demoWorkout(new Date()) : JSON.parse(localStorage.getItem(KEY)) ?? { routine, next: 0, log: [], current: null, bodyweight: null };
function save(changed) {
  data = changed;
  if (!isDemo) localStorage.setItem(KEY, JSON.stringify(data));
}

// ---- What is on screen. `editing` is the logged set being corrected, if any.
let view = { at: 0, editing: null, weight: null, reps: null };

// Which screen is open. It's kept in the browser's history, so the back button,
// a swipe back and a refresh all do what you'd expect.
let screen = history.state ?? { name: data.current ? 'workout' : 'home', ...(isDemo && { exercise: data.current.exercises[0].id }) };

function go(to) {
  if (to.name !== screen.name) history.pushState(to, '');
  else history.replaceState(to, '');
  show(to);
}
function show(to) {
  screen = to;
  if (to.name === 'workout' && data.current) pickUp(to.exercise);
  draw();
  scrollTo(0, 0);
}
addEventListener('popstate', (event) => show(event.state ?? { name: 'home' }));

// What the other screens can do.
const app = {
  data: () => data,
  save: (changed) => save(updateWorkout(changed)),
  change: (how, ...args) => {
    save(updateWorkout(how(data, ...args)));
    draw();
  },
  go,
  // Opens a past workout again. An old one starts at its first exercise, one just completed where you left it.
  reopen: (finished) => {
    save(reopen(data, finished, new Date()));
    if (data.current) go({ name: 'workout', ...(!data.current.carriesOn && { exercise: data.current.exercises[0].id }) });
  },
};

const sum = ({ weight, reps }) => `${weight} × ${reps}`;
const words = { green: 'Beats last time', amber: 'Level with last time', red: 'Below last time' };
const verdicts = { green: 'Progress', amber: 'Level', red: 'Down' };

function draw() {
  if (updateWaiting() && screen.name === 'home') return location.reload();
  if (screen.name === 'workout' && !data.current) screen = { name: 'home' }; // finished or cancelled
  const session = data.routine.find(({ id }) => id === screen.session);
  const exercise = screen.exercise && allExercises(data).find(({ id }) => id === screen.exercise);
  const workout = data.log.find(({ finished }) => finished === screen.workout);
  const from = screen.from ?? { name: 'home' };
  const screens = {
    home: homeScreen,
    workout: workoutScreen,
    sessions: () => sessionsScreen(app),
    session: () => (session ? sessionScreen(app, session) : sessionsScreen(app)), // it may have been removed since
    add: () => (session ? addScreen(app, session, from, screen.query) : sessionsScreen(app)),
    exercises: () => exercisesScreen(app, screen),
    exercise: () => (exercise ? exerciseScreen(app, exercise, from) : exercisesScreen(app)),
    progress: () => progressScreen(app, screen),
    backup: () => backupScreen(app),
    past: () => pastScreen(app, from),
    done: () => (workout ? doneScreen(app, workout, from) : pastScreen(app, { name: 'home' })), // it may have been deleted since
  };
  document.body.dataset.screen = screen.name;
  document.getElementById('screen').replaceChildren(...[isDemo ? demoNote() : null, ...screens[screen.name]()].filter(Boolean));
  const open = tabOf(screen);
  document.getElementById('tabs').replaceChildren(...['Home', 'Sessions', 'Exercises', 'Progress'].map((text) => tab(text, text.toLowerCase(), text.toLowerCase() === open)));
  steel?.show(screen.name);
  live();
}

// The tab a screen belongs to is the one you came from.
const tabOf = ({ name, from }) => (from ? tabOf(from) : { workout: 'home', backup: 'home', session: 'sessions' }[name] ?? name);

const demoNote = () => (isSteel
  ? el('p', { className: 'demo' }, 'Demo, nothing is saved', button('Start my own', 'plain', () => location.assign('./')))
  : el('p', { className: 'demo' }, 'Draft look', el('span', { className: 'drafts' }, ['a', 'b', 'c', 'd', 'e'].map((look) => {
    const node = button(look.toUpperCase(), '', () => {
      page.look = look;
      history.replaceState(history.state, '', `?demo&look=${look}`);
      draw();
    }, `Draft ${look.toUpperCase()}`);
    node.setAttribute('aria-pressed', look === page.look);
    return node;
  }))));

function tab(text, name, isOpen) {
  const node = button(text, 'tab', () => go({ name }));
  if (isOpen) node.setAttribute('aria-current', 'page');
  return node;
}

// ---- Home
function homeScreen() {
  const now = new Date();
  const { current } = data;
  const session = current ?? nextSession(data);
  const empty = session.exercises.length === 0;
  const isEdit = current?.edits && !current.carriesOn;
  const done = justDone(data, now);
  return [
    el('header', {},
      el('h1', {}, now.toLocaleDateString('en-GB', { weekday: 'long' })),
      el('p', { className: 'quiet' }, `${now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}, ${time(now)}`)),
    done ? el('div', { className: 'demo' }, el('span', {}, `${done.name} completed`), button('Go back in', 'name', () => {
      save(reopen(data, done.finished, new Date()));
      go({ name: 'workout' });
    })) : null,
    button([
      el('span', { className: 'big' }, session.name),
      el('span', {}, session.exercises.map((exercise) => exercise.name).join(', ')),
      el('span', { className: 'go' }, isEdit ? 'Finish editing' : current ? 'Carry on' : empty ? 'Add exercises' : 'Start'),
    ], 'session', () => {
      if (!current && empty) return go({ name: 'session', session: session.id });
      if (!current) save(start(data, new Date().toISOString()));
      go({ name: 'workout' });
    }),
    current ? tapTwice(...(current.edits ? ['Undo my changes', 'Tap again. It goes back to how it was saved.'] : ['Cancel this workout', 'Tap again to cancel. Its sets will be lost.']), () => {
      save({ ...data, current: null });
      draw();
    }) : null,
    glance(app),
    el('div', { className: 'links' }, pastButton(app, { name: 'home' }), isDemo ? null : backupButton(app)),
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

// Picks a workout up at the exercise asked for, or the last one with a set logged.
function pickUp(id) {
  const { exercises } = data.current;
  const wanted = exercises.findIndex((exercise) => exercise.id === id);
  view = { at: Math.max(0, wanted >= 0 ? wanted : exercises.findLastIndex((exercise) => exercise.sets.length)), editing: null };
  fill();
}

// The set being entered: which exercise it's in, its place among the warm-ups or the
// working sets, and the same one last time.
function place() {
  const exercise = data.current.exercises[view.at];
  const warmup = Boolean(view.warmup);
  const index = exercise.sets.slice(0, view.editing ?? exercise.sets.length).filter((set) => Boolean(set.warmup) === warmup).length;
  return { exercise, warmup, index, before: lastSets(data, exercise.id, warmup)[index] };
}

// Fills the boxes for the next set: last time's set first, or else the set just done.
function fill() {
  const { exercise: { sets }, before } = place();
  const from = before ?? sets.at(-1) ?? { weight: null, reps: null };
  view.weight = from.weight;
  view.reps = from.reps;
}

function workoutScreen() {
  const { exercises, name } = data.current;
  const { exercise, warmup, index, before } = place();
  const last = lastSets(data, exercise.id);
  const { sets } = exercise;
  const finished = view.editing === null && last.length > 0 && working(sets).length >= last.length;
  const title = `${warmup ? 'Warm-up' : 'Set'} ${index + 1}`;
  const isLast = view.at === exercises.length - 1;
  const { edits, carriesOn } = data.current;
  const isEdit = edits && !carriesOn;

  return [
    isEdit ? el('div', { className: 'demo' }, el('span', {}, `Editing ${new Date(edits).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}`), button('Done', 'name', finish)) : null,
    el('nav', {},
      button('‹', 'step', () => open(view.at - 1), 'Previous exercise', view.at === 0),
      el('span', { className: 'quiet' }, `${name}, ${view.at + 1} of ${exercises.length}`),
      button('›', 'step', () => open(view.at + 1), 'Next exercise', isLast)),
    el('div', { className: 'done' },
      el('h1', {}, exercise.name),
      demo && why(exercise),
      exercise.bodyweight && (!isEdit || !weighed(exercise)) ? bodyweightRow() : null,
      sets.length ? el('ol', { className: 'sets' }, sets.map((set, i) => setRow(set, last[working(sets.slice(0, i)).length], i, isSteel || page.look === 'e' ? steel.beam(last, sets, i) : undefined))) : null,
      finished ? result(last, exercise) : null),
    el('section', { className: 'entry' },
      el('div', { className: 'heading' }, el('h2', {}, view.editing === null ? title : `Correct ${title.toLowerCase()}`), warmupTick()),
      last.length === 0 && !warmup ? el('p', { className: 'quiet' }, 'First time. This sets the mark to beat.') : null,
      before ? el('p', { className: 'quiet' }, `Last time ${sum(before)}.${warmup ? '' : ' Beat it with:'}`) : null,
      before && !warmup ? el('div', { className: 'options' }, targets(before, exercise.step).map((set) => button(sum(set), 'option', () => {
        Object.assign(view, { weight: set.weight, reps: set.reps });
        draw();
      }))) : null,
      number('weight', exercise.bodyweight ? 'kg added' : 'kg', exercise.step, 0),
      number('reps', 'reps', 1, 1),
      el('p', { id: 'live' }),
      button(view.editing !== null ? 'Save set' : warmup ? 'Log warm-up' : 'Log set', 'main', logSet),
      view.editing === null ? null : button('Delete this set', 'plain', deleteSet)),
    button(!isLast ? 'Next exercise' : isEdit ? 'Save changes' : 'Complete session', isLast ? 'main finish' : 'plain', () => (isLast ? finish() : open(view.at + 1))),
    data.routine.some(({ id }) => id === data.current.id) ? button('Add an exercise', 'plain', () =>
      go({ name: 'add', session: data.current.id, from: { name: 'workout', exercise: exercise.id } })) : null,
  ].filter(Boolean);
}

// Completes the workout, or saves the changes to a past one and shows it.
function finish() {
  if (view.editing !== null && isReady()) logSet(); // a set being corrected is kept, even if you didn't save it first
  const { edits, carriesOn } = data.current;
  save(complete(data, new Date().toISOString()));
  const to = edits && !carriesOn ? { name: 'done', workout: edits, from: { name: 'past', from: { name: 'home' } } } : { name: isDemo ? 'progress' : 'home' };
  history.replaceState(to, '');
  show(to);
}

const why = (exercise) => {
  const line = demo.why(data, exercise);
  return line ? el('p', { className: 'why' }, line) : null;
};

// Warm-ups are saved but never scored. It stays ticked until you untick it.
function warmupTick() {
  const tick = el('input', { id: 'warmup', type: 'checkbox', checked: Boolean(view.warmup) });
  tick.onchange = () => {
    view.warmup = tick.checked;
    if (view.editing === null) fill();
    draw();
  };
  return el('label', {}, 'Warm-up', tick);
}

function setRow(set, before, i, beam) {
  const colour = before && !set.warmup ? setColour(before, set) : null;
  return el('li', {}, button([
    el('span', { className: 'numbers' }, sum(set)),
    beam ?? el('span', { className: colour ?? 'quiet' }, colour ? words[colour] : set.warmup ? 'Warm-up' : 'New set'),
  ], 'logged', () => {
    Object.assign(view, { editing: i, weight: set.weight, reps: set.reps, warmup: set.warmup });
    draw();
  }, `Set ${i + 1}, ${sum(set)}. Tap to correct`));
}

// The overall colour, and the one set that would lift it.
function result(last, exercise) {
  const colour = exerciseColour(last, exercise.sets);
  const rescue = rescueSet(last, exercise.sets, exercise.step);
  return el('section', { className: `result ${colour}` },
    el('strong', {}, verdicts[colour]),
    rescue ? el('span', {}, `One more set of ${sum(rescue.set)} makes it ${rescue.colour}.`) : null,
    !rescue && colour === 'red' ? el('span', {}, 'One more set won’t change this. Beat it next time.') : null,
    rescue ? button('Use it', 'option', () => {
      Object.assign(view, { weight: rescue.set.weight, reps: rescue.set.reps, warmup: false });
      draw();
    }) : null);
}

// A number you can type, or nudge with the buttons.
function number(key, unit, step, least) {
  const input = el('input', { id: key, type: 'text', inputMode: key === 'weight' ? 'decimal' : 'numeric', value: view[key] ?? '', label: unit, autocomplete: 'off' });
  const { before } = place();
  const ruler = !isSteel ? null : steel.ruler({ key, step, last: before?.[key], read: () => view[key] ?? 0, write: (value) => {
    input.value = Math.max(least, value);
    set(Math.max(least, value));
  } });
  const set = (value) => {
    view[key] = value;
    ruler?.update();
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
    button('+', 'step', () => nudge(step), `More ${unit}`), ruler?.node);
}

const isReady = () => view.weight !== null && view.weight >= 0 && Number.isInteger(view.reps) && view.reps > 0;

// Says how the numbers in the boxes compare, before the set is logged.
function live() {
  const line = document.getElementById('live');
  if (!line) return;
  const { exercise, warmup, before } = place();
  const colour = before && !warmup && isReady() ? setColour(before, thisSet(exercise)) : null;
  line.className = colour ?? 'quiet';
  line.textContent = colour ? words[colour] : '';
  const last = lastSets(data, exercise.id);
  const finished = view.editing === null && last.length > 0 && working(exercise.sets).length >= last.length;
  steel?.light(finished ? exerciseColour(last, exercise.sets) : colour);
  document.querySelector('.entry .main').disabled = !isReady() || (exercise.bodyweight && !weighed(exercise));
}

// Pull-ups remember what you weighed on the day, so old sessions stay true.
const weighed = (exercise) => (data.current.edits && exercise.sets[0]?.bodyweight) || data.bodyweight;
const thisSet = (exercise) => ({ weight: view.weight, reps: view.reps, ...(exercise.bodyweight && { bodyweight: weighed(exercise) }), ...(view.warmup && { warmup: true }) });

function changeSets(change) {
  const { current } = data;
  const exercises = current.exercises.map((exercise, i) => (i === view.at ? { ...exercise, sets: change(exercise.sets, exercise) } : exercise));
  save({ ...data, current: { ...current, exercises } });
  if (view.editing !== null) Object.assign(view, { editing: null, warmup: false });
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

show(screen); // a workout that was under way when the app closed opens again

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && screen.name === 'home') draw(); // keeps the day and time right
});
keepUpdated(() => screen.name === 'home' && draw());
