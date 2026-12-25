/**
 * FoundationsCourseScreen — "Foundations of Sound · Understanding What You're
 * Hearing" (owner 2026-07-26). The FIRST module inside the Ear Training &
 * Audio Lab: a stepped teaching progression (NOT the Learn/Explore lab shell)
 * that builds the mental model every other lesson stands on.
 *
 * RACK UNIT (APE_LAB_UX_PROPOSAL 2026-08-23, owner-approved): each module now
 * renders the RackUnit frame — the layout law *reading may scroll; operating
 * may not*. The module's viz PINS on the stage (height-parametric; fixed-
 * height composites scale-to-fit); its live numbers read on the bezel; its
 * sliders ride the dock lane, its chips live in sticky trays, and PLAY is a
 * dock key with an LED. Prose, captions, CheckQuestion and BACK/NEXT scroll in
 * the well. The stage badge pins each display's honesty CLASS; the full
 * verbatim disclosure (ConceptBadge / AnalyticBadge) leads the well.
 *
 * SHAPE (owner decisions): hybrid course — linear steps with progress dots,
 * NEXT/BACK, tap-to-jump (freely open: nothing gated, nothing graded, no
 * backend) + a persistent door to the free Playground. The answer→reveal
 * CheckQuestion primitive is designed into the shell from day one. Step
 * position persists device-locally (ape:fosStep) so students resume where
 * they left off.
 *
 * SCOPE (owner 2026-07-29): the FULL course — Modules 1–13 each with a
 * bespoke interactive visual + check, and Module 14 = the graduation step
 * whose interactive IS the existing Playground screen.
 *
 * VISUALS: Skia (native — clients built before the Skia dependency render the
 * honest VizUnavailableCard ON THE STAGE; text + audio still work, §1.7).
 * Animated panels are the slowed CONCEPTUAL model; static panels are ANALYTIC
 * drawings of the exact math — every panel badges which it is.
 *
 * AUDIO: one shared voice owned by the shell (house idiom: audio-output gate →
 * genSet/genStart → keepalive → stop on step change/blur/unmount). Sine
 * everywhere; Modules 11–12 use the REAL v3+ additive engine (12-harmonic
 * synthesis) and Module 10 the REAL v5+ stereo dual-oscillator — engine builds
 * below those versions get the honest "needs the newer dev build" note, never
 * a fabricated stand-in. Speaker-guarded per frequency (native route-aware
 * HPF on v4+). Engine-absent clients read and watch everything — only the
 * PLAY keys gate out.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useIsFocused, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ApeDsp, AUDIO_UNAVAILABLE_MESSAGE, GEN_MODES } from '../../../../modules/ape-dsp';
import { GlassButton } from '../../../components/GlassButton';
import { useAudioOutputGate } from '../../../features/audio/AudioOutputGate';
import { useEntitlement } from '../../../features/commercial/EntitlementProvider';
import { noteAudioActivity } from '../../../features/audio/audioOutputStore';
import { startFenced } from '../../../features/audio/startFenced';
import { noteLabSoundStopped } from '../../../features/audio/labOutputOwner';
import { guardAdditiveForEngine, guardToneLevelForEngine } from '../../../features/audio/speakerSafety';
import { playWithHearingWarning } from '../../../features/audio/levelHearingWarning';
import { EngineGate } from '../../tools/EngineGate';
import type { EngineState } from '../../../features/tools/engine/useDspEngine';
import { levelColor } from '../../../features/tools/levelColor';
import { colors, fonts } from '../../../theme/tokens';
// Screen Guide (owner 2026-10-31): the header ⓘ "this screen, explained".
// Foundations is a CONCEPT lab (slowed models + drawings from the math, no
// real-world measurement on any module), so the accuracy chip is gone and the
// ⓘ takes its header spot.
import { ScreenGuideHost } from '../../../features/lab/screenGuide';
import { FOUNDATIONS_END_GUIDE, FOUNDATIONS_M7_COVER_GUIDE, FOUNDATIONS_SCREEN_GUIDES, type FoundationsStepKey } from './foundationsScreenGuides';
import type { RootStackParamList } from '../../../navigation/types';
import { GuidedLessonSheet, getLabLesson } from '../../../features/lab/guidedLessons';
import { markLabUnit, registerLabUnits, useLabClearedUnits, useLabCompletionUnreadable } from '../../../features/lab/labCompletion';
import { createLocalStore } from '../../../features/storage/localStore';
import { LabEndScreen } from '../kit/LabEndScreen';
import { goalCounts, moduleGoalDetail } from './endRows';
import { CheckCreditScope } from './CheckCredit';
import { GuestStartReminder } from '../../../features/lab/GuestStartReminder';
import { LabHeader, LabNavBar, LabNavProvider, useLabNav } from '../kit/LabNavBar';
import { FOUNDATIONS_LAB_KEY, FOUNDATIONS_STEP_COUNT, FOUNDATIONS_UNITS } from './units';
import { captionedRack } from './captionedRack';
import { FOUNDATIONS_CAPTIONS } from './bezelCaptions';

/** Every module's rack: first-visit bezel captions, and the sound-off line where
 *  the module has PLAY (lab fix round 2026-11-14, phase 2). */
const RackUnit = captionedRack(FOUNDATIONS_CAPTIONS, { soundOffWhenPlayable: true, modelNotes: true, drawingPlaceholder: true });
import type { BezelItem, DockParam } from '../rack/rackTypes';
import { StageTextScale, useStageTextScale } from '../rack/stageAspect';
import { CheckQuestion, ConceptBadge, LevelMeterBar, PlainModelNote, TracerCaption, VizUnavailableCard, type CheckSpec } from './bits';
import { requireViz, type VizModule } from './skiaGate';
import { START_LEVEL_01 } from '../../../features/audio/startLevel';
import { useStopOnAudioMute } from '../../../features/audio/useStopOnAudioMute';
import { useStopWhenSilenced } from '../../../features/audio/useStopWhenSilenced';
import { useStopOnClose } from '../../../features/audio/useStopOnBlur';
import { safeGoBack } from '../../../lib/safeGoBack';
import { PLAIN_TERMS } from '../../../features/lab/plainTerms';
import { motionHzFor } from './motionHz';

/** The shared plain dB line (plainTerms.ts, D62 guardrail 3), said once before
 *  Module 9's readouts use dB (FO-03, owner 2026-11-15, "build waves 1 thru 3"). */
const DB_LINE = `SEND and HEARD count in ${PLAIN_TERMS.db.term}: ${PLAIN_TERMS.db.sentence.charAt(0).toLowerCase()}${PLAIN_TERMS.db.sentence.slice(1)}`;
/** "+2.00 octaves" / "+1.00 octave": the word, never "8ve" (FO-03). */
const octWord = (n: number) => (Math.abs(n - 1) < 0.005 ? 'octave' : 'octaves');

const STEP_KEY = 'ape:fosStep';
/** The resume point, on the shared safe store (pattern catalog 2026-10-02,
 *  wave 2): a read that THREW restores nothing and nothing is written over
 *  the stored place until a read succeeds (a step chosen meanwhile is written
 *  then); a read in flight across the account wipe lands nowhere. Stored as
 *  the bare number, as before. */
const stepStore = createLocalStore<number | null>({
  key: STEP_KEY,
  empty: () => null,
  parse: (p) => (typeof p === 'number' && Number.isInteger(p) && p >= 0 ? p : null),
  serialize: (n) => (n == null ? null : String(n)),
});
const ACTIVITY_MS = 500;

/** Slowed visual rate for a given audio frequency — the conceptual model's
 *  speed. Proportional (higher pitch animates faster) but ALWAYS slowed. */
/**
 * Orbit laps per second for Module 5's rate comparator — PROPORTIONAL to
 * frequency, unlike `visHzFor` below.
 *
 * Owner 2026-09-13, on the Pixel: "it should spin at a good clip when set to
 * 700Hz. it still looks pretty slow." It was, but the deeper problem was that
 * the log mapping MISREPRESENTED THE RATIO, which is the one thing this module
 * exists to teach. On `visHzFor`, 700 Hz against the 110 Hz reference ran at
 * 1.22 vs 0.45 rev/s — 2.7x, for a frequency that is really 6.36x. The prose
 * says "B simply completes its cycles more often"; the picture was quietly
 * disagreeing with it.
 *
 * Worse, `visHzFor` CLAMPS at 110 Hz, so once the lane floor dropped to 100 the
 * two dials would have spun at identical rates while the bezel read 100 vs 110 —
 * two sources shown as equal that are not.
 *
 * Proportional fixes all three: 6.36x reads as 6.36x, nothing clamps, and the
 * top of the lane genuinely flies. 0.005 rev/s per Hz puts 100 Hz at one lap
 * every 2 s (countable, which the badge asks for) and 700 Hz at 3.5 rev/s.
 * BOTH sides use this — a comparator whose two dials used different mappings
 * would be worse than one that is merely slow.
 */
const ORBIT_REV_PER_HZ = 0.005;
export function orbitHzFor(freqHz: number): number {
  return Math.max(0.1, freqHz * ORBIT_REV_PER_HZ);
}

