/**
 * Electronics Workbench lab — the BLOCK-DIAGRAM STRIP (Lessons 7, 17, 20):
 * a signal chain left to right, one row when it fits at 9 pt or more, else
 * two rows (left to right, then down: the wire turns the corner through the
 * lane between the rows, with its arrow).
 *
 *   • `taps`: test points TP1 … on the wire after a block (`after` is the
 *     block's index, −1 = the lead-in), each a dot and its word above the wire;
 *   • `active`: block ids drawn lit (an amber edge, thicker);
 *   • `fault`: a block id with a ✕ badge on its corner;
 *   • `probeAt`: a test point id: the probe is drawn touching that dot;
 *   • `dimAfter`: a test point id: past that point the path is gray and dashed
 *     (no signal) and the blocks after it are dimmed.
 * Static. Layout: geometry.ts blocksLayout.
 *
 *   <BlocksPanel w={w} h={h} ts={ts}
 *     blocks={[{ id: 'gen', label: 'GENERATOR', sub: '1 kHz' }, { id: 'pre', label: 'PREAMP' }, { id: 'out', label: 'OUTPUT' }]}
 *     taps={[{ id: 'tp1', after: 0, label: 'TP1' }, { id: 'tp2', after: 1, label: 'TP2' }]} probeAt="tp2" fault="pre" dimAfter="tp2" />
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { Canvas, Circle, DashPathEffect, Group, LinearGradient, Path, RoundedRect, vec } from '@shopify/react-native-skia';
import { INK, mk } from '../../../grounding/art/sharedB/parts';
import { STROKE, blocksLayout, type BlockSpec, type BlocksLayout, type LabelBox, type Pt, type TapSpec } from './geometry';
import { PANEL_INK, PanelWords, dashAt } from './swatches';

export type BlocksPanelProps = {
  w: number;
  h: number;
  ts: number;
  blocks: readonly BlockSpec[];
  taps?: readonly TapSpec[];
  /** block id(s) drawn lit */
  active?: string | readonly string[];
  /** the block id with a ✕ badge */
  fault?: string;
  /** the test point id the probe touches */
  probeAt?: string;
  /** the test point id after which the path carries no signal */
  dimAfter?: string;
};

const DIM = 0.45;

const polyD = (pts: readonly Pt[]): string => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');

/** An arrowhead whose tip is at `tip`, pointing right. */
const arrowD = (tip: Pt, len: number): string => `M${tip.x} ${tip.y} L${tip.x - len} ${tip.y - len * 0.55} L${tip.x - len} ${tip.y + len * 0.55} Z`;

