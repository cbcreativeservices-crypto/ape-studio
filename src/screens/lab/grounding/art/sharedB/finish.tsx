/**
 * Grounding & Electrical lab — the FINISH every drawing shares (art pass
 * 2026-12-01, matched to the approved Miking Kick Drum standard, charter §12):
 * soft light from the upper left, layered shading (body ramp, a lit edge, a
 * shaded edge), a soft contact shadow under each object, and one stroke
 * hierarchy — outline 0.9, edge detail 0.6, fine detail 0.4 design units.
 *
 * Skia only, drawn in the caller's design units; nothing here moves and
 * nothing here carries meaning on its own (every part a drawing teaches with
 * is still named in words by that drawing). Static parts, no React state.
 */
import type { ReactNode } from 'react';
import { BlurMask, Circle, Group, Line, LinearGradient, Path, RadialGradient, Rect, RoundedRect, Skia, vec } from '@shopify/react-native-skia';

export const mkP = (d: string) => Skia.Path.MakeFromSVGString(d) ?? Skia.Path.Make();

/* ── material ramps (lit upper left → shaded lower right) ───────────────── */
export const MAT = {
  /** Powder-coated steel chassis. */
  steel: ['#5a5f69', '#3b3f47', '#262930', '#1a1c21'],
  /** Brushed aluminum front panel. */
  alu: ['#c9ccd3', '#a3a7b0', '#8a8f99', '#6c7079'],
  /** Black molded plastic (plugs, boots, cases). */
  plastic: ['#4a4d55', '#2c2e34', '#1b1c20', '#111215'],
  /** Ivory wiring-device plastic (outlets, breaker bodies). */
  ivory: ['#f6f3ec', '#e4dfd3', '#cdc6b7', '#b3ab9a'],
  /** Light gray molded plastic (DIN-rail devices). */
  lightPlastic: ['#f0f1f3', '#d9dbdf', '#bfc2c8', '#a2a6ad'],
  /** Bright nickel / chrome. */
  chrome: ['#3a3d45', '#eef1f6', '#9aa0ab', '#4a4e57', '#c8ccd4'],
  /** Brass contacts. */
  brass: ['#fff1c2', '#e7c56e', '#b98d34', '#7d5a1c'],
  /** Tinned copper. */
  tin: ['#f4f5f7', '#c9ccd2', '#9ca0a8'],
  /** Enamelled copper winding. */
  copper: ['#ffcf9a', '#d9894a', '#a95a22', '#6e3410'],
  /** Silicon-steel laminations. */
  core: ['#6d717a', '#4b4f57', '#353840'],
} as const;

/* ── shadow & depth ─────────────────────────────────────────────────────── */

/** A soft contact shadow under a box (light from the upper left: it falls
 *  down and a little right). */
export function Shadow({ x, y, w, h, r = 3, blur = 3, dx = 1.2, dy = 2, opacity = 0.55 }: { x: number; y: number; w: number; h: number; r?: number; blur?: number; dx?: number; dy?: number; opacity?: number }) {
  return (
    <RoundedRect x={x + dx} y={y + dy} width={w} height={h} r={r} color={`rgba(0,0,0,${opacity})`}>
      <BlurMask blur={blur} style="normal" />
    </RoundedRect>
  );
}

/** A box with form: its material ramp, a lit top-left edge, a shaded
 *  bottom-right edge and a crisp outline. */
