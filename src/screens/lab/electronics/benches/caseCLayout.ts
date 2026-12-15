/**
 * Electronics Workbench Lab: final Case C's unit as a SCHEMATIC SHEET (art/schematic kit) and the spectrum's GRAPH
 * content (art/panels kit), built for the model (benches/caseCModel.ts puts the sheet in SceneC) and drawn by
 * benches/caseC.tsx. Pure TS, no React: the node test runs sheetProblems and labelClashes on every view, and
 * graphLayout + labelClashes on every spectrum. Builder BENCH-E4 (TAG BENCHE4), 2026-12-14.
 *
 * THE SAME UNIT ON EVERY JOB (no give-away): the parts, names and wires never change with the job. What changes:
 *   • POWER: WALL POWER and AUDIO STAGE are drawn 'off' (unlit grey) with POWER OFF;
 *   • the probe: the instrument's probe CH1 on the chosen test point, its CLIP always on the 0 V line;
 *   • JOB 3's cracked cover: WALL POWER drawn 'fault' (the kit's red ✕ badge) with the words CRACKED COVER beside
 *     it, the visible hazard its own report names (figure key line 2).
 *
 * THE GRID (grid units, y down; whole-number pins), 27 × 12 (width ruling 2026-12-15: clash-free at 338 and 353 wide):
 *
 *   y 3   [CLOSED] out (5,3) ── C1 + (10,3) ── chevrons LOAD 10 mA ────────── RAIL TP (19,3) ┐ corner
 *   y 4    bottom (3,4)          C1 (10,4)                                                     │
 *   y 5    │ WALL POWER          C1 − (10,5)                                                   │
 *   y 6    │                     │                                           AUDIO STAGE (name tag at (19,6.3), right)
 *   y 7    │ CRACKED COVER       │                                                     top (19,7)
 *   y 8    │                     │  ○ (11,8) ── SIGNAL IN TP (14,8) ── in (17,8) [AUDIO STAGE] out (21,8) ── OUTPUT TP (23,8) ── ○ (25,8)
 *   y 9    │                     │                                                   bottom (19,9)
 *   y 10   └───────── REF (6,11) ┴──────── CLIP (15,10) ────────────────────────────────────┘
 *
 *   WALL POWER is the kit's generic `block` at (3,3), rot 0, its legs as sheet.ts names them: `in` (1,3) is the wall
 *   cord's side, wired to nothing on this bench; `out` (5,3) feeds the RAIL; `bottom` (3,4) is its 0 V return; `top`
 *   is not wired (the kit draws it only when wired). Inside the box, the word CLOSED says it is not opened; it is
 *   never probed and holds no test point. Its name, WALL POWER, is a name tag beside its 0 V leg just under the box:
 *   above the box is where the kit puts JOB 3's ✕ badge, and the CRACKED COVER words sit under the name. C1, a
 *   polarized capacitor turned 90° at (10,4), has its + lead on the RAIL (10,3) and its − lead (10,5) on the 0 V line.
 *   The RAIL runs on to the AUDIO STAGE's `top` lead (19,7), turning down at (19,3): two wires, so the chevrons,
 *   marked LOAD 10 mA, stay on the long run (the load current the stage and the rest of the unit draw) and the corner
 *   is free for the RAIL test point. The AUDIO STAGE block at (19,8): `in` (17,8) from SIGNAL IN (the customer's
 *   cable plugs into the terminal at (11,8)), `out` (21,8) to OUTPUT (the terminal at (25,8)), `bottom` (19,9) to
 *   0 V. ONE reference symbol hangs from the 0 V line at (6,11). No two wires cross. The three test points carry the
 *   three TEST POINT names, RAIL, SIGNAL IN and OUTPUT.
 *
 *   AUDIO STAGE'S NAME IS A TAG just above the box, right of its RAIL lead, in every view: the kit's own place for a
 *   block's name (right of the box, under the output wire) is where the probe hangs when it is on OUTPUT (a probe on
 *   a horizontal wire points down), and the kit then moved the name to the left of the box, under SIGNAL IN's test
 *   point, where it read as SIGNAL IN's name (found at 338 wide, 2026-12-15).
 *
 *   NO VALUES ON THE SHEET: C1's "1000 µF" found no free place beside it once SIGNAL IN's name had its room, so the
 *   value is in C1's KEY line, as on Lesson 20's sheet. The RAIL test point sits at the rail's corner (19,3): there
 *   the probe points into the free room inside the corner, so its word CH1 sits by its handle and never beside
 *   SIGNAL IN's flag (coordinator finding 2026-12-15). The node test proves every word and probe free at
 *   PG.NARROW_PANEL_W and PG.PHONE_PANEL_W wide at every height from SHEET_MIN_H to 300 and at 800 × 500 at text
 *   scale 1.6, that CH1 is always nearer its own test point than any other test point's flag or name and at least
 *   one grid cell from them, and CLIP at least one grid cell from AUDIO STAGE's name.
 *
 * THE SPECTRUM (spectrumView): a log frequency axis 20 Hz to 20 kHz and a level axis in dB relative to 1 V RMS
 * ("dB re 1 V"). Two curves: SPECTRUM, the lines above the noise floor, each a thin line from the bottom of the plot to
 * its level with a short flat cap marking its tip; NOISE FLOOR, the floor's uneven line. Each line above the floor is
 * also a narrow shaded band whose word above the plot is its frequency ("100 Hz"); the kit puts a band word on a
 * second row when two would touch. When the band words cannot all be placed clear of each other at this size (the
 * RAIL's run of 100 Hz multiples), ONE band spans the run and its word names it ("18 PEAKS, LARGEST 22.45 mV AT 100 Hz").
 * Lines under the floor are drawn dim with no word (`dim`), each from the bottom of the plot up to its level, but
 * never above the floor's drawn line at its frequency (a line under the floor never pokes through the floor's line).
 */
