/**
 * Electronics Workbench Lab — Lesson 16 (DC power supplies, regulation and
 * ripple) and final Case C (noise in an audio device).
 *
 * PURE TypeScript, zero React / React Native. Node-loadable. SI units inside.
 * TEACHING models of an isolated, low-voltage supply AFTER the rectifier: no
 * wall-power input is modeled anywhere. Each assumed value is a named exported
 * constant marked "assumed for this model" and is echoed in the result.
 *
 * 1. RESERVOIR RIPPLE, small-ripple approximation (stated conditions: nearly
 *    constant load current, brief recharge, small ripple):
 *      ΔV ≈ I ÷ (f_ripple × C)
 *    10 mA, 100 Hz, 1000 µF → 0.1 V p-p; 120 Hz → 0.0833 V; 100 µF at
 *    100 Hz → 1 V. `approximationHolds` = ΔV ≤ 5 % of the rail
 *    (PSU_APPROX_FRACTION, assumed for this model: at 5 % of the rail the
 *    simplified model below gives about 10 % less than the short formula, at
 *    Lesson 16's 833.3 mV and 1 V on a 9 V rail, which the lesson calls rough,
 *    13 % and 15 % less). The rail (the peak the reservoir charges to) is an
 *    input; default 9 V.
 *    When the approximation does not hold the result ALSO carries the
 *    SIMPLIFIED charge / discharge model's value: a full-wave rectified sine of
 *    peak = rail at the ripple frequency charges the capacitor whenever the
 *    source is above it (ideal diodes, no source resistance); otherwise the
 *    constant load current drains it in a straight line (dV/dt = −I ÷ C):
 *      vC(t) = max over s ≤ t of [ source(s) − (I ÷ C)(t − s) ], floored at 0
 *    solved per pulse in closed form (diode.ts reservoirSolve, linear discharge).
 *    `reportedVpp` is the approximation when it holds, else the simplified value.
 *    rippleWave(): a sawtooth (instant recharge, straight fall of ΔV each
 *    ripple period) when the approximation holds; the simplified model's
 *    waveform when it does not. Its peak-to-peak equals `reportedVpp`.
 *    `acVolts` is the same trace with its average over one ripple period
 *    taken away: what a scope on AC coupling draws.
 *    `model: 'short_formula'` (Lesson 16, whose MODEL line says "the ripple
 *    comes from the short formula"): the result always reports and draws the
 *    short formula (sawtooth), still flagging `approximationHolds` so the page
 *    can call the figure rough; and where the short formula would give more
 *    than PSU_SHORT_FORMULA_LIMIT_FRACTION of the rail (assumed for this model)
 *    it gives NO number: refusal `beyond_short_formula`. The default
 *    `model: 'auto'` is unchanged.
 *    `model: 'charge_drain'` (FX6 2026-12-15, ruling R14; Lesson 16's RIPPLE and
 *    SPECTRUM views and Case C): the simplified charge / discharge model at
 *    EVERY size, small ripple too, so the scope and the spectrum always show a
 *    real refill that takes part of each cycle (never the instant-recharge
 *    sawtooth). The short formula stays in `approxVpp` only, the figure a page
 *    prints as its prediction. 10 mA, 1000 µF: 95.31 mV at 100 Hz and
 *    79.76 mV at 120 Hz, against the formula's 100 mV and 83.33 mV; 100 µF:
 *    854.5 mV (formula 1 V). `approximationHolds` is still reported.
 *    Ranges: load 1 mA to 500 mA; ripple 100 or 120 Hz (after a full-wave
 *    rectifier on 50 or 60 Hz); capacitance 10 µF to 10 000 µF; rail 3 to 15 V.
 * 2. LINEAR REGULATOR (quiescent current ignored):
 *      P = (Vin − Vout) × I        9 V in, 5 V out, 100 mA → 0.4 W
 *    'regulating' while Vin − Vout ≥ REG_DROPOUT_V (assumed); below it
 *    'dropout': the output is no longer held and follows Vin − dropout.
 *    A heat note above REG_HEAT_LIMIT_W (assumed).
 *    Ranges: Vin 0 to 24 V; Vout 1.5 to 15 V; current 0 to 1 A.
 * 3. CASE C: 10 mA load, 100 Hz ripple, 9 V rail, the rail ripple from
 *    `model: 'charge_drain'` (R14).
 *    'nominal' 1000 µF; 'failed_capacitor' 100 µF (the capacitance falls, the
 *    ripple rises); 'injected_noise' 1000 µF (normal rail ripple) PLUS a fixed
 *    interference sine added at the SIGNAL input (INJECTED_NOISE_HZ, not
 *    100 / 120 Hz, at INJECTED_NOISE_PEAK_V; assumed). The output noise is the
 *    rail ripple reduced by the stage's power-supply rejection
 *    (CASE_C_PSRR_DB, assumed; ratio from the Calculator Lab's 'level' →
 *    'dbToAmp', CALLED) plus the interference times the stage gain
 *    (CASE_C_STAGE_GAIN, assumed). The output-noise levels of the failed
 *    capacitor and of the injected noise are close on purpose: the two causes
 *    are told apart only by measuring the rail AND the signal path.
 *    outputNoiseVpp = sum of the components' peak-to-peak values (the largest
 *    swing, when their peaks line up).
 */
