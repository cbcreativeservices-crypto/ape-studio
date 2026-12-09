/**
 * THE SHARED PLAYER — the drawing (owner art pass 2026-10-05: "the player
 * figure is crude"; clarity pass 2026-10-05: "a flat grey mannequin"). A
 * respectful, neutral, adult figure at TRUE size, drawn from a PlayerPose
 * (playerPose.ts) in the view's millimetres, at the app's illustration
 * standard:
 *   • body masses built as smooth silhouettes — a long-sleeved shirt (collar,
 *     placket, cuffs, a belt), trousers, leather shoes — each limb a tapered
 *     form joined into ONE outline (path union), never tubes and circles;
 *   • FORM from an upper-left light: a gradient across each mass, a crisp lit
 *     crescent on its upper-left edge (the rim light), a soft core shadow on
 *     its lower-right edge, a darker contour; a soft contact shadow where it
 *     rests and where the near arm lies over the instrument;
 *   • clothing: shirt and sleeves by their shading alone — no stroked folds
 *     (owner 2026-10-10: crease lines on the arm read as welts); a soft crease
 *     below each knee only;
 *   • hands with fingers: knuckles and the gaps between fingers drawn, a
 *     picking hand round a pick, a fretting hand's fingers arched over the
 *     board onto the strings (thumb behind the neck), a hand on a steel bar, a
 *     fist round a stick, a hand curved down onto keys;
 *   • the head drawn AS PART OF THE FIGURE (owner 2026-10-06: the separate
 *     line-art head icon looked "too dissimilar and disjunct"): one skin-tone
 *     mass — skull, ears and the neck into the collar — with the same light,
 *     rim, core shadow and contour as the hands; neutral, no face; an adult
 *     head ≈ 1/7.5 of the standing height (BODY.headH 228 mm) — front, profile
 *     (mirrored for the facing) and from above;
 *   • a muted palette (neighbours recede, charter §6): nothing competes with
 *     the instrument, the zones or the mic.
 *
 * THREE VIEWS: 'front' (face-on), 'above' (plan) and 'side' (profile: the R
 * joints are the near side, the L joints the far side, drawn darker).
 *
 * TWO LAYERS, so the instrument sits between them:
 *   <PlayerBehind/>   legs, torso, head, the far arm;
 *   <PlayerInFront/>  the near arm and the hands.
 * Nothing moves (D8). Paths are built once per pose (cached by the pose
 * object) — the pose comes from the instrument's model, so the hands stay
 * inside the keep-outs the mic is stopped by. The drawing never changes a
 * joint: the same pose, better drawn.
 *
 * API (for any lesson): build a PlayerPose, then
 *   <PlayerBehind pose={pose} />  …the instrument…  <PlayerInFront pose={pose} />
 * Art that builds its own body geometry (the bowed family's 3-D figure, the
 * lute players) paints it with the same look through <FigureMass/> and
 * <FigureHead/>.
 */
import { useMemo, type ReactNode } from 'react';
import { BlurMask, Circle, ColorMatrix, Group, LinearGradient, Mask, Paint, Path, PathOp, Skia, vec } from '@shopify/react-native-skia';
import { angleOf, BODY, dist, lerp, poseHit, pt, type Hand, type PlayerPose, type Pt } from './playerPose.ts';
import { h3, HAND, type HandSkeleton, type HandView, type V3 } from './handModel.ts';
import { FLAT_VIEW, fretFront, pickFront } from './handPoses.ts';

type SkPath = ReturnType<typeof Skia.Path.Make>;
const make = () => Skia.Path.Make();

/* ── palette: muted; light from the upper left ── */

export type FigureTone = 'shirt' | 'trousers' | 'skin' | 'shoe' | 'seat';
type ToneDef = { ramp: string[]; rim: string; core: string; edge: string; rimW: number; coreW: number };
/** The shirt: a deep, muted slate blue. Trousers: charcoal. Shoes: dark
 *  leather. Skin: a soft, warm neutral (one muted mid tone, no complexion
 *  singled out). A seat: dark upholstery. */
export const FIGURE_TONES: Record<FigureTone, ToneDef> = {
  shirt: { ramp: ['#76839e', '#55617b', '#3a4357', '#262c3a'], rim: '#c3cde2', core: '#0f121a', edge: '#12151c', rimW: 7, coreW: 30 },
  trousers: { ramp: ['#585c66', '#3c3f47', '#272a30', '#17191d'], rim: '#9aa0ab', core: '#08090b', edge: '#0d0e11', rimW: 7, coreW: 34 },
  skin: { ramp: ['#c3ab98', '#a28977', '#7d6656', '#5a4639'], rim: '#ecdccd', core: '#2b1f18', edge: '#2a201a', rimW: 4.5, coreW: 16 },
  shoe: { ramp: ['#5a4030', '#3a281c', '#22170f', '#120c08'], rim: '#a58a72', core: '#050302', edge: '#070504', rimW: 4, coreW: 14 },
  seat: { ramp: ['#4a4c55', '#2e3036', '#1b1c21', '#0f1013'], rim: '#8d929d', core: '#050506', edge: '#08080a', rimW: 5, coreW: 20 },
};
/** THE figure skin (owner 2026-10-08, HF1): the one tone FigureHead wears —
 *  and so every hand, arm and neck drawn on a figure with that head (art that
 *  paints its own limbs: smallperc/cajón hands, low brass, sax, free reed).
 *  A head and its hands never differ. */
export const FIGURE_SKIN = FIGURE_TONES.skin;
const SHIRT_LINE = '#161a24';
const CHROME = ['#f2f4f8', '#b9bec8', '#6b707b', '#d4d8df'];
const PICK = ['#7a3a1a', '#4a200c'];

/* ── geometry helpers (build time only) ── */

/** A tapered limb: the hull of two circles (a, ra) and (b, rb). */
function capsule(a: Pt, b: Pt, ra: number, rb: number): SkPath {
  const p = Skia.PathBuilder.Make();
  const d = dist(a, b);
  if (d <= Math.abs(ra - rb) + 0.5) {
    const big = ra >= rb ? { c: a, r: ra } : { c: b, r: rb };
    p.addCircle(big.c.u, big.c.v, big.r);
    return p.build();
  }
  const th = Math.atan2(b.v - a.v, b.u - a.u);
  const ph = Math.acos((ra - rb) / d);
  const deg = 180 / Math.PI;
  const P = (c: Pt, r: number, ang: number) => [c.u + r * Math.cos(ang), c.v + r * Math.sin(ang)] as const;
  const a1 = P(a, ra, th + ph);
  const b1 = P(b, rb, th + ph);
  const a2 = P(a, ra, th - ph);
  p.moveTo(a1[0], a1[1]);
  p.lineTo(b1[0], b1[1]);
  p.arcToOval(Skia.XYWHRect(b.u - rb, b.v - rb, rb * 2, rb * 2), (th + ph) * deg, -2 * ph * deg, false);
  p.lineTo(a2[0], a2[1]);
  p.arcToOval(Skia.XYWHRect(a.u - ra, a.v - ra, ra * 2, ra * 2), (th - ph) * deg, -(360 - 2 * ph * deg), false);
  p.close();
  return p.build();
}

/** A chain of tapered segments through joints with radii, as one outline. */
export function limb(pts: Pt[], rs: number[]): SkPath {
  let out: SkPath | null = null;
  for (let i = 0; i < pts.length - 1; i++) {
    const c = capsule(pts[i], pts[i + 1], rs[i], rs[i + 1]);
    out = out ? unite(out, c) : c;
  }
  return out ?? make();
}

/** Whether `outer`'s bounds hold `inner`'s (within a millimetre). */
function holds(outer: SkPath, inner: SkPath): boolean {
  const a = outer.computeTightBounds();
  const b = inner.computeTightBounds();
  if (b.width <= 0 && b.height <= 0) return true;
  return a.x <= b.x + 1 && a.y <= b.y + 1 && a.x + a.width >= b.x + b.width - 1 && a.y + a.height >= b.y + b.height - 1;
}

/**
 * A ROBUST UNION (figure pass 3): Skia's path ops can, for some exact
 * coordinates, return a wrong result instead of failing (a guitarist's whole
 * fretting sleeve came back as its deltoid cap alone). The result is checked
 * against both shapes' bounds; on a bad result the union is tried the other
 * way round, then with the second shape nudged by a few tenths of a
 * millimetre (far below a pixel) — never silently dropping a part.
 */
function unite(a: SkPath, b: SkPath): SkPath {
  const ok = (r: SkPath | null): r is SkPath => !!r && holds(r, a) && holds(r, b);
  const r1 = Skia.Path.MakeFromOp(a, b, PathOp.Union);
  if (ok(r1)) return r1;
  const r2 = Skia.Path.MakeFromOp(b, a, PathOp.Union);
  if (ok(r2)) return r2;
  for (const [dx, dy] of [
    [0.11, -0.07],
    [-0.13, 0.17],
    [0.29, 0.23],
    [-0.41, -0.37],
  ]) {
    const bb = b.copy();
    bb.offset(dx, dy);
    const r3 = Skia.Path.MakeFromOp(a, bb, PathOp.Union);
    if (ok(r3)) return r3;
  }
  return r1 ?? a;
}

function union(...ps: (SkPath | null)[]): SkPath {
  let out: SkPath | null = null;
  for (const p of ps) {
    if (!p) continue;
    out = out ? unite(out, p) : p;
  }
  return out ?? make();
}

/** A smooth closed outline through points (Catmull-Rom as cubics). */
function smooth(points: Pt[], tension = 0.5): SkPath {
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

/** An open smooth stroke through points (Catmull-Rom, ends held). */
function curve(points: Pt[]): SkPath {
  const p = Skia.PathBuilder.Make();
  p.moveTo(points[0].u, points[0].v);
  if (points.length === 2) {
    p.lineTo(points[1].u, points[1].v);
    return p.build();
  }
  const n = points.length;
  const at = (i: number) => points[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < n - 1; i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const k = 1 / 6;
    p.cubicTo(p1.u + (p2.u - p0.u) * k, p1.v + (p2.v - p0.v) * k, p2.u - (p3.u - p1.u) * k, p2.v - (p3.v - p1.v) * k, p2.u, p2.v);
  }
  return p.build();
}

/** A point in a hand's own frame (x along the hand from the wrist, y across). */
const local = (h: Hand) => {
  const c = Math.cos(h.dir);
  const s = Math.sin(h.dir);
  return (x: number, y: number): Pt => pt(h.wrist.u + x * c - y * s, h.wrist.v + x * s + y * c);
};

/** A crease across a limb at `at`, perpendicular to the a→b direction. */
function crease(a: Pt, b: Pt, at: number, half: number, bow: number): SkPath {
  const c = lerp(a, b, at);
  const th = Math.atan2(b.v - a.v, b.u - a.u);
  const nx = -Math.sin(th);
  const ny = Math.cos(th);
  const tx = Math.cos(th);
  const ty = Math.sin(th);
  return curve([pt(c.u - nx * half, c.v - ny * half), pt(c.u + tx * bow, c.v + ty * bow), pt(c.u + nx * half, c.v + ny * half)]);
}

/* ── the look of one mass: crescents built once per path ── */

type Look = { rim: SkPath; core: SkPath };
const lookCache = new WeakMap<SkPath, Map<string, Look>>();
/** The lit crescent (upper left) and the core-shadow crescent (lower right)
 *  of a mass: the path minus itself shifted along the light. */
function lookOf(path: SkPath, tone: FigureTone): Look {
  let byTone = lookCache.get(path);
  if (!byTone) {
    byTone = new Map();
    lookCache.set(path, byTone);
  }
  const hit = byTone.get(tone);
  if (hit) return hit;
  const t = FIGURE_TONES[tone];
  const shifted = (dx: number, dy: number) => {
    const q = path.copy();
    q.offset(dx, dy);
    return q;
  };
  const rim = Skia.Path.MakeFromOp(path, shifted(t.rimW * 0.8, t.rimW), PathOp.Difference) ?? make();
  const core = Skia.Path.MakeFromOp(path, shifted(-t.coreW * 0.75, -t.coreW), PathOp.Difference) ?? make();
  const look = { rim, core };
  byTone.set(tone, look);
  return look;
}

/**
 * One body mass at the house figure standard: the tone's gradient for form,
 * the core shadow (soft, lower right), the lit rim (crisp, upper left), the
 * contour. `far`: the far limb in a profile, a little darker. Shared with the
 * art that builds its own figure geometry (bowed, lutes).
 */
/**
 * A sleeve that GROWS OUT OF the shirt (figure pass 3, owner 2026-10-15: "shoulder transitions from shirt sleeves to
 * the shirt body look very unnatural and plug and position interchangeable limbs"): inside the body it leaves (`from`)
 * the sleeve fades in along its own length — invisible at `a` (the point of the shoulder), fully there at `b`
 * (≈ where the deltoid ends) — so the shirt's own cloth, light and shadow carry on over the shoulder and the arm
 * emerges from it; outside the body (the shoulder's silhouette) it is always fully drawn.
 */
export type Emerge = { from: SkPath; a: Pt; b: Pt };

export function FigureMass(props: { path: SkPath; tone: FigureTone; far?: boolean; contour?: number; quiet?: SkPath | null; box?: GarmentBox | null; soft?: SkPath | null; emerge?: Emerge | null }) {
  return (
    <Emerging emerge={props.emerge ?? null} path={props.path}>
      <FigureMassCore {...props} />
    </Emerging>
  );
}

/** Draws its children faded in as `emerge` says (anything that belongs to an emerging sleeve: its mass, its shadow). */
export function Emerging({ emerge, path, children }: { emerge: Emerge | null; path: SkPath; children: ReactNode }) {
  const outside = useMemo(() => {
    if (!emerge) return null;
    const r = path.getBounds();
    const q = Skia.PathBuilder.Make();
    q.addRect(Skia.XYWHRect(r.x - 80, r.y - 80, r.width + 160, r.height + 160));
    return Skia.Path.MakeFromOp(q.build(), emerge.from, PathOp.Difference);
  }, [emerge, path]);
  if (!emerge) return <>{children}</>;
  return (
    <Mask
      mode="alpha"
      mask={
        <Group>
          {outside ? <Path path={outside} color="black" /> : null}
          <Path path={emerge.from}>
            <LinearGradient start={vec(emerge.a.u, emerge.a.v)} end={vec(emerge.b.u, emerge.b.v)} colors={['rgba(0,0,0,0)', 'rgba(0,0,0,1)']} />
          </Path>
        </Group>
      }
    >
      {children}
    </Mask>
  );
}

function FigureMassCore({ path, tone, far = false, contour = 2.2, quiet = null, box = null, soft = null }: { path: SkPath; tone: FigureTone; far?: boolean; contour?: number; quiet?: SkPath | null; box?: GarmentBox | null; soft?: SkPath | null }) {
  const t = FIGURE_TONES[tone];
  const look = useMemo(() => lookOf(path, tone), [path, tone]);
  const own = useMemo(() => path.getBounds(), [path]);
  // `box`: the GARMENT's bounds (figure pass 2, owner 2026-10-15: "shoulder
  // transitions from shirt sleeves to the shirt body look very unnatural …
  // plug and position interchangeable limbs"). A sleeve shaded across its own
  // bounds came out lighter or darker than the shirt it leaves, so it read as
  // a separate tube plugged into the body; shaded across the whole shirt's
  // bounds, sleeve and body are one cloth in one light.
  const b = box ?? own;
  // `quiet`: where this mass melts into the one behind it (the near arm's top
  // inside the shoulder) — no rim light and no contour there, so the sleeve
  // grows out of the shoulder instead of sitting on it as a knob (owner 2026-10-10).
  // `soft`: where the mass lies over the same garment (a sleeve over the shirt
  // body): no rim light, and its edge only a soft fold line — the sleeve's edge
  // against the body, not the outline of a separate part. Outside it (the
  // figure's silhouette) the contour is the full line.
  const clips = useMemo(() => {
    if (!quiet && !soft) return null;
    const r = Skia.PathBuilder.Make();
    r.addRect(Skia.XYWHRect(own.x - 50, own.y - 50, own.width + 100, own.height + 100));
    const hush = quiet && soft ? union(quiet, soft) : (quiet ?? soft)!;
    const hard = Skia.Path.MakeFromOp(r.build(), hush, PathOp.Difference) ?? null;
    const fold = soft ? (quiet ? Skia.Path.MakeFromOp(soft, quiet, PathOp.Difference) : soft) : null;
    const lit = hard ? Skia.Path.MakeFromOp(path, hard, PathOp.Intersect) : null;
    return { hard, fold, lit };
  }, [quiet, soft, own, path]);
  return (
    <Group>
      <Path path={path}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + b.width, b.y + b.height)} colors={t.ramp} positions={[0, 0.38, 0.72, 1]} />
      </Path>
      <Group clip={path}>
        <Path path={look.core} color={t.core} opacity={soft ? 0.42 : 0.55}>
          <BlurMask blur={t.coreW * 0.45} style="normal" />
        </Path>
      </Group>
      {/* The lit edge as a soft glow inside the outline — a crisp strip read
          as a line (a "welt") along sleeves (owner 2026-10-10). */}
      <Group clip={clips ? (clips.lit ?? path) : path}>
        <Path path={look.rim} opacity={0.55}>
          <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + b.width * 0.7, b.y + b.height * 0.7)} colors={[t.rim, 'rgba(255,255,255,0)']} />
          <BlurMask blur={t.rimW * 0.9} style="normal" />
        </Path>
      </Group>
      {/* Figure pass 3 (owner 2026-10-15: "plug and position interchangeable limbs"): where the mass melts into the
          one behind it (a sleeve's top in the shoulder) its own rim light and core shadow FADE out — the garment's
          plain light is laid back over that region with a soft edge — so no crescent stops on a hard line there. */}
      {quiet ? (
        <Group clip={path}>
          <Path path={quiet}>
            <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + b.width, b.y + b.height)} colors={t.ramp} positions={[0, 0.38, 0.72, 1]} />
            <BlurMask blur={18} style="normal" />
          </Path>
        </Group>
      ) : null}
      {far ? <Path path={path} color="#000" opacity={0.3} /> : null}
      <Group clip={clips?.hard ?? undefined}>
        <Path path={path} style="stroke" strokeWidth={contour} color={t.edge} opacity={0.95} />
      </Group>
      {clips?.fold ? (
        <Group clip={clips.fold}>
          <Path path={path} style="stroke" strokeWidth={contour * 0.8} color={t.edge} opacity={0.42} />
        </Group>
      ) : null}
    </Group>
  );
}

