/**
 * The Phase display's model (2026-12-05): the numbers the drawing prints and
 * the guide quotes, from the engine's own law (modules/ape-dsp Effects.hpp
 * StereoEffect: R × −1 on FLIPPED Ø, R delayed by τ, MONO = (L + R) / 2).
 * Pure functions, no React: test/walkthroughPhase re-runs them.
 *
 * The same sound goes into L and R. With R late by τ (and turned over by a
 * flip), adding L and R leaves of a frequency f:
 *   NORMAL     |1 + e^(−j2πfτ)| / 2 = |cos(π·f·τ)|
 *   FLIPPED Ø  |1 − e^(−j2πfτ)| / 2 = |sin(π·f·τ)|
 * of its height going in. So with a delay some frequencies are left whole and
 * some are gone, evenly spaced 1/τ apart (a comb). A flip swaps the two sets:
 * the gaps move, they never close. Only τ = 0 on NORMAL leaves every
 * frequency whole; τ = 0 on FLIPPED Ø leaves nothing.
 */

/** The SINE source, and the frequency the dot on the graph marks, Hz. */
export const PHASE_TONE_HZ = 440;

/** The frequency graph's scale: 0 Hz at its left edge to this at the right, in
 *  even steps (a straight scale), so gaps that are evenly spaced LOOK evenly
 *  spaced (the Flanger display's rule). It never follows a control. */
export const PHASE_F_MAX = 4000;

/** The Hz marks under the graph. */
export const PHASE_HZ_ROW: readonly (readonly [number, string])[] = [
  [0, '0'], [1000, '1k'], [2000, '2k'], [3000, '3k'], [4000, '4k Hz'],
];

/** PINK NOISE as the wave box draws it: sixteen sines a third of an octave
 *  apart, 110 Hz to 3.52 kHz, all the same height (pink noise has the same
 *  energy in every octave). Their frequencies share no common period inside
 *  the DELAY R range, so no delay from 0.1 to 10 ms lines them all up again:
 *  the drawn sum is only whole at 0 ms, as the real noise is. 440 Hz is one of
 *  them. */
export const PHASE_NOISE_HZ: readonly number[] = [110, 139, 175, 220, 277, 349, 440, 554, 698, 880, 1109, 1397, 1760, 2217, 2794, 3520];

/** How much of frequency `f` (Hz) is left when L and R are added, as a share
 *  of its height going in (1 = all of it, 0 = none). */
export function phaseMonoLeft(f: number, tauMs: number, flipped: boolean): number {
  'worklet';
  const th = (Math.PI * f * tauMs) / 1000;
  return Math.abs(flipped ? Math.sin(th) : Math.cos(th));
}

/** What is left of the 440 Hz sine in MONO (L+R), in whole percent. */
export function phaseToneLeftPct(tauMs: number, flipped: boolean): number {
  return Math.round(100 * phaseMonoLeft(PHASE_TONE_HZ, tauMs, flipped));
}

/** The words beside the graph's title with SINE 440 Hz. */
export function phaseToneText(tauMs: number, flipped: boolean): string {
  return `${PHASE_TONE_HZ} Hz: ${phaseToneLeftPct(tauMs, flipped)}% KEPT`;
}

/** The frequencies of which nothing is left, from 0 Hz up to `fMax`. With no
 *  delay there are none on NORMAL, and on FLIPPED Ø every frequency is one
 *  (the list is then empty too: see phaseAllGone). */
export function phaseGapsHz(tauMs: number, flipped: boolean, fMax: number = PHASE_F_MAX): number[] {
  if (!(tauMs > 0)) return [];
  const step = 1000 / tauMs;
  const out: number[] = [];
  for (let f = flipped ? 0 : step / 2; f <= fMax + 1e-6; f += step) out.push(f);
  return out;
}

/** The frequencies left whole, from 0 Hz up to `fMax` (with a delay). */
export function phaseWholeHz(tauMs: number, flipped: boolean, fMax: number = PHASE_F_MAX): number[] {
  if (!(tauMs > 0)) return [];
  const step = 1000 / tauMs;
  const out: number[] = [];
  for (let f = flipped ? step / 2 : 0; f <= fMax + 1e-6; f += step) out.push(f);
  return out;
}

/** How far apart the gaps are, Hz (1000 ÷ the delay in ms). */
export function phaseGapSpacingHz(tauMs: number): number {
  return 1000 / tauMs;
}

/** True when adding L and R leaves nothing at all: R flipped, no delay. */
export function phaseAllGone(tauMs: number, flipped: boolean): boolean {
  return flipped && tauMs === 0;
}

/** The graph's line as points [Hz, share left], left to right: one point per
 *  `stepHz`, plus every gap and every whole frequency exactly, so a gap never
 *  goes missing between two points however close the gaps are. */
export function phaseCurve(tauMs: number, flipped: boolean, stepHz: number, fMax: number = PHASE_F_MAX): [number, number][] {
  const fs: number[] = [];
  for (let f = 0; f < fMax; f += stepHz) fs.push(f);
  fs.push(fMax);
  for (const f of phaseGapsHz(tauMs, flipped, fMax)) fs.push(f);
  for (const f of phaseWholeHz(tauMs, flipped, fMax)) fs.push(f);
  fs.sort((a, b) => a - b);
  const out: [number, number][] = [];
  let last = -1;
  for (const f of fs) {
    if (f - last < 1e-6) continue;
    last = f;
    out.push([f, phaseMonoLeft(f, tauMs, flipped)]);
  }
  return out;
}

/** The sines the wave box draws for a source: [Hz, height, starting angle].
 *  SINE 440 Hz is one; PINK NOISE is PHASE_NOISE_HZ with fixed, seeded angles
 *  so the drawing never jumps between renders. */
export function phaseParts(noise: boolean): { f: number; a: number; ph: number }[] {
  if (!noise) return [{ f: PHASE_TONE_HZ, a: 1, ph: 0 }];
  const out: { f: number; a: number; ph: number }[] = [];
  let seed = 0x2545f491;
  for (const f of PHASE_NOISE_HZ) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    out.push({ f, a: 1, ph: (seed / 0x7fffffff) * 2 * Math.PI });
  }
  return out;
}

/** The highest |sum| of the sines over 0.2 s (sampled every 0.05 ms): the wave
 *  box scales the source so this peak is the height of the SINE. */
export function phasePeak(parts: { f: number; a: number; ph: number }[]): number {
  if (parts.length === 1) return parts[0].a;
  let m = 1e-6;
  for (let i = 0; i < 4000; i++) {
    const t = i * 0.00005;
    let v = 0;
    for (let j = 0; j < parts.length; j++) v += parts[j].a * Math.sin(2 * Math.PI * parts[j].f * t + parts[j].ph);
    if (Math.abs(v) > m) m = Math.abs(v);
  }
  return m;
}
