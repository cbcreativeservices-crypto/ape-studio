/**
 * Grounding & Electrical Fundamentals — Lesson 10's LISTEN examples (Phase 5,
 * owner "Start Phase 5", 2026-11-29; spec §3 and §13; decision D11: every
 * sound is made in the app, never a recording, a download or an upload).
 *
 * PURE, zero React / React Native, node-loadable, deterministic. One example
 * per (sound, region, A / B), made from the SAME recipe the display analyzes
 * (engine/hum.ts, fixed seed 7), only longer:
 *
 *   1. EXAMPLE_S seconds at 48 kHz (spec: 3–6 s);
 *   2. DC removed (the mean taken out);
 *   3. a raised-cosine fade in and out of FADE_MS (spec: ≥ 20 ms, no click);
 *   4. peak-normalized against ONE shared reference — the loudest a recipe
 *      can be (program peak + noise peak) maps to EXAMPLE_PEAK, −6 dBFS — so
 *      A and B keep the same program level and the noise is heard at its true
 *      size beside it; any sample still above EXAMPLE_PEAK is scaled down to
 *      it, and anything not finite becomes silence.
 *
 * The player (audio/humPlayer.ts) then plays the file under the app's
 * playback ceiling (applyCeiling, −12 dB), so the loudest sample out of the
 * app is about −18 dBFS. Nothing here is a calibrated level.
 */
import { HUM_SR, NOISE_PEAK, PROGRAM_PEAK, REGION_SOUNDS, SOUND_IDS, dropProgram, humSignal, type AB, type Region, type SoundId } from '../engine/hum.ts';

export const EXAMPLE_SR = HUM_SR;
/** Length of every example (spec §13: 3–6 s). */
export const EXAMPLE_S = 4;
export const EXAMPLE_N = EXAMPLE_SR * EXAMPLE_S;
/** Fade in and out (spec: at least 20 ms). */
export const FADE_MS = 30;
export const FADE_N = Math.round((EXAMPLE_SR * FADE_MS) / 1000);
/** The peak an example is normalized to: −6 dBFS, conservative headroom
 *  BEFORE the playback ceiling. */
export const EXAMPLE_PEAK_DBFS = -6;
export const EXAMPLE_PEAK = 10 ** (EXAMPLE_PEAK_DBFS / 20);
/** The loudest a raw recipe can be: the program's peak plus the noise's. */
const RAW_REF_PEAK = PROGRAM_PEAK + NOISE_PEAK;

/** The cache key of an example. A is the same program for every sound, and
 *  the region only changes the power-line sounds (humAnalysis's rule). */
export function exampleKey(sound: SoundId, region: Region, ab: AB): string {
  const s: SoundId = SOUND_IDS.includes(sound) ? sound : 'clean';
  if (ab === 'a') return 'a';
  const r: Region = region === 50 ? 50 : 60;
  return `${s}|${REGION_SOUNDS.includes(s) ? r : 60}`;
}

const CACHE = new Map<string, Float32Array>();

/** The example for one state (memoized: the same buffer every time). */
export function humExample(sound: SoundId, region: Region, ab: AB): Float32Array {
  const key = exampleKey(sound, region, ab);
  const hit = CACHE.get(key);
  if (hit) return hit;
  const s: SoundId = SOUND_IDS.includes(sound) ? sound : 'clean';
  const r: Region = region === 50 ? 50 : 60;
  const out = shapeExample(humSignal(s, r, ab === 'a' ? 'a' : 'b', 7, EXAMPLE_N));
  CACHE.set(key, out);
  return out;
}

/** How many examples are held (for the test). */
export const heldHumExamples = (): number => CACHE.size;

/** Let every held example go, and the 4 s program they were made from (audit
 *  G-C-005, 2026-12-14): each is 768 KB and nothing reads them once Lesson 10
 *  has closed. The player calls this when the page closes; the next LISTEN
 *  makes its example again, the same samples (fixed seed). */
export function clearHumExamples(): void {
  CACHE.clear();
  dropProgram(EXAMPLE_N);
}

/** DC out, fades on, normalized against the shared reference. Exported so a
 *  test can feed it a hostile buffer (NaN, a DC offset, an overshoot). */
export function shapeExample(x: ArrayLike<number>): Float32Array {
  const n = x.length;
  const y = new Float64Array(n);
  let mean = 0;
  for (let i = 0; i < n; i++) {
    const v = Number.isFinite(x[i]) ? x[i] : 0;
    y[i] = v;
    mean += v;
  }
  mean /= n || 1;
  for (let i = 0; i < n; i++) y[i] -= mean;
  const fade = Math.min(FADE_N, Math.floor(n / 2));
  for (let i = 0; i < fade; i++) {
    const g = 0.5 - 0.5 * Math.cos((Math.PI * i) / fade);
    y[i] *= g;
    y[n - 1 - i] *= g;
  }
  let gain = EXAMPLE_PEAK / RAW_REF_PEAK;
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(y[i]));
  if (peak * gain > EXAMPLE_PEAK) gain = EXAMPLE_PEAK / peak;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const v = y[i] * gain;
    // Float32 rounding must never lift a sample over the limit.
    out[i] = Math.max(-EXAMPLE_PEAK, Math.min(EXAMPLE_PEAK, Number.isFinite(v) ? v : 0));
  }
  return out;
}
