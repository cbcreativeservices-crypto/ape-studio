/**
 * Pro Audio Safety Lab, page group A drawings — the real OBJECTS the plan
 * views are built from (art pass 2026-12-01, matched to the approved Miking
 * Kick Drum standard, charter §12, and the Grounding finish kit): rooms with
 * walls, stage decks with their lip, theater seats, aisle runners, road cases
 * with extrusions, ball corners, latches and recessed grips, a mix console,
 * cable with connectors, cable protectors, exit doors with a push bar, a
 * truss with a fixture, trucks, ramps, a lift truck and painted floor lanes.
 *
 * Light from the upper left, layered shading, soft contact shadows and one
 * stroke hierarchy (outline 0.9, edge 0.6, fine 0.4) — the Grounding kit's
 * Body / Shadow / Recess / Screw / Jacket are reused, not copied. Static
 * shapes only: no motion, no sound. Every object keeps the color its KEY
 * swatch names (aisle blue-gray, cable orange, exit green, case gray…).
 * People are NOT drawn here: they stay plan-view position marks (parts.tsx).
 */
import type { ReactNode } from 'react';
import { BlurMask, Circle, DashPathEffect, Group, Line, LinearGradient, Path, RadialGradient, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { Body, JACKET, Jacket, Recess, Screw, Shadow, mkP, type JacketInk } from '../../../grounding/art/sharedB/finish';
import { SA_INK, type Box } from './ink';

/* ── material ramps for the safety drawings ─────────────────────────────── */
export const SMAT = {
  /** Road-case laminate (the KEY's case gray). */
  caseGray: ['#555963', '#41444c', '#33363d', '#26282e'],
  /** Black road-case laminate. */
  caseBlack: ['#3c3f46', '#2a2c32', '#1d1e22', '#141518'],
  /** Aluminum extrusion. */
  alu: ['#e3e6ec', '#b6bbc4', '#8d929c'],
  /** Stage deck (painted black ply, worn). */
  deck: ['#2c261c', '#221d15', '#19150f', '#130f0b'],
  /** Concrete floor. */
  concrete: ['#1c1e23', '#17191d', '#131418', '#101114'],
  /** A dark carpet. */
  carpet: ['#1a1c22', '#15171c', '#121318'],
  /** Truck body (white box trailer in the dark). */
  truck: ['#b9bdc6', '#9a9ea8', '#7c808a', '#61656e'],
  /** Diamond-plate steel. */
  plate: ['#8a8f99', '#6b707a', '#545861', '#41444c'],
} as const;

const f2 = (n: number) => n.toFixed(2);

/* ── rooms ──────────────────────────────────────────────────────────────── */

/** A room in plan: the floor (concrete, wood or carpet, lit from the upper
 *  left) with its texture, inside walls `wall` thick (dark wall poché with a
 *  lit inner face). Door gaps are cut by the caller (DoorGap). */
export function Room({ b, wall = 4, floor = 'concrete' }: { b: Box; wall?: number; floor?: 'concrete' | 'wood' | 'carpet' }) {
  const ramp = floor === 'carpet' ? SMAT.carpet : SMAT.concrete;
  const ix = b.x + wall;
  const iy = b.y + wall;
  const iw = b.w - 2 * wall;
  const ih = b.h - 2 * wall;
  let tex = '';
  if (floor === 'concrete') {
    // saw-cut control joints on a 48-unit grid
    for (let x = ix + 48; x < ix + iw - 4; x += 48) tex += `M${f2(x)} ${f2(iy)} L${f2(x)} ${f2(iy + ih)} `;
    for (let y = iy + 48; y < iy + ih - 4; y += 48) tex += `M${f2(ix)} ${f2(y)} L${f2(ix + iw)} ${f2(y)} `;
  } else if (floor === 'wood') {
    // long boards running across the room; butt joints staggered row to row
    let row = 0;
    for (let y = iy + 8; y < iy + ih; y += 8, row++) {
      tex += `M${f2(ix)} ${f2(y)} L${f2(ix + iw)} ${f2(y)} `;
      for (let x = ix + ((row * 37) % 90) + 20; x < ix + iw; x += 90) tex += `M${f2(x)} ${f2(y - 8)} L${f2(x)} ${f2(y)} `;
    }
  }
  return (
    <Group>
      {/* the walls: a solid poché band */}
      <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={3}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + b.w * 0.4, b.y + b.h)} colors={['#3d4048', '#30333a', '#26282e']} />
      </RoundedRect>
      {/* the floor */}
      <Rect x={ix} y={iy} width={iw} height={ih}>
        <LinearGradient start={vec(ix, iy)} end={vec(ix + iw * 0.5, iy + ih)} colors={[...ramp]} />
      </Rect>
      <Rect x={ix} y={iy} width={iw} height={ih}>
        <RadialGradient c={vec(ix + iw * 0.3, iy + ih * 0.25)} r={Math.max(iw, ih) * 0.75} colors={['rgba(255,255,255,0.035)', 'rgba(255,255,255,0)']} />
      </Rect>
      {tex ? <Path path={mkP(tex)} style="stroke" strokeWidth={0.4} color={floor === 'wood' ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.05)'} /> : null}
      {/* the walls cast a soft shadow onto the floor along their lower-right faces */}
      <Rect x={ix} y={iy} width={iw} height={2.2} color="rgba(0,0,0,0.45)">
        <BlurMask blur={1.6} style="normal" />
      </Rect>
      <Rect x={ix} y={iy} width={2.2} height={ih} color="rgba(0,0,0,0.45)">
        <BlurMask blur={1.6} style="normal" />
      </Rect>
      {/* the walls' faces: lit edge inside, crisp outline outside */}
      <Rect x={ix - 0.3} y={iy - 0.3} width={iw + 0.6} height={ih + 0.6} style="stroke" strokeWidth={0.6} color="rgba(0,0,0,0.85)" />
      <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={3} style="stroke" strokeWidth={0.9} color="#0b0c0f" />
      <Line p1={vec(b.x + 3, b.y + 0.9)} p2={vec(b.x + b.w - 3, b.y + 0.9)} color="rgba(255,255,255,0.14)" strokeWidth={0.6} />
    </Group>
  );
}

/** A door opening cut through a wall (vertical wall when `vertical`). The
 *  floor color shows through; the jambs are drawn as steel frame ends. */
