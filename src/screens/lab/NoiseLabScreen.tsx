/**
 * NoiseLabScreen — Lab 11 "Noise" (v4 MASTER §7) on the shared LabShell.
 * The noise-color lab: hear the colors, see their spectral slopes.
 *
 * RACK LAYOUT (APE_LAB_UX_PROPOSAL 2026-08-23, owner-approved): the slope
 * chart pins on the stage with COLOR/SLOPE/OUT bezel readouts; the dock holds
 * the COLOR tray (per-colour chips, sticky — A/B colours WHILE listening is
 * the core lesson) and the SPKR honesty key; only the teaching prose scrolls
 * in the well. Primary PLAY/STOP stays the compact HeaderPlayButton (plus the
 * tap-the-glass toggle, owner 2026-07-31).
 *
 * AUDIO (honest, real): white / pink / brown / blue / violet are NATIVE
 * generator modes (GEN_MODES 2–6) — every color chip plays the real thing.
 * Grey + the textured real-world sources (speech noise, HVAC, traffic, wind,
 * hum, buzz, RF, crackle, static, ground loop) need new native sources or
 * recorded assets — listed honestly as in development, no dead chips (§1.7).
 *
 * DISPLAY (analytic, labeled): the slope chart draws the IDEALIZED dB/octave
 * lines that DEFINE each color (white 0 · pink −3 · brown −6 · blue +3 ·
 * violet +6, anchored at 1 kHz) — mathematics, not a measurement, and badged
 * as such. Visual standards 2026-07-29: a LIVE-NOISE SHIMMER trace (seeded
 * hash jitter, ~14 fps while focused, tinted per color) breathes behind the
 * selected ideal slope, and color switches EASE (Reanimated interpolateColor
 * on the slope emphasis) instead of snapping. The shimmer is stylistic — the
 * ideal lines remain the labeled mathematics.
 *
 * Sound lifecycle = the SignalGen idiom (gate → genSet/genStart → stale
 * guard → 2 Hz keepalive → stop on toggle/blur/unmount).
 */
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { ApeDsp, AUDIO_UNAVAILABLE_MESSAGE, GEN_MODES } from '../../../modules/ape-dsp';
import { GEN_STEREO_OFF } from './fxStereoNeutral';
import { useAudioOutputGate } from '../../features/audio/AudioOutputGate';
import { noteAudioActivity } from '../../features/audio/audioOutputStore';
import { startFenced } from '../../features/audio/startFenced';
import { noteLabSoundStopped } from '../../features/audio/labOutputOwner';
import {
  guardNoiseLevelForEngine,
  nativeHpfActive,
  NOISE_GUARD_DB,
  speakerGuardDb,
  SPEAKER_HPF_HZ,
} from '../../features/audio/speakerSafety';
import { GuidedLessonSheet, getLabLesson } from '../../features/lab/guidedLessons';
import { EngineGate } from '../tools/EngineGate';
import type { EngineState } from '../../features/tools/engine/useDspEngine';
import { colors, fonts } from '../../theme/tokens';
import { CheckQuestion } from './foundations/bits';
import { CollapsibleSection, LabShell, HeaderPlayButton } from './LabShell';
import { LabCheckEnd } from './kit/LabCheckEnd';
import { noiseScreenGuide } from './noiseScreenGuides';
import { StageAspectReport } from './rack/stageAspect';
import { useStopOnAudioMute } from '../../features/audio/useStopOnAudioMute';
import { useStopWhenSilenced } from '../../features/audio/useStopWhenSilenced';
import { useStopOnClose } from '../../features/audio/useStopOnBlur';

const GEN_LEVEL_DB = -20;
const ACTIVITY_MS = 500;

type NoiseColor = 'white' | 'pink' | 'brown' | 'blue' | 'violet';

/** The five NATIVE colors: generator mode + defining slope (dB/octave). */
const COLORS: { key: NoiseColor; label: string; mode: number; slope: number }[] = [
  { key: 'white', label: 'WHITE', mode: GEN_MODES.white, slope: 0 },
  { key: 'pink', label: 'PINK', mode: GEN_MODES.pink, slope: -3 },
  { key: 'brown', label: 'BROWN', mode: GEN_MODES.brown, slope: -6 },
  { key: 'blue', label: 'BLUE', mode: GEN_MODES.blue, slope: 3 },
  { key: 'violet', label: 'VIOLET', mode: GEN_MODES.violet, slope: 6 },
];

