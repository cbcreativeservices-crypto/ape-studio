/**
 * HAND-DRUM FAMILY — HOW IT SOUNDS, drawn (LESSON_JOURNEY §6–§7, membranes).
 *
 *   HandStrikeSequence  one drum cut open down its middle (a SECTION: the
 *                       shell's walls, the hollow inside, the open lower end),
 *                       under a numbered EXPLANATORY OVERLAY revealed by
 *                       `reveal` (1 … 4): ① the hand (or stick) strikes the
 *                       head; ② the head is pushed in; ③ the air inside is
 *                       pushed down the shell toward the open end; ④ sound
 *                       leaves from the head and from the open end.
 *   StrokeMap           the head from above with where the hand or stick
 *                       lands, and how strongly that point drives each of the
 *                       head's first five shapes (strikeShare: the Cymatics /
 *                       Drum Tuning Bessel tables — engine/physics/membrane.ts).
 *
 * HONESTY (the simplifications register, said once on screen):
 *   • the head's outline is the IDEAL membrane's lowest shape, J0(2.405 r/R),
 *     drawn much larger than a real head moves; the rest line stays drawn;
 *   • arrows show the ORDER of events and their direction, never a speed, a
 *     pressure or a level; arcs say WHERE sound leaves, not how much;
 *   • the strike positions are drawing positions for the sourced descriptions
 *     ("near the center", "closer to the edge"); the model ignores the hand's
 *     contact area and time, which is what separates a tone from a slap.
 * Nothing loops (D8): `reveal` is stepped, or played ONCE by the page.
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { BlurMask, Canvas, Circle, DashPathEffect, Group, LinearGradient, Path, RadialGradient, Rect, Skia, vec } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { useStageTextScale } from '../../../../rack/stageAspect';
import { fitXform } from '../../../engine/geometry/frame.ts';
import { HEAD_SHAPES, lowestProfile, shapeAt, shapePeak } from '../../../engine/physics/membrane.ts';
import { strokeShares } from './strokes.ts';
import { StaticLabels, type StaticLabel } from '../../../engine/scene/StaticLabels';
import { BRASS, CHROME, FLOOR, GOAT, INK, RAWHIDE, FILM, WOOD } from './handDrumArt';
import type { HandDrum } from './handDrumModel.ts';
import { ARM, armPath, FIGURE_SKIN } from '../players/PlayerFigure';
import { pt as ppt } from '../players/playerPose.ts';
import { Hand } from '../smallperc/Hand';
import { StrikeArm } from '../kitScene/stickPlayer';
import { dorsalFlat, openHand, placePt, sideNails, smoothPathD, tubeOutline, wristFor, type HandGeo, type Placement, type Pt } from '../smallperc/hands.ts';
import type { StrokeSpec } from './family.ts';

const AMBER = '#ffc64d';
const BLUE = '#6fa8ff';
const AIR = '#9cc4ff';
type SkPath = ReturnType<typeof Skia.Path.Make>;

/** A section profile: the shell's OUTER radius down its height (head → open end). */
export type Profile = readonly { y: number; r: number }[];
export type SectionSpec = {
  drum: HandDrum;
  profile: Profile;
  wall: number;
  material: 'wood' | 'brass';
  head: 'rawhide' | 'goat' | 'film';
  tool: 'hand' | 'stick';
  /** The floor under it (y), and whether the open end is clear of it. */
  floorY: number;
  open: boolean;
  /** Where the hand / stick lands: a fraction of R from the centre, toward −x (the player). */
  strikeFrac: number;
  /** A shortened view of a tall shell (model y0 … y1 drawn as a `gap` mm break). */
  shorten?: { y0: number; y1: number; gap: number };
};

const N = 40;
const PROF: number[] = Array.from({ length: N + 1 }, (_, i) => lowestProfile(-1 + (2 * i) / N));
export const HEAD_AMP = 34;

function rAt(profile: Profile, y: number): number {
  for (let i = 0; i < profile.length - 1; i++) {
    const a = profile[i];
    const b = profile[i + 1];
    if ((y - a.y) * (y - b.y) <= 0) return a.r + ((b.r - a.r) * (y - a.y)) / (b.y - a.y || 1);
  }
  return profile[profile.length - 1].r;
}