export function DoorGap({ x, y, len, wall, vertical = true, floor = SMAT.concrete[1] }: { x: number; y: number; len: number; wall: number; vertical?: boolean; floor?: string }) {
  const r = vertical ? { x, y, w: wall, h: len } : { x, y, w: len, h: wall };
  const jamb = vertical
    ? [
        { x, y: y - 1, w: wall, h: 2 },
        { x, y: y + len - 1, w: wall, h: 2 },
      ]
    : [
        { x: x - 1, y, w: 2, h: wall },
        { x: x + len - 1, y, w: 2, h: wall },
      ];
  return (
    <Group>
      <Rect x={r.x} y={r.y} width={r.w} height={r.h} color={floor} />
      {jamb.map((j, i) => (
        <Rect key={i} x={j.x} y={j.y} width={j.w} height={j.h} color="#8d929c" />
      ))}
    </Group>
  );
}

/** An exit door in plan, closed in its frame: the leaf (green, the KEY's exit
 *  color), its hinge knuckles, the push bar across the inside face and the
 *  lit EXIT sign plate on the wall above it. `inside` is the room side. */
export function ExitDoor({ x, y, len, thick = 4, vertical = true, inside = -1 }: { x: number; y: number; len: number; thick?: number; vertical?: boolean; inside?: -1 | 1 }) {
  // the leaf
  const leaf = vertical ? { x, y, w: thick, h: len } : { x, y, w: len, h: thick };
  const barOff = inside < 0 ? -2.4 : thick + 1;
  const bar = vertical ? { x: x + barOff, y: y + len * 0.14, w: 1.4, h: len * 0.72 } : { x: x + len * 0.14, y: y + barOff, w: len * 0.72, h: 1.4 };
  // the sign is wall-mounted just beyond the door's top jamb, on the room face
  const sign = vertical ? { x: x + (inside < 0 ? -2.6 : thick - 0.4), y: y - 9, w: 3, h: 6.5 } : { x: x - 9, y: y + (inside < 0 ? -2.6 : thick - 0.4), w: 6.5, h: 3 };
  return (
    <Group>
      <Rect x={leaf.x} y={leaf.y} width={leaf.w} height={leaf.h}>
        <LinearGradient start={vec(leaf.x, leaf.y)} end={vec(leaf.x + leaf.w, leaf.y + leaf.h)} colors={['#7dffa4', SA_INK.exit, '#2fae59']} />
      </Rect>
      <Rect x={leaf.x} y={leaf.y} width={leaf.w} height={leaf.h} style="stroke" strokeWidth={0.6} color="#0b2e17" />
      {/* hinge knuckles at the top end */}
      {[0.08, 0.5, 0.92].map((t) => (vertical ? <Rect key={t} x={x - 0.6} y={y + len * t - 1} width={thick + 1.2} height={2} color="#c9ccd2" /> : <Rect key={t} x={x + len * t - 1} y={y - 0.6} width={2} height={thick + 1.2} color="#c9ccd2" />))}
      {/* the push bar */}
      <RoundedRect x={bar.x} y={bar.y} width={bar.w} height={bar.h} r={0.7}>
        <LinearGradient start={vec(bar.x, bar.y)} end={vec(bar.x + bar.w, bar.y + bar.h)} colors={[...SMAT.alu]} />
      </RoundedRect>
      <RoundedRect x={bar.x} y={bar.y} width={bar.w} height={bar.h} r={0.7} style="stroke" strokeWidth={0.4} color="#2a2c31" />
      {/* the EXIT sign plate (seen from above, on the wall), with its glow */}
      <Rect x={sign.x - 2} y={sign.y - 2} width={sign.w + 4} height={sign.h + 4} color="rgba(91,255,133,0.28)">
        <BlurMask blur={3} style="normal" />
      </Rect>
      <Rect x={sign.x} y={sign.y} width={sign.w} height={sign.h} color={SA_INK.exit} />
      <Rect x={sign.x} y={sign.y} width={sign.w} height={sign.h} style="stroke" strokeWidth={0.4} color="#0b2e17" />
    </Group>
  );
}

/* ── stage ──────────────────────────────────────────────────────────────── */

/** A stage deck in plan: black-painted platforms with their seams, worn
 *  grain, a white gaffer edge line along the front lip, and the shadow the
 *  raised deck casts on the floor in front of it. */
export function StageDeck({ b, seam = 40, lip = true, r = 3 }: { b: Box; seam?: number; lip?: boolean; r?: number }) {
  let seams = '';
  for (let x = b.x + seam; x < b.x + b.w - 3; x += seam) seams += `M${f2(x)} ${f2(b.y)} L${f2(x)} ${f2(b.y + b.h)} `;
  for (let y = b.y + seam / 2; y < b.y + b.h - 3; y += seam / 2) seams += `M${f2(b.x)} ${f2(y)} L${f2(b.x + b.w)} ${f2(y)} `;
  let grain = '';
  for (let y = b.y + 3; y < b.y + b.h - 1; y += 3.2) grain += `M${f2(b.x + 2)} ${f2(y)} L${f2(b.x + b.w - 2)} ${f2(y + 0.4)} `;
  return (
    <Group>
      {/* the deck is raised: its shadow falls on the floor below and to the right */}
      <Shadow x={b.x} y={b.y} w={b.w} h={b.h} r={r} blur={3.5} dx={1.6} dy={3} opacity={0.7} />
      <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={r}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + b.w * 0.35, b.y + b.h)} colors={[...SMAT.deck]} />
      </RoundedRect>
      <Group clip={{ x: b.x, y: b.y, width: b.w, height: b.h }}>
        <Path path={mkP(grain)} style="stroke" strokeWidth={0.3} color="rgba(255,235,200,0.035)" />
        <Path path={mkP(seams)} style="stroke" strokeWidth={0.5} color="rgba(0,0,0,0.45)" />
      </Group>
      {lip ? (
        <Group>
          {/* the front lip: a lit nosing and a white gaffer line just behind it */}
          <Rect x={b.x + 1} y={b.y + b.h - 2.2} width={b.w - 2} height={2.2} color="#3f382b" />
          <Line p1={vec(b.x + 2, b.y + b.h - 4)} p2={vec(b.x + b.w - 2, b.y + b.h - 4)} color="rgba(240,240,236,0.75)" strokeWidth={0.9} />
        </Group>
      ) : null}
      <Path path={mkP(`M${b.x + 0.7} ${b.y + b.h - r} L${b.x + 0.7} ${b.y + r} Q${b.x + 0.7} ${b.y + 0.7} ${b.x + r} ${b.y + 0.7} L${b.x + b.w - r} ${b.y + 0.7}`)} style="stroke" strokeWidth={0.7} color="rgba(255,240,210,0.16)" />
      <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={r} style="stroke" strokeWidth={0.9} color={SA_INK.stageEdge} />
    </Group>
  );
}

/** A box truss span in plan (two top chords and the zigzag lacing between
 *  them), with its end plates. Runs horizontally from x0 to x1 at center y. */
