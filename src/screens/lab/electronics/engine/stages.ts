/**
 * Electronics Workbench Lab — Lesson 15 (preamps, buffers, summing and output
 * stages).
 *
 * PURE TypeScript, zero React / React Native. Node-loadable. SI units inside.
 * TEACHING models; each assumed value is a named exported constant marked
 * "assumed for this model" and is echoed in the result.
 *
 * 1. INVERTING SUMMING AMPLIFIER (ideal op-amp, no output limits here).
 *    Coherent sines of one frequency, input i = peak_i × sin(2π f t + φ_i),
 *    as phasors P_i = peak_i ∠ φ_i:
 *      Vout = −Rf × Σ (P_i ÷ R_i)
 *    Two 0.1 V peak in-phase inputs through 10 kΩ each, Rf 10 kΩ → 0.2 V peak,
 *    inverted (−0.2 V peak; output phase 180°). 180° apart → 0 V (cancel).
 *    Ranges: 1 to 4 inputs; peak 0 to 1 V; phase −360° to 360°;
 *    Ri and Rf 1 kΩ to 100 kΩ; wave frequency 20 Hz to 20 kHz.
 * 2. UNCORRELATED SOURCES (noise, unrelated signals) add as POWER:
 *      Vout(RMS) = Rf × √( Σ (Vi(RMS) ÷ Ri)² )
 *    exported separately (uncorrelatedSum) with its formula, next to the
 *    coherent in-phase sum Rf × Σ Vi ÷ Ri for comparison.
 *    Range: Vi(RMS) 0 to 1 V.
 * 3. DIFFERENTIAL RECEIVER (ideal: unity differential gain).
 *      V+ = s+ + Vcm, V− = s− + Vcm; difference = V+ − V−
 *    s+ = +0.1 V, s− = −0.1 V, Vcm = +0.2 V on both → difference 0.2 V.
 *    Optional finite common-mode rejection ratio CMRR (dB), explicit model:
 *      out = (V+ − V−) + Vcm_avg × 10^(−CMRR ÷ 20),  Vcm_avg = (V+ + V−) ÷ 2
 *    The 10^(−CMRR ÷ 20) ratio comes from the Calculator Lab's
 *    'level' → 'dbToAmp' (CALLED). Ranges: signals −1 to 1 V; common mode −5 to
 *    5 V; CMRR 20 to 120 dB, or null for ideal.
 * 4. SOURCE LOADING: a high-impedance instrument source modeled as an ideal
 *    voltage source behind INSTRUMENT_SOURCE_OHMS (a plain resistor stands in
 *    for a pickup whose real impedance changes with frequency; assumed for
 *    this model) into a low input impedance (LOW_INPUT_OHMS, assumed),
 *    directly or through a buffer (unity gain, input impedance
 *    BUFFER_INPUT_OHMS, assumed; ideal 0 Ω output). Kept level = R_load ÷
 *    (R_source + R_load), from the Calculator Lab's 'electronics' → 'divider'
 *    (CALLED); in decibels through 'level' → 'ampToDb' (CALLED).
 *      100 kΩ into 10 kΩ directly → 0.0909 (−20.83 dB);
 *      through the buffer → 0.9901 (−0.0864 dB).
 *    The lesson passes its own values (Lesson 15: a 100 mV source behind
 *    10 kΩ into a 10 kΩ input → 50 mV; through a 1 MΩ buffer → 99.01 mV):
 *      loadVolts = sourceVolts × kept ratio.
 *    Ranges: source 100 Ω to 1 MΩ; load 1 kΩ to 10 MΩ; buffer input 10 kΩ to
 *    100 MΩ; source level 0 to 10 V (default 1 V).
 *    differentialWave draws section 3 over time (a sine signal, opposite on the
 *    two wires, plus the common mode on both).
 * 5. OUTPUT LOAD CHECK: an output stage is specified to drive a load at least
 *    minLoadOhms (default STAGE_MIN_LOAD_OHMS, assumed). A lower load is the
 *    lesson's fault 'too_low'. Ranges: load 1 Ω to 10 MΩ; minimum 1 Ω to 100 kΩ.
 */
