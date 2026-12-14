/**
 * Grounding & Electrical Fundamentals Lab — the noise engines for Lesson 8
 * (ground loops and signal isolation, spec §11) and Lesson 10 (recognizing
 * hum, buzz and interference, spec §13). Phase 4 (owner "Yes, build the
 * rest", 2026-11-29).
 *
 * PURE, zero React / React Native, node-loadable, deterministic (fixed seeds):
 *
 *   groundLoopModel(scenario)  — L8's ILLUSTRATIVE model (never measurements):
 *     which conductive loops exist, both PE connections (always intact — no
 *     input can remove one), and a modeled noise level in words and bars.
 *   humSignal / humAnalysis    — L10's synthesized signatures: a 1 s buffer at
 *     48 kHz (A = the clean program, B = program + the chosen noise), its
 *     waveform window on a stated time base, and its spectrum (Hann-windowed
 *     FFT, 48 000 points → 1 Hz bins, so 50 / 60 / 100 / 120 Hz resolve).
 *   fft                        — a small mixed-radix FFT (factors 2, 3, 5 and
 *     any other prime by a direct DFT), because 48 000 = 2⁷ · 3 · 5³ is not a
 *     power of two and the meter lab offers no FFT of its own.
 *
 * Nothing here plays sound: Lesson 10's LISTEN examples (audio/humExamples.ts)
 * are longer renders of these same recipes (the optional length `n`; the 1 s
 * analysis buffers are unchanged). The signatures are representative recipes
 * made in the app, not recordings of real faults.
 */
import { isFiniteNumber, seededRandom } from './num.ts';

/* ══ Lesson 8 — the illustrative ground-loop model ═══════════════════════ */

export type L08ScenarioId = 's1_healthy' | 's2_susceptible' | 's3_isolator' | 's4_second_path' | 's5_rf';
export const L08_SCENARIOS: readonly L08ScenarioId[] = ['s1_healthy', 's2_susceptible', 's3_isolator', 's4_second_path', 's5_rf'];

/** A conductive loop between the devices.
 *   pe_shield — mixer PE → building earth → speaker PE → speaker chassis →
 *               cable shield → mixer chassis;
 *   usb       — mixer chassis → USB shield → laptop → charger cord PE →
 *               building earth → mixer PE. */
export type LoopId = 'pe_shield' | 'usb';

export type L08Setup = {
  /** A legacy input lets shield current into the audio (pin 1 problem). */
  susceptible: boolean;
  /** A purpose-built line-level isolator sits in the balanced cable. */
  isolator: boolean;
  /** A laptop on its charger is linked to the mixer by USB. */
  laptopUsb: boolean;
  /** A radio transmitter is close to the gear. */
  radio: boolean;
};

/** Each scenario's setup. Scenarios 3–5 are the susceptible system with the
 *  isolator in place; 4 adds the laptop and 5 the transmitter. */
export const L08_SETUP: Readonly<Record<L08ScenarioId, L08Setup>> = {
  s1_healthy: { susceptible: false, isolator: false, laptopUsb: false, radio: false },
  s2_susceptible: { susceptible: true, isolator: false, laptopUsb: false, radio: false },
  s3_isolator: { susceptible: true, isolator: true, laptopUsb: false, radio: false },
  s4_second_path: { susceptible: true, isolator: true, laptopUsb: true, radio: false },
  s5_rf: { susceptible: true, isolator: true, laptopUsb: false, radio: true },
};

/** Relative loop current each loop carries in the model (no units). */
const LOOP_DRIVE: Readonly<Record<LoopId, number>> = { pe_shield: 1, usb: 0.5 };
/** How much loop current becomes audio: a healthy balanced input rejects
 *  almost all of it; a susceptible one lets it in. */
const COUPLING = { healthy: 0.05, susceptible: 1 } as const;
/** Radio pickup in the model: it does not travel round a loop, so isolating
 *  the signal path does not change it. */
const RF_PICKUP = 0.7;

export type NoiseKind = 'none' | 'hum' | 'radio';

