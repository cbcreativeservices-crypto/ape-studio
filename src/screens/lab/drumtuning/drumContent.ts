/**
 * Drum Tuning Lab — CONTENT (owner spec 2026-10-01). Pure data, no React:
 * the seven chapters with their objectives, the decision scenarios with
 * their keys, the preparation checklist, the tuning goals, the key terms.
 * Pinned by test/drumTuningLab.test.ts.
 *
 * WORDING RULES (owner, hard):
 *  • Tuning is CONTROLLED LISTENING. No batter/resonant relationship is
 *    "correct"; three contrasting methods are shown with what each TENDS to
 *    do, and a drum's response also depends on size, construction, heads
 *    and playing style.
 *  • Tuning to a note is OPTIONAL — a useful resonant sound is the goal.
 *  • No invented manufacturer quotes: "some manufacturers recommend…", or
 *    nothing.
 *  • A tuning device helps consistency; the final judgement is listening.
 */
import type { GoalId } from './drumEngine';

export type DrumChapterId = 'sound' | 'prepare' | 'method' | 'whole' | 'types' | 'kit' | 'trouble';

export type DrumChapter = {
  id: DrumChapterId;
  num: number;
  title: string;
  short: string;
  objective: string;
  /** The objective in ONE line, for the amber label at the top of a rack
   *  page (the full objective lives on CONTENTS and the REVIEW page). */
  goal: string;
  takeaway: string;
  /** The named interactive of the chapter (the spec's title). */
  interactive: string;
  /** What banks the chapter's credit. */
  credit: string;
};

export const DRUM_CHAPTERS: readonly DrumChapter[] = [
  {
    id: 'sound', num: 1, title: 'How a drum makes sound', short: 'SOUND', interactive: 'Turn one rod',
    goal: 'Learn the parts and hear what tension does',
    objective: 'Learn the parts of a drum that shape its tuning, hear what tension does to pitch, and meet the four things a tuner listens for: pitch, overtones, sustain and pitch bend.',
    takeaway: 'A drum is a system: two heads, a shell with its bearing edges, hoops, rods and lugs, and the air inside. Tension sets pitch; the balance of tension around the head sets how clean the note is; both heads and the air between them set sustain and bend.',
    credit: 'Reach the right answer on each of the four PRACTICE decisions.',
  },
  {
    id: 'prepare', num: 2, title: 'Prepare before tuning', short: 'PREP', interactive: 'Preparation checklist',
    goal: 'Get the drum ready and seat a new head',
    objective: 'Get ready the way a drum tech does: know the drum and the sound you want, check the hardware, seat a new head in a cross pattern, and start from an even, known point.',
    takeaway: 'Most "tuning problems" are preparation problems. Know the drum and the sound you want, check that nothing is loose, worn or dirty, seat the head evenly, and bring it up in small opposite steps from a known state.',
    credit: 'On any drum, find every fault and flag nothing extra, then press ✓ REVEAL KEY. ↺ NEW DRUM deals another.',
  },
  {
    id: 'method', num: 3, title: 'The basic tuning method', short: 'METHOD', interactive: 'Tune the head',
    goal: 'Tune a head until it’s even',
    objective: 'Tune a head step by step: seat it, finger-tighten, turn in a cross pattern, tap near each lug, make small turns until it’s even, play it from the throne (the drummer’s seat), then do the other head.',
    takeaway: 'Tap near each rod at the same distance from the rim and match the pitches with small, opposing moves. Get the head even first, then go for the pitch you want. After that, tune the other head and listen to both together.',
    credit: 'Bring the practice head to EVEN (every lug within 10 cents) on the TUNE THE HEAD step.',
  },
  {
    id: 'whole', num: 4, title: 'Tuning the whole drum', short: 'WHOLE', interactive: 'Compare head relationships',
    goal: 'Hear the two heads as one instrument',
    objective: 'Hear the two heads as one instrument, with the bottom head higher, both equal, or the top head higher. Learn what each setting tends to do to sustain and pitch bend, and why no single setting is the rule.',
    takeaway: 'The resonant head shapes the sound too. The pitch gap between the two heads affects how long the note lasts and where its pitch settles. No relationship is a mistake; which one you want depends on the drum, the heads, the music and the player.',
    credit: 'Hear all three relationships and say which rang longest, then reach the right answer on the PRACTICE decisions.',
  },
  {
    id: 'types', num: 5, title: 'Tuning each drum type', short: 'TYPES', interactive: 'Tune a drum for a sound',
    goal: 'Tune the snare, toms and bass drum',
    objective: 'Tune a snare, the toms and the bass drum: what each one does in the kit, what its heads and hardware add, and how to tune and damp it toward the sound you’re after.',
    takeaway: 'On a snare you tune two heads and set the wires and the strainer. Toms are tuned as a set, with clear steps in pitch. On a bass drum, the beater, the low note and the front head all matter. You listen the same way each time, but the goals are different.',
    credit: 'Meet two of the four goals on TUNE A DRUM FOR A SOUND, then reach the right answer on the PRACTICE decisions.',
  },
  {
    id: 'kit', num: 6, title: 'Tuning a kit', short: 'KIT', interactive: 'Build the tom range',
    goal: 'Tune the whole kit so it works together',
    objective: 'Tune the whole kit: a sensible range for each drum, toms spaced so they don’t crowd each other, listening with the band in mind, rechecking after a move or new heads, and notes you can repeat next time.',
    takeaway: 'A kit is tuned as a set: each drum where it responds well, clear steps between the toms, checked in the music and written down.',
    credit: 'Bring the rack and floor tom to a DISTINCT interval on BUILD THE TOM RANGE.',
  },
  {
    id: 'trouble', num: 7, title: 'Advanced tuning and troubleshooting', short: 'FIX', interactive: 'Diagnose the symptom',
    goal: 'Fix tuning problems by ear',
    objective: 'Fix problems by what you hear — most symptoms have more than one cause — and learn when to use your ear, a reference pitch, or a tuning device.',
    takeaway: 'Every symptom has several possible causes. Investigate before turning anything. Devices help you repeat a setting; your ears decide whether it is right.',
    credit: 'Clear all five symptoms on DIAGNOSE THE SYMPTOM, then reach the right answer on the PRACTICE decisions.',
  },
];

