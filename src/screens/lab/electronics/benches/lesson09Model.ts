/**
 * Electronics Workbench lab, Lesson 9 (capacitors and RC time constants): the
 * PURE half of the bench. Settings → the lesson's true states, the readouts,
 * the spoken summary and a plain-data SCENE. Node-loadable, no React.
 *
 * The lesson's model (data/lesson09.ts header): a 5 V bench supply, a two-way
 * switch (MODE), a 10 kΩ resistor and a 10 µF polarized capacitor; τ = 100 ms
 * (engine/rc.ts rcAt / curve / timeConstant). CHARGE joins the empty
 * capacitor to the supply (POWER OFF: nothing charges it). DISCHARGE always
 * starts from 5 V across the resistor only and ignores POWER. TIME is a
 * slider in milliseconds, 0 to 500 in 10 ms steps, stops at 100 and 500.
 * PART 16 V REVERSED and 4 V RIGHT WAY are always refused (rc.ts capacitorFit):
 * selectable, the refusal shows (readouts NO_READING) until PART is back on
 * 16 V RIGHT WAY; POWER is locked meanwhile. The coupling path (rc.ts
 * couplingCap, with the lesson's levels: 1 kHz, 1 V peak riding on +2.5 V DC,
 * into 10 kΩ through 10 µF) runs only with POWER ON.
 * LOCKS (lead's ruling 4, 2026-12-14): PART is refused while POWER is ON with
 * the words of state e09_refused_power_on; COUPLING CAP takes a fault at any
 * POWER, and going back to GOOD (a repair) is refused while POWER is ON with
 * the words of e09_refused_repair_on. The contract locks a whole key, not one
 * option, so that key is locked while POWER is ON and COUPLING CAP is not GOOD.
 *
 * THE DRAWING (pass 2). At most three panels (rule E3), and three do not fit
 * a phone: BenchStage gives the drawing about 255 dp of a phone's glass, and
 * the schematic, the graph and the scope at their least heights (MIN_H_C1)
 * would leave the graph's plot far under 70 dp (the test proves it). So the drawing is ALWAYS the schematic plus ONE
 * panel below it: the curves, or, while COUPLING CAP is the last control
 * used (`settle09` keeps `last`; POWER leaves it), the small scope of the
 * coupling path in the curves' place.
 *   • the schematic (kit Sheet): the bench supply, the two-way switch drawn as
 *     its two contacts CHARGE and DISCHARGE (MODE closes one and opens the
 *     other: the common point joins the supply or the 0 V return), the
 *     resistor, the polarized capacitor (its + lead toward the resistor; with
 *     16 V REVERSED it is drawn turned round, + toward 0 V). A refused PART
 *     keeps its place with both leads drawn MISSING (dashed): not fitted;
 *   • the curves (GraphPanel): VC solid and I dashed over 0 to 500 ms, each as
 *     a percentage of its largest value (5 V, 500 µA) on one axis, the band τ
 *     over the first time constant, the marker at TIME;
 *   • the coupling scope (ScopePanel): CH1 the earlier stage's output (1 V peak
 *     on 2.5 V DC), CH2 the next stage's input, 1 V/div, 200 µs/div, CH2's
 *     0 V two and a half divisions down so the two never draw over each other.
 */
import type { BezelItem } from '../../rack/rackTypes';
import { isPowered, num, pick, type BenchValues, type DockControl } from '../bench/benchTypes.ts';
import { NO_READING, fmtFarads, fmtHertz, sig } from '../engine/fmt.ts';
import { capacitorFit, couplingCap, curve, rcAt, timeConstant, type CouplingState, type RcMode } from '../engine/rc.ts';
import { capacitiveReactance } from '../engine/reactance.ts';
import { peakFromRms, renderWave, rmsOf } from '../engine/signal.ts';
import { linAxis } from '../art/panels/geometry.ts';
import type { Sheet, SheetPart, SheetTag, SheetWire } from '../art/schematic/sheet.ts';
import { LESSON_09 } from '../data/lesson09.ts';
import {
  FLEX_C1,
  MIN_H_C1,
  amps,
  microAmps,
  captionOf,
  ohms,
  spoken,
  volts,
  type GraphSpec,
  type ModelOut,
  type PanelPlan,
  type ScopeSpec,
} from './lesson08Model.ts';