import { WORKSPACES_LEVELS } from '../../calc/workspaces/levels.ts';
import { isFiniteNumber, tidy } from '../../grounding/engine/num.ts';
import { sig } from './fmt.ts';
import { checkWave, reservoirSolve, timeAxis, type Refusal } from './diode.ts';

export type { Refusal };

const DB_TO_AMP_FN = (() => {
  const ws = WORKSPACES_LEVELS.find((w) => w.id === 'level');
  const fn = ws?.functions.find((f) => f.key === 'dbToAmp');
  if (!fn) throw new Error("electronics psu: calculator 'level/dbToAmp' not found");
  return fn;
})();
function dbToAmp(db: number): number {
  const o = DB_TO_AMP_FN.compute({ dbAmp: db }).find((x) => x.label === 'AMPLITUDE RATIO') as { value?: unknown } | undefined;
  return o && typeof o.value === 'number' ? o.value : NaN;
}

// ── 1. Reservoir ripple ────────────────────────────────────────────────────
export const PSU_RAIL_DEFAULT_V = 9;
/** The short formula counts as holding while ΔV ≤ this fraction of the rail. Assumed for this model. */
export const PSU_APPROX_FRACTION = 0.05;
/** With `model: 'short_formula'`, no number is given above this fraction of the rail. Assumed for this model. */
export const PSU_SHORT_FORMULA_LIMIT_FRACTION = 0.5;
export const PSU_LOAD_RANGE_A = { min: 0.001, max: 0.5 } as const;
export const PSU_RIPPLE_HZ = [100, 120] as const;
export const PSU_CAP_RANGE_F = { min: 10e-6, max: 10_000e-6 } as const;
export const PSU_RAIL_RANGE_V = { min: 3, max: 15 } as const;
export const RIPPLE_APPROX_FORMULA = 'ΔV ≈ I ÷ (f × C)';
export const RIPPLE_CONDITIONS =
  'The quick estimate assumes a nearly constant load current, a brief recharge at each peak, and a ripple that is small next to the rail.';

/** 'auto' (default): the short formula while it holds, else the simplified model. 'short_formula': always the short
 *  formula (flagged rough when it does not hold), and no number past PSU_SHORT_FORMULA_LIMIT_FRACTION of the rail.
 *  'charge_drain': the simplified charge / discharge model at every size (R14). */
