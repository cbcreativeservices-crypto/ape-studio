/**
 * THE FIELD SITES, DRAWN (Lab 6 group 2; sites.ts holds the data): real
 * places in frame G, in PLAN ('top': u = x toward the scene, v = z the
 * array's right) and in ELEVATION ('side': u = x, v = y, everything seen
 * from the array's left, far things fainter). Illustrated, never primitive
 * stand-ins: lobed tree canopies lit from the upper left with their shadows,
 * a stream with its banks, ripples and stones, a gravel path, paving, a road
 * with its kerbs, lane lines and arrows, a building's roof and facade, a
 * café's parasols, a hedgerow, cars and a bus from above, people (the shared
 * standing figure), birds, a flock and a large animal, setback rings.
 *
 * Small living things are drawn at a readable size (`token`): a bird's
 * wingspan as about a metre, never a speck — the lessons say once that
 * animals are drawn larger. Everything else is at the site's drawn size.
 * Static (D8): nothing moves by itself. Mm throughout; strokes in mm.
 */
import { useMemo, type ReactElement } from 'react';
import { Circle, DashPathEffect, Group, LinearGradient, Paint, Path, PathOp, RadialGradient, Skia, vec } from '@shopify/react-native-skia';
import type { ViewId } from '../../../engine/model/types.ts';
import { PlayerBehind, PlayerInFront } from '../players/PlayerFigure';
import { operatorSide, operatorTop } from '../measure/measureModel.ts';
import { castFor, type RoleKey } from '../figureV2/cast';
import { PersonSideV2 } from '../figureV2/personV2';
import { recedeV2, StandingTopV2 } from '../figureV2/playersV2';
import { seeded } from '../foley/StageArt';
import { bandPolygon, type FieldSite, type GroundKind, type SiteFeature, type XZ } from './sites.ts';

type SkPath = ReturnType<typeof Skia.Path.Make>;
const make = (): SkPath => Skia.Path.Make();
const DEG = Math.PI / 180;

function polyPath(pts: readonly (readonly [number, number])[], close = true): SkPath {
  const p = Skia.PathBuilder.Make();
  pts.forEach(([a, b], i) => (i === 0 ? p.moveTo(a, b) : p.lineTo(a, b)));
  if (close) p.close();
  return p.build();
}
function rectP(p: SkPath, x0: number, y0: number, x1: number, y1: number, r = 0): SkPath {
  const R = Skia.XYWHRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
  if (r > 0) p.addRRect(Skia.RRectXY(R, r, r));
  else p.addRect(R);
  return p;
}

/* ── palette (muted; the mics, zones and readouts stay brightest) ── */
const GROUND: Readonly<Record<GroundKind, readonly [string, string]>> = {
  forest: ['#2b3424', '#1d2419'],
  meadow: ['#3a4a2a', '#2a3720'],
  lawn: ['#34492c', '#263822'],
  paving: ['#4d4c49', '#3a3936'],
  asphalt: ['#333438', '#26272b'],
};
const CANOPY = ['#5f7f45', '#3f5c2e', '#273b1d'];
const WATER = ['#4f7fa6', '#2f5677', '#1e3a52'];
const BANK = '#4a3b28';
const GRAVEL = ['#8a7f6a', '#6c6352'];
const PAVED = ['#77756f', '#5d5b56'];
const INK = '#0b0b0c';
const LANE_WHITE = '#d9d6cc';
const LANE_YELLOW = '#e8c547';
const RING = '#ff6b5e';

/** Circles merged into one outline (a true union: no inner seams). */
function unionCircles(circles: readonly [number, number, number][]): SkPath {
  let acc: SkPath | null = null;
  for (const [x, y, r] of circles) {
    const cB = Skia.PathBuilder.Make();
    cB.addCircle(x, y, r);
    const c = cB.build();
    acc = acc ? Skia.Path.MakeFromOp(acc, c, PathOp.Union) ?? acc : c;
  }
  return acc ?? make();
}
/** A lobed canopy outline seen from above. */
function canopyPath(cx: number, cz: number, R: number, seed: number): SkPath {
  const rnd = seeded(seed);
  const circles: [number, number, number][] = [[cx, cz, R * 0.72]];
  const n = 7;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + rnd() * 0.5;
    const d = R * (0.42 + rnd() * 0.12);
    circles.push([cx + Math.cos(a) * d, cz + Math.sin(a) * d, R * (0.42 + rnd() * 0.1)]);
  }
  return unionCircles(circles);
}
/** Leaf clumps inside a canopy (lighter dabs, upper-left heavier). */
function leafDabs(cx: number, cz: number, R: number, seed: number): SkPath {
  const rnd = seeded(seed * 7 + 3);
  const p = Skia.PathBuilder.Make();
  for (let k = 0; k < 22; k++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * R * 0.85;
    const x = cx + Math.cos(a) * d;
    const z = cz + Math.sin(a) * d;
    p.addCircle(x, z, R * (0.07 + rnd() * 0.06));
  }
  return p.build();
}

/** The crown's depth in elevation: a park or woodland broadleaf carries its
 *  crown over the upper ~60 % of its height (art fix 2026-10-16: the crown
 *  sat on a bare pole as a ball — a "lollipop"). */
function crownDepth(h: number, R: number): number {
  return Math.min(h * 0.72, Math.max(R * 1.5, h * 0.62));
}

/**
 * A broadleaf tree in elevation (art fix 2026-10-16): the trunk with its root
 * flare and a slight lean, bark fissures, two or three limbs forking into the
 * crown; the crown an ovate mass of leaf clumps, each lit from the upper left
 * with its shadowed lower edge (the clumps lower down overlap the ones
 * above), its edge scalloped by the clumps, light leaf dabs on the lit side.
 * Drawn at the site's true size: `h` the height, `canopy` the crown's radius.
 */
