/**
 * Electronics Workbench Lab: the circuit board engine (Lesson 19, "Circuit
 * boards and part identification").
 *
 * PURE TypeScript, zero React. Node-loadable (`.ts` on every relative import).
 * Builder BENCH-E1 (TAG BENCHE1), 2026-12-14.
 *
 * WHAT IT HOLDS: the lesson header's whole stage table as data (data/lesson19.ts
 * header, "THE STAGE" and "THE SIX BOARDS"): the design nets, the parts with
 * their pads, every copper track with its layer, the vias, the 0 V plane, the
 * U1 pin map, the six boards with their one difference each, and ONE function
 * (`boardReading`) that gives every reading the bench can take, including its
 * refusals. The board IS the circuit: every pad and via is a node, every
 * track a 0 Ω wire, so the drawing and the numbers come from one description.
 *
 * THE STAGE (non-inverting gain stage, gain 2, single +9 V supply, bias 4.5 V):
 *   J1 IN (tip IN, sleeve 0V) · J2 OUT (tip OUT, sleeve 0V) · J3 POWER (pin 1 +9V, pin 2 0V)
 *   C1 1 µF film        IN to IN_P          R1 100 kΩ  IN_P to BIAS
 *   R2 10 kΩ            IN_N to BIAS        R3 10 kΩ   AMP_OUT to IN_N (board A: 100 kΩ)
 *   R4 10 kΩ            +9V to BIAS         R5 10 kΩ   BIAS to 0V
 *   C2 100 nF ceramic   +9V (U1 pin 7) to 0V (surface-mount, its 0 V pad joins the plane by via V3)
 *   C3 10 µF electrolytic + on BIAS, − on 0V        C4 10 µF electrolytic + on AMP_OUT, − on OUT
 *   R6 100 kΩ           OUT to 0V
 *   U1 op-amp, 8 pins: 2 IN_N, 3 IN_P, 4 0V, 6 AMP_OUT, 7 +9V; 1, 5, 8 not connected (U1_PIN_MAP)
 *   TP1 +9V beside U1 pin 7 · TP2 BIAS · TP3 AMP_OUT (by the BOTTOM track) · TP4 0V
 *   Resistor values are READ FROM THEIR BANDS with resistors.ts `decodeFourBand` (never typed twice).
 *
 * LAYERS: TOP = parts, most tracks, TP1 to TP4. BOTTOM = the 0 V plane plus the
 * one track V1 to V2 that carries AMP_OUT under the +9 V track (U1 pin 6, R3,
 * V1 on the top; V2, TP3, C4 + on the other side). Through-hole pads are on
 * both layers; every through-hole 0 V pad (and via V3) joins the plane.
 *
 * THE SIX BOARDS (one difference each, `BOARDS`):
 *   A R3 bands brown, black, YELLOW, gold (100 kΩ, gain 11) · B solder bridge U1 pin 3 to pin 4 ·
 *   C none · D the bottom track V1 to V2 cracked (an `open` part between K1 and K2) ·
 *   E C2 not fitted (its pads stay, empty) · F C3 fitted backward (striped − lead in the pad marked +).
 *
 * MODEL (ideal, as the lesson's MODEL line says):
 *   • Tracks, vias, the plane and the solder bridge are 0 Ω. Capacitors carry no DC (an `open` part).
 *   • The op-amp is ideal: its inputs draw no current; its output is an ideal source on U1 pin 6
 *     (against pin 4) that reaches 0 V and +9 V (OPAMP_OUT_LOW_V, OPAMP_OUT_HIGH_V; this lesson's own
 *     rail values, passed explicitly, so a change to engine/opamp.ts defaults never moves them).
 *     With negative feedback the output settles where V(pin 3) = V(pin 2). The network is linear in
 *     the output voltage x, so f(x) = V(pin 3) − V(pin 2) is solved from two `solveDc` calls:
 *         f(x) = f(0) + k·x,  k = f(1) − f(0),  x* = −f(0) ÷ k,  then clamped to 0 V … 9 V.
 *     (Board B: pin 3 is held at 0 V, x* < 0, so the output sits on the bottom rail, 0 V.)
 *   • Gain at 1 kHz: opamp.ts `closedLoopGain({ config: 'non_inverting', rf: R3, rg: R2 })`
 *     (C1, C3, C4 counted as shorts at 1 kHz, C3 makes BIAS the AC reference): 2, board A 11.
 *     Signal at TP3 = gain × 100 mV RMS when U1's output is between its rails and TP3 is joined to it.
 *   • Ω (POWER OFF only): meter.ts `readMeter` mode 'ohms' on the board with no source, so every path
 *     between the probes counts, and no path runs through U1 or any capacitor.
 *   • V DC (TP3 to TP4): `readMeter` mode 'vdc' with a real meter's input resistance, METER_INPUT_10M
 *     (10 MΩ, taught in Lesson 5; FX6 2026-12-15, review EX-E-011). A point nothing drives (board D's TP3
 *     with POWER ON, joined only to C4 past the crack) is pulled to 0 V by the meter's own input, as a
 *     real meter reads it; every driven point reads as with the ideal meter (the op-amp's output is an
 *     ideal source). The `kind: 'none'` branch stays for a reading meter.ts cannot give a value for.
 *   • SCOPE (TP1 to TP4): the DC level of TP1 from `solveDc`; board E powered adds small fast spikes,
 *     an ILLUSTRATION with no scale and no numbers (`spikes: true`, `TP1_SPIKES`), never a measurement.
 *
 * GEOMETRY: millimeters, origin at the board's top-left corner, y down, seen from above (the bottom
 * layer is drawn as seen THROUGH the board from above, not mirrored, so every part keeps its place).
 * Board 53 × 38 mm. Real dimensions assumed per footprint (FOOTPRINT_SIZES):
 *   resistor 1/4 W axial: body 6.3 × 2.5 mm, lead pitch 10.16 mm · film capacitor C1: box 7.2 × 3.5 mm,
 *   pitch 5.0 mm · C2 0805 surface-mount: body 2.0 × 1.25 mm, pads 1.25 × 1.0 mm at 1.9 mm ·
 *   electrolytic 10 µF: 5 mm across, pitch 2.0 mm · U1 DIP-8: body 9.8 × 6.35 mm, pin pitch 2.54 mm,
 *   rows 7.62 mm apart · 2-pin headers J1 to J3: 2.54 mm pitch, body 5.08 × 2.54 mm · through-hole pads
 *   1.6 mm across (pin 1 square) · test points 2.0 mm pads · vias 0.9 mm pad · tracks 0.5 mm (+9 V 0.8 mm).
 *
 * RANGES: board 'a'…'f'; tool 'off' | 'ohms' | 'vdc' | 'scope'; spot 'r3' | 'c2' | 'c3' | 'u1' | 'tp3';
 * powered boolean. Anything else is refused ('bad_setting').
 *
 * REFUSALS (`{ ok: false, reason, message }`, learner text):
 *   bad_setting · board_change_powered (BOARD changed while POWER is ON) · power_on_with_ohms (POWER
 *   turned ON while TOOL is Ω) · ohms_on_powered (Ω picked while POWER is ON; meter.ts's own message).
 */
import { isFiniteNumber, tidy } from '../../grounding/engine/num.ts';
import { fmtFarads, fmtOhms, fmtVolts } from './fmt.ts';
import { METER_INPUT_10M, readMeter } from './meter.ts';
import { solveDc, type Circuit, type Part } from './network.ts';
import { closedLoopGain } from './opamp.ts';
import { decodeFourBand, type BandColor } from './resistors.ts';

/* ── settings ─────────────────────────────────────────────────────────────── */

