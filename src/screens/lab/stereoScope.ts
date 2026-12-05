/**
 * The Stereo Imaging display's model (2026-12-05): the numbers the drawing
 * prints and the guide quotes, from the engine's own law (modules/ape-dsp
 * Effects.hpp StereoEffect.processStereo and Generator.hpp spreadSample).
 * Pure functions, no React: test/walkthroughStereo re-runs them.
 *
 * THE LAW, in the engine's order:
 *   MID  m = (L + R) / 2          what L and R share
 *   SIDE s = (L − R) / 2          what differs between them
 *   BASS on 120 Hz: s goes through a high-pass (Biquad::highpass, Butterworth,
 *     |H|² = r⁴ / (1 + r⁴), r = f / 120): below it the SIDE is taken out
 *   s × WIDTH / 100
 *   L = m + s,  R = m − s
 *   MONO CHECK ON: L = R = (L + R) / 2 = m   (the SIDE cancels)
 *   PAN, last: L × cos((pan + 1)π/4)·√2,  R × sin((pan + 1)π/4)·√2
 *     (CENTER leaves both as they are; L turns R off and lifts L by √2).
 *
 * THE SOURCES, as the generator makes them (engine 10 and later):
 *   SINE 440 Hz · STEREO   R is the same sine, 1.1 rad behind L;
 *   PINK NOISE · STEREO    R = cos(1.1)·L + sin(1.1)·(a second pink noise);
 *   PINK NOISE · MONO      R = L: no SIDE at all.
 */

/** The SINE source, and the frequency the dot on the graph marks, Hz. */
export const STEREO_TONE_HZ = 440;

/** How far R is behind L in the stereo sources, radians (fxViz.tsx
 *  STEREO_TEST_LR_RAD: the test pins the two as equal). */
export const STEREO_LR_RAD = 1.1;

/** The BASS key's one frequency, Hz. */
export const STEREO_BASS_HZ = 120;

/** The frequency graph's scale: 20 Hz at its left edge to 20 kHz at the right,
 *  each step to the right a multiplication (the scale of every frequency graph
 *  in the labs), so the low end BASS works on has room. It never follows a
 *  control. */
export const STEREO_F_MIN = 20;
export const STEREO_F_MAX = 20000;

/** The Hz marks under the graph. 120 is BASS's own frequency. */
export const STEREO_HZ_ROW: readonly (readonly [number, string])[] = [
  [20, '20'], [120, '120'], [1000, '1k'], [10000, '10k'], [20000, '20k Hz'],
];

/** The top of the graph: WIDTH's own top, 200%, as a share (2 = 200%). */
export const STEREO_SHARE_MAX = 2;

/** The sources the display tells apart: SINE 440 Hz · STEREO, PINK NOISE ·
 *  STEREO, PINK NOISE · MONO, and 'monoSine' (a build before engine 10 has no
 *  stereo sources: its SINE and PINK NOISE are the same in L and R, and are
 *  drawn that way). */
export type StereoSrc = 'sine' | 'pink' | 'mono' | 'monoSine';

/** True for a source that is the same in L and R. */
export function stereoSrcIsMono(src: StereoSrc): boolean {
  return src === 'mono' || src === 'monoSine';
}

/** True for a source drawn as one sine (the dot and its reading show). */
export function stereoSrcIsSine(src: StereoSrc): boolean {
  return src === 'sine' || src === 'monoSine';
}

/** PINK NOISE as the wave box draws it: nineteen sines a third of an octave
 *  apart, 55 Hz to 3.52 kHz, all the same height (pink noise has the same
 *  energy in every octave). Four of them are below 120 Hz, so BASS has a part
 *  of the drawn noise to work on. 440 Hz is one of them. */
export const STEREO_NOISE_HZ: readonly number[] = [55, 69, 87, 110, 139, 175, 220, 277, 349, 440, 554, 698, 880, 1109, 1397, 1760, 2217, 2794, 3520];

/** Where `f` (Hz) sits across the graph, 0 (left edge) to 1 (right edge). */
export function stereoHzFrac(f: number): number {
  const c = Math.min(STEREO_F_MAX, Math.max(STEREO_F_MIN, f));
  return Math.log(c / STEREO_F_MIN) / Math.log(STEREO_F_MAX / STEREO_F_MIN);
}

/** The BASS high-pass at `f` (Hz) as [real, imaginary]: what it does to the
 *  SIDE's height (the length) and timing (the angle). OFF = [1, 0]. */
