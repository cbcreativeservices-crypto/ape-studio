/**
 * Electronics Workbench lab, Lesson 2 ("Read a schematic, build a circuit"):
 * the PURE half of the bench. Settings → what the page shows.
 *
 * PURE TypeScript, zero React. Node-loadable (`.ts` on every relative import).
 * No formula lives here: every number comes from engine/network.ts (solveDc,
 * netDifference, equivalentResistance) and is printed by engine/fmt.ts.
 *
 * THE BOARD (plain data, BOARD_02): a generic breadboard with 12 numbered rows.
 * Each row is five holes (a at the top, e at the bottom) joined inside the
 * board: one net per row. The rail pair runs along the top edge, the + rail on
 * the outside and the − rail inside it, 12 positions each, lined up with the
 * rows (as on a real board; the drawing is cropped at the center gap). Both
 * rails are SPLIT between positions 6 and 7: positions 1–6 are the LEFT half
 * and 7–12 the RIGHT half, two nets per rail. `holeNet` maps any hole to its net.
 *
 * The 5 V source sits off the board on the left: + lead into the + rail at
 * position 1, − lead into the − rail at position 1 (both LEFT halves).
 * CORRECT LOOP:
 *   J1  jumper  + rail pos 3 → row 2 hole a        (it crosses the − rail between its holes 2 and 3)
 *   S1  switch  row 2 hole b ↔ row 4 hole b        (node A = + rail left + row 2; node B = row 4)
 *   R1  1 kΩ    row 4 hole d ↔ row 8 hole d
 *   J2  jumper  row 8 hole a → − rail pos 6        (0 V REF = − rail left + row 8)
 * One fault per WIRING choice, everything else as CORRECT LOOP:
 *   WRONG ROW    R1's left lead in row 5 (one row away from the switch's right lead in row 4).
 *   BROKEN RAIL  J2 lands on − rail pos 8 (the RIGHT half; the source is on the left half).
 *   NO RETURN    J2 is missing.
 * The engine solves the circuit THE BOARD MAKES (`boardCircuit`): every hole becomes its net,
 * every jumper a wire, the reference is the source's − terminal net. `schematicCircuit` is the
 * board as built in the schematic's node names (nets A, B and 0 V REF, the board's one fault as
 * an `open` part X1); the test proves the two solve to the same readings. The SCHEMATIC VIEW
 * does not draw that: a schematic is the fixed reference a build is checked against, so it
 * always draws the circuit as designed, one complete loop (`DESIGN_02`, CG-1-009 ruled
 * 2026-12-15). A wiring fault is drawn only on the BREADBOARD view; the readouts are always
 * what the board as built measures, and the schematic draws current arrows only when the
 * board carries current.
 *
 * POWER OFF: the source is held at 0 V (nothing on this bench stores energy, so every
 * voltage is 0 V and every current 0 mA). A point joined to nothing (the switch's lower
 * lead with the switch open and the resistor in another row) has no reading: the meter
 * line prints NO_READING (an unconnected point is not necessarily 0 V).
 *
 * LOOP line: `equivalentResistance` between the source's terminals (sources removed) says
 * whether the loop is complete; the line names the open point in the lesson's priority
 * (a wiring fault first, then the open switch).
 *
 * THE DRAWINGS (pass 2), both built here from the same settings:
 *   • SCHEMATIC: a schematic-kit Sheet (`scene.sheet`). Its wires: w_a (node A), w_b (node B),
 *     w_ret (the return wire, the board's J2) and w_rail (the − rail back to the source). Every
 *     wire is drawn whole for every WIRING (the circuit as designed); the switch lever follows
 *     SWITCH. Arrows only when the board carries current. toCircuit(sheet, sheetValues, '')
 *     solves to the design's numbers, which equal the board's whenever the board is wired as
 *     designed (tested).
 *   • BREADBOARD: art/breadboard's description (`scene.boardArt`): the legs, jumpers, the
 *     missing jumper, the outlined rows, where the red cross goes and the LOOP line's words.
 *
 * STATES with a wiring fault: on the BREADBOARD, e02_fault_on_board then e02_<wiring> (each fault's
 * own caption is seen on the board only); on the SCHEMATIC, e02_fault_on_schematic (the schematic
 * shows the design, the board does not match it, look at the breadboard). Then e02_fault_powered
 * with POWER ON, in either view.
 */