export function visHzFor(freqHz: number): number {
  const lo = 110;
  const hi = 1760;
  const f = Math.max(lo, Math.min(hi, freqHz));
  return 0.45 + 1.15 * (Math.log(f / lo) / Math.log(hi / lo));
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared tone controller (the shell owns ONE sine voice)

/** Exported for the free Start Here beginner lab (2026-09-29), which reuses
 *  this exact voice — same gate, same guards, same stop-on-close. */
export type ToneApi = {
  engineReady: boolean;
  /** engineVersion ≥ 3 — the 12-harmonic additive voice exists. */
  additiveReady: boolean;
  /** engineVersion ≥ 5 — the hard-panned stereo dual-oscillator exists. */
  stereoReady: boolean;
  playing: boolean;
  /** A start the engine refused, in the learner's words ('' when none). */
  error: string;
  /** ⚠️ The current frequency/level are deliberately NOT on this API and NOT in
   *  React state — see `set` below. Nothing renders them (the bezel's TONE cell
   *  reads `playing` only); putting them in state made every touch-move of a
   *  fader re-render this whole screen. They live in refs, which is what the
   *  engine reads. Add them back only WITH a consumer, and coalesce to a frame. */
  play: (freqHz: number, levelDb: number) => void;
  set: (p: { freqHz?: number; levelDb?: number }) => void;
  /** REAL additive synthesis (M11–12): amps are 12 relative 0..1 harmonic
   *  weights of f0; phases all 0. No-op below engine v3 (callers gate). */
  playAdditive: (f0: number, amps12: number[], levelDb: number) => void;
  /** Retune/reshape the additive voice while sounding (phase-continuous). */
  setAdditiveLive: (f0: number, amps12: number[]) => void;
  /** REAL stereo dual sine (M10): L = sine(fL), R = sine(fR), hard-panned.
   *  No-op below engine v5 (callers gate). */
  playStereo: (fL: number, fR: number, levelDb: number) => void;
  stop: () => void;
};

/** Flat 25-number additive payload [f0, a1..a12, p1..p12] (phases 0). */
function additivePayloadOf(f0: number, amps: number[]): number[] {
  const a: number[] = [];
  for (let i = 0; i < 12; i++) a.push(Math.max(0, Math.min(1, amps[i] ?? 0)));
  return [f0, ...a, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
}

export function useCourseTone(engineReady: boolean): ToneApi {
  const { requestAudioOutput } = useAudioOutputGate();
  const [playing, setPlaying] = useState(false);
  // Backgrounding, shake-to-mute and the idle auto-mute all call
  // panicMuteAudio(), which stops the generator underneath this screen.
  // Without this the transport stays lit over silence.
  useStopOnAudioMute(setPlaying);
  /** A start the engine refused is SAID (hunt 9, 2026-10-03 — the hunt-7
   *  Cymatics rule): the transport just stayed off without a word. */
  const [error, setError] = useState('');
  const genRef = useRef(0);
  // The generation of the last stop() (bug pass 2 2026-09-30). A start that
  // finds itself superseded used to genStop() unconditionally — but when the
  // newer thing is another PLAY (a double-tap, or a second chip tapped while
  // the first start was in flight), that stop landed AFTER the newer
  // genStart: silence under a lit transport. Only a stop() (or a closed gate)
  // since this start may silence the generator; a newer play owns it.
  // Bug pass 3: and only when that stop() is still the LATEST thing — ▶ ■ ▶
  // mashed inside one native start had the first start's genStop land after
  // the third's genStart (`stopGen > gen` was true): silence under a lit ■.
  const stopGenRef = useRef(0);
  const freqRef = useRef(220);
  const levelRef = useRef(-24);

  const play = useCallback(
    (f: number, db: number) => {
      if (!engineReady) return;
      freqRef.current = f;
      levelRef.current = db;
      const gen = ++genRef.current;
      void (async () => {
        const ok = await requestAudioOutput();
        if (!ok || gen !== genRef.current) return;
        setError('');
        ApeDsp.genSet({
          mode: GEN_MODES.sine,
          frequency: freqRef.current,
          levelDb: guardToneLevelForEngine(levelRef.current, freqRef.current),
        });
        try {
          // The fence (startFenced): a mute, a stop, or a stop-all that lands
          // while the native start is in flight wins — it never sounds on.
          const fenced = await startFenced({
            start: () => ApeDsp.genStart(),
            // Superseded: stop only while a stop() is still the latest act
            // (stopGenRef) — a newer ▶ owns the generator.
            stop: (_s, why) => (why === 'superseded' && stopGenRef.current !== genRef.current ? undefined : ApeDsp.genStop()),
            isCurrent: () => gen === genRef.current,
          });
          if (fenced.status !== 'started') return;
          setPlaying(true);
          noteAudioActivity();
        } catch {
          if (gen === genRef.current) setError(AUDIO_UNAVAILABLE_MESSAGE);
        }
      })();
    },
    [engineReady, requestAudioOutput],
  );

  /**
   * ⚠️ THIS IS A HOT PATH — it runs on EVERY touch-move of a fader (up to the
   * display's touch rate, 120 Hz on the owner's Pixel), so it must do the
   * engine write and NOTHING else.
   *
   * Owner 2026-09-13: "I hear like a crackle when I move the strength slider in
   * module 3." It used to do three more things per event, all of them waste:
   *
   *  • `setFreq(...)` and `setLevelDb(...)` — two React state writes. This hook
   *    is called at the SCREEN ROOT, so each one re-rendered the entire course
   *    shell, dock, bezel and both Skia stages. Three full render passes per
   *    touch event instead of one, and nothing anywhere read either value: the
   *    bezel's TONE cell reads `playing`. Dead state, paid for at 120 Hz.
   *  • `noteAudioActivity()` — clearTimeout + setTimeout on the 20-minute idle
   *    timer, every event. Redundant on its face: the effect below already runs
   *    it on an interval for the whole time a tone is sounding.
   *
   * The engine itself was never the problem — the generator core slope-limits
   * gain changes (kRampSec, "level changes glide instead of stepping"), so a
   * moving fader does not step the waveform. Starving the JS thread while Oboe
   * is streaming is the plausible mechanism, and this removes the starvation.
   *
   * Callers call this UNCONDITIONALLY — never gated on `tone.playing` (bug
   * hunt 2026-09-29). `playing` only flips after genStart() resolves, so a
   * chip or fader moved between PLAY and that moment was dropped and the tone
   * started at the old pitch/level. Safe while idle: it writes two refs (which
   * play() reads after its await) and a genSet() the stopped generator just
   * stores (ApeDsp.genSet is null-guarded and version-gated).
   */
  const set = useCallback((p: { freqHz?: number; levelDb?: number }) => {
    if (p.freqHz != null) freqRef.current = p.freqHz;
    if (p.levelDb != null) levelRef.current = p.levelDb;
    // Retune in place while sounding (phase-continuous; guard re-applied).
    ApeDsp.genSet({
      frequency: freqRef.current,
      levelDb: guardToneLevelForEngine(levelRef.current, freqRef.current),
    });
  }, []);

  // ── Additive voice (M11–12) — REAL v3+ 12-harmonic synthesis. ─────────────
  const playAdditive = useCallback(
    (f0: number, amps12: number[], db: number) => {
      if (!engineReady || ApeDsp.engineVersion() < 3) return;
      freqRef.current = f0;
      levelRef.current = db;
      const gen = ++genRef.current;
      void (async () => {
        const ok = await requestAudioOutput();
        if (!ok || gen !== genRef.current) return;
        setError('');
        // guardAdditiveForEngine: JS per-harmonic HPF below v4; raw on ≥4
        // (the native route-aware HPF owns speaker safety there).
        ApeDsp.genSet({
          mode: GEN_MODES.additive,
          additive: guardAdditiveForEngine(additivePayloadOf(f0, amps12)),
          levelDb: db,
        });
        try {
          // The fence (startFenced): a mute, a stop, or a stop-all that lands
          // while the native start is in flight wins — it never sounds on.
          const fenced = await startFenced({
            start: () => ApeDsp.genStart(),
            // Superseded: stop only while a stop() is still the latest act
            // (stopGenRef) — a newer ▶ owns the generator.
            stop: (_s, why) => (why === 'superseded' && stopGenRef.current !== genRef.current ? undefined : ApeDsp.genStop()),
            isCurrent: () => gen === genRef.current,
          });
          if (fenced.status !== 'started') return;
          setPlaying(true);
          noteAudioActivity();
        } catch {
          if (gen === genRef.current) setError(AUDIO_UNAVAILABLE_MESSAGE);
        }
      })();
    },
    [engineReady, requestAudioOutput],
  );

  const setAdditiveLive = useCallback((f0: number, amps12: number[]) => {
    // Reshape in place while sounding (the additive core is phase-continuous).
    ApeDsp.genSet({ additive: guardAdditiveForEngine(additivePayloadOf(f0, amps12)) });
    noteAudioActivity();
  }, []);

  // ── Stereo dual sine (M10) — REAL v5+ hard-panned L/R oscillators. ────────
  const stereoRef = useRef(false);
  const playStereo = useCallback(
    (fL: number, fR: number, db: number) => {
      if (!engineReady || ApeDsp.engineVersion() < 5) return;
      freqRef.current = fL;
      levelRef.current = db;
      const gen = ++genRef.current;
      void (async () => {
        const ok = await requestAudioOutput();
        if (!ok || gen !== genRef.current) return;
        setError('');
        // v5 ⇒ the native route-aware HPF (v4+) exists — no JS level guard.
        ApeDsp.genSet({ mode: GEN_MODES.sine, frequency: fL, levelDb: db, stereo: { on: true, fL, fR } });
        stereoRef.current = true;
        try {
          // The fence (startFenced): a mute, a stop, or a stop-all that lands
          // while the native start is in flight wins — it never sounds on.
          const fenced = await startFenced({
            start: () => ApeDsp.genStart(),
            // Superseded: stop only while a stop() is still the latest act
            // (stopGenRef) — a newer ▶ owns the generator.
            stop: (_s, why) => (why === 'superseded' && stopGenRef.current !== genRef.current ? undefined : ApeDsp.genStop()),
            isCurrent: () => gen === genRef.current,
          });
          if (fenced.status !== 'started') return;
          setPlaying(true);
          noteAudioActivity();
        } catch {
          if (gen === genRef.current) setError(AUDIO_UNAVAILABLE_MESSAGE);
        }
      })();
    },
    [engineReady, requestAudioOutput],
  );

  const stop = useCallback(() => {
    stopGenRef.current = ++genRef.current;
    if (stereoRef.current) {
      // Harmonograph idiom: the stereo split is GLOBAL engine state — clear it
      // on stop so mono tools never inherit a hard-panned pair.
      ApeDsp.genSet({ stereo: { on: false, fL: 440, fR: 440 } });
      stereoRef.current = false;
    }
    noteLabSoundStopped(); // a headphone restart waiting on the route never undoes this ■
    void ApeDsp.genStop();
    setPlaying(false);
  }, []);
  // Shake-to-mute (and the idle/background lock) silences the voices from
  // outside this screen; without this the transport would keep saying it is
  // playing. See useStopWhenSilenced.
  useStopWhenSilenced(playing, stop);

  useStopOnClose(stop); // on CLOSE, not blur - keeps playing under other screens (owner 2026-09-29, useStopOnBlur.ts)
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(noteAudioActivity, ACTIVITY_MS);
    return () => clearInterval(id);
  }, [playing]);

  const additiveReady = engineReady && ApeDsp.engineVersion() >= 3;
  const stereoReady = engineReady && ApeDsp.engineVersion() >= 5;

  return {
    engineReady,
    additiveReady,
    stereoReady,
    playing,
    error,
    play,
    set,
    playAdditive,
    setAdditiveLive,
    playStereo,
    stop,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Rack plumbing shared by every module

type ToolRoute = 'SplMeter' | 'FrequencyCounter' | 'Rta' | 'SpectrogramLive' | 'WaveformLive' | 'Rt60Live' | 'SignalGen';

type RackProps = {
  viz: VizModule | null;
  tone: ToneApi;
  focused: boolean;
  help: (key: string) => void;
  /** Screen-composed reading column ABOVE the module's own captions:
   *  engine gate + tag + title + collapsible paragraphs. */
  wellTop: ReactNode;
  /** M7 predict-first (learning pass 2026-08-31): the prediction lives on the
   *  SCREEN, not in the rack, because the screen-composed prose and check for
   *  M7 contain the answer ("left = earlier, right = later" / "Time, in
   *  seconds") and must not render while the cover is still asking. */
  m7Predicted?: null | 'time' | 'space';
  onM7Predict?: (v: 'time' | 'space') => void;
  /** Screen-composed reading column BELOW: CheckQuestion + BACK/NEXT. */
  wellBottom: ReactNode;
  onTool: (r: ToolRoute) => void;
};

/** Honest stage fallback for pre-Skia clients (§1.7) — the card pins where
 *  the animated model would be; text and audio below keep working. */
function StageFallback({ w }: { w: number }) {
  return (
    <View style={{ width: w, flex: 1, justifyContent: 'center', padding: 10 }}>
      <VizUnavailableCard />
    </View>
  );
}

/** Scale-to-fit wrapper for the fixed-height COMPOSITE vizzes (ThreeWindow,
 *  DualDomain, HarmonicStacker) whose internal layout can't take a height
 *  prop. Legibility pass 2026-09-25: the composite now takes a VECTOR scale
 *  `k` (its Skia paths are scaled, not its raster — crisp at every zoom) and
 *  the box publishes StageTextScale = max(1, k), so its overlay labels never
 *  render under 9 pt on the glass and grow with the picture in FULL SCREEN.
 *  k = the largest scale at which the natural height fits the box and the
 *  layout stays at least FIT_REF_W wide (the phone-glass design width). */
function FitStage({ w, h, natural, children }: { w: number; h: number; natural: number; children: (vw: number, k: number) => ReactNode }) {
  const pad = 8;
  const k = Math.max(0.05, Math.min((h - pad) / natural, (w - pad) / FIT_REF_W));
  const vw = Math.max(1, w - pad);
  return (
    <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <StageTextScale.Provider value={Math.max(1, k)}>
        <View style={{ width: vw }}>{children(vw, k)}</View>
      </StageTextScale.Provider>
    </View>
  );
}
const FIT_REF_W = 320; // the narrowest layout the composites were designed at
const THREE_WINDOW_NATURAL = 240; // label+cone row (133) + gap + label + gap + graph (84)
const DUAL_DOMAIN_NATURAL = 262; // 2 labels + 2×100 panels + 26 cable strip + gaps
const SCOPE_ONLY_NATURAL = 120; // M7 before the room is shown: 1 label + the 100 scope panel + gap
const M7_STEPS_H = 26; // the 1 · FREEZE / 2 · DRAG THE PROBE row on M7's display
const M7_ROOM_KEY_H = 34; // room under the SAME WAVE, IN THE ROOM › key
const HSTACK_NATURAL = 282; // 4 + 6×30 rows + 12 gap + 86 sum

/** Shared TONE bezel cell — the voice state, printed on every audio module. */
function toneCell(tone: ToneApi): BezelItem {
  // Sound off (phase 2, S3 BezelItem.silent): the cell says so instead of a
  // bare dash that looked broken (G1 module 1).
  return { k: 'TONE', v: tone.playing ? 'LIVE' : '—', tint: tone.playing ? undefined : '#7a7f8a', silent: { v: 'OFF' } };
}

/** Shared PLAY dock key (kind:'toggle', LED = sounding) — the course's inline
 *  transport idiom moved to the dock. Callers gate on engine readiness.
 *
 *  `drivesLevel` marks the modules whose fader moves OUTPUT LEVEL (M3 STRENGTH,
 *  M4 AMPLITUDE, M9 LEVEL) — owner 2026-09-13: those, and only those, warn about
 *  hearing before the first tone of the run. The frequency modules do not: the
 *  user cannot make them louder, so the warning would be noise that teaches
 *  people to ignore the one that matters. */
function playKey(tone: ToneApi, onPlay: () => void, opts?: { drivesLevel?: boolean }): DockParam {
  return {
    kind: 'toggle',
    id: 'play',
    label: 'PLAY',
    value: tone.playing,
    onToggle: () => {
      if (tone.playing) {
        tone.stop();
        return;
      }
      if (opts?.drivesLevel) {
        // EVERY press, not once per run — owner's ruling; see the docblock on
        // playWithHearingWarning before adding any "seen it" flag back.
        playWithHearingWarning(onPlay);
        return;
      }
      onPlay();
    },
  };
}

/** The static-panel disclosure twin of ConceptBadge (§1.7). */
function AnalyticBadge({ text }: { text?: string }) {
  // Plain sentence case (owner's decision 3; checker K1), the shared look.
  return <PlainModelNote>{text ?? 'Drawn exactly from the math. It is not a measurement.'}</PlainModelNote>;
}

// Compact honesty classes pinned on the stage bezel strip (one line). The FULL
// verbatim disclosure stays with each module, leading the well.
// (The bezel shows each as a plain sentence: modelNotes.ts, owner's decision 3.)
const BADGE_CONCEPT = 'CONCEPTUAL MODEL — SLOWED FOR VISIBILITY';

// ─────────────────────────────────────────────────────────────────────────────
// Module racks (each renders the RackUnit itself; viz children mount ONLY when
// Skia is available — the stage shows the honest card otherwise)

/** M1 — air particles alone, LOW/HIGH pitch chips. */
function M1Rack({ viz, tone, focused, help, wellTop, wellBottom }: RackProps) {
  const [f, setF] = useState(220);
  const [zones, setZones] = useState(true);
  const pick = (hz: number) => {
    setF(hz);
    tone.set({ freqHz: hz });
  };
  const params: DockParam[] = [
    {
      kind: 'options',
      id: 'pitch',
      label: 'PITCH',
      valueLabel: `${f} Hz`,
      options: [
        { id: '110', label: 'LOW · 110 Hz' },
        { id: '220', label: 'MID · 220 Hz' },
        { id: '880', label: 'HIGH · 880 Hz' },
      ],
      selectedId: String(f),
      onSelect: (id) => pick(Number(id)),
      sticky: true, // A/B the pitches while the particles react
      helpKey: 'frequency',
    },
    // Owner 2026-09-13, on the Pixel, twice. First: this key should be named
    // for what it colourises — "COLORS" read as a theme/skin picker, which the
    // app really does have elsewhere (per-tool colour customization), so the one
    // word pointed at the wrong feature.
    //
    // Then, on my shortening it to PRESSURE to fit one line: "the button MUST BE
    // [Colorized Pressure] otherwise it will not be understood the rest of all
    // the following modules." That is the ruling, and it is a TEACHING call, not
    // a layout one — PRESSURE alone reads as a pressure READOUT, while the key's
    // actual job is to colourise pressure, across every module that follows. So
    // the label won and the dock made room: `labelLines: 2` (added to
    // rackTypes + DockButton for this) wraps the key to two lines INSIDE the
    // existing 48 px minHeight, so the dock does not grow. All four module docks
    // carry the same key — one control must not have two names.
    { kind: 'toggle', id: 'zones', label: 'COLORIZED PRESSURE', labelLines: 2, value: zones, onToggle: () => setZones((v) => !v), helpKey: 'pressure_graph' },
    ...(tone.engineReady ? [playKey(tone, () => tone.play(f, -24))] : []),
  ];
  return (
    <RackUnit
      initialParam="pitch"
      params={params}
      onHelp={(k) => (k ? help(k) : undefined)}
      stage={{
        fullScreen: true, // the rack's ⤢ FULL SCREEN (legibility pass 2026-09-25)
        size: 'M',
        badge: BADGE_CONCEPT,
        onGuide: () => help('air'),
        bezel: [
          { k: 'FREQ', v: `${f} Hz`, helpKey: 'frequency' },
          { k: 'MODEL', v: `${visHzFor(f).toFixed(2)} Hz`, helpKey: 'air' },
          toneCell(tone),
        ],
        render: (w, h) => (viz ? <M1Stage viz={viz} w={w} h={h} f={f} zones={zones} focused={focused} /> : <StageFallback w={w} />),
      }}
    >
      {wellTop}
      {/* First appearance of the tracer molecules (owner 2026-10-16). */}
      <TracerCaption />
      <ConceptBadge />
      {wellBottom}
    </RackUnit>
  );
}
function M1Stage({ viz, w, h, f, zones, focused }: { viz: VizModule; w: number; h: number; f: number; zones: boolean; focused: boolean }) {
  const clock = viz.useVizClock(focused);
  return (
    <View style={{ width: w, height: h, justifyContent: 'center' }}>
      <viz.AirParticlesView clock={clock} width={w} height={h} visHz={visHzFor(f)} amp={0.75} showEar showZones={zones} />
    </View>
  );
}

/** M2 — the three synchronized windows. */
function M2Rack({ viz, tone, focused, help, wellTop, wellBottom }: RackProps) {
  const [zones, setZones] = useState(true);
  const params: DockParam[] = [
    { kind: 'toggle', id: 'zones', label: 'COLORIZED PRESSURE', labelLines: 2, value: zones, onToggle: () => setZones((v) => !v), helpKey: 'pressure_graph' },
    ...(tone.engineReady ? [playKey(tone, () => tone.play(220, -24))] : []),
  ];
  return (
    <RackUnit
      initialParam="zones"
      params={params}
      onHelp={(k) => (k ? help(k) : undefined)}
      stage={{
        fullScreen: true, // the rack's ⤢ FULL SCREEN (legibility pass 2026-09-25)
        size: 'L', // three phase-locked windows — earns the tall glass
        badge: BADGE_CONCEPT,
        onGuide: () => help('speaker_cone'),
        bezel: [{ k: 'FREQ', v: '220 Hz', helpKey: 'frequency' }, toneCell(tone)],
        render: (w, h) =>
          viz ? (
            <FitStage w={w} h={h} natural={THREE_WINDOW_NATURAL}>
              {(vw, k) => <viz.ThreeWindowView width={vw} scale={k} visHz={visHzFor(220)} amp={0.75} running={focused} showZones={zones} />}
            </FitStage>
          ) : (
            <StageFallback w={w} />
          ),
      }}
    >
      {wellTop}
      <ConceptBadge extra="All three windows show the same moment." />
      {wellBottom}
    </RackUnit>
  );
}

/** M3 STRENGTH → tone level (D42 r2, 2026-11-01). At 0 % — what the lane
 *  shows as 0 — the tone is SILENT, matching the picture and the guide ("no
 *  vibration, no wave — and no sound"). It used to bottom out at −44 dBFS, a
 *  faint tone over a flat graph. The voice stays armed at −120 dBFS (below
 *  any output's floor), so PLAY stays lit and the tone comes back as STRENGTH
 *  rises. Finite on purpose: −Infinity is not a safe bridge value.
 *  Pinned by test/foundationsM3Silence_20261101.test.ts. */
const M3_SILENT_DB = -120;
const m3LevelDb = (a: number) => (Math.round(a * 100) <= 0 ? M3_SILENT_DB : -44 + a * 22); // −44 … −22 dBFS

/** M3 — compression/rarefaction slider (particles + pressure, no cone). */
function M3Rack({ viz, tone, focused, help, wellTop, wellBottom }: RackProps) {
  const [amt, setAmt] = useState(START_LEVEL_01);
  const [zones, setZones] = useState(true);
  const levelFor = m3LevelDb;
  const readout = amt < 0.33 ? 'gentle' : amt < 0.66 ? 'medium' : 'strong';
  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'amt',
      label: 'STRENGTH',
      level: true,
      value: amt,
      onChange: (v) => {
        setAmt(v);
        tone.set({ levelDb: levelFor(v) });
      },
      // Word AND number on the lane (slider audit held item #21, owner 2026-10-14).
      format: () => `${readout} · ${Math.round(amt * 100)} %`,
      formatShort: () => `${Math.round(amt * 100)}%`,
      tint: levelColor(amt),
      helpKey: 'pressure_graph',
    },
    { kind: 'toggle', id: 'zones', label: 'COLORIZED PRESSURE', labelLines: 2, value: zones, onToggle: () => setZones((v) => !v), helpKey: 'pressure_graph' },
    ...(tone.engineReady ? [playKey(tone, () => tone.play(165, levelFor(amt)), { drivesLevel: true })] : []),
  ];
  return (
    <RackUnit
      initialParam="amt"
      params={params}
      onHelp={(k) => (k ? help(k) : undefined)}
      stage={{
        fullScreen: true, // the rack's ⤢ FULL SCREEN (legibility pass 2026-09-25)
        size: 'L', // two stacked windows: air + pressure
        badge: BADGE_CONCEPT,
        onGuide: () => help('pressure_graph'),
        bezel: [
          { k: 'STRENGTH', v: readout, tint: levelColor(amt), helpKey: 'pressure_graph' },
          // % of the model's own range — dBFS debuts in M13, where it is
          // defined (house rule: never default to dBFS).
          { k: 'LEVEL', v: `${Math.round(amt * 100)}%`, helpKey: 'amplitude' },
          toneCell(tone),
        ],
        render: (w, h) => (viz ? <M3Stage viz={viz} w={w} h={h} amp={amt} zones={zones} focused={focused} /> : <StageFallback w={w} />),
      }}
    >
      {wellTop}
      <ConceptBadge />
      <View style={styles.pressureLegend}>
        <Text style={styles.legendPlus}>+ compression — pressure ABOVE atmospheric</Text>
        <Text style={styles.legendZero}>0 — atmospheric pressure (the resting line)</Text>
        <Text style={styles.legendMinus}>− rarefaction — pressure BELOW atmospheric</Text>
      </View>
      {wellBottom}
    </RackUnit>
  );
}
function M3Stage({ viz, w, h, amp, zones, focused }: { viz: VizModule; w: number; h: number; amp: number; zones: boolean; focused: boolean }) {
  const clock = viz.useVizClock(focused);
  const ts = useStageTextScale(); // overlay labels grow with the picture in FULL SCREEN
  const visHz = visHzFor(165);
  // Height split: two label rows (~12) + container gaps eat ~36; the air
  // window gets the larger share (that's where the molecules live).
  const avail = Math.max(60, h - 36 * ts);
  const airH = Math.round(avail * 0.55);
  const graphH = avail - airH;
  return (
    <View style={{ width: w, height: h, justifyContent: 'center', gap: 4 }}>
      <Text style={[styles.winLabel, { fontSize: 9.5 * ts }]}>AIR — squeeze (compression) · stretch (rarefaction)</Text>
      <viz.AirParticlesView clock={clock} width={w} height={airH} visHz={visHz} amp={amp} showZones={zones} />
      <Text style={[styles.winLabel, { fontSize: 9.5 * ts }]}>PRESSURE — above / below atmospheric</Text>
      <viz.PressureGraphView clock={clock} width={w} height={graphH} visHz={visHz} amp={amp} />
    </View>
  );
}