export type GroundLoopResult = {
  scenario: L08ScenarioId;
  setup: L08Setup;
  /** The loops present, in drawing order. */
  loops: LoopId[];
  /** Protective earth on each power cord. Always true: no input of this
   *  model can remove protective earth (spec §11). */
  pe: { mixer: true; speaker: true };
  /** Where the isolator breaks the loop (the cable shield), if it does. */
  brokenAt: 'isolator' | null;
  /** Modeled levels, 0–1 (relative, no units). */
  humLevel: number;
  radioLevel: number;
  level: number;
  /** 0–5 bars on the modeled noise meter. */
  bars: number;
  kind: NoiseKind;
  /** The meter's word for it. */
  word: string;
};

export const NOISE_BARS = 5;

/** The modeled noise for a setup (exported so a test can show isolation
 *  leaves radio pickup unchanged). */
export function modelNoise(setup: L08Setup): { loops: LoopId[]; humLevel: number; radioLevel: number } {
  const loops: LoopId[] = [];
  if (!setup.isolator) loops.push('pe_shield');
  if (setup.laptopUsb) loops.push('usb');
  const coupling = setup.susceptible ? COUPLING.susceptible : COUPLING.healthy;
  const drive = loops.reduce((s, l) => s + LOOP_DRIVE[l], 0);
  return { loops, humLevel: Math.min(1, coupling * drive), radioLevel: setup.radio ? RF_PICKUP : 0 };
}

export function groundLoopModel(scenario: L08ScenarioId): GroundLoopResult {
  const id: L08ScenarioId = L08_SCENARIOS.includes(scenario) ? scenario : 's1_healthy';
  const setup = L08_SETUP[id];
  const { loops, humLevel, radioLevel } = modelNoise(setup);
  const level = Math.min(1, Math.max(humLevel, radioLevel));
  const bars = Math.round(level * NOISE_BARS);
  const kind: NoiseKind = level < 0.1 ? 'none' : radioLevel >= humLevel ? 'radio' : 'hum';
  const word = kind === 'none' ? 'NEGLIGIBLE' : kind === 'radio' ? 'RADIO BUZZ' : humLevel >= 0.75 ? 'AUDIBLE HUM' : 'LOWER HUM, STILL THERE';
  return {
    scenario: id,
    setup,
    loops,
    pe: { mixer: true, speaker: true },
    brokenAt: setup.isolator ? 'isolator' : null,
    humLevel,
    radioLevel,
    level,
    bars,
    kind,
    word,
  };
}

/* ══ Lesson 10 — the synthesized signatures ══════════════════════════════ */

export const HUM_SR = 48_000;
/** 1 s analysis window → FFT bins 1 Hz apart. */
export const HUM_N = 48_000;
export const BIN_HZ = HUM_SR / HUM_N;
/** The waveform view's time base: 100 ms across, ticks every 20 ms (six
 *  cycles of 60 Hz, five of 50 Hz). */
export const WAVE_WINDOW_MS = 100;
export const WAVE_TICK_MS = 20;
export const WAVE_SAMPLES = (HUM_SR * WAVE_WINDOW_MS) / 1000;

export type Region = 60 | 50;
export const REGIONS: readonly Region[] = [60, 50];
export type AB = 'a' | 'b';
export type SoundId = 'clean' | 'mains_hum' | 'ripple' | 'buzz' | 'whine' | 'crackle' | 'rf' | 'hiss' | 'transformer_acoustic';
export const SOUND_IDS: readonly SoundId[] = ['clean', 'mains_hum', 'ripple', 'buzz', 'whine', 'crackle', 'rf', 'hiss', 'transformer_acoustic'];
/** The sounds whose recipe follows the power-line frequency. */
export const REGION_SOUNDS: readonly SoundId[] = ['mains_hum', 'ripple', 'buzz', 'transformer_acoustic'];

/** The whine example: a narrow tone in the kilohertz range, drifting a little. */
export const WHINE_HZ = 4700;
const WHINE_DRIFT_HZ = 12;
/** The radio example's burst rate (a common burst rate of a phone's radio):
 *  the audio artifact is a pulse train at this rate and its multiples. */
export const RF_BURST_HZ = 216.7;
const RF_PULSE_S = 0.000577;

/** 'double': twice the power-line frequency from a vibrating core (room
 *  hum) — not supply ripple, though it sits at the same frequency. */
export type PeakKind = 'power' | 'ripple' | 'double' | 'harmonic' | 'tone' | 'burst';
export type RecipePeak = { hz: number; kind: PeakKind; /** a small one beside the main peak */ minor?: true };

/** What the recipe puts in the spectrum (the B buffer's noise part). The
 *  test checks the FFT really finds each one. */