import type { BezelItem } from '../../rack/rackTypes';
import type { BenchValues, DockControl } from '../bench/benchTypes.ts';
import { isPowered, pick } from '../bench/benchTypes.ts';
import { equivalentResistance, netDifference, solveDc } from '../engine/network.ts';
import type { Circuit, Part } from '../engine/network.ts';
import { NO_READING, fmtAmps, fmtOhms, fmtVolts, fmtWatts } from '../engine/fmt.ts';
import { junctions, type ElectricalValues, type Sheet, type SheetWire, type WireLook } from '../art/schematic/sheet.ts';
import type { BbBand, BbBoard, BbOpenAt } from '../art/breadboard/geometry.ts';

/* ── settings ─────────────────────────────────────────────────────────────── */

export type View02 = 'schematic' | 'breadboard';
export type Wiring02 = 'correct_loop' | 'wrong_row' | 'broken_rail' | 'no_return';
/** The circuit as designed: what the SCHEMATIC view always draws (CG-1-009). */
export const DESIGN_02: Wiring02 = 'correct_loop';

export const START_02: BenchValues = { view: 'schematic', wiring: 'wrong_row', switch: 'open', power: 'off' };

export const CONTROLS_02: readonly DockControl[] = [
  {
    id: 'view',
    kind: 'keys',
    options: [
      { id: 'schematic', label: 'SCHEMATIC' },
      { id: 'breadboard', label: 'BREADBOARD' },
    ],
  },
  {
    id: 'wiring',
    kind: 'keys',
    circuit: true,
    options: [
      { id: 'correct_loop', label: 'CORRECT LOOP' },
      { id: 'wrong_row', label: 'WRONG ROW' },
      { id: 'broken_rail', label: 'BROKEN RAIL' },
      { id: 'no_return', label: 'NO RETURN' },
    ],
  },
  {
    id: 'switch',
    kind: 'keys',
    options: [
      { id: 'open', label: 'OPEN' },
      { id: 'closed', label: 'CLOSED' },
    ],
  },
  {
    id: 'power',
    kind: 'keys',
    options: [
      { id: 'off', label: 'OFF' },
      { id: 'on', label: 'ON' },
    ],
  },
];

/** Panels the lesson's tour and walkthrough point at (`ew.02.<local>`). */
export const ANCHORS_02: readonly string[] = ['drawing'];

/* ── the circuit's values ─────────────────────────────────────────────────── */

export const SOURCE_VOLTS_02 = 5;
export const RESISTOR_OHMS_02 = 1000;

/* ── the board as plain data ──────────────────────────────────────────────── */

export type RowHoleId = 'a' | 'b' | 'c' | 'd' | 'e';
export type RailId = 'plus' | 'minus';
export type Hole02 = { kind: 'row'; row: number; hole: RowHoleId } | { kind: 'rail'; rail: RailId; pos: number };

export const BOARD_02 = {
  /** Rows numbered 1..rows, left to right. */
  rows: 12,
  /** The five holes of a row, top to bottom; all five are one net. */
  holes: ['a', 'b', 'c', 'd', 'e'] as readonly RowHoleId[],
  /** The rail pair along the top edge: + outside, − inside. `positions` holes each, lined up with the rows. */
  rails: [
    { id: 'plus' as RailId, label: '+ rail', edge: 'top' as const },
    { id: 'minus' as RailId, label: '− rail', edge: 'top' as const },
  ],
  positions: 12,
  /** Both rails are split between position `splitAfter` and the next: LEFT half 1..6, RIGHT half 7..12. */
  splitAfter: 6,
} as const;

/** Row numbers the lesson's text talks about. */
export const SWITCH_UPPER_ROW = 2;
export const SWITCH_LOWER_ROW = 4;
export const WRONG_ROW_02 = 5;
export const RETURN_ROW = 8;

