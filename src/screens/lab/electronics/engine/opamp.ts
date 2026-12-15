/**
 * Electronics Workbench Lab — Lesson 14 (op-amps, feedback and gain) and
 * final Case B (preamp with the wrong output).
 *
 * PURE TypeScript, zero React / React Native. Node-loadable. SI units inside.
 * A TEACHING model of a generic op-amp; it is never presented as a real part
 * or a production-ready schematic. Each assumed value is a named exported
 * constant marked "assumed for this model" and is echoed in the result.
 *
 * IDEAL closed-loop gains (no slew-rate, bandwidth, noise or load limits):
 *   buffer          G = 1
 *   non-inverting   G = 1 + Rf ÷ Rg        (10 kΩ, 10 kΩ → 2; 30 kΩ, 10 kΩ → 4)
 *   inverting       G = −Rf ÷ Rin          (20 kΩ, 10 kΩ → −2)
 * The ideal DEMAND is what the gain asks for: demand(t) = ref + G × vin(t).
 * The ACTUAL modeled output is the demand clamped to the output limits.
 *
 * DUAL SUPPLY: rails ±5 V; output limits ±4 V (assumed for this model).
 *   0.5 V peak in, G 2 → 1 V peak out; G −2 → 1 V peak, inverted.
 *   3 V peak in, G 2 → demands 6 V peak, clips at ±4 V (by 2 V).
 * SINGLE SUPPLY: 5 V rail; a 2.5 V buffered reference (assumed); the signal
 *   rides on the reference; output range 1 V to 4 V (assumed: the output
 *   cannot come closer than 1 V to either rail, as on the ±5 V rails; Lesson
 *   14's model, which wins over the 0.5 V to 4.5 V this file first used).
 *   output = 2.5 V + G × (Vin − 2.5 V) = 2.5 V + G × vin, clamped. The 2.5 V
 *   reference is a CIRCUIT reference: it is not ground (0 V) and it is not
 *   protective earth. Non-inverting, 0.5 V peak in: G 2 → 1.5 V…3.5 V;
 *   G 3 → 1 V…4 V (right at the limits, not clipped); G 4 → asks 0.5 V…4.5 V,
 *   flat at 1 V and 4 V.
 *   INPUT SWING (inputSwing): the input riding on the reference reaches
 *   ref ± peak; past either rail (0 V and 5 V single, ±5 V dual) the op-amp's
 *   inputs leave their working range, so the bench refuses that pairing
 *   (3 V peak on 2.5 V → −0.5 V…5.5 V).
 * FAULTS:
 *   'feedback_open': with no feedback the stage acts on its full open-loop
 *     gain (many thousands, not modeled as a number), so any small input
 *     drives the output to an output limit: output = ref ± limit, following
 *     the sign the stage's polarity gives the input. With exactly 0 V in, the
 *     model's output sits at the HIGH limit (a tiny input offset, assumed
 *     positive in this model, decides).
 *   'input_coupling_open': the input coupling capacitor is open, so no AC
 *     reaches the op-amp input; the output shows only the DC reference
 *     (0 V dual, 2.5 V single).
 * CASE B (non-inverting, Rg 10 kΩ, dual supply): 'correct' (Rf 10 kΩ, 0.5 V
 *   peak → 1 V peak), 'rf_30k' (gain 4 → 2 V peak, inside the limits),
 *   'input_coupling_open' (no AC at the op-amp input), 'input_overdriven'
 *   (3 V peak in → clipped at ±4 V with the CORRECT gain of 2).
 * Ranges: resistors 1 kΩ to 100 kΩ; input peak 0 to 5 V; wave frequency
 *   20 Hz to 20 kHz (default 1 kHz).
 */
import { isFiniteNumber, tidy } from '../../grounding/engine/num.ts';
import { checkWave, timeAxis, type Refusal } from './diode.ts';
import { sig } from './fmt.ts';

export type { Refusal };

