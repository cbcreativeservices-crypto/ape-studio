/**
 * THE SEATING DRAWINGS (frame S) — every Lab 5 ensemble in three views:
 *
 *   <SeatingPlan/>     from above, the conductor's view (u = x, v = z)
 *   <SeatingFront/>    from the hall (u = x, v = y)
 *   <SeatingSection/>  cut along the center line, from the conductor's right
 *                      (u = −z, v = y): the players within SECTION_SLICE of
 *                      the center line
 *
 * Each player is an illustrated person at true size (the house figure: the
 * head is a skin-tone mass of the figure — FigureHead — never a separate
 * icon), on a chair or standing, with the real instrument in its playing
 * position: the bowed family from its own outline (bowedSpec.outline), the
 * winds and brass as their bodies and bells, timpani from Lab 1's timpano,
 * the grand piano, the harp; chairs, music stands, risers, the podium and the
 * conductor. Light from the upper left: a gradient for form, a lit rim, a
 * core shadow, a contour — batched by MATERIAL (one path per material per
 * depth layer) so a 50-player orchestra stays a few dozen draws.
 *
 * Static (D8): built once per seating and view, cached. `hi`: one section
 * lit (the rest dimmed) and outlined in amber — never colour alone (an
 * outline marks it too).
 */
import { useMemo, type ReactElement } from 'react';
import { BlurMask, ColorMatrix, DashPathEffect, Group, LinearGradient, Paint, Path, PathOp, RadialGradient, Skia, vec, type SkRect } from '@shopify/react-native-skia';
import { ARM, armPath, drawHand3, FIGURE_SKIN, FIGURE_TONES, FigureHead, FigureMass, handShape, headAbove, headFront, headProfile, intoCollar, limb, Nails, type GarmentBox } from '../players/PlayerFigure';
import { pt } from '../players/playerPose.ts';
import { HAND, h3, type HandSkeleton, type HandView, type V3 } from '../players/handModel.ts';
// Figure pass 3: every necked string and keyed wind or brass player's arms
// and hands, solved once per kind in the player's frame (ensembleHands.ts).
import { bowedFrameOf, BOWED_POSE, ensembleBowed, FLUTE, holdOf, TROMBONE, TRUMPET, trumpetAxis, tromboneAxis, WIND, type Arm3, type Hold } from './ensembleHands.ts';
import { outline, BOWED, fbHalf, fingerboardZ, halfWidth, stationsOf, stringYs, stringZ, type BowedSpec } from '../bowed/bowedSpec.ts';
import { TimpanoSide, TimpanoTop } from '../concert/TimpaniArt';
import { DrumPlan, CymbalPlan, CymbalSide, DrumExterior, SnareStandSide } from '../drums/DrumArt';
import { CONCERT_BD_36x16, CONCERT_SNARE_14x65 } from '../drums/concertSpec.ts';
import { DEG, planDir, uv, type StageView } from './frameS.ts';
import { DIMS, headTop, isVoice, sectionBox, BASS_DRUM_STATION, TIMPANI_MALLETS, TIMPANI_SET, type Gear, type Seat, type Seating } from './seating.ts';
// Group 4: the band players and the stage gear (drawn into these batches) —
// the drum kit (one kind for groups 4 and 5) is Lab 1's shared kit, whole.
import { BAND_KINDS, bandElevInstrument, bandElevWhole, bandGearElev, bandGearPlan, bandPlanInstrument, bandPlanWhole, gearBehind, type BandTools } from './BandArt';
// group 5 (sections): the mallet rows, the congas — reused, never redrawn from scratch.
import { KIND, STAND_LIFT, TBN_MOUTH_AHEAD, TBN_TILT_DEG } from './seating.ts';
import { isNatural, ROWS } from '../mallets/malletSpec.ts';
import { CONGA_DIMS } from '../../m04aCongas/model.ts';
// group 2: the voices' sizes (a child is the adult figure at its scale).
import { VOX } from './seatingVoices.ts';
// (figure V2, wave 6 of D78: the plan from above in the approved look, behind SeatingView's `v2`)
import { PlayerTopV2, MarkerTopV2, type TopGrip, type TopPlayer } from '../figureV2/elsewhereTop';
import { castForKey, castInTurn, CAST_IN_TURN } from '../figureV2/markerPose';
import { famFrontRegion, famPlan, FamilyFigureFrontV2, FamilyFigureV2, type FamIn, type FamPlan, type FamSkeleton, type FamView } from '../figureV2/familyV2';
import { PersonFrontV2 } from '../figureV2/FigureV2Front';
import { FRONT_SEATED, FRONT_STANDING } from '../figureV2/frontPlan.ts';
import { PersonSideV2 } from '../figureV2/personV2';
import { ConductorV2 } from '../figureV2/conductorV2';
import { ChoristerV2 } from '../figureV2/choristerV2';
import { bowNearFrog, hold2Of, KIND2, type Stick } from './ensembles2Holds';
import { CAST, castFor } from '../figureV2/cast';
// (2026-11-26) the seated acoustic guitar and the mandolin: the shared guitar family's own drawings at true size
import { GuitarEdge, GuitarFace } from '../guitars/GuitarArt';
import { geomOf, outlinePoly } from '../guitars/guitarSpec.ts';
import type { GuitarScene } from '../guitars/guitarModel.ts';
import { GUITAR_POSE, HELD_DRAWN } from './bandStage.ts';
import { SINGER_SIDE } from '../voice/voicePose.ts';
import { poseOnTalker } from '../broadcast/talkerPose.ts';
import type { CastId, CastMember } from '../figureV2/cast';

type SkPath = ReturnType<typeof Skia.Path.Make>;
const make = () => Skia.Path.Make();
const AMBER = '#ffc64d';
const IN = 25.4;
/** The section view shows the players within this distance of the center line (mm). */
export const SECTION_SLICE = 1700;
/** The timpani set round its player (seating.ts TIMPANI_SET; pure, so the labels share it). */
const TIMP = TIMPANI_SET;
/** A grand piano's drawn size (mm): the piano family's ≈ 2.1 m grand, 1.5 m wide. */
export const GRAND = { L: 2100, W: 1500 } as const;

/* ── materials (upper-left light; the house palette) ── */
type Mat = { ramp: string[]; rim: string; core: string; edge: string; rimW: number; coreW: number };
const MATS = {
  /** A bowed instrument's ribs seen from above at a grazing angle (art pass 2026-10-10): the varnish, in shade.
   *  FIRST, so the fingerboard and the pegbox paint over it. */
  rib: { ramp: ['#8a4a1e', '#5a2a0e', '#381806', '#1c0b03'], rim: '#c98a52', core: '#0e0501', edge: '#140702', rimW: 3, coreW: 10 },
  /** The same ribs in elevation, where they face the viewer (lab art fix 2026-10-16). */
  ribLit: { ramp: ['#c27a3c', '#93501f', '#5e2c0c', '#2e1204'], rim: '#f0b070', core: '#140702', edge: '#1e0c04', rimW: 4, coreW: 14 },
  varnish: { ramp: ['#e8a860', '#b86a2a', '#7a3a12', '#3d1a06'], rim: '#ffd9a0', core: '#1a0a02', edge: '#2a1206', rimW: 6, coreW: 22 },
  ebony: { ramp: ['#3a332e', '#1d1815', '#0c0a08', '#050403'], rim: '#8a7d70', core: '#000', edge: '#000', rimW: 3, coreW: 8 },
  brass: { ramp: ['#fff1b8', '#e8c25c', '#a87a1e', '#5e3e0a'], rim: '#fffbe0', core: '#2e1e04', edge: '#3a2806', rimW: 5, coreW: 18 },
  silver: { ramp: ['#ffffff', '#cfd4dc', '#8a909c', '#4a4e57'], rim: '#ffffff', core: '#1c1e22', edge: '#2a2c32', rimW: 3, coreW: 8 },
  blackwood: { ramp: ['#4a4a52', '#26262c', '#101013', '#050506'], rim: '#9a9aa6', core: '#000', edge: '#000', rimW: 3, coreW: 10 },
  maple: { ramp: ['#e0a060', '#a0582a', '#5e2c10', '#2e1406'], rim: '#ffd0a0', core: '#140802', edge: '#1e0c04', rimW: 4, coreW: 14 },
  chair: { ramp: ['#4a4c55', '#2e3036', '#1b1c21', '#0f1013'], rim: '#8d929d', core: '#050506', edge: '#08080a', rimW: 5, coreW: 20 },
  steel: { ramp: ['#6a6e78', '#4a4e57', '#2a2c32', '#16171b'], rim: '#a8adb8', core: '#050506', edge: '#0b0c0f', rimW: 3, coreW: 8 },
  riser: { ramp: ['#4a3826', '#3a2c1e', '#2a1f15', '#1c140d'], rim: '#8a6a48', core: '#0a0704', edge: '#120c07', rimW: 10, coreW: 40 },
  harpGold: { ramp: ['#fff0c0', '#e0b860', '#9a7020', '#4a3208'], rim: '#fffbe8', core: '#2a1a02', edge: '#3a2604', rimW: 5, coreW: 16 },
  piano: { ramp: ['#4a4c54', '#1e1f24', '#0b0b0d', '#030304'], rim: '#9a9eaa', core: '#000', edge: '#000', rimW: 6, coreW: 24 },
  // Group 4 (BandArt.tsx): amp and wedge vinyl, grille cloth, a sunburst
  // guitar, a cherry bass, the keyboard's keys.
  tolex: { ramp: ['#3c3e45', '#25262b', '#16171a', '#0b0b0d'], rim: '#80848f', core: '#000', edge: '#050506', rimW: 5, coreW: 18 },
  cloth: { ramp: ['#8a8170', '#5e5748', '#3a352b', '#221f19'], rim: '#c9bfa6', core: '#0e0c09', edge: '#1a1712', rimW: 3, coreW: 10 },
  sunburst: { ramp: ['#f0b25a', '#c4561c', '#6e1e0a', '#260803'], rim: '#ffd9a0', core: '#120402', edge: '#1c0703', rimW: 5, coreW: 18 },
  cherry: { ramp: ['#e06a6a', '#a2222a', '#5a0c12', '#2a0507'], rim: '#ffc0c0', core: '#140203', edge: '#1e0406', rimW: 5, coreW: 18 },
  ivory: { ramp: ['#ffffff', '#eeeae0', '#cfc9bb', '#9e9889'], rim: '#ffffff', core: '#5e594d', edge: '#4a463c', rimW: 2, coreW: 6 },
  /** Hair (lab art fix 2026-10-16: no bald mannequins) — four everyday tones,
   *  painted over the heads (HAIR_MATS), never in the instruments' pass. */
  hairBlack: { ramp: ['#4a4440', '#26211e', '#141110', '#080706'], rim: '#8a8078', core: '#000', edge: '#050404', rimW: 3, coreW: 9 },
  hairBrown: { ramp: ['#8a5a36', '#5e3a20', '#3a2312', '#1e1209'], rim: '#c08a5c', core: '#0e0804', edge: '#140b05', rimW: 3, coreW: 9 },
  hairDark: { ramp: ['#5e4430', '#3e2a1c', '#261910', '#130c07'], rim: '#9a785a', core: '#060403', edge: '#0c0805', rimW: 3, coreW: 9 },
  hairGrey: { ramp: ['#d6d4d0', '#a8a5a0', '#76736e', '#4a4844'], rim: '#ffffff', core: '#2a2826', edge: '#3a3835', rimW: 3, coreW: 9 },
  /** group 5: a rawhide drum head (the hand-drum family's RAWHIDE tones). */
  hide: { ramp: ['#f6e9cc', '#e6cf9e', '#c9a874', '#8e7046'], rim: '#fffaf0', core: '#5a4428', edge: '#5e4626', rimW: 4, coreW: 14 },
} satisfies Record<string, Mat>;
type MatId = keyof typeof MATS;
const HAIR_MATS = ['hairBlack', 'hairBrown', 'hairDark', 'hairGrey'] as const satisfies readonly MatId[];
const isHair = (m: MatId) => (HAIR_MATS as readonly MatId[]).includes(m);
/** A player's hair tone, fixed per seat (a spread of everyday colours). */
function hairOf(s: Seat): (typeof HAIR_MATS)[number] {
  let h = 0;
  for (let i = 0; i < s.id.length; i++) h = (h * 31 + s.id.charCodeAt(i)) >>> 0;
  return HAIR_MATS[[0, 1, 2, 0, 2, 1, 3, 2, 0, 1][h % 10]];
}
type FigTone = 'shirt' | 'trousers' | 'skin' | 'shoe' | 'seat';

const lookCache = new WeakMap<SkPath, { rim: SkPath; core: SkPath }>();
function lookOf(path: SkPath, m: Mat) {
  const hit = lookCache.get(path);
  if (hit) return hit;
  const shifted = (dx: number, dy: number) => {
    const q = path.copy();
    q.offset(dx, dy);
    return q;
  };
  const look = { rim: Skia.Path.MakeFromOp(path, shifted(m.rimW * 0.8, m.rimW), PathOp.Difference) ?? make(), core: Skia.Path.MakeFromOp(path, shifted(-m.coreW * 0.75, -m.coreW), PathOp.Difference) ?? make() };
  lookCache.set(path, look);
  return look;
}

/** One material mass: gradient, core shadow, lit rim, contour. */
function Mass({ path, mat, contour = 2 }: { path: SkPath; mat: MatId; contour?: number }) {
  const m = MATS[mat];
  const look = lookOf(path, m);
  const b = path.getBounds();
  return (
    <Group>
      <Path path={path}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + b.width, b.y + b.height)} colors={m.ramp} positions={[0, 0.38, 0.72, 1]} />
      </Path>
      <Group clip={path}>
        <Path path={look.core} color={m.core} opacity={0.5}>
          <BlurMask blur={m.coreW * 0.45} style="normal" />
        </Path>
      </Group>
      <Path path={look.rim} color={m.rim} opacity={0.55} />
      <Path path={path} style="stroke" strokeWidth={contour} color={m.edge} opacity={0.9} />
    </Group>
  );
}

/* ── a BATCH: one path per material, per depth layer ── */
type Batch = {
  fig: Record<FigTone, SkPath>;
  /** The elevation figures' arms: their own mass, painted over the torso. */
  sleeves: SkPath;
  /** The shoulder joints of those figures (the sleeves' quiet zone). */
  shoulders: SkPath;
  mat: Record<MatId, SkPath>;
  /** Thin strokes: bow hair and sticks, music-stand legs, chair legs, strings. */
  hair: SkPath;
  stick: SkPath;
  legs: SkPath;
  desks: SkPath;
  /** Dark openings (bells seen into, f-holes). */
  holes: SkPath;
  /** Items drawn by their own components (timpani, the snare, a cymbal, the piano);
   *  `foot`: the item's outline in the view (the labels keep off it). */
  extra: { key: string; el: ReactElement; foot?: SkPath }[];
  /** Figure pass 3: the posed hands' parts BEHIND what they hold (a thumb
   *  behind a neck, fingers round the far side of a tube) — painted before
   *  the instruments; the digits' edges and the nails over the hands. */
  skinBack: SkPath;
  handLines: SkPath;
  nails: SkPath;
  /** The sleeves' creases (the crook of each bent elbow), drawn on the sleeves. */
  folds: SkPath;
  /** A bow on the far side of its instrument (painted before the instruments). */
  stickBack: SkPath;
  /** The shirt's creases seen from above (the shoulder blades, the spine's
   *  groove), drawn on the shirts. */
  creases: SkPath;
};
function newBatch(): Batch {
  return {
    fig: { shirt: make(), trousers: make(), skin: make(), shoe: make(), seat: make() },
    skinBack: make(),
    folds: make(),
    creases: make(),
    stickBack: make(),
    handLines: make(),
    nails: make(),
    sleeves: make(),
    shoulders: make(),
    mat: Object.fromEntries((Object.keys(MATS) as MatId[]).map((k) => [k, make()])) as Record<MatId, SkPath>,
    hair: make(),
    stick: make(),
    legs: make(),
    desks: make(),
    holes: make(),
    extra: [],
  };
}

/** Add a part to a figure mass as a UNION (figure review 2026-10-08): with
 *  addPath, a torso and the shoulder oval drawn in opposite directions
 *  cancelled where they overlapped — a hole over the chest that read as a
 *  coat hanger and a long neck. */
function addFig(b: Batch, tone: FigTone, q: SkPath): void {
  b.fig[tone] = Skia.Path.MakeFromOp(b.fig[tone], q, PathOp.Union) ?? b.fig[tone];
}

/* ── geometry helpers (build time) ── */
type P2 = { u: number; v: number };
const P = (u: number, v: number): P2 => ({ u, v });/** A path-op result as a WINDING path (ops may return even-odd; batch paths fill by winding). */
function asWinding(p: SkPath | null): SkPath {
  if (!p) return make();
  return p.makeAsWinding() ?? p;
}
function capsule(a: P2, b: P2, r: number): SkPath {
  return limb([pt(a.u, a.v), pt(b.u, b.v)], [r, r]);
}
function taper(a: P2, b: P2, ra: number, rb: number): SkPath {
  return limb([pt(a.u, a.v), pt(b.u, b.v)], [ra, rb]);
}
function ellipse(c: P2, rx: number, ry: number): SkPath {
  const p = Skia.PathBuilder.Make();
  p.addOval(Skia.XYWHRect(c.u - rx, c.v - ry, rx * 2, ry * 2), false, 1);
  return p.build();
}
function rr(x0: number, y0: number, x1: number, y1: number, r: number): SkPath {
  const p = Skia.PathBuilder.Make();
  p.addRRect(Skia.RRectXY(Skia.XYWHRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)), r, r));
  return p.build();
}
function poly(pts: readonly P2[]): SkPath {
  const p = Skia.PathBuilder.Make();
  pts.forEach((q, i) => (i === 0 ? p.moveTo(q.u, q.v) : p.lineTo(q.u, q.v)));
  p.close();
  return p.build();
}
function line(p: SkPath, a: P2, b: P2): SkPath {
  p.moveTo(a.u, a.v);
  p.lineTo(b.u, b.v);
  return p;
}
/** A bell's flare from a narrow end to a wide mouth (a trapezoid with a curved mouth). */
function flare(a: P2, b: P2, ra: number, rb: number): SkPath {
  const L = Math.hypot(b.u - a.u, b.v - a.v) || 1;
  const nx = -(b.v - a.v) / L;
  const ny = (b.u - a.u) / L;
  const p = Skia.PathBuilder.Make();
  p.moveTo(a.u + nx * ra, a.v + ny * ra);
  p.quadTo((a.u + b.u) / 2 + nx * ra * 1.4, (a.v + b.v) / 2 + ny * ra * 1.4, b.u + nx * rb, b.v + ny * rb);
  p.lineTo(b.u - nx * rb, b.v - ny * rb);
  p.quadTo((a.u + b.u) / 2 - nx * ra * 1.4, (a.v + b.v) / 2 - ny * ra * 1.4, a.u - nx * ra, a.v - ny * ra);
  p.close();
  return p.build();
}
/**
 * A woodwind's KEYWORK along its body from `a` (the top) to `b` (lab art fix
 * 2026-10-16: at 3× the oboes and clarinets were black bars): the silver
 * rings at the joints, a key cup or ring every few centimetres alternating a
 * little to each side, and the long rods between them. `r`: the body's half-width.
 */
function keywork(into: (to: SkPath, p: SkPath) => void, b: Batch, a: P2, e: P2, r: number, joints: readonly number[], keys: number) {
  const L = Math.hypot(e.u - a.u, e.v - a.v) || 1;
  const t = P((e.u - a.u) / L, (e.v - a.v) / L);
  const n = P(-t.v, t.u);
  const at = (f: number, side = 0) => P(a.u + t.u * L * f + n.u * side, a.v + t.v * L * f + n.v * side);
  for (const f of joints) into(b.mat.silver, capsule(at(f, -r - 2), at(f, r + 2), 3.5));
  for (let i = 0; i < keys; i++) {
    const f = 0.16 + (0.7 * i) / Math.max(1, keys - 1);
    const side = (i % 2 ? 1 : -1) * r * 0.35;
    into(b.mat.silver, ellipse(at(f, side), r * 0.42, r * 0.42));
  }
  into(b.mat.silver, capsule(at(0.2, r * 0.75), at(0.82, r * 0.75), 2.2));
}
const bodyLen = (s: BowedSpec) => s.body.mm;
const neckLen = (s: BowedSpec) => s.overall.mm - s.body.mm;

/** Add a path (in a seat's local plan frame: x = the player's right, y =
 *  BACK; the player faces −y) to a batch path, placed at the seat. */
function placer(s: Seat) {
  const at = placeOf(s);
  return (into: SkPath, local: SkPath) => {
    into.addPath(at(local));
  };
}
/** A seat's local plan path, placed on the stage (a copy). */
function placeOf(s: Seat) {
  const F = (s.face * Math.PI) / 180;
  // A child is the adult figure at its scale (group 2; drawn from above only).
  const k = s.kind === 'child' ? VOX.child.scale : 1;
  const m = Skia.Matrix().translate(s.p.x, s.p.z).rotate(F).scale(k, k);
  return (local: SkPath) => {
    const q = local.copy();
    q.transform(m);
    return q;
  };
}
/** A local plan point (x right, y back) of a seat, in plan (u, v). */
function toPlan(s: Seat, x: number, y: number): P2 {
  const F = (s.face * Math.PI) / 180;
  return P(s.p.x + x * Math.cos(F) - y * Math.sin(F), s.p.z + x * Math.sin(F) + y * Math.cos(F));
}

/**
 * A CELLO or DOUBLE BASS from above, as it is held: upright, its axis leaning
 * back toward the player by `tilt` from vertical (art pass 2026-10-10 — the
 * old drawing was the body outline alone, squashed, and read as a blob).
 *
 * Real sizes (bowedSpec, frame B): cello body 755 × 439 mm, ribs 120, string
 * 690, bridge 90 high × 90 wide, endpin 300; double bass body 1162 × 700 mm,
 * ribs 220, string 1115, bridge 160 × 160, endpin 250. Tilt from vertical: a
 * seated cello about 25°, a standing bass about 20° (drawing default).
 *
 * The projection is the real one: a point at frame-B (x, y, z) lands at
 *   tail + dir·(x − tailX)·sin(tilt) + side·y − dir·z·cos(tilt)
 * (x along the axis climbs toward the player; z out of the top leans away),
 * so from above you see the top foreshortened, the RIBS of the upper bouts
 * as a band on the player's side (the back sits rib-depth behind the top),
 * and the fingerboard, the bridge and the strings standing off the top.
 * The highest string is on the player's right. Returns the key points the
 * arms reach for, in the seat's local frame (x right, y back).
 */
function uprightPlan(b: Batch, put: (into: SkPath, local: SkPath) => void, spec: BowedSpec, tail: P2, lean: P2, tiltDeg: number) {
  const st = stationsOf(spec);
  const L = Math.hypot(lean.u, lean.v) || 1;
  const dir = P(lean.u / L, lean.v / L);
  const side = P(dir.v, -dir.u); // +y (the highest string) → the player's right
  const sn = Math.sin(tiltDeg * DEG);
  const cs = Math.cos(tiltDeg * DEG);
  const at = (x: number, y: number, z = 0): P2 => {
    const a = (x - st.tailX) * sn - z * cs;
    return P(tail.u + dir.u * a + side.u * y, tail.v + dir.v * a + side.v * y);
  };
  const shape = (pts: readonly (readonly [number, number])[], z = 0, push = 0) =>
    poly(pts.map(([x, y]) => {
      const q = at(x, y, z);
      return P(q.u + dir.u * push, q.v + dir.v * push);
    }));
  const rim = outline(spec);
  const top = shape(rim);
  // The ribs: the body swept from the top back to the back plate (rib depth
  // toward the player, which is depth / sin(tilt) along frame-B x), minus the
  // top — only the shoulders' ribs show. The sweep's half-width is the running
  // maximum of the body's half-width over that shift (no stacked outlines).
  const D = (spec.rib.mm * cs) / Math.max(0.05, sn);
  const M = 240;
  const x0 = st.tailX;
  const x1 = st.neckX + D;
  const step = (x1 - x0) / M;
  const hw = Array.from({ length: M + 1 }, (_, j) => halfWidth(spec, x0 + j * step));
  const win = Math.ceil(D / step);
  const sw = hw.map((_, j) => {
    let m = 0;
    for (let k = Math.max(0, j - win); k <= j; k++) m = Math.max(m, hw[k]);
    return m;
  });
  const sweptPts: [number, number][] = [...sw.map((w, j) => [x0 + j * step, -w] as [number, number]), ...[...sw].reverse().map((w, j) => [x0 + (M - j) * step, w] as [number, number])];
  const ribs = asWinding(Skia.Path.MakeFromOp(shape(sweptPts), top, PathOp.Difference));
  put(b.mat.rib, ribs);
  put(b.mat.varnish, top);
  // The f-holes: a slit between two round eyes, each side of the bridge.
  const [f0, f1] = spec.fholeX;
  for (const sy of [-1, 1]) {
    const y = sy * spec.fholeY.mm;
    const slit = spec.lower.mm * 0.012;
    put(b.holes, poly([at(f0, y - slit), at(f1, y - slit * 0.6), at(f1, y + slit * 0.6), at(f0, y + slit)]));
    put(b.holes, ellipse(at(f0, y + sy * slit), slit * 1.6, slit * 1.6));
    put(b.holes, ellipse(at(f1, y - sy * slit), slit * 1.4, slit * 1.4));
  }
  // The tailpiece (ebony), narrow at the saddle, wide under the strings.
  const [t0, t1] = spec.tailpiece;
  const tz0 = stringZ(spec, t0) * 0.6;
  const tz1 = stringZ(spec, t1) - spec.bridgeH.mm * 0.08;
  const tw0 = spec.bridgeW.mm * 0.16;
  const tw1 = spec.bridgeW.mm * 0.34;
  put(b.mat.ebony, poly([at(t0, -tw0, tz0), at(t1, -tw1, tz1), at(t1 + 12, 0, tz1), at(t1, tw1, tz1), at(t0, tw0, tz0)]));
  // The bridge: its feet on the top, its crown under the strings (pale maple).
  const bw = spec.bridgeW.mm / 2;
  const bh = spec.bridgeH.mm;
  // Near-vertical, it is seen almost face-on from above: the feet, the waist,
  // the shoulders and the arched crown (a drawing of the usual outline).
  const bridge: [number, number][] = [
    [-0.92, 0], [-0.62, 0], [-0.5, 0.2], [-0.26, 0.24], [0, 0.26], [0.26, 0.24], [0.5, 0.2], [0.62, 0], [0.92, 0],
    [0.88, 0.12], [0.56, 0.42], [0.74, 0.7], [0.66, 0.86], [0.4, 0.96], [0, 1], [-0.4, 0.96], [-0.66, 0.86], [-0.74, 0.7], [-0.56, 0.42], [-0.88, 0.12],
  ];
  put(b.mat.hide, poly(bridge.map(([y, z]) => at(0, y * bw, z * bh))));
  put(b.holes, ellipse(at(0, 0, bh * 0.6), bw * 0.1, bh * 0.08 * cs));
  // The fingerboard (ebony), from its free end to the nut, under the strings.
  const fb: P2[] = [];
  const n = 10;
  for (let i = 0; i <= n; i++) {
    const x = st.fbEndX + ((st.nutX - st.fbEndX) * i) / n;
    fb.push(at(x, -fbHalf(spec, x), fingerboardZ(spec, x)));
  }
  for (let i = n; i >= 0; i--) {
    const x = st.fbEndX + ((st.nutX - st.fbEndX) * i) / n;
    fb.push(at(x, fbHalf(spec, x), fingerboardZ(spec, x)));
  }
  put(b.mat.ebony, poly(fb));
  // The pegbox and the scroll (varnish), past the nut; the pegs (cello:
  // ebony, two each side) or the bass's machine heads (a brass plate each
  // side, two keys each).
  const zn = fingerboardZ(spec, st.nutX);
  const scrollD = spec.upper.mm * 0.19;
  const pb0 = st.nutX + 10;
  const pb1 = st.scrollX - scrollD * 0.8;
  const pbw = spec.fbNut.mm * 0.62;
  put(b.mat.varnish, poly([at(pb0, -pbw, zn), at(pb1, -pbw * 0.9, zn), at(pb1, pbw * 0.9, zn), at(pb0, pbw, zn)]));
  put(b.holes, poly([at(pb0 + 20, -pbw * 0.45, zn), at(pb1 - 10, -pbw * 0.4, zn), at(pb1 - 10, pbw * 0.4, zn), at(pb0 + 20, pbw * 0.45, zn)]));
  put(b.mat.varnish, ellipse(at(st.scrollX - scrollD * 0.5, 0, zn), scrollD * 0.42, scrollD * 0.5));
  put(b.holes, ellipse(at(st.scrollX - scrollD * 0.5, 0, zn), scrollD * 0.12, scrollD * 0.14));
  const bass = spec.id === 'bass';
  for (const [i, sy] of [[0, -1], [1, 1], [2, -1], [3, 1]] as const) {
    const x = pb0 + (pb1 - pb0) * (bass ? [0.3, 0.3, 0.72, 0.72][i] : [0.22, 0.42, 0.62, 0.82][i]);
    const out = bass ? spec.fbNut.mm * 1.7 : spec.fbNut.mm * 1.9;
    if (bass) put(b.mat.brass, poly([at(pb0 + (pb1 - pb0) * 0.12, sy * pbw, zn), at(pb0 + (pb1 - pb0) * 0.9, sy * pbw, zn), at(pb0 + (pb1 - pb0) * 0.9, sy * (pbw + 10), zn), at(pb0 + (pb1 - pb0) * 0.12, sy * (pbw + 10), zn)]));
    put(bass ? b.mat.silver : b.mat.ebony, capsule(at(x, sy * pbw, zn), at(x, sy * (pbw + out), zn), bass ? 7 : 9));
    put(bass ? b.mat.silver : b.mat.ebony, ellipse(at(x, sy * (pbw + out), zn), bass ? 16 : 14, bass ? 22 : 18));
  }
  // The four strings: the tailpiece, over the bridge, to the nut.
  for (let i = 0; i < 4; i++) {
    const yt = stringYs(spec, t1)[i];
    const yb = stringYs(spec, 0)[i];
    const yn = stringYs(spec, st.nutX)[i];
    const s0 = at(t1, yt * 0.9, tz1);
    const s1 = at(0, yb, bh);
    const s2 = at(st.nutX, yn, stringZ(spec, st.nutX));
    const p = Skia.PathBuilder.Make();
    p.moveTo(s0.u, s0.v);
    p.lineTo(s1.u, s1.v);
    p.lineTo(s2.u, s2.v);
    put(b.hair, p.build());
  }
  // The endpin: the axis continued below the tail block to the floor.
  const pin = spec.endpin?.mm ?? 0;
  const e0 = at(st.tailX, 0, -spec.rib.mm / 2);
  const e1 = P(e0.u - dir.u * pin * sn, e0.v - dir.v * pin * sn);
  put(b.mat.ebony, ellipse(e0, 20, 20));
  put(b.mat.steel, capsule(e0, e1, bass ? 8 : 6));
  return {
    /** The left hand on the fingerboard (about 260 mm below the nut). */
    lh: at(st.nutX - 260, -fbHalf(spec, st.nutX - 260) * 0.4, fingerboardZ(spec, st.nutX - 260)),
    /** The bow's contact point (between the bridge and the fingerboard's end). */
    contact: at(st.contactX, 0, stringZ(spec, st.contactX)),
    /** The plucking point (over the fingerboard's free end). */
    pluck: at(st.fbEndX + 40, 0, stringZ(spec, st.fbEndX + 40)),
  };
}