/** M4 — amplitude: one fader drives cone + air + graph + level + loudness. */
function M4Rack({ viz, tone, focused, help, wellTop, wellBottom }: RackProps) {
  const [amt, setAmt] = useState(START_LEVEL_01);
  const [zones, setZones] = useState(true);
  const levelFor = (a: number) => -44 + a * 24; // −44 … −20 dBFS
  const readout = amt < 0.33 ? 'small → quiet' : amt < 0.66 ? 'medium' : 'large → loud';
  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'amt',
      label: 'AMPLITUDE',
      level: true,
      value: amt,
      onChange: (v) => {
        setAmt(v);
        tone.set({ levelDb: levelFor(v) });
      },
      // Word AND number on the lane (slider audit held item #21, owner 2026-10-14).
      format: () => `${readout} · ${Math.round(amt * 100)} %`,
      formatShort: () => `${Math.round(amt * 100)}%`,
      tint: levelColor(amt),
      helpKey: 'amplitude',
    },
    { kind: 'toggle', id: 'zones', label: 'COLORIZED PRESSURE', labelLines: 2, value: zones, onToggle: () => setZones((v) => !v), helpKey: 'pressure_graph' },
    ...(tone.engineReady ? [playKey(tone, () => tone.play(330, levelFor(amt)), { drivesLevel: true })] : []),
  ];
  return (
    <RackUnit
      initialParam="amt"
      params={params}
      onHelp={(k) => (k ? help(k) : undefined)}
      stage={{
        fullScreen: true, // the rack's ⤢ FULL SCREEN (legibility pass 2026-09-25)
        size: 'L',
        badge: BADGE_CONCEPT,
        onGuide: () => help('speaker_cone'),
        bezel: [
          { k: 'AMP', v: readout, tint: levelColor(amt), flex: 1.4, helpKey: 'amplitude' },
          { k: 'LEVEL', v: `${Math.round(amt * 100)}%`, helpKey: 'amplitude' },
          toneCell(tone),
        ],
        render: (w, h) =>
          viz ? (
            <FitStage w={w} h={h} natural={THREE_WINDOW_NATURAL}>
              {(vw, k) => (
                <viz.ThreeWindowView width={vw} scale={k} visHz={visHzFor(330)} amp={0.25 + amt * 0.75} running={focused} showEar={false} showZones={zones} />
              )}
            </FitStage>
          ) : (
            <StageFallback w={w} />
          ),
      }}
    >
      {wellTop}
      <ConceptBadge />
      <Pressable
        onLongPress={() => help('amplitude')}
        delayLongPress={260}
        accessibilityRole="image"
        accessibilityLabel="Amplitude level meter. Press and hold for an explanation."
      >
        <LevelMeterBar levelDb={levelFor(amt)} minDb={-48} maxDb={-18} />
      </Pressable>
      {wellBottom}
    </RackUnit>
  );
}

// ─── M5 — Frequency: a fixed reference vs a frequency YOU set with the lane ──

// The LEFT reference source (Hz). Owner 2026-09-13, on the Pixel: 110, not 220.
// It reads through the whole module — the bezel's A (REF), the badge line and
// M5Stage's left orbit all take it from here, so this constant is the only
// place the reference is stated.
const M5_FIXED_A = 110;
// Owner 2026-09-13: 100, below the 110 Hz reference on purpose. The module
// teaches rate by COMPARISON, so B has to be able to go slower than A as well
// as faster — a lane that floors above the reference can only ever say
// "faster", and half the lesson is unreachable.
const M5_MIN = 100;
// Owner 2026-09-13, on the Pixel: "freq b needs to go up to 700Hz limit" (was
// 600). The caption prints M5_MIN–M5_MAX, and the fader maps the lane across
// exactly this span, so the range is stated in ONE place and the printed number,
// the travel and the tone can never disagree.
const M5_MAX = 700;

function M5Rack({ viz, tone, focused, help, wellTop, wellBottom }: RackProps) {
  // The RIGHT display's frequency is driven by the lane (owner 2026-08-05) —
  // it speeds up / slows down the orbit dot AND the compressions of that side.
  const [freqB, setFreqB] = useState(330);
  const active: 'a' | 'b' | 'none' = tone.playing ? 'b' : 'none';
  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'freqb',
      label: 'FREQ B',
      value: (freqB - M5_MIN) / (M5_MAX - M5_MIN),
      onChange: (v) => {
        const hz = Math.round(M5_MIN + v * (M5_MAX - M5_MIN));
        setFreqB(hz);
        tone.set({ freqHz: hz });
      },
      format: () => `${freqB} Hz`,
      helpKey: 'rate',
    },
    ...(tone.engineReady ? [playKey(tone, () => tone.play(freqB, -24))] : []),
  ];
  return (
    <RackUnit
      initialParam="freqb"
      params={params}
      onHelp={(k) => (k ? help(k) : undefined)}
      stage={{
        fullScreen: true, // the rack's ⤢ FULL SCREEN (legibility pass 2026-09-25)
        size: 'M',
        badge: BADGE_CONCEPT,
        onGuide: () => help('rate'),
        bezel: [
          // ONE naming system (design+learning pass 2026-08-31): the prose says
          // A and B, the dock says FREQ B — the bezel said REF/YOURS and the
          // caption said RIGHT. Cross-representation mapping IS this module's
          // task; every alias was another mapping to maintain.
          { k: 'A (REF)', v: `${M5_FIXED_A} Hz`, helpKey: 'rate' },
          { k: 'B (YOURS)', v: `${freqB} Hz`, helpKey: 'rate' },
          toneCell(tone),
        ],
        render: (w, h) => (viz ? <M5Stage viz={viz} w={w} h={h} a={M5_FIXED_A} b={freqB} active={active} focused={focused} /> : <StageFallback w={w} />),
      }}
    >
      {wellTop}
      <ConceptBadge extra={`Left is the ${M5_FIXED_A} Hz reference, right is your frequency: count the orbit laps.`} />
      <Text style={styles.caption}>
        Slide FREQ B ({M5_MIN}–{M5_MAX} Hz): B's orbit dot and its
        compressions both speed up or slow down with the frequency. The vibration stays the same size.
        Only its RATE changes. Press PLAY to listen to the frequency you chose.
      </Text>
      {wellBottom}
    </RackUnit>
  );
}
function M5Stage({ viz, w, h, a, b, active, focused }: { viz: VizModule; w: number; h: number; a: number; b: number; active: 'a' | 'b' | 'none'; focused: boolean }) {
  // Phase clocks — continuous through pair switches (no t·Δω jump).
  const phaseA = viz.usePhaseClock(focused, orbitHzFor(a));
  const phaseB = viz.usePhaseClock(focused, orbitHzFor(b));
  return (
    <View style={{ width: w, height: h, justifyContent: 'center' }}>
      <viz.RateComparatorView phaseA={phaseA} phaseB={phaseB} width={w} height={h} active={active} />
    </View>
  );
}

// ─── M6 — Wavelength: the wave laid across a real 7 m room ──────────────────

function M6Rack({ viz, tone: _tone, focused, help, wellTop, wellBottom }: RackProps) {
  const [oct, setOct] = useState(1); // 55 · 2^oct, 0..4 → 55..880 Hz
  const f = Math.round(55 * Math.pow(2, oct));
  const lambda = 343 / f;
  // No sound on this screen (owner 2026-08-05) — the lane only reshapes the
  // drawn wavelength across the room.
  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'oct',
      label: 'FREQ',
      value: oct / 4,
      onChange: (v) => setOct(v * 4),
      format: () => `${f} Hz · λ = ${lambda.toFixed(2)} m`,
      formatShort: () => `${f} Hz`,
      helpKey: 'wavelength_room',
    },
  ];
  return (
    <RackUnit
      initialParam="oct"
      params={params}
      onHelp={(k) => (k ? help(k) : undefined)}
      stage={{
        fullScreen: true, // the rack's ⤢ FULL SCREEN (legibility pass 2026-09-25)
        size: 'L', // the room ruler IS the lesson
        badge: 'CONCEPTUAL MODEL — HORIZONTAL SCALE IS REAL (7 m ROOM)',
        onGuide: () => help('wavelength_room'),
        bezel: [
          { k: 'FREQ', v: `${f} Hz`, helpKey: 'wavelength_room' },
          { k: 'λ', v: `${lambda.toFixed(2)} m`, helpKey: 'wavelength_room' },
          { k: 'FITS', v: `${(7 / lambda).toFixed(1)}×`, helpKey: 'wavelength_room' },
        ],
        render: (w, h) => (viz ? <M6Stage viz={viz} w={w} h={h} f={f} focused={focused} /> : <StageFallback w={w} />),
      }}
    >
      {wellTop}
      <ConceptBadge extra="The distances are real: the room is 7 m wide, with a tick every 1 m." />
      <Text style={styles.caption}>
        λ = speed ÷ frequency = 343 ÷ {f} ≈ {lambda.toFixed(2)} m — {(7 / lambda).toFixed(1)}{' '}
        wavelengths fit across the room. The amber bracket IS that
        length, drawn to scale. Follow a colored molecule — it only swings around its mark as
        the pattern flows past. The wave crosses the room; the air does not.
      </Text>
      {wellBottom}
    </RackUnit>
  );
}
function M6Stage({ viz, w, h, f, focused }: { viz: VizModule; w: number; h: number; f: number; focused: boolean }) {
  // Phase clock — continuous while the lane drags the frequency. The tracer
  // molecules ride the same phase (owner 2026-10-16), so no second clock.
  // motionHzFor, not visHzFor: 55 and 110 Hz must not rock alike (owner
  // 2026-11-25, fix-first round 2; the mapping is stated in motionHz.ts).
  const phase = viz.usePhaseClock(focused, motionHzFor(f));
  return (
    <View style={{ width: w, height: h, justifyContent: 'center' }}>
      <viz.WavelengthRulerView phase={phase} width={w} height={h} freqHz={f} />
    </View>
  );
}

// ─── M7 — One wave, two questions (redesign, owner-approved 2026-08-27) ─────
// Predict-first opener (owner: option C) → GOAL banner → THE ROOM / THE MIC'S
// OUTPUT display with explicit measurement provenance → WATCH/FREEZE/DRAG.

