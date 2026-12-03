/**
 * Picks the right drawing for a saved measurement, and says nothing when there
 * isn't one.
 *
 * Five of the six payload kinds carry a curve or an image; the MultiMeter
 * snapshot is a set of instrument readings whose honest presentation IS the
 * numbers, so it deliberately returns null rather than being given a chart to
 * justify its existence. `tap_log` likewise: a frequency, a period and a BPM
 * are three numbers, not a shape.
 *
 * Returning null is a real answer here, not a gap — the summary rows render
 * underneath every preview regardless, so a measurement without a picture
 * simply looks the way the whole library used to.
 */
import type { SavedMeasurement, SplLogPayload } from '../types';
import { PREVIEW_H } from './previewKit';
import { SpectrogramPreview } from './SpectrogramPreview';
import { WaveformPreview } from './WaveformPreview';
import { SpectrumPreview } from './SpectrumPreview';
import { TimelinePreview } from './TimelinePreview';
import { DecayPreview } from './DecayPreview';

/**
 * True when an SPL log stored at least one real level point to draw.
 *
 * ⛔ NO TIMELINE, NO CHART (rulings round 2026-12-02, tools R3). The SPL meter
 * does not capture a timeline yet, so saved logs carry `timeline: []`. Each
 * library row then drew an EMPTY chart frame reading "No usable level timeline
 * was stored…", and SHARE sent a PICTURE of that empty frame. Such a log now
 * has no preview at all: its LEQ / PEAK / DURATION rows are the whole record,
 * and SHARE sends them as text — the library's own rule for records with
 * nothing to draw.
 */
export function splLogHasTimeline(p: SplLogPayload): boolean {
  if (!Array.isArray(p.timeline)) return false;
  for (const v of p.timeline) if (Number.isFinite(v)) return true;
  return false;
}

/** True when this record has something to draw — lets a caller decide whether
 *  to offer "tap to enlarge" without rendering the chart first. */
export function hasPreview(m: SavedMeasurement): boolean {
  const p = m.data_payload;
  const k = p.kind;
  return (
    k === 'spectrogram_snapshot' ||
    k === 'waveform_snapshot' ||
    k === 'spectrum_trace' ||
    (p.kind === 'spl_log' && splLogHasTimeline(p)) ||
    k === 'impulse_response'
  );
}

export function MeasurementPreview({
  measurement,
  height = PREVIEW_H,
  onPress,
  forCapture = false,
}: {
  measurement: SavedMeasurement;
  height?: number;
  onPress?: () => void;
  /** Being rendered for a share-as-image capture rather than for the screen.
   *  Only the spectrogram cares — it is the one preview drawn with Skia, which
   *  view-shot cannot photograph (see SpectrogramPreview). The others are SVG
   *  and RN views, which capture as they appear, so they ignore this. */
  forCapture?: boolean;
}) {
  const p = measurement.data_payload;
  switch (p.kind) {
    case 'spectrogram_snapshot':
      return <SpectrogramPreview payload={p} height={height} onPress={onPress} forCapture={forCapture} />;
    case 'waveform_snapshot':
      return <WaveformPreview payload={p} height={height} onPress={onPress} />;
    case 'spectrum_trace':
      // The unit label is not derivable from the payload — a trace is dBFS
      // unless the RECORD says the input was calibrated, so the record has to
      // say so rather than the preview assuming.
      return (
        <SpectrumPreview
          payload={p}
          height={height}
          onPress={onPress}
          calibrationStatus={measurement.calibration_status}
        />
      );
    case 'spl_log':
      // Nothing stored to draw ⇒ no chart (see splLogHasTimeline).
      if (!splLogHasTimeline(p)) return null;
      // Same reason as the RTA trace: whether these levels are a calibrated
      // reading or an uncalibrated estimate is a property of the RECORD.
      return (
        <TimelinePreview
          payload={p}
          height={height}
          onPress={onPress}
          calibrationStatus={measurement.calibration_status}
        />
      );
    case 'impulse_response':
      return <DecayPreview payload={p} height={height} onPress={onPress} />;
    default:
      return null;
  }
}
