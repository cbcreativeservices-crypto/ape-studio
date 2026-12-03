/**
 * compBurstGr — the deepest gain reduction the compressor ENGINE reaches on the
 * lab's 50 ms BURST 1 kHz (owner 2026-12-03: "Vertical GR meter on far right
 * does not show anything").
 *
 * The GR meter is fed the real measured GR only while sound plays, so in the
 * web preview and at the start (stopped) it was always dark. With nothing
 * measured, it now shows this MODEL value: the same number as GR PEAK on the
 * drawing (fxAnim compBurstGrProfile, the engine's detector walked through the
 * burst at 48 kHz). test/walkthroughCompression_20261129.test.ts checks the
 * two agree for every setting the lessons quote.
 *
 * Pure (no React, no Skia), like compSineGr.ts.
 */
const DT = 1000 / 48000;
const BURST_ON_MS = 300;
const BURST_FADE_MS = 10;
const BURST_PERIOD_MS = 3000;
const PEAK = Math.pow(10, -20 / 20);

const cache = new Map<string, number>();

function env(u: number): number {
  if (u < 0 || u >= BURST_ON_MS) return 0;
  // The engine's linear 10 ms fade at the start and the stop (Generator.hpp).
  const fIn = u / BURST_FADE_MS;
  const fOut = (BURST_ON_MS - u) / BURST_FADE_MS;
  return PEAK * (fIn < 1 ? fIn : fOut < 1 ? fOut : 1);
}

function grDb(e: number, thrDb: number, ratio: number): number {
  const over = 20 * Math.log10(e + 1e-12) - thrDb;
  return over > 0 ? over * (1 - 1 / ratio) : 0;
}

/** The lab's GR model on the SOUND EVENT, per ms (fxAnim compBurstGrProfile,
 *  kept in lockstep and checked by test): the gain computer's GR smoothed in
 *  dB — ATTACK while it deepens, RELEASE while it climbs back. */
function profile(thrDb: number, ratio: number, attackMs: number, releaseMs: number): number[] {
  const atk = attackMs > 0.1 ? attackMs : 0.1;
  const rel = releaseMs > 1 ? releaseMs : 1;
  const ratV = ratio > 1 ? ratio : 1;
  const aAtk = 1 - Math.exp(-1 / atk);
  const aRel = 1 - Math.exp(-1 / rel);
  const prof: number[] = [];
  let g = 0;
  for (let m = 0; m < BURST_PERIOD_MS; m++) {
    const lvl = env(m + 0.5);
    const target = lvl > 0 ? grDb(lvl, thrDb, ratV) : 0;
    g += (target > g ? aAtk : aRel) * (target - g);
    prof.push(g);
  }
  return prof;
}

/** GR PEAK (dB, ≥ 0) on the SOUND EVENT at these settings. */
export function compBurstGrPeakDb(thrDb: number, ratio: number, attackMs: number, releaseMs: number): number {
  const key = `${thrDb}|${ratio}|${attackMs}|${releaseMs}`;
  const hit = cache.get(key);
  if (hit != null) return hit;
  const peak = Math.max(...profile(thrDb, ratio, attackMs, releaseMs));
  if (cache.size > 500) cache.clear();
  cache.set(key, peak);
  return peak;
}

/** THE LOUDEST LEVEL THAT COMES OUT (dBFS) on the SOUND EVENT: its level minus
 *  the GR at each ms, plus MAKEUP — what OUT draws. Rule 59: the processor
 *  test checks every control moves it the way a compressor does. */
export function compBurstOutPeakDb(thrDb: number, ratio: number, attackMs: number, releaseMs: number, makeupDb = 0): number {
  const prof = profile(thrDb, ratio, attackMs, releaseMs);
  let out = -200;
  for (let m = 0; m < BURST_ON_MS; m++) {
    const lvl = env(m + 0.5);
    if (lvl > 0) out = Math.max(out, 20 * Math.log10(lvl) - prof[m]);
  }
  return out + makeupDb;
}

/** The GR the settings call for on the sound's peak (the FULL GR line). */
export function compFullGrDb(thrDb: number, ratio: number): number {
  return grDb(PEAK, thrDb, ratio > 1 ? ratio : 1);
}

/** THE GR COLORS (owner 2026-12-03: "gain reduction coloring going below 0 dB
 *  does not make sense - in this case loud (0 dB) should be the same color as
 *  original highest peak"). A GR depth is coloured by the level the sound
 *  comes OUT at: 0 dB of GR is the source's own peak (−20 dBFS), so it takes
 *  the colour the wave's peak has on the display; each dB deeper is a dB
 *  quieter, so the colour cools toward blue. The wave box's dB scale
 *  (fxAnim COMP_FLOOR_DB / COMP_TOP_DB, pinned equal in the walk test). */
export const COMP_SCALE_FLOOR_DB = -60;
export const COMP_SCALE_TOP_DB = -8;
export const COMP_SOURCE_PEAK_DB = -20;
/** The level fraction (0 = the center line, 1 = the box edge) the sound comes
 *  out at with `grDb` of reduction. */
export function compGrLevelFrac(grDb: number): number {
  const f = (COMP_SOURCE_PEAK_DB - Math.max(0, grDb) - COMP_SCALE_FLOOR_DB) / (COMP_SCALE_TOP_DB - COMP_SCALE_FLOOR_DB);
  return f < 0 ? 0 : f > 1 ? 1 : f;
}
