/**
 * Electronics Workbench Lab — Lesson 10 (inductors, transformers and AC
 * impedance): inductive and capacitive reactance, inductor energy, and an
 * ideal transformer with a load.
 *
 * PURE TypeScript, zero React. Node-loadable. Deterministic. SI units inside.
 *
 * MODEL (ideal; every assumption stated):
 *   • Ideal inductor (no winding resistance, no core saturation) and ideal
 *     capacitor. Impedance  Z_L = jωL (magnitude XL, phase +90°),
 *     Z_C = 1 ÷ (jωC) (magnitude Xc, phase −90°), ω = 2πf.
 *   • Ideal transformer: perfect coupling, no losses, no magnetizing current,
 *     unlimited bandwidth, no saturation. Turns ratio N = Np ÷ Ns.
 *       secondary voltage  Vs = Vp ÷ N
 *       secondary current  Is = Vs ÷ RL;  primary current Ip = Is ÷ N  (Is ÷ Ip = N)
 *       reflected load     Zp = N² · RL   (calculator transformer/zFromRatio;
 *                          cross-check N = √(Zp ÷ Zs) with transformer/ratioFromZ)
 *       power              Pin = Vp · Ip = Pout = Vs² ÷ RL (ideal: equal)
 *     With nothing on the secondary (open) no current flows in either winding
 *     and the reflected load is { open: true }.
 *   • A STEADY DC input gives 0 V steady secondary voltage in this model: only
 *     a changing current makes a changing magnetic field, and only a changing
 *     field transfers to the secondary, so the secondary current is 0 A too.
 *     The primary's DC current is set by its winding resistance in a real part
 *     and is not computed here (null).
 *   • An inductor on a source (Lesson 10 bench): AC current I = V ÷ |XL|
 *     (calculator ohmspower/pFromVZ, CURRENT). On STEADY DC an ideal inductor
 *     is a plain wire (0 Ω of reactance): it shorts the source, so the current
 *     is set by the source's current limit, not by the coil (amps null).
 *   • The secondary voltage TRACE (Lesson 10 drawing): AC = the sine at FREQ
 *     with peak Vs·√2 (signal.ts peakFromRms, calculator rmsToPeak), two
 *     periods. STEADY DC = an ILLUSTRATED switch-on pulse: 0 V before the DC
 *     switches on at SWITCH_ON_PULSE.atS, then Vp ÷ N decaying as
 *     e^(−(t − atS) ÷ tauS), over SWITCH_ON_PULSE.windowS. Only its height
 *     (Vp ÷ N, the step the secondary sees at the instant of switch-on) comes
 *     from the model; its width (tauS, assumed) is an illustration: a real
 *     part's pulse is set by its winding resistance and inductance.
 *   • Windings: 'separate' = isolated (the two sides share no wire);
 *     'shared' = an autotransformer (one winding, tapped), not isolated.
 *     Isolating the audio signal is not a statement about electrical safety.
 *
 * RANGES: L 1 µH to 10 H · C 1 nF to 1000 µF · f 1 Hz to 100 kHz ·
 *   inductor current 0 to 1 A · turns 1 to 10 000 each · primary 0 to 10 V ·
 *   load 1 Ω to 1 MΩ or open · source volts on an inductor 0 to 10 V ·
 *   trace points 2 to 4096.
 *
 * FORMULAS: XL = 2π·f·L (calculator electronics/xl, L in mH);
 *   Xc = 1 ÷ (2π·f·C) (calculator electronics/xc, C in µF); E = ½·L·I².
 *   Spec numbers: 10 mH at 1 kHz = 62.83 Ω, at 100 Hz = 6.283 Ω;
 *   2:1 with 1 V RMS in = 0.5 V RMS out; 600 Ω on the secondary = 2.4 kΩ at the primary.
 */
import { WORKSPACES_LEVELS } from '../../calc/workspaces/levels.ts';
import { WORKSPACES_POWER_ELEC } from '../../calc/workspaces/powerElec.ts';
import { isFiniteNumber, tidy } from '../../grounding/engine/num.ts';
import { calcFunction, checkRange, peakFromRms, refuse, renderWave } from './signal.ts';
import type { Refusal } from './signal.ts';

