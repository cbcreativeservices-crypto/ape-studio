/**
 * Electronics Workbench Lab — test signals and the virtual signal generator.
 * Serves Lesson 6 (signal generator and oscilloscope) and Lesson 7 (the
 * square-versus-sine RMS comparison); scope.ts, chain.ts and every display
 * (scope screen, meter, spectrum) read the ONE waveform made here
 * (spec §4: "Use same underlying computed waveform for meter, scope, FFT").
 *
 * PURE TypeScript, zero React. Node-loadable. Deterministic. SI units inside.
 *
 * MODEL (ideal):
 *   • Three ideal periodic waves with no rise time, no noise, no distortion.
 *   • The generator is an ideal voltage source behind a fixed output
 *     resistance (default 50 Ω). Its LEVEL is the OPEN-CIRCUIT peak: into an
 *     open circuit the full value appears; into a load the source resistance
 *     and the load form a divider (50 Ω into 50 Ω = half). Real generators
 *     may label their amplitude for a 50 Ω load instead; this model always
 *     labels the open-circuit value (spec §7 L6 "stated ideal source").
 *
 * RANGES (documented, refused outside):
 *   frequency 1 Hz to 100 kHz · peak 0 to 5 V · offset −5 V to +5 V ·
 *   phase −360° to +360° · source resistance 0 to 10 kΩ ·
 *   load 1 Ω to 10 MΩ or open · renderWave n 2 to 262 144, span ≤ 10 s.
 *
 * FORMULAS (u = the fraction of a cycle, u = frac(f·t + phase/360)):
 *   sine      v = offset + peak · sin(2πu)
 *   square    v = offset + peak for 0 ≤ u < 0.5, offset − peak for 0.5 ≤ u < 1
 *   triangle  v = offset + peak · (4u for u < 0.25; 2 − 4u for u < 0.75; 4u − 4 after)
 *             (each wave starts at 0 and rises, so all three line up with the sine)
 *   period    T = 1 / f
 *   RMS of the AC part (peak = the wave's peak above its center line):
 *     sine      peak ÷ √2   ← the Calculator Lab's ohmspower/peakToRms (CALLED)
 *     square    peak        (|v − offset| = peak at every instant)
 *     triangle  peak ÷ √3   (mean of (peak·x)² for x uniform on −1…1 is peak²/3)
 *   RMS including the offset  √(RMS_ac² + offset²)   (the AC part averages to 0)
 *   average   offset
 *   generator into a load  Vload = Voc · RL ÷ (Rs + RL)  ← calculator electronics/divider
 *   level change in dB      20 · log10(ratio)            ← calculator level/ampToDb
 */
import { WORKSPACES_LEVELS } from '../../calc/workspaces/levels.ts';
import { isFiniteNumber, tidy } from '../../grounding/engine/num.ts';

/* ══ shared engine plumbing (used by every ENG-2 engine) ═════════════════ */

/** A refusal: words for the learner in place of a number (D53). */
export type Refusal = { ok: false; reason: string; message: string };

export const refuse = (reason: string, message: string): Refusal => ({ ok: false, reason, message });

/** Checks one number against its documented range; null when it is fine. */
export function checkRange(x: unknown, min: number, max: number, reason: string, message: string): Refusal | null {
  if (!isFiniteNumber(x)) return refuse('not_a_number', 'Pick a value from the control. The bench needs a number here.');
  if (x < min || x > max) return refuse(reason, message);
  return null;
}

type CalcOut = { label: string; value?: unknown };
type CalcFn = { key: string; compute: (v: never) => readonly CalcOut[] };
type CalcWs = { id: string; functions: readonly CalcFn[] };

/**
 * Finds a Calculator Lab function ONCE (at module load) and returns a caller
 * that reads one output by its label. Throws at load if the calculator moved,
 * so a renamed function fails the tests instead of printing a wrong number.
 */
