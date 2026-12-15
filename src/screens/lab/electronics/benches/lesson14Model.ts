/**
 * Electronics Workbench Lab — Lesson 14 bench, the PURE half ("Op-amps,
 * feedback and gain", data/lesson14.ts). Settings → the lesson's states, the
 * readouts, the spoken summary and a plain-data SCENE for the drawing half.
 *
 * Every number comes from engine/opamp.ts (opampOutput, outputWave,
 * inputSwing) and is printed with engine/fmt.ts. Node-loadable, pure.
 *
 * Circuits (CIRCUIT, a circuit change: locked while POWER is ON):
 *   NON-INVERTING  dual ±5 V, R1 10 kΩ from the − input to REF, G = 1 + RF ÷ 10 kΩ.
 *   INVERTING      dual ±5 V, input through R1 10 kΩ to the − input, + input
 *                  on REF (0 V), G = −RF ÷ 10 kΩ.
 *   SINGLE SUPPLY  one 5 V rail (0 V and +5 V), MID 2.5 V made inside the
 *                  circuit, non-inverting about MID; output limits 1 V and
 *                  4 V. Every voltage is still measured from the 0 V rail.
 * INPUT 3 V with SINGLE SUPPLY is the refusal state e14_single_refused at any
 * POWER (the input would swing −500 mV…5.5 V, past both rails): selectable,
 * shown with its alert, every readout NO_READING.
 * FEEDBACK: OPEN (a fault) is allowed at any POWER; going back to CONNECTED is
 * a repair, refused while POWER is ON. The contract has no per-option lock, so
 * the whole FEEDBACK key is locked (`lockedWhen`) while POWER is ON and
 * FEEDBACK is OPEN, with that reason; with FEEDBACK CONNECTED the key is free.
 * A circuit change with POWER ON has no state: the dock's locks say why.
 */
import type { BezelItem } from '../../rack/rackTypes';
import { isPowered, pick, type BenchValues, type DockControl } from '../bench/benchTypes.ts';
import { inputSwing, opampOutput, outputWave, type OpParams } from '../engine/opamp.ts';
import { fmtOhms, fmtRatio, fmtVolts, NO_READING } from '../engine/fmt.ts';
import { say } from './lesson13Model.ts';
import type { Sheet, SheetPart, SheetTag, SheetWire } from '../art/schematic/sheet.ts';
import { linAxis, timeAxis, type AxisSpec, type Ink } from '../art/panels/geometry.ts';

export const START_14: BenchValues = { power: 'off', circuit: 'non_inverting', rf: '10k', input: '500_mv', feedback: 'connected' };

export const FEEDBACK_REPAIR_LOCK = 'POWER is ON. Reconnecting FEEDBACK is a repair: set POWER to OFF before you set FEEDBACK to CONNECTED.';

export const CONTROLS_14: readonly DockControl[] = [
  { id: 'power', kind: 'keys', options: [{ id: 'off', label: 'OFF' }, { id: 'on', label: 'ON' }] },
  {
    id: 'circuit',
    kind: 'keys',
    circuit: true,
    options: [
      { id: 'non_inverting', label: 'NON-INVERTING' },
      { id: 'inverting', label: 'INVERTING' },
      { id: 'single_supply', label: 'SINGLE SUPPLY' },
    ],
  },
  {
    id: 'rf',
    kind: 'keys',
    circuit: true,
    options: [
      { id: '10k', label: '10 kΩ' },
      { id: '20k', label: '20 kΩ' },
      { id: '30k', label: '30 kΩ' },
    ],
  },
  {
    id: 'input',
    kind: 'keys',
    options: [
      { id: '500_mv', label: '500 mV' },
      { id: '3_v', label: '3 V' },
    ],
  },
  {
    id: 'feedback',
    kind: 'keys',
    options: [
      { id: 'connected', label: 'CONNECTED' },
      { id: 'open', label: 'OPEN' },
    ],
    lockedWhen: (v) => (isPowered(v) && pick(v, 'feedback') === 'open' ? FEEDBACK_REPAIR_LOCK : null),
  },
];

