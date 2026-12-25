/**
 * I09 XYLOPHONE — the lesson's pages as DATA (blueprint §7). Words from the
 * owner's lesson (docs/labs/miking/source_text/Xylophone-Miking-Technique-
 * Research.txt, "L<n>" in COMMENTS only) with the fixes in CORRECTIONS_LOG.md
 * (I2-X*) applied — notably L74's pair is a COINCIDENT pair, and the
 * advice on plastic mallets genuinely disagrees between two documents from
 * one maker (said as "advice differs; follow this instrument's maker").
 * OWNER RULING 2026-10-04: starting points, never dogma; no source, brand or
 * model in learner text; no badges; FULLY SILENT.
 */
import type { DiagnosticItem, Lesson, MikingScenario, LessonPages, PageContent, SourcePageId, SetupReason, SetupTask, Symptom } from '../../engine/model/types.ts';
import type { LessonCopy } from '../../engine/model/copy.ts';
import { BRAND_REASON, CLEAR_REASON, cardioidNull, distortionSymptom, firstNotch, gainCheck, moveRemovesDelay, polarityKeepsDelay, POWER_REASON, setupOrder } from '../shared/concert/commonItems.ts';
import { BEFORE_STANDS, coincidentCheck, hearingCheckM, malletAxes, malletWedges, monoSymptomM, quickHearingM, rattleSymptom, shurePairs, spacedMonoCheck, weakEndSymptom, type MW } from '../shared/mallets/content.ts';
import type { MalletLesson, MalletWords } from '../shared/mallets/family.ts';
import { FAMILY_UNKNOWNS } from '../shared/mallets/malletModel.ts';
import { XYLO_GEOM, XYLO_MODEL } from './geometry.ts';
import { XYLO_FAM, XYLO_ZONES } from './model.ts';

const W: MW = { p: 'xy', the: 'the xylophone', noun: 'xylophone', player: 'player', loudest: 'the hardest accent' };
const L0 = XYLO_GEOM.layouts.yx;
const SIDE_X = 2200;
const FRONT_Z = 1300;

const pages: LessonPages = {
  instrument: {
    title: 'Meet the xylophone',
    goal: 'Get to know the xylophone — what it is, where you meet it, what it does in the music, and its parts — before you choose a microphone.',
    credit: { scenarios: [], note: 'Credited when you move on from the last step — explore as much as you like; there is nothing to answer here.' },
    takeaway: 'A xylophone has two rows of hard wooden (or synthetic) bars over tubes. It sounds higher and brighter than a marimba, and an octave higher than written. It is compact, but a part that runs the whole keyboard still needs full mic coverage.',
  },
  sound: {
    title: 'How it makes its sound',
    goal: 'See how a mallet stroke becomes a bright, short note, how the bar bends, what the tube under it does, and where the sound leaves.',
    credit: { scenarios: ['xy.snd.1', 'xy.snd.2', 'xy.snd.3'], interactive: 'soundPath', note: 'Step through the stroke to the end (or play it once), and answer the three checks.' },
    takeaway: 'A struck bar bends around its still points and rings briefly. The tube under it, a quarter wavelength long, rings with it. The mallet decides much of the brightness and the click.',
  },
  setting: {
    title: 'Where it sits',
    goal: 'Know where the xylophone sits (in the percussion section of an orchestra or band), what is around it, how much space the player needs, and what to check before you place any mic.',
    credit: { scenarios: ['xy.set.1', 'xy.set.hear', 'xy.set.2'], note: 'Answer the three checks.' },
    takeaway: 'Hear the passage from the room first: low, middle and high notes, fast repeated notes and the loudest accent. The owner and the maker decide which mallets to use. Never change mallets to fix a mic problem.',
  },
  microphone: {
    title: 'Choose the microphone',
    goal: 'Choose a mic for the xylophone by its properties — pattern, power, size and mount — not by its brand.',
    credit: { scenarios: ['xy.mic.1', 'xy.mic.2', 'xy.mic.3', 'xy.mic.4', 'xy.rec.1'], note: 'Answer the five checks (one is a review of an earlier page).' },
    takeaway: 'A directional mic over the bars is a common start; a brighter mic or closer placement cannot make an unsuitable mallet right, and a darker mic does not make a harmful mallet safe.',
  },
  placement: {
    title: 'Placement Studio',
    goal: 'Start where we suggest you begin — one mic above the middle of the played notes, one of a spaced pair, or a safe off-axis position — then move the mic and see what changes.',
    credit: { scenarios: ['xy.place.1', 'xy.place.2', 'xy.place.3', 'xy.rec.2'], interactive: 'twoZones', note: 'Rest the mic, clear of every part, inside two different suggested starting points, and answer the four checks. The worked example alone does not count toward this module.' },
    takeaway: 'A suggested zone is a place to begin, measured from the bars — not a rule. Use it only where the mic clears both hands and every stroke; move the mic higher or off-axis when it does not.',
  },
  context: {
    title: 'Studio or live',
    goal: 'Aim the mic so its pattern rejects a loud unwanted source — and know how an orchestra or a studio changes the decision.',
    credit: { scenarios: ['xy.ctx.1', 'xy.ctx.2', 'xy.ctx.studio', 'xy.rec.3'], interactive: 'wedgeInNull', note: 'LIVE: aim the mic (or change its pattern) until the side fill sits where the mic rejects the most sound. STUDIO: answer the decision card. Then answer the checks.' },
    takeaway: 'Aim the mic so that its pattern rejects loud neighbors and speakers. In an orchestra, the main mics may already pick up the xylophone’s bright attack clearly.',
  },
  twoMic: {
    title: 'Two microphones',
    goal: 'Compare the two suggested pairs — spaced about 61 cm apart, or grilles together at 135° — by how the sound of a bar at each end of the keyboard reaches the two mics.',
    credit: { scenarios: ['xy.two.1', 'xy.two.2', 'xy.two.3', 'xy.two.4'], interactive: 'pairCompared', note: 'Look at the spaced pair and the coincident pair with an end bar as the source, then answer the four checks.' },
    takeaway: 'With the grilles together, there is no time difference between the capsules and the mono sum holds together. With the mics spaced, an end bar’s sound reaches each mic at a different time. If stereo is unnecessary on stage, one well-placed mic may be clearer.',
  },
  troubleshoot: {
    title: 'Troubleshoot',
    goal: 'Match each symptom to the first things to check.',
    credit: { scenarios: [], interactive: 'symptoms', note: 'Choose the first checks for all six symptoms (a wrong choice is explained, and you can try again without a penalty).' },
    takeaway: 'Check the mallet and the coverage first, then the instrument for rattles, then gain staging — before EQ or a gate.',
  },
  practice: {
    title: 'Practice',
    goal: 'Set up one mic in the right order, choose and justify a setup for each of two briefs, and say when one mic is enough.',
    credit: { scenarios: ['xy.prac.order', 'xy.prac.gain', 'xy.prac.setup1', 'xy.prac.setup2', 'xy.prac.3', 'xy.mix.1', 'xy.mix.2', 'xy.mix.3'], note: 'Put the setup in order, answer the gain check, complete both setup briefs, and answer the four reasoning cards. The observation sheet is optional.' },
    takeaway: 'Follow the maker’s mallet guidance, protect the bars and the player’s space, cover the played range, judge attack against pitch, and defend your setup after mono and ensemble checks.',
  },
};