export function Body({
  x,
  y,
  w,
  h,
  r = 3,
  ramp = MAT.steel,
  outline = '#0b0c0f',
  lit = 'rgba(255,255,255,0.22)',
  shade = 'rgba(0,0,0,0.45)',
  shadow = true,
  diagonal = true,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
  ramp?: readonly string[];
  outline?: string;
  lit?: string;
  shade?: string;
  shadow?: boolean;
  /** true: the ramp runs corner to corner; false: top to bottom. */
  diagonal?: boolean;
}) {
  const e = Math.min(r, w / 2, h / 2);
  return (
    <Group>
      {shadow ? <Shadow x={x} y={y} w={w} h={h} r={r} blur={Math.max(1.5, Math.min(4, Math.min(w, h) * 0.08))} /> : null}
      <RoundedRect x={x} y={y} width={w} height={h} r={r}>
        <LinearGradient start={vec(x, y)} end={diagonal ? vec(x + w * 0.45, y + h) : vec(x, y + h)} colors={[...ramp]} />
      </RoundedRect>
      {/* the lit top and left edges */}
      <Path path={mkP(`M${x + 0.7} ${y + h - e} L${x + 0.7} ${y + e} Q${x + 0.7} ${y + 0.7} ${x + e} ${y + 0.7} L${x + w - e} ${y + 0.7}`)} style="stroke" strokeWidth={0.8} color={lit} />
      {/* the shaded bottom and right edges */}
      <Path path={mkP(`M${x + e} ${y + h - 0.7} L${x + w - e} ${y + h - 0.7} Q${x + w - 0.7} ${y + h - 0.7} ${x + w - 0.7} ${y + h - e} L${x + w - 0.7} ${y + e}`)} style="stroke" strokeWidth={0.8} color={shade} />
      <RoundedRect x={x} y={y} width={w} height={h} r={r} style="stroke" strokeWidth={0.9} color={outline} />
    </Group>
  );
}

/** A recess cut into a surface (a socket, a window): dark, its top edge in
 *  shadow and its bottom edge catching the light. */
export function Recess({ x, y, w, h, r = 1.5, fill = '#07080a' }: { x: number; y: number; w: number; h: number; r?: number; fill?: string }) {
  return (
    <Group>
      <RoundedRect x={x} y={y} width={w} height={h} r={r}>
        <LinearGradient start={vec(x, y)} end={vec(x, y + h)} colors={['#000000', fill, fill]} />
      </RoundedRect>
      <Line p1={vec(x + r, y + h + 0.35)} p2={vec(x + w - r, y + h + 0.35)} color="rgba(255,255,255,0.22)" strokeWidth={0.6} />
      <RoundedRect x={x} y={y} width={w} height={h} r={r} style="stroke" strokeWidth={0.5} color="rgba(0,0,0,0.9)" />
    </Group>
  );
}

/** A round recess (a socket hole, a pin well). */
export function RoundRecess({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <Group>
      <Circle cx={cx} cy={cy} r={r}>
        <RadialGradient c={vec(cx + r * 0.25, cy + r * 0.3)} r={r * 1.2} colors={['#14161a', '#050506']} />
      </Circle>
      <Path path={mkP(`M${cx - r * 0.8} ${cy + r * 0.6} A${r} ${r} 0 0 0 ${cx + r * 0.8} ${cy + r * 0.6}`)} style="stroke" strokeWidth={0.5} color="rgba(255,255,255,0.25)" />
    </Group>
  );
}

/* ── hardware ───────────────────────────────────────────────────────────── */

/** A screw head: a domed, lit head with a Phillips cross (or a slot). */
export function Screw({ x, y, r = 2.2, slot = false, angle = 0.35 }: { x: number; y: number; r?: number; slot?: boolean; angle?: number }) {
  const c = Math.cos(angle) * r * 0.62;
  const s = Math.sin(angle) * r * 0.62;
  return (
    <Group>
      <Circle cx={x + 0.3} cy={y + 0.5} r={r + 0.2} color="rgba(0,0,0,0.55)" />
      <Circle cx={x} cy={y} r={r}>
        <RadialGradient c={vec(x - r * 0.4, y - r * 0.45)} r={r * 1.6} colors={['#f3f5f8', '#a9aeb7', '#5d626b']} />
      </Circle>
      <Circle cx={x} cy={y} r={r} style="stroke" strokeWidth={0.35} color="#1b1c20" />
      <Path path={mkP(slot ? `M${x - c} ${y - s} L${x + c} ${y + s}` : `M${x - c} ${y - s} L${x + c} ${y + s} M${x + s} ${y - c} L${x - s} ${y + c}`)} style="stroke" strokeWidth={Math.max(0.35, r * 0.24)} strokeCap="round" color="#2a2c31" />
    </Group>
  );
}

