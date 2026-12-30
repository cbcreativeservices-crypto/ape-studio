/**
 * FrequencyCounterScreen — Frequency Counter & Tuner (user request 2026-07-18;
 * merged with the Tuner per the spec of record 2026-07-23 — the counter and
 * tuner share ~90% of one frequency-estimation engine). Four modes:
 *   Sound       — LIVE: mic estimate of a steady tone's frequency from the
 *                 native engine's YIN pitch frames (Hz · period · BPM ·
 *                 confidence · level · stability), with SAVE to the library.
 *   Light Pulse — camera estimate of a flicker rate (needs the camera path +
 *                 per-device testing; shipped later per the recommendation)
 *   Tap         — tap along with a repeating event; frequency/tempo computed
 *                 purely from tap TIMING, so it needs no mic/camera/DSP and is
 *                 LIVE (built first, as recommended).
 *   Tuner       — LIVE: musical interpretation of the SAME pitch frames —
 *                 note, octave, cents vs a selectable A4 reference, with a
 *                 ±50¢ needle and a green in-tune zone at ±1¢ (see the
 *                 `tunerInTune` test below — the header used to say ±5¢,
 *                 which matched nothing in this file). ⚠️ The Center-Lock
 *                 Tuner confirms at ±2¢ (`centerLock.ts` IN_TUNE_CENTS) and
 *                 the MultiMeter at ±5¢ — three windows, owner to rule.
 *
 * Integrity (tools spec §1.7): Sound and Tuner render ONLY from real engine
 * pitch frames while capture runs — below the confidence/voiced gate the
 * readout dims to the last-good value with an age hint (never presented as
 * live), then falls to dashes. Light Pulse keeps an honest "engine in
 * development" card. Tap shows REAL values derived from the user's own taps.
 *
 * Results (Tap): frequency (Hz), events/sec, period (ms), BPM, stability, and
 * the min/max readings, with Reset + Hold controls.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { BackHandler, PermissionsAndroid, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useIsFocused } from '@react-navigation/native';
import * as Crypto from 'expo-crypto';
import { centsSnap, SkinnedTunerVu, TuneChevrons, VuTunerFullScreen } from './SkinnedTunerVu';
import { GlassButton } from '../../components/GlassButton';
import * as Haptics from 'expo-haptics';
import { hapticsEnabled } from '../../features/settings/store';
import { closeCenterLock, closeVuTuner, openCenterLock, openVuTuner, publishTunerFrame, setTunerFloor, useCenterLockOpen, useTunerLowNote, useVuTunerOpen } from '../../features/tools/tuner/tunerFrameStore';
import { useSteadyTuner } from '../../features/tools/tuner/useSteadyTuner';
import { pitchFloorFor, stepDigits, type DigitsState } from '../../features/tools/tuner/centerLock';
import { CenterLockTuner } from './CenterLockTuner';
import { ColorWheelButton } from '../../components/ColorWheelButton';
import { TunerDiagram } from '../../components/ColorTargetDiagrams';
import { useToolColorPref } from '../../features/tools/waveColorPref';
import { LockedButton, MembershipRequiredNote, MEMBERSHIP_REQUIRED, ToolGatePending, useFullScreenGate, useSaveGate, useToolsLocked } from './ToolLockUi';
import { useToolUsage } from '../../features/tools/telemetry';
import { frameIsLive, useDspEngine, useToolAutoStart } from '../../features/tools/engine/useDspEngine';
import { ApeDsp } from '../../../modules/ape-dsp';
import { saveMeasurement } from '../../features/tools/measure/measurementStore';
import { useSaveLatch } from '../../features/tools/measure/saveLatch';
import { evaluateQuality } from '../../features/tools/measure/quality';
import { WARNING_INFO, type WarningFlag } from '../../features/tools/measure/types';
import { colors, fonts } from '../../theme/tokens';
import { AccuracyNote } from '../../components/AccuracyNote';
import { EngineGate } from './EngineGate';
import { CAMERA_NOTE, CAMERA_NOTE_TITLE, ENGINE_NOTE } from './toolsData';
import { useToolHelp, DisplayGuideButton, readoutKey } from '../../features/lab/guidedLessons';
import { useOpticalCounter } from '../../features/tools/capture/opticalCounter';
import * as Optical from '../../../modules/ape-optical';
import { PermissionPrompt, usePermissionFlow } from '../../features/permissions/PermissionPrompt';
import type { RootStackParamList } from '../../navigation/types';
import { levelColorForDb } from '../../features/tools/levelColor';
import { readingText } from '../../theme/readingColumn';
import { restingOrientation } from '../../navigation/navOrientation';
import { notify } from '../../lib/confirm';
import { useMemberGate } from '../../features/commercial/useTier';
import { MEMBERSHIP_NOT_CONFIRMED } from '../../features/commercial/tier';
import { safeGoBack } from '../../lib/safeGoBack'; // tablets rest free — owner 2026-09-29 (Android large-screen pass)

type Props = NativeStackScreenProps<RootStackParamList, 'FrequencyCounter'>;

type Mode = 'sound' | 'light' | 'tap' | 'tuner';

/** Required disclaimer, shown on the tool (user-provided 2026-07-18). */
const DISCLAIMER =
  'Measurements are estimates based on your device’s microphone, camera, sensors, and processing ' +
  'capabilities. This tool is intended for education and general troubleshooting, not calibrated ' +
  'laboratory measurement.';

// Order on the landing (owner 2026-11-20): the purple Tuner first, above the
// green Sound counter; Light Pulse last.
const MODES: { key: Mode; name: string; blurb: string }[] = [
  // Tuner mode (merged tool, spec 2026-07-23): same engine, musical interpretation.
  { key: 'tuner', name: 'Tuner', blurb: 'Interpret a sustained note musically — note name, octave, and cents against a selectable A4 reference.' },
  { key: 'sound', name: 'Sound', blurb: 'Use the microphone to estimate the frequency of a steady sound.' },
  { key: 'tap', name: 'Tap', blurb: 'Tap along with a repeating sound, light, or event to calculate its frequency and tempo.' },
  { key: 'light', name: 'Light Pulse', blurb: 'Use the camera to estimate the repetition rate of a flashing or flickering light.' },
];

// Landing-row accent per mode (owner 2026-08-05): Sound green · Light Pulse
// amber · Tap blue · Tuner purple.
const MODE_COLOR: Record<Mode, string> = {
  sound: colors.green,
  light: colors.amber,
  tap: colors.blue,
  tuner: colors.purple,
};

// A long pause starts a fresh measurement; only the most recent taps average in.
const TAP_RESET_GAP_MS = 2500;
const MAX_TAPS = 16;

/** AVG (5 s) blanks 5 s after the last tap, but never while HOLD is on: HOLD
 *  freezes every Tap result (round 2, 2026-11-25). Returns the clear timer's
 *  delay, or null for no timer (held). After a release it is only what is left
 *  of the 5 s, so a hold never extends the average's life. */
export function tapAvgClearDelayMs(lastTapMs: number, nowMs: number, held: boolean): number | null {
  if (held) return null;
  return Math.max(0, 5000 - Math.max(0, nowMs - lastTapMs));
}

/** Is the AVG (5 s) window still live (under 5 s since the last tap)? Only then
 *  is the average recomputed: HOLD re-runs the effect and must freeze what is
 *  on screen, never bring back an average that already blanked. */
export function tapAvgWindowLive(lastTapMs: number, nowMs: number): boolean {
  return nowMs - lastTapMs < 5000;
}

type TapStats = {
  freq: number; // Hz
  periodMs: number;
  bpm: number;
  eventsPerSec: number;
  intervals: number;
  stabilityPct: number | null;
  stabilityLabel: string | null;
  minFreq: number | null;
  maxFreq: number | null;
};

function computeTapStats(taps: number[]): TapStats | null {
  if (taps.length < 2) return null;
  const intervals: number[] = [];
  for (let i = 1; i < taps.length; i++) intervals.push(taps[i] - taps[i - 1]);
  const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  if (mean <= 0) return null;
  const freq = 1000 / mean;

  // Stability + min/max need at least two intervals to be meaningful.
  let stabilityPct: number | null = null;
  let stabilityLabel: string | null = null;
  let minFreq: number | null = null;
  let maxFreq: number | null = null;
  if (intervals.length >= 2) {
    const variance = intervals.reduce((a, b) => a + (b - mean) ** 2, 0) / intervals.length;
    const cv = Math.sqrt(variance) / mean; // coefficient of variation
    stabilityPct = Math.max(0, Math.min(100, Math.round((1 - cv) * 100)));
    stabilityLabel = cv < 0.03 ? 'Very stable' : cv < 0.08 ? 'Stable' : cv < 0.15 ? 'Fair' : 'Unstable';
    // Longest interval → lowest freq; shortest → highest.
    minFreq = 1000 / Math.max(...intervals);
    maxFreq = 1000 / Math.min(...intervals);
  }

  return {
    freq,
    periodMs: mean,
    bpm: 60000 / mean,
    eventsPerSec: freq,
    intervals: intervals.length,
    stabilityPct,
    stabilityLabel,
    minFreq,
    maxFreq,
  };
}

const fmtHz = (hz: number) => (hz < 10 ? hz.toFixed(2) : hz.toFixed(1));

/** Period display: a 440 Hz tone's period is 2.27 ms, so sub-10 ms needs decimals. */
const fmtMs = (ms: number) => (ms < 10 ? ms.toFixed(2) : ms < 100 ? ms.toFixed(1) : Math.round(ms).toString());

function StatCell({
  label,
  value,
  unit,
  help,
  valueColor,
}: {
  label: string;
  value: string;
  unit?: string;
  help?: (key: string) => void;
  /** Set ONLY for cells reading a LEVEL, so the number carries the amplitude
   *  ramp (owner 2026-08-12) — blue when quiet, red when loud. */
  valueColor?: string;
}) {
  return (
    <Pressable
      style={styles.statCell}
      onLongPress={help ? () => help(readoutKey(label)) : undefined}
      delayLongPress={350}
      accessibilityRole={help ? 'button' : undefined}
      accessibilityLabel={help ? `${label} — what it shows` : label}
    >
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, valueColor ? { color: valueColor } : null]}>
        {value}
        {unit ? <Text style={styles.statUnit}> {unit}</Text> : null}
      </Text>
    </Pressable>
  );
}

