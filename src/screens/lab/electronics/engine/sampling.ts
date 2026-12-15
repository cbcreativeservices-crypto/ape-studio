/**
 * Electronics Workbench Lab — Lesson 17 (the analog / digital boundary).
 *
 * PURE TypeScript, zero React / React Native. Node-loadable. SI units inside.
 * TEACHING models; each assumed value is a named exported constant marked
 * "assumed for this model" and is echoed in the result.
 *
 * The demonstration sample rate is THIS MODEL'S sample rate, used only to
 * compute the pictures. It is never the phone's playback sample rate, and
 * nothing here plays sound.
 *
 * 1. ALIASING. A sine at f sampled at fs shows up in the baseband at
 *      f_alias = | f − fs × round(f ÷ fs) |          Nyquist = fs ÷ 2
 *    fs 8 kHz, 5 kHz in → 3 kHz. The samples of the input are EXACTLY the
 *    samples of sin(2π × f_signed × t) with f_signed = f − fs × round(f ÷ fs)
 *    (−3 kHz for the example: the same magnitude frequency, the phase may
 *    differ), so aliasWave() draws the baseband sine through the same dots.
 *    Ranges: f 0 to 100 kHz; fs 1 kHz to 192 kHz.
 * 2. SAMPLES. samples(f, fs, n): t_k = k ÷ fs, v_k = sin(2π f t_k), k = 0…n−1
 *    (n 1 to 4096). continuous(f, tEnd, n): the same sine on a fine time grid.
 * 3. UNIFORM QUANTIZER (mid-tread). n bits over −FS to +FS:
 *      levels = 2^n, step = 2 × FS ÷ 2^n,
 *      code = clamp(round(v ÷ step), −2^(n−1), 2^(n−1) − 1), value = code × step.
 *    An input beyond the range is held at the end code (clipped).
 *    Ranges: 2 to 24 bits; FS 0.1 to 10 V.
 * 4. CONVERTER OVERRANGE. A fixed chain with three separate limits (each
 *    assumed for this model):
 *      analog stage out = input × analog gain, clipped at ANALOG_STAGE_LIMIT_V;
 *      converter: clips where the analog signal passes CONVERTER_FULL_SCALE_V;
 *      digital volume (0 dB or less) scales the digital value;
 *      DAC full scale DAC_FULL_SCALE_V, output stage gain, clipped at
 *      OUTPUT_STAGE_LIMIT_V.
 *    A signal clipped AT THE CONVERTER stays clipped whatever the later
 *    digital volume: turning the digital volume down only makes the clipped
 *    wave quieter. Ranges: input 0 to 20 V peak; analog gain 0.1 to 10;
 *    digital volume −60 to 0 dB (ratio from the Calculator Lab's 'level' →
 *    'dbToAmp', CALLED); output stage gain 0.5 to 4.
 * 5. WHICH BLOCK TO TEST. blockFor(symptom) maps each of the lesson's five
 *    symptoms to ONE block of the fixed chain and its test point.
 * 6. THE SAMPLING CLOSE-UP (Lesson 17's bench). sampleView() gives everything
 *    the close-up draws for one test sine of peak A at f, sampled at fs:
 *      • the anti-alias filter is IDEAL (brick wall, assumed for this model):
 *        with FILTER IN it removes the input entirely when f > fs ÷ 2 and
 *        passes it untouched otherwise; with FILTER OUT everything passes;
 *      • each sample the converter writes is A sin(2π f k ÷ fs), held at ±FS
 *        when it is past full scale (a removed input writes 0);
 *      • the rebuilt wave is the IDEAL reconstruction of those samples: with
 *        whole-hertz f and fs the samples repeat every N = fs ÷ gcd(f, fs), and
 *        the band-limited wave through them is the trigonometric interpolation
 *          x(t) = (1 ÷ N) [ X₀ + Σ_{m=1}^{⌈N/2⌉−1} 2 Re(X_m e^{i2π m fs t ÷ N})
 *                 + (N even: Re X_{N/2} cos(π fs t)) ],  X_m = Σ_k x_k e^{−i2πmk/N},
 *        which passes through every sample and, for an unclipped sine, IS the
 *        alias sine (aliasWave × A);
 *      • a second trace, the same samples turned down by a digital volume in
 *        dB afterward (ratio from the Calculator Lab's 'level' → 'dbToAmp').
 *    Lesson 17's two LEVEL settings (LESSON17_LEVEL_PEAK_V) and its "turned
 *    down to half" (TURN_DOWN_RATIO, in dB from 'level' → 'ampToDb') are
 *    assumed for this model. Ranges: f and fs whole hertz in the section 1
 *    ranges, N ≤ 4096; A 0 to 20 V; FS 0.1 to 10 V; volume −60 to 0 dB.
 */
