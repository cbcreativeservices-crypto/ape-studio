/**
 * meter/modMeterA — Visual Audio Analysis Lab MODULES 1–4 (owner spec
 * 2026-07-29): Waveform · Peak Meter · VU/RMS (the flagship) · Loudness.
 *
 * RACK UNIT (APE_LAB_UX_PROPOSAL 2026-08-23): each module renders the RackUnit
 * frame ITSELF (MeterModuleScreen gives rack modules the full height, no host
 * ScrollView). The meter IS the module, so the viz PINS on the stage glass
 * (size L, height-parametric); the REAL engine numbers (meterEngine only —
 * peakOf/rmsOf/dcOf/db/crestDb/vuStep/simulateLoudness) read on the BEZEL
 * (PK HOLD is a readout; the RESET HOLD dock key clears it — owner rule
 * 2026-10-10: the bezel is read-only); GAIN/DC ride the
 * dock LANE; the SIGNAL collection opens a STICKY tray (A/B while the meter
 * reacts). Only teaching prose, mistakes and CheckQuestions scroll — each
 * well ends in its own guided-lesson entry row (the host row does not render
 * for rack modules).
 *
 * HONESTY: every stage badge carries the standing "SYNTHESIZED TEACHING
 * SIGNAL" disclosure (§1.7) — these are deterministic teaching buffers, not
 * live audio — and states the dBFS scale; the Loudness badge is the verbatim
 * simplified-BS.1770 model disclosure (kept full-width in the well too).
 *
 * NO Skia in this file: the meter views load solely through
 * skiaGate.requireVizMeters(); pre-Skia clients render VizUnavailableCard on
 * the glass and every bezel readout (pure meterEngine math) keeps working.
 * viz.usePhaseClock is called only inside the always-rendered host components
 * below — the established pattern (hooks never conditional).
 *
 * The numbers ALWAYS match the picture: readouts are computed from exactly
 * the processed signal the view draws (raw engine signal × gain, + DC,
 * ± polarity) — no hidden normalization.
 */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CollapsibleSection } from '../../LabShell';
import { VizUnavailableCard, type CheckSpec } from '../../foundations/bits';
import { GoalCheck } from '../moduleGoal';
import { ListeningSoonCard, MythReality, PanelCard, ReadoutGrid, dstyles } from '../../digital/bits';
import { levelColor } from '../../../../features/tools/levelColor';
import { colors, fonts } from '../../../../theme/tokens';
import { RackUnit } from '../../rack/RackUnit';
import { useFirstLabVisit } from '../../rack/learnFirstStore';
import { getLabPreview } from '../../../../features/lab/labPreviewStore';
import type { BezelItem, DockParam } from '../../rack/rackTypes';
import {
  SIGNAL_LABELS,
  SIGNAL_BLURBS,
  crestDb,
  db,
  dcOf,
  peakOf,
  renderSignal,
  rmsOf,
  simulateLoudness,
  vuStep,
  VU_LINEUP_DB,
  VU_REF_DBFS,
  type SignalKey,
} from '../meterEngine';
import { requireVizMeters, type VizMetersModule } from '../skiaGate';
import type { MeterModuleProps } from '../MeterModuleScreen';

// ─────────────────────────────────────────────────────────────────────────────
// Shared helpers — formatting + trivial staging only; every meter number
// comes from meterEngine.

const RED = '#ff6b5e';

const gainLin = (gDb: number) => Math.pow(10, gDb / 20);
/** 0.5 dB snap keeps the processed-buffer memo key stable while dragging. */
const snapHalfDb = (v: number) => Math.round(v * 2) / 2;

const fmtDb = (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(1)} dB`;
/** Compact signed dB for bezel cells / dock buttons (unit lives on the badge). */
const fmtDbC = (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}`;

/** Gain / polarity / DC staging — exactly what the meter views draw. */
function processed(sig: number[], gDb: number, dcOff = 0, invert = false): number[] {
  const g = gainLin(gDb);
  return sig.map((v) => (invert ? -v : v) * g + dcOff);
}

/** Count of distinct over-full-scale runs (the OVER lamp's trip events). */
function overRuns(x: number[]): number {
  let runs = 0;
  let inOver = false;
  for (const v of x) {
    const over = Math.abs(v) >= 1;
    if (over && !inOver) runs++;
    inOver = over;
  }
  return runs;
}

/** Max VU-needle deflection across the buffer — the engine's vuStep (~300 ms
 *  ballistic) chasing the rectified signal over the ~1.5 s teaching clip. */
function needleMaxOf(x: number[], durSec = 1.5): number {
  const dt = durSec / Math.max(1, x.length);
  let needle = 0;
  let top = 0;
  for (const v of x) {
    needle = vuStep(needle, Math.abs(v), dt);
    top = Math.max(top, needle);
  }
  return top;
}

/** Compact signal name for the dock button (~7 mono chars). */
const SIGNAL_SHORT: Partial<Record<SignalKey, string>> = {
  speech: 'SPEECH',
  kick: 'KICK',
  guitar: 'GUITAR',
  whitenoise: 'WHITE',
  pinknoise: 'PINK',
  snare: 'SNARE',
  organ: 'ORGAN',
  music: 'MUSIC',
};
const shortSignal = (s: SignalKey) => SIGNAL_SHORT[s] ?? SIGNAL_LABELS[s].toUpperCase();

/** The SIGNAL collection as a STICKY dock tray (teaching A/B: pick applies and
 *  the tray stays open while the pinned meter reacts). Per-signal long-press
 *  opens its most relevant lesson — the old SignalChips contract preserved. */