import type { Pt, Sheet, SheetPart, SheetProbe, SheetTag, SheetWire } from '../art/schematic/sheet.ts';
import { dbAxis, freqAxis, graphLayout, graphX, graphY, labelClashes, type AxisSpec, type GraphLayout, type Ink } from '../art/panels/geometry.ts';

export type CaseCPointId = 'rail' | 'signal_in' | 'output';

/** Where each test point sits on the grid (on its net's wire). */
export const TP_AT_C: Readonly<Record<CaseCPointId, Pt>> = {
  rail: { x: 19, y: 3 },
  signal_in: { x: 14, y: 8 },
  output: { x: 23, y: 8 },
};

/** The probe's reference CLIP: on the 0 V line, clear of every test point's probe. */
export const CLIP_AT_C: Pt = { x: 15, y: 10 };
export const WALL_AT: Pt = { x: 3, y: 3 };
export const SHEETC_COLS = 27;
export const SHEETC_ROWS = 12;

/** The words beside the ✕ on JOB 3 (the kit adds a look's mark; the words are a note tag on WALL POWER's 0 V leg). */
export const CRACK_WORDS = 'CRACKED COVER';
/** The word inside the WALL POWER box: the section stays closed. */
export const CLOSED_WORD = 'CLOSED';
/** WALL POWER's name, beside its 0 V leg just under the box (above the box is the crack mark's place). */
export const WALL_WORDS = 'WALL POWER';
/** The AUDIO STAGE box's name: a name tag on its RAIL lead, just above the box (see the header). */
export const STAGE_WORDS = 'AUDIO STAGE';
const STAGE_TAG_AT: Pt = { x: 19, y: 6.3 };
/** The scope or spectrum probe's word on the sheet (one probe, channel 1, for both TOOL positions). */
export const PROBE_LABEL_C = 'CH1';