export const SUPPLY_V_09 = 5;
export const R_09 = 10_000;
export const C_09 = 10e-6;
export const T_END_MS_09 = 500;
/** The coupling path's levels, as the lesson states them. */
export const COUPLING_09 = { freq: 1000, peak: 1, dc: 2.5, inputOhms: 10_000, capFarads: 10e-6 } as const;
/** The coupling scope's settings: 1 V/div, 10 divisions = two periods of 1 kHz, CH2's 0 V 2.5 divisions down. */
export const COUPLING_SCOPE_09 = { voltsPerDiv: 1, timePerDiv: 2 / COUPLING_09.freq / 10, inZeroDiv: 0, outZeroDiv: -2.5, samples: 120 } as const;

/** PART option → the fitted capacitor. */
const PARTS: Readonly<Record<string, { ratedVolts: number; orientation: 'correct' | 'reversed' }>> = {
  v16_right: { ratedVolts: 16, orientation: 'correct' },
  v16_reversed: { ratedVolts: 16, orientation: 'reversed' },
  v4_right: { ratedVolts: 4, orientation: 'correct' },
};
const COUPLING_OF: Readonly<Record<string, CouplingState>> = { good: 'ok', open: 'open', short: 'short' };

export const START_09: BenchValues = { power: 'off', mode: 'charge', time: 0, part: 'v16_right', coupling: 'good' };

/** The id of the last control used that picks the lower view (kept by `settle09`; not a dock control). */
export const LAST_09 = 'last';

/** Remembers which view the learner last asked for: COUPLING CAP shows the coupling scope; MODE, TIME and PART
 *  show the curves. POWER drives both views, so it leaves the view as it is (COUPLING CAP SHORT, then POWER ON,
 *  still shows the scope the guide's NOTICE reads). */
export function settle09(next: BenchValues, changed: string): BenchValues {
  return changed === 'power' ? next : { ...next, [LAST_09]: changed };
}

/** Milliseconds for the TIME lane and the drawing. */
export const msLabel = (ms: number): string => (Number.isFinite(ms) ? `${sig(ms)} ms` : NO_READING);

/** The PART setting's refusal from the engine, or null when the part fits. */
export function partRefusal(v: BenchValues): 'reversed_polarity' | 'rating_too_low' | 'unknown' | null {
  const part = PARTS[pick(v, 'part')];
  if (!part) return 'unknown';
  const fit = capacitorFit({ polarized: true, orientation: part.orientation, ratedVolts: part.ratedVolts, circuitVolts: SUPPLY_V_09 });
  if (fit.ok) return null;
  return fit.reason === 'reversed_polarity' ? 'reversed_polarity' : fit.reason === 'rating_too_low' ? 'rating_too_low' : 'unknown';
}

const PART_POWER_ON_09 = captionOf(LESSON_09, 'e09_refused_power_on');
const REPAIR_POWER_ON_09 = captionOf(LESSON_09, 'e09_refused_repair_on');

export const CONTROLS_09: readonly DockControl[] = [
  {
    id: 'power',
    kind: 'keys',
    lockedWhen: (v) => (partRefusal(v) ? 'The bench has not fitted this PART. Pick 16 V RIGHT WAY on PART first.' : null),
    options: [
      { id: 'off', label: 'OFF' },
      { id: 'on', label: 'ON' },
    ],
  },
  {
    id: 'mode',
    kind: 'keys',
    options: [
      { id: 'charge', label: 'CHARGE' },
      { id: 'discharge', label: 'DISCHARGE' },
    ],
  },
  { id: 'time', kind: 'slider', min: 0, max: T_END_MS_09, steps: 51, stops: [100, 500], format: msLabel },
  {
    id: 'part',
    kind: 'keys',
    // A part change with POWER ON is refused, in the words of state e09_refused_power_on.
    lockedWhen: (v) => (isPowered(v) ? PART_POWER_ON_09 : null),
    options: [
      { id: 'v16_right', label: '16 V RIGHT WAY' },
      { id: 'v16_reversed', label: '16 V REVERSED' },
      { id: 'v4_right', label: '4 V RIGHT WAY' },
    ],
  },
  {
    id: 'coupling',
    kind: 'keys',
    // A fault may go in at either POWER setting; the way back to GOOD is a repair, refused while POWER is ON
    // in the words of state e09_refused_repair_on.
    lockedWhen: (v) => (isPowered(v) && pick(v, 'coupling') !== 'good' ? REPAIR_POWER_ON_09 : null),
    options: [
      { id: 'good', label: 'GOOD' },
      { id: 'open', label: 'OPEN' },
      { id: 'short', label: 'SHORT' },
    ],
  },
];

