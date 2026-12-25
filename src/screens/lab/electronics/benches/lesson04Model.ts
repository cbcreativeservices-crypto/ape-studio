/**
 * Electronics Workbench lab, Lesson 4 ("Series, parallel and voltage
 * dividers"): the PURE half of the bench. Settings → what the page shows.
 *
 * PURE TypeScript, zero React. Node-loadable (`.ts` on every relative import).
 * No formula lives here: every circuit is described as the engine's own
 * `Part[]` (engine/network.ts) and solved by `solveDc`; the resistance the
 * source sees and the loaded lower leg come from `equivalentResistance`; the
 * potentiometer's wiper split comes from engine/loading.ts `taperFraction`
 * (linear). Numbers are printed by engine/fmt.ts.
 *
 * THE CIRCUITS (nets TOP = source +, REF = source − = 0 V REF):
 *   SERIES    V1 10 V · R1 1 kΩ TOP→MID · R2 1 kΩ MID→REF (MID = the midpoint, no OUT tag).
 *   PARALLEL  V1 · W_IN wire TOP→JT · R1 1 kΩ JT→JB · R2 1 kΩ JT→JB · W_RET wire JB→REF
 *             (R1 is drawn on the LEFT, R2 on the RIGHT).
 *   DIVIDER   V1 · R1 TOP→OUT (upper) · R2 OUT→REF (lower) · LOAD: R_LOAD 1 kΩ OUT→REF.
 *   POT       V1 · the 2 kΩ linear track as two legs, P_UP TOP→OUT and P_LO OUT→REF, split at
 *             the wiper (lower leg = taperFraction × 2 kΩ); a leg of 0 Ω (POT 0 % or 100 %) is a
 *             wire, since a resistor is always above 0 Ω · LOAD: R_LOAD OUT→REF.
 * POWER OFF holds the source at 0 V: every voltage 0 V, every current 0 mA.
 *
 * CIRCUIT and LOAD change the circuit (locked while POWER is ON). LOAD is also locked with
 * SERIES and PARALLEL (no OUT): its lock reason is the lesson's own e04_load_locked caption,
 * and `settle04` returns LOAD to NONE when SERIES or PARALLEL is picked, so the dock never
 * shows a load that is not in the drawing. POT is a slider in percent (0 to 100, 5 % steps),
 * locked unless CIRCUIT is POT; it works with POWER ON.
 *
 * THE DRAWING (pass 2): a schematic-kit Sheet per layout (`scene.sheet`, `sheet04`), drawn from the
 * same settings: V1 on the left, + up; SERIES and DIVIDER put R1 on the top wire and R2 standing
 * down to the return; PARALLEL stands R1 on the LEFT and R2 on the RIGHT (the readouts I LEFT and
 * I RIGHT); POT draws the 2 kΩ track standing between the top wire (its 10 V end) and the return
 * (its 0 V REF end), the wiper arrow at POT %. The load (named LOAD) stands from OUT to the return.
 * Current arrows carry the engine's values. toCircuit(sheet, sheetValues, '') solves to the
 * model's own numbers (tested).
 */
import type { BezelItem } from '../../rack/rackTypes';
import type { BenchValues, DockControl } from '../bench/benchTypes.ts';
import { isPowered, num, pick } from '../bench/benchTypes.ts';
import { equivalentResistance, netDifference, solveDc } from '../engine/network.ts';
import type { Circuit, Part } from '../engine/network.ts';
import { taperFraction } from '../engine/loading.ts';
import { NO_READING, fmtAmps, fmtOhms, fmtVolts, sig } from '../engine/fmt.ts';
import { LESSON_04 } from '../data/lesson04.ts';
import { junctions, type ElectricalValues, type Sheet, type SheetArrow, type SheetPart, type SheetTag, type SheetWire } from '../art/schematic/sheet.ts';

/* ── settings ─────────────────────────────────────────────────────────────── */

export type Layout04 = 'series' | 'parallel' | 'divider' | 'pot';

export const START_04: BenchValues = { circuit: 'divider', load: 'none', pot: 50, power: 'off' };

