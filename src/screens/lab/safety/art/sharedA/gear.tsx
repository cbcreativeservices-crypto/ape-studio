/**
 * Pro Audio Safety Lab, page group A drawings — monitor and speaker GEAR
 * (art pass 2026-12-01, the Kick Drum standard, charter §12): an in-ear
 * transmitter, the listener's belt-pack and earphones (gear only, no body),
 * a powered speaker on its stand in plan, a segmented LED meter and an
 * indicator lamp lens. Light from the upper left, layered shading, soft
 * contact shadows; the Grounding finish kit is reused. Static: no motion.
 */
import { BlurMask, Circle, Group, Line, LinearGradient, Path, RadialGradient, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { Body, Recess, Screw, mkP } from '../../../grounding/art/sharedB/finish';
import type { Box } from './ink';

const f2 = (n: number) => n.toFixed(2);

/** An in-ear monitor transmitter (half-rack) seen from the front: black
 *  face, rack screws, the display window where its name is printed, menu
 *  keys, a level knob, a power LED and the stubby antenna on top. */
export function IemTransmitter({ b }: { b: Box }) {
  const disp = { x: b.x + b.w * 0.12, y: b.y + 10, w: b.w * 0.76, h: 14 };
  return (
    <Group>
      {/* the antenna, on its connector at the top right */}
      <Rect x={b.x + b.w - 9} y={b.y - 9} width={2} height={10} color="#1b1c20" />
      <Rect x={b.x + b.w - 8.6} y={b.y - 9} width={0.6} height={9} color="rgba(255,255,255,0.3)" />
      <RoundedRect x={b.x + b.w - 10} y={b.y - 2} width={4} height={2.6} r={0.6} color="#c9ccd2" />
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={2.5} ramp={['#3a3d45', '#26282e', '#1b1c20', '#121316']} />
      {[b.y + 4, b.y + b.h - 4].map((y) => [b.x + 4, b.x + b.w - 4].map((x) => <Screw key={`${x}-${y}`} x={x} y={y} r={1.3} />))}
      <Recess x={disp.x - 1} y={disp.y - 1} w={disp.w + 2} h={disp.h + 2} r={1.5} />
      <Rect x={disp.x} y={disp.y} width={disp.w} height={disp.h}>
        <LinearGradient start={vec(disp.x, disp.y)} end={vec(disp.x, disp.y + disp.h)} colors={['#12304a', '#0b1d2a']} />
      </Rect>
      {/* menu keys and the level knob along the bottom */}
      {[0, 1, 2].map((i) => (
        <RoundedRect key={i} x={b.x + 9 + i * 7} y={b.y + b.h - 10} width={5} height={3} r={0.8} color="#4a4e57" />
      ))}
      <Circle cx={b.x + b.w - 14} cy={b.y + b.h - 8.5} r={3.2}>
        <RadialGradient c={vec(b.x + b.w - 15.2, b.y + b.h - 9.8)} r={4.5} colors={['#6b6f78', '#2b2d33', '#08090b']} />
      </Circle>
      <Line p1={vec(b.x + b.w - 14, b.y + b.h - 8.5)} p2={vec(b.x + b.w - 15.6, b.y + b.h - 10.8)} color="#e9eaee" strokeWidth={0.6} strokeCap="round" />
      <Circle cx={b.x + b.w - 23} cy={b.y + b.h - 8.5} r={1} color="#5bb0ff" />
    </Group>
  );
}

/** The listener's receiver: a belt-pack with its antenna, display, volume
 *  knob and LED. Gear only: no body is drawn. */
export function IemPack({ x, y, h }: { x: number; y: number; h: number }) {
  const w = h * 0.52;
  return (
    <Group>
      <Rect x={x + w * 0.22} y={y - 5} width={1.4} height={6} color="#1b1c20" />
      <Circle cx={x + w * 0.72} cy={y - 0.6} r={1.7}>
        <RadialGradient c={vec(x + w * 0.72 - 0.6, y - 1.2)} r={2.4} colors={['#6b6f78', '#2b2d33', '#08090b']} />
      </Circle>
      <Body x={x} y={y} w={w} h={h} r={2} ramp={['#4a4d55', '#2c2e34', '#1b1c20', '#111215']} />
      <Rect x={x + 2} y={y + 4} width={w - 4} height={h * 0.26} color="#0b1d2a" />
      <Rect x={x + 2} y={y + 4} width={w - 4} height={h * 0.26} style="stroke" strokeWidth={0.4} color="rgba(91,176,255,0.5)" />
      <Circle cx={x + w - 3} cy={y + h - 4} r={0.9} color="#5bff85" />
      <Line p1={vec(x + 2.5, y + h * 0.6)} p2={vec(x + w - 2.5, y + h * 0.6)} color="rgba(255,255,255,0.12)" strokeWidth={0.4} />
    </Group>
  );
}

/** A pair of in-ear earphones: two molded shells with their nozzles and the
 *  thin cable that joins them and runs off to the pack at (x0, y0). */
export function Earphones({ x, y, x0, y0 }: { x: number; y: number; x0: number; y0: number }) {
  const shell = (cx: number, cy: number, s: number) => (
    <Group>
      <Path path={mkP(`M${cx - 3.2 * s} ${cy - 2.8} Q${cx + 3.8 * s} ${cy - 4.2} ${cx + 3.6 * s} ${cy + 0.6} Q${cx + 3 * s} ${cy + 4} ${cx - 1.6 * s} ${cy + 3.2} Q${cx - 4 * s} ${cy + 1} ${cx - 3.2 * s} ${cy - 2.8} Z`)} color="#2c2e34" />
      <Path path={mkP(`M${cx - 3.2 * s} ${cy - 2.8} Q${cx + 3.8 * s} ${cy - 4.2} ${cx + 3.6 * s} ${cy + 0.6}`)} style="stroke" strokeWidth={0.5} color="rgba(255,255,255,0.35)" />
      <Circle cx={cx - 2.6 * s} cy={cy} r={1.1} color="#8a8f99" />
    </Group>
  );
  return (
    <Group>
      <Path path={mkP(`M${x - 4} ${y + 3} Q${x} ${y + 12} ${x + 4} ${y + 3} M${x} ${y + 9.5} C${x} ${y + 16} ${x0 + 6} ${y0 + 4} ${x0} ${y0}`)} style="stroke" strokeWidth={0.7} color="#6b6f78" />
      {shell(x - 4, y, 1)}
      {shell(x + 4, y, -1)}
    </Group>
  );
}

/** A powered loudspeaker on its stand, in plan, facing down (+y): the
 *  tripod's three feet reaching past the cabinet, the cabinet with its top
 *  grip pocket, and the perforated grille along the front. */
export function SpeakerOnStandTop({ b }: { b: Box }) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const reach = Math.max(b.w, b.h) * 0.66;
  const feet = [90, -30, 210].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return { x: cx + Math.cos(a) * reach, y: cy - Math.sin(a) * reach };
  });
  let holes = '';
  const gy0 = b.y + b.h - 7;
  let row = 0;
  for (let y = gy0 + 1.2; y < b.y + b.h - 1; y += 1.4, row++) for (let x = b.x + 1.8 + (row % 2 ? 0.7 : 0); x < b.x + b.w - 1.4; x += 1.4) holes += `M${f2(x)} ${f2(y)} L${f2(x + 0.45)} ${f2(y)} `;
  return (
    <Group>
      {feet.map((f, i) => (
        <Group key={i}>
          <Line p1={vec(cx + 0.8, cy + 1.2)} p2={vec(f.x + 0.8, f.y + 1.2)} color="rgba(0,0,0,0.5)" strokeWidth={2} strokeCap="round" />
          <Line p1={vec(cx, cy)} p2={vec(f.x, f.y)} color="#0b0c0f" strokeWidth={2.2} strokeCap="round" />
          <Line p1={vec(cx, cy)} p2={vec(f.x, f.y)} color="#6b707a" strokeWidth={1.2} strokeCap="round" />
          <Circle cx={f.x} cy={f.y} r={1.4} color="#1b1c20" />
        </Group>
      ))}
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={2} ramp={['#4a4d55', '#2c2e34', '#1b1c20', '#111215']} />
      <Recess x={cx - b.w * 0.26} y={b.y + 3} w={b.w * 0.52} h={3.2} r={1.2} />
      <Rect x={b.x + 1} y={gy0} width={b.w - 2} height={b.y + b.h - 1 - gy0} color="#15161a" />
      <Path path={mkP(holes)} style="stroke" strokeWidth={0.5} color="rgba(150,156,168,0.6)" />
    </Group>
  );
}

