/**
 * Electronics Workbench Lab — the virtual two-channel oscilloscope, as a MODEL
 * of what its screen shows. Serves Lesson 6 (signal generator and
 * oscilloscope) and Lesson 7 (signal tracing).
 *
 * PURE TypeScript, zero React. Node-loadable. Deterministic. SI units inside.
 * The trace is drawn from signal.ts renderWave (the ONE waveform every display
 * uses); the numbers below are the same wave's exact values.
 *
 * MODEL (ideal, with these stated assumptions):
 *   • Screen: 10 horizontal × 8 vertical divisions; 0 V on the center line
 *     (no vertical position knob). A trace beyond ±4 divisions runs off the
 *     screen (`clippedOnScreen`): the wave itself is not clipped, only the view.
 *   • Probe attenuation: a ×10 probe divides the voltage by 10 before the scope;
 *     the scope's own PROBE setting multiplies its readout back. The screen
 *     reads  true × (scope setting ÷ probe factor):
 *       ×10 probe, scope set ×1  → reads ten times too SMALL;
 *       ×1 probe,  scope set ×10 → reads ten times too LARGE;
 *       matched                   → reads the true value.
 *     (Probe loading and probe bandwidth are not modeled.)
 *   • Coupling: DC shows the whole voltage. AC removes the DC offset. The model
 *     treats AC coupling as an ideal first-order high-pass at
 *     AC_COUPLING_CUTOFF_HZ = 10 Hz (an ILLUSTRATIVE value: a real scope's AC
 *     coupling has its own low cutoff frequency, given in its data). After the
 *     switch to AC the offset decays as  offset · e^(−t/τ), τ = 1 ÷ (2π · 10 Hz)
 *     ≈ 15.9 ms (acCoupledOffsetAt); scopeView reports the SETTLED view
 *     (offset fully removed, after about 5τ ≈ 80 ms). The settled view does not
 *     shrink or tilt the wave; below 10 × the cutoff (100 Hz) a note says a real
 *     scope would show the low-frequency loss, and DC coupling avoids it.
 *   • Trigger: a level (in volts as the screen reads them) and a slope (rising
 *     or falling) on the channel being viewed. The level must lie strictly
 *     inside the displayed wave (min < level < max) or the scope has nothing
 *     to start each sweep on: `untriggered`, the picture would roll.
 *   • Reference clip (spec §3): a bench scope's probe reference clip is joined
 *     to wall-power ground through the scope's power cord. The clip is allowed
 *     ONLY on the circuit's marked reference point; anywhere else the view is
 *     refused (`clip_not_on_reference`). Technicians use a differential probe
 *     for other measurements; the model never suggests floating a scope.
 *
 * RANGES: TIME / DIV 1 µs to 1 s and VOLTS / DIV 1 mV to 10 V, in 1-2-5 steps
 *   (TIME_DIV_STEPS_S, VOLTS_DIV_STEPS_V; any value inside the range is
 *   accepted); trigger level −100 V to +100 V (screen volts); signal ranges as
 *   signal.ts.
 *
 * FORMULAS: factor = setting ÷ probe; displayed = factor · (v − removedOffset);
 *   divisions tall = displayed peak-to-peak ÷ VOLTS/DIV;
 *   cycles on screen = 10 · TIME/DIV · f;  divisions per cycle = period ÷ TIME/DIV;
 *   highest / lowest point in divisions = displayed max / min ÷ VOLTS/DIV;
 *   displayed RMS (the scope's RMS readout of what it shows, its DC part included when
 *   DC coupling shows one) = √((factor · RMS of the AC part)² + displayed offset²);
 *   phase of B relative to A (two sines, same f) = φB − φA, wrapped to (−180°, +180°].
 */
import { isFiniteNumber, tidy } from '../../grounding/engine/num.ts';
import { fmtVolts } from './fmt.ts';
import { checkRange, checkSignal, refuse, renderWave, waveStats } from './signal.ts';
import type { Refusal, SignalParams } from './signal.ts';

