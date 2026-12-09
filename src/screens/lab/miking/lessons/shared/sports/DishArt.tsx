/**
 * THE PARABOLIC DISH, drawn (frame D of parabolic.ts: millimetres, the vertex
 * at the origin, the axis along +u toward the target, across = v). A clear
 * polycarbonate bowl lit from the upper left, its rolled rim, the hub at the
 * vertex with a pistol grip under it, the boom along the axis to the element
 * at the focus — the capsule FACING THE BOWL, as the maker specifies — an
 * optional wind cover across the mouth, and the operator's hand on the grip.
 * Built once by group 2 (lab7-g5); B12–B16 draw the dish with it. Static.
 *
 *   DishSection   the dish in section (a cut along its axis)
 *   DishRays      the ray overlay — parallel arrivals (blue), their
 *                 reflections (amber) meeting at the focus on the axis or
 *                 missing it off the axis (parabolic.reflectRay), and the low
 *                 sound's direct path to the element (a separate dashed arrow)
 *   dishFocusInset   the FieldStage close-up of the focus, drawn to its own
 *                    larger scale: a 2 mm slide of the element is a few px on
 *                    a whole dish, and is plain to see here
 *   ArcOperator   the operator from above with the dish (B12's turn arc)
 */
import { useMemo } from 'react';
import { Circle, DashPathEffect, Group, LinearGradient, Path, Rect, RoundedRect, Skia, vec } from '@shopify/react-native-skia';
import { profile, raySet, halfWidthAt, type Dish } from './parabolic.ts';
import { Dim, type FieldInset } from '../field/FieldStage';
import { standing, topPose } from '../foley/performer.ts';
// (figure V2, wave 7 of D78: the operator is a cast member from above, both hands closed round the dish's grips)
import { PlayerTopV2, topPlayerOfPose } from '../figureV2/elsewhereTop';
import { castFor } from '../figureV2/cast';
import { v3 } from '../foley/frameF.ts';

type SkPath = ReturnType<typeof Skia.Path.Make>;
const make = (): SkPath => Skia.Path.Make();
const AMBER = '#ffc64d';
const BLUE = '#8fbcff';

/** The shell's drawn thickness (mm) — a drawing default. */
const SHELL = 14;

export function DishSection({ dish, px, elementOffset = 0, wind = false, cutaway = true }: { dish: Dish; px: number; elementOffset?: number; wind?: boolean; cutaway?: boolean }) {
  const g = useMemo(() => {
    const inner = profile(dish, 48);
    // The shell: the inner curve, then back along the outer curve (offset along −normal).
    const shell = Skia.PathBuilder.Make();
    inner.forEach((q, i) => (i === 0 ? shell.moveTo(q.x, q.y) : shell.lineTo(q.x, q.y)));
    for (let i = inner.length - 1; i >= 0; i--) {
      const q = inner[i];
      const nx = 1;
      const ny = -q.y / (2 * dish.f);
      const l = Math.hypot(nx, ny);
      shell.lineTo(q.x - (nx / l) * SHELL, q.y - (ny / l) * SHELL);
    }
    shell.close();
    const R = halfWidthAt(dish, dish.depth);
    // The rolled rim: a small bead at each lip.
    const rim = Skia.PathBuilder.Make();
    rim.addCircle(dish.depth, -R, 9);
    rim.addCircle(dish.depth, R, 9);
    // The hub at the vertex and the boom along the axis to the element.
    const hub = Skia.PathBuilder.Make();
    hub.addRRect(Skia.RRectXY(Skia.XYWHRect(-46, -34, 44, 68), 10, 10));
    const boom = Skia.PathBuilder.Make();
    boom.moveTo(-4, 0);
    boom.lineTo(dish.f + elementOffset + 14, 0);
    // The element at the focus: a small omni capsule body FACING the bowl (−u).
    const elem = Skia.PathBuilder.Make();
    elem.addRRect(Skia.RRectXY(Skia.XYWHRect(dish.f + elementOffset - 4, -10, 46, 20), 6, 6));
    const grille = Skia.PathBuilder.Make();
    grille.addRRect(Skia.RRectXY(Skia.XYWHRect(dish.f + elementOffset - 6, -9, 10, 18), 4, 4));
    // A pistol grip under the hub, and a short cable from its base.
    const grip = Skia.PathBuilder.Make();
    grip.moveTo(-40, 24);
    grip.lineTo(-62, 190);
    grip.lineTo(-24, 196);
    grip.lineTo(-8, 30);
    grip.close();
    const cable = Skia.PathBuilder.Make();
    cable.moveTo(-44, 196);
    cable.cubicTo(-50, 260, -110, 260, -150, 300);
    // The wind cover across the mouth (a fur rim, drawn as a fuzzy band).
    const fur = Skia.PathBuilder.Make();
    for (let y = -R; y <= R; y += 14) {
      fur.moveTo(dish.depth + 6, y);
      fur.lineTo(dish.depth + 22 + ((y / 14) % 2 === 0 ? 6 : 0), y + 6);
    }
    return { shell: shell.build(), rim: rim.build(), hub: hub.build(), boom: boom.build(), elem: elem.build(), grille: grille.build(), grip: grip.build(), cable: cable.build(), fur: fur.build(), R };
  }, [dish, elementOffset]);
  return (
    <Group>
      <Path path={g.cable} style="stroke" strokeWidth={9} strokeCap="round" color="#0b0c0f" />
      <Path path={g.grip}>
        <LinearGradient start={vec(-62, 30)} end={vec(-8, 196)} colors={['#3b3f47', '#1b1d22', '#0c0d10']} />
      </Path>
      <Path path={g.shell} color={cutaway ? '#9fb4c8' : '#7f93a6'} opacity={0.55} />
      <Path path={g.shell}>
        <LinearGradient start={vec(0, -g.R)} end={vec(dish.depth, g.R)} colors={['#e6eef6', '#9fb3c6', '#5d7083']} />
      </Path>
      <Path path={g.shell} style="stroke" strokeWidth={Math.max(1.2, 1.4 * px)} color="#e6eef6" opacity={0.8} />
      <Path path={g.rim} color="#d8dee6" />
      <Path path={g.hub}>
        <LinearGradient start={vec(-46, -34)} end={vec(-2, 34)} colors={['#5b5f69', '#2a2c32', '#121317']} />
      </Path>
      <Path path={g.boom} style="stroke" strokeWidth={10} strokeCap="round" color="#0b0c0f" />
      <Path path={g.boom} style="stroke" strokeWidth={6} strokeCap="round" color="#7c808a" />
      <Path path={g.elem}>
        <LinearGradient start={vec(dish.f, -10)} end={vec(dish.f + 40, 10)} colors={['#4a4e57', '#1d1e23']} />
      </Path>
      <Path path={g.grille} color="#c9a24a" />
      {wind ? <Path path={g.fur} style="stroke" strokeWidth={5} strokeCap="round" color="#8b7f6f" opacity={0.75} /> : null}
    </Group>
  );
}

