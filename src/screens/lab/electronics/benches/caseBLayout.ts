/**
 * Electronics Workbench Lab: final Case B's preamp as a SCHEMATIC SHEET (art/schematic kit), built for the model
 * (benches/caseBModel.ts puts it in SceneB) and drawn by benches/caseB.tsx with <SchematicPanel>. Pure TS, no React:
 * the node test runs sheetProblems and labelClashes on every view. Builder BENCH-E3 (TAG BENCHE3), 2026-12-14.
 *
 * THE SAME PREAMP ON EVERY JOB (no give-away): the parts, names and wires never change with the job or a repair (the
 * generator's level is never drawn). What changes:
 *   • POWER: GEN and U1 are drawn 'off' (unlit gray) with POWER OFF: the supply, the op-amp and the generator are off
 *     (engine/caseB.ts);
 *   • the probes: the scope probe CH1 on the test point TEST POINT picks, with its CLIP on the REF line (or on TP3's
 *     wire when CLIP is OUTPUT, the setup the bench refuses); or the meter's RED and BLACK leads where METER_LEADS_B
 *     puts them; none when the scope's probe is parked (TEST POINT on RAILS or RF with TOOL on SCOPE).
 *
 * THE GRID (grid units, y down; every pin a whole number), signal left to right, 26 × 10, the kit's op-amp stage
 * (art/schematic/samples.ts SAMPLE_OPAMP) spread out, Cin polarized, Rf turned upright on the right:
 *
 *   y 2                                                  +5 V (16,2)
 *   y 3   GEN + (1,3) ─ TP1 (4,3) ─ Cin (7,3) ─ T (10,3) ─ TP2 (11,3) ─ U1 + (14,3)
 *   y 4   GEN (1,4)                             Rb          U1 (16,4)   out (18,4) ─ T (20,4) ─ TP3 (23,4)
 *   y 5   GEN − (1,5)                           Rb         U1 − (14,5)                Rf top (20,5)
 *   y 6   └── REF line ─ T REF (6,6) ─ T (8,6) ─ Rb end (10,6)   −5 V (16,6)        Rf
 *   y 7                  REF (6,7)       │                     │                  Rf bottom (20,7)
 *   y 9                                  └─ Rg (12,9) ─────── (14,9) ──────────────── (20,9)
 *
 *   GEN, a source_ac at (1,4), feeds TP1 and Cin's + lead; Cin's − lead is TP2's net, which Rb (turned 90°) holds to
 *   the REF line and which runs to U1's + input (14,3). U1 at (16,4), + input on top; its rails go to the terminals
 *   "+5 V" and "−5 V" (a terminal is a port). The output (18,4) runs to TP3 (23,4); the feedback leaves at (20,4)
 *   down through Rf (upright at (20,6)) to the − input's node, which runs along the bottom (y 9) and up to U1's −
 *   input (14,5); Rg runs from that node to the REF line. ONE reference symbol at (6,7) hangs from the REF line: GEN's,
 *   Rb's and Rg's returns all reach it. No two wires cross.
 *   NO VALUES ON THE SHEET: the "Rf / 10 kΩ" and "Rb / 100 kΩ" pairs found no free place (labelClashes), so Cin, Rb,
 *   Rg and Rf carry their values in their KEY lines (figure.key). Every lead spot below is one that leaves every word
 *   and probe free at 338 and 353 wide from SHEET_MIN_H_B to 300 tall (text scale 1) and at 800 × 500 (text scale 1.6),
 *   test/electronicsCaseE3Pass2_20261214.
 */
import type { Pt, Sheet, SheetPart, SheetProbe, SheetWire } from '../art/schematic/sheet.ts';
import { divToY, scopeLayout, timePerDivText, traceExtent, voltsPerDivText, type ScopeLayout } from '../art/panels/geometry.ts';
import { NET_B, type CaseBTestPoint } from '../engine/caseB.ts';

/** The schematic panel's TRUE least height at text scale 1 (dp, width ruling 2026-12-15): every view is clash-free
 *  at 338 and 353 wide from this height up to 300 (test/electronicsCaseE3Pass2_20261214); at 118 and under, a word
 *  finds no free place. */
export const SHEET_MIN_H_B = 119;
/** The schematic takes twice the instrument's share of the drawing's height, above both panels' least heights. */
export const SHEET_FLEX_B = 2;

export const SHEETB_COLS = 26;
export const SHEETB_ROWS = 10;

/** Where each test point sits on the grid (on its net's wire). */
export const TP_AT_B: Readonly<Record<CaseBTestPoint, Pt>> = {
  tp1: { x: 4, y: 3 },
  tp2: { x: 11, y: 3 },
  tp3: { x: 23, y: 4 },
};

