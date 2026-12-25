/**
 * E11 STRING QUARTETS AND LARGER STRING SECTIONS — the look and the pages:
 * the shared ensemble stage (the quartet in two orders, the string sections),
 * Lab 5's own MEET IT, STARTING SETUPS and array Placement Studio, and the
 * shared pages in the quartet's words. Suggested starting points; FULLY SILENT.
 */
import type { LessonArt } from '../../engine/scene/sceneTypes.ts';
import { ensembleLessonArt } from '../shared/ensemble/ensembleArt';
import { ENSEMBLE_STEP_COUNTS, makeEnsemblePages } from '../shared/ensemble/ensemblePages';
import { ARRAY_CARDS, ensembleHandSpec } from '../shared/ensemble/ensembleSpec';
import { E11_MODEL, E11_SEATS, VC_Q } from './geometry.ts';

const BASE = ensembleLessonArt({ quartet: E11_SEATS.quartet, quartetVa: E11_SEATS.quartetVa, sections: E11_SEATS.sections });

const SPEC = ensembleHandSpec({
  art: BASE,
  model: E11_MODEL,
  title: 'STRING QUARTET',
  firstZone: 'q.main',
  firstMic: 'arrCard',
  mic: {
    intro: 'Use low-noise mics with a suitable frequency response for the main pair: matched cardioids for X/Y and the 17 cm pair, omnis for a spaced pair, a figure-8 for the Side mic of an M/S pair. For a spot or a close mic, use a cardioid on its own stand, or a miniature mic on a mount made for the instrument, with the player’s approval and the adapter specified for that mic.',
    mountLine: () => 'Mount: a stand with a stable base in front of the group, clear of the bows, the endpin and the sightlines; an instrument mount only with the player’s approval: no adhesive on the varnish, and nothing on the bridge unless it is made for the bridge',
    extra: ARRAY_CARDS,
  },
  ctx: {
    pose: VC_Q.pose,
    mic: 'arrCard',
    plan: { u0: -1800, u1: 2200, v0: -1200, v1: 2600 },
    side: { u0: -1800, u1: 2200, v0: -2300, v1: 300 },
    creditWedge: 'mon',
    looking: 'From above · the cello spot and a floor monitor',
    prompt: 'The floor monitor stays in front of the quartet, facing the players. Turn the cello spot (AIM) or change its PATTERN until the monitor sits where the mic hears least — and keep the mic’s front pointed at the cello.',
    label: 'the quartet with a cardioid spot on the cello,',
    learn: [
      { title: 'A RECORDING', text: 'Use a quiet room and low-noise mics, and start with the main pair alone. Add a viola or cello spot only when a line needs it. Raise it from muted until that line is clearer, but not so far that it stands out from the group.' },
      { title: 'A QUIET HALL', text: 'Little or no reinforcement may be needed. If you need some, use a little from close mics aimed at the players; keep the recording mix separate where the system allows.' },
      { title: 'A LOUD BAND STAGE', text: 'Use individual directional close mics or instrument mounts. Move loud amps, drums and loudspeakers away from the strings. Use each mic’s real polar diagram to place the wedges, with the players in position. Aiming a null at a loud source does not guarantee silence.' },
    ],
  },
  two: {
    A: { zone: 'q.main', mic: 'arrCard' },
    B: { zone: 'q.vc', mic: 'arrCard' },
    names: { A: 'MAIN PAIR', B: 'CELLO SPOT' },
    looking: 'Two mics · A the main pair’s center, B the cello spot',
    prompt: 'Flip MIC B POLARITY both ways, then move a mic. Then change SOURCE: each player’s sound has its own delay between the two mics.',
    label: 'The quartet with the main pair (A) and a cello spot (B)',
    warn: 'This simplified graph shows one point source and straight paths, with no room reflections. A bowed instrument is a large source and players move, so one delay never suits them all. Judge by ear, in mono, and compare with the version that has no added delay.',
    learn: [
      'To estimate a spot’s delay, divide the path difference (how much farther the player’s sound travels to the main pair than to the spot) by the speed of sound: 1 m farther is about 2.9 ms. That estimate fits one player, not a whole section.',
      'Turning a spot down, moving it or using fewer mics that hear the same sound can work better than lining everything up with delay. Never change the delay in the players’ live monitors to line up the recording.',
    ],
  },
  practice: {
    orderNote: 'Put the steps of a quartet recording setup in order. If you tap a step too early, you are told why it has to wait.',
    gainId: 'sq.prac.gain',
    secondId: 'sq.prac.3',
    mixIds: ['sq.hole', 'sq.need', 'sq.first2'],
    mixIntro: 'Three cards from earlier modules, mixed: a spaced pair’s center, when to add a support, and why sound reaches a support early.',
    sheetNote: 'Use this sheet with a real quartet or section. Get the players’ agreement first. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
  },
  words: {
    placeBadge: 'Blue = suggested starting points · gray dashes = the players and their bows · pinch to zoom',
    clearance: 'Clearance comes first: the bows’ full sweep, the left hands, the chairs, the cello’s endpin, the cables and the players’ sightlines. Mounts only with the player’s approval.',
    cardioidTried: 'What you just saw: a cardioid rejects the most sound from directly behind it. A spot aimed down at the cello turns its back up and toward the hall — a floor monitor below it is not directly behind the mic, so turn or tilt the mic, or try a tighter pattern.',
    sourceNote: 'What you just saw: sound reaches the two mics at different times. When the two mics are summed, the delayed copy cancels at each frequency where it is half a period late, or 1½, 2½ … periods late. Those frequencies are the comb-filter notches. Flipping polarity turns the signal upside down. The notches and peaks swap places, but the delay stays. Change the SOURCE: each player gives its own delay.',
  },
});

export const E11_ART: LessonArt = { ...BASE, pages: makeEnsemblePages(SPEC), stepCounts: ENSEMBLE_STEP_COUNTS };
