/**
 * THE VENUE PLAN, drawn (frame P → the engine's top view in mm: planUV).
 * Built once by group 2 (lab7-g5); every Lab 7 sports lesson draws its plans
 * with it. Static Skia elements, lit from the upper left; one meaning per
 * style (field_diamond/GEOMETRY_PROPOSAL.md §1):
 *
 *   playing area   the surface itself — mown grass, a diamond's infield, a
 *                  hardwood court, ice, a mock floor — with its white lines
 *   keep clear     red diagonal hatching (run-off, free zone, perimeter, the
 *                  practice offset, foul territory)
 *   routes         dashed lines (medical red, the rest pale), never stood in
 *   approved       a green solid outline box: where a mic or operator may be
 *   barriers       a solid wall line (a backstop screen, boards and glass)
 *   cameras        the camera body and its frame cone
 *   crowd / PA     stands as stepped rows; a PA loudspeaker from above
 *   targets        an amber ring; marks a white cross in a ring
 *   badges         a small diamond on the fixture (no attaching / approval
 *                  only / no hardware / live ball)
 *
 * Marks keep their on-screen weight at any zoom (`px` = mm per screen pixel).
 * The mic glyphs (PlanMic) are the real drawings (the short shotgun in its
 * shock mount, a small condenser, a boundary plate, the dish) drawn at a
 * fixed screen size on the plan — a mark, not to scale; the close-up insets
 * draw them to scale.
 */
import { useMemo, type ReactNode } from 'react';
import { Circle, DashPathEffect, Group, LinearGradient, Path, Skia, vec } from '@shopify/react-native-skia';
import { MikingMicArt } from '../../../../../../features/lab/micDrawings';
import { ShotgunArt } from '../fieldmics/FieldMicArt';
import { standing, topPose } from '../foley/performer.ts';
// (figure V2, wave 7 of D78: the dish operator is a cast member from above: the right hand round the pistol grip)
import { PlayerTopV2, topPlayerOfPose } from '../figureV2/elsewhereTop';
import { castFor } from '../figureV2/cast';
import { v3 } from '../foley/frameF.ts';
import { shotgunLobe } from '../../../engine/physics/shotgun.ts';
import { gain } from '../../../engine/physics/polar.ts';
import type { StaticLabel } from '../../../engine/scene/StaticLabels';
import { COVERAGE_WORDS, DEG, degOf, dirFromDeg, planUV, type CoverageZone, type P2, type TurnArc, type VenueScene } from './venuePlan.ts';
// Lab 7b group 3 (lab7-g6): the new surfaces, the plan silhouettes, the stereo pairs and the hydrophone.
import { G3MicGlyph, SURFACE_G3, TokensArt, isG3Kind, type G3MicKind } from './ArenaArt';

type SkPath = ReturnType<typeof Skia.Path.Make>;
const make = (): SkPath => Skia.Path.Make();
export const AMBER = '#ffc64d';
export const BLUE = '#8fbcff';
export const GREEN = '#5bff85';
export const RED = '#ff6b5e';
const WHITE = '#eef1f5';

const uv = planUV;
function polyPath(pts: readonly P2[], close = true): SkPath {
  const p = Skia.PathBuilder.Make();
  pts.forEach((q, i) => {
    const o = uv(q);
    if (i === 0) p.moveTo(o.u, o.v);
    else p.lineTo(o.u, o.v);
  });
  if (close && pts.length > 2) p.close();
  return p.build();
}
function bounds(pts: readonly P2[]): { u0: number; u1: number; v0: number; v1: number } {
  let u0 = Infinity;
  let u1 = -Infinity;
  let v0 = Infinity;
  let v1 = -Infinity;
  for (const q of pts) {
    const o = uv(q);
    u0 = Math.min(u0, o.u);
    u1 = Math.max(u1, o.u);
    v0 = Math.min(v0, o.v);
    v1 = Math.max(v1, o.v);
  }
  return { u0, u1, v0, v1 };
}
/** Diagonal hatching over a box, `gap` mm apart. */
function hatch(b: { u0: number; u1: number; v0: number; v1: number }, gap: number): SkPath {
  const p = Skia.PathBuilder.Make();
  const h = b.v1 - b.v0;
  for (let u = b.u0 - h; u < b.u1; u += gap) {
    p.moveTo(u, b.v1);
    p.lineTo(u + h, b.v0);
  }
  return p.build();
}

/* ── the ground and the surface ── */

const SURFACE: Record<VenueScene['surface'], { around: [string, string]; play: [string, string]; stripe?: string }> = {
  grass: { around: ['#2a3524', '#1d2619'], play: ['#3f6b35', '#2f5527'], stripe: '#4a7a3f' },
  diamond: { around: ['#2a3524', '#1d2619'], play: ['#3f6b35', '#2f5527'], stripe: '#4a7a3f' },
  court: { around: ['#3a3b40', '#2a2b30'], play: ['#b07a45', '#8c5a2e'] },
  ice: { around: ['#2b2e36', '#1f2228'], play: ['#e9f1f7', '#c9d8e4'] },
  mock: { around: ['#3b3a37', '#2c2b29'], play: ['#55524c', '#47443f'] },
  ...SURFACE_G3,
};

