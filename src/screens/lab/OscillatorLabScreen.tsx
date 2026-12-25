/**
 * OscillatorLabScreen — Lab 14 "Oscillator" (v4 MASTER §7) on the shared
 * LabShell. Generate the classic waveforms and see/hear their spectra.
 *
 * RACK UNIT layout (APE_LAB_UX_PROPOSAL 2026-08-23, owner-approved): the
 * traveling waveform strip and the 12-harmonic bars STACK inside the pinned
 * 'L' stage glass (both height-driven from the glass budget — the shape and
 * its recipe are one lesson, seen together); WAVE / F0 / VIEW state reads on
 * the bezel. The dock carries WAVE + F0 as STICKY trays (A/B a square against
 * a saw while the strip and bars morph IS the lesson) and the PHONE SPEAKER
 * OUTPUT honesty control as the SPKR key. Teaching prose scrolls in the well;
 * PLAY/STOP stays the compact HeaderPlayButton (tap-the-glass also toggles).
 *
 * AUDIO (honest, real):
 *  - engine v3 (additive): every wave sounds as REAL band-limited additive
 *    audio — the canonical 12-harmonic recipe (harmonicModel.buildPreset)
 *    through GEN_MODES.additive. Band-limited BY CONSTRUCTION (the core omits
 *    harmonics at/above Nyquist). In this lab nothing reaches Nyquist
 *    (12 × 880 Hz = 10,560 Hz < 22,050 Hz), so the caption states it as a concept.
 *  - engine v2: sine only (the additive mode doesn't exist) — non-sine waves
 *    stay visual with an honest note, never a fabricated stand-in.
 *  - FM / AM need NEW native DSP (not in the engine) — stated plainly, no
 *    dead controls (§1.7).
 *
 * DISPLAYS (analytic, labeled): waveform strip + 12-harmonic bar chart derive
 * from the MODEL (harmonicModel.synthWaveform), not from a measurement —
 * badged "ANALYTIC MODEL — NOT A MEASUREMENT" (HarmonicsView idiom; the badge
 * flips to the HPF wording under speaker view). Visual standards 2026-07-29:
 * the strip is a TRAVELING wave — a 3-cycle tiling path slid by a native
 * Reanimated translate loop (one period per lap, zero JS re-renders, paused
 * when the screen blurs); the harmonic bars SETTLE into each new recipe with
 * a gentle withTiming overshoot.
 *
 * Sound lifecycle = the HarmonicsView/SignalGen idiom: audio-output gate →
 * genSet/genStart → generation-counter stale guard → 2 Hz noteAudioActivity
 * keepalive → stop on toggle/blur/unmount.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import Svg, { Defs, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { ApeDsp, AUDIO_UNAVAILABLE_MESSAGE, GEN_MODES, type GenParams } from '../../../modules/ape-dsp';
import { GEN_STEREO_OFF } from './fxStereoNeutral';
import { useAudioOutputGate } from '../../features/audio/AudioOutputGate';
import { noteAudioActivity } from '../../features/audio/audioOutputStore';
import { startFenced } from '../../features/audio/startFenced';
import { noteLabSoundStopped } from '../../features/audio/labOutputOwner';
import {
  guardToneLevelForEngine,
  guardAdditiveForEngine,
  speakerGuardGain,
  SPEAKER_HPF_HZ,
  LOW_FREQ_ADVISORY,
} from '../../features/audio/speakerSafety';
import { GuidedLessonSheet, getLabLesson } from '../../features/lab/guidedLessons';
import { EngineGate } from '../tools/EngineGate';
import type { EngineState } from '../../features/tools/engine/useDspEngine';
import { colors, fonts } from '../../theme/tokens';
import { CheckQuestion } from './foundations/bits';
import { GoDeeper } from './foundations/GoDeeper';
import { LabShell, HeaderPlayButton } from './LabShell';
import { LabCheckEnd } from './kit/LabCheckEnd';
import { oscillatorScreenGuide } from './oscillatorScreenGuides';
import { useStageTextScale } from './rack/stageAspect';
import { additivePayload, buildPreset, effectiveAmp, synthWaveform, type PresetKey } from './harmonicModel';
import { levelColor, MIDLINE_BLUE, WAVE_LEVEL_STOPS } from '../../features/tools/levelColor';
import { useStopOnAudioMute } from '../../features/audio/useStopOnAudioMute';
import { useStopWhenSilenced } from '../../features/audio/useStopWhenSilenced';
import { useStopOnClose } from '../../features/audio/useStopOnBlur';

const GEN_LEVEL_DB = -20; // Q4 default; cap stays locked
const ACTIVITY_MS = 500; // 2 Hz keepalive (SignalGen idiom)

/** The classic waves this lab generates (each = a canonical additive recipe). */
/** Tray blurbs (owner 2026-08-28) — sound-first, since this lab PLAYS them. */
const WAVE_BLURBS: Record<string, string> = {
  sine: 'One pure frequency, with no harmonics above it for a filter to remove. The reference tone.',
  square: 'Odd harmonics at 1/n: hollow, reedy, strong. Watch the recipe bars — every even slot is empty.',
  triangle: 'Odd harmonics fading fast (1/n²): the softest of the classic shapes, barely more than a sine.',
  saw: 'Every harmonic at 1/n — the brightest, fullest classic wave. The go-to raw material for filtering.',
  pulse: 'High for 25% of each cycle: this duty cycle CANCELS every 4th harmonic. Compare it to SAW and see which bars go missing.',
};

