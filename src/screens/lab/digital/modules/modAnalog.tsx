/**
 * digital/modAnalog — Module 1 (The Analog Signal) + Module 2 (Sampling &
 * Sample Rate) of the Digital Audio Sampling & Conversion Lab.
 *
 * RACK UNIT (APE_LAB_UX_PROPOSAL 2026-08-23): both modules render the RackUnit
 * frame themselves — DigitalModuleScreen gives rack modules the full height and
 * no host ScrollView. The hero viz PINS on the stage (height-parametric), its
 * honesty badge stays with it verbatim, readouts print on the bezel, the
 * teaching faders ride the dock lane, and only prose/secondary panels/checks
 * scroll in the well (which carries its own guided-lesson entry row).
 *
 * NO Skia in this file: the visuals load solely through
 * skiaGate.requireVizSignal(); pre-Skia clients render VizUnavailableCard
 * (§1.7) and every readout that needs the drawn-waveform math hides with it.
 *
 * ANTI-MISCONCEPTION CHARTER (owner's core requirement): nothing here draws
 * or implies staircase digital audio; sample dots are MEASUREMENTS of a
 * continuous signal; higher sample rate buys bandwidth, never "smoothness".
 *
 * ALIAS AUDIO (owner-approved — the lab's one real audio demo): mirrors
 * FoundationsCourseScreen's ApeDsp plumbing exactly — engine gate via
 * EngineGate state, audio-output mute gate (requestAudioOutput), generation
 * token, keepalive interval, stop on CLOSE (owner 2026-09-29). The badge
 * discloses it as a SYNTHESIZED PREDICTION of what an unfiltered converter
 * would produce.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ApeDsp, AUDIO_UNAVAILABLE_MESSAGE, GEN_MODES } from '../../../../../modules/ape-dsp';
import { GEN_STEREO_OFF } from '../../fxStereoNeutral';
import { GlassButton } from '../../../../components/GlassButton';
import { useAudioOutputGate } from '../../../../features/audio/AudioOutputGate';
import { noteAudioActivity } from '../../../../features/audio/audioOutputStore';
import { startFenced } from '../../../../features/audio/startFenced';
import { noteLabSoundStopped } from '../../../../features/audio/labOutputOwner';
import { NeedsSoundTag } from '../../rack/silentPath';
import { guardToneLevelForEngine } from '../../../../features/audio/speakerSafety';
import { DisplayGuideButton } from '../../../../features/lab/guidedLessons';
import { levelColor } from '../../../../features/tools/levelColor';
import { colors, fonts } from '../../../../theme/tokens';
import { EngineGate } from '../../../tools/EngineGate';
import type { EngineState } from '../../../../features/tools/engine/useDspEngine';
import { LabChip, CollapsibleSection } from '../../LabShell';
import { VizUnavailableCard, type CheckSpec } from '../../foundations/bits';
import { GoalCheck } from '../../meter/moduleGoal';
import { Badge, MythReality, PanelCard, ReadoutGrid, dstyles } from '../bits';
import { RackUnit } from '../../rack/RackUnit';
import type { DockParam } from '../../rack/rackTypes';
import { requireVizSignal, type VizSignalModule } from '../skiaGate';
import { samplingZoom } from '../samplingZoom';
import { samplingFreqMax, samplingFreqOf, samplingFreqOnRate, samplingPosOf } from '../samplingFreq';
import type { WaveKind } from '../vizSignal';
import type { DigitalModuleProps } from '../DigitalModuleScreen';
import { useStopWhenSilenced } from '../../../../features/audio/useStopWhenSilenced';
import { useStopOnClose } from '../../../../features/audio/useStopOnBlur';

// ─────────────────────────────────────────────────────────────────────────────
// Shared helpers (pure math — no Skia; duplicated one-liners of the viz math
// so alias audio and readouts keep working on pre-Skia clients).

function fmtHz(f: number): string {
  if (f >= 1000) return `${Number((f / 1000).toFixed(2))} kHz`;
  return `${Math.round(f)} Hz`;
}

/** A bezel value as number + unit line (BezelItem `v` + `sub`), so a long
 *  frequency keeps its key at 390 wide (beginner audit 2026-11-14: INPUT and
 *  READS AS lost their keys at "14.27 kHz"). */
function hzCell(f: number, extra = ''): { v: string; sub: string } {
  if (f >= 1000) return { v: `${Number((f / 1000).toFixed(2))}`, sub: `kHz${extra}` };
  return { v: `${Math.round(f)}`, sub: `Hz${extra}` };
}

/** Compact ≤7-char frequency for the dock button. */
function fmtHzShort(f: number): string {
  if (f >= 1000) return `${Number((f / 1000).toFixed(1))}k`;
  return `${Math.round(f)}`;
}

/** Alias of input f sampled at fs: fold around the nearest multiple of fs. */
function aliasOf(f: number, fs: number): number {
  return Math.abs(f - Math.round(f / fs) * fs);
}

/** Low-pass magnitude for the drawn AA-filter model (12/24/48 dB per octave). */
function lpGain(f: number, cutoffHz: number, slopeDbOct: number): number {
  const order = slopeDbOct / 6;
  return 1 / Math.sqrt(1 + Math.pow(f / cutoffHz, 2 * order));
}

/** Slowed visual sweep rate — proportional to pitch, always slowed. */
function visHzFor(freqHz: number, lo: number, hi: number): number {
  const f = Math.max(lo, Math.min(hi, freqHz));
  return 0.5 + 1.25 * (Math.log(f / lo) / Math.log(hi / lo));
}

