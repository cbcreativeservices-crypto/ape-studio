/**
 * F07 WILDLIFE AND DISTANT SOURCES — the lesson's own pages (the field
 * family's steps, lessons/shared/field):
 *
 *   sound       THE TARGET AND ITS SURROUNDINGS (MEET IT's second half): the
 *               observation point moved toward the bird — never past its
 *               setback ring — and away from the brook behind: the balance
 *               changes by position, not by a mic; then checks
 *   setting     BEFORE ANY MIC: the target, identification honesty, the
 *               place; the safety cards (wildlife, lightning, water, paths,
 *               hearing)
 *   microphone  THE DISH: cut through its axis against the wavelength
 *               ("little help below about c / D"), then aimed — the beam per
 *               pitch band (illustrative); what each system can and cannot
 *               do; checks
 *   context     WIND, LIVE AND SCIENCE: the layers at a forest and in the
 *               open; live coverage and monitoring; checks
 *   twoMic      A MOVING FLOCK: the flock scrubbed across the field with a
 *               fixed shotgun, a re-aimed shotgun or a wide omni; the
 *               focused channel and the habitat channel; checks
 * FULLY SILENT; nothing moves by itself.
 */
import { useCallback } from 'react';
import type { Vec3 } from '../../engine/model/types.ts';
import { PageSteps, type MikingStep } from '../../engine/steps';
import { Card, Point } from '../../engine/kit';
import type { PageProps } from '../../pages/pageTypes';
import { SiteArt, SiteFlock } from '../shared/field/SiteArt';
import { useBalanceStep, useDishAimStep, useDishStep, usePathStep, useWindStep, type PathMicOption } from '../shared/field/fieldSteps';
import { fieldCheckStep, makeFieldBefore, readStep } from '../shared/field/fieldPages';
import { EDGE_BIRD } from '../shared/field/sites.ts';
import { SETBACK } from '../shared/field/safety.ts';
import { BIRD_P, F07_SITE, FLOCK_P, FLOCK_PATH, FLOCK_SPEED_MS, WL_H } from './geometry.ts';

function EdgeBg() {
  return <SiteArt site={F07_SITE.bird} view="top" />;
}
function MeadowBg() {
  return <SiteArt site={F07_SITE.flock} view="top" hide={['flock']} />;
}
const FlockToken = (p: { x: number; z: number; heading: number }) => <SiteFlock f={{ kind: 'flock', c: [p.x, p.z], h: 6000, heading: p.heading }} view="top" />;

/** The observation point may come no nearer the bird than the ring's edge, less half a metre. */
const RING_EDGE_X = EDGE_BIRD.c[0] - SETBACK.most.mm - 500;
const BROOK: Vec3 = { x: -7900, y: 0, z: 0 };

function F07Sound({ lesson, answers, onAnswered }: PageProps) {
  const balance = useBalanceStep({
    words: {
      title: 'The target and its surroundings',
      badge: 'Each source as a point, free field · the change since the start, from the drawn distances · a simplified picture',
      looking: 'A woodland edge from above · the setback ring in red',
      prompt: 'Move LISTEN AT toward the bird — it stops at the ring — and back toward the brook. Watch SINCE THE START.',
      mainKey: 'BIRD',
      otherKey: 'BROOK',
      mainWord: 'bird',
      otherWord: 'brook',
      note: 'The bird is 26 m away and its ring keeps you more than 23 m off. A few meters toward it — and away from the brook behind you — help the call against the water. No mic, dish or gain makes that distance disappear.',
      after: 'As you move up to the ring, the call gets a little louder and the brook gets quieter. Move back toward the brook, and the balance tips the other way. The quietest permitted position helps more than any gain — and the ring is never crossed for a cleaner take.',
    },
    box: { x0: -10000, x1: 30000, z0: -15000, z1: 15000 },
    x: { min: -2000, max: RING_EDGE_X, start: 0 },
    h: WL_H,
    main: () => BIRD_P,
    others: [BROOK],
    Background: EdgeBg,
    a11y: (x) => `Plan of the woodland edge. The observation point has moved ${Math.abs(x / 1000).toFixed(1)} meters ${x >= 0 ? 'toward' : 'back from'} the bird since the start. It is still outside the setback ring.`,
    prediction: lesson.predictions.sound,
  });
  const steps: MikingStep[] = [
    balance,
    fieldCheckStep(
      lesson,
      'sound',
      answers,
      onAnswered,
      <Card>
        <Point title="ONE CALLER, A GROUP, OR A LOW CALL">A single bird in a canopy, a flock crossing a field and a low call far away ask for different pickups — decide which before choosing a mic.</Point>
        <Point title="BE HONEST ABOUT WHAT YOU HEARD">Write an identification as confirmed, provisional or unknown, from the evidence you have: a sound alone does not always say which animal made it.</Point>
      </Card>,
    ),
  ];
  return <PageSteps steps={steps} />;
}