import { WORKSPACES_LEVELS } from '../../calc/workspaces/levels.ts';
import { isFiniteNumber, tidy } from '../../grounding/engine/num.ts';
import { checkWave, timeAxis, type Refusal } from './diode.ts';
import { fmtOhms } from './fmt.ts';

export type { Refusal };

function calcFn(wsId: string, key: string) {
  const ws = WORKSPACES_LEVELS.find((w) => w.id === wsId);
  const fn = ws?.functions.find((f) => f.key === key);
  if (!fn) throw new Error(`electronics stages: calculator '${wsId}/${key}' not found`);
  return fn;
}
const DIVIDER_FN = calcFn('electronics', 'divider');
const AMP_TO_DB_FN = calcFn('level', 'ampToDb');
const DB_TO_AMP_FN = calcFn('level', 'dbToAmp');

function pick(out: ReadonlyArray<{ label: string }>, label: string): number {
  const o = out.find((x) => x.label === label) as { value?: unknown } | undefined;
  return o && typeof o.value === 'number' ? o.value : NaN;
}
const dividerRatio = (r1: number, r2: number): number => pick(DIVIDER_FN.compute({ vin: 1, r1, r2 }), 'OUTPUT VOLTAGE');
const ampToDb = (ratio: number): number => pick(AMP_TO_DB_FN.compute({ ampRatio: ratio }), 'LEVEL CHANGE');
const dbToAmp = (db: number): number => pick(DB_TO_AMP_FN.compute({ dbAmp: db }), 'AMPLITUDE RATIO');

export const STAGE_R_RANGE = { min: 1_000, max: 100_000 } as const;
export const SUM_PEAK_RANGE = { min: 0, max: 1 } as const;
export const SUM_PHASE_RANGE = { min: -360, max: 360 } as const;
export const SUM_MAX_INPUTS = 4;
export const STAGE_FREQ_RANGE = { min: 20, max: 20_000 } as const;

// ── 1. Coherent summing ────────────────────────────────────────────────────
/** `freqHz` is used by summingWave only (unrelated sources of different frequencies, Lesson 15's DIFFERENT SIGNALS);
 *  summingAmp's phasor sum holds for inputs of ONE frequency and ignores it. */
export type SumInput = { peak: number; phaseDeg: number; rOhms: number; freqHz?: number };
export type SummingParams = { rf: number; inputs: SumInput[] };
export type SummingOk = {
  ok: true;
  model: 'ideal';
  formula: string;
  rf: number;
  /** Output phasor (peak volts): real and imaginary parts. */
  outRe: number;
  outIm: number;
  /** Output peak (magnitude, never negative). */
  outputPeak: number;
  /** Output phase in degrees, −180 < phase ≤ 180 (180 = inverted). 0 when the output is 0. */
  outputPhaseDeg: number;
  /** Output peak signed against input 1: −0.2 means "0.2 V peak, inverted against input 1". */
  signedPeakVsInput1: number;
  cancelled: boolean;
};

function checkSumming(p: SummingParams): Refusal | null {
  if (!p || !Array.isArray(p.inputs) || p.inputs.length < 1 || p.inputs.length > SUM_MAX_INPUTS) {
    return { ok: false, reason: 'input_count_out_of_range', message: 'The mixer in this model has 1 to 4 inputs.' };
  }
  if (!isFiniteNumber(p.rf)) return { ok: false, reason: 'not_a_number', message: 'Pick a value for Rf from the keys.' };
  if (p.rf < STAGE_R_RANGE.min || p.rf > STAGE_R_RANGE.max) {
    return { ok: false, reason: 'resistor_out_of_range', message: 'Rf runs from 1 kΩ to 100 kΩ in this model.' };
  }
  for (const i of p.inputs) {
    if (!i || !isFiniteNumber(i.peak) || !isFiniteNumber(i.phaseDeg) || !isFiniteNumber(i.rOhms)) {
      return { ok: false, reason: 'not_a_number', message: 'Pick a level, a phase and a resistor for every input.' };
    }
    if (i.peak < SUM_PEAK_RANGE.min || i.peak > SUM_PEAK_RANGE.max) {
      return { ok: false, reason: 'input_out_of_range', message: 'Each input runs from 0 V to 1 V peak in this model.' };
    }
    if (i.phaseDeg < SUM_PHASE_RANGE.min || i.phaseDeg > SUM_PHASE_RANGE.max) {
      return { ok: false, reason: 'phase_out_of_range', message: 'Each input’s phase runs from −360° to 360°.' };
    }
    if (i.rOhms < STAGE_R_RANGE.min || i.rOhms > STAGE_R_RANGE.max) {
      return { ok: false, reason: 'resistor_out_of_range', message: 'Each input resistor runs from 1 kΩ to 100 kΩ in this model.' };
    }
  }
  return null;
}