const WAVES: { key: PresetKey; label: string; lessonKey: string }[] = [
  { key: 'sine', label: 'SINE', lessonKey: 'sine' },
  { key: 'square', label: 'SQUARE', lessonKey: 'square' },
  { key: 'triangle', label: 'TRIANGLE', lessonKey: 'triangle' },
  { key: 'saw', label: 'SAW', lessonKey: 'saw' },
  { key: 'pulse', label: 'PULSE 25%', lessonKey: 'pulse' },
];

const F0_CHOICES = [110, 220, 440, 880];
/** SH-76 (owner 2026-11-15, "build waves 1 thru 3"): each F0 choice says what it is, in one line. */
const F0_BLURBS: Record<number, string> = {
  110: 'A low A. Each step up doubles the number: one octave higher.',
  220: 'One octave above 110 Hz. The bars keep their pattern; only the pitch moves.',
  440: 'The A that orchestras tune to, two octaves above 110 Hz.',
  880: 'The highest choice, one octave above 440 Hz.',
};

const INTRO =
  'Generate the classic waveforms, watch their shape and harmonic content, and ' +
  'hear each one as real band-limited audio. The waveform you see and the ' +
  'harmonics you hear come from the same recipe of sine waves.';

export function OscillatorLabScreen() {
  const { requestAudioOutput } = useAudioOutputGate();

  const [gate] = useState<EngineState>(() => {
    if (!ApeDsp.isAvailable()) return 'absent';
    return ApeDsp.engineVersion() >= 2 ? 'idle' : 'spike';
  });
  const engineReady = gate === 'idle';
  const additiveReady = engineReady && ApeDsp.engineVersion() >= 3;

  const [wave, setWave] = useState<PresetKey>('saw');
  const [f0, setF0] = useState(220);
  const [running, setRunning] = useState(false);
  // Something else can silence this lab — backgrounding, shake-to-mute, the
  // idle auto-mute. Without this the transport stayed lit over silence.
  useStopOnAudioMute(setRunning);

  const [genError, setGenError] = useState('');

  // Guided Lesson sheet (dock long-press + bezel/display-guide entries; the
  // lab entry row is the shell's).
  const [lessonKey, setLessonKey] = useState<string | undefined>(undefined);
  const [lessonOpen, setLessonOpen] = useState(false);
  const openLesson = useCallback((key?: string) => {
    setLessonKey(key);
    setLessonOpen(true);
  }, []);

  // PHONE SPEAKER OUTPUT view — show the signal AFTER the protective high-pass.
  const [speakerView, setSpeakerView] = useState(false);

  // The analytic model behind both displays AND the additive audio payload.
  const model = useMemo(() => buildPreset(wave), [wave]);
  // Displayed model: filtered by the SAME speaker high-pass the audio uses when
  // PHONE SPEAKER OUTPUT is on, so what you see and hear can't disagree.
  const shownModel = useMemo(
    () => (speakerView ? model.map((h, i) => ({ ...h, amp: h.amp * speakerGuardGain((i + 1) * f0) })) : model),
    [model, speakerView, f0],
  );
  // 3 EXACT cycles (120 samples each, shared boundary sample) so the traveling
  // strip tiles seamlessly when the translate loop wraps by one period.
  const waveformPts = useMemo(() => synthWaveform(shownModel, 361, 3), [shownModel]);
  const amps = useMemo(() => shownModel.map(effectiveAmp), [shownModel]);
  // The filter's gain per harmonic — drawn as the overlay curve in speaker view.
  const guardCurve = useMemo(() => Array.from({ length: 12 }, (_, i) => speakerGuardGain((i + 1) * f0)), [f0]);

  // -- Tone lifecycle (generation-counter stale guard, one tone owner) -------
  const genRef = useRef(0);
  // Double-tap ▶ (bug hunt 2026-09-30, FmLab's pattern): a superseded start
  // only stops the generator when nothing newer wants it — otherwise start #1
  // resolving late stopped start #2's tone and left ■ lit over silence.
  const wantRef = useRef(false);
  const latestRef = useRef<[PresetKey, number]>([wave, f0]);
  latestRef.current = [wave, f0];

  /** Params for the CURRENT wave: additive recipe on v3, sine on v2. */
  const paramsFor = useCallback(
    (w: PresetKey, hz: number): GenParams =>
      additiveReady
        ? {
            mode: GEN_MODES.additive,
            // Engine-aware: JS per-harmonic high-pass below v4 (matches the
            // PHONE SPEAKER OUTPUT view); raw on ≥4 (native route-aware HPF).
            additive: guardAdditiveForEngine(additivePayload(buildPreset(w), hz)),
            levelDb: GEN_LEVEL_DB,
          }
        : // A pure sine is one frequency, so the filter is just its gain there.
          { mode: GEN_MODES.sine, frequency: hz, levelDb: guardToneLevelForEngine(GEN_LEVEL_DB, hz) },
    [additiveReady],
  );

  const startTone = useCallback(async () => {
    const gen = ++genRef.current;
    wantRef.current = true;
    const ok = await requestAudioOutput();
    if (!ok || gen !== genRef.current) return;
    setGenError('');
    ApeDsp.genSet(GEN_STEREO_OFF); // D41: a plain mono voice, whatever an earlier lab left (owner ruling 2026-12-02)
    ApeDsp.genSet(paramsFor(wave, f0));
    try {
      // The fence (startFenced): a mute, a stop, or a stop-all that lands
      // while the native start is in flight wins — this start never sounds on.
      const fenced = await startFenced({
        start: () => ApeDsp.genStart(),
        // A newer ▶ owns the voice; a stop meanwhile silences it.
        stop: (_s, why) => (why === 'superseded' && wantRef.current ? undefined : ApeDsp.genStop()),
        isCurrent: () => gen === genRef.current,
      });
      if (fenced.status !== 'started') return;
      // A wave/pitch picked while the start was in flight skipped its live
      // push (running was still false) — send the newest one now (2026-09-30).
      const [lw, lf] = latestRef.current;
      if (lw !== wave || lf !== f0) ApeDsp.genSet(paramsFor(lw, lf));
      setRunning(true);
      noteAudioActivity();
    } catch (e) {
      if (gen === genRef.current) setGenError(AUDIO_UNAVAILABLE_MESSAGE);
    }
  }, [requestAudioOutput, paramsFor, wave, f0]);

  const stopTone = useCallback(() => {
    genRef.current++;
    wantRef.current = false;
    noteLabSoundStopped(); // a headphone restart waiting on the route never undoes this ■
    void ApeDsp.genStop();
    setRunning(false);
  }, []);
  // Shake-to-mute (and the idle/background lock) silences the voices from
  // outside this screen; without this the transport would keep saying it is
  // playing. See useStopWhenSilenced.
  useStopWhenSilenced(running, stopTone);

  // Stop on close (not blur, owner 2026-09-29); keepalive while sounding.
  useStopOnClose(stopTone); // on CLOSE, not blur - keeps playing under other screens (owner 2026-09-29, useStopOnBlur.ts)
  useEffect(() => {
    if (!running) return;
    const id = setInterval(noteAudioActivity, ACTIVITY_MS);
    return () => clearInterval(id);
  }, [running]);

  // Live retune/reshape while sounding (the retune idiom — no stop/start).
  const pickWave = (w: PresetKey) => {
    setWave(w);
    if (running) {
      ApeDsp.genSet(paramsFor(w, f0));
      noteAudioActivity();
    }
  };
  const pickF0 = (hz: number) => {
    setF0(hz);
    if (running) {
      // Additive retunes via the full payload (`frequency` moves the sine path only).
      ApeDsp.genSet(paramsFor(wave, hz));
      noteAudioActivity();
    }
  };

  const waveLabel = WAVES.find((w) => w.key === wave)!.label;

  // ── RACK UNIT (APE_LAB_UX_PROPOSAL 2026-08-23, owner-approved) ────────────
  // Both displays stack in the one glass ('L' — the shape+recipe pair IS the
  // lab); WAVE/F0 become STICKY trays (A/B while the strip and bars morph);
  // the PHONE SPEAKER OUTPUT honesty control keys the dock as SPKR. Only the
  // teaching prose scrolls.
  return (
    <LabShell
      labId="oscillator"
      // FINISH · SEE WHAT'S LEFT under the CHECK; opening it stops the tone (fix round 2026-11-14, S2).
      checkEnd={<LabCheckEnd labId="oscillator" labTitle="Oscillator Lab" onOpen={stopTone} />}
      title="OSCILLATOR LAB"
      subtitle="Waveforms · Spectra · Harmonic recipes"
      intro={INTRO}
      // OSC-03 (owner 2026-11-15, "build waves 1 thru 3"): the first line under the display now says
      // what the twelve bars ARE, in plain words (it replaces the old caption: a line in, a line out).
      exploreCaption="Each bar is one pure tone: bar 1 is the note, bars 2 to 12 add its color."
      // Screen Guide (2026-10-31): one guide per tab. A CONCEPT lab — no mic,
      // no real-world measurement (the display is the analytic model) — so
      // the AccuracyNote chip gives its spot to the ⓘ.
      guide={oscillatorScreenGuide}
      accuracy={false}
      headerAction={
        <HeaderPlayButton
          playing={running}
          disabled={!engineReady}
          onPress={() => (running ? stopTone() : void startTone())}
          label={running ? 'Stop' : additiveReady ? 'Play waveform' : 'Play sine'}
        />
      }
      rack={{
        initialParam: 'wave', // the teaching-central param (no faders here — the lane stays dark)
        onHelp: openLesson,
        stage: {
          // The silent learner's line (fix round 2026-11-14, S3 §1): every EXPLORE step here works with sound off.
          soundOffLine: 'Sound off? Every wave still shows its harmonic bars: watch which ones light.',
          size: 'L', // strip + bars stacked — the pair earns the tall glass
          fullScreen: true, // the rack's ⤢ FULL SCREEN (legibility pass 2026-09-26)
          // Honesty badge stays per-display and dynamic: reference model vs
          // the filtered speaker-output view (what you see = what you hear).
          badge: speakerView
            ? `PHONE SPEAKER OUTPUT — ${SPEAKER_HPF_HZ} Hz HPF APPLIED`
            : 'ANALYTIC MODEL — NOT A MEASUREMENT',
          // Phase 3 (owner decision 3, 2026-11-14, S3 §2): the disclosure as one plain sentence.
          modelNote: speakerView
            ? `This is the phone-speaker version: a ${SPEAKER_HPF_HZ} Hz high-pass filter is applied.`
            : 'This picture is worked out from the math of the wave, not measured.',
          onGuide: () => openLesson('display'),
          bezel: [
            { k: 'WAVE', v: waveLabel, flex: 1.3, helpKey: WAVES.find((w) => w.key === wave)!.lessonKey },
            // Plain-word captions on the first visit (fix round 2026-11-14, S3 §4).
            { k: 'F0', v: `${f0} Hz`, helpKey: 'frequency', caption: 'the pitch' },
            { k: 'VIEW', v: speakerView ? 'SPEAKER' : 'IDEAL', helpKey: 'display', caption: 'drawn as' },
          ],
          render: (w, h) => {
            // Split the glass budget: traveling strip on top, harmonic bars
            // below — both height-driven so 'L'→'M' short-viewport drops fit.
            const stripH = Math.max(72, Math.round(h * 0.44));
            return (
              // Tapping the display toggles play/stop (owner 2026-07-31).
              <Pressable
                onPress={engineReady ? () => (running ? stopTone() : void startTone()) : undefined}
                // Role/label only when the tap can act — a labeled dead button
                // is a screen-reader trap (a11y pass 2026-08-31).
                accessibilityRole={engineReady ? 'button' : undefined}
                accessibilityLabel={engineReady ? (running ? 'Tap to stop' : 'Tap to play') : undefined}
              >
                <TravelingWaveStrip points={waveformPts} width={w} height={stripH} />
                <HarmonicBars amps={amps} overlay={speakerView ? guardCurve : undefined} width={w} height={h - stripH} />
              </Pressable>
            );
          },
        },
        params: [
          {
            kind: 'options',
            id: 'wave',
            label: 'WAVE',
            valueLabel: waveLabel,
            options: WAVES.map((w) => ({
              id: w.key,
              label: w.label,
              blurb: WAVE_BLURBS[w.key],
              onLongPress: () => openLesson(w.lessonKey),
            })),
            selectedId: wave,
            onSelect: (id) => pickWave(id as PresetKey),
            sticky: true, // A/B waves while the strip + bars morph — the lesson
            helpKey: WAVES.find((w) => w.key === wave)!.lessonKey,
          },
          {
            kind: 'options',
            id: 'f0',
            label: 'F0',
            valueLabel: `${f0} Hz`,
            options: F0_CHOICES.map((hz) => ({ id: String(hz), label: `${hz} Hz`, blurb: F0_BLURBS[hz] })),
            selectedId: String(f0),
            onSelect: (id) => pickF0(Number(id)),
            sticky: true, // octave-hop while sounding (and watch the HPF curve move)
            helpKey: 'frequency',
          },
          {
            // PHONE SPEAKER OUTPUT — the honesty control (§1.7) as a dock key;
            // its explanation lives in the well ("REFERENCE VS SPEAKER").
            kind: 'toggle',
            id: 'spkr',
            label: 'SPKR',
            value: speakerView,
            onToggle: () => setSpeakerView((v) => !v),
            helpKey: 'display',
          },
        ],
      }}
    >
      {!engineReady ? <EngineGate state={gate} /> : null}

      {/* OSC-04 (owner 2026-11-15, "build waves 1 thru 3"): the two friendly check questions
          come first; the engineer notes (THE SOUND, FM · AM) fold under GO DEEPER, nothing removed.
          Retrieval (learning pass 2026-08-31) — NEW COPY, owner review. */}
      <CheckQuestion
        spec={{
          question: 'The display shows ONLY odd harmonics, dying away fast (1/n²). Which wave?',
          options: ['Triangle', 'Square', 'Sawtooth'],
          correctIdx: 0,
          // Checker C2 (2026-11-14): a reason per wrong option, by authored index; never the answer.
          why: {
            1: 'The square is odd-only too, but its bars fall slowly (1/n). Pick each wave in the WAVE tray and compare the bar heights on the display.',
            2: 'The sawtooth has every harmonic, the even ones included. Look for the empty even bars.',
          },
          reveal:
            'Odd harmonics + a steep 1/n² rolloff = TRIANGLE — smooth and flute-like. The square also skips the evens but its harmonics fall slowly (1/n), which is why it buzzes.',
          wrongHint: 'Switch between TRIANGLE and SQUARE in the WAVE tray and compare how fast the bars shrink.',
        }}
      />
      <CheckQuestion
        spec={{
          question: 'Every harmonic present, each 1/n of the fundamental. Which wave?',
          options: ['Sawtooth', 'Sine', 'Triangle'],
          correctIdx: 0,
          // Checker C2 (2026-11-14): a reason per wrong option, by authored index; never the answer.
          why: {
            1: 'A sine has exactly one bar. Tap SINE in the WAVE tray and count.',
            2: 'The triangle skips the even harmonics. Look for gaps among the bars.',
          },
          reveal:
            'The wave with every harmonic, each at 1/n, is the SAWTOOTH — the buzziest and brightest of the classics, and the favorite raw material for filters. A sine has exactly one bar.',
          wrongHint: 'Tap SAW and count the bars.',
        }}
      />

      <View style={{ gap: 6 }}>
        <Text style={styles.sectionHead}>WHAT YOU’RE SEEING</Text>
        <Text style={styles.caption}>
          {speakerView
            ? 'Top: the waveform after the speaker high-pass, traveling left to right. The filter weakens the lowest harmonics, so the shape changes.'
            : 'Top: the ideal 12-harmonic recipe traveling as a wave — the same series you hear.'}
        </Text>
        <Text style={styles.caption}>
          {speakerView
            ? `Below: H1–H12 after the high-pass (amber line = the filter's gain at each harmonic's frequency, n × ${f0} Hz).`
            : 'Below: H1–H12 relative amplitudes. Square and triangle have odd harmonics only, saw has them all, and PULSE 25% is missing every 4th one.'}
        </Text>
      </View>

      <View style={{ gap: 6 }}>
        <Text style={styles.sectionHead}>REFERENCE VS SPEAKER</Text>
        <Text style={styles.caption}>
          {speakerView
            ? `SPKR is ON — showing the signal AFTER the ${SPEAKER_HPF_HZ} Hz high-pass, what actually reaches the built-in speaker.`
            : `Reference (ideal) view. Audio is high-passed for speaker safety — the SPKR key flips the display to the speaker output.`}
        </Text>
        {/* OSC-04 (owner 2026-11-15, "build waves 1 thru 3"): the speaker advisory and any
            sound error stay in view; only THE SOUND's engine notes fold under GO DEEPER. */}
        {engineReady ? <Text style={styles.advisory}>{LOW_FREQ_ADVISORY}</Text> : null}
        {engineReady && genError ? <Text style={styles.error}>{genError}</Text> : null}
      </View>

      <GoDeeper hint="How the sound is made, and a note on FM and AM.">
        <View style={{ gap: 6 }}>
          <Text style={styles.sectionHead}>THE SOUND</Text>
          {engineReady ? (
            <Text style={styles.caption}>
              {additiveReady
                ? `PLAY (header ▶) outputs ${GEN_LEVEL_DB} dBFS · uncalibrated. The sound is band-limited: any harmonic at or above Nyquist (half the sample rate) would be left out, so it cannot fold back as a false tone (aliasing). Here every harmonic stays well below Nyquist — the highest is 12 × 880 Hz = 10,560 Hz, and Nyquist is at least 22,050 Hz.`
                : __DEV__
                  ? `This engine build predates the additive generator — audio is the fundamental SINE only; square/saw/triangle/pulse stay visual until the v3 dev build is installed.`
                  : `This version of the app plays the fundamental SINE only; square, saw, triangle and pulse stay visual.`}
            </Text>
          ) : null}
        </View>

        {/* FM / AM — honest status, no dead controls (§1.7). */}
        <View style={styles.devNote}>
          <Text style={styles.devNoteHead}>{__DEV__ ? 'FM · AM — NEEDS NEW NATIVE DSP' : 'FM · AM — NOT IN THIS LAB'}</Text>
          <Text style={styles.caption}>
            {__DEV__
              ? 'Frequency and amplitude modulation are not in the current ape-dsp engine, so they have no controls here yet. '
              : 'Frequency and amplitude modulation have no controls in this lab. '}
            The theory is in this lab’s lesson (ⓘ): FM makes many pairs of sidebands, at fc ± n·fm, while AM makes only
            one pair, at fc ± fm (fc is the carrier, fm the modulator).
          </Text>
        </View>
      </GoDeeper>

      <GuidedLessonSheet
        visible={lessonOpen}
        lesson={getLabLesson('oscillator')}
        controlKey={lessonKey}
        onClose={() => setLessonOpen(false)}
      />
    </LabShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

const AnimatedRect = Animated.createAnimatedComponent(Rect);

const CYCLE_MS = 1600; // one waveform period per lap — a calm, readable drift

/** The TRAVELING waveform strip (visual standards 2026-07-29): 3 exact model
 *  cycles are drawn once as a single path 1.5× the viewport wide, then slid
 *  rightward by ONE period on a native Reanimated linear loop. Because the
 *  path tiles exactly (period = w/2 px), the wrap is invisible — a continuous
 *  rightward-traveling wave with zero per-frame JS work. Paused on blur.
 *  `height` comes from the stage glass budget (rack conversion 2026-08-23);
 *  the level-colour gradient (red at ±full scale, deep green at the zero
 *  line) is pinned to the same ±h/2.2 span the path uses. */
function TravelingWaveStrip({ points, width, height }: { points: number[]; width?: number; height: number }) {
  const focused = useIsFocused();
  // Parity pass 2026-09-26: the strip is pixel-driven (no viewBox), so its
  // midline and the wave's core + glow strokes are × the FULL SCREEN text
  // scale — as heavy at 2× as the doubled picture. 1 on the glass.
  const ts = useStageTextScale();
  // The stage hands its width in (so the strip is right on the first frame
  // in FULL SCREEN, where it mounts fresh at a new size); measured otherwise.
  const [measured, setMeasured] = useState(0);
  const w = width && width > 0 ? width : measured;
  const shift = useSharedValue(0);

  // The 3-cycle path in PIXEL coords (recomputed only on layout/model change).
  const d = useMemo(() => {
    if (!points.length || w <= 0) return '';
    const step = (w * 1.5) / (points.length - 1);
    const y = (v: number) => (height / 2 - (v * height) / 2.2).toFixed(1);
    let s = `M0 ${y(points[0])}`;
    for (let i = 1; i < points.length; i++) s += `L${(i * step).toFixed(1)} ${y(points[i])}`;
    return s;
  }, [points, w, height]);

  useEffect(() => {
    if (!focused || w <= 0) {
      cancelAnimation(shift);
      return;
    }
    shift.value = -w / 2;
    shift.value = withRepeat(withTiming(0, { duration: CYCLE_MS, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(shift);
  }, [focused, w, shift]);

  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: shift.value }] }));

  return (
    <View
      style={styles.stripClip}
      onLayout={width && width > 0 ? undefined : (e) => setMeasured(Math.round(e.nativeEvent.layout.width))}
    >
      {w > 0 ? (
        <Animated.View style={[{ width: w * 1.5 }, slide]}>
          <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={w * 1.5} height={height}>
            <Defs>
              <LinearGradient
                id="oscWaveLevel"
                x1={0}
                y1={height / 2 - height / 2.2}
                x2={0}
                y2={height / 2 + height / 2.2}
                gradientUnits="userSpaceOnUse"
              >
                {WAVE_LEVEL_STOPS.map((s) => (
                  <Stop key={s.offset} offset={s.offset} stopColor={s.color} />
                ))}
              </LinearGradient>
            </Defs>
            <Line x1={0} y1={height / 2} x2={w * 1.5} y2={height / 2} stroke={MIDLINE_BLUE} strokeWidth={1 * ts} />
            {/* Level-coloured waveform (SPL-VU standard): soft glow pass under the
                crisp core stroke (standards §2). */}
            <Path d={d} stroke="url(#oscWaveLevel)" strokeWidth={4.5 * ts} fill="none" opacity={0.14} strokeLinecap="round" />
            <Path d={d} stroke="url(#oscWaveLevel)" strokeWidth={1.6 * ts} fill="none" />
          </Svg>
        </Animated.View>
      ) : (
        <View style={{ height }} />
      )}
    </View>
  );
}

