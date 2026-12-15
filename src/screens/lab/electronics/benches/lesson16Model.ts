/**
 * Electronics Workbench lab — Lesson 16 ("DC power supplies and ripple"):
 * the PURE half of the bench. Settings in, what the page shows out (states,
 * readouts, spoken summary, and a plain-data SCENE the drawing half draws
 * without any logic of its own). Builder BENCH-D2.
 *
 * Every number comes from the engines:
 *   • ripple: engine/psu.ts `reservoirRipple` / `rippleWave` with
 *     `model: 'short_formula'` (the lesson's MODEL line: "The ripple comes
 *     from the short formula"), so the readout prints the formula's value:
 *     100 mV, 83.33 mV, and the ROUGH 1 V / 833.3 mV figures. Where the short
 *     formula would pass half the rail (WEAK CAPACITOR feeding 100 mA) the
 *     engine gives no number: state e16_beyond, every readout NO_READING.
 *   • the ripple frequency: engine/diode.ts `rectifier` (full wave): LINE
 *     50 Hz gives 100 Hz, 60 Hz gives 120 Hz.
 *   • the capacitor: psu.ts RESERVOIR_NOMINAL_F (1000 µF) and
 *     RESERVOIR_FAILED_F (100 µF, the lesson's "worn down to 100 µF").
 *   • the regulator: psu.ts `regulatorCheck` (5 V out, REG_EXAMPLE; dropout
 *     2 V, so 6 V in gives 4 V out).
 *   • the scope: engine/scope.ts divisions (10 × 8), 2 ms and 200 mV per
 *     division, AC coupling = `rippleWave(...).acVolts`, sampled at the scope
 *     panel's spacing (sample i at i ÷ N of the screen: N points over
 *     tEnd × (N − 1) ÷ N, because rippleWave's time axis includes its end).
 *
 * Bench rules (lesson header + lead's notes):
 *   • No control is `circuit`: LOAD is an electronic-load knob, LINE, VOLTS
 *     and VIEW are instrument settings, all usable with POWER ON.
 *   • FAULT: going to WEAK CAPACITOR is allowed at any POWER; going back to
 *     NONE is the repair, refused while POWER is ON. The contract has no
 *     per-option lock, so the WHOLE key is locked while POWER is ON and FAULT
 *     is WEAK CAPACITOR (its only other option is the repair), with
 *     REPAIR_REFUSED as the reason (the words of the lesson's old e16_refused
 *     alert; that state left the data, lead's ruling 2026-12-14, pass 2).
 *   • LINE and FAULT are locked in the REGULATOR view, VOLTS in the RIPPLE
 *     view, each with its reason.
 *
 * THE DRAWING'S DATA (pass 2): each view's schematic Sheet (`sheet16Ripple`,
 * `sheet16Regulator`: the art kit's parts, the rectifier and the load drawn
 * as the kit's `block` because the kit has no rectifier or load symbol) and
 * the scope's words ride in the scene, so lesson16.tsx only draws.
 * Pure, node-loadable: no React, no timers, `.ts` on every relative import.
 */
import type { BezelItem } from '../../rack/rackTypes.ts';
import type { Sheet, SheetPart, SheetProbe, SheetTag, SheetWire, WireLook } from '../art/schematic/sheet.ts';
import { isPowered, pick, type BenchValues, type DockControl } from '../bench/benchTypes.ts';
import { rectifier } from '../engine/diode.ts';
import { NO_READING, fmtAmps, fmtFarads, fmtHertz, fmtSeconds, fmtVolts, fmtWatts } from '../engine/fmt.ts';
import { REG_DROPOUT_V, REG_EXAMPLE, RESERVOIR_FAILED_F, RESERVOIR_NOMINAL_F, regulatorCheck, reservoirRipple, rippleWave } from '../engine/psu.ts';
import { DIVS_X, DIVS_Y } from '../engine/scope.ts';

// ── settings ─────────────────────────────────────────────────────────────

export const START_16: BenchValues = { power: 'off', view: 'ripple', load: '10_ma', line: '50_hz', fault: 'none', volts: '9_v' };

const LOAD_A: Readonly<Record<string, number>> = { '10_ma': 0.01, '100_ma': 0.1 };
const LINE_HZ: Readonly<Record<string, number>> = { '50_hz': 50, '60_hz': 60 };
const CAP_F: Readonly<Record<string, number>> = { none: RESERVOIR_NOMINAL_F, weak_cap: RESERVOIR_FAILED_F };
const VIN_V: Readonly<Record<string, number>> = { '9_v': 9, '6_v': 6 };

