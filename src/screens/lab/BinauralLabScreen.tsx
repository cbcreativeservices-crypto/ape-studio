/**
 * BinauralLabScreen — WAVE-2 expansion lab "Binaural Panner" (owner 2026-07-26)
 * on the shared LabShell. Up to THREE sound objects placed around the
 * listener's head on an overhead stage, rendered to a binaural HEADPHONE mix by
 * the native bus (ITD + ILD + head shadow — a SIMPLIFIED spherical-head model,
 * deliberately NOT a measured HRTF; badged, per owner decision).
 *
 * RACK UNIT (APE_LAB_UX_PROPOSAL 2026-08-23): the overhead stage IS the lab,
 * so it pins on the tall glass ('L') with OBJ / AZ / DIST / ITD readouts on
 * the bezel. Azimuth and distance become lane faders (AZ pre-bound — the
 * localization cue is the teaching parameter) while dragging on the glass
 * keeps working — the two compose, both routes stream through updateSource.
 * Object pick/enable and source type/frequency are GROUP trays composing the
 * original LabChips (long-press lessons intact). Only the teaching prose,
 * the headphones advisory, and the honest audio captions scroll in the well.
 *
 * INTERACTION: drag a source around the head — azimuth comes from the angle,
 * distance from the radius. The stage is pinned OUTSIDE the scroll well, so
 * the PanResponder owns the touch with no scroll to fight (the old
 * InteractionZone + setScrollLocked wiring retired with the scrolling
 * layout). binSet is drag-rate safe: every target is ramped natively (the
 * ITD delay slews ≤1% Doppler — physically plausible).
 *
 * HONESTY: the "SIMPLIFIED BINAURAL — NOT MEASURED HRTF" badge is
 * silk-screened under the glass (per-display, non-negotiable); the
 * HEADPHONES-REQUIRED advisory stays prominent at the top of the well
 * (crosstalk collapses the illusion on speakers — the lesson says why); the
 * bus norm is displayed whenever the Q4 sum bound attenuates. Audio needs
 * engineVersion ≥ 7 — below it the stage + lessons work and the build
 * requirement is stated.
 */
