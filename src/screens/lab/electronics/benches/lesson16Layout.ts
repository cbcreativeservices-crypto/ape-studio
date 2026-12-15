/**
 * Electronics Workbench lab — Lesson 16 ("DC power supplies and ripple"):
 * the PURE geometry the drawing half needs. Builder BENCH-D2, pass 2.
 *
 * THE HEAT MARK. The schematic kit draws its heat mark only on a part whose
 * look is 'over' (over its limit: a red body), and the regulator on this
 * bench never is (40 mW and 400 mW are well under the engine's 1 W limit).
 * So the REGULATOR sheet carries the heat as WORDS (a note tag, "HEAT
 * 400 mW", beside the regulator's REF leg) and lesson16.tsx draws the kit's
 * own HeatMark glyph right beside those words. `heatMarkSpot` finds where:
 * right of the words, else left, above or below them, the first spot that
 * touches no word, part, wire, dot, probe or badge of the laid-out sheet and
 * stays inside the panel. The tests hold that a spot is always found.
 * Node-loadable.
 */
import { BADGE, layoutSheet, overlaps, type SheetLayout } from '../art/schematic/geometry.ts';
import type { Sheet } from '../art/schematic/sheet.ts';

/** The schematic's least height at text scale 1 (dp): the node test proves every sheet (both views) clash-free from
 *  here up to 300, at 338 and 353 wide (the panel on a 360 and a 375 dp phone; width ruling 2026-12-15). */
export const SHEET_MIN_H_16 = 148;
/** The scope's least height at text scale 1 (dp): its caption and note rows are clash-free from 79 up (node test, 338
 *  and 353 wide), raised to 130 so the 10 × 8 divisions stay large enough to read the sawtooth (screen 88.5 dp tall,
 *  above the 70 dp floor of the width ruling). */
export const SCOPE_MIN_H_16 = 130;

/** The SPECTRUM view's dim lines under the noise floor: the SPECTRUM curve's ink, faint, as Case C draws them
 *  (benches/caseC.tsx DIM_OPACITY). */
export const SPECTRUM_DIM_OPACITY_16 = 0.3;

export type Spot = { x: number; y: number; w: number; h: number };

/** The gap between the words and the mark (px at text scale 1). */
const GAP = 2;

/** Where the heat mark goes beside the heat words (the tag whose text is `words`), or null if nowhere is free. */
export function heatMarkSpot(L: SheetLayout, words: string): Spot | null {
  const label = L.labels.find((l) => l.text === words);
  if (!label) return null;
  const w = BADGE.heatW * L.ts;
  const h = BADGE.heatH * L.ts;
  const g = GAP * L.ts;
  const cy = label.y + label.h / 2;
  const tries: Spot[] = [
    { x: label.x + label.w + g, y: cy - h / 2, w, h },
    { x: label.x - g - w, y: cy - h / 2, w, h },
    { x: label.x, y: label.y - g - h, w, h },
    { x: label.x, y: label.y + label.h + g, w, h },
  ];
  return tries.find((r) => r.x >= 0 && r.y >= 0 && r.x + r.w <= L.w && r.y + r.h <= L.h && !L.obstacles.some((o) => overlaps(r, o.r)) && !L.labels.some((l) => overlaps(r, l))) ?? null;
}

/** The heat mark as lesson16.tsx draws it (the kit's HeatMark: center, size, stroke), for this sheet at w × h. */
export function heatMarkFor(sheet: Sheet, words: string, w: number, h: number, ts: number): { cx: number; cy: number; w: number; h: number; sw: number } | null {
  const L = layoutSheet(sheet, w, h, ts);
  const r = heatMarkSpot(L, words);
  return r ? { cx: r.x + r.w / 2, cy: r.y + r.h / 2, w: r.w, h: r.h, sw: L.stroke.thin } : null;
}
