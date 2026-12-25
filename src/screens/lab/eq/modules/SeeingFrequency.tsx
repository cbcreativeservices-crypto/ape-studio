/**
 * SeeingFrequency — EQ Lab module 1 (owner spec 2026-08-07, lessons 1+3: the
 * SIGNATURE MOMENT). Live 1/3-octave spectrum from the phone microphone with a
 * LOW-CUT / HIGH-PASS control (OFF · 20…160 Hz): raising the cutoff rolls the
 * low end off and overlays the theoretical filter curve on the live spectrum
 * so the student physically watches it cover the low end of their own room.
 *
 * RACK UNIT (APE_LAB_UX_PROPOSAL 2026-08-23): this module renders the RackUnit
 * frame itself (EqModuleScreen gives rack modules the full height, no host
 * ScrollView). The spectrum PINS on the stage with the dynamic look-below-
 * 100 Hz / filter-response honesty line as its badge; HPF/SLOPE/RES read on
 * the bezel (MIC cell taps to pause/resume). The LOW CUT fader rides the dock
 * lane, snapping across the spec's cutoff ladder (OFF · 20…160 Hz) — sweeping
 * it while the room's spectrum reacts IS the signature moment. Tap the glass
 * to stop/start capture, exactly as before.
 *
 * Honesty rules (same grammar as RtaScreen, the shared chart idiom copied
 * locally per house rule):
 *  - bars = REAL native band frame only; Q2 gray slots for unresolvable bands;
 *  - the HPF curve is a DESIGNED RESPONSE — ANALYTIC overlay (fxViz grammar,
 *    amber), drawn over the bars, which are redrawn with the same 12 dB/oct
 *    roll-off applied (display preview, owner 2026-08-07) — the mic signal
 *    itself is never filtered; the copy calls it a preview, not a measurement;
 *  - phone-mic caveat stated unobtrusively (spec ruling);
 *  - never teach "visible LF ⇒ remove it" — remove UNWANTED energy while
 *    preserving useful content (spec ruling).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import type { BandsFrame, EngineConfig } from '../../../../../modules/ape-dsp';
import { useDspEngine, useReleaseMicOnBackground } from '../../../../features/tools/engine/useDspEngine';
import { LOUDNESS_STOPS } from '../../../../features/tools/levelColor';
import { butterworthHighPassDb } from '../../../../features/lab/fxViz';
import { colors, fonts } from '../../../../theme/tokens';
import { EngineGate } from '../../../tools/EngineGate';
import { RackUnit } from '../../rack/RackUnit';
import { useStageTextScale } from '../../rack/stageAspect';
import type { DockParam } from '../../rack/rackTypes';
import { GlossaryText } from '../../../../features/glossary/glossaryLink';
import type { EqModuleComponentProps } from './registry';
import { CheckQuestion } from '../../foundations/bits';

const FFT_SIZE = 8192;

/** The spec's cutoff ladder — OFF first, then 20 → 160 Hz. The dock fader
 *  snaps across exactly these positions (same value set as the old chip row). */
const HPF_CHOICES = [20, 40, 60, 80, 100, 120, 160] as const;
const HPF_STEPS: (number | null)[] = [null, ...HPF_CHOICES];

// ---- Glass geometry (dBFS → pixels; RtaScreen idiom, height-parametric for
//      the stage: the chart fills whatever glass the rack grants) ------------
const FLOOR_DB = -90;
const ZERO_Y = 16;
const GRID_DBS = [0, -30, -60, FLOOR_DB];
const GRID_DBS_MINOR = [-15, -45, -75];
const LABEL_TARGETS = [63, 250, 1000, 4000, 16000] as const;

// Chart chrome (visual standards rule 2 — shared idiom, local copy).
const PLOT_BG = '#0c0c0f';
const GRID = '#333846';
const GRID_MINOR = '#262b36';
const AXIS = '#5a6376';
const CAP_HALO = '#7fd4ff';
const CAP_CORE = '#d9f1ff';
const PEAK_TICK = '#ffe8b0';
const SLOT_GRAY = '#55555f';
const CURVE_AMBER = '#ffc64d';

/** Hz → fractional band index on the log-even center grid (for overlay x). */
/** Standard 1/3-octave centers, 20 Hz … 20 kHz — the no-mic fallback grid. */
const FALLBACK_CENTERS = Array.from({ length: 31 }, (_, k) => 20 * Math.pow(2, k / 3));