function signalParam(
  selected: SignalKey,
  onSelect: (s: SignalKey) => void,
  options: SignalKey[],
  help: (k?: string) => void,
  helpKeys: Partial<Record<SignalKey, string>>,
  fallbackKey: string,
): DockParam {
  return {
    kind: 'options',
    id: 'signal',
    label: 'SIGNAL',
    valueLabel: shortSignal(selected),
    sticky: true,
    options: options.map((s) => ({
      id: s,
      label: SIGNAL_LABELS[s].toUpperCase(),
      blurb: SIGNAL_BLURBS[s],
      onLongPress: () => help(helpKeys[s] ?? fallbackKey),
    })),
    selectedId: selected,
    onSelect: (id) => onSelect(id as SignalKey),
    helpKey: fallbackKey,
  };
}

/** COMMON MISTAKES starts CLOSED (owner 2026-11-21: "Build all 40",
 *  collapsed-sections proposal): extra reading, one tap away. Its title moved
 *  from the card's eyebrow to the fold's header; every line is kept. */
function MistakesCard({ items }: { items: string[] }) {
  return (
    <CollapsibleSection title="COMMON MISTAKES" startOpen={false}>
      <PanelCard>
        {items.map((m) => (
          <Text key={m} style={dstyles.body}>
            {'•'} {m}
          </Text>
        ))}
      </PanelCard>
    </CollapsibleSection>
  );
}

/** Guided-lesson entry at the BOTTOM of each rack well (the host renders this
 *  row only for non-rack modules — MeterModuleScreen lessonRow styling). */
function LessonRow({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      style={styles.lessonRow}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Open the guided lesson"
    >
      <Text style={styles.lessonRowText}>ⓘ GUIDED LESSON — long-press any control for its own entry</Text>
    </Pressable>
  );
}

/** Pre-Skia fallback centered on the stage glass (readouts keep working). */
function StageUnavailable({ w, h }: { w: number; h: number }) {
  return (
    <View style={{ width: w, height: h, justifyContent: 'center', padding: 12 }}>
      <VizUnavailableCard />
    </View>
  );
}

// ── Inner viz hosts — rendered only when the viz module loaded, so the
//    phase-clock hook is called unconditionally within them (the pattern). ───

function WaveformHost({
  viz,
  width,
  height,
  focused,
  signal,
  gainDb,
  dcOffset,
  invert,
}: {
  viz: VizMetersModule;
  width: number;
  height: number;
  focused: boolean;
  signal: SignalKey;
  gainDb: number;
  dcOffset: number;
  invert: boolean;
}) {
  const phase = viz.usePhaseClock(focused, 0.5);
  return (
    <viz.WaveformView
      width={width}
      height={height}
      signal={signal}
      gain={gainLin(gainDb)}
      dcOffset={dcOffset}
      invertPolarity={invert}
      showClip
      phase={phase}
    />
  );
}

function PeakHost({
  viz,
  width,
  height,
  focused,
  signal,
  gainDb,
}: {
  viz: VizMetersModule;
  width: number;
  height: number;
  focused: boolean;
  signal: SignalKey;
  gainDb: number;
}) {
  const phase = viz.usePhaseClock(focused, 0.9);
  return <viz.PeakMeterView width={width} height={height} signal={signal} gain={gainLin(gainDb)} phase={phase} />;
}

function VuHost({
  viz,
  width,
  height,
  focused,
  signal,
  gainDb,
}: {
  viz: VizMetersModule;
  width: number;
  height: number;
  focused: boolean;
  signal: SignalKey;
  gainDb: number;
}) {
  const phase = viz.usePhaseClock(focused, 0.7);
  // The SPL tool's photoreal VU face (owner 2026-10-10: the two must look the same).
  return <viz.VuSkinView width={width} height={height} signal={signal} gain={gainLin(gainDb)} phase={phase} running={focused} rms0={Math.pow(10, VU_REF_DBFS / 20)} />;
}

