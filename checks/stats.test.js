import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exerciseStats, muscleStats, sessionStats, standing, timeline, workouts } from '../stats.js';

// Builds a log from lines like ['2027-01-01', { row: '80x8 75x8', curl: '30x10' }].
const muscle = { row: 'Back', curl: 'Biceps' };
const sets = (text) => text.split(' ').map((set) => ({ weight: Number(set.split('x')[0]), reps: Number(set.split('x')[1]) }));
const log = (...days) => ({
  routine: [{ id: 'pull', name: 'Pull day', exercises: [] }],
  log: days.map(([day, done]) => ({
    id: 'pull', name: 'Pull day', started: `${day}T10:00:00Z`, finished: `${day}T10:50:00Z`,
    exercises: Object.entries(done).map(([id, text]) => ({ id, name: id, muscle: muscle[id], step: 2.5, sets: sets(text) })),
  })),
});
const rows = (...texts) => log(...texts.map((row, i) => [`2027-01-0${i + 1}`, { row }]));
const colours = (data) => timeline(data, 'row').map(({ colour }) => colour);

test('each time is compared with the time before, and the first has no colour', () => {
  assert.deepEqual(colours(rows('80x8', '80x9', '80x9', '80x7')), [null, 'green', 'amber', 'red']);
});

test('missing an exercise for a day leaves no gap in its progress', () => {
  const data = log(['2027-01-01', { row: '80x8' }], ['2027-01-03', { curl: '30x10' }], ['2027-01-05', { row: '80x9' }]);
  assert.deepEqual(colours(data), [null, 'green']);
});

test('three times in a row without progress is stalled', () => {
  const stalled = (...texts) => standing(timeline(rows(...texts), 'row')).stalled;
  assert.equal(stalled('80x8', '80x8', '80x8', '80x8'), true);
  assert.equal(stalled('80x8', '80x8', '80x7', '80x7'), true);
  assert.equal(stalled('80x8', '80x8', '80x8'), false); // only twice so far
  assert.equal(stalled('80x8', '80x8', '80x8', '80x9'), false); // just moved
});

test('adding a set every time does not hide a stall', () => {
  const more = (count) => Array(count).fill('80x8').join(' ');
  const times = timeline(rows(more(2), more(3), more(4), more(5)), 'row');
  assert.deepEqual(times.map(({ colour }) => colour), [null, 'green', 'green', 'green']); // each day still counts as progress
  assert.equal(standing(times).stalled, true); // but the main sets are stuck
  const moved = timeline(rows(more(2), more(3), more(4), '80x9 80x8 80x8 80x8'), 'row');
  assert.equal(standing(moved).stalled, false);
});

test('an exercise with only warm-ups is left out', () => {
  const data = rows('80x8', '80x8', '80x9');
  data.log[1].exercises[0].sets = [{ weight: 40, reps: 10, warmup: true }];
  assert.deepEqual(colours(data), [null, 'green']);
  assert.deepEqual(workouts(data).map((workout) => workout.colours.first + workout.colours.green), [1, 0, 1]);
});

test('the change is the best set now against the first time', () => {
  const { change } = standing(timeline(rows('100x5', '110x5 60x5'), 'row'));
  assert.equal(Math.round(change * 100), 10);
  assert.equal(standing(timeline(rows('100x5'), 'row')).change, null); // nothing to compare yet
});

test('exercises are listed most improved first', () => {
  const data = log(['2027-01-01', { row: '80x8', curl: '30x10' }], ['2027-01-03', { row: '80x8', curl: '35x10' }]);
  assert.deepEqual(exerciseStats(data).map(({ exercise }) => exercise.id), ['curl', 'row']);
});

test('a workout counts how many exercises got each colour, and how long it took', () => {
  const [first, second] = workouts(log(['2027-01-01', { row: '80x8' }], ['2027-01-03', { row: '80x9', curl: '30x10' }]));
  assert.deepEqual(first.colours, { green: 0, amber: 0, red: 0, first: 1 });
  assert.deepEqual(second.colours, { green: 1, amber: 0, red: 0, first: 1 });
  assert.equal(second.minutes, 50);
});

test('sets a week uses the last four weeks, or less if you have only just started', () => {
  const data = log(['2027-01-01', { row: '80x8 80x8 80x8 80x8' }], ['2027-01-15', { row: '80x8 80x8 80x8 80x8' }]);
  assert.equal(muscleStats(data, '2027-01-15T12:00:00Z')[0].setsAWeek, 4); // 8 sets, 2 weeks
  assert.equal(muscleStats(data, '2027-02-05T12:00:00Z')[0].setsAWeek, 1); // 4 sets, 4 weeks
});

test('a session shows how often, how long, and its average change', () => {
  const [pull] = sessionStats(log(['2027-01-01', { row: '100x5', curl: '30x10' }], ['2027-01-03', { row: '110x5', curl: '30x10' }]));
  assert.equal(pull.done.length, 2);
  assert.equal(pull.minutes, 50);
  assert.equal(Math.round(pull.change * 100), 5); // 10% and 0%
});

test('with nothing logged there is nothing to show, and nothing breaks', () => {
  assert.deepEqual([exerciseStats(log()), muscleStats(log(), '2027-01-01'), sessionStats(log()), workouts(log())], [[], [], [], []]);
});
