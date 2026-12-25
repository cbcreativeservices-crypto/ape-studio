/**
 * E04 DUETS AND SMALL VOCAL GROUPS — the look and the pages: the shared
 * ensemble stage with standing singers (seatingVoices.ts: a duet on a
 * semicircle, two face to face, an a cappella quartet), Lab 5's own MEET IT,
 * STARTING SETUPS and Placement Studio (one mic, a figure-8 or a pair moved
 * like an array), and the shared pages in the duet's words. Suggested
 * starting points; FULLY SILENT.
 */
import type { LessonArt } from '../../engine/scene/sceneTypes.ts';
import { ensembleLessonArt } from '../shared/ensemble/ensembleArt';
import { ENSEMBLE_STEP_COUNTS, makeEnsemblePages } from '../shared/ensemble/ensemblePages';
import { ARRAY_CARDS, ensembleHandSpec } from '../shared/ensemble/ensembleSpec';
import { E04_MODEL, E04_SEATS, E04_ZONES } from './geometry.ts';

const BASE = ensembleLessonArt({ shared: E04_SEATS.shared, fig8: E04_SEATS.fig8, quartet: E04_SEATS.quartet });
const HAND = E04_ZONES.find((z) => z.id === 'du.hand')!;

const SPEC = ensembleHandSpec({
  art: BASE,
  model: E04_MODEL,
  title: 'DUET',
  firstZone: 'du.shared',
  firstMic: 'grpLdc',
  mic: {
    intro: 'The pattern and the room matter more than a model name: read the real mic’s specifications. Try one large condenser with a pattern switch as a shared mic (cardioid or omni) or as a figure-8 between two singers. Try a matched pair for a small group, and directional handhelds for a live duet.',
    mountLine: () => 'Mount: a stand with a heavy base, its boom running away from the singers, clear of their feet and faces; the cable laid out of their way',
    extra: ARRAY_CARDS,
  },
  ctx: {
    pose: HAND.start,
    mic: 'vocDynCard',
    plan: { u0: -1100, u1: 1100, v0: -1000, v1: 1200 },
    side: { u0: -1200, u1: 1200, v0: -2050, v1: 250 },
    creditWedge: 'wedge',
    looking: 'The higher singer’s handheld and the wedge in front of the duet',
    prompt: 'The wedge stays on the floor in front of the two singers, facing back at them. Aim the handheld (AIM) or change its PATTERN until its rejection faces the wedge — and keep the mic’s front on the mouth.',
    label: 'the duet with a handheld within 10 cm of the higher singer’s lips,',
    learn: [
      { title: 'LIVE', text: 'Use the fewest open mics that give the clarity you need: directional handhelds or stand mics. Keep the wedges out of each mic’s most sensitive direction, and do not use a shared mic where a monitor can feed back into it. Each singer keeps a distance they can repeat: close for the words, a little farther for a loud phrase.' },
      { title: 'THE STUDIO', text: 'Place the singers, then one mic, a figure-8 or a pair in a controlled room. When each voice needs its own control, give each singer a mic, with screens and matched distances. Spot mics are support, never a replacement for a balanced performance.' },
      { title: 'THE MONITOR CHECK', text: 'Bring the monitors up in small steps only to the agreed level while the singers perform the loudest passage. If you hear any ringing, lower that send at once and fix the placement or the monitor’s angle — never push past the agreed level to find the feedback point.' },
    ],
  },
  two: {
    A: { zone: 'du.hand', mic: 'vocDynCard' },
    B: { zone: 'du.hand2', mic: 'vocDynCard' },
    names: { A: 'HIGHER SINGER’S MIC', B: 'LOWER SINGER’S MIC' },
    looking: 'Two mics · A the higher singer’s handheld, B the lower singer’s',
    prompt: 'Flip MIC B POLARITY both ways, then move a mic. Then change SOURCE: each singer’s voice reaches their own mic first and the other mic later.',
    label: 'The duet, each singer with a handheld: mic A is the higher voice’s, mic B is the lower voice’s',
    warn: 'This simplified graph shows one point source and straight paths, with no room reflections. Real voices move and turn: listen to each mic alone, then to the sum in stereo and in mono.',
    learn: [
      'Each singer’s voice reaches their own mic first, and the other singer’s mic later and quieter. The delay comes from the path difference: how much farther the voice travels to the second mic. Each extra meter adds about 2.9 ms.',
      'With the mics spaced 3:1 or more, the other voice’s copy is quiet and the comb-filter notches are shallow. If the mics have to be close together, use fewer of them, move them closer to the singers or choose directional patterns, and check in mono.',
    ],
  },
  practice: {
    orderNote: 'Put the steps of a live duet in order. If you tap a step too early, you see why it can’t come yet.',
    gainId: 'du.prac.gain',
    secondId: 'du.prac.3',
    mixIds: ['du.nom', 'du.31why', 'du.ring'],
    mixIntro: 'Three cards from earlier modules, mixed: open mics and the margin, what 3:1 does, and the first ring.',
    sheetNote: 'Use this sheet with real singers. Get their agreement first. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
  },
  words: {
    placeBadge: 'Blue = suggested starting points · gray dashes = the singers’ space · pinch to zoom',
    clearance: 'Clearance comes first: the singers’ faces, hands and feet as they move; the stand’s boom runs away from them.',
    cardioidTried: 'What you just saw: a cardioid rejects the most sound from directly behind it. A handheld aimed level at a mouth has its back toward the wedge — but the wedge is low, so the mic’s tilt and pattern decide how much of the wedge it hears.',
    sourceNote: 'What you just saw: a voice reaches two mics at different times. When the two mics are summed, the late copy cancels at each frequency where it is half a period late, or 1½, 2½ … periods late. Those frequencies are the comb-filter notches. Flipping polarity turns the signal upside down. The notches and peaks swap places, but the delay stays. Change the SOURCE: each singer gives their own delay.',
  },
});

export const E04_ART: LessonArt = { ...BASE, pages: makeEnsemblePages(SPEC), stepCounts: ENSEMBLE_STEP_COUNTS };
