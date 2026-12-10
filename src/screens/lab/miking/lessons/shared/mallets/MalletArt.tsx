/**
 * MALLET-BAR FAMILY — the look (charter §2 layer 3) of the four mallet
 * keyboards, drawn ONLY from the layout (malletSpec.layoutOf) and the model
 * geometry (malletModel.malletGeom), in MILLIMETRES of the view's plane:
 *
 *   side  the FRONT ELEVATION as the audience sees it (u = x: the low end on
 *         the right; v = y). Each bar is seen END-ON (its length runs toward
 *         the audience), so a row reads as a strip of bar ends: the far row
 *         (the accidentals) is nearer the audience and 15 mm higher. Under
 *         them hang the resonators — the organ-pipe silhouette that tells a
 *         mallet keyboard at a glance — long at the low end, short at the
 *         high end (their lengths DERIVED: a quarter wavelength).
 *   top   the PLAN (u = x, v = z: the player at the top, the audience at the
 *         bottom): the two rows of graduated bars, the cords through their
 *         still points with the posts between bars, the rails of the
 *         trapezoid frame, and the player reaching in with two mallets.
 *
 * ART (the Kick standard): gradients for form, light from the upper left
 * (a highlight strip on each bar's upper-left edges, a shade strip on the
 * lower-right ones; cylinders lit on their left), rim highlights, soft
 * contact shadows (BlurMask), a strict stroke hierarchy. Every path is built
 * ONCE per lesson × variant × view and cached (`built`) — nothing moves (D8).
 * Materials are cosmetic (no maker's colour is claimed): satin aluminium
 * vibraphone bars over anodised tubes, rosewood marimba and xylophone bars
 * over dark and tan tubes, bright steel glockenspiel bars.
 */
import { BlurMask, Circle, Group, LinearGradient, Path, PathOp, RadialGradient, Skia, vec } from '@shopify/react-native-skia';
import type { ReactElement } from 'react';
import type { VariantId, ViewId } from '../../../engine/model/types.ts';
import type { ArtLabel } from '../../../engine/scene/sceneTypes.ts';
import { CASE, NODE_FRAC, type Bar, type Layout, type MalletInst, type Tube } from './malletSpec.ts';
import { frameEnds, malletGeom, type MalletFamily, type MalletGeom } from './malletModel.ts';
import { FIGURE_TONES, FigureMass, PlayerBehind, PlayerInFront } from '../players/PlayerFigure';
import { BODY, pt, type PlayerPose } from '../players/playerPose';
import { metalFrontPose } from '../metal/metalFigure.ts';
import { figureV2On } from '../figureV2/figureV2Config';
import { castFor, type CastMember } from '../figureV2/cast';
import { MalletPlayerV2 } from './MalletPlayerArtV2';
import { malletBodyPoses, malletGrips } from './malletPlayerV2.ts';

/** The new look (figure V2, the Players builder): the player is a cast member, each hand the approved grip
 *  round its mallet. One person per instrument's lesson. */
export const V2 = figureV2On('sidePlayers');
export const malletPlayerOf = (inst: MalletInst): CastMember => castFor(inst === 'vibe' ? 'player.vibe' : inst === 'marimba' ? 'player.marimba' : inst === 'xylo' ? 'player.xylo' : 'player.glock');
type V2Props = { v2: boolean; L: Layout; yF: number };


type SkPath = ReturnType<typeof Skia.Path.Make>;
const make = () => Skia.Path.Make();
function rect(p: SkPath, x0: number, y0: number, x1: number, y1: number) {
  p.addRect(Skia.XYWHRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)));
  return p;
}
function rrect(p: SkPath, x0: number, y0: number, x1: number, y1: number, r: number) {
  p.addRRect(Skia.RRectXY(Skia.XYWHRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)), r, r));
  return p;
}
function seg(p: SkPath, a: number, b: number, c: number, d: number) {
  p.moveTo(a, b);
  p.lineTo(c, d);
  return p;
}
function oval(p: SkPath, cx: number, cy: number, rx: number, ry: number) {
  p.addOval(Skia.XYWHRect(cx - rx, cy - ry, rx * 2, ry * 2));
  return p;
}

/* ── the fist ON the mallet (figure pass 2, owner 2026-10-15) ──
 * The owner: the fists must GRIP ALONG THE MALLET SHAFT — the shaft passes
 * through the closed fist, out between the thumb and the index finger at the
 * front, the butt end just past the little finger — never a fist beside or
 * under the shaft. The grip drawn is the thumb-on-top hold a two-mallet
 * player uses: the palm turned in, the thumb lying along the top of the
 * shaft, the index finger curled under it, the other fingers wrapped below,
 * the butt coming out under the heel of the hand. Seen from the thumb's side
 * (from above, and as the audience sees a raised fist).
 * The hand in its own frame (mm, true adult size — the house hand 185 × 86):
 * the wrist crease at the origin, +x toward the knuckles, −y the BACK of the
 * hand, +y the palm side. `m` mirrors y (a left hand, or a right hand seen
 * the other way round) so the back of the hand always faces out. */
const F_PHI = (-18 * Math.PI) / 180; // the shaft's slant through the fist (the butt toward the palm side)
const F_THRU = { x: 100, y: 10 } as const; // where the shaft leaves the fist: between the thumb's tip and the index
const fLineY = (x: number) => F_THRU.y + (F_THRU.x - x) * Math.tan(-F_PHI);
const F_GRIP = { x: 70, y: fLineY(70) } as const; // the grip point: the shaft under the thumb, mid-fist
type FPt = { u: number; v: number };

/* ── the mallets in 3D (owner 2026-11-22, "It should look like normal stick
 * tech. usage") ──
 * Both views draw the SAME two mallets: each comes from the player's side
 * over the bars at a low angle and strikes a NATURAL bar at its centre (well
 * clear of the cord's still points). The right hand (−x, the high end) is at
 * the stroke, MALLET_STROKE_DEG to the bars; the left hand's mallet is
 * raised, turned up about its hand from the same kind of stroke until its
 * head is MALLET_RAISED_DEG above it. The hands about shoulder width apart
 * (±MALLET_HAND_X). A mallet is drawn from just behind the fist (the butt
 * F_GRIP.x − 2 behind the grip point) to its head, never longer than the real
 * mallet (MALLET_REAL: the whole mallet, head included). It was a raised
 * mallet whose head sat level with its hand (a 20 mm stub on the marimba)
 * and, from above, mallets up to 646 mm long. Drawing defaults. */
export const MALLET_REAL: Readonly<Record<MalletInst, number>> = { vibe: 380, marimba: 380, xylo: 340, glock: 260 };
export const MALLET_STROKE_DEG = 22;
export const MALLET_RAISED_DEG = 35;
export const MALLET_HAND_X = 190;
/** The drawn butt behind the grip point (fistPaths draws it from x = 2). */
export const MALLET_BUTT = F_GRIP.x - 2;
export const malletHeadR = (inst: MalletInst) => (inst === 'glock' || inst === 'xylo' ? 14 : 19);
type P3 = { x: number; y: number; z: number };
export type MalletPose = { hand: P3; head: P3; strike: P3; len: number; bar: Bar };
/** [0] the right hand at the stroke, [1] the left hand raised. `len`: grip to head centre. */
export function malletPoses(L: Layout): [MalletPose, MalletPose] {
  const r = malletHeadR(L.row.inst);
  const len = MALLET_REAL[L.row.inst] - MALLET_BUTT - r;
  const nearest = (x: number) => L.naturals.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
  const one = (bar: Bar, handX: number, raised: number | null): MalletPose => {
    const strike = { x: bar.x, y: bar.yTop - r, z: bar.z };
    const e = (MALLET_STROKE_DEG * Math.PI) / 180;
    const plan = len * Math.cos(e);
    const dx = handX - strike.x;
    const hand = { x: handX, y: strike.y - len * Math.sin(e), z: strike.z - Math.sqrt(Math.max(0, plan * plan - dx * dx)) };
    let head = strike;
    if (raised != null) {
      const ux = (strike.x - hand.x) / plan;
      const uz = (strike.z - hand.z) / plan;
      const er = (raised * Math.PI) / 180;
      head = { x: hand.x + ux * len * Math.cos(er), y: hand.y - len * Math.sin(er), z: hand.z + uz * len * Math.cos(er) };
    }
    return { hand, head, strike, len, bar };
  };
  return [one(nearest(-MALLET_HAND_X + 40), -MALLET_HAND_X, null), one(nearest(MALLET_HAND_X - 40), MALLET_HAND_X, MALLET_RAISED_DEG)];
}
export type MalletFist = { body: SkPath; thumb: SkPath; nail: SkPath; lines: SkPath; butt: SkPath; front: SkPath; wrist: FPt; dir: number };