import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { PanResponder, Platform, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Svg, { Circle, G, Line, Rect, Text as SvgText } from 'react-native-svg';
import { HeadIconSvg } from '../../features/lab/headIconsSvg';
import { ApeDsp, AUDIO_UNAVAILABLE_MESSAGE, BIN_SRC } from '../../../modules/ape-dsp';
import { GestureExclusionZone, STAGE_BAND_DP } from '../../../modules/ape-gesture-exclusion';
import { useAudioOutputGate } from '../../features/audio/AudioOutputGate';
import { noteAudioActivity } from '../../features/audio/audioOutputStore';
import { startFenced } from '../../features/audio/startFenced';
import { GuidedLessonSheet, getLabLesson } from '../../features/lab/guidedLessons';
import { CheckQuestion } from './foundations/bits';
import { EngineGate } from '../tools/EngineGate';
import type { EngineState } from '../../features/tools/engine/useDspEngine';
import { colors, fonts } from '../../theme/tokens';
import { LabShell, LabChip, HeaderPlayButton } from './LabShell';
import { LabCheckEnd } from './kit/LabCheckEnd';
import { StageAspectReport } from './rack/stageAspect';
import { BINAURAL_END_GUIDE, binauralScreenGuide } from './binauralScreenGuides';
import { useStopOnAudioMute } from '../../features/audio/useStopOnAudioMute';
import { useStopWhenSilenced } from '../../features/audio/useStopWhenSilenced';
import { useStopOnClose } from '../../features/audio/useStopOnBlur';
// Beginner waves 1-3 (owner 2026-11-15, D62): the cue words, the far-ear mark and the stacked rings.
import { FRONT_BACK_LINE, farEarMark, nearFrontBackLine, stageRingRadii, twoCuesLine } from './binauralCues';

const ACTIVITY_MS = 500;
const MIN_DIST = 0.5;
const MAX_DIST = 4.0;
const SRC_LEVEL_DB = -16; // ≤ −12 cap; bus norm bounds the sum

const SRC_COLORS = ['#ffc64d', '#5bff85', '#6fa8ff'] as const;
const TYPES = [
  { v: BIN_SRC.sine, label: 'TONE' },
  { v: BIN_SRC.pink, label: 'PINK' },
  { v: BIN_SRC.white, label: 'WHITE' },
] as const;
const TONE_FREQS = [250, 440, 880, 2000] as const;

type Source = {
  on: boolean;
  type: number;
  freq: number;
  azDeg: number; // 0 = front, +90 = right
  dist: number; // meters
};

const DEFAULT_SOURCES: Source[] = [
  { on: true, type: BIN_SRC.pink, freq: 440, azDeg: -60, dist: 1.5 },
  { on: false, type: BIN_SRC.sine, freq: 440, azDeg: 60, dist: 1.5 },
  { on: false, type: BIN_SRC.white, freq: 440, azDeg: 180, dist: 2.5 },
];

const INTRO =
  'Your brain finds a sound with two ear signals: the far ear hears it LATER (time difference) ' +
  'and DARKER (head shadow). This lab synthesizes those cues — place up to three sound ' +
  'objects around your head and hear where each one seems to be. Headphones required: on speakers the ' +
  'channels mix in the air and the illusion collapses.';

export function BinauralLabScreen() {
  const { requestAudioOutput } = useAudioOutputGate();

  const [gate] = useState<EngineState>(() => {
    if (!ApeDsp.isAvailable()) return 'absent';
    return ApeDsp.engineVersion() >= 2 ? 'idle' : 'spike';
  });
  const engineReady = gate === 'idle';
  const binReady = engineReady && ApeDsp.wave2Available();

  const [sources, setSources] = useState<Source[]>(DEFAULT_SOURCES);
  const [selected, setSelected] = useState(0);
  const [running, setRunning] = useState(false);
  // Something else can silence this lab — backgrounding, shake-to-mute, the
  // idle auto-mute. Without this the transport stayed lit over silence.
  useStopOnAudioMute(setRunning);

  const [busNorm, setBusNorm] = useState(1);
  const [genError, setGenError] = useState('');

  const [lessonKey, setLessonKey] = useState<string | undefined>(undefined);
  const [lessonOpen, setLessonOpen] = useState(false);
  const openLesson = useCallback((key?: string) => {
    setLessonKey(key);
    setLessonOpen(true);
  }, []);

  // Push one source's targets to the native bus (no-op below v7).
  const pushSource = useCallback((i: number, s: Source) => {
    ApeDsp.binSet(i, {
      on: s.on,
      type: s.type,
      freq: s.freq,
      levelDb: SRC_LEVEL_DB,
      azDeg: s.azDeg,
      dist: s.dist,
    });
  }, []);
  const pushAll = useCallback(
    (list: Source[]) => list.forEach((s, i) => pushSource(i, s)),
    [pushSource],
  );

  // Generation guard (fix 2026-08-28) — start() awaits the audio-output request
  // and the native binStart(); leaving the lab during that window fired
  // binStop() FIRST, so the bus was left sounding with no UI path back to stop.
  // Same pattern as BassLabScreen/AutotuneLabScreen.
  const genRef = useRef(0);
  // Double-tap ▶ (bug hunt 2026-09-30, FmLab's pattern): a superseded start
  // only stops the bus when nothing newer wants it.
  const wantRef = useRef(false);

  const start = useCallback(async () => {
    if (!binReady) return;
    const gen = ++genRef.current;
    wantRef.current = true;
    const ok = await requestAudioOutput();
    if (!ok || gen !== genRef.current) return;
    setGenError('');
    pushAll(sources);
    try {
      // The fence (startFenced): a mute, a leave, or a stop-all that lands
      // while the native start is in flight wins — this start never sounds on.
      const fenced = await startFenced({
        start: () => ApeDsp.binStart(),
        // A newer ▶ owns the bus; a leave/stop meanwhile silences it.
        stop: (_s, why) => (why === 'superseded' && wantRef.current ? undefined : ApeDsp.binStop()),
        isCurrent: () => gen === genRef.current,
      });
      if (fenced.status !== 'started') return;
      setRunning(true);
      setBusNorm(fenced.value?.busNorm ?? 1);
      noteAudioActivity();
    } catch (e) {
      if (gen === genRef.current) setGenError(AUDIO_UNAVAILABLE_MESSAGE);
    }
  }, [binReady, requestAudioOutput, pushAll, sources]);

  const stop = useCallback(() => {
    genRef.current++;
    wantRef.current = false;
    void ApeDsp.binStop();
    setRunning(false);
  }, []);
  // Shake-to-mute (and the idle/background lock) silences the voices from
  // outside this screen; without this the transport would keep saying it is
  // playing. See useStopWhenSilenced.
  useStopWhenSilenced(running, stop);

  useStopOnClose(stop); // on CLOSE, not blur - keeps playing under other screens (owner 2026-09-29, useStopOnBlur.ts)
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      noteAudioActivity();
      const st = ApeDsp.binStatus();
      if (st) setBusNorm(st.busNorm);
    }, ACTIVITY_MS);
    return () => clearInterval(id);
  }, [running]);

  /** Update source i and (while running) push it live. */
  const updateSource = useCallback(
    (i: number, patch: Partial<Source>) => {
      setSources((prev) => {
        const next = prev.map((s, k) => (k === i ? { ...s, ...patch } : s));
        pushSource(i, next[i]);
        if (running) noteAudioActivity();
        return next;
      });
    },
    [pushSource, running],
  );

  const sel = sources[selected];
  const azSign = sel.azDeg >= 0 ? '+' : '';
  const azWord = azimuthWord(sel.azDeg);
  const typeLabel = TYPES.find((t) => t.v === sel.type)!.label;

  // ── RACK UNIT (APE_LAB_UX_PROPOSAL 2026-08-23) ────────────────────────────
  // The overhead stage + its cue readouts pin on the glass/bezel; AZ and DIST
  // ride the lane (drag-on-glass still works — same updateSource stream); the
  // object and source pickers are group trays of the original chips. The well
  // keeps the headphones advisory, the cue teaching, and the honest audio
  // captions.
  return (
    <LabShell
      labId="binaural"
      title="BINAURAL PANNER LAB"
      subtitle="ITD · ILD · Head Shadow · Localization"
      intro={INTRO}
      exploreCaption="Drag a sound object around the head — angle sets the time/level cues, radius sets distance. Use headphones."
      // Screen Guide (2026-10-31): "this screen, explained" on each tab. A
      // CONCEPT lab — a simplified, synthesized head model on headphones, no
      // microphone and no real-world measurement — so the accuracy chip gives
      // its spot to the ⓘ (accuracy chip rule, owner 2026-10-31).
      guide={binauralScreenGuide}
      accuracy={false}
      // The what's-left screen under the CHECK (every lab ends on one; D41).
      checkEnd={<LabCheckEnd labId="binaural" labTitle="Binaural Panner Lab" onOpen={stop} endGuide={BINAURAL_END_GUIDE} />}
      headerAction={
        <HeaderPlayButton
          playing={running}
          disabled={!binReady}
          onPress={() => (running ? stop() : void start())}
          label={running ? 'Stop' : 'Play the binaural mix'}
        />
      }
      rack={{
        initialParam: 'az',
        onHelp: openLesson,
        stage: {
          size: 'L', // the overhead stage IS the lab — earns the tall glass
          fullScreen: true, // the rack's ⤢ FULL SCREEN (full-screen build 2026-09-30)
          badge: 'SIMPLIFIED BINAURAL — NOT MEASURED HRTF',
          // Phase 3 (owner's decision 3): one plain sentence instead of an all-caps badge.
          modelNote: 'This is a simple model of a head, not measurements of real ears (HRTF).',
          // Phase 2 (S3 silent path): the two cues are numbers on the frame
          // and in THE TWO CUES, so a sound-off learner can follow every move.
          soundOffLine: 'Sound off? The display shows the cues your ears would use: drag an object and watch ITD, how much later the far ear hears it.',
          onGuide: () => openLesson('display'),
          bezel: [
            {
              k: 'OBJ',
              v: `${selected + 1} ${sel.on ? 'ON' : 'OFF'}`,
              tint: SRC_COLORS[selected],
              helpKey: 'objects',
              // First-visit captions (phase 2, S3): what each code means.
              caption: 'which sound',
            },
            { k: 'AZ', v: `${azSign}${sel.azDeg.toFixed(0)}° ${azWord}`, flex: 1.5, helpKey: 'azimuth', caption: 'direction' },
            { k: 'DIST', v: `${sel.dist.toFixed(1)} m`, helpKey: 'distance', caption: 'how far away' },
            { k: 'ITD', v: `${itdUs(sel.azDeg).toFixed(0)} µs`, helpKey: 'display', caption: 'far ear late' },
          ],
          render: (w, h) => (
            // The stage is pinned outside the scroll well — the PanResponder
            // owns the touch outright (no InteractionZone/scroll-lock needed).
            <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
              <Stage
                size={Math.min(w, h)}
                sources={sources}
                selected={selected}
                onSelect={setSelected}
                onMove={(i, azDeg, dist) => updateSource(i, { azDeg, dist })}
              />
            </View>
          ),
        },
        params: [
          {
            kind: 'fader',
            id: 'az',
            label: 'AZ',
            // Linear lane over the full circle, −180°..+180° (0 = front). The
            // fader and the glass drag stream through the same updateSource,
            // so either route retunes the live bus.
            value: (sel.azDeg + 180) / 360,
            onChange: (v) => updateSource(selected, { azDeg: Math.round(v * 360 - 180) }),
            format: () => `${azSign}${sel.azDeg.toFixed(0)}° ${azWord}`,
            formatShort: () => `${azSign}${sel.azDeg.toFixed(0)}°`,
            tint: SRC_COLORS[selected],
            helpKey: 'azimuth',
            // One-degree steps (lab fix round 2026-11-14, report §7 "the AZ
            // fader jumped from +132° to +180°"): the lane spans the whole
            // circle, about a degree per point, and a touch lands the cap
            // where the finger is — so the angles LEARN quotes (+30°, +45°,
            // +150°) were hard to hit. Hold for 15°. Wraps round the back.
            nudges: [
              {
                label: '‹ −1°',
                onPress: () => updateSource(selected, { azDeg: binSnapAz(sel.azDeg - 1) }),
                onLongPress: () => updateSource(selected, { azDeg: binSnapAz(sel.azDeg - 15) }),
                a11y: 'Turn one degree to the left; hold for fifteen degrees',
              },
              {
                label: '+1° ›',
                onPress: () => updateSource(selected, { azDeg: binSnapAz(sel.azDeg + 1) }),
                onLongPress: () => updateSource(selected, { azDeg: binSnapAz(sel.azDeg + 15) }),
                a11y: 'Turn one degree to the right; hold for fifteen degrees',
              },
            ],
          },
          {
            kind: 'fader',
            id: 'dist',
            label: 'DIST',
            value: (sel.dist - MIN_DIST) / (MAX_DIST - MIN_DIST),
            onChange: (v) =>
              updateSource(selected, {
                dist: Math.round((MIN_DIST + v * (MAX_DIST - MIN_DIST)) * 10) / 10,
              }),
            format: () => `${sel.dist.toFixed(1)} m`,
            tint: SRC_COLORS[selected],
            helpKey: 'distance',
          },
          {
            kind: 'group',
            id: 'obj',
            label: 'OBJ',
            valueLabel: `${selected + 1} ${sel.on ? '●' : '○'}`,
            helpKey: 'objects',
            render: () => (
              <View style={{ gap: 10 }}>
                <Text style={styles.sectionHead}>SOUND OBJECTS</Text>
                <View style={styles.chipRow}>
                  {sources.map((s, i) => (
                    <LabChip
                      key={i}
                      label={`${i + 1} ${s.on ? '●' : '○'}`}
                      selected={selected === i}
                      onPress={() => setSelected(i)}
                      onLongPress={() => openLesson('objects')}
                    />
                  ))}
                  <LabChip
                    label={sel.on ? 'ON' : 'OFF'}
                    selected={sel.on}
                    onPress={() => updateSource(selected, { on: !sel.on })}
                    onLongPress={() => openLesson('objects')}
                  />
                </View>
              </View>
            ),
          },
          {
            kind: 'group',
            id: 'src',
            label: 'SRC',
            valueLabel: `${typeLabel}${sel.type === BIN_SRC.sine ? ` ${sel.freq}` : ''}`,
            helpKey: 'source_type',
            render: () => (
              <View style={{ gap: 10 }}>
                <Text style={styles.sectionHead}>SOURCE TYPE</Text>
                <View style={styles.chipRow}>
                  {TYPES.map((t) => (
                    <LabChip
                      key={t.label}
                      label={t.label}
                      selected={sel.type === t.v}
                      onPress={() => updateSource(selected, { type: t.v })}
                      onLongPress={() => openLesson('source_type')}
                    />
                  ))}
                </View>
                {/* Standing tray-blurb pattern (2026-08-31): the lab's key
                    discrimination — tone vs noise localizability — lived only
                    in LEARN prose. NEW COPY — owner review. */}
                <Text style={styles.caption}>
                  {sel.type === BIN_SRC.sine
                    ? sel.freq <= 440
                      ? 'Your ears place a smooth low tone only VAGUELY over headphones — but not because the timing cue is weak. In real hearing, a tone this low bends around the head and leaves almost no shadow, so timing (ITD) does most of the work, and it does it well. This lab’s simplified model still applies its level drop (to −8 dB at the side) at every frequency, so here a low tone carries a level cue too. A steady sine has no sharp starts (onsets) and only one frequency, so it sits to the left or right but seems to stay inside your head, not out in the room.'
                      : 'The head blocks more of a higher tone, so the far ear hears it quieter, and the level difference tells you more about where it is.'
                    : 'Broadband noise feeds BOTH cues at once: timing at the low end, shadow at the top. That makes it the easiest source to place.'}
                </Text>
                {sel.type === BIN_SRC.sine ? (
                  <>
                    <Text style={styles.sectionHead}>TONE FREQUENCY (Hz)</Text>
                    <View style={styles.chipRow}>
                      {TONE_FREQS.map((f) => (
                        <LabChip
                          key={f}
                          label={`${f}`}
                          selected={sel.freq === f}
                          onPress={() => updateSource(selected, { freq: f })}
                          onLongPress={() => openLesson('tone_freq')}
                        />
                      ))}
                    </View>
                  </>
                ) : null}
              </View>
            ),
          },
        ],
      }}
    >
      {!engineReady ? <EngineGate state={gate} /> : null}

      {/* Headphones advisory — non-negotiable visibility, stays at the top of
          the well (the model badge lives on the stage faceplate). */}
      <View style={styles.badgeRow}>
        <Text style={styles.warnBadge}>🎧 HEADPHONES REQUIRED</Text>
      </View>

      {sources.every((src) => !src.on) ? (
        // Every object OFF used to mean PLAY silently mixed silence (fix
        // 2026-08-31). NEW COPY — owner review.
        <Text style={styles.caption}>All three objects are OFF, so PLAY would make no sound. Switch one ON in the OBJ tray.</Text>
      ) : null}
      <View style={{ gap: 6 }}>
        <Text style={styles.sectionHead}>THE TWO CUES</Text>
        {/* BIN-04 (owner 2026-11-15: "build waves 1 thru 3", D62): the cue line names
            the side and the far ear, the same ear the stage dims (BIN-01). */}
        <Text style={styles.caption}>{twoCuesLine(selected + 1, sel.azDeg, itdUs(sel.azDeg), ildDb(sel.azDeg))}</Text>
        {/* BIN-03 (D62): only at the moment the object reaches the front or back line,
            one line says why front and behind get mixed up (it was always shown). */}
        {nearFrontBackLine(sel.azDeg) ? <Text style={styles.caption}>{FRONT_BACK_LINE}</Text> : null}
      </View>

      <View style={{ gap: 6 }}>
        <Text style={styles.sectionHead}>THE MIX LEVEL</Text>
        {/* AUDIO — engine-gated ≥ v7, honest below. PLAY lives in the
            header (▶); the honest level captions stay here. */}
        {engineReady ? (
          binReady ? (
            <>
              <Text style={styles.caption}>
                PLAY (header ▶) mixes all enabled objects to one binaural bus at {SRC_LEVEL_DB}{' '}
                dBFS each · uncalibrated.
                {busNorm < 0.999
                  ? ` Bus norm ${busNorm.toFixed(2)} — the mix would be too loud, so its level is multiplied by this number to turn it down.`
                  : ''}
              </Text>
              {genError ? <Text style={styles.error}>{genError}</Text> : null}
            </>
          ) : (
            <Text style={styles.caption}>
              {/* Learner lines in plain words (lab fix round 2026-11-14,
                  pattern 10): the web says where the mix plays; a store
                  build is never told to "update the app". The build note
                  stays for development clients only (__DEV__). */}
              {Platform.OS === 'web'
                ? 'On the web, the binaural mix can’t play — it plays in the phone app. The stage, the cue numbers and the lessons work fully here.'
                : __DEV__
                  ? 'Binaural audio needs the v7 engine build — this dev client predates it. The stage and lessons are fully functional; install the v7 build to hear the mix.'
                  : 'The binaural mix can’t play on this device. The stage, the cue numbers and the lessons work fully.'}
            </Text>
          )
        ) : null}
      </View>

{/* Retrieval (learning pass 2026-08-31) — NEW COPY, owner review. */}
      <CheckQuestion
        spec={{
          question: 'A studio pan-pot and this binaural panner both "move" a sound. What does the pan-pot NOT do?',
          options: [
            'Change the timing between the channels',
            'Change the level between the speakers',
            'Work on headphones as well as speakers',
          ],
          correctIdx: 0,
          reveal:
            'A pan-pot is level-only. Binaural rendering adds the inter-ear TIME difference and the head-shadow filtering, as real hearing does. On their own these two cues still mostly place a sound inside your head; to sit fully outside it, a sound also needs the outer-ear (HRTF) and room cues.',
          // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
          why: {
            1: 'Changing the level between the speakers is exactly what a pan-pot does.',
            2: 'A pan-pot works on any output, headphones included. THE TWO CUES panel shows what it leaves out.',
          },
          wrongHint: 'THE TWO CUES panel above shows what the pan-pot leaves out.',
        }}
      />
      <CheckQuestion
        spec={{
          question: 'Which source is EASIEST to localize with your eyes closed?',
          options: [
            'Broadband noise',
            'A 250 Hz sine tone',
            'They are all equal',
          ],
          correctIdx: 0,
          reveal:
            'Noise covers the whole spectrum. Its low end carries the timing cue, the head blocks its highs (the head shadow), and its constant small changes give your brain something to time. A smooth low tone still carries a good timing cue, but it has no sharp starts and only one frequency, so over headphones it seems to sit inside your head. A humming subwoofer is hard to find for another reason: at such low frequencies both ears hear almost the same sound, and reflections in the room blur the rest.',
          // A path that works with sound off too (phase 2, S3 "can't listen
          // now"): the reason in words, then the listening test.
          // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
          why: {
            1: 'A steady low tone has no sharp start for your ears to time, so it is hard to place.',
            2: 'Sources differ: some carry far more cues than others. Read the line under SOURCE TYPE in the SRC tray.',
          },
          wrongHint: 'A steady low tone has no sharp start for your ears to time, and little detail up high. With sound on, flip SRC between TONE 250 and PINK while dragging the object.',
        }}
      />

      <GuidedLessonSheet
        visible={lessonOpen}
        lesson={getLabLesson('binaural')}
        controlKey={lessonKey}
        onClose={() => setLessonOpen(false)}
      />
    </LabShell>
  );
}