function M7Rack({ viz, tone, focused, help, wellTop, wellBottom, m7Predicted, onM7Predict }: RackProps) {
  const [cursor, setCursor] = useState(0.69); // ≈ one wavelength/period back
  const [frozen, setFrozen] = useState(false);
  const [f, setF] = useState(220);
  // FO-01 (owner 2026-11-15, "build waves 1 thru 3", D62): the answer comes in
  // two steps. First the recording view alone (THE MIC'S OUTPUT: time), then
  // the room (space) on a tap; and the steps sit on the display, FREEZE first.
  const [roomShown, setRoomShown] = useState(false);
  const [dragged, setDragged] = useState(false);
  // Predict-first: the learner CALLS IT before the display reveals — a wrong
  // prediction is the strongest known setup for the correction to stick.
  // State lifted to the screen (see RackProps) so the prose/check can't spoil.
  const predicted = m7Predicted ?? null;
  const setPredicted = (v: 'time' | 'space') => onM7Predict?.(v);
  // Step 1 · FREEZE is the one to do until the display is frozen; then
  // step 2 · DRAG THE PROBE, until the PROBE has moved while frozen.
  const step = !frozen ? 1 : dragged ? 3 : 2;
  // The cover hides the display these keys drive, so until the learner has
  // called it they would move nothing anyone can see. (Reads after "— locked:".)
  const m7Lock = predicted == null ? 'answer TIME or SPACE on the display first' : undefined;
  const params: DockParam[] = [
    {
      kind: 'toggle',
      id: 'freeze',
      label: 'FREEZE',
      value: frozen,
      onToggle: () => {
        if (frozen) setDragged(false); // running again: the steps start over
        setFrozen(!frozen);
      },
      locked: m7Lock,
      helpKey: 'domain_link',
    },
    {
      kind: 'fader',
      id: 'probe',
      label: 'PROBE',
      value: cursor,
      onChange: (v) => {
        setCursor(v);
        if (frozen) setDragged(true);
      },
      locked: m7Lock,
      autoBind: true, // the lane comes up on PROBE the moment the call is made
      // The readout IS the lesson: the same spot on two rulers. (It was an
      // instruction sentence that collided with its own label at 375 —
      // design+learning pass 2026-08-31; the caption carries the instruction.)
      format: () => {
        const k = cursor / 0.69; // 0.69 ≈ one period back (see initial state)
        return `${((k * 343) / f).toFixed(2)} m · ${((k * 1000) / f).toFixed(1)} ms`;
      },
      formatShort: () => `${Math.round(cursor * 100)}%`,
      tint: '#37e05f',
      helpKey: 'domain_link',
    },
    {
      kind: 'options',
      id: 'freq',
      label: 'FREQ',
      valueLabel: `${f} Hz`,
      options: [
        { id: '110', label: '110 Hz' },
        { id: '220', label: '220 Hz' },
      ],
      selectedId: String(f),
      onSelect: (id) => {
        const hz = Number(id);
        setF(hz);
        tone.set({ freqHz: hz });
      },
      sticky: true,
      locked: m7Lock,
      helpKey: 'domain_link',
    },
    ...(tone.engineReady ? [playKey(tone, () => tone.play(f, -24))] : []),
  ];
  return (
    <RackUnit
      initialParam="probe"
      params={params}
      onHelp={(k) => (k ? help(k) : undefined)}
      stage={{
        fullScreen: true, // the rack's ⤢ FULL SCREEN (legibility pass 2026-09-25)
        size: 'L',
        badge: BADGE_CONCEPT,
        onGuide: () => help('domain_link'),
        bezel: [
          { k: 'FREQ', v: `${f} Hz`, helpKey: 'domain_link' },
          { k: 'MODE', v: frozen ? 'FROZEN' : 'RUN', tint: frozen ? '#7fd4ff' : undefined, helpKey: 'domain_link' },
          toneCell(tone),
        ],
        render: (w, h) =>
          viz ? (
            predicted == null ? (
              // Predict-first cover: question AND answer buttons live together on
              // the display — nothing to scroll for, nothing gating progress
              // (owner 2026-08-27). SHOW the thing being asked about.
              <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center', gap: 9, paddingHorizontal: 18 }}>
                <viz.WavyLineView width={Math.min(w - 52, 300)} height={40} />
                <Text style={styles.predictSub}>
                  Every recording screen draws sound like this. Reading it from left to right, what are
                  you moving through?
                </Text>
                <View style={{ flexDirection: 'row', gap: 8, alignSelf: 'stretch' }}>
                  <Pressable
                    style={styles.predictBtn}
                    onPress={() => setPredicted('time')}
                    accessibilityRole="button"
                    accessibilityLabel="Answer: time — earlier to later"
                  >
                    <Text style={styles.predictBtnTxt}>TIME</Text>
                    <Text style={styles.predictBtnSub}>earlier → later</Text>
                  </Pressable>
                  <Pressable
                    style={styles.predictBtn}
                    onPress={() => setPredicted('space')}
                    accessibilityRole="button"
                    accessibilityLabel="Answer: space — one place to another"
                  >
                    <Text style={styles.predictBtnTxt}>SPACE</Text>
                    <Text style={styles.predictBtnSub}>one place → another</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={{ width: w, height: h }}>
                {/* The steps, on the display (FO-01): FREEZE first. */}
                <View style={styles.beatsRowStage}>
                  <View style={[styles.beatChip, step === 1 ? styles.beatChipOnAmber : styles.beatChipOnGreen]}>
                    <Text style={[styles.beatTxt, step === 1 ? styles.beatTxtAmber : styles.beatTxtGreen]}>1 · FREEZE</Text>
                  </View>
                  <View style={[styles.beatChip, step === 2 && styles.beatChipOnAmber, step === 3 && styles.beatChipOnGreen]}>
                    <Text style={[styles.beatTxt, step === 2 && styles.beatTxtAmber, step === 3 && styles.beatTxtGreen]}>2 · DRAG THE PROBE</Text>
                  </View>
                </View>
                <FitStage w={w} h={h - M7_STEPS_H - (roomShown ? 0 : M7_ROOM_KEY_H)} natural={roomShown ? DUAL_DOMAIN_NATURAL : SCOPE_ONLY_NATURAL}>
                  {(vw, k) => (
                    <viz.DualDomainView width={vw} scale={k} visHz={visHzFor(f)} realHz={f} cursor={cursor} running={focused && !frozen} frozen={frozen} showRoom={roomShown} />
                  )}
                </FitStage>
                {roomShown ? null : (
                  <Pressable
                    style={styles.roomKey}
                    onPress={() => setRoomShown(true)}
                    accessibilityRole="button"
                    accessibilityLabel="Show the same wave in the room"
                  >
                    <Text style={styles.roomKeyTxt}>SAME WAVE, IN THE ROOM ›</Text>
                  </Pressable>
                )}
              </View>
            )
          ) : (
            <StageFallback w={w} />
          ),
      }}
    >
      {wellTop}
      {predicted == null ? null : (
        <>
          {/* THE GOAL states the answer, so it waits for the guess (FO-02, owner
              2026-11-15, "build waves 1 thru 3", D62). */}
          <View style={styles.goalCard}>
            <Text style={styles.goalEyebrow}>THE GOAL</Text>
            <Text style={styles.goalBody}>
              Studio waveforms draw TIME. Sound itself travels through SPACE. Learn to flip between the
              two views without getting lost.
            </Text>
          </View>
          <Text style={styles.predictResult}>
            {predicted === 'time'
              ? 'You got it: TIME. The wavy line is like a diary: left is earlier, right is later. The display shows why.'
              : 'It is TIME — and most people guess space. Left is earlier, right is later. The display shows why.'}
          </Text>
          {/* The 1 · 2 steps now sit on the display (FO-01). */}
          <ConceptBadge extra="One wave, two questions: where, and when." />
          {roomShown ? (
            <Text style={styles.caption}>
              The green PROBE is a bookmark on ONE spot of the wave — the dashed line and dot mark it
              in both graphs at once. The room&#8217;s green readout says WHERE that spot is (meters
              past the mic); the green readout on the mic graph says WHEN the mic felt it (how many ms ago). Drag the PROBE and
              watch the two readouts move together: distance = speed × time.
            </Text>
          ) : null}
        </>
      )}
      {wellBottom}
    </RackUnit>
  );
}

// ─── M8 — Pitch vs frequency: the octave spiral ─────────────────────────────

function M8Rack({ viz, tone, focused, help, wellTop, wellBottom }: RackProps) {
  const [f, setF] = useState(220);
  const setFreq = (nf: number) => {
    setF(nf);
    tone.set({ freqHz: Math.round(nf) });
  };
  const octAbove = Math.log2(f / 110);
  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'pitch',
      label: 'PITCH',
      // Same log mapping the spiral drag glides: 0..1 = 110 Hz → 3 octaves up.
      value: octAbove / 3,
      onChange: (v) => setFreq(110 * Math.pow(2, Math.max(0, Math.min(3, v * 3)))),
      format: () => `${Math.round(f)} Hz · ${octAbove.toFixed(2)} ${octWord(octAbove)}`,
      formatShort: () => `${Math.round(f)} Hz`,
      helpKey: 'octave_spiral',
    },
    {
      kind: 'options',
      id: 'jump',
      label: 'OCTAVES',
      valueLabel: `${Math.round(f)} Hz`,
      options: [110, 220, 440, 880].map((hz, i) => ({ id: String(hz), label: i === 0 ? `${hz} Hz` : `${hz} Hz · +${i} ${octWord(i)}` })),
      selectedId: [110, 220, 440, 880].includes(Math.round(f)) ? String(Math.round(f)) : null,
      onSelect: (id) => setFreq(Number(id)),
      sticky: true, // A/B the doublings — the whole lesson
      helpKey: 'octave_spiral',
    },
    ...(tone.engineReady ? [playKey(tone, () => tone.play(Math.round(f), -24))] : []),
  ];
  return (
    <RackUnit
      initialParam="pitch"
      params={params}
      onHelp={(k) => (k ? help(k) : undefined)}
      stage={{
        fullScreen: true, // the rack's ⤢ FULL SCREEN (legibility pass 2026-09-25)
        size: 'L', // the spiral wants the round glass
        badge: 'ANALYTIC — LOG SPIRAL DRAWN EXACTLY · ORBIT SLOWED',
        onGuide: () => help('octave_spiral'),
        bezel: [
          { k: 'FREQ', v: `${Math.round(f)} Hz`, helpKey: 'octave_spiral' },
          { k: 'ABOVE 110', v: `+${octAbove.toFixed(2)} ${octWord(octAbove)}`, flex: 1.3, helpKey: 'octave_spiral' },
          toneCell(tone),
        ],
        render: (w, h) => (viz ? <M8Stage viz={viz} w={w} h={h} f={f} focused={focused} onFreq={setFreq} /> : <StageFallback w={w} />),
      }}
    >
      {wellTop}
      <AnalyticBadge text="The spiral is how hearing maps frequency, drawn exactly from the math; the small green dot goes around the marker once per cycle, slowed down." />
      <Text style={styles.spiralHint}>
        Drag AROUND the spiral to glide the pitch — one full turn is one octave. The dots on the
        upward ray mark 110 · 220 · 440 · 880 Hz: each dot is a DOUBLING of the one before it, yet each turn feels
        like the same size musical step.
      </Text>
      <Text style={styles.caption}>OCTAVES — the keys in the OCTAVES tray are ONE octave apart (each step up is a doubling, ×2).</Text>
      {wellBottom}
    </RackUnit>
  );
}
function M8Stage({ viz, w, h, f, focused, onFreq }: { viz: VizModule; w: number; h: number; f: number; focused: boolean; onFreq: (nf: number) => void }) {
  const fRef = useRef(f);
  fRef.current = f;
  const onFreqRef = useRef(onFreq);
  onFreqRef.current = onFreq;
  const wRef = useRef(w);
  wRef.current = w;
  const hRef = useRef(h);
  hRef.current = h;
  // The hub dead-zone follows the drawn hub (r0 = 18 × text scale) so a 2×
  // spiral keeps the same no-angle disc under the finger (parity pass 2026-09-26).
  const ts = useStageTextScale();
  const tsRef = useRef(ts);
  tsRef.current = ts;
  const lastAngRef = useRef<number | null>(null);
  // Rotary drag on the PINNED stage (owner 2026-07-30 lesson, resolved by the
  // rack law): the glass never scrolls, so no scroll-lock plumbing is needed —
  // a near-vertical swing always spins the spiral.
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderGrant: (e) => {
        const dx = e.nativeEvent.locationX - wRef.current / 2;
        const dy = e.nativeEvent.locationY - hRef.current / 2;
        // Hub dead-zone: near the center, angles are meaningless — a touch
        // crossing it would read as up to a half-turn (a half-octave lurch).
        lastAngRef.current = Math.hypot(dx, dy) < 25 * tsRef.current ? null : Math.atan2(dy, dx);
      },
      onPanResponderMove: (e) => {
        const dx = e.nativeEvent.locationX - wRef.current / 2;
        const dy = e.nativeEvent.locationY - hRef.current / 2;
        if (Math.hypot(dx, dy) < 25 * tsRef.current) {
          lastAngRef.current = null; // re-grab cleanly once clear of the hub
          return;
        }
        const ang = Math.atan2(dy, dx);
        const last = lastAngRef.current;
        lastAngRef.current = ang;
        if (last == null) return;
        let d = ang - last;
        if (d > Math.PI) d -= 2 * Math.PI;
        if (d < -Math.PI) d += 2 * Math.PI;
        // Clockwise = up the spiral: one full turn = one octave (a doubling).
        const o = Math.max(0, Math.min(3, Math.log2(fRef.current / 110) + d / (2 * Math.PI)));
        onFreqRef.current(110 * Math.pow(2, o));
      },
      onPanResponderRelease: () => {
        lastAngRef.current = null;
      },
      onPanResponderTerminate: () => {
        lastAngRef.current = null;
      },
      onPanResponderTerminationRequest: () => false,
    }),
  ).current;
  // Phase clock — the drag glides the rate; phase stays continuous (no
  // phantom satellite revolutions from t·Δω).
  const phase = viz.usePhaseClock(focused, visHzFor(f));
  return (
    <View {...pan.panHandlers} style={{ width: w, height: h }}>
      <viz.OctaveSpiralView phase={phase} width={w} height={h} freqHz={f} />
    </View>
  );
}

// ─── M9 — Loudness vs amplitude: the ear-sensitivity curve ──────────────────

function M9Rack({ viz, tone, focused, help, wellTop, wellBottom }: RackProps) {
  const [pos, setPos] = useState(Math.log(1000 / 80) / Math.log(8000 / 80)); // start at 1 kHz
  const [lvl, setLvl] = useState(START_LEVEL_01); // −44..−20 dBFS
  const f = Math.round(80 * Math.pow(8000 / 80, pos));
  const levelDb = -44 + lvl * 24;
  const sens = viz ? viz.earSensDb(f) : null;
  // Whole-dB readouts with −0 normalised (B-101). HEARD is shown as the sum
  // of the two ROUNDED readouts so SEND + EAR = HEARD holds on screen.
  const sendDb = viz ? viz.roundDb(levelDb) : null;
  const sensDb = viz && sens != null ? viz.roundDb(sens) : null;
  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'freq',
      label: 'FREQ',
      value: pos,
      onChange: (v) => {
        setPos(v);
        const hz = Math.round(80 * Math.pow(8000 / 80, v));
        tone.set({ freqHz: hz });
      },
      format: () => `${f} Hz`,
      tint: '#37e05f',
      helpKey: 'loudness_curve',
    },
    {
      kind: 'fader',
      id: 'lvl',
      label: 'LEVEL',
      level: true,
      value: lvl,
      onChange: (v) => {
        setLvl(v);
        tone.set({ levelDb: -44 + v * 24 });
      },
      // Relative dB — the module's lesson is the DIFFERENCE between SEND and
      // HEARD, which survives intact without surfacing full-scale ten modules
      // before M13 defines it.
      format: () => `${levelDb.toFixed(0)} dB`,
      tint: levelColor(lvl),
      helpKey: 'loudness_curve',
    },
    ...(tone.engineReady ? [playKey(tone, () => tone.play(f, levelDb), { drivesLevel: true })] : []),
  ];
  return (
    <RackUnit
      initialParam="freq"
      params={params}
      onHelp={(k) => (k ? help(k) : undefined)}
      stage={{
        fullScreen: true, // the rack's ⤢ FULL SCREEN (legibility pass 2026-09-25)
        size: 'M',
        badge: 'SIMPLIFIED SENSITIVITY CURVE — NOT MEASURED DATA',
        onGuide: () => help('loudness_curve'),
        // The bezel already prints FREQ live, so the floating drag tag was pure
        // redundancy over the drawing (owner 2026-08-28). TONE dropped too: the
        // PLAY key's LED already reports whether a real voice is sounding.
        hideDragTag: true,
        bezel: [
          { k: 'FREQ', v: `${f} Hz`, tint: '#37e05f', helpKey: 'loudness_curve' },
          { k: 'SEND', v: `${levelDb.toFixed(0)} dB`, tint: levelColor(lvl), helpKey: 'loudness_curve' },
          {
            k: 'HEARD',
            v: sendDb != null && sensDb != null ? `${sendDb + sensDb} dB` : '—',
            tint: sens != null ? levelColor(Math.max(0, Math.min(1, (levelDb + sens + 60) / 60))) : undefined,
            helpKey: 'loudness_curve',
          },
        ],
        render: (w, h) => (viz ? <M9Stage viz={viz} w={w} h={h} f={f} lvl={lvl} focused={focused} /> : <StageFallback w={w} />),
      }}
    >
      {wellTop}
      <AnalyticBadge text="A simplified hearing curve inspired by equal-loudness contours, not measured data. The small wave at the top right is what you hear, slowed down: its height shows the level after the ear curve." />
      {sens != null && sensDb != null ? (
        <Text style={styles.caption}>
          Ear sensitivity at {f} Hz ≈ {sensDb} dB relative to 1 kHz —{' '}
          {sens < -6 ? 'the SAME amplitude sounds clearly quieter here.' : sens > 2 ? 'your ear slightly favors this region.' : 'close to the 1 kHz reference.'}
        </Text>
      ) : null}
      <Text style={styles.caption}>
        The dashed AMBER line is what you SEND — identical at every
        frequency. The COLORED curve is what you HEAR — the ear pulls it down at the lows and
        highs, and its color is read off the loudness scale at the left. Sweep FREQ down toward the lows with LEVEL
        untouched: SEND never moves, but the dot slides down the curve, its color cools, and the
        small wave at the top right shrinks with it. The size of that wave shows the level you hear. Move LEVEL:
        the whole curve re-colors. (Use headphones for a fair test — phone speakers already lose
        low notes themselves.)
      </Text>
      {wellBottom}
    </RackUnit>
  );
}
function M9Stage({ viz, w, h, f, lvl, focused }: { viz: VizModule; w: number; h: number; f: number; lvl: number; focused: boolean }) {
  // Phase clock — continuous while the frequency sweep drags. motionHzFor:
  // 80 and 110 Hz, and 2 kHz and 8 kHz, must not pulse alike (owner
  // 2026-11-25, fix-first round 2; the mapping is stated in motionHz.ts).
  const phase = viz.usePhaseClock(focused, motionHzFor(f));
  return (
    <View style={{ width: w, height: h, justifyContent: 'center' }}>
      <viz.EqualLoudnessView phase={phase} width={w} height={h} freqHz={f} level01={lvl} />
    </View>
  );
}

// ─── M10 — Phase: two identical waves + their sum ───────────────────────────

