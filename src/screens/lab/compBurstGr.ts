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
const BURST_ON_MS = 50;
const BURST_FADE_MS = 10;
const BURST_PERIOD_MS = 3000;
const PEAK = Math.pow(10, -20 / 20);

const cache = new Map<string, number>();

function env(u: number): number {
  if (u < 0 || u >= BURST_ON_MS) return 0;
  const fade = u < BURST_FADE_MS ? u / BURST_FADE_MS : 1;
  return PEAK * fade * 0.5 * (1 - Math.cos((2 * Math.PI * u) / BURST_ON_MS));
}

function grDb(e: number, thrDb: number, ratio: number): number {
  const over = 20 * Math.log10(e + 1e-12) - thrDb;
  return over > 0 ? over * (1 - 1 / ratio) : 0;
}

/** GR PEAK (dB, ≥ 0) on the BURST at these settings. */
export function compBurstGrPeakDb(thrDb: number, ratio: number, attackMs: number, releaseMs: number): number {
  const key = `${thrDb}|${ratio}|${attackMs}|${releaseMs}`;
  const hit = cache.get(key);
  if (hit != null) return hit;
  const atk = attackMs > 0.1 ? attackMs : 0.1;
  const rel = releaseMs > 1 ? releaseMs : 1;
  const ratV = ratio > 1 ? ratio : 1;
  const aAtk = 1 - Math.exp(-DT / atk);
  const aRel = 1 - Math.exp(-DT / rel);
  const n = Math.round(BURST_ON_MS / DT);
  const periods = Math.ceil((5 * rel) / BURST_PERIOD_MS) + 2;
  const offDecay = Math.exp(-(BURST_PERIOD_MS - BURST_ON_MS) / rel);
  let e = 0;
  let peak = 0;
  for (let k = 0; k < periods; k++) {
    const last = k === periods - 1;
    for (let j = 0; j < n; j++) {
      const u = j * DT;
      const x = env(u) * Math.abs(Math.sin(2 * Math.PI * u));
      e += (x > e ? aAtk : aRel) * (x - e);
      if (last) peak = Math.max(peak, grDb(e, thrDb, ratV));
    }
    if (!last) e *= offDecay;
  }
  if (cache.size > 500) cache.clear();
  cache.set(key, peak);
  return peak;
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

/** THE LOUDEST LEVEL THAT COMES OUT (dBFS) on the SOUND EVENT at these
 *  settings: its level minus the GR at each moment, plus MAKEUP — what OUT
 *  draws. Rule 59 (owner 2026-12-03: "always check that adjusted settings are
 *  connected to display animations ... the logic of the processor must always
 *  be understood"): test/walkthroughCompression checks every control moves
 *  this the way a compressor does (at 20:1 it sits near THRESH). */
export function compBurstOutPeakDb(thrDb: number, ratio: number, attackMs: number, releaseMs: number, makeupDb = 0): number {
  const atk = attackMs > 0.1 ? attackMs : 0.1;
  const rel = releaseMs > 1 ? releaseMs : 1;
  const ratV = ratio > 1 ? ratio : 1;
  const aAtk = 1 - Math.exp(-DT / atk);
  const aRel = 1 - Math.exp(-DT / rel);
  const n = Math.round(BURST_ON_MS / DT);
  const periods = Math.ceil((5 * rel) / BURST_PERIOD_MS) + 2;
  const offDecay = Math.exp(-(BURST_PERIOD_MS - BURST_ON_MS) / rel);
  let e = 0;
  let out = -200;
  for (let k = 0; k < periods; k++) {
    const last = k === periods - 1;
    for (let j = 0; j < n; j++) {
      const u = j * DT;
      const lvl = env(u);
      const x = lvl * Math.abs(Math.sin(2 * Math.PI * u));
      e += (x > e ? aAtk : aRel) * (x - e);
      if (last && lvl > 0) out = Math.max(out, 20 * Math.log10(lvl) - grDb(e, thrDb, ratV));
    }
    if (!last) e *= offDecay;
  }
  return out + makeupDb;
}
