/**
 * MeasurementLibraryScreen — the shared Saved Measurement Library (Phase 2,
 * spec of record docs/APE_AUDIO_TOOLS_SPEC_2026_07_23.md §7) + A/B Compare
 * (§8). Device-local records; every row expands to the FULL measurement
 * context (spec §5: always disclose measurement context) — tool, time, input
 * device, calibration, sample rate, settings, warnings, quality state.
 *
 * Compare: pick any two records → side-by-side values plus the
 * compare-compatibility report's plain-language warnings. Only a tool-type
 * mismatch hard-blocks; differing conditions WARN (spec §8).
 *
 * FlatList + memoized rows (repo convention; the store caps at 200 records).
 * Row a11y: the press target wraps only the row header, so the expanded
 * context text and the DELETE control stay reachable to screen readers
 * (review 2026-07-23).
 *
 * ACADEMY-ONLY (owner 2026-08-05, superseding the 2026-07-23 "free to use"
 * ruling that this header used to state): the Saved Measurements library sits
 * with LEARN/DEMO in the Academy training layer. The tools themselves stay
 * free. Gated here at the DESTINATION on real standing (`useToolsLocked`), so
 * every entry point is covered — the six tool screens link straight in.
 */
import { memo, useCallback, useMemo, useRef, useState } from 'react';
import { BACK_HIT_SLOP } from '../../components/backHitSlop';
// `Alert` is imported by nobody here any more — the only mention is a comment
// explaining why confirmDialog replaced it. Dropped with the Modal swap.
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { shareText } from '../../lib/shareSheet';
// ⛔ DimModal, not react-native's Modal: the full-screen measurement view was
//    the last modal in the app that could light a dark room to full
//    brightness in Low-Light Production Mode.
import { Modal } from '../../components/DimModal';
import { confirmDialog } from '../../lib/confirm';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BRAND, SHARE_RULE, shareFooterBlock, shareHeaderLines } from '../../features/commercial/brand';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { compareCompatibility } from '../../features/tools/measure/compare';
import { MeasurementPreview, hasPreview } from '../../features/tools/measure/previews/MeasurementPreview';
import { MeasurementShareCard, SHARE_CARD_W } from '../../features/tools/measure/previews/MeasurementShareCard';
import { PREVIEW_FULL_MIN_H } from '../../features/tools/measure/previews/previewKit';
import * as shareImage from '../lab/calc/shareImage';
import { deleteMeasurement, measurementsLoaded, measurementsUnreadable, useMeasurements } from '../../features/tools/measure/measurementStore';
import { QUALITY_COLOR, QUALITY_LABEL } from '../../features/tools/measure/quality';
import { WARNING_INFO, type SavedMeasurement } from '../../features/tools/measure/types';
import { BACK_GLYPH_MAX_SCALE, colors, fonts } from '../../theme/tokens';
import { LockedButton, MembershipRequiredNote, ToolGatePending } from './ToolLockUi';
import { useMemberGate } from '../../features/commercial/useTier';
import { toolByKey } from './toolsData';
import type { RootStackParamList } from '../../navigation/types';
import { AccuracyNote } from '../../components/AccuracyNote';
import { readingColumn } from '../../theme/readingColumn';
import { useWideOnTablet } from '../../theme/useIsTablet';
import { safeGoBack } from '../../lib/safeGoBack';

type Props = NativeStackScreenProps<RootStackParamList, 'ToolLibrary'>;

const fmtHz = (hz: number) => (hz < 10 ? hz.toFixed(2) : hz.toFixed(1));
const fmtWhen = (iso: string) => {
  const d = new Date(iso);
  // A corrupt stored stamp reads as the house unknown glyph, not the literal
  // "Invalid Date Invalid Date" (edge-case QA 2026-09-11) — this string also
  // goes into the share/export text, so it must never carry a JS error word.
  if (Number.isNaN(d.getTime())) return '—';
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
};

/** Plain-text export of one measurement's FULL context (owner 2026-07-30) —
 *  the same disclosure the expanded row shows, shaped for the OS share sheet. */
function measurementToText(m: SavedMeasurement): string {
  const lines: string[] = [
    m.title,
    `Taken: ${fmtWhen(m.created_at)}`,
    `Tool: ${toolByKey(m.tool_type).name}`,
    `Input: ${m.input_device}`,
    `Calibration: ${m.calibration_status.replace(/_/g, ' ')}`,
    `Quality: ${QUALITY_LABEL[m.quality_state]}`,
  ];
  payloadLines(m).forEach((l) => lines.push(`${l.label}: ${l.value}`));
  Object.entries(m.measurement_settings).forEach(([k, v]) =>
    lines.push(`${k.replace(/_/g, ' ')}: ${String(v ?? '—')}`),
  );
  m.warning_flags.forEach((f) => {
    const w = WARNING_INFO[f];
    lines.push(`⚠ ${w ? `${w.message} ${w.hint}` : f}`);
  });
  if (m.notes) lines.push(`Notes: ${m.notes}`);
  return lines.join('\n');
}

/**
 * The words that travel WITH a shared image. Deliberately shorter than the
 * full text export: the picture already states the measurement and its scale,
 * so repeating every row underneath it just buries the link. What this must
 * carry is whose it is and where to find more — and the URL has to be real
 * text, not pixels, so the OS renders it as a tappable link.
 */
function measurementShareText(m: SavedMeasurement): string {
  const header = shareHeaderLines('Saved Measurement').join('\n');
  const footer = shareFooterBlock().join('\n');
  return `${header}\n\n${m.title}\n\n${footer}`;
}

/** One text share at a time (toddler pass 3 2026-09-30): a double tap on a
 *  row's SHARE (text-only tools) or the bulk SHARE raised a second sheet over
 *  the first. The image path has its own latch (shareBusyRef). */
let textShareBusy = false;