export function stereoBassH(f: number, bassHz: number): [number, number] {
  if (!(bassHz > 0)) return [1, 0];
  const r = f / bassHz;
  // H(jr) = −r² / ((1 − r²) + j·√2·r)
  const dr = 1 - r * r;
  const di = Math.SQRT2 * r;
  const den = dr * dr + di * di;
  return [(-r * r * dr) / den, (r * r * di) / den];
}

/** How much of the SIDE at `f` (Hz) the BASS high-pass lets through, 0 to 1. */
export function stereoBassGain(f: number, bassHz: number): number {
  const [re, im] = stereoBassH(f, bassHz);
  return Math.hypot(re, im);
}

/** True when nothing differs between L and R after the stage: a mono source,
 *  MONO CHECK ON, or WIDTH at 0%. */
export function stereoNoSide(src: StereoSrc, widthPct: number, monoFold: boolean): boolean {
  return stereoSrcIsMono(src) || monoFold || widthPct <= 0;
}

/** THE GRAPH'S LINE: how much SIDE there is at `f` (Hz) after the stage, as a
 *  share of the SIDE the stereo source came in with (1 = as it came in, 2 =
 *  twice as much, 0 = none: L and R are the same there). */
export function stereoSideShare(f: number, src: StereoSrc, widthPct: number, monoFold: boolean, bassHz: number): number {
  if (stereoNoSide(src, widthPct, monoFold)) return 0;
  return (widthPct / 100) * stereoBassGain(f, bassHz);
}

/** The share of SIDE at 440 Hz, in whole percent. */
export function stereoTonePct(src: StereoSrc, widthPct: number, monoFold: boolean, bassHz: number): number {
  return Math.round(100 * stereoSideShare(STEREO_TONE_HZ, src, widthPct, monoFold, bassHz));
}

/** The words beside the graph's title with a sine source. */
export function stereoToneText(src: StereoSrc, widthPct: number, monoFold: boolean, bassHz: number): string {
  return `${STEREO_TONE_HZ} Hz: SIDE ${stereoTonePct(src, widthPct, monoFold, bassHz)}%`;
}

/** The words written on the graph while its line lies at 0%: why no SIDE is
 *  left. '' while there is some. The source comes first (nothing went in),
 *  then MONO CHECK, then WIDTH. */
export function stereoNoSideNote(src: StereoSrc, widthPct: number, monoFold: boolean): string {
  if (stereoSrcIsMono(src)) return 'NO SIDE: THIS SOURCE IS THE SAME IN L AND R';
  if (monoFold) return 'NO SIDE: MONO CHECK ADDED L AND R INTO ONE';
  if (widthPct <= 0) return 'NO SIDE: WIDTH IS AT 0%';
  return '';
}

/** The graph's line as points [Hz, share], left to right, `n` even steps
 *  across the graph (even on its own scale), plus 120 Hz and 440 Hz exactly. */
export function stereoCurve(src: StereoSrc, widthPct: number, monoFold: boolean, bassHz: number, n: number): [number, number][] {
  const fs: number[] = [];
  const span = Math.log(STEREO_F_MAX / STEREO_F_MIN);
  for (let i = 0; i <= n; i++) fs.push(STEREO_F_MIN * Math.exp((span * i) / n));
  fs.push(STEREO_BASS_HZ, STEREO_TONE_HZ);
  fs.sort((a, b) => a - b);
  return fs.map((f) => [f, stereoSideShare(f, src, widthPct, monoFold, bassHz)]);
}

/** One sine of a source, split the engine's way. A value at angle θ is
 *  re·sin θ + im·cos θ.
 *    m   the MID;   s  the SIDE with BASS OFF;   sb  the SIDE through the
 *    120 Hz high-pass (BASS on 120 Hz). */
export type StereoPart = { f: number; mRe: number; mIm: number; sRe: number; sIm: number; sbRe: number; sbIm: number };

/** The sines the wave box draws for a source, with fixed, seeded angles so the
 *  drawing never jumps between renders. The seed is picked so the drawn noise
 *  is the engine's noise: L and R as alike as the engine makes them (0.46 here,
 *  cos 1.1 = 0.454 in the engine) and equally loud (within 0.05 dB). Of the
 *  seeds that do both (60,000 tried) it is the one whose noise has the lowest
 *  tallest moment (stereoPeak), so the everyday wave is
 *  drawn as large as the box allows. */