function fistPaths(wrist: FPt, dir: number, m: number, head: FPt): MalletFist {
  const c = Math.cos(dir);
  const sn = Math.sin(dir);
  const P = (x: number, y: number): FPt => ({ u: wrist.u + x * c - m * y * sn, v: wrist.v + x * sn + m * y * c });
  const smoothP = (pts: FPt[], closed = true) => {
    const q = Skia.PathBuilder.Make();
    const n = pts.length;
    const at = (i: number) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
    q.moveTo(pts[0].u, pts[0].v);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = at(i - 1);
      const p1 = at(i);
      const p2 = at(i + 1);
      const p3 = at(i + 2);
      q.cubicTo(p1.u + (p2.u - p0.u) / 6, p1.v + (p2.v - p0.v) / 6, p2.u - (p3.u - p1.u) / 6, p2.v - (p3.v - p1.v) / 6, p2.u, p2.v);
    }
    if (closed) q.close();
    return q.build();
  };
  // A tapered digit: the hull of circles along its joints (radius r0 → r1).
  const tube = (pts: [number, number][], r0: number, r1: number) => {
    let out: SkPath | null = null;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = P(pts[i][0], pts[i][1]);
      const b = P(pts[i + 1][0], pts[i + 1][1]);
      const ra = r0 + ((r1 - r0) * i) / (pts.length - 1);
      const rb = r0 + ((r1 - r0) * (i + 1)) / (pts.length - 1);
      const d = Math.hypot(b.u - a.u, b.v - a.v) || 1;
      const nx = -(b.v - a.v) / d;
      const ny = (b.u - a.u) / d;
      const qB = Skia.PathBuilder.Make();
      qB.moveTo(a.u + nx * ra, a.v + ny * ra);
      qB.lineTo(b.u + nx * rb, b.v + ny * rb);
      qB.lineTo(b.u - nx * rb, b.v - ny * rb);
      qB.lineTo(a.u - nx * ra, a.v - ny * ra);
      qB.close();
      const q = qB.build();
      const ca = Skia.PathBuilder.Make();
      ca.addCircle(a.u, a.v, ra);
      const cb = Skia.PathBuilder.Make();
      cb.addCircle(b.u, b.v, rb);
      let sq = Skia.Path.MakeFromOp(q, ca.build(), PathOp.Union) ?? q;
      sq = Skia.Path.MakeFromOp(sq, cb.build(), PathOp.Union) ?? sq;
      out = out ? Skia.Path.MakeFromOp(out, sq, PathOp.Union) ?? out : sq;
    }
    return out ?? make();
  };
  // The bare wrist out of the cuff (≈ 54 mm), widening into the heel.
  const wristCol = tube([[-26, 0], [6, 1]], 26, 29);
  // The back of the hand rising to the index knuckle; round the curled index
  // at the front; the palm side (the curled fingers' backs, the thenar) back
  // to the wrist.
  const palm = smoothP([P(-2, -27), P(40, -32), P(78, -37), P(96, -35), P(108, -22), P(104, 8), P(92, 30), P(70, 38), P(40, 36), P(14, 31), P(-2, 26)]);
  // The index finger seen from its side: the proximal phalanx forward from
  // the knuckle, the middle phalanx turning back under the shaft, the tip
  // tucked in against the thumb's base (r 11 → 8 mm).
  const index = tube([[92, -26], [124, -11], [124, 11], [110, 21]], 11.2, 8.4);
  // The middle, ring and little fingers curled below it, each a step back
  // and toward the palm side (the fist seen a little from the palm's side):
  // their middle knuckles a scalloped edge, the tips tucked in.
  const curled = [
    tube([[92, 14], [120, 24], [112, 39]], 11, 9),
    tube([[86, 24], [110, 35], [100, 47]], 10.5, 8.6),
    tube([[78, 32], [97, 43], [86, 52]], 9.4, 7.8),
  ];
  let body = Skia.Path.MakeFromOp(Skia.Path.MakeFromOp(wristCol, palm, PathOp.Union) ?? palm, index, PathOp.Union) ?? palm;
  for (const f of curled) body = Skia.Path.MakeFromOp(body, f, PathOp.Union) ?? body;
  // The thumb on top, along the shaft from the thenar to its tip just short
  // of where the shaft leaves the fist (r 13.5 → 9.6 mm).
  const tp: [number, number][] = [[50, fLineY(50) - 8], [74, fLineY(74) - 4], [98, fLineY(98) - 2], [111, fLineY(111) - 3]];
  const thumb = tube(tp, 13.5, 9.6);
  // The thumbnail: a rounded plate on the last bone, seen from above.
  const nail = tube([[tp[3][0] - 13, tp[3][1] - 0.5], [tp[3][0] - 1.5, tp[3][1] - 0.5]], 5.2, 4.6);
  const lines = make();
  // The index's middle knuckle, the thumb's joint crease, the knuckle ridge.
  const crease = (x: number, y: number, ax: number, ay: number) => {
    const a = P(x - ax, y - ay);
    const b = P(x + ax, y + ay);
    lines.moveTo(a.u, a.v);
    lines.lineTo(b.u, b.v);
  };
  crease(120, -8, 5, -6);
  crease(115, 27, 5, -4);
  crease(105, 38, 4.5, -4);
  crease(92, 45, 4, -3.5);
  crease(86, fLineY(86) - 3, 1.5, 9);
  lines.addPath(smoothP([P(60, -33), P(84, -35), P(98, -30)], false));
  // The shaft: the butt end under the heel (painted before the hand), the
  // length from inside the fist to the head (painted over the curled index,
  // under the thumb).
  const butt = Skia.PathBuilder.Make();
  const b0 = P(2, fLineY(2));
  const b1 = P(84, fLineY(84));
  butt.moveTo(b0.u, b0.v);
  butt.lineTo(b1.u, b1.v);
  const front = Skia.PathBuilder.Make();
  front.moveTo(b1.u, b1.v);
  front.lineTo(head.u, head.v);
  return { body, thumb, nail, lines, butt: butt.build(), front: front.build(), wrist, dir };
}

/** The back of the hand (local −y) for mirror m at direction dir. */
const fBack = (dir: number, m: number): FPt => ({ u: m * Math.sin(dir), v: -m * Math.cos(dir) });

/** A fist whose grip point sits ON the shaft at `grip`, the shaft running to
 *  `head`; `out`: the side the back of the hand faces. */
export function fistAtGrip(grip: FPt, head: FPt, out: FPt): MalletFist {
  const th = Math.atan2(head.v - grip.v, head.u - grip.u);
  const pick = [1, -1].map((m) => {
    const dir = th - m * F_PHI;
    const c = Math.cos(dir);
    const sn = Math.sin(dir);
    const wrist = { u: grip.u - (F_GRIP.x * c - m * F_GRIP.y * sn), v: grip.v - (F_GRIP.x * sn + m * F_GRIP.y * c) };
    const b = fBack(dir, m);
    return { m, dir, wrist, dot: b.u * out.u + b.v * out.v };
  }).sort((a, b) => b.dot - a.dot)[0];
  return fistPaths(pick.wrist, pick.dir, pick.m, head);
}

/** A fist on a FIXED wrist (the arm's), turned so its shaft reaches `head`. */
export function fistAtWrist(wrist: FPt, head: FPt, out: FPt): MalletFist {
  const pick = [1, -1].map((m) => {
    let th = Math.atan2(head.v - wrist.v, head.u - wrist.u);
    let dir = th;
    for (let i = 0; i < 12; i++) {
      dir = th - m * F_PHI;
      const g = { u: wrist.u + F_GRIP.x * Math.cos(dir) - m * F_GRIP.y * Math.sin(dir), v: wrist.v + F_GRIP.x * Math.sin(dir) + m * F_GRIP.y * Math.cos(dir) };
      th = Math.atan2(head.v - g.v, head.u - g.u);
    }
    const b = fBack(dir, m);
    return { m, dir, dot: b.u * out.u + b.v * out.v };
  }).sort((a, b) => b.dot - a.dot)[0];
  return fistPaths(wrist, pick.dir, pick.m, head);
}

/** The fists and their mallets, painted: the butt under the heel, the hand,
 *  the shaft over the curled index, the head, the thumb on top. */
function Fists({ fists, heads, r, look }: { fists: MalletFist[]; heads: { x: number; y: number }[]; r: number; look: Look }) {
  return (
    <>
      {fists.map((f, i) => (
        <Group key={`fb${i}`}>
          <Path path={f.butt} style="stroke" strokeWidth={11} strokeCap="round" color={INK} opacity={0.8} />
          <Path path={f.butt} style="stroke" strokeWidth={8} strokeCap="round" color={look.mallet.shaft} />
          <FigureMass path={f.body} tone="skin" />
          <Path path={f.front} style="stroke" strokeWidth={11} strokeCap="round" color={INK} opacity={0.8} />
          <Path path={f.front} style="stroke" strokeWidth={8} strokeCap="round" color={look.mallet.shaft} />
        </Group>
      ))}
      {heads.map((h) => (
        <MalletHead key={`m${h.x}`} x={h.x} y={h.y} r={r} look={look} />
      ))}
      {fists.map((f, i) => (
        <Group key={`ft${i}`}>
          <FigureMass path={f.thumb} tone="skin" />
          <Path path={f.nail} color={FIGURE_TONES.skin.rim} opacity={0.55} />
          <Path path={f.lines} style="stroke" strokeWidth={1.8} strokeCap="round" color={FIGURE_TONES.skin.edge} opacity={0.7} />
        </Group>
      ))}
    </>
  );
}

/* ── palette: house tokens + material ramps (light from the upper left) ── */
export const INK = '#08080a';
const AMBER = '#ffc64d';
type Look = { bar: [string, string, string]; barHi: string; barLo: string; grain: string | null; tube: [string, string, string]; tubeHi: string; frame: [string, string, string]; mallet: { head: [string, string]; shaft: string; yarn: boolean } };
export const LOOK: Record<MalletInst, Look> = {
  vibe: { bar: ['#f2f4f8', '#c5cad3', '#7f8590'], barHi: '#ffffff', barLo: '#4d525c', grain: null, tube: ['#f6e6bf', '#c9a764', '#6f5424'], tubeHi: '#fff6dc', frame: ['#3b3e46', '#24262c', '#121317'], mallet: { head: ['#6f8fd0', '#2c3f6e'], shaft: '#d9c08a', yarn: true } },
  marimba: { bar: ['#c0643f', '#843a22', '#4a1b0e'], barHi: '#f0a27a', barLo: '#2a0e06', grain: '#2d0f07', tube: ['#5c616b', '#2a2d34', '#101115'], tubeHi: '#a7adb8', frame: ['#4a3426', '#2d1f16', '#170f0a'], mallet: { head: ['#e8e3d6', '#8b8577'], shaft: '#d9c08a', yarn: true } },
  xylo: { bar: ['#cf7449', '#93462a', '#561f10'], barHi: '#f7b38c', barLo: '#2e1006', grain: '#33130a', tube: ['#efdcb9', '#bc9d69', '#6e5532'], tubeHi: '#fff4de', frame: ['#c7a978', '#8d7148', '#4f3c22'], mallet: { head: ['#ff8a6a', '#a3341c'], shaft: '#e3cf9c', yarn: false } },
  glock: { bar: ['#ffffff', '#d5dae3', '#7d8591'], barHi: '#ffffff', barLo: '#3f444e', grain: null, tube: ['#f1f3f7', '#aab1bc', '#5a606b'], tubeHi: '#ffffff', frame: ['#3b3e46', '#24262c', '#121317'], mallet: { head: ['#fff1c2', '#b8902f'], shaft: '#e3cf9c', yarn: false } },
};
const CHROME = ['#3a3d45', '#eef1f6', '#9aa0ab', '#4a4e57'];
const RUBBER = '#16171b';
const FLOOR = ['#202128', '#141519', '#0b0b0e'];
const FELT = ['#ece4d0', '#c9bea4', '#8f846c'];
const WOOD_CASE = ['#a06a3a', '#6e4421', '#3b2410'];
const CASE_FELT = '#3a2a4a';