/** An unknown value falls back to the START value, so the model is total. */
const choose = (v: BenchValues, id: string, table: Readonly<Record<string, number>>): number => table[pick(v, id)] ?? table[String(START_16[id])]!;

/** FAULT's lock reason while POWER is ON and the weak capacitor is in: the repair is refused. */
export const REPAIR_REFUSED =
  'The supply is powered. Replacing a part changes the circuit: tap POWER and pick OFF first. In real equipment a supply’s capacitors can stay charged after the power is off, and that work belongs to a qualified technician.';

const inRegulator = (v: BenchValues): boolean => pick(v, 'view') === 'regulator';

export const CONTROLS_16: readonly DockControl[] = [
  {
    id: 'power',
    kind: 'keys',
    options: [
      { id: 'off', label: 'OFF' },
      { id: 'on', label: 'ON' },
    ],
  },
  {
    id: 'view',
    kind: 'keys',
    options: [
      { id: 'ripple', label: 'RIPPLE' },
      { id: 'regulator', label: 'REGULATOR' },
    ],
  },
  {
    id: 'load',
    kind: 'keys',
    options: [
      { id: '10_ma', label: '10 mA' },
      { id: '100_ma', label: '100 mA' },
    ],
  },
  {
    id: 'line',
    kind: 'keys',
    options: [
      { id: '50_hz', label: '50 Hz' },
      { id: '60_hz', label: '60 Hz' },
    ],
    lockedWhen: (v) => (inRegulator(v) ? 'LINE works in the RIPPLE view. Tap VIEW and pick RIPPLE.' : null),
  },
  {
    id: 'fault',
    kind: 'keys',
    options: [
      { id: 'none', label: 'NONE' },
      { id: 'weak_cap', label: 'WEAK CAPACITOR' },
    ],
    lockedWhen: (v) => {
      if (inRegulator(v)) return 'FAULT works in the RIPPLE view. Tap VIEW and pick RIPPLE.';
      if (isPowered(v) && pick(v, 'fault') === 'weak_cap') return REPAIR_REFUSED;
      return null;
    },
  },
  {
    id: 'volts',
    kind: 'keys',
    options: [
      { id: '9_v', label: '9 V' },
      { id: '6_v', label: '6 V' },
    ],
    lockedWhen: (v) => (inRegulator(v) ? null : 'VOLTS works in the REGULATOR view. Tap VIEW and pick REGULATOR.'),
  },
];

/** The local names of the panels the lesson's tour and walkthrough point at (`ew.16.<name>`). */
export const ANCHORS_16: readonly string[] = ['drawing', 'scope'];

// ── the scene ────────────────────────────────────────────────────────────

/** The scope: 10 × 8 divisions, AC coupling, 0 V on the center line; `points` samples across the screen. */
export const SCOPE_16 = { divsX: DIVS_X, divsY: DIVS_Y, timePerDiv: 0.002, voltsPerDiv: 0.2, points: 800 } as const;

export type Trace16 = { t: number[]; v: number[] };

export type Scene16Ripple = {
  view: 'ripple';
  powered: boolean;
  /** The rectified input block (the wall-power side is not drawn). */
  rect: { label: 'RECT'; lineLabel: string; rippleLabel: string };
  /** The reservoir capacitor: its marked value, the value left in it, and whether it is the worn one. */
  cap: { ratedLabel: string; actualLabel: string; weak: boolean };
  /** The electronic load and its set current. */
  load: { setLabel: string };
  scope: {
    coupling: 'AC';
    divsX: number;
    divsY: number;
    timePerDiv: number;
    voltsPerDiv: number;
    timeLabel: string;
    voltsLabel: string;
    /** Axis ranges in real units: seconds across, volts up (0 V on the center line). */
    tRange: readonly [number, number];
    vRange: readonly [number, number];
    /** The trace in real units (seconds, volts), at the scope panel's spacing. A flat line with POWER OFF; null when no number is given. */
    trace: Trace16 | null;
    /** What the scope panel draws: the trace's volts ([] when no number is given), its channel words, the caption and note. */
    samples: number[];
    channel: string;
    caption: string;
    note: string;
    /** The P-P marker's text and the ripple frequency (NO_READING when there is none). */
    ppLabel: string;
    freqLabel: string;
    /** The figure is the short formula's rough value (more than 5 % of the rail). */
    rough: boolean;
    /** No number and no trace: the short formula cannot describe this ripple. */
    withheld: boolean;
  };
  sheet: Sheet;
};