const rad = (deg: number): number => (deg * Math.PI) / 180;
/** Rounds values within 1e-12 V of zero to exactly 0 (phasor round-off). */
const zap = (x: number): number => (Math.abs(x) < 1e-12 ? 0 : tidy(x));

export function summingAmp(p: SummingParams): SummingOk | Refusal {
  const bad = checkSumming(p);
  if (bad) return bad;
  let re = 0;
  let im = 0;
  for (const i of p.inputs) {
    re += (i.peak / i.rOhms) * Math.cos(rad(i.phaseDeg));
    im += (i.peak / i.rOhms) * Math.sin(rad(i.phaseDeg));
  }
  const oRe = zap(-p.rf * re);
  const oIm = zap(-p.rf * im);
  const mag = zap(Math.hypot(oRe, oIm));
  let phase = mag === 0 ? 0 : (Math.atan2(oIm, oRe) * 180) / Math.PI;
  if (phase <= -180) phase += 360;
  const ph1 = rad(p.inputs[0].phaseDeg);
  const signed = zap(oRe * Math.cos(ph1) + oIm * Math.sin(ph1));
  return {
    ok: true,
    model: 'ideal',
    formula: 'Vout = −Rf × Σ (Vi ÷ Ri), with each Vi a peak and a phase',
    rf: p.rf,
    outRe: oRe,
    outIm: oIm,
    outputPeak: mag,
    outputPhaseDeg: zap(phase),
    signedPeakVsInput1: signed,
    cancelled: mag === 0,
  };
}

export type SummingWave = { ok: true; t: number[]; inputs: number[][]; output: number[] };

export function summingWave(p: SummingParams, tEnd: number, n: number, freqHz = 1000): SummingWave | Refusal {
  const bad = checkSumming(p) ?? checkWave(tEnd, n);
  if (bad) return bad;
  for (const f of [freqHz, ...p.inputs.map((i) => i.freqHz ?? freqHz)]) {
    if (!isFiniteNumber(f) || f < STAGE_FREQ_RANGE.min || f > STAGE_FREQ_RANGE.max) {
      return { ok: false, reason: 'frequency_out_of_range', message: 'The signal frequency runs from 20 Hz to 20 kHz.' };
    }
  }
  const t = timeAxis(tEnd, n);
  const inputs: number[][] = p.inputs.map(() => []);
  const output: number[] = [];
  for (const x of t) {
    let sum = 0;
    p.inputs.forEach((i, k) => {
      const v = i.peak * Math.sin(2 * Math.PI * (i.freqHz ?? freqHz) * x + rad(i.phaseDeg));
      inputs[k].push(v);
      sum += v / i.rOhms;
    });
    output.push(zap(-p.rf * sum));
  }
  return { ok: true, t, inputs, output };
}

// ── 2. Uncorrelated sum ────────────────────────────────────────────────────
export const UNCORRELATED_FORMULA = 'Vout(RMS) = Rf × √( Σ (Vi(RMS) ÷ Ri)² )';
export type UncorrelatedParams = { rf: number; inputs: { rmsVolts: number; rOhms: number }[] };
export type UncorrelatedOk = {
  ok: true;
  model: 'ideal';
  formula: string;
  /** Output RMS when the sources are unrelated (add as power). */
  outputRms: number;
  /** Output RMS if the same sources were coherent and in phase (for comparison). */
  coherentInPhaseRms: number;
};

