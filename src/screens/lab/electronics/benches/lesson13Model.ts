/**
 * Electronics Workbench Lab — Lesson 13 bench, the PURE half ("Transistors:
 * switch and amplifier", data/lesson13.ts). Settings → which of the lesson's
 * states are true, the readouts, the spoken summary and a plain-data SCENE the
 * drawing half (benches/lesson13.tsx, a later pass) draws without any logic.
 *
 * Every number comes from engine/transistor.ts (commonEmitter, headroom,
 * collectorWave, mosfetSwitch) and is printed with engine/fmt.ts. Node-
 * loadable: no React, `.ts` on every relative import, no random / time.
 *
 * Views (VIEW):
 *   AMPLIFIER  NPN common-emitter, 5 V, RC 1 kΩ. CURRENT = the collector
 *              current this model sets directly; SIGNAL swings it ±1 mA
 *              (SMALL) or ±2 mA (LARGE). The trace is the collector voltage
 *              over two cycles of a 1 kHz sine, with V RC (the collector
 *              current × 1 kΩ) beside it, and the 5 V top and the 200 mV
 *              floor it flattens against. BASE DRIVE feeds the base.
 *   SWITCH     ideal N-channel MOSFET, source on REF, an LED and its resistor
 *              from +5 V to the drain. GATE 0 V = off, 5 V = fully on. No LED
 *              current is printed (lesson header).
 * Nothing is refused. CURRENT and SIGNAL work only in AMPLIFIER, GATE only in
 * SWITCH (`lockedWhen`, D75). No control changes the circuit.
 */
import type { BezelItem } from '../../rack/rackTypes';
import { isPowered, pick, type BenchValues, type DockControl } from '../bench/benchTypes.ts';
import { baseCurrentFor, commonEmitter, collectorWave, headroom, mosfetSwitch, CE_RC_OHMS, CE_VCC_V, CE_VSAT_V, type CeRegion } from '../engine/transistor.ts';
import { fmtAmps, fmtOhms, fmtVolts, NO_READING } from '../engine/fmt.ts';
import type { Sheet, SheetTag } from '../art/schematic/sheet.ts';
import { linAxis, timeAxis, type AxisSpec, type Ink } from '../art/panels/geometry.ts';

/* ── words for a screen reader (display text → spoken units) ───────────── */
const UNIT_WORDS: readonly [RegExp, string][] = [
  [/(\d) kΩ/g, '$1 kilohms'],
  [/(\d) MΩ/g, '$1 megohms'],
  [/(\d) Ω/g, '$1 ohms'],
  [/(\d) µV/g, '$1 microvolts'],
  [/(\d) mV/g, '$1 millivolts'],
  [/(\d) V\b/g, '$1 volts'],
  [/(\d) µA/g, '$1 microamps'],
  [/(\d) mA/g, '$1 milliamps'],
  [/(\d) A\b/g, '$1 amps'],
  [/(\d) kHz/g, '$1 kilohertz'],
  [/(\d) Hz/g, '$1 hertz'],
  [/(\d) dB/g, '$1 decibels'],
  [/(\d)°/g, '$1 degrees'],
];
/** A display value ("−2.5 mA") in words ("minus 2.5 milliamps"), for `vA11y`. */
export function say(display: string): string {
  if (display === NO_READING) return 'no reading';
  let s = display.replace(/−/g, 'minus ').replace(/\+(\d)/g, 'plus $1');
  for (const [re, w] of UNIT_WORDS) s = s.replace(re, w);
  return s.replace(/(^|[^\d.])1 (kilohm|megohm|ohm|microvolt|millivolt|volt|microamp|milliamp|amp|decibel|degree)s\b/g, (_m, pre: string, unit: string) => `${pre}1 ${unit}`);
}

/* ── the dock ──────────────────────────────────────────────────────────── */
export const START_13: BenchValues = { power: 'off', view: 'amplifier', current: '0_ma', signal: 'off', gate: '0_v' };

const AMP_ONLY = (what: string) => (v: BenchValues): string | null =>
  pick(v, 'view') === 'amplifier' ? null : `${what} belongs to the AMPLIFIER view. Pick VIEW AMPLIFIER first.`;