export type Scene16Regulator = {
  view: 'regulator';
  powered: boolean;
  /** The bench supply feeding the regulator: its VOLTS setting. */
  supply: { setLabel: string };
  reg: {
    status: 'off' | 'regulating' | 'dropout';
    inLabel: string;
    outLabel: string;
    /** The output the regulator is set for. */
    setLabel: string;
    /** Input minus the set output, and the room the model's regulator needs. */
    headroomLabel: string;
    dropoutLabel: string;
  };
  load: { setLabel: string };
  /** The heat mark: the power the regulator turns into heat, its words beside the mark, and whether it is drawn
   *  (POWER ON only). `hot` is the engine's over-the-limit flag (never true on this bench). */
  heat: { label: string; hot: boolean; words: string; shown: boolean };
  sheet: Sheet;
};

export type Scene16 = Scene16Ripple | Scene16Regulator;

export type Model16 = { states: string[]; refused?: boolean; bezel: BezelItem[]; summary: string; keyHere?: boolean[]; scene: Scene16 };

// ── the drawings ─────────────────────────────────────────────────────────

/** Every wire's look: lit while POWER is ON. */
const wireLook = (powered: boolean): WireLook => (powered ? 'live' : 'normal');

/**
 * RIPPLE view: RECT (the rectifier, a kit block, with the LINE frequency it is fed written inside; its wall-power
 * lead on the left is not drawn further), its + leg along the top rail to C1 (turned 90°: + at the top) and the LOAD (a kit block turned
 * 90°), its − leg down to the return along the bottom with REF on it. The scope's probe sits on the rail and its
 * clip on the return: the scope panel beside the drawing shows what that probe reads.
 */
export function sheet16Ripple(s: { powered: boolean; lineLabel: string; capLabel: string; loadLabel: string }): Sheet {
  const look = wireLook(s.powered);
  const parts: SheetPart[] = [
    { id: 'rect', kind: 'block', at: { x: 3, y: 2 }, text: `RECT LINE ${s.lineLabel}` },
    { id: 'c1', kind: 'capacitor_polar', at: { x: 8, y: 4 }, rot: 90, name: 'C1', value: s.capLabel },
    { id: 'load', kind: 'block', at: { x: 13, y: 4 }, rot: 90, text: 'LOAD', value: s.loadLabel },
    { id: 'ref', kind: 'reference', at: { x: 5, y: 7 } },
  ];
  const wires: SheetWire[] = [
    { id: 'w_plus', net: 'plus', look, pts: [{ x: 5, y: 2 }, { x: 13, y: 2 }] },
    { id: 'w_c1', net: 'plus', look, pts: [{ x: 8, y: 2 }, { x: 8, y: 3 }] },
    { id: 'w_c1r', net: 'ref', look, pts: [{ x: 8, y: 5 }, { x: 8, y: 6 }] },
    { id: 'w_ret', net: 'ref', look, pts: [{ x: 3, y: 3 }, { x: 3, y: 6 }, { x: 13, y: 6 }] },
  ];
  const tags: SheetTag[] = [
    { at: { x: 6, y: 2 }, text: '+', kind: 'name', side: 'above' },
    { at: { x: 3, y: 4.5 }, text: '−', kind: 'name', side: 'left' },
    { at: { x: 6.5, y: 6 }, text: fmtVolts(0), kind: 'volts', side: 'below' },
  ];
  const probes: SheetProbe[] = [
    { at: { x: 11, y: 2 }, lead: 'scope', label: 'CH1' },
    { at: { x: 11, y: 6 }, lead: 'clip' },
  ];
  return { cols: 15, rows: 8, parts, wires, tags, probes };
}

/**
 * REGULATOR view: the bench SUPPLY (its + post into the regulator's IN leg), REG (the kit's regulator, IN, OUT and
 * REF legs), the LOAD (a kit block turned 90°) on its OUT leg, and the return along the bottom with REF on it. The
 * rails carry their volts; the heat words sit beside the REF leg with POWER ON (the heat mark is drawn beside them).
 */