/** The two supply-rail terminals. */
const RAIL_POS_AT: Pt = { x: 16, y: 2 };
const RAIL_NEG_AT: Pt = { x: 16, y: 6 };

/** A point on each net where a lead may touch it (on a wire or a pin of that net). */
export const NET_AT_B: Readonly<Record<string, Pt>> = {
  [NET_B.tp1]: TP_AT_B.tp1,
  [NET_B.tp2]: TP_AT_B.tp2,
  [NET_B.tp3]: TP_AT_B.tp3,
  [NET_B.vPos]: { x: 16, y: 2.5 },
  [NET_B.vNeg]: { x: 16, y: 6 },
  [NET_B.ref]: { x: 4, y: 6 },
  [NET_B.inMinus]: { x: 20, y: 8 },
};

/** The scope's reference clip: on the REF line (CLIP on REF), or on TP3's feedback wire (OUTPUT, refused). */
export const CLIP_AT_B: Readonly<Record<string, Pt>> = {
  [NET_B.ref]: { x: 3, y: 6 },
  [NET_B.tp3]: { x: 21, y: 4 },
};

/** RF's red lead touches TP3's net on the output wire, just short of TP3 (RF is read across Rf: TP3's net to the − input's). */
const RF_RED_AT: Pt = { x: 22, y: 4 };

/** What the sheet shows of the leads (from SceneB.leads). */
export type SheetBLeads = { kind: 'scope'; tip: string | null; clip: string } | { kind: 'meter'; pairs: readonly (readonly [string, string])[] };

/** The rail names as designed (SceneB.values, printed through fmt.ts). */
export type SheetBValues = { railPos: string; railNeg: string };

const WIRES: readonly SheetWire[] = [
  { id: 'w_in', net: NET_B.tp1, pts: [{ x: 1, y: 3 }, { x: 6, y: 3 }] },
  { id: 'w_plus', net: NET_B.tp2, pts: [{ x: 8, y: 3 }, { x: 14, y: 3 }] },
  { id: 'w_rb', net: NET_B.tp2, pts: [{ x: 10, y: 3 }, { x: 10, y: 4 }] },
  { id: 'w_vp', net: NET_B.vPos, pts: [{ x: 16, y: 3 }, { x: 16, y: 2 }] },
  { id: 'w_vn', net: NET_B.vNeg, pts: [{ x: 16, y: 5 }, { x: 16, y: 6 }] },
  { id: 'w_out', net: NET_B.tp3, pts: [{ x: 18, y: 4 }, { x: 23, y: 4 }] },
  { id: 'w_fb', net: NET_B.tp3, pts: [{ x: 20, y: 4 }, { x: 20, y: 5 }] },
  { id: 'w_n', net: NET_B.inMinus, pts: [{ x: 14, y: 5 }, { x: 14, y: 9 }, { x: 20, y: 9 }, { x: 20, y: 7 }] },
  { id: 'w_rg', net: NET_B.inMinus, pts: [{ x: 13, y: 9 }, { x: 14, y: 9 }] },
  { id: 'w_gen', net: NET_B.ref, pts: [{ x: 1, y: 5 }, { x: 1, y: 6 }, { x: 10, y: 6 }] },
  { id: 'w_rgr', net: NET_B.ref, pts: [{ x: 11, y: 9 }, { x: 8, y: 9 }, { x: 8, y: 6 }] },
];

/** Where the meter's leads touch for one [red, black] pair. */
function meterAt(red: string, black: string): { red: Pt; black: Pt } | null {
  if (red === NET_B.tp3 && black === NET_B.inMinus) return { red: RF_RED_AT, black: NET_AT_B[NET_B.inMinus]! };
  const r = NET_AT_B[red];
  const b = NET_AT_B[black];
  return r && b ? { red: r, black: b } : null;
}