const scenarios: MikingScenario[] = [
  {
    id: 'xy.snd.1',
    page: 'sound',
    prompt: 'A xylophone part is written on the staff. Where does it sound?',
    options: ['An octave higher than written', 'Exactly as written on the staff', 'An octave lower than written'],
    correct: 'An octave higher than written',
    explain: 'Concert xylophones sound an octave above the written notes — part of why they cut through an orchestra.',
    why: {
      'Exactly as written on the staff': 'The xylophone is a transposing instrument: it sounds an octave away from the written note.',
      'An octave lower than written': 'The other way: it sounds higher than written.',
    },
  },
  {
    id: 'xy.snd.2',
    page: 'sound',
    prompt: 'A harder mallet on the same xylophone bar. What tends to change?',
    options: ['A brighter, clearer attack, and maybe a click or wear on the bar', 'Only the level: the tone of a bar stays exactly the same', 'A lower pitch, because the bar bends further under a harder blow'],
    correct: 'A brighter, clearer attack, and maybe a click or wear on the bar',
    explain: 'Mallet hardness shapes brightness and attack; a harder mallet often gives a brighter, clearer attack — and can bring an unwanted click or wear the bars.',
    why: {
      'Only the level: the tone of a bar stays exactly the same': 'The mallet changes which of the bar’s shapes ring and how much of the attack you hear.',
      'A lower pitch, because the bar bends further under a harder blow': 'The bar sets the pitch; the mallet shapes the attack.',
    },
  },
  {
    id: 'xy.snd.3',
    page: 'sound',
    prompt: 'Why is the tube under the xylophone’s lowest bar longer than the one under its highest?',
    options: ['Each tube is about a quarter wavelength of its note', 'The low bars are heavier, so they need much more support underneath', 'To make the low notes louder than the high ones'],
    correct: 'Each tube is about a quarter wavelength of its note',
    explain: 'Open under the bar and closed at the bottom, a tube rings at its bar’s note: lower note, longer tube.',
    why: {
      'The low bars are heavier, so they need much more support underneath': 'The cords hold the bars; the tubes hold air.',
      'To make the low notes louder than the high ones': 'The length depends on the pitch, not on how loud the note should be.',
    },
  },
  {
    id: 'xy.set.1',
    page: 'setting',
    prompt: 'The engineer wants a brighter xylophone. Someone suggests metal mallets. What is the answer?',
    options: ['No — metal mallets can damage or break the bars', 'Yes — metal is the brightest and the bars can take it', 'Yes, as long as the player strikes a little softer'],
    correct: 'No — metal mallets can damage or break the bars',
    explain: 'The maker’s care advice says never to use metal mallets on xylophone bars. Change placement and balance instead — and check any mallet change with the owner.',
    why: {
      'Yes — metal is the brightest and the bars can take it': 'Metal can damage or break xylophone bars.',
      'Yes, as long as the player strikes a little softer': 'The material is the problem, not only the force.',
    },
  },
  hearingCheckM(W, 'setting'),
  {
    id: 'xy.set.2',
    page: 'setting',
    prompt: 'One document says plastic mallets suit a xylophone; another, from the same maker, says to avoid them. What do you do?',
    options: ['Follow this instrument’s maker and the owner’s judgment', 'Use plastic mallets, because the first of the documents allows it', 'Use plastic only for the loud passages'],
    correct: 'Follow this instrument’s maker and the owner’s judgment',
    explain: 'The two documents were written for different situations, and one is more specific than the other, so their advice cannot be made into one rule. The make, model, bar material and the owner decide — never the sound engineer.',
    why: {
      'Use plastic mallets, because the first of the documents allows it': 'Another document warns against it: this instrument’s maker and owner decide.',
      'Use plastic only for the loud passages': 'An unsuitable mallet can damage the bars in any passage. Ask the owner.',
    },
  },
  {
    id: 'xy.mic.1',
    page: 'microphone',
    prompt: 'The xylophone sounds harsh in the full arrangement. What comes first?',
    options: ['Talk about safe mallets and touch, and the mic’s view', 'Heavy EQ on the xylophone channel', 'A darker microphone, so that a hard mallet can stay in use'],
    correct: 'Talk about safe mallets and touch, and the mic’s view',
    explain: 'Discuss safe mallet and touch choices and the mic’s perspective with the player before heavy equalization.',
    why: {
      'Heavy EQ on the xylophone channel': 'EQ last: the source and the placement come first.',
      'A darker microphone, so that a hard mallet can stay in use': 'A darker mic does not make a harmful mallet safe.',
    },
  },
  {
    id: 'xy.mic.2',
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
    id: 'xy.mic.3',
    page: 'microphone',
    prompt: 'A loud neighbor is behind the mic. Do a cardioid and a supercardioid reject it the same way?',
    options: ['No — their nulls and rear pickup differ', 'Yes — all directional mics reject the rear the same way', 'Yes — the rejection depends only on the distance'],
    correct: 'No — their nulls and rear pickup differ',
    explain: 'A cardioid rejects most straight behind. A supercardioid has its nulls to either side of the rear, plus a small rear lobe. Use your mic’s actual pattern to aim its rejection at the neighbor.',
    why: {
      'Yes — all directional mics reject the rear the same way': 'A supercardioid picks up a little directly behind.',
      'Yes — the rejection depends only on the distance': 'Distance changes level; the pattern sets where the nulls are.',
    },
  },
  {
    id: 'xy.mic.4',
    page: 'microphone',
    prompt: 'Does a bright, close mic bring out more of the xylophone’s pitch?',
    options: ['Not by itself — closer can bring more click than pitch', 'Yes — the closer the mic, the more pitch it hears from the bars', 'Yes — brightness is the same thing as pitch'],
    correct: 'Not by itself — closer can bring more click than pitch',
    explain: 'A close mic over a struck bar can emphasize mallet impact; a higher or less direct view can balance click and pitch. Judge it over the full phrase.',
    why: {
      'Yes — the closer the mic, the more pitch it hears from the bars': 'A closer mic often hears more mallet impact and only one part of the keyboard, not more pitch.',
      'Yes — brightness is the same thing as pitch': 'Brightness is how much high-frequency sound you hear; pitch is the note. A click can be bright and have no clear pitch.',
    },
  },
  {
    id: 'xy.rec.1',
    page: 'microphone',
    prompt: 'FROM EARLIER · Which part of the xylophone holds each bar so it rings freely?',
    options: ['The cord through its still points, on posts', 'The tube under it, pressed against it', 'The frame rail, clamped tight at both of its ends'],
    correct: 'The cord through its still points, on posts',
    explain: 'The cord passes through the bar at the two points that stay still while the bar rings.',
    why: {
      'The tube under it, pressed against it': 'The tube hangs under the bar with a gap; it holds air.',
      'The frame rail, clamped tight at both of its ends': 'A clamped bar could not ring freely; a xylophone bar hangs on its cord.',
    },
  },
  {
    id: 'xy.place.1',
    page: 'placement',
    prompt: 'The one-mic starting point is 45–75 cm above the bars. The player’s hardest stroke reaches that height. What now?',
    options: ['Move higher or to a safe off-axis position', 'Keep it there: that distance is the suggested place', 'Ask the player to play that passage more softly'],
    correct: 'Move higher or to a safe off-axis position',
    explain: 'The starting point applies only where it clears both hands and every stroke. Move higher, or off-axis on the audience side.',
    why: {
      'Keep it there: that distance is the suggested place': 'Clearance comes before any suggested distance.',
      'Ask the player to play that passage more softly': 'The music sets the strokes; the mic moves.',
    },
  },
  {
    id: 'xy.place.2',
    page: 'placement',
    prompt: 'A passage on a few neighboring bars, then one that runs the whole keyboard. What changes for the mics?',
    options: ['One mic may suit the first; the second needs a wider view or a pair', 'Nothing: a single mic over the middle covers the whole keyboard evenly', 'The first needs a pair; the second needs only one mic'],
    correct: 'One mic may suit the first; the second needs a wider view or a pair',
    explain: 'The part decides: a few neighboring bars suit one mic; a part that runs the whole keyboard needs a wider view or a pair.',
    why: {
      'Nothing: a single mic over the middle covers the whole keyboard evenly': 'A close single mic favors the bars nearest it.',
      'The first needs a pair; the second needs only one mic': 'The other way around: the wide part is the harder one to cover.',
    },
  },
  {
    id: 'xy.place.3',
    page: 'placement',
    prompt: 'You place a mic below the tubes on purpose, for the special sound there. What must it never do?',
    options: ['Go into a tube or touch a bar', 'Face upward toward the bars', 'Sit lower than the frame’s bottom rail'],
    correct: 'Go into a tube or touch a bar',
    explain: 'Never insert a mic into a tube, attach it to a bar or put equipment on the bars; and do not assume an under-tube signal is the whole instrument.',
    why: {
      'Face upward toward the bars': 'Facing up is how that position works; touching is the problem.',
      'Sit lower than the frame’s bottom rail': 'Height is not the rule; contact with the instrument is.',
    },
  },
  {
    id: 'xy.rec.2',
    page: 'placement',
    prompt: 'FROM EARLIER · A harder mallet and a closer mic together. What risk grows?',
    options: ['More click than pitch — and wear on the bars', 'Less brightness and less attack from all of the bars', 'A lower pitch from the bars'],
    correct: 'More click than pitch — and wear on the bars',
    explain: 'Both bring out more of the mallet’s impact, and the harder mallet can also damage the bars. Move the mic first.',
    why: {
      'Less brightness and less attack from all of the bars': 'Both push brightness up, not down.',
      'A lower pitch from the bars': 'Neither changes the bar’s pitch.',
    },
  },
  {
    id: 'xy.ctx.1',
    page: 'context',
    prompt: 'In an orchestra recording, you already hear the xylophone’s attack clearly in the main mics (the mains). Should you add a close spot mic?',
    options: ['Add one only if needed, brought in at a musical level', 'Add one anyway, so that the xylophone has its own channel', 'Mute the mains while the xylophone plays'],
    correct: 'Add one only if needed, brought in at a musical level',
    explain: 'A close spot mic can add too much mallet contact and too much bleed from drums or brass. Listen to the mains first; check the spot in mono with them.',
    why: {
      'Add one anyway, so that the xylophone has its own channel': 'A channel is not a reason: a spot adds spill and timing differences.',
      'Mute the mains while the xylophone plays': 'The mains carry the orchestra; a spot is blended under them.',
    },
  },
  {
    id: 'xy.ctx.2',
    page: 'context',
    prompt: 'Raising the xylophone mic lets it hear more of the keyboard. What else tends to happen on a loud stage?',
    options: ['More spill and less gain before feedback', 'Less spill, because the mic is farther from the stage', 'Nothing else changes when only the height does'],
    correct: 'More spill and less gain before feedback',
    explain: 'A higher mic hears more of the keyboard — and more of the neighbors and the speakers. Move in small steps.',
    why: {
      'Less spill, because the mic is farther from the stage': 'Farther from the bars means the neighbors are relatively louder.',
      'Nothing else changes when only the height does': 'Height changes the balance of everything the mic hears.',
    },
  },
  {
    id: 'xy.ctx.studio',
    page: 'context',
    prompt: 'A solo overdub in a good room. Is a separate room mic needed?',
    options: ['Not needed, but an artistic option once the main pickup works', 'Yes — a xylophone is not complete without one', 'No — a room mic does not suit a bright, hard xylophone at all'],
    correct: 'Not needed, but an artistic option once the main pickup works',
    explain: 'A room mic is an option once the main pickup works. There is no one right distance; check it in mono with the close mics.',
    why: {
      'Yes — a xylophone is not complete without one': 'It is a choice, not a requirement.',
      'No — a room mic does not suit a bright, hard xylophone at all': 'In a good room it can add natural space; try it.',
    },
  },
  {
    id: 'xy.rec.3',
    page: 'context',
    prompt: 'FROM EARLIER · Which way is the xylophone’s off-axis starting point?',
    options: ['Toward the audience, up at about 45°, aimed back at the bars', 'Directly over the player’s hands at the middle of the keyboard, aimed down', 'Under the tubes, aimed up at the bars'],
    correct: 'Toward the audience, up at about 45°, aimed back at the bars',
    explain: 'A safe off-axis view on the audience side, out of the mallets’ way.',
    why: {
      'Directly over the player’s hands at the middle of the keyboard, aimed down': 'That is a view straight down from above, not the off-axis one. It also has to clear every stroke.',
      'Under the tubes, aimed up at the bars': 'That position is for the special sound under the tubes. It is not the off-axis view.',
    },
  },
  polarityKeepsDelay(W),
  firstNotch(W),
  coincidentCheck(W),
  spacedMonoCheck(W),
  gainCheck(W),
  {
    id: 'xy.prac.3',
    page: 'practice',
    prompt: 'When is ONE mic over the xylophone enough?',
    options: ['When the part stays on a few bars and the stage does not need stereo', 'When the xylophone is the loudest instrument on stage', 'Only for a recording session, not for a live show on a stage'],
    correct: 'When the part stays on a few bars and the stage does not need stereo',
    explain: 'If stereo is unnecessary on stage, a single well-placed mic can give clearer control with less spill.',
    why: {
      'When the xylophone is the loudest instrument on stage': 'Its level does not decide coverage; the part’s range does.',
      'Only for a recording session, not for a live show on a stage': 'One mic often serves a live show best.',
    },
  },
  {
    id: 'xy.mix.1',
    page: 'practice',
    prompt: 'A starting point says “about 45–75 cm above the middle of the played notes”. What else do you need?',
    options: ['The bars as reference, and the player’s full striking arc', 'The xylophone’s brand, so the numbers match its size', 'Nothing more: the numbers say exactly where it goes'],
    correct: 'The bars as reference, and the player’s full striking arc',
    explain: 'A distance needs the point it is measured from; the player’s striking arc decides whether that distance is usable at all.',
    why: {
      'The xylophone’s brand, so the numbers match its size': 'The brand does not change the reference: the distance is measured from the bars.',
      'Nothing more: the numbers say exactly where it goes': 'The numbers give a place to begin; clearance comes first.',
    },
  },
  cardioidNull(W),
  moveRemovesDelay(W),
];

