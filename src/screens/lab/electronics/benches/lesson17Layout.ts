/**
 * Electronics Workbench lab — Lesson 17 ("the analog / digital boundary"):
 * the PURE geometry the drawing half needs. Builder BENCH-D2, pass 2.
 *
 * SAMPLING view: a GraphPanel per recording (one, or two with LEVEL TOO HOT:
 * the recording as written, then the same samples turned down afterward).
 * The art kit's GraphPanel draws lines only, every line the same width, so:
 *   • the test signal going in is curve a, DASHED;
 *   • the wave rebuilt from the samples is curve c, SOLID;
 *   • curve b carries the FS lines (two straight rules across the plot at
 *     ± the converter's full scale) and the sample dots, each dot a small
 *     diamond outline drawn as a closed line around the sample's point. The
 *     pieces are kept apart by NaN breaks (the kit's curveD lifts the pen at a
 *     point that is not finite), and the dots come last, so the curve's end
 *     label (SAMPLES) sits at the last dot.
 * A diamond is DIAMOND_PX × ts across in screen px whatever the panel's size,
 * so its size in volts and seconds is worked out from the plot the kit's own
 * graphLayout gives for that panel (the same call GraphPanel makes).
 *
 * BLOCKS view: the model's chain and clock strips go to BlocksPanel as they
 * are; nothing here.
 *
 * Every number comes from the scene (lesson17Model.ts); this file only turns
 * the scene's real units into the kit's curve points. Node-loadable.
 */
import { graphLayout, linAxis, timeAxis, type AxisSpec, type Ink } from '../art/panels/geometry.ts';
import type { Scene17Sampling, Trace17 } from './lesson17Model.ts';

/** The symptom card's least height at text scale 1 (dp): four one-line rows (no card line wraps at the 338 dp panel
 *  of a 360 dp phone), 10 pt rows at 13 and the 11 pt row at 14.3, 6 of padding at each edge and its 1 px border:
 *  13 + 14.3 + 13 + 13 + 12 + 2 = 67.3. */
export const CARD_MIN_H_17 = 68;
/** A sampling graph's least height at text scale 1 (dp). Every graph is clash-free from 101 up at 338 and 353 wide
 *  (node test), but the SAMPLING view is a graph over the symptom card, and its plot must stay at least 70 dp tall on
 *  a 338 × 255 stage (width ruling 2026-12-15): the untitled graph's plot reaches 70 dp at 134. A panel is never
 *  drawn under its least height (bench/stageFit.ts), so 134 holds on every phone. */
export const GRAPH_MIN_H_17 = 134;
/** The clock strip's least height at text scale 1 (dp): two blocks on one row, clash-free from here up at 338 and 353
 *  wide (node test); the chain keeps the kit's minHeight('blocks'), 110, its true least height there too. */
export const CLOCK_MIN_H_17 = 52;
/** Half the width of a sample dot's diamond, in px at text scale 1. */
export const DIAMOND_PX = 2.6;

/** The time axis: the close-up's span in five ticks, in ms. */
export function samplingX(scene: Scene17Sampling): AxisSpec {
  const [t0, t1] = scene.tRange;
  return timeAxis(t0, t1, [0, 1, 2, 3, 4].map((i) => t0 + ((t1 - t0) * i) / 4), 'ms');
}

/** The volts axis: the close-up's range in five ticks. */
export function samplingY(scene: Scene17Sampling): AxisSpec {
  const [v0, v1] = scene.vRange;
  return linAxis(v0, v1, [0, 1, 2, 3, 4].map((i) => v0 + ((v1 - v0) * i) / 4), 'VOLTS (V)');
}

export type Curve17 = { id: string; label: string; points: { x: number; y: number }[]; ink: Ink; dashed?: boolean };
export type Graph17 = { id: 'recorded' | 'turned_down'; title?: string; x: AxisSpec; y: AxisSpec; curves: Curve17[] };

const BREAK = { x: Number.NaN, y: Number.NaN };
const line = (t: Trace17): { x: number; y: number }[] => t.t.map((x, i) => ({ x, y: t.v[i]! }));

/** The FS rules, then a diamond round every sample: one curve, kept apart by breaks. */
function samplesCurve(scene: Scene17Sampling, dots: Trace17, dx: number, dy: number): Curve17 {
  const [t0, t1] = scene.tRange;
  const fs = scene.fullScaleVolts;
  const points: { x: number; y: number }[] = [{ x: t0, y: fs }, { x: t1, y: fs }, BREAK, { x: t0, y: -fs }, { x: t1, y: -fs }];
  dots.t.forEach((t, i) => {
    const v = dots.v[i]!;
    points.push(BREAK, { x: t, y: v + dy }, { x: t + dx, y: v }, { x: t, y: v - dy }, { x: t - dx, y: v }, { x: t, y: v + dy });
  });
  return { id: 'samples', label: 'SAMPLES', points, ink: 'b' };
}

/** The graphs the SAMPLING view shows: the recording, and with LEVEL TOO HOT the same samples turned down. */
export function samplingGraphIds(scene: Scene17Sampling): Graph17['id'][] {
  return scene.turnedDown ? ['recorded', 'turned_down'] : ['recorded'];
}

/** One graph's axes, title and curves for a panel of w × h at text scale ts. */
export function samplingGraph(scene: Scene17Sampling, id: Graph17['id'], w: number, h: number, ts: number): Graph17 {
  const x = samplingX(scene);
  const y = samplingY(scene);
  const down = id === 'turned_down' ? scene.turnedDown : null;
  const title = scene.turnedDown ? (down ? `TURNED DOWN ${down.dbLabel}` : 'AS RECORDED') : undefined;
  const lines: Curve17[] = down
    ? [{ id: 'rebuilt', label: 'OUT', points: line(down.rebuilt), ink: 'c' }]
    : [
        { id: 'rebuilt', label: 'OUT', points: line(scene.rebuilt), ink: 'c' },
        { id: 'input', label: 'IN', points: line(scene.input), ink: 'a', dashed: true },
      ];
  const dots = down ? down.dots : scene.dots;
  // The plot's size does not depend on where the end labels sit, only on their words: lay out with the labels first.
  const names = [...lines, { label: 'SAMPLES', ink: 'b' as Ink }];
  const L = graphLayout(w, h, ts, { x, y }, { title, curves: names.map((c) => ({ label: c.label, ink: c.ink })) });
  const dx = (DIAMOND_PX * ts * (x.max - x.min)) / L.plot.w;
  const dy = (DIAMOND_PX * ts * (y.max - y.min)) / L.plot.h;
  return { id, ...(title ? { title } : {}), x, y, curves: [...lines, samplesCurve(scene, dots, dx, dy)] };
}
