/**
 * SUSPENDED METAL — shared drawing pieces for Lab 2's triangle, finger
 * cymbals, bar chimes and gong (charter §2 layer 3; the Kick standard: real
 * objects, gradients lit from the upper left, rim highlights, the palette).
 *
 *   rod        a metal rod along a polyline: a dark under-stroke, the body,
 *              a lit edge toward the upper left and a thin specular line —
 *              so a 12.7 mm steel rod reads as round steel, not a line;
 *   player     a standing player from the side, from above and from the
 *              front: the house PlayerFigure (figure pass 2026-10-15; it was
 *              stroked line art with no hands), its hands closed on the clip,
 *              strap or beater they hold, drawn quietly (dimmed) so the
 *              instrument stays the subject;
 *   standing   a floor band for the side and front views.
 *
 * Paths are built once per call site (useMemo / module caches); nothing
 * moves by itself (D8).
 */
import type { ReactElement } from 'react';
import { BlurMask, Group, LinearGradient, Path, Skia, vec } from '@shopify/react-native-skia';
import { FigureHead, headAbove, headFront, headProfile, PlayerBehind, PlayerInFront } from '../players/PlayerFigure';
import { pt, type PlayerPose } from '../players/playerPose';
import { metalFrontPose, metalSidePose, metalTopPose } from './metalFigure.ts';

/** The shared-figure pose behind each player path (figure pass 2026-10-15):
 *  PlayerInk draws the house PlayerFigure from it — hands closed on what
 *  they hold — in place of the old stroked stick figure. */
const POSE_OF = new WeakMap<SkPath, { pose: PlayerPose; hands: boolean }>();
/** The same hands give the same pose object, so the figure's paths (cached by
 *  pose) are built once, not on every render of a scene. */
const POSES = new Map<string, { pose: PlayerPose; hands: boolean }>();
function poseFor(view: 'side' | 'top' | 'front', hands: readonly (readonly [number, number])[]): { pose: PlayerPose; hands: boolean } {
  const key = `${view}:${hands.map((h) => `${h[0].toFixed(1)},${h[1].toFixed(1)}`).join(';')}`;
  let hit = POSES.get(key);
  if (!hit) {
    if (view === 'top') {
      const t = metalTopPose(hands);
      hit = { pose: t.pose, hands: t.handsShown };
    } else hit = { pose: view === 'side' ? metalSidePose(hands) : metalFrontPose(hands), hands: true };
    POSES.set(key, hit);
  }
  return hit;
}

export type SkPath = ReturnType<typeof Skia.Path.Make>;
export const make = (): SkPath => Skia.Path.Make();

/** Palettes (light → dark). */
export const STEEL = ['#f4f7fb', '#c9d0da', '#8d96a4', '#555d6a', '#2b3038'] as const;
export const BRASS = ['#fff0c2', '#f0cf7a', '#c99a3e', '#8a6420', '#4d360f'] as const;
export const BRONZE = ['#f6dcae', '#d6a65e', '#a8743a', '#6e4a22', '#3e2912'] as const;
export const ALU = ['#fbfcfe', '#dfe4ec', '#b4bcc8', '#7f8896', '#4a515c'] as const;
export const GOLD_ALU = ['#fff4cf', '#f1d68e', '#cfa955', '#94722e', '#5a4317'] as const;
export const WOOD = ['#e2b47a', '#b77d43', '#7c4c22', '#4a2a10'] as const;
export const INK = '#5a5f6a';

/** A polyline as a path. */
export function polyPath(pts: readonly (readonly [number, number])[], close = false): SkPath {
  const p = Skia.PathBuilder.Make();
  pts.forEach(([u, v], i) => (i === 0 ? p.moveTo(u, v) : p.lineTo(u, v)));
  if (close) p.close();
  return p.build();
}

/**
 * A ROUND METAL ROD along a path (drawn in mm): under-stroke, body, a lit
 * edge offset toward the upper left, and a specular line. `pal` = 5 stops.
 */
export function Rod({ path, d, pal, shadow = true }: { path: SkPath; d: number; pal: readonly string[]; shadow?: boolean }): ReactElement {
  const o = d * 0.18;
  return (
    <Group>
      {shadow ? (
        <Group transform={[{ translateX: d * 0.5 }, { translateY: d * 0.8 }]}>
          <Path path={path} style="stroke" strokeWidth={d * 1.1} strokeCap="round" strokeJoin="round" color="#000" opacity={0.45}>
            <BlurMask blur={d * 0.7} style="normal" />
          </Path>
        </Group>
      ) : null}
      <Path path={path} style="stroke" strokeWidth={d * 1.08} strokeCap="round" strokeJoin="round" color={pal[4]} />
      <Path path={path} style="stroke" strokeWidth={d * 0.86} strokeCap="round" strokeJoin="round" color={pal[2]} />
      <Group transform={[{ translateX: -o }, { translateY: -o }]}>
        <Path path={path} style="stroke" strokeWidth={d * 0.42} strokeCap="round" strokeJoin="round" color={pal[1]} />
        <Path path={path} style="stroke" strokeWidth={d * 0.13} strokeCap="round" strokeJoin="round" color={pal[0]} opacity={0.9} />
      </Group>
    </Group>
  );
}

