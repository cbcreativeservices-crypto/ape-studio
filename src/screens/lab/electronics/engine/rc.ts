/**
 * Electronics Workbench Lab — Lesson 9 (capacitors, coupling and RC time
 * constants): charging and discharging through a resistor, stored energy,
 * part selection (polarity and voltage rating), and a coupling capacitor in a
 * small-signal path.
 *
 * PURE TypeScript, zero React. Node-loadable. Deterministic. SI units inside.
 *
 * MODEL (ideal, closed form; spec §5 "for RC transients use closed-form solutions"):
 *   • An ideal capacitor C (no leakage, no series resistance) and an ideal
 *     resistor R, driven by an ideal step from 0 V to V (charge) or shorted
 *     through R from V (discharge). Leakage and ESR are not modeled.
 *   • Current sign: + = into the capacitor's + plate (charging direction).
 *     Discharge current is therefore negative.
 *   • Coupling capacitor: C in series from a stage that sits at a DC level
 *     (default 4.5 V) into the next stage's input resistance R to 0 V
 *     (default 10 kΩ). 'ok' = ideal capacitor, settled: DC blocked, the signal
 *     passes as a first-order high-pass; 'open' = the capacitor has lost a
 *     connection inside: no signal passes (the next input is held at 0 V by
 *     its resistor); 'short' = the capacitor conducts DC: the DC level passes
 *     too, and the next stage's operating point moves.
 *   • Part choice: a polarized part fitted reversed is refused; a rating at or
 *     below the circuit voltage is refused (HOLD C6, owner 2026-12-20: the
 *     words say "above"). A rating above the circuit voltage fits the model; a real choice leaves margin above it, per the maker's
 *     data sheet (the model gives no universal margin number). No stored-charge
 *     procedure is given anywhere.
 *
 * RANGES: R 100 Ω to 1 MΩ · C 1 nF to 1000 µF · V 0 to 12 V · t 0 to 1000 s ·
 *   curve n 2 to 4096 · coupling: input resistance 1 kΩ to 1 MΩ, f 1 Hz to
 *   100 kHz, signal 0 to 5 V RMS, DC level −12 to +12 V · rating 1 to 100 V,
 *   circuit voltage 0 to 50 V.
 *
 * FORMULAS:
 *   τ = R·C                       (calculator electronics/rcTau, C entered in µF)
 *   charge     v(t) = V·(1 − e^(−t/τ)),  i(t) = (V/R)·e^(−t/τ)
 *   discharge  v(t) = V·e^(−t/τ),        i(t) = −(V/R)·e^(−t/τ)
 *   energy     E = ½·C·V²
 *   coupling cutoff fc = 1 ÷ (2π·R·C) (calculator electronics/rcCutoff);
 *   passed fraction |H| = (f/fc) ÷ √(1 + (f/fc)²)
 *   Spec numbers: 10 kΩ × 10 µF = 0.1 s; 5 V step: 3.1606 V at τ, 4.9663 V at 5τ;
 *   discharge from 5 V: 1.8394 V at τ.
 */
import { WORKSPACES_LEVELS } from '../../calc/workspaces/levels.ts';
import { isFiniteNumber, tidy } from '../../grounding/engine/num.ts';
import { fmtHertz, fmtVolts } from './fmt.ts';
import { calcFunction, checkRange, refuse } from './signal.ts';
import type { Refusal } from './signal.ts';

const RC_TAU = calcFunction(WORKSPACES_LEVELS as never, 'electronics', 'rcTau');
const RC_CUTOFF = calcFunction(WORKSPACES_LEVELS as never, 'electronics', 'rcCutoff');

export const R_RANGE = { min: 100, max: 1_000_000 } as const;
export const C_RANGE = { min: 1e-9, max: 1e-3 } as const;
export const V_RANGE = { min: 0, max: 12 } as const;
export const T_RANGE = { min: 0, max: 1000 } as const;
export const CURVE_N_RANGE = { min: 2, max: 4096 } as const;
export const R_STEPS_OHMS: readonly number[] = [1_000, 10_000, 100_000];
export const C_STEPS_F: readonly number[] = [1e-6, 10e-6, 100e-6];
export const V_STEPS: readonly number[] = [1, 5, 9, 12];
export const TAU_MULTIPLES: readonly number[] = [0, 1, 2, 3, 4, 5];

export type RcMode = 'charge' | 'discharge';
export const RC_MODES: readonly RcMode[] = ['charge', 'discharge'];

const R_MSG = 'Pick a resistor from 100 Ω to 1 MΩ.';
const C_MSG = 'Pick a capacitor from 1 nF to 1000 µF.';
const V_MSG = 'This virtual supply gives 0 V to 12 V.';

function checkRC(R: number, C: number): Refusal | null {
  return checkRange(R, R_RANGE.min, R_RANGE.max, 'r_out_of_range', R_MSG) ?? checkRange(C, C_RANGE.min, C_RANGE.max, 'c_out_of_range', C_MSG);
}