export function sheet16Regulator(s: { powered: boolean; supplyLabel: string; setLabel: string; inLabel: string; outLabel: string; loadLabel: string; heatWords: string }): Sheet {
  const look = wireLook(s.powered);
  const parts: SheetPart[] = [
    { id: 'psu', kind: 'supply', at: { x: 3, y: 3 }, name: 'SUPPLY', value: s.supplyLabel },
    { id: 'reg', kind: 'regulator', at: { x: 9, y: 2 }, name: 'REG', value: s.setLabel },
    { id: 'load', kind: 'block', at: { x: 14, y: 4 }, rot: 90, text: 'LOAD', value: s.loadLabel },
    { id: 'ref', kind: 'reference', at: { x: 6, y: 7 } },
  ];
  const wires: SheetWire[] = [
    { id: 'w_in', net: 'in', look, pts: [{ x: 5, y: 2 }, { x: 7, y: 2 }] },
    { id: 'w_out', net: 'out', look, pts: [{ x: 11, y: 2 }, { x: 14, y: 2 }] },
    { id: 'w_ret', net: 'ref', look, pts: [{ x: 5, y: 4 }, { x: 5, y: 6 }, { x: 14, y: 6 }] },
    { id: 'w_regref', net: 'ref', look, pts: [{ x: 9, y: 3 }, { x: 9, y: 6 }] },
  ];
  const tags: SheetTag[] = [
    { at: { x: 6, y: 2 }, text: s.inLabel, kind: 'volts', side: 'above' },
    { at: { x: 12.5, y: 2 }, text: s.outLabel, kind: 'volts', side: 'above' },
    { at: { x: 7.5, y: 6 }, text: fmtVolts(0), kind: 'volts', side: 'below' },
  ];
  if (s.heatWords) tags.push({ at: { x: 9, y: 4.5 }, text: s.heatWords, kind: 'note', side: 'right' });
  return { cols: 16, rows: 8, parts, wires, tags };
}

/** The scope panel's samples: N points over tEnd × (N − 1) ÷ N, so sample i sits at i ÷ N of the screen. */
const scopeSpan = (tEnd: number): number => (tEnd * (SCOPE_16.points - 1)) / SCOPE_16.points;

// ── the model ────────────────────────────────────────────────────────────

