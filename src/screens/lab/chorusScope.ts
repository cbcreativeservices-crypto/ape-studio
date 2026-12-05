/**
 * chorusScope — the Chorus lab's display as a STANDING (triggered) scope.
 * Pure, worklet-safe TypeScript (no React Native, no Skia), so the node tests
 * reach the very functions the UI thread runs
 * (test/traceTimeBaseOthers_20261122.test.ts).
 *
 * Owner, 2026-11-22: "Once a wave form has happend, it should not become some
 * other waveform later in time...." — and on 2026-11-23, asked whether the
 * chorus display should become a standing oscilloscope picture instead of a
 * scrolling one: "Yes, standing scope".
 *
 * Why a standing scope. The glass shows a few TRUE cycles of the source tone
 * (3 cycles of 440 Hz = 6.8 ms of real signal). Across 6.8 ms the LFO (0.1–
 * 3 Hz) is effectively constant, so at any instant the copy is the dry tone
 * delayed by ONE delay τ(now). The old picture also drifted the whole wave
 * slowly sideways, so a stretch the eye followed was re-shaped as the LFO
 * moved. Now nothing scrolls: the dry tone is triggered on its own rising zero
 * crossing and stands still, the copy is the dry tone τ(now) later — drawn
 * BEHIND it, to the right on the scope's left-to-right time axis — and OUT is
 * their true mix at this instant, so it swells and thins in place at the LFO's
 * rate. There is no drawn history to change.
 *
 * Time on the glass: t(x) = (x − x0)·msPerPx ms after the trigger, where the
 * whole glass width is SCOPE_CYCLES cycles of the source (scopeWindowMs).
 */

const TAU = 2 * Math.PI;

/** Cycles of the source tone across the whole glass. */
export const SCOPE_CYCLES = 3;
/** The engine's chorus swing at DEPTH 1 (Effects.hpp ModEffect, chorus:
 *  τ = centerMs + depth·6 ms·sin(LFO)). */
export const CHORUS_SWING_MS = 6;
/** Graticule: one division per millisecond. */
export const SCOPE_DIV_MS = 1;

/** The real signal time the whole glass spans, ms. */
export function scopeWindowMs(srcHz: number): number {
  'worklet';
  return (1000 * SCOPE_CYCLES) / srcHz;
}

/** The copy's delay at an LFO phase (radians), ms — the engine's law. */
export function chorusDelayMs(centerMs: number, depth: number, lfoPhase: number): number {
  'worklet';
  return centerMs + CHORUS_SWING_MS * depth * Math.sin(lfoPhase);
}

/** Radians of the tone per second the copy slides, per hertz of LFO, at the
 *  LFO's steepest point: 2π·f·(depth·6 ms)·2π. */
export function chorusSlipPerHz(srcHz: number, depth: number): number {
  return TAU * srcHz * (CHORUS_SWING_MS / 1000) * Math.max(depth, 0.01) * TAU;
}

/** The triggered dry tone at tMs after the trigger (rising zero crossing). */
export function scopeDry(tMs: number, srcHz: number): number {
  'worklet';
  return Math.sin((TAU * srcHz * tMs) / 1000);
}

/** The copy: the dry tone delayMs earlier — what the delay line plays now. */
export function scopeCopy(tMs: number, srcHz: number, delayMs: number): number {
  'worklet';
  return Math.sin((TAU * srcHz * (tMs - delayMs)) / 1000);
}

/** OUT: the engine's mix of dry and wet at this instant (wet = the copy, plus
 *  `fb` × the copy's own copy; the chorus lab fixes fb at 0), scaled so a
 *  feedback build-up stays on the glass. */
export function scopeOut(tMs: number, srcHz: number, delayMs: number, mix: number, fb: number): number {
  'worklet';
  const dry = Math.sin((TAU * srcHz * tMs) / 1000);
  const wet =
    Math.sin((TAU * srcHz * (tMs - delayMs)) / 1000) + fb * Math.sin((TAU * srcHz * (tMs - 2 * delayMs)) / 1000);
  return ((1 - mix) * dry + mix * wet) / (1 + Math.abs(fb) * mix);
}

// ─────────────────────────────────────── the COPY DELAY graph (2026-12-04) ──
/* Under OUT the chorus display draws the copy's delay against time, as the
 * dynamics labs draw GR under OUT: a strip chart with NOW at its right edge.
 * It is what makes DELAY (the line's height), DEPTH (how far it swings) and
 * RATE (how often) each show on the display (rulebook 38), at the true RATE:
 * nothing on the display is slowed. The numbers printed beside it come from
 * the functions below, which are the engine's own law (Effects.hpp ModEffect,
 * chorus: τ = centerMs + depth·6 ms·sin(2π·rate·t)). */

/** The time the COPY DELAY graph spans, ms (NOW at the right edge). */
export const CHORUS_GRAPH_SPAN_MS = 4000;
/** One time division on the graph, ms. */
export const CHORUS_GRAPH_DIV_MS = 1000;
/** The graph's delay scale, ms: every setting fits (15 − 6 = 9 ms up to
 *  35 + 6 = 41 ms), and it never follows a control (rulebook 60, 61). */
export const CHORUS_GRAPH_MIN_MS = 5;
export const CHORUS_GRAPH_MAX_MS = 45;
/** History samples the graph keeps across its span. */
export const CHORUS_GRAPH_SAMPLES = 200;

/** How far the delay swings each way at this DEPTH, ms. */
export function chorusSwingMs(depth: number): number {
  'worklet';
  return CHORUS_SWING_MS * depth;
}

/** The shortest and the longest delay the copy reaches, ms. */
export function chorusDelayRangeMs(centerMs: number, depth: number): [number, number] {
  return [centerMs - chorusSwingMs(depth), centerMs + chorusSwingMs(depth)];
}

/** The most the copy's pitch is bent, in cents (100 cents = one semitone).
 *  A delay that changes at dτ/dt (seconds per second) plays the copy at
 *  1 − dτ/dt times its pitch; the steepest change is 2π·RATE·swing. The bend
 *  downward is a little larger than the bend upward, so this is the larger of
 *  the two: "the most". */
export function chorusPitchBendCents(rateHz: number, depth: number): number {
  const x = TAU * rateHz * (chorusSwingMs(depth) / 1000);
  if (x >= 1) return Infinity;
  return Math.max(1200 * Math.log2(1 + x), -1200 * Math.log2(1 - x));
}

/** The text beside the graph: the delay's range, to 0.1 ms. */
export function chorusRangeText(centerMs: number, depth: number): string {
  const [lo, hi] = chorusDelayRangeMs(centerMs, depth);
  return `${lo.toFixed(1)} to ${hi.toFixed(1)} ms`;
}

/** The text beside the graph: the pitch bend, in whole cents. */
export function chorusPitchText(rateHz: number, depth: number): string {
  return `${Math.round(chorusPitchBendCents(rateHz, depth))} cents`;
}

/** How far the copy slides between two drawn frames at the LFO's steepest
 *  point, in cycles of the tone, at 60 frames a second. Above about a third
 *  of a cycle the single positions can no longer be told apart, and the
 *  drawing shows the copy as the blur a real scope shows (ModFlow). */
export function chorusSlideCyclesPerFrame(rateHz: number, depth: number, srcHz: number): number {
  return (chorusSlipPerHz(srcHz, depth) * rateHz) / TAU / 60;
}
