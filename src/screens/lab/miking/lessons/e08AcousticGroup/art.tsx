/**
 * E08 ACOUSTIC DUOS AND SMALL GROUPS — the look and the pages: the shared
 * ensemble stage with a seated duo and a folk trio on one arc, Lab 5's own
 * MEET IT, STARTING SETUPS (the equal-distance ring, the 3:1 readout) and
 * the pair's Placement Studio, and the shared pages in the group's words.
 * Suggested starting points; FULLY SILENT.
 */
import type { LessonArt } from '../../engine/scene/sceneTypes.ts';
import { ensembleLessonArt } from '../shared/ensemble/ensembleArt';
import { ENSEMBLE_STEP_COUNTS, makeEnsemblePages } from '../shared/ensemble/ensemblePages';
import { ARRAY_CARDS, ensembleHandSpec, STAGE_PLOT_AXES } from '../shared/ensemble/ensembleSpec';
import { aimOf } from '../shared/ensemble/frameS.ts';
import { E08_MODEL, E08_SEATS, GUITAR_MIC } from './geometry.ts';

const BASE = ensembleLessonArt({ duo: E08_SEATS.duo, trio: E08_SEATS.trio });
const G = GUITAR_MIC.own;

const SPEC = ensembleHandSpec({
  art: BASE,
  model: E08_MODEL,
  title: 'ACOUSTIC GROUP',
  firstZone: 'ac.main',
  firstMic: 'arrCard',
  axes: STAGE_PLOT_AXES,
  aimWords: { az: 'Swing the front left or right (seen from above).', el: 'Tilt the front up or down (seen from the front).' },
  mic: {
    intro: 'A mic type (dynamic, condenser or ribbon) alone does not decide tone, spill or headroom: read the real mic’s specifications. For the group, start with a matched cardioid pair (X/Y or the 17 cm pair), or omnis in a quiet room worth hearing. For spots, consider small condensers whose off-axis sound is still acceptable. Condensers need power, usually phantom; every stand needs a stable base.',
    mountLine: () => 'Mount: a stand or boom with a stable base, clear of the bows, the hands, the cases and the walkways',
    extra: ARRAY_CARDS,
  },
  ctx: {
    pose: { p: GUITAR_MIC.p, ...aimOf(GUITAR_MIC.aim) },
    mic: 'sdcCard',
    plan: { u0: G.x - 1200, u1: G.x + 1600, v0: G.z - 900, v1: G.z + 1700 },
    side: { u0: G.x - 1200, u1: G.x + 1600, v0: -1800, v1: 200 },
    creditWedge: 'ag',
    looking: 'From above · the guitar spot and the guitarist’s wedge',
    prompt: 'The wedge stays on the floor in front of the guitarist, facing back at them. Turn the guitar spot (AIM) or change its PATTERN until the mic’s rejection faces the wedge — and keep the mic’s front on the 12th fret.',
    label: 'the seated guitarist with a cardioid spot near the 12th fret,',
    learn: [
      { title: 'LIVE', text: 'Stable gain before feedback comes first: use close directional mics, pickups or DIs where they help. Use a stereo pair only when the PA is stereo, the group is small and the pair is close enough. Turn the monitors and the stage level down before any feedback suppression.' },
      { title: 'A RECORDING', text: 'Start with the simplest pair that does the job and move it in small steps. Reseat the players before you use EQ, and add spots one at a time, each for a clear reason.' },
      { title: 'A SMALL ROOM', text: 'Less reinforcement may sound more natural than trying to amplify every source.' },
    ],
  },
  two: {
    A: { zone: 'ac.main', mic: 'arrCard' },
    B: { zone: 'ac.ag', mic: 'sdcCard' },
    names: { A: 'MAIN PAIR', B: 'GUITAR SPOT' },
    looking: 'Two mics · A the main pair’s center, B the guitar spot',
    prompt: 'Flip MIC B POLARITY both ways, then move a mic. Then change SOURCE: each player’s sound has its own delay between the two mics.',
    label: 'The group with the main pair (A) and a guitar spot (B)',
    warn: 'This simplified graph shows one point source and straight paths, with no room reflections. Real instruments are large sources, so one delay never suits them all. Judge by ear, in mono, and compare with the version that has no added delay.',
    learn: [
      'The delay comes from the path difference (how much farther the player’s sound travels to one mic than to the other), not from the distance between the mics. 1 m of path difference is about 2.9 ms.',
      'Keep the pair as the reference and listen for the image drifting as the spot comes up. Do not assume a polarity switch or a delay fixes poor mic placement.',
    ],
  },
  practice: {
    orderNote: 'A small-group recording, as a sequence: put the steps in order. If you tap a step too early, you are told why it has to wait.',
    gainId: 'ac.prac.gain',
    secondId: 'ac.prac.3',
    mixIds: ['ac.hole', 'ac.prac.4'],
    mixIntro: 'Two cards from earlier modules, mixed: a spaced pair that loses its middle, and what to do when 3:1 will not fit.',
    sheetNote: 'Use this sheet with a real group. Get the players’ agreement first. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
  },
  words: {
    placeBadge: 'Blue = suggested starting points · white dots = the players’ distances to the pair, from above · pinch to zoom',
    clearance: 'Clearance comes first: the bows, the picking hands, the cases, the players’ feet and the walkways.',
    cardioidTried: 'What you just saw: a cardioid rejects the most sound from directly behind it. A guitar spot aimed back at the 12th fret turns its back toward the audience — the wedge, on the floor in front, sits low behind it.',
    sourceNote: 'What you just saw: a player’s sound reaches the two mics at different times. When the two mics are summed, the late copy cancels at each frequency where it is half a period late, or 1½, 2½ … periods late. Those frequencies are the comb-filter notches. Flipping polarity turns the signal upside down. The notches and peaks swap places, but the delay stays. Change the SOURCE: each player gives its own delay.',
  },
});

export const E08_ART: LessonArt = { ...BASE, pages: makeEnsemblePages(SPEC), stepCounts: ENSEMBLE_STEP_COUNTS };
