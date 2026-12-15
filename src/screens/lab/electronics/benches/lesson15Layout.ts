/**
 * Electronics Workbench lab, Lesson 15: how the ONE drawing panel (`ew.15.drawing`) is shared out. Pure, node-loadable.
 *
 * VIEW SUMMING and VIEW DIFFERENTIAL: the schematic over the scope (CH1, CH2, CH3), two canvases in the one panel, so
 * the guide lights both. VIEW LOADING: the schematic alone. Least heights at text scale 1, each proved by
 * test/electronicsBenchD1Pass2 (every sheet of the view, every setting, lays out at 338 and 353 wide with no label clash from
 * this height up); the scope's is minHeight('scope') of the panels kit.
 */
import { minHeight } from '../art/panels/geometry.ts';

export type View15 = 'summing' | 'differential' | 'loading';

/** The schematics' least heights at text scale 1 (dp), proved by the D1 pass-2 test. */
export const SHEET_MIN_H_15: Readonly<Record<View15, number>> = { summing: 94, differential: 104, loading: 126 };
/** The schematic takes its least height plus this share of any height above the panel's least; the graph or scope
 *  takes the rest, so its plot gets the room (EW_WIDTH_RULING 2026-12-15: plot or screen ≥ 70 dp at 338 × 255). */
export const SHEET_SPARE_SHARE = 0.25;

/** The least height of each part of the drawing, top to bottom, at text scale 1 (scopeMin 0 = no scope). */
export function drawingMins15(view: View15): { scope: boolean; sheetMin: number; scopeMin: number; minH: number } {
  const sheetMin = SHEET_MIN_H_15[view];
  if (view === 'loading') return { scope: false, sheetMin, scopeMin: 0, minH: sheetMin };
  const scopeMin = minHeight('scope');
  return { scope: true, sheetMin, scopeMin, minH: sheetMin + scopeMin };
}

/** The drawing panel's height `h` shared out: the schematic at its least height plus SHEET_SPARE_SHARE of the spare
 *  height, the scope the rest. In FULL SCREEN the least heights grow with the text scale `ts`, as BenchStage's do. */
export function drawingHeights15(view: View15, h: number, ts = 1): { sheet: number; scope: number } {
  const d = drawingMins15(view);
  if (!d.scope) return { sheet: h, scope: 0 };
  const sheet = d.sheetMin * ts + SHEET_SPARE_SHARE * Math.max(0, h - d.minH * ts);
  return { sheet, scope: h - sheet };
}
