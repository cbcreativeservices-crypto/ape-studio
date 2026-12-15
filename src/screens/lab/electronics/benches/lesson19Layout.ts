/**
 * Electronics Workbench lab, Lesson 19: the bench's LAYOUT (pure, node-loadable). Builder BENCH-E1, 2026-12-14.
 *
 * TWO PANELS at a time (lead ruling 3): the DRAWING (the board, or the schematic) over the instrument STRIP.
 * BenchStage gives the drawing at least 70 % of the glass (255 of a 365 dp phone glass) and never squeezes a panel
 * under its least height (a short glass scrolls the drawing), so the two least heights add up to 253 and the panels
 * share any extra 198 : 55.
 *   • 198 pt keeps the board at 5.0 pt per mm or more at 338 and 353 wide (the width less the 54 pt layer-words
 *     column gives 5.13 at 338; the height gives 5.0), the scale every printed name was sized for (engine/board.ts
 *     STAGE_PT_PER_MM = 5.0).
 *   • 55 pt holds the strip's four lines of words, or the scope trace with its spikes 7.2 pt tall (art/board
 *     geometry.ts `stripLayout`; the test measures both).
 *
 * THE SCHEMATIC SHEET (lead ruling 5): the stage drawn with the schematic kit, with the board's own names (R1 to R6,
 * C1 to C4, U1, TP1 to TP4, J1 to J3) and the engine's printed values. Grid 23 × 11 (y down; 23 columns, not 24,
 * so the grid is wide enough at 338 for C3's two-line label):
 *   • the +9 V rail runs along the top from R4 to J3; U1's supply lead drops from it; C2 hangs from it beside U1
 *     with its own REF; TP1 sits on the rail;
 *   • R4 over R5 on the left make the bias; the BIAS line runs right along row 6 to R1's foot, with TP2 on it and
 *     C3 (+ up) from it to the left REF line, where TP4 sits;
 *   • the input row (row 4): J1, C1, then U1's + input, R1 hanging from it to BIAS;
 *   • U1's − input node drops to row 9 through R3 (feedback) and joins R2, which runs back to BIAS;
 *   • U1's output runs right through C4 (+ on the output side) to J2, TP3 on the feedback lead, R6 to REF.
 * The nets are engine/board.ts's DESIGN_NETS; a net lit by SELECT is drawn 'live' (the kit's highlight).
 * Proven by the tests: sheetProblems is empty; labelClashes(layoutSheet(...)) is empty at 338 and 353 wide at every
 * height from 198 to 300, and at 800 × 500 (text scale 1.6), for every SELECT position.
 */
import type { Sheet, SheetPart, SheetWire, WireLook } from '../art/schematic/sheet.ts';
import type { DesignNet } from '../engine/board.ts';
import { NARROW_PANEL_W, PHONE_PANEL_W } from '../art/panels/geometry.ts';

/** The two panels' TRUE least heights at text scale 1 on a 338-wide panel (pt), and their share of any extra
 *  height: 198 is where the board's scale reaches 5.0 pt per mm ((198 − 8) ÷ 38 mm); 55 is the least strip height
 *  with no clash and board E's spikes at least 7 pt tall (54 gives 6.96). 198 + 55 = 253 fits the drawing's 255 dp
 *  share of a 365 dp phone glass. */
export const DRAWING_MIN_H_19 = 198;
export const STRIP_MIN_H_19 = 55;

/** The panel sizes the schematic sheet is proved at: [w, h, text scale], at both phone panel widths (EW width
 *  ruling 2026-12-15: 338 on a 360 dp phone, 353 on a 375 dp phone) from the drawing's least height (the page never
 *  draws the drawing panel shorter; a short glass scrolls it) to 300, and in FULL SCREEN at 800 × 500, ts 1.6. The
 *  test also sweeps every height between. */
export const SHEET_SIZES_19: readonly (readonly [number, number, number])[] = [
  ...[NARROW_PANEL_W, PHONE_PANEL_W].flatMap((w) => [DRAWING_MIN_H_19, 240, 280, 300].map((h) => [w, h, 1] as const)),
  [800, 500, 1.6],
];

const P = (x: number, y: number) => ({ x, y });

