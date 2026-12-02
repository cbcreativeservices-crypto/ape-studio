/**
 * Pro Audio Safety Lab, page group A drawings — shared Skia pieces and the
 * zone anchors. Static shapes only: no animation, no flashing, no sound.
 * People are plan-view position marks (art/sharedA/ink.ts, owner decision S10).
 */
import { Circle, DashPathEffect, Group, Path, Rect, RoundedRect } from '@shopify/react-native-skia';
import { View } from 'react-native';
import { WalkAnchor } from '../../../../../features/lab/walkthrough/WalkAnchor';
import { SA_INK, type Box, type Zone } from './ink';

/** A filled box with its outline (optionally dashed). */
export function Block({ b, fill, stroke, r = 3, sw = 1, dash }: { b: Box; fill?: string; stroke?: string; r?: number; sw?: number; dash?: boolean }) {
  return (
    <Group>
      {fill ? <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={r} color={fill} /> : null}
      {stroke ? (
        <RoundedRect x={b.x + sw / 2} y={b.y + sw / 2} width={b.w - sw} height={b.h - sw} r={r} style="stroke" strokeWidth={sw} color={stroke}>
          {dash ? <DashPathEffect intervals={[5, 3.5]} /> : null}
        </RoundedRect>
      ) : null}
    </Group>
  );
}

/** A plain line path (optionally dashed). */
export function Run({ d, color, w = 3, dash }: { d: string; color: string; w?: number; dash?: boolean }) {
  return (
    <Path path={d} style="stroke" strokeWidth={w} strokeJoin="round" strokeCap="round" color={color}>
      {dash ? <DashPathEffect intervals={[6, 4]} /> : null}
    </Path>
  );
}

/** A person, seen from above: a round position mark (no body, no hands). */
export function PersonMark({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <Group>
      <Circle cx={x} cy={y} r={6} color={color} opacity={0.9} />
      <Circle cx={x} cy={y} r={6} style="stroke" strokeWidth={1.2} color="#0b0c0f" />
    </Group>
  );
}

/** A numbered hazard marker (the number is a label laid over it). */
export function HazardMark({ x, y }: { x: number; y: number }) {
  return (
    <Group>
      <Circle cx={x} cy={y} r={8} color="#4a120d" />
      <Circle cx={x} cy={y} r={8} style="stroke" strokeWidth={1.6} color={SA_INK.stop} />
    </Group>
  );
}

/** An arrowhead at (x, y) pointing along (dx, dy). */
export function ArrowHead({ x, y, dx, dy, color, s = 7 }: { x: number; y: number; dx: number; dy: number; color: string; s?: number }) {
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const bx = x - ux * s;
  const by = y - uy * s;
  const d = `M${x} ${y} L${bx - uy * s * 0.55} ${by + ux * s * 0.55} L${bx + uy * s * 0.55} ${by - ux * s * 0.55} Z`;
  return <Path path={d} color={color} />;
}

/** Diagonal hatching inside a box (a ramp, a slope). */
export function Hatch({ b, color, step = 7 }: { b: Box; color: string; step?: number }) {
  let d = '';
  for (let t = -b.h; t < b.w; t += step) {
    const x0 = b.x + Math.max(0, t);
    const y0 = b.y + Math.max(0, -t);
    const x1 = b.x + Math.min(b.w, t + b.h);
    const y1 = b.y + Math.min(b.h, b.w - t);
    d += `M${x0} ${y0 + 0} L${x1} ${y1} `;
  }
  return (
    <Group clip={{ x: b.x, y: b.y, width: b.w, height: b.h }}>
      <Path path={d} style="stroke" strokeWidth={1} color={color} />
    </Group>
  );
}

/** A solid band (a lane or a path). */
export function Band({ b, color }: { b: Box; color: string }) {
  return <Rect x={b.x} y={b.y} width={b.w} height={b.h} color={color} />;
}

/** The parts of a drawing the walk names on their own: one WalkAnchor per
 *  zone, laid over the canvas in screen points. Nothing in them takes a touch. */
export function ZoneAnchors({ zones, k }: { zones: readonly Zone[]; k: number }) {
  return (
    <>
      {zones.map((z) => (
        <WalkAnchor key={z.anchor} id={z.anchor} style={{ position: 'absolute', left: z.x * k, top: z.y * k, width: z.w * k, height: z.h * k }}>
          <View pointerEvents="none" style={{ width: z.w * k, height: z.h * k }} />
        </WalkAnchor>
      ))}
    </>
  );
}