/** An azimuth in whole degrees, wrapped to −179…+180 (the AZ lane's step). */
function binSnapAz(az: number): number {
  let a = Math.round(az);
  while (a > 180) a -= 360;
  while (a <= -180) a += 360;
  return a;
}

// ── Display mirrors of the native model (Woodworth ITD + sin-θ ILD) ──────────
function foldTheta(azDeg: number): number {
  const a = Math.abs(azDeg);
  const front = a > 90 ? 180 - a : a;
  return (front * Math.PI) / 180;
}
function itdUs(azDeg: number): number {
  const th = foldTheta(azDeg);
  return (0.0875 / 343) * (th + Math.sin(th)) * 1e6;
}
function ildDb(azDeg: number): number {
  return 8 * Math.sin(foldTheta(azDeg));
}
function azimuthWord(az: number): string {
  const a = ((az % 360) + 360) % 360;
  if (a < 25 || a > 335) return 'front';
  if (a < 65) return 'front-right';
  if (a < 115) return 'right';
  if (a < 155) return 'rear-right';
  if (a < 205) return 'behind';
  if (a < 245) return 'rear-left';
  if (a < 295) return 'left';
  return 'front-left';
}

// ─────────────────────────────────────────────────────────────────────────────

/** The stage's logical square — the 'L' glass's inner height on a phone, so
 *  the glass picture is the one the lab always had (scale ≈ 1 there). FULL
 *  SCREEN (2026-09-30, D35 "everything zooms"): the Svg paints this fixed
 *  viewBox into whatever square it is given, so the rings, head, sources,
 *  labels and strokes all grow with the step. The stage is a SQUARE inside a
 *  wide glass, so the rack's width-based text scale is not its growth — the
 *  viewBox is. */