function treeElevation(cx: number, h: number, R: number, trunkR: number, seed: number) {
  const rnd = seeded(seed + 11);
  const top = -h;
  const D = crownDepth(h, R);
  const base = top + D;
  const cy = top + D * 0.5;
  const rx = R;
  const ry = D / 2;
  // Leaf clumps: a ring round the crown's edge and a fill inside it.
  const clumps: [number, number, number][] = [];
  const ring = 12;
  for (let k = 0; k < ring; k++) {
    const a = (k / ring) * Math.PI * 2 + rnd() * 0.35;
    const rr = R * (0.3 + rnd() * 0.12);
    const e = 0.74 + rnd() * 0.08;
    clumps.push([cx + Math.cos(a) * (rx - rr * 0.55) * e, cy + Math.sin(a) * (ry - rr * 0.55) * e, rr]);
  }
  for (let k = 0; k < 8; k++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * 0.5;
    clumps.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, R * (0.34 + rnd() * 0.1)]);
  }
  // Painted top first: the lower clumps overlap the upper ones (their lit
  // tops against the shadowed undersides above them).
  clumps.sort((p, q) => p[1] - q[1]);
  const crown = unionCircles(clumps);
  const dabs = Skia.PathBuilder.Make();
  for (let k = 0; k < 34; k++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * 0.86;
    const x = cx + Math.cos(a) * rx * d;
    const y = cy + Math.sin(a) * ry * d;
    // Mostly on the lit (upper-left) side.
    if (x - cx + (y - cy) * (rx / ry) > R * 0.35 && rnd() < 0.7) continue;
    dabs.addOval(Skia.XYWHRect(x - R * 0.05, y - R * 0.035, R * (0.07 + rnd() * 0.05), R * (0.05 + rnd() * 0.03)), false, 1);
  }
  // The trunk: a slight lean, tapering, the root flare at the ground.
  const lean = (rnd() - 0.5) * trunkR * 1.2;
  const tTop = base + D * 0.12;
  const wTop = trunkR * 0.62;
  const trunk = Skia.PathBuilder.Make();
  trunk.moveTo(cx - trunkR * 1.9, 0);
  trunk.cubicTo(cx - trunkR * 1.15, -trunkR * 0.25, cx - trunkR * 1.02, -trunkR * 1.1, cx - trunkR, -trunkR * 1.6);
  trunk.cubicTo(cx - trunkR * 0.92, tTop * 0.45, cx + lean - wTop * 1.1, tTop * 0.8, cx + lean - wTop, tTop);
  trunk.lineTo(cx + lean + wTop, tTop);
  trunk.cubicTo(cx + lean + wTop * 1.1, tTop * 0.8, cx + trunkR * 0.92, tTop * 0.45, cx + trunkR, -trunkR * 1.6);
  trunk.cubicTo(cx + trunkR * 1.02, -trunkR * 1.1, cx + trunkR * 1.15, -trunkR * 0.25, cx + trunkR * 1.9, 0);
  trunk.close();
  // Limbs forking from the trunk into the crown (seen where the clumps part).
  const limbs = Skia.PathBuilder.Make();
  const fork = base + D * 0.04;
  const limbEnds: [number, number][] = [
    [cx - R * 0.55, cy - ry * 0.15],
    [cx + lean * 0.5 + R * 0.08, cy - ry * 0.55],
    [cx + R * 0.5, cy + ry * 0.05],
  ];
  for (const [ex, ey] of limbEnds) {
    const w = trunkR * 0.32;
    limbs.moveTo(cx + lean - w, fork);
    limbs.quadTo((cx + lean + ex) / 2 - w, (fork + ey) / 2 + ry * 0.1, ex - w * 0.3, ey);
    limbs.lineTo(ex + w * 0.3, ey);
    limbs.quadTo((cx + lean + ex) / 2 + w, (fork + ey) / 2 + ry * 0.1, cx + lean + w, fork);
    limbs.close();
  }
  // Bark: long, slightly wavy vertical fissures.
  const bark = Skia.PathBuilder.Make();
  for (let k = 0; k < 4; k++) {
    const o = (k / 3 - 0.5) * trunkR * 1.1;
    let y = -trunkR * 0.8 - rnd() * 200;
    bark.moveTo(cx + o, y);
    while (y > tTop + 300) {
      const step = 260 + rnd() * 220;
      bark.quadTo(cx + o + (rnd() - 0.5) * trunkR * 0.25 + lean * (-y / h), y - step / 2, cx + o + lean * ((-y + step) / h), y - step);
      y -= step;
      if (rnd() < 0.25) {
        y -= 160;
        bark.moveTo(cx + o + lean * (-y / h), y);
      }
    }
  }
  return { crown, clumps, dabs: dabs.build(), trunk: trunk.build(), limbs: limbs.build(), bark: bark.build(), top, base, cy, ry };
}

function Tree({ f, view, seed }: { f: Extract<SiteFeature, { kind: 'tree' }>; view: ViewId; seed: number }) {
  const [cx, cz] = f.c;
  const R = f.canopy;
  const plan = useMemo(() => ({ c: canopyPath(cx, cz, R, seed), d: leafDabs(cx, cz, R, seed) }), [cx, cz, R, seed]);
  const elev = useMemo(() => treeElevation(cx, f.h, R, f.trunk, seed), [cx, R, f.h, f.trunk, seed]);
  if (view === 'top') {
    return (
      <Group>
        <Group transform={[{ translateX: R * 0.22 }, { translateY: R * 0.26 }]}>
          <Path path={plan.c} color="#000000" opacity={0.32} />
        </Group>
        <Path path={plan.c}>
          <RadialGradient c={vec(cx - R * 0.35, cz - R * 0.35)} r={R * 1.6} colors={CANOPY} />
        </Path>
        <Path path={plan.d} color="#7d9b5c" opacity={0.35} />
        <Path path={plan.c} style="stroke" strokeWidth={R * 0.03} color="#14200f" opacity={0.85} />
      </Group>
    );
  }
  const T = f.trunk;
  return (
    <Group>
      {/* The trunk's shadow on the ground. */}
      <Path path={Skia.PathBuilder.Make().addOval(Skia.XYWHRect(cx - T * 3.2, -T * 0.25, T * 6.4, T * 0.6), false, 1).build()} color="#000000" opacity={0.35} />
      <Path path={elev.limbs}>
        <LinearGradient start={vec(cx - R, 0)} end={vec(cx + R, 0)} colors={['#5e4a37', '#3b2d21', '#241a12']} />
      </Path>
      <Path path={elev.trunk}>
        <LinearGradient start={vec(cx - T * 1.4, 0)} end={vec(cx + T * 1.4, 0)} colors={['#7a634b', '#4f3d2b', '#2a1f16']} />
      </Path>
      <Path path={elev.bark} style="stroke" strokeWidth={T * 0.09} strokeCap="round" color="#1c140d" opacity={0.75} />
      <Path path={elev.trunk} style="stroke" strokeWidth={T * 0.07} color="#140e09" opacity={0.8} />
      {/* The crown: the mass in shadow, then each clump lit from the upper left. */}
      <Path path={elev.crown} color={CANOPY[2]} />
      {elev.clumps.map(([x, y, r], k) => (
        <Circle key={k} cx={x} cy={y} r={r}>
          <RadialGradient c={vec(x - r * 0.38, y - r * 0.42)} r={r * 1.25} colors={['#6f8f50', CANOPY[1], CANOPY[2], '#1b2a14']} />
        </Circle>
      ))}
      <Path path={elev.dabs} color="#93b06c" opacity={0.4} />
      <Path path={elev.crown} style="stroke" strokeWidth={R * 0.02} color="#0f180b" opacity={0.85} />
    </Group>
  );
}

