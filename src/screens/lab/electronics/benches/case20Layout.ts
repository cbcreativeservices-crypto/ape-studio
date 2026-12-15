/**
 * Electronics Workbench Lab: Lesson 20's unit as a SCHEMATIC SHEET (art/schematic kit), built for the model
 * (benches/case20Model.ts puts it in Scene20) and drawn by benches/case20.tsx with <SchematicPanel>. Pure TS, no
 * React: the node test runs sheetProblems and labelClashes on every view. Builder BENCH-E2 (TAG BENCHE2), 2026-12-14.
 *
 * THE SAME UNIT ON EVERY JOB (no give-away): the parts, values and wires never change with the job. What changes:
 *   • POWER: GEN and U1 are drawn 'off' (unlit grey) with POWER OFF, the test signal unplugged (engine/case20.ts);
 *   • the probes: the scope probe CH1 on a test point with its CLIP on the REF line, or the meter's RED and BLACK
 *     leads across a pair (METER_ACROSS); none when PROBES is on a position of the other TOOL (the leads parked);
 *   • JOB 3's scorch mark: INLET drawn 'over' (red, with the kit's heat mark) and the words SCORCH MARK beside it,
 *     the hazard its symptom names (figure key "Heat mark").
 *
 * THE GRID (grid units, y down; whole-number pins, half-grid wires), signal left to right, 25 × 8:
 *
 *   y 1                                                       ┌──── INLET (20,1)  [SCORCH MARK]
 *   y 2   GEN + (1,2) ── TP1 (3,2) ── RV1 top (5,2)            │ U1 + rail (18,3)
 *   y 3   GEN       RV1 wiper (6,3) ── TP2 (8,3) ── C1 (11,3) ── R1 top (13,3) ── TP3 (14,3) ── U1 + (16,3)
 *   y 4   GEN − (1,4)  RV1 0 V end (5,4)               R1          U1 (18,4)  out (20,4) ─┬─ TP4 (22,4) ── OUT (23,4)
 *   y 5   └── REF line (net 0v): CLIP (3,5) · BLACK (5,5) ── R1 0 V end (13,5)   U1 − (16,5) ─┐                │
 *   y 6                       REF (8,6)                                     └─ feedback (net tp4), y 6 ┘
 *
 *   GEN, a source_ac at (1,3): its + pin (1,2) feeds TP1 and the top of RV1's track (RV1 at (5,3) turned 270°: pin b
 *   at the top (5,2), pin a at the bottom (5,4), the wiper w pointing right at (6,3)). The wiper's net is TP2's; C1, a
 *   polarized capacitor at (11,3), has its + lead toward TP2 (10,3) and its − lead (12,3) on TP3's net, which R1
 *   (turned 90°: (13,3) to (13,5)) loads to the REF line and which feeds U1's + input (16,3). U1 at (18,4), + input on
 *   top: its output (20,4) runs to TP4 (22,4) and OUT (23,4); the feedback leaves at (21,4) and runs under U1 to its −
 *   input (16,5). U1's positive rail (18,3) goes up and right to INLET (20,1), where the unit's low-voltage supply
 *   plugs in. The negative rail is not drawn (common practice on a signal schematic; the model treats U1 as ideal,
 *   gain 1). GEN's − pin, RV1's 0 V end and R1 reach the REF line; ONE reference symbol hangs from it at (8,6). No two
 *   wires cross.
 *
 *   NO VALUES ON THE SHEET: on a phone-wide panel RV1's "RV1 / 10 kΩ" and GEN's "GEN / 1 kHz" found no free place between the
 *   generator and the pot (labelClashes), so every value is in the KEY line of its part (figure.key), as before.
 *   Spacing (TP2 three steps from the wiper, INLET two steps right of the rail) is what left every word and every
 *   probe free at 338 and 353 wide from 150 to 300 tall, and at 800 × 500 at text scale 1.6 (test/electronicsCaseE2Pass2_20261214).
 */
import type { Pt, Sheet, SheetPart, SheetProbe, SheetTag, SheetWire } from '../art/schematic/sheet.ts';
import { CASE20_RV1_WIPER, NET, type MeterPoint, type ScopePoint } from '../engine/case20.ts';

/** Where each test point sits on the grid (on its net's wire). */
export const TP_AT: Readonly<Record<ScopePoint, Pt>> = {
  tp1: { x: 3, y: 2 },
  tp2: { x: 8, y: 3 },
  tp3: { x: 14, y: 3 },
  tp4: { x: 22, y: 4 },
};

/** The scope's reference CLIP: on the REF line, clear of every test point's probe. */
export const CLIP_AT: Pt = { x: 3, y: 5 };

