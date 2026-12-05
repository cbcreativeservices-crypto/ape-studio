/**
 * The Flanger display's model (2026-12-04): the numbers the drawing prints and
 * the guide quotes, from the engine's own law (modules/ape-dsp Effects.hpp
 * ModEffect, flanger: τ = centerMs + depth·0.85·centerMs·sin(2π·rate·t),
 * clamped 0.05 … 50 ms; wet = x(t − τ) + fb·wet(t − τ); out = (1 − mix)·x +
 * mix·wet). Pure functions, no React: test/walkthroughFlanger re-runs them.
 *
 * A copy that is τ late is exactly opposite the original at f = 0.5/τ, 1.5/τ,
 * 2.5/τ …: there the two cancel, and the frequency graph dips. So the dips
 * are 1/τ apart: 1000 ÷ τ(ms) Hz. A longer delay puts them closer together.
 */

/** How far the sweep takes the delay each way at DEPTH 100%, as a share of CENTER. */
export const FLANGER_SWEEP = 0.85;
/** The engine's clamp on the delay, ms. */
export const FLANGER_MIN_MS = 0.05;
export const FLANGER_MAX_MS = 50;

/** The frequency graphs' scale: 0 Hz at the left edge to this at the right, in
 *  even steps (a straight scale), so dips that are evenly spaced LOOK evenly
 *  spaced. It never follows a control (rulebook 60, 61). */
export const FLANGER_F_MAX = 4000;
/** The level scale, dB above and below the level of the sound going in. The
 *  tallest peak any setting makes is +10.5 dB (MIX 100% with FDBK 70%), so
 *  on PINK NOISE the top 6 dB of the graph is never reached. On WHITE NOISE the
 *  line climbs to +16.5 dB at 4 kHz, but at the left edge, where the IN LEVEL
 *  legend sits, it is below 0 dB: the legend is clear of everything that moves. A full cancel runs off the floor. */
export const FLANGER_DB_TOP = 20;
export const FLANGER_DB_FLOOR = -20;
/** The one grid line under 0 dB, labeled on the IN graph. */
export const FLANGER_DB_GRID = -10;

/** The time the COPY DELAY graph spans, ms (NOW at the right edge). A flanger
 *  sweeps slowly: at 0.2 Hz JET one swing takes 5 s and at 0.1 Hz 10 s, so the
 *  graph spans 10 s and a whole swing fits at every RATE (rulebook 50, 60):
 *  1 swing at 0.1 Hz, 2 at 0.2 Hz, 10 at 1 Hz, 50 at 5 Hz WARBLE. */
export const FLANGER_GRAPH_SPAN_MS = 10000;
/** One time division on the graph, ms. */
export const FLANGER_GRAPH_DIV_MS = 2000;
/** The graph's delay scale, ms: every setting fits (0.5 ms × 0.235 = 0.12 ms
 *  up to 5 ms × 1.765 = 8.8 ms). */
export const FLANGER_GRAPH_MIN_MS = 0;
export const FLANGER_GRAPH_MAX_MS = 9;
/** History samples the graph keeps across its span: one every 20 ms, so a
 *  swing at 5 Hz WARBLE (200 ms) still has 10 points. */
export const FLANGER_GRAPH_SAMPLES = 500;

/** The copy's delay at LFO phase `phase` (radians), ms: the engine's law. */
export function flangerDelayMs(centerMs: number, depth: number, phase: number): number {
  'worklet';
  const t = centerMs + depth * FLANGER_SWEEP * centerMs * Math.sin(phase);
  return t < FLANGER_MIN_MS ? FLANGER_MIN_MS : t > FLANGER_MAX_MS ? FLANGER_MAX_MS : t;
}

/** The shortest and the longest delay the copy reaches, ms. */
export function flangerDelayRangeMs(centerMs: number, depth: number): [number, number] {
  return [flangerDelayMs(centerMs, depth, -Math.PI / 2), flangerDelayMs(centerMs, depth, Math.PI / 2)];
}

/** How far apart the dips are for a copy that is `tauMs` late, Hz. */
export function flangerDipSpacingHz(tauMs: number): number {
  return 1000 / tauMs;
}

/** Two decimals, rounded from hundredths of a microsecond so 2.875 never
 *  prints as 2.87 on one phone and 2.88 on another. */
function ms2(v: number): string {
  return (Math.round(Math.round(v * 100000) / 1000) / 100).toFixed(2);
}

/** The text beside the graph: the delay's range, to 0.01 ms. */
export function flangerRangeText(centerMs: number, depth: number): string {
  const [lo, hi] = flangerDelayRangeMs(centerMs, depth);
  return `${ms2(lo)} to ${ms2(hi)} ms`;
}

/** The text beside the graph: how far apart the dips are, closest (at the
 *  longest delay) to farthest (at the shortest), in whole Hz. */
export function flangerDipsText(centerMs: number, depth: number): string {
  const [lo, hi] = flangerDelayRangeMs(centerMs, depth);
  return `${Math.round(flangerDipSpacingHz(hi))} to ${Math.round(flangerDipSpacingHz(lo))} Hz`;
}

/** True when the settings make no dips at all: the copy alone (MIX 100%) with
 *  nothing sent around again (FDBK 0%) comes out at the level it went in. */
export function flangerHasNoDips(mix: number, fb: number): boolean {
  return mix >= 0.999 && Math.abs(fb) < 0.001;
}

/** |H| of the flanger at f (Hz) for a copy `tauMs` late: what the OUT graph
 *  draws, as a share of the level going in (1 = the same level). */
export function flangerMag(f: number, tauMs: number, mix: number, fb: number): number {
  'worklet';
  const th = (2 * Math.PI * f * tauMs) / 1000;
  const ar = Math.cos(th);
  const ai = -Math.sin(th);
  const dr = 1 - fb * ar;
  const di = -fb * ai;
  const den = Math.max(dr * dr + di * di, 1e-9);
  const wr = (ar * dr + ai * di) / den;
  const wi = (ai * dr - ar * di) / den;
  const hr = 1 - mix + mix * wr;
  const hi = mix * wi;
  return Math.sqrt(hr * hr + hi * hi);
}

/** The level at the tops between the dips and at the bottom of the dips, dB
 *  against the level going in: [where the copy lines up, where it is opposite]. */
export function flangerExtremesDb(mix: number, fb: number): [number, number] {
  const even = Math.abs(1 - mix + mix / (1 - fb));
  const odd = Math.abs(1 - mix - mix / (1 + fb));
  const db = (v: number) => 20 * Math.log10(Math.max(v, 1e-5));
  return [db(even), db(odd)];
}