function Stream({ f, view }: { f: Extract<SiteFeature, { kind: 'stream' }>; view: ViewId }) {
  const g = useMemo(() => {
    const body = polyPath(bandPolygon(f.pts, f.width / 2));
    const bank = polyPath(bandPolygon(f.pts, f.width / 2 + 260));
    const ripples = Skia.PathBuilder.Make();
    const rnd = seeded(19);
    for (let i = 1; i < f.pts.length; i++) {
      const [ax, az] = f.pts[i - 1];
      const [bx, bz] = f.pts[i];
      for (let t = 0.1; t < 1; t += 0.18) {
        const x = ax + (bx - ax) * t + (rnd() - 0.5) * f.width * 0.5;
        const z = az + (bz - az) * t;
        ripples.moveTo(x - 260, z - 300);
        ripples.quadTo(x, z + 120, x + 260, z - 300);
      }
    }
    const stones = Skia.PathBuilder.Make();
    for (let k = 0; k < 9; k++) {
      const i = 1 + Math.floor(rnd() * (f.pts.length - 1));
      const [ax, az] = f.pts[i - 1];
      const [bx, bz] = f.pts[i];
      const t = rnd();
      const side = rnd() < 0.5 ? -1 : 1;
      stones.addOval(Skia.XYWHRect(ax + (bx - ax) * t + side * f.width * 0.42 - 160, az + (bz - az) * t - 110, 320 + rnd() * 200, 220), false, 1);
    }
    return { body, bank, ripples: ripples.build(), stones: stones.build() };
  }, [f]);
  if (view === 'side') {
    // In elevation: the water's surface in its channel, a little below the ground.
    const xs = f.pts.map((p) => p[0]);
    const x0 = Math.min(...xs) - f.width / 2;
    const x1 = Math.max(...xs) + f.width / 2;
    const ch = Skia.PathBuilder.Make();
    ch.moveTo(x0 - 300, 0);
    ch.quadTo(x0, 450, (x0 + x1) / 2, 520);
    ch.quadTo(x1, 450, x1 + 300, 0);
    ch.close();
    return (
      <Group>
        <Path path={ch.build()} color={BANK} />
        <Path path={rectP(make(), x0 + 100, 260, x1 - 100, 420)}>
          <LinearGradient start={vec(0, 260)} end={vec(0, 420)} colors={[WATER[0], WATER[2]]} />
        </Path>
      </Group>
    );
  }
  return (
    <Group>
      <Path path={g.bank} color={BANK} />
      <Path path={g.body}>
        <LinearGradient start={vec(f.pts[0][0] - f.width, f.pts[0][1])} end={vec(f.pts[0][0] + f.width, f.pts[0][1])} colors={WATER} />
      </Path>
      <Path path={g.ripples} style="stroke" strokeWidth={60} strokeCap="round" color="#a9cbe6" opacity={0.45} />
      <Path path={g.stones} color="#6b6a63" />
      <Path path={g.stones} style="stroke" strokeWidth={30} color={INK} opacity={0.6} />
      <Path path={g.body} style="stroke" strokeWidth={50} color="#173044" opacity={0.8} />
    </Group>
  );
}

/** A path's x-extent where the section cuts it (side view). */
function pathSpan(f: Extract<SiteFeature, { kind: 'path' }>): [number, number] {
  const xs = f.pts.map((p) => p[0]);
  return [Math.min(...xs) - f.width / 2, Math.max(...xs) + f.width / 2];
}

/**
 * A path cut through (side view, art fix 2026-10-16 — it was a grey slab
 * standing on the lawn): its surface flush with the ground. Paved: 80 mm of
 * paving on a 150 mm crushed-stone base, a concrete edging strip at each
 * side; gravel: 100 mm of compacted gravel on the soil. Common build-ups,
 * drawn at true size.
 */
function PathSection({ f }: { f: Extract<SiteFeature, { kind: 'path' }> }) {
  const [x0, x1] = pathSpan(f);
  const g = useMemo(() => {
    const paved = f.surface === 'paved';
    const surf = rectP(make(), x0, 0, x1, paved ? 80 : 100);
    const baseP = paved ? rectP(make(), x0 + 60, 80, x1 - 60, 230) : make();
    const edges = make();
    if (paved) {
      rectP(edges, x0, 0, x0 + 60, 250, 6);
      rectP(edges, x1 - 60, 0, x1, 250, 6);
    }
    const stones = Skia.PathBuilder.Make();
    const rnd = seeded(77);
    const y0 = paved ? 95 : 15;
    const y1 = paved ? 220 : 90;
    for (let x = x0 + 70; x < x1 - 70; x += 46) {
      const r = 10 + rnd() * 12;
      stones.addOval(Skia.XYWHRect(x + rnd() * 20, y0 + rnd() * (y1 - y0 - r * 2), r * 2, r * 1.4), false, 1);
    }
    return { surf, baseP, edges, stones: stones.build(), paved };
  }, [f.surface, x0, x1]);
  return (
    <Group>
      {g.paved ? <Path path={g.baseP} color="#4a4740" /> : null}
      <Path path={g.surf}>
        <LinearGradient start={vec(0, 0)} end={vec(0, 100)} colors={g.paved ? ['#8a8882', '#5d5b56'] : [GRAVEL[0], GRAVEL[1]]} />
      </Path>
      <Path path={g.stones} color={g.paved ? '#7d776a' : '#b3a68c'} opacity={g.paved ? 0.8 : 0.55} />
      {g.paved ? <Path path={g.edges} color="#a9a69e" /> : null}
      {g.paved ? <Path path={g.edges} style="stroke" strokeWidth={6} color={INK} opacity={0.6} /> : null}
      <Path path={rectP(make(), x0, -4, x1, 6)} color="#c9c6bc" opacity={0.55} />
    </Group>
  );
}

function PathBand({ f, view }: { f: Extract<SiteFeature, { kind: 'path' }>; view: ViewId }) {
  const g = useMemo(() => {
    const band = polyPath(bandPolygon(f.pts, f.width / 2));
    const tex = Skia.PathBuilder.Make();
    const rnd = seeded(31);
    if (f.surface === 'gravel') {
      for (let i = 1; i < f.pts.length; i++) {
        const [ax, az] = f.pts[i - 1];
        const [bx, bz] = f.pts[i];
        const L = Math.hypot(bx - ax, bz - az);
        const n = Math.floor(L / 260);
        for (let k = 0; k < n; k++) {
          const t = rnd();
          const off = (rnd() - 0.5) * f.width * 0.85;
          const nx = -(bz - az) / L;
          const nz = (bx - ax) / L;
          tex.addCircle(ax + (bx - ax) * t + nx * off, az + (bz - az) * t + nz * off, 40 + rnd() * 50);
        }
      }
    } else {
      for (let i = 1; i < f.pts.length; i++) {
        const [ax, az] = f.pts[i - 1];
        const [bx, bz] = f.pts[i];
        const L = Math.hypot(bx - ax, bz - az);
        const nx = -(bz - az) / L;
        const nz = (bx - ax) / L;
        for (let d = 900; d < L; d += 900) {
          const x = ax + ((bx - ax) * d) / L;
          const z = az + ((bz - az) * d) / L;
          tex.moveTo(x - nx * f.width * 0.5, z - nz * f.width * 0.5);
          tex.lineTo(x + nx * f.width * 0.5, z + nz * f.width * 0.5);
        }
      }
    }
    return { band, tex: tex.build() };
  }, [f]);
  if (view === 'side') return <PathSection f={f} />;
  const c = f.surface === 'gravel' ? GRAVEL : PAVED;
  return (
    <Group>
      <Path path={g.band}>
        <LinearGradient start={vec(-20000, -20000)} end={vec(20000, 20000)} colors={[c[0], c[1]]} />
      </Path>
      {f.surface === 'gravel' ? <Path path={g.tex} color="#b3a68c" opacity={0.45} /> : <Path path={g.tex} style="stroke" strokeWidth={30} color="#3a3936" opacity={0.7} />}
      <Path path={g.band} style="stroke" strokeWidth={40} color={INK} opacity={0.45} />
    </Group>
  );
}