/** The net a hole belongs to: a row is one net; a rail half is one net. */
export function holeNet(h: Hole02): string {
  if (h.kind === 'row') return `row${h.row}`;
  return `${h.rail}_${h.pos <= BOARD_02.splitAfter ? 'left' : 'right'}`;
}

/** A part leg in a hole. `part` is the part id the engine solves (V1, S1, R1); `leg` is its terminal. */
export type BoardLeg02 = { part: 'V1' | 'S1' | 'R1'; leg: 'plus' | 'minus' | 'a' | 'b'; hole: Hole02 };
/** A jumper wire from hole to hole. */
export type BoardJumper02 = { id: 'J1' | 'J2'; from: Hole02; to: Hole02 };

const row = (r: number, hole: RowHoleId): Hole02 => ({ kind: 'row', row: r, hole });
const rail = (r: RailId, pos: number): Hole02 => ({ kind: 'rail', rail: r, pos });

/** Where every leg and jumper sits for one WIRING choice (`missing` = the jumper that should be there and is not). */
export function boardLayout(w: Wiring02): { legs: BoardLeg02[]; jumpers: BoardJumper02[]; missing: BoardJumper02 | null } {
  const legs: BoardLeg02[] = [
    { part: 'V1', leg: 'plus', hole: rail('plus', 1) },
    { part: 'V1', leg: 'minus', hole: rail('minus', 1) },
    { part: 'S1', leg: 'a', hole: row(SWITCH_UPPER_ROW, 'b') },
    { part: 'S1', leg: 'b', hole: row(SWITCH_LOWER_ROW, 'b') },
    { part: 'R1', leg: 'a', hole: row(w === 'wrong_row' ? WRONG_ROW_02 : SWITCH_LOWER_ROW, 'd') },
    { part: 'R1', leg: 'b', hole: row(RETURN_ROW, 'd') },
  ];
  const j1: BoardJumper02 = { id: 'J1', from: rail('plus', 3), to: row(SWITCH_UPPER_ROW, 'a') };
  const j2: BoardJumper02 = { id: 'J2', from: row(RETURN_ROW, 'a'), to: rail('minus', w === 'broken_rail' ? 8 : 6) };
  if (w === 'no_return') return { legs, jumpers: [j1], missing: { ...j2 } };
  return { legs, jumpers: [j1, j2], missing: null };
}

const legNet = (legs: readonly BoardLeg02[], part: string, leg: string): string => holeNet(legs.find((l) => l.part === part && l.leg === leg)!.hole);

/** The circuit the BOARD makes (what the engine solves). */
export function boardCircuit(w: Wiring02, closed: boolean, powered: boolean): Circuit {
  const { legs, jumpers } = boardLayout(w);
  const parts: Part[] = [
    { kind: 'source', id: 'V1', plus: legNet(legs, 'V1', 'plus'), minus: legNet(legs, 'V1', 'minus'), volts: powered ? SOURCE_VOLTS_02 : 0 },
    { kind: 'switch', id: 'S1', a: legNet(legs, 'S1', 'a'), b: legNet(legs, 'S1', 'b'), closed },
    { kind: 'resistor', id: 'R1', a: legNet(legs, 'R1', 'a'), b: legNet(legs, 'R1', 'b'), ohms: RESISTOR_OHMS_02 },
    ...jumpers.map((j): Part => ({ kind: 'wire', id: j.id, a: holeNet(j.from), b: holeNet(j.to) })),
  ];
  return { parts, reference: legNet(legs, 'V1', 'minus') };
}

/** The board as built, in the schematic's node names A, B and REF; the board's one fault is an `open` part (X1).
 *  The SCHEMATIC view draws `schematicCircuit(DESIGN_02, …)`, the circuit as designed, whatever the board's WIRING. */
