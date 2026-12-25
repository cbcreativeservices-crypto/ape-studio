/**
 * B02 NEWS ANCHORS AND SEATED INTERVIEWS — the shared pages' words
 * (engine/model/copy.ts), on the voice family's words (shared/voice/
 * voiceCopy.ts) with the lesson's own: an anchor and a guest seated at a
 * desk on camera, lavs, a fixed boom, desk mics, a public interview's PA.
 * Starting-points voice (owner ruling 2026-10-04): no sources, brands or
 * badges. Every number is from news_anchor/SOURCES.md, DERIVED from the
 * drawn frame, or a named drawing default (CORRECTIONS_LOG "L7G2").
 */
import type { LessonCopy } from '../../engine/model/copy.ts';
import { standingVoiceCopy } from '../shared/voice/voiceCopy.ts';
import { SAFETY } from '../shared/broadcast/bodyWorn.ts';

const INTRO = 'This lesson is about miking a seated anchor and a guest on camera — a lav on the chest, a hidden lav, a boom just outside the shot, a mic on the desk — and keeping each voice clear through turns, papers and a live program. First the anchor and the desk: where the voice leaves, what a head turn does to each mic, where the frame lets a boom go, the desk’s bounce and every open mic; then real starting setups drawn on the anchor, the microphones, a worked example and your own placements. Nothing here makes a sound: the lab is silent and shows the physics instead.';

const BASE = standingVoiceCopy({
  what: 'a seated anchor or guest',
  startIntro: INTRO,
  worked: { studio: 'b2.lav', live: 'b2.lav' },
  liveZone: 'b2.goose',
  pairA: 'b2.boom',
  pairB: { p: { x: 0, y: 0, z: 0 }, az: 0, el: 0 },
  practice: { gain: 'b2.prac.gain', second: 'b2.prac.3', mixed: ['b2.mix.1', 'b2.mix.2', 'b2.mix.3'], mixedIntro: 'Three cards from earlier modules, mixed: the frame, the desk, and polarity versus delay.' },
  before: [
    { title: 'THE SHOT, THE MOVES, THE ROOM', text: 'Before any mic: ask about the widest frame, the camera moves, the lighting and the likely turns — to the camera, to the guest, down to the script. Listen at the seat for fans, the bounce off a hard desk and the sound of the room; note who handles paper or a tablet.' },
    { title: 'ASK FIRST — CONSENT AND WARDROBE', text: `${SAFETY.consent} ${SAFETY.wardrobe} ${SAFETY.skin}` },
    { title: 'THE STAND AND POWER', text: `A fixed boom stand over a seated person is set up and secured by trained crew before anyone sits beneath it. ${SAFETY.phantom}` },
    { title: 'LIVE: NO UNCONTROLLED FEEDBACK', text: 'In a public interview with a PA, bring each mic up only to its working level with the responsible operator; if it starts to ring (feedback), pull it down at once and fix the mic’s place and aim — ringing out the system is the operator’s job.' },
  ],
  studio: {
    id: 'b2.ctx.studio',
    prompt: 'A recorded news interview in a quiet studio, no loudspeakers, a two-shot. What is a fair first setup?',
    note: 'With no PA, a lav each — centered, on separate labeled channels — is a place to begin; a boom just outside the frame can carry the program with the lavs as fallbacks. Switch back to LIVE for the PA exercise.',
  },
  contextPoints: [
    { title: 'NEWS SET', text: 'Most news sets do not play the anchor through a loudspeaker on the set. The lavs, a boom outside the frame and a desk mic can all work, each for a reason.' },
    { title: 'PUBLIC INTERVIEW', text: 'With an audience and a PA, every open mic hears the loudspeakers. Use closer mics, keep as few open as you can, and turn each directional mic’s rejection toward the PA.' },
    { title: 'A CHANNEL EACH', text: 'Separate, labeled channels for the anchor and the guest; mute the unused one when the show’s format allows it.' },
    { title: 'THE FALLBACK', text: 'A tested second mic, checked on its own, with a clear cue for switching — never two unverified mics summed.' },
  ],
});