export function calcFunction(
  list: readonly CalcWs[],
  wsId: string,
  key: string,
): (inputs: Record<string, number | number[]>, label: string) => number {
  const ws = list.find((w) => w.id === wsId);
  const fn = ws?.functions.find((f) => f.key === key);
  if (!fn) throw new Error(`electronics engine: calculator '${wsId}/${key}' not found`);
  const compute = fn.compute as unknown as (v: Record<string, number | number[]>) => readonly CalcOut[];
  return (inputs, label) => {
    const o = compute(inputs).find((x) => x.label === label);
    return o && typeof o.value === 'number' ? o.value : NaN;
  };
}

const PEAK_TO_RMS = calcFunction(WORKSPACES_LEVELS as unknown as CalcWs[], 'ohmspower', 'peakToRms');
const RMS_TO_PEAK = calcFunction(WORKSPACES_LEVELS as unknown as CalcWs[], 'ohmspower', 'rmsToPeak');
const AMP_TO_DB = calcFunction(WORKSPACES_LEVELS as unknown as CalcWs[], 'level', 'ampToDb');
const POW_TO_DB = calcFunction(WORKSPACES_LEVELS as unknown as CalcWs[], 'level', 'powToDb');
const DIVIDER = calcFunction(WORKSPACES_LEVELS as unknown as CalcWs[], 'electronics', 'divider');

/** 20·log10(ratio) through the calculator. Ratio must be > 0 (callers check). */
export const ampToDb = (ratio: number): number => AMP_TO_DB({ ampRatio: ratio }, 'LEVEL CHANGE');
/** 10·log10(ratio) through the calculator. Ratio must be > 0 (callers check). */
export const powToDb = (ratio: number): number => POW_TO_DB({ powRatio: ratio }, 'LEVEL CHANGE');
/** Unloaded divider ratio R2 ÷ (R1 + R2) through the calculator (vin = 1). */
export const dividerRatio = (r1: number, r2: number): number => DIVIDER({ vin: 1, r1, r2 }, 'OUTPUT VOLTAGE');

/* ══ waves and ranges ═══════════════════════════════════════════════════ */

export type Wave = 'sine' | 'square' | 'triangle';
export const WAVES: readonly Wave[] = ['sine', 'square', 'triangle'];

export const FREQ_RANGE = { min: 1, max: 100_000 } as const;
export const PEAK_RANGE = { min: 0, max: 5 } as const;
export const OFFSET_RANGE = { min: -5, max: 5 } as const;
export const PHASE_RANGE = { min: -360, max: 360 } as const;
export const SOURCE_OHMS_RANGE = { min: 0, max: 10_000 } as const;
export const LOAD_OHMS_RANGE = { min: 1, max: 10_000_000 } as const;
export const RENDER_N_RANGE = { min: 2, max: 262_144 } as const;
export const RENDER_SPAN_MAX_S = 10;

/** Generator output resistance used by Lesson 6. */
export const GEN_SOURCE_OHMS = 50;

/** The generator's documented step lists (FREQ, LEVEL, OFFSET, LOAD keys). */
export const FREQ_STEPS_HZ: readonly number[] = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10_000, 20_000, 50_000, 100_000];
export const PEAK_STEPS_V: readonly number[] = [0, 0.1, 0.2, 0.5, 1, 2, 5];
export const OFFSET_STEPS_V: readonly number[] = [-5, -2, -1, 0, 1, 2, 5];
export const GEN_LOAD_OPTIONS: readonly (number | 'open')[] = ['open', 50, 600, 10_000, 1_000_000];

/**
 * The AC-part RMS ÷ peak factor of each wave, with its formula.
 * Sine comes from the calculator (peakToRms of 1 V); square and triangle are
 * held here because no calculator has them.
 */