/** A floor band (side and front views): the floor at v = 0, below it dark. */
export function Floor({ u0, u1 }: { u0: number; u1: number }): ReactElement {
  const floor = Skia.PathBuilder.Make();
  floor.addRect(Skia.XYWHRect(u0, 0, u1 - u0, 900));
  const edge = Skia.PathBuilder.Make();
  edge.moveTo(u0, 0);
  edge.lineTo(u1, 0);
  return (
    <Group>
      <Path path={floor.build()}>
        <LinearGradient start={vec(0, 0)} end={vec(0, 80)} colors={['#202128', '#141519', '#0b0b0e']} />
      </Path>
      <Path path={edge.build()} style="stroke" strokeWidth={2.5} color="#4a4c58" />
    </Group>
  );
}

/**
 * A standing player, line art, in frame H (+x toward the audience, +y down,
 * floor y = 0, +z the player's right): chest front plane at x = −250, head
 * centre at h 1650.
 *   side  (u = x, v = y): in profile, facing +x;
 *   top   (u = x, v = z): shoulders and head from above;
 *   front (u = −z, v = y): seen from the audience.
 * `arms` adds the forearms reaching forward to two hand points.
 */
export function playerSide(hands: readonly (readonly [number, number])[] = []): SkPath {
  const p = Skia.PathBuilder.Make();
  p.moveTo(-420, -1555);
  p.cubicTo(-470, -1400, -470, -1150, -440, -950); // back
  p.lineTo(-430, -500);
  p.lineTo(-440, -20); // back leg
  p.lineTo(-330, -20);
  p.moveTo(-300, -1540);
  p.cubicTo(-250, -1420, -240, -1300, -255, -1150); // chest
  p.cubicTo(-265, -1050, -300, -980, -320, -950);
  p.moveTo(-330, -950);
  p.lineTo(-300, -500);
  p.lineTo(-260, -20); // front leg
  p.lineTo(-150, -20);
  for (const [hx, hy] of hands) {
    // A two-bone arm from the shoulder (figure review 2026-10-08): the elbow
    // where an adult upper arm and forearm meet, bent down and back — never a
    // curve that sags to the hip before it reaches the hand.
    const [eu, ev] = elbow2D(LINE_SHOULDER, [hx, hy], 1);
    p.moveTo(LINE_SHOULDER[0], LINE_SHOULDER[1]);
    p.lineTo(eu, ev);
    p.lineTo(hx, hy);
  }
  POSE_OF.set(p.build(), poseFor('side', hands));
  return p.build();
}

/** The line-art player's shoulder joint in profile (frame H). */
export const LINE_SHOULDER: readonly [number, number] = [-380, -1450];
/** The line-art arm in PROFILE (mm; drawing defaults): an adult upper arm
 *  (≈ 320) and forearm (≈ 265) seen with the elbow a little out to the side,
 *  so each reads somewhat shorter than its true length. */
export const LINE_ARM = { upper: 265, fore: 240 } as const;

/**
 * The elbow of a two-bone arm in the drawing's plane, from a shoulder to a
 * hand, bent DOWN (an arm straight down bends back, `facing` +1 = faces +u). A hand out of
 * reach straightens the arm toward it.
 */
export function elbow2D(sh: readonly [number, number], hand: readonly [number, number], facing: 1 | -1): [number, number] {
  const U = LINE_ARM.upper;
  const F = LINE_ARM.fore;
  const dx = hand[0] - sh[0];
  const dy = hand[1] - sh[1];
  const L = Math.max(1, Math.hypot(dx, dy));
  const Lc = Math.min(L, U + F - 1);
  const a = (U * U - F * F + Lc * Lc) / (2 * Lc);
  const h = Math.sqrt(Math.max(0, U * U - a * a));
  const nx = dx / L;
  const ny = dy / L;
  // Of the two perpendiculars the elbow takes the one BELOW the arm's line
  // (gravity); an arm reaching straight down bends it back (−facing).
  let px = -ny;
  let py = nx;
  if (py < -1e-6 || (Math.abs(py) <= 1e-6 && px * facing > 0)) {
    px = -px;
    py = -py;
  }
  return [sh[0] + nx * a + px * h, sh[1] + ny * a + py * h];
}

export function playerTop(hands: readonly (readonly [number, number])[] = []): SkPath {
  const p = Skia.PathBuilder.Make();
  p.addOval(Skia.XYWHRect(-470, -240, 230, 480), false, 1);
  for (const [hx, hz] of hands) {
    const sz = hz >= 0 ? 200 : -200;
    p.moveTo(-330, sz);
    p.cubicTo(-250, sz * 1.05, (hx - 250) / 2, (hz + sz) / 2, hx, hz);
  }
  POSE_OF.set(p.build(), poseFor('top', hands));
  return p.build();
}