async function shareMeasurements(ms: SavedMeasurement[]): Promise<void> {
  if (ms.length === 0 || textShareBusy) return;
  textShareBusy = true;
  try {
    await shareMeasurementsNow(ms);
  } finally {
    textShareBusy = false;
  }
}

async function shareMeasurementsNow(ms: SavedMeasurement[]): Promise<void> {
  // Common branding (owner 2026-08-10): the SAME header + footer as every other
  // share surface — no more stale old-name abbreviation, no missing footer.
  const subtitle = ms.length === 1 ? 'Saved Measurement' : `Saved Measurements · ${ms.length}`;
  const header = shareHeaderLines(subtitle).join('\n');
  const middle =
    ms.length === 1
      ? measurementToText(ms[0])
      // Between measurements, the same rule that frames the footer — a share
      // with two different horizontal rules in it reads as two documents.
      : ms.map(measurementToText).join(`\n\n${SHARE_RULE}\n\n`);
  // Was a hand-rolled 10-dash line; now the shared rule, so this matches every
  // other share surface (owner 2026-09-17).
  const footer = shareFooterBlock().join('\n');
  const body = `${header}\n\n${middle}\n\n${footer}`;
  try {
    await shareText({
      title: ms.length === 1 ? ms[0].title : `${BRAND.name} — saved measurements`,
      message: body,
    });
  } catch {
    // User dismissed the share sheet, or the OS reported no target — non-fatal.
  }
}

function QualityChip({ m }: { m: SavedMeasurement }) {
  const c = QUALITY_COLOR[m.quality_state];
  return (
    <View style={[styles.qChip, { borderColor: c + 'aa' }]}>
      <Text style={[styles.qChipText, { color: c }]}>{QUALITY_LABEL[m.quality_state]}</Text>
    </View>
  );
}