/** One harmonic bar that SETTLES into its new amplitude (withTiming with a
 *  gentle back-ease overshoot — never a snap). Height/opacity are clamped in
 *  the worklet so the overshoot can't go negative. */
/** Gradient id for the harmonic bars' shared amplitude ramp. The gradient axis
 *  is mapped to the CHART's full height (not to each bar), so a given pixel
 *  height is always the same colour and every bar is directly comparable. */
const HARMONIC_RAMP_ID = 'harmonicLevelRamp';
/** offset 0 = top of the chart (full scale, red) … 1 = the baseline (silence). */
const HARMONIC_RAMP_STOPS = Array.from({ length: 8 }, (_, i) => {
  const offset = i / 7;
  return { offset, color: levelColor(1 - offset) };
});

function SettleBar({ x, width, amp, chartH, ts = 1 }: { x: number; width: number; amp: number; chartH: number; ts?: number }) {
  const av = useSharedValue(amp);
  useEffect(() => {
    av.value = withTiming(amp, { duration: 420, easing: Easing.out(Easing.back(1.3)) });
  }, [amp, av]);
  const animatedProps = useAnimatedProps(() => {
    const a = Math.min(1, Math.max(0, av.value));
    const h = a > 0.004 ? Math.max(a * (chartH - 10 * ts), 2 * ts) : 0;
    return { y: chartH - h, height: h, opacity: 0.55 + 0.45 * a };
  });
  // Filled from the shared full-height amplitude ramp (see HARMONIC_RAMP_ID):
  // a bar's TIP lands on its own level's colour as it grows, so the twelve
  // harmonics read loud→quiet by colour as well as by height.
  return <AnimatedRect x={x} width={width} fill={`url(#${HARMONIC_RAMP_ID})`} animatedProps={animatedProps} />;
}