export function schematicCircuit(w: Wiring02, closed: boolean, powered: boolean): Circuit {
  const v = powered ? SOURCE_VOLTS_02 : 0;
  const parts: Part[] = [
    { kind: 'source', id: 'V1', plus: 'A', minus: 'REF', volts: v },
    { kind: 'switch', id: 'S1', a: 'A', b: 'B', closed },
  ];
  if (w === 'wrong_row') {
    parts.push({ kind: 'open', id: 'X1', a: 'B', b: 'B2' }, { kind: 'resistor', id: 'R1', a: 'B2', b: 'REF', ohms: RESISTOR_OHMS_02 });
  } else if (w === 'broken_rail' || w === 'no_return') {
    parts.push({ kind: 'resistor', id: 'R1', a: 'B', b: 'RET', ohms: RESISTOR_OHMS_02 }, { kind: 'open', id: 'X1', a: 'RET', b: 'REF' });
  } else {
    parts.push({ kind: 'resistor', id: 'R1', a: 'B', b: 'REF', ohms: RESISTOR_OHMS_02 });
  }
  return { parts, reference: 'REF' };
}

/* ── the scene ────────────────────────────────────────────────────────────── */

export type OpenAt02 = Wiring02 | 'switch' | null;

/** A board net with the schematic node it is (or null when it is not one of the schematic's nodes as built). */
export type BoardNode02 = { net: string; node: 'A' | 'B' | '0 V REF' | null };

/** A current arrow on a part, drawn only when the loop is complete and POWER is ON. `label` as the readout prints it.
 *  `dir` is conventional current along the part's a → b leads; for the source V1, 'a_to_b' means out of its + terminal. */
export type Arrow02 = { part: string; label: string; dir: 'a_to_b' | 'b_to_a' };

export type Scene02 = {
  view: View02;
  powered: boolean;
  switchClosed: boolean;
  wiring: Wiring02;
  /** Value labels on the drawing: the source, the resistor. */
  sourceLabel: string;
  resistorLabel: string;
  /** SCHEMATIC view: the circuit as designed (nets A, B, REF), one complete loop whatever the board's WIRING. */
  schematic: {
    circuit: Circuit;
    /** Node names to print beside their nets. */
    nodeLabels: { net: string; label: 'A' | 'B' | '0 V REF' }[];
    /** True when the board as built does not match the schematic (a WIRING fault, seen only on the breadboard). */
    boardDiffers: boolean;
  };
  /** BREADBOARD view: the board as data. */
  board: {
    layout: typeof BOARD_02;
    legs: BoardLeg02[];
    jumpers: BoardJumper02[];
    /** The jumper that should be there and is not (NO RETURN), for a marked empty spot; null otherwise. */
    missing: BoardJumper02 | null;
    /** Every net of the board circuit with its schematic node. */
    nodes: BoardNode02[];
    /** What to mark: rows (by number), a rail split, holes. */
    highlight: { rows: number[]; railSplit: RailId | null; holes: Hole02[] };
  };
  /** The circuit the engine solved (the board's). */
  solved: Circuit;
  loop: { complete: boolean; openAt: OpenAt02 };
  /** Empty unless the loop is complete, the switch closed and POWER on. */
  arrows: Arrow02[];
  /** SCHEMATIC view: the drawing (schematic kit), and the values its parts solve with. */
  sheet: Sheet;
  sheetValues: ElectricalValues;
  /** BREADBOARD view: the drawing (art/breadboard). */
  boardArt: BbBoard;
};

export type Model02 = { states: string[]; refused?: boolean; bezel: BezelItem[]; summary: string; keyHere?: boolean[]; scene: Scene02 };

/* ── helpers ──────────────────────────────────────────────────────────────── */

const UNIT_WORDS: Readonly<Record<string, string>> = {
  mA: 'milliamps',
  µA: 'microamps',
  A: 'amps',
  V: 'volts',
  mV: 'millivolts',
  W: 'watts',
  mW: 'milliwatts',
  Ω: 'ohms',
  kΩ: 'kilohms',
};

/** A readout value in words for a screen reader ("5 mA" → "5 milliamps"). */
export function spoken(v: string): string {
  if (v === NO_READING) return 'no reading';
  const parts = v.replace('−', 'minus ').split(' ');
  return parts
    .map((t, i) => {
      const w = UNIT_WORDS[t];
      if (!w) return t;
      return parts[i - 1] === '1' ? w.replace(/s$/, '') : w;
    })
    .join(' ');
}