export const drumChapterById = (id: string): DrumChapter => DRUM_CHAPTERS.find((c) => c.id === id) ?? DRUM_CHAPTERS[0];

/* ── scenarios ───────────────────────────────────────────────────────────── */

export type DrumScenario = {
  id: string;
  chapterId: DrumChapterId;
  prompt: string;
  options: readonly string[];
  /** BY VALUE, never by index. */
  correct: string;
  explain: string;
};

export const SOUND_SCENARIOS: readonly DrumScenario[] = [
  { id: 's1', chapterId: 'sound', prompt: 'You tighten one tension rod a quarter turn. What changes?', options: ['Only the pitch near that rod — the rest of the head is untouched', 'The pitch near that rod rises AND the head\'s balance shifts, so the note gets a warble', 'Nothing until every rod has been turned the same amount'], correct: 'The pitch near that rod rises AND the head\'s balance shifts, so the note gets a warble', explain: 'One rod changes the local tension and the evenness of the whole head. An uneven head makes two slightly different notes at once, and you hear them beat as a warble.' },
  { id: 's2', chapterId: 'sound', prompt: 'You tap a tom and a tuner app keeps jumping between two notes that are far apart. What is going on?', options: ['The drum is out of tune — fix it until the app settles', 'A drumhead\'s overtones are not in simple ratios, so a tuner jumps between them; trust your ears', 'The app is broken'], correct: 'A drumhead\'s overtones are not in simple ratios, so a tuner jumps between them; trust your ears', explain: 'A head\'s overtones sit at odd ratios (about 1 : 1.6 : 2.1 : 2.3), not the whole-number ratios of a string, so a tuner has no single note to lock onto. That is why tuning to an exact note is OPTIONAL: the goal is a useful resonant sound, not a textbook pitch.' },
  { id: 's3', chapterId: 'sound', prompt: 'Which of these is NOT part of the system that shapes a drum\'s tuning?', options: ['The air inside the shell', 'The bearing edge', 'The color of the shell finish'], correct: 'The color of the shell finish', explain: 'Heads, shell, bearing edges, hoops, rods, lugs and the enclosed air all take part. The finish does not.' },
  { id: 's4', chapterId: 'sound', prompt: 'The note starts a little sharp and settles lower as it fades. What is that?', options: ['Pitch bend — a hard hit stretches the head tighter, then it relaxes', 'A loose lug', 'The resonant head slipping'], correct: 'Pitch bend — a hard hit stretches the head tighter, then it relaxes', explain: 'A hard hit stretches the head and makes it tighter for a moment. As the movement dies down, the pitch glides down with it. Lower tension and a harder strike make the bend deeper.' },
];

