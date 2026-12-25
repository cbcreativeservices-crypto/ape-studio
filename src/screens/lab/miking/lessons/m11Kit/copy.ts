/**
 * M11 COMPLETE DRUM-KIT SETUPS — the pages' words (engine/model/copy.ts) and
 * the words of the lesson's own pages (orient, how the kit sounds to many
 * mics, the channel plan, the routing). Starting points; no sources, brands
 * or names (owner ruling 2026-10-04).
 */
import { NEUTRAL_COPY, type LessonCopy } from '../../engine/model/copy.ts';
import type { KitOrientWords } from '../shared/kitPages/PKitOrient';
import type { ArrivalsWords } from '../shared/kitPages/kitSoundSteps';

export const M11_COPY: Partial<LessonCopy> = {
  variantKey: 'WHERE',
  variantShort: { studio: 'studio', live: 'live stage' },
  sceneSubject: { studio: 'a 5-piece drum kit in a studio, with its channel plan', live: 'a 5-piece drum kit on a stage, with its channel plan' },
  viewTag: { side: 'SIDE · FROM THE PLAYER’S RIGHT', top: 'TOP · FROM ABOVE' },
  instrument: {
    figureBadge: 'A 5-piece kit — every source you can mic',
    figureLabel: 'Side view of a 5-piece drum kit from the player’s right: the floor tom and the ride nearest, the snare and the rack toms over the kick behind them, the hi-hat and a crash on the far side, and hatching over the space to keep clear around the drummer.',
    partsBadge: 'The kit from the side and from above · a typical right-handed layout · tap a part',
    partsLooking: { side: 'Side view · from the player’s right', top: 'Top view · from above' },
    partsIdle: 'A complete setup plans the whole kit together — kick, snare, toms and cymbals — with any room sound chosen on purpose. Tap a part to see what it means for a channel plan.',
    variantNotes: { live: 'LIVE STAGE: the same kit with monitors and a PA. Every open mic hears them.' },
  },
  setting: {
    kitA11y: 'The drum kit from above: the kick in the middle, the snare and hi-hat to the player’s left, the floor tom and ride to the right, the rack toms over the kick and the crashes above them.',
    kitLanding: 'Tap anything on the kit — or step through ITEM — to see what it means for a channel plan. There is nothing to answer yet.',
    kitIdle: 'Every source on the kit reaches every open mic — closer ones louder and sooner. A plan chooses which sources get their own channel.',
    leftHanded: 'Many left-handed players set the kit up mirrored. When they do, mirror the channel plan too.',
    stageA11y: 'The kit on a stage, from above: the drummer’s fill monitor beside the throne, a downstage wedge on the audience side, and the audience and PA at the bottom.',
    studioA11y: 'The kit in a studio room, from above: no monitors on the floor; the room’s walls around it.',
    stageIdle: 'Two floor monitors and a PA: on a stage every open mic hears them, so a plan uses only the channels the audience needs.',
    studioIdle: 'No monitors. A studio may keep separate tracks even when the blend uses only a few of them.',
    before: [
      { title: 'DECIDE WHAT THE MUSIC NEEDS', text: 'Have the drummer play the real song or show passage — kick pattern, snare accents and ghost notes, tom fills, the hi-hat foot, the ride and each crash. Listen at the kit and from where the audience or the control room listens. Write a target before patching. It could be an open jazz picture, a dry pop kit with separate toms, a live stage needing kick and snare definition, or a stereo recording with natural room sound.' },
      { title: 'FIX THE SOURCE WITH THE PLAYER', text: 'Check tuning, rattling heads or hardware and the playing balance with the drummer before trying to use microphones to fix a physical problem.' },
      { title: 'CLEARANCE FOR EVERY CHANNEL', text: 'Each mic is another stand, cable and clamp near a moving player. Have the drummer stop playing before you move any hardware; keep every mic, stand and cable clear of the whole movement of the sticks, the cymbals, the pedals and the player; counterweight long booms; check any rim clamp for fit.' },
    ],
  },
  // Review 2026-10-07 (R12-A01): a complete kit's ONE MIC setup is one mic
  // over the whole kit (the lesson's "from one whole-kit mic …"), not the
  // kick mic. The lesson's own placement page is the channel plan, so this
  // only chooses STARTING SETUPS' first setup.
  placement: { ...NEUTRAL_COPY.placement, workedZone: { studio: 'oh.mono', live: 'oh.mono' } },
  twoMic: {
    variant: 'studio',
    label: 'A kick mic and one overhead',
    A: { typeId: 'kickDynSuper', pattern: 'supercardioid', zone: 'kit.kick.out' },
    B: { typeId: 'ohPencil', pattern: 'cardioid', zone: 'oh.gj.main' },
    learn: [
      'A close mic and an overhead hear the same drum at two different times: the close mic first, the overhead a few milliseconds later. When the two mics are summed, that delay cuts notches in the drum’s sound. It is the same comb filtering you get from any two mics at different distances.',
      'So build the picture first — the overheads or a whole-kit mic — then bring the close mics up one at a time, each at a realistic mix level, and check in mono. If a hit turns hollow or weak, change the position or the balance first, then try polarity. A polarity switch turns the signal upside down; it does not remove the time difference.',
    ],
    warn: 'This graph is a simplified picture: one point source, straight paths, no room. The close mic and the overhead hear different surfaces of the drum at very different levels, so treat the notch depths as a rough guide. Judge the blend by ear, in mono, at matched levels.',
  },
  practice: {
    gain: 'kt.prac.gain',
    second: 'kt.prac.3',
    mixed: ['kt.mix.1', 'kt.mix.2', 'kt.mix.3'],
    mixedIntro: 'Three cards from earlier modules, mixed: bleed, a close mic against the overheads, and where a room feed goes.',
  },
};