export function BlocksPanel({ w, h, ts, blocks, taps = [], active, fault, probeAt, dimAfter }: BlocksPanelProps) {
  const L = useMemo<BlocksLayout>(() => blocksLayout(w, h, ts, blocks, taps), [w, h, ts, blocks, taps]);
  const lit = new Set(typeof active === 'string' ? [active] : (active ?? []));
  const dimTap = dimAfter ? L.taps.find((t) => t.id === dimAfter) : undefined;
  const probe = probeAt ? L.taps.find((t) => t.id === probeAt) : undefined;
  const dash = dashAt(ts);
  const dimBlock = (i: number) => !!dimTap && i >= dimTap.wire;

  // each wire as lit and dark runs (the wire the dim point sits on is split there)
  const runs: { key: string; pts: Pt[]; on: boolean; arrow: Pt | null }[] = [];
  for (const wv of L.wires) {
    const end = wv.pts[wv.pts.length - 1];
    // a wire into a block ends at that block's left edge; the output lead's arrow is at its end
    const arrowTip: Pt = end;
    if (!dimTap || wv.to < dimTap.wire) runs.push({ key: `w${wv.to}`, pts: wv.pts, on: true, arrow: arrowTip });
    else if (wv.to > dimTap.wire) runs.push({ key: `w${wv.to}`, pts: wv.pts, on: false, arrow: arrowTip });
    else {
      const [a, ...rest] = wv.pts;
      runs.push({ key: `w${wv.to}a`, pts: [a, dimTap.at], on: true, arrow: null });
      runs.push({ key: `w${wv.to}b`, pts: [dimTap.at, ...rest], on: false, arrow: arrowTip });
    }
  }

  const wordColor = (l: LabelBox): string => {
    if (l.role === 'tap') return l.id === `tap_${probeAt}` ? PANEL_INK.probe : INK.print;
    const host = l.host ?? '';
    const i = L.blocks.findIndex((b) => `block_${b.id}` === host);
    const dimmed = i >= 0 && dimBlock(i);
    if (l.role === 'blockSub') return dimmed ? INK.faint : INK.dim;
    return dimmed ? INK.faint : INK.print;
  };

  return (
    <View style={{ width: w, height: h }} pointerEvents="none">
      <Canvas style={{ width: w, height: h }}>
        {/* the path: lit runs solid blue, no-signal runs gray dashed; each ends in its arrow */}
        {runs.map((r) => (
          <Group key={r.key}>
            <Path path={mk(polyD(r.pts))} style="stroke" strokeWidth={L.wireW} strokeJoin="round" color={r.on ? PANEL_INK.signal : PANEL_INK.noSignal}>
              {r.on ? null : <DashPathEffect intervals={dash} />}
            </Path>
            {r.arrow ? <Path path={mk(arrowD(r.arrow, L.arrow))} color={r.on ? PANEL_INK.signal : PANEL_INK.noSignal} /> : null}
          </Group>
        ))}

        {/* the blocks */}
        {L.blocks.map((b) => {
          const on = lit.has(b.id);
          const dimmed = dimBlock(b.i);
          const { r } = b;
          return (
            <Group key={b.id} opacity={dimmed ? DIM : 1}>
              <RoundedRect x={r.x + 1 * ts} y={r.y + 1.5 * ts} width={r.w} height={r.h} r={STROKE.corner * 2 * ts} color="rgba(0,0,0,0.45)" />
              <RoundedRect x={r.x} y={r.y} width={r.w} height={r.h} r={STROKE.corner * 2 * ts}>
                <LinearGradient start={vec(r.x, r.y)} end={vec(r.x, r.y + r.h)} colors={[PANEL_INK.blockTop, PANEL_INK.blockBottom]} />
              </RoundedRect>
              <RoundedRect
                x={r.x}
                y={r.y}
                width={r.w}
                height={r.h}
                r={STROKE.corner * 2 * ts}
                style="stroke"
                strokeWidth={(on ? STROKE.blockLit : STROKE.blockEdge) * ts}
                color={on ? PANEL_INK.blockLit : PANEL_INK.blockEdge}
              />
            </Group>
          );
        })}

        {/* the ✕ badge on the faulty block */}
        {L.blocks
          .filter((b) => b.id === fault)
          .map((b) => {
            const { cx, cy, r } = b.badge;
            const k = r * 0.45;
            return (
              <Group key={`f${b.id}`}>
                <Circle cx={cx} cy={cy} r={r} color={PANEL_INK.fault} />
                <Circle cx={cx} cy={cy} r={r} style="stroke" strokeWidth={0.8} color="#2a0805" />
                <Path path={mk(`M${cx - k} ${cy - k} L${cx + k} ${cy + k} M${cx + k} ${cy - k} L${cx - k} ${cy + k}`)} style="stroke" strokeWidth={1.4 * ts} strokeCap="round" color="#ffffff" />
              </Group>
            );
          })}

        {/* test points: a dot on the wire (its word above) */}
        {L.taps.map((t) => (
          <Group key={t.id}>
            <Circle cx={t.at.x} cy={t.at.y} r={L.dotR + 0.8 * ts} color="#0b0c0f" />
            <Circle cx={t.at.x} cy={t.at.y} r={L.dotR} color={t.id === probeAt ? PANEL_INK.probe : PANEL_INK.tapDot} />
          </Group>
        ))}

        {/* the probe touching its test point from below: a metal tip and the start of its handle */}
        {probe ? (
          <Group>
            <Path
              path={mk(`M${probe.at.x} ${probe.at.y + L.dotR} L${probe.at.x - STROKE.pole * ts} ${probe.at.y + L.dotR + STROKE.probeGap * ts} L${probe.at.x + STROKE.pole * ts} ${probe.at.y + L.dotR + STROKE.probeGap * ts} Z`)}
              color="#c8ccd4"
            />
            <RoundedRect
              x={probe.at.x - (STROKE.probeW * ts) / 2}
              y={probe.at.y + L.dotR + STROKE.probeGap * ts}
              width={STROKE.probeW * ts}
              height={Math.max(4 * ts, L.blocks[0] ? L.blocks[0].r.h / 2 - L.dotR - STROKE.probeGap * ts - 1 * ts : 4 * ts)}
              r={(STROKE.probeW * ts) / 2}
              color={PANEL_INK.probe}
            />
          </Group>
        ) : null}
      </Canvas>
      <PanelWords labels={L.labels} color={wordColor} />
    </View>
  );
}
