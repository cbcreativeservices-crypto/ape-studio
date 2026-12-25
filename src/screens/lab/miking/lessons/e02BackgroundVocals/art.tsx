/**
 * E02 BACKGROUND AND HARMONY VOCALS — the look and the pages: the shared
 * ensemble stage with standing singers (seatingVoices.ts: a row on a stage,
 * an arc round one mic, a studio circle), Lab 5's own MEET IT, STARTING
 * SETUPS and Placement Studio (the shared mic moved like an array), and the
 * shared pages in the backing group's words. Suggested starting points;
 * FULLY SILENT.
 */
import type { LessonArt } from '../../engine/scene/sceneTypes.ts';
import { ensembleLessonArt } from '../shared/ensemble/ensembleArt';
import { ENSEMBLE_STEP_COUNTS, makeEnsemblePages } from '../shared/ensemble/ensemblePages';
import { ensembleHandSpec } from '../shared/ensemble/ensembleSpec';
import { E02_MODEL, E02_SEATS, E02_ZONES } from './geometry.ts';

const BASE = ensembleLessonArt({ live: E02_SEATS.live, shared: E02_SEATS.shared, studio: E02_SEATS.studio });
const HAND = E02_ZONES.find((z) => z.id === 'bv.hand')!;

const SPEC = ensembleHandSpec({
  art: BASE,
  model: E02_MODEL,
  title: 'BACKING VOCALS',
  firstZone: 'bv.hand',
  firstMic: 'vocDynCard',
  mic: {
    intro: 'A mic type (dynamic, condenser or ribbon) alone does not decide tone, spill or headroom: read the real mic’s specifications. Live, try a handheld vocal dynamic for each part: a cardioid, or a supercardioid beside loud drums. For a group sharing one mic, try a large condenser with a pattern switch: cardioid for an arc, omni for a circle. Matching mics does not match voices.',
    mountLine: () => 'Mount: a stand with a boom and a heavy base, clear of the singers’ feet, faces and moves; the cable kept out of the singers’ path',
  },
  ctx: {
    pose: HAND.start,
    mic: 'vocDynCard',
    plan: { u0: -1000, u1: 1000, v0: -900, v1: 1400 },
    side: { u0: -1100, u1: 1100, v0: -2050, v1: 250 },
    creditWedge: 'wedge',
    looking: 'The middle singer’s handheld and the wedge in front of them',
    prompt: 'The wedge stays on the floor in front of the singer, facing back at them. Aim the handheld (AIM) or change its PATTERN until its rejection faces the wedge — and keep the mic’s front on the mouth.',
    label: 'the middle backing singer with a handheld about 6 cm from the lips;',
    learn: [
      { title: 'LIVE', text: 'You need enough voice over the band, with margin before feedback. Use close, directional, matched handhelds, 3:1 apart. Put each wedge where the mic rejects most, and keep as few mics open as you can. Mute and unmute to hear what the group gives without the PA.' },
      { title: 'THE STUDIO', text: 'Record a matched, repeatable stack, with the same mic, distance, screen and position for each part. You can also use one shared mic, or a circle around one omni, in a quiet, flattering room. A double is a separate take of the same part; recording one take with a stereo pair does not make a double.' },
      { title: 'MOVING SINGERS', text: 'Rehearse shared-mic moves and handoffs; most crews mute a handheld before it is passed. A headset keeps the distance steady for a singer who must move. Check each headset’s position and windscreen, and each singer’s monitor.' },
    ],
  },
  two: {
    A: { zone: 'bv.hand', mic: 'vocDynCard' },
    B: { zone: 'bv.hand2', mic: 'vocDynCard' },
    names: { A: 'MIDDLE SINGER’S MIC', B: 'HIGH SINGER’S MIC' },
    looking: 'Two mics · A the middle singer’s handheld, B the high singer’s',
    prompt: 'Flip MIC B POLARITY both ways, then move a mic. Then change SOURCE: each singer’s voice reaches their own mic first and the other mic later.',
    label: 'Two backing singers, each with a handheld: A the middle singer’s, B the high singer’s',
    warn: 'This simplified graph shows one point source and straight paths, with no room reflections. Real voices move and turn: listen to each mic alone, then the sum in mono.',
    learn: [
      'Each singer’s voice reaches their own mic first, and the neighbor’s mic later and quieter. The delay comes from the path difference: how much farther the voice travels to the second mic. 1 m of path difference is about 2.9 ms.',
      'Spaced 3:1 or more, the neighbor’s copy is quiet and the comb shallow. If the mics are too close together, that copy is loud and the stack turns phasey: try fewer mics, each mic closer to its singer, or more space between the singers.',
    ],
  },
  practice: {
    orderNote: 'Live backing vocals as a sequence: put the steps in order. If you tap a step too early, you are told why it has to wait.',
    gainId: 'bv.prac.gain',
    secondId: 'bv.prac.3',
    mixIds: ['bv.nom', 'bv.31why', 'bv.ring'],
    mixIntro: 'Three cards from earlier modules, mixed: open mics and the margin, what 3:1 does, and the first ring.',
    sheetNote: 'Use this sheet with a real group. Get the singers’ agreement first. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
  },
  words: {
    placeBadge: 'Blue = suggested starting points · gray dashes = the singers’ space · pinch to zoom',
    clearance: 'Clearance comes first: the singers’ faces, hands and feet as they move, and their way in and out of a shared mic.',
    cardioidTried: 'What you just saw: a cardioid rejects the most sound from directly behind it. A handheld aimed level at the mouth has its back toward the wedge — but the wedge is low, so the mic’s tilt and pattern decide how much of the wedge it hears.',
    sourceNote: 'What you just saw: a voice reaches two mics at different times. When the two mics are summed, the late copy cancels at each frequency where it is half a period late, or 1½, 2½ … periods late. Those frequencies are the comb-filter notches. Flipping polarity turns the signal upside down. The notches and peaks swap places, but the delay stays. Change the SOURCE: each singer gives their own delay.',
  },
});

export const E02_ART: LessonArt = { ...BASE, pages: makeEnsemblePages(SPEC), stepCounts: ENSEMBLE_STEP_COUNTS };
