/**
 * F09 LOCATION SPEECH — the suggested starting points (charter §2 layer 1),
 * on frame V (lessons/shared/voice) and the location kit
 * (lessons/shared/field/location.ts). Source keys: docs/labs/miking/
 * location_speech/SOURCES.md (and measurement_mics/SOURCES.md §0); every
 * distance is from the LIP POINT to the mic's CAPSULE — owner 2026-10-08
 * (L6A): a shotgun's capsule sits about 20 cm behind its tip, as in F01–F05;
 * the tip keeps the frame clearance and is tested for collision.
 *
 * SET (indoors, a medium shot)
 *   loc.boom   just above the frame line, aimed at the mouth (RODE-SG
 *              practice "just outside the frame"; the 150 mm clearance and the
 *              45° are drawing defaults) — the worked example;
 *   loc.lav    on the chest just above the sternum (SHURE-LAV) — its
 *              distance read from the drawing (UNKNOWN in the research);
 *   loc.plant  an alternative for the keys: a planted miniature in a prop on
 *              the counter (DPA-PLANT; its place a drawing default);
 *   loc.cam    on the camera — the wider, farther view (DERIVED: the camera's
 *              distance).
 * OUTDOORS: loc.boom.out (the boom in a fur windshield), loc.lav.out,
 *   loc.cam.out — the power line's 3 m keep-out is in the model.
 * LIVE: loc.stage (a handheld within about 10 cm — Lab 5's stage row,
 *   DPA-VOICE), loc.headset (Lab 5's headset row), loc.lav.live.
 */
import type { DocumentedZone, Provenance, Vec3 } from '../../engine/model/types.ts';
import { MIC_TYPES } from '../../data/micTypes.ts';
import { FRAME_V } from '../shared/voice/voiceSpec.ts';
import { voiceZone, type VoiceZoneSpec } from '../shared/voice/voiceZones.ts';
import { headsetRow, stageRow } from '../shared/voice/voiceStarts.ts';
import { aimOf } from '../shared/ensemble/frameS.ts';
import { BOOM, BOOM_FUR, CAMERA_BOX, COUNTER_BOX, F09_MODEL, KEYS, LAV_P } from './geometry.ts';
import { CAM_CAPSULE_MM } from '../shared/field/fieldMics.ts';

const ill = (reason: string): Provenance => ({ kind: 'illustrative', reason });
const sub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const LIP: Vec3 = { x: 0, y: 0, z: 0 };

const BOOM_BAND = 'Start as close as the frame allows: the mic’s tip just above the top of the shot — here its capsule about 80 cm from the lips (about 90 cm outdoors, in the fur cover) — aimed down at the mouth. A wider shot pushes it farther away.';
const BOOM_TEND = 'A natural voice with some of the room around it. Closer brings more voice and less room; a wider shot forces the boom farther away. The operator turns the mic with the head as the talker turns.';
const BOOM_CHECKS = ['The top of the frame: no mic, pole or shadow in the shot', 'Head turns: the mic re-aimed with the talker', 'Wind, handling and the pole’s cable: all quiet in rehearsal'];

/** The boom: a voice zone above the mouth (approached 30–80° above its axis),
 *  aimed at the mouth, its start the location kit's boomStart. */
function boomSpec(id: string, variant: string, micTypeIds: string[], boom: { d: number } = BOOM): VoiceZoneSpec {
  return {
    id,
    label: 'Just above the frame line, aimed at the mouth',
    band: BOOM_BAND,
    kind: 'trial',
    src: 'RODE-SG',
    quote: 'a directional mic "just outside the frame", aimed at the talker (the lesson L12, L29; RODE-SG not re-read: PRACTICE)',
    bandProv: ill('no source gives a boom distance: 35–120 cm is the lab’s band; the start keeps the tip 15 cm above a medium shot’s top edge, 45° above the mouth’s axis, read to the capsule behind it (location.boomStart; drawing defaults)'),
    distance: { min: 350, max: 1200 },
    off: { min: 30, max: 80, toward: 'up', prov: ill('from above and a little in front: 30–80° above the mouth’s axis (the lab’s drawing)') },
    aimTol: 15,
    micTypeIds,
    variant,
    start: { d: [boom.d, boom.d + 10, boom.d + 20, boom.d + 40], deg: 45, spread: 2, at: 'mouth' },
    tendency: BOOM_TEND,
    checks: BOOM_CHECKS,
  };
}