export const BOARD_IDS = ['a', 'b', 'c', 'd', 'e', 'f'] as const;
export type BoardId = (typeof BOARD_IDS)[number];
export const BOARD_TOOLS = ['off', 'ohms', 'vdc', 'scope'] as const;
export type BoardTool = (typeof BOARD_TOOLS)[number];
export const BOARD_SPOTS = ['r3', 'c2', 'c3', 'u1', 'tp3'] as const;
export type BoardSpot = (typeof BOARD_SPOTS)[number];
export type Layer = 'top' | 'bottom';

/* ── the stage's values ───────────────────────────────────────────────────── */

export const STAGE_SUPPLY_V = 9;
export const STAGE_SIGNAL_HZ = 1000;
export const STAGE_SIGNAL_RMS_V = 0.1;
/** This lesson's ideal op-amp output limits (its MODEL line: "can reach 0 V and +9 V"). */
export const OPAMP_OUT_LOW_V = 0;
export const OPAMP_OUT_HIGH_V = 9;

export const DESIGN_NETS = ['IN', 'IN_P', 'IN_N', 'BIAS', 'AMP_OUT', 'OUT', '+9V', '0V'] as const;
export type DesignNet = (typeof DESIGN_NETS)[number];

/** Words for each design net (a readout or a spoken summary). */
export const NET_WORDS: Readonly<Record<DesignNet, string>> = {
  IN: 'IN',
  IN_P: 'U1 + INPUT',
  IN_N: 'U1 − INPUT',
  BIAS: 'BIAS',
  AMP_OUT: 'U1 OUTPUT',
  OUT: 'OUT',
  '+9V': '+9 V',
  '0V': '0 V',
};

/** THIS board's U1 pin map (the lesson's KEY). null = not connected. */
export const U1_PIN_MAP: Readonly<Record<string, DesignNet | null>> = {
  '1': null,
  '2': 'IN_N',
  '3': 'IN_P',
  '4': '0V',
  '5': null,
  '6': 'AMP_OUT',
  '7': '+9V',
  '8': null,
};

/* ── geometry types ───────────────────────────────────────────────────────── */

export type MmPt = { x: number; y: number };
export type MmRect = { x: number; y: number; w: number; h: number };

export type PadDef = {
  id: string;
  part: string;
  pin: string;
  at: MmPt;
  shape: 'round' | 'square' | 'rect';
  /** Width and height in mm (a round pad: its diameter twice). */
  w: number;
  h: number;
  /** Through-hole (both layers) or surface-mount (top only). */
  through: boolean;
  /** The design net this pad belongs to on the good board. */
  net: DesignNet | null;
};

export type FootprintKind = 'resistor_axial' | 'film_box' | 'smd_0805' | 'electrolytic' | 'dip8' | 'header_2' | 'test_point';

export type BoardPartDef = {
  id: string;
  kind: FootprintKind;
  /** What the parts list calls it. */
  listKind: 'resistor' | 'capacitor' | 'electrolytic' | 'opamp' | 'connector' | 'test_point';
  /** Ohms (resistor) or farads (capacitor) as the PARTS LIST gives it; null for the rest. */
  listValue: number | null;
  /** The parts list's value as printed (fmt.ts), or the part's role. */
  listText: string;
  pads: readonly string[];
  /** The body seen from above (a resistor's body, a capacitor's outline, a header's housing). */
  body: { kind: 'rect'; rect: MmRect } | { kind: 'circle'; c: MmPt; r: number };
  /** The reference name's box (silkscreen), top-left and size, in mm. */
  label: { text: string; rect: MmRect };
  /** A resistor's four bands on the GOOD board, first band nearest pad 1. */
  bands?: readonly [BandColor, BandColor, BandColor, BandColor];
  /** The real size assumed (header list). */
  realSize: string;
};

export type TraceDef = {
  id: string;
  layer: Layer;
  from: string;
  to: string;
  pts: readonly MmPt[];
  widthMm: number;
  net: DesignNet;
};

export type ViaDef = { id: string; at: MmPt; padMm: number; drillMm: number; net: DesignNet };

/* ── the board as data ────────────────────────────────────────────────────── */

export const BOARD_W_MM = 53;
export const BOARD_H_MM = 38;

/** Real dimensions assumed for each footprint (mm). */
export const FOOTPRINT_SIZES: Readonly<Record<FootprintKind, string>> = {
  resistor_axial: 'body 6.3 × 2.5 mm, lead pitch 10.16 mm, pads 1.6 mm',
  film_box: 'box 7.2 × 3.5 mm, pitch 5.0 mm, pads 1.6 mm',
  smd_0805: 'body 2.0 × 1.25 mm, pads 1.25 × 1.0 mm, 1.9 mm apart',
  electrolytic: '5 mm across, pitch 2.0 mm, pads 1.6 mm',
  dip8: 'body 9.8 × 6.35 mm, pitch 2.54 mm, rows 7.62 mm apart, pads 1.6 mm',
  header_2: 'housing 5.08 × 2.54 mm, pitch 2.54 mm, pads 1.6 mm',
  test_point: 'pad 2.0 mm',
};

const THT = 1.6;
const TPD = 2.0;
const tht = (part: string, pin: string, x: number, y: number, net: DesignNet | null, square = false): PadDef => ({
  id: `${part}.${pin}`,
  part,
  pin,
  at: { x, y },
  shape: square ? 'square' : 'round',
  w: THT,
  h: THT,
  through: true,
  net,
});
const tp = (part: string, x: number, y: number, net: DesignNet): PadDef => ({ id: `${part}.1`, part, pin: '1', at: { x, y }, shape: 'round', w: TPD, h: TPD, through: true, net });

/** U1's pin positions: DIP-8 centered at (24, 14), pin 1 top-left, pins counted down the left and up the right. */
const U1C = { x: 24, y: 14 };
const u1Pin = (n: number): MmPt => {
  const left = n <= 4;
  const row = left ? n - 1 : 8 - n;
  return { x: tidy(U1C.x + (left ? -3.81 : 3.81)), y: tidy(U1C.y - 3.81 + 2.54 * row) };
};

export const PADS: readonly PadDef[] = [
  tht('J1', '1', 2.6, 15.27, 'IN', true),
  tht('J1', '2', 2.6, 17.81, '0V'),
  tht('C1', '1', 5.5, 15.27, 'IN', true),
  tht('C1', '2', 10.5, 15.27, 'IN_P'),
  tht('R1', '1', 13, 15.27, 'IN_P'),
  tht('R1', '2', 13, 25.43, 'BIAS'),
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => tht('U1', String(n), u1Pin(n).x, u1Pin(n).y, U1_PIN_MAP[String(n)] ?? null, n === 1)),
  tht('R3', '1', 32.76, 20.6, 'AMP_OUT'),
  tht('R3', '2', 22.6, 20.6, 'IN_N'),
  tht('R2', '1', 22.6, 23.2, 'IN_N'),
  tht('R2', '2', 22.6, 33.36, 'BIAS'),
  tht('R5', '1', 18, 33.36, 'BIAS'),
  tht('R5', '2', 18, 23.2, '0V'),
  tp('TP2', 13, 33.36, 'BIAS'),
  tht('C3', 'P', 8.6, 33.36, 'BIAS', true),
  tht('C3', 'N', 6.6, 33.36, '0V'),
  tht('R4', '1', 37, 33.36, '+9V'),
  tht('R4', '2', 26.84, 33.36, 'BIAS'),
  { id: 'C2.1', part: 'C2', pin: '1', at: { x: 30.6, y: 12.73 }, shape: 'rect', w: 1.25, h: 1.0, through: false, net: '+9V' },
  { id: 'C2.2', part: 'C2', pin: '2', at: { x: 30.6, y: 10.83 }, shape: 'rect', w: 1.25, h: 1.0, through: false, net: '0V' },
  tp('TP1', 33.4, 12.73, '+9V'),
  tht('J3', '1', 37, 3.2, '+9V', true),
  tht('J3', '2', 39.54, 3.2, '0V'),
  tp('TP3', 40.5, 18.6, 'AMP_OUT'),
  tp('TP4', 44, 18.6, '0V'),
  tht('C4', 'P', 42.7, 23.4, 'AMP_OUT', true),
  tht('C4', 'N', 44.7, 23.4, 'OUT'),
  tht('R6', '1', 47.6, 23.4, 'OUT'),
  tht('R6', '2', 47.6, 33.56, '0V'),
  tht('J2', '1', 50.8, 23.4, 'OUT', true),
  tht('J2', '2', 50.8, 25.94, '0V'),
];