/** One line of CHARACTER per colour (learning pass 2026-08-31): the caption
 *  used to recite white's rationale under every colour, and the owner-priority
 *  name-the-colour skill had nothing to hang on. NEW COPY — owner review. */
const COLOR_CHARACTER: Record<NoiseColor, string> = {
  // NOI-03 (owner 2026-11-15, "build waves 1 thru 3"): why flat still sounds bright, with LEARN's
  // own example, readable with sound off (this line shows in the tray and in WHAT YOU'RE SEEING).
  white: 'Flat per Hz, yet it sounds bright: the octave from 5,000 to 10,000 Hz holds 5,000 Hz of noise, the octave from 50 to 100 Hz only 50. White is the one color with no tilt.',
  pink: 'Equal energy per OCTAVE — roughly matches how we hear. The mixing and measurement reference.',
  brown: 'Energy piles up toward the bottom — 6 dB more per Hz for every octave down: rumble, surf, distant thunder.',
  // Plain RPDF/TPDF dither is FLAT (white). Only NOISE-SHAPED dither is
    // high-frequency weighted — and the Digital lab teaches exactly that
    // (digital/vizQuant.tsx:386), so this line contradicted it.
    blue: 'Energy rising toward the top — a thin, airy hiss. NOISE-SHAPED dither (faint noise added to digital audio) also pushes its hiss toward the top; plain TPDF dither is flat, like white.',
  violet: 'Steeply rising — nearly all the energy at the very top. You hear a sharp, thin hiss.',
};

/** Shimmer-trace tint per color — the color's own hue, not a claim of
 *  measurement (the badge stays ANALYTIC). */
const NOISE_TINTS: Record<NoiseColor, string> = {
  white: '#e8e8f0',
  pink: '#ff9db0',
  brown: '#c98a5b',
  blue: '#6fa8ff',
  violet: '#b98aff',
};

/**
 * Honest summary of how the speaker is actually protected RIGHT NOW.
 *
 * This used to be the hardcoded string "brown −14 dB, pink −6 dB,
 * white/blue/violet unchanged" — but `guardNoiseLevelForEngine` returns the
 * base level UNCHANGED whenever the native high-pass is active (engine ≥ 4;
 * shipping engines are 7). So on every real build the app was claiming a
 * per-colour cut it does not apply, and contradicting its own OUT bezel cell
 * one control away. Derived from the same helpers as the audio path now, so it
 * cannot drift again (fix 2026-08-28).
 */
function noiseGuardSentence(): string {
  if (nativeHpfActive()) {
    return (
      `a ${SPEAKER_HPF_HZ} Hz high-pass filter removes that sub-bass before it ` +
      'reaches the driver, so no color needs its level cut'
    );
  }
  const cuts = Object.entries(NOISE_GUARD_DB)
    .filter(([, db]) => db !== 0)
    .map(([k, db]) => `${k} ${db} dB`)
    .join(', ');
  const flat = Object.entries(NOISE_GUARD_DB)
    .filter(([, db]) => db === 0)
    .map(([k]) => k)
    .join('/');
  return `their overall level is lowered in this version of the app (${cuts}; ${flat} unchanged)`;
}

const INTRO =
  'Hear the colors of noise and see the spectral slopes that define them. White is equal ' +
  'energy per Hz (bright); pink is equal energy per octave (balanced) — switching between ' +
  'them live is how you hear the difference.';