export const ANCHORS_14: readonly string[] = ['drawing'];

/* ── settings → engine inputs (the lesson's values) ───────────────────── */
const R1_OHMS = 10_000;
const RF_OHMS: Readonly<Record<string, number>> = { '10k': 10_000, '20k': 20_000, '30k': 30_000 };
const INPUT_PEAK_V: Readonly<Record<string, number>> = { '500_mv': 0.5, '3_v': 3 };
const WAVE_FREQ_HZ = 1000;
const WAVE_END_S = 0.002;
const WAVE_N = 401;

export function params14(v: BenchValues): OpParams {
  const circuit = pick(v, 'circuit');
  const rf = RF_OHMS[pick(v, 'rf')] ?? 10_000;
  const inputPeak = INPUT_PEAK_V[pick(v, 'input')] ?? 0.5;
  const fault = pick(v, 'feedback') === 'open' ? 'feedback_open' : 'none';
  if (circuit === 'inverting') return { config: 'inverting', rf, rin: R1_OHMS, inputPeak, supply: 'dual', fault };
  return { config: 'non_inverting', rf, rg: R1_OHMS, inputPeak, supply: circuit === 'single_supply' ? 'single' : 'dual', fault };
}

/* ── the scene ─────────────────────────────────────────────────────────── */
export type Scene14Line = { volts: number; label: string };
export type Scene14Scope = {
  /** Seconds, and volts on the scope's own axis (0 V at the flags; center line = REF 0 V, or MID 2.5 V in SINGLE SUPPLY). */
  t: readonly number[];
  /** IN: what reaches the op-amp's input (rides on 2.5 V in SINGLE SUPPLY). */
  input: readonly number[];
  /** Dashed: the output the gain asks for; null with FEEDBACK OPEN (no gain is set). */
  demand: readonly number[] | null;
  /** OUT: the output the model gives. */
  output: readonly number[];
  tEndS: number;
  vMin: number;
  vMax: number;
  voltsPerDiv: number;
  /** The center line: 0 V, or MID 2.5 V in SINGLE SUPPLY. */
  center: Scene14Line;
  /** The limit lines (±4 V, or 1 V and 4 V). */
  limits: readonly Scene14Line[];
  /** Words printed beside the traces. */
  labels: { inPeak: string; demandHigh: string | null; demandLow: string | null; outHigh: string; outLow: string };
  clipping: boolean;
  /** FEEDBACK OPEN: OUT sits at a limit and flips as IN crosses the center line. */
  atLimit: boolean;
  inverted: boolean;
};
export type Scene14Refusal = {
  railLow: string;
  railHigh: string;
  /** Where INPUT 3 V would swing on the 2.5 V reference (past both rails). */
  asked: { inputLabel: string; low: string; high: string };
  /** Where INPUT 500 mV swings (inside the rails). */
  fits: { inputLabel: string; low: string; high: string };
};
export type Scene14 = {
  powered: boolean;
  circuit: 'non_inverting' | 'inverting' | 'single_supply';
  supply: 'dual' | 'single';
  refused: boolean;
  /** Rail labels on the op-amp: "+5 V" and "−5 V" (dual), "+5 V" only (single). */
  rails: { plusLabel: string; minusLabel: string | null };
  /** Where the generator connects: the + input (NON-INVERTING, SINGLE SUPPLY), or through R1 to the − input (INVERTING). */
  inputAt: 'plus' | 'minus_through_r1';
  rf: { label: 'RF'; valueLabel: string };
  r1: { label: 'R1'; valueLabel: string };
  reference: { label: 'REF'; voltsLabel: string };
  feedback: 'connected' | 'open';
  /** The gain the resistors set, as the readout prints it, or null when refused. */
  gainLabel: string | null;
  /** The schematic (art/schematic), drawn as it is. */
  sheet: Sheet;
  /** The scope; null when the bench refuses the setup (the refusal drawing shows instead). */
  scope: Scene14Scope | null;
  refusal: Scene14Refusal | null;
  /** The scope as the panel draws it (art/panels ScopePanel), or null when refused. */
  scopePanel: ScopePanel14 | null;
  /** When refused: the graph of where the input would swing (art/panels GraphPanel), else null. */
  refusalGraph: Graph14 | null;
};
/** A ScopePanel's content: 1 to 3 traces, the time base, a caption. */
export type ScopePanel14 = {
  traces: readonly { id: string; label: string; samples: readonly number[]; voltsPerDiv: number; zeroDiv: number; ink: Ink; dashed?: boolean }[];
  timePerDiv: number;
  caption?: string;
};
/** A GraphPanel's content: its axes, its 1 to 3 curves, a title. */
export type Graph14 = {
  x: AxisSpec;
  y: AxisSpec;
  curves: readonly { id: string; label: string; points: readonly { x: number; y: number }[]; ink: Ink; dashed?: boolean }[];
  title?: string;
};