export function stereoParts(src: StereoSrc): StereoPart[] {
  const sine = stereoSrcIsSine(src);
  const fsHz = sine ? [STEREO_TONE_HZ] : STEREO_NOISE_HZ;
  const c = Math.cos(STEREO_LR_RAD);
  const s = Math.sin(STEREO_LR_RAD);
  const out: StereoPart[] = [];
  let seed = 0x3cee8916;
  const next = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return (seed / 0x7fffffff) * 2 * Math.PI;
  };
  for (const f of fsHz) {
    // L = sin(θ + a);  R per the source.
    const a = sine ? 0 : next();
    const b = sine ? 0 : next();
    const lRe = Math.cos(a);
    const lIm = Math.sin(a);
    let rRe = lRe;
    let rIm = lIm;
    if (src === 'sine') {
      rRe = Math.cos(-STEREO_LR_RAD);
      rIm = Math.sin(-STEREO_LR_RAD);
    } else if (src === 'pink') {
      rRe = c * lRe + s * Math.cos(b);
      rIm = c * lIm + s * Math.sin(b);
    }
    const mRe = (lRe + rRe) / 2;
    const mIm = (lIm + rIm) / 2;
    const sRe = (lRe - rRe) / 2;
    const sIm = (lIm - rIm) / 2;
    const [hRe, hIm] = stereoBassH(f, STEREO_BASS_HZ);
    out.push({ f, mRe, mIm, sRe, sIm, sbRe: sRe * hRe - sIm * hIm, sbIm: sRe * hIm + sIm * hRe });
  }
  return out;
}

/** L and R leaving the stage at time `t` (seconds), the engine's order. */
export function stereoOutAt(parts: StereoPart[], t: number, widthPct: number, pan: number, monoFold: boolean, bassOn: boolean): [number, number] {
  let m = 0;
  let sd = 0;
  for (const p of parts) {
    const th = 2 * Math.PI * p.f * t;
    const sn = Math.sin(th);
    const cs = Math.cos(th);
    m += p.mRe * sn + p.mIm * cs;
    sd += bassOn ? p.sbRe * sn + p.sbIm * cs : p.sRe * sn + p.sIm * cs;
  }
  sd *= widthPct / 100;
  let l = m + sd;
  let r = m - sd;
  if (monoFold) l = r = m;
  const gL = Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
  const gR = Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
  return [l * gL, r * gR];
}

/** L and R going in at time `t` (seconds). */
export function stereoInAt(parts: StereoPart[], t: number): [number, number] {
  let m = 0;
  let sd = 0;
  for (const p of parts) {
    const th = 2 * Math.PI * p.f * t;
    const sn = Math.sin(th);
    const cs = Math.cos(th);
    m += p.mRe * sn + p.mIm * cs;
    sd += p.sRe * sn + p.sIm * cs;
  }
  return [m + sd, m - sd];
}

/** The tallest the drawing can ever get for a source: WIDTH 200% with PAN on
 *  L or R, BASS OFF and on 120 Hz (the high-pass shifts the SIDE's timing, so
 *  with BASS on a moment can be taller), over 0.3 s (sampled every 0.05 ms).
 *  The wave box is scaled to this
 *  once per source, so no setting ever runs out of the box and the scale never
 *  follows a control. */
export function stereoPeak(parts: StereoPart[]): number {
  let mx = 1e-6;
  for (let i = 0; i < 6000; i++) {
    const t = i * 0.00005;
    for (const bassOn of [false, true]) {
      const [l] = stereoOutAt(parts, t, 200, -1, false, bassOn);
      const [, r] = stereoOutAt(parts, t, 200, 1, false, bassOn);
      if (Math.abs(l) > mx) mx = Math.abs(l);
      if (Math.abs(r) > mx) mx = Math.abs(r);
    }
  }
  return mx;
}

const PEAKS: Partial<Record<StereoSrc, number>> = {};
/** The scale of a source, worked out once: stereoPeak of its STEREO form. A
 *  mono source is drawn on the scale of the stereo one, so picking PINK NOISE
 *  · MONO after PINK NOISE · STEREO never changes the size of the drawing. */
export function stereoPeakOf(src: StereoSrc): number {
  const key: StereoSrc = stereoSrcIsSine(src) ? 'sine' : 'pink';
  const hit = PEAKS[key];
  if (hit !== undefined) return hit;
  const v = stereoPeak(stereoParts(key));
  PEAKS[key] = v;
  return v;
}