export function uncorrelatedSum(p: UncorrelatedParams): UncorrelatedOk | Refusal {
  if (!p || !Array.isArray(p.inputs) || p.inputs.length < 1 || p.inputs.length > SUM_MAX_INPUTS) {
    return { ok: false, reason: 'input_count_out_of_range', message: 'The mixer in this model has 1 to 4 inputs.' };
  }
  if (!isFiniteNumber(p.rf) || p.rf < STAGE_R_RANGE.min || p.rf > STAGE_R_RANGE.max) {
    return { ok: false, reason: 'resistor_out_of_range', message: 'Rf runs from 1 kΩ to 100 kΩ in this model.' };
  }
  let sq = 0;
  let lin = 0;
  for (const i of p.inputs) {
    if (!i || !isFiniteNumber(i.rmsVolts) || !isFiniteNumber(i.rOhms)) {
      return { ok: false, reason: 'not_a_number', message: 'Pick a level and a resistor for every input.' };
    }
    if (i.rmsVolts < 0 || i.rmsVolts > 1) return { ok: false, reason: 'input_out_of_range', message: 'Each input runs from 0 V to 1 V RMS in this model.' };
    if (i.rOhms < STAGE_R_RANGE.min || i.rOhms > STAGE_R_RANGE.max) {
      return { ok: false, reason: 'resistor_out_of_range', message: 'Each input resistor runs from 1 kΩ to 100 kΩ in this model.' };
    }
    sq += (i.rmsVolts / i.rOhms) ** 2;
    lin += i.rmsVolts / i.rOhms;
  }
  return { ok: true, model: 'ideal', formula: UNCORRELATED_FORMULA, outputRms: tidy(p.rf * Math.sqrt(sq)), coherentInPhaseRms: tidy(p.rf * lin) };
}

// ── 3. Differential receiver ───────────────────────────────────────────────
export const DIFF_EXAMPLE = { plusSignal: 0.1, minusSignal: -0.1, commonMode: 0.2 } as const;
export const DIFF_CMRR_RANGE_DB = { min: 20, max: 120 } as const;
export type DiffParams = { plusSignal: number; minusSignal: number; commonMode: number; cmrrDb?: number | null };
export type DiffOk = {
  ok: true;
  model: 'ideal' | 'finite_cmrr';
  /** Voltage at the + input (signal + common mode). */
  plusTotal: number;
  minusTotal: number;
  differenceVolts: number;
  /** Average of the two inputs: the common-mode part. */
  commonModeVolts: number;
  idealOutput: number;
  cmrrDb: number | null;
  /** Common-mode part that leaks through (0 for the ideal receiver). */
  leakedCommonMode: number;
  output: number;
  formula: string;
};

export function differentialReceiver(p: DiffParams): DiffOk | Refusal {
  const cmrr = p?.cmrrDb ?? null;
  if (!p || !isFiniteNumber(p.plusSignal) || !isFiniteNumber(p.minusSignal) || !isFiniteNumber(p.commonMode) || (cmrr !== null && !isFiniteNumber(cmrr))) {
    return { ok: false, reason: 'not_a_number', message: 'Pick the two signal parts and the common-mode voltage from the keys.' };
  }
  if (Math.abs(p.plusSignal) > 1 || Math.abs(p.minusSignal) > 1) {
    return { ok: false, reason: 'signal_out_of_range', message: 'Each signal part runs from −1 V to 1 V in this model.' };
  }
  if (Math.abs(p.commonMode) > 5) {
    return { ok: false, reason: 'common_mode_out_of_range', message: 'The common-mode voltage runs from −5 V to 5 V in this model.' };
  }
  if (cmrr !== null && (cmrr < DIFF_CMRR_RANGE_DB.min || cmrr > DIFF_CMRR_RANGE_DB.max)) {
    return { ok: false, reason: 'cmrr_out_of_range', message: 'The common-mode rejection runs from 20 dB to 120 dB in this model.' };
  }
  const vp = p.plusSignal + p.commonMode;
  const vm = p.minusSignal + p.commonMode;
  const diff = vp - vm;
  const cm = (vp + vm) / 2;
  const leak = cmrr === null ? 0 : cm * dbToAmp(-cmrr);
  return {
    ok: true,
    model: cmrr === null ? 'ideal' : 'finite_cmrr',
    plusTotal: tidy(vp),
    minusTotal: tidy(vm),
    differenceVolts: tidy(diff),
    commonModeVolts: tidy(cm),
    idealOutput: tidy(diff),
    cmrrDb: cmrr,
    leakedCommonMode: tidy(leak),
    output: tidy(diff + leak),
    formula: cmrr === null ? 'out = V+ − V−' : 'out = (V+ − V−) + common mode × 10^(−CMRR ÷ 20)',
  };
}

