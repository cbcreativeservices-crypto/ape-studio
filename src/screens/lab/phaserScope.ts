/**
 * The Phaser display's model (2026-12-04): the numbers the drawing prints and
 * the guide quotes, from the engine's own law (modules/ape-dsp Effects.hpp
 * ModEffect, phaser: N first-order all-pass stages in a row, all at one
 * corner fc = center · 2^(2·depth·sin(2π·rate·t)), clamped 40 Hz … 0.45·fs;
 * the row's previous output fed back in × RES; out = (1 − mix)·x + mix·row,
 * and the lab fixes mix at 0.5). Pure functions, no React:
 * test/walkthroughPhaser re-runs them.
 *
 * Each stage turns the sound's phase, more at high frequencies than at low
 * ones, without changing its level. Where the stages together turn it half a
 * cycle, the turned sound is exactly opposite the original: the two cancel,
 * and the frequency graph dips. N stages can do that at N ÷ 2 frequencies, so
 * every two stages make one dip. The dips are not evenly spaced in Hz.
 */

/** The engine's sample rate for the model, Hz (the labs' own). */
export const PHASER_FS = 48000;
/** How far the sweep takes the corner each way at DEPTH 100%, in octaves. */
export const PHASER_SWEEP_OCT = 2;
/** The engine's clamp on the corner, Hz. */
export const PHASER_MIN_HZ = 40;
export const PHASER_MAX_HZ = PHASER_FS * 0.45;
/** The lab's fixed MIX (fxLabConfigs phaserConfig `fixed`). */
export const PHASER_MIX = 0.5;

/** The frequency graphs' scale: 20 Hz at the left edge to 20 000 Hz at the
 *  right, each octave the same width. It never follows a control (rulebook
 *  60, 61). */
export const PHASER_F_MIN = 20;
export const PHASER_F_MAX = 20000;
/** The level scale, dB above and below the level of the sound going in (the
 *  Flanger lab's own, so the two graphs read the same way). The tallest peak
 *  is +4.9 dB (RES 60%). A full cancel runs off the floor. */
export const PHASER_DB_TOP = 20;
export const PHASER_DB_FLOOR = -20;
/** The one grid line under 0 dB, labeled on the IN graph. */
export const PHASER_DB_GRID = -10;

/** The time the SWEEP graph spans, ms (NOW at the right edge): 1 swing at
 *  0.1 Hz, 3 at 0.3 Hz, 10 at 1 Hz, 30 at 3 Hz. */
export const PHASER_GRAPH_SPAN_MS = 10000;
/** One time division on the graph, ms. */
export const PHASER_GRAPH_DIV_MS = 2000;
/** The graph's frequency scale, Hz, each octave the same height: every
 *  setting fits (400 Hz ÷ 4 = 100 Hz up to 2000 Hz × 4 = 8000 Hz). */
export const PHASER_GRAPH_MIN_HZ = 80;
export const PHASER_GRAPH_MAX_HZ = 10000;
/** The graph's labeled lines, Hz, two octaves apart (the tall display labels
 *  all four, the short one every other). */
export const PHASER_GRAPH_LINES_HZ = [8000, 2000, 500, 125] as const;
/** History samples the graph keeps across its span: one every 20 ms. */
export const PHASER_GRAPH_SAMPLES = 500;

/** The corner at LFO phase `phase` (radians), Hz: the engine's law. */
export function phaserCornerHz(centerHz: number, depth: number, phase: number): number {
  'worklet';
  const f = centerHz * Math.pow(2, PHASER_SWEEP_OCT * depth * Math.sin(phase));
  return f < PHASER_MIN_HZ ? PHASER_MIN_HZ : f > PHASER_MAX_HZ ? PHASER_MAX_HZ : f;
}

/** The lowest and the highest corner the sweep reaches, Hz. */
export function phaserCornerRangeHz(centerHz: number, depth: number): [number, number] {
  return [phaserCornerHz(centerHz, depth, -Math.PI / 2), phaserCornerHz(centerHz, depth, Math.PI / 2)];
}