export function TrussSpan({ x0, x1, y, depth = 7 }: { x0: number; x1: number; y: number; depth?: number }) {
  const t = y - depth / 2;
  const bt = y + depth / 2;
  let lace = `M${x0} ${t}`;
  let up = false;
  for (let x = x0 + depth; x <= x1; x += depth) {
    lace += ` L${f2(x)} ${up ? t : bt}`;
    up = !up;
  }
  return (
    <Group>
      <Line p1={vec(x0 + 1.5, bt + 2.6)} p2={vec(x1 + 1.5, bt + 2.6)} color="rgba(0,0,0,0.45)" strokeWidth={2.4} />
      <Path path={mkP(lace)} style="stroke" strokeWidth={0.7} color="#8d929c" />
      {[t, bt].map((cy) => (
        <Group key={cy}>
          <Line p1={vec(x0, cy)} p2={vec(x1, cy)} color="#2a2c31" strokeWidth={2.2} />
          <Line p1={vec(x0, cy)} p2={vec(x1, cy)} color="#b6bbc4" strokeWidth={1.4} />
          <Line p1={vec(x0, cy - 0.4)} p2={vec(x1, cy - 0.4)} color="rgba(255,255,255,0.6)" strokeWidth={0.4} />
        </Group>
      ))}
      {[x0, x1].map((x) => (
        <Rect key={x} x={x - 1} y={t - 1.6} width={2} height={depth + 3.2} color="#6b707a" />
      ))}
    </Group>
  );
}

/** An overhead fixture in plan, hung under a truss: the yoke (its frame in
 *  the KEY's amber), the head with its lens, the hanging clamp on the chord
 *  and a secondary cable that is NOT clipped (dangling end). */
export function OverheadFixture({ b, chordY }: { b: Box; chordY: number }) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  return (
    <Group>
      <Shadow x={b.x} y={b.y} w={b.w} h={b.h} r={2} blur={2.5} dx={2} dy={3.5} opacity={0.6} />
      {/* yoke frame */}
      <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={2}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x, b.y + b.h)} colors={['#3a3020', '#2b2410', '#1d180b']} />
      </RoundedRect>
      <RoundedRect x={b.x + 0.7} y={b.y + 0.7} width={b.w - 1.4} height={b.h - 1.4} r={2} style="stroke" strokeWidth={1.4} color={SA_INK.title} />
      {/* the head: a can with cooling fins and its lens at the front */}
      <RoundedRect x={cx - b.w * 0.3} y={cy - b.h * 0.26} width={b.w * 0.6} height={b.h * 0.52} r={1.5}>
        <LinearGradient start={vec(cx, cy - b.h * 0.26)} end={vec(cx, cy + b.h * 0.26)} colors={['#5a5f69', '#2c2e34', '#15161a']} />
      </RoundedRect>
      {[-0.18, -0.06, 0.06, 0.18].map((t) => (
        <Line key={t} p1={vec(cx + b.w * t, cy - b.h * 0.24)} p2={vec(cx + b.w * t, cy + b.h * 0.24)} color="rgba(0,0,0,0.6)" strokeWidth={0.4} />
      ))}
      <Circle cx={cx + b.w * 0.3} cy={cy} r={b.h * 0.24} color="#0b0c0f" />
      <Circle cx={cx + b.w * 0.3} cy={cy} r={b.h * 0.18}>
        <RadialGradient c={vec(cx + b.w * 0.27, cy - b.h * 0.06)} r={b.h * 0.22} colors={['#e9eef5', '#7c8693', '#2a2f36']} />
      </Circle>
      {/* the hanging clamp up to the truss chord, and the unclipped secondary cable */}
      <Rect x={cx - 1.6} y={chordY - 1.6} width={3.2} height={b.y - chordY + 1.6} color="#a9aeb7" />
      <Screw x={cx} y={chordY} r={1.4} slot />
      <Path path={mkP(`M${cx + 3} ${b.y} C${cx + 6} ${chordY - 2} ${cx + 10} ${chordY - 1} ${cx + 11} ${b.y - 1.5}`)} style="stroke" strokeWidth={0.6} color="#d9dce2" />
      <Circle cx={cx + 11} cy={b.y - 1.5} r={0.9} color="#d9dce2" />
    </Group>
  );
}

/* ── seating and aisles ─────────────────────────────────────────────────── */

/** A closed rounded box as SVG path text. */
const boxD = (x: number, y: number, w: number, h: number, r: number) =>
  `M${f2(x + r)} ${f2(y)} h${f2(w - 2 * r)} a${r} ${r} 0 0 1 ${r} ${r} v${f2(h - 2 * r)} a${r} ${r} 0 0 1 ${-r} ${r} h${f2(2 * r - w)} a${r} ${r} 0 0 1 ${-r} ${-r} v${f2(2 * r - h)} a${r} ${r} 0 0 1 ${r} ${-r} Z `;

/** A row of theater seats in plan, facing up (toward the stage): each seat a
 *  cushion with its back along the lower edge and an arm divider between.
 *  `fast`: the Lesson 1 room (owner answers F5 and N9, 2026-12-20). */
export function SeatRow({ b, pitch = 9.4, fast = false }: { b: Box; pitch?: number; fast?: boolean }) {
  const n = Math.max(1, Math.floor(b.w / pitch));
  const sw = b.w / n;
  if (fast) {
    // F5 (Lesson 1 speed-up): the whole row as four shapes (every cushion, every back, every highlight, every
    // arm divider) instead of four per seat, and a shadow with no blur.
    let cushions = '';
    let backs = '';
    let shine = '';
    let arms = '';
    for (let i = 0; i < n; i++) {
      const x = b.x + i * sw;
      cushions += boxD(x + 0.9, b.y, sw - 1.8, b.h * 0.66, 1.6);
      backs += boxD(x + 0.5, b.y + b.h * 0.62, sw - 1, b.h * 0.38, 1.2);
      shine += `M${f2(x + 1.2)} ${f2(b.y + 0.5)} H${f2(x + sw - 1.2)} `;
      if (i > 0) arms += `M${f2(x - 0.45)} ${f2(b.y + 0.6)} h0.9 v${f2(b.h - 1)} h-0.9 Z `;
    }
    return (
      <Group>
        <RoundedRect x={b.x + 0.8} y={b.y + 1.2} width={b.w} height={b.h} r={1.5} color="rgba(0,0,0,0.42)" />
        <Path path={mkP(cushions)}>
          <LinearGradient start={vec(b.x, b.y)} end={vec(b.x, b.y + b.h * 0.66)} colors={['#3a3e47', '#2a2d34']} />
        </Path>
        <Path path={mkP(backs)}>
          <LinearGradient start={vec(b.x, b.y + b.h * 0.62)} end={vec(b.x, b.y + b.h)} colors={['#464a54', '#1e2026']} />
        </Path>
        <Path path={mkP(shine)} style="stroke" strokeWidth={0.4} color="rgba(255,255,255,0.12)" />
        {arms ? <Path path={mkP(arms)} color="#121318" /> : null}
      </Group>
    );
  }
  const out: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const x = b.x + i * sw;
    out.push(
      <Group key={i}>
        <RoundedRect x={x + 0.9} y={b.y} width={sw - 1.8} height={b.h * 0.66} r={1.6}>
          <LinearGradient start={vec(x, b.y)} end={vec(x, b.y + b.h * 0.66)} colors={['#3a3e47', '#2a2d34']} />
        </RoundedRect>
        <RoundedRect x={x + 0.5} y={b.y + b.h * 0.62} width={sw - 1} height={b.h * 0.38} r={1.2}>
          <LinearGradient start={vec(x, b.y + b.h * 0.62)} end={vec(x, b.y + b.h)} colors={['#464a54', '#1e2026']} />
        </RoundedRect>
        <Line p1={vec(x + 1.2, b.y + 0.5)} p2={vec(x + sw - 1.2, b.y + 0.5)} color="rgba(255,255,255,0.12)" strokeWidth={0.4} />
      </Group>,
    );
    if (i > 0) out.push(<Rect key={`d${i}`} x={x - 0.45} y={b.y + 0.6} width={0.9} height={b.h - 1} color="#121318" />);
  }
  return (
    <Group>
      <Shadow x={b.x} y={b.y} w={b.w} h={b.h} r={1.5} blur={1.4} dx={0.8} dy={1.2} opacity={0.5} />
      {out}
    </Group>
  );
}

