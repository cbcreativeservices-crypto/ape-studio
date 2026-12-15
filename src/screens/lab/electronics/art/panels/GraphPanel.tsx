/**
 * Electronics Workbench lab — the GRAPH panel (frequency responses, RC charge
 * curves, transfer curves: Lessons 9, 11, 13, 14, 16, 17 …).
 *
 *   • a plot with a grid line at every tick and every tick mark kept; a tick
 *     LABEL is dropped only when two would touch (the first and last are
 *     always labeled), all at 9 pt or more (geometry.ts graphLayout);
 *   • a log x axis for frequency (freqAxis(): 20 Hz to 20 kHz, ticks 20, 50,
 *     100 … 20 k), linear otherwise (dbAxis, timeAxis, linAxis);
 *   • 1 to 3 curves, each its own color AND an end-of-line label right of the
 *     plot (and dashed when `dashed`), clipped to the plot;
 *   • `marker`: the dot the learner moves, its two drop lines, and its value
 *     words in the header;
 *   • `bands`: shaded vertical ranges, each with its word above the plot.
 * Every number is the caller's (an engine's) and every tick label comes from
 * the axis's `format` (compose fmt.ts). Static.
 *
 *   <GraphPanel w={w} h={h} ts={ts} x={freqAxis()} y={dbAxis(-24, 3, [3, 0, -3, -6, -12, -18, -24])}
 *     curves={[{ id: 'out', label: 'OUTPUT', points, ink: 'a' }]}
 *     marker={{ x: 1591.55, y: -3.0103, label: `${fmtHertz(1591.55)} · ${fmtDb(-3.0103)}` }}
 *     bands={[{ x0: 20, x1: 1591.55, label: 'PASSED' }, { x0: 1591.55, x1: 20000, label: 'REDUCED' }]} />
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { Canvas, Circle, DashPathEffect, Group, Line, Path, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { INK, mk } from '../../../grounding/art/sharedB/parts';
import { STROKE, curveD, graphLayout, graphY, markerAt, type AxisSpec, type GraphLayout, type Ink, type LabelBox } from './geometry';
import { PANEL_INK, PanelWords, dashAt, inkOf } from './swatches';

export type GraphCurve = { id: string; label: string; points: readonly { x: number; y: number }[]; ink: Ink; dashed?: boolean };
export type GraphBand = { x0: number; x1: number; label: string };

export type GraphPanelProps = {
  w: number;
  h: number;
  ts: number;
  x: AxisSpec;
  y: AxisSpec;
  /** 1 to 3 curves */
  curves: readonly GraphCurve[];
  /** the learner's marker: its point and its value words ("1.592 kHz · −3.01 dB") */
  marker?: { x: number; y: number; label: string };
  bands?: readonly GraphBand[];
  title?: string;
};

const WORD_INK: Readonly<Record<string, string>> = {
  title: INK.print,
  axisTitle: INK.dim,
  markerWords: INK.amber,
  band: INK.blue,
  tick: INK.dim,
};

function wordColor(l: LabelBox): string {
  if (l.role === 'endLabel' && l.ink) return inkOf(l.ink);
  return WORD_INK[l.role] ?? INK.print;
}

/** The y of a curve's last point inside the x range (its end label sits there). */
function endY(c: GraphCurve, x: AxisSpec): number | undefined {
  for (let i = c.points.length - 1; i >= 0; i--) {
    const p = c.points[i];
    if (Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= x.min && p.x <= x.max && (x.scale !== 'log' || p.x > 0)) return p.y;
  }
  return undefined;
}

