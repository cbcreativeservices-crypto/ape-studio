/**
 * E10 HORN SECTIONS — the look and the pages: the shared ensemble stage with
 * a horn line and a studio arc, Lab 5's own MEET IT, STARTING SETUPS and
 * Placement Studio, and the shared pages in the section's words. Suggested
 * starting points; FULLY SILENT.
 */
import type { LessonArt } from '../../engine/scene/sceneTypes.ts';
import { Body, Card, Point } from '../../engine/kit';
import { ensembleLessonArt } from '../shared/ensemble/ensembleArt';
import { ENSEMBLE_STEP_COUNTS, makeEnsemblePages } from '../shared/ensemble/ensemblePages';
import { ARRAY_CARDS, ensembleHandSpec } from '../shared/ensemble/ensembleSpec';
import { E10_MODEL, E10_SEATS, LN_TPT } from './geometry.ts';

const BASE = ensembleLessonArt({ line: E10_SEATS.line, arc: E10_SEATS.arc });

const SECTION_CARDS = (
  <>
    <Card>
      <Point title="A CLOSE DYNAMIC">It handles high levels well and rejects unwanted sound in a predictable way: a rugged choice for the stage. Aimed straight into a bell it can sound narrow or aggressive — angle it a little off.</Point>
      <Point title="A CONDENSER AT A DISTANCE">Detail and a natural section image where the stage level and the feedback margin allow. Needs phantom power; check its peak handling on the loudest passage.</Point>
      <Point title="A CLIP-ON MIC">The distance stays steady as the player moves, and separation is strong. But the mic hears a close, smaller part of the sound, picks up handling noise and has a cable to secure.</Point>
      <Point title="A SUPERCARDIOID">Tighter at the front than a cardioid. It hears a little straight behind; its least-sensitive directions sit to each side of that. Place wedges in those directions, not straight behind.</Point>
    </Card>
    <Body>For the section view, a pair: matched cardioids together (X/Y), two cardioids 17 cm apart at 110°, or spaced omnis.</Body>
    {ARRAY_CARDS}
  </>
);

const SPEC = ensembleHandSpec({
  art: BASE,
  model: E10_MODEL,
  title: 'HORN SECTION',
  firstZone: 'ln.tpt',
  firstMic: 'instDynCard',
  mic: {
    intro: 'The mic type alone (dynamic, condenser or ribbon) does not decide tone, spill or headroom: read the real mic’s specifications and check its peak handling against the loudest passage. Use similar types of mic and similar placement across the section, without forcing identical positions on different instruments.',
    mountLine: () => 'Mount: a short boom stand with a stable base, clear of the slide at full extension, the bell’s travel, the hands and the feet; a clip only on the player’s instrument with their agreement, its cable secured',
    extra: SECTION_CARDS,
  },
  ctx: {
    pose: LN_TPT.pose,
    mic: 'instDynCard',
    plan: { u0: -2600, u1: 600, v0: -1400, v1: 2000 },
    side: { u0: -2600, u1: 600, v0: -2400, v1: 300 },
    creditWedge: 'mon',
    looking: 'From above · the trumpet’s close mic and a floor wedge',
    prompt: 'The floor wedge stays in front of the trumpet, facing the player. Turn the close mic (AIM) or change its PATTERN until its rejection faces the wedge — and keep the mic’s front on the bell.',
    label: 'the horn line with a close dynamic on the trumpet,',
    learn: [
      { title: 'LIVE SOUND', text: 'Aim for enough level and clarity without changing the section’s own balance. Use close cardioids or supercardioids, put each wedge where its mic really hears least, and send only the monitor level the players need. Recheck when the bells move.' },
      { title: 'A RECORDING', text: 'Set up the section the way it will actually perform. Start with a minimal section view. Add close mics if you need independent editing, and treat them all as one system. A distant pair in a good room may be the most natural choice.' },
      { title: 'BOTH AT ONCE', text: 'Take the recording feed before the PA’s EQ and dynamics when an unprocessed feed is wanted. Keep audience and room mics out of the monitor sends; agree on who controls gain and phantom power on a shared split.' },
    ],
  },
  two: {
    A: { zone: 'ln.main', mic: 'arrCard' },
    B: { zone: 'ln.tpt', mic: 'instDynCard' },
    names: { A: 'SECTION PAIR', B: 'TRUMPET MIC' },
    looking: 'Two mics · A the section pair’s center, B the trumpet’s close mic',
    prompt: 'Flip MIC B POLARITY both ways, then move a mic. Then change SOURCE: each player’s sound has its own delay between the two mics.',
    label: 'The horn line with the section pair (A) and a close trumpet mic (B)',
    warn: 'This simplified graph shows one point source and straight paths, with no room reflections. Real players move and the room adds its own arrivals, so one delay never suits them all. Judge by ear, in mono, and compare with the version that has no added delay.',
    learn: [
      'The delay comes from the path difference (how much farther the player’s sound travels to one mic than to the other), not from the distance between the mics. 1 m of path difference is about 2.9 ms.',
      'Compare the pair alone, the close mic alone and both. Lower or move the close mic first; a polarity flip only tests one relationship. Do not time-align the close mics to the pair out of habit.',
    ],
  },
  practice: {
    orderNote: 'Put the steps of a section capture in order. If you tap a step too early, you are told why it has to wait.',
    gainId: 'hs.prac.gain',
    secondId: 'hs.prac.3',
    mixIds: ['hs.mix.1', 'hs.mix.2', 'hs.mix.3'],
    mixIntro: 'Three review cards on the section pair and the close mics: the near-coincident pair’s geometry, M/S in mono, and the expanded plan as one system.',
    sheetNote: 'Use this sheet with a real section. Get the players’ and the venue’s agreement first. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
  },
  words: {
    placeBadge: 'Blue = suggested starting points · gray dashes = the players’ space · pinch to zoom',
    clearance: 'Clearance comes first: every slide at full extension, the bells’ travel, hands, chairs and feet, and the players’ way in and out.',
    cardioidTried: 'What you just saw: a cardioid rejects the most sound from directly behind it. A close mic aimed back at the bell turns its rear toward the audience side, so its rejection can face a wedge there.',
    sourceNote: 'What you just saw: sound reaches the two mics at different times. When the two mics are summed, the delayed copy cancels at each frequency where it is half a period late, or 1½, 2½ … periods late. Those frequencies are the comb-filter notches. Flipping polarity turns the signal upside down. The notches and peaks swap places, but the delay stays. Change the SOURCE: each player gives its own delay.',
  },
});

export const E10_ART: LessonArt = { ...BASE, pages: makeEnsemblePages(SPEC), stepCounts: ENSEMBLE_STEP_COUNTS };
