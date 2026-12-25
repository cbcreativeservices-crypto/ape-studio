/**
 * C15 SARASWATI VEENA — the pages' words, built by the strings copy
 * (starting-points voice; no sources, brands or badges). The live page's
 * monitor is a SIDE-FILL on a stand: a mic looking down at the veena has its
 * rear toward the ceiling and the side, where a pattern's rejection can
 * reach — a floor wedge in front sits at its side, beyond any null.
 */
import type { LessonCopy } from '../../engine/model/copy.ts';
import { stringsCopy } from '../shared/guitars/stringsCopy.ts';
import { familyWords, type Noun } from '../shared/guitars/stringsContent.ts';
import { C15_BUILT, C15_SHIELD } from './geometry.ts';
import { poseAimedAt } from '../shared/guitars/guitarModel.ts';

export const VEENA_N: Noun = { one: 'veena', the: 'the veena', player: 'veena player' };
const g = C15_BUILT.scene.veena!;

const base = stringsCopy({
  n: VEENA_N,
  subject: { veena: 'a player seated cross-legged with a Saraswati veena' },
  variantKey: 'INSTRUMENT',
  variantShort: { veena: 'Saraswati veena' },
  figureLabel: 'Front view of a player seated cross-legged with a Saraswati veena: the large carved resonator on the floor at the player’s right, the long neck across the lap to the left with brass frets on black wax, four melody strings and three tala strings along the side, the small gourd under the neck on the left thigh, and the carved, gilded yali head at the neck’s end.',
  partsIdle: 'The fingers pluck a melody string; the string vibrates against the broad bridge; the bridge drives the top plate over the big resonator; the plate makes most of the sound — the next step shows how.',
  radiator: 'top plate',
  strikes: [
    { id: 'near', label: 'CLOSE TO THE BRIDGE', mm: 60, blurb: 'About 6 cm from the bridge — the brightest place.' },
    { id: 'usual', label: 'NEAR THE NECK’S START', mm: 150, blurb: 'Where the plate meets the neck — a typical place for the fingers to pluck.' },
    { id: 'middle', label: 'THE MIDDLE', mm: g.nut / 2, blurb: 'The exact middle of the open string.' },
  ],
  strikeDefault: 'usual',
  striker: 'FINGER',
  strikerPhrase: 'finger',
  soundReveal: 'The strings move very little air on their own: the broad bridge drives the TOP PLATE over the big resonator, and the plate makes most of the sound.',
  soundAfter: 'Then the strings, the plate and the resonator’s air keep ringing together — the BODY of the note — with the bridge’s buzz on top.',
  shapesNote2: 'This is an ideal string between rigid ends. A real veena string vibrates against its broad, flat bridge, which adds a buzzing brightness the ideal string does not have. The player sets that buzz; the mic does not. For the gamakas (bends), the player pulls the string sideways, which changes its pitch as it rings.',
  coupledNote: 'The plate bows in and out around the bridge, above the air in the resonator. This is a simplified picture of the plate’s lowest-pitched motion. The gourd under the neck is a support, not a second main soundboard.',
  setting: {
    kitA11y: 'The veena player from above, seated cross-legged on a rug: the resonator on the floor at the player’s right, the neck across the lap to the player’s left; a mridangam player beside them, and a tanpura player behind them.',
    kitIdle: 'The space around a seated veena player belongs to the player. Keep clear of the plucking hand over the plate, the little finger on the tala strings, the left hand moving along the long neck and pulling strings for gamakas, the crossed legs, and the gourd on the thigh.',
    leftHanded: 'A left-handed player may hold the veena mirrored: the neck goes the other way, and the areas to keep clear switch sides too.',
    stageA11y: 'A concert stage from above: the veena player on a rug, a mridangam beside them, a tanpura behind them, a side-fill monitor on a stand at the player’s right, a floor wedge in front, the PA at the front corners, and the audience beyond the edge of the stage.',
    studioA11y: 'A studio room from above: the veena player on a rug, no monitors, the walls around them.',
    stageIdle: 'There is a side-fill on a stand, a floor wedge in front, a percussionist beside the player, and the PA facing the audience. Use only the monitor level the player needs.',
    studioIdle: 'No monitors. A quiet room lets the veena’s decay and the drone strings be heard as part of the sound.',
    before: [
      { title: 'ASK THE PLAYER FIRST', text: 'Which veena — a Saraswati veena, or another form? Ask to hear low and high melody, gamakas, open drone strokes, soft playing, the strongest strokes and a note left to ring until it fades. Hear it unamplified, and ask how much buzz and drone the player wants. Let the player settle into their normal posture before you move any stand — never ask them to turn the veena for the mic.' },
      { title: 'NAME EVERY PATH', text: 'A microphone in the room picks up the veena’s sound through the air. A built-in pickup or a contact sensor is a separate electrical path. Follow the wiring instructions that come with that device. Label each one for what it is.' },
    ],
  },
  workedZone: { veena: 'plate' },
  workedLine: 'This starting point sits near {line}, the line that runs straight out from the plate. The mic is above the plate and in front of it.',
  workedAim: 'Aim at a broad area around the middle of the plate, on the far side of the bridge from the neck, not straight at one bridge point — the lab accepts your aim while the mic’s axis, the line it points along, meets the plate within about 7 cm of the middle of that area.',
  clearWhat: 'the plucking hand and arm, the left hand along the neck, the gourd on the thigh, the yali and the player’s view',
  placementReveal: 'Turning the mic toward the bridge tends to bring more of each note’s start, and maybe more click or buzz. A broad view of the plate tends to bring more body. Farther back, the mic hears more of the room and the ensemble. Every veena and room differs, so “it depends on this veena” is fair too. Each zone’s TENDS TO HEAR line is an idea to check by ear, not a promised result.',
  typeNotes: {
    sdcCard: 'Ideas to try: begin over the plate, out of the hand’s reach; then change one thing — turn the mic a little toward the bridge, or move it back a little — and listen to a melody, a gamaka, a tala stroke and a full decay each time.',
    instDynCard: 'Ideas to try with a dynamic mic: on a stage, begin with the mic over the plate. If you move it closer, listen for the extra bass of the proximity effect.',
  },
  learnSeparate: 'Distance from the plate, position along the veena and angle are separate variables: change one at a time and compare at matched levels. Distances are measured to the mic’s FRONT, square to the plate, and rounded to about 5 mm.',
  learnTendencies: 'A mic over the middle of the plate, on the far side of the bridge from the neck, gives a starting blend. Turned toward the bridge, it hears more articulation. Closer, it hears mostly one small spot on the plate, and the player’s movements change the sound more. Farther back in a good room, it hears more of the room. A second mic toward the drone side is optional — check it in mono.',
  context: {
    zone: 'plate',
    shield: C15_SHIELD,
    plan: { u0: -1800, u1: 1300, v0: -700, v1: 1100 },
    side: { u0: -1800, u1: 1300, v0: -1000, v1: 340 },
    frontIds: ['wedge'],
    looking: 'From above · mic over the plate',
    points: [
      { title: 'LOOKING DOWN', text: 'A mic over the veena looks down at the plate, so its rear faces the ceiling. The mic’s rejection can face a side-fill at head height. A floor wedge in front is out to the side of the mic, where a cardioid or supercardioid has no null.' },
      { title: 'ONE MIC FIRST', text: 'Live, start with one directional mic, in the closest safe spot over the plate that still picks up a balanced sound. Add a second live mic only if it is worth the extra spill.' },
      { title: 'STUDIO', text: 'Listen to the plate mic before adding channels; compare it with a mic farther back if the room helps. Listen to both the melody and the drone — one bass note does not tell you how the whole instrument sounds.' },
      { title: 'A PICKUP', text: 'Label a built-in pickup separately, and test its level, its input and its feedback in the sound system you will really use. It does not sound exactly like the veena heard through the air.' },
    ],
    body: 'With a monitor at the side, you can aim the pattern’s rejection toward it, but patterns often reject least at low frequencies.',
    studioId: 'vn.ctx.studio',
    studioPrompt: 'A quiet studio, solo veena: what do you listen to before adding a second mic?',
    studioNote: 'In a quiet room, a mic farther back blends the veena with the room. You can try many placements, stopping the player before each move. Switch back to LIVE for the side-fill exercise.',
  },
  twoMic: {
    A: 'plate',
    B: 'bridge',
    learn: [
      'A second veena mic toward the drone side, or a pair in front, is optional. Add either one only for a clear reason. Keep the plate mic as the main sound, and keep the extra mics only if they add clearer tala strokes or a sense of space the music needs.',
      'When you add a second mic, solo each mic. Then hear the pair in MONO at matched levels, and listen to the attack, the sustained melody and the drone. Move or rebalance the second mic if the body or decay turns hollow; flipping the polarity is a useful test, but it does not remove a timing difference.',
    ],
  },
  practice: { prefix: 'vn', mixedIntro: 'Three cards from earlier modules, mixed: a reference point, a pattern’s null, and polarity versus delay.' },
  words: familyWords(VEENA_N),
});