export type Coupling = 'dc' | 'ac';
export const COUPLINGS: readonly Coupling[] = ['dc', 'ac'];
/** Probe and scope-setting factor ids (shown as ×1 / ×10). */
export type ProbeFactor = 'x1' | 'x10';
export const PROBE_FACTORS: readonly ProbeFactor[] = ['x1', 'x10'];
export const PROBE_LABEL: Readonly<Record<ProbeFactor, string>> = { x1: '×1', x10: '×10' };
const FACTOR: Readonly<Record<ProbeFactor, number>> = { x1: 1, x10: 10 };
export type Slope = 'rising' | 'falling';
export const SLOPES: readonly Slope[] = ['rising', 'falling'];

export const DIVS_X = 10;
export const DIVS_Y = 8;

function oneTwoFive(from: number, to: number): number[] {
  const out: number[] = [];
  for (let e = -9; e <= 3; e++) {
    for (const m of [1, 2, 5]) {
      const v = tidy(m * 10 ** e);
      if (v >= from * (1 - 1e-12) && v <= to * (1 + 1e-12)) out.push(v);
    }
  }
  return out;
}

/** TIME / DIV steps, seconds per division: 1 µs … 1 s. */
export const TIME_DIV_STEPS_S: readonly number[] = oneTwoFive(1e-6, 1);
/** VOLTS / DIV steps, volts per division: 1 mV … 10 V. */
export const VOLTS_DIV_STEPS_V: readonly number[] = oneTwoFive(1e-3, 10);
/** Suggested trigger-level key positions (screen volts). */
export const TRIGGER_LEVEL_STEPS_V: readonly number[] = [-5, -2, -1, -0.5, 0, 0.5, 1, 2, 3, 5];
export const TRIGGER_LEVEL_RANGE = { min: -100, max: 100 } as const;

/** The model's AC-coupling low cutoff (illustrative) and its settling. */
export const AC_COUPLING_CUTOFF_HZ = 10;
export const AC_SETTLE_TAU_S = 1 / (2 * Math.PI * AC_COUPLING_CUTOFF_HZ);
export const AC_SETTLE_SECONDS = tidy(5 * AC_SETTLE_TAU_S);

export type ScopeChannelSettings = {
  /** VOLTS / DIV, as the screen reads (volts per division) */
  voltsPerDiv: number;
  coupling: Coupling;
  /** the probe on the lead */
  probe: ProbeFactor;
  /** the scope's own PROBE setting (SCOPE SET) */
  scopeSet: ProbeFactor;
};

export type ScopeSettings = {
  /** TIME / DIV, seconds per division */
  timePerDiv: number;
  channel: ScopeChannelSettings;
  trigger: { level: number; slope: Slope };
  /** where the reference clip is attached (a point id), or null if not attached */
  clipAt: string | null;
  /** the circuit's marked reference point id */
  referencePoint: string;
};

export const CLIP_NOT_ON_REFERENCE_MESSAGE =
  "The scope's reference clip is joined to wall-power ground through the scope's power cord. " +
  'Clipping it to any point other than the marked reference point would join that point to ground and short it out. ' +
  'Move CLIP to the marked reference point. To look between two points when neither one is the reference, ' +
  'technicians use a differential probe (a probe made to measure between two points).';

/** The reference-clip rule on its own (spec §3). */
export function checkClip(clipAt: string | null, referencePoint: string): Refusal | null {
  if (clipAt === null || clipAt === undefined || clipAt === '') {
    return refuse(
      'clip_not_connected',
      "The scope's reference clip is not connected, so the scope has no reference point to measure from. Put CLIP on the marked reference point.",
    );
  }
  if (clipAt !== referencePoint) return refuse('clip_not_on_reference', CLIP_NOT_ON_REFERENCE_MESSAGE);
  return null;
}

