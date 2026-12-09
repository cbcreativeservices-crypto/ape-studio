/**
 * hubPreviewEngine — ONE shared mic/DSP session + ONE shared tick for the
 * Tools & Analysis menu's live tile previews (owner order 2026-08-19: the hub
 * initializes the mic itself so the five live cards react immediately — an
 * explicit owner exemption to the spec §18 "user starts DSP" default; the
 * simulated cards never touch the engine).
 *
 * Architecture (dense-screen render rule 2026-08-15 + bridge rule ≤30 Hz):
 *   one useDspEngine lifecycle owner (this hook, mounted by ToolsHubScreen)
 *   → one 80 ms (~12.5 Hz) setInterval reading the synchronous JSI getters
 *   → a tiny external store the five mini renderers subscribe to
 *   (useSyncExternalStore), so a tick re-renders ONLY the minis, never the
 *   whole hub screen. NEVER one engine hook per tile: ApeDsp has no session
 *   refcount — any instance's teardown would kill capture for all of them.
 *
 * Lifecycle: capture force-stops on hub blur/unmount (useDspEngine built-in),
 * on app background (AppState), and explicitly right before a tile navigates
 * (stopForNavigation — deterministic handoff so the opened tool's own
 * useToolAutoStart never races the hub teardown). It resumes automatically on
 * refocus/foreground. 'denied' never re-prompts: resume only fires from
 * 'idle', so a refused mic leaves the cards in their static resting state
 * (the tools' own EngineGate remains the recovery surface).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, PermissionsAndroid, Platform } from 'react-native';
import { useFocusEffect, useIsFocused, useNavigation } from '@react-navigation/native';
import {
  ApeDsp,
  type BandsFrame,
  type EngineConfig,
  type MeterFrame,
  type PitchFrame,
  type SpectrumMeta,
  type WaveBucket,
} from '../../../modules/ape-dsp';
import { useDspEngine, type EngineState } from '../../features/tools/engine/useDspEngine';
import { releaseMicNow } from '../../features/tools/engine/micSession';
// Dev-only capture marks (2026-09-13). The tiles resting when frames stop is
// correct; WHY frames stop on a healthy phone is not understood, and the
// flicker the owner reported is that restart seen from the outside.
import { markHubCaptureTick, markHubLive, markHubWatchdog } from '../../features/tools/devTiming';

/** ~12.5 Hz shared tick — inside the user-approved 12–24 fps preview band and
 *  the ≤30 Hz bridge rule (native frames refresh ~20 Hz; faster reads repeat). */
export const HUB_TICK_MS = 80;
/** Spectrogram pushes a column every 2nd tick (160 ms ≈ 6.3 col/s — matches the
 *  MultiMeter mini's ~5.5 col/s cadence). */
const SPECTRO_EVERY = 2;
export const SPECTRO_COLS = 46; // ≈7.4 s of history at 160 ms/col
export const SPECTRO_ROWS = 24; // log rows 50 Hz–16 kHz, low freq = row 0
const SPECTRO_F_MIN = 50;
const SPECTRO_F_MAX = 16000;
/** Fixed absolute color window (owner 2026-08-14): 0 dBFS anchor, 60 dB range —
 *  never re-anchored to the live signal, matching SpectrogramScreen's default. */
const SPECTRO_FLOOR_DB = -60;
const SPECTRO_RANGE_DB = 60;

/** One spectrogram column: t01 level per row (0 silence → 1 = 0 dBFS). */
export type HubSpectroCol = number[];

/** Newest waveform buckets the previews consume (3 s window) — the facade
 *  decode is capped here instead of materializing the whole native ring. */
export const HUB_WAVE_BUCKETS = 60;

export type HubPreviewData = {
  tick: number;
  meter: MeterFrame | null;
  bands: BandsFrame | null;
  /** Live YIN pitch (freq/confidence/voiced/levelDb) — drives the real-time
   *  tuner mini. */
  pitch: PitchFrame | null;
  /** Raw waveform ring, NEWEST-FIRST (ApeDsp.getWaveform contract). */
  wave: WaveBucket[];
  /** Rolling spectrogram history, oldest → newest. Reference changes only when
   *  a column lands, so raster rebuilds stay at ~6 Hz. */
  spectroCols: HubSpectroCol[];
};

const EMPTY: HubPreviewData = { tick: 0, meter: null, bands: null, pitch: null, wave: [], spectroCols: [] };

