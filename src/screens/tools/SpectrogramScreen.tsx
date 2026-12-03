/**
 * SpectrogramScreen — Spectrogram, LIVE View 1 + freeze/snapshot (View 2 seed).
 * Spec of record: docs/APE_AUDIO_TOOLS_SPEC_2026_07_23.md §12 (views, controls,
 * required warnings) + §6 quality flags + §7 saved snapshots. Engine build
 * 2026-07-23 (ape-dsp): renders REAL fine-spectrum frames only — never a
 * simulated column (measurement-tools §1.7). Honesty rules embodied here:
 *  - all levels are dBFS, uncalibrated, and labeled so (never dB SPL);
 *  - the colormap is FIXED: 0 dBFS at the top of the scale, the selected
 *    dynamic range below it (owner 2026-08-14 — supersedes the old
 *    observed-max RELATIVE colormap so a later loud event NEVER recolours
 *    already-drawn history); the legend prints the fixed dB endpoints;
 *  - FREEZE stops the scrolling history only; capture keeps running and is
 *    said so on screen — nothing pretends to be paused that isn't;
 *  - capture starts only on the explicit START press; the hook stops capture
 *    on unmount (spec §18).
 *
 * HI-RES RASTER (owner directive 2026-07-29) — 128 log-spaced frequency rows
 * (50 Hz–16 kHz) × 160 time columns at 8 columns/s (125 ms/col ≈ 20 s of
 * history), MIDI-velocity rainbow colormap (deep blue → cyan → green → yellow
 * → orange → red; near-silence stays near-black/deep blue), quantized to 32
 * color buckets.
 *
 * Perf-by-construction (A13 budget, RN SVG): a 128×160 per-cell Rect grid
 * (20,480 nodes rebuilt per poll) would die — instead each COLUMN is a memoized
 * component that batches its 128 cells into at most 32 <Path> nodes (one per
 * quantized color bucket present; contiguous equal-bucket runs merge into one
 * stroke segment — real audio columns typically land at ~6–16 paths). Columns
 * are keyed by a monotonic id at a fixed virtual x; scrolling is ONE translate
 * update on the parent <G> per poll, so history columns stay frozen — per-poll
 * work is: build 1 new column (≤32 small paths), unmount the oldest, move the
 * <G>. Total steady-state SVG nodes ≈ 160 cols × ~6–16 paths ≈ 1–2.5k
 * (worst-case bound 160 × 32 = 5,120) + ~8 static grid/frame nodes. History
 * only rebuilds wholesale when the user changes the dynamic range (the colour
 * scale is otherwise fixed at 0 dBFS, so history never recolours) — a one-time
 * ~20k-run pass, never per-poll. The 15 Hz meter poll never re-renders the SVG
 * (React.memo keyed by the history reference); the 8 Hz column push touches
 * only the pieces above.
 */
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BACK_HIT_SLOP } from '../../components/backHitSlop';
import { Dimensions, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { fitValue } from '../../theme/legibility';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as Crypto from 'expo-crypto';
import Svg, { Line, Rect } from 'react-native-svg';
import { AlphaType, Canvas, ColorType, Image as SkiaImage, Skia } from '@shopify/react-native-skia';
import { ApeDsp, type EngineConfig } from '../../../modules/ape-dsp';
import { GlassButton } from '../../components/GlassButton';
import { frameIsLive, useDspEngine, useToolAutoStart } from '../../features/tools/engine/useDspEngine';
import { saveMeasurement } from '../../features/tools/measure/measurementStore';
import { useSaveLatch } from '../../features/tools/measure/saveLatch';
import { evaluateQuality } from '../../features/tools/measure/quality';
import { WARNING_INFO, type WarningFlag } from '../../features/tools/measure/types';
import { BACK_GLYPH_MAX_SCALE, colors, fonts } from '../../theme/tokens';
import { useFullScreenGate, useSaveGate } from './ToolLockUi';
import { FsChooser, FsKey, ToolFullScreenView, fsTextScale, useToolFullScreen, type FsChoiceSection } from './ToolFullScreen';
import { BezelReadouts } from '../lab/rack/BezelReadouts';
import type { BezelItem } from '../lab/rack/rackTypes';
import { AccuracyNote } from '../../components/AccuracyNote';
import { heatColor, levelColorForDb } from '../../features/tools/levelColor';
// The raster maths, the colour ramp and the log frequency axis live in ONE
// place so a SAVED snapshot redraws as the same picture this screen shows —
// see the module docblock.
import {
  buildRasterImage,
  CELL_CENTERS_HZ,
  CELL_FLOOR_DB,
  FIXED_ANCHOR_DB,
  FREQ_LABELS,
  freqFraction,
  LOG_MIN,
  LOG_SPAN,
  ROWS,
} from '../../features/tools/measure/spectrogramRaster';
import { EngineGate } from './EngineGate';
import { useToolHelp, HelpHead, DisplayGuideButton, readoutKey } from '../../features/lab/guidedLessons';
import type { RootStackParamList } from '../../navigation/types';
import { readingText } from '../../theme/readingColumn';
import { isTabletWindow } from '../../theme/tablet';
import { safeGoBack } from '../../lib/safeGoBack';

type Props = NativeStackScreenProps<RootStackParamList, 'SpectrogramLive'>;

const FFT_SIZE = 4096;
const FFT_PRESET = 'hann-4096'; // engine analysis window preset (payload/settings id)
const SPECTRO_POLL_MS = 125; // 8 Hz column cadence — deliberately NOT the meter poll
const HISTORY_COLS = 160; // rolling columns → 160 × 0.125 s = 20 s
/** Dynamic-range chips — dB below the color anchor (display scale only;
 *  no engine setting changes, no settings epoch). */
const DYN_RANGES = [40, 60, 80] as const;

const GRID_H = 256; // grid pixel height; each of the 128 rows is 2 px tall
/** Frequency → y within a grid `h` px tall (log axis, low frequencies at the
 *  bottom). The inline grid is GRID_H; the full screen passes its own. */
const yForHz = (hz: number, h: number = GRID_H) => freqFraction(hz) * h;

const fmtDb = (v: number | null | undefined) =>
  v != null && Number.isFinite(v) ? `${(Math.abs(v) < 0.05 ? 0 : v) > 0 ? '+' : ''}${(Math.abs(v) < 0.05 ? 0 : v).toFixed(1)}` : '—';

/** Per-row FFT bin ranges for the current (sampleRate, fftSize) — computed
 *  once per meta change, not per column. Each display row reads the REAL bins
 *  whose frequencies fall in its log span (max of bins); a low-frequency row
 *  narrower than one bin reads the single bin containing its center — always
 *  a real measured bin (the FFT's true resolution repeats across the rows it
 *  covers), never interpolated or fabricated. */
function buildRowBins(sampleRate: number, fftSize: number, bins: number): Int32Array {
  const hzPerBin = sampleRate / fftSize;
  const map = new Int32Array(ROWS * 2);
  for (let r = 0; r < ROWS; r++) {
    const fLo = Math.exp(LOG_MIN + (LOG_SPAN * r) / ROWS);
    const fHi = Math.exp(LOG_MIN + (LOG_SPAN * (r + 1)) / ROWS);
    let lo = Math.max(1, Math.ceil(fLo / hzPerBin));
    let hi = Math.min(bins - 1, Math.floor(fHi / hzPerBin));
    if (lo > hi) {
      const c = Math.min(bins - 1, Math.max(1, Math.round(Math.sqrt(fLo * fHi) / hzPerBin)));
      lo = c;
      hi = c;
    }
    map[r * 2] = lo;
    map[r * 2 + 1] = hi;
  }
  return map;
}

type SpectroColumnData = { id: number; cells: number[]; max: number };

/** Downsample one REAL fine-spectrum frame (dBFS per FFT bin) to the 128
 *  log-spaced rows via the precomputed bin map. A row with nothing above the
 *  floor stays at CELL_FLOOR_DB (honest "no energy registered"). */
function downsampleColumn(spec: Float32Array, rowBins: Int32Array): { cells: number[]; max: number } {
  const cells = new Array<number>(ROWS);
  let max = CELL_FLOOR_DB;
  for (let r = 0; r < ROWS; r++) {
    let v = -Infinity;
    const hi = rowBins[r * 2 + 1];
    for (let i = rowBins[r * 2]; i <= hi; i++) if (spec[i] > v) v = spec[i];
    const clamped = Number.isFinite(v) && v > CELL_FLOOR_DB ? v : CELL_FLOOR_DB;
    cells[r] = clamped;
    if (clamped > max) max = clamped;
  }
  return { cells, max };
}

function StatCell({
  label,
  value,
  unit,
  help,
  peak,
  levelDb,
}: {
  label: string;
  value: string;
  unit?: string;
  help?: (key: string) => void;
  /** Peak text readout (owner 2026-07-31): the top peak number always prints RED. */
  peak?: boolean;
  /** When finite, colour the value on the amplitude ramp by this dB level
   *  (louder = red, quieter = blue) instead of the flat peak red (owner
   *  2026-08-12) — the number reads level like every meter. */
  levelDb?: number | null;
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
      <Text
        style={[
          styles.statValue,
          levelDb != null && Number.isFinite(levelDb) ? { color: levelColorForDb(levelDb) } : peak && styles.statValuePeak,
        ]}
      >
        {value}
        {unit ? <Text style={styles.statUnit}> {unit}</Text> : null}
      </Text>
    </Pressable>
  );
}

function Chip({ label, active, onPress, a11yLabel }: { label: string; active: boolean; onPress: () => void; a11yLabel?: string }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel ?? label}
      accessibilityState={{ selected: active }}
      aria-pressed={active}
      style={[styles.chip, active && styles.chipActive]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

/** The 128×160 raster. React.memo keyed by the history REFERENCE: the 15 Hz
 *  meter poll re-renders the parent but props are unchanged, so this SVG only
 *  reconciles when a new column lands (8 Hz) or the scale/anchor changes —
 *  and reconciling means ONE new memoized column plus a <G> translate. */
const SpectrogramGrid = memo(function SpectrogramGrid({
  history,
  anchor,
  dynRange,
  width,
  speed,
  height = GRID_H,
}: {
  history: SpectroColumnData[];
  anchor: number;
  dynRange: number;
  width: number;
  speed: number;
  /** Grid height — GRID_H inline, the free height in the full screen. */
  height?: number;
}) {
  // The whole history is one image; it rebuilds only when a new column lands
  // (8 Hz) or the dynamic range changes — never on the 15 Hz meter poll (memo).
  const img = useMemo(
    () => (history.length === 0 ? null : buildRasterImage(history.map((c) => c.cells), anchor, dynRange)),
    [history, anchor, dynRange],
  );
  // An SkImage is NATIVE memory behind a JS handle; at 8 columns/s this screen
  // was minting a fresh ~80 KB raster every 125 ms and leaving every one of them
  // for the GC. Release each one explicitly as soon as it is superseded, and on
  // unmount.
  //
  // WHY THIS IS SAFE TO DISPOSE (verified against @shopify/react-native-skia
  // 2.6.2 in node_modules, not from memory):
  //  • dispose() on an SkImage is JsiSkWrappingSkPtrHostObject::releaseResources
  //    → setObject(nullptr): it drops THIS handle's sk_sp ref only. The recorded
  //    SkPicture the native view is drawing holds its own sk_sp, and
  //    RNSkPictureRenderer::performDraw copies that sk_sp before handing it to
  //    the render thread — so a draw already in flight cannot be pulled out from
  //    under. Disposal here is a refcount decrement, never a free.
  //  • The only way a disposed image bites is JS-side: a LATER replay reading it
  //    out of the scene-graph props would hit validateObject()'s "Attempted to
  //    access a disposed object". That cannot happen for the image this cleanup
  //    releases. Skia's HostConfig calls container.redraw() from
  //    resetAfterCommit — synchronously inside the Canvas's own useLayoutEffect
  //    — so by the time this PASSIVE effect's cleanup runs, the commit that
  //    replaced `img` has already re-recorded the picture from the NEW image,
  //    and the old handle is unreachable from the tree.
  //  • On unmount the Canvas's effect calls root.unmount(), which reconciles the
  //    children away; the final redraw records an empty tree and reads no image.
  //  • This is narrower than the jogRaster.ts cache, which is deliberately left
  //    undisposed: those images are handed out to callers this module cannot
  //    see, so it cannot prove nobody will read them again. Here the image never
  //    leaves this component.
  useEffect(() => () => img?.dispose(), [img]);
  if (width <= 0 || history.length === 0) return null;
  const GH = height;
  // Each column is `speed`× wider → the waterfall scrolls `speed`× faster and
  // shows ~HISTORY_COLS/speed columns; the rest scroll off the (clipped) left.
  const colW = (width / HISTORY_COLS) * speed;
  const imgW = history.length * colW;
  const imgX = width - imgW; // newest column flush to the right edge
  const colsPer5s = 5000 / SPECTRO_POLL_MS; // 5 s of real time in columns (cadence is fixed)
  return (
    <View style={{ width, height: GH }}>
      {/* Smooth raster — one Skia SkImage, bilinear-scaled to the chart. */}
      <Canvas style={StyleSheet.absoluteFill}>
        {img ? <SkiaImage image={img} x={imgX} y={0} width={imgW} height={GH} fit="fill" /> : null}
      </Canvas>
      {/* Subtle static grid — frequency decades + 5 s time marks — over the raster. */}
      <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={width} height={GH} style={StyleSheet.absoluteFill}>
        {FREQ_LABELS.map((l) => (
          <Line
            key={l.text}
            x1={0}
            x2={width}
            y1={yForHz(l.hz, GH)}
            y2={yForHz(l.hz, GH)}
            stroke="#4a4a58"
            strokeWidth={1}
            strokeDasharray="3 5"
            strokeOpacity={0.55}
          />
        ))}
        {[1, 2, 3].map((k) => (
          <Line
            key={k}
            x1={width - k * colsPer5s * colW}
            x2={width - k * colsPer5s * colW}
            y1={0}
            y2={GH}
            stroke="#3c3c48"
            strokeWidth={1}
            strokeDasharray="3 5"
            strokeOpacity={0.55}
          />
        ))}
        <Rect x={0.5} y={0.5} width={width - 1} height={GH - 1} stroke="#26262c" strokeWidth={1} fill="none" />
      </Svg>
    </View>
  );
});

export function SpectrogramScreen({ navigation }: Props) {
  const { help, helpAll, sheet } = useToolHelp('spectrogram');
  const insets = useSafeAreaInsets();

  // Ref-stable config (house pattern): useDspEngine's start() closes over the
  // object we pass on mount. No live engine-setting changes on this screen —
  // dynamic range is a pure display scale.
  const cfg = useRef<EngineConfig>({ fftSize: FFT_SIZE, spectrumEnabled: true }).current;
  const { state, frames, start, stop, lastError, noSignal, meterFlags } = useDspEngine(cfg, { meter: true });

  const [history, setHistory] = useState<SpectroColumnData[]>([]);
  // iPad (owner 2026-10-09: the iPad mic "barely registers"): iPad mics give a
  // much lower raw level in measurement mode, so a tablet opens on the widest
  // range to show quieter sound. Display only — the dB values are unchanged.
  const [dynRange, setDynRange] = useState<number>(() => {
    const { width, height } = Dimensions.get('window');
    return isTabletWindow(width, height) ? 80 : 60;
  });
  // Scroll speed (owner 2026-07-31; reworked 2026-08-01): a DISPLAY-only zoom of
  // the column WIDTH — each column is `speed`× wider, so the waterfall scrolls
  // `speed`× faster and shows less history, GUARANTEED visible regardless of the
  // native FFT frame rate. The capture cadence (one column per real 125 ms
  // native frame) is unchanged, so saves and the time axis stay honest — the old
  // "poll faster" approach was capped by the native frame rate + SVG rebuild
  // cost, so 2×/3× looked identical.
  const [speed, setSpeed] = useState<1 | 2 | 3>(1);
  const [frozen, setFrozen] = useState(false);
  const frozenRef = useRef(false);
  /**
   * ⛔ A FROZEN SNAPSHOT CARRIES THE FROZEN PICTURE'S FLAGS (rulings round
   * 2026-12-02, tools R5). Capture keeps running under FREEZE, so SAVE used to
   * read the flags from the LIVE frame at the moment of the tap: a clip, a
   * dropout or a stall that happened AFTER the freeze — audio that is not in
   * the saved grid — was stamped onto it, and the quality chip disagreed with
   * the picture. FREEZE now copies the flags shown at that instant (the
   * `liveFlags` the screen was displaying), and SAVE while frozen stores those.
   * The clip / dropout flags are sticky for the capture, so this copy already
   * covers every column in the frozen window.
   */
  const liveFlagsRef = useRef<WarningFlag[]>([]);
  const frozenFlagsRef = useRef<WarningFlag[] | null>(null);
  const [chartW, setChartW] = useState(0);
  const colIdRef = useRef(0);
  const rowBinsRef = useRef<{ key: string; map: Int32Array } | null>(null);

  // ---- The spectrogram's OWN 8 Hz poll (not the hook's 15 Hz meter poll).
  // Reads the current REAL fine spectrum each 125 ms while running; FREEZE
  // skips the history push only — capture and polling continue underneath.
  /**
   * ⛔ A STALLED CAPTURE MUST NOT KEEP MINTING COLUMNS (owner ruling 2026-09-22).
   *
   * This poll runs on `state === 'running'`, and `running` stays true through a
   * stall — `frameIsLive` exists because that is a different question. So on a
   * dead mic this went on pushing a NEW column every 125 ms from whatever
   * spectrum the engine last managed to produce: a steady tone scrolling
   * convincingly across the screen, beside a LEVEL readout that had correctly
   * blanked. And those fabricated columns were savable.
   *
   * A ref, not a dep: the interval is deliberately keyed to `state` only, so
   * re-creating it on every meter frame would reset the 8 Hz cadence 15 times a
   * second. Already-captured history is left alone — those columns are real
   * recorded audio, and blanking a live display is not a reason to destroy
   * data the learner actually captured.
   */
  const captureLiveRef = useRef(false);
  captureLiveRef.current = frameIsLive(state === 'running' ? frames.meter : null);

  useEffect(() => {
    if (state !== 'running') return;
    const id = setInterval(() => {
      if (!captureLiveRef.current) return; // dead mic: add nothing
      const meta = ApeDsp.getSpectrumMeta();
      const spec = ApeDsp.getSpectrum();
      if (!meta || meta.sampleRate <= 0 || meta.fftSize <= 0 || spec.length === 0) return;
      if (frozenRef.current) return; // display frozen; capture continues
      const key = `${meta.sampleRate}|${meta.fftSize}|${spec.length}`;
      if (!rowBinsRef.current || rowBinsRef.current.key !== key) {
        rowBinsRef.current = { key, map: buildRowBins(meta.sampleRate, meta.fftSize, spec.length) };
      }
      const { cells, max } = downsampleColumn(spec, rowBinsRef.current.map);
      colIdRef.current += 1;
      const col: SpectroColumnData = { id: colIdRef.current, cells, max };
      setHistory((h) =>
        h.length >= HISTORY_COLS ? [...h.slice(h.length - HISTORY_COLS + 1), col] : [...h, col],
      );
    }, SPECTRO_POLL_MS);
    return () => clearInterval(id);
  }, [state]);

  /** True observed maximum across the visible history (per-column maxes are
   *  precomputed at downsample time — 160 comparisons per column push). */
  const observedMax = useMemo(() => {
    let m = -Infinity;
    for (const c of history) if (c.max > m) m = c.max;
    return Number.isFinite(m) ? m : null;
  }, [history]);

  // The colour anchor is FIXED at 0 dBFS (owner 2026-08-14) — history never
  // recolours. observedMax is kept for the OBS MAX numeric readout only.
  const anchor = FIXED_ANCHOR_DB;

  // STOP must not collapse the tool back to the intro card (that shrinks the
  // ScrollView and jumps the scroll). Hold the view mounted via micPaused; the
  // button toggles START/STOP in place. Cleared once we're truly running again.
  const [micPaused, setMicPaused] = useState(false);
  useEffect(() => {
    if (state === 'running') setMicPaused(false);
  }, [state]);

  const onStart = useCallback(() => {
    // Don't clear micPaused here (strobe fix 2026-08-01) — it flashes the panel
    // out for a frame during 'starting'; cleared once running (above).
    // Fresh run = fresh timeline: stale columns from a previous run would lie
    // about time continuity across the stop gap.
    //
    // …EXCEPT a picture the user FROZE (night pass 2026-10-01 — the Waveform's
    // 2026-09-30 rule). onStart is also the auto-resume: back from VIEW SAVED
    // MEASUREMENTS, back to the app after Home released the mic. It used to
    // wipe the frozen waterfall and unfreeze it, so the capture the user had
    // stopped to study vanished under them. A frozen grid has no gap in it (the
    // poll adds nothing while frozen), and unfreezing still starts a fresh
    // timeline (toggleFreeze), so keeping it is honest.
    if (!frozenRef.current) {
      setHistory([]);
      colIdRef.current = 0;
    }
    void start();
  }, [start]);

  const onStop = useCallback(() => {
    setMicPaused(true);
    stop();
  }, [stop]);

  // Open straight into the live spectrogram — no redundant START screen (owner
  // 2026-08-01).
  useToolAutoStart(state, onStart, stop);

  const toggleFreeze = useCallback(() => {
    const wasFrozen = frozenRef.current;
    frozenRef.current = !wasFrozen;
    setFrozen(frozenRef.current);
    // The frozen picture keeps the quality flags it was captured under
    // (rulings 2026-12-02, tools R5); RESUME forgets them with the picture.
    frozenFlagsRef.current = wasFrozen ? null : [...liveFlagsRef.current];
    /**
     * ⛔ RESUME STARTS A NEW TIMELINE, because the old one would be a lie.
     *
     * Nothing is retained while frozen — the poll returns early, so no column
     * is kept. On resume the new columns used to butt straight against the
     * pre-freeze ones with no marker, while the axis asserts a uniform
     * timebase: "~N s visible" derived from the column count, and 5-second
     * gridlines at fixed column offsets. The single seam across the freeze was
     * drawn 0.125 s wide when it was really 0.125 s PLUS however long the user
     * stared at it — and a snapshot saved afterwards carried
     * `timeStepSec: 0.125` for the whole grid, so the saved redraw inherited
     * the false timeline.
     *
     * Clearing on resume discards real captured columns, which is a genuine
     * cost — but they were captured before a gap the display cannot represent,
     * and an axis that silently compresses an unknown amount of time is worse
     * than a shorter honest one. Someone who froze to study the picture has
     * already studied it; SAVE while frozen still keeps it.
     */
    if (wasFrozen) setHistory([]);
  }, []);

  const [justSaved, setJustSaved] = useState(false);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (savedTimer.current) clearTimeout(savedTimer.current);
    },
    [],
  );

  const saveGate = useSaveGate();
  const saveLatch = useSaveLatch();

  /** SAVE SNAPSHOT (spec §12 View 2 → §7 library). Real polled columns only —
   *  exactly what is on screen, with the display scale recorded alongside. */
  const onSaveSnapshot = useCallback(() => {
    // Academy-only save (owner ruling 2026-09-01): a locked user gets the
    // membership route, never a ✓ for a record they cannot open.
    if (saveGate.locked) {
      saveGate.prompt();
      return;
    }
    if (state !== 'running' || history.length === 0) return;
    const flags =
      frozenRef.current && frozenFlagsRef.current
        ? [...frozenFlagsRef.current]
        : meterFlags(frames.meter);
    const meta = ApeDsp.getSpectrumMeta();
    const routeName = ApeDsp.getInfo()?.routeName;
    // One record per tap (bug hunt 2026-09-29): a double-tap SAVE wrote two.
    if (!saveLatch.claim()) return;
    void saveMeasurement({
      id: Crypto.randomUUID(),
      tool_type: 'spectrogram',
      created_at: new Date().toISOString(),
      title: `Spectrogram snapshot — ${dynRange} dB range`,
      notes: '',
      input_device: routeName && routeName.length > 0 ? routeName : 'Device microphone',
      calibration_status: 'uncalibrated',
      sample_rate: meta ? meta.sampleRate : null,
      measurement_settings: { fft_size: FFT_SIZE, dynamic_range_db: dynRange },
      quality_state: evaluateQuality(flags),
      warning_flags: flags,
      data_payload: {
        kind: 'spectrogram_snapshot',
        grid: history.map((c) => [...c.cells]),
        bandsHz: [...CELL_CENTERS_HZ],
        // Each column is one native frame at the fixed base cadence — speed is a
        // display zoom only, so the stored time step is unaffected.
        timeStepSec: SPECTRO_POLL_MS / 1000,
        dynamicRangeDb: dynRange,
        fftPreset: FFT_PRESET,
      },
    }).then((ok) => {
      // SAVED ✓ only from a true write (pattern hunt wave 3, 2026-10-02): a
      // save refused during an account switch answered false in silence.
      if (!ok) return;
      setJustSaved(true);
      if (savedTimer.current) clearTimeout(savedTimer.current);
      savedTimer.current = setTimeout(() => setJustSaved(false), 1800);
    });
  }, [state, history, frames, dynRange, saveGate, saveLatch, meterFlags]);

  // ---- FULL SCREEN (owner 2026-09-29) — the audio tools' landscape full
  // screen (ToolFullScreen: Waveform mechanism, D35 working surface). Same
  // `history` the inline grid draws: no second capture, no second poll.
  const fsGate = useFullScreenGate();
  const [fsChooser, setFsChooser] = useState<null | 'speed' | 'range'>(null);
  const fs = useToolFullScreen(navigation, () => {
    if (fsChooser == null) return false;
    setFsChooser(null);
    return true;
  });
  const fsSections: FsChoiceSection[] | null =
    fsChooser === 'speed'
      ? [
          {
            title: 'SCROLL SPEED',
            options: [1, 2, 3].map((v) => ({ id: String(v), label: `${v}×` })),
            selectedId: String(speed),
            onSelect: (id) => setSpeed(Number(id) as 1 | 2 | 3),
          },
        ]
      : fsChooser === 'range'
        ? [
            {
              title: 'DYNAMIC RANGE',
              options: DYN_RANGES.map((r) => ({ id: String(r), label: `${r} dB` })),
              selectedId: String(dynRange),
              onSelect: (id) => setDynRange(Number(id)),
            },
          ]
        : null;

  const liveFlags = state === 'running' ? meterFlags(frames.meter) : [];
  liveFlagsRef.current = liveFlags;
  // A METER MUST NOT KEEP READING AFTER THE MIC IS RELEASED. `stop()` releases
  // the mic and halts polling but never clears `frames`, so the last live frame
  // stayed on screen indefinitely — a full trace and a real-looking level, with
  // nothing measuring. Three sibling tools already guard exactly this way
  // (MultiMeter, SplMeter, FrequencyCounter); these four did not. The no-fake-
  // meters rule is about what a display CLAIMS to be, and a lit meter over a
  // dead mic claims to be live.
  // ⛔ A FRAME FROM A DEAD MIC IS NOT A FRAME (owner 2026-09-20 bug pass).
  // getMeterFrame() never returns null on an engine build, so a stopped
  // capture keeps delivering frames marked running:false / captureStalled
  // and the readouts stayed lit off a mic that had stopped. frameIsLive is
  // the verdict the hub watchdog and micSession already use.
  const meter = state === 'running' && frameIsLive(frames.meter) ? frames.meter : null;
  const canSave = state === 'running' && history.length > 0;

  // Full-screen readouts: the stat row, printed on the house bezel strip (peak
  // numbers on the level ramp, flat #ff5a48 before there is a level). READ-
  // ONLY (owner rule 2026-10-10): capture pause/resume is the MIC key in the
  // control bar.
  const peakTint = (db: number | null | undefined) => (db != null && Number.isFinite(db) ? levelColorForDb(db) : '#ff5a48');
  const fsBezel: BezelItem[] = [
    { k: 'OBS MAX', v: `${fmtDb(observedMax)} dB`, tint: peakTint(observedMax), helpKey: readoutKey('OBS MAX') },
    { k: 'PEAK', v: `${fmtDb(meter?.peakDb)} dB`, tint: peakTint(meter?.peakDb), helpKey: readoutKey('PEAK') },
    { k: 'HISTORY', v: `${history.length}/${HISTORY_COLS}`, helpKey: readoutKey('HISTORY') },
    {
      k: 'MIC',
      v: state === 'running' ? (frozen ? 'FROZEN' : 'LIVE') : micPaused ? 'PAUSED' : '—',
      tint: state === 'running' ? undefined : '#7a7f8a',
      flex: 0.9,
    },
  ];

  /** The full-screen waterfall: frequency gutter · raster, the time axis under
   *  the raster, then the colour = level strip — all text scaled with the
   *  drawing. Owner 2026-10-23: the level scale used to stand vertically beside
   *  the raster and read as a second axis for the frequency rows, so it is now
   *  a horizontal strip under the time axis (quiet left, loud right), like the
   *  portrait screen's; the only vertical scale is frequency. */
  const renderFsSpectro = (w: number, h: number) => {
    const ts = fsTextScale(w, h);
    const gutterW = Math.round(34 * ts);
    const timeH = Math.round(18 * ts);
    const levelH = Math.round(20 * ts);
    const gridW = Math.max(40, w - gutterW - 8);
    const gridH = Math.max(80, h - timeH - levelH - 10);
    const fsz = 12 * ts;
    const colW = (gridW / HISTORY_COLS) * speed;
    const colsPer5s = 5000 / SPECTRO_POLL_MS;
    const timeMarks = [1, 2, 3, 4]
      .map((k) => ({ k, x: gridW - k * colsPer5s * colW }))
      .filter((m) => m.x >= 20 * ts);
    return (
      <View style={{ width: w, height: h, paddingTop: 4 }}>
        <View style={{ flexDirection: 'row', height: gridH }}>
          <View style={{ width: gutterW, height: gridH }}>
            {FREQ_LABELS.map((l) => (
              <Text
                key={l.text}
                style={[styles.gutterLabel, { top: yForHz(l.hz, gridH) - 8 * ts, width: gutterW - 4, fontSize: fsz }]}
              >
                {l.text}
              </Text>
            ))}
          </View>
          <Pressable
            style={{ width: gridW, height: gridH, backgroundColor: '#07070d', borderRadius: 4, overflow: 'hidden' }}
            onPress={state === 'running' ? onStop : onStart}
            accessibilityRole="button"
            accessibilityLabel={state === 'running' ? 'Tap to stop capture' : 'Tap to start capture'}
          >
            <SpectrogramGrid history={history} anchor={anchor} dynRange={dynRange} width={gridW} speed={speed} height={gridH} />
            {history.length === 0 && (
              <Text style={[styles.waitingText, { top: gridH / 2 - 9 * ts, fontSize: 13 * ts }]}>
                {state === 'running' ? 'waiting for first spectrum frames…' : 'tap to start capture'}
              </Text>
            )}
            {frozen ? <Text style={[styles.fsFrozen, { fontSize: fsz }]}>FROZEN</Text> : null}
          </Pressable>
        </View>
        {/* Time axis — newest at the right, one mark per real 5 s. */}
        <View style={{ height: timeH, marginLeft: gutterW, width: gridW }}>
          {timeMarks.map((m) => (
            <Text key={m.k} style={[styles.timeMark, { left: m.x - 24 * ts, width: 48 * ts, fontSize: fsz }]}>
              −{m.k * 5} s
            </Text>
          ))}
          <Text style={[styles.timeMark, { right: 0, width: 40 * ts, fontSize: fsz, textAlign: 'right' }]}>now</Text>
        </View>
        {/* Colour = level — the same heat ramp the raster uses, quiet (the
            selected range) on the left, the fixed 0 dBFS anchor on the right. */}
        <View
          style={{ height: levelH, marginLeft: gutterW, width: gridW, flexDirection: 'row', alignItems: 'center', gap: 6 * ts }}
          accessible
          accessibilityLabel={`Color shows level: ${Math.round(anchor - dynRange)} dB on the left to ${Math.round(anchor)} dB on the right`}
        >
          <Text style={[styles.legendText, { fontSize: fsz }]}>COLOR = LEVEL</Text>
          <Text style={[styles.legendText, { fontSize: fsz }]}>{`${Math.round(anchor - dynRange)} dB`}</Text>
          <View style={{ flex: 1, flexDirection: 'row', height: Math.round(10 * ts), borderRadius: 3, overflow: 'hidden' }}>
            {Array.from({ length: 32 }, (_, i) => (
              <View key={i} style={{ flex: 1, backgroundColor: heatColor((i + 0.5) / 32) }} />
            ))}
          </View>
          <Text style={[styles.legendText, { fontSize: fsz }]}>{`${Math.round(anchor)} dB`}</Text>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      <View style={styles.header}>
        <Pressable onPress={() => safeGoBack(navigation)} hitSlop={BACK_HIT_SLOP} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.back} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>‹</Text>
        </Pressable>
        <View style={{ flexShrink: 1, flexGrow: 1 }}>
          <Text style={styles.title}>SPECTROGRAM</Text>
          <Text style={styles.subtitle}>Frequency over time · relative · uncalibrated</Text>
        </View>
        <AccuracyNote compact detail="This tool runs on your phone’s UNCALIBRATED microphone — read the colors as RELATIVE level, for learning, NOT a calibrated SPL reading. For accurate, absolute measurements use a calibrated SPL meter, measurement mic, or a dedicated instrument." />
      </View>

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 28 + insets.bottom }]}>
        {/* Honest not-ready card (absent/spike/denied/error) — renders nothing
            when the engine is usable. */}
        <EngineGate state={state} lastError={lastError} onRetry={start} noSignal={noSignal} />

        {/* Opens straight into the live spectrogram (auto-start, owner
            2026-08-01 — no redundant START screen on the normal path). */}
        {!micPaused && state === 'starting' && (
          <Text style={styles.intro}>Starting the spectrogram…</Text>
        )}

        {/* 'idle' is NOT 'starting', and must not claim to be (owner device pass
            2026-09-11). It used to share the line above, so a start that was
            torn down before it ran left the screen insisting it was starting
            while nothing was — no error, no spinner that ever resolved, and no
            way forward. An idle engine is a working engine that simply is not
            capturing, so the honest thing is to offer the start.

            On the normal path this is never seen: auto-start moves 'idle' →
            'starting' within a frame. It only appears when auto-start could not
            take, which is exactly when the user needs a control rather than a
            reassuring sentence. */}
        {!micPaused && state === 'idle' && (
          <View style={styles.idleBlock}>
            <Text style={styles.intro}>The spectrogram is not running.</Text>
            <Pressable
              style={styles.ctrlBtn}
              onPress={onStart}
              accessibilityRole="button"
              accessibilityLabel="Start the spectrogram"
            >
              <Text style={styles.ctrlText}>START</Text>
            </Pressable>
          </View>
        )}

        {(state === 'running' || micPaused) && (
          <>
            {/* Numeric truth row — real values, unclamped. ABOVE the display (owner
                2026-07-31). Peak readouts print RED. Long-press a cell. */}
            <View style={styles.statGrid}>
              <StatCell help={help} label="OBS MAX" value={fmtDb(observedMax)} unit="dB" peak levelDb={observedMax} />
              <StatCell help={help} label="PEAK" value={fmtDb(meter?.peakDb)} unit="dB" peak levelDb={meter?.peakDb} />
              <StatCell help={help} label="HISTORY" value={`${history.length}/${HISTORY_COLS}`} />
            </View>

            <View style={styles.panel}>
              <View style={styles.panelHead}>
                <Text accessibilityRole="header" style={styles.panelEyebrow}>LIVE SPECTROGRAM</Text>
                <Text style={styles.panelSettings}>
                  FFT {FFT_SIZE} · {SPECTRO_POLL_MS} ms/column · {speed}× scroll
                </Text>
              </View>

              <View style={styles.chartRow}>
                {/* Frequency gutter — log axis marks (spec §12: frequency is vertical). */}
                <View style={styles.gutter}>
                  {FREQ_LABELS.map((l) => (
                    <Text key={l.text} style={[styles.gutterLabel, { top: yForHz(l.hz) - 8 }]}>
                      {l.text}
                    </Text>
                  ))}
                </View>

                {/* Tapping the display toggles START/STOP (owner 2026-07-31). */}
                <Pressable
                  style={styles.chartArea}
                  onLayout={(e) => setChartW(Math.round(e.nativeEvent.layout.width))}
                  onPress={state === 'running' ? onStop : onStart}
                  accessibilityRole="button"
                  accessibilityLabel={state === 'running' ? 'Tap to stop capture' : 'Tap to start capture'}
                >
                  {/* One copy of the live raster at a time: the inline grid
                      steps aside while the full screen draws it. */}
                  {fs.shown ? null : (
                    <SpectrogramGrid
                      history={history}
                      anchor={anchor}
                      dynRange={dynRange}
                      width={chartW}
                      speed={speed}
                    />
                  )}
                  {history.length === 0 && (
                    <Text style={styles.waitingText}>waiting for first spectrum frames…</Text>
                  )}
                </Pressable>
              </View>

              {/* Time axis note (spec §12: time is horizontal, newest right).
                  Higher speed = faster scroll = a shorter visible window. */}
              <Text style={styles.timeLine}>
                time → · ~{((HISTORY_COLS / speed) * SPECTRO_POLL_MS / 1000).toFixed(0)} s visible · {speed}× scroll · {ROWS} freq rows
              </Text>

              <Text style={styles.unitLine}>relative dB · uncalibrated approximate</Text>
              {/* Required warning (spec §12) — always visible while live. */}
              <Text style={styles.scaleNote}>Colors map to a fixed scale: 0 dB (full scale) at the top, down by the selected range.</Text>
            </View>

            {/* Display guide + scroll-speed (owner 2026-07-31): 1× / 2× / 3×. */}
            <View style={styles.guideRow}>
              <View style={{ flex: 1 }}>
                <DisplayGuideButton onPress={helpAll} />
              </View>
              <Text style={styles.speedLabel}>SPEED</Text>
              {([1, 2, 3] as const).map((s) => (
                <Chip
                  key={s}
                  label={`${s}×`}
                  a11yLabel={`Scroll speed ${s} times`}
                  active={speed === s}
                  onPress={() => setSpeed(s)}
                />
              ))}
            </View>

            {/* ⛶ FULLSCREEN — the audio tools' key (Waveform), through the
                tools' fullscreen gate. Landscape; readouts on top, controls
                docked, the waterfall drawn large. */}
            <Pressable
              style={styles.fsBtn}
              onPress={() => fsGate.gate(fs.openFs)}
              accessibilityRole="button"
              accessibilityLabel="Open fullscreen (landscape)"
            >
              <Text style={styles.fsBtnText}>⛶ FULLSCREEN</Text>
            </Pressable>

            {/* Controls (spec §12): dynamic range · freeze · save snapshot. */}
            <View style={styles.ctrlRow}>
              <HelpHead title="DYN RANGE" onHelp={() => help('db_range')} style={styles.ctrlLabel} />
              {DYN_RANGES.map((r) => (
                <Chip
                  key={r}
                  label={`${r} dB`}
                  a11yLabel={`${r} decibel dynamic range`}
                  active={dynRange === r}
                  onPress={() => setDynRange(r)}
                />
              ))}
            </View>

            <View style={styles.buttonRow}>
              <Pressable
                style={[styles.ctrlBtn, frozen && styles.ctrlBtnFrozen]}
                onPress={toggleFreeze}
                accessibilityRole="button"
                accessibilityLabel={frozen ? 'Resume scrolling' : 'Freeze display'}
                accessibilityState={{ selected: frozen }}
                aria-pressed={frozen}
              >
                <Text style={[styles.ctrlText, frozen && styles.ctrlTextFrozen]}>
                  {frozen ? 'RESUME' : 'FREEZE'}
                </Text>
              </Pressable>
              <Pressable
                style={[styles.ctrlBtn, justSaved && styles.ctrlBtnSaved, !canSave && styles.ctrlBtnDisabled]}
                onPress={onSaveSnapshot}
                disabled={!canSave}
                accessibilityRole="button"
                accessibilityState={{ disabled: !canSave }}
                aria-disabled={!canSave}
                accessibilityLabel="Save snapshot"
              >
                <Text style={[styles.ctrlText, justSaved && styles.ctrlTextSaved]}>
                  {justSaved ? 'SAVED ✓' : saveGate.label('SAVE SNAPSHOT')}
                </Text>
              </Pressable>
            </View>
            {frozen && (
              <Text style={styles.frozenNote}>
                Display frozen — nothing is recorded while frozen. RESUME starts a fresh timeline.
              </Text>
            )}

            <GlassButton
              label={state === 'running' ? 'STOP' : 'START'}
              tint="purple"
              height={52}
              fontSize={15}
              onPress={state === 'running' ? onStop : onStart}
            />

            {/* MIDI colour scale legend — moved below the buttons (owner
                2026-08-05): dark → blue → … → red, with the dB endpoints of the
                anchor actually mapped (see anchor docs). */}
            <View style={styles.legendRow}>
              <Text style={styles.legendText}>COLOR = LEVEL</Text>
              <View style={styles.legendStrip}>
                {Array.from({ length: 32 }, (_, i) => (
                  <View key={i} style={{ flex: 1, backgroundColor: heatColor((i + 0.5) / 32) }} />
                ))}
              </View>
              <Text style={styles.legendText}>
                {`${fmtDb(anchor - dynRange)} → ${fmtDb(anchor)} dB`}
              </Text>
            </View>

            {/* Dynamic-range note — below the colour legend (owner 2026-08-05). */}
            <Text style={styles.settingsNote}>
              Dynamic range changes the color scale only — capture and analysis are unaffected.
              Snapshots record the range in use.
            </Text>

            {/* Live quality warnings (spec §6) — below both (owner 2026-08-05). */}
            {liveFlags.map((f) => (
              <Text key={f} style={styles.liveWarn}>
                ⚠ {WARNING_INFO[f].message} {WARNING_INFO[f].hint}
              </Text>
            ))}

            <Pressable
              onPress={() => navigation.navigate('ToolLibrary', { toolKey: 'spectrogram' })}
              accessibilityRole="button"
              accessibilityLabel="View saved measurements"
            >
              <Text style={styles.libraryLink}>VIEW SAVED MEASUREMENTS ›</Text>
            </Pressable>
          </>
        )}

        {/* Required warnings (spec §12) — always visible. */}
        <Text style={styles.reminder}>
          This view shows frequency over time, not waveform amplitude. FFT/window settings affect
          time and frequency detail; noise floor may appear as low-level background energy.
        </Text>
      </ScrollView>

      {/* ── FULL SCREEN (owner 2026-09-29) — root-level overlay, never a
          native Modal. ── */}
      <ToolFullScreenView
        fs={fs}
        title="SPECTROGRAM"
        readouts={<BezelReadouts items={fsBezel} onGuide={helpAll} onHelp={(k) => { if (k) help(k); }} />}
        controls={[
          <FsKey key="speed" label="SPEED" value={`${speed}×`} onPress={() => setFsChooser('speed')} a11y={`Scroll speed ${speed} times. Tap to change.`} />,
          <FsKey key="range" label="DYN RANGE" value={`${dynRange} dB`} onPress={() => setFsChooser('range')} a11y={`Dynamic range ${dynRange} decibels. Tap to change.`} />,
          <FsKey
            key="freeze"
            label="FREEZE"
            value={frozen ? 'FROZEN' : 'LIVE'}
            active={frozen}
            onPress={toggleFreeze}
            a11y={frozen ? 'Resume scrolling' : 'Freeze display'}
          />,
          <FsKey
            key="mic"
            label="MIC"
            value={state === 'running' ? 'LIVE' : 'PAUSED'}
            active={state === 'running'}
            onPress={state === 'running' ? onStop : onStart}
            a11y={state === 'running' ? 'Microphone live. Tap to pause.' : 'Microphone paused. Tap to resume.'}
          />,
        ]}
        renderDisplay={renderFsSpectro}
        footer={
          <Text style={styles.fsBadge} {...fitValue(12)}>
            relative dB · uncalibrated approximate · time → · ~{((HISTORY_COLS / speed) * SPECTRO_POLL_MS / 1000).toFixed(0)} s visible
          </Text>
        }
      />
      <FsChooser sections={fs.active ? fsSections : null} onClose={() => setFsChooser(null)} />
      {sheet}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingBottom: 10 },
  back: { fontFamily: fonts.oswaldSemiBold, fontSize: 30, color: colors.textSub, marginTop: -4, paddingRight: 2 },
  title: { fontFamily: fonts.oswaldSemiBold, fontSize: 17, letterSpacing: 1.4, color: colors.textPrimary },
  subtitle: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: colors.textSub, marginTop: 1 },
  scroll: { padding: 16, paddingBottom: 28, gap: 14 },

  intro: { fontFamily: fonts.barlowRegular, fontSize: 15.5, lineHeight: 23, color: colors.textSecondary, ...readingText },
  /** The recovery affordance for an engine that is ready but not capturing.
   *  Deliberately plain — it is an escape hatch, not a feature, and on the
   *  normal auto-start path it never renders. */
  idleBlock: { gap: 12, alignSelf: 'stretch' },

  // Live spectrogram panel.
  panel: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#131316',
    padding: 12,
    gap: 6,
  },
  panelHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  panelEyebrow: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.6, color: colors.amberLabel },
  panelSettings: { fontFamily: fonts.mono, fontSize: 12, color: colors.textSubAlt },
  chartRow: { flexDirection: 'row' },
  gutter: { width: 32, height: GRID_H },
  gutterLabel: {
    position: 'absolute',
    right: 4,
    width: 28,
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'right',
  },
  chartArea: { flex: 1, height: GRID_H, backgroundColor: '#07070d', borderRadius: 4, overflow: 'hidden' },
  waitingText: {
    position: 'absolute',
    top: GRID_H / 2 - 9,
    left: 0,
    right: 0,
    fontFamily: fonts.barlowRegular,
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
  },
  timeLine: { fontFamily: fonts.mono, fontSize: 12, color: colors.textMuted },

  // Full screen (owner 2026-09-29).
  fsBtn: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#3a3a3a',
    backgroundColor: '#161616',
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fsBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, letterSpacing: 1.2, color: colors.textSecondary },
  fsBadge: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 0.6, color: '#6d6f75', textAlign: 'center' },
  fsFrozen: { position: 'absolute', top: 6, right: 8, fontFamily: fonts.oswaldSemiBold, letterSpacing: 1.6, color: '#dcc9ff' },
  timeMark: { position: 'absolute', top: 2, fontFamily: fonts.mono, color: colors.textMuted, textAlign: 'center' },

  // Colormap legend — continuous quantized strip (dark → blue → … → red).
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendStrip: {
    flex: 1,
    flexDirection: 'row',
    height: 10,
    borderRadius: 3,
    overflow: 'hidden',
  },
  legendText: { fontFamily: fonts.mono, fontSize: 12, color: colors.textSubAlt },

  unitLine: { fontFamily: fonts.mono, fontSize: 12, color: colors.textSubAlt },
  scaleNote: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSubAlt, ...readingText },

  // Numeric readout cells (fonts.mono for values — house data-readout face).
  statGrid: { flexDirection: 'row', gap: 10 },
  statCell: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#131316',
    paddingVertical: 12,
    paddingHorizontal: 12,
    gap: 4,
  },
  statLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: colors.textSub },
  statValue: { fontFamily: fonts.mono, fontSize: 19, color: colors.textPrimary },
  statValuePeak: { color: '#ff5a48' }, // peak text readouts are always red (owner 2026-07-31)
  statUnit: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, color: colors.amberLabel },

  // Display-guide + scroll-speed row.
  guideRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  speedLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 10, letterSpacing: 1.2, color: colors.textSub },

  // Live warning line (spec §6) — amber, plain language.
  liveWarn: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18.5, color: colors.amber, ...readingText },

  // Control chips.
  ctrlRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ctrlLabel: {
    width: 84,
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 12,
    letterSpacing: 1.4,
    color: colors.textSub,
  },
  chip: {
    paddingHorizontal: 12,
    height: 30,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: '#18181c',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: { borderColor: colors.amberDeep, backgroundColor: '#1d180d' },
  chipText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: colors.textSub },
  chipTextActive: { color: colors.amber },
  settingsNote: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textMuted, ...readingText },

  // Freeze / save buttons.
  buttonRow: { flexDirection: 'row', gap: 12 },
  ctrlBtn: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#3a3a3a',
    backgroundColor: '#161616',
    paddingVertical: 14,
    alignItems: 'center',
  },
  ctrlBtnFrozen: { borderColor: 'rgba(167,110,255,.65)', backgroundColor: '#160f22' },
  ctrlBtnSaved: { borderColor: 'rgba(91,255,133,.65)', backgroundColor: '#0d1710' },
  ctrlBtnDisabled: { opacity: 0.45 },
  ctrlText: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, letterSpacing: 1.4, color: colors.textSecondary },
  ctrlTextFrozen: { color: '#dcc9ff' },
  ctrlTextSaved: { color: '#5bff85' },
  frozenNote: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: '#b9a3e6', ...readingText },

  libraryLink: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 12,
    letterSpacing: 1.4,
    color: '#4dd0e1',
    textAlign: 'center',
  },

  reminder: {
    fontFamily: fonts.barlowItalic,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.textMuted,
    marginTop: 4, ...readingText },
});