export type Recipe = {
  peaks: RecipePeak[];
  /** Energy spread over the whole range, no single peak (hiss, crackle). */
  broadband: boolean;
  /** Comes and goes (crackle). */
  intermittent: boolean;
  /** The peak the bezel names, or null. */
  main: RecipePeak | null;
};

const BUZZ_HARMONICS = 24;

export function humRecipe(sound: SoundId, region: Region): Recipe {
  const f0 = region === 50 ? 50 : 60;
  switch (sound) {
    case 'mains_hum': {
      const main: RecipePeak = { hz: f0, kind: 'power' };
      return { peaks: [main, { hz: 2 * f0, kind: 'harmonic', minor: true }], broadband: false, intermittent: false, main };
    }
    case 'ripple': {
      const main: RecipePeak = { hz: 2 * f0, kind: 'ripple' };
      return { peaks: [main, { hz: 4 * f0, kind: 'harmonic', minor: true }], broadband: false, intermittent: false, main };
    }
    case 'buzz': {
      const main: RecipePeak = { hz: f0, kind: 'power' };
      const peaks: RecipePeak[] = [main];
      for (let k = 2; k <= BUZZ_HARMONICS; k++) peaks.push({ hz: k * f0, kind: 'harmonic' });
      return { peaks, broadband: false, intermittent: false, main };
    }
    case 'whine': {
      const main: RecipePeak = { hz: WHINE_HZ, kind: 'tone' };
      return { peaks: [main, { hz: 2 * WHINE_HZ, kind: 'tone', minor: true }], broadband: false, intermittent: false, main };
    }
    case 'rf': {
      const main: RecipePeak = { hz: RF_BURST_HZ, kind: 'burst' };
      const peaks: RecipePeak[] = [main];
      for (let k = 2; k <= 6; k++) peaks.push({ hz: Number((k * RF_BURST_HZ).toFixed(1)), kind: 'burst' });
      return { peaks, broadband: false, intermittent: false, main };
    }
    case 'transformer_acoustic': {
      const main: RecipePeak = { hz: 2 * f0, kind: 'double' };
      return {
        peaks: [main, { hz: 4 * f0, kind: 'harmonic' }, { hz: 6 * f0, kind: 'harmonic' }, { hz: 8 * f0, kind: 'harmonic', minor: true }],
        broadband: false,
        intermittent: false,
        main,
      };
    }
    case 'crackle':
      return { peaks: [], broadband: true, intermittent: true, main: null };
    case 'hiss':
      return { peaks: [], broadband: true, intermittent: false, main: null };
    case 'clean':
    default:
      return { peaks: [], broadband: false, intermittent: false, main: null };
  }
}

/** A sine bank written into `out` by a rotating phasor (fast, exact enough
 *  for a teaching display): out[i] += Σ amp·sin(2π f i / SR + phase). */
function addPartial(out: Float64Array, hz: number, amp: number, phase: number): void {
  const w = (2 * Math.PI * hz) / HUM_SR;
  const cw = Math.cos(w);
  const sw = Math.sin(w);
  let s = Math.sin(phase);
  let c = Math.cos(phase);
  for (let i = 0; i < out.length; i++) {
    out[i] += amp * s;
    const s2 = s * cw + c * sw;
    c = c * cw - s * sw;
    s = s2;
    // renormalize now and then so the phasor never drifts in length
    if ((i & 1023) === 1023) {
      const r = Math.hypot(s, c) || 1;
      s /= r;
      c /= r;
    }
  }
}

/** The clean program: an A major chord (440, 554.37, 659.26 Hz, three
 *  partials each), plucked twice a second with a 10 ms smooth attack and an
 *  exponential decay. Nothing below 400 Hz, so the low end stays clear. */
const PROGRAM_NOTES = [440, 554.37, 659.26] as const;
export const PROGRAM_PEAK = 0.34;

function programBuffer(n: number = HUM_N): Float64Array {
  const out = new Float64Array(n);
  for (const f of PROGRAM_NOTES) {
    addPartial(out, f, 0.18, 0);
    addPartial(out, 2 * f, 0.07, 0.4);
    addPartial(out, 3 * f, 0.03, 1.1);
  }
  const attack = Math.round(0.01 * HUM_SR);
  const period = HUM_SR / 2;
  for (let i = 0; i < out.length; i++) {
    const t = i % period;
    const a = t < attack ? 0.5 - 0.5 * Math.cos((Math.PI * t) / attack) : 1;
    out[i] *= a * Math.exp((-3.2 * t) / HUM_SR);
  }
  return scaleToPeak(out, PROGRAM_PEAK);
}