function Road({ f, view, z0, z1 }: { f: Extract<SiteFeature, { kind: 'road' }>; view: ViewId; z0: number; z1: number }) {
  if (view === 'side') {
    return (
      <Group>
        <Path path={rectP(make(), f.x0, 0, f.x1, 160)}>
          <LinearGradient start={vec(0, 0)} end={vec(0, 160)} colors={['#3a3b3f', '#24252a']} />
        </Path>
        <Path path={rectP(make(), f.x0 - 150, -150, f.x0, 60, 20)} color="#77787d" />
        <Path path={rectP(make(), f.x1, -150, f.x1 + 150, 60, 20)} color="#77787d" />
      </Group>
    );
  }
  const w = (f.x1 - f.x0) / f.lanes.length;
  const lines = Skia.PathBuilder.Make();
  for (let i = 1; i < f.lanes.length; i++) {
    lines.moveTo(f.x0 + i * w, z0);
    lines.lineTo(f.x0 + i * w, z1);
  }
  const edges = Skia.PathBuilder.Make();
  edges.moveTo(f.x0 + 200, z0);
  edges.lineTo(f.x0 + 200, z1);
  edges.moveTo(f.x1 - 200, z0);
  edges.lineTo(f.x1 - 200, z1);
  const arrows = Skia.PathBuilder.Make();
  f.lanes.forEach((dir, i) => {
    const cx = f.x0 + (i + 0.5) * w;
    for (let z = z0 + 4000; z < z1 - 2000; z += 9000) {
      const tip = z + dir * 1100;
      arrows.moveTo(cx, z - dir * 900);
      arrows.lineTo(cx, tip);
      arrows.moveTo(cx - 450, tip - dir * 600);
      arrows.lineTo(cx, tip);
      arrows.lineTo(cx + 450, tip - dir * 600);
    }
  });
  return (
    <Group>
      <Path path={rectP(make(), f.x0, z0, f.x1, z1)}>
        <LinearGradient start={vec(f.x0, 0)} end={vec(f.x1, 0)} colors={['#37383c', '#2a2b2f']} />
      </Path>
      <Path path={rectP(make(), f.x0 - 160, z0, f.x0, z1)} color="#77787d" />
      <Path path={rectP(make(), f.x1, z0, f.x1 + 160, z1)} color="#77787d" />
      <Path path={edges.build()} style="stroke" strokeWidth={110} color={LANE_WHITE} opacity={0.75} />
      <Path path={lines.build()} style="stroke" strokeWidth={120} color={f.lanes.length > 1 && f.lanes[0] !== f.lanes[1] ? LANE_YELLOW : LANE_WHITE} opacity={0.85}>
        <DashPathEffect intervals={[3000, 2000]} />
      </Path>
      <Path path={arrows.build()} style="stroke" strokeWidth={150} strokeCap="round" strokeJoin="round" color={LANE_WHITE} opacity={0.55} />
    </Group>
  );
}

function Sidewalk({ f, view, z0, z1 }: { f: Extract<SiteFeature, { kind: 'sidewalk' }>; view: ViewId; z0: number; z1: number }) {
  if (view === 'side') return <Path path={rectP(make(), f.x0, -150, f.x1, 60)} color="#6a6964" />;
  const joints = Skia.PathBuilder.Make();
  for (let z = z0; z < z1; z += 1500) {
    joints.moveTo(f.x0, z);
    joints.lineTo(f.x1, z);
  }
  joints.moveTo((f.x0 + f.x1) / 2, z0);
  joints.lineTo((f.x0 + f.x1) / 2, z1);
  return (
    <Group>
      <Path path={rectP(make(), f.x0, z0, f.x1, z1)}>
        <LinearGradient start={vec(f.x0, z0)} end={vec(f.x1, z1)} colors={['#7a7973', '#65645f']} />
      </Path>
      <Path path={joints.build()} style="stroke" strokeWidth={35} color="#45443f" opacity={0.8} />
    </Group>
  );
}

function Building({ f, view }: { f: Extract<SiteFeature, { kind: 'building' }>; view: ViewId }) {
  if (view === 'side') {
    const wins = make();
    for (let y = -f.h + 900; y < -1800; y += 2600) for (let x = f.x0 + 600; x < f.x1 - 600; x += 1500) rectP(wins, x, y, x + 900, y + 1500, 40);
    return (
      <Group>
        <Path path={rectP(make(), f.x0, -f.h, f.x1, 0)}>
          <LinearGradient start={vec(f.x0, -f.h)} end={vec(f.x1, 0)} colors={['#6a655d', '#4a4640', '#34312d']} />
        </Path>
        <Path path={wins}>
          <LinearGradient start={vec(f.x0, -f.h)} end={vec(f.x1, 0)} colors={['#4b6178', '#22303f']} />
        </Path>
        <Path path={rectP(make(), f.x1 - 120, -f.h, f.x1, 0)} color="#8a857c" opacity={0.8} />
        <Path path={rectP(make(), f.x0, -f.h, f.x1, 0)} style="stroke" strokeWidth={50} color={INK} />
      </Group>
    );
  }
  const roof = rectP(make(), f.x0, f.z0, f.x1, f.z1);
  const parapet = rectP(make(), f.x0 + 250, f.z0 + 250, f.x1 - 250, f.z1 - 250);
  const units = make();
  for (let z = f.z0 + 3000; z < f.z1 - 1500; z += 7000) rectP(units, f.x0 + 1200, z, f.x0 + 2600, z + 1600, 80);
  const door = f.door != null ? rectP(make(), f.x1 - 60, f.door - 900, f.x1 + 240, f.door + 900, 40) : null;
  return (
    <Group>
      <Path path={roof}>
        <LinearGradient start={vec(f.x0, f.z0)} end={vec(f.x1, f.z1)} colors={['#5c5a56', '#44423e']} />
      </Path>
      <Path path={parapet} style="stroke" strokeWidth={120} color="#2d2c29" opacity={0.85} />
      <Path path={units}>
        <LinearGradient start={vec(f.x0, 0)} end={vec(f.x0 + 2600, 0)} colors={['#9a9ea6', '#5c6068']} />
      </Path>
      {/* the facade: a lit edge facing the plaza */}
      <Path path={rectP(make(), f.x1 - 160, f.z0, f.x1, f.z1)} color="#a39d92" />
      {door ? <Path path={door} color="#3b2c20" /> : null}
      <Path path={roof} style="stroke" strokeWidth={60} color={INK} />
    </Group>
  );
}

function Cafe({ f, view }: { f: Extract<SiteFeature, { kind: 'cafe' }>; view: ViewId }) {
  const R = 1100;
  if (view === 'side') {
    return (
      <Group>
        {f.tables.map(([x], i) => (
          <Group key={i} opacity={0.85}>
            <Path path={polyPath([[x - R, -2200], [x, -2650], [x + R, -2200]])} color="#b9473c" />
            <Path path={rectP(make(), x - 25, -2200, x + 25, 0)} color="#8a8e96" />
            <Path path={rectP(make(), x - 380, -760, x + 380, -720)} color="#7a6a58" />
          </Group>
        ))}
      </Group>
    );
  }
  return (
    <Group>
      <Path path={rectP(make(), f.x0, f.z0, f.x1, f.z1, 200)} color="#3c3a35" opacity={0.6} />
      {f.tables.map(([x, z], i) => {
        const oct = Skia.PathBuilder.Make();
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
          if (k === 0) oct.moveTo(x + Math.cos(a) * R, z + Math.sin(a) * R);
          else oct.lineTo(x + Math.cos(a) * R, z + Math.sin(a) * R);
        }
        oct.close();
        const ribs = Skia.PathBuilder.Make();
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
          ribs.moveTo(x, z);
          ribs.lineTo(x + Math.cos(a) * R, z + Math.sin(a) * R);
        }
        return (
          <Group key={i}>
            <Group transform={[{ translateX: 160 }, { translateY: 200 }]}>
              <Path path={oct.build()} color="#000000" opacity={0.3} />
            </Group>
            <Path path={oct.build()}>
              <RadialGradient c={vec(x - 350, z - 350)} r={R * 1.5} colors={i % 2 ? ['#e0e2e6', '#9da2aa'] : ['#d9564a', '#8f2d25']} />
            </Path>
            <Path path={ribs.build()} style="stroke" strokeWidth={30} color={INK} opacity={0.35} />
            <Path path={oct.build()} style="stroke" strokeWidth={35} color={INK} opacity={0.75} />
          </Group>
        );
      })}
    </Group>
  );
}