/** An aisle runner in plan: the KEY's blue-gray carpet with a woven texture,
 *  its bound edges and the low aisle lights set into the seat ends. */
export function AisleRunner({ b, lights = true, fast = false }: { b: Box; lights?: boolean; fast?: boolean }) {
  let weave = '';
  for (let t = -b.h; t < b.w; t += 3.4) weave += `M${f2(b.x + Math.max(0, t))} ${f2(b.y + Math.max(0, -t))} L${f2(b.x + Math.min(b.w, t + b.h))} ${f2(b.y + Math.min(b.h, b.w - t))} `;
  const dots: ReactNode[] = [];
  if (lights) {
    for (let y = b.y + 14; y < b.y + b.h - 6; y += 26) {
      for (const x of [b.x + 2.4, b.x + b.w - 2.4]) {
        dots.push(
          <Group key={`${x}-${y}`}>
            {fast ? (
              // F5: the glow as a soft-edged gradient disc, no blur pass
              <Circle cx={x} cy={y} r={4.4}>
                <RadialGradient c={vec(x, y)} r={4.4} colors={['rgba(190,214,255,0.17)', 'rgba(190,214,255,0.08)', 'rgba(190,214,255,0)']} />
              </Circle>
            ) : (
              <Circle cx={x} cy={y} r={3.2} color="rgba(190,214,255,0.16)">
                <BlurMask blur={2} style="normal" />
              </Circle>
            )}
            <Circle cx={x} cy={y} r={0.9} color="#d7e4ff" />
          </Group>,
        );
      }
    }
  }
  return (
    <Group>
      <Rect x={b.x} y={b.y} width={b.w} height={b.h}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + b.w, b.y + b.h * 0.3)} colors={['#222a37', '#1d2430', '#18202a']} />
      </Rect>
      <Group clip={{ x: b.x, y: b.y, width: b.w, height: b.h }}>
        <Path path={mkP(weave)} style="stroke" strokeWidth={0.3} color="rgba(160,190,230,0.07)" />
      </Group>
      <Rect x={b.x + 0.6} y={b.y} width={1.2} height={b.h} color="#5a6a80" />
      <Rect x={b.x + b.w - 1.8} y={b.y} width={1.2} height={b.h} color="#5a6a80" />
      <Rect x={b.x} y={b.y} width={b.w} height={b.h} style="stroke" strokeWidth={0.6} color="#3c4a5c" />
      {dots}
    </Group>
  );
}

/* ── equipment ──────────────────────────────────────────────────────────── */

/** A road case in plan: laminate body (the KEY's case gray), aluminum edge
 *  extrusion, chrome ball corners, two butterfly latches on the front, a
 *  recessed spring grip at each end, and a dark stencil plate where its
 *  label sits. `edge` tints the extrusion (a flagged case reads red). */
export function RoadCase({ b, black = false, edge, plate = true }: { b: Box; black?: boolean; edge?: string; plate?: boolean }) {
  const s = Math.min(b.w, b.h);
  const cr = Math.max(1.6, Math.min(3.2, s * 0.16));
  const long = b.w >= b.h;
  const grip = long
    ? [
        { x: b.x + 2.2, y: b.y + b.h / 2 - s * 0.24, w: 1.8, h: s * 0.48 },
        { x: b.x + b.w - 4, y: b.y + b.h / 2 - s * 0.24, w: 1.8, h: s * 0.48 },
      ]
    : [
        { x: b.x + b.w / 2 - s * 0.24, y: b.y + 2.2, w: s * 0.48, h: 1.8 },
        { x: b.x + b.w / 2 - s * 0.24, y: b.y + b.h - 4, w: s * 0.48, h: 1.8 },
      ];
  const latches = long ? [b.x + b.w * 0.3, b.x + b.w * 0.7] : [b.y + b.h * 0.3, b.y + b.h * 0.7];
  return (
    <Group>
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={1.6} ramp={black ? SMAT.caseBlack : SMAT.caseGray} />
      {/* the aluminum extrusion around the lid */}
      <RoundedRect x={b.x + 0.9} y={b.y + 0.9} width={b.w - 1.8} height={b.h - 1.8} r={1.2} style="stroke" strokeWidth={1.3}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + b.w, b.y + b.h)} colors={edge ? [edge, edge] : [...SMAT.alu]} />
      </RoundedRect>
      <RoundedRect x={b.x + 1.9} y={b.y + 1.9} width={b.w - 3.8} height={b.h - 3.8} r={0.8} style="stroke" strokeWidth={0.4} color="rgba(0,0,0,0.7)" />
      {/* the recessed spring grips */}
      {grip.map((g, i) => (
        <Group key={i}>
          <Recess x={g.x} y={g.y} w={g.w} h={g.h} r={0.8} />
          <RoundedRect x={g.x + (long ? 0.4 : 0)} y={g.y + (long ? 0 : 0.4)} width={long ? 1 : g.w} height={long ? g.h : 1} r={0.5} color="#9aa0aa" />
        </Group>
      ))}
      {/* butterfly latches along the front (lower) edge, or the right edge */}
      {latches.map((t) =>
        long ? (
          <RoundedRect key={t} x={t - 1.8} y={b.y + b.h - 2.6} width={3.6} height={2.2} r={0.6} color="#d7dbe2" />
        ) : (
          <RoundedRect key={t} x={b.x + b.w - 2.6} y={t - 1.8} width={2.2} height={3.6} r={0.6} color="#d7dbe2" />
        ),
      )}
      {/* chrome ball corners */}
      {[
        [b.x + cr * 0.75, b.y + cr * 0.75],
        [b.x + b.w - cr * 0.75, b.y + cr * 0.75],
        [b.x + cr * 0.75, b.y + b.h - cr * 0.75],
        [b.x + b.w - cr * 0.75, b.y + b.h - cr * 0.75],
      ].map(([x, y]) => (
        <Group key={`${x}-${y}`}>
          <Circle cx={x} cy={y} r={cr}>
            <RadialGradient c={vec(x - cr * 0.4, y - cr * 0.45)} r={cr * 1.6} colors={['#ffffff', '#b9bec7', '#5d626b']} />
          </Circle>
          <Circle cx={x} cy={y} r={cr} style="stroke" strokeWidth={0.35} color="#1b1c20" />
        </Group>
      ))}
      {plate && b.h >= 12 && b.w >= 18 ? <RoundedRect x={b.x + b.w * 0.18} y={b.y + b.h * 0.18} width={b.w * 0.64} height={Math.min(11, b.h * 0.52)} r={1} color="rgba(8,9,11,0.55)" /> : null}
    </Group>
  );
}