import { WORKSPACES_LEVELS } from '../../calc/workspaces/levels.ts';
import { isFiniteNumber, tidy } from '../../grounding/engine/num.ts';
import { sig } from './fmt.ts';
import { checkWave, timeAxis, type Refusal } from './diode.ts';

export type { Refusal };

const DB_TO_AMP_FN = (() => {
  const ws = WORKSPACES_LEVELS.find((w) => w.id === 'level');
  const fn = ws?.functions.find((f) => f.key === 'dbToAmp');
  if (!fn) throw new Error("electronics sampling: calculator 'level/dbToAmp' not found");
  return fn;
})();
function dbToAmp(db: number): number {
  const o = DB_TO_AMP_FN.compute({ dbAmp: db }).find((x) => x.label === 'AMPLITUDE RATIO') as { value?: unknown } | undefined;
  return o && typeof o.value === 'number' ? o.value : NaN;
}
const AMP_TO_DB_FN = (() => {
  const ws = WORKSPACES_LEVELS.find((w) => w.id === 'level');
  const fn = ws?.functions.find((f) => f.key === 'ampToDb');
  if (!fn) throw new Error("electronics sampling: calculator 'level/ampToDb' not found");
  return fn;
})();
function ampToDb(ratio: number): number {
  const o = AMP_TO_DB_FN.compute({ ampRatio: ratio }).find((x) => x.label === 'LEVEL CHANGE') as { value?: unknown } | undefined;
  return o && typeof o.value === 'number' ? o.value : NaN;
}

export const SAMPLING_NOTE =
  'MODEL: the sample rate here belongs to this drawing only. It is not the sample rate your phone plays sound at.';
export const FREQ_RANGE_HZ = { min: 0, max: 100_000 } as const;
export const FS_RANGE_HZ = { min: 1_000, max: 192_000 } as const;
export const SAMPLES_MAX = 4096;
/** The lesson's example. */
export const ALIAS_EXAMPLE = { freqHz: 5_000, sampleRateHz: 8_000 } as const;

function checkFreqs(f: number, fs: number): Refusal | null {
  if (!isFiniteNumber(f) || !isFiniteNumber(fs)) return { ok: false, reason: 'not_a_number', message: 'Pick an input frequency and a sample rate from the keys.' };
  if (f < FREQ_RANGE_HZ.min || f > FREQ_RANGE_HZ.max) {
    return { ok: false, reason: 'frequency_out_of_range', message: 'The input frequency runs from 0 Hz to 100 kHz in this model.' };
  }
  if (fs < FS_RANGE_HZ.min || fs > FS_RANGE_HZ.max) {
    return { ok: false, reason: 'sample_rate_out_of_range', message: 'The sample rate runs from 1 kHz to 192 kHz in this model.' };
  }
  return null;
}

// ── 1. Aliasing ────────────────────────────────────────────────────────────
export type AliasOk = {
  ok: true;
  inputHz: number;
  sampleRateHz: number;
  nyquistHz: number;
  /** Baseband (magnitude) frequency the samples show. */
  aliasHz: number;
  /** Signed baseband frequency: negative means the alias runs with its phase flipped. */
  aliasSignedHz: number;
  /** True when the input is above the Nyquist frequency, so the samples show a different frequency. */
  aliased: boolean;
  formula: string;
};

export function aliasFrequency(freqHz: number, sampleRateHz: number): AliasOk | Refusal {
  const bad = checkFreqs(freqHz, sampleRateHz);
  if (bad) return bad;
  const signed = freqHz - sampleRateHz * Math.round(freqHz / sampleRateHz);
  const nyq = sampleRateHz / 2;
  return {
    ok: true,
    inputHz: freqHz,
    sampleRateHz,
    nyquistHz: tidy(nyq),
    aliasHz: tidy(Math.abs(signed)),
    aliasSignedHz: tidy(signed),
    aliased: freqHz > nyq,
    formula: 'f_alias = | f − fs × round(f ÷ fs) |',
  };
}

// ── 2. Samples and the continuous sine ─────────────────────────────────────
export type Points = { ok: true; t: number[]; v: number[] };