export const OPAMP_DUAL_RAIL_V = 5;
/** Output limits on the ±5 V rails. Assumed for this model. */
export const OPAMP_DUAL_OUT_LIMIT_V = 4;
export const OPAMP_SINGLE_RAIL_V = 5;
/** Buffered mid-rail reference for the single-supply stage. Assumed for this model. */
export const OPAMP_SINGLE_REF_V = 2.5;
/** Single-supply output range: 1 V from either rail. Assumed for this model (Lesson 14). */
export const OPAMP_SINGLE_OUT_MIN_V = 1;
export const OPAMP_SINGLE_OUT_MAX_V = 4;
export const OPAMP_R_RANGE = { min: 1_000, max: 100_000 } as const;
export const OPAMP_INPUT_PEAK_RANGE = { min: 0, max: 5 } as const;
export const OPAMP_FREQ_RANGE = { min: 20, max: 20_000 } as const;

export const OPAMP_MODEL_NOTE =
  'MODEL: an ideal op-amp with no speed or bandwidth limits, and assumed output limits of ±4 V on ±5 V rails (1 V to 4 V on a single 5 V rail).';
export const OPAMP_SINGLE_REF_NOTE =
  'The 2.5 V reference is a circuit reference point. It is not ground (0 V) and it is not protective earth.';

export type OpConfig = 'buffer' | 'non_inverting' | 'inverting';
export type OpSupply = 'dual' | 'single';
export type OpFault = 'none' | 'feedback_open' | 'input_coupling_open';

export type OpParams = {
  config: OpConfig;
  rf?: number;
  /** Non-inverting: the resistor from the inverting input to the reference. */
  rg?: number;
  /** Inverting: the input resistor. */
  rin?: number;
  /** Peak of the sine from the signal generator, volts. */
  inputPeak: number;
  supply: OpSupply;
  fault?: OpFault;
};

export type GainOk = { ok: true; config: OpConfig; gain: number; formula: string };

function checkR(x: unknown, name: string): Refusal | null {
  if (!isFiniteNumber(x)) return { ok: false, reason: 'not_a_number', message: `Pick a value for ${name} from the keys.` };
  if (x < OPAMP_R_RANGE.min || x > OPAMP_R_RANGE.max) {
    return { ok: false, reason: 'resistor_out_of_range', message: `${name} runs from 1 kΩ to 100 kΩ in this model.` };
  }
  return null;
}

export function closedLoopGain(p: Pick<OpParams, 'config' | 'rf' | 'rg' | 'rin'>): GainOk | Refusal {
  if (p.config === 'buffer') return { ok: true, config: 'buffer', gain: 1, formula: 'G = 1' };
  if (p.config === 'non_inverting') {
    const bad = checkR(p.rf, 'Rf') ?? checkR(p.rg, 'Rg');
    if (bad) return bad;
    return { ok: true, config: p.config, gain: tidy(1 + (p.rf as number) / (p.rg as number)), formula: 'G = 1 + Rf ÷ Rg' };
  }
  if (p.config === 'inverting') {
    const bad = checkR(p.rf, 'Rf') ?? checkR(p.rin, 'Rin');
    if (bad) return bad;
    return { ok: true, config: p.config, gain: tidy(-(p.rf as number) / (p.rin as number)), formula: 'G = −Rf ÷ Rin' };
  }
  return { ok: false, reason: 'unknown_config', message: 'Pick BUFFER, NON-INVERTING or INVERTING.' };
}

type Frame = { ref: number; low: number; high: number };
function frameFor(supply: OpSupply): Frame {
  return supply === 'dual'
    ? { ref: 0, low: -OPAMP_DUAL_OUT_LIMIT_V, high: OPAMP_DUAL_OUT_LIMIT_V }
    : { ref: OPAMP_SINGLE_REF_V, low: OPAMP_SINGLE_OUT_MIN_V, high: OPAMP_SINGLE_OUT_MAX_V };
}