function Surface({ scene, px }: { scene: VenueScene; px: number }) {
  // A practice scene laid out on a real ground (scene.setting): that ground's
  // surface fills the setting, and the practice area is not filled apart from it.
  const kind = scene.setting?.surface ?? scene.surface;
  const s = SURFACE[kind];
  const g = useMemo(() => {
    const fr = scene.frame;
    const around = Skia.PathBuilder.Make();
    around.addRect(Skia.XYWHRect(fr.x0 * 1000 - 50000, -fr.y1 * 1000 - 50000, (fr.x1 - fr.x0) * 1000 + 100000, (fr.y1 - fr.y0) * 1000 + 100000));
    const play = polyPath(scene.setting?.poly ?? scene.play);
    const b = bounds(scene.setting?.poly ?? scene.play);
    // Mowing stripes (grass) or boards (a court): bands across x.
    const stripes = Skia.PathBuilder.Make();
    if (kind === 'grass' || kind === 'diamond') {
      // Bands across x, 5 m from the left edge by default; a football field is
      // mown on its 5-yard lines (scene.mowing), so the bands meet the lines.
      const mw = (scene.mowing?.w ?? 5) * 1000;
      const m0 = scene.mowing ? scene.mowing.x0 * 1000 : b.u0;
      const first = m0 - Math.ceil((m0 - b.u0) / mw) * mw;
      for (let u = first, k = Math.round((first - m0) / mw); u < b.u1; u += mw, k++) if (((k % 2) + 2) % 2 === 0) stripes.addRect(Skia.XYWHRect(u, b.v0, mw, b.v1 - b.v0));
    } else if (kind === 'court') {
      for (let v = b.v0; v < b.v1; v += 600) {
        stripes.moveTo(b.u0, v);
        stripes.lineTo(b.u1, v);
      }
    }
    // A diamond's infield dirt round the bases.
    const dirt = Skia.PathBuilder.Make();
    if (scene.surface === 'diamond') {
      // The base square (markings[0]): the dirt round it, the infield grass inside it.
      // The infield dirt: an arc about the pitcher's plate (baseball: 95 ft
      // from a plate 60 ft 6 in out; softball: 60 ft from a plate 43 ft out),
      // the infield grass inside the base paths, the mound (Ø 18 ft) and the
      // circle round home plate (Ø 26 ft) — baseball; softball's circle is a
      // marking, its infield all dirt.
      const sq = scene.markings[0]?.pts ?? [];
      const grass = Skia.PathBuilder.Make();
      const mound = Skia.PathBuilder.Make();
      if (sq.length === 4) {
        const path = Math.hypot(sq[1].x - sq[0].x, sq[1].y - sq[0].y);
        const ball = scene.id === 'baseball';
        const plate = { x: sq[0].x, y: sq[0].y + path * (ball ? 60.5 / 90 : 43 / 60) };
        const o = uv(plate);
        dirt.addCircle(o.u, o.v, path * (ball ? 95 / 90 : 1) * 1000);
        const c = { x: (sq[0].x + sq[2].x) / 2, y: (sq[0].y + sq[2].y) / 2 };
        // A softball infield is usually all dirt; a baseball infield keeps its grass.
        if (ball) {
          grass.addPath(polyPath(sq.map((q) => ({ x: c.x + (q.x - c.x) * 0.84, y: c.y + (q.y - c.y) * 0.84 }))));
          const h = uv(sq[0]);
          mound.addCircle(h.u, h.v, 13 * 0.3048 * 1000);
          mound.addCircle(o.u, o.v, 9 * 0.3048 * 1000);
        }
      }
      return { around: around.build(), play, stripes: stripes.build(), dirt: dirt.build(), grass: grass.build(), mound: mound.build(), b };
    }
    return { around: around.build(), play, stripes: stripes.build(), dirt: dirt.build(), grass: make(), mound: make(), b };
  }, [scene]);
  return (
    <Group>
      <Path path={g.around}>
        <LinearGradient start={vec(g.b.u0, g.b.v0)} end={vec(g.b.u1, g.b.v1)} colors={s.around} />
      </Path>
      <Path path={g.play}>
        <LinearGradient start={vec(g.b.u0, g.b.v0)} end={vec(g.b.u1, g.b.v1)} colors={s.play} />
      </Path>
      <Group clip={g.play}>
        {s.stripe ? <Path path={g.stripes} color={s.stripe} opacity={0.35} /> : <Path path={g.stripes} style="stroke" strokeWidth={Math.max(20, 0.6 * px)} color="#5a3a1c" opacity={0.35} />}
      </Group>
      <ZonesArt scene={scene} />
      {scene.surface === 'diamond' ? (
        <Group clip={g.play}>
          <Path path={g.dirt}>
            <LinearGradient start={vec(g.b.u0, g.b.v0)} end={vec(g.b.u1, g.b.v1)} colors={['#a77c52', '#7d5734']} />
          </Path>
          <Path path={g.grass}>
            <LinearGradient start={vec(g.b.u0, g.b.v0)} end={vec(g.b.u1, g.b.v1)} colors={s.play} />
          </Path>
          <Path path={g.mound}>
            <LinearGradient start={vec(g.b.u0, g.b.v0)} end={vec(g.b.u1, g.b.v1)} colors={['#a77c52', '#7d5734']} />
          </Path>
        </Group>
      ) : null}
      {scene.setting ? null : <Path path={g.play} style="stroke" strokeWidth={1.4 * px} color="#000" opacity={0.45} />}
    </Group>
  );
}

/** Painted areas apart from the field of play: a football end zone — a
 *  deeper turf tone with the classic diagonal stripes (2 yd bands at 45°),
 *  logo-free. */
function ZonesArt({ scene }: { scene: VenueScene }) {
  const g = useMemo(() => {
    const fill = Skia.PathBuilder.Make();
    const stripes = Skia.PathBuilder.Make();
    for (const z of scene.zones ?? []) {
      const p = polyPath(z.pts);
      fill.addPath(p);
      const b = bounds(z.pts);
      const gap = 2 * 914.4;
      const h = b.v1 - b.v0;
      const band = Skia.PathBuilder.Make();
      for (let u = b.u0 - h; u < b.u1; u += 2 * gap) {
        band.moveTo(u, b.v1);
        band.lineTo(u + gap, b.v1);
        band.lineTo(u + gap + h, b.v0);
        band.lineTo(u + h, b.v0);
        band.close();
      }
      stripes.addPath(band.build());
    }
    return { fill: fill.build(), stripes: stripes.build(), b: bounds((scene.zones ?? []).flatMap((z) => z.pts)) };
  }, [scene]);
  if (!scene.zones?.length) return null;
  return (
    <Group>
      <Path path={g.fill}>
        <LinearGradient start={vec(g.b.u0, g.b.v0)} end={vec(g.b.u1, g.b.v1)} colors={['#2f5a3a', '#244a2e']} />
      </Path>
      <Group clip={g.fill}>
        <Path path={g.stripes} color="#3d6e47" opacity={0.75} />
      </Group>
    </Group>
  );
}

/*
 * Field numerals as glyph shapes (a few pixels tall on a phone: never text).
 * Each digit in its own 4 × 6 ft box (x right, y up from the bottom), drawn as
 * a 1 ft stroke on the center line of the block numeral, square-ended.
 */
const DIGIT: Record<string, readonly (readonly [number, number])[][]> = {
  '0': [[[0.5, 0.5], [3.5, 0.5], [3.5, 5.5], [0.5, 5.5], [0.5, 0.5]]],
  '1': [[[1.2, 4.6], [2.4, 5.5], [2.4, 0.5]]],
  '2': [[[0.5, 5.5], [3.5, 5.5], [3.5, 3.0], [0.5, 3.0], [0.5, 0.5], [3.5, 0.5]]],
  '3': [[[0.5, 5.5], [3.5, 5.5], [3.5, 0.5], [0.5, 0.5]], [[1.2, 3.0], [3.5, 3.0]]],
  '4': [[[2.7, 5.5], [0.5, 2.0], [3.6, 2.0]], [[2.7, 5.5], [2.7, 0.5]]],
  '5': [[[3.5, 5.5], [0.5, 5.5], [0.5, 3.2], [3.5, 3.2], [3.5, 0.5], [0.5, 0.5]]],
};
function NumeralsArt({ scene }: { scene: VenueScene }) {
  const g = useMemo(() => {
    const strokes = Skia.PathBuilder.Make();
    const arrows = Skia.PathBuilder.Make();
    const FT_MM = 304.8;
    for (const n of scene.numerals ?? []) {
      // Local frame in feet: X along the yard line's normal (the field's x
      // as read from the nearer sideline), Y up the numeral; the yard line at X = 0.
      const s = n.up;
      const at = (X: number, Y: number) => uv({ x: n.at.x + s * X * 0.3048, y: n.at.y + s * Y * 0.3048 });
      const digits = n.text.split('');
      digits.forEach((d, i) => {
        // 1 ft clear of the yard line in paint; 1.5 ft here, because the plan
        // draws its lines wider than their 4 in so they read at phone size.
        const left = digits.length === 1 ? -2 : i === 0 ? -5.5 : 1.5;
        for (const stroke of DIGIT[d] ?? []) {
          stroke.forEach(([x, y], k) => {
            const o = at(left + x, y);
            if (k === 0) strokes.moveTo(o.u, o.v);
            else strokes.lineTo(o.u, o.v);
          });
        }
      });
      if (n.arrow) {
        // Beside the outer digit on the goal side, near the numerals' top.
        const dir = n.arrow * s;
        const base = 6.0;
        const a = at(dir * base, 4.0);
        const b = at(dir * base, 5.5);
        const tip = at(dir * (base + 2.9), 4.75);
        arrows.moveTo(a.u, a.v);
        arrows.lineTo(tip.u, tip.v);
        arrows.lineTo(b.u, b.v);
        arrows.close();
      }
    }
    return { strokes: strokes.build(), arrows: arrows.build(), w: FT_MM };
  }, [scene]);
  if (!scene.numerals?.length) return null;
  return (
    <Group opacity={0.88}>
      <Path path={g.strokes} style="stroke" strokeWidth={g.w} strokeCap="square" strokeJoin="miter" color={WHITE} />
      <Path path={g.arrows} color={WHITE} />
    </Group>
  );
}