/** The head's line displaced by `amp` mm DOWN (into the drum) in its lowest shape. */
function headLine(cx: number, R: number, y0: number, amp: number): SkPath {
  'worklet';
  const p = Skia.PathBuilder.Make();
  for (let i = 0; i <= N; i++) {
    const x = cx - R + (2 * R * i) / N;
    const y = y0 + amp * PROF[i];
    if (i === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  return p.build();
}
function headFill(cx: number, R: number, y0: number, amp: number): SkPath {
  'worklet';
  const p = headLine(cx, R, y0, amp);
  p.lineTo(cx + R, y0);
  p.lineTo(cx - R, y0);
  p.close();
  return p;
}
function arrow(p: SkPath, x0: number, y0: number, x1: number, y1: number, head = 20) {
  p.moveTo(x0, y0);
  p.lineTo(x1, y1);
  const a = Math.atan2(y1 - y0, x1 - x0);
  p.moveTo(x1 - head * Math.cos(a - 0.45), y1 - head * Math.sin(a - 0.45));
  p.lineTo(x1, y1);
  p.lineTo(x1 - head * Math.cos(a + 0.45), y1 - head * Math.sin(a + 0.45));
}
function arcs(p: SkPath, cx: number, cy: number, radii: number[], a0: number, a1: number) {
  for (const r of radii) p.addArc(Skia.XYWHRect(cx - r, cy - r, 2 * r, 2 * r), a0, a1 - a0);
}

/* THE HANDS (owner round 2, 2026-10-10): anatomical hands at true size, from
 * the family's tested hand geometry (smallperc/hands.ts) — an adult hand
 * ≈ 190 mm from the wrist crease to the middle fingertip, ≈ 85 mm across the
 * knuckles; palm, four fingers together with knuckle creases and nails, the
 * thumb set on the index side.
 *
 * THE STROKES' POSES (figure realism pass, 2026-11-23; the owner, a working
 * percussionist, on the cupped hand whose palm hung off the drum with only its
 * fingertips over the head: "slap is not just the fingers short near the rim
 * like this. research a little more"). What conga and djembe teaching agrees
 * on: the open tone lands with the PALM'S RIDGE (the pad at the base of the
 * fingers) on the edge of the head and the fingers together and flat on the
 * head; the muted tone the same, the fingers held down; the bass the flat palm
 * toward the center, the whole hand on the head; the slap the same ridge on
 * the edge, the hand a little farther onto the drum (about an inch on a
 * djembe), the fingers a little open and cupped so their TIPS strike the head
 * (the edge of the palm and the fingertips: the lesson's own words); bongo
 * fingertip strokes cupped fingers falling onto the head from the rim, the
 * tips near the edge. The amber ring stays where the lesson's model puts the
 * stroke (`frac`); a cupped stroke also marks its four fingertip pads.
 *   side view   the player's LEFT hand seen from their right (its thumb side,
 *               the thumb nearest): the OPEN TONE — the palm's ridge on the
 *               rim, the fingers flat on the head, the wrist above the rim and
 *               the forearm rising toward the player.
 *   from above  the back of the right hand, fingers toward the audience (the
 *               thumb under the hand's edge, the back of the hand nearer). */
const FLAT_TOP: HandGeo = dorsalFlat(0);
/** The slap from above: the fingers a little open and cupped, tips down. */
const SLAP_TOP: HandGeo = dorsalFlat(50, 2.2);
/** A bongo fingertip stroke from above: the hand low over the rim, the
 *  fingers dropped a little at their knuckles (20°) and gently curved, so seen
 *  from above they keep most of their length (owner review 2026-11-23: a 40°
 *  drop read as "just the fingers short near the rim"). */
const TIPS_TOP: HandGeo = dorsalFlat(36, 1, 20);
const TIPS_TURN = -12;
/** The middle finger's pad (local): just short of its tip, on the palm side. */
export function padOf(g: HandGeo, k = 1): Pt {
  const f = g.fingers.find((x) => x.layer === 3 - k) ?? g.fingers[1];
  const [dx, dy] = f.tipDir;
  return [f.tip[0] - dx * 8 - dy * f.w1 * 0.45, f.tip[1] - dy * 8 + dx * f.w1 * 0.45];
}
/** The palm's ridge (local): the pad at the base of the fingers, on the palm
 *  side under the nearest finger's knuckle (a side view) or across the
 *  knuckle row (from above: its x). */
export function ridgeOf(g: HandGeo): Pt {
  if (g.view === 'back') return [Math.max(...g.knuckles.map((k) => k[0])) + 4, 0];
  const f = g.fingers.reduce((a, b) => (b.layer > a.layer ? b : a));
  return [f.pts[0][0] + 2, f.pts[0][1] + f.w0 / 2];
}
/** The palm's slope in the side view (deg): the wrist above the rim. */
const SIDE_TILT = 20;
/**
 * The open tone from the side, on a drum whose head's near edge is at
 * `edgeX` (its rim `rise` mm above the head at `headY`): the palm's ridge on
 * the rim's top, the palm sloping up to the wrist, the fingers turned at their
 * knuckles (`mcp`, solved here) so they lie on the head, the middle finger's
 * pad on it. Built once per drum.
 */
export function sideStrike(edgeX: number, headY: number, rise: number): { geo: HandGeo; pl: Placement; mcp: number } {
  const ridgeAt: Pt = [edgeX + 4, headY - rise];
  const place = (m: number) => {
    const o = openHand(-4, false, m);
    const geo: HandGeo = { ...o, nails: sideNails([...o.fingers, o.thumb]), nailAlpha: 0.55 };
    const pl: Placement = { at: wristFor(ridgeOf(geo), ridgeAt, SIDE_TILT), angle: SIDE_TILT };
    return { geo, pl, pad: placePt(padOf(geo), pl) };
  };
  // (more `mcp` turns the fingers down toward the head: find where the pad just meets it)
  let lo = -60;
  let hi = 20;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (place(m).pad[1] < headY - 3) lo = m;
    else hi = m;
  }
  const m = (lo + hi) / 2;
  const r = place(m);
  return { geo: r.geo, pl: r.pl, mcp: m };
}
/** A soft shadow of a placed hand (its body and fingers), for the head under it. */
function handShadow(g: HandGeo, pl: Placement): SkPath {
  const p = Skia.Path.Make();
  const add = (pts: readonly Pt[]) => {
    const q = Skia.Path.MakeFromSVGString(smoothPathD(pts.map((pt) => placePt(pt, pl))));
    if (q) p.addPath(q);
  };
  add(g.body);
  for (const f of [...g.fingers, g.thumb]) add(tubeOutline(f.pts, f.w0, f.w1));
  return p;
}
/** The ARM behind a placed hand (art grading fix 2026-10-16: a 62 cm
 *  straight forearm ran off the drawing with no elbow — "a disembodied
 *  forearm"): an adult forearm (≈ 25 cm, wrist to elbow) continuing the
 *  hand's line, a real elbow, and the upper arm (≈ 30 cm) turning up
 *  (side view) or back (from above) toward the shoulder off the frame — one
 *  long-sleeved arm (the house figure's armPath), the bare wrist below the
 *  cuff. Returns the hand's forearm, the sleeve and its cuff. */
export function armOf(pl: Placement, view: 'side' | 'top'): { forearm: { from: Pt; w: number; sleeve: number }; sleeve: SkPath; cuff: { c: Pt; r: number } } {
  const a = (pl.angle * Math.PI) / 180;
  const ang = a + (pl.angle === 0 ? 0 : 0.18);
  const c = Math.cos(ang);
  const sn = Math.sin(ang);
  const W: Pt = pl.at;
  const cuff: Pt = [W[0] - c * 30, W[1] - sn * 30];
  const E: Pt = [W[0] - c * 250, W[1] - sn * 250];
  // back along the forearm, then turned: up toward the shoulder (side), or a
  // little out to the player's side (from above)
  let bx = -c;
  let by = -sn;
  if (view === 'side') {
    bx = bx * 0.55;
    by = by * 0.55 - 0.85;
  } else {
    const t = 0.45;
    [bx, by] = [bx * Math.cos(t) - by * Math.sin(t), bx * Math.sin(t) + by * Math.cos(t)];
  }
  const L = Math.hypot(bx, by) || 1;
  const S: Pt = [E[0] + (bx / L) * 300, E[1] + (by / L) * 300];
  // (figure realism pass, 2026-11-23: the bare forearm runs from INSIDE the
  // sleeve to the wrist and the sleeve is painted over it, its cuff's near rim
  // in front of the wrist; the cuff ≈ 72 mm across, roomier than the wrist —
  // the shared arm's 62 mm cuff was as wide as the hand's wrist from above)
  const R = { ...ARM, cuff: 36 };
  const end: Pt = [W[0] - c * (30 + R.cuffGap), W[1] - sn * (30 + R.cuffGap)];
  const from: Pt = [W[0] - c * 80, W[1] - sn * 80];
  return { forearm: { from, w: 54, sleeve: 0 }, sleeve: armPath(ppt(S[0], S[1]), ppt(E[0], E[1]), ppt(cuff[0], cuff[1]), R), cuff: { c: end, r: R.cuff } };
}

/** The striking hand wears the shared figure skin (owner 2026-10-08, HF1). */
const SKIN = FIGURE_SKIN.ramp;

/** The open-tone hand on the side view's drum (`edgeX`: the head's near
 *  edge; `rise`: the rim's height over the head): its soft shadow on the head,
 *  the sleeved arm, the hand (① of the sequence). */
export function SideStrikeHand({ edgeX, headY, rise }: { edgeX: number; headY: number; rise: number }) {
  const t = useMemo(() => {
    const st = sideStrike(edgeX, headY, rise);
    return { ...st, shadow: handShadow(st.geo, st.pl), arm: armOf(st.pl, 'side') };
  }, [edgeX, headY, rise]);
  return (
    <Group>
      <Group transform={[{ translateX: 6 }, { translateY: 8 }]}>
        <Path path={t.shadow} color="#000" opacity={0.35}>
          <BlurMask blur={7} style="normal" />
        </Path>
      </Group>
      <Hand geo={t.geo} pl={t.pl} forearm={t.arm.forearm} sleevePath={t.arm.sleeve} cuff={t.arm.cuff} />
    </Group>
  );
}

/** How a stroke's hand meets the head, from above. */
export type TopPose = 'palm' | 'fingers' | 'slap' | 'tips';
/** The pose for a lesson's stroke: its tool, and a slap by its id. */
export const topPoseOf = (s: { id: string; tool: 'palm' | 'fingers' | 'tips' }): TopPose => (s.id === 'slap' ? 'slap' : s.tool);

/** The four fingertip pads (local), just short of each tip. */
function padsOf(g: HandGeo): Pt[] {
  return g.fingers.map((f) => [f.tip[0] - f.tipDir[0] * 5, f.tip[1] - f.tipDir[1] * 5] as Pt);
}

/**
 * The hand from above for a stroke, on a head of radius `R` (center at 0, the
 * player toward −x), its model point `sx`:
 *   fingers  (open / muted tone) the palm's ridge on the head's edge, the
 *            fingers flat on the head;
 *   palm     (bass) the palm's center on the model point, the whole hand on
 *            the head;
 *   slap     the ridge about an inch (25 mm) inside the edge, the fingers a
 *            little open and cupped, their tips on the head;
 *   tips     (bongo fingertip strokes) the cupped fingers' middle pad on the
 *            model point near the edge, falling from the rim.
 */
export function topHandFor(pose: TopPose, sx: number, R: number) {
  const geo = pose === 'slap' ? SLAP_TOP : pose === 'tips' ? TIPS_TOP : FLAT_TOP;
  const mid = geo.fingers.find((f) => f.layer === 2)!;
  const y = -mid.pts[0][1];
  const ridge = ridgeOf(geo)[0];
  const x = pose === 'palm' ? sx - 52 : pose === 'fingers' ? -R - ridge : pose === 'slap' ? -R + 25 - ridge : sx - (mid.tip[0] - mid.tipDir[0] * 5);
  // (a bongo stroke: the hand turned a little toward the head's center
  // (TIPS_TURN), so the shorter little finger's pad also lands on the small head)
  const pl: Placement = pose === 'tips' ? { at: wristFor([mid.tip[0] - mid.tipDir[0] * 5, mid.tip[1] - mid.tipDir[1] * 5], [sx, 0], TIPS_TURN), angle: TIPS_TURN } : { at: [x, y], angle: 0 };
  // (the pads that land on the head: on a small bongo head the shorter little
  // finger's pad falls on the rim, and is not marked as a contact)
  const pads = pose === 'slap' || pose === 'tips' ? padsOf(geo).map((p) => placePt(p, pl)).filter((q) => Math.hypot(q[0], q[1]) < R) : [];
  return { geo, pl, pads, ridgeX: placePt([ridge, 0], pl)[0], shadow: handShadow(geo, pl), arm: armOf(pl, 'top') };
}

export function TopStrokeHand({ pose, sx, R }: { pose: TopPose; sx: number; R: number }) {
  const t = useMemo(() => topHandFor(pose, sx, R), [pose, sx, R]);
  const pads = useMemo(() => {
    if (!t.pads.length) return null;
    const p = Skia.PathBuilder.Make();
    for (const q of t.pads) p.addCircle(q[0], q[1], 7);
    return p.build();
  }, [t]);
  return (
    <Group>
      <Group transform={[{ translateX: 8 }, { translateY: 12 }]}>
        <Path path={t.shadow} color="#000" opacity={0.4}>
          <BlurMask blur={8} style="normal" />
        </Path>
      </Group>
      <Hand geo={t.geo} pl={t.pl} forearm={t.arm.forearm} sleevePath={t.arm.sleeve} cuff={t.arm.cuff} />
      {/* a cupped stroke's contact: the four fingertip pads */}
      {pads ? <Path path={pads} style="stroke" strokeWidth={3} color={AMBER} opacity={0.9} /> : null}
    </Group>
  );
}

export function buildSection(s: SectionSpec) {
  const d = s.drum;
  const cx = d.c.x;
  const top = s.profile[0].y;
  const botM = s.profile[s.profile.length - 1].y;
  const map = sectionMap(s);
  const bot = map(botM);
  const wallL = Skia.Path.Make();
  const wallR = Skia.Path.Make();
  const steps = 48;
  const ys = Array.from({ length: steps + 1 }, (_, i) => top + ((botM - top) * i) / steps);
  for (const [path, sg] of [
    [wallL, -1],
    [wallR, 1],
  ] as const) {
    ys.forEach((y, i) => (i === 0 ? path.moveTo(cx + sg * rAt(s.profile, y), map(y)) : path.lineTo(cx + sg * rAt(s.profile, y), map(y))));
    for (let i = ys.length - 1; i >= 0; i--) path.lineTo(cx + sg * (rAt(s.profile, ys[i]) - s.wall), map(ys[i]));
    path.close();
  }
  const cavity = Skia.PathBuilder.Make();
  ys.forEach((y, i) => (i === 0 ? cavity.moveTo(cx - rAt(s.profile, y) + s.wall, map(y)) : cavity.lineTo(cx - rAt(s.profile, y) + s.wall, map(y))));
  for (let i = ys.length - 1; i >= 0; i--) cavity.lineTo(cx + rAt(s.profile, ys[i]) - s.wall, map(ys[i]));
  cavity.close();
  // The shortened view's break: a band across the drum with zig-zag edges.
  const brk = Skia.Path.Make();
  const brkEdge = Skia.Path.Make();
  if (s.shorten) {
    const y0 = map(s.shorten.y0);
    const y1 = map(s.shorten.y1);
    const w = rAt(s.profile, s.shorten.y0) + 40;
    const zig = (p: SkPath, y: number, first: boolean) => {
      for (let k = 0; k <= 12; k++) {
        const x = cx - w + (2 * w * k) / 12;
        const yy = y + (k % 2 ? -7 : 7);
        if (k === 0 && first) p.moveTo(x, yy);
        else p.lineTo(x, yy);
      }
    };
    zig(brk, y0, true);
    const back: [number, number][] = [];
    for (let k = 12; k >= 0; k--) back.push([cx - w + (2 * w * k) / 12, y1 + (k % 2 ? -7 : 7)]);
    for (const [x, y] of back) brk.lineTo(x, y);
    brk.close();
    zig(brkEdge, y0, true);
    let firstPt = true;
    for (const [x, y] of back.slice().reverse()) {
      if (firstPt) brkEdge.moveTo(x, y);
      else brkEdge.lineTo(x, y);
      firstPt = false;
    }
  }
  const rimL = Skia.PathBuilder.Make();
  rimL.addRRect(Skia.RRectXY(Skia.XYWHRect(cx - d.R - d.rim.t, d.headY - d.rim.rise, d.rim.t + s.wall + 4, d.rim.rise + 22), 3, 3));
  rimL.addRRect(Skia.RRectXY(Skia.XYWHRect(cx + d.R - s.wall - 4, d.headY - d.rim.rise, d.rim.t + s.wall + 4, d.rim.rise + 22), 3, 3));
  // ① the strike: where it lands, and the tool's approach.
  const sx = cx - s.strikeFrac * d.R;
  const approach = Skia.Path.Make();
  arrow(approach, sx - 70, d.headY - 230, sx - 6, d.headY - 40, 22);
  // ③ air pushed down the shell, toward (and, if clear, out of) the open end.
  const air = Skia.Path.Make();
  const inner = (y: number) => rAt(s.profile, y) - s.wall;
  const rBot = rAt(s.profile, botM);
  const iBot = inner(botM);
  const ya = d.headY + 60;
  const ybM = botM - 40;
  for (const f of [-0.45, 0, 0.45]) {
    const x0 = cx + f * inner(ya);
    const x1 = cx + f * inner(ybM) * 0.9;
    arrow(air, x0, ya, x1, map(ybM), 22);
  }
  const outBottom = Skia.Path.Make();
  if (s.open) {
    for (const f of [-0.35, 0.35]) arrow(outBottom, cx + f * iBot, bot - 10, cx + f * iBot * 1.4, bot + 70, 20);
  } else {
    // On the floor: the moving air meets the floor and turns sideways.
    arrow(outBottom, cx - 20, bot - 18, cx - iBot + 6, bot - 18, 18);
    arrow(outBottom, cx + 20, bot - 18, cx + iBot - 6, bot - 18, 18);
  }
  // ④ where sound leaves (direction only).
  const fromHead = Skia.Path.Make();
  arcs(fromHead, cx, d.headY, [d.R * 0.9, d.R * 1.35, d.R * 1.8], -160, -20);
  const fromBottom = Skia.Path.Make();
  if (s.open) arcs(fromBottom, cx, bot, [iBot * 1.1, iBot * 1.6], 30, 150);
  else {
    arcs(fromBottom, cx, bot, [rBot * 1.25, rBot * 1.7], -175, -125);
    arcs(fromBottom, cx, bot, [rBot * 1.25, rBot * 1.7], -55, -5);
  }
  const fy = map(s.floorY);
  const floor = Skia.PathBuilder.Make();
  floor.addRect(Skia.XYWHRect(cx - 3000, fy, 6000, 600));
  const floorEdge = Skia.PathBuilder.Make();
  floorEdge.moveTo(cx - 3000, fy);
  floorEdge.lineTo(cx + 3000, fy);
  const midY = s.shorten ? (map(s.shorten.y0) + map(s.shorten.y1)) / 2 : (top + bot) / 2;
  return { cx, top, bot, rBot, midY, rMid: rAt(s.profile, s.shorten ? s.shorten.y0 : (top + botM) / 2), floorY: fy, wallL, wallR, cavity: cavity.build(), brk, brkEdge, rimL: rimL.build(), sx, approach, air, outBottom, fromHead, fromBottom, floor: floor.build(), floorEdge: floorEdge.build() };
}

/** The shortened view (a drafting convention): the shell between y0 and y1
 *  is drawn as a `gap` mm break, so a tall drum's head stays large. */
export function sectionMap(s: Pick<SectionSpec, 'shorten'>): (y: number) => number {
  const sh = s.shorten;
  if (!sh) return (y) => y;
  return (y) => (y <= sh.y0 ? y : y >= sh.y1 ? y - (sh.y1 - sh.y0) + sh.gap : sh.y0 + ((y - sh.y0) * sh.gap) / (sh.y1 - sh.y0));
}

export type HandStrikeProps = { w: number; h: number; spec: SectionSpec; box: { u0: number; u1: number; v0: number; v1: number }; reveal: SharedValue<number>; shown: number; accessibilityLabel: string; words: { s1: string; s2: string; s3: string; s4a: string; s4b: string } };

const clamp01 = (x: number) => {
  'worklet';
  return Math.max(0, Math.min(1, x));
};

export function HandStrikeSequence({ w, h, spec, box, reveal, shown, accessibilityLabel, words }: HandStrikeProps) {
  const textScale = useStageTextScale();
  const xf = useMemo(() => fitXform('side', box, w, h, 6), [w, h, box]);
  const g = useMemo(() => buildSection(spec), [spec]);
  const d = spec.drum;
  const op = (i: number) => {
    'worklet';
    const on = clamp01(reveal.value - i);
    return on * (reveal.value >= i + 1.98 ? 0.4 : 1);
  };
  const o1 = useDerivedValue(() => op(0));
  const o3 = useDerivedValue(() => op(2));
  const o4 = useDerivedValue(() => clamp01(reveal.value - 3));
  const amp = useDerivedValue(() => HEAD_AMP * clamp01(reveal.value - 1));
  const line = useDerivedValue(() => headLine(d.c.x, d.R, d.headY, amp.value));
  const fill = useDerivedValue(() => headFill(d.c.x, d.R, d.headY, amp.value));
  // The tool rests on the head at the strike (a pose, not a motion: ① shows the approach).
  const skin = spec.head === 'rawhide' ? RAWHIDE : spec.head === 'goat' ? GOAT : FILM;
  const labels: StaticLabel[] = [];
  // A stick's arm comes in from the left (StrikeArm): its ① sits right of the strike.
  if (shown >= 1) labels.push(spec.tool === 'stick' ? { id: 's1', text: words.s1, short: '①', u: g.sx + 40, v: d.headY - 170, align: 'left', tone: 'amber' } : { id: 's1', text: words.s1, short: '①', u: g.sx - 80, v: d.headY - 250, align: 'right', tone: 'amber' });
  if (shown >= 2) labels.push({ id: 's2', text: words.s2, short: '② HEAD IN', u: d.c.x + d.R + 30, v: d.headY + 12, align: 'left', tone: 'blue' });
  if (shown >= 3) labels.push({ id: 's3', text: words.s3, short: '③ AIR', u: d.c.x + g.rMid + 30, v: g.midY, align: 'left', tone: 'blue' });
  if (shown >= 4) {
    labels.push({ id: 's4a', text: words.s4a, short: '④ TOP', u: d.c.x + d.R * 1.2, v: d.headY - d.R * 1.6, align: 'left', tone: 'blue' });
    labels.push({ id: 's4b', text: words.s4b, short: '④ BOTTOM', u: d.c.x + g.rBot + 40, v: g.bot + (spec.open ? 40 : -60), align: 'left', tone: 'blue' });
  }
  if (spec.shorten) labels.push({ id: 'brk', text: 'SHELL SHORTENED', short: 'SHORTENED', u: d.c.x - g.rMid - 50, v: g.midY, align: 'right', tone: 'illustrative' });
  labels.push({ id: 'ex', text: 'MOTION DRAWN LARGER', short: 'DRAWN LARGER', u: box.u1 - 20, v: box.v1 - 24, align: 'right', tone: 'illustrative' });
  const mat = spec.material === 'brass' ? BRASS : WOOD;
  return (
    <View style={{ width: w, height: h }}>
      <Canvas style={{ width: w, height: h }} accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
        <Group transform={[{ translateX: xf.ox }, { translateY: xf.oy }, { scale: xf.s }]}>
          <Path path={g.floor}>
            <LinearGradient start={vec(0, spec.floorY)} end={vec(0, spec.floorY + 60)} colors={FLOOR} />
          </Path>
          <Path path={g.floorEdge} style="stroke" strokeWidth={2.5} color="#4a4c58" />
          {/* the hollow inside, dim, warm; the cut walls (end grain / metal) */}
          <Path path={g.cavity}>
            <LinearGradient start={vec(0, g.top)} end={vec(0, g.bot)} colors={['#241910', '#140e09', '#070605']} />
          </Path>
          <Path path={g.cavity}>
            <RadialGradient c={vec(d.c.x - d.R * 0.3, g.top + 80)} r={d.R * 2.5} colors={['rgba(255,214,160,0.10)', 'rgba(255,214,160,0)']} />
          </Path>
          {[g.wallL, g.wallR].map((p, i) => (
            <Group key={i}>
              <Path path={p}>
                <LinearGradient start={vec(d.c.x - d.R, 0)} end={vec(d.c.x + d.R, 0)} colors={mat} />
              </Path>
              <Path path={p} style="stroke" strokeWidth={1.2} color={INK} />
            </Group>
          ))}
          {/* the shortened view's break (a drafting convention, labelled) */}
          {spec.shorten ? (
            <>
              <Path path={g.brk} color="#0d0d10" />
              <Path path={g.brkEdge} style="stroke" strokeWidth={2.4} color="#9aa0ab" opacity={0.85} />
            </>
          ) : null}
          <Path path={g.rimL}>
            <LinearGradient start={vec(d.c.x - d.R, 0)} end={vec(d.c.x + d.R, 0)} colors={CHROME} />
          </Path>
          <Path path={g.rimL} style="stroke" strokeWidth={0.9} color={INK} />
          {/* the head at rest (a film drawn thick enough to read) */}
          <Rect x={d.c.x - d.R} y={d.headY - 3} width={d.R * 2} height={6}>
            <LinearGradient start={vec(d.c.x - d.R, 0)} end={vec(d.c.x + d.R, 0)} colors={skin} />
          </Rect>
          {/* ② the head pushed in (its lowest shape, drawn larger) */}
          <Path path={fill} color="rgba(111,168,255,0.28)" />
          <Path path={line} style="stroke" strokeWidth={6} color={BLUE} />
          {/* ① the strike: the hand (or stick) at the strike point, and its approach */}
          <Group opacity={o1}>
            <Path path={g.approach} style="stroke" strokeWidth={7} color={AMBER} strokeCap="round" strokeJoin="round" />
            {spec.tool === 'hand' ? (
              <SideStrikeHand edgeX={d.c.x - d.R} headY={d.headY} rise={d.rim.rise} />
            ) : (
              // The timbale stick (stick technique fix 2026-11-22, owner: "It should
              // look like normal stick tech. usage"; it was a bare 436 mm stick at
              // 48° with no hand): the kit's drum close-up stroke — a crop of the
              // player, the arm entering from the frame's left edge — holding a
              // straight 406 mm dowel (no bead, no taper) about 11° to the head.
              <StrikeArm tip={TIMBALE_TIP(g.sx, d.headY)} kind="drum" dowel />
            )}
            <Circle cx={g.sx} cy={d.headY} r={16} style="stroke" strokeWidth={5} color={AMBER} />
          </Group>
          {/* ③ the air inside pushed down, toward the open end */}
          <Group opacity={o3}>
            <Path path={g.air} style="stroke" strokeWidth={6} color={AIR} strokeCap="round" strokeJoin="round">
              <DashPathEffect intervals={[20, 12]} />
            </Path>
            <Path path={g.outBottom} style="stroke" strokeWidth={6} color={AIR} strokeCap="round" strokeJoin="round" />
          </Group>
          {/* ④ where sound leaves (an overlay: direction, not amount) */}
          <Group opacity={o4}>
            <Path path={g.fromHead} style="stroke" strokeWidth={6} color={AIR} opacity={0.9}>
              <DashPathEffect intervals={[24, 14]} />
            </Path>
            <Path path={g.fromBottom} style="stroke" strokeWidth={6} color={AIR} opacity={0.85}>
              <DashPathEffect intervals={[20, 14]} />
            </Path>
          </Group>
        </Group>
      </Canvas>
      <StaticLabels labels={labels} xf={xf} scale={textScale} w={w} />
    </View>
  );
}

/** Where the timbale stick's tip lands (the drawing's mm): on the head at the strike. */
export const TIMBALE_TIP = (sx: number, headY: number) => ({ x: sx - 2, y: headY - 6 });

/* ── where the hand or stick lands, and the shapes it drives ── */

export type StrokeMapProps = { w: number; h: number; drum: HandDrum; head: 'rawhide' | 'goat' | 'film'; stroke: StrokeSpec; accessibilityLabel: string; /** Draw to the scale of this (larger) radius, so two drums compare by size. */ scaleR?: number };

export { strokeShares };

/** Room on the player's side for the hand and wrist (an open tone's palm is
 *  over the rim, outside the head). */
const BOX_PAD = 170;

export function StrokeMap({ w, h, drum, head, stroke, accessibilityLabel, scaleR }: StrokeMapProps) {
  const textScale = useStageTextScale();
  const R = drum.R;
  const rr = R + drum.rim.t;
  // The frame is sized by the larger of the set, so a smaller head draws smaller.
  const RB = Math.max(R, scaleR ?? 0);
  const rrB = RB + drum.rim.t;
  // Head on the left, the five shape bars on the right (mm units, one transform).
  const barX0 = rrB + 90;
  const barW = RB * 1.7;
  const box = { u0: -rrB - BOX_PAD, u1: barX0 + barW + 40, v0: -rrB - 60, v1: rrB + 50 };
  const xf = useMemo(() => fitXform('top', box, w, h, 6), [w, h, RB]); // eslint-disable-line react-hooks/exhaustive-deps
  const shares = strokeShares(stroke.frac);
  const rowH = (2 * rrB) / HEAD_SHAPES.length;
  const icons = useMemo(() => {
    // Each shape's sign pattern as a tiny disc (blue +, amber −), built once.
    return HEAD_SHAPES.map((sh) => {
      const pos = Skia.Path.Make();
      const neg = Skia.Path.Make();
      const r = rowH * 0.36;
      const pk = shapePeak(sh);
      for (let i = 0; i < 8; i++) {
        for (let k = 0; k < 24; k++) {
          const r0 = i / 8;
          const r1 = (i + 1) / 8;
          const t0 = (k / 24) * 2 * Math.PI;
          const t1 = ((k + 1) / 24) * 2 * Math.PI;
          const v = shapeAt(sh, (r0 + r1) / 2, (t0 + t1) / 2) / pk;
          if (Math.abs(v) < 0.12) continue;
          const p = v > 0 ? pos : neg;
          const pt = (rad: number, t: number) => ({ x: Math.sin(t) * rad * r, y: -Math.cos(t) * rad * r });
          const a0 = pt(r0, t0);
          const a1 = pt(r1, t0);
          const b1 = pt(r1, t1);
          const b0 = pt(r0, t1);
          p.moveTo(a0.x, a0.y);
          p.lineTo(a1.x, a1.y);
          p.lineTo(b1.x, b1.y);
          p.lineTo(b0.x, b0.y);
          p.close();
        }
      }
      return { pos, neg };
    });
  }, [rowH]);
  const skin = head === 'rawhide' ? RAWHIDE : head === 'goat' ? GOAT : FILM;
  // The strike point: toward the player (−x, drawn to the LEFT of center).
  const sx = stroke.frac == null ? -rr - 4 : -stroke.frac * R;
  // The hand from above, posed by the stroke (topHandFor): the palm's ridge on
  // the edge and the fingers flat (open / muted tone), the palm's center on the
  // spot (bass), the ridge an inch in and the fingers cupped (slap), or cupped
  // fingertips near the edge (bongo strokes). Its middle finger runs along y = 0.
  const labels: StaticLabel[] = [
    { id: 'title', text: 'HOW STRONGLY THIS SPOT DRIVES EACH SHAPE', short: 'EACH SHAPE', u: barX0, v: -rrB - 30, align: 'left', tone: 'muted' },
    ...HEAD_SHAPES.map((sh, i) => ({ id: `s${i}`, text: `${sh.label} ×${sh.ratio.toFixed(2)}`, short: sh.label, u: barX0 + rowH * 0.9, v: -rrB + rowH * (i + 0.5), align: 'left' as const })),
    { id: 'player', text: '← PLAYER', u: -rrB - 20, v: rrB + 26, align: 'left', tone: 'muted' },
  ];
  return (
    <View style={{ width: w, height: h }}>
      <Canvas style={{ width: w, height: h }} accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
        <Group transform={[{ translateX: xf.ox }, { translateY: xf.oy }, { scale: xf.s }]}>
          <Circle cx={10} cy={14} r={rr + 6} color="#000" opacity={0.55}>
            <BlurMask blur={10} style="normal" />
          </Circle>
          <Circle cx={0} cy={0} r={rr}>
            <RadialGradient c={vec(-rr * 0.45, -rr * 0.5)} r={rr * 1.7} colors={CHROME} />
          </Circle>
          <Circle cx={0} cy={0} r={R}>
            <RadialGradient c={vec(-R * 0.35, -R * 0.4)} r={R * 1.55} colors={skin} />
          </Circle>
          <Circle cx={0} cy={0} r={R} style="stroke" strokeWidth={2} color="#5a4326" opacity={0.8} />
          {/* the contact: a palm patch, finger pads, or a stick tip — and the strike ring */}
          {stroke.tool === 'stick' ? (
            <Circle cx={sx} cy={0} r={10} color="#c9925a" />
          ) : (
            <TopStrokeHand pose={topPoseOf(stroke as { id: string; tool: 'palm' | 'fingers' | 'tips' })} sx={sx} R={R} />
          )}
          {/* the model's strike point (a cupped fingertip stroke marks its four pads instead) */}
          {stroke.tool === 'stick' || topPoseOf(stroke as { id: string; tool: 'palm' | 'fingers' | 'tips' }) !== 'tips' ? <Circle cx={sx} cy={0} r={18} style="stroke" strokeWidth={5} color={AMBER} /> : null}
          {/* the five bars */}
          {shares.map((v, i) => (
            <Group key={i}>
              <Group transform={[{ translateX: barX0 + rowH * 0.4 }, { translateY: -rrB + rowH * (i + 0.5) }]}>
                <Circle cx={0} cy={0} r={rowH * 0.38} color="#e8e2d4" />
                <Path path={icons[i].pos} color="rgba(111,168,255,0.85)" />
                <Path path={icons[i].neg} color="rgba(255,198,77,0.85)" />
                <Circle cx={0} cy={0} r={rowH * 0.38} style="stroke" strokeWidth={1.2} color="#55504a" />
              </Group>
              <Rect x={barX0 + rowH * 0.9} y={-rrB + rowH * (i + 0.62)} width={barW - rowH * 0.9} height={rowH * 0.26} color="#23252b" />
              <Rect x={barX0 + rowH * 0.9} y={-rrB + rowH * (i + 0.62)} width={(barW - rowH * 0.9) * v} height={rowH * 0.26} color={v < 0.05 ? '#ff6b5e' : BLUE} />
            </Group>
          ))}
        </Group>
      </Canvas>
      <StaticLabels labels={labels} xf={xf} scale={textScale} w={w} />
    </View>
  );
}