function fracIndexForHz(f: number, centers: number[]): number {
  const n = centers.length;
  if (n < 2) return 0;
  if (f <= centers[0]) {
    return Math.log(f / centers[0]) / Math.log(centers[1] / centers[0]);
  }
  if (f >= centers[n - 1]) {
    return n - 1 + Math.log(f / centers[n - 1]) / Math.log(centers[n - 1] / centers[n - 2]);
  }
  for (let i = 0; i < n - 1; i++) {
    if (f <= centers[i + 1]) {
      return i + Math.log(f / centers[i]) / Math.log(centers[i + 1] / centers[i]);
    }
  }
  return n - 1;
}

/** Nearest band index per labeled center (RtaScreen idiom). */
function bandLabels(centers: number[]): { i: number; text: string }[] {
  const out: { i: number; text: string }[] = [];
  for (const hz of LABEL_TARGETS) {
    let best = -1;
    let bestDist = Infinity;
    for (let i = 0; i < centers.length; i++) {
      if (centers[i] <= 0) continue;
      const d = Math.abs(Math.log2(centers[i] / hz));
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    if (best >= 0 && bestDist <= 0.5 && !out.some((l) => l.i === best)) {
      out.push({ i: best, text: hz >= 1000 ? `${hz / 1000}k` : `${hz}` });
    }
  }
  return out;
}

/** The pinned spectrum glass. Height-parametric version of the original
 *  PANEL_H panel: bars (low-cut applied — owner 2026-08-07), Q2 gray slots,
 *  peak ticks, the dashed look-below-100 Hz marker (HPF off) or the analytic
 *  filter curve (HPF on), and the labeled extreme-low-end edge. */
function SeeingGlass({
  w,
  h,
  bands,
  hpfHz,
}: {
  w: number;
  h: number;
  bands: BandsFrame | null;
  hpfHz: number | null;
}) {
  // Overlay labels are React Native <Text>: they do not grow with the SVG in
  // FULL SCREEN unless scaled (the Skia/overlay trap, legibility pass
  // 2026-09-26). 1 on the glass, rendered ÷ glass width when enlarged.
  const ts = useStageTextScale();
  const GUTTER = 26 * ts;
  const LABEL_H = 15 * ts;
  const chartW = Math.max(0, w - GUTTER - 6);
  const chartH = Math.max(60, h - LABEL_H - 4);
  // Everything drawn in pixels scales with `ts` too (parity pass 2026-09-26):
  // the bar caps, peak ticks, grid weights, curve stroke, corners and margins
  // are 2×/3× in FULL SCREEN — the bars themselves already widen with the glass.
  const zeroY = ZERO_Y * ts;
  const floorY = chartH - 8 * ts;
  const pxPerDb = (floorY - zeroY) / -FLOOR_DB;
  const yForDb = (db: number) => Math.max(2 * ts, zeroY - db * pxPerDb);

  // Fallback grid (fix 2026-08-31): with the mic denied/absent the glass drew
  // NOTHING while the badge promised "amber = the filter's response". The
  // DESIGNED curve now always draws on a standard 1/3-octave grid; the live
  // bars stay honestly absent.
  const centers = bands ? bands.centers : FALLBACK_CENTERS;
  const n = centers.length;
  const barW = n > 0 && chartW > 0 ? chartW / n : 0;
  const labels = bandLabels(centers);
  const pad = (barW > 3 * ts ? 1 : 0.5) * ts;

  /** X pixel for a frequency on the current band grid. */
  const xForHz = useCallback(
    (f: number) => {
      if (barW <= 0) return 0;
      const idx = fracIndexForHz(f, centers);
      return Math.min(chartW - 2 * ts, Math.max(2 * ts, (idx + 0.5) * barW));
    },
    [centers, barW, chartW, ts],
  );

  /** The analytic HPF response curve, drawn OVER the now-rolled-off bars as a
   *  reference of the filter's shape. 12 dB/oct Butterworth (mirrors the native
   *  Biquad); slope choices arrive with the Slopes module. */
  const hpfPath = useMemo(() => {
    if (hpfHz == null || barW <= 0 || chartW <= 0) return null;
    const PTS = 96;
    let curve = '';
    for (let k = 0; k <= PTS; k++) {
      const f = 20 * Math.pow(2, (10 * k) / PTS); // 20 Hz … ~20.48 kHz, log-even
      const g = Math.min(0, butterworthHighPassDb(hpfHz, f));
      const y = Math.min(floorY, yForDb(g));
      curve += `${k === 0 ? 'M' : 'L'}${xForHz(f).toFixed(1)} ${y.toFixed(1)}`;
    }
    return curve;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hpfHz, barW, chartW, xForHz, floorY]);

  return (
    <View style={styles.glassRow}>
      <View style={{ width: GUTTER, height: chartH }}>
        {GRID_DBS.map((db) => (
          <Text key={db} style={[styles.gutterLabel, { top: yForDb(db) - 8 * ts, fontSize: 10 * ts }]}>
            {db}
          </Text>
        ))}
      </View>
      <View style={{ flex: 1 }}>
        {chartW > 0 && (
          <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={chartW} height={chartH}>
            <Defs>
              {/* App-wide MIDI level ramp anchored to the dB scale —
                  loudness colour standard (blue floor → red 0 dBFS). */}
              <LinearGradient id="eqSpecFill" x1="0" y1={zeroY} x2="0" y2={floorY} gradientUnits="userSpaceOnUse">
                {LOUDNESS_STOPS.map((s) => (
                  <Stop key={s.pos} offset={String(s.pos)} stopColor={s.color} />
                ))}
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={chartW} height={chartH} rx={8 * ts} fill={PLOT_BG} />
            {GRID_DBS_MINOR.map((db) => (
              <Line key={db} x1={2 * ts} y1={yForDb(db)} x2={chartW - 2 * ts} y2={yForDb(db)} stroke={GRID_MINOR} strokeWidth={0.75 * ts} />
            ))}
            {GRID_DBS.map((db) => (
              <Line
                key={db}
                x1={2 * ts}
                y1={yForDb(db)}
                x2={chartW - 2 * ts}
                y2={yForDb(db)}
                stroke={db === 0 ? AXIS : GRID}
                strokeWidth={(db === 0 ? 1.2 : db === FLOOR_DB ? 1.5 : 1) * ts}
              />
            ))}
            {bands != null &&
              bands.centers.map((c, i) => {
                const x = i * barW + pad;
                const bw = Math.max(1, barW - pad * 2);
                if (!bands.resolvable[i]) {
                  // Q2 honest gray-out: dim slot, NO bar, NO tick.
                  return (
                    <Rect key={`slot-${c}`} x={x} y={zeroY} width={bw} height={floorY - zeroY} fill={SLOT_GRAY} fillOpacity={0.14} />
                  );
                }
                // Apply the low-cut to the DISPLAYED bars (owner 2026-08-07):
                // the filter actually rolls the low end off, not just an
                // overlay. 12 dB/oct.
                const roll = hpfHz != null ? butterworthHighPassDb(hpfHz, c) : 0;
                const level = bands.levelsDb[i] + roll;
                const peak = bands.peakHoldDb[i] + roll;
                const barTop = yForDb(level);
                return (
                  <G key={`band-${c}`}>
                    {level > FLOOR_DB && (
                      <>
                        <Rect x={x} y={barTop} width={bw} height={floorY - barTop} fill="url(#eqSpecFill)" fillOpacity={0.96} />
                        <Rect x={x - 0.75 * ts} y={barTop - 2.5 * ts} width={bw + 1.5 * ts} height={5 * ts} rx={1.5 * ts} fill={CAP_HALO} fillOpacity={0.22} />
                        <Rect x={x} y={barTop - 1.1 * ts} width={bw} height={2.2 * ts} rx={1 * ts} fill={CAP_CORE} fillOpacity={0.95} />
                      </>
                    )}
                    {peak > FLOOR_DB && (
                      <Rect x={x + bw * 0.1} y={yForDb(peak) - 1 * ts} width={bw * 0.8} height={2 * ts} rx={1 * ts} fill={PEAK_TICK} fillOpacity={0.95} />
                    )}
                  </G>
                );
              })}
            {/* HPF OFF: a static dashed marker frames the lesson — "look below
                100 Hz". ON: the analytic curve takes over. */}
            {hpfHz == null && (
              <Line
                x1={xForHz(100)}
                y1={zeroY}
                x2={xForHz(100)}
                y2={floorY}
                stroke={CURVE_AMBER}
                strokeWidth={1 * ts}
                strokeDasharray={`${4 * ts} ${4 * ts}`}
                strokeOpacity={0.55}
              />
            )}
            {/* The filter's response, over the now-rolled-off bars. */}
            {hpfPath != null && (
              <Path d={hpfPath} stroke={CURVE_AMBER} strokeWidth={2 * ts} fill="none" strokeOpacity={0.9} />
            )}
          </Svg>
        )}
        <View style={{ height: LABEL_H }}>
          {/* The extreme low end is labeled explicitly on the left (owner
              2026-08-07) — what frequency the leftmost band is. */}
          {chartW > 0 && bands != null && bands.centers.length > 0 && (
            <Text style={[styles.freqLabel, styles.freqLabelEdge, { left: 0, width: 48 * ts, fontSize: 10 * ts }]}>
              {Math.round(bands.centers[0])} Hz
            </Text>
          )}
          {chartW > 0 &&
            labels.map((l) => (
              <Text key={l.text} style={[styles.freqLabel, { left: (l.i + 0.5) * barW - 24 * ts, width: 48 * ts, fontSize: 10 * ts }]}>
                {l.text}
              </Text>
            ))}
        </View>
      </View>
    </View>
  );
}

export function SeeingFrequencyModule(p: EqModuleComponentProps) {
  // Ref-stable config (RtaScreen rule): useDspEngine's start() closes over this
  // object. spectrumEnabled MUST stay true — the native engine only runs the
  // FFT when spectrum is enabled and the band frame is derived from that FFT.
  const cfg = useRef<EngineConfig>({
    fftSize: FFT_SIZE,
    fraction: 3,
    spectrumEnabled: true,
    bandAvgAlpha: 0.35,
  }).current;
  const { state, frames, start, stop, lastError } = useDspEngine(cfg, { bands: true });

  // Low-cut selection — null = OFF (the lesson starts with the filter off).
  const [hpfHz, setHpfHz] = useState<number | null>(null);

  // STOP holds the frozen panel on-screen instead of collapsing (RTA idiom).
  const [micPaused, setMicPaused] = useState(false);
  useEffect(() => {
    if (state === 'running') setMicPaused(false);
  }, [state]);
  const onStart = useCallback(() => void start(), [start]);
  const onStop = useCallback(() => {
    setMicPaused(true);
    stop();
  }, [stop]);
  // ⛔ THE MIC OPENS ONLY ON A TAP (lab fix round 2026-11-14, F7 item 1). This
  // used useToolAutoStart — the TOOLS' "straight into the live tool" rule
  // (owner 2026-08-01, written for the RTA, SPL meter and the other tools) —
  // so opening this LESSON from the EQ Lab menu opened the phone microphone
  // (and, on a first run, raised the OS permission prompt) before the learner
  // had touched anything. A lesson is not a tool the learner asked to run:
  // the mic now starts on the MIC key or a tap on the display, never on
  // arrival. Background release stays (pattern hunt P20, 2026-10-02): Home
  // still closes a running mic, and nothing reopens it by itself.
  useReleaseMicOnBackground(state, stop);

  const bands = frames.bands;
  const anyUnresolvable = bands != null && bands.resolvable.some((r) => !r);

  // The teaching fader: the cutoff ladder as one lane, snapped to the spec's
  // exact positions. Riding it while the room reacts is the signature moment.
  const stepIdx = Math.max(0, HPF_STEPS.findIndex((v) => v === hpfHz));
  const lastStep = HPF_STEPS.length - 1;
  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'cutoff',
      label: 'LOW CUT',
      value: stepIdx / lastStep,
      onChange: (t) => setHpfHz(HPF_STEPS[Math.round(Math.max(0, Math.min(1, t)) * lastStep)]),
      format: () => (hpfHz == null ? 'OFF' : `${hpfHz} Hz`),
    },
    // Mic capture on/off (was a tap on the MIC bezel cell — owner rule
    // 2026-10-10: the bezel is read-only; controls dock). Tapping the glass
    // still toggles it too (standing rule 2026-07-31).
    { kind: 'toggle', id: 'mic', label: 'MIC', value: state === 'running', onToggle: state === 'running' ? onStop : onStart },
  ];

  return (
    <RackUnit
      initialParam="cutoff"
      params={params}
      stage={{
        size: 'L', // the live spectrum IS the lesson — the signature moment
        fullScreen: true, // legibility pass 2026-09-26 — the rack renders the dock inside
        badge:
          hpfHz == null
            ? '◂ look below 100 Hz — what energy lives there even when the room seems quiet?'
            : `HPF ${hpfHz} Hz · 12 dB/OCT — the low end is rolled off; amber = the filter’s response`,
        bezel: [
          { k: 'HPF', caption: 'low cut', v: hpfHz == null ? 'OFF' : `${hpfHz} Hz` },
          { k: 'SLOPE', caption: 'how steep', v: '12/OCT' },
          { k: 'RES', caption: 'bar width', v: '1/3 OCT' },
          {
            k: 'MIC',
            v: state === 'running' ? 'LIVE' : micPaused ? 'PAUSED' : 'OFF',
            tint: state === 'running' ? undefined : '#7a7f8a',
          },
        ],
        render: (w, h) => (
          // Tapping the display toggles START/STOP (standing rule 2026-07-31).
          <Pressable
            onPress={state === 'running' ? onStop : onStart}
            accessibilityRole="button"
            accessibilityLabel={state === 'running' ? 'Tap to stop capture' : 'Tap to start capture'}
            style={{ width: w, height: h, justifyContent: 'center' }}
          >
            <SeeingGlass w={w} h={h} bands={bands} hpfHz={hpfHz} />
          </Pressable>
        ),
      }}
    >
      <View style={styles.well}>
        {/* Signature-moment framing (spec: appears very early, before any EQ). */}
        <GlossaryText style={styles.body}>
          Your room isn’t silent at low frequencies. Watch the lower end of the spectrum — heating and air conditioning (HVAC),
          traffic, handling noise, vibration and wind put energy below 100 Hz even when you don’t
          perceive much sound.
        </GlossaryText>

        {/* Honest not-ready card (absent/spike/denied/error). */}
        <EngineGate state={state} lastError={lastError} onRetry={onStart} />
        {/* Mic OFF until a tap (F7 item 1): say how to start it, never
            "Starting…" over a mic nobody asked for. */}
        {!micPaused && state === 'idle' && (
          <Text style={styles.starting}>The microphone is off. Tap MIC, or tap the display, to let it listen to your room.</Text>
        )}
        {!micPaused && state === 'starting' && <Text style={styles.starting}>Starting the analyzer…</Text>}
        {anyUnresolvable && (
          <Text style={styles.grayNote}>Gray bands: there is not enough detail to measure these correctly</Text>
        )}

        <Text style={styles.caption}>
          The bars are redrawn as if your room’s sound had passed the low-cut, and the amber curve
          is the filter’s designed shape. Nothing in the room changes; this is a preview, not a
          measurement after filtering.
        </Text>

        <Text style={styles.body}>
          This is why low-cut controls appear on microphones, consoles, preamps and channel
          strips. Low frequencies are not bad. The aim is to remove UNWANTED low-frequency
          energy and keep the useful content.
        </Text>

        {/* Retrieval (learning pass 2026-08-31) — NEW COPY, owner review. */}
        {/* Work done (phase 3): this module counts when its check is answered right. */}
        <CheckQuestion
          onSolved={p.onDone}
          spec={{
            question: 'The amber curve on the display is…',
            options: [
              'The filter’s designed shape',
              'A measurement of the room after filtering',
              'The microphone’s own frequency response',
            ],
            correctIdx: 0,
            reveal:
              'The amber curve is the filter’s designed shape, worked out from its math. The bars below it are redrawn as if that filter were in place, so you can see what it would take away before you take it.',
            // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
            why: {
              1: 'Nothing is measured after filtering here: the mic signal is never filtered. Read the caption under the display.',
              2: 'The mic’s own response is not drawn here; the amber curve appears only when you move LOW CUT.',
            },
            wrongHint: 'Read the caption under the display: what does it say the amber curve is?',
          }}
        />

        {/* Spec ruling: the caveat is stated, but unobtrusively. */}
        <Text style={styles.caveat}>
          A phone microphone is fine for learning, but it is not a calibrated measuring tool. 1/3
          OCT · FFT {FFT_SIZE}.
        </Text>
      </View>
    </RackUnit>
  );
}

const styles = StyleSheet.create({
  well: { gap: 12 },
  body: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  starting: { fontFamily: fonts.barlowRegular, fontSize: 13, color: colors.textSub },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
  caveat: { fontFamily: fonts.barlowRegular, fontSize: 11.5, lineHeight: 15, color: '#6b6f7a', marginTop: 4 },
  grayNote: { fontFamily: fonts.barlowRegular, fontSize: 11.5, color: '#7a7f8a' },

  glassRow: { flexDirection: 'row', gap: 6, paddingHorizontal: 4 },
  gutterLabel: { position: 'absolute', right: 0, fontFamily: fonts.mono, fontSize: 10, color: colors.textSub },
  freqLabel: { position: 'absolute', width: 48, textAlign: 'center', fontFamily: fonts.mono, fontSize: 10, color: colors.textSub },
  freqLabelEdge: { textAlign: 'left', color: colors.amber },
});