const symptoms: Symptom[] = [
  {
    id: 'xy.s.click',
    observation: 'Too much click, too little pitch',
    firstChecks: 'Is the mallet appropriate? Is the mic too near a struck bar? Confirm a permitted mallet, then compare a safe higher or off-axis position.',
    options: ['Check the player’s mallet, then move the mic up or off-axis', 'Cut the treble with EQ until the click is gone', 'Ask for a harder mallet so the pitch cuts through'],
    correct: 'Check the player’s mallet, then move the mic up or off-axis',
    explain: 'Check the source first (safely), then the mic’s position. EQ cannot fully fix the balance a too-close mic gets wrong.',
    why: {
      'Cut the treble with EQ until the click is gone': 'EQ dulls the whole instrument. Find the cause first.',
      'Ask for a harder mallet so the pitch cuts through': 'A harder mallet adds click — and can harm the bars.',
    },
  },
  weakEndSymptom(W),
  rattleSymptom(W, 'the frame, the cords and the tubes'),
  monoSymptomM(W),
  {
    id: 'xy.s.spill',
    observation: 'Feedback or heavy spill',
    firstChecks: 'Where are the monitors and the neighbors relative to the mic’s pattern? Improve the stage layout and the aim; use fewer open mics.',
    options: ['Check the layout, the mic’s aim and the number of open mics', 'Turn the xylophone channel up until it wins over the spill', 'Add a second xylophone mic to drown out the rest'],
    correct: 'Check the layout, the mic’s aim and the number of open mics',
    explain: 'Fix the placement and the number of open mics before gain or aggressive EQ.',
    why: {
      'Turn the xylophone channel up until it wins over the spill': 'More gain brings the spill — and feedback — up too.',
      'Add a second xylophone mic to drown out the rest': 'Every open mic adds spill and lowers the gain before feedback.',
    },
  },
  distortionSymptom(W),
];

