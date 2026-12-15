/**
 * Electronics Workbench lab, Lesson 6: the generator's hookup drawn as a schematic sheet, and how the ONE drawing
 * panel (`ew.06.drawing`) is shared out. Pure, node-loadable. Builder BENCH-B, 2026-12-14 (pass 2).
 *
 * THE SHEET (11 × 5 grid units):
 *   G (the generator, an AC source) stands on the left, its OUTPUT side up at (2, 1), its REFERENCE side down at
 *   (2, 3). The OUTPUT wire runs along the top to the OUTPUT terminal (9, 1); the REFERENCE wire drops to the bottom
 *   rail and runs to the REFERENCE terminal (9, 4). The 50 Ω load stands at x 5 (pins (5, 2) and (5, 4)): its lower
 *   pin sits on the REFERENCE rail, its upper lead (`w_load`) runs up to the OUTPUT wire. While LOAD is OPEN that lead
 *   is drawn 'missing' (dashed, connected to nothing) and the load dim: the KEY's "drawn dashed when LOAD is OPEN".
 *   The scope's probe tip touches the OUTPUT wire at (8, 1) and carries the probe's factor as its word ("×10 PROBE");
 *   the reference clip touches the REFERENCE wire at (8, 4), or the OUTPUT wire at (4, 1) when CLIP is on OUTPUT.
 *
 * THE PANEL: the scope screen over the sheet. Least heights at text scale 1:
 *   the scope   SCOPE_MIN_H_06: every Lesson 6 screen at 359 wide with no word clash and a division of at least
 *               SCOPE.MIN_DIV (the kit's own rule; the kit's minHeight('scope') is the same 114);
 *   the sheet   SHEET_MIN_H_06: every Lesson 6 sheet at 359 wide with no word clash.
 * Together at most 114 + 122 = 236 points: inside the 260 a 359 × 300 stage leaves the drawing once the KEY strip
 * keeps its 40. The pass-2 test proves every number here.
 */
import type { Sheet, SheetPart, SheetProbe, SheetWire } from '../art/schematic/sheet.ts';

export const SCOPE_MIN_H_06 = 114;
export const SHEET_MIN_H_06 = 122;

export type Hookup06 = { loadConnected: boolean; loadLabel: string; freq: string; probeWord: string; clip: 'reference' | 'output' };

/** The generator, the load and the scope's two connections as the kit's sheet. */
export function hookupSheet06(o: Hookup06): Sheet {
  const parts: SheetPart[] = [
    { id: 'g', kind: 'source_ac', at: { x: 2, y: 2 }, name: 'G', value: o.freq },
    { id: 'rl', kind: 'resistor', at: { x: 5, y: 3 }, rot: 90, value: o.loadLabel, ...(o.loadConnected ? {} : { look: 'dim' as const }) },
    { id: 'out', kind: 'terminal', at: { x: 9, y: 1 }, name: 'OUTPUT' },
    { id: 'ref', kind: 'terminal', at: { x: 9, y: 4 }, name: 'REFERENCE' },
  ];
  const wires: SheetWire[] = [
    { id: 'w_out', net: 'out', pts: [{ x: 2, y: 1 }, { x: 9, y: 1 }] },
    { id: 'w_ref', net: 'ref', pts: [{ x: 2, y: 3 }, { x: 2, y: 4 }, { x: 9, y: 4 }] },
    { id: 'w_load', net: 'out', ...(o.loadConnected ? {} : { look: 'missing' as const }), pts: [{ x: 5, y: 1 }, { x: 5, y: 2 }] },
  ];
  const probes: SheetProbe[] = [
    { at: { x: 8, y: 1 }, lead: 'scope', label: o.probeWord },
    { at: o.clip === 'output' ? { x: 4, y: 1 } : { x: 8, y: 4 }, lead: 'clip' },
  ];
  return { cols: 11, rows: 5, parts, wires, probes };
}

/** The drawing panel's least heights at text scale 1. */
export function drawingMins06(): { scopeMin: number; sheetMin: number; minH: number } {
  return { scopeMin: SCOPE_MIN_H_06, sheetMin: SHEET_MIN_H_06, minH: SCOPE_MIN_H_06 + SHEET_MIN_H_06 };
}

/** The drawing panel's height `h` shared out in proportion to the least heights. */
export function drawingHeights06(h: number): { scope: number; sheet: number } {
  const d = drawingMins06();
  const scope = (h * d.scopeMin) / d.minH;
  return { scope, sheet: h - scope };
}
