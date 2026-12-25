/**
 * B04 BOOM AND CAMERA-MOUNTED PICKUP — the shared pages' words
 * (engine/model/copy.ts), on the voice family's words (shared/voice/
 * voiceCopy.ts) with the lesson's own: a talker standing on camera, a boom
 * just outside the frame, the camera's own mic, a safety lav, the PA live.
 * Starting-points voice (owner ruling 2026-10-04): no sources, brands or
 * badges. Every number is from boom_camera/SOURCES.md, DERIVED from the
 * drawn frame, or a named drawing default (CORRECTIONS_LOG "L7G2").
 */
import type { LessonCopy } from '../../engine/model/copy.ts';
import { standingVoiceCopy } from '../shared/voice/voiceCopy.ts';
import { SAFETY } from '../shared/broadcast/boomPole.ts';

const INTRO = 'This lesson is about a microphone held near a talker but kept out of the picture — on a boom just outside the frame — and about the mic on the camera itself. First you meet the talker and the shot: where the voice leaves, where the frame ends and the boom can go, and what changes with a head turn or a second talker. Then come real starting setups drawn around the talker, followed by the microphones, a worked example and your own placements. Nothing here makes a sound: the lab is silent and shows the physics instead.';

const BASE = standingVoiceCopy({
  what: 'a talker on camera',
  startIntro: INTRO,
  worked: { studio: 'b4.above', live: 'b4.above' },
  liveZone: 'b4.above',
  pairA: 'b4.above',
  pairB: { p: { x: 0, y: 0, z: 0 }, az: 0, el: 0 },
  practice: { gain: 'b4.prac.gain', second: 'b4.prac.3', mixed: ['b4.mix.1', 'b4.mix.2', 'b4.mix.3'], mixedIntro: 'Three cards from earlier modules, mixed: the frame line, the two talkers, and polarity versus delay.' },
  before: [
    { title: 'ASK FOR THE WIDEST FRAME', text: 'Before you place any mic, ask the camera operator for the widest active frame and every camera angle. Ask when the shot will change or the camera will move, and where the light and its shadows fall. Mark the speaking places and the turns. Then choose the closest safe place those allow — and check the picture there.' },
    { title: 'THE STAND AND THE POLE', text: `${SAFETY.overPeople} ${SAFETY.rigged}` },
    { title: 'OUTDOORS', text: `${SAFETY.powerLines} ${SAFETY.weather}` },
    { title: 'LIVE: NO UNCONTROLLED FEEDBACK', text: 'A boom at a public event hears the PA too. Check its working position and pattern with the system’s operator at a safe level; bring it up only to its working level. If it starts to ring, pull it down at once, then move or re-aim the mic. Ringing out a system (making it ring on purpose to find the problem frequencies) is only the system operator’s job.' },
  ],
  studio: {
    id: 'b4.ctx.studio',
    prompt: 'You are recording an interview in a quiet studio, with no loudspeakers and a close shot. What is a fair first mic for the talker?',
    note: 'With no PA there is nothing to reject but the room. Keep the boom as close as the frame allows, on its own channel, and add a safety lav on its own track if the talker agrees. Switch to LIVE for the PA exercise.',
  },
  contextPoints: [
    { title: 'STUDIO', text: 'With no PA, keep the boom as close as the frame allows. The room and the light are the limits. A compact directional mic may sound smoother than a shotgun among reflections.' },
    { title: 'LIVE', text: 'A boom near a public PA hears it too. Check its working position and pattern with the system’s operator, and keep as few mics open as you can.' },
    { title: 'THE CAMERA’S MIC', text: 'It is as far from the talker as the camera: use it as a reference or a backup, not as the main mic for a distant talker.' },
    { title: 'TIRED ARMS', text: `${SAFETY.fatigue}` },
  ],
});