function M10Rack({ viz, tone, focused, help, wellTop, wellBottom }: RackProps) {
  const [phase, setPhase] = useState(270); // default lands at 270° (owner 2026-08-05)
  const [stereoMode, setStereoMode] = useState<'aligned' | 'drift' | null>(null);
  const hearSel = tone.playing && stereoMode ? stereoMode : 'off';
  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'phase',
      label: 'PHASE',
      value: phase / 360,
      onChange: (v) => setPhase(Math.round(v * 360)),
      format: () => `${phase}°${phase >= 175 && phase <= 185 ? ' — CANCELED' : phase <= 5 || phase >= 355 ? ' — ALIGNED' : ''}`,
      formatShort: () => `${phase}°`,
      helpKey: 'phase_sum',
    },
    {
      kind: 'options',
      id: 'preset',
      label: 'PRESET',
      valueLabel: `${phase}°`,
      options: [0, 90, 180, 270, 360].map((d) => ({ id: String(d), label: `${d}°` })),
      selectedId: [0, 90, 180, 270, 360].includes(phase) ? String(phase) : null,
      onSelect: (id) => setPhase(Number(id)),
      sticky: true, // A/B aligned vs cancelled while the sum redraws
      helpKey: 'phase_sum',
    },
    ...(tone.stereoReady
      ? ([
          {
            kind: 'options',
            id: 'hear',
            label: 'HEAR',
            valueLabel: hearSel === 'aligned' ? 'ALIGN' : hearSel === 'drift' ? 'DRIFT' : 'OFF',
            options: [
              { id: 'aligned', label: 'HEAR ALIGNED — 220 / 220 Hz', blurb: 'Two identical tones locked in phase: they simply add — one louder tone, perfectly steady.' },
              { id: 'drift', label: 'HEAR DRIFTING — 220 / 222 Hz', blurb: '2 Hz apart, so their phase slips continuously: loud…quiet…loud, twice a second. That pulse is BEATING — phase made audible.' },
              { id: 'off', label: 'STOP', blurb: 'Silence the pair.' },
            ],
            selectedId: hearSel,
            onSelect: (id: string) => {
              if (id === 'aligned') {
                setStereoMode('aligned');
                tone.playStereo(220, 220, -24);
              } else if (id === 'drift') {
                setStereoMode('drift');
                tone.playStereo(220, 222, -24);
              } else {
                setStereoMode(null);
                tone.stop();
              }
            },
            sticky: true, // listen to the alignment breathe while comparing
            helpKey: 'phase_sum',
          },
        ] as DockParam[])
      : []),
  ];
  return (
    <RackUnit
      initialParam="phase"
      params={params}
      onHelp={(k) => (k ? help(k) : undefined)}
      stage={{
        fullScreen: true, // the rack's ⤢ FULL SCREEN (legibility pass 2026-09-25)
        size: 'L',
        badge: 'DRAWN FROM THE MATH — THE EXACT SUM (SLOWED)',
        onGuide: () => help('phase_sum'),
        bezel: [
          { k: 'PHASE', v: `${phase}°`, helpKey: 'phase_sum' },
          {
            k: 'SUM',
            v: phase >= 175 && phase <= 185 ? 'CANCELED' : phase <= 5 || phase >= 355 ? 'ALIGNED' : 'PARTIAL',
            flex: 1.3,
            helpKey: 'phase_sum',
          },
          { k: 'OUT', v: tone.playing && stereoMode ? (stereoMode === 'drift' ? '220/222' : '220/220') : '—', tint: tone.playing ? undefined : '#7a7f8a', silent: { v: 'OFF' } },
        ],
        render: (w, h) => (viz ? <M10Stage viz={viz} w={w} h={h} phase={phase} focused={focused} /> : <StageFallback w={w} />),
      }}
    >
      {wellTop}
      <AnalyticBadge text="Drawn from the math: the bottom line is the exact sum of the two traveling waves, slowed down." />
      {tone.stereoReady ? (
        <Text style={styles.caption}>
          Two REAL tones (the HEAR key), hard-panned: one fully left, one fully right. DRIFTING =
          220 vs 222 Hz: through
          the phone speaker they sum in the air, and their alignment cycles twice a second — loud
          (aligned) … quiet (opposed) … loud. That slow rise and fall is phase you can hear. On headphones
          each ear gets its own tone, so the beat is softer and seems to come from inside your head.
        </Text>
      ) : tone.engineReady ? (
        <Text style={styles.caption}>
          {__DEV__
            ? 'This engine build predates the stereo dual-oscillator — the drawn sum above stays exact; install the newest dev build to HEAR the drifting-phase demo.'
            : 'This demo’s two tones do not play on this device, but the drawn sum above is exact: set PRESET to 180° and watch the bottom line go flat.'}
        </Text>
      ) : null}
      {wellBottom}
    </RackUnit>
  );
}
function M10Stage({ viz, w, h, phase, focused }: { viz: VizModule; w: number; h: number; phase: number; focused: boolean }) {
  const clock = viz.useVizClock(focused);
  return (
    <View style={{ width: w, height: h, justifyContent: 'center' }}>
      <viz.PhaseOverlayView clock={clock} width={w} height={h} phaseDeg={phase} visHz={visHzFor(220)} />
    </View>
  );
}

// ─── M11 — Harmonics: build a tone layer by layer ───────────────────────────

const M11_F0 = 220;
function m11Amps(on: boolean[]): number[] {
  return Array.from({ length: 12 }, (_, i) => (i < 6 && on[i] ? 1 / (i + 1) : 0));
}
/** 6 per-harmonic amplitudes → the 25-number additive payload (H1..H6). */
function toAmps12(a6: number[]): number[] {
  return Array.from({ length: 12 }, (_, i) => (i < 6 ? Math.max(0, Math.min(1, a6[i] ?? 0)) : 0));
}

function M11Rack({ viz, tone, focused, help, wellTop, wellBottom }: RackProps) {
  // Each harmonic has an AMPLITUDE (owner 2026-08-05). The HARMONICS tray
  // selects one (off = amp 0, on = amp > 0, amber = selected); the LANE sets
  // the selected harmonic's amplitude, which the viewer reflects live via the
  // MIDI level colour. One harmonic is always selected (the lane needs a bind).
  const [amps, setAmps] = useState<number[]>([1, 0.5, 0.33, 0, 0, 0]);
  const [selected, setSelected] = useState(0);
  const setAmp = (i: number, v: number) =>
    setAmps((prev) => {
      const next = [...prev];
      next[i] = v;
      if (tone.playing) tone.setAdditiveLive(M11_F0, toAmps12(next));
      return next;
    });
  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'amp',
      label: `H${selected + 1} LEVEL`,
      level: true,
      value: amps[selected],
      onChange: (v) => setAmp(selected, v),
      format: () => `${Math.round(amps[selected] * 100)}%`,
      tint: levelColor(amps[selected]),
      helpKey: 'harmonic_stack',
    },
    {
      kind: 'group',
      id: 'harm',
      label: 'HARMONICS',
      valueLabel: `H${selected + 1}`,
      helpKey: 'harmonic_stack',
      render: () => (
        <View style={{ gap: 10 }}>
          <Text style={styles.trayHead}>HARMONICS — tap one, then slide its level</Text>
          <View style={styles.chipRow}>
            {amps.map((a, i) => {
              const on = a > 0.02;
              const sel = selected === i;
              return (
                <Pressable
                  key={i}
                  style={[styles.harmBtn, on && styles.harmBtnOn, sel && styles.harmBtnSel]}
                  onPress={() => setSelected(i)}
                  onLongPress={() => help('harmonic_stack')}
                  delayLongPress={300}
                  accessibilityRole="button"
                  accessibilityState={{ selected: sel }}
                  aria-pressed={sel}
                  accessibilityLabel={`Harmonic ${i + 1}, ${sel ? 'selected' : on ? 'on' : 'off'}`}
                >
                  <Text style={[styles.harmBtnText, on && styles.harmBtnTextOn, sel && styles.harmBtnTextSel]}>H{i + 1}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ),
    },
    ...(tone.additiveReady ? [playKey(tone, () => tone.playAdditive(M11_F0, toAmps12(amps), -20))] : []),
  ];
  return (
    <RackUnit
      initialParam="amp"
      params={params}
      onHelp={(k) => (k ? help(k) : undefined)}
      stage={{
        fullScreen: true, // the rack's ⤢ FULL SCREEN (legibility pass 2026-09-25)
        size: 'L', // six layers + the sum
        badge: 'ANALYTIC — THE EXACT RECIPE YOU HEAR · PHASE-LOCKED, SLOWED',
        onGuide: () => help('harmonic_stack'),
        bezel: [
          { k: 'F0', v: `${M11_F0} Hz`, helpKey: 'harmonic_stack' },
          { k: 'SEL', v: `H${selected + 1}`, helpKey: 'harmonic_stack' },
          { k: 'LEVEL', v: `${Math.round(amps[selected] * 100)}%`, tint: levelColor(amps[selected]), helpKey: 'harmonic_stack' },
          toneCell(tone),
        ],
        render: (w, h) =>
          viz ? (
            <FitStage w={w} h={h} natural={HSTACK_NATURAL}>
              {(vw, k) => <M11Stage viz={viz} w={vw} k={k} amps={amps} focused={focused} />}
            </FitStage>
          ) : (
            <StageFallback w={w} />
          ),
      }}
    >
      {wellTop}
      <AnalyticBadge text="The layers and the sum are drawn from the same recipe you hear, locked in step and slowed down. Each row's color is its level." />
      {!tone.additiveReady && tone.engineReady ? (
        <Text style={styles.caption}>
          {__DEV__
            ? 'This engine build predates the additive generator — the drawing stays exact; install the newest dev build to HEAR each harmonic enter the tone.'
            : 'The harmonics do not play on this device, but the drawing is exact: change a layer’s level and watch the SUM change shape while its rate stays put.'}
        </Text>
      ) : null}
      <Text style={styles.caption}>
        H1, the fundamental (F0 on the readouts: the note itself), is at the BOTTOM; higher harmonics stack upward. Every layer is a pure
        sine at a whole-number multiple of {M11_F0} Hz — changing a harmonic's amplitude changes the
        TIMBRE, not the pitch, and its row color tracks the level (blue = quiet → red = loud).
      </Text>
      {wellBottom}
    </RackUnit>
  );
}
function M11Stage({ viz, w, k, amps, focused }: { viz: VizModule; w: number; k: number; amps: number[]; focused: boolean }) {
  const clock = viz.useVizClock(focused);
  return <viz.HarmonicStackerView clock={clock} width={w} scale={k} amps={amps} visHz={visHzFor(M11_F0)} />;
}

// ─── M12 — The Fourier principle: unmix a wave into its recipe ──────────────

const M12_RECIPES: { key: string; label: string; amps: number[]; blurb: string }[] = [
  { key: 'pure', label: 'PURE', amps: m11Amps([true, false, false, false, false, false]), blurb: 'The fundamental alone — one ingredient, nothing to unmix.' },
  { key: 'hollow', label: 'HOLLOW (odd)', amps: m11Amps([true, false, true, false, true, false]), blurb: 'Fundamental + odd harmonics only — the square-wave family. Hollow, woody, clarinet-ish.' },
  { key: 'bright', label: 'BRIGHT (all)', amps: m11Amps([true, true, true, true, true, true]), blurb: 'Every harmonic in the stack — the saw-wave family. The fullest, brightest recipe here.' },
];

function M12Rack({ viz, tone, focused, help, wellTop, wellBottom }: RackProps) {
  const [recipeIdx, setRecipeIdx] = useState(2);
  const [morph, setMorph] = useState(0.67); // UNMIX defaults to 67% separated (owner 2026-08-05)
  const recipe = M12_RECIPES[recipeIdx];
  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'morph',
      label: 'UNMIX',
      value: morph,
      onChange: setMorph,
      format: () => `${Math.round(morph * 100)}% separated`,
      formatShort: () => `${Math.round(morph * 100)}%`,
      helpKey: 'fourier_morph',
    },
    {
      kind: 'options',
      id: 'recipe',
      label: 'RECIPE',
      valueLabel: recipe.label,
      options: M12_RECIPES.map((r) => ({ id: r.key, label: r.label, blurb: r.blurb })),
      selectedId: recipe.key,
      onSelect: (id) => {
        const i = M12_RECIPES.findIndex((r) => r.key === id);
        if (i < 0) return;
        setRecipeIdx(i);
        if (tone.playing) tone.setAdditiveLive(M11_F0, M12_RECIPES[i].amps);
      },
      sticky: true, // A/B the recipes while the lens holds
      helpKey: 'fourier_morph',
    },
    ...(tone.additiveReady ? [playKey(tone, () => tone.playAdditive(M11_F0, recipe.amps, -20))] : []),
  ];
  return (
    <RackUnit
      initialParam="morph"
      params={params}
      onHelp={(k) => (k ? help(k) : undefined)}
      stage={{
        fullScreen: true, // the rack's ⤢ FULL SCREEN (legibility pass 2026-09-25)
        size: 'L',
        badge: 'ANALYTIC — THE WAVE TAKEN APART · SLOWED',
        onGuide: () => help('fourier_morph'),
        bezel: [
          // TONE cell dropped (M9 precedent): the PLAY key's LED already
          // reports a sounding voice, and the fourth cell truncated RECIPE —
          // the teaching readout — to "BRIGHT (a…" at 375.
          { k: 'RECIPE', v: recipe.label, flex: 1.4, helpKey: 'fourier_morph' },
          { k: 'UNMIX', v: `${Math.round(morph * 100)}%`, helpKey: 'fourier_morph' },
          { k: 'F0', v: `${M11_F0} Hz`, helpKey: 'fourier_morph' },
        ],
        render: (w, h) => (viz ? <M12Stage viz={viz} w={w} h={h} amps={recipe.amps} morph={morph} focused={focused} /> : <StageFallback w={w} />),
      }}
    >
      {wellTop}
      <AnalyticBadge text="The wave is taken apart exactly by the math: the wave and its ingredients travel (slowed); the spectrum holds still. To see real sound measured, use the RTA (real-time analyzer) and the spectrogram." />
      <Text style={styles.caption}>
        Fourier’s claim: ANY repeating pressure pattern — however jagged — is a stack of plain
        sines. Every analyzer in this app takes real signals apart the same way, live.
      </Text>
      {wellBottom}
    </RackUnit>
  );
}
function M12Stage({ viz, w, h, amps, morph, focused }: { viz: VizModule; w: number; h: number; amps: number[]; morph: number; focused: boolean }) {
  const clock = viz.useVizClock(focused);
  return (
    <View style={{ width: w, height: h, justifyContent: 'center' }}>
      <viz.FourierLensView clock={clock} width={w} height={h} amps={amps} morph={morph} visHz={visHzFor(M11_F0)} />
    </View>
  );
}

// ─── M13 — Why measurement tools exist: concept → the REAL tool ─────────────

const M13_TOOLS: { q: string; name: string; blurb: string; route: ToolRoute }[] = [
  { q: 'HOW LOUD IS IT IN THE ROOM?', name: 'SPL Meter', blurb: 'The level from the real mic, averaged over time through an A, C or Z filter (A follows the ear; Z is flat). Ears estimate; meters measure.', route: 'SplMeter' },
  { q: 'WHAT FREQUENCY IS THAT?', name: 'Tuner & Frequency Counter', blurb: 'Measures a steady tone’s exact frequency in Hz — and reads it musically as note, octave, and cents for tuning.', route: 'FrequencyCounter' },
  { q: 'WHAT’S THE RECIPE RIGHT NOW?', name: 'RTA', blurb: 'Live energy per frequency band — Module 12’s Fourier idea, measured.', route: 'Rta' },
  { q: 'HOW DOES IT CHANGE OVER TIME?', name: 'Spectrogram', blurb: 'Frequency vs time — sweeps, decays, harmonics appearing and fading.', route: 'SpectrogramLive' },
  { q: 'WHAT IS THE PRESSURE DOING?', name: 'Waveform', blurb: 'Module 7’s mic graph, captured live: real pressure over real time.', route: 'WaveformLive' },
  { q: 'HOW LONG DOES THE ROOM RING?', name: 'RT60', blurb: 'Clap — the decay is recorded and timed per octave band.', route: 'Rt60Live' },
  { q: 'WHAT DO I TEST WITH?', name: 'Signal Generator', blurb: 'Known tones, noise, sweeps and clicks — because a known source shows what the system does to sound.', route: 'SignalGen' },
];

