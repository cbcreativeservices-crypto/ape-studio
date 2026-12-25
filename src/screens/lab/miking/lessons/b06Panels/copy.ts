/**
 * B06 PANELS, PRESS CONFERENCES AND GROUPS — the shared pages' words
 * (engine/model/copy.ts), on the voice family's words with the lesson's own:
 * the panel table and the lectern, goosenecks, the shared boundary, the
 * question mic, the PA, the press feed. Starting-points voice (owner ruling
 * 2026-10-04): no sources, brands or badges. Every number is from
 * panels_press/SOURCES.md (after correction B06-1) or a named drawing
 * default (CORRECTIONS_LOG "L7G1").
 */
import type { LessonCopy } from '../../engine/model/copy.ts';
import { standingVoiceCopy } from '../shared/voice/voiceCopy.ts';

const INTRO = 'This lesson is about putting microphones on a group of talkers — a panel at a table, a presenter at a lectern, questions from the audience — and sending the right voices to the PA, the stream and the press. First you meet the talkers: where each voice leaves the body, what a turn to a neighbor does, and what every open mic hears. Then come real starting setups, the microphones, a worked example and your own placements. Nothing here makes a sound: the lab is silent and shows the physics instead.';

const BASE = standingVoiceCopy({
  what: 'a panelist or a presenter',
  startIntro: INTRO,
  contextIntro: 'These are examples to compare, not rules. The talkers are the same, but the room, the open mics and the PA change.',
  worked: { studio: 'b6.goose', live: 'b6.lectern' },
  liveZone: 'b6.lectern',
  pairA: 'b6.lectern',
  pairB: { p: { x: 0, y: 0, z: 0 }, az: 0, el: 0 },
  practice: { gain: 'b6.prac.gain', second: 'b6.prac.3', mixed: ['b6.mix.1', 'b6.mix.2', 'b6.mix.3'], mixedIntro: 'Three cards from earlier modules, mixed: the open mics, the press feed, and polarity versus delay.' },
  before: [
    { title: 'MAP THE POSITIONS AND THE DESTINATIONS', text: 'Before you place any mic, draw every speaking position: the moderator, the panelists, the lectern, the spot for audience questions, a remote contributor and an interpreter. Then draw where each voice must go: the PA, the stream, the recorder, the press feed and the sound sent back to the remote contributor. A lectern mic does not cover the aisle.' },
    { title: 'ASK WHO TURNS AND WHO MOVES', text: 'Walk the stage and note who turns to whom, who stands or steps away, and who handles paper or speaks softly. A body-worn mic goes on a person only with their agreement.' },
    { title: 'THE PRESS FEED, WITH THE EVENT AUDIO LEAD', text: 'Check the exact port: its connector, its level, its isolation and its phantom-power policy. Line level into a mic input overloads; mic level into a line input is too quiet. Never send phantom power into a feed nobody has verified, and never use a passive splitter cable to feed many reporters.' },
    { title: 'NO UNCONTROLLED FEEDBACK', text: 'Start with only the speech mics you need open. Set enough gain for the quietest speaker, but do not turn up a distant mic to make up for its distance. Do not raise gain to provoke feedback as a test. Ringing out (raising the level slowly to find the frequencies that feed back, then turning those down) is for the system’s operator, at a controlled level. Protect the cables and the stands, and keep accessible routes clear.' },
  ],
  studio: {
    id: 'b6.ctx.studio',
    prompt: 'A small, quiet studio roundtable with no PA, four people close together. What is a fair first setup?',
    note: 'With no PA and everyone close, individual goosenecks give the most control. Or each pair can share one boundary mic, if both people stay near it. Switch back to LIVE for the PA exercise.',
  },
  contextPoints: [
    { title: 'INDIVIDUAL OR SHARED', text: 'One gooseneck per talker gives the most control for soft or overlapping talkers. A shared boundary mic is simpler and less visible, but it is farther from each mouth: fine for a quiet room, poor with a PA.' },
    { title: 'OPEN MICS', text: 'Live, every open mic hears the PA and the room: each time the number of open mics doubles, you lose about 3 dB of gain before feedback. Mute the mics no one is using, by hand or with a configured automatic mixer.' },
    { title: 'THE LECTERN HANDOFF', text: 'When a presenter leaves the lectern for a headset or a lavalier, plan who mutes which mic. With both open on one voice, the two copies cancel at some frequencies (comb filtering), and you lose margin before feedback.' },
    { title: 'THE FEED', text: 'A stream and a press feed carry only what is routed into them: route the audience question and any remote voice on purpose, and check them at the destination.' },
  ],
});