let data: HubPreviewData = EMPTY;
const subs = new Set<() => void>();

export function getHubPreview(): HubPreviewData {
  return data;
}
export function subscribeHubPreview(fn: () => void): () => void {
  subs.add(fn);
  return () => {
    subs.delete(fn);
  };
}
function emit(next: HubPreviewData) {
  data = next;
  subs.forEach((fn) => fn());
}

/** One engine config serving every live mini (MultiMeter's proven combo): the
 *  8192 FFT keeps all 31 third-octave bands resolvable, spectrumEnabled feeds
 *  both the bands frame and the raw spectrum, waveform feeds the scopes.
 *  Module-level so the reference is stable (useDspEngine start() closes over it). */
const HUB_ENGINE_CFG: EngineConfig = {
  fftSize: 8192,
  fraction: 3,
  spectrumEnabled: true,
  waveformEnabled: true,
  pitchEnabled: true, // real-time tuner mini
  bandAvgAlpha: 0.8,
};

/** Per-(sampleRate,fftSize,bins) row → FFT-bin ranges for the mini spectrogram
 *  (SpectrogramScreen's buildRowBins idiom at preview resolution). */
let rowBinsKey = '';
let rowBins: { lo: number; hi: number }[] = [];
function ensureRowBins(meta: SpectrumMeta): { lo: number; hi: number }[] {
  const key = `${meta.sampleRate}/${meta.fftSize}/${meta.bins}`;
  if (key === rowBinsKey) return rowBins;
  const hzPerBin = meta.sampleRate / meta.fftSize;
  const out: { lo: number; hi: number }[] = [];
  for (let r = 0; r < SPECTRO_ROWS; r++) {
    const f0 = SPECTRO_F_MIN * Math.pow(SPECTRO_F_MAX / SPECTRO_F_MIN, r / SPECTRO_ROWS);
    const f1 = SPECTRO_F_MIN * Math.pow(SPECTRO_F_MAX / SPECTRO_F_MIN, (r + 1) / SPECTRO_ROWS);
    // Edge semantics match the full SpectrogramScreen (ceil low edge so a row
    // never borrows energy from below it; degenerate rows collapse to the
    // nearest real bin) — the mini must never show energy the real tool won't.
    let lo = Math.max(1, Math.ceil(f0 / hzPerBin));
    let hi = Math.min(meta.bins - 1, Math.floor(f1 / hzPerBin));
    if (hi < lo) {
      const center = Math.max(1, Math.min(meta.bins - 1, Math.round(((f0 + f1) / 2) / hzPerBin)));
      lo = center;
      hi = center;
    }
    out.push({ lo, hi });
  }
  rowBinsKey = key;
  rowBins = out;
  return out;
}

export type HubPreview = {
  /** True while frames are flowing — live minis mount only then. */
  engineLive: boolean;
  /** Hub focused + app foregrounded — the simulated cards animate only then. */
  active: boolean;
  /** Call right before navigating into a tool: deterministic mic handoff. */
  stopForNavigation: () => void;
  /** The mic was refused or there is no capture here — the live tiles show
   *  their still pictures and must say so ("MIC OFF · DEMO", toddler hunt
   *  2026-10-14 #29). */
  micOff: boolean;
};

/** Engine states in which the hub can never show a live reading. */
export function micOffState(state: EngineState): boolean {
  return state === 'denied' || state === 'absent' || state === 'spike' || state === 'error';
}

/** Dev guard: the module store assumes ONE mounted hub (ApeDsp itself is a
 *  refcount-free singleton, so two hubs would kill each other's capture). */
let hubMountCount = 0;

/** Longest the hub waits for the slide back from a tool to finish before it
 *  wakes its tiles anyway (useHubPreviewEngine, FOCUS, SETTLED). */
export const HUB_WAKE_FALLBACK_MS = 500;

/** Gap between two tiles' live displays waking after BACK (useTileWake). */
export const HUB_TILE_WAKE_STEP_MS = 90;

/** How long tile `index` (reading order) waits before its live display wakes
 *  again after BACK: the top tiles first, one tile per step. */
export function hubTileWakeDelayMs(index: number): number {
  return Math.max(0, Math.floor(index)) * HUB_TILE_WAKE_STEP_MS;
}

