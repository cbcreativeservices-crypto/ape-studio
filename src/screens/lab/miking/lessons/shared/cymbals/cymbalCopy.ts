/**
 * THE CYMBAL LESSONS' SHARED WORDS (engine/model/copy.ts sections that read
 * the same for every cymbal). Starting-points voice (owner ruling
 * 2026-10-04): suggestions in plain words; no source, brand or model names;
 * safety stays (clearance, hearing, phantom and gain, never provoking
 * feedback). Pure data.
 */
import type { FamilyWords, LessonCopy } from '../../../engine/model/copy.ts';
import type { PatternId } from '../../../engine/model/types.ts';

export function cymbalWords(name: string): FamilyWords {
  return {
    instrument: name,
    player: 'drummer',
    reference: 'cymbal',
    inside: 'under the cymbal',
    outside: 'near the cymbal',
    axis: 'the cymbal’s straight-on line',
    facing: 'facing the cymbal',
    shield: 'cymbal in path',
    mountStand: 'Mount: a boom stand outside the kit, its boom clear of the swing, the stick and the player',
    mountClip: 'Mount: clamps to a stand under the cymbal — a clip made for it, with the player’s agreement',
    sheet: 'Use this sheet with a real kit. Get the player’s agreement first, and have the player stop while anything is being moved. Write down what you heard in your own words. Treat it as a tendency, not a promised result.',
    viewSide: 'Side view, from the player’s right,',
    viewTop: 'Top view',
  };
}

export const CYM_VIEW_WORDS = { side: 'Side view, from the player’s right,', top: 'Top view,' } as const;
export const CYM_WHERE = { inside: 'under the cymbal', outside: 'near the cymbal' } as const;

/** Under-mic patterns for the Studio-or-live page (one mic type, three ideal shapes). */
export function underPatterns(typeId: string): { id: PatternId; label: string; typeId: string }[] {
  return [
    { id: 'cardioid', label: 'cardioid', typeId },
    { id: 'supercardioid', label: 'supercardioid', typeId },
    { id: 'hypercardioid', label: 'hypercardioid', typeId },
  ];
}

export const CYM_CONTEXT_WORDS: Pick<LessonCopy['context'], 'deepNull' | 'cardioidReveal' | 'shieldNote' | 'activityDone' | 'learn'> = {
  activityDone: 'done — your aim or pattern put the monitor in a null',
  deepNull: 'On this simplified pattern a null looks infinitely deep. Real microphones reject far less there, and often least at low frequencies. Use the null to help you aim the mic, but do not expect silence. Some spill from the rest of the kit is a natural part of the sound.',
  cardioidReveal: 'What you just saw: a cardioid rejects the most sound from directly behind it (180°). When the mic points UP at a cymbal, its rear faces the floor — toward the monitors and the drums below.',
  shieldNote: 'Real patterns change with frequency and the stage reflects sound, so treat this picture as a rough idea, not a prediction.',
  learn: {
    intro: 'These choices depend on the stage or the room, not on the style of music: a mic above a cymbal can suit a loud stage, and a mic underneath can suit a quiet studio.',
    points: [
      { title: 'ROLE OF THE OVERHEADS', text: 'Studio: a good overhead pair often carries the cymbals well, and a close cymbal mic adds focus only when it helps. Live: check what the overheads and the room already give before adding a channel.' },
      { title: 'ABOVE OR UNDERNEATH', text: 'Above, a mic faces the cymbal and also the drums and the floor below it. A mic underneath, aimed up, has its rear toward the floor, so the monitors and much of the kit are on the side it rejects. That is one reason some engineers mic cymbals from below on loud stages.' },
      { title: 'CHANNEL COUNT', text: 'Each cymbal mic is one more open channel: more spill to manage and less gain before feedback. Fewer open mics are simpler.' },
      { title: 'MOUNTING', text: 'Cymbals swing and stands get bumped. Live, use secure, repeatable mounts and protect the cables; in the studio, you can pause the session and move a mic carefully.' },
    ],
    body: 'Cymbals are loud and spread their sound widely: placement and the overheads matter more than the mic model. A pattern’s rejection helps, but it does not remove a loud neighbor.',
    warn: 'No cymbal-mic position alone prevents feedback: the pattern, the other open mics, the monitors, the PA and the room all matter. Feedback is made on purpose only to ring out a system (to find the frequencies that feed back and turn them down), and only by the system’s operator, at a controlled level.',
  },
};

export const CYM_TWO_WARN = 'The two mics hear DIFFERENT faces of the cymbal, so this simplified graph shows only the shared part of the sound — not what the pair will sound like. The notch POSITIONS follow from the arrival-time difference and the polarity; their DEPTH depends on the two levels, which this model takes from distance alone — treat the depths as a rough guide. Judge the pair by ear, in mono, at matched levels.';

export const CYM_LINKS = {
  overheads: 'The Drum Overheads lesson (Lab 1) shows the pair above the kit that usually picks up every cymbal. Start there, then add a close cymbal mic only for what the pair is missing.',
  kit: 'The Complete Kit Setups lesson (Lab 1) builds a whole kit’s channels, from one mic up. It shows where a cymbal mic fits in the plan, and when it does not.',
} as const;