const DOC_REASON: SetupReason = { id: 'r.doc', label: 'It is a suggested starting point, measured from the bars', role: 'required', feedback: 'Say why it is a good place to begin, and what it is measured from.' };
const MALLET_REASON: SetupReason = { id: 'r.mallet', label: 'A brighter mic lets the player use metal mallets safely', role: 'wrong', feedback: 'No mic makes an unsuitable mallet safe: metal can damage or break the bars.' };

const setupTasks: SetupTask[] = [
  {
    id: 'xy.prac.setup1',
    page: 'practice',
    brief: 'BRIEF 1 · An overdub: a fast passage that runs the whole keyboard. Two channels; phantom power is available.',
    setups: [
      { id: 'a', label: 'Two condensers, grilles together and angled 135° apart, about 46 cm above the middle', ok: true, power: 'phantom', feedback: 'The coincident pair: a steady mono sum for a fast, wide part.' },
      { id: 'b', label: 'Two condensers spaced about 61 cm apart, about 46 cm above the bars, aimed down', ok: true, power: 'phantom', feedback: 'The spaced pair: check the middle and the mono sum.' },
      { id: 'c', label: 'One mic 10 cm over the middle bars', ok: false, power: 'phantom', feedback: 'Inside the mallets’ travel, and it would favor a few bars.' },
      { id: 'd', label: 'One mic inside a tube', ok: false, power: 'phantom', feedback: 'Never into a tube or onto a bar.' },
      { id: 'e', label: 'A mic taped to a bar post', ok: false, power: 'none', feedback: 'Never attach anything to the instrument.' },
    ],
    reasons: [DOC_REASON, CLEAR_REASON, POWER_REASON, { id: 'r.mono', label: 'The pair is checked in mono as well as stereo', role: 'optional', feedback: 'A fair reason in the studio.' }, BRAND_REASON, MALLET_REASON],
    explain: 'More than one setup passes. What counts is the reasoning: a starting point measured from the bars, clear of the strokes, power that matches the mics, and a mono check.',
  },
  {
    id: 'xy.prac.setup2',
    page: 'practice',
    brief: 'BRIEF 2 · A pit band in a loud show, with a short xylophone part on a few bars. One channel, NO phantom power; a mono PA.',
    setups: [
      { id: 'a', label: 'One compact dynamic about 45–75 cm above the played bars, clear of every stroke', ok: true, power: 'none', feedback: 'One safe directional mic over the played notes; no phantom needed.' },
      { id: 'b', label: 'One compact dynamic at the safe off-axis position on the audience side', ok: true, power: 'none', feedback: 'A safe off-axis view; check the spill from neighbors.' },
      { id: 'c', label: 'One condenser over the played bars', ok: false, power: 'phantom', feedback: 'No phantom power on this input.' },
      { id: 'd', label: 'A spaced pair panned hard left and right', ok: false, power: 'none', feedback: 'One channel and a mono PA.' },
      { id: 'e', label: 'Metal mallets, so the part cuts through without a mic', ok: false, power: 'none', feedback: 'Metal can damage or break the bars.' },
    ],
    reasons: [DOC_REASON, CLEAR_REASON, POWER_REASON, { id: 'r.spill', label: 'A directional mic aimed with its rejection toward loud neighbors', role: 'optional', feedback: 'A fair reason for a live show.' }, BRAND_REASON, MALLET_REASON],
    explain: 'Two setups pass. Both use one safe directional mic for a part on a few bars, work without phantom power, and protect the bars.',
  },
];

