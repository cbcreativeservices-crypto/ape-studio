/**
 * Grounding & Electrical Fundamentals Lab — shared numeric helpers for the
 * Phase 3 simulation engines (spec §17: deterministic, bounded, NaN-proof).
 *
 * PURE, zero React / React Native. Node-loadable.
 */

/** A real, finite number (rejects NaN, ±Infinity, strings, null). */
export function isFiniteNumber(x: unknown): x is number {
  return typeof x === 'number' && Number.isFinite(x);
}

/** Trims binary floating-point noise (0.30000000000000004 → 0.3) so an exact
 *  teaching example reads exactly. 12 significant digits is far beyond any
 *  readout and far below any value the lab uses. */
export function tidy(x: number): number {
  if (!Number.isFinite(x)) return x;
  if (x === 0) return 0; // also turns −0 into 0
  return Number(x.toPrecision(12));
}

/** Within a tiny tolerance — for matching a control value to an example state. */
export function near(a: number, b: number, eps = 1e-9): boolean {
  return Math.abs(a - b) <= eps;
}

/** Sum of currents in amps, added in whole milliamps so 1.2 + 0.5 + 3.5 …
 *  lands on exactly 18.7 (lab currents are given to 0.1 A at most). */
export function sumAmps(values: readonly number[]): number {
  let mA = 0;
  for (const v of values) mA += Math.round(v * 1000);
  return mA / 1000;
}

/** A seeded pseudo-random source (mulberry32): the same seed always gives
 *  the same sequence, so a noise trace is reproducible in tests. */
export function seededRandom(seed: number): () => number {
  let s = (Number.isFinite(seed) ? Math.trunc(seed) : 0) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
