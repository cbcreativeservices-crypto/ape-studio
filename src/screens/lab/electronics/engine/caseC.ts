/**
 * Electronics Workbench Lab: final Case C ("Noise in an audio device"), the
 * readings at each TEST POINT with each TOOL. Builder BENCH-E4 (TAG BENCHE4),
 * 2026-12-14. Built ON TOP of engine/psu.ts (`noiseEvidence`, `noiseWave` and
 * the CASE_C_* / INJECTED_NOISE_* constants, all READ-ONLY here): this file
 * adds only what the case's reading TABLE needs and psu.ts does not give
 * (a reading at SIGNAL IN, the spectrum's line list, the unit unpowered).
 *
 * PURE TypeScript, zero React. Node-loadable. SI units inside. Deterministic
 * (the noise floor's unevenness comes from a fixed seed). Every parameter is
 * passed explicitly; nothing is read from a bench setting by name.
 *
 * MODEL (teaching model, after the rectifier; nothing on the wall-power side):
 *   variant      'nominal' (1000 µF) | 'failed_capacitor' (100 µF) |
 *                'injected_noise' (1000 µF plus 2 kHz interference at SIGNAL IN)
 *                (psu.ts CASE_C_VARIANTS).
 *   point        'rail' (the DC rail after C1) | 'signal_in' (the audio stage's
 *                input, the customer's cable plugged in, the source playing
 *                nothing) | 'output' (the audio stage's output).
 *   powered      POWER ON: psu.ts's numbers. POWER OFF: the rail and the
 *                output carry nothing (no supply, so no ripple and an unpowered
 *                stage passes nothing); SIGNAL IN still carries whatever
 *                arrives on the customer's cable from outside the unit, so the
 *                interference of 'injected_noise' is there with POWER OFF too.
 *   tool         'scope_ac' (the scope on AC coupling) | 'spectrum'.
 *
 * SCOPE AC (peak to peak, the engine's own numbers):
 *   rail         noiseEvidence(variant).railRippleVpp     (95.31 mV | 854.5 mV; psu.ts charge-and-drain model, R14)
 *   output       noiseEvidence(variant).outputNoiseVpp    (953.1 µV | 8.545 mV | 20.95 mV)
 *   signal_in    2 × INJECTED_NOISE_PEAK_V on 'injected_noise' (10 mV), else 0
 *   The trace: 10 divisions of CASE_C_TIME_PER_DIV_S (2 ms, two ripple periods)
 *   from `noiseWave` (rail, output) or the interference sine
 *   INJECTED_NOISE_PEAK_V × sin(2π × INJECTED_NOISE_HZ × t) (signal_in, the
 *   same sine psu.ts adds before the stage's gain), with its average over the
 *   screen taken away (AC coupling). Volts per division are fixed per point
 *   (CASE_C_VOLTS_PER_DIV, steps of scope.ts VOLTS_DIV_STEPS_V), as a fixed
 *   scope setting would be: the trace's size then shows the difference.
 *
 * SPECTRUM: the discrete Fourier transform of the same AC-coupled wave over
 *   exactly ONE ripple period T = 1 ÷ CASE_C_RIPPLE_HZ (10 ms, which also holds
 *   exactly 20 cycles of the 2 kHz interference), N = SPECTRUM_SAMPLES points:
 *     X_k = Σ_{i=0}^{N−1} x_i × e^(−j 2π k i ÷ N)
 *     line k at f_k = k ÷ T (every 100 Hz), peak = 2|X_k| ÷ N, RMS = peak ÷ √2
 *   for f_k from 100 Hz to SPECTRUM_MAX_HZ (20 kHz). A line is a PEAK when its
 *   RMS level is above the noise floor CASE_C_NOISE_FLOOR_V (500 µV RMS,
 *   assumed for this model). Levels in dB are relative to 1 V RMS, through the
 *   Calculator Lab's level/ampToDb (signal.ts ampToDb, CALLED).
 *   With these numbers: 'failed_capacitor' at OUTPUT has peaks at 100, 200 and
 *   300 Hz (the 400 Hz line, 370.7 µV, is under the floor); 'nominal' has none
 *   at OUTPUT (its 100 Hz line is 224.5 µV); 'injected_noise' has ONE peak at
 *   2 kHz at SIGNAL IN (3.536 mV) and at OUTPUT (7.069 mV: the stage's gain of 2
 *   plus the tiny 2 kHz part of the rail ripple's own wave).
 *   The floor is drawn as an uneven line (`noiseFloorLine`): FLOOR_POINTS
 *   points from 20 Hz to 20 kHz, each FLOOR_DIP_DB × u below the floor level,
 *   u from seededRandom(FLOOR_SEED); its top is the floor level, so "above the
 *   noise floor" reads the same on the drawing and in the words.
 *
 * The transform is the slow part (200 lines × 2000 samples), so `spectrumLines`
 * remembers each of its 18 possible answers (3 variants × 3 points × power),
 * frozen: the same inputs always give the same, unchanged result.
 *
 * Refusals (house pattern { ok: false, reason, message }): bad_setting (a
 * variant, tool, point or power that is not one of the lists), and psu.ts's own
 * refusals passed through.
 */
