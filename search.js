// Finds exercises by name, by meaning and through typing mistakes. No AI: the
// "meaning" is the list below, so if a word you'd use isn't understood, add it.
import { common, detailsOf } from './exercises.js';

// Everything searched for one exercise is a line like
// "biceps | hammer curl | dumbbell | brachialis forearms": muscle, name, equipment, other words.
const has = (...words) => ({ test: new RegExp(words.map((word) => `(?=.*(${word}))`).join('')) });
// A muscle. Exercises mainly for it come first, then those where it only helps.
const muscle = (names, also) => ({ mainly: names, test: new RegExp(also ?? `^(${names.join('|')})|\\|[^|]*\\b(${names.join('|')})\\b[^|]*$`) });
const meanings = [
  // Muscles, in gym words
  [/\b(pecs?|chest)\b/, muscle(['chest'])],
  [/\b(upper (chest|pecs?))\b/, muscle(['chest'], 'upper chest|^chest.*incline')],
  [/\b(lower (chest|pecs?))\b/, muscle(['chest'], 'lower chest|^chest.*decline')],
  [/\b(inner chest)\b/, muscle(['chest'], 'inner chest|^chest.*(crossover|\\bfly)')],
  [/\b(rear|back|posterior) (delts?|shoulders?)\b/, muscle(['shoulders'], 'rear delt|reverse fly|rear lateral')],
  [/\b(side|middle|medial|lateral) (delts?|shoulders?)\b/, muscle(['shoulders'], 'side delts|lateral raise|side lateral')],
  [/\b(front|anterior) (delts?|shoulders?)\b/, muscle(['shoulders'], 'front delts|front .*raise')],
  [/\b(delts?|shoulders?)\b/, muscle(['shoulders'])],
  [/\b(back)\b/, muscle(['back'], '^back|\\b(lats|middle back)\\b')],
  [/\b(wider back|wide back|back width|width|v ?taper|lats?|wings)\b/, muscle(['back'], '\\blats\\b')],
  [/\b(back thickness|thickness|thicker back|mid(dle)? back|upper back|rhomboids?)\b/, muscle(['back'], 'middle back')],
  [/\b(lower back|spinal erectors?|erectors?)\b/, muscle(['lower back'])],
  [/\b(traps?|trapezius)\b/, muscle(['traps'])],
  [/\b(guns|arms?|arm day)\b/, muscle(['biceps', 'triceps'], '^(biceps|triceps)')],
  [/\b(bis?|biceps?)\b/, muscle(['biceps'])],
  [/\b(tris?|triceps?)\b/, muscle(['triceps'])],
  [/\b(forearms?)\b/, muscle(['forearms'])],
  [/\b(quads?|quadriceps|thighs?)\b/, muscle(['quads'], '^quads|\\bquad')],
  [/\b(hams?|hamstrings?|hammies)\b/, muscle(['hamstrings'])],
  [/\b(bum|butt|booty|ass|arse|glutes?)\b/, muscle(['glutes'])],
  [/\b(calf|calves)\b/, muscle(['calves'])],
  [/\b(inner thighs?|groin|adductors?)\b/, muscle(['adductors'], '^adductors|adductors|inner thigh')],
  [/\b(outer thighs?|side glutes?|glute med(ius)?|abductors?|hip abduct\w*)\b/, muscle(['glutes'], 'abductors|glute med|side glutes')],
  [/\b(legs?|leg day|lower body)\b/, muscle(['quads', 'hamstrings', 'glutes', 'calves'], '^(quads|hamstrings|glutes|calves|adductors)')],
  [/\b(upper body)\b/, muscle(['chest', 'back', 'shoulders', 'biceps', 'triceps'], '^(chest|back|shoulders|biceps|triceps)')],
  [/\b(core|abs?|stomach|tummy|belly|six ?pack|midsection)\b/, muscle(['abs'], '^abs|\\b(core|abdominals)\\b')],
  [/\b(obliques?|love handles|twist(ing)?|rotation(al)?)\b/, has('oblique|side bend|twist|woodchop|wood chop|rotation')],
  [/\b(shins?|tib(ialis)?)\b/, has('tibialis')],
  [/\b(grip strength|grip|hands?)\b/, muscle(['forearms'], 'grip[^|]*$|farmer|pinch|squeeze|^forearms')],
  [/\b(rotator cuffs?)\b/, has('external rotation|internal rotation|lying supination|lying pronation|cuban|face pull')],
  [/\b(posterior chain)\b/, muscle(['hamstrings', 'glutes', 'lower back'], '^hamstrings.*(glutes|lower back)|^(glutes|lower back).*hamstrings')],
  [/\b(full body|whole body|conditioning|crossfit)\b/, has('full body|conditioning|crossfit|thruster|clean and')],
  // Ways of training
  [/\b(no (equipment|gym|weights?|kit)|at home|home|body ?weight|cali(sthenics)?)\b/, has('\\| bodyweight')],
  [/\b(travel(ling)?|hotel)\b/, has('\\| (bodyweight|band)')],
  [/\b(explosive|power|jump(s|ing)?|plyo\w*)\b/, has('explosive|olympic|jump|power ')],
  [/\b(olympic( lifts?| lifting)?|weightlifting)\b/, has('olympic')],
  [/\b(powerlift\w*|big (three|3))\b/, has('powerlifting')],
  [/\bstrong ?man\b/, has('strongman')],
  [/\b(hing(e|es|ing))\b/, has('deadlift|good morning|hip thrust|swing|pull-through|pull through|hinge')],
  [/\b(vertical pull)\b/, has('pull-up|chin-up|pulldown|chins')],
  [/\b(horizontal pull|rowing)\b/, has('\\brows?\\b')],
  [/\b(vertical press|vertical push)\b/, has('overhead|shoulder press|military')],
  [/\b(horizontal press|horizontal push)\b/, has('bench press|chest press|push-up')],
  [/\b(carry|carries|loaded carr\w+)\b/, has('carry|walk\\b.*strongman|farmer|yoke')],
  [/\b(one|single|1)[ -]?(leg|legged)\b|\bunilateral legs?\b/, has('one[ -]leg|single[ -]leg|split squat|lunge|pistol|step-up')],
  [/\b(one|single|1)[ -]?(arm|armed)\b/, has('one[ -]arm|single[ -]arm')],
  [/\b(isometrics?|static|holds?)\b/, has('static hold|isometric|plank')],
  [/\b(stretch(ed)?|lengthened)\b/, has('stretch|incline curl|romanian')],
  [/\b(posture)\b/, has('posture|rear delt|middle back')],
  // Equipment, and short names
  [/\b(dbs?|dumbbells?|dumbells?)\b/, has('dumbbell')],
  [/\b(bbs?|barbells?)\b/, has('barbell')],
  [/\b(kbs?|kettlebells?)\b/, has('kettlebell')],
  [/\b(cables?|pulley)\b/, has('cable|pulley')],
  [/\b(machines?)\b/, has('machine|leverage')],
  [/\b(bands?|resistance bands?)\b/, has('\\| band')],
  [/\b(trx|rings?|straps?)\b/, has('trx|\\bring\\b|suspended|straps')],
  [/\brdls?\b/, has('romanian deadlift')],
  [/\bsldl\b/, has('stiff-legged')],
  [/\bbss\b/, has('bulgarian')],
  [/\bohp\b/, has('overhead press|shoulder press|military')],
  [/\b(ghrs?|ghd)\b/, has('glute-ham|glute ham')],
  [/\bcgbp\b/, has('close-grip bench')],
  [/\b(press|push)[ -]?ups?\b/, has('push-?ups?')],
  [/\b(pull)[ -]?ups?\b/, has('pull-?ups?')],
  [/\b(chin)[ -]?ups?\b/, has('chin-?ups?')],
  [/\b(sit)[ -]?ups?\b/, has('sit-?ups?')],
  [/\b(step)[ -]?ups?\b/, has('step-?ups?')],
  [/\b(fl(y|ye|yes|ies))\b/, has('\\bfl(y|ye|yes)\\b|pec deck')],
];