/** Payload summary lines for the expanded row + compare columns. */
function payloadLines(m: SavedMeasurement): { label: string; value: string }[] {
  const p = m.data_payload;
  if (p.kind === 'tap_log') {
    return [
      { label: 'FREQUENCY', value: `${fmtHz(p.freq)} Hz` },
      { label: 'PERIOD', value: `${Math.round(p.periodMs)} ms` },
      { label: 'BPM', value: `${Math.round(p.bpm)}` },
      { label: 'STABILITY', value: p.stabilityLabel ? `${p.stabilityLabel} (${p.stabilityPct}%)` : '—' },
      { label: 'MIN / MAX', value: p.minFreq != null && p.maxFreq != null ? `${fmtHz(p.minFreq)} – ${fmtHz(p.maxFreq)} Hz` : '—' },
      { label: 'INTERVALS', value: `${p.intervals}` },
    ];
  }
  if (p.kind === 'impulse_response') {
    const valid = p.perBand.filter((b) => b.rt60Sec != null);
    const lines: { label: string; value: string }[] = valid.map((b) => ({
      label: b.bandHz >= 1000 ? `${b.bandHz / 1000} kHz` : `${b.bandHz} Hz`,
      // Per-band method (§13 "always labeled" — range gates are per band, so a
      // band's fit can differ from the broadband headline). `?? p.method`
      // keeps pre-2026-07-23 records (no per-band method) rendering as before.
      value: `${b.rt60Sec!.toFixed(2)} s · ${b.method ?? p.method} · R² ${b.confidence.toFixed(2)}`,
    }));
    // Honest gaps: invalid bands are listed as such, never hidden (spec §13).
    const invalid = p.perBand.length - valid.length;
    if (invalid > 0) lines.push({ label: 'UNRELIABLE BANDS', value: `${invalid} (insufficient range)` });
    lines.push({
      label: 'NOISE FLOOR',
      value: p.noiseFloorDb != null ? `${p.noiseFloorDb.toFixed(0)} dB relative to peak` : '—',
    });
    return lines;
  }
  // Remaining engine-tool payloads (SPL log, spectrum trace, snapshots) — summary rows.
  if (p.kind === 'spl_log') {
    // The unit follows the WEIGHTING, not the calibration status. The comment
    // that used to sit here said uncalibrated logs store dBFS; they do not.
    // SplMeterScreen stores values AS DISPLAYED — "estimated dB SPL always,
    // floored at 0" (owner 2026-08-12), and its own note adds "dBFS is reserved
    // for genuine digital readings, not SPL-meter readouts". So this printed a
    // POSITIVE dBFS, which cannot exist, and disagreed with both the record's
    // own title and its timeline axis, which have always had it right. How
    // trustworthy the number is stays disclosed — calibration_status is its own
    // mandatory row a few lines below.
    const unit = p.weighting === 'C' ? 'dBC' : p.weighting === 'A' ? 'dBA' : 'dB SPL';
    return [
      { label: 'LEQ', value: `${p.avgDb.toFixed(1)} ${unit}` },
      { label: 'PEAK', value: `${p.peakDb.toFixed(1)} ${unit}` },
      { label: 'DURATION', value: `${Math.round(p.durationSec)} s · ${p.response}` },
    ];
  }
  if (p.kind === 'spectrum_trace') {
    return [
      { label: 'BANDS', value: `${p.bandsHz.length} × 1/${p.fraction} octave` },
      { label: 'AVERAGING', value: p.averaging },
    ];
  }
  if (p.kind === 'waveform_snapshot') {
    return [
      { label: 'PEAK', value: `${p.peakDbfs.toFixed(1)} dBFS` },
      { label: 'CLIPPED RUNS', value: `${p.clippedRuns}` },
      { label: 'WINDOW', value: `${p.durationSec.toFixed(1)} s` },
    ];
  }
  if (p.kind === 'spectrogram_snapshot') {
    // ⚠️ This used to be GRID "79 cols × 128 cells" + the dynamic range, and
    // nothing else — the shared text of a capture therefore carried ZERO
    // acoustic information (owner, device pass 2026-09-11: "blank spectrogram,
    // no results"). It is the same mistake the previews already had to fix:
    // describing the CONTAINER instead of the measurement. Grid dimensions are
    // a property of the raster, not of the sound.
    //
    // Everything below is derived from the STORED grid — no interpolation, no
    // smoothing, no invented resolution. The cells are levels against the fixed
    // 0 dBFS anchor the tool captures on, so the maximum IS the peak in dBFS;
    // it is labelled dBFS and never as SPL, because this input is uncalibrated.
    let peak = -Infinity;
    let peakCol = -1;
    let peakRow = -1;
    for (let c = 0; c < p.grid.length; c++) {
      const cells = p.grid[c];
      for (let r = 0; r < cells.length; r++) {
        const v = cells[r];
        if (v != null && v > peak) {
          peak = v;
          peakCol = c;
          peakRow = r;
        }
      }
    }
    const seconds = p.grid.length * p.timeStepSec;
    const loHz = p.bandsHz[0];
    const hiHz = p.bandsHz[p.bandsHz.length - 1];
    const lines: { label: string; value: string }[] = [
      { label: 'DURATION', value: `${seconds.toFixed(1)} s · ${p.timeStepSec * 1000} ms per column` },
      {
        label: 'RANGE',
        value: loHz != null && hiHz != null ? `${fmtHz(loHz)} – ${fmtHz(hiHz)} Hz` : '—',
      },
    ];
    // An all-empty capture is stated as such rather than printed as "-Infinity"
    // or quietly omitted — a silent gap reads as "nothing was wrong".
    if (peakCol >= 0 && Number.isFinite(peak)) {
      const atHz = p.bandsHz[peakRow];
      lines.push({ label: 'PEAK', value: `${peak.toFixed(1)} dBFS` });
      lines.push({
        label: 'PEAK AT',
        value: `${atHz != null ? `${fmtHz(atHz)} Hz` : '—'} · ${(peakCol * p.timeStepSec).toFixed(1)} s`,
      });
    } else {
      lines.push({ label: 'PEAK', value: 'no level above the captured floor' });
    }
    lines.push({ label: 'DYNAMIC RANGE', value: `${p.dynamicRangeDb} dB · ${/^hann-\d+$/.test(p.fftPreset) ? `Hann window · ${p.fftPreset.slice(5)}-point FFT` : p.fftPreset}` });
    return lines;
  }
  // Pro Audio MultiMeter snapshot (owner 2026-07-29) — summary rows. All
  // levels dBFS · uncalibrated; detections are likely conditions, not
  // guarantees (the payload's own contract).
  if (p.kind === 'multimeter_snapshot') {
    return [
      { label: 'SPL (LCF)', value: `${p.splDb.toFixed(1)} dBC est` },
      { label: 'PEAK / RMS', value: `${p.peakDb.toFixed(1)} / ${p.rmsDb.toFixed(1)} dBFS` },
      { label: 'PEAK HOLD', value: `${p.peakHoldDb.toFixed(1)} dBFS` },
      {
        label: 'DOMINANT',
        value:
          p.dominantHz != null
            ? `${fmtHz(p.dominantHz)} Hz${p.note ? ` · ${p.note}${p.cents != null ? ` (${(Math.abs(p.cents) < 0.05 ? 0 : p.cents) >= 0 ? '+' : ''}${(Math.abs(p.cents) < 0.05 ? 0 : p.cents).toFixed(1)}¢)` : ''}` : ''} · ${p.dominantSource === 'pitch' ? 'from pitch tracker' : p.dominantSource === 'spectrum' ? 'from spectrum peak' : '—'}`
            : '—',
      },
      { label: 'BANDS', value: `${p.bandsHz.length} × 1/3 octave` },
      {
        label: 'DETECTIONS',
        value: p.detections.length > 0 ? p.detections.map((d) => d.label).join(' · ') : 'none',
      },
      ...(p.spectrogram
        ? [{ label: 'SPECTROGRAM', value: `${p.spectrogram.grid.length} cols × ${p.spectrogram.rows} rows · ${p.spectrogram.dynamicRangeDb} dB` }]
        : []),
      // Optional gated captures (owner 2026-07-29) — text only; the image is
      // never rendered in the list (keep the row light).
      ...(p.geo
        ? [{
            label: 'LOCATION',
            value: `📍 ${p.geo.latitude.toFixed(5)}, ${p.geo.longitude.toFixed(5)}${p.geo.accuracyM != null ? ` (±${Math.round(p.geo.accuracyM)}m)` : ''}`,
          }]
        : []),
      ...(p.photoUri ? [{ label: 'PHOTO', value: 'photo attached' }] : []),
    ];
  }
  return [{ label: 'DATA', value: (p as { kind: string }).kind.replace(/_/g, ' ') }];
}