export type OpOutputOk = {
  ok: true;
  model: 'ideal';
  config: OpConfig;
  supply: OpSupply;
  fault: OpFault;
  gain: number;
  formula: string;
  /** 0 V (dual) or 2.5 V (single): the level the signal swings around. */
  referenceVolts: number;
  referenceNote: string | null;
  /** Echo of the assumed output limits. */
  outputLimits: { low: number; high: number };
  railVolts: { low: number; high: number };
  /** Peak from the signal generator. */
  inputPeak: number;
  /** Peak of the AC signal that reaches the op-amp input (0 with the coupling open). */
  opInputPeak: number;
  /** Ideal demand's peak swing about the reference, signed by polarity: G × opInputPeak. */
  demandPeak: number;
  demandHigh: number;
  demandLow: number;
  /** Actual modeled output's peak swing about the reference, signed by polarity. */
  outputPeak: number;
  outputHigh: number;
  outputLow: number;
  polarity: 'same' | 'inverted';
  /** The demand goes past an output limit (overdrive), so the output is flat-topped. */
  clips: boolean;
  /** How far the demand goes past the limit, volts (0 when not clipping). */
  clipByVolts: number;
  /** 'feedback_open': the output is driven to an output limit. */
  atLimit: boolean;
  message: string;
};

function checkParams(p: OpParams): { gain: GainOk } | Refusal {
  if (!p || (p.supply !== 'dual' && p.supply !== 'single')) {
    return { ok: false, reason: 'unknown_supply', message: 'Pick a DUAL (±5 V) or a SINGLE (5 V) supply.' };
  }
  const fault = p.fault ?? 'none';
  if (fault !== 'none' && fault !== 'feedback_open' && fault !== 'input_coupling_open') {
    return { ok: false, reason: 'unknown_fault', message: 'Pick a fault from the FAULT key.' };
  }
  const g = closedLoopGain(p);
  if (!g.ok) return g;
  if (!isFiniteNumber(p.inputPeak)) return { ok: false, reason: 'not_a_number', message: 'Pick an input level from the keys.' };
  if (p.inputPeak < OPAMP_INPUT_PEAK_RANGE.min || p.inputPeak > OPAMP_INPUT_PEAK_RANGE.max) {
    return { ok: false, reason: 'input_out_of_range', message: 'The signal generator’s level runs from 0 V to 5 V peak in this model.' };
  }
  return { gain: g };
}

export function opampOutput(p: OpParams): OpOutputOk | Refusal {
  const c = checkParams(p);
  if ('ok' in c) return c;
  const { gain, formula } = c.gain;
  const fault = p.fault ?? 'none';
  const fr = frameFor(p.supply);
  const head = fr.high - fr.ref; // symmetric in both supplies (4 V and 1.5 V)
  const opIn = fault === 'input_coupling_open' ? 0 : p.inputPeak;
  const demandSwing = Math.abs(gain) * opIn;
  const sign = gain < 0 ? -1 : 1;
  const base = {
    ok: true as const,
    model: 'ideal' as const,
    config: p.config,
    supply: p.supply,
    fault,
    gain,
    formula,
    referenceVolts: fr.ref,
    referenceNote: p.supply === 'single' ? OPAMP_SINGLE_REF_NOTE : null,
    outputLimits: { low: fr.low, high: fr.high },
    railVolts: p.supply === 'dual' ? { low: -OPAMP_DUAL_RAIL_V, high: OPAMP_DUAL_RAIL_V } : { low: 0, high: OPAMP_SINGLE_RAIL_V },
    inputPeak: p.inputPeak,
    opInputPeak: opIn,
    demandPeak: tidy(sign * demandSwing),
    demandHigh: tidy(fr.ref + demandSwing),
    demandLow: tidy(fr.ref - demandSwing),
    polarity: (sign < 0 ? 'inverted' : 'same') as 'same' | 'inverted',
  };
  if (fault === 'feedback_open') {
    const moving = p.inputPeak > 0;
    return {
      ...base,
      outputPeak: moving ? tidy(sign * head) : 0,
      outputHigh: fr.high,
      outputLow: moving ? fr.low : fr.high,
      clips: false,
      clipByVolts: 0,
      atLimit: true,
      message: moving
        ? `The feedback path is open. With no feedback the op-amp works at its full open-loop gain (its gain with no feedback, many thousands of times), so even a small input drives the output to an output limit. The output jumps between ${fmtV(fr.high)} and ${fmtV(fr.low)} as the input crosses ${fmtV(fr.ref)}.`
        : `The feedback path is open. With no feedback the op-amp works at its full open-loop gain (its gain with no feedback, many thousands of times), so the smallest offset at its inputs drives the output to an output limit. In this model the output sits at ${fmtV(fr.high)}.`,
    };
  }
  const outSwing = Math.min(demandSwing, head);
  const clips = demandSwing > head + 1e-12;
  const msg =
    fault === 'input_coupling_open'
      ? `The input coupling capacitor is open, so no signal reaches the op-amp input. The output shows only the reference level, ${fmtV(fr.ref)}.`
      : clips
        ? `The gain of ${sig(gain)} asks for ${sig(demandSwing)} V peak, more than the ${sig(head)} V the output can swing from ${fmtV(fr.ref)}, so the wave flattens at ${fmtV(fr.high)} and ${fmtV(fr.low)}.`
        : `The gain of ${sig(gain)} turns ${sig(opIn)} V peak into ${sig(outSwing)} V peak${sign < 0 ? ', inverted' : ''}, inside the output limits.`;
  return {
    ...base,
    outputPeak: tidy(sign * outSwing),
    outputHigh: tidy(fr.ref + outSwing),
    outputLow: tidy(fr.ref - outSwing),
    clips,
    clipByVolts: clips ? tidy(demandSwing - head) : 0,
    atLimit: false,
    message: msg,
  };
}