/** A mix console in plan: chassis, meter bridge with LED ladders, channel
 *  strips (knobs and fader slots with caps at their set positions), a master
 *  section with its screen, and a dark name strip where its label sits. */
export function Console({ b, label = true, plateY = 4 }: { b: Box; label?: boolean; plateY?: number }) {
  const bridgeH = b.h * 0.2;
  const master = b.w * 0.2;
  const stripW = (b.w - master - 3) / Math.max(1, Math.round((b.w - master - 3) / 4));
  const n = Math.round((b.w - master - 3) / stripW);
  const sx0 = b.x + 1.5;
  const top = b.y + bridgeH + 1;
  const bot = b.y + b.h - 1.2;
  const caps = [0.55, 0.4, 0.62, 0.35, 0.5, 0.7, 0.45, 0.58, 0.42, 0.66, 0.5, 0.38];
  const strips: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const cx = sx0 + i * stripW + stripW / 2;
    const slotTop = top + (bot - top) * 0.42;
    const capY = slotTop + (bot - slotTop - 1.6) * caps[i % caps.length];
    strips.push(
      <Group key={i}>
        {i > 0 ? <Line p1={vec(sx0 + i * stripW, top)} p2={vec(sx0 + i * stripW, bot)} color="rgba(0,0,0,0.5)" strokeWidth={0.3} /> : null}
        {[0.08, 0.22].map((t) => (
          <Circle key={t} cx={cx} cy={top + (bot - top) * t + 0.8} r={0.75} color={t < 0.1 ? '#c94a3a' : '#c9ccd2'} />
        ))}
        <Rect x={cx - 0.35} y={slotTop} width={0.7} height={bot - slotTop} color="#050506" />
        <Rect x={cx - 1.2} y={capY} width={2.4} height={1.6} color="#e9eaee" />
      </Group>,
    );
  }
  const mx = b.x + b.w - master - 0.5;
  return (
    <Group>
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={1.8} ramp={['#4d515b', '#3a3d45', '#2c2f36', '#212329']} outline="#0b0c0f" />
      {/* the meter bridge */}
      <Rect x={b.x + 1} y={b.y + 1} width={b.w - 2} height={bridgeH} color="#14161a" />
      {Array.from({ length: n }, (_, i) => {
        const cx = sx0 + i * stripW + stripW / 2;
        return [0, 1, 2].map((j) => <Rect key={`${i}-${j}`} x={cx - 0.6} y={b.y + 1.5 + j * (bridgeH / 3.2)} width={1.2} height={bridgeH / 4.5} color={j === 0 ? '#ffb347' : '#5bff85'} opacity={j === 0 ? 0.55 : 0.85} />);
      })}
      {strips}
      {/* the master section and its screen */}
      <Rect x={mx} y={top} width={master} height={bot - top} color="#26282e" />
      <Rect x={mx + 1} y={top + 1} width={master - 2} height={(bot - top) * 0.36} color="#0d2236" />
      <Rect x={mx + 1} y={top + 1} width={master - 2} height={(bot - top) * 0.36} style="stroke" strokeWidth={0.4} color="#5bb0ff" opacity={0.6} />
      {label ? <RoundedRect x={b.x + 1.5} y={b.y + plateY} width={b.w - 3} height={11} r={1.2} color="rgba(8,9,11,0.8)" /> : null}
    </Group>
  );
}

/** A cable run along an SVG path in the KEY's cable orange (a round jacket
 *  with sheen and shadow), with a connector barrel at each end when `ends`
 *  gives the two end points and their directions. */
export function CableRun({ d, w = 2.6, ink = CABLE_INK, ends }: { d: string; w?: number; ink?: JacketInk; ends?: readonly { x: number; y: number; dx: number; dy: number }[] }) {
  return (
    <Group>
      <Jacket d={d} w={w} ink={ink} />
      {(ends ?? []).map((e, i) => (
        <Connector key={i} {...e} w={w} />
      ))}
    </Group>
  );
}
export const CABLE_INK: JacketInk = { base: SA_INK.cable, edge: '#5a3406', lite: 'rgba(255,226,180,0.75)' };
export { JACKET };

/** An XLR-style connector barrel at a cable end, pointing along (dx, dy). */
export function Connector({ x, y, dx, dy, w = 2.6 }: { x: number; y: number; dx: number; dy: number; w?: number }) {
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const L = w * 2.6;
  const r = w * 0.95;
  const p = `M${f2(x - uy * r)} ${f2(y + ux * r)} L${f2(x - uy * r + ux * L)} ${f2(y + ux * r + uy * L)} L${f2(x + uy * r + ux * L)} ${f2(y - ux * r + uy * L)} L${f2(x + uy * r)} ${f2(y - ux * r)} Z`;
  return (
    <Group>
      <Path path={mkP(p)} color="#c9ccd2" />
      <Path path={mkP(p)} style="stroke" strokeWidth={0.4} color="#2a2c31" />
      <Line p1={vec(x + ux * L * 0.35 - uy * r, y + uy * L * 0.35 + ux * r)} p2={vec(x + ux * L * 0.35 + uy * r, y + uy * L * 0.35 - ux * r)} color="#5d626b" strokeWidth={0.5} />
    </Group>
  );
}

/** A cable protector (cable ramp) in plan: yellow lid over the channels,
 *  black ramps either side, and the lid's ribbing. `along` is the direction
 *  the cable runs ('v' = up/down). */