/**
 * The scope as drawn: CH1 IN (ink a), CH2 ASKS dashed (ink b: the output the gain asks for), CH3 OUT (ink c), in
 * that order so OUT lies on top of the dashed trace where they agree. Each wave's last point (t = 2 ms) is dropped:
 * the panel spreads its samples evenly over the 10 divisions. 0 V sits at the screen's center (dual), or 2.5
 * divisions below it (SINGLE SUPPLY: the screen's center line is MID 2.5 V). With FEEDBACK OPEN there is no
 * dashed trace. An ask past the glass (12 V peak at a gain of 4) runs flat along the edge, and the panel itself
 * says that channel is off screen; the ASKS PK readout carries the number.
 */
function scopePanel14(sc: Scene14Scope, single: boolean, refL: string): ScopePanel14 {
  const zeroDiv = -(sc.vMin + sc.vMax) / 2 / sc.voltsPerDiv;
  const tr = (id: string, label: string, samples: readonly number[], ink: Ink, dashed?: boolean) => ({
    id,
    label,
    samples: samples.slice(0, -1),
    voltsPerDiv: sc.voltsPerDiv,
    zeroDiv,
    ink,
    ...(dashed ? { dashed } : null),
  });
  const traces = [tr('in', 'CH1 IN', sc.input, 'a'), ...(sc.demand ? [tr('asks', 'CH2 ASKS', sc.demand, 'b', true)] : []), tr('out', 'CH3 OUT', sc.output, 'c')];
  return { traces, timePerDiv: sc.tEndS / 10, ...(single ? { caption: `Center line: MID ${refL}` } : null) };
}

/**
 * The refusal graph (SINGLE SUPPLY with INPUT 3 V): two cycles of the input riding on the 2.5 V reference, against
 * the rails. INPUT 500 mV solid and INPUT 3 V dashed (ink a: both are the input; dashed = what was asked, refused),
 * and the RAILS at 0 V and 5 V as one curve in ink b (two straight lines; the turn between them lies off the plot,
 * so the panel's clipping leaves it out). The volts axis
 * runs from −1 V to 6 V so the dashed wave's −500 mV and 5.5 V both show past the rails.
 */
