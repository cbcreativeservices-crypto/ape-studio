/**
 * Electronics Workbench lab — Lesson 16 ("DC power supplies and ripple"):
 * the PURE half of the bench. Settings in, what the page shows out (states,
 * readouts, spoken summary, and a plain-data SCENE the drawing half draws
 * without any logic of its own). Builder BENCH-D2.
 *
 * Every number comes from the engines:
 *   • ripple: engine/psu.ts `reservoirRipple` / `rippleWave` with the default
 *     `model: 'auto'`, the charge-and-drain model Case C's scope reads (FX6,
 *     2026-12-15: a scope shows what is there). The readout prints what the
 *     scope reads: 100 mV and 83.33 mV while the ripple is small (the short
 *     formula and the model agree there), 854.5 mV / 722.4 mV for 100 µF at
 *     10 mA or 1000 µF at 100 mA, and 5.646 V / 4.996 V for 100 µF at 100 mA
 *     (e16_beyond, drawn at 1 V per division so the whole ripple fits). The
 *     short formula's value, I ÷ (f × C), rides along as the PREDICTION the
 *     scope's note prints ("SHORT FORMULA PREDICTS 1 V").
 *   • the spectrum (SPECTRUM view): psu.ts `rippleSpectrum`, the same rail
 *     wave over one ripple period through the same transform Case C's RAIL
 *     spectrum takes (engine/caseC.ts), with Case C's noise floor
 *     (CASE_C_NOISE_FLOOR_V, `noiseFloorLine`) and axes, drawn with Case C's
 *     spectrumView (benches/caseCLayout.ts).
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
 *     and SPECTRUM views, each with its reason.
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
import { CASE_C_NOISE_FLOOR_V, SPECTRUM_MAX_HZ, SPECTRUM_MIN_HZ, noiseFloorLine } from '../engine/caseC.ts';
import { rectifier } from '../engine/diode.ts';
import { NO_READING, fmtAmps, fmtFarads, fmtHertz, fmtSeconds, fmtVolts, fmtWatts } from '../engine/fmt.ts';
import { REG_DROPOUT_V, REG_EXAMPLE, RESERVOIR_FAILED_F, RESERVOIR_NOMINAL_F, regulatorCheck, reservoirRipple, rippleSpectrum, rippleWave } from '../engine/psu.ts';
import { DIVS_X, DIVS_Y, VOLTS_DIV_STEPS_V } from '../engine/scope.ts';
import { ampToDb } from '../engine/signal.ts';
import { tidy } from '../../grounding/engine/num.ts';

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
  'The supply is powered. Setting FAULT back to NONE replaces the weak capacitor, and replacing a part changes the circuit: tap POWER and pick OFF first. In real equipment a supply’s capacitors can stay charged after the power is off, so work inside a real supply belongs to a qualified technician.';

const inRegulator = (v: BenchValues): boolean => pick(v, 'view') === 'regulator';
const inSpectrum = (v: BenchValues): boolean => pick(v, 'view') === 'spectrum';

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
      { id: 'spectrum', label: 'SPECTRUM' },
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
    lockedWhen: (v) => (inRegulator(v) ? 'LINE works in the RIPPLE view and the SPECTRUM view. Tap VIEW and pick RIPPLE.' : null),
  },
  {
    id: 'fault',
    kind: 'keys',
    options: [
      { id: 'none', label: 'NONE' },
      { id: 'weak_cap', label: 'WEAK CAPACITOR' },
    ],
    lockedWhen: (v) => {
      if (inRegulator(v)) return 'FAULT works in the RIPPLE view and the SPECTRUM view. Tap VIEW and pick RIPPLE.';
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
export const ANCHORS_16: readonly string[] = ['drawing', 'scope', 'spectrum'];

// ── the scene ────────────────────────────────────────────────────────────

/** The scope: 10 × 8 divisions, AC coupling, 0 V on the center line; `points` samples across the screen. `voltsPerDiv`
 *  is the setting the scope starts at; a ripple too large for it is shown at the next step that fits it whole
 *  (scope.ts VOLTS_DIV_STEPS_V), as a technician turns the knob. */
