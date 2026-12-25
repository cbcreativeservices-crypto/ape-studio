/**
 * Foundations of Sound — Skia visualization core (owner 2026-07-26).
 *
 * The animated mental-model views: air particles (longitudinal traveling
 * wave), speaker cone, pressure-vs-time graph, and the synchronized
 * three-window composite — plus the static analytic waveform/spectrum used by
 * the Playground.
 *
 * HONESTY (§1.7): the motion is a CONCEPTUAL MODEL — real audio-rate motion
 * cannot be rendered (a 440 Hz cycle is ~2.3 ms), so everything animates at a
 * slowed visual rate (visHz, ~0.4–2 Hz) and every host screen badges it
 * "CONCEPTUAL MODEL — SLOWED FOR VISIBILITY". Pitch changes still change the
 * visual rate proportionally (owner decision: slowed conceptual model).
 *
 * PHYSICS of the model (kept honest in shape even though slowed):
 *   displacement ξ(x,t) = D·sin(ωt − kx)   (longitudinal — particles move
 *                                            along the travel axis only)
 *   pressure    p(x,t) ∝ cos(ωt − kx)      (p ∝ −∂ξ/∂x — so the drawn
 *                                            pressure peaks align EXACTLY with
 *                                            the visible compression bands)
 *   cone        x(t) = D·sin(ωt)           (the source at x = 0)
 *
 * ONLY this file imports '@shopify/react-native-skia' — it is loaded solely
 * through skiaGate.requireViz(), so pre-Skia clients never evaluate it.
 *
 * Animation: one Reanimated clock (useFrameCallback) per view tree; the
 * three-window composite passes ITS clock to all three children so they stay
 * phase-locked. Paths are rebuilt per frame in useDerivedValue worklets (UI
 * thread — no React re-renders).
 *
 * VISUAL STANDARDS (owner ruling, docs/APE_VISUAL_STANDARDS_2026_07_29.md —
 * retrofit pass 2026-07-29): physical objects (the speaker cone, the ear, the
 * mic, the human scale figure) are drawn as recognizable illustrations —
 * layered gradient-filled paths, light from the upper-left, soft glows,
 * vignette scene depth. Abstract data (pressure traces, spectra, the spiral,
 * the equal-loudness curve) stays geometric but styled: gradient underfills,
 * glow strokes, brighter reference lines, mono-font tick labels — never
 * hairline-on-black. ALL clock code (useVizClock/usePhaseClock and the
 * 72a1fa2 phase-continuity rework) and ALL physics/teaching math (cos(ωt−kx)
 * alignment, exact sums at shared unit scale, true-λ tracking, spiral
 * geometry, phase-locked harmonics) are IDENTICAL to the pre-retrofit file —
 * this is a restyle of the DRAWING only.
 */
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View, type TextProps, type TextStyle } from 'react-native';
import {
  BlurMask,
  Canvas,
  Circle,
  DashPathEffect,
  Group,
  Line as SkLine,
  LinearGradient,
  Path,
  RadialGradient,
  RoundedRect,
  Skia,
  vec,
} from '@shopify/react-native-skia';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useSharedValue,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { colors, fonts } from '../../../theme/tokens';
import { useStageTextScale } from '../rack/stageAspect';
import { STANDING_H_MM } from '../../../features/lab/figureHead';
// (figure V2, wave 7 of D78: the person for scale is a cast member from the front, the same height)
import { PersonStandingFrontAt } from '../../../features/lab/figureV2Front';
import { castFor } from '../miking/lessons/shared/figureV2/cast';
import { levelColor, WAVE_LEVEL_STOPS } from '../../../features/tools/levelColor';
import { TRACER_COLOR, TRACER_MARK_COLOR } from './tracer';
import { motionHzFor, sweepHzAt } from './motionHz';

/** Amplitude ramp for SPECTRUM STICKS / recipe bars, ordered TOP (full scale,
 *  red) → BASE (silence, blue). A stick's height already encodes amplitude, so
 *  its colour must too — these were an amber-only gradient, which made a loud
 *  harmonic and a quiet one the same colour (swept 2026-08-28). Map the
 *  gradient axis to the stick FIELD, not to each stick, so heights compare. */
const STICK_RAMP = Array.from({ length: 7 }, (_, i) => levelColor(1 - i / 6));

// House palette for the model views.
const PARTICLE = '#cfd2d8';
const WAVE = colors.amber;
// MIDI amplitude ramp (loudness standard) as Skia gradient stops — blue at the
// zero line → red at ±full scale. Applied to the pressure waveform's level.
const MIDI_STOP_COLORS = WAVE_LEVEL_STOPS.map((s) => s.color);
const MIDI_STOP_POS = WAVE_LEVEL_STOPS.map((s) => s.offset);
// MONOTONIC MIDI level scale for a vertical volume bar — TOP = loud (red),
// BOTTOM = quiet (blue).
const MIDI_VSCALE_COLORS = [1, 0.75, 0.5, 0.25, 0].map(levelColor);
const MIDI_VSCALE_POS = [0, 0.25, 0.5, 0.75, 1];
const CONE = '#8a8c94';
const ACCENT_GREEN = '#37e05f';
const ACCENT_BLUE = '#6fa8ff';
const GRID = '#3a3b46';
const GHOST = '#2e2f38';
/** Brighter zero/reference line (house idiom — micspeaker ResponseCurveView). */
const ZERO_REF = '#4b4e58';
const AXIS_TEXT = '#9a9ca8';
const BG = '#0c0c0f';
// Illustration tones (light source: upper-left — house scene convention).
const METAL_HI = '#c6cad4';
const METAL_MID = '#7c7f89';
const METAL_LO = '#3a3c44';
const CONE_HI = '#7b7f8a';
const CONE_MID = '#565962';
const CONE_LO = '#2f3037';
// Skin tones for the illustrated ear (micspeaker hand palette).
const SKIN_HI = '#8a6f5a';
const SKIN_MID = '#5d4a3c';
const SKIN_LO = '#2e2620';
// Compression/rarefaction tint bands (warm squeeze / cool stretch).
const WARM_BAND = '#ff9a5e';
const COOL_BAND = '#5e8fff';

type SkPathT = ReturnType<typeof Skia.Path.Make>;