export const CONTROLS_13: readonly DockControl[] = [
  { id: 'power', kind: 'keys', options: [{ id: 'off', label: 'OFF' }, { id: 'on', label: 'ON' }] },
  { id: 'view', kind: 'keys', options: [{ id: 'amplifier', label: 'AMPLIFIER' }, { id: 'switch', label: 'SWITCH' }] },
  {
    id: 'current',
    kind: 'keys',
    options: [
      { id: '0_ma', label: '0 mA' },
      { id: '2_5_ma', label: '2.5 mA' },
      { id: '4_8_ma', label: '4.8 mA' },
    ],
    lockedWhen: AMP_ONLY('CURRENT'),
  },
  {
    id: 'signal',
    kind: 'keys',
    options: [
      { id: 'off', label: 'OFF' },
      { id: 'small', label: 'SMALL' },
      { id: 'large', label: 'LARGE' },
    ],
    lockedWhen: AMP_ONLY('SIGNAL'),
  },
  {
    id: 'gate',
    kind: 'keys',
    options: [
      { id: '0_v', label: '0 V' },
      { id: '5_v', label: '5 V' },
    ],
    lockedWhen: (v) => (pick(v, 'view') === 'switch' ? null : 'GATE belongs to the SWITCH view. Pick VIEW SWITCH first.'),
  },
];

/** The local names of the panels the lesson's tour and guide point at (`ew.13.<name>`): one drawing panel (the
 *  schematic, and in the AMPLIFIER view the collector-voltage graph under it). */
export const ANCHORS_13: readonly string[] = ['drawing'];

/* ── settings → engine inputs (the lesson's values) ───────────────────── */
const CURRENT_A: Readonly<Record<string, number>> = { '0_ma': 0, '2_5_ma': 0.0025, '4_8_ma': 0.0048 };
const SWING_A: Readonly<Record<string, number>> = { off: 0, small: 0.001, large: 0.002 };
const GATE_V: Readonly<Record<string, number>> = { '0_v': 0, '5_v': 5 };
/** The LED's series resistor, for the engine call only: the lesson prints no LED current, so this value is never shown. */
const LED_R_OHMS = 330;
/** The trace: two cycles of a 1 kHz sine, 201 points (a quarter period lands on a point, so the peaks are drawn). */
const TRACE_FREQ_HZ = 1000;
const TRACE_END_S = 0.002;
const TRACE_N = 201;

/* ── the scene: everything the drawing shows, as plain data ───────────── */
export type Scene13Limit = { volts: number; label: string; kind: 'top' | 'floor' };
export type Scene13Amplifier = {
  view: 'amplifier';
  powered: boolean;
  /** "+5 V" rail label. */
  supplyLabel: string;
  /** RC with its value, and the voltage lost across it now (NO_READING never: 0 V with the power off). */
  rc: { label: 'RC'; valueLabel: string; dropLabel: string };
  /** The collector at rest (no signal): current and voltage as the readouts print them, and the region word. */
  collector: { currentLabel: string; restLabel: string; region: CeRegion | null };
  signal: 'off' | 'small' | 'large';
  /** The collector swing each side of the resting point ("1 V"), or null with SIGNAL OFF or the power off. */
  swingLabel: string | null;
  /** Highest and lowest collector voltage the wave reaches, or null with SIGNAL OFF or the power off. */
  reach: { highLabel: string; lowLabel: string } | null;
  /** Room from the resting point up to 5 V and down to 200 mV, or null with the power off. */
  room: { upLabel: string; downLabel: string } | null;
  /** Which side of the wave runs flat. */
  flattened: 'none' | 'top' | 'bottom';
  /** The collector voltage over time, in volts (flat at 0 V with the power off). */
  trace: { t: readonly number[]; volts: readonly number[]; tEndS: number; vMin: number; vMax: number; voltsPerDiv: number };
  /** The dashed limit lines: the 5 V top and the 200 mV floor. */
  limits: readonly Scene13Limit[];
  referenceLabel: 'REF';
  /** The schematic (art/schematic), drawn as it is. */
  sheet: Sheet;
  /** The graph under it (art/panels GraphPanel), drawn as it is: VC solid, the two limits dashed. */
  graph: Graph13;
};
/** A GraphPanel's content: its axes and its 1 to 3 curves. */
export type Graph13 = {
  x: AxisSpec;
  y: AxisSpec;
  curves: readonly { id: string; label: string; points: readonly { x: number; y: number }[]; ink: Ink; dashed?: boolean }[];
};
export type Scene13Switch = {
  view: 'switch';
  powered: boolean;
  supplyLabel: string;
  gate: { volts: number; label: string };
  /** The MOSFET conducts (fully on in this model). */
  mosfetOn: boolean;
  ledLit: boolean;
  /** Current flows round the loop: supply, R, LED, drain to source, REF. */
  currentFlows: boolean;
  resistorLabel: 'R';
  referenceLabel: 'REF';
  /** The schematic (art/schematic), drawn as it is. */
  sheet: Sheet;
};
export type Scene13 = Scene13Amplifier | Scene13Switch;