const tauOf = (R: number, C: number): number => tidy(RC_TAU({ r: R, cap: C * 1e6 }, 'TIME CONSTANT τ'));
const cutoffOf = (R: number, C: number): number => RC_CUTOFF({ r: R, cap: C * 1e6 }, 'CUTOFF FREQUENCY (−3 dB)');

/** τ = R·C through the calculator, seconds. */
export function timeConstant(R: number, C: number): { ok: true; tau: number } | Refusal {
  const bad = checkRC(R, C);
  if (bad) return bad;
  const tau = tauOf(R, C);
  if (!isFiniteNumber(tau)) return refuse('not_a_number', 'The calculation could not be completed for these values.');
  return { ok: true, tau };
}

export type RcPoint = {
  ok: true;
  mode: RcMode;
  tau: number;
  t: number;
  /** t ÷ τ */
  tauMultiples: number;
  /** capacitor voltage */
  volts: number;
  /** current, + = charging direction */
  amps: number;
  /** v ÷ V (0 … 1) */
  fractionOfV: number;
};

function checkMode(mode: RcMode): Refusal | null {
  return mode === 'charge' || mode === 'discharge' ? null : refuse('unknown_mode', 'Pick CHARGE or DISCHARGE.');
}

/** Capacitor voltage and current at time t. */
export function rcAt(mode: RcMode, V: number, R: number, C: number, t: number): RcPoint | Refusal {
  const bad =
    checkMode(mode) ??
    checkRange(V, V_RANGE.min, V_RANGE.max, 'v_out_of_range', V_MSG) ??
    checkRC(R, C) ??
    checkRange(t, T_RANGE.min, T_RANGE.max, 't_out_of_range', 'Pick a time from 0 s to 1000 s.');
  if (bad) return bad;
  const tau = tauOf(R, C);
  const e = Math.exp(-t / tau);
  const volts = mode === 'charge' ? V * (1 - e) : V * e;
  const amps = mode === 'charge' ? (V / R) * e : -(V / R) * e;
  return {
    ok: true,
    mode,
    tau,
    t,
    tauMultiples: tidy(t / tau),
    volts: tidy(volts),
    amps: tidy(amps),
    fractionOfV: V > 0 ? tidy(volts / V) : 0,
  };
}

export type RcCurve = {
  ok: true;
  mode: RcMode;
  tau: number;
  /** n times from 0 to tEnd inclusive (shared by both series) */
  t: Float64Array;
  /** the voltage curve (volts), drawn on its own graph */
  voltage: Float64Array;
  /** the current curve (amps), drawn on its own graph */
  current: Float64Array;
};

/** The plotted points: voltage and current as SEPARATE series. */
export function curve(mode: RcMode, V: number, R: number, C: number, tEnd: number, n: number): RcCurve | Refusal {
  const bad =
    checkMode(mode) ??
    checkRange(V, V_RANGE.min, V_RANGE.max, 'v_out_of_range', V_MSG) ??
    checkRC(R, C) ??
    (isFiniteNumber(tEnd) && tEnd > 0 && tEnd <= T_RANGE.max ? null : refuse('t_out_of_range', 'Pick an end time above 0 s and up to 1000 s.')) ??
    (Number.isInteger(n) && n >= CURVE_N_RANGE.min && n <= CURVE_N_RANGE.max ? null : refuse('n_out_of_range', 'The number of points runs from 2 to 4096.'));
  if (bad) return bad;
  const tau = tauOf(R, C);
  const t = new Float64Array(n);
  const voltage = new Float64Array(n);
  const current = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const ti = (i * tEnd) / (n - 1);
    const e = Math.exp(-ti / tau);
    t[i] = ti;
    voltage[i] = mode === 'charge' ? V * (1 - e) : V * e;
    current[i] = mode === 'charge' ? (V / R) * e : -(V / R) * e;
  }
  return { ok: true, mode, tau, t, voltage, current };
}

/** E = ½·C·V², joules. */
export function storedEnergy(C: number, V: number): { ok: true; joules: number } | Refusal {
  const bad = checkRange(C, C_RANGE.min, C_RANGE.max, 'c_out_of_range', C_MSG) ?? checkRange(V, V_RANGE.min, V_RANGE.max, 'v_out_of_range', V_MSG);
  if (bad) return bad;
  return { ok: true, joules: tidy(0.5 * C * V * V) };
}

/* ══ part choice ════════════════════════════════════════════════════════ */

export type Orientation = 'correct' | 'reversed';
export const MARGIN_NOTE =
  "A real choice leaves a margin between the circuit voltage and the part's rating. How much margin comes from the maker's data sheet for that part.";

