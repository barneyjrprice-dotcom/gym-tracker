import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, notBackedUp, pack, unpack } from '../backup.js';
import { demo } from '../demo.js';
import { reopen, start } from '../workout.js';

const now = '2027-01-04T12:00:00.000Z';
const full = () => ({ ...demo(new Date(now)), mine: [{ id: 'own', name: 'Wobbly curl', muscle: 'Biceps', step: 2 }] });
const empty = { routine: full().routine, next: 0, log: [], current: null, bodyweight: null };

test('a backup brings everything back exactly', () => {
  const data = full();
  const back = load(empty, unpack(pack(data, now)));
  assert.deepEqual(back, { ...data, backup: now });
  assert.ok(back.log.length > 20);
});

test('it works before any workout is done', () => {
  assert.deepEqual(load(full(), unpack(pack(empty, now))), { ...empty, backup: now });
});

test('the workout you are in the middle of carries on', () => {
  const going = start(empty, now);
  assert.equal(JSON.parse(pack(going, now)).data.current, null);
  assert.deepEqual(load(going, unpack(pack(full(), now))).current, going.current);
});

test('anything that is not a good backup is turned away', () => {
  const good = JSON.parse(pack(full(), now));
  const broken = (change) => { const copy = structuredClone(good); change(copy); return JSON.stringify(copy); };
  assert.ok(unpack(broken(() => {}))); // the unchanged one is fine
  const bad = {
    'not a backup': 'hello', 'an empty file': '', 'just null': 'null', 'another list': '[]',
    'cut short': pack(full(), now).slice(0, -50),
    'another app': broken((file) => { file.app = 'notes'; }),
    'no data': broken((file) => { delete file.data; }),
    'no sessions': broken((file) => { file.data.routine = []; }),
    'no workouts list': broken((file) => { delete file.data.log; }),
    'no next session': broken((file) => { delete file.data.next; }),
    'a weight in words': broken((file) => { file.data.log[3].exercises[0].sets[0].weight = 'heavy'; }),
    'a workout with no date': broken((file) => { delete file.data.log[3].finished; }),
    'an exercise with no name': broken((file) => { file.data.routine[0].exercises[0].name = ''; }),
    'an empty workout entry': broken((file) => { file.data.log[2] = null; }),
  };
  for (const [what, text] of Object.entries(bad)) assert.equal(unpack(text), null, what);
});

test('it counts the workouts done since the last backup', () => {
  const data = full();
  assert.equal(notBackedUp(data), data.log.length);
  assert.equal(notBackedUp({ ...data, backup: data.log.at(-3).finished }), 2);
  assert.equal(notBackedUp({ ...data, backup: now }), 0);
});

test('backing up halfway through an edit keeps the workout as it was saved', () => {
  const data = full();
  const editing = reopen(data, data.log[5].finished, now);
  assert.deepEqual(unpack(pack(editing, now)).data.log, data.log);
  assert.equal(load(editing, unpack(pack(data, now))).current, null); // the edit belonged to the workouts being replaced
});