const REFUSAL_X = timeAxis(0, 0.002, [0, 0.0005, 0.001, 0.0015, 0.002], 'ms');
const REFUSAL_Y = linAxis(-1, 6, [0, 1, 2, 3, 4, 5], 'VOLTAGE (V)');
export function refusalGraph14(t: readonly number[], asked: readonly number[], fits: readonly number[], labels: { asked: string; fits: string; low: number; high: number; rails: string }): Graph14 {
  const end = t[t.length - 1];
  return {
    x: REFUSAL_X,
    y: REFUSAL_Y,
    curves: [
      { id: 'fits', label: `INPUT ${labels.fits}`, points: t.map((x, i) => ({ x, y: fits[i] })), ink: 'a' },
      { id: 'asked', label: `INPUT ${labels.asked}`, points: t.map((x, i) => ({ x, y: asked[i] })), ink: 'a', dashed: true },
      {
        id: 'rails',
        label: labels.rails,
        // the 0 V line, then a detour wholly right of the plot (the panel clips it away, which breaks the line),
        // then the 5 V line back: two straight rails from one curve, its end label at the 5 V rail
        points: [
          { x: 0, y: labels.low },
          { x: end, y: labels.low },
          { x: 2 * end, y: labels.low },
          { x: 2 * end, y: labels.high },
          { x: end, y: labels.high },
          { x: 0, y: labels.high },
        ],
        ink: 'b',
      },
    ],
  };
}

/* ── the schematic (grid units; pins from art/schematic/sheet.ts PINS) ─────
 * One op-amp U at (10, 3), + input on top: + (8, 2), − (8, 4), output (12, 3), rails (10, 2) and (10, 4) wired up
 * and down to their terminals. The output runs right to the OUT terminal; the feedback wire leaves it at (13, 3),
 * comes down and back left through RF on the row y 7 (clear of the − rail's terminal) to the − input's node. R1 sits at the − input:
 *   NON-INVERTING  the IN terminal feeds the + input along the top row; R1 runs from the − node to REF (left of
 *     the op-amp).
 *   INVERTING  the IN terminal feeds R1 into the − node; the + input's short wire ends on REF.
 *   SINGLE SUPPLY  (FX5) the rails read +5 V and 0 V, and every voltage is measured from the 0 V rail. IN feeds the
 *     coupling capacitor C, then the + input; RB holds the + input at MID 2.5 V (the point the circuit makes halfway
 *     up the rail), and R1 runs from the − node down to the same MID node. No REF symbol is drawn here.
 * FEEDBACK OPEN draws the feedback wire broken (a gap with two red ticks). With the power on and the setup allowed
 * the signal's wires are live. Every REF symbol is the one reference node.
 */