export const PAD_BY_ID: ReadonlyMap<string, PadDef> = new Map(PADS.map((p) => [p.id, p]));

export const VIAS: readonly ViaDef[] = [
  { id: 'V1', at: { x: 32.76, y: 23.4 }, padMm: 0.9, drillMm: 0.4, net: 'AMP_OUT' },
  { id: 'V2', at: { x: 40.5, y: 23.4 }, padMm: 0.9, drillMm: 0.4, net: 'AMP_OUT' },
  { id: 'V3', at: { x: 30.6, y: 9.0 }, padMm: 0.9, drillMm: 0.4, net: '0V' },
];

/** Points where tracks meet without a pad (a copper T) and the two ends of board D's crack. */
export const JUNCTIONS: Readonly<Record<string, MmPt>> = {
  X9: { x: 37, y: 12.73 },
  K1: { x: 34.9, y: 23.4 },
  K2: { x: 35.1, y: 23.4 },
};

/** The plane node (the bottom layer's 0 V sheet). */
export const PLANE = 'PLANE';

const P = (x: number, y: number): MmPt => ({ x, y });
const trk = (id: string, layer: Layer, from: string, to: string, net: DesignNet, pts: MmPt[], widthMm = 0.5): TraceDef => ({ id, layer, from, to, net, pts, widthMm });

export const TRACES: readonly TraceDef[] = [
  trk('t_in', 'top', 'J1.1', 'C1.1', 'IN', [P(2.6, 15.27), P(5.5, 15.27)]),
  trk('t_inp1', 'top', 'C1.2', 'R1.1', 'IN_P', [P(10.5, 15.27), P(13, 15.27)]),
  trk('t_inp2', 'top', 'R1.1', 'U1.3', 'IN_P', [P(13, 15.27), P(20.19, 15.27)]),
  trk('t_inn1', 'top', 'U1.2', 'R3.2', 'IN_N', [P(20.19, 12.73), P(22.6, 12.73), P(22.6, 20.6)]),
  trk('t_inn2', 'top', 'R3.2', 'R2.1', 'IN_N', [P(22.6, 20.6), P(22.6, 23.2)]),
  trk('t_out1', 'top', 'U1.6', 'R3.1', 'AMP_OUT', [P(27.81, 15.27), P(32.76, 15.27), P(32.76, 20.6)]),
  trk('t_out2', 'top', 'R3.1', 'V1', 'AMP_OUT', [P(32.76, 20.6), P(32.76, 23.4)]),
  trk('t_out3a', 'bottom', 'V1', 'K1', 'AMP_OUT', [P(32.76, 23.4), P(34.9, 23.4)]),
  trk('t_out3k', 'bottom', 'K1', 'K2', 'AMP_OUT', [P(34.9, 23.4), P(35.1, 23.4)]),
  trk('t_out3b', 'bottom', 'K2', 'V2', 'AMP_OUT', [P(35.1, 23.4), P(40.5, 23.4)]),
  trk('t_out4', 'top', 'V2', 'TP3.1', 'AMP_OUT', [P(40.5, 23.4), P(40.5, 18.6)]),
  trk('t_out5', 'top', 'V2', 'C4.P', 'AMP_OUT', [P(40.5, 23.4), P(42.7, 23.4)]),
  trk('t_o1', 'top', 'C4.N', 'R6.1', 'OUT', [P(44.7, 23.4), P(47.6, 23.4)]),
  trk('t_o2', 'top', 'R6.1', 'J2.1', 'OUT', [P(47.6, 23.4), P(50.8, 23.4)]),
  trk('t_9a', 'top', 'J3.1', 'X9', '+9V', [P(37, 3.2), P(37, 12.73)], 0.8),
  trk('t_9b', 'top', 'X9', 'TP1.1', '+9V', [P(37, 12.73), P(33.4, 12.73)], 0.8),
  trk('t_9c', 'top', 'TP1.1', 'C2.1', '+9V', [P(33.4, 12.73), P(30.6, 12.73)], 0.8),
  trk('t_9d', 'top', 'C2.1', 'U1.7', '+9V', [P(30.6, 12.73), P(27.81, 12.73)], 0.8),
  trk('t_9e', 'top', 'X9', 'R4.1', '+9V', [P(37, 12.73), P(37, 33.36)], 0.8),
  trk('t_c2g', 'top', 'C2.2', 'V3', '0V', [P(30.6, 10.83), P(30.6, 9.0)]),
  trk('t_b1', 'top', 'R1.2', 'TP2.1', 'BIAS', [P(13, 25.43), P(13, 33.36)]),
  trk('t_b2', 'top', 'C3.P', 'TP2.1', 'BIAS', [P(8.6, 33.36), P(13, 33.36)]),
  trk('t_b3', 'top', 'TP2.1', 'R5.1', 'BIAS', [P(13, 33.36), P(18, 33.36)]),
  trk('t_b4', 'top', 'R5.1', 'R2.2', 'BIAS', [P(18, 33.36), P(22.6, 33.36)]),
  trk('t_b5', 'top', 'R2.2', 'R4.2', 'BIAS', [P(22.6, 33.36), P(26.84, 33.36)]),
];

export const TRACE_BY_ID: ReadonlyMap<string, TraceDef> = new Map(TRACES.map((t) => [t.id, t]));

/** The cracked piece of track on board D (bottom layer, between the R3 junction and TP3). */
export const CRACK_TRACE = 't_out3k';

/** Nodes joined to the 0 V plane: every through-hole 0 V pad and via V3. */
export const PLANE_TIES: readonly string[] = [...PADS.filter((p) => p.net === '0V' && p.through).map((p) => p.id), 'V3'];

/** The plane's outline (inset 0.6 mm from the board edge) and its clearance around other copper. */
export const PLANE_INSET_MM = 0.6;
export const PLANE_CLEARANCE_MM = 0.4;

const rect = (x: number, y: number, w: number, h: number): MmRect => ({ x, y, w, h });
const lbl = (text: string, x: number, y: number): BoardPartDef['label'] => ({ text, rect: rect(x, y, labelW(text), LABEL_H_MM) });

/** The SMALLEST scale the board is drawn at, pt per mm at text scale 1 (art/board/geometry.ts keeps the board at
 *  this scale or larger: a 338 pt panel, the narrowest phone, less the layer-words column gives 5.13). Every name box below is sized for a
 *  9 pt word at this scale, so at any larger scale the printed word is smaller than its box and the boxes that are
 *  clear here stay clear. */
export const STAGE_PT_PER_MM = 5.0;
export const LABEL_PT = 9;
/** A 9 pt word's box, measured as the schematic kit measures words (0.58 em per character plus 0.5 pt letter
 *  spacing plus 1 pt, 1.05 em tall), in mm at STAGE_PT_PER_MM. */
