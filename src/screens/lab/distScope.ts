/**
 * DISTORTION LAB · the model behind the HARMONICS graph (2026-12-04).
 *
 * Pure numbers, no React: the lab's drawing (fxAnim.tsx DistFlow) and its
 * tests import this. It runs the engine's own law, sample by sample
 * (modules/ape-dsp/ios/core/Effects.hpp DistortionEffect):
 *
 *   x·DRIVE → shape (HARD: cut at ±1 · SOFT: tanh · TUBE: tanh(x + 0.4) − tanh(0.4))
 *   OVERSAMPLING ON: the shape runs at 4 × the sample rate (the input joined
 *     by straight lines between samples), then two low-pass filters (each
 *     2nd-order, 0.45 × the sample rate, Q 0.707) and every 4th sample kept;
 *   OVERSAMPLING OFF: the shape runs at the sample rate itself;
 *   → a DC blocker (one pole, about 10 Hz) → MIX with the clean input.
 *
 * and measures how loud each frequency of the result is. A frequency that is
 * a whole multiple of the note is a HARMONIC. Any other frequency is an
 * ALIAS: a harmonic too high for the sample rate (above half of it), which
 * digital audio holds at a wrong, lower frequency instead.
 *
 * Levels are in dBFS: 0 dBFS is a sine whose peaks touch the 0 dBFS lines.
 *
 * HOW IT IS WORKED OUT. The output repeats every fs / gcd(note, fs) samples
 * (2400 for 220 Hz, 48 for 5 kHz at 48 kHz). One such period of the shaper's
 * output is taken once the two filters have settled, and split into its
 * frequencies (a mixed-radix FFT: about a hundredth of a second on a phone,
 * so the graph follows the DRIVE slider). The DC blocker and MIX are then
 * applied per frequency, which is exact for a steady sound.
 */

/** The engine's sample rate the model runs at. */
export const DIST_FS = 48000;
/** The lab sine's peak: −20 dBFS (fxLabConfigs SOURCE_PEAK_DB). */
export const DIST_SCOPE_IN_PEAK = 0.1;
/** The HARMONICS graph: an octave scale between these two frequencies. */
export const DIST_F_MIN = 100;
export const DIST_F_MAX = 20000;
/** Its level scale: the top line and the floor, dBFS. A line under the floor is not drawn. */
export const DIST_DB_TOP = 6;
export const DIST_DB_FLOOR = -60;
/** The level lines the graph labels, dBFS. */
export const DIST_DB_LINES = [0, -20, -40, -60] as const;
/** The frequency marks under the graph, Hz. */
export const DIST_HZ_MARKS: readonly (readonly [number, string])[] = [
  [100, '100'],
  [1000, '1k'],
  [10000, '10k'],
];

export type DistType = 'hard' | 'soft' | 'tube';
export type DistPart = {
  /** Frequency, Hz. */
  hz: number;
  /** Level, dBFS. */
  db: number;
  /** note: the source's own frequency · harmonic: a whole multiple of it · alias: any other frequency. */
  kind: 'note' | 'harmonic' | 'alias';
};

const TANH_B = 0.37994896225522488; // tanh(0.4), as the engine writes it

function shape(x: number, type: DistType): number {
  if (type === 'hard') return x > 1 ? 1 : x < -1 ? -1 : x;
  if (type === 'soft') return Math.tanh(x);
  return Math.tanh(x + 0.4) - TANH_B;
}

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}

type LP = { b0: number; b1: number; b2: number; a1: number; a2: number; z1: number; z2: number };
function lowpass(fc: number, q: number, fs: number): LP {
  const w0 = (2 * Math.PI * fc) / fs;
  const cs = Math.cos(w0);
  const al = Math.sin(w0) / (2 * q);
  const a0 = 1 + al;
  return { b0: (1 - cs) / 2 / a0, b1: (1 - cs) / a0, b2: (1 - cs) / 2 / a0, a1: (-2 * cs) / a0, a2: (1 - al) / a0, z1: 0, z2: 0 };
}
function lp(f: LP, x: number): number {
  const y = f.b0 * x + f.z1;
  f.z1 = f.b1 * x - f.a1 * y + f.z2;
  f.z2 = f.b2 * x - f.a2 * y;
  return y;
}

/** The DFT of n real samples, n any product of small primes: X[k] = Σ x[i]·e^(−2πi·k·i/n). */
function dft(x: number[]): { re: number[]; im: number[] } {
  const n = x.length;
  const cs: number[] = new Array(n);
  const sn: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    cs[i] = Math.cos((2 * Math.PI * i) / n);
    sn[i] = -Math.sin((2 * Math.PI * i) / n);
  }
  // rec(off, stride, m) → the DFT of the m samples x[off], x[off + stride], …
  const rec = (off: number, stride: number, m: number): { re: number[]; im: number[] } => {
    if (m === 1) return { re: [x[off]], im: [0] };
    let p = 2;
    while (m % p) p++;
    const q = m / p;
    const subs: { re: number[]; im: number[] }[] = [];
    for (let r = 0; r < p; r++) subs.push(rec(off + r * stride, stride * p, q));
    const re: number[] = new Array(m);
    const im: number[] = new Array(m);
    const tw = n / m; // table step for e^(−2πi/m)
    for (let k = 0; k < m; k++) {
      const kq = k % q;
      let ar = 0;
      let ai = 0;
      for (let r = 0; r < p; r++) {
        const t = ((r * k) % m) * tw;
        const br = subs[r].re[kq];
        const bi = subs[r].im[kq];
        ar += br * cs[t] - bi * sn[t];
        ai += br * sn[t] + bi * cs[t];
      }
      re[k] = ar;
      im[k] = ai;
    }
    return { re, im };
  };
  return rec(0, 1, n);
}