/** Guided-lesson entry row at the bottom of the rack well (rack modules own
 *  their well, so they carry the host's lessonRow themselves). */
function LessonRow({ onPress }: { onPress: () => void }) {
  return (
    <Pressable style={lessonStyles.row} onPress={onPress} accessibilityRole="button" accessibilityLabel="Open the guided lesson">
      <Text style={lessonStyles.text}>ⓘ GUIDED LESSON — long-press any control for its own entry</Text>
    </Pressable>
  );
}
const lessonStyles = StyleSheet.create({
  row: {
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#131316',
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 4,
  },
  text: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.9, color: colors.textSecondary },
});

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 1 — THE ANALOG SIGNAL

// Blurbs are SAMPLING-focused — this module is about what an ADC must capture.
const WAVE_CHIP_LIST: { key: WaveKind; label: string; blurb: string }[] = [
  { key: 'sine', label: 'SINE', blurb: 'One frequency, perfectly smooth: the easiest wave for a converter (ADC) to capture.' },
  { key: 'square', label: 'SQUARE', blurb: 'The vertical edges need high harmonics without end, so a square is a very hard test for any sample rate.' },
  { key: 'triangle', label: 'TRIANGLE', blurb: 'Corners, but gentle ones: some high harmonics, far weaker than in a square.' },
  { key: 'saw', label: 'SAW', blurb: 'A ramp with an instant reset. It holds every harmonic, from the lowest to the highest.' },
  { key: 'impulse', label: 'IMPULSE', blurb: 'A single, infinitely sharp spike: ALL frequencies at once, for one instant. It is the most extreme wave here.' },
  { key: 'noise', label: 'WHITE NOISE', blurb: 'Random by definition: the shape never repeats, so there is no pattern to see.' },
];

/** Short dock-button value per wave. */
const WAVE_SHORT: Record<WaveKind, string> = {
  sine: 'SINE',
  square: 'SQUARE',
  triangle: 'TRI',
  saw: 'SAW',
  impulse: 'IMPULSE',
  noise: 'NOISE',
};

const F1_MIN = 60;
const F1_MAX = 2000;
const freq1Of = (v: number) => Math.round(F1_MIN * Math.pow(F1_MAX / F1_MIN, v));

const ANALOG_CHECK: CheckSpec = {
  question: 'What is on the wire from the preamp output, one microsecond before the signal reaches the converter?',
  options: [
    'A stream of binary numbers, ready to store',
    'A continuously varying voltage — an analog copy of the air pressure',
    'Discrete voltage steps, one per sample',
    'Nothing measurable until the converter clocks it',
  ],
  correctIdx: 1,
  why: {
    0: 'Numbers only exist after the converter. The question asks about one microsecond BEFORE it.',
    2: 'Steps come from sampling, inside the converter. Before it, nothing has been sampled yet.',
    3: 'The microphone and preamp are already making a voltage. Look at CONTINUOUS VOLTAGE on the display.',
  },
  reveal:
    'Analog all the way: the microphone and preamp produce a voltage that varies continuously in ' +
    'time and in level — infinitely many values between any two instants. No numbers exist ' +
    'anywhere until the analog-to-digital converter measures this voltage (Module 2).',
  wrongHint: 'Nothing digital exists yet — the converter has not measured anything.',
};

function AnalogHero({
  viz,
  width,
  height,
  focused,
  wave,
  freqHz,
  amp,
  inverted,
  noise,
  distortion,
  cycles,
}: {
  viz: VizSignalModule;
  width: number;
  height: number;
  focused: boolean;
  wave: WaveKind;
  freqHz: number;
  amp: number;
  inverted: boolean;
  noise: boolean;
  distortion: boolean;
  cycles: number;
}) {
  const visHz = wave === 'noise' ? 0.9 : visHzFor(freqHz, F1_MIN, F1_MAX);
  const phase = viz.usePhaseClock(focused, visHz);
  return (
    <viz.AnalogChainView
      width={width}
      height={height}
      phase={phase}
      wave={wave}
      amp={amp}
      polarity={inverted ? -1 : 1}
      noise={noise}
      distortion={distortion}
      cycles={cycles}
    />
  );
}

