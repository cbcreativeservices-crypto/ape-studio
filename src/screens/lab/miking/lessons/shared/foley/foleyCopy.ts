/**
 * THE FOLEY FAMILY'S PAGE WORDS (engine/model/copy.ts) — shared by F01–F04
 * (and later Foley lessons): the lesson hands in what is its own (the worked
 * starting points, the live start, the pair, the sound words, the "before
 * any mic" points, the studio card), the rest is the family's. Starting-
 * points voice (owner ruling 2026-10-04 and the wording rule of 2026-10-07:
 * suggested, possible starting points; "your ears and the room"; now and
 * then "Experimentation is encouraged."). No sources, brands or badges.
 * Pure data.
 */
import type { LessonCopy } from '../../../engine/model/copy.ts';
import type { MicPose, ViewBox } from '../../../engine/model/types.ts';

export type FoleyCopyOpts = {
  /** "footsteps" — what the lesson mics, for the sentences. */
  what: string;
  /** The variant key ("SURFACE", "ACTION", "PROP"). */
  variantKey: string;
  variantShort: LessonCopy['variantShort'];
  sceneSubject: LessonCopy['sceneSubject'];
  axesBlurb?: string;
  instrument: LessonCopy['instrument'];
  sound: LessonCopy['sound'];
  before: LessonCopy['setting']['before'];
  /** The worked example per variant. */
  worked: LessonCopy['placement']['workedZone'];
  /** The live variant and the live start the Studio-or-live page begins from. */
  live: { variant: string; zone: string; typeId: string; patterns?: LessonCopy['context']['patterns']; micNoun?: string; plan: ViewBox; side: ViewBox; looking: string; prompt: string; points: LessonCopy['context']['learn']['points']; cardioidReveal: string; shieldNote: string };
  studio: { id: string; prompt: string; note: string };
  /** The two-mic page's pair. */
  pair: { variant: string; A: { typeId: string; zone: string }; B: { typeId: string; zone?: string; pose?: MicPose }; label?: string; learn: readonly string[]; warn: string };
  practice: LessonCopy['practice'];
  startIntro: string;
  /** What distances are read from ("the middle of the steps"). */
  ref: string;
  /** The reference's words for the worked example. */
  otherRef: string;
  /** Placement's tendencies and reveal for this lesson. */
  reveal: string;
  tendencies: string;
  typeNotes?: LessonCopy['placement']['typeNotes'];
  /** "the walker", "the artist". */
  performer: string;
};