/** A garment's bounds (one cloth shaded in one light: FigureMass `box`). */
export type GarmentBox = { x: number; y: number; width: number; height: number };

/** Creases: a dark fold line with a lit edge just above-left of it. */
function Folds({ path, light, width = 2.6, clip, opacity = 1 }: { path: SkPath; light: string; width?: number; clip?: SkPath; opacity?: number }) {
  return (
    <Group clip={clip} opacity={opacity}>
      <Group transform={[{ translateX: -1.6 }, { translateY: -2.2 }]}>
        <Path path={path} style="stroke" strokeWidth={width * 0.7} strokeCap="round" color={light} opacity={0.32} />
      </Group>
      <Path path={path} style="stroke" strokeWidth={width} strokeCap="round" color={SHIRT_LINE} opacity={0.62} />
    </Group>
  );
}

/* ── heads (house line-art spec) ── */

export type HeadPaths = { line: SkPath; fill: SkPath };

/** The front-view head, centred on c, height ≈ 2r; the neck down to neckV. */
export function headFront(c: Pt, r: number, neckV: number): HeadPaths {
  const k = r / 110;
  const P = (x: number, y: number) => pt(c.u + x * k, c.v + y * k);
  const right = [P(0, -118), P(52, -108), P(77, -70), P(81, -26), P(77, 8), P(71, 42), P(58, 75), P(34, 99), P(0, 108)];
  const outline = [...right, ...right.slice(1, -1).reverse().map((q) => pt(2 * c.u - q.u, q.v))];
  const skull = smooth(outline, 0.55);
  const line = Skia.PathBuilder.Make();
  line.addPath(skull);
  // The neck: a thick, squared column from the jaw to the collar.
  const nb = (neckV - c.v) / k;
  line.addPath(curve([P(-44, 82), P(-47, nb * 0.6), P(-52, nb)]));
  line.addPath(curve([P(44, 82), P(47, nb * 0.6), P(52, nb)]));
  // Ears: an outer helix and a small inner fold, each side.
  for (const s of [-1, 1]) {
    line.addPath(curve([P(s * 78, -6), P(s * 94, -4), P(s * 95, 22), P(s * 86, 44), P(s * 74, 46)]));
    line.addPath(curve([P(s * 84, 6), P(s * 88, 20), P(s * 82, 30)]));
    // Brows.
    line.addPath(curve([P(s * 14, -16), P(s * 30, -24), P(s * 50, -16)]));
    // Nose: a bridge line each side to a small nostril curl.
    line.addPath(curve([P(s * 7, -6), P(s * 9, 18), P(s * 11, 30)]));
    line.addPath(curve([P(s * 4, 38), P(s * 13, 38), P(s * 15, 31)]));
  }
  // Mouth: two strokes.
  line.addPath(curve([P(-22, 60), P(0, 56), P(22, 60)]));
  line.addPath(curve([P(-11, 69), P(0, 73), P(11, 69)]));
  // The silhouette the figure draws (FigureHead): the skull, both ears and the
  // neck down into the collar, one outline.
  const ears = [-1, 1].map((s) => smooth([P(s * 70, -10), P(s * 90, -8), P(s * 96, 14), P(s * 88, 40), P(s * 70, 44)], 0.6));
  const fill = union(skull, ...ears, capsule(P(0, 80), P(0, nb - 6), 46 * k, 50 * k));
  return { line: line.build(), fill };
}

/**
 * The PROFILE head (house spec: authored facing LEFT, mirrored for a right-
 * facing figure): a full cranium wide at the back, a gentle forehead, a small
 * brow notch, a straight bridge to a defined tip with the nostril undercut,
 * the lips, a chin tucking under, the jaw sweeping back and up to the ear, a
 * thick squared neck column, one ear mid-skull. `facing` +1 = toward +u.
 */
export function headProfile(c: Pt, r: number, neckV: number, facing: number): HeadPaths {
  const k = r / 110;
  const s = facing >= 0 ? -1 : 1; // authored facing −u
  const P = (x: number, y: number) => pt(c.u + s * x * k, c.v + y * k);
  // The silhouette from the nape over the crown to the chin (open: the neck
  // closes it).
  const back = [P(58, 96), P(84, 66), P(102, 18), P(100, -36), P(80, -86), P(40, -114), P(-6, -120), P(-46, -106), P(-70, -78)];
  const face = [P(-70, -78), P(-80, -44), P(-83, -30), P(-76, -20), P(-84, -6), P(-94, 10), P(-104, 26), P(-92, 33), P(-83, 34), P(-88, 44), P(-81, 52), P(-87, 60), P(-77, 68), P(-81, 80), P(-70, 92), P(-52, 98), P(-36, 100)];
  const line = Skia.PathBuilder.Make();
  line.addPath(curve(back));
  line.addPath(curve(face));
  // The jaw: from under the chin back and up toward the ear.
  line.addPath(curve([P(-36, 100), P(-4, 92), P(22, 76), P(30, 52)]));
  // The neck column.
  const nb = (neckV - c.v) / k;
  line.addPath(curve([P(-34, 100), P(-36, (100 + nb) / 2), P(-30, nb)]));
  // Its back runs down from the nape into the shirt's own nape (lab art
  // fix 2026-10-16, the singer's "thick" neck: it flared 20 units back to
  // the collar and stood out past the shirt's back as a wedge of skin) — a
  // column, ≈ 100 mm deep at the collar, an adult's neck in profile.
  line.addPath(curve([P(58, 90), P(63, (90 + nb) / 2), P(70, nb)]));
  // The ear: an outer helix oval and a small inner fold.
  line.addPath(smooth([P(18, -14), P(40, -18), P(50, 6), P(44, 34), P(24, 40), P(16, 18)], 0.6));
  line.addPath(curve([P(28, -2), P(38, 6), P(34, 22), P(26, 24)]));
  // The brow stroke above the notch.
  line.addPath(curve([P(-76, -30), P(-60, -36), P(-44, -32)]));
  // The neck leans forward from the collar to the skull and joins it behind
  // the jaw (under the ear), never as a stalk under the chin.
  const fill = union(smooth([...back, ...face.slice(1), P(-4, 96)], 0.5), capsule(P(12, 84), P(18, nb - 6), 50 * k, 52 * k));
  return { line: line.build(), fill };
}

/**
 * The neck goes INTO the shirt (figure pass 2026-10-15, owner on I11b:
 * "shoulder and head merge"): the head's silhouette stops at the shirt's
 * outline, so the collar line is the shirt's own edge and the neck's round
 * end never lies over the shoulders as a pale blob. A chin sunk into the
 * chest would be cut here too — a pose error shows instead of hiding.
 */
export function intoCollar(head: HeadPaths, torso: SkPath): HeadPaths {
  const fill = Skia.Path.MakeFromOp(head.fill, torso, PathOp.Difference);
  return fill ? { line: head.line, fill } : head;
}

/** The head from above: the cranium, the ears, the nose's tip toward +v. */
export function headAbove(c: Pt, r: number): HeadPaths {
  const k = r / 110;
  const P = (x: number, y: number) => pt(c.u + x * k, c.v + y * k);
  const skull = smooth([P(0, -98), P(62, -80), P(80, -10), P(70, 60), P(36, 92), P(0, 98), P(-36, 92), P(-70, 60), P(-80, -10), P(-62, -80)], 0.55);
  const line = Skia.PathBuilder.Make();
  line.addPath(skull);
  for (const s of [-1, 1]) line.addPath(curve([P(s * 76, -12), P(s * 86, -4), P(s * 88, 14), P(s * 78, 24)]));
  line.addPath(curve([P(-12, 92), P(0, 114), P(12, 92)]));
  // Seen from above: the cranium, the ears and the tip of the nose. The ears
  // (owner 2026-10-10: they stood out as lobes wider than the skull) lie
  // close to the skull: ≈ 8 mm out, ≈ 35 mm long, angled a little back.
  const ears = [-1, 1].map((s) => smooth([P(s * 72, -14), P(s * 86, -6), P(s * 88, 14), P(s * 76, 24)], 0.6));
  const nose = smooth([P(-12, 88), P(0, 114), P(12, 88)], 0.5);
  return { line: line.build(), fill: union(skull, ...ears, nose) };
}

/**
 * The figure's HEAD, drawn as part of the same figure (owner 2026-10-06, on
 * the Pixel: "on human figures do not replace the head with the separate head
 * icon, they look too dissimilar and disjunct"). The head's silhouette — the
 * skull, the ears and the neck that joins it to the collar, one outline — is
 * one more body MASS in the skin tone: the same gradient, rim light, core
 * shadow and contour as the hands, so it reads as the same person. No face is
 * drawn (a neutral figure); a profile reads by its silhouette. The house
 * line-art head icon (reference_head_icon_spec) stays for avatars, not here.
 */
export function FigureHead({ fill }: { fill: SkPath }) {
  return <FigureMass path={fill} tone="skin" contour={2.6} />;
}

/* ── hands ── */

type HandShape = { path: SkPath; lines: SkPath; pick: SkPath | null; bar: SkPath | null; thumbBehind: SkPath | null; nails?: SkPath | null };

/**
 * THE HAND MODEL, DRAWN (figure pass 3, owner 2026-10-15: "check that the hand
 * is correctly positioned, placed, bent, fingers and digits accounted for").
 * A posed skeleton (handModel.ts) seen in a view: every bone of every digit a
 * tapered mass between its joints (the digits' true widths), the palm the
 * outline of its two faces, the thenar mass round the thumb's metacarpal, the
 * bare wrist out of the cuff. Painted far to near:
 *   • `path` — what lies in front of `cut` (a plane: the instrument's face),
 *     `behind` — what lies behind it (the thumb on the back of a neck, the
 *     fingers' roots below a board), painted before the instrument;
 *   • `lines` — each digit's edge where it lies over another part (so the
 *     fingers read apart), and a soft crease over each middle knuckle that
 *     faces the viewer;
 *   • `nails` — a nail on each fingertip whose back faces the viewer (seen at
 *     close range; at full size they are a hint of light on the tips).
 * `fore`: the forearm's direction in the picture — the wrist is cut square
 * at the cuff there (no skin over the sleeve).
 */