const wiringOf = (v: BenchValues): Wiring02 => {
  const w = pick(v, 'wiring');
  return w === 'correct_loop' || w === 'broken_rail' || w === 'no_return' ? w : 'wrong_row';
};

const diff = (c: Circuit, a: string, b: string): number | null => {
  const d = netDifference(c, a, b);
  return d.ok && d.connected ? d.volts : null;
};

/** Board nets grouped by the jumpers (not the switch), named by the schematic node each group is. */
function boardNodes(w: Wiring02, c: Circuit): BoardNode02[] {
  const { legs, jumpers } = boardLayout(w);
  const group = new Map<string, string>();
  const nets = Array.from(new Set(c.parts.flatMap((p) => (p.kind === 'source' ? [p.plus, p.minus] : [p.a, p.b]))));
  nets.forEach((n) => group.set(n, n));
  const find = (n: string): string => (group.get(n) === n ? n : find(group.get(n)!));
  for (const j of jumpers) group.set(find(holeNet(j.from)), find(holeNet(j.to)));
  const gA = find(legNet(legs, 'V1', 'plus'));
  const gB = find(legNet(legs, 'S1', 'b'));
  const gR = find(legNet(legs, 'V1', 'minus'));
  return nets.map((net) => {
    const g = find(net);
    return { net, node: g === gA ? 'A' : g === gR ? '0 V REF' : g === gB ? 'B' : null };
  });
}

const LOOP_SUB: Readonly<Record<Exclude<OpenAt02, null>, string>> = {
  wrong_row: `ROWS ${SWITCH_LOWER_ROW} AND ${WRONG_ROW_02}`,
  broken_rail: '− RAIL SPLIT',
  no_return: 'NO RETURN',
  correct_loop: '',
  switch: 'AT SWITCH',
};
const LOOP_A11Y: Readonly<Record<Exclude<OpenAt02, null>, string>> = {
  wrong_row: `Loop open: the resistor’s left lead is in row ${WRONG_ROW_02}, one row away from the switch’s right lead in row ${SWITCH_LOWER_ROW}`,
  broken_rail: 'Loop open: the return wire lands on the right half of the minus rail, and the source connects to the left half',
  no_return: 'Loop open: no wire joins the resistor’s right-hand row to the minus rail',
  correct_loop: '',
  switch: 'Loop open at the switch',
};
const FAULT_CLAUSE: Readonly<Record<Wiring02, string>> = {
  correct_loop: 'wired to match the schematic',
  wrong_row: `with the resistor’s left lead in row ${WRONG_ROW_02}, one row away from the switch’s right lead in row ${SWITCH_LOWER_ROW}`,
  broken_rail: 'with the return wire on the right half of the split − rail',
  no_return: 'with no return wire to the − rail',
};

/** R1's four bands (1 kΩ ±5 %), as the board draws them. */
const R1_BANDS: readonly BbBand[] = ['brown', 'black', 'red', 'gold'];

/** Where the board puts its red cross for each open point. */
const OPEN_MARK: Readonly<Record<Wiring02 | 'switch', BbOpenAt | null>> = {
  wrong_row: 'rows',
  broken_rail: 'rail_split',
  no_return: 'missing',
  switch: 'switch',
  correct_loop: null,
};

/**
 * THE SCHEMATIC as a kit Sheet (grid units, y down; 11 × 7). V1 stands on the left (+ up), S1 lies on the top
 * wire, R1 stands on the right, the return runs along the bottom to V1's − terminal; REF sits on the − rail
 * part of the return. It is the circuit as designed: every wire whole for every WIRING (see the header); `amps`
 * is the board's current label, or null when the board carries none (then no arrows and no live wires).
 *
 * V1's name and value are tags on V1's own leads, set to their LEFT (the kit sets a part's words to its right,
 * where they were seen on the circle at 375 × 812, coordinator 2026-12-15); A and B are tags above the top wire.
 */