const WIRES: readonly SheetWire[] = [
  { id: 'w_rail', net: 'rail', pts: [{ x: 5, y: 3 }, { x: 19, y: 3 }] },
  { id: 'w_rail_down', net: 'rail', pts: [{ x: 19, y: 3 }, { x: 19, y: 7 }] },
  { id: 'w_in', net: 'signal_in', pts: [{ x: 11, y: 8 }, { x: 17, y: 8 }] },
  { id: 'w_out', net: 'output', pts: [{ x: 21, y: 8 }, { x: 25, y: 8 }] },
  { id: 'w_0v', net: '0v', pts: [{ x: 3, y: 4 }, { x: 3, y: 10 }, { x: 19, y: 10 }, { x: 19, y: 9 }] },
  { id: 'w_c1', net: '0v', pts: [{ x: 10, y: 5 }, { x: 10, y: 10 }] },
];

/** The unit as a sheet for these settings (see the header for what changes and what never does). */
export function sheetC(o: { powered: boolean; cracked: boolean; probe: CaseCPointId | null; loadText: string }): Sheet {
  const lit = o.powered ? undefined : ('off' as const);
  const parts: SheetPart[] = [
    { id: 'wall', kind: 'block', at: WALL_AT, text: CLOSED_WORD, look: o.cracked ? 'fault' : lit },
    { id: 'tp_rail', kind: 'test_point', at: TP_AT_C.rail, name: 'RAIL' },
    { id: 'c1', kind: 'capacitor_polar', at: { x: 10, y: 4 }, rot: 90, name: 'C1' },
    { id: 'in_jack', kind: 'terminal', at: { x: 11, y: 8 } },
    { id: 'tp_in', kind: 'test_point', at: TP_AT_C.signal_in, name: 'SIGNAL IN' },
    { id: 'stage', kind: 'block', at: { x: 19, y: 8 }, look: lit },
    { id: 'tp_out', kind: 'test_point', at: TP_AT_C.output, name: 'OUTPUT' },
    { id: 'out_jack', kind: 'terminal', at: { x: 25, y: 8 } },
    { id: 'ref', kind: 'reference', at: { x: 6, y: 11 } },
  ];
  const probes: SheetProbe[] = o.probe ? [{ at: TP_AT_C[o.probe], lead: 'scope', label: PROBE_LABEL_C }, { at: CLIP_AT_C, lead: 'clip' }] : [];
  const tags: SheetTag[] = [{ at: { x: 3, y: 5 }, text: WALL_WORDS, kind: 'name', side: 'right' }];
  if (o.cracked) tags.push({ at: { x: 3, y: 7 }, text: CRACK_WORDS, kind: 'note', side: 'right' });
  tags.push({ at: STAGE_TAG_AT, text: STAGE_WORDS, kind: 'name', side: 'right' });
  return { cols: SHEETC_COLS, rows: SHEETC_ROWS, parts, wires: WIRES, probes, tags, arrows: [{ wire: 'w_rail', dir: 1, label: o.loadText }] };
}

/* ── the spectrum's graph ────────────────────────────────────────────────── */

/** One line of the spectrum as the model gives it: its frequency, its level in dB re 1 V RMS, its frequency words. */
export type SpecLine = { hz: number; db: number; freqText: string };

export type SpectrumInput = {
  /** Lines above the noise floor (each gets its word, its band and its tip). */
  peaks: readonly SpecLine[];
  /** Lines under the floor (drawn dim, no word). */
  under: readonly { hz: number; db: number }[];
  floorLine: readonly { hz: number; db: number }[];
  axis: { minHz: number; maxHz: number; minDb: number; maxDb: number };
  /** The one word for the whole run when its lines' words cannot all be placed ("18 PEAKS, LARGEST 22.45 mV AT 100 Hz"). */
  runWords: string;
};

export type SpectrumView = {
  x: AxisSpec;
  y: AxisSpec;
  curves: { id: string; label: string; points: { x: number; y: number }[]; ink: Ink; dashed?: boolean }[];
  bands: { x0: number; x1: number; label: string }[];
  /** The kit's layout of exactly these props (what GraphPanel draws), for the dim lines' screen positions and the test. */
  layout: GraphLayout;
  /** The dim lines under the floor, on screen: x and the y range (bottom of the plot up to the line's level). */
  dim: { x: number; y0: number; y1: number }[];
  /** true when every line above the floor carries its own word (false: one word names the run). */
  eachLabeled: boolean;
};