function rippleView(v: BenchValues): Model16 {
  const powered = isPowered(v);
  const loadA = choose(v, 'load', LOAD_A);
  const capF = choose(v, 'fault', CAP_F);
  const weak = pick(v, 'fault') === 'weak_cap';
  const lineHz = choose(v, 'line', LINE_HZ);
  const rect = rectifier({ mode: 'full', lineHz, diodes: 'ideal' });
  if (!rect.ok) throw new Error(`lesson16Model: rectifier refused ${rect.reason}`);
  const rippleHz = rect.pulseHz;
  const params = { loadAmps: loadA, rippleHz, capacitanceF: capF, model: 'short_formula' as const };
  const r = reservoirRipple(params);
  const tEnd = SCOPE_16.divsX * SCOPE_16.timePerDiv;
  const half = (SCOPE_16.divsY / 2) * SCOPE_16.voltsPerDiv;
  const capLabel = fmtFarads(capF);
  const loadLabel = fmtAmps(loadA);
  const base = {
    view: 'ripple' as const,
    powered,
    rect: { label: 'RECT' as const, lineLabel: fmtHertz(lineHz), rippleLabel: fmtHertz(rippleHz) },
    cap: { ratedLabel: fmtFarads(RESERVOIR_NOMINAL_F), actualLabel: capLabel, weak },
    load: { setLabel: loadLabel },
  };
  const scopeBase = {
    coupling: 'AC' as const,
    divsX: SCOPE_16.divsX,
    divsY: SCOPE_16.divsY,
    timePerDiv: SCOPE_16.timePerDiv,
    voltsPerDiv: SCOPE_16.voltsPerDiv,
    timeLabel: fmtSeconds(SCOPE_16.timePerDiv),
    voltsLabel: fmtVolts(SCOPE_16.voltsPerDiv),
    tRange: [0, tEnd] as const,
    vRange: [-half, half] as const,
  };
  // KEY: RECT, capacitor, LOAD, SUPPLY, REG, REF, sawtooth trace, P-P, heat mark
  const keyHere = (trace: boolean) => [true, true, true, false, false, true, trace, trace, false];
  const sheet = sheet16Ripple({ powered, lineLabel: base.rect.lineLabel, capLabel, loadLabel });
  const channel = 'CH1 RAIL, AC';
  const span = scopeSpan(tEnd);

  if (!powered) {
    return {
      states: ['e16_off'],
      bezel: [
        { k: 'P-P', v: fmtVolts(0), vA11y: 'no ripple: 0 volts peak to peak' },
        { k: 'FREQ', v: NO_READING, vA11y: 'no ripple, so no ripple frequency' },
        { k: 'LOAD', v: fmtAmps(0), vA11y: 'no current through the load' },
      ],
      summary: `RIPPLE view: the rectified input feeds a ${capLabel} reservoir capacitor and a load set to ${loadLabel}. POWER is OFF, so the scope shows a flat line with no ripple.`,
      keyHere: keyHere(false),
      scene: {
        ...base,
        scope: {
          ...scopeBase,
          trace: { t: Array.from({ length: SCOPE_16.points }, (_, i) => (span * i) / (SCOPE_16.points - 1)), v: new Array<number>(SCOPE_16.points).fill(0) },
          samples: new Array<number>(SCOPE_16.points).fill(0),
          channel,
          caption: 'POWER OFF: NO RIPPLE',
          note: '',
          ppLabel: fmtVolts(0),
          freqLabel: NO_READING,
          rough: false,
          withheld: false,
        },
        sheet,
      },
    };
  }
  if (!r.ok) {
    return {
      states: ['e16_beyond'],
      bezel: [
        { k: 'P-P', v: NO_READING, vA11y: 'no ripple number: the short formula cannot describe this ripple' },
        { k: 'FREQ', v: NO_READING, vA11y: 'no reading' },
        { k: 'LOAD', v: NO_READING, vA11y: 'no reading' },
      ],
      summary: `RIPPLE view: a worn ${capLabel} reservoir capacitor feeds a load set to ${loadLabel}, with POWER ON. The bench shows no ripple number, because the rail would sag far more than the short formula can describe.`,
      keyHere: keyHere(false),
      scene: {
        ...base,
        scope: {
          ...scopeBase,
          trace: null,
          samples: [],
          channel,
          caption: 'NO RIPPLE NUMBER',
          note: 'TOO MUCH SAG FOR THE SHORT FORMULA',
          ppLabel: NO_READING,
          freqLabel: NO_READING,
          rough: false,
          withheld: true,
        },
        sheet,
      },
    };
  }
  const wave = rippleWave(params, span, SCOPE_16.points);
  if (!wave.ok) throw new Error(`lesson16Model: rippleWave refused ${wave.reason}`);
  const rough = !r.approximationHolds;
  const pp = fmtVolts(r.reportedVpp);
  const freq = fmtHertz(rippleHz);
  const state = weak ? 'e16_weak_cap' : loadA > LOAD_A['10_ma']! ? 'e16_ripple_load' : pick(v, 'line') === '60_hz' ? 'e16_ripple_60' : 'e16_ripple_50';
  return {
    states: [state],
    bezel: [
      { k: 'P-P', v: pp, ...(rough ? { sub: 'ROUGH' } : {}), vA11y: `${rough ? 'about ' : ''}${pp} of ripple peak to peak${rough ? ', a rough figure from the short formula' : ''}` },
      { k: 'FREQ', v: freq, vA11y: `the ripple repeats at ${freq}` },
      { k: 'LOAD', v: loadLabel, vA11y: `${loadLabel} through the load` },
    ],
    summary: `RIPPLE view: the rectified input feeds a ${capLabel} reservoir capacitor${weak ? `, worn down from ${base.cap.ratedLabel},` : ''} and a ${loadLabel} load, with POWER ON. The scope on AC coupling shows ${rough ? 'about ' : ''}${pp} of ripple peak to peak${rough ? ', a rough figure from the short formula' : ''}, repeating at ${freq}.`,
    keyHere: keyHere(true),
    scene: {
      ...base,
      scope: {
        ...scopeBase,
        trace: { t: wave.t, v: wave.acVolts },
        samples: wave.acVolts,
        channel,
        caption: rough ? `RIPPLE ABOUT ${pp} P-P, ${freq}` : `RIPPLE ${pp} P-P, ${freq}`,
        note: rough ? 'ROUGH: THE SHORT FORMULA AT THIS SIZE' : '',
        ppLabel: pp,
        freqLabel: freq,
        rough,
        withheld: false,
      },
      sheet,
    },
  };
}