/* ── the side view (front elevation from the audience) ── */
type Cyl = { body: SkPath; hi: SkPath; lo: SkPath; rim: SkPath; cap: SkPath };
function cylinders(tubes: readonly Tube[]): Cyl {
  const c: Cyl = { body: make(), hi: make(), lo: make(), rim: make(), cap: make() };
  for (const t of tubes) {
    const r = t.d / 2;
    if (t.kind === 'helmholtz') {
      // A wide box (seen from the front: its width across x).
      rrect(c.body, t.x - r, t.yTop, t.x + r, t.yBot, 6);
      rect(c.hi, t.x - r + 2, t.yTop + 4, t.x - r + r * 0.45, t.yBot - 6);
      rect(c.lo, t.x + r * 0.55, t.yTop + 4, t.x + r - 2, t.yBot - 6);
      rect(c.cap, t.x - r, t.yBot - 10, t.x + r, t.yBot);
    } else {
      rrect(c.body, t.x - r, t.yTop, t.x + r, t.yBot, Math.min(r * 0.5, 6));
      rect(c.hi, t.x - r * 0.62, t.yTop + 3, t.x - r * 0.22, t.yBot - 3);
      rect(c.lo, t.x + r * 0.45, t.yTop + 3, t.x + r - 1, t.yBot - 3);
      rect(c.cap, t.x - r, t.yBot - Math.min(8, (t.yBot - t.yTop) * 0.3), t.x + r, t.yBot);
    }
    seg(c.rim, t.x - r, t.yTop + 1, t.x + r, t.yTop + 1);
  }
  return c;
}
type BarFaces = { body: SkPath; hi: SkPath; lo: SkPath; grain: SkPath };
function barEnds(bars: readonly Bar[]): BarFaces {
  const f: BarFaces = { body: make(), hi: make(), lo: make(), grain: make() };
  for (const b of bars) {
    const x0 = b.x - b.w / 2;
    const x1 = b.x + b.w / 2;
    rrect(f.body, x0, b.yTop, x1, b.yTop + b.t, Math.min(2.5, b.t * 0.25));
    rect(f.hi, x0 + 1, b.yTop + 0.6, x1 - 1, b.yTop + Math.max(1.6, b.t * 0.18));
    rect(f.hi, x0 + 0.6, b.yTop + 1, x0 + Math.max(1.6, b.w * 0.06), b.yTop + b.t - 1);
    rect(f.lo, x0 + 1, b.yTop + b.t - Math.max(1.4, b.t * 0.16), x1 - 1, b.yTop + b.t - 0.4);
    // End grain: two short arcs on a wooden bar's end.
    oval(f.grain, b.x + b.w * 0.12, b.yTop + b.t * 0.55, b.w * 0.18, b.t * 0.22);
  }
  return f;
}

type SideBuilt = {
  kind: 'side';
  floorBand: SkPath;
  shadow: SkPath;
  tubesBack: Cyl;
  tubesFront: Cyl;
  nat: BarFaces;
  acc: BarFaces;
  rail: SkPath;
  posts: SkPath;
  ends: SkPath;
  endsHi: SkPath;
  legs: SkPath;
  stretcher: SkPath;
  wheels: { x: number; y: number }[];
  damper: SkPath | null;
  pedal: SkPath | null;
  pedalRod: SkPath | null;
  shafts: SkPath | null;
  fanDiscs: SkPath | null;
  motor: SkPath | null;
  belt: SkPath | null;
  gas: SkPath | null;
  caseBody: SkPath | null;
  caseRim: SkPath | null;
  lid: SkPath | null;
  lidRail: SkPath | null;
  table: SkPath | null;
  tableLegs: SkPath | null;
  player: { head: { x: number; y: number }; body: SkPath; arms: SkPath; pose: PlayerPose };
  mallets: { shafts: SkPath; heads: { x: number; y: number }[]; fists: MalletFist[] };
  yFloor: number;
  barTop: number;
};

function buildSide(G: MalletGeom, v: VariantId): SideBuilt {
  const L = G.layouts[v];
  const row = L.row;
  const yF = G.floor[v];
  const tNat = Math.max(...L.naturals.map((b) => b.t));
  const floorBand = rect(make(), L.xHigh - 600, yF, L.xLow + 600, yF + 60);
  const shadow = oval(make(), (L.xLow + L.xHigh) / 2, yF - 4, (L.xLow - L.xHigh) / 2 + 60, 26);
  const tubesBack = cylinders(L.tubes.filter((t) => t.z < 0));
  const tubesFront = cylinders(L.tubes.filter((t) => t.z > 0));
  const nat = barEnds(L.naturals);
  const acc = barEnds(L.accidentals);
  // The rail under the bars (the near one is hidden: the far rail shows), and
  // the posts between the far row's bars.
  const railY = L.yNat + tNat + 4;
  const rail = row.stand === 'frame' ? rect(make(), L.xHigh + 40, railY, L.xLow - 40, railY + 16) : make();
  const posts = make();
  if (row.stand === 'frame') {
    for (let i = 0; i < L.accidentals.length - 1; i++) {
      const a = L.accidentals[i];
      const b = L.accidentals[i + 1];
      const x = (a.x - a.w / 2 + b.x + b.w / 2) / 2;
      if (Math.abs(a.x - b.x) < (a.w + b.w) * 0.75) seg(posts, x, railY, x, a.yTop + a.t * 0.5);
    }
  }
  const ends = make();
  const endsHi = make();
  const legs = make();
  const stretcher = make();
  const wheels: { x: number; y: number }[] = [];
  let gas: SkPath | null = null;
  if (row.stand === 'frame') {
    const fr = frameEnds(L, yF);
    for (const s of [fr.low, fr.high]) {
      if (s.kind !== 'box') continue;
      // The end board (to 45 % of the way down), a leg below it, a caster.
      const x0 = s.min.x;
      const x1 = s.max.x;
      const yb = s.min.y + (yF - s.min.y) * 0.42;
      rrect(ends, x0, s.min.y, x1, yb, 8);
      rect(endsHi, x0 + 4, s.min.y + 6, x0 + 12, yb - 8);
      const xc = (x0 + x1) / 2;
      rrect(legs, xc - 14, yb - 4, xc + 14, yF - 62, 5);
      rrect(legs, xc - 30, yF - 70, xc + 30, yF - 52, 4); // the caster's fork plate
      wheels.push({ x: xc, y: yF - 30 });
    }
    if (fr.stretcher.kind === 'box') rrect(stretcher, fr.stretcher.min.x, fr.stretcher.min.y, fr.stretcher.max.x, fr.stretcher.max.y, 8);
    if (row.extras.gasSpring) {
      gas = make();
      for (const s of [fr.low, fr.high]) {
        if (s.kind !== 'box') continue;
        const xc = (s.min.x + s.max.x) / 2;
        const yb = s.min.y + (yF - s.min.y) * 0.42;
        rrect(gas, xc - 20, yb + 30, xc + 20, yb + 30 + (yF - yb) * 0.42, 9);
      }
    }
  }
  const ex = G.extras[v];
  let damper: SkPath | null = null;
  let pedal: SkPath | null = null;
  let pedalRod: SkPath | null = null;
  if (ex.damper && ex.damper.kind === 'box') {
    damper = rrect(make(), ex.damper.min.x, ex.damper.min.y, ex.damper.max.x, ex.damper.max.y, 6);
  }
  if (ex.pedal && ex.pedal.kind === 'box') {
    pedal = make();
    rrect(pedal, ex.pedal.min.x, yF - 46, ex.pedal.max.x, yF - 22, 6);
    rrect(pedal, ex.pedal.min.x + 40, yF - 22, ex.pedal.max.x - 40, yF - 4, 4);
    pedalRod = seg(make(), 0, yF - 46, 0, (ex.damper && ex.damper.kind === 'box' ? ex.damper.max.y : railY) + 2);
  }
  let shafts: SkPath | null = null;
  let fanDiscs: SkPath | null = null;
  let motor: SkPath | null = null;
  let belt: SkPath | null = null;
  if (row.extras.fans && L.tubes.length) {
    shafts = make();
    fanDiscs = make();
    const yS = L.tubes[0].yTop + 9;
    seg(shafts, L.xHigh + 60, yS, L.xLow - 160, yS);
    for (const t of L.tubes) oval(fanDiscs, t.x, yS, t.d * 0.44, t.d * 0.13);
  }
  if (ex.motor && ex.motor.kind === 'box') {
    motor = make();
    rrect(motor, ex.motor.min.x, ex.motor.min.y, ex.motor.max.x, ex.motor.max.y, 10);
    belt = make();
    const yS = L.tubes[0].yTop + 9;
    const xp = (ex.motor.min.x + ex.motor.max.x) / 2;
    seg(belt, xp - 26, ex.motor.min.y + 20, L.xLow - 172, yS - 6);
    seg(belt, xp + 26, ex.motor.min.y + 20, L.xLow - 148, yS + 6);
  }
  let caseBody: SkPath | null = null;
  let caseRim: SkPath | null = null;
  let lid: SkPath | null = null;
  let lidRail: SkPath | null = null;
  let table: SkPath | null = null;
  let tableLegs: SkPath | null = null;
  if (ex.caseBase && ex.caseBase.kind === 'box' && ex.lid && ex.lid.kind === 'box' && ex.table && ex.table.kind === 'box') {
    caseBody = rrect(make(), ex.caseBase.min.x, ex.caseBase.min.y, ex.caseBase.max.x, ex.caseBase.max.y, 6);
    caseRim = rect(make(), ex.caseBase.min.x + 6, ex.caseBase.min.y, ex.caseBase.max.x - 6, ex.caseBase.min.y + 6);
    lid = rrect(make(), ex.lid.min.x, ex.lid.min.y, ex.lid.max.x, ex.lid.max.y, 8);
    lidRail = rect(make(), ex.lid.min.x + 30, ex.lid.min.y + 30, ex.lid.max.x - 30, ex.lid.max.y - 30);
    table = rrect(make(), ex.table.min.x, ex.table.min.y, ex.table.max.x, ex.table.max.y, 5);
    tableLegs = make();
    for (const x of [ex.table.min.x + 40, ex.table.max.x - 80]) rect(tableLegs, x, ex.table.max.y, x + 40, yF);
  }
  // The player BEHIND the keyboard (faint: we look through to them), and
  // two mallets: one striking, one raised.
  const yHead = yF - 1620;
  const body = make();
  rrect(body, -230, yHead + 120, 230, L.yNat + 40, 90);
  // The two mallets (malletPoses: the same 3D pose the plan draws), seen
  // from the audience: the stroke's comes down toward us onto its bar, the
  // raised one stands up out of its fist.
  const [mA, mB] = malletPoses(L);
  const arms = Skia.PathBuilder.Make();
  arms.moveTo(-200, yHead + 170);
  arms.quadTo(-300, mA.hand.y - 100, mA.hand.x, mA.hand.y);
  arms.moveTo(200, yHead + 170);
  arms.quadTo(320, mB.hand.y - 100, mB.hand.x, mB.hand.y);
  const shaftsM = make();
  const hA = { x: mA.head.x, y: mA.head.y };
  const hB = { x: mB.head.x, y: mB.head.y };
  seg(shaftsM, mA.hand.x, mA.hand.y, hA.x, hA.y);
  seg(shaftsM, mB.hand.x, mB.hand.y, hB.x, hB.y);
  // Each fist closed ON its mallet (owner 2026-10-15): the arm's own wrist,
  // the hand turned so the shaft runs through the fist to its head; the back
  // of the hand out and up (the audience sees the fists from the front).
  const frontPose = metalFrontPose([[mA.hand.x, mA.hand.y - yF], [mB.hand.x, mB.hand.y - yF]]);
  const frontFists = [
    fistAtWrist({ u: frontPose.handR.wrist.u, v: frontPose.handR.wrist.v + yF }, { u: hA.x, v: hA.y }, { u: -1, v: -0.6 }),
    fistAtWrist({ u: frontPose.handL.wrist.u, v: frontPose.handL.wrist.v + yF }, { u: hB.x, v: hB.y }, { u: 1, v: -0.6 }),
  ];
  return {
    kind: 'side',
    floorBand,
    shadow,
    tubesBack,
    tubesFront,
    nat,
    acc,
    rail,
    posts,
    ends,
    endsHi,
    legs,
    stretcher,
    wheels,
    damper,
    pedal,
    pedalRod,
    shafts,
    fanDiscs,
    motor,
    belt,
    gas,
    caseBody,
    caseRim,
    lid,
    lidRail,
    table,
    tableLegs,
    // The player as the house figure (figure pass 2026-10-15: a faint block
    // with stroked arms, the mallets starting in mid-air): a standing adult
    // seen from the audience, each hand CLOSED on its mallet's handle end.
    // (Frame: the floor at v = 0; drawn shifted down to yF.)
    player: { head: { x: 0, y: yHead }, body, arms: arms.build(), pose: frontPose },
    mallets: { shafts: shaftsM, heads: [hA, hB], fists: frontFists },
    yFloor: yF,
    barTop: L.yAcc,
  };
}

