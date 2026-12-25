/**
 * Mic & Speaker Labs — Skia visualization core (owner 2026-07-29).
 *
 * VISUAL-FIRST LAUNCH (owner decision): these labs teach microphone capture
 * and loudspeaker coverage entirely through manipulable drawings — audio
 * demonstrations are explicitly "coming in a future release" and every screen
 * says so. HONESTY (§1.7): every curve here is an ILLUSTRATIVE MODEL (polar
 * equations, simplified response shelves, conceptual coverage) — never a
 * measurement, never an SPL prediction; each host panel badges that.
 *
 * VISUAL STANDARDS (owner ruling, docs/APE_VISUAL_STANDARDS_2026_07_29.md):
 * physical objects (mics, heads, hands, cabinets, stands, pop gear) are drawn
 * as recognizable illustrations — layered gradient-filled paths, light from
 * the upper-left, soft glows, floor/vignette scene depth. Abstract data
 * (curves, coverage cells, polar plots, ripples) stays geometric but styled:
 * gradient underfills and glow strokes, never hairline-on-black. All math
 * and readout semantics are IDENTICAL to the pre-retrofit file.
 *
 * ONLY this file (and foundations/viz, which it reuses clocks from) imports
 * '@shopify/react-native-skia'; it is loaded solely through
 * micspeaker/skiaGate.requireMsViz(), so pre-Skia clients never evaluate it.
 *
 * Models used (kept honest in shape):
 *   polar        r(θ) = |A + B·cosθ|          (first-order pattern family) —
 *                drawn as a conceptual pickup FIELD: gain × 1/d through the
 *                quantized jet colormap (owner 2026-07-29), never a
 *                measured polar response
 *   distance     level ∝ 1/d (drawn),         direct/room bars conceptual;
 *                scene shows a conceptual direct-field + room-glow heat map
 *   proximity    LF shelf grows as distance shrinks — directional mics only
 *   off-axis     broadband 20·log10|A+B·cosθ| + growing HF rolloff
 *   coverage     coverageModel.ts: a beam whose rated angle is its −6 dB
 *                angle × inverse-square 1/d² × directivity — drawn as a fine
 *                quantized-jet heat map (owner 2026-07-29), true scale
 *                (fix pass 2026-10-16); the legacy 4-band classifier
 *                (classifyCoverage) keeps its exact thresholds
 */