export type RippleModel = 'auto' | 'short_formula' | 'charge_drain';
export type RippleParams = { loadAmps: number; rippleHz: number; capacitanceF: number; railVolts?: number; model?: RippleModel };
export type RippleOk = {
  ok: true;
  loadAmps: number;
  rippleHz: number;
  capacitanceF: number;
  railVolts: number;
  /** Echo of the `model` asked for. */
  model: RippleModel;
  formula: string;
  conditions: string;
  /** ΔV ≈ I ÷ (f × C), always reported. */
  approxVpp: number;
  /** ΔV ≤ PSU_APPROX_FRACTION (5 %) of the rail. */
  approximationHolds: boolean;
  /** The simplified charge / discharge model's ripple; null while the approximation holds (never null with
   *  `model: 'charge_drain'`). */
  simplifiedVpp: number | null;
  /** What the page prints: the approximation when it holds (or always, with `model: 'short_formula'`), else the
   *  simplified value. */
  reportedVpp: number;
  reportedModel: 'small_ripple' | 'simplified';
  /** Learner note when the approximation does not hold, else null. */
  note: string | null;
};

function checkRipple(p: RippleParams): Refusal | null {
  const rail = p?.railVolts ?? PSU_RAIL_DEFAULT_V;
  if (!p || !isFiniteNumber(p.loadAmps) || !isFiniteNumber(p.rippleHz) || !isFiniteNumber(p.capacitanceF) || !isFiniteNumber(rail)) {
    return { ok: false, reason: 'not_a_number', message: 'Pick a load, a ripple frequency and a capacitor from the keys.' };
  }
  if (p.loadAmps < PSU_LOAD_RANGE_A.min || p.loadAmps > PSU_LOAD_RANGE_A.max) {
    return { ok: false, reason: 'load_out_of_range', message: 'The load current runs from 1 mA to 500 mA in this model.' };
  }
  if (p.rippleHz !== 100 && p.rippleHz !== 120) {
    return { ok: false, reason: 'ripple_hz_out_of_range', message: 'After a full-wave rectifier the ripple is at 100 Hz or 120 Hz in this model.' };
  }
  if (p.capacitanceF < PSU_CAP_RANGE_F.min || p.capacitanceF > PSU_CAP_RANGE_F.max) {
    return { ok: false, reason: 'capacitance_out_of_range', message: 'The reservoir capacitor runs from 10 µF to 10 000 µF in this model.' };
  }
  if (rail < PSU_RAIL_RANGE_V.min || rail > PSU_RAIL_RANGE_V.max) {
    return { ok: false, reason: 'rail_out_of_range', message: 'The rail runs from 3 V to 15 V in this model.' };
  }
  if (p.model !== undefined && p.model !== 'auto' && p.model !== 'short_formula' && p.model !== 'charge_drain') {
    return { ok: false, reason: 'unknown_model', message: 'Pick the short formula, the charge-and-drain model or the automatic choice of model.' };
  }
  return null;
}

function solveFor(p: RippleParams, rail: number) {
  return reservoirSolve(
    { peakVolts: rail, dropVolts: 0, pulseHz: p.rippleHz, halfWave: false },
    { kind: 'linear', voltsPerSecond: p.loadAmps / p.capacitanceF },
  );
}