/** A row of vent slots (a chassis' ventilation). */
export function Vents({ x, y, w, h, n, vertical = true }: { x: number; y: number; w: number; h: number; n: number; vertical?: boolean }) {
  const out: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    if (vertical) {
      const sx = x + (i * w) / n + w / n / 2 - 0.6;
      out.push(<Recess key={i} x={sx} y={y} w={1.2} h={h} r={0.6} />);
    } else {
      const sy = y + (i * h) / n + h / n / 2 - 0.6;
      out.push(<Recess key={i} x={x} y={sy} w={w} h={1.2} r={0.6} />);
    }
  }
  return <Group>{out}</Group>;
}

/** A small panel LED (a lens with a hot spot). */
export function Led({ x, y, r = 1.4, color = '#5bff85', on = true }: { x: number; y: number; r?: number; color?: string; on?: boolean }) {
  return (
    <Group>
      {on ? (
        <Circle cx={x} cy={y} r={r * 2.2} color={color} opacity={0.25}>
          <BlurMask blur={r * 1.4} style="normal" />
        </Circle>
      ) : null}
      <Circle cx={x} cy={y} r={r} color={on ? color : '#2a2c31'} />
      <Circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.38} color="rgba(255,255,255,0.75)" />
      <Circle cx={x} cy={y} r={r} style="stroke" strokeWidth={0.35} color="#0b0c0f" />
    </Group>
  );
}

/** A rotary knob from above: a skirt, a knurled cap and its pointer. */
export function Knob({ x, y, r = 2.4, cap = '#2b2d33', pointer = '#e9eaee', angle = -0.6 }: { x: number; y: number; r?: number; cap?: string; pointer?: string; angle?: number }) {
  return (
    <Group>
      <Circle cx={x + 0.35} cy={y + 0.55} r={r + 0.3} color="rgba(0,0,0,0.55)" />
      <Circle cx={x} cy={y} r={r}>
        <RadialGradient c={vec(x - r * 0.4, y - r * 0.45)} r={r * 1.7} colors={['#6b6f78', cap, '#08090b']} />
      </Circle>
      <Circle cx={x} cy={y} r={r * 0.62} style="stroke" strokeWidth={0.3} color="rgba(255,255,255,0.18)" />
      <Line p1={vec(x + Math.sin(angle) * r * 0.25, y - Math.cos(angle) * r * 0.25)} p2={vec(x + Math.sin(angle) * r * 0.92, y - Math.cos(angle) * r * 0.92)} color={pointer} strokeWidth={Math.max(0.35, r * 0.22)} strokeCap="round" />
    </Group>
  );
}

/* ── cables ─────────────────────────────────────────────────────────────── */

export type JacketInk = { base: string; edge: string; lite: string };
export const JACKET = {
  black: { base: '#26282d', edge: '#050506', lite: 'rgba(170,176,188,0.5)' },
  orange: { base: '#e27a22', edge: '#5a2a06', lite: 'rgba(255,214,170,0.7)' },
  gray: { base: '#6b6f78', edge: '#202227', lite: 'rgba(230,232,238,0.55)' },
} as const;

/** A round cable jacket along an SVG path: a dark rim, the jacket, a soft
 *  core shade and a lit sheen on the upper-left side. */
export function Jacket({ d, w, ink = JACKET.black, cap = 'round' }: { d: string; w: number; ink?: JacketInk; cap?: 'round' | 'butt' | 'square' }) {
  const p = mkP(d);
  return (
    <Group>
      <Group transform={[{ translateX: w * 0.12 }, { translateY: w * 0.22 }]}>
        <Path path={p} style="stroke" strokeWidth={w + 0.8} strokeCap={cap} strokeJoin="round" color="rgba(0,0,0,0.45)">
          <BlurMask blur={w * 0.35} style="normal" />
        </Path>
      </Group>
      <Path path={p} style="stroke" strokeWidth={w + 0.9} strokeCap={cap} strokeJoin="round" color={ink.edge} />
      <Path path={p} style="stroke" strokeWidth={w} strokeCap={cap} strokeJoin="round" color={ink.base} />
      <Group transform={[{ translateX: -w * 0.14 }, { translateY: -w * 0.2 }]}>
        <Path path={p} style="stroke" strokeWidth={Math.max(0.4, w * 0.22)} strokeCap={cap} strokeJoin="round" color={ink.lite} />
      </Group>
    </Group>
  );
}

/** One insulated conductor (a thin round wire): its color, a dark rim and
 *  a fine sheen. */