export const LABEL_H_MM = tidy((LABEL_PT * 1.05) / STAGE_PT_PER_MM);
export const labelW = (text: string): number => tidy(([...text].length * (0.58 * LABEL_PT + 0.5) + 1) / STAGE_PT_PER_MM);

const BANDS_10K = ['brown', 'black', 'orange', 'gold'] as const;
const BANDS_100K = ['brown', 'black', 'yellow', 'gold'] as const;

export const PARTS: readonly BoardPartDef[] = [
  { id: 'J1', kind: 'header_2', listKind: 'connector', listValue: null, listText: 'IN', pads: ['J1.1', 'J1.2'], body: { kind: 'rect', rect: rect(1.33, 14.0, 2.54, 5.08) }, label: lbl('J1 IN', 1.0, 11.4), realSize: FOOTPRINT_SIZES.header_2 },
  { id: 'C1', kind: 'film_box', listKind: 'capacitor', listValue: 1e-6, listText: '', pads: ['C1.1', 'C1.2'], body: { kind: 'rect', rect: rect(4.4, 13.52, 7.2, 3.5) }, label: lbl('C1', 7.2, 11.6), realSize: FOOTPRINT_SIZES.film_box },
  { id: 'R1', kind: 'resistor_axial', listKind: 'resistor', listValue: 100e3, listText: '', pads: ['R1.1', 'R1.2'], body: { kind: 'rect', rect: rect(11.75, 17.2, 2.5, 6.3) }, label: lbl('R1', 9.15, 19.6), bands: BANDS_100K, realSize: FOOTPRINT_SIZES.resistor_axial },
  { id: 'U1', kind: 'dip8', listKind: 'opamp', listValue: null, listText: 'OP-AMP', pads: ['U1.1', 'U1.2', 'U1.3', 'U1.4', 'U1.5', 'U1.6', 'U1.7', 'U1.8'], body: { kind: 'rect', rect: rect(20.825, 9.1, 6.35, 9.8) }, label: lbl('U1', 16.0, 9.3), realSize: FOOTPRINT_SIZES.dip8 },
  { id: 'R3', kind: 'resistor_axial', listKind: 'resistor', listValue: 10e3, listText: '', pads: ['R3.1', 'R3.2'], body: { kind: 'rect', rect: rect(24.53, 19.35, 6.3, 2.5) }, label: lbl('R3', 26.9, 22.1), bands: BANDS_10K, realSize: FOOTPRINT_SIZES.resistor_axial },
  { id: 'R2', kind: 'resistor_axial', listKind: 'resistor', listValue: 10e3, listText: '', pads: ['R2.1', 'R2.2'], body: { kind: 'rect', rect: rect(21.35, 25.13, 2.5, 6.3) }, label: lbl('R2', 24.1, 27.5), bands: BANDS_10K, realSize: FOOTPRINT_SIZES.resistor_axial },
  { id: 'R5', kind: 'resistor_axial', listKind: 'resistor', listValue: 10e3, listText: '', pads: ['R5.1', 'R5.2'], body: { kind: 'rect', rect: rect(16.75, 25.13, 2.5, 6.3) }, label: lbl('R5', 14.1, 27.5), bands: BANDS_10K, realSize: FOOTPRINT_SIZES.resistor_axial },
  { id: 'TP2', kind: 'test_point', listKind: 'test_point', listValue: null, listText: 'BIAS', pads: ['TP2.1'], body: { kind: 'circle', c: P(13, 33.36), r: 1.0 }, label: lbl('TP2', 11.78, 34.6), realSize: FOOTPRINT_SIZES.test_point },
  { id: 'C3', kind: 'electrolytic', listKind: 'electrolytic', listValue: 10e-6, listText: '', pads: ['C3.P', 'C3.N'], body: { kind: 'circle', c: P(7.6, 33.36), r: 2.5 }, label: lbl('C3', 2.4, 32.6), realSize: FOOTPRINT_SIZES.electrolytic },
  { id: 'R4', kind: 'resistor_axial', listKind: 'resistor', listValue: 10e3, listText: '', pads: ['R4.1', 'R4.2'], body: { kind: 'rect', rect: rect(28.77, 32.11, 6.3, 2.5) }, label: lbl('R4', 31.1, 30.1), bands: BANDS_10K, realSize: FOOTPRINT_SIZES.resistor_axial },
  { id: 'C2', kind: 'smd_0805', listKind: 'capacitor', listValue: 100e-9, listText: '', pads: ['C2.1', 'C2.2'], body: { kind: 'rect', rect: rect(29.975, 10.78, 1.25, 2.0) }, label: lbl('C2', 29.4, 6.45), realSize: FOOTPRINT_SIZES.smd_0805 },
  { id: 'TP1', kind: 'test_point', listKind: 'test_point', listValue: null, listText: '+9 V', pads: ['TP1.1'], body: { kind: 'circle', c: P(33.4, 12.73), r: 1.0 }, label: lbl('TP1', 32.0, 9.55), realSize: FOOTPRINT_SIZES.test_point },
  { id: 'J3', kind: 'header_2', listKind: 'connector', listValue: null, listText: 'POWER', pads: ['J3.1', 'J3.2'], body: { kind: 'rect', rect: rect(35.73, 1.93, 5.08, 2.54) }, label: lbl('J3 POWER', 26.2, 2.3), realSize: FOOTPRINT_SIZES.header_2 },
  { id: 'TP3', kind: 'test_point', listKind: 'test_point', listValue: null, listText: 'U1 OUTPUT', pads: ['TP3.1'], body: { kind: 'circle', c: P(40.5, 18.6), r: 1.0 }, label: lbl('TP3', 37.55, 15.45), realSize: FOOTPRINT_SIZES.test_point },
  { id: 'TP4', kind: 'test_point', listKind: 'test_point', listValue: null, listText: '0 V', pads: ['TP4.1'], body: { kind: 'circle', c: P(44, 18.6), r: 1.0 }, label: lbl('TP4', 41.5, 15.45), realSize: FOOTPRINT_SIZES.test_point },
  { id: 'C4', kind: 'electrolytic', listKind: 'electrolytic', listValue: 10e-6, listText: '', pads: ['C4.P', 'C4.N'], body: { kind: 'circle', c: P(43.7, 23.4), r: 2.5 }, label: lbl('C4', 38.5, 24.6), realSize: FOOTPRINT_SIZES.electrolytic },
  { id: 'R6', kind: 'resistor_axial', listKind: 'resistor', listValue: 100e3, listText: '', pads: ['R6.1', 'R6.2'], body: { kind: 'rect', rect: rect(46.35, 25.33, 2.5, 6.3) }, label: lbl('R6', 43.7, 27.8), bands: BANDS_100K, realSize: FOOTPRINT_SIZES.resistor_axial },
  { id: 'J2', kind: 'header_2', listKind: 'connector', listValue: null, listText: 'OUT', pads: ['J2.1', 'J2.2'], body: { kind: 'rect', rect: rect(49.53, 22.13, 2.54, 5.08) }, label: lbl('J2 OUT', 45.7, 18.9), realSize: FOOTPRINT_SIZES.header_2 },
];

export const PART_BY_ID: ReadonlyMap<string, BoardPartDef> = new Map(PARTS.map((p) => [p.id, p]));

/** Silkscreen "+" beside each electrolytic's + pad (the KEY's "+ on the board"). Box in mm. */
export const PLUS_MARKS: readonly { part: string; pad: string; rect: MmRect }[] = [
  { part: 'C3', pad: 'C3.P', rect: rect(9.6, 29.9, labelW('+'), LABEL_H_MM) },
  { part: 'C4', pad: 'C4.P', rect: rect(41.1, 20.3, labelW('+'), LABEL_H_MM) },
];