/**
 * A BOWED INSTRUMENT AS THE SOLID IT IS, in any view (lab art fix 2026-10-16:
 * in elevation the cello and the bass were their front outline squeezed
 * across — a scaled violin cut-out with no sides, no back and no scroll — and
 * the violins a flat leaf under the chin). Built in the hold's own frame
 * (ensembleHands.bowedFrameOf: the hands sit on this board) and projected by
 * `view` (a player-frame point → the picture; `toViewer` the direction to the
 * eye in the player's frame):
 *   • the BODY: the top's outline, the back's outline a rib-depth behind it
 *     and the ribs swept between (the double bass's FLAT BACK with its break:
 *     full depth to the upper corners, then the back angles in toward the
 *     neck, 62% of the depth at the neck block); the plate that faces the
 *     viewer drawn over the ribs;
 *   • on the top (when it shows): the f-holes, the bridge (standing off the
 *     top — a sliver from the side), the tailpiece, the strings;
 *   • the NECK (maple) under the FINGERBOARD (ebony), raised off the top to
 *     the nut; the PEGBOX and the SCROLL (a disc in the neck's plane, its eye
 *     on the near side); the cello's pegs, the bass's brass machine plates
 *     and keys;
 *   • the cello's and the bass's ENDPIN from the tail block to the floor.
 * Every size from the spec (bowedSpec); `into(path, local)` adds a part.
 */
function bowedSolid(b: Batch, into: (to: SkPath, p: SkPath) => void, k: 'violin' | 'viola' | 'cello' | 'bass', view: (q: V3) => P2, toViewer: V3, floorY: number | null) {
  const { spec, st, n, s, B, d } = bowedFrameOf(k);
  const at = (x: number, y = 0, z = 0) => view(B(x, y, z));
  const upright = k === 'cello' || k === 'bass';
  const bass = k === 'bass';
  const L = spec.body.mm;
  // The back's distance behind the top (the rib height; the bass's break).
  const depth = (x: number) => {
    const u = (x - st.tailX) / L;
    if (!bass || u < 0.74) return spec.rib.mm;
    return spec.rib.mm * (1 - 0.38 * Math.min(1, (u - 0.74) / 0.26));
  };
  const facing = h3.dot(n, toViewer);
  const rim = outline(spec);
  const ring = (t: number) => poly(rim.map(([x, y]) => at(x, y, -t * depth(x))));
  // The body's solid: the top's outline swept back to the back's (each point
  // by its own rib depth) — the Minkowski boundary walked edge by edge: an
  // edge whose outward side faces the sweep is the BACK's edge, the others the
  // top's, joined by the rib's line where they change; one path op resolves it.
  const T = rim.map(([x, y]) => at(x, y, 0));
  const Bk = rim.map(([x, y]) => at(x, y, -depth(x)));
  const N = T.length;
  let area = 0;
  for (let i = 0; i < N; i++) {
    const a = T[i];
    const c = T[(i + 1) % N];
    area += a.u * c.v - c.u * a.v;
  }
  const sgn = area >= 0 ? 1 : -1;
  const back = T.map((a, i) => {
    const c = T[(i + 1) % N];
    const nx = sgn * (c.v - a.v);
    const ny = -sgn * (c.u - a.u);
    return nx * (Bk[i].u - a.u) + ny * (Bk[i].v - a.v) > 0;
  });
  const sweep: P2[] = [];
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    sweep.push(back[i] ? Bk[i] : T[i], back[i] ? Bk[j] : T[j]);
    if (back[i] !== back[j]) sweep.push(back[j] ? Bk[j] : T[j]);
  }
  const solid = resolved(poly(sweep));
  into(b.mat.ribLit, solid);
  const showTop = facing > 0.12;
  const showBack = facing < -0.12;
  if (showTop) into(b.mat.varnish, ring(0));
  if (showBack) into(b.mat.varnish, ring(1));
  /** A convex part: the hull of its corners, projected. */
  const prism = (pts: V3[]) => poly(hull(pts.map(view)));
  const zn = fingerboardZ(spec, st.nutX);
  // The neck (maple) from the body's neck edge to the nut, under the board.
  const thick = bass ? 14 : k === 'cello' ? 11 : 6;
  const heelW = bass ? 58 : k === 'cello' ? 42 : 18;
  const neckD = (x: number) => (bass ? 70 : k === 'cello' ? 52 : 20) + ((bass ? 60 : k === 'cello' ? 40 : 10) * (st.nutX - x)) / Math.max(1, st.nutX - st.neckX);
  const neckPts: V3[] = [];
  for (const x of [st.neckX - 10, st.nutX]) {
    const w = x < st.nutX - 1 ? heelW : spec.fbNut.mm / 2;
    const zt = fingerboardZ(spec, x) - thick;
    for (const y of [-w, w]) neckPts.push(B(x, y, zt), B(x, y, Math.min(-6, zt - neckD(x))));
  }
  into(b.mat.maple, prism(neckPts));
  // The pegbox past the nut and the scroll (maple), the pegs or machines.
  const scrollR = bass ? 56 : k === 'cello' ? 40 : 17;
  const pbw = spec.fbNut.mm * (bass ? 0.7 : 0.62);
  const pb0 = st.nutX + 8;
  const pb1 = st.scrollX - scrollR * 1.6;
  const pbD = bass ? 78 : k === 'cello' ? 54 : 24;
  const pbPts: V3[] = [];
  for (const x of [pb0, pb1]) for (const y of [-pbw, pbw]) pbPts.push(B(x, y, zn), B(x, y, zn - pbD));
  into(b.mat.maple, prism(pbPts));
  const sc = { x: st.scrollX - scrollR, z: zn - pbD * 0.45 };
  const scPts: V3[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    for (const y of [-pbw * 0.85, pbw * 0.85]) scPts.push(B(sc.x + Math.cos(a) * scrollR, y, sc.z + Math.sin(a) * scrollR));
  }
  into(b.mat.maple, prism(scPts));
  // The scroll's eye on the side toward the viewer (a dark turn).
  const near = h3.dot(s, toViewer) >= 0 ? 1 : -1;
  if (Math.abs(h3.dot(s, toViewer)) > 0.3) {
    const eye = at(sc.x, near * pbw * 0.9, sc.z);
    const r = scrollR * 0.32 * Math.abs(h3.dot(s, toViewer));
    into(b.holes, ellipse(eye, Math.max(4, r), Math.max(4, r)));
  }
  // Pegs (ebony) or, the bass, a brass machine plate each side with two keys.
  for (const [i, sy] of [[0, -1], [1, 1], [2, -1], [3, 1]] as const) {
    const x = pb0 + (pb1 - pb0) * (bass ? [0.3, 0.3, 0.72, 0.72][i] : [0.22, 0.42, 0.62, 0.82][i]);
    const out = bass ? 62 : k === 'cello' ? 64 : 28;
    into(bass ? b.mat.silver : b.mat.ebony, capsule(at(x, sy * pbw, zn - pbD * 0.5), at(x, sy * (pbw + out), zn - pbD * 0.5), bass ? 7 : k === 'cello' ? 8 : 4));
    into(bass ? b.mat.silver : b.mat.ebony, prism([B(x - 14, sy * (pbw + out), zn - pbD * 0.5 - 18), B(x + 14, sy * (pbw + out), zn - pbD * 0.5 - 18), B(x - 14, sy * (pbw + out + 8), zn - pbD * 0.5 + 18), B(x + 14, sy * (pbw + out + 8), zn - pbD * 0.5 + 18)]));
  }
  if (bass) for (const sy of [-1, 1]) into(b.mat.brass, prism([B(pb0 + 20, sy * pbw, zn - 8), B(pb1 - 10, sy * pbw, zn - 8), B(pb0 + 20, sy * (pbw + 4), zn - pbD + 8), B(pb1 - 10, sy * (pbw + 4), zn - pbD + 8)]));
  // The fingerboard (ebony), its free end over the top, raised to the nut.
  const fbPts: V3[] = [];
  for (const x of [st.fbEndX, st.nutX]) {
    const w = fbHalf(spec, x);
    const z = fingerboardZ(spec, x);
    for (const y of [-w, w]) fbPts.push(B(x, y, z), B(x, y, z - thick));
  }
  let fb = prism(fbPts);
  // From behind, the body hides the board over it.
  if (showBack) fb = cut(fb, solid, PathOp.Difference);
  into(b.mat.ebony, fb);
  if (!showBack) {
    // The bridge (pale maple) standing on the top: its outline in the plane
    // across the strings, a little thickness so it shows edge-on as a sliver.
    const bw = spec.bridgeW.mm / 2;
    const bh = spec.bridgeH.mm;
    const BR: [number, number][] = [
      [-0.92, 0], [-0.62, 0], [-0.5, 0.2], [0, 0.26], [0.5, 0.2], [0.62, 0], [0.92, 0],
      [0.88, 0.12], [0.56, 0.42], [0.74, 0.7], [0.66, 0.86], [0, 1], [-0.66, 0.86], [-0.74, 0.7], [-0.56, 0.42], [-0.88, 0.12],
    ];
    const tb = bass ? 12 : k === 'cello' ? 9 : 4;
    into(b.mat.hide, unite(poly(BR.map(([y, z]) => at(-tb, y * bw, z * bh))), poly(BR.map(([y, z]) => at(tb, y * bw, z * bh))), prism([B(-tb, -bw * 0.9, 0), B(tb, -bw * 0.9, 0), B(-tb, bw * 0.9, 0), B(tb, bw * 0.9, 0), B(-tb, 0, bh), B(tb, 0, bh)])));
    // The tailpiece (ebony), narrow at the saddle, wide under the strings.
    const [t0, t1] = spec.tailpiece;
    const tz0 = stringZ(spec, t0) * 0.6;
    const tz1 = stringZ(spec, t1) - spec.bridgeH.mm * 0.08;
    into(b.mat.ebony, prism([B(t0, -spec.bridgeW.mm * 0.16, tz0), B(t1, -spec.bridgeW.mm * 0.34, tz1), B(t1 + 12, 0, tz1), B(t1, spec.bridgeW.mm * 0.34, tz1), B(t0, spec.bridgeW.mm * 0.16, tz0), B(t0, 0, tz0 - 12), B(t1, 0, tz1 - 14)]));
    if (showTop) {
      // The f-holes: a slit between two round eyes, each side of the bridge.
      const [f0, f1] = spec.fholeX;
      const slit = spec.lower.mm * 0.012;
      for (const sy of [-1, 1]) {
        const y = sy * spec.fholeY.mm;
        into(b.holes, poly([at(f0, y - slit), at(f1, y - slit * 0.6), at(f1, y + slit * 0.6), at(f0, y + slit)]));
        into(b.holes, ellipse(at(f0, y + sy * slit), slit * 1.6 * Math.max(0.4, facing), slit * 1.6));
        into(b.holes, ellipse(at(f1, y - sy * slit), slit * 1.4 * Math.max(0.4, facing), slit * 1.4));
      }
    }
    // The four strings: the tailpiece, over the bridge, to the nut.
    for (let i = 0; i < 4; i++) {
      const s0 = at(t1, stringYs(spec, t1)[i] * 0.9, tz1);
      const s1 = at(0, stringYs(spec, 0)[i], bh);
      const s2 = at(st.nutX, stringYs(spec, st.nutX)[i], stringZ(spec, st.nutX));
      const p = Skia.PathBuilder.Make();
      p.moveTo(s0.u, s0.v);
      p.lineTo(s1.u, s1.v);
      p.lineTo(s2.u, s2.v);
      into(b.hair, p.build());
    }
  }
  // The endpin: from the tail block's middle along the axis to the floor.
  if (upright && floorY != null) {
    const e0 = B(st.tailX, 0, -depth(st.tailX) / 2);
    const t = (e0.y - floorY) / Math.max(0.2, d.y);
    const e1 = h3.sub(e0, h3.mul(d, t));
    const c1 = h3.sub(e0, h3.mul(d, spec.collar?.mm ?? 25));
    into(b.mat.ebony, prism([h3.add(e0, h3.mul(s, 22)), h3.sub(e0, h3.mul(s, 22)), h3.add(c1, h3.mul(s, 16)), h3.sub(c1, h3.mul(s, 16)), h3.add(e0, h3.mul(n, 22)), h3.sub(e0, h3.mul(n, 22))]));
    into(b.mat.steel, capsule(view(c1), view(e1), bass ? 8 : 6));
  }
}

/** The grand's case outline from above as points (x across, + = treble;
 *  a = ahead of the keyboard's front edge), mm: the front, the treble side's
 *  straight run, the knee, the long concave bentside, the convex tail round
 *  to the straight spine. One outline for the plan and the elevations. */
export const GRAND_OUTLINE: readonly (readonly [number, number])[] = (() => {
  const W = GRAND.W;
  const L = GRAND.L;
  const pts: [number, number][] = [[-W / 2, 0], [W / 2, 0], [W / 2, L * 0.25]];
  const quad = (p0: readonly number[], c: readonly number[], p1: readonly number[]) => {
    for (let i = 1; i <= 8; i++) {
      const t = i / 8;
      const m = 1 - t;
      pts.push([m * m * p0[0] + 2 * m * t * c[0] + t * t * p1[0], m * m * p0[1] + 2 * m * t * c[1] + t * t * p1[1]]);
    }
  };
  const cubic = (p0: readonly number[], c1: readonly number[], c2: readonly number[], p1: readonly number[]) => {
    for (let i = 1; i <= 20; i++) {
      const t = i / 20;
      const m = 1 - t;
      const w = [m * m * m, 3 * m * m * t, 3 * m * t * t, t * t * t];
      pts.push([w[0] * p0[0] + w[1] * c1[0] + w[2] * c2[0] + w[3] * p1[0], w[0] * p0[1] + w[1] * c1[1] + w[2] * c2[1] + w[3] * p1[1]]);
    }
  };
  quad([W / 2, L * 0.25], [W / 2, L * 0.305], [W * 0.44, L * 0.362]);
  cubic([W * 0.44, L * 0.362], [W * 0.28, L * 0.515], [-W * 0.06, L * 0.72], [-W * 0.12, L * 0.88]);
  cubic([-W * 0.12, L * 0.88], [-W * 0.163, L * 1.0], [-W * 0.5, L * 1.0], [-W / 2, L * 0.9]);
  return pts;
})();
/** The grand's lid on full stick: opened 45° about the spine (drawing default). */
export const GRAND_LID_DEG = 45;

/**
 * A 2.1 m GRAND PIANO from above, in a seat's local frame (x = the player's
 * right, y back; the keyboard's front edge at y = −330, the case ahead of it).
 * Art pass 2026-10-10 — real sizes of the class: case 2110 × 1480 mm; 88 keys
 * over 1225 mm (52 naturals at 23.5 mm), naturals visible 150 mm, sharps 95 mm
 * at the back; cheeks 128 mm each side; rim 60 mm; the music desk 900 mm wide.
 * The outline: the straight spine (bass), a short straight treble side, the
 * long CONCAVE bentside, the convex tail. The lid is hinged on the spine and
 * open on full stick (45°), so from above it covers the bass side
 * (its width × cos 45°) and the plate, the strings and the soundboard show
 * on the treble side (the music desk taken off, as on a concert stage).
 * Built once.
 */
let GRAND_PLAN: { body: SkPath; board: SkPath; plate: SkPath; cutouts: SkPath; strings: SkPath; whites: SkPath; blacks: SkPath } | null = null;

/**
 * The ensemble players' ARMS and HANDS (owner 2026-10-10): the shared
 * anatomical arm (one outline: the elbow's point and crook, the forearm's
 * swell, the cuff) from shoulder to elbow to the hand, and the shared hand —
 * a loose fist round what it holds, its wrist leaving the cuff — in place of
 * the tube arms and the oval mitten hands. `arm` records where each arm ends
 * so `hand` turns the hand along that forearm.
 */
function figureArms(addShirt: (p: SkPath) => void, addSkin: (p: SkPath) => void, body: FigureBody | null = null, soft: ((zone: SkPath) => void) | null = null, fold: ((p: SkPath) => void) | null = null) {
  const ends: { end: P2; dir: number }[] = [];
  const PALM = 50; // the fist's grip point from the wrist (mm)
  /** One sleeve: the arm's outline from the shoulder joint, its top joined to
   *  the body's own shoulder (body.cap) so the sleeve flows out of the shirt —
   *  one garment outline, an armhole seam at most (owner 2026-10-15). */
  const sleeve = (a: P2, e: P2, wrist: { u: number; v: number }) => {
    // (figure V2, wave 6: the plan in the approved look records each arm the seat poses)
    if (ARM_REC) ARM_REC.push({ a, e, w: P(wrist.u, wrist.v) });
    const root = pt(a.u, a.v + (body?.drop ?? 0));
    const d1 = Math.atan2(e.v - root.v, e.u - root.u);
    const d2 = Math.atan2(wrist.v - e.v, wrist.u - e.u);
    // An arm folded back over itself in this view (a horn player's elbow at
    // the side, the forearm coming toward the viewer and up to the lips):
    // armPath's crook folds into spikes there — the upper arm down the side
    // and the forearm over it, the elbow a rounded end below.
    let p = Math.cos(d2 - d1) < -0.6 ? unite(limb([root, pt(e.u, e.v)], [ARM.root, ARM.elbow]), limb([pt(e.u, e.v), pt(wrist.u, wrist.v)], [ARM.belly, ARM.cuff])) : armPath(root, pt(e.u, e.v), pt(wrist.u, wrist.v));
    const cap = body?.cap(a, e) ?? null;
    // Where the sleeve leaves the shirt (its shoulder cap), its edge is only a soft fold.
    if (cap && soft) soft(cap);
    if (cap) {
      // Round the joint nothing of the sleeve rises over the shirt's own
      // shoulder line (the arm's round root end read as an epaulette); the
      // shoulder itself is the shirt's (cap).
      const zone = cut(ellipse(P(a.u, a.v), 58, 58), body!.torso, PathOp.Difference);
      p = cut(p, zone, PathOp.Difference);
      p = Skia.Path.MakeFromOp(p, cap, PathOp.Union) ?? p;
    }
    addShirt(p);
    // Cloth gathers in the crook of a bent elbow (figure pass 3, owner
    // 2026-10-15: "fabric folds at the shoulder and the elbow"): two soft
    // creases across the inside of the bend, the longer at the joint.
    if (fold) {
      const L1 = Math.hypot(e.u - root.u, e.v - root.v) || 1;
      const L2 = Math.hypot(wrist.u - e.u, wrist.v - e.v) || 1;
      const u1 = P((e.u - root.u) / L1, (e.v - root.v) / L1);
      const u2 = P((wrist.u - e.u) / L2, (wrist.v - e.v) / L2);
      const cb = u1.u * u2.u + u1.v * u2.v;
      if (cb < 0.9 && cb > -0.6 && L2 > 90) {
        const nl = Math.hypot(u2.u - u1.u, u2.v - u1.v) || 1;
        const n = P((u2.u - u1.u) / nl, (u2.v - u1.v) / nl);
        const t = P(-n.v, n.u);
        const crease = (c: P2, half: number) => {
          const q = Skia.PathBuilder.Make();
          q.moveTo(c.u - t.u * half, c.v - t.v * half);
          q.quadTo(c.u - n.u * 7, c.v - n.v * 7, c.u + t.u * half, c.v + t.v * half);
          return q.build();
        };
        const c1 = P(e.u + n.u * ARM.elbow * 0.42, e.v + n.v * ARM.elbow * 0.42);
        const f = crease(c1, 20);
        f.addPath(crease(P(c1.u + u2.u * 26 - n.u * 3, c1.v + u2.v * 26 - n.v * 3), 13));
        fold(f);
      }
    }
  };
  const arm = (pts: P2[]) => {
    const [a, e, w] = pts;
    const dir = Math.atan2(w.v - e.v, w.u - e.u);
    ends.push({ end: w, dir });
    sleeve(a, e, pt(w.u - Math.cos(dir) * PALM, w.v - Math.sin(dir) * PALM));
  };
  /** An arm to a bare wrist (the caller draws the hand). */
  const armTo = (a: P2, e: P2, wrist: P2) => sleeve(a, e, wrist);
  const hand = (c: P2, ellipseOf: (c: P2) => SkPath) => {
    let best: { end: P2; dir: number } | null = null;
    let bd = 120;
    for (const q of ends) {
      const dd = Math.hypot(q.end.u - c.u, q.end.v - c.v);
      if (dd < bd) {
        bd = dd;
        best = q;
      }
    }
    if (!best) return addSkin(ellipseOf(c));
    const wrist = pt(c.u - Math.cos(best.dir) * PALM, c.v - Math.sin(best.dir) * PALM);
    addSkin(handShape({ wrist, dir: best.dir, kind: 'grip' }, best.dir).path);
  };
  return { arm, armTo, hand };
}

/** A smooth closed outline through points (Catmull-Rom as cubics, as
 *  PlayerFigure shapes its bodies). */
function smoothPoly(points: readonly P2[], tension = 0.5): SkPath {
  const p = Skia.PathBuilder.Make();
  const n = points.length;
  const at = (i: number) => points[(i + n) % n];
  p.moveTo(points[0].u, points[0].v);
  for (let i = 0; i < n; i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const k = tension / 3;
    p.cubicTo(p1.u + (p2.u - p0.u) * k, p1.v + (p2.v - p0.v) * k, p2.u - (p3.u - p1.u) * k, p2.v - (p3.v - p1.v) * k, p2.u, p2.v);
  }
  p.close();
  return p.build();
}
/** A path's overlapping outlines resolved into their union (one path op;
 *  `simplify` is missing on the web build). */
const resolved = (p: SkPath): SkPath => asWinding(Skia.Path.MakeFromOp(p, make(), PathOp.Union) ?? p);
const unite = (...ps: SkPath[]): SkPath => ps.reduce((acc, q) => Skia.Path.MakeFromOp(acc, q, PathOp.Union) ?? acc);
const cut = (a: SkPath, b: SkPath, op: PathOp): SkPath => Skia.Path.MakeFromOp(a, b, op) ?? a;

/* ── figure pass 3: the posed hands (ensembleHands.ts) drawn into a batch ── */

/** A big seating (an orchestra, a big band) draws each posed hand as its
 *  silhouette — the same skeleton, five digits, the thumb on its side — with
 *  no inner lines: at its size on a phone a hand there is a few pixels, and
 *  sixty players' full hands would cost the build a second. */
export const LIGHT_HANDS_ABOVE = 12;