/** The player from above as the house figure (figure pass 2026-10-15),
 *  chest toward +v (the audience), each hand over its mallet's handle end. */
function topPlayer(zP: number, fists: MalletFist[]): PlayerPose {
  const Pz = (x: number, z: number) => pt(x, z);
  // The arm ends at its fist's own wrist (the fist is drawn by the art, on
  // the shaft — the figure's hands are not drawn).
  const hand = (f: MalletFist, _e: { u: number; v: number }) => ({ wrist: Pz(f.wrist.u, f.wrist.v), dir: f.dir, kind: 'grip' as const });
  const [a, b] = fists;
  const eR = Pz(-248, zP + 140);
  const eL = Pz(256, zP + 132);
  return {
    view: 'above',
    posture: 'standing',
    head: { c: Pz(0, zP - 14), r: BODY.headH / 2 },
    neck: Pz(0, zP),
    shoulderR: Pz(-BODY.shoulderHalf, zP + 4),
    shoulderL: Pz(BODY.shoulderHalf, zP + 4),
    elbowR: eR,
    elbowL: eL,
    handR: hand(a, eR),
    handL: hand(b, eL),
    hipR: Pz(-100, zP - 10),
    hipL: Pz(100, zP - 10),
    kneeR: Pz(-100, zP + 10),
    kneeL: Pz(100, zP + 10),
    footR: Pz(-110, zP + 90),
    footL: Pz(110, zP + 90),
    floor: null,
  };
}

/* ── the top view (plan; the player at the top, the audience below) ── */
type BarsTop = { body: SkPath; hi: SkPath; lo: SkPath; grain: SkPath; holes: SkPath; shadow: SkPath };
function barsTop(bars: readonly Bar[], lift: number, wood: boolean): BarsTop {
  const f: BarsTop = { body: make(), hi: make(), lo: make(), grain: make(), holes: make(), shadow: make() };
  for (const b of bars) {
    const x0 = b.x - b.w / 2;
    const x1 = b.x + b.w / 2;
    const z0 = b.z - b.L / 2;
    const z1 = b.z + b.L / 2;
    const r = Math.min(4, b.w * 0.12);
    rrect(f.body, x0, z0, x1, z1, r);
    rrect(f.shadow, x0 + lift * 0.5, z0 + lift, x1 + lift * 0.5, z1 + lift, r);
    // Upper-left light: the −x edge and the −z end lit, +x and +z in shade.
    rect(f.hi, x0 + 0.8, z0 + 2, x0 + Math.max(2.4, b.w * 0.14), z1 - 2);
    rect(f.hi, x0 + 2, z0 + 0.8, x1 - 2, z0 + 3.2);
    rect(f.lo, x1 - Math.max(2.2, b.w * 0.12), z0 + 2, x1 - 0.8, z1 - 2);
    rect(f.lo, x0 + 2, z1 - 3.2, x1 - 2, z1 - 0.8);
    if (wood) {
      for (const k of [0.3, 0.52, 0.71]) seg(f.grain, x0 + b.w * k, z0 + 8, x0 + b.w * (k + 0.04), z1 - 8);
    }
    for (const zf of [NODE_FRAC, 1 - NODE_FRAC]) f.holes.addCircle(b.x, z0 + zf * b.L, Math.min(3.2, b.w * 0.09));
  }
  return f;
}
/** The cords through the still points, one line per row and side, and the
 *  posts between neighbouring bars. */
function cordsTop(bars: readonly Bar[]): { cords: SkPath; posts: { x: number; z: number }[] } {
  const cords = Skia.PathBuilder.Make();
  const posts: { x: number; z: number }[] = [];
  const s = [...bars].sort((a, b) => b.x - a.x);
  for (const zf of [NODE_FRAC, 1 - NODE_FRAC]) {
    s.forEach((b, i) => {
      const z = b.z - b.L / 2 + zf * b.L;
      if (i === 0) cords.moveTo(b.x + b.w / 2 + 14, z);
      cords.lineTo(b.x, z);
      const n = s[i + 1];
      if (n && b.x - n.x < (b.w + n.w) * 0.8) posts.push({ x: (b.x - b.w / 2 + n.x + n.w / 2) / 2, z: (z + (n.z - n.L / 2 + zf * n.L)) / 2 });
      if (!n) cords.lineTo(b.x - b.w / 2 - 14, z);
    });
  }
  return { cords: cords.build(), posts };
}

type TopBuilt = {
  kind: 'top';
  frameShadow: SkPath;
  rails: SkPath;
  railsHi: SkPath;
  endBoards: SkPath;
  casters: SkPath;
  damper: SkPath | null;
  pedal: SkPath | null;
  motor: SkPath | null;
  nat: BarsTop;
  acc: BarsTop;
  cords: SkPath;
  posts: { x: number; z: number }[];
  caseOuter: SkPath | null;
  caseFelt: SkPath | null;
  lid: SkPath | null;
  table: SkPath | null;
  player: { shoulders: SkPath; arms: SkPath; head: { x: number; z: number }; pose: PlayerPose };
  mallets: { shafts: SkPath; heads: { x: number; z: number }[]; fists: MalletFist[] };
};