import { isFiniteNumber, seededRandom, tidy } from '../../grounding/engine/num.ts';
import { fmtHertz, fmtVolts } from './fmt.ts';
import { CASE_C_RIPPLE_HZ, CASE_C_VARIANTS, INJECTED_NOISE_HZ, INJECTED_NOISE_PEAK_V, noiseEvidence, noiseWave, type CaseCVariant, type Refusal } from './psu.ts';
import { ampToDb } from './signal.ts';

export type { CaseCVariant, Refusal };

export const CASE_C_TOOLS = ['scope_ac', 'spectrum'] as const;
export type CaseCTool = (typeof CASE_C_TOOLS)[number];
export const CASE_C_POINTS = ['rail', 'signal_in', 'output'] as const;
export type CaseCPoint = (typeof CASE_C_POINTS)[number];

/** The spectrum's noise floor, RMS volts. Assumed for this model. */
export const CASE_C_NOISE_FLOOR_V = 0.5e-3;
/** The scope's time base: 2 ms per division, 10 divisions = two ripple periods at 100 Hz. */
export const CASE_C_TIME_PER_DIV_S = 2e-3;
/** Scope divisions across (scope.ts DIVS_X). */
export const CASE_C_SCREEN_DIVS = 10;
/** Volts per division at each point (fixed, as a scope left at one setting; scope.ts VOLTS_DIV_STEPS_V steps). */
export const CASE_C_VOLTS_PER_DIV: Readonly<Record<CaseCPoint, number>> = { rail: 0.2, signal_in: 0.002, output: 0.005 };
/** Samples in one scope trace (drawn at i ÷ n of the screen's width, the screen's end excluded). */
export const CASE_C_TRACE_POINTS = 1000;
/** Samples in one ripple period for the spectrum. */
export const SPECTRUM_SAMPLES = 2000;
/** The highest spectrum line. */
export const SPECTRUM_MAX_HZ = 20_000;
export const SPECTRUM_MIN_HZ = 20;
/** The uneven floor line: points, depth below the floor level (dB) and seed. Drawing data only. */
export const FLOOR_POINTS = 61;
export const FLOOR_DIP_DB = 6;
export const FLOOR_SEED = 16_032;

const BAD_SETTING = 'Pick a TOOL, a TEST POINT and POWER from the keys.';

export type SpectrumLine = {
  hz: number;
  /** Line level, RMS volts. */
  rmsVolts: number;
  /** Line level, dB relative to 1 V RMS; null for a line of exactly 0 V (no level at all). */
  db: number | null;
};

export type CaseCScopeReading = {
  ok: true;
  tool: 'scope_ac';
  point: CaseCPoint;
  powered: boolean;
  /** Peak to peak, volts (the engine's number). */
  vpp: number;
  /** As the service record prints it: "854.5 mV peak to peak". */
  display: string;
  /** No wave at all (a straight line on the center). */
  flat: boolean;
  /** CASE_C_TRACE_POINTS samples over CASE_C_SCREEN_DIVS × CASE_C_TIME_PER_DIV_S, volts, AC-coupled. */
  samples: number[];
  voltsPerDiv: number;
  timePerDiv: number;
};

export type CaseCSpectrumReading = {
  ok: true;
  tool: 'spectrum';
  point: CaseCPoint;
  powered: boolean;
  /** Lines above the noise floor, lowest frequency first. */
  peaks: readonly SpectrumLine[];
  /** The largest peak, or null. */
  largest: SpectrumLine | null;
  floorVolts: number;
  floorDb: number;
  /** As the service record prints it: "peaks at 100 Hz, 200 Hz and 300 Hz". */
  display: string;
};

export type CaseCReading = CaseCScopeReading | CaseCSpectrumReading;

export type CaseCSetting = { variant: CaseCVariant; tool: CaseCTool; point: CaseCPoint; powered: boolean };