/** The ray overlay (a simplified picture): `n` parallel arrivals `offDeg` off
 *  the axis, reflected; the reflections drawn to their closest approach to
 *  the focus and a little beyond. `low`: the low sound's direct path. */
export function DishRays({ dish, offDeg, px, low = true, n = 7 }: { dish: Dish; offDeg: number; px: number; low?: boolean; n?: number }) {
  const g = useMemo(() => {
    const rays = raySet(dish, offDeg, n);
    const inc = Skia.PathBuilder.Make();
    const ref = Skia.PathBuilder.Make();
    const t = (offDeg * Math.PI) / 180;
    for (const r of rays) {
      const start = { x: r.hit.x + Math.cos(t) * (dish.depth + 520 - r.hit.x), y: r.hit.y + Math.sin(t) * (dish.depth + 520 - r.hit.x) };
      inc.moveTo(start.x, start.y);
      inc.lineTo(r.hit.x, r.hit.y);
      const end = { x: r.at.x + r.dir.x * 40, y: r.at.y + r.dir.y * 40 };
      ref.moveTo(r.hit.x, r.hit.y);
      ref.lineTo(end.x, end.y);
    }
    const direct = Skia.PathBuilder.Make();
    direct.moveTo(dish.depth + 560, -150);
    direct.lineTo(dish.f + 52, -14);
    const head = Skia.PathBuilder.Make();
    const ux = dish.f + 52 - (dish.depth + 560);
    const uy = -14 - -150;
    const l = Math.hypot(ux, uy);
    const hx = ux / l;
    const hy = uy / l;
    const tip = { x: dish.f + 52, y: -14 };
    head.moveTo(tip.x - hx * 26 - hy * 14, tip.y - hy * 26 + hx * 14);
    head.lineTo(tip.x, tip.y);
    head.lineTo(tip.x - hx * 26 + hy * 14, tip.y - hy * 26 - hx * 14);
    return { inc: inc.build(), ref: ref.build(), direct: direct.build(), head: head.build() };
  }, [dish, offDeg, n]);
  return (
    <Group>
      <Path path={g.inc} style="stroke" strokeWidth={1.6 * px} color={BLUE} opacity={0.8} />
      <Path path={g.ref} style="stroke" strokeWidth={1.6 * px} color={AMBER} opacity={0.9} />
      <Circle cx={dish.f} cy={0} r={4 * px} style="stroke" strokeWidth={1.4 * px} color={AMBER} />
      {low ? (
        <Group>
          <Path path={g.direct} style="stroke" strokeWidth={2 * px} color="#6fa8ff" opacity={0.85}>
            <DashPathEffect intervals={[7 * px, 5 * px]} />
          </Path>
          <Path path={g.head} style="stroke" strokeWidth={2 * px} strokeCap="round" color="#6fa8ff" />
        </Group>
      ) : null}
    </Group>
  );
}