function checkSettings(s: ScopeSettings): Refusal | null {
  if (!s || typeof s !== 'object' || !s.channel || !s.trigger) return refuse('not_a_number', 'Set the scope before reading it.');
  const c = s.channel;
  return (
    checkRange(s.timePerDiv, 1e-6, 1, 'time_div_out_of_range', 'TIME / DIV runs from 1 µs to 1 s per division on this scope.') ??
    checkRange(c.voltsPerDiv, 1e-3, 10, 'volts_div_out_of_range', 'VOLTS / DIV runs from 1 mV to 10 V per division on this scope.') ??
    (c.coupling === 'dc' || c.coupling === 'ac' ? null : refuse('unknown_coupling', 'Pick DC or AC for COUPLING.')) ??
    (c.probe in FACTOR && c.scopeSet in FACTOR ? null : refuse('unknown_probe', 'Pick ×1 or ×10 for PROBE and for SCOPE SET.')) ??
    checkRange(s.trigger.level, TRIGGER_LEVEL_RANGE.min, TRIGGER_LEVEL_RANGE.max, 'trigger_out_of_range', 'The trigger level runs from −100 V to +100 V on this scope.') ??
    (s.trigger.slope === 'rising' || s.trigger.slope === 'falling' ? null : refuse('unknown_slope', 'Pick RISING or FALLING for the trigger slope.'))
  );
}

export type ReadingError = 'none' | 'reads_ten_times_small' | 'reads_ten_times_large';

export type ScopeView = {
  ok: true;
  /** scope setting ÷ probe factor (1 when matched) */
  factor: number;
  probeMatched: boolean;
  readingError: ReadingError;
  /** learner words when PROBE and SCOPE SET disagree, else null */
  probeMessage: string | null;
  /** the voltage really at the probe tip */
  truePeakToPeak: number;
  trueOffset: number;
  /** as the screen reads them */
  displayedPeakToPeak: number;
  displayedPeak: number;
  displayedOffset: number;
  displayedMax: number;
  displayedMin: number;
  /** the RMS readout of the displayed trace (its DC part included when it shows one) */
  displayedRms: number;
  divisionsTall: number;
  /** how many divisions across one cycle spans */
  divisionsPerCycle: number;
  /** where the trace's highest and lowest points sit, in divisions above the screen's center (not clamped) */
  maxDivisions: number;
  minDivisions: number;
  /** where the center line of the wave sits, in divisions above the screen's center */
  offsetDivisions: number;
  screenSeconds: number;
  periodSeconds: number;
  cyclesOnScreen: number;
  clippedOnScreen: boolean;
  clipMessage: string | null;
  triggered: boolean;
  triggerStatus: 'triggered' | 'untriggered';
  triggerMessage: string | null;
  /** first trigger crossing after t = 0 (seconds), null when untriggered */
  triggerTime: number | null;
  coupling: Coupling;
  /** the DC offset (true volts) the AC coupling removed; 0 with DC coupling */
  acOffsetRemoved: number;
  acLowCutoffHz: number;
  acSettleSeconds: number;
  /** learner note when AC coupling is used below 100 Hz, else null */
  acLowFrequencyNote: string | null;
};

const frac = (x: number): number => x - Math.floor(x);

/** First time in [0, T) the displayed wave crosses `shapeLevel` (−1…1 of the
 *  wave's own shape) in the given slope. */
function crossingTime(sig: SignalParams, shapeLevel: number, slope: Slope): number {
  let u: number;
  if (sig.wave === 'sine') {
    const a = Math.asin(shapeLevel) / (2 * Math.PI);
    u = slope === 'rising' ? a : 0.5 - a;
  } else if (sig.wave === 'square') {
    u = slope === 'rising' ? 0 : 0.5;
  } else {
    u = slope === 'rising' ? shapeLevel / 4 : (2 - shapeLevel) / 4;
  }
  return frac(u - (sig.phaseDeg ?? 0) / 360) / sig.freq;
}