const INK = { white: WHITE, red: '#c43b3b', blue: '#2f5fb3', yellow: '#f2c230', orange: '#e8742c' } as const;
function Markings({ scene, px }: { scene: VenueScene; px: number }) {
  const groups = useMemo(() => {
    // One path per ink, dash and weight: an ice rink's lines default to red, every other surface's to white.
    const fallback: keyof typeof INK = scene.surface === 'ice' ? 'red' : 'white';
    const out = new Map<string, { ink: keyof typeof INK; dashed: boolean; weight: number; tick: boolean; path: SkPath }>();
    for (const m of scene.markings) {
      const ink = m.ink ?? fallback;
      const weight = m.weight ?? 1;
      const key = `${ink}:${m.dashed ? 1 : 0}:${weight}:${m.tick ? 1 : 0}`;
      let g = out.get(key);
      if (!g) {
        g = { ink, dashed: !!m.dashed, weight, tick: !!m.tick, path: make() };
        out.set(key, g);
      }
      if (m.circle) {
        const o = uv(m.circle.c);
        g.path.addCircle(o.u, o.v, m.circle.r * 1000);
      } else if (m.pts.length) g.path.addPath(polyPath(m.pts, !!m.closed));
    }
    return [...out.values()];
  }, [scene]);
  const w = Math.max(90, 1.3 * px);
  return (
    <Group>
      {groups.map((g) => (
        <Path key={`${g.ink}${g.dashed}${g.weight}${g.tick}`} path={g.path} style="stroke" strokeWidth={(g.ink === 'yellow' ? w * 1.6 : g.tick ? w * 0.6 : w) * g.weight} color={INK[g.ink]} opacity={0.88}>
          {g.dashed ? <DashPathEffect intervals={[Math.max(900, 6 * px), Math.max(600, 4 * px)]} /> : null}
        </Path>
      ))}
    </Group>
  );
}

/* ── the layers ── */

function KeepClearArt({ scene, px }: { scene: VenueScene; px: number }) {
  const g = useMemo(
    () =>
      scene.keepClear.map((k) => {
        const area = polyPath(k.poly);
        return { id: k.id, area, lines: hatch(bounds(k.poly), Math.max(1, 10 * px)) };
      }),
    [scene, px],
  );
  return (
    <Group>
      {g.map((k) => (
        <Group key={k.id}>
          <Path path={k.area} color={RED} opacity={0.08} />
          <Group clip={k.area}>
            <Path path={k.lines} style="stroke" strokeWidth={1.3 * px} color={RED} opacity={0.5} />
          </Group>
          <Path path={k.area} style="stroke" strokeWidth={1.2 * px} color={RED} opacity={0.55} />
        </Group>
      ))}
    </Group>
  );
}

const ROUTE_TINT: Record<string, string> = { medical: RED, officials: '#d9dde4', bench: '#d9dde4', crew: '#b9c0cc', exit: GREEN, players: BLUE };
function RoutesArt({ scene, px }: { scene: VenueScene; px: number }) {
  return (
    <Group>
      {scene.routes.map((r) => {
        const p = polyPath(r.pts, false);
        return (
          <Group key={r.id}>
            <Path path={p} style="stroke" strokeWidth={4.5 * px} color="#000" opacity={0.5} strokeCap="round" />
            <Path path={p} style="stroke" strokeWidth={2.4 * px} color={ROUTE_TINT[r.kind] ?? WHITE} strokeCap="round">
              <DashPathEffect intervals={[8 * px, 6 * px]} />
            </Path>
          </Group>
        );
      })}
    </Group>
  );
}

function FootprintsArt({ scene, px, active }: { scene: VenueScene; px: number; active?: string | null }) {
  return (
    <Group>
      {scene.footprints.map((f) => {
        const o = uv({ x: f.rect.x0, y: f.rect.y1 });
        const w = (f.rect.x1 - f.rect.x0) * 1000;
        const h = (f.rect.y1 - f.rect.y0) * 1000;
        const p = Skia.PathBuilder.Make();
        p.addRRect(Skia.RRectXY(Skia.XYWHRect(o.u, o.v, w, h), 2 * px, 2 * px));
        return (
          <Group key={f.id}>
            <Path path={p.build()} color={GREEN} opacity={active === f.id ? 0.18 : 0.08} />
            <Path path={p.build()} style="stroke" strokeWidth={(active === f.id ? 2.4 : 1.6) * px} color={GREEN} opacity={0.85} />
          </Group>
        );
      })}
    </Group>
  );
}

function BarriersArt({ scene, px }: { scene: VenueScene; px: number }) {
  return (
    <Group>
      {scene.barriers.map((b) => {
        const p = polyPath(b.pts, false);
        return (
          <Group key={b.id}>
            <Path path={p} style="stroke" strokeWidth={Math.max(250, 5 * px)} color="#0b0c0f" strokeJoin="round" />
            <Path path={p} style="stroke" strokeWidth={Math.max(140, 2.6 * px)} color="#a9c4d6" opacity={0.9} strokeJoin="round" />
          </Group>
        );
      })}
    </Group>
  );
}

