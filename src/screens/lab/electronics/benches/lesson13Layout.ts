/**
 * Electronics Workbench lab, Lesson 13: how the ONE drawing panel (`ew.13.drawing`) is shared out. Pure, node-loadable.
 *
 * VIEW AMPLIFIER: the schematic over the collector-voltage graph, two canvases in the one panel, so the guide lights
 * both. VIEW SWITCH: the schematic alone. Least heights at text scale 1:
 *   the amplifier schematic  SHEET_MIN_H_13_AMP: every AMPLIFIER sheet (POWER, COLLECTOR CURRENT) lays out at 338 and
 *                            353 wide with no label clash from this height up (test/electronicsBenchD1Pass2 proves it);
 *   the switch schematic     SHEET_MIN_H_13_SWITCH: the same for every SWITCH sheet (POWER, GATE);
 *   the graph                minHeight('graph') of the panels kit.
 */
import { minHeight } from '../art/panels/geometry.ts';

/** The schematics' least heights at text scale 1 (dp), proved by the D1 pass-2 test. */
export const SHEET_MIN_H_13_AMP = 78;
export const SHEET_MIN_H_13_SWITCH = 116;
/** The schematic takes its least height plus this share of any height above the panel's least; the graph or scope
 *  takes the rest, so its plot gets the room (EW_WIDTH_RULING 2026-12-15: plot or screen ≥ 70 dp at 338 × 255). */
export const SHEET_SPARE_SHARE = 0.25;

/** The least height of each part of the drawing, top to bottom, at text scale 1 (graphMin 0 = no graph). */
export function drawingMins13(view: 'amplifier' | 'switch'): { graph: boolean; sheetMin: number; graphMin: number; minH: number } {
  if (view === 'switch') return { graph: false, sheetMin: SHEET_MIN_H_13_SWITCH, graphMin: 0, minH: SHEET_MIN_H_13_SWITCH };
  const graphMin = minHeight('graph');
  return { graph: true, sheetMin: SHEET_MIN_H_13_AMP, graphMin, minH: SHEET_MIN_H_13_AMP + graphMin };
}

/** The drawing panel's height `h` shared out: the schematic at its least height plus SHEET_SPARE_SHARE of the spare
 *  height, the graph the rest. In FULL SCREEN the least heights grow with the text scale `ts`, as BenchStage's do. */
export function drawingHeights13(view: 'amplifier' | 'switch', h: number, ts = 1): { sheet: number; graph: number } {
  const d = drawingMins13(view);
  if (!d.graph) return { sheet: h, graph: 0 };
  const sheet = d.sheetMin * ts + SHEET_SPARE_SHARE * Math.max(0, h - d.minH * ts);
  return { sheet, graph: h - sheet };
}