export const RMS_FACTOR: Readonly<Record<Wave, number>> = {
  sine: PEAK_TO_RMS({ vpk: 1 }, 'VOLTAGE (RMS)'),
  square: 1,
  triangle: 1 / Math.sqrt(3),
};
export const RMS_FACTOR_FORMULA: Readonly<Record<Wave, string>> = {
  sine: 'RMS = peak ÷ √2',
  square: 'RMS = peak',
  triangle: 'RMS = peak ÷ √3',
};

export type SignalParams = {
  wave: Wave;
  /** hertz */
  freq: number;
  /** volts above the center line (half of peak to peak) */
  peak: number;
  /** DC offset in volts (the center line) */
  offset: number;
  /** degrees; optional, default 0 */
  phaseDeg?: number;
};

const WAVE_MSG = 'Pick sine, square or triangle for WAVE.';
const FREQ_MSG = 'This virtual generator runs from 1 Hz to 100 kHz. Pick a frequency in that range.';
const PEAK_MSG = 'This virtual generator gives a peak from 0 V to 5 V. Pick a level in that range.';
const OFFSET_MSG = 'This virtual generator adds an offset from −5 V to +5 V. Pick an offset in that range.';
const PHASE_MSG = 'Phase runs from −360° to +360° on this bench.';

function checkWave(w: unknown): Refusal | null {
  return w === 'sine' || w === 'square' || w === 'triangle' ? null : refuse('unknown_wave', WAVE_MSG);
}

/** Validates every generator setting; null when all are fine. */
export function checkSignal(p: SignalParams): Refusal | null {
  if (!p || typeof p !== 'object') return refuse('not_a_number', 'Set the generator before reading the signal.');
  return (
    checkWave(p.wave) ??
    checkRange(p.freq, FREQ_RANGE.min, FREQ_RANGE.max, 'freq_out_of_range', FREQ_MSG) ??
    checkRange(p.peak, PEAK_RANGE.min, PEAK_RANGE.max, 'peak_out_of_range', PEAK_MSG) ??
    checkRange(p.offset, OFFSET_RANGE.min, OFFSET_RANGE.max, 'offset_out_of_range', OFFSET_MSG) ??
    (p.phaseDeg === undefined ? null : checkRange(p.phaseDeg, PHASE_RANGE.min, PHASE_RANGE.max, 'phase_out_of_range', PHASE_MSG))
  );
}

/* ══ stats, period, RMS ═════════════════════════════════════════════════ */

export type WaveStats = {
  ok: true;
  wave: Wave;
  /** volts above the center line */
  peak: number;
  peakToPeak: number;
  /** RMS of the AC part only (what an AC-coupled reading shows) */
  rmsAc: number;
  /** RMS of the whole voltage, offset included */
  rmsTotal: number;
  /** the average (DC) value = the offset */
  average: number;
  /** highest and lowest instantaneous voltage */
  max: number;
  min: number;
  rmsFormula: string;
};

export function waveStats(p: { wave: Wave; peak: number; offset: number }): WaveStats | Refusal {
  const bad =
    checkWave(p?.wave) ??
    checkRange(p?.peak, PEAK_RANGE.min, PEAK_RANGE.max, 'peak_out_of_range', PEAK_MSG) ??
    checkRange(p?.offset, OFFSET_RANGE.min, OFFSET_RANGE.max, 'offset_out_of_range', OFFSET_MSG);
  if (bad) return bad;
  const rmsAc = p.wave === 'sine' ? PEAK_TO_RMS({ vpk: p.peak }, 'VOLTAGE (RMS)') : p.peak * RMS_FACTOR[p.wave];
  return {
    ok: true,
    wave: p.wave,
    peak: tidy(p.peak),
    peakToPeak: tidy(2 * p.peak),
    rmsAc: tidy(rmsAc),
    rmsTotal: tidy(Math.sqrt(rmsAc * rmsAc + p.offset * p.offset)),
    average: tidy(p.offset),
    max: tidy(p.offset + p.peak),
    min: tidy(p.offset - p.peak),
    rmsFormula: RMS_FACTOR_FORMULA[p.wave],
  };
}

