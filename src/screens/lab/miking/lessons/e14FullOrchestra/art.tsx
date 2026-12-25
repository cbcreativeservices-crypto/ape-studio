/**
 * E14 FULL ORCHESTRA — the look and the pages: the shared ensemble stage
 * (shared/ensemble/) in the orchestra's two seatings, Lab 5's own MEET IT,
 * STARTING SETUPS and array Placement Studio, and the shared pages
 * (microphones, studio or live, two mics, troubleshoot, practice) in the
 * orchestra's words. Suggested starting points; no sources on screen;
 * FULLY SILENT; nothing moves by itself.
 */
import type { LessonArt } from '../../engine/scene/sceneTypes.ts';
import { ensembleLessonArt } from '../shared/ensemble/ensembleArt';
import { ENSEMBLE_STEP_COUNTS, makeEnsemblePages } from '../shared/ensemble/ensemblePages';
import { ARRAY_CARDS, ensembleHandSpec } from '../shared/ensemble/ensembleSpec';
import { E14_MODEL, E14_SEATS, VC_AM } from './geometry.ts';

const BASE = ensembleLessonArt({ american: E14_SEATS.american, german: E14_SEATS.german });

const SPEC = ensembleHandSpec({
  art: BASE,
  model: E14_MODEL,
  title: 'FULL ORCHESTRA',
  firstZone: 'orch.main',
  firstMic: 'arrOmni',
  mic: {
    intro: 'No brand and no special “orchestra mic” is required. Choose by what the job needs: omnis for a spaced pair, a tree and outriggers; matched cardioids for X/Y and the 17 cm pair, and for supports; a figure-8 for the Side of an M/S pair. Each needs phantom power, a tall stand and room to stay clear of the players.',
    mountLine: () => 'Mount: a tall stand with a wide base, or a boom stand behind the podium — clear of the players, the conductor and the walkways; anything hung overhead is a job for the venue only',
    extra: ARRAY_CARDS,
  },
  ctx: {
    pose: VC_AM.pose,
    mic: 'arrCard',
    plan: { u0: 300, u1: 4900, v0: -1600, v1: 3300 },
    side: { u0: 300, u1: 4900, v0: -3000, v1: 300 },
    creditWedge: 'fill',
    looking: 'From above · the cello support and a side-fill monitor',
    prompt: 'The side-fill monitor stays at the front right, facing the players. Turn the support (AIM) or change its PATTERN until its rejection faces the monitor — and keep the mic’s front on the cellos.',
    label: 'the orchestra’s front right with a cardioid support over the cellos,',
    learn: [
      { title: 'A HALL RECORDING', text: 'Capture one complete picture from the main pair or tree. Add a support only after you hear something missing that you can name. Set gain on the loudest tutti (full ensemble); record every channel separately when you can, with a channel map.' },
      { title: 'A BROADCAST', text: 'The same main perspective, with supports for the close-ups on their own channels, and room or audience mics judged against the main image. Cameras need clear sightlines, so place stands out of their view.' },
      { title: 'LIVE REINFORCEMENT', text: 'First ask whether the orchestra needs it at all. If it does, use closer mics on the sections or soloists, keep fewer mics open, and aim each one with the loudspeakers and monitors in mind. Keep the distant pair out of the PA, and build from the sound already in the room.' },
    ],
  },
  two: {
    A: { zone: 'orch.main', mic: 'arrOmni' },
    B: { zone: 'sup.ww', mic: 'arrCard' },
    names: { A: 'MAIN PAIR', B: 'WOODWIND SUPPORT' },
    looking: 'Two mics · A the main pair’s center, B a support over the woodwinds',
    prompt: 'Flip MIC B POLARITY both ways, then move a mic. Then change SOURCE: the sound of each section has its own delay between the two mics.',
    label: 'The orchestra with the main pair (A) and a woodwind support (B)',
    warn: 'This simplified graph shows one point source and straight paths, with no hall reflections. A real section is many players at different distances, so no single delay suits them all. Judge by ear, in mono, and compare with the version that has no added delay.',
    learn: [
      'A support close to its players hears them first; the main pair hears them later, by about 2.9 ms for every meter of extra path. When the two mics are summed, the early copy can change the depth and the color of that section.',
      'Lower the support first; compare the main pair alone, the support alone, and both together. A delay is something to try and judge by ear, for one clear need. Consider it where the main pair and a support are more than about 4 m apart, but never set it blindly from distance alone.',
    ],
  },
  practice: {
    orderNote: 'Put these steps in order to set up a main pair for an orchestra recording. If you tap a step too early, you are told why it has to wait.',
    gainId: 'orc.prac.gain',
    secondId: 'orc.prac.3',
    mixIds: ['orc.hole', 'orc.tree', 'orc.need'],
    mixIntro: 'Three cards from earlier modules, mixed: a spaced pair’s center, a tree’s center mic, and when to add a support mic.',
    sheetNote: 'Use this sheet with a real orchestra. Get the players’, the conductor’s and the venue’s agreement first. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
  },
  words: {
    placeBadge: 'Blue = suggested starting points · gray dashes = the players and the conductor’s space · pinch to zoom',
    clearance: 'Clearance comes first: the conductor’s sightlines, the bows, the slides, the music stands, the walkways and the exits. Anything hung overhead or reaching over the players is a job for the venue only, with a qualified rigger.',
    cardioidTried: 'What you just saw: a cardioid rejects the most sound from directly behind it. A support aimed down at its players turns its back up and toward the hall — a floor monitor below it is not directly behind the mic, so turn or tilt the mic, or try a tighter pattern.',
    sourceNote: 'What you just saw: sound reaches the two mics at different times. When the two mics are summed, the delayed copy cancels at each frequency where it is half a period late, or 1½, 2½ … periods late. Those frequencies are the comb-filter notches. Flipping polarity turns the signal upside down. The notches and peaks swap places, but the delay stays. Change the SOURCE: each section gives its own delay.',
  },
});

export const E14_ART: LessonArt = { ...BASE, pages: makeEnsemblePages(SPEC), stepCounts: ENSEMBLE_STEP_COUNTS };