/** U1's pin numbers, printed in two columns on the chip (left column for pins 1 to 4). Box in mm. */
export const U1_PIN_LABELS: readonly { pin: string; rect: MmRect }[] = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
  pin: String(n),
  rect: rect(n <= 4 ? 23.2 : 25.0, tidy(u1Pin(n).y - LABEL_H_MM / 2), labelW('1'), LABEL_H_MM),
}));
/** U1's pin-1 notch, on the top edge of the body. */
export const U1_NOTCH: MmPt = { x: 24, y: 9.1 };


/* ── the six boards ───────────────────────────────────────────────────────── */

export type FaultKind = 'none' | 'wrong_resistor' | 'solder_bridge' | 'open_track' | 'missing_part' | 'reversed_part';

export type BoardDef = {
  id: BoardId;
  letter: string;
  fault: FaultKind;
  /** The part where the clue is, as SELECT names it. */
  clueSpot: BoardSpot | null;
  /** The layers on which the clue can be seen (empty: nothing to see). */
  visibleOn: readonly Layer[];
};

export const BOARDS: Readonly<Record<BoardId, BoardDef>> = {
  a: { id: 'a', letter: 'A', fault: 'wrong_resistor', clueSpot: 'r3', visibleOn: ['top'] },
  b: { id: 'b', letter: 'B', fault: 'solder_bridge', clueSpot: 'u1', visibleOn: ['top', 'bottom'] },
  c: { id: 'c', letter: 'C', fault: 'none', clueSpot: null, visibleOn: [] },
  d: { id: 'd', letter: 'D', fault: 'open_track', clueSpot: 'tp3', visibleOn: ['bottom'] },
  e: { id: 'e', letter: 'E', fault: 'missing_part', clueSpot: 'c2', visibleOn: ['top'] },
  f: { id: 'f', letter: 'F', fault: 'reversed_part', clueSpot: 'c3', visibleOn: ['top'] },
};

/** Board B's solder blob across U1 pins 3 and 4 (mm). */
export const BRIDGE_RECT_MM: MmRect = rect(19.45, 15.27, 1.48, 2.54);
/** Board D's hairline crack: a short jagged line across the bottom track (mm). */
export const CRACK_PTS_MM: readonly MmPt[] = [P(35.05, 22.95), P(34.95, 23.25), P(35.08, 23.5), P(34.98, 23.85)];

/** A resistor's bands on a board. */
export function bandsOf(board: BoardId, partId: string): readonly [BandColor, BandColor, BandColor, BandColor] | null {
  const p = PART_BY_ID.get(partId);
  if (!p?.bands) return null;
  if (board === 'a' && partId === 'R3') return BANDS_100K;
  return p.bands;
}

/** Ohms of a resistor on a board, decoded from its bands (resistors.ts). */
export function resistorOhms(board: BoardId, partId: string): number {
  const b = bandsOf(board, partId);
  if (!b) return Number.NaN;
  const d = decodeFourBand(b[0], b[1], b[2], b[3]);
  return d.ok ? d.ohms : Number.NaN;
}

/** Which pad each lead of an electrolytic sits in: the striped (−) lead and the other. */
export function electrolyticLeads(board: BoardId, partId: 'C3' | 'C4'): { plusLead: string; stripedLead: string } {
  if (board === 'f' && partId === 'C3') return { plusLead: 'C3.N', stripedLead: 'C3.P' };
  return partId === 'C3' ? { plusLead: 'C3.P', stripedLead: 'C3.N' } : { plusLead: 'C4.P', stripedLead: 'C4.N' };
}

/** Is a part fitted on this board? (Board E leaves C2's pads empty.) */
export const isFitted = (board: BoardId, partId: string): boolean => !(board === 'e' && partId === 'C2');

/* ── the board as the solver's circuit ────────────────────────────────────── */

export const RESISTOR_IDS = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6'] as const;
export const CAPACITOR_IDS = ['C1', 'C2', 'C3', 'C4'] as const;
/** The solver's reference net: J3's 0 V pin. */
export const BOARD_REFERENCE = 'J3.2';

/** The copper and parts of a board with no source (POWER OFF, or the base for the powered solve). */
export function boardPassive(board: BoardId): Part[] {
  const parts: Part[] = [];
  for (const t of TRACES) {
    if (board === 'd' && t.id === CRACK_TRACE) parts.push({ kind: 'open', id: t.id, a: t.from, b: t.to });
    else parts.push({ kind: 'wire', id: t.id, a: t.from, b: t.to });
  }
  for (const n of PLANE_TIES) parts.push({ kind: 'wire', id: `plane_${n}`, a: n, b: PLANE });
  if (board === 'b') parts.push({ kind: 'wire', id: 'bridge', a: 'U1.3', b: 'U1.4' });
  for (const r of RESISTOR_IDS) {
    const p = PART_BY_ID.get(r)!;
    parts.push({ kind: 'resistor', id: r, a: p.pads[0]!, b: p.pads[1]!, ohms: resistorOhms(board, r) });
  }
  for (const c of CAPACITOR_IDS) {
    if (!isFitted(board, c)) continue;
    const p = PART_BY_ID.get(c)!;
    parts.push({ kind: 'open', id: c, a: p.pads[0]!, b: p.pads[1]! });
  }
  return parts;
}

/** The board with the bench supply on J3 and U1's output as an ideal source (U1 pin 6 against pin 4). */
export function boardPowered(board: BoardId, opampOutVolts: number): Circuit {
  return {
    parts: [
      ...boardPassive(board),
      { kind: 'source', id: 'J3_supply', plus: 'J3.1', minus: 'J3.2', volts: STAGE_SUPPLY_V },
      { kind: 'source', id: 'U1_out', plus: 'U1.6', minus: 'U1.4', volts: opampOutVolts },
    ],
    reference: BOARD_REFERENCE,
  };
}

/** The circuit the meter sees: powered = supply and U1 working; off = no source at all. */
export function boardCircuit(board: BoardId, powered: boolean): Circuit | BoardRefusal {
  if (!powered) return { parts: boardPassive(board), reference: BOARD_REFERENCE };
  const s = boardStage(board, true);
  if (!s.ok) return s;
  return boardPowered(board, s.opampOutVolts);
}

/* ── the stage's DC points and its gain ───────────────────────────────────── */

export type BoardRefusalReason = 'bad_setting' | 'board_change_powered' | 'power_on_with_ohms' | 'ohms_on_powered' | 'unsolvable';
export type BoardRefusal = { ok: false; reason: BoardRefusalReason | string; message: string };

const MSG = {
  bad_setting: 'Pick a board, a tool and a spot from the keys.',
  board_change_powered: 'Boards are changed only with POWER OFF, as on a real bench. Turn POWER off first, then pick the board.',
  power_on_with_ohms:
    'POWER stays OFF while TOOL is set to Ω. On a powered board a resistance reading means nothing and can damage the meter. Pick OFF, V DC or SCOPE under TOOL first, then turn POWER on.',
  unsolvable: 'The bench cannot work out this board as it is set. Pick the board again.',
} as const;
const refuse = (reason: keyof typeof MSG): BoardRefusal => ({ ok: false, reason, message: MSG[reason] });

