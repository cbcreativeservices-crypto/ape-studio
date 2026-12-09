/**
 * Wave Physics Lab — Skia renderer (launch build, owner spec v4 §10.1;
 * visual standards docs/APE_VISUAL_STANDARDS_2026_07_29.md).
 *
 * EVERY exported signature below is the CONTRACT the module files are written
 * against — names + props kept exactly as the stub published them.
 *
 * All physics comes from waveEngine (pure math): imageSources / fieldAt /
 * fieldDb drive the heat map, arrivalsAt drives the arrival fan, modePressure
 * the standing-wave map, maekawaAttenuationDb the diffraction shadow, and
 * refractedRayHeight the refraction fan. Everything here is an ILLUSTRATIVE
 * geometric/analytic MODEL — badges live in the module files (§1.7).
 *
 * House idioms (small helpers COPIED from micspeaker/viz.tsx with provenance
 * comments — labs never import each other's viz):
 *   · quantized jet colormap, ≤32 bucket paths, horizontal run-length merging
 *   · WavefrontRings-style constant-speed ring trains in useDerivedValue
 *   · GlowStroke / Floor scene dressing, upper-left light, lab palette
 *
 * PERFORMANCE: heat maps are memoized per parameter set (never per frame);
 * per-frame work is worklet-safe useDerivedValue paths with FIXED node counts;
 * dragging rounds meters to 0.05 so the heat useMemo key (the rounded scene
 * JSON) changes at most once per 5 cm step — the map is never rebuilt more
 * than once per gesture frame.
 *
 * ONLY this file imports Skia (via wave/skiaGate.requireWaveViz()).
 */
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text as RNText, View } from 'react-native';
import {
  BlurMask,
  Canvas,
  Circle,
  ColorMatrix,
  DashPathEffect,
  Group,
  Image as SkImage,
  Line as SkLine,
  LinearGradient,
  Path,
  Rect,
  RoundedRect,
  Skia,
  vec,
} from '@shopify/react-native-skia';
// Skia's own useImage leaves a failed fetch as an unhandled rejection (Sentry
// APE-STUDIO-E) — the safe twin reads it as "not loaded".
import { useSafeSkiaImage } from '../../../lib/skiaSafeAssets';
import {
  cancelAnimation,
  Easing,
  useDerivedValue,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { fonts } from '../../../theme/tokens';
import { HeadIcon, aboveRotation } from '../../../features/lab/headIcons';
import { FigureHeadAt } from '../../../features/lab/figureHead';
// (figure V2, wave 7 of D78: the standing listener is a cast member from the front, 1.745 m as before)
import { PersonStandingFrontAt } from '../../../features/lab/figureV2Front';
import { castFor } from '../miking/lessons/shared/figureV2/cast';
import { heatColor, levelColor } from '../../../features/tools/levelColor';
import { useScrollLock } from '../LabShell';
import { HEAT_SETTLE_MS, heatGridDims } from './heatGrid';
import { sceneNameTags, type NameTags } from './sceneNameTags';
import { StageAspectReport, useStageTextScale } from '../rack/stageAspect';
import { GestureExclusionZone, STAGE_BAND_DP } from '../../../../modules/ape-gesture-exclusion';
import {
  MATERIALS,
  alphaAt,
  arrivalsAt,
  directivityGain,
  fieldAt,
  fieldDb,
  fieldDbPrepared,
  imageSources,
  maekawaAttenuationDb,
  prepareField,
  modePressure,
  refractedRayHeight,
  speedOfSound,
  type MaterialKey,
  type WaveScene,
  type WaveSource,
} from './waveEngine';
import {
  PULSE_MS,
  nodeState,
  pulseDelayPx,
  pulseSourceGain,
  pulseTopLevelDb,
  pulseFront,
  pulsePaceLen,
  pulseRingRadius,
  pulseTimeEnv,
  RING_GLOW_TRAINS,
  ringFade,
  ringPhaseOffset,
  ringTrainFrac,
  ringTrainGroups,
  type TraceRay,
} from './pulseTracer';

/** Side-view scenes (barrier, gradient) keep the L glass's shape in FULL
 *  SCREEN so their ground line and sky stay where the learner saw them. */
const SIDE_SCENE_ASPECT = 1.5;
export { usePhaseClock, useVizClock } from '../foundations/viz';

// ── Lab palette (same tokens as micspeaker/viz.tsx — visual standards §3) ────
const BG = '#0c0c0f';
const GRID = '#3a3b46';
const WAVE = '#ffc64d'; // amber accents / direct energy
const ACCENT_BLUE = '#6fa8ff'; // energy / 1st reflections
const ACCENT_GREEN = '#5bff85'; // good / listener tint
const LINE = '#d7dbe2'; // line-art icon stroke (head-icon spec)
const HEAD_PLATE = 'rgba(9,10,14,0.62)'; // ONLY fill the head icons allow
const BODY_HI = '#4a4d58';
const BODY_LO = '#1e1f26';

type SkPathT = ReturnType<typeof Skia.Path.Make>;

// ── Colormaps ────────────────────────────────────────────────────────────────
// The SPL heat map uses the app-wide amplitude ramp (levelColor heatColor:
// red = loud → blue = quiet), so it matches every meter, waveform and the
// other labs' heat maps (owner 2026-08-02). The MODAL pressure map keeps its
// own DIVERGING ramp below — it shows pressure SIGN (±), not loudness.

type RampStop = { t: number; rgb: [number, number, number] };

// Diverging ramp for MODAL pressure maps: bright ice blue at strong negative
// pressure, near-black at the nulls, warm amber at strong positive — so the
// nodal lines read as dark valleys between the two pressure signs.
const MODAL_STOPS: RampStop[] = [
  { t: 0.0, rgb: [140, 196, 255] },
  { t: 0.3, rgb: [42, 84, 176] },
  { t: 0.5, rgb: [8, 9, 14] },
  { t: 0.7, rgb: [156, 84, 24] },
  { t: 1.0, rgb: [255, 190, 92] },
];

function rampColor(stops: RampStop[], t01: number): string {
  const t = Math.max(0, Math.min(1, t01));
  let i = 0;
  while (i < stops.length - 2 && t > stops[i + 1].t) i++;
  const a = stops[i];
  const b = stops[i + 1];
  const f = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t)));
  const mix = (k: 0 | 1 | 2) => Math.round(a.rgb[k] + (b.rgb[k] - a.rgb[k]) * f);
  return `rgb(${mix(0)},${mix(1)},${mix(2)})`;
}

/** SPL heat-map colormap, t01 ∈ [0,1] (0 = quiet, 1 = loud) → the app-wide
 *  amplitude ramp. Kept named jetColor for the module legends that import it. */
export function jetColor(t01: number): string {
  return heatColor(t01);
}

/** Diverging modal colormap, t01 ∈ [0,1] (0 = −1 pressure, 1 = +1). */
export function modalColor(t01: number): string {
  return rampColor(MODAL_STOPS, t01);
}

// 64 colour steps (was 32): at 2–3× FULL SCREEN the 32 steps showed as
// stripes on the smooth standing-wave map (walkthrough 2026-09-26). The map
// is rebuilt only on a parameter change, so the cost is paths, not frames.
const BUCKET_N = 64;
const JET_BUCKETS: string[] = Array.from({ length: BUCKET_N }, (_, i) => jetColor(i / (BUCKET_N - 1)));

/** Walk one row of a quantized field and emit ONE rect per contiguous run of
 *  same-bucket cells. Copied from micspeaker/viz.tsx (addFieldRow) — this
 *  horizontal RUN-LENGTH MERGE is what keeps a ~20 000-cell field down to a
 *  few thousand Skia rects. The +0.5 overlap kills hairline seams. */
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
      buckets[runIdx].addRect(Skia.XYWHRect(x0 + runStart * cw, y, (c - runStart) * cw + 0.5, ch + 0.5));
      runIdx = idx;
      runStart = c;
    }
  }
  buckets[runIdx].addRect(Skia.XYWHRect(x0 + runStart * cw, y, (cols - runStart) * cw + 0.5, ch + 0.5));
}

/** Glow + crisp double-stroke for a styled curve (copied from micspeaker/viz). */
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

/** Floor strip: gradient ground + edge line (copied from micspeaker/viz). */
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

/** A standing person, front view, drawn to a real height (feet at `gy`,
 *  `u` = px per metre) — for side-view scenes where the figure must stay in
 *  proportion with the speaker and the barrier (owner 2026-09-26: "the
 *  speaker, human figure and height all stay in correct proportional
 *  dimensions"). 1.75 m tall. The BODY contour only: the head is the figure's
 *  own skin-silhouette head, <StandingHead/> (head fix 2026-10-08 — a head on
 *  a body is never the line-art icon and never a circle). */
function appendStanding(p: SkPathT, x: number, gy: number, u: number) {
  const P = (dx: number, h: number): [number, number] => [x + dx * u, gy - h * u];
  const pts: [number, number][] = [
    P(-0.05, 1.5), P(-0.19, 1.45), P(-0.24, 1.36), P(-0.26, 0.86), P(-0.2, 0.86),
    P(-0.19, 1.2), P(-0.17, 0.82), P(-0.15, 0.0), P(-0.04, 0.0), P(0, 0.76),
    P(0.04, 0.0), P(0.15, 0.0), P(0.17, 0.82), P(0.19, 1.2), P(0.2, 0.86),
    P(0.26, 0.86), P(0.24, 1.36), P(0.19, 1.45), P(0.05, 1.5),
  ];
  pts.forEach(([px, py], i) => (i === 0 ? p.moveTo(px, py) : p.lineTo(px, py)));
  p.close();
}

/** The standing listener's height, crown to floor (appendStanding + StandingHead: the head centred 1.63 m
 *  up, 0.23 m crown to chin), mm — the cast member drawn in its place is drawn this tall. */
const STANDING_MM = 1745;

/** The head of appendStanding's figure: centred 1.63 m up, a true 0.23 m
 *  crown→chin, its neck down into the 1.5 m shoulder line. */
function StandingHead({ x, gy, u }: { x: number; gy: number; u: number }) {
  return <FigureHeadAt view="front" cx={x} cy={gy - 1.63 * u} h={0.23 * u} neckTo={gy - 1.49 * u} minContour={0.6} />;
}

/** A handheld/stand microphone seen from above, grille toward +x, rotated
 *  to `angle` (rad). Body 18 × 5 units, grille ⌀ 9 — a real object, not a dot. */
function MicTopGlyph({ x, y, angle, s }: { x: number; y: number; angle: number; s: number }) {
  const parts = useMemo(() => {
    const body = Skia.PathBuilder.Make();
    body.addRRect(Skia.RRectXY(Skia.XYWHRect(-19 * s, -2.5 * s, 16 * s, 5 * s), 2.2 * s, 2.2 * s));
    const mesh = Skia.PathBuilder.Make();
    for (const d of [-2.4, 0, 2.4]) {
      mesh.moveTo(d * s, -4 * s);
      mesh.lineTo(d * s, 4 * s);
      mesh.moveTo(-4 * s, d * s);
      mesh.lineTo(4 * s, d * s);
    }
    return { body: body.build(), mesh: mesh.build() };
  }, [s]);
  return (
    <Group transform={[{ translateX: x }, { translateY: y }, { rotate: angle }]}>
      <Path path={parts.body}>
        <LinearGradient start={vec(0, -2.5 * s)} end={vec(0, 2.5 * s)} colors={[BODY_HI, BODY_LO]} />
      </Path>
      <Path path={parts.body} color="#5a5e6a" style="stroke" strokeWidth={0.8 * s} />
      <Circle cx={0} cy={0} r={4.6 * s} color="#8d94a1" />
      <Group clip={Skia.RRectXY(Skia.XYWHRect(-4.6 * s, -4.6 * s, 9.2 * s, 9.2 * s), 4.6 * s, 4.6 * s)}>
        <Path path={parts.mesh} color="#3a3e48" style="stroke" strokeWidth={0.6 * s} />
      </Group>
      <Circle cx={0} cy={0} r={4.6 * s} color="#c9ced8" style="stroke" strokeWidth={0.8 * s} />
    </Group>
  );
}

/** Line-art bust over a readability plate (LineBusts idiom, micspeaker/viz). */
function LineBust({ path, stroke, sw }: { path: SkPathT; stroke: string; sw: number }) {
  return (
    <Group>
      <Path path={path} color={HEAD_PLATE} />
      <Path path={path} color={stroke} style="stroke" strokeWidth={sw} strokeCap="round" strokeJoin="round" />
    </Group>
  );
}

// ── Owner line-art icons (real uploaded assets — NOT redrawn) ────────────────
// The crossed-claves source icon and the front/side head icons the owner
// supplied (assets/icons/*). Those PNGs are keyed to transparency straight from
// the owner's exact pixels (luminance → alpha), so nothing is reinterpreted —
// the sticks cross exactly as drawn. Rendered as TINTED Skia images: a
// ColorMatrix recolors every pixel to the accent and keeps the source alpha,
// so ONE asset serves every tint (owner 2026-08-02, replacing the old buildClaves
// / ListenerGlyph vector redraws that distorted the crossing).
const ICON_HEAD_FRONT = require('../../../../assets/icons/head-front.png');

const HEAD_SIZE = 28; // listener head icon box on side views / fallback, px
// REAL SIZES for top-view room objects (owner 2026-09-26: "make sure …
// speakers, heads, heights, and display stated dimensions are all
// proportional"). Every room glyph is sized from the room's px-per-metre, so
// a head is a head-width whatever the room size. A small px FLOOR (× the stage
// scale) keeps an object findable when a huge room makes it sub-visible —
// the only place the drawing is allowed to be bigger than life.
const REAL_HEAD_ICON_M = 0.38; // icon box whose drawn head is ≈ 0.2 m wide
const REAL_PA_FACE_M = 0.55; // PA cabinet front width
const REAL_POINT_SPK_M = 0.45; // small point-source speaker width
const REAL_SUB_M = 0.75; // sub cabinet width
const REAL_MIC_M = 0.18; // handheld/stand mic length
const REAL_ARRAY_BOX_H_M = 0.5; // line-array box height = the model's 0.5 m pitch (boxes touch)
const REAL_ARRAY_BOX_D_M = 0.55; // line-array box depth (section view)
const FLOOR_HEAD_PX = 14;
const FLOOR_SPK_PX = 8;
const FLOOR_MIC_PX = 9;

type SkImageT = ReturnType<typeof useSafeSkiaImage>;

/** Color matrix that recolors every pixel to `hex` and KEEPS the source alpha
 *  (the transparent line-art asset takes on the accent). */
function tintMatrix(hex: string): number[] {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return [0, 0, 0, 0, r, 0, 0, 0, 0, g, 0, 0, 0, 0, b, 0, 0, 0, 1, 0];
}
const PLATE_MATRIX = tintMatrix('#0a0b0e'); // dark soft backing for readability

/** Draw an owner icon centered at (cx,cy), longest side = `size` px, tinted to
 *  `color`. `plate` lays a blurred dark copy behind so the line art stays
 *  legible over the heat field (the head-icon plate idiom, image form). */
function IconMark({
  image,
  cx,
  cy,
  size,
  color,
  opacity = 1,
  plate = false,
}: {
  image: SkImageT;
  cx: number;
  cy: number;
  size: number;
  color: string;
  opacity?: number;
  plate?: boolean;
}) {
  if (!image) return null;
  const s = size / Math.max(image.width(), image.height());
  const w = image.width() * s;
  const h = image.height() * s;
  const x = cx - w / 2;
  const y = cy - h / 2;
  return (
    <Group opacity={opacity}>
      {plate ? (
        <SkImage image={image} x={x - 1} y={y - 1} width={w + 2} height={h + 2} fit="contain">
          <ColorMatrix matrix={PLATE_MATRIX} />
          <BlurMask blur={3} style="normal" />
        </SkImage>
      ) : null}
      <SkImage image={image} x={x} y={y} width={w} height={h} fit="contain">
        <ColorMatrix matrix={tintMatrix(color)} />
      </SkImage>
    </Group>
  );
}

// ── Contract types (v4 §10.1 launch set — unchanged from the stub) ───────────

/** Toggleable visual layers (v4 §10.1 launch set). */
export type WaveLayers = {
  /** Animated pressure wavefronts expanding from each source + image rays. */
  pressure: boolean;
  /** Static-per-param SPL heat map (jet colormap) of the interference field. */
  heat: boolean;
  /** Image-source reflection ray paths source→wall→listener. */
  rays: boolean;
  /** Time-of-arrival markers at the listener. */
  arrivals: boolean;
};

export type RoomSceneProps = {
  scene: WaveScene;
  width: number;
  height?: number;
  freq: number;
  layers: WaveLayers;
  phase: SharedValue<number>;
  /** 'interference' = complex field of the sources (default) ·
   *  'modal' = standing-wave pattern for the given (nx, ny). */
  mode?: 'interference' | 'modal';
  modal?: { nx: number; ny: number };
  /**
   * Index of a wall fitted with a WORKING diffuser, or null for an all-specular
   * room. Walls: 0 = top (y=0), 1 = right, 2 = bottom, 3 = left — the indices
   * marchWall returns.
   *
   * Owner ruling 2026-09-13, closing a punch-list item open since August: the
   * Diffusion module's DEPTH fader and DIFFUSER toggle changed the bezel and
   * nothing else, because `diffuser`/`depth` never reached the drawing and this
   * renderer had no notion of a scattering wall. The caller passes the wall only
   * when the diffuser is fitted AND the frequency is above its design ƒ
   * (c / 2·depth), so DEPTH becomes visible: it sets the threshold at which the
   * picture stops being a mirror.
   */
  scatterWall?: number | null;
  selectedId?: string | null;
  onDragSource?: (id: string, x: number, y: number) => void;
  onDragListener?: (x: number, y: number) => void;
  onSelect?: (id: string | null) => void;
  /** Draw the listener as a MICROPHONE (top view, aimed at the nearest
   *  source) instead of a head — the Comb lab is about a mic (2026-09-26). */
  listenerKind?: 'head' | 'mic';
  /** SECTION (side) view — the Line Array: speaker boxes drawn in section at
   *  true size and the listener as a standing person (2026-09-26). */
  sectionView?: boolean;
  /** Extra measurement points a module READS (e.g. Cardioid's rear probe) —
   *  drawn so a printed number never refers to an invisible spot. */
  probes?: { x: number; y: number; label: string }[];
  /** The −6 dB coverage edges of a speaker (Coverage): two dashed lines from
   *  the source at aim ± half, across the room — the printed EFF angle,
   *  drawn (2026-09-26). Angles in the source aim convention (0 = +y). */
  coverageEdges?: { x: number; y: number; aimDeg: number; halfDeg: number } | null;
  /** Object labels in scene metres (Cardioid: FRONT / REAR · Ø · ms /
   *  AUDIENCE ↓) — 9 pt on a dark plate so they read over any map colour.
   *  `side` puts the label right of the point (default) or centred on it. */
  labels?: { x: number; y: number; text: string; color?: string; side?: 'right' | 'center' }[];
  /** Per-source DELAY bars (Beam Steering): an amber bar behind each box
   *  (toward −y), length ∝ that box's delay — the linear delay gradient made
   *  visible as a staircase (2026-09-26). Scene metres; `maxLenM` = the
   *  longest bar. */
  delayBars?: { bars: { x: number; y: number; ms: number }[]; maxLenM: number } | null;
  /** One sound path to single out (Echo: source → far wall → listener),
   *  drawn as a bright amber polyline over the rays. Scene metres. */
  highlightPath?: { x: number; y: number }[] | null;
  /** Fade each reflection order's rays and arrows with the energy it still has
   *  at this frequency (Reflection, Absorption). Default off. */
  raysShowLoss?: boolean;
  /** Display names for the four walls [top, right, bottom, left], overriding
   *  the material label (Echo's canyon: ROCK, drawn and modelled as concrete).
   *  null = keep the material's own label. */
  wallLabels?: (string | null)[];
  /** Receives the pulse clock (0→1 per pulse, linear, repeating) while the
   *  pulse tracer runs, or null when it stops — so a host graph can move in
   *  step with the balls (Reverb's decay playhead, 2026-09-26). */
  onPulseClock?: (clock: SharedValue<number> | null) => void;
  /** OUTSIDE THE ROOM (Room Builder, 2026-09-26: "the user needs to
   *  understand what their neighbors get to hear and not"). A zone `marginM`
   *  metres wide is drawn around the room; the pulse ring continues out
   *  through it, coloured on the loudness ramp by the level that got THROUGH
   *  each wall (`tlDb` [top, right, bottom, left] at the current frequency)
   *  and falling with distance toward blue. */
  outside?: { marginM: number; tlDb: [number, number, number, number] } | null;
  /** Wall strip depth on the glass, px (default 9). The Absorption lab draws
   *  its walls deeper so each material reads in section (owner 2026-09-26). */
  wallT?: number;
  /** A quadratic-residue diffuser FITTED to a wall (drawn whether or not it is
   *  scattering at this ƒ — the object is there either way; `scatterWall` is
   *  what says it is working). Well depths follow `depthM` (owner 2026-09-26:
   *  "draw the diffuser on the wall"). */
  diffuserPanel?: { wall: number; depthM: number } | null;
  /** Fires true when an object drag starts, false on release/terminate — hosts
   *  wire this to their scroll-lock so the drag beats the ScrollView. Usually
   *  unneeded: RoomSceneView also locks via the ScrollLockProvider context. */
  onDragActive?: (active: boolean) => void;
  /** ON-PICTURE NAMES (lab fix round 2026-11-14, G1/G1b S3 + S10: "speaker and
   *  mic/listener are ~6 px marks with no labels"; Module 12's labels are the
   *  model). By default every visible source and the listener carry a short
   *  name beside the glyph (sceneNameTags). `sources[id]` renames one source
   *  (null hides its tag, e.g. when the module draws its own label);
   *  `listener` renames the listener (null hides it). `false` = no tags. */
  nameTags?: NameTags;
};