export function drawHand3(sk: HandSkeleton, view: HandView, opts: { fore?: number; foreshortened?: boolean; cut?: { p: V3; n: V3 } } = {}): { path: SkPath; behind: SkPath | null; lines: SkPath; nails: SkPath } {
  const P = (q: V3) => {
    const r = view(q);
    return pt(r.u, r.v);
  };
  const D = (q: V3) => view(q).d;
  const f = sk.frame;
  const behindOf = (q: V3) => (opts.cut ? h3.dot(h3.sub(q, opts.cut.p), opts.cut.n) < 0 : false);
  type Part = { path: SkPath; depth: number; back: boolean; digit: boolean };
  const parts: Part[] = [];
  // The wrist: from the cuff's edge, along the FOREARM (the wrist bends at
  // its joint — the column never carries on along the hand into the
  // sleeve), to the heel of the hand along the hand.
  // (In the picture: the sleeve, drawn to the wrist along the forearm's
  // picture direction, ends ARM.cuffGap short of it, so the bare wrist runs
  // back that way under the cuff's edge and is cut square there.)
  const w1 = P(f.o);
  const w0 = opts.fore !== undefined ? pt(w1.u - Math.cos(opts.fore) * (ARM.cuffGap + 24), w1.v - Math.sin(opts.fore) * (ARM.cuffGap + 24)) : P(h3.add(f.o, h3.mul(f.x, -(ARM.cuffGap + 24))));
  const w2 = P(h3.add(f.o, h3.mul(f.x, 22)));
  // A forearm reaching toward the viewer (foreshortened) ends BEHIND the
  // hand: the hand is drawn in front of its own cuff, no column runs back.
  let wrist = opts.foreshortened ? capsule(w1, w2, HAND.wristHalf, HAND.wristHalf + 4) : union(capsule(w0, w1, HAND.wristHalf, HAND.wristHalf), capsule(w1, w2, HAND.wristHalf, HAND.wristHalf + 4));
  if (opts.fore !== undefined && !opts.foreshortened) wrist = trimAtCuff(wrist, w1, opts.fore);
  parts.push({ path: wrist, depth: D(f.o) - 30, back: behindOf(f.o), digit: false });
  // The palm: the hull of its two faces.
  const palmPts = sk.palm.map(P);
  const palm = smooth(hull2(palmPts), 0.5);
  const pc = sk.palm.reduce((a, q) => h3.add(a, h3.mul(q, 1 / sk.palm.length)), { x: 0, y: 0, z: 0 });
  parts.push({ path: palm, depth: D(pc), back: behindOf(pc), digit: false });
  // The digits, bone by bone (each bone painted on its own side of the cut).
  const digits = [...sk.fingers, sk.thumb];
  digits.forEach((dg) => {
    const js = dg.joints.map(P);
    for (let k = 0; k < js.length - 1; k++) {
      const mid = h3.mul(h3.add(dg.joints[k], dg.joints[k + 1]), 0.5);
      // The thumb's metacarpal is the thenar mass: fuller, inside the palm.
      const ra = dg.name === 'thumb' && k === 0 ? dg.r[0] + 6 : dg.r[k];
      const rb = dg.name === 'thumb' && k === 0 ? dg.r[1] + 1.5 : dg.r[k + 1];
      parts.push({ path: capsule(js[k], js[k + 1], ra, rb), depth: D(mid), back: behindOf(mid), digit: true });
    }
  });
  const front = union(...parts.filter((p) => !p.back).map((p) => p.path));
  const backParts = parts.filter((p) => p.back);
  const behind = backParts.length ? union(...backParts.map((p) => p.path)) : null;
  // Lines: each digit (as a whole) where its visible edge lies over a farther
  // part of the hand — open strokes, only in front of the cut.
  const lines = make();
  const digitPaths = digits.map((dg) => ({ path: limb(dg.joints.map(P), dg.r.map((r, k) => (dg.name === 'thumb' && k === 0 ? r + 6 : r))), depth: D(dg.joints[2]) }));
  const occluders = [...digitPaths, { path: palm, depth: D(pc) }];
  for (const dp of digitPaths) {
    let vis: SkPath | null = dp.path;
    for (const o of occluders) {
      if (o === dp || o.depth <= dp.depth) continue;
      vis = vis ? Skia.Path.MakeFromOp(vis, o.path, PathOp.Difference) : null;
    }
    const farther = occluders.filter((o) => o !== dp && o.depth < dp.depth);
    if (!vis || !farther.length) continue;
    const others = union(...farther.map((o) => o.path));
    edgeOver(vis, (q) => others.contains(q.u, q.v) && front.contains(q.u, q.v), lines);
  }
  // A soft crease over each middle knuckle that faces the viewer.
  const toViewer = (q: V3, n: V3) => D(h3.add(q, n)) - D(q);
  // The knuckle row across the back of the hand, when its back is toward the viewer.
  if (toViewer(f.o, f.z) > 0.3) {
    const row = sk.fingers.map((dg) => P(h3.add(dg.joints[0], h3.add(h3.mul(f.z, 11), h3.mul(f.x, -6)))));
    const kr = Skia.PathBuilder.Make();
    kr.addPath(curve(row));
    edgeOver(kr.build(), (q) => front.contains(q.u, q.v), lines);
  }
  for (const dg of sk.fingers) {
    if (toViewer(dg.joints[1], dg.dorsal[1]) > 0.35) lines.addPath(crease(P(dg.joints[0]), P(dg.joints[1]), 0.97, dg.r[1] * 0.6, 1.5));
  }
  // The nails: on each digit's last bone, its back toward the viewer.
  const nailsB = Skia.PathBuilder.Make();
  for (const dg of digits) {
    const n = dg.dorsal[2];
    const facing = toViewer(dg.joints[3], n);
    if (facing < 0.2) continue;
    const a = dg.joints[2];
    const b = dg.joints[3];
    const L = h3.len(h3.sub(b, a)) || 1;
    const ax = h3.mul(h3.sub(b, a), 1 / L);
    // Across the nail: square to the bone and to its back.
    const acr0 = h3.sub(h3.sub(f.y, h3.mul(ax, h3.dot(f.y, ax))), h3.mul(n, h3.dot(f.y, n)));
    const acr = h3.len(acr0) > 1e-3 ? h3.unit(acr0) : f.y;
    const rT = dg.r[3];
    const c = h3.add(h3.add(a, h3.mul(ax, L * 0.62)), h3.mul(n, rT * 0.72));
    const hl = Math.min(L * 0.36, rT * 0.95);
    const hw = rT * 0.72;
    const ring: Pt[] = [];
    for (let k = 0; k < 12; k++) {
      const t = (k / 12) * Math.PI * 2;
      // A rounded rectangle: fuller toward the free edge (the tip).
      const along = Math.cos(t) * hl * (Math.cos(t) > 0 ? 1 : 0.9);
      const across = Math.sin(t) * hw * (Math.cos(t) > 0 ? 0.92 : 1);
      ring.push(P(h3.add(c, h3.add(h3.mul(ax, along), h3.mul(acr, across)))));
    }
    nailsB.addPath(smooth(ring, 0.5));
  }
  const nails = nailsB.build();
  const nailsIn = Skia.Path.MakeFromOp(nails, front, PathOp.Intersect) ?? nails;
  return { path: front, behind, lines, nails: nailsIn };
}

/** The runs of `path`'s outline where `keep` holds just outside it, as open
 *  strokes added to `out` (sampled every ≈ 2 mm). */
function edgeOver(path: SkPath, keep: (q: Pt) => boolean, out: SkPath): void {
  const it = Skia.ContourMeasureIter(path, true, 1);
  // (Bounded, and tolerant of a stand-in Skia with no real measures — the node tests' stub.)
  let guard = 0;
  for (let c = it.next(); c && guard < 256; c = it.next(), guard++) {
    const L = Number(c.length());
    if (!(L > 0)) continue;
    const n = Math.max(4, Math.ceil(L / 2));
    let open = false;
    for (let i = 0; i <= n; i++) {
      const pt2 = c.getPosTan((i / n) * L);
      const pos = pt2?.[0];
      const tan = pt2?.[1];
      if (!pos || !tan || typeof pos.x !== 'number') return;
      // Test a hair OUTSIDE the shape's edge: what the edge lies over there.
      const q1 = pt(pos.x + tan.y * 2.5, pos.y - tan.x * 2.5);
      const q2 = pt(pos.x - tan.y * 2.5, pos.y + tan.x * 2.5);
      const outside = path.contains(q1.u, q1.v) ? q2 : q1;
      const k = keep(outside);
      if (k && !open) {
        out.moveTo(pos.x, pos.y);
        open = true;
      } else if (k) out.lineTo(pos.x, pos.y);
      else open = false;
    }
  }
}

/** A pick held in a posed hand: its rounded broad end in the pinch, its
 *  point out toward the strings — only what shows outside the hand. */
function pickPath(pick: { a: V3; b: V3; tip: V3 }, view: HandView, hand: SkPath): SkPath {
  const P = (q: V3) => {
    const r = view(q);
    return pt(r.u, r.v);
  };
  const pk = Skia.PathBuilder.Make();
  const a = P(pick.a);
  const b = P(pick.b);
  const t = P(pick.tip);
  pk.moveTo(a.u, a.v);
  pk.quadTo((a.u + b.u) / 2 + (a.u + b.u - 2 * t.u) * 0.15, (a.v + b.v) / 2 + (a.v + b.v - 2 * t.v) * 0.15, b.u, b.v);
  pk.lineTo(t.u, t.v);
  pk.close();
  return Skia.Path.MakeFromOp(pk.build(), hand, PathOp.Difference) ?? pk.build();
}

/** Both hands' nails as one path. */
function joinedNails(a: HandShape | null, b: HandShape | null): SkPath {
  const p = Skia.PathBuilder.Make();
  if (a?.nails) p.addPath(a.nails);
  if (b?.nails) p.addPath(b.nails);
  return p.build();
}

/** The convex hull of picture points (monotone chain). */
function hull2(points: Pt[]): Pt[] {
  const p = [...points].sort((a, b) => a.u - b.u || a.v - b.v);
  if (p.length < 3) return p;
  const cr = (o: Pt, a: Pt, b: Pt) => (a.u - o.u) * (b.v - o.v) - (a.v - o.v) * (b.u - o.u);
  const lo: Pt[] = [];
  for (const q of p) {
    while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  const up: Pt[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
    up.push(q);
  }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
}

/** The nails' paint: a paler, faintly glossy plate with a fine edge. */
export const NAIL = { fill: '#d6bcab', edge: '#6e5646', opacity: 0.62 } as const;
/** Fingernails painted over a hand (any art with the house hand). */
export function Nails({ path }: { path: SkPath | null | undefined }) {
  if (!path) return null;
  return (
    <Group opacity={NAIL.opacity}>
      <Path path={path} color={NAIL.fill} />
      <Path path={path} style="stroke" strokeWidth={0.9} color={NAIL.edge} opacity={0.7} />
    </Group>
  );
}

/**
 * THE HAND (figure polish 2026-10-10, owner: "high-end drawings everywhere …
 * my peers are my critics" — the old hands were flat mittens). Built from
 * the adult hand's real parts, in its own frame (x along the hand from the
 * wrist crease, y across; −y the thumb side):
 *   • adult hand ≈ 180 mm wrist crease → middle fingertip (≈ 0.79 of the
 *     228 mm head), palm ≈ 100 mm, breadth across the knuckles ≈ 84 mm;
 *   • four fingers, each three phalanges ≈ 45 / 28 / 22 % of its length —
 *     index 70, middle 78, ring 73, little 57 mm — ≈ 22 mm wide at the base,
 *     tapering to ≈ 16 mm at the tip; the knuckles (MCP) on an arc, the
 *     middle finger's furthest out;
 *   • the thumb from the base of the palm (its metacarpal inside the thenar
 *     mass), two phalanges, ≈ 22 mm wide;
 *   • the wrist ≈ 56 mm wide, narrower than the cuff it leaves.
 * Each kind poses those parts round what it holds: a relaxed open hand
 * (back), a fist round a pick or a stick, fingers arched over a fingerboard,
 * fingers curved down onto keys, a hand over a steel bar.
 */
const FINGERS = [
  // knuckle (x, y), splay (rad), phalanges (mm), radii base → tip (mm)
  { x: 95, y: -27, a: -0.07, seg: [32, 20, 16], r: [11.0, 10.2, 9.2, 8.0] },
  { x: 100, y: -8.5, a: -0.02, seg: [35, 22, 18], r: [11.4, 10.6, 9.6, 8.3] },
  { x: 97, y: 9.5, a: 0.04, seg: [33, 21, 17], r: [10.8, 10.0, 9.0, 7.9] },
  { x: 88, y: 26, a: 0.12, seg: [26, 16, 13], r: [9.6, 8.9, 8.0, 7.0] },
] as const;
/** Where the stick crosses a 'bow' hand, in its frame (x along the hand from
 *  the wrist crease, y toward the floor): under the middle finger's middle
 *  phalanx, the thumb's tip just below it. */
export const BOW_GRIP = { x: 134, y: 22 } as const;
/** The proximal phalanx of each finger in a fist (mm). */
const FIST_LEN = [33, 36, 34, 28] as const;

/** A digit through joints from (x0, y0) in the hand frame: each phalanx
 *  turned by its bend; returns the outline and the joints. */
function digit(L: (x: number, y: number) => Pt, x0: number, y0: number, a0: number, seg: readonly number[], bends: readonly number[], r: readonly number[]) {
  let x = x0;
  let y = y0;
  let a = a0;
  const joints: Pt[] = [L(x, y)];
  for (let i = 0; i < seg.length; i++) {
    a += bends[i] ?? 0;
    x += Math.cos(a) * seg[i];
    y += Math.sin(a) * seg[i];
    joints.push(L(x, y));
  }
  return { path: limb(joints, [...r]), joints };
}

/**
 * THE WRIST leaving the cuff (owner 2026-10-10: "the forearm meets the hand
 * with no wrist"): the bare wrist ≈ 56 mm across from the cuff's edge
 * (ARM.cuffGap behind the wrist crease, square to the FOREARM) to the crease,
 * then widening into the heel of the hand (≈ 64 mm) — so the narrowing reads
 * between the sleeve and the hand, and a bent wrist bends here.
 * `fore`: the forearm's direction (radians; default the hand's own).
 */
function wristOf(L: (x: number, y: number) => Pt, h: Hand, fore?: number, half = 27.5): SkPath {
  // Art that draws its own sleeve to the wrist passes no forearm: the wrist
  // column it has always had, under that sleeve's end.
  if (fore === undefined) return capsule(L(-22, 0), L(26, 0), 26, 30);
  const w = h.wrist;
  const at = (a: number) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    return (x: number, y: number) => pt(w.u + x * c - y * s, w.v + x * s + y * c);
  };
  const f = fore;
  const F = at(f);
  // The crease turns half way between the forearm and the hand; the heel of
  // the hand ≈ 9 mm wider than the wrist.
  const M = at(f + Math.atan2(Math.sin(h.dir - f), Math.cos(h.dir - f)) / 2);
  const col = union(capsule(F(-(ARM.cuffGap + 24), 0), M(0, 0), half, half), capsule(M(0, 0), L(18, 0), half, half + 4.5));
  // Square at the cuff's edge, so no skin lies over the sleeve.
  return trimAtCuff(col, w, f);
}

/** The hand trimmed square at the cuff's edge (ARM.cuffGap behind the wrist
 *  crease, square to the forearm), so no skin ever lies over the sleeve. */
function trimAtCuff(path: SkPath, w: Pt, fore: number): SkPath {
  const c = Math.cos(fore);
  const s = Math.sin(fore);
  const P = (x: number, y: number) => [w.u + x * c - y * s, w.v + x * s + y * c] as const;
  const back = -ARM.cuffGap;
  const q = Skia.PathBuilder.Make();
  const a = P(back, -400);
  const b = P(back, 400);
  const d = P(back - 600, 400);
  const e = P(back - 600, -400);
  q.moveTo(a[0], a[1]);
  q.lineTo(b[0], b[1]);
  q.lineTo(d[0], d[1]);
  q.lineTo(e[0], e[1]);
  q.close();
  return Skia.Path.MakeFromOp(path, q.build(), PathOp.Difference) ?? path;
}

/** A wrist bends at most ≈ 70° from the forearm's line (flexion/extension
 *  or a little less to the sides): the hand's direction, held to that. */
export function wristLimit(fore: number, dir: number, max = (70 * Math.PI) / 180): number {
  const d = Math.atan2(Math.sin(dir - fore), Math.cos(dir - fore));
  return Math.abs(d) <= max ? dir : fore + Math.sign(d) * max;
}

/** A hand (in its own frame), as one outline plus its knuckle and finger
 *  lines; `pick` adds a pick's tip. Exported for art with its own figure. */