function Hedge({ f, view }: { f: Extract<SiteFeature, { kind: 'hedge' }>; view: ViewId }) {
  const g = useMemo(() => {
    const circles: [number, number, number][] = [];
    const rnd = seeded(47);
    for (let i = 1; i < f.pts.length; i++) {
      const [ax, az] = f.pts[i - 1];
      const [bx, bz] = f.pts[i];
      const L = Math.hypot(bx - ax, bz - az);
      for (let d = 0; d < L; d += f.width * 0.5) {
        circles.push([ax + ((bx - ax) * d) / L + (rnd() - 0.5) * 300, az + ((bz - az) * d) / L, f.width * (0.45 + rnd() * 0.15)]);
      }
    }
    return unionCircles(circles);
  }, [f]);
  if (view === 'side') {
    const xs = f.pts.map((p) => p[0]);
    const x0 = Math.min(...xs) - f.width / 2;
    const x1 = Math.max(...xs) + f.width / 2;
    return <Path path={rectP(make(), x0, -f.h, x1, 0, 600)} color="#2f4422" />;
  }
  return (
    <Group>
      <Group transform={[{ translateX: 300 }, { translateY: 350 }]}>
        <Path path={g} color="#000000" opacity={0.3} />
      </Group>
      <Path path={g}>
        <LinearGradient start={vec(-10000, -10000)} end={vec(10000, 10000)} colors={['#4d6a37', '#2c4320']} />
      </Path>
      <Path path={g} style="stroke" strokeWidth={50} color="#152110" opacity={0.6} />
    </Group>
  );
}

function Bench({ f, view }: { f: Extract<SiteFeature, { kind: 'bench' }>; view: ViewId }) {
  const [x, z] = f.c;
  if (view === 'side') {
    // Seen end-on (art pass 2026-10-10 — it was a plank floating in the air):
    // a park bench of the usual class, seat 450 mm up and 450 deep, its back
    // raked to 820 mm, on a cast end frame (front leg, rear leg rising into
    // the back support, armrest); the slats cut across, facing +x.
    const frame = Skia.PathBuilder.Make();
    frame.addPath(polyPath([[x + 170, 0], [x + 215, 0], [x + 235, -450], [x + 195, -450]]));
    frame.addPath(polyPath([[x - 215, 0], [x - 170, 0], [x - 200, -450], [x - 270, -830], [x - 305, -825], [x - 245, -450]]));
    frame.addPath(polyPath([[x - 240, -430], [x + 240, -430], [x + 240, -395], [x - 235, -395]]));
    frame.addPath(polyPath([[x - 225, -640], [x + 220, -630], [x + 225, -605], [x + 215, -440], [x + 190, -440], [x + 195, -605], [x - 220, -612]]));
    const slats = make();
    for (let k = 0; k < 4; k++) rectP(slats, x - 230 + k * 120, -470, x - 230 + k * 120 + 95, -432, 8);
    for (let k = 0; k < 3; k++) {
      const t = 0.2 + k * 0.3;
      const cx = x - 215 - t * 70;
      const cy = -480 - t * 340;
      slats.addPath(polyPath([[cx - 22, cy - 45], [cx + 14, cy - 50], [cx + 26, cy + 45], [cx - 10, cy + 50]]));
    }
    return (
      <Group>
        <Path path={frame.build()} color="#2b2d31" />
        <Path path={frame.build()} style="stroke" strokeWidth={10} color={INK} opacity={0.7} />
        <Path path={slats}>
          <LinearGradient start={vec(x - 250, -850)} end={vec(x + 250, -400)} colors={['#a57b4e', '#6e4d2d']} />
        </Path>
        <Path path={slats} style="stroke" strokeWidth={8} color={INK} opacity={0.7} />
      </Group>
    );
  }
  const slats = make();
  for (let k = 0; k < 4; k++) rectP(slats, x - 250 + k * 130, z - f.len / 2, x - 250 + k * 130 + 100, z + f.len / 2, 20);
  return (
    <Group>
      <Path path={slats}>
        <LinearGradient start={vec(x - 250, z)} end={vec(x + 250, z)} colors={['#a57b4e', '#6e4d2d']} />
      </Path>
      <Path path={slats} style="stroke" strokeWidth={18} color={INK} opacity={0.7} />
    </Group>
  );
}

function Cone({ c, view }: { c: XZ; view: ViewId }) {
  const [x, z] = c;
  if (view === 'side') {
    // A 700 mm traffic cone (art pass 2026-10-10): the square base 360 mm
    // across, the tapered body to a rounded tip, two reflective collars.
    const body = polyPath([[x - 140, -40], [x - 34, -680], [x - 20, -700], [x + 20, -700], [x + 34, -680], [x + 140, -40]]);
    const collars = Skia.PathBuilder.Make();
    collars.addPath(polyPath([[x - 110, -290], [x - 82, -460], [x + 82, -460], [x + 110, -290]]));
    collars.addPath(polyPath([[x - 66, -540], [x - 54, -610], [x + 54, -610], [x + 66, -540]]));
    return (
      <Group>
        <Path path={rectP(make(), x - 180, -40, x + 180, 0, 6)} color="#2a2a2a" />
        <Path path={body}>
          <LinearGradient start={vec(x - 140, 0)} end={vec(x + 140, 0)} colors={['#ffb070', '#f07a2c', '#b8501a']} />
        </Path>
        <Path path={collars.build()}>
          <LinearGradient start={vec(x - 110, 0)} end={vec(x + 110, 0)} colors={['#ffffff', '#e4e2dc', '#a9a7a2']} />
        </Path>
        <Path path={body} style="stroke" strokeWidth={8} color={INK} opacity={0.6} />
      </Group>
    );
  }
  return (
    <Group>
      <Path path={rectP(make(), x - 210, z - 210, x + 210, z + 210, 30)} color="#2a2a2a" />
      <Circle cx={x} cy={z} r={170}>
        <RadialGradient c={vec(x - 60, z - 60)} r={240} colors={['#ffb070', '#e0661c']} />
      </Circle>
      <Circle cx={x} cy={z} r={100} style="stroke" strokeWidth={40} color="#eceae4" />
      <Circle cx={x} cy={z} r={40} color="#9a3d0e" />
    </Group>
  );
}

function Barrier({ f, view }: { f: Extract<SiteFeature, { kind: 'barrier' }>; view: ViewId }) {
  if (view === 'side') {
    return (
      <Group>
        <Path path={rectP(make(), f.x - 60, -1000, f.x + 60, 0)} color="#c9ccd2" />
        <Path path={rectP(make(), f.x - 140, -1000, f.x + 140, -860)} color="#d6453a" />
      </Group>
    );
  }
  const seg = make();
  const white = make();
  for (let z = f.z0; z < f.z1; z += 2000) {
    rectP(seg, f.x - 120, z + 100, f.x + 120, z + 1900, 40);
    for (let k = 0; k < 3; k++) rectP(white, f.x - 120, z + 400 + k * 500, f.x + 120, z + 650 + k * 500);
  }
  return (
    <Group>
      <Path path={seg} color="#d6453a" />
      <Path path={white} color="#eceae4" />
      <Path path={seg} style="stroke" strokeWidth={25} color={INK} opacity={0.7} />
    </Group>
  );
}