export function foleyCopy(o: FoleyCopyOpts): Partial<LessonCopy> {
  return {
    variantKey: o.variantKey,
    variantShort: o.variantShort,
    sceneSubject: o.sceneSubject,
    viewTag: { side: 'SIDE · A CUT THROUGH THE ACTION', top: 'FROM ABOVE' },
    axes: {
      x: { plus: 'out toward the mics', minus: `toward ${o.performer}`, label: 'IN–OUT', blurb: `Out from ${o.performer} toward the mics, or back. Distances are read from ${o.ref}.` },
      y: { plus: 'lower', minus: 'higher', label: 'HEIGHT', blurb: o.axesBlurb ?? 'Up or down. Height changes the angle down onto the action as well as the distance.' },
      z: { plus: 'to the performer’s right', minus: 'to the performer’s left', label: 'ACROSS', blurb: 'Toward the performer’s right or left.' },
    },
    instrument: o.instrument,
    sound: o.sound,
    setting: {
      kitA11y: 'A Foley stage.',
      kitLanding: 'Tap anything on the stage. There is nothing to answer yet.',
      kitIdle: 'Everything around the performer is either the space they move in or something the mic can hear.',
      leftHanded: '',
      stageA11y: 'A live Foley booth.',
      studioA11y: 'A Foley stage room.',
      stageIdle: 'The PA and a wedge share the room with the Foley mic.',
      studioIdle: 'A quiet room: the room itself is part of what a farther mic hears.',
      before: o.before,
    },
    placement: {
      workedZone: o.worked,
      workedLine: 'This starting point is also checked against {line}: the readout says how far outside it the mic is.',
      workedAim: 'Aim at the action. The lab accepts your aim while the mic points within about {tol}° of the action. Distance, height and angle are separate things to try.',
      workedClear: 'Keep clear of the whole movement first: the mic, its stand, its base and its cable stay outside every keep-clear area, and the performer stops before any hardware moves. Clearance comes before any suggested distance.',
      blocked: {},
      reveal: o.reveal,
      typeNotes: {
        shotgunShort: 'Ideas to try with the short shotgun: aim its front at the action and listen as you turn it a little — off its axis the tone changes. In a live, reflective room it still hears the room; compare it with the small supercardioid at the same place.',
        scSupercard: 'Ideas to try with the small supercardioid: it is smoother off its axis than the shotgun, so it can often sit a little closer or cover a wider moving area. Compare it with the shotgun at the same distance, at matched level.',
        ldcRoom: 'Ideas to try with the large condenser: use it as the second, farther mic, to pick up the room around the action on its own channel.',
        ...(o.typeNotes ?? {}),
      },
      note: 'Clearance comes first: walk the cue without recording, mark the movement on the floor, and stop the performer before moving any hardware. Experimentation is encouraged — one change at a time.',
      availableLead: 'Starting points for this mic',
      learn: {
        intro: `What you just did, in words. After our research, each blue zone is a suggested place to begin with your chosen mic on ${o.what}, measured from ${o.ref} to the mic’s capsule. They are starting points, not rules: move from there and listen — your ears and the room decide, and there is no single right answer.`,
        separate: 'Distance, aim and height are separate variables: change one at a time, with the same source, performer and action. Distances are measured to the capsule, which on a shotgun is at the back of its tube, not at its grille. Distances under 1 m are rounded to about 5 mm, and longer ones to bigger steps, so don’t read them to the millimeter. From 3 m up, the value in parentheses is in feet, not inches.',
        clearance: 'Clearance comes first. The mic, stand, base and cable stay outside the whole movement and the exit path — keep-clear areas appear as the mic gets close. If a move is stopped, the area shows in red with the reason. Leave more room for a real performer.',
        tendencies: o.tendencies,
      },
    },
    context: {
      variant: o.live.variant,
      zone: o.live.zone,
      typeId: o.live.typeId,
      patterns: o.live.patterns ?? [
        { id: 'supercardioid', label: 'supercardioid (the shotgun’s capsule)', typeId: 'shotgunShort' },
        { id: 'cardioid', label: 'cardioid', typeId: 'scSupercard' },
      ],
      micNoun: o.live.micNoun ?? 'A short shotgun',
      shield: [],
      azMax: 60,
      elMax: 60,
      aimBlurb: 'Turn the mic’s front up to 60° either way — the action stays in front of the mic, a little off its axis.',
      plan: o.live.plan,
      side: o.live.side,
      target: 'wedge',
      frontIds: [],
      targetWord: 'wedge',
      looking: o.live.looking,
      prompt: o.live.prompt,
      activityDone: 'done — your aim or pattern put the wedge in a null',
      deepNull: 'On this simplified pattern a null looks infinitely deep. Real microphones reject far less there, and often least at low frequencies — and a shotgun’s rejection changes with frequency. Use the null to help you aim the mic, but do not expect silence.',
      cardioidReveal: o.live.cardioidReveal,
      shieldNote: o.live.shieldNote,
      studioId: o.studio.id,
      studioPrompt: o.studio.prompt,
      studioNote: o.studio.note,
      learn: {
        intro: 'These are examples to compare, not rules. The action is the same, but the place changes: a quiet Foley stage or a live theater with a PA.',
        points: o.live.points,
        body: 'In a live room every open mic also hears the PA and the wedges. Aim the pattern’s rejection at the loudest one, keep the mic close enough, and keep as few channels open as you can.',
        warn: 'No mic position alone prevents feedback: the PA, the wedges, the channel gain, the room and the open mics all matter — check them with the system operator at the intended level. Feedback is made on purpose only to ring out a system (to find the frequencies that feed back and turn them down), and only by the system’s operator, at a controlled level.',
      },
    },
    twoMic: {
      variant: o.pair.variant,
      ...(o.pair.label ? { label: o.pair.label } : {}),
      A: { typeId: o.pair.A.typeId, pattern: 'supercardioid', zone: o.pair.A.zone },
      B: { typeId: o.pair.B.typeId, pattern: 'cardioid', ...(o.pair.B.zone ? { zone: o.pair.B.zone } : {}), ...(o.pair.B.pose ? { pose: o.pair.B.pose } : {}) },
      learn: o.pair.learn,
      warn: o.pair.warn,
    },
    practice: o.practice,
    terms: {
      instrument: 'the performer',
      aimRef: 'the line to the action',
      startIntro: o.startIntro,
      startNew: 'Good — NEXT takes you through the action and the stage first. You can change this choice here at any time.',
      refTitle: 'MEASURED FROM',
      otherRef: o.otherRef,
      noAim: 'This starting point gives no aim, so the mic simply faces the action. Distance, height and angle are still separate things to try.',
      clipMount: 'Mount: not used here — Foley mics stay off the performer and the props',
      standMount: 'Mount: a heavy stand with a shock mount, its base and cable outside the movement and the exit path',
      inPath: 'body in path',
      facing: 'facing the action',
      observation: 'Use this sheet in a real session. Get the performer’s agreement first, and have the performer stop while any hardware is being moved. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
    },
    words: {
      mount: {
        stand: 'Mount: a heavy stand with a shock mount, its base and cable outside the movement and the exit path',
        pole: 'Mount: a boom pole held by an operator outside the movement — the pole, the operator and the cable clear of the performer',
      },
    },
  };
}