export const B06_COPY: Partial<LessonCopy> = {
  ...BASE,
  variantKey: 'WHERE',
  variantShort: { panel: 'panel', lectern: 'lectern' },
  sceneSubject: { panel: 'four panelists seated at a table', lectern: 'a presenter at a lectern, a question mic in the aisle' },
  viewTag: { side: 'SIDE · FROM THE TALKER’S RIGHT', top: 'TOP · FROM ABOVE' },
  axes: {
    x: { plus: 'toward the audience', minus: 'toward the talker', label: 'IN–OUT', blurb: 'Out from the talker toward the audience, or back toward the talker. Distances are read from the lips.' },
    y: { plus: 'lower', minus: 'higher', label: 'HEIGHT', blurb: 'Up or down. The lips are at height 0: below them are the chin, the chest and the table or the lectern.' },
    z: { plus: 'to talker’s right', minus: 'to talker’s left', label: 'ACROSS', blurb: 'Toward the talker’s right or left — along the table to the next panelist.' },
  },
  instrument: {
    ...BASE.instrument!,
    figureBadge: 'A panelist at a table · every part named',
    figureLabel: 'A panelist seated at a skirted table, seen from the right, a gooseneck base in front.',
    partsBadge: 'A panel or a lectern · tap a part to name it',
    partsLooking: { side: 'Side view · from the talker’s right', top: 'Top view · from above' },
    partsIdle: 'Each voice leaves through the talker’s mouth, so every distance is read from the lips. Around the talkers are the table, the gooseneck bases, the lectern, the aisle and the PA. Tap any of them.',
    variantNotes: {
      panel: 'PANEL: four panelists 70 cm apart behind one table, each with a gooseneck; a shared boundary mic is the other choice. Switch WHERE to see the lectern.',
      lectern: 'LECTERN: a presenter standing at a lectern, a question mic in the aisle, the PA at the stage’s front corner.',
    },
  },
  setting: {
    ...BASE.setting!,
    kitA11y: 'A panel at a table, from above.',
    kitLanding: 'Tap anything around the talkers. There is nothing to answer yet.',
    kitIdle: 'Everything around the talkers is their space, the furniture, or something a mic can hear.',
    stageA11y: 'A presenter at a lectern and an aisle mic, from above.',
    studioA11y: 'A panel at a table, from above.',
    stageIdle: 'The PA faces the audience; every open mic on the stage hears it.',
    studioIdle: 'Four voices, four mics: each mic hears its own talker first, and the others later and quieter.',
  },
  placement: {
    ...BASE.placement!,
    workedZone: { panel: 'b6.goose', lectern: 'b6.lectern' },
    workedAim: 'Aim it at the mouth, so that it covers the talker’s normal head turns; the lab accepts your aim while the mic points within about {tol}° of the lips.',
    workedClear: 'Keep clear of the talker: the capsule and the gooseneck stay off the face, out of the sight line and out of the way of the papers, and the base stays away from the hands. Clearance comes first, before any suggested distance.',
    reveal: 'Moving closer tends to bring more voice and less of the room and the neighbors. Moving farther away tends to bring more room and more of the next panelist, and a voice that turns away gets lost in the room more easily. Below the mouth’s line, there are fewer breath bursts. Talkers vary, so “it depends on this presenter” is fair too.',
    typeNotes: {
      bcGoose: 'Ideas to try with a gooseneck: bend it so the capsule sits a little below the mouth’s line and points at the mouth. Then listen while the talker turns to a neighbor.',
      bcGooseSuper: 'Ideas to try with a supercardioid gooseneck: it hears less from the sides than a cardioid, but it also picks up a little from straight behind. Check where the PA and the next panelist are.',
      bcBoundary: 'Ideas to try with a shared boundary mic: set it between two talkers, its front toward them, clear of papers and hands. Then have each talker turn their head, and listen for the change.',
      vocHeadset: 'Ideas to try with a headset: put the capsule where its maker says, near the corner of the mouth, and plan who mutes the lectern mic.',
      vocDynCard: 'Ideas to try at the aisle mic: coach the questioner to stay within about 10 cm of the mic for the whole question.',
    },
    note: 'Clearance comes first: nothing touches the talker except a headset they have agreed to wear, the goosenecks stay out of the sight lines and the camera’s view, the bases stay away from papers, and the aisle stand stays out of the walking path.',
    learn: {
      intro: 'What you just did, in words. After our research, each blue zone is where we suggest you begin with your chosen mic, measured from the lips to the front of the mic. They are starting points, not rules — move from there and listen. Experimentation is encouraged: every panel, room and PA is different.',
      separate: 'Distance, height and the angle off the mouth’s axis are separate variables: change one at a time. Distances are measured to the mic’s FRONT. Those under 1 m are rounded to about 5 mm, and longer ones to bigger steps. From 3 m up, the value in parentheses is in feet, not inches.',
      clearance: 'Clearance comes first: keep the mic off the face, out of the sight line, out of the way of the papers, and clear of the hands and the aisle.',
      tendencies: 'Moving closer tends to bring more voice and less of the room and the neighbors. Moving farther away tends to bring more room and more bleed, and a voice that turns away gets lost in the room more easily. These are tendencies, and rooms vary.',
    },
  },
  context: {
    ...BASE.context!,
    variant: 'lectern',
    zone: 'b6.lectern',
    typeId: 'bcGoose',
    patterns: [
      { id: 'cardioid', label: 'cardioid', typeId: 'bcGoose' },
      { id: 'supercardioid', label: 'supercardioid', typeId: 'bcGooseSuper' },
    ],
    micNoun: 'A lectern gooseneck',
    shield: [],
    azMax: 60,
    elMax: 45,
    aimBlurb: 'Turn the capsule up to 60° either way — the mouth stays in front of the mic, a little off its axis.',
    plan: { u0: -600, u1: 2000, v0: -1800, v1: 700 },
    side: { u0: -600, u1: 2000, v0: -1100, v1: 1600 },
    target: 'pa',
    targetWord: 'PA',
    badgeWhere: 'the PA where a stage often puts it',
    looking: 'The presenter at the lectern · the PA at the stage’s front corner',
    prompt: 'The PA stays where the event needs it. Turn or tilt the gooseneck (AIM), or change its PATTERN, until the PA sits where the mic rejects the most sound — while the capsule still points at the mouth.',
    activityDone: 'done — your aim or pattern put the PA in a null',
    cardioidReveal: 'What you just saw: a cardioid rejects the most sound from directly behind it. When it is aimed up at the presenter’s mouth, its rear points down and out toward the audience. The PA, up on its stand to one side, is never quite in line with it. Tilt and pattern together decide how much of the PA the lectern mic hears.',
    shieldNote: 'The lectern, the presenter and the room reflect the PA’s sound too, and the free-field (open-air) pattern cannot show that. Listen with the PA on, at the agreed level.',
    learn: {
      ...BASE.context!.learn,
      body: 'Live, every open mic hears the PA. You can aim a pattern’s rejection at the PA, but a closer mic and fewer open mics do more.',
      warn: 'No mic position alone prevents feedback: the open mics, the PA’s place and level and the room all matter. Feedback is made on purpose only to ring out a system (to find the frequencies that feed back and turn them down), and only by the system’s operator, at a controlled level.',
    },
  },
  twoMic: {
    variant: 'lectern',
    label: 'Lectern and headset — one open at a time',
    A: { typeId: 'bcGoose', pattern: 'cardioid', zone: 'b6.lectern' },
    B: { typeId: 'vocHeadset', pattern: 'omni', zone: 'b6.headset' },
    learn: [
      'The presenter is at the lectern with a headset on, so two mics hear one voice from two distances. The headset hears each word first, and the lectern mic hears it a little later. With both open, the two copies cancel at some frequencies (comb filtering), and the number of open mics goes up.',
      'Choose one: mute the lectern mic while the headset is live, or the other way around, and rehearse the handoff with whoever does the muting. A second lectern mic can be a separately routed backup, but two mics open side by side rarely improve anything.',
    ],
    warn: 'This graph keeps it simple: it treats the mouth as one point and both mics as hearing the same sound. Real mics hear different mixes of voice and room — trust the notch POSITIONS (they follow from the arrival-time difference), not how deep the notches look.',
  },
  terms: {
    ...BASE.terms!,
    instrument: 'the talker',
    startIntro: INTRO,
    startNew: 'Good — NEXT takes you through the talkers first. You can change this choice here at any time.',
    otherRef: 'Every starting point here is measured from the lips — where the voice leaves — to the front of the mic. The shared boundary is measured from the nearer panelist’s lips.',
    clipMount: 'Mount: a gooseneck on a weighted table base or in a lectern socket (a headset over the ear for a presenter who walks)',
    standMount: 'Mount: a weighted stand in the aisle, its base and cable out of the walking path',
    observation: 'Use this sheet with a real panel. Get the talkers’ agreement first. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
  },
};