export function reservoirRipple(p: RippleParams): RippleOk | Refusal {
  const bad = checkRipple(p);
  if (bad) return bad;
  const rail = p.railVolts ?? PSU_RAIL_DEFAULT_V;
  const model: RippleModel = p.model ?? 'auto';
  const approx = p.loadAmps / (p.rippleHz * p.capacitanceF);
  const holds = approx <= PSU_APPROX_FRACTION * rail;
  if (model === 'short_formula' && approx > PSU_SHORT_FORMULA_LIMIT_FRACTION * rail) {
    return {
      ok: false,
      reason: 'beyond_short_formula',
      message:
        'With this little capacitance for this much current, the rail would sag far more than the short formula can describe, so no ripple number is given. In a real supply the rail would fall out of its working range.',
    };
  }
  const drain = model === 'charge_drain';
  const simplified = holds && !drain ? null : tidy(solveFor(p, rail).rippleVpp);
  const short = !drain && (holds || model === 'short_formula');
  return {
    ok: true,
    loadAmps: p.loadAmps,
    rippleHz: p.rippleHz,
    capacitanceF: p.capacitanceF,
    railVolts: rail,
    model,
    formula: RIPPLE_APPROX_FORMULA,
    conditions: RIPPLE_CONDITIONS,
    approxVpp: tidy(approx),
    approximationHolds: holds,
    simplifiedVpp: simplified,
    reportedVpp: short ? tidy(approx) : (simplified as number),
    reportedModel: short ? 'small_ripple' : 'simplified',
    note: holds
      ? null
      : drain
        ? 'The ripple is more than 5 % of the rail, so the short formula is only a rough guide here: the capacitor drains for less than a full ripple period because the next peak recharges it early.'
      : model === 'short_formula'
        ? 'The ripple is more than 5 % of the rail, so the short formula is only a rough guide here. The real ripple differs from it, because the next peak recharges the capacitor before a full ripple period has passed.'
        : 'The ripple is more than 5 % of the rail, so the quick estimate no longer fits. The reading shows the simplified model, where the capacitor drains for less than a full ripple period because the next peak recharges it early.',
  };
}

export type RippleWave = {
  ok: true;
  t: number[];
  volts: number[];
  /** `volts` less its average over one ripple period: the trace a scope on AC coupling draws. */
  acVolts: number[];
  /** The average taken away (volts). */
  averageVolts: number;
  model: 'small_ripple_sawtooth' | 'simplified';
  reportedVpp: number;
};

/** Points used to average the simplified model's trace over one ripple period. */
const AVERAGE_POINTS = 4096;

export function rippleWave(p: RippleParams, tEnd: number, n: number): RippleWave | Refusal {
  const r = reservoirRipple(p);
  if (!r.ok) return r;
  const bad = checkWave(tEnd, n);
  if (bad) return bad;
  const t = timeAxis(tEnd, n);
  if (r.reportedModel === 'small_ripple') {
    const volts = t.map((x) => {
      const ph = x * r.rippleHz;
      return r.railVolts - r.approxVpp * (ph - Math.floor(ph));
    });
    // A straight fall of ΔV from the rail: its average over a period is the rail less half of ΔV.
    const avg = r.railVolts - r.approxVpp / 2;
    return { ok: true, t, volts, acVolts: volts.map((v) => v - avg), averageVolts: tidy(avg), model: 'small_ripple_sawtooth', reportedVpp: r.reportedVpp };
  }
  const sol = solveFor(p, r.railVolts);
  const period = 1 / r.rippleHz;
  let sum = 0;
  for (let i = 0; i < AVERAGE_POINTS; i++) sum += sol.cap(((i + 0.5) / AVERAGE_POINTS) * period);
  const avg = sum / AVERAGE_POINTS;
  const volts = t.map((x) => sol.cap(x));
  return { ok: true, t, volts, acVolts: volts.map((v) => v - avg), averageVolts: tidy(avg), model: 'simplified', reportedVpp: r.reportedVpp };
}

// ── 2. Linear regulator ────────────────────────────────────────────────────
/** Least input-to-output difference this generic regulator needs to hold its output. Assumed for this model. */
export const REG_DROPOUT_V = 2;
/** Dissipation above which the model shows a heat note. Assumed for this model. */
export const REG_HEAT_LIMIT_W = 1;
export const REG_VIN_RANGE = { min: 0, max: 24 } as const;
export const REG_VOUT_RANGE = { min: 1.5, max: 15 } as const;
export const REG_AMPS_RANGE = { min: 0, max: 1 } as const;
export const REG_EXAMPLE = { vinVolts: 9, voutVolts: 5, loadAmps: 0.1 } as const;