/** A car from above (heading: deg in plan from +x toward +z), 4.4 × 1.8 m. */
function Car({ c, heading, view, bus = false }: { c: XZ; heading: number; view: ViewId; bus?: boolean }) {
  const [x, z] = c;
  const L = bus ? 12000 : 4400;
  const W = bus ? 2550 : 1800;
  if (view === 'side') {
    const H = bus ? 3100 : 1450;
    const body = make();
    rectP(body, x - L / 2, -H * 0.62, x + L / 2, -260, 220);
    const cab = make();
    if (bus) rectP(cab, x - L / 2 + 200, -H, x + L / 2 - 200, -H * 0.6, 260);
    else {
      cab.moveTo(x - L * 0.28, -H * 0.6);
      cab.lineTo(x - L * 0.16, -H);
      cab.lineTo(x + L * 0.14, -H);
      cab.lineTo(x + L * 0.3, -H * 0.6);
      cab.close();
    }
    return (
      <Group opacity={0.92}>
        <Path path={cab}>
          <LinearGradient start={vec(0, -H)} end={vec(0, -H * 0.6)} colors={['#7d93a8', '#3c4c5c']} />
        </Path>
        <Path path={body}>
          <LinearGradient start={vec(0, -H * 0.62)} end={vec(0, -260)} colors={bus ? ['#e0c25a', '#a68a2c'] : ['#8b98a8', '#4b5562']} />
        </Path>
        <Circle cx={x - L * 0.32} cy={-330} r={330} color="#1a1b1e" />
        <Circle cx={x + L * 0.32} cy={-330} r={330} color="#1a1b1e" />
      </Group>
    );
  }
  const body = make();
  rectP(body, -L / 2, -W / 2, L / 2, W / 2, bus ? 300 : 520);
  const glass = make();
  if (bus) {
    rectP(glass, L / 2 - 900, -W / 2 + 180, L / 2 - 200, W / 2 - 180, 160);
  } else {
    glass.moveTo(L * 0.12, -W / 2 + 200);
    glass.lineTo(L * 0.3, -W / 2 + 260);
    glass.lineTo(L * 0.3, W / 2 - 260);
    glass.lineTo(L * 0.12, W / 2 - 200);
    glass.close();
    glass.moveTo(-L * 0.24, -W / 2 + 230);
    glass.lineTo(-L * 0.34, -W / 2 + 280);
    glass.lineTo(-L * 0.34, W / 2 - 280);
    glass.lineTo(-L * 0.24, W / 2 - 230);
    glass.close();
  }
  const roof = make();
  if (bus) for (let k = 0; k < 3; k++) rectP(roof, -L / 2 + 1500 + k * 3500, -500, -L / 2 + 2500 + k * 3500, 500, 120);
  else rectP(roof, -L * 0.22, -W / 2 + 260, L * 0.11, W / 2 - 260, 260);
  return (
    <Group transform={[{ translateX: x }, { translateY: z }, { rotate: heading * DEG }]}>
      <Group transform={[{ translateX: 200 }, { translateY: 240 }]}>
        <Path path={body} color="#000000" opacity={0.35} />
      </Group>
      <Path path={body}>
        <LinearGradient start={vec(-L / 2, -W / 2)} end={vec(L / 2, W / 2)} colors={bus ? ['#efd06a', '#b2932f'] : ['#9aa6b5', '#56616e']} />
      </Path>
      <Path path={roof} color={bus ? '#d9dade' : '#6f7b89'} opacity={0.9} />
      <Path path={glass}>
        <LinearGradient start={vec(0, -W / 2)} end={vec(0, W / 2)} colors={['#a8c2da', '#3b5470']} />
      </Path>
      <Path path={body} style="stroke" strokeWidth={50} color={INK} />
    </Group>
  );
}

/** A bird from above or the side, drawn about `span` mm across (larger than life). */
function Bird({ c, h, heading, view, span = 1100, calling = false }: { c: XZ; h: number; heading: number; view: ViewId; span?: number; calling?: boolean }) {
  const s = span / 1000;
  const wing = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    // From above: body along +x (head forward), wings out to ±z.
    p.moveTo(420, 0);
    p.quadTo(300, -90, 120, -110);
    p.quadTo(-80, -500, -200, -520);
    p.quadTo(-160, -200, -260, -90);
    p.lineTo(-480, -150);
    p.lineTo(-420, 0);
    p.lineTo(-480, 150);
    p.lineTo(-260, 90);
    p.quadTo(-160, 200, -200, 520);
    p.quadTo(-80, 500, 120, 110);
    p.quadTo(300, 90, 420, 0);
    p.close();
    return p.build();
  }, []);
  const perched = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    // From the side: a perched songbird facing −u (toward the listener at the left).
    p.moveTo(-430, -200);
    p.quadTo(-360, -330, -230, -300);
    p.quadTo(-80, -260, 120, -170);
    p.lineTo(480, -60);
    p.lineTo(170, -30);
    p.quadTo(40, 120, -160, 60);
    p.quadTo(-330, 0, -380, -120);
    p.close();
    return p.build();
  }, []);
  const [x, z] = c;
  if (view === 'side') {
    return (
      <Group transform={[{ translateX: x }, { translateY: -h }, { scale: s }]}>
        <Path path={perched}>
          <LinearGradient start={vec(-400, -300)} end={vec(400, 100)} colors={['#c98a4a', '#6b4424']} />
        </Path>
        <Circle cx={-300} cy={-230} r={28} color="#0d0d0d" />
        <Path path={polyPath([[-430, -215], [-560, -195], [-430, -175]])} color="#e3b04a" />
        <Path path={perched} style="stroke" strokeWidth={22} color={INK} />
        {calling ? <Path path={(() => { const p = Skia.PathBuilder.Make(); for (const r of [260, 420]) { p.addArc(Skia.XYWHRect(-560 - r, -230 - r, 2 * r, 2 * r), 150, 60); } return p.build(); })()} style="stroke" strokeWidth={40} strokeCap="round" color="#ffc64d" opacity={0.9} /> : null}
      </Group>
    );
  }
  return (
    <Group transform={[{ translateX: x }, { translateY: z }, { rotate: heading * DEG }, { scale: s }]}>
      <Group transform={[{ translateX: 60 }, { translateY: 80 }]}>
        <Path path={wing} color="#000000" opacity={0.35} />
      </Group>
      <Path path={wing}>
        <LinearGradient start={vec(-300, -400)} end={vec(300, 400)} colors={['#d39a5c', '#7a4f2b']} />
      </Path>
      <Circle cx={330} cy={0} r={70} color="#5a3b20" />
      <Path path={wing} style="stroke" strokeWidth={24} color={INK} />
      {calling ? (
        <Group>
          <Circle cx={0} cy={0} r={720} style="stroke" strokeWidth={46} color="#ffc64d" opacity={0.8}>
            <DashPathEffect intervals={[120, 120]} />
          </Circle>
        </Group>
      ) : null}
    </Group>
  );
}