export function handShape(h: Hand, fore?: number, foreLen?: number): HandShape {
  // THE HAND MODEL (figure pass 3): a fretting hand seen from the front and a
  // pick held over the strings are posed bone by bone (handPoses.ts) — every
  // pad on its string behind its fret, the thumb behind the neck.
  if (h.posed) {
    const d = drawHand3(h.posed.sk, h.posed.view, { fore, foreshortened: foreLen !== undefined && foreLen < 0.85 * 255, cut: h.posed.cut });
    const pk = h.posed.pick ? pickPath(h.posed.pick, h.posed.view, d.path) : null;
    let bar: SkPath | null = null;
    if (h.posed.bar) {
      const v = h.posed.view;
      const a = v(h.posed.bar.a);
      const b = v(h.posed.bar.b);
      bar = capsule(pt(a.u, a.v), pt(b.u, b.v), h.posed.bar.r, h.posed.bar.r);
    }
    return { path: d.path, lines: d.lines, pick: pk, bar, thumbBehind: d.behind, nails: d.nails };
  }
  if (h.kind === 'fret' && h.board && h.board.tips.length >= 4) {
    const sk = fretFront(h as Hand & { board: NonNullable<Hand['board']> });
    const d = drawHand3(sk, FLAT_VIEW, { fore, foreshortened: foreLen !== undefined && foreLen < 0.85 * 255, cut: { p: { x: 0, y: h.board.v, z: -16 }, n: { x: 0, y: 0, z: 1 } } });
    return { path: d.path, lines: d.lines, pick: null, bar: null, thumbBehind: d.behind, nails: d.nails };
  }
  if (h.kind === 'pick') {
    const sk = pickFront(h);
    const d = drawHand3(sk, FLAT_VIEW, { fore });
    return { path: d.path, lines: d.lines, pick: pickPath(sk.pick, FLAT_VIEW, d.path), bar: null, thumbBehind: null, nails: d.nails };
  }

  const L = local(h);
  const W = BODY.handW / 2;
  const lines = Skia.PathBuilder.Make();
  if (h.kind === 'grip') {
    // A loose FIST seen from its back: the palm, the four proximal phalanges
    // running forward to a row of rounded middle knuckles (the rest of each
    // finger folded under, its middle phalanx peeking below), the thumb along
    // the top pressing the pick against the side of the index finger (or
    // wrapped round the stick).
    const palm = smooth([L(-6, -27), L(36, -36), L(78, -40), L(96, -36), L(102, -10), L(100, 14), L(92, 34), L(62, 38), L(24, 32), L(-6, 26)], 0.55);
    const fist = FINGERS.map((f, i) => capsule(L(f.x - 4, f.y), L(f.x - 4 + FIST_LEN[i], f.y + f.a * FIST_LEN[i] * 0.4), f.r[0], f.r[0] + 0.6));
    const folded = FINGERS.map((f, i) => capsule(L(f.x + FIST_LEN[i] - 6, f.y + 7), L(f.x + FIST_LEN[i] - 22, f.y + 11), f.r[0] - 1.4, f.r[0] - 2));
    const thumb = digit(L, 16, -30, -0.5, [40, 30, 24], [0, 0.42, 0.12], [15, 13, 11.5, 9.6]);
    // The gaps between the knuckles of the curled fingers.
    for (let i = 0; i < 3; i++) {
      const f0 = FINGERS[i];
      const f1 = FINGERS[i + 1];
      const y = (f0.y + f1.y) / 2;
      lines.addPath(curve([L(f0.x + 6, y), L(f0.x + 30, y + 1)]));
    }
    // The knuckle row (MCP) across the back, and each middle knuckle's crease.
    lines.addPath(curve([L(92, -36), L(99, -9), L(96, 12), L(86, 32)]));
    FINGERS.forEach((f, i) => {
      const x = f.x + FIST_LEN[i];
      lines.addPath(curve([L(x - 8, f.y - f.r[0] * 0.55), L(x - 3, f.y), L(x - 8, f.y + f.r[0] * 0.55)]));
    });
    // The thumb's joint crease and its nail.
    const tj = thumb.joints;
    lines.addPath(crease(tj[1], tj[2], 0.92, 9, 2));
    lines.addPath(crease(tj[2], tj[3], 0.62, 6, -1.5));
    const pick: SkPath | null = null;
    return { path: union(wristOf(L, h, fore), palm, ...folded, ...fist, thumb.path), lines: lines.build(), pick, bar: null, thumbBehind: null };
  }
  if (h.kind === 'fret' && h.board) {
    // Seen from the front: the heel of the palm below the neck, the fingers
    // side by side from a knuckle row ≈ 21 mm apart (touching at their
    // bases) and FANNING to their frets, each arched — the knuckle just below
    // the board's edge, the middle joint up over the edge, the end joint over
    // its string, the tip down on it (owner 2026-10-10: thin splayed fingers
    // read as a claw); the thumb's tip shows over the top edge (it is behind
    // the neck).
    const bd = h.board;
    const lowEdge = bd.v + bd.half;
    const tips = bd.tips;
    const tipVs = [-0.3, 0.05, 0.32, -0.08].map((t) => bd.v + t * bd.half);
    const knuckleV = lowEdge + 12;
    const lo = Math.min(...tips);
    const hi = Math.max(...tips);
    const cu = (lo + hi) / 2 + 4;
    const dirU = Math.sign(tips[tips.length - 1] - tips[0]) || 1;
    const ku = tips.map((_, i) => cu + (i - 1.5) * 21 * dirU);
    const kLo = Math.min(...ku);
    const kHi = Math.max(...ku);
    const w = h.wrist;
    // The wrist's frame, toward the knuckle row: the palm's heel just past the crease.
    const toK = angleOf(w, pt(cu, knuckleV + 20));
    const Lk = local({ ...h, dir: toK });
    const yk = Math.sin(toK) <= 0 ? 1 : -1; // −u side of the heel
    const palm = smooth(
      [
        Lk(12, -27 * yk),
        pt(kLo - 14, knuckleV + 30),
        pt(kLo - 8, knuckleV + 2),
        pt(cu, knuckleV - 6),
        pt(kHi + 8, knuckleV + 2),
        pt(kHi + 16, knuckleV + 30),
        Lk(12, 27 * yk),
      ],
      0.55,
    );
    // The wrist out of the cuff, along the hand toward the knuckle row.
    const wrist = wristOf(local({ ...h, dir: toK }), { ...h, dir: toK }, fore);
    const fingers = tips.map((tu, i) => {
      const k = pt(ku[i], knuckleV);
      const tip = pt(tu, tipVs[i]);
      const pip = pt(k.u + (tu - k.u) * 0.45, lowEdge - 4);
      const dip = pt(k.u + (tu - k.u) * 0.82, Math.min(pip.v - 8, tip.v + 11));
      const f = FINGERS[i] ?? FINGERS[3];
      // The middle joint's knuckle and the end joint's crease.
      lines.addPath(crease(k, pip, 0.9, f.r[1] * 0.75, 2));
      lines.addPath(crease(pip, dip, 0.9, f.r[2] * 0.65, 1.5));
      return limb([k, pip, dip, tip], [f.r[0] + 0.8, f.r[1] + 0.6, f.r[2] + 0.4, f.r[3] + 0.4]);
    });
    // The knuckle row across the back of the hand.
    lines.addPath(curve([pt(kLo - 6, knuckleV + 12), pt(cu, knuckleV + 6), pt(kHi + 8, knuckleV + 12)]));
    const tu = (tips[0] + tips[1]) / 2 + 10;
    const thumb = capsule(pt(tu - 8, bd.v - bd.half + 6), pt(tu + 6, bd.v - bd.half - 16), 11.5, 10);
    return { path: union(wrist, palm, ...fingers), lines: lines.build(), pick: null, bar: null, thumbBehind: thumb };
  }
  if (h.kind === 'bar' && h.board) {
    // A steel bar across the strings, the hand resting over it, three fingers
    // curled down in front (the fourth behind them).
    const bu = h.board.tips[0];
    const bv = h.board.v;
    const bar =
      h.board.half > 20
        ? capsule(pt(bu, bv - h.board.half), pt(bu, bv + h.board.half), 11, 11)
        : (() => {
            const p = Skia.PathBuilder.Make();
            p.addCircle(bu, bv, h.board.half);
            return p.build();
          })();
    const centre = h.board.half > 20 ? pt(bu + 8, bv - 2) : pt(bu, bv - 34);
    const toC = angleOf(h.wrist, centre);
    const palm = union(wristOf(local({ ...h, dir: toC }), { ...h, dir: toC }, fore), limb([lerp(h.wrist, centre, 0.15), lerp(h.wrist, centre, 0.55), centre], [29, 36, 38]));
    const fingersEnd = h.board.half > 20 ? pt(bu + 46, bv + 22) : pt(bu + 32, bv + 6);
    const root = pt(centre.u + 16, centre.v - 6);
    const fingers = [-12, 0, 12].map((o) => {
      const a = pt(root.u, root.v + o);
      const b = pt(fingersEnd.u, fingersEnd.v + o * 0.8);
      return limb([a, lerp(a, b, 0.55), b], [10, 9, 7.5]);
    });
    lines.addPath(crease(root, fingersEnd, 0.55, 16, 2));
    return { path: union(palm, ...fingers), lines: lines.build(), pick: null, bar, thumbBehind: null };
  }
  if (h.kind === 'bow') {
    // THE BOW HOLD from the side (owner 2026-10-10: the bow hand read as a flat
    // paw). The hand pronated over the stick, seen from its little-finger
    // side: the narrow wrist (≈ 42 mm thick in profile) out of the cuff, the
    // back of the hand sloping to the knuckles, the fingers draped over the
    // stick — each middle phalanx across it, the tips curled round its far
    // side, each finger's tip a little further back and lower than the one
    // beyond it (index, middle, ring) — the little finger arched, its tip on
    // top of the stick; the thumb bent under the stick opposite the middle
    // finger (thumbBehind: painted behind the stick). +y toward the floor,
    // whichever way the hand points. BOW_GRIP is where the stick crosses.
    const flip = Math.cos(h.dir) >= 0 ? 1 : -1;
    const K = (x: number, y: number) => L(x, y * flip);
    const palm = smooth([K(8, -22), K(36, -27), K(74, -27), K(96, -22), K(106, -9), K(103, 6), K(95, 20), K(72, 27), K(32, 28), K(8, 24)], 0.55);
    // Far to near: index, middle, ring (knuckle, middle joint, end joint, tip).
    const drape = [
      { j: [K(98, -16), K(126, -7), K(142, 14), K(140, 32)], r: FINGERS[0].r },
      { j: [K(103, -3), K(131, 7), K(140, 30), K(131, 46)], r: FINGERS[1].r },
      { j: [K(99, 10), K(124, 21), K(128, 42), K(118, 55)], r: FINGERS[2].r },
    ];
    // The little finger: arched up from its knuckle, the tip down on the stick.
    const little = { j: [K(91, 19), K(108, 9), K(122, 9), K(129, 17)], r: FINGERS[3].r };
    const ds = [...drape, little].map((f) => ({ joints: f.j, path: limb(f.j, [...f.r]) }));
    const thumb = digit(K, 26, 16, 0.22, [44, 30, 24], [0, 0.12, -0.62], [15, 13, 11.5, 9.6]);
    // Each finger's edge where it lies over the one beyond it, never inside
    // the back of the hand; the knuckle row; the middle joints' creases.
    let nearer: SkPath | null = null;
    for (let i = ds.length - 1; i >= 0; i--) {
      let vis = Skia.Path.MakeFromOp(ds[i].path, palm, PathOp.Difference) ?? ds[i].path;
      if (nearer) vis = Skia.Path.MakeFromOp(vis, nearer, PathOp.Difference) ?? vis;
      if (i < ds.length - 1) lines.addPath(vis);
      nearer = nearer ? union(nearer, ds[i].path) : ds[i].path;
    }
    lines.addPath(curve([K(96, -20), K(105, -7), K(101, 8), K(93, 20)]));
    for (const d of ds) lines.addPath(crease(d.joints[1], d.joints[2], 0.12, 5.5, 1.5));
    return { path: union(wristOf(L, h, fore, 21), palm, ...ds.map((d) => d.path)), lines: lines.build(), pick: null, bar: null, thumbBehind: thumb.path };
  }
  if (h.kind === 'keys' || h.kind === 'wrap') {
    // Seen from the side: the back of the hand arched over the keys, the
    // fingers curving down at each joint to the key tops (three show, each a
    // little behind the last), the thumb along the near edge. 'wrap': the
    // same fingers curled round a neck or a tube, the thumb behind it. The
    // fingers always curl toward the floor, whichever way the hand points.
    const flip = Math.cos(h.dir) >= 0 ? 1 : -1;
    const K = (x: number, y: number) => L(x, y * flip);
    const palm = smooth([K(-10, -24), K(40, -32), K(92, -26), K(108, -10), K(104, 12), K(60, 22), K(-10, 20)], 0.55);
    // (Lab art fix 2026-10-16, the grader at 3x: "flat mitts with a hint of
    // fingers".) Each finger stands a little further back than the one in
    // front and curls a little more at its middle joint, and each one's
    // outline is drawn where it lies over the next — so the three read as
    // separate fingers arched onto the keys, not one rounded block.
    const fingers = [
      { dx: 0, dy: 0, k: 1, c: 0 },
      { dx: -8, dy: -6, k: 0.94, c: 0.06 },
      { dx: -17, dy: -11, k: 0.8, c: 0.1 },
    ].map((o, i) => {
      const d = digit(K, 98 + o.dx, -12 + o.dy, -0.05, [34 * o.k, 22 * o.k, 17 * o.k], [0.3, 0.64 + o.c, 0.44], [10, 9.2, 8.2, 7]);
      if (i === 0) {
        lines.addPath(crease(d.joints[0], d.joints[1], 0.95, 8, 2));
        lines.addPath(crease(d.joints[1], d.joints[2], 0.95, 7, 2));
        lines.addPath(crease(d.joints[2], d.joints[3], 0.6, 5, -1.5));
      }
      return d.path;
    });
    // The near fingers' edges over the ones behind them (never inside the palm).
    for (let i = 0; i < fingers.length - 1; i++) {
      const edge = Skia.Path.MakeFromOp(fingers[i], palm, PathOp.Difference);
      if (edge) lines.addPath(edge);
    }
    lines.addPath(curve([K(96, -24), K(104, -10)]));
    if (h.kind === 'wrap') return { path: union(wristOf(L, h, fore, 23.5), palm, ...fingers), lines: lines.build(), pick: null, bar: null, thumbBehind: null };
    const thumb = digit(K, 18, 10, 0.32, [40, 28, 20], [0, -0.2, 0.25], [14, 12, 10.5, 9]);
    return { path: union(wristOf(L, h, fore, 23.5), palm, ...fingers, thumb.path), lines: lines.build(), pick: null, bar: null, thumbBehind: null };
  }
  // 'above' / 'rest': the relaxed hand seen from its back — the palm, four
  // fingers lying nearly together (a hair of space between them), slightly
  // fanned, the thumb apart along the side.
  const palm = smooth([L(-6, -26), L(36, -35), L(74, -40), L(95, -37), L(101, -10), L(98, 12), L(88, 33), L(60, 37), L(22, 31), L(-6, 25)], 0.55);
  const fingers = FINGERS.map((f) => digit(L, f.x - 6, f.y, f.a, [f.seg[0] + 6, f.seg[1], f.seg[2]], [0, 0.03, 0.03], f.r));
  const thumb = digit(L, 18, -28, -0.4, [40, 30, 24], [0, 0.24, 0.1], [15.5, 13.5, 11.5, 9.6]);
  // The knuckle row and each finger's two joint creases; the thumb's crease.
  lines.addPath(curve([L(90, -36), L(98, -9), L(95, 11), L(85, 32)]));
  for (const d of fingers) {
    lines.addPath(crease(d.joints[1], d.joints[2], 0.06, 5.5, 1.5));
    lines.addPath(crease(d.joints[2], d.joints[3], 0.08, 4.5, 1.2));
  }
  lines.addPath(crease(thumb.joints[2], thumb.joints[3], 0.06, 7, 1.5));
  // Seen from its back, every digit shows its nail (pass 3: suggested at close range).
  const nails = Skia.PathBuilder.Make();
  for (const d of [...fingers, thumb]) {
    const n = nail2D(d.joints[2], d.joints[3], d === thumb ? 9.6 : FINGERS[fingers.indexOf(d)].r[3]);
    if (n) nails.addPath(n);
  }
  const path = union(wristOf(L, h, fore), palm, ...fingers.map((d) => d.path), thumb.path);
  return { path, lines: lines.build(), pick: null, bar: null, thumbBehind: null, nails: Skia.Path.MakeFromOp(nails.build(), path, PathOp.Intersect) ?? nails.build() };
}