export const WHOLE_SCENARIOS: readonly DrumScenario[] = [
  { id: 'w1', chapterId: 'whole', prompt: 'Which batter/resonant relationship is the correct one?', options: ['Resonant higher than the batter', 'Both heads equal', 'None of them is "correct" — each is a different sound'], correct: 'None of them is "correct" — each is a different sound', explain: 'Players and drum makers describe different ways to set sustain and bend. Each one is an approach to try, not a rule. Choose by listening to the drum you have.' },
  { id: 'w2', chapterId: 'whole', prompt: 'Two heads tuned near the same pitch tend to…', options: ['Cancel each other and shorten the note', 'Exchange energy through the air and sustain each other', 'Make the drum impossible to tune'], correct: 'Exchange energy through the air and sustain each other', explain: 'Two heads near the same pitch trade the sound back and forth through the air; the resonant head keeps the note alive after the batter has settled. Whether you want that long note is a musical decision.' },
  { id: 'w3', chapterId: 'whole', prompt: 'The same tuning sounds one way on a 12" rack tom and another way on a 16" floor tom. Why?', options: ['The method was wrong', 'Size, construction, head choice and playing style all change a drum\'s response', 'Floor toms cannot be tuned'], correct: 'Size, construction, head choice and playing style all change a drum\'s response', explain: 'A head relationship that rings on one drum can choke another. Listen to each drum instead of copying the same setting across the kit.' },
];

export const TYPES_SCENARIOS: readonly DrumScenario[] = [
  { id: 'y1', chapterId: 'types', prompt: 'Soft strokes on the snare produce no wire sound. Where do you look first?', options: ['The batter head tension', 'The snare-side head tension and the strainer setting', 'The shell'], correct: 'The snare-side head tension and the strainer setting', explain: 'The wires lie against the snare-side head. If that head is too loose or too tight, or the strainer is over-tightened, the wires stop responding to soft strokes. Check those before the batter head.' },
  { id: 'y2', chapterId: 'types', prompt: 'Compared to an open bass drum, one that is heavily damped with a pillow against the batter…', options: ['Sounds the same but quieter', 'Has a shorter note with weaker overtones — a different sound, not a worse one', 'Loses its pitch entirely'], correct: 'Has a shorter note with weaker overtones — a different sound, not a worse one', explain: 'Damping shortens the note and quiets the overtones first. Open and damped bass drums suit different music.' },
  { id: 'y3', chapterId: 'types', prompt: 'A tom tuned far above the range where it responds well…', options: ['Gets brighter and better', 'Chokes: it sounds thin, short and pingy', 'Gains sustain'], correct: 'Chokes: it sounds thin, short and pingy', explain: 'Every drum has a range where the heads and shell work together. Tune it too far above or below that range and it loses tone.' },
];

export const TROUBLE_SCENARIOS: readonly DrumScenario[] = [
  { id: 'r1', chapterId: 'trouble', prompt: 'A tuning device shows the same number at every lug, but the drum still sounds wrong. What now?', options: ['Trust the device — the drum is fine', 'Listen: the device measures only one thing, and your ears decide', 'Replace the device'], correct: 'Listen: the device measures only one thing, and your ears decide', explain: 'Devices help you repeat a setting consistently. They do not hear the head relationship, the room or the music. The final call is by ear.' },
  { id: 'r2', chapterId: 'trouble', prompt: 'A drum will not hold its tuning. Which is the LEAST likely cause?', options: ['A rod backing out under vibration', 'A worn washer or a damaged lug', 'The shell finish'], correct: 'The shell finish', explain: 'When a drum drifts out of tune, the usual causes are loose rods, damaged lugs, worn washers or uneven tension. Check the hardware first.' },
];

