/**
 * C09a VIOLIN / FIDDLE — the look (charter §2 layer 3), drawn only from
 * the shared bowed family: the violin, its bow and sweep, and the player
 * standing or seated (the variant), projected from the same postures the
 * collisions and the zones use. Its own HOW IT SOUNDS and WHERE IT SITS
 * pages, and a face-on portrait for ORIENT.
 */
import type { ReactElement } from 'react';
import type { VariantId, ViewId } from '../../engine/model/types.ts';
import type { LessonArt } from '../../engine/scene/sceneTypes.ts';
import { bowedHitTest, bowedLabels, makeBowedInstrument, makeBowedPortrait } from '../shared/bowed/BowedArt';
import { makeBowedSoundPage } from '../shared/bowed/BowedSoundPage';
import { makeBowedSettingPage } from '../shared/bowed/BowedSettingPage';
import { partIn } from '../shared/bowed/bowedModel.ts';
import { SEATED, SPEC, STANDING, VIOLIN_MODEL, VIOLIN_VIEWS } from './geometry.ts';
import { C09A_PLAN } from './plan.ts';

const POSE = (v: VariantId) => (v === 'seated' ? SEATED : STANDING);
const L = SPEC.string.mm;
const StandInst = makeBowedInstrument(STANDING, VIOLIN_VIEWS, true);
const SeatInst = makeBowedInstrument(SEATED, VIOLIN_VIEWS, true);

function ViolinInstrument({ view, variant }: { view: ViewId; variant: VariantId }): ReactElement {
  return variant === 'seated' ? <SeatInst view={view} variant={variant} /> : <StandInst view={view} variant={variant} />;
}

const LABELS = {
  // (Lab art fix 2026-10-16, the grader at 3x: BRIDGE, SCROLL and BOW sat on
  // the violin.) Set clear of the instrument, each on a leader to its part.
  side: {
    bridge: { du: 30, dv: -130, align: 'center' as const, lead: true },
    scroll: { du: 70, dv: -70, lead: true },
    bow: { du: 70, dv: -70, lead: true },
    player: { du: -150, dv: 30, align: 'right' as const },
  },
  top: {
    bridge: { du: 50, dv: 10 },
    scroll: { du: 30, dv: -40 },
    chin: { du: -60, dv: 30, align: 'right' as const },
    sweep: { du: 0, dv: 40, align: 'center' as const },
    player: { du: -120, dv: 0, align: 'right' as const },
  },
};

export const VIOLIN_ART: LessonArt = {
  Instrument: ViolinInstrument,
  // A mic over the violin: a word under it steps back (the mic is the lesson).
  labelsYieldToMic: true,
  labels: (view, variant) => bowedLabels(POSE(variant), view, LABELS, true),
  hitTest: (view, variant, u, v, tol) => {
    const id = bowedHitTest(POSE(variant), view, u, v, tol, true);
    return id ? partIn(VIOLIN_MODEL, id, variant) : null;
  },
  figure: makeBowedPortrait(SPEC, 'A violin seen face-on, lying with its scroll to the right: the arched top with its two f-holes, the bridge, the tailpiece and the chin rest, the fingerboard, the pegs and the scroll, four strings; its bow beneath, tip at the left and the frog at the right.'),
  pages: {
    sound: makeBowedSoundPage({
      spec: SPEC,
      excite: 'bow',
      stringName: 'The open G string',
      hz: SPEC.lowest.hz,
      points: [
        { id: 'bridge', label: 'NEAR BRIDGE', at: 12 / L, blurb: 'About 1 cm from the bridge: the bow drives the high shapes strongly.' },
        { id: 'mid', label: 'USUAL', at: 30 / L, blurb: 'About 3 cm from the bridge, in the middle of the bow’s usual range.' },
        { id: 'board', label: 'TOWARD BOARD', at: 49 / L, blurb: 'About 5 cm from the bridge, toward the fingerboard.' },
        { id: 'over', label: 'OVER BOARD', at: 88 / L, blurb: 'Over the end of the fingerboard: a softer sound, with fewer high shapes.' },
      ],
      pointDefault: 'mid',
      subject: 'The violin cut across at the bridge, seen along the strings: the arched top and back, the ribs, the bass bar, the soundpost, the bridge, four strings and the bow',
      shapesNote: 'This is a simplified string. On a real violin the strings are stiff, the ends are not perfectly still, and the body favors some pitches — but the whole-number pattern and the still points stay very close to what you see here.',
      motionNote: 'This is the ideal bowed string. Real bowing adds the bow’s bite, and how hard, how fast and where the player bows all change the tone.',
      silentNote: 'This lab never plays a sound and draws no frequency curve for the violin: how a real violin sounds depends on the instrument, the strings, the bow and the player. The pictures show where the sound comes from and where it leaves.',
      reveal: 'The bow never strikes: it grips the string, lets it slip, and grips it again — once every vibration, for as long as it moves.',
    }),
    setting: makeBowedSettingPage({
      ...C09A_PLAN,
      nearA11y: 'A violinist from above: the violin under the chin pointing forward-left, the bow’s sweep hatched across it, a music stand in front, and a second violin and a viola beside the player.',
      wideA11y: { stage: 'The player on a stage, from above: the player’s wedge in front, another wedge to the side, the audience below.', studio: 'The player in a studio room, from above, with a main pair on a tall stand in front of the group.' },
      nearLanding: 'Tap anything around the violinist — or step through ITEM — to see what it means for a violin mic. There is nothing to answer yet.',
      nearIdle: 'The violin sits under the chin; the bow sweeps out to the player’s right and back over the left shoulder; the head is at the chin rest. The second violin and the viola are neighbors a violin mic will hear.',
      stageIdle: 'Two floor monitors: the player’s own wedge in front, and another player’s to the side. Monitors, the PA and a loud band all reach a violin mic.',
      studioIdle: 'No monitors on the floor. The room is part of the picture now, and so is a main pair when the violin plays in a group.',
      before: [
        { title: 'ASK THE PLAYER FIRST', text: 'Standing or seated, and how do they move? Where does the bow go in long strokes and string crossings? Will they pluck the strings (pizzicato)? What sound do they want: a classical sound that includes the room, or a fiddle that stands apart from the band? Hear the violin unamplified first, from the low G to the high E, quiet and loud.' },
        { title: 'WORK WITH THE VIOLIN AS IT IS', text: 'The violin is delicate and often valuable, and it is the player’s. Ask before touching it. Nothing may press on the bridge, the f-hole edges or the varnish, and no clip goes on without the player’s agreement.' },
      ],
      hearing: 'Protect your hearing during soundcheck and on loud stages. NIOSH advises no more than 85 dBA averaged over 8 hours a day, halving the time for every 3 dB above that; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that. These are limits for PEOPLE, measured where a person listens — a mic’s maximum SPL rating says nothing about what is safe for your ears. Control monitor levels, and use hearing protection where it is loud.',
    }),
  },
};