/** A nail on a digit's last bone seen from its back (a → b toward the tip):
 *  a rounded plate ≈ 0.7 of the tip's width, over the outer ≈ 60 % of the bone. */
function nail2D(a: Pt, b: Pt, rTip: number): SkPath | null {
  const L = dist(a, b);
  if (L < 6) return null;
  const d = pt((b.u - a.u) / L, (b.v - a.v) / L);
  const n = pt(-d.v, d.u);
  const c = pt(a.u + d.u * L * 0.64, a.v + d.v * L * 0.64);
  const hl = Math.min(L * 0.34, rTip * 0.95);
  const hw = rTip * 0.7;
  const ring: Pt[] = [];
  for (let k = 0; k < 12; k++) {
    const t = (k / 12) * Math.PI * 2;
    const al = Math.cos(t) * hl;
    const ac = Math.sin(t) * hw * (Math.cos(t) > 0 ? 0.92 : 1);
    ring.push(pt(c.u + d.u * al + n.u * ac, c.v + d.v * al + n.v * ac));
  }
  return smooth(ring, 0.5);
}

/**
 * THE LEFT HAND ON A BOWED INSTRUMENT'S NECK, seen from the side (owner
 * 2026-10-10: "left hand on the neck of the violin though is upside down";
 * the cello, viola and bass the same). Real anatomy: the palm faces the neck
 * (not touching it) on its far side, the thumb behind the neck, the wrist
 * straight in line with the forearm; the fingers come up from behind the
 * board, arch OVER it and press DOWN onto the strings, tips pointing into
 * the board, the knuckles toward the scroll. In the picture:
 *   • `behind` — the wrist, the palm and the finger roots, painted BEHIND the
 *     instrument (only what shows past the neck is seen);
 *   • `front` — the arched fingers, painted over the instrument but cut at the
 *     strings' line, so each finger rises from behind the board.
 * `tips`: the four stops on the strings, index (nearest the scroll) first;
 * `a`: along the neck toward the scroll; `b`: off the board's face (the side
 * the strings face); `elbow`: where the forearm comes from.
 */
export function neckHand(tips: Pt[], a: Pt, b: Pt, elbow: Pt): { wrist: Pt; dir: number; behind: SkPath; front: SkPath; lines: SkPath } {
  const V = (p: Pt, da: number, db: number) => pt(p.u + a.u * da + b.u * db, p.v + a.v * da + b.v * db);
  const lines = Skia.PathBuilder.Make();
  const fingers = tips.map((t, i) => {
    const f = FINGERS[i] ?? FINGERS[3];
    const k = V(t, 15, -14); // the knuckle, behind the board's edge, toward the scroll
    const pip = V(t, 10, 19); // the middle joint, up over the board
    const dip = V(t, 2, 15);
    const tip = V(t, 0, 2); // the tip down on its string
    lines.addPath(crease(pip, dip, 0.2, f.r[1] * 0.7, 1.5));
    return { path: limb([k, pip, dip, tip], [f.r[0], f.r[1], f.r[2], f.r[3] + 0.3]), k };
  });
  const km = pt(fingers.reduce((q, f) => q + f.k.u, 0) / fingers.length, fingers.reduce((q, f) => q + f.k.v, 0) / fingers.length);
  // The wrist on the line from the elbow to the knuckles (a straight wrist), a palm's length short of them.
  const L0 = Math.max(1, dist(elbow, km));
  const d = pt((km.u - elbow.u) / L0, (km.v - elbow.v) / L0);
  const W = pt(km.u - d.u * 96, km.v - d.v * 96);
  const dir = Math.atan2(d.v, d.u);
  const h: Hand = { wrist: W, dir, kind: 'rest' };
  const H = local(h);
  // The palm from the wrist to the knuckle row (wherever along it the knuckles fall).
  const ys = fingers.map((f) => (f.k.u - W.u) * -Math.sin(dir) + (f.k.v - W.v) * Math.cos(dir));
  const y0 = Math.min(...ys) - 11;
  const y1 = Math.max(...ys) + 11;
  const palm = smooth([H(4, -27), H(44, Math.min(-33, y0 * 0.8)), H(90, y0), H(100, y0 + 8), H(100, y1 - 8), H(90, y1), H(44, Math.max(33, y1 * 0.8)), H(4, 27)], 0.5);
  const roots = fingers.map((f, i) => capsule(H(80, ys[i] * 0.85), f.k, 11, (FINGERS[i] ?? FINGERS[3]).r[0]));
  const behind = union(wristOf(H, h, Math.atan2(W.v - elbow.v, W.u - elbow.u)), palm, ...roots);
  // The fingers only from the strings' line out (they rise from behind the board).
  const tm = pt(tips.reduce((q, t) => q + t.u, 0) / tips.length, tips.reduce((q, t) => q + t.v, 0) / tips.length);
  const o = V(tm, 0, -1);
  const q = Skia.PathBuilder.Make();
  const c0 = V(o, -2000, 0);
  const c1 = V(o, 2000, 0);
  const c2 = V(o, 2000, 2000);
  const c3 = V(o, -2000, 2000);
  q.moveTo(c0.u, c0.v);
  q.lineTo(c1.u, c1.v);
  q.lineTo(c2.u, c2.v);
  q.lineTo(c3.u, c3.v);
  q.close();
  const all = union(...fingers.map((f) => f.path));
  const front = Skia.Path.MakeFromOp(all, q.build(), PathOp.Intersect) ?? all;
  return { wrist: W, dir, behind, front, lines: lines.build() };
}

/* ── the parts ── */

type Mass = { path: SkPath; tone: FigureTone; far?: boolean; quiet?: SkPath | null; box?: GarmentBox | null; soft?: SkPath | null; emerge?: Emerge | null };

type Built = {
  behind: Mass[];
  front: Mass[];
  shoes: Mass[];
  foldsBehind: { path: SkPath; light: string; clip?: SkPath }[];
  foldsFront: { path: SkPath; light: string }[];
  handLines: SkPath;
  /** The fingernails (pass 3): painted over the hands. */
  nails: SkPath;
  shirtLines: SkPath;
  shirtLinesFront: SkPath;
  buttons: Pt[];
  belt: SkPath | null;
  head: HeadPaths;
  bars: { path: SkPath; box: { u0: number; v0: number; u1: number; v1: number } }[];
  pick: SkPath | null;
  shadow: SkPath | null;
  strap: SkPath | null;
};

const boxOf = (p: SkPath) => {
  const b = p.getBounds();
  return { u0: b.x, v0: b.y, u1: b.x + b.width, v1: b.y + b.height };
};

const SHIRT_LIGHT = FIGURE_TONES.shirt.rim;
const TROUSER_LIGHT = FIGURE_TONES.trousers.rim;

/** Several open strokes as one path (never a PathOp: those fill). */
function joined(...ps: SkPath[]): SkPath {
  const p = Skia.PathBuilder.Make();
  for (const q of ps) p.addPath(q);
  return p.build();
}

/**
 * THE ARM'S WIDTHS in a shirt sleeve (half-widths, mm; owner 2026-10-10 at
 * 3×: "arm, elbow, wrist and hand need to be more anatomically correct").
 * An adult: the upper arm ≈ 88 mm across under the deltoid, narrowing to
 * ≈ 74 mm over the elbow; the forearm swells to ≈ 80 mm in its upper third
 * (the flexor and extensor bellies) and tapers to the cuff ≈ 62 mm, which
 * ends ≈ 16 mm short of the wrist crease — the bare wrist (≈ 56 mm, the
 * hand's own) shows between the cuff and the heel of the hand.
 */
export const ARM = { root: 44, upper: 42, elbow: 37, belly: 40, cuff: 31, cuffGap: 16 } as const;

/**
 * ONE ARM as one smooth outline: shoulder → elbow → wrist (figure polish
 * round 5, 2026-10-10 — the old arm was two tapered capsules unioned, a
 * smooth tube with no readable elbow). Built as the contour itself:
 *   • the upper arm tapering from the deltoid to the elbow;
 *   • the ELBOW: on the outer side of a bent arm the point of the elbow (the
 *     olecranon) carries the upper arm's line a little past the joint and
 *     turns there as a slight angle; on the inner side the crook is a soft
 *     CONCAVE fold where the biceps meets the forearm's muscle (never a
 *     constant-radius bend);
 *   • the forearm swelling in its upper third and tapering to the cuff;
 *   • the cuff cut square to the forearm, ARM.cuffGap short of the wrist.
 * No seam is stroked across it: it is one mass, shaded by FigureMass.
 * Exported for art that builds its own figure geometry (the bowed family).
 */
export function armPath(root: Pt, e: Pt, w: Pt, R: { root: number; upper: number; elbow: number; belly: number; cuff: number; cuffGap: number } = ARM): SkPath {
  const L1 = dist(root, e);
  const L2raw = dist(e, w);
  if (L1 < R.elbow * 3 || L2raw < R.elbow * 3 + R.cuffGap) {
    // Foreshortened (an arm seen nearly end-on, from above): too short for
    // the elbow's contour — the plain tapered mass.
    return limb([root, e, w], [R.root, R.elbow, R.cuff]);
  }
  const d1 = { u: (e.u - root.u) / L1, v: (e.v - root.v) / L1 };
  const d2 = { u: (w.u - e.u) / L2raw, v: (w.v - e.v) / L2raw };
  const L2 = L2raw - R.cuffGap; // the cuff stops short of the wrist crease
  const n1 = { u: -d1.v, v: d1.u };
  const n2 = { u: -d2.v, v: d2.u };
  const cr = d1.u * d2.v - d1.v * d2.u;
  const bend = Math.atan2(Math.abs(cr), d1.u * d2.u + d1.v * d2.v); // 0 = straight
  const inner = cr >= 0 ? 1 : -1; // the side (along n) of the crook
  const on = (o: Pt, d: Pt, n: Pt, a: number, s: number) => pt(o.u + d.u * a + n.u * s, o.v + d.v * a + n.v * s);
  const k = Math.min(1, bend / 1.1); // how much of the elbow's angle shows
  // The forearm's widths along it (t from the elbow): the belly at ≈ 0.28.
  const foreR = (t: number) => (t < 0.28 ? R.elbow + (R.belly - R.elbow) * Math.sin((t / 0.28) * (Math.PI / 2)) : R.belly + (R.cuff - R.belly) * ((t - 0.28) / 0.72) ** 1.15);
  const side = (s: number): Pt[] => {
    // Root → elbow along the upper arm.
    const up: Pt[] = [on(root, d1, n1, 0, s * R.root), on(root, d1, n1, L1 * 0.32, s * R.upper), on(root, d1, n1, L1 * 0.66, s * (R.upper + R.elbow) / 2)];
    let joint: Pt[];
    if (bend < 0.02) {
      // Dead straight: the narrowing between the bellies, a hint of the elbow's point behind.
      joint = [on(e, d1, n1, 0, s * R.elbow * (s === inner ? 1 : 1.03))];
    } else if (s === inner) {
      // THE CROOK: where the upper arm's inner edge meets the forearm's.
      const a0 = on(e, d1, n1, 0, s * R.elbow);
      const b0 = on(e, d2, n2, 0, s * R.elbow);
      // Solve a0 + d1·x = b0 + d2·y.
      const det = d1.u * -d2.v - d1.v * -d2.u;
      const x = Math.abs(det) > 1e-6 ? ((b0.u - a0.u) * -d2.v - (b0.v - a0.v) * -d2.u) / det : 0;
      const back = -x; // how far behind the elbow (along the upper arm) the edges meet
      // A nearly straight arm (a hanging arm, bend < ≈ 14°): the two inner
      // edges are almost parallel, so their meeting point flies far up or down
      // the arm and the outline looped into a notch at the elbow (figure pass 2,
      // seen at 3× on the singer's hanging sleeve) — the edges simply run on.
      if (bend < 0.25 || Math.abs(back) > Math.min(L1, L2) * 0.42) {
        joint = [on(e, d1, n1, -R.elbow * 0.9, s * R.elbow), on(e, d2, n2, R.elbow * 0.9, s * R.elbow)];
      } else {
        // The fold: the two edges run into it and the curve rounds it softly.
        const X = pt(a0.u + d1.u * x, a0.v + d1.v * x);
        const c = R.elbow * 0.95;
        joint = [pt(X.u - d1.u * c, X.v - d1.v * c), X, pt(X.u + d2.u * c, X.v + d2.v * c)];
      }
    } else {
      // THE POINT OF THE ELBOW (olecranon): a slight bony rise on the outer
      // line; on a bent arm it carries the upper arm's line a little past the
      // joint, then turns into the forearm's — a slight angle, not a round.
      // Round the outside of the joint (a folded arm's elbow is a rounded
      // point, never a spike), the bone standing a little proud at the middle.
      const r = R.elbow;
      const a1 = Math.atan2(s * n1.v, s * n1.u);
      const a2 = Math.atan2(s * n2.v, s * n2.u);
      const da = Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1));
      const steps = Math.max(1, Math.ceil(Math.abs(da) / 0.45));
      const arc: Pt[] = [];
      for (let i = 1; i < steps + 1; i++) {
        const t = i / (steps + 1);
        const an = a1 + da * t;
        const rr = r * (1.05 + 0.04 * k * Math.sin(Math.PI * t));
        arc.push(pt(e.u + Math.cos(an) * rr + d1.u * r * 0.25 * k * Math.sin(Math.PI * t), e.v + Math.sin(an) * rr + d1.v * r * 0.25 * k * Math.sin(Math.PI * t)));
      }
      joint = [on(e, d1, n1, -r * 0.8, s * r), ...arc, on(e, d2, n2, r * 0.8, s * r)];
    }
    const fore: Pt[] = [0.3, 0.62].map((t) => on(e, d2, n2, L2 * t, s * foreR(t)));
    return [...up, ...joint, ...fore, on(e, d2, n2, L2, s * R.cuff)];
  };
  // Round over the root (under the deltoid cap or the shoulder's outline),
  // from the +n side to the −n side.
  const cap = [-0.7, 0, 0.7].map((q) => pt(root.u - d1.u * R.root * Math.cos(q * 1.1) - n1.u * R.root * Math.sin(q * 1.1), root.v - d1.v * R.root * Math.cos(q * 1.1) - n1.v * R.root * Math.sin(q * 1.1)));
  // From the +n cuff corner back along +n to the root, round the cap, down
  // −n to its cuff corner; the cuff itself a straight edge square to the forearm.
  const ring = [...side(1).reverse(), ...cap, ...side(-1)];
  const p = curve(ring);
  p.close();
  // A deeply bent arm folds its inner edges over each other: one clean outline.
  return Skia.Path.MakeFromOp(p, p, PathOp.Union) ?? p;
}

/** A BARE ARM's widths (half-widths, mm; a T-shirt's short sleeve leaves it):
 *  narrower than the sleeved arm, the wrist ≈ 56 mm; the outline runs a
 *  little past the wrist crease so the hand drawn over it covers its end. */
export const BARE_ARM = { root: 42, upper: 40, elbow: 35, belly: 38, cuff: 28, cuffGap: -10 } as const;

