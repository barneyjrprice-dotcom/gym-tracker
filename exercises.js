// Every exercise you can pick from: the everyday ones here, then the long list in library.js.
import { library } from './library.js';

export const muscles = ['Back', 'Chest', 'Shoulders', 'Biceps', 'Triceps', 'Quads', 'Hamstrings', 'Glutes', 'Adductors', 'Calves', 'Abs', 'Lower back', 'Traps', 'Forearms', 'Neck'];

// Each line: muscle | id | name | equipment | words that help search find it
const everyday = `
Back|pull-up|Pull-ups|bodyweight|lats biceps weighted belt
Back|chin-up|Chin-ups|bodyweight|lats biceps underhand weighted belt
Back|barbell-row|Barbell row, raised|barbell|middle back lats bent over pendlay plates
Back|barbell-row-floor|Barbell row|barbell|middle back lats bent over
Back|dumbbell-row|Dumbbell row|dumbbell|lats middle back one arm single arm
Back|chest-supported-row|Chest-supported row|dumbbell|middle back lats incline
Back|cable-row|Seated cable row|cable|middle back lats
Back|t-bar-row|T-bar row|barbell|middle back lats landmine
Back|lat-pulldown|Lat pulldown|cable|lats biceps
Back|pullover|Cable pullover|cable|lats straight-arm pulldown
Back|deadlift|Deadlift|barbell|lower back glutes hamstrings conventional powerlifting
Chest|bench-press|Bench press|barbell|triceps flat powerlifting
Chest|incline-bench-press|Incline bench press|barbell|upper chest
Chest|dumbbell-press|Dumbbell press|dumbbell|bench flat triceps
Chest|incline-dumbbell-press|Incline dumbbell press|dumbbell|upper chest bench
Chest|chest-press|Chest press machine|machine|bench triceps
Chest|cable-fly|Cable fly|cable|crossover inner chest
Chest|pec-deck|Pec deck|machine|butterfly machine fly inner chest
Chest|dip|Dips|bodyweight|lower chest triceps parallel bar weighted belt
Shoulders|shoulder-press|Shoulder press|barbell|overhead military front delts seated
Shoulders|dumbbell-shoulder-press|Dumbbell shoulder press|dumbbell|overhead front delts seated
Shoulders|lateral-raise|Lateral raise|dumbbell|side delts
Shoulders|cable-lateral-raise|Cable lateral raise|cable|side delts
Shoulders|rear-delt-fly|Rear delt fly|dumbbell|rear delts reverse
Shoulders|face-pull|Face pull|cable|rear delts rope posture
Biceps|barbell-curl|Barbell curl|barbell|arms
Biceps|dumbbell-curl|Dumbbell curl|dumbbell|arms
Biceps|hammer-curl|Hammer curl|dumbbell|brachialis forearms arms
Biceps|incline-curl|Incline curl|dumbbell|long head stretch
Biceps|preacher-curl|Preacher curl|ez bar|short head
Biceps|cable-curl|Cable curl|cable|arms
Triceps|triceps-pushdown|Triceps pushdown|cable|pressdown arms
Triceps|overhead-extension|Overhead triceps extension|cable|long head rope
Triceps|skull-crusher|Skull crushers|ez bar|lying triceps extension long head
Triceps|close-grip-bench|Close-grip bench press|barbell|chest
Quads|squat|Squat|barbell|back squat glutes powerlifting
Quads|front-squat|Front squat|barbell|glutes
Quads|hack-squat|Hack squat|machine|glutes
Quads|leg-press|Leg press|machine|glutes
Quads|leg-extension|Leg extension|machine|knee
Quads|split-squat|Bulgarian split squat|dumbbell|glutes one leg single leg bss
Quads|lunge|Lunges|dumbbell|glutes one leg
Hamstrings|romanian-deadlift|Romanian deadlift|barbell|rdl glutes hinge
Hamstrings|lying-leg-curl|Lying leg curl|machine|hamstring curl
Hamstrings|seated-leg-curl|Seated leg curl|machine|hamstring curl
Glutes|hip-thrust|Hip thrust|barbell|glute bridge
Glutes|glute-kickback|Cable glute kickback|cable|one leg
Calves|standing-calf-raise|Standing calf raise|machine|gastrocnemius
Calves|seated-calf-raise|Seated calf raise|machine|soleus
Abs|cable-crunch|Cable crunch|cable|rope kneeling
Abs|leg-raise|Hanging leg raise|bodyweight|lower abs
Traps|shrug|Shrugs|barbell|upper traps
`.trim().split('\n').map((line) => line.split('|'));

// The next weight up in kilos. It can be changed for any exercise on its page.
const steps = { dumbbell: 2, kettlebell: 4 };
const small = ['lateral-raise', 'cable-lateral-raise', 'rear-delt-fly'];
const large = ['hack-squat', 'leg-press', 'hip-thrust'];
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const details = new Map();
const make = (muscle, id, name, equipment, words) => {
  details.set(id, { equipment, words });
  const step = small.includes(id) ? 1 : large.includes(id) ? 5 : steps[equipment] ?? 2.5;
  return { id, name, muscle, step, ...(equipment === 'bodyweight' && { bodyweight: true }) };
};
export const common = everyday.map((line) => make(...line));
export const exercises = [...common, ...library.map(([muscle, name, equipment, words]) => make(muscle, slug(name), name, equipment, words))];

// The equipment and extra words for an exercise, or empty ones if you made it.
export const detailsOf = (id) => details.get(id) ?? { equipment: '', words: '' };