/** A broadcast camera from above at a plan point, facing `dirDeg`, with its frame cone. */
export function CameraArt({ p, dirDeg, halfDeg, reach, px }: { p: P2; dirDeg: number; halfDeg: number; reach: number; px: number }) {
  const o = uv(p);
  const g = useMemo(() => {
    const cone = Skia.PathBuilder.Make();
    const a = dirFromDeg(dirDeg - halfDeg);
    const b = dirFromDeg(dirDeg + halfDeg);
    const A = uv({ x: p.x + a.x * reach, y: p.y + a.y * reach });
    const B = uv({ x: p.x + b.x * reach, y: p.y + b.y * reach });
    cone.moveTo(o.u, o.v);
    cone.lineTo(A.u, A.v);
    cone.lineTo(B.u, B.v);
    cone.close();
    return { cone: cone.build() };
  }, [p.x, p.y, dirDeg, halfDeg, reach]); // eslint-disable-line react-hooks/exhaustive-deps
  // The body: drawn at a fixed screen size, turned to its direction (screen angle).
  const d = dirFromDeg(dirDeg);
  const ang = Math.atan2(-d.y, d.x);
  const s = 9 * px;
  const cam = camGlyph(s);
  return (
    <Group>
      <Path path={g.cone} color={BLUE} opacity={0.07} />
      <Path path={g.cone} style="stroke" strokeWidth={1.2 * px} color={BLUE} opacity={0.5}>
        <DashPathEffect intervals={[5 * px, 5 * px]} />
      </Path>
      <Group transform={[{ translateX: o.u }, { translateY: o.v }, { rotate: ang }]}>
        <Path path={cam.body}>
          <LinearGradient start={vec(-s, -s)} end={vec(s, s)} colors={['#6b707b', '#30333a', '#15161a']} />
        </Path>
        <Path path={cam.lens}>
          <LinearGradient start={vec(0, -s * 0.4)} end={vec(0, s * 0.4)} colors={['#3a3d45', '#0b0c0f']} />
        </Path>
        <Path path={cam.hood} color="#0b0c0f" />
        <Path path={cam.vf} color="#202227" />
        <Path path={cam.handle} style="stroke" strokeWidth={s * 0.14} strokeCap="round" color="#8a8f99" />
        <Path path={cam.front} color="#3d5a80" />
        <Path path={cam.body} style="stroke" strokeWidth={s * 0.08} color="#060607" />
      </Group>
    </Group>
  );
}
/*
 * A broadcast camera from above, at a fixed screen size `s` (a mark, not to
 * scale) but in true proportion (mm, a drawing default for an ENG/EFP camera
 * with a box-style zoom): body 350 × 130, lens barrel 230 long × Ø 95 with
 * its hood flaring to 140 wide, viewfinder on the body's left front, carry
 * handle along the top. The lens points along +x; the origin is the lens's
 * rear (the body's front face). 1 s ≈ 200 mm.
 */
function camGlyph(s: number) {
  const k = s / 200;
  const body = Skia.PathBuilder.Make();
  body.addRRect(Skia.RRectXY(Skia.XYWHRect(-350 * k, -65 * k, 350 * k, 130 * k), 18 * k, 18 * k));
  const lens = Skia.PathBuilder.Make();
  lens.addRRect(Skia.RRectXY(Skia.XYWHRect(0, -47 * k, 230 * k, 94 * k), 8 * k, 8 * k));
  const hood = Skia.PathBuilder.Make();
  hood.moveTo(225 * k, -47 * k);
  hood.lineTo(300 * k, -70 * k);
  hood.lineTo(300 * k, 70 * k);
  hood.lineTo(225 * k, 47 * k);
  hood.close();
  const front = Skia.PathBuilder.Make();
  front.addRect(Skia.XYWHRect(292 * k, -64 * k, 8 * k, 128 * k));
  const vf = Skia.PathBuilder.Make();
  vf.addRRect(Skia.RRectXY(Skia.XYWHRect(-150 * k, -118 * k, 150 * k, 60 * k), 10 * k, 10 * k));
  const handle = Skia.PathBuilder.Make();
  handle.moveTo(-300 * k, 0);
  handle.lineTo(-40 * k, 0);
  return { body: body.build(), lens: lens.build(), hood: hood.build(), front: front.build(), vf: vf.build(), handle: handle.build() };
}

function SectorsArt({ scene, px }: { scene: VenueScene; px: number }) {
  return (
    <Group>
      {scene.sectors.map((sec) => (sec.kind === 'crowd' ? <Stand key={sec.id} poly={sec.poly} px={px} empty={sec.empty} /> : <PaBox key={sec.id} c={sec.c} px={px} />))}
    </Group>
  );
}
/** Spectator stands from above: stepped rows of seats in a frame. */
function Stand({ poly, px, empty = false }: { poly: readonly P2[]; px: number; empty?: boolean }) {
  const g = useMemo(() => {
    const area = polyPath(poly);
    const b = bounds(poly);
    const rows = Skia.PathBuilder.Make();
    const across = b.u1 - b.u0 >= b.v1 - b.v0;
    const step = 800;
    if (across) for (let v = b.v0 + step / 2; v < b.v1; v += step) { rows.moveTo(b.u0, v); rows.lineTo(b.u1, v); }
    else for (let u = b.u0 + step / 2; u < b.u1; u += step) { rows.moveTo(u, b.v0); rows.lineTo(u, b.v1); }
    // A stand is SEATING without people (head fix 2026-10-08, owner decision
    // 3: a crowd is never a scatter of circle "heads"). An occupied section:
    // a seat pan every 500 mm just in front of its row line, in a warm tone
    // (taken seats). An empty section (Lab 7 group 3): a seat back on every
    // place, a short dash every 550 mm along each row.
    const pans = make();
    const pan = (u: number, v: number, du: number, dv: number) => pans.addRRect(Skia.RRectXY(Skia.XYWHRect(u - du / 2, v - dv / 2, du, dv), 60, 60));
    if (across) for (let v = b.v0 + step / 2; v < b.v1; v += step) for (let u = b.u0 + 250; u < b.u1 - 150; u += 500) pan(u, v - 200, 380, 260);
    else for (let u = b.u0 + step / 2; u < b.u1; u += step) for (let v = b.v0 + 250; v < b.v1 - 150; v += 500) pan(u - 200, v, 260, 380);
    const seats = Skia.PathBuilder.Make();
    if (across) for (let v = b.v0 + step / 2; v < b.v1; v += step) for (let u = b.u0 + 300; u < b.u1 - 150; u += 550) { seats.moveTo(u, v - 150); seats.lineTo(u + 300, v - 150); }
    else for (let u = b.u0 + step / 2; u < b.u1; u += step) for (let v = b.v0 + 300; v < b.v1 - 150; v += 550) { seats.moveTo(u - 150, v); seats.lineTo(u - 150, v + 300); }
    return { area, rows: rows.build(), pans, seats: seats.build(), b };
  }, [poly]);
  return (
    <Group>
      <Path path={g.area}>
        <LinearGradient start={vec(g.b.u0, g.b.v0)} end={vec(g.b.u1, g.b.v1)} colors={['#4a4e57', '#2c2f35']} />
      </Path>
      <Path path={g.rows} style="stroke" strokeWidth={Math.max(60, 0.8 * px)} color="#15161a" opacity={0.8} />
      {/* Lab 7 group 3: an empty section's seat backs; an occupied one's taken seats (no people drawn). */}
      {empty ? <Path path={g.seats} style="stroke" strokeWidth={Math.max(90, 1.4 * px)} strokeCap="round" color="#7b8494" opacity={0.75} /> : <Path path={g.pans} color="#9a8a78" opacity={0.6} />}
      <Path path={g.area} style="stroke" strokeWidth={1.2 * px} color="#0b0c0f" />
    </Group>
  );
}
/*
 * A flown PA hang from above (mm, a drawing default for a mid-size line-array
 * element): the cabinet 1100 wide × 500 deep, its grille along the front
 * (toward +v, the audience or field), the rigging frame (bumper) on top a
 * little wider with its two pick-up points. Never smaller than a mark.
 */