export function CableProtector({ b, along = 'v' }: { b: Box; along?: 'v' | 'h' }) {
  const vert = along === 'v';
  // the ramps are the two long sides parallel to the cable
  const lid = vert ? { x: b.x + b.w * 0.25, y: b.y, w: b.w * 0.5, h: b.h } : { x: b.x, y: b.y + b.h * 0.25, w: b.w, h: b.h * 0.5 };
  let ribs = '';
  if (vert) for (let y = lid.y + 1.6; y < lid.y + lid.h - 0.8; y += 1.8) ribs += `M${f2(lid.x + 0.6)} ${f2(y)} L${f2(lid.x + lid.w - 0.6)} ${f2(y)} `;
  else for (let x = lid.x + 1.6; x < lid.x + lid.w - 0.8; x += 1.8) ribs += `M${f2(x)} ${f2(lid.y + 0.6)} L${f2(x)} ${f2(lid.y + lid.h - 0.6)} `;
  return (
    <Group>
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={1.2} ramp={['#4a3a20', '#3a2e1a', '#2a2114', '#1e180e']} outline="#0b0c0f" />
      <Rect x={lid.x} y={lid.y} width={lid.w} height={lid.h}>
        <LinearGradient start={vec(lid.x, lid.y)} end={vec(lid.x + lid.w, lid.y + lid.h)} colors={['#ffd36b', '#e8a53a', '#b97a1d']} />
      </Rect>
      <Path path={mkP(ribs)} style="stroke" strokeWidth={0.35} color="rgba(90,52,6,0.7)" />
      <Rect x={lid.x} y={lid.y} width={lid.w} height={lid.h} style="stroke" strokeWidth={0.5} color="#5a3406" />
      <Rect x={b.x} y={b.y} width={b.w} height={b.h} style="stroke" strokeWidth={0.9} color={SA_INK.cable} />
    </Group>
  );
}

/* ── floor hazards and controls ─────────────────────────────────────────── */

/** A portable barrier in plan: yellow-and-black A-frame posts at the corners
 *  joined by striped tape, drawn around `b` (the KEY's barrier orange). */
export function Barrier({ b, color = SA_INK.vehicle }: { b: Box; color?: string }) {
  const corners = [
    [b.x, b.y],
    [b.x + b.w, b.y],
    [b.x + b.w, b.y + b.h],
    [b.x, b.y + b.h],
  ];
  return (
    <Group>
      <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={1.5} style="stroke" strokeWidth={1.8} color="#1a1206" />
      <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={1.5} style="stroke" strokeWidth={1.5} color={color}>
        <DashPathEffect intervals={[3.2, 2.2]} />
      </RoundedRect>
      {corners.map(([x, y]) => (
        <Group key={`${x}-${y}`}>
          <Circle cx={x + 0.4} cy={y + 0.7} r={2.4} color="rgba(0,0,0,0.5)" />
          <Rect x={x - 2} y={y - 2} width={4} height={4} color="#ffd24d" />
          <Line p1={vec(x - 2, y - 2)} p2={vec(x + 2, y + 2)} color="#16120a" strokeWidth={1} />
          <Rect x={x - 2} y={y - 2} width={4} height={4} style="stroke" strokeWidth={0.4} color="#16120a" />
        </Group>
      ))}
    </Group>
  );
}

/** An open floor access panel in plan: the dark void with its rim angle
 *  and the lifted lid (when `lid`) standing beside it. */
export function OpenPanel({ b, rim }: { b: Box; rim: string }) {
  return (
    <Group>
      <Rect x={b.x} y={b.y} width={b.w} height={b.h}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x, b.y + b.h)} colors={['#000000', '#050506', '#0d0e11']} />
      </Rect>
      {/* the opening's inner walls: the far (top) wall lit, the near wall in shadow */}
      <Rect x={b.x} y={b.y + b.h - 2.2} width={b.w} height={2.2} color="#2a2c31" />
      <Rect x={b.x + b.w - 1.6} y={b.y} width={1.6} height={b.h} color="#1a1b1f" />
      <Rect x={b.x} y={b.y} width={b.w} height={b.h} style="stroke" strokeWidth={1.2} color={rim} />
      {[b.x + 1.2, b.x + b.w - 1.2].map((x) => [b.y + 1.2, b.y + b.h - 1.2].map((y) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={0.6} color="#c9ccd2" />))}
    </Group>
  );
}

/** A wet patch: a soft pool with its lit sheen and a few droplets. */
export function WetPatch({ cx, cy, rx, ry, color }: { cx: number; cy: number; rx: number; ry: number; color: string }) {
  const d = `M${cx - rx} ${cy} C${cx - rx} ${cy - ry * 1.1} ${cx - rx * 0.2} ${cy - ry * 1.2} ${cx + rx * 0.3} ${cy - ry * 0.95} C${cx + rx * 1.1} ${cy - ry * 0.8} ${cx + rx * 1.05} ${cy + ry * 0.4} ${cx + rx * 0.6} ${cy + ry * 0.85} C${cx + rx * 0.1} ${cy + ry * 1.25} ${cx - rx * 1.05} ${cy + ry * 0.9} ${cx - rx} ${cy} Z`;
  return (
    <Group>
      <Path path={mkP(d)} color={color} />
      <Path path={mkP(d)} style="stroke" strokeWidth={0.5} color="rgba(190,220,255,0.6)" />
      <Path path={mkP(`M${cx - rx * 0.6} ${cy - ry * 0.35} Q${cx - rx * 0.1} ${cy - ry * 0.75} ${cx + rx * 0.35} ${cy - ry * 0.55}`)} style="stroke" strokeWidth={0.8} strokeCap="round" color="rgba(235,245,255,0.55)" />
      {[
        [cx + rx * 1.25, cy - ry * 0.3, 0.9],
        [cx - rx * 1.2, cy + ry * 0.6, 0.7],
        [cx + rx * 0.9, cy + ry * 1.15, 0.6],
      ].map(([x, y, r]) => (
        <Circle key={`${x}-${y}`} cx={x} cy={y} r={r} color={color} />
      ))}
    </Group>
  );
}

/* ── vehicles and docks ─────────────────────────────────────────────────── */

/** A box truck / trailer in plan, rear toward `rear` ('l' or 'r' or 'b'):
 *  the ribbed roof, the rear frame with its door hinges, roof marker lamps,
 *  and the cab beyond (when `cab`). */