export const B04_COPY: Partial<LessonCopy> = {
  ...BASE,
  variantKey: 'SHOT',
  variantShort: { close: 'close shot', wide: 'wider shot', live: 'live' },
  sceneSubject: { close: 'a talker standing on camera, a close shot', wide: 'a talker standing on camera, a wider shot', live: 'a talker filmed on a stage, the PA at the corner' },
  viewTag: { side: 'SIDE · FROM THE TALKER’S RIGHT', top: 'TOP · FROM ABOVE' },
  axes: {
    x: { plus: 'toward the camera', minus: 'toward the talker', label: 'IN–OUT', blurb: 'Out from the talker toward the camera, or back. Distances are read from the lips.' },
    y: { plus: 'lower', minus: 'higher', label: 'HEIGHT', blurb: 'Up or down. The lips are at height 0: above them are the head and the frame’s top edge.' },
    z: { plus: 'to talker’s right', minus: 'to talker’s left', label: 'ACROSS', blurb: 'Toward the talker’s right or left — the operator stands on their left.' },
  },
  instrument: {
    ...BASE.instrument!,
    figureBadge: 'A talker on camera · every part named',
    figureLabel: 'A talker standing in profile, a camera on a tripod in front, a boom operator outside its frame.',
    partsBadge: 'A talker on camera · tap a part to name it',
    partsLooking: { side: 'Side view · from the talker’s right', top: 'Top view · from above' },
    partsIdle: 'The voice leaves through the mouth — every distance is read from the lips. Around the talker are the camera and its frame, the boom operator and, in the LIVE scene, the PA. Tap any of them.',
    variantNotes: {
      close: 'CLOSE SHOT: the camera 2.2 m in front, head and shoulders. Switch SHOT to see the wider shot or the stage.',
      wide: 'WIDER SHOT: the camera moved back to 3.6 m, the talker from the waist up with room around them — the frame’s top is higher.',
      live: 'LIVE: the close shot for the broadcast; the PA at the stage’s front corner faces the audience, but sound from its back and side reaches the stage.',
    },
  },
  setting: {
    ...BASE.setting!,
    kitA11y: 'A talker on camera, from above.',
    kitLanding: 'Tap anything around the talker. There is nothing to answer yet.',
    kitIdle: 'Everything here is part of the talker, the picture or the crew, or is something a mic can hear.',
    stageA11y: 'A talker on a stage, from above.',
    studioA11y: 'A talker in a studio, from above.',
    stageIdle: 'The PA faces the audience, but sound from its back and side reaches the stage.',
    studioIdle: 'No loudspeakers: the room and the frame are the limits.',
  },
  placement: {
    ...BASE.placement!,
    workedZone: { close: 'b4.above', wide: 'b4.above.wide', live: 'b4.above' },
    workedAim: 'Aim it at the mouth — the lab accepts your aim while the mic points within about {tol}° of the lips. The operator re-aims it as the talker turns.',
    workedClear: 'Clear of the picture and of people: the mic, the pole and any shadow stay outside every frame; the pole and the operator stay clear of the talker, and nothing swings above anyone. Clearance comes first, before any suggested distance.',
    reveal: 'Above tends to sound the most natural; below, more chest and floor; beside, more of the room at head height; the camera’s mic, the most room of all. Rooms vary, so “it depends on this room” is fair too. Each zone’s TENDS TO HEAR line is an idea to check by ear.',
    typeNotes: {
      locBoomSgCap: 'Ideas to try with the short shotgun: as close as the frame allows, aimed at the mouth; then compare a compact directional mic in the same place if the room is reflective.',
      locBoomHyper: 'Ideas to try with a compact hypercardioid: put it in the same place as the shotgun and match the loudness, then listen to the reflected speech and the room behind the talker.',
      locBoomFur: 'Ideas to try outdoors: the shotgun in its basket and fur for the wind — it does not keep rain out.',
      camMic: 'Ideas to try with the camera’s mic: use it as a reference track. Compare it with the boom at matched loudness, first with the camera close, then with it moved back.',
      locLav: 'Ideas to try with a safety lav: centered on the chest, on its own track. Compare it with the boom, but do not sum the two out of habit.',
    },
    note: 'The picture first: ask for the widest frame, and check the picture with the mic in its exact place. Never swing a mic, a clamp or a cable over the audience; nothing hangs over people unless a qualified rigger sets and secures it.',
    learn: {
      intro: 'What you just did, in words. After our research, each blue zone is where we suggest you begin with your chosen mic on a talker on camera, measured from the lips to the front of the mic (for a shotgun, to its capsule). They are starting points, not rules — move from there and listen. Experimentation is encouraged: every shot, room and voice is different.',
      separate: 'The side the boom comes from, its distance and its aim are separate variables: change one at a time, with the talker speaking and turning as they really will. Distances are measured to the mic’s front or, for a shotgun, to its capsule, about 20 cm behind the tip. Distances under 1 m are rounded to about 5 mm, and longer ones to bigger steps, so don’t read them to the millimeter. From 3 m up, the value in parentheses is in feet, not inches.',
      clearance: 'Clearance comes first: keep the mic, the pole and any shadow outside every frame, and keep the pole and the operator clear of the talker. The mic may sit above the frame, held steady and clear of every head; nothing goes over the audience.',
      tendencies: 'Moving closer tends to bring more voice and less room; the shotgun’s narrower pickup in the highs does not make it reach farther; a wider shot means the boom sits farther away. These are tendencies, and rooms vary.',
    },
  },
  context: {
    ...BASE.context!,
    variant: 'live',
    zone: 'b4.above',
    typeId: 'locBoomHyper',
    patterns: [
      { id: 'supercardioid', label: 'short shotgun (drawn as a supercardioid)', typeId: 'locBoomSgCap' },
      { id: 'hypercardioid', label: 'compact hypercardioid', typeId: 'locBoomHyper' },
    ],
    micNoun: 'A boom mic',
    shield: [],
    azMax: 60,
    elMax: 45,
    aimBlurb: 'Turn the boom mic up to 60° either way — the mouth stays in front of the mic, a little off its axis.',
    plan: { u0: -600, u1: 2650, v0: -2400, v1: 900 },
    side: { u0: -600, u1: 2650, v0: -800, v1: 1620 },
    target: 'pa',
    targetWord: 'PA',
    badgeWhere: 'the PA where a stage often puts it',
    looking: 'The talker on a stage · the PA at the stage’s front corner, on their left',
    prompt: 'The PA stays where the show needs it. Turn or tilt the boom mic (AIM), or change its PATTERN, until its rejection faces the PA — while the mic still points at the mouth.',
    activityDone: 'done — your aim or pattern put the PA in a null',
    cardioidReveal: 'What you just saw: when a boom mic is aimed down at the mouth from above and to the left, its rear points up and out toward that front corner. The PA there falls well off the mic’s axis, near where the mic rejects sound most: about 125° around for a supercardioid, about 110° for a hypercardioid. The aim and the pattern decide how close the PA comes to that angle.',
    shieldNote: 'The talker and the stage reflect the PA’s sound too, and the free-field pattern (how the mic hears in open air) cannot show that. Check it with the system’s operator at a safe level.',
    learn: {
      ...BASE.context!.learn,
      intro: 'These are examples to compare, not rules. The talker is the same, but the room, the shot and the PA change.',
      body: 'Live, a boom hears the PA as well as the talker: choose its place and aim its rejection so it hears less of the PA. Keeping as few mics open as you can helps even more.',
      warn: 'No mic position alone prevents feedback: the pattern, the open mics, the PA’s place and level and the room all matter. Feedback is made on purpose only to ring out a system (to find the frequencies that feed back and turn them down), and only by the system’s operator, at a controlled level.',
    },
  },
  twoMic: {
    variant: 'close',
    label: 'The boom and the safety lav',
    A: { typeId: 'locBoomSgCap', pattern: 'supercardioid', zone: 'b4.above' },
    B: { typeId: 'locLav', pattern: 'omni', zone: 'b4.lav' },
    learn: [
      'A boom for the program and a lav as a safety track hear the same voice — the lav first, close on the chest, the boom a little later from above. When the two are summed, some frequencies cancel (comb filtering).',
      'Listen to each alone, then any sum in MONO. Choose the intended channel and keep the other on its own track. A polarity switch is only a test — it never removes a delay, and a guessed delay lines up only one position.',
    ],
    warn: 'This simplified graph treats the mouth as one point and both mics as hearing the same sound. A boom and a lav hear very different mixes of voice, chest and room — read the notch POSITIONS (they follow from the arrival-time difference) and treat their depths as a rough guide. Judge by ear, in mono.',
  },
  terms: {
    ...BASE.terms!,
    instrument: 'the talker',
    startIntro: INTRO,
    startNew: 'Good — NEXT takes you through the talker and the frame first. You can change this choice here at any time.',
    otherRef: 'Every starting point here is measured from the lips, where the voice leaves, to the front of the mic. On a shotgun, it is measured to the capsule, about 20 cm behind the tip. A boom’s place is set by the frame: as close as the picture allows.',
    clipMount: 'Mount: a boom pole held by an operator outside the frame (a suspension on its end), the camera’s shoe, or a clip on the clothes',
    standMount: 'Mount: a boom stand set up and secured by trained crew',
    observation: 'Use this sheet with a real talker and crew. Get their agreement first. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
  },
};