const isVariant = (x: unknown): x is CaseCVariant => (CASE_C_VARIANTS as readonly unknown[]).includes(x);
const isTool = (x: unknown): x is CaseCTool => (CASE_C_TOOLS as readonly unknown[]).includes(x);
const isPoint = (x: unknown): x is CaseCPoint => (CASE_C_POINTS as readonly unknown[]).includes(x);

function checkSetting(s: Partial<CaseCSetting> | null | undefined): Refusal | null {
  if (!s || !isVariant(s.variant) || !isTool(s.tool) || !isPoint(s.point) || typeof s.powered !== 'boolean') {
    return { ok: false, reason: 'bad_setting', message: BAD_SETTING };
  }
  return null;
}

/** Peak to peak at a point (volts), the engine's own numbers. */
export function pointVpp(variant: CaseCVariant, point: CaseCPoint, powered: boolean): { ok: true; vpp: number } | Refusal {
  const bad = checkSetting({ variant, tool: 'scope_ac', point, powered });
  if (bad) return bad;
  if (point === 'signal_in') return { ok: true, vpp: variant === 'injected_noise' ? tidy(2 * INJECTED_NOISE_PEAK_V) : 0 };
  if (!powered) return { ok: true, vpp: 0 };
  const ev = noiseEvidence(variant);
  if (!ev.ok) return ev;
  return { ok: true, vpp: point === 'rail' ? ev.railRippleVpp : ev.outputNoiseVpp };
}

/**
 * The AC-coupled wave at a point: `n` samples at t = tEnd × i ÷ n (tEnd itself excluded), the average over those
 * samples taken away. tEnd must hold whole ripple periods for the average to be the wave's true average.
 */
export function pointWave(variant: CaseCVariant, point: CaseCPoint, powered: boolean, tEnd: number, n: number): { ok: true; t: number[]; volts: number[] } | Refusal {
  const bad = checkSetting({ variant, tool: 'scope_ac', point, powered });
  if (bad) return bad;
  if (!isFiniteNumber(tEnd) || !isFiniteNumber(n) || !Number.isInteger(n) || n < 2 || n > 19_999 || tEnd <= 0 || tEnd > 1) {
    return { ok: false, reason: 'bad_setting', message: 'The trace spans more than 0 s and at most 1 s, with 2 to 19999 points.' };
  }
  const t: number[] = [];
  for (let i = 0; i < n; i++) t.push((tEnd * i) / n);
  let raw: number[];
  if (point === 'signal_in') {
    const a = variant === 'injected_noise' ? INJECTED_NOISE_PEAK_V : 0;
    raw = t.map((x) => a * Math.sin(2 * Math.PI * INJECTED_NOISE_HZ * x));
  } else if (!powered) {
    raw = t.map(() => 0);
  } else {
    // noiseWave's time axis is 0..tEnd INCLUSIVE with its n points: ask for n + 1 and drop the last (= the first, one
    // whole number of periods later).
    const w = noiseWave(variant, tEnd, n + 1);
    if (!w.ok) return w;
    raw = (point === 'rail' ? w.rail : w.output).slice(0, n);
  }
  const avg = raw.reduce((s, x) => s + x, 0) / n;
  return { ok: true, t, volts: raw.map((x) => x - avg) };
}

/** Results already worked out, by variant, point and power (the transform is the slow part; the inputs are a short
 *  closed list and the result never changes, so a remembered result is the same answer). Frozen: never edited. */
const SPECTRUM_MEMO = new Map<string, { ok: true; lines: readonly SpectrumLine[] }>();

/** The spectrum lines at a point (every line from 100 Hz to 20 kHz, peaks or not). */
export function spectrumLines(variant: CaseCVariant, point: CaseCPoint, powered: boolean): { ok: true; lines: readonly SpectrumLine[] } | Refusal {
  const bad = checkSetting({ variant, tool: 'spectrum', point, powered });
  if (bad) return bad;
  const key = `${variant}|${point}|${powered}`;
  const known = SPECTRUM_MEMO.get(key);
  if (known) return known;
  const r = transform(variant, point, powered);
  if (r.ok) SPECTRUM_MEMO.set(key, r);
  return r;
}