function buildTop(G: MalletGeom, v: VariantId): TopBuilt {
  const L = G.layouts[v];
  const row = L.row;
  const wood = row.inst === 'marimba' || row.inst === 'xylo';
  const frameShadow = Skia.PathBuilder.Make();
  const rails = Skia.PathBuilder.Make();
  const railsHi = make();
  const endBoards = make();
  const casters = make();
  if (row.stand === 'frame') {
    const hzL = L.halfDepth(L.xLow);
    const hzH = L.halfDepth(L.xHigh);
    frameShadow.moveTo(L.xHigh + 20, -hzH + 30);
    frameShadow.lineTo(L.xLow + 20, -hzL + 30);
    frameShadow.lineTo(L.xLow + 20, hzL + 30);
    frameShadow.lineTo(L.xHigh + 20, hzH + 30);
    frameShadow.close();
    // The near (player-side) and far rails follow the trapezoid's edges.
    for (const s of [-1, 1]) {
      const a = { x: L.xHigh + 40, z: s * (hzH - 34) };
      const b = { x: L.xLow - 40, z: s * (hzL - 34) };
      const n = 18;
      rails.moveTo(a.x, a.z - n);
      rails.lineTo(b.x, b.z - n);
      rails.lineTo(b.x, b.z + n);
      rails.lineTo(a.x, a.z + n);
      rails.close();
      seg(railsHi, a.x, a.z - n + 3, b.x, b.z - n + 3);
    }
    for (const [x0, x1, hz] of [[L.xLow - 55, L.xLow, hzL], [L.xHigh, L.xHigh + 55, hzH]] as const) {
      rrect(endBoards, x0, -hz, x1, hz, 10);
      for (const s of [-1, 1]) rrect(casters, (x0 + x1) / 2 - 26, s * (hz - 20) - 30, (x0 + x1) / 2 + 26, s * (hz - 20) + 30, 8);
    }
  }
  const ex = G.extras[v];
  const damper = ex.damper && ex.damper.kind === 'box' ? rrect(make(), ex.damper.min.x, ex.damper.min.z, ex.damper.max.x, ex.damper.max.z, 6) : null;
  const pedal = ex.pedal && ex.pedal.kind === 'box' ? rrect(make(), ex.pedal.min.x, ex.pedal.min.z, ex.pedal.max.x, ex.pedal.max.z, 10) : null;
  const motor = ex.motor && ex.motor.kind === 'box' ? rrect(make(), ex.motor.min.x, ex.motor.min.z, ex.motor.max.x, ex.motor.max.z, 12) : null;
  const nat = barsTop(L.naturals, 6, wood);
  const acc = barsTop(L.accidentals, 10, wood);
  const cN = cordsTop(L.naturals);
  const cA = cordsTop(L.accidentals);
  const cords = Skia.PathBuilder.Make();
  cords.addPath(cN.cords);
  cords.addPath(cA.cords);
  let caseOuter: SkPath | null = null;
  let caseFelt: SkPath | null = null;
  let lid: SkPath | null = null;
  let table: SkPath | null = null;
  if (ex.caseBase && ex.caseBase.kind === 'box' && ex.lid && ex.lid.kind === 'box' && ex.table && ex.table.kind === 'box') {
    table = rrect(make(), ex.table.min.x, ex.table.min.z, ex.table.max.x, ex.table.max.z, 10);
    caseOuter = rrect(make(), ex.caseBase.min.x, ex.caseBase.min.z, ex.caseBase.max.x, ex.caseBase.max.z, 12);
    caseFelt = rrect(make(), ex.caseBase.min.x + 22, ex.caseBase.min.z + 22, ex.caseBase.max.x - 22, ex.caseBase.max.z - 22, 6);
    lid = rrect(make(), ex.lid.min.x, ex.lid.min.z, ex.lid.max.x, ex.lid.max.z, 4);
  }
  // The player from above, at the top, arms reaching in to two bars.
  const zP = L.zPlayer;
  const shoulders = oval(make(), 0, zP, 240, 125);
  const [mA, mB] = malletPoses(L);
  const handA = { x: mA.hand.x, z: mA.hand.z };
  const handB = { x: mB.hand.x, z: mB.hand.z };
  const arms = Skia.PathBuilder.Make();
  arms.moveTo(-190, zP + 30);
  arms.quadTo(-230, zP + 170, handA.x, handA.z);
  arms.moveTo(190, zP + 30);
  arms.quadTo(240, zP + 160, handB.x, handB.z);
  const shafts = make();
  const hA = { x: mA.head.x, z: mA.head.z };
  const hB = { x: mB.head.x, z: mB.head.z };
  seg(shafts, handA.x, handA.z, hA.x, hA.z);
  seg(shafts, handB.x, handB.z, hB.x, hB.z);
  // Each fist closed ON its mallet at the hand's grip point (owner
  // 2026-10-15): the back of the hand out to the side, the palm turned in.
  const fists = [fistAtGrip({ u: handA.x, v: handA.z }, { u: hA.x, v: hA.z }, { u: -1, v: 0 }), fistAtGrip({ u: handB.x, v: handB.z }, { u: hB.x, v: hB.z }, { u: 1, v: 0 })];
  return {
    kind: 'top',
    frameShadow: frameShadow.build(),
    rails: rails.build(),
    railsHi,
    endBoards,
    casters,
    damper,
    pedal,
    motor,
    nat,
    acc,
    cords: cords.build(),
    posts: [...cN.posts, ...cA.posts],
    caseOuter,
    caseFelt,
    lid,
    table,
    player: { shoulders, arms: arms.build(), head: { x: 0, z: zP }, pose: topPlayer(zP, fists) },
    mallets: { shafts, heads: [hA, hB], fists },
  };
}

const built = new Map<string, SideBuilt | TopBuilt>();
function getBuilt(G: MalletGeom, v: VariantId, view: ViewId): SideBuilt | TopBuilt {
  const k = `${G.fam.p}:${v}:${view}`;
  let b = built.get(k);
  if (!b) {
    b = view === 'side' ? buildSide(G, v) : buildTop(G, v);
    built.set(k, b);
  }
  return b;
}

/* ── pieces ── */
function Cylinders({ c, look, y0, y1, front }: { c: Cyl; look: Look; y0: number; y1: number; front: boolean }) {
  return (
    <>
      <Path path={c.body}>
        <LinearGradient start={vec(0, y0)} end={vec(0, y1)} colors={front ? [look.tube[0], look.tube[1], look.tube[2]] : [look.tube[1], look.tube[2], '#0d0d10']} />
      </Path>
      <Path path={c.hi} color={look.tubeHi} opacity={front ? 0.55 : 0.28} />
      <Path path={c.lo} color="#000" opacity={front ? 0.35 : 0.45} />
      <Path path={c.cap} color="#000" opacity={0.35} />
      <Path path={c.body} style="stroke" strokeWidth={0.9} color={INK} opacity={0.85} />
      <Path path={c.rim} style="stroke" strokeWidth={1.4} color={look.tubeHi} opacity={front ? 0.8 : 0.45} />
    </>
  );
}
function BarRow({ f, look, y0, y1, front }: { f: BarFaces; look: Look; y0: number; y1: number; front: boolean }) {
  return (
    <>
      <Path path={f.body}>
        <LinearGradient start={vec(0, y0)} end={vec(0, y1)} colors={front ? look.bar : [look.bar[1], look.bar[2], look.barLo]} />
      </Path>
      {look.grain ? <Path path={f.grain} style="stroke" strokeWidth={0.6} color={look.grain} opacity={0.6} /> : null}
      <Path path={f.hi} color={look.barHi} opacity={front ? 0.8 : 0.45} />
      <Path path={f.lo} color={look.barLo} opacity={0.7} />
      <Path path={f.body} style="stroke" strokeWidth={0.8} color={INK} />
    </>
  );
}
function MalletHead({ x, y, r, look }: { x: number; y: number; r: number; look: Look }) {
  return (
    <>
      <Circle cx={x + 3} cy={y + 4} r={r} color="#000" opacity={0.4}>
        <BlurMask blur={4} style="normal" />
      </Circle>
      <Circle cx={x} cy={y} r={r}>
        <RadialGradient c={vec(x - r * 0.4, y - r * 0.45)} r={r * 1.5} colors={look.mallet.head} />
      </Circle>
      {look.mallet.yarn ? <Circle cx={x} cy={y} r={r * 0.62} style="stroke" strokeWidth={0.8} color="#000" opacity={0.25} /> : null}
      <Circle cx={x} cy={y} r={r} style="stroke" strokeWidth={0.9} color={INK} />
    </>
  );
}

