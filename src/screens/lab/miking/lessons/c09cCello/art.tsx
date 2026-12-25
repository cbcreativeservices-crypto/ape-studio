/**
 * C09c CELLO — the look (charter §2 layer 3), drawn only from the shared
 * bowed family (lessons/shared/bowed): the cello, its bow and sweep, the
 * seated cellist and the chair, projected from the same posture the
 * collisions and the zones use. Its own HOW IT SOUNDS and WHERE IT SITS
 * pages (the drum pages do not fit a string).
 */
import type { LessonArt } from '../../engine/scene/sceneTypes.ts';
import { bowedHitTest, bowedLabels, makeBowedInstrument, makeBowedPortrait } from '../shared/bowed/BowedArt';
import { makeBowedSoundPage } from '../shared/bowed/BowedSoundPage';
import { makeBowedSettingPage } from '../shared/bowed/BowedSettingPage';
import { CELLO_VIEWS } from './geometry.ts';
import { POSTURE, SPEC } from './model.ts';
import { C09C_PLAN } from './plan.ts';

const P = POSTURE;
const L = SPEC.string.mm;

const LABELS = {
  side: {
    bridge: { du: 70, dv: -30, lead: true },
    fb: { du: 90, dv: -30, lead: true },
    // No SCROLL here: seated tall, the cellist's head hides the scroll from
    // the player's right (owner 2026-10-10) — it stays named from above.
    tail: { du: 90, dv: 30 },
    endpin: { du: 40, dv: -60 },
    player: { du: -140, dv: 60, align: 'right' as const },
  },
  top: {
    bridge: { du: 60, dv: -20 },
    fhole: { du: 60, dv: 40 },
    scroll: { du: -60, dv: -40, align: 'right' as const },
    bow: { du: 0, dv: -40, align: 'center' as const },
    sweep: { du: 0, dv: -60, align: 'center' as const },
    player: { du: -40, dv: 0, align: 'right' as const },
  },
};

export const CELLO_ART: LessonArt = {
  // A mic in front of the bridge: a word under it steps back (lab art fix 2026-10-16).
  labelsYieldToMic: true,
  Instrument: makeBowedInstrument(P, CELLO_VIEWS, true),
  labels: (view) => bowedLabels(P, view, LABELS, true),
  hitTest: (view, _v, u, v, tol) => bowedHitTest(P, view, u, v, tol, true),
  figure: makeBowedPortrait(SPEC, 'A cello seen face-on, lying with its scroll to the right: the arched top with its two f-holes, the bridge, the tailpiece and the endpin, the fingerboard, the pegs and the scroll, four strings; its bow beneath, tip at the left and the frog at the right.'),
  pages: {
    sound: makeBowedSoundPage({
      spec: SPEC,
      excite: 'bow',
      stringName: 'The open C string',
      hz: SPEC.lowest.hz,
      points: [
        { id: 'bridge', label: 'NEAR BRIDGE', at: 20 / L, blurb: 'About 2 cm from the bridge: the bow drives the high shapes strongly.' },
        { id: 'mid', label: 'USUAL', at: 55 / L, blurb: 'About 5.5 cm from the bridge, in the middle of the bow’s usual range.' },
        { id: 'board', label: 'TOWARD BOARD', at: 100 / L, blurb: 'About 10 cm from the bridge, toward the fingerboard.' },
        { id: 'over', label: 'OVER BOARD', at: 180 / L, blurb: 'Over the end of the fingerboard: a softer sound, with fewer high shapes.' },
      ],
      pointDefault: 'mid',
      subject: 'The cello cut across at the bridge, seen along the strings: the arched top and back, the ribs, the bass bar, the soundpost, the bridge, four strings and the bow',
      shapesNote: 'This is a simplified string. On a real cello the strings are stiff, the ends are not perfectly still, and the body favors some pitches — but the whole-number pattern and the still points stay very close to what you see here.',
      motionNote: 'This is the ideal bowed string. Real bowing adds a little roughness — the bow’s bite — and how hard and how fast the cellist bows changes the tone.',
      silentNote: 'This lab never plays a sound and draws no frequency curve for the cello: how a real cello sounds depends on the instrument, the strings, the bow and the player. The pictures show where the sound comes from and where it leaves.',
      reveal: 'The bow never strikes: it grips the string, lets it slip, and grips it again — once every vibration, for as long as it moves.',
    }),
    setting: makeBowedSettingPage({
      ...C09C_PLAN,
      nearA11y: 'The cello’s seat in a string quartet, from above: the cellist on a chair with the cello in front, the bow’s sweep hatched, a music stand in front, and a viola and a violin nearby.',
      wideA11y: { stage: 'The player on a stage, from above: the cellist’s wedge in front, another wedge to the side, the audience below.', studio: 'The player in a studio room, from above, with a main pair on a tall stand in front of the group.' },
      nearLanding: 'Tap anything around the cellist — or step through ITEM — to see what it means for a cello mic. There is nothing to answer yet.',
      nearIdle: 'The cellist sits behind the cello; the bow sweeps out to both sides; the endpin, the chair and the feet share the floor. The viola and the violin are neighbors a cello mic will hear.',
      stageIdle: 'Two floor monitors: the cellist’s own wedge in front, and another player’s to the side. Monitors, the PA and loud neighbors all reach a cello mic — and the cello’s body reflects them.',
      studioIdle: 'No monitors on the floor. The room is part of the picture now, and so is a main pair when the cello plays in a group.',
      before: [
        { title: 'ASK THE PLAYER FIRST', text: 'How do they sit and sway? Where does the bow go in long strokes and string crossings? Will they pluck the strings (pizzicato)? What sound do they want: a full body, more bow, more room? Hear the cello unamplified in the room first, from the low C to the high A.' },
        { title: 'WORK WITH THE CELLO AS IT IS', text: 'The cello is valuable and delicate, and it is the cellist’s. Ask before touching it; nothing presses the bridge, the top, the f-holes or the varnish, and no clip goes on without their agreement.' },
      ],
      hearing: 'Protect your hearing during soundcheck and on loud stages. NIOSH advises no more than 85 dBA averaged over 8 hours a day, halving the time for every 3 dB above that; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that. These are limits for PEOPLE, measured where a person listens — a mic’s maximum SPL rating says nothing about what is safe for your ears. Turn monitors down before moving a mic near a player, keep levels sensible, and use hearing protection.',
    }),
  },
};