/**
 * A FOREARM alone (close-ups that show only it, from the elbow's side to the
 * wrist): the muscle's swell in its upper third tapering to the wrist, one
 * smooth outline (owner 2026-10-10: a straight tube is not a forearm).
 * `w`: the width at the wrist (mm); the outline runs 6 mm past the wrist so
 * the hand covers its end.
 */
export function forearmPath(from: Pt, to: Pt, w: number): SkPath {
  const L = Math.max(1, dist(from, to));
  const d = pt((to.u - from.u) / L, (to.v - from.v) / L);
  const n = pt(-d.v, d.u);
  const rW = w / 2;
  const rB = rW * 1.38; // the belly
  const rE = rW * 1.28; // toward the elbow
  const at = (a: number, r: number) => [pt(from.u + d.u * a + n.u * r, from.v + d.v * a + n.v * r), pt(from.u + d.u * a - n.u * r, from.v + d.v * a - n.v * r)] as const;
  const st = [
    [0, rE],
    [L * 0.22, rB],
    [L * 0.5, rB * 0.9],
    [L * 0.8, rW * 1.05],
    [L + 6, rW],
  ] as const;
  const left = st.map(([a, r]) => at(a, r)[0]);
  const right = st.map(([a, r]) => at(a, r)[1]);
  const back = pt(from.u - d.u * rE, from.v - d.v * rE);
  return smooth([back, ...left, ...right.reverse()], 0.5);
}

/**
 * ONE ARM PAINTED AT TWO DEPTHS (an instrument passing between the upper arm
 * and the forearm): the arm's outline plus the two half-planes either side
 * of the elbow (square to the arm's mean direction there). Paint the farther
 * part with the whole outline and the nearer part with the same outline
 * clipped to its half — so no seam is ever drawn across the arm.
 */
export function splitArm(root: Pt, e: Pt, w: Pt, R: Parameters<typeof armPath>[3] = ARM): { path: SkPath; upperSide: SkPath; foreSide: SkPath } {
  const path = armPath(root, e, w, R);
  const l1 = Math.max(1e-6, dist(root, e));
  const l2 = Math.max(1e-6, dist(e, w));
  let mu = (e.u - root.u) / l1 + (w.u - e.u) / l2;
  let mv = (e.v - root.v) / l1 + (w.v - e.v) / l2;
  const lm = Math.hypot(mu, mv);
  if (lm > 1e-3) {
    mu /= lm;
    mv /= lm;
  } else {
    mu = -(e.v - root.v) / l1;
    mv = (e.u - root.u) / l1;
  }
  const half = (s: number) => {
    const B = 4000;
    const at = (a: number, b: number) => pt(e.u + mu * a - mv * b, e.v + mv * a + mu * b);
    const p = Skia.PathBuilder.Make();
    const c = [at(0, -B), at(0, B), at(s * B, B), at(s * B, -B)];
    p.moveTo(c[0].u, c[0].v);
    for (const q of c.slice(1)) p.lineTo(q.u, q.v);
    p.close();
    return p.build();
  };
  return { path, upperSide: half(-1), foreSide: half(1) };
}

/**
 * A SLEEVED ARM: the arm's outline (armPath) with its deltoid cap joined to
 * it. `root`: where the upper arm starts (the shoulder joint, or a little
 * under it so no cap rises above the shoulder line); `cap`: a deltoid mass.
 */
function sleeveArm(root: Pt, e: Pt, w: Pt, cap: SkPath | null = null): SkPath {
  return union(cap, armPath(root, e, w, SLEEVE));
}

/**
 * A SHIRT SLEEVE's widths (figure pass 2, owner 2026-10-15): cloth hangs over
 * the elbow, so the sleeve narrows there only a little (≈ 80 mm across, from
 * ≈ 84 above it) — the bare arm's pinch (ARM, 74 mm) drawn in a sleeve read as
 * a mannequin's joint. The elbow still reads by the bend and the point of the
 * elbow; the forearm's sleeve tapers to the cuff as before.
 */
export const SLEEVE = { root: 44, upper: 42, elbow: 40, belly: 40.5, cuff: 31.5, cuffGap: 16 } as const;

/** THE DELTOID along an arm (front view, figure pass 2): rounded over the
 *  shoulder joint, ≈ 45 mm each side of the arm's line, narrowing into the
 *  sleeve's own width ≈ 170 mm down — one shape with the sleeve. */
function capAlong(root: Pt, elbow: Pt): SkPath {
  const L = Math.max(1, dist(root, elbow));
  const d = pt((elbow.u - root.u) / L, (elbow.v - root.v) / L);
  const A = (al: number, ac: number) => pt(root.u + d.u * al - d.v * ac, root.v + d.v * al + d.u * ac);
  const end = Math.min(170, L * 0.6);
  return smooth([A(-44, 0), A(-30, 38), A(10, 45), A(70, 43), A(end * 0.75, 40.5), A(end, 28), A(end, -28), A(end * 0.75, -40.5), A(70, -43), A(10, -45), A(-30, -38)], 0.5);
}

/** The sleeve growing out of the shirt (FigureMass `emerge`): from the point of
 *  the shoulder `root` along the upper arm toward `elbow` — gone at 10 mm,
 *  fully there ≈ 150 mm down (where the deltoid ends). */
function emergeAlong(body: SkPath, root: Pt, elbow: Pt): Emerge {
  const L = Math.max(1, dist(root, elbow));
  const d = pt((elbow.u - root.u) / L, (elbow.v - root.v) / L);
  return { from: body, a: pt(root.u + d.u * 10, root.v + d.v * 10), b: pt(root.u + d.u * Math.min(150, L * 0.6), root.v + d.v * Math.min(150, L * 0.6)) };
}

/** Where a sleeve LEAVES the shirt body (FigureMass `soft`): the shirt within
 *  ≈ 150 mm of the shoulder joint. There the sleeve's edge is only a soft fold
 *  (it is the same cloth turning over the shoulder); further down, an arm in
 *  front of the body keeps its full contour — it really is in front. */
function atShoulder(shirt: SkPath, sh: Pt): SkPath | null {
  const d = Skia.PathBuilder.Make();
  d.addCircle(sh.u, sh.v, 150);
  return Skia.Path.MakeFromOp(d.build(), shirt, PathOp.Intersect);
}

/** The bounds of a whole garment (its body and sleeves): FigureMass `box`. */
function garmentBox(...ps: SkPath[]): GarmentBox {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const p of ps) {
    const r = p.getBounds();
    if (r.width <= 0 && r.height <= 0) continue; // an empty path (an arm not drawn)
    x0 = Math.min(x0, r.x);
    y0 = Math.min(y0, r.y);
    x1 = Math.max(x1, r.x + r.width);
    y1 = Math.max(y1, r.y + r.height);
  }
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

/** The cuff's seam: a line across the sleeve 36 mm up from its end. */
function cuffSeam(e: Pt, w: Pt): SkPath {
  const L = Math.max(1, dist(e, w));
  return crease(e, w, Math.max(0, 1 - 36 / L), 31, 2);
}

/**
 * THE SLEEVE AS CLOTH (figure pass 3, owner 2026-10-15: "shoulder transitions
 * from shirt sleeves to the shirt body look very unnatural"). Never a line
 * ALONG the sleeve (owner 2026-10-10: those read as welts) — only where the
 * cloth folds: at a bent ELBOW, one short soft crease in the crook (the cloth
 * gathering there), none on a straight arm. (The shoulder needs no line:
 * the sleeve grows out of the shirt — FigureMass `emerge`.) Drawn faint
 * (Folds, `SEAM_OPACITY`), clipped to the sleeve.
 */
function sleeveFolds(s: Pt, e: Pt, w: Pt): SkPath {
  const p = Skia.PathBuilder.Make();
  const L1 = dist(s, e);
  const L2 = dist(e, w);
  if (L1 < 90) return p.build(); // foreshortened (seen end-on): the cloth's lines would be guesses
  const d1 = pt((e.u - s.u) / L1, (e.v - s.v) / L1);
  if (L2 > 90) {
    const d2 = pt((w.u - e.u) / L2, (w.v - e.v) / L2);
    const cr = d1.u * d2.v - d1.v * d2.u;
    const bend = Math.atan2(Math.abs(cr), d1.u * d2.u + d1.v * d2.v);
    if (bend > 0.6) {
      // The crook's side: the bisector between the upper arm (reversed) and the forearm.
      let bi = pt(-d1.u + d2.u, -d1.v + d2.v);
      const bl = Math.hypot(bi.u, bi.v) || 1;
      bi = pt(bi.u / bl, bi.v / bl);
      // One gentle arc hugging the crook (two nested ones read as tick marks at 3×).
      p.addPath(curve([pt(e.u + bi.u * 16 - d1.u * 30, e.v + bi.v * 16 - d1.v * 30), pt(e.u + bi.u * 9, e.v + bi.v * 9), pt(e.u + bi.u * 16 + d2.u * 28, e.v + bi.v * 16 + d2.v * 28)]));
    }
  }
  return p.build();
}
/** How strongly the sleeve's seam and creases show (they are cloth, not outlines). */
const SEAM_OPACITY = 0.5;

/** Trouser folds for one leg: a soft crease below the knee, a short one down
 *  the shin. */
function legFolds(_h: Pt, k: Pt, a: Pt): SkPath {
  const p = Skia.PathBuilder.Make();
  p.addPath(crease(k, a, 0.16, BODY.kneeR * 0.45, 6));
  p.addPath(curve([lerp(k, a, 0.34), lerp(k, a, 0.66)]));
  return p.build();
}

function buildFront(pose: PlayerPose): Built {
  const n = pose.neck;
  const sR = pose.shoulderR;
  const sL = pose.shoulderL;
  const hipV = (pose.hipR.v + pose.hipL.v) / 2;
  const waistV = n.v + (hipV - n.v) * 0.68;
  // The shirt's body (figure polish 2026-10-10): the trapezius sloping
  // ≈ 17° from the side of the neck down to the point of the shoulder, the
  // deltoid rounding over the joint (the shoulder's outer contour ≈ 234 mm
  // from the midline: an adult's ≈ 470 mm across the deltoids), the side of
  // the chest under the arm, the waist, the hem over the hips.
  const S = (s: Pt, o: number) => (x: number, y: number) => pt(s.u + o * x, s.v + y);
  const R = S(sR, -1);
  const Lf = S(sL, 1);
  const torso = smooth(
    [
      pt(n.u - 54, n.v - 46),
      R(-70, -50),
      R(8, -38),
      // The point of the shoulder, then straight in under the arm: the
      // deltoid's swell belongs to the SLEEVE (capAlong), so it turns with the
      // arm and never stands out past a hanging arm as a pad (pass 2).
      R(36, 8),
      R(20, 78),
      R(-14, 170),
      pt(n.u - BODY.waistHalf, waistV),
      pt(pose.hipR.u - 62, hipV + 8),
      pt(n.u, hipV + 30),
      pt(pose.hipL.u + 62, hipV + 8),
      pt(n.u + BODY.waistHalf, waistV),
      Lf(-14, 170),
      Lf(20, 78),
      Lf(36, 8),
      Lf(8, -38),
      Lf(-70, -50),
      pt(n.u + 54, n.v - 46),
      pt(n.u, n.v + 14),
    ],
    0.5,
  );
  // Each arm hangs from its DELTOID — a cap that follows the shoulder's own
  // outline (so no round tube end rises over the shoulder line) with the
  // sleeve's set-in seam on its inner side — then a tapered sleeve.
  // (figure pass 2, owner 2026-10-15: the old fixed cap stood out past a
  // hanging arm as a shoulder pad) — the deltoid now lies ALONG the arm
  // (capAlong): it rounds over the joint and runs into the sleeve at the
  // sleeve's own width, whichever way the arm hangs.
  // The fretting arm (behind the neck).
  const capL = capAlong(pt(sL.u, sL.v + 12), pose.elbowL);
  const capR = capAlong(pt(sR.u, sR.v + 12), pose.elbowR);
  const armL = sleeveArm(pt(sL.u, sL.v + 12), pose.elbowL, pose.handL.wrist, capL);
  // The picking arm (over the body).
  const armR = sleeveArm(pt(sR.u, sR.v + 12), pose.elbowR, pose.handR.wrist, capR);
  // Legs: thighs toward the viewer (seated: the lap and the knees), shins
  // down to the shoes.
  const seated = pose.posture !== 'standing';
  const ankle = (f: Pt) => pt(f.u, f.v - 74);
  const legR = seated ? limb([pose.hipR, pose.kneeR, ankle(pose.footR)], [BODY.thighR, BODY.kneeR, BODY.ankleR]) : limb([pose.hipR, pose.kneeR, ankle(pose.footR)], [BODY.thighR, BODY.kneeR - 4, BODY.ankleR]);
  const legL = seated ? limb([pose.hipL, pose.kneeL, ankle(pose.footL)], [BODY.thighR, BODY.kneeR, BODY.ankleR]) : limb([pose.hipL, pose.kneeL, ankle(pose.footL)], [BODY.thighR, BODY.kneeR - 4, BODY.ankleR]);
  const pelvis = smooth([pt(pose.hipR.u - 70, hipV - 40), pt(pose.hipL.u + 70, hipV - 40), pt(pose.hipL.u + 74, hipV + 30), pt(n.u, hipV + 56), pt(pose.hipR.u - 74, hipV + 30)], 0.5);
  const trousers = union(pelvis, legR, legL);
  const shoes = [pose.footR, pose.footL].map((f, i) => {
    const s = i === 0 ? -1 : 1;
    return smooth([pt(f.u - 52, f.v - 4), pt(f.u - 46, f.v - 62), pt(f.u, f.v - 80), pt(f.u + 46, f.v - 62), pt(f.u + 54 + s * 6, f.v - 4)], 0.45);
  });
  // Shirt details: the collar, the placket and its buttons, the cuffs.
  const lines = Skia.PathBuilder.Make();
  lines.addPath(curve([pt(n.u - 50, n.v - 6), pt(n.u - 20, n.v + 30), pt(n.u, n.v + 44)]));
  lines.addPath(curve([pt(n.u + 50, n.v - 6), pt(n.u + 20, n.v + 30), pt(n.u, n.v + 44)]));
  lines.addPath(curve([pt(n.u, n.v + 44), pt(n.u + 2, waistV), pt(n.u, hipV + 24)]));
  const buttons = [0.22, 0.5, 0.78].map((t) => pt(n.u + 7, n.v + 60 + (hipV - n.v - 60) * t));
  const cuff = (w: Pt, e: Pt) => {
    const t = 40 / Math.max(40, dist(w, e));
    const c = lerp(w, e, t);
    const a = Math.atan2(e.v - w.v, e.u - w.u) + Math.PI / 2;
    const r = BODY.wristR + 6;
    return curve([pt(c.u - Math.cos(a) * r, c.v - Math.sin(a) * r), pt(c.u + Math.cos(a) * r, c.v + Math.sin(a) * r)]);
  };
  const linesFront = make();
  void cuff; // no cuff seam stroke (owner 2026-10-10: read as a welt)
  // The belt across the waist (the shirt tucked in), over the hips.
  const beltV = hipV - 38;
  const beltBandB = Skia.PathBuilder.Make();
  beltBandB.addRect(Skia.XYWHRect(pose.hipR.u - 120, beltV - 16, pose.hipL.u - pose.hipR.u + 240, 32));
  const beltBand = beltBandB.build();
  const belt = Skia.Path.MakeFromOp(beltBand, torso, PathOp.Intersect) ?? beltBand;
  // The shirt is tucked in: below the belt the trousers show.
  const below = Skia.PathBuilder.Make();
  below.addRect(Skia.XYWHRect(pose.hipR.u - 400, beltV + 12, pose.hipL.u - pose.hipR.u + 800, 600));
  const shirt = Skia.Path.MakeFromOp(torso, below.build(), PathOp.Difference) ?? torso;
  const head = intoCollar(headFront(pose.head.c, pose.head.r, n.v), torso);
  const hR = handShape(pose.handR, angleOf(pose.elbowR, pose.handR.wrist), dist(pose.elbowR, pose.handR.wrist));
  const hL = handShape(pose.handL, angleOf(pose.elbowL, pose.handL.wrist), dist(pose.elbowL, pose.handL.wrist));
  const handLines = Skia.PathBuilder.Make();
  handLines.addPath(hR.lines);
  handLines.addPath(hL.lines);
  const nails = joinedNails(hR, hL);
  // ONE SHIRT (figure pass 2, owner 2026-10-15: "shoulder transitions from
  // shirt sleeves to the shirt body look very unnatural"): the body and both
  // sleeves shaded in one light; inside the shoulder (the deltoid over the
  // shirt) no line at all, so the sleeve flows out of the shoulder line; where
  // a sleeve lies over the shirt body its edge is a soft fold, not an outline.
  const garment = garmentBox(shirt, armL, armR);
  const inShoulder = (cap: SkPath) => Skia.Path.MakeFromOp(cap, shirt, PathOp.Intersect);
  const behind: Mass[] = [
    { path: trousers, tone: 'trousers' },
    // (Under each deltoid the shirt's own outline is hushed: the sleeve fades in over it there — pass 3.)
    { path: shirt, tone: 'shirt', box: garment, quiet: union(capL, capR) },
    { path: armL, tone: 'shirt', box: garment, quiet: inShoulder(capL), soft: atShoulder(shirt, sL), emerge: emergeAlong(shirt, pt(sL.u, sL.v + 12), pose.elbowL) },
  ];
  if (hL.thumbBehind) behind.push({ path: hL.thumbBehind, tone: 'skin' });
  if (hR.thumbBehind) behind.push({ path: hR.thumbBehind, tone: 'skin' });
  const front: Mass[] = [
    { path: armR, tone: 'shirt', box: garment, quiet: inShoulder(capR), soft: atShoulder(shirt, sR), emerge: emergeAlong(shirt, pt(sR.u, sR.v + 12), pose.elbowR) },
    { path: hR.path, tone: 'skin' },
    { path: hL.path, tone: 'skin' },
  ];
  const bars = [hR.bar, hL.bar].filter((b): b is SkPath => !!b).map((b) => ({ path: b, box: boxOf(b) }));
  // A standing player's strap: from behind the left shoulder down across the
  // chest to the strap button by the neck.
  let strap: SkPath | null = null;
  if (pose.strapTo) {
    const a = pt(sL.u - 46, sL.v - 18);
    const b = pose.strapTo;
    const m = pt((a.u + b.u) / 2 + 26, (a.v + b.v) / 2);
    strap = make();
    strap.addPath(curve([a, m, b]));
  }
  // A soft shadow under the seated player (the chair is not drawn).
  const shadow =
    pose.floor !== null
      ? (() => {
          const p = Skia.PathBuilder.Make();
          p.addOval(Skia.XYWHRect(n.u - 300, pose.floor! - 22, 600, 44), false, 1);
          return p.build();
        })()
      : null;
  const foldsBehind = [
    { path: joined(legFolds(pose.hipR, pose.kneeR, ankle(pose.footR)), legFolds(pose.hipL, pose.kneeL, ankle(pose.footL))), light: TROUSER_LIGHT, clip: trousers },
    // (no drape fold strokes — owner 2026-10-10: lines beside the arm read as welts)
    { path: sleeveFolds(sL, pose.elbowL, pose.handL.wrist), light: SHIRT_LIGHT, clip: armL },
  ];
  const foldsFront = [{ path: sleeveFolds(sR, pose.elbowR, pose.handR.wrist), light: SHIRT_LIGHT }];
  return {
    behind,
    front,
    shoes: shoes.map((path) => ({ path, tone: 'shoe' as const })),
    foldsBehind,
    foldsFront,
    handLines: handLines.build(),
    nails,
    shirtLines: lines.build(),
    shirtLinesFront: linesFront,
    buttons,
    belt,
    head,
    bars,
    pick: hR.pick,
    shadow,
    strap,
  };
}