/** The convex hull of picture points (the palm's two faces). */
function hull(points: P2[]): P2[] {
  const p = [...points].sort((a, b) => a.u - b.u || a.v - b.v);
  if (p.length < 3) return p;
  const cr = (o: P2, a: P2, b: P2) => (a.u - o.u) * (b.v - o.v) - (a.v - o.v) * (b.u - o.u);
  const lo: P2[] = [];
  for (const q of p) {
    while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  const up: P2[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
    up.push(q);
  }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
}

/** The FULL posed hand (drawHand3: the digits' edges and the nails too) for a
 *  big seating, cached like the silhouettes (lab art fix 2026-10-16: at 3× the
 *  orchestra's silhouette hands read as mittens) — players of a kind facing
 *  the same way hold the same hand, only moved, so sixty players cost a few
 *  hands' work. */
const hand3Cache = new WeakMap<HandSkeleton, Map<string, { path: SkPath; behind: SkPath | null; lines: SkPath; nails: SkPath; at: P2 }>>();
function hand3Of(sk: HandSkeleton, view: HandView, opts: { fore: number; foreshortened: boolean; cut: { p: V3; n: V3 } }): { path: SkPath; behind: SkPath | null; lines: SkPath; nails: SkPath } {
  const o = view({ x: 0, y: 0, z: 0 });
  const ax = (q: V3) => {
    const r = view(q);
    return `${(r.u - o.u).toFixed(4)},${(r.v - o.v).toFixed(4)},${(r.d - o.d).toFixed(4)}`;
  };
  const key = `${ax({ x: 1, y: 0, z: 0 })}|${ax({ x: 0, y: 1, z: 0 })}|${ax({ x: 0, y: 0, z: 1 })}|${opts.fore.toFixed(3)}|${opts.foreshortened ? 1 : 0}|${opts.cut.n.x.toFixed(4)},${opts.cut.n.y.toFixed(4)},${opts.cut.n.z.toFixed(4)}`;
  let m = hand3Cache.get(sk);
  if (!m) {
    m = new Map();
    hand3Cache.set(sk, m);
  }
  const w = view(sk.frame.o);
  const hit = m.get(key);
  if (hit) {
    const mv = Skia.Matrix().translate(w.u - hit.at.u, w.v - hit.at.v);
    const move = (q: SkPath) => {
      const c = q.copy();
      c.transform(mv);
      return c;
    };
    return { path: move(hit.path), behind: hit.behind ? move(hit.behind) : null, lines: move(hit.lines), nails: move(hit.nails) };
  }
  const made = drawHand3(sk, view, opts);
  m.set(key, { ...made, at: P(w.u, w.v) });
  return made;
}

/**
 * ONE POSED ARM AND HAND into a batch (figure pass 3): the sleeve from the
 * drawn shoulder to the elbow and the wrist the hold solved (projected into
 * this view), then the hand — PlayerFigure.drawHand3 (a small group), or its
 * silhouette (a big seating) — what lies beyond the instrument's plane
 * painted behind it, the rest over it. `place`: a plan seat's transform (the
 * local plan frame to the stage); the elevations draw in place.
 */
function heldArm(b: Batch, a: Arm3, root: P2, view: HandView, toViewer: V3, armTo: (a: P2, e: P2, w: P2) => void, light: boolean, place: ((p: SkPath) => SkPath) | null): Held | null {
  const e = view(a.elbow);
  const w = view(a.wrist);
  armTo(root, P(e.u, e.v), P(w.u, w.v));
  const fore = Math.atan2(w.v - e.v, w.u - e.u);
  const foreshortened = Math.hypot(w.u - e.u, w.v - e.v) < 0.85 * 255;
  const cutAt = { p: a.at, n: toViewer };
  // (A big seating's hands from the cache: the same full hand, five digits
  // with their edges and nails — never the bare silhouette, a mitten at 3×.)
  const out = light ? hand3Of(a.sk, view, { fore, foreshortened, cut: cutAt }) : drawHand3(a.sk, view, { fore, foreshortened, cut: cutAt });
  const at = (p: SkPath) => (place ? place(p) : p);
  // (From above the plan's single layer holds every player: each hand is
  // added as its own closed outline, as the plan adds its heads — a union
  // into the whole stage's skin per hand cost an orchestra a second.)
  const back = (p: SkPath) => {
    if (place) b.skinBack.addPath(at(p));
    else b.skinBack = Skia.Path.MakeFromOp(b.skinBack, at(p), PathOp.Union) ?? b.skinBack;
  };
  if (out.behind) back(out.behind);
  // A hand inside the instrument (the horn's bell) is behind it from every side.
  if (a.hidden) {
    back(out.path);
    return null;
  }
  const front = at(out.path);
  if (place) putSkin(b, front);
  else addFig(b, 'skin', front);
  return { path: front, lines: out.lines ? at(out.lines) : null, nails: out.nails ? at(out.nails) : null };
}
/** A plan hand into the skin batch the way the plan adds its heads (its own outline). */
function putSkin(b: Batch, p: SkPath) {
  const into = b.fig.skin;
  into.addPath(p);
}
/** A drawn hand: its front mass, its inner lines and nails (added by the caller). */
type Held = { path: SkPath; lines: SkPath | null; nails: SkPath | null };
/** Both arms of a hold. */
function heldArms(b: Batch, h: Hold, roots: { L: P2; R: P2 }, view: HandView, toViewer: V3, armTo: (a: P2, e: P2, w: P2) => void, light: boolean, place: ((p: SkPath) => SkPath) | null = null): Held[] {
  const out: Held[] = [];
  for (const a of [h.L, h.R]) {
    if (!a) continue;
    const p = heldArm(b, a, a.side === 'L' ? roots.L : roots.R, view, toViewer, armTo, light, place);
    if (p) out.push(p);
  }
  return out;
}
/** The hold a seat's player uses (a band's double bass is plucked; an orchestra's bowed). */
function holdFor(s: Seat, lift: number, bowedBass: boolean): Hold | null {
  if (s.kind === 'bass') return holdOf(bowedBass ? 'bass' : 'bassPizz');
  return holdOf(s.kind, lift);
}
/** (figure V2) the hold the new drawing uses: Lab 5's, or (Ensembles2) a keys or percussion seat's — never the
 *  old drawings' (they keep holdFor). */
function holdV2For(s: Seat, lift: number, bowedBass: boolean): Hold | null {
  // (Ensembles3) a cellist bows near the frog: the bow hand inside his own space, never over his neighbour's
  // instrument (the chairs ≈ 0.9 m apart); the contact point on the strings is unchanged
  if (s.kind === 'cello') {
    const h = holdFor(s, lift, bowedBass);
    return h ? bowNearFrog(h, CELLO_FROG_TO_CONTACT) : null;
  }
  return holdFor(s, lift, bowedBass) ?? hold2Of(s.kind, /\.2$/.test(s.id));
}
/** (Ensembles3) the cello's bow in the new pictures: the contact point this far along the bow from the frog. */
export const CELLO_FROG_TO_CONTACT = 170;
/** (Ensembles3) set while a v2 picture is built: planSeat and elevSeat then draw what the new figure holds (the
 *  cello's bow slid toward its frog) and, from the side or the front, the tuba as the new figure plays it. */
let V2_BUILD = false;
function asV2<T>(f: () => T): T {
  const was = V2_BUILD;
  V2_BUILD = true;
  try {
    return f();
  } finally {
    V2_BUILD = was;
  }
}
/** The hold the drawing of a seat's instrument follows (the old pictures keep holdFor). */
const holdDraw = (s: Seat, lift: number, bowedBass: boolean): Hold | null => (V2_BUILD && s.kind === 'cello' ? holdV2For(s, lift, bowedBass) : holdFor(s, lift, bowedBass));
/** (Ensembles3) the parts of a v2 elevation's instrument BEHIND its player (a tuba's bell beside and behind the
 *  head): elevSeat puts them here while a v2 elevation is built; painted before the person. */
let BEHIND: Batch | null = null;
/** (Ensembles2) the old sticks, mallet and beater heads of a keys or percussion seat out of its batch: the new
 *  figure's hands hold their own. */
function clearSticks(b: Batch, k: string) {
  if (!(KIND2 as readonly string[]).includes(k)) return;
  b.stick = make();
  if (k === 'timpani' || k === 'percussion') b.mat.hide = make();
  if (k === 'marimba' || k === 'vibraphone') b.holes = make();
}

/** How each view is built (build passes it down). */
type SeatOpts = { light: boolean; bowedBass: boolean; classical?: boolean };

/**
 * ONE ENSEMBLE FIGURE'S BODY in elevation (figure pass 2, owner 2026-10-15:
 * "the boxy ensemble torsos"), shaped as PlayerFigure shapes its bodies, at the
 * house adult sizes (playerPose BODY):
 *   • FRONT: the trapezius sloping from the side of the neck to the point of
 *     the shoulder, the deltoid rounding over the joint (≈ 488 mm across), the
 *     chest under the arms (half 176–192), the waist narrower (half 150), the
 *     shirt tucked in at a belt; the trouser pelvis over the hips (half 176),
 *     the legs as thigh → knee → calf → ankle, real shoes;
 *   • PROFILE: the chest forward, the belly, a healthy straight back with the
 *     shoulder blade's shallow curve and the lumbar hollow, the shirt tucked at
 *     the belt; the trouser pelvis (a flat front, the seat behind) into the near
 *     thigh; a seated figure's thigh forward on the chair, the shin down, the
 *     foot flat;
 *   • a crew neckline: the neck goes INTO the collar (intoCollar).
 * `cap(root, elbow)`: the body's own shoulder over that joint, unioned into the
 * sleeve so the sleeve grows out of the shirt — the outer contour continuous
 * from the neck over the shoulder down the arm, only an armhole seam inside.
 * Values (mm above the floor `g`): `sh` the top of the shoulder line, the
 * shoulder joints 40 below it; `hipUp` the hip joints. Pure drawing: the joints
 * the arms and the instruments use are unchanged.
 */
type FigureBody = { torso: SkPath; shirt: SkPath; belt: SkPath; trousers: SkPath; shoes: SkPath; cap: (root: P2, elbow: P2) => SkPath | null; drop: number };
function elevBody(cu: number, g: number, fs: number, standing: boolean, prof: boolean, sh: number, hipUp: number): FigureBody {
  const s = sh;
  const belt = standing ? hipUp + 80 : DIMS.chairSeat + 140;
  const waist = belt + 92;
  if (!prof) {
    const U = (x: number, up: number) => P(cu + x, g - up);
    const half: [number, number][] = [
      [54, s + 24], // the side of the neck (the collar)
      [128, s + 6], // the trapezius
      [198, s - 8], // over the shoulder joint
      [244, s - 54], // the deltoid
      [238, s - 118],
      [194, s - 190], // the armpit: the side of the chest under the arm
      [180, s - 250],
      [164, waist + 50], // the lower ribs
      [150, waist], // the waist
      [160, belt],
      [164, belt - 30],
    ];
    const torso = smoothPoly([U(0, s + 2), U(30, s + 14), ...half.map(([x, up]) => U(x, up)), U(0, belt - 36), ...[...half].reverse().map(([x, up]) => U(-x, up)), U(-30, s + 14)], 0.5);
    const below = rr(cu - 600, g - belt - 14, cu + 600, g + 100, 0);
    const shirt = cut(torso, below, PathOp.Difference);
    const low = standing ? hipUp - 90 : DIMS.chairSeat + 10;
    const pelvis = smoothPoly([U(-160, belt + 18), U(160, belt + 18), U(172, belt - 50), U(176, hipUp - 10), U(150, low), U(0, low + 16), U(-150, low), U(-176, hipUp - 10), U(-172, belt - 50)], 0.5);
    const beltPath = cut(rr(cu - 300, g - belt - 16, cu + 300, g - belt + 16, 0), unite(torso, pelvis), PathOp.Intersect);
    const legs: SkPath[] = [];
    const shoes: SkPath[] = [];
    for (const sx of [-1, 1]) {
      const x = (v: number) => sx * v;
      if (standing) legs.push(limb([pt(cu + x(92), g - hipUp), pt(cu + x(100), g - 500), pt(cu + x(103), g - 360), pt(cu + x(105), g - 86)], [82, 57, 52, 36]));
      else legs.push(limb([pt(cu + x(104), g - hipUp), pt(cu + x(120), g - 506)], [84, 66]), limb([pt(cu + x(120), g - 506), pt(cu + x(122), g - 360), pt(cu + x(124), g - 86)], [57, 53, 36]));
      // The shoe from in front: the toe toward the viewer, the instep rising to the ankle.
      const f = cu + x(standing ? 108 : 124);
      shoes.push(smoothPoly([P(f - 52, g - 4), P(f - 46, g - 60), P(f, g - 80), P(f + 46, g - 60), P(f + 52 + sx * 6, g - 4)], 0.45));
    }
    const cap = (a: P2) => {
      const sx = Math.sign(a.u - cu);
      if (!sx) return null;
      // The deltoid region over the joint; its inner edge is the armhole seam.
      const R = (x: number, up: number) => P(a.u + sx * x, a.v - up);
      return cut(torso, smoothPoly([R(-18, 74), R(96, 74), R(96, -72), R(30, -84), R(-26, -42)], 0.5), PathOp.Intersect);
    };
    return { torso, shirt, belt: beltPath, trousers: unite(pelvis, ...legs), shoes: unite(...shoes), cap, drop: 12 };
  }
  // PROFILE (f: the way the figure faces on screen).
  const A = (fwd: number, up: number) => P(cu + fs * fwd, g - up);
  const torso = smoothPoly(
    [
      A(42, s - 2), // the front of the collar
      A(72, s - 62),
      A(112, s - 170), // the chest
      A(110, s - 272),
      A(98, waist), // the belly
      A(94, belt - 30),
      A(-106, belt - 30),
      A(-94, waist + 40), // the small of the back (a gentle lumbar hollow)
      A(-104, s - 180), // the shoulder blade
      A(-98, s - 70),
      A(-72, s - 8),
      A(-48, s + 22), // the nape
    ],
    0.5,
  );
  const below = rr(cu - 600, g - belt - 14, cu + 600, g + 100, 0);
  const shirt = cut(torso, below, PathOp.Difference);
  // The pelvis in the trousers: a flat front no further forward than the
  // thigh, the seat behind — one mass with the near leg.
  const pelvis = standing
    ? smoothPoly([A(92, belt + 18), A(86, belt - 50), A(84, hipUp - 30), A(60, hipUp - 110), A(-60, hipUp - 110), A(-104, hipUp - 30), A(-112, belt - 40), A(-108, belt + 18)], 0.5)
    : smoothPoly([A(94, belt + 18), A(90, belt - 60), A(80, hipUp + 40), A(40, DIMS.chairSeat + 4), A(-96, DIMS.chairSeat + 4), A(-118, hipUp + 10), A(-114, belt - 40), A(-108, belt + 18)], 0.5);
  const beltPath = cut(smoothPoly([A(100, belt + 16), A(-112, belt + 16), A(-112, belt - 16), A(100, belt - 16)], 0.2), unite(torso, pelvis), PathOp.Intersect);
  let leg: SkPath;
  let ball: P2;
  if (standing) {
    leg = limb([pt(cu, g - hipUp), pt(cu + fs * 10, g - 500), pt(cu - fs * 8, g - 360), pt(cu, g - 86)], [82, 58, 54, 37]);
    ball = A(40, 0);
  } else {
    leg = unite(limb([pt(cu, g - hipUp), pt(cu + fs * 420, g - 512)], [86, 62]), limb([pt(cu + fs * 420, g - 512), pt(cu + fs * 424, g - 350), pt(cu + fs * 440, g - 86)], [58, 54, 37]));
    ball = A(480, 0);
  }
  // The shoe in profile: the heel behind the ankle, the toe forward.
  const S = (fwd: number, up: number) => P(ball.u + fs * fwd, g - up);
  const shoe = smoothPoly([S(-96, 2), S(-100, 64), S(-44, 92), S(40, 62), S(140, 34), S(150, 4)], 0.45);
  const cap = (a: P2, e: P2) => {
    // The deltoid along the upper arm (PlayerFigure.buildSide's teardrop: no
    // wider than the sleeve, to ≈ 110 mm down), inside the shirt's outline.
    const ax = Math.atan2(e.v - a.v, e.u - a.u);
    const C = (al: number, ac: number) => P(a.u + Math.cos(ax) * al - Math.sin(ax) * ac, a.v + Math.sin(ax) * al + Math.cos(ax) * ac);
    return cut(torso, smoothPoly([C(-44, 0), C(-30, 40), C(10, 45), C(70, 44), C(112, 43), C(112, -43), C(70, -44), C(10, -45), C(-30, -40)], 0.5), PathOp.Intersect);
  };
  return { torso, shirt, belt: beltPath, trousers: unite(pelvis, leg), shoes: shoe, cap, drop: 0 };
}

/** The shoulders and back from above (after PlayerFigure.buildAbove, in a
 *  seat's local frame: x right, y back, the chest toward −y): ≈ 460 mm
 *  across the deltoids and ≈ 242 mm deep. `cy`: the collar's y. */
function aboveTorso(cy: number): SkPath {
  // (Lab art fix 2026-10-16, "boxy torsos": the deltoids round over the
  // joints, the chest flatter in front, the upper back a rounded curve to the
  // shoulder blades — no longer a rounded rectangle.)
  const half: [number, number][] = [
    [64, -116],
    [124, -104],
    [172, -86],
    [208, -62],
    [228, -24],
    [230, 12],
    [220, 46],
    [192, 76],
    [146, 100],
    [84, 116],
  ];
  const at = (x: number, fwd: number) => P(x, cy - fwd);
  return smoothPoly([at(0, -122), ...half.map(([x, f]) => at(-x, f)), at(0, 120), ...[...half].reverse().map(([x, f]) => at(x, f))], 0.5);
}
/** The shirt's creases from above at a torso's collar `cy` (on the shirt only): the shoulder blades and the spine's groove. */
function aboveCreases(cy: number): SkPath {
  const p = Skia.PathBuilder.Make();
  // The shoulder blades: a short soft arc each side.
  for (const sx of [-1, 1]) {
    p.moveTo(sx * 46, cy + 100);
    p.quadTo(sx * 70, cy + 84, sx * 104, cy + 90);
  }
  // The spine's groove.
  p.moveTo(0, cy + 78);
  p.lineTo(0, cy + 114);
  return p.build();
}

/**
 * HAIR (lab art fix 2026-10-16: "bald mannequins"): a cap of hair over each
 * head in the head's own authored frame (PlayerFigure's heads: r 104, the
 * skull ±81 wide, its top at −118) — from above the crown and the back with
 * the face's strip, ears and nose bare; from the front a hairline over the
 * forehead (the whole back of the head for a player turned away); in profile
 * over the crown and down the back to the nape, the ear and the face bare.
 */
function hairAbove(): SkPath {
  const k = 104 / 110;
  const H = (x: number, y: number) => P(x * k, y * k);
  return smoothPoly([H(0, -104), H(60, -90), H(82, -40), H(80, 10), H(70, 46), H(44, 64), H(0, 70), H(-44, 64), H(-70, 46), H(-80, 10), H(-82, -40), H(-60, -90)], 0.5);
}
function hairFront(c: P2, toward: boolean): SkPath {
  const k = 104 / 110;
  const H = (x: number, y: number) => P(c.u + x * k, c.v + y * k);
  if (!toward) return smoothPoly([H(-84, -10), H(-86, -56), H(-60, -106), H(0, -126), H(60, -106), H(86, -56), H(84, -10), H(78, 40), H(56, 74), H(0, 84), H(-56, 74), H(-78, 40)], 0.5);
  return smoothPoly([H(-84, -8), H(-87, -58), H(-60, -108), H(-20, -125), H(20, -125), H(60, -108), H(87, -58), H(84, -8), H(77, -16), H(70, -52), H(42, -76), H(0, -82), H(-42, -76), H(-70, -52), H(-77, -16)], 0.45);
}
function hairProfile(c: P2, facing: number): SkPath {
  const k = 104 / 110;
  const sx = facing >= 0 ? -1 : 1;
  const H = (x: number, y: number) => P(c.u + sx * x * k, c.v + y * k);
  return smoothPoly([H(-74, -74), H(-50, -108), H(-6, -126), H(44, -120), H(86, -90), H(108, -36), H(108, 18), H(94, 62), H(70, 86), H(56, 60), H(58, 8), H(52, -22), H(34, -30), H(12, -26), H(2, -6), H(-6, -40), H(-40, -64)], 0.45);
}

export function grandPlan() {
  if (GRAND_PLAN) return GRAND_PLAN;
  const W = GRAND.W;
  const L = GRAND.L;
  const y0 = -330;
  const f = (x: number, ahead: number) => P(x, y0 - ahead);
  const outlineAt = (k: number) => {
    // k: inset toward the inside (mm), applied by scaling about the case's middle.
    const sx = (W / 2 - k) / (W / 2);
    const sa = (L - 2 * k) / L;
    return poly(GRAND_OUTLINE.map(([x, a]) => f(x * sx, k + a * sa)));
  };
  const outer = outlineAt(0);
  const inner = outlineAt(60);
  const plate = outlineAt(110);
  // The soundboard shows as a margin round the plate (spruce under varnish).
  const board = Skia.Path.MakeFromOp(inner, plate, PathOp.Difference) ?? make();
  // The plate's openings (dark): three bays between the struts.
  const cutouts = Skia.PathBuilder.Make();
  // (Only the bays on the treble side: the open lid hides the rest.)
  for (const [x, a0, a1, w] of [
    [W * 0.37, L * 0.19, L * 0.29, 100],
    [W * 0.24, L * 0.36, L * 0.5, 110],
  ] as const) {
    const q0 = f(x - w / 2, a0);
    const q1 = f(x + w / 2, a1);
    cutouts.addRRect(Skia.RRectXY(Skia.XYWHRect(Math.min(q0.u, q1.u), Math.min(q0.v, q1.v), Math.abs(q1.u - q0.u), Math.abs(q1.v - q0.v)), w / 2, w / 2));
  }
  // The lid on full stick: the closed lid's outline squeezed toward the spine.
  const tilt = Math.cos(GRAND_LID_DEG * DEG);
  const lid = outer.copy();
  lid.transform(Skia.Matrix().translate(-W / 2, 0).scale(tilt, 1).translate(W / 2, 0));
  const lidEdge = -W / 2 + W * tilt;
  // The front flap folds back onto the lid: nothing of the lid ahead of the fallboard.
  const lidOpen = Skia.Path.MakeFromOp(lid, rr(-W, y0 - 250, W, y0 - L - 100, 0), PathOp.Intersect) ?? lid;
  // The strings, front to back over the plate, where the lid does not hide
  // them: each runs from behind the dampers to where it meets the plate's edge.
  const strings = Skia.PathBuilder.Make();
  for (let x = lidEdge + 40; x < W / 2 - 130; x += 36) {
    const q0 = f(x, 420);
    let a = 420;
    while (a < L && plate.contains(f(x - (a - 420) * 0.04, a + 40).u, f(x - (a - 420) * 0.04, a + 40).v)) a += 20;
    const q1 = f(x - (a - 420) * 0.04, a);
    strings.moveTo(q0.u, q0.v);
    strings.lineTo(q1.u, q1.v);
  }
  // The case: the rim ring, the cheeks and the key slip round the keys, the
  // fallboard, the music desk and the open lid — all piano black.
  const keysW = 1225;
  const keyBed = rr(-keysW / 2, y0 + 1, keysW / 2, y0 - 150, 2);
  let body = Skia.Path.MakeFromOp(outer, inner, PathOp.Difference) ?? make();
  const front = rr(-W / 2, y0, W / 2, y0 - 250, 6); // cheeks + fallboard
  body = Skia.Path.MakeFromOp(body, front, PathOp.Union) ?? body;
  body = Skia.Path.MakeFromOp(body, keyBed, PathOp.Difference) ?? body;
  body = Skia.Path.MakeFromOp(body, lidOpen, PathOp.Union) ?? body;
  // The keys: 52 naturals, the sharps in twos and threes (A0 to C8).
  const whites = rr(-keysW / 2, y0, keysW / 2, y0 - 150, 2);
  const blacks = Skia.PathBuilder.Make();
  const wk = keysW / 52;
  // Natural index i from A0: the note names A B C D E F G repeating; a sharp
  // follows every natural except B and E, and not after the last C.
  for (let i = 0; i < 51; i++) {
    const name = 'ABCDEFG'[i % 7];
    if (name === 'B' || name === 'E') continue;
    const x = -keysW / 2 + (i + 1) * wk;
    blacks.addRRect(Skia.RRectXY(Skia.XYWHRect(x - 6.5, y0 - 150, 13, 95), 2, 2));
  }
  const lines = Skia.PathBuilder.Make();
  for (let i = 1; i < 52; i++) {
    const x = -keysW / 2 + i * wk;
    lines.addRect(Skia.XYWHRect(x - 0.8, y0 - 150, 1.6, 150));
  }
  blacks.addPath(lines.build());
  // As WINDING paths: a batch path takes an empty-path addPath's fill type, so
  // an even-odd ring added after another seat's part would fill its hole.
  GRAND_PLAN = { body: asWinding(body), board: asWinding(board), plate, cutouts: cutouts.build(), strings: strings.build(), whites, blacks: blacks.build() };
  return GRAND_PLAN;
}

/* ═══════════════════ the CONCERT BASS DRUM (art pass 2026-10-10) ═══════════════════
 * 36 × 16 in (914 × 406 mm, concertSpec CONCERT_BD_36x16): wood hoops 32 mm
 * wide and 14 thick, 12 tension rods a head, calf-white heads; on a tilting
 * stand (a yoke either side of the shell on a castored base), its centre about
 * 760 mm up. The heads face the player's left and right. Before this pass the
 * plan was a varnished slab and the elevation had the head and the shell
 * swapped (a 400 × 914 box where the head faces the viewer). */
const BD = { R: CONCERT_BD_36x16.d.mm / 2, D: CONCERT_BD_36x16.depth.mm, hoopH: CONCERT_BD_36x16.hoop.h.mm, hoopT: CONCERT_BD_36x16.hoop.t.mm, rods: CONCERT_BD_36x16.rods.n.mm, cy: BASS_DRUM_STATION.up } as const;
const BD_SHELL = ['#2a160a', '#7a4a20', '#d9a766', '#c48f52', '#7a4a20', '#2a160a'];
const BD_HOOP = ['#3a220e', '#b8803f', '#6e4219', '#2f1b0a'];
const BD_POS = [0, 0.12, 0.3, 0.55, 0.85, 1];
const CHROME_RAMP = ['#eef1f6', '#9aa0ab', '#4a4e57', '#c8ccd4'];

/** From above, in the seat's local frame (x right, y back), its centre at (0, cy). */
function BassDrumPlan({ cy }: { cy: number }) {
  const g = useMemo(() => {
    const { R, D, hoopH, hoopT } = BD;
    const shell = rr(-D / 2, cy - R, D / 2, cy + R, 6);
    const hoops = Skia.PathBuilder.Make();
    for (const sx of [-1, 1]) hoops.addPath(rr(sx * (D / 2 + 8), cy - R - hoopT - 3, sx * (D / 2 + 8 - hoopH), cy + R + hoopT + 3, 6));
    // The rods on the upper half, seen from above: each from its hoop claw in
    // along the shell to its lug (a rod at angle θ lies at y = −(R + 22)·cos θ).
    const rods = Skia.PathBuilder.Make();
    const lugs = Skia.PathBuilder.Make();
    for (let i = 0; i < BD.rods; i++) {
      const th = ((i + 0.5) / BD.rods) * Math.PI * 2;
      if (Math.sin(th) < 0.15) continue; // the lower half is under the shell
      const y = cy - (R + 22) * Math.cos(th);
      for (const sx of [-1, 1]) {
        rods.moveTo(sx * (D / 2 - 10), y);
        rods.lineTo(sx * (D / 2 - 120), y);
        lugs.addPath(rr(sx * (D / 2 - 120), y - 9, sx * (D / 2 - 160), y + 9, 4));
      }
    }
    // The stand: the yoke arms either side of the shell, the base rails, four casters.
    const frame = Skia.PathBuilder.Make();
    for (const sy of [-1, 1]) frame.addPath(rr(-40, cy + sy * (R + 30), 40, cy + sy * (R + 70), 10));
    frame.addPath(rr(-300, cy - R - 60, -260, cy + R + 60, 10));
    frame.addPath(rr(260, cy - R - 60, 300, cy + R + 60, 10));
    const casters = Skia.PathBuilder.Make();
    for (const x of [-280, 280]) for (const sy of [-1, 1]) casters.addCircle(x, cy + sy * (R + 70), 34);
    return { shell, hoops: hoops.build(), rods: rods.build(), lugs: lugs.build(), frame: frame.build(), casters: casters.build() };
  }, [cy]);
  const { R, D } = BD;
  return (
    <Group>
      <Path path={g.frame} color="#4a4e57" />
      <Path path={g.casters} color="#1b1c21" />
      <Group transform={[{ translateX: 30 }, { translateY: 40 }]}>
        <Path path={g.shell} color="#000" opacity={0.45}>
          <BlurMask blur={30} style="normal" />
        </Path>
      </Group>
      {/* The shell as a lit cylinder: its axis across, so the light runs along it. */}
      <Path path={g.shell}>
        <LinearGradient start={vec(0, cy - R)} end={vec(0, cy + R)} colors={BD_SHELL} positions={BD_POS} />
      </Path>
      <Path path={g.shell} style="stroke" strokeWidth={4} color="#140b05" />
      <Path path={g.rods} style="stroke" strokeWidth={12} strokeCap="round" color="#2a2c32" />
      <Path path={g.rods} style="stroke" strokeWidth={5} strokeCap="round" color="#d9dde5" opacity={0.85} />
      <Path path={g.lugs}>
        <LinearGradient start={vec(-D / 2, 0)} end={vec(D / 2, 0)} colors={CHROME_RAMP} />
      </Path>
      <Path path={g.hoops}>
        <LinearGradient start={vec(0, cy - R)} end={vec(0, cy + R)} colors={BD_HOOP} />
      </Path>
      <Path path={g.hoops} style="stroke" strokeWidth={3} color="#1a0e05" />
    </Group>
  );
}

/** In elevation at (cu, floorV): `a` = how much of the drum's axis lies along
 *  the view's u (±1 = side-on, the shell; 0 = a head facing the viewer). */
function BassDrumElev({ cu, floorV, a }: { cu: number; floorV: number; a: number }) {
  const g = useMemo(() => {
    const { R, D, hoopH, hoopT } = BD;
    const cv = floorV - BD.cy;
    const k = Math.sqrt(Math.max(0, 1 - a * a)) + 0.01; // a head's width factor
    const h = (D / 2) * Math.abs(a);
    const rH = R + hoopT + 3;
    const near = P(cu + h, cv);
    const shell = Skia.Path.MakeFromOp(rr(cu - h, cv - R, cu + h, cv + R, 2), ellipse(near, R * k, R), PathOp.Union) ?? make();
    const head = ellipse(near, R * k, R);
    const hoop = Skia.Path.MakeFromOp(ellipse(near, rH * k, rH), ellipse(near, (R - 6) * k, R - 6), PathOp.Difference) ?? make();
    const farHoop = rr(cu - h - (hoopH * Math.abs(a)) / 2 - 4, cv - rH, cu - h + (hoopH * Math.abs(a)) / 2 + 4, cv + rH, 4);
    // The rods round the near head (claw to lug), and along the shell's top and bottom when side-on.
    const rods = Skia.PathBuilder.Make();
    if (k > 0.25) {
      for (let i = 0; i < BD.rods; i++) {
        const th = ((i + 0.5) / BD.rods) * Math.PI * 2;
        const x = Math.cos(th);
        const y = Math.sin(th);
        rods.moveTo(near.u + x * (rH + 4) * k, cv + y * (rH + 4));
        rods.lineTo(near.u - Math.abs(a) * 120 + x * (rH + 18) * k, cv + y * (rH + 18));
      }
    }
    if (Math.abs(a) > 0.3) {
      for (const sy of [-1, 1]) {
        for (const sx of [-1, 1]) {
          rods.moveTo(cu + sx * h, cv + sy * (R + 22));
          rods.lineTo(cu + sx * (h - 120 * Math.abs(a)), cv + sy * (R + 22));
        }
      }
    }
    // The stand: the yoke uprights either side of the shell (across the axis),
    // the pivot hubs at the centre, the base and its casters.
    const w = (R + 50) * k + 40;
    const stand = Skia.PathBuilder.Make();
    for (const sx of [-1, 1]) {
      stand.moveTo(cu + sx * w, floorV - 70);
      stand.lineTo(cu + sx * w, cv);
    }
    stand.moveTo(cu - w - 120, floorV - 70);
    stand.lineTo(cu + w + 120, floorV - 70);
    const hubs = Skia.PathBuilder.Make();
    for (const sx of [-1, 1]) hubs.addCircle(cu + sx * w, cv, 26);
    const casters = Skia.PathBuilder.Make();
    for (const sx of [-1, 1]) casters.addCircle(cu + sx * (w + 100), floorV - 34, 34);
    return { shell, head, hoop, farHoop, rods: rods.build(), stand: stand.build(), hubs: hubs.build(), casters: casters.build(), cv };
  }, [cu, floorV, a]);
  const { R } = BD;
  return (
    <Group>
      <Path path={g.stand} style="stroke" strokeWidth={34} strokeCap="round" color="#2a2c32" />
      <Path path={g.stand} style="stroke" strokeWidth={22} strokeCap="round" color="#8a8f99" />
      <Path path={g.casters} color="#1b1c21" />
      <Path path={g.farHoop}>
        <LinearGradient start={vec(cu, g.cv - R)} end={vec(cu, g.cv + R)} colors={BD_HOOP} />
      </Path>
      <Path path={g.shell}>
        <LinearGradient start={vec(cu, g.cv - R)} end={vec(cu, g.cv + R)} colors={BD_SHELL} positions={BD_POS} />
      </Path>
      <Path path={g.head}>
        <RadialGradient c={vec(cu - R * 0.3, g.cv - R * 0.35)} r={R * 1.5} colors={['#fbf8f0', '#e6dcc6', '#b8ab90']} />
      </Path>
      <Path path={g.rods} style="stroke" strokeWidth={12} strokeCap="round" color="#2a2c32" />
      <Path path={g.rods} style="stroke" strokeWidth={5} strokeCap="round" color="#d9dde5" opacity={0.85} />
      <Path path={g.hoop}>
        <LinearGradient start={vec(cu - R, g.cv - R)} end={vec(cu + R, g.cv + R)} colors={BD_HOOP} />
      </Path>
      <Path path={g.hoop} style="stroke" strokeWidth={3} color="#1a0e05" />
      <Path path={g.hubs} color="#16171b" />
    </Group>
  );
}

/**
 * The 2.1 m GRAND from above as a standalone drawing (round 2, 2026-10-10:
 * exported for reuse — e.g. the bowed lessons' setting plan). Frame, mm:
 * x = the pianist's right (the treble side; the spine at x = −750), y toward
 * the pianist; the keyboard's front edge at y = 0, the case running AHEAD to
 * y = −2110. The lid is open on full stick. Place it with a Group transform
 * (translate to the keyboard's front edge, rotate to the pianist's facing).
 * The same paths as the stage drawings (grandPlan), the same materials.
 */
export function GrandPianoTop() {
  const g = grandPlan();
  return (
    <Group transform={[{ translateY: 330 }]}>
      <Mass path={g.board} mat="maple" />
      <Mass path={g.plate} mat="brass" />
      <Path path={g.cutouts} color="#0a0705" opacity={0.85} />
      <Path path={g.strings} style="stroke" strokeWidth={5} strokeCap="round" color="#efe6cc" opacity={0.9} />
      <Mass path={g.body} mat="piano" />
      <Mass path={g.whites} mat="ivory" />
      <Path path={g.blacks} color="#0a0705" opacity={0.85} />
    </Group>
  );
}

/** Group 4: the path builders BandArt.tsx draws with. */
const BAND_TOOLS: BandTools = { P, capsule, taper, ellipse, rr, poly, line, flare };

/* ═══════ (2026-11-26) THE SEATED ACOUSTIC GUITAR AND THE MANDOLIN, AT TRUE SIZE ═══════
 * Owner: "the acoustic duo needs to redo the guitars they are oddly stretched". The old outline (BandArt) laid the
 * body's width along (−sin, +cos) against an axis (−cos, +sin): not square to it — 54° apart at the guitar's 18°,
 * only 26° at the mandolin's 32° — so the body was sheared into a narrow sliver, beside necks about 20 % (guitar)
 * and 85 % (mandolin) too long, in one orange wood. Now each is the guitar family's own drawing — C01's steel-string
 * dreadnought and C05b's A-style mandolin (GuitarFace and GuitarEdge, unchanged: a spruce top, dark sides and neck,
 * the bridge, the pickguard or finger rest, the hole) — projected exactly from its frame G (x along the strings, y
 * toward the treble edge, z out of the top) into each view, its hole's center on bandStage.soundHole (HELD_DRAWN).
 * The tail, the angle, the seat and every measured point stay bandStage's; the hands stay the hold's.
 */
type HeldK = 'aguitar' | 'mandolin';
const isHeldAcoustic = (k: string): k is HeldK => k === 'aguitar' || k === 'mandolin';
/** The sides' and the back's wood (GuitarEdge's own ramps: the dreadnought's mahogany, the mandolin's maple). */
const HELD_WOOD: Record<HeldK, string[]> = { aguitar: ['#7a3f1e', '#5d2e15', '#45210f', '#2c1509'], mandolin: ['#b9763c', '#8a5025', '#5a3014'] };
const heldScenes = new Map<HeldK, GuitarScene>();
/** The family drawing's scene: GuitarFace and GuitarEdge read only its geometry and its cache key. */
function heldScene(k: HeldK): GuitarScene {
  let sc = heldScenes.get(k);
  if (!sc) {
    const spec = HELD_DRAWN[k].spec;
    sc = { g: geomOf(spec), variant: { id: 'ensemble', spec, posture: 'seated' } } as unknown as GuitarScene;
    heldScenes.set(k, sc);
  }
  return sc;
}
/** Frame G in a view: the screen point of G's origin, and the screen step of one millimetre along x, y and z. */
type HeldMap = { o: P2; x: P2; y: P2; z: P2 };
const heldAt = (M: HeldMap, x: number, y: number, z: number): P2 => P(M.o.u + M.x.u * x + M.y.u * y + M.z.u * z, M.o.v + M.x.v * x + M.y.v * y + M.z.v * z);
/** The matrix drawing G's (x, y) — the top: GuitarFace — or its (x, z) — the edge: GuitarEdge — into the view. */
const heldMatrix = (M: HeldMap, second: 'y' | 'z') => Skia.Matrix([M.x.u, M[second].u, M.o.u, M.x.v, M[second].v, M.o.v, 0, 0, 1]);
/** Frame G in the seat's own frame (right, up, forward): G's origin `off` along GUITAR_POSE's axis (−cos, sin) from
 *  its tail; y toward the treble edge, square to the axis in the top's plane (−sin, −cos: the treble edge toward the
 *  floor); z out of the top, forward. */
function heldLocal(k: HeldK) {
  const G = GUITAR_POSE[k];
  const an = G.ang * DEG;
  const ar = -Math.cos(an);
  const au = Math.sin(an);
  const off = HELD_DRAWN[k].off;
  return { o: { r: G.tailR + ar * off, up: G.tailUp + au * off, f: G.fwd }, x: { r: ar, up: au, f: 0 }, y: { r: -au, up: ar, f: 0 }, z: { r: 0, up: 0, f: 1 } };
}
/** …in an elevation (elevSeat's X and Q: u = o.u + right·rightU + fwd·fwdU, v = g − up). */
function heldMapElev(k: HeldK, o: P2, g: number, rightU: number, fwdU: number): HeldMap {
  const L = heldLocal(k);
  const d = (q: { r: number; up: number; f: number }) => P(q.r * rightU + q.f * fwdU, -q.up);
  return { o: P(o.u + L.o.r * rightU + L.o.f * fwdU, g - L.o.up), x: d(L.x), y: d(L.y), z: d(L.z) };
}
/** …from above, in the seat's local plan (x right, y back: forward is −y). */
function heldMapPlan(k: HeldK): HeldMap {
  const L = heldLocal(k);
  const d = (q: { r: number; up: number; f: number }) => P(q.r, -q.f);
  return { o: P(L.o.r, -L.o.f), x: d(L.x), y: d(L.y), z: d(L.z) };
}
/** A convex hull (monotone chain). */
function hull2(pts: readonly P2[]): P2[] {
  const p = [...pts].sort((a, b) => a.u - b.u || a.v - b.v);
  const cross = (o: P2, a: P2, b: P2) => (a.u - o.u) * (b.v - o.v) - (a.v - o.v) * (b.u - o.u);
  const half = (list: P2[]) => {
    const h: P2[] = [];
    for (const q of list) {
      while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop();
      h.push(q);
    }
    return h.slice(0, -1);
  };
  return [...half(p), ...half([...p].reverse())];
}
/**
 * The instrument in a view. `face`: its top toward the viewer — the sides swept back from the top's outline, then
 * the family's face drawing. `back`: turned away — the sides, then the back and the back of the neck and head.
 * `edge`: seen edge-on (from above; from the side when square to the viewer) — the family's edge drawing (the neck,
 * the tilted headstock), then the body's true silhouette (the outline's front and back, joined) with the top's edge.
 */
function heldArt(k: HeldK, M: HeldMap, mode: 'face' | 'back' | 'edge', key: string): { el: ReactElement; foot: SkPath } {
  const sc = heldScene(k);
  const g = sc.g;
  const D = g.depth;
  const pts = outlinePoly(g, 72);
  const ring = (z: number) => pts.map(([x, y]) => heldAt(M, x, y, z));
  let body: SkPath;
  if (mode === 'edge') body = poly(hull2([...ring(0), ...ring(-D)]));
  else {
    // the outline swept from the top to the back: copies of one winding unite
    body = make();
    for (let i = 0; i <= 12; i++) body.addPath(poly(ring((-D * i) / 12)));
  }
  const bb = body.getBounds();
  const wood = HELD_WOOD[k];
  const end = g.L + g.spec.neck.headLen.mm;
  const at = (x: number, y: number, z: number) => heldAt(M, x, y, z);
  // the neck and the headstock's footprint, in the top's plane and edge-on (the labels keep off both)
  const foot = body.copy();
  foot.addPath(poly([at(g.edge, -34, 0), at(end, -34, 0), at(end, 34, 0), at(g.edge, 34, 0)]));
  foot.addPath(poly([at(g.edge, 0, 10), at(end, 0, 10), at(end, 0, -45), at(g.edge, 0, -45)]));
  let backPart: ReactElement | null = null;
  if (mode === 'back') {
    const back = poly(ring(-D));
    // the back of the neck (as wide as the board), then the headstock's plate (GuitarFace's outline: a paddle 60 mm
    // across, the dreadnought's 86)
    const neckBack = poly([at(g.edge, -g.boardHalf(g.edge), -22), at(g.L, -g.boardHalf(g.L), -22), at(g.L, g.boardHalf(g.L), -22), at(g.edge, g.boardHalf(g.edge), -22)]);
    const hl = g.spec.neck.headLen.mm;
    const hw = g.spec.neck.head === 'paddle' ? 30 : 43;
    const headBack = poly([at(g.L, -g.boardHalf(g.L), -22), at(g.L + hl * 0.12, -hw, -22), at(g.L + hl * 0.96, -hw, -22), at(end, -hw * 0.4, -22), at(end, hw * 0.4, -22), at(g.L + hl * 0.96, hw, -22), at(g.L + hl * 0.12, hw, -22), at(g.L, g.boardHalf(g.L), -22)]);
    backPart = (
      <Group>
        <Path path={back}>
          <LinearGradient start={vec(bb.x, bb.y)} end={vec(bb.x + bb.width, bb.y + bb.height)} colors={[wood[0], wood[1], wood[2]]} />
        </Path>
        <Path path={back} style="stroke" strokeWidth={3} color="#120904" />
        <Path path={neckBack} color={wood[1]} />
        <Path path={neckBack} style="stroke" strokeWidth={2.5} color="#120904" />
        <Path path={headBack} color={wood[wood.length - 1]} />
        <Path path={headBack} style="stroke" strokeWidth={2.5} color="#120904" />
      </Group>
    );
  }
  const el = (
    <Group key={key}>
      {mode === 'edge' ? (
        <Group matrix={heldMatrix(M, 'z')}>
          <GuitarEdge sc={sc} />
        </Group>
      ) : null}
      <Path path={body}>
        <LinearGradient start={vec(bb.x, bb.y)} end={vec(bb.x + bb.width, bb.y + bb.height)} colors={wood} />
      </Path>
      <Path path={body} style="stroke" strokeWidth={3} color="#120904" />
      {mode === 'edge' ? <Path path={poly(ring(0))} style="stroke" strokeWidth={8} strokeJoin="round" color="#e6c27f" /> : null}
      {mode === 'face' ? (
        <Group matrix={heldMatrix(M, 'y')}>
          <GuitarFace sc={sc} />
        </Group>
      ) : null}
      {backPart}
    </Group>
  );
  return { el, foot };
}

/* ═══════════════════ PLAN (from above) ═══════════════════ */

/** A SINGER from above (group 2): standing, the head forward over the
 *  shoulders (frame V's lips sit `lipAhead` in front of the seat point, under
 *  the face), the hands free — or, for a chorister and a child, a music
 *  folder held open in front of the chest. */
function planVoice(b: Batch, s: Seat) {
  const put = placer(s);
  // A STANDING person from above shows no feet (owner 2026-10-10): the head
  // and the rounded shoulders read as the person. The arms of a singer hang
  // under the deltoids (inside the outline): nothing more is drawn.
  // The shirt is one mass per figure (a union: addPath of the torso and an
  // arm drawn the other way round would cancel where they overlap).
  let shirt = aboveTorso(-8);
  put(b.creases, aboveCreases(-8));
  if (s.kind !== 'singer') {
    // The folder held in front of the chest: each arm from its shoulder, the
    // elbow at the side, the forearm forward to the folder's edge.
    const fa = figureArms((p) => (shirt = unite(shirt, p)), (p) => put(b.fig.skin, p));
    for (const sx of [-1, 1]) {
      fa.arm([P(sx * 186, 0), P(sx * 196, -118), P(sx * 150, -262)]);
      fa.hand(P(sx * 150, -262), (q) => ellipse(q, 38, 44));
    }
    // The folder, open, tipped toward the singer (black covers, pale pages between).
    put(b.mat.ebony, rr(-182, -338, 182, -236, 12));
    put(b.hair, line(make(), P(0, -334), P(0, -240)));
  }
  put(b.fig.shirt, shirt);
  const h = headAbove(pt(0, 0), 104);
  const q = h.fill.copy();
  const hm = Skia.Matrix().translate(0, -37).rotate(Math.PI);
  q.transform(hm);
  put(b.fig.skin, q);
  const hair = hairAbove();
  hair.transform(hm);
  put(b.mat[hairOf(s)], hair);
}

function planSeat(b: Batch, s: Seat, o: SeatOpts) {
  // Group 4: the drum kit draws itself, its drummer included.
  if (bandPlanWhole(b, s)) return;
  // group 2: a singer (group 4's lead vocal is the same kind).
  if (isVoice(s.kind)) {
    planVoice(b, s);
    return;
  }
  const put = placer(s);
  const standing = s.posture === 'standing';
  const k = s.kind;
  // Chair (seated players; a pianist's bench). A drum kit never gets here:
  // bandPlanWhole draws the kit with its drummer.
  if (!standing && k !== 'conductor') {
    put(b.fig.seat, rr(-215, -210, 215, 220, 60));
    put(b.fig.seat, rr(-205, 205, 205, 255, 22));
  }
  // Legs: seated, the thighs forward to the knees and the shoes past them
  // (the toe forward, the heel under the knee). Standing: no feet from above
  // (owner 2026-10-10) — the head and the shoulders read as the person.
  if (!standing && k !== 'conductor') {
    for (const sx of [-1, 1]) {
      put(b.fig.trousers, limb([pt(sx * 100, -20), pt(sx * 112, -350)], [84, 64]));
      const th = sx * 0.12;
      const S = (du: number, fwd: number) => P(sx * 120 + du * Math.cos(th) + fwd * Math.sin(th), -380 + du * Math.sin(th) - fwd * Math.cos(th));
      put(b.fig.shoe, smoothPoly([S(-34, -96), S(34, -96), S(46, -20), S(48, 60), S(34, 128), S(0, 150), S(-34, 128), S(-48, 60), S(-46, -20)], 0.5));
    }
  }
  // Shoulders and back from above: a rounded outline, never an oval.
  let shirt = aboveTorso(28);
  put(b.creases, aboveCreases(28));
  // Arms and the instrument, by kind (local: x right, y back, forward −y):
  // each sleeve unioned into the figure's one shirt mass.
  const fa = figureArms((p) => (shirt = unite(shirt, p)), (p) => put(b.fig.skin, p));
  const LS = P(-185, 30);
  const RS = P(185, 30);
  // Figure pass 3: a necked string, keyed wind or brass player's arms and
  // hands are the hold's (ensembleHands.ts), seen from above (u = right,
  // v = back, d = up); the kind's own arm and hand calls below then draw nothing.
  const lift = standing && KIND[k].posture === 'seated' ? STAND_LIFT : 0;
  const hold = holdDraw(s, lift, o.bowedBass);
  const PLAN_VIEW: HandView = (q) => ({ u: q.x, v: -q.z, d: q.y });
  if (hold) {
    for (const hp of heldArms(b, hold, { L: LS, R: RS }, PLAN_VIEW, { x: 0, y: 1, z: 0 }, fa.armTo, o.light, placeOf(s))) {
      if (hp.lines) b.handLines.addPath(hp.lines);
      if (hp.nails) b.nails.addPath(hp.nails);
    }
  }
  const onPlan = (q: V3) => P(q.x, -q.z);
  const arm = hold ? () => undefined : fa.arm;
  const hand = hold ? (_c: P2) => undefined : (c: P2) => fa.hand(c, (q) => ellipse(q, 42, 50));
  switch (k) {
    case 'violin':
    case 'viola': {
      const spec = BOWED[k];
      const dir = P(-Math.sin(38 * DEG), -Math.cos(38 * DEG));
      const tail = P(-60, -10);
      // (Lab art fix 2026-10-16: the solid the hold poses, seen from above.)
      bowedSolid(b, put, k, onPlan, { x: 0, y: 1, z: 0 }, null);
      const nb = P(tail.u + dir.u * bodyLen(spec), tail.v + dir.v * bodyLen(spec));
      const scroll = P(nb.u + dir.u * neckLen(spec), nb.v + dir.v * neckLen(spec));
      const bridge = P(tail.u + dir.u * 150, tail.v + dir.v * 150);
      arm([LS, P(-300, -210), P(scroll.u + 40, scroll.v + 60)]);
      hand(P(scroll.u + 30, scroll.v + 50));
      // The bow: from the right hand across the strings near the bridge.
      const hR = P(170, -250);
      arm([RS, P(280, -130), hR]);
      hand(hR);
      // The bow from the frog in the right hand across the strings (the hold's).
      const frog = hold?.pts?.frog ? onPlan(hold.pts.frog) : hR;
      const ang = Math.atan2(bridge.v - frog.v, bridge.u - frog.u);
      const tip = hold?.pts?.tip ? onPlan(hold.pts.tip) : P(frog.u + Math.cos(ang) * spec.bow.mm, frog.v + Math.sin(ang) * spec.bow.mm);
      put(b.stick, line(make(), frog, tip));
      put(b.hair, line(make(), P(frog.u + 8, frog.v + 14), P(tip.u + 6, tip.v + 12)));
      break;
    }
    case 'cello': {
      // Between the knees, leaning back about 25°, the neck passing the
      // player's left ear; the bow crosses the strings at the contact point.
      // (Figure pass 3: drawn from the hold's pose — the same tail, lean and tilt as the elevations.)
      const C = BOWED_POSE.cello;
      const { lh, contact } = uprightPlan(b, put, BOWED.cello, onPlan(C.tail), P(C.d.x, -C.d.z), Math.acos(C.d.y) / DEG);
      arm([LS, P(-250, -100), P(lh.u - 30, lh.v + 10)]);
      hand(P(lh.u - 20, lh.v));
      const hR = hold?.pts?.frog ? onPlan(hold.pts.frog) : P(330, -330);
      arm([RS, P(300, -120), hR]);
      hand(hR);
      const bl = Math.hypot(contact.u - hR.u, contact.v - hR.v) || 1;
      const tip = hold?.pts?.tip ? onPlan(hold.pts.tip) : P(hR.u + ((contact.u - hR.u) / bl) * BOWED.cello.bow.mm, hR.v + ((contact.v - hR.v) / bl) * BOWED.cello.bow.mm);
      put(b.stick, line(make(), hR, tip));
      put(b.hair, line(make(), P(hR.u, hR.v - 12), P(tip.u, tip.v - 12)));
      break;
    }
    case 'bass': {
      // Upright at the player's left front, leaning back about 20°, the
      // scroll beside the head; the right hand plucks over the fingerboard's end.
      const C = BOWED_POSE.bass;
      const { lh, pluck } = uprightPlan(b, put, ensembleBowed('bass'), onPlan(C.tail), P(C.d.x, -C.d.z), Math.acos(C.d.y) / DEG);
      arm([LS, P(-250, -80), P(lh.u - 30, lh.v + 10)]);
      hand(P(lh.u - 20, lh.v));
      const hR = P(pluck.u + 70, pluck.v + 40);
      arm([RS, P(200, -200), hR]);
      hand(hR);
      // An orchestra's bass is bowed (the hold's bow, frog to tip).
      if (hold?.pts?.frog && hold.pts.tip) {
        const f0 = onPlan(hold.pts.frog);
        const t0 = onPlan(hold.pts.tip);
        put(b.stick, line(make(), f0, t0));
        put(b.hair, line(make(), P(f0.u, f0.v - 12), P(t0.u, t0.v - 12)));
      }
      break;
    }
    case 'flute': {
      const a = onPlan(FLUTE.a);
      const e = onPlan(FLUTE.b);
      put(b.mat.silver, capsule(a, e, 10));
      // The lip plate at the head joint and the key cups along the body.
      put(b.mat.silver, ellipse(P(a.u + (e.u - a.u) * 0.06, a.v + (e.v - a.v) * 0.06), 16, 12));
      keywork(put, b, P(a.u + (e.u - a.u) * 0.3, a.v + (e.v - a.v) * 0.3), e, 10, [0], 8);
      for (let i = 0; i < 8; i++) {
        const f = 0.3 + 0.7 * (0.16 + (0.7 * i) / 7);
        put(b.holes, ellipse(P(a.u + (e.u - a.u) * f, a.v + (e.v - a.v) * f), 3, 3));
      }
      arm([LS, P(-120, -230), P(40, -150)]);
      hand(P(40, -150));
      arm([RS, P(330, -60), P(380, -170)]);
      hand(P(380, -170));
      break;
    }
    case 'oboe':
    case 'clarinet': {
      // (Its length foreshortened from above: it points down and forward from the lips.)
      const end = onPlan(WIND.reed.end);
      put(b.mat.blackwood, capsule(onPlan(WIND.reed.top), P(0, end.v + 40), 15));
      put(b.mat.blackwood, flare(P(0, end.v + 60), end, 16, k === 'clarinet' ? 33 : 24));
      if (k === 'clarinet') put(b.holes, ellipse(end, 20, 20));
      keywork(put, b, onPlan(WIND.reed.top), P(0, end.v + 40), 15, k === 'clarinet' ? [0.12, 0.5] : [0.4, 0.75], 7);
      arm([LS, P(-150, -200), P(-10, -270)]);
      hand(P(-5, -270));
      arm([RS, P(150, -280), P(10, -450)]);
      hand(P(5, -450));
      break;
    }
    case 'bassoon': {
      // (Figure pass 3: held clear of the chest, as the elevations draw it.)
      const boot = onPlan(WIND.bassoon.boot);
      const top = onPlan(WIND.bassoon.bell);
      put(b.mat.maple, capsule(boot, top, 30));
      put(b.mat.maple, ellipse(top, 34, 34));
      put(b.holes, ellipse(top, 20, 20));
      put(b.mat.silver, capsule(P(30, -130), onPlan(WIND.bassoon.bocal), 5));
      arm([LS, P(-210, -80), P(-90, -60)]);
      hand(P(-90, -60));
      arm([RS, P(230, -120), P(150, -170)]);
      hand(P(150, -170));
      break;
    }
    case 'horn': {
      // A double horn from above (art pass 2026-10-10): its coil (about
      // 340 mm across) stands upright at the player's right, so from above it
      // is edge-on — 125 mm thick with its wraps; the four rotary valves on
      // its inner side under the left hand; the leadpipe from the lips; the
      // bell (Ø 305) back and to the right, its mouth turned away.
      put(b.mat.brass, ellipse(P(170, -110), 62, 172));
      put(b.mat.brass, capsule(P(-10, -95), P(125, -255), 9));
      put(b.mat.brass, flare(P(205, -10), P(255, 120), 40, 152));
      put(b.holes, ellipse(P(257, 122), 112, 38));
      for (const y of [-180, -140, -100, -60]) put(b.mat.silver, ellipse(P(104, y), 19, 17));
      for (const y of [-250, -200, -30, 20]) put(b.hair, line(make(), P(130, y), P(212, y + 6)));
      arm([LS, P(-120, -200), P(90, -190)]);
      hand(P(90, -190));
      arm([RS, P(300, -20), P(250, 90)]);
      hand(P(250, 90));
      break;
    }
    case 'trumpet': {
      put(b.mat.brass, rr(-35, -470, 35, -140, 18));
      put(b.mat.brass, flare(P(0, -440), P(0, -580), 24, 62));
      for (const vz of TRUMPET.valves) put(b.mat.silver, ellipse(onPlan(trumpetAxis(vz)), 13, 13));
      arm([LS, P(-170, -190), P(-30, -300)]);
      hand(P(-30, -300));
      arm([RS, P(170, -200), P(40, -290)]);
      hand(P(40, -290));
      break;
    }
    case 'trombone': {
      // The slide's two tubes (the mouthpiece's on the left), the crook 900 mm
      // out, the slide brace at second position; the bell section on the left.
      const mx = TROMBONE.mouth.x;
      put(b.mat.brass, capsule(P(mx, -110), P(mx, -900), 9));
      put(b.mat.brass, capsule(P(mx + 100, -150), P(mx + 100, -900), 9));
      put(b.mat.brass, capsule(P(mx, -900), P(mx + 100, -900), 12));
      put(b.mat.brass, capsule(P(mx, -TROMBONE.brace), P(mx + 100, -TROMBONE.brace), 7));
      put(b.mat.brass, flare(P(-70, -200), P(-75, -520), 22, 110));
      arm([LS, P(-180, -200), P(-60, -230)]);
      hand(P(-60, -230));
      arm([RS, P(220, -260), P(30, -560)]);
      hand(P(30, -560));
      break;
    }
    case 'tuba': {
      put(b.mat.brass, ellipse(P(0, -200), 170, 135));
      put(b.mat.brass, ellipse(P(70, -120), 215, 215));
      put(b.holes, ellipse(P(70, -120), 170, 170));
      arm([LS, P(-200, -130), P(-110, -240)]);
      hand(P(-110, -240));
      arm([RS, P(230, -140), P(150, -270)]);
      hand(P(150, -270));
      break;
    }
    case 'harp': {
      put(b.mat.harpGold, poly([P(-40, -420), P(80, -440), P(170, 20), P(130, 40)]));
      put(b.mat.harpGold, capsule(P(-300, -470), P(-190, -60), 34));
      put(b.mat.harpGold, capsule(P(-190, -60), P(150, 30), 26));
      for (let i = 0; i < 9; i++) put(b.hair, line(make(), P(-250 + i * 30, -420 + i * 40), P(10 + i * 15, -440 + i * 45)));
      arm([LS, P(-250, -150), P(-140, -280)]);
      hand(P(-140, -280));
      arm([RS, P(260, -120), P(60, -300)]);
      hand(P(60, -300));
      break;
    }
    case 'celesta': {
      // A 5-octave celesta (C to C, 61 keys: 36 naturals over 846 mm) from
      // above: the cabinet 1000 × 480 mm, its keyboard shelf toward the player.
      put(b.mat.piano, rr(-500, -810, 500, -330, 24));
      put(b.mat.ivory, rr(-423, -460, 423, -335, 2));
      for (let i = 0; i < 35; i++) {
        const name = 'CDEFGAB'[i % 7];
        const x = -423 + (i + 1) * 23.5;
        put(b.holes, rr(x - 0.8, -460, x + 0.8, -335, 0));
        if (name !== 'E' && name !== 'B') put(b.holes, rr(x - 6.5, -460, x + 6.5, -375, 2));
      }
      arm([LS, P(-200, -170), P(-160, -290)]);
      arm([RS, P(200, -170), P(160, -290)]);
      hand(P(-160, -290));
      hand(P(160, -290));
      break;
    }
    case 'piano': {
      // A grand from above, as the pianist sits at it (grandPlan): the spine
      // on the player's left (the bass), the bentside on the right, the
      // keyboard across the front, the lid open on full stick toward the right.
      const g = grandPlan();
      put(b.mat.maple, g.board);
      put(b.mat.brass, g.plate);
      put(b.holes, g.cutouts);
      put(b.hair, g.strings);
      put(b.mat.piano, g.body);
      put(b.mat.ivory, g.whites);
      put(b.holes, g.blacks);
      arm([LS, P(-200, -170), P(-170, -390)]);
      arm([RS, P(200, -170), P(170, -390)]);
      hand(P(-170, -390));
      hand(P(170, -390));
      break;
    }
    case 'timpani': {
      const drums = TIMP;
      for (const [i, dr] of drums.entries()) {
        const c = toPlan(s, Math.sin(dr.a * DEG) * 720, -Math.cos(dr.a * DEG) * 720);
        const pedalA = Math.atan2(s.p.z - c.v, s.p.x - c.u);
        b.extra.push({ key: `tp:${s.id}:${i}`, el: <Group key={`tp:${s.id}:${i}`} transform={[{ translateX: c.u }, { translateY: c.v }]}><TimpanoTop R={dr.d / 2} pedalA={pedalA} /></Group>, foot: ellipse(c, dr.d / 2 + 30, dr.d / 2 + 30) });
      }
      // One mallet on each of the two middle drums, its head a hand's width in from the rim nearest
      // the player (seating.ts TIMPANI_MALLETS; owner 2026-11-22).
      const [tL, tR] = TIMPANI_MALLETS;
      arm([LS, P(-250, -110), tL.hand]);
      arm([RS, P(250, -110), tR.hand]);
      hand(tL.hand);
      hand(tR.hand);
      for (const m of [tL, tR]) {
        put(b.stick, line(make(), m.hand, m.head));
        put(b.mat.hide, ellipse(m.head, 19, 19));
      }
      break;
    }
    case 'percussion': {
      const second = /\.2$/.test(s.id);
      if (!second) {
        // A concert bass drum on its tilting stand (BassDrumPlan): the heads
        // face the player's left and right; the beater toward the right head.
        b.extra.push({ key: `bd:${s.id}`, el: <Group key={`bd:${s.id}`} transform={[{ translateX: s.p.x }, { translateY: s.p.z }, { rotate: (s.face * Math.PI) / 180 }]}><BassDrumPlan cy={-BASS_DRUM_STATION.ahead} /></Group>, foot: placeOf(s)(rr(-BD.D / 2 - 40, -BASS_DRUM_STATION.ahead - BD.R, BD.D / 2 + 40, -BASS_DRUM_STATION.ahead + BD.R, 20)) });
        arm([LS, P(-220, -160), P(-150, -260)]);
        arm([RS, P(240, -200), P(180, -320)]);
        hand(P(180, -320));
        // A beater: a 380 mm shaft, a fleece head about 80 mm across.
        put(b.stick, line(make(), P(180, -320), P(230, -560)));
        put(b.mat.hide, ellipse(P(236, -590), 40, 46));
      } else {
        const c = toPlan(s, -120, -480);
        b.extra.push({ key: `sn:${s.id}`, el: <Group key={`sn:${s.id}`} transform={[{ translateX: c.u }, { translateY: c.v }]}><DrumPlan drum={{ spec: CONCERT_SNARE_14x65, c: { x: 0, y: 0, z: 0 }, tiltDeg: 0 }} /></Group>, foot: ellipse(c, CONCERT_SNARE_14x65.d.mm / 2 + 30, CONCERT_SNARE_14x65.d.mm / 2 + 30) });
        const cy = toPlan(s, 420, -420);
        b.extra.push({ key: `cy:${s.id}`, el: <CymbalPlan key={`cy:${s.id}`} cx={cy.u} cz={cy.v} d={18 * IN} tiltDeg={0} dim={0.9} />, foot: ellipse(cy, 9 * IN, 9 * IN) });
        arm([LS, P(-220, -160), P(-140, -330)]);
        arm([RS, P(220, -160), P(80, -330)]);
        hand(P(-140, -330));
        hand(P(80, -330));
      }
      break;
    }
    /* ── group 5 (sections): the saxes, the rhythm section, the percussion stations ── */
    case 'sax':
    case 'bariSax': {
      // The body hangs at the player's right, the bell turned up and forward.
      const big = k === 'bariSax';
      const top = P(20, -170);
      const bow = P(big ? 210 : 165, big ? -330 : -290);
      put(b.mat.silver, capsule(P(0, -100), top, 8));
      put(b.mat.brass, taper(top, bow, big ? 34 : 22, big ? 56 : 36));
      const bell = P(bow.u + (big ? 40 : 30), bow.v - (big ? 50 : 40));
      put(b.mat.brass, ellipse(bell, big ? 100 : 68, big ? 86 : 58));
      put(b.holes, ellipse(bell, big ? 74 : 48, big ? 62 : 40));
      if (big) put(b.mat.brass, ellipse(P(-40, -120), 46, 40));
      const h1 = P(top.u + (bow.u - top.u) * 0.25, top.v + (bow.v - top.v) * 0.25);
      const h2 = P(top.u + (bow.u - top.u) * 0.7, top.v + (bow.v - top.v) * 0.7);
      arm([LS, P(-150, -170), h1]);
      hand(h1);
      arm([RS, P(270, -120), h2]);
      hand(h2);
      break;
    }
    case 'guitar': {
      // An archtop on the lap, its neck to the player's left; the amp on the
      // floor at the player's right, its speaker facing forward.
      put(b.mat.varnish, ellipse(P(60, -210), 190, 120));
      put(b.mat.silver, rr(20, -250, 100, -170, 8));
      put(b.mat.ebony, capsule(P(-110, -230), P(-560, -170), 20));
      arm([LS, P(-260, -200), P(-440, -190)]);
      hand(P(-440, -190));
      arm([RS, P(230, -150), P(100, -220)]);
      hand(P(100, -220));
      put(b.mat.piano, rr(190, -605, 750, -335, 30));
      put(b.desks, rr(220, -620, 720, -590, 6));
      put(b.legs, line(make(), P(160, -160), P(300, -335)));
      break;
    }
    case 'marimba':
    case 'vibraphone': {
      // The keyboard across the player, the LOW end on the player's left; the
      // naturals near the player, the accidentals behind them (Lab 2's ROWS).
      const row = k === 'marimba' ? ROWS.marimba43 : ROWS.vibe;
      const L = row.Lframe.mm;
      const y0 = -220;
      const depth = (x: number) => row.Dlow.mm + ((row.Dhigh.mm - row.Dlow.mm) * (x + L / 2)) / L;
      // The frame under the bars (painted before the bars: the desks layer).
      put(b.desks, poly([P(-L / 2, y0), P(L / 2, y0), P(L / 2, y0 - row.Dhigh.mm), P(-L / 2, y0 - row.Dlow.mm)]));
      const nat: number[] = [];
      for (let key = row.lowKey; key <= row.highKey; key++) if (isNatural(key)) nat.push(key);
      const pitch = (L - 120) / nat.length;
      const bar = k === 'marimba' ? b.mat.varnish : b.mat.silver;
      nat.forEach((key, i) => {
        const x = -L / 2 + 60 + (i + 0.5) * pitch;
        const D = depth(x);
        const len = D * 0.42;
        put(bar, rr(x - pitch * 0.42, y0 - 30 - len, x + pitch * 0.42, y0 - 30, 6));
        if (key < row.highKey && !isNatural(key + 1)) put(bar, rr(x + pitch * 0.5 - pitch * 0.38, y0 - D + 30, x + pitch * 0.5 + pitch * 0.38, y0 - D + 30 + len * 0.9, 6));
      });
      arm([LS, P(-230, -180), P(-210, -320)]);
      arm([RS, P(230, -180), P(210, -320)]);
      hand(P(-210, -320));
      hand(P(210, -320));
      for (const sx of [-1, 1]) {
        put(b.stick, line(make(), P(sx * 210, -320), P(sx * 290, -470)));
        put(b.holes, ellipse(P(sx * 290, -470), 24, 24));
      }
      break;
    }
    case 'congas': {
      // A conga (left) and a tumba (right) in front of the player (M04a's sizes).
      for (const [x, d] of [
        [-170, CONGA_DIMS.congaD.mm],
        [170, CONGA_DIMS.tumbaD.mm],
      ] as const) {
        put(b.mat.steel, ellipse(P(x, -380), d / 2 + 10, d / 2 + 10));
        put(b.mat.hide, ellipse(P(x, -380), d / 2, d / 2));
      }
      arm([LS, P(-230, -170), P(-170, -360)]);
      arm([RS, P(230, -170), P(170, -360)]);
      hand(P(-170, -360));
      hand(P(170, -360));
      break;
    }
    case 'perctable': {
      // A padded table of small percussion, a cymbal on its stand at the right.
      put(b.mat.chair, rr(-450, -650, 450, -200, 30));
      put(b.mat.varnish, ellipse(P(-250, -440), 125, 125));
      put(b.holes, ellipse(P(-250, -440), 95, 95));
      for (let i = 0; i < 8; i++) put(b.mat.silver, ellipse(P(-250 + Math.cos((i * Math.PI) / 4) * 110, -440 + Math.sin((i * Math.PI) / 4) * 110), 16, 16));
      put(b.mat.maple, capsule(P(40, -540), P(170, -490), 26));
      put(b.mat.maple, rr(-60, -360, 90, -300, 10));
      put(b.hair, poly([P(200, -300), P(340, -300), P(270, -420)]));
      const cy = toPlan(s, 650, -380);
      b.extra.push({ key: `pcy:${s.id}`, el: <CymbalPlan key={`pcy:${s.id}`} cx={cy.u} cz={cy.v} d={18 * IN} tiltDeg={0} dim={0.88} />, foot: ellipse(cy, 9 * IN, 9 * IN) });
      arm([LS, P(-220, -170), P(-160, -330)]);
      arm([RS, P(220, -170), P(140, -330)]);
      hand(P(-160, -330));
      hand(P(140, -330));
      break;
    }
    case 'conductor': {
      arm([LS, P(-300, -150), P(-280, -380)]);
      arm([RS, P(300, -150), P(260, -420)]);
      hand(P(-280, -380));
      hand(P(260, -420));
      put(b.stick, line(make(), P(260, -420), P(330, -720)));
      break;
    }
    default:
      if (isHeldAcoustic(k)) {
        // (2026-11-26) the seated acoustic guitar or the mandolin at true size, edge-on from above; the old figure's
        // arm and hand calls stay BandArt's (its drawing goes to a scratch batch, unused)
        const key = `held:${s.id}:plan`;
        const art = heldArt(k, heldMapPlan(k), 'edge', key);
        b.extra.push({ key, el: <Group key={key} transform={[{ translateX: s.p.x }, { translateY: s.p.z }, { rotate: (s.face * Math.PI) / 180 }]}>{art.el}</Group>, foot: placeOf(s)(art.foot) });
        bandPlanInstrument(newBatch(), s, { ...BAND_TOOLS, put, arm, hand, LS, RS });
        break;
      }
      // Group 4: the band players' instruments (BandArt.tsx).
      if (BAND_KINDS.has(k)) bandPlanInstrument(b, s, { ...BAND_TOOLS, put, arm, hand, LS, RS });
  }
  put(b.fig.shirt, shirt);
  // The head from above (the nose toward the front: rotated half a turn).
  const h = headAbove(pt(0, 0), 104);
  const q = h.fill.copy();
  const hm = Skia.Matrix().translate(0, 20).rotate(Math.PI);
  q.transform(hm);
  put(b.fig.skin, q);
  const hair = hairAbove();
  hair.transform(hm);
  put(b.mat[hairOf(s)], hair);
}

function planStand(b: Batch, s: Seat) {
  if (!s.stand) return;
  const F = (s.face * Math.PI) / 180;
  const m = Skia.Matrix().translate(s.stand.x, s.stand.z).rotate(F);
  const desk = rr(-250, -18, 250, 18, 8);
  desk.transform(m);
  b.desks.addPath(desk);
  for (let i = 0; i < 3; i++) {
    const a = F + Math.PI / 2 + (i * 2 * Math.PI) / 3;
    b.legs.moveTo(s.stand.x, s.stand.z);
    b.legs.lineTo(s.stand.x + Math.cos(a) * 230, s.stand.z + Math.sin(a) * 230);
  }
}

/* ═══════════════════ FRONT (from the hall) and SECTION ═══════════════════ */

/** One player seen from the hall (front) or from the conductor's right
 *  (section), on a riser at its height. The body is drawn square to the
 *  viewer (front: facing the hall; section: in profile toward the
 *  conductor); the instrument follows the player's real facing (its local
 *  right and forward projected into the view). */
function elevSeat(b: Batch, s: Seat, view: 'front' | 'section', so: SeatOpts) {
  // Children are drawn from above only (E06, the lead ruling): never a
  // figure in elevation — SeatingView marks their area instead.
  if (s.kind === 'child') return;
  // Group 4: the drum kit from the side draws itself, its drummer included.
  if (bandElevWhole(b, s, view)) return;
  const o = uv(view, s.p);
  const g = o.v; // the floor (riser top) as screen v
  const standing = s.posture === 'standing' || s.kind === 'conductor';
  const k = s.kind;
  const front = view === 'front';
  const F = s.face * DEG;
  // The player's right (cos F, 0, sin F) and forward (sin F, 0, −cos F) along the view's u.
  const rightU = front ? Math.cos(F) : -Math.sin(F);
  const fwdU = front ? Math.sin(F) : Math.cos(F);
  /** A point `right` mm to the player's right, `fwd` ahead (u only). */
  const X = (right: number, fwd: number) => o.u + right * rightU + fwd * fwdU;
  /** …and `up` mm above the floor. */
  const Q = (right: number, fwd: number, up: number) => P(X(right, fwd), g - up);
  /** A local 3-D direction (right, up, forward) on screen, and its foreshortening. */
  const dirOf = (r: number, up: number, f: number) => {
    const du = r * rightU + f * fwdU;
    const dv = -up;
    const L = Math.hypot(du, dv) || 1;
    return { d: P(du / L, dv / L), k: L / (Math.hypot(r, up, f) || 1) };
  };
  /** The BODY seen in profile (figure pass 2026-10-15): a player turned side-on
   *  to this view — a singer facing a partner in the front elevation, anyone
   *  facing the audience in the section. It was keyed on the VIEW alone, so a
   *  side-on singer in the front elevation got a face-on torso, head and legs
   *  with the profile's single hanging hand centred on it — at the groin. */
  // (Lab art fix 2026-10-16: a classical group's players turned 60° — the
  // quartet's outer chairs — fell either side of 0.5 by rounding, one drawn
  // in profile and its mirror partner face-on; both now face-on.)
  const prof = Math.abs(rightU) < (so.classical ? 0.45 : 0.5);
  /** How square-on a face that points the player's way is to this view. */
  const faceOn = Math.max(0.3, front ? Math.abs(Math.cos(F)) : Math.abs(Math.sin(F)));
  const sh = standing ? 1450 : DIMS.seatedShoulder;
  const hipUp = standing ? 920 : DIMS.chairSeat + 40;
  // group 5: an instrument usually played seated, played standing (big-band trumpets), sits higher.
  const lift = standing && KIND[k].posture === 'seated' ? STAND_LIFT : 0;
  // The chair (a drummer's throne: a round seat on a post — group 5).
  if (k === 'drumkit') {
    addFig(b, 'seat', rr(o.u - 175, g - DIMS.chairSeat - 40, o.u + 175, g - DIMS.chairSeat + 20, 30));
    line(b.legs, P(o.u, g - DIMS.chairSeat), P(o.u, g - 120));
    line(b.legs, P(o.u, g - 120), P(o.u - 220, g));
    line(b.legs, P(o.u, g - 120), P(o.u + 220, g));
  } else if (!standing) {
    const w = !prof ? 210 : 230;
    addFig(b, 'seat', rr(o.u - w, g - DIMS.chairSeat - 30, o.u + w, g - DIMS.chairSeat + 10, 12));
    if (!prof) addFig(b, 'seat', rr(o.u - 172, g - 880, o.u + 172, g - DIMS.chairSeat - 20, 30));
    else addFig(b, 'seat', rr(X(0, -230) - 25, g - 900, X(0, -230) + 25, g - DIMS.chairSeat, 12));
    line(b.legs, P(o.u - w + 20, g - DIMS.chairSeat), P(o.u - w + 10, g));
    line(b.legs, P(o.u + w - 20, g - DIMS.chairSeat), P(o.u + w - 10, g));
  }
  // THE BODY (figure pass 2, 2026-10-15: the boxy masses were ovals and
  // boxes unioned — no waist, no belt, a rectangle in profile): the shared
  // figure's shaping (elevBody) — the shirt tucked at a belt, the trouser
  // pelvis, thigh/knee/calf/ankle, real shoes; the sleeves flow out of the
  // shirt's own shoulders (body.cap), one garment, no knob at the join.
  const body = elevBody(o.u, g, fwdU >= 0 ? 1 : -1, standing, prof, sh, hipUp);
  addFig(b, 'trousers', body.trousers);
  addFig(b, 'shoe', body.shoes);
  addFig(b, 'shoe', body.belt);
  addFig(b, 'shirt', body.shirt);
  // The arms are their own mass over the torso (unioned into it they melted
  // into one block, so the figure read as a box with no arms) — each grown
  // out of the shirt's shoulder.
  const fa = figureArms(
    (p) => {
      b.sleeves = Skia.Path.MakeFromOp(b.sleeves, p, PathOp.Union) ?? b.sleeves;
    },
    (p) => addFig(b, 'skin', p),
    body,
    (z) => {
      b.shoulders = Skia.Path.MakeFromOp(b.shoulders, z, PathOp.Union) ?? b.shoulders;
    },
    (f) => b.folds.addPath(f),
  );
  // The shoulder joints. In profile both lie over the body's mid-depth (the
  // player's right projected along u put the near arm in front of the chest).
  const shL = prof ? Q(0, 6, sh - 40) : Q(-200, 0, sh - 40);
  const shR = prof ? Q(0, 6, sh - 40) : Q(200, 0, sh - 40);
  // Figure pass 3: a necked string, keyed wind or brass player's arms and
  // hands are the hold's (ensembleHands.ts), solved once in the player's
  // frame and projected here — u and v as Q's, d toward the viewer (the hall
  // for the front, the conductor's right for the section); the kind's own
  // arm and hand calls below then draw nothing.
  const dR = front ? Math.sin(F) : Math.cos(F);
  const dF = front ? -Math.cos(F) : Math.sin(F);
  const VIEW: HandView = (q) => ({ u: X(q.x, q.z), v: g - q.y, d: q.x * dR + q.z * dF });
  const onView = (q: V3) => P(X(q.x, q.z), g - q.y);
  const hold = holdDraw(s, lift, so.bowedBass);
  const heldHands = hold ? heldArms(b, hold, { L: shL, R: shR }, VIEW, { x: dR, y: 0, z: dF }, fa.armTo, so.light) : [];
  const arm = hold ? () => undefined : fa.arm;
  const hand = hold ? (_c: P2) => undefined : (c: P2) => fa.hand(c, (q) => ellipse(q, 42, 48));
  /** A part that hides the head and hands behind it (a bell seen end-on). */
  let before: SkPath | null = null;
  switch (k) {
    case 'violin':
    case 'viola': {
      // (Lab art fix 2026-10-16: the instrument as the solid the hold poses —
      // ribs, the arched top rolled toward the E string, the neck and the
      // scroll — in place of a flat outline.)
      bowedSolid(b, (to, p) => to.addPath(p), k, onView, { x: dR, y: 0, z: dF }, null);
      const tail = Q(-60, 40, 1060);
      const { d, k: kf } = dirOf(-Math.sin(38 * DEG), 0.12, Math.cos(38 * DEG));
      const spec = BOWED[k];
      const nb = P(tail.u + d.u * bodyLen(spec) * kf, tail.v + d.v * bodyLen(spec) * kf);
      const sc = P(nb.u + d.u * neckLen(spec) * kf, nb.v + d.v * neckLen(spec) * kf);
      arm([shL, Q(-280, 220, 860), sc]);
      hand(sc);
      const hR = Q(240, 230, 980);
      arm([shR, Q(300, 60, 880), hR]);
      hand(hR);
      const br = P(tail.u + d.u * 150 * kf, tail.v + d.v * 150 * kf);
      // The bow from the frog in the right hand to its tip (the hold's).
      if (hold?.pts?.frog && hold.pts.tip) line(b.stick, onView(hold.pts.frog), onView(hold.pts.tip));
      else line(b.stick, hR, P(hR.u + (br.u - hR.u) * 2.4, hR.v + (br.v - hR.v) * 2.4));
      break;
    }
    case 'cello':
    case 'bass': {
      const spec = ensembleBowed(k);
      // (Figure pass 3: the hold's pose — the cello's back against the chest,
      // its neck past the left ear; the bass at the left front, leaning back.)
      // Lab art fix 2026-10-16: the instrument as a SOLID (bowedSolid) — the
      // bass a true 3/4 double bass with its flat back, sloping shoulders,
      // machine heads and its endpin on the floor, never a stretched outline.
      const C = BOWED_POSE[k];
      const tail = Q(C.tail.x, C.tail.z, C.tail.y);
      const { d, k: kf } = dirOf(C.d.x, C.d.y, C.d.z);
      bowedSolid(b, (to, p) => to.addPath(p), k, onView, { x: dR, y: 0, z: dF }, 0);
      // Seen from behind (its back toward the viewer) the bow is on the far
      // side of the body: painted before the instrument.
      const topAway = bowedFrameOf(k).n.x * dR + bowedFrameOf(k).n.z * dF < 0;
      const nb = P(tail.u + d.u * bodyLen(spec) * kf, tail.v + d.v * bodyLen(spec) * kf);
      const lh = P(nb.u + d.u * 120, nb.v + d.v * 120);
      arm([shL, P((shL.u + lh.u) / 2, (shL.v + lh.v) / 2 + 60), lh]);
      hand(lh);
      const hR = Q(330, 260, k === 'cello' ? 540 : 820);
      arm([shR, Q(330, 100, 760), hR]);
      hand(hR);
      // The bow (bowed: the hold's frog to its tip; a band's bass is plucked).
      if (hold?.pts?.frog && hold.pts.tip) line(topAway ? b.stickBack : b.stick, onView(hold.pts.frog), onView(hold.pts.tip));
      else if (!hold) line(b.stick, hR, Q(-380, 300, k === 'cello' ? 520 : 800));
      break;
    }
    case 'flute': {
      b.mat.silver.addPath(capsule(Q(-40, 120, 1180), Q(600, 160, 1190), 10));
      keywork((to, p) => to.addPath(p), b, Q(140, 130, 1182), Q(600, 160, 1190), 10, [0], 8);
      arm([shL, Q(-60, 200, 950), Q(40, 140, 1170)]);
      arm([shR, Q(330, 80, 920), Q(380, 160, 1180)]);
      hand(Q(40, 140, 1170));
      hand(Q(380, 160, 1180));
      break;
    }
    case 'oboe':
    case 'clarinet': {
      const top = Q(0, 120, 1150);
      const end = Q(0, 520, 640);
      b.mat.blackwood.addPath(capsule(top, end, 15));
      b.mat.blackwood.addPath(flare(P(top.u + (end.u - top.u) * 0.86, top.v + (end.v - top.v) * 0.86), end, 16, k === 'clarinet' ? 34 : 25));
      keywork((to, p) => to.addPath(p), b, top, end, 15, k === 'clarinet' ? [0.12, 0.5, 0.86] : [0.4, 0.75, 0.86], 7);
      const h1 = P(top.u + (end.u - top.u) * 0.25, top.v + (end.v - top.v) * 0.25);
      const h2 = P(top.u + (end.u - top.u) * 0.6, top.v + (end.v - top.v) * 0.6);
      arm([shL, Q(-150, 160, 900), h1]);
      arm([shR, Q(160, 200, 820), h2]);
      hand(h1);
      hand(h2);
      break;
    }
    case 'bassoon': {
      // (Figure pass 3: held clear of the chest, the wing joint ≈ 150 mm in front of it.)
      const boot = onView(WIND.bassoon.boot);
      const bell = onView(WIND.bassoon.bell);
      b.mat.maple.addPath(capsule(boot, bell, 32));
      b.mat.maple.addPath(rr(bell.u - 36, bell.v - 30, bell.u + 36, bell.v + 30, 14));
      b.mat.silver.addPath(capsule(Q(30, 130, 1160), onView(WIND.bassoon.bocal), 5));
      const h1 = P(boot.u + (bell.u - boot.u) * 0.55, boot.v + (bell.v - boot.v) * 0.55);
      const h2 = P(boot.u + (bell.u - boot.u) * 0.2, boot.v + (bell.v - boot.v) * 0.2);
      arm([shL, Q(-200, 120, 900), h1]);
      arm([shR, Q(240, 120, 760), h2]);
      hand(h1);
      hand(h2);
      break;
    }
    case 'horn': {
      const c = Q(220, 40, 820);
      b.mat.brass.addPath(ellipse(c, 170 * Math.max(0.5, faceOn) + 10, 175));
      b.holes.addPath(ellipse(c, 90 * Math.max(0.5, faceOn), 95));
      b.mat.brass.addPath(flare(P(c.u, c.v + 60), Q(260, -220, 760), 40, 150));
      arm([shR, Q(300, 0, 800), Q(260, -120, 760)]);
      arm([shL, Q(-80, 160, 860), Q(120, 80, 960)]);
      hand(Q(120, 80, 960));
      break;
    }
    case 'trumpet':
    case 'trombone': {
      const tb = k === 'trombone';
      // A trombone tipped up TBN_TILT_DEG about its mouthpiece (seating.ts);
      // a trumpet level. `up(f)`: the rise f mm along the horn.
      const tilt = tb ? (TBN_TILT_DEG * Math.PI) / 180 : 0;
      const up = (f: number) => (f - TBN_MOUTH_AHEAD) * Math.tan(tilt);
      const mouth = Q(tb ? -60 : 0, 110, 1150 + lift);
      const bellAt = Q(tb ? -80 : 0, tb ? 520 : 560, 1120 + lift + (tb ? up(520) : 0));
      const { d, k: kf } = dirOf(0, Math.sin(tilt), Math.cos(tilt));
      if (kf < 0.35) {
        // The bell toward the viewer, seen end-on.
        const R = tb ? 110 : 62;
        b.mat.brass.addPath(ellipse(bellAt, R, R));
        b.holes.addPath(ellipse(bellAt, R * 0.72, R * 0.72));
        // The bell is IN FRONT of the face (art pass 2026-10-10): the head and
        // the hands are painted last, so the bell's disc is cut out of them below.
        before = ellipse(bellAt, R, R);
        if (tb) {
          const sc = Q(-10, 900, 1080 + lift + up(900));
          before = Skia.Path.MakeFromOp(before, rr(sc.u - 62, sc.v - 16, sc.u + 62, sc.v + 16, 16), PathOp.Union) ?? before;
        }
        // The slide, also pointing at the viewer: its end crook seen end-on —
        // the two tubes (about 100 mm apart) joined by the bow, under the mouth.
        if (tb) {
          const sc = Q(-10, 900, 1080 + lift + up(900));
          b.mat.brass.addPath(rr(sc.u - 62, sc.v - 16, sc.u + 62, sc.v + 16, 16));
          b.holes.addPath(ellipse(P(sc.u - 48, sc.v), 7, 7));
          b.holes.addPath(ellipse(P(sc.u + 48, sc.v), 7, 7));
        }
      } else {
        const L = tb ? 900 : 470;
        // Along the horn: d is the tilted direction on screen (u and v).
        const along = (f: number, dv: number) => P(mouth.u + d.u * f * kf, mouth.v + d.v * f * kf + dv);
        b.mat.brass.addPath(capsule(mouth, along(L, 20), tb ? 16 : 18));
        b.mat.brass.addPath(flare(along(tb ? 200 : 300, 6), along(tb ? 420 : 470, 6), 20, tb ? 110 : 62));
        // The trumpet's three valve casings and their buttons (the right hand's fingertips are on them).
        if (!tb) {
          const lp = { x: 0, y: lift, z: 0 };
          for (const vz of TRUMPET.valves) {
            const c0 = h3.add(trumpetAxis(vz), lp);
            b.mat.brass.addPath(capsule(onView(h3.add(c0, { x: 0, y: -40, z: 0 })), onView(h3.add(c0, { x: 0, y: 44, z: 0 })), 12));
            b.mat.silver.addPath(capsule(onView(h3.add(c0, { x: 0, y: 44, z: 0 })), onView(h3.add(c0, { x: 0, y: TRUMPET.button - 4, z: 0 })), 3));
            b.mat.silver.addPath(ellipse(onView(h3.add(c0, { x: 0, y: TRUMPET.button, z: 0 })), 11, 4));
          }
        }
        // The slide's brace at second position, across its two tubes (the right hand's).
        if (tb) {
          const c0 = tromboneAxis(TROMBONE.brace);
          const lp = { x: 0, y: lift, z: 0 };
          b.mat.brass.addPath(capsule(onView(h3.add(c0, lp)), onView(h3.add(c0, { x: 100, y: lift, z: 0 })), 8));
        }
      }
      // The hands ride the tilted horn: the left at the bell brace, the right on the slide.
      const hL = Q(-30, 280, 1130 + lift + (tb ? up(280) : 0));
      const hR = Q(30, tb ? 560 : 280, 1110 + lift + (tb ? up(560) : 0));
      arm([shL, Q(-170, 150, 1000 + lift), hL]);
      arm([shR, Q(170, 150, 980 + lift), hR]);
      hand(hL);
      hand(hR);
      break;
    }
    case 'tuba': {
      if (V2_BUILD) {
        // (Ensembles3) THE TUBA AS IT IS PLAYED, the new pictures: the body upright in the lap below the chin (its
        // top at the valves, ≈ 1.1 m), the bell rising from it past the player's LEFT shoulder, beside and behind
        // the head, its mouth above the head round the sound point (0, 120 ahead, 1450 up — unchanged); the
        // mouthpiece at the lips. The bell is painted behind the person when it lies farther than the head (from
        // the front and the player's right), in front of it when nearer (from the player's left).
        // (the bell's throat rises just behind the left shoulder, 150 mm left and 100 mm back, its mouth over the
        // head: from the hall it stands beside and behind the head even with the player turned on the arc)
        const depthOf = (right: number, fwd: number) => right * dR + fwd * dF;
        const bellBehind = depthOf(-150, -100) < depthOf(0, 15);
        const bellInto = bellBehind && BEHIND ? BEHIND : b;
        const across = (r: number) => r * Math.abs(rightU) + r * 0.72 * Math.abs(fwdU);
        b.mat.brass.addPath(ellipse(Q(-20, 150, 850), across(180), 230));
        // the tube from the body's top back to the bell's throat (behind the shoulder with the bell)
        b.mat.brass.addPath(capsule(Q(-95, 140, 1030), Q(-125, 70, 1070), 44));
        bellInto.mat.brass.addPath(capsule(Q(-125, 70, 1070), Q(-150, -100, 1110), 46));
        // the bell: a throat widening fast toward the mouth (r ∝ t³), the mouth's rim seen edge-on
        const a0 = Q(-150, -100, 1100);
        const a1 = Q(-60, -30, 1460);
        const L0 = Math.hypot(a1.u - a0.u, a1.v - a0.v) || 1;
        const n0 = P(-(a1.v - a0.v) / L0, (a1.u - a0.u) / L0);
        const rA = 46;
        const rB = 205;
        const side = (s: number) => Array.from({ length: 13 }, (_, i) => {
          const t = i / 12;
          const r = rA + (rB - rA) * t * t * t;
          return P(a0.u + (a1.u - a0.u) * t + n0.u * r * s, a0.v + (a1.v - a0.v) * t + n0.v * r * s);
        });
        bellInto.mat.brass.addPath(poly([...side(1), ...side(-1).reverse()]));
        bellInto.mat.brass.addPath(capsule(P(a1.u - n0.u * rB, a1.v - n0.v * rB), P(a1.u + n0.u * rB, a1.v + n0.v * rB), 10));
        // the leadpipe and the mouthpiece at the lips
        b.mat.brass.addPath(capsule(Q(70, 175, 1075), Q(22, 150, 1148), 9));
        b.mat.silver.addPath(capsule(Q(22, 150, 1148), Q(TUBA_MOUTH.x, TUBA_MOUTH.z, TUBA_MOUTH.y), 8));
        break;
      }
      b.mat.brass.addPath(ellipse(Q(0, 120, 900), 190, 300));
      b.mat.brass.addPath(flare(Q(40, 120, 1100), Q(70, 120, 1500), 70, 215));
      arm([shL, Q(-220, 120, 860), Q(-120, 200, 1000)]);
      arm([shR, Q(230, 120, 860), Q(140, 200, 1060)]);
      hand(Q(-120, 200, 1000));
      hand(Q(140, 200, 1060));
      break;
    }
    case 'harp': {
      const base = Q(60, 300, 60);
      const top = Q(150, -20, 1780);
      const col = Q(-300, 460, 60);
      const colTop = P(col.u, g - 1780);
      b.mat.harpGold.addPath(taper(base, top, 110, 50));
      b.mat.harpGold.addPath(capsule(col, colTop, 34));
      b.mat.harpGold.addPath(capsule(colTop, top, 30));
      for (let i = 1; i < 10; i++) {
        const t = i / 10;
        line(b.hair, P(base.u + (top.u - base.u) * t, base.v + (top.v - base.v) * t), P(colTop.u + (top.u - colTop.u) * t, colTop.v + (top.v - colTop.v) * t));
      }
      arm([shL, Q(-200, 200, 950), Q(-100, 300, 1100)]);
      arm([shR, Q(220, 160, 900), Q(80, 260, 1000)]);
      hand(Q(-100, 300, 1100));
      hand(Q(80, 260, 1000));
      break;
    }
    case 'piano': {
      // The grand in elevation (art pass 2026-10-10), every part projected
      // from its real place (GRAND_OUTLINE, a = ahead of the keys' front at
      // 330 mm before the player): the rim 640–1000 mm high (an extruded
      // outline is a band in any elevation), the lid on full stick about the
      // spine, its prop, three legs on casters (two under the cheeks, one
      // under the tail), the pedal lyre with three pedals, the key slip.
      // How far the piano lies toward the viewer from its player (+1: we see
      // the tail end, the player behind it; −1: we see the keys, the player in front).
      const toward = front ? -Math.cos(F) : Math.sin(F);
      const RIM0 = 640;
      const RIM1 = 1000;
      const A0 = 330;
      const us = GRAND_OUTLINE.map(([x, a]) => X(x, A0 + a));
      const u0 = Math.min(...us);
      const u1 = Math.max(...us);
      b.mat.piano.addPath(rr(u0, g - RIM1, u1, g - RIM0, 14));
      // The lid: the outline (behind the fallboard) turned up about the spine.
      const c = Math.cos(GRAND_LID_DEG * DEG);
      const sl = Math.sin(GRAND_LID_DEG * DEG);
      const lidPts = GRAND_OUTLINE.map(([x, a]) => {
        const d = x + GRAND.W / 2;
        return Q(-GRAND.W / 2 + d * c, A0 + Math.max(a, 250), RIM1 + 20 + d * sl);
      });
      // The lid is a 30 mm slab: its outline swept through its thickness (so
      // seen end-on, from the tail or the keys, it still reads as a board).
      const th = { r: -30 * sl, up: 30 * c };
      const o0 = Q(0, 0, 0);
      const o1 = Q(th.r, 0, th.up);
      const T = P(o1.u - o0.u, o1.v - o0.v);
      const lidUnder = poly(lidPts);
      let lid = Skia.Path.MakeFromOp(lidUnder, poly(lidPts.map((q) => P(q.u + T.u, q.v + T.v))), PathOp.Union) ?? lidUnder;
      for (let i = 0; i < lidPts.length; i++) {
        const a = lidPts[i];
        const z = lidPts[(i + 1) % lidPts.length];
        lid = Skia.Path.MakeFromOp(lid, poly([a, z, P(z.u + T.u, z.v + T.v), P(a.u + T.u, a.v + T.v)]), PathOp.Union) ?? lid;
      }
      b.mat.piano.addPath(asWinding(lid));
      // The prop: from the bentside rim up to the lid's underside.
      const propA = GRAND.L * 0.5;
      const propD = 1000;
      line(b.stick, Q(GRAND.W * 0.24, A0 + propA, RIM1), Q(-GRAND.W / 2 + propD * c, A0 + propA, RIM1 + propD * sl));
      // The legs (a tapered column each, a caster under it).
      for (const [x, a] of [
        [-GRAND.W / 2 + 90, 120],
        [GRAND.W / 2 - 90, 120],
        [-GRAND.W * 0.22, GRAND.L * 0.86],
      ] as const) {
        const q = X(x, A0 + a);
        b.mat.piano.addPath(poly([P(q - 60, g - RIM0), P(q + 60, g - RIM0), P(q + 42, g - 90), P(q - 42, g - 90)]));
        b.mat.brass.addPath(rr(q - 46, g - 100, q + 46, g - 70, 6));
        b.mat.steel.addPath(ellipse(P(q, g - 36), 36, 36));
      }
      // The pedal lyre under the middle of the keybed, its pedals toward the player.
      const ly = X(0, A0 + 230);
      b.mat.piano.addPath(rr(ly - 70, g - RIM0, ly + 70, g - 560, 10));
      b.mat.piano.addPath(poly([P(ly - 60, g - 560), P(ly + 60, g - 560), P(ly + 30, g - 130), P(ly - 30, g - 130)]));
      b.mat.piano.addPath(rr(ly - 110, g - 150, ly + 110, g - 60, 12));
      for (const x of [-60, 0, 60]) b.mat.brass.addPath(capsule(Q(x, 230, 95), Q(x, 130, 80), 14));
      // The key slip and the key fronts along the front edge (seen where the view shows it).
      if (toward < -0.3) {
        const k0 = X(-612, A0);
        const k1 = X(612, A0);
        b.mat.ivory.addPath(rr(Math.min(k0, k1), g - 745, Math.max(k0, k1), g - 715, 3));
      }
      arm([shL, Q(-120, 120, 800), Q(-170, 360, 760)]);
      arm([shR, Q(120, 120, 800), Q(170, 360, 760)]);
      // (Seen from the tail, the hands are behind the case: not drawn over it.)
      if (toward < 0.3) {
        hand(Q(-170, 360, 760));
        hand(Q(170, 360, 760));
      }
      break;
    }
    case 'celesta': {
      // A celesta: a cabinet like a small upright, 1000 wide × 480 deep ×
      // 1080 high (drawing default for the 5-octave class), the keyboard
      // shelf at 720 mm toward the player, two front legs and a pedal.
      const us = [X(-500, 330), X(500, 330), X(-500, 810), X(500, 810)];
      const u0 = Math.min(...us);
      const u1 = Math.max(...us);
      b.mat.piano.addPath(rr(u0, g - 1080, u1, g - 680, 16));
      const back = [X(-500, 480), X(500, 480), X(-500, 810), X(500, 810)];
      b.mat.piano.addPath(rr(Math.min(...back), g - 680, Math.max(...back), g - 140, 10));
      const kq = [X(-430, 330), X(430, 330), X(-430, 480), X(430, 480)];
      b.mat.ivory.addPath(rr(Math.min(...kq), g - 735, Math.max(...kq), g - 705, 3));
      for (const x of [-440, 440]) {
        const q = X(x, 360);
        b.mat.piano.addPath(poly([P(q - 40, g - 680), P(q + 40, g - 680), P(q + 30, g - 40), P(q - 30, g - 40)]));
      }
      b.mat.brass.addPath(capsule(Q(0, 470, 90), Q(0, 380, 80), 14));
      arm([shL, Q(-120, 120, 800), Q(-150, 360, 750)]);
      arm([shR, Q(120, 120, 800), Q(150, 360, 750)]);
      hand(Q(-150, 360, 750));
      hand(Q(150, 360, 750));
      break;
    }
    case 'timpani': {
      TIMP.forEach((dr, i) => {
        const c = toPlan(s, Math.sin(dr.a * DEG) * 720, -Math.cos(dr.a * DEG) * 720);
        const at = uv(view, { x: c.u, y: s.p.y, z: c.v });
        b.extra.push({ key: `tp:${s.id}:${i}:${view}`, el: <Group key={`tp:${s.id}:${i}:${view}`} transform={[{ translateX: at.u }]}><TimpanoSide R={dr.d / 2} headY={g - 820} floorY={g} /></Group>, foot: rr(at.u - dr.d / 2 - 20, g - 840, at.u + dr.d / 2 + 20, g, 10) });
      });
      arm([shL, Q(-260, 60, 1150), Q(-200, 380, 1000)]);
      arm([shR, Q(260, 60, 1150), Q(200, 380, 1000)]);
      hand(Q(-200, 380, 1000));
      hand(Q(200, 380, 1000));
      break;
    }
    case 'percussion': {
      if (!/\.2$/.test(s.id)) {
        // A concert bass drum on its stand (BassDrumElev): its axis is the
        // player's left–right, so side-on to a view where that runs along u.
        const c = Q(0, BASS_DRUM_STATION.ahead, 0);
        b.extra.push({ key: `bd:${s.id}:${view}`, el: <BassDrumElev key={`bd:${s.id}:${view}`} cu={c.u} floorV={g} a={rightU} />, foot: rr(c.u - (BD.R * Math.sqrt(Math.max(0, 1 - rightU * rightU)) + (BD.D / 2) * Math.abs(rightU) + 30), g - BD.cy - BD.R - 30, c.u + (BD.R * Math.sqrt(Math.max(0, 1 - rightU * rightU)) + (BD.D / 2) * Math.abs(rightU) + 30), g, 10) });
      } else {
        // The concert snare (14 × 6½ in) on its stand, its batter head at
        // 820 mm; an 18 in suspended cymbal on a straight stand at 1150 mm.
        const sn = X(-120, 480);
        const top = g - 820;
        const D = CONCERT_SNARE_14x65.depth.mm;
        b.extra.push({ key: `sn:${s.id}:${view}`, el: <Group key={`sn:${s.id}:${view}`}><SnareStandSide cx={sn} basketY={top + D + 14} hoopR={CONCERT_SNARE_14x65.d.mm / 2} floorY={g} armsDeg={[20, 160, 270]} /><Group transform={[{ translateX: sn }, { translateY: top }]}><DrumExterior spec={CONCERT_SNARE_14x65} /></Group></Group>, foot: rr(sn - CONCERT_SNARE_14x65.d.mm / 2 - 20, top - 20, sn + CONCERT_SNARE_14x65.d.mm / 2 + 20, g, 10) });
        const cy = Q(420, 420, 1150);
        line(b.legs, P(cy.u, cy.v + 30), P(cy.u, g - 120));
        line(b.legs, P(cy.u, g - 120), P(cy.u - 220, g));
        line(b.legs, P(cy.u, g - 120), P(cy.u + 220, g));
        b.extra.push({ key: `scy:${s.id}:${view}`, el: <CymbalSide key={`scy:${s.id}:${view}`} cx={cy.u} cy={cy.v} d={18 * IN} tiltDeg={0} />, foot: rr(cy.u - 9 * IN, cy.v - 40, cy.u + 9 * IN, cy.v + 40, 10) });
      }
      arm([shL, Q(-220, 60, 1100), Q(-140, 330, 950)]);
      arm([shR, Q(220, 60, 1100), Q(80, 330, 950)]);
      hand(Q(-140, 330, 950));
      hand(Q(80, 330, 950));
      break;
    }
    /* ── group 5 (sections) ── */
    case 'sax':
    case 'bariSax': {
      // The neck from the mouth, the body down the player's right to the
      // bow, the bell turned up and forward (the baritone's bow near the floor).
      const big = k === 'bariSax';
      const mouth = Q(0, 110, 1140 + lift);
      const top = Q(30, 170, (big ? 1090 : 1060) + lift);
      const bow = Q(big ? 150 : 120, big ? 240 : 210, (big ? 270 : 560) + lift);
      b.mat.silver.addPath(capsule(mouth, top, 9));
      b.mat.brass.addPath(taper(top, bow, big ? 34 : 22, big ? 56 : 36));
      b.mat.brass.addPath(ellipse(bow, big ? 62 : 42, big ? 52 : 36));
      // The bell (art pass 2026-10-10: the flare ended in a flat edge and read
      // as a yellow triangle): alto bell Ø 120 mm, baritone Ø 230, opening up
      // and forward; its rim drawn as the ellipse its circle makes in this view.
      const bl = { r: big ? 230 : 190, f: big ? 330 : 300, up: (big ? 640 : 780) + lift };
      const bw = { r: big ? 150 : 120, f: big ? 240 : 210, up: (big ? 270 : 560) + lift };
      const bellEnd = Q(bl.r, bl.f, bl.up);
      const RB = big ? 115 : 60;
      b.mat.brass.addPath(flare(bow, bellEnd, big ? 50 : 34, RB));
      {
        const ax = { r: bl.r - bw.r, f: bl.f - bw.f, up: bl.up - bw.up };
        const L3 = Math.hypot(ax.r, ax.f, ax.up) || 1;
        const toward = front ? ax.r * Math.sin(F) - ax.f * Math.cos(F) : ax.r * Math.cos(F) + ax.f * Math.sin(F);
        const du = ax.r * rightU + ax.f * fwdU;
        const ang = Math.atan2(-ax.up, du);
        const minor = Math.max(8, (RB * Math.abs(toward)) / L3 + RB * 0.18);
        const rim = Skia.PathBuilder.Make();
        rim.addOval(Skia.XYWHRect(-minor, -RB, minor * 2, RB * 2), false, 1);
        const hole = Skia.PathBuilder.Make();
        hole.addOval(Skia.XYWHRect(-minor * 0.78, -RB * 0.84, minor * 1.56, RB * 1.68), false, 1);
        const m = Skia.Matrix().translate(bellEnd.u, bellEnd.v).rotate(ang);
        rim.transform(m);
        hole.transform(m);
        b.mat.brass.addPath(rim.build());
        b.holes.addPath(hole.build());
      }
      if (big) b.mat.brass.addPath(ellipse(Q(-20, 150, 1180 + lift), 50, 44));
      for (const t of [0.3, 0.45, 0.6, 0.75]) b.mat.silver.addPath(ellipse(P(top.u + (bow.u - top.u) * t, top.v + (bow.v - top.v) * t), 11, 11));
      const h1 = P(top.u + (bow.u - top.u) * 0.22, top.v + (bow.v - top.v) * 0.22);
      const h2 = P(top.u + (bow.u - top.u) * 0.62, top.v + (bow.v - top.v) * 0.62);
      arm([shL, Q(-160, 150, 950 + lift), h1]);
      arm([shR, Q(260, 100, 820 + lift), h2]);
      hand(h1);
      hand(h2);
      break;
    }
    case 'guitar': {
      // The guitar on the lap, the neck rising to the left; the amp on the
      // floor at the player's right, its speaker toward the player's front.
      b.mat.varnish.addPath(ellipse(Q(60, 170, 700), 190 * faceOn, 210));
      b.mat.ebony.addPath(capsule(Q(-100, 180, 760), Q(-560, 170, 930), 18));
      arm([shL, Q(-300, 160, 820), Q(-440, 175, 880)]);
      arm([shR, Q(240, 120, 800), Q(90, 180, 700)]);
      hand(Q(-440, 175, 880));
      hand(Q(90, 180, 700));
      const us = [X(190, 335), X(750, 335), X(190, 605), X(750, 605)];
      const u0 = Math.min(...us);
      const u1 = Math.max(...us);
      b.mat.piano.addPath(rr(u0, g - 540, u1, g - 10, 24));
      if (Math.abs(fwdU) < 0.6) b.holes.addPath(ellipse(Q(470, 605, 300), 130 * Math.max(0.35, Math.abs(rightU)), 130));
      line(b.legs, Q(60, 170, 600), Q(240, 335, 120));
      break;
    }
    // The drum kit (one kind for groups 4 and 5) is drawn by BandArt.tsx
    // (the switch's default): Lab 1's kit from the hall, KitSide in section.
    case 'marimba':
    case 'vibraphone': {
      // The keyboard along the player's right–left, the bars at their own
      // height (Lab 2's ROWS); the resonators hang under them, longest at the
      // low end (the player's left); a frame end and wheels at each end.
      const row = k === 'marimba' ? ROWS.marimba43 : ROWS.vibe;
      const L = row.Lframe.mm;
      const hb = row.hBars.mm;
      const us = [X(-L / 2, 220), X(L / 2, 220), X(-L / 2, 220 + row.Dlow.mm), X(L / 2, 220 + row.Dhigh.mm)];
      const u0 = Math.min(...us);
      const u1 = Math.max(...us);
      (k === 'marimba' ? b.mat.varnish : b.mat.silver).addPath(rr(u0, g - hb - 26, u1, g - hb + 14, 10));
      if (Math.abs(rightU) > 0.35) {
        const n = 14;
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1);
          const x = -L / 2 + 70 + t * (L - 140);
          const u = X(x, 220 + (row.Dlow.mm + (row.Dhigh.mm - row.Dlow.mm) * t) * 0.45);
          const len = (k === 'marimba' ? 720 : 520) * Math.pow(1 - t, 0.8) + 140;
          (k === 'marimba' ? b.mat.steel : b.mat.brass).addPath(rr(u - 20, g - hb + 14, u + 20, g - hb + 14 + len, 8));
        }
      } else b.mat.steel.addPath(rr(u0 + 40, g - hb + 14, u1 - 40, g - hb + 120, 10));
      for (const sx of [-1, 1]) {
        const u = X(sx * (L / 2 - 50), 220 + (sx < 0 ? row.Dlow.mm : row.Dhigh.mm) / 2);
        line(b.legs, P(u, g - hb + 14), P(u, g - 40));
        addFig(b, 'shoe', ellipse(P(u, g - 30), 34, 30));
      }
      if (k === 'vibraphone') line(b.legs, Q(-250, 260, 120), Q(250, 260, 120));
      const hy = hb + 140;
      arm([shL, Q(-240, 120, 1150), Q(-220, 300, hy)]);
      arm([shR, Q(240, 120, 1150), Q(220, 300, hy)]);
      hand(Q(-220, 300, hy));
      hand(Q(220, 300, hy));
      for (const sx of [-1, 1]) {
        line(b.stick, Q(sx * 220, 300, hy), Q(sx * 300, 460, hb + 30));
        b.holes.addPath(ellipse(Q(sx * 300, 460, hb + 30), 24, 24));
      }
      break;
    }
    case 'congas': {
      // A conga and a tumba, 30 in tall (M04a), the heads under the hands.
      const H = CONGA_DIMS.height.mm;
      for (const [x, d] of [
        [-170, CONGA_DIMS.congaD.mm],
        [170, CONGA_DIMS.tumbaD.mm],
      ] as const) {
        const R = d / 2;
        const u = X(x, 380);
        b.mat.varnish.addPath(poly([P(u - R, g - H), P(u + R, g - H), P(u + R * 1.1, g - H * 0.6), P(u + R * 0.8, g), P(u - R * 0.8, g), P(u - R * 1.1, g - H * 0.6)]));
        b.mat.steel.addPath(rr(u - R - 8, g - H - 14, u + R + 8, g - H + 10, 6));
        b.mat.hide.addPath(ellipse(P(u, g - H - 6), R, 14));
      }
      arm([shL, Q(-230, 160, 1000), Q(-170, 330, H + 60)]);
      arm([shR, Q(230, 160, 1000), Q(170, 330, H + 60)]);
      hand(Q(-170, 330, H + 60));
      hand(Q(170, 330, H + 60));
      break;
    }
    case 'perctable': {
      // A padded table of small percussion; a cymbal on its stand at the right.
      const us = [X(-450, 200), X(450, 200), X(-450, 650), X(450, 650)];
      const u0 = Math.min(...us);
      const u1 = Math.max(...us);
      b.mat.chair.addPath(rr(u0, g - 880, u1, g - 840, 10));
      line(b.legs, P(u0 + 40, g - 840), P(u0 + 40, g));
      line(b.legs, P(u1 - 40, g - 840), P(u1 - 40, g));
      b.mat.varnish.addPath(ellipse(Q(-250, 440, 905), 125, 26));
      b.mat.maple.addPath(capsule(Q(40, 540, 900), Q(170, 490, 915), 26));
      const tri = Q(270, 330, 1020);
      line(b.hair, P(tri.u - 75, tri.v + 130), P(tri.u + 75, tri.v + 130));
      line(b.hair, P(tri.u - 75, tri.v + 130), P(tri.u, tri.v));
      line(b.hair, P(tri.u + 75, tri.v + 130), P(tri.u, tri.v));
      const cy = Q(650, 380, 1150);
      b.mat.brass.addPath(ellipse(cy, 229, 12));
      line(b.legs, cy, P(cy.u, g));
      arm([shL, Q(-220, 160, 1060), Q(-160, 330, 940)]);
      arm([shR, Q(220, 160, 1060), Q(140, 330, 940)]);
      hand(Q(-160, 330, 940));
      hand(Q(140, 330, 940));
      break;
    }
    /* ── group 2 (voices; group 4's lead vocal is the same `singer`) ── */
    case 'singer': {
      // Hands free, the arms hanging relaxed at the sides (group 2): the upper
      // arm ≈ 310 mm to an elbow at the waist, the forearm ≈ 255 mm to the
      // wrist at the hip, the hand's fingertips at mid-thigh.
      if (prof) {
        // In profile the near arm hangs over the side of the body, the elbow
        // a touch behind the shoulder, the wrist a touch ahead; the back of
        // the relaxed hand toward the viewer, fingers down beside the thigh
        // (never at the groin: it stays on the body's side line).
        const w = Q(0, 16, 850);
        fa.armTo(shR, Q(0, -12, 1100), w);
        addFig(b, 'skin', handShape({ wrist: w, dir: Math.PI / 2, kind: 'rest' }, Math.atan2(w.v - Q(0, -12, 1100).v, w.u - Q(0, -12, 1100).u)).path);
      } else {
        // From in front the hanging hand is seen from its thumb side: the
        // fingers curled softly toward the thigh, the thumb along the index.
        for (const side of [-1, 1]) {
          const root = side < 0 ? shL : shR;
          const out = Math.sign(root.u - o.u) || side;
          const e = P(root.u + out * 24, g - 1100);
          const w = P(root.u + out * 34, g - 848);
          fa.armTo(root, e, w);
          const h = handShape({ wrist: w, dir: Math.PI / 2, kind: 'keys' }, Math.atan2(w.v - e.v, w.u - e.u)).path;
          // 'keys' curls its fingers toward −u when it points down: mirrored
          // for a hand on the figure's −u side, so both curl toward the body.
          if (out < 0) h.transform(Skia.Matrix().translate(w.u, 0).scale(-1, 1).translate(-w.u, 0));
          addFig(b, 'skin', h);
        }
      }
      break;
    }
    case 'chorister': {
      // A music folder held open in front of the chest (group 2).
      arm([shL, Q(-215, 60, 1120), Q(-150, 250, 1220)]);
      arm([shR, Q(215, 60, 1120), Q(150, 250, 1220)]);
      if (Math.abs(rightU) > 0.3) b.mat.ebony.addPath(poly([Q(-175, 255, 1160), Q(175, 255, 1160), Q(175, 300, 1390), Q(-175, 300, 1390)]));
      else b.mat.ebony.addPath(capsule(Q(0, 250, 1160), Q(0, 310, 1390), 14));
      hand(Q(-150, 250, 1220));
      hand(Q(150, 250, 1220));
      break;
    }
    case 'conductor': {
      arm([shL, Q(-330, 120, 1350), Q(-380, 260, 1560)]);
      arm([shR, Q(330, 120, 1350), Q(360, 260, 1600)]);
      hand(Q(-380, 260, 1560));
      hand(Q(360, 260, 1600));
      line(b.stick, Q(360, 260, 1600), Q(470, 520, 1900));
      break;
    }
    default:
      if (isHeldAcoustic(k)) {
        // (2026-11-26) the seated acoustic guitar or the mandolin at true size: its top toward the viewer, its back,
        // or edge-on (square to the view); the old figure's arm and hand calls stay BandArt's (scratch drawing)
        const key = `held:${s.id}:${view}`;
        const mode = Math.abs(rightU) > 0.35 ? (dF > 0 ? 'face' : 'back') : 'edge';
        const art = heldArt(k, heldMapElev(k, o, g, rightU, fwdU), mode, key);
        b.extra.push({ key, el: art.el, foot: art.foot });
        bandElevInstrument(newBatch(), s, view, { ...BAND_TOOLS, Q, X, arm, hand, shL, shR, g, o, front, rightU, fwdU });
        break;
      }
      // Group 4: the band players' instruments (BandArt.tsx).
      if (BAND_KINDS.has(k)) bandElevInstrument(b, s, view, { ...BAND_TOOLS, Q, X, arm, hand, shL, shR, g, o, front, rightU, fwdU });
  }
  const headC = P(o.u, g - ((standing ? DIMS.standingHead : DIMS.seatedHead) - 113));
  // The neck ends at the collar (figure review 2026-10-08: drawn over the
  // shirt down to below the shoulder line, it read as a stretched neck).
  // …and the neck ends just inside the lowered shoulder line (pass 2026-10-15).
  const NECK_V = g - sh - 8;
  // …and goes INTO the collar: the head's silhouette stops at the shirt.
  const head = intoCollar(!prof ? headFront(pt(headC.u, headC.v), 104, NECK_V) : headProfile(pt(headC.u, headC.v), 104, NECK_V, fwdU >= 0 ? 1 : -1), body.torso);
  addFig(b, 'skin', head.fill);
  // The hair over the head (never over a hand held in front of the face).
  let hair = !prof ? hairFront(headC, dF > -0.2) : hairProfile(headC, fwdU >= 0 ? 1 : -1);
  for (const hp of heldHands) hair = cut(hair, hp.path, PathOp.Difference);
  if (before) hair = cut(hair, before, PathOp.Difference);
  b.mat[hairOf(s)].addPath(asWinding(hair));
  // A posed hand in front of the face (a trumpet's, a bass player's left
  // hand): the skin is one mass, so the hand reads by its own outline there —
  // its inner lines and nails stay off the face.
  for (const hp of heldHands) {
    const over = Skia.Path.MakeFromOp(hp.path, head.fill, PathOp.Intersect);
    if (over && over.getBounds().width > 0) {
      b.handLines.addPath(over);
      continue;
    }
    if (hp.lines) b.handLines.addPath(hp.lines);
    if (hp.nails) b.nails.addPath(hp.nails);
  }
  if (before) {
    b.fig.skin = Skia.Path.MakeFromOp(b.fig.skin, before, PathOp.Difference) ?? b.fig.skin;
    // (The posed hands' lines and nails behind the bell go with them.)
    b.handLines = Skia.Path.MakeFromOp(b.handLines, before, PathOp.Difference) ?? b.handLines;
    b.nails = Skia.Path.MakeFromOp(b.nails, before, PathOp.Difference) ?? b.nails;
  }
}

