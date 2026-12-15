/**
 * Electronics Workbench lab, Lesson 5: the loop drawn as a schematic sheet, and how the ONE drawing panel
 * (`ew.05.drawing`) is shared out. Pure, node-loadable. Builder BENCH-B, 2026-12-14 (pass 2).
 *
 * THE SHEET (14 × 4 grid units, the Lesson 2 loop drawn low and wide so it reads at 104 points tall):
 *   V1 (the 5 V source) stands on the left, its + terminal up at (2, 1), its − terminal down at (2, 3). The top rail
 *   runs from V1's + terminal to the switch S1 (pins (4, 1) and (6, 1)), then along `w_gap` to R1's top pin (9, 1).
 *   R1 stands at x 9 (pins (9, 1) and (9, 3)), R2 at x 12: R2's leads (`w_r2a` along the top from R1's top pin,
 *   `w_r2b` along the bottom back to R1's lower pin) are drawn 'missing' (dashed, connected to nothing) and R2 itself
 *   dim while PARALLEL R2 is OUT. With R2 IN, three wires meet at each of R1's pins: the kit draws the two dots by
 *   itself. The return runs along the bottom from R1 to V1's − terminal. No reference symbol: the lesson's KEY has
 *   none, and the loop's return is named by V1's − terminal (the solver is given the net 'ref').
 *   IN SERIES: `w_gap` is drawn 'broken' (a gap with red ticks, conducting on each side only) and the meter's probes
 *   touch each side of the gap; the meter (drawn under the sheet) fills the gap.
 *   POWER: V1 is drawn 'off' (grey) and the switch open while POWER is OFF. No current arrows: the meter is the
 *   lesson's only way to read a current (the KEY lists no arrow).
 *   toCircuit(sheet) is the engine's own loop (test/electronicsBenchBPass2 proves the solve is the same).
 *
 * THE PANEL: the sheet (or, on a cable position, the XLR cable drawing: art/xlrCable) over the meter. Each part's
 * least height at text scale 1:
 *   the sheet      SHEET_MIN_H_05: every Lesson 5 sheet (every setting) lays out at 359 wide with no word clash;
 *   the cable      XLR_MIN_H (art/xlrCable/geometry.ts);
 *   the meter      METER_MIN_H_05: every Lesson 5 meter face at 359 wide with no word clash and the value at
 *                  METER.VALUE_MIN_FS or more (the kit's own rule; the kit's minHeight('meter') = 166 is sized for
 *                  a refusal line, POWER IS ON, that this page never prints).
 * The loop view needs 102 + 151 = 253 points, the cable view 82 + 151 = 233: inside the 260 a 359 × 300 stage
 * leaves the drawing once the KEY strip keeps its 40 (keyStripA stageSplit). The test proves every number here.
 */
import type { Sheet, SheetPart, SheetProbe, SheetWire } from '../art/schematic/sheet.ts';
import { XLR_MIN_H } from '../art/xlrCable/geometry.ts';
import type { Scene05 } from './lesson05Model.ts';

/** The sheet's least height at text scale 1 (dp), proved by the pass-2 test. */
export const SHEET_MIN_H_05 = 102;
/** The meter's least height at text scale 1 (dp), proved by the pass-2 test. */
export const METER_MIN_H_05 = 151;

type At = { x: number; y: number };
/** Where the tips touch, by the red tip's net (loopCircuit05): ACROSS SOURCE on V1's leads, ACROSS RESISTOR on R1's
 *  leads, IN SERIES each side of the gap in `w_gap` (the gap is centered on it, x 7.25 to 7.75). */
const TIPS: Readonly<Record<string, { red: At; black: At }>> = {
  p: { red: { x: 3, y: 1 }, black: { x: 3, y: 3 } },
  r_top: { red: { x: 8, y: 1 }, black: { x: 8, y: 3 } },
  s: { red: { x: 6.5, y: 1 }, black: { x: 8, y: 1 } },
};

type Loop = Omit<Scene05['loop'], 'sheet'>;

/** The loop as the kit's sheet, for the present scene. */
export function loopSheet05(loop: Loop, probes: Scene05['probes']): Sheet {
  const r2 = !loop.r2Dashed;
  const parts: SheetPart[] = [
    { id: 'v1', kind: 'source_dc', at: { x: 2, y: 2 }, name: 'V1', value: loop.values.v1, ...(loop.sourceOn ? {} : { look: 'off' as const }) },
    { id: 's1', kind: 'switch', at: { x: 5, y: 1 }, name: 'S1', closed: loop.switchClosed },
    { id: 'r1', kind: 'resistor', at: { x: 9, y: 2 }, rot: 90, name: 'R1', value: loop.values.r1 },
    { id: 'r2', kind: 'resistor', at: { x: 12, y: 2 }, rot: 90, name: 'R2', value: loop.values.r2, ...(r2 ? {} : { look: 'dim' as const }) },
  ];
  const wires: SheetWire[] = [
    { id: 'w_top', net: 'p', pts: [{ x: 2, y: 1 }, { x: 4, y: 1 }] },
    { id: 'w_gap', net: 'r_top', ...(loop.openedForMeter ? { look: 'broken' as const } : {}), pts: [{ x: 6, y: 1 }, { x: 9, y: 1 }] },
    { id: 'w_r2a', net: 'r_top', ...(r2 ? {} : { look: 'missing' as const }), pts: [{ x: 9, y: 1 }, { x: 12, y: 1 }] },
    { id: 'w_ret', net: 'ref', pts: [{ x: 9, y: 3 }, { x: 2, y: 3 }] },
    { id: 'w_r2b', net: 'ref', ...(r2 ? {} : { look: 'missing' as const }), pts: [{ x: 12, y: 3 }, { x: 9, y: 3 }] },
  ];
  const probeList: SheetProbe[] = [];
  if (probes.on === 'loop') {
    const t = TIPS[probes.red] ?? TIPS.r_top!;
    probeList.push({ at: t.red, lead: 'red' }, { at: t.black, lead: 'black' });
  }
  return { cols: 14, rows: 4, parts, wires, probes: probeList };
}

/** The drawing panel's least heights at text scale 1: the upper part (sheet or cable) and the meter. */
export function drawingMins05(view: Scene05['view']): { upperMin: number; meterMin: number; minH: number } {
  const upperMin = view === 'cable' ? XLR_MIN_H : SHEET_MIN_H_05;
  return { upperMin, meterMin: METER_MIN_H_05, minH: upperMin + METER_MIN_H_05 };
}

/** The drawing panel's height `h` shared out in proportion to the least heights. */
export function drawingHeights05(view: Scene05['view'], h: number): { upper: number; meter: number } {
  const d = drawingMins05(view);
  const upper = (h * d.upperMin) / d.minH;
  return { upper, meter: h - upper };
}