export type DiffWaveParams = { signalPeak: number; commonMode: number; cmrrDb?: number | null };
export type DiffWave = { ok: true; t: number[]; hot: number[]; cold: number[]; output: number[] };

/** A balanced sine over time: hot = +s(t) + Vcm, cold = −s(t) + Vcm, output from differentialReceiver at each instant. */
export function differentialWave(p: DiffWaveParams, tEnd: number, n: number, freqHz = 1000): DiffWave | Refusal {
  const head = differentialReceiver({ plusSignal: p?.signalPeak, minusSignal: -p?.signalPeak, commonMode: p?.commonMode, cmrrDb: p?.cmrrDb ?? null });
  if (!head.ok) return head;
  const bad = checkWave(tEnd, n);
  if (bad) return bad;
  if (!isFiniteNumber(freqHz) || freqHz < STAGE_FREQ_RANGE.min || freqHz > STAGE_FREQ_RANGE.max) {
    return { ok: false, reason: 'frequency_out_of_range', message: 'The signal frequency runs from 20 Hz to 20 kHz.' };
  }
  const t = timeAxis(tEnd, n);
  const hot: number[] = [];
  const cold: number[] = [];
  const output: number[] = [];
  for (const x of t) {
    const s = p.signalPeak * Math.sin(2 * Math.PI * freqHz * x);
    const r = differentialReceiver({ plusSignal: s, minusSignal: -s, commonMode: p.commonMode, cmrrDb: p.cmrrDb ?? null }) as DiffOk;
    hot.push(r.plusTotal);
    cold.push(r.minusTotal);
    output.push(r.output);
  }
  return { ok: true, t, hot, cold, output };
}

// ── 4. Source loading ──────────────────────────────────────────────────────
/** High-impedance instrument source, as a plain resistor. Assumed for this model. */
export const INSTRUMENT_SOURCE_OHMS = 100_000;
/** A low input impedance the instrument is plugged into. Assumed for this model. */
export const LOW_INPUT_OHMS = 10_000;
/** The buffer's input impedance ("very high"). Assumed for this model. */
export const BUFFER_INPUT_OHMS = 10_000_000;
export const LOADING_SOURCE_RANGE = { min: 100, max: 1_000_000 } as const;
export const LOADING_LOAD_RANGE = { min: 1_000, max: 10_000_000 } as const;

export const LOADING_BUFFER_INPUT_RANGE = { min: 10_000, max: 100_000_000 } as const;
export const LOADING_SOURCE_VOLTS_RANGE = { min: 0, max: 10 } as const;

/** `bufferInputOhms` (default BUFFER_INPUT_OHMS) and `sourceVolts` (the source's open-circuit level, default 1 V) are
 *  the lesson's own values where it has them (Lesson 15: 10 kΩ source, 10 kΩ input, 1 MΩ buffer, 100 mV). */
export type LoadingParams = { sourceOhms?: number; loadOhms?: number; buffered: boolean; bufferInputOhms?: number; sourceVolts?: number };
export type LoadingOk = {
  ok: true;
  model: 'simplified';
  sourceOhms: number;
  loadOhms: number;
  buffered: boolean;
  /** What the source sees: the load directly, or the buffer's input. */
  seenOhms: number;
  bufferInputOhms: number | null;
  /** Fraction of the open-circuit level that reaches the load. */
  keptRatio: number;
  keptDb: number;
  /** Level lost, as a positive number of dB. */
  lostDb: number;
  /** The source's open-circuit level, volts. */
  sourceVolts: number;
  /** Volts at the input the source feeds (the load directly, or the buffer's input). With the buffer (gain 1, 0 Ω
   *  output in this model) the load receives the same voltage. */
  loadVolts: number;
};