const P_FROM_VZ = calcFunction(WORKSPACES_LEVELS as never, 'ohmspower', 'pFromVZ');
const XL = calcFunction(WORKSPACES_LEVELS as never, 'electronics', 'xl');
const XC = calcFunction(WORKSPACES_LEVELS as never, 'electronics', 'xc');
const Z_FROM_RATIO = calcFunction(WORKSPACES_POWER_ELEC as never, 'transformer', 'zFromRatio');
const RATIO_FROM_Z = calcFunction(WORKSPACES_POWER_ELEC as never, 'transformer', 'ratioFromZ');

export const L_RANGE = { min: 1e-6, max: 10 } as const;
export const C_RANGE = { min: 1e-9, max: 1e-3 } as const;
export const F_RANGE = { min: 1, max: 100_000 } as const;
export const I_RANGE = { min: 0, max: 1 } as const;
export const TURNS_RANGE = { min: 1, max: 10_000 } as const;
export const PRIMARY_V_RANGE = { min: 0, max: 10 } as const;
export const XFMR_LOAD_RANGE = { min: 1, max: 1_000_000 } as const;

export const L_STEPS_H: readonly number[] = [1e-3, 10e-3, 100e-3];
export const F_STEPS_HZ: readonly number[] = [100, 1000, 10_000];
export const TURNS_PRESETS: readonly { np: number; ns: number }[] = [
  { np: 1, ns: 1 },
  { np: 2, ns: 1 },
  { np: 1, ns: 2 },
  { np: 4, ns: 1 },
];
export const XFMR_LOAD_STEPS: readonly (number | 'open')[] = ['open', 150, 600, 10_000];
export const PRIMARY_V_STEPS: readonly number[] = [0.5, 1, 2];

const F_MSG = 'Pick a frequency from 1 Hz to 100 kHz.';
const L_MSG = 'Pick an inductor from 1 µH to 10 H.';
const C_MSG = 'Pick a capacitor from 1 nF to 1000 µF.';

export type Reactance = { ok: true; ohms: number; phaseDeg: number; freq: number };

/** |XL| = 2π·f·L through the calculator; phase +90°. */
export function inductiveReactance(L: number, f: number): Reactance | Refusal {
  const bad = checkRange(L, L_RANGE.min, L_RANGE.max, 'l_out_of_range', L_MSG) ?? checkRange(f, F_RANGE.min, F_RANGE.max, 'freq_out_of_range', F_MSG);
  if (bad) return bad;
  const x = XL({ f, ind: L * 1e3 }, 'INDUCTIVE REACTANCE');
  if (!isFiniteNumber(x)) return refuse('not_a_number', 'The calculation could not be completed for these values.');
  return { ok: true, ohms: tidy(x), phaseDeg: 90, freq: f };
}

/** |Xc| = 1 ÷ (2π·f·C) through the calculator; phase −90°. */
export function capacitiveReactance(C: number, f: number): Reactance | Refusal {
  const bad = checkRange(C, C_RANGE.min, C_RANGE.max, 'c_out_of_range', C_MSG) ?? checkRange(f, F_RANGE.min, F_RANGE.max, 'freq_out_of_range', F_MSG);
  if (bad) return bad;
  const x = XC({ f, cap: C * 1e6 }, 'CAPACITIVE REACTANCE');
  if (!isFiniteNumber(x)) return refuse('not_a_number', 'The calculation could not be completed for these values.');
  return { ok: true, ohms: tidy(x), phaseDeg: -90, freq: f };
}

/** E = ½·L·I², joules. */
export function inductorEnergy(L: number, I: number): { ok: true; joules: number } | Refusal {
  const bad = checkRange(L, L_RANGE.min, L_RANGE.max, 'l_out_of_range', L_MSG) ?? checkRange(I, I_RANGE.min, I_RANGE.max, 'i_out_of_range', 'Pick a current from 0 A to 1 A.');
  if (bad) return bad;
  return { ok: true, joules: tidy(0.5 * L * I * I) };
}