export const M11_ORIENT: KitOrientWords = {
  start: 'This lesson is about complete drum-kit setups — from one whole-kit mic to an extensive channel plan, and how the channels work together. First you see the kit as a set of sources: what each part is, how they all reach every mic, and where everything sits. Then come the microphones, a worked plan, your own plans and their routing. Nothing here makes a sound: the lab is silent and shows the physics instead.',
  newPath: 'Good — NEXT takes you through the kit first. You can change this choice here at any time.',
  partsPrompt: 'Tap any part — or step through PART — to see what it means for a channel plan. There is nothing to answer on this step.',
};

export const M11_ARRIVALS: ArrivalsWords = {
  title: 'Every mic hears everything',
  badge: 'Straight paths at 20 °C (343 m/s, about 34 cm per millisecond) · no room, no level · silent',
  prompt: 'Drag TIME from 0, then change the POINT from one close mic to another. Which source arrives first at each?',
  looking: 'One mic position, four sources',
  note: 'A close mic hears its own drum first and loudest — and every other source a little later and quieter. (The toms are not among the four sources drawn, so the tom mic shows only the bleed.) That later, quieter sound is bleed. It is part of every multi-mic setup: you can use it or reduce it, but you cannot remove it completely.',
  arrived: 'arrived at',
  pending: 'arrives at',
};

export const PLAN_WORDS = {
  watchTitle: 'Worked plan',
  watchLooking: 'Building up a plan, one channel at a time',
  watchPrompt: 'Tap STAGE ▸ and go through the stages. Each one adds a mic for a reason, and the readouts count the channels, the stands, the mics on phantom power and the open mics.',
  buildTitle: 'Build a plan',
  buildLooking: 'Your plan',
  buildPrompt: 'Choose a PLAN, then add or remove channels under CHANNELS. Build one small plan (four mics or fewer) and one large one (eight or more), and compare what each one uses: channels, stands and phantom power.',
  done: 'done — a small plan and a large one, built and compared',
  learnStages: 'The stages are examples, not a fixed order for adding mics. Start with one whole-kit mic, add the kick, then the snare. The next stage uses two overheads with the kick and the snare. After that come the toms, the hi-hat, the ride, a snare bottom mic or a room pair, each only when it gives you control you need. Count the channels, the stands and the inputs, and allow for the bleed: an optional channel is not automatically an improvement.',
  learnImage: 'Establish the picture before the close mics: one overhead or a pair, placed so that the kick and snare are usable and the toms and cymbals sit where the music needs them. A coincident pair keeps a steadier mono sum; a spaced pair can be wider and needs a closer mono check. The line through the kick and the snare is a useful center for the image.',
  learnClose: 'Then add each close mic for a purpose: the kick for weight and attack; the snare top from outside the sticks’ path; a mic per tom, or a shared one; a hi-hat or ride spot mic only when its pattern needs its own level; crashes left to the overheads unless there is a clear need. Even a close mic hears plenty of bleed — work with it, or move the mic.',
  note: 'The counts show what a plan uses. They do not say how good it is. A two-overhead jazz plan and a rock plan with a close mic on every drum can both be right for their goals.',
};

export const ROUTE_WORDS = {
  title: 'Route the feeds',
  looking: 'The expanded plan’s channels and where each one goes',
  livePrompt: 'LIVE: take the room pair out of the PA and the monitors, so that it goes only to RECORD and BROADCAST. Leave the kick and the snare in the PA. Tap a cell to route or unroute it.',
  studioPrompt: 'STUDIO: a session may keep every channel on its own track, even when the blend uses only a few of them. Switch to LIVE for the routing task.',
  done: 'done — live, the room pair feeds only the recording and broadcast',
  learn: [
    { title: 'STUDIO', text: 'Separate tracks let you make mix decisions later. In a shared room, bleed from the other instruments can help the recording sound like one performance, or it can leave you with less control later. In a poor-sounding room, closer mics may work better.' },
    { title: 'LIVE', text: 'Open mics hear the monitors and the PA, so use only the channels the audience needs and check gain before feedback with the system operator. A room or audience mic for a recording or broadcast can stay out of the PA and the wedge mixes.' },
    { title: 'SOUNDCHECK', text: 'The drummer plays the whole show’s dynamics; the operator checks the kick, snare and tom balance, the cymbals, the monitor sends and the level at the audience. Check mutes, patching and polarity labels. Feedback is made on purpose only to ring out a system (to find the frequencies that feed back and turn them down), and only by the system’s operator, at a controlled level. If a gain stage before the fader overloads, lower its gain: a fader cannot undo it.' },
  ],
};