const stateCaption = (id: string): string => {
  const ia = LESSON_04.interaction;
  return ia.kind === 'simulator' ? (ia.states.find((s) => s.id === id)?.caption ?? '') : '';
};

/** LOAD's lock reason with SERIES and PARALLEL: the lesson's own words (state e04_load_locked). */
export const LOAD_LOCK_04 = stateCaption('e04_load_locked');
export const POT_LOCK_04 = 'POT moves the potentiometer’s wiper, and only the POT circuit has one. Set POWER to OFF, then pick POT under CIRCUIT.';

const layoutOf = (v: BenchValues): Layout04 => {
  const c = pick(v, 'circuit');
  return c === 'series' || c === 'parallel' || c === 'pot' ? c : 'divider';
};
const hasOut = (l: Layout04): boolean => l === 'divider' || l === 'pot';

/** The POT value snapped to the lane's 5 % steps (a slider can hand over 35.00000000000001). */
export function snapPot(x: number): number {
  if (!Number.isFinite(x)) return 50;
  return Math.min(100, Math.max(0, Math.round(x / 5) * 5));
}

export const CONTROLS_04: readonly DockControl[] = [
  {
    id: 'circuit',
    kind: 'keys',
    circuit: true,
    options: [
      { id: 'series', label: 'SERIES' },
      { id: 'parallel', label: 'PARALLEL' },
      { id: 'divider', label: 'DIVIDER' },
      { id: 'pot', label: 'POT' },
    ],
  },
  {
    id: 'load',
    kind: 'keys',
    circuit: true,
    lockedWhen: (v) => (hasOut(layoutOf(v)) ? null : LOAD_LOCK_04),
    options: [
      { id: 'none', label: 'NONE' },
      { id: 'r_1k', label: '1 kΩ' },
    ],
  },
  {
    id: 'pot',
    kind: 'slider',
    min: 0,
    max: 100,
    steps: 21,
    lockedWhen: (v) => (layoutOf(v) === 'pot' ? null : POT_LOCK_04),
    format: (x) => `${sig(snapPot(x))} %`,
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

/** SERIES and PARALLEL have no OUT: LOAD returns to NONE. POT snaps to its 5 % steps. */
export function settle04(next: BenchValues, changed: string): BenchValues {
  if (changed === 'circuit' && !hasOut(layoutOf(next)) && pick(next, 'load') !== 'none') return { ...next, load: 'none' };
  if (changed === 'pot') {
    const x = snapPot(num(next, 'pot'));
    if (x !== next.pot) return { ...next, pot: x };
  }
  return next;
}

/** Panels the lesson's tour and walkthrough point at (`ew.04.<local>`). */
export const ANCHORS_04: readonly string[] = ['drawing'];

/* ── the bench's values ───────────────────────────────────────────────────── */

export const SOURCE_VOLTS_04 = 10;
export const RESISTOR_OHMS_04 = 1000;
export const POT_OHMS_04 = 2000;

/** The circuit for one setting, as the engine solves it (see the header for the part ids). */
export function circuit04(layout: Layout04, loaded: boolean, potPct: number, powered: boolean): Circuit {
  const parts: Part[] = [{ kind: 'source', id: 'V1', plus: 'TOP', minus: 'REF', volts: powered ? SOURCE_VOLTS_04 : 0 }];
  const R = RESISTOR_OHMS_04;
  if (layout === 'series') {
    parts.push({ kind: 'resistor', id: 'R1', a: 'TOP', b: 'MID', ohms: R }, { kind: 'resistor', id: 'R2', a: 'MID', b: 'REF', ohms: R });
  } else if (layout === 'parallel') {
    parts.push(
      { kind: 'wire', id: 'W_IN', a: 'TOP', b: 'JT' },
      { kind: 'resistor', id: 'R1', a: 'JT', b: 'JB', ohms: R },
      { kind: 'resistor', id: 'R2', a: 'JT', b: 'JB', ohms: R },
      { kind: 'wire', id: 'W_RET', a: 'JB', b: 'REF' },
    );
  } else if (layout === 'divider') {
    parts.push({ kind: 'resistor', id: 'R1', a: 'TOP', b: 'OUT', ohms: R }, { kind: 'resistor', id: 'R2', a: 'OUT', b: 'REF', ohms: R });
  } else {
    const t = taperFraction('linear', snapPot(potPct) / 100);
    const lower = t.ok ? t.fraction * POT_OHMS_04 : POT_OHMS_04 / 2;
    const upper = POT_OHMS_04 - lower;
    parts.push(
      upper > 0 ? { kind: 'resistor', id: 'P_UP', a: 'TOP', b: 'OUT', ohms: upper } : { kind: 'wire', id: 'P_UP', a: 'TOP', b: 'OUT' },
      lower > 0 ? { kind: 'resistor', id: 'P_LO', a: 'OUT', b: 'REF', ohms: lower } : { kind: 'wire', id: 'P_LO', a: 'OUT', b: 'REF' },
    );
  }
  if (loaded && hasOut(layout)) parts.push({ kind: 'resistor', id: 'R_LOAD', a: 'OUT', b: 'REF', ohms: R });
  return { parts, reference: 'REF' };
}

/* ── the scene ────────────────────────────────────────────────────────────── */

/** Conventional current on a part, with its value as the readout prints it. For V1 'a_to_b' = out of +. */
export type Arrow04 = { part: string; label: string; dir: 'a_to_b' | 'b_to_a' };

export type Scene04 = {
  layout: Layout04;
  powered: boolean;
  loadConnected: boolean;
  /** The circuit the engine solved; the schematic is drawn from it. */
  circuit: Circuit;
  /** Value labels beside parts: V1 "10 V", R1 / R2 / R_LOAD "1 kΩ". */
  labels: { part: string; text: string }[];
  /** POT only: the one 2 kΩ track drawn with its wiper arrow at `percent` (0 = the 0 V REF end); P_UP / P_LO are its two legs. */
  pot: { trackText: string; percent: number; percentText: string; upperText: string; lowerText: string } | null;
  /** The point the OUT / MID readout measures, with its tag on the drawing (null = no tag: the series midpoint). */
  out: { net: 'MID' | 'OUT'; tag: 'OUT' | null; text: string } | null;
  /** The resistance the source sees (printed by the source). */
  totalText: string;
  /** With a load: the lower leg and the load together, as one resistance ("500 Ω"). */
  lowerLegText: string | null;
  /** With a load and POWER ON: the same circuit with LOAD NONE, for the drawing's comparison note. */
  compare: { label: 'LOAD NONE'; outText: string; ampsText: string } | null;
  /** Only with POWER ON. */
  arrows: Arrow04[];
  /** Nets drawn with a junction dot (three or more conductors meet; the 0 V REF mark counts as one). */
  junctions: string[];
  /** The drawing (schematic kit) and the values its parts solve with. */
  sheet: Sheet;
  sheetValues: ElectricalValues;
};

/** The bezel cells' widths (BezelItem.flex): every value whole at 338 and 353 wide (test/electronicsBenchAPass2). */
/** The schematic's least panel height (px at text scale 1): the TRUE least height at 338 wide, clean at every height up to 300 at 338 and 353 (EW width ruling 2026-12-15; test/electronicsBenchAPass2 proves it, and that one less clashes). */
export const SHEET_MIN_H_04 = 143;

export const BEZEL_FLEX_04 = { first: 1.1, rest: 0.97 } as const;

export type Model04 = { states: string[]; refused?: boolean; bezel: BezelItem[]; summary: string; keyHere?: boolean[]; scene: Scene04 };

/* ── helpers ──────────────────────────────────────────────────────────────── */

const UNIT_WORDS: Readonly<Record<string, string>> = { mA: 'milliamps', A: 'amps', V: 'volts', mV: 'millivolts', Ω: 'ohms', kΩ: 'kilohms', '%': 'percent' };
function spoken(v: string): string {
  if (v === NO_READING) return 'no reading';
  const parts = v.replace('−', 'minus ').split(' ');
  return parts.map((t, i) => (UNIT_WORDS[t] ? (parts[i - 1] === '1' ? UNIT_WORDS[t]!.replace(/s$/, '') : UNIT_WORDS[t]) : t)).join(' ');
}

const diff = (c: Circuit, a: string, b: string): number => {
  const d = netDifference(c, a, b);
  return d.ok && d.connected ? d.volts : Number.NaN;
};
const eqText = (c: Circuit, a: string, b: string): string => {
  const e = equivalentResistance(c, a, b);
  return e.ok ? (e.open ? NO_READING : fmtOhms(e.ohms)) : NO_READING;
};

/** What a sheet needs from the model: the arrows' values by the engine's part id, the OUT / MID / top voltage, the comparison note. */
type SheetInput04 = {
  layout: Layout04;
  loaded: boolean;
  powered: boolean;
  pot: number;
  amps: Readonly<Record<string, string>>;
  outText: string | null;
  topText: string;
  compareText: string | null;
  sourceText: string;
  ohmsText: string;
  trackText: string;
};

const P = (x: number, y: number) => ({ x, y });

/**
 * THE SCHEMATIC for one layout (grid units, y down). V1 at (2, 3): + (2, 2), − (2, 4). The return runs along
 * y 5 to V1's − terminal, with REF on it. Arrows (POWER ON only) carry the engine's currents.
 */
export function sheet04(q: SheetInput04): Sheet {
  const parts: SheetPart[] = [{ id: 'v1', kind: 'source_dc', at: P(2, 3), name: 'V1', value: q.sourceText, look: q.powered ? 'normal' : 'off' }];
  const wires: SheetWire[] = [];
  const tags: SheetTag[] = [];
  const arrows: SheetArrow[] = [];
  const on = q.powered;
  const live = on ? ('live' as const) : ('normal' as const);
  const arrow = (wire: string, id: string, labeled = true) => {
    if (on && q.amps[id]) arrows.push(labeled ? { wire, dir: 1, label: q.amps[id]! } : { wire, dir: 1 });
  };
  let cols = 11;
  if (q.layout === 'series') {
    parts.push(
      { id: 'r1', kind: 'resistor', at: P(5, 1), name: 'R1', value: q.ohmsText },
      { id: 'r2', kind: 'resistor', at: P(8, 3), rot: 90, name: 'R2', value: q.ohmsText },
      { id: 'ref', kind: 'reference', at: P(5, 6) },
    );
    wires.push(
      { id: 'w_top', net: 'TOP', look: live, pts: [P(2, 2), P(2, 1), P(4, 1)] },
      { id: 'w_mid', net: 'MID', look: live, pts: [P(6, 1), P(8, 1), P(8, 2)] },
      { id: 'w_bot', net: 'REF', look: live, pts: [P(8, 4), P(8, 5), P(2, 5), P(2, 4)] },
    );
    if (q.outText) tags.push({ at: P(7, 1), text: q.outText, kind: 'volts', side: 'above' });
    arrow('w_top', 'V1');
  } else if (q.layout === 'parallel') {
    parts.push(
      { id: 'r1', kind: 'resistor', at: P(6, 3), rot: 90, name: 'R1', value: q.ohmsText },
      { id: 'r2', kind: 'resistor', at: P(9, 3), rot: 90, name: 'R2', value: q.ohmsText },
      { id: 'ref', kind: 'reference', at: P(4, 6) },
    );
    wires.push(
      { id: 'w_in', net: 'TOP', look: live, pts: [P(2, 2), P(2, 1), P(6, 1)] },
      { id: 'w_jt', net: 'TOP', look: live, pts: [P(6, 1), P(9, 1), P(9, 2)] },
      { id: 'w_r1t', net: 'TOP', look: live, pts: [P(6, 1), P(6, 2)] },
      { id: 'w_r1b', net: 'REF', look: live, pts: [P(6, 4), P(6, 5)] },
      { id: 'w_bot', net: 'REF', look: live, pts: [P(9, 4), P(9, 5), P(2, 5), P(2, 4)] },
    );
    tags.push({ at: P(4, 1), text: q.topText, kind: 'volts', side: 'above' });
    arrow('w_in', 'V1');
    arrow('w_r1t', 'R1');
    arrow('w_jt', 'R2');
  } else if (q.layout === 'divider') {
    cols = 18;
    parts.push(
      { id: 'r1', kind: 'resistor', at: P(5, 1), name: 'R1', value: q.ohmsText },
      { id: 'r2', kind: 'resistor', at: P(8, 3), rot: 90, name: 'R2', value: q.ohmsText },
      { id: 'out', kind: 'terminal', at: P(17, 1), name: 'OUT' },
      { id: 'ref', kind: 'reference', at: P(5, 6) },
    );
    wires.push(
      { id: 'w_top', net: 'TOP', look: live, pts: [P(2, 2), P(2, 1), P(4, 1)] },
      { id: 'w_mid', net: 'OUT', look: live, pts: [P(6, 1), P(17, 1)] },
      { id: 'w_r2', net: 'OUT', look: live, pts: [P(8, 1), P(8, 2)] },
    );
    if (q.loaded) {
      // the load four steps right of R2, so R2's current label fits between them on a 338 wide panel
      parts.push({ id: 'rl', kind: 'resistor', at: P(12, 3), rot: 90, name: 'LOAD', value: q.ohmsText });
      wires.push(
        { id: 'w_rl', net: 'OUT', look: live, pts: [P(12, 1), P(12, 2)] },
        { id: 'w_bot', net: 'REF', look: live, pts: [P(2, 4), P(2, 5), P(12, 5), P(12, 4)] },
        { id: 'w_r2b', net: 'REF', look: live, pts: [P(8, 4), P(8, 5)] },
      );
    } else wires.push({ id: 'w_bot', net: 'REF', look: live, pts: [P(2, 4), P(2, 5), P(8, 5), P(8, 4)] });
    if (q.outText) tags.push({ at: P(10, 1), text: q.outText, kind: 'volts', side: 'above' });
    // the LOAD NONE comparison sits above the wire to OUT, beside OUT's voltage and clear of the load's arrow
    if (q.compareText) tags.push({ at: P(13.6, 1), text: q.compareText, kind: 'note', side: 'above' });
    arrow('w_top', 'V1');
    if (q.loaded) {
      arrow('w_r2', 'R2');
      arrow('w_rl', 'R_LOAD');
    }
  } else {
    cols = 17;
    parts.push(
      // turned 270°: end a (0 % of the track) at the bottom, end b at the top, the wiper on the right
      { id: 'pot', kind: 'pot', at: P(6, 3), rot: 270, name: 'POT', value: q.trackText, wiper: q.pot / 100 },
      { id: 'out', kind: 'terminal', at: P(16, 3), name: 'OUT' },
      { id: 'ref', kind: 'reference', at: P(4, 6) },
    );
    wires.push(
      { id: 'w_top', net: 'TOP', look: live, pts: [P(2, 2), P(2, 1), P(6, 1), P(6, 2)] },
      { id: 'w_wip', net: 'OUT', look: live, pts: [P(7, 3), P(10, 3)] },
      { id: 'w_out', net: 'OUT', look: live, pts: [P(10, 3), P(16, 3)] },
      { id: 'w_bot', net: 'REF', look: live, pts: [P(6, 4), P(6, 5), P(2, 5), P(2, 4)] },
    );
    if (q.loaded) {
      parts.push({ id: 'rl', kind: 'resistor', at: P(10, 4), rot: 90, name: 'LOAD', value: q.ohmsText });
      wires.push({ id: 'w_rlb', net: 'REF', look: live, pts: [P(10, 5), P(6, 5)] });
    }
    // OUT's voltage under the wire, the LOAD NONE comparison over it, both clear of the OUT terminal and the load
    if (q.outText) tags.push({ at: P(12, 3), text: q.outText, kind: 'volts', side: 'below' });
    if (q.compareText) tags.push({ at: P(12.4, 3), text: q.compareText, kind: 'note', side: 'above' });
    arrow('w_top', 'V1');
    if (q.loaded) arrow('w_wip', 'R_LOAD');
  }
  return { cols, rows: 7, parts, wires, tags, arrows };
}

/** The values the sheet's parts solve with (the same as `circuit04`). */
export function sheetValues04(layout: Layout04, loaded: boolean, powered: boolean): ElectricalValues {
  const R = { ohms: RESISTOR_OHMS_04 };
  const out: Record<string, { ohms?: number; volts?: number }> = { v1: { volts: powered ? SOURCE_VOLTS_04 : 0 } };
  if (layout === 'pot') out.pot = { ohms: POT_OHMS_04 };
  else {
    out.r1 = R;
    out.r2 = R;
  }
  if (loaded) out.rl = R;
  return out;
}

/* ── the model ────────────────────────────────────────────────────────────── */

export function model04(v: BenchValues): Model04 {
  const layout = layoutOf(v);
  const powered = isPowered(v);
  const loaded = hasOut(layout) && pick(v, 'load') === 'r_1k';
  const pot = snapPot(num(v, 'pot'));
  const c = circuit04(layout, loaded, pot, powered);
  const sol = solveDc(c);
  const cur = (id: string): number => (sol.ok ? (sol.current[id] ?? 0) : Number.NaN);
  const at = (net: string): number => (sol.ok ? (sol.volts[net] ?? Number.NaN) : Number.NaN);

  const iTxt = fmtAmps(cur('V1'));
  const bezel: BezelItem[] = [{ k: 'I', v: iTxt, vA11y: `${spoken(iTxt)} from the source` }];
  if (layout === 'parallel') {
    const l = fmtAmps(cur('R1'));
    const r = fmtAmps(cur('R2'));
    const vv = fmtVolts(diff(c, 'JT', 'JB'));
    bezel.push(
      { k: 'I LEFT', v: l, vA11y: `${spoken(l)} through the left resistor` },
      { k: 'I RIGHT', v: r, vA11y: `${spoken(r)} through the right resistor` },
      { k: 'V', v: vv, vA11y: `${spoken(vv)} across each resistor` },
    );
  } else {
    const outNet = layout === 'series' ? 'MID' : 'OUT';
    const o = fmtVolts(at(outNet));
    const up = fmtVolts(diff(c, 'TOP', outNet));
    const lo = fmtVolts(diff(c, outNet, 'REF'));
    const what = layout === 'pot' ? 'part of the track' : 'resistor';
    bezel.push(
      { k: layout === 'series' ? 'MID' : 'OUT', v: o, vA11y: `${layout === 'series' ? 'the midpoint' : 'OUT'} reads ${spoken(o)} measured from 0 V REF` },
      { k: 'V UPPER', kNarrow: 'V UP', v: up, vA11y: `${spoken(up)} across the upper ${what}` },
      { k: 'V LOWER', kNarrow: 'V LOW', v: lo, vA11y: `${spoken(lo)} across the lower ${what}` },
    );
  }
  // I gets the room "6.667 mA" needs on a 338 wide panel (EW width ruling 2026-12-15); the three 7-character
  // voltages share the rest
  bezel.forEach((b, i) => (b.flex = i === 0 ? BEZEL_FLEX_04.first : BEZEL_FLEX_04.rest));

  // ── states
  let states: string[];
  if (!powered) states = ['e04_off'];
  else if (layout === 'series') states = ['e04_series'];
  else if (layout === 'parallel') states = ['e04_parallel'];
  else if (layout === 'divider') states = [loaded ? 'e04_divider_loaded' : 'e04_divider'];
  else states = [loaded ? 'e04_pot_loaded' : 'e04_pot'];
  if (!hasOut(layout)) states.push('e04_load_locked');

  // ── scene
  const R = fmtOhms(RESISTOR_OHMS_04);
  const labels: Scene04['labels'] = [{ part: 'V1', text: fmtVolts(SOURCE_VOLTS_04) }];
  if (layout !== 'pot') labels.push({ part: 'R1', text: R }, { part: 'R2', text: R });
  if (loaded) labels.push({ part: 'R_LOAD', text: R });

  const leg = (id: string): string => {
    const p = c.parts.find((x) => x.id === id);
    return p && p.kind === 'resistor' ? fmtOhms(p.ohms) : fmtOhms(0);
  };
  const lowerId = layout === 'pot' ? 'P_LO' : 'R2';
  const lowerLegText = loaded
    ? eqText({ parts: c.parts.filter((p) => p.id === lowerId || p.id === 'R_LOAD'), reference: 'REF' }, 'OUT', 'REF')
    : null;
  let compare: Scene04['compare'] = null;
  if (loaded && powered) {
    const bare = circuit04(layout, false, pot, powered);
    const s0 = solveDc(bare);
    if (s0.ok) compare = { label: 'LOAD NONE', outText: fmtVolts(s0.volts.OUT ?? Number.NaN), ampsText: fmtAmps(s0.current.V1 ?? Number.NaN) };
  }
  const arrows: Arrow04[] =
    powered && sol.ok
      ? c.parts
          .filter((p) => Math.abs(sol.current[p.id] ?? 0) > 0)
          .map((p) => ({ part: p.id, label: fmtAmps(Math.abs(sol.current[p.id]!)), dir: sol.current[p.id]! >= 0 ? 'a_to_b' : 'b_to_a' }))
      : [];
  const junctionNets = layout === 'series' ? ['REF'] : layout === 'parallel' ? ['JT', 'JB', 'REF'] : layout === 'divider' || loaded ? ['OUT', 'REF'] : ['REF'];
  const ampsBy: Record<string, string> = Object.fromEntries(arrows.map((a) => [a.part, a.label]));
  const outNow = layout === 'parallel' ? null : bezel[1]!.v;
  const sheet = sheet04({
    layout,
    loaded,
    powered,
    pot,
    amps: ampsBy,
    outText: outNow,
    topText: fmtVolts(at('TOP')),
    compareText: compare ? `${compare.label}: ${compare.outText}` : null,
    sourceText: fmtVolts(SOURCE_VOLTS_04),
    ohmsText: fmtOhms(RESISTOR_OHMS_04),
    trackText: fmtOhms(POT_OHMS_04),
  });

  const scene: Scene04 = {
    layout,
    powered,
    loadConnected: loaded,
    circuit: c,
    labels,
    pot:
      layout === 'pot'
        ? { trackText: fmtOhms(POT_OHMS_04), percent: pot, percentText: `${sig(pot)} %`, upperText: leg('P_UP'), lowerText: leg('P_LO') }
        : null,
    out: layout === 'parallel' ? null : layout === 'series' ? { net: 'MID', tag: null, text: bezel[1]!.v } : { net: 'OUT', tag: 'OUT', text: bezel[1]!.v },
    totalText: eqText(c, 'TOP', 'REF'),
    lowerLegText,
    compare,
    arrows,
    junctions: junctionNets,
    sheet,
    sheetValues: sheetValues04(layout, loaded, powered),
  };

  // KEY lines (lesson04 figure.key order): ± terminals, zigzag, potentiometer, OUT, LOAD, 0 V REF, dot, arrow, the
  // voltage on a wire (every layout prints one), the LOAD NONE note (with a load and POWER ON).
  const keyHere = [true, layout !== 'pot' || loaded, layout === 'pot', hasOut(layout), loaded, true, junctions(sheet).length > 0, arrows.length > 0, (sheet.tags ?? []).some((t) => t.kind === 'volts'), compare !== null];

  const src = labels[0]!.text;
  const loadClause = loaded ? `, and a ${R} load from OUT to 0 V REF` : hasOut(layout) ? ', with LOAD NONE' : '';
  const first =
    layout === 'series'
      ? `Series: a ${src} source and two ${R} resistors one after the other in one loop.`
      : layout === 'parallel'
        ? `Parallel: a ${src} source with two ${R} resistors, each joined straight across the source.`
        : layout === 'divider'
          ? `Divider: a ${src} source and two ${R} resistors in series, with OUT taken from the point between them${loadClause}.`
          : `Potentiometer: a ${scene.pot!.trackText} potentiometer across a ${src} source, with OUT taken from its wiper at POT ${scene.pot!.percentText}${loadClause}.`;
  const reads = bezel
    .slice(1)
    .map((b) => b.vA11y)
    .join(', ');
  const second = `POWER is ${powered ? 'ON' : 'OFF'}: the source gives ${iTxt}. The other readouts: ${reads}.`;
  return { states, bezel, summary: `${first} ${second}`, keyHere, scene };
}