export type BoardStage = {
  ok: true;
  board: BoardId;
  powered: boolean;
  /** U1's output (pin 6 against pin 4), volts; 0 with POWER OFF. */
  opampOutVolts: number;
  /** U1's output sits on a rail (it cannot follow the signal). */
  outputAtRail: boolean;
  /** Volts at each test point against 0 V; null when nothing joins it to a source (floating). */
  tp1Volts: number | null;
  tp2Volts: number | null;
  tp3Volts: number | null;
  /** The stage's gain from its resistors (opamp.ts closedLoopGain, R3 over R2). */
  gain: number;
  /** The 1 kHz test signal at TP3, volts RMS (0 when TP3 carries no signal). */
  signalRmsAtTp3: number;
};

function vAt(c: Circuit, net: string): number | null {
  const s = solveDc(c);
  if (!s.ok) return null;
  return s.volts[net] ?? null;
}

/** U1's output with the stage powered (see header: two solves, linear, clamped to the rails). */
function solveOpamp(board: BoardId): number | null {
  const f = (x: number): number | null => {
    const c = boardPowered(board, x);
    const s = solveDc(c);
    if (!s.ok) return null;
    const vp = s.volts['U1.3'];
    const vn = s.volts['U1.2'];
    if (vp == null || vn == null) return null;
    return vp - vn;
  };
  const f0 = f(0);
  const f1 = f(1);
  if (f0 === null || f1 === null) return null;
  const k = f1 - f0;
  let x: number;
  if (k < 0) x = -f0 / k;
  else x = f0 > 0 ? OPAMP_OUT_HIGH_V : OPAMP_OUT_LOW_V; // no negative feedback: the output runs to a rail
  return tidy(Math.min(OPAMP_OUT_HIGH_V, Math.max(OPAMP_OUT_LOW_V, x)));
}

/** The stage's DC points, gain and signal on a board (POWER OFF: every point 0 V, no signal). */
export function boardStage(board: BoardId, powered: boolean): BoardStage | BoardRefusal {
  if (!BOARD_IDS.includes(board) || typeof powered !== 'boolean') return refuse('bad_setting');
  const g = closedLoopGain({ config: 'non_inverting', rf: resistorOhms(board, 'R3'), rg: resistorOhms(board, 'R2') });
  if (!g.ok) return refuse('unsolvable');
  // POWER OFF: nothing drives the board, so every point sits at 0 V and no signal runs.
  if (!powered) return { ok: true, board, powered, opampOutVolts: 0, outputAtRail: false, tp1Volts: 0, tp2Volts: 0, tp3Volts: 0, gain: g.gain, signalRmsAtTp3: 0 };
  const x = solveOpamp(board);
  if (x === null) return refuse('unsolvable');
  const c = boardPowered(board, x);
  const s = solveDc(c);
  if (!s.ok) return refuse('unsolvable');
  const outputAtRail = x <= OPAMP_OUT_LOW_V || x >= OPAMP_OUT_HIGH_V;
  const tp3 = s.volts['TP3.1'] ?? null;
  // TP3 carries the signal only when it is joined to U1's output and the output can move.
  const joined = s.volts['TP3.1'] !== null && sameNode(c, 'TP3.1', 'U1.6');
  const signal = !outputAtRail && joined ? tidy(g.gain * STAGE_SIGNAL_RMS_V) : 0;
  return {
    ok: true,
    board,
    powered,
    opampOutVolts: x,
    outputAtRail,
    tp1Volts: s.volts['TP1.1'] ?? null,
    tp2Volts: s.volts['TP2.1'] ?? null,
    tp3Volts: tp3,
    gain: g.gain,
    signalRmsAtTp3: signal,
  };
}

/** Two nodes joined by 0 Ω copper (tracks, vias, plane, bridge). */
function sameNode(c: Circuit, a: string, b: string): boolean {
  return copperReach(c.parts as Part[], [a]).nodes.has(b);
}

/* ── copper connectivity (what SELECT lights) ─────────────────────────────── */

export type CopperReach = { nodes: Set<string>; wires: Set<string> };

/** Every node reachable from `start` through 0 Ω copper only (never through a part). */
export function copperReach(parts: readonly Part[], start: readonly string[]): CopperReach {
  const adj = new Map<string, { to: string; id: string }[]>();
  const add = (a: string, b: string, id: string) => {
    if (!adj.has(a)) adj.set(a, []);
    adj.get(a)!.push({ to: b, id });
  };
  for (const p of parts) {
    if (p.kind === 'wire') {
      add(p.a, p.b, p.id);
      add(p.b, p.a, p.id);
    }
  }
  const nodes = new Set<string>(start);
  const wires = new Set<string>();
  const queue = [...start];
  while (queue.length) {
    const n = queue.shift()!;
    for (const e of adj.get(n) ?? []) {
      wires.add(e.id);
      if (!nodes.has(e.to)) {
        nodes.add(e.to);
        queue.push(e.to);
      }
    }
  }
  return { nodes, wires };
}

/** The part each SELECT position names. */
export const SPOT_PART: Readonly<Record<BoardSpot, string>> = { r3: 'R3', c2: 'C2', c3: 'C3', u1: 'U1', tp3: 'TP3' };

export type BoardLit = {
  part: string;
  /** Pads, vias and junctions joined by copper to the selected part. */
  nodes: string[];
  /** Tracks lit (both layers). */
  traces: string[];
  vias: string[];
  /** The 0 V plane is lit (a pad of the part is on 0 V). */
  plane: boolean;
  /** Board B's solder bridge carries the light. */
  bridge: boolean;
};

/** What SELECT lights: the part and every piece of copper joined to its pads. */
export function boardLit(board: BoardId, spot: BoardSpot): BoardLit {
  const part = SPOT_PART[spot];
  const pads = PART_BY_ID.get(part)!.pads;
  const r = copperReach(boardPassive(board), pads);
  return {
    part,
    nodes: [...r.nodes].filter((n) => n !== PLANE),
    traces: TRACES.filter((t) => r.wires.has(t.id)).map((t) => t.id),
    vias: VIAS.filter((v) => r.nodes.has(v.id)).map((v) => v.id),
    plane: r.nodes.has(PLANE),
    bridge: r.wires.has('bridge'),
  };
}

/* ── the return path ──────────────────────────────────────────────────────── */

/** One leg of a return loop. `trace` legs follow a track (forward or reversed); `part` legs cross a
 *  part from pad to pad; `plane` legs run through the 0 V plane; `chip` legs run inside U1;
 *  `supply` closes the loop through the bench supply beyond J3. */
export type ReturnLeg =
  | { kind: 'trace'; id: string; reverse?: boolean }
  | { kind: 'part'; id: string; from: string; to: string }
  | { kind: 'plane'; pts: readonly MmPt[] }
  | { kind: 'chip'; from: string; to: string }
  | { kind: 'supply'; from: string; to: string };

export type ReturnPathDef = { legs: readonly ReturnLeg[]; words: string };

const T = (id: string, reverse = false): ReturnLeg => (reverse ? { kind: 'trace', id, reverse } : { kind: 'trace', id });
const PART = (id: string, from: string, to: string): ReturnLeg => ({ kind: 'part', id, from, to });
const PLANE_LEG = (...pts: MmPt[]): ReturnLeg => ({ kind: 'plane', pts });

const U1_4 = u1Pin(4);
const J3_2 = P(39.54, 3.2);
/** The plane routes are drawn in lanes clear of every printed name (art/board/geometry.ts proves it): never across
 *  U1's name or its pin numbers. U1 pin 4 back to J3's 0 V pin: left of the chip, then along the top of the board. */
const PLANE_U1_TO_J3 = [U1_4, P(19.0, U1_4.y), P(19.0, 5.6), P(J3_2.x, 5.6), J3_2];
/** U1 pin 7 to J3 pin 1 is the +9 V track: J3 → X9 → TP1 → C2.1 → U1.7. */
const SUPPLY_TO_PIN7: ReturnLeg[] = [T('t_9a'), T('t_9b'), T('t_9c'), T('t_9d')];

