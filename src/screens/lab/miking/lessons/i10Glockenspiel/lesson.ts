/**
 * I10 GLOCKENSPIEL — the lesson's pages as DATA (blueprint §7). Words from
 * the owner's lesson (docs/labs/miking/source_text/Glockenspiel-Miking-
 * Technique-Research.txt, "L<n>" in COMMENTS only) with the fixes in
 * CORRECTIONS_LOG.md (I2-G*) applied — notably the close 10–15 cm example is
 * shown as a CONFLICT with the mallets' travel (L9), the bars are steel, and
 * no published two-mic dimension exists for the glockenspiel (L16).
 * OWNER RULING 2026-10-04: starting points, never dogma; no source, brand or
 * model in learner text; no badges; FULLY SILENT.
 */
import type { DiagnosticItem, Lesson, MikingScenario, LessonPages, PageContent, SourcePageId, SetupReason, SetupTask, Symptom } from '../../engine/model/types.ts';
import type { LessonCopy } from '../../engine/model/copy.ts';
import { BRAND_REASON, CLEAR_REASON, cardioidNull, distortionSymptom, firstNotch, gainCheck, moveRemovesDelay, polarityKeepsDelay, POWER_REASON, setupOrder } from '../shared/concert/commonItems.ts';
import { BEFORE_STANDS, glockPairs, hearingCheckM, malletAxes, malletWedges, monoSymptomM, quickHearingM, rattleSymptom, spacedMonoCheck, weakEndSymptom, type MW } from '../shared/mallets/content.ts';
import type { MalletLesson, MalletWords } from '../shared/mallets/family.ts';
import { FAMILY_UNKNOWNS } from '../shared/mallets/malletModel.ts';
import { GLOCK_GEOM, GLOCK_MODEL } from './geometry.ts';
import { GLOCK_FAM, GLOCK_ZONES } from './model.ts';

const W: MW = { p: 'gl', the: 'the glockenspiel', noun: 'glockenspiel', player: 'player', loudest: 'the hardest accent in the music' };
const L0 = GLOCK_GEOM.layouts.pedal;
const SIDE_X = 1900;
const FRONT_Z = 1100;