export function AnalogModule(p: DigitalModuleProps) {
  const viz = useState(() => requireVizSignal())[0];
  const [wave, setWave] = useState<WaveKind>('sine');
  const [freqV, setFreqV] = useState(() => Math.log(220 / F1_MIN) / Math.log(F1_MAX / F1_MIN));
  const [ampV, setAmpV] = useState(0.72);
  const [inverted, setInverted] = useState(false);
  const [noiseOn, setNoiseOn] = useState(false);
  const [distOn, setDistOn] = useState(false);
  const [zoomV, setZoomV] = useState(0.5);

  const freq = freq1Of(freqV);
  const amp = 0.12 + ampV * 0.88;
  const cycles = 7 - zoomV * 6; // TIME ZOOM: 7 cycles (out) … 1 cycle (in)

  const stats = useMemo(
    () => (viz ? viz.computeWaveStats(wave, amp, noiseOn, distOn) : null),
    [viz, wave, amp, noiseOn, distOn],
  );

  const modsLabel =
    [inverted && 'Ø', noiseOn && 'NSE', distOn && 'DST'].filter(Boolean).join('·') || 'OFF';

  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'freq',
      label: 'FREQ',
      value: freqV,
      onChange: setFreqV,
      format: () => (wave === 'noise' ? 'broadband' : `${freq} Hz`),
      formatShort: () => (wave === 'noise' ? '—' : fmtHzShort(freq)),
      // D75 (emulator pass 2026-10-14): with WHITE NOISE the fader moved and
      // silently changed a hidden frequency — nothing on the glass followed.
      locked: wave === 'noise' ? 'white noise has no single frequency — pick SINE, SQUARE or another wave under WAVE to tune it' : undefined,
      helpKey: 'source',
    },
    {
      kind: 'fader',
      id: 'amp',
      label: 'AMP',
      level: true,
      value: ampV,
      onChange: setAmpV,
      format: () => `${amp.toFixed(2)} ×FS`,
      formatShort: () => amp.toFixed(2),
      tint: levelColor(ampV),
      helpKey: 'source',
    },
    {
      kind: 'fader',
      id: 'zoom',
      label: 'ZOOM',
      value: zoomV,
      onChange: setZoomV,
      // Noise has no cycles to count: the same zoom reads as a time window
      // (relative — 1× = the widest view).
      format: () => (wave === 'noise' ? `time window ×${(7 / cycles).toFixed(1)} zoom` : `${cycles.toFixed(1)} cycles in view`),
      formatShort: () => (wave === 'noise' ? `×${(7 / cycles).toFixed(1)}` : `${cycles.toFixed(1)}cyc`),
      helpKey: 'waveform_view',
    },
    {
      kind: 'options',
      id: 'wave',
      label: 'WAVE',
      valueLabel: WAVE_SHORT[wave],
      options: WAVE_CHIP_LIST.map((c) => ({ id: c.key, label: c.label, blurb: c.blurb })),
      selectedId: wave,
      onSelect: (id) => setWave(id as WaveKind),
      sticky: true, // teaching collection — A/B shapes while the glass reacts
      helpKey: 'source',
    },
    {
      kind: 'group',
      id: 'mods',
      label: 'MODS',
      valueLabel: modsLabel,
      helpKey: 'source',
      render: () => (
        <View style={{ gap: 10 }}>
          <View style={dstyles.chipRow}>
            <LabChip
              label="POLARITY Ø INVERT"
              selected={inverted}
              onPress={() => setInverted(!inverted)}
              onLongPress={() => p.help('source')}
            />
            <LabChip label="ADD NOISE" selected={noiseOn} onPress={() => setNoiseOn(!noiseOn)} onLongPress={() => p.help('source')} />
            <LabChip
              label="ADD DISTORTION"
              selected={distOn}
              onPress={() => setDistOn(!distOn)}
              onLongPress={() => p.help('source')}
            />
          </View>
          {distOn ? <Badge text="Distortion here is a soft (tanh) bend of the voltage: a simple model of gentle analog overdrive." /> : null}
          {noiseOn ? <Badge text="Noise here is a small broadband hiss (±0.05 FS) added to the voltage." /> : null}
        </View>
      ),
    },
  ];

  return (
    <RackUnit
      initialParam="freq"
      params={params}
      onHelp={p.help}
      stage={{
        fullScreen: true, // the rack's FULL SCREEN, dock inside it; the scene zooms with the step (D35, 2026-09-30)
        size: 'L', // the three phase-locked views ARE the lesson
        // S3's plain model note (phase 3, owner decision 3), not an all-caps badge.
        modelNote: 'A slowed model: one sound, three views. Blue is quiet, and red is full scale.',
        onGuide: () => p.help('waveform_view'),
        bezel: [
          { k: 'FREQ', v: wave === 'noise' ? 'broadband' : `${freq} Hz`, helpKey: 'source' },
          { k: 'PERIOD', v: wave === 'noise' ? '—' : `${(1000 / freq).toFixed(2)} ms`, helpKey: 'waveform_view', caption: 'one cycle' },
          { k: 'PEAK', v: stats ? `${stats.peak.toFixed(2)} FS` : '—', helpKey: 'waveform_view', caption: 'out of 1.0' },
          { k: 'RMS', v: stats ? `${stats.rms.toFixed(2)} FS` : '—', helpKey: 'waveform_view', caption: 'average' },
        ],
        render: (w, h) =>
          viz ? (
            <AnalogHero
              viz={viz}
              width={w}
              height={h}
              focused={p.focused}
              wave={wave}
              freqHz={freq}
              amp={amp}
              inverted={inverted}
              noise={noiseOn}
              distortion={distOn}
              cycles={cycles}
            />
          ) : (
            <View style={{ flex: 1, justifyContent: 'center', padding: 12 }}>
              <VizUnavailableCard />
            </View>
          ),
      }}
    >
      <View style={{ gap: 12 }}>
        {/* Description FIRST, in a reveal toggle (owner 2026-08-05). */}
        <CollapsibleSection title="WHAT TRAVELS DOWN THE MIC WIRE">
          <Text style={dstyles.body}>
            The microphone does not create binary information. Its diaphragm moves with the arriving air
            pressure, and the capsule turns that motion into a continuously varying VOLTAGE — an
            analog of the pressure. Between any two instants there are infinitely many voltage
            values; nothing is divided into steps, frames, or numbers.
          </Text>
          <Text style={dstyles.body}>
            Everything in this module is one sound seen in three views that move together: the speaker pushing the air, the mic diaphragm, and the voltage trace. This continuous voltage
            is what the analog-to-digital converter will measure in Module 2. Until that measurement
            happens, digital audio does not exist.
          </Text>
        </CollapsibleSection>

        {/* DG-01 / DG-05 (owner 2026-11-15: "build waves 1 thru 3", D62): the page opens on its one
            core idea; crest, polarity and the band-limited note fold away under MORE DETAIL. */}
        <CollapsibleSection title="MORE DETAIL" startOpen={false}>
          <Badge text="Peak, RMS and crest are measured from the wave on screen." />
          <ReadoutGrid
            help={p.help}
            helpKey="waveform_view"
            items={[
              { k: 'CREST FACTOR', v: stats ? `${stats.crestDb.toFixed(1)} dB` : '—' },
              { k: 'POLARITY', v: inverted ? 'INVERTED' : 'NORMAL' },
            ]}
          />
          <Badge text="Square, saw, triangle and impulse are band-limited (12 harmonics): real shapes, without perfectly sharp corners." />
        </CollapsibleSection>

        {/* MYTH vs REALITY starts CLOSED (owner 2026-11-21: "Build all 40", collapsed-sections proposal). */}
        <CollapsibleSection title="MYTH vs REALITY" startOpen={false}>
          <MythReality
            myth="A microphone converts sound into digital data — ones and zeros come out of the mic."
            reality="A microphone capsule creates a continuously varying voltage that mirrors air pressure. Everything on this screen is analog; numbers only appear when a converter measures this voltage — that story starts in Module 2."
          />
        </CollapsibleSection>
        <GoalCheck spec={ANALOG_CHECK} />
        <LessonRow onPress={() => p.help()} />
      </View>
    </RackUnit>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MODULE 2 — SAMPLING & SAMPLE RATE

const RATE_CHIPS = [8000, 16000, 22050, 32000, 44100, 48000, 96000, 192000];
const CYC_CHIPS = [4, 3, 2.5, 2, 1.7];
const SLOPE_CHIPS = [12, 24, 48];
const LEVEL_DB = -22;
/** Honest playable window for the generator demo (hearing + speaker safety). */
const PLAY_MIN_HZ = 40;
const PLAY_MAX_HZ = 16000;

type RateMode = { kind: 'abs'; fs: number } | { kind: 'cyc'; mult: number };
type PlayWhich = 'input' | 'alias';

const CHECK_ALIAS: CheckSpec = {
  question: 'The sample rate (fs) is 48 kHz, and there is no anti-aliasing filter. A 30 kHz tone reaches the sampler. What lands in the recording?',
  options: [
    'Nothing — 30 kHz is simply lost',
    '30 kHz, stored correctly',
    'An 18 kHz alias (|30k − 48k|)',
    'A 6 kHz alias (30k − 24k)',
  ],
  correctIdx: 2,
  why: {
    0: 'Push FREQ past NYQUIST and watch READS AS: the tone does not vanish, it lands somewhere.',
    1: 'At 48 kHz nothing above 24 kHz can be stored as itself. Check NYQUIST.',
    3: '6 kHz is only how far the tone sits above Nyquist. The alias is how far the tone sits from the nearest multiple of the sample RATE.',
  },
  reveal:
    '30 kHz is above Nyquist (24 kHz), so the sample points fit a lower sine wave exactly: ' +
    '|30,000 − 48,000| = 18,000 Hz. Folding around Nyquist gives the same answer: 24k − (30k − 24k) = 18 kHz. Try it with ' +
    'the FREQ fader and the fold diagram above.',
  wrongHint: 'The alias is the distance from the tone to the nearest multiple of the sample rate.',
};

const CHECK_AA: CheckSpec = {
  question: 'Why must the anti-aliasing filter sit BEFORE the sampler instead of after it?',
  options: [
    'It protects the microphone from ultrasonic damage',
    'After sampling, an alias looks like real audio — no filter can separate the two',
    'Filters only work on analog signals, never on digital ones',
    'It is cheaper to build the electronics that way',
  ],
  correctIdx: 1,
  why: {
    0: 'A microphone is not harmed by ultrasound. The filter protects the RECORDING.',
    2: 'Digital filters exist and are everywhere. The question is what they can still tell apart.',
    3: 'Cost is not the reason. Think about what an alias looks like once it is stored.',
  },
  reveal:
    'Once folded, an alias lands inside the audio band and is mathematically identical to a real ' +
    'recording at that frequency — the damage is permanent. The only place to ' +
    'stop it is before the measurement happens.',
  wrongHint: 'Think about what the alias looks like AFTER it is already in the sampled data.',
};

/** The alias-audio tone — FoundationsCourseScreen's plumbing, mirrored:
 *  audio-output gate → genSet/genStart with generation token → keepalive →
 *  stop on close (owner 2026-09-29). */
function useAliasTone(engineReady: boolean, focused: boolean) {
  const { requestAudioOutput } = useAudioOutputGate();
  const [playing, setPlaying] = useState<PlayWhich | null>(null);
  /** A start the engine refused is SAID (hunt 9, 2026-10-03 — the hunt-7
   *  Cymatics rule): the button just stayed PLAY without a word. */
  const [error, setError] = useState('');
  const genRef = useRef(0);
  // STAYS ARMED (owner 2026-09-29: ▶ arms a lab — every change plays the new
  // sound until ■). Riding FREQ through Nyquist walks the alias down through
  // 0 Hz, and the input past 16 kHz — both leave the playable window, which
  // used to STOP the tone, so the ride went silent for good. Now the button
  // stays STOP: the tone goes quiet outside the window and comes back by
  // itself inside it (retarget). `wantRef` = should be sounding;
  // `soundingRef` = the generator was started for it.
  const wantRef = useRef(false);
  const soundingRef = useRef(false);

  const play = useCallback(
    (which: PlayWhich, freqHz: number) => {
      if (!engineReady) return;
      const gen = ++genRef.current;
      wantRef.current = true;
      void (async () => {
        const ok = await requestAudioOutput();
        if (!ok || gen !== genRef.current) return;
        setError('');
        ApeDsp.genSet(GEN_STEREO_OFF); // D41: a plain mono voice, whatever an earlier lab left (owner ruling 2026-12-02)
        ApeDsp.genSet({
          mode: GEN_MODES.sine,
          frequency: freqHz,
          levelDb: guardToneLevelForEngine(LEVEL_DB, freqHz),
        });
        try {
          // The fence (startFenced): a mute, a stop/quiet, or a stop-all that
          // lands while the native start is in flight wins — it never sounds on.
          const fenced = await startFenced({
            start: () => ApeDsp.genStart(),
            // A newer ▶ owns the voice; a stop/quiet meanwhile silences it.
            stop: (_s, why) => (why === 'superseded' && wantRef.current ? undefined : ApeDsp.genStop()),
            isCurrent: () => gen === genRef.current,
          });
          if (fenced.status !== 'started') return;
          soundingRef.current = true;
          setPlaying(which);
          noteAudioActivity();
        } catch {
          if (gen === genRef.current) setError(AUDIO_UNAVAILABLE_MESSAGE);
        }
      })();
    },
    [engineReady, requestAudioOutput],
  );

  const stop = useCallback(() => {
    genRef.current++;
    wantRef.current = false;
    soundingRef.current = false;
    noteLabSoundStopped(); // a headphone restart waiting on the route never undoes this ■
    void ApeDsp.genStop();
    setPlaying(null);
  }, []);

  /** Armed: follow a new target — retune inside the playable window, go quiet
   *  outside it (still armed), sound again on the way back in. */
  const retarget = useCallback(
    (which: PlayWhich, freqHz: number, inWindow: boolean) => {
      if (!inWindow) {
        genRef.current++; // an in-flight resume must not start out of window
        wantRef.current = false;
        if (soundingRef.current) {
          soundingRef.current = false;
          void ApeDsp.genStop();
        }
        return;
      }
      if (!soundingRef.current) {
        play(which, freqHz);
        return;
      }
      ApeDsp.genSet({ frequency: freqHz, levelDb: guardToneLevelForEngine(LEVEL_DB, freqHz) });
      noteAudioActivity();
    },
    [play],
  );
  // Shake-to-mute (and the idle/background lock) silences the voices from
  // outside this screen; without this the transport would keep saying it is
  // playing. See useStopWhenSilenced.
  useStopWhenSilenced(playing !== null, stop);

  // Stop on CLOSE, not on blur (owner 2026-09-29: "keep playing when switching
  // screens") — the tone carries on under a pushed screen; a sound lab that
  // comes to the front stops it (labOutputOwner). Never
  // `useEffect(() => () => stop(), [stop])`: that cleanup also runs whenever
  // `stop` changes identity (owner 2026-09-29, useStopOnBlur.ts).
  useStopOnClose(stop);
  // Keepalive so the mute gate sees us as active while sounding.
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(noteAudioActivity, 500);
    return () => clearInterval(id);
  }, [playing]);

  return { playing, error, play, stop, retarget };
}