function scaleToPeak(x: Float64Array, peak: number): Float64Array {
  let m = 0;
  for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i]));
  if (m > 0) for (let i = 0; i < x.length; i++) x[i] *= peak / m;
  return x;
}

/** A Gaussian-ish sample from a uniform source (sum of four). */
function gauss(rnd: () => number): number {
  return (rnd() + rnd() + rnd() + rnd() - 2) * 1.732;
}

/** Peak of each noise part (headroom: program + noise stays under 0.8). */
export const NOISE_PEAK = 0.32;

/** The noise part alone (the B buffer is program + this). Seeded. `n` is the
 *  length in samples (default the 1 s analysis buffer). */
export function noiseBuffer(sound: SoundId, region: Region, seed = 7, n: number = HUM_N): Float64Array {
  const out = new Float64Array(n);
  const f0 = region === 50 ? 50 : 60;
  const rnd = seededRandom(seed);
  switch (sound) {
    case 'mains_hum':
      addPartial(out, f0, 1, 0);
      addPartial(out, 2 * f0, 0.05, 0.3);
      break;
    case 'ripple':
      addPartial(out, 2 * f0, 1, 0);
      addPartial(out, 4 * f0, 0.12, 0.5);
      break;
    case 'buzz':
      // A rich, edgy tone: every harmonic of the power-line frequency.
      for (let k = 1; k <= BUZZ_HARMONICS; k++) addPartial(out, k * f0, 1 / Math.pow(k, 0.7), (k * 0.9) % (2 * Math.PI));
      break;
    case 'transformer_acoustic':
      // The core vibrates twice per cycle: mostly 2·f0, with its harmonics.
      addPartial(out, 2 * f0, 1, 0);
      addPartial(out, 4 * f0, 0.42, 0.7);
      addPartial(out, 6 * f0, 0.24, 1.3);
      addPartial(out, 8 * f0, 0.1, 2.1);
      break;
    case 'whine': {
      // A narrow tone with a slow, small drift (0.5 Hz, ±12 Hz) and a weak octave.
      let ph = 0;
      for (let i = 0; i < out.length; i++) {
        const t = i / HUM_SR;
        const f = WHINE_HZ + WHINE_DRIFT_HZ * Math.sin(2 * Math.PI * 0.5 * t);
        ph += (2 * Math.PI * f) / HUM_SR;
        out[i] = Math.sin(ph) + 0.15 * Math.sin(2 * ph);
      }
      break;
    }
    case 'rf': {
      // The demodulated artifact: a raised-cosine pulse at the burst rate.
      const period = HUM_SR / RF_BURST_HZ;
      const width = RF_PULSE_S * HUM_SR;
      for (let i = 0; i < out.length; i++) {
        const p = i % period;
        out[i] = p < width ? 0.5 - 0.5 * Math.cos((2 * Math.PI * p) / width) : 0;
      }
      removeDc(out);
      break;
    }
    case 'hiss':
      for (let i = 0; i < out.length; i++) out[i] = gauss(rnd);
      break;
    case 'crackle': {
      // Random pops: short decaying bursts of noise at random times; the
      // first falls inside the waveform window so the view always shows one.
      // Eleven pops a second (the 1 s buffer: exactly the original recipe).
      const secs = n / HUM_SR;
      const starts = [Math.round(0.031 * HUM_SR)];
      const pops = Math.max(1, Math.round(11 * secs));
      for (let k = 0; k < pops; k++) starts.push(Math.round((0.12 + rnd() * Math.max(0, 0.85 + (secs - 1))) * HUM_SR));
      for (const st of starts) {
        const amp = 0.45 + rnd() * 0.55;
        const len = Math.round((0.0008 + rnd() * 0.0025) * HUM_SR);
        for (let j = 0; j < len && st + j < out.length; j++) out[st + j] += amp * gauss(rnd) * Math.exp((-5 * j) / len);
      }
      removeDc(out);
      break;
    }
    case 'clean':
    default:
      return out;
  }
  return scaleToPeak(out, NOISE_PEAK);
}