export type Model13 = { states: string[]; refused?: boolean; bezel: BezelItem[]; summary: string; keyHere?: boolean[]; scene: Scene13 };

/* KEY lines (lesson figure.key, in order): BCE, emitter arrow, BASE DRIVE, GDS, RC, +5 V, REF, LED, R, current
 * arrow, glowing wire, VC trace, V RC trace, dashed lines. The arrow is lit while a resting current flows (its label is
 * that current); the glow while current flows at any point of the cycle (FX5 round 4, WK2-B-13-01). */
const keyAmplifier = (flowing: boolean, glowing: boolean = flowing) => [true, true, true, false, true, true, true, false, false, flowing, glowing, true, true, true];
const keySwitch = (lit: boolean) => [false, false, false, true, false, true, true, true, true, lit, lit, false, false, false];

const SUPPLY_LABEL = `+${fmtVolts(CE_VCC_V)}`;
const LIMITS: readonly Scene13Limit[] = [
  { volts: CE_VCC_V, label: fmtVolts(CE_VCC_V), kind: 'top' },
  { volts: CE_VSAT_V, label: fmtVolts(CE_VSAT_V), kind: 'floor' },
];

/* ── the schematics (grid units; pins from art/schematic/sheet.ts PINS) ── */

/**
 * AMPLIFIER: the +5 V terminal feeds RC (turned upright: pin a at the top) along the top wire; RC's lower end is
 * the collector node, a wire down to the NPN's collector; the emitter's wire ends on REF. The BASE DRIVE terminal
 * feeds the base along its own wire (FX5, EX-D-004: an NPN with an open base is off, so the drawing shows what drives
 * the base); this model still sets the collector current directly (lesson MODEL, KEY line BASE DRIVE).
 * Tags: the collector voltage beside the collector wire, the leg letters B, C and E at the pins.
 * The arrow on the supply wire carries the resting collector current (conventional current, into RC) while it flows.
 * The wires glow while current flows at any point of the cycle (glowing, default lowing): at CURRENT 0 mA with a
 * signal, current flows for half of each cycle, so the stage glows though no resting current (and no arrow) is shown.
 */