export function Conductor({ d, w = 1.6, color, rim = '#050506' }: { d: string; w?: number; color: string; rim?: string }) {
  const p = mkP(d);
  return (
    <Group>
      <Path path={p} style="stroke" strokeWidth={w + 0.7} strokeCap="round" strokeJoin="round" color={rim} />
      <Path path={p} style="stroke" strokeWidth={w} strokeCap="round" strokeJoin="round" color={color} />
      <Group transform={[{ translateX: -w * 0.12 }, { translateY: -w * 0.2 }]}>
        <Path path={p} style="stroke" strokeWidth={Math.max(0.3, w * 0.25)} strokeCap="round" strokeJoin="round" color="rgba(255,255,255,0.45)" />
      </Group>
    </Group>
  );
}

/** A braided shield over a straight run (horizontal, from x0 to x1 at y): a
 *  tube of crossing tinned strands with a lit top and a shaded bottom. */
export function BraidTube({ x0, x1, y, h = 4 }: { x0: number; x1: number; y: number; h?: number }) {
  if (x1 - x0 < 1) return null;
  const top = y - h / 2;
  const step = h * 0.9;
  let a = '';
  let b = '';
  for (let x = x0; x < x1 - 0.5; x += step) {
    const xe = Math.min(x1, x + step);
    a += `M${x.toFixed(2)} ${top.toFixed(2)} L${xe.toFixed(2)} ${(top + h).toFixed(2)} `;
    b += `M${x.toFixed(2)} ${(top + h).toFixed(2)} L${xe.toFixed(2)} ${top.toFixed(2)} `;
  }
  return (
    <Group>
      <Rect x={x0} y={top} width={x1 - x0} height={h}>
        <LinearGradient start={vec(0, top)} end={vec(0, top + h)} colors={['#8d929b', '#4a4e57', '#2a2c31']} />
      </Rect>
      <Path path={mkP(a)} style="stroke" strokeWidth={Math.max(0.35, h * 0.12)} color="rgba(232,236,242,0.75)" />
      <Path path={mkP(b)} style="stroke" strokeWidth={Math.max(0.35, h * 0.12)} color="rgba(120,126,136,0.9)" />
      <Line p1={vec(x0, top + h * 0.22)} p2={vec(x1, top + h * 0.22)} color="rgba(255,255,255,0.35)" strokeWidth={Math.max(0.3, h * 0.12)} />
      <Line p1={vec(x0, top)} p2={vec(x1, top)} color="#15161a" strokeWidth={0.4} />
      <Line p1={vec(x0, top + h)} p2={vec(x1, top + h)} color="#15161a" strokeWidth={0.4} />
    </Group>
  );
}

/* ── transformer parts ──────────────────────────────────────────────────── */

/** A laminated core bar (vertical): stacked silicon-steel sheets seen edge-on,
 *  lit along its left. */
export function CoreBar({ x, y0, y1, w = 3 }: { x: number; y0: number; y1: number; w?: number }) {
  const n = Math.max(3, Math.round(w / 0.7));
  let d = '';
  for (let i = 1; i < n; i++) {
    const lx = x - w / 2 + (i * w) / n;
    d += `M${lx.toFixed(2)} ${y0} L${lx.toFixed(2)} ${y1} `;
  }
  return (
    <Group>
      <Rect x={x - w / 2} y={y0} width={w} height={y1 - y0}>
        <LinearGradient start={vec(x - w / 2, 0)} end={vec(x + w / 2, 0)} colors={[...MAT.core]} />
      </Rect>
      <Path path={mkP(d)} style="stroke" strokeWidth={0.25} color="rgba(0,0,0,0.55)" />
      <Line p1={vec(x - w / 2 + 0.25, y0)} p2={vec(x - w / 2 + 0.25, y1)} color="rgba(255,255,255,0.35)" strokeWidth={0.4} />
      <Rect x={x - w / 2} y={y0} width={w} height={y1 - y0} style="stroke" strokeWidth={0.4} color="#15161a" />
    </Group>
  );
}

/** A winding drawn as copper: the coil symbol's path in enamelled copper,
 *  with a dark rim and a fine highlight. */