const CACHE = new Map<string, DistPart[]>();
/**
 * The frequencies in the lab's output for a sine source, in rising frequency.
 * Only parts between DIST_F_MIN and DIST_F_MAX and above DIST_DB_FLOOR are
 * returned. Results are kept (the DRIVE slider lands on whole dB, so there are
 * few settings), so dragging the slider back over a value costs nothing.
 */
export function distPartsCached(srcHz: number, driveDb: number, type: DistType, oversampling: boolean, mix: number): DistPart[] {
  const key = `${Math.round(srcHz)}|${Math.round(driveDb * 10)}|${type}|${oversampling ? 1 : 0}|${Math.round(mix * 100)}`;
  let v = CACHE.get(key);
  if (!v) {
    v = distParts(srcHz, driveDb, type, oversampling, mix);
    if (CACHE.size > 400) CACHE.clear();
    CACHE.set(key, v);
  }
  return v;
}

/** The same, worked out afresh each time. */
export function distParts(srcHz: number, driveDb: number, type: DistType, oversampling: boolean, mix: number): DistPart[] {
  const fs = DIST_FS;
  const f0 = Math.round(srcHz);
  if (!(f0 > 0) || f0 >= fs / 2) return [];
  const drive = Math.pow(10, driveDb / 20);
  // Every frequency the output can hold is a multiple of gcd(note, sample rate).
  const step = gcd(f0, fs);
  const n = fs / step; // one whole period of the output, in samples
  // The two filters ring for well under 500 samples: settle over whole periods.
  const warm = Math.ceil(960 / n) * n;
  const up1 = lowpass(fs * 0.45, 0.707, fs * 4);
  const up2 = lowpass(fs * 0.45, 0.707, fs * 4);
  const buf: number[] = new Array(n);
  let prev = 0;
  for (let i = 0; i < warm + n; i++) {
    const x = DIST_SCOPE_IN_PEAK * Math.sin((2 * Math.PI * f0 * i) / fs);
    let y = 0;
    if (oversampling) {
      for (let k = 1; k <= 4; k++) {
        const s = shape((prev + (x - prev) * (k / 4)) * drive, type);
        y = lp(up2, lp(up1, s));
      }
    } else y = shape(x * drive, type);
    prev = x;
    if (i >= warm) buf[i - warm] = y;
  }
  const { re, im } = dft(buf);
  const r1 = 1 - (2 * Math.PI * 10) / fs; // the DC blocker's pole
  const k0 = f0 / step; // the note's own bin
  const parts: DistPart[] = [];
  const kMax = Math.min(Math.floor(DIST_F_MAX / step), n / 2 - 1);
  for (let k = Math.max(1, Math.ceil(DIST_F_MIN / step)); k <= kMax; k++) {
    // The DC blocker at this frequency: (1 − z⁻¹) / (1 − r·z⁻¹), z = e^(iw).
    const w = (2 * Math.PI * k) / n;
    const c = Math.cos(w);
    const s = Math.sin(w);
    const nr = 1 - c;
    const ni = s;
    const dr = 1 - r1 * c;
    const di = r1 * s;
    const dd = dr * dr + di * di;
    const hr = (nr * dr + ni * di) / dd;
    const hi = (ni * dr - nr * di) / dd;
    const yr = (re[k] * hr - im[k] * hi) * mix;
    let yi = (re[k] * hi + im[k] * hr) * mix;
    // MIX: the clean input (a sine that starts at zero: −i·peak·n/2 in its own bin).
    if (k === k0) yi += (1 - mix) * ((-DIST_SCOPE_IN_PEAK * n) / 2);
    const amp = (2 * Math.sqrt(yr * yr + yi * yi)) / n;
    const db = 20 * Math.log10(amp + 1e-12);
    if (db <= DIST_DB_FLOOR) continue;
    const hz = k * step;
    parts.push({ hz, db, kind: hz === f0 ? 'note' : hz % f0 === 0 ? 'harmonic' : 'alias' });
  }
  return parts;
}

/** How many harmonics (the note itself not counted) the graph shows. */
export function distHarmonicCount(parts: DistPart[]): number {
  return parts.filter((p) => p.kind === 'harmonic').length;
}
/** How many alias frequencies the graph shows. */
export function distAliasCount(parts: DistPart[]): number {
  return parts.filter((p) => p.kind === 'alias').length;
}
/** The loudest alias, dBFS, or null when there is none above the floor. */
export function distLoudestAliasDb(parts: DistPart[]): number | null {
  let m: number | null = null;
  for (const p of parts) if (p.kind === 'alias' && (m === null || p.db > m)) m = p.db;
  return m;
}
/** The note's own level, dBFS, or null when it is under the floor. */
export function distNoteDb(parts: DistPart[]): number | null {
  for (const p of parts) if (p.kind === 'note') return p.db;
  return null;
}
/** How the graph writes the note's frequency: "220 Hz", "5 kHz". */
export function distNoteText(srcHz: number): string {
  const f = Math.round(srcHz);
  return f >= 1000 ? `${f % 1000 === 0 ? f / 1000 : (f / 1000).toFixed(1)} kHz` : `${f} Hz`;
}
