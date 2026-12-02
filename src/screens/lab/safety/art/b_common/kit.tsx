/**
 * Pro Audio Safety Lab, group B drawings: the shared FINISHED parts (art pass
 * 2026-12-02, the Kick Drum standard, charter §12, and the Grounding finish
 * kit). Light from the upper left, layered shading, a soft contact shadow
 * under each object, one stroke hierarchy (outline 0.9, edge 0.6, fine 0.4).
 * Equipment and floor marks only: no person, nothing moves.
 */
import { BlurMask, Circle, DashPathEffect, Group, Line, LinearGradient, Oval, Path, RadialGradient, Rect, RoundedRect, vec } from '@shopify/react-native-skia';

const f2 = (n: number) => n.toFixed(2);

/** A soft oval contact shadow on the floor under an object. */
export function FloorShadow({ cx, y, w, h = 3, opacity = 0.6 }: { cx: number; y: number; w: number; h?: number; opacity?: number }) {
  return (
    <Oval x={cx - w / 2 + 1} y={y - h / 2 + 0.6} width={w} height={h} color={`rgba(0,0,0,${opacity})`}>
      <BlurMask blur={1.4} style="normal" />
    </Oval>
  );
}

/** A tube (a rail, a leg, a pipe) along an SVG path: dark rim, the metal, and
 *  a fine sheen toward the upper left. */
export function Tube({ d, w = 2.4, base = '#b6bbc4', rim = '#1b1c20', sheen = 'rgba(255,255,255,0.7)', cap = 'round' }: { d: string; w?: number; base?: string; rim?: string; sheen?: string; cap?: 'round' | 'butt' | 'square' }) {
  return (
    <Group>
      <Group transform={[{ translateX: w * 0.25 }, { translateY: w * 0.4 }]}>
        <Path path={d} style="stroke" strokeWidth={w + 0.6} strokeCap={cap} strokeJoin="round" color="rgba(0,0,0,0.4)">
          <BlurMask blur={w * 0.4} style="normal" />
        </Path>
      </Group>
      <Path path={d} style="stroke" strokeWidth={w + 0.8} strokeCap={cap} strokeJoin="round" color={rim} />
      <Path path={d} style="stroke" strokeWidth={w} strokeCap={cap} strokeJoin="round" color={base} />
      <Group transform={[{ translateX: -w * 0.18 }, { translateY: -w * 0.24 }]}>
        <Path path={d} style="stroke" strokeWidth={Math.max(0.35, w * 0.26)} strokeCap={cap} strokeJoin="round" color={sheen} />
      </Group>
    </Group>
  );
}

/** A traffic cone seen from the side, its base on `y`: the square rubber
 *  base, the tapered orange body lit from the left, two reflective collars. */
export function ConeSide({ x, y, w = 10, h = 13 }: { x: number; y: number; w?: number; h?: number }) {
  const cx = x + w / 2;
  const top = y - h;
  const bw = w * 0.72;
  const body = `M${f2(cx - 1)} ${f2(top)} L${f2(cx + 1)} ${f2(top)} L${f2(cx + bw / 2)} ${f2(y - 1.6)} L${f2(cx - bw / 2)} ${f2(y - 1.6)} Z`;
  const band = (t0: number, t1: number) => {
    const ya = top + h * t0;
    const yb = top + h * t1;
    const wa = 1 + (bw / 2 - 1) * t0;
    const wb = 1 + (bw / 2 - 1) * t1;
    return `M${f2(cx - wa)} ${f2(ya)} L${f2(cx + wa)} ${f2(ya)} L${f2(cx + wb)} ${f2(yb)} L${f2(cx - wb)} ${f2(yb)} Z`;
  };
  return (
    <Group>
      <FloorShadow cx={cx + 0.8} y={y} w={w * 1.2} h={2.6} />
      <RoundedRect x={x} y={y - 1.8} width={w} height={1.8} r={0.5}>
        <LinearGradient start={vec(x, y - 1.8)} end={vec(x, y)} colors={['#3a3020', '#1a140a']} />
      </RoundedRect>
      <Path path={body}>
        <LinearGradient start={vec(cx - bw / 2, 0)} end={vec(cx + bw / 2, 0)} colors={['#ffc27a', '#ff8a1e', '#c4590c']} />
      </Path>
      <Path path={band(0.28, 0.42)} color="#f2f2ee" />
      <Path path={band(0.58, 0.7)} color="#f2f2ee" />
      <Path path={body} style="stroke" strokeWidth={0.5} color="#4a2406" />
    </Group>
  );
}

/** A box truss in side elevation, x0 → x1 between chords at y0 and y1: the
 *  round chords, the diagonal lacing and a vertical at each section end. */