export function CopperCoil({ path, w = 1.6 }: { path: ReturnType<typeof mkP>; w?: number }) {
  return (
    <Group>
      <Path path={path} style="stroke" strokeWidth={w + 0.7} strokeCap="round" strokeJoin="round" color="#3a1a06" />
      <Path path={path} style="stroke" strokeWidth={w} strokeCap="round" strokeJoin="round" color="#d9894a" />
      <Group transform={[{ translateX: -0.25 }, { translateY: -0.35 }]}>
        <Path path={path} style="stroke" strokeWidth={Math.max(0.3, w * 0.3)} strokeCap="round" strokeJoin="round" color="rgba(255,226,190,0.8)" />
      </Group>
    </Group>
  );
}

/* ── instrument parts ───────────────────────────────────────────────────── */

/** A scope / analyzer screen: a dark bezel around a glass, a graticule with
 *  minor ticks on its center lines (unless `minor` is false: a log or a
 *  non-uniform axis), and a faint glass reflection. `div` is the number of
 *  major divisions across and down. */
export function ScopeGlass({ x, y, w, h, r = 3, divX = 10, divY = 4, bezel = 2.2, glow = 'rgba(120,210,150,', minor: showMinor = true }: { x: number; y: number; w: number; h: number; r?: number; divX?: number; divY?: number; bezel?: number; glow?: string; minor?: boolean }) {
  let grid = '';
  for (let i = 1; i < divX; i++) {
    const gx = x + (i * w) / divX;
    grid += `M${gx.toFixed(2)} ${y} L${gx.toFixed(2)} ${y + h} `;
  }
  for (let j = 1; j < divY; j++) {
    const gy = y + (j * h) / divY;
    grid += `M${x} ${gy.toFixed(2)} L${x + w} ${gy.toFixed(2)} `;
  }
  let minor = '';
  const cy = y + h / 2;
  const cx = x + w / 2;
  const mx = w / divX / 5;
  const my = h / divY / 5;
  const tick = Math.min(w, h) * 0.025 + 0.6;
  for (let gx = x + mx; gx < x + w - 0.1; gx += mx) minor += `M${gx.toFixed(2)} ${(cy - tick).toFixed(2)} L${gx.toFixed(2)} ${(cy + tick).toFixed(2)} `;
  for (let gy = y + my; gy < y + h - 0.1; gy += my) minor += `M${(cx - tick).toFixed(2)} ${gy.toFixed(2)} L${(cx + tick).toFixed(2)} ${gy.toFixed(2)} `;
  return (
    <Group>
      <RoundedRect x={x - bezel} y={y - bezel} width={w + bezel * 2} height={h + bezel * 2} r={r + bezel * 0.6}>
        <LinearGradient start={vec(x, y - bezel)} end={vec(x, y + h + bezel)} colors={['#3a3d44', '#1c1e23', '#111215']} />
      </RoundedRect>
      <RoundedRect x={x - bezel + 0.4} y={y - bezel + 0.4} width={w + bezel * 2 - 0.8} height={h + bezel * 2 - 0.8} r={r + bezel * 0.6} style="stroke" strokeWidth={0.6} color="rgba(255,255,255,0.14)" />
      <RoundedRect x={x} y={y} width={w} height={h} r={r}>
        <RadialGradient c={vec(x + w * 0.5, y + h * 0.5)} r={Math.max(w, h) * 0.7} colors={['#0a120d', '#050806']} />
      </RoundedRect>
      <Path path={mkP(grid)} style="stroke" strokeWidth={0.5} color={`${glow}0.13)`} />
      {showMinor ? <Path path={mkP(minor)} style="stroke" strokeWidth={0.45} color={`${glow}0.22)`} /> : null}
      {/* the glass: a soft reflection across the upper left */}
      <RoundedRect x={x} y={y} width={w} height={h} r={r}>
        <LinearGradient start={vec(x, y)} end={vec(x + w * 0.5, y + h)} colors={['rgba(255,255,255,0.05)', 'rgba(255,255,255,0)', 'rgba(255,255,255,0)']} />
      </RoundedRect>
      <RoundedRect x={x + 0.3} y={y + 0.3} width={w - 0.6} height={h - 0.6} r={r} style="stroke" strokeWidth={0.6} color="rgba(0,0,0,0.9)" />
    </Group>
  );
}

/* ── paper & cards (the lessons' card figures) ─────────────────────────── */