// ── Room geometry: meters → px ───────────────────────────────────────────────

const WALL_T = 9; // default wall strip depth on the glass, px (× ts in FULL SCREEN)
const ROOM_MARGIN = 30; // canvas margin so wall strips + labels fit

type RoomGeo = { x0: number; y0: number; x1: number; y1: number; pxPerM: number; wPx: number; hPx: number; diag: number };

function roomGeo(scene: WaveScene, width: number, height: number, margin = ROOM_MARGIN): RoomGeo {
  const pxPerM = Math.max(
    1,
    Math.min((width - margin * 2) / scene.w, (height - margin * 2) / scene.h),
  );
  const wPx = scene.w * pxPerM;
  const hPx = scene.h * pxPerM;
  const x0 = (width - wPx) / 2;
  const y0 = (height - hPx) / 2;
  return { x0, y0, x1: x0 + wPx, y1: y0 + hPx, pxPerM, wPx, hPx, diag: Math.hypot(wPx, hPx) };
}

/** Heat-map memo key: the scene with every draggable coordinate ROUNDED to
 *  0.05 m. The drag handler rounds to the same grid before calling back, so a
 *  gesture only changes this key (→ rebuilds the map) once per 5 cm step. */
function sceneKey(scene: WaveScene): string {
  const r = (v: number) => Math.round(v / 0.05) * 0.05;
  return JSON.stringify({
    w: scene.w,
    h: scene.h,
    b: scene.boundary,
    t: scene.tempC,
    l: [r(scene.listener.x), r(scene.listener.y)],
    s: scene.sources.map((s) => [
      s.id, r(s.x), r(s.y), s.freq, s.levelDb, s.delayMs, s.polarity, s.kind,
      s.aimDeg ?? 0, s.coverageDeg ?? 90, s.muted ? 1 : 0,
    ]),
  });
}

// ── Wall strips: each material drawn in SECTION ─────────────────────────────
// The strip is the wall seen from above, cut through — so each material shows
// what it physically is (owner 2026-09-26: "I want better … (static) of the
// materials … thicken the edge (wall) thickness so that material inside could
// be better visualized"). Illustrative, not to scale: a 5 cm foam panel is not
// drawn 5 cm deep. Treatments sit on a backing wall (grey band on the outside)
// so the picture says "treatment ON a wall", which is what α describes.

/** Deterministic 0..1 noise — the texture must not shimmer between renders. */
function wallNoise(i: number, b: number, salt: number): number {
  const v = Math.sin(i * 127.1 + b * 311.7 + salt * 74.7) * 43758.5453;
  return v - Math.floor(v);
}

const WALL_BACKING = '#4b4e57'; // the structural wall behind a treatment
const WALL_POST = '#3a3c43'; // corner posts where two strips meet

type WallPiece = { path: SkPathT; color: string; width?: number; opacity: number; dash?: [number, number] };

/** Boundary strips: [top, right, bottom, left], `T` px deep. The inner-edge
 *  line brightness encodes REFLECTIVITY (1 − α at the current frequency) —
 *  reflective glass glints, absorptive fiberglass goes matte. */
/** QRD well sequence for N = 7: sₙ = n² mod 7. Well depth ∝ sₙ. */
const QRD7 = [0, 1, 4, 2, 2, 4, 1];
/** The Diffusion lab's DEPTH range, m — maps the panel's depth into the strip. */
const QRD_DEPTH_MIN = 0.05;
const QRD_DEPTH_MAX = 0.6;

function buildWalls(
  scene: WaveScene,
  geo: RoomGeo,
  freq: number,
  T: number,
  panel?: { wall: number; depthM: number } | null,
  section = false,
  /** The material IS the partition (Room Builder's outside view): no grey
   *  backing wall behind curtains / foam / fiberglass, so the drawing agrees
   *  with what the outside rings show gets through (2026-09-26). */
  standalone = false,
): WallPiece[] {
  const { x0, y0, x1, y1, pxPerM } = geo;
  const u = T / WALL_T; // detail scale: 1 on a default glass wall, grows with depth and zoom
  const pieces: WallPiece[] = [];
  const fill = (path: SkPathT, color: string, opacity = 1) => pieces.push({ path, color, opacity });
  const stroke = (path: SkPathT, color: string, width: number, opacity = 1) => pieces.push({ path, color, width, opacity });
  for (let b = 0; b < 4; b++) {
    const mat = scene.boundary[b];
    // Inner edge (room side) start/end, along unit, and normal INTO the strip.
    const horiz = b === 0 || b === 2;
    const sx = horiz ? x0 : b === 3 ? x0 : x1;
    const sy = horiz ? (b === 0 ? y0 : y1) : y0;
    const len = horiz ? x1 - x0 : y1 - y0;
    const ax = horiz ? 1 : 0;
    const ay = horiz ? 0 : 1;
    const nx = horiz ? 0 : b === 3 ? -1 : 1;
    const ny = horiz ? (b === 0 ? -1 : 1) : 0;
    // (t along the wall, d depth from the room face) → canvas px.
    const P = (t: number, d: number): [number, number] => [sx + ax * t + nx * d, sy + ay * t + ny * d];
    const poly = (pts: [number, number][]) => {
      const path = Skia.PathBuilder.Make();
      pts.forEach(([t, d], i) => {
        const [px, py] = P(t, d);
        if (i === 0) path.moveTo(px, py);
        else path.lineTo(px, py);
      });
      path.close();
      return path.build();
    };
    const band = (d0: number, d1: number) => poly([[0, d0], [len, d0], [len, d1], [0, d1]]);
    const seg = (path: SkPathT, t0: number, d0: number, t1: number, d1: number) => {
      const [qx0, qy0] = P(t0, d0);
      const [qx1, qy1] = P(t1, d1);
      path.moveTo(qx0, qy0);
      path.lineTo(qx1, qy1);
    };

    if (mat === 'open') {
      // Opening: no strip at all — a dashed gap along the boundary.
      const dashP = Skia.PathBuilder.Make();
      dashP.moveTo(sx, sy);
      dashP.lineTo(sx + ax * len, sy + ay * len);
      pieces.push({ path: dashP.build(), color: '#7d828f', width: 1.6 * u, opacity: 0.8, dash: [8 * u, 7 * u] });
      continue;
    }

    if (panel && panel.wall === b) {
      // Quadratic-residue diffuser: a row of wooden wells of different depths
      // (sₙ = n² mod 7, repeating) on the structural wall. Deeper panel =
      // deeper wells = scatters lower (ƒmin = c / 2·depth). The deepest well
      // is the printed DEPTH to scale (owner 2026-09-26: proportional), capped
      // at the strip.
      const D = Math.max(1.5 * u, Math.min(T, panel.depthM * pxPerM));
      fill(band(D, T), WALL_BACKING);
      fill(band(0, D), '#0c0d10');
      const ww = Math.max(4 * u, len / 42);
      const wood = Skia.PathBuilder.Make();
      const fins = Skia.Path.Make();
      let n = 0;
      for (let t = 0; t < len - 0.5; t += ww, n++) {
        const t1 = Math.min(len, t + ww);
        const bottom = (QRD7[n % 7] / 4) * D;
        wood.addPath(poly([[t, bottom], [t1, bottom], [t1, D], [t, D]]));
        seg(fins, t, 0, t, D);
      }
      seg(fins, len, 0, len, D);
      fill(wood.build(), '#7a5534');
      stroke(fins, '#b0824f', 0.9 * u, 1);
    } else if (mat === 'concrete') {
      // Poured slab: grey with aggregate stones.
      fill(band(0, T), '#4b4e57');
      const lite = Skia.Path.Make();
      const dark = Skia.Path.Make();
      const n = Math.floor(len / (3.2 * u));
      for (let i = 0; i < n; i++) {
        const [cx, cy] = P(wallNoise(i, b, 1) * len, (0.15 + 0.7 * wallNoise(i, b, 2)) * T);
        (i % 2 ? lite : dark).addCircle(cx, cy, (0.45 + 0.75 * wallNoise(i, b, 3)) * u);
      }
      fill(lite, '#70747e', 0.85);
      fill(dark, '#33353c', 0.9);
    } else if (mat === 'glass') {
      // Window: dark frame depth, a pale pane with glints, mullions.
      fill(band(0, T), '#16232e');
      fill(band(0.3 * T, 0.62 * T), '#8fc6e6', 0.32);
      const glint = Skia.Path.Make();
      seg(glint, len * 0.1, 0.38 * T, len * 0.42, 0.38 * T);
      seg(glint, len * 0.58, 0.38 * T, len * 0.7, 0.38 * T);
      stroke(glint, '#ffffff', 0.8 * u, 0.6);
      const mull = Skia.Path.Make();
      const S = Math.max(40 * u, len / 5);
      for (let t = S; t < len - S * 0.3; t += S) seg(mull, t, 0, t, T);
      stroke(mull, '#3a4a58', 1.8 * u, 1);
    } else if (mat === 'drywall') {
      // Stud wall: gypsum board each side of a hollow cavity, studs every 40 cm.
      fill(band(0, T), '#1a1b20');
      fill(band(0, 0.26 * T), '#a8a49a');
      fill(band(0.8 * T, T), '#a8a49a', 0.7);
      const S = Math.max(10 * u, 0.4 * pxPerM);
      const sw = Math.max(1.5 * u, 0.1 * S);
      const studs = Skia.PathBuilder.Make();
      for (let t = S / 2; t < len - sw; t += S) studs.addPath(poly([[t, 0.26 * T], [t + sw, 0.26 * T], [t + sw, 0.8 * T], [t, 0.8 * T]]));
      fill(studs.build(), '#7a5a3a');
    } else if (mat === 'wood') {
      // Panelling: planks with seams and running grain.
      fill(band(0, T), '#6b4a2c');
      const seams = Skia.Path.Make();
      let k = 0;
      for (let t = 14 * u; t < len - 4 * u; t += (14 + 6 * wallNoise(k++, b, 4)) * u) seg(seams, t, 0, t, T);
      stroke(seams, '#3e2a18', 0.9 * u, 0.9);
      const grain = Skia.PathBuilder.Make();
      [0.25, 0.5, 0.75].forEach((dd, g) => {
        for (let t = 0; t <= len; t += 2 * u) {
          const [gx, gy] = P(t, dd * T + 0.07 * T * Math.sin(t / (6 * u) + g * 1.9));
          if (t === 0) grain.moveTo(gx, gy);
          else grain.lineTo(gx, gy);
        }
      });
      stroke(grain.build(), '#95693e', 0.7 * u, 0.7);
    } else if (mat === 'curtain') {
      // Heavy drape hung off the wall: pleated fabric, an air gap, the wall.
      fill(band(0, T), '#101116');
      if (!standalone) fill(band(0.8 * T, T), WALL_BACKING);
      const pleat = Skia.PathBuilder.Make();
      const hi = Skia.PathBuilder.Make();
      const Pd = 9 * u;
      for (let t = 0; t <= len; t += 0.8 * u) {
        const d = 0.4 * T + 0.26 * T * Math.sin((2 * Math.PI * t) / Pd);
        const [px, py] = P(t, d);
        const [hx, hy] = P(t, d - 0.08 * T);
        if (t === 0) {
          pleat.moveTo(px, py);
          hi.moveTo(hx, hy);
        } else {
          pleat.lineTo(px, py);
          hi.lineTo(hx, hy);
        }
      }
      stroke(pleat.build(), '#7a68ad', Math.max(1.4 * u, 0.14 * T), 1);
      stroke(hi.build(), '#bfb0ea', 0.5 * u, 0.5);
    } else if (mat === 'carpet') {
      // Backing + underlay, then a dense pile facing the room.
      fill(band(0, T), '#241a13');
      fill(band(0.62 * T, T), '#3a2d23');
      const pileA = Skia.Path.Make();
      const pileB = Skia.Path.Make();
      let i = 0;
      for (let t = 0.8 * u; t < len; t += 1.6 * u, i++) {
        const lean = (wallNoise(i, b, 5) - 0.5) * 1.4 * u;
        seg(i % 2 ? pileA : pileB, t, 0.62 * T, t + lean, (0.06 + 0.12 * wallNoise(i, b, 6)) * T);
      }
      stroke(pileA, '#8a6a4f', 0.8 * u, 0.95);
      stroke(pileB, '#6a4f3b', 0.8 * u, 0.95);
    } else if (mat === 'foam') {
      // Wedge foam on the wall: the sawtooth profile everyone recognises.
      fill(band(0, T), '#101116');
      if (!standalone) fill(band(0.82 * T, T), WALL_BACKING);
      const Pw = Math.max(6 * u, 0.8 * T);
      const body: [number, number][] = [[0, 0.82 * T], [0, 0.5 * T]];
      const lit = Skia.PathBuilder.Make();
      for (let t = 0; t < len; t += Pw) {
        const tip = Math.min(len, t + Pw / 2);
        const end = Math.min(len, t + Pw);
        body.push([tip, 0.05 * T], [end, 0.5 * T]);
        lit.addPath(poly([[t, 0.5 * T], [tip, 0.05 * T], [tip, 0.5 * T]]));
      }
      body.push([len, 0.82 * T]);
      fill(poly(body), '#353a44');
      fill(lit.build(), '#4c5360', 0.95);
    } else if (mat === 'fiberglass') {
      // Fabric-wrapped rigid panel on stand-offs: fibrous core, air gap, wall.
      fill(band(0, T), '#101116');
      if (!standalone) fill(band(0.84 * T, T), WALL_BACKING);
      fill(band(0.06 * T, 0.62 * T), '#9c7b46');
      fill(band(0, 0.06 * T), '#4a4552');
      const clips = Skia.Path.Make();
      for (let t = 12 * u; t < len; t += 24 * u) seg(clips, t, 0.62 * T, t, 0.84 * T);
      stroke(clips, '#6b6e78', 1.4 * u, 1);
      const fibA = Skia.Path.Make();
      const fibB = Skia.Path.Make();
      const n = Math.floor(len / (1.8 * u));
      for (let i = 0; i < n; i++) {
        const t = wallNoise(i, b, 7) * len;
        const d = (0.12 + 0.44 * wallNoise(i, b, 8)) * T;
        const ang = wallNoise(i, b, 9) * Math.PI;
        const r = 1.4 * u;
        seg(i % 2 ? fibA : fibB, t - Math.cos(ang) * r, d - Math.sin(ang) * r * 0.5, t + Math.cos(ang) * r, d + Math.sin(ang) * r * 0.5);
      }
      stroke(fibA, '#d4b37c', 0.5 * u, 0.6);
      stroke(fibB, '#6e5530', 0.5 * u, 0.6);
    } else if (mat === 'audience' && section) {
      // SECTION view (Line Array floor): the audience FLOOR — rows of seats
      // seen from the side. No heads: the standing listener is the audience
      // member here, and heads in the strip put them "standing on the
      // audience's heads" (QA 2026-09-26).
      fill(band(0, T), '#1a1d26');
      const chairs = Skia.Path.Make();
      const S = Math.max(7 * u, 0.62 * T);
      for (let t = S / 2; t < len - S / 3; t += S) {
        seg(chairs, t + 0.22 * T, 0.15 * T, t + 0.22 * T, 0.85 * T); // seat back
        seg(chairs, t - 0.18 * T, 0.5 * T, t + 0.22 * T, 0.5 * T); // seat
      }
      stroke(chairs, '#3b4256', 1.1 * u, 1);
    } else if (mat === 'audience') {
      // A seated row from above, drawn as SEATING without people (head fix
      // 2026-10-08, owner decision 3: a crowd this dense is never a row of
      // circle "heads"): a seat pan per place, its backrest on the wall side.
      fill(band(0, T), '#14161d');
      fill(band(0.82 * T, T), '#2a2f3d');
      const pans = Skia.Path.Make();
      const backs = Skia.Path.Make();
      const S = Math.max(7 * u, 0.62 * T);
      const place = (into: SkPathT, t: number, d: number, along: number, deep: number, r: number) => {
        const [cx, cy] = P(t, d);
        const wR = horiz ? along : deep;
        const hR = horiz ? deep : along;
        into.addRRect(Skia.RRectXY(Skia.XYWHRect(cx - wR / 2, cy - hR / 2, wR, hR), r, r));
      };
      for (let t = S / 2; t < len - S / 3; t += S) {
        place(pans, t, 0.42 * T, 0.5 * T, 0.4 * T, 0.08 * T);
        place(backs, t, 0.7 * T, 0.56 * T, 0.12 * T, 0.05 * T);
      }
      fill(pans, '#3b4256');
      fill(backs, '#5a6278', 0.9);
    }

    // Reflectivity edge on the room side: bright = reflective, matte = absorbed.
    // Not on a diffuser: a hard white face there read as a surface blocking
    // the wells behind it (owner 2026-09-26).
    if (panel && panel.wall === b) continue;
    const a = alphaAt(mat, freq);
    const edge = Skia.PathBuilder.Make();
    edge.moveTo(sx, sy);
    edge.lineTo(sx + ax * len, sy + ay * len);
    pieces.push({ path: edge.build(), color: '#ffffff', width: 1.2 * u, opacity: 0.08 + 0.5 * (1 - a) });
  }
  // Corner posts where two strips meet (skipped where both sides are open).
  const bd = scene.boundary;
  const posts = Skia.Path.Make();
  const corner = (cx: number, cy: number, wa: number, wb: number) => {
    if (bd[wa] === 'open' && bd[wb] === 'open') return;
    posts.addRect(Skia.XYWHRect(cx, cy, T, T));
  };
  corner(x0 - T, y0 - T, 0, 3);
  corner(x1, y0 - T, 0, 1);
  corner(x1, y1, 2, 1);
  corner(x0 - T, y1, 2, 3);
  pieces.push({ path: posts, color: WALL_POST, opacity: 1 });
  return pieces;
}

// ── Object glyphs (visual standards: no bare primitives for objects) ─────────

/** Mini top-view PA cabinet (shape after micspeaker/viz CabinetTop): trapezoid
 *  box + face gradient + horn slot, rotated to aimDeg, with a translucent
 *  coverage-wedge hint whose half-angle comes from the ACTUAL directivityGain
 *  −6 dB point at this frequency (coverage narrows with frequency — Module 9's
 *  whole lesson rides on this being real). */
function SpeakerGlyph({
  src,
  x,
  y,
  freq,
  dim,
  wedgeR = 34,
}: {
  src: WaveSource;
  x: number;
  y: number;
  freq: number;
  dim: boolean;
  /** Coverage-wedge radius in the glyph's own units (the host scales the
   *  body to real size; the wedge is an indicator, sized separately). */
  wedgeR?: number;
}) {
  const aim = src.aimDeg ?? 0;
  const halfDeg = useMemo(() => speakerHalfDeg(src, freq), [src, freq]);
  const parts = useMemo(() => {
    const s = 0.78;
    const box = Skia.PathBuilder.Make();
    const bw = 7.5 * s;
    const fw = 11.5 * s;
    const d = 17 * s;
    box.moveTo(-bw, -d);
    box.lineTo(bw, -d);
    box.lineTo(fw, 0);
    box.lineTo(-fw, 0);
    box.close();
    const horn = Skia.PathBuilder.Make();
    horn.addRRect(Skia.RRectXY(Skia.XYWHRect(-6.5 * s, -4.2 * s, 13 * s, 2.6 * s), 1.2 * s, 1.2 * s));
    // Coverage wedge hint: a pie opening toward local +y (the front).
    const wedge = Skia.PathBuilder.Make();
    const r = wedgeR;
    const a0 = 90 - halfDeg;
    wedge.moveTo(0, 0);
    wedge.arcToOval(Skia.XYWHRect(-r, -r, 2 * r, 2 * r), a0, halfDeg * 2, false);
    wedge.close();
    return { box: box.build(), horn: horn.build(), wedge: wedge.build() };
  }, [halfDeg, wedgeR]);
  return (
    <Group transform={[{ translateX: x }, { translateY: y }, { rotate: (-aim * Math.PI) / 180 }]} opacity={dim ? 0.35 : 1}>
      <Path path={parts.wedge} color={WAVE} opacity={0.08} />
      <Path path={parts.wedge} color={WAVE} style="stroke" strokeWidth={1} opacity={0.22} />
      <Path path={parts.box}>
        <LinearGradient start={vec(-9, -14)} end={vec(9, 0)} colors={[BODY_HI, BODY_LO]} />
      </Path>
      <Path path={parts.box} color="#5a5e6a" style="stroke" strokeWidth={1.1} />
      <Path path={parts.horn} color="#101116" />
    </Group>
  );
}

/** −6 dB half-angle of the engine's directivity model at this frequency. */
function speakerHalfDeg(src: WaveSource, freq: number): number {
  const aim = ((src.aimDeg ?? 0) * Math.PI) / 180;
  for (let d = 1; d <= 178; d++) {
    const a = aim + (d * Math.PI) / 180;
    if (directivityGain(src, Math.sin(a), Math.cos(a), freq) < 0.5) return d;
  }
  return 170;
}

/** Sub cabinet from above (0.75 m × 0.54 m top panel) with LF radiation
 *  rings (subs are omni at these sizes). */