export const B02_COPY: Partial<LessonCopy> = {
  ...BASE,
  variantKey: 'SHOT',
  variantShort: { close: 'close shot', twoShot: 'two-shot', public: 'public interview' },
  sceneSubject: { close: 'an anchor at a desk, close on camera', twoShot: 'an anchor and a guest at a desk, a two-shot', public: 'an anchor and a guest at a desk, an audience and a PA' },
  viewTag: { side: 'SIDE · FROM THE ANCHOR’S RIGHT', top: 'TOP · FROM ABOVE' },
  axes: {
    x: { plus: 'toward the camera', minus: 'toward the anchor', label: 'IN–OUT', blurb: 'Out from the anchor over the desk toward the camera, or back. Distances are read from the lips.' },
    y: { plus: 'lower', minus: 'higher', label: 'HEIGHT', blurb: 'Up or down. The lips are at height 0: below them the chest, then the desk top (45 cm down); above them the frame’s top edge.' },
    z: { plus: 'toward the guest', minus: 'away from the guest', label: 'ACROSS', blurb: 'Toward the anchor’s right, where the guest sits, or their left.' },
  },
  instrument: {
    ...BASE.instrument!,
    figureBadge: 'An anchor at a desk · every part named',
    figureLabel: 'An anchor in a jacket, seated at a desk and seen from the right, with a camera in front.',
    partsBadge: 'An anchor and a guest · tap a part to name it',
    partsLooking: { side: 'Side view · from the anchor’s right', top: 'Top view · from above' },
    partsIdle: 'Each voice leaves through the talker’s mouth — every distance is read from the lips. Around the anchor: the desk, a gooseneck’s base, the guest, the camera and, in the PUBLIC scene, the PA. Tap any of them.',
    variantNotes: {
      close: 'CLOSE: the camera close on the anchor, head and shoulders; the guest beside them, out of the picture. Switch SHOT to see the two-shot or a public interview.',
      twoShot: 'TWO-SHOT: the same camera with a wider view and both people in the picture. The top of the frame is higher.',
      public: 'PUBLIC: the two-shot, an audience in front; the PA at the stage’s front corner faces them, but every open mic on the set hears it.',
    },
  },
  setting: {
    ...BASE.setting!,
    kitA11y: 'An anchor and a guest at a desk, from above.',
    kitLanding: 'Tap anything at the desk. There is nothing to answer yet.',
    kitIdle: 'Everything here is a talker, the desk or something on it, the picture, or something a mic can hear.',
    stageA11y: 'An anchor and a guest at a desk with an audience, from above.',
    studioA11y: 'An anchor and a guest at a desk in a studio, from above.',
    stageIdle: 'The PA faces the audience, but sound from its back and side reaches the desk.',
    studioIdle: 'No loudspeakers: the desk, the papers, the room and the other talker are what a mic hears besides the voice of its own talker.',
  },
  placement: {
    ...BASE.placement!,
    workedZone: { close: 'b2.lav', twoShot: 'b2.lav', public: 'b2.lav' },
    workedAim: 'An omni lav’s aim matters little — point it up toward the mouth; the lab accepts your aim while the mic points within about {tol}° of the lips. A boom or a desk mic is aimed at the mouth.',
    workedClear: 'Clear of the anchor’s movement and the picture: the lav on a firm edge, off the jacket, the hair and the jewelry, its cable looped; a boom outside every frame; a desk mic’s base away from the papers. Clearance comes first, before any suggested distance.',
    reveal: 'A chest lav stays close below the mouth but hears the clothes, and a turn or a look down changes its distance and angle; a boom from above sounds open but must stay outside the frame; a raised desk mic hears the desk’s bounce; a boundary on the desk hears more room. Desks and voices vary, so “it depends on this set” is fair too. Each zone’s TENDS TO HEAR line is an idea to check by ear.',
    typeNotes: {
      locLav: 'Ideas to try with a lav: centered on a firm edge first, then — only if the shot needs it — hidden under one layer, compared at matched loudness.',
      shotgunShort: 'Ideas to try with the fixed boom’s short shotgun: its tube’s tip just outside the widest frame, aimed at the mouth. Distances are measured to its capsule.',
      compactHyper: 'Ideas to try with a compact hypercardioid on the boom: start just outside the widest frame, aimed at the mouth, and compare it with the short shotgun at matched loudness. It often sounds smoother among a studio’s reflections.',
      bcGoose: 'Ideas to try with a gooseneck: its capsule raised toward the mouth but a little below mouth level; the base away from the papers.',
      bcGooseSuper: 'Ideas to try with a supercardioid gooseneck: it rejects sound best toward its rear, but off to each side rather than straight behind — check where the PA sits.',
      bcBoundaryDesk: 'Ideas to try with a boundary on the desk: its front toward the anchor, its opening clear, nothing on it — and check its actual pattern.',
    },
    note: 'Ask first: a lav goes on a person only with their agreement and wardrobe’s; nothing on skin except an adhesive made for skin. A fixed boom stand over a seated person is set up and secured by trained crew.',
    learn: {
      intro: 'What you just did, in words. After our research, each blue zone is where we suggest you begin with your chosen mic on a seated anchor or guest, measured from the lips to the front of the mic. They are starting points, not rules — move from there and listen. Experimentation is encouraged: every shot, desk and voice is different.',
      separate: 'Where the mic is (on the chest, above, or on the desk), its distance and its angle off the mouth are separate variables: change one at a time, with the anchor reading, turning and handling papers as they really will. Distances are measured to the mic’s front (for a short shotgun, to its capsule). Distances under 1 m are rounded to about 5 mm, and longer ones to bigger steps. From 3 m up, the value in parentheses is in feet, not inches.',
      clearance: 'Clearance comes first: off the clothes and the face, outside every frame, the base away from the papers and the hands.',
      tendencies: 'A chest lav stays about the same distance from the mouth, sounds a little chest-heavy and hears the clothes. A boom above sounds open, hears more room and stays out of the picture. A raised desk mic is closer but hears the desk’s bounce. A boundary sits low and hears more room and papers. These are tendencies, and sets vary.',
    },
  },
  context: {
    ...BASE.context!,
    variant: 'public',
    zone: 'b2.goose',
    typeId: 'bcGoose',
    patterns: [
      { id: 'cardioid', label: 'cardioid', typeId: 'bcGoose' },
      { id: 'supercardioid', label: 'supercardioid', typeId: 'bcGooseSuper' },
    ],
    micNoun: 'A gooseneck',
    shield: [],
    azMax: 60,
    elMax: 45,
    aimBlurb: 'Turn the gooseneck’s capsule up to 60° either way — the mouth stays in front of the mic, a little off its axis.',
    plan: { u0: -700, u1: 3000, v0: -2000, v1: 1700 },
    side: { u0: -700, u1: 3000, v0: -1100, v1: 1260 },
    target: 'pa',
    targetWord: 'PA',
    badgeWhere: 'the PA where a stage often puts it',
    looking: 'A public interview at the desk · the PA at the stage’s front corner, on the anchor’s left',
    prompt: 'The PA stays where the show needs it. Turn or tilt the gooseneck’s capsule (AIM), or change its PATTERN, until the PA sits where the mic rejects the most sound — while the capsule still points at the mouth.',
    activityDone: 'done — your aim or pattern put the PA in a null',
    cardioidReveal: 'What you just saw: a gooseneck below the mouth, aimed up at it, points its rear down and forward over the desk — the PA, high at the stage’s corner, sits off to the side of that. A supercardioid rejects sound best toward its rear, but off to each side rather than straight behind. Your aim decides how close the PA comes to that direction.',
    shieldNote: 'The desk, the talkers and the room reflect the PA’s sound too, and the free-field pattern drawn here (as in open air) cannot show that. Check it with the system’s operator at a safe level.',
    learn: {
      ...BASE.context!.learn,
      intro: 'These are examples to compare, not rules. The anchor is the same, but the set, the shot and the PA change.',
      body: 'In a public interview the PA is a loudspeaker every open mic hears. Use close mics, keep as few open as possible and aim each pattern’s rejection at the PA. Together these do more than any single trick.',
      warn: 'No mic position alone prevents feedback: the pattern, the open mics, the PA’s place and level and the room all matter. Feedback is made on purpose only to ring out a system (to find the frequencies that feed back and turn them down), and only by the system’s operator, at a controlled level.',
    },
  },
  twoMic: {
    variant: 'close',
    label: 'The fixed boom and the anchor’s lav',
    A: { typeId: 'shotgunShort', pattern: 'supercardioid', zone: 'b2.boom' },
    B: { typeId: 'locLav', pattern: 'omni', zone: 'b2.lav' },
    learn: [
      'A boom for the program and a lav as a safety track both hear the anchor — the lav first, close on the chest, the boom a little later from above. When the two are summed, some frequencies cancel (comb filtering).',
      'Listen to each alone, then any sum in MONO. Use the intended channel; keep the other on its own track with a clear cue for switching. A polarity switch is only a test — it never removes a delay.',
    ],
    warn: 'This simplified graph treats the mouth as one point and both mics as hearing the same sound. A boom and a lav hear very different mixes of voice, chest and room — read the notch POSITIONS (they follow from the arrival-time difference) and treat their depths as a rough guide. Judge by ear, in mono.',
  },
  terms: {
    ...BASE.terms!,
    instrument: 'the anchor',
    startIntro: INTRO,
    startNew: 'Good — NEXT takes you through the anchor, the frame and the desk first. You can change this choice here at any time.',
    otherRef: 'Every starting point here is measured from the lips — where the voice leaves — to the front of the mic: the capsule of a lav, the capsule behind a short shotgun’s tube, the front of a desk mic.',
    clipMount: 'Mount: a clip on a firm clothing edge (a lav), or a gooseneck from its base on the desk',
    standMount: 'Mount: a fixed boom stand with a level arm that comes in from the side, set up and secured by trained crew',
    observation: 'Use this sheet with a real anchor and guest. Get their agreement first, and the wardrobe team’s too. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
  },
};