/** True when nothing moves: DEPTH (SWEEP) on STATIC. */
export function phaserIsStill(depth: number): boolean {
  return depth <= 0.001;
}

/** The text beside the graph: where the middle of the dips goes, in whole Hz
 *  ("500 to 2000 Hz"), or the one place it stays at STATIC ("1000 Hz"). */
export function phaserRangeText(centerHz: number, depth: number): string {
  if (phaserIsStill(depth)) return `${Math.round(centerHz)} Hz`;
  const [lo, hi] = phaserCornerRangeHz(centerHz, depth);
  return `${Math.round(lo)} to ${Math.round(hi)} Hz`;
}

/** How many dips N stages make: one for every two stages. */
export function phaserDipCount(stages: number): number {
  return Math.floor(stages / 2);
}

/** |H| of the phaser at f (Hz) with its corner at `fcHz`: what the OUT graph
 *  draws, as a share of the level going in (1 = the same level). */
export function phaserMag(f: number, fcHz: number, stages: number, fb: number, mixIn?: number): number {
  'worklet';
  // No default parameter here: a worklet must not read a module constant in one (emulator 2026-10-14).
  const mix = mixIn === undefined ? PHASER_MIX : mixIn;
  const t = Math.tan((Math.PI * Math.min(f, 23000)) / PHASER_FS) / Math.tan((Math.PI * fcHz) / PHASER_FS);
  const phi = -2 * stages * Math.atan(t);
  // The feedback is the row's PREVIOUS output sample.
  const wv = (2 * Math.PI * f) / PHASER_FS;
  const ar = Math.cos(phi);
  const ai = Math.sin(phi);
  const dr = 1 - fb * Math.cos(phi - wv);
  const di = -fb * Math.sin(phi - wv);
  const den = Math.max(dr * dr + di * di, 1e-9);
  const yr = (ar * dr + ai * di) / den;
  const yi = (ai * dr - ar * di) / den;
  const hr = 1 - mix + mix * yr;
  const hi = mix * yi;
  return Math.sqrt(hr * hr + hi * hi);
}

/** Where the dips sit with RES at 0%, Hz, lowest first: the frequencies where
 *  the stages together turn the phase an odd number of half cycles. (RES
 *  moves them up a little: 415 Hz becomes 418 Hz at 30%.) */
export function phaserDipsHz(fcHz: number, stages: number): number[] {
  const out: number[] = [];
  const tc = Math.tan((Math.PI * fcHz) / PHASER_FS);
  for (let k = 1; k <= phaserDipCount(stages); k++) {
    const f = (PHASER_FS / Math.PI) * Math.atan(tc * Math.tan(((2 * k - 1) * Math.PI) / (2 * stages)));
    out.push(f);
  }
  return out;
}

/** The level at the tops between the dips and at the bottom of the dips, dB
 *  against the level going in, found on the curve between 20 Hz and 20 kHz:
 *  [highest top, shallowest dip's bottom]. For the tests and the truth sheet. */
export function phaserExtremesDb(fcHz: number, stages: number, fb: number): [number, number] {
  const N = 8000;
  let top = -1e9;
  let prev = 0;
  let cur = 0;
  let dip = -1e9;
  const at = (i: number) => 20 * Math.log10(Math.max(phaserMag(PHASER_F_MIN * Math.pow(PHASER_F_MAX / PHASER_F_MIN, i / N), fcHz, stages, fb), 1e-6));
  prev = at(0);
  cur = at(1);
  for (let i = 2; i <= N; i++) {
    const nxt = at(i);
    if (cur > top) top = cur;
    if (cur < prev && cur <= nxt && cur < -6 && cur > dip) dip = cur;
    prev = cur;
    cur = nxt;
  }
  return [top, dip];
}