const STAGE_U = 248;
/** Label size in logical units: never under 9.5 pt rendered, even where a
 *  short phone's 'M' glass paints the square smaller than STAGE_U. */
const stageFont = (pt: number, s: number) => pt / Math.min(1, s);

/** The overhead stage: head at center (nose UP = 0° azimuth, +90° right),
 *  distance rings at 1/2/3/4 m, sources draggable. One PanResponder; the grab
 *  picks the nearest source, moves stream angle+radius. Sized by the rack
 *  glass (square of the smaller glass dimension) — pinned, so no scroll-lock
 *  wiring remains. Geometry is in STAGE_U logical units; a touch arrives in
 *  pixels and is divided by the paint scale. */
function Stage({
  size,
  sources,
  selected,
  onSelect,
  onMove,
}: {
  size: number;
  sources: Source[];
  selected: number;
  onSelect: (i: number) => void;
  onMove: (i: number, azDeg: number, dist: number) => void;
}) {
  const s = size / STAGE_U; // paint scale: px per logical unit
  const c = STAGE_U / 2;
  const rMax = c - 16; // radius of the 4 m ring
  const fs = stageFont(10.5, s);
  // True scale (art grading 2026-10-16: the head was drawn ~1.3 m wide on
  // the 4 m rings, so a 1.5 m source looked almost touching): units per metre.
  const uPerM = rMax / MAX_DIST;
  // Tell FULL SCREEN the drawing is square, so its canvas at every zoom is
  // the stage's own shape (no blank margin to pan across). A no-op on the glass.
  const report = useContext(StageAspectReport);
  useEffect(() => {
    report?.aspect(1, 0);
  }, [report]);

  const toXY = useCallback(
    (s: Source) => {
      const r = (s.dist / MAX_DIST) * rMax;
      const a = (s.azDeg * Math.PI) / 180;
      return { x: c + r * Math.sin(a), y: c - r * Math.cos(a) };
    },
    [c, rMax],
  );
  // The head icon's size (true scale, floored so it stays findable).
  const headU = Math.max(14, 0.38 * uPerM);
  // BIN-01: the selected object's far ear (dimmed, "late"); null on the front–back line.
  const far = farEarMark(sources[selected]?.azDeg ?? 0);
  const fsLate = stageFont(9.5, s);
  // BIN-05: positions, ring radii (wider when stacked) and the body order (selected last).
  const pts = sources.map(toXY);
  const rings = stageRingRadii(pts, selected);
  const order = sources.map((_, i) => i).filter((i) => i !== selected).concat(selected);

  // Refs so the PanResponder (created once) always sees current state.
  const stateRef = useRef({ sources, toXY, onSelect, onMove, c, rMax, s });
  stateRef.current = { sources, toXY, onSelect, onMove, c, rMax, s };
  const dragIdx = useRef(-1);
  const dragBase = useRef({ x: 0, y: 0 }); // finger pos at grab (logical) — anchored-drag base

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: (e) => {
        const st = stateRef.current;
        // Pixels → logical units (the Svg paints STAGE_U into `size`).
        const x = e.nativeEvent.locationX / st.s;
        const y = e.nativeEvent.locationY / st.s;
        let best = -1;
        let bestD = 40; // grab radius (logical units ≈ px on the glass)
        st.sources.forEach((s, i) => {
          const p = st.toXY(s);
          const d = Math.hypot(p.x - x, p.y - y);
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        });
        if (best >= 0) {
          dragIdx.current = best;
          dragBase.current = { x, y }; // this fires at touch start (dx=0)
          st.onSelect(best);
          return true;
        }
        return false;
      },
      onPanResponderMove: (_e, g) => {
        const st = stateRef.current;
        const i = dragIdx.current;
        if (i < 0) return;
        // Anchored delta (owner 2026-08-23): base + gestureState reproduces the
        // true finger position without re-basing, so dragging past the pad bounds
        // no longer teleports the source to the far side.
        const x = dragBase.current.x + g.dx / st.s;
        const y = dragBase.current.y + g.dy / st.s;
        const dx = x - st.c;
        const dy = y - st.c;
        let az = (Math.atan2(dx, -dy) * 180) / Math.PI; // 0 = up (front)
        if (az > 180) az -= 360;
        const r = Math.hypot(dx, dy);
        const dist = Math.max(MIN_DIST, Math.min(MAX_DIST, (r / st.rMax) * MAX_DIST));
        // Whole degrees and tenths of a metre, the same steps as the AZ and
        // DIST faders (lab fix round 2026-11-14, report §7 "259 µs shown vs
        // LEARN's 261"): the drag used to keep the raw angle, so the bezel
        // printed "+30°" (rounded) while ITD was worked out from 29.6°.
        st.onMove(i, binSnapAz(az), Math.round(dist * 10) / 10);
      },
      onPanResponderRelease: () => {
        dragIdx.current = -1;
      },
      onPanResponderTerminate: () => {
        dragIdx.current = -1;
      },
      onPanResponderTerminationRequest: () => false,
    }),
  ).current;

  return (
    <View {...pan.panHandlers}>
      {/* Android gesture nav: a drag that starts at the screen edge must not
          start the system back gesture (modules/ape-gesture-exclusion; the
          stage band, so lane 48 + 140 stays inside the 200 dp per-edge cap).
          Renders nothing on iOS, web and builds without the module. */}
      <GestureExclusionZone maxHeightDp={STAGE_BAND_DP} />
      <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={size} height={size} viewBox={`0 0 ${STAGE_U} ${STAGE_U}`}>
        {/* Distance rings (1..4 m). */}
        {[1, 2, 3, 4].map((m) => (
          <Circle
            key={m}
            cx={c}
            cy={c}
            r={(m / MAX_DIST) * rMax}
            stroke="#26262c"
            strokeWidth={1}
            fill="none"
          />
        ))}
        <SvgText x={c + 4} y={c - rMax + 12} fill="#4a4a52" fontSize={fs} fontFamily={fonts.oswaldMedium}>
          4 m
        </SvgText>
        {/* Front axis + FRONT/BEHIND labels. */}
        <Line x1={c} y1={c - rMax} x2={c} y2={c + rMax} stroke="#1e1e24" strokeWidth={1} />
        <SvgText x={c} y={12} fill={colors.textSub} fontSize={fs} textAnchor="middle" fontFamily={fonts.oswaldMedium}>
          FRONT 0°
        </SvgText>
        <SvgText x={c} y={STAGE_U - 4} fill={colors.textSub} fontSize={fs} textAnchor="middle" fontFamily={fonts.oswaldMedium}>
          BEHIND ±180°
        </SvgText>
        {/* Just inside the 4 m ring (clash sweep 2026-10-10: at the stage's
            right edge the ring ran through the label); the house font. */}
        <SvgText x={c + rMax - 4} y={c + 4} fill={colors.textSub} fontSize={fs} textAnchor="end" fontFamily={fonts.oswaldMedium}>
          +90°
        </SvgText>
        <SvgText x={c - rMax + 4} y={c + 4} fill={colors.textSub} fontSize={fs} textAnchor="start" fontFamily={fonts.oswaldMedium}>
          −90°
        </SvgText>
        {/* The listener's head — the owner's ABOVE head icon, turned to face
            FRONT 0° (up the screen); head fix 2026-10-08. At TRUE scale on the
            rings: the icon box is 0.38 m (a ≈ 0.2 m head), floored at 14 units
            so it stays findable (≈ 1.4× life at the floor). */}
        <HeadIconSvg view="above" x={c} y={c} size={headU} rotation={Math.PI} plate minStroke={1.2} />
        {/* BIN-01 (owner 2026-11-15: "build waves 1 thru 3", D62): the ears, L and
            R beside the head. The selected object's FAR ear is dimmed and marked
            "late", and the mark swaps sides as the object crosses the middle; on
            the front–back line both ears read alike. */}
        {(['L', 'R'] as const).map((ear) => {
          const isFar = far === ear;
          const x = ear === 'L' ? c - headU / 2 - 4 : c + headU / 2 + 4;
          return (
            <G key={ear}>
              <SvgText x={x} y={c + fs * 0.36} fill={isFar ? '#5a5e6a' : colors.textPrimary} fontSize={fs} textAnchor={ear === 'L' ? 'end' : 'start'} fontFamily={fonts.oswaldSemiBold}>
                {ear}
              </SvgText>
              {isFar ? (
                <SvgText x={x} y={c + fs * 0.36 + fsLate} fill="#5a5e6a" fontSize={fsLate} textAnchor={ear === 'L' ? 'end' : 'start'} fontFamily={fonts.oswaldMedium}>
                  late
                </SvgText>
              ) : null}
            </G>
          );
        })}
        {/* Sources: a small loudspeaker seen from above (0.44 m wide), its
            grille turned to the listener, in the source's colour — the colour
            also rings it so each one is findable and matches its chip.
            BIN-05 (D62): the bodies are drawn first (the selected one last) and
            every ring on top of them, wider for an object stacked on another,
            so one dragged onto another never vanishes. */}
        {order.map((i) => {
          const s = sources[i];
          const p = pts[i];
          const ang = (Math.atan2(c - p.y, c - p.x) * 180) / Math.PI; // toward the head
          const W = 12;
          const D = 9;
          const col = SRC_COLORS[i];
          return (
            <G key={i} opacity={s.on ? 1 : 0.5}>
              <Circle cx={p.x} cy={p.y} r={i === selected ? 12 : 10} fill={col} fillOpacity={s.on ? 0.16 : 0} />
              <G transform={`translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${ang.toFixed(1)})`}>
                <Rect x={-D / 2} y={-W / 2} width={D} height={W} rx={1.2} fill="#3a3d46" stroke="#8a8e9a" strokeWidth={0.8} />
                <Rect x={D / 2 - 1.8} y={-W / 2 + 0.6} width={1.8} height={W - 1.2} rx={0.6} fill={s.on ? col : '#5a5e6a'} />
              </G>
            </G>
          );
        })}
        {sources.map((s, i) => (
          <Circle key={`ring${i}`} cx={pts[i].x} cy={pts[i].y} r={rings[i]} stroke={SRC_COLORS[i]} strokeWidth={i === selected ? 2 : 1.2} strokeOpacity={s.on ? 1 : 0.5} fill="none" />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sectionHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 1.5, color: colors.amber },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
  error: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: '#ff6b5e' },
  warnBadge: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 10.5,
    letterSpacing: 1,
    color: '#ffc64d',
    borderWidth: 1,
    borderColor: 'rgba(255,198,77,.5)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
});
