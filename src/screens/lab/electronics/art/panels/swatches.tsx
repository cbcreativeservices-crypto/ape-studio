/**
 * Electronics Workbench lab — the instrument and chart panels' shared inks,
 * the words layer every panel lays over its canvas, and the KEY swatches
 * (benchTypes KeyCell: a symbol in the KEY's 24 × 12 box, the same drawing
 * the panel makes, so a key line always matches the picture).
 *
 * Colors never carry meaning alone (charter §8): a trace also has its
 * channel number on its 0 V flag and its name on its end tag; a dashed line
 * is dashed in the drawing and in its swatch; the red lead carries "+" in the
 * KEY and the word RED on the drawing; a faulty block has a ✕ badge.
 * Static drawings only.
 */
import type { ReactNode } from 'react';
import { Circle, DashPathEffect, Group, Line, LinearGradient, Path, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { INK, Lbl, mk } from '../../../grounding/art/sharedB/parts';
import type { KeyCell } from '../../bench/benchTypes';
import type { Ink, LabelBox } from './geometry';

/** Every color the four panels use (one place, so a swatch and its drawing agree). */
export const PANEL_INK = {
  /** scope traces and graph curves: a (yellow, as a scope's first channel), b (cyan), c (violet) */
  trace: { a: '#f2e14c', b: '#5fd0ff', c: '#d59bff' } as Readonly<Record<Ink, string>>,
  /** a flag's or a tag's digit on its filled body */
  onFlag: '#0b0c0f',
  /** the trigger flag */
  trigger: INK.print,
  /** the plot's glass and grid */
  plotGlass: '#0b0e12',
  grid: 'rgba(160,176,200,0.16)',
  gridZero: 'rgba(200,210,226,0.38)',
  tick: '#8d929c',
  /** shaded bands (alternating), and the marker */
  band: ['rgba(111,168,255,0.13)', 'rgba(111,168,255,0.05)'] as const,
  marker: '#ffffff',
  markerRing: INK.amber,
  drop: 'rgba(233,234,238,0.55)',
  /** block diagram */
  blockTop: '#22252c',
  blockBottom: '#15171c',
  blockEdge: '#7b808c',
  blockLit: INK.amber,
  fault: INK.red,
  signal: INK.blue,
  noSignal: '#5d616b',
  tapDot: INK.print,
  probe: INK.amber,
  /** the multimeter */
  holster: ['#5d616a', '#44474f', '#2e3036', '#1f2125'] as const,
  lcd: ['#c4ceb6', '#aeb9a0', '#9eaa90'] as const,
  lcdInk: '#15191a',
  lcdRefused: '#8e1a10',
  dialWord: INK.print,
  dialPicked: INK.amber,
  red: { base: '#c9302a', edge: '#4a0d08', lite: 'rgba(255,190,180,0.6)' },
  black: { base: '#26282d', edge: '#050506', lite: 'rgba(170,176,188,0.5)' },
  redWord: '#ff7a6e',
  blackWord: INK.print,
} as const;

export const inkOf = (i: Ink): string => PANEL_INK.trace[i];

/** A dashed trace / curve / no-signal wire, × ts. */
export const DASH = [5, 3.5] as const;
export const dashAt = (ts: number): number[] => DASH.map((d) => d * ts);

/* ── the words over a canvas ────────────────────────────────────────────── */

/** Every word of a layout, as Lbl draws it at the layout's anchor. The width
 *  handed to Lbl is the estimated width plus room, so nothing is ever cut
 *  (Lbl still never goes under 9 pt). Words with role 'value' are skipped:
 *  the meter draws its value itself. */
export function PanelWords({ labels, color }: { labels: readonly LabelBox[]; color: (l: LabelBox) => string }) {
  return (
    <>
      {labels
        .filter((l) => l.role !== 'value')
        .map((l) => (
          <Lbl key={l.id} x={l.x} y={l.y} fs={l.fs} color={color(l)} face={l.face} align={l.align} width={l.box.w + 2 * l.fs} value>
            {l.text}
          </Lbl>
        ))}
    </>
  );
}

/* ── the KEY swatches (24 × 12 design box) ─────────────────────────────── */

export type PanelSwatchName =
  | 'trace_a'
  | 'trace_b'
  | 'trace_c'
  | 'zero_marker'
  | 'trigger_marker'
  | 'division'
  | 'curve_a'
  | 'curve_b'
  | 'curve_c'
  | 'marker_dot'
  | 'band'
  | 'block'
  | 'block_lit'
  | 'block_fault'
  | 'tap'
  | 'signal_path'
  | 'no_signal_path'
  | 'red_lead'
  | 'black_lead'
  | 'meter_dial';

export const PANEL_SWATCH_NAMES: readonly PanelSwatchName[] = [
  'trace_a',
  'trace_b',
  'trace_c',
  'zero_marker',
  'trigger_marker',
  'division',
  'curve_a',
  'curve_b',
  'curve_c',
  'marker_dot',
  'band',
  'block',
  'block_lit',
  'block_fault',
  'tap',
  'signal_path',
  'no_signal_path',
  'red_lead',
  'black_lead',
  'meter_dial',
];

const SINE_D = (() => {
  let d = '';
  for (let i = 0; i <= 32; i++) d += `${i ? 'L' : 'M'}${(1 + (i / 32) * 22).toFixed(2)} ${(6 - Math.sin((i / 32) * 2 * Math.PI * 1.5) * 4).toFixed(2)} `;
  return d.trim();
})();
const CURVE_D = 'M1 3.5 L9 3.5 Q14 3.6 17 6.5 T23 10.5';

function lineSample(d: string, color: string, dashed: boolean, w = 1.3): ReactNode {
  return (
    <Path path={mk(d)} style="stroke" strokeWidth={w} strokeJoin="round" strokeCap="round" color={color}>
      {dashed ? <DashPathEffect intervals={[3.2, 2.2]} /> : null}
    </Path>
  );
}

/** The KEY symbol for a panel part. `dashed` draws a trace or curve swatch
 *  dashed, to match a trace drawn with `dashed: true`. */
export function panelSwatch(name: PanelSwatchName, opts: { dashed?: boolean } = {}): KeyCell {
  const dashed = !!opts.dashed;
  switch (name) {
    case 'trace_a':
    case 'trace_b':
    case 'trace_c': {
      const ink = inkOf(name.slice(-1) as Ink);
      return {
        swatch: (
          <Group>
            <RoundedRect x={0} y={0} width={24} height={12} r={1.5} color="#060a08" />
            {lineSample(SINE_D, ink, dashed, 1.2)}
          </Group>
        ),
      };
    }
    case 'curve_a':
    case 'curve_b':
    case 'curve_c':
      return { swatch: lineSample(CURVE_D, inkOf(name.slice(-1) as Ink), dashed) };
    case 'zero_marker':
      // a flag pointing right at the screen's edge (its digit names the channel)
      return {
        swatch: (
          <Group>
            {/* the body is centered on x 12, where the KEY prints the letter */}
            <Path path={mk('M6 1.5 L17 1.5 L21 6 L17 10.5 L6 10.5 Z')} color={PANEL_INK.trace.a} />
            <Line p1={vec(21, 6)} p2={vec(24, 6)} color="rgba(233,234,238,0.45)" strokeWidth={0.8}>
              <DashPathEffect intervals={[1.5, 1.5]} />
            </Line>
          </Group>
        ),
        letter: '1',
        letterColor: PANEL_INK.onFlag,
      };
    case 'trigger_marker':
      return {
        swatch: (
          <Group>
            <Line p1={vec(0, 6)} p2={vec(3, 6)} color="rgba(233,234,238,0.45)" strokeWidth={0.8}>
              <DashPathEffect intervals={[1.5, 1.5]} />
            </Line>
            <Path path={mk('M3 6 L7 1.5 L18 1.5 L18 10.5 L7 10.5 Z')} color={PANEL_INK.trigger} />
          </Group>
        ),
        letter: 'T',
        letterColor: PANEL_INK.onFlag,
      };
    case 'division':
      return {
        swatch: (
          <Group>
            <RoundedRect x={0} y={0} width={24} height={12} r={1.5} color="#060a08" />
            <Path path={mk('M0.5 0.5 H23.5 V11.5 H0.5 Z M12 0.5 V11.5 M0.5 6 H23.5')} style="stroke" strokeWidth={0.7} color="rgba(120,210,150,0.55)" />
          </Group>
        ),
      };
    case 'marker_dot':
      return {
        swatch: (
          <Group>
            <Line p1={vec(14, 4)} p2={vec(14, 12)} color={PANEL_INK.drop} strokeWidth={0.8}>
              <DashPathEffect intervals={[1.5, 1.2]} />
            </Line>
            <Line p1={vec(0, 4)} p2={vec(14, 4)} color={PANEL_INK.drop} strokeWidth={0.8}>
              <DashPathEffect intervals={[1.5, 1.2]} />
            </Line>
            <Circle cx={14} cy={4} r={3} color={PANEL_INK.markerRing} />
            <Circle cx={14} cy={4} r={1.9} color={PANEL_INK.marker} />
          </Group>
        ),
      };
    case 'band':
      return {
        swatch: (
          <Group>
            <Rect x={2} y={0} width={20} height={12} color={PANEL_INK.band[0]} />
            <Line p1={vec(2, 0)} p2={vec(2, 12)} color="rgba(111,168,255,0.5)" strokeWidth={0.6} />
            <Line p1={vec(22, 0)} p2={vec(22, 12)} color="rgba(111,168,255,0.5)" strokeWidth={0.6} />
          </Group>
        ),
      };
    case 'block':
    case 'block_lit':
    case 'block_fault': {
      const lit = name === 'block_lit';
      return {
        swatch: (
          <Group>
            <RoundedRect x={2} y={1.5} width={17} height={9} r={1.5}>
              <LinearGradient start={vec(0, 1.5)} end={vec(0, 10.5)} colors={[PANEL_INK.blockTop, PANEL_INK.blockBottom]} />
            </RoundedRect>
            <RoundedRect x={2} y={1.5} width={17} height={9} r={1.5} style="stroke" strokeWidth={lit ? 1.4 : 0.8} color={lit ? PANEL_INK.blockLit : PANEL_INK.blockEdge} />
            {name === 'block_fault' ? (
              <Group>
                <Circle cx={19.5} cy={2.5} r={2.8} color={PANEL_INK.fault} />
                <Path path={mk('M18.3 1.3 L20.7 3.7 M20.7 1.3 L18.3 3.7')} style="stroke" strokeWidth={0.8} strokeCap="round" color="#ffffff" />
              </Group>
            ) : null}
          </Group>
        ),
      };
    }
    case 'tap':
      return {
        swatch: (
          <Group>
            <Line p1={vec(0, 9)} p2={vec(24, 9)} color={PANEL_INK.signal} strokeWidth={1.2} />
            <Line p1={vec(12, 9)} p2={vec(12, 3)} color={PANEL_INK.tapDot} strokeWidth={0.7} />
            <Path path={mk('M12 1 L18 2.5 L12 4 Z')} color={PANEL_INK.tapDot} />
            <Circle cx={12} cy={9} r={1.8} color={PANEL_INK.tapDot} />
          </Group>
        ),
      };
    case 'signal_path':
      return {
        swatch: (
          <Group>
            <Line p1={vec(0, 6)} p2={vec(18, 6)} color={PANEL_INK.signal} strokeWidth={1.4} />
            <Path path={mk('M24 6 L17 2.6 L17 9.4 Z')} color={PANEL_INK.signal} />
          </Group>
        ),
      };
    case 'no_signal_path':
      return {
        swatch: (
          <Group>
            <Line p1={vec(0, 6)} p2={vec(18, 6)} color={PANEL_INK.noSignal} strokeWidth={1.4}>
              <DashPathEffect intervals={[3, 2.2]} />
            </Line>
            <Path path={mk('M24 6 L17 2.6 L17 9.4 Z')} color={PANEL_INK.noSignal} />
          </Group>
        ),
      };
    case 'red_lead':
    case 'black_lead': {
      const ink = name === 'red_lead' ? PANEL_INK.red : PANEL_INK.black;
      return {
        swatch: (
          <Group>
            <Line p1={vec(0, 6)} p2={vec(14, 6)} color={ink.edge} strokeWidth={3.6} strokeCap="round" />
            <Line p1={vec(0, 6)} p2={vec(14, 6)} color={ink.base} strokeWidth={2.8} strokeCap="round" />
            <RoundedRect x={13} y={3.6} width={7} height={4.8} r={1.2} color={ink.base} />
            <RoundedRect x={13} y={3.6} width={7} height={4.8} r={1.2} style="stroke" strokeWidth={0.5} color={name === 'red_lead' ? ink.edge : '#8d929c'} />
            <Line p1={vec(20, 6)} p2={vec(24, 6)} color="#c8ccd4" strokeWidth={1} />
          </Group>
        ),
        letter: name === 'red_lead' ? '+' : '−',
        letterColor: INK.print,
      };
    }
    case 'meter_dial':
    default:
      return {
        swatch: (
          <Group>
            {[-120, -60, 0, 60, 120].map((deg) => {
              const a = (deg * Math.PI) / 180;
              return <Circle key={deg} cx={12 + Math.sin(a) * 5.6} cy={6.5 - Math.cos(a) * 5.6} r={0.8} color={deg === -60 ? PANEL_INK.dialPicked : '#8d929c'} />;
            })}
            <Circle cx={12} cy={6.5} r={3.8} color="#2b2d33" />
            <Circle cx={12} cy={6.5} r={3.8} style="stroke" strokeWidth={0.5} color="#0b0c0f" />
            <Line p1={vec(12, 6.5)} p2={vec(12 + Math.sin(-Math.PI / 3) * 3.4, 6.5 - Math.cos(-Math.PI / 3) * 3.4)} color={INK.print} strokeWidth={0.9} strokeCap="round" />
          </Group>
        ),
      };
  }
}