export function sourceLoading(p: LoadingParams): LoadingOk | Refusal {
  const rs = p?.sourceOhms ?? INSTRUMENT_SOURCE_OHMS;
  const rl = p?.loadOhms ?? LOW_INPUT_OHMS;
  const rb = p?.bufferInputOhms ?? BUFFER_INPUT_OHMS;
  const vs = p?.sourceVolts ?? 1;
  if (!isFiniteNumber(rs) || !isFiniteNumber(rl) || !isFiniteNumber(rb) || !isFiniteNumber(vs) || typeof p?.buffered !== 'boolean') {
    return { ok: false, reason: 'not_a_number', message: 'Pick a source, a load and whether the buffer is in.' };
  }
  if (rs < LOADING_SOURCE_RANGE.min || rs > LOADING_SOURCE_RANGE.max) {
    return { ok: false, reason: 'source_out_of_range', message: 'The source impedance runs from 100 Ω to 1 MΩ in this model.' };
  }
  if (rl < LOADING_LOAD_RANGE.min || rl > LOADING_LOAD_RANGE.max) {
    return { ok: false, reason: 'load_out_of_range', message: 'The load impedance runs from 1 kΩ to 10 MΩ in this model.' };
  }
  if (rb < LOADING_BUFFER_INPUT_RANGE.min || rb > LOADING_BUFFER_INPUT_RANGE.max) {
    return { ok: false, reason: 'buffer_input_out_of_range', message: 'The buffer’s input impedance runs from 10 kΩ to 100 MΩ in this model.' };
  }
  if (vs < LOADING_SOURCE_VOLTS_RANGE.min || vs > LOADING_SOURCE_VOLTS_RANGE.max) {
    return { ok: false, reason: 'source_volts_out_of_range', message: 'The source level runs from 0 V to 10 V in this model.' };
  }
  const seen = p.buffered ? rb : rl;
  const ratio = dividerRatio(rs, seen);
  const db = ampToDb(ratio);
  if (!isFiniteNumber(ratio) || !isFiniteNumber(db)) {
    return { ok: false, reason: 'not_a_number', message: 'The calculation could not be completed for these values.' };
  }
  return {
    ok: true,
    model: 'simplified',
    sourceOhms: rs,
    loadOhms: rl,
    buffered: p.buffered,
    seenOhms: seen,
    bufferInputOhms: p.buffered ? rb : null,
    keptRatio: tidy(ratio),
    keptDb: tidy(db),
    lostDb: tidy(-db),
    sourceVolts: vs,
    loadVolts: tidy(vs * ratio),
  };
}

// ── 5. Output load check ───────────────────────────────────────────────────
/** Lowest load this generic output stage is specified to drive. Assumed for this model. */
export const STAGE_MIN_LOAD_OHMS = 2_000;
export type LoadCheckOk = { ok: true; status: 'within' | 'too_low'; loadOhms: number; minLoadOhms: number; message: string };

export function outputLoadCheck(loadOhms: number, minLoadOhms: number = STAGE_MIN_LOAD_OHMS): LoadCheckOk | Refusal {
  if (!isFiniteNumber(loadOhms) || !isFiniteNumber(minLoadOhms)) {
    return { ok: false, reason: 'not_a_number', message: 'Pick a load from the keys.' };
  }
  if (loadOhms <= 0 || minLoadOhms <= 0) {
    return { ok: false, reason: 'resistance_zero_or_negative', message: 'A load of 0 Ω or less is a short circuit, not a load. The model shows a short only as a warning.' };
  }
  if (loadOhms < 1 || loadOhms > 10_000_000 || minLoadOhms > 100_000) {
    return { ok: false, reason: 'load_out_of_range', message: 'The load runs from 1 Ω to 10 MΩ in this model.' };
  }
  const within = loadOhms >= minLoadOhms;
  return {
    ok: true,
    status: within ? 'within' : 'too_low',
    loadOhms,
    minLoadOhms,
    message: within
      ? `The load is at least the ${fmtOhms(minLoadOhms)} this output stage is specified to drive, so the stage can drive it.`
      : `The load is lower than the ${fmtOhms(minLoadOhms)} this output stage is specified to drive. The stage would have to supply more current than it is meant to, so the output can distort or shut down. A higher load impedance, or a stage made to drive low loads, fixes the mismatch.`,
  };
}
