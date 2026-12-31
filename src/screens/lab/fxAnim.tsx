/**
 * fxAnim — the ANIMATED signal-flow heroes for the 12 effect labs (visual
 * standards 2026-07-29: living animations). ONE shared Skia scene, config
 * driven: an input wave travels left→right on a continuous phase clock,
 * enters the glowing EFFECT stage, and emerges transformed — with every
 * per-effect transformation computed from the SAME math the static fxViz
 * heroes plot (eqResponseDb / distShape / the TransferCurveGraph law / the
 * comb + phaser phase formulas), driven by the SAME param values that drive
 * the native DSP.
 *
 * HONESTY (§1.7): this is a TEACHING MODEL of the process, not a measurement —
 * carrier waves are drawn at slowed, visible spatial rates (audio-rate motion
 * cannot be rendered), while LFO rates (0.1–5 Hz) are genuinely renderable and
 * run at their true rate. Where the engine is running, the model's params are
 * the exact values being heard, and the dynamics stage glow is driven by the
 * LIVE measured GR. The host badges it accordingly; nothing here pretends to
 * be a measurement.
 *
 * GATING: this module imports '@shopify/react-native-skia' (and the
 * foundations viz clock, which does too). It is loaded ONLY through
 * FxLabScreen's requireFxAnim() — an inline require gated on the foundations
 * skiaGate probe — so pre-Skia clients never evaluate it and keep the static
 * fxViz heroes exactly as today.
 *
 * PERFORMANCE (standards rule 6): static geometry + curve tables in useMemo;
 * ALL per-frame work in worklet useDerivedValue (Skia path rebuilds on the UI
 * thread — no React re-renders); fixed node counts (≤4 dynamic paths per lab,
 * ≤12 canvas elements including chrome); parameter changes GLIDE (withTiming
 * shared values / phase-continuous usePhaseClock) so nothing snaps or strobes.
 */
import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  BlurMask,
  Canvas,
  DashPathEffect,
  Group,
  Line as SkLine,
  LinearGradient,
  Path,
  RoundedRect,
  Skia,
  vec,
} from '@shopify/react-native-skia';
import {
  Easing,
  useAnimatedReaction,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { distShape, eqResponseDb, type EqBandSpec } from '../../features/lab/fxViz';
import { useGuideRegion } from '../../features/lab/screenGuide/guideRegions';
import { eqBandMarkHz, eqCurvePoints, eqCurveX, eqCurveY } from './fxEqCurve';
import { usePhaseClock } from './foundations/viz';
import {
  CHORUS_GRAPH_DIV_MS,
  CHORUS_GRAPH_MAX_MS,
  CHORUS_GRAPH_MIN_MS,
  CHORUS_GRAPH_SAMPLES,
  CHORUS_GRAPH_SPAN_MS,
  SCOPE_DIV_MS,
  chorusDelayMs,
  chorusPitchText,
  chorusRangeText,
  chorusSlideCyclesPerFrame,
  scopeCopy,
  scopeDry,
  scopeOut,
  scopeWindowMs,
} from './chorusScope';
import {
  FLANGER_DB_FLOOR,
  FLANGER_DB_GRID,
  FLANGER_DB_TOP,
  FLANGER_F_MAX,
  FLANGER_GRAPH_DIV_MS,
  FLANGER_GRAPH_MAX_MS,
  FLANGER_GRAPH_MIN_MS,
  FLANGER_GRAPH_SAMPLES,
  FLANGER_GRAPH_SPAN_MS,
  flangerDelayMs,
  flangerDipsText,
  flangerHasNoDips,
  flangerMag,
  flangerRangeText,
} from './flangerScope';
import {
  PHASER_DB_FLOOR,
  PHASER_DB_GRID,
  PHASER_DB_TOP,
  PHASER_F_MAX,
  PHASER_F_MIN,
  PHASER_FS,
  PHASER_GRAPH_DIV_MS,
  PHASER_GRAPH_LINES_HZ,
  PHASER_GRAPH_MAX_HZ,
  PHASER_GRAPH_MIN_HZ,
  PHASER_GRAPH_SAMPLES,
  PHASER_GRAPH_SPAN_MS,
  PHASER_MIX,
  phaserCornerHz,
  phaserDipCount,
  phaserMag,
  phaserRangeText,
} from './phaserScope';
import {
  DIST_DB_FLOOR,
  DIST_DB_LINES,
  DIST_DB_TOP,
  DIST_F_MAX,
  DIST_F_MIN,
  DIST_HZ_MARKS,
  distAliasCount,
  distHarmonicCount,
  distNoteText,
  distPartsCached,
} from './distScope';
import { PHASE_F_MAX, PHASE_HZ_ROW, PHASE_TONE_HZ, phaseCurve, phaseMonoLeft, phaseParts, phasePeak, phaseToneText } from './phaseScope';
import { STEREO_BASS_HZ, STEREO_HZ_ROW, STEREO_SHARE_MAX, STEREO_TONE_HZ, stereoCurve, stereoHzFrac, stereoNoSideNote, stereoParts, stereoPeakOf, stereoSideShare, stereoSrcIsMono, stereoSrcIsSine, stereoToneText, type StereoSrc } from './stereoScope';
import { StageGlassUnitsH, useStageTextScale } from './rack/stageAspect';
import { compSineGrDb } from './compSineGr';
import { LOUDNESS_STOPS, WAVE_LEVEL_STOPS, levelColor } from '../../features/tools/levelColor';
import { COMP_CYCLE_MS, COMP_DRY_LEAD_MS, COMP_OUT_SPAN_MS, compGrLevelFrac } from './compBurstGr';
import {
  GATE_EVENT_MS,
  GATE_EVENT_PERIOD_MS,
  GATE_GR_MAX_DB,
  gateClickGrPeakDb,
  gateClickGrProfile,
  gateClickOutPeak,
  gateEventAmp,
  gateEventGrPeakDb,
  gateEventGrProfile,
  gateGrAt,
  gateGrLevelFrac,
  gateGrMin,
  gateLevelFrac,
  gateNoiseGrRun,
  gateNoiseLevelDb,
  gateNoiseStats,
} from './gateEventGr';
import {
  LIMIT_EVENT_MS,
  LIMIT_EVENT_PEAK_DB,
  LIMIT_EVENT_PERIOD_MS,
  LIMIT_GR_MAX_DB,
  limitClickGrPeakDb,
  limitClickGrProfile,
  limitClickOutPeak,
  limitEventAmp,
  limitEventGrPeakDb,
  limitEventGrProfile,
  limitGrAt,
  limitGrLevelFrac,
  limitGrMax,
  limitLevelFrac,
  limitNoiseGrPeakDb,
  limitNoiseGrRun,
  limitNoiseLevelDb,
  limitSteadyGrDb,
} from './limiterEventGr';
import { colors, fonts } from '../../theme/tokens';
import { fitValue } from '../../theme/legibility';
import { ECHO_SPAN_MS, echoSpacingFrac } from '../../features/lab/sliderMaps';
import { fmtSeconds, outSpanLabel, rebaseHitGrid, rulerStepMs, type ClickAnchor } from './fxClickTempo';

// Shared lab grammar (fxViz palette): amber = processed, dim = dry/reference,
// blue = the effect's internal copy (delayed/shifted voice).
const AMBER = colors.amber;
const BLUE = '#6fa8ff';
const DIM = '#9a9ca8';
const BG = '#0c0c0f';
const FRAME = '#262b36';
const ZERO = '#5a6376';
/** The compressor's THRESHOLD line and its key: a light dashed limit, so it
 *  never reads as the amber OUT (Compression pre-review 2026-12-01). */
const THR_LINE = 'rgba(226,230,238,.8)';
// The middle EFFECT divider bar + its label are GREEN (owner 2026-08-05) — the
// bar and the effect it represents read as one green "processor" element.
const STAGE_GREEN = colors.green; // #37e05f
const STAGE_GREEN_DK1 = '#1b4a29';
const STAGE_GREEN_DK2 = '#0a1a10';

const FLOW_H = 118;
/* FULL SCREEN (owner D35, 2026-09-30: "EVERYTHING in the drawing zooms with
 * the step"). Every flow is laid out in GLASS units — the width the hero has
 * on the rack's glass, FLOW_H tall — and painted through one
 * <Group transform={[{ scale: ts }]}> where ts = useStageTextScale() (1 on
 * the glass, rendered ÷ glass width in full screen). So a stroke, a blur, a
 * dash, a radius, a margin and the worklet paths all grow with the zoom step
 * at no per-frame cost, and the React Native <Text> labels laid over the
 * canvas (IN ▸ / ▸ OUT / the processor name) multiply their own points by the
 * same ts — the Skia trap in stageAspect.ts. */
/** The effect stage sits at this fraction of the width. */
const STAGE_FRAC = 0.42;
const PI2 = Math.PI * 2;

type SkPathT = ReturnType<typeof Skia.Path.Make>;

// ─────────────────────────────────────────────────────────── model types ──
/** The dynamics hero's input signal, chosen by the lab's SOURCE key. */
export type DynSignal =
  /** `ping` (D41 J4, 2026-11-01): draw each hit as the REAL CLICK — the
   *  generator's 5 ms Hann-windowed 1 kHz ping — instead of the 90 ms
   *  DRUM-HIT MODEL. The compressor uses it, so its drawing and its live GR
   *  meter run the same input. Ignored in gate mode (the gate and limiter
   *  drawings keep the drum model). */
  /** `windowScale` (owner 2026-11-25, click tempo): the window is a fixed
   *  number of beats — opening ÷ live BPM, 1 at the lab's own tempo. */
  | { kind: 'hits'; periodMs: number; ping?: boolean; windowScale?: number }
  | { kind: 'steady' }
  | { kind: 'noise' }
  /** The engine's TONE BURST (Generator.hpp GenMode::Burst): a 1 kHz tone,
   *  Hann-windowed over 50 ms, every 250 ms (owner 2026-12-02, "Yes, use
   *  BURST": long enough for every ATTACK setting to show). Compressor only. */
  | { kind: 'burst' };

/** Per-lab animation model — plain resolved numbers, built by each config's
 *  `anim(values)` mapping from the SAME values driving the audio. */
export type FxAnimModel =
  | { kind: 'eq'; bands: EqBandSpec[]; src?: FxSrc }
  | { kind: 'delay'; timeMs: number; feedback: number; mix: number; pingpong: boolean; dampHz: number; src: FxSrc }
  | { kind: 'reverb'; rt60: number; preDelayMs: number; mix: number; dampHz: number; src: FxSrc }
  | {
      kind: 'mod';
      flavor: 'chorus' | 'flanger';
      rateHz: number;
      depth: number;
      centerMs: number;
      mix: number;
      feedback: number;
      /** CHORUS: the frequency of the tone the scope shows (the sine source's
       *  own pitch; 440 Hz standing in for one component of a noise source).
       *  The copy's phase lag is then the TRUE 2π·f·τ the DSP produces — see
       *  ModFlow / chorusScope.ts. Omitted for the flanger (a spectrum hero). */
      srcHz?: number;
      /** The source is noise: the scope's tone is one component of it. */
      srcIsNoise?: boolean;
      /** FLANGER: which noise the spectrum hero shows (pink = flat). */
      spectrum?: 'pink' | 'white';
    }
  | { kind: 'phaser'; rateHz: number; depth: number; centerHz: number; stages: number; feedback: number; spectrum?: 'pink' | 'white' }
  | {
      kind: 'dynamics';
      mode: 'compressor' | 'gate' | 'limiter';
      thresholdDb: number;
      ratio: number;
      rangeDb: number;
      ceilingDb: number;
      makeupDb: number;
      /** Envelope time constants, in ms. ⚠️ These were MISSING until
       *  2026-09-11 (owner: "the waveforms in the compression lab do not look
       *  correct according to the settings I'm inputting"). Without them the
       *  hero applied the static transfer curve instantaneously at every
       *  point — i.e. it drew a ZERO-ATTACK, ZERO-RELEASE compressor, which is
       *  precisely the thing the lab exists to teach you a compressor is not.
       *  Changing the ENV tray moved nothing on screen. A hero badged "EXACT
       *  JS MIRROR OF THE DSP MATH" must mirror the envelope follower too —
       *  it is half of what a dynamics processor IS. */
      attackMs: number;
      releaseMs: number;
      /** GATE only: how long the gate stays open after the signal drops below
       *  the threshold, before it starts closing. Anti-chatter — and the gate
       *  lab teaches it (its chatter step), so the hero has to show it. 0
       *  elsewhere. */
      holdMs: number;
      /** What the lab's selected SOURCE puts into the processor (2026-10-16
       *  fix pass): a click → a hit every beat at the click's real tempo; a
       *  sine → a steady level (the limiter lab's default — constant GR); a
       *  noise → a level that jitters. Omitted ⇒ hits at 120 BPM. */
      signal?: DynSignal;
    }
  // srcIsNoise (2026-10-31): the source is noise. The drawing stays a sine
  // (label only), so the IN note must not call the noise a sine / a tone.
  | { kind: 'distortion'; type: 'hard' | 'soft' | 'tube'; driveDb: number; mix: number; srcHz?: number; oversampling?: boolean; srcIsNoise?: boolean }
  // bassMonoHz: the width lab's BASS-MONO crossover, 0 = off. Since 2026-12-05
  // the drawing follows it (StereoFlow: the SIDE through the 120 Hz high-pass,
  // and the graph's line bends).
  | { kind: 'stereo'; flavor: 'phase' | 'width'; widthPct: number; pan: number; invertR: boolean; delayRms: number; monoFold: boolean; monoIn?: boolean; srcIsNoise?: boolean; bassMonoHz?: number };

function stageLabel(model: FxAnimModel): string {
  switch (model.kind) {
    case 'eq': return 'EQ';
    case 'delay': return 'DELAY';
    case 'reverb': return 'REVERB';
    case 'mod': return model.flavor === 'chorus' ? 'CHORUS' : 'FLANGER';
    case 'phaser': return 'PHASER';
    case 'dynamics': return model.mode === 'compressor' ? 'COMP' : model.mode === 'gate' ? 'GATE' : 'LIMIT';
    case 'distortion': return 'DRIVE';
    // "M/S WIDTH" names what the green stage does in the width lab: L/R →
    // MID + SIDE, SIDE × width, back to L/R (art grading 2026-10-16: a bare
    // "WIDTH" slab read as an unexplained object).
    // "FLIP · DELAY" names what the phase lab's stage does to R: a polarity
    // flip and/or a delay (art grading 2026-10-16: a bare "PHASE" slab read
    // as an unexplained object). In words, as its keys FLIP R and DELAY R
    // read (owner 2026-11-15: "build waves 1 thru 3", D62 item PH-01; it was
    // the code "R: Ø · DLY").
    case 'stereo': return model.flavor === 'phase' ? 'FLIP · DELAY' : 'M/S WIDTH';
  }
}

// ──────────────────────────────────────────────────────── shared helpers ──
/**
 * THE CLICK TRAIN'S GRID (owner 2026-11-25, click tempo, D85). The delay,
 * reverb and dynamics heroes put a hit at every multiple of the period on a
 * clock that has run since the lab opened, so a tempo change moved hit k by
 * k·ΔP — after a minute that is many periods, and dragging the SOURCE lane
 * threw every hit about. Their worklets read [P, origin] from here instead:
 * hits sit at origin + k·P, and on a tempo change the newest hit at or
 * before now keeps its place (rebaseHitGrid) while the train re-spaces
 * around it. P and origin change together in one write, so no frame mixes
 * the old origin with the new period. The period is the model's (the live
 * source), never a preset. After a tempo change the history already on the
 * glass is redrawn at the new tempo (the drawing keeps no memory of the old).
 *
 * WHAT YOU SEE IS WHAT YOU HEAR (third pass, 2026-11-25). A CLICK is drawn
 * from FxLabScreen's ONE anchor (fxClickTempo ClickAnchor): the heard clicks
 * sit at t0 + k·P in WALL-CLOCK time, and the worklets read the wall clock
 * (performance.now(), the same steady clock as the JS thread's) every frame
 * — g[2] = 1. So a fresh hero (FULL SCREEN, a zoom step, OPEN DISPLAY) draws
 * the heard train from its first frame, and a lost focus or a stalled frame
 * never parts picture and sound: nothing is counted from this hero's own
 * frame time. The phase clock is still read, only so each frame redraws.
 * Other sources (a burst, a tone, noise) keep the drawing's own clock and
 * the rebase above — g[2] = 0.
 */
function useHitGrid(clock: SharedValue<number>, periodMs: number, anchor?: ClickAnchor): SharedValue<number[]> {
  const grid = useSharedValue<number[]>(anchor ? [anchor.periodMs, anchor.t0, 1] : [periodMs, 0, 0]);
  const at0 = anchor?.t0;
  const aP = anchor?.periodMs;
  useEffect(() => {
    if (at0 != null && aP != null) {
      grid.value = [aP, at0, 1];
      return;
    }
    const g = grid.value;
    if (g[2] === 1) {
      grid.value = [periodMs, 0, 0];
      return;
    }
    if (g[0] === periodMs) return;
    grid.value = [...rebaseHitGrid(g, periodMs, (clock.value / PI2) * 1000), 0];
  }, [at0, aP, periodMs, grid, clock]);
  return grid;
}

/** The drawing's "now" on the hit grid, ms: the wall clock minus the anchor
 *  for a CLICK (g[2] = 1), else the phase clock minus the grid's origin. The
 *  phase clock is passed in by every caller so the frame redraws. */
function hitNowMs(clockPhase: number, g: number[]): number {
  'worklet';
  const c = (clockPhase / PI2) * 1000;
  return (g[2] === 1 ? performance.now() : c) - g[1];
}

/** Worklet hash (foundations idiom) — deterministic shimmer, no RNG state. */
function hashW(n: number): number {
  'worklet';
  const s = Math.sin(n) * 43758.5453123;
  return s - Math.floor(s);
}

/* ── the dynamics hero's time domain ──────────────────────────────────────
 * Attack and release are TIME constants, so they can only be drawn against a
 * time axis. The hero's horizontal span IS time, and the input is a repeating
 * TRANSIENT, because against a slow swell a compressor tracks almost perfectly
 * whatever its time constants are — the test signal could not express the
 * parameter (2026-09-11).
 *
 * REWRITTEN 2026-10-16 (lab-art grading fix, Compression/Gate/Limiter 5.8–5.9):
 *  • ONE REAL TIME BASE across the whole strip. Signal time at x is
 *    t(x) = now − (x − stageX)·msPerPx: the stage is "now", the IN half is the
 *    signal about to arrive, the OUT half is what already left. Everything
 *    moves RIGHT at true speed (IN ▸ stage ▸ OUT, the family's grammar), so a
 *    hit seen on IN crosses the stage and arrives on OUT. Before, the carrier
 *    sine ran right while the hit envelope scrolled LEFT, and IN and OUT drew
 *    the SAME 900 ms side by side.
 *  • No cartoon carrier. At 900 ms per half no carrier cycle is resolvable,
 *    so the waveform is drawn the way a DAW draws an overview: min/max per
 *    pixel column — a filled envelope symmetric about the center line
 *    (feedback_never_stylized_audio).
 *  • LINEAR amplitude. The old meter-style dB→height map drew a −30 dB tail at
 *    half height. dB now lives only where it is labelled dB (the ladder, the
 *    transfer curve, the bezel).
 *  • The level is the source's: the hit peaks at the lab generator's −20 dBFS
 *    (was −8, which compressed at thresholds the caption says do nothing),
 *    hits arrive at the click's real tempo, a sine is a steady level, noise
 *    jitters. A hit decays exponentially in AMPLITUDE — a straight line in dB.
 */

/** The OUT half of the stage spans this much signal time. */
const DYN_WINDOW_MS = 900;
/** Hit amplitude time constant: a(t) = e^(−t/τ) — a drum-like ring. */
const DYN_DECAY_MS = 90;
/** The same decay in dB per ms (20·log10(e)/τ ≈ 8.69 dB per τ). */
const DYN_DB_PER_MS = 20 / (Math.LN10 * DYN_DECAY_MS);
/** The lab generators' level (fxLabConfigs SOURCE_PEAK_DB). */
const DYN_PEAK_DB = -20;
/** Bleed / noise floor between hits. */
const DYN_FLOOR_DB = -52;
/** The panel edge, in dBFS: the −20 dBFS source plus the +6 dB makeup chip —
 *  the loudest thing any dynamics lab can output, so nothing is ever drawn
 *  clipped at the edge that the audio does not clip. */
const DYN_TOP_DB = -14;
/** Follower sub-steps per pixel column (≈1.3 ms each): a 5 ms attack is about
 *  one pixel at this time scale, so the follower must run finer than the
 *  columns it is drawn into. */
const DYN_SUB = 4;

/** Input level (dBFS) at signal time tMs. kind: 0 hits · 1 steady · 2 noise. */
function dynLevelDb(tMs: number, kind: number, periodMs: number): number {
  'worklet';
  if (kind === 1) return DYN_PEAK_DB;
  if (kind === 2) {
    // Noise: a level that wanders a little under its peak, smooth over
    // ~6 ms blocks (deterministic in signal time, so it travels with the wave).
    const u = tMs / 6;
    const i = Math.floor(u);
    const f = u - i;
    const a = hashW(i * 1.37 + 3.1);
    const b = hashW((i + 1) * 1.37 + 3.1);
    // ~3 dB: a min/max overview of noise at ~4 ms a column barely moves
    // (audio-expert review 2026-10-16 — 8 dB exaggerated the GR movement).
    return DYN_PEAK_DB - 3 * (a + (b - a) * f);
  }
  const tb = tMs - Math.floor(tMs / periodMs) * periodMs;
  const db = DYN_PEAK_DB - DYN_DB_PER_MS * tb;
  return db > DYN_FLOOR_DB ? db : DYN_FLOOR_DB;
}

/* ── the REAL click (D41 J4, 2026-11-01) ──────────────────────────────────
 * The DRUM-HIT MODEL above drew the compressor clamping ~14 dB on a click the
 * live GR meter shows kicking ~5.5 dB: a 90 ms ring keeps the detector up far
 * longer than the generator's 5 ms ping does. With `signal.ping` the hit is
 * the ping itself — Generator.hpp GenMode::Click, `win · sin(2π·1000·t)` for
 * t < 5 ms, at the lab's −20 dBFS — walked on the engine's own 48 kHz sample
 * grid, so the drawn detector is the engine's detector, sample for sample. */
const PING_MS = 5;
/** The engine's sample period, ms (48 kHz). */
const PING_DT = 1000 / 48000;
/** Samples in one ping. */
const PING_N = 240;
/** The ping's peak amplitude: the lab generators' −20 dBFS. */
const PING_PEAK = Math.pow(10, DYN_PEAK_DB / 20);
/** THE SOUND EVENT: one 1 kHz note with a real ADSR shape (owner 2026-12-03:
 *  "the waveform traveling by should have a real ADSR shape to it and not a
 *  square on/sustain/off block moving across the screen"; picked "Real ADSR,
 *  true GR"), built like a struck note: a TRANSIENT and then a BODY (owner,
 *  the same day: "that way the 25 ms PUNCH setting shows the transient pass
 *  above and then compress the signal after it"). The LOUD START jumps to its
 *  peak in 10 ms, stays 15 ms and drops 8 dB in 15 ms (short, so it does not
 *  charge the GR up before the held part: owner, "im not seeing 100 ms (4x
 *  longer) look any different than 25 ms attack"); the HELD PART lasts to
 *  500 ms; the FADE takes 300 ms: 800 ms in all. The same shape, number for
 *  number, as compBurstGr.ts (compNoteAmp), which FxLabScreen plays (a test
 *  keeps the two in lockstep). Declared up here: worklets capture their
 *  constants when they are defined. */
const BURST_ON_MS = 800;
const NOTE_FADE_IN_MS = 10;
const NOTE_STEP_MS = 15;
const NOTE_DROP_AT = 25;
const NOTE_HOLD_AT = 40;
const NOTE_FADE_AT = 500;
const NOTE_HELD_DB = -28;
const NOTE_DROP_STEP_DB = -8;
const NOTE_FADE_STEP_DB = -1.7;
/** ONE BURST EVERY 3 SECONDS (owner 2026-12-02: "slow down the tempo, it is
 *  Way to fast for a new learner"; first "1 burst a second", then, the
 *  crossing still too fast to follow, "1 every 3 s"). The engine's own
 *  burst repeats every 250 ms, so FxLabScreen paces a sine instead (a source's
 *  `paceMs`, `paceOnMs` and `paceEnv`): it starts the tone every period,
 *  writes its level in 15 ms steps to give it the note's shape, and turns the
 *  generator OFF after 800 ms. */
/** The SOUND EVENT's NOW line (owner 2026-12-05): white, apart from every level color. */
const NOW_LINE = '#ffffff';
const BURST_PERIOD_MS = COMP_CYCLE_MS;
/** THE BURST TRAVELS THROUGH (owner 2026-12-02: the still close-up read as
 *  "an alternate view of the amber version"; picked "The burst travels
 *  through"). Every 3 s, as the burst sounds, it slides IN from the left,
 *  enters COMP and comes OUT amber and turned down, its GR dip travelling
 *  under it; then the box is empty until the next one. The sound event takes
 *  COMP_TRIP_MS to cross (the display no longer says "slow motion": with
 *  2.2 s of time across OUT the picture moves a little faster than the
 *  clock, so the words were not true). OUT is
 *  COMP_BURST_SPAN_MS of time wide, and IN uses the same scale. No NOW bar,
 *  no flashing COMP. */
const COMP_BURST_WIN_MS = 200;
const COMP_BURST_DIV_MS = 25;
/** OUT's time span on the SOUND EVENT: ONE fixed span for every RELEASE
 *  (owner 2026-12-03: "there is no visual difference between the length of
 *  120 ms and 500 ms RELEASE"). A span that grew with RELEASE made every tail
 *  fill the same share of OUT, erasing the very difference RELEASE makes. The
 *  span fits the 0.8 s note plus the longest tail (RELEASE 500 ms: GR is back
 *  under 0.5 dB about 2.0 s after the note starts), so a short RELEASE ends
 *  early and a long one stretches across. The argument is kept so a future
 *  lab can pass its own longest RELEASE. */
const COMP_BURST_SPAN_MS = COMP_OUT_SPAN_MS;
/** WHERE THE COMP BAR STANDS ON THE SOUND EVENT (owner 2026-12-05: "make sure the line never speeds up or slows
 *  down and is consitent speed across screen"): the white NOW line crosses the whole box at OUT's speed, so IN's
 *  left edge to OUT's left edge is COMP_DRY_LEAD_MS of it, and the note heard through the compressor starts just
 *  as the line reaches OUT. With IN from x 6, OUT from the bar + 10 to w − 6: (s + 4) = a·(w − 16 − s),
 *  a = lead / OUT's span. On a phone this is within a few units of STAGE_FRAC. */
function compBurstStageX(w: number): number {
  const a = COMP_DRY_LEAD_MS / COMP_BURST_SPAN_MS;
  return (a * (w - 16) - 4) / (1 + a);
}
function compBurstWinMs(_releaseMs: number): number {
  return COMP_BURST_SPAN_MS;
}
/** About eight faint divisions across OUT, on round times. */
function compBurstDivMs(winMs: number): number {
  for (const d of [25, 50, 100, 200, 250]) if (winMs / d <= 12) return d;
  return 500;
}

/** |x| of the ping, u ms after the hit starts (1 kHz → 2π·u with u in ms). */
function dynPingAbs(u: number): number {
  'worklet';
  if (u < 0 || u >= PING_MS) return 0;
  const win = 0.5 * (1 - Math.cos((2 * Math.PI * u) / PING_MS));
  return PING_PEAK * win * Math.abs(Math.sin(2 * Math.PI * u));
}

/** Linear amplitude (0..1 of the panel half-height) of a dBFS level. */
function dynLin(db: number): number {
  'worklet';
  const a = Math.pow(10, (db - DYN_TOP_DB) / 20);
  return a > 1 ? 1 : a;
}

/** THE COMPRESSOR'S WAVE BOX IS DRAWN IN dB (owner 2026-12-03: "the threshold
 *  on the left disappeared"; "the default should never make it hard to
 *  understand and see visually what is being described", rule 50). At true
 *  (linear) height THRESH −40 dB sat 1 px from the center line. Here height is
 *  level in dB: the center line is COMP_FLOOR_DB, the box edge COMP_TOP_DB
 *  (the −20 dBFS source plus the +12 dB MAKEUP maximum), so −40 dB sits about
 *  40% of the way up and a burst over it shows clearly. */
const COMP_FLOOR_DB = -60;
const COMP_TOP_DB = -8;
function compLevelFrac(lin: number): number {
  'worklet';
  if (lin <= 0) return 0;
  const f = (20 * Math.log10(lin) - COMP_FLOOR_DB) / (COMP_TOP_DB - COMP_FLOOR_DB);
  return f < 0 ? 0 : f > 1 ? 1 : f;
}

/* ── THE COMPRESSOR'S DISPLAY (owner review 2026-12-01) ───────────────────
 * Owner: "as ratio and speed are being adjusted below i see no change to the
 * display above showing results". The old picture was an overview of 900 ms:
 * the 5 ms CLICK was a one-pixel spike, so its height (the column's loudest
 * sample) barely moved, and the GR trace was 22 px for 20 dB. Two honest
 * changes, the same engine math (the detector below, sample by sample):
 *  1. THE WAVE BOX ZOOMS IN ON ONE CLICK (CompFlow). Each half shows the same
 *     COMP_ZOOM_MS of signal time, on one shared time base, like a scope
 *     triggered on the click (the Chorus scope does the same, "ms / DIV").
 *     IN is the click as it arrives, OUT the same click after the
 *     compressor, every 48 kHz sample. So the eye sees WHERE in the click the
 *     gain reduction starts (ATTACK), how far its back half is turned down
 *     (RATIO, THRESH), and whether the click starts already turned down
 *     (RELEASE carried over from the last click). Amplitude stays LINEAR: the
 *     click sits near the top of the scale, where linear shows a dB step more
 *     than a dB scale would (1 dB ≈ 12 % of the height at −20 dBFS).
 *  2. THE GR GRAPH IS TALLER, ON A 0–15 dB SCALE (every number the lesson
 *     quotes, 0 to 13 dB, fits), 3 units per dB (was 1.1), with 5 dB grid
 *     lines, and it SCROLLS AT THE CLICK'S TEMPO with NOW at the right, over
 *     DYN_WINDOW_MS × the tempo scale: long enough for RELEASE 500 ms to climb
 *     back. Deeper than 15 dB it lies on the floor and says so in words. */
/** The wave box, the gap, the GR strip: COMP_FLOW_H in all (fits the S glass). */
const COMP_WAVE_H = 90;
const COMP_GR_GAP = 3;
const COMP_GR_H = 64;
export const COMP_FLOW_H = COMP_WAVE_H + COMP_GR_GAP + COMP_GR_H;
/** THE TALL LAYOUT (owner 2026-12-03: "Yes, taller display"): on the M glass
 *  (198 units) the wave box and the GR graph both grow, so the note's shape
 *  and a small change (8:1 against 20:1) are easier to see, and the GR graph
 *  is labeled every 5 dB. A short phone gets the S glass from the rack and
 *  keeps the compact layout above. FxLabScreen mirrors the height
 *  (FX_COMP_FLOW_TALL_H; a test pins the two). */
const COMP_WAVE_TALL_H = 110;
const COMP_GR_TALL_H = 85;
const COMP_GR_PLOT_TALL_H = 66;
export const COMP_FLOW_TALL_H = COMP_WAVE_TALL_H + COMP_GR_GAP + COMP_GR_TALL_H;
/** The wave box's top row (IN / OUT chips, line keys) and bottom row (the
 *  note, the time scale): the waves swing between them, on their own line. */
const COMP_TOP_ROW = 22;
const COMP_BOT_ROW = 13;
/** Signal time each half shows: the 5 ms click plus a little silence. */
const COMP_ZOOM_MS = 5.6;
/** The GR graph: its 0 dB line, its height and the dB at its floor. */
const COMP_GR_Y0 = 6;
const COMP_GR_PLOT_H = 45;
/** The GR graph's floor (owner 2026-12-03: "why is the default more than
 *  −15 dB GR, it does not show the complete" curve). Rule 60: the scale is
 *  sized for the DEEPEST GR the controls can ask for, so no setting runs off
 *  the bottom: the −20 dBFS sound over THRESH −50 dB at 20:1 is 28.5 dB. It is
 *  also the range of the GR meter beside the display (FxLabScreen GrLadder
 *  maxDb 30): one quantity, one scale. The starting 15 dB sits at half height. */
const COMP_GR_MAX_DB = 30;
/** One time division on the GR graph. */
const COMP_GR_DIV_MS = 100;
/** The zoom's ms per division (its faint grid). */
const COMP_ZOOM_DIV_MS = 1;
/** Between beats the click fades to this faint ghost (the shape stays readable). */
const COMP_BEAT_GHOST = 0.18;
/** Beats in one sweep of the GR graph: one dip, its climb back, the next dip. */
const COMP_GR_BEATS = 2;
/** The GR graph's colors, top (0 dB) to its floor (owner 2026-12-03: "loud
 *  (0 dB) should be the same color as original highest peak"): each depth is
 *  coloured by the level the sound comes OUT at (compBurstGr
 *  compGrLevelFrac), so 0 dB is the burst's own peak colour and deeper is
 *  cooler. Was the meter ramp upside down: 0 dB blue, the floor red. */
const GR_BAR_STOPS = Array.from({ length: 9 }, (_, k) => ({ offset: k / 8, color: levelColor(compGrLevelFrac((k / 8) * COMP_GR_MAX_DB)) }));
/** The colour of the GR graph's 0 dB line: the source peak's own colour. The
 *  NO COMPRESSION line on OUT always takes it (owner 2026-12-03: "color the
 *  outer dashed line on the post compressor out side to match always the
 *  color of the 0dB line in GR below"). */
const GR_ZERO_COLOR = GR_BAR_STOPS[0].color;

/** The ping's SIGNED sample, u ms after the hit starts (dynPingAbs is |x|). */
function dynPingSigned(u: number): number {
  'worklet';
  if (u < 0 || u >= PING_MS) return 0;
  const win = 0.5 * (1 - Math.cos((2 * Math.PI * u) / PING_MS));
  return PING_PEAK * win * Math.sin(2 * Math.PI * u);
}

/** The drawing's NOISE model through the engine's detector and law, once
 *  settled: [the deepest GR (the readout on PINK NOISE), the mean GR (the
 *  zoomed noise on OUT)]. */
function dynNoiseGrDb(thrDb: number, ratio: number, atkMs: number, relMs: number): number[] {
  const dt = 0.5;
  const aA = 1 - Math.exp(-dt / Math.max(atkMs, 0.1));
  const aR = 1 - Math.exp(-dt / Math.max(relMs, 1));
  let env = 0;
  let top = 0;
  let sum = 0;
  let n = 0;
  for (let t = 0; t < 3000; t += dt) {
    const x = Math.pow(10, dynLevelDb(t, 2, 500) / 20);
    env += (x > env ? aA : aR) * (x - env);
    if (t >= 1500) {
      if (env > top) top = env;
      sum += dynGrDb(env, thrDb, ratio);
      n++;
    }
  }
  return [dynGrDb(top, thrDb, ratio), sum / n];
}

/** PINK NOISE, zoomed: a fixed ODD sum of partials, so each half is centered
 *  on its line (rule 37), from 360 Hz (two cycles in a half: nothing slow
 *  drags it off the line) to 4.8 kHz, each falling 3 dB per octave (pink).
 *  [radians per ms, amplitude]; seeded, so it never jumps between renders. */
const COMP_NOISE_PARTS: number[][] = (() => {
  const parts: number[][] = [];
  let seed = 0x2545f491;
  for (let k = 3; k <= 40; k++) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    const s = seed / 0x7fffffff;
    parts.push([2 * Math.PI * k * 0.12, ((s < 0.5 ? -1 : 1) * (0.4 + s)) / Math.sqrt(k)]);
  }
  return parts;
})();
/** The zoomed noise, u ms from the middle of a half, before scaling. */
function compNoiseRaw(u: number): number {
  let v = 0;
  for (const [wk, ak] of COMP_NOISE_PARTS) v += ak * Math.sin(wk * u);
  return v;
}
/** The scale that puts the noise's loudest sample within ±halfMs at the
 *  lab's −20 dBFS (its "loudest moments near −20 dBFS"). */
function compNoiseScale(halfMs: number): number {
  let pk = 1e-9;
  for (let i = 0; i <= 600; i++) pk = Math.max(pk, Math.abs(compNoiseRaw(-halfMs + (2 * halfMs * i) / 600)));
  return PING_PEAK / pk;
}

/** The engine's detector across [u, u + span) ms after a hit of the click
 *  train: [the level it ends on, the highest it reached]. Inside a ping, every
 *  48 kHz sample; between pings it only releases. */
function dynPingStep(env0: number, u0: number, span: number, periodMs: number, aAtk: number, aRel: number, relMs: number): number[] {
  'worklet';
  let env = env0;
  let top = env0;
  let u = u0;
  let rem = span;
  while (rem > 1e-9) {
    if (u >= periodMs) u -= periodMs;
    if (u < PING_MS) {
      const uEnd = u + rem < PING_MS ? u + rem : PING_MS;
      for (let j = Math.ceil(u / PING_DT - 1e-9); j < PING_N && j * PING_DT < uEnd - 1e-9; j++) {
        const xp = dynPingAbs(j * PING_DT);
        env += (xp > env ? aAtk : aRel) * (xp - env);
        if (env > top) top = env;
      }
      rem -= uEnd - u;
      u = uEnd;
    } else {
      const uEnd = u + rem < periodMs ? u + rem : periodMs;
      env *= Math.exp(-(uEnd - u) / relMs);
      rem -= uEnd - u;
      u = uEnd;
    }
  }
  return [env, top];
}

/** dB of reduction for a detector level: over × (1 − 1/ratio), as the engine. */
function dynGrDb(env: number, thrDb: number, ratio: number): number {
  'worklet';
  const over = 20 * Math.log10(env + 1e-12) - thrDb;
  return over > 0 ? over * (1 - 1 / ratio) : 0;
}

/** The kick the strip reaches once the click train has settled. */
function dynPingGrPeakDb(thrDb: number, ratio: number, atkMs: number, relMs: number, periodMs: number): number {
  const aAtk = 1 - Math.exp(-PING_DT / atkMs);
  const aRel = 1 - Math.exp(-PING_DT / relMs);
  const hits = Math.ceil((5 * relMs) / periodMs) + 2;
  let r = [0, 0];
  for (let i = 0; i < hits; i++) r = dynPingStep(r[0], 0, periodMs, periodMs, aAtk, aRel, relMs);
  return dynGrDb(r[1], thrDb, ratio);
}

/** THE CLICK THROUGH THE COMPRESSOR, the engine's walk sample by sample
 *  (Effects.hpp DynamicsEffect, as dynPingStep): the gain on each of the
 *  ping's PING_N samples, makeup included, once the click train has settled.
 *  The detector starts each click where the last one's RELEASE left it. */
function compClickGains(thrDb: number, ratio: number, atkMs: number, relMs: number, makeupDb: number, periodMs: number): number[] {
  'worklet';
  const atk = atkMs > 0.1 ? atkMs : 0.1;
  const rel = relMs > 1 ? relMs : 1;
  const aAtkP = 1 - Math.exp(-PING_DT / atk);
  const aRelP = 1 - Math.exp(-PING_DT / rel);
  const hits = Math.ceil((5 * rel) / periodMs) + 2;
  let env = 0;
  for (let i = 0; i < hits; i++) env = dynPingStep(env, 0, periodMs, periodMs, aAtkP, aRelP, rel)[0];
  const thrLin = Math.pow(10, thrDb / 20);
  const slope = 1 - 1 / (ratio > 1 ? ratio : 1);
  const mkLin = Math.pow(10, makeupDb / 20);
  const g: number[] = [];
  for (let j = 0; j < PING_N; j++) {
    const xp = dynPingAbs(j * PING_DT);
    env += (xp > env ? aAtkP : aRelP) * (xp - env);
    g.push((env > thrLin ? Math.exp(-slope * Math.log(env / thrLin)) : 1) * mkLin);
  }
  return g;
}

/** A run of the note's 15 ms level steps from `fromDb`: its amplitude `d` ms
 *  in. Each step is a straight line in amplitude (the engine's level glide). */
function noteStepped(d: number, fromDb: number, stepDb: number): number {
  'worklet';
  const k = Math.floor(d / NOTE_STEP_MS);
  const f = d / NOTE_STEP_MS - k;
  const a = Math.pow(10, (fromDb + k * stepDb) / 20);
  return a + (Math.pow(10, (fromDb + (k + 1) * stepDb) / 20) - a) * f;
}
/** THE SOUND EVENT's amplitude, u ms after it starts (compBurstGr.ts
 *  compNoteAmp, in lockstep): the jump to the peak (the engine's 10 ms
 *  fade-in), 15 ms at the peak, the drop to the held part, the held part, the
 *  fade. */
function burstEnv(u: number): number {
  'worklet';
  if (u < 0 || u >= BURST_ON_MS) return 0;
  if (u < NOTE_FADE_IN_MS) return (u / NOTE_FADE_IN_MS) * PING_PEAK;
  if (u < NOTE_DROP_AT) return PING_PEAK;
  if (u < NOTE_HOLD_AT) return noteStepped(u - NOTE_DROP_AT, DYN_PEAK_DB, NOTE_DROP_STEP_DB);
  if (u < NOTE_FADE_AT) return Math.pow(10, NOTE_HELD_DB / 20);
  return noteStepped(u - NOTE_FADE_AT, NOTE_HELD_DB, NOTE_FADE_STEP_DB);
}
/** THE SOUND EVENT THROUGH THE COMPRESSOR: the GR (dB) in each ms of one
 *  period. THE LAB'S MODEL (owner 2026-12-03: "The attack should change the
 *  SLOPE of the GR AND NOT the amount of GR"): the gain computer gives the GR
 *  the level calls for, (level − THRESH) × (1 − 1/RATIO) over THRESH, and that
 *  GR is smoothed in dB, ATTACK while it deepens and RELEASE while it climbs
 *  back. NOTHING HAPPENS UNTIL THE LEVEL GOES OVER THRESH (a hard knee), and
 *  the ATTACK time begins there (owner 2026-12-03: "attack time BEGINS then,
 *  once the threshold is passed"). The note's loud start is over in 40 ms, so
 *  at 50 ms PUNCH it gets through and the held part after it is turned down
 *  (the punch technique); at 0.5 ms FAST it is caught and flattened (peak
 *  control). RELEASE sets how fast the GR climbs back, after the loud start
 *  and after the note's end. (The engine's level
 *  detector, Effects.hpp, smooths the level instead of the GR: the native
 *  change is queued, must-do E5.) */
function compBurstGrProfile(thrDb: number, ratio: number, atkMs: number, relMs: number): number[] {
  'worklet';
  const atk = atkMs > 0.1 ? atkMs : 0.1;
  const rel = relMs > 1 ? relMs : 1;
  const ratV = ratio > 1 ? ratio : 1;
  const aAtk = 1 - Math.exp(-1 / atk);
  const aRel = 1 - Math.exp(-1 / rel);
  const prof: number[] = [];
  let g = 0;
  for (let m = 0; m < BURST_PERIOD_MS; m++) {
    const lvl = burstEnv(m + 0.5);
    const target = lvl > 0 ? dynGrDb(lvl, thrDb, ratV) : 0;
    g += (target > g ? aAtk : aRel) * (target - g);
    prof.push(g);
  }
  return prof;
}
/** The GR the profile gives at time t (ms), its deepest over [t0, t1]. */
function burstGrAt(prof: number[], t0: number, t1: number): number {
  'worklet';
  const P = BURST_PERIOD_MS;
  let g = 0;
  for (let t = Math.floor(t0); t <= Math.floor(t1); t++) {
    const v = prof[((t % P) + P) % P];
    if (v > g) g = v;
  }
  return g;
}

/** Where the sweep's NOW line is, 0..1 across the window: shifted a quarter
 *  window so the beats land at 1/4 and 3/4, never on the edges. */
function compSweepFrac(now: number, winMs: number): number {
  'worklet';
  const t = now + winMs * 0.25;
  return (((t % winMs) + winMs) % winMs) / winMs;
}
/** WHERE THE SOUND IS NOW (owner 2026-12-05: "the sound has an immediate fade, but the image shows a sustain
 *  portion before starting the release stage"; picked "NOW bar sweeps the note"). Each note is drawn WHOLE and
 *  still: on IN as it is, on OUT as it comes out of the compressor, both on OUT's time scale (time runs left to
 *  right), and a white NOW line sweeps through it in time with the sound. u is ms into the cycle. On IN, the DRY
 *  play: the ms into the note, or −1 when it is not playing. */
function compNowIn(u: number): number {
  'worklet';
  return u >= 0 && u < BURST_ON_MS ? u : -1;
}
/** …on OUT and the GR graph, the play through the compressor (COMP_DRY_LEAD_MS later): the ms into it, across
 *  the whole window (the note, then the RELEASE climb on the GR graph), or −1. */
function compNowOut(u: number, winMs: number): number {
  'worklet';
  const t = u - COMP_DRY_LEAD_MS;
  return t >= 0 && t < winMs ? t : -1;
}
/** THE NOW LINE NEVER LEAVES THE SCREEN (owner 2026-12-05: "makes sure moving white bar line continues all the
 *  way across screen left to right.. It should stay shown") AND NEVER CHANGES SPEED ("make sure the line never
 *  speeds up or slows down and is consitent speed across screen"). Its x at u ms into the cycle: one straight
 *  sweep from IN's left edge to OUT's right edge. The COMP bar stands where the line is COMP_DRY_LEAD_MS in
 *  (compBurstStageX), so IN to OUT's left edge is crossed at OUT's own speed (sPx): the line is on the dry note
 *  while it plays, reaches OUT as the note plays through the compressor, and reaches OUT's right edge as the
 *  cycle ends and the next note starts at the left. */
function compNowX(u: number, inX0: number, outX0: number, sPx: number, winMs: number): number {
  'worklet';
  if (u < COMP_DRY_LEAD_MS) return inX0 + ((outX0 - inX0) * (u < 0 ? 0 : u)) / COMP_DRY_LEAD_MS;
  const t = u - COMP_DRY_LEAD_MS;
  return outX0 + (t < winMs ? t : winMs) * sPx;
}
/** The whole note, still, from x0 (its start) to the right, sPx px per ms: each column at its loudest moment;
 *  with `prof`, turned down by the GR right then, plus MAKEUP (rule 59). */
function compNoteStill(
  p: SkPathT,
  x0: number,
  x1: number,
  sPx: number,
  A: number,
  mid: number,
  prof: number[] | null,
  mkDb: number,
): void {
  'worklet';
  const cols = Math.max(2, Math.floor(x1 - x0));
  const cw = (x1 - x0) / cols;
  const msPerCol = cw / sPx;
  for (let c = 0; c < cols; c++) {
    const u0 = c * msPerCol;
    if (u0 >= BURST_ON_MS) break;
    const m0 = Math.floor(u0);
    const m1 = u0 + msPerCol >= BURST_ON_MS ? BURST_ON_MS - 1 : Math.floor(u0 + msPerCol);
    let a = 0;
    for (let m = m0; m <= m1; m++) {
      let v = burstEnv(m + 0.5);
      if (prof !== null) v *= Math.pow(10, (mkDb - prof[m]) / 20);
      if (v > a) a = v;
    }
    if (a <= 0) continue;
    const x = x0 + (c + 0.5) * cw;
    const y = A * compLevelFrac(a);
    p.moveTo(x, mid - y);
    p.lineTo(x, mid + y);
  }
}
/**
 * One half of the wave box for the travelling CLICK (owner 2026-12-04: "there should be not static bars up top
 * while moving bars (sound image) moves by on top of the static ones... this is confusing"). The clicks used to
 * be drawn where they landed while a level-colored NOW bar swept over them, so a bar that looked like a click
 * moved across clicks that stood still. Now each click travels left to right, IN then OUT, exactly as the sound
 * event does, and nothing stands still: the time at path position P (px from IN's left edge, COMP's gap left
 * out) is now − P × msPerPx, and a click is drawn in the column that holds a beat.
 */
function compClickTape(p: SkPathT, x0: number, x1: number, seg0: number, now: number, msPerPx: number, pk: number, periodMs: number, A: number, mid: number): void {
  'worklet';
  const cols = Math.max(2, Math.floor(x1 - x0));
  const cw = (x1 - x0) / cols;
  const msPerCol = cw * msPerPx;
  const y = A * compLevelFrac(pk);
  if (y <= 0) return;
  for (let c = 0; c < cols; c++) {
    const t = now - (seg0 + (c + 0.5) * cw) * msPerPx;
    const u = t - Math.round(t / periodMs) * periodMs; // ms from the nearest beat
    if (u < -msPerCol / 2 || u >= msPerCol / 2) continue;
    const x = x0 + (c + 0.5) * cw;
    p.moveTo(x, mid - y);
    p.lineTo(x, mid + y);
  }
}
/** One half of the compressor's wave box on the sweep: a column per unit, the
 *  loudest sample in it drawn as a line through the center (how a DAW draws a
 *  short hit at this zoom), only behind the NOW line. Each column keeps the
 *  time the NOW line wrote it, so a click stays where it landed.
 *  kind: 0 the CLICK, 1 a SINE, 2 NOISE. */
function compSweepHalf(
  p: SkPathT,
  x0: number,
  x1: number,
  now: number,
  winMs: number,
  pk: number,
  kind: number,
  periodMs: number,
  A: number,
  mid: number,
  topLin: number,
  prof: number[] | null,
  mkDb: number,
): void {
  'worklet';
  const cols = Math.max(2, Math.floor(x1 - x0));
  const cw = (x1 - x0) / cols;
  const fNow = compSweepFrac(now, winMs);
  const start = now - fNow * winMs; // when this sweep began
  // NO GAP AHEAD OF THE NOW BAR (owner 2026-12-06, "fix the sine gap", then "Remove it on NOISE"): a blank strip
  // ahead of the NOW bar read as a break in a steady sound. The SINE and NOISE sweep unbroken.
  const msPerCol = winMs / cols;
  for (let c = 0; c < cols; c++) {
    const fc = (c + 0.5) / cols;
    const t = fc <= fNow ? start + fc * winMs : start - winMs + fc * winMs;
    let a = pk;
    if (kind === 0) {
      const u = t - Math.round(t / periodMs) * periodMs; // ms from the nearest beat
      a = u >= -msPerCol / 2 && u < msPerCol / 2 ? pk : 0;
    } else if (kind === 2) a = pk * Math.pow(10, (dynLevelDb(t, 2, periodMs) - DYN_PEAK_DB) / 20);
    else if (kind === 3) {
      // THE BURST: its envelope at its loudest moment in this column; on OUT
      // turned down by the GR the engine applies right then, plus MAKEUP.
      const u0 = (((t - msPerCol / 2) % periodMs) + periodMs) % periodMs;
      a = burstEnv(u0 + msPerCol / 2);
      if (prof !== null && a > 0) a *= Math.pow(10, (mkDb - burstGrAt(prof, t - msPerCol / 2, t + msPerCol / 2)) / 20);
    }
    if (a <= 0) continue;
    const x = x0 + (c + 0.5) * cw;
    const y = A * compLevelFrac(a);
    p.moveTo(x, mid - y);
    p.lineTo(x, mid + y);
  }
}

/** Mirror of fxViz TransferCurveGraph's outAt — keep in lockstep (the transfer
 *  law is not exported there; same three shapes, same numbers). */
function transferDb(
  dbIn: number,
  mode: 'compressor' | 'gate' | 'limiter',
  thr: number,
  ratio: number,
  range: number,
  ceil: number,
  makeup: number,
): number {
  'worklet';
  if (mode === 'compressor') {
    const over = dbIn - thr;
    return (over > 0 ? thr + over / Math.max(ratio, 1) : dbIn) + makeup;
  }
  if (mode === 'limiter') return Math.min(dbIn, ceil);
  return dbIn < thr ? Math.max(dbIn + range, -90) : dbIn;
}

/** Linear-interp lookup into a one-cycle table (u in cycles, wraps). */
function tabAt(tab: number[], u: number): number {
  'worklet';
  const t = u - Math.floor(u);
  const x = t * (tab.length - 1);
  const i = Math.floor(x);
  const f = x - i;
  const a = tab[i];
  const b = tab[i + 1 < tab.length ? i + 1 : 0];
  return a + (b - a) * f;
}

/** Eased parameter glide: chip presses never snap the drawing (standards rule
 *  4) — the worklets read this shared value every frame. */
function useGlide(target: number, ms = 300): SharedValue<number> {
  const sv = useSharedValue(target);
  useEffect(() => {
    sv.value = withTiming(target, { duration: ms, easing: Easing.out(Easing.cubic) });
  }, [target, ms, sv]);
  return sv;
}

/** Vertical MIDI amplitude gradient for a zero-centred waveform (loudness
 *  standard): blue at the mid line → green/yellow/orange → red at ±full scale.
 *  Mapped over the panel height so the colour tracks true level (owner
 *  2026-08-05: amplitude on the flow waves reads in the MIDI schema). */
function WaveMidiGradient({ h, y0 = 0, y1 = h }: { h: number; y0?: number; y1?: number }) {
  // y0..y1 = where +full scale and −full scale sit (default: the panel edges).
  return (
    <LinearGradient
      start={vec(0, y0)}
      end={vec(0, y1)}
      colors={WAVE_LEVEL_STOPS.map((s) => s.color)}
      positions={WAVE_LEVEL_STOPS.map((s) => s.offset)}
    />
  );
}

/** Glow + crisp double-stroke for an animated path (house GlowStroke idiom).
 *  When `gradH` is given the crisp stroke is coloured by the MIDI amplitude
 *  gradient (level → colour) instead of the flat role colour. */
function FlowGlow({
  path,
  color = AMBER,
  width = 2.2,
  opacity = 1,
  gradH,
  gradY,
}: {
  path: SharedValue<SkPathT>;
  color?: string;
  width?: number;
  opacity?: number;
  gradH?: number;
  /** Where ±full scale sit, when that is not the panel edges. */
  gradY?: [number, number];
}) {
  return (
    <>
      <Path path={path} color={color} style="stroke" strokeWidth={width * 2.6} strokeCap="round" strokeJoin="round" opacity={0.22 * opacity}>
        <BlurMask blur={width * 2.2} style="normal" />
      </Path>
      <Path path={path} color={gradH != null ? undefined : color} style="stroke" strokeWidth={width} strokeCap="round" strokeJoin="round" opacity={opacity}>
        {gradH != null ? <WaveMidiGradient h={gradH} y0={gradY?.[0]} y1={gradY?.[1]} /> : null}
      </Path>
    </>
  );
}

/** The shared scene: plot panel, zero line, the glowing EFFECT stage the
 *  signal passes through, and IN/OUT labels. `glow` (0..1) drives the stage
 *  halo — the dynamics labs feed it the LIVE measured GR. */
function FlowScene({
  w,
  h,
  label,
  glow,
  note,
  noteColor,
  legend,
  zeroY,
  overlay,
  stageAt,
  children,
}: {
  w: number;
  h: number;
  label: string;
  glow?: SharedValue<number>;
  /** Where the stage bar stands (glass units); default w × STAGE_FRAC. */
  stageAt?: number;
  /** A small key at the bottom-left naming what an overlay is (the EQ
   *  curve) or what the IN signal is. RN text over Skia: its points grow by
   *  ts like IN/OUT. Green by default (it names the stage's curve). */
  note?: string;
  noteColor?: string;
  /** Trace key at the bottom-right ("L" amber · "R" blue) for two-trace
   *  scenes, so each coloured line is named on the drawing. */
  legend?: { label: string; color: string }[];
  /** Where the zero line runs (default the middle); null = the scene draws
   *  its own reference lines (spectrum halves, ping-pong lanes). */
  zeroY?: number | null;
  /** RN labels laid over the canvas (GlassText) — rulers, axis ticks. */
  overlay?: ReactNode;
  children: ReactNode;
}) {
  const stageX = stageAt ?? w * STAGE_FRAC;
  // (w, h) are GLASS units; the box on screen is (w, h) × ts — see FLOW_H.
  const ts = useStageTextScale();
  const glowOp = useDerivedValue(
    () => (glow ? 0.1 + Math.min(Math.max(glow.value, 0), 1) * 0.42 : 0.12),
    [glow],
  );
  return (
    <View style={{ width: w * ts, height: h * ts }}>
      <Canvas style={{ position: 'absolute', width: w * ts, height: h * ts }}>
        <Group transform={[{ scale: ts }]}>
        <RoundedRect x={0} y={0} width={w} height={h} r={8} color={BG} />
        {zeroY === null ? null : (
          <SkLine p1={{ x: 4, y: zeroY ?? h / 2 }} p2={{ x: w - 4, y: zeroY ?? h / 2 }} color={ZERO} strokeWidth={1.1} />
        )}
        {children}
        {/* The effect stage — the signal visibly passes THROUGH it. GREEN: the
            bar and its label are one green "processor" element (owner 2026-08-05). */}
        <RoundedRect x={stageX - 13} y={4} width={26} height={h - 8} r={8} color={STAGE_GREEN} opacity={glowOp}>
          <BlurMask blur={13} style="normal" />
        </RoundedRect>
        <RoundedRect x={stageX - 6} y={7} width={12} height={h - 14} r={5}>
          <LinearGradient start={vec(stageX - 6, 7)} end={vec(stageX + 6, h - 7)} colors={[STAGE_GREEN_DK1, STAGE_GREEN_DK2]} />
        </RoundedRect>
        <RoundedRect x={stageX - 6} y={7} width={12} height={h - 14} r={5} color="rgba(55,224,95,.7)" style="stroke" strokeWidth={1.2} />
        <RoundedRect x={0.5} y={0.5} width={w - 1} height={h - 1} r={7.5} color={FRAME} style="stroke" strokeWidth={1} />
        </Group>
      </Canvas>
      {/* Emphasized IN / OUT labels (owner 2026-08-05) — larger, bold, chipped.
          RN text over Skia: its points and chip grow by ts themselves. */}
      <Text style={[flowStyles.io, ioScaled(ts), { left: 6 * ts, top: 4 * ts }]}>IN ▸</Text>
      <Text style={[flowStyles.io, ioScaled(ts), { right: 6 * ts, top: 4 * ts }]}>▸ OUT</Text>
      {/* Processor name written VERTICALLY along the green divider bar. */}
      <Text
        style={[
          flowStyles.stageLbl,
          { fontSize: 12 * ts, letterSpacing: 2 * ts, left: (stageX - 45) * ts, top: (h / 2 - 9) * ts, width: 90 * ts },
        ]}
      >
        {label}
      </Text>
      {note ? (
        <Text style={[flowStyles.note, { fontSize: 10 * ts, left: 8 * ts, bottom: 3 * ts }, noteColor ? { color: noteColor } : null]}>{note}</Text>
      ) : null}
      {legend ? (
        <View style={[flowStyles.legend, { right: 8 * ts, bottom: 3 * ts, gap: 8 * ts }]}>
          {legend.map((k) => (
            <Text key={k.label} style={[flowStyles.legendTxt, { fontSize: 11 * ts, color: k.color }]}>
              {'— '}
              {k.label}
            </Text>
          ))}
        </View>
      ) : null}
      {overlay}
    </View>
  );
}

/** The IN/OUT chip's point-sized parts at the stage text scale. */
function ioScaled(ts: number) {
  return { fontSize: 14 * ts, letterSpacing: 1.4 * ts, paddingHorizontal: 4 * ts, borderRadius: 3 * ts };
}

// ───────────────────────────────────────────────────────────── EQ flow ──
// ONE STEADY TEST TONE (owner 2026-12-01, pick A). History: a 3-tone composite
// (150 Hz · 1 kHz · 6 kHz) drifted off the center line ("two center lines …
// does not look real"); three lanes and bar charts were "new concepts" the
// owner rejected ("no new concepts of how it looks/works"; "RESPECT the
// center line"). Now the box looks like every other lab: a gray tone goes IN,
// through the green EQ stage, and comes OUT on the SAME center line — taller
// when the band turns 1 kHz up, shorter when it turns it down, by the exact
// linear gain eqResponseDb gives at 1 kHz. The EQ CURVE strip below shows the
// whole band, with one dot at the tone.
// Round 3 (lab-art grading 2026-10-16) still holds: the curve has its OWN
// strip under the wave box, and the box spans a true time window.
// THE TEST TONE SITS AT THE BAND'S CENTER FREQUENCY (owner 2026-12-01: "when
// moving the gain the upper display waveform on the post EQ out does not
// reflect with height change corresponding to gain adjustments"): a fixed
// 1 kHz tone ignored GAIN whenever the band sat elsewhere. Now OUT is always
// the gain the band gives its own center (its cutoff on a pass filter), so
// every GAIN move shows. EQ_TONE_HZ is only the fallback for no single band.
const EQ_TONE_HZ = 1000;
/** Whole cycles the wave box shows across its width for a SINE source (no
 *  time axis is drawn, so the window follows the tone). */
const EQ_TONE_CYCLES = 8;
/** A noise source: whole-cycle partials of EQ_NOISE_F0 across the window (its
 *  period), from EQ_NOISE_F0 up to EQ_NOISE_PARTIALS × EQ_NOISE_F0. */
const EQ_NOISE_F0 = 125;
const EQ_NOISE_PARTIALS = 40;
type EqPartial = { f: number; k: number; a: number; ph: number };
/** The partials a source is drawn from (radians per glass unit, amplitude,
 *  fixed phase). Seeded so the drawing never jumps between renders. */
function eqPartials(src: FxSrc | undefined, w: number): EqPartial[] {
  if (src?.kind === 'tone') return [{ f: src.hz, k: (PI2 * EQ_TONE_CYCLES) / w, a: 1, ph: 0 }];
  const pink = !(src?.kind === 'noise' && src.color === 'white');
  const out: EqPartial[] = [];
  let seed = 0x2545f491;
  // Cycles across the panel: the window is one EQ_NOISE_F0 period per
  // EQ_NOISE_WINDOW_CYCLES, so partial n shows n × that many cycles.
  for (let n = 1; n <= EQ_NOISE_PARTIALS; n++) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    const ph = (seed / 0x7fffffff) * PI2;
    out.push({ f: n * EQ_NOISE_F0, k: (PI2 * n * 2) / w, a: pink ? 1 / Math.sqrt(n) : 0.45, ph });
  }
  return out;
}
/** The highest |sum| over one window (sampled), for scaling IN. */
function eqPeak(parts: EqPartial[], gains: number[] | null): number {
  if (parts.length === 1) return parts[0].a * (gains ? gains[0] : 1);
  let m = 1e-6;
  const T = PI2 / parts[0].k; // the fundamental's period, glass units
  for (let i = 0; i < 400; i++) {
    const x = (T * i) / 400;
    let v = 0;
    for (let j = 0; j < parts.length; j++) v += parts[j].a * (gains ? gains[j] : 1) * Math.sin(parts[j].k * x + parts[j].ph);
    m = Math.max(m, Math.abs(v));
  }
  return m;
}
const TRAVEL_PX_PER_RAD = 13;
/** IN height as a share of the box's half-height. Linear and honest: +12 dB
 *  (×4) reaches the full half-height, −12 dB (×¼) is a quarter of IN. */
const EQ_TONE_IN = 0.24;
/** The curve strip's height (glass units) and the gap above it. The wave box
 *  keeps FLOW_H - 47; the LABELED strip (owner 2026-12-01: "EQ curve needs Hz
 *  range numbers below since this is like a RTA") makes the EQ hero taller. */
const EQ_STRIP_H = 92;
const EQ_STRIP_GAP = 3;
const EQ_WAVE_H = FLOW_H - 44 - EQ_STRIP_GAP;
/** The whole EQ drawing on a phone, and the glass height over which it grows
 *  to fill (the phone's M glass draws 198 units; a tablet's is taller). */
const EQ_FLOW_H = EQ_WAVE_H + EQ_STRIP_GAP + EQ_STRIP_H;
const EQ_FILL_OVER = 210;
/** The strip's ± dB: the lab's GAIN tops out at ±12 dB, which fills it. */
const EQ_STRIP_RANGE_DB = 12;
// Owner 2026-12-01: the line graph is the FREQUENCY GRAPH ("EQ curves" are the
// filter shapes: cut, pass, band-pass, shelf, bell).
const EQ_STRIP_TITLE = 'FREQUENCY GRAPH: how much each frequency is turned up or down';
/** The strip's layout (glass units): left words gutter, plot top / bottom. */
const EQ_GUT = 58;
const EQ_PT = 17;
const EQ_PB = 60;
/** The RTA-style frequency row under the curve. */
const EQ_HZ_ROW: readonly (readonly [number, string])[] = [
  [20, '20'], [50, '50'], [100, '100'], [200, '200'], [500, '500'],
  [1000, '1k'], [2000, '2k'], [5000, '5k'], [10000, '10k'], [20000, '20k'],
];

function EqFlow({ w, h, active, label, bands, src }: { w: number; h: number; active: boolean; label: string; bands: EqBandSpec[]; src?: FxSrc }) {
  const ts = useStageTextScale();
  void h;
  // A TALLER GLASS IS FILLED (owner 2026-12-03, on the Compression display at
  // tablet width: "Yes, fill it"; then for the other effect labs: "Yes, fill
  // them"). The EQ lab asks for the M glass; on a tablet or a desktop window
  // the rack gives that glass a share of the window's height, and this
  // 166-unit drawing sat between two empty bands. Over the phone's M glass
  // (198 units) the wave box and the FREQUENCY GRAPH grow in their own
  // proportion to fill it; the graph's plot takes the extra height, its
  // word rows keep their size. On a phone nothing changes.
  const glassH = useContext(StageGlassUnitsH);
  const fillH = glassH > EQ_FILL_OVER ? Math.floor(glassH) : EQ_FLOW_H;
  const hw = fillH > EQ_FLOW_H ? Math.round((fillH - EQ_STRIP_GAP) * (EQ_WAVE_H / (EQ_WAVE_H + EQ_STRIP_H))) : EQ_WAVE_H; // the wave box
  const stageX = w * STAGE_FRAC;
  const phase = usePhaseClock(active, 0.5);
  // The gain the band gives the tone — the EXACT fxViz curve math, linear.
  // THE SOURCE IS WHAT IT DRAWS (owner 2026-12-01: "with different source the
  // top display signal does not reflect. it stays looking like a sine wave").
  // SINE: that sine; OUT is it times the band's exact gain at its frequency.
  // PINK / WHITE NOISE: a sum of whole-cycle partials across the band of
  // frequencies (pink falls 3 dB per octave, white is flat), each times the
  // band's gain at its own frequency — so a boost adds that part of the
  // spectrum, a HIGH-PASS strips the slow swings. Every partial is a whole
  // number of cycles over the window, so the wave stays centered on the line.
  const parts = useMemo(() => eqPartials(src, w), [src, w]);
  const gains = useMemo(() => parts.map((pt) => Math.min(Math.pow(10, eqResponseDb(bands, pt.f) / 20), 4)), [parts, bands]);
  // THE RESPONSE CURVE (owner hold #27, 2026-10-14: it must be on the display)
  // in its own strip: 20 Hz → 20 kHz across, 0 dB on the strip's zero line,
  // from eqResponseDb on the SAME band the DSP runs. The dot is the wave's
  // tone: the gain the curve gives it is how much louder or quieter it is on OUT.
  // LABELED (owner 2026-12-01: "not explained ... I have no idea what you are
  // trying to show with the green line"): the strip says what it is, LOUDER /
  // NO CHANGE / QUIETER, an RTA-style Hz row, LOW / MIDS / HIGH, and names
  // the dot "the test tone".
  const sh = fillH - EQ_STRIP_GAP - hw;
  /** The plot's bottom: the rows of words under it keep their height. */
  const pb = EQ_PB + (sh - EQ_STRIP_H);
  const x0 = EQ_GUT;
  const x1 = w - 12;
  const mid = (EQ_PT + pb) / 2;
  const halfH = (pb - EQ_PT) / 2;
  // THE DOT is the band's CENTER FREQUENCY, the middle of the band (owner
  // 2026-12-01); on a pass filter, its cutoff. It sits on the line there.
  const centerHz = bands.length === 1 ? bands[0].freq : EQ_TONE_HZ;
  const centerDb = eqResponseDb(bands, centerHz);
  const dotX = eqCurveX(centerHz, x0, x1);
  const dotY = eqCurveY(centerDb, mid, halfH, EQ_STRIP_RANGE_DB);
  const isPass = bands.length === 1 && (bands[0].type === 'highPass' || bands[0].type === 'lowPass');
  const curve = useMemo(() => {
    const centre = bands.length === 1 ? bands[0].freq : undefined;
    const pts = eqCurvePoints((f) => eqResponseDb(bands, f), x0, x1, mid, halfH, centre, EQ_STRIP_RANGE_DB);
    // A pass filter keeps falling past the graph's floor (owner 2026-12-01:
    // clamped at the floor, HIGH-PASS and LOW-PASS "go flat and therefore look
    // like shelf EQs"). The line runs down OFF the graph instead of riding
    // along its bottom edge.
    const floor = -EQ_STRIP_RANGE_DB;
    const lineB = Skia.PathBuilder.Make();
    let pen = false;
    let clipped = false;
    for (let i = 0; i < pts.length; i++) {
      const pt = pts[i];
      if (pt.db >= floor) {
        if (!pen) {
          if (i > 0) lineB.moveTo(pt.x, pb);
          else lineB.moveTo(pt.x, pt.y);
          if (i > 0) lineB.lineTo(pt.x, pt.y);
          pen = true;
        } else lineB.lineTo(pt.x, pt.y);
      } else {
        clipped = true;
        if (pen) lineB.lineTo(pt.x, pb);
        pen = false;
      }
    }
    const line = lineB.build();
    const area = clipped ? Skia.Path.Make() : line.copy();
    if (!clipped) {
      area.lineTo(x1, mid);
      area.lineTo(x0, mid);
      area.close();
    }
    const dots = Skia.PathBuilder.Make();
    dots.addCircle(dotX, dotY, 3);
    const ticks = Skia.PathBuilder.Make();
    for (const [f] of EQ_HZ_ROW) {
      const x = eqCurveX(f, x0, x1);
      ticks.moveTo(x, EQ_PT);
      ticks.lineTo(x, pb + 2);
    }
    // Where the band is (owner 2026-11-25, audit B17): at GAIN 0 dB the curve is
    // flat, so a short amber centre line shows FREQ on the strip whatever the gain.
    const markHz = eqBandMarkHz(bands);
    const mark = Skia.PathBuilder.Make();
    if (markHz != null) {
      const x = eqCurveX(markHz, x0, x1);
      for (let y = EQ_PT; y < pb; y += 6) {
        mark.moveTo(x, y);
        mark.lineTo(x, Math.min(pb, y + 3));
      }
    }
    return { line, area, dots: dots.build(), ticks: ticks.build(), mark: mark.build() };
  }, [bands, x0, x1, mid, halfH, dotX, dotY, pb]);
  // The walk lights these by name (spots.ts free-form dotted ids): the drawing
  // says where its own parts are, so the spots stay right at every size.
  const waveRef = useRef<View>(null);
  const inRef = useRef<View>(null);
  const outRef = useRef<View>(null);
  const graphRef = useRef<View>(null);
  const centerRef = useRef<View>(null);
  useGuideRegion('eq.wave', waveRef);
  useGuideRegion('eq.in', inRef);
  useGuideRegion('eq.out', outRef);
  useGuideRegion('eq.graph', graphRef);
  useGuideRegion('eq.center', centerRef);
  /** A label over the strip: glass units in, points x ts out. */
  const lbl = (left: number, top: number, width: number, align: 'left' | 'center' | 'right') => ({
    left: left * ts, top: top * ts, width: width * ts, textAlign: align, fontSize: 9 * ts,
  });
  // IN at EQ_TONE_IN of the half-height at its own peak; OUT on the SAME scale
  // (honest: +12 dB broadband is ×4, which still fits the half-height).
  const A = ((hw / 2 - 6) * EQ_TONE_IN) / eqPeak(parts, null);
  const ks = useMemo(() => parts.map((pt) => pt.k), [parts]);
  const amps = useMemo(() => parts.map((pt) => pt.a), [parts]);
  const phs = useMemo(() => parts.map((pt) => pt.ph), [parts]);

  const inPath = useDerivedValue(() => {
    const s = phase.value * TRAVEL_PX_PER_RAD;
    const p = Skia.PathBuilder.Make();
    const x0 = 6;
    const x1 = stageX - 10;
    const N = Math.ceil((x1 - x0) / 1);
    for (let i = 0; i <= N; i++) {
      const x = x0 + ((x1 - x0) * i) / N;
      let v = 0;
      for (let j = 0; j < ks.length; j++) v += amps[j] * Math.sin(ks[j] * (x - s) + phs[j]);
      const y = hw / 2 - A * v;
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [phase, stageX, w, hw, ks, amps, phs, A]);

  const outPath = useDerivedValue(() => {
    const s = phase.value * TRAVEL_PX_PER_RAD;
    const p = Skia.PathBuilder.Make();
    const x0 = stageX + 10;
    const x1 = w - 6;
    const N = Math.ceil((x1 - x0) / 1);
    for (let i = 0; i <= N; i++) {
      const x = x0 + ((x1 - x0) * i) / N;
      let v = 0;
      for (let j = 0; j < ks.length; j++) v += amps[j] * gains[j] * Math.sin(ks[j] * (x - s) + phs[j]);
      const y = hw / 2 - A * v;
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [phase, stageX, w, hw, ks, amps, phs, gains, A]);

  return (
    <View>
      <View ref={waveRef} collapsable={false}>
        <FlowScene w={w} h={hw} label={label}>
          <Path path={inPath} color={DIM} style="stroke" strokeWidth={1.2} opacity={0.9} />
          <FlowGlow path={outPath} width={1.6} />
        </FlowScene>
        <View ref={inRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: (stageX - 8) * ts, height: hw * ts }} />
        <View ref={outRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: (stageX + 8) * ts, top: 0, width: (w - stageX - 8) * ts, height: hw * ts }} />
      </View>
      <View ref={graphRef} collapsable={false} style={{ width: w * ts, height: sh * ts, marginTop: EQ_STRIP_GAP * ts }}>
        <Canvas style={{ position: 'absolute', width: w * ts, height: sh * ts }}>
          <Group transform={[{ scale: ts }]}>
            <RoundedRect x={0} y={0} width={w} height={sh} r={6} color={BG} />
            <Path path={curve.ticks} color={FRAME} style="stroke" strokeWidth={0.8} />
            <SkLine p1={{ x: x0, y: mid }} p2={{ x: x1, y: mid }} color={ZERO} strokeWidth={1.1} />
            <Path path={curve.mark} color={AMBER} style="stroke" strokeWidth={1.2} opacity={0.75} />
            <Path path={curve.area} color={STAGE_GREEN} opacity={0.1} />
            <Path path={curve.line} color={STAGE_GREEN} style="stroke" strokeWidth={1.6} strokeJoin="round" opacity={0.85} />
            <Path path={curve.dots} color={STAGE_GREEN} opacity={0.95} />
            <RoundedRect x={0.5} y={0.5} width={w - 1} height={sh - 1} r={5.5} color={FRAME} style="stroke" strokeWidth={1} />
          </Group>
        </Canvas>
        <Text style={[flowStyles.note, { fontSize: 10.5 * ts, left: 6 * ts, top: 2 * ts }]}>{EQ_STRIP_TITLE}</Text>
        <Text style={[flowStyles.stripTxt, lbl(2, EQ_PT - 2, EQ_GUT - 6, 'right')]}>LOUDER</Text>
        <Text style={[flowStyles.stripTxt, lbl(2, mid - 6, EQ_GUT - 6, 'right')]}>NO CHANGE</Text>
        <Text style={[flowStyles.stripTxt, lbl(2, pb - 11, EQ_GUT - 6, 'right')]}>QUIETER</Text>
        <Text style={[flowStyles.stripDim, lbl(2, pb + 3, EQ_GUT - 20, 'right')]}>Hz</Text>
        {EQ_HZ_ROW.map(([f, t]) => (
          <Text key={f} style={[flowStyles.stripTxt, lbl(eqCurveX(f, x0, x1) - 15, pb + 3, 30, 'center')]}>
            {t}
          </Text>
        ))}
        <Text style={[flowStyles.stripDim, lbl(x0, pb + 16, 120, 'left')]}>LOW PITCH (BASS)</Text>
        <Text style={[flowStyles.stripDim, lbl((x0 + x1) / 2 - 30, pb + 16, 60, 'center')]}>MIDS</Text>
        <Text style={[flowStyles.stripDim, lbl(x1 - 120, pb + 16, 120, 'right')]}>HIGH PITCH (TREBLE)</Text>
        <View ref={centerRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: (dotX - 11) * ts, top: EQ_PT * ts, width: 22 * ts, height: (pb - EQ_PT) * ts }} />
        <Text style={[flowStyles.note, lbl(dotX - 96, dotY <= mid ? mid + 2 : mid - 13, 92, 'right')]}>{isPass ? 'cutoff frequency' : 'center frequency'}</Text>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────── time-domain sources ──
/** What the delay / reverb / flanger / phaser heroes draw coming IN: the
 *  lab's selected SOURCE as Generator.hpp makes it (fix wave 2026-10-16). A
 *  click is a 5 ms 1 kHz ping at its BPM; a burst is a 50 ms Hann-windowed
 *  tone every 250 ms; a tone is a steady sine; noise is steady broadband. */
export type FxSrc =
  /** `windowScale`: as DynSignal's — the window spans a fixed number of beats. */
  | { kind: 'click'; periodMs: number; windowScale?: number }
  | { kind: 'burst'; hz: number }
  | { kind: 'tone'; hz: number }
  | { kind: 'noise'; color: 'pink' | 'white' };

/** Gain at f of the engine's in-loop one-pole low-pass (Effects.hpp:
 *  y += c·(x − y), c = 1 − e^(−2π·fc/fs)) — the delay's REPEAT DAMPING and
 *  the reverb's HF DAMPING both run every repeat through it. */
export function onePoleGain(fcHz: number, fHz: number): number {
  const fs = 48000;
  const c = 1 - Math.exp((-2 * Math.PI * fcHz) / fs);
  const wv = (2 * Math.PI * fHz) / fs;
  const a = 1 - c;
  const re = 1 - a * Math.cos(wv);
  const im = a * Math.sin(wv);
  return c / Math.sqrt(re * re + im * im);
}

/** A label over the flow canvas at GLASS coordinates (x = its anchor per
 *  `align`, y = its top); points and position × ts like IN/OUT, so FULL
 *  SCREEN zooms it with the drawing. */
function GlassText({
  x,
  y,
  text,
  align = 'center',
  color = DIM,
  size = 9.5,
  w = 64,
}: {
  x: number;
  y: number;
  text: string;
  align?: 'left' | 'center' | 'right';
  color?: string;
  size?: number;
  w?: number;
}) {
  const ts = useStageTextScale();
  const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  return (
    <Text
      style={[
        flowStyles.tag,
        { fontSize: size * ts, letterSpacing: 0.5 * ts, left: left * ts, top: y * ts, width: w * ts, textAlign: align, color },
      ]}
    >
      {text}
    </Text>
  );
}

/** A short sample of a dashed / dotted line for a key on the drawing: two
 *  dashes of `dash` glass units with `gap` between, × ts like every label. */
function LineSample({ ts, color, dash, gap }: { ts: number; color: string; dash: number; gap: number }) {
  return (
    <View style={[flowStyles.keyDash, { gap: gap * ts }]}>
      <View style={{ width: dash * ts, height: 1.2 * ts, backgroundColor: color }} />
      <View style={{ width: dash * ts, height: 1.2 * ts, backgroundColor: color }} />
    </View>
  );
}

/** One click-train column of the delay hero: what lands inside the column's
 *  time span [tLo, tHi) — [dry hit (0/1), odd repeats, even repeats]; repeat
 *  n of every earlier hit sits at kP + nD with height mix·g^(n−1). */
function echoCol(tLo: number, tHi: number, P: number, D: number, mix: number, g: number): number[] {
  'worklet';
  const k0 = Math.ceil(tLo / P);
  const dry = k0 * P < tHi ? 1 : 0;
  let a = mix;
  let odd = 0;
  let even = 0;
  for (let n = 1; n <= 16; n++) {
    if (a < 0.008) break;
    const k = Math.ceil((tLo - n * D) / P);
    if (k * P + n * D < tHi) {
      if (n % 2 === 1) odd += a;
      else even += a;
    }
    a *= g;
  }
  return [dry, odd, even];
}

/** The delay hero's OUT side for one frame. kind 0 = the dry hits (grey);
 *  1 = the L (or only) lane's repeats, 2 = the R lane's — or, for a steady
 *  source, that lane's steady band. One path per lane, so each lane's level
 *  colour is pinned to its own centre line. */
function echoOutPath(
  kind: number,
  now: number,
  sk: number,
  srcHz: number,
  periodMs: number,
  msPerPx: number,
  stageX: number,
  outX0: number,
  outX1: number,
  pp: number,
  yc: number,
  lc: number,
  rc: number,
  half: number,
  halfPP: number,
  mixV: number,
  g: number,
  D: number,
): SkPathT {
  'worklet';
  const p = Skia.PathBuilder.Make();
  const yL = yc + (lc - yc) * pp;
  const yR = yc + (rc - yc) * pp;
  const hl = half + (halfPP - half) * pp;
  const split = pp > 0.5;
  const cols = Math.max(2, Math.floor(outX1 - outX0));
  const cw = (outX1 - outX0) / cols;
  if (sk === 0) {
    for (let c = 0; c < cols; c++) {
      const xL = outX0 + c * cw;
      const xm = xL + cw / 2;
      const tHi = now - (xL - stageX) * msPerPx;
      const tLo = tHi - cw * msPerPx;
      const ev = echoCol(tLo, tHi, periodMs, D, mixV, g);
      if (kind === 0) {
        const a = ev[0] * (1 - mixV);
        if (a * hl > 0.6) {
          p.moveTo(xm, yL - a * hl);
          p.lineTo(xm, yL + a * hl);
          if (split) {
            p.moveTo(xm, yR - a * hl);
            p.lineTo(xm, yR + a * hl);
          }
        }
      } else {
        // kind 1 = the L lane (odd repeats when split, all of them when not),
        // kind 2 = the R lane (even repeats; empty unless split).
        const a = kind === 1 ? (split ? ev[1] : ev[1] + ev[2]) : split ? ev[2] : 0;
        const y0 = kind === 1 ? yL : yR;
        const ac = Math.min(a, 1.05);
        if (ac * hl > 0.6) {
          p.moveTo(xm, y0 - ac * hl);
          p.lineTo(xm, y0 + ac * hl);
        }
      }
    }
    return p.build();
  }
  // A steady source: one band per lane at the steady output level.
  if (kind === 0) return p.build();
  let G = 1;
  if (sk === 1) {
    // |(1 − m) + m·e^(−jθ)/(1 − g·e^(−jθ))|, θ = 2π·f·D — the comb law.
    const th = (PI2 * srcHz * D) / 1000;
    const er = Math.cos(th);
    const ei = -Math.sin(th);
    const dr = 1 - g * er;
    const di = -g * ei;
    const den = Math.max(dr * dr + di * di, 1e-9);
    const wr = (er * dr + ei * di) / den;
    const wi = (ei * dr - er * di) / den;
    const hr = 1 - mixV + mixV * wr;
    const hi = mixV * wi;
    G = Math.sqrt(hr * hr + hi * hi);
  } else {
    // The repeats of noise are uncorrelated: they add in power.
    G = Math.sqrt((1 - mixV) * (1 - mixV) + (mixV * mixV) / Math.max(1 - g * g, 1e-3));
  }
  if (kind === 2 && !split) return p.build();
  const unit = hl / Math.max(1, G);
  const y0 = kind === 1 ? yL : yR;
  const seed = kind === 1 ? 0 : 7.7;
  for (let c = 0; c <= cols; c++) {
    const x = outX0 + c * cw;
    const t = now - (x - stageX) * msPerPx;
    const a = G * (sk === 1 ? 1 : 0.72 + 0.28 * hashW(Math.floor(t / 12) * 1.37 + 3.1 + seed));
    if (c === 0) p.moveTo(x, y0 - a * unit);
    else p.lineTo(x, y0 - a * unit);
  }
  for (let c = cols; c >= 0; c--) {
    const x = outX0 + c * cw;
    const t = now - (x - stageX) * msPerPx;
    const a = G * (sk === 1 ? 1 : 0.72 + 0.28 * hashW(Math.floor(t / 12) * 1.37 + 3.1 + seed));
    p.lineTo(x, y0 + a * unit);
  }
  p.close();
  return p.build();
}

// ─────────────────────────────────────────────────────────── delay flow ──
/* REWRITTEN 2026-10-16 (art grading, Delay 7.41: "echoes are bare 2-px ticks
 * in a mostly empty panel"; "no picture of time vs tempo"). ONE REAL TIME
 * BASE, the dynamics heroes' grammar: signal time at x is
 * t(x) = now − (x − stageX)·msPerPx — the stage is "now", IN is what is about
 * to arrive, OUT what already left, and everything moves right at true speed.
 * The OUT half spans ECHO_SPAN_MS (the timeline graph's own window) over a
 * seconds ruler, so the spacing reads as a time.
 *  • The SOURCE is the lab's: the CLICK is a 5 ms 1 kHz ping at its BPM
 *    (Generator.hpp). On a 3.25 s window one ping is one pixel column, so it
 *    is drawn as a DAW overview draws it — a full-height line at its level.
 *    A steady sine or noise is a band: the repeats of a steady signal sum
 *    into a steady level (the comb law at that pitch), and the glass says to
 *    use CLICK.
 *  • The ENGINE, mirrored (Effects.hpp DelayEffect): out = in·(1 − mix) +
 *    line·mix, line = in + fb·LP(line, D) — repeat n is mix·(fb·|H|)^(n−1),
 *    |H| the in-loop damping low-pass at the source's pitch, so REPEAT
 *    DAMPING visibly shortens the trail.
 *  • LINEAR amplitude (a DAW overview); the lane edge = the −20 dBFS peak.
 *  • PING-PONG splits OUT into two lanes, L over R: odd repeats left, even
 *    right (the designed behaviour; the fix notes held the engine's
 *    cross-feed with a mono source until engine 10 shipped it, 2026-10-24). */
function EchoFlow({
  w,
  h,
  active,
  label,
  timeMs,
  feedback,
  mix,
  pingpong,
  dampHz,
  src,
  clickAnchor,
}: {
  w: number;
  h: number;
  active: boolean;
  label: string;
  timeMs: number;
  feedback: number;
  mix: number;
  pingpong: boolean;
  dampHz: number;
  src: FxSrc;
  /** The heard CLICK train (FxLabScreen), wall-clock ms. */
  clickAnchor?: ClickAnchor;
}) {
  const stageX = w * STAGE_FRAC;
  // ONE clock in real seconds (phase/2π = s): true speed, the click's tempo.
  const clock = usePhaseClock(active, 1);
  /** The window keeps step with the CLICK's tempo (owner 2026-11-25): OUT
   *  spans ECHO_SPAN_MS × opening ÷ live BPM, so the hits cross at the pace
   *  of the click you hear; 1 at the lab's own tempo (the old picture). */
  const winScale = src.kind === 'click' ? (src.windowScale ?? 1) : 1;
  const dPx = useMemo(() => {
    const outSpan = w - stageX - 12;
    // A FIXED window (slider pass 2026-10-14): max(time × 6.5, 500) kept the
    // spacing constant for every TIME ≥ 77 ms. Echoes past the edge are not drawn.
    // ÷ winScale: an echo sits at its true time on the tempo's window.
    return (echoSpacingFrac(timeMs) / winScale) * outSpan;
  }, [w, stageX, timeMs, winScale]);
  const msPerPx = (ECHO_SPAN_MS * winScale) / (w - stageX - 12);
  // The delay time glides (the engine glides it too, tape-style ~50 ms).
  const dG = useGlide(dPx);
  const fbG = useGlide(feedback);
  const mixG = useGlide(mix);
  const ppG = useGlide(pingpong ? 1 : 0);
  const srcHz = src.kind === 'tone' ? src.hz : 1000;
  const hG = useGlide(onePoleGain(dampHz, srcHz));
  const sk = src.kind === 'tone' ? 1 : src.kind === 'noise' ? 2 : 0;
  const periodMs = src.kind === 'click' ? Math.max(100, src.periodMs) : 1000;
  /** [P, origin] the worklets draw from (useHitGrid: a tempo change stretches the train). */
  const grid = useHitGrid(clock, periodMs, src.kind === 'click' ? clickAnchor : undefined);

  const inX0 = 6;
  const inX1 = stageX - 16;
  const outX0 = stageX + (pingpong ? 22 : 12);
  const outX1 = w - 6;
  const top = 24;
  const bot = h - 20;
  const yc = (top + bot) / 2;
  const half = (bot - top) / 2 - 1;
  const lc = top + (bot - top) / 4;
  const rc = bot - (bot - top) / 4;
  const halfPP = (bot - top) / 4 - 2;

  /** IN: the source, mono, full lane. */
  const inPath = useDerivedValue(() => {
    const g = grid.value;
    const periodMs = g[0];
    const now = hitNowMs(clock.value, g);
    const p = Skia.PathBuilder.Make();
    const cols = Math.max(2, Math.floor(inX1 - inX0));
    const cw = (inX1 - inX0) / cols;
    if (sk === 0) {
      for (let c = 0; c < cols; c++) {
        const xL = inX0 + c * cw;
        const tHi = now - (xL - stageX) * msPerPx;
        const tLo = tHi - cw * msPerPx;
        const k0 = Math.ceil(tLo / periodMs);
        if (k0 * periodMs < tHi) {
          p.moveTo(xL + cw / 2, yc - half);
          p.lineTo(xL + cw / 2, yc + half);
        }
      }
      return p.build();
    }
    for (let c = 0; c <= cols; c++) {
      const x = inX0 + c * cw;
      const t = now - (x - stageX) * msPerPx;
      const a = sk === 1 ? 1 : 0.72 + 0.28 * hashW(Math.floor(t / 12) * 1.37 + 3.1);
      if (c === 0) p.moveTo(x, yc - a * half);
      else p.lineTo(x, yc - a * half);
    }
    for (let c = cols; c >= 0; c--) {
      const x = inX0 + c * cw;
      const t = now - (x - stageX) * msPerPx;
      const a = sk === 1 ? 1 : 0.72 + 0.28 * hashW(Math.floor(t / 12) * 1.37 + 3.1);
      p.lineTo(x, yc + a * half);
    }
    p.close();
    return p.build();
  }, [clock, inX0, inX1, stageX, msPerPx, sk, grid, yc, half]);

  // The time each path is drawn at is clock − origin, the period the grid's
  // (useHitGrid), both read in the same frame.
  const outArgs = [sk, srcHz, msPerPx, stageX, outX0, outX1, yc, lc, rc, half, halfPP] as const;
  const dryOut = useDerivedValue(
    () => echoOutPath(0, hitNowMs(clock.value, grid.value), sk, srcHz, grid.value[0], msPerPx, stageX, outX0, outX1, ppG.value, yc, lc, rc, half, halfPP, mixG.value, fbG.value * hG.value, Math.max(1, dG.value * msPerPx)),
    [clock, grid, ppG, mixG, fbG, hG, dG, ...outArgs],
  );
  const wetL = useDerivedValue(
    () => echoOutPath(1, hitNowMs(clock.value, grid.value), sk, srcHz, grid.value[0], msPerPx, stageX, outX0, outX1, ppG.value, yc, lc, rc, half, halfPP, mixG.value, fbG.value * hG.value, Math.max(1, dG.value * msPerPx)),
    [clock, grid, ppG, mixG, fbG, hG, dG, ...outArgs],
  );
  const wetR = useDerivedValue(
    () => echoOutPath(2, hitNowMs(clock.value, grid.value), sk, srcHz, grid.value[0], msPerPx, stageX, outX0, outX1, ppG.value, yc, lc, rc, half, halfPP, mixG.value, fbG.value * hG.value, Math.max(1, dG.value * msPerPx)),
    [clock, grid, ppG, mixG, fbG, hG, dG, ...outArgs],
  );
  // Level color pinned to TRUE full scale (loudness standard): a lane's edge
  // is the source's −20 dBFS peak, so full scale sits 10× further out and the
  // repeats read in the quiet colours they really are.
  const laneL = pingpong ? lc : yc;
  const laneHalf = pingpong ? halfPP : half;
  const fsSpan = laneHalf * 10;

  // The seconds ruler under OUT: a tick every 250 ms of age, whole seconds
  // named — the age of what you see, measured from the stage. On a tempo's
  // window the named step is 0.5, 1 or 2 s (rulerStepMs) and the ticks a
  // quarter of it, so the ruler always says the real time (owner 2026-11-25).
  const labelMs = rulerStepMs(1000, winScale);
  const tickMs = labelMs / 4;
  const ruler = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    const marks: { x: number; s: number }[] = [];
    for (let ms = tickMs; ms < 40000; ms += tickMs) {
      const x = stageX + ms / msPerPx;
      if (x > outX1) break;
      if (x < outX0) continue;
      const major = ms % labelMs === 0;
      p.moveTo(x, bot + 2);
      p.lineTo(x, bot + (major ? 6 : 4));
      if (major && x < outX1 - 10) marks.push({ x, s: ms / 1000 });
    }
    return { p: p.build(), marks };
  }, [stageX, msPerPx, outX0, outX1, bot, tickMs, labelMs]);

  // The key names what each line IS (owner 2026-11-15: "build waves 1 thru
  // 3", D62 item DL-01): the lab opens at FDBK 0%, so each gray click comes
  // back once in blue, and the key says that blue line is its echo. It takes
  // the old "CLICK · 90 BPM" key's place (the tempo reads on SOURCE).
  const note =
    sk === 0 ? (feedback > 0 ? 'GRAY CLICK · BLUE ECHOES' : 'GRAY CLICK · BLUE ECHO') : sk === 1 ? 'STEADY SINE · TRY CLICK' : 'STEADY NOISE · TRY CLICK';

  return (
    <FlowScene
      w={w}
      h={h}
      label={label}
      note={note}
      noteColor={DIM}
      zeroY={pingpong ? null : yc}
      overlay={
        <>
      {ruler.marks.map((m) => (
          <GlassText key={m.s} x={m.x} y={bot + 5} text={`${m.s} s`} w={30} />
        ))}
        {pingpong ? (
          <>
            <GlassText x={stageX + 16} y={lc - 7} text="L" w={12} color={colors.textPrimary} />
            <GlassText x={stageX + 16} y={rc - 7} text="R" w={12} color={colors.textPrimary} />
          </>
        ) : null}
        </>
      }
    >
      <Path path={ruler.p} color={DIM} style="stroke" strokeWidth={1} opacity={0.7} />
      {pingpong ? (
        <>
          <SkLine p1={vec(4, yc)} p2={vec(stageX - 13, yc)} color={ZERO} strokeWidth={1.1} />
          <SkLine p1={vec(outX0, lc)} p2={vec(outX1, lc)} color={ZERO} strokeWidth={1} />
          <SkLine p1={vec(outX0, rc)} p2={vec(outX1, rc)} color={ZERO} strokeWidth={1} />
        </>
      ) : null}
      {sk === 0 ? (
        <Path path={inPath} color={DIM} style="stroke" strokeWidth={2} strokeCap="round" opacity={0.9} />
      ) : (
        <Path path={inPath} color={DIM} opacity={0.45} />
      )}
      <Path path={dryOut} color={DIM} style="stroke" strokeWidth={2} strokeCap="round" opacity={0.85} />
      {sk === 0 ? (
        <>
          <FlowGlow path={wetL} width={2.2} gradH={h} gradY={[laneL - fsSpan, laneL + fsSpan]} />
          <FlowGlow path={wetR} width={2.2} gradH={h} gradY={[rc - fsSpan, rc + fsSpan]} />
        </>
      ) : (
        <>
          <Path path={wetL} opacity={0.8}>
            <WaveMidiGradient h={h} y0={laneL - fsSpan} y1={laneL + fsSpan} />
          </Path>
          <Path path={wetR} opacity={0.8}>
            <WaveMidiGradient h={h} y0={rc - fsSpan} y1={rc + fsSpan} />
          </Path>
        </>
      )}
    </FlowScene>
  );
}

// ────────────────────────────────────────────────────────── reverb flow ──
/* REWRITTEN 2026-10-16 (art grading, Reverb 6.96: "the tail is a ~30 px
 * wedge; nothing shows thousands of reflections or the RT60 time scale; the
 * hero does not change visibly with RT60 / pre-delay").
 *  • IN flows into the stage on the real time base (the delay/dynamics
 *    grammar). OUT is a TRIGGERED SWEEP, as a decay analyser shows it: each
 *    click reaching the stage restarts a trace that writes left → right at
 *    true speed over REV_WIN_MS (a seconds ruler under it), so the decay
 *    FALLS to the right, the way every RT60 plot and DAW draws it. (On the
 *    flowing time base the newest signal sits nearest the stage, so a decay
 *    drew as a slope RISING to the right — tried first, it read backwards.)
 *  • A dB VIEW, rectified (the level-vs-time view of a decay analyser, or a
 *    DAW's waveform in dB): the baseline is REV_RANGE_DB below the source's
 *    −20 dBFS peak, the top edge is that peak. On a dB scale an exponential
 *    decay is a STRAIGHT SLOPE that falls 60 dB in RT60 — the one picture
 *    that makes RT60 a time you can see (in linear amplitude the tail is gone
 *    after a third of it).
 *  • The ENGINE, mirrored (Effects.hpp ReverbEffect — a 4-line FDN, lines
 *    31–59 ms, gᵢ = 10^(−3·Dᵢ/(fs·RT60)), in-loop one-pole damping, pre-delay,
 *    out = in·(1 − mix) + fdn·mix). Levels calibrated on an exact JS port of
 *    the FDN driven by the lab's 5 ms 1 kHz click (per-column peaks): nothing
 *    until pre-delay + 31 ms (the shortest line); the first arrivals at about
 *    −12 dB of the click for ~30 ms; then the dense tail from about −17 dB,
 *    falling at 60/RT60 dB/s PLUS what the damping low-pass takes from a
 *    1 kHz ping on every ~45 ms trip round the loop (DARK 2k ≈ +21 dB/s). Each
 *    hit's tail adds in POWER to the earlier ones still ringing, so a long
 *    RT60 builds a wash between the clicks.
 *  • A burst (50 ms of tone every 250 ms) excites the same tail ≈ 8 dB
 *    louder (the same port); steady noise keeps a steady wash ≈ 5 dB under
 *    the dry noise — the glass says to use the click. */
const REV_WIN_MS = 1500;
const REV_RANGE_DB = 90;
/** Mean round trip of the four FDN lines (1499–2833 samples at 48 kHz). */
const REV_LOOP_S = 0.0448;

/** One column of the reverb hero: [dry dB, wet dB] relative to the source's
 *  peak, at signal time tMid (ms). sk: 0 click · 1 burst · 2 noise. */
function revCol(tMid: number, colMs: number, sk: number, P: number, pre: number, decDbS: number, mix: number): number[] {
  'worklet';
  const lmix = 20 * Math.log10(Math.max(mix, 1e-4));
  // 100 % wet leaves no dry at all (not a −80 dB stub).
  const ldry = mix >= 0.999 ? -200 : 20 * Math.log10(1 - mix);
  const q = Math.floor(tMid / colMs);
  const jit = 1.6 * hashW(q * 1.37 + 5.3);
  let dry = -200;
  let sum = 0;
  if (sk === 2) {
    dry = ldry - jit;
    sum = Math.pow(10, (-5 - 1.6 * hashW(q * 2.11 + 1.7)) / 10);
  } else {
    if (sk === 0) {
      const tLo = tMid - colMs / 2;
      const k0 = Math.ceil(tLo / P);
      if (k0 * P < tLo + colMs) dry = ldry;
    } else {
      // Hann-windowed 50 ms burst: its loudest point inside the column.
      let best = 0;
      for (let s = -1; s <= 1; s++) {
        const t = tMid + (s * colMs) / 2;
        const tb = t - Math.floor(t / P) * P;
        if (tb < 50) {
          const e = 0.5 * (1 - Math.cos((PI2 * tb) / 50));
          if (e > best) best = e;
        }
      }
      if (best > 0.003) dry = ldry + 20 * Math.log10(best);
    }
    const lead = sk === 1 ? 50 : 0; // a burst keeps feeding the tank for 50 ms
    const kN = Math.floor((tMid - pre - 31) / P);
    for (let j = 0; j < 48; j++) {
      const k = kN - j;
      const tau = tMid - k * P - pre;
      let L = 0;
      if (tau < 31) continue;
      if (tau < 62 + lead) L = -12;
      else L = -17 - (decDbS * (tau - 60 - lead)) / 1000;
      if (sk === 1) L += 8;
      if (L < -110) break;
      sum += Math.pow(10, L / 10);
    }
  }
  const wet = sum > 0 ? 10 * Math.log10(sum) + lmix - (sk === 2 ? 0 : jit) : -200;
  return [dry, wet];
}

/** The tank's four first arrivals (Effects.hpp ReverbEffect kBase = 1499 /
 *  1889 / 2381 / 2833 samples at 48 kHz), in ms after the pre-delay. */
const REV_TAPS_MS = [31.2, 39.4, 49.6, 59.0];
/** Each first arrival is a copy of the 5 ms click (Generator.hpp). */
const REV_PING_MS = 5;
/** After the fourth arrival the engine is near silent again (its port: 67 to
 *  77 ms), so the dense wash is drawn from 72 ms on and the fourth block
 *  stands apart like the other three: four blocks to count. */
const REV_AFTER_MS = 8;

/** revCol for THE GAP, ENLARGED (under 1 ms a column, 2026-12-04, the
 *  engineer reader's point): the same model, but a click's four first
 *  arrivals are drawn one by one, as the engine gives them out (four 5 ms
 *  copies of the click at 31.2, 39.4, 49.6 and 59.0 ms, each about −12 dB,
 *  with only the earlier clicks' fading wash between them), where the 1.5 s
 *  sweep, about 6 ms a column, shows one block. From 72 ms on it is revCol's
 *  dense tail (the engine is still sparse until about 120 ms: a model). */
function revColFine(tMid: number, colMs: number, sk: number, P: number, pre: number, decDbS: number, mix: number): number[] {
  'worklet';
  const v = revCol(tMid, colMs, sk, P, pre, decDbS, mix);
  if (sk !== 0) return v;
  const k = Math.floor((tMid - pre - 31) / P);
  const tau = tMid - k * P - pre;
  if (tau < 31 || tau >= REV_TAPS_MS[3] + REV_PING_MS + REV_AFTER_MS) return v;
  let inPing = false;
  for (let i = 0; i < 4; i++) {
    if (tau + colMs / 2 >= REV_TAPS_MS[i] && tau - colMs / 2 < REV_TAPS_MS[i] + REV_PING_MS) inPing = true;
  }
  // Inside an arrival: revCol's first-arrival level (read where revCol holds
  // it, 45 ms in). Between two: only the earlier clicks' wash (read just
  // before this click's first arrival, and faded by the time since).
  if (inPing) return [v[0], revCol(tMid - (tau - 45), colMs, sk, P, pre, decDbS, mix)[1]];
  return [v[0], revCol(tMid - (tau - 30), colMs, sk, P, pre, decDbS, mix)[1] - (decDbS * (tau - 30)) / 1000];
}

/** The reverb hero's OUT side for one frame — a TRIGGERED SWEEP: x is the
 *  time since the trigger (a click reaching the stage), left → right like a
 *  decay analyser or a DAW, so the decay FALLS to the right. The sweep head
 *  writes at true speed; right of it the previous sweep persists, dimmer —
 *  except where that would be signal that has not happened yet (blank).
 *  kind 0 = the wet area (closed, from the baseline), 1 = this sweep's top
 *  contour, 2 = the dry part, 3 = the previous sweep's top contour,
 *  4 = the sweep head. `fine` (THE GAP, ENLARGED): the first arrivals one
 *  by one (revColFine). */
function revOutPath(
  kind: number,
  now: number,
  sk: number,
  P: number,
  TP: number,
  pre: number,
  dec: number,
  mix: number,
  outX0: number,
  outX1: number,
  msPerPx: number,
  top: number,
  base: number,
  fine?: number,
): SkPathT {
  'worklet';
  const p = Skia.PathBuilder.Make();
  const tTrig = Math.floor(now / TP) * TP;
  if (kind === 4) {
    const xh = outX0 + (now - tTrig) / msPerPx;
    if (xh < outX1) {
      p.moveTo(xh, top - 2);
      p.lineTo(xh, base);
    }
    return p.build();
  }
  const cols = Math.max(2, Math.floor(outX1 - outX0));
  const cw = (outX1 - outX0) / cols;
  const colMs = cw * msPerPx;
  let started = false;
  if (kind === 0) p.moveTo(outX0, base);
  for (let c = 0; c < cols; c++) {
    const xm = outX0 + (c + 0.5) * cw;
    let T = tTrig + (xm - outX0) * msPerPx;
    const old = T > now;
    if (old) T -= TP;
    // Not yet happened (D41 fix 2026-11-01): the window (1.5 s) is longer
    // than the re-trigger period (1 s on CLICK 60), so for the first ~0.5 s
    // after a click the previous sweep's columns past 1 s map to signal time
    // AFTER now — they drew the new click's wash before it existed. A sweep
    // only shows what has already happened: those columns stay blank and
    // refill as the trace reaches them, like a real analyser.
    if (T > now) {
      if (kind === 0) p.lineTo(xm, base);
      else started = false;
      continue;
    }
    const v = fine ? revColFine(T, colMs, sk, P, pre, dec, mix) : revCol(T, colMs, sk, P, pre, dec, mix);
    const db = kind === 2 ? v[0] : v[1];
    const hgt = Math.max(0, Math.min(1, (db + REV_RANGE_DB) / REV_RANGE_DB)) * (base - top);
    if (kind === 0) {
      p.lineTo(xm, base - hgt);
    } else if (kind === 1 || kind === 3) {
      if (hgt > 0.5 && old === (kind === 3)) {
        if (!started) p.moveTo(xm, base - hgt);
        else p.lineTo(xm, base - hgt);
        started = true;
      } else started = false;
    } else if (hgt > 0.5) {
      if (sk === 0) {
        p.moveTo(xm, base);
        p.lineTo(xm, base - hgt);
      } else {
        if (!started) p.moveTo(xm, base - hgt);
        else p.lineTo(xm, base - hgt);
        started = true;
      }
    } else started = false;
  }
  if (kind === 0) {
    p.lineTo(outX1, base);
    p.close();
  }
  return p.build();
}

/** The reverb sweep's re-trigger period. CLICK: every click — the window is
 *  1.5 beats at every tempo (owner 2026-11-25: the picture keeps step), so the
 *  sweep is the CLICK 60 picture at the live pace (1 s at 60 BPM, as before;
 *  2 s at 30, 0.5 s at 120). BURST (a fixed 250 ms): every 4th, about a
 *  second. Noise: the window. The fxLabConfigs caption says "each time a
 *  click reaches the stage". */
function revSweepMs(sk: number, P: number): number {
  'worklet';
  return sk === 2 ? REV_WIN_MS : sk === 0 ? P : P * Math.max(1, Math.round(1000 / P));
}

/** The enlarged view of the GAP under the reverb's sweep spans this long. */
const REV_GAP_WIN_MS = 200;
/** The tank's shortest line: the first reflection comes back this long after
 *  the pre-delay (Effects.hpp kBase[0] = 1499 samples at 48 kHz = 31.2 ms; revCol). */
const REV_FIRST_MS = 31;
/** The labeled level lines, dB under the click's own level (the top line). */
const REV_DB_LINES = [0, 30, 60];
/** The left gutter that holds their labels. */
const REV_DB_GUTTER = 40;
/** The level colors on a dB view whose top is the source's −20 dBFS peak
 *  (rule 43): red would be 0 dBFS, 20 dB above the top; blue from −60 dBFS down. */
function RevLevelGradient({ top, pxPerDb }: { top: number; pxPerDb: number }) {
  return (
    <LinearGradient
      start={vec(0, top - 20 * pxPerDb)}
      end={vec(0, top + 40 * pxPerDb)}
      colors={LOUDNESS_STOPS.map((st) => st.color)}
      positions={LOUDNESS_STOPS.map((st) => st.pos)}
    />
  );
}

function ReverbFlow({
  w,
  active,
  label,
  rt60,
  preDelayMs,
  mix,
  dampHz,
  src,
  clickAnchor,
}: {
  w: number;
  active: boolean;
  label: string;
  rt60: number;
  preDelayMs: number;
  mix: number;
  dampHz: number;
  src: FxSrc;
  /** The heard CLICK train (FxLabScreen), wall-clock ms. */
  clickAnchor?: ClickAnchor;
}) {
  const ts = useStageTextScale();
  // The Compression display's layout, constant for constant: tall where the
  // glass has the room (the M glass), compact on a short phone's S glass.
  const glassH = useContext(StageGlassUnitsH);
  const tall = glassH >= COMP_FLOW_TALL_H - 1;
  const fillH = tall ? Math.max(COMP_FLOW_TALL_H, Math.floor(glassH)) : COMP_FLOW_H;
  const hw = tall ? Math.round((fillH - COMP_GR_GAP) * (COMP_WAVE_TALL_H / (COMP_WAVE_TALL_H + COMP_GR_TALL_H))) : COMP_WAVE_H;
  const grH = tall ? fillH - COMP_GR_GAP - hw : COMP_GR_H;
  const h = hw;
  const stageX = w * STAGE_FRAC;
  const clock = usePhaseClock(active, 1); // real seconds
  // The level labels have a gutter of their own at the left edge: the clicks
  // on IN start right of it, so nothing that moves passes behind the words
  // (rule 65).
  const inX0 = REV_DB_GUTTER;
  const inX1 = stageX - 16;
  const outX0 = stageX + 10;
  const outX1 = w - 6;
  /** The sweep window keeps step with the CLICK's tempo (owner 2026-11-25):
   *  REV_WIN_MS × opening ÷ live BPM = 1.5 beats; 1 at the lab's own tempo.
   *  At 30 BPM it spans 3 s, the whole 2 s between clicks and more. */
  const winScale = src.kind === 'click' ? (src.windowScale ?? 1) : 1;
  const msPerPx = (REV_WIN_MS * winScale) / (outX1 - outX0);
  const top = 28;
  const base = h - 20;
  const pxPerDb = (base - top) / REV_RANGE_DB;
  const sk = src.kind === 'click' ? 0 : src.kind === 'burst' ? 1 : 2;
  const P = src.kind === 'click' ? Math.max(100, src.periodMs) : 250;
  const srcHz = src.kind === 'burst' ? src.hz : 1000;
  // dB per second the tail falls at the source's pitch: the RT60 law plus the
  // in-loop damping's bite per trip round the tank.
  const decG = useGlide(60 / Math.max(rt60, 0.05) + (-20 * Math.log10(onePoleGain(dampHz, srcHz))) / REV_LOOP_S);
  const preG = useGlide(preDelayMs);
  const mixG = useGlide(mix);

  /** [P, origin] the worklets draw from (useHitGrid: a tempo change stretches the train). */
  const grid = useHitGrid(clock, P, src.kind === 'click' ? clickAnchor : undefined);

  // The sweep re-triggers on a click (every ~1 s of clicks: revSweepMs), every
  // 4th burst, or free-runs over the window for steady noise. Worked out in
  // the worklet from the grid's period, so it always lands on a drawn click.
  const wetArea = useDerivedValue(() => revOutPath(0, hitNowMs(clock.value, grid.value), sk, grid.value[0], revSweepMs(sk, grid.value[0]), preG.value, decG.value, mixG.value, outX0, outX1, msPerPx, top, base), [clock, grid, preG, decG, mixG, sk, outX0, outX1, msPerPx, top, base]);
  const wetTop = useDerivedValue(() => revOutPath(1, hitNowMs(clock.value, grid.value), sk, grid.value[0], revSweepMs(sk, grid.value[0]), preG.value, decG.value, mixG.value, outX0, outX1, msPerPx, top, base), [clock, grid, preG, decG, mixG, sk, outX0, outX1, msPerPx, top, base]);
  const dryOut = useDerivedValue(() => revOutPath(2, hitNowMs(clock.value, grid.value), sk, grid.value[0], revSweepMs(sk, grid.value[0]), preG.value, decG.value, mixG.value, outX0, outX1, msPerPx, top, base), [clock, grid, preG, decG, mixG, sk, outX0, outX1, msPerPx, top, base]);
  const wetOld = useDerivedValue(() => revOutPath(3, hitNowMs(clock.value, grid.value), sk, grid.value[0], revSweepMs(sk, grid.value[0]), preG.value, decG.value, mixG.value, outX0, outX1, msPerPx, top, base), [clock, grid, preG, decG, mixG, sk, outX0, outX1, msPerPx, top, base]);
  const head = useDerivedValue(() => revOutPath(4, hitNowMs(clock.value, grid.value), sk, grid.value[0], revSweepMs(sk, grid.value[0]), preG.value, decG.value, mixG.value, outX0, outX1, msPerPx, top, base), [clock, grid, preG, decG, mixG, sk, outX0, outX1, msPerPx, top, base]);

  /** IN: the source in the same dB view. */
  const inPath = useDerivedValue(() => {
    const g = grid.value;
    const P = g[0];
    const now = hitNowMs(clock.value, g);
    const p = Skia.PathBuilder.Make();
    const cols = Math.max(2, Math.floor(inX1 - inX0));
    const cw = (inX1 - inX0) / cols;
    const colMs = cw * msPerPx;
    let started = false;
    for (let c = 0; c < cols; c++) {
      const xm = inX0 + (c + 0.5) * cw;
      const v = revCol(now - (xm - stageX) * msPerPx, colMs, sk, P, 0, 60, 0);
      const hgt = Math.max(0, Math.min(1, (v[0] + REV_RANGE_DB) / REV_RANGE_DB)) * (base - top);
      if (hgt > 0.5) {
        if (sk === 0) {
          p.moveTo(xm, base);
          p.lineTo(xm, base - hgt);
        } else {
          if (!started) p.moveTo(xm, base - hgt);
          else p.lineTo(xm, base - hgt);
          started = true;
        }
      } else started = false;
    }
    return p.build();
  }, [clock, inX0, inX1, stageX, msPerPx, sk, grid, top, base]);

  // The seconds ruler under OUT (ticks every 100 ms of age, named at 0.5 s).
  // On a tempo's window the named step is 0.5 or 1 s (rulerStepMs, never
  // below 0.5 s) and the ticks stay 100 ms, so the ruler always says the real
  // seconds and the lessons' "one 100 ms tick" is a tick at every tempo.
  const labelMs = Math.max(500, rulerStepMs(500, winScale));
  const tickMs = 100;
  const ruler = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    const marks: { x: number; s: string }[] = [];
    for (let ms = tickMs; ms < 20000; ms += tickMs) {
      const x = outX0 + ms / msPerPx; // time since the trigger
      if (x > outX1) break;
      if (x < outX0) continue;
      const major = Math.abs(ms / labelMs - Math.round(ms / labelMs)) < 1e-6;
      p.moveTo(x, base + 2);
      p.lineTo(x, base + (major ? 6 : 4));
      if (major && x < outX1 - 12) marks.push({ x, s: fmtSeconds(ms) });
    }
    // dB guides: the source peak (top) and every 30 dB below it.
    const g = Skia.PathBuilder.Make();
    for (const d of REV_DB_LINES) {
      const y = top + d * pxPerDb;
      g.moveTo(inX0, y);
      g.lineTo(inX1, y);
      g.moveTo(outX0, y);
      g.lineTo(outX1, y);
    }
    return { p: p.build(), marks, g: g.build() };
  }, [stageX, msPerPx, inX0, inX1, outX0, outX1, base, top, pxPerDb, tickMs, labelMs]);

  // THE GAP, MARKED (owner 2026-11-15: "build waves 1 thru 3", D62 item
  // RV-03): 0 → 60 ms of PRE-DELAY moved the wash only a few pixels, so a
  // small bracket over OUT spans the click to the wash's start, PRE-DELAY plus
  // the 31 ms the tank's shortest line takes (revCol), labeled GAP. It glides
  // with the wash. The click's BPM left the key in its place (it reads on
  // SOURCE as CLICK 60): a line in, a line out.
  const gapY = top - 5;
  const gapPath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    if (sk !== 0) return p.build();
    const x1 = outX0 + (preG.value + 31) / msPerPx;
    p.moveTo(outX0, gapY + 3);
    p.lineTo(outX0, gapY);
    p.lineTo(x1, gapY);
    p.lineTo(x1, gapY + 3);
    return p.build();
  }, [preG, sk, outX0, msPerPx, gapY]);
  const note = sk === 0 ? 'CLICK · dB VIEW' : sk === 1 ? 'SOUND EVENTS · dB VIEW' : 'STEADY NOISE · TRY CLICK';


  // ── THE GAP, ENLARGED ──
  // On the sweep, 1.5 s wide, PRE-DLY 0 → 60 ms moves the wash by a few points
  // only. The lower panel draws the first REV_GAP_WIN_MS of the same sweep on
  // a wider time scale, so 0, 20 and 60 ms look different (builder guide, row
  // 3), with the three numbers that make the gap: PRE-DLY, the 31 ms the
  // first reflection takes (the tank's shortest line) and their sum.
  const gut = 96;
  const gx0 = gut + 8;
  const gx1 = w - 8;
  const gLen = gx1 - gx0;
  const gMsPerPx = REV_GAP_WIN_MS / gLen;
  const gTop = tall ? 30 : 26;
  const gBase = grH - 15;
  const gWetArea = useDerivedValue(() => revOutPath(0, hitNowMs(clock.value, grid.value), sk, grid.value[0], revSweepMs(sk, grid.value[0]), preG.value, decG.value, mixG.value, gx0, gx1, gMsPerPx, gTop, gBase, 1), [clock, grid, sk, preG, decG, mixG, gx0, gx1, gMsPerPx, gTop, gBase]);
  const gWetTop = useDerivedValue(() => revOutPath(1, hitNowMs(clock.value, grid.value), sk, grid.value[0], revSweepMs(sk, grid.value[0]), preG.value, decG.value, mixG.value, gx0, gx1, gMsPerPx, gTop, gBase, 1), [clock, grid, sk, preG, decG, mixG, gx0, gx1, gMsPerPx, gTop, gBase]);
  const gWetOld = useDerivedValue(() => revOutPath(3, hitNowMs(clock.value, grid.value), sk, grid.value[0], revSweepMs(sk, grid.value[0]), preG.value, decG.value, mixG.value, gx0, gx1, gMsPerPx, gTop, gBase, 1), [clock, grid, sk, preG, decG, mixG, gx0, gx1, gMsPerPx, gTop, gBase]);
  const gDry = useDerivedValue(() => revOutPath(2, hitNowMs(clock.value, grid.value), sk, grid.value[0], revSweepMs(sk, grid.value[0]), preG.value, decG.value, mixG.value, gx0, gx1, gMsPerPx, gTop, gBase, 1), [clock, grid, sk, preG, decG, mixG, gx0, gx1, gMsPerPx, gTop, gBase]);
  const gHead = useDerivedValue(() => revOutPath(4, hitNowMs(clock.value, grid.value), sk, grid.value[0], revSweepMs(sk, grid.value[0]), preG.value, decG.value, mixG.value, gx0, gx1, gMsPerPx, gTop, gBase, 1), [clock, grid, sk, preG, decG, mixG, gx0, gx1, gMsPerPx, gTop, gBase]);
  // The three spans over the enlarged start: PRE-DLY (the control's amber),
  // then the 31 ms to the first reflection (gray), and the white GAP bracket
  // over both. They glide with the wash.
  const gBarY = gTop - 6;
  const gPreBar = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    if (preG.value > 0.5) {
      p.moveTo(gx0, gBarY);
      p.lineTo(gx0 + preG.value / gMsPerPx, gBarY);
    }
    return p.build();
  }, [preG, gx0, gMsPerPx, gBarY]);
  const gFirstBar = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(gx0 + preG.value / gMsPerPx, gBarY);
    p.lineTo(gx0 + (preG.value + REV_FIRST_MS) / gMsPerPx, gBarY);
    return p.build();
  }, [preG, gx0, gMsPerPx, gBarY]);
  const gBracket = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const x1 = gx0 + (preG.value + REV_FIRST_MS) / gMsPerPx;
    p.moveTo(gx0, gBarY - 3);
    p.lineTo(gx0, gBarY - 8);
    p.lineTo(x1, gBarY - 8);
    p.lineTo(x1, gBarY - 3);
    return p.build();
  }, [preG, gx0, gMsPerPx, gBarY]);
  const gRuler = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(gx0, gBase);
    p.lineTo(gx1, gBase);
    for (let ms = 0; ms < REV_GAP_WIN_MS; ms += 10) {
      const x = gx0 + ms / gMsPerPx;
      p.moveTo(x, gBase);
      p.lineTo(x, gBase + (ms % 50 === 0 ? 4 : 2));
    }
    return p.build();
  }, [gx0, gx1, gBase, gMsPerPx]);

  // The walk lights the display's parts by name, so the spots stay right at
  // every size (rule 41).
  const waveRef = useRef<View>(null);
  const inRef = useRef<View>(null);
  const outRef = useRef<View>(null);
  const gapRef = useRef<View>(null);
  const countsRef = useRef<View>(null);
  useGuideRegion('reverb.wave', waveRef);
  useGuideRegion('reverb.in', inRef);
  useGuideRegion('reverb.out', outRef);
  useGuideRegion('reverb.gap', gapRef);
  useGuideRegion('reverb.counts', countsRef);

  const lbl = (left: number, topY: number, width: number, align: 'left' | 'right' | 'center') => ({
    left: left * ts, top: topY * ts, width: width * ts, textAlign: align, fontSize: 9 * ts,
  });
  const rowY = tall ? [18, 32, 46] : [15, 27, 39];
  const keyW = gut - 8;
  const rows: { k: string; v: string; color: string }[] = [
    { k: 'PRE-DLY', v: `${Math.round(preDelayMs)} ms`, color: AMBER },
    { k: 'REFLECTION', v: `${REV_FIRST_MS} ms`, color: DIM },
    { k: 'GAP', v: `${Math.round(preDelayMs) + REV_FIRST_MS} ms`, color: colors.textPrimary },
  ];
  return (
    <View>
      <View ref={waveRef} collapsable={false}>
        <FlowScene
          w={w}
          h={hw}
          label={label}
          note={note}
          noteColor={DIM}
          zeroY={base}
          overlay={
            <>
              {ruler.marks.map((m) => (
                <GlassText key={m.s} x={m.x} y={base + 5} text={m.s} w={34} />
              ))}
              {REV_DB_LINES.map((d) => (
                <GlassText key={d} x={4} y={top + d * pxPerDb - 6} text={d === 0 ? '0 dB' : `−${d} dB`} align="left" w={REV_DB_GUTTER - 4} color={colors.textPrimary} size={9} />
              ))}
              {sk === 0 ? <GlassText x={outX0 + (preDelayMs + 31) / msPerPx + 3} y={gapY - 8} text="GAP" align="left" w={30} color={colors.textPrimary} /> : null}
            </>
          }
        >
          <Path path={gapPath} color={colors.textPrimary} style="stroke" strokeWidth={1.2} opacity={0.85} />
          <Path path={ruler.g} color={DIM} style="stroke" strokeWidth={0.8} opacity={0.7}>
            <DashPathEffect intervals={[3, 3]} />
          </Path>
          <Path path={ruler.p} color={DIM} style="stroke" strokeWidth={1} opacity={0.7} />
          {sk === 0 ? (
            <Path path={inPath} color={DIM} style="stroke" strokeWidth={2} strokeCap="round" opacity={0.9} />
          ) : (
            <Path path={inPath} color={DIM} style="stroke" strokeWidth={1.4} strokeJoin="round" opacity={0.9} />
          )}
          {/* The wash in the level colors (rule 43): its color is its level. */}
          <Path path={wetArea} opacity={0.26}>
            <RevLevelGradient top={top} pxPerDb={pxPerDb} />
          </Path>
          <Path path={wetOld} style="stroke" strokeWidth={1.2} opacity={0.45}>
            <RevLevelGradient top={top} pxPerDb={pxPerDb} />
          </Path>
          <Path path={wetTop} style="stroke" strokeWidth={1.8} strokeJoin="round">
            <RevLevelGradient top={top} pxPerDb={pxPerDb} />
          </Path>
          <Path path={head} color={colors.textPrimary} style="stroke" strokeWidth={1} opacity={0.35} />
          {sk === 0 ? (
            <Path path={dryOut} color={DIM} style="stroke" strokeWidth={2} strokeCap="round" opacity={0.9} />
          ) : (
            <Path path={dryOut} color={DIM} style="stroke" strokeWidth={1.2} strokeJoin="round" opacity={0.8} />
          )}
        </FlowScene>
        <View ref={inRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: (stageX - 8) * ts, height: hw * ts }} />
        <View ref={outRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: (stageX + 8) * ts, top: 0, width: (w - stageX - 8) * ts, height: hw * ts }} />
      </View>
      <View ref={gapRef} collapsable={false} style={{ width: w * ts, height: grH * ts, marginTop: COMP_GR_GAP * ts }}>
        <Canvas style={{ position: 'absolute', width: w * ts, height: grH * ts }}>
          <Group transform={[{ scale: ts }]}>
            <RoundedRect x={0} y={0} width={w} height={grH} r={6} color={BG} />
            <Path path={gRuler} color={DIM} style="stroke" strokeWidth={1} opacity={0.7} />
            {sk === 0 ? (
              <>
                <Path path={gWetArea} opacity={0.26}>
                  <RevLevelGradient top={gTop} pxPerDb={(gBase - gTop) / REV_RANGE_DB} />
                </Path>
                <Path path={gWetOld} style="stroke" strokeWidth={1.2} opacity={0.45}>
                  <RevLevelGradient top={gTop} pxPerDb={(gBase - gTop) / REV_RANGE_DB} />
                </Path>
                <Path path={gWetTop} style="stroke" strokeWidth={1.8} strokeJoin="round">
                  <RevLevelGradient top={gTop} pxPerDb={(gBase - gTop) / REV_RANGE_DB} />
                </Path>
                <Path path={gHead} color={colors.textPrimary} style="stroke" strokeWidth={1} opacity={0.35} />
                <Path path={gDry} color={DIM} style="stroke" strokeWidth={2} strokeCap="round" opacity={0.9} />
                <Path path={gFirstBar} color={DIM} style="stroke" strokeWidth={3} />
                <Path path={gPreBar} color={AMBER} style="stroke" strokeWidth={3} />
                <Path path={gBracket} color={colors.textPrimary} style="stroke" strokeWidth={1.2} opacity={0.9} />
              </>
            ) : null}
            <RoundedRect x={0.5} y={0.5} width={w - 1} height={grH - 1} r={5.5} color={FRAME} style="stroke" strokeWidth={1} />
          </Group>
        </Canvas>
        <Text style={[flowStyles.note, { fontSize: 9 * ts, left: 6 * ts, top: 2 * ts, color: colors.textPrimary }]}>THE GAP, ENLARGED</Text>
        <View ref={countsRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: 4 * ts, top: (rowY[0] - 1) * ts, width: (keyW + 4) * ts, height: (rowY[2] - rowY[0] + 14) * ts }} />
        {rows.map((r, i) => (
          <Text key={r.k} style={[flowStyles.stripDim, lbl(6, rowY[i], keyW, 'left'), { color: r.color }]}>{r.k}</Text>
        ))}
        {rows.map((r, i) => (
          <Text key={`${r.k}v`} {...fitValue(10 * ts)} style={[flowStyles.tag, { fontSize: 10 * ts, letterSpacing: 0.5 * ts, left: 6 * ts, top: (rowY[i] - 1) * ts, width: keyW * ts, textAlign: 'right', color: r.color }]}>
            {r.v}
          </Text>
        ))}
        {/* Only single clicks have a gap to see: the other sources say so in
            words (never an empty box). */}
        {sk === 0 ? null : (
          <>
            <Text style={[flowStyles.stripDim, lbl(gx0, (gTop + gBase) / 2 - 13, gLen, 'center')]}>THE GAP IS DRAWN FOR CLICKS</Text>
            <Text style={[flowStyles.stripDim, lbl(gx0, (gTop + gBase) / 2, gLen, 'center')]}>PICK THE CLICK SOURCE TO SEE IT</Text>
          </>
        )}
        {[50, 100, 150].map((ms) => (
          <Text key={ms} style={[flowStyles.stripDim, lbl(gx0 + ms / gMsPerPx - 22, gBase + 3, 44, 'center')]}>{`${ms} ms`}</Text>
        ))}
      </View>
    </View>
  );
}

// ──────────────────────────────────────────────── flanger/phaser spectrum ──
/* NEW 2026-10-16 (art grading, Flanger 7.41 / Phaser 7.46: "the hero is two
 * sine traces; the jet sweep / notch movement is only in the lower graph").
 * Both labs play NOISE (pink or white), and noise through a flanger or a
 * phaser does not look like a wobbling sine on any instrument — the effect is
 * the moving NOTCHES, and the instrument that shows them is a spectrum
 * analyser. So the hero is two analysers: IN shows the source's spectrum
 * (pink = flat on an analyser, white = rising 3 dB/octave), OUT the same
 * spectrum through the effect AS IT IS RIGHT NOW, the notches sweeping at the
 * TRUE LFO rate (0.1–5 Hz is drawable). The zero line is the source's level;
 * the dotted line on OUT is the input for comparison.
 * The ENGINE, mirrored (Effects.hpp ModEffect):
 *  • FLANGER — wet = x(t − τ) + fb·wet(t − τ), out = (1 − mix)·x + mix·wet,
 *    τ = centre + depth·0.85·centre·sin(LFO), clamped 0.05–50 ms:
 *    H(f) = (1 − m) + m·e^(−jωτ)/(1 − fb·e^(−jωτ)) — notches every 1/τ Hz.
 *  • PHASER — N first-order all-passes at fc = centre·2^(2·depth·sin(LFO))
 *    (clamped 40 Hz – 0.45·fs), the cascade's output fed back by RES one sample
 *    late: A = e^(jφ), φ = −2N·atan(tan(πf/fs)/tan(πfc/fs)) (the bilinear
 *    all-pass the engine runs), y = A·x/(1 − fb·A·e^(−jω)), out = (1 − m)·x +
 *    m·y with the lab's fixed m = 0.5.
 * Above a few kHz a flanger's notches are closer together than the screen's
 * pixels: each column then draws the true min..max of the comb across it (a
 * solid band), never a moiré of samples. */
const SPEC_F0 = 20;
const SPEC_F1 = 20000;
const SPEC_PX_PER_DB = 1.9;

/** |H| of the flanger (mode 0) or phaser (mode 1) at f, for this frame's
 *  modulated parameter `par` (τ in ms, or fc in Hz). */
function modMag(mode: number, f: number, par: number, mix: number, fb: number, stages: number): number {
  'worklet';
  let ar = 0;
  let ai = 0;
  if (mode === 0) {
    const th = (PI2 * f * par) / 1000;
    ar = Math.cos(th);
    ai = -Math.sin(th);
  } else {
    const t = Math.tan((Math.PI * Math.min(f, 23000)) / 48000) / Math.tan((Math.PI * par) / 48000);
    const phi = -2 * stages * Math.atan(t);
    // The phaser's feedback is the cascade's PREVIOUS output sample.
    const wv = (PI2 * f) / 48000;
    ar = Math.cos(phi);
    ai = Math.sin(phi);
    // denominator 1 − fb·A·e^(−jω)
    const lr = Math.cos(phi - wv);
    const li = Math.sin(phi - wv);
    const dr = 1 - fb * lr;
    const di = -fb * li;
    const den = Math.max(dr * dr + di * di, 1e-9);
    const yr = (ar * dr + ai * di) / den;
    const yi = (ai * dr - ar * di) / den;
    const hr = 1 - mix + mix * yr;
    const hi = mix * yi;
    return Math.sqrt(hr * hr + hi * hi);
  }
  const dr = 1 - fb * ar;
  const di = -fb * ai;
  const den = Math.max(dr * dr + di * di, 1e-9);
  const wr = (ar * dr + ai * di) / den;
  const wi = (ai * dr - ar * di) / den;
  const hr = 1 - mix + mix * wr;
  const hi = mix * wi;
  return Math.sqrt(hr * hr + hi * hi);
}

/** One frame of a spectrum half: kind 0 = the filled area under the trace,
 *  1 = the trace as a band (min..max per column), 2 = the plain source line
 *  (no effect: par < 0). y = y0 − dB·SPEC_PX_PER_DB, clamped to [yTop, yBot]. */
function specPath(
  kind: number,
  x0: number,
  x1: number,
  y0: number,
  yTop: number,
  yBot: number,
  white: number,
  mode: number,
  par: number,
  mix: number,
  fb: number,
  stages: number,
): SkPathT {
  'worklet';
  const p = Skia.PathBuilder.Make();
  const cols = Math.max(2, Math.floor(x1 - x0));
  const cw = (x1 - x0) / cols;
  const lr = Math.log(SPEC_F1 / SPEC_F0);
  const hiY: number[] = [];
  const loY: number[] = [];
  for (let c = 0; c < cols; c++) {
    const fA = SPEC_F0 * Math.exp((lr * c) / cols);
    const fB = SPEC_F0 * Math.exp((lr * (c + 1)) / cols);
    const fm = Math.sqrt(fA * fB);
    const tilt = white > 0.5 ? 10 * Math.log10(fm / 1000) : 0;
    let mx = 1;
    let mn = 1;
    if (par >= 0) {
      if (mode === 0 && fB - fA >= 1000 / Math.max(par, 0.01)) {
        // A whole comb period inside the column: its extremes are at the
        // in-phase and anti-phase frequencies.
        const a = Math.abs(1 - mix + mix / (1 - fb));
        const b = Math.abs(1 - mix - mix / (1 + fb));
        mx = Math.max(a, b);
        mn = Math.min(a, b);
      } else {
        mx = 0;
        mn = 1e9;
        for (let s = 0; s <= 4; s++) {
          const f = fA * Math.pow(fB / fA, s / 4);
          const m = modMag(mode, f, par, mix, fb, stages);
          if (m > mx) mx = m;
          if (m < mn) mn = m;
        }
      }
    }
    const yH = y0 - (20 * Math.log10(Math.max(mx, 1e-5)) + tilt) * SPEC_PX_PER_DB;
    const yL = y0 - (20 * Math.log10(Math.max(mn, 1e-5)) + tilt) * SPEC_PX_PER_DB;
    hiY.push(Math.max(yTop, Math.min(yBot, yH)));
    loY.push(Math.max(yTop, Math.min(yBot, yL)));
  }
  if (kind === 0) {
    p.moveTo(x0, yBot);
    for (let c = 0; c < cols; c++) p.lineTo(x0 + (c + 0.5) * cw, hiY[c]);
    p.lineTo(x1, yBot);
    p.close();
  } else if (kind === 1) {
    for (let c = 0; c < cols; c++) {
      if (c === 0) p.moveTo(x0 + 0.5 * cw, hiY[c]);
      else p.lineTo(x0 + (c + 0.5) * cw, hiY[c]);
    }
    for (let c = cols - 1; c >= 0; c--) p.lineTo(x0 + (c + 0.5) * cw, loY[c] + 0.6);
    p.close();
  } else {
    for (let c = 0; c < cols; c++) {
      if (c === 0) p.moveTo(x0 + 0.5 * cw, hiY[c]);
      else p.lineTo(x0 + (c + 0.5) * cw, hiY[c]);
    }
  }
  return p.build();
}

function SpectrumFlow({
  w,
  h,
  active,
  label,
  mode,
  rateHz,
  depth,
  center,
  mix,
  feedback,
  stages,
  white,
}: {
  w: number;
  h: number;
  active: boolean;
  label: string;
  /** 'flanger' (center = ms) or 'phaser' (center = Hz). */
  mode: 'flanger' | 'phaser';
  rateHz: number;
  depth: number;
  center: number;
  mix: number;
  feedback: number;
  stages: number;
  white: boolean;
}) {
  const stageX = w * STAGE_FRAC;
  const lfo = usePhaseClock(active, Math.min(rateHz, 10)); // the TRUE LFO rate
  const inX0 = 8;
  const inX1 = stageX - 18;
  const outX0 = stageX + 14;
  const outX1 = w - 8;
  const yTop = 24;
  const yBot = h - 20;
  const y0 = 52; // 0 dB: the source's own level
  const md = mode === 'flanger' ? 0 : 1;
  const ctrG = useGlide(center);
  const depthG = useGlide(depth);
  const mixG = useGlide(mix);
  const fbG = useGlide(feedback);
  const stG = useGlide(stages);
  const wh = white ? 1 : 0;

  // The modulated parameter this frame — exactly the engine's LFO law.
  const par = useDerivedValue(() => {
    const s = Math.sin(lfo.value);
    if (md === 0) return Math.max(0.05, Math.min(50, ctrG.value + depthG.value * 0.85 * ctrG.value * s));
    return Math.max(40, Math.min(21600, ctrG.value * Math.pow(2, 2 * depthG.value * s)));
  }, [lfo, ctrG, depthG, md]);

  const inArea = useMemo(() => specPath(0, inX0, inX1, y0, yTop, yBot, wh, md, -1, 0, 0, 0), [inX0, inX1, wh, md, yBot]);
  const inLine = useMemo(() => specPath(2, inX0, inX1, y0, yTop, yBot, wh, md, -1, 0, 0, 0), [inX0, inX1, wh, md, yBot]);
  const refLine = useMemo(() => specPath(2, outX0, outX1, y0, yTop, yBot, wh, md, -1, 0, 0, 0), [outX0, outX1, wh, md, yBot]);
  const outArea = useDerivedValue(
    () => specPath(0, outX0, outX1, y0, yTop, yBot, wh, md, par.value, mixG.value, fbG.value, stG.value),
    [par, mixG, fbG, stG, outX0, outX1, yBot, wh, md],
  );
  const outBand = useDerivedValue(
    () => specPath(1, outX0, outX1, y0, yTop, yBot, wh, md, par.value, mixG.value, fbG.value, stG.value),
    [par, mixG, fbG, stG, outX0, outX1, yBot, wh, md],
  );

  // Frequency ticks (100 Hz · 1 kHz · 10 kHz) under each half.
  const ticks = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    const marks: { x: number; t: string }[] = [];
    const lr = Math.log(SPEC_F1 / SPEC_F0);
    for (const [a, b] of [
      [inX0, inX1],
      [outX0, outX1],
    ]) {
      for (const [f, t] of [
        [100, '100'],
        [1000, '1k'],
        [10000, '10k'],
      ] as const) {
        const x = a + ((b - a) * Math.log(f / SPEC_F0)) / lr;
        p.moveTo(x, yBot + 1);
        p.lineTo(x, yBot + 4);
        marks.push({ x, t });
      }
    }
    return { p: p.build(), marks };
  }, [inX0, inX1, outX0, outX1, yBot]);

  return (
    <FlowScene
      w={w}
      h={h}
      label={label}
      zeroY={null}
      overlay={
        <>
      {ticks.marks.map((m, i) => (
          <GlassText key={i} x={m.x} y={yBot + 4} text={m.t} w={28} />
        ))}
        <GlassText x={52} y={6} align="left" w={90} text={white ? 'WHITE NOISE' : 'PINK NOISE'} />
        {/* The flanger's OUT title names what its dips ARE (owner 2026-11-15:
            "build waves 1 thru 3", D62 item FL-04): a line in for the line
            out, so "notch" has a picture. The phaser keeps SPECTRUM (dB). */}
        <GlassText x={outX0} y={6} align="left" w={mode === 'flanger' ? 112 : 90} text={mode === 'flanger' ? 'DIPS = CANCELED HERE' : 'SPECTRUM (dB)'} />
        </>
      }
    >
      <SkLine p1={vec(inX0, y0)} p2={vec(inX1, y0)} color={ZERO} strokeWidth={1} />
      <SkLine p1={vec(outX0, y0)} p2={vec(outX1, y0)} color={ZERO} strokeWidth={1} />
      <SkLine p1={vec(inX0, yBot)} p2={vec(inX1, yBot)} color={FRAME} strokeWidth={1} />
      <SkLine p1={vec(outX0, yBot)} p2={vec(outX1, yBot)} color={FRAME} strokeWidth={1} />
      <Path path={ticks.p} color={DIM} style="stroke" strokeWidth={1} opacity={0.7} />
      <Path path={inArea}>
        <LinearGradient start={vec(0, yTop)} end={vec(0, yBot)} colors={['rgba(154,156,168,0.32)', 'rgba(154,156,168,0.04)']} />
      </Path>
      <Path path={inLine} color={DIM} style="stroke" strokeWidth={1.4} opacity={0.9} />
      <Path path={outArea}>
        <LinearGradient start={vec(0, yTop)} end={vec(0, yBot)} colors={['rgba(255,198,77,0.34)', 'rgba(255,198,77,0.04)']} />
      </Path>
      <Path path={outBand} color={AMBER} opacity={0.95} />
      <FlowGlow path={outBand} width={1.2} />
      <Path path={refLine} color={DIM} style="stroke" strokeWidth={1} opacity={0.75}>
        <DashPathEffect intervals={[2, 3]} />
      </Path>
    </FlowScene>
  );
}

// ──────────────────────────────────────────────────── chorus scope flow ──
/* A STANDING SCOPE (owner 2026-11-23, "Yes, standing scope", after
 * 2026-11-22: "Once a wave form has happend, it should not become some other
 * waveform later in time...."), and under OUT the COPY DELAY graph
 * (2026-12-04, to the standard the owner signed off for Compression that
 * day). The maths lives in ./chorusScope.ts.
 *
 * THE SCOPE (the top box) is a triggered oscilloscope: SCOPE_CYCLES true
 * cycles of the source tone (3 × 440 Hz = 6.8 ms of real signal), time
 * running left to right from the trigger at the left edge, faint divisions
 * every 1 ms. The original (gray, IN and again faint past the stage) is
 * triggered on its own rising zero crossing and stands still. The copy (blue)
 * is that tone τ later — the delay the engine runs at THIS instant
 * (Effects.hpp ModEffect, chorus: τ = centerMs + depth·6 ms·sin(LFO)) — so
 * its crests sit to the RIGHT of the original's (later in time). The mix
 * (bold, colored by its level) is the engine's mix of the two at this
 * instant. As the LFO moves τ the copy slides against the still original and
 * the mix gets taller and shorter in place. Each line is named on the drawing
 * (rule 39: ORIGINAL, COPY, MIX).
 *
 * NOTHING IS SLOWED (2026-12-04; the old picture capped the drawn LFO and
 * said LFO SLOWED, so RATE stopped showing above 0.87 Hz). The LFO on the
 * glass is the true RATE. At fast, deep settings the copy slides a large part
 * of a cycle between two frames; a single line would strobe. So each frame
 * draws the positions the copy passed through since the last frame, as a real
 * scope's screen does: at gentle settings they lie on one crisp line, at
 * RATE 3 Hz on DEEP they fan out into a blur.
 *
 * THE COPY DELAY GRAPH (under OUT, as the dynamics labs draw GR under OUT) is
 * a strip chart of τ: NOW at its right edge, CHORUS_GRAPH_SPAN_MS of history
 * to the left, on a fixed 5 to 45 ms scale. DELAY sets its height, DEPTH how
 * far it swings, RATE how often: every control of the lab shows on the
 * display (rule 38). Its history is RECORDED, sample by sample, so a stretch
 * that has been drawn never changes shape when a control moves (the owner's
 * 2026-11-22 rule). Beside it: the delay's range, and the most the copy's
 * pitch is bent, in cents (chorusPitchBendCents).
 *
 * Grading fix 2026-10-16 (Chorus 5.0 D) still holds: the lag is the TRUE
 * φ = 2π·f·τ — for 440 Hz and 20 ms, 8.8 cycles, 0.8 of a cycle on screen;
 * at CLASSIC depth the LFO sweeps it ±1.32 cycles (the beating you hear). */
/** Positions of the copy drawn per frame (the scope's persistence). */
const CHORUS_TRAIL = 6;
/** The trail is drawn once the copy moves more than a fifth of a cycle of the
 *  tone between two frames (Δτ in ms × Hz = thousandths of a cycle): below
 *  that one crisp line reads better. */
const CHORUS_TRAIL_FROM = 200;
function ModFlow({
  w,
  active,
  label,
  rateHz,
  depth,
  center,
  mix,
  feedback,
  srcHz,
  srcIsNoise,
}: {
  w: number;
  active: boolean;
  label: string;
  rateHz: number;
  depth: number;
  /** The voice delay, ms. */
  center: number;
  mix: number;
  feedback: number;
  /** The source tone's frequency: the sine's own pitch, or 440 Hz standing
   *  in for one component of the noise. */
  srcHz: number;
  srcIsNoise?: boolean;
}) {
  const ts = useStageTextScale();
  // The Compression display's layout, constant for constant: tall where the
  // glass has the room (the M glass), compact on a short phone's S glass.
  const glassH = useContext(StageGlassUnitsH);
  const tall = glassH >= COMP_FLOW_TALL_H - 1;
  const fillH = tall ? Math.max(COMP_FLOW_TALL_H, Math.floor(glassH)) : COMP_FLOW_H;
  const hw = tall ? Math.round((fillH - COMP_GR_GAP) * (COMP_WAVE_TALL_H / (COMP_WAVE_TALL_H + COMP_GR_TALL_H))) : COMP_WAVE_H;
  const grH = tall ? fillH - COMP_GR_GAP - hw : COMP_GR_H;
  const plotH = tall ? grH - (COMP_GR_TALL_H - COMP_GR_PLOT_TALL_H) : COMP_GR_PLOT_H;
  const stageX = w * STAGE_FRAC;
  /** The LFO at the TRUE rate (phase-continuous through a RATE drag). */
  const lfo = usePhaseClock(active, rateHz);
  /** Seconds × 2π: the strip chart's time base. */
  const clock = usePhaseClock(active, 1);
  const depthG = useGlide(depth);
  const ctrG = useGlide(center);
  const mixG = useGlide(mix);
  const fbG = useGlide(feedback);
  /** The trigger: t = 0 at the left edge of IN. */
  const x0 = 6;
  const msPerPx = scopeWindowMs(srcHz) / w;
  /** The waves' own line, between the top row and the bottom row. */
  const mid = (COMP_TOP_ROW + hw - COMP_BOT_ROW) / 2;
  const A = ((hw - COMP_TOP_ROW - COMP_BOT_ROW) / 2) * 0.94;
  const inX1 = stageX - 10;
  const outX0 = stageX + 10;
  const outX1 = w - 6;

  // The triggered original: built once per layout — it never moves.
  const { inPath, dryOutPath } = useMemo(() => {
    const line = (xa: number, xb: number) => {
      const p = Skia.PathBuilder.Make();
      const N = 52;
      for (let i = 0; i <= N; i++) {
        const x = xa + ((xb - xa) * i) / N;
        const y = mid - A * scopeDry((x - x0) * msPerPx, srcHz);
        if (i === 0) p.moveTo(x, y);
        else p.lineTo(x, y);
      }
      return p.build();
    };
    return { inPath: line(x0, inX1), dryOutPath: line(outX0, outX1) };
  }, [mid, A, msPerPx, srcHz, inX1, outX0, outX1]);

  // The graticule: one faint division per millisecond from the trigger.
  const grid = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    const divPx = SCOPE_DIV_MS / msPerPx;
    for (let x = x0; x <= w - 4; x += divPx) {
      p.moveTo(x, COMP_TOP_ROW);
      p.lineTo(x, hw - COMP_BOT_ROW);
    }
    return p.build();
  }, [msPerPx, w, hw]);

  /** How far the LFO turns between two frames (60 a second), radians. */
  const lfoStep = (2 * Math.PI * rateHz) / 60;
  /** The copy's fastest slide between two frames, in cycles of the tone. */
  const slide = chorusSlideCyclesPerFrame(rateHz, depth, srcHz);
  /** A fanned-out line is drawn fainter, as a blur is. */
  const blur = Math.min(1, slide / 0.4);

  const copyPath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const N = 44;
    const tauNow = chorusDelayMs(ctrG.value, depthG.value, lfo.value);
    const tauWas = chorusDelayMs(ctrG.value, depthG.value, lfo.value - lfoStep);
    // One crisp line while the copy moves less than a fifth of a cycle between frames.
    const trail = Math.abs(tauNow - tauWas) * srcHz < CHORUS_TRAIL_FROM ? 1 : CHORUS_TRAIL;
    for (let k = 0; k < trail; k++) {
      const tau = chorusDelayMs(ctrG.value, depthG.value, lfo.value - (lfoStep * k) / trail);
      for (let i = 0; i <= N; i++) {
        const x = outX0 + ((outX1 - outX0) * i) / N;
        const y = mid - A * scopeCopy((x - x0) * msPerPx, srcHz, tau);
        if (i === 0) p.moveTo(x, y);
        else p.lineTo(x, y);
      }
    }
    return p.build();
  }, [lfo, depthG, ctrG, outX0, outX1, mid, A, msPerPx, srcHz, lfoStep]);

  const outPath = useDerivedValue(() => {
    const mixV = mixG.value;
    const fbV = fbG.value;
    const p = Skia.PathBuilder.Make();
    const N = 44;
    const tauNow = chorusDelayMs(ctrG.value, depthG.value, lfo.value);
    const tauWas = chorusDelayMs(ctrG.value, depthG.value, lfo.value - lfoStep);
    const trail = Math.abs(tauNow - tauWas) * srcHz < CHORUS_TRAIL_FROM ? 1 : CHORUS_TRAIL;
    for (let k = 0; k < trail; k++) {
      const tau = chorusDelayMs(ctrG.value, depthG.value, lfo.value - (lfoStep * k) / trail);
      for (let i = 0; i <= N; i++) {
        const x = outX0 + ((outX1 - outX0) * i) / N;
        const y = mid - A * scopeOut((x - x0) * msPerPx, srcHz, tau, mixV, fbV);
        if (i === 0) p.moveTo(x, y);
        else p.lineTo(x, y);
      }
    }
    return p.build();
  }, [lfo, depthG, ctrG, mixG, fbG, outX0, outX1, mid, A, msPerPx, srcHz, lfoStep]);

  // ── the COPY DELAY graph ──
  const gx0 = outX0;
  const gx1 = outX1;
  const gLen = gx1 - gx0;
  const stepMs = CHORUS_GRAPH_SPAN_MS / CHORUS_GRAPH_SAMPLES;
  const stepPx = gLen / CHORUS_GRAPH_SAMPLES;
  const msSpan = CHORUS_GRAPH_MAX_MS - CHORUS_GRAPH_MIN_MS;
  /** The recorded delays, oldest first, one every stepMs. */
  const hist = useSharedValue<number[]>([]);
  /** The clock time of the newest recorded sample, ms. */
  const histT = useSharedValue(0);
  useAnimatedReaction(
    () => clock.value,
    (c) => {
      const nowMs = (c / (2 * Math.PI)) * 1000;
      const turn = (2 * Math.PI * rateHz) / 1000; // LFO radians per ms
      const a = hist.value;
      if (a.length !== CHORUS_GRAPH_SAMPLES || nowMs - histT.value > CHORUS_GRAPH_SPAN_MS || nowMs < histT.value) {
        // The first frame (or a long pause): the LFO was running all along,
        // so the chart starts with what it had drawn by now.
        const seed: number[] = [];
        for (let i = 0; i < CHORUS_GRAPH_SAMPLES; i++) {
          seed.push(chorusDelayMs(ctrG.value, depthG.value, lfo.value - turn * (CHORUS_GRAPH_SAMPLES - 1 - i) * stepMs));
        }
        hist.value = seed;
        histT.value = nowMs;
        return;
      }
      if (nowMs - histT.value < stepMs) return;
      const next = a.slice();
      let t = histT.value;
      while (nowMs - t >= stepMs) {
        t += stepMs;
        next.push(chorusDelayMs(ctrG.value, depthG.value, lfo.value - turn * (nowMs - t)));
        next.shift();
      }
      hist.value = next;
      histT.value = t;
    },
    [rateHz, stepMs],
  );
  const delayPath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const a = hist.value;
    const n = a.length;
    const nowMs = (clock.value / (2 * Math.PI)) * 1000;
    const yOf = (tau: number) => {
      const f = (CHORUS_GRAPH_MAX_MS - tau) / msSpan;
      return COMP_GR_Y0 + plotH * (f < 0 ? 0 : f > 1 ? 1 : f);
    };
    const lead = Math.min(1, Math.max(0, (nowMs - histT.value) / stepMs));
    let started = false;
    for (let i = 0; i < n; i++) {
      const x = gx1 - (n - 1 - i + lead) * stepPx;
      if (x < gx0) continue;
      if (!started) {
        p.moveTo(x, yOf(a[i]));
        started = true;
      } else p.lineTo(x, yOf(a[i]));
    }
    // …and NOW, at the right edge: the delay the scope above is drawing.
    const yNow = yOf(chorusDelayMs(ctrG.value, depthG.value, lfo.value));
    if (started) p.lineTo(gx1, yNow);
    else p.moveTo(gx1, yNow);
    return p.build();
  }, [clock, hist, histT, lfo, ctrG, depthG, gx0, gx1, stepPx, stepMs, plotH, msSpan]);

  /** The graph's grid: a line every 10 ms of delay, a division every second. */
  const graphGrid = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (let ms = 10; ms <= 40; ms += 10) {
      const y = COMP_GR_Y0 + (plotH * (CHORUS_GRAPH_MAX_MS - ms)) / msSpan;
      p.moveTo(gx0, y);
      p.lineTo(gx1, y);
    }
    const divPx = (gLen * CHORUS_GRAPH_DIV_MS) / CHORUS_GRAPH_SPAN_MS;
    for (let x = gx1; x >= gx0 - 0.5; x -= divPx) {
      p.moveTo(x, COMP_GR_Y0);
      p.lineTo(x, COMP_GR_Y0 + plotH);
    }
    return p.build();
  }, [gx0, gx1, gLen, plotH, msSpan]);

  const note = srcIsNoise ? `${srcHz} Hz PART OF THE NOISE` : `SCOPE · ${srcHz} Hz TONE`;
  const rangeText = chorusRangeText(center, depth);
  const pitchText = chorusPitchText(rateHz, depth);

  // The walk lights the chorus's parts by name, so the spots stay right at
  // every size (rule 41).
  const waveRef = useRef<View>(null);
  const inRef = useRef<View>(null);
  const outRef = useRef<View>(null);
  const graphRef = useRef<View>(null);
  const pitchRef = useRef<View>(null);
  const noteRef = useRef<View>(null);
  useGuideRegion('chorus.wave', waveRef);
  useGuideRegion('chorus.in', inRef);
  useGuideRegion('chorus.out', outRef);
  useGuideRegion('chorus.graph', graphRef);
  useGuideRegion('chorus.pitch', pitchRef);
  useGuideRegion('chorus.note', noteRef);

  const gut = gx0 - 6;
  const lbl = (left: number, top: number, width: number, align: 'left' | 'right' | 'center') => ({
    left: left * ts, top: top * ts, width: width * ts, textAlign: align, fontSize: 9 * ts,
  });
  const floorY = COMP_GR_Y0 + plotH;
  const yMs = (ms: number) => COMP_GR_Y0 + (plotH * (CHORUS_GRAPH_MAX_MS - ms)) / msSpan;
  const keyLine = (color: string, thick: number) => <View style={{ width: 10 * ts, height: thick * ts, backgroundColor: color, borderRadius: thick * ts }} />;
  return (
    <View>
      <View ref={waveRef} collapsable={false}>
        <FlowScene
          w={w}
          h={hw}
          label={label}
          zeroY={mid}
          overlay={
            <>
              {/* Each line is named on the drawing (rule 39): the original on
                  IN, the copy and the mix on OUT, in the top row. */}
              <View style={[flowStyles.keyRow, flowStyles.noteChip, { left: 44 * ts, top: 7 * ts, maxWidth: Math.max(0, inX1 - 42) * ts, gap: 3 * ts, paddingHorizontal: 2 * ts, borderRadius: 3 * ts }]}>
                {keyLine(DIM, 1.4)}
                <Text style={[flowStyles.keyTxt, { fontSize: 9 * ts, color: DIM }]} {...fitValue(9 * ts)}>
                  ORIGINAL
                </Text>
              </View>
              <View style={[flowStyles.keyRow, flowStyles.noteChip, { left: (outX0 + 2) * ts, top: 7 * ts, maxWidth: Math.max(0, outX1 - outX0 - 50) * ts, gap: 3 * ts, paddingHorizontal: 2 * ts, borderRadius: 3 * ts }]}>
                {keyLine(BLUE, 1.4)}
                <Text style={[flowStyles.keyTxt, { fontSize: 9 * ts, color: BLUE }]} {...fitValue(9 * ts)}>
                  COPY
                </Text>
                <View style={{ width: 3 * ts }} />
                {keyLine(AMBER, 2.4)}
                <Text style={[flowStyles.keyTxt, { fontSize: 9 * ts, color: AMBER }]} {...fitValue(9 * ts)}>
                  MIX
                </Text>
              </View>
              <Text style={[flowStyles.note, flowStyles.noteChip, { fontSize: 9 * ts, right: (w - outX1 + 2) * ts, bottom: 2 * ts, color: DIM, paddingHorizontal: 2 * ts, borderRadius: 3 * ts }]} {...fitValue(9 * ts)}>
                {`${SCOPE_DIV_MS} ms / DIV`}
              </Text>
              <Text style={[flowStyles.note, flowStyles.noteChip, { fontSize: 10 * ts, left: 6 * ts, bottom: 2 * ts, color: DIM, paddingHorizontal: 2 * ts, borderRadius: 3 * ts }]} {...fitValue(10 * ts)}>
                {note}
              </Text>
            </>
          }
        >
          <Path path={grid} color={FRAME} style="stroke" strokeWidth={1} opacity={0.9} />
          <Path path={inPath} color={DIM} style="stroke" strokeWidth={1.4} opacity={0.85} />
          <Path path={dryOutPath} color={DIM} style="stroke" strokeWidth={1.1} opacity={0.5} />
          <Path path={copyPath} color={BLUE} style="stroke" strokeWidth={1.2} opacity={0.8 - 0.4 * blur} />
          <FlowGlow path={outPath} gradH={hw} gradY={[mid - A, mid + A]} opacity={1 - 0.45 * blur} />
        </FlowScene>
        <View ref={inRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: (stageX - 8) * ts, height: hw * ts }} />
        <View ref={outRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: (stageX + 8) * ts, top: 0, width: (w - stageX - 8) * ts, height: hw * ts }} />
        <View ref={noteRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: 2 * ts, top: (hw - COMP_BOT_ROW - 2) * ts, width: (stageX - 10) * ts, height: (COMP_BOT_ROW + 2) * ts }} />
      </View>
      <View ref={graphRef} collapsable={false} style={{ width: w * ts, height: grH * ts, marginTop: COMP_GR_GAP * ts }}>
        <Canvas style={{ position: 'absolute', width: w * ts, height: grH * ts }}>
          <Group transform={[{ scale: ts }]}>
            <RoundedRect x={0} y={0} width={w} height={grH} r={6} color={BG} />
            <Path path={graphGrid} color={FRAME} style="stroke" strokeWidth={1} />
            {/* The copy's delay, in the copy's own color (one quantity, one color). */}
            <Path path={delayPath} color={BLUE} style="stroke" strokeWidth={1.5} strokeJoin="round" />
            <RoundedRect x={0.5} y={0.5} width={w - 1} height={grH - 1} r={5.5} color={FRAME} style="stroke" strokeWidth={1} />
          </Group>
        </Canvas>
        <Text style={[flowStyles.note, { fontSize: 10 * ts, left: 6 * ts, top: 1 * ts, color: BLUE }]}>COPY DELAY</Text>
        <Text {...fitValue(10 * ts)} style={[flowStyles.tag, { fontSize: 10 * ts, letterSpacing: 0.5 * ts, left: 6 * ts, top: 14 * ts, width: (gut - 40) * ts, color: BLUE }]}>
          {rangeText}
        </Text>
        <View ref={pitchRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: 4 * ts, top: 27 * ts, width: (gut - 40) * ts, height: 25 * ts }} />
        <Text style={[flowStyles.stripDim, lbl(6, 28, gut - 40, 'left'), { color: AMBER }]}>PITCH BEND PEAK</Text>
        <Text {...fitValue(10 * ts)} style={[flowStyles.tag, { fontSize: 10 * ts, letterSpacing: 0.5 * ts, left: 6 * ts, top: 39 * ts, width: (gut - 40) * ts, color: AMBER }]}>
          {pitchText}
        </Text>
        {/* The short glass has no room for this line under the cents (walked at
            375 x 667, 2026-12-04): a cropped display drops a label, never a
            number. The line under the display says it is a model. */}
        {tall ? <Text style={[flowStyles.stripDim, lbl(6, 53, gut - 40, 'left')]}>MODEL, NOT MEASURED</Text> : null}
        {(tall ? [40, 30, 20, 10] : [40, 20]).map((ms) => (
          <Text key={ms} style={[flowStyles.stripTxt, lbl(gut - 40, yMs(ms) - 6, 38, 'right')]}>{`${ms} ms`}</Text>
        ))}
        <Text style={[flowStyles.stripDim, lbl(gx0, floorY + 1, 60, 'left')]}>{`${CHORUS_GRAPH_SPAN_MS / 1000} s AGO`}</Text>
        <Text style={[flowStyles.stripDim, lbl(gx1 - 50, floorY + 1, 50, 'right')]}>NOW</Text>
      </View>
    </View>
  );
}

/** The row under a frequency graph that holds its Hz marks (Flanger, Phaser).
 *  Taller than the Compression display's bottom row: while a tour card covers
 *  the graph underneath (TourCard.hide), the cover reaches a few points up
 *  over this row, and the marks a card names must stay whole (2026-12-04). */
const FREQ_BOT_ROW = 20;

// ──────────────────────────────────────────────────── flanger comb flow ──
/* The Flanger's own display (2026-12-04, to the standard the owner signed off
 * for Compression that day; the Phaser has its own PhaserFlow below).
 *
 * TWO FREQUENCY GRAPHS, IN and OUT, on a STRAIGHT frequency scale (0 Hz at
 * the left edge to FLANGER_F_MAX at the right, in even steps). A flanger's
 * dips are evenly spaced in Hz: on a straight scale they LOOK evenly spaced,
 * like the teeth of a comb, and the sweep stretches and squeezes the whole
 * comb. (The older drawing used an octave scale, on which the same dips crowd
 * toward the right, and every text had to explain the scale: a drawing aid,
 * not the flanger. Rule 65.) The dotted line on OUT is the level of the sound
 * going in, named IN LEVEL on the drawing; the bold line is OUT.
 *
 * THE COPY DELAY GRAPH under them is the Chorus lab's own strip chart: how
 * late the copy is over the last FLANGER_GRAPH_SPAN_MS, NOW at its right
 * edge, on a fixed 0 to 9 ms scale, at the TRUE RATE. CENTER sets its height,
 * DEPTH how far it swings, RATE how often. Its history is RECORDED, so a
 * stretch that has been drawn never changes shape when a control moves (the
 * owner's 2026-11-22 rule). Beside it: the delay's range, and how far apart
 * the dips are over that range (1000 ÷ the delay in ms).
 *
 * The level line is the engine's own law (flangerScope.ts flangerMag; the
 * same H(f) the Phaser's SpectrumFlow draws for mode 0). A column of the
 * drawing takes the true highest and lowest level across its width, with the
 * exact tops and dips that fall inside it, so a dip never goes missing
 * between two columns. */
function flangerCombPath(
  kind: number,
  x0: number,
  x1: number,
  y0: number,
  yTop: number,
  yBot: number,
  pxPerDb: number,
  white: number,
  tau: number,
  mix: number,
  fb: number,
): SkPathT {
  'worklet';
  const p = Skia.PathBuilder.Make();
  const cols = Math.max(2, Math.floor(x1 - x0));
  const cw = (x1 - x0) / cols;
  const hiY: number[] = [];
  const loY: number[] = [];
  // Where the copy lines up with the original (a top) and where it is opposite (a dip).
  const even = Math.abs(1 - mix + mix / (1 - fb));
  const odd = Math.abs(1 - mix - mix / (1 + fb));
  for (let c = 0; c < cols; c++) {
    const fA = (FLANGER_F_MAX * c) / cols;
    const fB = (FLANGER_F_MAX * (c + 1)) / cols;
    const fm = Math.max(20, (fA + fB) / 2);
    const tilt = white > 0.5 ? 10 * Math.log10(fm / 1000) : 0;
    let mx = 1;
    let mn = 1;
    if (tau >= 0) {
      const a = flangerMag(fA, tau, mix, fb);
      const b = flangerMag(fB, tau, mix, fb);
      mx = a > b ? a : b;
      mn = a > b ? b : a;
      // The level turns round where 2·f·τ is a whole number: even = a top, odd = a dip.
      const kA = Math.ceil((2 * fA * tau) / 1000);
      const kB = Math.floor((2 * fB * tau) / 1000);
      for (let k = kA; k <= kB && k <= kA + 1; k++) {
        const v = k % 2 === 0 ? even : odd;
        if (v > mx) mx = v;
        if (v < mn) mn = v;
      }
    }
    const yH = y0 - (20 * Math.log10(Math.max(mx, 1e-5)) + tilt) * pxPerDb;
    const yL = y0 - (20 * Math.log10(Math.max(mn, 1e-5)) + tilt) * pxPerDb;
    hiY.push(Math.max(yTop, Math.min(yBot, yH)));
    loY.push(Math.max(yTop, Math.min(yBot, yL)));
  }
  if (kind === 0) {
    p.moveTo(x0, yBot);
    for (let c = 0; c < cols; c++) p.lineTo(x0 + (c + 0.5) * cw, hiY[c]);
    p.lineTo(x1, yBot);
    p.close();
  } else if (kind === 1) {
    for (let c = 0; c < cols; c++) {
      if (c === 0) p.moveTo(x0 + 0.5 * cw, hiY[c]);
      else p.lineTo(x0 + (c + 0.5) * cw, hiY[c]);
    }
    for (let c = cols - 1; c >= 0; c--) p.lineTo(x0 + (c + 0.5) * cw, loY[c] + 0.6);
    p.close();
  } else {
    for (let c = 0; c < cols; c++) {
      if (c === 0) p.moveTo(x0 + 0.5 * cw, hiY[c]);
      else p.lineTo(x0 + (c + 0.5) * cw, hiY[c]);
    }
  }
  return p.build();
}

function FlangerFlow({
  w,
  active,
  label,
  rateHz,
  depth,
  center,
  mix,
  feedback,
  white,
}: {
  w: number;
  active: boolean;
  label: string;
  rateHz: number;
  depth: number;
  /** CENTER, the delay in the middle of the sweep, ms. */
  center: number;
  mix: number;
  feedback: number;
  white: boolean;
}) {
  const ts = useStageTextScale();
  // The Compression display's layout, constant for constant: tall where the
  // glass has the room (the M glass), compact on a short phone's S glass.
  const glassH = useContext(StageGlassUnitsH);
  const tall = glassH >= COMP_FLOW_TALL_H - 1;
  const fillH = tall ? Math.max(COMP_FLOW_TALL_H, Math.floor(glassH)) : COMP_FLOW_H;
  const hw = tall ? Math.round((fillH - COMP_GR_GAP) * (COMP_WAVE_TALL_H / (COMP_WAVE_TALL_H + COMP_GR_TALL_H))) : COMP_WAVE_H;
  const grH = tall ? fillH - COMP_GR_GAP - hw : COMP_GR_H;
  const plotH = tall ? grH - (COMP_GR_TALL_H - COMP_GR_PLOT_TALL_H) : COMP_GR_PLOT_H;
  const stageX = w * STAGE_FRAC;
  /** The LFO at the TRUE rate (phase-continuous through a RATE change). */
  const lfo = usePhaseClock(active, rateHz);
  /** Seconds × 2π: the strip chart's time base. */
  const clock = usePhaseClock(active, 1);
  const depthG = useGlide(depth);
  const ctrG = useGlide(center);
  const mixG = useGlide(mix);
  const fbG = useGlide(feedback);
  const wh = white ? 1 : 0;

  const inX0 = 8;
  const inX1 = stageX - 18;
  const outX0 = stageX + 14;
  const outX1 = w - 8;
  const yTop = COMP_TOP_ROW;
  const yBot = hw - FREQ_BOT_ROW;
  /** One level scale for both graphs: FLANGER_DB_TOP at the top row, FLANGER_DB_FLOOR at the floor. */
  const pxPerDb = (yBot - yTop) / (FLANGER_DB_TOP - FLANGER_DB_FLOOR);
  /** 0 dB: the level of the sound going in. */
  const y0 = yTop + FLANGER_DB_TOP * pxPerDb;
  const yDb = (db: number) => y0 - db * pxPerDb;

  const inArea = useMemo(() => flangerCombPath(0, inX0, inX1, y0, yTop, yBot, pxPerDb, wh, -1, 0, 0), [inX0, inX1, y0, yTop, yBot, pxPerDb, wh]);
  const inLine = useMemo(() => flangerCombPath(2, inX0, inX1, y0, yTop, yBot, pxPerDb, wh, -1, 0, 0), [inX0, inX1, y0, yTop, yBot, pxPerDb, wh]);
  const refLine = useMemo(() => flangerCombPath(2, outX0, outX1, y0, yTop, yBot, pxPerDb, wh, -1, 0, 0), [outX0, outX1, y0, yTop, yBot, pxPerDb, wh]);
  const outArea = useDerivedValue(
    () => flangerCombPath(0, outX0, outX1, y0, yTop, yBot, pxPerDb, wh, flangerDelayMs(ctrG.value, depthG.value, lfo.value), mixG.value, fbG.value),
    [lfo, ctrG, depthG, mixG, fbG, outX0, outX1, y0, yTop, yBot, pxPerDb, wh],
  );
  const outBand = useDerivedValue(
    () => flangerCombPath(1, outX0, outX1, y0, yTop, yBot, pxPerDb, wh, flangerDelayMs(ctrG.value, depthG.value, lfo.value), mixG.value, fbG.value),
    [lfo, ctrG, depthG, mixG, fbG, outX0, outX1, y0, yTop, yBot, pxPerDb, wh],
  );

  const legendLine = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(outX0 + 2, yTop + 4.5);
    p.lineTo(outX0 + 16, yTop + 4.5);
    return p.build();
  }, [outX0, yTop]);
  // The scales: a tick at every 1000 Hz under each graph, a faint line at FLANGER_DB_GRID.
  const scale = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    const g = Skia.PathBuilder.Make();
    const marks: { x: number; t: string }[] = [];
    for (const [a, b] of [
      [inX0, inX1],
      [outX0, outX1],
    ]) {
      for (let f = 1000; f < FLANGER_F_MAX; f += 1000) {
        const x = a + ((b - a) * f) / FLANGER_F_MAX;
        p.moveTo(x, yBot + 1);
        p.lineTo(x, yBot + 4);
        marks.push({ x, t: `${f / 1000}k` });
      }
      g.moveTo(a, y0 - FLANGER_DB_GRID * pxPerDb);
      g.lineTo(b, y0 - FLANGER_DB_GRID * pxPerDb);
    }
    return { p: p.build(), g: g.build(), marks };
  }, [inX0, inX1, outX0, outX1, yBot, y0, pxPerDb]);

  // ── the COPY DELAY graph ──
  const gx0 = outX0;
  const gx1 = outX1;
  const gLen = gx1 - gx0;
  const stepMs = FLANGER_GRAPH_SPAN_MS / FLANGER_GRAPH_SAMPLES;
  const stepPx = gLen / FLANGER_GRAPH_SAMPLES;
  const msSpan = FLANGER_GRAPH_MAX_MS - FLANGER_GRAPH_MIN_MS;
  /** The recorded delays, oldest first, one every stepMs. */
  const hist = useSharedValue<number[]>([]);
  /** The clock time of the newest recorded sample, ms. */
  const histT = useSharedValue(0);
  useAnimatedReaction(
    () => clock.value,
    (c) => {
      const nowMs = (c / (2 * Math.PI)) * 1000;
      const turn = (2 * Math.PI * rateHz) / 1000; // LFO radians per ms
      const a = hist.value;
      if (a.length !== FLANGER_GRAPH_SAMPLES || nowMs - histT.value > FLANGER_GRAPH_SPAN_MS || nowMs < histT.value) {
        // The first frame (or a long pause): the LFO was running all along,
        // so the chart starts with what it had drawn by now.
        const seed: number[] = [];
        for (let i = 0; i < FLANGER_GRAPH_SAMPLES; i++) {
          seed.push(flangerDelayMs(ctrG.value, depthG.value, lfo.value - turn * (FLANGER_GRAPH_SAMPLES - 1 - i) * stepMs));
        }
        hist.value = seed;
        histT.value = nowMs;
        return;
      }
      if (nowMs - histT.value < stepMs) return;
      const next = a.slice();
      let t = histT.value;
      while (nowMs - t >= stepMs) {
        t += stepMs;
        next.push(flangerDelayMs(ctrG.value, depthG.value, lfo.value - turn * (nowMs - t)));
        next.shift();
      }
      hist.value = next;
      histT.value = t;
    },
    [rateHz, stepMs],
  );
  const delayPath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const a = hist.value;
    const n = a.length;
    const nowMs = (clock.value / (2 * Math.PI)) * 1000;
    const yOf = (tau: number) => {
      const f = (FLANGER_GRAPH_MAX_MS - tau) / msSpan;
      return COMP_GR_Y0 + plotH * (f < 0 ? 0 : f > 1 ? 1 : f);
    };
    const lead = Math.min(1, Math.max(0, (nowMs - histT.value) / stepMs));
    let started = false;
    for (let i = 0; i < n; i++) {
      const x = gx1 - (n - 1 - i + lead) * stepPx;
      if (x < gx0) continue;
      if (!started) {
        p.moveTo(x, yOf(a[i]));
        started = true;
      } else p.lineTo(x, yOf(a[i]));
    }
    // …and NOW, at the right edge: the delay the OUT graph above is drawing.
    const yNow = yOf(flangerDelayMs(ctrG.value, depthG.value, lfo.value));
    if (started) p.lineTo(gx1, yNow);
    else p.moveTo(gx1, yNow);
    return p.build();
  }, [clock, hist, histT, lfo, ctrG, depthG, gx0, gx1, stepPx, stepMs, plotH, msSpan]);

  /** The graph's grid: a line every 2 ms of delay, a division every second. */
  const graphGrid = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (let ms = 2; ms <= 8; ms += 2) {
      const y = COMP_GR_Y0 + (plotH * (FLANGER_GRAPH_MAX_MS - ms)) / msSpan;
      p.moveTo(gx0, y);
      p.lineTo(gx1, y);
    }
    const divPx = (gLen * FLANGER_GRAPH_DIV_MS) / FLANGER_GRAPH_SPAN_MS;
    for (let x = gx1; x >= gx0 - 0.5; x -= divPx) {
      p.moveTo(x, COMP_GR_Y0);
      p.lineTo(x, COMP_GR_Y0 + plotH);
    }
    return p.build();
  }, [gx0, gx1, gLen, plotH, msSpan]);

  const rangeText = flangerRangeText(center, depth);
  // The copy alone with no feedback has no dips: the readout says so in words,
  // never a spacing for dips that are not there.
  const noDips = flangerHasNoDips(mix, feedback);
  const dipsText = noDips ? 'NONE' : flangerDipsText(center, depth);

  // The walk lights the flanger's parts by name, so the spots stay right at
  // every size (rule 41).
  const waveRef = useRef<View>(null);
  const inRef = useRef<View>(null);
  const outRef = useRef<View>(null);
  const graphRef = useRef<View>(null);
  const dipsRef = useRef<View>(null);
  useGuideRegion('flanger.wave', waveRef);
  useGuideRegion('flanger.in', inRef);
  useGuideRegion('flanger.out', outRef);
  useGuideRegion('flanger.graph', graphRef);
  useGuideRegion('flanger.dips', dipsRef);

  const gut = gx0 - 6;
  const lbl = (left: number, top: number, width: number, align: 'left' | 'right' | 'center') => ({
    left: left * ts, top: top * ts, width: width * ts, textAlign: align, fontSize: 9 * ts,
  });
  const floorY = COMP_GR_Y0 + plotH;
  const yMs = (ms: number) => COMP_GR_Y0 + (plotH * (FLANGER_GRAPH_MAX_MS - ms)) / msSpan;
  return (
    <View>
      <View ref={waveRef} collapsable={false}>
        <FlowScene
          w={w}
          h={hw}
          label={label}
          zeroY={null}
          overlay={
            <>
              {scale.marks.map((m, i) => (
                <GlassText key={i} x={m.x} y={yBot + 3} text={m.t} w={22} size={9} />
              ))}
              <GlassText x={inX1} y={yBot + 3} align="right" text="Hz" w={16} size={9} />
              <GlassText x={outX1} y={yBot + 3} align="right" text="Hz" w={16} size={9} />
              {/* The level scale, on IN (both graphs share it). Each label sits
                  under its own line at the right end, where neither source's
                  line runs: PINK NOISE is level with 0 dB, WHITE NOISE is above it there. */}
              <GlassText x={inX1 - 2} y={yDb(0) + 1} align="right" text="0 dB" w={40} size={9} />
              <GlassText x={inX1 - 2} y={yDb(FLANGER_DB_GRID) + 1} align="right" text={`−${-FLANGER_DB_GRID} dB`} w={44} size={9} />
              <GlassText x={52} y={6} align="left" w={90} text={white ? 'WHITE NOISE' : 'PINK NOISE'} />
              {/* The OUT title names what its dips ARE (owner 2026-11-15, D62 item FL-04). */}
              <GlassText x={outX0} y={6} align="left" w={112} text="DIPS = CANCELED HERE" />
              {/* The dotted line, named on the drawing (rule 39): a legend in the
                  top of the graph, which no setting's peaks reach, so nothing
                  that moves ever passes behind the words (rule 65). */}
              <GlassText x={outX0 + 19} y={yTop - 2} align="left" text="IN LEVEL" w={56} size={9} />
            </>
          }
        >
          <Path path={scale.g} color={FRAME} style="stroke" strokeWidth={1} opacity={0.9} />
          <SkLine p1={vec(inX0, y0)} p2={vec(inX1, y0)} color={ZERO} strokeWidth={1} />
          <SkLine p1={vec(outX0, y0)} p2={vec(outX1, y0)} color={ZERO} strokeWidth={1} />
          <SkLine p1={vec(inX0, yBot)} p2={vec(inX1, yBot)} color={FRAME} strokeWidth={1} />
          <SkLine p1={vec(outX0, yBot)} p2={vec(outX1, yBot)} color={FRAME} strokeWidth={1} />
          <Path path={scale.p} color={DIM} style="stroke" strokeWidth={1} opacity={0.7} />
          <Path path={inArea}>
            <LinearGradient start={vec(0, yTop)} end={vec(0, yBot)} colors={['rgba(154,156,168,0.32)', 'rgba(154,156,168,0.04)']} />
          </Path>
          <Path path={inLine} color={DIM} style="stroke" strokeWidth={1.4} opacity={0.9} />
          <Path path={outArea}>
            <LinearGradient start={vec(0, yTop)} end={vec(0, yBot)} colors={['rgba(255,198,77,0.34)', 'rgba(255,198,77,0.04)']} />
          </Path>
          <Path path={outBand} color={AMBER} opacity={0.95} />
          <FlowGlow path={outBand} width={1.2} />
          <Path path={refLine} color={DIM} style="stroke" strokeWidth={1} opacity={0.75}>
            <DashPathEffect intervals={[2, 3]} />
          </Path>
          {/* The legend's sample of that dotted line. */}
          <Path path={legendLine} color={DIM} style="stroke" strokeWidth={1} opacity={0.9}>
            <DashPathEffect intervals={[2, 3]} />
          </Path>
        </FlowScene>
        <View ref={inRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: (stageX - 8) * ts, height: hw * ts }} />
        <View ref={outRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: (stageX + 8) * ts, top: 0, width: (w - stageX - 8) * ts, height: hw * ts }} />
      </View>
      <View ref={graphRef} collapsable={false} style={{ width: w * ts, height: grH * ts, marginTop: COMP_GR_GAP * ts }}>
        <Canvas style={{ position: 'absolute', width: w * ts, height: grH * ts }}>
          <Group transform={[{ scale: ts }]}>
            <RoundedRect x={0} y={0} width={w} height={grH} r={6} color={BG} />
            <Path path={graphGrid} color={FRAME} style="stroke" strokeWidth={1} />
            {/* The copy's delay, in the Chorus lab's color for it (one quantity, one color). */}
            <Path path={delayPath} color={BLUE} style="stroke" strokeWidth={1.5} strokeJoin="round" />
            <RoundedRect x={0.5} y={0.5} width={w - 1} height={grH - 1} r={5.5} color={FRAME} style="stroke" strokeWidth={1} />
          </Group>
        </Canvas>
        <Text style={[flowStyles.note, { fontSize: 10 * ts, left: 6 * ts, top: 1 * ts, color: BLUE }]}>COPY DELAY</Text>
        <Text {...fitValue(10 * ts)} style={[flowStyles.tag, { fontSize: 10 * ts, letterSpacing: 0.5 * ts, left: 6 * ts, top: 14 * ts, width: (gut - 40) * ts, color: BLUE }]}>
          {rangeText}
        </Text>
        <View ref={dipsRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: 4 * ts, top: 27 * ts, width: (gut - 40) * ts, height: 25 * ts }} />
        <Text style={[flowStyles.stripDim, lbl(6, 28, gut - 40, 'left'), { color: AMBER }]}>{noDips ? 'DIPS' : 'DIPS EVERY'}</Text>
        <Text {...fitValue(10 * ts)} style={[flowStyles.tag, { fontSize: 10 * ts, letterSpacing: 0.5 * ts, left: 6 * ts, top: 39 * ts, width: (gut - 40) * ts, color: AMBER }]}>
          {dipsText}
        </Text>
        {/* A cropped display drops a label, never a number: the short glass has
            no room for this line. The line under the display says it is a model. */}
        {tall ? <Text style={[flowStyles.stripDim, lbl(6, 53, gut - 40, 'left')]}>MODEL, NOT MEASURED</Text> : null}
        {(tall ? [8, 6, 4, 2] : [8, 4]).map((ms) => (
          <Text key={ms} style={[flowStyles.stripTxt, lbl(gut - 40, yMs(ms) - 6, 38, 'right')]}>{`${ms} ms`}</Text>
        ))}
        <Text style={[flowStyles.stripDim, lbl(gx0, floorY + 1, 60, 'left')]}>{`${FLANGER_GRAPH_SPAN_MS / 1000} s AGO`}</Text>
        <Text style={[flowStyles.stripDim, lbl(gx1 - 50, floorY + 1, 50, 'right')]}>NOW</Text>
      </View>
    </View>
  );
}

// ───────────────────────────────────────────────────── phaser dips flow ──
/* The Phaser's own display (2026-12-04, to the standard the owner signed off
 * for Compression that day; built on the Flanger's FlangerFlow above).
 *
 * TWO FREQUENCY GRAPHS, IN and OUT, on an OCTAVE scale (PHASER_F_MIN at the
 * left edge to PHASER_F_MAX at the right, every octave the same width): a
 * phaser's dips move by octaves, so on this scale the whole group slides left
 * and right without changing shape. The dotted line on OUT is the level of
 * the sound going in, named IN LEVEL on the drawing; the bold line is OUT.
 *
 * THE SWEEP GRAPH under them is the Flanger lab's strip chart for the
 * phaser's moving part: where the middle of the dips is (the all-pass
 * corner) over the last PHASER_GRAPH_SPAN_MS, NOW at its right edge, on a
 * fixed 80 Hz to 10 kHz octave scale, at the TRUE RATE. CENTER sets its
 * height, DEPTH (SWEEP) how far it swings, RATE how often; at STATIC it is a
 * level line. Its history is RECORDED, so a stretch that has been drawn never
 * changes shape when a control moves (the owner's 2026-11-22 rule). Beside
 * it: the range the middle of the dips covers, and how many dips there are
 * (one for every two STAGES).
 *
 * The level line is the engine's own law (phaserScope.ts phaserMag). STAGES
 * changes in one step, as the engine's does: a row of 5 stages does not
 * exist, so the drawing never shows one. A column of the drawing takes the
 * highest and lowest level across its width, and with RES at 0% the exact
 * frequency of each full cancel, so a dip never goes missing between two
 * columns. */
function phaserDipsPath(
  kind: number,
  x0: number,
  x1: number,
  y0: number,
  yTop: number,
  yBot: number,
  pxPerDb: number,
  white: number,
  fc: number,
  stages: number,
  fb: number,
): SkPathT {
  'worklet';
  const p = Skia.PathBuilder.Make();
  const cols = Math.max(2, Math.floor(x1 - x0));
  const cw = (x1 - x0) / cols;
  const lr = Math.log(PHASER_F_MAX / PHASER_F_MIN);
  const hiY: number[] = [];
  const loY: number[] = [];
  // With RES at 0% each dip is a full cancel at one exact frequency.
  const exact: number[] = [];
  if (fc >= 0 && Math.abs(fb) < 0.001) {
    const tc = Math.tan((Math.PI * fc) / PHASER_FS);
    for (let k = 1; k <= Math.floor(stages / 2); k++) {
      exact.push((PHASER_FS / Math.PI) * Math.atan(tc * Math.tan(((2 * k - 1) * Math.PI) / (2 * stages))));
    }
  }
  for (let c = 0; c < cols; c++) {
    const fA = PHASER_F_MIN * Math.exp((lr * c) / cols);
    const fB = PHASER_F_MIN * Math.exp((lr * (c + 1)) / cols);
    const fm = Math.sqrt(fA * fB);
    const tilt = white > 0.5 ? 10 * Math.log10(fm / 1000) : 0;
    let mx = 1;
    let mn = 1;
    if (fc >= 0) {
      mx = 0;
      mn = 1e9;
      for (let s = 0; s <= 4; s++) {
        const m = phaserMag(fA * Math.pow(fB / fA, s / 4), fc, stages, fb, PHASER_MIX);
        if (m > mx) mx = m;
        if (m < mn) mn = m;
      }
      for (let k = 0; k < exact.length; k++) {
        if (exact[k] >= fA && exact[k] <= fB) mn = 0;
      }
    }
    const yH = y0 - (20 * Math.log10(Math.max(mx, 1e-5)) + tilt) * pxPerDb;
    const yL = y0 - (20 * Math.log10(Math.max(mn, 1e-5)) + tilt) * pxPerDb;
    hiY.push(Math.max(yTop, Math.min(yBot, yH)));
    loY.push(Math.max(yTop, Math.min(yBot, yL)));
  }
  if (kind === 0) {
    p.moveTo(x0, yBot);
    for (let c = 0; c < cols; c++) p.lineTo(x0 + (c + 0.5) * cw, hiY[c]);
    p.lineTo(x1, yBot);
    p.close();
  } else if (kind === 1) {
    for (let c = 0; c < cols; c++) {
      if (c === 0) p.moveTo(x0 + 0.5 * cw, hiY[c]);
      else p.lineTo(x0 + (c + 0.5) * cw, hiY[c]);
    }
    for (let c = cols - 1; c >= 0; c--) p.lineTo(x0 + (c + 0.5) * cw, loY[c] + 0.6);
    p.close();
  } else {
    for (let c = 0; c < cols; c++) {
      if (c === 0) p.moveTo(x0 + 0.5 * cw, hiY[c]);
      else p.lineTo(x0 + (c + 0.5) * cw, hiY[c]);
    }
  }
  return p.build();
}

function PhaserFlow({
  w,
  active,
  label,
  rateHz,
  depth,
  center,
  feedback,
  stages,
  white,
}: {
  w: number;
  active: boolean;
  label: string;
  rateHz: number;
  depth: number;
  /** CENTER, the corner in the middle of the sweep, Hz. */
  center: number;
  feedback: number;
  stages: number;
  white: boolean;
}) {
  const ts = useStageTextScale();
  // The Compression display's layout, constant for constant: tall where the
  // glass has the room (the M glass), compact on a short phone's S glass.
  const glassH = useContext(StageGlassUnitsH);
  const tall = glassH >= COMP_FLOW_TALL_H - 1;
  const fillH = tall ? Math.max(COMP_FLOW_TALL_H, Math.floor(glassH)) : COMP_FLOW_H;
  const hw = tall ? Math.round((fillH - COMP_GR_GAP) * (COMP_WAVE_TALL_H / (COMP_WAVE_TALL_H + COMP_GR_TALL_H))) : COMP_WAVE_H;
  const grH = tall ? fillH - COMP_GR_GAP - hw : COMP_GR_H;
  const plotH = tall ? grH - (COMP_GR_TALL_H - COMP_GR_PLOT_TALL_H) : COMP_GR_PLOT_H;
  const stageX = w * STAGE_FRAC;
  /** The LFO at the TRUE rate (phase-continuous through a RATE change). */
  const lfo = usePhaseClock(active, rateHz);
  /** Seconds × 2π: the strip chart's time base. */
  const clock = usePhaseClock(active, 1);
  const depthG = useGlide(depth);
  const ctrG = useGlide(center);
  const fbG = useGlide(feedback);
  const wh = white ? 1 : 0;

  const inX0 = 8;
  const inX1 = stageX - 18;
  const outX0 = stageX + 14;
  const outX1 = w - 8;
  const yTop = COMP_TOP_ROW;
  const yBot = hw - FREQ_BOT_ROW;
  /** One level scale for both graphs: PHASER_DB_TOP at the top row, PHASER_DB_FLOOR at the floor. */
  const pxPerDb = (yBot - yTop) / (PHASER_DB_TOP - PHASER_DB_FLOOR);
  /** 0 dB: the level of the sound going in. */
  const y0 = yTop + PHASER_DB_TOP * pxPerDb;
  const yDb = (db: number) => y0 - db * pxPerDb;

  const inArea = useMemo(() => phaserDipsPath(0, inX0, inX1, y0, yTop, yBot, pxPerDb, wh, -1, 0, 0), [inX0, inX1, y0, yTop, yBot, pxPerDb, wh]);
  const inLine = useMemo(() => phaserDipsPath(2, inX0, inX1, y0, yTop, yBot, pxPerDb, wh, -1, 0, 0), [inX0, inX1, y0, yTop, yBot, pxPerDb, wh]);
  const refLine = useMemo(() => phaserDipsPath(2, outX0, outX1, y0, yTop, yBot, pxPerDb, wh, -1, 0, 0), [outX0, outX1, y0, yTop, yBot, pxPerDb, wh]);
  const outArea = useDerivedValue(
    () => phaserDipsPath(0, outX0, outX1, y0, yTop, yBot, pxPerDb, wh, phaserCornerHz(ctrG.value, depthG.value, lfo.value), stages, fbG.value),
    [lfo, ctrG, depthG, fbG, stages, outX0, outX1, y0, yTop, yBot, pxPerDb, wh],
  );
  const outBand = useDerivedValue(
    () => phaserDipsPath(1, outX0, outX1, y0, yTop, yBot, pxPerDb, wh, phaserCornerHz(ctrG.value, depthG.value, lfo.value), stages, fbG.value),
    [lfo, ctrG, depthG, fbG, stages, outX0, outX1, y0, yTop, yBot, pxPerDb, wh],
  );

  const legendLine = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(outX0 + 2, yTop + 4.5);
    p.lineTo(outX0 + 16, yTop + 4.5);
    return p.build();
  }, [outX0, yTop]);
  // The scales: a tick at 100, 1000 and 10 000 Hz under each graph, a faint line at PHASER_DB_GRID.
  const scale = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    const g = Skia.PathBuilder.Make();
    const marks: { x: number; t: string }[] = [];
    const lr = Math.log(PHASER_F_MAX / PHASER_F_MIN);
    for (const [a, b] of [
      [inX0, inX1],
      [outX0, outX1],
    ]) {
      for (const [f, t] of [
        [100, '100'],
        [1000, '1k'],
        [10000, '10k'],
      ] as const) {
        const x = a + ((b - a) * Math.log(f / PHASER_F_MIN)) / lr;
        p.moveTo(x, yBot + 1);
        p.lineTo(x, yBot + 4);
        marks.push({ x, t });
      }
      g.moveTo(a, y0 - PHASER_DB_GRID * pxPerDb);
      g.lineTo(b, y0 - PHASER_DB_GRID * pxPerDb);
    }
    return { p: p.build(), g: g.build(), marks };
  }, [inX0, inX1, outX0, outX1, yBot, y0, pxPerDb]);

  // ── the SWEEP graph ──
  const gx0 = outX0;
  const gx1 = outX1;
  const gLen = gx1 - gx0;
  const stepMs = PHASER_GRAPH_SPAN_MS / PHASER_GRAPH_SAMPLES;
  const stepPx = gLen / PHASER_GRAPH_SAMPLES;
  const lnSpan = Math.log(PHASER_GRAPH_MAX_HZ / PHASER_GRAPH_MIN_HZ);
  /** The recorded corners, oldest first, one every stepMs. */
  const hist = useSharedValue<number[]>([]);
  /** The clock time of the newest recorded sample, ms. */
  const histT = useSharedValue(0);
  useAnimatedReaction(
    () => clock.value,
    (c) => {
      const nowMs = (c / (2 * Math.PI)) * 1000;
      const turn = (2 * Math.PI * rateHz) / 1000; // LFO radians per ms
      const a = hist.value;
      if (a.length !== PHASER_GRAPH_SAMPLES || nowMs - histT.value > PHASER_GRAPH_SPAN_MS || nowMs < histT.value) {
        // The first frame (or a long pause): the LFO was running all along,
        // so the chart starts with what it had drawn by now.
        const seed: number[] = [];
        for (let i = 0; i < PHASER_GRAPH_SAMPLES; i++) {
          seed.push(phaserCornerHz(ctrG.value, depthG.value, lfo.value - turn * (PHASER_GRAPH_SAMPLES - 1 - i) * stepMs));
        }
        hist.value = seed;
        histT.value = nowMs;
        return;
      }
      if (nowMs - histT.value < stepMs) return;
      const next = a.slice();
      let t = histT.value;
      while (nowMs - t >= stepMs) {
        t += stepMs;
        next.push(phaserCornerHz(ctrG.value, depthG.value, lfo.value - turn * (nowMs - t)));
        next.shift();
      }
      hist.value = next;
      histT.value = t;
    },
    [rateHz, stepMs],
  );
  const sweepPath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const a = hist.value;
    const n = a.length;
    const nowMs = (clock.value / (2 * Math.PI)) * 1000;
    const yOf = (fc: number) => {
      const f = Math.log(PHASER_GRAPH_MAX_HZ / fc) / lnSpan;
      return COMP_GR_Y0 + plotH * (f < 0 ? 0 : f > 1 ? 1 : f);
    };
    const lead = Math.min(1, Math.max(0, (nowMs - histT.value) / stepMs));
    let started = false;
    for (let i = 0; i < n; i++) {
      const x = gx1 - (n - 1 - i + lead) * stepPx;
      if (x < gx0) continue;
      if (!started) {
        p.moveTo(x, yOf(a[i]));
        started = true;
      } else p.lineTo(x, yOf(a[i]));
    }
    // …and NOW, at the right edge: the corner the OUT graph above is drawing.
    const yNow = yOf(phaserCornerHz(ctrG.value, depthG.value, lfo.value));
    if (started) p.lineTo(gx1, yNow);
    else p.moveTo(gx1, yNow);
    return p.build();
  }, [clock, hist, histT, lfo, ctrG, depthG, gx0, gx1, stepPx, stepMs, plotH, lnSpan]);

  const yHz = (hz: number) => COMP_GR_Y0 + (plotH * Math.log(PHASER_GRAPH_MAX_HZ / hz)) / lnSpan;
  /** The graph's grid: a line at every labeled frequency, a division every 2 seconds. */
  const graphGrid = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (const hz of PHASER_GRAPH_LINES_HZ) {
      const y = COMP_GR_Y0 + (plotH * Math.log(PHASER_GRAPH_MAX_HZ / hz)) / lnSpan;
      p.moveTo(gx0, y);
      p.lineTo(gx1, y);
    }
    const divPx = (gLen * PHASER_GRAPH_DIV_MS) / PHASER_GRAPH_SPAN_MS;
    for (let x = gx1; x >= gx0 - 0.5; x -= divPx) {
      p.moveTo(x, COMP_GR_Y0);
      p.lineTo(x, COMP_GR_Y0 + plotH);
    }
    return p.build();
  }, [gx0, gx1, gLen, plotH, lnSpan]);

  const rangeText = phaserRangeText(center, depth);
  const dipsText = `${phaserDipCount(stages)}`;

  // The walk lights the phaser's parts by name, so the spots stay right at
  // every size (rule 41).
  const waveRef = useRef<View>(null);
  const inRef = useRef<View>(null);
  const outRef = useRef<View>(null);
  const graphRef = useRef<View>(null);
  const dipsRef = useRef<View>(null);
  useGuideRegion('phaser.wave', waveRef);
  useGuideRegion('phaser.in', inRef);
  useGuideRegion('phaser.out', outRef);
  useGuideRegion('phaser.graph', graphRef);
  useGuideRegion('phaser.dips', dipsRef);

  const gut = gx0 - 6;
  const lbl = (left: number, top: number, width: number, align: 'left' | 'right' | 'center') => ({
    left: left * ts, top: top * ts, width: width * ts, textAlign: align, fontSize: 9 * ts,
  });
  const floorY = COMP_GR_Y0 + plotH;
  return (
    <View>
      <View ref={waveRef} collapsable={false}>
        <FlowScene
          w={w}
          h={hw}
          label={label}
          zeroY={null}
          overlay={
            <>
              {scale.marks.map((m, i) => (
                <GlassText key={i} x={m.x} y={yBot + 3} text={m.t} w={28} size={9} />
              ))}
              {/* The unit follows the first mark of each graph ("100 Hz"): on the
                  narrow IN graph there is no room for it after "10k" (2026-12-04). */}
              {scale.marks
                .filter((m) => m.t === '100')
                .map((m, i) => (
                  <GlassText key={`hz${i}`} x={m.x + 11} y={yBot + 3} align="left" text="Hz" w={16} size={9} />
                ))}
              {/* The level scale, on IN (both graphs share it). Each label sits
                  under its own line at the right end, where neither source's
                  line runs: PINK NOISE is level with 0 dB, WHITE NOISE is above it there. */}
              <GlassText x={inX1 - 2} y={yDb(0) + 1} align="right" text="0 dB" w={40} size={9} />
              <GlassText x={inX1 - 2} y={yDb(PHASER_DB_GRID) + 1} align="right" text={`−${-PHASER_DB_GRID} dB`} w={44} size={9} />
              <GlassText x={52} y={6} align="left" w={90} text={white ? 'WHITE NOISE' : 'PINK NOISE'} />
              {/* The OUT title names what its dips ARE, as the Flanger's does. */}
              <GlassText x={outX0} y={6} align="left" w={112} text="DIPS = CANCELED HERE" />
              {/* The dotted line, named on the drawing (rule 39): a legend in the
                  top of the graph, which no setting's peaks reach at the left
                  edge, so nothing that moves passes behind the words (rule 65). */}
              <GlassText x={outX0 + 19} y={yTop - 2} align="left" text="IN LEVEL" w={56} size={9} />
            </>
          }
        >
          <Path path={scale.g} color={FRAME} style="stroke" strokeWidth={1} opacity={0.9} />
          <SkLine p1={vec(inX0, y0)} p2={vec(inX1, y0)} color={ZERO} strokeWidth={1} />
          <SkLine p1={vec(outX0, y0)} p2={vec(outX1, y0)} color={ZERO} strokeWidth={1} />
          <SkLine p1={vec(inX0, yBot)} p2={vec(inX1, yBot)} color={FRAME} strokeWidth={1} />
          <SkLine p1={vec(outX0, yBot)} p2={vec(outX1, yBot)} color={FRAME} strokeWidth={1} />
          <Path path={scale.p} color={DIM} style="stroke" strokeWidth={1} opacity={0.7} />
          <Path path={inArea}>
            <LinearGradient start={vec(0, yTop)} end={vec(0, yBot)} colors={['rgba(154,156,168,0.32)', 'rgba(154,156,168,0.04)']} />
          </Path>
          <Path path={inLine} color={DIM} style="stroke" strokeWidth={1.4} opacity={0.9} />
          <Path path={outArea}>
            <LinearGradient start={vec(0, yTop)} end={vec(0, yBot)} colors={['rgba(255,198,77,0.34)', 'rgba(255,198,77,0.04)']} />
          </Path>
          <Path path={outBand} color={AMBER} opacity={0.95} />
          <FlowGlow path={outBand} width={1.2} />
          <Path path={refLine} color={DIM} style="stroke" strokeWidth={1} opacity={0.75}>
            <DashPathEffect intervals={[2, 3]} />
          </Path>
          {/* The legend's sample of that dotted line. */}
          <Path path={legendLine} color={DIM} style="stroke" strokeWidth={1} opacity={0.9}>
            <DashPathEffect intervals={[2, 3]} />
          </Path>
        </FlowScene>
        <View ref={inRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: (stageX - 8) * ts, height: hw * ts }} />
        <View ref={outRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: (stageX + 8) * ts, top: 0, width: (w - stageX - 8) * ts, height: hw * ts }} />
      </View>
      <View ref={graphRef} collapsable={false} style={{ width: w * ts, height: grH * ts, marginTop: COMP_GR_GAP * ts }}>
        <Canvas style={{ position: 'absolute', width: w * ts, height: grH * ts }}>
          <Group transform={[{ scale: ts }]}>
            <RoundedRect x={0} y={0} width={w} height={grH} r={6} color={BG} />
            <Path path={graphGrid} color={FRAME} style="stroke" strokeWidth={1} />
            {/* The moving part, in the color the Chorus and Flanger labs use for theirs. */}
            <Path path={sweepPath} color={BLUE} style="stroke" strokeWidth={1.5} strokeJoin="round" />
            <RoundedRect x={0.5} y={0.5} width={w - 1} height={grH - 1} r={5.5} color={FRAME} style="stroke" strokeWidth={1} />
          </Group>
        </Canvas>
        <Text style={[flowStyles.note, { fontSize: 10 * ts, left: 6 * ts, top: 1 * ts, color: BLUE }]}>SWEEP</Text>
        <Text {...fitValue(10 * ts)} style={[flowStyles.tag, { fontSize: 10 * ts, letterSpacing: 0.5 * ts, left: 6 * ts, top: 14 * ts, width: (gut - 50) * ts, color: BLUE }]}>
          {rangeText}
        </Text>
        <View ref={dipsRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: 4 * ts, top: 27 * ts, width: (gut - 50) * ts, height: 25 * ts }} />
        <Text style={[flowStyles.stripDim, lbl(6, 28, gut - 50, 'left'), { color: AMBER }]}>DIPS</Text>
        <Text {...fitValue(10 * ts)} style={[flowStyles.tag, { fontSize: 10 * ts, letterSpacing: 0.5 * ts, left: 6 * ts, top: 39 * ts, width: (gut - 50) * ts, color: AMBER }]}>
          {dipsText}
        </Text>
        {/* A cropped display drops a label, never a number: the short glass has
            no room for this line. The line under the display says it is a model. */}
        {tall ? <Text style={[flowStyles.stripDim, lbl(6, 53, gut - 50, 'left')]}>MODEL, NOT MEASURED</Text> : null}
        {(tall ? PHASER_GRAPH_LINES_HZ : PHASER_GRAPH_LINES_HZ.filter((_hz, i) => i % 2 === 0)).map((hz) => (
          <Text key={hz} style={[flowStyles.stripTxt, lbl(gut - 48, yHz(hz) - 6, 46, 'right')]}>{`${hz} Hz`}</Text>
        ))}
        <Text style={[flowStyles.stripDim, lbl(gx0, floorY + 1, 60, 'left')]}>{`${PHASER_GRAPH_SPAN_MS / 1000} s AGO`}</Text>
        <Text style={[flowStyles.stripDim, lbl(gx1 - 50, floorY + 1, 50, 'right')]}>NOW</Text>
      </View>
    </View>
  );
}

// ──────────────────────────────────────────────── comp/gate/limiter flow ──
// The SOURCE's signal travels in on one real time base (see the time-domain
// note above); past the stage it carries the transfer law applied THROUGH the
// envelope follower — loud parts squeezed (comp/limiter), quiet tails dropped
// (gate). Drawn as a DAW overview: linear amplitude, min/max per column.
// Where the engine runs, the LIVE measured GR drives the stage glow.
function DynamicsFlow({
  w,
  h,
  active,
  label,
  mode,
  thresholdDb,
  ratio,
  rangeDb,
  ceilingDb,
  makeupDb,
  attackMs,
  releaseMs,
  holdMs,
  grDb,
  signal,
  clickAnchor,
}: {
  w: number;
  h: number;
  active: boolean;
  label: string;
  mode: 'compressor' | 'gate' | 'limiter';
  thresholdDb: number;
  ratio: number;
  rangeDb: number;
  ceilingDb: number;
  makeupDb: number;
  attackMs: number;
  releaseMs: number;
  holdMs: number;
  grDb: number;
  signal?: DynSignal;
  /** The heard CLICK train (FxLabScreen), wall-clock ms. */
  clickAnchor?: ClickAnchor;
}) {
  const stageX = w * STAGE_FRAC;
  // ONE clock, in real seconds: phase/2π = seconds, so the picture moves at
  // the true speed of the signal and hits arrive at the click's real tempo.
  const clock = usePhaseClock(active, 1);
  const thrG = useGlide(thresholdDb);
  const ratG = useGlide(ratio);
  const rngG = useGlide(rangeDb);
  const ceilG = useGlide(ceilingDb);
  const mkG = useGlide(makeupDb);
  const atkG = useGlide(attackMs);
  const relG = useGlide(releaseMs);
  const holdG = useGlide(holdMs);
  const grG = useGlide(grDb, 140); // LIVE measured GR → stage glow
  const glow = useDerivedValue(() => Math.min(grG.value / 12, 1), [grG]);
  const sigKind = signal?.kind === 'steady' ? 1 : signal?.kind === 'noise' ? 2 : 0;
  const periodMs = signal?.kind === 'hits' ? Math.max(100, signal.periodMs) : 500;
  /** [P, origin] the worklets draw from (useHitGrid: a tempo change stretches the train). */
  const grid = useHitGrid(clock, periodMs, signal?.kind === 'hits' ? clickAnchor : undefined);
  /** The window keeps step with the CLICK's tempo (owner 2026-11-25): OUT
   *  spans DYN_WINDOW_MS × opening ÷ live BPM, so the hits cross at the pace
   *  of the click you hear and the glass holds as many of them; 1 at the lab's
   *  own tempo (the old picture). Every shape stays at its true duration. */
  const winScale = signal?.kind === 'hits' ? (signal.windowScale ?? 1) : 1;
  // The compressor (the REAL 5 ms click, `signal.ping`) draws in CompFlow
  // since the owner review 2026-12-01; this flow is the gate's and the
  // limiter's, whose CLICK is the DRUM-HIT MODEL.

  /** Shared time base: the OUT half defines ms-per-pixel and the IN half
   *  uses the same, so one hit is the SAME WIDTH on both sides of the stage —
   *  it is one signal crossing one processor. */
  const inX0 = 6;
  const inX1 = stageX - 16;
  const outX0 = stageX + 10;
  const outX1 = w - 6;
  const msPerPx = (DYN_WINDOW_MS * winScale) / Math.max(1, outX1 - outX0);
  const mid = h / 2;
  /** Half-height of the panel edge (= DYN_TOP_DB). */
  const A = h / 2 - 5;
  /** Where ±0 dBFS would sit: the level gradient is pinned to TRUE full
   *  scale (levelColor: "the colour tracks true level regardless of vertical
   *  zoom"), so a −20 dBFS hit reads in the quiet colours it really is. */
  const fsHalf = A * Math.pow(10, -DYN_TOP_DB / 20);

  const inPath = useDerivedValue(() => {
    const g = grid.value;
    const periodMs = g[0];
    const now = hitNowMs(clock.value, g);
    const p = Skia.PathBuilder.Make();
    const cols = Math.max(2, Math.floor(inX1 - inX0));
    const cw = (inX1 - inX0) / cols;
    const amps: number[] = [];
    for (let c = 0; c < cols; c++) {
      // min/max per column: the loudest moment inside the column's time span.
      let best = -200;
      for (let s = 0; s < DYN_SUB; s++) {
        const x = inX0 + c * cw + ((s + 0.5) * cw) / DYN_SUB;
        const db = dynLevelDb(now - (x - stageX) * msPerPx, sigKind, periodMs);
        if (db > best) best = db;
      }
      amps.push(dynLin(best));
    }
    for (let c = 0; c < cols; c++) {
      const x = inX0 + (c + 0.5) * cw;
      if (c === 0) p.moveTo(x, mid - A * amps[c]);
      else p.lineTo(x, mid - A * amps[c]);
    }
    for (let c = cols - 1; c >= 0; c--) p.lineTo(inX0 + (c + 0.5) * cw, mid + A * amps[c]);
    p.close();
    return p.build();
  }, [clock, inX0, inX1, stageX, msPerPx, mid, A, sigKind, grid]);

  const outPath = useDerivedValue(() => {
    const g = grid.value;
    const periodMs = g[0];
    const now = hitNowMs(clock.value, g);
    const p = Skia.PathBuilder.Make();
    const cols = Math.max(2, Math.floor(outX1 - outX0));
    const cw = (outX1 - outX0) / cols;
    const dts = (cw * msPerPx) / DYN_SUB; // follower sub-step, ms
    const dtc = dts * DYN_SUB; // pre-roll step (one column), ms
    const atk = Math.max(atkG.value, 0.1);
    const rel = Math.max(relG.value, 1);
    const ratV = Math.max(ratG.value, 1);
    const holdV = Math.max(holdG.value, 0);
    const thrLin = Math.pow(10, thrG.value / 20);
    const ceilLin = Math.pow(10, ceilG.value / 20);
    const floorG = Math.pow(10, rngG.value / 20);
    const mkLin = Math.pow(10, mkG.value / 20);
    const slope = 1 - 1 / ratV;
    const peakLin = Math.pow(10, DYN_PEAK_DB / 20);
    const floorLin = Math.pow(10, DYN_FLOOR_DB / 20);

    /* THE ENGINE, MIRRORED LINE FOR LINE (Effects.hpp DynamicsEffect::
     * processStereo — re-read 2026-10-16; the drawing used to smooth the GAIN
     * REDUCTION in dB, which is not what the engine does):
     *   • a PEAK DETECTOR on the linear level — attack coefficient while the
     *     level rises past it, release while it falls away;
     *   • COMP / LIMITER: the static law applied to that detector, sample by
     *     sample (no second smoother);
     *   • GATE: a linear gain that OPENS at the attack rate while the detector
     *     is over the threshold, holds for HOLD, then CLOSES at the release rate
     *     toward the range floor. Opening is the fast edge — the 2026-09-11
     *     swapped-edge bug drew a gate that never opened.
     * ⚠️ Written INLINE, deliberately: a nested `'worklet'` helper declared in
     * here throws "not defined" at runtime (Reanimated compiles it as a
     * separate worklet that cannot see this function's locals). Coefficients
     * are hoisted (the step is constant within each phase of the walk), and a
     * hit's decay is advanced by MULTIPLYING, re-seated once per hit, so the
     * walk costs a transcendental only where the law actually bites. */
    const aAtkF = 1 - Math.exp(-dts / atk);
    const aRelF = 1 - Math.exp(-dts / rel);
    const aAtkC = 1 - Math.exp(-dtc / atk);
    const aRelC = 1 - Math.exp(-dtc / rel);
    const decF = Math.exp(-dts / DYN_DECAY_MS);
    const decC = Math.exp(-dtc / DYN_DECAY_MS);

    // The OLDEST signal on screen is at the right edge. The detector is causal,
    // so it walks FORWARD in time from before that edge (PRE-ROLL, one column
    // per step — it only has to settle) and then across the panel right→left,
    // DYN_SUB steps per column, keeping each column's loudest output.
    const tOld = now - (outX1 - stageX) * msPerPx;
    const settleMs = Math.min(2500, Math.max(periodMs, 5 * rel, 5 * atk + holdV, 200));
    const pre = Math.ceil(settleMs / dtc);
    const peaks: number[] = [];
    for (let c = 0; c < cols; c++) peaks.push(0);
    const total = pre + cols * DYN_SUB;
    let t = tOld - pre * dtc;
    let tb = t - Math.floor(t / periodMs) * periodMs; // time since the last hit
    let xd = peakLin * Math.exp(-tb / DYN_DECAY_MS); // the hit's own decay
    let env = 0;
    let gG = floorG;
    let holdLeft = 0;
    for (let k = 0; k < total; k++) {
      const coarse = k < pre;
      const dt = coarse ? dtc : dts;
      const x =
        sigKind === 1 ? peakLin : sigKind === 2 ? Math.pow(10, dynLevelDb(t, 2, periodMs) / 20) : xd > floorLin ? xd : floorLin;
      const aAtk = coarse ? aAtkC : aAtkF;
      const aRel = coarse ? aRelC : aRelF;
      // Peak detector: fast toward rises (attack), slow away (release).
      env += (x > env ? aAtk : aRel) * (x - env);
      let gain = 1;
      if (mode === 'gate') {
        if (env > thrLin) {
          holdLeft = holdV;
          gG += aAtk * (1 - gG); // open fast (attack)
        } else if (holdLeft > 0) {
          holdLeft -= dt; // hold: stay where we are
        } else {
          gG += aRel * (floorG - gG); // close at release speed
        }
        gain = gG;
      } else if (!coarse) {
        if (mode === 'compressor') {
          // over·(1 − 1/ratio) dB of reduction, as a linear gain, plus makeup.
          gain = (env > thrLin ? Math.exp(-slope * Math.log(env / thrLin)) : 1) * mkLin;
        } else {
          gain = env > ceilLin ? ceilLin / env : 1; // limiter: brickwall at the ceiling
        }
      }
      if (!coarse) {
        const c = cols - 1 - Math.floor((k - pre) / DYN_SUB);
        const out = x * gain;
        if (c >= 0 && out > peaks[c]) peaks[c] = out;
      }
      t += dt;
      tb += dt;
      if (tb >= periodMs) {
        tb -= periodMs;
        xd = peakLin * Math.exp(-tb / DYN_DECAY_MS); // re-seat exactly at each hit
      } else {
        xd *= coarse ? decC : decF;
      }
    }
    const topLin = Math.pow(10, DYN_TOP_DB / 20);
    for (let c = 0; c < cols; c++) {
      const a = peaks[c] / topLin;
      peaks[c] = a > 1 ? 1 : a;
      const x = outX0 + (c + 0.5) * cw;
      if (c === 0) p.moveTo(x, mid - A * peaks[c]);
      else p.lineTo(x, mid - A * peaks[c]);
    }
    for (let c = cols - 1; c >= 0; c--) p.lineTo(outX0 + (c + 0.5) * cw, mid + A * peaks[c]);
    p.close();
    return p.build();
  }, [clock, thrG, ratG, rngG, ceilG, mkG, atkG, relG, holdG, outX0, outX1, stageX, msPerPx, mid, A, mode, sigKind, grid]);

  // The UNPROCESSED signal's outline behind OUT (cognitive review 2026-10-16:
  // with nothing to compare against, a squeezed hit or a gated tail did not
  // read as "something was taken away"). Same columns, no processor.
  const dryOutPath = useDerivedValue(() => {
    const g = grid.value;
    const periodMs = g[0];
    const now = hitNowMs(clock.value, g);
    const p = Skia.PathBuilder.Make();
    const cols = Math.max(2, Math.floor(outX1 - outX0));
    const cw = (outX1 - outX0) / cols;
    const amps: number[] = [];
    for (let c = 0; c < cols; c++) {
      let best = -200;
      for (let s = 0; s < DYN_SUB; s++) {
        const x = outX0 + c * cw + ((s + 0.5) * cw) / DYN_SUB;
        const db = dynLevelDb(now - (x - stageX) * msPerPx, sigKind, periodMs);
        if (db > best) best = db;
      }
      amps.push(dynLin(best));
    }
    for (let c = 0; c < cols; c++) {
      const x = outX0 + (c + 0.5) * cw;
      if (c === 0) p.moveTo(x, mid - A * amps[c]);
      else p.lineTo(x, mid - A * amps[c]);
    }
    for (let c = cols - 1; c >= 0; c--) p.lineTo(outX0 + (c + 0.5) * cw, mid + A * amps[c]);
    p.close();
    return p.build();
  }, [clock, outX0, outX1, stageX, msPerPx, mid, A, sigKind, grid]);

  // Dashed limit guides at their LINEAR height: threshold over the IN side
  // (comp/gate), ceiling over the OUT side (limiter) — dashed = a limit.
  const guidePath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const db = mode === 'limiter' ? ceilG.value : thrG.value;
    const yOff = A * dynLin(db);
    const x0 = mode === 'limiter' ? outX0 : inX0;
    const x1 = mode === 'limiter' ? outX1 : inX1;
    p.moveTo(x0, mid - yOff);
    p.lineTo(x1, mid - yOff);
    p.moveTo(x0, mid + yOff);
    p.lineTo(x1, mid + yOff);
    return p.build();
  }, [thrG, ceilG, mode, inX0, inX1, outX0, outX1, mid, A]);

  // What the IN half is: the source as the hero models it (RN text, ≥ 9 pt).
  // A steady source holds the GR still, so ATK/REL and RLS cannot show on it:
  // the compressor and limiter notes say TRY CLICK, as Delay and Reverb do.
  // Kept short enough to stop before the stage bar at phone width. The gate
  // keeps its own wording (its CLICK question is with the owner).
  const note =
    // ⚠️ "DRUM-HIT MODEL" (gate, limiter): the lab's CLICK is a 5 ms ping
    // (Generator.hpp), so those drawings borrow only its TEMPO — the decaying
    // hit is a model, and the glass says so (audio-expert review 2026-10-16).
    // The compressor draws the ping itself (D41 J4, CompFlow) and names it.
    sigKind === 1
      ? mode === 'gate'
        ? 'STEADY TONE · −20 dBFS'
        : 'TONE · TRY CLICK'
      : sigKind === 2
        ? mode === 'gate'
          ? 'NOISE · PEAKS ≈ −20 dBFS'
          : 'NOISE · TRY CLICK'
        : `DRUM-HIT MODEL · ${Math.round(60000 / periodMs)} BPM`;

  return (
    <FlowScene
      w={w}
      h={h}
      label={label}
      glow={glow}
      note={note}
      noteColor={DIM}
      overlay={
        winScale !== 1 ? (
          <>
            {/* The real time OUT spans, once the tempo has moved it off the
                opening 900 ms (owner 2026-11-25: an honest time axis; the
                strip has no ruler, so it says its span in words). */}
            {winScale !== 1 ? <GlassText x={outX1 - 2} y={24} align="right" w={90} text={outSpanLabel(DYN_WINDOW_MS * winScale)} /> : null}
          </>
        ) : undefined
      }
    >
      <Path path={guidePath} color="rgba(255,198,77,.55)" style="stroke" strokeWidth={1}>
        <DashPathEffect intervals={[4, 3]} />
      </Path>
      <Path path={inPath} color={DIM} opacity={0.3} />
      <Path path={inPath} color={DIM} style="stroke" strokeWidth={1} strokeJoin="round" opacity={0.85} />
      <Path path={dryOutPath} color={DIM} style="stroke" strokeWidth={1} strokeJoin="round" opacity={0.55}>
        <DashPathEffect intervals={[3, 2]} />
      </Path>
      <Path path={outPath} opacity={0.55}>
        <WaveMidiGradient h={h} y0={mid - fsHalf} y1={mid + fsHalf} />
      </Path>
      <FlowGlow path={outPath} width={1.4} gradH={h} gradY={[mid - fsHalf, mid + fsHalf]} />
    </FlowScene>
  );
}

// ───────────────────────────────────────────────────── compressor flow ──
// THE COMPRESSOR'S DISPLAY (owner review 2026-12-01; see the note above
// COMP_WAVE_H). On top, the house look (rule 36): a gray click goes IN,
// through the green COMP stage, and comes OUT amber, on one center line, the
// dashed THRESH line and the dotted NO COMPRESSION outline named in the top
// row (rule 39). It is ZOOMED IN on one click: each half shows the same
// COMP_ZOOM_MS on one time base (a faint division every millisecond), so
// ATTACK, RATIO, THRESH and MAKEUP change the click's shape where the eye can
// see it. Under it, the GR graph, scrolling at the click's tempo with NOW at
// the right, on its own 0–15 dB scale: RELEASE shows as the climb back to 0 dB.
// Every number is the engine's (the detector and law above, sample by sample);
// the walk's spots register by name (rule 41).
function CompFlow({
  w,
  active,
  label,
  thresholdDb,
  ratio,
  makeupDb,
  attackMs,
  releaseMs,
  grDb,
  signal,
  clickAnchor,
  grLive,
}: {
  w: number;
  active: boolean;
  label: string;
  thresholdDb: number;
  ratio: number;
  makeupDb: number;
  attackMs: number;
  releaseMs: number;
  grDb: number;
  signal?: DynSignal;
  clickAnchor?: ClickAnchor;
  /** The drawing writes the GR at COMP here, in time with the burst, for the
   *  GR meter beside the display (owner 2026-12-03). */
  grLive?: SharedValue<number>;
}) {
  const ts = useStageTextScale();
  // The tall layout where the glass has the room (the M glass), else the
  // compact one (a short phone's S glass). One unit of slack: in FULL SCREEN
  // the height is the box ÷ the zoom.
  const glassH = useContext(StageGlassUnitsH);
  const tall = glassH >= COMP_FLOW_TALL_H - 1;
  // A TALLER GLASS IS FILLED (owner 2026-12-03: "Yes, fill it"): on a tablet or
  // a desktop window the rack gives the glass a share of the window's height,
  // and the display sat between two empty bands. The wave box and the GR graph
  // now grow in the tall layout's own proportion (110 to 85) to fill it; at
  // the M glass (198 units) this is the tall layout itself.
  const fillH = tall ? Math.max(COMP_FLOW_TALL_H, Math.floor(glassH)) : COMP_FLOW_H;
  const hw = tall ? Math.round((fillH - COMP_GR_GAP) * (COMP_WAVE_TALL_H / (COMP_WAVE_TALL_H + COMP_GR_TALL_H))) : COMP_WAVE_H;
  const grH = tall ? fillH - COMP_GR_GAP - hw : COMP_GR_H;
  const plotH = tall ? grH - (COMP_GR_TALL_H - COMP_GR_PLOT_TALL_H) : COMP_GR_PLOT_H;
  const isBurst = signal?.kind === 'burst';
  const stageX = isBurst ? compBurstStageX(w) : w * STAGE_FRAC;
  // ONE clock in real seconds (as DynamicsFlow): the GR graph scrolls at the
  // true speed of the signal, its kicks at the click's real tempo.
  const clock = usePhaseClock(active, 1);
  const thrG = useGlide(thresholdDb);
  const ratG = useGlide(ratio);
  const mkG = useGlide(makeupDb);
  const atkG = useGlide(attackMs);
  const relG = useGlide(releaseMs);
  const burst = signal?.kind === 'burst';
  const sigKind = signal?.kind === 'steady' ? 1 : signal?.kind === 'noise' ? 2 : burst ? 3 : 0;
  const periodMs = signal?.kind === 'hits' ? Math.max(100, signal.periodMs) : burst ? BURST_PERIOD_MS : 500;
  // The CLICK and the paced BURST (FxLabScreen) keep time with the sound.
  const grid = useHitGrid(clock, periodMs, signal?.kind === 'hits' || burst ? clickAnchor : undefined);
  /** The GR graph keeps step with the CLICK's tempo (owner 2026-11-25). */
  const winScale = signal?.kind === 'hits' ? (signal.windowScale ?? 1) : 1;
  /** The compressor's hits are the REAL 5 ms click (D41 J4): `signal.ping`. */
  const ping = sigKind === 0;
  /** The BURST's settled GR, ms by ms across one period (worked out again
   *  only while a setting glides). */
  const burstProf = useDerivedValue(
    () => (burst ? compBurstGrProfile(thrG.value, ratG.value, atkG.value, relG.value) : [0]),
    [burst, thrG, ratG, atkG, relG],
  );

  // The halves of the wave box and the zoom's ONE time base: the IN half shows
  // COMP_ZOOM_MS, the OUT half the same ms per unit, each centered on the click.
  const inX0 = 6;
  const inX1 = stageX - 16;
  const outX0 = stageX + 10;
  const outX1 = w - 6;
  /** The waves' own line, between the top row and the bottom row. */
  const mid = (COMP_TOP_ROW + hw - COMP_BOT_ROW) / 2;
  /** Their half-height = DYN_TOP_DB (−14 dBFS: the −20 dBFS source plus the
   *  +6 dB MAKEUP), LINEAR, so nothing is drawn clipped that the audio is not. */
  const A = (hw - COMP_TOP_ROW - COMP_BOT_ROW) / 2;
  const topLin = Math.pow(10, DYN_TOP_DB / 20);

  /** The steady GR the SINE settles at (the engine's detector on the real
   *  sine, compSineGr.ts) and the NOISE's [deepest, mean] (its model). */
  const steadyGrDb = useMemo(
    () => (sigKind === 1 ? compSineGrDb(thresholdDb, ratio, attackMs, releaseMs) : 0),
    [sigKind, thresholdDb, ratio, attackMs, releaseMs],
  );
  const noiseGr = useMemo(
    () => (sigKind === 2 ? dynNoiseGrDb(thresholdDb, ratio, attackMs, releaseMs) : [0, 0]),
    [sigKind, thresholdDb, ratio, attackMs, releaseMs],
  );
  /** The GR a steady source holds, glided like every setting. */
  const holdGrG = useGlide(sigKind === 1 ? steadyGrDb : noiseGr[1]);

  // ── ONE TIME BASE FOR THE WHOLE DISPLAY (owner 2026-12-01: the zoomed
  // click on top and the 1 s GR graph under it, "one above the other makes it
  // really difficult to not make them relate"; picked "Same time base") ──
  // IN, OUT and the GR graph all show the same COMP_GR_BEATS beats, written by
  // ONE white NOW line sweeping left to right. Each click is a spike: on IN at
  // the source's level, on OUT at its level after the compressor, and the GR
  // dip it causes sits right under it.
  const gx0 = outX0;
  const gx1 = outX1;
  /** The SOUND EVENT's window: long enough for the RELEASE tail. */
  const burstWinMs = compBurstWinMs(releaseMs);
  const grWinMs = burst ? burstWinMs : ping ? COMP_GR_BEATS * periodMs : DYN_WINDOW_MS * winScale;
  /** One grid division: the travelling burst's 25 ms, or the sweep's 100 ms. */
  const divMs = burst ? compBurstDivMs(burstWinMs) : COMP_GR_DIV_MS;
  /** The travelling burst's scale (px per ms of the burst) and its path: IN,
   *  then OUT (COMP's gap left out). */
  const sPx = (outX1 - outX0) / burstWinMs;
  const inLen = inX1 - inX0;
  const pathPx = inLen + (outX1 - outX0);
  const grMsPerPx = grWinMs / Math.max(1, gx1 - gx0);
  const pxPerDb = plotH / COMP_GR_MAX_DB;

  /** OUT's loudest sample, linear: the CLICK through the engine's gain on
   *  each of its samples (settled, makeup included); a steady source at its
   *  steady GR plus makeup. */
  const outPk = useDerivedValue(() => {
    if (sigKind === 3) return PING_PEAK; // the burst is drawn through its own GR (burstProf)
    if (sigKind !== 0) return PING_PEAK * Math.pow(10, (mkG.value - holdGrG.value) / 20);
    const gains = compClickGains(thrG.value, ratG.value, atkG.value, relG.value, mkG.value, periodMs);
    let m = 0;
    for (let j = 0; j < PING_N; j++) {
      const v = dynPingAbs(j * PING_DT) * gains[j];
      if (v > m) m = v;
    }
    return m;
  }, [sigKind, thrG, ratG, atkG, relG, mkG, holdGrG, periodMs]);

  /** IN: the source as it arrives (gray), on the sweep. */
  const inPath = useDerivedValue(() => {
    const p = Skia.Path.Make();
    const g = grid.value;
    if (burst) {
      // THE WHOLE NOTE, STILL (owner 2026-12-05, "NOW bar sweeps the note"): as it is, from IN's left edge.
      compNoteStill(p, inX0, inX1, sPx, A, mid, null, 0);
      return p;
    }
    if (ping) {
      // THE CLICK TRAVELS (owner 2026-12-04): in at IN's left edge, moving right.
      compClickTape(p, inX0, inX1, 0, hitNowMs(clock.value, g) + inLen * grMsPerPx, grMsPerPx, PING_PEAK, periodMs, A, mid);
      return p;
    }
    compSweepHalf(p, inX0, inX1, hitNowMs(clock.value, g), grWinMs, PING_PEAK, sigKind, periodMs, A, mid, topLin, null, 0);
    return p;
  }, [clock, grid, inX0, inX1, grWinMs, sigKind, periodMs, A, mid, topLin, burst, pathPx, sPx, ping, grMsPerPx, inLen]);

  /** OUT: the same, after the compressor (amber), on the same sweep. */
  const outPath = useDerivedValue(() => {
    const p = Skia.Path.Make();
    const g = grid.value;
    if (burst) {
      // …and as it comes out of the compressor, from OUT's left edge, on the same scale.
      compNoteStill(p, outX0, outX1, sPx, A, mid, burstProf.value, mkG.value);
      return p;
    }
    if (ping) {
      // …and on through OUT, each click as loud as it comes out (its settled peak, MAKEUP included).
      compClickTape(p, outX0, outX1, inLen, hitNowMs(clock.value, g) + inLen * grMsPerPx, grMsPerPx, outPk.value, periodMs, A, mid);
      return p;
    }
    compSweepHalf(p, outX0, outX1, hitNowMs(clock.value, g), grWinMs, outPk.value, sigKind, periodMs, A, mid, topLin, null, mkG.value);
    return p;
  }, [clock, grid, outX0, outX1, grWinMs, outPk, sigKind, periodMs, A, mid, topLin, burst, burstProf, mkG, inLen, pathPx, sPx, ping, grMsPerPx]);

  /** The dotted ORIGINAL PEAK line on OUT (owner 2026-12-03: "No Compression label is confusing"; was NO COMPRESSION): how loud the source would come
   *  out untouched (its loudest sample, no makeup). */
  const dryOutPath = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    const y = A * compLevelFrac(PING_PEAK);
    p.moveTo(outX0, mid - y);
    p.lineTo(outX1, mid - y);
    p.moveTo(outX0, mid + y);
    p.lineTo(outX1, mid + y);
    return p.build();
  }, [A, topLin, mid, outX0, outX1]);

  /** The dashed THRESH line, ONE line across IN and OUT at the same height
   *  (owner 2026-12-03: the amber TARGET line on OUT read as a second
   *  threshold that moved with the output; "Yes, do that"). The burst goes
   *  in over it and comes out closer to it. */
  const guidePath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const yOff = A * compLevelFrac(Math.pow(10, thrG.value / 20));
    p.moveTo(inX0, mid - yOff);
    p.lineTo(outX1, mid - yOff);
    p.moveTo(inX0, mid + yOff);
    p.lineTo(outX1, mid + yOff);
    return p.build();
  }, [thrG, inX0, outX1, mid, A]);

  /** The wave box's faint divisions: one per COMP_GR_DIV_MS, as the GR graph. */
  const zoomGrid = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (const [x0, x1] of [[inX0, inX1], [outX0, outX1]]) {
      // On the SOUND EVENT, IN is on OUT's scale (the whole note, still), so its divisions are too.
      const step = burst ? divMs * ((outX1 - outX0) / grWinMs) : (divMs / grWinMs) * (x1 - x0);
      for (let x = x0; x <= x1 + 0.5; x += step) {
        p.moveTo(x, COMP_TOP_ROW);
        p.lineTo(x, hw - COMP_BOT_ROW);
      }
    }
    return p.build();
  }, [grWinMs, divMs, inX0, inX1, outX0, outX1, hw, burst]);

  // ── the GR graph: under OUT, on the same sweep ──
  const grBoth = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const bar = Skia.PathBuilder.Make();
    const g = grid.value;
    const periodMs = g[0];
    // …and a click is AT COMP the moment it is heard (owner 2026-12-30), as on the wave box.
    const now = hitNowMs(clock.value, g) + (ping ? inLen * grMsPerPx : 0);
    const cols = Math.max(2, Math.floor(gx1 - gx0));
    const cw = (gx1 - gx0) / cols;
    const dt = cw * grMsPerPx;
    const atk = Math.max(atkG.value, 0.1);
    const rel = Math.max(relG.value, 1);
    const ratV = Math.max(ratG.value, 1);
    const thr = thrG.value;
    // The OLDEST time on the graph is its left edge; the detector is causal,
    // so it walks forward from before it (pre-roll) to NOW, one column a step.
    // THE CLICK TRAVELS (owner 2026-12-04): the sound at OUT's left edge went in inLen px ago, so the graph
    // under OUT ends at that time, and each column shows the GR on the click that is above it.
    const nowAtComp = ping ? now - inLen * grMsPerPx : now;
    const tOld = nowAtComp - (gx1 - gx0) * grMsPerPx;
    let env = 0;
    const depth: number[] = [];
    for (let c = 0; c < cols; c++) depth.push(0);
    if (ping) {
      const aAtk = 1 - Math.exp(-PING_DT / atk);
      const aRel = 1 - Math.exp(-PING_DT / rel);
      const pre = Math.ceil(Math.min(2500, Math.max(periodMs, 5 * rel)) / dt);
      let u = tOld - pre * dt;
      u -= Math.floor(u / periodMs) * periodMs;
      for (let k = 0; k < pre + cols; k++) {
        const r = dynPingStep(env, u, dt, periodMs, aAtk, aRel, rel);
        env = r[0];
        u += dt;
        if (u >= periodMs) u -= periodMs;
        if (k >= pre) depth[k - pre] = dynGrDb(r[1], thr, ratV);
      }
    } else if (sigKind === 3) {
      // THE WHOLE GR, STILL, under the note on OUT (owner 2026-12-05, "NOW bar sweeps the note"): each
      // column the GR at that time of the note. The GR bar stands at NOW while the note plays through COMP.
      const prof = burstProf.value;
      p.moveTo(gx0, COMP_GR_Y0);
      for (let c = 0; c < cols; c++) {
        const b0 = (c * cw) / sPx;
        const d = burstGrAt(prof, b0, b0 + cw / sPx);
        p.lineTo(gx0 + (c + 0.5) * cw, COMP_GR_Y0 + (d > COMP_GR_MAX_DB ? COMP_GR_MAX_DB : d) * pxPerDb);
      }
      p.lineTo(gx1, COMP_GR_Y0);
      p.close();
      const u = ((now % BURST_PERIOD_MS) + BURST_PERIOD_MS) % BURST_PERIOD_MS;
      const t = compNowOut(u, grWinMs);
      const dNow = t < 0 ? 0 : burstGrAt(prof, t, t + 1);
      if (dNow > 0.05) {
        const bx = gx0 + t * sPx;
        bar.moveTo(bx, COMP_GR_Y0);
        bar.lineTo(bx, COMP_GR_Y0 + (dNow > COMP_GR_MAX_DB ? COMP_GR_MAX_DB : dNow) * pxPerDb);
      }
      return { area: p.build(), bar: bar.build(), dbNow: dNow };
    } else if (sigKind === 1) {
      // A SINE holds one GR: the engine's, on the real sine (steadyGrDb).
      for (let c = 0; c < cols; c++) depth[c] = holdGrG.value;
    } else {
      // NOISE: the drawing's own noise level through the detector and law.
      const ds = dt / DYN_SUB;
      const aAtk = 1 - Math.exp(-ds / atk);
      const aRel = 1 - Math.exp(-ds / rel);
      const pre = Math.ceil(Math.min(2500, Math.max(200, 5 * rel, 5 * atk)) / dt);
      let t = tOld - pre * dt;
      for (let k = 0; k < pre + cols; k++) {
        let top = 0;
        for (let s = 0; s < DYN_SUB; s++) {
          const x = Math.pow(10, dynLevelDb(t, 2, periodMs) / 20);
          env += (x > env ? aAtk : aRel) * (x - env);
          if (env > top) top = env;
          t += ds;
        }
        if (k >= pre) depth[k - pre] = dynGrDb(top, thr, ratV);
      }
    }
    if (ping) {
      // The newest sound is at the left (it has just left COMP); a click's dip drops under the click and its
      // RELEASE climb trails behind it, to the left, as under the sound event. No NOW bar.
      p.moveTo(gx0, COMP_GR_Y0);
      for (let c = 0; c < cols; c++) {
        const d = depth[cols - 1 - c];
        p.lineTo(gx0 + (c + 0.5) * cw, COMP_GR_Y0 + (d > COMP_GR_MAX_DB ? COMP_GR_MAX_DB : d) * pxPerDb);
      }
      p.lineTo(gx1, COMP_GR_Y0);
      p.close();
      return { area: p.build(), bar: bar.build(), dbNow: depth[cols - 1] };
    }
    // A LEFT-TO-RIGHT SWEEP (owner 2026-12-01: the scrolling graph "looks like
    // it is going the wrong direction. it does not make sense going right to
    // left"). Like a scope trace: the NOW line moves left to right and writes
    // the GR behind it; ahead of it is the last sweep, unbroken. So a
    // dip reads as it happens: a fast drop, then the climb back, to the right.
    // depth[i] is the GR i columns after tOld (the newest is depth[cols - 1]).
    const fNow = compSweepFrac(now, grWinMs);
    const cNow = fNow * cols;
    // No gap ahead of the NOW bar (owner 2026-12-06, SINE then NOISE): the GR graph sweeps unbroken.
    let open = false;
    let lastX = gx0;
    for (let c = 0; c < cols; c++) {
      const age = (cNow - c + cols) % cols; // columns since this one was written
      const x = gx0 + (c + 0.5) * cw;
      const i = cols - 1 - Math.floor(age);
      const d = depth[i < 0 ? 0 : i];
      const db = d > COMP_GR_MAX_DB ? COMP_GR_MAX_DB : d;
      if (!open) {
        p.moveTo(x, COMP_GR_Y0);
        open = true;
      }
      p.lineTo(x, COMP_GR_Y0 + db * pxPerDb);
      lastX = x;
    }
    if (open) {
      p.lineTo(lastX, COMP_GR_Y0);
      p.close();
    }
    // THE GR BAR (owner 2026-12-02: "make the GR moving bar reflect the cut in
    // level by moving its height down and back up to match the amber triangle
    // of GR from 0 dB"): the NOW line reaches from 0 dB down to the GR being
    // written right now (the newest column), so it drops on each click and
    // climbs back at the RELEASE speed, tracing the triangle's edge.
    const dNow = depth[cols - 1] > COMP_GR_MAX_DB ? COMP_GR_MAX_DB : depth[cols - 1];
    const bx = gx0 + fNow * (gx1 - gx0);
    // No dot at 0 dB (owner 2026-12-02: "get rid of this blue dot"): the bar
    // shows only while something is turned down.
    if (dNow > 0.05) {
      bar.moveTo(bx, COMP_GR_Y0);
      bar.lineTo(bx, COMP_GR_Y0 + dNow * pxPerDb);
    }
    return { area: p.build(), bar: bar.build(), dbNow: depth[cols - 1] };
  }, [clock, thrG, ratG, atkG, relG, holdGrG, ping, sigKind, gx0, gx1, grMsPerPx, pxPerDb, grid, grWinMs, burstProf, inLen, pathPx, sPx]);
  const grPath = useDerivedValue(() => grBoth.value.area, [grBoth]);
  /** THE GR AT COMP, NOW, for the GR meter beside the display (owner
   *  2026-12-03: "it should turn on once the signal hits the compressor ...
   *  NOT BEFORE"). On the BURST, the part of the burst crossing from COMP into
   *  OUT right now: 0 until the burst reaches COMP, then its GR as it is
   *  turned down, then the RELEASE climb back; on the other sources the GR the
   *  GR graph is writing now. */
  const grAtComp = useDerivedValue(() => {
    if (burst) {
      const u = ((hitNowMs(clock.value, grid.value) % BURST_PERIOD_MS) + BURST_PERIOD_MS) % BURST_PERIOD_MS;
      const t = compNowOut(u, burstWinMs);
      return t < 0 ? 0 : burstGrAt(burstProf.value, t, t + 1);
    }
    return sigKind === 1 ? holdGrG.value : grBoth.value.dbNow;
  }, [burst, clock, grid, burstWinMs, burstProf, sigKind, holdGrG, grBoth]);
  useAnimatedReaction(
    () => grAtComp.value,
    (v) => {
      if (grLive) grLive.value = v;
    },
    [grLive],
  );
  /** The sweep's NOW line: where the GR is being written, moving left to right. */
  const grCursor = useDerivedValue(() => grBoth.value.bar, [grBoth]);
  /** The same NOW line through IN and OUT on the wave box (one clock). */
  // THE LEVEL BARS (owner 2026-12-02: the moving line on top "must also
  // match the corresponding level change on output. it shows that level the
  // same on both sides"). The NOW line on each half is a bar about the center
  // line: on IN as tall as the source's peak; on OUT as tall as that peak
  // comes out RIGHT NOW (GR now, plus MAKEUP). So OUT's bar drops on each
  // click and grows back at the RELEASE speed, with the GR bar under it.
  const waveCursor = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    // The BURST's close-up is still: no NOW bars (owner 2026-12-02: "get rid
    // of this blue dot"). The CLICK travels too (owner 2026-12-04): no bar
    // sweeping over it. Only the steady sources (SINE, NOISE) keep a NOW bar.
    if (burst || ping) return p.build();
    const now = hitNowMs(clock.value, grid.value);
    const fNow = compSweepFrac(now, grWinMs);
    const db = grBoth.value.dbNow;
    // On the BURST the bars follow it: as loud as it is right now on IN, and
    // that turned down by the GR now (plus MAKEUP) on OUT.
    const inLin = PING_PEAK;
    const outLin = inLin * Math.pow(10, (mkG.value - (db > 0 ? db : 0)) / 20);
    const halves: number[][] = [
      [inX0, inX1, inLin],
      [outX0, outX1, outLin],
    ];
    for (const [x0, x1, lin] of halves) {
      const x = x0 + fNow * (x1 - x0);
      const y = Math.max(A * compLevelFrac(lin), 2);
      p.moveTo(x, mid - y);
      p.lineTo(x, mid + y);
    }
    return p.build();
  }, [clock, grid, grWinMs, grBoth, mkG, inX0, inX1, outX0, outX1, A, mid, topLin, burst, periodMs, ping]);
  /** THE NOW LINE on the SOUND EVENT (owner 2026-12-05: "the sound has an immediate fade, but the image shows a
   *  sustain portion before starting the release stage"; picked "NOW bar sweeps the note"): a white full-height
   *  line at the moment you hear, on the whole note — on IN while it plays as it is, then on OUT while it plays
   *  through the compressor, on across the RELEASE climb under it. Between the two plays it carries on across
   *  IN and COMP, and after OUT it waits at the right edge: it is always on screen (compNowX). */
  const burstNow = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    if (!burst) return p.build();
    const u = ((hitNowMs(clock.value, grid.value) % BURST_PERIOD_MS) + BURST_PERIOD_MS) % BURST_PERIOD_MS;
    const x = compNowX(u, inX0, outX0, sPx, burstWinMs);
    p.moveTo(x, COMP_TOP_ROW);
    p.lineTo(x, hw - COMP_BOT_ROW);
    return p.build();
  }, [burst, clock, grid, burstWinMs, inX0, outX0, sPx, hw]);
  /** …and the same moment through the GR graph, while the note plays through the compressor; always shown,
   *  waiting at the graph's left edge before (the GR graph is under OUT), at its right edge after. */
  const burstNowGr = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    if (!burst) return p.build();
    const u = ((hitNowMs(clock.value, grid.value) % BURST_PERIOD_MS) + BURST_PERIOD_MS) % BURST_PERIOD_MS;
    const t = compNowOut(u, burstWinMs);
    const x = gx0 + (t >= 0 ? t : u < COMP_DRY_LEAD_MS ? 0 : burstWinMs) * sPx;
    p.moveTo(x, COMP_GR_Y0);
    p.lineTo(x, COMP_GR_Y0 + plotH);
    return p.build();
  }, [burst, clock, grid, burstWinMs, gx0, sPx, plotH]);
  /** The GR graph's grid: 5 dB lines, and a division every COMP_GR_DIV_MS back from NOW. */
  /** NO FULL GR LINE (owner 2026-12-04: RATIO moved "the threshold line" in the GR graph; "this is not usual on
   *  compressors and should not get an explanation like it matters"; his pick: "Remove the line"). It was a
   *  dashed line at the depth THRESH and RATIO call for, in THRESH's own color and dashes, so it read as a
   *  threshold. The graph is now what a compressor's GR display is: the 0 dB line, the dB scale and the dip. */
  const grGrid = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (let db = 5; db <= COMP_GR_MAX_DB; db += 5) {
      p.moveTo(gx0, COMP_GR_Y0 + db * pxPerDb);
      p.lineTo(gx1, COMP_GR_Y0 + db * pxPerDb);
    }
    for (let x = gx0; x <= gx1 + 0.5; x += divMs / grMsPerPx) {
      p.moveTo(x, COMP_GR_Y0);
      p.lineTo(x, COMP_GR_Y0 + plotH);
    }
    return p.build();
  }, [gx0, gx1, pxPerDb, grMsPerPx, divMs, plotH]);
  /** The GR graph's readout: the CLICK's settled kick, the SINE's steady GR,
   *  the NOISE's deepest. */
  const grPeakDb = useMemo(
    () =>
      ping
        ? dynPingGrPeakDb(thresholdDb, ratio, Math.max(attackMs, 0.1), Math.max(releaseMs, 1), periodMs)
        : burst
          ? Math.max(...compBurstGrProfile(thresholdDb, ratio, attackMs, releaseMs))
          : sigKind === 1
          ? steadyGrDb
          : noiseGr[0],
    [ping, burst, sigKind, steadyGrDb, noiseGr, thresholdDb, ratio, attackMs, releaseMs, periodMs],
  );
  /** The COMP stage never flashes (owner 2026-12-02: "get rid of this ...
   *  flashing compressor pulse"): dark on the BURST and the CLICK; a steady
   *  source holds a steady glow, as deep as its GR. */
  const glowDb = useGlide(grPeakDb);
  const glow = useDerivedValue(() => (burst || ping ? 0 : Math.min(glowDb.value / 12, 1)), [glowDb, burst, ping]);
  const grReadout = sigKind === 1 ? `GR ${steadyGrDb.toFixed(1)} dB` : `GR PEAK ${grPeakDb.toFixed(1)} dB`;
  /** One sweep across the graph, in words (it stretches with the tempo). */
  const grSpan = burst ? (burstWinMs < 1000 ? `${burstWinMs} ms` : `${(burstWinMs / 1000).toFixed(1)} s`) : `${(grWinMs / 1000).toFixed(1)} s`;

  // The walk lights the compressor's parts by name (spots.ts dotted ids), so
  // the spots stay right at every size (rule 41).
  const waveRef = useRef<View>(null);
  const inRef = useRef<View>(null);
  const outRef = useRef<View>(null);
  const grRef = useRef<View>(null);
  useGuideRegion('comp.wave', waveRef);
  useGuideRegion('comp.in', inRef);
  useGuideRegion('comp.out', outRef);
  useGuideRegion('comp.gr', grRef);
  /** The threshold line's key, on the IN side of the top row: the bezel's and
   *  the slider's own name and number (THRESHOLD itself does not fit at 375). */
  const thrText = `THRESH ${Math.round(thresholdDb)} dB`;
  // What the IN half is (RN text, ≥ 9 pt). A steady source holds the GR
  // still, so SPEED cannot show on it: TRY CLICK, as Delay and Reverb do.
  const note =
    sigKind === 1 ? 'TONE · TRY SOUND EVENT' : sigKind === 2 ? 'NOISE · TRY SOUND EVENT' : burst ? '0.8 s SOUND EVENT' : `5 ms CLICK · ${Math.round(60000 / periodMs)} BPM`;

  // The gutter under IN carries the GR graph's words (glass units).
  const gut = gx0 - 6;
  const lbl = (left: number, top: number, width: number, align: 'left' | 'right' | 'center') => ({
    left: left * ts, top: top * ts, width: width * ts, textAlign: align, fontSize: 9 * ts,
  });
  const grFloorY = COMP_GR_Y0 + plotH;
  return (
    <View>
      <View ref={waveRef} collapsable={false}>
        <FlowScene
          w={w}
          h={hw}
          label={label}
          glow={glow}
          zeroY={mid}
          stageAt={stageX}
          overlay={
            <>
              {/* Every line on the wave box is named on it (rule 39), in the
                  top row beside the IN and OUT chips, on dark chips. */}
              <View style={[flowStyles.keyRow, flowStyles.noteChip, { left: 44 * ts, top: 7 * ts, maxWidth: Math.max(0, inX1 - 42) * ts, gap: 3 * ts, paddingHorizontal: 2 * ts, borderRadius: 3 * ts }]}>
                <LineSample ts={ts} color={THR_LINE} dash={4} gap={3} />
                <Text style={[flowStyles.keyTxt, { fontSize: 9 * ts, color: THR_LINE }]} {...fitValue(9 * ts)}>
                  {thrText}
                </Text>
              </View>
              <View style={[flowStyles.keyRow, flowStyles.noteChip, { left: (outX0 + 6) * ts, top: 7 * ts, maxWidth: Math.max(0, outX1 - outX0 - 50) * ts, gap: 3 * ts, paddingHorizontal: 2 * ts, borderRadius: 3 * ts }]}>
                <LineSample ts={ts} color={GR_ZERO_COLOR} dash={3} gap={2} />
                <Text style={[flowStyles.keyTxt, { fontSize: 9 * ts, color: GR_ZERO_COLOR }]} {...fitValue(9 * ts)}>
                  ORIGINAL PEAK
                </Text>
              </View>
              {/* The box's scale is named on it (rule 39): height is level in dB
                  (owner 2026-12-03, rule 50). */}
              <Text style={[flowStyles.note, flowStyles.noteChip, { fontSize: 9 * ts, right: (w - outX1 + 2) * ts, bottom: 2 * ts, color: DIM, paddingHorizontal: 2 * ts, borderRadius: 3 * ts }]} {...fitValue(9 * ts)}>
                HEIGHT = LEVEL IN dB
              </Text>
              <Text style={[flowStyles.note, flowStyles.noteChip, { fontSize: 10 * ts, left: 6 * ts, bottom: 2 * ts, color: DIM, paddingHorizontal: 2 * ts, borderRadius: 3 * ts }]} {...fitValue(10 * ts)}>
                {note}
              </Text>
            </>
          }
        >
          <Path path={zoomGrid} color={FRAME} style="stroke" strokeWidth={1} opacity={0.9} />
          <Path path={guidePath} color={THR_LINE} style="stroke" strokeWidth={1}>
            <DashPathEffect intervals={[4, 3]} />
          </Path>
          {/* LEVEL IN THE LEVEL COLORS (owner 2026-12-02: "use our color
              spectrum for level rather than solid colors"): IN and OUT are
              colored by their height, blue at the line to red at the box
              edge, on the same scale as the NOW bars (levelColor.ts). */}
          <Path path={inPath} style="stroke" strokeWidth={2} opacity={0.9}>
            <WaveMidiGradient h={hw} y0={mid - A} y1={mid + A} />
          </Path>
          <Path path={dryOutPath} color={GR_ZERO_COLOR} style="stroke" strokeWidth={1} opacity={0.9}>
            <DashPathEffect intervals={[3, 2]} />
          </Path>
          <FlowGlow path={outPath} width={2} gradH={hw} gradY={[mid - A, mid + A]} />
          {/* The NOW level bars in the house level colors (levelColor.ts). */}
          <Path path={waveCursor} style="stroke" strokeWidth={3} strokeCap="round">
            <WaveMidiGradient h={hw} y0={mid - A} y1={mid + A} />
          </Path>
          <Path path={burstNow} color={NOW_LINE} style="stroke" strokeWidth={2} />
        </FlowScene>
        <View ref={inRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: (stageX - 8) * ts, height: hw * ts }} />
        <View ref={outRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: (stageX + 8) * ts, top: 0, width: (w - stageX - 8) * ts, height: hw * ts }} />
      </View>
      <View ref={grRef} collapsable={false} style={{ width: w * ts, height: grH * ts, marginTop: COMP_GR_GAP * ts }}>
        <Canvas style={{ position: 'absolute', width: w * ts, height: grH * ts }}>
          <Group transform={[{ scale: ts }]}>
            <RoundedRect x={0} y={0} width={w} height={grH} r={6} color={BG} />
            <Path path={grGrid} color={FRAME} style="stroke" strokeWidth={1} />
            {/* The 0 dB line in the source peak's colour, as ORIGINAL PEAK on OUT
                (owner 2026-12-03). */}
            <SkLine p1={{ x: gx0, y: COMP_GR_Y0 }} p2={{ x: gx1, y: COMP_GR_Y0 }} color={GR_ZERO_COLOR} strokeWidth={1} opacity={0.9} />
            {/* The GR graph in the level colors: each depth in the colour of the
                level that leaves (owner 2026-12-03, rule 53). */}
            <Path path={grPath} opacity={0.45}>
              <LinearGradient start={vec(0, COMP_GR_Y0)} end={vec(0, COMP_GR_Y0 + plotH)} colors={GR_BAR_STOPS.map((st) => st.color)} positions={GR_BAR_STOPS.map((st) => st.offset)} />
            </Path>
            <Path path={grPath} style="stroke" strokeWidth={1.3} strokeJoin="round">
              <LinearGradient start={vec(0, COMP_GR_Y0)} end={vec(0, COMP_GR_Y0 + plotH)} colors={GR_BAR_STOPS.map((st) => st.color)} positions={GR_BAR_STOPS.map((st) => st.offset)} />
            </Path>
            {/* The GR bar in the house level colors (levelColor.ts): blue at
                0 dB, climbing to red at the floor, so the deeper the cut the hotter. */}
            <Path path={grCursor} style="stroke" strokeWidth={3} strokeCap="round">
              <LinearGradient
                start={vec(0, COMP_GR_Y0)}
                end={vec(0, COMP_GR_Y0 + plotH)}
                colors={GR_BAR_STOPS.map((st) => st.color)}
                positions={GR_BAR_STOPS.map((st) => st.offset)}
              />
            </Path>
            <Path path={burstNowGr} color={NOW_LINE} style="stroke" strokeWidth={2} opacity={0.9} />
            <RoundedRect x={0.5} y={0.5} width={w - 1} height={grH - 1} r={5.5} color={FRAME} style="stroke" strokeWidth={1} />
          </Group>
        </Canvas>
        <Text style={[flowStyles.note, { fontSize: 10 * ts, left: 6 * ts, top: 1 * ts, color: AMBER }]}>GR (GAIN REDUCTION)</Text>
        <Text {...fitValue(10 * ts)} style={[flowStyles.tag, { fontSize: 10 * ts, letterSpacing: 0.5 * ts, left: 6 * ts, top: 14 * ts, width: (gut - 40) * ts, color: AMBER }]}>
          {grReadout}
        </Text>
        <Text style={[flowStyles.stripDim, lbl(6, 28, gut - 40, 'left')]}>MODEL, NOT MEASURED</Text>
        <Text style={[flowStyles.stripDim, lbl(6, 40, gut - 40, 'left')]}>{`${divMs} ms / DIV`}</Text>
        {/* The knee is named on the graph that shows it (owner 2026-12-03: "we
            need to state wherever appropriate" which knee the display shows;
            then "Yes, add it"). This compressor's knee is HARD, in the engine
            and in this model: the GR stays at 0 dB until the sound is over
            THRESH. The GR GRAPH card says so the first time the graph is lit. */}
        <Text style={[flowStyles.stripDim, lbl(6, 52, gut - 40, 'left')]}>HARD KNEE</Text>
        <Text style={[flowStyles.stripTxt, lbl(gut - 34, COMP_GR_Y0 - 6, 32, 'right')]}>0 dB</Text>
        {/* Written with the minus and dB on every step (owner 2026-12-03: "Make
            sure it is written with the negative: -5dB -10dB -15dB"): the
            graph shows the level being taken away. */}
        {/* Every 5 dB where the tall layout has the room (owner 2026-12-03:
            "Yes, taller display"), every 10 dB on the compact one. */}
        {(tall ? [5, 10, 15, 20, 25] : [10, 20]).map((db) => (
          <Text key={db} style={[flowStyles.stripTxt, lbl(gut - 40, COMP_GR_Y0 + db * pxPerDb - 6, 38, 'right')]}>{`−${db} dB`}</Text>
        ))}
        <Text style={[flowStyles.stripTxt, lbl(gut - 40, grFloorY - 6, 38, 'right')]}>{`−${COMP_GR_MAX_DB} dB`}</Text>
        {burst ? (
          <Text style={[flowStyles.stripDim, lbl((gx0 + gx1) / 2 - 70, grFloorY + 1, 140, 'center')]}>WHITE LINE = NOW</Text>
        ) : ping ? null : (
          <>
            <Text style={[flowStyles.stripDim, lbl(gx0, grFloorY + 1, 40, 'left')]}>0 s</Text>
            <Text style={[flowStyles.stripDim, lbl((gx0 + gx1) / 2 - 60, grFloorY + 1, 120, 'center')]}>BAR = NOW</Text>
          </>
        )}
        <Text style={[flowStyles.stripDim, lbl(gx1 - 50, grFloorY + 1, 50, 'right')]}>{grSpan}</Text>
      </View>
    </View>
  );
}

// ────────────────────────────────────────────────────── distortion flow ──
// A clean sine travels in; the out wave is the SAME cycle through the DSP's
// chain: x·drive → distShape → DC block → mix with the dry → out.
//
// Round 3 (lab-art grading 2026-10-16: "the hard-clipped square is drawn
// TALLER than the input sine — implies clipping raises peak level"): the old
// flow normalised the shaped wave to its own peak (shape-only). Now both
// sides share ONE true level scale — the dashed lines are ±0 dBFS, which
// HARD and SOFT never pass (the DC-blocked TUBE wave reaches up to about 8 %
// past on its lower side, ≈ +0.65 dB at DRIVE +30, and is drawn as the DSP
// makes it, unclamped), the input is the lab's real −20 dBFS sine,
// and a dashed ghost shows the DRIVEN wave before the ceiling, so the learner
// sees exactly what drive pushes into the clipper and what the clipper cuts.
//
// 2026-12-04 (the guide to the Compression standard): the display is taller,
// as the Phaser's is. Under the wave a FREQUENCY GRAPH (distScope.ts, the
// engine's own law) draws each frequency of the sound at OUT as an upright
// line: the NOTE, its HARMONICS and the ALIASES, with their counts. So
// OVERSAMPLING shows with the sound off. And a setting change now enters at
// the DRIVE stage and travels across OUT with the wave (owner 2026-11-22: a
// wave that has happened does not turn into another one later).
const DIST_TAB_N = 96;
/** The lab sine's peak (fxLabConfigs SOURCE_PEAK_DB = −20 dBFS). */
export const DIST_IN_PEAK = Math.pow(10, -20 / 20);
/** Where the ±0 dBFS ceiling sits: this far in from the panel's top/bottom,
 *  clear of the IN/OUT chips and the bottom keys. */
const DIST_CEIL_INSET = 22;
const CEIL_RED = '#ff7a6b';

/** One cycle of the shaper's output in full-scale units, DC removed (the DSP's
 *  ~10 Hz DC blocker in steady state) — exported for the test. */
export function distCycle(type: 'hard' | 'soft' | 'tube', driveDb: number, n = DIST_TAB_N): number[] {
  const drive = Math.pow(10, driveDb / 20);
  const out: number[] = [];
  for (let i = 0; i <= n; i++) out.push(distShape(DIST_IN_PEAK * drive * Math.sin((PI2 * i) / n), type));
  let mean = 0;
  for (let i = 0; i < n; i++) mean += out[i] / n;
  return out.map((y) => y - mean);
}

/** How many setting changes the OUT wave can show travelling at once (a slow
 *  DRIVE drag makes one per dB). */
const DIST_SEG_MAX = 40;
/** One stretch of the OUT wave: the clock when it began to leave the stage,
 *  the DRIVEN wave's peak (full-scale units) and one cycle of OUT. */
type DistSeg = { pc: number; g: number; tab: number[] };
/** The FREQUENCY GRAPH's upright lines, glass units: the note, its harmonics, the aliases. */
type DistLines = { nx: number[]; ny: number[]; hx: number[]; hy: number[]; ax: number[]; ay: number[] };
/** The NOTE line and the ALIASES: colors outside the level colors (blue to
 *  red), so neither is read as a level. */
const DIST_NOTE = colors.textPrimary;
const DIST_ALIAS = colors.purple;

/** One cycle of OUT in full-scale units: MIX of the shaped cycle and the
 *  clean, un-driven sine (Effects.hpp inL·(1 − mix)) — exported for the test. */
export function distOutCycle(type: 'hard' | 'soft' | 'tube', driveDb: number, mix: number, n = DIST_TAB_N): number[] {
  return distCycle(type, driveDb, n).map((y, i) => mix * y + (1 - mix) * DIST_IN_PEAK * Math.sin((PI2 * i) / n));
}

/** Upright lines from the floor up to each level. */
function distLinesPath(xs: number[], ys: number[], floorY: number): SkPathT {
  'worklet';
  const p = Skia.PathBuilder.Make();
  for (let i = 0; i < xs.length; i++) {
    p.moveTo(xs[i], floorY);
    p.lineTo(xs[i], ys[i]);
  }
  return p.build();
}

function DistFlow({
  w,
  active,
  label,
  type,
  driveDb,
  mix,
  srcHz = 220,
  oversampling = true,
  srcIsNoise = false,
}: {
  w: number;
  active: boolean;
  label: string;
  type: 'hard' | 'soft' | 'tube';
  driveDb: number;
  mix: number;
  /** The sine's own frequency, Hz (the FREQUENCY GRAPH's NOTE). */
  srcHz?: number;
  /** OVERSAMPLING ON (CLEAN). */
  oversampling?: boolean;
  /** PINK NOISE is playing: the trace is still the −20 dBFS sine model. */
  srcIsNoise?: boolean;
}) {
  const ts = useStageTextScale();
  // The Compression display's layout, constant for constant: tall where the
  // glass has the room (the M glass), compact on a short phone's S glass.
  const glassH = useContext(StageGlassUnitsH);
  const tall = glassH >= COMP_FLOW_TALL_H - 1;
  const fillH = tall ? Math.max(COMP_FLOW_TALL_H, Math.floor(glassH)) : COMP_FLOW_H;
  const hw = tall ? Math.round((fillH - COMP_GR_GAP) * (COMP_WAVE_TALL_H / (COMP_WAVE_TALL_H + COMP_GR_TALL_H))) : COMP_WAVE_H;
  const grH = tall ? fillH - COMP_GR_GAP - hw : COMP_GR_H;
  const plotH = tall ? grH - (COMP_GR_TALL_H - COMP_GR_PLOT_TALL_H) : COMP_GR_PLOT_H;
  const stageX = w * STAGE_FRAC;
  const carrier = usePhaseClock(active, 0.5);
  const kc = (PI2 * 3.2) / w;
  const cy = hw / 2;
  const A = hw / 2 - DIST_CEIL_INSET; // px per full scale (the ceiling)

  // ── the wave ──
  // A change of DRIVE, TYPE or MIX starts at the stage and travels across OUT
  // with the wave: what has already left the stage keeps the shape it left
  // with (owner 2026-11-22). Each change opens a new stretch at the clock's
  // value then; a point of the wave belongs to the stretch that was open when
  // it left the stage.
  const outTab = useMemo(() => distOutCycle(type, driveDb, mix), [type, driveDb, mix]);
  const drivenPeak = DIST_IN_PEAK * Math.pow(10, driveDb / 20);
  const segs = useSharedValue<DistSeg[]>([{ pc: -1e9, g: drivenPeak, tab: outTab }]);
  const firstSeg = useRef(true);
  useEffect(() => {
    if (firstSeg.current) {
      firstSeg.current = false;
      return;
    }
    const next = segs.value.concat([{ pc: carrier.value, g: drivenPeak, tab: outTab }]);
    segs.value = next.length > DIST_SEG_MAX ? next.slice(next.length - DIST_SEG_MAX) : next;
  }, [outTab, drivenPeak, segs, carrier]);

  const inPath = useDerivedValue(() => {
    const pc = carrier.value;
    const p = Skia.PathBuilder.Make();
    const N = 60;
    for (let i = 0; i <= N; i++) {
      const x = 6 + ((stageX - 16) * i) / N;
      const y = cy - A * DIST_IN_PEAK * Math.sin(kc * x - pc);
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [carrier, stageX, cy, kc, A]);

  // The driven wave BEFORE the shaper (input × drive). It runs off the top
  // and the bottom of the panel when DRIVE is high; it is drawn only in the
  // free part of the panel, never behind the OUT chip or the legend row
  // (rule 65: nothing that moves passes behind the words), and it ends there
  // rather than running flat along an edge (a flat line would read as a clip).
  const drivenPath = useDerivedValue(() => {
    const pc = carrier.value;
    const sg = segs.value;
    const p = Skia.PathBuilder.Make();
    const N = 160;
    const chipX = w - 58; // the "▸ OUT" chip
    const yBot = hw - 17; // the legend row
    let px = 0;
    let py = 0;
    let pen = false;
    for (let i = 0; i <= N; i++) {
      const x = stageX + 10 + ((w - 6 - (stageX + 10)) * i) / N;
      // The clock when this point of the wave left the stage.
      const left = pc - kc * (x - stageX);
      let j = sg.length - 1;
      while (j > 0 && sg[j].pc > left) j--;
      const y = cy - A * sg[j].g * Math.sin(kc * x - pc);
      if (i > 0) {
        const lo = (px + x) / 2 >= chipX ? 24 : 3;
        const dy = y - py;
        let t0 = 0;
        let t1 = 1;
        if (dy === 0) {
          if (py < lo || py > yBot) t0 = 2;
        } else {
          const ta = (lo - py) / dy;
          const tb = (yBot - py) / dy;
          t0 = Math.max(0, Math.min(ta, tb));
          t1 = Math.min(1, Math.max(ta, tb));
        }
        if (t0 <= t1) {
          if (!pen || t0 > 0) p.moveTo(px + (x - px) * t0, py + dy * t0);
          p.lineTo(px + (x - px) * t1, py + dy * t1);
          pen = t1 >= 1;
        } else pen = false;
      }
      px = x;
      py = y;
    }
    return p.build();
  }, [carrier, segs, stageX, w, hw, cy, kc, A]);

  const outPath = useDerivedValue(() => {
    const pc = carrier.value;
    const sg = segs.value;
    const p = Skia.PathBuilder.Make();
    const N = 110;
    for (let i = 0; i <= N; i++) {
      const x = stageX + 10 + ((w - 6 - (stageX + 10)) * i) / N;
      const left = pc - kc * (x - stageX);
      let j = sg.length - 1;
      while (j > 0 && sg[j].pc > left) j--;
      const y = cy - A * tabAt(sg[j].tab, (kc * x - pc) / PI2);
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [carrier, segs, stageX, w, cy, kc, A]);

  const ceil = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(4, cy - A);
    p.lineTo(w - 4, cy - A);
    p.moveTo(4, cy + A);
    p.lineTo(w - 4, cy + A);
    return p.build();
  }, [w, cy, A]);

  // ── the FREQUENCY GRAPH: each frequency of the sound at OUT, as an upright line ──
  const gx0 = stageX + 14;
  const gx1 = w - 8;
  const gLen = gx1 - gx0;
  const floorY = COMP_GR_Y0 + plotH;
  const pxDb = plotH / (DIST_DB_TOP - DIST_DB_FLOOR);
  const lnF = Math.log(DIST_F_MAX / DIST_F_MIN);
  const xHz = (hz: number) => gx0 + (gLen * Math.log(hz / DIST_F_MIN)) / lnF;
  const yDb = (db: number) => COMP_GR_Y0 + (DIST_DB_TOP - Math.min(db, DIST_DB_TOP)) * pxDb;
  const noLines = srcIsNoise || !(srcHz > 0);
  const parts = useMemo(
    () => (noLines ? [] : distPartsCached(srcHz, driveDb, type, oversampling, mix)),
    [noLines, srcHz, driveDb, type, oversampling, mix],
  );
  const lines = useMemo<DistLines>(() => {
    const o: DistLines = { nx: [], ny: [], hx: [], hy: [], ax: [], ay: [] };
    for (const q of parts) {
      const x = gx0 + (gLen * Math.log(q.hz / DIST_F_MIN)) / lnF;
      const y = COMP_GR_Y0 + (DIST_DB_TOP - Math.min(q.db, DIST_DB_TOP)) * pxDb;
      if (q.kind === 'note') {
        o.nx.push(x);
        o.ny.push(y);
      } else if (q.kind === 'harmonic') {
        o.hx.push(x);
        o.hy.push(y);
      } else {
        o.ax.push(x);
        o.ay.push(y);
      }
    }
    return o;
  }, [parts, gx0, gLen, lnF, pxDb]);
  // A reading, not a wave: the old lines fade out as the new ones fade in.
  const linesPrev = useSharedValue<DistLines>(lines);
  const linesCur = useSharedValue<DistLines>(lines);
  const fade = useSharedValue(1);
  const firstLines = useRef(true);
  useEffect(() => {
    if (firstLines.current) {
      firstLines.current = false;
      return;
    }
    linesPrev.value = linesCur.value;
    linesCur.value = lines;
    fade.value = 0;
    fade.value = withTiming(1, { duration: 220, easing: Easing.out(Easing.cubic) });
  }, [lines, linesPrev, linesCur, fade]);
  const fadeOut = useDerivedValue(() => 1 - fade.value, [fade]);
  const notePrev = useDerivedValue(() => distLinesPath(linesPrev.value.nx, linesPrev.value.ny, floorY), [linesPrev, floorY]);
  const harmPrev = useDerivedValue(() => distLinesPath(linesPrev.value.hx, linesPrev.value.hy, floorY), [linesPrev, floorY]);
  const aliasPrev = useDerivedValue(() => distLinesPath(linesPrev.value.ax, linesPrev.value.ay, floorY), [linesPrev, floorY]);
  const noteCur = useDerivedValue(() => distLinesPath(linesCur.value.nx, linesCur.value.ny, floorY), [linesCur, floorY]);
  const harmCur = useDerivedValue(() => distLinesPath(linesCur.value.hx, linesCur.value.hy, floorY), [linesCur, floorY]);
  const aliasCur = useDerivedValue(() => distLinesPath(linesCur.value.ax, linesCur.value.ay, floorY), [linesCur, floorY]);

  /** The graph's grid: a line at every labeled level, a line at every frequency mark. */
  const graphGrid = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (const db of DIST_DB_LINES) {
      const y = COMP_GR_Y0 + (DIST_DB_TOP - db) * pxDb;
      p.moveTo(gx0, y);
      p.lineTo(gx1, y);
    }
    for (const [hz] of DIST_HZ_MARKS) {
      const x = gx0 + (gLen * Math.log(hz / DIST_F_MIN)) / lnF;
      p.moveTo(x, COMP_GR_Y0);
      p.lineTo(x, COMP_GR_Y0 + plotH + 3);
    }
    return p.build();
  }, [gx0, gx1, gLen, lnF, pxDb, plotH]);

  // The walk lights the display's parts by name, so the spots stay right at
  // every size (rule 41).
  const waveRef = useRef<View>(null);
  const inRef = useRef<View>(null);
  const outRef = useRef<View>(null);
  const graphRef = useRef<View>(null);
  const countsRef = useRef<View>(null);
  useGuideRegion('distortion.wave', waveRef);
  useGuideRegion('distortion.in', inRef);
  useGuideRegion('distortion.out', outRef);
  useGuideRegion('distortion.graph', graphRef);
  useGuideRegion('distortion.counts', countsRef);

  const gut = gx0 - 6;
  const keyW = gut - 56;
  const lbl = (left: number, top: number, width: number, align: 'left' | 'right' | 'center') => ({
    left: left * ts, top: top * ts, width: width * ts, textAlign: align, fontSize: 9 * ts,
  });
  const rowY = tall ? [16, 29, 42] : [14, 26, 38];
  const rows: { k: string; v: string; color: string }[] = [
    { k: 'NOTE', v: distNoteText(srcHz), color: DIST_NOTE },
    { k: 'HARMONICS', v: `${distHarmonicCount(parts)}`, color: AMBER },
    { k: 'ALIASES', v: `${distAliasCount(parts)}`, color: DIST_ALIAS },
  ];
  return (
    <View>
      <View ref={waveRef} collapsable={false}>
        <FlowScene
          w={w}
          h={hw}
          label={label}
          // A clipped sine is NOT one part of clipped noise (noise also makes
          // intermodulation), so the noise note says only what is drawn. Same
          // length as the sine note: it must clear the legend at the right.
          note={srcIsNoise ? 'NOISE · SINE DRAWN' : 'IN = −20 dBFS sine'}
          noteColor={DIM}
          legend={[
            { label: 'DRIVEN (before clip)', color: DIM },
            { label: '0 dBFS', color: CEIL_RED },
          ]}
        >
          <Path path={ceil} color={CEIL_RED} style="stroke" strokeWidth={1} opacity={0.6}>
            <DashPathEffect intervals={[5, 4]} />
          </Path>
          <Path path={drivenPath} color={DIM} style="stroke" strokeWidth={1} opacity={0.55}>
            <DashPathEffect intervals={[3, 3]} />
          </Path>
          <Path path={inPath} color={DIM} style="stroke" strokeWidth={1.4} opacity={0.9} />
          <FlowGlow path={outPath} width={2} gradH={hw} gradY={[cy - A, cy + A]} />
        </FlowScene>
        <View ref={inRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: (stageX - 8) * ts, height: hw * ts }} />
        <View ref={outRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: (stageX + 8) * ts, top: 0, width: (w - stageX - 8) * ts, height: hw * ts }} />
      </View>
      <View ref={graphRef} collapsable={false} style={{ width: w * ts, height: grH * ts, marginTop: COMP_GR_GAP * ts }}>
        <Canvas style={{ position: 'absolute', width: w * ts, height: grH * ts }}>
          <Group transform={[{ scale: ts }]}>
            <RoundedRect x={0} y={0} width={w} height={grH} r={6} color={BG} />
            <Path path={graphGrid} color={FRAME} style="stroke" strokeWidth={1} />
            <Path path={harmPrev} color={AMBER} style="stroke" strokeWidth={1.6} opacity={fadeOut} />
            <Path path={aliasPrev} color={DIST_ALIAS} style="stroke" strokeWidth={1.8} opacity={fadeOut} />
            <Path path={notePrev} color={DIST_NOTE} style="stroke" strokeWidth={2} opacity={fadeOut} />
            <Path path={harmCur} color={AMBER} style="stroke" strokeWidth={1.6} opacity={fade} />
            <Path path={aliasCur} color={DIST_ALIAS} style="stroke" strokeWidth={1.8} opacity={fade} />
            <Path path={noteCur} color={DIST_NOTE} style="stroke" strokeWidth={2} opacity={fade} />
            <RoundedRect x={0.5} y={0.5} width={w - 1} height={grH - 1} r={5.5} color={FRAME} style="stroke" strokeWidth={1} />
          </Group>
        </Canvas>
        <Text style={[flowStyles.note, { fontSize: 9 * ts, left: 6 * ts, top: 2 * ts, color: colors.textPrimary }]}>FREQUENCY GRAPH</Text>
        <View ref={countsRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: 4 * ts, top: (rowY[0] - 1) * ts, width: (keyW + 4) * ts, height: (rowY[2] - rowY[0] + 14) * ts }} />
        {noLines ? null : (
          <>
            {rows.map((r, i) => (
              <Text key={r.k} style={[flowStyles.stripDim, lbl(6, rowY[i], keyW, 'left'), { color: r.color }]}>{r.k}</Text>
            ))}
            {rows.map((r, i) => (
              <Text key={`${r.k}v`} {...fitValue(10 * ts)} style={[flowStyles.tag, { fontSize: 10 * ts, letterSpacing: 0.5 * ts, left: 6 * ts, top: (rowY[i] - 1) * ts, width: keyW * ts, textAlign: 'right', color: r.color }]}>
                {r.v}
              </Text>
            ))}
          </>
        )}
        {/* Noise holds every frequency at once: there are no separate lines to
            draw, and the graph says so in words (never an empty box). */}
        {noLines ? (
          <>
            <Text style={[flowStyles.stripDim, lbl(gx0, COMP_GR_Y0 + plotH / 2 - 13, gLen, 'center')]}>PINK NOISE HAS EVERY FREQUENCY</Text>
            <Text style={[flowStyles.stripDim, lbl(gx0, COMP_GR_Y0 + plotH / 2, gLen, 'center')]}>NO SEPARATE LINES TO DRAW</Text>
          </>
        ) : null}
        {/* A cropped display drops a label, never a number: the short glass has
            no room for this line. The line under the display says it is a model. */}
        {tall ? <Text style={[flowStyles.stripDim, lbl(6, 57, keyW, 'left')]}>MODEL, NOT MEASURED</Text> : null}
        {DIST_DB_LINES.map((db) => (
          <Text key={db} style={[flowStyles.stripTxt, lbl(gut - 48, yDb(db) - 6, 46, 'right')]}>{`${db === 0 ? '0' : `−${-db}`} dBFS`}</Text>
        ))}
        {DIST_HZ_MARKS.map(([hz, t], i) => (
          <Text key={hz} style={[flowStyles.stripDim, i === 0 ? lbl(xHz(hz), floorY + 1, 44, 'left') : lbl(xHz(hz) - 20, floorY + 1, 40, 'center')]}>{i === 0 ? `${t} Hz` : t}</Text>
        ))}
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────── stereo flow ──
/* THE STEREO IMAGING LAB'S DISPLAY (2026-12-05, to the standard the owner
 * signed off for Compression on 2026-12-04; rulebook 38, 39, 41, 50, 55, 59 to
 * 65). It replaces a drawing that showed one 440 Hz tone whatever the SOURCE,
 * showed nothing at all for BASS but a line of words, and added L and R after
 * PAN where the engine adds them before it.
 *
 *  - THE WAVE BOX draws the SOURCE that is picked (the owner's EQ rule of
 *    2026-12-01), split the engine's way (stereoScope.ts): SINE 440 Hz ·
 *    STEREO is one sine with R 1.1 rad behind L; PINK NOISE · STEREO is
 *    nineteen sines a third of an octave apart, R partly a second noise; PINK
 *    NOISE · MONO is the same noise in L and R. IN draws L and R as they come
 *    in. OUT draws them after the green M/S WIDTH stage in the engine's order:
 *    the SIDE through the 120 Hz high-pass (BASS), × WIDTH, MONO CHECK (both
 *    become the MID), PAN last. The scale is set once per source to the tallest
 *    any setting can make it (WIDTH 200% with PAN on L or R, BASS OFF or on
 *    120 Hz), so nothing ever
 *    runs out of the box and the scale never follows a control (rule 61).
 *  - THE FREQUENCY GRAPH under it shows what the waves of a noise cannot: how
 *    much SIDE there is at each frequency after the stage, 20 Hz to 20 kHz,
 *    0% to 200%, with 100% (the SIDE as it came in) as the marked line.
 *    WIDTH moves the whole line; BASS on 120 Hz bends it down to 0% at the low
 *    end; MONO CHECK ON, WIDTH 0% and PINK NOISE · MONO lay it on 0%, and the
 *    graph says why in words. With the sine a dot rides the line at 440 Hz and
 *    its share is printed; with PINK NOISE · STEREO the area under the line is
 *    filled, since noise has every frequency. PAN does not move it: PAN works
 *    on L and R after the SIDE is set.
 *
 * The Compression display's layout (as PhaseFlow), with more of the tall glass
 * given to the waves: a noise at WIDTH 100% is a small part of the tallest the
 * box must hold (WIDTH 200% with PAN on L or R), and the graph's line is flat
 * or one bend, so it reads well in less height. */
const STEREO_WAVE_TALL_H = 124;
const STEREO_GR_TALL_H = 71;
function StereoFlow({
  w,
  active,
  label,
  widthPct,
  pan,
  monoFold,
  monoIn = false,
  srcIsNoise = false,
  bassMonoHz = 0,
}: {
  w: number;
  active: boolean;
  label: string;
  /** BASS: 0 = OFF, 120 = the SIDE taken out below about 120 Hz. */
  bassMonoHz?: number;
  /** A source that is the same in L and R (PINK NOISE · MONO; before engine 10, every source). */
  monoIn?: boolean;
  /** A noise source (PINK NOISE · STEREO or · MONO), not the sine. */
  srcIsNoise?: boolean;
  widthPct: number;
  pan: number;
  monoFold: boolean;
}) {
  const ts = useStageTextScale();
  const glassH = useContext(StageGlassUnitsH);
  const tall = glassH >= COMP_FLOW_TALL_H - 1;
  const fillH = tall ? Math.max(COMP_FLOW_TALL_H, Math.floor(glassH)) : COMP_FLOW_H;
  const hw = tall ? Math.round((fillH - COMP_GR_GAP) * (STEREO_WAVE_TALL_H / (STEREO_WAVE_TALL_H + STEREO_GR_TALL_H))) : COMP_WAVE_H;
  const grH = tall ? fillH - COMP_GR_GAP - hw : COMP_GR_H;
  const stageX = w * STAGE_FRAC;
  const src: StereoSrc = monoIn ? (srcIsNoise ? 'mono' : 'monoSine') : srcIsNoise ? 'pink' : 'sine';
  const bassOn = bassMonoHz > 0;
  const carrier = usePhaseClock(active, 0.5);
  const widthG = useGlide(widthPct / 100);
  const panG = useGlide(pan);
  const foldG = useGlide(monoFold ? 1 : 0);
  const bassG = useGlide(bassOn ? 1 : 0);
  /** The waves' own line, between the top row and the bottom row. */
  const mid = (COMP_TOP_ROW + hw - COMP_BOT_ROW) / 2;
  /** One drawn 440 Hz cycle, glass units: three across the glass. */
  const lamPx = w / 3;
  const kc = PI2 / lamPx;
  // The sines the SOURCE is drawn from, each split into MID and SIDE.
  const parts = useMemo(() => stereoParts(src), [src]);
  const ks = useMemo(() => parts.map((pt) => (kc * pt.f) / STEREO_TONE_HZ), [parts, kc]);
  const mRe = useMemo(() => parts.map((pt) => pt.mRe), [parts]);
  const mIm = useMemo(() => parts.map((pt) => pt.mIm), [parts]);
  const sRe = useMemo(() => parts.map((pt) => pt.sRe), [parts]);
  const sIm = useMemo(() => parts.map((pt) => pt.sIm), [parts]);
  const sbRe = useMemo(() => parts.map((pt) => pt.sbRe), [parts]);
  const sbIm = useMemo(() => parts.map((pt) => pt.sbIm), [parts]);
  const A = useMemo(() => (((hw - COMP_TOP_ROW - COMP_BOT_ROW) / 2) * 0.94) / stereoPeakOf(src), [src, hw]);
  const inX0 = 6;
  const inX1 = stageX - 10;
  const outX0 = stageX + 10;
  const outX1 = w - 6;

  // IN: L = MID + SIDE and R = MID − SIDE, as the source makes them.
  const inL = useDerivedValue(() => {
    const s = carrier.value / kc; // the travel, glass units
    const p = Skia.PathBuilder.Make();
    const N = Math.ceil((inX1 - inX0) / 1.5);
    for (let i = 0; i <= N; i++) {
      const x = inX0 + ((inX1 - inX0) * i) / N;
      let v = 0;
      for (let j = 0; j < ks.length; j++) {
        const th = ks[j] * (x - s);
        v += (mRe[j] + sRe[j]) * Math.sin(th) + (mIm[j] + sIm[j]) * Math.cos(th);
      }
      const y = mid - A * v;
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [carrier, kc, ks, mRe, mIm, sRe, sIm, A, mid, inX1]);

  const inR = useDerivedValue(() => {
    const s = carrier.value / kc;
    const p = Skia.PathBuilder.Make();
    const N = Math.ceil((inX1 - inX0) / 1.5);
    for (let i = 0; i <= N; i++) {
      const x = inX0 + ((inX1 - inX0) * i) / N;
      let v = 0;
      for (let j = 0; j < ks.length; j++) {
        const th = ks[j] * (x - s);
        v += (mRe[j] - sRe[j]) * Math.sin(th) + (mIm[j] - sIm[j]) * Math.cos(th);
      }
      const y = mid - A * v;
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [carrier, kc, ks, mRe, mIm, sRe, sIm, A, mid, inX1]);

  // OUT, L: MID + SIDE, the SIDE through BASS and × WIDTH; MONO CHECK leaves
  // the MID alone; PAN last (the engine's order, stereoScope.ts).
  const outL = useDerivedValue(() => {
    const s = carrier.value / kc;
    const wd = widthG.value * (1 - foldG.value);
    const bg = bassG.value;
    const gL = Math.cos(((panG.value + 1) * Math.PI) / 4) * Math.SQRT2;
    const p = Skia.PathBuilder.Make();
    const N = Math.ceil((outX1 - outX0) / 1.5);
    for (let i = 0; i <= N; i++) {
      const x = outX0 + ((outX1 - outX0) * i) / N;
      let m = 0;
      let sd = 0;
      for (let j = 0; j < ks.length; j++) {
        const th = ks[j] * (x - s);
        const sn = Math.sin(th);
        const cs = Math.cos(th);
        m += mRe[j] * sn + mIm[j] * cs;
        sd += (sRe[j] + bg * (sbRe[j] - sRe[j])) * sn + (sIm[j] + bg * (sbIm[j] - sIm[j])) * cs;
      }
      const y = mid - A * (m + sd * wd) * gL;
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [carrier, widthG, foldG, bassG, panG, kc, ks, mRe, mIm, sRe, sIm, sbRe, sbIm, A, mid, outX0, outX1]);

  // OUT, R: MID − SIDE, the same way.
  const outR = useDerivedValue(() => {
    const s = carrier.value / kc;
    const wd = widthG.value * (1 - foldG.value);
    const bg = bassG.value;
    const gR = Math.sin(((panG.value + 1) * Math.PI) / 4) * Math.SQRT2;
    const p = Skia.PathBuilder.Make();
    const N = Math.ceil((outX1 - outX0) / 1.5);
    for (let i = 0; i <= N; i++) {
      const x = outX0 + ((outX1 - outX0) * i) / N;
      let m = 0;
      let sd = 0;
      for (let j = 0; j < ks.length; j++) {
        const th = ks[j] * (x - s);
        const sn = Math.sin(th);
        const cs = Math.cos(th);
        m += mRe[j] * sn + mIm[j] * cs;
        sd += (sRe[j] + bg * (sbRe[j] - sRe[j])) * sn + (sIm[j] + bg * (sbIm[j] - sIm[j])) * cs;
      }
      const y = mid - A * (m - sd * wd) * gR;
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [carrier, widthG, foldG, bassG, panG, kc, ks, mRe, mIm, sRe, sIm, sbRe, sbIm, A, mid, outX0, outX1]);

  // THE FREQUENCY GRAPH: how much SIDE there is at each frequency after the stage.
  const gx0 = PHASE_GUT;
  const gx1 = w - 12;
  const gy0 = PHASE_TITLE_ROW;
  const gy1 = grH - PHASE_HZ_ROW_H;
  const xHz = (f: number) => gx0 + (gx1 - gx0) * stereoHzFrac(f);
  const toneX = xHz(STEREO_TONE_HZ);
  const bassX = xHz(STEREO_BASS_HZ);
  const y100 = gy1 - (gy1 - gy0) / STEREO_SHARE_MAX;
  const graph = useMemo(() => {
    const yOf = (v: number) => gy1 - ((gy1 - gy0) * Math.min(STEREO_SHARE_MAX, v)) / STEREO_SHARE_MAX;
    const xOf = (f: number) => gx0 + (gx1 - gx0) * stereoHzFrac(f);
    const pts = stereoCurve(src, widthPct, monoFold, bassMonoHz, Math.max(24, Math.round((gx1 - gx0) / 3)));
    const lineB = Skia.PathBuilder.Make();
    pts.forEach(([f, v], i) => {
      if (i === 0) lineB.moveTo(xOf(f), yOf(v));
      else lineB.lineTo(xOf(f), yOf(v));
    });
    const line = lineB.build();
    const area = line.copy();
    area.lineTo(gx1, gy1);
    area.lineTo(gx0, gy1);
    area.close();
    const grid = Skia.PathBuilder.Make();
    for (const [f] of STEREO_HZ_ROW) {
      grid.moveTo(xOf(f), gy0);
      grid.lineTo(xOf(f), gy1 + 2);
    }
    for (const v of [0, 2]) {
      grid.moveTo(gx0, yOf(v));
      grid.lineTo(gx1, yOf(v));
    }
    // 100%: the SIDE as it came in. The line every change is read against (rule 55).
    const ref = Skia.PathBuilder.Make();
    for (let x = gx0 + 3; x < gx1; x += 12) {
      ref.moveTo(x, yOf(1));
      ref.lineTo(Math.min(gx1, x + 5), yOf(1));
    }
    // Where 440 Hz is: a short dashed line the dot rides.
    const mark = Skia.PathBuilder.Make();
    for (let y = gy0; y < gy1; y += 6) {
      mark.moveTo(xOf(STEREO_TONE_HZ), y);
      mark.lineTo(xOf(STEREO_TONE_HZ), Math.min(gy1, y + 3));
    }
    const dot = Skia.PathBuilder.Make();
    dot.addCircle(xOf(STEREO_TONE_HZ), yOf(stereoSideShare(STEREO_TONE_HZ, src, widthPct, monoFold, bassMonoHz)), 3.4);
    return { line, area, grid: grid.build(), ref: ref.build(), mark: mark.build(), dot: dot.build() };
  }, [src, widthPct, monoFold, bassMonoHz, gx0, gx1, gy0, gy1]);

  // Why the line lies at 0%, named ON the graph (as PH-05 names the silence).
  const noSide = stereoNoSideNote(src, widthPct, monoFold);

  // The walk lights the display's parts by name, so the spots stay right at
  // every size (rule 41).
  const waveRef = useRef<View>(null);
  const inRef = useRef<View>(null);
  const outRef = useRef<View>(null);
  const graphRef = useRef<View>(null);
  const toneRef = useRef<View>(null);
  const readingRef = useRef<View>(null);
  const lowRef = useRef<View>(null);
  useGuideRegion('stereo.wave', waveRef);
  useGuideRegion('stereo.in', inRef);
  useGuideRegion('stereo.out', outRef);
  useGuideRegion('stereo.graph', graphRef);
  useGuideRegion('stereo.tone', toneRef);
  useGuideRegion('stereo.reading', readingRef);
  useGuideRegion('stereo.low', lowRef);

  const lbl = (left: number, top: number, width: number, align: 'left' | 'right' | 'center') => ({
    left: left * ts, top: top * ts, width: width * ts, textAlign: align, fontSize: 9 * ts,
  });
  const toneText = stereoToneText(src, widthPct, monoFold, bassMonoHz);
  /** The room the title has: up to the share of 440 Hz on its right. */
  const toneW = 92;
  const showTone = stereoSrcIsSine(src);
  return (
    <View>
      <View ref={waveRef} collapsable={false}>
        <FlowScene
          w={w}
          h={hw}
          label={label}
          zeroY={mid}
          note={stereoSrcIsMono(src) ? (srcIsNoise ? 'MONO: SAME NOISE IN L AND R' : 'MONO: SAME TONE IN L AND R') : 'STEREO: L AND R DIFFER'}
          noteColor={colors.textSub}
          legend={[{ label: 'L', color: AMBER }, { label: 'R', color: BLUE }]}
        >
          <Path path={inR} color={BLUE} style="stroke" strokeWidth={1.2} opacity={0.45} />
          <Path path={inL} color={AMBER} style="stroke" strokeWidth={1.4} opacity={0.5} />
          <Path path={inR} color={BLUE} style="stroke" strokeWidth={0.9} opacity={0.6} />
          <FlowGlow path={outR} color={BLUE} width={1.8} opacity={0.9} />
          <FlowGlow path={outL} width={1.8} />
          {/* When L and R match, R would hide under L. A thin R line drawn on
              TOP keeps both channels in view: one line with a blue core when
              they agree, two lines when they differ (the Phase display's way). */}
          <Path path={outR} color={BLUE} style="stroke" strokeWidth={1.1} opacity={0.95} />
        </FlowScene>
        <View ref={inRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: (stageX - 8) * ts, height: hw * ts }} />
        <View ref={outRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: (stageX + 8) * ts, top: 0, width: (w - stageX - 8) * ts, height: hw * ts }} />
      </View>
      <View ref={graphRef} collapsable={false} style={{ width: w * ts, height: grH * ts, marginTop: COMP_GR_GAP * ts }}>
        <Canvas style={{ position: 'absolute', width: w * ts, height: grH * ts }}>
          <Group transform={[{ scale: ts }]}>
            <RoundedRect x={0} y={0} width={w} height={grH} r={6} color={BG} />
            <Path path={graph.grid} color={FRAME} style="stroke" strokeWidth={1} />
            {src === 'pink' ? <Path path={graph.area} color={STAGE_GREEN} opacity={0.14} /> : null}
            {showTone ? <Path path={graph.mark} color={colors.textPrimary} style="stroke" strokeWidth={1.2} opacity={0.6} /> : null}
            {/* GREEN, the color of the M/S WIDTH stage: the graph is what that
                stage did to the SIDE. Amber is L on this display, so an amber
                line here read as L. */}
            <Path path={graph.line} color={STAGE_GREEN} style="stroke" strokeWidth={1.6} strokeJoin="round" opacity={0.95} />
            {/* Drawn over the line, so the dashes show when the line lies on them
                too: the page opens at WIDTH 100% (rule 50). */}
            <Path path={graph.ref} color={colors.textPrimary} style="stroke" strokeWidth={2} opacity={0.9} />
            {showTone ? <Path path={graph.dot} color={colors.textPrimary} /> : null}
            <RoundedRect x={0.5} y={0.5} width={w - 1} height={grH - 1} r={5.5} color={FRAME} style="stroke" strokeWidth={1} />
          </Group>
        </Canvas>
        <Text {...fitValue(10 * ts)} style={[flowStyles.note, { fontSize: 10 * ts, left: 6 * ts, top: 1 * ts, width: (w - 12 - (showTone ? toneW : 0)) * ts, color: STAGE_GREEN }]}>
          THE SIDE AFTER THE GREEN STAGE, AT EACH FREQUENCY
        </Text>
        {/* The low end BASS works on: 20 Hz up to a little past 120 Hz. */}
        <View ref={lowRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: 0, top: PHASE_TITLE_ROW * ts, width: (xHz(400) - 4) * ts, height: (grH - PHASE_TITLE_ROW) * ts }} />
        {showTone ? (
          <>
            <View ref={toneRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: (toneX - 11) * ts, top: PHASE_TITLE_ROW * ts, width: 22 * ts, height: (grH - PHASE_TITLE_ROW) * ts }} />
            <View ref={readingRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: (w - 8 - toneW) * ts, top: 0, width: (toneW + 4) * ts, height: (PHASE_TITLE_ROW - 3) * ts }} />
            <Text {...fitValue(10 * ts)} style={[flowStyles.tag, { fontSize: 10 * ts, letterSpacing: 0.5 * ts, left: (w - 6 - toneW) * ts, top: 1 * ts, width: toneW * ts, textAlign: 'right', color: colors.textPrimary }]}>
              {toneText}
            </Text>
            <Text style={[flowStyles.stripTxt, lbl(toneX - 14, gy1 + 1, 28, 'center')]}>440</Text>
          </>
        ) : null}
        {noSide ? (
          <Text {...fitValue(10 * ts)} style={[flowStyles.tag, { fontSize: 10 * ts, letterSpacing: 0.5 * ts, left: (gx0 + 4) * ts, top: ((gy0 + gy1) / 2 - 7 + (tall ? 9 : 5)) * ts, width: (gx1 - gx0 - 8) * ts, textAlign: 'center', color: colors.textPrimary }]}>
            {noSide}
          </Text>
        ) : null}
        <Text style={[flowStyles.stripTxt, lbl(2, gy0 - 5, PHASE_GUT - 5, 'right')]}>200%</Text>
        {gy1 - gy0 >= 30 ? <Text style={[flowStyles.stripTxt, lbl(2, y100 - 6, PHASE_GUT - 5, 'right')]}>100%</Text> : null}
        <Text style={[flowStyles.stripTxt, lbl(2, gy1 - 8, PHASE_GUT - 5, 'right')]}>0%</Text>
        {STEREO_HZ_ROW.map(([f, t], i) => (
          <Text key={f} style={[f === STEREO_BASS_HZ && bassOn && !noSide ? flowStyles.stripTxt : flowStyles.stripDim, i === STEREO_HZ_ROW.length - 1 ? lbl(xHz(f) - 34, gy1 + 1, 40, 'right') : i === 0 ? lbl(xHz(f) - 3, gy1 + 1, 16, 'left') : lbl(xHz(f) - 15, gy1 + 1, 30, 'center')]}>
            {t}
          </Text>
        ))}
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────── dispatcher ──
function FlowBody({ model, w, active, grDb, clickAnchor, grLive }: { model: FxAnimModel; w: number; active: boolean; grDb: number; clickAnchor?: ClickAnchor; grLive?: SharedValue<number> }) {
  const h = FLOW_H;
  const label = stageLabel(model);
  switch (model.kind) {
    case 'eq':
      return <EqFlow w={w} h={h} active={active} label={label} bands={model.bands} src={model.src} />;
    case 'delay':
      return (
        <EchoFlow
          w={w}
          h={h}
          active={active}
          label={label}
          timeMs={model.timeMs}
          feedback={model.feedback}
          mix={model.mix}
          pingpong={model.pingpong}
          dampHz={model.dampHz}
          src={model.src}
          clickAnchor={clickAnchor}
        />
      );
    case 'reverb':
      return (
        <ReverbFlow
          w={w}
          active={active}
          label={label}
          rt60={model.rt60}
          preDelayMs={model.preDelayMs}
          mix={model.mix}
          dampHz={model.dampHz}
          src={model.src}
          clickAnchor={clickAnchor}
        />
      );
    case 'mod':
      if (model.flavor === 'flanger') {
        return (
          <FlangerFlow
            w={w}
            active={active}
            label={label}
            rateHz={model.rateHz}
            depth={model.depth}
            center={model.centerMs}
            mix={model.mix}
            feedback={model.feedback}
            white={model.spectrum === 'white'}
          />
        );
      }
      return (
        <ModFlow
          w={w}
          active={active}
          label={label}
          rateHz={model.rateHz}
          depth={model.depth}
          center={model.centerMs}
          mix={model.mix}
          feedback={model.feedback}
          // The chorus (the flanger returned above): chorusToneOf always sets
          // srcHz; 440 Hz is its own fallback.
          srcHz={model.srcHz ?? 440}
          srcIsNoise={model.srcIsNoise}
        />
      );
    case 'phaser':
      return (
        <PhaserFlow
          w={w}
          active={active}
          label={label}
          rateHz={model.rateHz}
          depth={model.depth}
          center={model.centerHz}
          feedback={model.feedback}
          stages={model.stages}
          white={model.spectrum === 'white'}
        />
      );
    case 'dynamics':
      // The compressor draws its own zoomed display (owner review 2026-12-01).
      if (model.mode === 'compressor') {
        return (
          <CompFlow
            w={w}
            active={active}
            label={label}
            thresholdDb={model.thresholdDb}
            ratio={model.ratio}
            makeupDb={model.makeupDb}
            attackMs={model.attackMs}
            releaseMs={model.releaseMs}
            grDb={grDb}
            signal={model.signal}
            clickAnchor={clickAnchor}
            grLive={grLive}
          />
        );
      }
      // The gate draws its own display too (2026-12-04, to the Compression standard).
      if (model.mode === 'gate') {
        return (
          <GateFlow
            w={w}
            active={active}
            label={label}
            thresholdDb={model.thresholdDb}
            rangeDb={model.rangeDb}
            holdMs={model.holdMs}
            releaseMs={model.releaseMs}
            signal={model.signal}
            clickAnchor={clickAnchor}
            grLive={grLive}
          />
        );
      }
      // …and the limiter (2026-12-04, the same standard).
      if (model.mode === 'limiter') {
        return (
          <LimitFlow
            w={w}
            active={active}
            label={label}
            ceilingDb={model.ceilingDb}
            releaseMs={model.releaseMs}
            signal={model.signal}
            clickAnchor={clickAnchor}
            grLive={grLive}
          />
        );
      }
      return (
        <DynamicsFlow
          w={w}
          h={h}
          active={active}
          label={label}
          mode={model.mode}
          thresholdDb={model.thresholdDb}
          ratio={model.ratio}
          rangeDb={model.rangeDb}
          ceilingDb={model.ceilingDb}
          makeupDb={model.makeupDb}
          attackMs={model.attackMs}
          releaseMs={model.releaseMs}
          holdMs={model.holdMs}
          grDb={grDb}
          signal={model.signal}
          clickAnchor={clickAnchor}
        />
      );
    case 'distortion':
      return <DistFlow w={w} active={active} label={label} type={model.type} driveDb={model.driveDb} mix={model.mix} srcHz={model.srcHz} oversampling={model.oversampling} srcIsNoise={model.srcIsNoise} />;
    case 'stereo':
      // Each lab has its own display: PhaseFlow (2026-12-05) and StereoFlow (2026-12-05).
      if (model.flavor === 'phase') {
        return <PhaseFlow w={w} active={active} label={label} invertR={model.invertR} delayRms={model.delayRms} monoFold={model.monoFold} srcIsNoise={model.srcIsNoise} />;
      }
      return (
        <StereoFlow
          w={w}
          active={active}
          label={label}
          widthPct={model.widthPct}
          pan={model.pan}
          monoFold={model.monoFold}
          monoIn={model.monoIn}
          srcIsNoise={model.srcIsNoise}
          bassMonoHz={model.bassMonoHz}
        />
      );
  }
}

// ─────────────────────────────────────────────────────────── phase flow ──
/* THE PHASE LAB'S OWN DISPLAY (2026-12-05, to the standard the owner signed
 * off for Compression on 2026-12-04; rulebook 38, 39, 41, 50, 59 to 65). It
 * replaces the phase lab's share of StereoFlow, which drew a 440 Hz sine
 * whatever the SOURCE (PINK NOISE read "PART OF THE NOISE · L = R": the
 * owner's 2026-12-01 EQ ruling, "with different source the top display signal
 * does not reflect"), and could not show the comb the lab's last two steps
 * are about (their NOTICE said so in words).
 *
 *  - THE WAVE BOX draws the SOURCE: SINE 440 Hz (three cycles across the
 *    glass, as before), or PINK NOISE as sixteen sines a third of an octave
 *    apart (phaseScope.ts PHASE_NOISE_HZ). The same sound goes IN on L and R;
 *    only R passes the green FLIP · DELAY stage. A delay slides the whole of R
 *    sideways, whatever it is made of (one drawn 440 Hz cycle is 2.27 ms); a
 *    flip turns it over; MONO (L+R) draws the sum, (L + R) / 2, as one line.
 *  - THE FREQUENCY GRAPH under it answers what the wave of a noise cannot:
 *    with L and R added, how much of EACH frequency is left, 0 Hz to 4 kHz on
 *    a straight scale, 0% to 100% (phaseScope.ts phaseMonoLeft). No delay on
 *    NORMAL: a flat line at 100%. A delay: evenly spaced gaps, 1/τ apart. A
 *    flip: the gaps move to where the tops were. It is drawn in STEREO too
 *    (its title says IN MONO), as the scope in LAB NOTES warns before the
 *    fold. With SINE 440 Hz a dot rides the line at 440 Hz and its share is
 *    printed (5% at 1.1 ms NORMAL: the height of the wave above in MONO);
 *    with PINK NOISE the area under the line is filled, since noise has every
 *    frequency.
 *
 * The Compression display's layout, constant for constant: tall on the M
 * glass, compact on a short phone's S glass, a taller glass filled. */
/** The graph's left gutter (its % marks), and its two word rows, glass units. */
const PHASE_GUT = 36;
const PHASE_TITLE_ROW = 18;
const PHASE_HZ_ROW_H = 13;
function PhaseFlow({
  w,
  active,
  label,
  invertR,
  delayRms,
  monoFold,
  srcIsNoise = false,
}: {
  w: number;
  active: boolean;
  label: string;
  invertR: boolean;
  delayRms: number;
  monoFold: boolean;
  srcIsNoise?: boolean;
}) {
  const ts = useStageTextScale();
  const glassH = useContext(StageGlassUnitsH);
  const tall = glassH >= COMP_FLOW_TALL_H - 1;
  const fillH = tall ? Math.max(COMP_FLOW_TALL_H, Math.floor(glassH)) : COMP_FLOW_H;
  const hw = tall ? Math.round((fillH - COMP_GR_GAP) * (COMP_WAVE_TALL_H / (COMP_WAVE_TALL_H + COMP_GR_TALL_H))) : COMP_WAVE_H;
  const grH = tall ? fillH - COMP_GR_GAP - hw : COMP_GR_H;
  const stageX = w * STAGE_FRAC;
  const carrier = usePhaseClock(active, 0.5);
  const invG = useGlide(invertR ? 1 : 0);
  const dlyG = useGlide(delayRms);
  const foldG = useGlide(monoFold ? 1 : 0);
  /** The waves' own line, between the top row and the bottom row. */
  const mid = (COMP_TOP_ROW + hw - COMP_BOT_ROW) / 2;
  /** One drawn 440 Hz cycle, glass units: three across the glass. */
  const lamPx = w / 3;
  const kc = PI2 / lamPx;
  // The sines the SOURCE is drawn from, scaled so its peak is the SINE's height.
  const parts = useMemo(() => phaseParts(srcIsNoise), [srcIsNoise]);
  const ks = useMemo(() => parts.map((pt) => (kc * pt.f) / PHASE_TONE_HZ), [parts, kc]);
  const phs = useMemo(() => parts.map((pt) => pt.ph), [parts]);
  const A = useMemo(() => (((hw - COMP_TOP_ROW - COMP_BOT_ROW) / 2) * 0.94) / phasePeak(parts), [parts, hw]);
  const inX0 = 6;
  const inX1 = stageX - 10;
  const outX0 = stageX + 10;
  const outX1 = w - 6;

  const inPath = useDerivedValue(() => {
    const s = carrier.value / kc; // the travel, glass units
    const p = Skia.PathBuilder.Make();
    const N = Math.ceil((inX1 - inX0) / 1.5);
    for (let i = 0; i <= N; i++) {
      const x = inX0 + ((inX1 - inX0) * i) / N;
      let v = 0;
      for (let j = 0; j < ks.length; j++) v += Math.sin(ks[j] * (x - s) + phs[j]);
      const y = mid - A * v;
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [carrier, kc, ks, phs, A, mid, inX1]);

  // OUT, L: the source untouched; in MONO (L+R) the sum of L and R.
  const outL = useDerivedValue(() => {
    const s = carrier.value / kc;
    const pg = foldG.value;
    const sgn = 1 - 2 * invG.value; // glides through 0: the flip is seen turning over
    const dxp = dlyG.value * 0.001 * PHASE_TONE_HZ * lamPx; // ms → cycles of 440 Hz → glass units
    const p = Skia.PathBuilder.Make();
    const N = Math.ceil((outX1 - outX0) / 1.5);
    for (let i = 0; i <= N; i++) {
      const x = outX0 + ((outX1 - outX0) * i) / N;
      let l = 0;
      let r = 0;
      for (let j = 0; j < ks.length; j++) l += Math.sin(ks[j] * (x - s) + phs[j]);
      if (pg > 0.001) {
        for (let j = 0; j < ks.length; j++) r += Math.sin(ks[j] * (x - s - dxp) + phs[j]);
        r *= sgn;
      }
      const y = mid - A * (l * (1 - pg) + ((l + r) / 2) * pg);
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [carrier, foldG, invG, dlyG, kc, lamPx, ks, phs, A, mid, outX0, outX1]);

  // OUT, R: the source turned over by a flip and slid along by the delay; in
  // MONO (L+R) the same sum as L, so the two draw as one line.
  const outR = useDerivedValue(() => {
    const s = carrier.value / kc;
    const pg = foldG.value;
    const sgn = 1 - 2 * invG.value;
    const dxp = dlyG.value * 0.001 * PHASE_TONE_HZ * lamPx;
    const p = Skia.PathBuilder.Make();
    const N = Math.ceil((outX1 - outX0) / 1.5);
    for (let i = 0; i <= N; i++) {
      const x = outX0 + ((outX1 - outX0) * i) / N;
      let l = 0;
      let r = 0;
      for (let j = 0; j < ks.length; j++) r += Math.sin(ks[j] * (x - s - dxp) + phs[j]);
      r *= sgn;
      if (pg > 0.001) for (let j = 0; j < ks.length; j++) l += Math.sin(ks[j] * (x - s) + phs[j]);
      const y = mid - A * (r * (1 - pg) + ((l + r) / 2) * pg);
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    return p.build();
  }, [carrier, foldG, invG, dlyG, kc, lamPx, ks, phs, A, mid, outX0, outX1]);

  // THE FREQUENCY GRAPH: what adding L and R leaves of each frequency.
  const gx0 = PHASE_GUT;
  const gx1 = w - 12;
  const gy0 = PHASE_TITLE_ROW;
  const gy1 = grH - PHASE_HZ_ROW_H;
  const xHz = (f: number) => gx0 + ((gx1 - gx0) * f) / PHASE_F_MAX;
  const toneX = xHz(PHASE_TONE_HZ);
  const graph = useMemo(() => {
    const pts = phaseCurve(delayRms, invertR, PHASE_F_MAX / Math.max(1, gx1 - gx0));
    const lineB = Skia.PathBuilder.Make();
    pts.forEach(([f, v], i) => {
      const x = gx0 + ((gx1 - gx0) * f) / PHASE_F_MAX;
      const y = gy1 - (gy1 - gy0) * v;
      if (i === 0) lineB.moveTo(x, y);
      else lineB.lineTo(x, y);
    });
    const line = lineB.build();
    const area = line.copy();
    area.lineTo(gx1, gy1);
    area.lineTo(gx0, gy1);
    area.close();
    const grid = Skia.PathBuilder.Make();
    for (const [f] of PHASE_HZ_ROW) {
      const x = gx0 + ((gx1 - gx0) * f) / PHASE_F_MAX;
      grid.moveTo(x, gy0);
      grid.lineTo(x, gy1 + 2);
    }
    for (const v of [0, 0.5, 1]) {
      const y = gy1 - (gy1 - gy0) * v;
      grid.moveTo(gx0, y);
      grid.lineTo(gx1, y);
    }
    // Where 440 Hz is: a short dashed line the dot rides.
    const mark = Skia.PathBuilder.Make();
    const mx = gx0 + ((gx1 - gx0) * PHASE_TONE_HZ) / PHASE_F_MAX;
    for (let y = gy0; y < gy1; y += 6) {
      mark.moveTo(mx, y);
      mark.lineTo(mx, Math.min(gy1, y + 3));
    }
    const dot = Skia.PathBuilder.Make();
    dot.addCircle(mx, gy1 - (gy1 - gy0) * phaseMonoLeft(PHASE_TONE_HZ, delayRms, invertR), 3.4);
    return { line, area, grid: grid.build(), mark: mark.build(), dot: dot.build() };
  }, [delayRms, invertR, gx0, gx1, gy0, gy1]);

  // The flip + mono moment named ON the flat line (owner 2026-11-15, D62 item
  // PH-05). Only while it is exact: R flipped, no delay, L and R added.
  const cancelled = invertR && monoFold && delayRms === 0;

  // The walk lights the display's parts by name, so the spots stay right at
  // every size (rule 41).
  const waveRef = useRef<View>(null);
  const inRef = useRef<View>(null);
  const outRef = useRef<View>(null);
  const graphRef = useRef<View>(null);
  const toneRef = useRef<View>(null);
  const readingRef = useRef<View>(null);
  useGuideRegion('phase.wave', waveRef);
  useGuideRegion('phase.in', inRef);
  useGuideRegion('phase.out', outRef);
  useGuideRegion('phase.graph', graphRef);
  useGuideRegion('phase.tone', toneRef);
  useGuideRegion('phase.reading', readingRef);

  const lbl = (left: number, top: number, width: number, align: 'left' | 'right' | 'center') => ({
    left: left * ts, top: top * ts, width: width * ts, textAlign: align, fontSize: 9 * ts,
  });
  const toneText = phaseToneText(delayRms, invertR);
  /** The room the title has: up to the share of 440 Hz on its right. */
  const toneW = 92;
  return (
    <View>
      <View ref={waveRef} collapsable={false}>
        <FlowScene
          w={w}
          h={hw}
          label={label}
          zeroY={mid}
          note={srcIsNoise ? 'SAME NOISE IN L AND R' : 'SAME TONE IN L AND R'}
          noteColor={colors.textSub}
          legend={monoFold ? [{ label: 'L+R ADDED', color: AMBER }] : [{ label: 'L', color: AMBER }, { label: 'R', color: BLUE }]}
          overlay={
            cancelled ? (
              <GlassText x={(outX0 + outX1) / 2} y={mid - (tall ? 32 : 27)} text={'SILENCE: THE TWO SIDES\nERASED EACH OTHER'} w={w - stageX - 22} size={10} color={colors.textPrimary} />
            ) : undefined
          }
        >
          <Path path={inPath} color={BLUE} style="stroke" strokeWidth={1.2} opacity={0.4} />
          <Path path={inPath} color={DIM} style="stroke" strokeWidth={1.4} opacity={0.85} />
          <FlowGlow path={outR} color={BLUE} width={1.8} opacity={0.9} />
          <FlowGlow path={outL} width={1.8} />
          {/* L = R until the stage acts, so the R trace would hide under L. A
              thin R line drawn on TOP keeps both channels visible: one line
              with a blue core when they agree, two lines when a flip or the
              delay pulls R away (art grading 2026-10-16). */}
          <Path path={outR} color={BLUE} style="stroke" strokeWidth={1.1} opacity={0.95} />
        </FlowScene>
        <View ref={inRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: (stageX - 8) * ts, height: hw * ts }} />
        <View ref={outRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: (stageX + 8) * ts, top: 0, width: (w - stageX - 8) * ts, height: hw * ts }} />
      </View>
      <View ref={graphRef} collapsable={false} style={{ width: w * ts, height: grH * ts, marginTop: COMP_GR_GAP * ts }}>
        <Canvas style={{ position: 'absolute', width: w * ts, height: grH * ts }}>
          <Group transform={[{ scale: ts }]}>
            <RoundedRect x={0} y={0} width={w} height={grH} r={6} color={BG} />
            <Path path={graph.grid} color={FRAME} style="stroke" strokeWidth={1} />
            {srcIsNoise ? <Path path={graph.area} color={AMBER} opacity={0.16} /> : <Path path={graph.mark} color={colors.textPrimary} style="stroke" strokeWidth={1.2} opacity={0.6} />}
            <Path path={graph.line} color={AMBER} style="stroke" strokeWidth={1.6} strokeJoin="round" opacity={0.95} />
            {srcIsNoise ? null : <Path path={graph.dot} color={colors.textPrimary} />}
            <RoundedRect x={0.5} y={0.5} width={w - 1} height={grH - 1} r={5.5} color={FRAME} style="stroke" strokeWidth={1} />
          </Group>
        </Canvas>
        <Text {...fitValue(10 * ts)} style={[flowStyles.note, { fontSize: 10 * ts, left: 6 * ts, top: 1 * ts, width: (w - 12 - (srcIsNoise ? 0 : toneW)) * ts, color: AMBER }]}>
          IN MONO (L+R): HOW MUCH OF EACH FREQUENCY IS KEPT
        </Text>
        {srcIsNoise ? null : (
          <>
            <View ref={toneRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: (toneX - 11) * ts, top: PHASE_TITLE_ROW * ts, width: 22 * ts, height: (grH - PHASE_TITLE_ROW) * ts }} />
            <View ref={readingRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: (w - 8 - toneW) * ts, top: 0, width: (toneW + 4) * ts, height: (PHASE_TITLE_ROW - 3) * ts }} />
            <Text {...fitValue(10 * ts)} style={[flowStyles.tag, { fontSize: 10 * ts, letterSpacing: 0.5 * ts, left: (w - 6 - toneW) * ts, top: 1 * ts, width: toneW * ts, textAlign: 'right', color: colors.textPrimary }]}>
              {toneText}
            </Text>
            <Text style={[flowStyles.stripTxt, lbl(toneX - 14, gy1 + 1, 28, 'center')]}>440</Text>
          </>
        )}
        <Text style={[flowStyles.stripTxt, lbl(2, gy0 - 5, PHASE_GUT - 5, 'right')]}>100%</Text>
        {tall ? <Text style={[flowStyles.stripDim, lbl(2, (gy0 + gy1) / 2 - 6, PHASE_GUT - 5, 'right')]}>50%</Text> : null}
        <Text style={[flowStyles.stripTxt, lbl(2, gy1 - 8, PHASE_GUT - 5, 'right')]}>0%</Text>
        {PHASE_HZ_ROW.map(([f, t], i) => (
          <Text key={f} style={[flowStyles.stripDim, i === PHASE_HZ_ROW.length - 1 ? lbl(xHz(f) - 34, gy1 + 1, 40, 'right') : i === 0 ? lbl(xHz(f) - 3, gy1 + 1, 16, 'left') : lbl(xHz(f) - 15, gy1 + 1, 30, 'center')]}>
            {t}
          </Text>
        ))}
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────── gate flow ──
/* THE GATE'S DISPLAY (2026-12-04, to the Compression standard the owner signed
 * off that day; rulebook 43 to 65). It replaces the gate's share of
 * DynamicsFlow: a gray DRUM-HIT MODEL that was never played, RANGE, HOLD and
 * RLS locked "with sound", a GR that showed only as a live number.
 *
 *  - THE SOUND EVENT (gateEventGr.ts: a note, then a quiet part) TRAVELS IN,
 *    through GATE and OUT, once every 3 s, in the level colors; the CLICK and
 *    the PINK NOISE travel the same way. In real time, and AT GATE the moment
 *    it is heard. Nothing stands still under a moving
 *    sound: no NOW bars, no sweep (rule 65).
 *  - ONE dashed THRESH line across IN and OUT, at one level (rule 47).
 *  - The wave box is in dB (gateLevelFrac: −90 dBFS at the center line, 0 dBFS
 *    at the edge), so the quiet part is seen on IN and what each RANGE leaves
 *    of it is seen on OUT (rule 50).
 *  - THE GR GRAPH under OUT, 0 to −70 dB, moves with the sound above it: each
 *    column is the gate's GR on the sound right above. It comes from ONE model
 *    (gateEventGr.ts), the same one that turns the sound down on OUT, sets the
 *    GR readout and drives the GR meter beside the display (rule 63): the gate
 *    opens at ATTACK when the sound goes over THRESH, stays open for HOLD after
 *    it falls under, then closes at RLS toward RANGE.
 *  - At rest the gate is CLOSED: the graph and the meter sit at the RANGE
 *    amount, and climb to 0 dB when the sound reaches GATE (rule 51).
 * The layout (wave box, gap, GR strip; tall on the M glass, compact on a
 * short phone) is the Compression display's, constant for constant. */
/** OUT's time span on the SOUND EVENT: the 1.3 s event plus the longest close
 *  that still shows (as the Compression display's 2.2 s). */
const GATE_SPAN_MS = 2200;
/** OUT's time span on PINK NOISE: short enough to see the gate chatter. */
const GATE_NOISE_SPAN_MS = 900;
/** The GR graph's colors, 0 dB at the top to −70 dB at its floor (rule 53):
 *  each depth in the color of the level the sound's peak leaves at. */
const GATE_GR_STOPS = Array.from({ length: 9 }, (_, k) => ({ offset: k / 8, color: levelColor(gateGrLevelFrac((k / 8) * GATE_GR_MAX_DB)) }));
const GATE_GR_ZERO_COLOR = GATE_GR_STOPS[0].color;

/** Where the travelling sound event's FRONT is, in px along the path IN then
 *  OUT (GATE's gap left out), u ms after it sounded. WHAT YOU HEAR IS WHAT IS
 *  AT GATE (owner 2026-12-30: the sound started "at display sound image
 *  entrance rather than timed to the middle just as it passes the processing
 *  stage"): the front is AT GATE (`inLen`) the moment the event sounds, and it
 *  travels in REAL time (`sPx` px per ms), so every later part of the event is
 *  heard as it crosses GATE too. */
function gateTripFront(u: number, inLen: number, sPx: number): number {
  'worklet';
  return inLen + u * sPx;
}
/** One half of the wave box for the travelling SOUND EVENT: a column per unit
 *  at path position seg0 + x; the event's time there is (front − position) ÷
 *  sPx. The column's LOUDEST moment; on OUT turned down by the GR right then
 *  (`prof`, null on IN). */
function gateEventTape(p: SkPathT, x0: number, x1: number, seg0: number, front: number, sPx: number, A: number, mid: number, prof: number[] | null): void {
  'worklet';
  const cols = Math.max(2, Math.floor(x1 - x0));
  const cw = (x1 - x0) / cols;
  const msPerCol = cw / sPx;
  for (let c = 0; c < cols; c++) {
    // The events follow each other every GATE_EVENT_PERIOD_MS: before this one is the one ahead of it, after it the next.
    let u0 = (front - (seg0 + (c + 1) * cw)) / sPx;
    u0 -= Math.floor(u0 / GATE_EVENT_PERIOD_MS) * GATE_EVENT_PERIOD_MS;
    if (u0 + msPerCol > GATE_EVENT_PERIOD_MS) u0 -= GATE_EVENT_PERIOD_MS;
    if (u0 + msPerCol <= 0 || u0 >= GATE_EVENT_MS) continue;
    const m0 = u0 < 0 ? 0 : Math.floor(u0);
    const m1 = u0 + msPerCol >= GATE_EVENT_MS ? GATE_EVENT_MS - 1 : Math.floor(u0 + msPerCol);
    let a = 0;
    // Every ms through the loud start (it is 25 ms long); every 3 ms after it.
    for (let m = m0; m <= m1; m += m < 60 ? 1 : 3) {
      let v = gateEventAmp(m + 0.5);
      if (prof !== null) v *= Math.pow(10, -prof[m] / 20);
      if (v > a) a = v;
    }
    const y = A * gateLevelFrac(a);
    if (y < 0.4) continue;
    const x = x0 + (c + 0.5) * cw;
    p.moveTo(x, mid - y);
    p.lineTo(x, mid + y);
  }
}
/** The same for the travelling CLICK (the generator's real 5 ms click): the
 *  time at path position P is now − P × msPerPx; a click is drawn in the
 *  column that holds a beat, as tall as its peak `pk`. */
function gateClickTape(p: SkPathT, x0: number, x1: number, seg0: number, now: number, msPerPx: number, pk: number, periodMs: number, A: number, mid: number): void {
  'worklet';
  const cols = Math.max(2, Math.floor(x1 - x0));
  const cw = (x1 - x0) / cols;
  const msPerCol = cw * msPerPx;
  const y = A * gateLevelFrac(pk);
  if (y < 0.4) return;
  for (let c = 0; c < cols; c++) {
    const t = now - (seg0 + (c + 0.5) * cw) * msPerPx;
    const u = t - Math.round(t / periodMs) * periodMs; // ms from the nearest beat
    if (u < -msPerCol / 2 || u >= msPerCol / 2) continue;
    const x = x0 + (c + 0.5) * cw;
    p.moveTo(x, mid - y);
    p.lineTo(x, mid + y);
  }
}
/** The same for the travelling PINK NOISE: each column at the noise's level
 *  at its time; on OUT turned down by the gate's GR in that column (`run`,
 *  oldest first, the newest at OUT's left edge; null on IN). */
function gateNoiseTape(p: SkPathT, x0: number, x1: number, seg0: number, now: number, msPerPx: number, A: number, mid: number, run: number[] | null): void {
  'worklet';
  const cols = Math.max(2, Math.floor(x1 - x0));
  const cw = (x1 - x0) / cols;
  for (let c = 0; c < cols; c++) {
    let db = gateNoiseLevelDb(now - (seg0 + (c + 0.5) * cw) * msPerPx);
    if (run !== null) {
      const i = run.length - 1 - c;
      db -= i >= 0 ? run[i] : 0;
    }
    const y = A * gateLevelFrac(Math.pow(10, db / 20));
    if (y < 0.4) continue;
    const x = x0 + (c + 0.5) * cw;
    p.moveTo(x, mid - y);
    p.lineTo(x, mid + y);
  }
}

function GateFlow({
  w,
  active,
  label,
  thresholdDb,
  rangeDb,
  holdMs,
  releaseMs,
  signal,
  clickAnchor,
  grLive,
}: {
  w: number;
  active: boolean;
  label: string;
  thresholdDb: number;
  rangeDb: number;
  holdMs: number;
  releaseMs: number;
  signal?: DynSignal;
  clickAnchor?: ClickAnchor;
  /** The drawing writes the GR at GATE here, in time with the sound, for the
   *  GR meter beside the display. */
  grLive?: SharedValue<number>;
}) {
  const ts = useStageTextScale();
  // The Compression display's layout, constant for constant: tall where the
  // glass has the room (the M glass), compact on a short phone's S glass, and
  // a taller glass (a tablet, a desktop window) is filled.
  const glassH = useContext(StageGlassUnitsH);
  const tall = glassH >= COMP_FLOW_TALL_H - 1;
  const fillH = tall ? Math.max(COMP_FLOW_TALL_H, Math.floor(glassH)) : COMP_FLOW_H;
  const hw = tall ? Math.round((fillH - COMP_GR_GAP) * (COMP_WAVE_TALL_H / (COMP_WAVE_TALL_H + COMP_GR_TALL_H))) : COMP_WAVE_H;
  const grH = tall ? fillH - COMP_GR_GAP - hw : COMP_GR_H;
  const plotH = tall ? grH - (COMP_GR_TALL_H - COMP_GR_PLOT_TALL_H) : COMP_GR_PLOT_H;
  const stageX = w * STAGE_FRAC;
  const clock = usePhaseClock(active, 1);
  const thrG = useGlide(thresholdDb);
  const rngG = useGlide(rangeDb);
  const holdG = useGlide(holdMs);
  const rlsG = useGlide(releaseMs);
  /** 3 the SOUND EVENT · 0 the CLICK · 2 PINK NOISE (this lab has no steady tone). */
  const sigKind = signal?.kind === 'burst' ? 3 : signal?.kind === 'hits' ? 0 : 2;
  const event = sigKind === 3;
  const click = sigKind === 0;
  const periodMs = signal?.kind === 'hits' ? Math.max(100, signal.periodMs) : GATE_EVENT_PERIOD_MS;
  // The CLICK and the paced SOUND EVENT (FxLabScreen) keep time with the sound.
  const grid = useHitGrid(clock, periodMs, event || click ? clickAnchor : undefined);

  const inX0 = 6;
  const inX1 = stageX - 16;
  const outX0 = stageX + 10;
  const outX1 = w - 6;
  /** The waves' own line, between the top row and the bottom row. */
  const mid = (COMP_TOP_ROW + hw - COMP_BOT_ROW) / 2;
  /** Their half-height: 0 dBFS (gateLevelFrac = 1). */
  const A = (hw - COMP_TOP_ROW - COMP_BOT_ROW) / 2;
  const inLen = inX1 - inX0;
  const outLen = outX1 - outX0;
  /** The time OUT shows, and with it the scale of the whole path. */
  const winMs = event ? GATE_SPAN_MS : click ? COMP_GR_BEATS * periodMs : GATE_NOISE_SPAN_MS;
  const msPerPx = winMs / Math.max(1, outLen);
  /** px per ms of the sound event. */
  const sPx = outLen / GATE_SPAN_MS;
  /** The picture travels in real time, so the next event follows one period
   *  behind (gateEventGrProfile `periodMs`). */
  const tapeMs = GATE_EVENT_PERIOD_MS;
  /** THE CLICK, HEARD AT GATE (owner 2026-12-30): the tape's clock runs ahead by
   *  the time IN takes to cross, so a click is at GATE the moment it sounds. */
  const leadMs = click ? inLen * msPerPx : 0;
  const divMs = compBurstDivMs(winMs);
  const gx0 = outX0;
  const gx1 = outX1;
  const outCols = Math.max(2, Math.floor(outLen));
  const pxPerDb = plotH / GATE_GR_MAX_DB;

  /** The gate's GR on the SOUND EVENT, ms by ms (worked out again only while
   *  a setting glides). */
  const evProf = useDerivedValue(
    () => (event ? gateEventGrProfile(thrG.value, rngG.value, holdG.value, rlsG.value, tapeMs) : [0]),
    [event, thrG, rngG, holdG, rlsG, tapeMs],
  );
  /** …on the CLICK, one beat of it (the click's peak on OUT rides at its end). */
  const clickProf = useDerivedValue(
    () => (click ? gateClickGrProfile(thrG.value, rngG.value, holdG.value, rlsG.value, periodMs) : [0, 0, 0]),
    [click, thrG, rngG, holdG, rlsG, periodMs],
  );
  /** …on the NOISE: the GR in each column under OUT, oldest first, walked
   *  forward to the sound that is leaving GATE right now. */
  const noiseRun = useDerivedValue(() => {
    if (sigKind !== 2) return [0];
    const now = hitNowMs(clock.value, grid.value) + leadMs;
    return gateNoiseGrRun(thrG.value, rngG.value, holdG.value, rlsG.value, now - inLen * msPerPx, outCols, (outLen / outCols) * msPerPx);
  }, [sigKind, clock, grid, thrG, rngG, holdG, rlsG, inLen, msPerPx, outCols, outLen]);

  /** IN: the sound as it arrives. */
  const inPath = useDerivedValue(() => {
    const p = Skia.Path.Make();
    const now = hitNowMs(clock.value, grid.value) + leadMs;
    if (event) {
      const u = ((now % GATE_EVENT_PERIOD_MS) + GATE_EVENT_PERIOD_MS) % GATE_EVENT_PERIOD_MS;
      gateEventTape(p, inX0, inX1, 0, gateTripFront(u, inLen, sPx), sPx, A, mid, null);
    } else if (click) {
      gateClickTape(p, inX0, inX1, 0, now, msPerPx, PING_PEAK, periodMs, A, mid);
    } else {
      gateNoiseTape(p, inX0, inX1, 0, now, msPerPx, A, mid, null);
    }
    return p;
  }, [clock, grid, event, click, inX0, inX1, inLen, leadMs, sPx, msPerPx, periodMs, A, mid]);

  /** OUT: the same sound after the gate. */
  const outPath = useDerivedValue(() => {
    const p = Skia.Path.Make();
    const now = hitNowMs(clock.value, grid.value) + leadMs;
    if (event) {
      const u = ((now % GATE_EVENT_PERIOD_MS) + GATE_EVENT_PERIOD_MS) % GATE_EVENT_PERIOD_MS;
      gateEventTape(p, outX0, outX1, inLen, gateTripFront(u, inLen, sPx), sPx, A, mid, evProf.value);
    } else if (click) {
      gateClickTape(p, outX0, outX1, inLen, now, msPerPx, gateClickOutPeak(clickProf.value), periodMs, A, mid);
    } else {
      gateNoiseTape(p, outX0, outX1, inLen, now, msPerPx, A, mid, noiseRun.value);
    }
    return p;
  }, [clock, grid, event, click, outX0, outX1, inLen, leadMs, sPx, msPerPx, periodMs, A, mid, evProf, clickProf, noiseRun]);

  /** The dashed THRESH line: ONE line across IN and OUT, at one level. */
  const guidePath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const yOff = A * gateLevelFrac(Math.pow(10, thrG.value / 20));
    p.moveTo(inX0, mid - yOff);
    p.lineTo(outX1, mid - yOff);
    p.moveTo(inX0, mid + yOff);
    p.lineTo(outX1, mid + yOff);
    return p.build();
  }, [thrG, inX0, outX1, mid, A]);

  /** The wave box's faint time divisions, as the GR graph's. */
  const zoomGrid = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (const [x0, x1] of [[inX0, inX1], [outX0, outX1]]) {
      for (let x = x0; x <= x1 + 0.5; x += divMs / msPerPx) {
        p.moveTo(x, COMP_TOP_ROW);
        p.lineTo(x, hw - COMP_BOT_ROW);
      }
    }
    return p.build();
  }, [msPerPx, divMs, inX0, inX1, outX0, outX1, hw]);

  // ── the GR graph: under OUT, moving with the sound above it ──
  const grPath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const now = hitNowMs(clock.value, grid.value) + leadMs;
    const cw = (gx1 - gx0) / outCols;
    const colMs = cw * msPerPx;
    p.moveTo(gx0, COMP_GR_Y0);
    if (event) {
      const prof = evProf.value;
      const u = ((now % GATE_EVENT_PERIOD_MS) + GATE_EVENT_PERIOD_MS) % GATE_EVENT_PERIOD_MS;
      const front = gateTripFront(u, inLen, sPx);
      for (let c = 0; c < outCols; c++) {
        // The event's time in this column; the gate at its most open there.
        const b0 = (front - (inLen + (c + 1) * cw)) / sPx;
        const d = gateGrMin(prof, prof.length, b0, b0 + colMs);
        p.lineTo(gx0 + (c + 0.5) * cw, COMP_GR_Y0 + (d > GATE_GR_MAX_DB ? GATE_GR_MAX_DB : d) * pxPerDb);
      }
    } else if (click) {
      const prof = clickProf.value;
      const n = prof.length - 2;
      for (let c = 0; c < outCols; c++) {
        const t0 = now - (inLen + (c + 1) * cw) * msPerPx;
        const tt = (((t0 % periodMs) + periodMs) % periodMs) * (n / periodMs);
        const d = gateGrMin(prof, n, tt, tt + colMs);
        p.lineTo(gx0 + (c + 0.5) * cw, COMP_GR_Y0 + (d > GATE_GR_MAX_DB ? GATE_GR_MAX_DB : d) * pxPerDb);
      }
    } else {
      const run = noiseRun.value;
      for (let c = 0; c < outCols; c++) {
        const i = run.length - 1 - c;
        const d = i >= 0 ? run[i] : 0;
        p.lineTo(gx0 + (c + 0.5) * cw, COMP_GR_Y0 + (d > GATE_GR_MAX_DB ? GATE_GR_MAX_DB : d) * pxPerDb);
      }
    }
    p.lineTo(gx1, COMP_GR_Y0);
    p.close();
    return p.build();
  }, [clock, grid, event, click, evProf, clickProf, noiseRun, gx0, gx1, outCols, msPerPx, sPx, inLen, leadMs, periodMs, pxPerDb]);

  /** THE GR AT GATE, NOW, for the GR meter beside the display: the GR on the
   *  sound that is crossing from GATE into OUT right now. At rest the gate is
   *  closed (the RANGE amount); it opens when the sound gets here. */
  const grAtGate = useDerivedValue(() => {
    const now = hitNowMs(clock.value, grid.value) + leadMs;
    if (event) {
      const u = ((now % GATE_EVENT_PERIOD_MS) + GATE_EVENT_PERIOD_MS) % GATE_EVENT_PERIOD_MS;
      return gateGrAt(evProf.value, (gateTripFront(u, inLen, sPx) - inLen) / sPx);
    }
    if (click) {
      const prof = clickProf.value;
      const n = prof.length - 2;
      const t = now - inLen * msPerPx;
      const i = Math.floor((((t % periodMs) + periodMs) % periodMs) * (n / periodMs));
      return prof[i >= n ? n - 1 : i];
    }
    const run = noiseRun.value;
    return run[run.length - 1];
  }, [clock, grid, event, click, evProf, clickProf, noiseRun, leadMs, sPx, inLen, msPerPx, periodMs]);
  useAnimatedReaction(
    () => grAtGate.value,
    (v) => {
      if (grLive) grLive.value = v;
    },
    [grLive],
  );

  /** The GR graph's grid: a line every 10 dB, a division every divMs. */
  const grGrid = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (let db = 10; db <= GATE_GR_MAX_DB; db += 10) {
      p.moveTo(gx0, COMP_GR_Y0 + db * pxPerDb);
      p.lineTo(gx1, COMP_GR_Y0 + db * pxPerDb);
    }
    for (let x = gx0; x <= gx1 + 0.5; x += divMs / msPerPx) {
      p.moveTo(x, COMP_GR_Y0);
      p.lineTo(x, COMP_GR_Y0 + plotH);
    }
    return p.build();
  }, [gx0, gx1, pxPerDb, msPerPx, divMs, plotH]);

  /** The GR graph's readout, the same number as the GR readout above the
   *  display and the GR meter's MODEL (gateConfig grModel): the most the sound
   *  is turned down. */
  const grPeakDb = useMemo(
    () =>
      event
        ? gateEventGrPeakDb(thresholdDb, rangeDb, holdMs, releaseMs)
        : click
          ? gateClickGrPeakDb(thresholdDb, rangeDb, holdMs, releaseMs, periodMs)
          : gateNoiseStats(thresholdDb, rangeDb, holdMs, releaseMs).deepestDb,
    [event, click, thresholdDb, rangeDb, holdMs, releaseMs, periodMs],
  );
  /** The GATE stage never flashes (owner 2026-12-02, Compression). */
  const glow = useSharedValue(0);
  const grReadout = `GR PEAK ${grPeakDb.toFixed(1)} dB`;
  const grSpan = `${(winMs / 1000).toFixed(1)} s`;

  // The walk lights the gate's parts by name, so the spots stay right at
  // every size (rule 41).
  const waveRef = useRef<View>(null);
  const inRef = useRef<View>(null);
  const outRef = useRef<View>(null);
  const grRef = useRef<View>(null);
  useGuideRegion('gate.wave', waveRef);
  useGuideRegion('gate.in', inRef);
  useGuideRegion('gate.out', outRef);
  useGuideRegion('gate.gr', grRef);
  const thrText = `THRESH −${Math.abs(Math.round(thresholdDb))} dB`;
  const note = event ? '1.3 s SOUND EVENT' : click ? `5 ms CLICK · ${Math.round(60000 / periodMs)} BPM` : 'PINK NOISE';

  const gut = gx0 - 6;
  const lbl = (left: number, top: number, width: number, align: 'left' | 'right' | 'center') => ({
    left: left * ts, top: top * ts, width: width * ts, textAlign: align, fontSize: 9 * ts,
  });
  const grFloorY = COMP_GR_Y0 + plotH;
  return (
    <View>
      <View ref={waveRef} collapsable={false}>
        <FlowScene
          w={w}
          h={hw}
          label={label}
          glow={glow}
          zeroY={mid}
          overlay={
            <>
              {/* The one line on the wave box is named on it (rule 39), in the
                  top row beside the IN chip, on a dark chip. */}
              <View style={[flowStyles.keyRow, flowStyles.noteChip, { left: 44 * ts, top: 7 * ts, maxWidth: Math.max(0, inX1 - 42) * ts, gap: 3 * ts, paddingHorizontal: 2 * ts, borderRadius: 3 * ts }]}>
                <LineSample ts={ts} color={THR_LINE} dash={4} gap={3} />
                <Text style={[flowStyles.keyTxt, { fontSize: 9 * ts, color: THR_LINE }]} {...fitValue(9 * ts)}>
                  {thrText}
                </Text>
              </View>
              {/* The box's scale is named on it (rule 39): height is level in dB. */}
              <Text style={[flowStyles.note, flowStyles.noteChip, { fontSize: 9 * ts, right: (w - outX1 + 2) * ts, bottom: 2 * ts, color: DIM, paddingHorizontal: 2 * ts, borderRadius: 3 * ts }]} {...fitValue(9 * ts)}>
                HEIGHT = LEVEL IN dB
              </Text>
              <Text style={[flowStyles.note, flowStyles.noteChip, { fontSize: 10 * ts, left: 6 * ts, bottom: 2 * ts, color: DIM, paddingHorizontal: 2 * ts, borderRadius: 3 * ts }]} {...fitValue(10 * ts)}>
                {note}
              </Text>
            </>
          }
        >
          <Path path={zoomGrid} color={FRAME} style="stroke" strokeWidth={1} opacity={0.9} />
          <Path path={guidePath} color={THR_LINE} style="stroke" strokeWidth={1}>
            <DashPathEffect intervals={[4, 3]} />
          </Path>
          {/* LEVEL IN THE LEVEL COLORS (rule 43): IN and OUT are colored by
              their height, blue at the center line to red at the box edge. */}
          <Path path={inPath} style="stroke" strokeWidth={2} opacity={0.9}>
            <WaveMidiGradient h={hw} y0={mid - A} y1={mid + A} />
          </Path>
          <FlowGlow path={outPath} width={2} gradH={hw} gradY={[mid - A, mid + A]} />
        </FlowScene>
        <View ref={inRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: (stageX - 8) * ts, height: hw * ts }} />
        <View ref={outRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: (stageX + 8) * ts, top: 0, width: (w - stageX - 8) * ts, height: hw * ts }} />
      </View>
      <View ref={grRef} collapsable={false} style={{ width: w * ts, height: grH * ts, marginTop: COMP_GR_GAP * ts }}>
        <Canvas style={{ position: 'absolute', width: w * ts, height: grH * ts }}>
          <Group transform={[{ scale: ts }]}>
            <RoundedRect x={0} y={0} width={w} height={grH} r={6} color={BG} />
            <Path path={grGrid} color={FRAME} style="stroke" strokeWidth={1} />
            {/* The 0 dB line in the sound's own peak color (rule 53). */}
            <SkLine p1={{ x: gx0, y: COMP_GR_Y0 }} p2={{ x: gx1, y: COMP_GR_Y0 }} color={GATE_GR_ZERO_COLOR} strokeWidth={1} opacity={0.9} />
            {/* The GR graph in the level colors: each depth in the color of the
                level that leaves. */}
            <Path path={grPath} opacity={0.45}>
              <LinearGradient start={vec(0, COMP_GR_Y0)} end={vec(0, COMP_GR_Y0 + plotH)} colors={GATE_GR_STOPS.map((st) => st.color)} positions={GATE_GR_STOPS.map((st) => st.offset)} />
            </Path>
            <Path path={grPath} style="stroke" strokeWidth={1.3} strokeJoin="round">
              <LinearGradient start={vec(0, COMP_GR_Y0)} end={vec(0, COMP_GR_Y0 + plotH)} colors={GATE_GR_STOPS.map((st) => st.color)} positions={GATE_GR_STOPS.map((st) => st.offset)} />
            </Path>
            <RoundedRect x={0.5} y={0.5} width={w - 1} height={grH - 1} r={5.5} color={FRAME} style="stroke" strokeWidth={1} />
          </Group>
        </Canvas>
        <Text style={[flowStyles.note, { fontSize: 10 * ts, left: 6 * ts, top: 1 * ts, color: AMBER }]}>GR (GAIN REDUCTION)</Text>
        <Text {...fitValue(10 * ts)} style={[flowStyles.tag, { fontSize: 10 * ts, letterSpacing: 0.5 * ts, left: 6 * ts, top: 14 * ts, width: (gut - 40) * ts, color: AMBER }]}>
          {grReadout}
        </Text>
        <Text style={[flowStyles.stripDim, lbl(6, 28, gut - 40, 'left')]}>MODEL, NOT MEASURED</Text>
        <Text style={[flowStyles.stripDim, lbl(6, 40, gut - 40, 'left')]}>{`${divMs} ms / DIV`}</Text>
        {/* What the top of this graph means on a gate, said on the graph
            (rule 62): at 0 dB nothing is turned down, the gate is open. */}
        <Text style={[flowStyles.stripDim, lbl(6, 52, gut - 40, 'left')]}>0 dB = GATE OPEN</Text>
        <Text style={[flowStyles.stripTxt, lbl(gut - 34, COMP_GR_Y0 - 6, 32, 'right')]}>0 dB</Text>
        {/* Written with the minus and dB on every step (owner 2026-12-03,
            Compression): the graph shows the level being taken away. */}
        {[20, 40].map((db) => (
          <Text key={db} style={[flowStyles.stripTxt, lbl(gut - 40, COMP_GR_Y0 + db * pxPerDb - 6, 38, 'right')]}>{`−${db} dB`}</Text>
        ))}
        <Text style={[flowStyles.stripTxt, lbl(gut - 40, grFloorY - 6, 38, 'right')]}>{`−${GATE_GR_MAX_DB} dB`}</Text>
        <Text style={[flowStyles.stripDim, lbl(gx1 - 50, grFloorY + 1, 50, 'right')]}>{grSpan}</Text>
      </View>
    </View>
  );
}


// ──────────────────────────────────────────────────────── limiter flow ──
/* THE LIMITER'S DISPLAY (2026-12-04, to the Compression and Gate standard;
 * rulebook 43 to 65). It replaces the limiter's share of DynamicsFlow: a gray
 * DRUM-HIT MODEL that was never played, a dotted "before" outline, two amber
 * ceiling lines on OUT only, and a GR that showed only as a live number.
 *
 *  - THE SOUND EVENT (limiterEventGr.ts: a loud start, then a quieter held
 *    part) TRAVELS IN, through LIMIT and OUT, once every 3 s, in the level
 *    colors; the CLICK and the PINK NOISE travel the same way, and the steady
 *    tone is a band of one height. Nothing stands still under a moving sound
 *    (rule 65).
 *  - ONE dashed CEILING line across IN and OUT, at one level (rule 47): on IN
 *    the eye sees what is over it, on OUT that nothing passes it.
 *  - The wave box is in dB (limitLevelFrac: −56 dBFS at the center line,
 *    −12 dBFS at the edge), so every CEILING the slider reaches is clear of
 *    the center line and of the edge (rule 50).
 *  - THE GR GRAPH under OUT, 0 to −30 dB, moves with the sound above it: each
 *    column is the limiter's GR on the sound right above. It comes from ONE
 *    model (limiterEventGr.ts), the same one that turns the sound down on OUT,
 *    sets the GR readout and drives the GR meter beside the display (rule 63):
 *    the GR deepens at once when the sound goes over the ceiling, and climbs
 *    back at RLS when the sound gets quieter.
 *  - At rest nothing is turned down: the graph and the meter sit at 0 dB
 *    until a sound over the ceiling reaches LIMIT (rule 51).
 * The layout (wave box, gap, GR strip; tall on the M glass, compact on a
 * short phone) is the Compression display's, constant for constant. */
/** OUT's time span on the SOUND EVENT: the 0.8 s event plus the longest climb
 *  back that still shows (as the Compression and Gate displays' 2.2 s). */
const LIMIT_SPAN_MS = 2200;
/** OUT's time span on PINK NOISE and on the steady tone. */
const LIMIT_NOISE_SPAN_MS = 900;
/** The GR graph's colors, 0 dB at the top to −30 dB at its floor (rule 53):
 *  each depth in the color of the level the sound's peak leaves at. */
const LIMIT_GR_STOPS = Array.from({ length: 9 }, (_, k) => ({ offset: k / 8, color: levelColor(limitGrLevelFrac((k / 8) * LIMIT_GR_MAX_DB)) }));
const LIMIT_GR_ZERO_COLOR = LIMIT_GR_STOPS[0].color;
const LIMIT_PEAK_LIN = Math.pow(10, LIMIT_EVENT_PEAK_DB / 20);

/** Where the travelling sound event's FRONT is, in px along the path IN then
 *  OUT (LIMIT's gap left out), u ms after it sounded. WHAT YOU HEAR IS WHAT IS
 *  AT LIMIT (owner 2026-12-30: the sound started "at display sound image
 *  entrance rather than timed to the middle just as it passes the processing
 *  stage"): the front is AT LIMIT (`inLen`) the moment the event sounds, and it
 *  travels in REAL time (`sPx` px per ms), so every later part of the event is
 *  heard as it crosses LIMIT too. */
function limitTripFront(u: number, inLen: number, sPx: number): number {
  'worklet';
  return inLen + u * sPx;
}
/** One half of the wave box for the travelling SOUND EVENT: a column per unit
 *  at path position seg0 + x; the event's time there is (front − position) ÷
 *  sPx. The column's LOUDEST moment; on OUT turned down by the GR right then
 *  (`prof`, null on IN). */
function limitEventTape(p: SkPathT, x0: number, x1: number, seg0: number, front: number, sPx: number, A: number, mid: number, prof: number[] | null): void {
  'worklet';
  const cols = Math.max(2, Math.floor(x1 - x0));
  const cw = (x1 - x0) / cols;
  const msPerCol = cw / sPx;
  for (let c = 0; c < cols; c++) {
    // The events follow each other every LIMIT_EVENT_PERIOD_MS: before this one is the one ahead of it, after it the next.
    let u0 = (front - (seg0 + (c + 1) * cw)) / sPx;
    u0 -= Math.floor(u0 / LIMIT_EVENT_PERIOD_MS) * LIMIT_EVENT_PERIOD_MS;
    if (u0 + msPerCol > LIMIT_EVENT_PERIOD_MS) u0 -= LIMIT_EVENT_PERIOD_MS;
    if (u0 + msPerCol <= 0 || u0 >= LIMIT_EVENT_MS) continue;
    const m0 = u0 < 0 ? 0 : Math.floor(u0);
    const m1 = u0 + msPerCol >= LIMIT_EVENT_MS ? LIMIT_EVENT_MS - 1 : Math.floor(u0 + msPerCol);
    let a = 0;
    // Every ms through the loud start (it is 40 ms long); every 3 ms after it.
    for (let m = m0; m <= m1; m += m < 60 ? 1 : 3) {
      let v = limitEventAmp(m + 0.5);
      if (prof !== null) v *= Math.pow(10, -prof[m] / 20);
      if (v > a) a = v;
    }
    const y = A * limitLevelFrac(a);
    if (y < 0.4) continue;
    const x = x0 + (c + 0.5) * cw;
    p.moveTo(x, mid - y);
    p.lineTo(x, mid + y);
  }
}
/** The same for the travelling CLICK (the generator's real 5 ms click): a
 *  click is drawn in the column that holds a beat, as tall as its peak `pk`. */
function limitClickTape(p: SkPathT, x0: number, x1: number, seg0: number, now: number, msPerPx: number, pk: number, periodMs: number, A: number, mid: number): void {
  'worklet';
  const cols = Math.max(2, Math.floor(x1 - x0));
  const cw = (x1 - x0) / cols;
  const msPerCol = cw * msPerPx;
  const y = A * limitLevelFrac(pk);
  if (y < 0.4) return;
  for (let c = 0; c < cols; c++) {
    const t = now - (seg0 + (c + 0.5) * cw) * msPerPx;
    const u = t - Math.round(t / periodMs) * periodMs; // ms from the nearest beat
    if (u < -msPerCol / 2 || u >= msPerCol / 2) continue;
    const x = x0 + (c + 0.5) * cw;
    p.moveTo(x, mid - y);
    p.lineTo(x, mid + y);
  }
}
/** The same for the travelling PINK NOISE: each column at the noise's level
 *  at its time; on OUT turned down by the limiter's GR in that column (`run`,
 *  oldest first, the newest at OUT's left edge; null on IN). */
function limitNoiseTape(p: SkPathT, x0: number, x1: number, seg0: number, now: number, msPerPx: number, A: number, mid: number, run: number[] | null): void {
  'worklet';
  const cols = Math.max(2, Math.floor(x1 - x0));
  const cw = (x1 - x0) / cols;
  for (let c = 0; c < cols; c++) {
    let db = limitNoiseLevelDb(now - (seg0 + (c + 0.5) * cw) * msPerPx);
    if (run !== null) {
      const i = run.length - 1 - c;
      db -= i >= 0 ? run[i] : 0;
    }
    const y = A * limitLevelFrac(Math.pow(10, db / 20));
    if (y < 0.4) continue;
    const x = x0 + (c + 0.5) * cw;
    p.moveTo(x, mid - y);
    p.lineTo(x, mid + y);
  }
}
/** A steady tone: one height in every column (its level never changes). */
function limitSteadyTape(p: SkPathT, x0: number, x1: number, a: number, A: number, mid: number): void {
  'worklet';
  const cols = Math.max(2, Math.floor(x1 - x0));
  const cw = (x1 - x0) / cols;
  const y = A * limitLevelFrac(a);
  if (y < 0.4) return;
  for (let c = 0; c < cols; c++) {
    const x = x0 + (c + 0.5) * cw;
    p.moveTo(x, mid - y);
    p.lineTo(x, mid + y);
  }
}

function LimitFlow({
  w,
  active,
  label,
  ceilingDb,
  releaseMs,
  signal,
  clickAnchor,
  grLive,
}: {
  w: number;
  active: boolean;
  label: string;
  ceilingDb: number;
  releaseMs: number;
  signal?: DynSignal;
  clickAnchor?: ClickAnchor;
  /** The drawing writes the GR at LIMIT here, in time with the sound, for the
   *  GR meter beside the display. */
  grLive?: SharedValue<number>;
}) {
  const ts = useStageTextScale();
  // The Compression display's layout, constant for constant: tall where the
  // glass has the room (the M glass), compact on a short phone's S glass, and
  // a taller glass (a tablet, a desktop window) is filled.
  const glassH = useContext(StageGlassUnitsH);
  const tall = glassH >= COMP_FLOW_TALL_H - 1;
  const fillH = tall ? Math.max(COMP_FLOW_TALL_H, Math.floor(glassH)) : COMP_FLOW_H;
  const hw = tall ? Math.round((fillH - COMP_GR_GAP) * (COMP_WAVE_TALL_H / (COMP_WAVE_TALL_H + COMP_GR_TALL_H))) : COMP_WAVE_H;
  const grH = tall ? fillH - COMP_GR_GAP - hw : COMP_GR_H;
  const plotH = tall ? grH - (COMP_GR_TALL_H - COMP_GR_PLOT_TALL_H) : COMP_GR_PLOT_H;
  const stageX = w * STAGE_FRAC;
  const clock = usePhaseClock(active, 1);
  const ceilG = useGlide(ceilingDb);
  const rlsG = useGlide(releaseMs);
  /** 3 the SOUND EVENT · 0 the CLICK · 1 a steady tone · 2 PINK NOISE. */
  const sigKind = signal?.kind === 'burst' ? 3 : signal?.kind === 'hits' ? 0 : signal?.kind === 'steady' ? 1 : 2;
  const event = sigKind === 3;
  const click = sigKind === 0;
  const steady = sigKind === 1;
  const periodMs = signal?.kind === 'hits' ? Math.max(100, signal.periodMs) : LIMIT_EVENT_PERIOD_MS;
  // The CLICK and the paced SOUND EVENT (FxLabScreen) keep time with the sound.
  const grid = useHitGrid(clock, periodMs, event || click ? clickAnchor : undefined);

  const inX0 = 6;
  const inX1 = stageX - 16;
  const outX0 = stageX + 10;
  const outX1 = w - 6;
  /** The waves' own line, between the top row and the bottom row. */
  const mid = (COMP_TOP_ROW + hw - COMP_BOT_ROW) / 2;
  /** Their half-height: the box edge (limitLevelFrac = 1). */
  const A = (hw - COMP_TOP_ROW - COMP_BOT_ROW) / 2;
  const inLen = inX1 - inX0;
  const outLen = outX1 - outX0;
  /** The time OUT shows, and with it the scale of the whole path. */
  const winMs = event ? LIMIT_SPAN_MS : click ? COMP_GR_BEATS * periodMs : LIMIT_NOISE_SPAN_MS;
  const msPerPx = winMs / Math.max(1, outLen);
  /** px per ms of the sound event. */
  const sPx = outLen / LIMIT_SPAN_MS;
  /** The picture travels in real time, so the next event follows one period
   *  behind (limitEventGrProfile `periodMs`). */
  const tapeMs = LIMIT_EVENT_PERIOD_MS;
  /** THE CLICK, HEARD AT LIMIT (owner 2026-12-30): the tape's clock runs ahead by
   *  the time IN takes to cross, so a click is at LIMIT the moment it sounds. */
  const leadMs = click ? inLen * msPerPx : 0;
  const divMs = compBurstDivMs(winMs);
  const gx0 = outX0;
  const gx1 = outX1;
  const outCols = Math.max(2, Math.floor(outLen));
  const pxPerDb = plotH / LIMIT_GR_MAX_DB;

  /** The limiter's GR on the SOUND EVENT, ms by ms (worked out again only
   *  while a setting glides). */
  const evProf = useDerivedValue(() => (event ? limitEventGrProfile(ceilG.value, rlsG.value, tapeMs) : [0]), [event, ceilG, rlsG, tapeMs]);
  /** …on the CLICK, one beat of it (the click's peak on OUT rides at its end). */
  const clickProf = useDerivedValue(() => (click ? limitClickGrProfile(ceilG.value, rlsG.value, periodMs) : [0, 0]), [click, ceilG, rlsG, periodMs]);
  /** …on the NOISE: the GR in each column under OUT, oldest first, walked
   *  forward to the sound that is leaving LIMIT right now. */
  const noiseRun = useDerivedValue(() => {
    if (sigKind !== 2) return [0];
    const now = hitNowMs(clock.value, grid.value) + leadMs;
    return limitNoiseGrRun(ceilG.value, rlsG.value, now - inLen * msPerPx, outCols, (outLen / outCols) * msPerPx);
  }, [sigKind, clock, grid, ceilG, rlsG, inLen, msPerPx, outCols, outLen]);

  /** IN: the sound as it arrives. */
  const inPath = useDerivedValue(() => {
    const p = Skia.Path.Make();
    const now = hitNowMs(clock.value, grid.value) + leadMs;
    if (event) {
      const u = ((now % LIMIT_EVENT_PERIOD_MS) + LIMIT_EVENT_PERIOD_MS) % LIMIT_EVENT_PERIOD_MS;
      limitEventTape(p, inX0, inX1, 0, limitTripFront(u, inLen, sPx), sPx, A, mid, null);
    } else if (click) {
      limitClickTape(p, inX0, inX1, 0, now, msPerPx, PING_PEAK, periodMs, A, mid);
    } else if (steady) {
      limitSteadyTape(p, inX0, inX1, LIMIT_PEAK_LIN, A, mid);
    } else {
      limitNoiseTape(p, inX0, inX1, 0, now, msPerPx, A, mid, null);
    }
    return p;
  }, [clock, grid, event, click, steady, inX0, inX1, inLen, leadMs, sPx, msPerPx, periodMs, A, mid]);

  /** OUT: the same sound after the limiter. */
  const outPath = useDerivedValue(() => {
    const p = Skia.Path.Make();
    const now = hitNowMs(clock.value, grid.value) + leadMs;
    if (event) {
      const u = ((now % LIMIT_EVENT_PERIOD_MS) + LIMIT_EVENT_PERIOD_MS) % LIMIT_EVENT_PERIOD_MS;
      limitEventTape(p, outX0, outX1, inLen, limitTripFront(u, inLen, sPx), sPx, A, mid, evProf.value);
    } else if (click) {
      limitClickTape(p, outX0, outX1, inLen, now, msPerPx, limitClickOutPeak(clickProf.value), periodMs, A, mid);
    } else if (steady) {
      limitSteadyTape(p, outX0, outX1, LIMIT_PEAK_LIN * Math.pow(10, -limitSteadyGrDb(ceilG.value) / 20), A, mid);
    } else {
      limitNoiseTape(p, outX0, outX1, inLen, now, msPerPx, A, mid, noiseRun.value);
    }
    return p;
  }, [clock, grid, event, click, steady, outX0, outX1, inLen, leadMs, sPx, msPerPx, periodMs, A, mid, evProf, clickProf, noiseRun, ceilG]);

  /** The dashed CEILING line: ONE line across IN and OUT, at one level. */
  const guidePath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const yOff = A * limitLevelFrac(Math.pow(10, ceilG.value / 20));
    p.moveTo(inX0, mid - yOff);
    p.lineTo(outX1, mid - yOff);
    p.moveTo(inX0, mid + yOff);
    p.lineTo(outX1, mid + yOff);
    return p.build();
  }, [ceilG, inX0, outX1, mid, A]);

  /** The wave box's faint time divisions, as the GR graph's. */
  const zoomGrid = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (const [x0, x1] of [[inX0, inX1], [outX0, outX1]]) {
      for (let x = x0; x <= x1 + 0.5; x += divMs / msPerPx) {
        p.moveTo(x, COMP_TOP_ROW);
        p.lineTo(x, hw - COMP_BOT_ROW);
      }
    }
    return p.build();
  }, [msPerPx, divMs, inX0, inX1, outX0, outX1, hw]);

  // ── the GR graph: under OUT, moving with the sound above it ──
  const grPath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const now = hitNowMs(clock.value, grid.value) + leadMs;
    const cw = (gx1 - gx0) / outCols;
    const colMs = cw * msPerPx;
    p.moveTo(gx0, COMP_GR_Y0);
    if (event) {
      const prof = evProf.value;
      const u = ((now % LIMIT_EVENT_PERIOD_MS) + LIMIT_EVENT_PERIOD_MS) % LIMIT_EVENT_PERIOD_MS;
      const front = limitTripFront(u, inLen, sPx);
      for (let c = 0; c < outCols; c++) {
        // The event's time in this column; the GR at its deepest there.
        const b0 = (front - (inLen + (c + 1) * cw)) / sPx;
        const d = limitGrMax(prof, prof.length, b0, b0 + colMs);
        p.lineTo(gx0 + (c + 0.5) * cw, COMP_GR_Y0 + (d > LIMIT_GR_MAX_DB ? LIMIT_GR_MAX_DB : d) * pxPerDb);
      }
    } else if (click) {
      const prof = clickProf.value;
      const n = prof.length - 1;
      for (let c = 0; c < outCols; c++) {
        const t0 = now - (inLen + (c + 1) * cw) * msPerPx;
        const tt = (((t0 % periodMs) + periodMs) % periodMs) * (n / periodMs);
        const d = limitGrMax(prof, n, tt, tt + colMs);
        p.lineTo(gx0 + (c + 0.5) * cw, COMP_GR_Y0 + (d > LIMIT_GR_MAX_DB ? LIMIT_GR_MAX_DB : d) * pxPerDb);
      }
    } else if (steady) {
      const d = limitSteadyGrDb(ceilG.value);
      p.lineTo(gx0, COMP_GR_Y0 + d * pxPerDb);
      p.lineTo(gx1, COMP_GR_Y0 + d * pxPerDb);
    } else {
      const run = noiseRun.value;
      for (let c = 0; c < outCols; c++) {
        const i = run.length - 1 - c;
        const d = i >= 0 ? run[i] : 0;
        p.lineTo(gx0 + (c + 0.5) * cw, COMP_GR_Y0 + (d > LIMIT_GR_MAX_DB ? LIMIT_GR_MAX_DB : d) * pxPerDb);
      }
    }
    p.lineTo(gx1, COMP_GR_Y0);
    p.close();
    return p.build();
  }, [clock, grid, event, click, steady, evProf, clickProf, noiseRun, ceilG, gx0, gx1, outCols, msPerPx, sPx, inLen, leadMs, periodMs, pxPerDb]);

  /** THE GR AT LIMIT, NOW, for the GR meter beside the display: the GR on the
   *  sound that is crossing from LIMIT into OUT right now. At rest it is
   *  0 dB; it deepens when a sound over the ceiling gets here. */
  const grAtLimit = useDerivedValue(() => {
    const now = hitNowMs(clock.value, grid.value) + leadMs;
    if (event) {
      const u = ((now % LIMIT_EVENT_PERIOD_MS) + LIMIT_EVENT_PERIOD_MS) % LIMIT_EVENT_PERIOD_MS;
      return limitGrAt(evProf.value, (limitTripFront(u, inLen, sPx) - inLen) / sPx);
    }
    if (click) {
      const prof = clickProf.value;
      const n = prof.length - 1;
      const t = now - inLen * msPerPx;
      const i = Math.floor((((t % periodMs) + periodMs) % periodMs) * (n / periodMs));
      return prof[i >= n ? n - 1 : i];
    }
    if (steady) return limitSteadyGrDb(ceilG.value);
    const run = noiseRun.value;
    return run[run.length - 1];
  }, [clock, grid, event, click, steady, evProf, clickProf, noiseRun, ceilG, leadMs, sPx, inLen, msPerPx, periodMs]);
  useAnimatedReaction(
    () => grAtLimit.value,
    (v) => {
      if (grLive) grLive.value = v;
    },
    [grLive],
  );

  /** The GR graph's grid: a line every 10 dB, a division every divMs. */
  const grGrid = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (let db = 10; db <= LIMIT_GR_MAX_DB; db += 10) {
      p.moveTo(gx0, COMP_GR_Y0 + db * pxPerDb);
      p.lineTo(gx1, COMP_GR_Y0 + db * pxPerDb);
    }
    for (let x = gx0; x <= gx1 + 0.5; x += divMs / msPerPx) {
      p.moveTo(x, COMP_GR_Y0);
      p.lineTo(x, COMP_GR_Y0 + plotH);
    }
    return p.build();
  }, [gx0, gx1, pxPerDb, msPerPx, divMs, plotH]);

  /** The GR graph's readout, the same number as the GR readout above the
   *  display and the GR meter's MODEL (limiterConfig grModel): the most the
   *  sound is turned down. */
  const grPeakDb = useMemo(
    () =>
      event
        ? limitEventGrPeakDb(ceilingDb, releaseMs)
        : click
          ? limitClickGrPeakDb(ceilingDb, releaseMs, periodMs)
          : steady
            ? limitSteadyGrDb(ceilingDb)
            : limitNoiseGrPeakDb(ceilingDb, releaseMs),
    [event, click, steady, ceilingDb, releaseMs, periodMs],
  );
  /** The LIMIT stage never flashes (owner 2026-12-02, Compression). */
  const glow = useSharedValue(0);
  const grReadout = `GR PEAK ${grPeakDb.toFixed(1)} dB`;
  const grSpan = `${(winMs / 1000).toFixed(1)} s`;

  // The walk lights the limiter's parts by name, so the spots stay right at
  // every size (rule 41).
  const waveRef = useRef<View>(null);
  const inRef = useRef<View>(null);
  const outRef = useRef<View>(null);
  const grRef = useRef<View>(null);
  useGuideRegion('limit.wave', waveRef);
  useGuideRegion('limit.in', inRef);
  useGuideRegion('limit.out', outRef);
  useGuideRegion('limit.gr', grRef);
  const ceilText = `CEILING −${Math.abs(Math.round(ceilingDb))} dB`;
  const note = event ? '0.8 s SOUND EVENT' : click ? `5 ms CLICK · ${Math.round(60000 / periodMs)} BPM` : steady ? 'STEADY TONE' : 'PINK NOISE';

  const gut = gx0 - 6;
  const lbl = (left: number, top: number, width: number, align: 'left' | 'right' | 'center') => ({
    left: left * ts, top: top * ts, width: width * ts, textAlign: align, fontSize: 9 * ts,
  });
  const grFloorY = COMP_GR_Y0 + plotH;
  return (
    <View>
      <View ref={waveRef} collapsable={false}>
        <FlowScene
          w={w}
          h={hw}
          label={label}
          glow={glow}
          zeroY={mid}
          overlay={
            <>
              {/* The one line on the wave box is named on it (rule 39), in the
                  top row beside the IN chip, on a dark chip. */}
              <View style={[flowStyles.keyRow, flowStyles.noteChip, { left: 44 * ts, top: 7 * ts, maxWidth: Math.max(0, inX1 - 42) * ts, gap: 3 * ts, paddingHorizontal: 2 * ts, borderRadius: 3 * ts }]}>
                <LineSample ts={ts} color={THR_LINE} dash={4} gap={3} />
                <Text style={[flowStyles.keyTxt, { fontSize: 9 * ts, color: THR_LINE }]} {...fitValue(9 * ts)}>
                  {ceilText}
                </Text>
              </View>
              {/* The box's scale is named on it (rule 39): height is level in dB. */}
              <Text style={[flowStyles.note, flowStyles.noteChip, { fontSize: 9 * ts, right: (w - outX1 + 2) * ts, bottom: 2 * ts, color: DIM, paddingHorizontal: 2 * ts, borderRadius: 3 * ts }]} {...fitValue(9 * ts)}>
                HEIGHT = LEVEL IN dB
              </Text>
              <Text style={[flowStyles.note, flowStyles.noteChip, { fontSize: 10 * ts, left: 6 * ts, bottom: 2 * ts, color: DIM, paddingHorizontal: 2 * ts, borderRadius: 3 * ts }]} {...fitValue(10 * ts)}>
                {note}
              </Text>
            </>
          }
        >
          <Path path={zoomGrid} color={FRAME} style="stroke" strokeWidth={1} opacity={0.9} />
          <Path path={guidePath} color={THR_LINE} style="stroke" strokeWidth={1}>
            <DashPathEffect intervals={[4, 3]} />
          </Path>
          {/* LEVEL IN THE LEVEL COLORS (rule 43): IN and OUT are colored by
              their height, blue at the center line to red at the box edge. */}
          <Path path={inPath} style="stroke" strokeWidth={2} opacity={0.9}>
            <WaveMidiGradient h={hw} y0={mid - A} y1={mid + A} />
          </Path>
          <FlowGlow path={outPath} width={2} gradH={hw} gradY={[mid - A, mid + A]} />
        </FlowScene>
        <View ref={inRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: (stageX - 8) * ts, height: hw * ts }} />
        <View ref={outRef} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: (stageX + 8) * ts, top: 0, width: (w - stageX - 8) * ts, height: hw * ts }} />
      </View>
      <View ref={grRef} collapsable={false} style={{ width: w * ts, height: grH * ts, marginTop: COMP_GR_GAP * ts }}>
        <Canvas style={{ position: 'absolute', width: w * ts, height: grH * ts }}>
          <Group transform={[{ scale: ts }]}>
            <RoundedRect x={0} y={0} width={w} height={grH} r={6} color={BG} />
            <Path path={grGrid} color={FRAME} style="stroke" strokeWidth={1} />
            {/* The 0 dB line in the sound's own peak color (rule 53). */}
            <SkLine p1={{ x: gx0, y: COMP_GR_Y0 }} p2={{ x: gx1, y: COMP_GR_Y0 }} color={LIMIT_GR_ZERO_COLOR} strokeWidth={1} opacity={0.9} />
            {/* The GR graph in the level colors: each depth in the color of the
                level that leaves. */}
            <Path path={grPath} opacity={0.45}>
              <LinearGradient start={vec(0, COMP_GR_Y0)} end={vec(0, COMP_GR_Y0 + plotH)} colors={LIMIT_GR_STOPS.map((st) => st.color)} positions={LIMIT_GR_STOPS.map((st) => st.offset)} />
            </Path>
            <Path path={grPath} style="stroke" strokeWidth={1.3} strokeJoin="round">
              <LinearGradient start={vec(0, COMP_GR_Y0)} end={vec(0, COMP_GR_Y0 + plotH)} colors={LIMIT_GR_STOPS.map((st) => st.color)} positions={LIMIT_GR_STOPS.map((st) => st.offset)} />
            </Path>
            <RoundedRect x={0.5} y={0.5} width={w - 1} height={grH - 1} r={5.5} color={FRAME} style="stroke" strokeWidth={1} />
          </Group>
        </Canvas>
        <Text style={[flowStyles.note, { fontSize: 10 * ts, left: 6 * ts, top: 1 * ts, color: AMBER }]}>GR (GAIN REDUCTION)</Text>
        <Text {...fitValue(10 * ts)} style={[flowStyles.tag, { fontSize: 10 * ts, letterSpacing: 0.5 * ts, left: 6 * ts, top: 14 * ts, width: (gut - 40) * ts, color: AMBER }]}>
          {grReadout}
        </Text>
        <Text style={[flowStyles.stripDim, lbl(6, 28, gut - 40, 'left')]}>MODEL, NOT MEASURED</Text>
        <Text style={[flowStyles.stripDim, lbl(6, 40, gut - 40, 'left')]}>{`${divMs} ms / DIV`}</Text>
        {/* What the top of this graph means on a limiter, said on the graph
            (rule 62): at 0 dB nothing is turned down. */}
        <Text style={[flowStyles.stripDim, lbl(6, 52, gut - 40, 'left')]}>0 dB = UNTOUCHED</Text>
        <Text style={[flowStyles.stripTxt, lbl(gut - 34, COMP_GR_Y0 - 6, 32, 'right')]}>0 dB</Text>
        {/* Written with the minus and dB on every step (owner 2026-12-03,
            Compression): the graph shows the level being taken away. */}
        {[10, 20].map((db) => (
          <Text key={db} style={[flowStyles.stripTxt, lbl(gut - 40, COMP_GR_Y0 + db * pxPerDb - 6, 38, 'right')]}>{`−${db} dB`}</Text>
        ))}
        <Text style={[flowStyles.stripTxt, lbl(gut - 40, grFloorY - 6, 38, 'right')]}>{`−${LIMIT_GR_MAX_DB} dB`}</Text>
        <Text style={[flowStyles.stripDim, lbl(gx1 - 50, grFloorY + 1, 50, 'right')]}>{grSpan}</Text>
      </View>
    </View>
  );
}


/** The shared animated hero. `active` gates ALL per-frame work (pass screen
 *  focus); a collapsed DISPLAY section unmounts it entirely. `grDb` is the
 *  LIVE measured gain reduction (dynamics labs) — 0 elsewhere/when stopped. */
/** `clickAnchor` (third pass, 2026-11-25): the heard CLICK train from FxLabScreen,
 *  in wall-clock ms, so every drawing of it keeps step with the sound. */
export function FxAnimHero({ model, active, grDb = 0, clickAnchor, grLive }: { model: FxAnimModel; active: boolean; grDb?: number; clickAnchor?: ClickAnchor; grLive?: SharedValue<number> }) {
  const [w, setW] = useState(0);
  // FULL SCREEN: the measured width is the ZOOMED width; the flow is laid out
  // in glass units (width ÷ ts) and painted ×ts, so the whole picture — not
  // just its width — grows with the step (see FLOW_H).
  const ts = useStageTextScale();
  const glassUnitsW = w / ts;
  return (
    <View
      style={flowStyles.wrap}
      onLayout={(e) => {
        const lw = Math.round(e.nativeEvent.layout.width);
        if (lw !== w) setW(lw);
      }}
      accessible
      accessibilityLabel="Animated signal-flow model: the input wave goes into the effect stage and comes out changed by the current settings"
    >
      {glassUnitsW >= 80 ? <FlowBody model={model} w={glassUnitsW} active={active} grDb={grDb} clickAnchor={clickAnchor} grLive={grLive} /> : <View style={{ height: FLOW_H * ts }} />}
    </View>
  );
}

const flowStyles = StyleSheet.create({
  // GlassText: rulers, axis ticks, small names over the canvas (size × ts).
  tag: { position: 'absolute', fontFamily: fonts.oswaldMedium },
  wrap: { width: '100%' },
  // Emphasized IN / OUT signal-flow labels — large, bold, on a subtle chip.
  // Point sizes live in ioScaled() so they ride the stage text scale.
  io: {
    position: 'absolute',
    fontFamily: fonts.oswaldBold,
    color: colors.textPrimary,
    backgroundColor: 'rgba(12,12,15,.72)',
    overflow: 'hidden',
  },
  legend: { position: 'absolute', flexDirection: 'row', backgroundColor: 'rgba(12,12,15,.72)' },
  legendTxt: { fontFamily: fonts.oswaldSemiBold },
  // The overlay key (EQ curve) — green like the stage it describes.
  note: {
    position: 'absolute',
    fontFamily: fonts.oswaldMedium,
    color: STAGE_GREEN,
    opacity: 0.9,
  },
  // The EQ strip's keys sit on a dark chip so the curve can pass under them
  // (padding and radius are set inline × ts, like every point size here).
  noteChip: { backgroundColor: 'rgba(12,12,15,.78)', overflow: 'hidden' },
  // The labeled EQ strip's words (owner 2026-12-01): bright for the scale and
  // the Hz row, dim for the region names under it.
  stripTxt: { position: 'absolute', fontFamily: fonts.oswaldSemiBold, color: colors.textPrimary },
  stripDim: { position: 'absolute', fontFamily: fonts.oswaldMedium, color: DIM },
  // The compressor's line keys (THRESHOLD, UNTOUCHED): a short sample of the
  // line, then its name, in the wave box's top row (sizes inline × ts).
  keyRow: { position: 'absolute', flexDirection: 'row', alignItems: 'center' },
  keyDash: { flexDirection: 'row', alignItems: 'center' },
  keyTxt: { fontFamily: fonts.oswaldMedium, flexShrink: 1 },
  // Processor name along the divider — rotated to run vertically down the bar,
  // green to match it (owner 2026-08-05). Size/spacing set inline × ts.
  stageLbl: {
    position: 'absolute',
    fontFamily: fonts.oswaldSemiBold,
    textAlign: 'center',
    color: STAGE_GREEN,
    transform: [{ rotate: '-90deg' }],
  },
});