/** A figure panel: a dark plate with a soft shadow, a faint top sheen and a
 *  hairline lit edge (replaces the flat panel rectangles). */
export function Plate({ x, y, w, h, r = 8, fill = '#111318', edge = '#2a2d35' }: { x: number; y: number; w: number; h: number; r?: number; fill?: string; edge?: string }) {
  return (
    <Group>
      <Shadow x={x} y={y} w={w} h={h} r={r} blur={4} dx={0.6} dy={1.8} opacity={0.6} />
      <RoundedRect x={x} y={y} width={w} height={h} r={r}>
        <LinearGradient start={vec(x, y)} end={vec(x, y + h)} colors={[lighten(fill), fill, fill]} />
      </RoundedRect>
      <RoundedRect x={x + 0.5} y={y + 0.5} width={w - 1} height={h - 1} r={r} style="stroke" strokeWidth={1} color={edge} />
      <Line p1={vec(x + r, y + 1.1)} p2={vec(x + w - r, y + 1.1)} color="rgba(255,255,255,0.07)" strokeWidth={0.8} />
    </Group>
  );
}

/** A printed card: the same plate, its border in the card's ink, with a
 *  slightly lighter header band `head` units tall. */
export function Card({ x, y, w, h, r = 6, fill, edge, width = 1.4, head = 0 }: { x: number; y: number; w: number; h: number; r?: number; fill: string; edge: string; width?: number; head?: number }) {
  return (
    <Group>
      <Shadow x={x} y={y} w={w} h={h} r={r} blur={3.5} dx={0.8} dy={2} opacity={0.65} />
      <RoundedRect x={x} y={y} width={w} height={h} r={r}>
        <LinearGradient start={vec(x, y)} end={vec(x, y + h)} colors={[lighten(fill), fill]} />
      </RoundedRect>
      {head > 0 ? (
        <Group>
          <Path path={mkP(`M${x} ${y + head} L${x} ${y + r} Q${x} ${y} ${x + r} ${y} L${x + w - r} ${y} Q${x + w} ${y} ${x + w} ${y + r} L${x + w} ${y + head} Z`)} color={edge} opacity={0.14} />
          <Line p1={vec(x + 4, y + head)} p2={vec(x + w - 4, y + head)} color={edge} strokeWidth={0.6} opacity={0.5} />
        </Group>
      ) : null}
      <RoundedRect x={x + width / 2} y={y + width / 2} width={w - width} height={h - width} r={r} style="stroke" strokeWidth={width} color={edge} />
      <Line p1={vec(x + r, y + width + 0.6)} p2={vec(x + w - r, y + width + 0.6)} color="rgba(255,255,255,0.1)" strokeWidth={0.6} />
    </Group>
  );
}

/** A slightly lighter version of a #rrggbb fill (for a top sheen). */
export function lighten(hex: string, amt = 14): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const ch = (s: number) => Math.min(255, ((n >> s) & 255) + amt);
  return `#${[ch(16), ch(8), ch(0)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/** The stop-work sign: a red octagon with a white rim and bar, lit from the
 *  upper left, a soft shadow under it. `d` is the octagon's SVG path. */
export function StopSign({ d, cx, cy, r }: { d: string; cx: number; cy: number; r: number }) {
  const p = mkP(d);
  return (
    <Group>
      <Group transform={[{ translateX: r * 0.08 }, { translateY: r * 0.16 }]}>
        <Path path={p} color="rgba(0,0,0,0.6)">
          <BlurMask blur={r * 0.18} style="normal" />
        </Path>
      </Group>
      <Path path={p} color="#f4f4f4" />
      <Group transform={[{ translateX: cx }, { translateY: cy }, { scale: 0.86 }, { translateX: -cx }, { translateY: -cy }]}>
        <Path path={p}>
          <LinearGradient start={vec(cx - r, cy - r)} end={vec(cx + r, cy + r)} colors={['#f0574a', '#d8362a', '#a8231a']} />
        </Path>
      </Group>
      <Path path={p} style="stroke" strokeWidth={0.5} color="#5a120c" />
      <RoundedRect x={cx - r * 0.52} y={cy - r * 0.14} width={r * 1.04} height={r * 0.28} r={r * 0.05} color="#ffffff" />
    </Group>
  );
}