function buildAbove(pose: PlayerPose): Built {
  const n = pose.neck;
  const sR = pose.shoulderR;
  const sL = pose.shoulderL;
  // The shoulders and back from above (owner 2026-10-10: it read as a
  // pointed lens): a ROUNDED RECTANGLE ≈ 456 mm across the deltoids and
  // ≈ 236 mm deep — the back nearly flat across the shoulder blades, the
  // deltoids rounded at the sides, the chest a little fuller than the back
  // (forward, +v).
  const torso = smooth(
    [
      pt(n.u, n.v - 112), // the upper back, behind the neck
      pt(sR.u + 70, n.v - 108),
      pt(sR.u + 10, sR.v - 88),
      pt(sR.u - 34, sR.v - 50),
      pt(sR.u - 40, sR.v + 4), // the deltoid
      pt(sR.u - 30, sR.v + 52),
      pt(sR.u + 14, sR.v + 84),
      pt(n.u - 90, n.v + 116), // the chest
      pt(n.u, n.v + 124),
      pt(n.u + 90, n.v + 116),
      pt(sL.u - 14, sL.v + 84),
      pt(sL.u + 30, sL.v + 52),
      pt(sL.u + 40, sL.v + 4),
      pt(sL.u + 34, sL.v - 50),
      pt(sL.u - 10, sL.v - 88),
      pt(sL.u - 70, n.v - 108),
    ],
    0.5,
  );
  // An arm HANGING at the side is seen end-on from above: it is under the
  // shoulder's own rounded deltoid (the torso outline), so nothing more is
  // drawn (owner review 2026-10-10: the cut sleeve end of a foreshortened arm
  // stuck out as a pointed wing, then as a separate ball). A reaching arm is
  // the sleeve.
  const aboveArm = (s0: Pt, e: Pt, w: Pt) => (dist(s0, w) < 150 && dist(s0, e) < 150 ? make() : sleeveArm(s0, e, w));
  const armL = aboveArm(sL, pose.elbowL, pose.handL.wrist);
  const armR = aboveArm(pt(sR.u + 8, sR.v + 10), pose.elbowR, pose.handR.wrist);
  const seated = pose.posture !== 'standing';
  const thighs = seated ? union(limb([pose.hipR, pose.kneeR], [BODY.thighR, BODY.kneeR + 2]), limb([pose.hipL, pose.kneeL], [BODY.thighR, BODY.kneeR + 2])) : null;
  // Shoes from above (owner 2026-10-10: they pointed BACKWARD): the same
  // shoe as the profile's (buildSide: the foot point at the ball of the foot,
  // the heel 96 mm behind it, the toe 150 mm ahead) — the heel just behind
  // the ankle, the toe forward (+v, the way the body faces), ≈ 100 mm wide at
  // the ball, the toe a little narrower.
  // The toes turn out a little (≈ 8° each), as a relaxed stance does.
  const shoes = [pose.footR, pose.footL].map((f, i) => {
    const th = i === 0 ? 0.14 : pose.shoeL?.yaw ?? -0.14; // R (−u) outward toward −u, L toward +u (or along its pedal)
    const c = Math.cos(th);
    const sn = Math.sin(th);
    const P = (du: number, dv: number) => pt(f.u + du * c - dv * sn, f.v + du * sn + dv * c);
    return smooth([P(-34, -96), P(34, -96), P(46, -20), P(48, 60), P(34, 128), P(0, 150), P(-34, 128), P(-48, 60), P(-46, -20)], 0.5);
  });
  const head = headAbove(pose.head.c, pose.head.r);
  const hR = handShape(pose.handR, angleOf(pose.elbowR, pose.handR.wrist), dist(pose.elbowR, pose.handR.wrist));
  const hL = handShape(pose.handL, angleOf(pose.elbowL, pose.handL.wrist), dist(pose.elbowL, pose.handL.wrist));
  const handLines = Skia.PathBuilder.Make();
  handLines.addPath(hR.lines);
  handLines.addPath(hL.lines);
  const nails = joinedNails(hR, hL);
  const behind: Mass[] = [];
  if (thighs) behind.push({ path: thighs, tone: 'trousers' });
  // One shirt from above too: the sleeves leave the shoulders' outline in the
  // shirt's own light, their edge over the shoulders a soft fold (pass 2).
  const garment = garmentBox(torso, armL, armR);
  behind.push({ path: torso, tone: 'shirt', box: garment }, { path: armL, tone: 'shirt', box: garment, soft: atShoulder(torso, sL), emerge: emergeAlong(torso, sL, pose.elbowL) });
  // A posed hand's parts behind the instrument (pass 3: a fretting hand's palm under the neck, a thumb behind it).
  for (const hs of [hL, hR]) if (hs.thumbBehind) behind.push({ path: hs.thumbBehind, tone: 'skin' });
  const front: Mass[] = [
    { path: armR, tone: 'shirt', box: garment, soft: atShoulder(torso, sR), emerge: emergeAlong(torso, sR, pose.elbowR) },
    { path: hR.path, tone: 'skin' },
    { path: hL.path, tone: 'skin' },
  ];
  const bars = [hR.bar, hL.bar].filter((b): b is SkPath => !!b).map((b) => ({ path: b, box: boxOf(b) }));
  const lines = Skia.PathBuilder.Make();
  // The collar seen from above, round the base of the neck; the shoulder
  // seams and the shoulder blades' fold.
  lines.addPath(curve([pt(n.u - 70, n.v - 10), pt(n.u, n.v + 34), pt(n.u + 70, n.v - 10)]));
  const blades = Skia.PathBuilder.Make();
  blades.addPath(curve([pt(n.u - 120, n.v - 70), pt(n.u - 40, n.v - 96), pt(n.u + 40, n.v - 96), pt(n.u + 120, n.v - 70)]));
  return {
    behind,
    front,
    // OWNER 2026-10-10: a STANDING person from above shows no feet — the
    // head and shoulders read as the person. A foot is drawn only where it
    // truly shows beyond the body: a stride, a lean, a seated player's feet
    // out past the knees (the foot well clear of the neck, > 260 mm).
    shoes: shoes.filter((_, i) => dist(i === 0 ? pose.footR : pose.footL, n) > 260).map((path) => ({ path, tone: 'shoe' as const })),
    foldsBehind: [
      { path: blades.build(), light: SHIRT_LIGHT, clip: torso },
      { path: sleeveFolds(sL, pose.elbowL, pose.handL.wrist), light: SHIRT_LIGHT, clip: armL },
    ],
    foldsFront: [{ path: sleeveFolds(sR, pose.elbowR, pose.handR.wrist), light: SHIRT_LIGHT }],
    handLines: handLines.build(),
    nails,
    shirtLines: lines.build(),
    shirtLinesFront: make(),
    buttons: [],
    belt: null,
    head,
    bars,
    pick: null,
    shadow: null,
    strap: null,
  };
}

/**
 * THE PROFILE (added 2026-10-05: the pianist, the drummer). R joints are the
 * near side, L the far side (drawn a little darker, behind the body). The
 * torso is built round the hip→neck line with a chest forward and a back
 * behind it; a seated figure's thighs run forward from the hips.
 */
