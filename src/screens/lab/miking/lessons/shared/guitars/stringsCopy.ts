/**
 * The plucked-string family's page words (engine/model/copy.ts), built once
 * with each lesson's own nouns and specifics. Starting-points voice (owner
 * ruling 2026-10-04): no sources, brands or badges. C01 keeps its own
 * hand-written copy (it set this pattern); later lessons build theirs here.
 */
import type { LessonCopy, StrikePoint } from '../../../engine/model/copy.ts';
import type { PatternId, VariantId, ViewBox } from '../../../engine/model/types.ts';
import type { Noun } from './stringsContent.ts';

export type StringsCopyOpts = {
  n: Noun;
  /** "a seated player with an acoustic bass guitar" per variant. */
  subject: Record<VariantId, string>;
  variantKey: string;
  /** The view tags (default FRONT / FROM ABOVE: an upright instrument). */
  viewTag?: { side: string; top: string };
  variantShort: Record<VariantId, string>;
  variantNotes?: Partial<Record<VariantId, string>>;
  figureLabel: string;
  partsIdle: string;
  /** What drives the air (the "top", the "head", the "cone"). */
  radiator: string;
  strikes: StrikePoint[];
  strikeDefault: string;
  striker?: string;
  strikerPhrase?: string;
  soundReveal: string;
  soundAfter: string;
  shapesNote2: string;
  coupledNote: string;
  setting: { kitA11y: string; kitIdle: string; leftHanded: string; stageA11y: string; studioA11y: string; stageIdle: string; studioIdle: string; before: { title: string; text: string }[] };
  workedZone: Record<VariantId, string>;
  workedLine?: string;
  workedAim: string;
  clearWhat: string;
  placementReveal: string;
  typeNotes: Partial<Record<string, string>>;
  learnSeparate: string;
  learnTendencies: string;
  context: { variant?: VariantId; zone: string; shield: string[]; plan: ViewBox; side: ViewBox; frontIds: string[]; looking: string; points: { title: string; text: string }[]; body: string; studioId: string; studioPrompt: string; studioNote: string };
  twoMic: { variant?: VariantId; A: string; B: string; learn: string[] };
  practice: { prefix: string; mixedIntro: string };
  words: NonNullable<LessonCopy['words']>;
};