export function TruckTop({ b, rear = 'l', cab = true }: { b: Box; rear?: 'l' | 'r' | 'b'; cab?: boolean }) {
  const horiz = rear !== 'b';
  const cabLen = cab ? (horiz ? b.w * 0.22 : b.h * 0.22) : 0;
  const box = rear === 'l' ? { x: b.x, y: b.y, w: b.w - cabLen, h: b.h } : rear === 'r' ? { x: b.x + cabLen, y: b.y, w: b.w - cabLen, h: b.h } : { x: b.x, y: b.y + cabLen, w: b.w, h: b.h - cabLen };
  const cabR = rear === 'l' ? { x: b.x + b.w - cabLen + 1, y: b.y + b.h * 0.08, w: cabLen - 1, h: b.h * 0.84 } : rear === 'r' ? { x: b.x, y: b.y + b.h * 0.08, w: cabLen - 1, h: b.h * 0.84 } : { x: b.x + b.w * 0.08, y: b.y, w: b.w * 0.84, h: cabLen - 1 };
  let ribs = '';
  if (horiz) for (let x = box.x + 6; x < box.x + box.w - 3; x += 6) ribs += `M${f2(x)} ${f2(box.y + 1.5)} L${f2(x)} ${f2(box.y + box.h - 1.5)} `;
  else for (let y = box.y + 6; y < box.y + box.h - 3; y += 6) ribs += `M${f2(box.x + 1.5)} ${f2(y)} L${f2(box.x + box.w - 1.5)} ${f2(y)} `;
  const rearEdge = rear === 'l' ? { x: box.x, y: box.y, w: 2.4, h: box.h } : rear === 'r' ? { x: box.x + box.w - 2.4, y: box.y, w: 2.4, h: box.h } : { x: box.x, y: box.y + box.h - 2.4, w: box.w, h: 2.4 };
  return (
    <Group>
      {cab ? (
        <Group>
          <Body x={cabR.x} y={cabR.y} w={cabR.w} h={cabR.h} r={3} ramp={['#5a6070', '#454a56', '#353943', '#2a2d35']} />
          {/* the windshield, toward the front */}
          {rear === 'l' ? <RoundedRect x={cabR.x + cabR.w * 0.62} y={cabR.y + 2} width={cabR.w * 0.3} height={cabR.h - 4} r={1.5} color="#0e1a26" /> : null}
          {rear === 'r' ? <RoundedRect x={cabR.x + cabR.w * 0.08} y={cabR.y + 2} width={cabR.w * 0.3} height={cabR.h - 4} r={1.5} color="#0e1a26" /> : null}
          {rear === 'b' ? <RoundedRect x={cabR.x + 2} y={cabR.y + cabR.h * 0.08} width={cabR.w - 4} height={cabR.h * 0.3} r={1.5} color="#0e1a26" /> : null}
        </Group>
      ) : null}
      <Body x={box.x} y={box.y} w={box.w} h={box.h} r={1.5} ramp={SMAT.truck} outline="#0b0c0f" />
      <Path path={mkP(ribs)} style="stroke" strokeWidth={0.5} color="rgba(40,44,52,0.45)" />
      <Rect x={rearEdge.x} y={rearEdge.y} width={rearEdge.w} height={rearEdge.h} color="#4a4e57" />
      {/* the roof marker lamps along the rear */}
      {(horiz ? [box.y + 3, box.y + box.h / 2, box.y + box.h - 3] : [box.x + 3, box.x + box.w / 2, box.x + box.w - 3]).map((t) => {
        const p = horiz ? { x: rear === 'l' ? box.x + 4 : box.x + box.w - 4, y: t } : { x: t, y: box.y + box.h - 4 };
        return <Circle key={t} cx={p.x} cy={p.y} r={0.9} color="#ff8a1e" />;
      })}
      {/* a dark plate where the TRUCK label sits */}
      <RoundedRect x={box.x + box.w * 0.18} y={box.y + box.h / 2 - 7} width={box.w * 0.64} height={13} r={1.5} color="rgba(20,22,26,0.72)" />
    </Group>
  );
}

/** A loading ramp in plan: diamond-plate deck with cleats across it (the
 *  KEY's ramp gold), side curbs, and the lip plate at the high end. `up` is
 *  the direction it rises ('r' / 'l'). */
export function RampTop({ b, up = 'r', tone = SA_INK.grip }: { b: Box; up?: 'r' | 'l'; tone?: string }) {
  let cleats = '';
  for (let x = b.x + 4; x < b.x + b.w - 2; x += 4.5) cleats += `M${f2(x)} ${f2(b.y + 2.4)} L${f2(x)} ${f2(b.y + b.h - 2.4)} `;
  let diamonds = '';
  for (let y = b.y + 3; y < b.y + b.h - 2; y += 3) for (let x = b.x + 2 + ((y - b.y) % 6 ? 1.5 : 0); x < b.x + b.w - 2; x += 3) diamonds += `M${f2(x - 0.6)} ${f2(y + 0.3)} L${f2(x + 0.6)} ${f2(y - 0.3)} `;
  const hi = up === 'r' ? b.x + b.w - 2.6 : b.x;
  return (
    <Group>
      <Shadow x={b.x} y={b.y} w={b.w} h={b.h} r={1} blur={2} dx={1} dy={2} opacity={0.6} />
      <Rect x={b.x} y={b.y} width={b.w} height={b.h}>
        <LinearGradient start={vec(up === 'r' ? b.x : b.x + b.w, b.y)} end={vec(up === 'r' ? b.x + b.w : b.x, b.y)} colors={['#3a3220', '#4a4028', '#5b4f32']} />
      </Rect>
      <Path path={mkP(diamonds)} style="stroke" strokeWidth={0.35} color="rgba(255,240,200,0.12)" />
      <Path path={mkP(cleats)} style="stroke" strokeWidth={0.8} color={tone} opacity={0.55} />
      {/* the side curbs */}
      <Rect x={b.x} y={b.y} width={b.w} height={2} color="#8d929c" />
      <Rect x={b.x} y={b.y + b.h - 2} width={b.w} height={2} color="#6b707a" />
      {/* the lip plate at the high end */}
      <Rect x={hi} y={b.y + 1} width={2.6} height={b.h - 2} color="#b6bbc4" />
      <Rect x={b.x} y={b.y} width={b.w} height={b.h} style="stroke" strokeWidth={0.9} color={tone} />
    </Group>
  );
}

/** A counterbalance lift truck in plan, forks toward +x: the counterweight,
 *  the body, the overhead guard's grid over the seat, the mast across the
 *  front and the two forks. The operator mark is drawn by the caller. */