/** N = √(Zp ÷ Zs) through the calculator's transformer/ratioFromZ. */
export function turnsFromImpedances(zp: number, zs: number): { ok: true; turnsRatio: number } | Refusal {
  const msg = 'Pick impedances from 1 Ω to 100 MΩ.';
  const bad = checkRange(zp, 1, 1e8, 'z_out_of_range', msg) ?? checkRange(zs, 1, 1e8, 'z_out_of_range', msg);
  if (bad) return bad;
  return { ok: true, turnsRatio: tidy(RATIO_FROM_Z({ zp, zs }, 'TURNS RATIO (N:1)')) };
}

export type XfmrInput = 'ac' | 'steady_dc';
export type Windings = 'separate' | 'shared';

export const ISOLATION_NOTE_SEPARATE =
  'The two windings share no wire, so the audio signal crosses from one side to the other by magnetism alone. That is isolation of the signal. It is not a statement about electrical safety.';
export const ISOLATION_NOTE_SHARED =
  'In an autotransformer the input and output share one winding, so the two sides are joined by wire and are not isolated from each other.';
export const STEADY_DC_NOTE =
  'A steady DC voltage makes a steady current, and a steady current makes a magnetic field that does not change. Only a changing field passes to the secondary, so the secondary shows 0 V once the DC is steady.';

export type TransformerResult = {
  ok: true;
  np: number;
  ns: number;
  /** N = Np ÷ Ns */
  turnsRatio: number;
  input: XfmrInput;
  /** RMS for AC, the steady value for DC */
  primaryVolts: number;
  secondaryVolts: number;
  open: boolean;
  loadOhms: number | null;
  /** RMS amps; 0 with an open secondary; 0 for steady DC (0 V across the load once steady) */
  secondaryAmps: number | null;
  /** RMS amps; 0 with an open secondary; null for steady DC (set by winding resistance, not modeled) */
  primaryAmps: number | null;
  /** Is ÷ Ip = N */
  currentRatio: number;
  /** the load as seen at the primary */
  reflected: { ohms: number } | { open: true };
  /** watts; null for steady DC */
  powerIn: number | null;
  powerOut: number | null;
  isolated: boolean;
  isolationNote: string;
  dcNote: string | null;
};