export function stringsCopy(o: StringsCopyOpts): LessonCopy {
  const n = o.n;
  const pats: { id: PatternId; label: string; typeId: string }[] = [
    { id: 'cardioid', label: 'cardioid', typeId: 'sdcCard' },
    { id: 'supercardioid', label: 'supercardioid', typeId: 'sdcCard' },
    { id: 'hypercardioid', label: 'hypercardioid', typeId: 'sdcCard' },
  ];
  return {
    variantKey: o.variantKey,
    variantShort: o.variantShort,
    sceneSubject: o.subject,
    viewTag: o.viewTag ?? { side: 'FRONT', top: 'FROM ABOVE' },
    axes: {
      x: { plus: 'toward the headstock', minus: 'toward the tail', label: 'ALONG', blurb: 'Along the strings, toward the headstock or the tail end.' },
      // Engine words that hold in every posture (upright or lap style).
      y: { plus: 'lower', minus: 'higher', label: 'UP–DOWN', blurb: 'Up, or down toward the floor.' },
      z: { plus: 'toward the audience', minus: 'toward the player', label: 'FRONT–BACK', blurb: `Toward the audience or back toward the player. Distances are measured from the point that each zone names on the ${n.one}.` },
    },
    instrument: {
      figureBadge: 'Drawn to scale from the front, with the player',
      figureLabel: o.figureLabel,
      partsBadge: 'Tap a part to name it · front and from above',
      partsLooking: { side: `Front view · the ${n.one} and the player`, top: `From above · the ${n.one} and the player` },
      partsIdle: o.partsIdle,
      variantNotes: o.variantNotes ?? {},
    },
    sound: {
      strikes: o.strikes,
      strikeDefault: o.strikeDefault,
      striker: o.striker ?? 'PICK',
      strikerPhrase: o.strikerPhrase ?? 'pick',
      subject: `Front view of the ${n.one}`,
      looking: Object.fromEntries(Object.keys(o.variantShort).map((v) => [v, `Front view · ${o.variantShort[v]}`])),
      cells: [
        { k: 'STRING', at: ['PULLED', 'SWINGING', 'SWINGING', 'SWINGING'], flex: 1.1 },
        { k: o.radiator.toUpperCase(), at: ['AT REST', 'BARELY', 'DRIVEN', 'RADIATING'], flex: 1.1 },
        { k: 'SOUND', at: ['—', 'FAINT', 'BUILDING', 'LEAVING'], flex: 1 },
      ],
      reveal: o.soundReveal,
      after: o.soundAfter,
      shapesNotes: ['A pluck drives each shape only as much as that shape moves at the plucking point. When the string is plucked in the exact middle, every even shape has a still point there, so those shapes are not set moving. When it is plucked nearer the bridge, the upper shapes join in and the sound is brighter.', o.shapesNote2],
      coupledSubject: `Front view of the ${n.one}`,
      coupledNote: o.coupledNote,
      silentNote: `This lab never plays a sound and draws no frequency curve for the ${n.one}: how a real one sounds depends on the instrument, the strings, the room and the player. The pictures show where the sound comes from and where it leaves.`,
    },
    setting: {
      kitA11y: o.setting.kitA11y,
      kitLanding: `Tap anything around the player — or step through ITEM — to see what it means for a ${n.one} mic. There is nothing to answer yet.`,
      kitIdle: o.setting.kitIdle,
      leftHanded: o.setting.leftHanded,
      stageA11y: o.setting.stageA11y,
      studioA11y: o.setting.studioA11y,
      stageIdle: o.setting.stageIdle,
      studioIdle: o.setting.studioIdle,
      before: o.setting.before,
    },
    placement: {
      workedZone: o.workedZone,
      workedLine: o.workedLine ?? 'This starting point also sits near {line}, out in front of the instrument.',
      workedAim: o.workedAim,
      workedClear: `Keep the mic clear of all of these: ${o.clearWhat}. Clearance comes first, before any suggested distance, and the player stops before a real mic moves.`,
      blocked: Object.fromEntries(Object.keys(o.variantShort).map((v) => [v, ` Keep a stand mic clear of ${o.clearWhat}. Bring it in from the audience side.`])),
      reveal: o.placementReveal,
      typeNotes: o.typeNotes,
      note: `Clearance comes first: stop the player before moving a real mic. A mic, stand or cable that could touch or get in the way of ${o.clearWhat} is in the wrong place, whatever the distance readout says.`,
      availableLead: 'Starting points for this mic',
      learn: {
        intro: `What you just did, in words. After our research, each blue zone is where we suggest you begin with your chosen mic, measured from the point it names. They are starting points, not rules: move from there and listen — there is no single right answer, and every ${n.one} is different.`,
        separate: o.learnSeparate,
        clearance: `Clearance comes first. Stop the player before moving a mic; keep the mic, stand and cable clear of ${o.clearWhat}, and set a boom so its weight sits over a stand leg and it cannot tip toward the player or the instrument. Keep-clear areas appear as the mic gets close and show roughly where to keep clear. If a move is stopped, they turn red and give the reason. Leave more room for a real player.`,
        tendencies: o.learnTendencies,
      },
    },
    context: {
      variant: o.context.variant,
      zone: o.context.zone,
      typeId: 'sdcCard',
      patterns: pats,
      micNoun: 'A small condenser',
      shield: o.context.shield,
      azMax: 45,
      elMax: 30,
      aimBlurb: `Turn the mic’s front up to 45° either way — the ${n.one} stays in front of the mic, a little off its axis.`,
      plan: o.context.plan,
      side: o.context.side,
      target: 'wedge',
      frontIds: o.context.frontIds,
      targetWord: 'wedge',
      looking: o.context.looking,
      prompt: `The wedge stays where the player needs it. Turn the MIC (AIM) or change its PATTERN until the wedge sits where the mic rejects the most sound — while the mic still points at the ${n.one}.`,
      activityDone: 'done — your aim or pattern put the wedge in a null',
      deepNull: `On this simplified pattern a null looks infinitely deep. Real microphones reject far less there, and often least at low frequencies. Use the null to help you aim the mic, but do not expect silence: the ${n.one} can still reflect stage sound back into the mic.`,
      cardioidReveal: `What you just saw: a cardioid rejects the most sound from directly behind it (180°). That is wherever the mic’s back points, so check that the wedge really sits there.`,
      shieldNote: `Moving a mic for isolation changes the ${n.one}’s tone, too: check both. Real patterns change with frequency and the stage reflects sound, so treat this picture as a rough idea, not a prediction.`,
      studioId: o.context.studioId,
      studioPrompt: o.context.studioPrompt,
      studioNote: o.context.studioNote,
      learn: {
        intro: 'These are examples to compare, not rules: a close directional mic can suit a studio take, and a farther mic can suit a quiet stage.',
        points: o.context.points,
        body: o.context.body,
        warn: `No ${n.one}-mic position alone prevents feedback: the pattern, the other open mics, the monitors, the system level and the room all matter. If feedback starts, lower the level first, then move or re-aim the mic or the monitor. Feedback is made on purpose only to ring out a system (to find the frequencies that feed back and turn them down), and only by the system’s operator, at a controlled level.`,
      },
    },
    twoMic: {
      variant: o.twoMic.variant,
      A: { typeId: 'sdcCard', pattern: 'cardioid', zone: o.twoMic.A },
      B: { typeId: 'sdcCard', pattern: 'cardioid', zone: o.twoMic.B },
      learn: o.twoMic.learn,
      warn: `Both mics hear the same ${n.one}, but from different spots, so each one hears it differently. This simplified graph shows only what the timing difference does when the two are added together. The notch POSITIONS follow from the arrival-time difference; their DEPTH depends on the two levels, which this model takes from distance alone — treat the depths as a rough guide. Judge the pair by ear, in mono, at matched levels.`,
    },
    practice: { gain: `${o.practice.prefix}.prac.gain`, second: `${o.practice.prefix}.prac.3`, mixed: [`${o.practice.prefix}.mix.1`, `${o.practice.prefix}.mix.2`, `${o.practice.prefix}.mix.3`], mixedIntro: o.practice.mixedIntro },
    words: o.words,
  };
}