/** What the scope screen shows for one channel. */
export function scopeView(signal: SignalParams, settings: ScopeSettings): ScopeView | Refusal {
  const bad = checkSignal(signal) ?? checkSettings(settings) ?? checkClip(settings.clipAt, settings.referencePoint);
  if (bad) return bad;
  const st = waveStats(signal);
  if (!st.ok) return st;
  const ch = settings.channel;
  const factor = FACTOR[ch.scopeSet] / FACTOR[ch.probe];
  const readingError: ReadingError = factor === 1 ? 'none' : factor < 1 ? 'reads_ten_times_small' : 'reads_ten_times_large';
  const probeMessage =
    readingError === 'reads_ten_times_small'
      ? 'PROBE is ×10 but SCOPE SET is ×1. The ×10 probe divides the voltage by ten and the scope does not multiply it back, so every voltage on the screen is ten times too small. The time and frequency readings stay true. Set SCOPE SET to ×10.'
      : readingError === 'reads_ten_times_large'
        ? 'PROBE is ×1 but SCOPE SET is ×10. The scope multiplies by ten a voltage the probe never divided, so every voltage on the screen is ten times too large. The time and frequency readings stay true. Set SCOPE SET to ×1.'
        : null;
  const removed = ch.coupling === 'ac' ? signal.offset : 0;
  const shownOffset = factor * (signal.offset - removed);
  const shownPeak = factor * signal.peak;
  const dMax = shownOffset + shownPeak;
  const dMin = shownOffset - shownPeak;
  const vdiv = ch.voltsPerDiv;
  const edge = (DIVS_Y / 2) * vdiv * (1 + 1e-9);
  const clipped = dMax > edge || dMin < -edge;
  const T = 1 / signal.freq;
  const level = settings.trigger.level;
  const triggered = shownPeak > 0 && dMin < level && level < dMax;
  const triggerTime = triggered ? crossingTime(signal, (level - shownOffset) / shownPeak, settings.trigger.slope) : null;
  return {
    ok: true,
    factor,
    probeMatched: factor === 1,
    readingError,
    probeMessage,
    truePeakToPeak: st.peakToPeak,
    trueOffset: st.average,
    displayedPeakToPeak: tidy(2 * shownPeak),
    displayedPeak: tidy(shownPeak),
    displayedOffset: tidy(shownOffset),
    displayedMax: tidy(dMax),
    displayedMin: tidy(dMin),
    displayedRms: tidy(Math.sqrt((factor * st.rmsAc) ** 2 + shownOffset ** 2)),
    divisionsTall: tidy((2 * shownPeak) / vdiv),
    divisionsPerCycle: tidy(T / settings.timePerDiv),
    maxDivisions: tidy(dMax / vdiv),
    minDivisions: tidy(dMin / vdiv),
    offsetDivisions: tidy(shownOffset / vdiv),
    screenSeconds: tidy(DIVS_X * settings.timePerDiv),
    periodSeconds: tidy(T),
    cyclesOnScreen: tidy(DIVS_X * settings.timePerDiv * signal.freq),
    clippedOnScreen: clipped,
    clipMessage: clipped
      ? `The wave runs from ${fmtVolts(dMin)} to ${fmtVolts(dMax)}, but the screen shows only ${fmtVolts(-(DIVS_Y / 2) * vdiv)} to ${fmtVolts((DIVS_Y / 2) * vdiv)} at this VOLTS / DIV, so the top or bottom of the trace is off the screen. Pick a larger VOLTS / DIV.`
      : null,
    triggered,
    triggerStatus: triggered ? 'triggered' : 'untriggered',
    triggerMessage: triggered
      ? null
      : shownPeak > 0
        ? `The trigger level, ${fmtVolts(level)}, is outside the wave, which runs from ${fmtVolts(dMin)} to ${fmtVolts(dMax)} on the screen. The scope has nothing to start each sweep on, so the picture would roll across the screen. Move the trigger level inside the wave.`
        : 'The signal is a flat line, so it never crosses the trigger level. The scope has nothing to start each sweep on, so the picture would roll across the screen.',
    triggerTime: triggerTime === null ? null : tidy(triggerTime),
    coupling: ch.coupling,
    acOffsetRemoved: tidy(removed),
    acLowCutoffHz: AC_COUPLING_CUTOFF_HZ,
    acSettleSeconds: AC_SETTLE_SECONDS,
    acLowFrequencyNote:
      ch.coupling === 'ac' && signal.freq < 10 * AC_COUPLING_CUTOFF_HZ
        ? 'AC coupling blocks the DC part with a filter that also weakens very low frequencies. Below about 100 Hz a real scope would show this wave a little smaller and, for a square wave, with sloped tops. DC coupling shows it without that loss.'
        : null,
  };
}