/** An ideal transformer with a load (or nothing) on the secondary. */
export function transformer(p: {
  np: number;
  ns: number;
  primaryVolts: number;
  loadOhms?: number;
  open?: boolean;
  input?: XfmrInput;
  windings?: Windings;
}): TransformerResult | Refusal {
  const input = p?.input ?? 'ac';
  const windings = p?.windings ?? 'separate';
  const turnsMsg = 'Each winding has from 1 to 10 000 turns on this bench.';
  const bad =
    checkRange(p?.np, TURNS_RANGE.min, TURNS_RANGE.max, 'turns_out_of_range', turnsMsg) ??
    checkRange(p.ns, TURNS_RANGE.min, TURNS_RANGE.max, 'turns_out_of_range', turnsMsg) ??
    checkRange(p.primaryVolts, PRIMARY_V_RANGE.min, PRIMARY_V_RANGE.max, 'primary_out_of_range', 'Pick a primary voltage from 0 V to 10 V.') ??
    (p.open ? null : checkRange(p.loadOhms, XFMR_LOAD_RANGE.min, XFMR_LOAD_RANGE.max, 'load_out_of_range', 'Pick a load from 1 Ω to 1 MΩ, or OPEN for nothing connected.')) ??
    (input === 'ac' || input === 'steady_dc' ? null : refuse('unknown_input', 'Pick AC or STEADY DC for the input.')) ??
    (windings === 'separate' || windings === 'shared' ? null : refuse('unknown_windings', 'Pick SEPARATE or SHARED windings.'));
  if (bad) return bad;
  const N = p.np / p.ns;
  const open = !!p.open;
  const RL = open ? null : (p.loadOhms as number);
  const reflectedOhms = RL === null ? null : Z_FROM_RATIO({ turns: N, zs: RL }, 'REFLECTED PRIMARY IMPEDANCE');
  if (reflectedOhms !== null && !isFiniteNumber(reflectedOhms)) {
    return refuse('not_a_number', 'The calculation could not be completed for these values.');
  }
  const reflected: { ohms: number } | { open: true } = reflectedOhms === null ? { open: true } : { ohms: tidy(reflectedOhms) };
  const isolated = windings === 'separate';
  const isolationNote = isolated ? ISOLATION_NOTE_SEPARATE : ISOLATION_NOTE_SHARED;
  if (input === 'steady_dc') {
    return {
      ok: true,
      np: p.np,
      ns: p.ns,
      turnsRatio: tidy(N),
      input,
      primaryVolts: p.primaryVolts,
      secondaryVolts: 0,
      open,
      loadOhms: RL,
      // 0 V across the load once the DC is steady: no secondary current
      secondaryAmps: 0,
      primaryAmps: null,
      currentRatio: tidy(N),
      reflected,
      powerIn: null,
      powerOut: null,
      isolated,
      isolationNote,
      dcNote: STEADY_DC_NOTE,
    };
  }
  const vs = p.primaryVolts / N;
  const is = RL === null ? 0 : vs / RL;
  const ip = is / N;
  return {
    ok: true,
    np: p.np,
    ns: p.ns,
    turnsRatio: tidy(N),
    input,
    primaryVolts: p.primaryVolts,
    secondaryVolts: tidy(vs),
    open,
    loadOhms: RL,
    secondaryAmps: tidy(is),
    primaryAmps: tidy(ip),
    currentRatio: tidy(N),
    reflected,
    powerIn: tidy(p.primaryVolts * ip),
    powerOut: tidy(vs * is),
    isolated,
    isolationNote,
    dcNote: null,
  };
}

/* ══ an inductor on the bench source (Lesson 10) ════════════════════════ */

export const INDUCTOR_DC_NOTE =
  'To steady DC an ideal inductor is a plain wire with 0 Ω of reactance, so it shorts the source. The current is set by the source’s current limit, not by the coil.';

export type InductorDrive = {
  ok: true;
  input: XfmrInput;
  volts: number;
  /** hertz for AC; null for steady DC */
  freq: number | null;
  /** |XL| in ohms; 0 for steady DC (a plain wire) */
  reactanceOhms: number;
  /** RMS amps for AC (V ÷ |XL|); null for steady DC: the source is shorted and its current limit sets the current */
  amps: number | null;
  /** true on steady DC: the inductor shorts the source */
  shorted: boolean;
  note: string | null;
};

/** An ideal inductor straight across a source of `volts` (RMS for AC, steady for DC). */
export function inductorOnSource(p: { L: number; volts: number; input?: XfmrInput; freq: number }): InductorDrive | Refusal {
  const input = p?.input ?? 'ac';
  const bad =
    (input === 'ac' || input === 'steady_dc' ? null : refuse('unknown_input', 'Pick AC or STEADY DC for the input.')) ??
    checkRange(p?.L, L_RANGE.min, L_RANGE.max, 'l_out_of_range', L_MSG) ??
    checkRange(p.volts, PRIMARY_V_RANGE.min, PRIMARY_V_RANGE.max, 'volts_out_of_range', 'Pick a source voltage from 0 V to 10 V.') ??
    (input === 'ac' ? checkRange(p.freq, F_RANGE.min, F_RANGE.max, 'freq_out_of_range', F_MSG) : null);
  if (bad) return bad;
  if (input === 'steady_dc') {
    return { ok: true, input, volts: p.volts, freq: null, reactanceOhms: 0, amps: null, shorted: true, note: INDUCTOR_DC_NOTE };
  }
  const x = inductiveReactance(p.L, p.freq);
  if (!x.ok) return x;
  const amps = P_FROM_VZ({ vrms: p.volts, z: x.ohms }, 'CURRENT');
  if (!isFiniteNumber(amps)) return refuse('not_a_number', 'The calculation could not be completed for these values.');
  return { ok: true, input, volts: p.volts, freq: p.freq, reactanceOhms: x.ohms, amps: tidy(amps), shorted: false, note: null };
}

