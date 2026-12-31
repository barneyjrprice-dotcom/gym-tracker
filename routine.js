// The routine the app opens with the first time. After that it's changed on the phone.
import { exercises } from './exercises.js';

const pick = (...ids) => ids.map((id) => exercises.find((exercise) => exercise.id === id));

export const routine = [
  { id: 'pull', name: 'Pull day', exercises: pick('pull-up', 'barbell-row', 'barbell-curl', 'hammer-curl') },
  { id: 'push', name: 'Push day', exercises: pick('bench-press', 'shoulder-press') },
  { id: 'legs', name: 'Leg day', exercises: pick('squat', 'romanian-deadlift') },
];