import { useEffect, useMemo } from 'react';
import { Text as RNText, View } from 'react-native';
import {
  BlurMask,
  Canvas,
  Circle,
  Group,
  Line as SkLine,
  LinearGradient,
  Path,
  PathOp,
  RadialGradient,
  Skia,
  vec,
} from '@shopify/react-native-skia';
import {
  Easing,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
// Reuse the house clocks (same Skia-gated load condition as this file).
import { usePhaseClock } from '../foundations/viz';
import { useStageTextScale } from '../rack/stageAspect';
import { fonts } from '../../../theme/tokens';
import { fitValue } from '../../../theme/legibility';
import { heatColor } from '../../../features/tools/levelColor';
import { CondenserMic, HandheldMic } from '../../../features/lab/micDrawings';
import { HeadIcon } from '../../../features/lab/headIcons';
import { ChairsSide, ChairsTop, makeChairsSide, makeChairsTop } from '../../../features/lab/audienceChairs';
import { CHAIR_MM, CHAIR_PITCH_MM, FRONT_ROW_GAP_MM } from '../../../features/lab/audienceChairsModel';
// The house figures (fix pass 2026-10-16: the coverage scenes drew a stick
// guitarist and line-art head icons for the band): Miking's PlayerFigure and
// its plan-view players, in millimetres, scaled to the scene's metre.
// (figure V2, wave 7 of D78: the band and the singer in the cast, the approved drawing)
import { PersonSideV2, PersonTopV2 } from '../miking/lessons/shared/figureV2/personV2';
import { PlayerTopV2 } from '../miking/lessons/shared/figureV2/elsewhereTop';
import { BAND_TOP_PLAYERS } from '../miking/lessons/shared/figureV2/elsewhereBand';
import { castFor } from '../miking/lessons/shared/figureV2/cast';
import { FLOOR_Y as SINGER_FLOOR_MM, SINGER_NECK, SINGER_SIDE, SINGER_TOP } from '../miking/lessons/shared/voice/voicePose';
import { PlanInstrumentEdge } from '../miking/lessons/shared/speakers/BacklinePlan';
import { coverageT, dirGain, smoothEdge } from './coverageModel';
export { usePhaseClock, useVizClock } from '../foundations/viz';

const PARTICLE = '#cfd2d8';
const WAVE = '#ffc64d';
const CONE = '#8a8c94';
const ACCENT_GREEN = '#5bff85';
const ACCENT_BLUE = '#6fa8ff';
const ACCENT_RED = '#ff6b5e';
const ACCENT_YELLOW = '#ffd76b';
/** Speaker 1's identity color: the dock slider's default amber (colors.amber). */
const SPK1_RING = '#ffc64d';
/** SPK-01: the side view's name, drawn on the display. */
export const SIDE_VIEW_LABEL = 'SIDE VIEW: stage on the left, back wall on the right';
const GRID = '#3a3b46';
const GHOST = '#2e2f38';
const BG = '#0c0c0f';
// Illustration tones (light source: upper-left).
const METAL_HI = '#c6cad4';
const METAL_MID = '#7c7f89';
const METAL_LO = '#3a3c44';
const BODY_HI = '#4a4d58';
const BODY_LO = '#1e1f26';
// Skin tones for the HAND illustration (the hand stays a rendered object).
const SKIN_HI = '#8a6f5a';
const SKIN_MID = '#5d4a3c';
const SKIN_LO = '#2e2620';
const ACCENT_ORANGE = '#ffa94d';
// Line-art head icons (owner ruling 2026-07-29, reference art supplied): a
// single uniform-weight stroke, rounded caps, no fill, no shading, bald. The
// reference is dark-on-white; our labs are on near-black, so the stroke is a
// light neutral and `tint` rides on top as the state accent.
const LINE = '#d7dbe2';
/** The ONLY fill the head icons are allowed: a readability plate under the
 *  line art where it sits over a busy heat-map field. */
const HEAD_PLATE = 'rgba(9,10,14,0.62)';

// ── Scene scale & real-world proportions (owner ruling 2026-07-29) ───────────
// The coverage scenes are zoomed OUT 27% — content is drawn at SCENE_SCALE so a
// uniform margin appears around the rig in the panel — and EVERY object is
// sized from one pixels-per-metre so the rig reads true to a real PA: a
// loudspeaker cabinet is ~0.6 m, a line-array box ~0.3 m, a standing human
// ~1.7 m, a seated head+shoulders bust ~0.9 m tall. Before this pass the
// cabinets and the audience were sized independently and read out of scale;
// now they all descend from the same metre.
export const SCENE_SCALE = 0.73;
const M_HUMAN = 1.7; // standing human, metres (the scale reference)
const M_CAB = 0.6; //   loudspeaker cabinet height, metres
const M_BOX = 0.3; //   line-array box height, metres
// Authored drawn heights (in local px at scale 1) of the reusable builders,
// used to convert a metric size into the `scale` each one expects.
const CAB_DRAWN_H = 18; // CabinetSide spans y −9…+9

/** Centred scale transform: shrink canvas content to SCENE_SCALE about the
 *  canvas centre so a uniform margin appears on every side. Returned as a
 *  plain array (Skia `Transforms3d`). */
function sceneTransform(w: number, h: number) {
  const cx = w / 2;
  const cy = h / 2;
  return [
    { translateX: cx },
    { translateY: cy },
    { scale: SCENE_SCALE },
    { translateX: -cx },
    { translateY: -cy },
  ];
}

type SkPathT = ReturnType<typeof Skia.Path.Make>;

function withAlpha(hex: string, a: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${a})`;
}

/** First-order polar gain at θ (radians from the mic's front axis). */
export function polarGain(a: number, b: number, theta: number): number {
  return Math.abs(a + b * Math.cos(theta));
}

/** The pattern family the Polar Viewer teaches. */
export const POLAR_PATTERNS: { key: string; label: string; a: number; b: number }[] = [
  { key: 'omni', label: 'OMNI', a: 1, b: 0 },
  { key: 'cardioid', label: 'CARDIOID', a: 0.5, b: 0.5 },
  { key: 'super', label: 'SUPER', a: 0.37, b: 0.63 },
  { key: 'hyper', label: 'HYPER', a: 0.25, b: 0.75 },
  { key: 'fig8', label: 'FIGURE-8', a: 0, b: 1 },
];

// ─────────────────────────────────────────────────────────────────────────────
// Shared illustration builders (all static geometry — always inside useMemo
// at the call site; nothing here runs per-frame).

/**
 * ── HEAD PROPORTION vs THE MIC (owner ruling 2026-07-29) ────────────────────
 * A real head is ~23 cm tall; a handheld vocal mic is ~16 cm long. So the head
 * must be NOTICEABLY LARGER than the mic in every scene where both appear —
 * and the owner explicitly prefers correct proportion over fitting the whole
 * head on canvas: the cranium is ALLOWED to crop off the top/side as long as
 * the mouth/nose region (the acoustically relevant part) stays in view.
 *
 * `HEAD_CANON_H` is the crown→chin height of the line-art canon below in head
 * units, so headScaleForMic() returns exactly the scale that puts a 23 cm head
 * next to the 16 cm mic actually drawn at that call site.
 */
const HEAD_CANON_H = 45.6; // crown (−35.1) → chin (+10.5), head units
const HEAD_CM = 23;
const MIC_CM = 16;
/** Total drawn length of a mic built by buildHandheldMic(gr, len) — the same
 *  1.72·gr + len the 3.2 : 1 proportion notes use throughout this file. */
export function micTotalLen(grilleR: number, bodyLen: number): number {
  return 1.72 * grilleR + bodyLen;
}
/** TRUE human proportion: the head scale that matches a 23 cm head to the
 *  16 cm mic drawn with (grilleR, bodyLen) at this call site. */
export function headScaleForMic(grilleR: number, bodyLen: number): number {
  return (micTotalLen(grilleR, bodyLen) * (HEAD_CM / MIC_CM)) / HEAD_CANON_H;
}

/**
 * PROFILE head — the owner's line-art SIDE icon (2026-07-29). Since the head
 * fix (2026-10-08) its geometry lives ONCE, app-wide, in
 * features/lab/headIconGeometry.ts (moved there verbatim: authored FACING
 * LEFT, origin = the mouth, crown −35.1 · chin +10.5 · neck base +20.9) and is
 * drawn by the shared HeadIcon. `angleRad` = the facing direction, 0 = +x
 * (RIGHT) — the left-facing canon is MIRRORED to get there, per the owner.
 * `tint` rides on the stroke as the state accent; `plate` turns on the dark
 * interior for heads that sit over a heat-map field. ⛔ Icons are for a head
 * ALONE (owner 2026-10-08) — never on a body.
 */
function ProfileHead({
  x,
  y,
  angleRad,
  scale,
  tint,
  glow,
  plate,
  speaking,
}: {
  x: number;
  y: number;
  angleRad: number;
  scale: number;
  tint: string;
  glow?: boolean;
  /** Dark translucent interior — ONLY where the head overlaps a heat map. */
  plate?: boolean;
  /** Mouth-open state: the lip strokes open into a small mouth. */
  speaking?: boolean;
}) {
  return (
    <HeadIcon
      view="side"
      x={x}
      y={y}
      scale={scale}
      facing="right"
      rotation={angleRad}
      tint={tint}
      glow={glow}
      plate={plate}
      speaking={speaking}
    />
  );
}

/**
 * CLAVES — CLEAN LINE-ART ICON (owner 2026-07-29, reference art supplied):
 * two crossed cylindrical percussion sticks with three small "click" strokes
 * radiating from the crossing point. THE sound source of the POLAR section —
 * claves are the classic point-ish acoustic source, and unlike a talker they
 * have NO facing direction, so the icon never rotates toward the mic.
 *
 * ORIGIN = THE CROSSING POINT of the two sticks, exactly — the click happens
 * there, so the crossing IS the acoustic origin the polar math measures from.
 * Canon, in claves units (× s): each stick is 44 long × 6.8 wide, crossed at
 * ±35° from vertical NEAR THE UPPER THIRD (14 above the crossing, 30 below),
 * rounded caps both ends, an elliptical end-cap hint at each LOWER end (the
 * cylinder's visible end face), and three short click strokes fanned above
 * the crossing. Same language as the head icons: ONE uniform stroke scaling
 * with s, rounded caps, light neutral LINE, no fill — except the established
 * dark readability plate where the icon sits over a heat-map field.
 */
const CLAVES_ANGLE = (35 * Math.PI) / 180;
const CLAVES_UP = 14; //  stick length above the crossing, claves units
const CLAVES_DOWN = 30; // stick length below the crossing, claves units
/** Full drawn stick length in claves units (the sizing canon). */
const CLAVES_CANON_L = CLAVES_UP + CLAVES_DOWN;
const CLAVES_CM = 20; // a real clave is ~20 cm long
/** TRUE proportion: the claves scale that matches a 20 cm clave to the 16 cm
 *  mic drawn with (grilleR, bodyLen) at this call site. */
export function clavesScaleForMic(grilleR: number, bodyLen: number): number {
  return (micTotalLen(grilleR, bodyLen) * (CLAVES_CM / MIC_CM)) / CLAVES_CANON_L;
}

function buildClaves(s: number): { lines: SkPathT; plate: SkPathT } {
  const hw = 3.4 * s; // stick half-width
  const k = hw * 1.33; // cubic ≈ semicircular rounded cap
  // One stick: a rounded-end bar along ±CLAVES_ANGLE from vertical, appended
  // as a single closed outline (up-cap → far edge → down-cap → near edge).
  const stick = (p: SkPathT, sgn: 1 | -1) => {
    const dx = Math.sin(CLAVES_ANGLE) * sgn; // unit axis, pointing DOWN-stick
    const dy = Math.cos(CLAVES_ANGLE);
    const nx = -dy; // unit normal
    const ny = dx;
    const tX = -CLAVES_UP * s * dx;
    const tY = -CLAVES_UP * s * dy;
    const bX = CLAVES_DOWN * s * dx;
    const bY = CLAVES_DOWN * s * dy;
    p.moveTo(tX + nx * hw, tY + ny * hw);
    p.cubicTo(
      tX + nx * hw - dx * k, tY + ny * hw - dy * k,
      tX - nx * hw - dx * k, tY - ny * hw - dy * k,
      tX - nx * hw, tY - ny * hw,
    ); // rounded top cap
    p.lineTo(bX - nx * hw, bY - ny * hw);
    p.cubicTo(
      bX - nx * hw + dx * k, bY - ny * hw + dy * k,
      bX + nx * hw + dx * k, bY + ny * hw + dy * k,
      bX + nx * hw, bY + ny * hw,
    ); // rounded bottom cap
    p.close();
  };
  const lines = Skia.Path.Make();
  const plate = Skia.Path.Make();
  for (const sgn of [1, -1] as const) {
    stick(lines, sgn);
    stick(plate, sgn); // the plate is the same two silhouettes, filled dark
    // Elliptical end-cap hint at the LOWER end: an open arc across the stick
    // just above the tip, bulging back UP the stick — the visible near edge
    // of the cylinder's end face (per the reference's line-art language).
    const dx = Math.sin(CLAVES_ANGLE) * sgn;
    const dy = Math.cos(CLAVES_ANGLE);
    const nx = -dy;
    const ny = dx;
    const ex = (CLAVES_DOWN - 0.8) * s * dx;
    const ey = (CLAVES_DOWN - 0.8) * s * dy;
    lines.moveTo(ex + nx * hw * 0.94, ey + ny * hw * 0.94);
    lines.quadTo(ex - dx * hw * 1.15, ey - dy * hw * 1.15, ex - nx * hw * 0.94, ey - ny * hw * 0.94);
  }
  // The CLICK: three short strokes radiating from the crossing point, fanned
  // in the gap above the two upper stick ends (they clear the 14-unit tips).
  for (const aDeg of [-22, 0, 22]) {
    const a = (aDeg * Math.PI) / 180;
    const ux = Math.sin(a);
    const uy = -Math.cos(a);
    lines.moveTo(ux * 17 * s, uy * 17 * s);
    lines.lineTo(ux * 23 * s, uy * 23 * s);
  }
  return { lines, plate };
}

/** CLAVES icon — the polar section's draggable source. No `angleRad`: claves
 *  don't face anything; the crossing point (the origin) is the acoustic
 *  origin, so callers position it and nothing else. Stroke width scales with
 *  `scale` (never absolute px), rounded caps/joins; `tint` rides the stroke
 *  as the state accent; `plate` = the dark interior over heat-map fields. */
function Claves({
  x,
  y,
  scale,
  tint,
  glow,
  plate,
}: {
  x: number;
  y: number;
  scale: number;
  tint: string;
  glow?: boolean;
  plate?: boolean;
}) {
  const parts = useMemo(() => buildClaves(scale), [scale]);
  const lw = 1.55 * scale;
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
      {plate ? <Path path={parts.plate} color={HEAD_PLATE} /> : null}
      {glow ? (
        <Path
          path={parts.lines}
          color={tint}
          style="stroke"
          strokeWidth={lw * 3.4}
          strokeCap="round"
          strokeJoin="round"
          opacity={0.3}
        >
          <BlurMask blur={3 * scale} style="normal" />
        </Path>
      ) : null}
      <Path
        path={parts.lines}
        color={LINE}
        style="stroke"
        strokeWidth={lw}
        strokeCap="round"
        strokeJoin="round"
      />
      <Path
        path={parts.lines}
        color={tint}
        style="stroke"
        strokeWidth={lw}
        strokeCap="round"
        strokeJoin="round"
        opacity={0.34}
      />
    </Group>
  );
}

/* HandheldMic + CondenserMic now live in features/lab/micDrawings.tsx — ONE
 * canonical drawing per mic type, shared app-wide (owner 2026-08-28). The
 * parametric handheld that used to be defined here moved there verbatim. */

/** Slim pencil-condenser mic, LOCAL: capsule tip at origin, body toward +y. */
function buildPencilMic(w2: number, len: number): SkPathT {
  const p = Skia.PathBuilder.Make();
  const capL = len * 0.26;
  // Capsule (slightly narrower), rounded nose.
  p.moveTo(-w2 * 0.8, capL);
  p.lineTo(-w2 * 0.8, w2);
  p.quadTo(-w2 * 0.8, 0, 0, 0);
  p.quadTo(w2 * 0.8, 0, w2 * 0.8, w2);
  p.lineTo(w2 * 0.8, capL);
  p.close();
  // Body: a stadium behind the capsule.
  p.addRRect(Skia.RRectXY(Skia.XYWHRect(-w2, capL, w2 * 2, len - capL), w2, w2));
  return p.build();
}

function PencilMic({ x, y, angleDeg, scale = 1 }: { x: number; y: number; angleDeg: number; scale?: number }) {
  const w2 = 4.6 * scale;
  const len = 30 * scale;
  const path = useMemo(() => buildPencilMic(w2, len), [w2, len]);
  return (
    <Group transform={[{ translateX: x }, { translateY: y }, { rotate: (angleDeg * Math.PI) / 180 }]}>
      <Path path={path}>
        <LinearGradient
          start={vec(-w2, 0)}
          end={vec(w2, 0)}
          colors={[METAL_LO, METAL_HI, METAL_MID, METAL_LO]}
          positions={[0, 0.3, 0.55, 1]}
        />
      </Path>
      <SkLine
        p1={{ x: -w2 * 0.8, y: len * 0.26 }}
        p2={{ x: w2 * 0.8, y: len * 0.26 }}
        color={WAVE}
        strokeWidth={1.1 * scale}
        opacity={0.7}
      />
    </Group>
  );
}

/**
 * THE canonical hand (owner defect ruling 2026-07-29 — "different icons and
 * drawing artifacts in different positions"). There is now exactly ONE hand
 * drawing in this file. Every hand on screen — the grip panel, the cutaway's
 * cupping hand, and all seven mistake-gallery cards — renders THIS geometry,
 * parameterized ONLY by position, scale, rotation, tint and layer. No branch
 * anywhere swaps in a different shape, so the hand is provably identical at
 * every position.
 *
 * Local frame (all numbers below are "hand units", multiplied by `s`):
 *   • origin (0,0) = the grip CENTRE, sitting ON the mic axis. The mic body
 *     runs along the local +y/−y axis; local −y points toward the grille.
 *   • the palm mass sits at +x (BEHIND the body, drawn in the "back" layer);
 *     the fingers wrap across the axis out to −x (IN FRONT of the body,
 *     drawn in the "front" layer), so the body is sandwiched correctly.
 *   • HAND_TOP … HAND_BOT is the hand SILHOUETTE extent along the body axis
 *     (36.5 units). The forearm/wrist deliberately runs past HAND_BOT and is
 *     NOT part of that extent — the grip-zone geometry (below) uses the hand,
 *     not the arm.
 *
 * Artifacts eliminated in this rebuild:
 *   • the old free-floating stroked "fingerShade" polyline drew each crease
 *     ON TOP of the NEXT finger (and the last one below the silhouette
 *     entirely) — creases are now filled slivers built INSIDE each finger's
 *     own outline, so nothing can land outside it;
 *   • the old blurred fingertip Circles (SKIN_LO + BlurMask, centred past the
 *     tip) bled dark pads outside the hand — deleted; the curl is now part of
 *     the finger outline itself;
 *   • the old palm reached to x = −10.5s, so at small scales it poked out on
 *     the WRONG side of the body (the hand looked different in the gallery
 *     than in the grip panel) — the palm now stops at x ≈ −3s, strictly
 *     behind the body, and only the fingers cross the axis;
 *   • tint strokes used absolute 0.9–1.0 px widths, so the tint read ~1.8×
 *     heavier on the small gallery hands — all strokes now scale with `s`.
 */
const HAND_TOP = -17.5;
const HAND_BOT = 19;
/** Hand silhouette height in hand units (HAND_BOT − HAND_TOP). */
const HAND_H = HAND_BOT - HAND_TOP;
/** Fingers, index → pinky: centre line, reach (tip x), half-thickness. */
const HAND_FINGERS: { y: number; tip: number; th: number }[] = [
  { y: -11.1, tip: -12.4, th: 3.3 },
  { y: -3.7, tip: -13.2, th: 3.4 },
  { y: 3.7, tip: -12.6, th: 3.2 },
  { y: 11.1, tip: -10.8, th: 2.9 },
];

/** Forearm direction default: degrees from the mic axis's TAIL direction
 *  (local +y) toward the back of the hand (+x). A hand holding a vertical
 *  handle (a torch, a cone, a mic) has its forearm rising from below at
 *  30–45° — the wrist stays well inside the ≤ 70° bend rule (D68). */
const HAND_ARM_DEG = 40;
/** Forearm drawn length in hand units (≈ 60 cm at the 8.5-cm hand canon):
 *  always long enough to leave every frame, so no hand ever floats. */
const HAND_ARM_LEN = 260;

function buildHand(s: number, armDeg: number): {
  palm: SkPathT;
  thumb: SkPathT;
  forearm: SkPathT;
  sleeve: SkPathT;
  cuff: SkPathT;
  fingers: SkPathT[];
  joints: SkPathT;
  knuckles: SkPathT;
  glow: SkPathT;
} {
  // ── Forearm frame (round 3, 2026-10-16: the grader read the old hand as "a
  // closed band around the handle, no wrist or arm"). The arm now runs from
  // a real wrist out past every frame edge, in a long shirt sleeve.
  const a = (armDeg * Math.PI) / 180;
  const dx = Math.sin(a); // along the forearm, toward the elbow
  const dy = Math.cos(a);
  const nx = dy; //          the forearm's radial (thumb-side, upper) normal
  const ny = -dx;
  const W = { x: 15.5 * s, y: 21 * s }; // wrist centre, below/behind the back of the hand
  const at = (t: number, off: number) => ({ x: W.x + dx * t * s + nx * off * s, y: W.y + dy * t * s + ny * off * s });
  const R0 = at(0, 10.5);
  const U0 = at(0, -10.5);
  // ── Back of the hand (the palm side faces the handle; we see the dorsum).
  // Radial edge from the index knuckle over the thumb web down to the wrist;
  // ulnar edge from the wrist up to the little-finger knuckle; the knuckle
  // column (x ≈ 11–14) is where the four fingers leave it.
  const palmB = Skia.PathBuilder.Make();
  palmB.moveTo(11 * s, -15.6 * s);
  palmB.cubicTo(15 * s, -17.2 * s, 20.5 * s, -16.4 * s, 23.5 * s, -12.5 * s); // over the thumb web
  palmB.cubicTo(26.5 * s, -7 * s, R0.x + 1.5 * s, R0.y - 9 * s, R0.x, R0.y); // radial edge → wrist
  palmB.lineTo(U0.x, U0.y);
  palmB.cubicTo(U0.x - 2.5 * s, U0.y - 5 * s, 8.2 * s, 18 * s, 9.2 * s, 14.5 * s); // ulnar edge → little knuckle
  palmB.cubicTo(10.6 * s, 6 * s, 9.6 * s, -7 * s, 11 * s, -15.6 * s); // knuckle column
  palmB.close();
  const palm = palmB.build();
  // ── Thumb: it closes the grip from the OTHER side, so it runs BEHIND the
  // handle (back layer) from the thumb web; only its root above the index
  // knuckle and its pad peeking past the far edge of the handle show. (The
  // 2026-07-30 ruling removed a thumb drawn ON TOP of the fingers — this one
  // is where a real thumb sits.)
  const thumb = Skia.PathBuilder.Make();
  thumb.moveTo(24 * s, -9.5 * s);
  thumb.cubicTo(21 * s, -16.4 * s, 12 * s, -17.6 * s, 2 * s, -17.3 * s); // upper edge, behind the body
  thumb.cubicTo(-7 * s, -17.2 * s, -13.4 * s, -17 * s, -14.6 * s, -14.6 * s); // pad tip past the far edge
  thumb.cubicTo(-15.2 * s, -12.4 * s, -11 * s, -11 * s, -3 * s, -11.6 * s);
  thumb.cubicTo(6 * s, -12.3 * s, 16 * s, -11.5 * s, 21 * s, -5.5 * s); // lower edge back to the web
  thumb.close();
  // ── Forearm: wrist (21 units ≈ 5 cm) widening to the muscle belly, then
  // run out past any frame. Skin shows only between the wrist and the cuff.
  const L = HAND_ARM_LEN;
  const forearm = Skia.PathBuilder.Make();
  const R1 = at(L, 16);
  const U1 = at(L, -15);
  const Rm = at(L * 0.18, 14.5);
  const Um = at(L * 0.18, -13);
  const r12 = at(12, 12);
  const u12 = at(12, -12);
  forearm.moveTo(R0.x, R0.y);
  forearm.cubicTo(r12.x, r12.y, Rm.x, Rm.y, R1.x, R1.y);
  forearm.lineTo(U1.x, U1.y);
  forearm.cubicTo(Um.x, Um.y, u12.x, u12.y, U0.x, U0.y);
  forearm.close();
  // Sleeve: a long shirt sleeve from 22 units (≈ 5 cm) above the wrist on.
  const C = 22;
  const sleeve = Skia.PathBuilder.Make();
  const sR0 = at(C, 14.6);
  const sU0 = at(C - 2.5, -14.2); // the cuff sits a touch slanted, like cloth
  const sR1 = at(L + 4, 18.5);
  const sU1 = at(L + 4, -17.5);
  const cuffMid = at(C + 0.6, 0);
  const sRa = at(C + 30, 17.4);
  const sRb = at(L * 0.6, 18.4);
  const sUb = at(L * 0.6, -17.6);
  const sUa = at(C + 30, -16.6);
  sleeve.moveTo(sR0.x, sR0.y);
  sleeve.cubicTo(sRa.x, sRa.y, sRb.x, sRb.y, sR1.x, sR1.y);
  sleeve.lineTo(sU1.x, sU1.y);
  sleeve.cubicTo(sUb.x, sUb.y, sUa.x, sUa.y, sU0.x, sU0.y);
  sleeve.quadTo(cuffMid.x, cuffMid.y, sR0.x, sR0.y);
  sleeve.close();
  // Cuff hem: a second line just inside the opening, plus two fold creases.
  const cuff = Skia.PathBuilder.Make();
  const h0 = at(C + 3.4, 14.8);
  const h1 = at(C + 0.9, -14.6);
  const hm = at(C + 4, 0);
  cuff.moveTo(h0.x, h0.y);
  cuff.quadTo(hm.x, hm.y, h1.x, h1.y);
  const f0 = at(C + 16, 15.6);
  const f1 = at(C + 22, 4);
  cuff.moveTo(f0.x, f0.y);
  cuff.lineTo(f1.x, f1.y);
  const g0 = at(C + 30, -16);
  const g1 = at(C + 36, -6);
  cuff.moveTo(g0.x, g0.y);
  cuff.lineTo(g1.x, g1.y);
  // ── Four fingers, index → little: each leaves its knuckle on the back of
  // the hand, crosses the FRONT of the handle and bends at the middle joint
  // round the far edge (the tip is out of sight behind it).
  const fingers: SkPathT[] = [];
  const joints = Skia.PathBuilder.Make();
  const knuckles = Skia.PathBuilder.Make();
  for (let i = 0; i < 4; i++) {
    const fg = HAND_FINGERS[i];
    const fy = fg.y * s;
    const tip = fg.tip * s;
    const th = fg.th * s;
    const k = 13.5 * s; // the knuckle (MCP) on the back of the hand
    const f = Skia.PathBuilder.Make();
    f.moveTo(k, fy + th * 0.96);
    f.cubicTo(6 * s, fy + th * 1.02, 0, fy + th, tip + 3.8 * s, fy + th * 0.9); // underside
    f.quadTo(tip - 0.2 * s, fy + th * 0.86, tip - 0.2 * s, fy - 0.2 * s); // round the middle joint
    f.quadTo(tip - 0.1 * s, fy - th * 0.96, tip + 3.8 * s, fy - th * 0.98);
    f.cubicTo(0, fy - th * 1.08, 7 * s, fy - th * 1.1, k, fy - th * 1.02); // top edge
    f.cubicTo(k + 3.2 * s, fy - th * 0.95, k + 3.2 * s, fy + th * 0.9, k, fy + th * 0.96); // knuckle cap
    f.close();
    fingers.push(f.build());
    // Middle-joint skin folds: two short arcs on the back of the finger.
    for (const off of [2.6, 4.2]) {
      const jx = tip + off * s + 2.4 * s;
      joints.moveTo(jx, fy - th * 0.62);
      joints.quadTo(jx + 0.9 * s, fy - th * 0.05, jx + 0.2 * s, fy + th * 0.45);
    }
    // Knuckle highlight on the back of the hand.
    knuckles.addOval(Skia.XYWHRect(k - 0.6 * s, fy - th * 0.62, 2.6 * s, th * 1.1), false, 1);
  }
  // State glow footprint: the hand itself (the arm stays un-tinted).
  const glow = Skia.PathBuilder.Make();
  glow.addPath(palm);
  glow.addOval(Skia.XYWHRect(-13 * s, -17.5 * s, 30 * s, 36.5 * s), false, 1);
  return { palm, thumb: thumb.build(), forearm: forearm.build(), sleeve: sleeve.build(), cuff: cuff.build(), fingers, joints: joints.build(), knuckles: knuckles.build(), glow: glow.build() };
}

// Per-finger highlight tones (upper fingers catch more of the light).
const FINGER_HI = ['#a3866b', '#9a7e64', '#90765d', '#856c55'];
const SLEEVE_HI = '#4a5263';
const SLEEVE_LO = '#22262e';

/**
 * The canonical hand, rendered in two passes so the mic body sits between the
 * thumb/back of the hand and the fingers:
 *   <GripHand layer="back" …/> → <HandheldMic …/> → <GripHand layer="front" …/>
 * (x, y) = the grip centre ON the mic axis; `angleDeg` rotates the hand with
 * the mic (0 = mic pointing up). `armDeg` swings the forearm about the wrist
 * (see HAND_ARM_DEG) so a scene can keep the arm clear of other panels; the
 * hand itself NEVER varies. The state `tint` is a soft glow behind the hand
 * (round 3: per-finger tint outlines read as coloured bands, not fingers).
 */
function GripHand({
  x,
  y,
  scale,
  tint,
  angleDeg = 0,
  armDeg,
  mirror,
  layer,
}: {
  x: number;
  y: number;
  scale: number;
  tint: string;
  angleDeg?: number;
  armDeg?: number;
  /** The same hand seen from the other side (back of the hand and arm on
   *  the local −x side) — for a talker whose shoulder is on that side. */
  mirror?: boolean;
  layer: 'back' | 'front';
}) {
  const s = scale;
  const arm = armDeg ?? HAND_ARM_DEG;
  const parts = useMemo(() => buildHand(s, arm), [s, arm]);
  const hair = Math.max(0.45, 0.6 * s); // every stroke scales with the hand
  const a = (arm * Math.PI) / 180;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  return (
    <Group transform={[{ translateX: x }, { translateY: y }, { rotate: (angleDeg * Math.PI) / 180 }, { scaleX: mirror ? -1 : 1 }]}>
      {layer === 'back' ? (
        <>
          <Path path={parts.glow} color={tint} opacity={0.32}>
            <BlurMask blur={5 * s} style="normal" />
          </Path>
          <Path path={parts.forearm}>
            <LinearGradient
              start={vec(15.5 * s + ca * 12 * s, 21 * s - sa * 12 * s)}
              end={vec(15.5 * s - ca * 12 * s, 21 * s + sa * 12 * s)}
              colors={[SKIN_HI, SKIN_MID, SKIN_LO]}
            />
          </Path>
          <Path path={parts.sleeve}>
            <LinearGradient
              start={vec(15.5 * s + ca * 18 * s, 21 * s - sa * 18 * s)}
              end={vec(15.5 * s - ca * 18 * s, 21 * s + sa * 18 * s)}
              colors={[SLEEVE_HI, '#353b48', SLEEVE_LO]}
            />
          </Path>
          <Path path={parts.cuff} color="#14161b" style="stroke" strokeWidth={hair} opacity={0.75} strokeCap="round" />
          <Path path={parts.palm}>
            <LinearGradient
              start={vec(10 * s, -16 * s)}
              end={vec(26 * s, 24 * s)}
              colors={[SKIN_HI, SKIN_MID, SKIN_LO]}
              positions={[0, 0.5, 1]}
            />
          </Path>
          <Path path={parts.palm} color={SKIN_LO} style="stroke" strokeWidth={hair} opacity={0.7} />
          {/* The thumb leaves the top of the hand and closes round the BACK
              of the handle (still behind the mic body, drawn next). */}
          <Path path={parts.thumb}>
            <LinearGradient start={vec(0, -17.5 * s)} end={vec(0, -11 * s)} colors={['#a58a70', SKIN_MID]} />
          </Path>
          <Path path={parts.thumb} color="#1a120c" style="stroke" strokeWidth={hair} opacity={0.8} />
        </>
      ) : (
        <>
          {/* Four fingers, each lit across its own thickness — knuckles up. */}
          {parts.fingers.map((f, i) => (
            <Path key={i} path={f}>
              <LinearGradient
                start={vec(0, (HAND_FINGERS[i].y - HAND_FINGERS[i].th - 1) * s)}
                end={vec(0, (HAND_FINGERS[i].y + HAND_FINGERS[i].th) * s)}
                colors={[FINGER_HI[i] ?? SKIN_HI, SKIN_MID, SKIN_LO]}
                positions={[0, 0.55, 1]}
              />
            </Path>
          ))}
          {/* The dark seam between neighbouring fingers. */}
          {parts.fingers.map((f, i) => (
            <Path key={`e${i}`} path={f} color="#1a120c" style="stroke" strokeWidth={hair} opacity={0.75} />
          ))}
          <Path path={parts.joints} color="#2a1d14" style="stroke" strokeWidth={hair * 0.8} opacity={0.6} strokeCap="round" />
          <Path path={parts.knuckles} color="#c5a586" opacity={0.28} />
        </>
      )}
    </Group>
  );
}

/**
 * BOOM STAND for a mic lying on its side, grille LEFT (round 3, 2026-10-16:
 * "the mic floats in mid-air with no stand or hand"). A real mic clip
 * cradles the handle near its middle; the clip's swivel sits under it and the
 * boom tube runs back and slightly down, out past the right edge of the
 * frame, where the upright stands. Sized from the drawn mic, so it scales
 * with it. Built as plain paths (a worklet, so the proximity scene can rebuild
 * it every frame as the mic slides).
 *   clipX = the handle point the clip holds · axisY = the mic axis ·
 *   bodyHalf = the handle's half-width there · gr = the grille radius ·
 *   right = the frame's right edge (the boom runs past it).
 */
function buildBoom(clipX: number, axisY: number, bodyHalf: number, gr: number, right: number): {
  clip: SkPathT;
  tube: SkPathT;
  shine: SkPathT;
  knob: SkPathT;
} {
  'worklet';
  const clip = Skia.PathBuilder.Make();
  const cw = gr * 1.9; // clip length along the handle
  const below = bodyHalf + gr * 0.42; // the cradle wraps under the handle
  clip.addRRect(Skia.RRectXY(Skia.XYWHRect(clipX - cw / 2, axisY - bodyHalf * 0.35, cw, bodyHalf * 0.35 + below), gr * 0.22, gr * 0.22));
  // Swivel: a knuckle under the clip with its thumb-screw.
  const knob = Skia.PathBuilder.Make();
  const sy = axisY + below + gr * 0.32;
  knob.addCircle(clipX, sy, gr * 0.36);
  knob.addRRect(Skia.RRectXY(Skia.XYWHRect(clipX - gr * 0.14, sy - gr * 0.62, gr * 0.28, gr * 0.3), gr * 0.08, gr * 0.08));
  // Boom tube: from the swivel back (right) and down 14° past the frame edge.
  const a = (14 * Math.PI) / 180;
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  const r = gr * 0.3; // tube radius (a 2-cm boom against a 5-cm grille)
  const len = Math.max(10, (right + 12 - clipX) / ux);
  const tube = Skia.PathBuilder.Make();
  const nx = -uy; // tube normal
  const ny = ux;
  const ex = clipX + ux * len;
  const ey = sy + uy * len;
  tube.moveTo(clipX - nx * r, sy - ny * r);
  tube.lineTo(ex - nx * r, ey - ny * r);
  tube.lineTo(ex + nx * r, ey + ny * r);
  tube.lineTo(clipX + nx * r, sy + ny * r);
  tube.close();
  const shine = Skia.PathBuilder.Make();
  shine.moveTo(clipX + ux * gr * 0.5 - nx * r * 0.45, sy + uy * gr * 0.5 - ny * r * 0.45);
  shine.lineTo(ex - nx * r * 0.45, ey - ny * r * 0.45);
  return { clip: clip.build(), tube: tube.build(), shine: shine.build(), knob: knob.build() };
}

function BoomStandParts({
  boom,
}: {
  boom: { clip: SkPathT | SharedValue<SkPathT>; tube: SkPathT | SharedValue<SkPathT>; shine: SkPathT | SharedValue<SkPathT>; knob: SkPathT | SharedValue<SkPathT> };
}) {
  return (
    <>
      <Path path={boom.tube} color={METAL_MID} />
      <Path path={boom.tube} color={METAL_LO} style="stroke" strokeWidth={0.6} />
      <Path path={boom.shine} color={METAL_HI} style="stroke" strokeWidth={0.6} opacity={0.7} />
      <Path path={boom.knob} color="#2b2d34" />
      <Path path={boom.knob} color={METAL_MID} style="stroke" strokeWidth={0.5} />
      <Path path={boom.clip} color="#1d1e23" />
      <Path path={boom.clip} color="#4a4d57" style="stroke" strokeWidth={0.6} />
    </>
  );
}

/** Subtle edge vignette so scenes don't float on flat black. Render last on
 *  scene canvases (not over data maps). */
function Vignette({ w, h }: { w: number; h: number }) {
  const rect = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.addRect(Skia.XYWHRect(0, 0, w, h));
    return p.build();
  }, [w, h]);
  return (
    <Path path={rect}>
      <RadialGradient
        c={vec(w / 2, h / 2)}
        r={Math.max(w, h) * 0.72}
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.30)']}
        positions={[0, 0.6, 1]}
      />
    </Path>
  );
}

/** Floor strip: gradient ground + edge line for scene depth. */
function Floor({ w, y, h }: { w: number; y: number; h: number }) {
  const rect = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.addRect(Skia.XYWHRect(0, y, w, h));
    return p.build();
  }, [w, y, h]);
  return (
    <>
      <Path path={rect}>
        <LinearGradient start={vec(0, y)} end={vec(0, y + h)} colors={['#17181d', '#0d0d10']} />
      </Path>
      <SkLine p1={{ x: 0, y }} p2={{ x: w, y }} color="#2a2b32" strokeWidth={1.2} />
    </>
  );
}

/** Glow + crisp double-stroke for a styled curve. */
function GlowStroke({
  path,
  color,
  width = 2.4,
  opacity = 1,
}: {
  path: SkPathT | SharedValue<SkPathT>;
  color: string;
  width?: number;
  opacity?: number;
}) {
  return (
    <>
      <Path path={path} color={color} style="stroke" strokeWidth={width * 2.6} opacity={0.22 * opacity}>
        <BlurMask blur={width * 2.2} style="normal" />
      </Path>
      <Path path={path} color={color} style="stroke" strokeWidth={width} opacity={opacity} />
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 1 · Polar Pattern Viewer — drag the source around the mic

/** Conceptual field level → colormap position for the mic-lab heat fields
 *  (same idea as the speaker lab's coverageT, tuned so on-axis near the mic
 *  glows red and the pattern nulls sit in deep navy). ILLUSTRATIVE, never a
 *  measured response. */
function fieldT(lvl: number, minDb = -12, spanDb = 15): number {
  const db = 10 * Math.log10(Math.max(1e-4, lvl));
  return Math.max(0, Math.min(1, (db - minDb) / spanDb));
}

/**
 * Fine conceptual pickup field around the mic: polar gain r(θ) × 1/d falloff,
 * quantized into ≤32 jet buckets — ONE Path per bucket, memoized per pattern
 * change (never per frame).
 *
 * RESOLUTION (owner ruling 2026-07-29): 200 × 200 cells — 4× the old 50 × 50
 * linear resolution, 16× the cells. The rect count does NOT go up 16× with
 * it: each row is RUN-LENGTH MERGED, emitting one rect per contiguous run of
 * same-bucket cells. The field is smooth, so a 200-cell row typically crosses
 * only a couple of dozen bucket boundaries — see the run-merge note on
 * addFieldRow() below.
 */
const POLAR_FIELD_N = 200;

/** Walk one row of a quantized field and emit ONE rect per contiguous run of
 *  same-bucket cells (instead of one rect per cell). `bucketOf(c)` returns the
 *  bucket index for column c. This is what keeps a 40 000-cell field down to a
 *  few thousand Skia rects on a mid-range phone. */
function addFieldRow(
  buckets: SkPathT[],
  cols: number,
  x0: number,
  y: number,
  cw: number,
  ch: number,
  bucketOf: (c: number) => number,
): void {
  let runIdx = bucketOf(0);
  let runStart = 0;
  for (let c = 1; c < cols; c++) {
    const idx = bucketOf(c);
    if (idx !== runIdx) {
      // +0.5 overlap kills hairline seams between neighbouring runs/rows.
      buckets[runIdx].addRect(Skia.XYWHRect(x0 + runStart * cw, y, (c - runStart) * cw + 0.5, ch + 0.5));
      runIdx = idx;
      runStart = c;
    }
  }
  buckets[runIdx].addRect(Skia.XYWHRect(x0 + runStart * cw, y, (cols - runStart) * cw + 0.5, ch + 0.5));
}

function usePolarFieldBuckets(
  w: number,
  h: number,
  cx: number,
  cy: number,
  R: number,
  a: number,
  b: number,
): SkPathT[] {
  return useMemo(() => {
    const bucketPaths: SkPathT[] = Array.from({ length: JET_BUCKET_COUNT }, () => Skia.Path.Make());
    const COLS = POLAR_FIELD_N;
    const ROWS = POLAR_FIELD_N;
    const cw = w / COLS;
    const ch = h / ROWS;
    const refD = R * 0.45;
    for (let r = 0; r < ROWS; r++) {
      const py = (r + 0.5) * ch;
      const dy = py - cy;
      addFieldRow(bucketPaths, COLS, 0, r * ch, cw, ch, (c) => {
        const dx = (c + 0.5) * cw - cx;
        const d = Math.max(10, Math.hypot(dx, dy));
        const th = Math.atan2(dx, -dy); // angle from the mic's front axis (up)
        const lvl = polarGain(a, b, th) * (refD / d);
        return Math.round(fieldT(lvl) * (JET_BUCKET_COUNT - 1));
      });
    }
    return bucketPaths;
  }, [w, h, cx, cy, R, a, b]);
}

// ── POLAR: the CLAVES are the source, positioned FREELY (owner 2026-07-29,
// reference art supplied) ────────────────────────────────────────────────────
// The draggable source of the polar section is the crossed-claves icon — the
// crossing point (where the click happens) IS the acoustic origin the polar
// math measures from. Claves don't "face" anything, so the icon never rotates
// toward the mic. It is dragged anywhere on the canvas and the ONLY
// restriction is that its silhouette may not INTERSECT the mic's — it may sit
// right up against it. The collision floor is solved in the host screen
// (which must also work on pre-Skia clients), against the geometry constants
// published here. The profile head stays in use in every OTHER section
// (distance / proximity / off-axis …) — only the polar source changed.
/** Grille radius / body length of the polar scene's mic. */
export const POLAR_MIC_GR = 8;
export const POLAR_MIC_LEN = 37;
/** Mic grille-centre offset from the canvas centre, in px. */
export const POLAR_MIC_DY = -6;
/** The claves silhouette as three collision circles, in CLAVES UNITS, in the
 *  icon's own UNROTATED frame (origin = the crossing point, +y down as
 *  drawn — the icon never rotates): one over the crossing (covers both upper
 *  stick halves) and one along each stick's lower half. Multiply by
 *  clavesScaleForMic(POLAR_MIC_GR, POLAR_MIC_LEN). */
export const CLAVES_COLLIDERS: { u: number; v: number; r: number }[] = [
  { u: 0, v: 0, r: 10 },
  { u: 10.9, v: 15.6, r: 8 },
  { u: -10.9, v: 15.6, r: 8 },
];

export function PolarPatternView({
  phase,
  width,
  height = 230,
  a,
  b,
  srcX,
  srcY,
}: {
  phase: SharedValue<number>;
  width: number;
  height?: number;
  a: number;
  b: number;
  /** Source position in CANVAS px — already collision-clamped by the host. */
  srcX: number;
  srcY: number;
}) {
  // FULL SCREEN (2026-09-30, hard rule D35 — everything zooms): laid out in
  // GLASS points (w ÷ ts × h ÷ ts) and painted through one <Group> scaled by
  // StageTextScale, so the mic, the source, the field, the ripples and every
  // stroke are 2× at 2×. srcX/srcY arrive in glass points (the host divides
  // the full-screen drag by the same scale). The field is memoized at glass
  // resolution, so a zoom step never rebuilds its 40 000 cells.
  const ts = useStageTextScale();
  const w = width / ts;
  const h = height / ts;
  const cx = w / 2;
  const cy = h / 2;
  const R = Math.min(w, h) / 2 - 16;

  const grid = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (const f of [1, 0.66, 0.33]) p.addCircle(cx, cy, R * f);
    p.moveTo(cx - R, cy);
    p.lineTo(cx + R, cy);
    p.moveTo(cx, cy - R);
    p.lineTo(cx, cy + R);
    return p.build();
  }, [cx, cy, R]);

  const pattern = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (let i = 0; i <= 180; i++) {
      const th = (i / 180) * 2 * Math.PI;
      const r = R * 0.92 * polarGain(a, b, th);
      const x = cx + r * Math.sin(th);
      const y = cy - r * Math.cos(th);
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    p.close();
    return p.build();
  }, [cx, cy, R, a, b]);

  // Source position + its pickup gain (plain JS — captured by the worklet).
  // The polar math is UNCHANGED: θ is still measured from the mic's front
  // axis (up); only WHAT sits at the source has changed. The claves' crossing
  // point IS the source position — no facing/rotation (claves don't face).
  const sx = srcX;
  const sy = srcY;
  const gy = cy + POLAR_MIC_DY; // the grille centre the pickup line runs to
  const thSrc = Math.atan2(sx - cx, -(sy - gy));
  const gain = polarGain(a, b, thSrc);
  // The source's OWN radiated field (owner 2026-08-05): a soft red→blue
  // amplitude glow, capped to ~half the canvas so it never blankets the mic's
  // pickup pattern below; the cabinet's woofer faces the mic.
  const srcR = Math.min(R * 0.52, 60);
  const srcTiltDeg = (Math.atan2(gy - sy, cx - sx) * 180) / Math.PI;

  const pickupLine = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(sx, sy);
    p.lineTo(cx, gy);
    return p.build();
  }, [sx, sy, cx, gy]);

  // Ripples traveling source → mic (phase-continuous).
  const ripples = useDerivedValue(() => {
    const ph = phase.value;
    const p = Skia.PathBuilder.Make();
    const dist = Math.hypot(sx - cx, sy - gy);
    for (let i = 0; i < 3; i++) {
      const f = (ph / (2 * Math.PI) + i / 3) % 1;
      p.addCircle(sx, sy, 6 + f * dist);
    }
    return p.build();
  }, [phase, sx, sy, cx, gy]);

  const field = usePolarFieldBuckets(w, h, cx, cy, R, a, b);

  return (
    <Canvas style={{ width, height, backgroundColor: BG }}>
     <Group transform={[{ scale: ts }]}>
      {/* Conceptual pickup FIELD: polar gain × 1/d falloff through the jet
          colormap — 50×50 cells in ≤32 bucket paths, memoized per pattern.
          Smooth lobes glow red on-axis and fall to deep navy in the nulls. */}
      {field.map((p, i) => (
        <Path key={i} path={p} color={JET_BUCKETS[i]} opacity={0.92} />
      ))}
      {/* Polar grid, faint over the field. */}
      <Path path={grid} color="#ffffff" style="stroke" strokeWidth={1} opacity={0.1} />
      <Path path={ripples} color="#ffffff" style="stroke" strokeWidth={1.2} opacity={0.32} />
      {/* Pattern boundary: a thin bright edge over the field. */}
      <GlowStroke path={pattern} color="#ffffff" width={1.6} opacity={0.6} />
      {/* Pickup line, weight fading with gain (same opacity law as before). */}
      <Path
        path={pickupLine}
        color={ACCENT_GREEN}
        style="stroke"
        strokeWidth={2}
        opacity={0.25 + 0.75 * gain}
      />
      {/* The mic itself, front axis up (1.72·8 + 37 ≈ 3.2 × the 16-px grille). */}
      <HandheldMic x={cx} y={gy} angleDeg={0} grilleR={POLAR_MIC_GR} bodyLen={POLAR_MIC_LEN} />
      {/* THE SOURCE (owner 2026-08-05): our little speaker cabinet, replacing
          the claves, radiating its OWN conceptual amplitude field — RED (loud)
          at the cone fading to BLUE (quiet) — so both the source and the mic
          show their loud/quiet areas. The field is capped to ~half the canvas
          so it never blankets the mic's pickup pattern, and the whole source
          draws LAST (on top of the mic field). The woofer faces the mic. */}
      <Circle cx={sx} cy={sy} r={srcR} opacity={0.5}>
        <RadialGradient
          c={vec(sx, sy)}
          r={srcR}
          colors={[
            withAlpha(heatColor(1), 0.85),
            withAlpha(heatColor(0.6), 0.5),
            withAlpha(heatColor(0.25), 0.28),
            'rgba(0,0,0,0)',
          ]}
          positions={[0, 0.4, 0.72, 1]}
        />
        <BlurMask blur={7} style="normal" />
      </Circle>
      {/* the source in PLAN (this scene is the horizontal plane): front face toward the mic */}
      <CabinetTop x={sx} y={sy} aimDeg={90 - srcTiltDeg} scale={1.3} />
     </Group>
    </Canvas>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2 · Distance — wavefronts, working distance, direct vs room

export function DistanceView({
  phase,
  width,
  height = 150,
  dist01,
}: {
  phase: SharedValue<number>;
  width: number;
  height?: number;
  /** 0 = closest working distance · 1 = far. */
  dist01: number;
}) {
  // FULL SCREEN (2026-09-30): glass-point layout, one scaled <Group> — the
  // talker, the mic, the wavefronts and the field all grow with the step.
  const ts = useStageTextScale();
  const w = width / ts;
  const h = height / ts;
  const mid = h / 2;
  const srcX = 22;
  const micX = 64 + dist01 * (w - 110);

  const boom = useMemo(() => buildBoom(micX + 8 * 0.72 + 37 * 0.45, mid, 8 * 0.58, 8, w), [micX, mid, w]);

  const fronts = useDerivedValue(() => {
    const ph = phase.value;
    const p = Skia.PathBuilder.Make();
    const maxR = w - 36;
    for (let i = 0; i < 4; i++) {
      const f = (ph / (2 * Math.PI) + i / 4) % 1;
      const r = 10 + f * maxR;
      // Forward-facing arcs only (a mouth radiates ahead).
      p.addArc({ x: srcX - r, y: mid - r, width: 2 * r, height: 2 * r }, -64, 128);
    }
    return p.build();
  }, [phase, srcX, mid, w]);

  // Conceptual sound field: DIRECT energy (forward lobe × 1/d from the mouth)
  // over a constant diffuse ROOM glow — the mic slides THROUGH the field as
  // the distance changes. Static per layout (source is fixed): memoized,
  // ≤32 jet-bucket paths, never rebuilt per frame.
  const field = useMemo(() => {
    const bucketPaths: SkPathT[] = Array.from({ length: JET_BUCKET_COUNT }, () => Skia.Path.Make());
    const fieldH = h - 16; // stop at the floor strip
    // 200 × 88 — 4× the old 50 × 22 linear resolution (owner 2026-07-29),
    // with per-row run-length merging so the rect count stays modest.
    const COLS = 200;
    const ROWS = 88;
    const cw = w / COLS;
    const ch = fieldH / ROWS;
    const refD = 42;
    // The diffuse room level the direct field sinks into. LOWERED 0.14 → 0.04
    // (owner 2026-08-28). At 0.14 the room term dominated everything past the
    // mid-field, so the total level stopped falling and two-thirds of the
    // screen sat at one green — "it takes so little space to go from red to
    // green, yet then green takes the entire screen". With a quieter room the
    // direct sound keeps falling across the whole width, so the field walks the
    // full ramp: red at the mouth → orange → yellow → green → blue → black.
    const room = 0.04;
    for (let r = 0; r < ROWS; r++) {
      const dy = (r + 0.5) * ch - mid;
      addFieldRow(bucketPaths, COLS, 0, r * ch, cw, ch, (c) => {
        const dx = (c + 0.5) * cw - srcX;
        const d = Math.max(12, Math.hypot(dx, dy));
        const offDeg = (Math.abs(Math.atan2(dy, Math.max(1e-3, dx))) * 180) / Math.PI;
        const forward = dx > 0 ? smoothEdge(offDeg, 55) : 0.12; // a mouth radiates ahead
        const lvl = forward * (refD / d) + room;
        // FULL AMPLITUDE RAMP (fix 2026-08-28 — owner: "it only goes to green
        // and never blue"). Unlike the other two conceptual fields, this one
        // adds a CONSTANT room floor (`room`), which lifts even the farthest
        // point to ≈ −8.5 dB. Against the shared −12 dB window that floored the
        // whole field at t ≈ 0.23 — mid-green — so the quiet end of the app's
        // blue→red ramp was unreachable here. Anchoring this field's window at
        // −9 dB puts the room floor at t ≈ 0.03 (deep blue) while the mouth
        // still hits ≈ 0.97 (red), so the field now spans the whole ramp.
        return Math.round(fieldT(lvl, -9) * (JET_BUCKET_COUNT - 1));
      });
    }
    return bucketPaths;
  }, [w, h, srcX, mid]);

  return (
    <Canvas style={{ width, height, backgroundColor: BG }}>
     <Group transform={[{ scale: ts }]}>
      {/* Heat field: direct sound fading into the room glow. */}
      {field.map((p, i) => (
        <Path key={i} path={p} color={JET_BUCKETS[i]} opacity={0.92} />
      ))}
      <Floor w={w} y={h - 16} h={16} />
      <Path path={fronts} color="#ffffff" style="stroke" strokeWidth={4} opacity={0.1}>
        <BlurMask blur={4} style="normal" />
      </Path>
      <Path path={fronts} color="#ffffff" style="stroke" strokeWidth={1.3} opacity={0.4} />
      {/* Talker in profile, mouth at the wavefront origin — TRUE proportion to
          the mic (head ≈ 1.44 × the mic's length); the back of the skull runs
          off the left edge by design. */}
      <ProfileHead
        x={srcX}
        y={mid}
        angleRad={0}
        scale={headScaleForMic(8, 37)}
        tint={CONE}
        plate
        speaking
      />
      {/* The mic at working distance, grille facing the talker (3.2 : 1),
          held in a clip on a boom stand whose upright is off-frame right. */}
      <BoomStandParts boom={boom} />
      <HandheldMic x={micX} y={mid} angleDeg={-90} grilleR={8} bodyLen={37} />
     </Group>
    </Canvas>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 3 · Proximity effect — the LF shelf that appears as you move in

/** Illustrative proximity boost curve (dB at f for a given boost setting). */
export function proximityDb(f: number, boostDb: number): number {
  if (f >= 220) return 0;
  const x = Math.min(1, Math.log2(220 / f) / 2.2); // 0 at 220 Hz → 1 near 48 Hz
  return boostDb * x;
}

/** Frequency ticks for the response graphs — the ACTUAL plotted decade span
 *  (40 Hz … 16 kHz), so the axis never claims range the curve doesn't have. */
const FREQ_TICKS: { f: number; label: string }[] = [
  { f: 40, label: '40' },
  { f: 100, label: '100' },
  { f: 1000, label: '1k' },
  { f: 10000, label: '10k' },
  { f: 16000, label: '16k' },
];

/** Pick a dB grid step giving ≤ 4 interior lines for the caller's range. */
function dbStepFor(range: number): number {
  for (const v of [2, 3, 5, 6, 10, 12, 20, 25]) if (range / v <= 4) return v;
  return 30;
}

/**
 * Response curve WITH READABLE AXES (owner 2026-07-29 — the bare curve gave
 * no ranges). Log FREQUENCY axis with labelled ticks along the bottom, and an
 * AMPLITUDE axis in dB down the left gutter that shows the caller's ACTUAL
 * plotted range: the floor and ceiling are always labelled endpoints, with a
 * nice-stepped grid between them and a brighter 0 dB reference line. Labels
 * are RN text over the canvas (the lab's font tokens), like the proximity
 * scene's readout — no Skia font asset needed.
 */
export function ResponseCurveView({
  width,
  height = 132,
  dbAt,
  color = WAVE,
  floorDb = -14,
  ceilDb = 14,
  vStops,
}: {
  width: number;
  height?: number;
  /** dB at frequency (40..16k) — the illustrative model to draw. */
  dbAt: (f: number) => number;
  color?: string;
  floorDb?: number;
  ceilDb?: number;
  /** Optional VERTICAL level ramp: paints the curve + underfill by dB height
   *  instead of a flat color (owner 2026-08-05). Give ≥2 { db, color } stops;
   *  louder dB sits higher. Proximity uses green→red, off-axis blue→red. */
  vStops?: { db: number; color: string }[];
}) {
  const w = width;
  const h = height;
  const fLo = 40;
  const fHi = 16000;
  // Legibility pass (owner 2026-09-25, "9 pt minimum"): the axis labels are
  // React Native text laid OVER the Skia canvas, so they do not grow when the
  // FULL SCREEN view draws the canvas larger (the Skia trap). Every label is
  // floored at 9 pt and multiplied by StageTextScale (1 on the glass), and the
  // gutters that hold them grow by the same factor so nothing overlaps.
  const ts = useStageTextScale();
  const AXIS_PT = 9 * ts;
  const LINE = 11 * ts; // one line of 9-pt mono
  const PAD_L = 30 * ts; // dB gutter
  const PAD_R = 8 * ts;
  const PAD_T = 18 * ts; // "dB" heading sits above the ceiling label
  const PAD_B = 15 * ts; // frequency label strip
  const plotW = Math.max(20, w - PAD_L - PAD_R);
  const plotH = Math.max(20, h - PAD_T - PAD_B);
  const xOf = (f: number) => PAD_L + (Math.log(f / fLo) / Math.log(fHi / fLo)) * plotW;
  const yOf = (db: number) =>
    PAD_T + ((ceilDb - Math.max(floorDb, Math.min(ceilDb, db))) / (ceilDb - floorDb)) * plotH;

  // dB ticks: nice-stepped multiples inside the range, plus the exact floor
  // and ceiling so the reader always sees what the graph actually spans.
  const dbTicks = useMemo(() => {
    const step = dbStepFor(ceilDb - floorDb);
    const out: number[] = [];
    for (let v = Math.ceil(floorDb / step) * step; v <= ceilDb + 1e-6; v += step) out.push(v);
    if (out.length === 0 || out[0] - floorDb > step * 0.4) out.unshift(floorDb);
    if (ceilDb - out[out.length - 1] > step * 0.4) out.push(ceilDb);
    return out;
  }, [floorDb, ceilDb]);

  const { grid, ticks, frame } = useMemo(() => {
    const g = Skia.PathBuilder.Make();
    const t = Skia.PathBuilder.Make();
    const fr = Skia.PathBuilder.Make();
    for (const ft of FREQ_TICKS) {
      const x = xOf(ft.f);
      g.moveTo(x, PAD_T);
      g.lineTo(x, PAD_T + plotH);
      t.moveTo(x, PAD_T + plotH);
      t.lineTo(x, PAD_T + plotH + 3.5 * ts);
    }
    for (const db of dbTicks) {
      const y = yOf(db);
      g.moveTo(PAD_L, y);
      g.lineTo(PAD_L + plotW, y);
      t.moveTo(PAD_L - 3.5 * ts, y);
      t.lineTo(PAD_L, y);
    }
    // Plot frame: left axis + baseline.
    fr.moveTo(PAD_L, PAD_T);
    fr.lineTo(PAD_L, PAD_T + plotH);
    fr.lineTo(PAD_L + plotW, PAD_T + plotH);
    return { grid: g.build(), ticks: t.build(), frame: fr.build() };
  }, [w, h, floorDb, ceilDb, dbTicks, ts]);

  const { curve, under } = useMemo(() => {
    const c = Skia.PathBuilder.Make();
    const u = Skia.PathBuilder.Make();
    const N = 110;
    for (let i = 0; i <= N; i++) {
      const f = fLo * Math.pow(fHi / fLo, i / N);
      const y = yOf(dbAt(f));
      const x = xOf(f);
      if (i === 0) {
        c.moveTo(x, y);
        u.moveTo(x, y);
      } else {
        c.lineTo(x, y);
        u.lineTo(x, y);
      }
    }
    u.lineTo(PAD_L + plotW, PAD_T + plotH);
    u.lineTo(PAD_L, PAD_T + plotH);
    u.close();
    return { curve: c.build(), under: u.build() };
  }, [w, h, dbAt, floorDb, ceilDb, ts]);

  const axisText = {
    fontFamily: fonts.mono,
    fontSize: AXIS_PT,
    color: '#9a9ca8',
  } as const;
  const zeroInRange = floorDb <= 0 && ceilDb >= 0;

  // Optional vertical level ramp (owner 2026-08-05): map each { db, color }
  // stop to a gradient offset (0 at the top = ceilDb, 1 at the bottom = floorDb)
  // so the curve is painted warmer where it is louder.
  const ramp = useMemo(() => {
    if (!vStops || vStops.length < 2) return null;
    return [...vStops]
      .map((s) => ({
        pos: (ceilDb - Math.max(floorDb, Math.min(ceilDb, s.db))) / (ceilDb - floorDb),
        color: s.color,
      }))
      .sort((a, b) => a.pos - b.pos);
  }, [vStops, floorDb, ceilDb]);

  return (
    <View style={{ width: w, height: h }}>
      {/* Parity pass 2026-09-26: every stroke, tick and glow is × ts so the
          curve is as heavy at 2× as the doubled plot around it. */}
      <Canvas style={{ position: 'absolute', width: w, height: h, backgroundColor: BG }}>
        <Path path={grid} color={GHOST} style="stroke" strokeWidth={1 * ts} />
        <Path path={ticks} color={GRID} style="stroke" strokeWidth={1.2 * ts} />
        <Path path={frame} color={GRID} style="stroke" strokeWidth={1.2 * ts} />
        {/* 0 dB reference, brighter than the grid. */}
        {zeroInRange ? (
          <SkLine
            p1={{ x: PAD_L, y: yOf(0) }}
            p2={{ x: PAD_L + plotW, y: yOf(0) }}
            color="#4b4e58"
            strokeWidth={1.4 * ts}
          />
        ) : null}
        {/* Gradient underfill lifts the curve off black (abstract, styled).
            When a vertical level ramp is supplied the curve + fill are painted
            by dB height (louder = warmer); otherwise the flat `color`. */}
        {ramp ? (
          <>
            <Path path={under}>
              <LinearGradient
                start={vec(0, PAD_T)}
                end={vec(0, PAD_T + plotH)}
                colors={ramp.map((s) => withAlpha(s.color, 0.24))}
                positions={ramp.map((s) => s.pos)}
              />
            </Path>
            {/* Glow copy. */}
            <Path path={curve} style="stroke" strokeWidth={6.2 * ts} strokeCap="round" strokeJoin="round" opacity={0.22}>
              <BlurMask blur={5.3 * ts} style="normal" />
              <LinearGradient
                start={vec(0, PAD_T)}
                end={vec(0, PAD_T + plotH)}
                colors={ramp.map((s) => s.color)}
                positions={ramp.map((s) => s.pos)}
              />
            </Path>
            {/* Crisp curve. */}
            <Path path={curve} style="stroke" strokeWidth={2.4 * ts} strokeCap="round" strokeJoin="round">
              <LinearGradient
                start={vec(0, PAD_T)}
                end={vec(0, PAD_T + plotH)}
                colors={ramp.map((s) => s.color)}
                positions={ramp.map((s) => s.pos)}
              />
            </Path>
          </>
        ) : (
          <>
            <Path path={under}>
              <LinearGradient
                start={vec(0, PAD_T)}
                end={vec(0, PAD_T + plotH)}
                colors={[withAlpha(color, 0.26), withAlpha(color, 0.02)]}
              />
            </Path>
            <GlowStroke path={curve} color={color} width={2.4 * ts} />
          </>
        )}
      </Canvas>
      {/* AMPLITUDE axis (dB) — the actual plotted range. */}
      {dbTicks.map((db) => (
        <RNText
          key={`d${db}`}
          style={{
            position: 'absolute',
            left: 0,
            width: PAD_L - 5 * ts,
            top: yOf(db) - LINE / 2,
            textAlign: 'right',
            ...axisText,
          }}
        >
          {db > 0 ? `+${db}` : `${db}`}
        </RNText>
      ))}
      {/* Unit heading at the top of the dB column — above the ceiling label,
          never beside it (at 9 pt the two collided in the old corner spot). */}
      <RNText
        style={{
          position: 'absolute',
          left: 0,
          width: PAD_L - 5 * ts,
          top: 0,
          textAlign: 'right',
          fontFamily: fonts.oswaldSemiBold,
          fontSize: AXIS_PT,
          letterSpacing: 0.8,
          color: '#9a9ca8',
        }}
      >
        dB
      </RNText>
      {/* FREQUENCY axis (log). */}
      {FREQ_TICKS.map((ft) => (
        <RNText
          key={`f${ft.f}`}
          style={{
            position: 'absolute',
            left: Math.max(0, Math.min(w - 30 * ts, xOf(ft.f) - 15 * ts)),
            width: 30 * ts,
            top: h - LINE,
            textAlign: 'center',
            ...axisText,
          }}
        >
          {ft.label}
        </RNText>
      ))}
      <RNText
        style={{
          position: 'absolute',
          left: 1,
          top: h - LINE,
          fontFamily: fonts.oswaldSemiBold,
          fontSize: AXIS_PT,
          letterSpacing: 0.8,
          color: '#9a9ca8',
        }}
      >
        Hz
      </RNText>
    </View>
  );
}

/**
 * Proximity APPROACH scene (owner 2026-07-29): a live side view of the mic
 * physically moving toward the singer as the distance changes — eased motion
 * (never snapping), an annotated gap, and low-frequency emphasis visualized
 * as a warm capsule glow + swelling bass arcs at close range. Pairs with the
 * response curve; ILLUSTRATIVE throughout.
 */
export function ProximityApproachView({
  phase,
  width,
  height = 128,
  inches,
  boostDb,
  directional,
}: {
  phase: SharedValue<number>;
  width: number;
  height?: number;
  /** Working distance in inches (1..12 in the lab). */
  inches: number;
  /** The illustrative LF boost at this distance (dB). */
  boostDb: number;
  /** Omni mics have no proximity effect — the glow stays off. */
  directional: boolean;
}) {
  // Parity pass 2026-09-26 (owner: "the head, speaker (objects) and the
  // arrival readouts are also zooming in size"): the scene is laid out in
  // GLASS units (w ÷ ts × h ÷ ts) and the whole canvas content is scaled by
  // ts in one static <Group>, so at 2× the head, the mic, the ripples, the
  // dimension line and every stroke are exactly twice their glass size. The
  // GAP readout is RN text over the canvas and grows by the same factor.
  const ts = useStageTextScale();
  const w = width / ts;
  const h = height / ts;
  const mid = h * 0.52;
  const headX = 30; // ProfileHead origin = the mouth
  const GR = 9; // grille radius
  const LEN = 42; // body length → 1.72·9 + 42 = 57.5 ≈ 3.2 × the 18-px grille
  // TRUE proportion: the head is ~1.8× the drawn scale, i.e. ~82 px crown→chin
  // against the 57.5-px mic. The cranium reaches y ≈ mid − 63, so it just
  // clears the top of this panel; the nose tip lands at headX + 20.
  const headS = headScaleForMic(GR, LEN);
  // The drawn lips: the icon's origin IS the front of the lips (lips-anchor
  // fix 2026-10-10, headIconGeometry SIDE_LIPS_PX). Ripples and the GAP
  // line start here.
  const lipsX = headX;
  // Map inches → on-screen gap (mouth → grille), then EASE toward it. The
  // 26-px floor is the closest the grille may come before it would touch the
  // (now correctly sized) nose.
  const gapPx = 26 + ((inches - 1) / 11) * Math.max(36, w - 168);
  const targetX = headX + gapPx + GR; // grille centre
  const micX = useSharedValue(targetX);
  const warm = useSharedValue(directional ? boostDb : 0);
  useEffect(() => {
    micX.value = withTiming(targetX, { duration: 650, easing: Easing.out(Easing.cubic) });
    warm.value = withTiming(directional ? boostDb : 0, { duration: 650, easing: Easing.out(Easing.cubic) });
  }, [micX, warm, targetX, boostDb, directional]);

  // ── Why the mic is drawn as PATHS and not as a translated <Group> ─────────
  // The previous build put <HandheldMic> inside <Group transform={derived}>.
  // That animated CTM was the ONLY animated Group transform in the whole app,
  // and the mic never moved. Everything in this file that DOES animate feeds
  // a Skia PATH (or a scalar paint prop) built inside a useDerivedValue
  // worklet straight into a drawing node. So the mic's geometry is now
  // rebuilt from the eased `micX` every frame, in WORLD coordinates — the
  // drawn geometry itself moves, with no CTM in the loop at all.
  //
  // The gradients stay STATIC because the mic only travels in X and every
  // gradient here runs vertically (start/end share x = 0): a vertical form
  // gradient is invariant under horizontal motion, so no animated shader
  // props are needed either.
  const bodyPath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const x0 = micX.value + GR * 0.72; // grille/body joint
    const xTail = x0 + LEN - GR * 0.55;
    const topW = GR * 0.68;
    const botW = GR * 0.48;
    p.moveTo(x0, mid - topW);
    p.lineTo(xTail, mid - botW * 1.02);
    p.lineTo(xTail, mid + botW * 1.02);
    p.lineTo(x0, mid + topW);
    p.close();
    return p.build();
  }, [micX, mid]);

  const tailPath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const x0 = micX.value + GR * 0.72;
    const x1 = x0 + LEN;
    const xTail = x1 - GR * 0.55;
    const botW = GR * 0.48;
    p.addRRect(
      Skia.RRectXY(
        Skia.XYWHRect(xTail, mid - botW * 0.82, x1 - xTail, botW * 1.64),
        GR * 0.16,
        GR * 0.16,
      ),
    );
    return p.build();
  }, [micX, mid]);

  const knurlPath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const x0 = micX.value + GR * 0.72;
    const topW = GR * 0.68;
    p.addRect(Skia.XYWHRect(x0, mid - topW, GR * 0.34, topW * 2));
    return p.build();
  }, [micX, mid]);

  const knurlTicks = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const x0 = micX.value + GR * 0.72;
    const topW = GR * 0.68;
    for (let i = 0; i < 10; i++) {
      const ty = mid - topW + GR * 0.12 + i * GR * 0.19;
      if (ty > mid + topW - GR * 0.05) break;
      p.moveTo(x0 + GR * 0.04, ty);
      p.lineTo(x0 + GR * 0.3, ty);
    }
    return p.build();
  }, [micX, mid]);

  const brandPath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const x0 = micX.value + GR * 0.72;
    const xTail = x0 + LEN - GR * 0.55;
    const botW = GR * 0.48;
    p.addRect(Skia.XYWHRect(x0 + (xTail - x0) * 0.48, mid - botW * 1.08, GR * 0.14, botW * 2.16));
    return p.build();
  }, [micX, mid]);

  const grillePath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    p.addCircle(micX.value, mid, GR);
    return p.build();
  }, [micX, mid]);

  // Fine crosshatch mesh — latitude AND longitude ovals, same as the static
  // mic illustration, rebuilt at the live grille centre.
  const meshPath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const gx = micX.value;
    for (let i = 0; i < 7; i++) {
      const t = -0.78 + i * 0.26;
      const hh = GR * Math.sqrt(Math.max(0, 1 - t * t));
      p.addOval(Skia.XYWHRect(gx + GR * t - GR * 0.12, mid - hh, GR * 0.24, hh * 2), false, 1);
    }
    for (let i = 0; i < 5; i++) {
      const t = -0.62 + i * 0.31;
      const hw = GR * Math.sqrt(Math.max(0, 1 - t * t));
      p.addOval(Skia.XYWHRect(gx - hw, mid + GR * t - GR * 0.11, hw * 2, GR * 0.22), false, 1);
    }
    return p.build();
  }, [micX, mid]);

  const specBloom = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    p.addCircle(micX.value - GR * 0.34, mid - GR * 0.4, GR * 0.32);
    return p.build();
  }, [micX, mid]);
  const specCore = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    p.addCircle(micX.value - GR * 0.36, mid - GR * 0.42, GR * 0.12);
    return p.build();
  }, [micX, mid]);

  // Ripples: voice traveling mouth → mic (forward arcs, phase-continuous).
  const ripples = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const ph = phase.value;
    const maxR = Math.max(12, micX.value - GR - lipsX);
    for (let i = 0; i < 3; i++) {
      const f = (ph / (2 * Math.PI) + i / 3) % 1;
      const r = 2 + f * maxR;
      p.addArc({ x: lipsX - r, y: mid - r, width: 2 * r, height: 2 * r }, -56, 112);
    }
    return p.build();
  }, [phase, micX, lipsX, mid]);

  // Bass arcs: LF energy swelling at the capsule as the mic closes in.
  const bassArcs = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    if (warm.value <= 0.2) return p.build();
    const gx = micX.value;
    const pulse = 1 + 0.05 * Math.sin(phase.value * 2);
    // Each arc's leftmost point (gx − GR − 2r) stays in the air in front of
    // the lips — at 1 in they used to sweep back over the nose and mouth.
    const rRoom = (gx - GR - lipsX - 2) / 2;
    for (let i = 1; i <= 3; i++) {
      const r = Math.min((10 + i * 8) * pulse, rRoom);
      if (r < 3) continue;
      p.addArc({ x: gx - GR - r, y: mid - r, width: 2 * r, height: 2 * r }, 128, 104);
    }
    return p.build();
  }, [warm, micX, phase, mid, lipsX]);
  const bassOp = useDerivedValue(() => Math.min(0.55, warm.value * 0.055), [warm]);
  const bassWidth = useDerivedValue(() => 1.4 + warm.value * 0.22, [warm]);
  // Warm LF glow at the capsule: radius carried BY THE PATH (rebuilt per
  // frame) so it grows and travels with the mic.
  const lfGlow = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    p.addCircle(micX.value - GR * 0.4, mid, 10 + warm.value * 2.4);
    return p.build();
  }, [micX, warm, mid]);
  const glowOp = useDerivedValue(() => Math.min(0.5, warm.value * 0.048), [warm]);

  // The boom stand rides the eased mic (clip at the handle's middle).
  const boomClip = useDerivedValue(() => buildBoom(micX.value + GR * 0.72 + LEN * 0.45, mid, GR * 0.58, GR, w).clip, [micX, mid, w]);
  const boomTube = useDerivedValue(() => buildBoom(micX.value + GR * 0.72 + LEN * 0.45, mid, GR * 0.58, GR, w).tube, [micX, mid, w]);
  const boomShine = useDerivedValue(() => buildBoom(micX.value + GR * 0.72 + LEN * 0.45, mid, GR * 0.58, GR, w).shine, [micX, mid, w]);
  const boomKnob = useDerivedValue(() => buildBoom(micX.value + GR * 0.72 + LEN * 0.45, mid, GR * 0.58, GR, w).knob, [micX, mid, w]);

  // Gap annotation: a dimension line with end ticks, riding the eased mic.
  const dimLine = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const x0 = lipsX;
    const x1 = micX.value - GR;
    const yD = mid + 42; // clear of the (now full-size) neck column
    if (x1 - x0 > 10) {
      p.moveTo(x0, yD - 5);
      p.lineTo(x0, yD + 5);
      p.moveTo(x0, yD);
      p.lineTo(x1, yD);
      p.moveTo(x1, yD - 5);
      p.lineTo(x1, yD + 5);
    }
    return p.build();
  }, [micX, lipsX, mid]);

  return (
    <View style={{ width, height }}>
      <Canvas style={{ position: 'absolute', width, height, backgroundColor: BG }}>
       <Group transform={[{ scale: ts }]}>
        <Floor w={w} y={h - 14} h={14} />
        <Path path={ripples} color="#ffffff" style="stroke" strokeWidth={1.2} opacity={0.3} />
        {/* LF emphasis: warm glow + swelling bass arcs at the capsule. */}
        <Path path={bassArcs} color="#ffb35e" style="stroke" strokeWidth={bassWidth} opacity={bassOp}>
          <BlurMask blur={3} style="normal" />
        </Path>
        <Path path={lfGlow} color="#ff9b4d" opacity={glowOp}>
          <BlurMask blur={10} style="normal" />
        </Path>
        <BoomStandParts boom={{ clip: boomClip, tube: boomTube, shine: boomShine, knob: boomKnob }} />
        {/* The mic — every part a per-frame path in world coords. Vertical
            (x-invariant) gradients keep the metal sheen correct as it moves. */}
        <Path path={bodyPath}>
          <LinearGradient
            start={vec(0, mid - GR)}
            end={vec(0, mid + GR)}
            colors={[METAL_LO, METAL_HI, METAL_MID, METAL_LO]}
            positions={[0, 0.28, 0.55, 1]}
          />
        </Path>
        <Path path={brandPath} color={WAVE} opacity={0.5} />
        <Path path={tailPath}>
          <LinearGradient
            start={vec(0, mid - GR * 0.5)}
            end={vec(0, mid + GR * 0.5)}
            colors={['#23242b', '#585c68', '#1c1d23']}
            positions={[0, 0.32, 1]}
          />
        </Path>
        <Path path={knurlPath}>
          <LinearGradient
            start={vec(0, mid - GR * 0.68)}
            end={vec(0, mid + GR * 0.68)}
            colors={['#3a3c44', '#9ba0ac', '#33343c']}
          />
        </Path>
        <Path path={knurlTicks} color="#15161b" style="stroke" strokeWidth={0.5} opacity={0.8} />
        <Path path={grillePath}>
          <LinearGradient
            start={vec(0, mid - GR)}
            end={vec(0, mid + GR)}
            colors={['#dde0e7', '#8a8c94', '#33343c']}
          />
        </Path>
        <Path path={meshPath} color="#101116" style="stroke" strokeWidth={0.5} opacity={0.55} />
        <Path path={specBloom} color="#ffffff" opacity={0.45}>
          <BlurMask blur={GR * 0.3} style="normal" />
        </Path>
        <Path path={specCore} color="#ffffff" opacity={0.8} />
        {/* The singer, mouth toward the approaching mic — TRUE proportion. */}
        <ProfileHead x={headX} y={mid} angleRad={0} scale={headS} tint={CONE} speaking />
        <GlowStroke path={dimLine} color={ACCENT_GREEN} width={1.2} opacity={0.7} />
        <Vignette w={w} h={h} />
       </Group>
      </Canvas>
      {/* Gap readout (RN text — the annotation the dimension line points at). */}
      <RNText
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 1,
          textAlign: 'center',
          fontFamily: fonts.oswaldSemiBold,
          fontSize: 10.5 * ts,
          letterSpacing: 1.2,
          color: '#5bff85',
        }}
      >
        {`GAP ≈ ${inches} in${directional ? ` · bass +${boostDb} dB` : ' · OMNI — no bass rise'}`}
      </RNText>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 4 · Off-axis — the mic turned away from the source

/** Illustrative off-axis response: broadband polar loss + growing HF rolloff.
 *  The loss stops at a gain of 0.05 (−26 dB), where POLAR's PICKUP reads
 *  NULL ≤−26 dB, so the two screens agree straight behind the mic. */
export function offAxisDb(f: number, angleDeg: number): number {
  const th = (angleDeg * Math.PI) / 180;
  const broadband = 20 * Math.log10(Math.max(0.05, polarGain(0.5, 0.5, th)));
  const hfCut = -(angleDeg / 180) * 9; // extra HF loss, grows with angle
  const hfMix = f <= 2000 ? 0 : Math.min(1, Math.log2(f / 2000) / 3);
  return broadband + hfCut * hfMix;
}

export function OffAxisMicView({
  width,
  height = 96,
  angleDeg,
}: {
  width: number;
  height?: number;
  angleDeg: number;
}) {
  // Parity pass 2026-09-26: laid out in glass units and scaled by ts in one
  // static <Group>, so the talker, the mic and the arrow are 2× at 2×.
  const ts = useStageTextScale();
  const w = width / ts;
  const h = height / ts;
  // Lifted slightly so the (properly proportioned) body clears the floor
  // strip when the mic is rotated to 90°.
  const mid = h * 0.46;
  const srcX = 24;
  const micX = w - 60;

  const arrow = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(srcX + 28, mid); // starts clear of the full-size nose
    p.lineTo(micX - 26, mid);
    p.moveTo(micX - 34, mid - 5);
    p.lineTo(micX - 26, mid);
    p.lineTo(micX - 34, mid + 5);
    return p.build();
  }, [srcX, micX, mid]);

  return (
    <Canvas style={{ width, height, backgroundColor: BG }}>
      <Group transform={[{ scale: ts }]}>
        <Floor w={w} y={h - 10} h={10} />
        <GlowStroke path={arrow} color={WAVE} width={1.8} opacity={0.8} />
        {/* Talker in true proportion to the 45-px mic (crown crops by design). */}
        <ProfileHead x={srcX} y={mid} angleRad={0} scale={headScaleForMic(7, 33)} tint={CONE} speaking />
        {/* Mic rotated: at 0° the grille faces the incoming sound (left).
            1.72·7 + 33 = 45 ≈ 3.2 × the 14-px grille diameter. */}
        <HandheldMic x={micX} y={mid} angleDeg={-90 + angleDeg} grilleR={7} bodyLen={33} />
        <Vignette w={w} h={h} />
      </Group>
    </Canvas>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 5 · Pop filter — plosive bursts vs the barrier family

export const POP_MODES: { key: string; label: string; pass: number }[] = [
  { key: 'none', label: 'NO PROTECTION', pass: 1 },
  { key: 'pop', label: 'POP FILTER', pass: 0.3 },
  { key: 'foam', label: 'FOAM', pass: 0.5 },
  { key: 'blimp', label: 'SHOTGUN WINDSHIELD', pass: 0.12 },
];

/** Radius of plosive air particle `i` of `n` at x (0 = not drawn). The share
 *  of air drawn arriving at the grille equals BLAST AT CAPSULE (`pass`): the
 *  passing particles (i / n < pass) keep an area of pass × n full particles
 *  between them (owner 2026-11-25, fix-first 15: FOAM drew less air at the
 *  grille than POP FILTER while the readout said the reverse). The rest stop
 *  at the hoop (pop) or shrink to nothing inside the foam / basket. `edge` =
 *  the front of the foam or windshield; `gx` = the grille centre. */
export function plosivePuffRadius(mode: string, i: number, n: number, x: number, pass: number, barX: number, edge: number, gx: number): number {
  'worklet';
  const FULL = 2.2;
  if (mode === 'none') return FULL;
  const passes = i / n < pass;
  const passCount = Math.max(1, Math.ceil(pass * n - 1e-9));
  const rPass = FULL * Math.sqrt((pass * n) / passCount);
  if (mode === 'pop') {
    if (x <= barX) return FULL;
    return passes ? rPass : 0;
  }
  if (x <= edge) return FULL;
  // Both settle by halfway through the windscreen, so from there to the
  // grille the air drawn is exactly the `pass` share.
  const depth = Math.min(1, (2 * (x - edge)) / Math.max(1, gx - edge));
  // Through: eases from full size to its share.
  if (passes) return FULL + (rPass - FULL) * depth;
  // Absorbed: shrinks to nothing from its full size (no jump at the edge).
  const rr = FULL * (1 - depth);
  return rr > 0.2 ? rr : 0;
}

export function PopFilterView({
  phase,
  width,
  height = 150,
  mode,
}: {
  phase: SharedValue<number>;
  width: number;
  height?: number;
  mode: 'none' | 'pop' | 'foam' | 'blimp';
}) {
  // FULL SCREEN (2026-09-30): glass-point layout, one scaled <Group> — the
  // talker, the mic, the barrier and the air puffs all grow with the step.
  const ts = useStageTextScale();
  const w = width / ts;
  const h = height / ts;
  const mid = h / 2;
  const srcX = 24;
  // Pulled in so the properly proportioned body (grilleR 8 / bodyLen 37,
  // 3.2 : 1) still fits inside the canvas.
  const micX = w - 56;
  const barX = srcX + (micX - srcX) * 0.62;
  const pass = mode === 'none' ? 1 : mode === 'pop' ? 0.3 : mode === 'foam' ? 0.5 : 0.12;
  const gx = micX + 2; // grille center

  const gear = useMemo(() => {
    const hoop = Skia.PathBuilder.Make();
    const hoopMesh = Skia.PathBuilder.Make();
    const foam = Skia.PathBuilder.Make();
    const blimp = Skia.PathBuilder.Make();
    const blimpRibs = Skia.PathBuilder.Make();
    // Shotgun interference tube (blimp mode only).
    const shotBody = Skia.PathBuilder.Make();
    const shotSlots = Skia.PathBuilder.Make();
    const shotCap = Skia.PathBuilder.Make();
    if (mode === 'pop') {
      // Hoop with visible mesh + gooseneck.
      hoop.addCircle(barX, mid, 26);
      hoop.addCircle(barX, mid, 22.5);
      for (let i = -3; i <= 3; i++) {
        const off = i * 6.4;
        const half = Math.sqrt(Math.max(0, 22.5 * 22.5 - off * off));
        hoopMesh.moveTo(barX + off, mid - half);
        hoopMesh.lineTo(barX + off, mid + half);
        hoopMesh.moveTo(barX - half, mid + off);
        hoopMesh.lineTo(barX + half, mid + off);
      }
      hoop.moveTo(barX, mid + 26);
      hoop.quadTo(barX + 4, mid + 44, barX + 18, h - 4); // gooseneck
    } else if (mode === 'foam') {
      // Sculpted foam windscreen hugging the grille: soft blobby silhouette.
      foam.moveTo(gx - 17, mid);
      foam.cubicTo(gx - 18, mid - 12, gx - 9, mid - 19, gx + 1, mid - 18);
      foam.cubicTo(gx + 11, mid - 19, gx + 18, mid - 11, gx + 17, mid - 1);
      foam.cubicTo(gx + 18, mid + 10, gx + 10, mid + 19, gx, mid + 18);
      foam.cubicTo(gx - 10, mid + 19, gx - 17, mid + 11, gx - 17, mid);
      foam.close();
    } else if (mode === 'blimp') {
      // A TRUE videography shotgun mic (owner 2026-08-05): a long interference
      // tube, tip facing the source, inside a zeppelin windshield — not the
      // handheld. Slots along the tube are the interference ports; a small
      // capsule housing + XLR stub sit at the tail.
      const tipX = gx - 48;
      const tailX = gx + 28;
      const tubeR = 6.5;
      shotBody.addRRect(Skia.RRectXY(Skia.XYWHRect(tipX, mid - tubeR, tailX - tipX, tubeR * 2), tubeR, tubeR));
      for (let sx = tipX + 9; sx < tailX - 14; sx += 6) {
        shotSlots.moveTo(sx, mid - tubeR + 1.6);
        shotSlots.lineTo(sx, mid + tubeR - 1.6);
      }
      shotCap.addRRect(Skia.RRectXY(Skia.XYWHRect(tailX - 4, mid - 8, 14, 16), 3, 3));
      shotCap.addRRect(Skia.RRectXY(Skia.XYWHRect(tailX + 10, mid - 2.5, 9, 5), 2, 2));
      // Zeppelin windshield around the whole tube, with vertical rib seams.
      const zL = tipX - 12;
      const zR = tailX + 8;
      blimp.addRRect(Skia.RRectXY(Skia.XYWHRect(zL, mid - 19, zR - zL, 38), 19, 19));
      for (let rx = zL + 12; rx < zR - 8; rx += 12) {
        blimpRibs.moveTo(rx, mid - 17);
        blimpRibs.lineTo(rx, mid + 17);
      }
    }
    return { hoop: hoop.build(), hoopMesh: hoopMesh.build(), foam: foam.build(), blimp: blimp.build(), blimpRibs: blimpRibs.build(), shotBody: shotBody.build(), shotSlots: shotSlots.build(), shotCap: shotCap.build() };
  }, [srcX, micX, barX, mid, mode, gx, h]);

  // The sound itself (a small steady wave) ALWAYS passes — wind is the enemy.
  const sound = useDerivedValue(() => {
    const ph = phase.value;
    const p = Skia.PathBuilder.Make();
    const N = 60;
    for (let i = 0; i <= N; i++) {
      const x = srcX + 12 + (i / N) * (micX - srcX - 20);
      const y = mid - 5 * Math.sin((i / N) * 2 * Math.PI * 3 - ph);
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [phase, srcX, micX, mid]);

  // Plosive puffs (owner 2026-08-05): a DENSER stream of air particles — two
  // phase-staggered clusters of 8. Behaviour per barrier:
  //   none → all cross to the grille.
  //   pop  → most stop at the hoop; the `pass` share slips past.
  //   foam / shotgun windshield → particles ENTER the windscreen; the `pass`
  //     share comes through to the grille, the rest shrink to nothing as the
  //     foam/basket ABSORBS them.
  // The air drawn reaching the grille is exactly BLAST AT CAPSULE's share
  // (plosivePuffRadius), so POP FILTER (30 %) shows less air than FOAM (50 %).
  const puffs = useDerivedValue(() => {
    const ph = phase.value;
    const p = Skia.PathBuilder.Make();
    const f0 = (ph / (2 * Math.PI)) % 1;
    const N = 8;
    const foamEdge = gx - 17; // foam front surface
    const blimpEdge = gx - 54; // zeppelin windshield front
    const edge = mode === 'blimp' ? blimpEdge : foamEdge;
    for (const fo of [0, 0.5]) {
      const f = (f0 + fo) % 1;
      const x = srcX + 12 + f * (micX - srcX - 16);
      for (let i = 0; i < N; i++) {
        const spread = 4 + f * 20 + (i % 4) * 3;
        const yy = mid + (i - (N - 1) / 2) * (spread / (N / 2));
        const rr = plosivePuffRadius(mode, i, N, x, pass, barX, edge, gx);
        if (rr > 0) p.addCircle(x, yy, rr);
      }
    }
    return p.build();
  }, [phase, srcX, micX, barX, mid, mode, pass, gx]);

  return (
    <Canvas style={{ width, height, backgroundColor: BG }}>
     <Group transform={[{ scale: ts }]}>
      <Floor w={w} y={h - 12} h={12} />
      <GlowStroke path={sound} color={WAVE} width={1.6} opacity={0.6} />
      {/* The talker firing the plosive — TRUE proportion to the mic. */}
      <ProfileHead x={srcX} y={mid} angleRad={0} scale={headScaleForMic(8, 37)} tint={CONE} speaking />
      {/* Handheld for every mode except the shotgun windshield, which shows a
          real shotgun mic below. */}
      {mode !== 'blimp' ? <HandheldMic x={gx} y={mid} angleDeg={-90} grilleR={8} bodyLen={37} /> : null}
      {mode === 'pop' ? (
        <>
          <Path path={gear.hoopMesh} color={PARTICLE} style="stroke" strokeWidth={0.8} opacity={0.4} />
          <Path path={gear.hoop} color={METAL_MID} style="stroke" strokeWidth={2}>
            <LinearGradient start={vec(barX - 26, mid - 26)} end={vec(barX + 26, mid + 26)} colors={[METAL_HI, METAL_LO]} />
          </Path>
        </>
      ) : null}
      {mode === 'foam' ? (
        <>
          <Path path={gear.foam} opacity={0.94}>
            <RadialGradient c={vec(gx - 6, mid - 7)} r={30} colors={['#4a4133', '#241f18']} />
          </Path>
          <Path path={gear.foam} color="#6b5f49" style="stroke" strokeWidth={1.4} opacity={0.8} />
        </>
      ) : null}
      {mode === 'blimp' ? (
        <>
          {/* Shotgun interference tube, tip facing the source. */}
          <Path path={gear.shotBody}>
            <LinearGradient
              start={vec(0, mid - 7)}
              end={vec(0, mid + 7)}
              colors={[METAL_HI, METAL_MID, METAL_LO]}
              positions={[0, 0.5, 1]}
            />
          </Path>
          <Path path={gear.shotBody} color="#c3c8d4" style="stroke" strokeWidth={1} opacity={0.7} />
          <Path path={gear.shotSlots} color="#12131a" style="stroke" strokeWidth={1.4} opacity={0.85} />
          <Path path={gear.shotCap}>
            <LinearGradient start={vec(0, mid - 8)} end={vec(0, mid + 8)} colors={[METAL_MID, METAL_LO]} />
          </Path>
          {/* Zeppelin windshield over the tube, semi-transparent. */}
          <Path path={gear.blimp} opacity={0.3}>
            <LinearGradient start={vec(gx - 60, mid - 19)} end={vec(gx + 36, mid + 19)} colors={[METAL_HI, METAL_LO]} />
          </Path>
          <Path path={gear.blimpRibs} color={PARTICLE} style="stroke" strokeWidth={1} opacity={0.45} />
          <Path path={gear.blimp} color={METAL_MID} style="stroke" strokeWidth={1.8} />
        </>
      ) : null}
      {/* Wind puffs: soft-glowing air, not sound. Painted AFTER the talker,
          the mic and the barrier gear (owner 2026-11-25, fix-first 15, W1):
          under the foam (94 % opaque) and the grille, the air that gets
          through was hidden, so FOAM still looked like less air than POP
          FILTER. On top, what the eye sees is the drawn share, 30 / 50 / 12 %. */}
      <Path path={puffs} color={ACCENT_BLUE} opacity={0.4}>
        <BlurMask blur={3.5} style="normal" />
      </Path>
      <Path path={puffs} color={ACCENT_BLUE} />
      <Vignette w={w} h={h} />
     </Group>
    </Canvas>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 6 · Shock mount — vibration up the stand

/**
 * HANDLING NOISE — rebuilt 2026-07-29 (owner: "make the entire animation way
 * better especially the detail of the mic and shockmount. The green animation
 * is confusing since the mic is supposed to be moving minimally, and the stand
 * below is moving, but the green animation is wobbling around the mic").
 *
 * WHAT THE SCENE NOW SHOWS
 *  • A properly detailed studio mic (head basket with crosshatch mesh, body,
 *    badge band) held in a REAL elastic cradle: an outer suspension ring on a
 *    yoke, with visible tensioned bands anchored ring → mic body.
 *  • The PHYSICS is legible. The STAND always shakes by the full ±AMP. With
 *    the SHOCK MOUNT the ring shakes WITH the stand while the mic body stays
 *    nearly still, so the BANDS STRETCH AND BOW — you watch the elastic absorb
 *    the motion. RIGID swaps the cradle for a hard clip and the shake goes
 *    straight into the body: the mic moves with the stand.
 *  • The confusing green wobble halo around the mic is GONE. Transmitted
 *    vibration is now read WHERE IT ACTUALLY IS: an excursion track with a
 *    live marker and a peak-to-peak bar at the STAND, and a second one at the
 *    CAPSULE. "Lots of shake down here, almost none up there" (shock mount)
 *    vs "the same shake all the way up" (rigid) — no halo anywhere.
 */
export function ShockMountView({
  phase,
  width,
  height = 262,
  shockMount,
  scale,
}: {
  phase: SharedValue<number>;
  width: number;
  height?: number;
  shockMount: boolean;
  /** The scene is a FIXED 262-pt drawing. `scale` paints it that many times
   *  larger — the canvas is width × 262·scale, laid out width ÷ scale wide —
   *  so the host fits it to its glass by height, and FULL SCREEN grows it with
   *  the step (hard rule D35). Default: StageTextScale. */
  scale?: number;
}) {
  const ts = useStageTextScale();
  const s = scale ?? ts;
  const w = width / s;
  const h = height;
  const cx = w / 2;
  // Fraction of the stand's motion that reaches the mic. IDENTICAL to the
  // host screen's "VIBRATION TRANSMITTED INTO THE MIC" meter (0.15 / 0.9).
  const damp = shockMount ? 0.15 : 0.9;
  // Stand excursion, px. RAISED 6 → 12 (owner 2026-08-28: "mic move with
  // stand"). At 6 the rigid case moved the mic 5.4 px against the stand's 6 —
  // and the stage then scales this 262-px scene DOWN to fit a phone, so the
  // whole lesson was a sub-pixel shimmer: you could not see the mic travelling
  // with the stand, nor the shock mount holding it still. At 12 the contrast is
  // legible both ways (rigid ≈ 10.8 px together; shock ≈ 1.8 px while the stand
  // swings 12), and the elastic bands visibly take up the difference — which is
  // what the stage badge already promises. Everything else (readout tracks,
  // range bars, markers) is derived from AMP, so it all scales with this.
  // Headroom check: max ring-vs-cradle offset is AMP·(1−0.15) ≈ 10.2 px against
  // 15 px of clearance (RING_RX 30 − INNER_RX 15), so the cradle stays inside.
  const AMP = 12;

  // ── Fixed scene geometry ─────────────────────────────────────────────────
  // Readout tracks (clash sweep 2026-10-10): the range bars used to sit ABOVE
  // their track lines, i.e. on top of the "AT THE CAPSULE …" / "STAND SHAKE …"
  // labels. Tracks now sit clear of the text with the bar just BELOW the line:
  // top label caps ≈ y 5–14, capsule track 24 (ticks 20–28, bar 26–30, mic
  // top 40); floor 238, stand track 242 (ticks 238–246, bar 244–248), bottom
  // label from y 249.
  const CAP_TRACK_Y = 24; // capsule excursion readout
  // Mic — SMALLER, same slim SM-class proportions (owner 2026-08-05).
  const MIC_TOP = 40; // top of the head basket
  const BASKET_BOT = 62; // basket 22 px tall
  const MIC_BOT = 108; // body to 108 (~46 px)
  const MIC_HW = 8; // body half-width (was 11)
  // Shock mount: an outer suspension ring + an inner cradle around the body,
  // joined by the elastic bands — the shape a real shock mount actually has.
  const RING_CY = 86;
  const RING_RX = 30;
  const RING_RY = 40;
  const INNER_RX = 15;
  const INNER_RY = 27;
  // A TALLER, more normal mic stand.
  const CLUTCH_Y = 150;
  const SHAFT_TOP = 168;
  const FLOOR_Y = 238;
  const STAND_TRACK_Y = 242;

  // Stand: tripod + shaft, riding the FULL excursion.
  const standPath = useDerivedValue(() => {
    'worklet';
    const o = AMP * Math.sin(phase.value * 1.9);
    const p = Skia.PathBuilder.Make();
    p.moveTo(cx + o, SHAFT_TOP);
    p.lineTo(cx + o, FLOOR_Y - 18);
    p.moveTo(cx + o - 36, FLOOR_Y);
    p.lineTo(cx + o, FLOOR_Y - 18);
    p.lineTo(cx + o + 36, FLOOR_Y);
    p.moveTo(cx + o - 19, FLOOR_Y - 8);
    p.lineTo(cx + o, FLOOR_Y - 18);
    p.lineTo(cx + o + 19, FLOOR_Y - 8);
    return p.build();
  }, [phase, cx]);

  // Clutch collar (the knurled twist-lock on the shaft) — moves with the stand.
  const clutchPath = useDerivedValue(() => {
    'worklet';
    const o = AMP * Math.sin(phase.value * 1.9);
    const p = Skia.PathBuilder.Make();
    p.addRRect(
      Skia.RRectXY(Skia.XYWHRect(cx + o - 9, CLUTCH_Y, 18, SHAFT_TOP - CLUTCH_Y + 2), 3, 3),
    );
    return p.build();
  }, [phase, cx]);

  // Cradle: suspension ring + yoke arms (shock mount), or a hard clip (rigid).
  const mountPath = useDerivedValue(() => {
    'worklet';
    const o = AMP * Math.sin(phase.value * 1.9);
    const p = Skia.PathBuilder.Make();
    if (shockMount) {
      p.addOval(
        Skia.XYWHRect(cx + o - RING_RX, RING_CY - RING_RY, RING_RX * 2, RING_RY * 2), false, 1,
      );
      // Yoke: both arms from the ring's lower flanks down to the clutch.
      p.moveTo(cx + o - RING_RX * 0.82, RING_CY + RING_RY * 0.56);
      p.quadTo(cx + o - 22, CLUTCH_Y - 6, cx + o - 7, CLUTCH_Y);
      p.moveTo(cx + o + RING_RX * 0.82, RING_CY + RING_RY * 0.56);
      p.quadTo(cx + o + 22, CLUTCH_Y - 6, cx + o + 7, CLUTCH_Y);
    } else {
      // Rigid clip: a hard bracket bolting the body straight to the clutch.
      p.addRRect(
        Skia.RRectXY(Skia.XYWHRect(cx + o - MIC_HW - 5, RING_CY - 12, (MIC_HW + 5) * 2, 24), 4, 4),
      );
      p.moveTo(cx + o, RING_CY + 12);
      p.lineTo(cx + o, CLUTCH_Y);
    }
    return p.build();
  }, [phase, cx, shockMount]);

  // The INNER CRADLE ring that actually holds the mic (moves with the body,
  // nearly still). Empty for the rigid clip.
  const innerCradle = useDerivedValue(() => {
    'worklet';
    const p = Skia.PathBuilder.Make();
    if (!shockMount) return p.build();
    const m = AMP * Math.sin(phase.value * 1.9) * damp;
    p.addOval(Skia.XYWHRect(cx + m - INNER_RX, RING_CY - INNER_RY, INNER_RX * 2, INNER_RY * 2), false, 1);
    return p.build();
  }, [phase, cx, damp, shockMount]);

  // THE ELASTIC: each band runs from an OUTER-RING anchor (moving with the
  // stand) to an INNER-CRADLE anchor (nearly still). The difference is drawn as
  // a bowed quad, so the band visibly stretches and slackens through the cycle
  // — the lyre/spider of a real shock mount.
  const bandsPath = useDerivedValue(() => {
    'worklet';
    const p = Skia.PathBuilder.Make();
    if (!shockMount) return p.build();
    const o = AMP * Math.sin(phase.value * 1.9);
    const m = o * damp;
    for (const t of [-0.72, -0.28, 0.28, 0.72]) {
      const oy = RING_CY + t * RING_RY * 0.9;
      const oEdge = RING_RX * Math.sqrt(Math.max(0, 1 - Math.pow((oy - RING_CY) / RING_RY, 2)));
      const iy = RING_CY + t * INNER_RY * 0.9;
      const iEdge = INNER_RX * Math.sqrt(Math.max(0, 1 - Math.pow((iy - RING_CY) / INNER_RY, 2)));
      for (const sgn of [-1, 1]) {
        const ox = cx + o + sgn * oEdge;
        const ix = cx + m + sgn * iEdge;
        // Bow the band by the mismatch — the elastic takes up the motion the
        // mic never receives.
        const bow = (o - m) * 0.5;
        p.moveTo(ox, oy);
        p.quadTo((ox + ix) / 2, oy + bow, ix, iy);
      }
    }
    return p.build();
  }, [phase, cx, shockMount, damp]);

  // ── The mic itself: basket + body + badge, riding `damp` of the shake ─────
  // The shake, as an animated Group transform for the shared CondenserMic
  // (owner 2026-08-28). The mic rides `damp` of the stand's excursion, exactly
  // as the four hand-built paths it replaced did.
  const micShake = useDerivedValue(() => {
    'worklet';
    return [{ translateX: AMP * Math.sin(phase.value * 1.9) * damp }];
  }, [phase, damp]);

  const tracks = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (const [ty, half] of [
      [CAP_TRACK_Y, AMP + 7],
      [STAND_TRACK_Y, AMP + 7],
    ] as const) {
      p.moveTo(cx - half, ty);
      p.lineTo(cx + half, ty);
      p.moveTo(cx - half, ty - 4);
      p.lineTo(cx - half, ty + 4);
      p.moveTo(cx + half, ty - 4);
      p.lineTo(cx + half, ty + 4);
      p.moveTo(cx, ty - 3); // rest position
      p.lineTo(cx, ty + 3);
    }
    return p.build();
  }, [cx]);
  const capBar = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    const half = Math.max(0.6, AMP * damp);
    p.addRRect(Skia.RRectXY(Skia.XYWHRect(cx - half, CAP_TRACK_Y + 2, half * 2, 4), 2, 2));
    return p.build();
  }, [cx, damp]);
  const standBar = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.addRRect(Skia.RRectXY(Skia.XYWHRect(cx - AMP, STAND_TRACK_Y + 2, AMP * 2, 4), 2, 2));
    return p.build();
  }, [cx]);
  const capMarker = useDerivedValue(() => {
    'worklet';
    const p = Skia.PathBuilder.Make();
    p.addCircle(cx + AMP * Math.sin(phase.value * 1.9) * damp, CAP_TRACK_Y, 3.2);
    return p.build();
  }, [phase, cx, damp]);
  const standMarker = useDerivedValue(() => {
    'worklet';
    const p = Skia.PathBuilder.Make();
    p.addCircle(cx + AMP * Math.sin(phase.value * 1.9), STAND_TRACK_Y, 3.2);
    return p.build();
  }, [phase, cx]);
  // Where the shake is injected: arrows at the foot of the stand.
  const arrows = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (const s of [-1, 1]) {
      p.moveTo(cx + s * 46, FLOOR_Y - 12);
      p.lineTo(cx + s * 34, FLOOR_Y - 8);
      p.moveTo(cx + s * 46, FLOOR_Y - 4);
      p.lineTo(cx + s * 34, FLOOR_Y - 8);
    }
    return p.build();
  }, [cx]);

  const capColor = shockMount ? ACCENT_GREEN : ACCENT_RED;
  const pct = Math.round(damp * 100);
  const label = {
    position: 'absolute' as const,
    left: 0,
    right: 0,
    textAlign: 'center' as const,
    fontFamily: fonts.oswaldSemiBold,
    // 9.5 pt at scale 1, floored at the 9-pt lab minimum: the L glass (248 pt)
    // fits the 262-pt scene at 0.946 → 8.99 pt, which the old RN transform
    // silently shipped. Grows with the step in full screen.
    fontSize: Math.max(9, 9.5 * s),
    letterSpacing: 1.1 * s,
  };

  return (
    <View style={{ width, height: h * s }}>
      <Canvas style={{ position: 'absolute', width, height: h * s, backgroundColor: BG }}>
       <Group transform={[{ scale: s }]}>
        <Floor w={w} y={FLOOR_Y} h={h - FLOOR_Y} />
        {/* The shake is applied HERE — at the floor. */}
        <GlowStroke path={arrows} color={ACCENT_RED} width={2} opacity={0.9} />
        {/* Stand: tripod + shaft + clutch, at full excursion. */}
        <Path
          path={standPath}
          color={METAL_MID}
          style="stroke"
          strokeWidth={5}
          strokeJoin="round"
          strokeCap="round"
        />
        <Path path={clutchPath} color="#5c606c" />
        <Path path={clutchPath} color="#9ba0ac" style="stroke" strokeWidth={1.1} />
        {/* Cradle / clip. */}
        <Path
          path={mountPath}
          color="#8e93a1"
          style="stroke"
          strokeWidth={2.6}
          strokeJoin="round"
          strokeCap="round"
        />
        {/* The elastic bands — they stretch and bow as the ring moves and the
            mic does not. This is the shock mount actually working. */}
        <Path path={bandsPath} color={WAVE} style="stroke" strokeWidth={3.4} opacity={0.22}>
          <BlurMask blur={3} style="normal" />
        </Path>
        <Path path={bandsPath} color={WAVE} style="stroke" strokeWidth={1.5} strokeCap="round" />
        {/* Inner cradle ring that holds the mic. */}
        <Path path={innerCradle} color="#8e93a1" style="stroke" strokeWidth={2.2} opacity={0.9} />
        {/* THE MIC — the shared canonical vertical large-diaphragm condenser
            (owner 2026-08-28). This scene used to draw its own plain basket +
            body rects; it now composes the same art every other screen uses,
            wrapped in a Group whose transform carries the shake so the drawing
            itself stays pure. Head centre sits where the old basket centre was
            so the cradle, bands and readouts line up unchanged. */}
        <Group transform={micShake}>
          <CondenserMic
            x={cx}
            y={(MIC_TOP + BASKET_BOT) / 2}
            headR={12}
            bodyLen={MIC_BOT - BASKET_BOT + 10}
          />
        </Group>
        {/* Transmitted-vibration readout: peak-to-peak bars + live markers. */}
        <Path path={tracks} color="#4b4e58" style="stroke" strokeWidth={1.2} />
        <Path path={capBar} color={capColor} opacity={0.55} />
        <Path path={standBar} color={ACCENT_RED} opacity={0.55} />
        <Path path={capMarker} color={capColor} opacity={0.4}>
          <BlurMask blur={3} style="normal" />
        </Path>
        <Path path={capMarker} color={capColor} />
        <Path path={standMarker} color={ACCENT_RED} opacity={0.4}>
          <BlurMask blur={3} style="normal" />
        </Path>
        <Path path={standMarker} color={ACCENT_RED} />
        <Vignette w={w} h={h} />
       </Group>
      </Canvas>
      <RNText style={[label, { top: 3 * s, color: capColor }]}>
        {`AT THE CAPSULE — ${pct}% OF THE SHAKE`}
      </RNText>
      <RNText style={[label, { top: (h - 13) * s, color: ACCENT_RED }]}>
        STAND SHAKE — 100% (THE SOURCE)
      </RNText>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 7 · Stereo techniques — XY · ORTF · AB · Mid-Side

export type StereoTech = 'xy' | 'ortf' | 'ab' | 'ms';

/** One capsule of a stereo pair: position, aim (lab convention — 0° points up,
 *  front = (sin θ, −cos θ)) and its first-order polar coefficients. */
type StereoCapsule = { x: number; y: number; angDeg: number; a: number; b: number };

export function StereoTechniqueView({
  width,
  height = 200,
  tech,
}: {
  width: number;
  height?: number;
  tech: StereoTech;
}) {
  // FULL SCREEN (2026-09-30): glass-point layout, one scaled <Group> — the
  // deck, the pair, the wedges and the field all grow with the step.
  const ts = useStageTextScale();
  const w = width / ts;
  const h = height / ts;
  const cx = w / 2;
  const cy = h * 0.72;
  // The stage is now a real DECK with a front LIP (owner 2026-07-29: it had
  // almost no contrast against the background). Deck value ≫ field value, and
  // the lip gives it a physical edge you read instantly.
  const DECK_H = 28;
  const LIP_H = 6;
  const fieldY0 = DECK_H + LIP_H;

  const layout = useMemo(() => {
    const R = h * 0.5;
    const caps: StereoCapsule[] = [];
    const wedges: SkPathT[] = [];
    const chrome = Skia.PathBuilder.Make();
    const lobes: { x: number; y: number; r: number }[] = [];
    const wedge = (x: number, y: number, angDeg: number, spreadDeg: number) => {
      const p = Skia.PathBuilder.Make();
      p.moveTo(x, y);
      const a0 = ((angDeg - spreadDeg / 2 - 90) * Math.PI) / 180;
      const a1 = ((angDeg + spreadDeg / 2 - 90) * Math.PI) / 180;
      const N = 14;
      for (let i = 0; i <= N; i++) {
        const a = a0 + ((a1 - a0) * i) / N;
        p.lineTo(x + R * Math.cos(a), y + R * Math.sin(a));
      }
      p.close();
      wedges.push(p.build());
    };
    const CARD = { a: 0.5, b: 0.5 };
    if (tech === 'xy') {
      caps.push({ x: cx, y: cy, angDeg: -45, ...CARD }, { x: cx, y: cy, angDeg: 45, ...CARD });
      wedge(cx, cy, -45, 70);
      wedge(cx, cy, 45, 70);
    } else if (tech === 'ortf') {
      caps.push(
        { x: cx - 20, y: cy, angDeg: -55, ...CARD },
        { x: cx + 20, y: cy, angDeg: 55, ...CARD },
      );
      wedge(cx - 20, cy, -55, 70);
      wedge(cx + 20, cy, 55, 70);
      // Spacing bracket (≈17 cm).
      chrome.moveTo(cx - 20, cy + 22);
      chrome.lineTo(cx + 20, cy + 22);
      chrome.moveTo(cx - 20, cy + 18);
      chrome.lineTo(cx - 20, cy + 26);
      chrome.moveTo(cx + 20, cy + 18);
      chrome.lineTo(cx + 20, cy + 26);
    } else if (tech === 'ab') {
      // Spaced OMNIS — a = 1, b = 0.
      caps.push(
        { x: cx - 62, y: cy, angDeg: 0, a: 1, b: 0 },
        { x: cx + 62, y: cy, angDeg: 0, a: 1, b: 0 },
      );
      wedge(cx - 62, cy, 0, 80);
      wedge(cx + 62, cy, 0, 80);
      chrome.moveTo(cx - 62, cy + 22);
      chrome.lineTo(cx + 62, cy + 22);
      chrome.moveTo(cx - 62, cy + 18);
      chrome.lineTo(cx - 62, cy + 26);
      chrome.moveTo(cx + 62, cy + 18);
      chrome.lineTo(cx + 62, cy + 26);
    } else {
      // Mid-Side (owner 2026-08-05): though truly COINCIDENT, draw the two
      // capsules SEPARATED VERTICALLY so all three pickup areas read clearly —
      // the forward CARDIOID (mid) above, and the sideways FIGURE-8 (side) with
      // its two lobes below it. The tighter field falloff keeps them distinct.
      const midY = cy - 22;
      const sideY = cy + 26;
      caps.push(
        { x: cx, y: midY, angDeg: 0, ...CARD },
        { x: cx, y: sideY, angDeg: 90, a: 0, b: 1 },
      );
      wedge(cx, midY, 0, 80);
      lobes.push({ x: cx - 24, y: sideY, r: 18 }, { x: cx + 24, y: sideY, r: 18 });
      // The side (figure-8) element: a small horizontal capsule at its own spot.
      chrome.addRRect(Skia.RRectXY(Skia.XYWHRect(cx - 14, sideY - 4, 28, 8), 4, 4));
    }
    // Mic bodies to draw (MS draws only the mid capsule as a pencil mic).
    const mics = tech === 'ms' ? [caps[0]] : caps;
    return { caps, mics, wedges, chrome: chrome.build(), lobes, R };
  }, [cx, cy, h, tech]);

  // ── PICKUP FIELD radiating from the PAIR (owner 2026-07-29) ───────────────
  // Same machinery as every other heat map in this file: the two capsules'
  // first-order polar gains × 1/d, summed for the technique's actual geometry,
  // quantized into ≤32 jet buckets, run-length merged per row, memoized.
  // ILLUSTRATIVE — a conceptual pickup field, never a measured response.
  const field = useMemo(() => {
    const bucketPaths: SkPathT[] = Array.from({ length: JET_BUCKET_COUNT }, () => Skia.Path.Make());
    const COLS = 160;
    const ROWS = 120;
    const cw = w / COLS;
    const ch = (h - fieldY0) / ROWS;
    // Tighter reference distance (owner 2026-08-05): the old h*0.3 spread each
    // capsule's loud zone across most of the canvas so the patterns blurred
    // together. Pulling it in concentrates the red near each mic, so the
    // individual pickup areas stay distinct on this small screen.
    const refD = h * 0.17;
    const src = layout.caps.map((c) => {
      const th = (c.angDeg * Math.PI) / 180;
      return { x: c.x, y: c.y, ax: Math.sin(th), ay: -Math.cos(th), a: c.a, b: c.b };
    });
    for (let r = 0; r < ROWS; r++) {
      const py = fieldY0 + (r + 0.5) * ch;
      addFieldRow(bucketPaths, COLS, 0, fieldY0 + r * ch, cw, ch, (c) => {
        const px = (c + 0.5) * cw;
        let lvl = 0;
        for (let k = 0; k < src.length; k++) {
          const s = src[k];
          const vx = px - s.x;
          const vy = py - s.y;
          let d = Math.sqrt(vx * vx + vy * vy);
          if (d < 12) d = 12;
          const cosT = (vx * s.ax + vy * s.ay) / d;
          // θ from THIS capsule's front axis → the same |A + B·cosθ| family.
          lvl += Math.abs(s.a + s.b * (cosT < -1 ? -1 : cosT > 1 ? 1 : cosT)) * (refD / d);
        }
        return Math.round(fieldT(lvl) * (JET_BUCKET_COUNT - 1));
      });
    }
    return bucketPaths;
  }, [w, h, fieldY0, layout.caps]);

  const deck = useMemo(() => {
    const board = Skia.PathBuilder.Make();
    board.addRect(Skia.XYWHRect(0, 0, w, DECK_H));
    const lip = Skia.PathBuilder.Make();
    lip.addRect(Skia.XYWHRect(0, DECK_H, w, LIP_H));
    const planks = Skia.PathBuilder.Make();
    for (let i = 1; i < 8; i++) {
      planks.moveTo((i / 8) * w, 2);
      planks.lineTo((i / 8) * w, DECK_H - 1);
    }
    const shadow = Skia.PathBuilder.Make();
    shadow.addRect(Skia.XYWHRect(0, DECK_H + LIP_H, w, 9));
    return { board: board.build(), lip: lip.build(), planks: planks.build(), shadow: shadow.build() };
  }, [w]);
  // Performers on the deck, seen from ABOVE (this is a plan): the owner's
  // ABOVE head icon, facing down the screen toward the pair (head fix
  // 2026-10-08 — a lone head marker, never a bust).
  const performers = [0.3, 0.5, 0.7].map((fx) => w * fx);

  return (
    <Canvas style={{ width, height, backgroundColor: BG }}>
     <Group transform={[{ scale: ts }]}>
      {/* Conceptual pickup FIELD from the pair — ≤32 quantized jet buckets. */}
      {field.map((p, i) => (
        <Path key={i} path={p} color={JET_BUCKETS[i]} opacity={0.92} />
      ))}
      {/* THE STAGE: a lit deck, a defined front lip, and a cast shadow — a
          different value from the field, so it reads instantly. */}
      <Path path={deck.shadow}>
        <LinearGradient
          start={vec(0, DECK_H + LIP_H)}
          end={vec(0, DECK_H + LIP_H + 9)}
          colors={['rgba(0,0,0,0.62)', 'rgba(0,0,0,0)']}
        />
      </Path>
      <Path path={deck.board}>
        <LinearGradient start={vec(0, 0)} end={vec(0, DECK_H)} colors={['#3b4252', '#232833']} />
      </Path>
      <Path path={deck.planks} color="#161a22" style="stroke" strokeWidth={1} opacity={0.5} />
      {/* Performers, in the same line-art language as the head icons. */}
      {performers.map((px) => (
        <HeadIcon key={px} view="above" x={px} y={DECK_H / 2} size={20} plate minStroke={1.3} />
      ))}
      <Path path={deck.lip}>
        <LinearGradient
          start={vec(0, DECK_H)}
          end={vec(0, DECK_H + LIP_H)}
          colors={['#6d778f', '#3a4152']}
        />
      </Path>
      <SkLine p1={{ x: 0, y: DECK_H }} p2={{ x: w, y: DECK_H }} color="#9aa4bb" strokeWidth={1.2} />
      <SkLine
        p1={{ x: 0, y: DECK_H + LIP_H }}
        p2={{ x: w, y: DECK_H + LIP_H }}
        color="#11131a"
        strokeWidth={1.4}
      />
      {/* Nominal acceptance angle: a thin edge cue over the field. */}
      {layout.wedges.map((wd, i) => (
        <Path key={`s${i}`} path={wd} color={WAVE} style="stroke" strokeWidth={1.1} opacity={0.45} />
      ))}
      {/* Mid-Side fig-8 lobes. */}
      {layout.lobes.map((lb, i) => (
        <Circle
          key={`l${i}`}
          cx={lb.x}
          cy={lb.y}
          r={lb.r}
          color={ACCENT_BLUE}
          style="stroke"
          strokeWidth={1.2}
          opacity={0.55}
        />
      ))}
      <Path path={layout.chrome} color={CONE} style="stroke" strokeWidth={2} />
      {layout.mics.map((m, i) => (
        <PencilMic key={i} x={m.x} y={m.y} angleDeg={m.angDeg} scale={1.1} />
      ))}
      <Vignette w={w} h={h} />
     </Group>
    </Canvas>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 8 · Hand placement — mic · polar · response, synchronized (the cupping star)

// ── Grip-zone geometry (owner defect ruling 2026-07-29) ─────────────────────
// The zone thresholds below are DERIVED from the drawn geometry, not chosen,
// so every zone label is true by construction. All values are canvas px in
// HandPlacementView's fixed 216-px-tall panel.
//
//   MIC — properly proportioned handheld (was ~5.6× its grille diameter):
//     grille radius        GRIP_GR      = 15   → grille DIAMETER 30
//     body length          GRIP_LEN     = 70
//     total drawn length   1.72·GR + LEN = 95.8 ≈ 3.20 × 30  ✅ SM58-class
//     grille ball centre   GRIP_GRILLE_Y = 73   (apex at 58, panel-centred)
//     grille RIM (the grille/body joint, where the knurled ring sits)
//                          GRIP_RIM_Y   = 73 + 15·0.72 = 83.8
//     tail end             GRIP_BOT_Y   = 83.8 + 70    = 153.8
//
//   HAND — the canonical hand at GRIP_HAND_S = 1.11:
//     silhouette height    HAND_H·s = 36.5 · 1.11 = 40.5 px
//                          = 58 % of the 70-px body  ✅ (a real hand spans
//                            most of the handle)
//     top edge   handTop(yC) = yC + HAND_TOP·s = yC − 19.43
//     bottom edge handBot(yC) = yC + HAND_BOT·s = yC + 21.09
//
//   TRAVEL — pos01 0…1 moves the grip centre yC linearly between two real
//   physical end states:
//     pos01 = 0 → the hand RESTS ON THE TAIL:  handBot = GRIP_BOT_Y − 2
//                 ⇒ yC_LOW = 153.8 − 2 − 21.09 = 130.71
//     pos01 = 1 → the hand is CENTRED ON THE GRILLE BALL: yC_TOP = 73
//     yC(p) = 130.71 − 57.71·p
//
//   CLEARANCE — the gap between the top of the hand and the grille rim:
//     clearance(p) = handTop(p) − GRIP_RIM_Y = 27.48 − 57.71·p
//     clearance(0) = 27.48 px  (all the slack a 58 %-coverage hand has)
//
//   ZONES, each an actual geometric event:
//     LOW HANDLE  clearance > 13.74 (more than HALF the slack left)
//                 ⇒ p < 0.238  →  GRIP_P_CORRECT = 0.24
//     CORRECT     0 < clearance ≤ 13.74 — the hand is FULLY on the body with
//                 its TOP EDGE just below the rim, touching nothing
//                 ⇒ 0.24 ≤ p < 0.476  →  GRIP_P_RIM = 0.48
//     PARTIAL CUP clearance ≤ 0 — the top of the hand has REACHED the rim and
//                 fingertips now overlap the grille ball
//                 ⇒ 0.48 ≤ p < 0.813  →  GRIP_P_FULL = 0.81
//     FULL CUP    the grip CENTRE is at/above the rim (yC ≤ 83.8) — the hand
//                 mass is around the ball
//                 ⇒ p ≥ 0.81
//
//   Sanity (the check the old numbers failed):
//     p = 0.35 (the default) → yC = 110.5, handTop = 91.1 = 7.3 px BELOW the
//     rim on a 70-px body — i.e. genuinely "just below the grille". The old
//     scheme put its "CORRECT" hand 102 px below the rim.
export const GRIP_GR = 15;
export const GRIP_LEN = 70;
export const GRIP_GRILLE_Y = 73;
export const GRIP_RIM_Y = GRIP_GRILLE_Y + GRIP_GR * 0.72;
export const GRIP_BOT_Y = GRIP_RIM_Y + GRIP_LEN;
/** Hand scale: cover 58 % of the body (0.58 · 70 / 36.5 ≈ 1.11). */
export const GRIP_HAND_S = (0.58 * GRIP_LEN) / HAND_H;
const GRIP_YC_LOW = GRIP_BOT_Y - 2 - HAND_BOT * GRIP_HAND_S;
const GRIP_YC_TOP = GRIP_GRILLE_Y;
/** pos01 → grip-centre y in the hand panel (the single source of truth). */
export function gripCentreY(pos01: number): number {
  const t = Math.max(0, Math.min(1, pos01));
  return GRIP_YC_LOW + t * (GRIP_YC_TOP - GRIP_YC_LOW);
}
/** LOW HANDLE → CORRECT: half the available clearance is used up. */
export const GRIP_P_CORRECT = 0.24;
/** CORRECT → PARTIAL CUP: the hand's TOP EDGE reaches the grille rim. */
export const GRIP_P_RIM = 0.48;
/** PARTIAL → FULL CUP: the grip CENTRE reaches the rim (hand around the ball). */
export const GRIP_P_FULL = 0.81;
/** The default/showcase grip — centred in the CORRECT band. */
export const GRIP_P_DEFAULT = 0.35;

/** Morph params for a hand at pos01 (0 = bottom of the handle … 1 = full
 *  cup over the grille). SEMANTICS UNCHANGED — only the interference ONSET
 *  moved: acoustic collapse now begins at GRIP_P_RIM, i.e. exactly when the
 *  drawn hand geometrically reaches the grille rim, so the physics and the
 *  picture agree (defect ruling 2026-07-29). `sever` still runs 0 → 1 from
 *  that onset to a full cup, and drives the same pattern/response laws. */
export function cupMorph(pos01: number): { a: number; b: number; ripple: number; sever: number } {
  const t = Math.max(0, Math.min(1, pos01));
  const c = Math.max(0, (t - GRIP_P_RIM) / (1 - GRIP_P_RIM)); // onset AT the rim
  const b = 0.5 - 0.45 * c; // cardioid → omni-ish
  const a = 1 - b;
  // Irregularity peaks at the PARTIAL cup, settles as the cup completes.
  const ripple = 0.2 * Math.sin(Math.PI * Math.min(1, c * 1.35));
  return { a, b, ripple, sever: c };
}

/** Illustrative cupped-mic response: flat → peaks/dips as ports block. */
export function cupResponseDb(f: number, pos01: number): number {
  const { sever } = cupMorph(pos01);
  if (sever <= 0) return 0;
  const g = (fc: number, oct: number) => Math.exp(-Math.pow(Math.log2(f / fc) / oct, 2));
  return sever * (7 * g(900, 0.7) - 8 * g(3000, 0.6) + 6 * g(5500, 0.5) - 4 * g(12000, 0.8));
}

export function HandPlacementView({
  width,
  pos01,
  scale,
}: {
  width: number;
  /** The panel is a FIXED 216-pt drawing. `scale` paints it that many times
   *  larger (canvas width × 216·scale, laid out width ÷ scale wide): the host
   *  fits it to a short glass, and FULL SCREEN grows it with the step (hard
   *  rule D35). The drag maps through the same number. Default:
   *  StageTextScale. */
  scale?: number;
  /** 0 = hand resting on the TAIL of the handle … 1 = hand centred on the
   *  grille ball. Zone thresholds are DERIVED from the drawn geometry — see
   *  the grip-zone block above: <GRIP_P_CORRECT low handle (neutral) ·
   *  <GRIP_P_RIM correct, hand's top edge just below the rim (green) ·
   *  <GRIP_P_FULL partial cup, fingers overlapping the rim (orange) ·
   *  ≥GRIP_P_FULL full cup (red). */
  pos01: number;
}) {
  const ts = useStageTextScale();
  const s = scale ?? ts;
  const w = width / s;
  const h = 216;
  const micX = w * 0.17;
  const { a, b, ripple } = cupMorph(pos01);
  const grilleY = GRIP_GRILLE_Y;

  // Panel 1 — the hand rides the handle. yC comes from gripCentreY(), the
  // single source of truth the zone thresholds were solved against.
  const yC = gripCentreY(pos01);
  // The forearm leaves panel 1 through the divider (where it is clipped),
  // never through the canvas bottom, which can sit above the glass bottom:
  // steepen it only as far as the hand's height needs (26°…60°, inside the
  // ≤ 70° wrist rule).
  const wristX = micX + 15.5 * GRIP_HAND_S;
  const wristY = yC + 21 * GRIP_HAND_S;
  const armDeg = Math.max(
    26,
    Math.min(60, (Math.atan2(w * 0.34 - wristX + 22, Math.max(1, h - wristY - 18)) * 180) / Math.PI),
  );
  const cupArc = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    if (pos01 >= GRIP_P_FULL) {
      const r = GRIP_GR + 6;
      p.addArc({ x: micX - r, y: grilleY - r, width: 2 * r, height: 2 * r }, 200, 140);
    }
    return p.build();
  }, [micX, grilleY, pos01]);

  // Panel 2 — the polar pattern (top right). pR sized so gain+ripple (≤1.2)
  // never clips the canvas top.
  const pcx = w * 0.63;
  const pcy = h * 0.28;
  const pR = h * 0.22;
  const polar = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (let i = 0; i <= 150; i++) {
      const th = (i / 150) * 2 * Math.PI;
      // Cupping distortion (owner 2026-08-05 correctness pass): the previous
      // ripple·cos(3θ) drew an unnatural 3-petal "flower". Real cupping fills
      // the REAR null and pinches the sides, so weight the irregularity to the
      // rear hemisphere — the pattern stays a recognizable cardioid collapsing
      // toward omni, not a decorative shape.
      const rear = 0.5 - 0.5 * Math.cos(th); // 0 front → 1 rear
      const bump = ripple * Math.cos(2 * th) * rear;
      const r = pR * Math.max(0.04, polarGain(a, b, th) + bump);
      const x = pcx + r * Math.sin(th);
      const y = pcy - r * Math.cos(th);
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    p.close();
    return p.build();
  }, [pcx, pcy, pR, a, b, ripple]);
  const polarRef = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (let i = 0; i <= 120; i++) {
      const th = (i / 120) * 2 * Math.PI;
      const r = pR * polarGain(0.5, 0.5, th);
      const x = pcx + r * Math.sin(th);
      const y = pcy - r * Math.cos(th);
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    p.close();
    return p.build();
  }, [pcx, pcy, pR]);

  // Panel 3 — the response curve (bottom right).
  const ry0 = h * 0.58;
  const rh = h * 0.36;
  const rx0 = w * 0.38;
  const rw = w * 0.58;
  const { resp, respUnder } = useMemo(() => {
    const c = Skia.PathBuilder.Make();
    const u = Skia.PathBuilder.Make();
    const N = 90;
    for (let i = 0; i <= N; i++) {
      const f = 40 * Math.pow(400, i / N); // 40 Hz … 16 kHz
      const db = cupResponseDb(f, pos01);
      const y = ry0 + rh / 2 - (db / 10) * (rh / 2.4);
      const x = rx0 + (i / N) * rw;
      if (i === 0) {
        c.moveTo(x, y);
        u.moveTo(x, y);
      } else {
        c.lineTo(x, y);
        u.lineTo(x, y);
      }
    }
    u.lineTo(rx0 + rw, ry0 + rh);
    u.lineTo(rx0, ry0 + rh);
    u.close();
    return { resp: c.build(), respUnder: u.build() };
  }, [rx0, rw, ry0, rh, pos01]);

  // Zone tints use the DERIVED thresholds (same numbers as zoneAt() in the
  // host screen): low handle = neutral blue · top edge just below the rim =
  // the CORRECT green zone · fingers overlapping the rim = orange partial
  // cup · hand around the ball = red full cup.
  const zoneTint =
    pos01 < GRIP_P_CORRECT
      ? ACCENT_BLUE
      : pos01 < GRIP_P_RIM
        ? ACCENT_GREEN
        : pos01 < GRIP_P_FULL
          ? ACCENT_ORANGE
          : ACCENT_RED;
  const liveColor = pos01 < GRIP_P_RIM ? WAVE : pos01 < GRIP_P_FULL ? ACCENT_ORANGE : ACCENT_RED;

  return (
    <Canvas style={{ width, height: h * s, backgroundColor: BG }}>
     <Group transform={[{ scale: s }]}>
      {/* Panel frames. */}
      <SkLine p1={{ x: w * 0.34, y: 8 }} p2={{ x: w * 0.34, y: h - 8 }} color={GHOST} strokeWidth={1.4} />
      <SkLine p1={{ x: w * 0.36, y: h * 0.53 }} p2={{ x: w - 6, y: h * 0.53 }} color={GHOST} strokeWidth={1.4} />
      {/* 1 · The mic and the gripping hand — palm BEHIND the body, fingers
          wrapping in front. */}
      {/* Clipped to panel 1 so the forearm runs out under the divider
          instead of across the response graph. */}
      <Group clip={{ x: 0, y: 0, width: w * 0.34 - 1.5, height: h }}>
        <GripHand x={micX} y={yC} scale={GRIP_HAND_S} tint={zoneTint} armDeg={armDeg} layer="back" />
        <HandheldMic x={micX} y={grilleY} angleDeg={0} grilleR={GRIP_GR} bodyLen={GRIP_LEN} />
        <GripHand x={micX} y={yC} scale={GRIP_HAND_S} tint={zoneTint} armDeg={armDeg} layer="front" />
        <GlowStroke path={cupArc} color={ACCENT_RED} width={5} opacity={0.9} />
      </Group>
      {/* 2 · Polar: intended (ghost) vs current, gradient-filled. */}
      <Path path={polarRef} color={GHOST} style="stroke" strokeWidth={1.6} />
      <Path path={polar}>
        <RadialGradient c={vec(pcx, pcy)} r={pR * 1.2} colors={[withAlpha(liveColor, 0.24), withAlpha(liveColor, 0.02)]} />
      </Path>
      <GlowStroke path={polar} color={liveColor} width={2.2} />
      {/* The mic at the plot's centre, front (grille) up — the pattern is
          ITS sensitivity map (round 3: the panel had no mic at all). */}
      <HandheldMic x={pcx} y={pcy} angleDeg={0} grilleR={4.2} bodyLen={15} />
      {/* 3 · Response: reference zero + current with underfill. */}
      <SkLine p1={{ x: rx0, y: ry0 + rh / 2 }} p2={{ x: rx0 + rw, y: ry0 + rh / 2 }} color={GRID} strokeWidth={1.2} />
      <Path path={respUnder}>
        <LinearGradient start={vec(0, ry0)} end={vec(0, ry0 + rh)} colors={[withAlpha(liveColor, 0.2), withAlpha(liveColor, 0.02)]} />
      </Path>
      <GlowStroke path={resp} color={liveColor} width={2.2} />
     </Group>
    </Canvas>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 8b · Why it happens — the pressure-gradient cutaway

export function MicCutawayView({
  phase,
  width,
  height = 150,
  blocked,
}: {
  phase: SharedValue<number>;
  width: number;
  height?: number;
  blocked: boolean;
}) {
  const w = width;
  const h = height;
  const cx = w / 2;
  const capY = 44;

  const shellPath = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.addRRect(Skia.RRectXY(Skia.XYWHRect(cx - 46, capY - 26, 92, 62), 14, 14));
    return p.build();
  }, [cx, capY]);

  const innards = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    // Rear ports (the slots that make it directional).
    for (const dx of [-38, 38]) {
      p.addRRect(Skia.RRectXY(Skia.XYWHRect(cx + dx - 2, capY + 14, 4, 14), 2, 2));
    }
    // Internal acoustic path hint.
    p.moveTo(cx - 34, capY + 20);
    p.lineTo(cx - 8, capY - 4);
    p.moveTo(cx + 34, capY + 20);
    p.lineTo(cx + 8, capY - 4);
    return p.build();
  }, [cx, capY]);

  const diaphragm = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(cx - 26, capY - 8);
    p.lineTo(cx + 26, capY - 8);
    return p.build();
  }, [cx, capY]);

  // The cupping hand (blocked state) is THE canonical hand — same builder,
  // same silhouette as the grip panel and the mistake gallery. It is only
  // POSITIONED differently: rotated +90° so the fingers reach UP and wrap
  // over the capsule and the rear ports, and scaled to the cutaway shell.
  // (No bespoke crescent/pad drawing exists in this file any more.)
  // Scaled so the finger block spans the 92-px shell (±32 px) and the
  // fingertips reach past the diaphragm, while the palm covers the rear
  // ports at cx ± 38 — i.e. the hand really is over everything that makes
  // the mic directional.
  const CUP_S = 2.9;
  const cupY = capY + 24;

  // Animated entries: FRONT always arrives; REAR arrives only when open.
  const arrows = useDerivedValue(() => {
    const ph = phase.value;
    const f = (ph / (2 * Math.PI)) % 1;
    const p = Skia.PathBuilder.Make();
    // Front path: from above, down to the diaphragm.
    const fy = 6 + f * (capY - 22);
    p.addCircle(cx - 12, fy, 2.4);
    p.addCircle(cx + 12, fy + 4, 2.4);
    if (!blocked) {
      // Rear paths: up into the side ports.
      const ry = h - 10 - f * (h - 10 - (capY + 28));
      p.addCircle(cx - 38, ry, 2.4);
      p.addCircle(cx + 38, ry, 2.4);
    }
    return p.build();
  }, [phase, cx, capY, h, blocked]);

  const dotColor = blocked ? ACCENT_YELLOW : ACCENT_GREEN;
  return (
    <Canvas style={{ width: w, height: h, backgroundColor: BG }}>
      {/* Problem glow behind the cupping hand. */}
      {blocked ? (
        <Circle cx={cx} cy={capY + 10} r={54} color={ACCENT_RED} opacity={0.18}>
          <BlurMask blur={22} style="normal" />
        </Circle>
      ) : null}
      {/* Palm mass BEHIND the mic (same two-pass layering as every hand). */}
      {blocked ? <GripHand x={cx} y={cupY} scale={CUP_S} angleDeg={90} tint={ACCENT_RED} layer="back" /> : null}
      {/* Cutaway housing with a metal-form gradient. */}
      <Path path={shellPath}>
        <LinearGradient
          start={vec(cx - 46, capY - 26)}
          end={vec(cx + 46, capY + 36)}
          colors={['#33353e', '#191a20']}
        />
      </Path>
      <Path path={shellPath} color="#565a66" style="stroke" strokeWidth={1.8} />
      <Path path={innards} color={CONE} style="stroke" strokeWidth={1.8} opacity={0.85} />
      {/* Diaphragm: the live element, softly glowing. */}
      <GlowStroke path={diaphragm} color={WAVE} width={2.6} />
      <Path path={arrows} color={dotColor} opacity={0.4}>
        <BlurMask blur={3.5} style="normal" />
      </Path>
      <Path path={arrows} color={dotColor} />
      {/* Fingers wrapping IN FRONT of the housing, over the front entry and
          the rear ports — the canonical hand, red-tinted for the problem. */}
      {blocked ? <GripHand x={cx} y={cupY} scale={CUP_S} angleDeg={90} tint={ACCENT_RED} layer="front" /> : null}
      <Vignette w={w} h={h} />
    </Canvas>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 9 · Common handheld mistakes — mini illustrations for the gallery

export type MistakeKind = 'correct' | 'grille' | 'cup' | 'away' | 'far' | 'switch' | 'antenna';

// Gallery mic, same 3.2 : 1 total-length-to-grille-DIAMETER ratio as every
// other mic in this file: 1.72·8 + 37 = 50.8 ≈ 3.18 × 16.
const MIST_GR = 8;
const MIST_LEN = 37;
// Hand covering the same 58 % of the body as the grip panel.
const MIST_HAND_S = (0.58 * MIST_LEN) / HAND_H;

export function MistakeIllustration({
  width,
  height = 110,
  kind,
}: {
  width: number;
  height?: number;
  kind: MistakeKind;
}) {
  const w = width;
  const h = height;
  const cx = w / 2;

  const layout = useMemo(() => {
    // Mic anchor + angle per kind (same geometry family as the original).
    const micAt = (x: number, y: number, angDeg: number) => {
      const th = (angDeg * Math.PI) / 180;
      const dx = Math.sin(th);
      const dy = -Math.cos(th);
      return { gx: x + dx * 22, gy: y + dy * 22, ang: angDeg, x, y, dx, dy };
    };
    const far = kind === 'far';
    // TRUE proportion (owner 2026-07-29): the head is ~73 px crown→chin
    // against the 50.8-px mic, so the mouth is dropped to y ≈ 62 and the
    // cranium/back of the skull deliberately crop off the top-left — the
    // acoustically relevant mouth/nose region stays fully in view.
    const head = far ? { x: cx - 68, y: 60 } : { x: cx - 50, y: 62 };
    const mic = far
      ? micAt(cx + 42, 78, -30)
      : kind === 'away'
        ? micAt(cx + 10, 62, 55)
        : micAt(cx + 6, 66, -35);
    // Hand position along the mic axis, in the SAME units micAt() uses
    // (u = distance toward the grille from the anchor; grille sits at u=22).
    // With MIST_GR 8 / MIST_LEN 37 the body occupies u ∈ [−20.8, +16.2] and
    // the hand (scale MIST_HAND_S) reaches 17.5·s ≈ 10.3 above / 19·s ≈ 11.2
    // below its centre — so, by the same geometry as the grip panel:
    //   correct  → top edge ~4 px below the rim (u = 16.2)      → u_c = +2
    //   grille/cup → hand centred on the grille ball            → u_c = +22
    //   antenna  → hand bottom resting on the tail (u = −20.8)  → u_c = −8
    //   neutral  → mid-handle                                   → u_c = −3
    const atGrille = kind === 'grille' || kind === 'cup';
    const handF = atGrille ? 22 : kind === 'antenna' ? -8 : kind === 'correct' ? 2 : -3;
    const hand = { x: mic.x + mic.dx * handF, y: mic.y + mic.dy * handF };
    const extras = Skia.PathBuilder.Make();
    if (kind === 'cup') {
      extras.addArc({ x: mic.gx - 13, y: mic.gy - 13, width: 26, height: 26 }, 160, 220);
    }
    if (far) {
      // The gulf between mouth and mic: fading dots.
      for (let i = 1; i <= 5; i++) {
        const t = i / 6;
        extras.addCircle(head.x + 26 + t * (mic.gx - head.x - 36), head.y + t * (mic.gy - head.y), 1.6);
      }
    }
    if (kind === 'antenna') {
      // Antenna stub past the base of the body (the tail sits at u = −20.8).
      extras.moveTo(mic.x - mic.dx * 21, mic.y - mic.dy * 21);
      extras.lineTo(mic.x - mic.dx * 33, mic.y - mic.dy * 33);
    }
    const alert = Skia.PathBuilder.Make();
    if (kind === 'switch') {
      // The mute switch on the body, under the hand's reach.
      alert.addRRect(Skia.RRectXY(Skia.XYWHRect(mic.x - mic.dx * 4 - 5, mic.y - mic.dy * 4 - 4, 10, 8), 2.5, 2.5));
    }
    const badHand = kind === 'grille' || kind === 'cup' || kind === 'antenna';
    // The arm runs from the hand toward the TALKER's shoulder (below the
    // head, off the bottom of the card), never away from the body (round 3:
    // "the hand floats beside the head"). Solve the forearm angle in the
    // hand's local frame and mirror the hand when the shoulder is on its −x
    // side; clamp inside the ≤ 70° wrist rule.
    const sh = { x: head.x + 14, y: h + 70 };
    const vx = sh.x - hand.x;
    const vy = sh.y - hand.y;
    const th = (mic.ang * Math.PI) / 180;
    const lx = vx * Math.cos(th) + vy * Math.sin(th);
    const ly = -vx * Math.sin(th) + vy * Math.cos(th);
    const mirror = lx < 0;
    const armDeg = Math.max(10, Math.min(70, (Math.atan2(Math.abs(lx), ly) * 180) / Math.PI));
    return { head, mic, hand, extras: extras.build(), alert: alert.build(), badHand, mirror, armDeg };
  }, [cx, h, kind]);

  const good = kind === 'correct';
  const outline = good ? ACCENT_GREEN : CONE;
  return (
    <Canvas style={{ width: w, height: h, backgroundColor: BG }}>
      <Floor w={w} y={h - 8} h={8} />
      <ProfileHead
        x={layout.head.x}
        y={layout.head.y}
        angleRad={0}
        scale={headScaleForMic(MIST_GR, MIST_LEN)}
        tint={outline}
        glow={good}
        speaking
      />
      <Path path={layout.extras} color={PARTICLE} style="stroke" strokeWidth={1.6} opacity={0.6} />
      {/* Hand wraps the mic: palm behind the body, fingers in front. */}
      <GripHand
        x={layout.hand.x}
        y={layout.hand.y}
        scale={MIST_HAND_S}
        angleDeg={layout.mic.ang}
        tint={layout.badHand ? ACCENT_RED : good ? ACCENT_GREEN : ACCENT_BLUE}
        armDeg={layout.armDeg}
        mirror={layout.mirror}
        layer="back"
      />
      <HandheldMic x={layout.mic.gx} y={layout.mic.gy} angleDeg={layout.mic.ang} grilleR={MIST_GR} bodyLen={MIST_LEN} />
      <GripHand
        x={layout.hand.x}
        y={layout.hand.y}
        scale={MIST_HAND_S}
        angleDeg={layout.mic.ang}
        tint={layout.badHand ? ACCENT_RED : good ? ACCENT_GREEN : ACCENT_BLUE}
        armDeg={layout.armDeg}
        mirror={layout.mirror}
        layer="front"
      />
      <GlowStroke path={layout.alert} color={ACCENT_RED} width={2} opacity={0.95} />
      <Vignette w={w} h={h} />
    </Canvas>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SPEAKER LAB · Top view — coverage map (CONCEPTUAL, never an SPL prediction)

export const DISPERSIONS: { key: string; label: string; hDeg: number; vDeg: number }[] = [
  { key: '60x40', label: '60° × 40°', hDeg: 60, vDeg: 40 },
  { key: '90x60', label: '90° × 60°', hDeg: 90, vDeg: 60 },
  { key: '100x100', label: '100° × 100°', hDeg: 100, vDeg: 100 },
  { key: '120x60', label: '120° × 60°', hDeg: 120, vDeg: 60 },
];

export type CoverageClass = 'red' | 'green' | 'yellow' | 'gray';

// ── Heat-map colormap (owner 2026-08-02: the app-wide amplitude ramp) ────────
// red = loud → blue = quiet (levelColor heatColor), quantized to 32 buckets so
// each map renders as ~32 Skia paths. Unified with every meter/waveform and the
// other labs' heat maps so "red = loud" transfers between labs.

/** Heat-map colormap: t01 ∈ [0,1] (0 = quiet, 1 = loud). Kept named jetColor for
 *  the screens/legends that import it. */
export function jetColor(t01: number): string {
  return heatColor(t01);
}

const JET_BUCKET_COUNT = 32;
const JET_BUCKETS: string[] = Array.from({ length: JET_BUCKET_COUNT }, (_, i) =>
  jetColor(i / (JET_BUCKET_COUNT - 1)),
);

// The level model lives in coverageModel.ts (pure, tested in node).
export { coverageT, dirGain, smoothEdge, topLevelSmooth, sideLevelSmooth } from './coverageModel';

// ── Wavefront rings — physically faithful concentric propagation ─────────────
// Each active source radiates CONCENTRIC circular wavefronts from the cabinet,
// all expanding at ONE constant speed and spaced by a constant wavelength, so
// the pattern is a moving train of equally-spaced rings — real propagation, not
// a single sweeping arc. Amplitude is DIRECTIONAL: every ring is drawn only
// across the cabinet's aimed dispersion wedge, with a brighter core along the
// axis, so energy fades toward and behind the pattern edges. The rings render
// with an ADDITIVE ('plus') blend, so where two sources' wavefronts cross they
// visibly REINFORCE — the "overlap = hot ridge / comb" lesson. Each ring is one
// component whose radius is r = ((f + i)/RINGS)·maxR: as f sweeps 0→1 the whole
// multiset of radii is continuous, and each ring's opacity fades to zero at
// birth (r→0) and death (r→maxR), so the train never pops. Per-frame work is
// worklet-safe (useDerivedValue); node count is fixed at RINGS × 2 paths.

type RingCenter = { x: number; y: number; dirDeg: number; maxR: number; spreadDeg?: number };

const RINGS_PER_SRC = 5;

/** One wavefront ring (index i of the constant-wavelength train), summed across
 *  every active source; additive so crossings reinforce. */
function WaveRing({
  phase,
  centers,
  spreadDeg,
  i,
}: {
  phase: SharedValue<number>;
  centers: RingCenter[];
  spreadDeg: number;
  i: number;
}) {
  const path = useDerivedValue(() => {
    const f = (phase.value / (2 * Math.PI)) % 1;
    const p = Skia.PathBuilder.Make();
    for (let ci = 0; ci < centers.length; ci++) {
      const c = centers[ci];
      const r = ((f + i) / RINGS_PER_SRC) * c.maxR;
      if (r < 3 || r > c.maxR) continue;
      const spread = c.spreadDeg ?? spreadDeg;
      const box = { x: c.x - r, y: c.y - r, width: 2 * r, height: 2 * r };
      // Wide dim wavefront across the whole wedge…
      p.addArc(box, c.dirDeg - spread / 2, spread);
      // …plus a brighter core along the axis (additive → hotter centre).
      p.addArc(box, c.dirDeg - spread / 4, spread / 2);
    }
    return p.build();
  }, [phase, centers, spreadDeg, i]);
  const lineOp = useDerivedValue(() => {
    const f = (phase.value / (2 * Math.PI)) % 1;
    const u = (f + i) / RINGS_PER_SRC; // radius fraction 0→1
    const fadeIn = Math.min(1, u / 0.14);
    const fadeOut = (1 - u) * (1 - u);
    return 0.42 * fadeIn * fadeOut;
  }, [phase, i]);
  const glowOp = useDerivedValue(() => {
    const f = (phase.value / (2 * Math.PI)) % 1;
    const u = (f + i) / RINGS_PER_SRC;
    const fadeIn = Math.min(1, u / 0.14);
    const fadeOut = (1 - u) * (1 - u);
    return 0.2 * fadeIn * fadeOut;
  }, [phase, i]);
  return (
    <>
      <Path path={path} color="#bcd4ff" style="stroke" strokeWidth={3.4} opacity={glowOp} blendMode="plus">
        <BlurMask blur={4} style="normal" />
      </Path>
      <Path path={path} color="#e6f0ff" style="stroke" strokeWidth={1.2} opacity={lineOp} blendMode="plus" />
    </>
  );
}

function WavefrontRings({
  phase,
  centers,
  spreadDeg,
}: {
  phase: SharedValue<number>;
  centers: RingCenter[];
  spreadDeg: number;
}) {
  return (
    <>
      {Array.from({ length: RINGS_PER_SRC }, (_, i) => (
        <WaveRing key={i} phase={phase} centers={centers} spreadDeg={spreadDeg} i={i} />
      ))}
    </>
  );
}

export function classifyCoverage(lvl: number): CoverageClass {
  if (lvl >= 1.7) return 'red';
  if (lvl >= 0.5) return 'green';
  if (lvl >= 0.26) return 'yellow';
  return 'gray';
}

/** Top-view (PLAN) PA cabinet — art pass 2026-10-10. A two-way 12-inch top
 *  is 380 mm wide at the baffle, ~250 mm at the back and 370 mm deep (the
 *  trapezoid lets boxes splay side by side): front half-width 11.5 s, back
 *  7.6 s, depth 22 s keep those ratios. From above you see the lid and the
 *  front grille's top edge — never the horn or the woofer, which face
 *  forward. Local coords: front face toward +y, origin at the front face. */
function CabinetTop({
  x,
  y,
  aimDeg,
  small,
  scale = 1,
  tint,
  ring,
}: {
  x: number;
  y: number;
  aimDeg: number;
  small?: boolean;
  scale?: number;
  /** Identity outline (owner 2026-08-31): speaker 2 = blue, fills = green —
   *  matches the dock slider's tint so slider ↔ cabinet read as one thing. */
  tint?: string;
  /** The box the sliders move now (owner 2026-11-15, "build waves 1 thru 3",
   *  D62 item SPK-03): a still ring in the slider's own color around it. */
  ring?: string;
}) {
  const s = (small ? 0.62 : 1) * scale;
  const { path, grille, lid, ringPath } = useMemo(() => {
    const bw = 7.6 * s; // back half-width (250 mm)
    const fw = 11.5 * s; // front half-width (380 mm)
    const d = 22 * s; // depth (370 mm)
    const p = Skia.PathBuilder.Make();
    p.moveTo(-bw, -d);
    p.lineTo(bw, -d);
    p.lineTo(fw, 0);
    p.lineTo(-fw, 0);
    p.close();
    // the grille's top edge: a 1.2 s strip along the baffle
    const g = Skia.PathBuilder.Make();
    g.moveTo(-fw + 0.4 * s, -1.4 * s);
    g.lineTo(fw - 0.4 * s, -1.4 * s);
    g.lineTo(fw - 0.1 * s, -0.2 * s);
    g.lineTo(-fw + 0.1 * s, -0.2 * s);
    g.close();
    // the lid's rim highlight (upper-left light) and two flying points
    const l = Skia.PathBuilder.Make();
    l.moveTo(-bw + 0.8 * s, -d + 0.9 * s);
    l.lineTo(-fw + 1.2 * s, -2.2 * s);
    l.addCircle(0, -d * 0.3, 0.7 * s);
    l.addCircle(0, -d * 0.8, 0.7 * s);
    // The selection ring: 3 pt clear of the box on every side.
    const pad = 3;
    const r = Skia.PathBuilder.Make();
    r.addRRect(Skia.RRectXY(Skia.XYWHRect(-fw - pad, -d - pad, 2 * fw + 2 * pad, d + 2 * pad), pad + 1, pad + 1));
    return { path: p.build(), grille: g.build(), lid: l.build(), ringPath: r.build() };
  }, [s]);
  return (
    <Group transform={[{ translateX: x }, { translateY: y }, { rotate: (-aimDeg * Math.PI) / 180 }]}>
      <Path path={path}>
        <LinearGradient start={vec(-10 * s, -22 * s)} end={vec(10 * s, 0)} colors={[BODY_HI, BODY_LO]} />
      </Path>
      {/* Outline weights in points, sized for a TRUE-size box (≈ 9 pt across). */}
      <Path path={path} color={tint ?? '#7a7f8c'} style="stroke" strokeWidth={tint ? 1.2 : 0.8} />
      <Path path={grille} color="#0c0d10" />
      <Path path={lid} color="#8a8f9c" style="stroke" strokeWidth={0.6} opacity={0.5} />
      {ring ? (
        <>
          <Path path={ringPath} color={ring} style="stroke" strokeWidth={4} opacity={0.22} />
          <Path path={ringPath} color={ring} style="stroke" strokeWidth={1.4} />
        </>
      ) : null}
    </Group>
  );
}


// ── True scale for BOTH coverage views (fix pass 2026-10-16) ─────────────────
// One metre drives the plan AND the elevation: a standing human ≈ 1.7 m =
// 42 glass points, so ≈ 24.7 pt per metre. The plan used to size its seats,
// its cabinets and its band independently (a 12-inch top drawn 1.3 m wide,
// performers drawn as 1.3-m line-art heads); now a seat, a cabinet and a
// player are all their real size against each other and against the room
// (≈ 15 m wide on a phone glass — a club or a small theatre).
const COVER_MPP = 42 / M_HUMAN;
/** Glass points per millimetre (the house figures and chairs are in mm). */
const COVER_K = COVER_MPP / 1000;

/** A scale bar under the scene (outside the room clip), so "true size" can be
 *  checked by eye: `metres` long, end ticks, in scene coordinates. */
function scaleBarPath(x0: number, y: number, metres: number): SkPathT {
  const p = Skia.PathBuilder.Make();
  const x1 = x0 + metres * COVER_MPP;
  p.moveTo(x0, y);
  p.lineTo(x1, y);
  for (const x of [x0, x1]) {
    p.moveTo(x, y - 3);
    p.lineTo(x, y + 3);
  }
  return p.build();
}

/** Where a scene point lands on the canvas (sceneTransform, then the zoom). */
function sceneToCanvas(x: number, y: number, w: number, h: number, ts: number): { x: number; y: number } {
  return { x: ts * (w / 2 + SCENE_SCALE * (x - w / 2)), y: ts * (h / 2 + SCENE_SCALE * (y - h / 2)) };
}

/** The scale bar's words (RN text over the canvas, ≥ 9 pt at every zoom). */
function ScaleBarLabel({ at, ts, text }: { at: { x: number; y: number }; ts: number; text: string }) {
  const fs = Math.max(9, 9.5 * ts);
  return (
    <RNText
      style={{
        position: 'absolute',
        left: at.x + 4 * ts,
        top: at.y - fs * 0.68,
        fontFamily: fonts.oswaldSemiBold,
        fontSize: fs,
        letterSpacing: 0.8,
        color: '#9aa0ad',
      }}
    >
      {text}
    </RNText>
  );
}

/** The band from ABOVE at true size, facing the house (+y), with the house
 *  plan figures (Miking's BacklinePlan players and the Lab 5 singer):
 *  a guitarist at stage right (screen left), the singer at a round-base vocal
 *  stand in the centre, a bassist at stage left (screen right). Each neck
 *  runs to its player's left — the screen's right, since they face us. */
function BandTop({ cx, chestY }: { cx: number; chestY: number }) {
  const g = useMemo(() => {
    // A round-base straight vocal stand from above: the 250-mm cast base and
    // the tube on it, the handheld angled back toward the singer's mouth
    // (frame V: the lips at the origin, the chest facing +x).
    const base = Skia.PathBuilder.Make();
    base.addCircle(230, 0, 125);
    const tube = Skia.PathBuilder.Make();
    tube.addCircle(230, 0, 12);
    return { base: base.build(), tube: tube.build() };
  }, []);
  // Plan positions (mm across the stage from the center line).
  const players: { kind: 'guitar' | 'bass'; dx: number }[] = [
    { kind: 'guitar', dx: -1900 },
    { kind: 'bass', dx: 1750 },
  ];
  return (
    <>
      {players.map((p) => (
        <Group key={p.kind} transform={[{ translateX: cx + p.dx * COVER_K }, { translateY: chestY }, { rotate: Math.PI / 2 }, { scale: COVER_K }]}>
          <PlanInstrumentEdge bass={p.kind === 'bass'} />
          {/* (figure V2, wave 7 of D78: the guitarist Ruth and the bassist Kofi, the approved top view) */}
          <PlayerTopV2 player={BAND_TOP_PLAYERS[p.kind]} who={castFor(p.kind === 'bass' ? 'coverage.bass' : 'coverage.guitar')} />
        </Group>
      ))}
      {/* The singer: the neck on the chest line, the stand in front. */}
      <Group transform={[{ translateX: cx }, { translateY: chestY }, { rotate: Math.PI / 2 }, { scale: COVER_K }, { translateX: -SINGER_NECK.x }]}>
        <Path path={g.base}>
          <RadialGradient c={vec(200, -30)} r={160} colors={['#4a4d56', '#1c1d22']} />
        </Path>
        <Path path={g.base} style="stroke" strokeWidth={14} color="#6a6f7a" />
        <PersonTopV2 pose={SINGER_TOP} who={castFor('voice.singer')} />
        <Path path={g.tube} color="#9aa0aa" />
        <HandheldMic x={70} y={0} angleDeg={-90} grilleR={25} bodyLen={150} />
      </Group>
    </>
  );
}

export function TopCoverageView({
  width,
  height = 250,
  spk1x01,
  spk1AimDeg,
  spk2On,
  spk2x01,
  spk2AimDeg,
  hDeg,
  frontFills,
  fillSpread01 = 0.375,
  selected,
}: {
  width: number;
  height?: number;
  spk1x01: number;
  spk1AimDeg: number;
  spk2On: boolean;
  spk2x01: number;
  spk2AimDeg: number;
  hDeg: number;
  frontFills: boolean;
  /** Fills half-spread from the stage's CENTER LINE (owner 2026-08-31): the
   *  pair always sits symmetric about center; 0 = tight pair, 1 = full lip.
   *  The screen starts it at 0.125 (fills at 0.4 / 0.6, inboard of the mains). */
  fillSpread01?: number;
  /** What the POSITION / AIM sliders move now (owner 2026-11-15, "build waves
   *  1 thru 3", D62 item SPK-03): that box (or the fill pair) wears a ring in
   *  the slider's color, so a tap on SPKR 2 shows on the map. */
  selected?: 'spk1' | 'spk2' | 'fills';
}) {
  // FULL SCREEN (2026-09-30, hard rule D35): glass-point layout, one outer
  // <Group> scaled by StageTextScale — the plan, its seats, the cabinets, the
  // wavefronts and the map all grow with the step. The level model is
  // unchanged: it is computed in glass points, as on the glass.
  const ts = useStageTextScale();
  const w = width / ts;
  const h = height / ts;
  // The downstage 2 m of the deck (the stage runs on upstage, off the top of
  // the glass): the mains at its lip, the band's front line behind them.
  const stageH = Math.round(2.0 * COVER_MPP);
  // The coverage field: the whole house from the lip to the back of the map.
  const fieldY0 = stageH;
  const fieldH = h - fieldY0;

  const { buckets, aims, spkList, ringCenters } = useMemo(() => {
    // Colour anchor (owner 2026-08-31: "yellow keeps too long — never gets to
    // green"): with the true inverse-square below, the audience spans hot
    // front rows → green mid-rear → cool corners. Directivity rides on the
    // mains' scale: narrow patterns throw.
    const refD = 0.42 * fieldH;
    const dg = dirGain(hDeg / 2, 45); // normalized to the 90° all-rounder
    // TRUE SIZES (mm → pt): a 12-inch two-way main is 380 mm across the
    // baffle (CabinetTop: 23 units at s = 1); a compact front fill ≈ 280 mm.
    const mainS = (380 * COVER_K) / 23;
    const fillS = (280 * COVER_K) / 23;
    // The mains stand 0.3 m upstage of the lip (their baffles), the fills ON
    // the lip in front of them — so a fill slid under a main sits in front
    // of it in plan, never inside it.
    const mainY = stageH - 0.3 * COVER_MPP;
    const spks: { x: number; y: number; aim: number; hd: number; refD: number; scale: number; s: number; small?: boolean; tint?: string; role: 'spk1' | 'spk2' | 'fills' }[] = [
      { x: spk1x01 * (w - 40) + 20, y: mainY, aim: spk1AimDeg, hd: hDeg, refD, scale: dg, s: mainS, role: 'spk1' },
    ];
    if (spk2On) spks.push({ x: spk2x01 * (w - 40) + 20, y: mainY, aim: spk2AimDeg, hd: hDeg, refD, scale: dg, s: mainS, tint: ACCENT_BLUE, role: 'spk2' });
    if (frontFills) {
      // Symmetric about the stage's center line, always equidistant.
      const half = 0.05 + 0.4 * Math.max(0, Math.min(1, fillSpread01));
      for (const fx of [0.5 - half, 0.5 + half]) {
        spks.push({ x: fx * w, y: stageH, aim: 0, hd: 90, refD: 0.2 * fieldH, scale: 0.5, s: fillS, small: true, tint: ACCENT_GREEN, role: 'fills' });
      }
    }
    // Fine heat map: 224 × 192 cells — 4× the previous 56 × 48 linear
    // resolution (owner 2026-07-29). Cells are RUN-LENGTH MERGED per row and
    // bucketed into ≤32 quantized jet colors → one Path per bucket. Rebuilt
    // ONLY when a drive parameter changes (this useMemo), never per frame.
    const bucketPaths: SkPathT[] = Array.from({ length: JET_BUCKET_COUNT }, () => Skia.Path.Make());
    const COLS = 224;
    const ROWS = 192;
    const cw = w / COLS;
    const ch = fieldH / ROWS;
    // Per-source constants hoisted OUT of the 43 008-cell loop. The body
    // below is algebraically identical to topLevelSmooth() (kept exported
    // above as the readable reference) — it just stops recomputing sin/cos
    // of the aim angle once per cell per source.
    const src = spks.map((s) => {
      const th = (s.aim * Math.PI) / 180;
      return { x: s.x, y: s.y, ax: Math.sin(th), ay: Math.cos(th), half: s.hd / 2, refD: s.refD, scale: s.scale };
    });
    for (let r = 0; r < ROWS; r++) {
      const py = fieldY0 + (r + 0.5) * ch;
      addFieldRow(bucketPaths, COLS, 0, fieldY0 + r * ch, cw, ch, (c) => {
        const px = (c + 0.5) * cw;
        let lvl = 0;
        for (let k = 0; k < src.length; k++) {
          const s = src[k];
          const vx = px - s.x;
          const vy = py - s.y;
          let d = Math.sqrt(vx * vx + vy * vy);
          if (d < 12) d = 12;
          const cosA = (vx * s.ax + vy * s.ay) / d;
          const ang = (Math.acos(cosA < -1 ? -1 : cosA > 1 ? 1 : cosA) * 180) / Math.PI;
          const rd = s.refD / d;
          lvl += s.scale * smoothEdge(ang, s.half) * rd * rd;
        }
        return Math.round(coverageT(lvl) * (JET_BUCKET_COUNT - 1));
      });
    }
    // Aim cue lines (drawn inside the house clip).
    const aimPath = Skia.PathBuilder.Make();
    for (const s of spks) {
      const th = (s.aim * Math.PI) / 180;
      const L = s.small ? 26 : 46;
      aimPath.moveTo(s.x, s.y);
      aimPath.lineTo(s.x + Math.sin(th) * L, s.y + Math.cos(th) * L);
    }
    // Wavefront-ring anchors: arcs open toward each speaker's aim.
    const rings: RingCenter[] = spks.map((s) => ({
      x: s.x,
      y: s.y,
      dirDeg: 90 - s.aim, // screen angle of the aim vector (sin θ, cos θ)
      maxR: s.small ? fieldH * 0.42 : fieldH * 1.05,
      // ITS OWN pattern (the fills' fixed 90°, not the mains'): the arcs and
      // the heat agree (audit row 16). The mains' value is unchanged.
      spreadDeg: ringSpreadDeg(s.hd),
    }));
    return { buckets: bucketPaths, aims: aimPath.build(), spkList: spks, ringCenters: rings };
  }, [w, fieldY0, fieldH, stageH, spk1x01, spk1AimDeg, spk2On, spk2x01, spk2AimDeg, hDeg, frontFills, fillSpread01]);

  const ringPhase = usePhaseClock(true, 0.22);

  const { stage, house, room } = useMemo(() => {
    const st = Skia.PathBuilder.Make();
    st.addRect(Skia.XYWHRect(0, 0, w, stageH));
    const hs = Skia.PathBuilder.Make();
    hs.addRect(Skia.XYWHRect(0, fieldY0, w, fieldH));
    const rm = Skia.PathBuilder.Make();
    rm.addRect(Skia.XYWHRect(0, 0, w, h));
    return { stage: st.build(), house: hs.build(), room: rm.build() };
  }, [w, h, stageH, fieldY0, fieldH]);

  // Audience SEATING (owner 2026-07-29; chairs, never heads — 2026-10-10),
  // now the house chairs at TRUE size (460 × 430 mm, 520-mm pitch, rows
  // 900 mm apart), facing the stage, the front row 1.2 m off the lip (the
  // walkway in front of the stage), three blocks split by 1.2-m aisles with
  // 1-m side aisles. The heat map is an OVERLAY on this seating — drawn over
  // it at reduced alpha so the seats read through, like a coverage plot laid
  // over a venue plan.
  const seating = useMemo(() => {
    const at: { x: number; y: number; rotation: number }[] = [];
    const wMm = w / COVER_K;
    const side = 1000;
    const aisle = 1200;
    const blockW = (wMm - 2 * side - 2 * aisle) / 3;
    const perBlock = Math.max(1, Math.floor((blockW - CHAIR_MM.w) / CHAIR_PITCH_MM) + 1);
    const rowPitch = 900;
    const y0 = fieldY0 / COVER_K + FRONT_ROW_GAP_MM + CHAIR_MM.seatD / 2;
    const yEnd = h / COVER_K - CHAIR_MM.seatD / 2 - 150;
    for (let y = y0; y <= yEnd; y += rowPitch) {
      for (let b = 0; b < 3; b++) {
        const bx0 = side + b * (blockW + aisle);
        const span = (perBlock - 1) * CHAIR_PITCH_MM;
        const start = bx0 + blockW / 2 - span / 2;
        for (let i = 0; i < perBlock; i++) at.push({ x: start + i * CHAIR_PITCH_MM, y, rotation: Math.PI });
      }
    }
    return makeChairsTop(at);
  }, [w, h, fieldY0]);

  const bar = useMemo(() => scaleBarPath(0, h + 10, 5), [h]);
  const barLabel = sceneToCanvas(5 * COVER_MPP, h + 10, w, h, ts);

  return (
    <View style={{ width, height }}>
    <Canvas style={{ width, height, backgroundColor: BG }}>
     <Group transform={[{ scale: ts }]}>
      <Group transform={sceneTransform(w, h)}>
       {/* Nothing is drawn past the room: the wavefronts, the aim cues and
           the seating stop at its edges (the scene margin stays black). */}
       <Group clip={room}>
        {/* The downstage deck (it runs on upstage, off the glass). */}
        <Path path={stage}>
          <LinearGradient start={vec(0, 0)} end={vec(0, stageH)} colors={['#2a2f3a', '#3b4252']} />
        </Path>
        {/* The band at true size — the house plan figures, facing the house. */}
        <BandTop cx={w / 2} chestY={stageH - 1.25 * COVER_MPP} />
        {/* SEATING under the map (true-size chairs facing the stage). */}
        <Group transform={[{ scale: COVER_K }]}>
          <ChairsTop seats={seating.seats} backs={seating.backs} color="#5a6274" strokeWidth={22} />
        </Group>
        {/* Heat map: ≤32 quantized-jet bucket paths (abstract data — styled,
            kept honest: conceptual level, never an SPL prediction). Field alpha
            is held at 0.6 so the seating reads THROUGH the coverage overlay. */}
        {buckets.map((p, i) => (
          <Path key={i} path={p} color={JET_BUCKETS[i]} opacity={0.6} />
        ))}
        {/* Wavefronts and aim cues travel in the HOUSE only — never back
            over the deck or out past the walls. */}
        <Group clip={house}>
          <WavefrontRings phase={ringPhase} centers={ringCenters} spreadDeg={ringSpreadDeg(hDeg)} />
          <GlowStroke path={aims} color={PARTICLE} width={1.6} opacity={0.8} />
        </Group>
        <SkLine p1={{ x: 0, y: stageH }} p2={{ x: w, y: stageH }} color={GRID} strokeWidth={1.5} />
        {spkList.map((s, i) => (
          <CabinetTop
            key={i}
            x={s.x}
            y={s.y}
            aimDeg={s.aim}
            scale={s.s}
            tint={s.tint}
            ring={s.role === selected ? (s.tint ?? SPK1_RING) : undefined}
          />
        ))}
       </Group>
       {/* 5-m scale bar under the room. */}
       <Path path={bar} color="#9aa0ad" style="stroke" strokeWidth={1.2} strokeCap="round" />
      </Group>
     </Group>
    </Canvas>
    <ScaleBarLabel at={barLabel} ts={ts} text="5 m" />
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SPEAKER LAB · Side view — height, tilt, vertical coverage, delay concept

/** Side-ELEVATION PA cabinets — art pass 2026-10-10. In a side view the
 *  baffle is edge-on: you see the side panel, the front grille's edge, the
 *  handle pocket and the hardware — never the woofer's face.
 *  • 'top' (default): two-way 12-inch top, 620 H × 370 D mm → 18 × 10.7 s;
 *    side handle pocket, pole-mount cup underneath, rigging points on top.
 *  • 'array': line-array element, 300 H × 450 D mm → 18 × 27 s at its
 *    (smaller) scale; the side tapers to ~220 mm at the back so neighbouring
 *    boxes can splay, with the rigging frames (link plates) front and rear.
 *  Local coords: front face toward +x at x = +4.5 s; rotate = down-tilt;
 *  spans y −9 s … +9 s (CAB_DRAWN_H) at the front face. */
function CabinetSide({ x, y, tiltDeg, scale = 1, kind = 'top' }: { x: number; y: number; tiltDeg: number; scale?: number; kind?: 'top' | 'array' }) {
  const s = scale;
  const geo = useMemo(() => {
    const fx = 4.5 * s; // front face
    const box = Skia.PathBuilder.Make();
    const grille = Skia.PathBuilder.Make();
    const detail = Skia.PathBuilder.Make();
    const hw = Skia.PathBuilder.Make(); // hardware (metal)
    if (kind === 'array') {
      const rx = fx - 27 * s; // rear
      const rh = 6.6 * s; // rear half-height (220 mm)
      box.moveTo(fx, -9 * s);
      box.lineTo(rx, -rh);
      box.lineTo(rx, rh);
      box.lineTo(fx, 9 * s);
      box.close();
      grille.addRect(Skia.XYWHRect(fx - 1.2 * s, -9 * s, 1.2 * s, 18 * s));
      // handle pocket mid-side
      detail.addRRect(Skia.RRectXY(Skia.XYWHRect(rx + 9 * s, -1.6 * s, 7 * s, 3.2 * s), 1.4 * s, 1.4 * s));
      // rigging link plates: front pair + rear pair, top and bottom
      for (const yy of [-9, 9]) {
        hw.addRRect(Skia.RRectXY(Skia.XYWHRect(fx - 4.2 * s, yy * s - 1 * s, 2.6 * s, 2 * s), 0.5 * s, 0.5 * s));
      }
      for (const yy of [-rh, rh]) {
        hw.addRRect(Skia.RRectXY(Skia.XYWHRect(rx + 0.4 * s, yy - 1.1 * s, 3.2 * s, 2.2 * s), 0.5 * s, 0.5 * s));
      }
    } else {
      const rx = fx - 10.7 * s;
      box.addRRect(Skia.RRectXY(Skia.XYWHRect(rx, -9 * s, 10.7 * s, 18 * s), 1 * s, 1 * s));
      grille.addRect(Skia.XYWHRect(fx - 0.9 * s, -8.8 * s, 0.9 * s, 17.6 * s));
      // recessed side handle (upper third) + the side's wood-panel seam
      detail.addRRect(Skia.RRectXY(Skia.XYWHRect(rx + 2.6 * s, -5.6 * s, 4.6 * s, 2.2 * s), 1 * s, 1 * s));
      // pole-mount cup under the box, rigging points on top
      hw.addRRect(Skia.RRectXY(Skia.XYWHRect(rx + 4 * s, 9 * s, 2.6 * s, 1.2 * s), 0.3 * s, 0.3 * s));
      hw.addCircle(rx + 2.2 * s, -9.4 * s, 0.6 * s);
      hw.addCircle(fx - 2.2 * s, -9.4 * s, 0.6 * s);
    }
    return { box: box.build(), grille: grille.build(), detail: detail.build(), hw: hw.build() };
  }, [s, kind]);
  return (
    <Group transform={[{ translateX: x }, { translateY: y }, { rotate: (tiltDeg * Math.PI) / 180 }]}>
      <Path path={geo.box}>
        <LinearGradient start={vec(-9 * s, -9 * s)} end={vec(6 * s, 9 * s)} colors={[BODY_HI, BODY_LO]} />
      </Path>
      <Path path={geo.box} color="#5a5e6a" style="stroke" strokeWidth={1.1} />
      <Path path={geo.grille} color="#0c0d10" />
      <Path path={geo.detail} color="#101116" />
      <Path path={geo.hw} color="#8a8f9c" />
    </Group>
  );
}

/** Coverage class → the line-art stroke colour of an audience chair. Same
 *  classification, same meaning as the old gradient fills (the audience is
 *  always drawn gray now — coverage is read from the heat map). */
const SEAT_LINE: Record<CoverageClass, string> = {
  green: '#7dffa1',
  yellow: '#ffe08f',
  red: '#ff8a7d',
  gray: '#b6b9c4',
};

/**
 * THE SINGER AT A VOCAL STAND, in profile, facing the house (+x) — fix pass
 * 2026-10-16. The scene used to draw a one-pixel stick guitarist with a
 * figure-8 guitar and no hands; this is the house PlayerFigure (the Lab 5
 * standing singer, voicePose SINGER_SIDE: one silhouette, real hands hanging
 * at the sides) at TRUE size against the 0.6-m cabinet, at a round-base
 * straight vocal stand — the 250-mm cast base, the tube up to the clip and a
 * handheld vocal mic angled up to the lips (all mm, frame V: the lips at the
 * origin, the floor 1550 below). `lipX` is the lips' x, `deckY` the deck.
 */
function SingerAtStandSide({ lipX, deckY }: { lipX: number; deckY: number }) {
  const g = useMemo(() => {
    const F = SINGER_FLOOR_MM;
    const sx = 230; // the stand's tube, ahead of the lips
    const base = Skia.PathBuilder.Make();
    // The cast base in profile: a low dome 250 across, 18 thick at the rim.
    base.moveTo(sx - 125, F);
    base.lineTo(sx - 125, F - 8);
    base.quadTo(sx, F - 30, sx + 125, F - 8);
    base.lineTo(sx + 125, F);
    base.close();
    const tube = Skia.PathBuilder.Make();
    tube.addRRect(Skia.RRectXY(Skia.XYWHRect(sx - 10, 520, 20, F - 520 - 16), 4, 4)); // lower tube Ø 20
    tube.addRRect(Skia.RRectXY(Skia.XYWHRect(sx - 7, 100, 14, 440), 4, 4)); // upper tube Ø 14
    tube.addRRect(Skia.RRectXY(Skia.XYWHRect(sx - 14, 500, 28, 34), 6, 6)); // the height clutch
    const clip = Skia.PathBuilder.Make();
    clip.addRRect(Skia.RRectXY(Skia.XYWHRect(sx - 30, 74, 34, 36), 8, 8));
    return { base: base.build(), tube: tube.build(), clip: clip.build() };
  }, []);
  return (
    <Group transform={[{ translateX: lipX }, { translateY: deckY - SINGER_FLOOR_MM * COVER_K }, { scale: COVER_K }]}>
      {/* (figure V2, wave 7 of D78: the singer is the cast's singer, Ana, her mouth on the lip point) */}
      <PersonSideV2 pose={SINGER_SIDE} who={castFor('voice.singer')} opts={{ lip: { u: 0, v: 0 }, rest: 'restSide' }} />
      <Path path={g.tube}>
        <LinearGradient start={vec(220, 0)} end={vec(240, 0)} colors={[METAL_HI, METAL_MID, METAL_LO]} />
      </Path>
      <Path path={g.base}>
        <LinearGradient start={vec(0, SINGER_FLOOR_MM - 30)} end={vec(0, SINGER_FLOOR_MM)} colors={['#4a4d56', '#1c1d22']} />
      </Path>
      <Path path={g.clip} color="#1b1c21" />
      {/* The handheld, grille at the lips, handle down to the clip. */}
      <HandheldMic x={62} y={20} angleDeg={-65} grilleR={25} bodyLen={150} />
    </Group>
  );
}

/** A rotated point of a CabinetSide (local units × scale, turned by tilt). */
function cabPoint(x: number, y: number, tiltDeg: number, lx: number, ly: number): { x: number; y: number } {
  const t = (tiltDeg * Math.PI) / 180;
  return { x: x + lx * Math.cos(t) - ly * Math.sin(t), y: y + lx * Math.sin(t) + ly * Math.cos(t) };
}

/**
 * How a single 'top' cabinet is held up — nothing floats (fix pass
 * 2026-10-16: the delay boxes hung in mid-air with no rigging):
 *  • 'fly': a two-leg bridle from its front and rear rigging points to one
 *    shackle ~0.4 m above, and the hoist line from there to the ceiling;
 *  • 'stand': a tripod speaker stand under its pole cup — the Ø 35 mm pole
 *    straight down to the leg collar 0.62 m over the deck, two of the three
 *    legs seen in profile splayed to ±0.45 m, and their struts.
 */
function rigPath(mode: 'fly' | 'stand', x: number, y: number, tiltDeg: number, s: number, ceilY: number, deckY: number): SkPathT {
  const p = Skia.PathBuilder.Make();
  if (mode === 'fly') {
    const a = cabPoint(x, y, tiltDeg, -4 * s, -9.4 * s);
    const b = cabPoint(x, y, tiltDeg, 2.3 * s, -9.4 * s);
    const shackle = { x: (a.x + b.x) / 2, y: Math.max(ceilY + 1.5, Math.min(a.y, b.y) - 0.4 * COVER_MPP) };
    p.moveTo(a.x, a.y);
    p.lineTo(shackle.x, shackle.y);
    p.lineTo(b.x, b.y);
    p.moveTo(shackle.x, shackle.y);
    p.lineTo(shackle.x, ceilY);
    return p.build();
  }
  const cup = cabPoint(x, y, tiltDeg, -0.9 * s, 10.2 * s);
  const collar = deckY - 0.62 * COVER_MPP;
  const spread = 0.45 * COVER_MPP;
  p.moveTo(cup.x, cup.y);
  p.lineTo(cup.x, deckY - 0.08 * COVER_MPP);
  for (const sgn of [-1, 1]) {
    p.moveTo(cup.x, collar);
    p.lineTo(cup.x + sgn * spread, deckY);
    p.moveTo(cup.x, deckY - 0.3 * COVER_MPP);
    p.lineTo(cup.x + sgn * spread * 0.5, (collar + deckY) / 2);
  }
  return p.build();
}

/**
 * DELAY-ALIGNMENT overlay (CONCEPTUAL MODEL — owner 2026-07-29). Two travelling
 * wavefronts race to the rear rows: the MAIN system's front sweeps the full
 * depth from the stage (slow to arrive), and the REAR hanging speaker's front
 * covers the short hop to the rear seats. When `aligned`, the rear speaker
 * FIRES LATE — held back by the propagation delay (distance ÷ speed) — so both
 * fronts land on the rear rows TOGETHER (green "IN STEP" flash). When not
 * aligned, the rear fires with the mains, arrives early, and the two arrivals
 * separate (an echo). Slowed down to be watched, and measured along the floor
 * (not the full slant path), but the timing is the geometry's (owner
 * 2026-11-25, fix-first 15: it was a fixed 0.16 of the cycle whatever AUDIENCE
 * DISTANCE was, with the rear front 1.25–2.6× faster than the stage front):
 * ONE speed for both fronts, and an aligned rear speaker waits exactly the
 * time the stage sound takes to reach it (`alignmentTiming`).
 */
type AlignTiming = { rearStart: number; rearTravel: number };

/** The alignment race as fractions of one cycle. The stage front crosses
 *  mainX → targetX in the whole cycle, so ONE speed of sound means the rear
 *  front needs (targetX − rearX) / (targetX − mainX) of it. Aligned: the rear
 *  speaker fires late by the stage → rear-speaker travel time, so both land at
 *  the end of the cycle together; misaligned: it fires with the mains and
 *  lands early by exactly that travel time. */
export function alignmentTiming(mainX: number, rearX: number, targetX: number, aligned: boolean): AlignTiming {
  const span = Math.max(1e-6, targetX - mainX);
  const rearTravel = Math.max(0, Math.min(1, (targetX - rearX) / span));
  const rearStart = aligned ? 1 - rearTravel : 0;
  return { rearStart, rearTravel };
}

/** The top box's y for a line-array hang at HEIGHT `h01` (0..1): 0 = the
 *  lowest legal trim (`clearTop`: the bottom box 1 m over the performer's
 *  head), 1 = just under the ceiling's rigging (`topY`), linear between, so
 *  every step of the fader moves the hang. A room too low for any travel
 *  (clearTop ≤ topY) hangs at topY, as the old clamp did. At h01 = 1 this
 *  is topY, the old value. */
export function arrayTrimTopY(h01: number, clearTop: number, topY: number): number {
  if (clearTop <= topY) return topY;
  const t = Math.max(0, Math.min(1, h01));
  return topY + (1 - t) * (clearTop - topY);
}

/** Wavefront-arc spread (degrees) for a box of `patternDeg` coverage: its
 *  pattern + 30°, capped at 170°. Each source uses ITS OWN pattern (audit
 *  row 16: the fixed 90° fills and the delay box drew the mains' spread). */
export function ringSpreadDeg(patternDeg: number): number {
  return Math.min(170, patternDeg + 30);
}

function AlignmentOverlay({
  phase,
  mainX,
  rearX,
  targetX,
  yTop,
  yBot,
  aligned,
}: {
  phase: SharedValue<number>;
  mainX: number;
  rearX: number;
  targetX: number;
  yTop: number;
  yBot: number;
  aligned: boolean;
}) {
  // Rear front's start and travel time as fractions of the cycle, from the
  // drawn distances (AUDIENCE DISTANCE moves rearX) — never a fixed share.
  const { rearStart, rearTravel } = alignmentTiming(mainX, rearX, targetX, aligned);
  const mainPath = useDerivedValue(() => {
    const g = (phase.value / (2 * Math.PI)) % 1;
    const x = mainX + g * (targetX - mainX);
    const p = Skia.PathBuilder.Make();
    p.moveTo(x, yTop);
    p.lineTo(x, yBot);
    return p.build();
  }, [phase, mainX, targetX, yTop, yBot]);
  const rearPath = useDerivedValue(() => {
    const g = (phase.value / (2 * Math.PI)) % 1;
    const p = Skia.PathBuilder.Make();
    if (rearTravel <= 0) return p.build();
    // aligned → fires late by the stage → rear-speaker travel time.
    const local = (g - rearStart) / rearTravel;
    if (local >= 0 && local <= 1) {
      const x = rearX + local * (targetX - rearX);
      p.moveTo(x, yTop);
      p.lineTo(x, yBot);
    }
    return p.build();
  }, [phase, rearX, targetX, yTop, yBot, rearStart, rearTravel]);
  // Both playheads GREEN and identical in look (owner 2026-08-05): the front
  // (main) line and the rear-delay line are the same green sweep. The old green
  // "fizzy ball" pulse at the target rows is removed — the rear SPEAKER flashes
  // instead, brightest the moment it fires (rearFlashLevel, SideCoverageView).
  return (
    <>
      <Path path={mainPath} color={ACCENT_GREEN} style="stroke" strokeWidth={2.2} opacity={0.9} />
      <Path path={rearPath} color={ACCENT_GREEN} style="stroke" strokeWidth={2.2} opacity={0.9} />
    </>
  );
}

/** The rear delay speaker's flash (opacity 0.32..1) at cycle position `g`:
 *  brightest at `rearStart`, the moment it FIRES (fix-first 15, W2; it peaked
 *  at a quarter cycle whatever the timing). */
export function rearFlashLevel(g: number, rearStart: number): number {
  'worklet';
  return 0.32 + 0.68 * (0.5 + 0.5 * Math.cos((g - rearStart) * 2 * Math.PI));
}

export function SideCoverageView({
  width,
  height = 230,
  h01,
  tiltDeg,
  vDeg,
  stage01,
  ceil01,
  depth01,
  sloped,
  delayOn,
  lineArray = false,
  rearDelayOn = false,
  timeAligned = true,
}: {
  width: number;
  height?: number;
  /** 0 = speaker low (on a stand on the deck) … 1 = flown at the ceiling. */
  h01: number;
  /** Downward tilt in degrees (0 = firing level). */
  tiltDeg: number;
  vDeg: number;
  stage01: number;
  ceil01: number;
  depth01: number;
  sloped: boolean;
  delayOn: boolean;
  /** Replace the single flown box with a splayed vertical line array. */
  lineArray?: boolean;
  /** A distinct DELAYED hanging speaker over the rear seats (own coverage). */
  rearDelayOn?: boolean;
  /** Rear speaker fires late by the propagation delay so arrivals fuse. */
  timeAligned?: boolean;
}) {
  // FULL SCREEN (2026-09-30, hard rule D35): glass-point layout, one outer
  // <Group> scaled by StageTextScale — room, cabinets, people and the field
  // all grow with the step; the level model is computed in glass points.
  const ts = useStageTextScale();
  const w = width / ts;
  const h = height / ts;
  const floorY = h - 16;
  const ceilY = 18 + (1 - ceil01) * 42;
  const stageW = 44;
  /** The deck's downstage edge (the deck runs on upstage, off the glass). */
  const stageX1 = 4 + stageW;
  const stageTop = floorY - (16 + stage01 * 34);
  const spkX = 30;

  // ── Real-world sizing: one metre drives every object (owner 2026-07-29) ────
  const MPP = COVER_MPP; // pixels per metre — the SAME metre as the plan
  const cabScale = (M_CAB * MPP) / CAB_DRAWN_H; // ~0.6 m cabinet
  const boxScale = (M_BOX * MPP) / CAB_DRAWN_H; // ~0.3 m line-array box

  // HEIGHT (fix pass 2026-10-16): the bottom of the travel is a box on a
  // tripod stand, its centre 1.15 m over the deck — 'low' (h01 < 0.3) stays
  // on the stand; 'mid' and 'flown high' hang from the rigging, up to just
  // under the ceiling. The old travel started with the box lying on the deck
  // yet hanging from a hoist line.
  const lowY = stageTop - 1.15 * MPP;
  const spkY = lowY - h01 * Math.max(10, lowY - (ceilY + 12));
  const onStand = h01 < 0.3;

  // Line-array hang: N boxes down from the fly point with progressive splay —
  // top boxes near-flat for far throw, lower boxes tilting down for the near
  // seats (the classic J so the whole depth hears an even level).
  // The audience block's front edge (the AUDIENCE DISTANCE slider moves the
  // whole block) and the seated ear line (1.2 m over the floor or riser).
  // The front row's gap off the lip: 1.2 m, the same walkway as the plan.
  const audFront = 4 + stageW + Math.round(1.2 * COVER_MPP) + depth01 * (w * 0.38);

  // Line-array hang: N boxes down from the fly point in a J — the top box
  // aimed by TILT at the far rows, the bottom box at the FRONT row (fix pass
  // 2026-10-16: the splay was fixed at 2.4–5°, so the hang ignored where the
  // audience actually was). Each gap between boxes is held to the 10° a real
  // rigging frame allows; each box covers its own slice (its vertical
  // pattern widens with its splay), and the boxes are level-SHADED so each
  // one lands on its own rows at about the same level — what array
  // processing does in the field. Conceptual, labelled as such on the page.
  const arrayBoxes = useMemo(() => {
    const earY = (x: number) => {
      const t = Math.min(1, Math.max(0, (x - audFront) / Math.max(1, w - audFront)));
      return floorY - (sloped ? t * 30 : 0) - 1.2 * MPP;
    };
    const boxDrawnH = CAB_DRAWN_H * boxScale + 1.5;
    const N = 4; // owner 2026-08-05: 4-box array
    // Trimmed like a real flown array (owner 2026-10-10, "raise it"): the
    // BOTTOM box clears the performer's head (1.7 m) by at least 1 m, at every
    // HEIGHT setting — never lower than the single box's own hang, never above
    // the ceiling's rigging. The boxes are the level model's sources, so the
    // array's coverage follows the trim (correct physics for a trimmed hang).
    const clearTop = stageTop - (M_HUMAN + 1.0) * MPP - (N - 1) * boxDrawnH - 9 * boxScale;
    // HEIGHT runs the hang over its OWN legal travel (owner 2026-11-25, next
    // fixes, audit row 15): it used to follow the single box's height and be
    // clamped at clearTop, so the bottom 40–63 % of the fader moved nothing.
    const y0 = arrayTrimTopY(h01, clearTop, ceilY + 12 + 9 * boxScale);
    const yBot = y0 + (N - 1) * boxDrawnH;
    const aimTop = tiltDeg - 2;
    const nearX = audFront + 0.3 * MPP;
    const nearDeg = (Math.atan2(earY(nearX) - yBot, nearX - spkX) * 180) / Math.PI;
    const aimBot = Math.min(aimTop + 10 * (N - 1), Math.max(aimTop + 2.4 * (N - 1), nearDeg));
    const aims = Array.from({ length: N }, (_, i) => aimTop + (aimBot - aimTop) * Math.pow(i / (N - 1), 1.5));
    // Where each box's axis meets the ear line (its throw), for the shading.
    const throwOf = (y: number, aDeg: number) => {
      const a = (aDeg * Math.PI) / 180;
      const far = Math.hypot(w - spkX, earY(w) - y);
      if (Math.sin(a) <= 0.02) return far;
      // March along the axis to the ear line (it is piecewise straight).
      for (let d = 4; d < far; d += 2) if (y + Math.sin(a) * d >= earY(spkX + Math.cos(a) * d)) return d;
      return far;
    };
    const throws = aims.map((a, i) => throwOf(y0 + i * boxDrawnH, a));
    return aims.map((tilt, i) => {
      const gap = Math.max(i > 0 ? tilt - aims[i - 1] : 0, i < N - 1 ? aims[i + 1] - tilt : 0);
      return {
        x: spkX,
        y: y0 + i * boxDrawnH,
        tilt,
        half: Math.max(7, 0.6 * gap),
        // Shading: the box with the longest throw runs full; the others
        // are turned down by the inverse-square of their shorter throw.
        gain: Math.pow(throws[i] / Math.max(...throws), 2),
      };
    });
  }, [spkX, h01, tiltDeg, boxScale, stageTop, MPP, ceilY, audFront, w, floorY, sloped]);
  const arrayMidY = arrayBoxes.length ? arrayBoxes[Math.floor(arrayBoxes.length / 2)].y : spkY;

  // The delay boxes' aims: each cabinet is DRAWN on its own beam's axis
  // (fix pass 2026-10-16 — the drawn boxes sat 5° and 10° off the beams the
  // map was computing).
  const dlyA = Math.atan2(w * 0.34, w * 0.5);
  const dlyB = Math.atan2(w * 0.5, w * 0.16);
  const dlyAxisDeg = (((dlyA + dlyB) / 2) * 180) / Math.PI;

  const geo = useMemo(() => {
    const axis = (tiltDeg * Math.PI) / 180;
    const half = ((vDeg / 2) * Math.PI) / 180;
    const L = w * 1.2;

    // Main coverage wedge (single box): its two rated-angle edges (−6 dB) and
    // its centre axis. Drawn inside the room's AIR clip, so every ray stops
    // where it meets the floor, the seating, the deck or the ceiling.
    const wedgeFill = Skia.PathBuilder.Make();
    const axisLine = Skia.PathBuilder.Make();
    if (!lineArray) {
      wedgeFill.moveTo(spkX, spkY);
      const N = 14;
      for (let i = 0; i <= N; i++) {
        const a = axis - half + ((2 * half) * i) / N;
        wedgeFill.lineTo(spkX + Math.cos(a) * L, spkY + Math.sin(a) * L);
      }
      wedgeFill.close();
      axisLine.moveTo(spkX, spkY);
      axisLine.lineTo(spkX + Math.cos(axis) * L, spkY + Math.sin(axis) * L);
    }

    // Per-box beam edges: each array box's own narrow wedge, drawn faint over
    // the summed field so the array total reads as a stack of contributions.
    const boxBeams = Skia.PathBuilder.Make();
    if (lineArray) {
      for (const b of arrayBoxes) {
        const ba = (b.tilt * Math.PI) / 180;
        const bh = (b.half * Math.PI) / 180;
        for (const edge of [ba - bh, ba + bh]) {
          boxBeams.moveTo(b.x, b.y);
          boxBeams.lineTo(b.x + Math.cos(edge) * L, b.y + Math.sin(edge) * L);
        }
      }
    }

    // Room lines.
    const room = Skia.PathBuilder.Make();
    room.moveTo(0, ceilY);
    room.lineTo(w, ceilY);

    // Stage block: the downstage end of the deck (it runs on off the glass).
    const stage = Skia.PathBuilder.Make();
    stage.addRRect(Skia.RRectXY(Skia.XYWHRect(-12, stageTop, stageX1 + 12, floorY - stageTop), 3, 3));

    // Audience block (owner 2026-08-05): a FIXED-size, fixed-spacing crowd that
    // always fills from its front edge to the right of the display and beyond.
    // The AUDIENCE DISTANCE slider moves the WHOLE block nearer/farther from the
    // stage — it never resizes or re-spaces the seats.
    const audEnd = w;

    // Existing DELAY SPEAKER (concept only): hung over the mid audience.
    const dlyX = audFront + (audEnd - audFront) * 0.55;
    const dlyY = ceilY + 22;
    const delayWedge = Skia.PathBuilder.Make();
    if (delayOn) {
      delayWedge.moveTo(dlyX, dlyY);
      const Md = 10;
      for (let i = 0; i <= Md; i++) {
        const a = dlyA + ((dlyB - dlyA) * i) / Md;
        delayWedge.lineTo(dlyX + Math.cos(a) * w * 0.65, dlyY + Math.sin(a) * w * 0.65);
      }
      delayWedge.close();
    }

    // A distinct DELAYED HANGING speaker for the rear rows, with its own wedge.
    // REAR DELAY (audio review 2026-10-16): hung AHEAD of (stage-side of)
    // the rear rows it covers, ~3.2 m over the seated ears, and aimed down
    // the house at the middle of its zone — firing the same way as the mains,
    // never back toward the stage (it used to hang over the last row aimed
    // 72° down, so the seats in front of it heard it from behind).
    const earAt = (x: number) => {
      const t = Math.min(1, Math.max(0, (x - audFront) / Math.max(1, w - audFront)));
      return floorY - (sloped ? t * 30 : 0) - 1.2 * MPP;
    };
    const rearX = audFront + (audEnd - audFront) * 0.5;
    const rearY = Math.max(ceilY + 16, earAt(rearX) - 3.2 * MPP);
    const rearTx = audFront + (audEnd - audFront) * 0.86;
    const rearAxisDeg = Math.min(50, Math.max(15, (Math.atan2(earAt(rearTx) - rearY, rearTx - rearX) * 180) / Math.PI));
    const rearAxis = (rearAxisDeg * Math.PI) / 180;
    const rearHalf = (22 * Math.PI) / 180;
    const rearWedge = Skia.PathBuilder.Make();
    if (rearDelayOn) {
      rearWedge.moveTo(rearX, rearY);
      const Mr = 10;
      const Lr = w * 0.5;
      for (let i = 0; i <= Mr; i++) {
        const a = rearAxis - rearHalf + ((2 * rearHalf) * i) / Mr;
        rearWedge.lineTo(rearX + Math.cos(a) * Lr, rearY + Math.sin(a) * Lr);
      }
      rearWedge.close();
    }

    // Seats: fixed-spacing GRAY empty chairs from the front edge to past the
    // right of the display, facing the stage, at TRUE size (owner 2026-10-10:
    // an audience is its chairs, never heads). The audience is ALWAYS gray
    // (owner 2026-08-05) — coverage is read from the heat map.
    // SLOPED SEATING (fix pass 2026-10-16): the chairs used to float on an
    // invisible rake; each row now stands on its own riser step, and the
    // stepped riser is solid (no sound inside it).
    const seatAt: { x: number; y: number }[] = [];
    const SEAT_DX = MPP * 0.9; // rows 900 mm apart, as in the plan
    for (let sx = audFront; sx < w + SEAT_DX; sx += SEAT_DX) {
      const t = Math.min(1, Math.max(0, (sx - audFront) / Math.max(1, w - audFront)));
      const rise = sloped ? t * 30 : 0;
      seatAt.push({ x: sx, y: floorY - rise });
    }
    const riserB = Skia.PathBuilder.Make();
    if (sloped && seatAt.length) {
      const hw = SEAT_DX / 2;
      riserB.moveTo(seatAt[0].x - hw, floorY);
      for (const s of seatAt) {
        riserB.lineTo(s.x - hw, s.y);
        riserB.lineTo(s.x + hw, s.y);
      }
      riserB.lineTo(seatAt[seatAt.length - 1].x + hw, floorY);
      riserB.close();
    }
    const riser = riserB.build();

    // THE AIR (fix pass 2026-10-16): the room's volume — ceiling to floor,
    // minus the deck and the seating risers. The field, the wavefronts and
    // every beam ray are painted inside it, so nothing runs through the floor
    // or the stage block, and nothing is drawn past the room.
    const airBoxB = Skia.PathBuilder.Make();
    airBoxB.addRect(Skia.XYWHRect(0, ceilY, w, floorY - ceilY));
    const airBox = airBoxB.build();
    const solids = Skia.PathBuilder.Make();
    solids.addRect(Skia.XYWHRect(-12, stageTop, stageX1 + 12, floorY - stageTop));
    if (sloped) solids.addPath(riser);
    const air = Skia.Path.MakeFromOp(airBox, solids.build(), PathOp.Difference) ?? airBox;
    return {
      wedgeFill: wedgeFill.build(),
      axisLine: axisLine.build(),
      boxBeams: boxBeams.build(),
      room: room.build(),
      stage: stage.build(),
      riser,
      air,
      delayWedge: delayWedge.build(),
      rearWedge: rearWedge.build(),
      seats: makeChairsSide(seatAt, MPP),
      dlyX,
      dlyY,
      rearX,
      rearY,
      rearAxisDeg,
      audFront,
      audEnd,
    };
  }, [w, floorY, ceilY, stageTop, stageX1, spkX, spkY, tiltDeg, vDeg, depth01, sloped, delayOn, stageW, lineArray, rearDelayOn, arrayBoxes, MPP, dlyA, dlyB]);

  // Side-plane heat map over the room's whole AIR (ceiling → floor, upstage
  // edge of the glass → the back): the same vertical-pattern × distance
  // model, continuous, quantized-jet bucketed — ≤32 Path nodes, rebuilt only
  // when a drive parameter changes, painted inside the air clip.
  const heat = useMemo(() => {
    const bucketPaths: SkPathT[] = Array.from({ length: JET_BUCKET_COUNT }, () => Skia.Path.Make());
    const x0 = 0;
    const x1 = w;
    const y0 = ceilY;
    const y1 = floorY;
    const srcs: { x: number; y: number; axis: number; half: number; refD: number; scale: number }[] = [];
    if (lineArray) {
      // Every box contributes its own tight beam; run-length merged into the
      // SAME ≤32 bucket paths, so the field the audience sees is the array SUM.
      for (const b of arrayBoxes) {
        // Normalized ∝ 1/√N (design+learning pass 2026-08-31) so the summed
        // "even coverage" state does not saturate the ramp red.
        srcs.push({ x: b.x, y: b.y, axis: (b.tilt * Math.PI) / 180, half: b.half, refD: w * 0.52, scale: (0.55 / Math.sqrt(arrayBoxes.length)) * b.gain });
      }
    } else {
      // Shorter reference distance (owner 2026-08-05): a single box falls into
      // the BLUE by the back of the audience — one box can't hold level over
      // depth (the teaching point). The line array / rear delay hold it.
      // Directivity (owner 2026-08-31): a 40° box throws, a 100° box dies —
      // normalized to the 60° all-rounder so the default look holds.
      srcs.push({ x: spkX, y: spkY, axis: (tiltDeg * Math.PI) / 180, half: vDeg / 2, refD: w * 0.3, scale: dirGain(vDeg / 2, 30) });
    }
    if (delayOn) {
      srcs.push({
        x: geo.dlyX,
        y: geo.dlyY,
        axis: (dlyAxisDeg * Math.PI) / 180,
        half: (((dlyB - dlyA) / 2) * 180) / Math.PI,
        refD: w * 0.3,
        scale: 0.4, // trimmed so its rows match the mid-house, not outshout it
      });
    }
    if (rearDelayOn) {
      // Distinct rear hanging speaker: its OWN heat contribution on the rear.
      srcs.push({ x: geo.rearX, y: geo.rearY, axis: (geo.rearAxisDeg * Math.PI) / 180, half: 22, refD: w * 0.32, scale: 0.32 });
    }
    // 192 × 120 cells, run-length merged per row into the ≤32 bucket paths.
    const COLS = 192;
    const ROWS = 120;
    const cw = (x1 - x0) / COLS;
    const ch = (y1 - y0) / ROWS;
    // Same hoisting as the top view: algebraically identical to
    // sideLevelSmooth(), with the per-source constants lifted out.
    for (let r = 0; r < ROWS; r++) {
      const py = y0 + (r + 0.5) * ch;
      addFieldRow(bucketPaths, COLS, x0, y0 + r * ch, cw, ch, (c) => {
        const px = x0 + (c + 0.5) * cw;
        let lvl = 0;
        for (let k = 0; k < srcs.length; k++) {
          const s = srcs[k];
          const vx = px - s.x;
          const vy = py - s.y;
          let d = Math.sqrt(vx * vx + vy * vy);
          if (d < 12) d = 12;
          let off = Math.atan2(vy, vx) - s.axis;
          if (off > Math.PI) off -= 2 * Math.PI;
          else if (off < -Math.PI) off += 2 * Math.PI;
          const rd = s.refD / d;
          lvl += s.scale * smoothEdge((Math.abs(off) * 180) / Math.PI, s.half) * rd * rd;
        }
        return Math.round(coverageT(lvl) * (JET_BUCKET_COUNT - 1));
      });
    }
    return bucketPaths;
  }, [w, ceilY, floorY, spkX, spkY, tiltDeg, vDeg, delayOn, geo.dlyX, geo.dlyY, lineArray, rearDelayOn, geo.rearX, geo.rearY, geo.rearAxisDeg, arrayBoxes, dlyA, dlyB, dlyAxisDeg]);

  const ringPhase = usePhaseClock(true, 0.22);
  const ringCenters = useMemo<RingCenter[]>(() => {
    const r: RingCenter[] = [];
    if (lineArray) {
      // The array's summed wavefront: one clean train from the hang centre,
      // tighter vertical spread than a single box.
      const a0 = arrayBoxes[0].tilt;
      const a1 = arrayBoxes[arrayBoxes.length - 1].tilt;
      r.push({ x: spkX, y: arrayMidY, dirDeg: (a0 + a1) / 2, maxR: w * 0.9, spreadDeg: a1 - a0 + 14 });
    } else {
      r.push({ x: spkX, y: spkY, dirDeg: tiltDeg, maxR: w * 0.85 });
    }
    // The delay box's OWN pattern (its heat wedge dlyA..dlyB), not the mains'
    // V PATTERN (audit row 16).
    if (delayOn) r.push({ x: geo.dlyX, y: geo.dlyY, dirDeg: dlyAxisDeg, maxR: w * 0.5, spreadDeg: ringSpreadDeg(((dlyB - dlyA) * 180) / Math.PI) });
    // Its own 44° pattern (half 22°, as its wedge and heat), + 30° like every box.
    if (rearDelayOn) r.push({ x: geo.rearX, y: geo.rearY, dirDeg: geo.rearAxisDeg, maxR: w * 0.42, spreadDeg: ringSpreadDeg(44) });
    return r;
  }, [spkX, spkY, arrayMidY, arrayBoxes, tiltDeg, w, delayOn, geo.dlyX, geo.dlyY, lineArray, rearDelayOn, geo.rearX, geo.rearY, geo.rearAxisDeg, dlyAxisDeg, dlyA, dlyB]);

  // What holds each single box up (never floating): the main on its stand or
  // its bridle + hoist, and both delay boxes on theirs.
  const rigs = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    if (!lineArray) p.addPath(rigPath(onStand ? 'stand' : 'fly', spkX, spkY, tiltDeg, cabScale, ceilY, stageTop));
    if (delayOn) p.addPath(rigPath('fly', geo.dlyX, geo.dlyY, dlyAxisDeg, cabScale * 0.86, ceilY, floorY));
    if (rearDelayOn) p.addPath(rigPath('fly', geo.rearX, geo.rearY, geo.rearAxisDeg, cabScale * 0.86, ceilY, floorY));
    return p.build();
  }, [lineArray, onStand, spkX, spkY, tiltDeg, cabScale, ceilY, stageTop, delayOn, geo.dlyX, geo.dlyY, dlyAxisDeg, rearDelayOn, geo.rearX, geo.rearY, geo.rearAxisDeg, floorY]);

  const roomClip = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.addRect(Skia.XYWHRect(0, 0, w, h));
    return p.build();
  }, [w, h]);
  const bar = useMemo(() => scaleBarPath(0, h + 10, 5), [h]);
  const barLabel = sceneToCanvas(5 * COVER_MPP, h + 10, w, h, ts);

  // Alignment overlay anchors: main front sweeps from the stage; rear front
  // hops from the rear speaker; both aim at the rear-row target.
  const alignPhase = usePhaseClock(rearDelayOn, 0.5);
  const rearTargetX = geo.audEnd - 8;
  // Flash the rear-delay speaker itself (owner 2026-08-05) — replaces the old
  // green pulse at the target rows. Brightest when it fires (fix-first 15).
  const { rearStart } = alignmentTiming(spkX, geo.rearX, rearTargetX, timeAligned);
  const rearFlash = useDerivedValue(() => {
    const g = (alignPhase.value / (2 * Math.PI)) % 1;
    return rearFlashLevel(g, rearStart);
  }, [alignPhase, rearStart]);

  return (
    <View style={{ width, height }}>
    <Canvas style={{ width, height, backgroundColor: BG }}>
     <Group transform={[{ scale: ts }]}>
      <Group transform={sceneTransform(w, h)}>
       <Group clip={roomClip}>
        {/* Room: ceiling line + gradient floor. */}
        <Path path={geo.room} color={GRID} style="stroke" strokeWidth={1.6} />
        <Floor w={w} y={floorY} h={h - floorY} />
        {/* Everything acoustic lives in the room's AIR: the field, the
            wavefronts and the beam rays stop at the floor, the risers, the
            deck and the ceiling. */}
        <Group clip={geo.air}>
          {heat.map((p, i) => (
            <Path key={i} path={p} color={JET_BUCKETS[i]} opacity={0.92} />
          ))}
          <WavefrontRings phase={ringPhase} centers={ringCenters} spreadDeg={ringSpreadDeg(vDeg)} />
          {/* Single-box rated-angle edges + axis, OR faint per-box array beams. */}
          {lineArray ? (
            <Path path={geo.boxBeams} color={ACCENT_YELLOW} style="stroke" strokeWidth={0.8} opacity={0.34} />
          ) : (
            <>
              <Path path={geo.wedgeFill} color={WAVE} style="stroke" strokeWidth={1} opacity={0.28} />
              <GlowStroke path={geo.axisLine} color={WAVE} width={1.4} opacity={0.6} />
            </>
          )}
          {delayOn ? <Path path={geo.delayWedge} color={ACCENT_BLUE} style="stroke" strokeWidth={1} opacity={0.3} /> : null}
          {rearDelayOn ? <Path path={geo.rearWedge} color={ACCENT_BLUE} style="stroke" strokeWidth={1} opacity={0.34} /> : null}
          {/* Delay-alignment race to the rear rows (slowed; measured along the floor). */}
          {rearDelayOn ? (
            <AlignmentOverlay phase={alignPhase} mainX={spkX} rearX={geo.rearX} targetX={rearTargetX} yTop={ceilY + 6} yBot={floorY - 2} aligned={timeAligned} />
          ) : null}
        </Group>
        {/* Stage block (the downstage end of the deck). */}
        <Path path={geo.stage}>
          <LinearGradient start={vec(4, stageTop)} end={vec(4, floorY)} colors={['#2b2d36', '#15161b']} />
        </Path>
        <Path path={geo.stage} color="#454854" style="stroke" strokeWidth={1.2} />
        {/* The seating risers (sloped rooms): one solid step per row. */}
        {sloped ? (
          <>
            <Path path={geo.riser}>
              <LinearGradient start={vec(0, floorY - 30)} end={vec(0, floorY)} colors={['#2b2d36', '#15161b']} />
            </Path>
            <Path path={geo.riser} color="#454854" style="stroke" strokeWidth={0.9} />
          </>
        ) : null}
        {/* The singer at a vocal stand — the house PlayerFigure at TRUE size,
            UPSTAGE of the PA (the mains sit downstage of every open mic, the
            way a real stage is laid out). */}
        <SingerAtStandSide lipX={8} deckY={stageTop} />
        {/* What holds every single box up: stand, or bridle + hoist. */}
        <Path path={rigs} color="#8a8f9c" style="stroke" strokeWidth={0.8} strokeCap="round" strokeJoin="round" />
        {/* The array's hoist line and fly bar. */}
        {lineArray ? (
          <>
            <SkLine p1={{ x: spkX - 4, y: arrayBoxes[0].y - 9 * boxScale - 2.2 }} p2={{ x: spkX - 4, y: ceilY }} color="#8a8f9c" strokeWidth={0.7} opacity={0.75} />
            <SkLine p1={{ x: spkX - 10 * boxScale * 1.4 - 2, y: arrayBoxes[0].y - 9 * boxScale - 1.6 }} p2={{ x: spkX + 2, y: arrayBoxes[0].y - 9 * boxScale - 1.6 }} color="#5a5e6a" strokeWidth={1.8} strokeCap="round" />
          </>
        ) : null}
        {/* Cabinets: single box, OR the splayed line-array hang. */}
        {lineArray ? (
          arrayBoxes.map((b, i) => <CabinetSide key={i} kind="array" x={b.x} y={b.y} tiltDeg={b.tilt} scale={boxScale} />)
        ) : (
          <CabinetSide x={spkX} y={spkY} tiltDeg={tiltDeg} scale={cabScale} />
        )}
        {delayOn ? <CabinetSide x={geo.dlyX} y={geo.dlyY} tiltDeg={dlyAxisDeg} scale={cabScale * 0.86} /> : null}
        {rearDelayOn ? (
          <Group opacity={rearFlash}>
            <CabinetSide x={geo.rearX} y={geo.rearY} tiltDeg={geo.rearAxisDeg} scale={cabScale * 0.86} />
          </Group>
        ) : null}
        {/* The audience: empty chairs at true size, facing the stage, always gray. */}
        <ChairsSide path={geo.seats} color={SEAT_LINE.gray} strokeWidth={Math.max(1.1, 0.03 * MPP)} />
       </Group>
       {/* 5-m scale bar under the room. */}
       <Path path={bar} color="#9aa0ad" style="stroke" strokeWidth={1.2} strokeCap="round" />
      </Group>
     </Group>
    </Canvas>
    <ScaleBarLabel at={barLabel} ts={ts} text="5 m" />
    {/* SPK-01 (owner 2026-11-15, "build waves 1 thru 3", D62): name the view, so
        the side view is never read as the top view, only shorter. Above the
        ceiling line, where nothing hangs. */}
    <RNText
      style={{
        position: 'absolute',
        left: 6 * ts,
        top: 3 * ts,
        fontFamily: fonts.oswaldSemiBold,
        fontSize: Math.max(9, 9.5 * ts),
        letterSpacing: 0.6,
        color: '#9aa0ad',
      }}
      {...fitValue(Math.max(9, 9.5 * ts))}
    >
      {SIDE_VIEW_LABEL}
    </RNText>
    </View>
  );
}