export function amplifierSheet(s: { powered: boolean; rcValue: string; collectorVolts: string; current: string; flowing: boolean; glowing?: boolean }): Sheet {
  const look = (s.glowing ?? s.flowing) ? ('live' as const) : undefined;
  const tags: SheetTag[] = [
    { at: { x: 3, y: 6 }, text: 'B', kind: 'name', side: 'below' },
    { at: { x: 5, y: 4 }, text: 'C', kind: 'name', side: 'left' },
    { at: { x: 5, y: 8 }, text: 'E', kind: 'name', side: 'left' },
    { at: { x: 5, y: 4.5 }, text: s.collectorVolts, kind: 'volts', side: 'right' },
  ];
  return {
    cols: 9,
    rows: 11,
    parts: [
      { id: 'vcc', kind: 'terminal', at: { x: 1, y: 1 }, name: '+5 V' },
      { id: 'rc', kind: 'resistor', at: { x: 5, y: 2 }, rot: 90, name: 'RC', value: s.rcValue },
      { id: 'q', kind: 'npn', at: { x: 5, y: 6 } },
      { id: 'base', kind: 'terminal', at: { x: 1, y: 6 }, name: 'BASE DRIVE' },
      { id: 'ref', kind: 'reference', at: { x: 5, y: 10 } },
    ],
    wires: [
      { id: 'w_vcc', net: 'vcc', pts: [{ x: 1, y: 1 }, { x: 5, y: 1 }], look },
      // FX5 round 3 (EX2-B-06): the base wire glows with the rest of the stage while current flows (IB = IC ÷ 100 > 0).
      { id: 'w_b', net: 'base', pts: [{ x: 1, y: 6 }, { x: 4, y: 6 }], look },
      { id: 'w_c', net: 'col', pts: [{ x: 5, y: 3 }, { x: 5, y: 5 }], look },
      { id: 'w_e', net: 'ref', pts: [{ x: 5, y: 7 }, { x: 5, y: 9 }], look },
    ],
    tags,
    arrows: s.flowing ? [{ wire: 'w_vcc', dir: 1, label: s.current }] : [],
  };
}

/**
 * SWITCH: +5 V, then R and the LED along the top row, down to the MOSFET's drain; its source's wire ends on REF.
 * The GATE terminal drives the gate along its own wire, tagged with the gate voltage. The leg letters G, D and S
 * sit at the pins. While current flows the loop's wires are live and an arrow (no number: the lesson prints no LED
 * current) runs from the LED toward the drain.
 */
export function switchSheet(s: { gateVolts: string; lit: boolean }): Sheet {
  const look = s.lit ? ('live' as const) : undefined;
  return {
    cols: 12,
    rows: 7,
    parts: [
      { id: 'vcc', kind: 'terminal', at: { x: 1, y: 1 }, name: '+5 V' },
      { id: 'r', kind: 'resistor', at: { x: 4, y: 1 }, name: 'R' },
      { id: 'led', kind: 'led', at: { x: 7, y: 1 }, name: 'LED', look: s.lit ? 'lit' : 'off' },
      { id: 'm', kind: 'mosfet_n', at: { x: 10, y: 3 } },
      { id: 'gate', kind: 'terminal', at: { x: 5, y: 3 }, name: 'GATE' },
      { id: 'ref', kind: 'reference', at: { x: 10, y: 6 } },
    ],
    wires: [
      { id: 'w_vcc', net: 'vcc', pts: [{ x: 1, y: 1 }, { x: 3, y: 1 }], look },
      { id: 'w_a', net: 'anode', pts: [{ x: 5, y: 1 }, { x: 6, y: 1 }], look },
      { id: 'w_d', net: 'drain', pts: [{ x: 8, y: 1 }, { x: 10, y: 1 }, { x: 10, y: 2 }], look },
      { id: 'w_g', net: 'gate', pts: [{ x: 5, y: 3 }, { x: 9, y: 3 }] },
      { id: 'w_s', net: 'ref', pts: [{ x: 10, y: 4 }, { x: 10, y: 5 }], look },
    ],
    tags: [
      { at: { x: 6.5, y: 3 }, text: s.gateVolts, kind: 'volts', side: 'above' },
      { at: { x: 8, y: 3 }, text: 'G', kind: 'name', side: 'below' },
      { at: { x: 10, y: 1.5 }, text: 'D', kind: 'name', side: 'right' },
      { at: { x: 10, y: 4.5 }, text: 'S', kind: 'name', side: 'right' },
    ],
    arrows: s.lit ? [{ wire: 'w_d', dir: 1 }] : [],
  };
}