function EngineInDev({ extra, camera }: { extra?: string; camera?: boolean }) {
  return (
    <View style={styles.statusCard}>
      <Text style={styles.statusTitle}>{camera ? CAMERA_NOTE_TITLE : 'MEASUREMENT ENGINE — NOT IN THIS BUILD'}</Text>
      <Text style={styles.statusBody}>{camera ? CAMERA_NOTE : ENGINE_NOTE}</Text>
      {extra ? <Text style={styles.statusBody}>{extra}</Text> : null}
    </View>
  );
}

// ---- Live pitch modes (engine build 2026-07-23): Sound = numeric frequency
// counter; Tuner = musical interpretation (note/octave/cents vs a selectable
// A4 reference). Both read the SAME YIN pitch frames — the merged-tool point.
const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
// Spec Tool 7 required reference pitches (Custom entry ships later).
const A4_CHOICES = [432, 435, 438, 440, 441, 442, 443, 444];

// Tuner detection band (owner 2026-07-31): a VARIABLE low-cut (high-pass) and
// high-cut (low-pass) that restrict which detected pitches the tuner will lock
// to. Narrowing the band forces the correct OCTAVE (rejects the ½×/2× octave
// error the YIN tracker can make) and ignores rumble below / harmonics + hiss
// above. NOTE: this filters the pitch-DETECTION range in JS — it is not an
// audio-DSP EQ on the microphone signal (that would need the native engine).
const TUNER_LOW_CUT_HZ = [40, 60, 80, 110, 160, 220]; // high-pass cutoffs (Hz)
const TUNER_HIGH_CUT_HZ = [500, 800, 1200, 2000, 4000]; // low-pass cutoffs (Hz)
const fmtCut = (hz: number) => (hz >= 1000 ? `${hz / 1000} kHz` : `${hz} Hz`);

// Honesty gating (§1.7): a value is presented as LIVE only when the native
// tracker calls the frame voiced (YIN CMND < 0.15 — which by construction
// means confidence > 0.85, Pitch.hpp), confidence also clears PITCH_CONF_MIN
// (belt-and-braces under that), the input isn't starved, and freq > 0.
// Anything else shows the last-good value DIMMED with an age hint (never as
// live), then dashes once it is older than PITCH_HOLD_MAX_MS.
const PITCH_CONF_MIN = 0.5;
const PITCH_LOW_SIGNAL_DB = -60; // dBFS — below this the tracker is unreliable
const PITCH_HOLD_MAX_MS = 4000;
const PITCH_STATS_WINDOW_MS = 4000; // rolling stability / min / max window
const PITCH_STATS_MIN_FRAMES = 8; // ~0.5–1 s of accepted frames before stats are real
// Reliable range, disclosed on-screen: the FLOOR is documented native-side
// (25 ms max lag → fs/maxLag ≈ 40 Hz at 48 kHz — EngineHub.hpp); the top is a
// conservative ~4 kHz stated as APPROXIMATE — lag quantization erodes
// precision well below the theoretical ceiling.
const PITCH_RANGE_HZ = { min: 40, max: 4000 } as const;

function noteFor(freq: number, a4: number): { name: string; octave: number; cents: number } {
  // Chromatic C-1..G9 — clamp to the MIDI range so out-of-range frequencies
  // (already warned as approximate) can't name a note that doesn't exist.
  const n = Math.max(0, Math.min(127, Math.round(12 * Math.log2(freq / a4)) + 69));
  const fNote = a4 * Math.pow(2, (n - 69) / 12);
  const cents = 1200 * Math.log2(freq / fNote);
  return { name: NOTE_NAMES[((n % 12) + 12) % 12], octave: Math.floor(n / 12) - 1, cents };
}

type PitchStats = {
  freq: number; // windowed mean of accepted frames
  minFreq: number;
  maxFreq: number;
  stabilityPct: number;
  stabilityLabel: string;
  frames: number; // accepted frames averaged in
};

/** Stability from the rolling accepted-frame window — the same CV statistic
 *  Tap mode uses, with tighter thresholds because pitch is finer-grained than
 *  tap timing: 0.5% CV ≈ ±9 cents, 2% ≈ ±35 cents, 6% ≈ a semitone. */
function computePitchStats(hist: { f: number; at: number }[]): PitchStats | null {
  if (hist.length < PITCH_STATS_MIN_FRAMES) return null;
  let sum = 0;
  let min = Infinity;
  let max = -Infinity;
  for (const e of hist) {
    sum += e.f;
    if (e.f < min) min = e.f;
    if (e.f > max) max = e.f;
  }
  const mean = sum / hist.length;
  if (mean <= 0) return null;
  const variance = hist.reduce((a, e) => a + (e.f - mean) ** 2, 0) / hist.length;
  const cv = Math.sqrt(variance) / mean;
  return {
    freq: mean,
    minFreq: min,
    maxFreq: max,
    stabilityPct: Math.max(0, Math.min(100, Math.round((1 - cv) * 100))),
    stabilityLabel: cv < 0.005 ? 'Very stable' : cv < 0.02 ? 'Stable' : cv < 0.06 ? 'Fair' : 'Unstable',
    frames: hist.length,
  };
}

/** Camera-luma OS permission request (owner 2026-07-29): on Android do the
 *  real CAMERA request up front so ape-optical.start() finds it granted; on
 *  iOS ape-optical.start()'s AVCaptureDevice.requestAccess shows the dialog, so
 *  report the pre-check status here. */
async function requestCameraOs(): Promise<'granted' | 'denied' | 'blocked'> {
  if (Platform.OS === 'android') {
    try {
      const res = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
      if (res === PermissionsAndroid.RESULTS.GRANTED) return 'granted';
      if (res === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) return 'blocked';
      return 'denied';
    } catch {
      return 'denied';
    }
  }
  return Optical.getPermissionStatus() === 'denied' ? 'denied' : 'granted';
}

/** LIGHT PULSE — optical (camera-brightness) frequency counter (ape-optical).
 *  Honest gates: absent native module → "needs the new dev build"; permission
 *  declined → Settings pointer; readings above the camera's Nyquist refused. */
function LightPulseMode({ blurb, help, helpAll }: { blurb: string; help: (key: string) => void; helpAll: () => void }) {
  const available = Optical.isAvailable();
  const [armed, setArmed] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const { request, promptProps } = usePermissionFlow('camera', requestCameraOs);
  // The camera closes behind a pushed screen (toddler P1 2026-12-01): this
  // tool sits on the root stack, so a screen pushed over it (a notification
  // tap, a deep link) left the camera session open and capturing out of sight
  // — the mic tools' spec §18 rule, for the camera. Still ARMED, so it reopens
  // on return, exactly as the Home-and-back path in useOpticalCounter does.
  const focused = useIsFocused();
  const { state, reading, lastError } = useOpticalCounter(armed && focused);

  const onStart = useCallback(async () => {
    const r = await request();
    if (r === 'granted') {
      setBlocked(false);
      setArmed(true);
    } else if (r === 'blocked') {
      setBlocked(true);
    }
  }, [request]);

  if (!available) {
    return (
      <>
        <Text style={styles.intro}>{blurb}</Text>
        <EngineInDev camera extra="Light Pulse measures overall image brightness over time (no photo or video is saved) and estimates the flash rate; rolling-shutter and frame-rate limits cap what a phone camera can resolve, so it's for slow flashing lights, strobes, and marked rotating machinery, not audio-rate signals." />
        <Text style={styles.disclaimer}>{DISCLAIMER}</Text>
      </>
    );
  }

  const freq = reading?.freq ?? null;
  const nyq = reading?.nyquistHz ?? 0;
  const steady = reading != null && reading.depth < 0.01;

  return (
    <>
      <Text style={styles.intro}>{blurb}</Text>
      <DisplayGuideButton onPress={helpAll} />

      {!armed ? (
        <GlassButton label="START CAMERA" onPress={onStart} tint="gold" />
      ) : (
        <View style={styles.controls}>
          <Pressable style={styles.ctrlBtn} onPress={() => setArmed(false)} accessibilityRole="button" accessibilityLabel="Stop">
            <Text style={styles.ctrlText}>STOP</Text>
          </Pressable>
        </View>
      )}

      {blocked && (
        <Text style={styles.liveWarn}>
          ⚠ Camera access is off. Turn it on for this app in your device Settings to use Light Pulse.
        </Text>
      )}

      {armed && (
        <>
          <View style={styles.readout}>
            <Text style={[styles.readoutValue, (state !== 'running' || freq == null) && styles.readoutDim]}>
              {freq != null ? freq.toFixed(freq < 10 ? 2 : 1) : '– –'}
            </Text>
            <Text style={styles.readoutUnit}>Hz</Text>
          </View>
          <View style={styles.statGrid}>
            <StatCell label="PERIOD" value={freq != null ? fmtMs(1000 / freq) : '—'} unit="ms" help={help} />
            <StatCell label="BPM" value={freq != null && freq * 60 <= BPM_MAX ? Math.round(freq * 60).toString() : '—'} help={help} />
            <StatCell label="MOD DEPTH" value={reading != null ? `${Math.round(reading.depth * 100)}` : '—'} unit="%" help={help} />
            <StatCell label="CAMERA FPS" value={reading != null ? Math.round(reading.fps).toString() : '—'} help={help} />
            <StatCell label="MAX RESOLVABLE" value={nyq > 0 ? nyq.toFixed(0) : '—'} unit="Hz" help={help} />
          </View>

          {state === 'starting' && <Text style={styles.liveWarn}>Opening the camera…</Text>}
          {state === 'denied' && (
            <Text style={styles.liveWarn}>⚠ Camera access is off — enable it in Settings to use Light Pulse.</Text>
          )}
          {state === 'error' && <Text style={styles.liveWarn}>⚠ Camera error: {lastError || 'could not start capture'}. Press STOP, close other apps using the camera, then press START CAMERA.</Text>}
          {state === 'running' && steady && (
            <Text style={styles.liveWarn}>Point the camera at the flashing light — the image looks steady right now (little brightness change).</Text>
          )}
          {reading?.nearLimit && (
            <Text style={styles.liveWarn}>
              ⚠ This reading is near the camera's limit (~{nyq.toFixed(0)} Hz) — treat it as approximate; faster
              flicker can alias to a wrong, lower rate.
            </Text>
          )}
          <Text style={styles.disclaimer}>
            A camera can only resolve flicker up to about half its frame rate. Best for slow flashing
            indicators, strobes, and rotating machinery with a marker. Overall image brightness only —
            no photo or video is recorded.
          </Text>
        </>
      )}
      <PermissionPrompt {...promptProps} />
    </>
  );
}

