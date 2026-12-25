/**
 * A04a TUBA — the look (charter §2 layer 3), drawn only from the shared
 * low-brass family (lessons/shared/lowbrass): the tuba on the player's lap,
 * its body and bows, four pistons under the right hand, and the bell UP or
 * FRONT, with the seated player and the chair — projected from the same
 * scene the collisions and the zones use. Its own HOW IT SOUNDS (the air
 * column, where the bell sends the sound) and WHERE IT SITS pages.
 */
import type { VariantId } from '../../engine/model/types.ts';
import type { LessonArt } from '../../engine/scene/sceneTypes.ts';
import { hitTestScene, makeLowBrassInstrument, makeLowBrassPortrait, placeLabels, type LabelSpot } from '../shared/lowbrass/LowBrassArt';
import { makeLowBrassSoundPage } from '../shared/lowbrass/LowBrassSoundPage';
import { makeLowBrassSettingPage } from '../shared/lowbrass/LowBrassSettingPage';
import { A04A_PLAN } from './plan.ts';
import type { BrassScene } from '../shared/lowbrass/lowBrassScene.ts';
import { FRONT, SPEC, UP } from './model.ts';

/** The labels for one orientation (off the instrument, with leaders). */
export function uprightLabels(s: BrassScene, view: 'side' | 'top'): LabelSpot[] {
  const up = s.orient === 'up';
  const valvesAt = s.valves[1].c;
  // The leader for the body goes to the bottom bow as drawn.
  const bow = s.tubes.find((t) => t.id === 'bowArt') ?? s.tubes.find((t) => t.id === 'bottomBow')!;
  // The leader goes to the 3rd valve slide's crook (the longest loop drawn
  // out of the valve block), where the slides read best from either view.
  const v3 = s.tubes.find((t) => t.id === 'vslide3');
  const slideAt = v3 ? v3.pts[Math.floor(v3.pts.length / 2)] : s.tubes.find((t) => t.id === 'slide1')!.pts[3];
  if (view === 'side') {
    return [
      { id: 'bell', text: up ? 'BELL — POINTS UP' : 'BELL — FACES FRONT', short: 'BELL', at: s.bell.rim, du: up ? 330 : 120, dv: up ? -60 : -s.bell.R - 120, align: 'left', alts: [{ du: -300, dv: -80, align: 'right' }] },
      { id: 'valves', text: 'PISTON VALVES', short: 'VALVES', at: valvesAt, du: 260, dv: -40, align: 'left' },
      { id: 'body', text: 'BODY AND BOWS', short: 'BODY', at: bow.pts[Math.floor(bow.pts.length / 2)], du: 330, dv: 120, align: 'left' },
      { id: 'mouth', text: 'MOUTHPIECE', at: s.J.mouth, du: -150, dv: -170, align: 'right' },
      { id: 'slides', text: 'TUNING SLIDES', short: 'SLIDES', at: slideAt, du: 110, dv: 70, align: 'left' },
    ];
  }
  return [
    { id: 'bell', text: up ? 'BELL — POINTS UP' : 'BELL — FACES FRONT', short: 'BELL', at: s.bell.rim, du: up ? 300 : 120, dv: up ? 240 : 300, align: 'left' },
    { id: 'valves', text: 'PISTON VALVES', short: 'VALVES', at: valvesAt, du: 260, dv: -150, align: 'left' },
    { id: 'mouth', text: 'MOUTHPIECE', at: s.J.mouth, du: -150, dv: -230, align: 'right' },
  ];
}

const sceneOf = (variant: VariantId) => (variant === 'front' ? FRONT : UP);