/** The body mic on the chest, its start the drawing's place above the sternum. */
function lavZone(id: string, variant: string, alternative: boolean): DocumentedZone {
  const base = voiceZone(F09_MODEL, FRAME_V, {
    id,
    label: alternative ? 'A body mic on the chest — an alternative for a presenter who moves' : 'On the chest, just above the breastbone',
    band: 'With the wearer’s agreement, clip it to the clothing just above the breastbone, the capsule clear of fabric that rubs — here about 21 cm from the lips. Route and secure the cable with a small loop.',
    kind: 'sourced',
    src: 'SHURE-LAV',
    quote: 'Place the shirt microphone above the sternum',
    bandProv: ill('no source gives a distance from the mouth: 15–32 cm is the lab’s band around the drawing’s place (21 cm)'),
    distance: { min: 150, max: 320 },
    off: { min: 55, max: 100, toward: 'down', prov: ill('below the mouth, on the chest: 55–100° below the mouth’s axis (the drawing)') },
    aimTol: 60,
    aimProv: ill('an omni: its aim matters little — pointed up toward the mouth (the lab’s tolerance)'),
    micTypeIds: ['locLav'],
    mount: 'clip',
    variant,
    start: { d: [Math.hypot(LAV_P.x, LAV_P.y)], deg: (Math.atan2(LAV_P.y, LAV_P.x) * 180) / Math.PI, spread: 2, at: 'mouth' },
    noDraw: true,
    tendency: 'One steady distance from the mouth however wide the shot — but you may hear a chest-heavy tone, clothing noise and breath, and the mic does not turn with the head.',
    checks: ['Speech, a turn, sitting and fabric movement at performance pace', 'Rubbing, muffling, jewelry and breath', 'The bodypack, the cable loop and the radio link secure'],
  }, MIC_TYPES);
  // The start is the drawing's own place on the chest (aimed at the mouth).
  return { ...base, start: { p: LAV_P, ...aimOf(sub(LIP, LAV_P)) } };
}

/** A surface-mounted mic's start: its front on the part's top, aimed −x. */
const flat = (p: Vec3) => ({ p, az: 0, el: 0 });