// The tuner's top display lives in SkinnedTunerVu (owner redesign 2026-09-10):
// the horizontal edgewise VU face on the amber skin, ±30¢ printed scale, plus
// the TuneChevrons correction cue. (Replaced the 2026-08-05 arc "gas gauge".)

/**
 * Freeze wrapper (Adv Tuner soak fix 2026-09-13, ported 2026-10-24): while a
 * fullscreen overlay (CenterLock / VU) covers the screen, LivePitchMode must
 * keep RUNNING — its poll is what feeds the tuner-frame store the overlays
 * read, so the overlays still update every frame — but its own UI (the
 * skinned VU, stat cells, trays) is invisible behind the opaque overlay, and
 * reconciling it at frame rate for as long as the overlay sits open is the
 * steady hidden churn the soak freeze fed on. Returning the PREVIOUS element
 * while frozen makes React bail out of the whole subtree (element-identity
 * short-circuit); the moment the overlay closes a fresh element is returned
 * and the UI resumes with its state intact — no unmount, no layout change,
 * no scroll jump. The overlays render at the SCREEN root, outside this tree.
 */
function FrozenWhileCovered({ frozen, children }: { frozen: boolean; children: ReactElement }) {
  const last = useRef(children);
  if (!frozen) last.current = children;
  return last.current;
}