export function LiftTruck({ b, forks }: { b: Box; forks: readonly string[] }) {
  const guard = { x: b.x + b.w * 0.22, y: b.y + 2, w: b.w * 0.55, h: b.h - 4 };
  let grid = '';
  for (let x = guard.x + 2.5; x < guard.x + guard.w - 0.5; x += 2.5) grid += `M${f2(x)} ${f2(guard.y)} L${f2(x)} ${f2(guard.y + guard.h)} `;
  return (
    <Group>
      {/* the forks out front */}
      {forks.map((d) => (
        <Group key={d}>
          <Path path={mkP(d)} style="stroke" strokeWidth={3.4} strokeCap="butt" color="#1b1c20" />
          <Path path={mkP(d)} style="stroke" strokeWidth={2.6} strokeCap="butt" color="#8d929c" />
          <Path path={mkP(d)} style="stroke" strokeWidth={0.6} strokeCap="butt" color="rgba(255,255,255,0.55)" />
        </Group>
      ))}
      {/* the wheels showing at the corners */}
      {[
        [b.x + 3, b.y - 1.4],
        [b.x + 3, b.y + b.h - 1.6],
        [b.x + b.w - 8, b.y - 1.4],
        [b.x + b.w - 8, b.y + b.h - 1.6],
      ].map(([x, y]) => (
        <RoundedRect key={`${x}-${y}`} x={x} y={y} width={6} height={3} r={1} color="#0b0c0f" />
      ))}
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={3} ramp={['#ff9f45', '#e9821f', '#c46a14', '#8e4b0c']} outline="#2a1604" />
      {/* the counterweight at the back */}
      <RoundedRect x={b.x + 0.8} y={b.y + 0.8} width={b.w * 0.18} height={b.h - 1.6} r={2.4} color="#3a3d45" />
      {/* the mast across the front */}
      <Rect x={b.x + b.w - 2.6} y={b.y - 1} width={3} height={b.h + 2} color="#2c2f36" />
      <Rect x={b.x + b.w - 2.6} y={b.y - 1} width={3} height={b.h + 2} style="stroke" strokeWidth={0.4} color="#0b0c0f" />
      {/* the overhead guard over the seat */}
      <Rect x={guard.x} y={guard.y} width={guard.w} height={guard.h} style="stroke" strokeWidth={0.9} color="#1b1c20" />
      <Path path={mkP(grid)} style="stroke" strokeWidth={0.5} color="#1b1c20" />
    </Group>
  );
}

/** A dock edge in plan: the steel edge angle, the yellow-and-black hazard
 *  stripe painted along it (the KEY's dock-edge yellow, dashed), and rubber
 *  bumpers on the face. Runs horizontally from x0 to x1 at y. */
export function DockEdge({ x0, x1, y, bumpers = [] }: { x0: number; x1: number; y: number; bumpers?: readonly number[] }) {
  return (
    <Group>
      {/* the drop: the dock face's shadow on the yard below */}
      <Rect x={x0} y={y + 2} width={x1 - x0} height={6} color="rgba(0,0,0,0.6)">
        <BlurMask blur={2.5} style="normal" />
      </Rect>
      <Rect x={x0} y={y - 2.6} width={x1 - x0} height={5.2} color="#16130a" />
      <Path path={mkP(`M${x0} ${y} L${x1} ${y}`)} style="stroke" strokeWidth={5} color={SA_INK.edge}>
        <DashPathEffect intervals={[5, 3.5]} />
      </Path>
      <Line p1={vec(x0, y + 2.9)} p2={vec(x1, y + 2.9)} color="#b6bbc4" strokeWidth={0.9} />
      <Line p1={vec(x0, y - 2.7)} p2={vec(x1, y - 2.7)} color="rgba(0,0,0,0.9)" strokeWidth={0.4} />
      {bumpers.map((bx) => (
        <Group key={bx}>
          <RoundedRect x={bx - 3} y={y + 3.2} width={6} height={3.4} r={0.8} color="#121316" />
          <RoundedRect x={bx - 3} y={y + 3.2} width={6} height={3.4} r={0.8} style="stroke" strokeWidth={0.4} color="#4a4e57" />
          <Screw x={bx - 1.6} y={y + 4.9} r={0.6} slot />
          <Screw x={bx + 1.6} y={y + 4.9} r={0.6} slot />
        </Group>
      ))}
    </Group>
  );
}

/** A painted floor lane: two solid edge lines in `color` (worn paint) and a
 *  faint tint inside, with chevrons along its axis (horizontal lane). */
export function FloorLane({ b, color, fill, chevrons = 0, dir = 1 }: { b: Box; color: string; fill: string; chevrons?: number; dir?: 1 | -1 }) {
  const ch: ReactNode[] = [];
  for (let i = 0; i < chevrons; i++) {
    const x = b.x + ((i + 0.5) * b.w) / chevrons;
    const cy = b.y + b.h / 2;
    const s = Math.min(6, b.h * 0.18);
    ch.push(<Path key={i} path={mkP(`M${f2(x - s * dir)} ${f2(cy - s)} L${f2(x)} ${f2(cy)} L${f2(x - s * dir)} ${f2(cy + s)}`)} style="stroke" strokeWidth={1.6} strokeCap="round" strokeJoin="round" color={color} opacity={0.35} />);
  }
  return (
    <Group>
      <Rect x={b.x} y={b.y} width={b.w} height={b.h} color={fill} />
      {ch}
      <Rect x={b.x} y={b.y} width={b.w} height={2.2} color={color} opacity={0.9} />
      <Rect x={b.x} y={b.y + b.h - 2.2} width={b.w} height={2.2} color={color} opacity={0.9} />
      <Line p1={vec(b.x, b.y + 0.5)} p2={vec(b.x + b.w, b.y + 0.5)} color="rgba(255,255,255,0.3)" strokeWidth={0.4} />
    </Group>
  );
}

/** A plan-view caster from above (a swivel caster under a case): the wheel
 *  seen edge-on in its fork, with the brake pedal when `brake`. */
export function CasterTop({ x, y, r = 2.6, flag }: { x: number; y: number; r?: number; flag?: string }) {
  return (
    <Group>
      <Circle cx={x} cy={y} r={r * 1.15} color="#0b0c0f" />
      <Circle cx={x} cy={y} r={r}>
        <RadialGradient c={vec(x - r * 0.4, y - r * 0.4)} r={r * 1.5} colors={['#f0f2f6', '#a9aeb7', '#5d626b']} />
      </Circle>
      <RoundedRect x={x - r * 0.35} y={y - r * 0.85} width={r * 0.7} height={r * 1.7} r={r * 0.3} color="#1b1c20" />
      {flag ? <Circle cx={x} cy={y} r={r + 1.4} style="stroke" strokeWidth={1.4} color={flag} /> : null}
    </Group>
  );
}

/** A soft plate under a word that sits on busy art (a stencil or a label
 *  holder on the object), so the word stays readable. */
export function WordPlate({ x, y, w, h, r = 1.5, a = 0.66 }: { x: number; y: number; w: number; h: number; r?: number; a?: number }) {
  return <RoundedRect x={x} y={y} width={w} height={h} r={r} color={`rgba(8,9,11,${a})`} />;
}