/**
 * The trace to draw, from renderWave: x in divisions (0 … 10), y in divisions
 * above the screen's center (NOT clamped: values beyond ±4 are off the screen).
 * Starts at the trigger crossing when triggered; when untriggered it starts at
 * t = 0 and `rolling` is true (the page moves it each frame).
 */
export function scopeTrace(
  signal: SignalParams,
  settings: ScopeSettings,
  n: number,
): { ok: true; xDiv: Float64Array; yDiv: Float64Array; startTime: number; rolling: boolean } | Refusal {
  const v = scopeView(signal, settings);
  if (!v.ok) return v;
  const t0 = v.triggerTime ?? 0;
  const r = renderWave(signal, t0, t0 + DIVS_X * settings.timePerDiv, n);
  if (!r.ok) return r;
  const xDiv = new Float64Array(n);
  const yDiv = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    xDiv[i] = (i * DIVS_X) / n;
    yDiv[i] = (v.factor * (r.samples[i] - v.acOffsetRemoved)) / settings.channel.voltsPerDiv;
  }
  return { ok: true, xDiv, yDiv, startTime: t0, rolling: !v.triggered };
}

/** The offset still showing (true volts) `t` seconds after switching to AC coupling. */
export function acCoupledOffsetAt(offset: number, t: number): { ok: true; volts: number; settled: boolean } | Refusal {
  const bad =
    checkRange(offset, -5, 5, 'offset_out_of_range', 'This virtual generator adds an offset from −5 V to +5 V.') ??
    checkRange(t, 0, 60, 'time_out_of_range', 'Pick a time from 0 s to 60 s after the switch.');
  if (bad) return bad;
  return { ok: true, volts: tidy(offset * Math.exp(-t / AC_SETTLE_TAU_S)), settled: t >= AC_SETTLE_SECONDS };
}

export type PhaseRelation = 'in_phase' | 'b_leads' | 'b_lags' | 'opposite';

/** Phase of B relative to A for two sines of the same frequency (+ = B leads). */
export function phaseBetween(
  a: SignalParams,
  b: SignalParams,
): { ok: true; degrees: number; timeShiftSeconds: number; relation: PhaseRelation } | Refusal {
  const bad = checkSignal(a) ?? checkSignal(b);
  if (bad) return bad;
  if (a.wave !== 'sine' || b.wave !== 'sine') {
    return refuse('not_sine', 'Phase in degrees is compared here between two sine waves. Set WAVE to SINE on both signals.');
  }
  if (Math.abs(a.freq - b.freq) > 1e-9 * Math.max(a.freq, b.freq)) {
    return refuse(
      'not_same_frequency',
      'Two waves at different frequencies drift past each other, so they have no single phase difference. Set both to the same frequency.',
    );
  }
  let d = (b.phaseDeg ?? 0) - (a.phaseDeg ?? 0);
  d = d - 360 * Math.floor(d / 360); // 0 … 360
  if (d > 180) d -= 360; // (−180, 180]
  if (!isFiniteNumber(d)) return refuse('not_a_number', 'The calculation could not be completed for these values.');
  const deg = tidy(d);
  const relation: PhaseRelation = deg === 0 ? 'in_phase' : deg === 180 ? 'opposite' : deg > 0 ? 'b_leads' : 'b_lags';
  return { ok: true, degrees: deg, timeShiftSeconds: tidy(deg / 360 / a.freq), relation };
}