export const ALL_DRUM_SCENARIOS: readonly DrumScenario[] = [...SOUND_SCENARIOS, ...WHOLE_SCENARIOS, ...TYPES_SCENARIOS, ...TROUBLE_SCENARIOS];

/** One reason per WRONG option, keyed by scenario id and the option's exact
 *  text (lab fix round 2026-11-14, phase 2; the shared check card's rule,
 *  SHARED_API S2 §1). A first miss shows the reason; a second DIFFERENT miss
 *  adds the explanation. A reason never states the right option: it says why
 *  this one is not it, or where to look. */
export const DRUM_SCENARIO_WHY: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  s1: {
    'Only the pitch near that rod — the rest of the head is untouched': 'The head is one piece of film: when you tighten it at one rod, the whole head changes. Watch SPREAD and BEAT on the Turn one rod step.',
    'Nothing until every rod has been turned the same amount': 'A rod changes the tension the moment it turns. On the Turn one rod step, watch that rod’s wedge change color.',
  },
  s2: {
    'The drum is out of tune — fix it until the app settles': 'A perfectly even head still makes the app jump. On the Tension and pitch step, how are the notes spaced?',
    'The app is broken': 'A good tuner does the same on any drum. On the Tension and pitch step, how are the notes spaced?',
  },
  s3: {
    'The air inside the shell': 'The enclosed air links the two heads. On the first step, move PART to AIR and you will see it light up.',
    'The bearing edge': 'The bearing edge is where the head meets the shell, and it shapes the note. Look back at the Shell and bearing edge step.',
  },
  s4: {
    'A loose lug': 'A loose lug makes the head uneven, so it warbles; it does not glide down. Look at BEND on the step where you change STRIKE and DAMPING.',
    'The resonant head slipping': 'A slipping head drifts flat and stays there between hits. This glide happens inside every single hit.',
  },
  w1: {
    'Resonant higher than the batter': 'That is one of three sounds the chapter compares. Did the chapter call any one of them the rule?',
    'Both heads equal': 'That is one of three sounds the chapter compares. Did the chapter call any one of them the rule?',
  },
  w2: {
    'Cancel each other and shorten the note': 'Look at SUSTAIN on the Compare head relationships step when the two heads are equal.',
    'Make the drum impossible to tune': 'Equal heads are a common setup that tunes fine. Look at SUSTAIN when you pick Both heads equal.',
  },
  w3: {
    'The method was wrong': 'The same method works on both drums; only the result differs. Think about what is different between the two drums.',
    'Floor toms cannot be tuned': 'A floor tom tunes like any tom, just lower. Think about what is different between the two drums.',
  },
  y1: {
    'The batter head tension': 'The wires never touch the batter. On the snare drawing, what do the wires lie against?',
    'The shell': 'The shell is the same for soft and hard strokes. Look at what the wires lie against, and at STRAINER.',
  },
  y2: {
    'Sounds the same but quieter': 'Damping changes how long the note lasts and its color, not only its level. Watch SUSTAIN as PILLOW goes up.',
    'Loses its pitch entirely': 'A damped kick still has a low note; it just ends sooner. Watch SUSTAIN and the wave as PILLOW goes up.',
  },
  y3: {
    'Gets brighter and better': 'Brighter, yes, but the chapter warns about forcing a drum out of its range. Reread the Toms cards.',
    'Gains sustain': 'Past its range a tom loses tone and length. Reread the Toms cards on what happens up there.',
  },
  r1: {
    'Trust the device — the drum is fine': 'The drum still sounds wrong, and the sound is what people hear. What does a device leave out?',
    'Replace the device': 'A new device would read the same even numbers. What does a device leave out?',
  },
  r2: {
    'A rod backing out under vibration': 'A rod backing out is a classic cause of drift: the pitch at that lug drops. Which option has nothing to do with tension?',
    'A worn washer or a damaged lug': 'A worn washer or a damaged lug lets a rod move, a real cause. Which option has nothing to do with tension?',
  },
};

/** What a wrong pick shows on a decision card. The first different miss:
 *  that option's own reason. From the second different miss on: the reason
 *  and the explanation. */
export function drumWrongLine(s: Pick<DrumScenario, 'id' | 'explain'>, picked: string, distinctMisses: number): string {
  const why = DRUM_SCENARIO_WHY[s.id]?.[picked];
  const reason = why ? `✗ ${why}` : `✗ "${picked}" is not the best fit here. Choose again.`;
  return distinctMisses >= 2 ? `${reason} ${s.explain}` : reason;
}