function SubGlyph({ x, y, dim }: { x: number; y: number; dim: boolean }) {
  const parts = useMemo(() => {
    const box = Skia.PathBuilder.Make();
    box.addRRect(Skia.RRectXY(Skia.XYWHRect(-9, -6.5, 18, 13), 2, 2));
    // Seen from ABOVE, a sub shows its top panel: the ports are on the front
    // and invisible from here (art grading 2026-10-16: two round "ports" on
    // the top read as a front view). The top carries the two side handle
    // recesses a real cabinet has.
    const port = Skia.PathBuilder.Make();
    port.addRRect(Skia.RRectXY(Skia.XYWHRect(-7.4, -2.6, 1.6, 5.2), 0.7, 0.7));
    port.addRRect(Skia.RRectXY(Skia.XYWHRect(5.8, -2.6, 1.6, 5.2), 0.7, 0.7));
    const rings = Skia.PathBuilder.Make();
    rings.addCircle(0, 0, 13);
    rings.addCircle(0, 0, 19);
    return { box: box.build(), port: port.build(), rings: rings.build() };
  }, []);
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]} opacity={dim ? 0.35 : 1}>
      <Path path={parts.rings} color={ACCENT_BLUE} style="stroke" strokeWidth={1} opacity={0.2} />
      <Path path={parts.box}>
        <LinearGradient start={vec(-8, -6)} end={vec(8, 6)} colors={[BODY_HI, BODY_LO]} />
      </Path>
      <Path path={parts.box} color="#5a5e6a" style="stroke" strokeWidth={1.1} />
      <Path path={parts.port} color="#101116" />
    </Group>
  );
}

/** The listener (fallback while the owner's PNG loads) — the SAME owner ABOVE
 *  head icon, drawn as vectors (features/lab/headIcons), turned to face the
 *  source (head fix 2026-10-08). */
function ListenerGlyph({ x, y, size, rotation }: { x: number; y: number; size: number; rotation: number }) {
  return <HeadIcon view="above" x={x} y={y} size={size} rotation={rotation} tint={ACCENT_GREEN} tintOpacity={0.3} plate minStroke={1.2} />;
}

// ── Pressure wavefront ring trains ───────────────────────────────────────────
// WavefrontRings idiom (micspeaker/viz): each unmuted source radiates a train
// of rings expanding at ONE constant speed, RING SPACING ∝ λ = c/freq
// (wavelength honesty — clamped to [12 px, 0.45·diag] so extremes stay
// readable; high freq = tight fronts hugging the source, low freq = wide
// fronts flooding the room). Speakers draw arcs across their REAL directivity
// wedge with a brighter axis core; additive blend so crossings reinforce.
// Each source's train runs behind by its own DELAY and POLARITY (owner
// 2026-11-25, fix-first 15: `off`, ringPhaseOffset in ./pulseTracer — later =
// a smaller radius, a flip = half a ring; a fraction of the DRAWN spacing, so
// it stays phase-true where the spacing is clamped). Sources with the same
// offset share one train; each train is RING_N ring indices × 2 strokes = 6
// paths, so the layer is 6 paths when every source is on time (as before) and
// at most 2 × 6 + 4 × 3 = 24 (Beam Steering, 6 boxes all at different
// delays): only the first two trains draw the blurred glow stroke (W3, a
// frame-rate guard; 36 paths, 18 of them blurred, before). The count is fixed
// per frame; it changes only with the scene.

const RING_N = 3;

/** `off` = ring-train offset in ring spacings (0..1): delay × freq, + ½ for a
 *  polarity flip (ringPhaseOffset). 0 = on time, normal polarity. */
type RingSrc = { x: number; y: number; dirDeg: number; spreadDeg: number; spacing: number; off: number };

function RoomRing({
  phase,
  srcs,
  i,
  off = 0,
  glow = true,
  count = RING_N,
}: {
  phase: SharedValue<number>;
  srcs: RingSrc[];
  i: number;
  /** This train's offset (every source in `srcs` shares it). */
  off?: number;
  /** Draw the blurred glow stroke (default). Off for the 3rd and later
   *  trains (fix-first 15, W3): up to 36 blurred paths was a frame-rate risk. */
  glow?: boolean;
  /** Length of the ring train (default RING_N). Scenes that must span a wide
   *  canvas at wavelength-true spacing pass a larger count so the wavefronts
   *  actually reach across (e.g. the diffraction barrier). */
  count?: number;
}) {
  const path = useDerivedValue(() => {
    const f = ringTrainFrac((phase.value / (2 * Math.PI)) % 1, off);
    const p = Skia.PathBuilder.Make();
    for (let k = 0; k < srcs.length; k++) {
      const s = srcs[k];
      const r = (f + i) * s.spacing;
      const maxR = count * s.spacing;
      if (r < 2.5 || r > maxR) continue;
      if (s.spreadDeg >= 355) {
        p.addCircle(s.x, s.y, r);
      } else {
        const box = { x: s.x - r, y: s.y - r, width: 2 * r, height: 2 * r };
        p.addArc(box, s.dirDeg - s.spreadDeg / 2, s.spreadDeg);
        // Brighter core along the axis (additive → hotter centre).
        p.addArc(box, s.dirDeg - s.spreadDeg / 4, s.spreadDeg / 2);
      }
    }
    return p.build();
  }, [phase, srcs, i, count, off]);
  // The fade follows THIS train's ring radius, so a late train's rings fade
  // where they are, never on the on-time train's clock (no pop at the wrap).
  const lineOp = useDerivedValue(() => {
    const f = ringTrainFrac((phase.value / (2 * Math.PI)) % 1, off);
    const u = (f + i) / count;
    return ringFade(u, 0.42);
  }, [phase, i, count, off]);
  const glowOp = useDerivedValue(() => {
    const f = ringTrainFrac((phase.value / (2 * Math.PI)) % 1, off);
    const u = (f + i) / count;
    return ringFade(u, 0.2);
  }, [phase, i, count, off]);
  return (
    <>
      {glow ? (
        <Path path={path} color="#bcd4ff" style="stroke" strokeWidth={3.4} opacity={glowOp} blendMode="plus">
          <BlurMask blur={4} style="normal" />
        </Path>
      ) : null}
      <Path path={path} color="#e6f0ff" style="stroke" strokeWidth={1.2} opacity={lineOp} blendMode="plus" />
    </>
  );
}

// ── Pulse tracer (owner 2026-08-02) ─────────────────────────────────────────
// Every PULSE_MS a pulse leaves the source and a node rides EVERY visible ray
// at one constant speed (sound doesn't travel faster on longer paths), so the
// direct ray arrives first and each reflection arrives later in true
// path-length order. All traces complete by PULSE_ARRIVE of the cycle; the
// remainder is a beat of silence before the next pulse. Node counts are FIXED
// per frame (one circle per ray); the ring is one path.

// The pacing (PULSE_MS, PULSE_ARRIVE, PACE_SPAN, the fade points), the
// TraceRay shape, nodeState and pulseTimeEnv live in ./pulseTracer (pure, so
// node tests can check them). Each trace carries its SOURCE DELAY (delayPx):
// a delayed source fires late, so its ball and ring start late by exactly the
// distance sound covers in that delay (owner 2026-11-25, Delay Alignment).

// The nodes carry LOUDNESS in the app-wide MIDI velocity colours (levelColor:
// 1 = red / full scale → 0 = MIDI-0 blue / silence — src/features/tools/
// levelColor). A node's loudness = how far the wavefront has expanded (all
// nodes ride ONE wavefront, so distance ∝ elapsed time) × the material gain it
// has left. So a node LEAVES the source red and full-size and, as the front
// travels out, fades through orange → yellow → green → blue AND shrinks. Since
// short paths finish while the front is still near the source, the DIRECT node
// arrives red/orange and the long, multiply-bounced reflections arrive blue
// (owner 2026-08-02). Quantised into NODE_BUCKETS colour paths (fixed/frame).
const NODE_BUCKETS = 24;
// Loudness also drives BRIGHTNESS (owner 2026-08-02): as level rises the colour
// gets brighter (blended toward white by amp × NODE_BRIGHT), so the loudest red
// at emission is visibly brighter than the same red a moment later as it dims.
// amp = 0 blends nothing — the quiet blue floor is left exactly as-is (never
// darkened).
const NODE_BRIGHT = 0.42;
function brightenHex(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * amt).toString(16).padStart(2, '0');
  return `#${mix((n >> 16) & 255)}${mix((n >> 8) & 255)}${mix(n & 255)}`;
}
const NODE_COLORS: string[] = Array.from({ length: NODE_BUCKETS }, (_, i) => {
  const amp = i / (NODE_BUCKETS - 1);
  return brightenHex(levelColor(amp), amp * NODE_BRIGHT);
}); // index 0 = blue (quiet, unbrightened) … last = bright red (loud)

// A node's loudness (distance travelled × material left, × the global time
// fade) is computed in ./pulseTracer nodeState — see the notes there.

/** The nodes for ALL rays, coloured by each ray's ECHO LEVEL (its own path
 *  length + material) on the MIDI ramp, decaying to blue over the pulse.
 *  Quantised into NODE_BUCKETS colour paths (fixed set of paths/frame). */
function PulseNodes({
  t,
  traces,
  paceLen,
  minLen,
  scale = 1,
}: {
  t: SharedValue<number>;
  traces: TraceRay[];
  paceLen: number;
  minLen: number;
  /** Stage text scale: the balls zoom with the drawing (D35). */
  scale?: number;
}) {
  // A soft bloom under every node so they read over the heat field.
  const glow = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const front = pulseFront(t.value, paceLen); // each ball subtracts its source's delay
    const env = pulseTimeEnv(t.value);
    for (let k = 0; k < traces.length; k++) {
      const n = nodeState(traces[k], front, minLen, env);
      p.addCircle(n.x, n.y, n.r * 1.5 * scale);
    }
    return p.build();
  }, [t, traces, paceLen, minLen, scale]);
  // One colour path per loudness bucket (fixed count → stable hook order).
  const buckets: SharedValue<SkPathT>[] = [];
  for (let b = 0; b < NODE_BUCKETS; b++) {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    buckets.push(
      useDerivedValue(() => {
        const p = Skia.PathBuilder.Make();
        const front = pulseFront(t.value, paceLen);
        const env = pulseTimeEnv(t.value);
        for (let k = 0; k < traces.length; k++) {
          const n = nodeState(traces[k], front, minLen, env);
          if (Math.round(n.amp * (NODE_BUCKETS - 1)) === b) p.addCircle(n.x, n.y, n.r * scale);
        }
        return p.build();
      }, [t, traces, paceLen, minLen, scale]),
    );
  }
  return (
    <>
      <Path path={glow} color="#eaf0ff" opacity={0.26} blendMode="plus">
        <BlurMask blur={5} style="normal" />
      </Path>
      {buckets.map((path, b) => (
        <Path key={b} path={path} color={NODE_COLORS[b]} />
      ))}
    </>
  );
}

/** The pulse itself: a bright ring expanding from each source at the nodes'
 *  exact speed (the nodes ride this wavefront), fading as it grows. A delayed
 *  source's ring starts growing only when that source fires (`delayPx` behind
 *  the shared front), so it stays the wavefront its own balls ride. */
function PulseRing({
  t,
  origins,
  paceLen,
}: {
  t: SharedValue<number>;
  origins: { x: number; y: number; delayPx: number }[];
  paceLen: number;
}) {
  const path = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const front = pulseFront(t.value, paceLen);
    for (let i = 0; i < origins.length; i++) {
      const r = pulseRingRadius(front, origins[i].delayPx);
      if (r > 1.5) p.addCircle(origins[i].x, origins[i].y, r);
    }
    return p.build();
  }, [t, origins, paceLen]);
  const op = useDerivedValue(() => 0.5 * (1 - t.value) * (1 - t.value), [t]);
  const glowOp = useDerivedValue(() => 0.24 * (1 - t.value) * (1 - t.value), [t]);
  return (
    <>
      <Path path={path} color={WAVE} style="stroke" strokeWidth={2.8} opacity={glowOp} blendMode="plus">
        <BlurMask blur={4} style="normal" />
      </Path>
      <Path path={path} color="#ffe9bd" style="stroke" strokeWidth={1.2} opacity={op} blendMode="plus" />
    </>
  );
}

/** Loudness-ramp colours for the outside ring (worklet-safe lookup). */
const OUT_BUCKETS = 24;
// The HEAT MAP's ramp (not the meter ramp): an outside ring must start in the
// same colour family as the map just inside the wall, and this ramp fades to
// black at the bottom — so a dying ring vanishes into the background.
const OUT_COLORS: string[] = Array.from({ length: OUT_BUCKETS }, (_, i) => heatColor(i / (OUT_BUCKETS - 1)));

/** The SLOW ring train carried on beyond a wall (Room Builder, owner
 *  2026-09-26: "time it with the slow concentric rings - not the balls").
 *  Same clock (`phase`), same wavelength spacing and speed as RoomRing, so
 *  the outside rings are the speaker's rings continuing through the wall —
 *  each ring coloured by ITS OWN distance (the level that got through, then
 *  cooling). Drawn as OUT_BUCKETS colour paths (fixed count per frame). */
function OutsideTrain({
  phase,
  srcs,
  pxPerM,
  tlDb,
  maxR,
  scale,
  rWallPx,
  lvlIn,
}: {
  phase: SharedValue<number>;
  srcs: RingSrc[];
  pxPerM: number;
  tlDb: number;
  maxR: number;
  scale: number;
  /** Per source (same order as `srcs`): distance from THAT source to this
   *  wall's OUTER face, px (its rings are measured from here out). Was source
   *  1's distance for every source until 2026-11-25 (fix-first 15, W2). */
  rWallPx: number[];
  /** Per source: the room's level just inside this wall, at the point nearest
   *  that source, on the heat map's 0..1 window. */
  lvlIn: number[];
}) {
  // START just under the colour on the inside of this wall (the room's level
  // there, on the heat map's window), then FADE TO NOTHING over a reach set
  // by the wall's loss at this frequency — so the rings END, and bass
  // reaches further than treble (owner 2026-09-26: "the rings should not go
  // on forever … start color … just a little under the color … on the other
  // side"). DEMO shaping: reach = 1500 / TL² m, capped 6 m (drywall: 6 m at
  // 40 Hz, ≈ 3.4 m at 125 Hz, ≈ 1.4 m at 500 Hz); the THROUGH tags keep the
  // real numbers.
  const lvl0 = useMemo(() => lvlIn.map((l) => Math.max(0, l - 0.06)), [lvlIn]);
  const reachM = Math.min(6, Math.max(0.05, 1500 / Math.max(1, tlDb) ** 2));
  const buckets: SharedValue<SkPathT>[] = [];
  for (let b = 0; b < OUT_BUCKETS; b++) {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    buckets.push(
      useDerivedValue(() => {
        const p = Skia.PathBuilder.Make();
        if (srcs.length === 0) return p.build();
        const sp = srcs[0].spacing;
        const f0 = (phase.value / (2 * Math.PI)) % 1;
        const K = Math.min(400, Math.ceil(maxR / sp));
        for (let k = 0; k < K; k++) {
          // Each source's rings: its OWN offset (delay / polarity), its OWN
          // distance to this wall and its OWN starting level (fix-first 15).
          for (let i = 0; i < srcs.length; i++) {
            const r = (ringTrainFrac(f0, srcs[i].off) + k) * sp;
            if (r < 2.5) continue;
            const dOut = (r - (rWallPx[i] ?? 0)) / pxPerM; // metres beyond the wall
            if (dOut < 0) continue;
            const frac = 1 - dOut / reachM;
            if (frac <= 0) continue; // gone — sound does not go on forever
            const lvl = (lvl0[i] ?? 0) * frac;
            const bi = Math.round(lvl * (OUT_BUCKETS - 1));
            if (bi === 0 || bi !== b) continue;
            p.addCircle(srcs[i].x, srcs[i].y, r);
          }
        }
        return p.build();
      }, [phase, srcs, pxPerM, maxR, rWallPx, reachM, lvl0]),
    );
  }
  return (
    <>
      {buckets.map((path, b) => (
        // Dimmer when the rings are packed tight (high ƒ): a dense bullseye
        // must not grab attention (owner: "less bright").
        // Quiet buckets fade out too, so a ring dims away rather than cutting off.
        <Path key={b} path={path} color={OUT_COLORS[b]} style="stroke" strokeWidth={1.2 * scale} opacity={0.55 * Math.min(1, Math.max(0.35, (srcs[0]?.spacing ?? 30) / (30 * scale))) * Math.min(1, b / 5)} />
      ))}
    </>
  );
}

// ── Ray helpers (image-source reflection polylines) ──────────────────────────

/** Mirror a point across boundary b (same construct as waveEngine's internal
 *  mirror — kept here so ray polylines can be re-folded back into the room). */
function mirrorPt(x: number, y: number, b: number, W: number, H: number): [number, number] {
  return b === 0 ? [x, -y] : b === 1 ? [2 * W - x, y] : b === 2 ? [x, 2 * H - y] : [-x, y];
}

/** Intersection of segment A→B with wall b of the W×H room (meters).
 *  Returns null when the bounce point is off the wall — that image path is
 *  not a physical reflection and must not be drawn. */
function wallIntersect(ax: number, ay: number, bx: number, by: number, wall: number, W: number, H: number): [number, number] | null {
  let t: number;
  if (wall === 0 || wall === 2) {
    const yw = wall === 0 ? 0 : H;
    if (Math.abs(by - ay) < 1e-9) return null;
    t = (yw - ay) / (by - ay);
    if (t <= 0.001 || t >= 0.999) return null;
    const x = ax + (bx - ax) * t;
    if (x < -0.01 || x > W + 0.01) return null;
    return [x, yw];
  }
  const xw = wall === 1 ? W : 0;
  if (Math.abs(bx - ax) < 1e-9) return null;
  t = (xw - ax) / (bx - ax);
  if (t <= 0.001 || t >= 0.999) return null;
  const y = ay + (by - ay) * t;
  if (y < -0.01 || y > H + 0.01) return null;
  return [xw, y];
}

function appendArrow(p: SkPathT, x: number, y: number, ux: number, uy: number, size: number) {
  const bx = x - ux * size;
  const by = y - uy * size;
  p.moveTo(x, y);
  p.lineTo(bx - uy * size * 0.55, by + ux * size * 0.55);
  p.lineTo(bx + uy * size * 0.55, by - ux * size * 0.55);
  p.close();
}

/** Deterministic pseudo-random in [0,1) from an integer — stable across renders
 *  (the free nodes keep their directions between frames) yet looks random. */