function elevStand(b: Batch, s: Seat, view: 'front' | 'section') {
  if (!s.stand) return;
  const o = uv(view, s.stand);
  const g = o.v;
  if (view === 'front') b.desks.addPath(rr(o.u - 250, g - 1180, o.u + 250, g - 1060, 8));
  else b.desks.addPath(poly([P(o.u - 30, g - 1200), P(o.u + 30, g - 1200), P(o.u + 60, g - 1040), P(o.u, g - 1040)]));
  line(b.legs, P(o.u, g - 1060), P(o.u, g - 120));
  line(b.legs, P(o.u, g - 120), P(o.u - 200, g));
  line(b.legs, P(o.u, g - 120), P(o.u + 200, g));
}

/* ═══════════════════ painting a batch ═══════════════════ */
/** The shirts' and sleeves' common bounds in a batch (FigureMass `box`). */
function garmentBox(b: Batch): GarmentBox {
  const r = Skia.Path.MakeFromOp(b.fig.shirt, b.sleeves, PathOp.Union)?.getBounds() ?? b.fig.shirt.getBounds();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
}
function PaintBatch({ b }: { b: Batch }) {
  const box = useMemo(() => garmentBox(b), [b]);
  return (
    <Group>
      <Path path={b.legs} style="stroke" strokeWidth={16} strokeCap="round" color="#0b0c0f" />
      <Path path={b.legs} style="stroke" strokeWidth={10} strokeCap="round" color="#4d515b" />
      <FigureMass path={b.fig.seat} tone="seat" />
      <Path path={b.desks}>
        <LinearGradient start={vec(-6000, -8000)} end={vec(6000, 2000)} colors={['#4a4e57', '#2a2c32', '#16171b']} />
      </Path>
      <Path path={b.desks} style="stroke" strokeWidth={4} color="#70747f" opacity={0.8} />
      <FigureMass path={b.fig.trousers} tone="trousers" />
      <FigureMass path={b.fig.shoe} tone="shoe" />
      {/* One cloth in one light: the shirt bodies and the sleeves shaded across
          the same bounds; where a sleeve leaves its shirt (b.shoulders) its edge
          is only a soft fold, no rim (owner 2026-10-15: no plugged-in limbs). */}
      <FigureMass path={b.fig.shirt} tone="shirt" box={box} />
      <FigureMass path={b.sleeves} tone="shirt" box={box} soft={b.shoulders} />
      <Group clip={b.fig.shirt}>
        <Path path={b.creases} style="stroke" strokeWidth={3.5} strokeCap="round" color={FIGURE_TONES.shirt.edge} opacity={0.3} />
      </Group>
      <Group clip={b.sleeves}>
        <Path path={b.folds} style="stroke" strokeWidth={3.2} strokeCap="round" color={FIGURE_TONES.shirt.edge} opacity={0.42} />
      </Group>
      {/* Figure pass 3: the posed hands' parts beyond what they hold (a thumb
          behind a neck), under the instruments. */}
      <FigureMass path={b.skinBack} tone="skin" contour={2.6} />
      <Path path={b.stickBack} style="stroke" strokeWidth={12} strokeCap="round" color="#3a2010" />
      {(Object.keys(MATS) as MatId[]).map((m) => (m === 'riser' || isHair(m) ? null : <Mass key={m} path={b.mat[m]} mat={m} />))}
      <Path path={b.holes} color="#0a0705" opacity={0.85} />
      <Path path={b.stick} style="stroke" strokeWidth={12} strokeCap="round" color="#3a2010" />
      <Path path={b.hair} style="stroke" strokeWidth={5} strokeCap="round" color="#efe6cc" opacity={0.9} />
      {b.extra.map((e) => e.el)}
      <FigureHead fill={b.fig.skin} />
      {HAIR_MATS.map((m) => (
        <Mass key={m} path={b.mat[m]} mat={m} contour={2.2} />
      ))}
      {/* The posed hands' digits read apart; their nails (a hint at this size). */}
      <Path path={b.handLines} style="stroke" strokeWidth={3} strokeCap="round" color={FIGURE_SKIN.edge} opacity={0.7} />
      <Nails path={b.nails} />
    </Group>
  );
}