function LoudnessHost({
  viz,
  width,
  height,
  focused,
  signal,
}: {
  viz: VizMetersModule;
  width: number;
  height: number;
  focused: boolean;
  signal: SignalKey;
}) {
  const phase = viz.usePhaseClock(focused, 0.25);
  return <viz.LoudnessView width={width} height={height} signal={signal} phase={phase} />;
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 1 — WAVEFORM (amplitude · polarity · clipping · silence · transients ·
// DC offset · dynamic range)

const WAVEFORM_SIGNALS: SignalKey[] = ['speech', 'kick', 'guitar', 'whitenoise'];
const WAVEFORM_HELP: Partial<Record<SignalKey, string>> = {
  speech: 'dynamic_range_view',
  kick: 'transients',
  guitar: 'waveform_read',
  whitenoise: 'dynamic_range_view',
};

const WAVEFORM_MISTAKES = [
  'Reading a tall waveform as a LOUD one — height is peak amplitude; loudness depends on the average level (Modules 2–3).',
  'Missing DC offset because "the take plays fine" — the wave sits off center, which uses up headroom and makes a thump at every edit.',
  'Trying to fix a clipped peak with a fader — the shape above full scale was never stored; gain scales what is left.',
  'Judging dynamic range from one zoom level — zoom out to compare the loud and quiet parts, then zoom in to check the transients (the short, sharp hits).',
];

const WAVEFORM_CHECKS: CheckSpec[] = [
  {
    question:
      'In a take, the silence between phrases is drawn as a flat line sitting ABOVE the center line. What is on the recording?',
    options: [
      'Clipping — the flat line is a sheared-off peak',
      'DC offset — a constant voltage added to the whole signal',
      'Room tone — normal background noise',
      'Nothing wrong — silence can sit anywhere on the axis',
    ],
    correctIdx: 1,
    why: {
      0: 'Clipping shears the PEAKS flat at the rails. This flat line sits in the quiet gaps, between the phrases.',
      2: 'Room tone is small random noise around the center line, not a flat line lifted off it.',
      3: 'Digital silence is zeros, and zero is drawn on the center line. Look at where this line sits.',
    },
    reveal:
      'True digital silence is zeros, drawn AT the center line. A flat line OFF center means a constant (DC) voltage was added to every sample: it steals headroom from one side and clicks or thumps at every edit point. Raise the DC slider in the dock and watch the whole picture ride up without getting any "louder".',
    wrongHint: 'Where must true digital silence sit on the vertical axis?',
  },
  {
    question:
      'You clipped a peak while recording, then turned the file down 6 dB. The flat-topped peak…',
    options: [
      'Rounds back into shape — gain works both ways',
      'Stays flat, just quieter — the missing curve was never stored',
      'Repairs itself when you normalize',
      'Comes back if you export at 32-bit float',
    ],
    correctIdx: 1,
    why: {
      0: 'Turning down scales what was stored. The samples above full scale were never stored, so there is nothing to round back.',
      2: 'Normalizing is only gain. It moves the flat top up or down; it cannot invent the missing shape.',
      3: 'Float matters while you mix inside the computer. This clip happened at the converter, before any file existed.',
    },
    reveal:
      'The converter could only write values up to full scale, so every sample above it was stored as the SAME maximum value. The curve that used to be there was discarded at capture — later gain just scales what survived, flat top included. That is why clip damage is unrecoverable and headroom is cheap insurance.',
    wrongHint: 'What did the converter actually write for the samples above full scale?',
  },
];

export function WaveformModule(p: MeterModuleProps) {
  const viz = useState(() => requireVizMeters())[0];
  const [signal, setSignal] = useState<SignalKey>('speech');
  const [gainDb, setGainDb] = useState(0);
  const [dcOff, setDcOff] = useState(0);
  const [invert, setInvert] = useState(false);

  const sig = useMemo(() => renderSignal(signal), [signal]);
  const { clipped, overSamples, overDriveDb } = useMemo(() => {
    const proc = processed(sig, gainDb, dcOff, invert);
    const rawPeak = peakOf(proc);
    return {
      clipped: proc.map((v) => Math.max(-1, Math.min(1, v))),
      overSamples: proc.filter((v) => Math.abs(v) >= 1).length,
      overDriveDb: rawPeak >= 1 ? db(rawPeak) : 0,
    };
  }, [sig, gainDb, dcOff, invert]);

  const dcPct = dcOf(clipped) * 100;
  const bezel: BezelItem[] = [
    { k: 'PEAK', v: fmtDbC(db(peakOf(clipped))), helpKey: 'waveform_read' },
    { k: 'RMS', v: fmtDbC(db(rmsOf(clipped))), helpKey: 'waveform_read', caption: 'average' },
    { k: 'CREST', v: `${crestDb(clipped).toFixed(1)}dB`, helpKey: 'waveform_read', caption: 'spiky?' },
    { k: 'DC', v: `${dcPct >= 0 ? '+' : ''}${dcPct.toFixed(1)}%`, helpKey: 'dc_offset', caption: 'shift' },
    {
      k: 'CLIP', caption: 'clipped?',
      // The word OVER on its own sub line keeps the CLIP key at 390 (beginner
      // audit 2026-11-14: "+5.4 OVER" lost its key).
      v: overSamples > 0 ? `+${overDriveDb.toFixed(1)}` : 'CLEAN',
      sub: overSamples > 0 ? 'OVER' : undefined,
      tint: overSamples > 0 ? RED : undefined,
      helpKey: 'clipping_view',
      flex: 1.2,
    },
  ];

  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'gain',
      label: 'GAIN',
      level: true,
      value: (gainDb + 12) / 30,
      onChange: (v) => setGainDb(snapHalfDb(-12 + v * 30)),
      format: () => fmtDb(gainDb),
      formatShort: () => fmtDbC(gainDb),
      tint: levelColor((gainDb + 12) / 30),
      helpKey: 'clipping_view',
    },
    {
      kind: 'fader',
      id: 'dc',
      label: 'DC',
      value: (dcOff + 0.3) / 0.6,
      onChange: (v) => setDcOff(Math.round((v * 0.6 - 0.3) * 100) / 100),
      format: () => `${dcOff >= 0 ? '+' : ''}${(dcOff * 100).toFixed(0)} %`,
      helpKey: 'dc_offset',
    },
    signalParam(signal, setSignal, WAVEFORM_SIGNALS, p.help, WAVEFORM_HELP, 'waveform_read'),
    { kind: 'toggle', id: 'inv', label: 'Ø POL', value: invert, onToggle: () => setInvert(!invert), helpKey: 'waveform_read' },
    { kind: 'action', id: 'dc0', label: 'DC→0', onPress: () => setDcOff(0) },
  ];

  return (
    <RackUnit
      initialParam="gain"
      params={params}
      onHelp={p.help}
      stage={{
        size: 'L', // the picture IS the module
        fullScreen: true, // the rack's FULL SCREEN, dock inside it (legibility pass 2026-09-25)
        modelNote: SIGNAL_NOTE,
        bezel,
        onGuide: () => p.help('waveform_read'),
        render: (w, h) =>
          viz ? (
            <WaveformHost
              viz={viz}
              width={w}
              height={h}
              focused={p.focused}
              signal={signal}
              gainDb={gainDb}
              dcOffset={dcOff}
              invert={invert}
            />
          ) : (
            <StageUnavailable w={w} h={h} />
          ),
      }}
    >
      <View style={{ gap: 12 }}>
        <Text style={dstyles.body}>
          Raise the GAIN slider until the peaks hit the rails (the top and bottom limits), move DC off
          center, and flip the Ø POL key. The readout numbers are computed from exactly the signal in the picture.
        </Text>

        <CollapsibleSection title="READING THE PICTURE — CUE BY CUE">
          <Text style={dstyles.body}>
            HEIGHT is amplitude — the peak readout, nothing more. SYMMETRY around the center
            shows how evenly the wave swings up and down. With DC at 0 %, tap the Ø POL key and the picture flips upside-down
            while every number but the DC sign stays put — polarity changes nothing about level. An
            offset you added stays where it is: Ø POL flips the sound, not the offset. FLAT TOPS at
            the rails are clipping — push GAIN up and watch the wave turn red the moment the CLIP readout says OVER. A FLAT LINE at center is silence; a flat line OFF center is DC offset — the DC slider moves it, and the DC→0 key snaps it back. THIN SPIKES (pick KICK in the
            SIGNAL tray) are transients: a huge peak that is over almost at once. That is why PEAK and RMS
            are so far apart, and the CREST readout shows that gap.
          </Text>
          <Text style={dstyles.eyebrow}>DYNAMIC RANGE IS THE SPACE BETWEEN LOUD AND QUIET</Text>
          <Text style={dstyles.body}>
            Compare SPEECH — bursts with real gaps between them — against WHITE NOISE, a solid, unchanging band. The distance between the loudest peaks and the quiet detail is the
            take's dynamic range: an over-compressed master looks like the noise, just one solid block. A
            look at any waveform can now show you its peak level, clipping, DC offset and dynamics
            before you press play.
          </Text>
        </CollapsibleSection>

        <MistakesCard items={WAVEFORM_MISTAKES} />
        <GoalCheck spec={WAVEFORM_CHECKS[0]} />
        <GoalCheck spec={WAVEFORM_CHECKS[1]} />
        <LessonRow onPress={() => p.help()} />
      </View>
    </RackUnit>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 2 — PEAK METER (instantaneous peaks · peak hold · OVER lamp)

const PEAK_SIGNALS: SignalKey[] = ['kick', 'snare', 'speech', 'organ'];
const PEAK_HELP: Partial<Record<SignalKey, string>> = {
  kick: 'transients',
  snare: 'transients',
  speech: 'peak_meter',
  organ: 'rms_vs_peak',
};

const PEAK_MISTAKES = [
  'Mixing "to the peak meter" — peak level is clip safety, not loudness.',
  'Assuming two signals at the same peak are equally loud — the crest factor readout says otherwise.',
  'Shrugging off the OVER lamp because "it was only a sample or two" — those samples are already clipped.',
  'Forgetting that the hold bar shows a recent maximum, not the live level — the live bar has already dropped.',
];

const PEAK_CHECK: CheckSpec = {
  question:
    'A snare hit and a sustained organ chord both read exactly the same peak on this meter. Are they equally loud?',
  options: [
    'Yes — the same peak means the same loudness',
    'No — same peak, very different average energy',
    'Yes, but only if both are mono',
    'The meter must be broken',
  ],
  correctIdx: 1,
  why: {
    0: 'Peak shows only the single highest point. Compare the RMS and CREST readouts for the two sounds.',
    2: 'Mono or stereo does not change how much energy each sound carries over time.',
    3: 'The meter is doing its one job: showing the highest point. Loudness depends on the average level.',
  },
  reveal:
    'A peak meter answers exactly one question: "will it clip?" Loudness depends on the AVERAGE energy. Flip between KICK/SNARE and ORGAN at the same peak and compare the RMS and CREST readouts — more than 10 dB apart. Module 3’s VU needle turns that difference into something you can watch move.',
  wrongHint: 'Peak is one sample’s worth of information. What did the other thousand samples do?',
};

export function PeakModule(p: MeterModuleProps) {
  const viz = useState(() => requireVizMeters())[0];
  const [signal, setSignal] = useState<SignalKey>('kick');
  const [gainDb, setGainDb] = useState(-6);

  const sig = useMemo(() => renderSignal(signal), [signal]);
  const proc = useMemo(() => processed(sig, gainDb), [sig, gainDb]);

  const rawPeakDb = db(peakOf(proc));
  const overs = overRuns(proc);
  // Real peak-HOLD latch (owner 2026-08-05): keeps the highest peak driven so
  // far across signal/gain changes; tapping the bezel cell re-baselines it to
  // the current peak (the tools' tap-to-reset idiom).
  const [peakHold, setPeakHold] = useState(-Infinity);
  useEffect(() => {
    setPeakHold((h) => Math.max(h, rawPeakDb));
  }, [rawPeakDb]);

  const bezel: BezelItem[] = [
    {
      k: 'PEAK',
      // Over full scale the word OVR rides on its own sub line, so the key
      // stays at 390 (beginner audit 2026-11-14: PEAK and PK HOLD lost their
      // keys exactly when the card says to watch them).
      v: rawPeakDb >= 0 ? `+${rawPeakDb.toFixed(1)}` : fmtDbC(rawPeakDb),
      sub: rawPeakDb >= 0 ? 'OVR' : undefined,
      tint: rawPeakDb >= 0 ? RED : undefined,
      helpKey: 'peak_meter',
    },
    {
      k: 'PK HOLD', caption: 'max yet',
      v: peakHold === -Infinity ? '—' : peakHold >= 0 ? `+${peakHold.toFixed(1)}` : fmtDbC(peakHold),
      sub: peakHold >= 0 && peakHold !== -Infinity ? 'OVR' : undefined,
      tint: peakHold >= 0 ? RED : undefined,
      helpKey: 'peak_hold',
      // Read-only (owner rule 2026-10-10): the RESET HOLD dock key clears it.
      flex: 1.1,
    },
    { k: 'OVERS', v: `${overs}`, tint: overs > 0 ? RED : undefined, helpKey: 'peak_meter', flex: 0.7, caption: 'clips' },
    { k: 'RMS', v: fmtDbC(db(rmsOf(proc))), helpKey: 'rms_vs_peak', caption: 'average' },
    { k: 'CREST', v: `${crestDb(proc).toFixed(1)}dB`, helpKey: 'rms_vs_peak', caption: 'spiky?' },
  ];

  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'gain',
      label: 'GAIN',
      level: true,
      value: (gainDb + 12) / 30,
      onChange: (v) => setGainDb(snapHalfDb(-12 + v * 30)),
      format: () => fmtDb(gainDb),
      formatShort: () => fmtDbC(gainDb),
      tint: levelColor((gainDb + 12) / 30),
      helpKey: 'peak_hold',
    },
    signalParam(signal, setSignal, PEAK_SIGNALS, p.help, PEAK_HELP, 'peak_meter'),
    // Reset the peak-hold latch (was a tap on the PK HOLD bezel cell — owner
    // rule 2026-10-10: the bezel is read-only; controls dock).
    { kind: 'action', id: 'pkreset', label: 'RESET HOLD', onPress: () => setPeakHold(rawPeakDb) },
  ];

  return (
    <RackUnit
      initialParam="gain"
      params={params}
      onHelp={p.help}
      stage={{
        size: 'L',
        fullScreen: true, // the rack's FULL SCREEN, dock inside it (legibility pass 2026-09-25)
        modelNote: SIGNAL_NOTE,
        bezel,
        onGuide: () => p.help('peak_meter'),
        render: (w, h) =>
          viz ? (
            <PeakHost viz={viz} width={w} height={h} focused={p.focused} signal={signal} gainDb={gainDb} />
          ) : (
            <StageUnavailable w={w} h={h} />
          ),
      }}
    >
      <View style={{ gap: 12 }}>
        <Text style={dstyles.body}>
          Raise the GAIN slider until the columns light the OVER lamp; tap RESET HOLD to clear
          the PK HOLD reading, and switch signals in the SIGNAL tray to compare while the meter reacts.
        </Text>

        <CollapsibleSection title="THE LIVE BAR AND PEAK HOLD">
          <Text style={dstyles.body}>
            The live bar tracks the instantaneous maximum — up in microseconds, falling slowly only
            so your eye can follow. The floating segment above it is PEAK HOLD, the highest recent
            peak kept on screen so you can mix without staring. Push GAIN until the lamp above
            the bars lights: that is the OVER lamp. One trip means full scale was already hit, however
            briefly, so the lamp stays lit until this short teaching signal starts over, then lights again on the
            next hit. The OVERS readout counts each separate time the signal goes over.
          </Text>
          <Text style={dstyles.eyebrow}>WHAT PEAK CANNOT TELL YOU — PREVIEW OF MODULE 3</Text>
          <Text style={dstyles.body}>
            Set KICK and ORGAN to the same peak and look at RMS: the meter face is
            identical, but the average energy differs by the gap between their CREST readouts — more than 10 dB. Peak is
            a warning about clipping, not a measure of loudness. The next module puts a slow 300 ms needle on
            the same kinds of sounds, so you can watch that difference.
          </Text>
        </CollapsibleSection>

        <MistakesCard items={PEAK_MISTAKES} />
        <GoalCheck spec={PEAK_CHECK} />
        <LessonRow onPress={() => p.help()} />
      </View>
    </RackUnit>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 3 — VU / RMS METER (THE flagship: the needle that reads like ears)

const VU_SIGNALS: SignalKey[] = ['snare', 'organ', 'pinknoise', 'speech'];
const VU_HELP: Partial<Record<SignalKey, string>> = {
  snare: 'rms_vs_peak',
  organ: 'rms_vs_peak',
  pinknoise: 'vu_meter',
  speech: 'ballistics',
};

const VU_MISTAKES = [
  'Calling the VU "broken" or "too slow" on drums — the 300 ms average is BY DESIGN; the peak LED exists for the spikes.',
  'Chasing 0 VU with drums and other short, sharp sounds — the needle is too slow to show the fast peaks, and they may be clipping your converter.',
  'Reading 0 VU as "about to clip" — it marks NOMINAL operating level, with headroom engineered above it.',
  'Comparing the VU readings of different sounds without checking the crest factor first.',
];

const VU_CHECKS: CheckSpec[] = [
  {
    question:
      'Snare and organ are set to the SAME peak level, yet the needle barely stirs on the snare while it rides high on the organ. Why?',
    options: [
      'The needle mechanism is faulty on percussive material',
      'It averages ~300 ms, so the snare is gone before it moves',
      'The organ is simply louder at its peak',
      'The snare is out of phase with the meter',
    ],
    correctIdx: 1,
    why: {
      0: 'The needle is fine. Watch it on the organ: it climbs and sits. Think about how fast it can move.',
      2: 'The question set both to the SAME peak. Something else must explain the needle.',
      3: 'Phase needs two signals compared. One meter on one snare has nothing to be out of phase with.',
    },
    reveal:
      'A needle that takes about 300 ms to respond cannot keep up with a spike that lasts a few milliseconds, and that is by design. It reads sustained average energy, which is close to how loud a sound feels. At the same peak level, the PEAK lamp treats both signals the same. Only the needle shows how different they are.',
    wrongHint: 'How long does each signal keep pushing energy at the needle?',
  },
  {
    question: 'The needle rests right on 0 VU. What is the meter telling you?',
    options: [
      'You are clipping — back off the level immediately',
      'Nominal level: the calibrated reference, with headroom above',
      'The program measures exactly −14 LUFS',
      'Nothing — 0 means silence on a VU scale',
    ],
    correctIdx: 1,
    why: {
      0: 'A VU scale runs above 0 into the red. Zero is not the ceiling on this meter.',
      2: 'LUFS is a different meter with its own window. A VU needle never reads LUFS.',
      3: 'Silence drops the needle to the far left, well below 0. A needle on 0 VU is reading a real signal.',
    },
    reveal:
      '0 VU is a REFERENCE, not a ceiling: the calibrated working level (classically +4 dBu in analog gear), with headroom above it and the noise floor well below it. Clipping starts many dB higher, and the digital 0 dBFS ceiling belongs to a different scale.',
    wrongHint: 'Is VU zero a ceiling or a calibration mark?',
  },
];

export function VuModule(p: MeterModuleProps) {
  const viz = useState(() => requireVizMeters())[0];
  const [signal, setSignal] = useState<SignalKey>('snare');
  const [gainDb, setGainDb] = useState(0);

  const sig = useMemo(() => renderSignal(signal), [signal]);
  // The learner's GAIN rides on top of the signal's line-up trim.
  const driveDb = gainDb + (VU_LINEUP_DB[signal] ?? 0);
  const proc = useMemo(() => processed(sig, driveDb), [sig, driveDb]);
  const needleDb = useMemo(() => db(needleMaxOf(proc)), [proc]);

  const bezel: BezelItem[] = [
    { k: 'PEAK', v: fmtDbC(db(peakOf(proc))), helpKey: 'rms_vs_peak' },
    { k: 'RMS', v: fmtDbC(db(rmsOf(proc))), helpKey: 'rms_vs_peak', caption: 'average' },
    { k: 'CREST', v: `${crestDb(proc).toFixed(1)}dB`, helpKey: 'rms_vs_peak', caption: 'spiky?' },
    { k: 'NDL MAX', v: fmtDbC(needleDb), helpKey: 'ballistics', flex: 1.1, caption: 'needle’s top' },
  ];

  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'gain',
      label: 'GAIN',
      level: true,
      value: (gainDb + 12) / 24,
      onChange: (v) => setGainDb(snapHalfDb(-12 + v * 24)),
      format: () => fmtDb(gainDb),
      formatShort: () => fmtDbC(gainDb),
      tint: levelColor((gainDb + 12) / 24),
      helpKey: 'ballistics',
    },
    signalParam(signal, setSignal, VU_SIGNALS, p.help, VU_HELP, 'vu_meter'),
  ];

  return (
    <RackUnit
      initialParam="gain"
      params={params}
      onHelp={p.help}
      stage={{
        size: 'L', // the flagship face rendered LARGE
        fullScreen: true, // the rack's FULL SCREEN, dock inside it (legibility pass 2026-09-25)
        modelNote: VU_NOTE,
        bezel,
        onGuide: () => p.help('vu_meter'),
        render: (w, h) =>
          viz ? (
            <VuHost viz={viz} width={w} height={h} focused={p.focused} signal={signal} gainDb={driveDb} />
          ) : (
            <StageUnavailable w={w} h={h} />
          ),
      }}
    >
      <View style={{ gap: 12 }}>
        <Text style={dstyles.body}>
          Move the GAIN slider and switch signals in the SIGNAL tray while you watch the needle. NDL MAX in the
          readouts shows the highest point the slow (~300 ms) needle reaches.
        </Text>

        <CollapsibleSection title="THE LESSON — WATCH THE NEEDLE LOSE TO THE LED">
          <Text style={dstyles.body}>
            Start with PINK NOISE: this signal is set so that the needle sits steady on 0 VU (−18 dBFS average) and
            the PEAK lamp stays dark — its peaks are still about 9 dB below full scale. Select SNARE:
            the needle only flicks to about 0 VU, yet the PEAK readout is far higher. The needle needs
            about 300 ms to respond, and by then the hit is over. Raise GAIN about +4 dB
            and the lamp starts flashing on every hit while the needle is barely into the red. Now
            select ORGAN: its peaks are 10 dB lower than the snare’s, yet the needle climbs and SITS,
            because the energy never stops arriving. The peak is lower, but the needle stays up:
            that is the difference between RMS and peak, and it is the most important metering lesson in this lab.
          </Text>
          <Text style={dstyles.eyebrow}>WHY ENGINEERS STILL TRUST IT</Text>
          <Text style={dstyles.body}>
            The needle's average follows the loudness you hear much better than a peak meter can.
            PINK NOISE, a common calibration signal, holds the needle almost perfectly still, and
            SPEECH swings it gently with each syllable. Read the needle for how loud it feels,
            and the PEAK lamp for whether it clips.
          </Text>
        </CollapsibleSection>

        {/* MYTH vs REALITY starts CLOSED (owner 2026-11-21: "Build all 40", collapsed-sections proposal). */}
        <CollapsibleSection title="MYTH vs REALITY" startOpen={false}>
          <MythReality
            myth="The VU meter is slow because it's old tech."
            reality="The slow 300 ms response is BY DESIGN — it shows the average level, which is close to how your ears judge loudness."
          />
        </CollapsibleSection>

        <MistakesCard items={VU_MISTAKES} />
        <GoalCheck spec={VU_CHECKS[0]} />
        <GoalCheck spec={VU_CHECKS[1]} />
        <LessonRow onPress={() => p.help()} />
      </View>
    </RackUnit>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 4 — LOUDNESS METER (LUFS · integrated · LRA · true peak)

const LOUDNESS_SIGNALS: SignalKey[] = ['speech', 'music', 'organ', 'kick'];
const LOUDNESS_HELP: Partial<Record<SignalKey, string>> = {
  speech: 'integrated',
  music: 'lufs',
  organ: 'short_momentary',
  kick: 'lra',
};

/** The stages' plain model notes (S3's RackStage.modelNote, phase 3 2026-11-14):
 *  what each picture is and is not, in one sentence. */
const SIGNAL_NOTE = 'A built-in teaching signal, levels in dBFS, not a measurement of real audio.';
const VU_NOTE = 'Teaching signal in dBFS, 0 VU = −18 dBFS; the needle is slow (about 300 ms) on purpose.';
const LOUDNESS_MODEL_NOTE = 'A simplified BS.1770-style teaching model, not a compliance loudness meter.';

const LOUDNESS_MISTAKES = [
  'Mastering "as loud as possible" for streaming — most platforms turn it back DOWN to their integrated target; you traded dynamics for nothing.',
  'Reading momentary jumps as "the mix got louder" — integrated barely moves, because it averages the whole program.',
  'Trusting sample peak at −0.1 dBFS — the reconstructed waveform can overshoot between samples, which is why delivery specs set a true-peak ceiling (many platforms ask for −1 dBTP; broadcast under ATSC A/85 asks for −2).',
  'Confusing LRA (how DYNAMIC the program is) with loudness (how loud it is).',
];

const LOUDNESS_CHECKS: CheckSpec[] = [
  {
    question: 'You upload a track to a streaming platform. Which number does its loudness normalization act on?',
    options: [
      'Sample peak (dBFS)',
      'Integrated loudness (LUFS), whole program',
      'The momentary loudness maximum',
      'The loudness range (LRA)',
    ],
    correctIdx: 1,
    why: {
      0: 'Sample peak is a safety ceiling, not a loudness measure. Two tracks with equal peaks can sound very different in level.',
      2: 'A momentary maximum is one loud instant. Normalization needs one number for the whole track.',
      3: 'LRA measures how much the level varies, not how loud the track is.',
    },
    reveal:
      'Platforms measure ONE gated, K-weighted (weighted roughly like human hearing) average across the entire program — integrated LUFS — and turn the whole track up or down to their target (commonly around −14 LUFS). Peaks matter as a true-peak safety ceiling (−1 dBTP is commonly quoted; lossy delivery often uses −2; check the destination’s current spec). Master louder than the target and the platform simply turns it down, and the dynamics you crushed do not come back.',
    wrongHint: 'Which of these numbers describes the WHOLE program with one value?',
  },
  {
    question:
      'The DAW shows sample peak −0.5 dBFS, but the true-peak meter reads +0.4 dBTP. What happened?',
    options: [
      'One of the two meters is miscalibrated',
      'The analog wave rises higher between the samples',
      'The file was quietly normalized during export',
      'dBTP always reads exactly 1 dB above dBFS',
    ],
    correctIdx: 1,
    why: {
      0: 'Both meters can be right: they measure different things. Look at TP GAP in the readouts.',
      2: 'Normalizing would move BOTH numbers together. Here they disagree with each other.',
      3: 'The gap changes with the material. Switch SIGNAL and watch TP GAP move.',
    },
    reveal:
      'Samples are dots; the DAC draws the smooth curve through them — and between two high samples that curve can swing higher than either. True-peak meters oversample to estimate the reconstructed curve. "No clipped samples" is not "no clipping": the overshoot can make DACs and lossy codecs distort, so delivery specs set a true-peak ceiling. Many platforms ask for −1 dBTP; broadcast (ATSC A/85) asks for −2.',
    wrongHint: 'What does the DAC reconstruct BETWEEN two adjacent samples?',
  },
];

export function LoudnessModule(p: MeterModuleProps) {
  const viz = useState(() => requireVizMeters())[0];
  const [signal, setSignalRaw] = useState<SignalKey>('music');
  // MT-03 (owner 2026-11-15: "build waves 1 thru 3", D62): on the learner's FIRST visit (per device,
  // the shared ape:intro:* first-visit list) the strip opens on the one big INTEGRATED number; LRA,
  // SAMPLE PK, TRUE PK and TP GAP join after the first move (a SIGNAL pick). A failed read shows all five.
  // A non-member's locked PREVIEW gets the full view and writes no visit (toddler P2 2026-12-02;
  // LabShell's LS-3 rule): read once at mount, so the first real visit still turns.
  const [previewAtOpen] = useState(() => getLabPreview().active);
  const firstVisit = useFirstLabVisit('meter-loudness', !previewAtOpen);
  const [moved, setMoved] = useState(false);
  const oneNumber = firstVisit !== false && !moved;
  const setSignal = (k: SignalKey) => {
    setSignalRaw(k);
    setMoved(true);
  };

  const sim = useMemo(() => simulateLoudness(signal), [signal]);
  const momMin = Math.min(...sim.momentary);
  const momMax = Math.max(...sim.momentary);
  const tpOver = sim.truePeakDbtp > -1;

  // The unit rides on its own sub line under the number, so each cell keeps
  // its key at 390 wide (beginner audit 2026-11-14: "-15.9 LUFS" and its
  // neighbours dropped 4 of the 5 keys, TP GAP — the one the card names —
  // included). The number is never cut (D36).
  const bezel: BezelItem[] = [
    { k: 'INTEGRATED', kNarrow: 'INTEG.', v: sim.integratedLufs.toFixed(1), sub: 'LUFS', helpKey: 'integrated', flex: 1.3, caption: 'overall' },
    { k: 'LRA', v: sim.lraLu.toFixed(1), sub: 'LU', helpKey: 'lra', flex: 0.8, caption: 'range' },
    { k: 'SAMPLE PK', kNarrow: 'SAMPLE', v: sim.samplePeakDbfs.toFixed(1), sub: 'dBFS', helpKey: 'true_peak_meter', flex: 1.2, caption: 'highest' },
    {
      k: 'TRUE PK', caption: 'real top',
      v: `${sim.truePeakDbtp >= 0 ? '+' : ''}${sim.truePeakDbtp.toFixed(1)}`,
      sub: 'dBTP',
      tint: tpOver ? RED : undefined,
      helpKey: 'true_peak_meter',
      flex: 1.1,
    },
    {
      k: 'TP GAP', caption: 'extra',
      kNarrow: 'GAP',
      v: `+${(sim.truePeakDbtp - sim.samplePeakDbfs).toFixed(1)}`,
      sub: 'dB',
      helpKey: 'true_peak_meter',
      flex: 1,
    },
  ];

  const params: DockParam[] = [
    signalParam(signal, setSignal, LOUDNESS_SIGNALS, p.help, LOUDNESS_HELP, 'lufs'),
  ];

  return (
    <RackUnit
      initialParam="signal"
      params={params}
      onHelp={p.help}
      stage={{
        size: 'L', // taller face + bigger fonts (owner 2026-08-05)
        fullScreen: true, // the rack's FULL SCREEN, dock inside it (legibility pass 2026-09-25)
        modelNote: LOUDNESS_MODEL_NOTE,
        bezel: oneNumber ? [bezel[0]] : bezel,
        onGuide: () => p.help('lufs'),
        render: (w, h) =>
          viz ? (
            <LoudnessHost viz={viz} width={w} height={h} focused={p.focused} signal={signal} />
          ) : (
            <StageUnavailable w={w} h={h} />
          ),
      }}
    >
      <View style={{ gap: 12 }}>
        {/* The model disclosure is printed ONCE, on the stage's badge strip
            (two lines with a shrink floor, RackUnit.tsx), never again here
            (beginner audit 2026-11-14: it read twice in a row). */}
        <ReadoutGrid
          items={[{ k: 'MOMENTARY RANGE', v: `${momMin.toFixed(1)} … ${momMax.toFixed(1)} LUFS` }]}
          help={p.help}
          helpKey="short_momentary"
        />

        <CollapsibleSection title="WHY EVERYONE NORMALIZES BY INTEGRATED LUFS">
          <Text style={dstyles.body}>
            Momentary (400 ms) answers "what is loud RIGHT NOW"; short-term (3 s) answers "how loud
            is this section"; integrated skips the silence and averages the WHOLE program into one number, weighted roughly like human hearing. Streaming services (≈ −14 LUFS) and broadcast
            (−23/−24 LUFS) match programs by that one number, so listeners do not have to keep reaching for the volume knob between tracks. Pick SPEECH, then MUSIC MIX, in the SIGNAL tray. While each one plays, the momentary level jumps around and the integrated number holds still.
          </Text>
          <Text style={dstyles.eyebrow}>THE TRUE-PEAK CEILING — MIND THE GAP</Text>
          <Text style={dstyles.body}>
            Pick a signal in the SIGNAL tray, then compare SAMPLE PK with TRUE PK in the readouts: the TP GAP readout is the overshoot the
            reconstructed waveform makes BETWEEN samples. A file whose samples never touch full scale
            can still clip a DAC or a lossy encoder. Many platforms ask for a true peak of −1 dBTP
            (broadcast under ATSC A/85: −2) so the lossy codec and the reconstructed waveform both have room.
          </Text>
        </CollapsibleSection>

        <ListeningSoonCard what="A level-matched loudness A/B comparison (same integrated LUFS, different crest and dynamics)" />

        <MistakesCard items={LOUDNESS_MISTAKES} />
        <GoalCheck spec={LOUDNESS_CHECKS[0]} />
        <GoalCheck spec={LOUDNESS_CHECKS[1]} />
        <LessonRow onPress={() => p.help()} />
      </View>
    </RackUnit>
  );
}

// Bottom guided-lesson row — mirrors MeterModuleScreen/LabShell v2 lessonRow
// styling (rack modules own their well, so the host row does not render).
const styles = StyleSheet.create({
  lessonRow: {
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#131316',
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 4,
  },
  lessonRowText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.9, color: colors.textSecondary },
});