export type InputSwingOk = {
  ok: true;
  supply: OpSupply;
  referenceVolts: number;
  /** Highest and lowest voltage the input reaches on the reference: ref ± peak. */
  high: number;
  low: number;
  railVolts: { low: number; high: number };
  /** False when the input goes past a rail: the op-amp's inputs leave their working range. */
  withinRails: boolean;
};

/** Where the input sits against the supply rails (Lesson 14's SINGLE SUPPLY refusal). */
export function inputSwing(supply: OpSupply, inputPeak: number): InputSwingOk | Refusal {
  if (supply !== 'dual' && supply !== 'single') {
    return { ok: false, reason: 'unknown_supply', message: 'Pick a DUAL (±5 V) or a SINGLE (5 V) supply.' };
  }
  if (!isFiniteNumber(inputPeak)) return { ok: false, reason: 'not_a_number', message: 'Pick an input level from the keys.' };
  if (inputPeak < OPAMP_INPUT_PEAK_RANGE.min || inputPeak > OPAMP_INPUT_PEAK_RANGE.max) {
    return { ok: false, reason: 'input_out_of_range', message: 'The signal generator’s level runs from 0 V to 5 V peak in this model.' };
  }
  const fr = frameFor(supply);
  const rails = supply === 'dual' ? { low: -OPAMP_DUAL_RAIL_V, high: OPAMP_DUAL_RAIL_V } : { low: 0, high: OPAMP_SINGLE_RAIL_V };
  const high = tidy(fr.ref + inputPeak);
  const low = tidy(fr.ref - inputPeak);
  return { ok: true, supply, referenceVolts: fr.ref, high, low, railVolts: rails, withinRails: high <= rails.high + 1e-12 && low >= rails.low - 1e-12 };
}

function fmtV(v: number): string {
  const t = tidy(v);
  return t < 0 ? `−${Math.abs(t)} V` : `${t} V`;
}

export type OpWave = {
  ok: true;
  t: number[];
  /** The signal generator's sine (around 0 V). */
  input: number[];
  /** What reaches the op-amp input, on the reference (single supply: 2.5 V + signal). */
  opInput: number[];
  /** Ideal demand: ref + G × signal at the op-amp input. */
  demand: number[];
  /** Actual modeled output (clamped; at a limit with the feedback open). */
  output: number[];
};