function PaBox({ c, px }: { c: P2; px: number }) {
  const o = uv(c);
  const k = Math.max(1, (14 * px) / 1100);
  const W = 1100 * k;
  const D = 500 * k;
  const g = useMemo(() => {
    const cab = Skia.PathBuilder.Make();
    cab.addRRect(Skia.RRectXY(Skia.XYWHRect(o.u - W / 2, o.v - D / 2, W, D), 40 * k, 40 * k));
    const grille = Skia.PathBuilder.Make();
    grille.addRRect(Skia.RRectXY(Skia.XYWHRect(o.u - W / 2 + 30 * k, o.v + D / 2 - 90 * k, W - 60 * k, 70 * k), 16 * k, 16 * k));
    const frame = Skia.PathBuilder.Make();
    frame.moveTo(o.u - W / 2 - 60 * k, o.v - 60 * k);
    frame.lineTo(o.u + W / 2 + 60 * k, o.v - 60 * k);
    frame.moveTo(o.u - W / 2 - 60 * k, o.v + 60 * k);
    frame.lineTo(o.u + W / 2 + 60 * k, o.v + 60 * k);
    const picks = Skia.PathBuilder.Make();
    for (const x of [-W * 0.3, W * 0.3]) picks.addCircle(o.u + x, o.v, 45 * k);
    return { cab: cab.build(), grille: grille.build(), frame: frame.build(), picks: picks.build() };
  }, [o.u, o.v, W, D, k]);
  return (
    <Group>
      <Path path={g.cab}>
        <LinearGradient start={vec(o.u - W / 2, o.v - D / 2)} end={vec(o.u + W / 2, o.v + D / 2)} colors={['#4a4e57', '#1d1e23', '#0b0c0e']} />
      </Path>
      <Path path={g.grille} color="#2a2d33" />
      <Path path={g.grille} style="stroke" strokeWidth={Math.max(12 * k, 0.8 * px)} color="#6c717b" />
      <Path path={g.frame} style="stroke" strokeWidth={Math.max(30 * k, 1.2 * px)} strokeCap="round" color="#8a8f99" />
      <Path path={g.picks} color="#c9a24a" />
      <Path path={g.cab} style="stroke" strokeWidth={Math.max(10 * k, 0.8 * px)} color="#060607" />
    </Group>
  );
}

function BadgesArt({ scene, px }: { scene: VenueScene; px: number }) {
  return (
    <Group>
      {scene.badges.map((b) => {
        const o = uv(b.p);
        const s = 6 * px;
        const p = Skia.PathBuilder.Make();
        p.moveTo(o.u, o.v - s);
        p.lineTo(o.u + s, o.v);
        p.lineTo(o.u, o.v + s);
        p.lineTo(o.u - s, o.v);
        p.close();
        const tint = b.kind === 'liveBall' ? AMBER : RED;
        return (
          <Group key={b.id}>
            <Path path={p.build()} color="#0b0c0f" opacity={0.85} />
            <Path path={p.build()} style="stroke" strokeWidth={1.8 * px} color={tint} />
            {b.kind === 'noAttach' || b.kind === 'noHardware' ? (
              <Path
                path={(() => {
                  const x = Skia.PathBuilder.Make();
                  x.moveTo(o.u - s * 0.45, o.v - s * 0.45);
                  x.lineTo(o.u + s * 0.45, o.v + s * 0.45);
                  return x.build();
                })()}
                style="stroke"
                strokeWidth={1.6 * px}
                color={tint}
              />
            ) : null}
          </Group>
        );
      })}
    </Group>
  );
}

/** A target point: an amber ring (a sound to pick up). */
export function TargetRing({ p, px, active = false }: { p: P2; px: number; active?: boolean }) {
  const o = uv(p);
  return (
    <Group>
      <Circle cx={o.u} cy={o.v} r={(active ? 11 : 8) * px} color={AMBER} opacity={active ? 0.25 : 0.12} />
      <Circle cx={o.u} cy={o.v} r={(active ? 11 : 8) * px} style="stroke" strokeWidth={(active ? 2.8 : 2) * px} color={AMBER} />
      <Circle cx={o.u} cy={o.v} r={2 * px} color={AMBER} />
    </Group>
  );
}
/** A mark (where a mic or operator starts): a spike mark on the ground —
 *  two crossed strips of cloth tape, as a crew tapes a position (fix pass
 *  2026-10-16: was a crosshair in a ring). A fixed screen size (a mark);
 *  a drawing-default place is the same tape, fainter. */
export function MarkCross({ p, px, tint = '#e9e3cf', dashed = false }: { p: P2; px: number; tint?: string; dashed?: boolean }) {
  const o = uv(p);
  const g = useMemo(() => {
    const tape = Skia.PathBuilder.Make();
    const L = 7 * px;
    const W = 1.5 * px;
    for (const a of [Math.PI / 4, -Math.PI / 4]) {
      const c = Math.cos(a);
      const s2 = Math.sin(a);
      // A strip L either side of the centre, W wide, its ends torn square.
      const q = (x: number, y: number) => [o.u + x * c - y * s2, o.v + x * s2 + y * c] as const;
      const pts = [q(-L, -W), q(L, -W), q(L, W), q(-L, W)];
      tape.moveTo(pts[0][0], pts[0][1]);
      for (const [x, y] of pts.slice(1)) tape.lineTo(x, y);
      tape.close();
    }
    return tape.build();
  }, [o.u, o.v, px]);
  return (
    <Group opacity={dashed ? 0.62 : 1}>
      <Path path={g} style="stroke" strokeWidth={1.2 * px} color="#0b0c0f" opacity={0.85} />
      <Path path={g} color={tint} />
    </Group>
  );
}

/** The whole plan (behind the mics). `show` turns layers off (default all on). */
export function VenuePlan({ scene, px, show, activeFootprint, highlight }: { scene: VenueScene; px: number; show?: Partial<Record<'keepClear' | 'routes' | 'footprints' | 'cameras' | 'sectors' | 'targets' | 'marks' | 'badges' | 'barriers', boolean>>; activeFootprint?: string | null; highlight?: string | null }) {
  const on = (k: keyof NonNullable<typeof show>) => show?.[k] !== false;
  return (
    <Group>
      <Surface scene={scene} px={px} />
      <Markings scene={scene} px={px} />
      <NumeralsArt scene={scene} />
      <TokensArt scene={scene} px={px} />
      {on('keepClear') ? <KeepClearArt scene={scene} px={px} /> : null}
      {on('sectors') ? <SectorsArt scene={scene} px={px} /> : null}
      {on('barriers') ? <BarriersArt scene={scene} px={px} /> : null}
      {on('routes') ? <RoutesArt scene={scene} px={px} /> : null}
      {on('footprints') ? <FootprintsArt scene={scene} px={px} active={activeFootprint} /> : null}
      {on('cameras') ? scene.cameras.map((c) => <CameraArt key={c.id} p={c.p} dirDeg={c.dirDeg} halfDeg={c.halfDeg} reach={c.reach} px={px} />) : null}
      {on('badges') ? <BadgesArt scene={scene} px={px} /> : null}
      {on('marks') ? scene.marks.map((m) => <MarkCross key={m.id} p={m.p} px={px} dashed={!!m.placeholder} />) : null}
      {on('targets') ? scene.targets.map((t) => <TargetRing key={t.id} p={t.p} px={px} active={highlight === t.id} />) : null}
    </Group>
  );
}