export const RETURN_PATHS: Readonly<Record<BoardSpot, ReturnPathDef>> = {
  c2: {
    legs: [T('t_9d', true), PART('C2', 'C2.1', 'C2.2'), T('t_c2g'), PLANE_LEG(P(30.6, 9.0), P(21.5, 9.0), P(21.5, U1_4.y), U1_4), { kind: 'chip', from: 'U1.4', to: 'U1.7' }],
    words: 'from U1 pin 7 through C2, into the 0 V plane and back to U1 pin 4: a short loop',
  },
  r3: {
    legs: [
      T('t_out1'),
      PART('R3', 'R3.1', 'R3.2'),
      T('t_inn2'),
      PART('R2', 'R2.1', 'R2.2'),
      T('t_b4', true),
      T('t_b3', true),
      T('t_b2', true),
      PART('C3', 'C3.P', 'C3.N'),
      PLANE_LEG(P(6.6, 33.36), P(6.6, 22.0), P(17, 22.0), P(17, U1_4.y), U1_4),
      { kind: 'chip', from: 'U1.4', to: 'U1.6' },
    ],
    words: 'from U1 pin 6 through R3 and R2 to the bias line, through C3 into the 0 V plane and back to U1 pin 4',
  },
  c3: {
    legs: [
      T('t_9a'),
      T('t_9e'),
      PART('R4', 'R4.1', 'R4.2'),
      T('t_b5', true),
      T('t_b4', true),
      T('t_b3', true),
      T('t_b2', true),
      PART('C3', 'C3.P', 'C3.N'),
      PLANE_LEG(P(6.6, 33.36), P(6.6, 22.0), P(15.5, 22.0), P(15.5, 5.6), P(J3_2.x, 5.6), J3_2),
      { kind: 'supply', from: 'J3.2', to: 'J3.1' },
    ],
    words: 'from J3 along the +9 V track, through R4 to the bias line, through C3 into the 0 V plane and back to J3',
  },
  u1: {
    legs: [...SUPPLY_TO_PIN7, { kind: 'chip', from: 'U1.7', to: 'U1.4' }, PLANE_LEG(...PLANE_U1_TO_J3), { kind: 'supply', from: 'J3.2', to: 'J3.1' }],
    words: 'from J3 along the +9 V track to U1 pin 7, through U1 to pin 4, and back through the 0 V plane to J3',
  },
  tp3: {
    legs: [
      T('t_out1'),
      T('t_out2'),
      T('t_out3a'),
      T('t_out3k'),
      T('t_out3b'),
      T('t_out5'),
      PART('C4', 'C4.P', 'C4.N'),
      T('t_o1'),
      PART('R6', 'R6.1', 'R6.2'),
      PLANE_LEG(P(47.6, 33.56), P(47.6, 36.2), P(U1_4.x, 36.2), U1_4),
      { kind: 'chip', from: 'U1.4', to: 'U1.6' },
    ],
    words: 'from U1 pin 6 along the bottom track past TP3, through C4 and R6 into the 0 V plane and back to U1 pin 4',
  },
};

/** Board E has no C2: the chip's quick current comes all the way from J3 (the long loop). */
export const RETURN_PATH_NO_C2: ReturnPathDef = {
  legs: RETURN_PATHS.u1.legs,
  words: 'from J3 along the +9 V track to U1 pin 7, through U1 to pin 4, and back through the 0 V plane to J3: a long loop, because C2 is missing',
};

export type ReturnSegment = { layer: Layer | 'inside' | 'offboard'; pts: MmPt[]; leg: ReturnLeg; conducts: boolean };

export type BoardReturn = {
  ok: true;
  spot: BoardSpot;
  segments: ReturnSegment[];
  /** False when a leg is open on this board (board D's crack). */
  complete: boolean;
  /** The trace where the loop is broken, or null. */
  brokenAt: string | null;
  /** The loop's enclosed area, mm² (shoelace over the drawn loop): small loop versus long loop. */
  areaMm2: number;
  words: string;
};

function padAt(id: string): MmPt {
  const p = PAD_BY_ID.get(id);
  if (p) return p.at;
  const v = VIAS.find((x) => x.id === id);
  if (v) return v.at;
  return JUNCTIONS[id]!;
}

/** The return loop for the selected part on a board, as drawable segments in mm. */
export function boardReturn(board: BoardId, spot: BoardSpot): BoardReturn {
  const def = spot === 'c2' && !isFitted(board, 'C2') ? RETURN_PATH_NO_C2 : RETURN_PATHS[spot];
  const segments: ReturnSegment[] = [];
  let brokenAt: string | null = null;
  for (const leg of def.legs) {
    if (leg.kind === 'trace') {
      const t = TRACE_BY_ID.get(leg.id)!;
      const pts = leg.reverse ? [...t.pts].reverse() : [...t.pts];
      const conducts = !(board === 'd' && t.id === CRACK_TRACE);
      if (!conducts) brokenAt = t.id;
      segments.push({ layer: t.layer, pts, leg, conducts });
    } else if (leg.kind === 'part') {
      segments.push({ layer: 'top', pts: [padAt(leg.from), padAt(leg.to)], leg, conducts: true });
    } else if (leg.kind === 'plane') {
      segments.push({ layer: 'bottom', pts: [...leg.pts], leg, conducts: true });
    } else if (leg.kind === 'chip') {
      segments.push({ layer: 'inside', pts: [padAt(leg.from), padAt(leg.to)], leg, conducts: true });
    } else {
      const a = padAt(leg.from);
      const b = padAt(leg.to);
      segments.push({ layer: 'offboard', pts: [a, P(a.x, 0.9), P(b.x, 0.9), b], leg, conducts: true });
    }
  }
  const loop: MmPt[] = [];
  for (const s of segments) for (const p of s.pts) if (!loop.length || loop[loop.length - 1]!.x !== p.x || loop[loop.length - 1]!.y !== p.y) loop.push(p);
  let a2 = 0;
  for (let i = 0; i < loop.length; i++) {
    const p = loop[i]!;
    const q = loop[(i + 1) % loop.length]!;
    a2 += p.x * q.y - q.x * p.y;
  }
  return { ok: true, spot, segments, complete: brokenAt === null, brokenAt, areaMm2: tidy(Math.abs(a2) / 2), words: def.words };
}

/* ── the readings ─────────────────────────────────────────────────────────── */

/** Where TOOL Ω puts its two probes for each SELECT position (red first), on a board. */
export function ohmsProbes(board: BoardId, spot: BoardSpot): [string, string] {
  switch (spot) {
    case 'r3':
      return ['R3.1', 'R3.2'];
    case 'c2':
      return ['C2.1', 'C2.2'];
    case 'c3':
      return [electrolyticLeads(board, 'C3').stripedLead, 'TP2.1'];
    case 'u1':
      return ['U1.3', 'U1.4'];
    case 'tp3':
      return ['U1.6', 'TP3.1'];
  }
}
export const VDC_PROBES: [string, string] = ['TP3.1', 'TP4.1'];
export const SCOPE_PROBES: [string, string] = ['TP1.1', 'TP4.1'];

/** Board E's spikes on TP1: an illustration with no scale. x across the screen 0..1, the spike's
 *  height as a share of the line's height above 0 V (sign = up or down). One spike at each zero
 *  crossing of the 1 kHz test signal across two cycles on the screen. */
export const TP1_SPIKES: readonly { x: number; h: number }[] = [
  { x: 0.125, h: 0.35 },
  { x: 0.375, h: -0.35 },
  { x: 0.625, h: 0.35 },
  { x: 0.875, h: -0.35 },
];