function LivePitchMode({
  kind,
  help,
  helpAll,
  onOpenLibrary,
}: {
  kind: 'sound' | 'tuner';
  help: (key: string) => void;
  helpAll: () => void;
  onOpenLibrary: () => void;
}) {
  // Tuner phase 2: the pitch window reaches the instrument's lowest note
  // (CenterLock publishes it). Sound mode keeps the default 40 Hz floor.
  const lowNote = useTunerLowNote();
  const pitchFloor = kind === 'tuner' ? pitchFloorFor(lowNote, ApeDsp.engineVersion()) : 40;
  const pitchConfig = useMemo(() => ({ pitchEnabled: true, pitchMinHz: pitchFloor }), [pitchFloor]);
  const { state, frames, start, stop, lastError, noSignal, meterFlags } = useDspEngine(
    pitchConfig,
    { meter: true, pitch: true },
  );
  // START pushes the current config; a change of instrument while listening
  // is a live reconfig (never restarts capture).
  const configLive = state === 'running';
  useEffect(() => {
    if (configLive) ApeDsp.setEngineConfig(pitchConfig);
  }, [configLive, pitchConfig]);
  useEffect(() => {
    setTunerFloor(pitchFloor);
  }, [pitchFloor]);
  // A fullscreen tuner overlay is covering this screen — see
  // FrozenWhileCovered. Both hooks are called on every render (never
  // short-circuited); they re-render only on open/close, never per frame.
  const centerLockCovering = useCenterLockOpen();
  const vuCovering = useVuTunerOpen();
  const coveredByOverlay = centerLockCovering || vuCovering;
  // A failed / denied mic renders EngineGate (TRY AGAIN) here — UNDER a tuner
  // full screen, which kept saying "PLAY A STRING" as if it were listening.
  // Close the overlays so the honest gate is what the user sees.
  useEffect(() => {
    if (state === 'error' || state === 'denied') {
      closeCenterLock();
      closeVuTuner();
    }
  }, [state]);
  const [a4, setA4] = useState(440);
  // Which setup tray is open (owner 2026-09-10): tuning standard / low-cut /
  // high-cut — one at a time, from the horizontal button row.
  const [cfgOpen, setCfgOpen] = useState<'a4' | 'low' | 'high' | null>(null);
  const fsGate = useFullScreenGate();
  // MEMBER custom in-tune colour for the tuner gauge (owner 2026-08-21).
  const [tunerColor, setTunerColor] = useToolColorPref('ape:tools:tunerColor');
  // Tuner-only variable detection band (high-pass low-cut + low-pass high-cut).
  // Defaults span the full reliable range, so the tuner is unrestricted until
  // the user narrows it to force an octave.
  const [lowCut, setLowCut] = useState(TUNER_LOW_CUT_HZ[0]); // 40 Hz
  const [highCut, setHighCut] = useState(TUNER_HIGH_CUT_HZ[TUNER_HIGH_CUT_HZ.length - 1]); // 4 kHz
  // The lowest low-cut is "unrestricted": it follows the engine's floor, so an
  // instrument below 40 Hz (tuner phase 2) is not cut off by the default.
  const bandLow = lowCut === TUNER_LOW_CUT_HZ[0] ? Math.min(lowCut, pitchFloor) : lowCut;
  const [justSaved, setJustSaved] = useState(false);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (savedTimer.current) clearTimeout(savedTimer.current);
    },
    [],
  );

  // Accepted-frame history (rolling window) + the last-good reading. Refs, not
  // state — the hook's poll already re-renders this component every tick.
  const histRef = useRef<{ f: number; at: number }[]>([]);
  const lastGoodRef = useRef<{ f: number; at: number } | null>(null);
  const lastSeqRef = useRef(-1);

  const running = state === 'running';

  // STOP must not collapse the tool back to the intro card (that jumps the
  // scroll). Hold the readout view mounted via micPaused; the button toggles
  // START/STOP in place. Cleared once we're truly running again.
  const [micPaused, setMicPaused] = useState(false);
  useEffect(() => {
    if (running) setMicPaused(false);
  }, [running]);
  const onStart = useCallback(() => {
    // Don't clear micPaused here (strobe fix 2026-08-01) — cleared once running.
    void start();
  }, [start]);
  const onStop = useCallback(() => {
    setMicPaused(true);
    stop();
  }, [stop]);

  // Open straight into the live counter/tuner once this mode is chosen — no
  // redundant START screen (owner 2026-08-01).
  useToolAutoStart(state, onStart, stop);

  // ⛔ A FRAME FROM A DEAD MIC IS NOT A FRAME (owner 2026-09-20 bug pass).
  // getMeterFrame() never returns null on an engine build, so a stopped
  // capture keeps delivering frames marked running:false / captureStalled
  // and the readouts stayed lit off a mic that had stopped. frameIsLive is
  // the verdict the hub watchdog and micSession already use.
  const liveFrame = running ? frames.meter : null;
  const meter = frameIsLive(liveFrame) ? liveFrame : null;
  /**
   * ⛔ AND THE DISPLAY OBEYS THE SAME VERDICT (owner ruling 2026-09-22).
   *
   * This read `running ? frames.pitch : null`, and `running` stays true through
   * a stall — `frameIsLive` exists precisely because it is not the same
   * question. So the NUMBERS blanked correctly on a dead mic while the tuner
   * went on reading STABLE off the last pitch frame. The half that is easiest
   * to believe at a glance was the half still lying.
   */
  const live = meter != null ? frames.pitch : null;
  const lowSignal = live != null && live.levelDb < PITCH_LOW_SIGNAL_DB;
  // Tuner detection band — Sound mode is never band-limited (it counts any
  // frequency); only the Tuner locks within [lowCut, highCut].
  const inBand = useCallback(
    (f: number) => kind !== 'tuner' || (f >= bandLow && f <= highCut),
    [kind, bandLow, highCut],
  );
  const accepted =
    live != null &&
    live.voiced &&
    live.confidence >= PITCH_CONF_MIN &&
    !lowSignal &&
    live.freq > 0 &&
    inBand(live.freq);

  // Fresh session per START — never carry a previous session's last-good.
  useEffect(() => {
    if (running) {
      histRef.current = [];
      lastGoodRef.current = null;
      lastSeqRef.current = -1;
    }
  }, [running]);

  // Fold each NEW accepted frame (sequence-deduped — the poll can return the
  // same analysis frame twice) into the history + last-good refs.
  useEffect(() => {
    if (!running || live == null || live.sequence === lastSeqRef.current) return;
    lastSeqRef.current = live.sequence;
    const ok =
      live.voiced &&
      live.confidence >= PITCH_CONF_MIN &&
      live.levelDb >= PITCH_LOW_SIGNAL_DB &&
      live.freq > 0 &&
      inBand(live.freq);
    if (!ok) return;
    const now = Date.now();
    lastGoodRef.current = { f: live.freq, at: now };
    const h = histRef.current;
    h.push({ f: live.freq, at: now });
    while (h.length && now - h[0].at > PITCH_STATS_WINDOW_MS) h.shift();
  }, [running, live, inBand]);

  // What the big readout shows: the live value, or the last-good DIMMED with
  // an age hint (§1.7 — a stale number is never presented as live), then '—'.
  const lastGood = lastGoodRef.current;
  const heldAgeMs = !accepted && lastGood != null ? Date.now() - lastGood.at : null;
  const isHeld = heldAgeMs != null && heldAgeMs <= PITCH_HOLD_MAX_MS;
  /**
   * ⛔ THE HOLD EXPIRES ON ITS OWN — same fix as the MultiMeter's, same reason.
   *
   * `heldAgeMs` is wall-clock and only recomputed on re-render, and the only
   * thing that re-renders this screen is the 15 Hz frame poll that `stop()`
   * clears. So "last stable reading · 0.3 s ago" froze at 0.3 s indefinitely
   * after STOP, long past the constant meant to blank it.
   */
  const [, setHoldTick] = useState(0);
  useEffect(() => {
    if (!isHeld || heldAgeMs == null) return;
    const remaining = Math.max(0, PITCH_HOLD_MAX_MS - heldAgeMs);
    const id = setTimeout(() => setHoldTick((n) => n + 1), remaining + 50);
    return () => clearTimeout(id);
  }, [isHeld, heldAgeMs]);
  const shownFreq = accepted && live != null ? live.freq : isHeld && lastGood != null ? lastGood.f : null;
  // Tuner: the printed Hz refreshes 4×/s like the cents (tuner phase 1, owner
  // 2026-10-23); the counter modes keep the live value.
  const hzDigitsRef = useRef<DigitsState>({ value: null, at: 0 });
  hzDigitsRef.current = stepDigits(hzDigitsRef.current, shownFreq, Date.now());
  const printedHz = kind === 'tuner' ? hzDigitsRef.current.value : shownFreq;
  const holdNote = accepted
    ? null
    : isHeld
      ? `last stable reading · ${((heldAgeMs ?? 0) / 1000).toFixed(1)} s ago — not live`
      : 'no stable pitch';

  const note = shownFreq != null ? noteFor(shownFreq, a4) : null;
  // CenterLock (2026-09-06): publish the live reading for the fullscreen
  // overlay the screen root renders. Cheap: the store dedupes identical frames.
  useEffect(() => {
    publishTunerFrame({
      freq: shownFreq,
      accepted,
      confidence: live?.confidence ?? 0,
      levelDb: live?.levelDb ?? -120,
      a4,
    });
  }, [shownFreq, accepted, live?.confidence, live?.levelDb, a4]);
  /**
   * STEADIER TUNER (tester feedback 2026-09-28: "too fast and accurate — it
   * never wants to say a note is in tune; it shimmers in and out"). The meter,
   * chevrons and cents text read the AVERAGED cents, and IN TUNE comes from the
   * CenterLock state machine: ±2 ¢ held for CONFIRM_MS to enter, then held
   * until the pitch drifts past ±RELEASE_CENTS for RELEASE_MS (hysteresis).
   * Was: raw per-frame cents, green only while |cents| < 1 on every frame.
   * LIVE only — a held/stale reading never lights the container green.
   */
  const liveCents = kind === 'tuner' && accepted && note != null ? note.cents : null;
  const steady = useSteadyTuner(liveCents);
  const tunerInTune = kind === 'tuner' && accepted && steady.inTune;
  /** What the tuner displays: the averaged reading live, the held value when held. */
  const tunerCents = note == null ? null : liveCents != null && steady.cents != null ? steady.cents : note.cents;
  // The printed number refreshes 4×/s (tuner phase 1); the needle stays fast.
  const tunerDigits = note == null ? null : liveCents != null && steady.digits != null ? steady.digits : note.cents;
  const stats = computePitchStats(histRef.current);
  const outOfRange =
    accepted && live != null && (live.freq < PITCH_RANGE_HZ.min || live.freq > PITCH_RANGE_HZ.max);
  // MIC OFF when stopped (QA night 2026-09-01): it said LISTENING with
  // capture off.
  const statusLabel = !running ? 'MIC OFF' : accepted ? 'STABLE' : lowSignal ? 'LOW SIGNAL' : 'LISTENING';

  // Quality flags: native meter conditions (clipping / OS-processed input /
  // Bluetooth / stalled capture) via the SHARED mapping, plus this tool's own
  // honest conditions — the same flags shown live are stored on save (§6).
  const flags = meterFlags(liveFrame); // raw: a dead capture must still flag
  if (running && lowSignal && !flags.includes('insufficient_signal')) flags.push('insufficient_signal');
  if (running && stats?.stabilityLabel === 'Unstable' && !flags.includes('unstable_measurement'))
    flags.push('unstable_measurement');

  /** SAVE (Sound mode) → Saved Measurement Library, mirroring Tap's shape:
   *  the tool's shared frequency-log payload (freq/period/BPM/stability/
   *  min/max) with mode disclosed in measurement_settings. */
  const saveGate = useSaveGate();
  const saveLatch = useSaveLatch();
  const onSave = useCallback(() => {
    // Academy-only save (owner ruling 2026-09-01): a locked user gets the
    // membership route, never a ✓ for a record they cannot open.
    if (saveGate.locked) {
      saveGate.prompt();
      return;
    }
    // Same verdict as the display: a dead mic has nothing to save.
    const fr = frameIsLive(state === 'running' ? frames.meter : null) ? frames.pitch : null;
    const s = computePitchStats(histRef.current);
    const ok =
      fr != null &&
      fr.voiced &&
      fr.confidence >= PITCH_CONF_MIN &&
      fr.levelDb >= PITCH_LOW_SIGNAL_DB &&
      fr.freq > 0;
    if (!ok || s == null) return;
    const saveFlags = meterFlags(state === 'running' ? frames.meter : null);
    if (s.stabilityLabel === 'Unstable' && !saveFlags.includes('unstable_measurement'))
      saveFlags.push('unstable_measurement');
    // One record per tap (bug hunt 2026-09-29): a double-tap SAVE wrote two.
    if (!saveLatch.claim()) return;
    void saveMeasurement({
      id: Crypto.randomUUID(),
      tool_type: 'hzcounter',
      created_at: new Date().toISOString(),
      title: `Sound — ${fmtHz(s.freq)} Hz · ${s.stabilityLabel}`,
      notes: '',
      input_device: 'phone microphone',
      // Every stored quantity is frequency-domain (the uncalibrated dBFS level
      // is displayed live but never stored) and the timebase needs no field
      // calibration — so this mirrors Tap's 'not_applicable'.
      calibration_status: 'not_applicable',
      sample_rate: null, // info polling is out of scope for this screen (SPL idiom)
      measurement_settings: {
        mode: 'sound',
        conf_min: PITCH_CONF_MIN,
        low_signal_db: PITCH_LOW_SIGNAL_DB,
        stats_window_ms: PITCH_STATS_WINDOW_MS,
      },
      quality_state: evaluateQuality(saveFlags),
      warning_flags: saveFlags,
      data_payload: {
        kind: 'tap_log', // the tool's shared frequency-log shape
        freq: s.freq,
        periodMs: 1000 / s.freq,
        bpm: 60 * s.freq,
        intervals: s.frames, // accepted pitch frames averaged in
        stabilityPct: s.stabilityPct,
        stabilityLabel: s.stabilityLabel,
        minFreq: s.minFreq,
        maxFreq: s.maxFreq,
      },
    }).then((ok) => {
      // SAVED ✓ only from a true write (pattern hunt wave 3, 2026-10-02): a
      // save refused during an account switch answered false in silence.
      if (!ok) return;
      setJustSaved(true);
      if (savedTimer.current) clearTimeout(savedTimer.current);
      savedTimer.current = setTimeout(() => setJustSaved(false), 1800);
    });
  }, [state, frames.pitch, frames.meter, saveGate, saveLatch, meterFlags]);

  if (state === 'absent' || state === 'spike' || state === 'denied' || state === 'error') {
    return <EngineGate state={state} lastError={lastError} onRetry={start} />;
  }
  if (state !== 'running' && !micPaused) {
    // Opens straight into the live counter/tuner (auto-start).
    // 'idle' is NOT 'starting' (toddler P1 2026-12-01 — the Spectrogram's
    // owner device pass 2026-09-11 fix, carried here): an idle engine that
    // auto-start could not take used to sit on "Starting…" with no control.
    if (state === 'idle') {
      return (
        <View style={{ gap: 12 }}>
          <Text style={styles.intro}>The {kind === 'sound' ? 'counter' : 'tuner'} is not running.</Text>
          <GlassButton label="START" tint="gold" onPress={onStart} />
        </View>
      );
    }
    return <Text style={styles.intro}>Starting the {kind === 'sound' ? 'counter' : 'tuner'}…</Text>;
  }
  return (
    <FrozenWhileCovered frozen={coveredByOverlay}>
    <>
      {/* Running, but the mic never delivered a frame (iPad pass 2026-10-07). */}
      {noSignal ? <EngineGate state={state} lastError={lastError} onRetry={start} noSignal /> : null}
      {kind === 'sound' ? (
        // Tapping the readout toggles START/STOP (owner 2026-07-31). Readout
        // green (owner 2026-08-05).
        <Pressable
          style={styles.readout}
          onPress={running ? onStop : onStart}
          accessibilityRole="button"
          // Carry the READING in the label: a bare "tap to stop" hides the one
          // number this screen exists to show (same fix as the SPL meter).
          accessibilityLabel={`${shownFreq != null ? `${fmtHz(shownFreq)} hertz` : 'No signal'}. ${running ? 'Tap to stop capture.' : 'Tap to start capture.'}`}
        >
          <Text style={[styles.readoutValue, styles.readoutValueGreen, isHeld && styles.readoutDim]}>
            {printedHz != null ? fmtHz(printedHz) : '—'}
          </Text>
          <Text style={styles.readoutUnit}>Hz</Text>
        </Pressable>
      ) : (
        <>
          {/* Top display (owner redesign 2026-09-10): the horizontal edgewise
              VU-style tuner on the amber skin — ±30¢, center = in tune. */}
          <SkinnedTunerVu
            hzText={printedHz != null ? `${fmtHz(printedHz)} Hz` : '— Hz'}
            cents={tunerCents}
            dim={isHeld}
            inTune={tunerInTune}
            tuneColor={tunerColor}
            // Tap the display → fullscreen (owner 2026-09-10) — like the other
            // audio tools; overlay at the screen root (full screens open to all
            // since 2026-09-13 — useFullScreenGate always proceeds).
            onExpand={() => fsGate.gate(() => openVuTuner())}
          />

          {/* Current display — compact; the ENTIRE container turns green when in
              tune within ±1 cent (owner 2026-08-05). */}
          <View style={[styles.tunerCurrent, tunerInTune && styles.tunerCurrentInTune]}>
            {/* MEMBER in-tune colour (owner 2026-08-21; moved to the note
                card's top-left corner, owner 2026-10-23; was top-right) — discreet wheel. */}
            <ColorWheelButton
              style={styles.tunerWheel}
              current={tunerColor}
              onPick={setTunerColor}
              accessibilityLabel="Tuner color"
              feature="the tuner in-tune color"
              pickerTitle="TUNER COLOR"
              subtitle="The in-tune needle, center marker and glow"
              // colors.greenBright = the meter's actual default in-tune NEEDLE
              // colour — the diagram must match the instrument (design
              // critique 2026-09-01 #5).
              renderDiagram={(hex) => <TunerDiagram tint={hex} defaultTint={colors.greenBright} />}
              defaultSwatchColor={colors.greenBright}
              size={20}
            />
            <Pressable
              style={styles.tunerNoteRow}
              onPress={running ? onStop : onStart}
              accessibilityRole="button"
              accessibilityLabel={running ? 'Tap to stop capture' : 'Tap to start capture'}
            >
              <Text style={[styles.readoutValue, isHeld && styles.readoutDim]}>
                {note ? `${note.name}${note.octave}` : '—'}
              </Text>
            </Pressable>
            {/* Direction cue (owner 2026-09-10): the meter above already shows
                the cents dial — no duplicate mini-bar here. Chevrons march
                toward the fix: flat → right (tune up), sharp → left (down). */}
            <TuneChevrons cents={tunerCents} dim={isHeld} tuneColor={tunerColor} />
            <Text
              style={[
                styles.centsLabel,
                tunerCents != null && !isHeld && Math.abs(tunerCents) < 5 && styles.centsLabelInTune,
                isHeld && styles.readoutDim,
              ]}
            >
              {note != null && shownFreq != null
                ? `${centsSnap(tunerDigits ?? note.cents) >= 0 ? '+' : ''}${centsSnap(tunerDigits ?? note.cents).toFixed(1)} cents · ${fmtHz(printedHz ?? shownFreq)} Hz`
                : 'no stable pitch'}
            </Text>
          </View>
        </>
      )}
      {/* The tuner's cents label already says "no stable pitch" — only the
          age-hint adds information there. */}
      {holdNote != null && (kind === 'sound' || isHeld) && <Text style={styles.holdNote}>{holdNote}</Text>}

      {kind === 'sound' ? (
        <View style={styles.statGrid}>
          <StatCell help={help} label="PERIOD" value={accepted && live != null ? fmtMs(1000 / live.freq) : '—'} unit="ms" />
          <StatCell help={help} label="BPM" value={accepted && live != null && live.freq * 60 <= BPM_MAX ? Math.round(60 * live.freq).toString() : '—'} />
          <StatCell help={help} label="CONFIDENCE" value={live ? `${Math.round(live.confidence * 100)}%` : '—'} />
          <StatCell
            help={help}
            label="INPUT LEVEL"
            value={live != null && Number.isFinite(live.levelDb) ? (Math.abs(live.levelDb) < 0.05 ? 0 : live.levelDb).toFixed(1) : '—'}
            unit="dBFS"
            valueColor={levelColorForDb(live?.levelDb)}
          />
          <StatCell
            help={help}
            label="STABILITY"
            value={stats?.stabilityLabel ?? '—'}
            unit={stats != null ? `${stats.stabilityPct}%` : undefined}
          />
          <StatCell help={help} label="STATUS" value={statusLabel} />
        </View>
      ) : (
        <View style={styles.statGrid}>
          {/* Explicit octave detection (owner 2026-07-31) — the octave the
              nearest note sits in, e.g. A4 → 4. Band controls below force it. */}
          <StatCell help={help} label="OCTAVE" value={note != null ? String(note.octave) : '—'} />
          <StatCell help={help} label="CONFIDENCE" value={live ? `${Math.round(live.confidence * 100)}%` : '—'} />
          <StatCell
            help={help}
            label="INPUT LEVEL"
            value={live != null && Number.isFinite(live.levelDb) ? (Math.abs(live.levelDb) < 0.05 ? 0 : live.levelDb).toFixed(1) : '—'}
            unit="dBFS"
            valueColor={levelColorForDb(live?.levelDb)}
          />
        </View>
      )}
      {/* STATUS (2/3) beside ADV TUNER (1/3) — owner split 2026-09-10. The
          ADV TUNER key opens the CenterLock stage display, rendered at the
          screen root, closed with its ✕. */}
      {kind === 'tuner' && (
        <View style={styles.statusRow}>
          <View style={styles.statusCellWrap}>
            <StatCell help={help} label="STATUS" value={statusLabel} />
          </View>
          <View style={styles.advBtnWrap}>
            {/* Square key, ADVANCED / TUNER on two lines (owner 2026-10-23). */}
            <GlassButton
              label={'ADVANCED\nTUNER'}
              // Lit gold (owner 2026-12-30: "needs more visual attention and emphasis").
              lit
              height={ADV_KEY}
              fontSize={12}
              onPress={() =>
                fsGate.gate(() => {
                  if (hapticsEnabled()) Haptics.selectionAsync().catch(() => {});
                  openCenterLock();
                })
              }
            />
          </View>
        </View>
      )}
      {/* Tuner setup (owner 2026-09-10): ONE horizontal row — TUNING STANDARD ·
          LOW-CUT · HIGH-CUT — each button opening its compact choice tray
          just below (one at a time; in-tree, never a Modal — SPL lessons).
          Replaces the always-open A4 + detection-band chip rows. */}
      {kind === 'tuner' && (
        <>
          <View style={styles.cfgRow}>
            <Pressable
              style={[styles.cfgBtn, cfgOpen === 'a4' && styles.cfgBtnOn]}
              onPress={() => setCfgOpen(cfgOpen === 'a4' ? null : 'a4')}
              onLongPress={() => help('a4')}
              delayLongPress={260}
              accessibilityRole="button"
              accessibilityState={{ expanded: cfgOpen === 'a4' }}
              aria-expanded={cfgOpen === 'a4'}
              accessibilityLabel={`Tuning standard, currently A4 ${a4} hertz. Opens choices.`}
              accessibilityHint="Press and hold for an explanation."
            >
              <Text style={styles.cfgLabel}>TUNING STANDARD</Text>
              <Text style={styles.cfgValue}>A4 {a4}</Text>
            </Pressable>
            <Pressable
              style={[styles.cfgBtn, cfgOpen === 'low' && styles.cfgBtnOn]}
              onPress={() => setCfgOpen(cfgOpen === 'low' ? null : 'low')}
              accessibilityRole="button"
              accessibilityState={{ expanded: cfgOpen === 'low' }}
              aria-expanded={cfgOpen === 'low'}
              accessibilityLabel={`Low cut, currently ${fmtCut(lowCut)} high-pass. Opens choices.`}
            >
              <Text style={styles.cfgLabel}>LOW-CUT</Text>
              <Text style={styles.cfgValue}>{fmtCut(lowCut)}</Text>
            </Pressable>
            <Pressable
              style={[styles.cfgBtn, cfgOpen === 'high' && styles.cfgBtnOn]}
              onPress={() => setCfgOpen(cfgOpen === 'high' ? null : 'high')}
              accessibilityRole="button"
              accessibilityState={{ expanded: cfgOpen === 'high' }}
              aria-expanded={cfgOpen === 'high'}
              accessibilityLabel={`High cut, currently ${fmtCut(highCut)} low-pass. Opens choices.`}
            >
              <Text style={styles.cfgLabel}>HIGH-CUT</Text>
              <Text style={styles.cfgValue}>{fmtCut(highCut)}</Text>
            </Pressable>
          </View>
          {cfgOpen === 'a4' && (
            <View style={styles.cfgTray}>
              {A4_CHOICES.map((v) => (
                <Pressable
                  key={v}
                  style={[styles.a4Chip, a4 === v && styles.a4ChipOn]}
                  onPress={() => {
                    setA4(v);
                    setCfgOpen(null);
                  }}
                  onLongPress={() => help('a4')}
                  delayLongPress={260}
                  accessibilityRole="button"
                  accessibilityState={{ selected: a4 === v }}
                  aria-pressed={a4 === v}
                  accessibilityLabel={`A4 ${v} hertz`}
                >
                  <Text style={[styles.a4ChipText, a4 === v && styles.a4ChipTextOn]}>{v}</Text>
                </Pressable>
              ))}
            </View>
          )}
          {cfgOpen === 'low' && (
            <View style={styles.cfgTray}>
              {TUNER_LOW_CUT_HZ.map((v) => (
                <Pressable
                  key={v}
                  style={[styles.a4Chip, lowCut === v && styles.a4ChipOn]}
                  onPress={() => {
                    setLowCut(v);
                    setCfgOpen(null);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: lowCut === v }}
                  aria-pressed={lowCut === v}
                  accessibilityLabel={`Low cut ${v} hertz high-pass`}
                >
                  <Text style={[styles.a4ChipText, lowCut === v && styles.a4ChipTextOn]}>{v}</Text>
                </Pressable>
              ))}
            </View>
          )}
          {cfgOpen === 'high' && (
            <View style={styles.cfgTray}>
              {TUNER_HIGH_CUT_HZ.map((v) => (
                <Pressable
                  key={v}
                  style={[styles.a4Chip, highCut === v && styles.a4ChipOn]}
                  onPress={() => {
                    setHighCut(v);
                    setCfgOpen(null);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: highCut === v }}
                  aria-pressed={highCut === v}
                  accessibilityLabel={`High cut ${v} hertz low-pass`}
                >
                  <Text style={[styles.a4ChipText, highCut === v && styles.a4ChipTextOn]}>
                    {v >= 1000 ? `${v / 1000}k` : v}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
          {/* Honesty note (owner 2026-07-31 band spec): what the band limits do
              and do not do — always visible, whatever tray is open. */}
          <Text style={styles.gridNote}>
            DETECTION BAND: the tuner locks only to pitches between {fmtCut(bandLow)} and{' '}
            {fmtCut(highCut)}. Narrow it to force the correct octave and ignore rumble or harmonics.
            This limits the detection range, not the microphone signal itself.
          </Text>
        </>
      )}
      {/* Honest range + unit conventions (§1.4/§1.7 + spec Tool 7 warnings) —
          below the tuner setup containers (owner 2026-09-11); in Sound mode
          the setup block renders nothing, so it still follows the stat grid. */}
      <Text style={styles.gridNote}>
        Reads ONE steady tone, roughly {PITCH_RANGE_HZ.min} Hz – {PITCH_RANGE_HZ.max / 1000} kHz
        (approximate). Input level is dBFS · uncalibrated — digital level, never SPL.
      </Text>
      <DisplayGuideButton onPress={helpAll} />

      {/* SAVE (Sound mode only) — enabled once a live, confident pitch has held
          long enough for real stats (Phase 2, spec §7). */}
      {kind === 'sound' && (
        <>
          <View style={styles.controls}>
            <Pressable
              style={[
                styles.ctrlBtn,
                justSaved && styles.ctrlBtnSaved,
                (!accepted || stats == null) && styles.ctrlBtnDisabled,
              ]}
              onPress={onSave}
              disabled={!accepted || stats == null}
              accessibilityRole="button"
              accessibilityState={{ disabled: !accepted || stats == null }}
              aria-disabled={!accepted || stats == null}
              accessibilityLabel="Save measurement"
            >
              <Text style={[styles.ctrlText, justSaved && styles.ctrlTextSaved]}>
                {justSaved ? 'SAVED ✓' : saveGate.label('SAVE')}
              </Text>
            </Pressable>
          </View>
          <Pressable onPress={onOpenLibrary} accessibilityRole="button" accessibilityLabel="View saved measurements">
            <Text style={styles.libraryLink}>VIEW SAVED MEASUREMENTS ›</Text>
          </Pressable>
        </>
      )}

      <GlassButton
        label={running ? 'STOP' : 'START'}
        tint="steel"
        height={46}
        onPress={running ? onStop : onStart}
      />

      {/* Plain-language live warnings (spec §6) — moved to the BOTTOM of the
          screen (owner 2026-08-05): shared flags first, then the tool's
          spec-required caveats (multiple tones / out of range / band). */}
      {flags.map((f) => (
        <Text key={f} style={styles.liveWarn}>
          ⚠ {WARNING_INFO[f].message} {WARNING_INFO[f].hint}
        </Text>
      ))}
      {live != null && !accepted && !lowSignal && (
        <Text style={styles.liveWarn}>
          ⚠ No stable pitch — sustain ONE steady tone. Chords, speech, or multiple tones at once do
          not reduce to a single frequency.
        </Text>
      )}
      {outOfRange && (
        <Text style={styles.liveWarn}>
          ⚠ Frequency is outside the reliable range (≈{PITCH_RANGE_HZ.min} Hz–
          {PITCH_RANGE_HZ.max / 1000} kHz) — treat this reading as approximate.
        </Text>
      )}
      {kind === 'tuner' &&
        live != null &&
        live.voiced &&
        live.confidence >= PITCH_CONF_MIN &&
        !lowSignal &&
        live.freq > 0 &&
        !inBand(live.freq) && (
          <Text style={styles.liveWarn}>
            ⚠ A pitch at {fmtHz(live.freq)} Hz is outside the detection band ({fmtCut(bandLow)}–
            {fmtCut(highCut)}). Use LOW-CUT and HIGH-CUT to widen or move the band.
          </Text>
        )}
      <Text style={styles.disclaimer}>{DISCLAIMER}</Text>
    </>
    </FrozenWhileCovered>
  );
}

function ModeSelect({
  onPick,
  onLearn,
  onDemo,
  isMember,
  unconfirmed,
  onUpgrade,
}: {
  onPick: (m: Mode) => void;
  onLearn: () => void;
  onDemo: () => void;
  isMember: boolean;
  /** Membership read FAILED: LEARN/DEMO give way to the honest card (tidy hunt 5). */
  unconfirmed: boolean;
  onUpgrade: () => void;
}) {
  return (
    <>
      <Text style={styles.intro}>
        Count how often something repeats — as frequency, period, and tempo — or interpret it
        musically as pitch. Choose a mode:
      </Text>
      {MODES.map((m) => {
        // Light Pulse is Academy-only (owner 2026-08-05) — free accounts see it
        // grayed + locked; a tap routes to the Paywall.
        const locked = m.key === 'light' && !isMember;
        const accent = MODE_COLOR[m.key];
        return (
          <View key={m.key}>
            <Pressable
              style={[styles.modeBtn, { borderColor: accent }, locked && styles.modeBtnLocked]}
              onPress={() => (locked ? onUpgrade() : onPick(m.key))}
              accessibilityRole="button"
              accessibilityLabel={locked ? `${m.name} — ${MEMBERSHIP_REQUIRED}` : m.name}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.modeName, { color: accent }, locked && styles.modeTextLocked]}>
                  {locked ? '🔒 ' : ''}
                  {m.name}
                </Text>
                <Text style={[styles.modeBlurb, locked && styles.modeTextLocked]}>{m.blurb}</Text>
              </View>
              <Text style={[styles.modeChevron, { color: accent }, locked && styles.modeTextLocked]}>›</Text>
            </Pressable>
            {locked && <MembershipRequiredNote what="use Light Pulse mode" style={{ marginTop: -6 }} />}
          </View>
        );
      })}
      {/* Phase-1 training layer — this tool skips ToolInfo, so LEARN/DEMO live
          here. Academy-only (owner 2026-08-05): grayed + locked for free.
          A failed membership read gets the Tools hub's treatment: no buttons,
          no 🔒, MEMBERSHIP_NOT_CONFIRMED (tidy hunt 5, 2026-10-03). */}
      {unconfirmed ? (
        <ToolGatePending gate="unconfirmed" />
      ) : (
      <View style={styles.trainRow}>
        {isMember ? (
          <>
            <View style={{ flex: 1 }}>
              <GlassButton label="LEARN" tint="teal" height={46} fontSize={14} onPress={onLearn} />
            </View>
            <View style={{ flex: 1 }}>
              <GlassButton label="DEMO" tint="teal" height={46} fontSize={14} onPress={onDemo} />
            </View>
          </>
        ) : (
          <>
            <LockedButton label="LEARN" height={46} onPress={onUpgrade} />
            <LockedButton label="DEMO" height={46} onPress={onUpgrade} />
          </>
        )}
      </View>
      )}
      {!isMember && <MembershipRequiredNote what="open guided training" />}
      <Text style={styles.disclaimer}>{DISCLAIMER}</Text>
    </>
  );
}

function TapMode({ onOpenLibrary, help, helpAll }: { onOpenLibrary: () => void; help: (key: string) => void; helpAll: () => void }) {
  const [taps, setTaps] = useState<number[]>([]);
  const [held, setHeld] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 5-second trailing average (owner 2026-08-05): the estimated frequency from
  // taps in the last 5 s. It lingers for 5 s after the final tap so it can be
  // read, then clears.
  const [avg5s, setAvg5s] = useState<number | null>(null);
  const avgClearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Clear the SAVED ✓ + avg-clear timers on unmount (review 2026-07-23).
  useEffect(
    () => () => {
      if (savedTimer.current) clearTimeout(savedTimer.current);
      if (avgClearTimer.current) clearTimeout(avgClearTimer.current);
    },
    [],
  );

  // Recompute the 5 s trailing average whenever the taps change, and (re)arm the
  // 5 s clear timer so it holds for 5 s past the last tap. HOLD freezes it too
  // (round 2, 2026-11-25): while held no clear timer runs; on release the
  // timer gets only what is left of the 5 s (see tapAvgClearDelayMs).
  useEffect(() => {
    if (taps.length < 2) return; // keep the last value visible until the timer clears it
    const last = taps[taps.length - 1];
    const recent = taps.filter((t) => last - t <= 5000);
    if (recent.length >= 2 && tapAvgWindowLive(last, Date.now())) {
      const span = recent[recent.length - 1] - recent[0];
      if (span > 0) setAvg5s((recent.length - 1) / (span / 1000)); // events/sec = Hz
    }
    if (avgClearTimer.current) clearTimeout(avgClearTimer.current);
    avgClearTimer.current = null;
    const delay = tapAvgClearDelayMs(last, Date.now(), held);
    if (delay != null) avgClearTimer.current = setTimeout(() => setAvg5s(null), delay);
  }, [taps, held]);

  const onTap = useCallback(() => {
    if (held) return;
    const now = Date.now();
    setTaps((prev) => {
      if (prev.length && now - prev[prev.length - 1] > TAP_RESET_GAP_MS) return [now];
      const next = [...prev, now];
      return next.length > MAX_TAPS ? next.slice(next.length - MAX_TAPS) : next;
    });
  }, [held]);

  // onPressIn samples finger-DOWN — release dwell varies tap-to-tap and would
  // inflate the CV (review 2026-07-23). Screen-reader activation dispatches
  // onPress without a real touch, so a recent-touch guard keeps both paths
  // working without double-counting.
  const lastDownRef = useRef(0);
  const onTapDown = useCallback(() => {
    lastDownRef.current = Date.now();
    onTap();
  }, [onTap]);
  const onTapPress = useCallback(() => {
    if (Date.now() - lastDownRef.current > 400) onTap();
  }, [onTap]);

  const stats = useMemo(() => computeTapStats(taps), [taps]);
  const reset = useCallback(() => {
    setTaps([]);
    setHeld(false);
    setAvg5s(null);
    if (avgClearTimer.current) clearTimeout(avgClearTimer.current);
  }, []);

  /** Honest quality flags from the LIVE tap statistics — shown on the
   *  measurement screen (spec §6 required behavior) AND stored on save. They
   *  derive from the same CV the STABILITY readout shows, nothing invented. */
  const flags = useMemo<WarningFlag[]>(() => {
    if (!stats) return [];
    const f: WarningFlag[] = [];
    if (stats.stabilityLabel === 'Unstable') f.push('unstable_measurement');
    if (stats.intervals < 4) f.push('insufficient_sample_count');
    return f;
  }, [stats]);

  /** Save the session to the Saved Measurement Library (Phase 2, spec §7). */
  const saveGate = useSaveGate();
  const saveLatch = useSaveLatch();
  const onSave = useCallback(() => {
    // Academy-only save (owner ruling 2026-09-01): a locked user gets the
    // membership route, never a ✓ for a record they cannot open.
    if (saveGate.locked) {
      saveGate.prompt();
      return;
    }
    if (!stats) return;
    // One record per tap (bug hunt 2026-09-29): a double-tap SAVE wrote two.
    if (!saveLatch.claim()) return;
    void saveMeasurement({
      id: Crypto.randomUUID(),
      tool_type: 'hzcounter',
      created_at: new Date().toISOString(),
      title: `Tap — ${fmtHz(stats.freq)} Hz · ${Math.round(stats.bpm)} BPM`,
      notes: '',
      input_device: 'Tap timing (touch)',
      calibration_status: 'not_applicable', // no transducer involved
      sample_rate: null,
      measurement_settings: { mode: 'tap', window_taps: MAX_TAPS, reset_gap_ms: TAP_RESET_GAP_MS },
      quality_state: evaluateQuality(flags),
      warning_flags: flags,
      data_payload: {
        kind: 'tap_log',
        freq: stats.freq,
        periodMs: stats.periodMs,
        bpm: stats.bpm,
        intervals: stats.intervals,
        stabilityPct: stats.stabilityPct,
        stabilityLabel: stats.stabilityLabel,
        minFreq: stats.minFreq,
        maxFreq: stats.maxFreq,
      },
    }).then((ok) => {
      // SAVED ✓ only from a true write (pattern hunt wave 3, 2026-10-02).
      if (!ok) return;
      setJustSaved(true);
      if (savedTimer.current) clearTimeout(savedTimer.current);
      savedTimer.current = setTimeout(() => setJustSaved(false), 1800);
    });
  }, [stats, flags, saveGate, saveLatch]);

  return (
    <>
      {/* Big frequency readout — green (owner 2026-08-05). */}
      <View style={styles.readout}>
        <Text style={[styles.readoutValue, styles.readoutValueGreen]}>{stats ? fmtHz(stats.freq) : '—'}</Text>
        <Text style={styles.readoutUnit}>Hz</Text>
      </View>

      {/* Tap target — green border + container (owner 2026-08-05). onPressIn
          samples finger-DOWN (see onTapDown note). */}
      <Pressable
        style={[styles.tapPad, held && styles.tapPadHeld]}
        onPressIn={onTapDown}
        onPress={onTapPress}
        accessibilityRole="button"
        accessibilityLabel="Tap"
      >
        <Text style={styles.tapPadText}>{held ? 'HELD' : taps.length < 2 ? 'TAP IN TIME' : 'TAP'}</Text>
        <Text style={styles.tapPadHint}>
          {held ? 'Release Hold to resume' : 'Keep a steady beat — pausing starts over'}
        </Text>
      </Pressable>

      {/* Results grid. */}
      <View style={styles.statGrid}>
        <StatCell help={help} label="EVENTS / SEC" value={stats ? fmtHz(stats.eventsPerSec) : '—'} />
        <StatCell help={help} label="PERIOD" value={stats ? Math.round(stats.periodMs).toString() : '—'} unit="ms" />
        <StatCell help={help} label="BPM" value={stats ? Math.round(stats.bpm).toString() : '—'} />
        <StatCell
          help={help}
          label="STABILITY"
          value={stats?.stabilityLabel ?? '—'}
          unit={stats?.stabilityPct != null ? `${stats.stabilityPct}%` : undefined}
        />
        <StatCell help={help} label="MIN" value={stats?.minFreq != null ? fmtHz(stats.minFreq) : '—'} unit={stats?.minFreq != null ? 'Hz' : undefined} />
        <StatCell help={help} label="MAX" value={stats?.maxFreq != null ? fmtHz(stats.maxFreq) : '—'} unit={stats?.maxFreq != null ? 'Hz' : undefined} />
        <StatCell help={help} label="AVG (5 s)" value={avg5s != null ? fmtHz(avg5s) : '—'} unit={avg5s != null ? 'Hz' : undefined} />
      </View>
      <DisplayGuideButton onPress={helpAll} />

      {/* Live quality warnings ON the measurement screen (spec §6 required
          behavior) — same flags that will be stored on save. */}
      {flags.map((f) => (
        <Text key={f} style={styles.liveWarn}>
          ⚠ {WARNING_INFO[f].message} {WARNING_INFO[f].hint}
        </Text>
      ))}

      {/* Reset + Hold + Save controls. */}
      <View style={styles.controls}>
        <Pressable style={styles.ctrlBtn} onPress={reset} accessibilityRole="button" accessibilityLabel="Reset">
          <Text style={styles.ctrlText}>RESET</Text>
        </Pressable>
        <Pressable
          style={[styles.ctrlBtn, held && styles.ctrlBtnActive]}
          onPress={() => setHeld((h) => !h)}
          accessibilityRole="button"
          accessibilityState={{ selected: held }}
          aria-pressed={held}
          accessibilityLabel={held ? 'Release hold' : 'Hold'}
        >
          <Text style={[styles.ctrlText, held && styles.ctrlTextActive]}>{held ? 'HOLD ●' : 'HOLD'}</Text>
        </Pressable>
        {/* SAVE — enabled once there is a real measurement (Phase 2, spec §7). */}
        <Pressable
          style={[styles.ctrlBtn, justSaved && styles.ctrlBtnSaved, !stats && styles.ctrlBtnDisabled]}
          onPress={onSave}
          disabled={!stats}
          accessibilityRole="button"
          accessibilityState={{ disabled: !stats }}
          aria-disabled={!stats}
          accessibilityLabel="Save measurement"
        >
          <Text style={[styles.ctrlText, justSaved && styles.ctrlTextSaved]}>
            {justSaved ? 'SAVED ✓' : saveGate.label('SAVE')}
          </Text>
        </Pressable>
      </View>

      <Pressable onPress={onOpenLibrary} accessibilityRole="button" accessibilityLabel="View saved measurements">
        <Text style={styles.libraryLink}>VIEW SAVED MEASUREMENTS ›</Text>
      </Pressable>

      <Text style={styles.disclaimer}>{DISCLAIMER}</Text>
    </>
  );
}

/** BPM only means something at musical rates (the catalog promises it
 *  "when the rate is musical"). An audio-rate tone was printing BPM 14176
 *  (QA night 2026-09-01) — above this it reads as a dash. */
const BPM_MAX = 600;

export function FrequencyCounterScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { help, helpAll, sheet } = useToolHelp('freqcounter');
  const [mode, setMode] = useState<Mode | null>(null);
  useToolUsage('hzcounter'); // T-1 telemetry (this tool skips ToolInfo)
  const centerLockOpen = useCenterLockOpen();
  const vuTunerOpen = useVuTunerOpen();
  // The fullscreen overlays live in a MODULE-level store (bug hunt
  // 2026-09-29). Android BACK used to leave the tool with the overlay still
  // flagged open, so it re-opened itself on the next visit — an auto-appear
  // (Low-Light rule). BACK now closes whichever overlay is up, and leaving the
  // screen clears both flags.
  // Then, with no overlay up, BACK steps out of a mode to the mode menu — the
  // same step the header ‹ BACK takes (toddler pass 2026-09-30: Android BACK
  // skipped the menu and left the whole tool, the SPL digital-view rule).
  // …and only while this screen is in front (toddler pass 2 2026-09-30): VIEW
  // SAVED MEASUREMENTS / the Paywall push over a counter still in a mode, and
  // BackHandler runs the newest listener first — BACK there reset the hidden
  // counter's mode and returned true, so the pushed screen would not go back.
  const backFocused = useIsFocused();
  useEffect(() => {
    if (!backFocused) return;
    if (!centerLockOpen && !vuTunerOpen && mode == null) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (vuTunerOpen) closeVuTuner();
      else if (centerLockOpen) closeCenterLock();
      else setMode(null);
      return true;
    });
    return () => sub.remove();
  }, [backFocused, centerLockOpen, vuTunerOpen, mode]);
  useEffect(
    () => () => {
      closeCenterLock();
      closeVuTuner();
    },
    [],
  );
  // Every stack now pins orientation 'portrait_up' in its screenOptions (bug
  // hunt 2026-09-29, navOrientation.ts), and react-native-screens' route option
  // wins over expo's unlockOrientation(). So the tuner full screens, which
  // free-rotate, must also open the ROUTE option — same as SPL's readout.
  useEffect(() => {
    navigation.setOptions({ orientation: centerLockOpen || vuTunerOpen ? 'all' : restingOrientation('portrait_up') });
  }, [centerLockOpen, vuTunerOpen, navigation]);
  // Academy-gated extras (owner 2026-08-05): Light Pulse, LEARN/DEMO, and the
  // Saved Measurements library. Free accounts see them locked → Paywall.
  // Via useToolsLocked so the `resolved` hold lives in ONE place (entitlement
  // roll-out 2026-09-11): read straight off isMember, this first-painted the
  // 🔒 Light Pulse row, greyed LEARN/DEMO and the membership note at a paying
  // member — and a Saved-Measurements tap in that window dumped them on the
  // Paywall for the membership they already own.
  const isMember = !useToolsLocked();
  // LIGHT PULSE OPENS ONLY FOR 'open' (hunt 5, 2026-10-03). `isMember` above
  // is lock COPY (false only for a KNOWN non-member), so a failed membership
  // read let anyone pick the Academy-only Light Pulse mode. LEARN/DEMO and
  // the library are gated at their destinations; Light Pulse has none, so it
  // is gated here: 'checking' says "one moment" (final round C — a tap that
  // does nothing and says nothing reads as broken), 'unconfirmed' says why.
  const memberGate = useMemberGate();
  const pickMode = (m: Mode) => {
    if (m === 'light' && memberGate !== 'open' && memberGate !== 'locked') {
      if (memberGate === 'unconfirmed') notify('Membership not confirmed', MEMBERSHIP_NOT_CONFIRMED);
      else notify('One moment', 'Still checking your account. Try again in a moment.');
      return;
    }
    setMode(m);
  };

  // ONE open per navigation (hunt 6, 2026-10-03), ToolInfo's openOnce rule.
  // This tool skips ToolInfo, so its LEARN and DEMO — two different routes —
  // sit side by side here with no latch: two fingers pushed BOTH screens.
  const lastOpenRef = useRef(0);
  const openOnce = (go: () => void) => {
    const now = Date.now();
    if (now - lastOpenRef.current < 700) return;
    lastOpenRef.current = now;
    go();
  };

  const goBack = () => (mode ? setMode(null) : safeGoBack(navigation));
  const modeMeta = MODES.find((m) => m.key === mode) ?? null;
  // Saved Measurements is Academy-only — non-members route to the Paywall.
  const openLibrary = () =>
    isMember ? navigation.navigate('ToolLibrary', { toolKey: 'hzcounter' }) : navigation.navigate('Paywall');

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={goBack} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.backBtnText}>‹ BACK</Text>
        </Pressable>
        <View style={{ flexShrink: 1, flexGrow: 1 }}>
          {/* Tuner first (owner 2026-11-20), as on the hub tile. */}
          <Text style={styles.title} accessibilityRole="header">TUNER & FREQUENCY COUNTER</Text>
          <Text style={styles.subtitle}>{modeMeta ? modeMeta.name : 'Pitch Tuner · Hz Counter'}</Text>
        </View>
        <AccuracyNote compact detail="This tool runs on your phone’s UNCALIBRATED microphone and audio path — read it as RELATIVE (dBFS), for learning. For accurate, absolute measurements use a calibrated SPL meter, measurement mic, or a dedicated instrument." />
      </View>

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 32 + insets.bottom }]}>
        {mode == null ? (
          <ModeSelect
            onPick={pickMode}
            onLearn={() => openOnce(() => navigation.navigate('ToolLearn', { toolKey: 'hzcounter' }))}
            onDemo={() => openOnce(() => navigation.navigate('ToolDemo', { toolKey: 'hzcounter' }))}
            isMember={isMember}
            unconfirmed={memberGate === 'unconfirmed'}
            onUpgrade={() => navigation.navigate('Paywall')}
          />
        ) : mode === 'tap' ? (
          <TapMode help={help} helpAll={helpAll} onOpenLibrary={openLibrary} />
        ) : mode === 'sound' || mode === 'tuner' ? (
          // LIVE (engine build 2026-07-23): YIN pitch — numeric (Sound) or
          // musical (Tuner). Gates itself honestly when the engine is absent.
          <LivePitchMode kind={mode} help={help} helpAll={helpAll} onOpenLibrary={openLibrary} />
        ) : (
          // Light Pulse: camera-luma optical counter (ape-optical). Gates
          // itself honestly when the native module isn't in the build.
          <LightPulseMode blurb={modeMeta?.blurb ?? ''} help={help} helpAll={helpAll} />
        )}
      </ScrollView>
      {sheet}
      {/* Fullscreen displays — absolute-fill overlays at the screen root
          (never a Modal: SPL lessons 2026-08). ADV TUNER = CenterLock stage;
          ⛶ on the meter = the skinned VU tuner (owner 2026-09-10). */}
      {centerLockOpen ? <CenterLockTuner /> : null}
      {vuTunerOpen ? <VuTunerFullScreen /> : null}
    </View>
  );
}