/** The preamp as a sheet for these settings (see the header for what changes and what never does). */
export function sheetB(o: { powered: boolean; values: SheetBValues; leads: SheetBLeads }): Sheet {
  const lit = o.powered ? undefined : ('off' as const);
  const v = o.values;
  const parts: SheetPart[] = [
    { id: 'gen', kind: 'source_ac', at: { x: 1, y: 4 }, name: 'GEN', look: lit },
    { id: 'tp1', kind: 'test_point', at: TP_AT_B.tp1, name: 'TP1' },
    { id: 'cin', kind: 'capacitor_polar', at: { x: 7, y: 3 }, name: 'Cin' },
    { id: 'tp2', kind: 'test_point', at: TP_AT_B.tp2, name: 'TP2' },
    { id: 'rb', kind: 'resistor', at: { x: 10, y: 5 }, rot: 90, name: 'Rb' },
    { id: 'u1', kind: 'opamp', at: { x: 16, y: 4 }, name: 'U1', look: lit },
    { id: 'vpos', kind: 'terminal', at: RAIL_POS_AT, name: v.railPos },
    { id: 'vneg', kind: 'terminal', at: RAIL_NEG_AT, name: v.railNeg },
    { id: 'rf', kind: 'resistor', at: { x: 20, y: 6 }, rot: 90, name: 'Rf' },
    { id: 'rg', kind: 'resistor', at: { x: 12, y: 9 }, name: 'Rg' },
    { id: 'tp3', kind: 'test_point', at: TP_AT_B.tp3, name: 'TP3' },
    { id: 'ref', kind: 'reference', at: { x: 6, y: 7 } },
  ];

  const probes: SheetProbe[] = [];
  if (o.leads.kind === 'scope') {
    const tip = o.leads.tip ? NET_AT_B[o.leads.tip] : undefined;
    const clip = CLIP_AT_B[o.leads.clip];
    if (tip && clip) probes.push({ at: tip, lead: 'scope', label: 'CH1' }, { at: clip, lead: 'clip' });
  } else {
    // RAILS gives two pairs (each rail against REF, read in turn): the sheet shows the first, the + rail.
    const pair = o.leads.pairs[0];
    const at = pair ? meterAt(pair[0], pair[1]) : null;
    if (at) probes.push({ at: at.red, lead: 'red' }, { at: at.black, lead: 'black' });
  }
  return { cols: SHEETB_COLS, rows: SHEETB_ROWS, parts, wires: WIRES, probes };
}

/* ── the scope panel and its ±4 V limit lines ──────────────────────────────── */

/** What the scope panel shows (SceneB's scope instrument). */
export type ScopeBView = {
  label: string;
  samples: readonly number[];
  voltsPerDiv: number;
  timePerDiv: number;
  trigger: { levelDiv: number; armed: boolean };
  caption: string;
  limitVolts: number | null;
};

/** The one trace's ink (yellow, a scope's first channel) and where its 0 V sits (the screen's center line). */
export const SCOPE_INK_B = 'a' as const;
export const SCOPE_ZERO_DIV_B = 0;

/** The scope panel's layout exactly as art/panels/ScopePanel.tsx builds it from the props benches/caseB.tsx passes it
 *  (one trace, its extent, the time base, the caption, no note, the trigger), so the limit lines land on its screen
 *  and the node test can run labelClashes on it. */
export function scopeLayoutB(s: ScopeBView, w: number, h: number, ts: number): ScopeLayout {
  const e = traceExtent(s.samples, s.voltsPerDiv, SCOPE_ZERO_DIV_B);
  const spec = { label: s.label, scale: voltsPerDivText(s.voltsPerDiv), zeroDiv: SCOPE_ZERO_DIV_B, endDiv: e.endDiv, offTop: e.offTop, offBottom: e.offBottom, ink: SCOPE_INK_B };
  return scopeLayout(w, h, ts, { traces: [spec], timeBase: timePerDivText(s.timePerDiv), caption: s.caption || undefined, note: undefined, trigger: s.trigger });
}

/** The limit lines' stroke (px × ts) and dash (the panels kit's dash, px × ts). */
export const LIMIT_RULE = { width: 1.2, dash: [5, 3.5] } as const;

/** One dashed limit line across the scope's screen, in panel px. */
export type LimitRule = { id: string; x0: number; x1: number; y: number; width: number; dash: number[] };

/**
 * The art/panels kit's scope has no limit-line mark, so the bench draws the ±4 V output limit itself: two dashed
 * rules across the graticule at +limit and −limit (divToY, the kit's own division scale), only when the scene has a
 * limit (the scope's trace at TP3). Inside the screen by construction: at TP3's 2 V / div the limit is at ±2 of the
 * ±4 divisions (engine/caseB.ts CASEB_VOLTS_PER_DIV).
 */
export function limitRulesB(s: ScopeBView, w: number, h: number, ts: number): LimitRule[] {
  if (s.limitVolts === null) return [];
  const L = scopeLayoutB(s, w, h, ts);
  const dash = LIMIT_RULE.dash.map((d) => d * ts);
  return [
    { id: 'limit_high', v: s.limitVolts },
    { id: 'limit_low', v: -s.limitVolts },
  ].map((r) => ({ id: r.id, x0: L.grat.x, x1: L.grat.x + L.grat.w, y: divToY(L, r.v / s.voltsPerDiv + SCOPE_ZERO_DIV_B), width: LIMIT_RULE.width * ts, dash }));
}