/**
 * ONE TILE AT A TIME (owner 2026-12-09, "the hub is busy for a second after
 * BACK"). When the hub woke after the slide back (FOCUS, SETTLED below), all
 * four live displays mounted in ONE React update (measured 1.0-1.2 s on the
 * Pixel), so a tap in that second felt dead. A tile's live display now wakes
 * in its own macrotask, hubTileWakeDelayMs(index) after the hub does, so a
 * tap is handled between two tiles. Turning off is never deferred (the hub
 * leaving, the mic going away), and the FIRST time a tile goes live it does
 * so at once, exactly as before: only a re-wake is spread out.
 */
export function useTileWake(on: boolean, index: number): boolean {
  const [woken, setWoken] = useState(false);
  const hadOnRef = useRef(false);
  useEffect(() => {
    if (!on) {
      setWoken(false);
      return undefined;
    }
    if (!hadOnRef.current) {
      hadOnRef.current = true;
      setWoken(true);
      return undefined;
    }
    const t = setTimeout(() => setWoken(true), hubTileWakeDelayMs(index));
    return () => clearTimeout(t);
  }, [on, index]);
  return on && (woken || !hadOnRef.current);
}

export function useHubPreviewEngine(): HubPreview {
  // FOCUS, SETTLED (owner 2026-12-08, "BACK from a tool takes over a second"):
  // `useIsFocused()` turns true inside the SAME React update that starts the
  // slide back from a tool, and every tile's display rebuilt in that update
  // (measured 720-780 ms on the Pixel), so the slide waited about a second
  // before it moved. The hub now wakes up when the slide has finished
  // (transitionEnd), or after HUB_WAKE_FALLBACK_MS if that event never comes;
  // the tiles rebuild after the student can already see the hub. (One
  // macrotask later was tried first: still 0.3-0.85 s, the rebuild landed
  // inside the slide.) Leaving is not deferred: a pushed tool must never share
  // the mic with a hub that still thinks it is in front. The first open is not
  // deferred either (the state starts at the focus the hub mounts with).
  const navigation = useNavigation();
  const focusedNow = useIsFocused();
  const [isFocused, setSettledFocus] = useState(focusedNow);
  useEffect(() => {
    if (!focusedNow) {
      setSettledFocus(false);
      return undefined;
    }
    let done = false;
    const wake = () => {
      if (done) return;
      done = true;
      setSettledFocus(true);
    };
    const off = (navigation as unknown as { addListener: (e: 'transitionEnd', cb: () => void) => () => void }).addListener('transitionEnd', wake);
    const t = setTimeout(wake, HUB_WAKE_FALLBACK_MS);
    return () => {
      done = true;
      off();
      clearTimeout(t);
    };
  }, [focusedNow, navigation]);
  // 'inactive' (iOS permission alert, call banner, app-switcher peek) is NOT
  // backgrounding — treating it as such would tear the session down mid-prompt.
  const [appActive, setAppActive] = useState(AppState.currentState !== 'background');
  // Lifecycle-only consumer (poll: {}) — we run our own shared tick below.
  // freshStart: on resume the hub fully restarts capture rather than adopting
  // the warm stream, so returning to the tools menu can never show frozen
  // previews from a stream iOS reports as running but has stopped feeding
  // (rev 24). The hub→tool handoff still adopts (the tool omits freshStart).
  const { state, start, stop } = useDspEngine(HUB_ENGINE_CFG, {}, { freshStart: true });
  // NAV LOCK IS STATE, NOT A REF (owner 2026-09-17: "returning to the audio
  // tools menu the readouts go static").
  //
  // It guards the auto-start effect below but was cleared from useFocusEffect,
  // OUTSIDE that effect's dependency list. A ref change re-renders nothing, so
  // once the lock was set on navigating to a tool, the ordering on return
  // decided everything: if the auto-start effect evaluated while the lock was
  // still set it bailed, and clearing the lock afterwards could not re-run it —
  // no dependency had changed. The hub then sat at 'idle' with static artwork
  // until something else happened to change isFocused/appActive/state.
  // As state, clearing it re-runs the effect and previews resume deterministically.
  const [navLocked, setNavLocked] = useState(false);
  // One dead-capture recovery attempt per focus session (watchdog below).
  const deadRetryRef = useRef(false);

  useEffect(() => {
    hubMountCount++;
    if (__DEV__ && hubMountCount > 1) {
      console.warn('[hubPreviewEngine] Two ToolsHub instances mounted — the shared mic session cannot serve both.');
    }
    return () => {
      hubMountCount--;
    };
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setAppActive(s !== 'background'));
    return () => sub.remove();
  }, []);

  // Backgrounding releases the mic (spec §18 spirit); foreground resumes below.
  // Gated on 'running': never kill an in-flight 'starting' (the OS permission
  // dialog itself moves AppState — stopping mid-prompt would both swallow the
  // 'denied' result and re-prompt in a loop), and never fire the GLOBAL
  // ApeDsp.stop() while a pushed tool owns the session (hub is 'idle' then).
  //
  // ⛔ AND THE RELEASE IS HARD, NOW (Sentry APE-STUDIO-T, iPad, build 27):
  // stop() alone only SCHEDULES the native stop behind micSession's 1.5 s
  // warm window. iOS froze that timer when it suspended the app, and the stop
  // ran eight minutes later against a torn-down audio session — a native
  // crash in AVAudioEngine. The tools' own background handler already did
  // stop() + releaseMicNow(); the hub now does the same.
  useEffect(() => {
    if (!appActive && state === 'running') {
      stop();
      releaseMicNow();
    }
  }, [appActive, state, stop]);

  // Regaining focus clears the locks so previews resume on return.
  useFocusEffect(
    useCallback(() => {
      setNavLocked(false);
      deadRetryRef.current = false;
      return undefined;
    }, []),
  );

  // Auto-start on entry + auto-resume on refocus/foreground (owner 2026-08-19).
  // Fires ONLY from 'idle', so a denied/absent/spike/error engine never loops
  // the OS permission prompt — those states rest on the static artwork. The
  // small defer lets a popped tool screen's deferred unmount teardown (its
  // global ApeDsp.stop() at pop-animation end) land BEFORE our start, instead
  // of after it (which would leave us 'running' on a dead session).
  useEffect(() => {
    if (!(isFocused && appActive && state === 'idle' && !navLocked)) return undefined;
    const t = setTimeout(() => start(), 400);
    return () => clearTimeout(t);
  }, [isFocused, appActive, state, start, navLocked]);

  // DENIED, THEN ALLOWED (toddler P1 2026-12-01). The auto-start above never
  // fires from 'denied' (no prompt loops) — but nothing else ever left it
  // either, so a learner who refused the mic here, then allowed it from a
  // tool's ALLOW MICROPHONE / OPEN SETTINGS, came back to tiles still reading
  // "MIC OFF · DEMO" over a working mic until the hub was rebuilt. On each
  // return (focus or foreground) ask the OS SILENTLY whether the mic is now
  // allowed, and only then start — never a prompt, and a still-refused mic
  // never flickers the tiles through 'starting'. Android: PermissionsAndroid
  // (EngineGate's check). iOS: expo-audio's read-only recording-permission
  // status (the same AVAudioSession record permission ApeDsp asks for; already
  // in every build — the lab players use it), required lazily.
  //
  // ERROR, THEN WORKING (toddler P2 2026-12-02; checker: through this SAME
  // silent read). 'error' (mic held by a call or another app, the 12 s open
  // watchdog) was never left either, so the tiles kept "MIC OFF · DEMO" over
  // a mic the tools were using fine until the hub was rebuilt. It shares this
  // block, not a blind start(): the watchdog can fire while an Android
  // permission prompt is still unanswered, and a blind retry after a later
  // refusal would ask the OS again — a prompt on a plain return to the hub.
  useEffect(() => {
    if (!(isFocused && appActive && (state === 'denied' || state === 'error'))) return undefined;
    let alive = true;
    // Same 400 ms defer as the idle auto-start above: a popped tool's deferred
    // unmount teardown (its global ApeDsp.stop()) must land BEFORE this start.
    let t: ReturnType<typeof setTimeout> | null = null;
    const startIfGranted = (granted: boolean) => {
      if (alive && granted) t = setTimeout(() => { if (alive) void start(); }, 400);
    };
    if (Platform.OS === 'android') {
      PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO)
        .then(startIfGranted)
        .catch(() => {});
    } else if (Platform.OS === 'ios') {
      try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const audio = require('expo-audio') as { getRecordingPermissionsAsync?: () => Promise<{ granted: boolean }> };
        void audio
          .getRecordingPermissionsAsync?.()
          .then((p) => startIfGranted(!!p?.granted))
          .catch(() => {});
      } catch {
        /* no status to read — stay on the honest MIC OFF tiles */
      }
    }
    return () => {
      alive = false;
      if (t) clearTimeout(t);
    };
    // `state` only gates; re-running on its own changes would retry a fresh
    // 'denied' at once — one try per return is the rule.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFocused, appActive]);

  const stopForNavigation = useCallback(() => {
    setNavLocked(true);
    stop();
  }, [stop]);

  const running = state === 'running';
  const live = running && isFocused && appActive;

  // Dev-only: name the reason the displays rest, so an expected pause (the
  // owner switched apps) is never mistaken for the fault being hunted.
  useEffect(() => {
    markHubLive(live, { running, focused: isFocused, foreground: appActive });
  }, [live, running, isFocused, appActive]);

  // The ONE shared tick. Gated on focus + foreground so nothing polls or
  // re-renders behind a pushed tool screen (the DosimeterChip lesson).
  useEffect(() => {
    if (!live) return undefined;
    let tick = 0;
    let lastSpectroSeq = -1;
    let stalledTicks = 0;
    let cols: HubSpectroCol[] = [];
    const id = setInterval(() => {
      tick++;
      // Dead-capture watchdog (§1.7 — never present frozen frames as live):
      // an externally killed session (a popped tool's late global stop, a call
      // that didn't resume) leaves us 'running' with stalled frames. Recover
      // once per focus by cycling stop → auto-resume; if capture stays dead,
      // lock and rest on the static artwork.
      const wd = ApeDsp.getMeterFrame();
      // ONE verdict, used by the watchdog and reported by the dev mark, so the
      // log can never describe a different condition from the one that fired.
      const stalled = !!wd && (!wd.running || wd.captureStalled);
      if (stalled) stalledTicks++;
      else stalledTicks = 0;
      markHubCaptureTick(
        stalled,
        !wd ? 'no meter frame' : !wd.running ? 'engine reports not running' : 'captureStalled',
      );
      if (stalledTicks > 12) {
        if (!deadRetryRef.current) {
          deadRetryRef.current = true;
          markHubWatchdog('retry', stalledTicks);
          stop();
          return;
        }
        if (stalledTicks > 60) {
          setNavLocked(true);
          markHubWatchdog('lock', stalledTicks);
          stop();
          return;
        }
      }
      // STALLED ⇒ REST, NOT FROZEN (toddler pass 3 2026-09-30). Until the
      // watchdog above acts (~1 s, and up to ~5 s once its one retry is spent)
      // this went on emitting the dead engine's LAST frame — the SPL needle
      // held a plausible level and the scopes a frozen trace, dressed as live.
      // Emit the empty store instead (the minis' own at-rest state) and start
      // the spectrogram fresh so a gap is never stitched into its history.
      if (stalled) {
        cols = [];
        if (data !== EMPTY) emit(EMPTY);
        return;
      }
      let spectroCols = data.spectroCols;
      if (tick % SPECTRO_EVERY === 0) {
        const meta = ApeDsp.getSpectrumMeta();
        const spec = ApeDsp.getSpectrum();
        if (meta && meta.bins > 0 && spec.length >= meta.bins && meta.sequence !== lastSpectroSeq) {
          lastSpectroSeq = meta.sequence;
          const bins = ensureRowBins(meta);
          const col: number[] = new Array(SPECTRO_ROWS);
          for (let r = 0; r < SPECTRO_ROWS; r++) {
            const { lo, hi } = bins[r];
            let vMax = -200;
            for (let b = lo; b <= hi; b++) if (spec[b] > vMax) vMax = spec[b];
            const t = (vMax - SPECTRO_FLOOR_DB) / SPECTRO_RANGE_DB;
            col[r] = t <= 0 ? 0 : t >= 1 ? 1 : t;
          }
          cols = cols.length >= SPECTRO_COLS ? [...cols.slice(1), col] : [...cols, col];
          spectroCols = cols;
        }
      }
      emit({
        tick,
        meter: wd,
        bands: ApeDsp.getBandsFrame(),
        pitch: ApeDsp.getPitchFrame(),
        wave: ApeDsp.getWaveform(HUB_WAVE_BUCKETS),
        spectroCols,
      });
    }, HUB_TICK_MS);
    return () => {
      clearInterval(id);
      emit(EMPTY); // fresh history next session — no stale spectrogram ghosts
    };
  }, [live, stop]);

  return { engineLive: live, active: isFocused && appActive, stopForNavigation, micOff: micOffState(state) };
}