const predictions: Lesson['predictions'] = {
  sound: { prompt: 'Before you step through: a mallet strikes the middle of a bar. What do the bar’s ends do?', options: ['They move up while the middle goes down', 'They move down with the middle', 'They stay still — only the middle moves'], after: 'Now go EVENT by EVENT through the stroke (or PLAY ONCE) and watch the whole bar.' },
  microphone: { prompt: 'Before you move anything: where will a cardioid pick up LEAST?', options: ['Straight behind it (180°)', 'At its sides (90°)', 'Off to one side of the rear'], after: 'Now sweep SOURCE ANGLE around the back and watch PICKUP.' },
  placement: { prompt: 'Predict: you move the mic from above the middle to the off-axis position on the audience side. What changes?', options: ['Less click, more of the keyboard and room', 'More click from one bar', 'It depends on the passage and the room'], after: 'Rest the mic in two zones and read what each one suggests you listen for.' },
  context: { prompt: 'The side fill sits off to the side of a mic looking down at the bars. Which pattern can turn a null toward it?', options: ['Only a cardioid', 'A supercardioid or hypercardioid', 'None of them'], after: 'Now turn the mic with AIM (or change PATTERN) and watch REJECTION.' },
  twoMic: { prompt: 'Two mics have their grilles together, angled 135° apart. The lowest bar sounds. Which is different at the two mics?', options: ['Its arrival time', 'Its level', 'Neither'], after: 'Now step BAR to an end of the keyboard with each PAIR, and watch DELAY and LEVEL.' },
};

const diagnostic: DiagnosticItem[] = [
  {
    id: 'xy.q.1',
    covers: 'instrument',
    prompt: 'How does a concert xylophone sound compared with its written notes?',
    options: ['An octave higher', 'Exactly as it is written', 'An octave lower'],
    correct: 'An octave higher',
    explain: 'It sounds an octave above the written notes.',
    why: { 'Exactly as it is written': 'It transposes: it sounds an octave above the written note.', 'An octave lower': 'Higher, not lower: an octave above.' },
  },
  {
    id: 'xy.q.2',
    covers: 'instrument',
    prompt: 'Which mallets must never touch a xylophone’s bars?',
    options: ['Metal mallets', 'Rubber mallets', 'Yarn mallets'],
    correct: 'Metal mallets',
    explain: 'Metal mallets can damage or break the bars. For other mallets, follow the advice of the maker and the owner.',
    why: { 'Rubber mallets': 'Hard rubber is among the mallets suited to a xylophone.', 'Yarn mallets': 'Yarn is soft; the warning is about metal.' },
  },
  {
    id: 'xy.q.3',
    covers: 'sound',
    prompt: 'What does the tube under a xylophone bar do?',
    options: ['Its air rings with the bar at its note', 'It holds the bar up at the right playing height', 'It damps the bar so notes stay short'],
    correct: 'Its air rings with the bar at its note',
    explain: 'The tube is a quarter wavelength long, open at the top and closed at the bottom, so the air in it rings at the bar’s note.',
    why: { 'It holds the bar up at the right playing height': 'The cords and posts hold the bar.', 'It damps the bar so notes stay short': 'The tube supports the note.' },
  },
  {
    id: 'xy.q.4',
    covers: 'sound',
    prompt: 'A harder mallet, the same bar: what tends to change?',
    options: ['A brighter, clearer attack, maybe a click', 'Only the level, not the tone at all', 'A lower pitch from the bar under the mic'],
    correct: 'A brighter, clearer attack, maybe a click',
    explain: 'The mallet’s hardness shapes brightness and attack, and a hard mallet can wear the bars.',
    why: { 'Only the level, not the tone at all': 'The mallet shapes the tone too.', 'A lower pitch from the bar under the mic': 'The bar sets the pitch, not the mallet.' },
  },
  {
    id: 'xy.q.5',
    covers: 'setting',
    prompt: 'Two documents from one maker disagree about plastic mallets. Who decides for this xylophone?',
    options: ['This instrument’s maker and its owner', 'The sound engineer, by ear at the session', 'Whichever of the two documents is newer'],
    correct: 'This instrument’s maker and its owner',
    explain: 'The advice differs by context; the make, model, bar material and the owner decide.',
    why: { 'The sound engineer, by ear at the session': 'Instrument care is not a mix decision.', 'Whichever of the two documents is newer': 'A newer document is not always the better match for this instrument.' },
  },
  quickHearingM(W),
];