export const TUBA_ART: LessonArt = {
  Instrument: makeLowBrassInstrument(SPEC),
  labels: (view, variant) => placeLabels(view, uprightLabels(sceneOf(variant), view)),
  hitTest: (view, variant, u, v, tol) => hitTestScene(sceneOf(variant), variant === 'front' ? '.front' : '', view, u, v, tol),
  labelsYieldToMic: true,
  figure: makeLowBrassPortrait(SPEC, 'up', { u0: -480, u1: 760, v0: -1820, v1: 40 }, 'A tuba player seen from the right side, seated on a chair: the tuba’s large body resting on the lap and leaning against the chest, the mouthpiece at the lips, four piston valves under the right hand, and the wide bell rising beside the player’s head, pointing up.'),
  pages: {
    sound: makeLowBrassSoundPage({
      spec: SPEC,
      wall: false,
      subject: 'A tuba player seen from the right side, the tuba on the lap',
      shapesNote: 'This is a simplified pipe. The real tuba is a long, widening (conical) tube with a large bell, folded up — the folding does not change how the air inside vibrates. The valves add lengths of tube, which lowers the pitch of all the shapes together.',
      spreadNote: 'Only the overall trend is drawn: the low notes spread nearly all around — a little weaker on the side away from the bell — and the higher overtones go mostly where the bell points. An upward bell sends them to the ceiling; a front bell, toward the audience and the mics.',
      silentNote: 'This lab never plays a sound and draws no frequency curve for the tuba: how a real tuba sounds depends on the tuba, the player and the room. The pictures show where the sound comes from and where it goes.',
      reveal: 'Nearly all of the sound leaves from the bell — and where the bell points decides where the overtones go. That is why a tuba’s bell direction comes first when you plan where to put a mic.',
      registers: {
        low: 'The tuba’s lowest notes spread nearly all around the player, only a little weaker on the side away from the bell.',
        mid: 'Higher up, more of the sound follows the bell: the space the bell faces gets more than the space behind it.',
        high: 'The upper overtones — the attacks and the edge that make a low note easy to follow — go mostly where the bell points, in a cone around its axis.',
      },
    }),
    setting: makeLowBrassSettingPage({
      ...A04A_PLAN,
      nearA11y: 'A tuba player from above: the player on a chair facing right, the tuba on the lap with its wide bell beside the head, the player’s space hatched, a music stand in front and a euphonium player on the tuba player’s left.',
      wideA11y: { stage: 'The player on a stage, from above: the tuba player’s wedge in front, another wedge to the side, the audience below.', studio: 'The player in a studio room, from above, with a main pair in front of the players; beside each player a headphone mixer on its stand, each wired back to the control room at the room’s edge.' },
      nearLanding: 'Tap anything around the tuba player — or step through ITEM — to see what it means for a tuba mic. There is nothing to answer yet.',
      nearIdle: 'The tuba rests on the lap; the right hand works the valves; the bell sways a little as the player breathes. The euphonium beside the player is a neighbor a tuba mic will hear.',
      stageIdle: 'Two floor monitors and a PA with subwoofers: their low end reaches an open tuba mic too — check it with the player silent.',
      studioIdle: 'No monitors on the floor: each player hears the band on headphones, from a personal mixer beside them. The room is part of the picture now, and so is a main pair when the tuba plays in a group.',
      before: [
        { title: 'FIND THE BELL FIRST', text: '“Tuba” is not one shape: ask the player which tuba this is, where its bell points while playing — up, front or back — and whether they use a stand or support. Then hear a low held note, the lowest note actually written, short notes and a loud phrase.' },
        { title: 'WORK WITH THE TUBA AS IT IS', text: 'The tuba is heavy and its slides bend easily. Never use a slide as a handle or a mic mount, and let the player manage the horn while any hardware goes near it. Use a bell clip only if its maker confirms it fits this bell.' },
        { title: 'DO NOT SET A FILTER FROM THE WORD “TUBA”', text: 'A low-cut filter can thin the lowest written note and its harmonics. Choose any filter while the player plays the part, not from a table of settings.' },
      ],
      hearing: 'Protect your hearing in loud rehearsals and on loud stages. NIOSH advises no more than 85 dBA averaged over 8 hours a day, halving the time for every 3 dB above that; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that. These are limits for PEOPLE, measured where a person listens — a mic’s maximum SPL rating says nothing about what is safe for your ears. Keep levels and time sensible, and use hearing protection.',
    }),
  },
};
