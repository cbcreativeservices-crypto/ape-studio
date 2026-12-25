/**
 * E16 JAZZ BIG BAND — the look and the pages: the shared ensemble stage with
 * the rows and the studio horseshoe, Lab 5's own MEET IT, STARTING SETUPS and
 * Placement Studio, and the shared pages in the band's words. Its practice
 * page carries the shared Lab 5 worksheet. Suggested starting points; FULLY
 * SILENT.
 */
import type { LessonArt } from '../../engine/scene/sceneTypes.ts';
import { Body, Card, Point } from '../../engine/kit';
import { ensembleLessonArt } from '../shared/ensemble/ensembleArt';
import { ENSEMBLE_STEP_COUNTS, makeEnsemblePages } from '../shared/ensemble/ensemblePages';
import { ARRAY_CARDS, ensembleHandSpec } from '../shared/ensemble/ensembleSpec';
import { BB_A1, E16_MODEL, E16_SEATS } from './geometry.ts';

const BASE = ensembleLessonArt({ rows: E16_SEATS.rows, horseshoe: E16_SEATS.horseshoe });

const BAND_CARDS = (
  <>
    <Card>
      <Point title="A CARDIOID CONDENSER">Try it for section detail, quieter reeds, the piano and a main stereo view. Check its noise, its peak handling, its off-axis sound and the brass spilling into it.</Point>
      <Point title="A MOVING-COIL DYNAMIC">Try it close to horns and amps, on stands that are easy to manage on stage. A dynamic does not give better isolation just because it is a dynamic; the pattern and the distance decide that.</Point>
      <Point title="A FIGURE-8 RIBBON">Try it on horns for its tone, with its sides turned toward a sound you do not want. Its back hears too. Check how much air blast it can take, its mounting and the preamp gain, and read its own manual about power.</Point>
      <Point title="A MINIATURE INSTRUMENT MIC">It stays at the same distance from the horn when a soloist stands or moves, and it puts fewer stands in the way. Check that the clip is approved, then check the clearance, the strain relief, the pattern and the input’s headroom.</Point>
      <Point title="AN OMNI OR WIDE PATTERN">It hears more of the room or the section, so keep it for controlled conditions; its broad pickup can limit the PA’s gain and bring in the next section.</Point>
    </Card>
    <Body>Check the loudest trumpet and trombone attacks with the chosen mic and preamp. A mic’s output sensitivity alone does not decide gain before feedback: pattern, distance, open channels and the loudspeakers do.</Body>
    {ARRAY_CARDS}
  </>
);

const SPEC = ensembleHandSpec({
  art: BASE,
  model: E16_MODEL,
  title: 'BIG BAND',
  firstZone: 'bb.main',
  firstMic: 'arrCard',
  mic: {
    intro: 'Choose each mic for its job, then check the result. The type of mic is only a starting point. For the main view, matched cardioids (X/Y, the 17 cm pair) or spaced omnis; for the horns, condensers, dynamics or figure-8 ribbons; for a moving soloist, an approved instrument mount.',
    mountLine: () => 'Mount: a stand with a stable base, clear of slides at full extension, mute changes, standing soloists and the walkways; on a riser only where it sits steady; anything rigged above the band is a job for the venue only',
    extra: BAND_CARDS,
  },
  ctx: {
    pose: BB_A1.pose,
    mic: 'saxDynSuper',
    plan: { u0: -1600, u1: 1800, v0: -1600, v1: 1600 },
    side: { u0: -1600, u1: 1800, v0: -2000, v1: 300 },
    creditWedge: 'mon',
    looking: 'From above · the lead alto’s mic and a floor wedge',
    prompt: 'The floor wedge stays in front of the saxes, facing them. Turn the alto mic (AIM) or change its PATTERN until its rejection faces the wedge — a supercardioid rejects most off to each side of its rear, not straight behind.',
    label: 'the sax row with a close mic on the lead alto,',
    learn: [
      { title: 'LIVE SOUND', text: 'Start from the band in the room: in a good room the brass and drums may need little help, while the bass, piano, vocals and soft solos need support. Work closer where needed, turn down mics you do not need, and place wedges where each mic really rejects sound.' },
      { title: 'A RECORDING', text: 'For a sound with plenty of the room in it, start from the main pair or a section view. For more control, place and check each horn mic in the planned seating, and keep individual tracks where the project needs them.' },
      { title: 'BOTH AT ONCE', text: 'The house and remote listeners need different balances: a room or ensemble pair on its own recording or stream route, close mics for the PA, and a plan for which channels feed what.' },
    ],
  },
  two: {
    A: { zone: 'bb.main', mic: 'arrCard' },
    B: { zone: 'bb.sax', mic: 'saxDynSuper' },
    names: { A: 'MAIN PAIR', B: 'ALTO MIC' },
    looking: 'Two mics · A the main pair’s center, B the lead alto’s mic',
    prompt: 'Flip MIC B POLARITY both ways, then move a mic. Then change SOURCE: each player’s sound has its own delay between the two mics.',
    label: 'The big band with the main pair (A) and the lead alto’s mic (B)',
    warn: 'This simplified graph shows one point source and straight paths, with no room reflections. Real players move and the room adds its own arrivals, so one delay never suits them all. Judge by ear, in mono, and compare with the version that has no added delay.',
    learn: [
      'The delay comes from the path difference: how much farther a player’s sound travels to one mic than to the other, not how far apart the mics are. 1 m of path difference is about 2.9 ms.',
      'Hear each added mic alone, with its section, and with the main view in stereo and mono. Lower or move a support mic before you decide that a polarity flip or a delay will fix the problem.',
    ],
  },
  practice: {
    orderNote: 'Put the steps of a big-band comparison in order. If you tap a step too early, you are told why it has to wait.',
    gainId: 'bb.prac.gain',
    secondId: 'bb.prac.3',
    mixIds: ['bb.need', 'bb.hole', 'bb.ms'],
    mixIntro: 'Three cards from earlier modules, mixed: when a support mic is worth adding, a spaced pair spread too wide, and an M/S pair in mono.',
    sheetNote: 'Use this sheet with a real band. Get the bandleader’s, the players’ and the venue’s agreement first. Fill in the same lines for two positions, A and B. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
  },
  words: {
    placeBadge: 'Blue = suggested starting points · gray dashes = the players’ space · pinch to zoom',
    clearance: 'Clearance comes first: slides at full extension, mute changes, standing soloists, chairs and pedals, and the band’s way in and out.',
    cardioidTried: 'What you just saw: a cardioid rejects the most sound from directly behind it. A close mic aimed a little down at the alto turns its back forward and slightly up — the floor wedge sits below that line, so turn the mic and try a tighter pattern.',
    sourceNote: 'What you just saw: sound reaches the two mics at different times. When the two mics are summed, the delayed copy cancels at each frequency where it is half a period late, or 1½, 2½ … periods late. Those frequencies are the comb-filter notches. Flipping polarity turns the signal upside down. The notches and peaks swap places, but the delay stays. Change the SOURCE: each player gives its own delay.',
  },
});

export const E16_ART: LessonArt = { ...BASE, pages: makeEnsemblePages(SPEC), stepCounts: ENSEMBLE_STEP_COUNTS };