const F07Before = makeFieldBefore({
  points: [
    { title: 'THE TARGET AND WHAT ELSE IS THERE', text: 'Note the target, its direction and movement, the competing sounds — water, a road, your own clothes — the wind, and the safe, permitted places you can work from.' },
    { title: 'TIME AND PLACE BEFORE GAIN', text: 'Choose the time and the position before adding any gain: a quieter spot away from water or a road helps the call more than the recorder can.' },
    { title: 'LET ANIMALS BEHAVE NATURALLY', text: 'Aim from a permitted point, away from nests and sensitive habitat. No recorded calls, no lures, no attractants — and never a step backward onto a trail while aiming.' },
    { title: 'THE PURPOSE', text: 'An isolated sound for a library, a record of natural behavior, a wider habitat recording, a live feed or a structured survey: each asks for something different.' },
  ],
  safety: ['wildlife', 'lightning', 'water', 'traffic', 'hearing'],
});

function F07Microphone({ lesson, answers, onAnswered, onInteractive, interactiveDone }: PageProps) {
  const done = useCallback(() => {
    if (!interactiveDone.has('dishTried')) onInteractive('dishTried');
  }, [interactiveDone, onInteractive]);
  const dish = useDishStep({
    words: {
      title: 'The dish and the wavelength',
      badge: 'A dish cut through its axis, drawn to its true shape · wavefronts at the true wavelength · a simplified picture',
      looking: 'A parabolic dish, its capsule at the focus',
      prompt: 'Move PITCH below and above the frequency shown at HELPS ABOVE, then change DISH.',
      after: 'Where the wavelength is shorter than the dish, the bowl gathers the sound to the focus; where it is longer, the dish gives little help and the capsule hears the sound directly. A bigger dish starts to help at a lower frequency, so each dish has its own HELPS ABOVE frequency.',
    },
    onTried: done,
    prediction: lesson.predictions.microphone,
  });
  const aim = useDishAimStep({
    words: {
      title: 'Aiming the dish',
      badge: 'The beam per frequency band, drawn narrower as the frequency rises · not to scale · an illustration, not a measured width',
      looking: 'A 57 cm dish aimed at one bird',
      prompt: 'Bring AIM onto the bird, then swing it off. Which band goes first?',
      after: 'The high band is narrowest: a small aim error loses it first. The low band gets little help whatever the aim. Sweep slowly while you listen on headphones to find the best aim, and hold it through a phrase.',
      target: 'bird',
    },
  });
  const steps: MikingStep[] = [
    dish,
    aim,
    readStep('systems', 'What each one can and cannot do', [
      { title: 'A SHOTGUN', text: 'Keep its axis on the target, and fit a windscreen and suspension. A shotgun is compact, and it makes a moving bird or group easier to follow. It reduces some off-axis sound, especially in the higher frequencies — it does not amplify the target or remove what lies on its axis, and off its axis the tone changes.' },
      { title: 'A PARABOLIC DISH', text: 'The capsule at the focus, facing the dish, as its maker specifies — never set at a different dish’s focus. It concentrates the mid and high frequencies of a call that comes from one fixed direction. Fast movement or several callers are harder to follow with it. The boost comes from sound gathered at the focus, not from electrical gain.' },
      { title: 'AN OMNI OR A CARDIOID', text: 'Try one when the target and its surroundings both matter, or when a group is wider than a narrow beam. You get less isolation, but more of the surroundings and steadier coverage of moving animals.' },
      { title: 'A FIXED AUTONOMOUS RECORDER', text: 'Left in place — with permission, site approval and a plan — it documents activity over time rather than chasing one target. What it detects depends on its mic, the weather and the background, not only on how long it runs.' },
    ]),
    fieldCheckStep(lesson, 'microphone', answers, onAnswered),
  ];
  return <PageSteps steps={steps} />;
}