/** RMS of a wave centered on 0 V with the given peak (±1 V square = 1 V; ±1 V sine = 0.7071 V). */
export function rmsOf(wave: Wave, peak: number): { ok: true; rms: number; formula: string } | Refusal {
  const s = waveStats({ wave, peak, offset: 0 });
  if (!s.ok) return s;
  return { ok: true, rms: s.rmsAc, formula: s.rmsFormula };
}

/** The peak that gives a wanted RMS (sine through the calculator's rmsToPeak). */
export function peakFromRms(wave: Wave, rms: number): { ok: true; peak: number } | Refusal {
  const bad = checkWave(wave) ?? checkRange(rms, 0, PEAK_RANGE.max, 'rms_out_of_range', 'Pick an RMS level from 0 V to 5 V.');
  if (bad) return bad;
  const peak = wave === 'sine' ? RMS_TO_PEAK({ vrms: rms }, 'PEAK VOLTAGE') : rms / RMS_FACTOR[wave];
  if (peak > PEAK_RANGE.max) return refuse('peak_out_of_range', PEAK_MSG);
  return { ok: true, peak: tidy(peak) };
}

/** T = 1 / f, seconds. */
export function period(freq: number): { ok: true; seconds: number } | Refusal {
  const bad = checkRange(freq, FREQ_RANGE.min, FREQ_RANGE.max, 'freq_out_of_range', FREQ_MSG);
  if (bad) return bad;
  return { ok: true, seconds: tidy(1 / freq) };
}

/* ══ the waveform ═══════════════════════════════════════════════════════ */

/** Unvalidated instantaneous value (inputs already checked). */
function valueAt(p: SignalParams, t: number): number {
  const x = p.freq * t + (p.phaseDeg ?? 0) / 360;
  const u = x - Math.floor(x);
  let shape: number;
  if (p.wave === 'sine') shape = Math.sin(2 * Math.PI * u);
  else if (p.wave === 'square') shape = u < 0.5 ? 1 : -1;
  else shape = u < 0.25 ? 4 * u : u < 0.75 ? 2 - 4 * u : 4 * u - 4;
  return p.offset + p.peak * shape;
}

/** The exact voltage at time t (seconds). */
export function sampleWave(p: SignalParams, t: number): { ok: true; volts: number } | Refusal {
  const bad = checkSignal(p) ?? (isFiniteNumber(t) ? null : refuse('not_a_number', 'The time must be a number.'));
  if (bad) return bad;
  return { ok: true, volts: valueAt(p, t) };
}

export type Rendered = {
  ok: true;
  /** volts at t_i = tStart + i·dt, i = 0 … n−1 (tEnd itself is not included,
   *  so a whole number of periods tiles exactly for an FFT) */
  samples: Float64Array;
  tStart: number;
  tEnd: number;
  dt: number;
  sampleRate: number;
};

/** THE waveform every display uses (scope trace, meter reading, spectrum). */
export function renderWave(p: SignalParams, tStart: number, tEnd: number, n: number): Rendered | Refusal {
  const bad =
    checkSignal(p) ??
    (isFiniteNumber(tStart) && isFiniteNumber(tEnd) ? null : refuse('not_a_number', 'The start and end times must be numbers.')) ??
    (tEnd > tStart && tEnd - tStart <= RENDER_SPAN_MAX_S
      ? null
      : refuse('span_out_of_range', 'The end time must come after the start time, at most 10 s later.')) ??
    (Number.isInteger(n) && n >= RENDER_N_RANGE.min && n <= RENDER_N_RANGE.max
      ? null
      : refuse('n_out_of_range', 'The number of points runs from 2 to 262144.'));
  if (bad) return bad;
  const dt = (tEnd - tStart) / n;
  const samples = new Float64Array(n);
  for (let i = 0; i < n; i++) samples[i] = valueAt(p, tStart + i * dt);
  return { ok: true, samples, tStart, tEnd, dt, sampleRate: 1 / dt };
}

