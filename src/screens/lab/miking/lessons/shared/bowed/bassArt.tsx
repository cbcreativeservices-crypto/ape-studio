/**
 * THE DOUBLE BASS's look, shared by C06a (plucked) and C06b (bowed): the
 * bass on its endpin, the bassist standing behind it, the plucking hand's
 * path or the bow's sweep hatched — projected from the same posture the
 * collisions and the zones use (bass.ts) — plus the face-on portrait, the
 * HOW IT SOUNDS page (plucked or bowed string) and the WHERE IT SITS plan
 * (a jazz trio: the kit to the bassist's right, the piano to the left).
 */
import type { LessonArt } from '../../../engine/scene/sceneTypes.ts';
import { bowedHitTest, bowedLabels, makeBowedInstrument, makeBowedPortrait } from './BowedArt';
import { makeBowedSoundPage } from './BowedSoundPage';
import { makeBowedSettingPage } from './BowedSettingPage';
import { BASS_BOW, BASS_PLUCK, BASS_SPEC, BASS_VIEWS } from './bass.ts';
import { bassPlan } from './bassPlan.ts';
import { BASS_HEARING, type BassKind } from './bassWords.ts';

const L = BASS_SPEC.string.mm;

const LABELS = {
  // The bass is far larger than the cello whose offsets these began as: in
  // plan its 70 cm body would carry the words. Each label sits clear of the
  // body, with a leader back to its part (review LAB4 M2).
  side: {
    bridge: { du: 80, dv: -20, lead: true },
    fb: { du: 90, dv: -30, lead: true },
    scroll: { du: 230, dv: -10, lead: true },
    tail: { du: 90, dv: 40, lead: true },
    endpin: { du: 60, dv: -40 },
    player: { du: -150, dv: 40, align: 'right' as const },
  },
  top: {
    bridge: { du: 80, dv: -40, lead: true },
    fhole: { du: 240, dv: 20, lead: true },
    scroll: { du: -190, dv: -60, align: 'right' as const, lead: true },
    bow: { du: 260, dv: -110, lead: true },
    sweep: { du: 300, dv: -60, lead: true },
    player: { du: -217, dv: 74, align: 'right' as const },
  },
};

/** The drum kit to the bassist's right, the piano to the left (a typical
 *  trio): the plan's layout lives in bassPlan.ts (pure, for the overlap test). */
export { BASS_KIT_AT } from './bassPlan.ts';

