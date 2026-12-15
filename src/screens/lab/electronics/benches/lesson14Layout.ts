/**
 * Electronics Workbench lab, Lesson 14: how the ONE drawing panel (`ew.14.drawing`) is shared out. Pure, node-loadable.
 *
 * The schematic over the scope (CH1 IN, CH2 ASKS, CH3 OUT), or, when the bench refuses SINGLE SUPPLY with INPUT 3 V,
 * over the graph of where the input would swing: two canvases in the one panel, so the guide lights both. Least
 * heights at text scale 1:
 *   the schematic  SHEET_MIN_H_14: every sheet (CIRCUIT, RF, FEEDBACK, POWER), with the scope or with the refusal
 *                  graph, lays out at 338 and 353 wide with no label clash from this height up (test/electronicsBenchD1Pass2);
 *   the scope      minHeight('scope'), and the refusal graph minHeight('graph'), of the panels kit.
 */
import { minHeight } from '../art/panels/geometry.ts';

/** The schematic's least heights at text scale 1 (dp), proved by the D1 pass-2 test. The refused view draws the
 *  SINGLE SUPPLY sheet, which needs 94 since it carries C, RB and MID (FX5, EX-D-006). */
export const SHEET_MIN_H_14: Readonly<{ scope: number; refused: number }> = { scope: 98, refused: 94 };
/** The schematic takes its least height plus this share of any height above the panel's least; the graph or scope
 *  takes the rest, so its plot gets the room (EW_WIDTH_RULING 2026-12-15: plot or screen ≥ 70 dp at 338 × 255). */
export const SHEET_SPARE_SHARE = 0.25;

/** The least height of each part of the drawing, top to bottom, at text scale 1. */
export function drawingMins14(refused: boolean): { sheetMin: number; lowerMin: number; minH: number } {
  const lowerMin = refused ? minHeight('graph') : minHeight('scope');
  const sheetMin = refused ? SHEET_MIN_H_14.refused : SHEET_MIN_H_14.scope;
  return { sheetMin, lowerMin, minH: sheetMin + lowerMin };
}

/** The drawing panel's height `h` shared out: the schematic at its least height plus SHEET_SPARE_SHARE of the spare
 *  height, the scope or graph the rest. In FULL SCREEN the least heights grow with the text scale `ts`, as BenchStage's do. */
export function drawingHeights14(refused: boolean, h: number, ts = 1): { sheet: number; lower: number } {
  const d = drawingMins14(refused);
  const sheet = d.sheetMin * ts + SHEET_SPARE_SHARE * Math.max(0, h - d.minH * ts);
  return { sheet, lower: h - sheet };
}