/* ══ the secondary voltage over time (Lesson 10 drawing) ════════════════ */

/** The illustrated switch-on pulse on STEADY DC: when the DC switches on, its decay time (ASSUMED, an illustration)
 *  and the trace's time window, in seconds. */
export const SWITCH_ON_PULSE = { atS: 0.002, tauS: 0.0005, windowS: 0.01 } as const;
export const TRACE_N_RANGE = { min: 2, max: 4096 } as const;

export type SecondaryTrace = {
  ok: true;
  input: XfmrInput;
  /** seconds, n points from 0 to tEnd (tEnd excluded) */
  t: Float64Array;
  /** secondary volts at each t */
  volts: Float64Array;
  tEnd: number;
  /** the largest |volts| on the trace (the drawing's vertical scale) */
  peakVolts: number;
  /** when the steady DC switches on (seconds), null for AC */
  switchOnAt: number | null;
  /** true for the steady-DC pulse: its width is an illustration */
  illustrative: boolean;
};

/** The secondary voltage over time: two periods of the AC sine, or the steady-DC switch-on pulse. */
export function secondaryTrace(p: { np: number; ns: number; primaryVolts: number; input?: XfmrInput; freq: number; n: number }): SecondaryTrace | Refusal {
  const input = p?.input ?? 'ac';
  const turnsMsg = 'Each winding has from 1 to 10 000 turns on this bench.';
  const bad =
    (input === 'ac' || input === 'steady_dc' ? null : refuse('unknown_input', 'Pick AC or STEADY DC for the input.')) ??
    checkRange(p?.np, TURNS_RANGE.min, TURNS_RANGE.max, 'turns_out_of_range', turnsMsg) ??
    checkRange(p.ns, TURNS_RANGE.min, TURNS_RANGE.max, 'turns_out_of_range', turnsMsg) ??
    checkRange(p.primaryVolts, PRIMARY_V_RANGE.min, PRIMARY_V_RANGE.max, 'primary_out_of_range', 'Pick a primary voltage from 0 V to 10 V.') ??
    checkRange(p.freq, F_RANGE.min, F_RANGE.max, 'freq_out_of_range', F_MSG) ??
    (Number.isInteger(p.n) && p.n >= TRACE_N_RANGE.min && p.n <= TRACE_N_RANGE.max ? null : refuse('n_out_of_range', 'The number of points runs from 2 to 4096.'));
  if (bad) return bad;
  const step = p.primaryVolts / (p.np / p.ns);
  const t = new Float64Array(p.n);
  const volts = new Float64Array(p.n);
  if (input === 'ac') {
    const pk = peakFromRms('sine', step);
    if (!pk.ok) return pk;
    const tEnd = 2 / p.freq;
    const w = renderWave({ wave: 'sine', freq: p.freq, peak: pk.peak, offset: 0 }, 0, tEnd, p.n);
    if (!w.ok) return w;
    for (let i = 0; i < p.n; i++) {
      t[i] = i * w.dt;
      volts[i] = w.samples[i]!;
    }
    return { ok: true, input, t, volts, tEnd, peakVolts: pk.peak, switchOnAt: null, illustrative: false };
  }
  const { atS, tauS, windowS } = SWITCH_ON_PULSE;
  const dt = windowS / p.n;
  for (let i = 0; i < p.n; i++) {
    const ti = i * dt;
    t[i] = ti;
    volts[i] = ti < atS ? 0 : step * Math.exp(-(ti - atS) / tauS);
  }
  return { ok: true, input, t, volts, tEnd: windowS, peakVolts: tidy(step), switchOnAt: atS, illustrative: true };
}
