/**
 * B10 SIDELINE AND POST-EVENT INTERVIEWS — the shared pages' words
 * (engine/model/copy.ts), on the voice family's words (shared/voice/
 * voiceCopy.ts) with the lesson's own: the reporter and the guest, the
 * handoff, the sideline, two handhelds, the post-event mark. The safety rows
 * come from the ONE sports safety card (shared/sports/safety.ts), worded
 * once. Starting-points voice (owner ruling 2026-10-04): no sources, brands
 * or badges (CORRECTIONS_LOG "L7B-G1").
 */
import type { LessonCopy } from '../../engine/model/copy.ts';
import { standingVoiceCopy } from '../shared/voice/voiceCopy.ts';
import { SPORTS_SAFETY } from '../shared/sports/safety.ts';

const INTRO = 'This lesson is about miking a sports interview — at the sideline, seconds after play; with two handheld mics; and at a post-event mark, the set spot where a guest stands to talk. First you meet the two people and the place: where the voices leave, how one handheld moves between them, and what every open mic hears. Then you see real starting setups drawn on the guest and the reporter, the microphones, a worked example and your own placements. Nothing here makes a sound: the lab is silent and shows the physics instead.';

const BASE = standingVoiceCopy({
  what: 'a guest at an interview',
  startIntro: INTRO,
  worked: { studio: 'b10.hand', live: 'b10.hand' },
  liveZone: 'b10.hand',
  pairA: 'b10.hand',
  pairB: { p: { x: 0, y: 0, z: 0 }, az: 0, el: 0 },
  practice: { gain: 'b10.prac.gain', second: 'b10.prac.3', mixed: ['b10.mix.1', 'b10.mix.2', 'b10.mix.3'], mixedIntro: 'Three cards from earlier modules, mixed: a shotgun from the stands, the radio frequencies, and polarity versus delay.' },
  before: [
    { title: 'PLAN THE POSITION BEFORE THE HANDOFF', text: 'Confirm the permitted interview zone, the camera’s framing, the cable or radio path, the program feed and who moves the mic. Mark where the reporter and the guest stand, the crowd and the PA, the wind, and the nearest clear exit.' },
    SPORTS_SAFETY.play,
    SPORTS_SAFETY.approval,
    { title: 'ASK ABOUT THE GUEST', text: 'Are they walking, out of breath, wearing a helmet or a head covering, or carrying equipment? Do uniform rules apply to them? Rehearse with the camera operator so the mic stays close without hiding the face or hitting the lens.' },
    SPORTS_SAFETY.weather,
    SPORTS_SAFETY.lightning,
    { title: 'STOP OR MOVE', text: 'If play, the crowd or the weather makes the spot unsafe, or the venue’s staff tell you it is unsafe, stop the interview or move it. Never follow a guest into an unapproved area for a better angle.' },
  ],
  studio: {
    id: 'b10.ctx.studio',
    prompt: 'A scheduled post-event guest stands in front of a backdrop, and you have time to prepare. What is a fair first setup?',
    note: 'At a post-event mark there is time: a body mic that the guest and the event have approved, or a boom held outside the frame — each on its own channel. Switch back to LIVE for the PA exercise.',
  },
  contextPoints: [
    { title: 'CLOSE TO THE SPEAKING MOUTH', text: 'Keep a handheld less than about 15 cm from whoever is speaking, and move it before the answer starts. No pattern makes up for a mic left far from the mouth.' },
    { title: 'THE PATTERN', text: 'An omni forgives small aiming errors; a cardioid or supercardioid hears less from the side but needs accurate aim — and a supercardioid has a small lobe behind: check where the PA sits.' },
    { title: 'WIND', text: 'Use a windscreen fit for the conditions; it is not waterproof. If the wind changes, have both people turn or move to a sheltered, permitted spot where the camera still has its shot and the exit stays clear.' },
    { title: 'THE LOUDEST WORDS', text: 'Leave input headroom for two voices at different levels, a shout or a close cheer. A filter cannot repair wind overload or lost consonants.' },
  ],
});

