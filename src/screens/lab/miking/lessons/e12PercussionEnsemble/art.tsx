/**
 * E12 PERCUSSION ENSEMBLES — the look and the pages: the shared ensemble
 * stage with three stations and two rows, Lab 5's own MEET IT, STARTING
 * SETUPS and Placement Studio, and the shared pages in the group's words.
 * Suggested starting points; FULLY SILENT.
 */
import type { LessonArt } from '../../engine/scene/sceneTypes.ts';
import { Body, Card, Point } from '../../engine/kit';
import { ensembleLessonArt } from '../shared/ensemble/ensembleArt';
import { ENSEMBLE_STEP_COUNTS, makeEnsemblePages } from '../shared/ensemble/ensemblePages';
import { ARRAY_CARDS, ensembleHandSpec } from '../shared/ensemble/ensembleSpec';
import { E12_MODEL, E12_SEATS, TR_CG } from './geometry.ts';

const BASE = ensembleLessonArt({ trio: E12_SEATS.trio, large: E12_SEATS.large });

const PERC_CARDS = (
  <>
    <Card>
      <Point title="ONE MAIN MIC">Good for a simple mono recording, or for a compact group that already sounds balanced: every essential instrument must stay audible.</Point>
      <Point title="A COMPACT DYNAMIC OVER THE DRUMS">One mic between two hand drums, just above the heads, aimed down. It puts every stroke of both drums on one channel, and it is a robust choice for a loud stage.</Point>
      <Point title="SMALL CONDENSERS OVER THE BARS">One about 10–15 cm over the bars favors the notes nearest it; a pair higher up, spaced or angled, evens out the low, middle and high notes.</Point>
      <Point title="AREA MICS">These cover the stations a player moves between. Check the coverage through every instrument change, and check how much the areas overlap.</Point>
    </Card>
    <Body>Check every device for overload on the strongest accent: the mic, any adapter or transmitter, the preamp and the converter. Sensitivity is how much output a mic gives, not how well it rejects other sounds. The pattern, distance and aim decide the spill.</Body>
    {ARRAY_CARDS}
  </>
);

const SPEC = ensembleHandSpec({
  art: BASE,
  model: E12_MODEL,
  title: 'PERCUSSION',
  firstZone: 'pc.main',
  firstMic: 'arrCard',
  mic: {
    intro: 'Choose the mic setup to suit the musical balance and the level the audience needs: one main mic, a main pair, area mics, close supports — or a combination. Follow each device’s own specifications; dynamics and condensers do not all overload the same way.',
    mountLine: () => 'Mount: suitably rated stands with stable bases, clear of the players’ paths, pedals, sticks and instrument changes; overhead hardware out of reach; nothing touching a bar or blocking a resonator',
    extra: PERC_CARDS,
  },
  ctx: {
    pose: TR_CG.spot.pose,
    mic: 'hdDynCard',
    plan: { u0: -2800, u1: -200, v0: -2000, v1: 1000 },
    side: { u0: -800, u1: 2400, v0: -1800, v1: 300 },
    creditWedge: 'mon',
    looking: 'From above · the conga mic and a floor wedge',
    prompt: 'The floor wedge stays in front of the congas, facing the player. Turn the conga mic (AIM) or change its PATTERN until its rejection faces the wedge — and keep the mic’s front on the heads.',
    label: 'the stations with a dynamic mic over the congas,',
    learn: [
      { title: 'LIVE SOUND', text: 'Find what already reaches the audience; reinforce missing detail or balance. On a quiet stage, main or area mics may be enough. With loud monitors or a band, use closer directional mics. Lower the gain at once if ringing starts.' },
      { title: 'A RECORDING', text: 'In a quiet room the main array may give the whole sound; if it does not, bring spot mics (supports) up from silence until the part you need is clear. Use room mics only when the room’s decay helps. If you want a dry sound with each part processed separately, set that goal first.' },
      { title: 'BOTH AT ONCE', text: 'Label each mic by the station or area it serves, with its routing. Write clear mute or scene instructions that keep the piece’s ringing tails and overlaps.' },
    ],
  },
  two: {
    A: { zone: 'pc.main', mic: 'arrCard' },
    B: { zone: 'pc.conga', mic: 'hdDynCard' },
    names: { A: 'MAIN PAIR', B: 'CONGA MIC' },
    looking: 'Two mics · A the main pair’s center, B the conga mic',
    prompt: 'Flip MIC B POLARITY both ways, then move a mic. Then change SOURCE: the sound of each instrument has its own delay between the two mics.',
    label: 'The stations with the main pair (A) and a conga mic (B)',
    warn: 'This simplified graph shows one point source and straight paths, with no room reflections. Every instrument and reflection has its own path difference, so one delay never suits them all. Judge by ear, in mono, and compare with the version that has no added delay.',
    learn: [
      'Sound travels at about 343 m/s, so 1 m of path difference is about 2.9 ms (1 ÷ 343 s). This is a rough estimate, not a delay setting.',
      'Compare the main pickup alone, each support and the combination. Change position, angle or support level first; flipping the polarity changes the sign, not when the sound arrives.',
    ],
  },
  practice: {
    orderNote: 'A percussion setup, as a sequence: put the steps in order. If you tap a step too early, you are told why it has to wait.',
    gainId: 'pe.prac.gain',
    secondId: 'pe.prac.3',
    mixIds: ['pe.need', 'pe.hole', 'pe.mix.1'],
    mixIntro: 'Three cards mixed from earlier modules: when to add a support, a spaced pair spread too wide, and what a more sensitive mic does and does not change.',
    sheetNote: 'Use this sheet with a real group. Get the players’ and the venue’s agreement first. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
  },
  words: {
    placeBadge: 'Blue = suggested starting points · gray dashes = the players’ space · pinch to zoom',
    clearance: 'Clearance comes first: the players’ paths, sticks and mallets, pedals and instrument changes; nothing on a bar or over a resonator opening.',
    cardioidTried: 'What you just saw: a cardioid rejects the most sound from directly behind it. A mic aimed down at the heads turns its back up and away — a floor wedge sits lower than where the back points, so angle the mic in from the wedge side, or try a tighter pattern.',
    sourceNote: 'What you just saw: sound reaches the two mics at different times. When the two mics are summed, the delayed copy cancels at each frequency where it is half a period late, or 1½, 2½ … periods late. Those frequencies are the comb-filter notches. Flipping polarity turns the signal upside down. The notches and peaks swap places, but the delay stays. Change the SOURCE: each instrument gives its own delay.',
  },
});

export const E12_ART: LessonArt = { ...BASE, pages: makeEnsemblePages(SPEC), stepCounts: ENSEMBLE_STEP_COUNTS };