function regulatorView(v: BenchValues): Model16 {
  const powered = isPowered(v);
  const loadA = choose(v, 'load', LOAD_A);
  const vin = choose(v, 'volts', VIN_V);
  const loadLabel = fmtAmps(loadA);
  const setLabel = fmtVolts(REG_EXAMPLE.voutVolts);
  const reg = regulatorCheck({ vinVolts: vin, voutVolts: REG_EXAMPLE.voutVolts, loadAmps: loadA });
  if (!reg.ok) throw new Error(`lesson16Model: regulatorCheck refused ${reg.reason}`);
  const headroomLabel = fmtVolts(reg.headroomVolts);
  const dropoutLabel = fmtVolts(REG_DROPOUT_V);
  const supply = { setLabel: fmtVolts(vin) };
  const drawing = (inLabel: string, outLabel: string, heatWords: string): Sheet =>
    sheet16Regulator({ powered, supplyLabel: supply.setLabel, setLabel, inLabel, outLabel, loadLabel, heatWords });
  if (!powered) {
    return {
      states: ['e16_off'],
      bezel: [
        { k: 'IN', v: fmtVolts(0), vA11y: '0 volts at the regulator input' },
        { k: 'OUT', v: fmtVolts(0), vA11y: '0 volts at the regulator output' },
        { k: 'HEAT', v: fmtWatts(0), vA11y: 'no heat in the regulator' },
        { k: 'LOAD', v: fmtAmps(0), vA11y: 'no current through the load' },
      ],
      summary: `REGULATOR view: the bench supply, set to ${supply.setLabel}, feeds a ${setLabel} regulator and a load set to ${loadLabel}. POWER is OFF: no input, no output and no heat.`,
      keyHere: [false, false, true, true, true, true, false, false, false],
      scene: {
        view: 'regulator',
        powered,
        supply,
        reg: { status: 'off', inLabel: fmtVolts(0), outLabel: fmtVolts(0), setLabel, headroomLabel, dropoutLabel },
        load: { setLabel: loadLabel },
        heat: { label: fmtWatts(0), hot: false, words: '', shown: false },
        sheet: drawing(fmtVolts(0), fmtVolts(0), ''),
      },
    };
  }
  const inLabel = fmtVolts(reg.vinVolts);
  const outLabel = fmtVolts(reg.outputVolts);
  const heat = fmtWatts(reg.dissipationWatts);
  const dropout = reg.status === 'dropout';
  const state = dropout ? 'e16_dropout' : loadA > LOAD_A['10_ma']! ? 'e16_reg_100' : 'e16_reg_10';
  return {
    states: [state],
    bezel: [
      { k: 'IN', v: inLabel, vA11y: `${inLabel} at the regulator input` },
      { k: 'OUT', v: outLabel, vA11y: `${outLabel} at the regulator output${dropout ? `, below its ${setLabel} setting` : ''}` },
      { k: 'HEAT', v: heat, vA11y: `${heat} turned into heat in the regulator` },
      { k: 'LOAD', v: loadLabel, vA11y: `${loadLabel} through the load` },
    ],
    summary: `REGULATOR view: the bench supply feeds ${inLabel} into a ${setLabel} regulator, which feeds a ${loadLabel} load, with POWER ON. The output reads ${outLabel}${dropout ? `, below its ${setLabel} setting: ${inLabel} leaves less than the ${dropoutLabel} of room the regulator needs, which is dropout` : ''}. The regulator turns ${heat} into heat.`,
    keyHere: [false, false, true, true, true, true, false, false, true],
    scene: {
      view: 'regulator',
      powered,
      supply,
      reg: { status: reg.status, inLabel, outLabel, setLabel, headroomLabel, dropoutLabel },
      load: { setLabel: loadLabel },
      heat: { label: heat, hot: reg.hot, words: `HEAT ${heat}`, shown: true },
      sheet: drawing(inLabel, outLabel, `HEAT ${heat}`),
    },
  };
}

/** Settings to what the page shows. Total and pure. */
export function model16(v: BenchValues): Model16 {
  return inRegulator(v) ? regulatorView(v) : rippleView(v);
}