export function samples(freqHz: number, sampleRateHz: number, n: number): Points | Refusal {
  const bad = checkFreqs(freqHz, sampleRateHz);
  if (bad) return bad;
  if (!Number.isInteger(n) || n < 1 || n > SAMPLES_MAX) {
    return { ok: false, reason: 'sample_count_out_of_range', message: 'The drawing shows 1 to 4096 samples.' };
  }
  const t: number[] = [];
  const v: number[] = [];
  for (let k = 0; k < n; k++) {
    const tk = k / sampleRateHz;
    t.push(tk);
    v.push(Math.sin(2 * Math.PI * freqHz * tk));
  }
  return { ok: true, t, v };
}

export function continuous(freqHz: number, tEnd: number, n: number): Points | Refusal {
  if (!isFiniteNumber(freqHz) || freqHz < FREQ_RANGE_HZ.min || freqHz > FREQ_RANGE_HZ.max) {
    return { ok: false, reason: 'frequency_out_of_range', message: 'The input frequency runs from 0 Hz to 100 kHz in this model.' };
  }
  const bad = checkWave(tEnd, n);
  if (bad) return bad;
  const t = timeAxis(tEnd, n);
  return { ok: true, t, v: t.map((x) => Math.sin(2 * Math.PI * freqHz * x)) };
}

/** The baseband sine that passes through exactly the same sample dots. */
export function aliasWave(freqHz: number, sampleRateHz: number, tEnd: number, n: number): Points | Refusal {
  const a = aliasFrequency(freqHz, sampleRateHz);
  if (!a.ok) return a;
  const bad = checkWave(tEnd, n);
  if (bad) return bad;
  const fsig = freqHz - sampleRateHz * Math.round(freqHz / sampleRateHz);
  const t = timeAxis(tEnd, n);
  return { ok: true, t, v: t.map((x) => Math.sin(2 * Math.PI * fsig * x)) };
}

// ── 3. Quantizer ───────────────────────────────────────────────────────────
export const QUANT_BITS_RANGE = { min: 2, max: 24 } as const;
export const QUANT_FS_RANGE_V = { min: 0.1, max: 10 } as const;

export type QuantOk = {
  ok: true;
  bits: number;
  fullScaleVolts: number;
  levels: number;
  stepVolts: number;
  inputVolts: number;
  code: number;
  quantizedVolts: number;
  errorVolts: number;
  clipped: boolean;
};

export function quantize(bits: number, fullScaleVolts: number, value: number): QuantOk | Refusal {
  if (!isFiniteNumber(bits) || !isFiniteNumber(fullScaleVolts) || !isFiniteNumber(value)) {
    return { ok: false, reason: 'not_a_number', message: 'Pick the number of bits, the full-scale range and the input from the keys.' };
  }
  if (!Number.isInteger(bits) || bits < QUANT_BITS_RANGE.min || bits > QUANT_BITS_RANGE.max) {
    return { ok: false, reason: 'bits_out_of_range', message: 'The converter in this model has 2 to 24 bits.' };
  }
  if (fullScaleVolts < QUANT_FS_RANGE_V.min || fullScaleVolts > QUANT_FS_RANGE_V.max) {
    return { ok: false, reason: 'full_scale_out_of_range', message: 'The full-scale range runs from 0.1 V to 10 V in this model.' };
  }
  const levels = 2 ** bits;
  const step = (2 * fullScaleVolts) / levels;
  const lo = -(levels / 2);
  const hi = levels / 2 - 1;
  const raw = Math.round(value / step);
  const code = Math.min(hi, Math.max(lo, raw));
  const q = code * step;
  return {
    ok: true,
    bits,
    fullScaleVolts,
    levels,
    stepVolts: tidy(step),
    inputVolts: value,
    code: code === 0 ? 0 : code,
    quantizedVolts: tidy(q),
    errorVolts: tidy(value - q),
    clipped: raw !== code,
  };
}

export type QuantPoints = { ok: true; t: number[]; v: number[]; q: number[]; codes: number[]; stepVolts: number };