export function opampSheet(s: { circuit: Scene14['circuit']; rfValue: string; r1Value: string; plusRail: string; minusRail: string; refVolts: string | null; open: boolean; live: boolean }): Sheet {
  const look = s.live ? ('live' as const) : undefined;
  const parts: SheetPart[] = [
    { id: 'u', kind: 'opamp', at: { x: 10, y: 3 } },
    { id: 'vp', kind: 'terminal', at: { x: 10, y: 1 }, name: s.plusRail },
    { id: 'vn', kind: 'terminal', at: { x: 10, y: 5 }, name: s.minusRail },
    { id: 'rf', kind: 'resistor', at: { x: 10, y: 7 }, name: 'RF', value: s.rfValue },
    { id: 'out', kind: 'terminal', at: { x: 15, y: 3 }, name: 'OUT' },
  ];
  const wires: SheetWire[] = [
    { id: 'w_vp', net: 'vpos', pts: [{ x: 10, y: 2 }, { x: 10, y: 1 }] },
    { id: 'w_vn', net: 'vneg', pts: [{ x: 10, y: 4 }, { x: 10, y: 5 }] },
    { id: 'w_out', net: 'out', pts: [{ x: 12, y: 3 }, { x: 15, y: 3 }], look },
    { id: 'w_fb', net: 'out', pts: [{ x: 13, y: 3 }, { x: 13, y: 7 }, { x: 11, y: 7 }], look: s.open ? 'broken' : look },
    { id: 'w_rf', net: 'minus', pts: [{ x: 7, y: 4 }, { x: 7, y: 7 }, { x: 9, y: 7 }], look },
  ];
  const tags: SheetTag[] = [];
  if (s.circuit === 'inverting') {
    parts.push(
      { id: 'in', kind: 'terminal', at: { x: 1, y: 4 }, name: 'IN' },
      { id: 'r1', kind: 'resistor', at: { x: 4, y: 4 }, name: 'R1', value: s.r1Value },
      { id: 'ref', kind: 'reference', at: { x: 7, y: 3 } },
    );
    wires.push(
      { id: 'w_in', net: 'in', pts: [{ x: 1, y: 4 }, { x: 3, y: 4 }], look },
      { id: 'w_n', net: 'minus', pts: [{ x: 5, y: 4 }, { x: 8, y: 4 }], look },
      { id: 'w_p', net: 'ref', pts: [{ x: 8, y: 2 }, { x: 7, y: 2 }] },
    );
  } else if (s.circuit === 'single_supply') {
    // FX5 (EX-D-006, CG-3-025): one story for SINGLE SUPPLY. Every voltage is measured from the 0 V rail. The
    // circuit makes MID, a point 2.5 V above it; the coupling capacitor C passes the generator's signal and blocks
    // its DC level, and RB holds the + input at MID, so the input rides on 2.5 V. R1 runs from the − input to MID.
    parts.push(
      { id: 'in', kind: 'terminal', at: { x: 1, y: 2 }, name: 'IN' },
      { id: 'c', kind: 'capacitor', at: { x: 3, y: 2 }, name: 'C' },
      { id: 'rb', kind: 'resistor', at: { x: 5, y: 3 }, rot: 90, name: 'RB' },
      { id: 'r1', kind: 'resistor', at: { x: 6, y: 6 }, name: 'R1', value: s.r1Value },
      { id: 'mid', kind: 'terminal', at: { x: 2, y: 6 }, name: `MID ${s.refVolts ?? ''}`.trim() },
    );
    wires.push(
      { id: 'w_in', net: 'in', pts: [{ x: 1, y: 2 }, { x: 2, y: 2 }], look },
      { id: 'w_p', net: 'plus', pts: [{ x: 4, y: 2 }, { x: 8, y: 2 }], look },
      { id: 'w_rb', net: 'mid', pts: [{ x: 5, y: 4 }, { x: 5, y: 6 }] },
      { id: 'w_mid', net: 'mid', pts: [{ x: 5, y: 6 }, { x: 2, y: 6 }] },
      { id: 'w_n', net: 'minus', pts: [{ x: 7, y: 4 }, { x: 8, y: 4 }], look },
    );
  } else {
    parts.push(
      { id: 'in', kind: 'terminal', at: { x: 1, y: 2 }, name: 'IN' },
      { id: 'r1', kind: 'resistor', at: { x: 4, y: 4 }, name: 'R1', value: s.r1Value },
      { id: 'ref', kind: 'reference', at: { x: 2, y: 5 } },
    );
    wires.push(
      { id: 'w_in', net: 'in', pts: [{ x: 1, y: 2 }, { x: 8, y: 2 }], look },
      { id: 'w_n', net: 'minus', pts: [{ x: 5, y: 4 }, { x: 8, y: 4 }], look },
      { id: 'w_r1', net: 'ref', pts: [{ x: 3, y: 4 }, { x: 2, y: 4 }] },
    );
  }
  return { cols: 16, rows: 8, parts, wires, tags };
}

export type Model14 = { states: string[]; refused?: boolean; bezel: BezelItem[]; summary: string; keyHere?: boolean[]; scene: Scene14 };

/* KEY lines: triangle, + and −, rails, RF, R1, REF, MID, C and RB, glowing wire, IN trace, dashed ASKS trace, OUT
 * trace, the scope's 0 V flags, the refusal graph. REF is drawn on the dual-rail sheets; MID, C and RB on the SINGLE
 * SUPPLY sheet (FX5, EX-D-006 / CG-3-025); the glow while the signal's wires are live (CG-3-021). */
function keyFor(k: { single: boolean; scope: boolean; asks: boolean; live: boolean }): boolean[] {
  return [true, true, true, true, true, !k.single, k.single, k.single, k.live, k.scope, k.scope && k.asks, k.scope, k.scope, !k.scope];
}