const everyday = new Set(common.map(({ id }) => id));
const clean = (text) => text.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9 |-]+/g, ' ').replace(/\s+/g, ' ').trim();
const split = (text) => text.split(/[^a-z0-9]+/).filter(Boolean);
const plain = (word) => (word.length > 3 ? word.replace(/s$/, '') : word); // curls and curl are the same

// Turns what was typed into the things to look for: meanings first, then plain words.
function read(text) {
  let rest = clean(text);
  const wanted = [];
  const longest = meanings.map(([words, means]) => ({ found: rest.match(words)?.[0], means })).filter(({ found }) => found).sort((a, b) => b.found.length - a.found.length);
  for (const { found, means } of longest) {
    if (!rest.includes(found)) continue; // already used by a longer one: "rear delts" isn't also "delts"
    rest = rest.replace(found, ' | ');
    wanted.push({ words: split(found).map(plain), means });
  }
  const filler = /^(for|the|a|an|my|with|and|of|to|on|in|at|day|exercises?|workouts?|training|movements?|something|good|best|build|bigger|variations?)$/;
  for (const word of split(rest)) if (!filler.test(word)) wanted.push({ words: [plain(word)], means: null });
  return wanted;
}

// How well an exercise matches one thing looked for: 0 is not at all.
function match({ words, means }, entry) {
  const inName = words.every((word) => entry.names.includes(word));
  if (means) {
    if (!means.test.test(entry.all)) return 0;
    return (means.mainly && !means.mainly.includes(entry.muscle) ? 4 : 9) + (inName && !(means.mainly?.length > 1) ? 1 : 0);
  }
  const [word] = words;
  if (inName) return 10;
  if (entry.names.some((name) => name.startsWith(word))) return 8; // still typing
  if (word.length > 4 && entry.names.join('').includes(word)) return 8; // skullcrusher, skull crusher
  if (word.length > 2 && entry.all.includes(word)) return 4;
  if (word.length > 3 && entry.names.some((name) => isNear(word, name))) return 3; // a typing mistake
  return 0;
}