export const ANCHORS_09: readonly string[] = ['drawing'];

/** The KEY's lines (data/lesson09.ts figure.key), by what each names. */
export const KEY_09 = { plusMinus: 0, cap: 1, resistor: 2, switch: 3, vc: 4, i: 5, tau: 6, ref: 7, missing: 8, ch1: 9, ch2: 10, dot: 11 } as const;
const KEY_LINES_09 = 12;

export type Scene09 = {
  /** Top to bottom: the charging circuit (the guide's `drawing`), then the curves OR the coupling scope. */
  panels: readonly PanelPlan[];
  powered: boolean;
  /** The 5 V bench supply; `on` = POWER ON. */
  supply: { label: string; on: boolean };
  /** Where the two-way switch points: CHARGE joins the supply, DISCHARGE joins only the resistor. */
  switchTo: RcMode;
  resistor: { label: string };
  /** The polarized capacitor (curved plate = − side). `refused` = the bench will not fit this part: drawn in its place
   *  with both leads missing; `reversed` = its + lead faces the 0 V side. */
  capacitor: { valueLabel: string; ratingLabel: string; reversed: boolean; fitted: boolean; refused: null | 'reversed_polarity' | 'rating_too_low' };
  reference: { label: string };
  /** The two curves' numbers; null while a PART is refused (no circuit to plot). */
  graph: null | {
    tau: { ms: number; label: string };
    marker: { ms: number; label: string; vcLabel: string; iLabel: string };
    /** where the VC curve starts: "5 V" discharging, "0 V" charging */
    startLabel: string;
  };
  /** The coupling path: an earlier stage (1 kHz, 1 V peak on +2.5 V DC) into the next stage's 10 kΩ input through the
   *  10 µF coupling capacitor; `running` = POWER ON; `shown` = its scope is on the drawing now. */
  coupling: {
    state: 'good' | 'open' | 'short';
    running: boolean;
    shown: boolean;
    capLabel: string;
    /** the capacitor's opposition at 1 kHz */
    reactanceLabel: string;
    inputLabel: string;
    source: { freqLabel: string; peakLabel: string; dcLabel: string };
    out: { dcLabel: string; signalLabel: string };
  };
};

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

/** Two periods of a sine with a DC offset, evenly spaced over the scope's 10 divisions. */
function scopeSamples(peak: number, offset: number): number[] {
  const tEnd = COUPLING_SCOPE_09.timePerDiv * 10;
  const w = renderWave({ wave: 'sine', freq: COUPLING_09.freq, peak, offset }, 0, tEnd, COUPLING_SCOPE_09.samples);
  return w.ok ? Array.from(w.samples) : new Array<number>(COUPLING_SCOPE_09.samples).fill(0);
}