/* ═══════════════════ the stage under the players ═══════════════════ */
function stageFloor(s: Seating): SkPath {
  const st = s.stage;
  return rr(st.x0, st.z0, st.x1, st.z1, 260);
}
function risersPlan(s: Seating): SkPath {
  const p = Skia.PathBuilder.Make();
  for (const r of s.risers) p.addPath(rr(r.x0, r.z0, r.x1, r.z1, 40));
  return p.build();
}

/**
 * WHAT EACH PLAYER OCCUPIES in a view (lab art fix 2026-10-16): the drawn
 * parts of one seat (its figure, chair, stand, instrument; thin strokes as
 * their stroked outlines; the timpani's and drums' own outlines), so the
 * labels keep off the real drawing and a leader never runs through another
 * section's player (the old test was a 360 mm disc or a box per player).
 * `near`: larger = nearer the viewer (an elevation's occlusion order).
 */
export type SeatShape = { id: string; section: string; near: number; bounds: SkRect; parts: { p: SkPath; b: SkRect }[] };

/** The seatings drawn with depth separation and real-shape label rules
 *  (Lab 5's classical groups: the quartet, the string sections, the mixed
 *  chamber group, the orchestra). */
export const isClassical = (s: Seating) => /^(orch|strings|chamber|quartet)\./.test(s.id);