/** Samples of a sine of peak `peakVolts`, each passed through the quantizer. */
export function quantizedSamples(
  freqHz: number,
  sampleRateHz: number,
  n: number,
  bits: number,
  fullScaleVolts: number,
  peakVolts: number,
): QuantPoints | Refusal {
  const s = samples(freqHz, sampleRateHz, n);
  if (!s.ok) return s;
  if (!isFiniteNumber(peakVolts) || peakVolts < 0 || peakVolts > 20) {
    return { ok: false, reason: 'input_out_of_range', message: 'The input level runs from 0 V to 20 V peak in this model.' };
  }
  const first = quantize(bits, fullScaleVolts, 0);
  if (!first.ok) return first;
  const v = s.v.map((x) => x * peakVolts);
  const q: number[] = [];
  const codes: number[] = [];
  for (const x of v) {
    const r = quantize(bits, fullScaleVolts, x) as QuantOk;
    q.push(r.quantizedVolts);
    codes.push(r.code);
  }
  return { ok: true, t: s.t, v, q, codes, stepVolts: first.stepVolts };
}

// ── 4. Converter overrange ─────────────────────────────────────────────────
/** Analog input stage output limit. Assumed for this model. */
export const ANALOG_STAGE_LIMIT_V = 10;
/** Converter full scale (peak). Assumed for this model. */
export const CONVERTER_FULL_SCALE_V = 2;
/** DAC output at digital full scale (peak). Assumed for this model. */
export const DAC_FULL_SCALE_V = 2;
/** Output stage output limit. Assumed for this model. */
export const OUTPUT_STAGE_LIMIT_V = 5;

export type ChainParams = { inputPeakVolts: number; analogGain: number; digitalVolumeDb: number; outputGain: number };
export type ChainOk = {
  ok: true;
  model: 'simplified';
  analog: { peakVolts: number; demandVolts: number; limitVolts: number; clips: boolean };
  converter: { peakVolts: number; fullScaleVolts: number; clips: boolean; fractionOfFullScale: number };
  digital: { volumeDb: number; ratio: number; fractionOfFullScale: number };
  output: { peakVolts: number; demandVolts: number; limitVolts: number; clips: boolean };
  /** The converter clipped; turning the digital volume down cannot undo it. */
  clippedBeforeDigitalVolume: boolean;
  message: string;
};

export function converterChain(p: ChainParams): ChainOk | Refusal {
  if (!p || !isFiniteNumber(p.inputPeakVolts) || !isFiniteNumber(p.analogGain) || !isFiniteNumber(p.digitalVolumeDb) || !isFiniteNumber(p.outputGain)) {
    return { ok: false, reason: 'not_a_number', message: 'Pick the input level, the gains and the digital volume from the keys.' };
  }
  if (p.inputPeakVolts < 0 || p.inputPeakVolts > 20) return { ok: false, reason: 'input_out_of_range', message: 'The input level runs from 0 V to 20 V peak in this model.' };
  if (p.analogGain < 0.1 || p.analogGain > 10) return { ok: false, reason: 'analog_gain_out_of_range', message: 'The analog gain runs from 0.1 to 10 in this model.' };
  if (p.digitalVolumeDb < -60 || p.digitalVolumeDb > 0) {
    return { ok: false, reason: 'digital_volume_out_of_range', message: 'The digital volume runs from −60 dB to 0 dB in this model.' };
  }
  if (p.outputGain < 0.5 || p.outputGain > 4) return { ok: false, reason: 'output_gain_out_of_range', message: 'The output stage gain runs from 0.5 to 4 in this model.' };
  const aDemand = p.inputPeakVolts * p.analogGain;
  const aClip = aDemand > ANALOG_STAGE_LIMIT_V;
  const aOut = Math.min(aDemand, ANALOG_STAGE_LIMIT_V);
  const cClip = aOut > CONVERTER_FULL_SCALE_V;
  const cOut = Math.min(aOut, CONVERTER_FULL_SCALE_V);
  const frac = cOut / CONVERTER_FULL_SCALE_V;
  const ratio = dbToAmp(p.digitalVolumeDb);
  const dFrac = frac * ratio;
  const oDemand = dFrac * DAC_FULL_SCALE_V * p.outputGain;
  const oClip = oDemand > OUTPUT_STAGE_LIMIT_V;
  const oOut = Math.min(oDemand, OUTPUT_STAGE_LIMIT_V);
  const parts: string[] = [];
  if (aClip) parts.push(`The analog input stage asks for ${sig(aDemand)} V peak and clips at its ${ANALOG_STAGE_LIMIT_V} V limit.`);
  if (cClip) {
    parts.push(
      `The converter receives ${sig(aOut)} V peak, more than its ${CONVERTER_FULL_SCALE_V} V full scale, so the samples are clipped at the converter. Turning the digital volume down makes the clipped wave quieter but cannot restore the flattened tops.`,
    );
  }
  if (oClip) parts.push(`The output stage asks for ${sig(oDemand)} V peak and clips at its ${OUTPUT_STAGE_LIMIT_V} V limit.`);
  if (parts.length === 0) parts.push('No stage reaches its limit, so the wave passes the whole chain without clipping.');
  return {
    ok: true,
    model: 'simplified',
    analog: { peakVolts: tidy(aOut), demandVolts: tidy(aDemand), limitVolts: ANALOG_STAGE_LIMIT_V, clips: aClip },
    converter: { peakVolts: tidy(cOut), fullScaleVolts: CONVERTER_FULL_SCALE_V, clips: cClip, fractionOfFullScale: tidy(frac) },
    digital: { volumeDb: p.digitalVolumeDb, ratio: tidy(ratio), fractionOfFullScale: tidy(dFrac) },
    output: { peakVolts: tidy(oOut), demandVolts: tidy(oDemand), limitVolts: OUTPUT_STAGE_LIMIT_V, clips: oClip },
    clippedBeforeDigitalVolume: cClip,
    message: parts.join(' '),
  };
}