function couplingScene(state: string, powered: boolean, refusedPart: boolean, shown: boolean) {
  const cs = COUPLING_OF[state] ?? 'ok';
  const rms = rmsOf('sine', COUPLING_09.peak);
  const sigRms = powered && rms.ok ? rms.rms : 0;
  const dcIn = powered ? COUPLING_09.dc : 0;
  const c = couplingCap({ state: cs, capFarads: COUPLING_09.capFarads, inputOhms: COUPLING_09.inputOhms, freq: COUPLING_09.freq, signalRms: sigRms, inputDcVolts: dcIn });
  const outPk = c.ok ? peakFromRms('sine', c.outSignalRms) : null;
  const outPeak = outPk?.ok ? outPk.peak : Number.NaN;
  const outDc = c.ok ? c.outDcVolts : Number.NaN;
  const xc = capacitiveReactance(COUPLING_09.capFarads, COUPLING_09.freq);
  const dcLabel = refusedPart ? NO_READING : volts(outDc);
  const signalLabel = refusedPart ? NO_READING : volts(outPeak);
  const S = COUPLING_SCOPE_09;
  const scope: ScopeSpec = {
    traces: [
      { id: 'in', label: 'CH1 EARLIER STAGE', samples: scopeSamples(powered ? COUPLING_09.peak : 0, dcIn), voltsPerDiv: S.voltsPerDiv, zeroDiv: S.inZeroDiv, ink: 'a' },
      {
        id: 'out',
        label: 'CH2 NEXT STAGE',
        samples: scopeSamples(Number.isFinite(outPeak) ? outPeak : 0, Number.isFinite(outDc) ? outDc : 0),
        voltsPerDiv: S.voltsPerDiv,
        zeroDiv: S.outZeroDiv,
        ink: 'b',
      },
    ],
    timePerDiv: S.timePerDiv,
    caption: `COUPLING CAP ${state === 'open' ? 'OPEN' : state === 'short' ? 'SHORT' : 'GOOD'}`,
  };
  return {
    dcLabel,
    signalLabel,
    scope,
    scene: {
      state: (state === 'open' || state === 'short' ? state : 'good') as 'good' | 'open' | 'short',
      running: powered,
      shown,
      capLabel: fmtFarads(COUPLING_09.capFarads),
      reactanceLabel: xc.ok ? ohms(xc.ohms) : NO_READING,
      inputLabel: ohms(COUPLING_09.inputOhms),
      source: { freqLabel: fmtHertz(COUPLING_09.freq), peakLabel: volts(COUPLING_09.peak), dcLabel: volts(COUPLING_09.dc) },
      out: { dcLabel, signalLabel },
    },
  };
}

/* ── the curves (made once per mode: the same settings give the same scene) ── */

const I_MAX_09 = (() => {
  const full = rcAt('charge', SUPPLY_V_09, R_09, C_09, 0);
  return full.ok ? full.amps : Number.NaN;
})();
const X_TIME_09 = linAxis(0, T_END_MS_09, [0, 100, 200, 300, 400, 500], 'TIME (ms)');
/** One axis carries both curves, each as a percentage of its own largest value: each end label names its scale. */
/** The readout cells' shares: on a 338-wide strip (a 360 dp phone) the longest VC ("676.7 mV") and I ("−452.4 µA")
 *  fit whole beside DC and SIGNAL (EW width ruling 2026-12-15; the test measures every value). */
export const BEZEL_FLEX_09 = { VC: 1.1, I: 1.25, DC: 0.85, SIGNAL: 0.8 } as const;
const Y_LABEL_09 = '% OF EACH CURVE’S FULL SCALE';
const VC_LABEL_09 = `VC, % OF ${volts(SUPPLY_V_09)}`;
const I_LABEL_09 = `I, % OF ${amps(I_MAX_09)}`;
const Y_CHARGE_09 = linAxis(0, 100, [0, 25, 50, 75, 100], Y_LABEL_09);
const Y_DISCHARGE_09 = linAxis(-100, 100, [-100, -50, 0, 50, 100], Y_LABEL_09);

/** VC and I over 0 to 500 ms as percentages of 5 V and 500 µA (the engine's own samples, scaled). */
function curvePoints(mode: RcMode, V: number): { vc: { x: number; y: number }[]; i: { x: number; y: number }[] } | null {
  const c = curve(mode, V, R_09, C_09, T_END_MS_09 / 1000, 101);
  if (!c.ok || !(I_MAX_09 > 0)) return null;
  const vc: { x: number; y: number }[] = [];
  const i: { x: number; y: number }[] = [];
  for (let k = 0; k < c.t.length; k++) {
    const ms = c.t[k]! * 1000;
    vc.push({ x: ms, y: (100 * c.voltage[k]!) / SUPPLY_V_09 });
    i.push({ x: ms, y: (100 * c.current[k]!) / I_MAX_09 });
  }
  return { vc, i };
}