function Flock({ f, view }: { f: Extract<SiteFeature, { kind: 'flock' }>; view: ViewId }) {
  const offs: XZ[] = [[0, 0], [-1600, -1300], [-1600, 1300], [-3100, -2500], [-3000, 2600], [-4500, -900], [-4300, 1500]];
  const rot = (o: XZ): XZ => {
    const a = f.heading * DEG;
    return [f.c[0] + o[0] * Math.cos(a) - o[1] * Math.sin(a), f.c[1] + o[0] * Math.sin(a) + o[1] * Math.cos(a)];
  };
  if (view === 'side') return <Bird c={f.c} h={f.h} heading={0} view="side" span={1300} />;
  return (
    <Group>
      {offs.map((o, i) => (
        <Bird key={i} c={rot(o)} h={f.h} heading={f.heading} view="top" span={1300} />
      ))}
    </Group>
  );
}

function Bison({ f, view }: { f: Extract<SiteFeature, { kind: 'bison' }>; view: ViewId }) {
  const [x, z] = f.c;
  if (view === 'side') {
    const body = Skia.PathBuilder.Make();
    body.moveTo(x - 1500, -900);
    body.quadTo(x - 1300, -1950, x - 200, -1900);
    body.quadTo(x + 700, -1700, x + 1300, -1100);
    body.lineTo(x + 1250, -500);
    body.lineTo(x - 1450, -500);
    body.close();
    const head = Skia.PathBuilder.Make();
    head.addOval(Skia.XYWHRect(x - 2050, -1500, 800, 750), false, 1);
    const legs = make();
    for (const lx of [x - 1100, x - 700, x + 600, x + 950]) rectP(legs, lx - 110, -560, lx + 110, 0, 40);
    return (
      <Group>
        <Path path={legs} color="#2a1d12" />
        <Path path={body.build()}>
          <LinearGradient start={vec(x - 1500, -1900)} end={vec(x + 1300, -500)} colors={['#7a5232', '#3d2716']} />
        </Path>
        <Path path={head.build()} color="#3a2414" />
        <Path path={body.build()} style="stroke" strokeWidth={40} color={INK} />
      </Group>
    );
  }
  const body = Skia.PathBuilder.Make();
  body.addOval(Skia.XYWHRect(-1500, -650, 3000, 1300), false, 1);
  const hump = Skia.PathBuilder.Make();
  hump.addOval(Skia.XYWHRect(-900, -620, 1300, 1240), false, 1);
  const head = Skia.PathBuilder.Make();
  head.addOval(Skia.XYWHRect(-2150, -380, 800, 760), false, 1);
  return (
    <Group transform={[{ translateX: x }, { translateY: z }, { rotate: (f.heading + 180) * DEG }]}>
      <Group transform={[{ translateX: 250 }, { translateY: 280 }]}>
        <Path path={body.build()} color="#000000" opacity={0.35} />
      </Group>
      <Path path={body.build()}>
        <RadialGradient c={vec(-500, -300)} r={1900} colors={['#8a6040', '#4a301c']} />
      </Path>
      <Path path={hump.build()} color="#3e2717" opacity={0.85} />
      <Path path={head.build()} color="#2f1d10" />
      <Path path={body.build()} style="stroke" strokeWidth={40} color={INK} />
    </Group>
  );
}

function Ring({ f, view }: { f: Extract<SiteFeature, { kind: 'ring' }>; view: ViewId }) {
  if (view === 'side') {
    return (
      <Group>
        <Path path={rectP(make(), f.c[0] - f.r, -200, f.c[0] + f.r, 0)} color={RING} opacity={0.12} />
        <Path path={polyPath([[f.c[0] - f.r, -4200], [f.c[0] - f.r, 0]], false)} style="stroke" strokeWidth={120} color={RING} opacity={0.85}>
          <DashPathEffect intervals={[500, 350]} />
        </Path>
      </Group>
    );
  }
  return (
    <Group>
      <Circle cx={f.c[0]} cy={f.c[1]} r={f.r} color={RING} opacity={0.07} />
      <Circle cx={f.c[0]} cy={f.c[1]} r={f.r} style="stroke" strokeWidth={160} color={RING} opacity={0.85}>
        <DashPathEffect intervals={[900, 600]} />
      </Circle>
    </Group>
  );
}

/** (figure V2) the cast member for the k-th person of a site: five different people, in the site's order. */
export const sitePersonWho = (k: number) => castFor(`site.public${((k % 5) + 5) % 5}` as RoleKey);

function Person({ f, view, v2 = false, k = 0, far = 1, who }: { f: Extract<SiteFeature, { kind: 'person' }>; view: ViewId; /** the new look (figure V2, wave 3 set 3b): a cast member, opaque, receding with distance */ v2?: boolean; /** (v2) the person's place among the site's people */ k?: number; /** (v2) the site's distance fade, drawn as an opaque recede */ far?: number; /** (v2) a given cast member in place of the k-th */ who?: ReturnType<typeof castFor> }) {
  const [x, z] = f.c;
  const dim = f.role === 'public' ? 0.75 : 0.95;
  if (v2) {
    // a passer-by at rest: the approved standing person, hands at the sides; from above the arms hang
    // under the shoulders (the approved standing look), turned to the person's heading
    const person = who ?? sitePersonWho(k);
    if (view === 'side') {
      const pose = operatorSide(x, 0, Math.cos(f.heading * DEG) >= 0 ? 1 : -1);
      return (
        <Group layer={recedeV2(dim * far) as never}>
          <PersonSideV2 pose={pose} who={person} opts={{ rest: 'restSide' }} />
        </Group>
      );
    }
    const pose = operatorTop(x, z, 1);
    return (
      <Group transform={[{ translateX: x }, { translateY: z }, { rotate: f.heading * DEG }, { translateX: -x }, { translateY: -z }]} layer={recedeV2(dim) as never}>
        {/* (review 2026-11-24: the head over the neck, not at the egg's front edge with the face poking out) */}
        <StandingTopV2 pose={pose} who={person} />
      </Group>
    );
  }
  if (view === 'side') {
    const pose = operatorSide(x, 0, Math.cos(f.heading * DEG) >= 0 ? 1 : -1);
    return (
      <Group layer={<Paint opacity={dim} />}>
        <PlayerBehind pose={pose} />
        <PlayerInFront pose={pose} />
      </Group>
    );
  }
  const pose = operatorTop(x, z, 1);
  return (
    <Group transform={[{ translateX: x }, { translateY: z }, { rotate: f.heading * DEG }, { translateX: -x }, { translateY: -z }]} layer={<Paint opacity={dim} />}>
      <PlayerBehind pose={pose} />
      <PlayerInFront pose={pose} />
    </Group>
  );
}