/** The labels a plan carries (targets, marks, the approved boxes, keep-clear
 *  areas once, routes once) — StaticLabels fit them or fall back to short. */
export function venueLabels(scene: VenueScene, opts: { targets?: boolean; marks?: boolean; layers?: boolean; px?: number } = {}): StaticLabel[] {
  const out: StaticLabel[] = [];
  const off = 1100;
  // Lab 7b group 3: a room-sized scene (a few metres across) pulls its labels in with it; a field keeps 1.3 m.
  const k = Math.min(1, (scene.frame.x1 - scene.frame.x0) / 38);
  // A target with another close beside it to the right (B17's U1–U3, 1 m apart)
  // takes its letters above its ring instead, clear of the neighbour (fix pass 2026-10-16).
  if (opts.targets !== false)
    for (const t of scene.targets) {
      const crowded = scene.targets.some((q) => q !== t && Math.abs(uv(q.p).v - uv(t.p).v) < 600 && uv(q.p).u > uv(t.p).u && uv(q.p).u - uv(t.p).u < 2000);
      out.push(crowded ? { id: `t.${t.id}`, text: t.short, u: uv(t.p).u, v: uv(t.p).v - 1500 * k, align: 'center', tone: 'amber' } : { id: `t.${t.id}`, text: t.short, u: uv(t.p).u + 1300 * k, v: uv(t.p).v - 500 * k, align: 'left', tone: 'amber' });
    }
  // Fix pass 2026-10-16: a mark says what it is ("MARK M"), falling back to its letter.
  // 1.8 m out, clear of a tripod's forward legs when a mic stands on the mark.
  if (opts.marks !== false) for (const m of scene.marks) out.push({ id: `m.${m.id}`, text: m.kind === 'operator' ? m.short : `MARK ${m.short}`, short: m.short, u: uv(m.p).u + 1800 * k, v: uv(m.p).v + 300 * k, align: 'left' });
  // The camera and the spectators are named too (fix pass 2026-10-16: they read as an unexplained mic and a grey block).
  for (const c of scene.cameras) {
    const d = dirFromDeg(c.dirDeg + 180);
    out.push({ id: `c.${c.id}`, text: 'CAMERA', short: 'CAM', u: uv(c.p).u + d.x * 1600 * k, v: uv(c.p).v - d.y * 1600 * k + 500 * k, align: 'center', tone: 'muted' });
  }
  // (with the layers only: on a working step the corner close-up covers the stand)
  if (opts.layers) for (const sec of scene.sectors) if (sec.kind === 'crowd') {
    const b = bounds(sec.poly);
    out.push({ id: `s.${sec.id}`, text: sec.short === 'CROWD' ? 'SPECTATORS' : sec.short, short: sec.short, u: (b.u0 + b.u1) / 2, v: b.v0 - 500 * k, align: 'center', tone: 'muted' });
  }
  if (opts.layers) {
    const seen = new Set<string>();
    for (const k of scene.keepClear) {
      if (seen.has(k.label)) continue;
      seen.add(k.label);
      const b = bounds(k.poly);
      out.push({ id: `k.${k.id}`, text: k.short, u: (b.u0 + b.u1) / 2, v: (b.v0 + b.v1) / 2, align: 'center', tone: 'muted' });
    }
    // Beside the box's right end, level with its middle — clear of its outline (fix pass 2026-10-16).
    // Inside its top-left corner when the frame has no room beside it.
    for (const f of scene.footprints.slice(0, 2)) {
      const beside = scene.frame.x1 - f.rect.x1 > 3.2;
      out.push(
        beside
          ? { id: `f.${f.id}`, text: f.short, u: uv({ x: f.rect.x1, y: f.rect.y0 }).u + 700 * k, v: uv({ x: f.rect.x1, y: (f.rect.y0 + f.rect.y1) / 2 }).v + 150 * k, align: 'left', tone: 'muted' }
          : { id: `f.${f.id}`, text: f.short, u: uv({ x: f.rect.x0, y: f.rect.y1 }).u + 500 * k, v: uv({ x: f.rect.x0, y: f.rect.y1 }).v + 900 * k, align: 'left', tone: 'muted' },
      );
    }
  }
  return out;
}

/* ── mics on the plan ── */

export type PlanMicKind = 'shotgun' | 'compact' | 'dish' | 'boundary' | 'xy' | G3MicKind;
/** A mic glyph at a plan point, aimed at `aimDeg` (as dirFromDeg), drawn at a
 *  fixed screen size (`sizePx` long): a MARK on the plan, not to scale.
 *  Fix pass 2026-10-16: the mic stands on its real support, drawn at the
 *  glyph's own scale — a compact tripod under a stand-mounted mic, the
 *  operator holding a dish, nothing under a boundary plate or a hydrophone
 *  — instead of a pale disc. */
export function PlanMic(props: { at: P2; aimDeg: number; kind: PlanMicKind; px: number; sizePx?: number; tint?: string }) {
  const L = (props.sizePx ?? 30) * props.px;
  const d = dirFromDeg(props.aimDeg);
  // Where the stand meets the mic (its mount), along the aim from the glyph's origin.
  const k = props.kind === 'shotgun' ? -0.1 : props.kind === 'xy' ? -0.3 : props.kind === 'compact' ? -0.6 : -0.5;
  const hub = uv({ x: props.at.x + (d.x * k * L) / 1000, y: props.at.y + (d.y * k * L) / 1000 });
  const screen = Math.atan2(-d.y, d.x);
  const onStand = props.kind !== 'boundary' && props.kind !== 'dish' && props.kind !== 'hydrophone';
  return (
    <Group>
      {onStand ? <TripodAbove u={hub.u} v={hub.v} back={screen + Math.PI} r={L * 0.65} px={props.px} /> : null}
      {props.kind === 'dish' ? <DishOperatorAbove at={props.at} aimDeg={props.aimDeg} px={props.px} sizePx={props.sizePx ?? 26} /> : null}
      {props.kind === 'shotgun' ? <ShotgunHalo at={props.at} d={d} L={L} px={props.px} /> : null}
      <PlanMicGlyph {...props} />
    </Group>
  );
}
/** A pale rim under a shotgun on the plan — the slim dark tube reads on dark
 *  grass or boards (a highlight, not a part). Capsule at `at`, tube ahead. */