const words: MalletWords = {
  sound: {
    stages: [
      { title: 'The mallet lands', text: 'A hard rubber or synthetic mallet lands on the middle of a rosewood bar. The ATTACK is short and bright — the mallet decides much of it.' },
      { title: 'The bar bends and rings', text: 'The bar bends — the middle down, both ends up — and springs back. This is its lowest shape, the one you hear as the note. The movement is drawn far larger than it really is. The cord passes through its two still points.' },
      { title: 'The air in the tube rings with it', text: 'Under the bar, its tube — open at the top, closed at the bottom, a quarter wavelength long — rings with it. On this model every natural has a tube, but only some sharps and flats do.', byVariant: { concert: 'Under the bar, its tube — open at the top, closed at the bottom, a quarter wavelength long — rings with it. On this model every bar has one.' } },
      { title: 'Sound leaves — up and out', text: 'Sound leaves the bar and the tube’s mouth, up and out. A xylophone note is short and bright, and sounds an octave above the written note.' },
    ],
    cells: [
      { k: 'BAR', at: ['STRUCK', 'BENDING', 'RINGING', 'RINGING'], flex: 1 },
      { k: 'TUBE AIR', at: ['AT REST', 'AT REST', 'RINGING', 'RINGING'], flex: 1.1 },
      { k: 'SOUND', at: ['—', '—', '—', 'UP AND OUT'], flex: 1.1 },
    ],
    looking: 'One bar and its tube · seen from the high end · the player at the left',
    reveal: 'The middle goes down while the ends come up: a bar bends around two still points.',
    after: 'Then the note dies away quickly — a xylophone note is bright and short. The mallet and the touch are the player’s; the mic’s height and angle are yours.',
    shapes: {
      intro: 'This is the lowest shape, the one you hear as the note. The middle and the ends move in opposite directions around two still points, where the cord passes.',
      tuned: 'A plain bar’s upper shapes ring at uneven ratios (about 2.76 and 5.40 times the lowest). Xylophone bars are made so that an upper shape rings in tune — makers call it quint tuning — so a real bar’s ratios differ from this plain bar’s. A marimba’s bars are tuned differently, which is part of why the two instruments sound different.',
      notes: ['How strongly each shape rings depends on how much the bar moves in that shape at the spot the mallet hits. So where the mallet lands is part of the tone.'],
    },
    tube: {
      intro: 'Open under the bar, closed at the bottom: the tube rings at the note whose quarter wavelength fits it — about {len} here. The highest notes need tubes only a few centimeters long.',
      visible: 'The air moves most at the open mouth and presses most at the closed end.',
      noTube: 'No tube under this bar: on this model every natural has a tube, but only some sharps and flats do.',
    },
  },
  two: {
    presets: shurePairs('mlSdc', XYLO_GEOM.barY),
    looking: 'Two mics over the xylophone · paths from one bar',
    prompt: 'Choose a PAIR, then step BAR to the lowest and the highest bar. Watch DELAY and LEVEL — and the comb below.',
    learn: [
      'Here are two suggested layouts to choose from. Both use two mics aimed down about 46 cm (1½ ft) above the bars. Space them about 61 cm (2 ft) apart, or put the grilles together with the mics angled about 135° apart, which is called a coincident pair. Check clearance and adapt the aim to the played range.',
      'In a spaced pair, one mic covers the lower region and one the higher, and they overlap in the middle. Notes that reach the two mics at different times can change color when the mics are summed. In a coincident pair, the capsules sit as close as the mount permits, so the time differences vanish and the mono sum holds together more predictably. The stereo width depends on the patterns and the aim.',
      'A stereo width that sounds balanced in headphones may not work for an audience listening through a mono or partly stereo PA. If stereo is unnecessary on stage, a single well-placed mic may give clearer control with less spill.',
    ],
    warn: 'A simplified picture: one point on one bar, straight paths, no room. Judge a real pair by ear — each mic alone, both together, and in mono — at matched levels.',
  },
};