export const scenariosForChapter = (id: DrumChapterId): readonly DrumScenario[] => ALL_DRUM_SCENARIOS.filter((s) => s.chapterId === id);

/* ── preparation checklist (Chapter 2) ───────────────────────────────────── */

export type PrepFault = 'worn' | 'loose' | 'debris' | 'uneven';

export const PREP_ITEMS: readonly { id: PrepFault; label: string; where: string; why: string }[] = [
  { id: 'worn', label: 'Worn head — coating scuffed, a dent near the center', where: 'Look at the head surface on the display', why: 'A worn or dented head will not tune evenly or hold its tuning; replace it before spending time on rods.' },
  { id: 'loose', label: 'Loose lug — a rod backed out, a gap under its washer', where: 'Walk the rods with INSPECT', why: 'A loose rod drops that lug\'s tension and lets the head drift. Snug it, and check the lug casing is not cracked or missing its insert.' },
  { id: 'debris', label: 'Debris near the bearing edge', where: 'Look where the head meets the shell', why: 'Grit between the head and the bearing edge keeps the head from seating evenly. That causes a buzz or a dead spot that no rod will fix. Clean the edge.' },
  { id: 'uneven', label: 'Tuning problem — lugs at clearly different pitches', where: 'Read the tension map', why: 'An uneven head warbles. It is a tuning job, not a hardware job — but check hardware first, because a loose rod LOOKS like a tuning problem.' },
];

/** What a revealed checklist means, in the learner's own terms: faults they
 *  FOUND (flagged and there), faults they MISSED (there, not flagged) and
 *  EXTRA flags (flagged, not there). A correctly UN-flagged line is not a
 *  "right answer" the learner gave, so it is never counted as one (novice
 *  audit 2026-11-14: "2 of 4 right" after a single tick read as a trick). */