/* ── the schematic (grid units; art/schematic/sheet.ts has the pin table) ── */

const AT_09 = {
  psu: { x: 2, y: 3 },
  charge: { x: 6, y: 1 },
  discharge: { x: 8, y: 3 },
  r: { x: 10, y: 1 },
  c: { x: 12, y: 3 },
  ref: { x: 6, y: 6 },
} as const;
/** 15 columns: one spare right of the capacitor, where "10 µF 16 V" and the VC tag sit on a 338-wide panel. */
const SHEET_09 = { cols: 15, rows: 7 } as const;

export function sheet09(s: { supply: Scene09['supply']; switchTo: RcMode; resistor: Scene09['resistor']; capacitor: Scene09['capacitor']; reference: Scene09['reference'] }, vcLabel: string): Sheet {
  const cap = s.capacitor;
  const missing = cap.fitted ? null : { look: 'missing' as const };
  const parts: SheetPart[] = [
    { id: 'psu', kind: 'supply', at: AT_09.psu, name: 'SUPPLY', value: s.supply.label },
    { id: 's_charge', kind: 'switch', at: AT_09.charge, name: 'CHARGE', closed: s.switchTo === 'charge' },
    { id: 's_discharge', kind: 'switch', at: AT_09.discharge, rot: 90, name: 'DISCHARGE', closed: s.switchTo === 'discharge' },
    { id: 'r', kind: 'resistor', at: AT_09.r, value: s.resistor.label },
    // turned 90°: + at the top (toward the resistor); flipped = turned round, + toward 0 V
    { id: 'c', kind: 'capacitor_polar', at: AT_09.c, rot: 90, ...(cap.reversed ? { flip: true } : null), value: `${cap.valueLabel} ${cap.ratingLabel}` },
    { id: 'ref', kind: 'reference', at: AT_09.ref },
  ];
  const wires: SheetWire[] = [
    { id: 'w_plus', net: 'plus', pts: [{ x: 4, y: 2 }, { x: 4, y: 1 }, { x: 5, y: 1 }] },
    { id: 'w_common', net: 'common', pts: [{ x: 7, y: 1 }, { x: 9, y: 1 }] },
    { id: 'w_dis', net: 'common', pts: [{ x: 8, y: 1 }, { x: 8, y: 2 }] },
    { id: 'w_dis0', net: 'ref', pts: [{ x: 8, y: 4 }, { x: 8, y: 5 }] },
    { id: 'w_ret', net: 'ref', pts: [{ x: 4, y: 4 }, { x: 4, y: 5 }, { x: 8, y: 5 }] },
    { id: 'w_cap', net: 'cap', pts: [{ x: 11, y: 1 }, { x: 12, y: 1 }, { x: 12, y: 2 }], ...missing },
    { id: 'w_cap0', net: 'ref', pts: [{ x: 12, y: 4 }, { x: 12, y: 5 }, { x: 8, y: 5 }], ...missing },
  ];
  const tags: SheetTag[] = [{ at: { x: 5, y: 5 }, text: s.reference.label, kind: 'volts', side: 'below' }];
  if (cap.fitted && vcLabel !== NO_READING) tags.push({ at: { x: 12, y: 1.5 }, text: `VC ${vcLabel}`, kind: 'volts', side: 'right' });
  return { ...SHEET_09, parts, wires, tags };
}