export type RegulatorParams = { vinVolts: number; voutVolts: number; loadAmps: number };
export type RegulatorOk = {
  ok: true;
  model: 'simplified';
  status: 'regulating' | 'dropout';
  vinVolts: number;
  /** The output the regulator is set for. */
  setVolts: number;
  /** The output in the model: setVolts while regulating, else Vin − dropout (not below 0). */
  outputVolts: number;
  loadAmps: number;
  /** Vin − set output. */
  headroomVolts: number;
  /** Echo of REG_DROPOUT_V (assumed for this model). */
  dropoutVolts: number;
  /** (Vin − output) × I, quiescent current ignored. */
  dissipationWatts: number;
  /** Echo of REG_HEAT_LIMIT_W (assumed for this model). */
  heatLimitWatts: number;
  hot: boolean;
  message: string;
  heatNote: string | null;
};

export function regulatorCheck(p: RegulatorParams): RegulatorOk | Refusal {
  if (!p || !isFiniteNumber(p.vinVolts) || !isFiniteNumber(p.voutVolts) || !isFiniteNumber(p.loadAmps)) {
    return { ok: false, reason: 'not_a_number', message: 'Pick the input voltage, the output voltage and the load current from the keys.' };
  }
  if (p.vinVolts < REG_VIN_RANGE.min || p.vinVolts > REG_VIN_RANGE.max) {
    return { ok: false, reason: 'vin_out_of_range', message: 'The regulator’s input runs from 0 V to 24 V in this model.' };
  }
  if (p.voutVolts < REG_VOUT_RANGE.min || p.voutVolts > REG_VOUT_RANGE.max) {
    return { ok: false, reason: 'vout_out_of_range', message: 'The regulator’s output setting runs from 1.5 V to 15 V in this model.' };
  }
  if (p.loadAmps < REG_AMPS_RANGE.min || p.loadAmps > REG_AMPS_RANGE.max) {
    return { ok: false, reason: 'load_out_of_range', message: 'The load current runs from 0 A to 1 A in this model.' };
  }
  const headroom = p.vinVolts - p.voutVolts;
  const regulating = headroom >= REG_DROPOUT_V - 1e-12;
  const out = regulating ? p.voutVolts : Math.max(0, p.vinVolts - REG_DROPOUT_V);
  const watts = (p.vinVolts - out) * p.loadAmps;
  const hot = watts > REG_HEAT_LIMIT_W;
  return {
    ok: true,
    model: 'simplified',
    status: regulating ? 'regulating' : 'dropout',
    vinVolts: p.vinVolts,
    setVolts: p.voutVolts,
    outputVolts: tidy(out),
    loadAmps: p.loadAmps,
    headroomVolts: tidy(headroom),
    dropoutVolts: REG_DROPOUT_V,
    dissipationWatts: tidy(watts),
    heatLimitWatts: REG_HEAT_LIMIT_W,
    hot,
    message: regulating
      ? `The input is ${sig(headroom)} V above the output, at least the model’s 2 V dropout voltage, so the regulator holds its output at ${sig(p.voutVolts)} V.`
      : `${headroom > 0 ? `The input is only ${sig(headroom)} V above the ${sig(p.voutVolts)} V setting` : `The input is not above the ${sig(p.voutVolts)} V setting`}, less than the model’s 2 V dropout voltage, so the output is no longer held. The output follows the input at ${sig(out)} V (the input minus 2 V, never below 0 V), and any ripple on the input reaches the output.`,
    heatNote: hot
      ? `The regulator turns ${sig(watts)} W into heat, more than the model’s 1 W limit for this part with no heatsink. Less voltage across the regulator or less current lowers the heat.`
      : null,
  };
}

// ── 3. Case C ──────────────────────────────────────────────────────────────
export const CASE_C_VARIANTS = ['nominal', 'failed_capacitor', 'injected_noise'] as const;
export type CaseCVariant = (typeof CASE_C_VARIANTS)[number];
export const CASE_C_LOAD_A = 0.01;
export const CASE_C_RIPPLE_HZ = 100;
export const CASE_C_RAIL_V = PSU_RAIL_DEFAULT_V;
export const RESERVOIR_NOMINAL_F = 1000e-6;
export const RESERVOIR_FAILED_F = 100e-6;
/** How strongly the audio stage rejects rail ripple. Assumed for this model. */
export const CASE_C_PSRR_DB = 40;
/** The audio stage's gain from its signal input to its output. Assumed for this model. */
export const CASE_C_STAGE_GAIN = 2;
/** Interference added at the signal input in the 'injected_noise' variant. Assumed for this model. */
export const INJECTED_NOISE_HZ = 2_000;
export const INJECTED_NOISE_PEAK_V = 0.005;

