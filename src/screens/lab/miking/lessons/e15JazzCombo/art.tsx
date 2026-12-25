/**
 * E15 JAZZ COMBO — the look and the pages: the shared ensemble stage drawn as
 * a club stage plot (a piano quartet, a guitar group with its amp turned
 * away from the drums), Lab 5's own MEET IT, STARTING SETUPS (with the
 * derived stage-plot readouts) and the main pair's Placement Studio, and the
 * shared pages in the combo's words. Suggested starting points; FULLY SILENT.
 */
import type { LessonArt } from '../../engine/scene/sceneTypes.ts';
import { ensembleLessonArt } from '../shared/ensemble/ensembleArt';
import { ENSEMBLE_STEP_COUNTS, makeEnsemblePages } from '../shared/ensemble/ensemblePages';
import { ARRAY_CARDS, ensembleHandSpec, STAGE_PLOT_AXES } from '../shared/ensemble/ensembleSpec';
import { aimOf } from '../shared/ensemble/frameS.ts';
import { BASS_MIC, E15_MODEL, E15_SEATS } from './geometry.ts';

const BASE = ensembleLessonArt({ quartet: E15_SEATS.quartet, guitar: E15_SEATS.guitar });
const B = BASS_MIC.own;

const SPEC = ensembleHandSpec({
  art: BASE,
  model: E15_MODEL,
  title: 'JAZZ COMBO',
  firstZone: 'jz.main',
  firstMic: 'arrCard',
  axes: STAGE_PLOT_AXES,
  aimWords: { az: 'Swing the front left or right (seen from above).', el: 'Tilt the front up or down (seen from the front).' },
  mic: {
    intro: 'A mic type (dynamic, condenser or ribbon) alone does not decide tone, spill or headroom: read the real mic’s specifications. For the main pair, try matched cardioids (X/Y or the 17 cm pair), or spaced omnis if the room sounds good. Try small condensers on the bass and the piano, and a dynamic close to a loud horn or an amp. Condensers need power, usually phantom; every stand needs a stable base.',
    mountLine: () => 'Mount: a tall stand with a stable base, clear of the players’ movement, the piano pedals and lid, and the bass endpin — nothing fixed to the instrument without the owner’s approval',
    extra: ARRAY_CARDS,
  },
  ctx: {
    pose: { p: BASS_MIC.p, ...aimOf(BASS_MIC.aim) },
    mic: 'sdcCard',
    plan: { u0: B.x - 1500, u1: B.x + 1300, v0: B.z - 900, v1: B.z + 1600 },
    side: { u0: B.x - 1500, u1: B.x + 1300, v0: -2100, v1: 200 },
    creditWedge: 'ub',
    looking: 'From above · the bass mic and the bassist’s wedge',
    prompt: 'The wedge stays on the floor in front of the bassist, facing back at them. Turn the bass mic (AIM) or change its PATTERN until its rejection faces the wedge — and keep the mic’s front on the bridge.',
    label: 'the upright bass with a cardioid in front of its bridge,',
    learn: [
      { title: 'THE CLUB', text: 'The kit and the horns may already fill the room: reinforce only what the audience lacks. Close mics give more gain before feedback than a distant pair can; aim each mic with the loudspeakers and monitors in mind.' },
      { title: 'THE STREAM', text: 'Remote listeners hear none of the room: build them their own balance from the close mics and a pair, and keep that pair out of the wedges.' },
      { title: 'THE STUDIO', text: 'Record the group as a whole when the players and the room set the balance. Or separate the players more, but let them still hear one another well enough to follow each other’s cues. Keep a room pair on its own tracks.' },
    ],
  },
  two: {
    A: { zone: 'jz.main', mic: 'arrCard' },
    B: { zone: 'jz.ub', mic: 'sdcCard' },
    names: { A: 'MAIN PAIR', B: 'BASS SPOT' },
    looking: 'Two mics · A the main pair’s center, B the bass spot',
    prompt: 'Flip MIC B POLARITY both ways, then move a mic. Then change SOURCE: each player’s sound has its own delay between the two mics.',
    label: 'The combo with the main pair (A) and a bass spot (B)',
    warn: 'This simplified graph shows one point source and straight paths, with no room reflections. Real players are large sources at different distances, so one delay never suits them all. Judge by ear, in mono, and compare with the version that has no added delay.',
    learn: [
      'The delay comes from the path difference (how much farther the player’s sound travels to one mic than to the other), not from the distance between the mics. 1 m of path difference is about 2.9 ms.',
      'Listen to the main pair alone, the bass spot alone and the sum at matched level, then in mono. Lower or move the bass spot before you try polarity or time alignment as a fix.',
    ],
  },
  practice: {
    orderNote: 'Put the steps of a combo setup in order. If you tap a step too early, you are told why it has to wait.',
    gainId: 'jz.prac.gain',
    secondId: 'jz.prac.3',
    mixIds: ['jz.prac.4', 'jz.prac.5'],
    mixIntro: 'Two cards from earlier modules, mixed: a singer joining the combo, and the first ring of feedback.',
    sheetNote: 'Use this sheet with a real group. Get the players’ and the venue’s agreement first. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
  },
  words: {
    placeBadge: 'Blue = suggested starting points · gray dashes = the players’ space · pinch to zoom',
    clearance: 'Clearance comes first: the players’ movement, the piano pedals and lid, the bass endpin, the walkways — nothing fixed to an instrument without the owner’s approval.',
    cardioidTried: 'What you just saw: a cardioid rejects the most sound from directly behind it. A bass mic aimed back at the bridge turns its back toward the audience, and the wedge on the floor in front of the bassist sits low behind the mic.',
    sourceNote: 'What you just saw: a player’s sound reaches the two mics at different times. When the two mics are summed, the late copy cancels at each frequency where it is half a period late, or 1½, 2½ … periods late. Those frequencies are the comb-filter notches. Flipping polarity turns the signal upside down. The notches and peaks swap places, but the delay stays. Change the SOURCE: each player gives its own delay.',
  },
});

export const E15_ART: LessonArt = { ...BASE, pages: makeEnsemblePages(SPEC), stepCounts: ENSEMBLE_STEP_COUNTS };