function Side({ b, look, inst, v2, L, yF }: { b: SideBuilt; look: Look; inst: MalletInst } & V2Props) {
  const headR = malletHeadR(inst);
  const yTubes0 = b.barTop;
  const yTubes1 = b.yFloor;
  return (
    <Group>
      {/* Floor and the contact shadow. */}
      <Path path={b.floorBand}>
        <LinearGradient start={vec(0, b.yFloor)} end={vec(0, b.yFloor + 60)} colors={FLOOR} />
      </Path>
      <Path path={b.shadow} color="#000" opacity={0.55}>
        <BlurMask blur={16} style="normal" />
      </Path>

      {/* The player, behind the keyboard (quiet: we look past them to the bars). */}
      {v2 ? (
        // (the new look: one person, one tone — the body and the arms recede alike)
        <MalletPlayerV2 L={L} yF={yF} poses={malletPoses(L)} who={malletPlayerOf(inst)} view="side" part="body" shaftColor={look.mallet.shaft} dim={PLAYER_DIM_V2} />
      ) : (
        <Group transform={[{ translateY: b.yFloor }]}>
          <PlayerBehind pose={b.player.pose} dim={0.42} />
        </Group>
      )}

      {/* A table under a case model. */}
      {b.table && b.tableLegs ? (
        <>
          <Path path={b.tableLegs}>
            <LinearGradient start={vec(0, 0)} end={vec(40, 0)} colors={['#4a4e57', '#2a2c32']} />
          </Path>
          <Path path={b.table}>
            <LinearGradient start={vec(0, b.barTop)} end={vec(0, b.yFloor)} colors={['#6e7380', '#3a3d45', '#1c1d22']} />
          </Path>
          <Path path={b.table} style="stroke" strokeWidth={1.2} color={INK} />
        </>
      ) : null}

      {/* The frame: legs, casters, the stretcher (behind the tubes). */}
      <Path path={b.legs}>
        <LinearGradient start={vec(0, b.barTop)} end={vec(0, b.yFloor)} colors={CHROME} />
      </Path>
      <Path path={b.legs} style="stroke" strokeWidth={1} color={INK} />
      {b.gas ? (
        <>
          <Path path={b.gas}>
            <LinearGradient start={vec(-20, 0)} end={vec(20, 0)} colors={['#1d1e23', '#5b5f69', '#202227']} />
          </Path>
          <Path path={b.gas} style="stroke" strokeWidth={1} color={INK} />
        </>
      ) : null}
      {b.wheels.map((w) => (
        <Group key={`w${w.x}`}>
          <Circle cx={w.x} cy={w.y} r={30} color={RUBBER} />
          <Circle cx={w.x} cy={w.y} r={30} style="stroke" strokeWidth={2} color="#3d4049" />
          <Circle cx={w.x} cy={w.y} r={9}>
            <RadialGradient c={vec(w.x - 3, w.y - 3)} r={11} colors={['#eef1f6', '#7d828d']} />
          </Circle>
        </Group>
      ))}
      <Path path={b.stretcher}>
        <LinearGradient start={vec(0, b.yFloor - 150)} end={vec(0, b.yFloor - 110)} colors={look.frame} />
      </Path>
      <Path path={b.stretcher} style="stroke" strokeWidth={1} color={INK} />

      {/* The pedal at the player's feet, its rod up to the damper. */}
      {b.pedal ? (
        <>
          {b.pedalRod ? <Path path={b.pedalRod} style="stroke" strokeWidth={7} strokeCap="round" color="#2a2c32" /> : null}
          {b.pedalRod ? <Path path={b.pedalRod} style="stroke" strokeWidth={2.2} strokeCap="round" color="#c6cad4" opacity={0.6} /> : null}
          <Path path={b.pedal}>
            <LinearGradient start={vec(-150, b.yFloor - 46)} end={vec(150, b.yFloor)} colors={['#6b707b', '#30323a', '#15161a']} />
          </Path>
          <Path path={b.pedal} style="stroke" strokeWidth={1} color={INK} />
        </>
      ) : null}

      {/* RESONATORS: the far row's tubes first (behind), darker. */}
      <Cylinders c={b.tubesBack} look={look} y0={yTubes0} y1={yTubes1} front={false} />

      {/* The damper bar and the fans' shafts sit at the tube tops. */}
      {b.damper ? (
        <>
          <Path path={b.damper}>
            <LinearGradient start={vec(0, b.barTop)} end={vec(0, b.barTop + 60)} colors={FELT} />
          </Path>
          <Path path={b.damper} style="stroke" strokeWidth={0.8} color="#4e4636" />
        </>
      ) : null}
      {b.shafts ? <Path path={b.shafts} style="stroke" strokeWidth={6} strokeCap="round" color="#2a2c32" /> : null}
      {b.shafts ? <Path path={b.shafts} style="stroke" strokeWidth={1.8} strokeCap="round" color="#d9dde5" opacity={0.75} /> : null}

      <Cylinders c={b.tubesFront} look={look} y0={yTubes0} y1={yTubes1} front />
      {b.fanDiscs ? (
        <>
          <Path path={b.fanDiscs} color="#c6cad4" opacity={0.85} />
          <Path path={b.fanDiscs} style="stroke" strokeWidth={0.7} color={INK} />
        </>
      ) : null}

      {/* The motor under the low end, its belt to the shafts. */}
      {b.motor ? (
        <>
          {b.belt ? <Path path={b.belt} style="stroke" strokeWidth={3} color="#15161a" /> : null}
          <Path path={b.motor} color="#000" opacity={0.45}>
            <BlurMask blur={6} style="normal" />
          </Path>
          <Path path={b.motor}>
            <LinearGradient start={vec(0, b.barTop)} end={vec(0, b.barTop + 220)} colors={['#4a4d56', '#24262c', '#101114']} />
          </Path>
          <Path path={b.motor} style="stroke" strokeWidth={1.2} color={INK} />
        </>
      ) : null}

      {/* End boards (the front edges of the end assemblies). */}
      <Path path={b.ends}>
        <LinearGradient start={vec(0, b.barTop)} end={vec(0, b.yFloor)} colors={look.frame} />
      </Path>
      <Path path={b.endsHi} color="#ffffff" opacity={0.12} />
      <Path path={b.ends} style="stroke" strokeWidth={1.2} color={INK} />

      {/* The case (on its table) holds the bars of a case model. */}
      {b.caseBody ? (
        <>
          <Path path={b.caseBody}>
            <LinearGradient start={vec(0, b.barTop)} end={vec(0, b.barTop + 100)} colors={WOOD_CASE} />
          </Path>
          {b.caseRim ? <Path path={b.caseRim} color={CASE_FELT} /> : null}
          <Path path={b.caseBody} style="stroke" strokeWidth={1.2} color={INK} />
        </>
      ) : null}

      {/* THE BARS: naturals (the player's row) behind, accidentals in front and higher. */}
      <Path path={b.rail}>
        <LinearGradient start={vec(0, b.barTop)} end={vec(0, b.barTop + 60)} colors={look.frame} />
      </Path>
      <Path path={b.posts} style="stroke" strokeWidth={1.6} color="#9aa0ab" />
      <BarRow f={b.nat} look={look} y0={b.barTop} y1={b.barTop + 45} front={false} />
      <BarRow f={b.acc} look={look} y0={b.barTop} y1={b.barTop + 30} front />

      {/* The open lid of a case model stands on the audience side: seen
          through (a translucent panel), so the bars behind it stay visible. */}
      {b.lid ? (
        <>
          <Path path={b.lid} opacity={0.42}>
            <LinearGradient start={vec(0, b.barTop - 480)} end={vec(0, b.barTop)} colors={WOOD_CASE} />
          </Path>
          {b.lidRail ? <Path path={b.lidRail} style="stroke" strokeWidth={1.2} color="#e2c49a" opacity={0.45} /> : null}
          <Path path={b.lid} style="stroke" strokeWidth={2} color="#e2c49a" opacity={0.85} />
        </>
      ) : null}

      {/* The arms over the bars, then two mallets in the player's fists —
          one striking, one raised — each shaft THROUGH its fist. */}
      {v2 ? (
        <>
          <MalletPlayerV2 L={L} yF={yF} poses={malletPoses(L)} who={malletPlayerOf(inst)} view="side" part="arms" shaftColor={look.mallet.shaft} dim={PLAYER_DIM_V2} />
          {b.mallets.heads.map((h) => (
            <MalletHead key={`m${h.x}`} x={h.x} y={h.y} r={headR} look={look} />
          ))}
        </>
      ) : (
        <>
          <Group transform={[{ translateY: b.yFloor }]}>
            <PlayerInFront pose={b.player.pose} dim={0.9} hands={false} />
          </Group>
          <Fists fists={b.mallets.fists} heads={b.mallets.heads} r={headR} look={look} />
        </>
      )}
    </Group>
  );
}
/** (the new look) the player from the audience: behind the keyboard, a step toward the stage's dark. */
const PLAYER_DIM_V2 = 0.8;

function BarsPlan({ f, look, front }: { f: BarsTop; look: Look; front: boolean }) {
  return (
    <>
      <Path path={f.shadow} color="#000" opacity={front ? 0.55 : 0.45}>
        <BlurMask blur={front ? 7 : 5} style="normal" />
      </Path>
      <Path path={f.body} color={look.bar[2]} />
      <Path path={f.body} opacity={0.75}>
        <LinearGradient start={vec(-1300, -400)} end={vec(1300, 400)} colors={[look.bar[0], look.bar[1], look.bar[2]]} />
      </Path>
      {look.grain ? <Path path={f.grain} style="stroke" strokeWidth={0.9} color={look.grain} opacity={0.45} /> : null}
      <Path path={f.hi} color={look.barHi} opacity={0.75} />
      <Path path={f.lo} color={look.barLo} opacity={0.6} />
      <Path path={f.holes} color="#000" opacity={0.55} />
      <Path path={f.body} style="stroke" strokeWidth={0.9} color={INK} />
    </>
  );
}