const pages: LessonPages = {
  instrument: {
    title: 'Meet the glockenspiel',
    goal: 'Get to know the glockenspiel — what it is, where you meet it, what it does in the music, and its parts — before you choose a microphone.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'A glockenspiel has two rows of small metal bars, often steel, with a bright, long ring. Models differ: some stand on a frame with tubes and a damper pedal, and others sit in a case on a table and are damped by hand. Never assume all glockenspiels are the same.',
  },
  sound: {
    title: 'How it makes its sound',
    goal: 'See how a mallet stroke becomes a bright, ringing note — the bar’s shapes, the short tube under it, the damper — and where the sound leaves.',
    credit: { scenarios: ['gl.snd.1', 'gl.snd.2', 'gl.snd.3'], interactive: 'soundPath', note: 'Step through the stroke to the end (or play it once), and answer the three checks.' },
    takeaway: 'A steel bar bends about its still points and rings for a long time; its short tube (or the case’s box) strengthens the ring; the damper — a pedal or the player’s hand — decides when it stops.',
  },
  setting: {
    title: 'Where it sits',
    goal: 'Know where the glockenspiel sits in the percussion section, where the player’s damping hand and mallets move, and what to check before you place any mic.',
    credit: { scenarios: ['gl.set.1', 'gl.set.hear', 'gl.set.2'], note: 'Answer the three checks.' },
    takeaway: 'Identify the model and its damping first. Then map the mallet path, the damping hand, the music stand and any pedal. A case or support is not a mic mount.',
  },
  microphone: {
    title: 'Choose the microphone',
    goal: 'Choose a mic for the glockenspiel by its properties — pattern, power, size and mount — not by its brand.',
    credit: { scenarios: ['gl.mic.1', 'gl.mic.2', 'gl.mic.3', 'gl.mic.4', 'gl.rec.1'], note: 'Answer the five checks (one is a review of an earlier page).' },
    takeaway: 'Use a directional mic when spill and feedback matter, and test its real pattern by ear. The mallet is chosen for the music and for the care of the bars: rubber gives less attack than metal, and plastic gives a medium attack.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start where we suggest you begin — above the bars and a little toward the audience, higher or closer, or at a safe angle from the side — and see why a common close position conflicts with the mallets.',
    credit: { scenarios: ['gl.place.1', 'gl.place.2', 'gl.place.3', 'gl.rec.2'], interactive: 'twoZones', note: 'Rest the mic, clear of every part, inside two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module.' },
    takeaway: 'A suggested zone is a place to begin, not a rule. The close 10–15 cm example sits inside a real player’s mallet path: never put a mic there unless the player proves every stroke clears it.',
  },
  context: {
    title: 'Studio or live',
    goal: 'Aim the mic so its pattern rejects a loud unwanted source — and know what changes in a studio and in an ensemble.',
    credit: { scenarios: ['gl.ctx.1', 'gl.ctx.2', 'gl.ctx.studio', 'gl.rec.3'], interactive: 'wedgeInNull', note: 'LIVE: aim the mic (or change its pattern) until the side fill sits where the mic rejects the most sound. STUDIO: answer the decision card. Then answer the checks.' },
    takeaway: 'Start with as few open mics as the part needs; the glockenspiel often projects brightly already. Aim the real pattern’s rejection at a side fill and loud neighbors.',
  },
  twoMic: {
    title: 'Two microphones',
    goal: 'Compare how a near-coincident pair and a spaced pair over the glockenspiel pick up a bar at the end of the keyboard. There is no standard spacing for two mics on it.',
    credit: { scenarios: ['gl.two.1', 'gl.two.2', 'gl.two.3', 'gl.two.4'], interactive: 'pairCompared', note: 'Look at both pairs with an end bar as the source, then answer the four checks.' },
    takeaway: 'One mic often suffices. For a wide solo, a near-coincident pair gives a stable picture and a reliable mono sum; a spaced pair gives more separate control of the low and high notes, but can change their tone color in mono. Mount both outside the mallet arc.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Check the mallet, the damping and the instrument first, then the coverage and gain staging — before EQ, a gate or heavy compression.',
  },
  practice: {
    title: 'Practice',
    goal: 'Set up one mic in the right order, choose and justify a setup for each of two briefs, and say when two mics are justified.',
    credit: { scenarios: ['gl.prac.order', 'gl.prac.gain', 'gl.prac.setup1', 'gl.prac.setup2', 'gl.prac.3', 'gl.mix.1', 'gl.mix.2', 'gl.mix.3'], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The observation sheet is optional.' },
    takeaway: 'Identify the model and its damping, use only approved mallets, prove the clearance and keep the supports stable. Capture the whole phrase without clipping or a chopped decay, and explain why you chose one mic or a pair.',
  },
};

const scenarios: MikingScenario[] = [
  {
    id: 'gl.snd.1',
    page: 'sound',
    prompt: 'On a case glockenspiel with no pedal, how do the notes stop?',
    options: ['The player damps them with a hand', 'They stop by themselves almost at once', 'A gate on the channel stops them'],
    correct: 'The player damps them with a hand',
    explain: 'Some concert models are made without a damper pedal; the player damps by hand, as is customary on case glockenspiels.',
    why: {
      'They stop by themselves almost at once': 'Steel bars ring for a long time; something has to stop them.',
      'A gate on the channel stops them': 'A gate cuts the signal, not the instrument — and can chop a wanted ring.',
    },
  },
  {
    id: 'gl.snd.2',
    page: 'sound',
    prompt: 'The tubes under a glockenspiel’s highest bars are only a few centimeters long. Why?',
    options: ['Each tube is about a quarter wavelength of a very high note', 'They are short so the mallets can reach the bars', 'Steel bars need far shorter tubes than wooden bars of the same note'],
    correct: 'Each tube is about a quarter wavelength of a very high note',
    explain: 'The higher the note, the shorter its quarter wavelength: under the top notes, about 2 cm.',
    why: {
      'They are short so the mallets can reach the bars': 'The tubes are under the bars; the mallets are above.',
      'Steel bars need far shorter tubes than wooden bars of the same note': 'The note sets the length, not the bar’s material.',
    },
  },
  {
    id: 'gl.snd.3',
    page: 'sound',
    prompt: 'Glockenspiel mallets on a vibraphone: is that fine?',
    options: ['No — they can dent the other instrument’s bars', 'Yes — a hard mallet suits whatever metal bar it meets', 'Yes, if the player plays very softly'],
    correct: 'No — they can dent the other instrument’s bars',
    explain: 'A glockenspiel maker warns that its mallets can dent a vibraphone’s or metallophone’s bars.',
    why: {
      'Yes — a hard mallet suits whatever metal bar it meets': 'Hard glockenspiel mallets can dent softer bars.',
      'Yes, if the player plays very softly': 'The mallet is the problem; mallets are matched to instruments.',
    },
  },
  {
    id: 'gl.set.1',
    page: 'setting',
    prompt: 'Before placing a mic over the glockenspiel, what do you identify first?',
    options: ['The model, its damping, the approved mallets and the played span', 'The mic’s maximum SPL rating, since the bells can be very loud', 'Nothing yet: the stands and the cables go in first, then the rest'],
    correct: 'The model, its damping, the approved mallets and the played span',
    explain: 'Glockenspiels vary — tubes or a box, a pedal or hand damping. Ask the player to demonstrate the passage, accents, rolls and the intended damping.',
    why: {
      'The mic’s maximum SPL rating, since the bells can be very loud': 'Headroom comes later; first know the instrument and the passage.',
      'Nothing yet: the stands and the cables go in first, then the rest': 'Stands go in after you know the mallet path and the damping hand.',
    },
  },
  hearingCheckM(W, 'setting'),
  {
    id: 'gl.set.2',
    page: 'setting',
    prompt: 'The glockenspiel is in its case on a table. Can the case hold a mic clamp?',
    options: ['No — a case or support is not a mic mount', 'Yes — the case is wood and can take a clamp', 'Yes, if the lid is propped open to clear it'],
    correct: 'No — a case or support is not a mic mount',
    explain: 'Stands and cables stay clear of all the player’s movements; do not prop a lid or modify the instrument without the owner’s approval.',
    why: {
      'Yes — the case is wood and can take a clamp': 'The case is part of the instrument; it is not a mount.',
      'Yes, if the lid is propped open to clear it': 'Nobody props the lid without the owner’s approval.',
    },
  },
  {
    id: 'gl.mic.1',
    page: 'microphone',
    prompt: 'You want a brighter glockenspiel sound on stage. Is a harder mallet the answer?',
    options: ['Not without the owner’s approval — try the mic and balance first', 'Yes — metal mallets cannot hurt steel bars, so they are fine here', 'Yes — the bars are steel, so nothing can harm them'],
    correct: 'Not without the owner’s approval — try the mic and balance first',
    explain: 'Do not ask the player to use an unapproved mallet just to get a brighter sound. The score, the maker and the owner decide.',
    why: {
      'Yes — metal mallets cannot hurt steel bars, so they are fine here': 'Mallets are model-specific; check the maker and the owner.',
      'Yes — the bars are steel, so nothing can harm them': 'Steel can still be marked, and the mallet is also a musical choice.',
    },
  },
  {
    id: 'gl.mic.2',
    page: 'microphone',
    prompt: 'The channel you are given has no phantom power. Which of this module’s mics can you use?',
    options: ['The compact dynamic: it needs no power to work', 'The condenser, if it sits higher above the bars', 'Either one, as long as the channel gain is turned up'],
    correct: 'The compact dynamic: it needs no power to work',
    explain: 'Dynamic mics need no power. The condenser here needs phantom power wherever it is placed.',
    why: {
      'The condenser, if it sits higher above the bars': 'Height does not change what this condenser needs: it still needs phantom power.',
      'Either one, as long as the channel gain is turned up': 'Gain cannot power a condenser. It needs phantom power from the mixer.',
    },
  },
  {
    id: 'gl.mic.3',
    page: 'microphone',
    prompt: 'Rubber, plastic and metal mallets on the glockenspiel: which gives the least attack?',
    options: ['Rubber', 'Metal', 'Plastic'],
    correct: 'Rubber',
    explain: 'Rubber gives less attack than metal, and plastic gives a medium attack. These are only comparisons to start from, not permission to use just any mallet.',
    why: { Metal: 'Metal gives the most attack.', Plastic: 'Plastic sits in the middle.' },
  },
  {
    id: 'gl.mic.4',
    page: 'microphone',
    prompt: 'Does the tip of a mic alone tell you its pickup axis?',
    options: ['No — test the actual polar pattern by ear', 'Yes — a mic hears straight out of its tip, whatever its type', 'Yes — and that axis stays the same at all pitches'],
    correct: 'No — test the actual polar pattern by ear',
    explain: 'Use a directional mic when spill and feedback matter. Test its actual pattern by ear; do not assume that the tip alone shows its pickup axis.',
    why: {
      'Yes — a mic hears straight out of its tip, whatever its type': 'Side-address mics hear from the side, and patterns vary.',
      'Yes — and that axis stays the same at all pitches': 'Real patterns change with frequency.',
    },
  },
  {
    id: 'gl.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · What stops a note on the frame model with a pedal?',
    options: ['The damper, when the pedal is released', 'The tube under the bar, when its open end closes up', 'The case lid falling onto the bars'],
    correct: 'The damper, when the pedal is released',
    explain: 'The pedal works a damper under the bars. When the pedal is released, the damper stops the notes; while it is pressed, they ring.',
    why: {
      'The tube under the bar, when its open end closes up': 'The tubes stay open; the damper stops the bar.',
      'The case lid falling onto the bars': 'That is the case model, and its lid is not a damper.',
    },
  },
  {
    id: 'gl.place.1',
    page: 'placement',
    prompt: 'A common close position puts one mic 10–15 cm above the glockenspiel’s bars. Is it safe?',
    options: ['Only if the player proves every stroke clears it', 'Yes — it is common, so it is safe', 'Yes — the mic is clear of the mallets when the music pauses'],
    correct: 'Only if the player proves every stroke clears it',
    explain: 'At that height the capsule or boom can be inside a real player’s mallet arc. Never let a number override a collision or stability concern.',
    why: {
      'Yes — it is common, so it is safe': 'A starting distance is not a clearance check.',
      'Yes — the mic is clear of the mallets when the music pauses': 'A mic that looks clear in a pause is not clear during the passage.',
    },
  },
  {
    id: 'gl.place.2',
    page: 'placement',
    prompt: 'Closer to the bars, or higher? What tends to differ?',
    options: ['Closer: more immediate, may favor one area', 'Closer: more even across the whole keyboard', 'Higher: less of the room and less of the spill'],
    correct: 'Closer: more immediate, may favor one area',
    explain: 'Moving closer may give you more direct sound and less spill, but it can exaggerate one area of the keyboard. A higher mic blends more of the keyboard, but it also picks up more of the room.',
    why: {
      'Closer: more even across the whole keyboard': 'Closer favors the bars nearest it.',
      'Higher: less of the room and less of the spill': 'Higher hears more of the room and the stage.',
    },
  },
  {
    id: 'gl.place.3',
    page: 'placement',
    prompt: 'The case model’s lid stands open on the audience side. A mic out on that side, low, aimed back at the bars: what happens?',
    options: ['The lid stands between them: move above it', 'Nothing: a lid does not block sound', 'The lid makes the mic hear more of the bars'],
    correct: 'The lid stands between them: move above it',
    explain: 'The open lid stands between the bars and the audience, so a low mic on the audience side faces the lid. Go above it, or to the player’s side of it, clear of the hands.',
    why: {
      'Nothing: a lid does not block sound': 'A solid lid between the bars and the mic shades it.',
      'The lid makes the mic hear more of the bars': 'The lid sits in the path; the mic hears less of the bars directly.',
    },
  },
  {
    id: 'gl.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · How long do glockenspiel notes ring when nothing damps them?',
    options: ['A long time — steel bars ring on', 'They stop at once, like wood', 'Only while the mallet touches'],
    correct: 'A long time — steel bars ring on',
    explain: 'Steel bars have a bright, long ring, and the pedal or the hand decides when they stop. Check that you hear the full decay, with nothing cut off.',
    why: { 'They stop at once, like wood': 'Steel rings far longer than wood.', 'Only while the mallet touches': 'The bar rings after the mallet leaves it.' },
  },
  {
    id: 'gl.ctx.1',
    page: 'context',
    prompt: 'An ensemble recording. Does the glockenspiel need its own spot mic?',
    options: ['Only if the main mics miss a quiet passage or balance it badly', 'Yes — each instrument needs its own spot in a recording', 'No — a glockenspiel should not have a spot of its own'],
    correct: 'Only if the main mics miss a quiet passage or balance it badly',
    explain: 'The glockenspiel may already project brightly; a spot may be needed only for a quiet passage or independent balance — brought in at a musical level, checked in mono.',
    why: {
      'Yes — each instrument needs its own spot in a recording': 'A spot adds spill and timing differences, so add one only for a clear reason.',
      'No — a glockenspiel should not have a spot of its own': 'A quiet passage can justify one.',
    },
  },
  {
    id: 'gl.ctx.2',
    page: 'context',
    prompt: 'Cardioid, supercardioid, hypercardioid: do they share the same rear and side rejection?',
    options: ['No — check your own mic’s pattern and the stage layout', 'Yes — all directional mics reject sound alike from behind', 'Yes, as long as they are aimed at the bars'],
    correct: 'No — check your own mic’s pattern and the stage layout',
    explain: 'Their nulls sit in different places, and the tighter patterns pick up some sound from behind — a hypercardioid more than a supercardioid. Aim the real pattern’s rejection at a side fill and loud neighbors.',
    why: {
      'Yes — all directional mics reject sound alike from behind': 'The nulls differ between patterns.',
      'Yes, as long as they are aimed at the bars': 'The aim at the bars is the same; the rejection elsewhere is not.',
    },
  },
  {
    id: 'gl.ctx.studio',
    page: 'context',
    prompt: 'A solo overdub in a controlled room. A wide stereo pair makes the small glockenspiel very wide. What do you do?',
    options: ['Narrow it: the picture should not be exaggerated', 'Keep it: a wider picture is more impressive for a solo', 'Add a third mic to fill the middle'],
    correct: 'Narrow it: the picture should not be exaggerated',
    explain: 'Check that the stereo pair does not stretch a small glockenspiel into an exaggerated left-right image. Record the full phrase and its decay.',
    why: {
      'Keep it: a wider picture is more impressive for a solo': 'An exaggerated width misrepresents a small instrument.',
      'Add a third mic to fill the middle': 'A third mic adds timing differences; narrow the pair first.',
    },
  },
  {
    id: 'gl.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · Why is the common close position drawn red, not blue?',
    options: ['It sits inside the mallets’ travel in a real passage', 'It is a louder position than the others', 'It is meant only for players using metal mallets on steel'],
    correct: 'It sits inside the mallets’ travel in a real passage',
    explain: 'The capsule or boom can be within the player’s mallet arc — usable only if the player proves full clearance.',
    why: {
      'It is a louder position than the others': 'The color is about clearance, not level.',
      'It is meant only for players using metal mallets on steel': 'The mallet type does not change where the mallets travel.',
    },
  },
  polarityKeepsDelay(W),
  firstNotch(W),
  {
    id: 'gl.two.3',
    page: 'twoMic',
    prompt: 'Is there a standard spacing for two mics on the glockenspiel?',
    options: ['No — mount any pair outside the mallet arc and judge it', 'Yes — the same 61 cm spacing as for the marimba and xylophone', 'Yes — a pair must sit 10–15 cm above the bars'],
    correct: 'No — mount any pair outside the mallet arc and judge it',
    explain: 'The standard two-mic setups are for xylophone, marimba and vibraphone; do not carry them over automatically. Try a near-coincident or a spaced pair, outside the mallet arc.',
    why: {
      'Yes — the same 61 cm spacing as for the marimba and xylophone': 'That spacing is not a standard for the glockenspiel.',
      'Yes — a pair must sit 10–15 cm above the bars': 'That is a one-mic close example — and inside the mallets’ path.',
    },
  },
  spacedMonoCheck(W),
  gainCheck(W),
  {
    id: 'gl.prac.3',
    page: 'practice',
    prompt: 'When are two glockenspiel mics justified?',
    options: ['For a wide range, or a solo that needs a stable picture', 'Whenever there is a spare channel', 'Only for the case model, when it is set up on a small table'],
    correct: 'For a wide range, or a solo that needs a stable picture',
    explain: 'One mic often suffices for a short or focused phrase. A wider range or a solo may benefit from two viewpoints — checked alone, in stereo and in mono.',
    why: {
      'Whenever there is a spare channel': 'A spare channel is not a reason to add a mic.',
      'Only for the case model, when it is set up on a small table': 'The model does not decide; the part and the picture do.',
    },
  },
  {
    id: 'gl.mix.1',
    page: 'practice',
    prompt: 'A starting point says “30–60 cm from the bars, a little toward the audience”. What else do you need?',
    options: ['The mallet arc and damping hand, proven clear with the player', 'The glockenspiel’s brand, so the numbers fit its size', 'Nothing more: the numbers say exactly where to go'],
    correct: 'The mallet arc and damping hand, proven clear with the player',
    explain: 'This starting point applies only “where the full mallet arc clears it”. Clearance is proven through the whole passage, not assumed.',
    why: {
      'The glockenspiel’s brand, so the numbers fit its size': 'The brand changes nothing about clearance.',
      'Nothing more: the numbers say exactly where to go': 'Clearance decides whether you can use the starting point at all.',
    },
  },
  cardioidNull(W),
  moveRemovesDelay(W),
];

const symptoms: Symptom[] = [
  {
    id: 'gl.s.click',
    observation: 'Too much click',
    firstChecks: 'Is the mallet approved, and the mic too near the striking point? Discuss the source; compare a safe oblique or higher position.',
    options: ['Check the mallet with the player, then angle or raise the mic', 'Cut the treble with EQ until the click is gone entirely', 'Ask for metal mallets so the pitch is clearer to hear'],
    correct: 'Check the mallet with the player, then angle or raise the mic',
    explain: 'Start with the source, then move the mic. EQ cannot make a too-close position right.',
    why: {
      'Cut the treble with EQ until the click is gone entirely': 'EQ dulls the bell; find the cause.',
      'Ask for metal mallets so the pitch is clearer to hear': 'Metal adds attack, the opposite of what you want.',
    },
  },
  {
    id: 'gl.s.tails',
    observation: 'Note tails cut short',
    firstChecks: 'Is the player damping, or is a gate acting? Hear the hand or pedal behavior; bypass the gate and compare.',
    options: ['Check the player’s damping, then bypass any gate', 'Add reverb until the tails sound long again', 'Raise the gain so the tails stay audible'],
    correct: 'Check the player’s damping, then bypass any gate',
    explain: 'A gate can cut off a ring that belongs in the music; the damping is the player’s choice.',
    why: {
      'Add reverb until the tails sound long again': 'Reverb disguises it; find what cuts the tail.',
      'Raise the gain so the tails stay audible': 'Gain does not stop a gate closing or a hand damping.',
    },
  },
  weakEndSymptom(W),
  rattleSymptom(W, 'the case, the frame, the damper and the supports'),
  monoSymptomM(W),
  distortionSymptom(W),
];

const DOC_REASON: SetupReason = { id: 'r.doc', label: 'It is a suggested starting point, measured from the bars', role: 'required', feedback: 'Say why it is a good place to begin, and what it is measured from.' };
const CLOSE_REASON: SetupReason = { id: 'r.close', label: 'The close 10–15 cm position is common, so it needs no clearance check', role: 'wrong', feedback: 'A starting distance never overrides a collision check, and this position sits inside the mallet path.' };

const setupTasks: SetupTask[] = [
  {
    id: 'gl.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · A delicate solo overdub on the frame model with a pedal. Two channels; phantom power is available.',
    setups: [
      { id: 'a', label: 'One condenser about 45–60 cm from the bars, above and a little toward the audience', ok: true, power: 'phantom', feedback: 'One safe, higher view: often enough for a delicate solo.' },
      { id: 'b', label: 'A near-coincident pair over the played span, outside the mallet arc', ok: true, power: 'phantom', feedback: 'A stable picture and a reliable mono sum; keep the width true to the small instrument.' },
      { id: 'c', label: 'One condenser 10 cm above the middle bars', ok: false, power: 'phantom', feedback: 'Inside the mallets’ path.' },
      { id: 'd', label: 'A clamp on the frame’s gas spring', ok: false, power: 'none', feedback: 'Leave the gas spring to the player; mount nothing on the instrument unless its maker made the mount.' },
      { id: 'e', label: 'A spaced pair 2 m apart for a huge image', ok: false, power: 'phantom', feedback: 'An exaggerated width for a small instrument — and a hollow mono sum.' },
    ],
    reasons: [DOC_REASON, CLEAR_REASON, POWER_REASON, { id: 'r.decay', label: 'The full decay is kept: no gate, and the player decides the damping', role: 'optional', feedback: 'A fair reason for a studio session.' }, BRAND_REASON, CLOSE_REASON],
    explain: 'More than one setup passes. What counts is the reasoning: a safe starting point, clearance proven, power that matches the mics, and the decay kept.',
  },
  {
    id: 'gl.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · A loud stage; the case model on a table, its lid open. One channel, NO phantom power.',
    setups: [
      { id: 'a', label: 'One compact dynamic above the bars, higher than the lid, aimed down across the played bars', ok: true, power: 'none', feedback: 'Above the lid, clear of the hands; it needs no phantom power.' },
      { id: 'b', label: 'One compact dynamic closer, on the player’s side of the lid, after the player proves clearance', ok: true, power: 'none', feedback: 'Fair — once every stroke and the damping hand clear it.' },
      { id: 'c', label: 'One condenser above the bars', ok: false, power: 'phantom', feedback: 'No phantom power on this input.' },
      { id: 'd', label: 'A dynamic low on the audience side, behind the open lid', ok: false, power: 'none', feedback: 'The lid stands between it and the bars.' },
      { id: 'e', label: 'A dynamic clamped to the case', ok: false, power: 'none', feedback: 'The case is not a mount.' },
    ],
    reasons: [DOC_REASON, CLEAR_REASON, POWER_REASON, { id: 'r.spill', label: 'A directional mic, its rejection toward a side fill and loud neighbors', role: 'optional', feedback: 'A fair reason for a live show.' }, BRAND_REASON, CLOSE_REASON],
    explain: 'Two setups pass. Each uses one directional mic that has a clear view of the bars, stays clear of the hands and works without phantom power.',
  },
];

const predictions: Lesson['predictions'] = {
  sound: { prompt: 'Before you step through: a mallet strikes the middle of a steel bar. What do the bar’s ends do?', options: ['They move up while the middle goes down', 'They move down with the middle', 'They stay still — only the middle moves'], after: 'Now go EVENT by EVENT through the stroke (or PLAY ONCE) and watch the whole bar.' },
  microphone: { prompt: 'Before you move anything: where will a cardioid pick up LEAST?', options: ['Straight behind it (180°)', 'At its sides (90°)', 'Off to one side of the rear'], after: 'Now sweep SOURCE ANGLE around the back and watch PICKUP.' },
  placement: { prompt: 'Predict: one close example puts a mic 10–15 cm above the bars. What will the drawing show?', options: ['It sits inside the mallets’ travel', 'It is the safest position', 'It is too far to hear the bars'], after: 'Look for the red band, then rest the mic in two blue zones.' },
  context: { prompt: 'The side fill sits off to the side of a mic above the bars. Which pattern can turn a null toward it?', options: ['Only a cardioid', 'A supercardioid or hypercardioid', 'None of them'], after: 'Now turn the mic with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'Two mics close together, angled apart, over the middle: the lowest bar sounds. How big is their arrival-time difference?', options: ['Small', 'Large', 'Exactly zero'], after: 'Now step BAR to an end of the keyboard with each PAIR, and watch DELAY and LEVEL.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'gl.q.1',
    covers: 'instrument',
    prompt: 'What are a concert glockenspiel’s bars made of?',
    options: ['Steel', 'Rosewood', 'A synthetic resin'],
    correct: 'Steel',
    explain: 'Concert glockenspiels — orchestral bells — have steel bars with a bright, long ring.',
    why: { Rosewood: 'Rosewood bars belong to marimbas and xylophones.', 'A synthetic resin': 'Synthetic bars belong to some marimbas and xylophones.' },
  },
  {
    id: 'gl.q.2',
    covers: 'instrument',
    prompt: 'Can a glockenspiel be made with no damper pedal?',
    options: ['Yes — some are damped by hand', 'No — each model has one', 'Only the large concert models lack one'],
    correct: 'Yes — some are damped by hand',
    explain: 'Some concert and case models have no pedal; the player damps with the hand.',
    why: { 'No — each model has one': 'Some are made without a pedal.', 'Only the large concert models lack one': 'Case models are usually damped by hand too.' },
  },
  {
    id: 'gl.q.3',
    covers: 'sound',
    prompt: 'Why are the tubes under the top notes so short?',
    options: ['A quarter wavelength of a very high note is short', 'To keep them well out of the way of the mallets’ swing', 'Steel bars need shorter tubes'],
    correct: 'A quarter wavelength of a very high note is short',
    explain: 'The note sets the tube’s length: higher note, shorter tube.',
    why: { 'To keep them well out of the way of the mallets’ swing': 'The tubes are under the bars.', 'Steel bars need shorter tubes': 'The pitch decides, not the material.' },
  },
  {
    id: 'gl.q.4',
    covers: 'sound',
    prompt: 'Can you use glockenspiel mallets on a vibraphone?',
    options: ['No — they can dent its bars', 'Yes — mallets suit all metal bars', 'Yes, if played softly'],
    correct: 'No — they can dent its bars',
    explain: 'A maker warns the glockenspiel’s mallets can dent other mallet instruments.',
    why: { 'Yes — mallets suit all metal bars': 'Hard mallets can dent softer bars.', 'Yes, if played softly': 'The mallet itself is the problem.' },
  },
  {
    id: 'gl.q.5',
    covers: 'setting',
    prompt: 'A mic 10–15 cm above the bars: when may you use it?',
    options: ['Only when the player proves every stroke clears it', 'At all times — it is a common position', 'Only when the player is using soft rubber mallets'],
    correct: 'Only when the player proves every stroke clears it',
    explain: 'It can sit inside the mallet arc; a number never overrides clearance.',
    why: { 'At all times — it is a common position': 'A position can be common and still not be clear of the mallets.', 'Only when the player is using soft rubber mallets': 'The mallet’s material does not change its path.' },
  },
  quickHearingM(W),
];

const words: MalletWords = {
  sound: {
    stages: [
      { title: 'The mallet lands', text: 'A hard mallet lands on a small steel bar. The ATTACK is bright. Rubber gives less attack than metal, and plastic gives a medium attack.' },
      { title: 'The bar bends and rings', text: 'The bar bends — the middle down, both ends up — and springs back. This is its lowest shape, the one you hear as the note. The movement is drawn far larger than it really is. The bar hangs on strings through holes at its still points.' },
      { title: 'What is under the bar helps it ring', text: 'Under the bar, a short tube — open at the top, closed at the bottom, a quarter wavelength long — rings with it. Every natural has one; on this model only some of the sharps and flats do.', byVariant: { case: 'No tubes here: the bars rest over the case’s box. The box’s air and wood strengthen the ring.' } },
      { title: 'Sound leaves — up and out', text: 'Sound leaves the bar, up and out — bright, with a long ring. With the pedal down, the notes ring on; when it is released, the damper stops them.', byVariant: { case: 'Sound leaves the bar, up and out — bright, with a long ring, until the player’s hand damps it. The open lid stands on the audience side.' } },
    ],
    cells: [
      { k: 'BAR', at: ['STRUCK', 'BENDING', 'RINGING', 'RINGING'], flex: 1 },
      { k: 'TUBE AIR', at: ['AT REST', 'AT REST', 'RINGING', 'RINGING'], byVariant: { case: ['AT REST', 'AT REST', 'NO TUBE', 'NO TUBE'] }, flex: 1.1 },
      { k: 'SOUND', at: ['—', '—', '—', 'UP AND OUT'], flex: 1.1 },
    ],
    looking: 'One bar and what is under it · seen from the high end · the player at the left',
    reveal: 'The middle goes down while the ends come up: a bar bends around two still points.',
    after: 'Then the steel bar rings on: how long depends on the damping — the pedal, or the player’s hand — and on the mallet. These are all the player’s choices. Listen to the very end of the decay.',
    pedal: { down: 'PEDAL DOWN: the damper is clear of the bars, and the notes ring on.', up: 'PEDAL UP: the damper touches the bars, and the notes stop.', note: 'The damping is the player’s phrasing, not a mic setting.' },
    shapes: {
      intro: 'This is the lowest shape, the one you hear as the note. The middle and the ends move in opposite directions around two still points, where the strings pass.',
      tuned: 'A plain bar’s upper shapes ring at uneven ratios (about 2.76 and 5.40 times the lowest) — part of a bell’s shimmer. Makers shape and tune real bars, so their ratios differ a little; the still points and the effect of where the mallet hits work the same way.',
      notes: ['Each shape rings only as strongly as the bar moves in that shape where the mallet hits.'],
    },
    tube: {
      intro: 'Open under the bar, closed at the bottom: the tube rings at the note whose quarter wavelength fits it — about {len} here. At the top of the range, the tube is barely longer than a fingertip.',
      visible: 'The air moves most at the open mouth and presses most at the closed end.',
      noTube: 'No tube under this bar. On the frame model, every natural has a tube, but only some of the sharps and flats do. In the case model, the box does the job of the tubes.',
    },
  },
  two: {
    presets: glockPairs('mlSdc', GLOCK_GEOM.barY),
    looking: 'Two mics over the glockenspiel · paths from one bar',
    prompt: 'Choose a PAIR, then step BAR to the lowest and the highest bar. Watch DELAY and LEVEL — and the comb below.',
    learn: [
      'One mic is often enough for a short or focused phrase. A wider range or a solo may benefit from two mics. There is no standard two-mic setup for the glockenspiel, so do not simply copy the xylophone, marimba and vibraphone setups.',
      'Try a near-coincident pair over the played bars when a stable stereo picture and a reliable mono sum matter. Try a spaced pair for more separate low and high coverage, but notes that both mics hear can change color in mono. Mount both mics outside the mallet arc.',
      'Listen to each mic alone, both in stereo, and both summed to mono. If shared notes thin or change color in mono, change the placement and the balance before you flip the polarity or delay one mic to line them up. In a mono PA, put a stable mono balance first.',
    ],
    warn: 'A simplified picture: one point on one bar, straight paths, no room. The pairs’ spacing, angle and height are starting points, not standard sizes. Judge a real pair by ear — each mic alone, both together, and in mono.',
  },
};

const copy: Partial<LessonCopy> = {
  variantKey: 'MODEL',
  variantShort: { pedal: 'on a frame', case: 'in a case' },
  sceneSubject: { pedal: 'a concert glockenspiel on its frame, with a damper pedal', case: 'a case glockenspiel on a table, its lid open' },
  viewTag: { side: 'FRONT · FROM THE AUDIENCE', top: 'FROM ABOVE · AUDIENCE BELOW' },
  axes: malletAxes(GLOCK_FAM),
  instrument: {
    figureBadge: 'A concert glockenspiel, from the audience',
    figureLabel: 'Front view of a concert glockenspiel from the audience: two rows of small steel bars seen end-on, short tubes under them, the frame with its gas-spring legs and casters, the damper pedal, and the player behind with two mallets; a red band marks a close position inside the mallets’ travel.',
    partsBadge: 'A glockenspiel · tap a part to name it',
    partsLooking: { side: 'Front view · from the audience · low end on the right', top: 'From above · the player at the top, the audience below' },
    partsIdle: 'The mallet strikes a steel bar, and the bar keeps ringing until the damper or the player’s hand stops it. The next page shows how.',
    variantNotes: { case: 'IN A CASE: a smaller range in a wooden case on a table, damped by hand; the lid stands open on the audience side.' },
  },
  setting: {
    kitA11y: 'The percussion section from above: the glockenspiel with its player, other percussion behind, a drum kit to one side.',
    kitLanding: 'Tap anything around the glockenspiel — or step through ITEM — to see what it means for a glockenspiel mic. There is nothing to answer yet.',
    kitIdle: 'The glockenspiel in the percussion section: small and bright, with louder neighbors all around.',
    leftHanded: 'The low end is on the player’s left. The damping hand moves too, so leave room for it as well as for the mallets.',
    stageA11y: 'The section on a stage, from above: a floor wedge in front of the glockenspiel, a side fill on stage left, the audience below.',
    studioA11y: 'The glockenspiel in a studio room, from above: the walls around it, no monitors.',
    stageIdle: 'Two monitors: a wedge in front, facing the player, and a side fill at stage left. The PA faces the audience.',
    studioIdle: 'No monitors. In a controlled room, you can try a more distant mic or a stereo pair. Keep the stereo picture close to the instrument’s real size.',
    before: [
      { title: 'IDENTIFY THE INSTRUMENT', text: 'Tubes or a box? A damper pedal or hand damping? Which mallets are approved? Ask the player about the passage: low and high notes, accents, rolls or repeated notes, and the intended damping.' },
      { title: 'MAP THE PATH', text: 'Map the lowest and highest played notes, the reach of both hands, the mallet swing, the damping hand, the score and any pedal. Keep stands and cables outside all of them. A case or support is not a mic mount.' },
      { title: 'STABLE AND UNTOUCHED', text: 'Make the instrument stable by following its maker’s instructions. Never adjust a gas spring, the damper or a resonator to fit a mic. Never prop a lid without the owner’s approval. Lock the instrument in place before any stand goes near it.' },
      BEFORE_STANDS,
    ],
    plan: {
      title: 'In the section',
      badge: 'A percussion section from above · a typical layout · the audience to the right',
      looking: 'Plan · the glockenspiel in the percussion section, the audience to the right',
      stageBadge: 'From above · two monitors where a stage often puts them · audience below',
      studioBadge: 'From above · a studio room',
      stageLooking: 'Plan · the section on a stage',
      studioLooking: 'Plan · the glockenspiel in a studio',
      widePrompt: 'Switch between STAGE and STUDIO, and tap what is new around the glockenspiel.',
    },
  },
  placement: {
    workedZone: { pedal: 'gl.high', case: 'gl.high' },
    workedLine: 'This starting point is also read against {line}.',
    workedAim: 'Aim the mic down across the played bars, toward the middle of the keyboard — the lab counts your aim as on target while the mic points within {tol}° of that spot.',
    workedClear: 'Place the mic only where the full mallet arc and the damping hand clear it, through the whole passage and the strongest stroke. The red band marks a common close position inside the mallets’ travel. It is shown as a warning, never as a place to rest the mic.',
    blocked: { pedal: ' Move it higher, or out toward the audience.', case: ' Move it higher — above the open lid — or out of the hands’ way.' },
    reveal: 'The close position sits inside the mallets’ travel during a real passage. The blue zones start higher, a little toward the audience.',
    typeNotes: { mlDynCard: 'A dynamic can work too, especially live: choose by response, pattern, power and mount, and compare by ear.' },
    note: 'Clearance comes first: stop the player before moving a real stand. No suggested distance overrides a collision or stability concern.',
    availableLead: 'Starting points for this mic',
    learn: {
      intro: 'What you just did, in words. After our research, each blue zone is where we suggest you begin: one mic above the bars and a little toward the audience, about 30–60 cm from them. A higher mic tends to blend more of the keyboard, and a closer one tends to sound more immediate. You can also compare a safe, lower angle from the audience side. These are starting points, not rules.',
      separate: 'Height, distance and angle are separate variables. Change one at a time, and listen to the whole phrase and its decay each time.',
      clearance: 'Clearance comes first. A common close position — about 10–15 cm above the bars — puts the capsule or the boom inside a real player’s mallet arc, so it is drawn red here. Use it only if the player proves full clearance for the whole passage and the strongest stroke.',
      tendencies: 'A closer mic tends to sound more immediate, with more attack, and can favor one area. A higher mic blends the keyboard and the room. Check each change by ear.',
    },
  },
  context: {
    zone: 'gl.high',
    typeId: 'mlSdc',
    patterns: [
      { id: 'cardioid', label: 'cardioid', typeId: 'mlSdc' },
      { id: 'supercardioid', label: 'supercardioid', typeId: 'mlSdc' },
      { id: 'hypercardioid', label: 'hypercardioid', typeId: 'mlSdc' },
    ],
    micNoun: 'A small condenser',
    shield: ['gl.nat.pedal', 'gl.acc.pedal', 'gl.nat.case', 'gl.acc.case', 'gl.lid.case'],
    azMax: 40,
    elMax: 40,
    aimBlurb: 'Turn the mic’s front up to 40° either way.',
    plan: { u0: L0.xHigh - 300, u1: SIDE_X + 400, v0: L0.zPlayer - 350, v1: FRONT_Z + 500 },
    side: { u0: L0.xHigh - 300, u1: SIDE_X + 400, v0: L0.yNat - 1100, v1: 60 },
    target: 'side',
    frontIds: ['front'],
    targetWord: 'side fill',
    looking: 'One mic above the bars · the side fill at stage left',
    prompt: 'The monitors stay where the stage needs them. Turn the MIC (AIM) or change its PATTERN until the side fill sits where the mic rejects the most sound.',
    activityDone: 'done — your aim or pattern put the side fill in a null',
    deepNull: 'On this simplified pattern a null looks infinitely deep. Real microphones reject far less there. Use the null to help you aim the mic, but do not expect silence.',
    cardioidReveal: 'What you just saw: a cardioid rejects the most sound from directly behind it (180°). This mic looks down, so its back faces up. The side fill sits almost level with the mic, off to its side. Try the other patterns.',
    shieldNote: 'Real patterns change with frequency and the stage reflects sound, so treat this picture as a rough idea, not a prediction. Work out the real positions with the system operator.',
    studioId: 'gl.ctx.studio',
    studioPrompt: 'A studio session has no monitor to reject. The decision changes: one mic, or a modest stereo picture?',
    studioNote: 'In the studio, hear the instrument where a listener would stand, record the full phrase and its natural decay, and test both pedal states if there is a pedal. Switch back to LIVE for the monitor exercise.',
    learn: {
      intro: 'These are examples to compare, not rules. An ensemble’s main mics may already carry a bright glockenspiel. On a loud stage, a directional spot mic may help when you aim its rejection at the loud sources.',
      points: [
        { title: 'FEW OPEN MICS', text: 'Start with as few open mics as the part needs; a directional spot can improve isolation when its axis faces the bars and its rejection faces the side fill or loud neighbors.' },
        { title: 'THE CLOSE EXAMPLE', text: 'A mic about 10–15 cm above the bars can help attack and separation. Use it only if every stroke and every damping move clear it. Otherwise, raise the mic and use a safe slanted angle.' },
        { title: 'THE WHOLE RANGE', text: 'A mic aimed at one bar can make a run of notes sound uneven. A high or distant mic adds spill. Check both ends of the range after every move, and check in mono before you pan.' },
        { title: 'THE ENSEMBLE', text: 'Listen to the main mics first. You may need a spot mic only for a quiet passage, or to set the glockenspiel’s level on its own. Check the spot in mono with the main mics.' },
      ],
      body: 'On stage, the monitors stay where the player needs them: aim the real pattern’s rejection at the side fill and loud neighbors, and keep empty or open cases out of the walkways.',
      warn: 'No mic position alone prevents feedback: the monitors and PA, channel gain and EQ, the room and the open mics all matter. Avoid uncontrolled feedback.',
    },
  },
  twoMic: {
    A: { typeId: 'mlSdc', pattern: 'cardioid', zone: 'gl.high' },
    B: { typeId: 'mlSdc', pattern: 'cardioid', zone: 'gl.near' },
    learn: [],
    warn: 'Judge the pair by ear, in mono, at matched levels.',
  },
  practice: {
    gain: 'gl.prac.gain',
    second: 'gl.prac.3',
    mixed: ['gl.mix.1', 'gl.mix.2', 'gl.mix.3'],
    mixedIntro: 'Three cards from earlier modules, mixed: a reference, a pattern’s null, and the delay between two mics.',
  },
  where: { inside: 'under the bars', outside: 'clear of the instrument' },
  viewWords: { side: 'Front view, from the audience,', top: 'From above,' },
  words: {
    instrument: 'glockenspiel',
    player: 'player',
    reference: 'bars',
    inside: 'under the bars',
    outside: 'clear of the instrument',
    axis: 'the middle of the keyboard',
    facing: 'aimed at the bars',
    shield: 'lid or bars in path',
    mountStand: 'Mount: a stable stand with a boom, outside the mallet arc and the damping hand — never on a bar, the case, the damper or the gas spring',
    mountClip: 'Mount: nothing is attached to the instrument or its case',
    sheet: 'Use this sheet with a real glockenspiel. Get the player’s agreement first, and have the player stop while anything is being moved. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
    viewSide: 'Front view, from the audience,',
    viewTop: 'From above,',
  },
};

export const I10_LESSON: MalletLesson = {
  id: 'I10',
  labId: 'percussion',
  title: 'Glockenspiel',
  subtitle: 'Steel bars that ring long: a safe spot above the bars, why a close mic gets in the mallets’ way, one mic or two',
  noun: { one: 'glockenspiel', many: 'glockenspiels' },
  model: GLOCK_MODEL,
  micTypeIds: ['mlSdc', 'mlDynCard'],
  zones: GLOCK_ZONES,
  pages,
  scenarios,
  symptoms,
  orderTasks: [
    setupOrder(W, { text: 'Identify the model, its damping and approved mallets; map the mallet and hand path', early: 'Start with the instrument, the player and the music.' }, { text: 'In an ensemble, listen to the main mics and decide whether a spot is needed', early: 'Get to know the instrument, the player and the music first.' }),
  ],
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'Orchestral bells: small tuned steel bars laid out like a piano keyboard, ringing bright and long. Some stand on a frame with tubes under the bars and a damper pedal; others sit in a case, damped by the player’s hand.', src: 'YMH-YG2500-OM' },
    { title: 'WHERE YOU MEET IT', text: 'In the percussion section of orchestras, concert bands and marching bands, in pit bands and on recordings.', src: 'LESSON-GLK' },
    { title: 'WHAT IT DOES IN THE MUSIC', text: 'Sparkling melodies and accents above the ensemble; long ringing notes or crisp damped ones. Mallets — rubber, plastic or metal — and damping are the player’s choices.', src: 'YMH-CHOOSE' },
    { title: 'ITS SIZE', text: 'A concert model covers about three and a third octaves (sounding C5 to E8, usually written two octaves lower): 41 steel bars, each 32.5 mm wide. The whole instrument measures about 106 × 56 cm. A case model covers about two and a half octaves (32 bars) in a 79 × 48 cm case. This lab draws both.', src: 'YMH-YG2500-OM' },
  ],
  sound: {
    stages: words.sound.stages.map((s) => ({ title: s.title, text: s.text })),
    attack: 'The bright start of each stroke — the mallet on steel. A close mic hears more of the attack, and more of the bars nearest the mic. Too much attack sounds like a click.',
    body: 'The long ring that follows, until the damper or the hand stops it. A higher view blends more of the keyboard and the room. Both are tendencies — instruments and rooms vary.',
    head: { diameterMm: L0.naturals[Math.floor(L0.naturals.length / 2)].L, rods: 0, label: 'one bar of the glockenspiel', strikeSrc: 'YMH-YG2500-OM' },
  },
  setting: {
    items: [
      { id: 'glock', label: 'the glockenspiel (and its player)', short: 'GLOCKENSPIEL', note: 'The player stands behind it, facing the audience, mallets in hand and a hand or a foot ready to damp — as drawn on every page of this lesson.', prov: { kind: 'illustrative', reason: 'a typical section layout; no source gives positions' }, tag: 'THE SOURCE', scene: 'all' },
      { id: 'perc', label: 'other percussion', short: 'PERCUSSION', note: 'Louder neighbors: a spot over the bells hears them too.', prov: { kind: 'illustrative', reason: 'a typical section layout' }, tag: 'SPILL', scene: 'all' },
      { id: 'kit', label: 'a drum kit', short: 'DRUMS', note: 'Loud and close: aim the pattern’s rejection toward it where you can.', prov: { kind: 'illustrative', reason: 'a typical section layout' }, tag: 'SPILL', scene: 'all' },
      { id: 'front', label: 'a floor wedge in front of the glockenspiel', short: 'WEDGE', note: 'On the floor in front, facing the player, below the mic’s front: no pattern null reaches it.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'side', label: 'a side fill at stage left', short: 'SIDE FILL', note: 'On a stand at about head height beyond the low end — almost level with a mic above the bars: a null can face it.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'audience', label: 'the audience and the PA', short: 'AUDIENCE', note: 'If the PA is mono, or listeners sit outside a central stereo zone, keep a stable mono balance.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'FEEDBACK PATH', scene: 'stage' },
      { id: 'room', label: 'the studio room', short: 'THE ROOM', note: 'In a controlled room that sounds good, you can try a more distant mic or a stereo pair. Do not exaggerate the left-right width of a small instrument.', prov: { kind: 'illustrative', reason: 'a generic room' }, tag: 'ROOM SOUND', scene: 'studio' },
    ],
    stage: 'LIVE: test with the full band at its real level, with as few open mics as the part needs; aim the rejection at the side fill and loud neighbors.',
    studio: 'RECORDING: hear the instrument from where a listener would stand, record the full phrase and its decay, and try a modest stereo picture if the room is good.',
  },
  diagnostic,
  practice: {
    task: 'Identify the model and its damping, and use only the approved mallets. Prove clearance and stable support. Capture the whole phrase without clipping or cutting off the decay, then explain when one mic or a pair serves the music. With a real glockenspiel and the player’s agreement, you can try your setup, then fill in the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'model', label: 'Model: tubes or box, pedal or hand damping', kind: 'text' },
      { id: 'mics', label: 'Mics', kind: 'choice', choices: ['main mics only', 'one mic', 'near-coincident pair', 'spaced pair', 'other'] },
      { id: 'zone', label: 'Starting position you tried', kind: 'text' },
      { id: 'height', label: 'Distance from the bars, angle', kind: 'text' },
      { id: 'clear', label: 'Clearances checked (mallets, damping hand, lid)', kind: 'text' },
      { id: 'notes', label: 'What you heard (attack, ring, decay — in words)', kind: 'text' },
    ],
  },
  unknowns: [
    ...FAMILY_UNKNOWNS,
    { text: 'The bars hang on strings through drilled holes (sourced); their posts and the damper’s and pedal’s geometry are drawing defaults; the gas-spring legs are drawn as cylinders on the frame’s legs.', dims: [] },
    { text: 'Which sharps and flats have a tube (“only essential accidental resonators”) — drawn under every second one, a drawing default.', dims: [] },
    { text: 'The case model: the table (760 mm), the split of its 108 mm into a 78 mm base and a 30 mm lid, and the lid open 90° on a far-side hinge — drawing defaults.', dims: [] },
    { text: 'The pairs (near-coincident about 17 cm and 110°, spaced about 40 cm, both about 45 cm above the bars) — drawing defaults: no agreed two-mic dimension exists for the glockenspiel.', dims: [] },
    { text: 'The trial band split into closer (30–45 cm) and higher (45–60 cm) views, and the lateral angle (40–70 cm, 45–65° from straight up) — drawing defaults for the lesson’s words.', dims: [] },
  ],
  live: { wedges: malletWedges({ frontZ: FRONT_Z, sideX: SIDE_X }) },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. Every glockenspiel, player, mallet and room is different: move the mic, experiment, and trust your ears and the room. The lab is silent and draws a simplified picture: a concert glockenspiel (or a case model) with bar and tube lengths worked out (the tubes as quarter wavelengths at A = 442 Hz), a plain bar’s shapes, mic patterns and two-mic comb filtering as textbook shapes, and motion drawn larger so you can see it. Distances are rounded to about 5 mm and measured to the mic’s front. Place real mics with the player stopped.',
  copy,
  mallet: words,
};
