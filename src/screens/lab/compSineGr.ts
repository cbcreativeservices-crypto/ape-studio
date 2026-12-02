/**
 * compSineGr — the gain reduction the compressor ENGINE settles at on a steady
 * sine (Compression lab pre-review, 2026-12-01).
 *
 * The engine (Effects.hpp DynamicsEffect) runs a peak detector on |x| at
 * 48 kHz: the ATTACK coefficient while the level rises past it, RELEASE while
 * it falls, and GR = (detector dB − threshold) × (1 − 1/ratio) above the
 * threshold. On a sine the detector rides a little under the peak, so the GR
 * the live readout shows is a little under the static law's (7.0 dB, not 7.5,
 * at THRESH −30 dB, 4:1 on the lab's −20 dBFS SINE 440 Hz). This walks that
 * same detector on the same sine, sample by sample, so the drawing's GR graph
 * and the readout's MODEL value say the number the live readout says.
 * test/screenGuide_compression_20261031.test.ts re-runs the engine the same way.
 *
 * Pure (no React, no Skia): fxLabConfigs and fxAnim both import it.
 */
const FS = 48000;
/** Run long enough for a 100 ms ATTACK to settle; read the last 100 ms. */
const RUN_S = 1.5;
const TAIL_S = 0.1;

const cache = new Map<string, number>();

/** The steady GR (dB, ≥ 0) of a `hz` sine peaking at `peakDb` dBFS: the
 *  largest the settled detector gives over its last 100 ms. */
export function compSineGrDb(thrDb: number, ratio: number, attackMs: number, releaseMs: number, hz = 440, peakDb = -20): number {
  const key = `${thrDb}|${ratio}|${attackMs}|${releaseMs}|${hz}|${peakDb}`;
  const hit = cache.get(key);
  if (hit != null) return hit;
  const a = Math.pow(10, peakDb / 20);
  const aA = 1 - Math.exp(-1 / (0.001 * Math.max(attackMs, 0.01) * FS));
  const aR = 1 - Math.exp(-1 / (0.001 * Math.max(releaseMs, 0.01) * FS));
  const n = Math.round(RUN_S * FS);
  const tail = n - Math.round(TAIL_S * FS);
  const w = (2 * Math.PI * hz) / FS;
  let env = 0;
  let top = 0;
  for (let i = 0; i < n; i++) {
    const x = Math.abs(a * Math.sin(w * i));
    env += (x > env ? aA : aR) * (x - env);
    if (i >= tail && env > top) top = env;
  }
  const over = 20 * Math.log10(top + 1e-12) - thrDb;
  const gr = over > 0 ? over * (1 - 1 / Math.max(ratio, 1)) : 0;
  if (cache.size > 256) cache.clear();
  cache.set(key, gr);
  return gr;
}