/** The meter's two leads per position: RED on the first net of METER_ACROSS, BLACK on the 0 V end. POT TRACK and
 *  WIPER TO TRACK both end on the REF line right under RV1's 0 V end (pin a, (5,4)), at (5,5); TP3 TO 0 V ends at
 *  R1's 0 V end (its pin b, (13,5)). */
export const METER_AT: Readonly<Record<MeterPoint, { red: Pt; black: Pt }>> = {
  pot_track: { red: TP_AT.tp1, black: { x: 5, y: 5 } },
  wiper_track: { red: TP_AT.tp2, black: { x: 5, y: 5 } },
  tp3_0v: { red: TP_AT.tp3, black: { x: 13, y: 5 } },
};

export const SHEET20_COLS = 25;
export const SHEET20_ROWS = 8;
export const INLET_AT: Pt = { x: 20, y: 1 };

/** The words beside the heat mark on JOB 3 (the kit adds a look's words as a tag). */
export const SCORCH_WORDS = 'SCORCH MARK';

export type Sheet20Probes = { tool: 'scope'; point: ScopePoint } | { tool: 'meter_ohms'; point: MeterPoint } | null;

const WIRES: readonly SheetWire[] = [
  { id: 'w_tp1', net: NET.tp1, pts: [{ x: 1, y: 2 }, { x: 5, y: 2 }] },
  { id: 'w_tp2', net: NET.tp2, pts: [{ x: 6, y: 3 }, { x: 10, y: 3 }] },
  { id: 'w_tp3', net: NET.tp3, pts: [{ x: 12, y: 3 }, { x: 16, y: 3 }] },
  { id: 'w_out', net: NET.tp4, pts: [{ x: 20, y: 4 }, { x: 23, y: 4 }] },
  { id: 'w_fb', net: NET.tp4, pts: [{ x: 21, y: 4 }, { x: 21, y: 6 }, { x: 15, y: 6 }, { x: 15, y: 5 }, { x: 16, y: 5 }] },
  { id: 'w_rail', net: 'inlet', pts: [{ x: 18, y: 3 }, { x: 18, y: 1 }, INLET_AT] },
  { id: 'w_ref', net: NET.ref, pts: [{ x: 1, y: 4 }, { x: 1, y: 5 }, { x: 13, y: 5 }] },
  { id: 'w_rv1', net: NET.ref, pts: [{ x: 5, y: 4 }, { x: 5, y: 5 }] },
];

/** The unit as a sheet for these settings (see the header for what changes and what never does). */
export function sheet20(o: { powered: boolean; scorch: boolean; probes: Sheet20Probes }): Sheet {
  const lit = o.powered ? undefined : ('off' as const);
  const parts: SheetPart[] = [
    { id: 'gen', kind: 'source_ac', at: { x: 1, y: 3 }, name: 'GEN', look: lit },
    { id: 'tp1', kind: 'test_point', at: TP_AT.tp1, name: 'TP1' },
    { id: 'rv1', kind: 'pot', at: { x: 5, y: 3 }, rot: 270, name: 'RV1', wiper: CASE20_RV1_WIPER },
    { id: 'tp2', kind: 'test_point', at: TP_AT.tp2, name: 'TP2' },
    { id: 'c1', kind: 'capacitor_polar', at: { x: 11, y: 3 }, name: 'C1' },
    { id: 'r1', kind: 'resistor', at: { x: 13, y: 4 }, rot: 90, name: 'R1' },
    { id: 'tp3', kind: 'test_point', at: TP_AT.tp3, name: 'TP3' },
    { id: 'u1', kind: 'opamp', at: { x: 18, y: 4 }, name: 'U1', look: lit },
    { id: 'inlet', kind: 'terminal', at: INLET_AT, name: 'INLET', look: o.scorch ? 'over' : undefined },
    { id: 'tp4', kind: 'test_point', at: TP_AT.tp4, name: 'TP4' },
    { id: 'out', kind: 'terminal', at: { x: 23, y: 4 }, name: 'OUT' },
    { id: 'ref', kind: 'reference', at: { x: 8, y: 6 } },
  ];
  const probes: SheetProbe[] = [];
  if (o.probes?.tool === 'scope') probes.push({ at: TP_AT[o.probes.point], lead: 'scope', label: 'CH1' }, { at: CLIP_AT, lead: 'clip' });
  if (o.probes?.tool === 'meter_ohms') probes.push({ at: METER_AT[o.probes.point].red, lead: 'red' }, { at: METER_AT[o.probes.point].black, lead: 'black' });
  const tags: SheetTag[] = o.scorch ? [{ at: INLET_AT, text: SCORCH_WORDS, kind: 'note', side: 'right' }] : [];
  return { cols: SHEET20_COLS, rows: SHEET20_ROWS, parts, wires: WIRES, probes, tags };
}