function ShotgunHalo({ at, d, L, px }: { at: P2; d: P2; L: number; px: number }) {
  const a = uv({ x: at.x - (d.x * 0.2 * L) / 1000, y: at.y - (d.y * 0.2 * L) / 1000 });
  const b = uv({ x: at.x + (d.x * 0.8 * L) / 1000, y: at.y + (d.y * 0.8 * L) / 1000 });
  const p = Skia.PathBuilder.Make();
  p.moveTo(a.u, a.v);
  p.lineTo(b.u, b.v);
  return <Path path={p.build()} style="stroke" strokeWidth={4.2 * px} strokeCap="round" color="#e8eef5" opacity={0.42} />;
}
/*
 * A compact tripod mic stand from above (the class MicStandSide draws from
 * the side): three legs from the hub at 120°, one straight back from the
 * mic's aim so the front stays clear, a rubber foot on each, the hub and the
 * stand tube at the centre. `r` = the feet's radius, at the glyph's scale.
 */
function TripodAbove({ u, v, back, r, px }: { u: number; v: number; back: number; r: number; px: number }) {
  const g = useMemo(() => {
    const legs = Skia.PathBuilder.Make();
    const feet = Skia.PathBuilder.Make();
    for (const a of [back, back + (2 * Math.PI) / 3, back - (2 * Math.PI) / 3]) {
      legs.moveTo(u + Math.cos(a) * r * 0.08, v + Math.sin(a) * r * 0.08);
      legs.lineTo(u + Math.cos(a) * r, v + Math.sin(a) * r);
      feet.addCircle(u + Math.cos(a) * r, v + Math.sin(a) * r, r * 0.055);
    }
    return { legs: legs.build(), feet: feet.build() };
  }, [u, v, back, r]);
  const w = Math.max(r * 0.04, 1.4 * px);
  return (
    <Group>
      {/* A soft ground shadow along each leg (lit from the upper left). */}
      <Group transform={[{ translateX: r * 0.04 }, { translateY: r * 0.05 }]}>
        <Path path={g.legs} style="stroke" strokeWidth={w * 1.6} strokeCap="round" color="#000" opacity={0.35} />
      </Group>
      <Path path={g.legs} style="stroke" strokeWidth={w + 1.4 * px} strokeCap="round" color="#0b0c0f" />
      <Path path={g.legs} style="stroke" strokeWidth={w} strokeCap="round" color="#7a7f89" />
      <Path path={g.feet} color="#16171b" />
      <Circle cx={u} cy={v} r={r * 0.11} color="#2a2c32" />
      <Circle cx={u} cy={v} r={r * 0.11} style="stroke" strokeWidth={Math.max(r * 0.02, 0.8 * px)} color="#9aa0ab" />
    </Group>
  );
}

function PlanMicGlyph({ at, aimDeg, kind, px, sizePx = 30, tint }: { at: P2; aimDeg: number; kind: PlanMicKind; px: number; sizePx?: number; tint?: string }) {
  const o = uv(at);
  const d = dirFromDeg(aimDeg);
  // Screen angle of the aim (v is −y).
  const screen = Math.atan2(-d.y, d.x);
  if (kind === 'shotgun') return <ShotgunArt x={o.u} y={o.v} angleDeg={screen / DEG} scale={(sizePx * px) / 250} />;
  if (kind === 'dish') return <DishPlanGlyph at={at} aimDeg={aimDeg} px={px} sizePx={sizePx} />;
  if (isG3Kind(kind)) return <G3MicGlyph at={at} aimDeg={aimDeg} kind={kind} px={px} sizePx={sizePx} tint={tint} />;
  const rot = screen - Math.PI / 2 + Math.PI;
  if (kind === 'xy')
    return (
      <Group transform={[{ translateX: o.u }, { translateY: o.v }]}>
        {[-45, 45].map((a) => (
          <Group key={a} transform={[{ rotate: rot + (a * DEG) }, { scale: (sizePx * 0.8 * px) / 104 }]}>
            <MikingMicArt art="sdc" r={10.5} len={104} tint={tint} />
          </Group>
        ))}
      </Group>
    );
  return (
    <Group transform={[{ translateX: o.u }, { translateY: o.v }, { rotate: rot }, { scale: (sizePx * px) / (kind === 'boundary' ? 140 : 104) }]}>
      {kind === 'boundary' ? <MikingMicArt art="boundary" r={10} len={140} cross={95} tint={tint} /> : <MikingMicArt art="sdc" r={10.5} len={104} tint={tint} />}
    </Group>
  );
}

/*
 * The dish's operator from above (fix pass 2026-10-16: the dish read as a
 * grey half-disc on its own): the house standing figure, at the dish's own
 * scale (its 660 mm bowl), behind the bowl — the right hand on the pistol
 * grip at the back, the left steadying the bowl's back — the dish at chest
 * height. Authored in the dish's frame: the neck at the origin facing +x,
 * then set 430 mm behind the bowl's vertex.
 */
const DISH_OP_TOP = topPose(
  standing({ floorY: 0, x: 0, wrR: v3(300, -1280, 40), wrL: v3(380, -1300, -110), elR: v3(150, -1100, 230), elL: v3(200, -1120, -260), kindR: 'grip', kindL: 'rest', stepR: 60, stepL: -40 }),
);
const DISH_OP_PLAYER = topPlayerOfPose(DISH_OP_TOP, { R: 'fist', L: 'rest' });
function DishOperatorAbove({ at, aimDeg, px, sizePx = 26 }: { at: P2; aimDeg: number; px: number; sizePx?: number }) {
  const o = uv(at);
  const d = dirFromDeg(aimDeg);
  const screen = Math.atan2(-d.y, d.x);
  const k = (sizePx * px) / 660;
  return (
    <Group transform={[{ translateX: o.u }, { translateY: o.v }, { rotate: screen }, { scale: k }, { translateX: -430 }]}>
      <PlayerTopV2 player={DISH_OP_PLAYER} who={castFor('sports.dish')} />
    </Group>
  );
}

/** A dish seen from above: the bowl's edge as a curve, the element at its
 *  focus, the handle — a fixed screen size. */
export function DishPlanGlyph({ at, aimDeg, px, sizePx = 26 }: { at: P2; aimDeg: number; px: number; sizePx?: number }) {
  const o = uv(at);
  const d = dirFromDeg(aimDeg);
  const screen = Math.atan2(-d.y, d.x);
  const k = (sizePx * px) / 660;
  const g = useMemo(() => {
    // Frame D from above: the bowl's outline x = y²/4f, rim at x = 224 (the large preset).
    const bowl = Skia.PathBuilder.Make();
    for (let i = 0; i <= 24; i++) {
      const y = -330 + (660 * i) / 24;
      const x = (y * y) / (4 * 122);
      if (i === 0) bowl.moveTo(x, y);
      else bowl.lineTo(x, y);
    }
    const handle = Skia.PathBuilder.Make();
    handle.moveTo(-10, 0);
    handle.lineTo(-170, 0);
    const boom = Skia.PathBuilder.Make();
    boom.moveTo(0, 0);
    boom.lineTo(122, 0);
    return { bowl: bowl.build(), handle: handle.build(), boom: boom.build() };
  }, []);
  return (
    <Group transform={[{ translateX: o.u }, { translateY: o.v }, { rotate: screen }, { scale: k }]}>
      <Path path={g.bowl} style="stroke" strokeWidth={70} strokeCap="round" color="#0b0c0f" />
      <Path path={g.bowl} style="stroke" strokeWidth={46} strokeCap="round">
        <LinearGradient start={vec(0, -330)} end={vec(0, 330)} colors={['#cfd6df', '#8b95a3', '#56606d']} />
      </Path>
      <Path path={g.boom} style="stroke" strokeWidth={14} color="#2b2e35" />
      <Circle cx={122} cy={0} r={22} color="#1d1f24" />
      <Circle cx={122} cy={0} r={22} style="stroke" strokeWidth={6} color="#c9a24a" />
      <Path path={g.handle} style="stroke" strokeWidth={40} strokeCap="round" color="#18191d" />
    </Group>
  );
}