function Ground({ f, view, seed, gaps = [] }: { f: Extract<SiteFeature, { kind: 'ground' }>; view: ViewId; seed: number; gaps?: readonly (readonly [number, number])[] }) {
  const tex = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    const rnd = seeded(seed);
    const area = ((f.x1 - f.x0) * (f.z1 - f.z0)) / 1e6;
    if (f.ground === 'paving') {
      for (let x = f.x0; x < f.x1; x += 1200) {
        p.moveTo(x, f.z0);
        p.lineTo(x, f.z1);
      }
      for (let z = f.z0; z < f.z1; z += 1200) {
        p.moveTo(f.x0, z);
        p.lineTo(f.x1, z);
      }
      return p.build();
    }
    const n = Math.min(900, Math.floor(area * (f.ground === 'forest' ? 0.9 : 1.2)));
    for (let k = 0; k < n; k++) {
      const x = f.x0 + rnd() * (f.x1 - f.x0);
      const z = f.z0 + rnd() * (f.z1 - f.z0);
      if (f.ground === 'forest') p.addOval(Skia.XYWHRect(x, z, 180 + rnd() * 160, 90 + rnd() * 80), false, 1);
      else {
        p.moveTo(x, z);
        p.lineTo(x + 120 + rnd() * 120, z - 160 - rnd() * 120);
      }
    }
    return p.build();
  }, [f, seed]);
  const c = GROUND[f.ground];
  if (view === 'side') {
    const soil = rectP(make(), f.x0, 0, f.x1, 1400);
    const top = Skia.PathBuilder.Make();
    const rnd = seeded(seed + 5);
    if (f.ground === 'forest' || f.ground === 'meadow' || f.ground === 'lawn') {
      for (let x = f.x0; x < f.x1; x += 110) {
        // No grass on a path the section cuts (its surface is drawn there).
        if (gaps.some(([a, b]) => x > a - 40 && x < b + 10)) continue;
        top.moveTo(x, 0);
        top.lineTo(x + 30, -(f.ground === 'lawn' ? 60 : 120) - rnd() * (f.ground === 'meadow' ? 260 : 90));
      }
    }
    return (
      <Group>
        <Path path={soil}>
          <LinearGradient start={vec(0, 0)} end={vec(0, 1400)} colors={f.ground === 'paving' || f.ground === 'asphalt' ? ['#3c3b38', '#222220'] : ['#2f2a20', '#17150f']} />
        </Path>
        <Path path={top.build()} style="stroke" strokeWidth={26} strokeCap="round" color={c[0]} opacity={0.95} />
      </Group>
    );
  }
  return (
    <Group>
      <Path path={rectP(make(), f.x0, f.z0, f.x1, f.z1)}>
        <LinearGradient start={vec(f.x0, f.z0)} end={vec(f.x1, f.z1)} colors={[c[0], c[1]]} />
      </Path>
      {f.ground === 'paving' ? (
        <Path path={tex} style="stroke" strokeWidth={40} color="#2f2e2b" opacity={0.6} />
      ) : f.ground === 'forest' ? (
        <Path path={tex} color="#5c4a2c" opacity={0.35} />
      ) : (
        <Path path={tex} style="stroke" strokeWidth={34} strokeCap="round" color="#5f7a42" opacity={0.4} />
      )}
    </Group>
  );
}

/** Draw order: ground, water and paths, built things, people and animals, trees over all (plan). */
const ORDER: Readonly<Record<SiteFeature['kind'], number>> = {
  ground: 0,
  ring: 1,
  stream: 2,
  sidewalk: 2,
  road: 2,
  path: 3,
  cafe: 4,
  building: 4,
  hedge: 5,
  bench: 5,
  cone: 6,
  barrier: 6,
  car: 7,
  bus: 7,
  person: 8,
  bison: 8,
  tree: 9,
  bird: 10,
  flock: 10,
};

export function SiteArt({ site, view, hide = [], v2 = false }: { site: FieldSite; view: ViewId; hide?: readonly SiteFeature['kind'][]; /** the new look (figure V2, wave 3 set 3b): the site's people are the cast's — a lesson opts in */ v2?: boolean }): ReactElement {
  // (v2) each person's place among the site's people (its cast member)
  const personK = useMemo(() => {
    const m = new Map<number, number>();
    let k = 0;
    site.features.forEach((f, i) => {
      if (f.kind === 'person') m.set(i, k++);
    });
    return m;
  }, [site]);
  const items = useMemo(() => {
    const list = site.features.map((f, i) => ({ f, i })).filter(({ f }) => !hide.includes(f.kind));
    // Elevation: far (large |z|) features first and dimmer; trees after the ground but before people.
    return list.sort((a, b) => (view === 'side' ? sideRank(a.f) - sideRank(b.f) : ORDER[a.f.kind] - ORDER[b.f.kind]));
  }, [site, view, hide]);
  const z0 = site.box.z0;
  const z1 = site.box.z1;
  const gaps = useMemo(() => (view === 'side' ? site.features.flatMap((f) => (f.kind === 'path' && !hide.includes('path') ? [pathSpan(f)] : [])) : []), [site, view, hide]);
  return (
    <Group>
      {items.map(({ f, i }) => {
        const key = `${f.kind}${i}`;
        switch (f.kind) {
          case 'ground':
            return <Ground key={key} f={f} view={view} seed={i * 13 + 1} gaps={gaps} />;
          case 'tree':
            return (
              <Group key={key} opacity={view === 'side' ? farDim(f.c[1]) : 1}>
                <Tree f={f} view={view} seed={i * 7 + 2} />
              </Group>
            );
          case 'stream':
            return <Stream key={key} f={f} view={view} />;
          case 'path':
            return <PathBand key={key} f={f} view={view} />;
          case 'road':
            return <Road key={key} f={f} view={view} z0={z0} z1={z1} />;
          case 'sidewalk':
            return <Sidewalk key={key} f={f} view={view} z0={z0} z1={z1} />;
          case 'building':
            return <Building key={key} f={f} view={view} />;
          case 'cafe':
            return <Cafe key={key} f={f} view={view} />;
          case 'hedge':
            return <Hedge key={key} f={f} view={view} />;
          case 'bench':
            return <Bench key={key} f={f} view={view} />;
          case 'cone':
            return <Cone key={key} c={f.c} view={view} />;
          case 'barrier':
            return <Barrier key={key} f={f} view={view} />;
          case 'person':
            return (
              v2 ? (
                <Person key={key} f={f} view={view} v2 k={personK.get(i) ?? 0} far={view === 'side' ? farDim(f.c[1]) : 1} />
              ) : (
                <Group key={key} opacity={view === 'side' ? farDim(f.c[1]) : 1}>
                  <Person f={f} view={view} />
                </Group>
              )
            );
          case 'car':
            return <Car key={key} c={f.c} heading={f.heading} view={view} />;
          case 'bus':
            return <Car key={key} c={f.c} heading={f.heading} view={view} bus />;
          case 'bird':
            return <Bird key={key} c={f.c} h={f.h} heading={f.heading} view={view} calling={f.calling} />;
          case 'flock':
            return <Flock key={key} f={f} view={view} />;
          case 'bison':
            return <Bison key={key} f={f} view={view} />;
          case 'ring':
            return <Ring key={key} f={f} view={view} />;
        }
        return null;
      })}
    </Group>
  );
}

/** Elevation: the ground first, then far things before near ones. */
function sideRank(f: SiteFeature): number {
  if (f.kind === 'ground') return -1e9;
  if (f.kind === 'ring') return -1e8;
  const z = 'c' in f ? Math.abs(f.c[1]) : 0;
  const base = f.kind === 'tree' ? 0 : f.kind === 'bird' || f.kind === 'flock' ? 2e6 : 1e6;
  return base - z;
}
/** Elevation: far things a little dimmer (depth). */
function farDim(z: number): number {
  return Math.max(0.55, 1 - Math.abs(z) / 40000);
}

/** One drawn bird / car, for a page's own scene (a moving source on the path tool). */
export { Bird as SiteBird, Car as SiteCar, Person as SitePerson, Flock as SiteFlock };