export const B10_COPY: Partial<LessonCopy> = {
  ...BASE,
  variantKey: 'WHERE',
  variantShort: { sideline: 'sideline', twoMics: 'two handhelds', postEvent: 'post-event' },
  sceneSubject: { sideline: 'a reporter and a guest at the sideline', twoMics: 'a reporter and a guest, each with a handheld', postEvent: 'a guest at a post-event mark in front of a backdrop' },
  viewTag: { side: 'SIDE · FROM THE GUEST’S RIGHT', top: 'TOP · FROM ABOVE' },
  axes: {
    x: { plus: 'toward the camera', minus: 'toward the guest', label: 'IN–OUT', blurb: 'Out from the guest toward the camera, or back toward them. Distances are read from the lips.' },
    y: { plus: 'lower', minus: 'higher', label: 'HEIGHT', blurb: 'Up or down. The lips are at height 0, with the chin and the chest below them.' },
    z: { plus: 'to guest’s right', minus: 'toward the reporter', label: 'ACROSS', blurb: 'Toward the guest’s right, or their left — where the reporter stands.' },
  },
  instrument: {
    ...BASE.instrument!,
    figureBadge: 'A reporter and a guest · every part named',
    figureLabel: 'A reporter and a guest standing side by side in front of a camera, the sideline behind them.',
    partsBadge: 'An interview · tap a part to name it',
    partsLooking: { side: 'Side view · from the guest’s right', top: 'Top view · from above' },
    partsIdle: 'The guest’s voice leaves through the mouth — every distance is read from the lips. Around the guest: the reporter, the camera, the play area, the exit, the PA, the crowd. Tap any of them.',
    variantNotes: {
      sideline: 'SIDELINE: one handheld in the reporter’s hand, moved to whoever speaks; the reporter’s headset for cues; the sideline and the play area behind; the exit route kept open.',
      twoMics: 'TWO HANDHELDS: the reporter and the guest each hold their own — each on its own channel, the unused one kept down.',
      postEvent: 'POST-EVENT: a mark in front of a backdrop — a body mic on a scheduled guest, with approval, or a boom held outside the frame.',
    },
  },
  setting: {
    ...BASE.setting!,
    kitA11y: 'A reporter and a guest, from above.',
    kitLanding: 'Tap anything around the interview. There is nothing to answer yet.',
    kitIdle: 'Everything around the interview is part of the two people’s space, the camera’s space or the play area, or it is something a mic can hear.',
    stageA11y: 'A sideline interview, from above.',
    studioA11y: 'A post-event mark, from above.',
    stageIdle: 'The crowd is all around, the PA is beyond the camera and the play area is behind, so keep the mic close to the speaking mouth.',
    studioIdle: 'The post-event mark is a controlled spot, with time to set up an approved body mic, or a boom outside the frame.',
  },
  placement: {
    ...BASE.placement!,
    workedZone: { sideline: 'b10.hand', twoMics: 'b10.hand', postEvent: 'b10.lav' },
    workedAim: 'Aim it at the speaking mouth — the lab accepts your aim while the mic points within about {tol}° of the lips.',
    workedClear: 'Keep the mic and its flag off both people’s faces and out of the lens’s way, with comfortable clearance from the lips. Clearance comes first, before any suggested distance.',
    reveal: 'Moving closer tends to bring more voice and less crowd, with more breath and handling noise. Farther away, or between two people, the mic tends to pick up more crowd, and the first word sounds distant. Voices and stadiums vary, so “it depends on this guest” is fair too. Each zone’s TENDS TO HEAR line is an idea to check by ear.',
    typeNotes: {
      bcFlagOmni: 'Ideas to try with the omni handheld: keep it close and follow the mouth; it forgives small aiming errors, but not distance.',
      bcFlagCard: 'Ideas to try with a cardioid handheld: keep its front on the speaking mouth — a voice off its front sounds duller and quieter.',
      bcFlagSuper: 'Ideas to try with a supercardioid handheld: aim carefully, and check where the PA sits against its small rear lobe.',
      bcHeadsetBoom: 'Ideas to try with the reporter’s headset: the capsule at the outside corner of their mouth, out of the breath; it hears the guest only distantly.',
      locLav: 'Ideas to try with a body mic: only with approval; the capsule clear of fabric, straps and gear; listen while the guest walks, turns and breathes hard after exertion.',
      locBoomSgCap: 'Ideas to try with the boom: as close as the frame allows, re-aimed as the guest turns; the pole’s sweep inside the approved area.',
    },
    note: 'Clearance comes first: nothing touches a face, the flag stays out of the lens’s way, and nobody steps into play or blocks a route.',
    learn: {
      intro: 'What you just did, in words. After our research, each blue zone is where we suggest you begin with your chosen mic at an interview, measured from the lips to the front of the mic. They are starting points, not rules — move from there and listen. Experimentation is encouraged: every voice, wind and stadium is different.',
      separate: 'Distance and the angle off the mouth’s axis are separate variables: change one at a time, with real questions and answers each time. Distances are measured to the mic’s FRONT or, for a shotgun, to its capsule, about 20 cm behind the tip. Distances under 1 m are rounded to about 5 mm, and longer ones to bigger steps, so don’t read them to the millimeter. From 3 m up, the value in parentheses is in feet, not inches.',
      clearance: 'Clearance comes first: keep the mic off the faces and out of the lens, stay inside the approved area, and keep the exit clear.',
      tendencies: 'A closer mic tends to sound fuller and drier, with more breath and handling noise. A mic farther away gets more crowd and wind. Below the mouth’s line, the pops are softer. These are tendencies, and voices vary.',
    },
  },
  context: {
    ...BASE.context!,
    variant: 'sideline',
    zone: 'b10.hand',
    typeId: 'bcFlagCard',
    patterns: [
      { id: 'omni', label: 'omni', typeId: 'bcFlagOmni' },
      { id: 'cardioid', label: 'cardioid', typeId: 'bcFlagCard' },
      { id: 'supercardioid', label: 'supercardioid', typeId: 'bcFlagSuper' },
    ],
    micNoun: 'An interview handheld',
    shield: [],
    azMax: 60,
    elMax: 45,
    aimBlurb: 'Turn the mic’s front up to 60° either way — the speaking mouth stays in front of the mic, a little off its axis.',
    plan: { u0: -1700, u1: 2900, v0: -1500, v1: 1900 },
    side: { u0: -1600, u1: 2900, v0: -1700, v1: 1640 },
    target: 'pa',
    targetWord: 'PA',
    badgeWhere: 'the PA where the venue hangs it',
    looking: 'The guest at the sideline · the PA high beyond the camera',
    prompt: 'The PA stays where the venue needs it. Turn or tilt the handheld (AIM), or change its PATTERN, until the PA sits where the mic rejects the most sound — while the mic still points at the guest’s mouth.',
    activityDone: 'done — your aim or pattern put the PA in a null',
    cardioidReveal: 'What you just saw: a cardioid rejects the most sound from directly behind it. When the mic is held below the mouth and aimed up at it, its rear points down and out toward the camera. Where the PA sits decides how much of it the mic hears. An omni rejects almost nothing.',
    shieldNote: 'The two people, the camera and the stadium reflect the PA’s sound too, and the free-field pattern (measured in open air) cannot show that. Listen to the actual program with the crowd in and the PA on.',
    learn: {
      ...BASE.context!.learn,
      intro: 'These are examples to compare, not rules. The voices are the same, but the place, the time to prepare, the crowd and the PA change.',
      body: 'At the sideline every open mic hears the crowd and the PA. You can aim a pattern’s rejection at the PA, but keeping the mic close to the speaking mouth helps more.',
      warn: 'No mic position alone makes a stadium quiet. Ringing out (finding and cutting the frequencies that feed back) is the PA operator’s job. If an interview mic feeds a local PA, bring it up only to its working level, and pull it down at once if you hear any ringing.',
    },
  },
  twoMic: {
    variant: 'twoMics',
    label: 'Two handhelds, one each',
    A: { typeId: 'bcFlagCard', pattern: 'cardioid', zone: 'b10.hand' },
    B: { typeId: 'bcFlagCard', pattern: 'cardioid', zone: 'b10.reporter' },
    learn: [
      'The reporter and the guest each hold their own mic, but each mic also hears the other voice — later and quieter. In the mix, one voice arrives twice.',
      'Listen to each channel alone, then to both together in MONO. A hollow sound means some frequencies cancel: keep each mic close to the mouth it is meant for and pull down the one not in use. The same happens with a body mic and a handheld open on one person. A polarity switch is only a test — it never removes a delay.',
    ],
    warn: 'This simplified graph treats each mouth as one point and both mics as hearing the same sound. Real mics outdoors hear different mixes of voice, wind and crowd, and people move — read the notch POSITIONS and treat their depths as a rough guide. Judge by ear, in mono.',
  },
  terms: {
    ...BASE.terms!,
    instrument: 'the guest',
    startIntro: INTRO,
    startNew: 'Good — NEXT shows you the two people and the place first. You can change this choice here at any time.',
    otherRef: 'Every starting point here is measured from the lips — where the voice leaves — to the front of the mic: a handheld’s grille, a headset capsule’s foam, a body mic’s cap, a shotgun’s capsule, about 20 cm behind its tip.',
    clipMount: 'Mount: a mic held in the reporter’s hand — or a headset, a body clip or a boom pole held outside the frame',
    standMount: 'Mount: held — never a stand in a walkway or a route',
    observation: 'Use this sheet for a real interview in an approved area. Get the guest’s agreement first. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
  },
};