export function NoiseLabScreen() {
  const { requestAudioOutput } = useAudioOutputGate();

  const [gate] = useState<EngineState>(() => {
    if (!ApeDsp.isAvailable()) return 'absent';
    return ApeDsp.engineVersion() >= 2 ? 'idle' : 'spike';
  });
  const engineReady = gate === 'idle';

  const [color, setColor] = useState<NoiseColor>('pink');
  const [running, setRunning] = useState(false);
  // Something else can silence this lab — backgrounding, shake-to-mute, the
  // idle auto-mute. Without this the transport stayed lit over silence.
  useStopOnAudioMute(setRunning);

  const [genError, setGenError] = useState('');
  // PHONE SPEAKER OUTPUT view — show the roll-off the speaker imposes on noise.
  const [speakerView, setSpeakerView] = useState(false);

  const [lessonKey, setLessonKey] = useState<string | undefined>(undefined);
  const [lessonOpen, setLessonOpen] = useState(false);
  const openLesson = useCallback((key?: string) => {
    setLessonKey(key);
    setLessonOpen(true);
  }, []);

  const selected = COLORS.find((c) => c.key === color)!;

  // -- Noise lifecycle (one tone owner, stale-guarded) -----------------------
  const genRef = useRef(0);
  // Double-tap ▶ (bug hunt 2026-09-30, FmLab's pattern): a superseded start
  // only stops the generator when nothing newer wants it.
  const wantRef = useRef(false);
  const colorRef = useRef(color);
  colorRef.current = color;

  const startNoise = useCallback(async () => {
    const gen = ++genRef.current;
    wantRef.current = true;
    const ok = await requestAudioOutput();
    if (!ok || gen !== genRef.current) return;
    setGenError('');
    // Speaker guard: brown/pink pile energy into the sub-bass the built-in
    // speaker can't handle → attenuate by color slope (white/blue/violet safe).
    ApeDsp.genSet(GEN_STEREO_OFF); // D41: a plain mono voice, whatever an earlier lab left (owner ruling 2026-12-02)
    ApeDsp.genSet({ mode: COLORS.find((c) => c.key === color)!.mode, levelDb: guardNoiseLevelForEngine(GEN_LEVEL_DB, color) });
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
      // A color picked while the start was in flight skipped its live push
      // (running was still false) — send the newest one now (2026-09-30).
      const latest = colorRef.current;
      if (latest !== color) {
        ApeDsp.genSet({ mode: COLORS.find((c) => c.key === latest)!.mode, levelDb: guardNoiseLevelForEngine(GEN_LEVEL_DB, latest) });
      }
      setRunning(true);
      noteAudioActivity();
    } catch (e) {
      if (gen === genRef.current) setGenError(AUDIO_UNAVAILABLE_MESSAGE);
    }
  }, [requestAudioOutput, color]);

  const stopNoise = useCallback(() => {
    genRef.current++;
    wantRef.current = false;
    noteLabSoundStopped(); // a headphone restart waiting on the route never undoes this ■
    void ApeDsp.genStop();
    setRunning(false);
  }, []);
  // Shake-to-mute (and the idle/background lock) silences the voices from
  // outside this screen; without this the transport would keep saying it is
  // playing. See useStopWhenSilenced.
  useStopWhenSilenced(running, stopNoise);

  useStopOnClose(stopNoise); // on CLOSE, not blur - keeps playing under other screens (owner 2026-09-29, useStopOnBlur.ts)
  useEffect(() => {
    if (!running) return;
    const id = setInterval(noteAudioActivity, ACTIVITY_MS);
    return () => clearInterval(id);
  }, [running]);

  // Live color switch while sounding (retune idiom) — THE A/B lesson.
  const pickColor = (c: NoiseColor) => {
    setColor(c);
    if (running) {
      // Re-apply the per-color guard on a live switch (brown/pink are the risk).
      ApeDsp.genSet({ mode: COLORS.find((x) => x.key === c)!.mode, levelDb: guardNoiseLevelForEngine(GEN_LEVEL_DB, c) });
      noteAudioActivity();
    }
  };

  // The bezel's honest OUT readout — the level the guard actually sends
  // (engine-aware; falls back to the raw base when the engine is absent).
  const outDb = engineReady ? guardNoiseLevelForEngine(GEN_LEVEL_DB, color) : GEN_LEVEL_DB;

  return (
    <LabShell
      labId="noise"
      // FINISH · SEE WHAT'S LEFT under the CHECK; opening it stops the noise (fix round 2026-11-14, S2).
      checkEnd={<LabCheckEnd labId="noise" labTitle="Noise Lab" onOpen={stopNoise} />}
      title="NOISE LAB"
      subtitle="Colors · Slopes · Energy per octave"
      intro={INTRO}
      exploreCaption="Pick a color — switch colors WHILE it plays to hear the slope change."
      // Screen Guide (2026-10-31): one guide per tab. A CONCEPT lab — no mic;
      // the chart is the idealized slopes and OUT is the generator's digital
      // send level, not a real-world measurement — so the AccuracyNote chip
      // gives its spot to the ⓘ.
      guide={noiseScreenGuide}
      accuracy={false}
      headerAction={
        <HeaderPlayButton
          playing={running}
          disabled={!engineReady}
          onPress={() => (running ? stopNoise() : void startNoise())}
          label={running ? 'Stop' : 'Play noise'}
        />
      }
      rack={{
        // No continuous param in this lab, so no fader binds the lane — the
        // teaching-central param is the COLOR tray (sticky A/B while sounding).
        initialParam: 'color',
        onHelp: openLesson,
        stage: {
          // The silent learner's line (fix round 2026-11-14, S3 §1): every EXPLORE step here works with sound off.
          soundOffLine: 'Sound off? Each color still shows its tilt: watch the line and SLOPE.',
          size: 'M',
          // The rack's ⤢ FULL SCREEN (full-screen build 2026-09-30). The slope
          // chart draws through a viewBox that follows the box's shape, so
          // every line, tick and label zooms with the step by itself.
          fullScreen: true,
          // Honesty badge tracks the view, verbatim from the pre-rack layout.
          badge: speakerView
            ? `PHONE SPEAKER OUTPUT — ${SPEAKER_HPF_HZ} Hz HPF ON ${selected.label}`
            : 'IDEALIZED SPECTRAL SLOPES — ANALYTIC, NOT A MEASUREMENT',
          // Phase 3 (owner decision 3, 2026-11-14, S3 §2): the disclosure as one plain sentence.
          modelNote: speakerView
            ? `This is the phone-speaker version: a ${SPEAKER_HPF_HZ} Hz high-pass filter is on.`
            : 'These slopes are idealized, worked out from the math, not measured.',
          onGuide: () => openLesson('display'),
          bezel: [
            { k: 'COLOR', v: selected.label, tint: NOISE_TINTS[color], helpKey: color },
            {
              k: 'SLOPE',
              v: `${selected.slope > 0 ? '+' : ''}${selected.slope} dB/OCT`,
              tint: NOISE_TINTS[color],
              flex: 1.3,
              helpKey: color,
              // Plain-word captions on the first visit (fix round 2026-11-14, S3 §4).
              caption: 'how it tilts',
            },
            { k: 'OUT', v: `${outDb} dBFS`, caption: 'output level' },
          ],
          render: (w, h) => (
            // Tapping the display toggles play/stop (owner 2026-07-31).
            <Pressable
              onPress={engineReady ? () => (running ? stopNoise() : void startNoise()) : undefined}
              accessibilityRole={engineReady ? 'button' : undefined}
              accessibilityLabel={engineReady ? (running ? 'Tap to stop' : 'Tap to play noise') : undefined}
            >
              <SlopeChart w={w} h={h} selectedKey={color} selectedSlope={selected.slope} speakerView={speakerView} running={running} />
            </Pressable>
          ),
        },
        params: [
          {
            kind: 'group',
            id: 'color',
            label: 'COLOR',
            valueLabel: selected.label,
            helpKey: color,
            // A group tray (always sticky) so the owner-ruled per-colour chips
            // (2026-08-05: pink=pink, blue=blue…) survive intact — a plain
            // options tray would flatten them to the standard chip skin. A/B
            // colours with the tray open while the noise plays IS the lesson.
            render: () => (
              <View style={styles.chipRow}>
                {COLORS.map((c) => {
                  const tint = NOISE_TINTS[c.key];
                  const on = color === c.key;
                  return (
                    <Pressable
                      key={c.key}
                      style={[styles.noiseChip, { borderColor: tint }, on && { backgroundColor: tint }]}
                      onPress={() => pickColor(c.key)}
                      onLongPress={() => openLesson(c.key)}
                      delayLongPress={350}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      aria-pressed={on}
                      accessibilityLabel={c.label}
                    >
                      <Text style={[styles.noiseChipText, { color: on ? '#101014' : tint }]}>{c.label}</Text>
                    </Pressable>
                  );
                })}
                <Text style={styles.trayBlurb}>{COLOR_CHARACTER[color]}</Text>
              </View>
            ),
          },
          {
            // HONESTY CONTROL — ideal slopes vs the speaker's low-frequency
            // roll-off. The explanation lives in the well (SPKR section).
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

      <View style={{ gap: 6 }}>
        <Text style={styles.sectionHead}>WHAT YOU’RE SEEING</Text>
        <Text style={styles.caption}>
          {speakerView
            ? `The ${selected.label.toLowerCase()} line is that noise AFTER the speaker high-pass; the ideal straight slopes stay dim behind it, and the amber marker sits at the ${SPEAKER_HPF_HZ} Hz corner. Below it the filter cuts about 12 dB per octave, so the line falls away to the left — far less of that low energy reaches the driver.`
            : `${selected.label.charAt(0)}${selected.label.slice(1).toLowerCase()} = ${
                selected.slope > 0 ? '+' : ''
              }${selected.slope} dB per octave (anchored at 1 kHz). ${COLOR_CHARACTER[color]} The shimmering trace is only a drawn hint of live noise around the exact slope.`}
        </Text>
      </View>

      {/* Starts CLOSED (owner 2026-11-21: "Build all 40", collapsed-sections
          proposal): background on the SPKR key. The speaker-safety advisory
          under OUTPUT LEVEL stays open. */}
      <CollapsibleSection title="SPKR — PHONE SPEAKER OUTPUT (REALITY)" startOpen={false}>
        <Text style={styles.caption}>
          {`The SPKR key shows what a phone speaker really gets. The phone's built-in speakers cannot produce sounds below ${SPEAKER_HPF_HZ} Hz, so a high-pass filter has been applied. Turn SPKR on to see exactly what the filter removes from the selected color.`}
        </Text>
      </CollapsibleSection>

      {engineReady ? (
        <View style={{ gap: 6 }}>
          <Text style={styles.sectionHead}>OUTPUT LEVEL</Text>
          <Text style={styles.caption}>
            {`PLAY (header ▶) outputs ${GEN_LEVEL_DB} dBFS · uncalibrated — digital output level, not dB SPL.`}
          </Text>
          <Text style={styles.advisory}>
            {`Brown and pink noise push a lot of energy into the sub-bass. To protect the built-in ` +
              `speaker, ${noiseGuardSentence()}. Flip the SPKR key to see the ${SPEAKER_HPF_HZ} Hz ` +
              `roll-off on the chart.`}
          </Text>
          {genError ? <Text style={styles.error}>{genError}</Text> : null}
        </View>
      ) : null}

{/* Retrieval (learning pass 2026-08-31) — NEW COPY, owner review. */}
      <CheckQuestion
        spec={{
          question: 'A hiss that RISES +3 dB per octave toward the top. Which color?',
          options: ['Blue', 'Pink', 'Brown'],
          correctIdx: 0,
          // Checker C2 (2026-11-14): a reason per wrong option, by authored index; never the answer.
          why: {
            1: 'Pink falls toward the treble, −3 dB per octave. Watch which end of the line lifts as you tap the colors.',
            2: 'Brown falls toward the treble even more steeply, so it rumbles. Tap the colors and watch which end of the line lifts.',
          },
          reveal:
            'Rising toward the treble = BLUE (+3 dB/oct; violet is steeper at +6). Pink and brown tilt the other way: they fall toward the treble.',
          wrongHint: 'Watch which end of the slope chart lifts as you tap the colors.',
        }}
      />
      <CheckQuestion
        spec={{
          question: 'You want the reference noise that holds equal energy in every octave. Which color?',
          options: ['Pink', 'White', 'Violet'],
          correctIdx: 0,
          // Checker C2 (2026-11-14): a reason per wrong option, by authored index; never the answer.
          why: {
            1: 'White holds equal energy per hertz, so the upper octaves get more. Tap WHITE and read the line under the chips.',
            2: 'Violet rises steeply toward the treble, so its octaves are far from equal. Tap each color and read the line under the chips.',
          },
          reveal:
            'PINK holds equal energy per OCTAVE — matching how hearing divides the spectrum — which is why it is the mixing and system-tuning reference. White has equal energy per Hz and sounds bright.',
          wrongHint: 'Tap each color: the line under the chips describes it.',
        }}
      />

      <GuidedLessonSheet
        visible={lessonOpen}
        lesson={getLabLesson('noise')}
        controlKey={lessonKey}
        onClose={() => setLessonOpen(false)}
      />
    </LabShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** One ideal slope line drawn in its noise's OWN colour (owner 2026-08-05).
 *  Emphasis EASES on selection change (visual standards — no snaps): the line
 *  brightens and thickens when selected, dims otherwise, hue constant. */
function EasedSlopeLine({ d, color, active, dim }: { d: string; color: string; active: boolean; dim: boolean }) {
  const p = useSharedValue(active ? 1 : 0);
  useEffect(() => {
    p.value = withTiming(active ? 1 : 0, { duration: 320, easing: Easing.out(Easing.cubic) });
  }, [active, p]);
  const animatedProps = useAnimatedProps(() => ({
    strokeWidth: 1.4 + p.value * 1.4,
    strokeOpacity: 0.5 + p.value * 0.5,
  }));
  return <AnimatedPath d={d} stroke={color} fill="none" opacity={dim ? 0.55 : 1} animatedProps={animatedProps} />;
}

/** Deterministic seeded hash — same idiom as the foundations viz jitter. */
function hash01(n: number): number {
  const s = Math.sin(n) * 43758.5453123;
  return s - Math.floor(s);
}

/** The five color slopes over a 20 Hz–20 kHz log axis, selected one bright. In
 *  speakerView, the selected color is redrawn with the high-pass applied (a
 *  sampled curve that rolls off below the corner) so the speaker's low-end limit
 *  is visible; the ideal straight slopes stay dim behind it. A seeded-jitter
 *  SHIMMER trace (re-rolled ~14 fps while the screen is focused, tinted per
 *  color) breathes behind the exact line — live-noise styling, not data.
 *  Rack stage sizing: `w`/`h` are the glass's inner pixels; the internal
 *  viewBox keeps its fixed height and stretches its width to the same aspect,
 *  so the chart fills the glass without distorting the labels. */
function SlopeChart({
  w,
  h,
  selectedKey,
  selectedSlope,
  speakerView,
  running,
}: {
  w: number;
  h: number;
  selectedKey: NoiseColor;
  selectedSlope: number;
  speakerView: boolean;
  /**
   * ⛔ MOTION IS THE UNIVERSAL SIGN OF A LIVE SIGNAL, so it must follow the
   * audio. The shimmer ran on focus alone, so a learner who opened the lab and
   * never pressed play — or pressed stop, or shook to mute — watched the trace
   * breathing across the spectrum as though noise were coming out. The badge
   * disclaims that the CURVE is a measurement; nothing said the MOTION was
   * unrelated to whether anything was playing. Three siblings already gate
   * their animation this way (MicCutaway, vizWave, modHarmony).
   */
  running: boolean;
}) {
  const H = 150;
  // NOI-02 (owner 2026-11-15, "build waves 1 thru 3"): a second label row under the frequency
  // numbers says what left and right sound like (rumble ← → hiss).
  const VH = H + 32; // plot + the frequency-label strip + the rumble / hiss row
  const W = Math.max(240, (w / Math.max(1, h)) * VH);
  // FULL SCREEN (2026-09-30): the chart's viewBox follows the box's shape
  // down to 240:166, so in a tall portrait body it would letterbox and leave
  // blank canvas to pan across at 2×. Report the chart's own shape and the
  // full-screen canvas is exactly the chart at every step (stable: a box of
  // this shape yields this same W). A no-op on the glass.
  const report = useContext(StageAspectReport);
  useEffect(() => {
    report?.aspect(W / VH, 0);
  }, [report, W, VH]);
  const padL = 8;
  const padR = 52; // the line labels sit in a dark margin OFF the plot (11.5-unit text, art grading 2026-10-16)
  const OCT_LO = Math.log2(20 / 1000); // ≈ −5.64 octaves re 1 kHz
  const OCT_HI = Math.log2(20000 / 1000); // ≈ +4.32
  const DB_RANGE = 38; // ±38 dB vertical

  const xAt = (oct: number) => padL + ((oct - OCT_LO) / (OCT_HI - OCT_LO)) * (W - padL - padR);
  const yAt = (db: number) => H / 2 - (Math.max(-DB_RANGE, Math.min(DB_RANGE, db)) / DB_RANGE) * (H / 2 - 8);

  // ~14 fps shimmer clock — runs only while the screen is focused so a
  // blurred-but-mounted lab does zero animation work.
  const [tick, setTick] = useState(0);
  useFocusEffect(
    useCallback(() => {
      if (!running) return; // silent = still. See the `running` prop.
      const id = setInterval(() => setTick((t) => (t + 1) % 100000), 70);
      return () => clearInterval(id);
    }, [running]),
  );

  // The shimmer trace: the selected color's exact response (ideal slope, plus
  // the HPF in speaker view) with seeded hash jitter — a fresh roll per tick.
  const shimmerPath = useMemo(() => {
    const N = 48;
    let s = '';
    for (let i = 0; i <= N; i++) {
      const oct = OCT_LO + (i / N) * (OCT_HI - OCT_LO);
      const f = 1000 * Math.pow(2, oct);
      // No jitter at rest: a still trace is the IDEAL slope, drawn exactly.
      const jit = running ? (hash01(i * 12.9898 + tick * 78.233) - 0.5) * 5 : 0; // ±2.5 dB
      const db = selectedSlope * oct + (speakerView ? speakerGuardDb(f) : 0) + jit;
      s += `${i === 0 ? 'M' : 'L'}${xAt(oct).toFixed(1)} ${yAt(db).toFixed(1)}`;
    }
    return s;
    // `running` is a dep (owner 2026-11-25, audit B9): on Stop the ticker
    // stops, so without it the trace froze in its last jittered shape.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, running, selectedSlope, speakerView, W]);

  // Selected color's response AFTER the speaker high-pass, sampled across the
  // axis (guard is a curve, so a straight line won't do). slope·oct + guardDb(f).
  const filteredPath = useMemo(() => {
    if (!speakerView) return '';
    const N = 64;
    let s = '';
    for (let i = 0; i <= N; i++) {
      const oct = OCT_LO + (i / N) * (OCT_HI - OCT_LO);
      const f = 1000 * Math.pow(2, oct);
      const db = selectedSlope * oct + speakerGuardDb(f);
      s += `${i === 0 ? 'M' : 'L'}${xAt(oct).toFixed(1)} ${yAt(db).toFixed(1)}`;
    }
    return s;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speakerView, selectedSlope, W]);

  const lines = useMemo(
    () =>
      COLORS.map((c) => ({
        key: c.key,
        label: c.label,
        d: `M${xAt(OCT_LO).toFixed(1)} ${yAt(c.slope * OCT_LO).toFixed(1)} L${xAt(OCT_HI).toFixed(1)} ${yAt(
          c.slope * OCT_HI,
        ).toFixed(1)}`,
        endY: yAt(c.slope * OCT_HI),
      })),
    // Geometry only moves when the glass width does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [W],
  );

  const tint = NOISE_TINTS[selectedKey];
  // Ticks well apart (1k and 2k sit one octave apart and crowded each other at
  // phone width): 20 Hz and 20 kHz are the plot's two ends, 100 and 1k between.
  const freqTicks = [20, 100, 1000, 20000];
  return (
    <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={w} height={h} viewBox={`0 0 ${W} ${VH}`}>
      {/* GRAY plot background (owner 2026-08-05) — gives brown enough contrast. */}
      {/* …and only as wide as the plot: the colour names sit in the dark
          margin to its right, not on the plot (art grading 2026-10-16). */}
      <Rect x={0} y={0} width={W - padR + 1} height={H} fill="#4d4d53" />
      {/* 0 dB reference + 1 kHz anchor (darker than the gray so they read) */}
      <Line x1={padL} y1={H / 2} x2={W - padR} y2={H / 2} stroke="#2c2c32" strokeWidth={1} />
      <Line x1={xAt(0)} y1={4} x2={xAt(0)} y2={H - 4} stroke="#2c2c32" strokeWidth={1} />
      {/* Live-noise shimmer — glow + core, BEHIND the ideal mathematics. */}
      <Path d={shimmerPath} stroke={tint} strokeWidth={3.5} fill="none" opacity={0.16} strokeLinecap="round" />
      <Path d={shimmerPath} stroke={tint} strokeWidth={1.2} fill="none" opacity={0.5} />
      {lines.map((l) => (
        // In speaker view every ideal slope is dim reference; the bright line is
        // the filtered curve below. Otherwise the selected color is bright —
        // and the hand-off EASES rather than snapping.
        <EasedSlopeLine
          key={l.key}
          d={l.d}
          color={NOISE_TINTS[l.key]}
          active={!speakerView && l.key === selectedKey}
          dim={speakerView}
        />
      ))}
      {filteredPath ? <Path d={filteredPath} stroke={tint} strokeWidth={2.4} fill="none" /> : null}
      {/* corner marker at the high-pass cutoff */}
      {speakerView ? (
        <Line
          x1={xAt(Math.log2(SPEAKER_HPF_HZ / 1000))}
          y1={4}
          x2={xAt(Math.log2(SPEAKER_HPF_HZ / 1000))}
          y2={H - 4}
          stroke="rgba(255,198,77,.35)"
          strokeWidth={1}
        />
      ) : null}
      {lines.map((l) => (
        <SvgText
          key={`t${l.key}`}
          x={W - padR + 5}
          y={Math.min(Math.max(l.endY + 4, 11), H - 3)}
          fill={NOISE_TINTS[l.key]}
          fontSize={11.5} // ≈ 12 pt on the M glass, ≥ 10.5 on a short phone (S glass, scale ≈ 0.95)
          fontWeight={l.key === selectedKey ? 'bold' : 'normal'}
        >
          {l.label}
        </SvgText>
      ))}
      <SvgText x={W - 3} y={H + 13} fill={colors.textSub} fontSize={11.5} textAnchor="end">
        Hz
      </SvgText>
      {/* NOI-02: what up and down mean, in the empty space above and below the 1 kHz pivot
          (every line crosses the middle there, so the words never sit on a line). */}
      <SvgText x={xAt(0) - 5} y={14} fill={colors.textSecondary} fontSize={11} textAnchor="end">
        ↑ louder
      </SvgText>
      <SvgText x={xAt(0) - 5} y={H - 7} fill={colors.textSecondary} fontSize={11} textAnchor="end">
        ↓ quieter
      </SvgText>
      <SvgText x={2} y={H + 28} fill={colors.textSecondary} fontSize={11.5} textAnchor="start">
        ← rumble
      </SvgText>
      <SvgText x={W - padR} y={H + 28} fill={colors.textSecondary} fontSize={11.5} textAnchor="end">
        hiss →
      </SvgText>
      {/* the pivot every slope shares: 0 dB at 1 kHz */}
      <Circle cx={xAt(0)} cy={H / 2} r={3.2} fill="#e8e8ec" stroke="#2c2c32" strokeWidth={1} />
      {freqTicks.map((f) => (
        <SvgText
          key={f}
          x={f === 20 ? 2 : xAt(Math.log2(f / 1000))}
          y={H + 13}
          fill={colors.textSub}
          fontSize={11.5} // ≈ 12 pt on the M glass, ≥ 10.5 on a short phone (S glass, scale ≈ 0.95)
          textAnchor={f === 20 ? 'start' : f === 20000 ? 'end' : 'middle'}
        >
          {f >= 1000 ? `${f / 1000}k` : `${f}`}
        </SvgText>
      ))}
    </Svg>
  );
}

const styles = StyleSheet.create({
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sectionHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 1.5, color: colors.amber },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
  advisory: { fontFamily: fonts.barlowMedium, fontSize: 12, lineHeight: 16, color: colors.amber },
  error: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: '#ff6b5e' },
  // Per-colour noise chip — outlined in the noise's own hue, filled when selected.
  trayBlurb: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub, width: '100%' },
  noiseChip: {
    borderRadius: 8,
    borderWidth: 1.5,
    paddingVertical: 11,
    paddingHorizontal: 14,
    backgroundColor: 'transparent',
  },
  noiseChipText: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1 },
});