function hashFrac(i: number): number {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** March from (px,py) in direction (dx,dy) to the first W×H wall it exits
 *  (meters). Returns the hit point + wall (0 top · 1 right · 2 bottom · 3 left). */
function marchWall(px: number, py: number, dx: number, dy: number, W: number, H: number): { x: number; y: number; wall: number } {
  let best = Infinity;
  let wall = 0;
  if (dx > 1e-9) { const t = (W - px) / dx; if (t < best) { best = t; wall = 1; } }
  else if (dx < -1e-9) { const t = -px / dx; if (t < best) { best = t; wall = 3; } }
  if (dy > 1e-9) { const t = (H - py) / dy; if (t < best) { best = t; wall = 2; } }
  else if (dy < -1e-9) { const t = -py / dy; if (t < best) { best = t; wall = 0; } }
  if (!Number.isFinite(best)) return { x: px, y: py, wall: 0 };
  return { x: px + dx * best, y: py + dy * best, wall };
}

/** Does segment (ax,ay)→(bx,by) pass within R of the listener (lx,ly)? If so,
 *  returns how far along the segment (0..1) the ray first enters the R circle —
 *  the point where the free node should end AT the listener's head. */
function segReachesListener(ax: number, ay: number, bx: number, by: number, lx: number, ly: number, R: number): number | null {
  const dx = bx - ax;
  const dy = by - ay;
  const L2 = dx * dx + dy * dy;
  if (L2 < 1e-9) return null;
  let tt = ((lx - ax) * dx + (ly - ay) * dy) / L2;
  tt = Math.max(0, Math.min(1, tt));
  const cx = ax + dx * tt;
  const cy = ay + dy * tt;
  return Math.hypot(cx - lx, cy - ly) <= R ? tt : null;
}

const RAY_COLORS = [WAVE, ACCENT_BLUE, '#4d5d85']; // direct · 1st bounce · 2nd

/** What a ray keeps of its drawn strength at total absorption, so it never vanishes. */
const RAY_FADE_FLOOR = 0.3;

/**
 * Energy left in each ray order [direct, 1st, 2nd] at this frequency: the mean
 * over the order's rays of (1−α) per bounce. `paths` is one list of bounced
 * materials per ray. An order with no rays reads 1.
 */
export function orderEnergies(paths: MaterialKey[][], freq: number): number[] {
  const sum = [0, 0, 0];
  const n = [0, 0, 0];
  for (const walls of paths) {
    let e = 1;
    for (const m of walls) e *= Math.max(0, 1 - alphaAt(m, freq));
    sum[walls.length] += e;
    n[walls.length]++;
  }
  return sum.map((v, i) => (n[i] ? v / n[i] : 1));
}

/** A ray layer's opacity for the energy it still carries (RoomSceneView raysShowLoss). */
export function rayOpacity(base: number, energy: number): number {
  const e = Math.min(1, Math.max(0, energy));
  return base * (RAY_FADE_FLOOR + (1 - RAY_FADE_FLOOR) * e);
}
const ARRIVAL_COLORS = [WAVE, ACCENT_BLUE, '#5a6c94'];

/** One arrival readout: time (geometric) + level relative to the direct (the
 *  material/frequency-driven number). */
type ArrivalLabel = { ms: string; db: string; color: string };

/** Width of the ARRIVALS time/level table (glass units). */
const ARRIVAL_STACK_W = 96;

// ── RoomSceneView — the one view all 16 modules render through ───────────────

export function RoomSceneView(p: RoomSceneProps) {
  const h = p.height ?? 250;
  const w = p.width;
  const scene = p.scene;
  const freq = p.freq;
  const mode = p.mode ?? 'interference';
  // Overlay-label scale: 1 on the glass, rendered ÷ glass width in FULL
  // SCREEN (the Skia trap — see stageAspect.ts). The room margin holds the
  // wall labels, so it grows with them.
  const ts = useStageTextScale();
  // Walls zoom with the drawing (D35): depth × ts, and the margin that holds
  // the strip + its label grows by whatever the lab adds over the default.
  const wallT0 = p.wallT ?? WALL_T;
  const roomMargin = ROOM_MARGIN + (wallT0 - WALL_T);
  const wallPx = wallT0 * ts;
  const outM = p.outside?.marginM ?? 0;
  // ARRIVALS legend column (art grading 2026-10-16: the time/level table was
  // drawn ON the room, over the very rays it lists). With the layer on, the
  // room is fitted into the width left of a reserved column and the table
  // stands in that column, off the drawing. On the phone glass the rooms are
  // height-limited, so the room keeps its size and only moves left.
  const arrReserve = p.layers.arrivals && outM <= 0 ? (ARRIVAL_STACK_W + 6) * ts : 0;
  const geo = useMemo(() => {
    if (outM <= 0) return roomGeo(scene, w - arrReserve, h, roomMargin * ts);
    // Fit room + outside zone, then inset to the room itself.
    const g = roomGeo({ ...scene, w: scene.w + 2 * outM, h: scene.h + 2 * outM }, w, h, roomMargin * ts);
    const o = outM * g.pxPerM;
    const wPx = scene.w * g.pxPerM;
    const hPx = scene.h * g.pxPerM;
    return { ...g, x0: g.x0 + o, y0: g.y0 + o, x1: g.x0 + o + wPx, y1: g.y0 + o + hPx, wPx, hPx, diag: Math.hypot(wPx, hPx) };
  }, [scene, w, h, ts, roomMargin, outM, arrReserve]);
  // FULL SCREEN: report the room's own shape so the zoomed canvas is the room
  // (plus its label margin), not a tall box with the room floating mid-way.
  const report = useContext(StageAspectReport);
  useEffect(() => {
    report?.aspect((scene.w + 2 * outM) / (scene.h + 2 * outM), roomMargin);
  }, [report, scene.w, scene.h, roomMargin, outM]);
  const key = sceneKey(scene);
  const headFrontImg = useSafeSkiaImage(ICON_HEAD_FRONT);
  const nx = p.modal?.nx ?? 1;
  const ny = p.modal?.ny ?? 0;
  const scatterWall = p.scatterWall ?? null;

  // ── HEAT: fine SPL map of the interference field / modal pressure map ─────
  // Memoized per (rounded scene, freq, mode, nx, ny) — NEVER per frame. Grid
  // ≤176×140 cells scaled to the room; ≤32 quantized buckets, one Path per
  // bucket, horizontal run-length merging (see addFieldRow).
  // COARSE WHILE MOVING (slider audit 2026-10-14): a fader rides these inputs
  // every frame, and a full map costs far more than a frame — the picture
  // trailed the finger, then jumped. While they change, draw the coarse grid;
  // once they hold still for HEAT_SETTLE_MS, redraw at full detail (heatGrid.ts).
  const heatSig = `${key}|${freq}|${mode}|${nx}|${ny}`;
  const [heatSettledSig, setHeatSettledSig] = useState(heatSig);
  useEffect(() => {
    if (heatSig === heatSettledSig) return;
    const t = setTimeout(() => setHeatSettledSig(heatSig), HEAT_SETTLE_MS);
    return () => clearTimeout(t);
  }, [heatSig, heatSettledSig]);
  const heatCoarse = heatSig !== heatSettledSig;
  const heat = useMemo(() => {
    if (!p.layers.heat) return null;
    // ~2.6 px cells at every zoom step: the cap grows with the stage scale (to
    // 2.2× the glass grid) so FULL SCREEN stays smooth instead of blocky
    // (walkthrough 2026-09-26). Rebuilt only on a parameter change.
    const { cols: COLS, rows: ROWS } = heatGridDims(geo.wPx, geo.hPx, ts, heatCoarse);
    const buckets: SkPathT[] = Array.from({ length: BUCKET_N }, () => Skia.Path.Make());
    const cw = geo.wPx / COLS;
    const ch = geo.hPx / ROWS;
    if (mode === 'modal') {
      for (let r = 0; r < ROWS; r++) {
        const my = ((r + 0.5) / ROWS) * scene.h;
        addFieldRow(buckets, COLS, geo.x0, geo.y0 + r * ch, cw, ch, (c) => {
          const mx = ((c + 0.5) / COLS) * scene.w;
          const pr = modePressure(scene, nx, ny, mx, my); // ±1
          // MIDI amplitude scheme (owner 2026-08-01): colour by |pressure| so a
          // node (0) reads as the navy silence floor and an antinode (1) as red
          // — identical to every other amplitude display in the app. The sign is
          // carried by the breathe (below), not by colour.
          return Math.round(Math.abs(pr) * (BUCKET_N - 1));
        });
      }
    } else {
      const images = scene.sources.map((s) => imageSources(scene, s, freq, 2));
      // Prepared once per picture (perf hunt 2026-10-03): bit-identical to
      // fieldDb(fieldAt(…)) per cell, without re-deriving the per-source
      // constants 24 000+ times on every FREQ tick or source drag.
      const field = prepareField(scene, freq, images);
      for (let r = 0; r < ROWS; r++) {
        const my = ((r + 0.5) / ROWS) * scene.h;
        addFieldRow(buckets, COLS, geo.x0, geo.y0 + r * ch, cw, ch, (c) => {
          const mx = ((c + 0.5) / COLS) * scene.w;
          const db = fieldDbPrepared(field, mx, my);
          return Math.round(Math.max(0, Math.min(1, (db + 30) / 42)) * (BUCKET_N - 1));
        });
      }
    }
    return buckets;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, freq, mode, nx, ny, geo, p.layers.heat, heatCoarse]);

  // Modal maps BREATHE with the phase clock when the pressure layer is on —
  // physically true: standing-wave pressure = pattern × cos(ωt). Colouring by
  // |pressure| on the app-wide MIDI ramp, the map swells at the antinodes (red)
  // and dims through the node/silence floor (navy) twice per cycle; |cos ωt|
  // carries that oscillation.
  const modalAnimate = p.layers.pressure && mode === 'modal';
  const modalOp = useDerivedValue(
    () => (modalAnimate ? Math.abs(Math.cos(p.phase.value)) * 0.92 : 0.92),
    [p.phase, modalAnimate],
  );

  // ── Static room dressing: interior, 1 m floor grid, wall strips ────────────
  const interior = useMemo(() => {
    const path = Skia.PathBuilder.Make();
    path.addRect(Skia.XYWHRect(geo.x0, geo.y0, geo.wPx, geo.hPx));
    return path.build();
  }, [geo]);
  const gridPath = useMemo(() => {
    const path = Skia.PathBuilder.Make();
    for (let gx = 1; gx < scene.w - 1e-6; gx++) {
      path.moveTo(geo.x0 + gx * geo.pxPerM, geo.y0);
      path.lineTo(geo.x0 + gx * geo.pxPerM, geo.y1);
    }
    for (let gy = 1; gy < scene.h - 1e-6; gy++) {
      path.moveTo(geo.x0, geo.y0 + gy * geo.pxPerM);
      path.lineTo(geo.x1, geo.y0 + gy * geo.pxPerM);
    }
    return path.build();
  }, [scene.w, scene.h, geo]);
  const panelWall = p.diffuserPanel?.wall ?? -1;
  const panelDepth = p.diffuserPanel?.depthM ?? 0;
  const walls = useMemo(
    () => buildWalls(scene, geo, freq, wallPx, panelWall >= 0 ? { wall: panelWall, depthM: panelDepth } : null, !!p.sectionView, !!p.outside),
    [key, geo, freq, wallPx, panelWall, panelDepth, !!p.outside], // eslint-disable-line react-hooks/exhaustive-deps
  ); // eslint-disable-line react-hooks/exhaustive-deps

  // ── RAYS: image-source reflection polylines, order ≤ 2 ────────────────────
  // Also emits TRACES — each ray's px polyline + cumulative segment lengths —
  // for the pulse tracer below (owner 2026-08-02).
  // Built when RAYS or PRESSURE is on: the pulse balls ride these paths, and
  // PRESSURE shows them on its own (owner 2026-09-26: "show pressure without
  // having to have rays on at the same time"). The LINES draw only with RAYS.
  const rays = useMemo(() => {
    if (!p.layers.rays && !p.layers.pressure) return null;
    const byOrder = [Skia.Path.Make(), Skia.Path.Make(), Skia.Path.Make()];
    const arrows = [Skia.Path.Make(), Skia.Path.Make(), Skia.Path.Make()];
    const traces: TraceRay[] = [];
    /** Materials each drawn ray bounces off, for the order energies (raysShowLoss). */
    const bouncedOff: MaterialKey[][] = [];
    /**
     * Rays fanning off a diffusing wall, drawn faint and separate from the
     * specular orders.
     *
     * ⚠️ THIS is the path the Diffusion module needs, not the free-cast traces
     * below. Those are pulse-tracer nodes, and `traces` is only consumed when
     * the PRESSURE layer is on (Diffusion opens with it on since 2026-09-26,
     * but the learner can turn it off). The rays drawn there are these
     * image-source reflections, so a diffuser that does not change THEM
     * changes nothing on screen with PRESSURE off.
     */
    const scatter = Skia.PathBuilder.Make();
    const SCATTER_FAN = 11; // rays drawn in place of the one specular bounce
    const SCATTER_ARC = (110 * Math.PI) / 180; // total fan angle
    const X = (mx: number) => geo.x0 + mx * geo.pxPerM;
    const Y = (my: number) => geo.y0 + my * geo.pxPerM;
    const L = scene.listener;
    // Each source's pulse fires `delayPx` behind the shared wavefront: the
    // distance sound covers in its delay (0 ms → exactly 0, no change).
    const cAir = speedOfSound(scene.tempC);
    // Each source's balls leave at ITS LEVEL against the loudest live source
    // (fix-first 15, appendix W3: a −24 dB source's balls left full red, like a
    // +6 dB one's). Exactly 1 when every source shares one LEVEL — every module
    // but the Room Builder, and the Room Builder until LEVEL is moved.
    const topDb = pulseTopLevelDb(scene.sources);
    for (const s of scene.sources) {
      if (s.muted) continue;
      const delayPx = pulseDelayPx(s.delayMs, cAir, geo.pxPerM);
      const srcGain = pulseSourceGain(s.levelDb, topDb);
      for (const img of imageSources(scene, s, freq, 2)) {
        // The ROOM governs how a reflection BEHAVES (the node shrinks/dies as
        // it travels — see segGain), NOT how many rays emanate from the source
        // (owner 2026-08-02). So every geometric reflection is kept regardless
        // of material; only a genuinely OPEN boundary produces no reflection at
        // all (sound passes through), so those alone are dropped.
        if (img.bounces.some((b) => scene.boundary[b] === 'open')) continue;
        const order = img.bounces.length;
        let pts: [number, number][] | null = null;
        if (order === 0) {
          pts = [[s.x, s.y], [L.x, L.y]];
        } else if (order === 1) {
          const hit = wallIntersect(img.x, img.y, L.x, L.y, img.bounces[0], scene.w, scene.h);
          if (hit) pts = [[s.x, s.y], hit, [L.x, L.y]];
        } else {
          // Unfold twice: P2 on the LAST wall from the 2nd-order image, then
          // P1 on the first wall from the 1st-order image aimed at P2.
          const p2 = wallIntersect(img.x, img.y, L.x, L.y, img.bounces[1], scene.w, scene.h);
          if (p2) {
            const [i1x, i1y] = mirrorPt(s.x, s.y, img.bounces[0], scene.w, scene.h);
            const p1 = wallIntersect(i1x, i1y, p2[0], p2[1], img.bounces[0], scene.w, scene.h);
            if (p1) pts = [[s.x, s.y], p1, p2, [L.x, L.y]];
          }
        }
        if (!pts) continue;
        bouncedOff.push(img.bounces.map((b) => scene.boundary[b]));
        const path = byOrder[order];
        // Does this reflection bounce off the diffusing wall? If so the mirror
        // leg LEAVING that bounce is replaced by a fan: one strong specular ray
        // becomes many weak ones from the same point. Energy is NOT reduced —
        // no gain is touched here — which is exactly what the module's ENERGY
        // RETURNED readout claims ("SAME ON OR OFF").
        const sIdx = scatterWall == null ? -1 : img.bounces.indexOf(scatterWall);
        // Material gain per segment (see segGain below) — needed here too so
        // the split fragments inherit the loss up to the diffuser.
        const gains: number[] = [1];
        {
          let g = 1;
          for (let bi = 0; bi < img.bounces.length; bi++) {
            g *= Math.sqrt(Math.max(0, 1 - alphaAt(scene.boundary[img.bounces[bi]], freq)));
            gains.push(g);
          }
        }
        if (sIdx >= 0 && pts.length > sIdx + 2) {
          // Draw only as far as the scattering bounce...
          path.moveTo(X(pts[0][0]), Y(pts[0][1]));
          for (let i = 1; i <= sIdx + 1; i++) path.lineTo(X(pts[i][0]), Y(pts[i][1]));
          // ...then fan from it, spanning the same reach as the leg it replaces.
          const [bx, by] = pts[sIdx + 1];
          const [tx, ty] = pts[sIdx + 2];
          const vx = tx - bx;
          const vy = ty - by;
          const len = Math.hypot(vx, vy) || 1;
          // Inward normal of the scattering wall: 0 = top, 1 = right, 2 = bottom,
          // 3 = left (marchWall's indices).
          const inX = scatterWall === 1 ? -1 : scatterWall === 3 ? 1 : 0;
          const inY = scatterWall === 0 ? 1 : scatterWall === 2 ? -1 : 0;
          // The pulse SPLITS at the diffuser (owner 2026-09-26: "the pressure
          // balls need to split apart when they hit the diffusor, not just
          // bounce one image out"): one fragment per fan ray, sharing the
          // incoming leg. Each fragment carries 1/N of the reflected ENERGY,
          // and that share is what its colour shows — so the split reads as a
          // clear step down the ramp (owner 2026-09-26: "balls after diffusion
          // show color (amplitude) reduced … due to small reflective
          // amplitude"). At 1/√N the fragments sat on the meter ramp's wide
          // green plateau beside the unsplit reflections and the drop was
          // invisible. The total is unchanged: ENERGY RETURNED stays "SAME".
          const lead: number[] = [];
          for (let i = 0; i <= sIdx + 1; i++) lead.push(X(pts[i][0]), Y(pts[i][1]));
          const leadCum: number[] = [0];
          for (let i = 1; i <= sIdx + 1; i++) {
            leadCum.push(leadCum[i - 1] + Math.hypot(lead[i * 2] - lead[(i - 1) * 2], lead[i * 2 + 1] - lead[(i - 1) * 2 + 1]));
          }
          const frags: { ex: number; ey: number }[] = [];
          for (let f = 0; f < SCATTER_FAN; f++) {
            const a = (f / (SCATTER_FAN - 1) - 0.5) * SCATTER_ARC;
            const ca = Math.cos(a);
            const sa = Math.sin(a);
            const rx = (vx * ca - vy * sa) / len;
            const ry = (vx * sa + vy * ca) / len;
            // A diffuser scatters INTO the room, never back out through itself.
            // Without this the fan sprayed through the wall and off the panel.
            if (rx * inX + ry * inY <= 0.05) continue;
            // Stop at the first wall this ray meets, and never draw further than
            // the specular leg it stands in for — so the fan reads as the same
            // reflection broken up, not as new energy reaching further.
            const hitF = marchWall(bx, by, rx, ry, scene.w, scene.h);
            const reach = Math.min(len, Math.hypot(hitF.x - bx, hitF.y - by));
            scatter.moveTo(X(bx), Y(by));
            scatter.lineTo(X(bx + rx * reach), Y(by + ry * reach));
            frags.push({ ex: X(bx + rx * reach), ey: Y(by + ry * reach) });
          }
          const share = 1 / Math.max(1, frags.length);
          const bxPx = lead[(sIdx + 1) * 2];
          const byPx = lead[(sIdx + 1) * 2 + 1];
          const leadLen = leadCum[sIdx + 1];
          for (const fr of frags) {
            const legLen = Math.hypot(fr.ex - bxPx, fr.ey - byPx);
            traces.push({
              pts: [...lead, fr.ex, fr.ey],
              cum: [...leadCum, leadLen + legLen],
              len: leadLen + legLen,
              order,
              segGain: [...gains.slice(0, sIdx + 1), gains[sIdx + 1] * share],
              delayPx,
              srcGain,
              split: true,
            });
          }
        } else {
          path.moveTo(X(pts[0][0]), Y(pts[0][1]));
          for (let i = 1; i < pts.length; i++) path.lineTo(X(pts[i][0]), Y(pts[i][1]));
        }
        const splitHere = sIdx >= 0 && pts.length > sIdx + 2;
        // Trace polyline (px) + cumulative lengths for the pulse nodes.
        const flat: number[] = [];
        for (const [mx, my] of pts) flat.push(X(mx), Y(my));
        const cum: number[] = [0];
        let total = 0;
        for (let i = 1; i < pts.length; i++) {
          total += Math.hypot(flat[i * 2] - flat[(i - 1) * 2], flat[i * 2 + 1] - flat[(i - 1) * 2 + 1]);
          cum.push(total);
        }
        // Per-SEGMENT amplitude gain (owner 2026-08-02): 1.0 until the first
        // bounce, then × √(1−α) of each wall hit — so the node's size after a
        // bounce shows the MATERIAL: glass (α≈0) keeps almost everything,
        // acoustic foam swallows most of it. Changing a wall material rebuilds
        // these gains (this memo keys on the scene), changing node behaviour.
        const segGain: number[] = [1];
        let g = 1;
        for (let bi = 0; bi < img.bounces.length; bi++) {
          g *= Math.sqrt(Math.max(0, 1 - alphaAt(scene.boundary[img.bounces[bi]], freq)));
          segGain.push(g);
        }
        if (!splitHere) traces.push({ pts: flat, cum, len: total, order, segGain, delayPx, srcGain });
        // Arrowhead just before the listener, along the final segment.
        const a = pts[pts.length - 2];
        const b = pts[pts.length - 1];
        const dx = X(b[0]) - X(a[0]);
        const dy = Y(b[1]) - Y(a[1]);
        const len = Math.hypot(dx, dy) || 1;
        appendArrow(arrows[order], X(b[0]) - (dx / len) * 12, Y(b[1]) - (dy / len) * 12, dx / len, dy / len, 6);
      }
    }
    // DIFFUSER BURST (owner 2026-09-26: "show more bounced reflection balls
    // than just the lines already drawn … there should be MANY balls
    // reflecting after hitting the diffusor"). The pulse's wavefront meets the
    // diffuser along its WHOLE face, not only where a drawn ray lands, so it is
    // sampled at BURST_HITS points across the wall; at each, the pulse breaks
    // into BURST_FRAGS small balls spread over the scatter arc, each riding to
    // the first wall it meets and vanishing there. Each ball shows its 1/N
    // share of the energy, the same rule as the drawn fans — many dim balls,
    // not new energy.
    // Pulse-only (no lines): the drawn fans stay the readable reference.
    if (scatterWall != null && scene.boundary[scatterWall] !== 'open') {
      const BURST_HITS = 9;
      const BURST_FRAGS = 15;
      const BURST_ARC = (130 * Math.PI) / 180;
      const inX = scatterWall === 1 ? -1 : scatterWall === 3 ? 1 : 0;
      const inY = scatterWall === 0 ? 1 : scatterWall === 2 ? -1 : 0;
      const horizW = scatterWall === 0 || scatterWall === 2;
      const wallLen = horizW ? scene.w : scene.h;
      const wallGain = Math.sqrt(Math.max(0, 1 - alphaAt(scene.boundary[scatterWall], freq)));
      const share = wallGain / BURST_FRAGS;
      for (const s of scene.sources) {
        if (s.muted) continue;
        const delayPx = pulseDelayPx(s.delayMs, cAir, geo.pxPerM);
        const srcGain = pulseSourceGain(s.levelDb, topDb);
        for (let hI = 0; hI < BURST_HITS; hI++) {
          const along = ((hI + 0.5) / BURST_HITS) * wallLen;
          const hx = horizW ? along : scatterWall === 1 ? scene.w : 0;
          const hy = horizW ? (scatterWall === 0 ? 0 : scene.h) : along;
          const ix = hx - s.x;
          const iy = hy - s.y;
          const iLen = Math.hypot(ix, iy);
          if (iLen < 1e-6) continue;
          // Mirror direction off the wall, then spread the fragments around it.
          let mx = ix / iLen;
          let my = iy / iLen;
          if (horizW) my = -my;
          else mx = -mx;
          const leadPx = Math.hypot(X(hx) - X(s.x), Y(hy) - Y(s.y));
          for (let f = 0; f < BURST_FRAGS; f++) {
            const jitter = (hashFrac(hI * 31.7 + f * 7.13 + 0.5) - 0.5) * (BURST_ARC / BURST_FRAGS);
            const a = (f / (BURST_FRAGS - 1) - 0.5) * BURST_ARC + jitter;
            const ca = Math.cos(a);
            const sa = Math.sin(a);
            const rx = mx * ca - my * sa;
            const ry = mx * sa + my * ca;
            if (rx * inX + ry * inY <= 0.05) continue; // into the room only
            const hit = marchWall(hx, hy, rx, ry, scene.w, scene.h);
            const ex = X(hit.x);
            const ey = Y(hit.y);
            const legPx = Math.hypot(ex - X(hx), ey - Y(hy));
            if (legPx < 1) continue;
            traces.push({
              pts: [X(s.x), Y(s.y), X(hx), Y(hy), ex, ey],
              cum: [0, leadPx, leadPx + legPx],
              len: leadPx + legPx,
              order: 1,
              segGain: [1, share],
              delayPx,
              srcGain,
              split: true,
            });
          }
        }
      }
    }
    // Free diffuse reflections (owner 2026-08-02): cast many rays that bounce
    // around the room and KEEP ONLY the ones that reach the listener's head —
    // extra multi-bounce reflection paths beyond the line-traced order-≤2 set.
    // Each keeps the √(1−α) material loss along its path, so a long/absorptive
    // route arrives quieter (bluer). Not line-traced — pulse nodes only.
    // Illustrative scatter cone off a diffusing wall (±~60°). Wide enough that
    // one bounce visibly stops being a mirror, narrow enough that the rays still
    // read as coming FROM the wall rather than as noise.
    const SCATTER_SPREAD = (120 * Math.PI) / 180;
    const FREE_CAST = 60; // rays cast per source
    const FREE_KEEP = 12; // max diffuse reflections drawn
    const FREE_MAX_BOUNCES = 6;
    const FREE_FADE = 0.02; // too quiet to have survived to the listener
    const LR = Math.max(0.35, 0.5 * (scene.w + scene.h) * 0.06); // head catch radius, m
    for (const s of scene.sources) {
      if (s.muted) continue;
      const delayPx = pulseDelayPx(s.delayMs, cAir, geo.pxPerM);
      const srcGain = pulseSourceGain(s.levelDb, topDb);
      let kept = 0;
      for (let n = 0; n < FREE_CAST && kept < FREE_KEEP; n++) {
        const ang = hashFrac(n * 1.37 + 0.11) * Math.PI * 2;
        let dx = Math.cos(ang);
        let dy = Math.sin(ang);
        let px = s.x;
        let py = s.y;
        let amp = 1;
        const pathM: [number, number][] = [[px, py]];
        const segGain: number[] = [];
        let reached = false;
        for (let k = 0; k < FREE_MAX_BOUNCES; k++) {
          const hit = marchWall(px, py, dx, dy, scene.w, scene.h);
          // After ≥1 bounce, does this leg pass through the listener's head?
          if (k >= 1) {
            const tt = segReachesListener(px, py, hit.x, hit.y, scene.listener.x, scene.listener.y, LR);
            if (tt !== null) {
              pathM.push([scene.listener.x, scene.listener.y]);
              segGain.push(amp);
              reached = true;
              break;
            }
          }
          pathM.push([hit.x, hit.y]);
          segGain.push(amp);
          if (scene.boundary[hit.wall] === 'open') break; // exits the room — lost
          const aAfter = amp * Math.sqrt(Math.max(0, 1 - alphaAt(scene.boundary[hit.wall], freq)));
          if (aAfter < FREE_FADE) break; // absorbed before reaching the listener
          // Mirror first...
          if (hit.wall === 0 || hit.wall === 2) dy = -dy; else dx = -dx;
          // ...then SCATTER if this wall carries a working diffuser. A diffuser
          // redistributes the same energy over many directions rather than
          // removing it, so `amp` is deliberately untouched here — which is what
          // keeps the module's ENERGY RETURNED readout honest ("SAME ON OR OFF").
          // Deterministic via hashFrac: this whole path set is built in a useMemo
          // and must be identical on every re-render, or the rays would crawl.
          if (scatterWall != null && hit.wall === scatterWall) {
            const spread = (hashFrac(n * 3.77 + k * 1.13 + 0.29) - 0.5) * SCATTER_SPREAD;
            const c = Math.cos(spread);
            const sn = Math.sin(spread);
            const rx = dx * c - dy * sn;
            const ry = dx * sn + dy * c;
            const len = Math.hypot(rx, ry) || 1;
            dx = rx / len;
            dy = ry / len;
          }
          amp = aAfter;
          px = hit.x;
          py = hit.y;
        }
        if (!reached) continue; // only keep rays that end at the listener
        const flat: number[] = [];
        for (const [mx, my] of pathM) flat.push(X(mx), Y(my));
        const cum: number[] = [0];
        let total = 0;
        for (let i = 1; i < pathM.length; i++) {
          total += Math.hypot(flat[i * 2] - flat[(i - 1) * 2], flat[i * 2 + 1] - flat[(i - 1) * 2 + 1]);
          cum.push(total);
        }
        if (total > 1) {
          traces.push({ pts: flat, cum, len: total, order: 0, segGain, delayPx, srcGain, free: true });
          kept++;
        }
      }
    }
    return { byOrder, arrows, traces, scatter: scatter.build(), energy: orderEnergies(bouncedOff, freq) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, freq, geo, p.layers.rays || p.layers.pressure, scatterWall]);

  // ── PULSE TRACER (owner 2026-08-02): with PRESSURE on (RAYS no longer
  // needed, 2026-09-26), every
  // 2 s a pulse leaves the source; a node rides EVERY visible ray at ONE
  // constant speed, so the direct ray lands at the listener first and each
  // reflection lands later in true path-length order — all before the next
  // pulse fires. A bright expanding ring marks the pulse itself; the ring
  // radius IS the nodes' travelled distance (they ride its wavefront).
  const traces = rays && p.layers.pressure && mode !== 'modal' ? rays.traces : null;
  const tracing = !!traces && traces.length > 0;
  // PACING — CONSTANT SPEED, INDEPENDENT OF MATERIAL (owner 2026-08-07 fix).
  // This used to normalise the wavefront to the LONGEST SURVIVING ray, but an
  // absorptive wall kills long diffuse paths early (FREE_FADE below), so
  // choosing a softer surface shrank that reference and visibly SLOWED the
  // pulse — wrong: sound travels at one speed no matter what it bounces off.
  // Material changes the reflected AMPLITUDE (segGain), never the speed.
  // Pace on ROOM GEOMETRY instead — a fixed span of the room diagonal — which
  // is invariant to material, boundary type and frequency. (pxPerM already
  // scales the room to the canvas, so the on-screen speed also stays steady
  // across room sizes.) A path longer than the span simply fades out still
  // travelling, which is honest: very long echoes arrive late and quiet.
  const paceLen = useMemo(
    () => pulsePaceLen(scene.w, scene.h, geo.pxPerM),
    [scene.w, scene.h, geo.pxPerM],
  );
  // The colour reference is the SHORTEST real reflection = the direct sound
  // (reddest), so echo colour tracks path length. Image-source paths are
  // material-independent by design, so this reference is stable too.
  const minLen = useMemo(() => {
    let m = Infinity;
    if (traces) for (const r of traces) if (!r.free && !r.split) m = Math.min(m, r.len);
    return Number.isFinite(m) ? m : 1;
  }, [traces]);
  const pulseOrigins = useMemo(() => {
    if (!traces) return [];
    const seen = new Set<string>();
    // One ring per source, carrying that source's delay (two boxes in one
    // spot with different delays fire two rings, one after the other).
    const out: { x: number; y: number; delayPx: number }[] = [];
    for (const r of traces) {
      const k = `${Math.round(r.pts[0])},${Math.round(r.pts[1])},${Math.round(r.delayPx)}`;
      if (!seen.has(k)) {
        seen.add(k);
        out.push({ x: r.pts[0], y: r.pts[1], delayPx: r.delayPx });
      }
    }
    return out;
  }, [traces]);
  const pulseT = useSharedValue(0);
  useEffect(() => {
    if (!tracing) {
      cancelAnimation(pulseT);
      pulseT.value = 0;
      return;
    }
    pulseT.value = 0;
    pulseT.value = withRepeat(withTiming(1, { duration: PULSE_MS, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(pulseT);
  }, [tracing, pulseT]);
  const onPulseClock = p.onPulseClock;
  useEffect(() => {
    onPulseClock?.(tracing ? pulseT : null);
    return () => onPulseClock?.(null);
  }, [tracing, pulseT, onPulseClock]);

  // ── ARRIVALS: fan of time-of-arrival ticks at the listener ────────────────
  const arrivalFan = useMemo(() => {
    if (!p.layers.arrivals) return null;
    const list = arrivalsAt(scene, scene.listener.x, scene.listener.y, freq, 2).slice(0, 5);
    if (list.length === 0) return { ticks: [] as { path: SkPathT; color: string }[], rows: [] as ArrivalLabel[] };
    const lx = geo.x0 + scene.listener.x * geo.pxPerM;
    const ly = geo.y0 + scene.listener.y * geo.pxPerM;
    const maxDb = list[0].levelDb; // the direct arrival (earliest = loudest)
    const byColor = new Map<string, SkPathT>();
    const rows: ArrivalLabel[] = [];
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      const ang = ((-135 + (i * 90) / Math.max(1, list.length - 1)) * Math.PI) / 180;
      // Level of THIS arrival relative to the direct — the number the ROOM and
      // FREQUENCY actually move: reflected arrivals lose √(1−α) of amplitude at
      // every bounce (glass barely drops, fiberglass plummets), and α is
      // frequency-dependent, so switching material or sweeping frequency
      // re-labels every reflected tick (owner 2026-08-02). Direct = 0.0 dB ref.
      const relDb = a.levelDb - maxDb;
      // A reflection off a WORKING diffuser is not one strong mirror arrival
      // — it is broken into many dim ones (QA 2026-09-26: the legend still
      // listed the slap at −5 dB with the diffuser on).
      const scattered = scatterWall != null && a.bounces.includes(scatterWall);
      const norm = Math.pow(10, relDb / 20) * (scattered ? 0.25 : 1); // 0..1 linear, drives tick length
      // Sized with the text scale so the fan grows in FULL SCREEN (owner
      // 2026-09-26: "make sure the head, speaker … are also zooming").
      const r0 = 14 * ts;
      const r1 = r0 + (8 + 20 * norm) * ts;
      const color = ARRIVAL_COLORS[Math.min(2, a.bounces.length)];
      let path = byColor.get(color);
      if (!path) { path = Skia.Path.Make(); byColor.set(color, path); }
      path.moveTo(lx + Math.cos(ang) * r0, ly - 4 * ts + Math.sin(ang) * r0);
      path.lineTo(lx + Math.cos(ang) * r1, ly - 4 * ts + Math.sin(ang) * r1);
      // Sign is decided on the ROUNDED magnitude so a reflection 0.05–0.5 dB
      // under the direct reads '0 dB', never '−0 dB' (B-105).
      const relRounded = Math.round(Math.abs(relDb));
      rows.push({
        ms: `${(a.t * 1000).toFixed(1)} ms`,
        // 'spread', not 'scattered' (G1 module 3): "15.5 ms" + "scattered" was
        // 16 mono characters in an 86 px row and wrapped over the next line.
        db: i === 0 ? 'direct' : scattered ? 'spread' : `${relRounded > 0 && relDb < 0 ? '−' : ''}${relRounded} dB`,
        color,
      });
    }
    return { ticks: Array.from(byColor, ([color, path]) => ({ path, color })), rows };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, freq, geo, ts, p.layers.arrivals, scatterWall]);

  // Pulsing listener halo (arrivals layer) — soft breathing, eased by sin.
  const haloR = useDerivedValue(() => (12 + 2.6 * Math.sin(p.phase.value * 0.7)) * ts, [p.phase, ts]);
  const haloOp = useDerivedValue(() => 0.26 + 0.12 * Math.sin(p.phase.value * 0.7), [p.phase]);

  // ── PRESSURE ring-train sources (per-source constants precomputed here;
  //    the per-frame worklets above only do arithmetic on them) ──────────────
  const ringSrcs = useMemo<RingSrc[]>(() => {
    if (!p.layers.pressure || mode === 'modal') return [];
    const c = speedOfSound(scene.tempC);
    const lambdaPx = (c / Math.max(20, freq)) * geo.pxPerM;
    const spacing = Math.max(12, Math.min(geo.diag * 0.45, lambdaPx));
    return scene.sources
      .filter((s) => !s.muted)
      .map((s) => ({
        x: geo.x0 + s.x * geo.pxPerM,
        y: geo.y0 + s.y * geo.pxPerM,
        dirDeg: 90 - (s.aimDeg ?? 0), // screen angle of the aim vector (sin a, cos a)
        spreadDeg: s.kind === 'speaker' ? Math.min(340, 2 * speakerHalfDeg(s, freq) + 24) : 360,
        spacing,
        // Its rings run behind by its DELAY and POLARITY at the drawn tone
        // (fix-first 15): exactly 0 for 0 ms, normal polarity.
        off: ringPhaseOffset(freq, s.delayMs, s.polarity),
      }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, freq, geo, p.layers.pressure, mode]);
  // One ring train per distinct offset (all sources in ONE train when every
  // offset is equal, exactly the old drawing).
  const ringTrains = useMemo(
    () => ringTrainGroups(ringSrcs.map((s) => s.off)).map((g) => ({ off: g.off, srcs: g.members.map((k) => ringSrcs[k]) })),
    [ringSrcs],
  );

  const hp = p.highlightPath;
  const highlightPathPx = useMemo(() => {
    if (!hp || hp.length < 2) return null;
    const path = Skia.PathBuilder.Make();
    hp.forEach((pt, i) => {
      const x = geo.x0 + pt.x * geo.pxPerM;
      const y = geo.y0 + pt.y * geo.pxPerM;
      if (i === 0) path.moveTo(x, y);
      else path.lineTo(x, y);
    });
    return path.build();
  }, [hp, geo]);
  // Outside bands [top, right, bottom, left] beyond each wall strip, to the
  // canvas edge; corners go to the top/bottom bands.
  const outsideCfg = p.outside;
  const outsideBands = useMemo(() => {
    if (!outsideCfg || outsideCfg.marginM <= 0) return null;
    const T = wallPx;
    const rect = (x: number, y: number, rw: number, rh: number) => {
      const path = Skia.PathBuilder.Make();
      path.addRect(Skia.XYWHRect(x, y, Math.max(0, rw), Math.max(0, rh)));
      return path.build();
    };
    // EACH source → the wall's OUTER face per band, px (fix-first 15, W2: it
    // was source 1's distance for every source): a ring's reach counts from
    // where THAT source's sound emerges, not from under the wall strip. Same
    // order as ringSrcs (the unmuted sources).
    const live = scene.sources.filter((s) => !s.muted);
    // The room's level just inside each wall (0.25 m in, at the point nearest
    // each source) — the heat map's own calculation and window.
    const images = scene.sources.map((src) => imageSources(scene, src, freq, 2));
    const inside = (mx: number, my: number) =>
      Math.max(0, Math.min(1, (fieldDb(fieldAt(scene, mx, my, freq, images)) + 30) / 42));
    const sx = live.map((s) => geo.x0 + s.x * geo.pxPerM);
    const sy = live.map((s) => geo.y0 + s.y * geo.pxPerM);
    return [
      { clip: rect(0, 0, w, geo.y0 - T), tl: outsideCfg.tlDb[0], rWall: sy.map((y) => y - geo.y0 + T), lvlIn: live.map((s) => inside(s.x, 0.25)) },
      { clip: rect(geo.x1 + T, geo.y0 - T, w - geo.x1 - T, geo.hPx + 2 * T), tl: outsideCfg.tlDb[1], rWall: sx.map((x) => geo.x1 - x + T), lvlIn: live.map((s) => inside(scene.w - 0.25, s.y)) },
      { clip: rect(0, geo.y1 + T, w, h - geo.y1 - T), tl: outsideCfg.tlDb[2], rWall: sy.map((y) => geo.y1 - y + T), lvlIn: live.map((s) => inside(s.x, scene.h - 0.25)) },
      { clip: rect(0, geo.y0 - T, geo.x0 - T, geo.hPx + 2 * T), tl: outsideCfg.tlDb[3], rWall: sx.map((x) => x - geo.x0 + T), lvlIn: live.map((s) => inside(0.25, s.y)) },
    ];
  }, [outsideCfg, geo, w, h, wallPx, scene, freq]);
  // Delay bars: rects behind each source, longest = maxLenM.
  const db = p.delayBars;
  const delayBarPath = useMemo(() => {
    if (!db || db.bars.length === 0) return null;
    const maxMs = Math.max(...db.bars.map((b) => b.ms));
    if (maxMs <= 0) return null;
    const path = Skia.PathBuilder.Make();
    const bw = Math.max(3 * ts, 0.35 * geo.pxPerM);
    for (const b of db.bars) {
      if (b.ms <= 0) continue;
      const len = (b.ms / maxMs) * db.maxLenM * geo.pxPerM;
      const cx = geo.x0 + b.x * geo.pxPerM;
      const top = geo.y0 + (b.y - 0.55) * geo.pxPerM;
      path.addRRect(Skia.RRectXY(Skia.XYWHRect(cx - bw / 2, top - len, bw, len), 1.5 * ts, 1.5 * ts));
    }
    return path.build();
  }, [db, geo, ts]);
  // Coverage edges: aim ± half from the source to the room boundary.
  const ce = p.coverageEdges;
  const coverageEdgePaths = useMemo(() => {
    if (!ce || ce.halfDeg >= 179) return null;
    const path = Skia.PathBuilder.Make();
    for (const sgn of [-1, 1]) {
      const a = ((ce.aimDeg + sgn * ce.halfDeg) * Math.PI) / 180;
      const hit = marchWall(ce.x, ce.y, Math.sin(a), Math.cos(a), scene.w, scene.h);
      path.moveTo(geo.x0 + ce.x * geo.pxPerM, geo.y0 + ce.y * geo.pxPerM);
      path.lineTo(geo.x0 + hit.x * geo.pxPerM, geo.y0 + hit.y * geo.pxPerM);
    }
    return path.build();
  }, [ce?.x, ce?.y, ce?.aimDeg, ce?.halfDeg, scene.w, scene.h, geo]); // eslint-disable-line react-hooks/exhaustive-deps
  // Listener head icon box at real size (≈0.2 m head), floored for findability.
  const headPx = Math.max(FLOOR_HEAD_PX * ts, REAL_HEAD_ICON_M * geo.pxPerM);
  // Pulsing point-source dots: ONE derived path for every point source.
  const pointSrcs = useMemo(
    () => scene.sources.filter((s) => s.kind === 'point').map((s) => ({
      x: geo.x0 + s.x * geo.pxPerM,
      y: geo.y0 + s.y * geo.pxPerM,
      muted: !!s.muted,
    })),
    [key, geo], // eslint-disable-line react-hooks/exhaustive-deps
  );
  // Selection ring position (amber, per contract selectedId).
  const selPos = useMemo(() => {
    if (!p.selectedId) return null;
    if (p.selectedId === 'listener') {
      return { x: geo.x0 + scene.listener.x * geo.pxPerM, y: geo.y0 + scene.listener.y * geo.pxPerM };
    }
    const s = scene.sources.find((q) => q.id === p.selectedId);
    return s ? { x: geo.x0 + s.x * geo.pxPerM, y: geo.y0 + s.y * geo.pxPerM } : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.selectedId, key, geo]);

  // ── Dragging: sources + listener (micspeaker HandSection idiom — the canvas
  //   is a dedicated interactive area, so we CLAIM ON TOUCH START; scrolling
  //   starts from anywhere else on the screen). Callbacks report METERS,
  //   clamped 0.2 m inside the room and rounded to 0.05 m (see sceneKey note).
  // Scroll-lock (owner 2026-07-30 drag-vs-scroll fix): the object drag must win
  // over the host ScrollView on every platform (Android's native ScrollView
  // otherwise steals vertical movement). Lock on grant, free on release/
  // terminate — via the ScrollLockProvider context (auto, no threading) plus an
  // explicit onDragActive for hosts that supply no provider.
  const ctxLock = useScrollLock();
  const stateRef = useRef({ scene, geo, cb: { s: p.onDragSource, l: p.onDragListener, sel: p.onSelect }, lock: ctxLock, onDragActive: p.onDragActive });
  stateRef.current = { scene, geo, cb: { s: p.onDragSource, l: p.onDragListener, sel: p.onSelect }, lock: ctxLock, onDragActive: p.onDragActive };
  const setScrollLock = (v: boolean) => {
    stateRef.current.lock?.(v);
    stateRef.current.onDragActive?.(v);
  };
  const grabRef = useRef<{ kind: 'src' | 'listener'; id: string; offX: number; offY: number; sx: number; sy: number; moved: boolean } | null>(null);
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        setScrollLock(true);
        const st = stateRef.current;
        const px = e.nativeEvent.locationX;
        const py = e.nativeEvent.locationY;
        const toX = (mx: number) => st.geo.x0 + mx * st.geo.pxPerM;
        const toY = (my: number) => st.geo.y0 + my * st.geo.pxPerM;
        let best: { kind: 'src' | 'listener'; id: string; ox: number; oy: number } | null = null;
        let bestD = 26; // touch radius, px
        for (const s of st.scene.sources) {
          const d = Math.hypot(px - toX(s.x), py - toY(s.y));
          if (d < bestD) { bestD = d; best = { kind: 'src', id: s.id, ox: toX(s.x), oy: toY(s.y) }; }
        }
        const ld = Math.hypot(px - toX(st.scene.listener.x), py - toY(st.scene.listener.y));
        if (ld < bestD) best = { kind: 'listener', id: 'listener', ox: toX(st.scene.listener.x), oy: toY(st.scene.listener.y) };
        grabRef.current = best
          ? { kind: best.kind, id: best.id, offX: px - best.ox, offY: py - best.oy, sx: px, sy: py, moved: false }
          : null;
      },
      onPanResponderMove: (e) => {
        const g = grabRef.current;
        if (!g) return;
        const st = stateRef.current;
        const px = e.nativeEvent.locationX;
        const py = e.nativeEvent.locationY;
        if (!g.moved && Math.hypot(px - g.sx, py - g.sy) < 4) return; // tap slop
        g.moved = true;
        const snap = (v: number, max: number) =>
          Math.min(Math.max(0.2, max - 0.2), Math.max(0.2, Math.round(v / 0.05) * 0.05));
        const mx = snap((px - g.offX - st.geo.x0) / st.geo.pxPerM, st.scene.w);
        const my = snap((py - g.offY - st.geo.y0) / st.geo.pxPerM, st.scene.h);
        if (g.kind === 'src') st.cb.s?.(g.id, mx, my);
        else st.cb.l?.(mx, my);
      },
      onPanResponderRelease: () => {
        const g = grabRef.current;
        const sel = stateRef.current.cb.sel;
        if (!g) sel?.(null);
        else if (!g.moved) sel?.(g.id);
        grabRef.current = null;
        setScrollLock(false);
      },
      onPanResponderTerminate: () => {
        grabRef.current = null;
        setScrollLock(false);
      },
      onPanResponderTerminationRequest: () => false,
    }),
  ).current;

  // Wall material labels (RNText, mono — labels live OUTSIDE the canvas, the
  // house label idiom; rotated for the side walls).
  const midX = (geo.x0 + geo.x1) / 2;
  const midY = (geo.y0 + geo.y1) / 2;
  const matLabel = (b: number) =>
    b === panelWall ? 'DIFFUSER' : p.wallLabels?.[b] ?? MATERIALS[scene.boundary[b]].label.toUpperCase();
  // The pressure rings have a 12 px minimum gap (finer is an unreadable
  // smear). When the true wavelength is finer than that, SAY so on the
  // picture — the bezel prints the true λ (proportion audit 2026-09-26).
  const ringGapWide =
    p.layers.pressure && mode !== 'modal' && (speedOfSound(scene.tempC) / Math.max(20, freq)) * geo.pxPerM < 12;

  // Default off: every other room keeps its fixed ray strengths.
  const rayOp = (base: number, order: number) =>
    p.raysShowLoss && rays ? rayOpacity(base, rays.energy[order]) : base;

  return (
    <View style={{ width: w, height: h }} {...pan.panHandlers}>
      {/* Android gesture nav: a drag that starts at the screen edge must not
          start the system back gesture (modules/ape-gesture-exclusion; the
          stage band, so lane 48 + 140 stays inside the 200 dp per-edge cap).
          Renders nothing on iOS, web and builds without the module. */}
      <GestureExclusionZone maxHeightDp={STAGE_BAND_DP} />
      <Canvas style={{ position: 'absolute', width: w, height: h, backgroundColor: BG }}>
        {/* Room interior: subtle depth so the field never floats on flat black. */}
        <Path path={interior}>
          <LinearGradient start={vec(geo.x0, geo.y0)} end={vec(geo.x1, geo.y1)} colors={['#15161c', '#0e0f13']} />
        </Path>
        {/* HEAT map (≤32 bucket paths, memoized — see the useMemo above). */}
        {heat && mode === 'modal' ? (
          <Group opacity={modalOp}>
            {heat.map((path, i) => (
              <Path key={i} path={path} color={JET_BUCKETS[i]} />
            ))}
          </Group>
        ) : null}
        {heat && mode !== 'modal'
          ? heat.map((path, i) => <Path key={i} path={path} color={JET_BUCKETS[i]} opacity={0.88} />)
          : null}
        {/* 1 m floor grid, dim (a touch brighter when no field covers it). */}
        <Path path={gridPath} color={heat ? '#ffffff' : GRID} style="stroke" strokeWidth={1} opacity={heat ? 0.09 : 0.55} />
        {/* Wall strips: material hints + reflectivity edge. */}
        {walls.map((wp, i) =>
          wp.dash ? (
            <Path key={i} path={wp.path} color={wp.color} style="stroke" strokeWidth={wp.width ?? 1} opacity={wp.opacity}>
              <DashPathEffect intervals={wp.dash} />
            </Path>
          ) : (
            <Path
              key={i}
              path={wp.path}
              color={wp.color}
              style={wp.width != null ? 'stroke' : 'fill'}
              strokeWidth={wp.width ?? 1}
              opacity={wp.opacity}
            />
          ),
        )}
        {/* RAYS: direct amber → 1st bounce blue → 2nd dim, with arrowheads. */}
        {rays && p.layers.rays ? (
          <>
            <GlowStroke path={rays.byOrder[0]} color={RAY_COLORS[0]} width={1.6} opacity={0.85} />
            <Path path={rays.byOrder[1]} color={RAY_COLORS[1]} style="stroke" strokeWidth={1.3} opacity={rayOp(0.6, 1)} />
            <Path path={rays.byOrder[2]} color={RAY_COLORS[2]} style="stroke" strokeWidth={1.1} opacity={rayOp(0.42, 2)} />
            {/* Scattered fan off a diffusing wall — many weak rays where one
                strong specular ray used to be. Thinner and fainter than any
                specular order on purpose: the eye should read "broken up", not
                "more energy". */}
            <Path path={rays.scatter} color={RAY_COLORS[1]} style="stroke" strokeWidth={0.9} opacity={0.5} />
            <Path path={rays.arrows[0]} color={RAY_COLORS[0]} opacity={0.9} />
            <Path path={rays.arrows[1]} color={RAY_COLORS[1]} opacity={rayOp(0.65, 1)} />
            <Path path={rays.arrows[2]} color={RAY_COLORS[2]} opacity={rayOp(0.45, 2)} />
          </>
        ) : null}
        {/* PRESSURE: constant-speed, wavelength-spaced ring trains (worklets;
            3 rings × 2 strokes = 6 paths per train, one train per distinct
            delay/polarity offset — 6 paths when every source is on time). */}
        {/* Clipped to the room: the rings were drawn straight through the
            walls into the margin, as if sound passed through concrete
            (walkthrough 2026-09-26). */}
        {ringSrcs.length > 0 ? (
          <Group clip={interior}>
            {ringTrains.map((tr, ti) =>
              Array.from({ length: RING_N }, (_, i) => <RoomRing key={`${ti}-${i}`} phase={p.phase} srcs={tr.srcs} off={tr.off} glow={ti < RING_GLOW_TRAINS} i={i} />),
            )}
          </Group>
        ) : null}
        {/* Room Builder: the same slow rings continuing OUTSIDE, per wall. */}
        {outsideBands && ringSrcs.length > 0
          ? outsideBands.map((band, bi) => (
              <Group key={`out${bi}`} clip={band.clip}>
                <OutsideTrain phase={p.phase} srcs={ringSrcs} pxPerM={geo.pxPerM} tlDb={band.tl} maxR={Math.hypot(w, h)} scale={ts} rWallPx={band.rWall} lvlIn={band.lvlIn} />
              </Group>
            ))
          : null}
        {/* PULSE TRACER (PRESSURE, with or without RAYS): the 2 s pulse ring + one
            node per ray riding its line at constant speed — direct arrives
            first, reflections later, all landed before the next pulse. */}
        {tracing && traces ? (
          <>
            <Group clip={interior}>
              <PulseRing t={pulseT} origins={pulseOrigins} paceLen={paceLen} />
            </Group>

            <PulseNodes t={pulseT} traces={traces} paceLen={paceLen} minLen={minLen} scale={ts} />
          </>
        ) : null}
        {/* ARRIVALS: tick fan + pulsing listener halo. */}
        {arrivalFan ? (
          <>
            <Circle cx={geo.x0 + scene.listener.x * geo.pxPerM} cy={geo.y0 + scene.listener.y * geo.pxPerM - 4 * ts} r={haloR} color={ACCENT_GREEN} style="stroke" strokeWidth={1.4 * ts} opacity={haloOp}>
              <BlurMask blur={3 * ts} style="normal" />
            </Circle>
            {arrivalFan.ticks.map((t, i) => (
              <Path key={i} path={t.path} color={t.color} style="stroke" strokeWidth={2 * ts} strokeCap="round" opacity={0.85} />
            ))}
          </>
        ) : null}
        {/* Sources: illustrated glyphs by kind (visual standards §1). Point
            sources use the small side-view PA speaker (same icon as the
            diffraction lab), owner 2026-08-02. */}
        {/* PLAN view, so the cabinet is drawn from ABOVE (art grading
            2026-10-16: the side/front-view woofer icon lay flat in a top-down
            room), true width, front turned to the listener. */}
        {pointSrcs.filter((s) => !s.muted).map((s, i) => (
          <TopPointSpeakerGlyph
            key={`spk${i}`}
            x={s.x}
            y={s.y}
            widthPx={Math.max(FLOOR_SPK_PX * ts, REAL_POINT_SPK_M * geo.pxPerM)}
            angle={Math.atan2(geo.y0 + scene.listener.y * geo.pxPerM - s.y, geo.x0 + scene.listener.x * geo.pxPerM - s.x)}
          />
        ))}
        {/* Object glyphs scale about their own anchor with the text scale, so
            the speaker, the sub and the head grow with the room in FULL SCREEN
            instead of staying phone-sized on a doubled floor. */}
        {/* Clipped to the room: at low ƒ a speaker's coverage wedge is
            ~300° and wrapped out over the wall into the margin (QA). */}
        <Group clip={interior}>
        {scene.sources.map((s) => {
          const gx = geo.x0 + s.x * geo.pxPerM;
          const gy = geo.y0 + s.y * geo.pxPerM;
          if (s.kind === 'speaker' && p.sectionView) {
            // SECTION view (line array): a true-scale box seen from the side —
            // 0.45 m tall × 0.55 m deep, face toward its aim — not a top-view
            // cabinet stood on end (it drew each 0.5 m box ≈ 1.5 m tall).
            const bh = REAL_ARRAY_BOX_H_M * geo.pxPerM;
            const bd = REAL_ARRAY_BOX_D_M * geo.pxPerM;
            const rot = ((90 - (s.aimDeg ?? 90)) * Math.PI) / 180;
            return (
              <Group key={s.id} transform={[{ translateX: gx }, { translateY: gy }, { rotate: rot }]} opacity={s.muted ? 0.35 : 1}>
                <Rect x={-bd} y={-bh / 2} width={bd} height={bh}>
                  <LinearGradient start={vec(-bd, -bh / 2)} end={vec(0, bh / 2)} colors={[BODY_HI, BODY_LO]} />
                </Rect>
                <Rect x={-bd} y={-bh / 2} width={bd} height={bh} color="#5a5e6a" style="stroke" strokeWidth={Math.max(0.6, 0.02 * geo.pxPerM)} />
                <Rect x={-Math.max(1, 0.06 * geo.pxPerM)} y={-bh / 2} width={Math.max(1, 0.06 * geo.pxPerM)} height={bh} color="#101116" />
              </Group>
            );
          }
          // Body scaled to its real width; the coverage wedge kept at its
          // on-screen size so the lesson indicator never shrinks with the box.
          const spkK = Math.max(0.42 * ts, (REAL_PA_FACE_M * geo.pxPerM) / 17.9);
          const subK = Math.max(0.42 * ts, (REAL_SUB_M * geo.pxPerM) / 18);
          return s.kind === 'speaker' ? (
            <Group key={s.id} origin={vec(gx, gy)} transform={[{ scale: spkK }]}>
              <SpeakerGlyph src={s} x={gx} y={gy} freq={freq} dim={!!s.muted} wedgeR={(34 * ts) / spkK} />
            </Group>
          ) : s.kind === 'sub' ? (
            <Group key={s.id} origin={vec(gx, gy)} transform={[{ scale: subK }]}>
              <SubGlyph x={gx} y={gy} dim={!!s.muted} />
            </Group>
          ) : s.muted ? (
            // Muted point source: the claves icon skips it; show a dim core ring.
            <Circle key={s.id} cx={gx} cy={gy} r={3.2 * ts} color="#6a6e7a" style="stroke" strokeWidth={1.2 * ts} opacity={0.5} />
          ) : null;
        })}
        </Group>
        {/* The listener — the owner's ABOVE head icon (LINE + a green accent
            wash), turned to face the first source (head fix 2026-10-08: a lone
            head in a plan uses the above icon, rotated to where the person
            faces), falling back to the same icon in vectors while it loads. */}
        {p.listenerKind === 'mic' ? (
          (() => {
            const mx = geo.x0 + scene.listener.x * geo.pxPerM;
            const my = geo.y0 + scene.listener.y * geo.pxPerM;
            const src = scene.sources[0];
            const ang = src ? Math.atan2(src.y - scene.listener.y, src.x - scene.listener.x) : Math.PI;
            return <MicTopGlyph x={mx} y={my} angle={ang} s={Math.max(FLOOR_MIC_PX * ts, REAL_MIC_M * geo.pxPerM) / 23.6} />;
          })()
        ) : p.sectionView ? (
          (() => {
            // SECTION view: a true-scale standing person whose ear (≈1.55 m)
            // is the listener point — feet 1.55 m below it.
            const ex = geo.x0 + scene.listener.x * geo.pxPerM;
            const feetY = geo.y0 + (scene.listener.y + 1.55) * geo.pxPerM;
            const fig = Skia.Path.Make();
            appendStanding(fig, ex, feetY, geo.pxPerM);
            return (
              <>
                <PersonStandingFrontAt cx={ex} floorY={feetY} pxPerMm={geo.pxPerM / 1000} who={castFor('wave.listener')} heightMm={STANDING_MM} />
              </>
            );
          })()
        ) : (
          (() => {
            const lx = geo.x0 + scene.listener.x * geo.pxPerM;
            const ly = geo.y0 + scene.listener.y * geo.pxPerM;
            const src = scene.sources[0];
            const rot = src ? aboveRotation(src.x - scene.listener.x, src.y - scene.listener.y) : 0;
            // The listener's SHOULDERS seen from above (0.46 m × 0.22 m, true
            // scale with the head; art grading 2026-10-16: a ring round the
            // head read as a "ring-and-dot"). Dark fill + light outline keep
            // the listener findable on any map colour (walkthrough 2026-09-26).
            const mPx = headPx / REAL_HEAD_ICON_M;
            const shoulders = Skia.RRectXY(Skia.XYWHRect(lx - 0.23 * mPx, ly - 0.13 * mPx, 0.46 * mPx, 0.22 * mPx), 0.1 * mPx, 0.1 * mPx);
            return headFrontImg ? (
              <>
                <Group origin={vec(lx, ly)} transform={[{ rotate: rot }]}>
                  <RoundedRect rect={shoulders} color={BG} opacity={0.85} />
                  <RoundedRect rect={shoulders} color={LINE} style="stroke" strokeWidth={Math.max(0.8, 0.05 * headPx)} opacity={0.9} />
                  <IconMark image={headFrontImg} cx={lx} cy={ly} size={headPx} color={LINE} plate />
                  <IconMark image={headFrontImg} cx={lx} cy={ly} size={headPx} color={ACCENT_GREEN} opacity={0.28} />
                </Group>
              </>
            ) : (
              <>
                <Group origin={vec(lx, ly)} transform={[{ rotate: rot }]}>
                  <RoundedRect rect={shoulders} color={BG} opacity={0.85} />
                  <RoundedRect rect={shoulders} color={LINE} style="stroke" strokeWidth={Math.max(0.8, 0.05 * headPx)} opacity={0.9} />
                </Group>
                <ListenerGlyph x={lx} y={ly} size={headPx * 0.69} rotation={rot} />
              </>
            );
          })()
        )}
        {/* The singled-out path (Echo: the far-wall return). */}
        {highlightPathPx ? <GlowStroke path={highlightPathPx} color={WAVE} width={2.2 * ts} opacity={0.95} /> : null}
        {/* Delay staircase (Beam Steering). */}
        {delayBarPath ? <Path path={delayBarPath} color={WAVE} opacity={0.85} /> : null}
        {/* Coverage −6 dB edges (the bezel's EFF angle, drawn). */}
        {coverageEdgePaths ? (
          <Path path={coverageEdgePaths} color={WAVE} style="stroke" strokeWidth={1.6 * ts} opacity={0.9}>
            <DashPathEffect intervals={[7 * ts, 5 * ts]} />
          </Path>
        ) : null}
        {/* Probe points the module reads (Cardioid REAR): a small mic cross. */}
        {(p.probes ?? []).map((pr, i) => {
          const px = geo.x0 + pr.x * geo.pxPerM;
          const py = geo.y0 + pr.y * geo.pxPerM;
          const r = 5 * ts;
          return (
            <Group key={`probe${i}`}>
              <Circle cx={px} cy={py} r={r} color={BG} opacity={0.75} />
              <Circle cx={px} cy={py} r={r} color={ACCENT_BLUE} style="stroke" strokeWidth={1.2 * ts} />
              <SkLine p1={{ x: px - r * 1.6, y: py }} p2={{ x: px + r * 1.6, y: py }} color={ACCENT_BLUE} strokeWidth={1 * ts} />
              <SkLine p1={{ x: px, y: py - r * 1.6 }} p2={{ x: px, y: py + r * 1.6 }} color={ACCENT_BLUE} strokeWidth={1 * ts} />
            </Group>
          );
        })}
        {/* Selection: amber ring (sources by id, listener as 'listener'). */}
        {selPos ? (
          <Circle cx={selPos.x} cy={selPos.y} r={16 * ts} color={WAVE} style="stroke" strokeWidth={1.6 * ts} opacity={0.85} />
        ) : null}
      </Canvas>
      {/* Labels (outside the canvas — mono, house label idiom). Every size and
          offset here is × ts (the Skia trap, 2026-09-25): the canvas grows in
          FULL SCREEN, RN text does not, so the labels scale themselves. */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {p.outside
          ? ([0, 1, 2, 3] as const).map((b) => {
              const tl = p.outside!.tlDb[b];
              // "−0 dB" read as a typo: an opening says so, and a wall that
              // stops nothing at this frequency reads a plain 0 dB (QA).
              const text =
                scene.boundary[b] === 'open' ? 'NO WALL — ALL OF IT' : Math.round(tl) === 0 ? 'THROUGH 0 dB' : `THROUGH −${Math.round(tl)} dB`;
              const T = wallPx;
              // Side zones are narrow: their tags run vertically down the
              // middle of the zone, like the side wall names.
              const zoneW = p.outside!.marginM * geo.pxPerM;
              const pos =
                b === 0
                  ? { left: midX - 60 * ts, top: Math.max(2, geo.y0 - T - 34 * ts) }
                  : b === 2
                    ? { left: midX - 60 * ts, top: geo.y1 + T + 18 * ts }
                    : b === 1
                      ? { left: geo.x1 + T + zoneW / 2 - 60 * ts, top: midY - 7 * ts, transform: [{ rotate: '90deg' }] }
                      : { left: geo.x0 - T - zoneW / 2 - 60 * ts, top: midY - 7 * ts, transform: [{ rotate: '-90deg' }] };
              return (
                <RNText
                  key={`thru${b}`}
                  style={[
                    styles.wallLabel,
                    styles.labelPlate,
                    { fontSize: 10 * ts, color: '#dfe4ee', width: 120 * ts, textAlign: 'center', paddingHorizontal: 3 * ts, borderRadius: 3 * ts, ...pos },
                  ]}
                >
                  {text}
                </RNText>
              );
            })
          : null}
        {ringGapWide ? (
          // Inside the room's top-left corner on a plate — in the margin it
          // collided with the top wall's name on a small room (Reverb).
          <RNText style={[styles.wallLabel, styles.labelPlate, { fontSize: 10 * ts, color: '#c9a45a', left: geo.x0 + 3 * ts, top: geo.y1 - 17 * ts, paddingHorizontal: 3 * ts, borderRadius: 3 * ts }]}>
            RING GAP {'>'} λ
          </RNText>
        ) : null}
        {(p.probes ?? []).map((pr, i) => (
          <RNText
            key={`probeL${i}`}
            // Dark plate: the blue label vanished on the blue cancelled area
            // exactly when the cardioid worked (walkthrough 2026-09-26).
            style={[styles.wallLabel, styles.labelPlate, { fontSize: 10 * ts, color: ACCENT_BLUE, left: geo.x0 + pr.x * geo.pxPerM + 9 * ts, top: geo.y0 + pr.y * geo.pxPerM - 7 * ts, paddingHorizontal: 3 * ts, borderRadius: 3 * ts }]}
          >
            {pr.label}
          </RNText>
        ))}
        {(p.labels ?? []).map((lb, i) => {
          const lx = geo.x0 + lb.x * geo.pxPerM;
          const ly = geo.y0 + lb.y * geo.pxPerM;
          const centred = lb.side === 'center';
          return (
            <RNText
              key={`objL${i}`}
              style={[
                styles.wallLabel,
                styles.labelPlate,
                {
                  fontSize: 10 * ts,
                  color: lb.color ?? '#dfe4ee',
                  paddingHorizontal: 3 * ts,
                  borderRadius: 3 * ts,
                  top: ly - 7 * ts,
                  ...(centred ? { left: lx - 60 * ts, width: 120 * ts, textAlign: 'center' as const } : { left: lx }),
                },
              ]}
            >
              {lb.text}
            </RNText>
          );
        })}
        {/* ON-PICTURE NAMES (lab fix round 2026-11-14): SPEAKER / SUB / MIC /
            YOU beside each object, right of it, or left when the room's right
            wall is too close. 10 pt × ts on the dark plate, like Module 12. */}
        {(() => {
          const tags = sceneNameTags(scene, { nameTags: p.nameTags, listenerKind: p.listenerKind, draggableListener: !!p.onDragListener });
          const fs = 10 * ts;
          const gap = 13 * ts;
          const tagH = 15 * ts;
          // Right of the object, else left, else below, else above: the first
          // spot inside the room that does not cover a tag already placed
          // (two speakers 3 m apart once put both tags on one spot).
          // The objects themselves count as taken: a tag never covers another glyph.
          const glyphR = 11 * ts;
          const placed: { l: number; t: number; r: number; b: number }[] = [...scene.sources.filter((s) => !s.muted), scene.listener].map((o) => {
            const ox = geo.x0 + o.x * geo.pxPerM;
            const oy = geo.y0 + o.y * geo.pxPerM;
            return { l: ox - glyphR, t: oy - glyphR, r: ox + glyphR, b: oy + glyphR };
          });
          // Text already drawn on the room counts as taken too (checker C3 F-1:
          // "YOU (drag)" sat on "RING GAP > λ" in Room Builder): the RING GAP
          // plate, the probe labels and the module's own object labels.
          const textBox = (l: number, t: number, text: string) => ({ l, t, r: l + text.length * 10 * ts * 0.62 + 6 * ts, b: t + 15 * ts });
          if (ringGapWide) placed.push(textBox(geo.x0 + 3 * ts, geo.y1 - 17 * ts, 'RING GAP > λ'));
          for (const pr of p.probes ?? []) placed.push(textBox(geo.x0 + pr.x * geo.pxPerM + 9 * ts, geo.y0 + pr.y * geo.pxPerM - 7 * ts, pr.label));
          for (const lb of p.labels ?? []) {
            const lx = geo.x0 + lb.x * geo.pxPerM;
            const ly = geo.y0 + lb.y * geo.pxPerM;
            placed.push(lb.side === 'center' ? { l: lx - 60 * ts, t: ly - 7 * ts, r: lx + 60 * ts, b: ly + 8 * ts } : textBox(lx, ly - 7 * ts, lb.text));
          }
          const place = (xm: number, ym: number, text: string, color: string, key: string) => {
            const gx = geo.x0 + xm * geo.pxPerM;
            const gy = geo.y0 + ym * geo.pxPerM;
            const estW = text.length * fs * 0.62 + 6 * ts;
            const spots = [
              { l: gx + gap, t: gy - 7 * ts },
              { l: gx - gap - estW, t: gy - 7 * ts },
              { l: gx - estW / 2, t: gy + gap },
              { l: gx - estW / 2, t: gy - gap - tagH },
              { l: gx + gap, t: gy + gap },
              { l: gx + gap, t: gy - gap - tagH },
              { l: gx - estW / 2, t: gy + gap + tagH },
              { l: gx - estW / 2, t: gy - gap - 2 * tagH },
            ];
            const free = (s: { l: number; t: number }) => placed.every((q) => s.l + estW <= q.l || s.l >= q.r || s.t + tagH <= q.t || s.t >= q.b);
            // Inside the room first; in a small room (Echo's 60 m canyon on a
            // phone) anywhere on the glass rather than on another tag.
            const inRoom = (s: { l: number; t: number }) => s.l >= geo.x0 && s.l + estW <= geo.x1 && s.t >= geo.y0 - 2 && s.t + tagH <= geo.y1 + 2;
            const onGlass = (s: { l: number; t: number }) => s.l >= 0 && s.l + estW <= w && s.t >= 0 && s.t + tagH <= h;
            const spot =
              spots.find((s) => inRoom(s) && free(s)) ??
              spots.find((s) => onGlass(s) && free(s)) ?? { l: Math.max(geo.x0, Math.min(geo.x1 - estW, spots[0].l)), t: spots[0].t };
            placed.push({ l: spot.l, t: spot.t, r: spot.l + estW, b: spot.t + tagH });
            const left = spot.l;
            return (
              <RNText
                key={key}
                style={[styles.wallLabel, styles.labelPlate, { fontSize: fs, color, paddingHorizontal: 3 * ts, borderRadius: 3 * ts, left, top: spot.t }]}
              >
                {text}
              </RNText>
            );
          };
          const byId = new Map(scene.sources.map((s) => [s.id, s]));
          return (
            <>
              {tags.sources.map((t) => {
                const s = byId.get(t.id);
                return s ? place(s.x, s.y, t.text, '#dfe4ee', `name-${t.id}`) : null;
              })}
              {tags.listener ? place(scene.listener.x, scene.listener.y, tags.listener, '#9fe6b0', 'name-listener') : null}
            </>
          );
        })()}
        <RNText style={[styles.wallLabel, { fontSize: 10 * ts, left: midX - 50 * ts, top: geo.y0 - wallPx - 15 * ts, width: 100 * ts, textAlign: 'center' }]}>
          {matLabel(0)}
        </RNText>
        <RNText style={[styles.wallLabel, { fontSize: 10 * ts, left: midX - 50 * ts, top: geo.y1 + wallPx + 2 * ts, width: 100 * ts, textAlign: 'center' }]}>
          {matLabel(2)}
        </RNText>
        <RNText
          style={[styles.wallLabel, { fontSize: 10 * ts, left: geo.x1 + wallPx + 8 * ts - 50 * ts, top: midY - 6 * ts, width: 100 * ts, textAlign: 'center', transform: [{ rotate: '90deg' }] }]}
        >
          {matLabel(1)}
        </RNText>
        <RNText
          style={[styles.wallLabel, { fontSize: 10 * ts, left: geo.x0 - wallPx - 8 * ts - 50 * ts, top: midY - 6 * ts, width: 100 * ts, textAlign: 'center', transform: [{ rotate: '-90deg' }] }]}
        >
          {matLabel(3)}
        </RNText>
        {/* ARRIVALS legend — one row per tick, in TIME order (= the fan's
            left-to-right order), each in its tick's colour. It used to sit as
            five 8-pt labels fanned around the head, where they collided with
            each other (legibility pass 2026-09-25); a stack beside the head
            keeps every number readable at 9 pt and never overlaps itself. */}
        {arrivalFan && arrivalFan.rows.length > 0 ? (() => {
          const rowH = 13 * ts;
          const padX = 5 * ts;
          const padY = 3 * ts;
          const stackW = ARRIVAL_STACK_W * ts;
          const stackH = arrivalFan.rows.length * rowH + padY * 2;
          const ly = geo.y0 + scene.listener.y * geo.pxPerM;
          // In the reserved column right of the room, level with the listener
          // (clamped to the glass) — never over the room or its rays.
          const pick = {
            left: w - arrReserve + 2 * ts,
            top: Math.max(2, Math.min(h - stackH - 2, ly - stackH / 2)),
          };
          const { left, top } = pick;
          return (
            <View pointerEvents="none" style={[styles.arrivalStack, { left, top, width: stackW, paddingHorizontal: padX, paddingVertical: padY, borderRadius: 4 * ts }]}>
              {arrivalFan.rows.map((l, i) => (
                <View key={i} style={{ height: rowH, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <RNText style={[styles.msLabel, { fontSize: 10 * ts, color: l.color }]}>{l.ms}</RNText>
                  <RNText style={[styles.dbLabel, { fontSize: 10 * ts, color: l.color }]}>{l.db}</RNText>
                </View>
              ))}
            </View>
          );
        })() : null}
      </View>
    </View>
  );
}

// ── BarrierSceneView — diffraction (Maekawa knife edge), side view ───────────
// Source left · knife-edge barrier mid · shadow zone right shaded by the REAL
// maekawaAttenuationDb over a grid. Wavefronts are wavelength-true rings; past
// the edge a secondary (Huygens) train wraps into the shadow, its brightness
// per angular band taken from the same Maekawa dB — so low frequencies visibly
// wrap and high frequencies cast a hard shadow.

const BARRIER_SCENE_M = 30; // canvas width spans 30 m (side view)
const BARRIER_TEMP_C = 20;
const BARRIER_SIDE_M = 10; // source and listener each 10 m from the barrier (module geometry)
const BARRIER_EAR_M = 1.5; // source and ear height, m (module geometry)
const PA_CAB_M = 0.6; // PA cabinet height, m — the speaker glyph is scaled to this

/** A whole wavefront TRAIN drawn in ONE worklet path — a full run of concentric
 *  circles at wavelength-true spacing. One component (not N RoomRings), so the
 *  barrier scene reconciles cheaply while a slider drags on the JS thread. The
 *  circles are drawn to `maxR` (clipped by the count loop and the canvas), so
 *  the wave reaches the barrier and beyond regardless of frequency. */
function WaveTrain({
  phase,
  x,
  y,
  spacing,
  count,
  maxR,
}: {
  phase: SharedValue<number>;
  x: number;
  y: number;
  spacing: number;
  count: number;
  maxR: number;
}) {
  const path = useDerivedValue(() => {
    const f = (phase.value / (2 * Math.PI)) % 1;
    const p = Skia.PathBuilder.Make();
    for (let k = 0; k < count; k++) {
      const r = (f + k) * spacing;
      if (r >= 2.5 && r <= maxR) p.addCircle(x, y, r);
    }
    return p.build();
  }, [phase, x, y, spacing, count, maxR]);
  return (
    <>
      <Path path={path} color="#bcd4ff" style="stroke" strokeWidth={3.0} opacity={0.15} blendMode="plus">
        <BlurMask blur={4} style="normal" />
      </Path>
      <Path path={path} color="#e6f0ff" style="stroke" strokeWidth={1.2} opacity={0.32} blendMode="plus" />
    </>
  );
}

/** The diffracted (Huygens) wavelet train wrapping past the barrier edge, drawn
 *  as ONE worklet path per band. `amp` (real Maekawa dB at the band's mid-angle)
 *  sets brightness — low freq wraps visibly, highs stay in shadow. */
function DiffractedTrain({
  phase,
  cx,
  cy,
  spacing,
  count,
  a0,
  sweep,
  amp,
  maxR,
}: {
  phase: SharedValue<number>;
  cx: number;
  cy: number;
  spacing: number;
  count: number;
  a0: number;
  sweep: number;
  amp: number;
  maxR: number;
}) {
  const path = useDerivedValue(() => {
    const f = (phase.value / (2 * Math.PI)) % 1;
    const p = Skia.PathBuilder.Make();
    for (let k = 0; k < count; k++) {
      const r = (f + k) * spacing;
      if (r >= 3 && r <= maxR) p.addArc({ x: cx - r, y: cy - r, width: 2 * r, height: 2 * r }, a0, sweep);
    }
    return p.build();
  }, [phase, cx, cy, spacing, count, a0, sweep, maxR]);
  // Bright enough to SEE the wrap (walkthrough 2026-09-26: it was drawn but
  // too faint to read); `amp` is still the real Maekawa level per band.
  return (
    <>
      <Path path={path} color="#bcd4ff" style="stroke" strokeWidth={3.2} opacity={0.35 * amp} blendMode="plus">
        <BlurMask blur={4} style="normal" />
      </Path>
      <Path path={path} color="#e6f0ff" style="stroke" strokeWidth={1.5} opacity={0.95 * amp} blendMode="plus" />
    </>
  );
}

/** A small two-way cabinet seen from ABOVE (plan views): the top panel of a
 *  0.45 m wide × 0.33 m deep box, the grille strip along its front edge and a
 *  recessed handle on top, front toward `angle` (radians, canvas frame).
 *  `widthPx` = the cabinet's real width at the room's scale. */
function TopPointSpeakerGlyph({ x, y, widthPx, angle }: { x: number; y: number; widthPx: number; angle: number }) {
  const u = widthPx / 0.45; // px per metre for this cabinet
  const parts = useMemo(() => {
    const W = 0.45 * u;
    const D = 0.33 * u;
    // Local frame: front toward +x; (0, 0) = the acoustic centre on the face.
    const top = Skia.PathBuilder.Make();
    top.addRRect(Skia.RRectXY(Skia.XYWHRect(-D, -W / 2, D, W), 0.03 * u, 0.03 * u));
    const grille = Skia.PathBuilder.Make();
    grille.addRRect(Skia.RRectXY(Skia.XYWHRect(-0.035 * u, -W / 2 + 0.01 * u, 0.035 * u, W - 0.02 * u), 0.01 * u, 0.01 * u));
    const handle = Skia.PathBuilder.Make();
    handle.addRRect(Skia.RRectXY(Skia.XYWHRect(-D * 0.62, -0.07 * u, 0.05 * u, 0.14 * u), 0.02 * u, 0.02 * u));
    return { top: top.build(), grille: grille.build(), handle: handle.build(), D };
  }, [u]);
  return (
    <Group transform={[{ translateX: x }, { translateY: y }, { rotate: angle }]}>
      <Path path={parts.top}>
        <LinearGradient start={vec(-parts.D, 0)} end={vec(0, 0)} colors={[BODY_LO, BODY_HI]} />
      </Path>
      <Path path={parts.top} color="#5a5e6a" style="stroke" strokeWidth={1} />
      <Path path={parts.grille} color="#101116" />
      <Path path={parts.handle} color="#0d0e12" />
    </Group>
  );
}

/** A PA top in true SIDE ELEVATION, front toward +x (art pass 2026-10-10):
 *  a 12" two-way top is ≈ 380 W × 600 H × 350 D mm, so from the side it is
 *  its side panel — 16 s tall, ≈ 9.3 s deep — with the grille edge on the
 *  front, a recessed carry handle, and the pole-mount cup underneath. The
 *  side scenes (diffraction, refraction) use this one; a face-on woofer drawn
 *  in a side view was the wrong projection. (x, y) = the acoustic centre. */
function SideElevationSpeakerGlyph({ x, y, s }: { x: number; y: number; s: number }) {
  const parts = useMemo(() => {
    const side = Skia.PathBuilder.Make();
    side.addRRect(Skia.RRectXY(Skia.XYWHRect(-8.65 * s, -8 * s, 9.3 * s, 16 * s), 1.2 * s, 1.2 * s));
    const grille = Skia.PathBuilder.Make();
    grille.addRRect(Skia.RRectXY(Skia.XYWHRect(-0.25 * s, -7.6 * s, 1.0 * s, 15.2 * s), 0.4 * s, 0.4 * s));
    const handle = Skia.PathBuilder.Make();
    handle.addRRect(Skia.RRectXY(Skia.XYWHRect(-6.1 * s, -5.4 * s, 4.2 * s, 1.5 * s), 0.7 * s, 0.7 * s));
    const cup = Skia.PathBuilder.Make();
    cup.moveTo(-5 * s, 8 * s);
    cup.lineTo(-3 * s, 8 * s);
    cup.lineTo(-3.3 * s, 9.6 * s);
    cup.lineTo(-4.7 * s, 9.6 * s);
    cup.close();
    return { side: side.build(), grille: grille.build(), handle: handle.build(), cup: cup.build() };
  }, [s]);
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
      <Path path={parts.side}>
        <LinearGradient start={vec(-8.65 * s, -8 * s)} end={vec(0.65 * s, 8 * s)} colors={[BODY_HI, BODY_LO]} />
      </Path>
      <Path path={parts.side} color="#5a5e6a" style="stroke" strokeWidth={1} />
      <Path path={parts.grille} color="#101116" />
      <Path path={parts.handle} color="#0d0e12" />
      <Path path={parts.cup} color="#3c4049" />
    </Group>
  );
}

/** Diffraction module: side view — source, knife-edge barrier, shadow zone. */
export function BarrierSceneView(p: {
  width: number;
  height?: number;
  freq: number;
  /** Barrier height, m — drawn to scale (2–8 m in the module). */
  barrierM: number;
  phase: SharedValue<number>;
}) {
  const w = p.width;
  const h = p.height ?? 200;
  const ts = useStageTextScale();
  const report = useContext(StageAspectReport);
  useEffect(() => {
    report?.aspect(SIDE_SCENE_ASPECT, 0);
  }, [report]);
  const groundY = h - 18;
  const ppm = w / BARRIER_SCENE_M;
  const c = speedOfSound(BARRIER_TEMP_C);
  const lambdaPx = (c / Math.max(20, p.freq)) * ppm;
  const spacing = Math.max(10, Math.min(w * 0.33, lambdaPx)); // wavelength-true, clamped readable

  // Geometry — the MODULE'S geometry, drawn to ONE scale (px per metre the
  // same across and up), so speaker, person and wall keep their real
  // proportions (walkthrough 2026-09-26). Source and listener 10 m either
  // side of the barrier at 1.5 m, exactly what the LOSS readouts assume;
  // the barrier is its real height, not a fraction of the canvas.
  const bxM = BARRIER_SCENE_M * 0.5;
  const sxM = bxM - BARRIER_SIDE_M;
  const lxM = bxM + BARRIER_SIDE_M;
  const syM = BARRIER_EAR_M;
  const barM = Math.max(0.4, Math.min((groundY - 6) / ppm, p.barrierM));
  const sx = sxM * ppm;
  const sy = groundY - syM * ppm;
  const bx = bxM * ppm;
  const lx = lxM * ppm;
  const eY = groundY - barM * ppm;
  // Level at the listener: the same Maekawa loss the bezel prints, shown on
  // the app's loudness ramp in dB (0 dB = unobstructed → red; 30 dB down →
  // blue), so 63 Hz reads warm and 8 kHz reads cold.
  const listenerLoss = maekawaAttenuationDb(
    Math.hypot(bxM - sxM, barM - syM) + Math.hypot(lxM - bxM, barM - syM),
    lxM - sxM,
    p.freq,
    BARRIER_TEMP_C,
  );
  const listenerLevel = Math.max(0, Math.min(1, 1 - listenerLoss / 30));

  // Ring-train lengths are derived from the CANVAS geometry and the 10 px
  // spacing floor — NOT the live frequency or barrier height — so the count is
  // constant while either slider is dragged and Skia nodes are never remounted
  // mid-drag (keeps the fixed-per-frame node-count invariant; a frequency-tied
  // count was the source of the slider jank). Sized so that even at the tightest
  // (10 px floor) spacing the wavefronts reach past the barrier and wrap into the
  // shadow; at lower frequencies the surplus rings fall off-canvas and are clipped.
  const SPACING_FLOOR = 10; // must match the `spacing` clamp floor above
  const primaryCount = Math.min(40, Math.ceil((bx - sx) / SPACING_FLOOR) + 6);
  const diffCount = Math.min(40, Math.ceil((w - bx) / SPACING_FLOOR) + 2);
  const trainMaxR = Math.hypot(w, groundY); // clip rings to the canvas

  // ── Shadow shading: Maekawa dB sampled over the region behind the barrier,
  //    quantized to 14 dimming buckets, run-length merged. Memoized per
  //    (freq, barrier height) — never per frame.
  const shadow = useMemo(() => {
    const N_SHADE = 14;
    const buckets: SkPathT[] = Array.from({ length: N_SHADE }, () => Skia.Path.Make());
    const X0 = bx + 3;
    const COLS = 76;
    const ROWS = 52;
    const cw = (w - 4 - X0) / COLS;
    const ch = (groundY - 8) / ROWS;
    const S = { x: sxM, y: syM };
    const E = { x: bxM, y: barM };
    for (let r = 0; r < ROWS; r++) {
      const py = 8 + (r + 0.5) * ch;
      const Pm = { y: Math.max(0.05, (groundY - py) / ppm) };
      addFieldRow(buckets, COLS, X0, 8 + r * ch, cw, ch, (col) => {
        const pxx = X0 + (col + 0.5) * cw;
        const Px = pxx / ppm;
        // Line-of-sight test at the barrier plane.
        const yAtBar = S.y + ((Pm.y - S.y) * (E.x - S.x)) / Math.max(1e-6, Px - S.x);
        const over = Math.hypot(E.x - S.x, E.y - S.y) + Math.hypot(Px - E.x, Pm.y - E.y);
        const direct = Math.hypot(Px - S.x, Pm.y - S.y);
        // LOS: negative Fresnel number (2·direct − over ⇒ δ < 0) — the engine
        // returns ~0 there, with the correct soft edge just above the boundary.
        const att = yAtBar > E.y
          ? maekawaAttenuationDb(2 * direct - over, direct, p.freq, BARRIER_TEMP_C)
          : maekawaAttenuationDb(over, direct, p.freq, BARRIER_TEMP_C);
        return Math.round(Math.min(1, att / 28) * (N_SHADE - 1));
      });
    }
    return buckets;
  }, [w, h, groundY, ppm, bx, sxM, syM, bxM, barM, p.freq]);

  // ── Diffraction bands: two angular slices of the shadow, each with an
  //    amplitude from the REAL Maekawa dB at its mid-angle (γ-compressed ^0.75
  //    so the ordering stays honest while deep shadow remains faintly visible).
  const bands = useMemo(() => {
    const th0 = (Math.atan2(eY - sy, bx - sx) * 180) / Math.PI; // shadow boundary
    const thMax = 86; // just short of the barrier's back face
    const mid = th0 + (thMax - th0) * 0.45;
    const mk = (a0: number, a1: number) => {
      const am = (((a0 + a1) / 2) * Math.PI) / 180;
      const rep = (w - bx) * 0.5;
      const Px = (bx + Math.cos(am) * rep) / ppm;
      const Py = Math.max(0.2, (groundY - (eY + Math.sin(am) * rep)) / ppm);
      const over = Math.hypot(bxM - sxM, barM - syM) + Math.hypot(Px - bxM, Py - barM);
      const direct = Math.hypot(Px - sxM, Py - syM);
      const att = maekawaAttenuationDb(over, direct, p.freq, BARRIER_TEMP_C);
      return { a0, sweep: a1 - a0, amp: Math.pow(Math.pow(10, -att / 20), 0.75) };
    };
    return [mk(th0, mid), mk(mid, thMax)];
  }, [w, groundY, ppm, bx, eY, sx, sy, sxM, syM, bxM, barM, p.freq]);

  // The direct wave exists only where the source can SEE: everything except
  // the geometric shadow behind the wall. Clipping the primary rings to it
  // leaves the shadow to the diffracted train alone — the wrap is then the
  // only sound in there, so it reads (walkthrough 2026-09-26).
  const lit = useMemo(() => {
    const path = Skia.PathBuilder.Make();
    const slope = (eY - sy) / (bx - sx); // up-to-the-right (barrier > source)
    const yAtW = eY + slope * (w - bx);
    path.moveTo(0, 0);
    if (yAtW >= 0) {
      path.lineTo(w, 0);
      path.lineTo(w, yAtW);
    } else {
      path.lineTo(bx + (0 - eY) / slope, 0);
    }
    path.lineTo(bx, eY);
    path.lineTo(bx, groundY);
    path.lineTo(0, groundY);
    path.close();
    return path.build();
  }, [w, bx, eY, sx, sy, groundY]);
  const barrier = useMemo(() => {
    const path = Skia.PathBuilder.Make();
    const t = Math.max(3, 0.25 * ppm); // a 25 cm wall
    path.addRect(Skia.XYWHRect(bx - t / 2, eY, t, groundY - eY));
    return path.build();
  }, [bx, eY, groundY, ppm]);
  const barrierT = Math.max(3, 0.25 * ppm);
  // Speaker: a 0.6 m cabinet centred at 1.5 m on a stand (glyph box = 16 s).
  const spkS = (PA_CAB_M * ppm) / 16;
  const stand = useMemo(() => {
    const path = Skia.PathBuilder.Make();
    path.moveTo(sx - 4 * spkS, sy + 8 * spkS);
    path.lineTo(sx - 4 * spkS, groundY);
    return path.build();
  }, [sx, sy, spkS, groundY]);
  const sky = useMemo(() => {
    const path = Skia.PathBuilder.Make();
    path.addRect(Skia.XYWHRect(0, 0, w, groundY));
    return path.build();
  }, [w, groundY]);
  const bust = useMemo(() => {
    const path = Skia.Path.Make();
    appendStanding(path, lx, groundY, ppm);
    return path;
  }, [lx, groundY, ppm]);
  const headY = groundY - 1.63 * ppm;

  return (
    <View style={{ width: w, height: h }}>
      <Canvas style={{ position: 'absolute', width: w, height: h, backgroundColor: BG }}>
        <Path path={sky}>
          <LinearGradient start={vec(0, 0)} end={vec(0, groundY)} colors={['#111420', '#0c0c0f']} />
        </Path>
        {/* Primary wavefronts (wavelength-true spacing) — only where the
            source can see; the shadow gets the diffracted train alone. */}
        <Group clip={lit}>
          <WaveTrain phase={p.phase} x={sx} y={sy} spacing={spacing} count={primaryCount} maxR={trainMaxR} />
        </Group>
        {/* Maekawa shadow: dimming buckets behind the barrier (idx 0 = clear). */}
        {shadow.map((path, i) =>
          i === 0 ? null : <Path key={i} path={path} color="#06070b" opacity={(i / 13) * 0.9} />,
        )}
        {/* Diffracted (Huygens) train wrapping past the edge — brightness per
            band from the Maekawa dB; low freq wraps visibly, highs shadow. */}
        {bands.map((b, k) => (
          <DiffractedTrain
            key={k}
            phase={p.phase}
            cx={bx}
            cy={eY}
            spacing={spacing}
            count={diffCount}
            a0={b.a0}
            sweep={b.sweep}
            amp={b.amp}
            maxR={trainMaxR}
          />
        ))}
        {/* The knife-edge barrier: concrete-toned slab, lit edge cap. */}
        <Path path={barrier}>
          <LinearGradient start={vec(bx - barrierT / 2, 0)} end={vec(bx + barrierT / 2, 0)} colors={['#6a6e79', '#3a3d46']} />
        </Path>
        <Circle cx={bx} cy={eY + 1} r={2.2 * ts} color={WAVE} opacity={0.65}>
          <BlurMask blur={2.4 * ts} style="normal" />
        </Circle>
        <Floor w={w} y={groundY} h={h - groundY} />
        {/* Speaker on its stand, over a dark plate so dense high-frequency
            rings never swallow it. */}
        <Path path={stand} color="#4a4d58" style="stroke" strokeWidth={Math.max(1, 0.05 * ppm)} />
        <Circle cx={sx - 4 * spkS} cy={sy} r={12 * spkS} color={BG} opacity={0.85}>
          <BlurMask blur={3 * spkS} style="normal" />
        </Circle>
        <SideElevationSpeakerGlyph x={sx} y={sy} s={spkS} />
        {/* Listener level halo — the bezel's LOSS on the loudness ramp. */}
        <Circle cx={lx} cy={headY} r={0.55 * ppm} color={levelColor(listenerLevel)} opacity={0.28 + 0.5 * listenerLevel}>
          <BlurMask blur={0.25 * ppm} style="normal" />
        </Circle>
        <PersonStandingFrontAt cx={lx} floorY={groundY} pxPerMm={ppm / 1000} who={castFor('wave.listener')} heightMm={STANDING_MM} />
      </Canvas>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {/* Ring floor disclosed: above ~420 Hz the true λ is finer than the
            10 px minimum ring gap (proportion audit 2026-09-26). */}
        {lambdaPx < 10 ? (
          <RNText style={[styles.sceneLabel, { fontSize: 9 * ts, right: 8 * ts, top: 8 * ts, color: '#c9a45a' }]}>RING GAP {'>'} λ</RNText>
        ) : null}
        {/* Bright enough to read on the dark wedge (walkthrough 2026-09-26). */}
        <RNText style={[styles.sceneLabel, { fontSize: 9 * ts, left: bx + (lx - bx) / 2 - 50 * ts, top: groundY - 14 * ts, width: 100 * ts, textAlign: 'center', color: '#c9d3e6' }]}>
          SHADOW ZONE
        </RNText>
      </View>
    </View>
  );
}

// ── GradientSceneView — refraction (temperature gradient bends rays) ─────────
// Outdoor side view: a fan of rays launched at several elevations, each height
// following the engine's refractedRayHeight (curving DOWN under an inversion,
// UP under a lapse), a distant listener, a warm/cool sky tint telling the
// temperature profile, wind (optional) skewing the fan.

// ONE model for picture and readouts (owner 2026-09-26 walkthrough): the
// drawing used to bend its rays with an undisclosed 15× gradient over a 90 m
// scene while the bezel quoted the real one at 150 m. Now both use the same
// dc/dz (module units × GRAD_PER_UNIT) and the picture is honest about the one
// thing it exaggerates: HEIGHT, drawn ×GRAD_V_EXAG and tagged on the display.
// Real refraction is a few metres over hundreds of metres — invisible at 1:1.
const GRAD_SCENE_M = 400; // canvas width spans 400 m
const GRAD_TEMP_C = 20;
const GRAD_PER_UNIT = 0.08; // (m/s)/m per unit of the module's gradient (±1)
const GRAD_V_EXAG = 20; // heights drawn ×20 — shown as "HEIGHT ×20"
const GRAD_LISTENER_M = 150; // the listener, and the bezel's H @150 m ray
/** Drawn launch slopes (px rise per px run on the picture). The real launch
 *  angle is slope ÷ GRAD_V_EXAG (0.75 → 2.1°). Index GRAD_HERO is the level
 *  launch — the amber ray the bezel's H @150 m reads. */
const GRAD_SLOPES = [-0.3, -0.12, 0, 0.15, 0.3, 0.5, 0.75];
const GRAD_HERO = 2;

function mixRgb(a: [number, number, number], b: [number, number, number], t: number): string {
  const q = Math.max(0, Math.min(1, t));
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * q)},${Math.round(a[1] + (b[1] - a[1]) * q)},${Math.round(a[2] + (b[2] - a[2]) * q)})`;
}

/** One animated wavefront riding the curved ray fan: a polyline across the
 *  rays at equal propagation distance. The height math inlined in the worklet
 *  is EXACTLY refractedRayHeight's formula (h0 + kCurv·x², kCurv = −grad/2c)
 *  plus the launch tilt — inlined because engine functions aren't worklets. */
function GradientFront({
  phase,
  i,
  h0,
  kCurv,
  ppm,
  groundY,
  x0px,
  maxXm,
}: {
  phase: SharedValue<number>;
  i: number;
  h0: number;
  kCurv: number;
  ppm: number;
  groundY: number;
  x0px: number;
  maxXm: number;
}) {
  const path = useDerivedValue(() => {
    const f = (phase.value / (2 * Math.PI)) % 1;
    const u = (f + i) / RING_N;
    const x = u * maxXm;
    const p = Skia.PathBuilder.Make();
    let pen = false;
    for (let k = 0; k < GRAD_SLOPES.length; k++) {
      // Real height (m): launch slope is the drawn slope ÷ the exaggeration.
      const y = h0 + (GRAD_SLOPES[k] / GRAD_V_EXAG) * x + kCurv * x * x;
      if (y < 0.05) { pen = false; continue; }
      const px = x0px + x * ppm;
      const py = groundY - y * ppm * GRAD_V_EXAG;
      if (py < 4) { pen = false; continue; }
      if (!pen) { p.moveTo(px, py); pen = true; } else p.lineTo(px, py);
    }
    return p.build();
  }, [phase, i, h0, kCurv, ppm, groundY, x0px, maxXm]);
  const op = useDerivedValue(() => {
    const f = (phase.value / (2 * Math.PI)) % 1;
    const u = (f + i) / RING_N;
    return 0.5 * Math.min(1, u / 0.1) * (1 - u) * (1 - u);
  }, [phase, i]);
  return <Path path={path} color="#e6f0ff" style="stroke" strokeWidth={1.3} opacity={op} blendMode="plus" />;
}

/** Refraction module: outdoor side view — temperature gradient bends rays. */
export function GradientSceneView(p: {
  width: number;
  height?: number;
  /** −1 (lapse, bends up) … +1 (inversion, bends down). */
  gradient01: number;
  wind01?: number;
  phase: SharedValue<number>;
}) {
  const w = p.width;
  const h = p.height ?? 200;
  const ts = useStageTextScale();
  const report = useContext(StageAspectReport);
  useEffect(() => {
    report?.aspect(SIDE_SCENE_ASPECT, 0);
  }, [report]);
  const groundY = h - 16;
  const ppm = w / GRAD_SCENE_M; // horizontal px per metre
  const ppmY = ppm * GRAD_V_EXAG; // vertical px per metre (exaggerated)
  const wind = p.wind01 ?? 0;
  // The SAME dc/dz the module's BEND / H @150 m readouts use: gradient plus
  // wind shear as an equivalent gradient (0.55/1.2 relative weight), × 0.08
  // (m/s)/m. Disclosed teaching simplification — linear-gradient ray.
  const effGrad = (p.gradient01 + wind * (0.55 / 1.2)) * GRAD_PER_UNIT;
  const c = speedOfSound(GRAD_TEMP_C);
  const kCurv = -effGrad / (2 * c);
  const h0 = 2.0; // source height, m
  const srcXm = 8;
  const x0px = srcXm * ppm;
  const maxXm = GRAD_SCENE_M - srcXm - 6;

  // Static ray fan — heights straight from the ENGINE's refractedRayHeight
  // (plus the launch tilt m·x), sampled to polylines. Memoized per params.
  const rays = useMemo(() => {
    const dim = Skia.Path.Make();
    const hot = Skia.Path.Make();
    const N = 46;
    for (let j = 0; j < GRAD_SLOPES.length; j++) {
      const m = GRAD_SLOPES[j] / GRAD_V_EXAG; // real launch slope
      const target = j === GRAD_HERO ? hot : dim; // amber = the level launch the bezel reads
      let pen = false;
      for (let k = 0; k <= N; k++) {
        const x = (k / N) * maxXm;
        const y = refractedRayHeight(h0, x, effGrad, GRAD_TEMP_C) + m * x; // real m
        if (y < 0.02) break; // grounded
        const px = x0px + x * ppm;
        const py = groundY - y * ppmY;
        if (py < 4) break; // off the top
        if (!pen) { target.moveTo(px, py); pen = true; } else target.lineTo(px, py);
      }
    }
    return { dim, hot };
  }, [effGrad, maxXm, x0px, ppm, ppmY, groundY]);

  // Sky: warm/cool vertical tint telling the temperature profile (inversion =
  // warm aloft over cool ground; lapse = the reverse). Thermometer strip at
  // the left edge mirrors it.
  const WARM: [number, number, number] = [52, 34, 14];
  const COOL: [number, number, number] = [10, 16, 30];
  const topCol = mixRgb(COOL, WARM, (p.gradient01 + 1) / 2);
  const botCol = mixRgb(COOL, WARM, (1 - p.gradient01) / 2);
  const sky = useMemo(() => {
    const path = Skia.PathBuilder.Make();
    path.addRect(Skia.XYWHRect(0, 0, w, groundY));
    return path.build();
  }, [w, groundY]);
  const thermo = useMemo(() => {
    const path = Skia.PathBuilder.Make();
    path.addRect(Skia.XYWHRect(4 * ts, 8, 4 * ts, groundY - 16));
    return path.build();
  }, [groundY, ts]);

  // Wind arrows (drawn, not text): 2 strokes near the top, length ∝ wind.
  const windPath = useMemo(() => {
    const path = Skia.PathBuilder.Make();
    if (Math.abs(wind) < 0.04) return path.build();
    // × ts: the arrows zoom with their WIND label (QA 2026-09-26, D35.4).
    const len = (16 + 30 * Math.abs(wind)) * ts;
    const dir = wind > 0 ? 1 : -1;
    for (const yy of [16 * ts, 26 * ts]) {
      const xc = w * 0.5 - (dir * len) / 2;
      path.moveTo(xc, yy);
      path.lineTo(xc + dir * len, yy);
      path.moveTo(xc + dir * len, yy);
      path.lineTo(xc + dir * (len - 5 * ts), yy - 3.2 * ts);
      path.moveTo(xc + dir * len, yy);
      path.lineTo(xc + dir * (len - 5 * ts), yy + 3.2 * ts);
    }
    return path.build();
  }, [w, wind, ts]);

  // The distant listener — a SMALL STANDING PERSON 150 m out (owner
  // 2026-10-31: the lone side head stood ~50 px tall, read as close listening,
  // not a person far away). The house standing figure (appendStanding +
  // StandingHead, as Diffraction's listener) drawn UNIFORMLY at the SAME ×20
  // height scale as the rays: feet on the ground, head centred 1.63 m up, so
  // a ray at a standing ear's 1.6 m visibly reaches the head, and the whole
  // person stays in the one stated exaggeration (≈ 34 px tall at 390 px wide,
  // a 2 m speaker pole beside it ≈ 39 px). True width would be < 1 px at
  // 150 m; uniform ×20 keeps a readable whole person instead of a stretched one.
  const listenerX = x0px + GRAD_LISTENER_M * ppm;
  const listenerBody = useMemo(() => {
    const path = Skia.Path.Make();
    appendStanding(path, listenerX, groundY, ppmY);
    return path;
  }, [listenerX, groundY, ppmY]);

  // "UNIFORM AIR" must account for wind shear too (fix 2026-08-28) — it was
  // printed over a visibly bent ray fan whenever WIND alone did the bending.
  const uniform = Math.abs(p.gradient01 + (p.wind01 ?? 0) * (0.55 / 1.2)) < 0.1;
  // D38: at NEUTRAL the air is one temperature even when wind bends the rays.
  const evenTemp = Math.abs(p.gradient01) < 0.05;
  const topLabel = uniform ? '' : evenTemp ? 'WIND SHEAR' : p.gradient01 > 0 ? 'WARM AIR' : 'COOL AIR';
  const botLabel = uniform ? 'UNIFORM AIR' : evenTemp ? 'EVEN TEMPERATURE' : p.gradient01 > 0 ? 'COOL AIR' : 'WARM AIR';

  return (
    <View style={{ width: w, height: h }}>
      <Canvas style={{ position: 'absolute', width: w, height: h, backgroundColor: BG }}>
        <Path path={sky}>
          <LinearGradient start={vec(0, 0)} end={vec(0, groundY)} colors={[topCol, '#0c0c0f', botCol]} positions={[0, 0.55, 1]} />
        </Path>
        {/* Thermometer strip: the same profile, readable at a glance. */}
        <Path path={thermo}>
          <LinearGradient
            start={vec(0, 8)}
            end={vec(0, groundY - 8)}
            colors={[mixRgb([80, 90, 110], [255, 176, 77], (p.gradient01 + 1) / 2), mixRgb([80, 90, 110], [255, 176, 77], (1 - p.gradient01) / 2)]}
          />
        </Path>
        {/* The ray fan: engine-true curved paths, one amber hero mid-fan. */}
        <GlowStroke path={rays.dim} color={ACCENT_BLUE} width={1.1 * ts} opacity={0.5} />
        <GlowStroke path={rays.hot} color={WAVE} width={1.5 * ts} opacity={0.85} />
        {/* Animated wavefronts riding the fan. */}
        {Array.from({ length: RING_N }, (_, i) => (
          <GradientFront key={i} phase={p.phase} i={i} h0={h0} kCurv={kCurv} ppm={ppm} groundY={groundY} x0px={x0px} maxXm={maxXm} />
        ))}
        {/* Wind cue. */}
        <Path path={windPath} color="#9aa3b5" style="stroke" strokeWidth={1.4 * ts} strokeCap="round" opacity={0.7} />
        <Floor w={w} y={groundY} h={h - groundY} />
        {/* Source: small PA on a pole, near the ground at left. */}
        <SkLine p1={{ x: x0px, y: groundY - h0 * ppmY + 9 * ts }} p2={{ x: x0px, y: groundY }} color="#4a4d58" strokeWidth={2 * ts} />
        <SideElevationSpeakerGlyph x={x0px + 4 * ts} y={groundY - h0 * ppmY} s={1.0 * ts} />
        {/* The distant listener. An OPAQUE body fill first (clash sweep
            2026-10-10): the LineBust plate is translucent, and the ray fan
            must pass BEHIND the person, not show through it. */}
        <PersonStandingFrontAt cx={listenerX} floorY={groundY} pxPerMm={ppmY / 1000} who={castFor('wave.listener')} heightMm={STANDING_MM} />
      </Canvas>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {topLabel ? <RNText style={[styles.sceneLabel, { fontSize: 9 * ts, left: 12 * ts, top: 10 * ts }]}>{topLabel}</RNText> : null}
        {/* Clear of the speaker: it sits on its pole ABOVE this label now,
            and the label starts past the cabinet's width (it used to be
            hidden behind it — walkthrough 2026-09-26). */}
        <RNText style={[styles.sceneLabel, { fontSize: 9 * ts, left: x0px + 26 * ts, top: groundY - 14 * ts }]}>{botLabel}</RNText>
        {/* The one exaggeration, said on the picture. */}
        <RNText style={[styles.sceneLabel, { fontSize: 9 * ts, right: 8 * ts, top: 10 * ts, color: '#c9a45a', backgroundColor: 'rgba(8,9,13,0.72)', paddingHorizontal: 3 * ts, borderRadius: 3 * ts, overflow: 'hidden' }]}>{`HEIGHT ×${GRAD_V_EXAG}`}</RNText>
        <RNText style={[styles.sceneLabel, { fontSize: 9 * ts, left: listenerX - 20 * ts, top: groundY + 2 * ts, width: 40 * ts, textAlign: 'center' }]}>
          {`${GRAD_LISTENER_M} m`}
        </RNText>
        {Math.abs(wind) >= 0.04 ? (
          <RNText style={[styles.sceneLabel, { fontSize: 9 * ts, left: w * 0.5 - 24 * ts, top: 30 * ts, width: 48 * ts, textAlign: 'center' }]}>WIND</RNText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Lab display law (owner 2026-09-25): nothing under 9 pt on the glass. Each
  // use site multiplies fontSize by useStageTextScale() for FULL SCREEN.
  labelPlate: { backgroundColor: 'rgba(8,9,13,0.72)', overflow: 'hidden' },
  wallLabel: {
    position: 'absolute',
    fontFamily: fonts.mono,
    fontSize: 9,
    letterSpacing: 0.6,
    color: '#8f95a6',
  },
  arrivalStack: {
    position: 'absolute',
    backgroundColor: 'rgba(8,9,13,0.78)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#2a2d38',
  },
  msLabel: {
    fontFamily: fonts.mono,
    fontSize: 9,
  },
  dbLabel: {
    fontFamily: fonts.mono,
    fontSize: 9,
    fontWeight: '700',
  },
  sceneLabel: {
    position: 'absolute',
    fontFamily: fonts.mono,
    fontSize: 9,
    letterSpacing: 0.8,
    color: '#8f95a6',
  },
});