function M13Rack({ viz, focused, help, wellTop, wellBottom, onTool }: RackProps) {
  return (
    <RackUnit
      // Reading module: the signal chain pins as an illustrative stage; the
      // tool cards are navigation (reading), so the dock stays empty.
      initialParam="none"
      params={[]}
      onHelp={(k) => (k ? help(k) : undefined)}
      stage={{
        fullScreen: true, // the rack's ⤢ FULL SCREEN (legibility pass 2026-09-25)
        size: 'S',
        badge: BADGE_CONCEPT,
        onGuide: () => help('tool_map'),
        bezel: [{ k: 'CHAIN', v: 'SOURCE → AIR → MIC', flex: 2, helpKey: 'tool_map' }],
        render: (w, h) => (viz ? <M13Stage viz={viz} w={w} h={h} focused={focused} /> : <StageFallback w={w} />),
      }}
    >
      {wellTop}
      {viz ? <ConceptBadge extra="SOURCE → AIR → MIC is the chain the tools below work with." /> : null}
      {/* Intro text ABOVE the list (owner 2026-08-05). */}
      <Text style={styles.caption}>
        Every card opens the REAL tool. Where a reading says dBFS · uncalibrated, it is a digital level
        that has not been checked against a reference meter. Ears adapt, compare and tire, but
        instruments hold steady. That is why these tools exist.
      </Text>
      {M13_TOOLS.map((t) => (
        <Pressable
          key={t.route}
          style={styles.toolCard}
          onPress={() => onTool(t.route)}
          onLongPress={() => help('tool_map')}
          accessibilityRole="button"
          accessibilityLabel={`Open ${t.name}`}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.toolQ}>{t.q}</Text>
            <Text style={styles.toolName}>{t.name}</Text>
            <Text style={styles.toolBlurb}>{t.blurb}</Text>
          </View>
          <Text style={styles.toolArrow}>›</Text>
        </Pressable>
      ))}
      {wellBottom}
    </RackUnit>
  );
}
function M13Stage({ viz, w, h, focused }: { viz: VizModule; w: number; h: number; focused: boolean }) {
  const clock = viz.useVizClock(focused);
  // The chain is a wide strip (speaker → air → mic). The rack's FULL SCREEN box
  // is a tall portrait, which stretched the cutaway into a thin slab; cap the
  // strip's height at 0.45 × its width and centre it (parity pass 2026-09-26).
  // On the glass (368 × 158) the cap does not engage — unchanged.
  const stripH = Math.min(h, Math.round(w * 0.45));
  return (
    <View style={{ width: w, height: h, justifyContent: 'center' }}>
      <viz.SignalPathView clock={clock} width={w} height={stripH} />
    </View>
  );
}

// ─── M14 — Graduation: the playground IS the module ─────────────────────────

const M14_RECAP = [
  '1 · Sound is a pressure wave in air',
  '2 · Speaker · air · graph — one event, three views',
  '3 · Compression & rarefaction around the resting line',
  '4 · Amplitude — the SIZE of the vibration',
  '5 · Frequency — the RATE of the vibration',
  '6 · Wavelength — low notes occupy meters of air',
  '7 · Time and space — two rulers, distance = speed × time',
  '8 · Pitch works in ratios — every octave is a doubling',
  '9 · Loudness ≠ amplitude — ears have a curve',
  '10 · Phase — alignment decides add or cancel',
  '11 · Harmonics — stacked sines give a sound its character',
  '12 · Fourier — every sound is a sum of sines',
  '13 · Tools measure what ears estimate',
];