export function playerFront(hands: readonly (readonly [number, number])[] = []): SkPath {
  const p = Skia.PathBuilder.Make();
  p.moveTo(-210, -1460);
  p.cubicTo(-120, -1500, 120, -1500, 210, -1460); // shoulders
  p.moveTo(-190, -1440);
  p.lineTo(-160, -950);
  p.lineTo(160, -950);
  p.lineTo(190, -1440); // torso
  p.moveTo(-120, -950);
  p.lineTo(-120, -20);
  p.moveTo(120, -950);
  p.lineTo(120, -20);
  for (const [hu, hv] of hands) {
    const su = hu >= 0 ? 210 : -210;
    p.moveTo(su, -1450);
    p.cubicTo(su * 1.15, -1250, (su + hu) / 2, hv + 120, hu, hv);
  }
  POSE_OF.set(p.build(), poseFor('front', hands));
  return p.build();
}

/** Which head the line-art player wears: the view it is drawn in. */
export type PlayerHeadView = 'side' | 'top' | 'front';
/** Each view's head centre on the line-art player (frame H). */
const HEAD_AT: Record<PlayerHeadView, readonly [number, number]> = { side: [-360, -1650], top: [-360, 0], front: [0, -1650] };
const headCache = new Map<string, SkPath>();
/** The figure's head (PlayerFigure geometry, an adult head, r 100 mm),
 *  centred on the origin: side faces +x, top's nose +v (turned when drawn),
 *  front face-on; the neck runs down into the shoulder line. Built once. */
function headFill(view: PlayerHeadView): SkPath {
  const hit = headCache.get(view);
  if (hit) return hit;
  const c = pt(0, 0);
  const fill = view === 'side' ? headProfile(c, 100, 175, 1).fill : view === 'front' ? headFront(c, 100, 185).fill : headAbove(c, 100).fill;
  headCache.set(view, fill);
  return fill;
}

/**
 * The line-art player's HEAD: the figure's own skin silhouette (head fix
 * 2026-10-08 — a head ON A BODY is PlayerFigure's FigureHead, never a circle
 * and never the line-art icon), at the same quiet weight as the line art.
 * `at` overrides the view's head centre (a figure with its own pose).
 */
export function PlayerHead({ view, at, faint = false }: { view: PlayerHeadView; at?: readonly [number, number]; faint?: boolean }): ReactElement {
  const [u, v] = at ?? HEAD_AT[view];
  return (
    <Group opacity={faint ? 0.5 : 0.8} transform={[{ translateX: u }, { translateY: v }, ...(view === 'top' ? [{ rotate: -Math.PI / 2 }] : [])]}>
      <FigureHead fill={headFill(view)} />
    </Group>
  );
}

/** The player's line art, drawn quietly behind the instrument, and its head
 *  (`head`: the view the path was built in — playerSide/Top/Front). */
export function PlayerInk({ path, faint = false, head, headAt }: { path: SkPath; faint?: boolean; head?: PlayerHeadView; headAt?: readonly [number, number] }): ReactElement {
  const fig = POSE_OF.get(path);
  if (fig) {
    // The whole figure, quiet: the instrument stays the subject (charter §6).
    return (
      <Group opacity={faint ? 0.55 : 0.85}>
        <PlayerBehind pose={fig.pose} />
        <PlayerInFront pose={fig.pose} hands={fig.hands} />
      </Group>
    );
  }
  return (
    <Group>
      <Path path={path} style="stroke" strokeWidth={9} strokeCap="round" strokeJoin="round" color={INK} opacity={faint ? 0.35 : 0.6} />
      {head ? <PlayerHead view={head} at={headAt} faint={faint} /> : null}
    </Group>
  );
}

/**
 * A hand from the side, line art, pinching a strap or a clip at (u, v):
 * the fingers curled over the top, the thumb under — about life size (a
 * palm ~80 mm). `flip` mirrors it (a hand from the other side).
 */
export function handPinch(u: number, v: number, flip = false): SkPath {
  const s = flip ? -1 : 1;
  const p = Skia.PathBuilder.Make();
  // the back of the hand and the wrist, coming down from the arm
  p.moveTo(u + s * 95, v - 70);
  p.cubicTo(u + s * 70, v - 60, u + s * 40, v - 48, u + s * 18, v - 30);
  // curled fingers over the top, ending at the pinch
  p.cubicTo(u + s * 4, v - 22, u - s * 10, v - 18, u - s * 8, v - 6);
  p.cubicTo(u - s * 6, v + 2, u + s * 2, v + 4, u + s * 6, v);
  // the thumb underneath, back to the palm
  p.moveTo(u + s * 6, v + 6);
  p.cubicTo(u + s * 20, v + 18, u + s * 48, v + 10, u + s * 70, v - 12);
  p.lineTo(u + s * 100, v - 30);
  return p.build();
}

/** A hand's line art: a little stronger than the body's, still quiet. */
export function HandInk({ path }: { path: SkPath }): ReactElement {
  return <Path path={path} style="stroke" strokeWidth={3.2} strokeCap="round" strokeJoin="round" color="#9aa0ad" opacity={0.75} />;
}

/** A highlight halo for a tapped part (amber, under the part). */
export const HIGHLIGHT = '#ffc64d';