function buildSide(pose: PlayerPose): Built {
  const f = pose.facing ?? 1;
  const n = pose.neck;
  const hip = lerp(pose.hipR, pose.hipL, 0.5);
  // The torso's axis (hip → neck) and its forward normal (toward `facing`).
  const ax = Math.atan2(n.v - hip.v, n.u - hip.u);
  let nu = -Math.sin(ax);
  let nv = Math.cos(ax);
  if (Math.sign(nu || f) !== Math.sign(f)) {
    nu = -nu;
    nv = -nv;
  }
  const along = (t: number, fwd: number) => {
    const c = lerp(hip, n, t);
    return pt(c.u + nu * fwd, c.v + nv * fwd);
  };
  const sh = pose.shoulderR;
  const torso = smooth(
    [
      along(1.02, 46), // the front of the collar
      along(0.86, 104), // the chest
      along(0.6, 112),
      along(0.32, 96), // the belly
      along(0.06, 104), // the lap's front at the hip
      along(-0.1, 40),
      // THE BACK — a healthy adult's (owner 2026-10-10: the old line bulged
      // into a hump behind the shoulders and cut in hard at the waist): from
      // the nape the back runs nearly straight down the thoracic spine, the
      // shoulder blade adding only a shallow convex curve, then a gentle
      // lumbar hollow into the seat. Offsets behind the hip → neck axis (mm).
      along(-0.06, -112), // the seat (under the trousers)
      along(0.24, -90), // the small of the back (the lumbar hollow)
      along(0.45, -98),
      along(0.7, -100), // the shoulder blade
      along(0.9, -82),
      along(1.02, -52), // the nape
    ],
    0.5,
  );
  const seated = pose.posture !== 'standing';
  // A foot frame: (du forward along the shoe, dv down) from the ball; the
  // left shoe may be turned out of the picture (`along`) and set on a slope.
  const footFrame = (foot: Pt, s?: PlayerPose['shoeL']) => {
    const k = s?.along ?? 1;
    const sg = s?.slope ?? 0;
    const c = Math.cos(sg);
    const sn = Math.sin(sg);
    return (du: number, dv: number) => pt(foot.u + f * du * k * c + f * dv * sn, foot.v - du * k * sn + dv * c);
  };
  const ankleOf = (foot: Pt, s?: PlayerPose['shoeL']) => footFrame(foot, s)(-40, -70);
  const ankle = (foot: Pt) => ankleOf(foot);
  const leg = (h: Pt, k: Pt, a: Pt) => limb([h, k, a], [BODY.thighR, seated ? BODY.kneeR : BODY.kneeR - 4, BODY.ankleR]);
  const legFar = leg(pose.hipL, pose.kneeL, ankleOf(pose.footL, pose.shoeL));
  // The PELVIS in the trousers (figure review 2026-10-08, owner on F04: the
  // shirt hung below the hips as a bulge and the seat read as a belly): the
  // shirt is tucked in at the belt, and below it one trouser mass — a FLAT
  // front no further forward than the thigh, the seat behind, the crotch
  // under — joined to the near leg, so the hips read the way the face looks.
  const pelvis = smooth([along(0.15, 92), along(0.02, 88), along(-0.1, 80), along(-0.17, 20), along(-0.16, -64), along(-0.06, -106), along(0.06, -112), along(0.15, -100)], 0.5);
  const legNear = union(pelvis, leg(pose.hipR, pose.kneeR, ankle(pose.footR)));
  // Shoes in profile: the heel behind the ankle, the toe forward (a turned
  // shoe foreshortened along its length, its sole on its slope).
  const shoe = (foot: Pt, s?: PlayerPose['shoeL']) => {
    const F = footFrame(foot, s);
    return smooth([F(-96, -2), F(-100, -64), F(-44, -92), F(40, -62), F(140, -34), F(150, -4)], 0.45);
  };
  // The arms: tapered sleeves from each shoulder, cut square at the cuff.
  const armFar = sleeveArm(pose.shoulderL, pose.elbowL, pose.handL.wrist);
  // The near arm hangs from its DELTOID: in profile the shoulder is ≈ 110 mm
  // deep front to back over the joint, so the sleeve's cap is a teardrop
  // along the upper arm — broad over the joint, tapering to the arm's own
  // width ≈ 110 mm down (where the deltoid inserts) — never a tube's round
  // end; it is kept inside the shirt's outline, so it never rises over the
  // shoulder line.
  const armAx = Math.atan2(pose.elbowR.v - sh.v, pose.elbowR.u - sh.u);
  const A = (al: number, ac: number) => pt(sh.u + Math.cos(armAx) * al - Math.sin(armAx) * ac, sh.v + Math.sin(armAx) * al + Math.cos(armAx) * ac);
  // It narrows INSIDE the sleeve before it closes (pass 2: a cap closing at
  // the sleeve's width left a dimple in the sleeve's outline there).
  const deltoidRaw = smooth([A(-44, 0), A(-30, 40), A(10, 45), A(70, 43), A(115, 40.5), A(150, 28), A(150, -28), A(115, -40.5), A(70, -43), A(10, -45), A(-30, -40)], 0.5); // no wider than the sleeve — a swell here read as a bulge (owner 2026-10-10)
  const deltoid = Skia.Path.MakeFromOp(deltoidRaw, torso, PathOp.Intersect) ?? deltoidRaw;
  const armNear = sleeveArm(sh, pose.elbowR, pose.handR.wrist, deltoid);
  const head = intoCollar(headProfile(pose.head.c, pose.head.r, n.v + 10, f), torso);
  const hR = handShape(pose.handR, angleOf(pose.elbowR, pose.handR.wrist), dist(pose.elbowR, pose.handR.wrist));
  const hL = handShape(pose.handL, angleOf(pose.elbowL, pose.handL.wrist), dist(pose.elbowL, pose.handL.wrist));
  // Only the near hand's knuckles show (the far hand is behind the body).
  const handLines = hR.lines;
  const nails = joinedNails(hR, null);
  // Details: the collar, the belt at the waist, the cuff of the near arm.
  const lines = Skia.PathBuilder.Make();
  lines.addPath(curve([along(1.04, -40), along(0.98, 10), along(1.0, 50)]));
  const b0 = along(0.12, 130);
  const b1 = along(0.12, -150);
  const beltPath = (() => {
    const th = Math.atan2(b1.v - b0.v, b1.u - b0.u);
    const ox = -Math.sin(th) * 16;
    const oy = Math.cos(th) * 16;
    const p = Skia.PathBuilder.Make();
    p.moveTo(b0.u + ox, b0.v + oy);
    p.lineTo(b1.u + ox, b1.v + oy);
    p.lineTo(b1.u - ox, b1.v - oy);
    p.lineTo(b0.u - ox, b0.v - oy);
    p.close();
    return Skia.Path.MakeFromOp(p.build(), torso, PathOp.Intersect) ?? p.build();
  })();
  // The shirt is tucked in: nothing of it below the belt.
  const tuck = (() => {
    const q = Skia.PathBuilder.Make();
    const a = along(0.12, 400);
    const b = along(0.12, -400);
    const c = along(-3, -400);
    const d = along(-3, 400);
    q.moveTo(a.u, a.v);
    q.lineTo(b.u, b.v);
    q.lineTo(c.u, c.v);
    q.lineTo(d.u, d.v);
    q.close();
    return q.build();
  })();
  const shirt = Skia.Path.MakeFromOp(torso, tuck, PathOp.Difference) ?? torso;
  const linesFront = make();
  const cuffAt = lerp(pose.handR.wrist, pose.elbowR, 40 / Math.max(40, dist(pose.handR.wrist, pose.elbowR)));
  void cuffAt; // no cuff seam stroke (owner 2026-10-10: read as a welt)
  const shadow =
    pose.floor !== null
      ? (() => {
          const p = Skia.PathBuilder.Make();
          const c = lerp(pose.footR, pose.footL, 0.5);
          p.addOval(Skia.XYWHRect(Math.min(hip.u, c.u) - 160, pose.floor! - 20, Math.abs(c.u - hip.u) + 420, 40), false, 1);
          return p.build();
        })()
      : null;
  // ONE SHIRT (figure pass 2, owner 2026-10-15): the body and both sleeves
  // shaded in one light across the whole garment's bounds.
  const garment = garmentBox(shirt, armNear, armFar);
  const behind: Mass[] = [
    { path: legFar, tone: 'trousers', far: true },
    { path: armFar, tone: 'shirt', far: true, box: garment },
    { path: hL.path, tone: 'skin', far: true },
    { path: legNear, tone: 'trousers' },
    { path: shirt, tone: 'shirt', box: garment },
  ];
  // The sleeve's top inside the shoulder melts into the shirt (no knob).
  // (Pass 3: the deltoid's whole region, ≈ 120 mm round the joint — the sleeve's own rim and core shadow fade out
  // there, so its top never reads as a tube's squared end on the shoulder.)
  const shoulderQuiet = (() => {
    const d = Skia.PathBuilder.Make();
    d.addCircle(sh.u, sh.v, 120);
    return Skia.Path.MakeFromOp(d.build(), torso, PathOp.Intersect);
  })();
  const front: Mass[] = [
    // Over the shirt body the sleeve's edge is a soft fold, not a part's outline.
    { path: armNear, tone: 'shirt', quiet: shoulderQuiet, box: garment, soft: atShoulder(shirt, sh), emerge: emergeAlong(shirt, sh, pose.elbowR) },
    { path: hR.path, tone: 'skin' },
  ];
  return {
    behind,
    front,
    shoes: [
      // Barefoot on the floor: the same foot, in skin.
      { path: shoe(pose.footL, pose.shoeL), tone: pose.posture === 'floor' ? 'skin' : 'shoe', far: true },
      { path: shoe(pose.footR), tone: pose.posture === 'floor' ? 'skin' : 'shoe' },
    ],
    foldsBehind: [
      // (no drape fold strokes — owner 2026-10-10: lines beside the arm read as welts)
      { path: legFolds(pose.hipR, pose.kneeR, ankle(pose.footR)), light: TROUSER_LIGHT, clip: legNear },
    ],
    foldsFront: [{ path: sleeveFolds(sh, pose.elbowR, pose.handR.wrist), light: SHIRT_LIGHT }],
    handLines,
    nails,
    shirtLines: lines.build(),
    shirtLinesFront: linesFront,
    buttons: [],
    belt: beltPath,
    head,
    bars: [],
    pick: hR.pick,
    shadow,
    strap: null,
  };
}

const cache = new WeakMap<PlayerPose, Built>();
function built(pose: PlayerPose): Built {
  let b = cache.get(pose);
  if (!b) {
    b = pose.view === 'front' ? buildFront(pose) : pose.view === 'side' ? buildSide(pose) : buildAbove(pose);
    cache.set(pose, b);
  }
  return b;
}

/** The figure's built paths for a pose (the masses far → near, the hands'
 *  lines and nails) — for review tools that draw the figure outside React. */
export function figureParts(pose: PlayerPose): Readonly<Built> {
  return built(pose);
}

/**
 * Whether the DRAWN figure covers (u, v), within `tol` mm: the very paths the
 * figure paints (torso, arms, legs, hands, shoes, head) — for the part labels,
 * which keep off the player (engine/scene/artLabels.ts, LessonArt.figureAt).
 * Where Skia's paths cannot answer (the node tests' stand-in), the pose's
 * capsules do (playerPose.poseHit).
 */
export function figureCovers(pose: PlayerPose, u: number, v: number, tol = 0): boolean {
  const b = built(pose);
  const paths = [...b.behind, ...b.front, ...b.shoes].map((m) => m.path).concat(b.head.fill);
  if (typeof paths[0]?.contains !== 'function') return poseHit(pose, u, v, tol);
  const pts = tol > 0 ? [pt(u, v), pt(u - tol, v), pt(u + tol, v), pt(u, v - tol), pt(u, v + tol)] : [pt(u, v)];
  for (const q of pts) for (const p of paths) if (p.contains(q.u, q.v)) return true;
  return false;
}

function Bar({ b }: { b: Built['bars'][number] }) {
  return (
    <Group>
      <Path path={b.path}>
        <LinearGradient start={vec(b.box.u0, b.box.v0)} end={vec(b.box.u1, b.box.v1)} colors={CHROME} />
      </Path>
      <Path path={b.path} style="stroke" strokeWidth={1.4} color="#5d626d" />
    </Group>
  );
}

/**
 * A player that RECEDES (charter §6: neighbours recede) stays OPAQUE (figure
 * pass 3: dimming by opacity let the thighs show through the arms — the
 * owner's rule is opaque figures): its colours are blended toward the stage's
 * dark (`RECEDE_BG`) by `dim`, as one layer.
 */
const RECEDE_BG = [0.075, 0.078, 0.094] as const;
function recede(dim: number) {
  if (dim >= 1) return undefined;
  const k = Math.max(0, dim);
  const m = [k, 0, 0, 0, (1 - k) * RECEDE_BG[0], 0, k, 0, 0, (1 - k) * RECEDE_BG[1], 0, 0, k, 0, (1 - k) * RECEDE_BG[2], 0, 0, 0, 1, 0];
  return (
    <Paint>
      <ColorMatrix matrix={m} />
    </Paint>
  );
}

/** An 'above' pose with a `facing`: turned about the neck so the chest faces
 *  that way (the pose is authored chest toward +v). */
function aboveTurn(pose: PlayerPose) {
  if (pose.view !== 'above' || pose.facing === undefined) return undefined;
  const a = pose.facing - Math.PI / 2;
  return [{ translateX: pose.neck.u }, { translateY: pose.neck.v }, { rotate: a }, { translateX: -pose.neck.u }, { translateY: -pose.neck.v }];
}

/** The player BEHIND the instrument: legs, torso, head, the far arm.
 *  `part` splits it for art that layers by height (a drummer from above: the
 *  legs under the drums, the body over them): 'legs' (trousers, shoes and
 *  the shadow) or 'upper' (the rest); default both. */
export function PlayerBehind({ pose, dim = 1, part = 'all' }: { pose: PlayerPose; dim?: number; part?: 'all' | 'legs' | 'upper' }) {
  const b = built(pose);
  const legs = part !== 'upper';
  const upper = part !== 'legs';
  const isLeg = (tone: FigureTone) => tone === 'trousers' || tone === 'shoe';
  return (
    <Group layer={recede(dim)} transform={aboveTurn(pose)}>
      {legs && b.shadow ? (
        <Path path={b.shadow} color="#000" opacity={0.45}>
          <BlurMask blur={14} style="normal" />
        </Path>
      ) : null}
      {/* From above the feet are UNDER the body (owner review 2026-10-10): every
          shoe is painted first, so only its toe cap shows past the chest. */}
      {(legs ? b.shoes : [])
        .filter((s) => s.far || pose.view === 'above')
        .map((s, i) => (
          <FigureMass key={`shoeF${i}`} path={s.path} tone={s.tone} far={s.far} />
        ))}
      {b.behind.map((m, i) => ((isLeg(m.tone) ? legs : upper) ? <FigureMass key={`b${i}`} path={m.path} tone={m.tone} far={m.far} quiet={m.quiet} box={m.box} soft={m.soft} emerge={m.emerge} /> : null))}
      {(legs ? b.shoes : [])
        .filter((s) => !s.far && pose.view !== 'above')
        .map((s, i) => (
          <FigureMass key={`shoe${i}`} path={s.path} tone={s.tone} />
        ))}
      {b.foldsBehind.map((fo, i) => ((fo.light === TROUSER_LIGHT ? legs : upper) ? <Folds key={`fb${i}`} path={fo.path} light={fo.light} clip={fo.clip} opacity={fo.light === SHIRT_LIGHT ? SEAM_OPACITY : 1} /> : null))}
      {upper ? (
        <>
      <Path path={b.shirtLines} style="stroke" strokeWidth={2.4} strokeCap="round" color={SHIRT_LINE} opacity={0.9} />
      {b.belt ? (
        <>
          <Path path={b.belt}>
            <LinearGradient start={vec(b.belt.getBounds().x, b.belt.getBounds().y)} end={vec(b.belt.getBounds().x, b.belt.getBounds().y + b.belt.getBounds().height)} colors={['#3a2a20', '#1e150f']} />
          </Path>
          <Path path={b.belt} style="stroke" strokeWidth={1.6} color="#0b0806" />
        </>
      ) : null}
      {b.buttons.map((q, i) => (
        <Circle key={`btn${i}`} cx={q.u} cy={q.v} r={4} color="#a7b0c2" opacity={0.85} />
      ))}
      {b.strap ? (
        <>
          <Path path={b.strap} style="stroke" strokeWidth={46} strokeCap="round" color="#141519" opacity={0.95} />
          <Path path={b.strap} style="stroke" strokeWidth={40} strokeCap="round">
            <LinearGradient start={vec(pose.shoulderL.u - 60, pose.shoulderL.v)} end={vec(pose.shoulderL.u + 60, pose.shoulderL.v + 200)} colors={['#6a4528', '#3c2615', '#24170c']} />
          </Path>
          <Path path={b.strap} style="stroke" strokeWidth={2} strokeCap="round" color="#a07850" opacity={0.5} />
        </>
      ) : null}
      {/* the head: house line art over a quiet translucent interior */}
      <FigureHead fill={b.head.fill} />
        </>
      ) : null}
    </Group>
  );
}

/** The player IN FRONT of the instrument: the near arm and the hands.
 *  `hands={false}` (added 2026-10-07 for a standing singer seen from above,
 *  arms hanging: the hands are under the shoulders, out of sight) draws the
 *  near arm only. */
export function PlayerInFront({ pose, dim = 1, hands = true }: { pose: PlayerPose; dim?: number; hands?: boolean }) {
  const b = built(pose);
  const front = hands ? b.front : b.front.filter((m) => m.tone !== 'skin');
  return (
    <Group layer={recede(dim)} transform={aboveTurn(pose)}>
      {b.bars.map((q, i) => (
        <Bar key={`bar${i}`} b={q} />
      ))}
      {front.map((m, i) => (
        <Group key={`f${i}`}>
          {i === 0 ? (
            // The near arm's soft shadow on the instrument under it (fading in with the sleeve).
            <Emerging emerge={m.emerge ?? null} path={m.path}>
              <Path path={m.path} color="#000" opacity={0.35} transform={[{ translateX: 8 }, { translateY: 12 }]}>
                <BlurMask blur={12} style="normal" />
              </Path>
            </Emerging>
          ) : null}
          <FigureMass path={m.path} tone={m.tone} far={m.far} quiet={m.quiet} box={m.box} soft={m.soft} emerge={m.emerge} />
          {i === 0
            ? b.foldsFront.map((fo, j) => (
                <Folds key={`ff${j}`} path={fo.path} light={fo.light} clip={m.path} opacity={SEAM_OPACITY} />
              ))
            : null}
        </Group>
      ))}
      <Path path={b.shirtLinesFront} style="stroke" strokeWidth={2.4} strokeCap="round" color={SHIRT_LINE} opacity={0.9} />
      {hands ? <Path path={b.handLines} style="stroke" strokeWidth={1.8} strokeCap="round" color={FIGURE_TONES.skin.edge} opacity={0.7} /> : null}
      {hands ? <Nails path={b.nails} /> : null}
      {hands && b.pick ? (
        <Path path={b.pick}>
          <LinearGradient start={vec(b.pick.getBounds().x, b.pick.getBounds().y)} end={vec(b.pick.getBounds().x + 20, b.pick.getBounds().y + 20)} colors={PICK} />
        </Path>
      ) : null}
    </Group>
  );
}