export const SCOPE_16 = { divsX: DIVS_X, divsY: DIVS_Y, timePerDiv: 0.002, voltsPerDiv: 0.2, points: 800 } as const;

/** The spectrum's axes: Case C's (benches/caseCModel.ts SPECTRUM_AXIS: 20 Hz to 20 kHz, −100 dB to 0 dB re 1 V RMS;
 *  test/electronicsReviewFX6 pins them equal). A line above 0 dB (100 µF feeding 100 mA) lifts the top to +20 dB. */
export const SPECTRUM_AXIS_16 = { minHz: SPECTRUM_MIN_HZ, maxHz: SPECTRUM_MAX_HZ, minDb: -100, maxDb: 0 } as const;
const SPECTRUM_TOP_RAISED_DB = 20;

/** The spectrum bezel's cell widths (PEAKS, FREQ, LOAD): each value and sub line fits whole at 338 dp. */
export const SPECTRUM_BEZEL_FLEX_16 = [8, 4, 5] as const;
/** The REGULATOR bezel's LOAD cell is a little wider, so its "SET 100 mA" sub line fits whole at 338 dp. */
const REG_LOAD_FLEX = 1.2;

export type Trace16 = { t: number[]; v: number[] };

type RippleBase = {
  powered: boolean;
  /** The rectified input block (the wall-power side is not drawn). */
  rect: { label: 'RECT'; lineLabel: string; rippleLabel: string };
  /** The reservoir capacitor: its marked value, the value left in it, and whether it is the worn one. */
  cap: { ratedLabel: string; actualLabel: string; weak: boolean };
  /** The electronic load and its set current. */
  load: { setLabel: string };
  sheet: Sheet;
};

export type Scene16Ripple = RippleBase & {
  view: 'ripple';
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
    /** The trace in real units (seconds, volts), at the scope panel's spacing. A flat line with POWER OFF. */
    trace: Trace16 | null;
    /** What the scope panel draws: the trace's volts, its channel words, the caption and note. */
    samples: number[];
    channel: string;
    caption: string;
    note: string;
    /** The P-P marker's text and the ripple frequency (NO_READING when there is none). */
    ppLabel: string;
    freqLabel: string;
    /** The short formula's prediction, I ÷ (f × C), as printed in the note ("" with POWER OFF). */
    formulaLabel: string;
    /** The short formula is only a rough guide here (its prediction is more than 5 % of the rail). */
    rough: boolean;
    /** Never true since FX6 (the scope always shows what is there); kept so the scene's shape is unchanged. */
    withheld: boolean;
  };
};

export type SpectrumPeak16 = { hz: number; freqText: string; rmsVolts: number; levelText: string; db: number };

