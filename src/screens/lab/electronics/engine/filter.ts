/**
 * Electronics Workbench Lab — Lesson 11 (passive filters): first-order RC
 * low-pass and high-pass, their magnitude and phase, a 20 Hz to 20 kHz sweep,
 * and the same filters with a finite load.
 *
 * PURE TypeScript, zero React. Node-loadable. Deterministic. SI units inside.
 *
 * MODEL (ideal): an ideal voltage source (0 Ω) drives series element → output
 * node → shunt element to 0 V. Ideal R and C. The load, when present, is a
 * resistor RL from the output to 0 V. A loudspeaker is NOT a constant
 * resistor; this is an electrical model only, not an acoustic response.
 *
 *   LOW-PASS  (R in series, C from the output to 0 V; output across C)
 *     unloaded  H(jω) = 1 ÷ (1 + jωRC)
 *               |H| = 1 ÷ √(1 + (f/fc)²),   phase = −atan(f/fc),   fc = 1 ÷ (2πRC)
 *     loaded by RL across C:
 *               Z = RL ∥ (1/jωC) = RL ÷ (1 + jωRL·C)
 *               H = Z ÷ (R + Z) = RL ÷ (R + RL + jωR·RL·C)
 *                 = k ÷ (1 + jω(R∥RL)·C),   k = RL ÷ (R + RL)
 *               so the passband gain drops to k and the ACTUAL cutoff is
 *               fc' = 1 ÷ (2π·(R∥RL)·C)   (higher than fc).
 *               |H| = k ÷ √(1 + (f/fc')²),  phase = −atan(f/fc')
 *
 *   HIGH-PASS (C in series, R from the output to 0 V; output across R)
 *     unloaded  H(jω) = jωRC ÷ (1 + jωRC)
 *               |H| = (f/fc) ÷ √(1 + (f/fc)²),  phase = 90° − atan(f/fc)  (f > 0)
 *     loaded by RL across R: the shunt becomes Rp = R∥RL
 *               H = jωRp·C ÷ (1 + jωRp·C)
 *               so the passband gain stays 1 and the ACTUAL cutoff is
 *               fc' = 1 ÷ (2π·Rp·C)   (higher than fc).
 *               |H| = (f/fc') ÷ √(1 + (f/fc')²),  phase = 90° − atan(f/fc')
 *
 *   "Actual cutoff" = the frequency 3.0103 dB below the filter's own passband.
 *   Calculator calls: fc and fc' through electronics/rcCutoff (C in µF),
 *   R∥RL through electronics/parallelR, k through electronics/divider,
 *   decibels through level/ampToDb.
 *   At fc (unloaded): 0.7071, −3.0103 dB, −45° (low-pass) / +45° (high-pass).
 *   Far from fc the slope approaches 6.02 dB per octave (20·log10 2).
 *   Spec numbers: 1 kΩ + 100 nF = 1591.55 Hz.
 *
 * RANGES: R 100 Ω to 100 kΩ · C 1 nF to 10 µF · load 100 Ω to 1 MΩ or none ·
 *   frequencies 1 Hz to 100 kHz (at most 4096 per call) · sweep 20 Hz to
 *   20 kHz, n 2 to 2001 log-spaced points.
 */
import { WORKSPACES_LEVELS } from '../../calc/workspaces/levels.ts';
import { isFiniteNumber, tidy } from '../../grounding/engine/num.ts';
import { ampToDb, calcFunction, checkRange, dividerRatio, refuse } from './signal.ts';
import type { Refusal } from './signal.ts';

const RC_CUTOFF = calcFunction(WORKSPACES_LEVELS as never, 'electronics', 'rcCutoff');
const PARALLEL = calcFunction(WORKSPACES_LEVELS as never, 'electronics', 'parallelR');
const cutoffOf = (R: number, C: number): number => RC_CUTOFF({ r: R, cap: C * 1e6 }, 'CUTOFF FREQUENCY (−3 dB)');

export type FilterType = 'low_pass' | 'high_pass';
export const FILTER_TYPES: readonly FilterType[] = ['low_pass', 'high_pass'];

export const R_RANGE = { min: 100, max: 100_000 } as const;
export const C_RANGE = { min: 1e-9, max: 10e-6 } as const;
export const LOAD_RANGE = { min: 100, max: 1_000_000 } as const;
export const FREQ_RANGE = { min: 1, max: 100_000 } as const;
export const SWEEP_RANGE = { min: 20, max: 20_000 } as const;
export const SWEEP_N_RANGE = { min: 2, max: 2001 } as const;
export const R_STEPS_OHMS: readonly number[] = [100, 1_000, 10_000, 100_000];
export const C_STEPS_F: readonly number[] = [1e-9, 10e-9, 100e-9, 1e-6, 10e-6];
export const LOAD_STEPS_OHMS: readonly number[] = [1_000, 10_000, 100_000];

export type FilterPoint = { freq: number; magnitude: number; db: number; phaseDeg: number };

export type FilterResponse = {
  ok: true;
  type: FilterType;
  R: number;
  C: number;
  loadOhms: number | null;
  /** the unloaded formula's cutoff, 1 ÷ (2πRC) */
  cutoffHz: number;
  /** the cutoff this circuit really has (equals cutoffHz with no load) */
  actualCutoffHz: number;
  /** gain well inside the passband (low-pass loaded: RL ÷ (R + RL); else 1) */
  passbandGain: number;
  passbandDb: number;
  /** the response at the unloaded cutoff frequency */
  atUnloadedCutoff: FilterPoint;
  points: FilterPoint[];
};