export function prepResult(flags: ReadonlySet<string>, present: ReadonlySet<PrepFault>): { found: number; missed: number; extra: number; perfect: boolean } {
  let found = 0;
  let missed = 0;
  let extra = 0;
  for (const it of PREP_ITEMS) {
    const f = flags.has(it.id);
    const p = present.has(it.id);
    if (f && p) found++;
    else if (p) missed++;
    else if (f) extra++;
  }
  return { found, missed, extra, perfect: missed === 0 && extra === 0 };
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** One line for a revealed drum: "You found 1 fault and missed 1." */
export function prepResultLine(r: { found: number; missed: number; extra: number; perfect: boolean }): string {
  if (r.perfect) return 'You found every fault and flagged nothing extra. Once any hardware fault is fixed, this drum is ready for the tuning method in Chapter 3.';
  const parts = [`You found ${plural(r.found, 'fault', 'faults')}`];
  if (r.missed) parts.push(`missed ${r.missed}`);
  const head = parts.join(' and ');
  const extra = r.extra ? `${r.missed ? ', and you ' : ' and '}flagged ${plural(r.extra, 'fault', 'faults')} that ${r.extra === 1 ? 'was' : 'were'} not there` : '';
  return `${head}${extra} — no credit yet.`;
}

/** The ✓ REVEAL KEY gate: the key opens only after every spot has been looked
 *  at, because a fault is drawn only where the learner has looked. */
export function revealWaitLine(notLooked: number): string {
  return `Walk the whole drum first: ${plural(notLooked, 'spot has', 'spots have')} not been looked at yet. A fault is drawn only where you have looked, so ride INSPECT to each spot, then press ✓ REVEAL KEY.`;
}

/** The CAUTION card (Chapters 2 and 3): the ways a drum gets damaged while
 *  being tuned. One card, two places. */
export const CAUTION_TITLE = 'CAUTION · a head has a working range';
export const CAUTION_TEXT = 'If you tighten a head past its working range, the collar can split, the hoop can go out of round and a lug insert can strip. Use a drum key and your fingers, not a wrench or pliers. If a rod binds, stop and look; if the pitch stops rising as you turn, stop. Big turns on one rod are how hoops go out of round.';

/** The lab's ordered method (Chapter 3). */
export const METHOD_STEPS: readonly { id: string; title: string; short: string; detail: string }[] = [
  { id: 'seat', title: 'Seat the head and hoop evenly', short: 'SEAT', detail: 'Lay the head on a clean bearing edge, the hoop centered over it, every rod started by hand so nothing is cross-threaded.' },
  { id: 'finger', title: 'Finger-tighten each rod', short: 'FINGER', detail: 'Turn every rod until it just meets resistance. The head is now flat and even, with no turns added yet. This is your known starting point.' },
  { id: 'star', title: 'Cross-pattern up to tension', short: 'STAR', detail: 'Tighten each rod half a turn at a time, in an opposing (star) order, so the tension rises evenly and the head never wrinkles on one side. A head has a working range: when the pitch stops rising as you turn, stop.' },
  { id: 'tap', title: 'Tap near each lug', short: 'TAP', detail: 'Tap lightly with a stick about an inch in from the rim at each rod, the same distance every time. Listen for the pitch at each spot.' },
  { id: 'adjust', title: 'Small adjustments until even', short: 'ADJUST', detail: 'Bring the low spots up and the high spots down in small opposing moves — an eighth of a turn — until the pitches match.' },
  { id: 'play', title: 'Play it from the playing position', short: 'PLAY', detail: 'Hit it as you would in the music and listen from the seat. The lug taps tell you about evenness; the stroke tells you about the sound.' },
  { id: 'other', title: 'The other head, then both together', short: 'OTHER', detail: 'Repeat on the resonant head. Then listen to the drum as one instrument, which is what Chapter 4 is about.' },
];

/* ── goals (Chapter 5) ───────────────────────────────────────────────────── */

/** `start` says what the seeded starting state is and why it fails the
 *  goal — the learner always has to move toward the goal (never credit
 *  for pressing CHECK on a drum that already meets it). */
export const GOALS: readonly { id: GoalId; label: string; short: string; hint: string; start: string }[] = [
  { id: 'short', label: 'Short and controlled', short: 'SHORT', hint: 'A tight, quick note with the overtones held down: damping, and heads tuned away from each other so they stop feeding one another.', start: 'The drum starts OPEN — it rings on. Your job is to stop it.' },
  { id: 'open', label: 'Open and resonant', short: 'OPEN', hint: 'A long singing note with live overtones: no damping, both heads working together.', start: 'The drum starts DAMPED and detuned — it dies early. Your job is to let it sing.' },
  { id: 'low', label: 'Low and full', short: 'LOW', hint: 'A low main note with body: the batter in the lower part of the drum\'s range, little damping, the resonant head supporting it.', start: 'The drum starts HIGH in its range. Your job is to bring the pitch down and keep the note full.' },
  { id: 'bend', label: 'Clear pitch bend', short: 'BEND', hint: 'A downward glide you can hear: use lower tension, and let the note ring long enough. In this model, a resonant head tuned lower than the batter makes the end of the note settle lower.', start: 'The drum starts tight and a little damped — the glide is faint. Your job is to bring it out.' },
];

/* ── relationships (Chapter 4) ───────────────────────────────────────────── */

export type RelationshipId = 'resoHigher' | 'equal' | 'batterHigher';

export const RELATIONSHIPS: readonly { id: RelationshipId; label: string; short: string; semitones: number; tends: string }[] = [
  { id: 'resoHigher', label: 'Resonant higher than batter', short: 'RESO ↑', semitones: 3, tends: 'In this model, the energy leaves the drum faster: a quicker, more focused note with a clear attack, and the late sound settles ABOVE the batter\'s own pitch. Some players describe this as the "focused" tuning; some manufacturers suggest it as one starting point.' },
  { id: 'equal', label: 'Both heads equal', short: 'EQUAL', semitones: 0, tends: 'In this model, the two heads exchange energy freely: the longest sustain, with the late sound settling at the batter\'s own pitch. Players often describe this as the "open" tuning.' },
  { id: 'batterHigher', label: 'Batter higher than resonant', short: 'BATTER ↑', semitones: 3, tends: 'In this model, the late sound settles toward the resonant head\'s LOWER pitch, so the note can seem to drop as it fades, with a fuller, lower body. Here the drop can reach a couple of hundred cents; on a real drum it is usually a fraction of that. Some players tune this way for a "growl".' },
];

/** The shared caveat under the three relationships: drummers describe the
 *  bend in BOTH directions, and the model cannot settle it. */
export const RELATIONSHIP_CAVEAT = 'Players describe the pitch bend of the two unequal settings in opposite ways. Some hear the "fall" with the resonant head high, and some hear it with the resonant head low. That is because on a real drum the stroke, the head weights and the shell change which vibration is strongest. No single relationship is correct. Listen on the drum in front of you.';

/* ── key terms ───────────────────────────────────────────────────────────── */

export const DRUM_KEY_TERMS: Record<DrumChapterId, readonly { term: string; def: string }[]> = {
  sound: [
    { term: 'Batter head', def: 'The head you strike.' },
    { term: 'Resonant head', def: 'The bottom (or front) head, moved by the air the batter pushes — it shapes sustain and the sense of pitch.' },
    { term: 'Bearing edge', def: 'The shaped rim of the shell the head sits on; its profile sets how much of the head touches the shell.' },
    { term: 'Collar', def: 'The bend where the head film wraps down over the bearing edge to the hoop.' },
    { term: 'Overtones (partials)', def: 'The head\'s higher notes above the main one, at odd (non-whole-number) ratios.' },
    { term: 'Sustain (T60)', def: 'How long the note lasts: the time it takes to fall 60 dB. The lab calls it T60.' },
    { term: 'Pitch bend', def: 'The downward glide of a hard-struck note as the extra tension from the stretch relaxes.' },
    { term: 'Cent (¢)', def: 'A hundredth of a semitone. SPREAD is the gap in cents between the highest and lowest lug.' },
  ],
  prepare: [
    { term: 'Seating', def: 'Settling a new head so it sits flat on the bearing edge all the way around.' },
    { term: 'Cross-pattern (star)', def: 'Tightening opposite rods in turn so tension rises evenly.' },
    { term: 'Known condition', def: 'A starting point you can return to: every rod finger-tight, the head flat.' },
  ],
  method: [
    { term: 'Lug pitch', def: 'The pitch you hear when you tap an inch in from the rim at a rod. It shows the tension at that spot.' },
    { term: 'Evenness', def: 'How closely the lug pitches match; the spread in cents.' },
    { term: 'Cent', def: 'A hundredth of a semitone.' },
  ],
  whole: [
    { term: 'Coupling', def: 'The two heads trading energy through the enclosed air.' },
    { term: 'Sustain', def: 'How long the note lasts — here read as T60, the time to fall 60 dB.' },
    { term: 'Relationship', def: 'The resonant head\'s pitch relative to the batter\'s.' },
  ],
  types: [
    { term: 'Snare-side head', def: 'The thin bottom head of a snare drum that the wires lie against.' },
    { term: 'Strainer (throw-off)', def: 'The lever and screw that tension the snare wires against the head.' },
    { term: 'Port', def: 'A hole in the bass drum\'s front head. It weakens the coupling between the heads, shortens the note and gives a microphone a way in.' },
    { term: 'Damping', def: 'Gel, felt, a pillow — anything that shortens the note and quiets the overtones first.' },
  ],
  kit: [
    { term: 'Pitch progression', def: 'The order and spacing of the toms\' pitches across the kit.' },
    { term: 'Useful range', def: 'The range of pitches where a drum responds well — a place to start listening, not a rule.' },
    { term: 'Tuning notes', def: 'A written record of each drum\'s setup so it can be reproduced.' },
  ],
  trouble: [
    { term: 'Warble', def: 'A slow beat between the two slightly different notes an uneven head makes at once.' },
    { term: 'Choke', def: 'A note cut short by too much tension, a worn head or heavy damping.' },
    { term: 'Pitch reference', def: 'A tuner, a keyboard or another drum used to check a pitch. Your ears still make the final decision.' },
  ],
};

/* ── tuning notes (Chapter 6) ────────────────────────────────────────────── */

export type TuningNote = {
  id: string;
  name: string;
  savedAt: number;
  /** Per drum: the batter pitch, the resonant head's pitch WHEN it was set
   *  (Chapter 6 tunes the batter only, so it records none rather than a
   *  number it never measured), and a free note. */
  drums: { drum: string; batterHz: number; resoHz?: number; note: string }[];
};