function SamplingHero({
  viz,
  width,
  height,
  focused,
  freqHz,
  sampleRate,
  cyclesShown,
  showRecon,
  filterOn,
  cutoffHz,
  slopeDbOct,
}: {
  viz: VizSignalModule;
  width: number;
  height: number;
  focused: boolean;
  freqHz: number;
  sampleRate: number;
  cyclesShown: number;
  showRecon: boolean;
  filterOn: boolean;
  cutoffHz: number;
  slopeDbOct: number;
}) {
  // Slow sweep: the sample-clock cursor crosses the window every ~4.5 s.
  const phase = viz.usePhaseClock(focused, 0.22);
  return (
    <viz.SamplingView
      width={width}
      height={height}
      phase={phase}
      freqHz={freqHz}
      sampleRate={sampleRate}
      cyclesShown={cyclesShown}
      showRecon={showRecon}
      filterOn={filterOn}
      cutoffHz={cutoffHz}
      slopeDbOct={slopeDbOct}
    />
  );
}

export function SamplingModule(p: DigitalModuleProps) {
  const viz = useState(() => requireVizSignal())[0];
  const [rateMode, setRateMode] = useState<RateMode>({ kind: 'abs', fs: 48000 });
  // The input tone is kept in Hz (owner 2026-11-25, fix-first 15): a new RATE
  // leaves it where the student set it (samplingFreq.ts). It used to be kept
  // as a fader POSITION, so RATE moved the tone (1 kHz became 914 Hz at 32k).
  const [f, setF] = useState(1000);
  // Set when a new RATE's fader range could not reach the tone, so it was lowered.
  const [clampedFrom, setClampedFrom] = useState<number | null>(null);
  const [zoomV, setZoomV] = useState(0.3);
  const [recon, setRecon] = useState(false);
  const [filterOn, setFilterOn] = useState(false);
  const [cutV, setCutV] = useState(0.85);
  const [slope, setSlope] = useState(24);

  // Input frequency — the NYQUIST SWEEP fader. Range adapts so the sweep can
  // actually cross Nyquist at studio rates (96k/192k get the honest caption);
  // the fader shows the kept Hz at its position on THIS rate's range.
  const fMax = samplingFreqMax(rateMode);
  const freqV = samplingPosOf(f, fMax);
  const setFreqV = (v: number) => {
    setF(samplingFreqOf(v, fMax));
    setClampedFrom(null);
  };
  const pickRate = (m: RateMode) => {
    const next = samplingFreqOnRate(f, samplingFreqMax(m));
    setRateMode(m);
    setF(next.fHz);
    setClampedFrom(next.clampedFrom);
  };
  const fs = rateMode.kind === 'abs' ? rateMode.fs : f * rateMode.mult;
  const nyq = fs / 2;
  const spc = fs / f;
  const alias = aliasOf(f, fs);
  const aliased = f > nyq * (1 + 1e-9);
  const cutoffHz = (0.3 + 0.68 * cutV) * nyq;
  const gainAtInput = filterOn ? lpGain(f, cutoffHz, slope) : 1;
  const attenDb = -20 * Math.log10(Math.max(gainAtInput, 1e-6));
  const sweepBlocked = rateMode.kind === 'abs' && fMax < nyq;

  // ZOOM: individual-samples-visible → looks-continuous (dots merge).
  // The lane spans only the reachable window, so no travel is dead near
  // Nyquist (slider audit 2026-10-14 — see samplingZoom.ts).
  const { cycles, nShown } = samplingZoom(zoomV, spc);

  // Alias-audio engine gate — same probe FoundationsCourseScreen uses.
  const [gate] = useState<EngineState>(() => {
    if (!ApeDsp.isAvailable()) return 'absent';
    return ApeDsp.engineVersion() >= 2 ? 'idle' : 'spike';
  });
  const engineReady = gate === 'idle';
  const tone = useAliasTone(engineReady, p.focused);
  const { playing, play, stop, retarget } = tone;

  // Retune LIVE while sounding: with PLAY PREDICTED ALIAS on, sweep the input
  // through Nyquist — the pitch folds back down (phase-continuous genSet).
  // Outside ~40 Hz–16 kHz the tone goes quiet but stays armed (retarget).
  useEffect(() => {
    if (!playing) return;
    const target = playing === 'input' ? f : alias;
    retarget(playing, target, target >= PLAY_MIN_HZ && target <= PLAY_MAX_HZ);
  }, [playing, f, alias, retarget]);

  const canInput = f >= PLAY_MIN_HZ && f <= PLAY_MAX_HZ;
  const canAlias = alias >= PLAY_MIN_HZ && alias <= PLAY_MAX_HZ;

  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'freq',
      label: 'FREQ',
      value: freqV,
      onChange: setFreqV,
      format: () => `${fmtHz(f)} — sweep through Nyquist`,
      formatShort: () => fmtHzShort(f),
      helpKey: 'nyquist',
    },
    {
      kind: 'fader',
      id: 'zoom',
      label: 'ZOOM',
      value: zoomV,
      onChange: setZoomV,
      format: () => `${nShown} samples · ${cycles.toFixed(cycles < 3 ? 2 : 1)} cycles in view`,
      formatShort: () => `${nShown}smp`,
      helpKey: 'samples_per_cycle',
    },
    {
      kind: 'group',
      id: 'rate',
      label: 'RATE',
      valueLabel: rateMode.kind === 'abs' ? `${rateMode.fs / 1000}k` : `${rateMode.mult}/CYC`,
      helpKey: 'sample_rate',
      render: () => (
        <View style={{ gap: 10 }}>
          <View style={dstyles.chipRow}>
            {RATE_CHIPS.map((r) => (
              <LabChip
                key={r}
                label={`${r / 1000}k`}
                selected={rateMode.kind === 'abs' && rateMode.fs === r}
                onPress={() => pickRate({ kind: 'abs', fs: r })}
                onLongPress={() => p.help('sample_rate')}
              />
            ))}
          </View>
          <View style={dstyles.chipRow}>
            {CYC_CHIPS.map((m) => (
              <LabChip
                key={m}
                label={`${m} /CYC`}
                selected={rateMode.kind === 'cyc' && rateMode.mult === m}
                onPress={() => pickRate({ kind: 'cyc', mult: m })}
                onLongPress={() => p.help('samples_per_cycle')}
              />
            ))}
          </View>
          {clampedFrom != null ? (
            <Text style={dstyles.caption}>
              {`At this RATE the FREQ fader only reaches ${fmtHz(f)}, so your ${fmtHz(clampedFrom)} tone was lowered to ${fmtHz(f)}.`}
            </Text>
          ) : null}
          <Badge text="The /CYC buttons set the sample rate from the input frequency, to show the idea. A real converter has no such setting." />
          {/* RECONSTRUCTED curve — was its own RECON key; folded in here so
              the dock keeps five whole keys now that ALIAS and CUTOFF joined
              it (owner rule 2026-10-10: every lab control lives in the dock). */}
          <View style={dstyles.chipRow}>
            <LabChip label={recon ? 'RECONSTRUCTED · ON' : 'RECONSTRUCTED · OFF'} selected={recon} onPress={() => setRecon(!recon)} onLongPress={() => p.help('nyquist')} />
          </View>
        </View>
      ),
    },
    {
      // HEAR THE FOLD + the ANTI-ALIASING FILTER — the controls that used to
      // sit in the well's two panels (owner rule 2026-10-10). The tray stays
      // open with the FREQ lane above it, so you can hold the alias and ride
      // the input through Nyquist.
      kind: 'group',
      id: 'alias',
      label: 'ALIAS',
      valueLabel: filterOn ? `AA ${slope}` : 'AA OFF',
      valueA11y: filterOn ? `anti-aliasing filter on, ${slope} dB per octave` : 'anti-aliasing filter off',
      helpKey: 'aliasing',
      render: () => (
        <View style={{ gap: 10 }}>
          <Text style={dstyles.eyebrow}>
            HEAR THE FOLD <NeedsSoundTag />
          </Text>
          {/* The can't-listen path (phase 2, S3): what the two buttons would
              play, read off the screen. */}
          <Text style={dstyles.caption}>
            {`Can’t listen now? INPUT plays ${fmtHz(f)}; PREDICTED ALIAS plays ${fmtHz(alias)}, the READS AS number. ${
              aliased ? 'They differ: the red curve on the display is the lower tone you would hear.' : 'Below NYQUIST they are the same tone.'
            }`}
          </Text>
          {!engineReady ? (
            <EngineGate state={gate} />
          ) : (
            <View style={{ gap: 8 }}>
              <GlassButton
                label={playing === 'input' ? 'STOP' : `PLAY INPUT — ${fmtHz(f)}`}
                tint="green"
                height={46}
                fontSize={13.5}
                disabled={!canInput && playing !== 'input' /* armed-and-quiet must still stop */}
                onPress={() => (playing === 'input' ? stop() : play('input', f))}
              />
              <GlassButton
                label={playing === 'alias' ? 'STOP' : `PLAY PREDICTED ALIAS — ${fmtHz(alias)}`}
                tint={aliased ? 'gold' : 'green'}
                height={46}
                fontSize={13.5}
                disabled={!canAlias && playing !== 'alias' /* armed-and-quiet must still stop */}
                onPress={() => (playing === 'alias' ? stop() : play('alias', alias))}
              />
              {tone.error ? <Text style={[dstyles.caption, { color: '#ff6b5e' }]}>{tone.error}</Text> : null}
            </View>
          )}
          <Text style={dstyles.eyebrow}>ANTI-ALIASING FILTER</Text>
          <View style={dstyles.chipRow}>
            <LabChip label="FILTER OFF" selected={!filterOn} onPress={() => setFilterOn(false)} onLongPress={() => p.help('aa_filter')} />
            <LabChip label="FILTER ON" selected={filterOn} onPress={() => setFilterOn(true)} onLongPress={() => p.help('aa_filter')} />
            {SLOPE_CHIPS.map((sl) => (
              <LabChip
                key={sl}
                label={`${sl} dB/OCT`}
                selected={filterOn && slope === sl}
                onPress={() => {
                  setSlope(sl);
                  setFilterOn(true);
                }}
                onLongPress={() => p.help('aa_filter')}
              />
            ))}
          </View>
          <Text style={dstyles.caption}>The CUTOFF fader sets where the filter starts rolling off.</Text>
        </View>
      ),
    },
    {
      kind: 'fader',
      id: 'cutoff',
      label: 'CUTOFF',
      value: cutV,
      onChange: setCutV,
      format: () => `${fmtHz(cutoffHz)} · ${(cutoffHz / nyq).toFixed(2)}×Nyquist`,
      formatShort: () => fmtHzShort(cutoffHz),
      locked: filterOn ? undefined : 'the anti-aliasing filter is off — turn it on under ALIAS',
      helpKey: 'aa_filter',
    },
  ];

  return (
    <RackUnit
      initialParam="freq"
      params={params}
      onHelp={p.help}
      stage={{
        fullScreen: true, // the rack's FULL SCREEN, dock inside it; the scene zooms with the step (D35, 2026-09-30)
        size: 'L', // the sampling scene is the star
        // S3's plain model note (phase 3, owner decision 3), not an all-caps badge.
        modelNote: 'Each dot measures the continuous signal; below Nyquist the dots describe it fully.',
        // SH-12 (owner 2026-11-15: "build waves 1 thru 3", D62): only while sound is off; true here, as the
        // one listening step (HEAR THE FOLD) is tagged NEEDS SOUND and says what it would play.
        soundOffLine: 'Sound off? Every step still works: READS AS and the red ALIAS curve show the fold you would hear.',
        onGuide: () => p.help('sample_rate'),
        bezel: [
          // RATE, never FS (beginner audit 2026-11-14): FS means FULL SCALE on
          // module 1 ("0.75 FS"); the sample rate is RATE, as on the dock key.
          {
            k: 'RATE', caption: 'a second',
            ...hzCell(fs, rateMode.kind === 'abs' ? '' : ` (${rateMode.mult}×f)`),
            vA11y: rateMode.kind === 'abs' ? fmtHz(fs) : `${fmtHz(fs)} (${rateMode.mult}×f)`,
            helpKey: 'sample_rate',
          },
          { k: 'INPUT', ...hzCell(f), vA11y: fmtHz(f), helpKey: 'nyquist' },
          { k: 'NYQUIST', ...hzCell(nyq), vA11y: fmtHz(nyq), helpKey: 'nyquist', caption: 'top freq' },
          { k: 'READS AS', ...hzCell(alias), vA11y: fmtHz(alias), tint: aliased ? '#ff6b5e' : undefined, helpKey: 'aliasing', caption: 'heard as' },
        ],
        render: (w, h) =>
          viz ? (
            <SamplingHero
              viz={viz}
              width={w}
              height={h}
              focused={p.focused}
              freqHz={f}
              sampleRate={fs}
              cyclesShown={cycles}
              showRecon={recon}
              filterOn={filterOn}
              cutoffHz={cutoffHz}
              slopeDbOct={slope}
            />
          ) : (
            <View style={{ flex: 1, justifyContent: 'center', padding: 12 }}>
              <VizUnavailableCard />
            </View>
          ),
      }}
    >
      <View style={{ gap: 12 }}>
        {recon && !aliased ? (
          <Badge text="Rebuilding a pure sine gives the sine itself: the curve through the dots is exact band-limited math, not smoothing." />
        ) : null}
        {sweepBlocked ? (
          <Text style={dstyles.caption}>
            At {fmtHz(fs)} the sweep tops out below Nyquist ({fmtHz(nyq)}) — pick a RATE of 8–48 kHz to cross it, or 1.7 /CYC to see a tone above it.
          </Text>
        ) : null}
        <ReadoutGrid
          help={p.help}
          helpKey="sample_rate"
          items={[
            { k: 'INTERVAL', v: `${(1e6 / fs).toFixed(3)} µs` },
            { k: 'SAMPLES / CYCLE', v: spc.toFixed(2), helpKey: 'samples_per_cycle' },
            { k: 'f / NYQUIST', v: `${(f / nyq).toFixed(2)}×`, helpKey: 'nyquist' },
            { k: '24-BIT STEREO', v: `${((fs * 48) / 1e6).toFixed(3)} Mb/s` },
          ]}
        />

        <PanelCard>
          <Text style={dstyles.eyebrow}>NYQUIST & THE FOLD</Text>
          <Text style={dstyles.body}>
            Nyquist is half the sample rate — the highest frequency the sampled data can represent.
            Sweep the input upward. Below Nyquist, the dots follow it. Past Nyquist, the same dots fit a LOWER sine wave exactly (the red curve on the display). Its frequency is |f − nearest multiple of fs|, where f is the input and fs is the sample rate. The diagram shows the whole axis folding at Nyquist.
          </Text>
          {viz ? <viz.FoldView width={p.width} freqHz={f} sampleRate={fs} /> : <VizUnavailableCard />}
          <DisplayGuideButton onPress={() => p.help('aliasing')} />
        </PanelCard>

        <PanelCard>
          <Text style={dstyles.eyebrow}>ALIAS AUDIO — HEAR THE FOLD</Text>
          <Text style={dstyles.body}>
            Open ALIAS in the dock: play the input tone, then the alias the math predicts for it. Tap PLAY PREDICTED ALIAS
            (it keeps sounding until you tap STOP) and slide the FREQ fader up through Nyquist — the pitch folds back down while the
            input keeps rising.
          </Text>
          {!engineReady ? (
            <EngineGate state={gate} />
          ) : (
            <View style={{ gap: 8 }}>
              {/* The two PLAY buttons are in the ALIAS dock tray now (owner
                  rule 2026-10-10: every lab control lives in the dock). */}
              {tone.error ? <Text style={[dstyles.caption, { color: '#ff6b5e' }]}>{tone.error}</Text> : null}
              {!aliased ? (
                <Text style={dstyles.caption}>
                  Below Nyquist the predicted alias IS the input — both buttons play the same tone.
                </Text>
              ) : null}
              {!canInput || !canAlias ? (
                <Text style={dstyles.caption}>
                  Tones outside ~{PLAY_MIN_HZ} Hz–{fmtHz(PLAY_MAX_HZ)} are not played. The lab keeps to a range that the generator can make and most people can hear. The readouts above still work.
                </Text>
              ) : null}
            </View>
          )}
          <Badge text="A synthesized prediction: the generator plays the tone the math predicts, which a real converter with no anti-aliasing filter would make." />
        </PanelCard>

        {/* MYTH vs REALITY starts CLOSED (owner 2026-11-21: "Build all 40", collapsed-sections proposal). */}
        <CollapsibleSection title="MYTH vs REALITY" startOpen={false}>
          <MythReality
            myth="More samples per second makes the waveform smoother — 192 kHz audio has smoother curves than 48 kHz."
            reality="Below Nyquist the samples uniquely describe ONE band-limited signal, and reconstruction returns exactly that signal — turn on RECONSTRUCTED (in the RATE tray) at 3 samples per cycle and watch the curve hug the original. A higher sample rate buys BANDWIDTH (a higher Nyquist), not smoothness."
          />
        </CollapsibleSection>
        <GoalCheck spec={CHECK_ALIAS} />
        {/* Two lessons on one page (phase 3, owner decision 5): sampling and aliasing first, the filter that prevents it folded here. The dock keeps every control. */}
        <CollapsibleSection title="PART 2 · THE ANTI-ALIASING FILTER" startOpen={false}>
          <PanelCard>
            <Text style={dstyles.eyebrow}>ANTI-ALIASING FILTER</Text>
            <Text style={dstyles.body}>
              A low-pass filter BEFORE the sampler turns down content above Nyquist so that very little of it can fold down. Filter off: an above-Nyquist input reaches the sampler and the alias appears in the
              sampled data above. Filter on: the input is cut before measurement, so the alias drops or
              vanishes — how much depends on the slope. The cost is that some of the real signal near the cutoff is turned down too.
            </Text>
            {/* FILTER ON/OFF, the slopes and CUTOFF are dock controls now (ALIAS
                tray + CUTOFF key — owner rule 2026-10-10). */}
            {viz ? (
              <viz.AAFilterView
                width={p.width}
                sampleRate={fs}
                cutoffHz={cutoffHz}
                slopeDbOct={slope}
                freqHz={f}
                filterOn={filterOn}
              />
            ) : (
              <VizUnavailableCard />
            )}
            <ReadoutGrid
              help={p.help}
              helpKey="aa_filter"
              items={[
                { k: 'CUTOFF', v: fmtHz(cutoffHz) },
                { k: 'SLOPE', v: `${slope} dB/oct` },
                { k: 'INPUT ATTEN', v: filterOn ? `${attenDb >= 0.05 ? `−${attenDb.toFixed(1)}` : '0.0'} dB` : '0 dB (off)' },
              ]}
            />
            <Badge text="A simple model of how the filter turns down high frequencies, not every detail of a real filter." />
          </PanelCard>
          <GoalCheck spec={CHECK_AA} />
        </CollapsibleSection>
        <LessonRow onPress={() => p.help()} />
      </View>
    </RackUnit>
  );
}