/**
 * The collector-voltage graph: time across (two cycles, 0 to 2 ms), volts up (0 to 6 V, so the 5 V top has room
 * above it). VC is the solid curve (ink a, the KEY's solid trace). V RC, the voltage lost across RC, is the second
 * solid curve (ink b): it is the collector current × 1 kΩ, so it rises while VC falls and shows the stage turning the
 * wave upside down (FX5, EX-D-005 / CG-3-022; with the power on, VC + V RC = 5 V at every instant). The 5 V top and
 * the 200 mV floor are dashed straight lines in one ink (c, the KEY's dashed lines), drawn as ONE curve: the floor
 * line, a detour wholly right of the plot (the panel clips it away, which breaks the line), then the top line back,
 * its end label at the 5 V top (the panel draws at most three curves). A GraphPanel and not a scope: a scope names
 * every trace as a probed channel with its own 0 V flag, and these two lines are limits, not probes.
 */
const GRAPH_X_13 = timeAxis(0, TRACE_END_S, [0, 0.0005, 0.001, 0.0015, 0.002], 'ms');
const GRAPH_Y_13 = linAxis(0, 6, [0, 1, 2, 3, 4, 5, 6], 'VOLTAGE (V)');
export function amplifierGraph(t: readonly number[], volts: readonly number[], dropVolts: readonly number[]): Graph13 {
  const [top, floor] = LIMITS;
  const end = TRACE_END_S;
  return {
    x: GRAPH_X_13,
    y: GRAPH_Y_13,
    curves: [
      { id: 'vc', label: 'VC', points: t.map((x, i) => ({ x, y: volts[i] })), ink: 'a' },
      { id: 'vrc', label: 'V RC', points: t.map((x, i) => ({ x, y: dropVolts[i] })), ink: 'b' },
      {
        id: 'limits',
        label: `TOP ${top.label}, FLOOR ${floor.label}`,
        points: [
          { x: 0, y: floor.volts },
          { x: end, y: floor.volts },
          { x: 2 * end, y: floor.volts },
          { x: 2 * end, y: top.volts },
          { x: end, y: top.volts },
          { x: 0, y: top.volts },
        ],
        ink: 'c',
        dashed: true,
      },
    ],
  };
}