export function sheet02(closed: boolean, powered: boolean, amps: string | null, volts: string, ohms: string): Sheet {
  const flowing = amps !== null;
  const base: WireLook = flowing ? 'live' : 'normal';
  const wires: SheetWire[] = [
    { id: 'w_a', net: 'A', look: base, pts: [{ x: 2, y: 2 }, { x: 2, y: 1 }, { x: 4, y: 1 }] },
    { id: 'w_b', net: 'B', look: base, pts: [{ x: 6, y: 1 }, { x: 9, y: 1 }, { x: 9, y: 2 }] },
    { id: 'w_ret', net: 'REF', look: base, pts: [{ x: 9, y: 4 }, { x: 9, y: 5 }, { x: 7, y: 5 }] },
    { id: 'w_rail', net: 'REF', look: base, pts: [{ x: 7, y: 5 }, { x: 2, y: 5 }, { x: 2, y: 4 }] },
  ];
  return {
    cols: 11,
    rows: 7,
    parts: [
      { id: 'v1', kind: 'source_dc', at: { x: 2, y: 3 }, look: powered ? 'normal' : 'off' },
      { id: 's1', kind: 'switch', at: { x: 5, y: 1 }, name: 'S1', closed },
      { id: 'r1', kind: 'resistor', at: { x: 9, y: 3 }, rot: 90, name: 'R1', value: ohms },
      { id: 'ref', kind: 'reference', at: { x: 3, y: 6 } },
    ],
    wires,
    tags: [
      { at: { x: 3, y: 1 }, text: 'A', kind: 'name', side: 'above' },
      { at: { x: 6.5, y: 1 }, text: 'B', kind: 'name', side: 'above' },
      // V1's name (print ink, as a part's name) and value (dim, as a part's value), LEFT of the source: a tag must
      // sit on a wire (sheetProblems), so each is pinned to one of V1's own leads, the name on the + lead above
      // the circle and the value on the − lead below it.
      { at: { x: 2, y: 1.55 }, text: 'V1', kind: 'note', side: 'left' },
      { at: { x: 2, y: 4.45 }, text: volts, kind: 'name', side: 'left' },
    ],
    arrows: flowing
      ? [
          { wire: 'w_a', dir: 1, label: amps! },
          { wire: 'w_ret', dir: 1 },
          { wire: 'w_rail', dir: 1 },
        ]
      : [],
  };
}

/* ── the model ────────────────────────────────────────────────────────────── */

/**
 * The bezel cells' widths (BezelItem.flex). Five equal cells at 359 wide left LOOP's second line cut to
 * "ROWS 4 A…" (coordinator, 2026-12-15): LOOP takes 1.58 shares, so every sub-line it can show (ROWS 4 AND 5,
 * − RAIL SPLIT, NO RETURN, AT SWITCH) and COMPLETE fit whole; the other four keep what their values need. Pinned
 * by test/electronicsBenchAPass2 (every value and sub line at the bezel's own measure, 338 and 353 wide).
 */
/** The schematic's least panel height (px at text scale 1): the TRUE least height at 338 wide, clean at every height up to 300 at 338 and 353 (EW width ruling 2026-12-15; test/electronicsBenchAPass2 proves it, and that one less clashes). */
export const SHEET_MIN_H_02 = 137;

export const BEZEL_FLEX_02 = { I: 0.81, P: 0.95, V_RESISTOR: 0.78, V_SWITCH: 0.88, LOOP: 1.58 } as const;