function checkFilter(type: FilterType, R: number, C: number, loadOhms?: number): Refusal | null {
  return (
    (type === 'low_pass' || type === 'high_pass' ? null : refuse('unknown_type', 'Pick LOW-PASS or HIGH-PASS.')) ??
    checkRange(R, R_RANGE.min, R_RANGE.max, 'r_out_of_range', 'Pick a resistor from 100 Ω to 100 kΩ.') ??
    checkRange(C, C_RANGE.min, C_RANGE.max, 'c_out_of_range', 'Pick a capacitor from 1 nF to 10 µF.') ??
    (loadOhms === undefined ? null : checkRange(loadOhms, LOAD_RANGE.min, LOAD_RANGE.max, 'load_out_of_range', 'Pick a load from 100 Ω to 1 MΩ, or no load.'))
  );
}

type Shape = { type: FilterType; k: number; fcA: number };

function shapeOf(type: FilterType, R: number, C: number, loadOhms?: number): Shape {
  if (loadOhms === undefined) return { type, k: 1, fcA: cutoffOf(R, C) };
  const rp = PARALLEL({ rlist: [R, loadOhms] }, 'TOTAL RESISTANCE');
  return { type, k: type === 'low_pass' ? dividerRatio(R, loadOhms) : 1, fcA: cutoffOf(rp, C) };
}

function pointAt(s: Shape, f: number): FilterPoint {
  const x = f / s.fcA;
  const root = Math.sqrt(1 + x * x);
  const atanDeg = (Math.atan(x) * 180) / Math.PI;
  const magnitude = s.type === 'low_pass' ? s.k / root : x / root;
  const phaseDeg = s.type === 'low_pass' ? -atanDeg : 90 - atanDeg;
  return { freq: f, magnitude: tidy(magnitude), db: tidy(ampToDb(magnitude)), phaseDeg: tidy(phaseDeg) };
}

/** Magnitude, dB and phase at each frequency (with the load when given). */
export function response(type: FilterType, R: number, C: number, freqs: readonly number[], loadOhms?: number): FilterResponse | Refusal {
  const bad =
    checkFilter(type, R, C, loadOhms) ??
    (Array.isArray(freqs) && freqs.length >= 1 && freqs.length <= 4096
      ? null
      : refuse('freqs_out_of_range', 'Give from 1 to 4096 frequencies.'));
  if (bad) return bad;
  for (const f of freqs) {
    const b = checkRange(f, FREQ_RANGE.min, FREQ_RANGE.max, 'freq_out_of_range', 'Pick frequencies from 1 Hz to 100 kHz.');
    if (b) return b;
  }
  const s = shapeOf(type, R, C, loadOhms);
  const fc = cutoffOf(R, C);
  if (!isFiniteNumber(s.fcA) || !isFiniteNumber(s.k) || !isFiniteNumber(fc)) {
    return refuse('not_a_number', 'The calculation could not be completed for these values.');
  }
  const points = freqs.map((f) => pointAt(s, f));
  for (const p of points) {
    if (!isFiniteNumber(p.magnitude) || !isFiniteNumber(p.db) || !isFiniteNumber(p.phaseDeg)) {
      return refuse('not_a_number', 'The calculation could not be completed for these values.');
    }
  }
  return {
    ok: true,
    type,
    R,
    C,
    loadOhms: loadOhms ?? null,
    cutoffHz: tidy(fc),
    actualCutoffHz: tidy(s.fcA),
    passbandGain: tidy(s.k),
    passbandDb: tidy(ampToDb(s.k)),
    atUnloadedCutoff: pointAt(s, fc),
    points,
  };
}

/** n log-spaced frequencies from 20 Hz to 20 kHz, both ends included. */
export function sweepFrequencies(n: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(tidy(SWEEP_RANGE.min * (SWEEP_RANGE.max / SWEEP_RANGE.min) ** (i / (n - 1))));
  return out;
}

/** The response over 20 Hz to 20 kHz, n log-spaced points (default 61). */
export function sweep(type: FilterType, R: number, C: number, loadOhms?: number, n = 61): FilterResponse | Refusal {
  if (!(Number.isInteger(n) && n >= SWEEP_N_RANGE.min && n <= SWEEP_N_RANGE.max)) {
    return refuse('n_out_of_range', 'A sweep has from 2 to 2001 points.');
  }
  return response(type, R, C, sweepFrequencies(n), loadOhms);
}

/** dB change from f to 2f (one octave); about −6.02 far above a low-pass
 *  cutoff and about +6.02 far below a high-pass cutoff. */
export function octaveSlope(type: FilterType, R: number, C: number, f: number, loadOhms?: number): { ok: true; dbPerOctave: number } | Refusal {
  const bad = checkFilter(type, R, C, loadOhms) ?? checkRange(f, 1, 50_000, 'freq_out_of_range', 'Pick a frequency from 1 Hz to 50 kHz.');
  if (bad) return bad;
  const s = shapeOf(type, R, C, loadOhms);
  return { ok: true, dbPerOctave: tidy(pointAt(s, 2 * f).db - pointAt(s, f).db) };
}