function amplifier(v: BenchValues): Model13 {
  const on = isPowered(v);
  const sig = pick(v, 'signal') as 'off' | 'small' | 'large';
  const ic = CURRENT_A[pick(v, 'current')] ?? 0;
  const swing = SWING_A[sig] ?? 0;
  const ce = commonEmitter(ic);
  const h = headroom(ic, swing);
  const w = collectorWave({ biasAmps: ic, swingAmps: swing, freqHz: TRACE_FREQ_HZ }, TRACE_END_S, TRACE_N);
  if (!ce.ok || !h.ok || !w.ok) throw new Error('lesson13Model: an engine refused a setting the dock offers');
  const rcLabel = fmtOhms(CE_RC_OHMS);
  const base = { view: 'amplifier' as const, supplyLabel: SUPPLY_LABEL, signal: sig, limits: LIMITS, referenceLabel: 'REF' as const };
  const traceBox = { tEndS: TRACE_END_S, vMin: 0, vMax: 6, voltsPerDiv: 1 };

  if (!on) {
    const zero = fmtVolts(0);
    return {
      states: ['e13_off'],
      bezel: [
        { k: 'IC', v: fmtAmps(0), vA11y: `${say(fmtAmps(0))} of collector current` },
        { k: 'VC', v: zero, vA11y: `the collector reads ${say(zero)}` },
      ],
      summary: `AMPLIFIER view, power off: an NPN transistor with a ${say(rcLabel)} resistor from its collector to the 5 volt supply. No current flows, and the collector reads ${say(zero)}.`,
      keyHere: keyAmplifier(false),
      scene: {
        ...base,
        powered: false,
        rc: { label: 'RC', valueLabel: rcLabel, dropLabel: zero },
        collector: { currentLabel: fmtAmps(0), restLabel: zero, region: null },
        swingLabel: null,
        reach: null,
        room: null,
        flattened: 'none',
        trace: { ...traceBox, t: w.t, volts: w.t.map(() => 0) },
        sheet: amplifierSheet({ powered: false, rcValue: rcLabel, collectorVolts: zero, current: fmtAmps(0), flowing: false }),
        graph: amplifierGraph(w.t, w.t.map(() => 0), w.t.map(() => 0)),
      },
    };
  }

  const icL = fmtAmps(ce.collectorAmps);
  const vcL = fmtVolts(ce.collectorVolts);
  const dropL = fmtVolts(ce.resistorVolts);
  // FX5 (CG-3-018): the base current is SHOWN as IC ÷ the assumed current gain of 100 (engine/transistor.ts), so a
  // small base current is seen setting a 100 times larger collector current. It sets nothing.
  const ibL = fmtAmps(baseCurrentFor(ce.collectorAmps));
  const ibSwingL = fmtAmps(baseCurrentFor(swing));
  const room = { upLabel: fmtVolts(h.roomUpVolts), downLabel: fmtVolts(h.roomDownVolts) };
  const flattened: 'none' | 'top' | 'bottom' = h.clipsTop ? 'top' : h.clipsBottom ? 'bottom' : 'none';
  // FX5 round 4 (WK2-B-13-01): current flows at some point of the cycle when it rests above 0 or a signal swings it.
  const glowing = ce.collectorAmps > 0 || (sig !== 'off' && swing > 0);
  const scene: Scene13Amplifier = {
    ...base,
    powered: true,
    rc: { label: 'RC', valueLabel: rcLabel, dropLabel: dropL },
    collector: { currentLabel: icL, restLabel: vcL, region: ce.region },
    swingLabel: sig === 'off' ? null : fmtVolts(h.swingVolts),
    reach: sig === 'off' ? null : { highLabel: fmtVolts(h.swingHighVolts), lowLabel: fmtVolts(h.swingLowVolts) },
    room,
    flattened,
    trace: { ...traceBox, t: w.t, volts: w.vc },
    sheet: amplifierSheet({ powered: true, rcValue: rcLabel, collectorVolts: vcL, current: icL, flowing: ce.collectorAmps > 0, glowing }),
    graph: amplifierGraph(w.t, w.vc, w.vc.map((x) => CE_VCC_V - x)),
  };
  const stage = `AMPLIFIER view, power on: an NPN transistor with a ${say(rcLabel)} resistor from its collector to the 5 volt supply.`;

  if (sig === 'off') {
    const state = ce.region === 'cutoff' ? 'e13_cutoff' : ce.region === 'saturation' ? 'e13_saturation' : 'e13_bias_middle';
    return {
      states: [state],
      bezel: [
        { k: 'IC', v: icL, vA11y: `${say(icL)} of collector current` },
        { k: 'VC', v: vcL, vA11y: `the collector reads ${say(vcL)}` },
        { k: 'V RC', v: dropL, vA11y: `${say(dropL)} lost across the collector resistor` },
        { k: 'IB', v: ibL, vA11y: `${say(ibL)} of base current` },
      ],
      summary: `${stage} The collector current is ${say(icL)}, ${say(dropL)} is lost across the resistor, and the collector reads ${say(vcL)}. From there the collector has ${say(room.upLabel)} of room up to 5 volts and ${say(room.downLabel)} down to the floor at ${say(fmtVolts(CE_VSAT_V))}. In this model the base current is ${say(ibL)}, the collector current divided by 100.`,
      keyHere: keyAmplifier(ce.collectorAmps > 0, glowing),
      scene,
    };
  }

  const hiL = fmtVolts(h.swingHighVolts);
  const loL = fmtVolts(h.swingLowVolts);
  const state = flattened === 'top' ? 'e13_clip_top' : flattened === 'bottom' ? 'e13_clip_bottom' : sig === 'small' ? 'e13_small_middle' : 'e13_large_middle';
  const shape =
    flattened === 'top'
      ? `The top of the wave runs flat at ${say(hiL)}.`
      : flattened === 'bottom'
        ? `The bottom of the wave runs flat at ${say(loL)}.`
        : 'Neither side of the wave flattens.';
  // FX5 round 3 (EX2-B-05): a base current never goes below 0 µA. When the swing is larger than the resting current
  // (CURRENT 0 mA with a signal) the base current only rises, so the cell prints how far it rises (IB PEAK), never a
  // swing "below" 0 µA.
  const floored = swing > ic;
  const ibPeakL = fmtAmps(baseCurrentFor(ic + swing));
  const ibCell: BezelItem = floored
    ? { k: 'IB PEAK', kNarrow: 'IB PK', v: ibPeakL, vA11y: `the base current rises to ${say(ibPeakL)} and never falls below 0 microamps` }
    : { k: 'IB SWING', kNarrow: 'IB ±', v: ibSwingL, vA11y: `the base current swings ${say(ibSwingL)} above and below its resting value` };
  const ibWords = floored
    ? `In this model the base current rises to ${say(ibPeakL)} and, like the collector current, never falls below 0.`
    : `In this model the base current swings ${say(ibSwingL)} above and below its resting value, a change 100 times smaller than the collector current's.`;
  return {
    states: [state],
    // FX5 (CG-3-018): four cells fit at 338 wide; IB SWING takes IC REST's place (the CURRENT key shows the resting
    // collector current, and the summary says it).
    bezel: [
      { k: 'VC REST', kNarrow: 'VC', v: vcL, vA11y: `the collector rests at ${say(vcL)}` },
      { k: 'HIGH', v: hiL, vA11y: `the collector rises to ${say(hiL)}` },
      { k: 'LOW', v: loL, vA11y: `the collector falls to ${say(loL)}` },
      ibCell,
    ],
    summary: `${stage} SIGNAL ${sig === 'small' ? 'SMALL' : 'LARGE'} is set to swing the collector current ${say(fmtAmps(swing))} above and below ${say(icL)}. The collector moves between ${say(loL)} and ${say(hiL)}, resting at ${say(vcL)}. ${shape} ${ibWords}`,
    keyHere: keyAmplifier(ce.collectorAmps > 0, glowing),
    scene,
  };
}