/** The schematic for Lesson 19: `values` are the parts list's printed values keyed by part name ("R3" → "10 kΩ"),
 *  `litNets` the design nets SELECT lights. */
export function sheet19(values: Readonly<Record<string, string>>, litNets: readonly DesignNet[]): Sheet {
  const lit = new Set<string>(litNets);
  const v = (id: string) => values[id] ?? '';
  const parts: SheetPart[] = [
    { id: 'R4', kind: 'resistor', at: P(1, 3), rot: 90, name: 'R4', value: v('R4') },
    { id: 'R5', kind: 'resistor', at: P(1, 7), rot: 90, name: 'R5', value: v('R5') },
    { id: 'TP2', kind: 'test_point', at: P(6, 6), name: 'TP2' },
    { id: 'C3', kind: 'capacitor_polar', at: P(5, 7), rot: 90, name: 'C3', value: v('C3') },
    { id: 'TP4', kind: 'test_point', at: P(2, 9), name: 'TP4' },
    { id: 'ref1', kind: 'reference', at: P(4, 10) },
    { id: 'J1', kind: 'terminal', at: P(3, 4), name: 'J1' },
    { id: 'C1', kind: 'capacitor', at: P(5, 4), name: 'C1', value: v('C1') },
    { id: 'R1', kind: 'resistor', at: P(8, 5), rot: 90, name: 'R1', value: v('R1') },
    { id: 'R2', kind: 'resistor', at: P(9, 8), name: 'R2', value: v('R2') },
    { id: 'U1', kind: 'opamp', at: P(12, 5), name: 'U1' },
    { id: 'TP1', kind: 'test_point', at: P(15, 1), name: 'TP1' },
    { id: 'ref3', kind: 'reference', at: P(12, 8) },
    { id: 'R3', kind: 'resistor', at: P(12, 9), name: 'R3', value: v('R3') },
    { id: 'C2', kind: 'capacitor', at: P(17, 2), rot: 90, name: 'C2', value: v('C2') },
    { id: 'ref2', kind: 'reference', at: P(18, 4) },
    { id: 'J3', kind: 'terminal', at: P(21, 1), name: 'J3' },
    { id: 'TP3', kind: 'test_point', at: P(15, 7), rot: 90, name: 'TP3' },
    { id: 'C4', kind: 'capacitor_polar', at: P(19, 6), name: 'C4', value: v('C4') },
    { id: 'R6', kind: 'resistor', at: P(21, 7), rot: 90, name: 'R6', value: v('R6') },
    { id: 'ref4', kind: 'reference', at: P(21, 10) },
    { id: 'J2', kind: 'terminal', at: P(22, 6), name: 'J2' },
  ];
  const w = (id: string, net: DesignNet, pts: { x: number; y: number }[]): SheetWire => {
    const look: WireLook = lit.has(net) ? 'live' : 'normal';
    return { id, net, pts, look };
  };
  const wires: SheetWire[] = [
    w('w_9', '+9V', [P(1, 2), P(1, 1), P(21, 1)]),
    w('w_9u', '+9V', [P(12, 1), P(12, 4)]),
    w('w_b1', 'BIAS', [P(1, 4), P(1, 6)]),
    w('w_b2', 'BIAS', [P(1, 6), P(8, 6)]),
    w('w_b3', 'BIAS', [P(8, 6), P(8, 8)]),
    w('w_g1', '0V', [P(1, 8), P(1, 9), P(5, 9), P(5, 8)]),
    w('w_in', 'IN', [P(3, 4), P(4, 4)]),
    w('w_inp', 'IN_P', [P(6, 4), P(10, 4)]),
    w('w_n', 'IN_N', [P(10, 6), P(10, 9), P(11, 9)]),
    w('w_g3', '0V', [P(12, 6), P(12, 7)]),
    w('w_g2', '0V', [P(17, 3), P(18, 3)]),
    w('w_out', 'AMP_OUT', [P(14, 5), P(16, 5), P(16, 6), P(18, 6)]),
    w('w_fb', 'AMP_OUT', [P(13, 9), P(15, 9), P(15, 5)]),
    w('w_o', 'OUT', [P(20, 6), P(22, 6)]),
    w('w_g4', '0V', [P(21, 8), P(21, 9)]),
  ];
  return { cols: 23, rows: 11, parts, wires };
}