// ── 5. Which block to test ─────────────────────────────────────────────────
export const CHAIN_BLOCKS = [
  'anti_alias_filter',
  'converter',
  'clock',
  'digital_processing',
  'dac',
  'reconstruction_filter',
  'output_buffer',
] as const;
export type ChainBlock = (typeof CHAIN_BLOCKS)[number];

export const BLOCK_LABEL: Record<ChainBlock, string> = {
  anti_alias_filter: 'Anti-alias filter',
  converter: 'Analog-to-digital converter',
  clock: 'Sample clock',
  digital_processing: 'Digital processing',
  dac: 'Digital-to-analog converter',
  reconstruction_filter: 'Reconstruction filter',
  output_buffer: 'Output buffer',
};

/** Test points on the fixed chain, in signal order. */
export const TEST_POINTS = {
  TP1: 'TP1: analog input, before the anti-alias filter',
  TP2: 'TP2: converter input, after the anti-alias filter',
  TP3: 'TP3: sample clock line',
  TP4: 'TP4: digital-to-analog converter output, before the reconstruction filter',
  TP5: 'TP5: reconstruction filter output, at the output buffer input',
  TP6: 'TP6: output buffer output, at the output jack',
} as const;
export type TestPointId = keyof typeof TEST_POINTS;

export const SYMPTOMS = ['alias_frequency', 'clipped_at_any_volume', 'clicks_and_pitch_wobble', 'steps_and_high_hash', 'clips_into_load'] as const;
export type Symptom = (typeof SYMPTOMS)[number];

export type BlockAnswer = { ok: true; symptom: Symptom; symptomText: string; block: ChainBlock; blockLabel: string; testPoint: TestPointId; testPointLabel: string; why: string };

const BLOCK_MAP: Record<Symptom, Omit<BlockAnswer, 'ok' | 'symptom' | 'blockLabel' | 'testPointLabel'>> = {
  alias_frequency: {
    symptomText: 'A high test tone comes out as a lower frequency that was never in the input.',
    block: 'anti_alias_filter',
    testPoint: 'TP2',
    why: 'Frequencies above half the sample rate must be removed before the converter samples them. Check at TP2 that the anti-alias filter takes them out.',
  },
  clipped_at_any_volume: {
    symptomText: 'The recording has flat tops even with the digital volume turned all the way down.',
    block: 'converter',
    testPoint: 'TP2',
    why: 'A wave clipped at the converter stays clipped whatever the digital volume does later. Compare the level at TP2 with the converter’s full scale.',
  },
  clicks_and_pitch_wobble: {
    symptomText: 'The sound has clicks and a pitch that wavers, though every analog level is correct.',
    block: 'clock',
    testPoint: 'TP3',
    why: 'Every sample is taken and played on the clock’s timing, so an unsteady or missing clock smears time and pitch. Look at the clock signal at TP3.',
  },
  steps_and_high_hash: {
    symptomText: 'The scope shows small steps on the output wave and the spectrum shows energy far above the audio band.',
    block: 'reconstruction_filter',
    testPoint: 'TP5',
    why: 'The converter’s output is a series of steps; the reconstruction filter smooths the steps into a continuous wave. Compare TP4 with TP5 to see whether the filter is doing its job.',
  },
  clips_into_load: {
    symptomText: 'The output flattens only when a low-impedance load is connected, while the converter levels read normal.',
    block: 'output_buffer',
    testPoint: 'TP6',
    why: 'The output buffer has to drive the load. When the wave is clean at TP5 but flattened at TP6 under load, the output buffer is the block to investigate.',
  },
};