function shapeOf(sb: Batch, id: string, section: string, near: number): SeatShape | null {
  const parts: { p: SkPath; b: SkRect }[] = [];
  const add = (p: SkPath) => {
    if (p.isEmpty()) return;
    const b = p.getBounds();
    if (b.width <= 0 && b.height <= 0) return;
    parts.push({ p, b });
  };
  const stroked = (p: SkPath, w: number) => {
    if (p.isEmpty()) return;
    const q = p.copy().stroke({ width: w });
    if (q) add(q);
  };
  for (const t of Object.keys(sb.fig) as FigTone[]) add(sb.fig[t]);
  add(sb.sleeves);
  add(sb.skinBack);
  for (const m of Object.keys(sb.mat) as MatId[]) add(sb.mat[m]);
  add(sb.desks);
  stroked(sb.stick, 14);
  stroked(sb.stickBack, 14);
  stroked(sb.legs, 16);
  stroked(sb.hair, 6);
  for (const e of sb.extra) if (e.foot) add(e.foot);
  if (!parts.length) return null;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const q of parts) {
    x0 = Math.min(x0, q.b.x);
    y0 = Math.min(y0, q.b.y);
    x1 = Math.max(x1, q.b.x + q.b.width);
    y1 = Math.max(y1, q.b.y + q.b.height);
  }
  return { id, section, near, bounds: { x: x0, y: y0, width: x1 - x0, height: y1 - y0 }, parts };
}