export type NoiseComponent = { cause: 'rail_ripple' | 'injected_interference'; hz: number; vpp: number };
export type NoiseEvidenceOk = {
  ok: true;
  variant: CaseCVariant;
  capacitanceF: number;
  rippleHz: number;
  railVolts: number;
  /** Rail ripple, peak to peak (the scope on the rail, AC coupling). */
  railRippleVpp: number;
  railRippleModel: 'small_ripple' | 'simplified';
  approximationHolds: boolean;
  /** Output noise, peak to peak: sum of the components below. */
  outputNoiseVpp: number;
  outputComponents: NoiseComponent[];
  /** Frequency of the largest output component. */
  dominantOutputHz: number;
  assumed: { psrrDb: number; stageGain: number; injectedHz: number; injectedPeakVolts: number };
};

/** Case C's rail: the charge-and-drain model at every size (R14, FX6 2026-12-15): healthy 95.31 mV, failed 854.5 mV. */
function caseCParams(variant: CaseCVariant): RippleParams {
  return {
    loadAmps: CASE_C_LOAD_A,
    rippleHz: CASE_C_RIPPLE_HZ,
    capacitanceF: variant === 'failed_capacitor' ? RESERVOIR_FAILED_F : RESERVOIR_NOMINAL_F,
    railVolts: CASE_C_RAIL_V,
    model: 'charge_drain',
  };
}

export function noiseEvidence(variant: CaseCVariant): NoiseEvidenceOk | Refusal {
  if (!CASE_C_VARIANTS.includes(variant)) return { ok: false, reason: 'unknown_variant', message: 'This case has no such variant.' };
  const params = caseCParams(variant);
  const r = reservoirRipple(params);
  if (!r.ok) return r;
  const comps: NoiseComponent[] = [{ cause: 'rail_ripple', hz: r.rippleHz, vpp: tidy(r.reportedVpp * dbToAmp(-CASE_C_PSRR_DB)) }];
  if (variant === 'injected_noise') {
    comps.push({ cause: 'injected_interference', hz: INJECTED_NOISE_HZ, vpp: tidy(2 * INJECTED_NOISE_PEAK_V * CASE_C_STAGE_GAIN) });
  }
  const dominant = comps.reduce((a, b) => (b.vpp > a.vpp ? b : a));
  return {
    ok: true,
    variant,
    capacitanceF: params.capacitanceF,
    rippleHz: r.rippleHz,
    railVolts: r.railVolts,
    railRippleVpp: r.reportedVpp,
    railRippleModel: r.reportedModel,
    approximationHolds: r.approximationHolds,
    outputNoiseVpp: tidy(comps.reduce((s, c) => s + c.vpp, 0)),
    outputComponents: comps,
    dominantOutputHz: dominant.hz,
    assumed: { psrrDb: CASE_C_PSRR_DB, stageGain: CASE_C_STAGE_GAIN, injectedHz: INJECTED_NOISE_HZ, injectedPeakVolts: INJECTED_NOISE_PEAK_V },
  };
}

export type NoiseWave = { ok: true; t: number[]; rail: number[]; output: number[] };

/** Scope traces for Case C: the rail (DC level plus ripple) and the audio output's noise. */
export function noiseWave(variant: CaseCVariant, tEnd: number, n: number): NoiseWave | Refusal {
  const ev = noiseEvidence(variant);
  if (!ev.ok) return ev;
  const w = rippleWave(caseCParams(variant), tEnd, n);
  if (!w.ok) return w;
  const mid = ev.railVolts - ev.railRippleVpp / 2;
  const k = dbToAmp(-CASE_C_PSRR_DB);
  const inj = variant === 'injected_noise' ? INJECTED_NOISE_PEAK_V * CASE_C_STAGE_GAIN : 0;
  const output = w.t.map((x, i) => (w.volts[i] - mid) * k + inj * Math.sin(2 * Math.PI * INJECTED_NOISE_HZ * x));
  return { ok: true, t: w.t, rail: w.volts, output };
}