export function blockFor(symptom: Symptom): BlockAnswer | Refusal {
  const m = BLOCK_MAP[symptom];
  if (!m) return { ok: false, reason: 'unknown_symptom', message: 'Pick one of the listed symptoms.' };
  return { ok: true, symptom, ...m, blockLabel: BLOCK_LABEL[m.block], testPointLabel: TEST_POINTS[m.testPoint] };
}

// ── 6. The sampling close-up ───────────────────────────────────────────────
/** Lesson 17's LEVEL key: the test sine's peak at the converter's input. Assumed for this model (NORMAL sits below the
 *  converter's 2 V full scale, TOO HOT above it). */
export const LESSON17_LEVEL_PEAK_V = { normal: 1.5, too_hot: 3 } as const;
/** Lesson 17's second trace: the recording turned down afterward to half its level. Assumed for this model. */
export const TURN_DOWN_RATIO = 0.5;
/** TURN_DOWN_RATIO in dB (Calculator Lab 'level' → 'ampToDb'): −6.0206 dB. */
export const TURN_DOWN_DB = ampToDb(TURN_DOWN_RATIO);

export type Trace = { t: number[]; v: number[] };
export type SampleViewParams = {
  freqHz: number;
  sampleRateHz: number;
  filter: 'in' | 'out';
  inputPeakVolts: number;
  /** Default CONVERTER_FULL_SCALE_V. */
  fullScaleVolts?: number;
  /** A digital volume for the second trace, in dB (−60 to 0), or null / absent for no second trace. */
  turnDownDb?: number | null;
};
export type SampleViewOk = {
  ok: true;
  model: 'ideal_filter';
  inputHz: number;
  sampleRateHz: number;
  nyquistHz: number;
  /** The ideal anti-alias filter's cutoff: the Nyquist frequency. */
  cutoffHz: number;
  filter: 'in' | 'out';
  /** The filter removed the input before the converter (FILTER IN, f above the cutoff). */
  removed: boolean;
  /** The input reached the converter from above the Nyquist frequency, so the samples show a false frequency. */
  aliased: boolean;
  /** Frequency of the rebuilt wave; null when the rebuilt wave is a flat line. */
  outHz: number | null;
  /** At least one sample was past full scale and was written as full scale. */
  clipped: boolean;
  inputPeakVolts: number;
  fullScaleVolts: number;
  /** fs ÷ f, or null for a 0 Hz input. */
  samplesPerCycle: number | null;
  /** The samples repeat every this many samples. */
  repeatSamples: number;
  /** The test sine going in (before the filter). */
  input: Trace;
  /** Every sample written in 0 ≤ t ≤ tEnd. */
  dots: Trace;
  /** The ideal reconstruction of the samples, on the same time grid as `input`. */
  rebuilt: Trace;
  /** The same samples and rebuilt wave turned down afterward by `db`. */
  turnedDown: { db: number; ratio: number; dots: Trace; rebuilt: Trace } | null;
};

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x;
}