export function bassArt(kind: BassKind): LessonArt {
  const bowed = kind === 'bow';
  const P = bowed ? BASS_BOW : BASS_PLUCK;
  return {
    Instrument: makeBowedInstrument(P, BASS_VIEWS, bowed),
    labels: (view) => bowedLabels(P, view, LABELS, bowed),
    hitTest: (view, _v, u, v, tol) => bowedHitTest(P, view, u, v, tol, bowed),
    figure: makeBowedPortrait(
      BASS_SPEC,
      'A double bass seen face-on, lying with its scroll to the right: the tall arched top with its two f-holes, the bridge, the tailpiece and the endpin, the long fingerboard, the tuning machines and the scroll, four strings; a bass bow beneath, its tip at the left and its frog at the right.',
    ),
    pages: {
      sound: makeBowedSoundPage(
        bowed
          ? {
              spec: BASS_SPEC,
              excite: 'bow',
              stringName: 'The open E string',
              hz: BASS_SPEC.lowest.hz,
              points: [
                { id: 'bridge', label: 'NEAR BRIDGE', at: 40 / L, blurb: 'About 4 cm from the bridge: the bow drives the high shapes strongly.' },
                { id: 'mid', label: 'USUAL', at: 100 / L, blurb: 'About 10 cm from the bridge, in the middle of the bow’s usual range.' },
                { id: 'board', label: 'TOWARD BOARD', at: 170 / L, blurb: 'About 17 cm from the bridge, toward the fingerboard.' },
                { id: 'over', label: 'OVER BOARD', at: 320 / L, blurb: 'Over the end of the fingerboard: a softer sound, with fewer high shapes.' },
              ],
              pointDefault: 'mid',
              subject: 'The double bass cut across at the bridge, seen along the strings: the arched top and the back, the ribs, the bass bar, the soundpost, the tall bridge, four strings and the bow',
              shapesNote: 'This is a simplified string. On a real bass the thick strings are stiff, the ends are not perfectly still, and the body favors some pitches — but the whole-number pattern and the still points stay very close to what you see here.',
              motionNote: 'This is the ideal bowed string. Real bowing adds roughness: the bow bites into the string, and on a bass the rosin grips hard. How hard and how fast the bassist bows also changes the tone.',
              silentNote: 'This lab never plays a sound and draws no frequency curve for the bass: how a real bass sounds depends on the instrument, the strings, the bow and the player. The pictures show where the sound comes from and where it leaves.',
              reveal: 'The bow never strikes: it grips the string, lets it slip, and grips it again — once every vibration, for as long as it moves.',
            }
          : {
              spec: BASS_SPEC,
              excite: 'pluck',
              stringName: 'The open E string',
              hz: BASS_SPEC.lowest.hz,
              points: [
                { id: 'bridge', label: 'NEAR BRIDGE', at: 60 / L, blurb: 'About 6 cm from the bridge: a brighter, more percussive pluck.' },
                { id: 'mid', label: 'USUAL', at: 180 / L, blurb: 'About 18 cm from the bridge, in the plucking hand’s usual range.' },
                { id: 'board', label: 'END OF BOARD', at: 300 / L, blurb: 'About 30 cm from the bridge, just over the end of the fingerboard: rounder, fewer high shapes.' },
              ],
              pointDefault: 'mid',
              subject: 'The double bass cut across at the bridge, seen along the strings: the arched top and the back, the ribs, the bass bar, the soundpost, the tall bridge, four strings and a plucking finger',
              shapesNote: 'This is a simplified string. On a real bass the thick strings are stiff, the ends are not perfectly still, and the body favors some pitches — but the whole-number pattern and the still points stay very close to what you see here.',
              motionNote: 'This is the ideal plucked string, ringing without losses. A real string loses its high shapes first, so the note grows rounder as it dies away — and where and how the bassist plucks changes the tone.',
              silentNote: 'This lab never plays a sound and draws no frequency curve for the bass: how a real bass sounds depends on the instrument, the strings and the player. The pictures show where the sound comes from and where it leaves.',
              reveal: 'Nothing keeps a plucked string going: after the pluck it rings, and the note slowly dies away.',
            },
      ),
      setting: makeBowedSettingPage({
        ...bassPlan(kind),
        nearA11y: bowed
          ? 'A bass in a small group from above: the bassist standing behind the bass, the bow’s sweep hatched, the endpin, a drum kit to the bassist’s right and a grand piano to the left.'
          : 'A bass in a jazz trio from above: the bassist standing behind the bass, the plucking hand’s path hatched, the endpin, a drum kit to the bassist’s right and a grand piano to the left.',
        wideA11y: { stage: 'The player on a stage, from above: the bassist’s wedge in front, the audience below.', studio: 'The player in a studio room, from above.' },
        nearLanding: 'Tap anything around the bassist — or step through ITEM — to see what it means for a bass mic. There is nothing to answer yet.',
        nearIdle: bowed
          ? 'The bassist stands behind the bass; the bow sweeps out to both sides; the endpin and the feet share the floor. The drums and the piano are neighbors a bass mic will hear.'
          : 'The bassist stands behind the bass; the plucking hand works near the lower end of the fingerboard; the endpin and the feet share the floor. The drums and the piano are neighbors a bass mic will hear.',
        stageIdle: 'A floor wedge sits in front of the bassist and a loud drum kit sits to one side. The bass’s large body reflects the sound of both into a mic. The PA carries most of the bass to the audience.',
        studioIdle: 'There are no monitors on the floor. The room is part of the picture now, and its modes (low frequencies that build up between the walls) can make one note boom.',
        before: [
          { title: 'ASK THE BASSIST FIRST', text: bowed ? 'How do they stand and move? Where does the bow go in long strokes and string crossings? Do they also pluck some notes (pizzicato)? Is there a pickup? What sound do they want? Hear the bass unamplified in the room, from the low E up.' : 'How do they stand and move? Do they slap? Is there a pickup, and do they use it? What sound do they want? Hear the bass unamplified in the room — low notes, higher walking lines, accents and soft notes.' },
          { title: 'WORK WITH THE BASS AS IT IS', text: 'The bass is valuable, heavy and easy to knock over, and it is the bassist’s. Ask before touching it. Nothing may press on the bridge, the top, the f-holes or the varnish. No clip goes on without the bassist’s agreement, and no stand goes where it could tip onto the bass.' },
        ],
        hearing: BASS_HEARING,
      }),
    },
  };
}
