/**
 * Electronics Workbench lab, Lesson 12: how the ONE drawing panel (`ew.12.drawing`) is shared out. Pure, node-loadable.
 *
 * VIEW LED: the schematic alone. VIEW RECTIFIER: the schematic over the scope (CH1 SOURCE, CH2 OUT), two canvases
 * in the one panel, so the guide lights both. Least heights at text scale 1:
 *   the LED schematic        SHEET_MIN_H_12_LED: every LED-view sheet (POWER, LED, RESISTOR) lays out at 338 and 353
 *                            wide (the two phone panels) with no label clash from this height up (test/electronicsBenchC2Pass2 proves it);
 *   the rectifier schematic  SHEET_MIN_H_12_RECT: the same for every rectifier sheet (HALF-WAVE / FULL-WAVE,
 *                            CAPACITOR OUT / IN, LINE);
 *   the scope                minHeight('scope') of the panels kit.
 *
 * THE SPLIT (lead's phone finding, 2026-12-15): the schematic gets its least height plus SHEET_SLACK_12, never more,
 * and the scope gets the rest. BenchStage never gives the drawing less than its minH (it scrolls instead); only
 * when a caller does are the two shared in proportion to their least heights.
 */
import { minHeight } from '../art/panels/geometry.ts';

/** The schematics' least heights at text scale 1 (dp), proved by the C2 pass-2 test. */
export const SHEET_MIN_H_12_LED = 100;
export const SHEET_MIN_H_12_RECT = 138;
/** What the schematic gets over its least height (dp at text scale 1) when a scope shares the panel. */
export const SHEET_SLACK_12 = 4;

/** The least height of each part of the drawing, top to bottom, at text scale 1 (scopeMin 0 = no scope). */
export function drawingMins12(view: 'led' | 'rectifier'): { scope: boolean; sheetMin: number; scopeMin: number; minH: number } {
  if (view === 'led') return { scope: false, sheetMin: SHEET_MIN_H_12_LED, scopeMin: 0, minH: SHEET_MIN_H_12_LED };
  const scopeMin = minHeight('scope');
  return { scope: true, sheetMin: SHEET_MIN_H_12_RECT, scopeMin, minH: SHEET_MIN_H_12_RECT + scopeMin };
}

/** The drawing panel's height `h` at text scale `ts` shared out: the schematic, then the scope (VIEW LED: all sheet). */
export function drawingHeights12(view: 'led' | 'rectifier', h: number, ts = 1): { sheet: number; scope: number } {
  const d = drawingMins12(view);
  if (!d.scope) return { sheet: h, scope: 0 };
  if (h < d.minH * ts) {
    const sheet = (h * d.sheetMin) / d.minH;
    return { sheet, scope: h - sheet };
  }
  const sheet = Math.min((d.sheetMin + SHEET_SLACK_12) * ts, h - d.scopeMin * ts);
  return { sheet, scope: h - sheet };
}