/** One seat's batch merged into a layer (plan: appended, as the plan has
 *  always added its parts; elevation: the figure masses united, so two
 *  overlapping players never cancel into a hole). */
function mergeInto(into: Batch, from: Batch, plan: boolean) {
  const join = (a: SkPath, b: SkPath): SkPath => {
    if (b.isEmpty()) return a;
    if (plan || a.isEmpty()) {
      a.addPath(b);
      return a;
    }
    return Skia.Path.MakeFromOp(a, b, PathOp.Union) ?? a;
  };
  for (const t of Object.keys(from.fig) as FigTone[]) into.fig[t] = join(into.fig[t], from.fig[t]);
  into.sleeves = join(into.sleeves, from.sleeves);
  into.shoulders = join(into.shoulders, from.shoulders);
  into.skinBack = join(into.skinBack, from.skinBack);
  for (const m of Object.keys(from.mat) as MatId[]) if (!from.mat[m].isEmpty()) into.mat[m].addPath(from.mat[m]);
  for (const k of ['hair', 'stick', 'legs', 'desks', 'holes', 'handLines', 'nails', 'folds', 'creases', 'stickBack'] as const) if (!from[k].isEmpty()) into[k].addPath(from[k]);
  into.extra.push(...from.extra);
}

/** A layer's silhouette (its keyline: the dark edge that parts it from what
 *  is behind — lab art fix 2026-10-16, the side views' players had merged
 *  into one mass). */
function silhouetteOfLayer(b: Batch): SkPath {
  const ps: SkPath[] = [...(Object.keys(b.fig) as FigTone[]).map((t) => b.fig[t]), b.sleeves, b.skinBack, ...(Object.keys(b.mat) as MatId[]).map((m) => b.mat[m])].filter((p) => !p.isEmpty());
  // (Every part's own outline resolved, then all of them in one pass.)
  const out = Skia.PathBuilder.Make();
  for (const p of ps) out.addPath(resolved(p));
  return resolved(out.build());
}

/** A silhouette's OUTER edge only (a ghost's hidden line): every contour that
 *  lies inside another one (the seams and holes inside a figure) dropped, and
 *  islands smaller than `minSide` across. */
function outerContours(p: SkPath, minSide: number): SkPath {
  const parts = p
    .toSVGString()
    .split(/(?=M)/)
    .map((d) => d.trim())
    .filter(Boolean)
    .map((d) => Skia.Path.MakeFromSVGString(d))
    .filter((q): q is SkPath => !!q && !q.isEmpty())
    .map((q) => ({ q, b: q.getBounds() }))
    .filter((o) => Math.max(o.b.width, o.b.height) >= minSide);
  const out = Skia.PathBuilder.Make();
  for (const o of parts) {
    const inside = parts.some((x) => x !== o && x.b.width * x.b.height > o.b.width * o.b.height && o.b.x >= x.b.x && o.b.y >= x.b.y && o.b.x + o.b.width <= x.b.x + x.b.width && o.b.y + o.b.height <= x.b.y + x.b.height);
    if (!inside) out.addPath(o.q);
  }
  return out.build();
}

type Built = { layers: Batch[]; hiBatch: Batch | null; shapes: SeatShape[]; keys: (SkPath | null)[]; shade: number[]; keyW: number; ghost: boolean[]; ghostLines: (SkPath | null)[] };
const cache = new Map<string, Built>();

/** The seat shapes of a seating in a view (built with the drawing, cached). */
export function seatShapes(s: Seating, view: StageView): SeatShape[] {
  return build(s, view, null).shapes;
}

function build(s: Seating, view: StageView, hi: string | null): Built {
  const k = `${s.id}|${view}|${hi ?? ''}`;
  const hit = cache.get(k);
  if (hit) return hit;
  const seats = [...s.seats, ...(s.conductor ? [s.conductor] : [])].filter((q) => view !== 'section' || Math.abs(q.p.x) <= SECTION_SLICE || q.kind === 'conductor');
  // Group 4: the stage gear is painted with the players, by depth (in the
  // section only what is near the center line, like the players).
  const gear = (s.gear ?? []).filter((g) => view !== 'section' || Math.abs(g.p.x) <= SECTION_SLICE);
  type Item = { seat: Seat; gear?: undefined } | { gear: Gear; seat?: undefined };
  const items: Item[] = [...seats.map((q) => ({ seat: q })), ...gear.map((g) => ({ gear: g }))];
  const at = (it: Item) => (it.seat ? it.seat.p : it.gear!.p);
  // From above, the gear lies under the players; from the hall and the
  // side, everything far to near (a wedge or DI box a touch nearer).
  const depth = (it: Item) => (view === 'plan' ? (it.gear ? -1e9 : -at(it).y) : (view === 'front' ? at(it).z : at(it).x) + (it.gear && !gearBehind(it.gear) ? 1 : 0));
  const sorted = [...items].sort((a, b) => depth(a) - depth(b));
  const layers: Batch[] = [];
  // Plan: one layer (nothing overlaps from above but the stands); the
  // elevations: a layer per ~600 mm of depth, painted far to near.
  const step = view === 'plan' ? Infinity : 600;
  // Figure pass 3: a big seating's hands as silhouettes; an orchestra's basses bowed.
  const so: SeatOpts = { light: s.seats.length > LIGHT_HANDS_ABOVE, bowedBass: /^(orch|strings|chamber)\./.test(s.id), classical: isClassical(s) };
  let cur: Batch | null = null;
  let curD = -Infinity;
  const paint = (into: Batch, it: Item) => {
    if (it.gear) {
      if (view === 'plan') bandGearPlan(into, it.gear, BAND_TOOLS);
      else bandGearElev(into, it.gear, view, BAND_TOOLS);
      return;
    }
    const q = it.seat!;
    if (view === 'plan') {
      planStand(into, q);
      planSeat(into, q, so);
    } else {
      elevStand(into, q, view);
      elevSeat(into, q, view, so);
    }
  };
  // Lab art fix 2026-10-16 (the classical groups): in elevation a small
  // group gives every player a layer of their own and a big one a layer per
  // 600 mm; each nearer layer gets a dark keyline round its silhouette and
  // the farther ones a little less light, so overlapping players read as
  // people one behind another — never one merged mass.
  const classical = isClassical(s) && view !== 'plan';
  const own = classical && s.seats.length <= LIGHT_HANDS_ABOVE;
  const shapes: SeatShape[] = [];
  const layerD: number[] = [];
  const painted = sorted.map((it) => {
    const sb = newBatch();
    paint(sb, it);
    const sh = it.seat ? shapeOf(sb, it.seat.id, it.seat.kind === 'conductor' ? 'cond' : it.seat.section, view === 'plan' ? 0 : depth(it)) : null;
    return { it, sb, sh };
  });
  // A small group in elevation: a player standing almost wholly behind a
  // nearer one (the quartet's mirror partners from the side) is drawn
  // GHOSTED (owner 2026-10-16: every player accounted for) — faint, in its
  // own place behind the nearer player, with no keyline, so its fragments
  // (a viola at the cellist's chin) never read as the nearer player's own.
  // The plan names every player, and a section picked by name is still
  // drawn over the veil (hiBatch). A ghost is no label obstacle (as before).
  const covered = (a: SeatShape) =>
    painted.some(({ sh: b }) => {
      if (!b || b === a || b.near <= a.near) return false;
      const w = Math.min(a.bounds.x + a.bounds.width, b.bounds.x + b.bounds.width) - Math.max(a.bounds.x, b.bounds.x);
      const h = Math.min(a.bounds.y + a.bounds.height, b.bounds.y + b.bounds.height) - Math.max(a.bounds.y, b.bounds.y);
      return w > 0 && h > 0 && (w * h) / Math.max(1, a.bounds.width * a.bounds.height) >= 0.6;
    });
  const ghost: boolean[] = [];
  for (const { it, sb, sh } of painted) {
    const hid = !!(own && sh && covered(sh));
    if (hid || !cur || own || depth(it) - curD > step) {
      cur = newBatch();
      curD = depth(it);
      layers.push(cur);
      layerD.push(curD);
      ghost.push(hid);
    }
    if (hid) {
      mergeInto(cur, sb, false);
      continue;
    }
    if (sh) shapes.push(sh);
    mergeInto(cur, sb, view === 'plan');
  }
  const d0 = Math.min(...layerD);
  const d1 = Math.max(...layerD);
  // (A small group's players one behind another: the farthest at half light,
  // so the nearer figure reads as in front; a big seating's back rows 30% down.)
  const shade = layerD.map((d) => (classical && d1 > d0 ? 1 - (own ? 0.48 : 0.3) * ((d1 - d) / (d1 - d0)) : 1));
  // (Keylines for the small groups, whose players stand wholly one behind
  // another; a big seating's rows read by their shading.)
  const keys = layers.map((b, i) => (own && i > 0 && !ghost[i] ? silhouetteOfLayer(b) : null));
  // A ghost's whole outline, dashed (the hidden-line convention), drawn over
  // the nearer players so the hidden player's place and size read too.
  const keyW = Math.max(18, (s.stage.x1 - s.stage.x0) / 190);
  const ghostLines = layers.map((b, i) => (ghost[i] ? outerContours(silhouetteOfLayer(b), keyW * 6) : null));
  let hiBatch: Batch | null = null;
  if (hi) {
    hiBatch = newBatch();
    for (const it of sorted.filter((x) => (x.seat ? x.seat.section === hi || (hi === 'cond' && x.seat.kind === 'conductor') : x.gear!.section === hi))) paint(hiBatch, it);
  }
  const out = { layers, hiBatch, shapes, keys, shade, keyW, ghost, ghostLines };
  cache.set(k, out);
  return out;
}

/** The opacity of a GHOSTED player (owner 2026-10-16): faint, behind the nearer one. */
export const GHOST_ALPHA = 0.3;

/** A layer painted a little darker with distance (a colour matrix on its own
 *  layer); `a` < 1 fades it as one layer (a ghosted player). */
function Shaded({ f, a = 1, children }: { f: number; a?: number; children: ReactElement }) {
  if (f >= 0.999 && a >= 0.999) return children;
  const m = [f, 0, 0, 0, 0, 0, f, 0, 0, 0, 0, 0, f, 0, 0, 0, 0, 0, a, 0];
  return (
    <Group
      layer={
        <Paint>
          <ColorMatrix matrix={m} />
        </Paint>
      }
    >
      {children}
    </Group>
  );
}

/** The section's outline in a view (amber, a rounded box): never colour alone. */
export function sectionOutline(s: Seating, sectionId: string, view: StageView): SkPath {
  if (sectionId === 'cond' && s.podium) {
    const P0 = s.podium;
    const a = uv(view, { x: P0.c.x - P0.w / 2 - 150, y: -2000, z: P0.c.z - P0.d / 2 - 150 });
    const b = uv(view, { x: P0.c.x + P0.w / 2 + 150, y: 80, z: P0.c.z + P0.d / 2 + 150 });
    return rr(a.u, a.v, b.u, b.v, 120);
  }
  const bx = sectionBox(s, sectionId, 60);
  if (view === 'plan') {
    // The union of a disc round each player: the section's real shape.
    let out: SkPath | null = null;
    for (const q of s.seats.filter((x) => x.section === sectionId)) {
      const c = ellipse(P(q.p.x, q.p.z), 470, 470);
      out = out ? Skia.Path.MakeFromOp(out, c, PathOp.Union) ?? out : c;
    }
    // Group 4: a player's amp is part of the section on a stage plot.
    for (const g of (s.gear ?? []).filter((x) => x.section === sectionId && (x.kind === 'combo' || x.kind === 'bassRig'))) {
      const c = ellipse(P(g.p.x, g.p.z), 520, 520);
      out = out ? Skia.Path.MakeFromOp(out, c, PathOp.Union) ?? out : c;
    }
    return out ?? make();
  }
  const a = uv(view, bx.min);
  const b = uv(view, bx.max);
  return rr(Math.min(a.u, b.u), Math.min(a.v, b.v), Math.max(a.u, b.u), Math.max(a.v, b.v), 120);
}

/* ═══════════════ figure V2 (wave 6 of D78): the plan from above in the approved look ═══════════════ */

/** The arms a seat poses (local: x right, y back), recorded while its plan is painted. */
type ArmRec = { a: P2; e: P2; w: P2 };
let ARM_REC: ArmRec[] | null = null;

/** Hands that rest flat on what they play (keys, a harp's strings, drum heads); every other hand closes round
 *  what it holds (a neck, a bow, a tube, a mallet, a baton) — the approved fist from above. */
const FLAT_HANDS = new Set<string>(['piano', 'harp', 'keys', 'keyboard', 'organ', 'celesta', 'congas', 'bongos', 'djembe', 'cajon']);

/** The cast member's figure for a seat, in its local frame (the neck 18 mm behind the old head's centre,
 *  facing −y), from the arms its plan posed. Null player: a singer with the arms hanging (drawn standing). */
function seatPlayerV2(q: Seat, arms: readonly ArmRec[]): { player: TopPlayer | null; standing: boolean } {
  const voice = isVoice(q.kind);
  const neck = P(0, voice ? -37 + 18 : 20 + 18);
  const standing = q.posture === 'standing' || q.kind === 'conductor' || voice;
  // the right arm is the one on the +x side (x right)
  const side = (sx: 1 | -1) => arms.filter((r) => Math.sign(r.a.u) === sx).slice(-1)[0] ?? null;
  const R = side(1);
  const L = side(-1);
  if (!R || !L) return { player: null, standing };
  const flat = FLAT_HANDS.has(q.kind);
  const grip = (r: ArmRec, sx: 1 | -1): TopGrip => {
    const d = Math.hypot(r.w.u - r.e.u, r.w.v - r.e.v) || 1;
    const f = P((r.w.u - r.e.u) / d, (r.w.v - r.e.v) / d);
    const at = P(r.w.u + f.u * 55, r.w.v + f.v * 55);
    // flat: the hand points along the forearm; a fist: closed round a line across it (a bow, a neck, a tube)
    return flat ? { elbow: r.e, at, along: f, thumb: sx === 1 ? 1 : -1, kind: 'rest' } : { elbow: r.e, at, along: P(-f.v * sx, f.u * sx), thumb: sx === 1 ? -1 : 1, sx: 0.8 };
  };
  return { player: { neck, facing: -Math.PI / 2, R: grip(R, 1), L: grip(L, -1), seated: !standing }, standing };
}

/* ── a player who HOLDS an instrument: the family figure (figureV2/familyV2.tsx, read only) on the ensemble's own
 *  hold (ensembleHands.ts: the posed hands, elbows and shoulders, solved once per kind) — the bow arm and the
 *  stopping hand, a wind player's fingers on the keys — in the approved look, in every view ── */

