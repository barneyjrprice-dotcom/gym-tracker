// The Backup screen: saving a copy to your files, and loading one back.
import { load, notBackedUp, pack, unpack } from './backup.js';
import { back, button, el } from './ui.js';

const day = (when) => new Date(when).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const count = (number) => `${number} workout${number === 1 ? '' : 's'}`;

function summary(data) {
  const missing = notBackedUp(data);
  if (missing) return `${count(missing)} not backed up`;
  return data.backup ? `Last saved: ${day(data.backup)}` : 'Keep a copy of your workouts';
}

// The way in, from Home.
export const backupButton = (app) => button([
  el('span', { className: 'name' }, 'Backup ›'),
  el('span', { className: 'quiet' }, summary(app.data())),
], 'open', () => app.go({ name: 'backup' }));

// A phone opens its share sheet, which has Save to Files. A computer downloads it.
async function saveFile(text, name) {
  const file = new File([text], name, { type: 'text/plain' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] });
  const link = el('a', { href: URL.createObjectURL(file), download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

let found = null; // the backup that was picked, waiting for a yes
let replaced = null; // what was here before loading, so it can be put back
let note = null; // how the last thing went

export function backupScreen(app) {
  const data = app.data();
  const again = () => app.go({ name: 'backup' });
  const undo = replaced && replaced.log === data.log && replaced.routine === data.routine;
  const message = note;
  note = null;

  const picker = el('input', { type: 'file', id: 'file', hidden: true });
  picker.onchange = async () => {
    if (!picker.files[0]) return;
    found = unpack(await picker.files[0].text().catch(() => ''));
    if (!found) note = 'That isn’t a Gym tracker backup, or it’s damaged. Nothing was changed.';
    again();
  };
  const save = async () => {
    const now = new Date().toISOString();
    const text = pack(app.data(), now);
    try {
      if (!unpack(text)) throw new Error('This backup could not be loaded again'); // never hand over a file that won't load
      await saveFile(text, `Gym tracker ${now.slice(0, 10)}.txt`);
    } catch (error) {
      note = error.name === 'AbortError' ? 'Not saved.' : 'That didn’t work. Nothing was saved.';
      return again();
    }
    app.save({ ...app.data(), backup: now });
    note = 'Done. Keep the file somewhere safe, like iCloud Drive.';
    again();
  };

  return [
    back('Home', () => { found = null; app.go({ name: 'home' }); }),
    el('h1', {}, 'Backup'),
    message ? el('p', { className: 'notice', role: 'status' }, message) : null,
    undo ? el('div', { className: 'notice' }, el('span', {}, 'Backup loaded'), button('Undo', 'name', () => {
      app.save({ ...replaced.before, current: app.data().current });
      again();
    })) : null,
    ...(found ? [
      el('h2', {}, `Backup from ${day(found.saved)}`),
      el('p', {}, `It has ${count(found.data.log.length)} and these sessions: ${found.data.routine.map(({ name }) => name).join(', ')}.`),
      el('p', {}, `Loading it replaces everything here now: ${count(data.log.length)}${notBackedUp(data) ? `, ${notBackedUp(data)} of them not backed up` : ''}.`),
      button('Load this backup', 'main', () => {
        const before = app.data();
        app.save(load(before, found));
        replaced = { before, log: app.data().log, routine: app.data().routine };
        found = null;
        again();
      }),
      button('Leave things as they are', 'plain', () => { found = null; again(); }),
    ] : [
      el('p', { className: 'quiet' }, 'Your workouts are only kept on this device. Save a copy now and then, so you can get them back if it’s lost or wiped.'),
      button('Save a backup', 'main', save),
      data.backup || data.log.length ? el('p', { className: 'quiet middle' }, summary(data)) : null,
      button('Load a backup', 'plain outline', () => picker.click()),
      picker,
    ]),
  ].filter(Boolean);
}