export type ScopeTrace19 = {
  /** No graticule numbers: the drawing shows the 0 V line and the line's level in words only. */
  scaled: false;
  /** Points across the screen: x 0..1; y in units of the line's level (0 = the 0 V line, 1 = the level). */
  pts: { x: number; y: number }[];
};

/** The scope trace at TP1 (flat at its level; board E powered: with the illustrative spikes). */
export function tp1Trace(spikes: boolean, levelVolts: number): ScopeTrace19 {
  const y0 = levelVolts > 0 ? 1 : 0;
  const pts: { x: number; y: number }[] = [{ x: 0, y: y0 }];
  if (spikes && y0 === 1) {
    for (const s of TP1_SPIKES) {
      pts.push({ x: tidy(s.x - 0.012), y: 1 });
      pts.push({ x: tidy(s.x - 0.004), y: tidy(1 + s.h) });
      pts.push({ x: tidy(s.x + 0.002), y: tidy(1 - s.h * 0.6) });
      pts.push({ x: tidy(s.x + 0.008), y: tidy(1 + s.h * 0.25) });
      pts.push({ x: tidy(s.x + 0.016), y: 1 });
    }
  }
  pts.push({ x: 1, y: y0 });
  return { scaled: false, pts };
}

export type BoardReadingInput = {
  board: BoardId;
  tool: BoardTool;
  spot: BoardSpot;
  powered: boolean;
  /** The settings just before this change, when the caller knows them (board change, POWER ON). */
  previous?: { board: BoardId; tool: BoardTool; powered: boolean };
};

export type BoardReading =
  | { ok: true; tool: 'off'; display: 'OFF' }
  | { ok: true; tool: 'ohms'; spot: BoardSpot; probes: [string, string]; kind: 'value' | 'open'; ohms: number | null; display: string }
  /** kind 'none' = no stable reading (volts null, display NO_READING); with the 10 MΩ meter no board gives it (FX6). */
  | { ok: true; tool: 'vdc'; probes: [string, string]; kind: 'value' | 'none'; volts: number | null; display: string }
  | { ok: true; tool: 'scope'; probes: [string, string]; volts: number; display: string; spikes: boolean; trace: ScopeTrace19 };

/** Every reading the bench gives (see header), with its refusals. */
export function boardReading(input: BoardReadingInput): BoardReading | BoardRefusal {
  const { board, tool, spot, powered, previous } = input ?? ({} as BoardReadingInput);
  if (!BOARD_IDS.includes(board) || !BOARD_TOOLS.includes(tool) || !BOARD_SPOTS.includes(spot) || typeof powered !== 'boolean') return refuse('bad_setting');
  if (previous && previous.board !== board && powered) return refuse('board_change_powered');
  if (tool === 'ohms' && powered) {
    if (previous && !previous.powered && previous.tool === 'ohms') return refuse('power_on_with_ohms');
    // meter.ts's own words for Ω on a powered circuit.
    const m = readMeter({ circuit: boardPowered(board, 0), mode: 'ohms', jack: 'v_ohm', connection: { across: ohmsProbes(board, spot) }, powered: true });
    return m.ok ? refuse('unsolvable') : { ok: false, reason: m.reason, message: m.message };
  }
  if (tool === 'off') return { ok: true, tool: 'off', display: 'OFF' };
  if (tool === 'ohms') {
    const probes = ohmsProbes(board, spot);
    const m = readMeter({ circuit: { parts: boardPassive(board), reference: BOARD_REFERENCE }, mode: 'ohms', jack: 'v_ohm', connection: { across: probes }, powered: false });
    if (!m.ok) return { ok: false, reason: m.reason, message: m.message };
    return { ok: true, tool, spot, probes, kind: m.kind === 'open' ? 'open' : 'value', ohms: m.kind === 'value' && isFiniteNumber(m.value) ? m.value : null, display: m.display };
  }
  const c = boardCircuit(board, powered);
  if ('ok' in c) return c;
  if (tool === 'vdc') {
    // A real meter's 10 MΩ input (EX-E-011): a point nothing drives reads 0 V, as on a real bench.
    const m = readMeter({ circuit: c, mode: 'vdc', jack: 'v_ohm', connection: { across: VDC_PROBES }, powered, inputOhms: METER_INPUT_10M });
    if (!m.ok) return { ok: false, reason: m.reason, message: m.message };
    if (m.kind === 'value' && isFiniteNumber(m.value)) return { ok: true, tool, probes: VDC_PROBES, kind: 'value', volts: m.value, display: m.display };
    return { ok: true, tool, probes: VDC_PROBES, kind: 'none', volts: null, display: m.display };
  }
  // scope: TP1's level against TP4 (the reference clip), from the solved stage.
  const s = boardStage(board, powered);
  if (!s.ok) return s;
  const level = s.tp1Volts ?? 0;
  const spikes = powered && !isFitted(board, 'C2');
  return { ok: true, tool, probes: SCOPE_PROBES, volts: level, display: fmtVolts(level), spikes, trace: tp1Trace(spikes, level) };
}

/** The good board's reading for the same tool, spot and power (the bench's known-good comparison). */
export function referenceReading(tool: BoardTool, spot: BoardSpot, powered: boolean): BoardReading | BoardRefusal {
  return boardReading({ board: 'c', tool, spot, powered });
}

/* ── the design (the schematic's circuit) ─────────────────────────────────── */

/** The schematic's parts as the parts list gives them: [id, net of pad 1, net of pad 2]. */
export const DESIGN_TABLE: readonly { id: string; a: DesignNet; b: DesignNet }[] = [
  { id: 'C1', a: 'IN', b: 'IN_P' },
  { id: 'R1', a: 'IN_P', b: 'BIAS' },
  { id: 'R2', a: 'IN_N', b: 'BIAS' },
  { id: 'R3', a: 'AMP_OUT', b: 'IN_N' },
  { id: 'R4', a: '+9V', b: 'BIAS' },
  { id: 'R5', a: 'BIAS', b: '0V' },
  { id: 'C2', a: '+9V', b: '0V' },
  { id: 'C3', a: 'BIAS', b: '0V' },
  { id: 'C4', a: 'AMP_OUT', b: 'OUT' },
  { id: 'R6', a: 'OUT', b: '0V' },
];

/** The schematic's circuit in the solver's own parts (design values; capacitors carry no DC). With
 *  POWER ON it adds the bench supply on J3 and U1's output source at the good board's operating point. */
export function designCircuit(powered: boolean): Circuit {
  const parts: Part[] = DESIGN_TABLE.map((d): Part => {
    const p = PART_BY_ID.get(d.id)!;
    return p.listKind === 'resistor' ? { kind: 'resistor', id: d.id, a: d.a, b: d.b, ohms: p.listValue! } : { kind: 'open', id: d.id, a: d.a, b: d.b };
  });
  if (powered) {
    const s = boardStage('c', true);
    parts.push({ kind: 'source', id: 'J3_supply', plus: '+9V', minus: '0V', volts: STAGE_SUPPLY_V });
    parts.push({ kind: 'source', id: 'U1_out', plus: 'AMP_OUT', minus: '0V', volts: s.ok ? s.opampOutVolts : 0 });
  }
  return { parts, reference: '0V' };
}

/** A parts-list value as printed ("10 kΩ", "100 nF"). */
export function listValueText(partId: string): string {
  const p = PART_BY_ID.get(partId);
  if (!p) return '';
  if (p.listKind === 'resistor') return fmtOhms(p.listValue!);
  if (p.listKind === 'capacitor' || p.listKind === 'electrolytic') return fmtFarads(p.listValue!);
  return p.listText;
}