export function TrussSide({ x0, x1, y0, y1, bay = 10 }: { x0: number; x1: number; y0: number; y1: number; bay?: number }) {
  let lace = '';
  let verts = '';
  let up = false;
  for (let x = x0; x < x1 - 0.5; x += bay) {
    const xe = Math.min(x1, x + bay);
    lace += `M${f2(x)} ${f2(up ? y0 : y1)} L${f2(xe)} ${f2(up ? y1 : y0)} `;
    up = !up;
  }
  for (let x = x0; x <= x1 + 0.1; x += bay * 4) verts += `M${f2(x)} ${f2(y0)} L${f2(x)} ${f2(y1)} `;
  return (
    <Group>
      <Path path={lace} style="stroke" strokeWidth={1.4} color="#1b1c20" />
      <Path path={lace} style="stroke" strokeWidth={0.8} color="#9aa0aa" />
      <Path path={verts} style="stroke" strokeWidth={1.1} color="#8d929c" />
      <Tube d={`M${x0} ${y0} L${x1} ${y0}`} w={2} cap="butt" />
      <Tube d={`M${x0} ${y1} L${x1} ${y1}`} w={2} cap="butt" />
    </Group>
  );
}

/** A floor seen in low perspective between y0 (back) and y1 (front): sealed
 *  concrete lit toward the back, with a faint saw joint. */
export function FloorPlane({ x0, x1, y0, y1 }: { x0: number; x1: number; y0: number; y1: number }) {
  return (
    <Group>
      <Path path={`M${x0 + 2} ${y0} L${x1 - 2} ${y0} L${x1} ${y1} L${x0} ${y1} Z`}>
        <LinearGradient start={vec(0, y0)} end={vec(0, y1)} colors={['#2a2d34', '#1d1f25', '#15171b']} />
      </Path>
      <Line p1={vec(x0 + 2, y0)} p2={vec(x1 - 2, y0)} color="rgba(255,255,255,0.12)" strokeWidth={0.6} />
      <Line p1={vec(x0 + (x1 - x0) * 0.62, y0)} p2={vec(x0 + (x1 - x0) * 0.66, y1)} color="rgba(0,0,0,0.35)" strokeWidth={0.4} />
    </Group>
  );
}

/** A back wall behind a scene: a dark painted wall fading down to the floor. */
export function WallPlane({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <Rect x={x} y={y} width={w} height={h}>
      <LinearGradient start={vec(x, y)} end={vec(x + w * 0.3, y + h)} colors={['#1a1c22', '#14161a', '#101114']} />
    </Rect>
  );
}

/** A keep-out zone on the floor: a light orange wash and a striped tape edge
 *  (orange and white), drawn as the KEY's dashed orange line. */
export function KeepOut({ x, y, w, h, color = '#ff9a3c' }: { x: number; y: number; w: number; h: number; color?: string }) {
  const d = `M${x} ${y} h${w} v${h} h${-w} Z`;
  return (
    <Group>
      <RoundedRect x={x} y={y} width={w} height={h} r={1.5} color="rgba(255,154,60,0.12)" />
      <Path path={d} style="stroke" strokeWidth={1.8} color="#1a1206" />
      <Path path={d} style="stroke" strokeWidth={1.3} color="#f2f2ee" />
      <Path path={d} style="stroke" strokeWidth={1.3} color={color}>
        <DashPathEffect intervals={[4, 3]} />
      </Path>
    </Group>
  );
}

/** A printed paper tag with its reinforced eyelet (a hole ring at the left). */
export function PaperTag({ x, y, w, h, fill, edge }: { x: number; y: number; w: number; h: number; fill: string; edge: string }) {
  return (
    <Group>
      <RoundedRect x={x + 0.6} y={y + 1.1} width={w} height={h} r={2.5} color="rgba(0,0,0,0.5)">
        <BlurMask blur={1.2} style="normal" />
      </RoundedRect>
      <RoundedRect x={x} y={y} width={w} height={h} r={2.5}>
        <LinearGradient start={vec(x, y)} end={vec(x, y + h)} colors={[fill, fill]} />
      </RoundedRect>
      <Line p1={vec(x + 3, y + 0.7)} p2={vec(x + w - 3, y + 0.7)} color="rgba(255,255,255,0.35)" strokeWidth={0.5} />
      <RoundedRect x={x} y={y} width={w} height={h} r={2.5} style="stroke" strokeWidth={0.6} color={edge} />
    </Group>
  );
}

/** A small lit glass lens (a lamp, a status light). */
export function Glow({ cx, cy, r, color }: { cx: number; cy: number; r: number; color: string }) {
  return (
    <Group>
      <Circle cx={cx} cy={cy} r={r * 2.2} color={color} opacity={0.22}>
        <BlurMask blur={r * 1.2} style="normal" />
      </Circle>
      <Circle cx={cx} cy={cy} r={r}>
        <RadialGradient c={vec(cx - r * 0.3, cy - r * 0.35)} r={r * 1.4} colors={['#ffffff', color, color]} />
      </Circle>
    </Group>
  );
}