// Within one wrong, missing, extra or swapped letter, or two in a long word.
function isNear(typed, name) {
  const allowed = typed.length > 7 ? 2 : 1;
  const near = (word) => distance(typed, word) <= allowed;
  return near(name) || (name.length > typed.length && near(name.slice(0, typed.length)));
}
function distance(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const rows = [Array.from({ length: b.length + 1 }, (_, i) => i)];
  for (let i = 1; i <= a.length; i += 1) {
    rows[i] = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const same = a[i - 1] === b[j - 1];
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (same ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

const entries = new Map();
function entryFor({ id, name, muscle: main }) {
  const key = `${id}|${name}|${main}`;
  if (!entries.has(key)) {
    const { equipment, words } = detailsOf(id);
    entries.set(key, { muscle: main.toLowerCase(), names: split(clean(name)).map(plain), all: [main, name, equipment, words].map(clean).join(' | ') });
  }
  return entries.get(key);
}

// Best match first. If nothing has everything asked for, `all` is false and the
// closest are given instead, with the right muscle ahead of the right equipment.
export function search(exercises, text) {
  const wanted = read(text);
  if (!wanted.length) return { found: exercises, all: true };
  const scored = exercises.map((exercise) => {
    const scores = wanted.map((want) => match(want, entryFor(exercise)));
    const extraWords = entryFor(exercise).names.length;
    return {
      exercise,
      hits: scores.filter(Boolean).length,
      muscle: wanted.some(({ means }, i) => means?.mainly && scores[i]),
      score: scores.reduce((sum, score) => sum + score, 0) + (everyday.has(exercise.id) ? 2.5 : 0) - extraWords * 0.3,
    };
  });
  const most = Math.max(...scored.map(({ hits }) => hits));
  if (!most) return { found: [], all: false };
  const all = most === wanted.length;
  const found = scored.filter(({ hits, muscle }) => hits === most && (all || muscle || !scored.some((other) => other.hits === most && other.muscle))).sort((a, b) => b.score - a.score).map(({ exercise }) => exercise);
  return { found: wanted.some(({ means }) => means?.mainly?.length > 1) ? takeTurns(found) : found, all };
}

// "Arm day" shows a biceps exercise, then a triceps one, and so on.
function takeTurns(found) {
  const groups = [...new Set(found.map((exercise) => exercise.muscle))].map((name) => found.filter((exercise) => exercise.muscle === name));
  return Array.from({ length: Math.max(...groups.map((group) => group.length)) }, (_, i) => groups.map((group) => group[i])).flat().filter(Boolean);
}