/** A segmented LED meter: a recessed bezel, each segment a lens (lit in its
 *  color, or a dark tint of it) and tick marks above the segment edges. */
export function LedMeter({ b, n, lit, colorOf }: { b: Box; n: number; lit: number; colorOf: (i: number) => string }) {
  const segW = b.w / n;
  let ticks = '';
  for (let i = 0; i <= n; i++) ticks += `M${f2(b.x + i * segW)} ${f2(b.y - 2.2)} L${f2(b.x + i * segW)} ${f2(b.y - (i % 4 === 0 ? 4.6 : 3.4))} `;
  return (
    <Group>
      <Recess x={b.x - 1.6} y={b.y - 1.4} w={b.w + 3.2} h={b.h + 2.8} r={2} />
      {Array.from({ length: n }, (_, i) => {
        const x = b.x + i * segW + 0.9;
        const w = segW - 1.8;
        const c = colorOf(i);
        const on = i < lit;
        return (
          <Group key={i}>
            {on ? (
              <RoundedRect x={x - 1} y={b.y - 1} width={w + 2} height={b.h + 2} r={2} color={c} opacity={0.35}>
                <BlurMask blur={2} style="normal" />
              </RoundedRect>
            ) : null}
            <RoundedRect x={x} y={b.y} width={w} height={b.h} r={1.2} color={on ? c : '#1d1f25'} />
            {!on ? <RoundedRect x={x} y={b.y} width={w} height={b.h} r={1.2} color={c} opacity={0.12} /> : null}
            <RoundedRect x={x + 0.6} y={b.y + 0.6} width={w - 1.2} height={b.h * 0.32} r={0.8} color={`rgba(255,255,255,${on ? 0.45 : 0.08})`} />
          </Group>
        );
      })}
      <Path path={mkP(ticks)} style="stroke" strokeWidth={0.5} color="#8a8f99" />
    </Group>
  );
}

/** An indicator lamp lens filling `b` (unlit unless `on`): a colored lens in
 *  a black bezel with its specular highlight. */
export function LampLens({ b, color, on = false }: { b: Box; color: string; on?: boolean }) {
  return (
    <Group>
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={3} ramp={['#2c2e34', '#1b1c20', '#111215', '#0b0c0f']} />
      <RoundedRect x={b.x + 2} y={b.y + 2} width={b.w - 4} height={b.h - 4} r={2.2}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x, b.y + b.h)} colors={on ? ['#ffb0a8', color, '#7a1e16'] : ['#3a1714', '#240d0b', '#160807']} />
      </RoundedRect>
      <RoundedRect x={b.x + 4} y={b.y + 3} width={b.w - 8} height={(b.h - 4) * 0.3} r={1.5} color="rgba(255,255,255,0.07)" />
      <RoundedRect x={b.x + 2} y={b.y + 2} width={b.w - 4} height={b.h - 4} r={2.2} style="stroke" strokeWidth={0.5} color="#000000" />
    </Group>
  );
}