/** The level axis: every 20 dB from the model's top to its bottom. The words say what the level is measured against. */
export const SPECTRUM_DB_LABEL = 'dB re 1 V';
export const SPECTRUM_CURVE_LABEL = 'SPECTRUM';
export const FLOOR_CURVE_LABEL = 'NOISE FLOOR';
/** A line's band (and its tip cap) spans hz ÷ BAND_K to hz × BAND_K on the log axis. */
const BAND_K = 1.04;
const CAP_K = 1.05;

function dbTicks(min: number, max: number): number[] {
  const out: number[] = [];
  for (let v = Math.ceil(max / 20) * 20; v >= min - 1e-9; v -= 20) if (v <= max + 1e-9) out.push(v);
  return out;
}

/** The floor line's level at a frequency (straight between its points on the log axis). */
export function floorAt(line: readonly { hz: number; db: number }[], hz: number): number {
  if (!line.length) return -Infinity;
  if (hz <= line[0].hz) return line[0].db;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1];
    const b = line[i];
    if (hz <= b.hz) {
      const t = Math.log(hz / a.hz) / Math.log(b.hz / a.hz);
      return a.db + t * (b.db - a.db);
    }
  }
  return line[line.length - 1].db;
}

/** What GraphPanel draws for this spectrum at this size, and the dim lines over it. Pure. */
export function spectrumView(s: SpectrumInput, w: number, h: number, ts: number): SpectrumView {
  const x = freqAxis('FREQUENCY (Hz)', s.axis.minHz, s.axis.maxHz);
  const y = dbAxis(s.axis.minDb, s.axis.maxDb, dbTicks(s.axis.minDb, s.axis.maxDb), SPECTRUM_DB_LABEL);
  const bottom = s.axis.minDb;
  const spikes: { x: number; y: number }[] = [];
  for (const p of s.peaks) {
    spikes.push({ x: p.hz, y: bottom }, { x: p.hz, y: p.db }, { x: p.hz / CAP_K, y: p.db }, { x: p.hz * CAP_K, y: p.db }, { x: p.hz, y: p.db }, { x: p.hz, y: bottom });
  }
  const curves: SpectrumView['curves'] = [
    { id: 'lines', label: SPECTRUM_CURVE_LABEL, points: spikes, ink: 'a' },
    { id: 'floor', label: FLOOR_CURVE_LABEL, points: s.floorLine.map((f) => ({ x: f.hz, y: f.db })), ink: 'b' },
  ];
  const endY = (pts: readonly { x: number; y: number }[]): number | undefined => {
    for (let i = pts.length - 1; i >= 0; i--) if (pts[i].x >= x.min && pts[i].x <= x.max) return pts[i].y;
    return undefined;
  };
  const lay = (bands: SpectrumView['bands']) =>
    graphLayout(w, h, ts, { x, y }, { bands, curves: curves.map((c) => ({ label: c.label, endY: endY(c.points), ink: c.ink })) });
  const each = s.peaks.map((p) => ({ x0: p.hz / BAND_K, x1: p.hz * BAND_K, label: p.freqText }));
  let bands = each;
  let layout = lay(bands);
  let eachLabeled = true;
  if (s.peaks.length > 0 && labelClashes(layout).length > 0) {
    const first = s.peaks[0];
    const last = s.peaks[s.peaks.length - 1];
    bands = [{ x0: first.hz / BAND_K, x1: last.hz * BAND_K, label: s.runWords }];
    layout = lay(bands);
    eachLabeled = false;
  }
  const plotBottom = layout.plot.y + layout.plot.h;
  const dim = s.under
    .filter((u) => u.hz >= x.min && u.hz <= x.max && u.db > bottom)
    .map((u) => {
      const top = Math.min(u.db, floorAt(s.floorLine, u.hz), s.axis.maxDb);
      return { x: graphX(layout, u.hz), y0: plotBottom, y1: graphY(layout, top) };
    });
  return { x, y, curves, bands, layout, dim, eachLabeled };
}