function Top({ b, look, inst, v2, L, yF }: { b: TopBuilt; look: Look; inst: MalletInst } & V2Props) {
  const headR = malletHeadR(inst);
  return (
    <Group>
      {b.table ? (
        <>
          <Path path={b.table} color="#000" opacity={0.5}>
            <BlurMask blur={14} style="normal" />
          </Path>
          <Path path={b.table}>
            <LinearGradient start={vec(-500, -350)} end={vec(500, 350)} colors={['#6e7380', '#3a3d45', '#1c1d22']} />
          </Path>
          <Path path={b.table} style="stroke" strokeWidth={1.2} color={INK} />
        </>
      ) : null}
      <Path path={b.frameShadow} color="#000" opacity={0.5}>
        <BlurMask blur={18} style="normal" />
      </Path>
      {b.caseOuter ? (
        <>
          <Path path={b.caseOuter}>
            <LinearGradient start={vec(-400, -250)} end={vec(400, 250)} colors={WOOD_CASE} />
          </Path>
          {b.caseFelt ? <Path path={b.caseFelt} color={CASE_FELT} /> : null}
          <Path path={b.caseOuter} style="stroke" strokeWidth={1.4} color={INK} />
        </>
      ) : null}
      <Path path={b.casters} color={RUBBER} />
      <Path path={b.endBoards}>
        <LinearGradient start={vec(-1300, -500)} end={vec(1300, 500)} colors={look.frame} />
      </Path>
      <Path path={b.endBoards} style="stroke" strokeWidth={1.2} color={INK} />
      <Path path={b.rails}>
        <LinearGradient start={vec(0, -500)} end={vec(0, 500)} colors={look.frame} />
      </Path>
      <Path path={b.railsHi} style="stroke" strokeWidth={1.4} color="#ffffff" opacity={0.18} />
      <Path path={b.rails} style="stroke" strokeWidth={1} color={INK} />
      {b.motor ? (
        <>
          <Path path={b.motor}>
            <LinearGradient start={vec(0, -70)} end={vec(0, 70)} colors={['#4a4d56', '#24262c', '#101114']} />
          </Path>
          <Path path={b.motor} style="stroke" strokeWidth={1.2} color={INK} />
        </>
      ) : null}
      {b.pedal ? (
        <>
          <Path path={b.pedal}>
            <LinearGradient start={vec(-150, 0)} end={vec(150, 0)} colors={['#6b707b', '#30323a', '#15161a']} />
          </Path>
          <Path path={b.pedal} style="stroke" strokeWidth={1} color={INK} />
        </>
      ) : null}
      {b.damper ? <Path path={b.damper} color={FELT[1]} opacity={0.9} /> : null}

      {/* The bars: the player's row, then the far row (raised: a deeper shadow). */}
      <BarsPlan f={b.nat} look={look} front={false} />
      <BarsPlan f={b.acc} look={look} front />
      {/* The cords through the still points, and the posts between bars. */}
      <Path path={b.cords} style="stroke" strokeWidth={1.4} color="#d8c9a8" opacity={0.75} />
      {b.posts.map((q) => (
        <Circle key={`p${q.x}:${q.z}`} cx={q.x} cy={q.z} r={3.6} color="#c6cad4" />
      ))}
      {b.lid ? (
        <>
          <Path path={b.lid}>
            <LinearGradient start={vec(0, 0)} end={vec(0, 40)} colors={WOOD_CASE} />
          </Path>
          <Path path={b.lid} style="stroke" strokeWidth={1.2} color={INK} />
        </>
      ) : null}

      {/* The player, from above, reaching in with two mallets (the house figure). */}
      {v2 ? (
        <>
          <MalletPlayerV2 L={L} yF={yF} poses={malletPoses(L)} who={malletPlayerOf(inst)} view="top" part="body" shaftColor={look.mallet.shaft} />
          <MalletPlayerV2 L={L} yF={yF} poses={malletPoses(L)} who={malletPlayerOf(inst)} view="top" part="arms" shaftColor={look.mallet.shaft} />
          {b.mallets.heads.map((h) => (
            <MalletHead key={`m${h.x}`} x={h.x} y={h.z} r={headR} look={look} />
          ))}
        </>
      ) : (
        <>
          <PlayerBehind pose={b.player.pose} />
          <PlayerInFront pose={b.player.pose} hands={false} />
          <Fists fists={b.mallets.fists} heads={b.mallets.heads.map((h) => ({ x: h.x, y: h.z }))} r={headR} look={look} />
        </>
      )}
    </Group>
  );
}

/** The instrument as the engine's scene draws it. */
export function malletInstrument(fam: MalletFamily) {
  const G = malletGeom(fam);
  return function MalletInstrument({ view, variant, v2 = V2 }: { view: ViewId; variant: VariantId; /** (the study page compares the old look) */ v2?: boolean }): ReactElement {
    const v = G.layouts[variant] ? variant : fam.variants[0].row.id;
    const inst = G.layouts[v].row.inst;
    const look = LOOK[inst];
    const b = getBuilt(G, v, view);
    const p2 = { v2, L: G.layouts[v], yF: G.floor[v] };
    return b.kind === 'side' ? <Side b={b} look={look} inst={inst} {...p2} /> : <Top b={b} look={look} inst={inst} {...p2} />;
  };
}

/* ── labels and taps (mm, from the same layout) ── */
export function malletLabels(fam: MalletFamily) {
  const G = malletGeom(fam);
  return function labels(view: ViewId, variant: VariantId): ArtLabel[] {
    const v = G.layouts[variant] ? variant : fam.variants[0].row.id;
    const L = G.layouts[v];
    const yF = G.floor[v];
    const ex = G.extras[v];
    const out: ArtLabel[] = [];
    if (view === 'side') {
      out.push({ id: 'low', text: 'LOW END', short: 'LOW', u: L.xLow - 10, v: L.yAcc - 70, align: 'right', tone: 'muted' });
      out.push({ id: 'high', text: 'HIGH END', short: 'HIGH', u: L.xHigh + 10, v: L.yAcc - 70, align: 'left', tone: 'muted' });
      if (V2) {
        // (review 2026-11-24, KeysGuitar3: the BARS leader ran across the player's arm to the bars' middle, between
        // his hands) the same name on a natural toward the high end, clear of the arms, its leader short and on the bar
        const nb = [...L.naturals].sort((p, q) => p.x - q.x)[Math.max(0, Math.floor(L.naturals.length * 0.12))];
        out.push({ id: 'bars', text: 'BARS', u: nb.x, v: L.yAcc - 120, align: 'center', at: { u: nb.x, v: L.yNat + 2 } });
      } else out.push({ id: 'bars', text: 'BARS', u: 0, v: L.yAcc - 26, align: 'center' });
      if (L.tubes.length) {
        const t = L.tubes.find((q) => q.x > (L.span.hi * 0.5)) ?? L.tubes[0];
        // Named on a TUBE's body (owner 2026-10-06: the resonators are the
        // tubes, not the bars), its leader ending on the tube, well below the
        // bar it hangs from. No resonator label from above: the bars hide them.
        const at = { u: t.x, v: t.yTop + (t.yBot - t.yTop) * 0.6 };
        out.push({ id: 'res', text: 'RESONATORS', short: 'TUBES', u: at.u, v: at.v, align: 'center', at });
      }
      if (ex.motor && ex.motor.kind === 'box') out.push({ id: 'motor', text: 'MOTOR', u: (ex.motor.min.x + ex.motor.max.x) / 2, v: ex.motor.max.y + 40, align: 'center', tone: 'muted' });
      if (ex.pedal) out.push({ id: 'pedal', text: 'PEDAL', u: 0, v: yF - 90, align: 'center', tone: 'muted' });
      if (ex.lid) out.push({ id: 'lid', text: 'LID (OPEN, SEEN THROUGH)', short: 'LID', u: 0, v: L.yNat - 2 * (L.row.Dlow.mm / 2) + 50, align: 'center', tone: 'muted' });
      if (ex.table) out.push({ id: 'table', text: 'TABLE', u: L.xLow - 60, v: L.yNat + CASE.base + 90, align: 'right', tone: 'muted' });
      out.push({ id: 'floor', text: 'FLOOR', u: L.xLow + 150, v: yF - 18, align: 'right', tone: 'illustrative' });
      // Its leader to the player's chest (a moved name pointed at a mallet
      // head on the bars: clash sweep 2026-10-10).
      out.push({ id: 'player', text: 'PLAYER (BEHIND)', short: 'PLAYER', u: 0, v: yF - 1820, align: 'center', tone: 'illustrative', at: { u: 0, v: yF - 1300 } });
    } else {
      const n = L.naturals[Math.floor(L.naturals.length * 0.25)];
      const a = L.accidentals[Math.floor(L.accidentals.length * 0.2)];
      // The naturals' row is nearest the player, so a name above it lands on
      // the player's arms and mallets (clash sweep 2026-10-10): it sits off
      // the row's high end first, its leader on a natural.
      const byX = [...L.naturals].sort((p, q) => p.x - q.x);
      const nHi = byX[0];
      const nAt = byX[Math.floor(byX.length * 0.2)];
      out.push({ id: 'nat', text: 'NATURALS', u: n.x, v: L.zNat - n.L / 2 - 30, align: 'center', at: { u: nAt.x, v: L.zNat - nAt.L * 0.3 }, alts: [{ u: nHi.x - nHi.w / 2, v: L.zNat - nHi.L / 2 - 45, align: 'left' }, { u: nHi.x - nHi.w / 2 - 70, v: L.zNat, align: 'right' }] });
      out.push({ id: 'acc', text: 'ACCIDENTALS', short: 'SHARPS', u: a.x, v: L.zAcc + a.L / 2 + 40, align: 'center' });
      // moved, its leader goes to the player's head, not to empty glass (clash sweep 2026-10-10)
      out.push({ id: 'player', text: 'PLAYER', u: 330, v: L.zPlayer, align: 'left', tone: 'muted', point: { u: 60, v: L.zPlayer } });
      out.push({ id: 'aud', text: 'AUDIENCE ↓', u: 0, v: G.boom + 100, align: 'center', tone: 'muted' });
      out.push({ id: 'low', text: 'LOW END →', short: 'LOW →', u: L.xLow - 10, v: L.halfDepth(L.xLow) + 60, align: 'right', tone: 'muted' });
      if (ex.motor && ex.motor.kind === 'box') out.push({ id: 'motor', text: 'MOTOR', u: (ex.motor.min.x + ex.motor.max.x) / 2, v: ex.motor.max.z + 40, align: 'center', tone: 'muted' });
    }
    return out;
  };
}

/** Distance from (u, v) to the segment a–b (mm). */
function segDist(u: number, v: number, ax: number, av: number, bx: number, bv: number): number {
  const dx = bx - ax;
  const dv = bv - av;
  const t = Math.max(0, Math.min(1, ((u - ax) * dx + (v - av) * dv) / (dx * dx + dv * dv || 1)));
  return Math.hypot(u - (ax + t * dx), v - (av + t * dv));
}