function switchView(v: BenchValues): Model13 {
  const on = isPowered(v);
  const gateV = GATE_V[pick(v, 'gate')] ?? 0;
  const gateL = fmtVolts(gateV);
  const m = mosfetSwitch({ gateVolts: gateV, supplyVolts: CE_VCC_V, loadOhms: LED_R_OHMS });
  if (!m.ok) throw new Error('lesson13Model: the MOSFET engine refused a setting the dock offers');
  const lit = on && m.on;
  const scene: Scene13Switch = {
    view: 'switch',
    powered: on,
    supplyLabel: SUPPLY_LABEL,
    gate: { volts: gateV, label: gateL },
    mosfetOn: m.on,
    ledLit: lit,
    currentFlows: lit,
    resistorLabel: 'R',
    referenceLabel: 'REF',
    sheet: switchSheet({ gateVolts: gateL, lit }),
  };
  const bezel: BezelItem[] = [
    { k: 'GATE', v: gateL, vA11y: `${say(gateL)} from the gate to the source` },
    { k: 'LED', v: lit ? 'LIT' : 'DARK', vA11y: lit ? 'the LED is lit' : 'the LED is dark' },
  ];
  const stage = `SWITCH view, power ${on ? 'on' : 'off'}: an N-channel MOSFET with its source on the reference point, and an LED with its resistor between the 5 volt supply and the drain. The gate reads ${say(gateL)}, measured from the source.`;
  if (!on) {
    return { states: ['e13_off'], bezel, summary: `${stage} No current flows, and the LED is dark.`, keyHere: keySwitch(false), scene };
  }
  return {
    states: [m.on ? 'e13_switch_on' : 'e13_switch_off'],
    bezel,
    summary: m.on
      ? `${stage} The MOSFET is fully on, current flows through the resistor and the LED, and the LED is lit.`
      : `${stage} The MOSFET lets no current through, and the LED is dark.`,
    keyHere: keySwitch(lit),
    scene,
  };
}

/** Settings → what the page shows. Total and pure. */
export function model13(v: BenchValues): Model13 {
  return pick(v, 'view') === 'switch' ? switchView(v) : amplifier(v);
}
