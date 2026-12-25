/**
 * E05 CHOIRS — the look and the pages: the shared ensemble stage with the
 * choir on its risers and a chamber choir on an arc (seatingVoices.ts), Lab
 * 5's own MEET IT, STARTING SETUPS and Placement Studio, and the shared
 * pages in the choir's words. Suggested starting points; FULLY SILENT.
 */
import type { LessonArt } from '../../engine/scene/sceneTypes.ts';
import { ensembleLessonArt } from '../shared/ensemble/ensembleArt';
import { ENSEMBLE_STEP_COUNTS, makeEnsemblePages } from '../shared/ensemble/ensemblePages';
import { ARRAY_CARDS, ensembleHandSpec } from '../shared/ensemble/ensembleSpec';
import { AREA_L, E05_MODEL, E05_SEATS } from './geometry.ts';

const BASE = ensembleLessonArt({ risers: E05_SEATS.risers, arc: E05_SEATS.arc });

const SPEC = ensembleHandSpec({
  art: BASE,
  model: E05_MODEL,
  title: 'CHOIR',
  firstZone: 'ch.live',
  firstMic: 'arrCard',
  mic: {
    intro: 'A mic type (dynamic, condenser or ribbon) alone does not decide tone, spill or headroom: read the real mic’s specifications. Area mics: directional condensers on tall stands, a tighter pattern where the PA is loud. A main pair: matched cardioids (X/Y, the 17 cm pair) or omnis in a fine, quiet room; a figure-8 for an M/S Side. The condensers need phantom power; if the figure-8 is a ribbon, check its manual before you switch phantom on.',
    mountLine: () => 'Mount: a tall stand with a wide base, clear of the risers’ edges, the singers’ feet and their sightlines to the conductor; hanging a mic is a job for the venue only, and a hung mic goes in front of the mouths — never over the heads',
    extra: ARRAY_CARDS,
  },
  ctx: {
    pose: AREA_L,
    mic: 'arrCard',
    plan: { u0: -3200, u1: 600, v0: -2300, v1: 2600 },
    side: { u0: -3200, u1: 600, v0: -3300, v1: 300 },
    creditWedge: 'mon',
    looking: 'From the hall · the left area mic and a floor monitor',
    prompt: 'The floor monitor stays in front of the choir, facing the singers, below the area mic. Tilt the mic (AIM) or change its PATTERN until its rejection faces the monitor — and keep the mic’s front on the middle rows.',
    label: 'the choir on risers with a cardioid area mic in front of its left half,',
    learn: [
      { title: 'LIVE', text: 'Begin with the fewest open choir mics that cover the group, in front and a little above, aimed at the singers. Keep monitors quiet, and place them where the mics’ real polar plots show the most rejection. Send little or none of the choir mics to the choir’s monitor. Mute and unmute to compare the natural choir with the reinforced one.' },
      { title: 'A RECORDING', text: 'Begin with the simplest stereo setup that works, move it in small steps and judge it on loudspeakers. Add spots only where the pair cannot carry a section, and ambience mics only if the room needs them.' },
      { title: 'A SMALL ROOM', text: 'A small or lively room may need little or no reinforcement: a choir that already fills the room needs less PA than you might expect.' },
    ],
  },
  two: {
    A: { zone: 'ch.pair', mic: 'arrCard' },
    B: { zone: 'ch.spot', mic: 'arrCard' },
    names: { A: 'MAIN PAIR', B: 'SOPRANO SPOT' },
    looking: 'Two mics · A the main pair’s center, B the soprano spot',
    prompt: 'Flip MIC B POLARITY both ways, then move a mic. Then change SOURCE: the sound of each section has its own delay between the two mics.',
    label: 'The choir on risers with the main pair (A) and a soprano spot (B)',
    warn: 'This simplified graph shows one point source and straight paths, with no room reflections. A section is many singers at different distances, so one delay never suits them all — judge by ear, in mono, against the pair alone.',
    learn: [
      'The delay comes from the path difference (how much farther the section’s sound travels to one mic than to the other), not from the distance between the mics. 1 m of path difference is about 2.9 ms.',
      'Compare the pair alone, the spot alone and both. Try the spot’s level, placement or angle first; keep it low and panned where the pair places the section.',
    ],
  },
  practice: {
    orderNote: 'Put the steps for live choir mics in order. If you tap a step too early, you see why it can’t come yet.',
    gainId: 'ch.prac.gain',
    secondId: 'ch.prac.3',
    mixIds: ['ch.nom', 'ch.31why', 'ch.ring'],
    mixIntro: 'Three cards from earlier modules, mixed: open mics and the margin, what 3:1 does, and the first ring.',
    sheetNote: 'Use this sheet with a real choir. Get the director’s and the venue’s agreement first. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
  },
  words: {
    placeBadge: 'Blue = suggested starting points · gray dashes = the singers’ space · pinch to zoom',
    clearance: 'Clearance comes first: the risers’ edges, the singers’ feet and their way on and off, the sightlines to the conductor. Nothing hangs over the singers.',
    cardioidTried: 'What you just saw: a cardioid rejects the most sound from directly behind it. An area mic aimed down at the choir turns its back up and toward the hall — a floor monitor below it sits off that axis, so tilt the mic or try a tighter pattern.',
    sourceNote: 'What you just saw: a section reaches the two mics at different times. When the two mics are summed, the delayed copy cancels at each frequency where it is half a period late, or 1½, 2½ … periods late. Those frequencies are the comb-filter notches. Flipping polarity turns the signal upside down. The notches and peaks swap places, but the delay stays. Change the SOURCE: each section gives its own delay.',
  },
});

export const E05_ART: LessonArt = { ...BASE, pages: makeEnsemblePages(SPEC), stepCounts: ENSEMBLE_STEP_COUNTS };