function M14Rack({ viz, focused, help, wellTop, wellBottom }: RackProps) {
  return (
    <RackUnit
      // Graduation module: one last look at the centerpiece pins on the stage;
      // the recap reads in the well; the Playground door is the big green CTA.
      initialParam="none"
      params={[]}
      onHelp={(k) => (k ? help(k) : undefined)}
      stage={{
        fullScreen: true, // the rack's ⤢ FULL SCREEN (legibility pass 2026-09-25)
        size: 'L',
        badge: BADGE_CONCEPT,
        onGuide: () => help('speaker_cone'),
        bezel: [{ k: 'COURSE', v: 'COMPLETE — THE WHOLE MODEL', flex: 2 }],
        render: (w, h) =>
          viz ? (
            <FitStage w={w} h={h} natural={THREE_WINDOW_NATURAL}>
              {(vw, k) => <viz.ThreeWindowView width={vw} scale={k} visHz={visHzFor(220)} amp={0.75} running={focused} />}
            </FitStage>
          ) : (
            <StageFallback w={w} />
          ),
      }}
    >
      {wellTop}
      {viz ? <ConceptBadge extra="The whole model, one last look." /> : null}
      <Text style={styles.comingHead}>YOU BUILT THE WHOLE MODEL</Text>
      {M14_RECAP.map((c) => (
        <Text key={c} style={styles.comingRow}>
          {c}
        </Text>
      ))}
      <Text style={styles.body}>
        OPEN THE PLAYGROUND for every control from this course on one screen, driving every
        view at once — waveform, spectrum, air, cone, level. Change anything and watch every
        view follow.
      </Text>
      {/* The OPEN THE PLAYGROUND button is NOT here any more — it renders from
          wellBottom, after the course checks. See the note there. */}
      {wellBottom}
    </RackUnit>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// The steps

type Step = {
  key: string;
  tag: string;
  title: string;
  paras: string[];
  Rack: (p: RackProps) => React.JSX.Element;
  check?: CheckSpec;
  /** Cumulative retrieval (M14): several checks rendered in sequence. The
   *  recap alone was a passive re-read — the weakest consolidation form. */
  checks?: CheckSpec[];
};

/** Does the module carry a CHECK YOURSELF card (its "done" is then the card)? */
function moduleHasCheck(s: Step | undefined): boolean {
  return !!s && (!!s.check || (s.checks?.length ?? 0) > 0);
}

const STEPS: Step[] = [
  {
    key: 'm1',
    tag: 'MODULE 1',
    title: 'WHAT IS SOUND?',
    paras: [
      'Sound is a pressure wave, usually in air. It is not electricity, a waveform, a speaker or a graph.',
      'Air molecules repeatedly squeeze together (compression) and spread apart (rarefaction). Those pressure changes travel outward until they reach your ears.',
      'Watch the particles: each one only rocks back and forth around its home. The PATTERN of squeezes is what travels — the air itself stays put.',
      // G1 module 1 (lab fix round 2026-11-14): "FREQ ×4 while MODEL ×1.8,
      // unexplained" — visHzFor is a slowed, squeezed (log) speed on purpose.
      'FREQ is the real tone’s frequency. MODEL is how fast the drawing rocks: slowed far down, with the differences between pitches made smaller, so every pitch stays watchable. From MID to HIGH, FREQ goes ×4 (220 → 880 Hz) but MODEL only about ×1.8. The direction is real (higher pitch, faster rocking); the size of the jump is not.',
    ],
    Rack: M1Rack,
    check: {
      question: 'A clap reaches you across a room. What actually crossed the room?',
      options: [
        'The air near the clap traveled across to your ear',
        'A pattern of pressure changes — each molecule only rocked in place',
        'Tiny sound particles thrown off by the clapping hands',
      ],
      why: { 0: 'Watch a pink tracer dot: it rocks around its mark and never travels toward the ear.', 2: 'Hands throw nothing off. The dots show the same air rocking in place while the squeeze moves on.' },
      correctIdx: 1,
      reveal:
        'The PATTERN travels; the air stays put. Watch the particle window: every molecule rocks around its home while the squeeze marches across the room. The most common misconception about sound is that the air itself travels, and everything in this course builds on knowing that it does not.',
      wrongHint: 'Watch one particle in the window above. Does it ever leave its neighborhood?',
    },
  },
  {
    key: 'm2',
    tag: 'MODULE 2',
    title: 'THREE WAYS TO VIEW SOUND',
    paras: [
      'The same sound can be pictured three ways: the SPEAKER that makes it, the AIR that carries it, and the GRAPH engineers draw of it.',
      'These are three views of ONE phenomenon, at the same moment: the cone pushes, the air squeezes, the graph plots the squeeze.',
      'The wavy line is NOT the shape of the sound. It is a graph of PRESSURE: here, the pressure all along the air at one moment, lined up with the dots above. Mistaking the graph for the shape of the sound causes a lot of confusion later, so settle it now.',
    ],
    Rack: M2Rack,
    check: {
      question: 'Is the wavy line the shape sound makes in the air?',
      options: [
        'Yes — sound ripples through air in a wave shape',
        'No — it is a graph of pressure, not a picture of the air',
      ],
      why: { 0: 'Look at the dots above the graph: the air only squeezes and spreads. Nothing in the air is curved like the line.' },
      correctIdx: 1,
      reveal:
        'The line is a GRAPH — how far the pressure sits above or below normal, drawn here along the air at one moment (Module 7 shows the other way: one point, over time). In the air itself, molecules just move back and forth along the direction of travel (the particle window above). Nothing in the air is ever shaped like the line.',
      wrongHint: 'Look at the particle window — do you see anything wave-SHAPED in the air?',
    },
  },
  {
    key: 'm3',
    tag: 'MODULE 3',
    title: 'COMPRESSION & RAREFACTION',
    paras: [
      'Slide STRENGTH. A stronger vibration packs the molecules closer on every squeeze (compression) and spreads them thinner on every stretch (rarefaction).',
      'Pressure above the room’s resting pressure is POSITIVE. Below it is NEGATIVE. The resting level — atmospheric pressure — is the graph’s zero line.',
      'Keep this picture in mind: a microphone has a tiny surface that moves with these pressure swings. Every mic you will ever use works this way.',
    ],
    Rack: M3Rack,
  },
  {
    key: 'm4',
    tag: 'MODULE 4',
    title: 'AMPLITUDE',
    paras: [
      'A small vibration makes a quiet sound. A large vibration makes a loud sound. The size of the vibration is called AMPLITUDE.',
      'Slide AMPLITUDE and watch everything move together: the cone travels farther, the squeezes get denser, the graph gets taller, and the level rises — four views of one number.',
      'Amplitude is the SIZE of the vibration, not its rate. Rate is a different property — that is the next module.',
    ],
    Rack: M4Rack,
    check: {
      question: 'To make a LOUDER sound at the SAME pitch, the speaker cone must…',
      options: [
        'Move back and forth MORE OFTEN each second',
        'Move back and forth FARTHER',
        'Move physically closer to your ear',
      ],
      why: { 0: 'How often it moves is the rate, which is pitch (Module 5). Slide AMPLITUDE and watch how far the cone travels.', 2: 'The speaker stays where it is. Slide AMPLITUDE and watch what changes in the cone’s swing.' },
      correctIdx: 1,
      wrongHint: 'Slide AMPLITUDE and watch the cone: what changes — how OFTEN it moves, or how FAR?',
      reveal:
        'Farther = bigger pressure swings = louder. Moving back and forth MORE OFTEN squeezes the air more times each second — that changes the PITCH, so it is no longer the same note. (Getting closer does sound louder, but the speaker itself isn’t making a louder sound.)',
    },
  },
  {
    key: 'm5',
    tag: 'MODULE 5',
    title: 'FREQUENCY',
    paras: [
      'Amplitude was the SIZE of the vibration. Frequency is its RATE: how many complete back-and-forth cycles happen each second, counted in hertz (Hz).',
      'Both sources on the display are identical except for one number. Watch the orbit dials — one lap is one cycle. B simply completes its cycles more often.',
      'A faster rate packs the compressions closer together in time. You hear that as a HIGHER pitch. The size of the vibration stays the same. Only the rate changes.',
    ],
    Rack: M5Rack,
    check: {
      question: 'To raise the PITCH of a sound, the source must…',
      options: [
        'Vibrate back and forth FARTHER',
        'Vibrate back and forth MORE OFTEN each second',
        'Push more air with each cycle',
      ],
      why: { 0: 'A bigger swing was amplitude, back in Module 4. Watch the two orbit dials here instead.', 2: 'More air per cycle is a bigger push, which makes it louder. Count how many laps B makes for each lap of A.' },
      correctIdx: 1,
      reveal:
        'Pitch follows the RATE — cycles per second (Hz). Vibrating farther makes it LOUDER (that was Module 4). Two properties, two knobs: size = amplitude (mostly loudness), rate = frequency (pitch).',
      wrongHint: 'Which module was about the SIZE of the vibration? This one is about something else.',
    },
  },
  {
    key: 'm6',
    tag: 'MODULE 6',
    title: 'WAVELENGTH',
    paras: [
      'A wave has a rate, and it also takes up SPACE. While one compression travels away at 343 m/s, the next is already being made behind it. The distance between them is the wavelength, λ.',
      'λ = speed ÷ frequency. One wave of a 55 Hz bass note is over six meters long, too long to fit in most bedrooms. One wave at 5 kHz, up in the highs, is about seven centimeters long.',
      'This is why bass behaves so differently: it wraps around obstacles, piles up in room corners, and needs big speaker drivers. Slide FREQ and watch how many meters of air one wave takes up.',
    ],
    Rack: M6Rack,
    check: {
      question: 'A 55 Hz wave is ~6 m long. Your eardrum is ~1 cm across. How can you hear it at all?',
      options: [
        'The whole 6 m wave squeezes into the ear canal',
        'The ear reads the pressure changes ARRIVING AT ONE POINT, over time',
        'You can’t — subwoofers are felt, not heard',
      ],
      why: { 0: 'Look at the person on the display: the wave runs right past and never fits inside an ear.', 2: 'You do hear 55 Hz; the ear is just less sensitive there (Module 9). Look at the person on the display. What reaches the ear at that one spot?' },
      correctIdx: 1,
      wrongHint: 'Look at the person on the display. The whole wave never enters an ear, only the pressure at that one spot, moment by moment.',
      reveal:
        'The ear never needs the whole wave — it sits at one point and rides the pressure swings as they PASS (Module 3’s microphone picture). The wave does not have to fit inside the ear for you to hear it.',
    },
  },
  {
    key: 'm7',
    tag: 'MODULE 7',
    title: 'ONE WAVE, TWO QUESTIONS',
    paras: [
      // FO-01: the recording view first, the room second, as the display now shows them.
      'THE MIC’S OUTPUT is measured at the mic only. The mic cannot see the room — it only feels the pressure rise and fall where it stands. Its signal goes into MIC INPUT and is drawn at the NOW line, with the newest sound at the right. The graph’s ruler is in milliseconds. This is the wavy line every recording screen shows: a WAVEFORM. Physics, math and electronics use the same word for a graph of something over time. You will meet it most in a DAW (recording software).',
      'Why does it slide LEFT? Because this view is RECORDING, live — exactly what a DAW does when the view follows the playhead (the moving play position): new sound lands at the pinned NOW line and everything older slides left. Freeze it and read it like a finished track: left = earlier, right = later.',
      'THE ROOM is measured everywhere at once, like a photo taken with a camera flash: it catches the compressions on their way from the speaker at 343 m/s. To see it, tap SAME WAVE, IN THE ROOM. Its ruler is meters. The ringed microphone standing in it is the ONE point the lower graph listens to: follow its cable down into MIC INPUT.',
      'Freeze, then drag the PROBE. The crests pair up. The crest the mic drew one period ago (one full cycle, 4.5 ms at 220 Hz) has now traveled exactly one wavelength (1.56 m) past the mic. At every point, distance = speed × time ties the two rulers together.',
    ],
    Rack: M7Rack,
    check: {
      question: 'On a studio waveform display, the horizontal axis is…',
      options: ['Distance through the air, in meters', 'Time, in seconds', 'Frequency, low to high'],
      why: { 0: 'Distance through the air is what the ROOM picture shows. Check which ruler the mic’s own graph uses.', 2: 'Low to high is a spectrum’s axis (Module 12). Freeze and read the lower graph’s ruler.' },
      correctIdx: 1,
      wrongHint: 'Freeze the display and drag the PROBE: which ruler does the LOWER graph read — meters, or milliseconds?',
      reveal:
        'A waveform display is a microphone’s diary: pressure at ONE point plotted over TIME. The space picture exists too — but no ordinary meter shows it. (Frequency on the x-axis is a different tool entirely: the analyzer.)',
    },
  },
  {
    key: 'm8',
    tag: 'MODULE 8',
    title: 'PITCH vs FREQUENCY',
    paras: [
      'Frequency is the measured number. PITCH is what you hear, and your hearing goes by RATIO: how many times higher a note is, not how many hertz higher.',
      'Going from 110 to 220 Hz adds 110 Hz. Going from 440 to 880 Hz adds 440 Hz. The amounts are different, yet both sound like exactly the same step: one octave, a doubling.',
      'The spiral shows that fact: one full turn is one octave, which is ×2 in frequency. Equal musical steps are equal turns around the spiral, while the jumps in Hz get bigger and bigger. This is why every analyzer offers a log axis (equal space for each doubling).',
    ],
    Rack: M8Rack,
    check: {
      question: '220 to 440 Hz and 440 to 880 Hz sound like the SAME size step because…',
      options: [
        'They both add the same number of hertz',
        'Hearing works in RATIOS — both are a doubling (×2)',
        'The ear can’t tell high frequencies apart',
      ],
      why: { 0: 'Going from 220 to 440 adds 220 Hz, but going from 440 to 880 adds 440 Hz. The steps are different in hertz, yet they sound the same.', 2: 'The ear tells high notes apart well. Look at where each doubling lands on the spiral.' },
      correctIdx: 1,
      wrongHint: 'Drag the spiral one full turn from 220, then one more full turn. Did both turns add the same number of hertz?',
      reveal:
        'Both steps are ×2 — one octave each. The ear compares ratios, which is a logarithmic response. That single fact explains octaves, why frequency axes are drawn on a log scale, and why a 200 Hz step is large near 100 Hz and almost nothing near 10 kHz.',
    },
  },
  {
    key: 'm9',
    tag: 'MODULE 9',
    title: 'LOUDNESS vs AMPLITUDE',
    paras: [
      'Module 4 said bigger amplitude = louder. True — for one frequency at a time. Across frequencies, the ear applies its own hidden curve.',
      'The COLORED curve is what you actually hear: it peaks at a few kHz, where the ear picks up the detail in speech, and falls off steeply toward the lows. Its color is read off the loudness scale at the left, so warm = loud, cool = faint.',
      // FO-03 (a line in, a line out): the plain dB line in; this paragraph shortened.
      DB_LINE,
      'Sweep the frequency WITHOUT touching the level: the amplitude stays fixed while the loudness changes. Amplitude is physics; loudness is perception.',
    ],
    Rack: M9Rack,
    check: {
      question: 'A tone at 80 Hz and a tone at 1 kHz reach your ear with the SAME amplitude (the same pressure swing). Why does the 80 Hz tone sound quieter?',
      options: [
        'Low frequencies carry less energy',
        'The ear is simply less sensitive at low frequencies',
        'It doesn’t — equal amplitude always means equal loudness',
      ],
      why: { 0: 'The same pressure swing carries the same push. Watch SEND: it never moves when only FREQ changes.', 2: 'Sweep FREQ with LEVEL untouched: SEND stays put while HEARD moves.' },
      correctIdx: 1,
      wrongHint: 'Sweep FREQ with LEVEL untouched: SEND never moves, but HEARD does. What does that tell you?',
      reveal:
        'The energy is the same. What differs is how sensitive your ear is at each frequency. Its sensitivity drops toward the lows, so equal amplitude is not equal loudness. This is why quiet playback loses bass first, and why “turn it up until it sounds right” changes the whole tonal balance.',
    },
  },
  {
    key: 'm10',
    tag: 'MODULE 10',
    title: 'PHASE — ADD OR CANCEL',
    paras: [
      'Phase is WHERE in its cycle a wave is, measured in degrees. You cannot hear the phase of one steady tone by itself. But sounds almost always meet other sounds.',
      'When two copies of the same wave meet, phase decides what happens. Aligned (0°), they ADD up to double the size. Opposed (180°), they CANCEL: pressure up meets pressure down, and the air there does not move.',
      'Slide PHASE and watch the sum. This one idea is how noise-canceling headphones work. It also explains hollow-sounding mic pairs, comb filtering (evenly spaced dips across the frequencies), and why subwoofer placement matters.',
    ],
    Rack: M10Rack,
    check: {
      question: 'Two IDENTICAL waves meet at 180°. The result is…',
      options: [
        'Twice as loud — two waves is more sound',
        'Silence — every push meets an equal pull',
        'The pitch drops one octave',
      ],
      why: { 0: 'Two waves add only when they line up. At 180° watch what the SUM line does.', 2: 'Phase never changes the rate. The frequency in the readouts stays where it was.' },
      correctIdx: 1,
      reveal:
        'At 180° every compression lands on an equal rarefaction: the sum is zero — silence from two real sounds. (The energy isn’t destroyed; in real rooms it moves to places where the waves line up.) When the same pair is aligned instead, it adds up to double the size.',
      wrongHint: 'Look at the SUM line at 180°. What happened to it?',
    },
  },
  {
    key: 'm11',
    tag: 'MODULE 11',
    title: 'HARMONICS',
    paras: [
      'Why don’t a piano and a trumpet playing the same note sound the same? Same pitch, same loudness — different CHARACTER. The answer is harmonics.',
      'Most pitched sounds are not one single sine (a smooth, pure wave). They are a family: the fundamental (the lowest one) plus whole-number multiples (2×, 3×, 4×…), each a pure sine with its own strength.',
      'Build it yourself: stack layers and listen. The pitch NEVER moves, because H2 at 440 Hz is a multiple of 220 Hz. Only the character gets richer. That character is called timbre, and the harmonics are its recipe.',
    ],
    Rack: M11Rack,
    check: {
      question: 'Adding harmonics to a 220 Hz fundamental changes the sound’s…',
      options: ['Pitch — more harmonics, higher note', 'Character (timbre) — the pitch stays at 220 Hz', 'Speed through the air'],
      why: { 0: 'Watch F0 in the readouts while you raise H2 and H3: does it move?', 2: 'Sound travels at one speed for every note. Watch the SUM: its shape changes, its rate does not.' },
      correctIdx: 1,
      wrongHint: 'Turn H2 and H3 up and watch the readouts: does F0 ever move off 220 Hz?',
      reveal:
        'The harmonics are MULTIPLES of 220, so the pattern still repeats 220 times a second — the pitch holds. What changes is the SHAPE of each cycle: the tone’s character. A trumpet is “brighter” than a flute because its recipe holds more strong upper harmonics.',
    },
  },
  {
    key: 'm12',
    tag: 'MODULE 12',
    title: 'THE FOURIER PRINCIPLE',
    paras: [
      'Module 11 built complex tones by adding sines at multiples of one frequency. Fourier’s theorem goes the other way: any repeating pattern — however jagged — can be taken apart into plain sines at whole-number multiples of its repeat rate (its harmonics). The fit is exact — though sharp corners need an endless list of them.',
      'That means every sound has two complete descriptions: the waveform (pressure over time) and the SPECTRUM (which sines, how strong, and how they line up in time). Same information, two views.',
      'Slide UNMIX to pull this wave apart into its ingredient list. The analyzers and spectrograms in the app’s measuring tools do this same job live, on real sound from the mic.',
    ],
    Rack: M12Rack,
    // Owner 2026-09-13, on the Pixel: this check "asks about a spectrum
    // analyizer but one is not shown and the user has never seen one before —
    // maybe change the question instead of adding the RTA." Right on both
    // counts: nothing in these twelve modules has drawn an analyser, so the old
    // question tested recall of a tool rather than understanding of Fourier, and
    // its wrongHint pointed at "lines" the learner could not find on screen.
    // Asked now about UNMIX — the control they just rode, on this stage — the
    // same idea is testable from what is actually in front of them.
    check: {
      question:
        'Imagine a 220 Hz tone that UNMIX separates into parts at 220, 440 and 660 Hz. What does that tell you?',
      options: [
        'Three separate sounds got mixed together by mistake',
        'ONE tone made of sines at whole multiples of 220 Hz: its harmonics',
        'UNMIX added new frequencies that were not there before',
      ],
      why: { 0: 'There is only one tone here. Pick PURE and slide UNMIX: does one plain sine split?', 2: 'UNMIX only shows what is already inside. Set RECIPE to PURE and count the parts.' },
      correctIdx: 1,
      wrongHint:
        'Set the RECIPE to PURE and slide UNMIX again: how many parts does one plain sine come apart into?',
      reveal:
        'UNMIX does not add or remove anything — it shows what was always there. 220 · 440 · 660 is a whole-number family: the signature of ONE 220 Hz tone with its harmonics (Module 11). That list of ingredients is called the SPECTRUM, and reading one is reading a recipe.',
    },
  },
  {
    key: 'm13',
    tag: 'MODULE 13',
    title: 'WHY MEASUREMENT TOOLS EXIST',
    paras: [
      'You now know the model: air, amplitude, frequency, wavelength, phase, harmonics and spectra. One problem remains: your ears ADAPT. They get tired, and they get used to what they hear. Instruments hold steady.',
      'Every question this course raised has a tool that answers it with a number. Each card below opens the real one — live mic, real measurements.',
      'Tools don’t replace your ears; they give you something steady to check them against. The meter gives you the number, and the model tells you what the number means.',
    ],
    Rack: M13Rack,
    check: {
      question: 'A level meter in this app reads −12 dBFS. What is that a measurement of?',
      options: [
        'The loudness your ear experiences right now',
        'The sound pressure in the room, in dB SPL',
        'Digital level against full scale, not calibrated loudness',
      ],
      why: { 0: 'The app cannot know what your ear experiences: that depends on your volume, speakers and hearing.', 1: 'dB SPL needs a calibrated microphone in the room. This meter reads the digital signal only.' },
      correctIdx: 2,
      wrongHint: 'Could a meter inside the app know how loud your ROOM is without a calibrated mic? What can it actually measure?',
      reveal:
        'dBFS is DIGITAL level: distance below the converter’s full scale (the most the digital system can hold). It is not SPL and not loudness (Module 9 showed loudness needs the ear’s curve). When a reading is not calibrated, this app says so (dBFS · uncalibrated), because a number you misread is worse than no number.',
    },
  },
  {
    key: 'm14',
    tag: 'MODULE 14',
    title: 'THE FULL PLAYGROUND',
    paras: [
      'The thirteen modules so far make one picture: a speaker moves, air squeezes and stretches, and a graph describes it. You now know what each property means: size, rate, spacing, alignment and recipe.',
      'This last module has no new lesson, only three course checks. After them, OPEN THE PLAYGROUND puts the whole course on one screen: the sound, the air and the graphs all together. Try things and see what happens.',
    ],
    Rack: M14Rack,
    // Cumulative retrieval (learning pass 2026-08-31): the recap alone was a
    // passive re-read. Three questions spanning the whole course — the size/rate
    // contrast (M4/M5), the time-axis correction (M7) and timbre-vs-pitch
    // (M11) — sit before the Playground door, so consolidation happens at the
    // exact moment the course hands over the keys.
    checks: [
      {
        question: 'Course check 1 — to make a sound LOUDER you change one thing; to make it HIGHER you change another. Which pair is right?',
        options: [
          'Louder = vibrate farther · Higher = vibrate more often',
          'Louder = vibrate more often · Higher = vibrate farther',
          'Both come from pushing more air per cycle',
        ],
        why: { 1: 'That swaps them. Module 4 changed the size of the swing; Module 5 changed how often it repeats.', 2: 'Pushing more air is only half the story. Modules 4 and 5 changed two different things.' },
        correctIdx: 0,
        reveal:
          'SIZE of the vibration mostly sets loudness (Module 4); RATE of the vibration is pitch (Module 5). They are separate: in Module 4 you changed the size and the rate stayed put, and in Module 5 you changed the rate and the size stayed put.',
        wrongHint: 'Modules 4 and 5 go together: AMPLITUDE changed one thing, and FREQ B changed the other. Which was which?',
      },
      {
        question: 'Course check 2 — a studio waveform slides by on screen. Reading it left to right, you are moving through…',
        options: ['Space — meters across the room', 'Time — earlier to later', 'Frequency — low notes to high'],
        why: { 0: 'Space was the ROOM picture in Module 7. A recording screen draws what the mic heard, moment by moment.', 2: 'Low to high is a spectrum’s axis (Module 12), not a waveform’s.' },
        correctIdx: 1,
        reveal:
          'The waveform is a diary of pressure AT THE MIC: left is earlier, right is later (Module 7). The room view is the one drawn in meters — and distance = speed × time ties the two rulers together.',
        wrongHint: 'In Module 7 you froze the display and dragged the PROBE across two rulers. Which ruler did the mic’s own graph use?',
      },
      {
        question: 'Course check 3 — you stack harmonics onto a 220 Hz fundamental. What changes, and what stays put?',
        options: [
          'The pitch rises; the character stays the same',
          'The character (timbre) changes; the pitch stays at 220 Hz',
          'Both rise together',
        ],
        why: { 0: 'In Module 11, F0 never left 220 Hz while the layers changed.', 2: 'Watch F0 in Module 11: one thing changed and one stayed put.' },
        correctIdx: 1,
        reveal:
          'Harmonics are the RECIPE (Modules 11–12): they set the sound’s character while the repeat rate (220 times a second) keeps the pitch. Module 12 showed the same thing in reverse: one tone came apart into many sine ingredients.',
        wrongHint: 'In Module 11 you moved H2 and H3 up and down. Did F0 in the readouts ever leave 220 Hz?',
      },
    ],
  },
];

if (__DEV__ && STEPS.length !== FOUNDATIONS_STEP_COUNT) {
  // units.ts can't import STEPS (it feeds the boot-loaded completion store,
  // which must stay React-free) — this keeps the two counts honest.
  throw new Error(
    `Foundations step count drifted: STEPS has ${STEPS.length}, units.ts says ${FOUNDATIONS_STEP_COUNT}. ` +
      'Update FOUNDATIONS_STEP_COUNT in src/screens/lab/foundations/units.ts.',
  );
}

// ─────────────────────────────────────────────────────────────────────────────

export function FoundationsCourseScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [step, setStep] = useState(0);
  // No-account (anonymous) users always OPEN a lab at the first step and never
  // resume a later one after an app close (owner 2026-08-12): their place is
  // neither restored nor persisted. A registered account (free/academy/lapsed)
  // resumes as before. Ref so the async restore/persist below reads the CURRENT
  // tier, never a stale closure. (Gate on entitlement, not caps — the dev
  // academy-lock bypass forces caps only, so this stays correct in dev.)
  const { entitlement, resolved } = useEntitlement();
  // `resolved` REQUIRED (entitlement roll-out 2026-09-11): the provider boots
  // at 'anonymous', and the restore effect below runs on MOUNT — so without it
  // a signed-in user reopening this lab was treated as a guest and dumped back
  // on the first lesson instead of the page they left off on. Unknown ⇒ not a
  // guest; the real guest rule applies the moment the tier is known.
  const noAccountRef = useRef(resolved && entitlement === 'anonymous');
  noAccountRef.current = resolved && entitlement === 'anonymous';
  // Collapsible intro TEXT (owner 2026-08-05) — the paragraph block at the top
  // of every module's well can be hidden; the pinned display never moves.
  const [textOpen, setTextOpen] = useState(true);

  const [gate] = useState<EngineState>(() => {
    if (!ApeDsp.isAvailable()) return 'absent';
    return ApeDsp.engineVersion() >= 2 ? 'idle' : 'spike';
  });
  const engineReady = gate === 'idle';
  const tone = useCourseTone(engineReady);
  const viz = useMemo(() => requireViz(), []);
  // Freeze all Skia animation when the course is not the focused screen
  // (native-stack keeps it mounted under the pushed Playground).
  const focused = useIsFocused();

  // Per-control help (owner request 2026-07-26) — the two-tier "what it does"
  // popup, shared with every lab. Bezel/dock long-presses route here too.
  const [lessonKey, setLessonKey] = useState<string | undefined>(undefined);
  const [lessonOpen, setLessonOpen] = useState(false);
  const help = useCallback((key: string) => {
    setLessonKey(key);
    setLessonOpen(true);
  }, []);

  // Resume where the student left off (device-local; freely open, not graded).
  // The restore is DROPPED if the student already navigated before the stored
  // step loaded — their tap wins over the stored position.
  const navigatedRef = useRef(false);
  // Wait for `resolved` before restoring (bug pass 3 2026-09-30, the PagedLab
  // rule): a read that landed while the tier was still unknown saw
  // noAccountRef false, so a signed-out device resumed the PREVIOUS account's
  // step. `resolved` flips once, bounded — a member is never held.
  useEffect(() => {
    if (!resolved) return;
    let alive = true;
    void stepStore.hydrate().then(() => {
      if (!alive) return;
      if (navigatedRef.current) return; // the user's own tap already won
      if (noAccountRef.current) return; // no account: always begin at the first step
      if (!stepStore.isHydrated()) return; // the read failed: nothing to resume
      const n = stepStore.get();
      if (n != null && n > 0 && n < STEPS.length) {
        tone.stop(); // never carry a step-0 tone into the resumed step
        setStep(n);
      }
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolved]);
  /** Nav lock (bug hunt 2026-09-29): a double-tap on NEXT at module 13/14 ran
   *  the second tap after the re-render, where the button was already FINISH —
   *  and left the module. The strip's own 400 ms tap lock (useLabNav) covers
   *  START / PREV / NEXT / FINISH / CONTENTS; this stamp keeps goTo itself
   *  safe for the end screen's jump links and PRACTISE AGAIN. */
  const lastNavAtRef = useRef(0);
  const goTo = useCallback(
    (n: number) => {
      if (Date.now() - lastNavAtRef.current < 400) return;
      lastNavAtRef.current = Date.now();
      navigatedRef.current = true;
      tone.stop(); // each step owns its own sound — never carries over
      setEnding(false);
      setStep(n);
      // Persist the place only for registered accounts — guests never resume.
      if (!noAccountRef.current) void stepStore.set(n);
    },
    [tone],
  );

  // R6c: mark each course step viewed → the Foundations of Sound lab completes
  // once all modules have been seen. The unit set is ALSO declared statically in
  // units.ts (which the boot-loaded store reads, so an offline completion is
  // retried at launch); this call keeps the runtime registration for the in-lab
  // re-check. The dev guard above keeps the two counts honest.
  useEffect(() => {
    registerLabUnits(FOUNDATIONS_LAB_KEY, FOUNDATIONS_UNITS);
  }, []);
  // "DONE = WORK DONE" (owner's decision 1, 2026-11-14): a module counts when
  // its CHECK YOURSELF card(s) are answered right (CheckCreditScope below),
  // not when it is opened. Module 3 has no card: it counts when the learner
  // moves on from it with NEXT (forwardCredits). Credit already stored is
  // never touched; only new credit follows this rule.
  const creditStep = useCallback((i: number) => markLabUnit(FOUNDATIONS_LAB_KEY, String(i)), []);

  /**
   * THE LAST MODULE ENDS ON THE WHAT'S-LEFT SCREEN (owner 2026-09-29: "every
   * lab ends with a 'what's left' screen"; keep credit, always allow a redo).
   * DONE ✓ on Module 14 used to just go back. It now swaps LabEndScreen in for
   * the rack: every module not yet credited (af_foundations units), a jump to
   * each, PRACTISE AGAIN from Module 1 (clears nothing) and DONE.
   */
  const [ending, setEnding] = useState(false);
  const banked = useLabClearedUnits(FOUNDATIONS_LAB_KEY);
  // A failed read of the banked units is said, never shown as all left (owner 2026-10-03, "do 2").
  const progressUnreadable = useLabCompletionUnreadable();
  const finish = useCallback(() => {
    tone.stop();
    setEnding(true);
  }, [tone]);
  const unEnd = useCallback(() => setEnding(false), []);
  // The shared lab strip (kit/LabNavBar, owner 2026-09-30): [⏮] [‹ PREV]
  // MODULE n / 14 ▾ [NEXT ›]. Stop-on-leave stays in goTo / finish; the hook
  // only decides which to call. PREV from WHAT'S LEFT returns to Module 14.
  const navUnits = useMemo(
    () => STEPS.map((st, i) => ({ id: String(i), title: st.title, done: banked.has(String(i)) })),
    [banked],
  );
  // A module with no CHECK YOURSELF card counts when the learner moves on from
  // it to the next one (the reading-page rule); a jump elsewhere does not.
  const goCredit = useCallback(
    (n: number) => {
      if (n === step + 1 && !moduleHasCheck(STEPS[step])) creditStep(step);
      goTo(n);
    },
    [step, goTo, creditStep],
  );
  const finishCredit = useCallback(() => {
    if (!moduleHasCheck(STEPS[step])) creditStep(step);
    finish();
  }, [step, finish, creditStep]);
  const nav = useLabNav({ units: navUnits, index: step, ending, go: goCredit, finish: finishCredit, unEnd });

  const s = STEPS[step];
  const openPlayground = useCallback(() => {
    tone.stop();
    // `pop: true` (toddler P1 2026-12-01): the Playground links back here, so
    // a Playground already under this screen is gone BACK to. React
    // Navigation 7's navigate pushed a duplicate: Course → Playground →
    // Course → Playground… each a live lab, and BACK walked through them all.
    navigation.navigate('FoundationsPlayground', undefined, { pop: true });
  }, [navigation, tone]);
  // M13 — each concept card opens the REAL measurement tool.
  const goTool = useCallback(
    (r: ToolRoute) => {
      tone.stop();
      navigation.navigate(r);
    },
    [navigation, tone],
  );

  // M7 predict-first lives HERE because the screen composes the prose and the
  // check — both contain the answer, so they render only after the learner has
  // committed a prediction on the stage (learning pass 2026-08-31).
  const [m7Predicted, setM7Predicted] = useState<null | 'time' | 'space'>(null);
  const spoilerGated = s.key === 'm7' && m7Predicted == null;

  // The reading column the module racks wrap: gate + tag + title + collapsible
  // paragraphs above the module's own captions…
  const wellTop = (
    <>
      {/* Before a guest begins (owner 2026-10-04): a popup once per session;
          in Low-Light the same words inline here, inside the well — never
          between the nav row and the rack (owner 2026-09-13). */}
      <GuestStartReminder activity={`lab:${FOUNDATIONS_LAB_KEY}`} />
      {!engineReady ? <EngineGate state={gate} /> : null}
      {tone.error ? <Text style={[styles.body, { color: '#ff6b5e' }]}>{tone.error}</Text> : null}
      <Text style={styles.tag}>{s.tag}</Text>
      <View style={styles.titleRow}>
        <Text style={[styles.stepTitle, { flex: 1 }]}>{s.title}</Text>
        {/* Reveal toggle for the intro TEXT only — collapse it and the dock
            rides up under the remaining content (RackUnit well behavior). */}
        <Pressable
          onPress={() => setTextOpen((v) => !v)}
          hitSlop={{ top: 14, bottom: 14, left: 12, right: 12 }}
          accessibilityRole="button"
          accessibilityLabel={textOpen ? 'Hide the description text' : 'Show the description text'}
        >
          <Text style={styles.textToggle}>{textOpen ? '▾ TEXT' : '▸ TEXT'}</Text>
        </Pressable>
      </View>
      {textOpen && !spoilerGated
        ? s.paras.map((p, i) => (
            <Text key={i} style={styles.body}>
              {p}
            </Text>
          ))
        : null}
      {spoilerGated ? (
        <Text style={styles.body}>Tap your answer on the display above first. Then the explanation opens here.</Text>
      ) : null}
    </>
  );
  // …and the checks below them. The way forward at the end of the well is the
  // shared LabNextButton ("NEXT: <module> ›" / FINISH), which every RackUnit
  // appends after its children under the LabNavProvider — right after OPEN
  // THE PLAYGROUND on Module 14. The old bottom BACK / NEXT pair is gone
  // (owner 2026-09-30: one navigation, the strip).
  const wellBottom = (
    <>
      {s.check && !spoilerGated ? <CheckQuestion key={s.key} spec={s.check} /> : null}
      {s.checks ? s.checks.map((c, i) => <CheckQuestion key={`${s.key}-${i}`} spec={c} />) : null}
      {/* Owner 2026-09-13: "credit for the lab should be at the end of the module
          not in the middle." This button is the route to the lab's credit — the
          Playground is where LabReviewButton lives — and it was rendering inside
          M14's body, ABOVE the three course checks. That put "go somewhere else"
          in front of the retrieval the module ends on, so the last thing asked of
          a learner sat behind an exit. It now renders after the checks and
          immediately before the well's NEXT / FINISH, which is the end of the
          module. */}
      {step === STEPS.length - 1 ? (
        <GlassButton label="OPEN THE PLAYGROUND" tint="green" height={52} fontSize={14} onPress={openPlayground} />
      ) : null}
    </>
  );

  return (
    <LabNavProvider value={nav}>
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      <ScreenGuideHost resetKey={ending ? 'end' : spoilerGated ? 'm7-cover' : s.key}>
      {/* The shared lab header (kit/LabNavBar, 2026-09-30): ‹ leaves the lab.
          The ⓘ explains the screen in view: the module, Module 7's
          predict-first cover (a guide that never gives the answer away), or
          the what's-left screen. */}
      <LabHeader
        title="FOUNDATIONS OF SOUND"
        subtitle="Understanding What You’re Hearing"
        guide={ending ? FOUNDATIONS_END_GUIDE : spoilerGated ? FOUNDATIONS_M7_COVER_GUIDE : FOUNDATIONS_SCREEN_GUIDES[s.key as FoundationsStepKey]}
        guideTitle={ending ? 'FOUNDATIONS OF SOUND · WHAT’S LEFT' : `${s.tag} · ${s.title}`}
      />

      {/* The shared strip (owner-approved 2026-09-30):
              [⏮] [‹ PREV]   MODULE n / 14 ▾   [NEXT ›]
          It replaces this screen's own START / PREV / NEXT row. Two earlier
          rulings are superseded by it, on purpose:
            • 2026-08-05 (the top row itself, so nobody scrolls to a bottom
              BACK/NEXT) — the strip IS that row, in every lab;
            • 2026-09-13 ("the module #/# readout trade places with NEXT ›",
              the readout last, furthest from the thumb) — the owner approved
              NEXT › at the far right on 2026-09-30, with the readout in the
              middle as the CONTENTS button. The 44 pt targets (Cable lab
              parity, 2026-08-05) are the strip's own.
          Tap lock: one 400 ms lock in the hook — a double tap on NEXT at
          module 13 can no longer run FINISH on the second tap. */}
      <LabNavBar nav={nav} />

      {/* NOTHING BETWEEN THE NAV ROW AND THE RACK — owner 2026-09-13, in two
          parts: "remove playground button at top right of all lab foundations of
          sound lab screens", then "also remove the quick jump container below
          the start prev next module #/#".

          Neither leaves a hole. Position was the dots' other job and the row
          above states it in words (MODULE n / 14). The Playground is Module 14,
          the graduation step — its own OPEN THE PLAYGROUND button still calls
          the same `openPlayground`, so the route in survives; what goes is a
          permanent shortcut that invited skipping thirteen modules to reach the
          toy. The deck is a sequence to be walked, and START / PREV / NEXT walk
          it. */}

      {/* The current module's Rack Unit — keyed per step so each module mounts
          fresh (its own state, its own initial lane bind), exactly as the old
          per-step panels did. The frame owns the scroll well + dock. */}
      {ending ? (
        <LabEndScreen
          labTitle="Foundations of Sound"
          labId="af_foundations"
          units={STEPS.map((st, i) => ({ id: String(i), label: st.title, detail: moduleGoalDetail(moduleHasCheck(st) ? 'check' : 'next', FOUNDATIONS_SCREEN_GUIDES[st.key as FoundationsStepKey]?.intro?.learning) }))}
          howItCounts={goalCounts({ next: true })}
          cleared={banked}
          unreadable={progressUnreadable}
          mode="credit"
          onJump={(id) => goTo(Number(id))}
          onPracticeAgain={() => goTo(0)}
          onDone={() => safeGoBack(navigation)}
          bottomInset
        />
      ) : (
      <View style={styles.rackWrap}>
        <CheckCreditScope key={s.key} onComplete={() => creditStep(step)}>
        <s.Rack
          key={s.key}
          viz={viz}
          tone={tone}
          focused={focused}
          help={help}
          wellTop={wellTop}
          wellBottom={wellBottom}
          onTool={goTool}
          m7Predicted={m7Predicted}
          onM7Predict={setM7Predicted}
        />
        </CheckCreditScope>
      </View>
      )}

      <GuidedLessonSheet
        visible={lessonOpen}
        lesson={getLabLesson('foundations')}
        controlKey={lessonKey}
        onClose={() => setLessonOpen(false)}
      />
      </ScreenGuideHost>
    </View>
    </LabNavProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  // header / back / title / subtitle and the top navigation row now live in
  // kit/LabNavBar (LabHeader + LabNavBar).

  // The Rack Unit needs the remaining vertical space (flex:1) — it owns the
  // stage, the scroll well and the dock inside it.
  rackWrap: { flex: 1 },

  tag: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 1.6, color: colors.amber },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepTitle: { fontFamily: fonts.oswaldMedium, fontSize: 22, letterSpacing: 0.6, color: colors.textPrimary },
  textToggle: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1, color: colors.amber },
  body: { fontFamily: fonts.barlowRegular, fontSize: 14.5, lineHeight: 21, color: colors.textSecondary },

  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  trayHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: colors.amber },
  // Harmonic buttons — three states: off / on / selected (owner 2026-08-05).
  harmBtn: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#3a3a42',
    backgroundColor: '#141418',
    paddingVertical: 8,
    paddingHorizontal: 14,
    minWidth: 44,
    alignItems: 'center',
  },
  harmBtnOn: { borderColor: 'rgba(55,224,95,.6)', backgroundColor: '#0f1a12' },
  harmBtnSel: { borderColor: 'rgba(255,198,77,.85)', backgroundColor: '#1a1409' },
  harmBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1, color: colors.textMuted },
  harmBtnTextOn: { color: '#37e05f' },
  harmBtnTextSel: { color: colors.amber },
  // Owner 2026-09-13: the AIR caption was clipped on its first letter. The
  // stage is FULL-BLEED — the Skia canvases run edge to edge to the panel's
  // rounded border — so a caption starting at x=0 sits under that border. The
  // canvases keep their full width; only the text is inset.
  winLabel: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 9.5,
    letterSpacing: 1.1,
    color: colors.textSub,
    paddingHorizontal: 8,
  },

  pressureLegend: { gap: 2 },
  legendPlus: { fontFamily: fonts.barlowMedium, fontSize: 12, color: colors.amber },
  legendZero: { fontFamily: fonts.barlowMedium, fontSize: 12, color: colors.textSub },
  legendMinus: { fontFamily: fonts.barlowMedium, fontSize: 12, color: '#6fa8ff' },

  comingHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.4, color: colors.textSecondary },
  comingRow: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 19, color: colors.textSub },


  // Display-explanation captions are WHITE like the body text (owner
  // 2026-08-05), not gray.
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSecondary },
  // ── M7 redesign (owner-approved 2026-08-27): goal banner · predict-first
  // opener · guided-beats chips. ──
  goalCard: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,198,77,0.35)',
    backgroundColor: 'rgba(255,198,77,0.06)',
    paddingVertical: 9,
    paddingHorizontal: 12,
    gap: 3,
  },
  goalEyebrow: { fontFamily: fonts.oswaldSemiBold, fontSize: 10, letterSpacing: 2, color: colors.amberLabel },
  goalBody: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  predictBtn: {
    flex: 1,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'rgba(180,91,255,0.5)',
    backgroundColor: 'rgba(180,91,255,0.07)',
    paddingVertical: 10,
    alignItems: 'center',
    gap: 1,
  },
  predictBtnTxt: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, letterSpacing: 1.6, color: colors.textPrimary },
  predictBtnSub: { fontFamily: fonts.barlowRegular, fontSize: 11.5, color: colors.textSub },
  predictResult: { fontFamily: fonts.barlowSemiBold, fontSize: 13, lineHeight: 18, color: colors.purple },
  predictSub: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18, color: colors.textSub, textAlign: 'center' },
  beatsRowStage: { flexDirection: 'row', gap: 6, height: 26, paddingHorizontal: 6, paddingTop: 4 },
  roomKey: {
    position: 'absolute',
    right: 8,
    bottom: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(127,212,255,0.55)',
    backgroundColor: '#0c0c0f',
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  roomKeyTxt: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1, color: '#7fd4ff' },
  beatChip: { flex: 1, borderWidth: 1, borderColor: '#2c2c33', borderRadius: 8, paddingVertical: 5, alignItems: 'center' },
  beatChipOnAmber: { borderColor: 'rgba(255,198,77,0.55)', backgroundColor: 'rgba(255,198,77,0.08)' },
  beatChipOnGreen: { borderColor: 'rgba(55,224,95,0.55)', backgroundColor: 'rgba(55,224,95,0.08)' },
  beatTxt: { fontFamily: fonts.oswaldSemiBold, fontSize: 9.5, letterSpacing: 0.8, color: colors.textMutedDeep },
  beatTxtAmber: { color: colors.amber },
  beatTxtGreen: { color: colors.greenBright },
  // Green "drag the spiral" hint — matches the green node/lines (owner 2026-08-05).
  spiralHint: { fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18, color: '#37e05f' },
  analyticBadge: { fontFamily: fonts.oswaldSemiBold, fontSize: 9, letterSpacing: 1, lineHeight: 13, color: colors.textSub },

  toolCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#0f0f13',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  toolQ: { fontFamily: fonts.oswaldSemiBold, fontSize: 9.5, letterSpacing: 1.2, color: colors.amber },
  toolName: { fontFamily: fonts.oswaldMedium, fontSize: 15, letterSpacing: 0.4, color: colors.textPrimary },
  // Brighter subtitle for contrast on black (owner 2026-08-05) — was gray.
  toolBlurb: { fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 16, color: colors.textSecondary },
  toolArrow: { fontFamily: fonts.oswaldSemiBold, fontSize: 22, color: colors.textSub },
});