/** What a meter and a scope read from ONE rendered array (no rounding). */
export function sampleStats(samples: ArrayLike<number>): {
  max: number;
  min: number;
  peakToPeak: number;
  mean: number;
  rmsTotal: number;
  rmsAc: number;
} {
  const n = samples.length;
  if (n === 0) return { max: 0, min: 0, peakToPeak: 0, mean: 0, rmsTotal: 0, rmsAc: 0 };
  let max = -Infinity;
  let min = Infinity;
  let sum = 0;
  let sq = 0;
  for (let i = 0; i < n; i++) {
    const v = samples[i];
    if (v > max) max = v;
    if (v < min) min = v;
    sum += v;
    sq += v * v;
  }
  const mean = sum / n;
  const ms = sq / n;
  return { max, min, peakToPeak: max - min, mean, rmsTotal: Math.sqrt(ms), rmsAc: Math.sqrt(Math.max(0, ms - mean * mean)) };
}

/* ══ the generator into a load ══════════════════════════════════════════ */

export type GeneratorOut = {
  ok: true;
  openCircuitPeak: number;
  sourceOhms: number;
  /** null with an open circuit */
  loadOhms: number | null;
  open: boolean;
  /** Vload ÷ Voc */
  ratio: number;
  /** 20·log10(ratio), 0 dB into an open circuit; null when the level is 0 V */
  db: number | null;
  loadedPeak: number;
  loadedPeakToPeak: number;
  /** the generator's DC offset after the same divider */
  loadedOffset: number;
  /** peak current into the load (0 into an open circuit) */
  loadPeakAmps: number;
};

/**
 * The generator's output terminals with a load (or nothing) connected.
 * 50 Ω into 50 Ω = half the open-circuit voltage; into an open circuit = all of it.
 */
export function generatorOutput(p: {
  openCircuitPeak: number;
  sourceOhms?: number;
  loadOhms?: number;
  open?: boolean;
  openCircuitOffset?: number;
}): GeneratorOut | Refusal {
  const rs = p?.sourceOhms ?? GEN_SOURCE_OHMS;
  const off = p?.openCircuitOffset ?? 0;
  const bad =
    checkRange(p?.openCircuitPeak, PEAK_RANGE.min, PEAK_RANGE.max, 'peak_out_of_range', PEAK_MSG) ??
    checkRange(rs, SOURCE_OHMS_RANGE.min, SOURCE_OHMS_RANGE.max, 'source_out_of_range', 'The generator output resistance runs from 0 Ω to 10 kΩ on this bench.') ??
    checkRange(off, OFFSET_RANGE.min, OFFSET_RANGE.max, 'offset_out_of_range', OFFSET_MSG) ??
    (p.open
      ? null
      : checkRange(p.loadOhms, LOAD_OHMS_RANGE.min, LOAD_OHMS_RANGE.max, 'load_out_of_range', 'Pick a load from 1 Ω to 10 MΩ, or OPEN for nothing connected.'));
  if (bad) return bad;
  const ratio = p.open ? 1 : dividerRatio(rs, p.loadOhms as number);
  if (!isFiniteNumber(ratio)) return refuse('not_a_number', 'The calculation could not be completed for these values.');
  const loadedPeak = p.openCircuitPeak * ratio;
  return {
    ok: true,
    openCircuitPeak: tidy(p.openCircuitPeak),
    sourceOhms: rs,
    loadOhms: p.open ? null : (p.loadOhms as number),
    open: !!p.open,
    ratio: tidy(ratio),
    db: ratio > 0 ? tidy(ampToDb(ratio)) : null,
    loadedPeak: tidy(loadedPeak),
    loadedPeakToPeak: tidy(2 * loadedPeak),
    loadedOffset: tidy(off * ratio),
    loadPeakAmps: p.open ? 0 : tidy(loadedPeak / (p.loadOhms as number)),
  };
}