const CIRCUIT_WORDS: Readonly<Record<string, string>> = {
  non_inverting: 'NON-INVERTING',
  inverting: 'INVERTING',
  single_supply: 'SINGLE SUPPLY',
};

/** Settings → what the page shows. Total and pure. The scope panel is drawn from the scene's scope. */
export function model14(v: BenchValues): Model14 {
  const m = model14Raw(v);
  const sc = m.scene;
  return { ...m, scene: { ...sc, scopePanel: sc.scope ? scopePanel14(sc.scope, sc.supply === 'single', sc.reference.voltsLabel) : null } };
}

type Model14Raw = Omit<Model14, 'scene'> & { scene: Omit<Scene14, 'scopePanel'> };

function model14Raw(v: BenchValues): Model14Raw {
  const on = isPowered(v);
  const circuit = (['non_inverting', 'inverting', 'single_supply'].includes(pick(v, 'circuit')) ? pick(v, 'circuit') : 'non_inverting') as Scene14['circuit'];
  const p = params14(v);
  const swing = inputSwing(p.supply, p.inputPeak);
  const r = opampOutput(p);
  const w = outputWave(p, WAVE_END_S, WAVE_N, WAVE_FREQ_HZ);
  if (!swing.ok || !r.ok || !w.ok) throw new Error('lesson14Model: an engine refused a setting the dock offers');

  const single = p.supply === 'single';
  const rfL = fmtOhms(p.rf as number);
  const r1L = fmtOhms(R1_OHMS);
  const refL = fmtVolts(r.referenceVolts);
  const inL = fmtVolts(p.inputPeak);
  const gainL = fmtRatio(r.gain);
  const feedback = p.fault === 'feedback_open' ? 'open' : 'connected';
  const rails = { plusLabel: `+${fmtVolts(r.railVolts.high)}`, minusLabel: single ? null : fmtVolts(r.railVolts.low) };
  const circuitWords = `${CIRCUIT_WORDS[circuit]} with RF ${say(rfL)} and R1 ${say(r1L)}`;
  const refused = !swing.withinRails;
  const sheet = opampSheet({
    circuit,
    rfValue: rfL,
    r1Value: r1L,
    plusRail: rails.plusLabel,
    minusRail: rails.minusLabel ?? fmtVolts(r.railVolts.low),
    refVolts: single ? refL : null,
    open: p.fault === 'feedback_open',
    live: on && !refused,
  });
  const base = {
    powered: on,
    circuit,
    supply: p.supply,
    rails,
    inputAt: (circuit === 'inverting' ? 'minus_through_r1' : 'plus') as Scene14['inputAt'],
    rf: { label: 'RF' as const, valueLabel: rfL },
    r1: { label: 'R1' as const, valueLabel: r1L },
    reference: { label: 'REF' as const, voltsLabel: refL },
    feedback: feedback as Scene14['feedback'],
    sheet,
  };

  // ── refused: SINGLE SUPPLY with INPUT 3 V (any POWER) ──────────────────
  if (!swing.withinRails) {
    const fits = inputSwing(p.supply, INPUT_PEAK_V['500_mv']);
    if (!fits.ok) throw new Error('lesson14Model: inputSwing refused 500 mV');
    const wf = outputWave({ ...p, inputPeak: INPUT_PEAK_V['500_mv'] }, WAVE_END_S, WAVE_N, WAVE_FREQ_HZ);
    if (!wf.ok) throw new Error('lesson14Model: outputWave refused 500 mV');
    const railLo = fmtVolts(swing.railVolts.low);
    const railHi = fmtVolts(swing.railVolts.high);
    const askedLo = fmtVolts(swing.low);
    const askedHi = fmtVolts(swing.high);
    return {
      states: on ? ['e14_single_refused'] : ['e14_single_refused', 'e14_off'],
      refused: true,
      bezel: [
        { k: 'IN PK', v: NO_READING, vA11y: 'no reading' },
        { k: 'GAIN', v: NO_READING, vA11y: 'no reading' },
        { k: 'OUT PK', v: NO_READING, vA11y: 'no reading' },
      ],
      summary: `SINGLE SUPPLY with INPUT 3 volts peak, power ${on ? 'on' : 'off'}: the bench refused that pairing, so no reading is shown. Riding on 2.5 volts, the input would swing from ${say(askedLo)} to ${say(askedHi)}, past both ends of the 5 volt supply. With INPUT 500 millivolts it swings from ${say(fmtVolts(fits.low))} to ${say(fmtVolts(fits.high))}.`,
      keyHere: keyFor({ single: true, scope: false, asks: false, live: false }),
      scene: {
        ...base,
        refused: true,
        gainLabel: null,
        scope: null,
        refusalGraph: refusalGraph14(w.t, w.opInput, wf.opInput, {
          asked: inL,
          fits: fmtVolts(INPUT_PEAK_V['500_mv']),
          low: swing.railVolts.low,
          high: swing.railVolts.high,
          rails: `RAILS ${railLo}, ${railHi}`,
        }),
        refusal: {
          railLow: railLo,
          railHigh: railHi,
          asked: { inputLabel: inL, low: askedLo, high: askedHi },
          fits: { inputLabel: fmtVolts(INPUT_PEAK_V['500_mv']), low: fmtVolts(fits.low), high: fmtVolts(fits.high) },
        },
      },
    };
  }

  const box = single ? { vMin: -1.5, vMax: 6.5, voltsPerDiv: 1 } : { vMin: -8, vMax: 8, voltsPerDiv: 2 };
  const limits: Scene14Line[] = [
    { volts: r.outputLimits.high, label: fmtVolts(r.outputLimits.high) },
    { volts: r.outputLimits.low, label: fmtVolts(r.outputLimits.low) },
  ];
  const center = { volts: r.referenceVolts, label: refL };

  // ── power off: three flat traces at 0 V ────────────────────────────────
  if (!on) {
    const flat = w.t.map(() => 0);
    const zero = fmtVolts(0);
    // FX5 round 4 (WK2-B-14-01): with the feedback path open the resistors set no gain, so the middle cell says the
    // loop is open instead of printing the gain they would set once it is connected again.
    const open = feedback === 'open';
    return {
      // FX5 round 5 (WK3-B-14-01): the visible caption must say the loop is open, so FEEDBACK OPEN gets its own state.
      states: [open ? 'e14_off_open' : 'e14_off'],
      bezel: [
        { k: 'IN PK', v: zero, vA11y: `the input is flat at ${say(zero)}` },
        open
          ? { k: 'FEEDBACK', v: 'OPEN', vA11y: 'the feedback path is open, so the resistors set no gain' }
          : { k: 'GAIN', v: gainL, vA11y: `the resistors set a gain of ${say(gainL)}` },
        { k: 'OUT PK', v: zero, vA11y: `the output is flat at ${say(zero)}` },
      ],
      summary: `${circuitWords}, power off: every trace lies flat at 0 volts, and the circuit can be changed. ${open ? 'The feedback path is open, so the resistors set no gain until FEEDBACK is CONNECTED again.' : `The resistors set a gain of ${say(gainL)}.`}`,
      keyHere: keyFor({ single, scope: true, asks: true, live: false }),
      scene: {
        ...base,
        refused: false,
        gainLabel: gainL,
        scope: {
          t: w.t,
          input: flat,
          demand: flat,
          output: flat,
          tEndS: WAVE_END_S,
          ...box,
          center,
          limits,
          labels: { inPeak: zero, demandHigh: zero, demandLow: zero, outHigh: zero, outLow: zero },
          clipping: false,
          atLimit: false,
          inverted: r.polarity === 'inverted',
        },
        refusal: null,
        refusalGraph: null,
      },
    };
  }

  const outHiL = fmtVolts(r.outputHigh);
  const outLoL = fmtVolts(r.outputLow);

  // ── FEEDBACK OPEN: the output sits at a limit and flips at the center ──
  if (feedback === 'open') {
    const both = `${outHiL} / ${outLoL}`;
    return {
      states: ['e14_feedback_open'],
      bezel: [
        { k: 'IN PK', v: inL, vA11y: `${say(inL)} peak in` },
        { k: 'OUT', v: both, vA11y: `the output sits at ${say(outHiL)} or ${say(outLoL)}` },
        { k: 'FLIPS AT', kNarrow: 'FLIP', v: refL, vA11y: `the output flips each time the input crosses ${say(refL)}` },
      ],
      summary: `${circuitWords}, power on, FEEDBACK OPEN: with ${say(inL)} peak in, the output no longer follows the input. It sits at ${say(outHiL)} or ${say(outLoL)} and flips each time the input crosses ${say(refL)}.`,
      keyHere: keyFor({ single, scope: true, asks: false, live: true }),
      scene: {
        ...base,
        refused: false,
        gainLabel: gainL,
        scope: {
          t: w.t,
          input: w.opInput,
          demand: null,
          output: w.output,
          tEndS: WAVE_END_S,
          ...box,
          center,
          limits,
          labels: { inPeak: inL, demandHigh: null, demandLow: null, outHigh: outHiL, outLow: outLoL },
          clipping: false,
          atLimit: true,
          inverted: r.polarity === 'inverted',
        },
        refusal: null,
        refusalGraph: null,
      },
    };
  }

  // ── feedback connected, power on ──────────────────────────────────────
  const asksL = fmtVolts(Math.abs(r.demandPeak));
  const outL = fmtVolts(Math.abs(r.outputPeak));
  const inverted = r.polarity === 'inverted';
  let state: string;
  if (single) state = pick(v, 'rf') === '10k' ? 'e14_single' : 'e14_single_more';
  else if (r.clips) state = 'e14_clip';
  else if (p.inputPeak === INPUT_PEAK_V['3_v']) state = 'e14_no_clip';
  else if (circuit === 'inverting') state = pick(v, 'rf') === '20k' ? 'e14_inv_gain2' : 'e14_inv_other';
  else state = pick(v, 'rf') === '10k' ? 'e14_noninv_gain2' : 'e14_noninv_more';

  const outWords = single
    ? `the output swings from ${say(outLoL)} to ${say(outHiL)} around ${say(refL)}`
    : `the output is ${say(outL)} peak${inverted ? ', upside down' : ''}`;
  const clipWords = r.clips ? ` The gain asks for ${say(asksL)} peak, so the output runs flat at ${say(fmtVolts(r.outputLimits.high))} and ${say(fmtVolts(r.outputLimits.low))}.` : '';
  return {
    states: [state],
    bezel: [
      { k: 'IN PK', v: inL, vA11y: `${say(inL)} peak in` },
      { k: 'GAIN', v: gainL, vA11y: `a gain of ${say(gainL)}` },
      { k: 'ASKS PK', kNarrow: 'ASKS', v: asksL, vA11y: `the gain asks for ${say(asksL)} peak` },
      { k: 'OUT PK', v: outL, vA11y: `${say(outL)} peak out${inverted ? ', upside down' : ''}` },
    ],
    summary: `${circuitWords}, power on, gain ${say(gainL)}: with ${say(inL)} peak in, ${outWords}.${clipWords}`,
    keyHere: keyFor({ single, scope: true, asks: true, live: true }),
    scene: {
      ...base,
      refused: false,
      gainLabel: gainL,
      scope: {
        t: w.t,
        input: w.opInput,
        demand: w.demand,
        output: w.output,
        tEndS: WAVE_END_S,
        ...box,
        center,
        limits,
        labels: { inPeak: inL, demandHigh: fmtVolts(r.demandHigh), demandLow: fmtVolts(r.demandLow), outHigh: outHiL, outLow: outLoL },
        clipping: r.clips,
        atLimit: false,
        inverted,
      },
      refusal: null,
      refusalGraph: null,
    },
  };
}
