/**
 * E06 CHILDREN'S VOICES AND CHOIRS — the look and the pages: the shared
 * ensemble stage with the children drawn FROM ABOVE ONLY (SeatingArt never
 * draws a child in elevation — the engine's side view marks their area
 * instead), Lab 5's own MEET IT, STARTING SETUPS and Placement Studio with
 * the plan as the only view, and the shared pages in the lesson's words.
 * Suggested starting points; FULLY SILENT.
 */
import type { LessonArt } from '../../engine/scene/sceneTypes.ts';
import { ensembleLessonArt } from '../shared/ensemble/ensembleArt';
import { ENSEMBLE_STEP_COUNTS, makeEnsemblePages } from '../shared/ensemble/ensemblePages';
import { ARRAY_CARDS, ensembleHandSpec } from '../shared/ensemble/ensembleSpec';
import { AREA_L, E06_MODEL, E06_SEATS } from './geometry.ts';

const BASE = ensembleLessonArt({ choir: E06_SEATS.choir, feature: E06_SEATS.feature });

const SPEC = ensembleHandSpec({
  art: BASE,
  model: E06_MODEL,
  title: 'CHILDREN’S CHOIR',
  firstZone: 'cc.area',
  firstMic: 'arrCard',
  mic: {
    intro: 'A mic type (dynamic, condenser or ribbon) alone does not decide tone, spill or headroom: read the real mic’s specifications. For the choir, use directional condensers on stable stands, or one pair. For a featured child, try a stand mic, set by an adult, before you consider a handheld. Use a headset only if an authorized adult fits and checks it. Each condenser needs power, usually phantom.',
    mountLine: () => 'Mount: a stable stand with a wide base and a sandbag, set and moved only by a responsible adult with the group stopped; cables taped flat or under ramps; nothing hung over the children’s heads',
    extra: ARRAY_CARDS,
  },
  ctx: {
    pose: AREA_L,
    mic: 'arrCard',
    plan: { u0: -2900, u1: 500, v0: -1500, v1: 2300 },
    side: { u0: -2900, u1: 500, v0: -2700, v1: 300 },
    creditWedge: 'mon',
    looking: 'From above · the left area mic and a low floor monitor',
    prompt: 'The low monitor stays in front of the children, facing them, below the area mic. Turn the mic (AIM) or change its PATTERN until its rejection faces the monitor — and keep the mic’s front on the children’s mouths.',
    label: 'the children’s choir with a cardioid area mic in front of its left half,',
    learn: [
      { title: 'LIVE', text: 'Begin with the fewest open choir mics, in front, a little above the mouths, aimed at the group. Keep monitors low in level, placed where the mics reject them most, carrying little or none of the choir mics, and never pointed into an open choir mic. Mute and unmute to compare the natural choir with the reinforced one.' },
      { title: 'A RECORDING', text: 'One pair or a carefully placed area mic first — not a close mic on every child; several short takes; spots only for a section the pair cannot carry.' },
      { title: 'THEIR HEARING', text: 'Measure the level at the children’s positions, and lower it at the source first. Keep soundchecks quiet and short. A child who cannot hear instructions is often a sign that the sound is too loud.' },
    ],
  },
  two: {
    A: { zone: 'cc.pair', mic: 'arrCard' },
    B: { zone: 'cc.solo', mic: 'vocDynCard' },
    names: { A: 'MAIN PAIR', B: 'SOLO MIC' },
    looking: 'Two mics · A the choir’s pair, B the featured child’s stand mic',
    prompt: 'Flip MIC B POLARITY both ways, then move a mic. Then change SOURCE: the sound of the soloist and of each section has its own delay between the two mics.',
    label: 'The children’s choir from above with the pair (A) and the soloist’s stand mic (B)',
    warn: 'This simplified graph shows one point source and straight paths, with no room reflections. Judge the soloist with both mics by ear, in mono, against each mic alone.',
    learn: [
      'The delay comes from the path difference (how much farther the soloist’s sound travels to one mic than to the other), not from the distance between the mics. 1 m of path difference is about 2.9 ms.',
      'Balance the soloist with her own mic’s level; keep the pair for the choir. A polarity flip tests how these two mics combine. A delay is something to try and judge by ear.',
    ],
  },
  practice: {
    orderNote: 'Put the steps for miking a children’s choir in order. If you tap a step too early, you are told why it has to wait.',
    gainId: 'cc.prac.gain',
    secondId: 'cc.prac.3',
    mixIds: ['cc.nom', 'cc.31why', 'cc.ring'],
    mixIntro: 'Three cards from earlier modules, mixed: open mics and the margin, what 3:1 does, and the first ring.',
    sheetNote: 'Use this sheet with a real choir. Get the responsible adults’ and the venue’s agreement first. Record no child’s name or image. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
  },
  words: {
    placeBadge: 'Blue = suggested starting points · from above only · pinch to zoom',
    clearance: 'Clearance comes first: the children’s feet, the way out, the cable routes — and nothing over their heads. Stop the group before moving any stand.',
    cardioidTried: 'What you just saw: a cardioid rejects the most sound from directly behind it. An area mic aimed at the children turns its back toward the hall — turn it, or try a tighter pattern, until its rejection faces the low monitor.',
    sourceNote: 'What you just saw: a voice reaches the two mics at different times. When the two mics are summed, the delayed copy cancels at each frequency where it is half a period late, or 1½, 2½ … periods late. Those frequencies are the comb-filter notches. Flipping polarity turns the signal upside down. The notches and peaks swap places, but the delay stays.',
  },
});

export const E06_ART: LessonArt = { ...BASE, pages: makeEnsemblePages(SPEC), stepCounts: ENSEMBLE_STEP_COUNTS };