type V3L = { x: number; y: number; z: number };
const v3l = (x: number, y: number, z: number): V3L => ({ x, y, z });
const mid3l = (a: V3L, b: V3L): V3L => v3l((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);

/** The body's joints round a hold, in the player's own frame (x right, y up, z forward, the floor at y 0):
 *  the shoulders the hold was solved from; the head over them (a violinist's or violist's head tipped down to
 *  the left, the jaw on the chin rest); the hips on the chair or standing; seated, the knees forward (a cellist's
 *  wide round the instrument). */
function seatSkeleton(q: Seat, hold: Hold): FamSkeleton {
  const sL = hold.L?.shoulder ?? v3l(-200, 1050, 0);
  const sR = hold.R?.shoulder ?? v3l(200, 1050, 0);
  const seated = q.posture !== 'standing';
  const n = v3l((sL.x + sR.x) / 2, (sL.y + sR.y) / 2 + 45, (sL.z + sR.z) / 2 - 10);
  const chin = q.kind === 'violin' || q.kind === 'viola';
  const head = chin ? v3l(n.x - 45, n.y + 150, n.z + 40) : v3l(n.x, n.y + 175, n.z + 25);
  const face = chin ? v3l(-0.42, -0.38, 0.82) : v3l(0, -0.08, 1);
  const hipY = n.y - (seated ? 495 : 505);
  const pelvis = v3l(n.x, hipY, n.z - 20);
  const kneeW = q.kind === 'cello' ? 200 : 118;
  // (owner 2026-11-26, "Yes, move them") the seated acoustic guitarist sits as every seated player does, the thighs
  // level: the guitar now RESTS on the right thigh (bandStage GUITAR_POSE.aguitar, set from this thigh). The old
  // lowered lap (the thighs sloping 165 mm down to the knees, the feet drawn back) only made room for a guitar that
  // hung too low.
  const knee = (sx: number) => (seated ? v3l(sx * kneeW, hipY - 30, 420) : v3l(sx * 105, hipY - 420, 15));
  const ankle = (sx: number) => (seated ? v3l(sx * (kneeW + 8), 90, 470) : v3l(sx * 110, 90, 0));
  const toe = (sx: number) => (seated ? v3l(sx * (kneeW + 12), 25, 640) : v3l(sx * 115, 25, 175));
  return {
    head,
    headR: 110,
    face,
    neck: n,
    chest: v3l(n.x, n.y - 200, n.z + 60),
    pelvis,
    shoulderL: sL,
    shoulderR: sR,
    hipL: v3l(-100, hipY, pelvis.z),
    hipR: v3l(100, hipY, pelvis.z),
    kneeL: knee(-1),
    kneeR: knee(1),
    ankleL: ankle(-1),
    ankleR: ankle(1),
    toeL: toe(-1),
    toeR: toe(1),
  };
}

/** A rigid map of the player's frame into the family's view frame (a point, and a direction). */
type Rigid = { pt: (q: V3L) => V3L; dir: (q: V3L) => V3L };
const mapSkeleton = (k: FamSkeleton, T: Rigid): FamSkeleton => ({
  head: T.pt(k.head),
  headR: k.headR,
  face: T.dir(k.face),
  neck: T.pt(k.neck),
  chest: k.chest ? T.pt(k.chest) : undefined,
  pelvis: T.pt(k.pelvis),
  shoulderL: T.pt(k.shoulderL),
  shoulderR: T.pt(k.shoulderR),
  hipL: T.pt(k.hipL),
  hipR: T.pt(k.hipR),
  kneeL: T.pt(k.kneeL),
  kneeR: T.pt(k.kneeR),
  ankleL: T.pt(k.ankleL),
  ankleR: T.pt(k.ankleR),
  toeL: T.pt(k.toeL),
  toeR: T.pt(k.toeR),
});
const mapHand = (sk: HandSkeleton, T: Rigid): HandSkeleton => ({
  frame: { o: T.pt(sk.frame.o), x: T.dir(sk.frame.x), y: T.dir(sk.frame.y), z: T.dir(sk.frame.z) },
  fingers: sk.fingers.map((d) => ({ ...d, joints: d.joints.map(T.pt), dorsal: d.dorsal.map(T.dir) })),
  thumb: { ...sk.thumb, joints: sk.thumb.joints.map(T.pt), dorsal: sk.thumb.dorsal.map(T.dir) },
  palm: sk.palm.map(T.pt),
  miss: sk.miss,
});

/** The plan's map: the player's local plan frame (x right, forward −y on the page) seen from above. */
const PLAN_RIGID: Rigid = { pt: (q) => v3l(q.x, -q.y, -q.z), dir: (q) => v3l(q.x, -q.y, -q.z) };

/** An elevation's map, as elevSeat projects the hold (u along the view, v down from the floor g, d toward the viewer). */
function elevRigid(q: Seat, view: 'front' | 'section'): { T: Rigid; o: { u: number; v: number }; famView: FamView; facing: number; fwdU: number } {
  const o = uv(view, q.p);
  const F = q.face * DEG;
  const front = view === 'front';
  const rightU = front ? Math.cos(F) : -Math.sin(F);
  const fwdU = front ? Math.sin(F) : Math.cos(F);
  const dR = front ? Math.sin(F) : Math.cos(F);
  const dF = front ? -Math.cos(F) : Math.sin(F);
  const dir = (p: V3L) => v3l(p.x * rightU + p.z * fwdU, -p.y, p.x * dR + p.z * dF);
  const pt3 = (p: V3L) => {
    const d = dir(p);
    return v3l(o.u + d.x, o.v + d.y, d.z);
  };
  // face-on when the player is turned toward the viewer (within ≈ 63° of square-on: a player on an arc turned 54°
  // toward its middle is seen from the front, three-quarter — never a profile pasted into a front view); else in
  // profile (Ensembles3: the rule was "more toward than across", which drew the arc's outer players in profile)
  const famView: FamView = dF >= 0.45 ? 'front' : 'side';
  return { T: { pt: pt3, dir }, o, famView, facing: fwdU >= 0 ? 1 : -1, fwdU };
}
/** (Ensembles3) the v2 tuba's mouthpiece at the lips (player frame: x right, y up, z forward). */
const TUBA_MOUTH = { x: 2, y: 1172, z: 128 } as const;
/** Where each brass player's lips meet the mouthpiece (the holds' own points). */
const MOUTHPIECE: Partial<Record<string, { x: number; y: number; z: number }>> = {
  trumpet: { x: TRUMPET.mouth.x, y: TRUMPET.mouth.y, z: TRUMPET.mouth.z },
  trombone: { x: TROMBONE.mouth.x, y: TROMBONE.mouth.y, z: TROMBONE.mouth.z },
  tuba: TUBA_MOUTH,
};

/** The family figure for a held seat in a view (memoised per seat and view by famPlan's key). */
function seatFam(q: Seat, hold: Hold, view: StageView, who: CastMember): { fp: FamPlan; inst: number; headFront?: boolean } | null {
  if (!hold.L || !hold.R) return null;
  const T = view === 'plan' ? PLAN_RIGID : elevRigid(q, view).T;
  const famView: FamView = view === 'plan' ? 'top' : elevRigid(q, view).famView;
  const toward = famView === 'top' ? v3l(0, -1, 0) : v3l(0, 0, 1);
  const sk = mapSkeleton(seatSkeleton(q, hold), T);
  const arm = (a: Arm3) => ({ sk: mapHand(a.sk, T), elbow: T.pt(a.elbow), shoulder: T.pt(a.shoulder), cut: { p: T.pt(a.at), n: toward }, ...(a.hidden ? { handElsewhere: true } : {}) });
  const floor = T.pt(v3l(0, 0, 0));
  const seat = T.pt(v3l(0, DIMS.chairSeat, 0));
  // (Ensembles3) a brass player seen face-on while turned on an arc: the face-on head is drawn with its mouth ON the
  // mouthpiece (the turned head's face moves toward the horn), never the mouthpiece ending at the cheek
  const mp = MOUTHPIECE[q.kind];
  const turned = view !== 'plan' && famView === 'front' && Math.abs(elevRigid(q, view).fwdU) >= 0.25;
  const liftMp = q.posture === 'standing' && KIND[q.kind].posture === 'seated' ? STAND_LIFT : 0;
  const lip = mp && turned ? T.pt(v3l(mp.x, mp.y + liftMp, mp.z)) : null;
  const fi: FamIn = {
    ...(lip ? { lip } : {}),
    key: `ens|${q.id}|${q.kind}|${view}`,
    s: sk,
    view: famView,
    who,
    seated: q.posture !== 'standing',
    floorY: floor.y,
    ...(q.posture !== 'standing' ? { seatY: seat.y } : {}),
    arms: { L: arm(hold.L), R: arm(hold.R) },
  };
  const fp = famPlan(fi);
  // the instrument's depth: where the hands meet it
  const at = [hold.L.at, hold.R.at].map(T.pt);
  const D = (p: V3L) => (famView === 'top' ? -p.y : p.z);
  const inst = (D(at[0]) + D(at[1])) / 2;
  // (Ensembles3) an upright string's neck passes the player's LEFT of the head: seen face-on the head and its face
  // show beside the neck, over it where the two meet — never the neck and scroll drawn across the face
  const headFront = famView === 'front' && (q.kind === 'bass' || q.kind === 'cello');
  return { fp, inst, ...(headFront ? { headFront } : {}) };
}

/** (Ensembles2) a chorister's old folder (its black covers, the spine line) out of the batch: the new figure holds it. */
function clearFolder(b: Batch) {
  b.mat.ebony = make();
  b.hair = make();
}

/** Who sits in each seat: the cast in turn by the seat's place in its seating (neighbours always two people). */
const SEAT_WHO = new WeakMap<Seat, CastMember>();
function castSeats(s: Seating) {
  // (Cast figures 2026-11-26) a drum kit draws its own drummer (the kit drummer, in every view): its seat IS the
  // drummer, and the other players take the rest of the cast in turn — never the drummer a second time beside his kit
  const kit = s.seats.some((q) => q.kind === 'drumkit');
  const players = (ids: readonly CastId[]) => {
    let i = 0;
    for (const q of s.seats) SEAT_WHO.set(q, q.kind === 'drumkit' ? CAST.drummer : CAST[ids[i++ % ids.length]]);
  };
  if (s.conductor) {
    // (Ensembles2) the conductor's person never also plays in his seating: the players take the other four in turn
    const cond = castFor('ensemble.conductor');
    const four = CAST_IN_TURN.filter((id) => id !== cond.id);
    players(kit ? four.filter((id) => id !== 'drummer') : four);
    SEAT_WHO.set(s.conductor, cond);
    return;
  }
  if (kit) {
    players(CAST_IN_TURN.filter((id) => id !== 'drummer'));
    return;
  }
  [...s.seats, ...(s.conductor ? [s.conductor] : [])].forEach((q, i) => SEAT_WHO.set(q, castInTurn(i)));
}
const seatWho = (q: Seat): CastMember => SEAT_WHO.get(q) ?? castForKey(q.id);

type BuiltV2 = { base: Batch; rest: Batch; figs: { q: Seat; player: TopPlayer | null; fam?: { fp: FamPlan; inst: number } | null }[] };
const cacheV2 = new Map<string, BuiltV2>();

/** The plan with the figures taken out of the batches (the chairs and stands in `base`, the instruments in
 *  `rest`) and each seat's cast member drawn on its own (lite at plan sizes). */
function buildPlanV2(s: Seating): BuiltV2 {
  return asV2(() => buildPlanV2In(s));
}
function buildPlanV2In(s: Seating): BuiltV2 {
  const hit = cacheV2.get(s.id);
  if (hit) return hit;
  const so: SeatOpts = { light: s.seats.length > LIGHT_HANDS_ABOVE, bowedBass: /^(orch|strings|chamber)\./.test(s.id), classical: isClassical(s) };
  castSeats(s);
  const base = newBatch();
  const rest = newBatch();
  const figs: BuiltV2['figs'] = [];
  for (const g of s.gear ?? []) bandGearPlan(rest, g, BAND_TOOLS);
  const seats = [...s.seats, ...(s.conductor ? [s.conductor] : [])];
  for (const q of seats) {
    const sb = newBatch();
    planStand(sb, q);
    if (bandPlanWhole(newBatch(), q)) {
      // (the kit draws its own drummer: already the approved figure)
      planSeat(sb, q, so);
      mergeInto(rest, sb, true);
      continue;
    }
    ARM_REC = [];
    planSeat(sb, q, so);
    const arms = ARM_REC;
    ARM_REC = null;
    // the chair, the stand's legs and desk under the person; the figure's own masses out
    const b0 = newBatch();
    b0.fig.seat = sb.fig.seat;
    b0.legs = sb.legs;
    b0.desks = sb.desks;
    mergeInto(base, b0, true);
    for (const t of ['shirt', 'trousers', 'skin', 'shoe', 'seat'] as const) sb.fig[t] = make();
    for (const k of ['sleeves', 'shoulders', 'skinBack', 'folds', 'creases', 'handLines', 'nails', 'legs', 'desks'] as const) sb[k] = make();
    for (const m of HAIR_MATS) sb.mat[m] = make();
    // (the conductor's old baton line: his baton is drawn with him; a chorister's old folder: hers with her)
    if (q.kind === 'conductor') sb.stick = make();
    if (q.kind === 'chorister' || q.kind === 'child') clearFolder(sb);
    clearSticks(sb, q.kind);
    mergeInto(rest, sb, true);
    const lift = q.posture === 'standing' && KIND[q.kind].posture === 'seated' ? STAND_LIFT : 0;
    const hold = holdV2For(q, lift, so.bowedBass);
    figs.push({ q, player: seatPlayerV2(q, arms).player, fam: hold ? seatFam(q, hold, 'plan', seatWho(q)) : null });
  }
  const out = { base, rest, figs };
  cacheV2.set(s.id, out);
  return out;
}

/** A seat's local frame on the plan (placeOf's transform). */
const seatXf = (q: Seat) => [{ translateX: q.p.x }, { translateY: q.p.z }, { rotate: (q.face * Math.PI) / 180 }, { scale: q.kind === 'child' ? VOX.child.scale : 1 }];

function SeatFigureV2({ q, player, part, fam }: { q: Seat; player: TopPlayer | null; part: 'lower' | 'upper'; fam?: { fp: FamPlan; inst: number } | null }) {
  const who = seatWho(q);
  if (q.kind === 'conductor') {
    // (Ensembles2) the conductor from above: the standing figure, the arms raised, the baton (figureV2/conductorV2)
    if (part === 'lower') return null;
    return (
      <Group transform={seatXf(q)}>
        <ConductorV2 who={castFor('ensemble.conductor')} view="top" />
      </Group>
    );
  }
  if (q.kind === 'chorister' || q.kind === 'child') {
    // (Ensembles2) a chorister or a child holding the open folder (figureV2/choristerV2), the neck 18 mm behind the head
    if (part === 'lower') return null;
    return (
      <Group transform={seatXf(q)}>
        <Group transform={[{ translateY: -37 + 18 }]}>
          <ChoristerV2 who={who} view="top" />
        </Group>
      </Group>
    );
  }
  if (fam) {
    // the held instrument's player: the whole person under the instrument, then the parts nearer than it over it
    return (
      <Group transform={seatXf(q)}>
        {part === 'lower' ? <FamilyFigureV2 fp={fam.fp} /> : <FamilyFigureFrontV2 fp={fam.fp} region={famFrontRegion(fam.fp, fam.inst)} />}
      </Group>
    );
  }
  if (!player) {
    // a singer (the arms hanging): the standing person, the neck 18 mm behind the head, facing −y
    if (part === 'lower') return null;
    return (
      <Group transform={seatXf(q)}>
        <Group transform={[{ translateY: -37 + 18 }]}>
          <MarkerTopV2 who={who} facing={-Math.PI / 2} />
        </Group>
      </Group>
    );
  }
  if (part === 'lower' && !player.seated) return null;
  return (
    <Group transform={seatXf(q)}>
      <PlayerTopV2 player={player} who={who} part={part} />
    </Group>
  );
}

/** The plan in the approved look: chairs and stands, the seated legs, the instruments, then the people. */
function SeatingPlanV2({ seating }: { seating: Seating; hi: string | null }) {
  const g = useMemo(() => buildPlanV2(seating), [seating]);
  return (
    <Group>
      <PaintBatch b={g.base} />
      {g.figs.map((f) => (
        <SeatFigureV2 key={`l${f.q.id}`} q={f.q} player={f.player} fam={f.fam} part="lower" />
      ))}
      <PaintBatch b={g.rest} />
      {g.figs.map((f) => (
        <SticksV2 key={`s${f.q.id}`} q={f.q} view="plan" />
      ))}
      {g.figs.map((f) => (
        <SeatFigureV2 key={`u${f.q.id}`} q={f.q} player={f.player} fam={f.fam} part="upper" />
      ))}
    </Group>
  );
}

/** (Ensembles2) the sticks a keys or percussion seat's hands hold (mallets, a beater, snare sticks): drawn over
 *  the instrument, under the hand's parts nearer than it — the fist closes round them. */
const STICK_LOOK: Record<Stick['kind'], { head: string; rim: string }> = {
  mallet: { head: '#e8dfcb', rim: '#8f8571' },
  yarn: { head: '#5b4a6c', rim: '#2c2236' },
  beater: { head: '#efe9dc', rim: '#9c9381' },
  stick: { head: '#d9bd8e', rim: '#7b5f37' },
};
function SticksV2({ q, view }: { q: Seat; view: StageView }) {
  const h = hold2Of(q.kind, /\.2$/.test(q.id));
  if (!h || !h.sticks.length) return null;
  const proj = (p: V3L): P2 => {
    if (view === 'plan') return P(p.x, -p.z);
    const r = elevRigid(q, view).T.pt(p);
    return P(r.x, r.y);
  };
  const shapes = h.sticks.map((st) => {
    const a = proj(st.butt);
    const f = proj(st.head);
    const shaft = taper(a, f, st.kind === 'stick' ? 7 : 5.5, st.kind === 'stick' ? 3.5 : 4.5);
    const hd = ellipse(f, st.headR, st.headR);
    return { shaft, hd, look: STICK_LOOK[st.kind] };
  });
  const body = (
    <Group>
      {shapes.map((x, i) => (
        <Group key={i}>
          <Path path={x.shaft} color="#a8834f" />
          <Path path={x.shaft} style="stroke" strokeWidth={1.4} color="#4a3520" opacity={0.8} />
          <Path path={x.hd} color={x.look.head} />
          <Path path={x.hd} style="stroke" strokeWidth={2} color={x.look.rim} />
        </Group>
      ))}
    </Group>
  );
  return view === 'plan' ? <Group transform={seatXf(q)}>{body}</Group> : body;
}

/* ── the elevations (front: from the hall; section: from the conductor's right) in v2 ── */

/** A singer in elevation: the approved standing figure, the lips on the seat's lip point (frame V's figure: the
 *  lips 1550 above the floor); face-on when facing the viewer, else in profile toward its facing. */
function SingerElevV2({ q, view, who }: { q: Seat; view: 'front' | 'section'; who: CastMember }) {
  const E = elevRigid(q, view);
  const k = q.kind === 'child' ? VOX.child.scale : 1;
  const lipAhead = (q.kind === 'child' ? VOX.child.lipAhead : VOX.adult.lipAhead) * k;
  const front = E.famView === 'front';
  const lip = front ? E.T.pt(v3l(0, 1550 * k, 0)) : E.T.pt(v3l(0, 1550 * k, lipAhead));
  return (
    <Group transform={[{ translateX: lip.x }, { translateY: lip.y }, { scale: k }]}>
      {q.kind === 'chorister' ? (
        <ChoristerV2 who={who} view={front ? 'front' : 'side'} facing={E.facing > 0 ? 1 : -1} />
      ) : front ? (
        <PersonFrontV2 pose={FRONT_STANDING} who={who} />
      ) : (
        <PersonSideV2 pose={E.facing > 0 ? SINGER_SIDE : SINGER_SIDE_LEFT} who={who} opts={{ lip: { u: 0, v: 0 }, rest: 'restSide' }} />
      )}
    </Group>
  );
}
/** (Ensembles2) the conductor in elevation: from the hall his BACK (the front view), from his right in profile
 *  (the section) — figureV2/conductorV2, its origin the floor under him (the podium's top). */
function ConductorElevV2({ q, view }: { q: Seat; view: 'front' | 'section' }) {
  const E = elevRigid(q, view);
  // (he faces the players, away from the hall: the front view sees his back)
  return (
    <Group transform={[{ translateX: E.o.u }, { translateY: E.o.v }]}>
      <ConductorV2 who={castFor('ensemble.conductor')} view={view === 'front' ? 'back' : 'side'} facing={E.facing > 0 ? 1 : -1} />
    </Group>
  );
}
/** (Cast figures 2026-11-26) the kit's drummer from the hall: the drummer seated on his throne, facing the hall
 *  (frontPlan FRONT_SEATED: the hips on the seat, the hands resting at the thighs), the kit drawn over him. The
 *  section view's kit (KitSide) and the plan's (KitTop) already draw him; the front view had left him out. The
 *  picture is cut at the floor line: the seated pose's feet sit a little lower, hidden behind the kick. */
function KitDrummerFrontV2({ q }: { q: Seat }) {
  const o = uv('front', q.p);
  // the pose's own floor (FRONT_STANDING's, the lips at 0) on the stage floor: the hips 470 mm up, on the throne
  const floor = FRONT_STANDING.floor ?? 1550;
  return (
    <Group clip={rr(o.u - 1500, o.v - 2600, o.u + 1500, o.v, 0)}>
      <Group transform={[{ translateX: o.u }, { translateY: o.v - floor }]}>
        <PersonFrontV2 pose={FRONT_SEATED} who={CAST.drummer} />
      </Group>
    </Group>
  );
}
const SINGER_SIDE_LEFT = poseOnTalker(SINGER_SIDE, { id: 'ensLeft', lip: { x: 0, y: 0, z: 0 }, facing: -1 } as never);

type ElevItem = { q: Seat; d: number; base: Batch; back: Batch | null; rest: Batch; fam: { fp: FamPlan; inst: number; headFront?: boolean } | null; voice: boolean };
const cacheElevV2 = new Map<string, ElevItem[]>();

/** Each seat in elevation, far to near: its chair and stand (base), its instrument (rest), its person. */
function buildElevV2(s: Seating, view: 'front' | 'section'): ElevItem[] {
  return asV2(() => buildElevV2In(s, view));
}
function buildElevV2In(s: Seating, view: 'front' | 'section'): ElevItem[] {
  const key = `${s.id}|${view}`;
  const hit = cacheElevV2.get(key);
  if (hit) return hit;
  const so: SeatOpts = { light: s.seats.length > LIGHT_HANDS_ABOVE, bowedBass: /^(orch|strings|chamber)\./.test(s.id), classical: isClassical(s) };
  // (children are drawn from above only — E06, the lead ruling — as in the old elevations)
  const seats = [...s.seats, ...(s.conductor ? [s.conductor] : [])].filter((q) => q.kind !== 'child' && (view !== 'section' || Math.abs(q.p.x) <= SECTION_SLICE || q.kind === 'conductor'));
  const depth = (q: Seat) => (view === 'front' ? q.p.z : q.p.x);
  castSeats(s);
  const out: ElevItem[] = [];
  for (const q of [...seats].sort((a, b) => depth(a) - depth(b))) {
    const sb = newBatch();
    elevStand(sb, q, view);
    const back = newBatch();
    BEHIND = back;
    try {
      elevSeat(sb, q, view, so);
    } finally {
      BEHIND = null;
    }
    const base = newBatch();
    base.fig.seat = sb.fig.seat;
    base.legs = sb.legs;
    base.desks = sb.desks;
    for (const t of ['shirt', 'trousers', 'skin', 'shoe', 'seat'] as const) sb.fig[t] = make();
    for (const k of ['sleeves', 'shoulders', 'skinBack', 'folds', 'creases', 'handLines', 'nails', 'legs', 'desks'] as const) sb[k] = make();
    for (const m of HAIR_MATS) sb.mat[m] = make();
    if (q.kind === 'conductor') sb.stick = make();
    if (q.kind === 'chorister') clearFolder(sb);
    clearSticks(sb, q.kind);
    const lift = q.posture === 'standing' && KIND[q.kind].posture === 'seated' ? STAND_LIFT : 0;
    const hold = holdV2For(q, lift, so.bowedBass);
    out.push({ q, d: depth(q), base, back, rest: sb, fam: hold ? seatFam(q, hold, view, seatWho(q)) : null, voice: isVoice(q.kind) });
  }
  // (Ensembles2) the stage gear (amps, wedges, the PA, DI boxes) painted with the players by depth, as the old
  // elevations paint it — the new elevations had left it out
  for (const g of (s.gear ?? []).filter((x) => view !== 'section' || Math.abs(x.p.x) <= SECTION_SLICE)) {
    const gb = newBatch();
    bandGearElev(gb, g, view, BAND_TOOLS);
    const q = { id: `gear:${g.id}`, kind: 'gear', section: g.section ?? '', p: g.p, face: g.face, posture: 'standing', stand: null } as unknown as Seat;
    out.push({ q, d: (view === 'front' ? g.p.z : g.p.x) + (gearBehind(g) ? 0 : 1), base: newBatch(), back: null, rest: gb, fam: null, voice: false });
  }
  out.sort((a, b) => a.d - b.d);
  cacheElevV2.set(key, out);
  return out;
}

/**
 * THE ENSEMBLE LESSONS IN THE APPROVED LOOK (figure V2, wave 6 of D78, 2026-11-24), switched on WHOLE — every
 * seating each lesson shows, in the plan, the front and the section: E02 background vocals, E04 duets, E08 the
 * acoustic group, E10 the horn section. The others wait for the pieces they still need (a conductor seen from
 * behind and with a baton; the choir's folders; the piano, harp, celesta, keys, timpani and percussion players).
 */
/**
 * THE BIG SEATINGS' ONE SWITCH (Ensembles2, 2026-11-24): the lessons whose pictures hold 35 or more people — E11
 * (the string orchestra, 35), E13 and E14 (the orchestra, 58), E16 (the big band) — are on only while this is
 * true. If the phone measurement fails, set it to false: those four lessons go back to the old figures WHOLE (each
 * lesson's every seating is in the list, so no lesson mixes the two looks). Nothing else changes.
 */
export const ENSEMBLE_V2_BIG_ON = true;
export const ENSEMBLE_V2_BIG: readonly string[] = [
  // E11: the two quartets and the string orchestra with its conductor
  'quartet.arc', 'quartet.arcVa', 'strings.american',
  // E13 the mixed ensemble, E14 the full orchestra
  'chamber.mixed', 'orch.american', 'orch.german',
  // E16 the big band
  'bb.standard', 'bb.horseshoe',
];

export const ENSEMBLE_V2: ReadonlySet<string> = new Set([
  'vocal.line', 'vocal.shared', 'vocal.circle', 'duo.shared', 'duo.fig8', 'vocal.quartet', 'acoustic.duo', 'acoustic.trio', 'horns.line', 'horns.arc',
  // (Ensembles2) E05 the choir and E06 the children's choir: the choristers holding their folders, the conductor
  // (figureV2/conductorV2: his back from the hall, in profile from his right, from above); children drawn from
  // above only (the lead ruling — never in the front or section views)
  'choir.arc', 'choir.risers', 'choir.children', 'choir.childrenSolo',
  // (Ensembles2) E12 the percussion ensemble, E15 the jazz combo: the keys and percussion seats on their holds
  // (ensembles2Holds.ts)
  'perc.trio', 'perc.large', 'jazz.guitar', 'jazz.quartet',
  // (Ensembles2) E09 the complete band: the standing keyboard player on the keys hold
  'band.stage', 'band.room',
  // the big seatings (E11, E13, E14, E16), behind their one switch
  ...(ENSEMBLE_V2_BIG_ON ? ENSEMBLE_V2_BIG : []),
]);

/** Whether every seat of a seating can be drawn in the approved look in every view (its players hold their
 *  instruments in a solved hold, or sing; the kit's drummer draws himself): a lesson switches on WHOLE only then. */
export function seatingV2Ready(s: Seating): boolean {
  return [...s.seats, ...(s.conductor ? [s.conductor] : [])].every((q) => q.kind === 'drumkit' || q.kind === 'conductor' || isVoice(q.kind) || !!holdV2For(q, 0, false));
}

function SeatingElevV2({ seating, view, hi }: { seating: Seating; view: 'front' | 'section'; hi: string | null }) {
  const items = useMemo(() => buildElevV2(seating, view), [seating, view]);
  const draw = (it: ElevItem, key: string) => (
    <Group key={key}>
      <PaintBatch b={it.base} />
      {it.back ? <PaintBatch b={it.back} /> : null}
      {it.fam ? <FamilyFigureV2 fp={it.fam.fp} /> : it.voice ? <SingerElevV2 q={it.q} view={view} who={seatWho(it.q)} /> : it.q.kind === 'conductor' ? <ConductorElevV2 q={it.q} view={view} /> : it.q.kind === 'drumkit' && view === 'front' ? <KitDrummerFrontV2 q={it.q} /> : null}
      <PaintBatch b={it.rest} />
      <SticksV2 q={it.q} view={view} />
      {it.fam ? <FamilyFigureFrontV2 fp={it.fam.fp} region={famFrontRegion(it.fam.fp, it.fam.inst, it.fam.headFront ? { headFront: true } : {})} /> : null}
    </Group>
  );
  return (
    <Group>
      {items.map((it) => draw(it, `e${it.q.id}`))}
      {hi ? (
        <Group>
          <Path path={rr(-30000, -30000, 30000, 30000, 0)} color="#05060a" opacity={0.42} />
          {items.filter((it) => it.q.section === hi || (hi === 'cond' && it.q.kind === 'conductor')).map((it) => draw(it, `h${it.q.id}`))}
        </Group>
      ) : null}
    </Group>
  );
}

/** (v2) the picked section over the veil: its chairs, legs, instruments and people. */
function SeatingPlanHiV2({ seating, hi }: { seating: Seating; hi: string }) {
  const g = useMemo(() => buildPlanV2(seating), [seating]);
  const inHi = (q: Seat) => q.section === hi || (hi === 'cond' && q.kind === 'conductor');
  const parts = useMemo(() => asV2(() => {
    const so: SeatOpts = { light: seating.seats.length > LIGHT_HANDS_ABOVE, bowedBass: /^(orch|strings|chamber)\./.test(seating.id), classical: isClassical(seating) };
    const base = newBatch();
    const rest = newBatch();
    for (const f of g.figs.filter((x) => inHi(x.q))) {
      const sb = newBatch();
      planStand(sb, f.q);
      planSeat(sb, f.q, so);
      const b0 = newBatch();
      b0.fig.seat = sb.fig.seat;
      b0.legs = sb.legs;
      b0.desks = sb.desks;
      mergeInto(base, b0, true);
      for (const t of ['shirt', 'trousers', 'skin', 'shoe', 'seat'] as const) sb.fig[t] = make();
      for (const k of ['sleeves', 'shoulders', 'skinBack', 'folds', 'creases', 'handLines', 'nails', 'legs', 'desks'] as const) sb[k] = make();
      for (const m of HAIR_MATS) sb.mat[m] = make();
      if (f.q.kind === 'conductor') sb.stick = make();
      if (f.q.kind === 'chorister' || f.q.kind === 'child') clearFolder(sb);
      clearSticks(sb, f.q.kind);
      mergeInto(rest, sb, true);
    }
    return { base, rest };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [g, hi]);
  const figs = g.figs.filter((f) => inHi(f.q));
  return (
    <Group>
      <PaintBatch b={parts.base} />
      {figs.map((f) => (
        <SeatFigureV2 key={`hl${f.q.id}`} q={f.q} player={f.player} fam={f.fam} part="lower" />
      ))}
      <PaintBatch b={parts.rest} />
      {figs.map((f) => (
        <SeatFigureV2 key={`hu${f.q.id}`} q={f.q} player={f.player} fam={f.fam} part="upper" />
      ))}
    </Group>
  );
}

/** The whole seating in one view (Skia elements in mm of the view's (u, v)). `v2`: the plan (from above)
 *  with its people in the approved look — OFF by default: a lesson switches it with its other views. */
export function SeatingView({ seating, view, hi = null, v2: v2Prop }: { seating: Seating; view: StageView; hi?: string | null; v2?: boolean }) {
  const v2 = v2Prop ?? (ENSEMBLE_V2.has(seating.id) && seatingV2Ready(seating));
  const g = useMemo(() => build(seating, view, hi), [seating, view, hi]);
  const floor = useMemo(() => (view === 'plan' ? stageFloor(seating) : null), [seating, view]);
  const risers = useMemo(() => {
    if (view === 'plan') return risersPlan(seating);
    const p = Skia.PathBuilder.Make();
    for (const r of seating.risers) {
      if (view === 'section' && (r.x0 > SECTION_SLICE || r.x1 < -SECTION_SLICE)) continue;
      const a = uv(view, { x: r.x0, y: -r.h, z: r.z0 });
      const b = uv(view, { x: r.x1, y: 0, z: r.z1 });
      p.addPath(rr(Math.min(a.u, b.u), Math.min(a.v, b.v), Math.max(a.u, b.u), Math.max(a.v, b.v), 14));
    }
    return p.build();
  }, [seating, view]);
  const podium = useMemo(() => {
    const P0 = seating.podium;
    if (!P0) return null;
    const a = uv(view, { x: P0.c.x - P0.w / 2, y: -P0.h, z: P0.c.z - P0.d / 2 });
    const b = uv(view, { x: P0.c.x + P0.w / 2, y: 0, z: P0.c.z + P0.d / 2 });
    return rr(Math.min(a.u, b.u), Math.min(a.v, b.v), Math.max(a.u, b.u), Math.max(a.v, b.v), view === 'plan' ? 60 : 10);
  }, [seating, view]);
  // group 2: a choir riser's back rail (WENGER-SIG: 42 in above the top
  // step), and — in elevation — the area where children stand, marked
  // instead of drawn (E06 shows children from above only).
  const rails = useMemo(() => {
    const p = make();
    for (const r of seating.risers) {
      if (!r.rail) continue;
      if (view === 'plan') {
        line(p, P(r.x0, r.z0 + 20), P(r.x1, r.z0 + 20));
        continue;
      }
      if (view === 'section' && (r.x0 > SECTION_SLICE || r.x1 < -SECTION_SLICE)) continue;
      const top = -(r.h + r.rail);
      if (view === 'front') {
        line(p, P(r.x0, top), P(r.x1, top));
        for (let x = r.x0; x <= r.x1 + 1; x += (r.x1 - r.x0) / Math.max(1, Math.round((r.x1 - r.x0) / 900))) line(p, P(x, top), P(x, -r.h));
      } else {
        const u = -r.z0 - 20;
        line(p, P(u, top), P(u, -r.h));
        line(p, P(u, top), P(u - 60, top));
      }
    }
    return p;
  }, [seating, view]);
  const kids = useMemo(() => {
    if (view === 'plan') return null;
    const cs = seating.seats.filter((q) => q.kind === 'child' && (view !== 'section' || Math.abs(q.p.x) <= SECTION_SLICE));
    if (!cs.length) return null;
    const us = cs.map((q) => uv(view, q.p).u);
    const top = Math.max(...cs.map((q) => headTop(q)));
    const floorV = Math.max(...cs.map((q) => uv(view, q.p).v));
    return rr(Math.min(...us) - 260, -top, Math.max(...us) + 260, floorV, 60);
  }, [seating, view]);
  const outline = useMemo(() => (hi ? sectionOutline(seating, hi, view) : null), [seating, hi, view]);
  const st = seating.stage;
  const veil = useMemo(() => {
    if (view === 'plan') return rr(st.x0 - 2000, st.z0 - 2000, st.x1 + 2000, st.z1 + 6000, 0);
    const a = uv(view, { x: st.x0 - 2000, y: -6000, z: st.z0 - 2000 });
    const b = uv(view, { x: st.x1 + 2000, y: 500, z: st.z1 + 6000 });
    return rr(Math.min(a.u, b.u), Math.min(a.v, b.v), Math.max(a.u, b.u), Math.max(a.v, b.v), 0);
  }, [view, st.x0, st.x1, st.z0, st.z1]);
  return (
    <Group>
      {floor ? (
        <Path path={floor}>
          <LinearGradient start={vec(st.x0, st.z0)} end={vec(st.x1, st.z1)} colors={['#2a2018', '#1e1711', '#15100c']} />
        </Path>
      ) : null}
      <Mass path={risers} mat="riser" contour={6} />
      <Path path={rails} style="stroke" strokeWidth={30} strokeCap="round" color="#0b0c0f" />
      <Path path={rails} style="stroke" strokeWidth={18} strokeCap="round" color="#8d929d" />
      {kids ? (
        <>
          <Path path={kids} color="#6fa8ff" opacity={0.1} />
          <Path path={kids} style="stroke" strokeWidth={14} color="#6fa8ff" opacity={0.55}>
            <DashPathEffect intervals={[60, 40]} />
          </Path>
        </>
      ) : null}
      {podium ? <Mass path={podium} mat="riser" contour={6} /> : null}
      {v2 && view === 'plan' ? <SeatingPlanV2 seating={seating} hi={null} /> : null}
      {v2 && view !== 'plan' ? <SeatingElevV2 seating={seating} view={view} hi={hi} /> : null}
      {(v2 ? [] : g.layers).map((b, i) => (
        <Group key={i}>
          {g.keys[i] ? <Path path={g.keys[i]!} style="stroke" strokeWidth={g.keyW} strokeJoin="round" color="#06070a" opacity={0.92} /> : null}
          <Shaded f={g.shade[i]} a={g.ghost[i] ? GHOST_ALPHA : 1}>
            <PaintBatch b={b} />
          </Shaded>
        </Group>
      ))}
      {(v2 ? [] : g.ghostLines).map((q, i) =>
        q ? (
          <Path key={`gh${i}`} path={q} style="stroke" strokeWidth={g.keyW * 0.5} strokeJoin="round" color="#c3cde2" opacity={0.45}>
            <DashPathEffect intervals={[g.keyW * 2.2, g.keyW * 1.6]} />
          </Path>
        ) : null,
      )}
      {hi && g.hiBatch && !(v2 && view !== 'plan') ? (
        <>
          <Path path={veil} color="#05060a" opacity={0.42} />
          {v2 && view === 'plan' ? <SeatingPlanHiV2 seating={seating} hi={hi} /> : <PaintBatch b={g.hiBatch} />}
        </>
      ) : null}
      {outline ? <Path path={outline} style="stroke" strokeWidth={view === 'plan' ? 40 : 34} color={AMBER} opacity={0.95} /> : null}
    </Group>
  );
}

/** The floor line (front and section): the stage boards' edge. */
export function floorLine(s: Seating, view: StageView): { u0: number; u1: number } {
  const st = s.stage;
  if (view === 'front') return { u0: st.x0, u1: st.x1 };
  return { u0: -st.z1, u1: -st.z0 };
}

/** Where a seat's head is in a view (labels keep off it). */
export function headAt(q: Seat, view: StageView): { u: number; v: number } {
  const o = uv(view, q.p);
  return view === 'plan' ? o : { u: o.u, v: o.v - headTop(q) + 113 };
}