function ContextBlock({ m, onEnlarge }: { m: SavedMeasurement; onEnlarge: (m: SavedMeasurement) => void }) {
  const settings = Object.entries(m.measurement_settings);
  return (
    <View style={styles.ctx}>
      {/* THE MEASUREMENT ITSELF, first (owner, device pass 2026-09-11: "the
          whole idea of capturing the spectrogram"). Every payload that has a
          shape already carried the numbers to draw it; this library was showing
          descriptions of measurements instead. The summary rows stay below it,
          so nothing depends on reading a small chart. */}
      <MeasurementPreview measurement={m} onPress={() => onEnlarge(m)} />
      {/* Quality / caution lives ONLY inside the expanded view now (owner
          2026-07-30) — the collapsed list stays clean. */}
      <View style={styles.ctxRow}>
        <Text style={styles.ctxKey}>QUALITY</Text>
        <QualityChip m={m} />
      </View>
      {payloadLines(m).map((l) => (
        <View key={l.label} style={styles.ctxRow}>
          <Text style={styles.ctxKey}>{l.label}</Text>
          <Text style={styles.ctxVal}>{l.value}</Text>
        </View>
      ))}
      <View style={styles.ctxDivider} />
      {/* Full context disclosure (spec §5/§7). */}
      <View style={styles.ctxRow}>
        <Text style={styles.ctxKey}>TAKEN</Text>
        <Text style={styles.ctxVal}>{fmtWhen(m.created_at)}</Text>
      </View>
      <View style={styles.ctxRow}>
        <Text style={styles.ctxKey}>INPUT</Text>
        <Text style={styles.ctxVal}>{m.input_device}</Text>
      </View>
      <View style={styles.ctxRow}>
        <Text style={styles.ctxKey}>CALIBRATION</Text>
        <Text
          style={[
            styles.ctxVal,
            m.calibration_status === 'calibrated' && styles.ctxValCalibrated,
          ]}
        >
          {m.calibration_status === 'calibrated'
            ? 'field-calibrated ✓'
            : m.calibration_status.replace(/_/g, ' ')}
        </Text>
      </View>
      <View style={styles.ctxRow}>
        <Text style={styles.ctxKey}>SAMPLE RATE</Text>
        <Text style={styles.ctxVal}>{m.sample_rate != null ? `${m.sample_rate} Hz` : 'n/a'}</Text>
      </View>
      {settings.map(([k, v]) => (
        <View key={k} style={styles.ctxRow}>
          <Text style={styles.ctxKey}>{k.replace(/_/g, ' ').toUpperCase()}</Text>
          <Text style={styles.ctxVal}>{String(v ?? '—')}</Text>
        </View>
      ))}
      {m.warning_flags.length > 0 && (
        <>
          <View style={styles.ctxDivider} />
          {m.warning_flags.map((f) => {
            const w = WARNING_INFO[f];
            return (
              <Text key={f} style={styles.ctxWarn}>
                ⚠ {w ? `${w.message} ${w.hint}` : f}
              </Text>
            );
          })}
        </>
      )}
      {m.notes ? <Text style={styles.ctxNotes}>{m.notes}</Text> : null}
    </View>
  );
}

/** One library row — memoized; the press target is ONLY the header strip so
 *  the expanded context + DELETE stay reachable to screen readers. */