/** A pattern's SHAPE on the plan (white dashed — a shape, not a range): the
 *  shotgun's low band, a supercardioid, a cardioid. `r` = its size on screen. */
export function PlanLobe({ at, aimDeg, px, rPx = 40, pattern }: { at: P2; aimDeg: number; px: number; rPx?: number; pattern: 'shotgun' | 'supercardioid' | 'cardioid' }) {
  const o = uv(at);
  const p = useMemo(() => {
    const path = Skia.PathBuilder.Make();
    const R = rPx * px;
    const d = dirFromDeg(aimDeg);
    const base = Math.atan2(-d.y, d.x);
    for (let i = 0; i <= 72; i++) {
      const phi = (i / 72) * Math.PI * 2;
      const th = Math.abs(((phi * 180) / Math.PI + 180) % 360 - 180);
      const g = pattern === 'shotgun' ? shotgunLobe(th, 'low') : Math.abs(gain(pattern, th));
      const u = o.u + g * R * Math.cos(base + phi);
      const v = o.v + g * R * Math.sin(base + phi);
      if (i === 0) path.moveTo(u, v);
      else path.lineTo(u, v);
    }
    path.close();
    return path.build();
  }, [o.u, o.v, aimDeg, px, rPx, pattern]);
  return (
    <Group>
      <Path path={p} color={WHITE} opacity={0.05} />
      <Path path={p} style="stroke" strokeWidth={1.5 * px} color={WHITE} opacity={0.6}>
        <DashPathEffect intervals={[5 * px, 4 * px]} />
      </Path>
    </Group>
  );
}

/** An amber dashed aim line from a plan point toward another (with an arrowhead). */
export function PlanAim({ from, to, px, color = AMBER, head = true }: { from: P2; to: P2; px: number; color?: string; head?: boolean }) {
  const a = uv(from);
  const b = uv(to);
  const g = useMemo(() => {
    const line = Skia.PathBuilder.Make();
    line.moveTo(a.u, a.v);
    line.lineTo(b.u, b.v);
    const h = Skia.PathBuilder.Make();
    const l = Math.hypot(b.u - a.u, b.v - a.v) || 1;
    const ux = (b.u - a.u) / l;
    const uy = (b.v - a.v) / l;
    const s = 9 * px;
    h.moveTo(b.u - ux * s - uy * s * 0.55, b.v - uy * s + ux * s * 0.55);
    h.lineTo(b.u, b.v);
    h.lineTo(b.u - ux * s + uy * s * 0.55, b.v - uy * s - ux * s * 0.55);
    return { line: line.build(), h: h.build() };
  }, [a.u, a.v, b.u, b.v, px]);
  return (
    <Group>
      <Path path={g.line} style="stroke" strokeWidth={2.2 * px} color={color} opacity={0.95}>
        <DashPathEffect intervals={[8 * px, 6 * px]} />
      </Path>
      {head ? <Path path={g.h} style="stroke" strokeWidth={2.2 * px} strokeCap="round" strokeJoin="round" color={color} /> : null}
    </Group>
  );
}
/** A solid sound path (blue) between two plan points. */
export function PlanPath({ a, b, px, color = BLUE, width = 2 }: { a: P2; b: P2; px: number; color?: string; width?: number }) {
  const A = uv(a);
  const B = uv(b);
  const p = Skia.PathBuilder.Make();
  p.moveTo(A.u, A.v);
  p.lineTo(B.u, B.v);
  return <Path path={p.build()} style="stroke" strokeWidth={width * px} color={color} opacity={0.85} />;
}

/** An operator's turn arc (amber wedge, dashed edges). */
export function ArcArt({ arc, px, out = false }: { arc: TurnArc; px: number; out?: boolean }) {
  const o = uv(arc.at);
  const p = useMemo(() => {
    const path = Skia.PathBuilder.Make();
    path.moveTo(o.u, o.v);
    for (let i = 0; i <= 24; i++) {
      const d = dirFromDeg(arc.fromDeg + ((arc.toDeg - arc.fromDeg) * i) / 24);
      const q = uv({ x: arc.at.x + d.x * arc.reach, y: arc.at.y + d.y * arc.reach });
      path.lineTo(q.u, q.v);
    }
    path.close();
    return path.build();
  }, [arc, o.u, o.v]);
  return (
    <Group>
      <Path path={p} color={out ? RED : AMBER} opacity={0.07} />
      <Path path={p} style="stroke" strokeWidth={1.4 * px} color={out ? RED : AMBER} opacity={0.6}>
        <DashPathEffect intervals={[6 * px, 5 * px]} />
      </Path>
    </Group>
  );
}

/** Coverage map zones: detail (solid green), ambience (dashed blue),
 *  unavailable (red, crossed) — shape as well as colour. */
export function CoverageArt({ zones, px, active }: { zones: readonly CoverageZone[]; px: number; active?: string | null }) {
  return (
    <Group>
      {zones.map((z) => {
        const o = uv(z.c);
        const r = z.r * 1000;
        const tint = z.tag === 'detail' ? GREEN : z.tag === 'ambience' ? BLUE : RED;
        const cross = Skia.PathBuilder.Make();
        if (z.tag === 'unavailable') {
          const s = r * 0.62;
          cross.moveTo(o.u - s, o.v - s);
          cross.lineTo(o.u + s, o.v + s);
          cross.moveTo(o.u + s, o.v - s);
          cross.lineTo(o.u - s, o.v + s);
        }
        return (
          <Group key={z.id}>
            <Circle cx={o.u} cy={o.v} r={r} color={tint} opacity={active === z.id ? 0.22 : 0.12} />
            <Circle cx={o.u} cy={o.v} r={r} style="stroke" strokeWidth={(active === z.id ? 3 : 2) * px} color={tint}>
              {z.tag === 'ambience' ? <DashPathEffect intervals={[7 * px, 5 * px]} /> : null}
            </Circle>
            {z.tag === 'unavailable' ? <Path path={cross.build()} style="stroke" strokeWidth={2 * px} color={tint} opacity={0.8} /> : null}
          </Group>
        );
      })}
    </Group>
  );
}
export const coverageTint = (t: CoverageZone['tag']): 'blue' | 'amber' | 'muted' => (t === 'detail' ? 'amber' : t === 'ambience' ? 'blue' : 'muted');
export { COVERAGE_WORDS, degOf };

/** Children drawn above the plan, below the labels (a convenience type). */
export type PlanLayer = (px: number) => ReactNode;