export type Scene16Spectrum = RippleBase & {
  view: 'spectrum';
  /** The same fields benches/caseCLayout.ts spectrumView takes (Case C's spectrum drawing). */
  spectrum: {
    /** Lines above the noise floor, lowest frequency first (empty with POWER OFF). */
    peaks: readonly SpectrumPeak16[];
    /** Lines under the floor (above 0 V): drawn dim, with no words. */
    under: readonly { hz: number; db: number }[];
    /** The one word for the whole run of peaks when their words cannot each be placed, in Case C's words
     *  ("18 PEAKS, LARGEST 22.45 mV AT 100 Hz"). */
    runWords: string;
    floorVolts: number;
    floorText: string;
    floorDb: number;
    floorLine: readonly { hz: number; db: number }[];
    axis: { minHz: number; maxHz: number; minDb: number; maxDb: number };
    /** The largest line (at the ripple's own frequency), or null with POWER OFF. */
    largest: SpectrumPeak16 | null;
  };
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

export type Scene16 = Scene16Ripple | Scene16Spectrum | Scene16Regulator;

export type Model16 = { states: string[]; refused?: boolean; bezel: BezelItem[]; summary: string; keyHere?: boolean[]; scene: Scene16 };

// ── the drawings ─────────────────────────────────────────────────────────

/** Every wire's look: lit while POWER is ON. */
const wireLook = (powered: boolean): WireLook => (powered ? 'live' : 'normal');

/** The words beside C1 when it is worn: the value left in it (the part keeps its marked value on the drawing). */
export const weakCapWords = (actualLabel: string): string => `${actualLabel} LEFT`;

/**
 * RIPPLE and SPECTRUM views: RECT (the rectifier, a kit block, with the LINE frequency it is fed written inside; its
 * wall-power lead on the left is not drawn further), its + leg along the top rail to C1 (turned 90°: + at the top) and
 * the LOAD (a kit block turned 90°), its − leg down to the return along the bottom with REF on it. C1 keeps its MARKED
 * value; a worn C1 gets the words "100 µF LEFT" beside it. With POWER ON the rail carries its 9 V tag (the level it
 * charges to at each recharge). The probe sits on the rail and its clip on the return: the scope or the spectrum beside
 * the drawing shows what that probe reads.
 */
export function sheet16Ripple(s: { powered: boolean; lineLabel: string; capLabel: string; loadLabel: string; weakWords?: string; railLabel?: string }): Sheet {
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
  if (s.railLabel) tags.push({ at: { x: 9.5, y: 2 }, text: s.railLabel, kind: 'volts', side: 'above' });
  if (s.weakWords) tags.push({ at: { x: 8, y: 5.5 }, text: s.weakWords, kind: 'note', side: 'left' });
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

/** The least volts-per-division step, from the scope's starting setting up, that keeps the whole trace on the screen. */
function voltsPerDivFor(samples: readonly number[]): number {
  const most = samples.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  const half = SCOPE_16.divsY / 2;
  return VOLTS_DIV_STEPS_V.find((s) => s >= SCOPE_16.voltsPerDiv - 1e-12 && most <= half * s + 1e-12) ?? VOLTS_DIV_STEPS_V[VOLTS_DIV_STEPS_V.length - 1]!;
}

/** "18 PEAKS" with the largest line's level under it, in Case C's words for a long run (benches/caseCModel.ts). */
function peaksCell(count: number, largest: SpectrumPeak16 | null): { v: string; sub?: string } {
  if (count === 0 || !largest) return { v: 'NONE' };
  return { v: count === 1 ? '1 PEAK' : `${count} PEAKS`, sub: `LARGEST ${largest.levelText}` };
}

/** The LOAD readout: the current through the load, and with POWER OFF 0 mA with the knob's setting under it (CG-4-020). */
function loadCell(powered: boolean, loadLabel: string, flex?: number): BezelItem {
  const f = flex ? { flex } : {};
  return powered
    ? { k: 'LOAD', v: loadLabel, ...f, vA11y: `${loadLabel} through the load` }
    : { k: 'LOAD', v: fmtAmps(0), sub: `SET ${loadLabel}`, ...f, vA11y: `no current through the load; the load is set to ${loadLabel}` };
}

// ── the model ────────────────────────────────────────────────────────────

/** KEY lines (figure.key order): RECT, C1, LOAD, SUPPLY, REG, REF, sawtooth trace, P-P, heat mark, CH1 and CLIP,
 *  spectrum, noise floor, the band shading. */
const keyRail = (o: { scope: boolean; trace: boolean; spectrum: boolean }) => [true, true, true, false, false, true, o.scope && o.trace, o.scope && o.trace, false, true, o.spectrum, o.spectrum, o.spectrum];

/** What the RIPPLE and SPECTRUM views share: the rail's settings, the drawing and the ripple. */
function railCommon(v: BenchValues) {
  const powered = isPowered(v);
  const loadA = choose(v, 'load', LOAD_A);
  const capF = choose(v, 'fault', CAP_F);
  const weak = pick(v, 'fault') === 'weak_cap';
  const lineHz = choose(v, 'line', LINE_HZ);
  const rect = rectifier({ mode: 'full', lineHz, diodes: 'ideal' });
  if (!rect.ok) throw new Error(`lesson16Model: rectifier refused ${rect.reason}`);
  const rippleHz = rect.pulseHz;
  const params = { loadAmps: loadA, rippleHz, capacitanceF: capF, model: 'charge_drain' as const };
  const r = reservoirRipple(params);
  if (!r.ok) throw new Error(`lesson16Model: reservoirRipple refused ${r.reason}`);
  const capLabel = fmtFarads(capF);
  const loadLabel = fmtAmps(loadA);
  const ratedLabel = fmtFarads(RESERVOIR_NOMINAL_F);
  const lineLabel = fmtHertz(lineHz);
  const base: RippleBase = {
    powered,
    rect: { label: 'RECT', lineLabel, rippleLabel: fmtHertz(rippleHz) },
    cap: { ratedLabel, actualLabel: capLabel, weak },
    load: { setLabel: loadLabel },
    sheet: sheet16Ripple({
      powered,
      lineLabel,
      capLabel: ratedLabel,
      loadLabel,
      ...(weak ? { weakWords: weakCapWords(capLabel) } : {}),
      ...(powered ? { railLabel: fmtVolts(r.railVolts) } : {}),
    }),
  };
  const state = !powered ? 'e16_off' : weak && loadA > LOAD_A['10_ma']! ? 'e16_beyond' : weak ? 'e16_weak_cap' : loadA > LOAD_A['10_ma']! ? 'e16_ripple_load' : pick(v, 'line') === '60_hz' ? 'e16_ripple_60' : 'e16_ripple_50';
  return { powered, loadA, capF, weak, lineHz, rippleHz, params, r, capLabel, loadLabel, base, state };
}

function rippleView(v: BenchValues): Model16 {
  const c = railCommon(v);
  const { powered, rippleHz, params, r, capLabel, loadLabel, weak, base } = c;
  const tEnd = SCOPE_16.divsX * SCOPE_16.timePerDiv;
  const span = scopeSpan(tEnd);
  const channel = 'CH1 RAIL, AC';
  const scopeBase = (vdiv: number) => ({
    coupling: 'AC' as const,
    divsX: SCOPE_16.divsX,
    divsY: SCOPE_16.divsY,
    timePerDiv: SCOPE_16.timePerDiv,
    voltsPerDiv: vdiv,
    timeLabel: fmtSeconds(SCOPE_16.timePerDiv),
    voltsLabel: fmtVolts(vdiv),
    tRange: [0, tEnd] as const,
    vRange: [-(SCOPE_16.divsY / 2) * vdiv, (SCOPE_16.divsY / 2) * vdiv] as const,
  });

  if (!powered) {
    return {
      states: ['e16_off'],
      bezel: [
        { k: 'P-P', v: fmtVolts(0), vA11y: 'no ripple: 0 volts peak to peak' },
        { k: 'FREQ', v: NO_READING, vA11y: 'no ripple, so no ripple frequency' },
        loadCell(false, loadLabel),
      ],
      summary: `RIPPLE view: the rectified input feeds a ${base.cap.ratedLabel} reservoir capacitor${weak ? ` worn down to ${capLabel}` : ''} and a load set to ${loadLabel}. POWER is OFF, so the scope shows a flat line with no ripple.`,
      keyHere: keyRail({ scope: true, trace: false, spectrum: false }),
      scene: {
        ...base,
        view: 'ripple',
        scope: {
          ...scopeBase(SCOPE_16.voltsPerDiv),
          trace: { t: Array.from({ length: SCOPE_16.points }, (_, i) => (span * i) / (SCOPE_16.points - 1)), v: new Array<number>(SCOPE_16.points).fill(0) },
          samples: new Array<number>(SCOPE_16.points).fill(0),
          channel,
          caption: 'POWER OFF: NO RIPPLE',
          note: '',
          ppLabel: fmtVolts(0),
          freqLabel: NO_READING,
          formulaLabel: '',
          rough: false,
          withheld: false,
        },
      },
    };
  }
  const wave = rippleWave(params, span, SCOPE_16.points);
  if (!wave.ok) throw new Error(`lesson16Model: rippleWave refused ${wave.reason}`);
  const vdiv = voltsPerDivFor(wave.acVolts);
  const rough = !r.approximationHolds;
  const pp = fmtVolts(r.reportedVpp);
  const formula = fmtVolts(r.approxVpp);
  const freq = fmtHertz(rippleHz);
  const zoomed = vdiv !== SCOPE_16.voltsPerDiv;
  return {
    states: [c.state],
    bezel: [
      { k: 'P-P', v: pp, vA11y: `${pp} of ripple peak to peak; the short formula predicts ${formula}` },
      { k: 'FREQ', v: freq, vA11y: `the ripple repeats at ${freq}` },
      loadCell(true, loadLabel),
    ],
    summary: `RIPPLE view: the rectified input feeds a ${base.cap.ratedLabel} reservoir capacitor${weak ? `, worn down to ${capLabel},` : ''} and a ${loadLabel} load, with POWER ON. The scope on AC coupling reads ${pp} of ripple peak to peak, repeating at ${freq}; the short formula predicts ${formula}${rough ? (r.approxVpp > r.railVolts / 2 ? ', which is no guide at all at this size' : ', only a rough guide at this size') : ''}.${zoomed ? ` The scope is set to ${fmtVolts(vdiv)} per division so the whole ripple fits on the screen.` : ''}`,
    keyHere: keyRail({ scope: true, trace: true, spectrum: false }),
    scene: {
      ...base,
      view: 'ripple',
      scope: {
        ...scopeBase(vdiv),
        trace: { t: wave.t, v: wave.acVolts },
        samples: wave.acVolts,
        channel,
        caption: `RIPPLE ${pp} P-P, ${freq}`,
        note: `SHORT FORMULA PREDICTS ${formula}`,
        ppLabel: pp,
        freqLabel: freq,
        formulaLabel: formula,
        rough,
        withheld: false,
      },
    },
  };
}

const toPeak16 = (l: { hz: number; rmsVolts: number }): SpectrumPeak16 => {
  const db = tidy(ampToDb(l.rmsVolts));
  return { hz: l.hz, freqText: fmtHertz(l.hz), rmsVolts: l.rmsVolts, levelText: fmtVolts(l.rmsVolts), db };
};

function spectrumView16(v: BenchValues): Model16 {
  const c = railCommon(v);
  const { powered, params, capLabel, loadLabel, weak, base } = c;
  const floor = {
    floorVolts: CASE_C_NOISE_FLOOR_V,
    floorText: fmtVolts(CASE_C_NOISE_FLOOR_V),
    floorDb: ampToDb(CASE_C_NOISE_FLOOR_V),
    floorLine: noiseFloorLine(),
  };
  if (!powered) {
    return {
      states: ['e16_off'],
      bezel: [
        { k: 'PEAKS', v: 'NONE', flex: SPECTRUM_BEZEL_FLEX_16[0], vA11y: 'no peaks above the noise floor' },
        { k: 'FREQ', v: NO_READING, flex: SPECTRUM_BEZEL_FLEX_16[1], vA11y: 'no line above the noise floor' },
        loadCell(false, loadLabel, SPECTRUM_BEZEL_FLEX_16[2]),
      ],
      summary: `SPECTRUM view: the rectified input feeds a ${base.cap.ratedLabel} reservoir capacitor${weak ? ` worn down to ${capLabel}` : ''} and a load set to ${loadLabel}. POWER is OFF, so the spectrum shows only the noise floor.`,
      keyHere: keyRail({ scope: false, trace: false, spectrum: true }),
      scene: { ...base, view: 'spectrum', spectrum: { peaks: [], under: [], runWords: '', ...floor, axis: SPECTRUM_AXIS_16, largest: null } },
    };
  }
  const sp = rippleSpectrum(params);
  if (!sp.ok) throw new Error(`lesson16Model: rippleSpectrum refused ${sp.reason}`);
  const peaks = sp.lines.filter((l) => l.rmsVolts > CASE_C_NOISE_FLOOR_V).map(toPeak16);
  const under = sp.lines.filter((l) => l.rmsVolts > 0 && l.rmsVolts <= CASE_C_NOISE_FLOOR_V).map((l) => ({ hz: l.hz, db: tidy(ampToDb(l.rmsVolts)) }));
  const largest = peaks.reduce<SpectrumPeak16 | null>((a, b) => (a == null || b.rmsVolts > a.rmsVolts ? b : a), null);
  const axis = largest && largest.db > SPECTRUM_AXIS_16.maxDb ? { ...SPECTRUM_AXIS_16, maxDb: SPECTRUM_TOP_RAISED_DB } : SPECTRUM_AXIS_16;
  const cell = peaksCell(peaks.length, largest);
  const bigText = largest ? largest.levelText : NO_READING;
  const bigAt = largest ? fmtHertz(largest.hz) : NO_READING;
  const runWords = largest ? `${peaks.length} PEAKS, LARGEST ${bigText} AT ${bigAt}` : '';
  // The caption is picked by case (review CG2-B-13 / WK-C-16-03, FX6 round 3): the weak capacitor feeding 100 mA has
  // its own state, so no caption quotes a number another case shows.
  const state =
    c.state === 'e16_ripple_50' || c.state === 'e16_ripple_60' ? 'e16_spectrum' : c.state === 'e16_beyond' ? 'e16_spectrum_huge' : 'e16_spectrum_big';
  return {
    states: [state],
    bezel: [
      { k: 'PEAKS', v: cell.v, ...(cell.sub ? { sub: cell.sub } : {}), flex: SPECTRUM_BEZEL_FLEX_16[0], vA11y: largest ? `${peaks.length} lines above the noise floor; the largest reads ${bigText} RMS` : 'no peaks above the noise floor' },
      { k: 'FREQ', v: bigAt, ...(largest ? { sub: 'LARGEST' } : {}), flex: SPECTRUM_BEZEL_FLEX_16[1], vA11y: largest ? `the largest line stands at ${bigAt}, the ripple's own frequency` : 'no line above the noise floor' },
      loadCell(true, loadLabel, SPECTRUM_BEZEL_FLEX_16[2]),
    ],
    summary: `SPECTRUM view: the rectified input feeds a ${base.cap.ratedLabel} reservoir capacitor${weak ? `, worn down to ${capLabel},` : ''} and a ${loadLabel} load, with POWER ON. ${peaks.length} lines stand above the noise floor, from ${fmtHertz(peaks[0]?.hz ?? 0)} to ${fmtHertz(peaks[peaks.length - 1]?.hz ?? 0)}; the largest stands at ${bigAt}, the ripple's own frequency, and reads ${bigText} RMS.${axis.maxDb !== SPECTRUM_AXIS_16.maxDb ? ` The level axis runs up to ${axis.maxDb} dB so the largest line fits.` : ''}`,
    keyHere: keyRail({ scope: false, trace: false, spectrum: true }),
    scene: { ...base, view: 'spectrum', spectrum: { peaks, under, runWords, ...floor, axis, largest } },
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
        loadCell(false, loadLabel, REG_LOAD_FLEX),
      ],
      summary: `REGULATOR view: the bench supply, set to ${supply.setLabel}, feeds a ${setLabel} regulator and a load set to ${loadLabel}. POWER is OFF: no input, no output and no heat.`,
      keyHere: [false, false, true, true, true, true, false, false, false, false, false, false, false],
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
      loadCell(true, loadLabel, REG_LOAD_FLEX),
    ],
    summary: `REGULATOR view: the bench supply feeds ${inLabel} into a ${setLabel} regulator, which feeds a ${loadLabel} load, with POWER ON. The output reads ${outLabel}${dropout ? `, below its ${setLabel} setting: ${inLabel} at the input leaves less than the ${dropoutLabel} of room the regulator needs. This is called dropout` : ''}. The regulator turns ${heat} into heat.`,
    keyHere: [false, false, true, true, true, true, false, false, true, false, false, false, false],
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
  return inRegulator(v) ? regulatorView(v) : inSpectrum(v) ? spectrumView16(v) : rippleView(v);
}