const Row = memo(function Row({
  m,
  showTool,
  isOpen,
  isPicked,
  pickMode,
  onPress,
  onDelete,
  onShare,
  onEnlarge,
}: {
  m: SavedMeasurement;
  showTool: boolean;
  isOpen: boolean;
  isPicked: boolean;
  /** Compare OR multi-select — either way the row shows a checkbox and does not expand. */
  pickMode: boolean;
  onPress: (m: SavedMeasurement) => void;
  onDelete: (m: SavedMeasurement) => void;
  onShare: (m: SavedMeasurement) => void;
  onEnlarge: (m: SavedMeasurement) => void;
}) {
  return (
    <View style={[styles.row, isPicked && styles.rowPicked]}>
      <Pressable
        style={styles.rowTop}
        onPress={() => onPress(m)}
        accessibilityRole="button"
        accessibilityState={pickMode ? { selected: isPicked } : { expanded: isOpen }}
        aria-pressed={pickMode ? isPicked : undefined}
        aria-expanded={pickMode ? undefined : isOpen}
        accessibilityLabel={m.title}
      >
        {pickMode && (
          <View style={[styles.pickBox, isPicked && styles.pickBoxOn]}>
            {isPicked ? <Text style={styles.pickMark}>✓</Text> : null}
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {m.title}
          </Text>
          <Text style={styles.rowMeta}>
            {showTool ? `${toolByKey(m.tool_type).name} · ` : ''}
            {fmtWhen(m.created_at)}
          </Text>
        </View>
        {/* Quality/caution chip removed from the collapsed row (owner 2026-07-30)
            — it now lives inside the expanded context only. */}
      </Pressable>
      {isOpen && !pickMode && (
        <>
          <ContextBlock m={m} onEnlarge={onEnlarge} />
          <View style={styles.rowActions}>
            <Pressable
              style={styles.shareBtn}
              onPress={() => onShare(m)}
              accessibilityRole="button"
              accessibilityLabel={`Share ${m.title}`}
            >
              <Text style={styles.shareBtnText}>SHARE</Text>
            </Pressable>
            <Pressable
              style={styles.deleteBtn}
              onPress={() => onDelete(m)}
              accessibilityRole="button"
              accessibilityLabel={`Delete ${m.title}`}
            >
              <Text style={styles.deleteBtnText}>DELETE</Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
});

export function MeasurementLibraryScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const wide = useWideOnTablet();
  // RECORDS ONLY FOR 'open' (hunt 5, 2026-10-03): useToolsLocked is false
  // while the tier is unknown, so a failed membership read opened the library
  // (a lapsed member's old records, share and delete) — see ToolGatePending.
  const gate = useMemberGate();
  const locked = gate === 'locked';
  const toolKey = route.params?.toolKey;
  const all = useMeasurements(toolKey);
  const [openId, setOpenId] = useState<string | null>(null);
  /** The measurement being viewed full screen, or null. A thumbnail in a list
   *  row can show the SHAPE of a capture but not its detail — a 160-column
   *  waterfall in a list-width strip is a postage stamp — so the picture opens,
   *  the same gesture the live tools already use for their own displays. */
  const [enlarged, setEnlarged] = useState<SavedMeasurement | null>(null);
  // Give the picture the room the screen actually has, less the header and the
  // readout rows under it — a fixed height would crop on a small phone and
  // strand space on a large one.
  const { height: winH } = useWindowDimensions();
  const fsHeight = Math.max(PREVIEW_FULL_MIN_H, Math.round(winH * 0.52));
  const [compareMode, setCompareMode] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  // Multi-select (owner 2026-07-30): a second pick mode for bulk share/delete,
  // mutually exclusive with Compare. `selected` holds any number of ids.
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const pickMode = compareMode || selectMode;

  const pickedMs = useMemo(
    () => picked.map((id) => all.find((m) => m.id === id)).filter(Boolean) as SavedMeasurement[],
    [picked, all],
  );
  const report = pickedMs.length === 2 ? compareCompatibility(pickedMs[0], pickedMs[1]) : null;

  const onRowPress = useCallback(
    (m: SavedMeasurement) => {
      if (selectMode) {
        setSelected((prev) => (prev.includes(m.id) ? prev.filter((x) => x !== m.id) : [...prev, m.id]));
      } else if (compareMode) {
        setPicked((prev) =>
          prev.includes(m.id) ? prev.filter((x) => x !== m.id) : prev.length >= 2 ? [prev[1], m.id] : [...prev, m.id],
        );
      } else {
        setOpenId((prev) => (prev === m.id ? null : m.id));
      }
    },
    [compareMode, selectMode],
  );

  const onRowDelete = useCallback((m: SavedMeasurement) => {
    // confirmDialog: Alert.alert is a no-op on RN-web (QA night 2026-09-01).
    confirmDialog('Delete this measurement?', `Delete “${m.title}”? This cannot be undone.`, 'Delete', () => deleteMeasurement(m.id), {
      destructive: true,
    });
  }, []);

  /**
   * SHARE ONE MEASUREMENT. Prefers the PICTURE (owner, device pass 2026-09-11:
   * "the image is not shared… that is the whole idea of sharing the tools with
   * visuals"), and falls back to the text export only when there is genuinely
   * no picture to send, or the native capture is unavailable.
   *
   * The card has to be MOUNTED to be captured — view-shot photographs a real
   * view, it cannot render one offscreen from a description. So the target is
   * put into state, which mounts the card in the hidden host at the bottom of
   * this screen, and the capture happens on the following frame.
   */
  const shareCardRef = useRef<View>(null);
  const [shareTarget, setShareTarget] = useState<SavedMeasurement | null>(null);
  // One image share at a time (toddler pass 2026-09-30). onLayout can fire more
  // than once for the hidden card, and each call captured and opened its own
  // share sheet; a second row's SHARE tapped mid-capture swapped the target
  // under the first and was then cleared by it — silently never shared.
  const shareBusyRef = useRef(false);

  const onRowShare = useCallback((m: SavedMeasurement) => {
    if (shareBusyRef.current) return;
    // MultiMeter and tap-log deliberately have no drawable preview — their
    // honest presentation IS the numbers — so those go straight to text rather
    // than sharing an empty frame.
    if (!hasPreview(m) || !shareImage.isAvailable()) {
      void shareMeasurements([m]);
      return;
    }
    shareBusyRef.current = true;
    setShareTarget(m);
  }, []);

  /** Runs once the hidden card has laid out — see the host's onLayout. */
  const capturingRef = useRef(false);
  const captureAndShareTarget = useCallback(async () => {
    const m = shareTarget;
    if (!m || capturingRef.current) return;
    capturingRef.current = true;
    // The picture AND the words. The card carries the measurement; the message
    // carries the company name and the academy URL, which the OS renders as a
    // TAPPABLE link — burning that URL into the image made it a picture of a
    // link instead (owner, 2026-09-11: the blue link had disappeared).
    let ok = false;
    try {
      ok = await shareImage.captureAndShare(shareCardRef.current, m.title, measurementShareText(m));
    } finally {
      capturingRef.current = false;
      shareBusyRef.current = false;
    }
    setShareTarget(null);
    // Never leave the user with nothing: a capture that could not happen falls
    // back to the text share rather than silently doing nothing. It does NOT
    // claim the image was sent.
    if (!ok) void shareMeasurements([m]);
  }, [shareTarget]);

  // Bulk actions over the current selection.
  const selectedMs = useMemo(
    () => all.filter((m) => selected.includes(m.id)),
    [all, selected],
  );
  const onShareSelected = useCallback(() => void shareMeasurements(selectedMs), [selectedMs]);
  const onToggleAll = useCallback(() => {
    setSelected((prev) => (prev.length === all.length ? [] : all.map((m) => m.id)));
  }, [all]);
  const onDeleteSelected = useCallback(() => {
    if (selected.length === 0) return;
    confirmDialog(
      `Delete ${selected.length} measurement${selected.length === 1 ? '' : 's'}?`,
      `Delete ${selected.length} selected measurement${selected.length === 1 ? '' : 's'}? This cannot be undone.`,
      'Delete',
      () => {
        deleteMeasurement(selected); // one storage call, one popup if it fails
        setSelected([]);
      },
      { destructive: true },
    );
  }, [selected]);

  // ACADEMY GATE (fix 2026-08-28). The hub and the Frequency Counter already
  // route free users to the Paywall, but SIX tool screens (SPL, RTA, RT60,
  // MultiMeter, Spectrogram, Waveform) link straight here, and this destination
  // had no check — so the hub's 🔒 was decorative and any free account could
  // read the whole library. Gating at the destination covers every entry point.
  if (locked) {
    return (
      <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
        <View style={styles.header}>
          <Pressable onPress={() => safeGoBack(navigation)} hitSlop={BACK_HIT_SLOP} accessibilityRole="button" accessibilityLabel="Back">
            <Text style={styles.back} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>‹</Text>
          </Pressable>
          <View style={{ flexShrink: 1 }}>
            <Text style={styles.title}>SAVED MEASUREMENTS</Text>
            <Text style={styles.subtitle}>Academy membership</Text>
          </View>
        </View>
        <View style={{ padding: 16, gap: 12 }}>
          <MembershipRequiredNote what="open the saved measurement library" />
          <LockedButton label="SEE MEMBERSHIP" onPress={() => navigation.navigate('Paywall')} height={48} />
        </View>
      </View>
    );
  }
  if (gate !== 'open') {
    return (
      <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
        <View style={styles.header}>
          <Pressable onPress={() => safeGoBack(navigation)} hitSlop={BACK_HIT_SLOP} accessibilityRole="button" accessibilityLabel="Back">
            <Text style={styles.back} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>‹</Text>
          </Pressable>
          <View style={{ flexShrink: 1 }}>
            <Text style={styles.title}>SAVED MEASUREMENTS</Text>
          </View>
        </View>
        <View style={{ padding: 16, gap: 12 }}>
          <ToolGatePending gate={gate} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      <View style={[styles.header, wide]}>
        <Pressable onPress={() => safeGoBack(navigation)} hitSlop={BACK_HIT_SLOP} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.back} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>‹</Text>
        </Pressable>
        <View style={{ flexShrink: 1 }}>
          <Text style={styles.title}>SAVED MEASUREMENTS</Text>
          <Text style={styles.subtitle}>{toolKey ? toolByKey(toolKey).name : 'All tools'}</Text>
        </View>
        {/* ⛔ THIS SCREEN RE-PRESENTS AND SHARES THE NUMBERS, so it needs the
            note as much as the tools that produced them — arguably more. Every
            tool that MAKES these readings carries one; the library that stores,
            A/B compares and exports them had none, so a saved "97 dB SPL"
            travelled out of the context that qualified it. */}
        <AccuracyNote compact detail="These are SAVED readings from your phone’s UNCALIBRATED microphone and audio path — relative, for learning, and not certified measurements. Comparing two of them is still useful; quoting one as an absolute is not. For measurements you can act or report on, use a calibrated SPL meter or measurement mic." />
        <View style={{ flex: 1 }} />
        {all.length >= 2 && (
          <Pressable
            style={[styles.compareBtn, compareMode && styles.compareBtnOn]}
            onPress={() => {
              setCompareMode((c) => !c);
              setPicked([]);
              setSelectMode(false);
              setSelected([]);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: compareMode }}
            aria-pressed={compareMode}
            accessibilityLabel="Compare measurements"
          >
            <Text style={[styles.compareBtnText, compareMode && styles.compareBtnTextOn]}>
              {compareMode ? 'COMPARING' : 'COMPARE'}
            </Text>
          </Pressable>
        )}
        {(selectMode || all.length >= 1) && (
          <Pressable
            style={[styles.selectBtn, selectMode && styles.selectBtnOn]}
            onPress={() => {
              setSelectMode((s) => !s);
              setSelected([]);
              setCompareMode(false);
              setPicked([]);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: selectMode }}
            aria-pressed={selectMode}
            accessibilityLabel="Select measurements"
          >
            <Text style={[styles.selectBtnText, selectMode && styles.selectBtnTextOn]}>
              {selectMode ? 'DONE' : 'SELECT'}
            </Text>
          </Pressable>
        )}
      </View>

      {/* Bulk-action bar — shown only in multi-select (owner 2026-07-30). */}
      {selectMode && (
        <View style={styles.selectBar}>
          <Pressable onPress={onToggleAll} accessibilityRole="button" accessibilityLabel="Select all or clear">
            <Text style={styles.selectBarLink}>{selected.length === all.length && all.length > 0 ? 'CLEAR' : 'ALL'}</Text>
          </Pressable>
          <Text style={styles.selectBarCount}>{selected.length} selected</Text>
          <View style={{ flex: 1 }} />
          <Pressable
            style={[styles.selectBarBtn, selected.length === 0 && styles.selectBarBtnDisabled]}
            onPress={onShareSelected}
            disabled={selected.length === 0}
            accessibilityRole="button"
            accessibilityLabel="Share selected"
          >
            <Text style={styles.selectBarBtnText}>SHARE</Text>
          </Pressable>
          <Pressable
            style={[styles.selectBarBtn, styles.selectBarBtnDanger, selected.length === 0 && styles.selectBarBtnDisabled]}
            onPress={onDeleteSelected}
            disabled={selected.length === 0}
            accessibilityRole="button"
            accessibilityLabel="Delete selected"
          >
            <Text style={[styles.selectBarBtnText, styles.selectBarBtnTextDanger]}>DELETE</Text>
          </Pressable>
        </View>
      )}

      <FlatList
        data={all}
        keyExtractor={(m) => m.id}
        // Perf (hunt 2026-10-03): the defaults (windowSize 21) kept mounting
        // rows ten screens past the fold until all ~200 stored records were
        // built, competing with the first scroll. One screenful first, then
        // small batches inside a ~3-screen band either side.
        initialNumToRender={10}
        maxToRenderPerBatch={8}
        windowSize={7}
        // TABLET (owner iPad report 2026-10-06): the library takes the iPad's
        // width in two columns instead of a 560 pt strip between black
        // gutters. numColumns cannot change on a mounted list — re-key it.
        // A phone keeps one column and the 560 cap, exactly as before.
        key={wide ? 'cols-2' : 'cols-1'}
        numColumns={wide ? 2 : 1}
        columnWrapperStyle={wide ? styles.tabletRow : undefined}
        contentContainerStyle={[styles.scroll, wide, { paddingBottom: 28 + insets.bottom }]}
        renderItem={({ item }) => {
          const row = (
          <Row
            m={item}
            showTool={!toolKey}
            isOpen={openId === item.id}
            isPicked={selectMode ? selected.includes(item.id) : picked.includes(item.id)}
            pickMode={pickMode}
            onPress={onRowPress}
            onDelete={onRowDelete}
            onShare={onRowShare}
            onEnlarge={setEnlarged}
          />
          );
          return wide ? <View style={styles.tabletCell}>{row}</View> : row;
        }}
        ListHeaderComponent={
          <>
            {/* Unreadable but NOT empty (hunt 9, 2026-10-03): a measurement
                saved while the stored library could not be read is the only
                row in memory, so the list showed that one record as the whole
                library — the "could not be read" card lives in the EMPTY slot
                and never appeared. */}
            {measurementsUnreadable() && all.length > 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>SAVED MEASUREMENTS COULD NOT BE READ</Text>
                <Text style={styles.emptyBody}>
                  Your earlier measurements could not be read on this device just now, so only the ones
                  saved since are listed below. Nothing has been deleted. Leave this screen and come back
                  to try again.
                </Text>
              </View>
            ) : null}
            {compareMode && (
              <Text style={styles.compareHint}>
                {pickedMs.length < 2
                  ? `Select two measurements to compare (${pickedMs.length}/2).`
                  : 'Comparing the two selected measurements.'}
              </Text>
            )}

            {/* A/B compare panel (spec §8). */}
            {report && pickedMs.length === 2 && (
              <View style={styles.comparePanel}>
                <Text style={styles.comparePanelHead}>A / B COMPARE</Text>
                {!report.comparable ? (
                  <Text style={styles.compareBlocked}>{report.issues[0]?.message}</Text>
                ) : (
                  <>
                    <View style={styles.compareCols}>
                      {pickedMs.map((m, i) => (
                        <View key={m.id} style={styles.compareCol}>
                          <Text style={styles.compareColTag}>{i === 0 ? 'A' : 'B'}</Text>
                          <Text style={styles.compareColTitle} numberOfLines={2}>
                            {m.title}
                          </Text>
                          <QualityChip m={m} />
                          {payloadLines(m).map((l) => (
                            <View key={l.label} style={{ gap: 1 }}>
                              <Text style={styles.ctxKey}>{l.label}</Text>
                              <Text style={styles.compareVal}>{l.value}</Text>
                            </View>
                          ))}
                        </View>
                      ))}
                    </View>
                    {report.issues.length > 0 ? (
                      <View style={{ gap: 6 }}>
                        {report.issues.map((iss, i) => (
                          <Text key={`${iss.level}-${i}`} style={styles.compareWarn}>
                            ⚠ {iss.message}
                          </Text>
                        ))}
                      </View>
                    ) : (
                      <Text style={styles.compareOk}>Settings and conditions match — a fair comparison.</Text>
                    )}
                  </>
                )}
              </View>
            )}
          </>
        }
        ListEmptyComponent={
          measurementsUnreadable() ? (
            // A failed READ is not an empty library (toddler evening
            // 2026-10-02, pass 2): nothing was deleted, and coming back reads again.
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>SAVED MEASUREMENTS COULD NOT BE READ</Text>
              <Text style={styles.emptyBody}>
                This device could not read your measurement library just now. Nothing has been
                deleted. Leave this screen and come back to try again.
              </Text>
            </View>
          ) : !measurementsLoaded() ? (
            // Still reading (hunt 7, 2026-10-03): the library used to open on
            // the empty card below until the SQLite read landed — the
            // loading face of the three (house rule: loading / unreadable / empty).
            <View style={styles.emptyCard}>
              <Text style={styles.emptyBody}>Loading saved measurements…</Text>
            </View>
          ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>NO SAVED MEASUREMENTS YET</Text>
            <Text style={styles.emptyBody}>
              Measurements you save from the tools appear here with their full context — settings,
              input, calibration status, and quality. Every measurement tool's SAVE control stores
              its measurement here.
            </Text>
          </View>
          )
        }
      />

      {/* FULL-SCREEN VIEW. Deliberately a Modal over the library rather than a
          new route: the picture is a closer look at the row you already opened,
          not a place in the history you can get lost in, and BACK should return
          you to the list scrolled where you left it. */}
      <Modal
        visible={enlarged != null}
        transparent
        animationType="fade"
        statusBarTranslucent
        accessibilityViewIsModal
        onRequestClose={() => setEnlarged(null)}
      >
        <View style={[styles.fsBackdrop, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 14 }]}>
          {enlarged ? (
            <>
              <View style={styles.fsHead}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fsTitle} numberOfLines={2}>{enlarged.title}</Text>
                  <Text style={styles.fsMeta}>
                    {toolByKey(enlarged.tool_type).name} · {fmtWhen(enlarged.created_at)}
                  </Text>
                </View>
                <Pressable
                  onPress={() => setEnlarged(null)}
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                >
                  <Text style={styles.fsClose}>✕</Text>
                </Pressable>
              </View>
              {/* No onPress here — it is already as large as it gets, and a
                  tappable image with nothing to do is a dead control. */}
              <MeasurementPreview measurement={enlarged} height={fsHeight} />
              {/* The numbers stay with the picture. A chart is a shape; the
                  reading is what the measurement actually asserts. */}
              <View style={styles.fsRows}>
                {payloadLines(enlarged).map((l) => (
                  <View key={l.label} style={styles.ctxRow}>
                    <Text style={styles.ctxKey}>{l.label}</Text>
                    <Text style={styles.ctxVal}>{l.value}</Text>
                  </View>
                ))}
              </View>
            </>
          ) : null}
        </View>
      </Modal>

      {/* HIDDEN CAPTURE HOST for share-as-image.
          Mounted only while a share is in flight. It sits OFF-SCREEN rather
          than behind `opacity: 0` or `display: none`, because a view the
          compositor has optimised away captures blank — it has to genuinely
          render somewhere the user cannot see. `pointerEvents="none"` keeps it
          from eating touches if a layout ever puts it under a finger, and
          `collapsable={false}` (on the card itself) stops Android flattening it
          out of the native hierarchy, which would leave nothing to photograph.

          onLayout is the trigger: it fires once the card has real dimensions,
          which is exactly when a capture can succeed. Capturing on the same
          tick as the state change would photograph a zero-sized view. */}
      {shareTarget ? (
        <View style={styles.captureHost} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <MeasurementShareCard
            ref={shareCardRef}
            measurement={shareTarget}
            takenAt={fmtWhen(shareTarget.created_at)}
            toolName={toolByKey(shareTarget.tool_type).name}
            qualityLabel={QUALITY_LABEL[shareTarget.quality_state]}
            onLayout={() => void captureAndShareTarget()}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  // OPAQUE, not a scrim. At 96% the library rows and the SELECT button ghost
  // through behind the capture, which reads as a rendering fault rather than a
  // layer — and a measurement is the one thing on this screen that should have
  // nothing behind it.
  fsBackdrop: { flex: 1, backgroundColor: '#06060a', paddingHorizontal: 14, gap: 12 },
  /** Off-screen, not invisible — see the host's comment. Positioned far enough
   *  left that the full card width clears the viewport on any device. */
  captureHost: { position: 'absolute', left: -(SHARE_CARD_W + 40), top: 0, width: SHARE_CARD_W },
  fsHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  fsTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 16, letterSpacing: 0.8, color: colors.textPrimary },
  fsMeta: { fontFamily: fonts.mono, fontSize: 11, color: colors.textMuted, marginTop: 2 },
  fsClose: { fontFamily: fonts.oswaldSemiBold, fontSize: 22, color: colors.textSub, lineHeight: 26 },
  fsRows: { gap: 4 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingBottom: 10, ...readingColumn },
  back: { fontFamily: fonts.oswaldSemiBold, fontSize: 30, color: colors.textSub, marginTop: -4, paddingRight: 2 },
  title: { fontFamily: fonts.oswaldSemiBold, fontSize: 17, letterSpacing: 1.4, color: colors.textPrimary },
  subtitle: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: colors.textSub, marginTop: 1 },
  scroll: { padding: 16, paddingBottom: 28, gap: 10, ...readingColumn },
  // Tablet two-column list (owner iPad report 2026-10-06). A lone last record
  // keeps half the row instead of stretching across both columns.
  tabletRow: { gap: 10 },
  tabletCell: { flex: 1, maxWidth: '50%' },

  compareBtn: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#3a3a3a',
    backgroundColor: '#161616',
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  compareBtnOn: { borderColor: 'rgba(77,208,225,.7)', backgroundColor: '#0b1a1d' },
  compareBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: colors.textSecondary },
  compareBtnTextOn: { color: '#4dd0e1' },
  compareHint: { fontFamily: fonts.barlowRegular, fontSize: 13, color: colors.textSub, marginBottom: 10 },

  selectBtn: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#3a3a3a',
    backgroundColor: '#161616',
    paddingVertical: 7,
    paddingHorizontal: 12,
    marginLeft: 8,
  },
  selectBtnOn: { borderColor: 'rgba(255,193,84,.7)', backgroundColor: '#1c1608' },
  selectBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: colors.textSecondary },
  selectBtnTextOn: { color: colors.amber },

  selectBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#131316',
  },
  selectBarLink: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.2, color: colors.amber },
  selectBarCount: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: colors.textSub },
  selectBarBtn: { borderRadius: 7, borderWidth: 1, borderColor: '#3a3a3a', paddingVertical: 6, paddingHorizontal: 14 },
  selectBarBtnDanger: { borderColor: 'rgba(255,141,122,.5)' },
  selectBarBtnDisabled: { opacity: 0.4 },
  selectBarBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.2, color: colors.textSecondary },
  selectBarBtnTextDanger: { color: '#ff8d7a' },

  comparePanel: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(77,208,225,.5)',
    backgroundColor: '#0d1517',
    padding: 14,
    gap: 12,
    marginBottom: 10,
  },
  comparePanelHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.8, color: '#4dd0e1' },
  compareBlocked: { fontFamily: fonts.barlowSemiBold, fontSize: 13.5, lineHeight: 19, color: '#ff8d7a' },
  compareCols: { flexDirection: 'row', gap: 12 },
  compareCol: { flex: 1, gap: 7 },
  compareColTag: { fontFamily: fonts.oswaldBold, fontSize: 16, color: '#4dd0e1' },
  compareColTitle: { fontFamily: fonts.oswaldMedium, fontSize: 13.5, color: colors.textPrimary },
  compareVal: { fontFamily: fonts.mono, fontSize: 13.5, color: colors.textPrimary },
  compareWarn: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18.5, color: colors.amber },
  compareOk: { fontFamily: fonts.barlowRegular, fontSize: 13, color: '#5bff85' },

  emptyCard: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#131316',
    padding: 14,
    gap: 6,
  },
  emptyTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.6, color: colors.amberLabel },
  emptyBody: { fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19.5, color: colors.textSecondary },

  row: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#131316',
    padding: 12,
    gap: 10,
  },
  rowPicked: { borderColor: 'rgba(77,208,225,.7)' },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowTitle: { fontFamily: fonts.oswaldMedium, fontSize: 14.5, color: colors.textPrimary },
  rowMeta: { fontFamily: fonts.barlowRegular, fontSize: 12, color: colors.textSub, marginTop: 1 },
  qChip: { borderRadius: 5, borderWidth: 1, paddingVertical: 2.5, paddingHorizontal: 7, alignSelf: 'flex-start' },
  qChipText: { fontFamily: fonts.oswaldSemiBold, fontSize: 9.5, letterSpacing: 1.2 },

  pickBox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#3a3a3a',
    backgroundColor: '#101013',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickBoxOn: { borderColor: 'rgba(77,208,225,.8)', backgroundColor: '#0b1a1d' },
  pickMark: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, color: '#4dd0e1' },

  ctx: { gap: 5 },
  ctxRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  ctxKey: { fontFamily: fonts.oswaldSemiBold, fontSize: 10, letterSpacing: 1.2, color: colors.textSub },
  ctxVal: { fontFamily: fonts.mono, fontSize: 12.5, color: colors.textSecondary, flexShrink: 1, textAlign: 'right' },
  ctxValCalibrated: { color: '#5bff85' },
  ctxDivider: { height: 1, backgroundColor: '#26262c', marginVertical: 4 },
  ctxWarn: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 18, color: colors.amber },
  ctxNotes: { fontFamily: fonts.barlowItalic, fontSize: 12.5, color: colors.textMuted, marginTop: 4 },

  rowActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  shareBtn: {
    borderRadius: 7,
    borderWidth: 1,
    borderColor: 'rgba(77,208,225,.5)',
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  shareBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.2, color: '#4dd0e1' },
  deleteBtn: {
    borderRadius: 7,
    borderWidth: 1,
    borderColor: 'rgba(255,141,122,.5)',
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  deleteBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.2, color: '#ff8d7a' },
});