export function outputWave(p: OpParams, tEnd: number, n: number, freqHz = 1000): OpWave | Refusal {
  const c = checkParams(p);
  if ('ok' in c) return c;
  if (!isFiniteNumber(freqHz) || freqHz < OPAMP_FREQ_RANGE.min || freqHz > OPAMP_FREQ_RANGE.max) {
    return { ok: false, reason: 'frequency_out_of_range', message: 'The signal frequency runs from 20 Hz to 20 kHz.' };
  }
  const bad = checkWave(tEnd, n);
  if (bad) return bad;
  const g = c.gain.gain;
  const fault = p.fault ?? 'none';
  const fr = frameFor(p.supply);
  const t = timeAxis(tEnd, n);
  const input: number[] = [];
  const opInput: number[] = [];
  const demand: number[] = [];
  const output: number[] = [];
  for (const x of t) {
    const v = p.inputPeak * Math.sin(2 * Math.PI * freqHz * x);
    const vin = fault === 'input_coupling_open' ? 0 : v;
    const d = fr.ref + g * vin;
    input.push(v);
    opInput.push(fr.ref + vin);
    demand.push(d);
    if (fault === 'feedback_open') {
      const s = g * vin;
      output.push(s < 0 ? fr.low : fr.high);
    } else {
      output.push(Math.min(fr.high, Math.max(fr.low, d)));
    }
  }
  return { ok: true, t, input, opInput, demand, output };
}

// ── Case B ─────────────────────────────────────────────────────────────────
export const CASE_B_VARIANTS = ['correct', 'rf_30k', 'input_coupling_open', 'input_overdriven'] as const;
export type CaseBVariant = (typeof CASE_B_VARIANTS)[number];
/** The stage's intended gain: non-inverting, Rf 10 kΩ, Rg 10 kΩ. */
export const CASE_B_TARGET_GAIN = 2;
export const CASE_B_PARAMS: Record<CaseBVariant, OpParams> = {
  correct: { config: 'non_inverting', rf: 10_000, rg: 10_000, inputPeak: 0.5, supply: 'dual', fault: 'none' },
  rf_30k: { config: 'non_inverting', rf: 30_000, rg: 10_000, inputPeak: 0.5, supply: 'dual', fault: 'none' },
  input_coupling_open: { config: 'non_inverting', rf: 10_000, rg: 10_000, inputPeak: 0.5, supply: 'dual', fault: 'input_coupling_open' },
  input_overdriven: { config: 'non_inverting', rf: 10_000, rg: 10_000, inputPeak: 3, supply: 'dual', fault: 'none' },
};

export type CaseBReadings = {
  ok: true;
  variant: CaseBVariant;
  params: OpParams;
  railVolts: { low: number; high: number };
  outputLimitVolts: number;
  /** Test point at the signal generator. */
  sourcePeakVolts: number;
  /** Test point at the op-amp's input pin. */
  opInputPeakVolts: number;
  /** Test point at the output (actual, unsigned). */
  outputPeakVolts: number;
  demandPeakVolts: number;
  /** The stage's gain from its resistors. */
  gainFromResistors: number;
  /** Output peak ÷ op-amp input peak; null when no signal reaches the input (no ratio exists). */
  measuredRatio: number | null;
  clips: boolean;
  /** True when the stage's resistors give the intended gain of 2. */
  gainCorrect: boolean;
};

export function caseBReadings(variant: CaseBVariant): CaseBReadings | Refusal {
  const params = CASE_B_PARAMS[variant];
  if (!params) return { ok: false, reason: 'unknown_variant', message: 'This case has no such variant.' };
  const r = opampOutput(params);
  if (!r.ok) return r;
  return {
    ok: true,
    variant,
    params,
    railVolts: r.railVolts,
    outputLimitVolts: OPAMP_DUAL_OUT_LIMIT_V,
    sourcePeakVolts: r.inputPeak,
    opInputPeakVolts: r.opInputPeak,
    outputPeakVolts: Math.abs(r.outputPeak),
    demandPeakVolts: Math.abs(r.demandPeak),
    gainFromResistors: r.gain,
    measuredRatio: r.opInputPeak > 0 ? tidy(Math.abs(r.outputPeak) / r.opInputPeak) : null,
    clips: r.clips,
    gainCorrect: r.gain === CASE_B_TARGET_GAIN,
  };
}
