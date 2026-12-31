// The exercises you can pick from. Anything missing can be typed in on the phone.
// Each line: id, name, the next weight up in kilos, and whether your bodyweight counts.
const byMuscle = {
  Back: [
    ['pull-up', 'Pull-ups', 2.5, true], ['chin-up', 'Chin-ups', 2.5, true],
    ['barbell-row', 'Barbell row, raised', 2.5], ['barbell-row-floor', 'Barbell row', 2.5],
    ['dumbbell-row', 'Dumbbell row', 2], ['chest-supported-row', 'Chest-supported row', 2.5],
    ['cable-row', 'Seated cable row', 2.5], ['t-bar-row', 'T-bar row', 2.5],
    ['lat-pulldown', 'Lat pulldown', 2.5], ['pullover', 'Cable pullover', 2.5], ['deadlift', 'Deadlift', 2.5],
  ],
  Chest: [
    ['bench-press', 'Bench press', 2.5], ['incline-bench-press', 'Incline bench press', 2.5],
    ['dumbbell-press', 'Dumbbell press', 2], ['incline-dumbbell-press', 'Incline dumbbell press', 2],
    ['chest-press', 'Chest press machine', 2.5], ['cable-fly', 'Cable fly', 2.5], ['pec-deck', 'Pec deck', 2.5],
    ['dip', 'Dips', 2.5, true],
  ],
  Shoulders: [
    ['shoulder-press', 'Shoulder press', 2.5], ['dumbbell-shoulder-press', 'Dumbbell shoulder press', 2],
    ['lateral-raise', 'Lateral raise', 1], ['cable-lateral-raise', 'Cable lateral raise', 1],
    ['rear-delt-fly', 'Rear delt fly', 1], ['face-pull', 'Face pull', 2.5], ['shrug', 'Shrugs', 2.5],
  ],
  Biceps: [
    ['barbell-curl', 'Barbell curl', 2.5], ['dumbbell-curl', 'Dumbbell curl', 2], ['hammer-curl', 'Hammer curl', 2],
    ['incline-curl', 'Incline curl', 2], ['preacher-curl', 'Preacher curl', 2.5], ['cable-curl', 'Cable curl', 2.5],
  ],
  Triceps: [
    ['triceps-pushdown', 'Triceps pushdown', 2.5], ['overhead-extension', 'Overhead triceps extension', 2.5],
    ['skull-crusher', 'Skull crushers', 2.5], ['close-grip-bench', 'Close-grip bench press', 2.5],
  ],
  Quads: [
    ['squat', 'Squat', 2.5], ['front-squat', 'Front squat', 2.5], ['hack-squat', 'Hack squat', 5], ['leg-press', 'Leg press', 5],
    ['leg-extension', 'Leg extension', 2.5], ['split-squat', 'Bulgarian split squat', 2], ['lunge', 'Lunges', 2],
  ],
  Hamstrings: [['romanian-deadlift', 'Romanian deadlift', 2.5], ['lying-leg-curl', 'Lying leg curl', 2.5], ['seated-leg-curl', 'Seated leg curl', 2.5]],
  Glutes: [['hip-thrust', 'Hip thrust', 5], ['glute-kickback', 'Cable glute kickback', 2.5]],
  Calves: [['standing-calf-raise', 'Standing calf raise', 2.5], ['seated-calf-raise', 'Seated calf raise', 2.5]],
  Abs: [['cable-crunch', 'Cable crunch', 2.5], ['leg-raise', 'Hanging leg raise', 1, true]],
};

export const muscles = Object.keys(byMuscle);
export const exercises = muscles.flatMap((muscle) =>
  byMuscle[muscle].map(([id, name, step, bodyweight]) => ({ id, name, muscle, step, ...(bodyweight && { bodyweight }) })));