export function sampleView(p: SampleViewParams, tEnd: number, n: number): SampleViewOk | Refusal {
  if (!p) return { ok: false, reason: 'not_a_number', message: 'Pick a test frequency, the filter and a level from the keys.' };
  const bad = checkFreqs(p.freqHz, p.sampleRateHz) ?? checkWave(tEnd, n);
  if (bad) return bad;
  if (!Number.isInteger(p.freqHz) || !Number.isInteger(p.sampleRateHz)) {
    return { ok: false, reason: 'not_whole_hertz', message: 'The close-up uses whole numbers of hertz for the test frequency and the sample rate.' };
  }
  if (p.filter !== 'in' && p.filter !== 'out') return { ok: false, reason: 'unknown_filter', message: 'Pick FILTER IN or FILTER OUT.' };
  const fsV = p.fullScaleVolts ?? CONVERTER_FULL_SCALE_V;
  if (!isFiniteNumber(p.inputPeakVolts) || p.inputPeakVolts < 0 || p.inputPeakVolts > 20) {
    return { ok: false, reason: 'input_out_of_range', message: 'The input level runs from 0 V to 20 V peak in this model.' };
  }
  if (!isFiniteNumber(fsV) || fsV < QUANT_FS_RANGE_V.min || fsV > QUANT_FS_RANGE_V.max) {
    return { ok: false, reason: 'full_scale_out_of_range', message: 'The full-scale range runs from 0.1 V to 10 V in this model.' };
  }
  const down = p.turnDownDb ?? null;
  if (down !== null && (!isFiniteNumber(down) || down < -60 || down > 0)) {
    return { ok: false, reason: 'digital_volume_out_of_range', message: 'The digital volume runs from −60 dB to 0 dB in this model.' };
  }
  const f = p.freqHz;
  const fs = p.sampleRateHz;
  const N = fs / gcd(f, fs);
  const lastK = Math.floor(tEnd * fs + 1e-9);
  if (N > SAMPLES_MAX || lastK + 1 > SAMPLES_MAX) {
    return { ok: false, reason: 'sample_count_out_of_range', message: 'The drawing shows 1 to 4096 samples.' };
  }
  const a = aliasFrequency(f, fs) as AliasOk;
  const removed = p.filter === 'in' && a.aliased;
  const A = p.inputPeakVolts;
  // The phase is reduced to one cycle before the sine, so the samples stay exact for large k.
  const raw = (k: number): number => (removed ? 0 : A * Math.sin((2 * Math.PI * ((f * k) % fs)) / fs));
  const write = (k: number): number => Math.min(fsV, Math.max(-fsV, raw(k)));
  let clipped = false;
  const x: number[] = [];
  for (let k = 0; k < N; k++) {
    if (Math.abs(raw(k)) > fsV) clipped = true;
    x.push(write(k));
  }
  // Discrete Fourier transform of one repeat of the samples.
  const half = Math.ceil(N / 2);
  const re: number[] = [];
  const im: number[] = [];
  for (let m = 0; m <= Math.floor(N / 2); m++) {
    let sr = 0;
    let si = 0;
    for (let k = 0; k < N; k++) {
      const ph = (2 * Math.PI * ((m * k) % N)) / N;
      sr += x[k] * Math.cos(ph);
      si -= x[k] * Math.sin(ph);
    }
    re.push(sr);
    im.push(si);
  }
  const rebuildAt = (t: number): number => {
    let s = re[0];
    for (let m = 1; m < half; m++) {
      const w = 2 * Math.PI * ((m * fs) / N) * t;
      s += 2 * (re[m] * Math.cos(w) - im[m] * Math.sin(w));
    }
    if (N % 2 === 0 && N > 1) s += re[N / 2] * Math.cos(Math.PI * fs * t);
    return s / N;
  };
  const t = timeAxis(tEnd, n);
  const input: Trace = { t, v: t.map((u) => A * Math.sin(2 * Math.PI * f * u)) };
  const dots: Trace = { t: [], v: [] };
  for (let k = 0; k <= lastK; k++) {
    dots.t.push(k / fs);
    dots.v.push(write(k));
  }
  const rebuilt: Trace = { t, v: t.map(rebuildAt) };
  let turnedDown: SampleViewOk['turnedDown'] = null;
  if (down !== null) {
    const ratio = dbToAmp(down);
    turnedDown = { db: down, ratio: tidy(ratio), dots: { t: dots.t, v: dots.v.map((v) => v * ratio) }, rebuilt: { t, v: rebuilt.v.map((v) => v * ratio) } };
  }
  // A flat rebuilt wave: the input was removed, or every sample is zero (0 Hz, f = fs, f exactly at the Nyquist
  // frequency sampled at its zero crossings, or no input).
  const flat = removed || x.every((v) => Math.abs(v) <= 1e-12 * Math.max(1, A));
  return {
    ok: true,
    model: 'ideal_filter',
    inputHz: f,
    sampleRateHz: fs,
    nyquistHz: a.nyquistHz,
    cutoffHz: a.nyquistHz,
    filter: p.filter,
    removed,
    aliased: !removed && a.aliased,
    outHz: flat ? null : a.aliasHz,
    clipped,
    inputPeakVolts: A,
    fullScaleVolts: fsV,
    samplesPerCycle: f > 0 ? tidy(fs / f) : null,
    repeatSamples: N,
    input,
    dots,
    rebuilt,
    turnedDown,
  };
}