export function capacitorFit(p: {
  polarized: boolean;
  orientation: Orientation;
  ratedVolts: number;
  circuitVolts: number;
}): { ok: true; fits: true; note: string } | Refusal {
  const bad =
    (typeof p?.polarized === 'boolean' ? null : refuse('not_a_number', 'Say whether the part is polarized.')) ??
    (p.orientation === 'correct' || p.orientation === 'reversed' ? null : refuse('unknown_orientation', 'Pick the right way round or reversed.')) ??
    checkRange(p.ratedVolts, 1, 100, 'rating_out_of_range', 'The parts on this bench are rated from 1 V to 100 V.') ??
    checkRange(p.circuitVolts, 0, 50, 'circuit_volts_out_of_range', 'The circuits on this bench run from 0 V to 50 V.');
  if (bad) return bad;
  if (p.polarized && p.orientation === 'reversed') {
    return refuse(
      'reversed_polarity',
      'This capacitor is polarized (it has a + lead and a − lead), and it is fitted the wrong way round. A reversed polarized capacitor can fail. Fit it with its + lead toward the higher voltage.',
    );
  }
  if (p.ratedVolts <= p.circuitVolts) {
    return refuse(
      'rating_too_low',
      `This capacitor is rated ${fmtVolts(p.ratedVolts)}, but the circuit puts ${fmtVolts(p.circuitVolts)} across it. A part that is not rated above the circuit voltage can fail. Pick a part rated above ${fmtVolts(p.circuitVolts)}.`,
    );
  }
  return { ok: true, fits: true, note: MARGIN_NOTE };
}

/* ══ coupling capacitor ═════════════════════════════════════════════════ */

export type CouplingState = 'ok' | 'open' | 'short';
export const COUPLING_STATES: readonly CouplingState[] = ['ok', 'open', 'short'];

export type CouplingResult = {
  ok: true;
  state: CouplingState;
  cutoffHz: number;
  /** fraction of the signal that reaches the next stage */
  acRatio: number;
  outSignalRms: number;
  outDcVolts: number;
  passesDc: boolean;
  message: string;
};

export function couplingCap(p: {
  state: CouplingState;
  capFarads?: number;
  inputOhms?: number;
  freq?: number;
  signalRms?: number;
  inputDcVolts?: number;
}): CouplingResult | Refusal {
  const C = p?.capFarads ?? 10e-6;
  const R = p?.inputOhms ?? 10_000;
  const f = p?.freq ?? 1000;
  const sig = p?.signalRms ?? 0.5;
  const dc = p?.inputDcVolts ?? 4.5;
  const bad =
    (COUPLING_STATES.includes(p?.state) ? null : refuse('unknown_state', 'Pick GOOD, OPEN or SHORT for the capacitor.')) ??
    checkRange(C, C_RANGE.min, C_RANGE.max, 'c_out_of_range', C_MSG) ??
    checkRange(R, 1_000, 1_000_000, 'r_out_of_range', 'The next stage input resistance runs from 1 kΩ to 1 MΩ.') ??
    checkRange(f, 1, 100_000, 'freq_out_of_range', 'Pick a frequency from 1 Hz to 100 kHz.') ??
    checkRange(sig, 0, 5, 'signal_out_of_range', 'Pick a signal from 0 V to 5 V RMS.') ??
    checkRange(dc, -12, 12, 'dc_out_of_range', 'Pick a DC level from −12 V to +12 V.');
  if (bad) return bad;
  const fc = cutoffOf(R, C);
  if (!isFiniteNumber(fc)) return refuse('not_a_number', 'The calculation could not be completed for these values.');
  const x = f / fc;
  const pass = x / Math.sqrt(1 + x * x);
  if (p.state === 'ok') {
    return {
      ok: true,
      state: 'ok',
      cutoffHz: tidy(fc),
      acRatio: tidy(pass),
      outSignalRms: tidy(sig * pass),
      outDcVolts: 0,
      passesDc: false,
      message: `The capacitor blocks the ${fmtVolts(dc)} DC level, so the next stage sits at 0 V DC. The signal passes: frequencies well above the cutoff, about ${fmtHertz(fc)} here, get through almost unchanged.`,
    };
  }
  if (p.state === 'open') {
    return {
      ok: true,
      state: 'open',
      cutoffHz: tidy(fc),
      acRatio: 0,
      outSignalRms: 0,
      outDcVolts: 0,
      passesDc: false,
      message: 'The capacitor has lost a connection inside (an open), so nothing passes. The next stage input sits at 0 V, held there by its own resistor, with no signal.',
    };
  }
  return {
    ok: true,
    state: 'short',
    cutoffHz: tidy(fc),
    acRatio: 1,
    outSignalRms: tidy(sig),
    outDcVolts: tidy(dc),
    passesDc: true,
    message: `The capacitor conducts straight through (a short), so the ${fmtVolts(dc)} DC level reaches the next stage along with the signal. That DC moves the next stage away from its operating point (the steady DC level the stage is designed to rest at).`,
  };
}