export const F09_ZONES: DocumentedZone[] = [
  /* ── SET ── */
  voiceZone(F09_MODEL, FRAME_V, boomSpec('loc.boom', 'set', ['locBoomSgCap', 'locBoomHyper']), MIC_TYPES),
  lavZone('loc.lav', 'set', false),
  {
    id: 'loc.plant',
    label: 'Behind a prop on the counter, aimed across the keys',
    band: 'An alternative for the action: a small mic hidden behind a prop on the counter, about 20–40 cm from the keys, aimed across them toward the talker — approved by the production, out of sight of the camera and out of reach of hands.',
    kind: 'sourced',
    src: 'DPA-PLANT',
    quote: 'A small microphone for hiding in a fixed place on set',
    bandProv: ill('no source gives a distance: 15–45 cm from the keys is the lab’s band; the prop and its place are drawing defaults'),
    refSurface: 'keys',
    side: 'either',
    distance: { min: 150, max: 450 },
    aim: { maxOffAxis: 25, prov: ill('aimed at the keys within 25° (the lab’s tolerance)') },
    requires: { variant: 'set', micTypeIds: ['locPlant'], mount: 'surface' },
    start: flat({ x: 700, y: COUNTER_BOX.min.y - 12, z: KEYS.z }),
    tendency: 'The action itself, close and clear, on its own channel — with some of the counter’s vibration. The mic covers one place: when the action moves, the mic does not.',
    checks: ['All the planned moves: does the action stay in its place?', 'Vibration through the counter', 'Out of sight of the camera and out of reach of hands'],
  },
  {
    id: 'loc.cam',
    label: 'On the camera — a wider view of the room',
    band: 'For a reference track or a quick shot: a short shotgun on the camera, aimed at the talker — as far away as the camera is: its capsule about 2.6 m away here.',
    kind: 'trial',
    src: 'LESSON-F09',
    quote: 'Use a secured on-camera mic for guide sound … directionality alone does not compensate for a distant camera (L24–L25)',
    bandProv: ill('DERIVED: the camera’s distance (a drawing default, 2.5 m to the lens)'),
    refSurface: 'mouth',
    side: 'either',
    distance: { min: 2200, max: 2700 },
    aim: { maxOffAxis: 20, prov: ill('aimed at the talker within 20° (the lab’s tolerance)') },
    requires: { variant: 'set', micTypeIds: ['locCamCap'], mount: 'surface' },
    start: flat({ x: CAMERA_BOX.min.x + 20 + CAM_CAPSULE_MM, y: CAMERA_BOX.min.y - 20, z: 0 }),
    tendency: 'The voice from where the camera stands: much more of the room and the noise, and the voice weaker against them. Directional pickup does not make up for the distance.',
    checks: ['How clear the words are compared with the boom or the body mic', 'Camera motors, handling and the operator’s own voice', 'The level: move a mic closer before raising gain'],
  },
  /* ── OUTDOORS ── */
  voiceZone(F09_MODEL, FRAME_V, { ...boomSpec('loc.boom.out', 'outdoor', ['locBoomFurCap'], BOOM_FUR), checks: ['The power line: the pole and the mic at least 3.1 m (10 ft) away', 'Wind noise with the fur on; the fur does not keep rain out', 'The top of the frame and the head turns'] }, MIC_TYPES),
  lavZone('loc.lav.out', 'outdoor', false),
  {
    id: 'loc.cam.out',
    label: 'On the camera — a wider view of the place',
    band: 'For a reference track: a short shotgun on the camera, aimed at the talker — its capsule about 2.6 m away, with all of the wind and street noise in between.',
    kind: 'trial',
    src: 'LESSON-F09',
    quote: 'Use a secured on-camera mic for guide sound … directionality alone does not compensate for a distant camera (L24–L25)',
    bandProv: ill('DERIVED: the camera’s distance (a drawing default)'),
    refSurface: 'mouth',
    side: 'either',
    distance: { min: 2200, max: 2700 },
    aim: { maxOffAxis: 20, prov: ill('aimed at the talker within 20° (the lab’s tolerance)') },
    requires: { variant: 'outdoor', micTypeIds: ['locCamCap'], mount: 'surface' },
    start: flat({ x: CAMERA_BOX.min.x + 20 + CAM_CAPSULE_MM, y: CAMERA_BOX.min.y - 20, z: 0 }),
    tendency: 'The voice as heard from the camera’s place, with the wind, the traffic and other outdoor noise far louder compared with it. A reference, not the main voice.',
    checks: ['Wind noise: this mic has no fur cover', 'How clear the words are compared with the boom or the body mic', 'Camera handling and motors'],
  },
  /* ── LIVE ── */
  voiceZone(F09_MODEL, FRAME_V, stageRow({ id: 'loc.stage', variant: 'live', micTypeIds: ['vocDynCard', 'vocDynSuper'], label: 'A handheld close, within about 10 cm', band: 'For a presenter on a stage, try the handheld within about 10 cm (4 in) of the lips, at a steady angle and distance — close enough that the mic hears the voice louder than the PA and the room.', tendency: 'A strong, steady voice over the PA and the room — and the most gain before feedback. The level changes if the hand drifts, so ask the presenter to hold the mic in one steady place.', checks: ['A steady distance and angle as the presenter moves', 'Plosives (pops on P and B) and handling noise', 'Whether the wedge sits where the pattern rejects most'] }), MIC_TYPES),
  voiceZone(F09_MODEL, FRAME_V, headsetRow({ id: 'loc.headset', variant: 'live', micTypeIds: ['vocHeadset'], tendency: 'One steady distance however the presenter moves and turns, with no mic to hold. Off to the side of the mouth, it hears a little less of the voice’s highs.', checks: ['The capsule where its maker says, out of the breath', 'The windscreen on; no sweat or makeup on the capsule', 'The bodypack and cable secured'] }), MIC_TYPES),
  lavZone('loc.lav.live', 'live', true),
];