function removeDc(x: Float64Array): void {
  let m = 0;
  for (let i = 0; i < x.length; i++) m += x[i];
  m /= x.length || 1;
  for (let i = 0; i < x.length; i++) x[i] -= m;
}

const PROGRAM = new Map<number, Float64Array>();
function program(n: number): Float64Array {
  let p = PROGRAM.get(n);
  if (!p) {
    p = programBuffer(n);
    PROGRAM.set(n, p);
  }
  return p;
}
/** Let the held program of one length go (the LISTEN examples' 4 s program,
 *  1.5 MB, when Lesson 10 closes; audit G-C-005). It is made again, the same
 *  samples, the next time that length is asked for. */
export function dropProgram(n: number): void {
  PROGRAM.delete(n);
}

/** The 1 s buffer the display analyzes: A = the clean program; B = the
 *  program plus the chosen noise ('clean' B is the program alone). `n`: the
 *  length in samples (default 1 s; the LISTEN examples ask for longer). */
export function humSignal(sound: SoundId, region: Region, ab: AB, seed = 7, n: number = HUM_N): Float64Array {
  const len = Number.isInteger(n) && n > 0 ? n : HUM_N;
  const out = new Float64Array(program(len));
  if (ab === 'b') {
    const noise = noiseBuffer(sound, region, seed, len);
    for (let i = 0; i < out.length; i++) out[i] += noise[i];
  }
  return out;
}

/* ── the FFT ──────────────────────────────────────────────────────────── */

function smallestFactor(n: number): number {
  if (n % 2 === 0) return 2;
  for (let p = 3; p * p <= n; p += 2) if (n % p === 0) return p;
  return n;
}

/**
 * The discrete Fourier transform X[k] = Σ x[j]·e^(−2πi jk/N), any N ≥ 1:
 * recursive decimation in time, splitting by the smallest prime factor each
 * level (a direct DFT for a prime). Returns new arrays.
 */
export function fft(re: ArrayLike<number>, im?: ArrayLike<number>): { re: Float64Array; im: Float64Array } {
  const n = re.length;
  const xr = Float64Array.from(re);
  const xi = im ? Float64Array.from(im) : new Float64Array(n);
  if (n === 0) return { re: xr, im: xi };
  // Twiddles of the top size: W_N^j; a sub-size n = N/s uses W_N^(j·s).
  const cosT = new Float64Array(n);
  const sinT = new Float64Array(n);
  for (let j = 0; j < n; j++) {
    cosT[j] = Math.cos((2 * Math.PI * j) / n);
    sinT[j] = -Math.sin((2 * Math.PI * j) / n);
  }
  const outR = new Float64Array(n);
  const outI = new Float64Array(n);
  rec(xr, xi, 0, 1, n, outR, outI, 0, cosT, sinT, n);
  return { re: outR, im: outI };
}

/** FFT of the n inputs x[off + j·stride] into out[o … o+n). */
function rec(
  xr: Float64Array,
  xi: Float64Array,
  off: number,
  stride: number,
  n: number,
  outR: Float64Array,
  outI: Float64Array,
  o: number,
  cosT: Float64Array,
  sinT: Float64Array,
  N: number,
): void {
  if (n === 1) {
    outR[o] = xr[off];
    outI[o] = xi[off];
    return;
  }
  const p = smallestFactor(n);
  const m = n / p;
  const tw = N / n; // twiddle step for this size
  if (m === 1) {
    // a direct DFT of a prime size
    for (let k = 0; k < n; k++) {
      let sr = 0;
      let si = 0;
      for (let j = 0; j < n; j++) {
        const idx = ((j * k) % n) * tw;
        const a = xr[off + j * stride];
        const b = xi[off + j * stride];
        sr += a * cosT[idx] - b * sinT[idx];
        si += a * sinT[idx] + b * cosT[idx];
      }
      outR[o + k] = sr;
      outI[o + k] = si;
    }
    return;
  }
  // p sub-transforms of size m, written to out[o + r·m …]
  for (let r = 0; r < p; r++) rec(xr, xi, off + r * stride, stride * p, m, outR, outI, o + r * m, cosT, sinT, N);
  // combine: X[k + q·m] = Σ_r W_n^(r(k + q m)) · Y_r[k]
  const yr = new Float64Array(p);
  const yi = new Float64Array(p);
  for (let k = 0; k < m; k++) {
    for (let r = 0; r < p; r++) {
      yr[r] = outR[o + r * m + k];
      yi[r] = outI[o + r * m + k];
    }
    for (let q = 0; q < p; q++) {
      const kk = k + q * m;
      let sr = 0;
      let si = 0;
      for (let r = 0; r < p; r++) {
        const idx = ((r * kk) % n) * tw;
        sr += yr[r] * cosT[idx] - yi[r] * sinT[idx];
        si += yr[r] * sinT[idx] + yi[r] * cosT[idx];
      }
      outR[o + kk] = sr;
      outI[o + kk] = si;
    }
  }
}