export function model02(v: BenchValues): Model02 {
  const view: View02 = pick(v, 'view') === 'breadboard' ? 'breadboard' : 'schematic';
  const wiring = wiringOf(v);
  const closed = pick(v, 'switch') === 'closed';
  const powered = isPowered(v);

  const board = boardCircuit(wiring, closed, powered);
  const { legs, jumpers, missing } = boardLayout(wiring);
  const sol = solveDc(board);

  // The loop, from the engine: is there a path from the source's + back to its −?
  const eq = equivalentResistance(board, legNet(legs, 'V1', 'plus'), legNet(legs, 'V1', 'minus'));
  const complete = eq.ok === true && eq.open !== true;
  const openAt: OpenAt02 = wiring !== 'correct_loop' ? wiring : !closed ? 'switch' : null;

  const amps = sol.ok ? (sol.current.R1 ?? 0) : Number.NaN;
  const watts = sol.ok ? (sol.power.R1 ?? 0) : Number.NaN;
  const vR = sol.ok ? diff(board, legNet(legs, 'R1', 'a'), legNet(legs, 'R1', 'b')) : null;
  const vS = sol.ok ? diff(board, legNet(legs, 'S1', 'a'), legNet(legs, 'S1', 'b')) : null;

  const iTxt = fmtAmps(amps);
  const pTxt = fmtWatts(watts);
  const vRTxt = vR === null ? NO_READING : fmtVolts(vR);
  const vSTxt = vS === null ? NO_READING : fmtVolts(vS);

  const loopItem: BezelItem = complete
    ? { k: 'LOOP', v: 'COMPLETE', vA11y: 'Loop complete', flex: BEZEL_FLEX_02.LOOP }
    : { k: 'LOOP', v: 'OPEN', sub: openAt ? LOOP_SUB[openAt] : undefined, vA11y: openAt ? LOOP_A11Y[openAt] : 'Loop open', flex: BEZEL_FLEX_02.LOOP };
  const bezel: BezelItem[] = [
    { k: 'I', v: iTxt, vA11y: `${spoken(iTxt)} through the resistor`, flex: BEZEL_FLEX_02.I },
    { k: 'P', v: pTxt, vA11y: `${spoken(pTxt)} in the resistor`, flex: BEZEL_FLEX_02.P },
    { k: 'V RESISTOR', kNarrow: 'V RES', v: vRTxt, vA11y: `${spoken(vRTxt)} across the resistor`, flex: BEZEL_FLEX_02.V_RESISTOR },
    { k: 'V SWITCH', kNarrow: 'V SW', v: vSTxt, vA11y: `${spoken(vSTxt)} across the switch`, flex: BEZEL_FLEX_02.V_SWITCH },
    loopItem,
  ];

  // States, in the lesson's priority: a wiring fault first, then the open switch, then LOOP COMPLETE.
  // A wiring fault on the BREADBOARD: the general state (the board marks the open point in words), then the fault's
  // own state. On the SCHEMATIC, which always draws the design, one state: the board as built does not match it.
  let states: string[];
  if (wiring !== 'correct_loop')
    states = [...(view === 'breadboard' ? ['e02_fault_on_board', `e02_${wiring}`] : ['e02_fault_on_schematic']), ...(powered ? ['e02_fault_powered'] : [])];
  else if (!powered) states = ['e02_ready'];
  else states = closed ? ['e02_closed'] : ['e02_open_switch'];

  const current: Readonly<Record<string, number>> = sol.ok ? sol.current : {};
  const showArrows = complete && powered && amps > 0;
  const arrows: Arrow02[] = showArrows
    ? board.parts
        .filter((p) => Math.abs(current[p.id] ?? 0) > 0)
        .map((p) => ({ part: p.id, label: fmtAmps(Math.abs(current[p.id]!)), dir: current[p.id]! >= 0 ? 'a_to_b' : 'b_to_a' }))
    : [];

  const schematic = schematicCircuit(DESIGN_02, closed, powered);
  const nodeLabels: Scene02['schematic']['nodeLabels'] = [
    { net: 'A', label: 'A' },
    { net: 'B', label: 'B' },
    { net: 'REF', label: '0 V REF' },
  ];
  const highlight: Scene02['board']['highlight'] =
    wiring === 'wrong_row'
      ? { rows: [SWITCH_LOWER_ROW, WRONG_ROW_02], railSplit: null, holes: [row(SWITCH_LOWER_ROW, 'b'), row(WRONG_ROW_02, 'd')] }
      : wiring === 'broken_rail'
        ? { rows: [], railSplit: 'minus', holes: [rail('minus', 8)] }
        : wiring === 'no_return'
          ? { rows: [RETURN_ROW], railSplit: null, holes: [row(RETURN_ROW, 'a'), rail('minus', 6)] }
          : { rows: [], railSplit: null, holes: [] };

  const sheet = sheet02(closed, powered, showArrows ? iTxt : null, fmtVolts(SOURCE_VOLTS_02), fmtOhms(RESISTOR_OHMS_02));
  const loopSub = !complete && openAt ? LOOP_SUB[openAt] : '';
  const boardArt: BbBoard = {
    rows: BOARD_02.rows,
    positions: BOARD_02.positions,
    splitAfter: BOARD_02.splitAfter,
    source: { text: fmtVolts(SOURCE_VOLTS_02), plus: legs.find((l) => l.part === 'V1' && l.leg === 'plus')!.hole, minus: legs.find((l) => l.part === 'V1' && l.leg === 'minus')!.hole },
    switch: { a: legs.find((l) => l.part === 'S1' && l.leg === 'a')!.hole, b: legs.find((l) => l.part === 'S1' && l.leg === 'b')!.hole, closed },
    resistor: { a: legs.find((l) => l.part === 'R1' && l.leg === 'a')!.hole, b: legs.find((l) => l.part === 'R1' && l.leg === 'b')!.hole, bands: R1_BANDS },
    jumpers: jumpers.map((j) => ({ id: j.id, from: j.from, to: j.to, ink: j.id === 'J1' ? 'red' : 'black' })),
    missing: missing ? { id: missing.id, from: missing.from, to: missing.to } : null,
    outlineRows: wiring === 'wrong_row' ? highlight.rows : [],
    openAt: complete ? null : OPEN_MARK[openAt ?? 'correct_loop'],
    openWords: complete ? [] : ['LOOP OPEN', loopSub].filter((t) => t),
    nodeTags: boardNodes(wiring, board)
      .filter((n) => /^row\d+$/.test(n.net) && n.node)
      .map((n) => ({ row: Number(n.net.slice(3)), text: n.node! })),
    current: showArrows,
  };

  const scene: Scene02 = {
    view,
    powered,
    switchClosed: closed,
    wiring,
    sourceLabel: fmtVolts(SOURCE_VOLTS_02),
    resistorLabel: fmtOhms(RESISTOR_OHMS_02),
    schematic: {
      circuit: schematic,
      nodeLabels,
      boardDiffers: wiring !== DESIGN_02,
    },
    board: { layout: BOARD_02, legs, jumpers, missing, nodes: boardNodes(wiring, board), highlight },
    solved: board,
    loop: { complete, openAt },
    arrows,
    sheet,
    sheetValues: { v1: { volts: powered ? SOURCE_VOLTS_02 : 0 }, r1: { ohms: RESISTOR_OHMS_02 } },
    boardArt,
  };

  // KEY lines (lesson02 figure.key order): ± terminals, plates, zigzag, lever, A/B, 0 V REF, dot, arrow, row, rails,
  // rail gap, the dashed missing wire, the red cross / break where the loop is open. The schematic draws the design,
  // so the last two (a fault's marks) are on the BREADBOARD view only.
  const sch = view === 'schematic';
  const refOnBoard = boardArt.nodeTags.some((t) => t.text === '0 V REF');
  const keyHere = [
    true,
    sch,
    sch,
    sch,
    true,
    sch || refOnBoard,
    sch && junctions(sheet).length > 0,
    arrows.length > 0,
    !sch,
    !sch,
    !sch,
    !sch && wiring === 'no_return',
    !sch && boardArt.openAt !== null,
  ];

  const valueWord = (t: string) => (t === NO_READING ? 'no reading' : t);
  const differs = wiring !== DESIGN_02;
  const parts = `a ${scene.sourceLabel} source, a switch and a ${scene.resistorLabel} resistor`;
  const summary =
    (sch && differs
      ? `Schematic view: the circuit as designed, ${parts} in one complete loop. The board as built does not match this design: it is wired ${FAULT_CLAUSE[wiring]}. `
      : `${sch ? 'Schematic view' : 'Breadboard view'}: ${parts}, ${FAULT_CLAUSE[wiring]}. `) +
    `POWER is ${powered ? 'ON' : 'OFF'} and the switch is ${closed ? 'closed' : 'open'}. ` +
    `${sch && differs ? 'On the board, the loop is open' : `Loop ${complete ? 'complete' : 'open'}`}: ${iTxt} through the resistor, ${valueWord(vRTxt)} across the resistor, ${valueWord(vSTxt)} across the switch.`;

  return { states, bezel, summary, keyHere, scene };
}