function F07Context({ lesson, answers, onAnswered, onInteractive, interactiveDone, variant }: PageProps) {
  const done = useCallback(() => {
    if (!interactiveDone.has('windTried')) onInteractive('windTried');
  }, [interactiveDone, onInteractive]);
  const wind = useWindStep({
    exposures: ['forest', 'open'],
    start: variant === 'bird' ? 'forest' : 'open',
    words: {
      title: 'Wind, noise and levels',
      badge: 'The layers drawn as real objects · the curls at the capsule are a cue, not a level',
      looking: 'A shotgun and its wind protection',
      prompt: 'Add the layers with COVER in the forest, then on open grassland.',
      after: 'Foam can be enough in a sheltered forest; open grassland needs fur, a basket and its suspension. A dish is a large surface in the wind too — and a low-cut filter can cut a real low call along with the rumble, so write down whether it is on.',
    },
    onTried: done,
    prediction: lesson.predictions.context,
  });
  const steps: MikingStep[] = [
    wind,
    readStep('aims', 'Studio, live and science', [
      { title: 'LEVELS', text: 'Listen for the strongest likely call and leave headroom; raising the gain also raises the mic’s own noise and the noise of the place. A plane in the beam or a gust of wind still spoils a take.' },
      { title: 'FILM OR LIBRARY', text: 'Keep the raw targeted take, log the place and the species (or say that you are not sure of the species), and record a separate wide take of the habitat if you need one. Label any processed version and keep the original.' },
      { title: 'LIVE COVERAGE', text: 'Mount the mic securely in an approved place, protect it from the weather, route it only to the feeds that need it and check any PA path for feedback. Moving a narrow beam can make the level jump; a shotgun or a wider mic may give the audience a steadier level.' },
      { title: 'MONITORING', text: 'A tracked target and a fixed recorder answer different questions. To compare sites or seasons, keep the mic, its settings, height, orientation and schedule the same, and log the dates and weather the same way each time. One clear call shows that an animal called there. It does not show how many animals there are, or where there are none.' },
    ]),
    fieldCheckStep(lesson, 'context', answers, onAnswered),
  ];
  return <PageSteps steps={steps} />;
}

const OBS: Vec3 = { x: 0, y: -WL_H, z: 0 };
const FLOCK_MICS: PathMicOption[] = [
  { id: 'fixed', label: 'A shotgun held on one spot', short: 'FIXED', typeId: 'shotgunShort', pattern: 'supercardioid', pose: { p: OBS, az: 180, el: 0 }, blurb: 'Aimed at the middle of the flight line and held: the flock crosses its axis and leaves it.' },
  { id: 'track', label: 'A shotgun re-aimed smoothly', short: 'FOLLOWED', typeId: 'shotgunShort', pattern: 'supercardioid', pose: { p: OBS, az: 180, el: 0 }, tracked: true, blurb: 'Feet planted, the axis kept on the flock: steadier presence, a smooth swing.' },
  { id: 'wide', label: 'A wide omni', short: 'OMNI', typeId: 'arrOmni', pattern: 'omni', pose: { p: OBS, az: 180, el: 0 }, blurb: 'Steady coverage of the whole flight: the level follows distance alone, with the field around it.' },
];

function F07TwoMic({ lesson, answers, onAnswered, onInteractive, interactiveDone }: PageProps) {
  const done = useCallback(() => {
    if (!interactiveDone.has('flockScrubbed')) onInteractive('flockScrubbed');
  }, [interactiveDone, onInteractive]);
  const flock = usePathStep({
    words: {
      title: 'A moving flock',
      badge: `Straight flight line, free field, a flock flying at about ${FLOCK_SPEED_MS} m/s · the shotgun’s pattern drawn as a supercardioid · a simplified picture`,
      looking: 'Open grassland, the flock crossing',
      prompt: 'Drag SOURCE to move the flock across the field. Compare the FIXED shotgun with the FOLLOWED one and the OMNI.',
      after: 'Held on one spot, the shotgun loses the flock as it leaves the axis; when you follow the flock smoothly, the shotgun keeps it on the axis. The omni gives the whole flight with the field around it. Notice where the flock leaves the useful angle (the angle the shotgun picks up well).',
      start: 'FROM THE LEFT',
      end: 'TO THE RIGHT',
    },
    path: FLOCK_PATH,
    mics: FLOCK_MICS,
    box: { x0: -4000, x1: 36000, z0: -29000, z1: 29000 },
    orient: 'frontUp',
    Background: MeadowBg,
    Token: FlockToken,
    endLabelDx: -4000,
    prediction: lesson.predictions.twoMic,
    onScrubbed: done,
  });
  const steps: MikingStep[] = [
    flock,
    readStep('channels', 'Two channels, two jobs', [
      { title: 'FOCUSED AND HABITAT', text: 'A shotgun or a dish on the target and a separate wide mic for the habitat are two signal paths: label each, and keep the raw focused take.' },
      { title: 'A STEREO DISH IS STILL TWO PATHS', text: 'Some dish systems add a wider stereo pickup. The focused part and the stereo ambience are still different paths: write down the format of each and how it sounds in mono.' },
      { title: 'WHEN THE TARGET LEAVES THE BEAM', text: 'Before you turn up the gain to chase it, check what is now on the axis. Pause, or move to another permitted point.' },
    ]),
    fieldCheckStep(lesson, 'twoMic', answers, onAnswered),
  ];
  return <PageSteps steps={steps} />;
}

export const F07_PAGES = { sound: F07Sound, setting: F07Before, microphone: F07Microphone, context: F07Context, twoMic: F07TwoMic };
export const F07_STEP_COUNTS = { sound: 2, setting: 1, microphone: 4, context: 3, twoMic: 3 };

export const F07_FLOCK_P = FLOCK_P;
