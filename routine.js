// The routine the app opens with the first time. Editing it on the phone comes in stage 4.
// step: the next weight up, in kilos. bodyweight: true means weight is what's on the belt.
export const routine = [
  { id: 'pull', name: 'Pull day', exercises: [
    { id: 'pull-up', name: 'Pull-ups', muscle: 'Back', step: 2.5, bodyweight: true },
    { id: 'barbell-row', name: 'Barbell row, raised', muscle: 'Back', step: 2.5 },
    { id: 'barbell-curl', name: 'Barbell curl', muscle: 'Biceps', step: 2.5 },
    { id: 'hammer-curl', name: 'Hammer curl', muscle: 'Biceps', step: 2 },
  ] },
  // Stand-ins, until the real push and leg days replace them.
  { id: 'push', name: 'Push day', exercises: [
    { id: 'bench-press', name: 'Bench press', muscle: 'Chest', step: 2.5 },
    { id: 'shoulder-press', name: 'Shoulder press', muscle: 'Shoulders', step: 2.5 },
  ] },
  { id: 'legs', name: 'Leg day', exercises: [
    { id: 'squat', name: 'Squat', muscle: 'Legs', step: 2.5 },
    { id: 'romanian-deadlift', name: 'Romanian deadlift', muscle: 'Legs', step: 2.5 },
  ] },
];