/** The close-up's window (mm): the same shape at every dish, wide enough for
 *  the element's whole body at either end of the ±20 mm slide. */
export const focusWindow = (dish: Dish) => ({ u0: dish.f - 38, u1: dish.f + 66, v0: -36, v1: 36 });

/** The window's outline on the whole dish, so the eye can match the inset to
 *  the place it magnifies. */
export function FocusWindowMark({ dish, px }: { dish: Dish; px: number }) {
  const p = useMemo(() => {
    const b = focusWindow(dish);
    const o = Skia.PathBuilder.Make();
    o.addRect(Skia.XYWHRect(b.u0, b.v0, b.u1 - b.u0, b.v1 - b.v0));
    return o.build();
  }, [dish]);
  return <Path path={p} style="stroke" strokeWidth={1.2 * px} color={AMBER} opacity={0.75} />;
}

/** The focus magnified: the true geometry at a larger scale (nothing is
 *  exaggerated), so the gap between where the reflections meet and the
 *  element is the true `offset` mm. Bottom right: the only clear corner. */
export function dishFocusInset(dish: Dish, offset: number, aim: number): FieldInset {
  const a = Math.abs(offset);
  const elementU = dish.f + offset;
  const box = focusWindow(dish);
  return {
    view: 'side',
    box,
    at: { x: 0.56, y: 0.63, w: 0.42, h: 0.35 },
    draw: (px) => (
      <>
        <DishSection dish={dish} px={px} elementOffset={offset} />
        <DishRays dish={dish} offDeg={aim} px={px} low={false} />
        <RoundedRect x={elementU - 4} y={-10} width={46} height={20} r={6} style="stroke" strokeWidth={1.2 * px} color="#c9ced8" />
        <Rect x={box.u0} y={box.v0} width={box.u1 - box.u0} height={12} color="#0b0c0f" opacity={0.86} />
        <Rect x={box.u0} y={box.v1 - 12} width={box.u1 - box.u0} height={12} color="#0b0c0f" opacity={0.86} />
        <Circle cx={dish.f} cy={0} r={3.2 * px} color={AMBER} />
        {a ? <Dim a={{ u: dish.f, v: -18 }} b={{ u: elementU, v: -18 }} px={px} color={AMBER} /> : null}
      </>
    ),
    labels: [
      { id: 'zoom', text: 'CLOSE-UP', u: dish.f - 34, v: -30, align: 'left', tone: 'muted' },
      { id: 'gap', text: a ? `${a} mm GAP` : 'AT FOCUS', u: dish.f + 62, v: -30, align: 'right', tone: 'amber' },
      { id: 'rays', text: aim ? 'RAYS MISS' : 'RAYS MEET', u: dish.f - 34, v: 30, align: 'left', tone: 'amber' },
      { id: 'el', text: 'ELEMENT', u: dish.f + 62, v: 30, align: 'right', tone: 'muted' },
    ],
  };
}

/* The operator from above holding the dish in front (facing +u). Drawing
 * defaults: the shared standing adult, the dish's grip at the chest. */
const OP = standing({ floorY: 0, x: -520, wrR: v3(-120, -1250, 120), wrL: v3(-150, -1260, -150), kindR: 'grip', kindL: 'grip' });
const OP_TOP = topPose(OP);
const OP_PLAYER = topPlayerOfPose(OP_TOP, { R: 'fist', L: 'fist' });
/** The operator and the dish from above at the origin, facing +u (the dish
 *  axis). Rotate the group to aim. Real scale (mm). */
export function OperatorWithDish({ dish }: { dish: Dish }) {
  const g = useMemo(() => {
    const R = halfWidthAt(dish, dish.depth);
    const bowl = Skia.PathBuilder.Make();
    for (let i = 0; i <= 24; i++) {
      const y = -R + (2 * R * i) / 24;
      const x = (y * y) / (4 * dish.f) - 60;
      if (i === 0) bowl.moveTo(x, y);
      else bowl.lineTo(x, y);
    }
    return { bowl: bowl.build() };
  }, [dish]);
  return (
    <Group>
      <PlayerTopV2 player={OP_PLAYER} who={castFor('sports.dish')} />
      <Path path={g.bowl} style="stroke" strokeWidth={30} strokeCap="round" color="#0b0c0f" />
      <Path path={g.bowl} style="stroke" strokeWidth={20} strokeCap="round">
        <LinearGradient start={vec(0, -300)} end={vec(0, 300)} colors={['#e6eef6', '#9fb3c6', '#5d7083']} />
      </Path>
      <Circle cx={dish.f - 60} cy={0} r={14} color="#1d1f24" />
      <Circle cx={dish.f - 60} cy={0} r={14} style="stroke" strokeWidth={4} color="#c9a24a" />
    </Group>
  );
}