export function model09(v: BenchValues): ModelOut<Scene09> {
  const powered = isPowered(v);
  const mode: RcMode = pick(v, 'mode') === 'discharge' ? 'discharge' : 'charge';
  const ms = num(v, 'time');
  const partId = pick(v, 'part');
  const part = PARTS[partId];
  const refusal = partRefusal(v);
  const coupling = pick(v, 'coupling');
  const scopeShown = pick(v, LAST_09) === 'coupling';
  const tau = timeConstant(R_09, C_09);
  const tauMs = tau.ok ? tau.tau * 1000 : Number.NaN;

  const cpl = couplingScene(coupling, powered, !!refusal, scopeShown);
  const capScene: Scene09['capacitor'] = {
    valueLabel: fmtFarads(C_09),
    ratingLabel: part ? volts(part.ratedVolts) : NO_READING,
    reversed: part?.orientation === 'reversed',
    fitted: !refusal,
    refused: refusal === 'reversed_polarity' || refusal === 'rating_too_low' ? refusal : null,
  };
  const base = {
    powered,
    supply: { label: volts(SUPPLY_V_09), on: powered },
    switchTo: mode,
    resistor: { label: ohms(R_09) },
    capacitor: capScene,
    reference: { label: volts(0) },
    coupling: cpl.scene,
  };
  const scopePanel: PanelPlan = { id: 'coupling', art: 'scope', flex: FLEX_C1.lower, minH: MIN_H_C1[9].scope, scope: cpl.scope };

  const keyHere = new Array<boolean>(KEY_LINES_09).fill(true);
  keyHere[KEY_09.missing] = !!refusal;
  keyHere[KEY_09.ch1] = keyHere[KEY_09.ch2] = scopeShown;
  const curvesOff = () => {
    keyHere[KEY_09.vc] = keyHere[KEY_09.i] = keyHere[KEY_09.tau] = keyHere[KEY_09.dot] = false;
  };

  if (refusal) {
    const state = refusal === 'rating_too_low' ? 'e09_refused_rating' : 'e09_refused_reversed';
    curvesOff(); // no curves while the part is refused
    const sheet = sheet09(base, NO_READING);
    return {
      states: refusal === 'unknown' ? [] : [state],
      refused: true,
      bezel: [
        { k: 'VC', v: NO_READING, vA11y: 'no reading: the bench has not fitted this part', flex: BEZEL_FLEX_09.VC },
        { k: 'I', v: NO_READING, vA11y: 'no reading: the bench has not fitted this part', flex: BEZEL_FLEX_09.I },
        { k: 'DC', v: NO_READING, vA11y: 'no reading', flex: BEZEL_FLEX_09.DC },
        { k: 'SIGNAL', v: NO_READING, vA11y: 'no reading', flex: BEZEL_FLEX_09.SIGNAL },
      ],
      summary: `The bench refuses to fit the ${part ? `${volts(part.ratedVolts)} capacitor${part.orientation === 'reversed' ? ' reversed' : ', because its voltage rating is below the supply’s voltage'}` : 'part'}: it is drawn in its place with its leads missing, and every readout shows no reading. Pick 16 V RIGHT WAY on PART to go on.`,
      keyHere,
      scene: {
        ...base,
        graph: null,
        panels: [{ id: 'circuit', art: 'schematic', flex: FLEX_C1.schematic, minH: MIN_H_C1[9].schematic, anchor: 'drawing', sheet }, ...(scopeShown ? [scopePanel] : [])],
      },
    };
  }

  // DISCHARGE always starts from the 5 V the capacitor holds; CHARGE needs the supply.
  const V = mode === 'discharge' || powered ? SUPPLY_V_09 : 0;
  const pt = rcAt(mode, V, R_09, C_09, ms / 1000);
  const vc = pt.ok ? volts(pt.volts) : NO_READING;
  const i = pt.ok ? microAmps(pt.amps) : NO_READING;
  const pts = curvePoints(mode, V);

  // Every TIME position has words for the curve it shows (FX3, EX-C-009 / CG-2-023): the named times 0, 100 and
  // 500 ms, else the general e09_charging / e09_discharging (as Lesson 8's e08_pot_turning, rule E2).
  const states: string[] = [];
  if (pt.ok) {
    if (mode === 'charge') {
      if (!powered) states.push('e09_off');
      else if (near(ms, 0)) states.push('e09_charge_start');
      else if (near(ms, 100)) states.push('e09_charge_one_tau');
      else if (near(ms, 500)) states.push('e09_charge_five_tau');
      else states.push('e09_charging');
    } else {
      if (!powered) states.push('e09_discharge_power_off');
      if (near(ms, 100)) states.push('e09_discharge_one_tau');
      else if (near(ms, 500)) states.push('e09_discharge_five_tau');
      else states.push('e09_discharging');
    }
  }
  // The coupling path is described only while its scope is on the drawing, or while a coupling FAULT is in (it
  // moves the DC and SIGNAL readouts): a GOOD path that is not drawn gets no words (FX3, CG-2-022).
  if (powered && (scopeShown || coupling !== 'good')) states.push(coupling === 'open' ? 'e09_coupling_open' : coupling === 'short' ? 'e09_coupling_short' : 'e09_coupling_good');

  const bezel: BezelItem[] = [
    { k: 'VC', v: vc, vA11y: `${spoken(vc)} across the capacitor`, flex: BEZEL_FLEX_09.VC },
    { k: 'I', v: i, vA11y: `${spoken(i)} through the resistor${pt.ok && pt.amps < 0 ? ', the opposite way to charging' : ''}`, flex: BEZEL_FLEX_09.I },
    { k: 'DC', v: cpl.dcLabel, vA11y: `${spoken(cpl.dcLabel)} at the next stage's input`, flex: BEZEL_FLEX_09.DC },
    { k: 'SIGNAL', v: cpl.signalLabel, vA11y: `${spoken(cpl.signalLabel)} peak at the next stage's input`, flex: BEZEL_FLEX_09.SIGNAL },
  ];

  const supplyWords = powered ? 'POWER is ON' : 'POWER is OFF';
  const [cW, sW, rW] = [fmtFarads(C_09), volts(SUPPLY_V_09), ohms(R_09)];
  const circuitWords =
    mode === 'charge'
      ? `MODE CHARGE: the switch joins the ${cW} capacitor to the ${sW} supply through the ${rW} resistor. ${supplyWords}.`
      : `MODE DISCHARGE: the switch joins the ${cW} capacitor, charged to ${sW}, across the ${rW} resistor only. ${supplyWords}, which makes no difference here.`;
  const readWords = `At TIME ${msLabel(ms)}, VC reads ${vc} and I reads ${i}.`;
  const cplName = coupling === 'open' ? 'OPEN' : coupling === 'short' ? 'SHORT' : 'GOOD';
  const cplWords = powered
    ? `On the signal path, COUPLING CAP ${cplName}: the next stage's input reads DC ${cpl.dcLabel} and SIGNAL ${cpl.signalLabel} peak.`
    : 'POWER is OFF, so the signal path carries no signal.';
  const viewWords = scopeShown ? 'Below the circuit, a small scope shows the earlier stage on CH1 and the next stage on CH2.' : 'Below the circuit, the graph draws VC and I over 0 to 500 ms.';
  const summary = `${circuitWords} ${readWords} ${cplWords} ${viewWords}`;

  if (scopeShown) curvesOff();
  const graphSpec: GraphSpec | null = pts
    ? {
        x: X_TIME_09,
        y: mode === 'discharge' ? Y_DISCHARGE_09 : Y_CHARGE_09,
        curves: [
          { id: 'vc', label: VC_LABEL_09, points: pts.vc, ink: 'a' },
          { id: 'i', label: I_LABEL_09, points: pts.i, ink: 'b', dashed: true },
        ],
        marker: { x: ms, y: pt.ok ? (100 * pt.volts) / SUPPLY_V_09 : 0, label: `VC ${vc} · I ${i}` },
        bands: [{ x0: 0, x1: tauMs, label: 'τ' }],
      }
    : null;
  const sheet = sheet09(base, vc);
  const lower: PanelPlan[] = scopeShown ? [scopePanel] : graphSpec ? [{ id: 'curves', art: 'graph', flex: FLEX_C1.lower, minH: MIN_H_C1[9].graph, graph: graphSpec }] : [];

  return {
    states,
    bezel,
    summary,
    keyHere,
    scene: {
      ...base,
      panels: [{ id: 'circuit', art: 'schematic', flex: FLEX_C1.schematic, minH: MIN_H_C1[9].schematic, anchor: 'drawing', sheet }, ...lower],
      graph: pts
        ? {
            tau: { ms: tauMs, label: msLabel(tauMs) },
            marker: { ms, label: msLabel(ms), vcLabel: vc, iLabel: i },
            startLabel: volts(mode === 'discharge' ? V : 0),
          }
        : null,
    },
  };
}