/**
 * (figure V2, from the front) Whether the drawn player covers (u, v): the head with its hair, the neck, the shirt
 * from the shoulders to the hips, the legs, each arm shoulder → elbow → wrist, the fists and the mallets' shafts
 * (malletPlayerV2's own body pose and held arms — the same the art draws).
 */
const frontFigCache = new WeakMap<Layout, (u: number, v: number, t: number) => boolean>();
function frontFigureAt(L: Layout, yF: number, u: number, v: number, tol: number): boolean {
  let f = frontFigCache.get(L);
  if (!f) {
    const poses = malletPoses(L);
    const P = malletBodyPoses(L, yF, poses).front;
    const g = malletGrips(L, yF, poses);
    const hipV = (P.hipR.v + P.hipL.v) / 2;
    const shV = Math.min(P.shoulderR.v, P.shoulderL.v);
    const half = Math.max(Math.abs(P.shoulderR.u), Math.abs(P.shoulderL.u));
    f = (uu, vv, t) => {
      if (Math.hypot(uu - P.head.c.u, (vv - P.head.c.v) / 1.15) <= P.head.r * 1.2 + t) return true;
      if (Math.abs(uu - P.neck.u) <= 65 + t && vv >= P.head.c.v && vv <= shV + t) return true;
      if (Math.abs(uu) <= half + 60 + t && vv >= shV - 40 - t && vv <= hipV + 80 + t) return true;
      if (Math.abs(uu) <= 220 + t && vv >= hipV && vv <= yF + t) return true;
      for (let i = 0; i < g.length; i++) {
        const a = g[i];
        if (segDist(uu, vv, a.shoulder.x, a.shoulder.y, a.elbow.x, a.elbow.y) <= 58 + t) return true;
        if (segDist(uu, vv, a.elbow.x, a.elbow.y, a.wrist.x, a.wrist.y) <= 52 + t) return true;
        if (Math.hypot(uu - a.fist.x, vv - a.fist.y) <= 70 + t) return true;
        if (segDist(uu, vv, a.fist.x, a.fist.y, poses[i].head.x, poses[i].head.y) <= 8 + t) return true;
      }
      return false;
    };
    frontFigCache.set(L, f);
  }
  return f(u, v, tol);
}

/** The drawn player from above (shoulders, arms, mallets), which the hit test
 *  does not name, so the part labels keep off it (label occupancy only; taps
 *  unchanged — clash sweep 2026-10-10: NATURALS sat on the player's arm). The
 *  same anchors buildTop draws from. */
export function malletDrawnAt(fam: MalletFamily) {
  const G = malletGeom(fam);
  return function drawnAt(view: ViewId, variant: VariantId, u: number, v: number, tol: number): boolean {
    if (view === 'side') {
      // (review 2026-11-24, KeysGuitar3: "START HERE" and "PLAYER (BEHIND)" on Kofi's shoulder and chest, the BARS
      // leader across his arm) the new figure from the front: the labels keep off its outline (text unchanged)
      if (!V2) return false;
      const vs = G.layouts[variant] ? variant : fam.variants[0].row.id;
      return frontFigureAt(G.layouts[vs], G.floor[vs], u, v, tol);
    }
    const vv = G.layouts[variant] ? variant : fam.variants[0].row.id;
    const L = G.layouts[vv];
    const zP = L.zPlayer;
    if (((u / (240 + tol)) ** 2) + (((v - zP) / (125 + tol)) ** 2) <= 1) return true;
    // the arms (≈ 70 mm across), shoulder → elbow bend → hand, and the
    // mallets, hand → head (malletPoses, as buildTop draws them)
    const [mA, mB] = malletPoses(L);
    for (const [a, b, c] of [
      [[-190, zP + 30], [-224, zP + 150], [mA.hand.x, mA.hand.z]],
      [[190, zP + 30], [232, zP + 140], [mB.hand.x, mB.hand.z]],
    ] as const) {
      if (segDist(u, v, a[0], a[1], b[0], b[1]) <= 38 + tol || segDist(u, v, b[0], b[1], c[0], c[1]) <= 38 + tol) return true;
    }
    const butt = (m: MalletPose) => {
      const L2 = Math.hypot(m.head.x - m.hand.x, m.head.z - m.hand.z) || 1;
      return { x: m.hand.x - ((m.head.x - m.hand.x) / L2) * MALLET_BUTT, z: m.hand.z - ((m.head.z - m.hand.z) / L2) * MALLET_BUTT };
    };
    for (const m of [mA, mB]) {
      const b = butt(m);
      if (segDist(u, v, b.x, b.z, m.head.x, m.head.z) <= 8 + tol) return true;
    }
    return false;
  };
}

/** The part under a model point (u, v) in this view; `tol` in mm. */
export function malletHitTest(fam: MalletFamily) {
  const G = malletGeom(fam);
  const p = fam.p;
  return function hitTest(view: ViewId, variant: VariantId, u: number, v: number, tol: number): string | null {
    const vv = G.layouts[variant] ? variant : fam.variants[0].row.id;
    const L = G.layouts[vv];
    const yF = G.floor[vv];
    const ex = G.extras[vv];
    const id = (s: string) => `${p}.${s}.${vv}`;
    const inBox = (s: { kind: string; min?: { x: number; y: number; z: number }; max?: { x: number; y: number; z: number } } | undefined, a: 'y' | 'z') =>
      !!s && s.kind === 'box' && !!s.min && !!s.max && u >= s.min.x - tol && u <= s.max.x + tol && v >= s.min[a] - tol && v <= s.max[a] + tol;
    const a = view === 'side' ? 'y' : 'z';
    if (inBox(ex.motor, a)) return id('motor');
    if (view === 'side') {
      if (inBox(ex.lid, 'y') && v < L.yAcc - 20) return id('lid');
      // The bars: the far row's ends sit above the near row's.
      for (const b of L.accidentals) if (Math.abs(u - b.x) <= b.w / 2 + tol * 0.5 && v >= b.yTop - tol && v <= b.yTop + b.t + 2) return id('acc');
      if (u >= L.span.lo - tol && u <= L.span.hi + tol && v >= L.yNat - tol && v <= L.yNat + Math.max(...L.naturals.map((b) => b.t)) + tol) return id('nat');
      if (inBox(ex.damper, 'y')) return id('damper');
      if (L.row.extras.fans && L.tubes.length && Math.abs(v - (L.tubes[0].yTop + 9)) <= 12 + tol && u >= L.span.lo && u <= L.span.hi) return id('fans');
      for (const t of L.tubes) if (Math.abs(u - t.x) <= t.d / 2 + tol * 0.5 && v >= t.yTop - tol && v <= t.yBot + tol) return id('res');
      if (inBox(ex.pedal, 'y') || (ex.pedal && Math.abs(u) <= 12 + tol && v >= L.yNat && v <= yF)) return id('pedal');
      if (inBox(ex.caseBase, 'y')) return id('case');
      if (inBox(ex.table, 'y') || (ex.table && v > L.yNat + CASE.base && v <= yF && (Math.abs(u - (L.xHigh - 40)) < 60 || Math.abs(u - (L.xLow + 20)) < 60))) return id('table');
      if (L.row.stand === 'frame') {
        if (Math.abs(u - L.xLow) <= 70 + tol || Math.abs(u - L.xHigh) <= 70 + tol) if (v >= L.yNat && v <= yF + tol) return id('frame');
        if (v >= yF - 160 - tol && v <= yF - 100 + tol && u >= L.xHigh && u <= L.xLow) return id('frame');
      }
      return null;
    }
    // TOP: bars first (the far row is on top), then the cords, the rest.
    for (const b of L.accidentals) if (Math.abs(u - b.x) <= b.w / 2 + tol * 0.4 && Math.abs(v - b.z) <= b.L / 2 + tol * 0.4) {
      const zn = b.z - b.L / 2;
      for (const f of [NODE_FRAC, 1 - NODE_FRAC]) if (Math.abs(v - (zn + f * b.L)) <= 6 + tol * 0.3) return id('cords');
      return id('acc');
    }
    for (const b of L.naturals) if (Math.abs(u - b.x) <= b.w / 2 + tol * 0.4 && Math.abs(v - b.z) <= b.L / 2 + tol * 0.4) {
      const zn = b.z - b.L / 2;
      for (const f of [NODE_FRAC, 1 - NODE_FRAC]) if (Math.abs(v - (zn + f * b.L)) <= 6 + tol * 0.3) return id('cords');
      return id('nat');
    }
    if (inBox(ex.pedal, 'z')) return id('pedal');
    if (inBox(ex.damper, 'z')) return id('damper');
    if (inBox(ex.lid, 'z')) return id('lid');
    if (inBox(ex.caseBase, 'z')) return id('case');
    if (inBox(ex.table, 'z')) return id('table');
    if (L.row.stand === 'frame' && u >= L.xHigh - tol && u <= L.xLow + tol && Math.abs(v) <= L.halfDepth(u) + tol) return id('frame');
    return null;
  };
}

/** The amber "inside the mallets' travel" band for an example the art must
 *  show as a conflict (the glockenspiel's close example). */
export function ConflictBand({ view, u0, u1, y0, y1, z0, z1 }: { view: ViewId; u0: number; u1: number; y0: number; y1: number; z0: number; z1: number }) {
  const p = view === 'side' ? rect(make(), u0, y0, u1, y1) : rect(make(), u0, z0, u1, z1);
  return (
    <>
      <Path path={p} color="#ff6b5e" opacity={0.16} />
      <Path path={p} style="stroke" strokeWidth={3} color="#ff6b5e" opacity={0.85} />
    </>
  );
}

export { AMBER };