const copy: Partial<LessonCopy> = {
  variantKey: 'SIZE',
  variantShort: { yx: 'three and a half octaves', concert: 'four octaves' },
  sceneSubject: { yx: 'a three-and-a-half-octave xylophone', concert: 'a four-octave xylophone' },
  viewTag: { side: 'FRONT · FROM THE AUDIENCE', top: 'FROM ABOVE · AUDIENCE BELOW' },
  axes: malletAxes(XYLO_FAM),
  instrument: {
    figureBadge: 'A three-and-a-half-octave xylophone, from the audience',
    figureLabel: 'Front view of a xylophone from the audience: two rows of rosewood bars seen end-on, tubes under the naturals and some of the sharps and flats — long at the low end on the right, short at the high end — the tan frame on casters, and the player behind with two mallets.',
    partsBadge: 'A three-and-a-half-octave xylophone · tap a part to name it',
    partsLooking: { side: 'Front view · from the audience · low end on the right', top: 'From above · the player at the top, the audience below' },
    partsIdle: 'The mallet strikes a hard bar; the tube under it rings with it. The next page shows how.',
    variantNotes: { concert: 'FOUR OCTAVES: C4 to C8 — bars that get slightly wider toward the low end, a tube under every one, and a deeper frame.' },
  },
  setting: {
    kitA11y: 'The percussion section from above: the xylophone with its player, other percussion behind, a drum kit to one side.',
    kitLanding: 'Tap anything around the xylophone — or step through ITEM — to see what it means for a xylophone mic. There is nothing to answer yet.',
    kitIdle: 'The xylophone in the percussion section: loud neighbors on every side, and the brass often in front.',
    leftHanded: 'The low end is on the player’s left. Check the passage’s lowest and highest notes with the player.',
    stageA11y: 'The section on a stage, from above: a floor wedge in front of the xylophone, a side fill on stage left, the audience below.',
    studioA11y: 'The xylophone in a studio room, from above: the walls around it, no monitors.',
    stageIdle: 'Two monitors: a wedge in front, facing the player, and a side fill at stage left. The PA faces the audience.',
    studioIdle: 'No monitors. A room pair farther away can add natural space — but also room noise.',
    before: [
      { title: 'LISTEN FROM THE ROOM FIRST', text: 'Listen to low, middle and high notes, single strokes, fast repeated notes and the loudest accent from where the audience will hear them. The player may change mallets for a different tone color.' },
      { title: 'MALLETS ARE THE OWNER’S CALL', text: 'Never use metal mallets on xylophone bars. Advice on other materials differs between documents: this instrument’s maker and its owner decide. If a brighter sound needs an unsuitable mallet, change the placement instead.' },
      BEFORE_STANDS,
    ],
    plan: {
      title: 'In the section',
      badge: 'A percussion section from above · a typical layout · the audience to the right',
      looking: 'Plan · the xylophone in the percussion section, the audience to the right',
      stageBadge: 'From above · two monitors where a stage often puts them · audience below',
      studioBadge: 'From above · a studio room',
      stageLooking: 'Plan · the section on a stage',
      studioLooking: 'Plan · the xylophone in a studio',
      widePrompt: 'Switch between STAGE and STUDIO, and tap what is new around the xylophone.',
    },
  },
  placement: {
    workedZone: { yx: 'xy.one', concert: 'xy.one' },
    workedLine: 'This starting point is also read against {line}.',
    workedAim: 'Aim the mic down at the bars — the lab counts your aim as on target while the mic points within 30° of straight down.',
    workedClear: 'Use this starting point only where the mic clears both hands and every stroke, the strongest included, and stays out of the player’s sightline. Clearance comes first, and the player stops before a real stand moves.',
    blocked: { yx: ' Move it higher, or to the off-axis position on the audience side.', concert: ' Move it higher, or to the off-axis position on the audience side.' },
    reveal: 'Off-axis on the audience side tends to soften the click and blend the keyboard, with more sound from the room and the nearby instruments; a mic above the middle is more direct — and passages differ, so “it depends” is fair too.',
    typeNotes: { mlDynCard: 'A dynamic can work too, especially live: choose by response, pattern, power and mount, and compare by ear.' },
    note: 'Clearance comes first: stop the player before moving a real stand. The suggested distances are starting points, not safety clearances.',
    availableLead: 'Starting points for this mic',
    learn: {
      intro: 'What you just did, in words. After our research, each blue zone is where we suggest you begin: one mic about 45–75 cm above the middle of the played notes, aimed down; one of a spaced pair; a safe off-axis position on the audience side; and, only when you want a special tone color, a mic under the tubes. Starting points, not rules.',
      separate: 'Height, place and angle are separate variables: change one at a time, with low, middle and high notes, fast figures and the loudest accent.',
      clearance: 'Clearance comes first: have the player go through the full phrase before you lock anything. As the mic gets close, the mallets’ keep-clear area appears and shows roughly where they travel. If a move is stopped, the area shows in red, with the reason.',
      tendencies: 'A closer mic tends to pick up more mallet impact and only one part of the keyboard. A mic farther away or off-axis blends more bars and more of the room. Check each change by ear.',
    },
  },
  context: {
    zone: 'xy.one',
    typeId: 'mlSdc',
    patterns: [
      { id: 'cardioid', label: 'cardioid', typeId: 'mlSdc' },
      { id: 'supercardioid', label: 'supercardioid', typeId: 'mlSdc' },
      { id: 'hypercardioid', label: 'hypercardioid', typeId: 'mlSdc' },
    ],
    micNoun: 'A small condenser',
    shield: ['xy.nat.yx', 'xy.acc.yx', 'xy.nat.concert', 'xy.acc.concert'],
    azMax: 40,
    elMax: 40,
    aimBlurb: 'Turn the mic’s front up to 40° either way.',
    plan: { u0: L0.xHigh - 300, u1: SIDE_X + 400, v0: L0.zPlayer - 350, v1: FRONT_Z + 500 },
    side: { u0: L0.xHigh - 300, u1: SIDE_X + 400, v0: L0.yNat - 1250, v1: 60 },
    target: 'side',
    frontIds: ['front'],
    targetWord: 'side fill',
    looking: 'One mic above the middle · the side fill at stage left',
    prompt: 'The monitors stay where the stage needs them. Turn the MIC (AIM) or change its PATTERN until the side fill sits where the mic rejects the most sound.',
    activityDone: 'done — your aim or pattern put the side fill in a null',
    deepNull: 'On this simplified pattern a null looks infinitely deep. Real microphones reject far less there, and often least at low frequencies. Use the null to help you aim the mic, but do not expect silence.',
    cardioidReveal: 'What you just saw: a cardioid rejects the most sound from directly behind it (180°). For a mic looking down, that is straight up. The side fill sits almost level with the mic: try the other patterns.',
    shieldNote: 'Real patterns change with frequency and the stage reflects sound, so treat this picture as a rough idea, not a prediction. Work out the real positions with the system operator.',
    studioId: 'xy.ctx.studio',
    studioPrompt: 'A studio session has no monitor to reject. The decision changes: one view, a pair, or a room mic too?',
    studioNote: 'In the studio, compare at matched level with the loudest attack and the quietest tail — and check close and distant mics together in mono. Switch back to LIVE for the monitor exercise.',
    learn: {
      intro: 'These are examples to compare, not rules. An orchestra’s main mics may already carry the xylophone; a loud band may need a closer directional spot mic.',
      points: [
        { title: 'THE ORCHESTRA', text: 'Listen to the mains before a spot: a close spot can add mallet contact and bleed from drums or brass. Bring it in at a musical level and check it in mono with the mains.' },
        { title: 'THE LOUD STAGE', text: 'Choose an overhead directional mic or a safe pair by the stage level and the coverage needed; relocate the instrument where possible.' },
        { title: 'THE STUDIO', text: 'One overhead mic can suit a part that stays on a few bars; try one of the pairs if the part uses the whole keyboard. A room mic is an artistic option once the main pickup works.' },
        { title: 'THE PA', text: 'In a mono PA, the audience does not hear the hard left/right pan you might use in a recording. Keep monitor sends only as high as the player needs.' },
      ],
      body: 'On stage, the monitors stay where the player needs them: aim the mic so that its pattern rejects loud neighbors and speakers — cardioid and supercardioid patterns put their nulls in different places.',
      warn: 'No mic position alone prevents feedback: solve it with mic, speaker and source placement and the number of open mics before adding gain or aggressive EQ. Avoid uncontrolled feedback.',
    },
  },
  twoMic: {
    label: 'A spaced pair over the keyboard',
    A: { typeId: 'mlSdc', pattern: 'cardioid', zone: 'xy.pairHigh' },
    B: { typeId: 'mlSdc', pattern: 'cardioid', zone: 'xy.pairLow' },
    learn: [],
    warn: 'Judge the pair by ear, in mono, at matched levels.',
  },
  practice: {
    gain: 'xy.prac.gain',
    second: 'xy.prac.3',
    mixed: ['xy.mix.1', 'xy.mix.2', 'xy.mix.3'],
    mixedIntro: 'Three cards from earlier modules, mixed: a reference, a pattern’s null, and the delay between two mics.',
  },
  where: { inside: 'under the bars', outside: 'clear of the instrument' },
  viewWords: { side: 'Front view, from the audience,', top: 'From above,' },
  words: {
    instrument: 'xylophone',
    player: 'player',
    reference: 'bars',
    inside: 'under the bars',
    outside: 'clear of the instrument',
    axis: 'straight down',
    facing: 'aimed down',
    shield: 'bars in path',
    mountStand: 'Mount: a weighted stand with a boom, reaching over from the audience side, above every stroke — never on a bar, a tube or a cord',
    mountClip: 'Mount: nothing is attached to the instrument',
    sheet: 'Use this sheet with a real xylophone. Get the player’s agreement first, and have the player stop while anything is being moved. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
    viewSide: 'Front view, from the audience,',
    viewTop: 'From above,',
  },
};