// ── 4. The rail as a spectrum (Lesson 16's SPECTRUM view; added by FX6, 2026-12-15) ──
/*
 * The same AC-coupled rail wave the scope draws with `model: 'charge_drain'` (the model Case C uses, R14), taken
 * over exactly ONE ripple period T = 1 ÷ rippleHz with RIPPLE_SPECTRUM_SAMPLES points (t = T × i ÷ N, T itself left
 * out), its average over those points taken away, then the discrete Fourier transform:
 *   X_k = Σ_{i=0}^{N−1} x_i × e^(−j 2π k i ÷ N),  line k at f_k = k ÷ T,  peak = 2|X_k| ÷ N,  RMS = peak ÷ √2
 * for f_k up to RIPPLE_SPECTRUM_MAX_HZ. These are the steps engine/caseC.ts `spectrumLines` takes at its RAIL test
 * point, in the same order, so Case C's rail (10 mA, 100 Hz, 1000 µF or 100 µF) gives the very same lines here
 * (test/electronicsReviewFX6_20261215 pins every line equal). Remembered per input (eight inputs on Lesson 16),
 * frozen: the same inputs always give the same, unchanged result.
 */
export const RIPPLE_SPECTRUM_SAMPLES = 2000;
export const RIPPLE_SPECTRUM_MAX_HZ = 20_000;
export type RippleLine = { hz: number; rmsVolts: number };
export type RippleSpectrum = { ok: true; rippleHz: number; lines: readonly RippleLine[] };
const RIPPLE_SPECTRUM_MEMO = new Map<string, RippleSpectrum>();

export function rippleSpectrum(p: RippleParams): RippleSpectrum | Refusal {
  const auto: RippleParams = { loadAmps: p?.loadAmps, rippleHz: p?.rippleHz, capacitanceF: p?.capacitanceF, railVolts: p?.railVolts ?? PSU_RAIL_DEFAULT_V, model: 'charge_drain' };
  const bad = checkRipple(auto);
  if (bad) return bad;
  const key = `${auto.loadAmps}|${auto.rippleHz}|${auto.capacitanceF}|${auto.railVolts}`;
  const known = RIPPLE_SPECTRUM_MEMO.get(key);
  if (known) return known;
  const period = 1 / auto.rippleHz;
  const N = RIPPLE_SPECTRUM_SAMPLES;
  // rippleWave's time axis runs 0..tEnd INCLUSIVE: ask for N + 1 points and drop the last (one whole period later).
  const w = rippleWave(auto, period, N + 1);
  if (!w.ok) return w;
  const raw = w.volts.slice(0, N);
  const avg = raw.reduce((s, x) => s + x, 0) / N;
  const x = raw.map((v) => v - avg);
  const kMax = Math.floor(RIPPLE_SPECTRUM_MAX_HZ * period + 1e-9);
  const lines: RippleLine[] = [];
  for (let k = 1; k <= kMax; k++) {
    let re = 0;
    let im = 0;
    for (let i = 0; i < N; i++) {
      const a = (2 * Math.PI * k * i) / N;
      re += x[i]! * Math.cos(a);
      im -= x[i]! * Math.sin(a);
    }
    const peak = (2 * Math.hypot(re, im)) / N;
    lines.push(Object.freeze({ hz: tidy(k / period), rmsVolts: tidy(peak / Math.SQRT2) }));
  }
  const out: RippleSpectrum = Object.freeze({ ok: true as const, rippleHz: auto.rippleHz, lines: Object.freeze(lines) });
  RIPPLE_SPECTRUM_MEMO.set(key, out);
  return out;
}