/** Mic B on the two-mic page: the lesson's optional support toward the
 *  drone (tala) side — closer, over the neck's start, aimed at the side
 *  bridge — so the pair's paths differ as a real pair's would. */
const P = C15_BUILT.scene.posture.P;
export const TALA_SUPPORT_POSE = poseAimedAt(P({ x: 170, y: 200, z: 240 }), P({ x: 40, y: 55, z: 0 }));

export const C15_COPY: LessonCopy = {
  ...base,
  axes: { ...base.axes, x: { plus: "toward the yali", minus: "toward the resonator", label: "ALONG", blurb: "Along the veena, toward the yali (the player’s left) or the resonator." } },
  twoMic: { ...base.twoMic, B: { typeId: 'sdcCard', pattern: 'cardioid', pose: TALA_SUPPORT_POSE } },
  // The veena's face points UP: from above it is seen face-on, not edge-on.
  instrument: { ...base.instrument, partsLooking: { side: 'Front view · the veena and the player', top: 'From above · the top plate face-on' } },
  context: {
    ...base.context,
    target: 'sidefill',
    targetWord: 'side-fill',
    prompt: 'The side-fill stays where the player needs it. Turn the MIC (AIM) or change its PATTERN until the side-fill sits where the mic rejects the most sound — while the mic still looks down at the veena.',
    activityDone: 'done — your aim or pattern put the side-fill in a null',
    cardioidReveal: 'What you just saw: a cardioid rejects the most sound from directly behind it (180°). When the mic looks down at the veena, its rear faces the ceiling. The side-fill sits partly behind the mic and partly to its side.',
  },
  sound: {
    ...base.sound,
    cells: [
      { k: 'STRING', at: ['PULLED', 'SWINGING', 'SWINGING', 'SWINGING'], flex: 1.1 },
      { k: 'TOP PLATE', at: ['AT REST', 'BARELY', 'DRIVEN', 'RADIATING'], flex: 1.2 },
      { k: 'SOUND', at: ['—', 'FAINT', 'BUILDING', 'LEAVING'], flex: 1 },
    ],
    subject: 'From above: the top plate of the veena',
    looking: { veena: 'From above · the top plate and the strings' },
  },
};