/** The 12-harmonic recipe as amber bars (relative amplitude, linear). When
 *  `overlay` is given (0..1 gain per harmonic) the filter response is drawn as a
 *  line across the bars — the honest picture of what the high-pass does.
 *  Pixel-driven (rack conversion 2026-08-23): `width`/`height` come from the
 *  stage glass, with a label strip (9 pt × the full-screen text scale) under
 *  the chart. */
function HarmonicBars({
  amps,
  overlay,
  width,
  height,
}: {
  amps: number[];
  overlay?: number[];
  width: number;
  height: number;
}) {
  // H1–H12 labels: 9 pt on the glass (owner 2026-09-25: 9 pt minimum), grown
  // with the picture in FULL SCREEN — this chart is pixel-driven (no viewBox),
  // so its text would otherwise stay glass-sized while the bars grew.
  // Parity pass 2026-09-26: the chart's paddings, bar insets, the filter
  // line and its dots are authored in glass pixels and × ts too, so the
  // whole recipe (not just its numbers) is 2× at 2×.
  const ts = useStageTextScale();
  const fs = 11 * ts; // 9 -> 11 (art grading 2026-10-16: the 1-12 read as ~7 px glyphs)
  const labelH = Math.round(fs + 6 * ts);
  const H = Math.max(40, height - labelH); // chart area; the label strip sits under it
  const pad = 6 * ts;
  const bw = (width - pad * 2) / 12;
  const cx = (i: number) => pad + i * bw + bw / 2;
  const overlayPath =
    overlay && overlay.length
      ? overlay
          .map((g, i) => `${i === 0 ? 'M' : 'L'}${cx(i).toFixed(1)} ${(H - g * (H - 10 * ts)).toFixed(1)}`)
          .join(' ')
      : '';
  return (
    <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={width} height={height}>
      {/* userSpaceOnUse is load-bearing: without it each bar would get its own
          bounding-box gradient and every bar, loud or quiet, would look the
          same. Mapped y=0 (full scale) → y=H (silence) instead. */}
      <Defs>
        <LinearGradient id={HARMONIC_RAMP_ID} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={H}>
          {HARMONIC_RAMP_STOPS.map((s) => (
            <Stop key={s.offset} offset={s.offset} stopColor={s.color} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={width} height={H} fill="#0c0c0f" />
      {/* The seam between the wave strip above and this chart: the two panels
          read as two views, not one picture (art grading 2026-10-16). */}
      <Line x1={0} y1={0.5 * ts} x2={width} y2={0.5 * ts} stroke="rgba(255,255,255,0.16)" strokeWidth={1 * ts} />
      {amps.map((a, i) => (
        <SettleBar key={i} x={pad + i * bw + 3 * ts} width={bw - 6 * ts} amp={a} chartH={H} ts={ts} />
      ))}
      {overlayPath ? <Path d={overlayPath} stroke={colors.amber} strokeWidth={1.4 * ts} fill="none" opacity={0.9} /> : null}
      {overlay?.map((g, i) => (
        <Rect key={`d${i}`} x={cx(i) - 1.4 * ts} y={H - g * (H - 10 * ts) - 1.4 * ts} width={2.8 * ts} height={2.8 * ts} fill={colors.amber} />
      ))}
      {amps.map((_, i) => (
        <SvgText
          key={`l${i}`}
          x={pad + i * bw + bw / 2}
          y={H + labelH - 3 * ts}
          fill={colors.textSub}
          fontSize={fs}
          fontFamily={fonts.mono}
          textAnchor="middle"
        >
          {`${i + 1}`}
        </SvgText>
      ))}
    </Svg>
  );
}

const styles = StyleSheet.create({
  sectionHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 1.5, color: colors.amber },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
  advisory: { fontFamily: fonts.barlowMedium, fontSize: 12, lineHeight: 16, color: colors.amber },
  error: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: '#ff6b5e' },
  stripClip: { overflow: 'hidden', backgroundColor: '#0c0c0f' },
  devNote: {
    gap: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#131316',
    padding: 12,
  },
  devNoteHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.2, color: colors.textSecondary },
});