function transform(variant: CaseCVariant, point: CaseCPoint, powered: boolean): { ok: true; lines: readonly SpectrumLine[] } | Refusal {
  const period = 1 / CASE_C_RIPPLE_HZ;
  const w = pointWave(variant, point, powered, period, SPECTRUM_SAMPLES);
  if (!w.ok) return w;
  const x = w.volts;
  const N = SPECTRUM_SAMPLES;
  const kMax = Math.floor(SPECTRUM_MAX_HZ * period + 1e-9);
  const lines: SpectrumLine[] = [];
  for (let k = 1; k <= kMax; k++) {
    let re = 0;
    let im = 0;
    for (let i = 0; i < N; i++) {
      const a = (2 * Math.PI * k * i) / N;
      re += x[i]! * Math.cos(a);
      im -= x[i]! * Math.sin(a);
    }
    const peak = (2 * Math.hypot(re, im)) / N;
    const rms = tidy(peak / Math.SQRT2);
    lines.push(Object.freeze({ hz: tidy(k / period), rmsVolts: rms, db: rms > 0 ? tidy(ampToDb(rms)) : null }));
  }
  return Object.freeze({ ok: true as const, lines: Object.freeze(lines) });
}

/** The spectrum's words: "no peaks above the noise floor", "a peak at 2 kHz", "peaks at 100 Hz, 200 Hz and 300 Hz",
 *  "18 peaks, from 100 Hz to 1.8 kHz, the largest, 22.45 mV, at 100 Hz". A long run names its largest line too (review
 *  EX-F-013, FX7 2026-12-15): the count alone does not say how large the ripple is (JOB 1's faulty rail: 31 peaks, the
 *  largest 219.5 mV, ten times the healthy rail's 22.45 mV). The level sits between commas (review CG2-B-29, FX6 round 3). */
export function peaksWords(peaks: readonly SpectrumLine[]): string {
  const f = peaks.map((p) => fmtHertz(p.hz));
  if (f.length === 0) return 'no peaks above the noise floor';
  if (f.length === 1) return `a peak at ${f[0]}`;
  if (f.length <= 3) return `peaks at ${f.slice(0, -1).join(', ')} and ${f.at(-1)}`;
  const big = largestLine(peaks)!;
  return `${f.length} peaks, from ${f[0]} to ${f.at(-1)}, the largest, ${fmtVolts(big.rmsVolts)}, at ${fmtHertz(big.hz)}`;
}

/** The largest line of a set (the first of equals), or null when there is none. */
export function largestLine<T extends { rmsVolts: number }>(lines: readonly T[]): T | null {
  return lines.reduce<T | null>((a, b) => (a == null || b.rmsVolts > a.rmsVolts ? b : a), null);
}

/** The reading the bench's instrument gives at these settings. */
export function caseCReading(s: CaseCSetting): CaseCReading | Refusal {
  const bad = checkSetting(s);
  if (bad) return bad;
  const { variant, tool, point, powered } = s;
  if (tool === 'scope_ac') {
    const p = pointVpp(variant, point, powered);
    if (!p.ok) return p;
    const w = pointWave(variant, point, powered, CASE_C_SCREEN_DIVS * CASE_C_TIME_PER_DIV_S, CASE_C_TRACE_POINTS);
    if (!w.ok) return w;
    return {
      ok: true,
      tool,
      point,
      powered,
      vpp: p.vpp,
      display: `${fmtVolts(p.vpp)} peak to peak`,
      flat: p.vpp === 0,
      samples: w.volts,
      voltsPerDiv: CASE_C_VOLTS_PER_DIV[point],
      timePerDiv: CASE_C_TIME_PER_DIV_S,
    };
  }
  const sp = spectrumLines(variant, point, powered);
  if (!sp.ok) return sp;
  const peaks = sp.lines.filter((l) => l.rmsVolts > CASE_C_NOISE_FLOOR_V);
  const largest = largestLine(peaks);
  return { ok: true, tool, point, powered, peaks, largest, floorVolts: CASE_C_NOISE_FLOOR_V, floorDb: tidy(ampToDb(CASE_C_NOISE_FLOOR_V)), display: peaksWords(peaks) };
}

/** The uneven noise-floor line the spectrum draws: FLOOR_POINTS points, log-spaced from 20 Hz to 20 kHz, each at or
 *  below the floor level (dB re 1 V RMS). The same on every job and every point. */
export function noiseFloorLine(): { hz: number; db: number }[] {
  const top = ampToDb(CASE_C_NOISE_FLOOR_V);
  const rnd = seededRandom(FLOOR_SEED);
  const out: { hz: number; db: number }[] = [];
  for (let i = 0; i < FLOOR_POINTS; i++) {
    const hz = SPECTRUM_MIN_HZ * Math.pow(SPECTRUM_MAX_HZ / SPECTRUM_MIN_HZ, i / (FLOOR_POINTS - 1));
    out.push({ hz: tidy(hz), db: tidy(top - FLOOR_DIP_DB * rnd()) });
  }
  return out;
}
