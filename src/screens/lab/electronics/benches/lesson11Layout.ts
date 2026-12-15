/**
 * Electronics Workbench lab, Lesson 11: how the ONE drawing panel (`ew.11.drawing`) is shared out. Pure, node-loadable.
 *
 * The drawing is one panel (so the guide lights the circuit and the graph together) holding two canvases, top to
 * bottom: the schematic (VIEW CIRCUIT) or the scope with CH1 IN and CH2 OUT (VIEW WAVES), then the level graph.
 * Least heights at text scale 1:
 *   the schematic  SHEET_MIN_H_11: the lowest height at which every Lesson 11 sheet (both types, every R / C / LOAD,
 *                  any FREQ) lays out with no label clash at 338 and 353 wide, the two phone panels of the lead's
 *                  width ruling 2026-12-15 (test/electronicsBenchC2Pass2 proves it);
 *   the scope      minHeight('scope') of the panels kit;
 *   the graph      minHeight('graph') of the panels kit.
 *
 * THE SPLIT (lead's phone finding, 2026-12-15: at 375 × 812 the graph's plot was about 40 dp tall while the
 * schematic had air to spare): the upper canvas gets its least height plus UPPER_SLACK, never more, and the graph
 * gets the rest. BenchStage gives the drawing at least 70 % of the glass and never less than the panel's minH (it
 * scrolls instead), so at 338 × 255 and 353 × 255 the graph's plot is at least 70 dp tall in both views (the test pins it). Only
 * when a caller gives less than minH × ts are the two shared in proportion to their least heights.
 */
import { minHeight } from '../art/panels/geometry.ts';

/** The schematic's least height at text scale 1 (dp), proved by the C2 pass-2 test. */
export const SHEET_MIN_H_11 = 102;
/** What the upper canvas gets over its least height (dp at text scale 1): a little air, the rest goes to the graph. */
export const UPPER_SLACK_11 = 4;

export type Upper11 = 'sheet' | 'scope';

/** The least height of each part of the drawing, top to bottom, at text scale 1. */
export function drawingMins11(view: 'circuit' | 'waves'): { upper: Upper11; upperMin: number; graphMin: number; minH: number } {
  const upper: Upper11 = view === 'waves' ? 'scope' : 'sheet';
  const upperMin = upper === 'scope' ? minHeight('scope') : SHEET_MIN_H_11;
  const graphMin = minHeight('graph');
  return { upper, upperMin, graphMin, minH: upperMin + graphMin };
}

/** The drawing panel's height `h` at text scale `ts` shared out: the upper part (schematic or scope) and the graph. */
export function drawingHeights11(view: 'circuit' | 'waves', h: number, ts = 1): { upper: number; graph: number } {
  const d = drawingMins11(view);
  if (h < d.minH * ts) {
    const upper = (h * d.upperMin) / d.minH;
    return { upper, graph: h - upper };
  }
  const upper = Math.min((d.upperMin + UPPER_SLACK_11) * ts, h - d.graphMin * ts);
  return { upper, graph: h - upper };
}