export function GraphPanel({ w, h, ts, x, y, curves, marker, bands, title }: GraphPanelProps) {
  const shown = useMemo(() => curves.slice(0, 3), [curves]);
  const L = useMemo<GraphLayout>(
    () => graphLayout(w, h, ts, { x, y }, { title, markerText: marker?.label, bands, curves: shown.map((c) => ({ label: c.label, endY: endY(c, x), ink: c.ink })) }),
    [w, h, ts, x, y, title, marker?.label, bands, shown],
  );
  const paths = useMemo(() => shown.map((c) => mk(curveD(c.points, L))), [shown, L]);
  const M = marker ? markerAt(marker.x, marker.y, L) : null;
  const p = L.plot;
  const dash = dashAt(ts);
  const tick = STROKE.tick * ts;
  // a brighter line at 0 when the y range crosses it (0 dB, 0 V)
  const zeroY = y.scale !== 'log' && y.min < 0 && y.max > 0 ? graphY(L, 0) : null;
  return (
    <View style={{ width: w, height: h }} pointerEvents="none">
      <Canvas style={{ width: w, height: h }}>
        {/* the plot's glass */}
        <RoundedRect x={p.x} y={p.y} width={p.w} height={p.h} r={STROKE.corner * ts} color={PANEL_INK.plotGlass} />

        {/* bands: shaded vertical ranges (their words are above the plot) */}
        {L.bands.map((b, k) => (
          <Rect key={`b${b.i}`} x={b.x0} y={p.y} width={b.x1 - b.x0} height={p.h} color={PANEL_INK.band[k % 2]} />
        ))}

        {/* the grid: a line at every tick, and every tick mark outside the plot */}
        {L.xTicks.map((t) => (
          <Group key={`x${t.v}`}>
            <Line p1={vec(t.x, p.y)} p2={vec(t.x, p.y + p.h)} color={PANEL_INK.grid} strokeWidth={STROKE.grid * ts} />
            <Line p1={vec(t.x, p.y + p.h)} p2={vec(t.x, p.y + p.h + tick)} color={PANEL_INK.tick} strokeWidth={STROKE.grid * ts} />
          </Group>
        ))}
        {L.yTicks.map((t) => (
          <Group key={`y${t.v}`}>
            <Line p1={vec(p.x, t.y)} p2={vec(p.x + p.w, t.y)} color={PANEL_INK.grid} strokeWidth={STROKE.grid * ts} />
            <Line p1={vec(p.x - tick, t.y)} p2={vec(p.x, t.y)} color={PANEL_INK.tick} strokeWidth={STROKE.grid * ts} />
          </Group>
        ))}
        {zeroY !== null ? <Line p1={vec(p.x, zeroY)} p2={vec(p.x + p.w, zeroY)} color={PANEL_INK.gridZero} strokeWidth={STROKE.grid * ts} /> : null}
        <RoundedRect x={p.x} y={p.y} width={p.w} height={p.h} r={STROKE.corner * ts} style="stroke" strokeWidth={STROKE.grid * ts} color={PANEL_INK.tick} />

        {/* the curves */}
        {shown.map((c, i) => (
          <Path key={c.id} path={paths[i]} style="stroke" strokeWidth={STROKE.curve * ts} strokeJoin="round" strokeCap="round" color={inkOf(c.ink)}>
            {c.dashed ? <DashPathEffect intervals={dash} /> : null}
          </Path>
        ))}

        {/* end-of-line labels: a leader from the curve's end, then its line-style sample */}
        {L.ends.map((e) => (
          <Group key={`e${e.i}`}>
            {/* The leader is the dim ink of the axis words, never the curve's own colour: in the curve's colour a leader
                that drops from the curve's end read as the curve itself falling (walker WK3-B-8-02, 2026-12-15). */}
            <Line p1={vec(e.from.x, e.from.y)} p2={vec(e.to.x, e.to.y)} color={INK.dim} strokeWidth={STROKE.leader * ts} />
            <Line p1={vec(e.swatch.x0, e.swatch.y)} p2={vec(e.swatch.x1, e.swatch.y)} color={inkOf(e.ink)} strokeWidth={STROKE.swatch * ts}>
              {shown[e.i]?.dashed ? <DashPathEffect intervals={dash} /> : null}
            </Line>
          </Group>
        ))}

        {/* the marker: drop lines to both axes, the dot */}
        {M ? (
          <Group>
            <Line p1={vec(M.dropX[0].x, M.dropX[0].y)} p2={vec(M.dropX[1].x, M.dropX[1].y)} color={PANEL_INK.drop} strokeWidth={STROKE.drop * ts}>
              <DashPathEffect intervals={dash} />
            </Line>
            <Line p1={vec(M.dropY[0].x, M.dropY[0].y)} p2={vec(M.dropY[1].x, M.dropY[1].y)} color={PANEL_INK.drop} strokeWidth={STROKE.drop * ts}>
              <DashPathEffect intervals={dash} />
            </Line>
            <Circle cx={M.dot.x} cy={M.dot.y} r={(STROKE.markerDot + STROKE.markerRing) * ts} color={PANEL_INK.markerRing} />
            <Circle cx={M.dot.x} cy={M.dot.y} r={STROKE.markerDot * ts} color={PANEL_INK.marker} />
          </Group>
        ) : null}
      </Canvas>
      <PanelWords labels={L.labels} color={wordColor} />
    </View>
  );
}