export const I09_LESSON: MalletLesson = {
  id: 'I09',
  labId: 'percussion',
  title: 'Xylophone',
  subtitle: 'Hard, bright bars: one mic above, off-axis, or a spaced or coincident pair',
  noun: { one: 'xylophone', many: 'xylophones' },
  model: XYLO_MODEL,
  micTypeIds: ['mlSdc', 'mlDynCard'],
  zones: XYLO_ZONES,
  pages,
  scenarios,
  symptoms,
  orderTasks: [
    setupOrder(W, { text: 'Hear the passage and mark its lowest and highest notes and the striking arc', early: 'Start with the player and the music.' }, { text: 'In an ensemble, listen to the main mics and decide what is missing', early: 'Get to know the instrument, the player and the music first.' }),
  ],
  setupTasks,
  predictions,
  orient: [
    { title: 'WHAT IT IS', text: 'A tuned percussion instrument of hard wooden (or synthetic) bars over tubes, laid out like a piano keyboard — higher and brighter than a marimba. Concert xylophones sound an octave above the written notes.', src: 'YMH-HUB-MX' },
    { title: 'WHERE YOU MEET IT', text: 'In the percussion section of orchestras, concert bands and pit bands, in percussion ensembles and on recordings.', src: 'LESSON-XYL' },
    { title: 'WHAT IT DOES IN THE MUSIC', text: 'Crisp, articulate lines and fast repeated notes that cut through an ensemble. The player chooses the mallets — within what the maker and the owner allow.', src: 'YMH-DECON' },
    { title: 'ITS SIZE', text: 'A common concert size covers three and a half octaves (sounding F4 to C8): 44 bars, all the same width, about 1.4 m long and 75 cm deep. A four-octave model is about 1.65 m. This lab draws both.', src: 'YMH-YX500' },
  ],
  sound: {
    stages: words.sound.stages.map((s) => ({ title: s.title, text: s.text })),
    attack: 'The bright start of each stroke — the hard mallet on the hard bar. A close mic hears more of this attack, and more of the bars nearest the mic. Too much attack sounds like a click rather than a pitch.',
    body: 'The short ring that follows: the bar and its tube. A higher or less direct view blends more bars and more of the room. Both are tendencies — instruments and rooms vary.',
    head: { diameterMm: L0.naturals[Math.floor(L0.naturals.length / 2)].L, rods: 0, label: 'one bar of the xylophone', strikeSrc: 'YMH-HUB-MX' },
  },
  setting: {
    items: [
      { id: 'xylo', label: 'the xylophone (and its player)', short: 'XYLOPHONE', note: 'The player stands behind it, facing the audience — as drawn on every page of this lesson.', prov: { kind: 'illustrative', reason: 'a typical section layout; no source gives positions' }, tag: 'THE SOURCE', scene: 'all' },
      { id: 'perc', label: 'other percussion', short: 'PERCUSSION', note: 'Drums and small instruments: a close mic hears them too.', prov: { kind: 'illustrative', reason: 'a typical section layout' }, tag: 'SPILL', scene: 'all' },
      { id: 'kit', label: 'a drum kit', short: 'DRUMS', note: 'A close mic can pick up as much drum bleed as xylophone. Aim the pattern’s rejection toward it where you can.', prov: { kind: 'illustrative', reason: 'a typical section layout' }, tag: 'SPILL', scene: 'all' },
      { id: 'front', label: 'a floor wedge in front of the xylophone', short: 'WEDGE', note: 'On the floor in front, facing the player, below the mic’s front: no pattern null reaches it. Keep its send only as high as needed.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'side', label: 'a side fill at stage left', short: 'SIDE FILL', note: 'On a stand at about head height beyond the low end — almost level with a mic above the bars: a null can face it.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'MONITOR', scene: 'stage' },
      { id: 'audience', label: 'the audience and the PA', short: 'AUDIENCE', note: 'Listen to the xylophone mics summed to mono from where the audience sits: a mono PA does not reproduce a hard left or right pan.', prov: { kind: 'illustrative', reason: 'a typical stage layout' }, tag: 'FEEDBACK PATH', scene: 'stage' },
      { id: 'room', label: 'the studio room', short: 'THE ROOM', note: 'A room pair farther away can add natural space if the room sounds good — but also room and outside noise.', prov: { kind: 'illustrative', reason: 'a generic room' }, tag: 'ROOM SOUND', scene: 'studio' },
    ],
    stage: 'LIVE: test at performance level with the nearby instruments playing and the monitors on. Aim the mic so that its pattern rejects the loudest nearby instruments, and move the mic in small steps.',
    studio: 'RECORDING: one overhead mic for a narrow range of notes, a pair for the whole keyboard, and a room mic as an option — checked in mono.',
  },
  diagnostic,
  practice: {
    task: 'Follow the maker’s mallet guidance, protect the bars and the player’s space, cover the played range, judge attack against pitch, and explain your choice of a studio setup and a live setup after you check them in mono and with the ensemble. With a real xylophone and the player’s agreement, you can try your setup, then fill in the OBSERVATION SHEET in the next step, Mixed review.',
    fields: [
      { id: 'range', label: 'Lowest and highest notes played, mallets used', kind: 'text' },
      { id: 'mics', label: 'Mics', kind: 'choice', choices: ['main pickup only', 'one mic', 'spaced pair', 'coincident pair', 'other'] },
      { id: 'zone', label: 'Starting position you tried', kind: 'text' },
      { id: 'height', label: 'Height above the bars, pattern, aim', kind: 'text' },
      { id: 'clear', label: 'Clearances checked (strokes, sightline)', kind: 'text' },
      { id: 'notes', label: 'What you heard (attack, pitch, spill — in words)', kind: 'text' },
    ],
  },
  unknowns: [
    ...FAMILY_UNKNOWNS,
    { text: 'Bar thickness (22 mm) — a drawing default; which sharps and flats have a tube on the three-and-a-half-octave model (drawn under every second one) — a drawing default for “only essential accidental resonators”.', dims: [] },
    { text: 'The off-axis band (60–90 cm from the middle of the keyboard, 35–55° from straight up, on the audience side) — a drawing default for the lesson’s “safe off-axis position”.', dims: [] },
    { text: 'The four-octave option’s low-end depth: two figures are printed for its two tables (90 and 68 cm); the 90 cm one is drawn.', dims: [] },
  ],
  live: { wedges: malletWedges({ frontZ: FRONT_Z, sideX: SIDE_X }) },
  accuracyDetail:
    'ABOUT THESE STARTING POINTS. After our research, here is where we suggest you begin — ideas and concepts to consider, not rules. Every xylophone, player, mallet and room is different: move the mic, experiment, and trust your ears and the room. The lab is silent and draws a simplified picture: a xylophone with bar and tube lengths worked out (the tubes as quarter wavelengths of the sounding notes at A = 442 Hz), a plain bar’s shapes, mic patterns and two-mic comb filtering as textbook shapes, and motion drawn larger so you can see it. Distances are rounded to about 5 mm and measured to the mic’s front. Place real mics with the player stopped.',
  copy,
  mallet: words,
};