/** Spectrum floor (dB). */
export const DB_FLOOR = -110;

/** Amplitude spectrum in dB re full scale (a sine of peak 1 reads 0 dB), bins
 *  0 … N/2, Hann window with its coherent gain undone. */
export function spectrumDb(x: ArrayLike<number>): Float32Array {
  const n = x.length;
  const w = new Float64Array(n);
  for (let i = 0; i < n; i++) w[i] = (isFiniteNumber(x[i]) ? x[i] : 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
  const X = fft(w);
  const half = Math.floor(n / 2);
  const out = new Float32Array(half + 1);
  // Hann coherent gain 0.5, one-sided ×2 → |X| · 4 / N
  for (let k = 0; k <= half; k++) {
    const mag = (Math.hypot(X.re[k], X.im[k]) * 4) / n;
    out[k] = Math.max(DB_FLOOR, 20 * Math.log10(mag || 1e-12));
  }
  return out;
}

export type HumAnalysis = {
  sound: SoundId;
  region: Region;
  ab: AB;
  /** The waveform window: the first WAVE_WINDOW_MS of the buffer. */
  wave: Float32Array;
  /** dB per 1 Hz bin, 0 … 24 000 Hz. */
  db: Float32Array;
  recipe: Recipe;
  peak: number;
};

const CACHE = new Map<string, HumAnalysis>();

/** Everything the L10 display draws for one state (memoized: a state is
 *  computed once). Region only matters for the power-line sounds, and A is
 *  the same program for every sound. */
export function humAnalysis(sound: SoundId, region: Region, ab: AB): HumAnalysis {
  const s: SoundId = SOUND_IDS.includes(sound) ? sound : 'clean';
  const r: Region = region === 50 ? 50 : 60;
  const keyRegion = REGION_SOUNDS.includes(s) ? r : 60;
  const key = ab === 'a' ? 'a' : `${s}|${keyRegion}`;
  let hit = CACHE.get(key);
  if (!hit) {
    const buf = humSignal(s, keyRegion, ab === 'a' ? 'a' : 'b');
    let peak = 0;
    for (let i = 0; i < buf.length; i++) peak = Math.max(peak, Math.abs(buf[i]));
    hit = { sound: s, region: keyRegion, ab: ab === 'a' ? 'a' : 'b', wave: Float32Array.from(buf.subarray(0, WAVE_SAMPLES)), db: spectrumDb(buf), recipe: humRecipe(s, keyRegion), peak };
    CACHE.set(key, hit);
  }
  // the region the learner picked is reported even where it changes nothing
  return { ...hit, sound: s, region: r, ab: ab === 'a' ? 'a' : 'b', recipe: ab === 'a' ? humRecipe('clean', r) : humRecipe(s, r) };
}

/** The strongest bin between lo and hi Hz (inclusive). */
export function peakBin(db: ArrayLike<number>, loHz: number, hiHz: number): { hz: number; db: number } {
  const lo = Math.max(0, Math.round(loHz / BIN_HZ));
  const hi = Math.min(db.length - 1, Math.round(hiHz / BIN_HZ));
  let best = lo;
  for (let k = lo; k <= hi; k++) if (db[k] > db[best]) best = k;
  return { hz: best * BIN_HZ, db: db[best] };
}

/** How a peak reads: "60 Hz", "≈ 217 Hz", "≈ 4.7 kHz". */
export function fmtHz(hz: number): string {
  if (!isFiniteNumber(hz)) return '—';
  if (hz >= 1000) return `≈ ${Number((hz / 1000).toFixed(1))} kHz`;
  return Number.isInteger(hz) ? `${hz} Hz` : `≈ ${Math.round(hz)} Hz`;
}
