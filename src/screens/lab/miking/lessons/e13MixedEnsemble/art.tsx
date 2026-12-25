/**
 * E13 MIXED CLASSICAL ENSEMBLES — the look and the pages: the shared
 * ensemble stage in a chamber group and an orchestra, Lab 5's own MEET IT,
 * STARTING SETUPS and array Placement Studio, and the shared pages in the
 * ensemble's words. Suggested starting points; FULLY SILENT.
 */
import type { LessonArt } from '../../engine/scene/sceneTypes.ts';
import { ensembleLessonArt } from '../shared/ensemble/ensembleArt';
import { ENSEMBLE_STEP_COUNTS, makeEnsemblePages } from '../shared/ensemble/ensemblePages';
import { ARRAY_CARDS, ensembleHandSpec } from '../shared/ensemble/ensembleSpec';
import { CH_VC, E13_MODEL, E13_SEATS } from './geometry.ts';

const BASE = ensembleLessonArt({ chamber: E13_SEATS.chamber, orchestra: E13_SEATS.orchestra });

const SPEC = ensembleHandSpec({
  art: BASE,
  model: E13_MODEL,
  title: 'MIXED ENSEMBLE',
  firstZone: 'ch.main',
  firstMic: 'arrCard',
  mic: {
    intro: 'A mic type (dynamic, condenser or ribbon) alone does not decide tone, spill or headroom: read the real mic’s specifications. For the main array, try matched cardioids (X/Y, the 17 cm pair) or omnis (a spaced pair, a tree). Use a figure-8 for an M/S Side, and cardioids for supports and spots. The condensers here need phantom power; if the Side mic is a ribbon, check its manual first. Each needs a stable stand.',
    mountLine: () => 'Mount: a tall stand with a wide base, clear of the players, their bows, slides and pedals; anything suspended is a job for the venue only, on its rated rigging',
    extra: ARRAY_CARDS,
  },
  ctx: {
    pose: CH_VC,
    mic: 'arrCard',
    plan: { u0: -1800, u1: 2800, v0: -1600, v1: 2800 },
    side: { u0: -1800, u1: 2800, v0: -2400, v1: 300 },
    creditWedge: 'mon',
    looking: 'From above · the cello spot and a floor monitor',
    prompt: 'The floor monitor stays in front of the group, facing the players. Turn the cello spot (AIM) or change its PATTERN until the monitor sits where the mic hears least — and keep the mic’s front pointed at the cello.',
    label: 'the chamber group with a cardioid spot on the cello,',
    learn: [
      { title: 'A RECORDING', text: 'Build the sound with one main array first; add as few supports as you can (in this lab, at most two at first), each for a clear reason; add ambience later. Keep the raw channels, and note the mic positions and angles for the mix.' },
      { title: 'REINFORCEMENT', text: 'Find what already reaches the audience. Use close, directional support where it is needed, and keep fewer mics open. Use each mic’s real polar diagram to place the monitors, and set them at the level the players need. A beautiful distant array may be wrong for the PA.' },
      { title: 'BOTH AT ONCE', text: 'Give every mic a role: capture, PA, or both. A recording pair need not feed the PA; a shared preamp’s gain reaches every feed on it — agree on who controls gain and phantom power.' },
    ],
  },
  two: {
    A: { zone: 'ch.main', mic: 'arrCard' },
    B: { zone: 'ch.spot', mic: 'arrCard' },
    names: { A: 'MAIN PAIR', B: 'CELLO SPOT' },
    looking: 'Two mics · A the main pair’s center, B the cello spot',
    prompt: 'Flip MIC B POLARITY both ways, then move a mic. Then change SOURCE: each player’s sound has its own delay between the two mics.',
    label: 'The chamber group with the main pair (A) and a cello spot (B)',
    warn: 'This simplified graph shows one point source and straight paths, with no room reflections. Real players are large sources at different distances, so one delay never suits them all. Judge by ear, in mono, and compare with the version that has no added delay.',
    learn: [
      'The delay comes from the path difference (how much farther the player’s sound travels to one mic than to the other), not from the distance between the mics. 1 m of path difference is about 2.9 ms.',
      'Compare the main pair alone, the spot alone, and both together. Try the spot’s level, placement or angle first. A polarity flip only tests how the two mics add together. A delay set for one room is not a fixed recipe: try it on several notes and dynamics, and keep the channels without the delay too.',
    ],
  },
  practice: {
    orderNote: 'Put the steps for setting up a mixed ensemble’s main array in order. If you tap a step too early, you are told why it has to wait.',
    gainId: 'mix.prac.gain',
    secondId: 'mix.prac.3',
    mixIds: ['mix.hole', 'mix.tree', 'mix.need'],
    mixIntro: 'Three cards from earlier modules, mixed: a spaced pair’s center, a tree’s center mic, and when a support is worth adding.',
    sheetNote: 'Use this sheet with a real ensemble. Get the players’ and the venue’s agreement first. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
  },
  words: {
    placeBadge: 'Blue = suggested starting points · gray dashes = the players’ space · pinch to zoom',
    clearance: 'Clearance comes first: the players’ sightlines, breathing, bowing, slides, pedals and the way in and out. Anything suspended is a job for the venue’s qualified personnel only.',
    cardioidTried: 'What you just saw: a cardioid rejects the most sound from directly behind it. A spot aimed down at the cello turns its back up and toward the hall — a floor monitor below it is not directly behind the mic, so turn or tilt the mic, or try a tighter pattern.',
    sourceNote: 'What you just saw: sound reaches the two mics at different times. When the two mics are summed, the delayed copy cancels at each frequency where it is half a period late, or 1½, 2½ … periods late. Those frequencies are the comb-filter notches. Flipping polarity turns the signal upside down. The notches and peaks swap places, but the delay stays. Change the SOURCE: each player gives its own delay.',
  },
});

export const E13_ART: LessonArt = { ...BASE, pages: makeEnsemblePages(SPEC), stepCounts: ENSEMBLE_STEP_COUNTS };