/** Hex → rgba (copied from micspeaker/viz.tsx — house helper). */
function withAlpha(hex: string, a: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${a})`;
}

/** Glow + crisp double-stroke for a styled curve.
 *  (Copied verbatim from micspeaker/viz.tsx — the house GlowStroke idiom.) */
function GlowStroke({
  path,
  color,
  width = 2.4,
  opacity = 1,
}: {
  path: SkPathT | SharedValue<SkPathT>;
  color: string;
  width?: number;
  opacity?: number;
}) {
  return (
    <>
      <Path path={path} color={color} style="stroke" strokeWidth={width * 2.6} opacity={0.22 * opacity}>
        <BlurMask blur={width * 2.2} style="normal" />
      </Path>
      <Path path={path} color={color} style="stroke" strokeWidth={width} opacity={opacity} />
    </>
  );
}

/** Subtle edge vignette so scenes don't float on flat black. Render LAST on
 *  scene canvases, never over pure data plots.
 *  (Copied from micspeaker/viz.tsx — house scene-depth idiom.) */
function Vignette({ w, h }: { w: number; h: number }) {
  const rect = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.addRect(Skia.XYWHRect(0, 0, w, h));
    return p.build();
  }, [w, h]);
  return (
    <Path path={rect}>
      <RadialGradient
        c={vec(w / 2, h / 2)}
        r={Math.max(w, h) * 0.72}
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.30)']}
        positions={[0, 0.6, 1]}
      />
    </Path>
  );
}

/** Shared absolute-position style for mono axis/tick labels over a canvas
 *  (micspeaker RNText-overlay idiom — Skia draws the data, RN draws the type). */
const tickText = {
  position: 'absolute' as const,
  fontFamily: fonts.mono,
  fontSize: 9,
  color: AXIS_TEXT,
};

/** The octave-spiral's frequency labels — bigger and brighter than a ruler tick
 *  because on that view they carry the lesson rather than annotate it, and they
 *  sit over drawn curve rather than beside a clean axis. */
const spiralTick = {
  fontSize: 12,
  color: '#d6dae2',
};

/** Overlay label over a Skia canvas — the legibility pass (owner 2026-09-25,
 *  "9 pt minimum"): the rendered size is floored at 9 and multiplied by
 *  StageTextScale so the words grow with the picture in FULL SCREEN. The Skia
 *  trap: the canvas scales with its box, React Native text does not — so every
 *  label laid over a canvas goes through here. Fixed pixel offsets/widths at
 *  the call sites are multiplied by the same scale (`ts`) by hand. */
function OText({ style, ...rest }: TextProps) {
  const k = useStageTextScale();
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  const grown: TextStyle = { fontSize: Math.max(9, typeof flat.fontSize === 'number' ? flat.fontSize : 9) * k };
  if (typeof flat.lineHeight === 'number') grown.lineHeight = flat.lineHeight * k;
  return <Text {...rest} style={[flat, grown]} />;
}

// ─────────────────────────────────────────────────────────────────────────────
// Clock

/** A seconds clock that advances only while `running` — pausing FREEZES the
 *  scene (never resets), so students can stop and study a moment. The frame
 *  callback is fully DEACTIVATED when not running (setActive(false)), so a
 *  blurred-but-mounted screen (native-stack keeps it mounted under a pushed
 *  screen) does zero per-frame work. */
export function useVizClock(running: boolean): SharedValue<number> {
  const clock = useSharedValue(0);
  const cb = useFrameCallback((info) => {
    if (info.timeSincePreviousFrame != null) {
      clock.value += Math.min(info.timeSincePreviousFrame, 64) / 1000;
    }
  }, false);
  useEffect(() => {
    cb.setActive(running);
  }, [running, cb]);
  return clock;
}

/** A PHASE clock (radians) for views whose visual rate CHANGES while mounted
 *  (sliders/drags driving visHz). Computing phase as ω·t with the absolute
 *  clock would jump by t·Δω on every rate change — after a minute on-screen a
 *  one-octave drag would spray dozens of phantom revolutions. Integrating
 *  φ += 2π·rate·dt instead keeps phase CONTINUOUS through any rate change:
 *  the motion simply speeds up or slows down, which is the whole lesson.
 *  The rate rides a SharedValue (updated via effect) so the frame worklet
 *  always reads the latest value — no reliance on callback refresh. */
export function usePhaseClock(
  running: boolean,
  visHz: number,
  /** Change this to restart the clock from zero (a REPLAY button). Omit for
   *  the free-running behaviour every other lab relies on. */
  resetToken?: number,
): SharedValue<number> {
  const phase = useSharedValue(0);
  const rate = useSharedValue(visHz);
  useEffect(() => {
    rate.value = visHz;
  }, [visHz, rate]);
  useEffect(() => {
    if (resetToken !== undefined) phase.value = 0;
  }, [resetToken, phase]);
  const cb = useFrameCallback((info) => {
    if (info.timeSincePreviousFrame != null) {
      phase.value += 2 * Math.PI * rate.value * (Math.min(info.timeSincePreviousFrame, 64) / 1000);
    }
  }, false);
  useEffect(() => {
    cb.setActive(running);
  }, [running, cb]);
  return phase;
}

/** Passed as `visHz` with a PHASE clock (radians) to the views that compute
 *  ω·t = 2π·visHz·clock: then ω·t is the integrated phase itself. */
export const PHASE_CLOCK_VIS_HZ = 1 / (2 * Math.PI);

/** The Sound Playground's phase clock (radians; owner 2026-11-25, fix-first
 *  round 2). Integrated like usePhaseClock, so a FREQ drag only speeds up or
 *  slows the motion (the plain seconds clock jumped about 20 cycles on a
 *  290 → 667 Hz drag a minute after PLAY). With `sweep` set it follows the
 *  generator's log sweep frame by frame: the drawn rate is
 *  motionHzFor(sweepHzAt(t)), t counted from the last (re)start — the sweep
 *  restarts on every reprogram (Generator.hpp setSweep retriggers), so the
 *  screen bumps `sweepToken` each time it reprograms it. SLOW and FAST then
 *  climb at their own pace. */
export function useMotionPhaseClock(
  running: boolean,
  freqHz: number,
  sweep: { startHz: number; endHz: number; secs: number } | null,
  sweepToken: number,
): SharedValue<number> {
  const phase = useSharedValue(0);
  const rate = useSharedValue(motionHzFor(freqHz));
  const sw0 = useSharedValue(sweep ? sweep.startHz : 0);
  const sw1 = useSharedValue(sweep ? sweep.endHz : 0);
  const swSecs = useSharedValue(sweep ? sweep.secs : 0);
  const swT = useSharedValue(0);
  useEffect(() => {
    rate.value = motionHzFor(freqHz);
  }, [freqHz, rate]);
  useEffect(() => {
    sw0.value = sweep ? sweep.startHz : 0;
    sw1.value = sweep ? sweep.endHz : 0;
    swSecs.value = sweep ? sweep.secs : 0;
  }, [sweep?.startHz, sweep?.endHz, sweep?.secs, sw0, sw1, swSecs]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    swT.value = 0;
  }, [sweepToken, swT]);
  const cb = useFrameCallback((info) => {
    if (info.timeSincePreviousFrame != null) {
      const dt = Math.min(info.timeSincePreviousFrame, 64) / 1000;
      let r = rate.value;
      if (swSecs.value > 0) {
        r = motionHzFor(sweepHzAt(swT.value, sw0.value, sw1.value, swSecs.value));
        swT.value += dt;
      }
      phase.value += 2 * Math.PI * r * dt;
    }
  }, false);
  useEffect(() => {
    cb.setActive(running);
  }, [running, cb]);
  return phase;
}

// ─────────────────────────────────────────────────────────────────────────────
// Air particles — the "what actually exists" window

export type AirMode = 'wave' | 'noise' | 'still';

/** Deterministic hash noise (worklet-safe; no RNG state). */
function hash(n: number): number {
  'worklet';
  const s = Math.sin(n) * 43758.5453123;
  return s - Math.floor(s);
}

// TRACER PARTICLES (owner 2026-10-16 — replaces the 2026-08-10 star glints;
// the why and the colour live in ./tracer.ts). One or two molecules of the
// field are drawn in the tracer colour, each with a small FIXED tick at its
// rest position and a faint ↔ bracket spanning its real swing. Their motion
// is not a separate animation: `airDx` below is the ONE displacement law the
// grey field uses too, called with the tracer's own rest x, so a tracer can
// only ever do what its neighbours do — swing back and forth around its tick
// while the compression bands travel past.

/** A tracer: which field molecule it replaces (`idx`, dropped from the grey
 *  field so the density never changes) and its REST position. */
export type Tracer = { idx: number; x: number; y: number };

/**
 * Longitudinal displacement of one molecule (worklet) — the field's law,
 * shared by the grey field and its tracers so the two can never disagree.
 *   wave:  ξ = A·D·sin(ωt − k(x + φ))   (along the travel axis only)
 *   noise: quantized-time hash jitter, still along the travel axis (real
 *          noise is a superposition of longitudinal waves), keyed by the
 *          molecule's field index `i`
 *   still: 0
 */
function airDx(
  mode: AirMode,
  amp: number,
  dispMax: number,
  om: number,
  k: number,
  t: number,
  x: number,
  phasePx: number,
  i: number,
): number {
  'worklet';
  if (mode === 'wave') return amp * dispMax * Math.sin(om * t - k * (x + phasePx));
  if (mode === 'noise') {
    const tq = Math.floor(t * 22);
    return amp * dispMax * 0.9 * (hash(i * 127.1 + tq * 311.7) - 0.5) * 2;
  }
  return 0;
}

/** Half-width of a molecule's real swing for a mode — the bracket spans
 *  exactly this either side of the tick (the peak of `airDx`'s magnitude). */
function airSwing(mode: AirMode, amp: number, dispMax: number): number {
  if (mode === 'wave') return amp * dispMax;
  if (mode === 'noise') return 0.9 * amp * dispMax;
  return 0;
}

/**
 * Choose the field molecules that become tracers.
 *
 * Each tracer's REST x is snapped to the nearest displacement NODE of the wave
 * at t = 0: ξ(x, 0) = D·sin(−k(x + φ)) = 0 at x = n·λ/2 − φ. So on a still
 * display — paused, not yet started, or held still by reduce-motion — the
 * coloured dot sits exactly ON its tick. The nearest field molecule to that
 * point is the one replaced; the snap moves it by at most a fraction of a
 * column, invisible in a jittered field. Two targets that would land on one
 * node take neighbouring nodes; if none is free inside [xMin, xMax] the view
 * keeps a single tracer (the owner asked for 1–2).
 */
function pickTracers(
  xs: number[],
  ys: number[],
  targets: { x: number; y: number }[],
  lambda: number,
  phasePx: number,
  xMin: number,
  xMax: number,
): Tracer[] {
  const half = Math.max(1, lambda / 2);
  const out: Tracer[] = [];
  const usedNodes: number[] = [];
  for (const tg of targets) {
    const n0 = Math.round((tg.x + phasePx) / half);
    let restX = NaN;
    for (const n of [n0, n0 + 1, n0 - 1, n0 + 2, n0 - 2]) {
      const x = n * half - phasePx;
      if (x < xMin || x > xMax || usedNodes.includes(n)) continue;
      restX = x;
      usedNodes.push(n);
      break;
    }
    if (Number.isNaN(restX)) continue;
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < xs.length; i++) {
      if (out.some((o) => o.idx === i)) continue;
      const d = (xs[i] - restX) ** 2 + (ys[i] - tg.y) ** 2;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    if (best >= 0) out.push({ idx: best, x: restX, y: ys[best] });
  }
  return out;
}

/**
 * The static marks under each tracer: the FIXED rest tick, and a faint ↔
 * bracket whose half-width is the molecule's real swing (`airSwing`). Units
 * are the caller's canvas units; `s` scales the mark sizes (stage text scale
 * for views that do not paint through a scaled Group, 1 for those that do).
 * No bracket when the molecule cannot move (still air); arrowheads only when
 * the swing is wide enough to hold them.
 */
function tracerMarks(tr: Tracer[], swing: number, s: number): { ticks: SkPathT; brackets: SkPathT } {
  const ticks = Skia.PathBuilder.Make();
  const brackets = Skia.PathBuilder.Make();
  for (const { x, y } of tr) {
    ticks.moveTo(x, y + 3.6 * s);
    ticks.lineTo(x, y + 11 * s);
    if (swing < 0.6 * s) continue;
    const by = y + 7.3 * s;
    brackets.moveTo(x - swing, by);
    brackets.lineTo(x + swing, by);
    if (swing >= 4 * s) {
      const ah = Math.min(2.6 * s, swing * 0.45);
      brackets.moveTo(x - swing + ah, by - 2.2 * s);
      brackets.lineTo(x - swing, by);
      brackets.lineTo(x - swing + ah, by + 2.2 * s);
      brackets.moveTo(x + swing - ah, by - 2.2 * s);
      brackets.lineTo(x + swing, by);
      brackets.lineTo(x + swing - ah, by + 2.2 * s);
    }
  }
  return { ticks: ticks.build(), brackets: brackets.build() };
}

/**
 * `v` as it was when `key` last changed. The tracers are placed with the
 * wavelength the view MOUNTED with, so a pitch slider dragging λ never moves a
 * tick (the owner: the tick never moves); they are re-placed only when the
 * field itself is rebuilt (a new canvas size — FULL SCREEN). React's
 * "adjust state while rendering" pattern: the stale render is discarded.
 */
function useHeldUntil<T>(key: unknown, v: T): T {
  const [held, setHeld] = useState({ key, v });
  if (held.key !== key) {
    setHeld({ key, v });
    return v;
  }
  return held.v;
}

export function AirParticlesView({
  clock,
  width,
  height = 116,
  visHz,
  amp,
  mode = 'wave',
  showEar = false,
  showZones = true,
  lambdaPx,
  phasePx = 0,
}: {
  clock: SharedValue<number>;
  width: number;
  height?: number;
  /** Slowed visual frequency (Hz) — the conceptual rate, NOT the audio rate. */
  visHz: number;
  /** 0..1 — drives displacement (compression strength). */
  amp: number;
  mode?: AirMode;
  showEar?: boolean;
  /** Show the warm/cool compression-rarefaction pressure colour bands (owner
   *  2026-08-05: M1–M4 can toggle these off). */
  showZones?: boolean;
  /** Spatial phase offset (px) added to x in cos(ωt − k(x + phasePx)) so this
   *  view aligns with a co-drawn graph whose wave originates elsewhere on the
   *  shared screen (owner 2026-08-05: wave born at the speaker). */
  phasePx?: number;
  /** Optional spatial wavelength in px. When the caller drives frequency
   *  (Playground), pass a value that TIGHTENS with pitch so the drawn spacing
   *  matches the wavelength readout. Default ~2 visible wavelengths across w.
   *  MUST match a co-drawn PressureGraphView's lambda to keep peaks aligned. */
  lambdaPx?: number;
}) {
  // Parity pass (owner 2026-09-26, "make sure the head, speaker (objects) …
  // are also zooming"): every fixed-size mark — molecule radius, tracer, blur,
  // the ear — is multiplied by the stage text scale so a doubled picture
  // doubles its objects too. 1 on the glass.
  const ts = useStageTextScale();
  const COLS = 26;
  const ROWS = 6;
  const w = width;
  const h = height;
  // Reserve a little clear zone on the far RIGHT for a LARGER ear (owner
  // 2026-08-05) — like the speaker's own space on the left. Only when showEar.
  // Owner 2026-09-13, on the Pixel: "the ear needs to be bigger". Was 50 / 1.55,
  // which measured 26 x 41 logical px in a 365 x 186 canvas — 22% of the panel
  // height and easy to miss at the end of the wave. 2.2 roughly DOUBLES its
  // area (~37 x 58, 31% of the height). The zone widens with it so the particle
  // clear-out still matches the drawing and the right margin stays ~12 px:
  // `cx = w - earW / 2`, so a bigger ear in the OLD zone would have crowded the
  // panel edge.
  const earW = showEar ? 62 * ts : 0;
  const earScale = 2.2 * ts;

  // Rest grid + per-particle jitter (deterministic — stable across renders).
  // Particles that would fall in the ear zone are dropped so the ear reads
  // clearly (the wave math/λ is unchanged — alignment is preserved).
  const rest = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const jx = (hashJs(r * COLS + c) - 0.5) * (w / COLS) * 0.55;
        const jy = (hashJs(r * COLS + c + 999) - 0.5) * (h / ROWS) * 0.55;
        const px = ((c + 0.5) / COLS) * w + jx;
        if (px > w - earW) continue; // leave the ear zone clear
        pts.push({
          x: px,
          y: ((r + 0.5) / ROWS) * (h - 8) + 4 + jy,
        });
      }
    }
    return pts;
  }, [w, h, earW]);
  // Flat arrays capture cleanly into the worklet.
  const xs = useMemo(() => rest.map((p) => p.x), [rest]);
  const ys = useMemo(() => rest.map((p) => p.y), [rest]);

  const lambda = lambdaPx && lambdaPx > 8 ? lambdaPx : w / 2.2; // ~2 wavelengths by default
  const dispMax = (w / 2.2) / 7; // peak displacement — keyed to the DEFAULT scale so
  // particles never overlap into a solid band even when lambda tightens.

  // TRACERS (owner 2026-10-16): two molecules near the middle of the window —
  // where the eye lands (owner 2026-09-13: "always a few in the center") — on
  // two different rows, placed with the mount-time wavelength so a pitch drag
  // never moves a tick. Centre band measured against the FULL canvas width; the
  // ear zone is kept clear.
  const usableW = w - earW;
  const pickLambda = useHeldUntil(xs, lambda);
  const tracers = useMemo(() => {
    const rowY = (r: number) => ((r + 0.5) / ROWS) * (h - 8) + 4;
    return pickTracers(
      xs,
      ys,
      [
        { x: Math.min(w * 0.38, usableW * 0.6), y: rowY(2) },
        { x: Math.min(w * 0.62, usableW * 0.88), y: rowY(3) },
      ],
      pickLambda,
      phasePx,
      usableW * 0.08,
      usableW * 0.92,
    );
  }, [xs, ys, w, h, usableW, pickLambda, phasePx]);
  // Flat arrays for the worklets (−1 = no tracer in that slot).
  const skipA = tracers[0]?.idx ?? -1;
  const skipB = tracers[1]?.idx ?? -1;
  const trIdx = useMemo(() => tracers.map((tr) => tr.idx), [tracers]);
  const trX = useMemo(() => tracers.map((tr) => tr.x), [tracers]);
  const trY = useMemo(() => tracers.map((tr) => tr.y), [tracers]);
  const swing = airSwing(mode, amp, dispMax);
  const marks = useMemo(() => tracerMarks(tracers, swing, ts), [tracers, swing, ts]);

  const path = useDerivedValue(() => {
    const t = clock.value;
    const k = (2 * Math.PI) / lambda;
    const om = 2 * Math.PI * visHz;
    const p = Skia.PathBuilder.Make();
    for (let i = 0; i < xs.length; i++) {
      if (i === skipA || i === skipB) continue; // drawn as a tracer instead
      // Longitudinal ONLY — along the travel axis. That IS the lesson.
      p.addCircle(xs[i] + airDx(mode, amp, dispMax, om, k, t, xs[i], phasePx, i), ys[i], 2.2 * ts);
    }
    return p.build();
  }, [clock, xs, ys, visHz, amp, mode, lambda, dispMax, phasePx, ts, skipA, skipB]);

  // The tracer molecules: the SAME law (`airDx`) at their own rest x.
  const tracerDots = useDerivedValue(() => {
    const t = clock.value;
    const k = (2 * Math.PI) / lambda;
    const om = 2 * Math.PI * visHz;
    const p = Skia.PathBuilder.Make();
    for (let j = 0; j < trX.length; j++) {
      p.addCircle(trX[j] + airDx(mode, amp, dispMax, om, k, t, trX[j], phasePx, trIdx[j]), trY[j], 2.9 * ts);
    }
    return p.build();
  }, [clock, trX, trY, trIdx, visHz, amp, mode, lambda, dispMax, phasePx, ts]);

  // Compression/rarefaction ZONE SHADING — pressure p ∝ cos(ωt − kx), the SAME
  // law the co-drawn PressureGraphView plots, so the warm bands sit exactly
  // where the particles bunch (and directly above the graph's peaks). Each
  // band is one thick blurred vertical stroke; only positions move per frame.
  const bandW = lambda * 0.36;
  const warmBands = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    if (mode === 'wave') {
      const t = clock.value;
      const k = (2 * Math.PI) / lambda;
      const om = 2 * Math.PI * visHz;
      // Compression centres: cos(ωt − k(x+φ)) = 1 → x ≡ ωt/k − φ (mod λ).
      const x0 = (((((om * t) / k - phasePx) % lambda) + lambda) % lambda);
      for (let x = x0 - lambda; x < w + lambda; x += lambda) {
        p.moveTo(x, 3);
        p.lineTo(x, h - 3);
      }
    }
    return p.build();
  }, [clock, visHz, mode, lambda, w, h, phasePx]);
  const coolBands = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    if (mode === 'wave') {
      const t = clock.value;
      const k = (2 * Math.PI) / lambda;
      const om = 2 * Math.PI * visHz;
      // Rarefaction centres: half a wavelength from the compressions.
      const x0 = (((((om * t) / k - phasePx + lambda / 2) % lambda) + lambda) % lambda);
      for (let x = x0 - lambda; x < w + lambda; x += lambda) {
        p.moveTo(x, 3);
        p.lineTo(x, h - 3);
      }
    }
    return p.build();
  }, [clock, visHz, mode, lambda, w, h, phasePx]);

  // The EAR — a recognizable illustrated ear at the receiving end (standards
  // rule 1: no circle standing in for a body part). Static geometry: organic
  // helix outline, inner ridge + tragus, skin gradient lit from upper-left.
  const ear = useMemo(() => {
    const cx = w - earW / 2; // centred in the reserved ear zone
    const cy = h / 2;
    const outline = Skia.PathBuilder.Make();
    outline.moveTo(cx - 4, cy - 13);
    outline.cubicTo(cx + 5, cy - 16, cx + 11, cy - 9, cx + 10, cy - 1);
    outline.cubicTo(cx + 9.4, cy + 6, cx + 5, cy + 12, cx - 1, cy + 14.5);
    outline.cubicTo(cx - 5, cy + 16, cx - 8.5, cy + 13, cx - 7.5, cy + 9.5);
    outline.cubicTo(cx - 7, cy + 7.5, cx - 6.4, cy + 5.5, cx - 6.4, cy + 3);
    outline.cubicTo(cx - 6.4, cy - 3, cx - 8.5, cy - 6, cx - 8, cy - 9);
    outline.cubicTo(cx - 7.6, cy - 11.6, cx - 6.4, cy - 12.6, cx - 4, cy - 13);
    outline.close();
    const ridges = Skia.PathBuilder.Make();
    // Antihelix ridge just inside the rim.
    ridges.moveTo(cx - 3, cy - 9.5);
    ridges.cubicTo(cx + 3, cy - 11.5, cx + 7, cy - 6.5, cx + 6.2, cy - 0.5);
    ridges.cubicTo(cx + 5.6, cy + 4, cx + 3, cy + 8, cx - 0.5, cy + 10);
    // Tragus flap over the canal.
    ridges.moveTo(cx - 4.6, cy - 2);
    ridges.quadTo(cx - 1.6, cy - 0.5, cx - 2.2, cy + 3.5);
    return { outline: outline.build(), ridges: ridges.build(), cx, cy };
  }, [w, h, earW]);

  return (
    <Canvas style={{ width: w, height: h, backgroundColor: BG }}>
      {/* Zone shading BEHIND the particles: warm squeeze / cool stretch.
          Toggleable (owner 2026-08-05). */}
      {showZones ? (
        <>
          <Path path={warmBands} color={WARM_BAND} style="stroke" strokeWidth={bandW} opacity={0.05 + 0.1 * amp}>
            <BlurMask blur={9 * ts} style="normal" />
          </Path>
          <Path path={coolBands} color={COOL_BAND} style="stroke" strokeWidth={bandW} opacity={0.04 + 0.08 * amp}>
            <BlurMask blur={9 * ts} style="normal" />
          </Path>
        </>
      ) : null}
      {/* Particles: soft halo layer + crisp cores (tube-lab electron idiom). */}
      <Path path={path} color={PARTICLE} opacity={0.35}>
        <BlurMask blur={4 * ts} style="normal" />
      </Path>
      <Path path={path} color={PARTICLE} />
      {/* TRACERS (owner 2026-10-16): fixed rest tick + faint ↔ swing bracket,
          then the coloured molecule (soft halo + crisp core) on top. */}
      <Path path={marks.brackets} color={TRACER_MARK_COLOR} style="stroke" strokeWidth={1.1 * ts} strokeCap="round" strokeJoin="round" opacity={0.6} />
      <Path path={marks.ticks} color={TRACER_MARK_COLOR} style="stroke" strokeWidth={1.6 * ts} strokeCap="round" opacity={0.95} />
      <Path path={tracerDots} color={TRACER_COLOR} opacity={0.5}>
        <BlurMask blur={4 * ts} style="normal" />
      </Path>
      <Path path={tracerDots} color={TRACER_COLOR} />
      {showEar ? (
        // Scaled up around its centre (owner 2026-08-05) so the ear reads clearly.
        <Group transform={[{ translateX: ear.cx }, { translateY: ear.cy }, { scale: earScale }, { translateX: -ear.cx }, { translateY: -ear.cy }]}>
          {/* Receiving glow — the ear is where the wave lands. */}
          <Circle cx={ear.cx} cy={ear.cy} r={16} color={ACCENT_GREEN} opacity={0.14}>
            <BlurMask blur={12} style="normal" />
          </Circle>
          <Path path={ear.outline}>
            <LinearGradient
              start={vec(ear.cx - 9, ear.cy - 14)}
              end={vec(ear.cx + 11, ear.cy + 15)}
              colors={[SKIN_HI, SKIN_MID, SKIN_LO]}
              positions={[0, 0.5, 1]}
            />
          </Path>
          <Path path={ear.outline} color={SKIN_LO} style="stroke" strokeWidth={1.2} opacity={0.9} />
          <Path path={ear.ridges} color="#1c130d" style="stroke" strokeWidth={1.4} strokeCap="round" opacity={0.55} />
        </Group>
      ) : null}
      <Vignette w={w} h={h} />
    </Canvas>
  );
}

// JS-side hash twin (module scope, not a worklet).
function hashJs(n: number): number {
  const s = Math.sin(n) * 43758.5453123;
  return s - Math.floor(s);
}

// ─────────────────────────────────────────────────────────────────────────────
// Speaker cone — the source

export function SpeakerConeView({
  clock,
  width,
  height = 74,
  visHz,
  amp,
  mode = 'wave',
}: {
  clock: SharedValue<number>;
  width: number;
  height?: number;
  visHz: number;
  amp: number;
  mode?: AirMode;
}) {
  // Parity pass (owner 2026-09-26): the cutaway's proportions are clamped in
  // pixels (magnet, coil, cone depth, dust cap, rim), so a doubled box used to
  // hold a phone-sized driver. It is now laid out at its GLASS size and painted
  // through a Skia Group scaled by the stage text scale — the whole driver
  // doubles, crisp, with the excursion in step. 1 on the glass = unchanged.
  const ts = useStageTextScale();
  const w = width / ts;
  const h = height / ts;
  const cy = h / 2;
  const clampN = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  // Smaller excursion + a bigger rim margin (owner 2026-08-05) so the cone and
  // its surround clearly vibrate WITHIN the basket, never through it.
  const excMax = clampN(w * 0.055, 4, 8) * 0.81; // px excursion at amp = 1 (−19% travel, owner 2026-08-05)

  // Side CUTAWAY firing RIGHT, proportioned from the owner's reference images
  // (2026-08-05): steel back plate · magnet ring (warm, as in the cutaways) ·
  // front plate → LONG voice-coil former with tight copper turns riding the
  // gap → corrugated SPIDER suspension former→basket → SHALLOW wide cone +
  // dust cap → surround ROLL bridging the moving cone to the fixed basket rim.
  // Deliberately THIN overall so it can sit beside the air animation.
  const magW = clampN(w * 0.22, 14, 26);
  const gapX = 3 + magW - 2; // the former slides over the pole piece here
  const coilLen = clampN(w * 0.17, 12, 19); // long former, reference-like
  const formerFront = gapX + coilLen;
  const apexX = formerFront - 1; // cone apex meets the former's front end
  const coneDepth = clampN(w * 0.3, 20, 40); // SHALLOW — real drivers have little depth
  const mouthX = apexX + coneDepth;
  // Fixed basket rim sits BEYOND the cone's full forward excursion + a margin
  // (owner 2026-08-05) so the basket cage is always outside the moving cone and
  // its elastic surround band — they never collide at peak travel.
  const rimX = mouthX + excMax + clampN(w * 0.04, 3, 5); // small gap → a SHORT, thin surround
  const apexHalf = 5;
  const mh = h * 0.42; // TALL mouth — the wide flare of the reference cone
  const gapH = clampN(h * 0.13, 10, 14);
  const poleHalf = gapH * 0.26; // inner STATIC pole half-height
  const coilOuter = gapH * 0.56; // voice-coil former outer half-height (OUTSIDE the pole)
  // The basket FRAME sits OUTSIDE the cone mouth (owner 2026-08-05): the cone and
  // its elastic surround must never extend past this — the frame contains them.
  const frameHalf = mh + clampN(h * 0.06, 4, 8);
  // The static pole's right end — extended toward the coil front (owner
  // 2026-08-05) but still short enough that a GAP opens past it when the coil
  // slides fully out.
  const poleRight = formerFront - excMax * 0.5;

  // THE MOTION — cone excursion (wave: amp·excMax·sin ωt; noise: hash jitter).
  // The illustrated coil/cone/dust-cap assembly rides ONE translateX per frame.
  const coneShift = useDerivedValue(() => {
    const t = clock.value;
    let off = 0;
    if (mode === 'wave') off = amp * excMax * Math.sin(2 * Math.PI * visHz * t);
    else if (mode === 'noise') {
      const tq = Math.floor(t * 22);
      off = amp * excMax * 0.8 * (hash(tq * 97.7) - 0.5) * 2;
    }
    return [{ translateX: off }];
  }, [clock, visHz, amp, mode]);

  // Motor assembly + basket struts (STATIC — only the cone assembly translates).
  const motor = useMemo(() => {
    const backW = magW * 0.3;
    const ringW = magW * 0.42;
    const poleW = magW * 0.28;
    // Basket cage arms out to the FRONT frame edge (OUTSIDE the cone mouth).
    const struts = Skia.PathBuilder.Make();
    for (const sgn of [-1, 1]) {
      struts.moveTo(3 + magW, cy + sgn * h * 0.16);
      struts.lineTo(rimX, cy + sgn * frameHalf);
    }
    return { backW, ringW, poleW, struts: struts.build() };
  }, [magW, cy, h, rimX, frameHalf]);

  // Moving assembly (rest coordinates): shallow CONCAVE cone flare, long
  // voice-coil former, tight vertical copper turns (each winding seen edge-on,
  // as in the reference cutaway), top rim light.
  const coneParts = useMemo(() => {
    const midX = apexX + coneDepth * 0.5;
    // Concave flare: control points pulled toward the axis so the profile
    // curves like a real cone, not a straight trapezoid.
    const ctrl = apexHalf + (mh - apexHalf) * 0.32;
    const cone = Skia.PathBuilder.Make();
    cone.moveTo(apexX, cy - apexHalf);
    cone.quadTo(midX, cy - ctrl, mouthX, cy - mh);
    cone.lineTo(mouthX, cy + mh);
    cone.quadTo(midX, cy + ctrl, apexX, cy + apexHalf);
    cone.close();
    const topEdge = Skia.PathBuilder.Make();
    topEdge.moveTo(apexX, cy - apexHalf);
    topEdge.quadTo(midX, cy - ctrl, mouthX, cy - mh);
    // The cone's two section walls only (art pass 2026-10-10): the mouth is
    // open air, so no edge is stroked across it.
    const walls = Skia.PathBuilder.Make();
    walls.moveTo(apexX, cy - apexHalf);
    walls.quadTo(midX, cy - ctrl, mouthX, cy - mh);
    walls.moveTo(apexX, cy + apexHalf);
    walls.quadTo(midX, cy + ctrl, mouthX, cy + mh);
    // Dust cap: a dome glued over the apex on the cone's FRONT, bulging
    // forward (it was a full disc reaching back into the coil former).
    const cap = Skia.PathBuilder.Make();
    cap.moveTo(apexX + 1, cy - apexHalf - 2);
    cap.cubicTo(apexX + 5, cy - apexHalf - 2, apexX + 8, cy - 4, apexX + 8, cy);
    cap.cubicTo(apexX + 8, cy + 4, apexX + 5, cy + apexHalf + 2, apexX + 1, cy + apexHalf + 2);
    cap.close();
    // Voice-coil former = the bobbin walls that ride OUTSIDE the centre pole:
    // a TOP wall and a BOTTOM wall, with the static pole showing between them
    // (owner 2026-08-05 — the coil wraps the pole, it is not under it).
    const former = Skia.PathBuilder.Make();
    former.addRRect(Skia.RRectXY(Skia.XYWHRect(gapX, cy - coilOuter, coilLen, coilOuter - poleHalf), 1.2, 1.2));
    former.addRRect(Skia.RRectXY(Skia.XYWHRect(gapX, cy + poleHalf, coilLen, coilOuter - poleHalf), 1.2, 1.2));
    // Copper turns — tight vertical striations on BOTH walls (edge-on).
    const windings = Skia.PathBuilder.Make();
    for (let x = gapX + 2; x <= gapX + coilLen - 2; x += 2.1) {
      windings.moveTo(x, cy - coilOuter + 1);
      windings.lineTo(x, cy - poleHalf - 1);
      windings.moveTo(x, cy + poleHalf + 1);
      windings.lineTo(x, cy + coilOuter - 1);
    }
    return { cone: cone.build(), topEdge: topEdge.build(), walls: walls.build(), cap: cap.build(), former: former.build(), windings: windings.build() };
  }, [apexX, coneDepth, mouthX, cy, mh, gapX, coilLen, apexHalf, coilOuter, poleHalf]);

  // CORRUGATED SPIDER (reference: the yellow accordion suspension) — links the
  // MOVING former to the FIXED basket, top and bottom. Redrawn per frame so its
  // folds visibly flex with the excursion.
  const spider = useDerivedValue(() => {
    const t = clock.value;
    let off = 0;
    if (mode === 'wave') off = amp * excMax * Math.sin(2 * Math.PI * visHz * t);
    else if (mode === 'noise') {
      const tq = Math.floor(t * 22);
      off = amp * excMax * 0.8 * (hash(tq * 97.7) - 0.5) * 2;
    }
    const p = Skia.PathBuilder.Make();
    const N = 4; // corrugation folds
    for (const sgn of [-1, 1]) {
      const x0 = formerFront + off - 3; // moving inner edge
      const y0 = cy + sgn * (coilOuter + 1);
      const x1 = formerFront + 5; // fixed basket anchor
      const y1 = cy + sgn * (coilOuter + h * 0.2);
      p.moveTo(x0, y0);
      for (let i = 1; i <= N; i++) {
        const f = i / N;
        const zig = i < N ? (i % 2 === 1 ? 3 : -3) : 0;
        p.lineTo(x0 + (x1 - x0) * f + zig, y0 + (y1 - y0) * f);
      }
    }
    return p.build();
  }, [clock, visHz, amp, mode, formerFront, cy, coilOuter, h]);

  // FLEXING SURROUND (the membrane) — bridges the MOVING cone mouth edge to the
  // FIXED basket rim, redrawn per frame so it visibly stretches / compresses as
  // the cone travels. Drawn OUTSIDE the translate group (it connects moving to
  // fixed). Two half-rolls, top and bottom.
  const surround = useDerivedValue(() => {
    const t = clock.value;
    let off = 0;
    if (mode === 'wave') off = amp * excMax * Math.sin(2 * Math.PI * visHz * t);
    else if (mode === 'noise') {
      const tq = Math.floor(t * 22);
      off = amp * excMax * 0.8 * (hash(tq * 97.7) - 0.5) * 2;
    }
    const innerX = mouthX + off; // moving cone edge
    // Small half-roll that stays BETWEEN the cone edge (cy±mh) and the frame
    // rim (both at the mouth height) — its peak never reaches the frame rail at
    // cy±frameHalf, so the surround can't exceed the basket (owner 2026-08-05).
    const bulge = 2 + Math.abs(off) * 0.15;
    const p = Skia.PathBuilder.Make();
    p.moveTo(innerX, cy - mh);
    p.quadTo((innerX + rimX) / 2, cy - mh - bulge, rimX, cy - mh);
    p.moveTo(innerX, cy + mh);
    p.quadTo((innerX + rimX) / 2, cy + mh + bulge, rimX, cy + mh);
    return p.build();
  }, [clock, visHz, amp, mode, mouthX, rimX, cy, mh]);

  return (
    <Canvas style={{ width, height, backgroundColor: BG }}>
      <Group transform={[{ scale: ts }]}>
      {/* ── Motor: steel back plate · WARM magnet ring (reference cutaway) ·
          steel front plate. */}
      <RoundedRect x={3} y={cy - h * 0.3} width={motor.backW} height={h * 0.6} r={2}>
        <LinearGradient start={vec(3, cy - h * 0.3)} end={vec(3, cy + h * 0.3)} colors={[METAL_MID, METAL_LO]} />
      </RoundedRect>
      {/* The magnet RING in section: two blocks, the centre pole passing
          through its bore (art pass 2026-10-10 — one solid block hid the pole). */}
      <RoundedRect x={3 + motor.backW} y={cy - h * 0.24} width={motor.ringW} height={h * 0.24 - poleHalf * 2.2} r={2}>
        <LinearGradient start={vec(3 + motor.backW, cy - h * 0.24)} end={vec(3 + motor.backW, cy)} colors={['#8a5a20', '#3a2410']} />
      </RoundedRect>
      <RoundedRect x={3 + motor.backW} y={cy + poleHalf * 2.2} width={motor.ringW} height={h * 0.24 - poleHalf * 2.2} r={2}>
        <LinearGradient start={vec(3 + motor.backW, cy)} end={vec(3 + motor.backW, cy + h * 0.24)} colors={['#8a5a20', '#3a2410']} />
      </RoundedRect>
      {/* The front (top) plate in section: a ring whose bore clears the
          voice coil — the gap the coil rides in (art pass 2026-10-10). */}
      <RoundedRect x={3 + motor.backW + motor.ringW} y={cy - h * 0.3} width={motor.poleW} height={h * 0.3 - coilOuter - 1} r={2}>
        <LinearGradient start={vec(0, cy - h * 0.3)} end={vec(0, cy)} colors={[METAL_HI, METAL_MID]} />
      </RoundedRect>
      <RoundedRect x={3 + motor.backW + motor.ringW} y={cy + coilOuter + 1} width={motor.poleW} height={h * 0.3 - coilOuter - 1} r={2}>
        <LinearGradient start={vec(0, cy)} end={vec(0, cy + h * 0.3)} colors={[METAL_MID, METAL_LO]} />
      </RoundedRect>
      {/* Basket struts out to the fixed mounting rim. */}
      <Path path={motor.struts} color="#3a3a42" style="stroke" strokeWidth={1.6} />
      {/* FIXED basket front rim/lip — spans from the frame edge (outside the
          cone) DOWN to the mouth, where the surround attaches. The cone + roll
          stay inside it (owner 2026-08-05). */}
      <RoundedRect x={rimX} y={cy - frameHalf} width={5} height={frameHalf - mh + 2} r={1.5}>
        <LinearGradient start={vec(rimX, 0)} end={vec(rimX + 5, 0)} colors={[METAL_MID, METAL_LO]} />
      </RoundedRect>
      <RoundedRect x={rimX} y={cy + mh - 2} width={5} height={frameHalf - mh + 2} r={1.5}>
        <LinearGradient start={vec(rimX, 0)} end={vec(rimX + 5, 0)} colors={[METAL_MID, METAL_LO]} />
      </RoundedRect>

      {/* CORRUGATED SPIDER — accordion suspension, moving former → fixed
          basket (drawn behind the cone; flexes per frame). */}
      <Path path={spider} color="#a8862e" style="stroke" strokeWidth={1.6} opacity={0.9} />

      {/* STATIC CENTRE POLE PIECE — the fixed steel core. The voice coil rides
          OUTSIDE it (walls above & below), so this is drawn BEHIND the moving
          coil and shows THROUGH the gap between the coil walls (owner
          2026-08-05: coil is outside the pole, not under it). */}
      {/* The pole ends SHORT of the coil front (owner 2026-08-05) so that when
          the cone/coil slides fully OUT there is a visible GAP past the pole's
          right end — proving the core is STATIC while the coil moves over it. */}
      <RoundedRect
        x={3 + motor.backW}
        y={cy - poleHalf}
        width={poleRight - (3 + motor.backW)}
        height={poleHalf * 2}
        r={1.5}
      >
        <LinearGradient
          start={vec(0, cy - poleHalf)}
          end={vec(0, cy + poleHalf)}
          colors={[METAL_HI, METAL_MID, METAL_LO]}
          positions={[0, 0.45, 1]}
        />
      </RoundedRect>
      <SkLine
        p1={{ x: 3 + motor.backW, y: cy - poleHalf + 1 }}
        p2={{ x: poleRight, y: cy - poleHalf + 1 }}
        color="#ffffff"
        strokeWidth={0.7}
        opacity={0.25}
      />

      {/* ── The moving assembly: voice coil (OUTSIDE the pole) + cone + cap. */}
      <Group transform={coneShift}>
        <Path path={coneParts.former}>
          <LinearGradient start={vec(gapX, cy - coilOuter)} end={vec(gapX, cy + coilOuter)} colors={['#565a64', '#26272e']} />
        </Path>
        {/* Copper voice-coil turns — tight vertical striations (edge-on). */}
        <Path path={coneParts.windings} color="#c9772e" style="stroke" strokeWidth={1.1} opacity={0.95} />
        <Path path={coneParts.cone}>
          <LinearGradient
            start={vec(apexX, cy - mh)}
            end={vec(mouthX, cy + mh)}
            colors={[CONE_HI, CONE_MID, CONE_LO]}
            positions={[0, 0.5, 1]}
          />
        </Path>
        <Path path={coneParts.walls} color="#14151a" style="stroke" strokeWidth={1} opacity={0.8} />
        <Path path={coneParts.topEdge} color="#ffffff" style="stroke" strokeWidth={1.2} opacity={0.22} />
        {/* Dust cap: radial-gradient dome over the apex, lit from upper-left. */}
        <Path path={coneParts.cap}>
          <RadialGradient c={vec(apexX + 3, cy - 3)} r={10} colors={['#9ba0ac', '#3f424b']} />
        </Path>
        <Path path={coneParts.cap} color="#14151a" style="stroke" strokeWidth={0.8} opacity={0.8} />
      </Group>

      {/* FLEXING surround roll — a THIN elastic band bridging the moving cone
          to the fixed rim (owner 2026-08-05: was too long/thick). */}
      <Path path={surround} color="#1c1d23" style="stroke" strokeWidth={3.2} strokeCap="round" />
      <Path path={surround} color="#ffffff" style="stroke" strokeWidth={0.9} strokeCap="round" opacity={0.16} />

      {/* No emanating "sound rays" (owner 2026-08-05) — the air window shows
          the propagation; nothing decorative is drawn leaving the speaker. */}
      <Vignette w={w} h={h} />
      </Group>
    </Canvas>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Pressure graph — "the line is NOT the shape of the sound"

export function PressureGraphView({
  clock,
  width,
  height = 84,
  visHz,
  amp,
  mode = 'wave',
  lambdaPx,
  originX = 0,
}: {
  clock: SharedValue<number>;
  width: number;
  height?: number;
  visHz: number;
  amp: number;
  mode?: AirMode;
  /** Spatial scale in px — pass the air window's λ so crests align. */
  lambdaPx?: number;
  /** The wave is BORN here (px) and travels right; flat (atmospheric) to the
   *  left of it. Set to the speaker's mouth x so the speaker "creates" the wave
   *  (owner 2026-08-05). */
  originX?: number;
}) {
  const ts = useStageTextScale();
  const w = width;
  const h = height;
  const lambda = lambdaPx && lambdaPx > 8 ? lambdaPx : w / 2.2; // SAME spatial
  // scale as the particle window — the drawn pressure peaks align with the
  // compression bands above.
  const N = 90;
  const mid = h / 2;
  // Clash sweep 2026-10-10: with no speaker on the left (originX < the label
  // column) the trace ran THROUGH the "+/− PRESSURE" labels. The plot now
  // starts right of a label gutter (a y-axis), so labels never sit on the
  // trace. Crest positions are unchanged (same x → same phase), so the peaks
  // still line up with the air window's compression bands above.
  const plotFrom = originX >= PRESSURE_LABEL_GUTTER ? 0 : PRESSURE_LABEL_GUTTER;
  const fullA = h * 0.36; // pixel excursion at full scale (amp = 1) — the MIDI
  // gradient maps over ±fullA so a quiet wave stays blue and a loud one reaches red.

  const trace = useDerivedValue(() => {
    const t = clock.value;
    const k = (2 * Math.PI) / lambda;
    const om = 2 * Math.PI * visHz;
    const p = Skia.PathBuilder.Make();
    const mid = h / 2;
    const a = amp * (h * 0.36);
    for (let i = 0; i <= N; i++) {
      const x = plotFrom + (i / N) * (w - plotFrom);
      let y: number;
      if (x < originX) {
        y = mid; // atmospheric — the wave hasn't been created here yet
      } else if (mode === 'noise') {
        // Noise keyed to SIGNAL time (the phase that reaches x), interpolated,
        // so it travels with the wave instead of being re-rolled 22×/s per
        // screen sample (owner 2026-11-22: "Once a wave form has happend, it
        // should not become some other waveform later in time").
        const g = (om * t - k * (x - originX)) * 1.6;
        const g0 = Math.floor(g);
        const n0 = hash(g0 * 91.3);
        y = mid - a * 0.8 * (n0 + (hash((g0 + 1) * 91.3) - n0) * (g - g0) - 0.5) * 2;
      } else {
        // p ∝ cos(ωt − k(x−x0)): born at the speaker mouth, travels right, and
        // its peaks sit under the compression bands.
        y = mid - a * Math.cos(om * t - k * (x - originX));
      }
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [clock, visHz, amp, mode, w, h, lambda, originX, plotFrom]);

  // Gradient underfill: the SAME p ∝ cos(ωt − kx) samples, closed back to the
  // atmospheric zero line (styling only — identical pressure law).
  const under = useDerivedValue(() => {
    const t = clock.value;
    const k = (2 * Math.PI) / lambda;
    const om = 2 * Math.PI * visHz;
    const p = Skia.PathBuilder.Make();
    const mid = h / 2;
    const a = amp * (h * 0.36);
    p.moveTo(plotFrom, mid);
    for (let i = 0; i <= N; i++) {
      const x = plotFrom + (i / N) * (w - plotFrom);
      let y: number;
      if (x < originX) {
        y = mid;
      } else if (mode === 'noise') {
        const g = (om * t - k * (x - originX)) * 1.6;
        const g0 = Math.floor(g);
        const n0 = hash(g0 * 91.3);
        y = mid - a * 0.8 * (n0 + (hash((g0 + 1) * 91.3) - n0) * (g - g0) - 0.5) * 2;
      } else {
        y = mid - a * Math.cos(om * t - k * (x - originX));
      }
      p.lineTo(x, y);
    }
    p.lineTo(w, mid);
    p.close();
    return p.build();
  }, [clock, visHz, amp, mode, w, h, lambda, originX, plotFrom]);

  // Styled axis ticks along the zero line (static chrome).
  const ticks = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (let i = 1; i < 8; i++) {
      const x = (i / 8) * w;
      p.moveTo(x, h / 2 - 3 * ts);
      p.lineTo(x, h / 2 + 3 * ts);
    }
    return p.build();
  }, [w, h, ts]);

  return (
    <View style={{ width: w, height: h }}>
    <Canvas style={{ width: w, height: h, backgroundColor: BG }}>
      {/* Underfill — MIDI level ramp (blue at the zero line → red at the peaks). */}
      <Path path={under} opacity={0.42}>
        <LinearGradient start={vec(0, mid - fullA)} end={vec(0, mid + fullA)} colors={MIDI_STOP_COLORS} positions={MIDI_STOP_POS} />
      </Path>
      <Path path={ticks} color={GRID} style="stroke" strokeWidth={1.2 * ts} />
      {/* Atmospheric-pressure zero line — brighter than the grid (reference). */}
      <SkLine p1={{ x: 0, y: h / 2 }} p2={{ x: w, y: h / 2 }} color={ZERO_REF} strokeWidth={1.4 * ts} />
      {/* the y-axis at the plot's left edge when the label gutter is in use */}
      {plotFrom > 0 ? <SkLine p1={{ x: plotFrom, y: h * 0.1 }} p2={{ x: plotFrom, y: h * 0.9 }} color={GRID} strokeWidth={1 * ts} /> : null}
      {/* Trace: glow + crisp, BOTH coloured by the MIDI amplitude gradient
          (owner 2026-08-05: level shown in the MIDI scheme). Stroke weights ride
          the stage text scale so the line stays the same weight relative to the
          picture in FULL SCREEN (parity pass 2026-09-26). */}
      <Path path={trace} style="stroke" strokeWidth={5.4 * ts} strokeCap="round" strokeJoin="round" opacity={0.22}>
        <BlurMask blur={4 * ts} style="normal" />
        <LinearGradient start={vec(0, mid - fullA)} end={vec(0, mid + fullA)} colors={MIDI_STOP_COLORS} positions={MIDI_STOP_POS} />
      </Path>
      <Path path={trace} style="stroke" strokeWidth={2.2 * ts} strokeCap="round" strokeJoin="round">
        <LinearGradient start={vec(0, mid - fullA)} end={vec(0, mid + fullA)} colors={MIDI_STOP_COLORS} positions={MIDI_STOP_POS} />
      </Path>
    </Canvas>
      {/* +/- PRESSURE metrics on the LEFT (owner 2026-08-05): above the zero
          line = compression (+), below = rarefaction (−). */}
      <OText style={[pgStyles.pLabel, pgStyles.pPlus, { top: h / 2 - 16 * ts }]}>+ PRESSURE</OText>
      <OText style={[pgStyles.pLabel, pgStyles.pMinus, { top: h / 2 + 5 * ts }]}>− PRESSURE</OText>
    </View>
  );
}

/** Width (px) of the "+ PRESSURE" / "− PRESSURE" label column: 9 pt Oswald
 *  with 0.8 letter-spacing ≈ 58 px + the 4 px inset + a 4 px gap. */
const PRESSURE_LABEL_GUTTER = 66;

const pgStyles = StyleSheet.create({
  pLabel: {
    position: 'absolute',
    left: 4,
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 9,
    letterSpacing: 0.8,
  },
  // Both pressure labels amber (owner 2026-08-05) — not red/blue.
  pPlus: { color: WAVE },
  pMinus: { color: WAVE },
});

// ─────────────────────────────────────────────────────────────────────────────
// The three-window composite — Module 2's centerpiece

export function ThreeWindowView({
  width,
  visHz,
  amp,
  running,
  mode = 'wave',
  showEar = true,
  showZones = true,
  scale = 1,
}: {
  width: number;
  visHz: number;
  amp: number;
  running: boolean;
  mode?: AirMode;
  showEar?: boolean;
  showZones?: boolean;
  /** Vector scale of the fixed-height layout (FitStage, legibility pass
   *  2026-09-25): 1 = the phone-glass design; the window heights and gaps
   *  grow with it so FULL SCREEN zooms the whole picture, not just its width. */
  scale?: number;
}) {
  // ONE clock — all three windows phase-locked (the whole point).
  const clock = useVizClock(running);
  // Side-by-side (owner 2026-08-05): THIN speaker on the LEFT firing into the
  // air animation on the RIGHT — source → medium reads left-to-right. The
  // pressure graph sits DIRECTLY UNDER the air at the SAME width/x-origin so
  // its crests line up vertically with the particle compressions above (same
  // lambda + same cos(ωt−kx) phase → aligned across the screen).
  // Wider speaker now that no sound-rays take space (owner 2026-08-05) — better
  // proportions, less squished. Clamped so a narrow panel still leaves room for
  // the air animation on the right.
  const k = scale;
  const spkW = Math.min(120 * k, Math.max(96 * k, width * 0.36));
  const gap = 6 * k;
  const airW = Math.max(60, width - spkW - gap);
  // The wave is born where the drawn AIR begins — the air the cone pushes on
  // (owner 2026-09-29: "the speaker looks out of time to the particles …
  // and the color bands"). It used to start at the cone mouth, a blank strip
  // (~⅓ wavelength) short of the first molecule, so the molecules beside the
  // cone lagged it by ~⅓ of a cycle and nothing visibly linked. Now the
  // nearest molecules move WITH the cone (ξ = A·sin ωt at the edge, the cone's
  // own law) and the bands/graph peaks carry on from there.
  const originX = spkW + gap;
  const lambdaPx = airW / 2.2; // one spatial scale shared by air + graph
  // Air-local x=0 sits at screen originX, so the air needs no phase shift.
  const airPhasePx = 0;
  return (
    <View style={{ gap: 4 * k }}>
      <View style={{ flexDirection: 'row', gap }}>
        <View style={{ gap: 4 * k }}>
          <OText style={twStyles.winLabel}>SPEAKER</OText>
          <SpeakerConeView clock={clock} width={spkW} height={116 * k} visHz={visHz} amp={amp} mode={mode} />
        </View>
        <View style={{ gap: 4 * k }}>
          <OText style={twStyles.winLabel}>AIR — small parcels, moving</OText>
          <AirParticlesView
            clock={clock}
            width={airW}
            height={116 * k}
            visHz={visHz}
            amp={amp}
            mode={mode}
            showEar={showEar}
            showZones={showZones}
            phasePx={airPhasePx}
          />
        </View>
      </View>
      {/* THE GRAPH — full width UNDER the speaker + air. The wave is created at
          the speaker mouth and travels right; its crests sit under the
          compressions above. */}
      <OText style={twStyles.winLabel}>THE GRAPH — pressure along the air; the wave travels right</OText>
      <PressureGraphView clock={clock} width={width} height={84 * k} visHz={visHz} amp={amp} mode={mode} lambdaPx={lambdaPx} originX={originX} />
    </View>
  );
}

const twStyles = StyleSheet.create({
  winLabel: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 9.5,
    letterSpacing: 1.1,
    color: colors.textSub,
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// Static analytic views (Playground) — no worklets; paths built in useMemo.

/** Waveform shape from an additive recipe (amps 0..1 ×12, phases in degrees),
 *  peak-normalized exactly like the engine (1/max(1, Σaₙ)). */
export function AnalyticWaveformView({
  width,
  height = 92,
  amps,
  phasesDeg,
  level = 1,
  noise = null,
  f0 = 1,
  gainDbAt = null,
  clock,
  visHz = 0,
  cycles = 2.5,
}: {
  width: number;
  height?: number;
  amps: number[];
  phasesDeg: number[];
  /** Seconds clock — SHARE the air window's, so the two panes move together.
   *  Omit for a still drawing (the pre-2026-09-13 behaviour). */
  clock?: SharedValue<number>;
  /** Model rate (Hz) the air window is running at. */
  visHz?: number;
  /** Cycles drawn across the pane. Pass the air window's wavelength count so a
   *  crest here lines up with a compression up there. */
  cycles?: number;
  /** 0..1 visual scale (from the level slider). */
  level?: number;
  /** Noise color key overrides the recipe ('white' | 'pink' | 'brown'). */
  noise?: string | null;
  /** Fundamental (Hz) — needed to evaluate gainDbAt per partial. */
  f0?: number;
  /** dB gain at a frequency (the display twin of the audio EQ) — the drawn
   *  wave is POST-EQ, matching the spectrum pane (bug-class fix 2026-08-28:
   *  a low-passed SAW must lose its edge here too, not only in the sticks). */
  gainDbAt?: ((f: number) => number) | null;
}) {
  const ts = useStageTextScale(); // stroke weights grow with the picture (parity pass 2026-09-26)
  const w = width;
  const h = height;
  // Samples computed ONCE (identical math to the pre-retrofit trace — same
  // seeded noise smoothing, same engine-style peak normalization), then built
  // into both the stroke path and its gradient underfill.
  /**
   * Owner 2026-09-13, on the Pixel: "the waveform should change speed and be
   * timed with the molecule dots waves above."
   *
   * It used to be a still drawing of exactly 2.5 cycles — `f0` never entered the
   * x-axis at all — so dragging FREQ redrew an identical picture. It now takes
   * the AIR WINDOW'S OWN clock and rate, and draws the air window's OWN
   * wavelength count, so a crest here sits under a compression up there and the
   * two move as one wave. Higher pitch packs more cycles in, exactly as the
   * particle spacing tightens.
   *
   * Both panes therefore run `sin(ωt − kx)` with the same ω and the same count.
   * That is coherent rather than a conflation of the two rulers: the window
   * drawn here is the time the wave takes to cross the window drawn up there,
   * which is Module 7's distance = speed × time with both sides on screen.
   *
   * NOISE stays still — it has no single wavelength to lock to, and the
   * Playground already pauses these drawings for a sweep.
   */
  /**
   * ⛔ THE EQ WEIGHTS ARE COMPUTED HERE, ON THE JS THREAD, ON PURPOSE.
   *
   * CRASH, Sentry f95ff9a3 (build 1.0.0+28, iPhone SE 3rd gen, iOS 26.6):
   *   [Worklets] Tried to synchronously call a Remote Function.
   *   Called "anonymous" on the UI Runtime.
   *     at vizTsx14 … at reactNativeReanimated_useDerivedValueTs1
   *
   * `gainDbAt` is a PROP — an ordinary arrow function built by
   * FoundationsPlaygroundScreen's `useMemo`. Captured by a worklet it becomes a
   * "Remote Function", which may only be called ASYNCHRONOUSLY from the UI
   * runtime; calling it inline is a hard native crash (SIGABRT), not a JS error
   * anything can catch. The weights used to be built inside the worklet, so the
   * Sound Playground went down as soon as an EQ CUT was active and the WAVE
   * branch drew a frame.
   *
   * ⚠️ DIFFERENT BUG, SAME WORKLET as the `hashJs` noise crash fixed the same
   * day, and it survived that fix because the two live in opposite branches:
   * that one only fired on NOISE, this one only with EQ on and a WAVE selected.
   * The lesson the pair teaches is that a worklet may not call ANY function
   * from the JS thread — a module-scope one, or a prop, which is far easier to
   * miss because nothing about the call site looks unusual.
   *
   * Numbers marshal across the boundary; functions do not. So the array is
   * built here and only its VALUES are read on the UI thread.
   */
  const eqWeights = useMemo(
    () => amps.map((v, n) => (v > 0 && gainDbAt ? Math.pow(10, gainDbAt((n + 1) * f0) / 20) : 1)),
    [amps, gainDbAt, f0],
  );

  const paths = useDerivedValue(() => {
    const t = clock ? clock.value : 0;
    const om = 2 * Math.PI * visHz;
    const p = Skia.PathBuilder.Make();
    const u = Skia.PathBuilder.Make();
    const mid = h / 2;
    const a = level * h * 0.4;
    const N = 160;
    const ys: number[] = [];
    if (noise) {
      // Idealized noise trace (seeded, deterministic): white = raw hash,
      // pink/brown = progressively one-pole smoothed. Badged analytic.
      const smooth = noise === 'white' ? 0 : noise === 'pink' ? 0.75 : 0.93;
      let y = 0;
      for (let i = 0; i <= N; i++) {
        /**
         * ⛔ `hash`, NOT `hashJs`. THIS IS A UI-THREAD WORKLET.
         *
         * CRASH, reported 2026-09-23: Sound Playground → PINK NOISE. The two
         * functions are identical twins by design — `hash` carries the
         * 'worklet' directive, `hashJs` says "module scope, not a worklet" on
         * the line above itself — and this call site reached for the JS one
         * from inside `useDerivedValue`, which runs on the UI thread. Calling a
         * non-worklet across that boundary is a hard native crash, not a caught
         * JS error, so the app went down rather than showing an error.
         *
         * It only ever fired on NOISE because this is the only branch that
         * hashes: the wave branch is pure trigonometry, which is why switching
         * sine → square worked perfectly a moment earlier.
         *
         * Every other `hashJs` call in this file is inside a `useMemo` on the
         * JS thread and is correct. Pinned by test/workletSafety.test.ts.
         */
        const r = (hash(i * 17.13) - 0.5) * 2;
        y = smooth * y + (1 - smooth) * r;
        ys.push(mid - a * (noise === 'brown' ? y * 3.2 : noise === 'pink' ? y * 1.8 : y));
      }
    } else {
      let sum = 0;
      for (const v of amps) sum += v;
      const norm = 1 / (sum > 1 ? sum : 1);
      // EQ weight per partial (1 when no EQ) — display mirrors DSP. Computed
      // on the JS thread above: calling `gainDbAt` here crashed the app.
      const wts = eqWeights;
      for (let i = 0; i <= N; i++) {
        const x01 = i / N;
        let s = 0;
        for (let n = 0; n < amps.length; n++) {
          if (amps[n] <= 0) continue;
          // Harmonic n rides (n+1)× both the spatial and the temporal term, so
          // the whole stack travels as ONE wave rather than drifting apart.
          const arg = (n + 1) * (om * t - 2 * Math.PI * cycles * x01) + (phasesDeg[n] * Math.PI) / 180;
          s += amps[n] * wts[n] * Math.sin(arg);
        }
        ys.push(mid - a * s * norm);
      }
    }
    u.moveTo(0, mid);
    for (let i = 0; i <= N; i++) {
      const x = (i / N) * w;
      if (i === 0) p.moveTo(x, ys[i]);
      else p.lineTo(x, ys[i]);
      u.lineTo(x, ys[i]);
    }
    u.lineTo(w, mid);
    u.close();
    return { path: p.build(), under: u.build() };
    // `eqWeights` rather than `gainDbAt`: the function must never be captured
    // by this worklet again.
  }, [clock, w, h, amps, phasesDeg, level, noise, f0, eqWeights, visHz, cycles]);
  const path = useDerivedValue(() => paths.value.path, [paths]);
  const under = useDerivedValue(() => paths.value.under, [paths]);

  return (
    <Canvas style={{ width: w, height: h, backgroundColor: BG }}>
      <Path path={under} opacity={0.85}>
        <LinearGradient
          start={vec(0, 0)}
          end={vec(0, h)}
          colors={[withAlpha(WAVE, 0), withAlpha(WAVE, 0.18), withAlpha(WAVE, 0)]}
        />
      </Path>
      {/* Zero line — brighter reference (house idiom). */}
      <SkLine p1={{ x: 0, y: h / 2 }} p2={{ x: w, y: h / 2 }} color={ZERO_REF} strokeWidth={1.2 * ts} />
      <GlowStroke path={path} color={WAVE} width={2 * ts} />
    </Canvas>
  );
}

/** Decade marks for the spectrum's fixed 40 Hz–16 kHz log axis. Read inside the
 *  pane, so they name the span without the caption having to. */
// The two RANGE ends hug their edges (left/right aligned) so the 10k mark and
// the 16k end never touch — they are only ~8 % of the width apart on a log axis.
const SPECTRUM_TICKS = [
  { f: 40, label: '40', align: 'left' },
  { f: 100, label: '100', align: 'center' },
  { f: 1000, label: '1k', align: 'center' },
  { f: 10000, label: '10k', align: 'center' },
  { f: 16000, label: '16k', align: 'right' },
] as const;

/** Harmonic-stick spectrum (linear axis to 13×f0) with an optional response
 *  curve (e.g. the EQ's exact RBJ magnitude) shaping the stick heights —
 *  display mirrors DSP (lockstep rule). Noise draws its idealized slope. */
export function AnalyticSpectrumView({
  width,
  height = 92,
  f0,
  amps,
  gainDbAt = null,
  noise = null,
  level = 1,
}: {
  width: number;
  height?: number;
  f0: number;
  amps: number[];
  /** dB gain applied at a frequency (the display twin of the audio EQ). */
  gainDbAt?: ((f: number) => number) | null;
  noise?: string | null;
  /** 0..1 visual scale (from the level slider) — the sticks ride the SAME
   *  level as every other pane ("every control drives every view"; bug-class
   *  fix 2026-08-28: the spectrum was deaf to LEVEL). */
  level?: number;
}) {
  const ts = useStageTextScale();
  const w = width;
  const h = height;
  /**
   * FIXED log axis — 40 Hz to 16 kHz, the SAME span the noise branch below has
   * always used.
   *
   * Owner 2026-09-13, on the Pixel: "display up top is not showing user changes
   * with sliders." The axis used to be `fMax = 13 * f0`, so partial n landed at
   * x = (n+1)/13 of the pane REGARDLESS of frequency: the fundamental sat at
   * exactly 1/13 across whether it was 55 Hz or 3520 Hz. Dragging FREQ redrew an
   * identical picture and changed only the label above it. A pane whose stated
   * job is "which frequencies, how strong" cannot answer "which" on an axis that
   * moves with the signal.
   *
   * On a fixed axis the partial TRAVELS — 55 Hz sits near the left edge, 3520 Hz
   * about three-quarters across — and harmonics spread the way they do on every
   * real analyser. Partials above 16 kHz now fall off the right, which is honest:
   * they are out of the range being drawn.
   */
  const F_LO = 40;
  const F_HI = 16000;
  const xOfHz = (f: number) => (Math.log(Math.max(F_LO, f) / F_LO) / Math.log(F_HI / F_LO)) * w;
  const floorDb = -48;
  const lvlDb = 20 * Math.log10(Math.max(1e-4, Math.min(1, level)));

  const { sticks, slope } = useMemo(() => {
    const stickPath = Skia.PathBuilder.Make();
    const slopePath = Skia.PathBuilder.Make();
    // Margins ride the text scale: the baseline sits above the 9 pt × ts axis
    // labels at every zoom (parity pass 2026-09-26).
    const yOf = (db: number) => {
      const c = Math.max(floorDb, Math.min(0, db));
      return 8 * ts + ((0 - c) / -floorDb) * (h - 22 * ts);
    };
    if (noise) {
      // Idealized color slopes: white 0, pink −3, brown −6 dB/oct (NoiseLab idiom).
      const per = noise === 'white' ? 0 : noise === 'pink' ? -3 : -6;
      const N = 60;
      for (let i = 0; i <= N; i++) {
        const f = F_LO * Math.pow(F_HI / F_LO, i / N);
        let db = per * Math.log2(f / 1000) + lvlDb;
        if (gainDbAt) db += gainDbAt(f);
        const x = (i / N) * w;
        const y = yOf(db - 10);
        if (i === 0) slopePath.moveTo(x, y);
        else slopePath.lineTo(x, y);
      }
      return { sticks: stickPath.build(), slope: slopePath.build() };
    }
    let sum = 0;
    for (const v of amps) sum += v;
    const norm = 1 / (sum > 1 ? sum : 1);
    for (let n = 0; n < amps.length; n++) {
      const a = amps[n] * norm;
      if (a <= 0.001) continue;
      const f = (n + 1) * f0;
      let db = 20 * Math.log10(a) + lvlDb;
      if (gainDbAt) db += gainDbAt(f);
      if (db <= floorDb) continue;
      if (f > F_HI) continue; // above the drawn range — do not pile it on the edge
      const x = xOfHz(f);
      stickPath.moveTo(x, h - 14 * ts);
      stickPath.lineTo(x, yOf(db));
    }
    return { sticks: stickPath.build(), slope: slopePath.build() };
  }, [w, h, f0, amps, gainDbAt, noise, lvlDb, ts]);

  return (
    <View style={{ width: w, height: h }}>
    <Canvas style={{ position: 'absolute', width: w, height: h, backgroundColor: BG }}>
      {/* Baseline — brighter reference (house idiom). */}
      <SkLine p1={{ x: 0, y: h - 14 * ts }} p2={{ x: w, y: h - 14 * ts }} color={ZERO_REF} strokeWidth={1.4 * ts} />
      {/* Harmonic sticks: glow pass + crisp pass with a vertical heat gradient
          (tip hot, base dim) — heights are the SAME dB mapping as ever. */}
      <Path path={sticks} color={WAVE} style="stroke" strokeWidth={5.5 * ts} opacity={0.22}>
        <BlurMask blur={5 * ts} style="normal" />
      </Path>
      <Path path={sticks} style="stroke" strokeWidth={3 * ts}>
        <LinearGradient start={vec(0, 8 * ts)} end={vec(0, h - 14 * ts)} colors={STICK_RAMP} />
      </Path>
      {/* Noise slope: glow + crisp (same idealized dB/oct line). */}
      <Path path={slope} color={WAVE} style="stroke" strokeWidth={4.5 * ts} opacity={0.22}>
        <BlurMask blur={4.5 * ts} style="normal" />
      </Path>
      <Path path={slope} color={WAVE} style="stroke" strokeWidth={2 * ts} />
    </Canvas>
    {/* Owner 2026-09-13: "the spectrun log should show Hz range inside viewer."
        The span used to live only in the caption ABOVE the pane, so the axis was
        unlabelled where you actually read it — you could see a stick move but
        not read off WHERE it moved to. These sit on the baseline, inside the
        drawing, at the decade marks the log axis is built on. */}
    {SPECTRUM_TICKS.map((t) => (
      <OText
        key={t.f}
        style={[
          tickText,
          {
            top: h - 12 * ts,
            left: t.align === 'left' ? 2 : t.align === 'right' ? w - 30 * ts - 2 : Math.max(0, Math.min(w - 30 * ts, xOfHz(t.f) - 15 * ts)),
            width: 30 * ts,
            textAlign: t.align,
            color: '#c8ccd4',
          },
        ]}
      >
        {t.label}
      </OText>
    ))}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Module 5 — Rate comparator: two sources vibrating at different RATES.
// Same conceptual-model rules as everything above (slowed, badged by the host).

export function RateComparatorView({
  phaseA,
  phaseB,
  width,
  height = 132,
  amp = 0.8,
  active = 'none',
}: {
  /** Phase clocks (usePhaseClock) — continuous through pair switches. */
  phaseA: SharedValue<number>;
  phaseB: SharedValue<number>;
  width: number;
  height?: number;
  amp?: number;
  /** Which side is currently SOUNDING ('a' | 'b' | 'none') — highlighted. */
  active?: 'a' | 'b' | 'none';
}) {
  // Parity pass (owner 2026-09-26): the dials, pistons, particles and margins
  // are pixel constants, so the scene is laid out at its glass size and painted
  // through a Group scaled by the stage text scale — the whole picture doubles.
  const ts = useStageTextScale();
  const w = width / ts;
  const h = height / ts;
  const colW = (w - 14) / 2;

  // One column's rest grid (shared by both sides; mirrored by x offset).
  const COLS = 12;
  const ROWS = 4;
  const grid = useMemo(() => {
    const xs: number[] = [];
    const ys: number[] = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        xs.push(26 + ((c + 0.5) / COLS) * (colW - 56) + (hashJs(r * COLS + c) - 0.5) * 5);
        ys.push(34 + ((r + 0.5) / ROWS) * (h - 48) + (hashJs(r * COLS + c + 500) - 0.5) * 6);
      }
    }
    return { xs, ys };
  }, [colW, h]);
  const gxs = grid.xs;
  const gys = grid.ys;

  // Per-side paths: piston+orbit-hand (stroke) and particles+orbit-dot (fill).
  const makeSide = (phase: SharedValue<number>, x0: number) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const fill = useDerivedValue(() => {
      const ph = phase.value;
      const lambda = colW / 1.7;
      const k = (2 * Math.PI) / lambda;
      const p = Skia.PathBuilder.Make();
      for (let i = 0; i < gxs.length; i++) {
        const dx = amp * 6 * Math.sin(ph - k * gxs[i]);
        p.addCircle(x0 + gxs[i] + dx, gys[i], 2);
      }
      // Orbit dot — ONE revolution per cycle (count laps = count cycles).
      const ocx = x0 + colW - 22;
      const ocy = 17;
      p.addCircle(ocx + 10 * Math.cos(ph - Math.PI / 2), ocy + 10 * Math.sin(ph - Math.PI / 2), 3);
      return p.build();
    }, [phase, x0, gxs, gys, amp, colW]);
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const stroke = useDerivedValue(() => {
      const ph = phase.value;
      const p = Skia.PathBuilder.Make();
      // Piston (the source): a vertical bar oscillating along the travel axis.
      const px = x0 + 12 + amp * 7 * Math.sin(ph);
      p.moveTo(px, 34);
      p.lineTo(px, h - 14);
      return p.build();
    }, [phase, x0, amp, h]);
    return { fill, stroke };
  };

  const a = makeSide(phaseA, 0);
  const b = makeSide(phaseB, colW + 14);

  // Static chrome, styled: divider, the two orbit dials, and a 12-o'clock lap
  // tick on each dial (one lap = one cycle — the tick marks the lap start).
  const chrome = useMemo(() => {
    const divider = Skia.PathBuilder.Make();
    divider.moveTo(colW + 7, 8);
    divider.lineTo(colW + 7, h - 8);
    const rings = Skia.PathBuilder.Make();
    rings.addCircle(colW - 22, 17, 10);
    rings.addCircle(colW + 14 + colW - 22, 17, 10);
    const lapTicks = Skia.PathBuilder.Make();
    for (const ocx of [colW - 22, colW + 14 + colW - 22]) {
      lapTicks.moveTo(ocx, 3.5);
      lapTicks.lineTo(ocx, 9);
    }
    return { divider: divider.build(), rings: rings.build(), lapTicks: lapTicks.build() };
  }, [colW, h]);

  return (
    <Canvas style={{ width, height, backgroundColor: BG }}>
      <Group transform={[{ scale: ts }]}>
      <Path path={chrome.divider} color={GRID} style="stroke" strokeWidth={1.4} />
      <Path path={chrome.rings} color="#3a3a42" style="stroke" strokeWidth={1.6} />
      <Path path={chrome.lapTicks} color={WAVE} style="stroke" strokeWidth={1.6} opacity={0.7} />
      {/* Pistons (the sources): capsule rods — soft glow + metal-sheen core.
          Position law identical; only the rendering is richer. */}
      <Path
        path={a.stroke}
        color={active === 'a' ? ACCENT_GREEN : CONE}
        style="stroke"
        strokeWidth={9}
        strokeCap="round"
        opacity={active === 'a' ? 0.4 : 0.1}
      >
        <BlurMask blur={5} style="normal" />
      </Path>
      <Path
        path={a.stroke}
        style="stroke"
        strokeWidth={5.5}
        strokeCap="round"
        color={active === 'a' ? ACCENT_GREEN : undefined}
      >
        {active === 'a' ? null : (
          <LinearGradient start={vec(0, 34)} end={vec(0, h - 14)} colors={[METAL_HI, METAL_MID, METAL_LO]} />
        )}
      </Path>
      <Path
        path={b.stroke}
        color={active === 'b' ? ACCENT_GREEN : CONE}
        style="stroke"
        strokeWidth={9}
        strokeCap="round"
        opacity={active === 'b' ? 0.4 : 0.1}
      >
        <BlurMask blur={5} style="normal" />
      </Path>
      <Path
        path={b.stroke}
        style="stroke"
        strokeWidth={5.5}
        strokeCap="round"
        color={active === 'b' ? ACCENT_GREEN : undefined}
      >
        {active === 'b' ? null : (
          <LinearGradient start={vec(0, 34)} end={vec(0, h - 14)} colors={[METAL_HI, METAL_MID, METAL_LO]} />
        )}
      </Path>
      {/* Particles + orbit dots: soft halo layer + crisp cores. */}
      <Path path={a.fill} color={active === 'a' ? '#eef2ee' : PARTICLE} opacity={0.35}>
        <BlurMask blur={4} style="normal" />
      </Path>
      <Path path={a.fill} color={active === 'a' ? '#eef2ee' : PARTICLE} />
      <Path path={b.fill} color={active === 'b' ? '#eef2ee' : PARTICLE} opacity={0.35}>
        <BlurMask blur={4} style="normal" />
      </Path>
      <Path path={b.fill} color={active === 'b' ? '#eef2ee' : PARTICLE} />
      <Vignette w={w} h={h} />
      </Group>
    </Canvas>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Module 6 — Wavelength ruler: the wave laid across a real room (7 m), with a
// λ bracket whose drawn length IS 343/f mapped onto the room scale.

export const RULER_ROOM_M = 7;

export function WavelengthRulerView({
  phase,
  width,
  height = 158,
  freqHz,
  amp = 0.85,
}: {
  /** Phase clock (usePhaseClock) — continuous while the slider drags. */
  phase: SharedValue<number>;
  width: number;
  height?: number;
  freqHz: number;
  amp?: number;
}) {
  // Parity pass (owner 2026-09-26): laid out at the glass size and painted
  // through a Group scaled by the stage text scale, so the molecules, the
  // tracers, the metre ticks, the λ bracket and the person all double with the
  // room. Every path below is in these (glass) units; overlay labels multiply
  // their positions by `ts` to land on the scaled picture.
  const ts = useStageTextScale();
  const w = width / ts;
  const h = height / ts;
  const floorY = h - 18;
  const lambdaM = 343 / Math.max(20, freqHz);
  const lambdaPx = (lambdaM / RULER_ROOM_M) * w;
  // Dense particle field — compression bands are the star.
  const COLS = 38;
  const ROWS = 6;
  const grid = useMemo(() => {
    const xs: number[] = [];
    const ys: number[] = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        xs.push(((c + 0.5) / COLS) * w + (hashJs(r * COLS + c + 77) - 0.5) * (w / COLS) * 0.5);
        ys.push(10 + ((r + 0.5) / ROWS) * (floorY - 46) + (hashJs(r * COLS + c + 901) - 0.5) * 7);
      }
    }
    return { xs, ys };
  }, [w, floorY]);
  const gxs = grid.xs;
  const gys = grid.ys;
  // Displacement capped so tight lambdas never collapse into solid bands.
  const disp = Math.min(9, lambdaPx / 7);

  // TRACERS (owner 2026-10-16 — replaces the star glints): two molecules near
  // the middle of the room on two rows, placed with the wavelength the module
  // opened at so dragging FREQ never moves a tick. Bracket = the real swing.
  const pickLambda = useHeldUntil(gxs, lambdaPx);
  const tracers = useMemo(() => {
    const rowY = (r: number) => 10 + ((r + 0.5) / ROWS) * (floorY - 46);
    return pickTracers(
      gxs,
      gys,
      [
        { x: w * 0.38, y: rowY(2) },
        { x: w * 0.62, y: rowY(3) },
      ],
      Math.max(10, pickLambda),
      0,
      w * 0.08,
      w * 0.85, // clear of the person standing at the 7 m end
    );
  }, [gxs, gys, w, floorY, pickLambda]);
  const skipA = tracers[0]?.idx ?? -1;
  const skipB = tracers[1]?.idx ?? -1;
  const trIdx = useMemo(() => tracers.map((tr) => tr.idx), [tracers]);
  const trX = useMemo(() => tracers.map((tr) => tr.x), [tracers]);
  const trY = useMemo(() => tracers.map((tr) => tr.y), [tracers]);
  const marks = useMemo(() => tracerMarks(tracers, airSwing('wave', amp, disp), 1), [tracers, amp, disp]);

  // The phase clock IS ωt here, so `airDx` with ω = 1, t = φ is this view's
  // law ξ = A·D·sin(φ − kx) — one function for the field and its tracers.
  const dots = useDerivedValue(() => {
    const ph = phase.value;
    // TRUE lambda — the drawn band spacing must equal the bracket (the badge
    // promises "horizontal scale is real"). The tiny floor only guards math
    // pathology; it never engages within the module's 55–880 Hz range.
    const k = (2 * Math.PI) / Math.max(10, lambdaPx);
    const p = Skia.PathBuilder.Make();
    for (let i = 0; i < gxs.length; i++) {
      if (i === skipA || i === skipB) continue; // drawn as a tracer instead
      p.addCircle(gxs[i] + airDx('wave', amp, disp, 1, k, ph, gxs[i], 0, i), gys[i], 1.9);
    }
    return p.build();
  }, [phase, lambdaPx, gxs, gys, amp, disp, skipA, skipB]);
  const tracerDots = useDerivedValue(() => {
    const ph = phase.value;
    const k = (2 * Math.PI) / Math.max(10, lambdaPx);
    const p = Skia.PathBuilder.Make();
    for (let j = 0; j < trX.length; j++) {
      p.addCircle(trX[j] + airDx('wave', amp, disp, 1, k, ph, trX[j], 0, trIdx[j]), trY[j], 2.6);
    }
    return p.build();
  }, [phase, lambdaPx, trX, trY, trIdx, amp, disp]);

  // Compression-zone tint bands — pressure crests (cos(φ − kx) = 1) at the
  // TRUE drawn λ (same k guard as the dots), so the warm bands ride exactly
  // with the particle bunching. One thick blurred stroke per crest.
  const bandW = Math.max(10, lambdaPx) * 0.34;
  const bands = useDerivedValue(() => {
    const ph = phase.value;
    const lam = Math.max(10, lambdaPx);
    const k = (2 * Math.PI) / lam;
    const p = Skia.PathBuilder.Make();
    const x0 = (((ph / k) % lam) + lam) % lam;
    for (let x = x0 - lam; x < w + lam; x += lam) {
      p.moveTo(x, 4);
      p.lineTo(x, floorY - 34);
    }
    return p.build();
  }, [phase, lambdaPx, w, floorY]);

  // λ bracket (static per freq): measures ONE wavelength of spacing — the
  // moving bands flow through it.
  const bracket = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    const y = floorY - 22;
    const x0 = 8;
    const x1 = Math.min(w - 8, x0 + lambdaPx);
    p.moveTo(x0, y - 5);
    p.lineTo(x0, y + 5);
    p.moveTo(x0, y);
    p.lineTo(x1, y);
    p.moveTo(x1, y - 5);
    p.lineTo(x1, y + 5);
    return p.build();
  }, [w, floorY, lambdaPx]);

  // 1 m ticks (static; the floor itself is a gradient strip below).
  const room = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (let m = 0; m <= RULER_ROOM_M; m++) {
      const x = (m / RULER_ROOM_M) * w;
      p.moveTo(x, floorY);
      p.lineTo(x, floorY + (m % 2 === 0 ? 8 : 5));
    }
    return p.build();
  }, [w, floorY]);

  // Human scale figure (figure polish 2026-10-10 — it was a line-art stick
  // body at half scale): the shared standing FIGURE (shirt, trousers, shoes,
  // real hands, the figure's own skin-silhouette head) at the RULER's true
  // scale — w px per 7 m, so an adult of 1.75 m stands 1/4 of the room
  // tall — feet on the floor at the 7 m end; capped only if the stage is too
  // short to hold a true-size adult.
  const personPx = Math.min(w / (RULER_ROOM_M * 1000), (floorY - 4) / STANDING_H_MM);
  // Standing ~ 45 cm in from the end wall so the whole figure (shoulders and
  // arms ≈ ± 25 cm) shows inside the frame (owner 2026-10-10).
  const personX = w - 6 - 450 * personPx;

  const bracketMidX = (8 + Math.min(w - 8, 8 + lambdaPx)) / 2;
  return (
    <View style={{ width, height }}>
      <Canvas style={{ position: 'absolute', width, height, backgroundColor: BG }}>
        <Group transform={[{ scale: ts }]}>
        {/* Warm compression bands riding with the particle bunching. */}
        <Path path={bands} color={WARM_BAND} style="stroke" strokeWidth={bandW} opacity={0.12}>
          <BlurMask blur={Math.min(9, bandW * 0.8)} style="normal" />
        </Path>
        {/* Particles: soft halo layer + crisp cores. */}
        <Path path={dots} color={PARTICLE} opacity={0.35}>
          <BlurMask blur={3.5} style="normal" />
        </Path>
        <Path path={dots} color={PARTICLE} />
        {/* TRACERS (owner 2026-10-16): fixed rest tick + faint ↔ swing
            bracket, then the coloured molecule on top. */}
        <Path path={marks.brackets} color={TRACER_MARK_COLOR} style="stroke" strokeWidth={1.1} strokeCap="round" strokeJoin="round" opacity={0.6} />
        <Path path={marks.ticks} color={TRACER_MARK_COLOR} style="stroke" strokeWidth={1.6} strokeCap="round" opacity={0.95} />
        <Path path={tracerDots} color={TRACER_COLOR} opacity={0.5}>
          <BlurMask blur={3.5} style="normal" />
        </Path>
        <Path path={tracerDots} color={TRACER_COLOR} />
        {/* Floor: gradient ground strip + edge line (house Floor idiom). */}
        <RoundedRect x={0} y={floorY} width={w} height={h - floorY} r={0}>
          <LinearGradient start={vec(0, floorY)} end={vec(0, h)} colors={['#17181d', '#0d0d10']} />
        </RoundedRect>
        <SkLine p1={{ x: 0, y: floorY }} p2={{ x: w, y: floorY }} color="#2a2b32" strokeWidth={1.2} />
        <Path path={room} color="#46474f" style="stroke" strokeWidth={1.6} />
        {/* λ bracket — glowing amber measure (still EXACTLY 343/f, to scale). */}
        <GlowStroke path={bracket} color={WAVE} width={2.2} />
        <PersonStandingFrontAt cx={personX} floorY={floorY} pxPerMm={personPx} who={castFor('foundations.person')} heightMm={STANDING_H_MM} />
        <Vignette w={w} h={h} />
        </Group>
      </Canvas>
      {/* Mono tick labels (house RNText-overlay idiom) — glass positions × ts. */}
      <OText style={[tickText, { left: 2 * ts, top: (floorY + 9) * ts }]}>0</OText>
      <OText style={[tickText, { left: (w - 26) * ts, top: (floorY + 9) * ts, width: 24 * ts, textAlign: 'right' as const }]}>7 m</OText>
      {/* λ sits just above its bracket (bracket y = floorY − 22) whatever the text scale. */}
      <OText style={[tickText, { left: Math.max(10, Math.min(w - 16, bracketMidX - 3)) * ts, top: (floorY - 38) * ts, color: WAVE }]}>
        λ
      </OText>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Module 7 — ONE WAVE, TWO QUESTIONS (redesign, owner-approved 2026-08-27).
// THE ROOM (top): a camera flash — pressure at EVERY point at one instant,
// ruler in meters. THE MIC'S OUTPUT (bottom): pressure at the mic ONLY, drawn
// over time into a real XLR MIC INPUT on the NOW line, ruler in milliseconds.
// A drawn cable connects the ringed mic in the room to the scope's input —
// measurement provenance is explicit, nothing left to the imagination.
// PHYSICS (exact): the PROBE walks DOWNSTREAM — what the mic drew τ ms ago now
// sits 343·τ m PAST it, so room(MICX+off) ≡ scope(NOWX−off) at every offset.

const DD_CYC = 2.2; // cycles across each window (identical → matched px scales)
const DD_H = 100; // per-panel canvas height
const DD_CON = 26; // cable-connector strip height

/** FrostCorner — an ice-crystal cluster for one display corner while FROZEN:
 *  sharp gradient shards creeping in from the corner, a tiny six-arm crystal,
 *  and specks. Drawn for the TOP-LEFT corner; the other three are rotations. */
function FrostCorner({ s = 1 }: { s?: number }) {
  const S = 40 * s;
  const shards = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    // main diagonal shard + two edge shards, all rooted at the corner
    p.moveTo(0, 0);
    p.lineTo(24, 7);
    p.lineTo(9, 11);
    p.close();
    p.moveTo(0, 0);
    p.lineTo(7, 24);
    p.lineTo(11, 9);
    p.close();
    p.moveTo(0, 0);
    p.lineTo(17, 17);
    p.lineTo(6, 6);
    p.close();
    return p.build();
  }, []);
  const flake = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    const cx = 22;
    const cy = 22;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3 + Math.PI / 6;
      p.moveTo(cx - 5 * Math.cos(a), cy - 5 * Math.sin(a));
      p.lineTo(cx + 5 * Math.cos(a), cy + 5 * Math.sin(a));
    }
    return p.build();
  }, []);
  return (
    <Canvas style={{ width: S, height: S }}>
      <Group transform={[{ scale: s }]}>
      <Path path={shards}>
        <LinearGradient start={vec(0, 0)} end={vec(26, 26)} colors={['#eaf6ff', '#9fd8ff', 'rgba(127,212,255,0)']} />
      </Path>
      <Path path={shards} color="#ffffff" style="stroke" strokeWidth={0.7} opacity={0.5} />
      <Path path={flake} color="#cfeaff" style="stroke" strokeWidth={1} opacity={0.55} strokeCap="round" />
      <Circle cx={28} cy={5} r={1.2} color="#cfeaff" opacity={0.7} />
      <Circle cx={5} cy={28} r={1.2} color="#cfeaff" opacity={0.7} />
      <Circle cx={13} cy={13} r={0.9} color="#ffffff" opacity={0.6} />
      </Group>
    </Canvas>
  );
}

/** The wavy line itself — shown INSIDE the predict-first cover so the question
 *  is self-explanatory (the learner has seen this shape all course; no "DAW"
 *  or "axis" vocabulary needed to answer). Static, styled to house standards. */
export function WavyLineView({ width, height = 54 }: { width: number; height?: number }) {
  const w = width;
  const h = height;
  const trace = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    const mid = h / 2;
    const a = h * 0.36;
    const N = 80;
    for (let i = 0; i <= N; i++) {
      const x = 4 + (i / N) * (w - 8);
      // A little musical irregularity so it reads as a recording, not a test tone.
      const t = (i / N) * Math.PI * 2 * 2.6;
      const y = mid - a * (0.72 * Math.sin(t) + 0.28 * Math.sin(2.7 * t + 0.9));
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [w, h]);
  return (
    <Canvas style={{ width: w, height: h }}>
      <SkLine p1={{ x: 4, y: h / 2 }} p2={{ x: w - 4, y: h / 2 }} color={ZERO_REF} strokeWidth={1} />
      <GlowStroke path={trace} color={WAVE} width={2.2} />
    </Canvas>
  );
}

export function DualDomainView({
  width,
  visHz,
  realHz,
  cursor,
  running,
  frozen = false,
  scale = 1,
  showRoom = true,
}: {
  width: number;
  visHz: number;
  /** REAL frequency (Hz) — the honest numbers on the rulers and the chip. */
  realHz: number;
  /** 0..1 — the PROBE: how far back (in time / down the room) to read. */
  cursor: number;
  running: boolean;
  /** FREEZE engaged: fires the camera-FLASH animation, then keeps a cyan
   *  frozen border on the display until released (owner 2026-08-27). */
  frozen?: boolean;
  /** Vector scale (FitStage, legibility pass 2026-09-25): the panels are
   *  laid out at width ÷ scale and painted through a Skia Group scaled by
   *  it, so FULL SCREEN zooms the drawing crisply; overlay labels move with it. */
  scale?: number;
  /** false = THE MIC'S OUTPUT alone (the recording view), before the learner
   *  taps for the room (owner 2026-11-15, "build waves 1 thru 3", D62 item
   *  FO-01: the answer shows in two steps). The physics is unchanged. */
  showRoom?: boolean;
}) {
  // Phase clock: continuous through the 110/220 chip switches.
  const phase = usePhaseClock(running, visHz);
  const k = scale;
  const ts = useStageTextScale();
  const w = width / k; // internal layout width — every path below is in these units

  // Camera flash on freeze — the room panel IS "a camera flash", so engaging
  // FREEZE literally takes the photo: white pop that decays fast.
  const flash = useSharedValue(0);
  useEffect(() => {
    if (frozen) flash.value = withSequence(withTiming(0.85, { duration: 30 }), withTiming(0, { duration: 230 }));
  }, [frozen, flash]);
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));

  // Geometry (owner 2026-08-27): SPEAKER at the right firing LEFT, the mic
  // just downstream — and the scope's NOW line at the SAME x as the mic, so
  // the room's mic stands directly ABOVE its own input: the cable drops
  // straight down and the PROBE is ONE vertical line through both graphs
  // (probe x is IDENTICAL in room and scope — exact physics, not styling).
  // Mic well downstream of the speaker so the INCOMING stretch is visible —
  // that stretch is literally the scope's FUTURE (aligned below as the ghost
  // trace right of NOW). Owner 2026-08-27.
  const MICX = w - 96;
  const NOWX = MICX;
  const PPX = (2 * Math.PI * DD_CYC) / w; // phase per px (same in both windows)
  const maxOff = MICX - 8; // probe stays ≥ 8 px in (both traces start at x ≤ 6)
  // Same mapping as M7's PROBE lane readout (cursor 0.69 = exactly one period
  // back), so the dock and both graphs print the same ms/m at any stage width.
  // One period = w / DD_CYC px; the end of the lane is 1.449 periods = 0.659·w,
  // under w − 104 for every w ≥ 305, so it never clamps (FitStage keeps w ≥ 320).
  const off = Math.min(maxOff, (cursor / 0.69) * (w / DD_CYC));
  const probeX = MICX - off; // same spot, same x, both graphs

  // Honest numbers (REAL Hz, never the slowed visual clock).
  const windowMs = (DD_CYC / realHz) * 1000;
  const tMs = off * (windowMs / w);
  const dM = (343 * tMs) / 1000;
  const pxPerM = w / ((343 * windowMs) / 1000);

  const roomMid = 46;
  const roomAmp = 26;
  const scopeMid = 46;
  const scopeAmp = 27;

  // ── THE ROOM: p(x) = cos(ph + k·(x − MICX)) — traveling LEFT, away from
  // the right-hand speaker. With NOWX = MICX the scope below draws the SAME
  // function: both traces move the SAME direction at the SAME speed, in
  // lockstep (owner 2026-08-27 — opposite motion was the confusion).
  const roomTrace = useDerivedValue(() => {
    const ph = phase.value;
    const p = Skia.PathBuilder.Make();
    const N = 96;
    for (let i = 0; i <= N; i++) {
      const x = 6 + (i / N) * (w - 36);
      const y = roomMid - roomAmp * Math.cos(ph + PPX * (x - MICX));
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [phase, w]);
  // Compression banding — bars fatten where the air is squeezed right now.
  const roomBands = useDerivedValue(() => {
    const ph = phase.value;
    const p = Skia.PathBuilder.Make();
    for (let x = 8; x < w - 30; x += 8) {
      const c = Math.max(0, Math.cos(ph + PPX * (x - MICX)));
      const hw = 0.8 + 2.6 * c;
      p.addRect(Skia.XYWHRect(x - hw, 14, hw * 2, 60));
    }
    return p.build();
  }, [phase, w]);
  const roomProbeDot = useDerivedValue(() => {
    const ph = phase.value;
    const p = Skia.PathBuilder.Make();
    p.addCircle(probeX, roomMid - roomAmp * Math.cos(ph - PPX * off), 4.5);
    return p.build();
  }, [phase, probeX, off]);

  // ── THE MIC'S OUTPUT: r(τ ago) — the SAME mic's history, NOW at NOWX. ──
  const scopeTrace = useDerivedValue(() => {
    const ph = phase.value;
    const p = Skia.PathBuilder.Make();
    const N = 96;
    for (let i = 0; i <= N; i++) {
      const x = 4 + (i / N) * (NOWX - 4);
      const y = scopeMid - scopeAmp * Math.cos(ph - PPX * (NOWX - x));
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [phase, w]);
  const scopePen = useDerivedValue(() => {
    const ph = phase.value;
    const p = Skia.PathBuilder.Make();
    p.addCircle(NOWX, scopeMid - scopeAmp * Math.cos(ph), 4.5);
    return p.build();
  }, [phase, w]);
  const scopeProbeDot = useDerivedValue(() => {
    const ph = phase.value;
    const p = Skia.PathBuilder.Make();
    p.addCircle(probeX, scopeMid - scopeAmp * Math.cos(ph - PPX * off), 4.5);
    return p.build();
  }, [phase, probeX, off]);
  // NOTHING right of NOW (owner 2026-08-28): the future hasn't been recorded —
  // the scope stays empty past the playhead.

  // ONE probe line, reused by both panels (same x!) + its strip segment.
  const probeLine = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(probeX, 10);
    p.lineTo(probeX, 78);
    return p.build();
  }, [probeX]);
  const probeStripLine = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(probeX, 0);
    p.lineTo(probeX, DD_CON);
    return p.build();
  }, [probeX]);

  // ── Illustrated hardware (icon-quality rule — never stick glyphs). ──
  const micMesh = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    const gr = 8.4;
    for (const t of [-0.55, 0, 0.55]) {
      const hw = gr * Math.sqrt(1 - t * t);
      p.addOval(Skia.XYWHRect(MICX - hw, 25 + gr * t - 1.4, hw * 2, 2.8), false, 1);
    }
    for (const t of [-0.5, 0.5]) {
      const hh = gr * Math.sqrt(1 - t * t);
      p.addOval(Skia.XYWHRect(MICX + gr * t - 1.4, 25 - hh, 2.8, hh * 2), false, 1);
    }
    return p.build();
  }, [MICX]);
  const micBody = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(MICX - 6, 36);
    p.lineTo(MICX + 6, 36);
    p.lineTo(MICX + 4, 57);
    p.lineTo(MICX - 4, 57);
    p.close();
    return p.build();
  }, [MICX]);
  const micStand = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(MICX, 71);
    p.lineTo(MICX - 8, 79);
    p.moveTo(MICX, 71);
    p.lineTo(MICX + 8, 79);
    p.moveTo(MICX, 71);
    p.lineTo(MICX, 79);
    return p.build();
  }, [MICX]);
  const micRing = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.addCircle(MICX, 27, 13.5);
    return p.build();
  }, [MICX]);
  // The mic's cable — drops STRAIGHT down into the scope's MIC INPUT
  // (mic and input share the same x — that alignment IS the lesson).
  const cablePath = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(MICX, 0);
    p.lineTo(NOWX, DD_CON);
    return p.build();
  }, [MICX, NOWX]);

  // DAW-style playhead cap riding the ruler at NOW.
  const playheadCap = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(NOWX - 5, 86);
    p.lineTo(NOWX + 5, 86);
    p.lineTo(NOWX, 77);
    p.close();
    return p.build();
  }, [NOWX]);

  // Rulers — ALIGNED tick-for-tick (owner 2026-08-27: "same width, different
  // amounts" read as a contradiction). Every room tick has a scope tick at the
  // SAME x with its d = c·t equivalent: 1 m sits directly above 2.9 ms — the
  // matched widths are now visibly THE LESSON, not a coincidence.
  const roomTicks = useMemo(() => {
    const out: { x: number; label: string }[] = [];
    for (let m = 0; MICX - m * pxPerM > 8; m++) out.push({ x: MICX - m * pxPerM, label: `${m} m` });
    return out;
  }, [MICX, pxPerM, w]);
  const scopeTicks = useMemo(() => {
    const out: { x: number; label: string }[] = [];
    for (let m = 1; MICX - m * pxPerM > 8; m++)
      out.push({ x: MICX - m * pxPerM, label: `${((m * 1000) / 343).toFixed(1)} ms` });
    return out;
  }, [MICX, pxPerM]);
  const roomRuler = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(6, 80);
    p.lineTo(w - 6, 80);
    for (const t of roomTicks) {
      p.moveTo(t.x, 77);
      p.lineTo(t.x, 83);
    }
    return p.build();
  }, [roomTicks, w]);
  const scopeRuler = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(6, 80);
    p.lineTo(w - 6, 80);
    for (const t of scopeTicks) {
      p.moveTo(t.x, 77);
      p.lineTo(t.x, 83);
    }
    p.moveTo(NOWX, 77);
    p.lineTo(NOWX, 83);
    return p.build();
  }, [scopeTicks, NOWX, w]);
  const scopeGrid = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (const t of scopeTicks) {
      p.moveTo(t.x, 10);
      p.lineTo(t.x, 76);
    }
    return p.build();
  }, [scopeTicks]);

  return (
    <View style={{ gap: 3 * k }}>
      {showRoom ? (
      <>
      <View style={ddStyles.labelRow}>
        <OText style={twStyles.winLabel}>THE ROOM — CAMERA FLASH</OText>
        <OText style={[ddStyles.measured, { color: '#7fd4ff' }]}>MEASURED: every point · one instant</OText>
      </View>
      <View style={{ width, height: DD_H * k }}>
        <Canvas style={{ width, height: DD_H * k, backgroundColor: BG }}>
          <Group transform={[{ scale: k }]}>
          <Path path={roomBands} color="#7fd4ff" opacity={0.1} />
          {/* the SAME aligned grid as the scope — matched widths are the lesson */}
          <Path path={scopeGrid} color="#1c1c22" style="stroke" strokeWidth={1} />
          <SkLine p1={{ x: 6, y: roomMid }} p2={{ x: w - 30, y: roomMid }} color={ZERO_REF} strokeWidth={1.1} />
          <GlowStroke path={roomTrace} color={WAVE} width={2.2} />
          {/* camera — this panel is a PHOTO of the whole room */}
          <RoundedRect x={8} y={6} width={22} height={13} r={2.5}>
            <LinearGradient start={vec(0, 6)} end={vec(0, 19)} colors={['#4a4f56', '#2b2f35', '#17191d']} />
          </RoundedRect>
          <RoundedRect x={11} y={3.4} width={6} height={3.4} r={1} color="#33373d" />
          <RoundedRect x={9.6} y={8} width={2.6} height={9} r={1} color="#1b1e23" />
          <Circle cx={19.6} cy={12.5} r={5} color="#101317" />
          <Circle cx={19.6} cy={12.5} r={5} style="stroke" strokeWidth={1} color="#585e66" />
          <Circle cx={19.6} cy={12.5} r={3.6}>
            <RadialGradient c={vec(18.4, 11.2)} r={6} colors={['#9fc4e8', '#2e4a66', '#0d151d']} />
          </Circle>
          <Circle cx={18.4} cy={11.2} r={1} color="#dceafc" opacity={0.9} />
          <RoundedRect x={25} y={4.2} width={3.4} height={2} r={0.7} color="#6d747c" />
          {/* studio monitor — the source, at the RIGHT, firing left into the room */}
          <RoundedRect x={w - 27} y={21} width={24} height={44} r={3}>
            <LinearGradient start={vec(w - 27, 0)} end={vec(w - 3, 0)} colors={['#101215', '#26282d', '#3a3d42']} />
          </RoundedRect>
          <RoundedRect x={w - 25.4} y={22.6} width={20.8} height={40.8} r={2} style="stroke" strokeWidth={0.7} color="#4a4f56" opacity={0.7} />
          <Circle cx={w - 15} cy={51} r={8.6} color="#0c0e11" />
          <Circle cx={w - 15} cy={51} r={7.6}>
            <RadialGradient c={vec(w - 17.4, 48.6)} r={11} colors={['#8f969e', '#4b5057', '#1c1f23', '#0a0c0f']} />
          </Circle>
          <Circle cx={w - 15} cy={51} r={2.9} color="#171b20" />
          <Circle cx={w - 16.1} cy={49.8} r={0.9} color="#dfe5ea" opacity={0.6} />
          <Circle cx={w - 15} cy={30} r={4.4} color="#0c0e11" />
          <Circle cx={w - 15} cy={30} r={3.6}>
            <RadialGradient c={vec(w - 16.2, 28.8)} r={5.4} colors={['#8f969e', '#4b5057', '#0f1114']} />
          </Circle>
          <Circle cx={w - 16.1} cy={28.9} r={0.8} color="#dfe5ea" opacity={0.7} />
          {/* THE mic — mesh grille ball + tapered body + stand, ringed amber */}
          <Circle cx={MICX} cy={27} r={15} color={ACCENT_GREEN} opacity={0.08}>
            <BlurMask blur={8} style="normal" />
          </Circle>
          <Circle cx={MICX} cy={25} r={9}>
            <RadialGradient c={vec(MICX - 3.4, 21.6)} r={15} colors={['#dde0e7', '#8a8c94', '#33343c']} />
          </Circle>
          <Path path={micMesh} color="#101116" style="stroke" strokeWidth={0.7} opacity={0.55} />
          <Circle cx={MICX - 3.1} cy={21.5} r={2.2} color="#ffffff" opacity={0.4}>
            <BlurMask blur={2.2} style="normal" />
          </Circle>
          <RoundedRect x={MICX - 6.5} y={33.6} width={13} height={2.6} r={1} color="#1e2126" />
          <Path path={micBody}>
            <LinearGradient start={vec(MICX - 6, 0)} end={vec(MICX + 6, 0)} colors={[METAL_HI, METAL_MID, METAL_LO]} />
          </Path>
          <SkLine p1={{ x: MICX - 3.4, y: 37.5 }} p2={{ x: MICX - 4.1, y: 55.5 }} color="#ffffff" strokeWidth={1} opacity={0.4} />
          <Circle cx={MICX} cy={52} r={1.1} color={WAVE} />
          <RoundedRect x={MICX - 1} y={57} width={2} height={14} r={1} color="#3a3f45" />
          <Path path={micStand} color="#3a3f45" style="stroke" strokeWidth={2} strokeCap="round" />
          <Path path={micRing} color={WAVE} style="stroke" strokeWidth={1.4}>
            <DashPathEffect intervals={[4, 3]} />
          </Path>
          {/* probe */}
          <Path path={probeLine} color={ACCENT_GREEN} style="stroke" strokeWidth={3} opacity={0.16}>
            <BlurMask blur={3} style="normal" />
          </Path>
          <Path path={probeLine} color={ACCENT_GREEN} style="stroke" strokeWidth={1.1} opacity={0.6}>
            <DashPathEffect intervals={[4, 4]} />
          </Path>
          <Path path={roomRuler} color={AXIS_TEXT} style="stroke" strokeWidth={1} opacity={0.7} />
          <Path path={roomProbeDot} color={ACCENT_GREEN} opacity={0.4}>
            <BlurMask blur={5} style="normal" />
          </Path>
          <Path path={roomProbeDot} color={ACCENT_GREEN} />
          </Group>
        </Canvas>
        {roomTicks.map((t) => (
          <OText key={t.label} style={[ddStyles.tick, { left: t.x * k - 17 * ts, top: 84 * k, width: 34 * ts }]}>{t.label}</OText>
        ))}
        <OText style={[ddStyles.micTag, { right: (w - MICX) * k + 8 * ts, top: 2 * k }]} numberOfLines={1}>
          THE MIC — one point
        </OText>
        {/* region names — what each stretch of wave IS (owner 2026-08-27) */}
        <OText style={[ddStyles.zoneTag, { left: MICX * k + 8 * ts, top: 3 * k, paddingHorizontal: 3 * ts, color: '#7fd4ff' }]}>INCOMING</OText>
        <OText style={[ddStyles.zoneTag, { left: 8 * ts, top: 66 * k, paddingHorizontal: 3 * ts }]}>← ALREADY PASSED</OText>
        {/* the PROBE's WHERE readout — fixed home, always legible, green like
            the line it describes (learner feedback 2026-08-27). The box's
            padding, corner and border ride `ts` (parity pass 2026-09-26). */}
        <View style={[ddStyles.probeTag, { left: 4 * ts, top: 22 * k, paddingVertical: 2 * ts, paddingHorizontal: 6 * ts, borderRadius: 4 * ts, borderWidth: ts }]}>
          <OText style={ddStyles.probeTagTxt}>{`● PROBE — ${dM.toFixed(2)} m past the mic`}</OText>
        </View>
      </View>
      {/* the cable, with the SAME-SPOT tag riding it like a cable label — and
          the probe line passing straight through: one spot, one vertical */}
      <View style={{ width, height: DD_CON * k }}>
        <Canvas style={{ width, height: DD_CON * k }}>
          <Group transform={[{ scale: k }]}>
          <Path path={cablePath} color="#000000" style="stroke" strokeWidth={4} opacity={0.5} />
          <Path path={cablePath} color="#a6a6ad" style="stroke" strokeWidth={2.2} />
          <Path path={probeStripLine} color={ACCENT_GREEN} style="stroke" strokeWidth={1.1} opacity={0.5}>
            <DashPathEffect intervals={[4, 4]} />
          </Path>
          </Group>
        </Canvas>
        <View style={[ddStyles.chipWrap, { top: 3 * k }]} pointerEvents="none">
          <View style={[ddStyles.chip, { paddingVertical: 2.5 * ts, paddingHorizontal: 10 * ts, borderWidth: ts }]}>
            <OText style={ddStyles.chipTxt}>{`SAME SPOT: ${tMs.toFixed(1)} ms ago = ${dM.toFixed(2)} m past`}</OText>
          </View>
        </View>
      </View>
      </>
      ) : null}
      <View style={ddStyles.labelRow}>
        <OText style={twStyles.winLabel}>THE MIC&#8217;S OUTPUT</OText>
        <OText style={[ddStyles.measured, { color: WAVE }]}>MEASURED: at the mic only · over time</OText>
      </View>
      <View style={{ width, height: DD_H * k }}>
        <Canvas style={{ width, height: DD_H * k, backgroundColor: BG }}>
          <Group transform={[{ scale: k }]}>
          <Path path={scopeGrid} color="#1c1c22" style="stroke" strokeWidth={1} />
          <SkLine p1={{ x: 4, y: scopeMid }} p2={{ x: NOWX, y: scopeMid }} color={ZERO_REF} strokeWidth={1.1} />
          <GlowStroke path={scopeTrace} color={WAVE} width={2.2} />
          {/* NOW line + the real XLR MIC INPUT the cable lands in. Styled as a
              pinned DAW playhead: this scope behaves exactly like a DAW's
              recording view — wave slides left under the playhead (owner
              2026-08-27: name the metaphor so the motion reads familiar). */}
          <SkLine p1={{ x: NOWX, y: 8 }} p2={{ x: NOWX, y: 78 }} color="#ff4b3a" strokeWidth={1.4} />
          <Path path={playheadCap} color="#ff4b3a" />
          {/* REC lamp — this graph is recording, live */}
          <Circle cx={NOWX - 14} cy={26} r={3} color="#ff4b3a" opacity={running ? 1 : 0.35} />
          <Circle cx={NOWX - 14} cy={26} r={5.5} color="#ff4b3a" opacity={running ? 0.25 : 0}>
            <BlurMask blur={3} style="normal" />
          </Circle>
          <SkLine p1={{ x: NOWX, y: 0 }} p2={{ x: NOWX, y: 7 }} color="#a6a6ad" strokeWidth={2.4} />
          <Circle cx={NOWX} cy={14} r={7}>
            <RadialGradient c={vec(NOWX - 2.4, 11.6)} r={11} colors={['#e9edf1', '#9aa1a9', '#4a4f56']} />
          </Circle>
          <Circle cx={NOWX} cy={14} r={4.8} color="#0c0e11" />
          <Circle cx={NOWX} cy={14} r={4.8} style="stroke" strokeWidth={0.7} color="#33383e" />
          <Circle cx={NOWX} cy={11.8} r={0.9} color="#c9ced4" />
          <Circle cx={NOWX - 2} cy={15.4} r={0.9} color="#c9ced4" />
          <Circle cx={NOWX + 2} cy={15.4} r={0.9} color="#c9ced4" />
          <RoundedRect x={NOWX - 1} y={6.6} width={2} height={1.8} r={0.5} color="#6d747c" />
          {/* the pen — the mic's live reading, riding the trace at NOW */}
          <Path path={scopePen} color="#ffd35e" />
          <Path path={scopePen} style="stroke" strokeWidth={1.4} color="#0c0c0f" />
          {/* probe — the SAME vertical line as the room's */}
          <Path path={probeLine} color={ACCENT_GREEN} style="stroke" strokeWidth={3} opacity={0.16}>
            <BlurMask blur={3} style="normal" />
          </Path>
          <Path path={probeLine} color={ACCENT_GREEN} style="stroke" strokeWidth={1.1} opacity={0.6}>
            <DashPathEffect intervals={[4, 4]} />
          </Path>
          <Path path={scopeRuler} color={AXIS_TEXT} style="stroke" strokeWidth={1} opacity={0.7} />
          <Path path={scopeProbeDot} color={ACCENT_GREEN} opacity={0.4}>
            <BlurMask blur={5} style="normal" />
          </Path>
          <Path path={scopeProbeDot} color={ACCENT_GREEN} />
          </Group>
        </Canvas>
        {scopeTicks.map((t) => (
          <OText key={t.label} style={[ddStyles.tick, { left: t.x * k - 17 * ts, top: 84 * k, width: 34 * ts }]}>{t.label}</OText>
        ))}
        <OText style={[ddStyles.tick, { left: NOWX * k - 42 * ts, top: 84 * k, width: 34 * ts, textAlign: 'right', color: '#ff4b3a' }]}>NOW</OText>
        <OText style={[ddStyles.inputTag, { right: (w - NOWX) * k + 12 * ts, top: 2 * k }]}>MIC INPUT · REC — like a DAW recording</OText>
        {/* region names — aligned with the room's zones above */}
        <OText style={[ddStyles.zoneTag, { left: NOWX * k + 8 * ts, top: 40 * k, paddingHorizontal: 3 * ts, color: '#8a8b93' }]}>NOT YET</OText>
        <OText style={[ddStyles.zoneTag, { left: 8 * ts, top: 66 * k, paddingHorizontal: 3 * ts }]}>← ALREADY DRAWN</OText>
        {/* the PROBE's WHEN readout — same fixed-home treatment as the room's */}
        <View style={[ddStyles.probeTag, { left: 4 * ts, top: 22 * k, paddingVertical: 2 * ts, paddingHorizontal: 6 * ts, borderRadius: 4 * ts, borderWidth: ts }]}>
          <OText style={ddStyles.probeTagTxt}>{`● PROBE — ${tMs.toFixed(1)} ms ago`}</OText>
        </View>
      </View>
      {/* FROZEN — icy border + ice crystals creeping in from the corners,
          until FREEZE is released */}
      {frozen ? (
        <>
          <View pointerEvents="none" style={[ddStyles.frozenBorderOuter, { borderWidth: 3 * ts, borderRadius: 8 * ts }]} />
          <View pointerEvents="none" style={[ddStyles.frozenBorderInner, { borderWidth: 1.5 * ts, borderRadius: 6 * ts }]} />
          <View pointerEvents="none" style={{ position: 'absolute', top: -3, left: -3 }}>
            <FrostCorner s={ts} />
          </View>
          <View pointerEvents="none" style={{ position: 'absolute', top: -3, right: -3, transform: [{ rotate: '90deg' }] }}>
            <FrostCorner s={ts} />
          </View>
          <View pointerEvents="none" style={{ position: 'absolute', bottom: -3, right: -3, transform: [{ rotate: '180deg' }] }}>
            <FrostCorner s={ts} />
          </View>
          <View pointerEvents="none" style={{ position: 'absolute', bottom: -3, left: -3, transform: [{ rotate: '270deg' }] }}>
            <FrostCorner s={ts} />
          </View>
        </>
      ) : null}
      {/* the camera FLASH itself — pops on freeze, decays fast */}
      <Animated.View pointerEvents="none" style={[ddStyles.flash, flashStyle]} />
    </View>
  );
}

const ddStyles = StyleSheet.create({
  labelRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  measured: { fontFamily: fonts.oswaldSemiBold, fontSize: 9, letterSpacing: 0.8 },
  tick: { position: 'absolute', fontFamily: fonts.mono, fontSize: 9, color: AXIS_TEXT, width: 34, textAlign: 'center' },
  // SAME-SPOT tag: SOLID background so the cable passes visibly behind it —
  // never a translucent chip fighting the cable for legibility.
  chipWrap: { position: 'absolute', left: 0, right: 0, top: 3, alignItems: 'center' },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(55,224,95,0.55)',
    backgroundColor: '#0c0c0f',
    paddingVertical: 2.5,
    paddingHorizontal: 10,
  },
  chipTxt: { fontFamily: fonts.mono, fontSize: 9.5, color: '#5bff85' },
  // Per-panel PROBE readout — fixed home, solid ground, green like the probe.
  probeTag: {
    position: 'absolute',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(55,224,95,0.45)',
    backgroundColor: '#0c0c0f',
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  probeTagTxt: { fontFamily: fonts.mono, fontSize: 9, color: '#5bff85' },
  // Camera-flash overlay + the persistent frozen border (cyan = the bezel's
  // FROZEN tint), double-ring for a lit-edge read.
  flash: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#eaf4ff', borderRadius: 4 },
  frozenBorderOuter: {
    position: 'absolute',
    top: -3,
    left: -3,
    right: -3,
    bottom: -3,
    borderWidth: 3,
    borderColor: 'rgba(127,212,255,0.28)',
    borderRadius: 8,
  },
  frozenBorderInner: {
    position: 'absolute',
    top: -1,
    left: -1,
    right: -1,
    bottom: -1,
    borderWidth: 1.5,
    borderColor: 'rgba(127,212,255,0.75)',
    borderRadius: 6,
  },
  micTag: { position: 'absolute', fontFamily: fonts.mono, fontSize: 9, color: WAVE },
  // Region names — solid ground so they read over the traces.
  zoneTag: {
    position: 'absolute',
    fontFamily: fonts.mono,
    fontSize: 9,
    color: '#8a8b93',
    backgroundColor: '#0c0c0f',
    paddingHorizontal: 3,
  },
  inputTag: { position: 'absolute', right: 16, top: 2, fontFamily: fonts.mono, fontSize: 9, color: WAVE },
});

// ─────────────────────────────────────────────────────────────────────────────
// Module 8 — Octave spiral: one turn = one octave; equal musical steps are
// equal ANGLES while the Hz counter accelerates. Static (prop-driven).

export const SPIRAL_F0 = 110;
export const SPIRAL_OCTAVES = 3; // 110 → 880

export function OctaveSpiralView({
  phase,
  width,
  height = 210,
  freqHz,
}: {
  /** Phase clock (usePhaseClock) — one satellite lap per cycle, CONTINUOUS
   *  while the drag glides the pitch (the same motif as M5's rate dials:
   *  higher pitch = visibly faster orbit). */
  phase: SharedValue<number>;
  width: number;
  height?: number;
  freqHz: number;
}) {
  // Parity pass (owner 2026-09-26): the hub radius, octave dots, marker ring,
  // satellite and stroke weights all ride the stage text scale, so the spiral's
  // furniture doubles with its curve in FULL SCREEN. Geometry law unchanged.
  const ts = useStageTextScale();
  const w = width;
  const h = height;
  const cx = w / 2;
  const cy = h / 2;
  const rMax = Math.min(w, h) / 2 - 14 * ts;
  const r0 = 18 * ts;
  const rOf = (o: number) => r0 + (o / (SPIRAL_OCTAVES + 0.15)) * (rMax - r0);
  const angOf = (o: number) => -Math.PI / 2 + o * 2 * Math.PI;

  const spiralParts = useMemo(() => {
    const curve = Skia.PathBuilder.Make();
    for (let i = 0; i <= 320; i++) {
      const o = (i / 320) * (SPIRAL_OCTAVES + 0.15);
      const x = cx + rOf(o) * Math.cos(angOf(o));
      const y = cy + rOf(o) * Math.sin(angOf(o));
      if (i === 0) curve.moveTo(x, y);
      else curve.lineTo(x, y);
    }
    // Octave markers — every crossing of the 12-o'clock ray is a DOUBLING.
    const octDots = Skia.PathBuilder.Make();
    for (let o = 0; o <= SPIRAL_OCTAVES; o++) {
      octDots.addCircle(cx + rOf(o) * Math.cos(angOf(o)), cy + rOf(o) * Math.sin(angOf(o)), 4 * ts);
    }
    return { curve: curve.build(), octDots: octDots.build() };
  }, [cx, cy, rMax, r0, ts]);

  // Marker position — plain numbers, computed in JS so the worklet below
  // captures only values (never calls a JS function).
  const oF = Math.max(0, Math.min(SPIRAL_OCTAVES, Math.log2(freqHz / SPIRAL_F0)));
  const mx = cx + rOf(oF) * Math.cos(angOf(oF));
  const my = cy + rOf(oF) * Math.sin(angOf(oF));

  const markerLine = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(cx, cy);
    p.lineTo(mx, my);
    p.addCircle(mx, my, 8.5 * ts);
    return p.build();
  }, [cx, cy, mx, my, ts]);

  // The living part: a pulsing core + a satellite lapping ONCE PER CYCLE.
  const markerAnim = useDerivedValue(() => {
    const ph = phase.value;
    const p = Skia.PathBuilder.Make();
    p.addCircle(mx + 13 * ts * Math.cos(ph - Math.PI / 2), my + 13 * ts * Math.sin(ph - Math.PI / 2), 3 * ts);
    p.addCircle(mx, my, (4.6 + 1.2 * Math.sin(ph)) * ts);
    return p.build();
  }, [phase, mx, my, ts]);

  return (
    <View style={{ width: w, height: h }}>
      <Canvas style={{ position: 'absolute', width: w, height: h, backgroundColor: BG }}>
        {/* The 12-o'clock "doubling ray": every crossing = ×2 frequency. */}
        <SkLine p1={{ x: cx, y: cy - r0 + 6 * ts }} p2={{ x: cx, y: cy - rMax - 6 * ts }} color={ZERO_REF} strokeWidth={1.4 * ts}>
          <DashPathEffect intervals={[3 * ts, 4 * ts]} />
        </SkLine>
        <Path path={spiralParts.curve} color="#4a4a54" style="stroke" strokeWidth={2 * ts} />
        {/* Octave doubling markers on the ray. */}
        <Path path={spiralParts.octDots} color="#6a6e78" />
        {/* Hub anchor — the hub dead-zone stays clear (r0 unchanged). */}
        <Circle cx={cx} cy={cy} r={3.4 * ts}>
          <RadialGradient c={vec(cx - ts, cy - ts)} r={5 * ts} colors={[METAL_HI, METAL_LO]} />
        </Circle>
        {/* Marker ray + ring: glow + crisp. GREEN — this is the node you drag
            (owner 2026-08-05). */}
        <GlowStroke path={markerLine} color={ACCENT_GREEN} width={2.4 * ts} />
        {/* Satellite + pulsing core: soft halo + crisp (one lap = one cycle). */}
        <Path path={markerAnim} color={ACCENT_GREEN} opacity={0.4}>
          <BlurMask blur={6 * ts} style="normal" />
        </Path>
        <Path path={markerAnim} color={ACCENT_GREEN} />
        <Vignette w={w} h={h} />
      </Canvas>
      {/* Octave labels along the doubling ray (mono ticks — ×2 each lap).
          Owner 2026-09-13, on the Pixel: "the number 110, 22, 440 etc are very
          small and not easy to read on spiral." They were the shared 8.5 px
          `tickText` in #9a9ca8 — a size meant for a dense ruler's edge, here
          sitting ON the drawn spiral, where the curve and the octave dots break
          up the glyphs behind them. These four numbers are not incidental axis
          furniture: they ARE the lesson (110 → 220 → 440 → 880, one doubling per
          lap), so they get their own larger, brighter style. Radii are ~23 px
          apart at this size, so 12 px still clears its neighbours. */}
      {Array.from({ length: SPIRAL_OCTAVES + 1 }, (_, o) => (
        <OText key={o} style={[tickText, spiralTick, { left: cx + 10 * ts, top: cy - rOf(o) - 7 * ts }]}>
          {SPIRAL_F0 * Math.pow(2, o)}
        </OText>
      ))}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Module 9 — Ear-sensitivity curve (SIMPLIFIED equal-loudness illustration —
// the host badges it: analytic, inspired by ISO-226-style contours, NOT data).

/** Simplified ear-sensitivity model in dB re 1 kHz (illustration only). */
export function earSensDb(f: number): number {
  const fc = Math.max(30, Math.min(18000, f));
  let s: number;
  if (fc < 1000) {
    s = -20 * Math.pow(Math.log10(1000 / fc), 1.8);
  } else {
    const bump = 5 * Math.exp(-Math.pow(Math.log2(fc / 3500), 2) / 0.6);
    const roll = -9 * Math.max(0, Math.log2(fc / 9000));
    s = bump + roll;
  }
  return Math.max(-42, Math.min(8, s));
}

/** Whole-dB readout value with negative zero normalised — `(-0.3).toFixed(0)`
 *  prints "-0", which the EAR tag / caption / HEARD bezel must never show.
 *  Uses toFixed's rounding so it agrees with the other `toFixed(0)` readouts. */
export function roundDb(v: number): number {
  const r = Number(v.toFixed(0));
  return r === 0 ? 0 : r;
}

export function EqualLoudnessView({
  phase,
  width,
  height = 152,
  freqHz,
  level01 = 0.65,
}: {
  /** Phase clock (usePhaseClock) — continuous while the sweep drags. */
  phase: SharedValue<number>;
  width: number;
  height?: number;
  freqHz: number;
  /** 0..1 from the LEVEL slider — sets the SEND line, the curve's colours,
   *  and (× the ear curve) the heard-wave inset's drawn amplitude. */
  level01?: number;
}) {
  // Parity pass (owner 2026-09-26): the gutter, the colour scale, the inset,
  // the dot and every stroke are pixel constants, so the plot is laid out at
  // its glass size and painted through a Group scaled by the stage text scale.
  // Every coordinate below is in glass units; the overlay labels multiply
  // theirs by `ts` to land on the scaled picture. Physics untouched.
  const ts = useStageTextScale();
  const w = width / ts;
  const h = height / ts;
  const fLo = 40;
  const fHi = 16000;
  const gh = h - 8; // curve region: full height (strip is an inset now)
  const AX = 36; // left gutter: the numbered dB colour scale (widened 2026-09-25 so the 9 pt numbers clear the curve's start)
  // THE SIGNAL inset (owner 2026-08-28): a compact strip in the top-right dead
  // space instead of a full-width bottom lane.
  const SBx0 = Math.max(AX + 10, Math.round(w * 0.4));
  const SBx1 = w - 6;
  const SBy0 = 4;
  // The strip's name band is reserved above the wave (it used to sit on the
  // wave's peaks); in glass units — the Group scale carries it into FULL SCREEN.
  const SBcap = 12;
  const SBy1 = SBy0 + SBcap + 34;
  const xOf = (f: number) => AX + (Math.log(f / fLo) / Math.log(fHi / fLo)) * (w - AX - 6);
  // Numbered dB axis (owner 2026-08-28): 0 dBFS at the top … −60 at the bottom.
  const yDb = (db: number) => 8 + ((0 - db) / 60) * (gh - 16);
  const levelDb = -44 + Math.max(0, Math.min(1, level01)) * 24;
  const p01 = (db: number) => Math.max(0, Math.min(1, (db + 60) / 60));
  const heard = (f: number) => Math.max(-60, Math.min(0, levelDb + earSensDb(f)));

  // YOU SEND — a flat line: the amplitude is IDENTICAL at every frequency.
  const ySend = yDb(levelDb);
  // YOU HEAR — the curve at the CURRENT level, wearing the amplitude colour
  // ramp (owner 2026-08-28: the curve now carries the colour schema keyed to
  // the left scale); `loss` shades the gap the ear takes away.
  const { curve, loss, stops, sendLine } = useMemo(() => {
    const c = Skia.PathBuilder.Make();
    const lo = Skia.PathBuilder.Make();
    const N = 90;
    lo.moveTo(AX, ySend);
    for (let i = 0; i <= N; i++) {
      const f = fLo * Math.pow(fHi / fLo, i / N);
      const x = xOf(f);
      const y = yDb(heard(f));
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
      lo.lineTo(x, y);
    }
    lo.lineTo(w - 6, ySend);
    lo.close();
    const st: string[] = [];
    for (let i = 0; i <= 12; i++) st.push(levelColor(p01(heard(fLo * Math.pow(fHi / fLo, i / 12)))));
    const s = Skia.PathBuilder.Make();
    s.moveTo(AX, ySend);
    s.lineTo(w - 6, ySend);
    return { curve: c.build(), loss: lo.build(), stops: st, sendLine: s.build() };
  }, [w, gh, levelDb]);

  const grid = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (const f of [100, 1000, 10000]) {
      p.moveTo(xOf(f), 8);
      p.lineTo(xOf(f), gh - 2);
    }
    return p.build();
  }, [w, gh]);

  // Plain numbers for the worklet (earSensDb is a JS function — never call
  // it inside a worklet; evaluate here and capture the result).
  const fC = Math.max(fLo, Math.min(fHi, freqHz));
  const dotX = xOf(fC);
  const heardAtDot = heard(fC);
  const dotY = yDb(heardAtDot);
  const dotColor = levelColor(p01(heardAtDot));
  const earCut = roundDb(earSensDb(fC));
  // The ear's cut AT the tone — a dashed drop from SEND to HEARD.
  const drop = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(dotX, ySend);
    p.lineTo(dotX, dotY);
    return p.build();
  }, [dotX, ySend, dotY]);
  // The strip's drawn spatial frequency follows pitch (visual hint only).
  const stripCyc = 2 + 4 * (Math.log(fC / fLo) / Math.log(fHi / fLo));
  const stripMid = (SBy0 + SBcap + SBy1) / 2;

  const anim = useDerivedValue(() => {
    const ph = phase.value;
    const p = Skia.PathBuilder.Make();
    // Pulsing dot riding the sensitivity curve at the tone's frequency.
    p.addCircle(dotX, dotY, 5.2 + 1.4 * Math.sin(ph));
    return p.build();
  }, [phase, dotX, dotY]);

  // The inset wave shows WHAT YOU HEAR (owner 2026-08-28): its drawn amplitude
  // is the CALCULATED heard level — LEVEL × the ear curve — so sweeping FREQ
  // visibly shrinks/grows it (3.4 kHz tall, 80 Hz tiny at the same dBFS).
  // The dashed SEND line carries the "physics never moves" half of the lesson.
  const stripAmp = 2 + 12 * p01(heardAtDot);
  const strip = useDerivedValue(() => {
    const ph = phase.value;
    const p = Skia.PathBuilder.Make();
    const N = 64;
    const x0 = SBx0 + 4;
    const x1 = SBx1 - 4;
    const k = (2 * Math.PI * stripCyc) / (x1 - x0);
    for (let i = 0; i <= N; i++) {
      const x = x0 + (i / N) * (x1 - x0);
      const y = stripMid - stripAmp * Math.sin(ph - k * (x - x0));
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [phase, w, stripCyc, stripMid, stripAmp, SBx0, SBx1]);

  return (
    <View style={{ width, height }}>
      <Canvas style={{ position: 'absolute', width, height, backgroundColor: BG }}>
        <Group transform={[{ scale: ts }]}>
        {/* Frequency grid. */}
        <Path path={grid} color="#3a3c46" style="stroke" strokeWidth={1.1} />
        {/* the ear's CUT — the shaded gap between sent and heard */}
        <Path path={loss} opacity={0.9}>
          <LinearGradient
            start={vec(0, 8)}
            end={vec(0, gh)}
            colors={[withAlpha(ACCENT_BLUE, 0.16), withAlpha(ACCENT_BLUE, 0.03)]}
          />
        </Path>
        {/* YOU SEND — flat dashed amber: identical amplitude at every Hz */}
        <Path path={sendLine} color={WAVE} style="stroke" strokeWidth={1.6}>
          <DashPathEffect intervals={[6, 4]} />
        </Path>
        {/* YOU HEAR — the curve, wearing the amplitude colour ramp */}
        <Path path={curve} style="stroke" strokeWidth={3.6} opacity={0.35}>
          <BlurMask blur={4} style="normal" />
          <LinearGradient start={vec(AX, 0)} end={vec(w - 6, 0)} colors={stops} />
        </Path>
        <Path path={curve} style="stroke" strokeWidth={2.2}>
          <LinearGradient start={vec(AX, 0)} end={vec(w - 6, 0)} colors={stops} />
        </Path>
        {/* the ear's cut AT the tone */}
        <Path path={drop} color="#ffffff" style="stroke" strokeWidth={1} opacity={0.5}>
          <DashPathEffect intervals={[3, 3]} />
        </Path>
        {/* WHAT-YOU-HEAR inset (top-right, owner 2026-08-28): compact panel;
            the waveform is coloured via the MIDI ramp and its SIZE is the
            calculated heard level — LEVEL × the ear curve. */}
        <RoundedRect x={SBx0} y={SBy0} width={SBx1 - SBx0} height={SBy1 - SBy0} r={4} color="#101117" />
        <RoundedRect x={SBx0} y={SBy0} width={SBx1 - SBx0} height={SBy1 - SBy0} r={4} style="stroke" strokeWidth={1} color="#33353d" />
        <Path path={strip} style="stroke" strokeWidth={3.4} opacity={0.3}>
          <BlurMask blur={3} style="normal" />
          <LinearGradient start={vec(0, stripMid - 14)} end={vec(0, stripMid + 14)} colors={MIDI_STOP_COLORS} positions={MIDI_STOP_POS} />
        </Path>
        <Path path={strip} style="stroke" strokeWidth={1.8}>
          <LinearGradient start={vec(0, stripMid - 14)} end={vec(0, stripMid + 14)} colors={MIDI_STOP_COLORS} positions={MIDI_STOP_POS} />
        </Path>
        {/* The riding dot — wears the HEARD loudness colour (the ramp). */}
        <Path path={anim} color={dotColor} opacity={0.4}>
          <BlurMask blur={6} style="normal" />
        </Path>
        <Path path={anim} color={dotColor} />
        {/* Numbered dB colour scale on the far LEFT — the key the curve's
            colours are read against (owner 2026-08-28) — + the SEND marker. */}
        <RoundedRect x={2} y={8} width={7} height={gh - 16} r={2}>
          <LinearGradient start={vec(0, 8)} end={vec(0, gh - 8)} colors={MIDI_VSCALE_COLORS} positions={MIDI_VSCALE_POS} />
        </RoundedRect>
        <SkLine p1={{ x: 0, y: ySend }} p2={{ x: 13, y: ySend }} color="#ffffff" strokeWidth={2} />
        </Group>
      </Canvas>
      {/* dB numbers for the colour scale (glass positions × ts). */}
      {[0, -20, -40, -60].map((d) => (
        <OText key={d} style={[tickText, { left: 10 * ts, top: (yDb(d) - 5) * ts, width: 25 * ts, color: '#c8ccd4' }]}>
          {d === 0 ? '0dB' : `${d}`}
        </OText>
      ))}
      {/* Log-frequency tick labels along the bottom of the curve region. */}
      {[
        { f: 100, label: '100' },
        { f: 1000, label: '1k' },
        { f: 10000, label: '10k' },
      ].map((t) => (
        <OText
          key={t.f}
          style={[tickText, { left: Math.max(0, Math.min(w - 24, xOf(t.f) - 12)) * ts, width: 24 * ts, textAlign: 'center' as const, top: (gh - 12) * ts, color: '#c8ccd4' }]}
        >
          {t.label}
        </OText>
      ))}
      {/* The axis's left end, on the axis with the other ticks (lab fix round
          2026-11-14, G1 module 9: at the top-left corner "40Hz" ran into the
          colour scale's "0dB"). */}
      <OText style={[tickText, { left: (AX + 4) * ts, top: (gh - 12) * ts, width: 30 * ts, color: '#c8ccd4' }]}>40Hz</OText>
      {/* Named lines — SEND (amber, flat) vs HEAR (ramp-coloured curve). SEND's
          name sits at the LEFT end of its line (2026-09-25): at the right end it
          sat on the curve's high-frequency fall; at the left the curve is 20–40 dB
          below the line, so the name never touches it. */}
      <OText style={[tickText, { left: (AX + 2) * ts, top: Math.max(0, ySend - 12) * ts, color: WAVE }]} numberOfLines={1}>
        YOU SEND — same at every frequency
      </OText>
      <OText style={[tickText, { left: (AX + 2) * ts, top: Math.min(gh - 26, yDb(heard(fLo)) - 12) * ts, color: stops[0] }]} numberOfLines={1}>
        YOU HEAR
      </OText>
      {/* The ear's cut at the tone — solid ground so it's always legible. */}
      <View
        style={{
          position: 'absolute',
          left: Math.max(AX, Math.min(dotX + 8, w - 84)) * ts,
          top: Math.max(8, Math.min((ySend + dotY) / 2 - 8, gh - 26)) * ts,
          backgroundColor: '#0c0c0f',
          borderRadius: 4 * ts,
          borderWidth: ts,
          borderColor: '#33353d',
          paddingHorizontal: 5 * ts,
          paddingVertical: ts,
        }}
      >
        <OText style={[tickText, { position: 'relative', left: 0, top: 0, color: '#e6e6e6' }]}>{`EAR ${earCut > 0 ? '+' : ''}${earCut} dB`}</OText>
      </View>
      {/* Strip name — the physics, deliberately deaf to FREQ. */}
      <OText
        style={[tickText, { left: (SBx0 + 6) * ts, top: (SBy0 + 1) * ts, width: (SBx1 - SBx0 - 10) * ts, color: '#9a9ca8' }]}
        numberOfLines={1}
      >
        WHAT YOU HEAR — LEVEL × EAR CURVE
      </OText>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Module 10 — Phase overlay: two identical waves at a phase offset + their SUM.
// At 180° the sum line goes flat — the "magic trick", drawn from the math.

export function PhaseOverlayView({
  clock,
  width,
  height = 184,
  phaseDeg,
  visHz,
}: {
  clock: SharedValue<number>;
  width: number;
  height?: number;
  phaseDeg: number;
  /** Slowed conceptual rate — both waves TRAVEL while their relative phase
   *  holds, so at 180° the inputs visibly move while the sum stays flat. */
  visHz: number;
}) {
  const ts = useStageTextScale(); // stroke weights + label offsets ride the zoom (parity pass 2026-09-26)
  const w = width;
  const h = height;
  const midTop = h * 0.27;
  const midBot = h * 0.76;
  // ONE shared per-wave scale: inputs draw at 1× unit, the sum draws the TRUE
  // addition at the SAME unit — so 0° really is visibly DOUBLE the inputs and
  // 180° really is flat (the drawn sum is the exact sum, honest by scale).
  const unit = h * 0.095;
  const CYC = 2.2;
  const phi = (phaseDeg * Math.PI) / 180;
  // Near 180° the two inputs cancel — the sum collapses to the centerline; flag
  // it so the sum draws as a glowing RED flat line (owner 2026-08-05: "bad").
  const cancelled = Math.abs((((phaseDeg % 360) + 360) % 360) - 180) < 12;

  const pathA = useDerivedValue(() => {
    const t = clock.value;
    const om = 2 * Math.PI * visHz;
    const p = Skia.PathBuilder.Make();
    const N = 130;
    for (let i = 0; i <= N; i++) {
      const x = (i / N) * w;
      const th = (i / N) * 2 * Math.PI * CYC - om * t;
      const y = midTop - unit * Math.sin(th);
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [clock, w, midTop, unit, visHz]);

  const pathB = useDerivedValue(() => {
    const t = clock.value;
    const om = 2 * Math.PI * visHz;
    const p = Skia.PathBuilder.Make();
    const N = 130;
    for (let i = 0; i <= N; i++) {
      const x = (i / N) * w;
      const th = (i / N) * 2 * Math.PI * CYC - om * t;
      const y = midTop - unit * Math.sin(th + phi);
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [clock, w, midTop, unit, phi, visHz]);

  const pathS = useDerivedValue(() => {
    const t = clock.value;
    const om = 2 * Math.PI * visHz;
    const p = Skia.PathBuilder.Make();
    const N = 130;
    for (let i = 0; i <= N; i++) {
      const x = (i / N) * w;
      const th = (i / N) * 2 * Math.PI * CYC - om * t;
      const y = midBot - unit * (Math.sin(th) + Math.sin(th + phi));
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [clock, w, midBot, unit, phi, visHz]);

  // Sum underfill — the SAME exact sum at the SAME shared unit scale, closed
  // to the sum midline (styling only; the honest-by-scale rule is untouched).
  const sumUnder = useDerivedValue(() => {
    const t = clock.value;
    const om = 2 * Math.PI * visHz;
    const p = Skia.PathBuilder.Make();
    const N = 130;
    p.moveTo(0, midBot);
    for (let i = 0; i <= N; i++) {
      const x = (i / N) * w;
      const th = (i / N) * 2 * Math.PI * CYC - om * t;
      p.lineTo(x, midBot - unit * (Math.sin(th) + Math.sin(th + phi)));
    }
    p.lineTo(w, midBot);
    p.close();
    return p.build();
  }, [clock, w, midBot, unit, phi, visHz]);

  return (
    <View style={{ width: w, height: h }}>
      <Canvas style={{ position: 'absolute', width: w, height: h, backgroundColor: BG }}>
        {/* Midlines — brighter references; divider between inputs and sum. */}
        <SkLine p1={{ x: 0, y: midTop }} p2={{ x: w, y: midTop }} color={ZERO_REF} strokeWidth={1.2 * ts} />
        <SkLine p1={{ x: 0, y: midBot }} p2={{ x: w, y: midBot }} color={ZERO_REF} strokeWidth={1.2 * ts} />
        <SkLine p1={{ x: 0, y: h * 0.52 }} p2={{ x: w, y: h * 0.52 }} color="#1c1c22" strokeWidth={2 * ts} />
        {/* Inputs: A PURPLE, B BLUE (owner 2026-08-05) — light glow so the SUM
            stays the star. */}
        <Path path={pathA} color="#b45bff" style="stroke" strokeWidth={4.5 * ts} opacity={0.18}>
          <BlurMask blur={4 * ts} style="normal" />
        </Path>
        <Path path={pathA} color="#b45bff" style="stroke" strokeWidth={2 * ts} />
        <Path path={pathB} color={ACCENT_BLUE} style="stroke" strokeWidth={4.5 * ts} opacity={0.16}>
          <BlurMask blur={4 * ts} style="normal" />
        </Path>
        <Path path={pathB} color={ACCENT_BLUE} style="stroke" strokeWidth={2 * ts} />
        {/* THE SUM. Normally coloured by the MIDI amplitude ramp (blue at the
            midline → red at the peaks). At full cancellation (~180°) it collapses
            to the centerline and glows RED — the "bad, they cancelled" signal
            (owner 2026-08-05). */}
        {cancelled ? (
          <>
            <Path path={pathS} color="#ff3b30" style="stroke" strokeWidth={8 * ts} strokeCap="round" opacity={0.45}>
              <BlurMask blur={8 * ts} style="normal" />
            </Path>
            <Path path={pathS} color="#ff5a48" style="stroke" strokeWidth={2.8 * ts} strokeCap="round" />
          </>
        ) : (
          <>
            <Path path={sumUnder} opacity={0.5}>
              <LinearGradient start={vec(0, midBot - unit * 2.1)} end={vec(0, midBot + unit * 2.1)} colors={MIDI_STOP_COLORS} positions={MIDI_STOP_POS} />
            </Path>
            <Path path={pathS} style="stroke" strokeWidth={6.5 * ts} strokeCap="round" strokeJoin="round" opacity={0.2}>
              <BlurMask blur={5 * ts} style="normal" />
              <LinearGradient start={vec(0, midBot - unit * 2.1)} end={vec(0, midBot + unit * 2.1)} colors={MIDI_STOP_COLORS} positions={MIDI_STOP_POS} />
            </Path>
            <Path path={pathS} style="stroke" strokeWidth={2.8 * ts} strokeCap="round" strokeJoin="round">
              <LinearGradient start={vec(0, midBot - unit * 2.1)} end={vec(0, midBot + unit * 2.1)} colors={MIDI_STOP_COLORS} positions={MIDI_STOP_POS} />
            </Path>
          </>
        )}
      </Canvas>
      <OText style={[tickText, { left: 4 * ts, top: 2 * ts }]}>INPUTS</OText>
      <OText style={[tickText, { left: 4 * ts, top: h * 0.52 + 3 * ts }]}>SUM = A + B</OText>
      {/* The red flat line is the owner's "bad, they cancelled" signal
          (2026-08-05), but the Amplitude lab taught red = MORE. The word on
          the line says what it is (lab fix round 2026-11-14, G1 module 10). */}
      {cancelled ? (
        <OText style={[tickText, { right: 6 * ts, top: midBot - 17 * ts, color: '#ff8d7a' }]}>CANCELED — SILENT</OText>
      ) : null}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Module 11 — Harmonic stacker: six sine layers (1/n amplitudes) + their SUM.

const HSTACK_ROWS = 6;
const HSTACK_ROW_H = 30; // taller rows so the harmonics are well spaced (owner 2026-08-05)
const HSTACK_SUM_H = 86;
const HSTACK_TOP = 4;
const HSTACK_GAP = 12;
const HSTACK_ROWS_BOTTOM = HSTACK_TOP + HSTACK_ROWS * HSTACK_ROW_H;
const HSTACK_MIDS = HSTACK_ROWS_BOTTOM + HSTACK_GAP + HSTACK_SUM_H / 2;
// H1 (fundamental) at the BOTTOM, H6 at the top (owner 2026-08-05).
const hstackMid = (n: number) => HSTACK_TOP + (HSTACK_ROWS - n + 0.5) * HSTACK_ROW_H;

/** One harmonic layer — a travelling sine whose drawn amplitude AND colour both
 *  follow its amplitude (MIDI ramp: quiet = blue → loud = red). */
function HStackRow({
  clock,
  width,
  n,
  amp,
  visHz,
}: {
  clock: SharedValue<number>;
  width: number;
  n: number;
  amp: number;
  visHz: number;
}) {
  const mid = hstackMid(n);
  const path = useDerivedValue(() => {
    const t = clock.value;
    const om = 2 * Math.PI * visHz;
    const a = amp * (HSTACK_ROW_H * 0.42); // drawn amplitude tracks the level
    const p = Skia.PathBuilder.Make();
    const N = 140;
    for (let i = 0; i <= N; i++) {
      const x = (i / N) * width;
      const y = mid - a * Math.sin(2 * Math.PI * 1.6 * n * (i / N) - n * om * t);
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [clock, width, mid, n, amp, visHz]);
  const on = amp > 0.02;
  // Fixed-scale symmetric ramp over the row's ±full-scale (blue at the mid line →
  // peak colour at the excursion), matching THE SUM curve below — so a loud
  // harmonic shows the whole climb, not a solid block. Off rows stay dim gray.
  const gStart = vec(0, mid - HSTACK_ROW_H * 0.42);
  const gEnd = vec(0, mid + HSTACK_ROW_H * 0.42);
  return (
    <Group>
      <SkLine p1={{ x: 0, y: mid }} p2={{ x: width, y: mid }} color="#161619" strokeWidth={1} />
      {on ? (
        <>
          <Path path={path} style="stroke" strokeWidth={3.4} opacity={0.16}>
            <BlurMask blur={4} style="normal" />
            <LinearGradient start={gStart} end={gEnd} colors={MIDI_STOP_COLORS} positions={MIDI_STOP_POS} />
          </Path>
          <Path path={path} style="stroke" strokeWidth={2} opacity={1}>
            <LinearGradient start={gStart} end={gEnd} colors={MIDI_STOP_COLORS} positions={MIDI_STOP_POS} />
          </Path>
        </>
      ) : (
        <Path path={path} color="#2a2a30" style="stroke" strokeWidth={1.2} opacity={0.5} />
      )}
    </Group>
  );
}

export function HarmonicStackerView({
  clock,
  width,
  amps,
  visHz,
  scale = 1,
}: {
  clock: SharedValue<number>;
  width: number;
  /** Six per-harmonic amplitudes 0..1 (H1..H6). */
  amps: number[];
  /** Slowed fundamental rate. Every layer travels PHASE-LOCKED (ωₙ = n·ω₀). */
  visHz: number;
  /** Vector scale (FitStage, legibility pass 2026-09-25): rows are laid out
   *  at width ÷ scale and painted through a Skia Group scaled by it. */
  scale?: number;
}) {
  const k = scale;
  const ts = useStageTextScale();
  const w = width / k; // internal layout width
  const h = HSTACK_ROWS_BOTTOM + HSTACK_GAP + HSTACK_SUM_H;
  const a6 = amps;

  const sum = useDerivedValue(() => {
    const t = clock.value;
    const om = 2 * Math.PI * visHz;
    const p = Skia.PathBuilder.Make();
    const N = 140;
    let wsum = 0;
    for (let n = 1; n <= HSTACK_ROWS; n++) wsum += a6[n - 1] ?? 0;
    const norm = 1 / Math.max(1, wsum);
    for (let i = 0; i <= N; i++) {
      const x = (i / N) * w;
      let s = 0;
      for (let n = 1; n <= HSTACK_ROWS; n++) s += (a6[n - 1] ?? 0) * Math.sin(2 * Math.PI * 1.6 * n * (i / N) - n * om * t);
      const y = HSTACK_MIDS - HSTACK_SUM_H * 0.42 * s * norm;
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [clock, w, a6, visHz]);

  const sumUnder = useDerivedValue(() => {
    const t = clock.value;
    const om = 2 * Math.PI * visHz;
    const p = Skia.PathBuilder.Make();
    const N = 140;
    let wsum = 0;
    for (let n = 1; n <= HSTACK_ROWS; n++) wsum += a6[n - 1] ?? 0;
    const norm = 1 / Math.max(1, wsum);
    p.moveTo(0, HSTACK_MIDS);
    for (let i = 0; i <= N; i++) {
      const x = (i / N) * w;
      let s = 0;
      for (let n = 1; n <= HSTACK_ROWS; n++) s += (a6[n - 1] ?? 0) * Math.sin(2 * Math.PI * 1.6 * n * (i / N) - n * om * t);
      p.lineTo(x, HSTACK_MIDS - HSTACK_SUM_H * 0.42 * s * norm);
    }
    p.lineTo(w, HSTACK_MIDS);
    p.close();
    return p.build();
  }, [clock, w, a6, visHz]);

  return (
    <View style={{ width, height: h * k }}>
      <Canvas style={{ position: 'absolute', width, height: h * k, backgroundColor: BG }}>
        <Group transform={[{ scale: k }]}>
        {/* Divider between the layer rows and the sum. */}
        <SkLine p1={{ x: 0, y: HSTACK_ROWS_BOTTOM + HSTACK_GAP / 2 }} p2={{ x: w, y: HSTACK_ROWS_BOTTOM + HSTACK_GAP / 2 }} color={ZERO_REF} strokeWidth={1.4} />
        {/* Harmonic layers — each coloured by its own amplitude (MIDI). */}
        {a6.slice(0, HSTACK_ROWS).map((a, i) => (
          <HStackRow key={i} clock={clock} width={w} n={i + 1} amp={a} visHz={visHz} />
        ))}
        {/* THE SUM — MIDI amplitude gradient. */}
        <Path path={sumUnder} opacity={0.5}>
          <LinearGradient start={vec(0, HSTACK_MIDS - HSTACK_SUM_H * 0.45)} end={vec(0, HSTACK_MIDS + HSTACK_SUM_H * 0.45)} colors={MIDI_STOP_COLORS} positions={MIDI_STOP_POS} />
        </Path>
        <Path path={sum} style="stroke" strokeWidth={6} strokeCap="round" strokeJoin="round" opacity={0.2}>
          <BlurMask blur={5} style="normal" />
          <LinearGradient start={vec(0, HSTACK_MIDS - HSTACK_SUM_H * 0.45)} end={vec(0, HSTACK_MIDS + HSTACK_SUM_H * 0.45)} colors={MIDI_STOP_COLORS} positions={MIDI_STOP_POS} />
        </Path>
        <Path path={sum} style="stroke" strokeWidth={2.6} strokeCap="round" strokeJoin="round">
          <LinearGradient start={vec(0, HSTACK_MIDS - HSTACK_SUM_H * 0.45)} end={vec(0, HSTACK_MIDS + HSTACK_SUM_H * 0.45)} colors={MIDI_STOP_COLORS} positions={MIDI_STOP_POS} />
        </Path>
        </Group>
      </Canvas>
      {/* Harmonic row numbers (H1 at the bottom) — coloured by level. */}
      {Array.from({ length: HSTACK_ROWS }, (_, i) => {
        const a = a6[i] ?? 0;
        return (
          <OText key={i} style={[tickText, { left: 3 * ts, top: hstackMid(i + 1) * k - 6 * ts, color: a > 0.02 ? levelColor(a) : '#4a4a54' }]}>
            {`H${i + 1}`}
          </OText>
        );
      })}
      <OText style={[tickText, { left: 3 * ts, top: HSTACK_MIDS * k - 6 * ts }]}>SUM</OText>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Module 12 — Fourier lens: MORPH between a complex wave and its sine
// "recipe" — the components visually un-mix as the slider moves.

export function FourierLensView({
  clock,
  width,
  height = 208,
  amps,
  morph,
  visHz,
}: {
  clock: SharedValue<number>;
  width: number;
  height?: number;
  /** 12 relative amplitudes (the additive recipe being played). */
  amps: number[];
  /** 0 = the summed wave · 1 = fully separated components + spectrum. */
  morph: number;
  /** Slowed fundamental rate — wave and components travel phase-locked;
   *  the spectrum bars hold still (the recipe doesn't change with time). */
  visHz: number;
}) {
  // Parity pass (owner 2026-09-26): component amplitudes, recipe-bar heights
  // and stroke weights are pixel constants, so the lens is laid out at its
  // glass size and painted through a Group scaled by the stage text scale.
  const ts = useStageTextScale();
  const w = width / ts;
  const h = height / ts;
  const m = Math.max(0, Math.min(1, morph));
  const centerY = h * 0.27;
  const specBase = h - 14;

  const sum = useDerivedValue(() => {
    const t = clock.value;
    const om = 2 * Math.PI * visHz;
    const p = Skia.PathBuilder.Make();
    const N = 140;
    let wsum = 0;
    for (let n = 0; n < amps.length; n++) wsum += amps[n];
    const norm = 1 / Math.max(1, wsum);
    for (let i = 0; i <= N; i++) {
      const x = (i / N) * w;
      let s = 0;
      for (let n = 0; n < amps.length; n++) {
        if (amps[n] <= 0) continue;
        s += amps[n] * Math.sin(2 * Math.PI * 1.6 * (n + 1) * (i / N) - (n + 1) * om * t);
      }
      const y = centerY - h * 0.2 * s * norm;
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [clock, w, h, amps, centerY, visHz]);

  // The components — sliding from the sum's center line to their own rows,
  // each traveling at its own harmonic rate (phase-locked to the sum).
  const comps = useDerivedValue(() => {
    const t = clock.value;
    const om = 2 * Math.PI * visHz;
    const p = Skia.PathBuilder.Make();
    const N = 140;
    let rows = 0;
    for (let n = 0; n < amps.length; n++) if (amps[n] > 0) rows++;
    if (rows === 0) rows = 1;
    let idx = 0;
    for (let n = 0; n < amps.length; n++) {
      if (amps[n] <= 0) continue;
      const rowY = h * 0.5 + ((idx + 0.5) / rows) * (h * 0.36) - h * 0.06;
      idx++;
      const yC = centerY + (rowY - centerY) * m;
      const aa = Math.max(3.5, 11 * Math.pow(amps[n], 0.55));
      for (let i = 0; i <= N; i++) {
        const x = (i / N) * w;
        const y = yC - aa * Math.sin(2 * Math.PI * 1.6 * (n + 1) * (i / N) - (n + 1) * om * t);
        if (i === 0) p.moveTo(x, y);
        else p.lineTo(x, y);
      }
    }
    return p.build();
  }, [clock, w, h, amps, m, centerY, visHz]);

  // The spectrum "recipe card" (bottom) — static: time passes, the recipe
  // doesn't. That stillness IS the lesson of the spectrum view.
  const bars = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (let n = 0; n < amps.length; n++) {
      if (amps[n] <= 0) continue;
      const x = ((n + 1) / 13) * w;
      p.moveTo(x, specBase);
      p.lineTo(x, specBase - Math.max(6, 30 * amps[n]));
    }
    return p.build();
  }, [w, amps, specBase]);

  const sumO = Math.max(0.08, 1 - m);
  const compO = Math.max(0.05, m);
  return (
    <Canvas style={{ width, height, backgroundColor: BG }}>
      <Group transform={[{ scale: ts }]}>
      {/* Midline + spectrum baseline — brighter references. */}
      <SkLine p1={{ x: 0, y: centerY }} p2={{ x: w, y: centerY }} color={ZERO_REF} strokeWidth={1.2} />
      <SkLine p1={{ x: 0, y: specBase }} p2={{ x: w, y: specBase }} color={ZERO_REF} strokeWidth={1.4} />
      {/* The mixed wave: glow + crisp, fading as the lens separates it. */}
      <Path path={sum} color={WAVE} style="stroke" strokeWidth={5.5} opacity={0.2 * sumO}>
        <BlurMask blur={5} style="normal" />
      </Path>
      <Path path={sum} color={WAVE} style="stroke" strokeWidth={2.6} opacity={sumO} />
      {/* The un-mixed components: blue glow + crisp, rising with the morph. */}
      <Path path={comps} color={ACCENT_BLUE} style="stroke" strokeWidth={4} opacity={0.18 * compO}>
        <BlurMask blur={4} style="normal" />
      </Path>
      <Path path={comps} color={ACCENT_BLUE} style="stroke" strokeWidth={1.8} opacity={compO} />
      {/* The recipe card: glowing gradient bars (still static — time passes,
          the recipe doesn't; that stillness IS the lesson). */}
      <Path path={bars} color={WAVE} style="stroke" strokeWidth={7} opacity={0.25 * m}>
        <BlurMask blur={5} style="normal" />
      </Path>
      <Path path={bars} style="stroke" strokeWidth={4} opacity={m}>
        <LinearGradient start={vec(0, specBase - 36)} end={vec(0, specBase)} colors={STICK_RAMP} />
      </Path>
      </Group>
    </Canvas>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Module 13 — Signal path: source → air → mic. The animated chain every
// measurement tool in the app listens to (the mural above the tool cards).

export function SignalPathView({
  clock,
  width,
  height = 96,
  visHz = 0.8,
}: {
  clock: SharedValue<number>;
  width: number;
  height?: number;
  visHz?: number;
}) {
  // Parity pass (owner 2026-09-26): the mic (grille ball, barrel, diaphragm)
  // and the speaker's share of the width are pixel constants, so the chain is
  // laid out at its glass size and the air canvas is painted through a Group
  // scaled by the stage text scale; the speaker scales itself the same way.
  const ts = useStageTextScale();
  const w = width / ts;
  const h = height / ts;
  const mid = h / 2;
  // Source is the SAME speaker used everywhere else (owner 2026-08-05) — a small
  // SpeakerConeView on the left; the air + mic live in the canvas to its right.
  const spkW = Math.min(88, Math.max(70, w * 0.34));
  const airW = w - spkW;
  // Mic moved IN from the right edge (owner 2026-08-05) so more of its BARREL
  // shows — it reads more like a microphone.
  const micX = airW - 42;
  const barrelRight = airW - 4;
  const waveX0 = 6;
  const waveX1 = micX - 18;

  // The air — a pressure wave traveling source → mic (air-canvas coords).
  const trace = useDerivedValue(() => {
    const t = clock.value;
    const om = 2 * Math.PI * visHz;
    const span = waveX1 - waveX0;
    const k = (2 * Math.PI * 2.2) / span;
    const p = Skia.PathBuilder.Make();
    const N = 80;
    for (let i = 0; i <= N; i++) {
      const x = waveX0 + (i / N) * span;
      const y = mid - h * 0.24 * Math.cos(om * t - k * (x - waveX0));
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [clock, mid, h, visHz, waveX0, waveX1]);

  // The mic — its diaphragm rides the arriving pressure (Module 3's promise).
  const diaphragm = useDerivedValue(() => {
    const t = clock.value;
    const om = 2 * Math.PI * visHz;
    const arr = Math.cos(om * t - 2 * Math.PI * 2.2);
    const p = Skia.PathBuilder.Make();
    const x = micX - 3 + 3 * arr;
    p.moveTo(x, mid - 7);
    p.lineTo(x, mid + 7);
    return p.build();
  }, [clock, mid, micX, visHz]);

  const micHandle = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(micX + 6, mid - 9.9);
    p.lineTo(barrelRight + 6, mid - 5.4);
    p.lineTo(barrelRight + 6, mid + 5.4);
    p.lineTo(micX + 6, mid + 9.9);
    p.close();
    return p.build();
  }, [micX, mid, barrelRight]);
  // Wire-mesh grille crosshatch (micspeaker handheld-mic idiom, scaled down).
  const micMesh = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    const gr = 11;
    for (const t of [-0.6, -0.2, 0.2, 0.6]) {
      const hw = gr * Math.sqrt(1 - t * t);
      p.addOval(Skia.XYWHRect(micX - hw, mid + gr * t - 1.5, hw * 2, 3), false, 1);
    }
    for (const t of [-0.5, 0, 0.5]) {
      const hh = gr * Math.sqrt(1 - t * t);
      p.addOval(Skia.XYWHRect(micX + gr * t - 1.5, mid - hh, 3, hh * 2), false, 1);
    }
    return p.build();
  }, [micX, mid]);

  return (
    <View style={{ width, height, flexDirection: 'row' }}>
      {/* The SOURCE — the shared SpeakerConeView, firing right into the air. */}
      <SpeakerConeView clock={clock} width={spkW * ts} height={height} visHz={visHz} amp={0.7} />
      <Canvas style={{ width: airW * ts, height, backgroundColor: BG }}>
        <Group transform={[{ scale: ts }]}>
        {/* Travel axis. */}
        <SkLine p1={{ x: waveX0, y: mid }} p2={{ x: waveX1, y: mid }} color="#1c1c22" strokeWidth={1.2} />
        {/* ── The air: glowing pressure wave (cos(ωt − kx) trace). ── */}
        <GlowStroke path={trace} color={WAVE} width={2} />
        {/* ── The mic: mesh grille ball + a longer gradient BARREL behind it. ── */}
        <Circle cx={micX} cy={mid} r={17} color={ACCENT_GREEN} opacity={0.1}>
          <BlurMask blur={10} style="normal" />
        </Circle>
        {/* The handle of a handheld dynamic (grille Ø51 → 22 px here, so
            0.43 px/mm): it TAPERS from Ø46 at the grille collar toward Ø25
            at the connector end, which runs out of the frame (art pass
            2026-10-10 — it was a straight 16-px tube). */}
        <Path path={micHandle}>
          <LinearGradient start={vec(micX + 5, mid - 10)} end={vec(micX + 5, mid + 10)} colors={[METAL_HI, METAL_MID, METAL_LO]} />
        </Path>
        <RoundedRect x={micX + 9.5} y={mid - 9.8} width={3.5} height={19.6} r={1.2} color="#2a2c33" />
        <SkLine p1={{ x: micX + 10, y: mid - 9.2 }} p2={{ x: barrelRight, y: mid - 5.6 }} color="#ffffff" strokeWidth={0.8} opacity={0.18} />
        <Circle cx={micX} cy={mid} r={11}>
          <RadialGradient c={vec(micX - 4, mid - 4)} r={19} colors={['#dde0e7', '#8a8c94', '#33343c']} />
        </Circle>
        <Path path={micMesh} color="#101116" style="stroke" strokeWidth={0.7} opacity={0.55} />
        <Circle cx={micX - 3.8} cy={mid - 4.2} r={2.6} color="#ffffff" opacity={0.4}>
          <BlurMask blur={2.5} style="normal" />
        </Circle>
        {/* Diaphragm riding the arriving pressure: green glow + crisp core. */}
        <Path path={diaphragm} color={ACCENT_GREEN} style="stroke" strokeWidth={5} opacity={0.35}>
          <BlurMask blur={4} style="normal" />
        </Path>
        <Path path={diaphragm} color={ACCENT_GREEN} style="stroke" strokeWidth={2.4} strokeCap="round" />
        <Vignette w={airW} h={h} />
        </Group>
      </Canvas>
    </View>
  );
}