/** The square ADVANCED TUNER key — the STATUS cell's height (owner 2026-10-23). */
const ADV_KEY = 75;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingBottom: 10 },
  backBtn: {
    borderWidth: 1,
    borderColor: '#3a3a3a',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 11,
    backgroundColor: '#161616',
  },
  backBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1, color: colors.textSecondary },
  title: { fontFamily: fonts.oswaldSemiBold, fontSize: 17, letterSpacing: 1.4, color: colors.textPrimary },
  subtitle: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: colors.textSub, marginTop: 1 },
  scroll: { padding: 16, paddingBottom: 32, gap: 14 },

  intro: { fontFamily: fonts.barlowRegular, fontSize: 15.5, lineHeight: 23, color: colors.textSecondary, ...readingText },

  // Mode selection buttons — large.
  modeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(95,217,196,.5)',
    backgroundColor: '#12181a',
    paddingVertical: 18,
    paddingHorizontal: 16,
  },
  modeName: { fontFamily: fonts.oswaldMedium, fontSize: 20, letterSpacing: 0.4, color: colors.textPrimary },
  modeBlurb: { fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19, color: colors.textSecondary, marginTop: 3, ...readingText },
  modeChevron: { fontFamily: fonts.oswaldSemiBold, fontSize: 26, color: '#5fd9c4' },
  // Locked (Academy-only) mode row — grayed, steel border.
  modeBtnLocked: { borderColor: '#3a3a3a', backgroundColor: '#141414', opacity: 0.6 },
  modeTextLocked: { color: colors.textSub },
  trainRow: { flexDirection: 'row', gap: 12, marginTop: 4 },

  // Big readout.
  readout: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 8, marginTop: 4 },
  readoutValue: { fontFamily: fonts.oswaldBold, fontSize: 64, color: '#5fd9c4', letterSpacing: 1 },
  readoutValueGreen: { color: colors.green }, // Sound/Tap Hz readout (owner 2026-08-05)
  readoutUnit: { fontFamily: fonts.oswaldSemiBold, fontSize: 22, color: colors.amberLabel },
  // Last-good hold (§1.7): dimmed, never presented as live.
  readoutDim: { opacity: 0.35 },
  holdNote: {
    fontFamily: fonts.barlowRegular,
    fontSize: 12.5,
    color: colors.textSub,
    textAlign: 'center',
    marginTop: -6,
  },

  // Tap target — green border + container (owner 2026-08-05).
  tapPad: {
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(55,224,95,.6)',
    backgroundColor: '#0d1710',
    paddingVertical: 34,
    alignItems: 'center',
    gap: 6,
  },
  tapPadHeld: { borderColor: 'rgba(255,180,0,.6)', backgroundColor: '#1a1409' },
  tapPadText: { fontFamily: fonts.oswaldBold, fontSize: 26, letterSpacing: 2, color: colors.textPrimary },
  tapPadHint: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: colors.textSub },

  // Results grid — 3 across.
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCell: {
    flexGrow: 1,
    flexBasis: '30%',
    minWidth: 96,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#131316',
    paddingVertical: 12,
    paddingHorizontal: 12,
    gap: 4,
  },
  // STATUS 2/3 · ADV TUNER 1/3 (owner 2026-09-10). The cell wrap is a row so
  // StatCell's own flexGrow fills it.
  statusRow: { flexDirection: 'row', gap: 10 },
  statusCellWrap: { flex: 1, flexDirection: 'row' },
  advBtnWrap: { width: ADV_KEY, justifyContent: 'center' },
  statLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 10, letterSpacing: 1.2, color: colors.textSub },
  statValue: { fontFamily: fonts.oswaldMedium, fontSize: 20, color: colors.textPrimary },
  statUnit: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, color: colors.amberLabel },

  controls: { flexDirection: 'row', gap: 12 },
  ctrlBtn: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#3a3a3a',
    backgroundColor: '#161616',
    paddingVertical: 14,
    alignItems: 'center',
  },
  ctrlBtnActive: { borderColor: 'rgba(255,180,0,.65)', backgroundColor: '#1a1409' },
  ctrlBtnSaved: { borderColor: 'rgba(91,255,133,.65)', backgroundColor: '#0d1710' },
  ctrlBtnDisabled: { opacity: 0.45 },
  ctrlText: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, letterSpacing: 1.4, color: colors.textSecondary },
  ctrlTextActive: { color: colors.amber },
  ctrlTextSaved: { color: '#5bff85' },
  libraryLink: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 12,
    letterSpacing: 1.4,
    color: '#4dd0e1',
    textAlign: 'center',
  },
  // Live quality warning line (spec §6) — house amber warning style.
  liveWarn: {
    fontFamily: fonts.barlowRegular,
    fontSize: 13,
    lineHeight: 18.5,
    color: colors.amber, ...readingText },
  // Tuner cents scale (engine build 2026-07-23) — real deviation, ±50¢.
  centsLabel: {
    fontFamily: fonts.mono,
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  centsLabelInTune: { color: '#5bff85' },

  // Tuner current display (compact; turns green in tune within ±1¢).
  tunerCurrent: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#101013',
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 6,
  },
  tunerCurrentInTune: { borderColor: colors.green, backgroundColor: 'rgba(55,224,95,.18)' },
  tunerNoteRow: { alignItems: 'center' },

  // Honest range/unit footnote under the stat grid.
  gridNote: { fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 17, color: colors.textMuted, ...readingText },
  centerLockRow: { alignItems: 'center', marginBottom: 6 },
  // Top-right corner of the note card (owner 2026-09-11); 44pt effective
  // target via padding + the wheel's own hit slop.
  // Top-LEFT corner, matching the RTA and Multimeter colour wheels (owner 2026-10-23).
  tunerWheel: { position: 'absolute', top: 8, left: 10, zIndex: 2, padding: 6 },
  // Tuner setup row (owner 2026-09-10): TUNING STANDARD · LOW-CUT · HIGH-CUT
  // buttons, each opening its compact choice tray below.
  cfgRow: { flexDirection: 'row', alignItems: 'stretch', gap: 8 },
  cfgBtn: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#101013',
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 2,
  },
  cfgBtnOn: { borderColor: 'rgba(95,217,196,.7)', backgroundColor: '#0f1a18' },
  cfgLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 1.2, color: colors.amberLabel },
  cfgValue: { fontFamily: fonts.mono, fontSize: 15, color: colors.textPrimary },
  cfgTray: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#0d0d10',
    padding: 10,
  },
  a4Chip: {
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#3a3a3a',
    backgroundColor: '#141414',
    paddingVertical: 5,
    paddingHorizontal: 9,
  },
  a4ChipOn: { borderColor: 'rgba(95,217,196,.7)', backgroundColor: '#0f1a18' },
  a4ChipText: { fontFamily: fonts.mono, fontSize: 12, color: colors.textSecondary },
  a4ChipTextOn: { color: '#5fd9c4' },

  // In-development card (Sound / Light).
  statusCard: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,180,0,.45)',
    backgroundColor: '#1a1409',
    padding: 14,
    gap: 8,
  },
  statusTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.6, color: colors.amber },
  statusBody: { fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19, color: colors.textSecondary, ...readingText },

  disclaimer: {
    fontFamily: fonts.barlowItalic,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.textMuted,
    marginTop: 6, ...readingText },
});
