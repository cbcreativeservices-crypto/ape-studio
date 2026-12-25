/**
 * AutotuneLabScreen — EXPANSION lab "Autotune" (owner request 2026-07-26) on
 * the shared LabShell. Pitch correction taught on the vertical cents-grid:
 * vertical gridlines are the semitone targets; a short demo melody is sung
 * deliberately OUT of tune (fixed cents offsets), and the corrected pitch
 * bends onto the grid according to CORRECTION AMOUNT and RETUNE SPEED.
 *
 * RACK UNIT layout (APE_LAB_UX_PROPOSAL 2026-08-23): the cents grid pins on
 * the stage (it IS the lab — tall glass) with AMOUNT/SPEED/NOTE/ENDS bezel
 * readouts; the dock carries the CORRECTION AMOUNT fader (pre-bound lane —
 * the parameter is continuous 0–100% by nature, the old 0/50/100 chips were
 * a discrete stand-in), the RETUNE SPEED tray (sticky — A/B while the curves
 * redraw) and the PLAY key (LED = melody running; the owner's 2026-08-05
 * "header ▶ alone is easy to miss" visible-transport rule, dock-sized). Only
 * the teaching prose scrolls in the well.
 *
 * GENERATOR DEMO (honest): there is NO microphone here — the "singer" is the
 * app's own tone generator, so the correction is real, audible retuning of a
 * synthesized voice. The engine retunes phase-continuously, so the glide is
 * click-free. Correcting a live mic needs heavy new native DSP (deliberately
 * out of scope — owner decision 2026-07-26).
 *
 * LOCKSTEP RULE (fxViz discipline): the drawn correction curve and the audio
 * glide are THE SAME exponential — f(t) in cents = c₀·(1−amount) + c₀·amount·
 * e^(−t/τ) — sampled by SVG for the graph and by the 20 Hz update loop for the
 * generator. What you see IS what you hear. A control change ends any running
 * pass (the pass corrects with ONE setting), so graph and audio never diverge.
 */
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { useDecorativeMotion } from '../../features/settings/decorativeMotion';
import Svg, { Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { ApeDsp, AUDIO_UNAVAILABLE_MESSAGE, GEN_MODES } from '../../../modules/ape-dsp';
import { useAudioOutputGate } from '../../features/audio/AudioOutputGate';
import { noteAudioActivity } from '../../features/audio/audioOutputStore';
import { startFenced, type FenceResult } from '../../features/audio/startFenced';
import { noteLabSoundStopped } from '../../features/audio/labOutputOwner';
import { GuidedLessonSheet, getLabLesson } from '../../features/lab/guidedLessons';
import { CheckQuestion } from './foundations/bits';
import { EngineGate } from '../tools/EngineGate';
import type { EngineState } from '../../features/tools/engine/useDspEngine';
import { colors, fonts } from '../../theme/tokens';
import { LabShell, HeaderPlayButton } from './LabShell';
import { LabCheckEnd } from './kit/LabCheckEnd';
import { useStageTextScale } from './rack/stageAspect';
import { useStopOnAudioMute } from '../../features/audio/useStopOnAudioMute';
import { useStopWhenSilenced } from '../../features/audio/useStopWhenSilenced';
import { useStopOnClose } from '../../features/audio/useStopOnBlur';
import { autotuneScreenGuide } from './autotuneScreenGuides';
import { PLAIN_TERMS } from '../../features/lab/plainTerms';

const GEN_LEVEL_DB = -20;
const ACTIVITY_MS = 500;
const NOTE_MS = 1100; // per melody note
const TICK_MS = 50; // 20 Hz audio glide updates (≤30 Hz bridge rule)
/** Armed: a settled AMOUNT/SPEED change replays the pass after this pause. */
const REPLAY_MS = 250;

const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'] as const;
const midiName = (m: number) => `${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}`;
const midiHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/** The demo melody: grid target (MIDI) + how far it is "sung" off (cents).
 *  Fixed, deterministic offsets — every run corrects the same performance. */
const MELODY: { midi: number; offCents: number }[] = [
  { midi: 57, offCents: +38 }, // A3, sharp
  { midi: 59, offCents: -32 }, // B3, flat
  { midi: 61, offCents: +22 }, // C#4, sharp
  { midi: 64, offCents: -45 }, // E4, badly flat
  { midi: 61, offCents: +15 }, // C#4, slightly sharp
  { midi: 57, offCents: -28 }, // A3, flat
];

const SPEEDS = [
  { key: 'fast', label: 'FAST — SNAP', short: 'FAST', tau: 0.025, blurb: 'Correction in ~25 ms — pitch JUMPS to the grid. You hear this as the hard, robotic effect; no natural voice moves this fast.' },
  { key: 'med', label: 'MEDIUM', short: 'MEDIUM', tau: 0.12, blurb: 'Correction over ~120 ms — quick enough to catch a note, slow enough to keep some human motion.' },
  { key: 'slow', label: 'SLOW — GLIDE', short: 'SLOW', tau: 0.4, blurb: 'Slow correction: each ~400 ms closes most of the gap — a gentle drift back to pitch. Vibrato and slides survive, so the tuning is hard to notice. Engineers call this "transparent" tuning.' },
] as const;

/** THE correction curve (cents relative to the note's grid target) — shared by
 *  the graph and the audio loop. c₀ = sung offset; t in seconds. */
function correctedCents(c0: number, amount: number, tau: number, t: number): number {
  return c0 * (1 - amount) + c0 * amount * Math.exp(-t / tau);
}

/** "Voice-ish" additive recipe (a few decaying harmonics) at frequency hz —
 *  [f0, a1..a12, p1..p12]. All melody pitches are ≥ 200 Hz, so no speaker
 *  guard is needed (nothing under the 150 Hz high-pass). */
function voicePayload(hz: number): number[] {
  const amps = [1, 0.35, 0.2, 0.12, 0.08, 0, 0, 0, 0, 0, 0, 0];
  return [hz, ...amps, ...new Array(12).fill(0)];
}

/** Fader readout — 0 reads "OFF" (the old "0% — OFF" chip, kept honest). */
const fmtAmount = (amount: number) => (amount <= 0.005 ? 'OFF' : `${Math.round(amount * 100)}%`);

/** The AMOUNT lane's value as the lab uses it (owner 2026-11-25, audit B18):
 *  a resting position at or under 0.5 % IS off, for the sound, the curves and
 *  the readout alike. The lane is continuous, so it could hand over 0.003:
 *  the readout said OFF and SPEED greyed to UNUSED, but the curve drew solid
 *  and a faint wedge showed (and the pass corrected by 0.3 %). */
function amountFromLane(v: number): number {
  return v <= 0.005 ? 0 : v;
}

/** Where the pitch dot starts when it (re)appears mid-pass (audit B10): at the
 *  pass's elapsed share, so it rides the note that is SOUNDING. After a SPEED
 *  change mid-play the replay starts 250 ms later but the dot was hidden for
 *  the 1.1 s redraw, then started from the top: ~0.85 s behind the sound. */
function pitchDotFrom(elapsedMs: number, totalMs: number): number {
  return totalMs > 0 ? Math.min(1, Math.max(0, elapsedMs / totalMs)) : 0;
}

const INTRO =
  'Every note has a target line on the cents grid — one vertical line per semitone. This ' +
  'demo melody is sung out of tune on purpose; pitch correction pulls each note toward its ' +
  'line. Correction amount sets HOW FAR it is pulled, retune speed sets HOW FAST — slow ' +
  'sounds natural, instant sounds robotic.';

export function AutotuneLabScreen() {
  const { requestAudioOutput } = useAudioOutputGate();

  const [gate] = useState<EngineState>(() => {
    if (!ApeDsp.isAvailable()) return 'absent';
    return ApeDsp.engineVersion() >= 2 ? 'idle' : 'spike';
  });
  const engineReady = gate === 'idle';
  const additiveReady = engineReady && ApeDsp.engineVersion() >= 3;

  // Correction amount is continuous 0..1 (the rack fader rides it directly —
  // the old 0/50/100% chips were the discrete stand-in for this same value).
  const [amount, setAmount] = useState<number>(1);
  const [speedKey, setSpeedKey] = useState<(typeof SPEEDS)[number]['key']>('med');
  const [playing, setPlaying] = useState(false);
  // Backgrounding, shake-to-mute and the idle auto-mute all call
  // panicMuteAudio(), which stops the generator underneath this screen.
  // Without this the transport stays lit over silence.
  useStopOnAudioMute(setPlaying);
  const [activeNote, setActiveNote] = useState(-1); // -1 = idle
  /** A note SOUNDS (not just armed): after the pass rings out the dot is the idle ring, never live
   *  over silence (toddler P1 2026-12-01). */
  const sounding = playing && activeNote >= 0;
  // Bumped at every pass start so the grid's pitch dot restarts in step with the audio.
  const [passId, setPassId] = useState(0);
  const [genError, setGenError] = useState('');

  const [lessonKey, setLessonKey] = useState<string | undefined>(undefined);
  const [lessonOpen, setLessonOpen] = useState(false);
  const openLesson = useCallback((key?: string) => {
    setLessonKey(key);
    setLessonOpen(true);
  }, []);

  const speed = SPEEDS.find((s) => s.key === speedKey)!;
  const tau = speed.tau;

  // ---- Playback: sequence the melody, glide each note along THE curve --------
  const genRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  }, []);

  // STAYS ARMED (owner 2026-09-29: ▶ arms a lab — "it should stay active").
  // The melody is a one-shot pass: when it ends the generator stops but the
  // transport stays ■, and an AMOUNT or SPEED change while armed silences the
  // pass at once and plays it again with the new setting once the control
  // settles (REPLAY_MS). It used to end the pass and drop back to ▶, so the
  // next change was silent. `wantRef` = the generator SHOULD be sounding: a
  // superseded start only stops the generator when nothing newer wants it, so
  // a replay can never be killed by the start it replaced.
  const wantRef = useRef(false);
  const armedRef = useRef(playing);
  armedRef.current = playing;
  /** Silence the pass but stay armed (■). */
  const hush = useCallback(() => {
    genRef.current++;
    wantRef.current = false;
    clearTimer();
    void ApeDsp.genStop();
    setActiveNote(-1);
  }, [clearTimer]);

  const stop = useCallback(() => {
    armedRef.current = false; // a replay already scheduled must not fire
    noteLabSoundStopped(); // a headphone restart waiting on the route never undoes this ■
    hush();
    setPlaying(false);
  }, [hush]);
  // Shake-to-mute (and the idle/background lock) silences the voices from
  // outside this screen; without this the transport would keep saying it is
  // playing. See useStopWhenSilenced.
  useStopWhenSilenced(playing, stop);

  const play = useCallback(async () => {
    const gen = ++genRef.current;
    wantRef.current = true;
    const ok = await requestAudioOutput();
    if (!ok || gen !== genRef.current) return;
    setGenError('');
    // Capture the controls at start — the pass corrects with ONE setting (a
    // control change while armed replays the whole pass — honest A/B).
    const amt = amount;
    const tc = tau;
    const startHz = (i: number) => midiHz(MELODY[i].midi) * Math.pow(2, MELODY[i].offCents / 1200);
    ApeDsp.genSet(
      additiveReady
        ? { mode: GEN_MODES.additive, additive: voicePayload(startHz(0)), levelDb: GEN_LEVEL_DB }
        : { mode: GEN_MODES.sine, frequency: startHz(0), levelDb: GEN_LEVEL_DB },
    );
    // The fence (startFenced): a mute, a stop/hush, or a stop-all that lands
    // while the native start is in flight wins — this start never sounds on.
    let fenced: FenceResult<unknown>;
    try {
      fenced = await startFenced({
        start: () => ApeDsp.genStart(),
        // A newer ▶ owns the voice; a stop/hush meanwhile silences it.
        stop: (_s, why) => (why === 'superseded' && wantRef.current ? undefined : ApeDsp.genStop()),
        isCurrent: () => gen === genRef.current,
      });
    } catch (e) {
      if (gen === genRef.current) setGenError(AUDIO_UNAVAILABLE_MESSAGE);
      return;
    }
    if (fenced.status !== 'started') return;
    setPlaying(true);
    setActiveNote(0);
    setPassId((n) => n + 1);
    noteAudioActivity();

    const t0 = Date.now();
    clearTimer();
    timerRef.current = setInterval(() => {
      if (gen !== genRef.current) return; // stale tick after stop
      const elapsed = Date.now() - t0;
      const idx = Math.floor(elapsed / NOTE_MS);
      if (idx >= MELODY.length) {
        hush(); // the pass rang out — silent, but still armed (■)
        return;
      }
      setActiveNote((cur) => (cur === idx ? cur : idx));
      const note = MELODY[idx];
      const tInNote = (elapsed - idx * NOTE_MS) / 1000;
      // THE shared curve: cents offset now → frequency now.
      const cents = correctedCents(note.offCents, amt, tc, tInNote);
      const hz = midiHz(note.midi) * Math.pow(2, cents / 1200);
      ApeDsp.genSet(
        additiveReady
          ? { mode: GEN_MODES.additive, additive: voicePayload(hz) }
          : { frequency: hz },
      );
      noteAudioActivity();
    }, TICK_MS);
  }, [requestAudioOutput, amount, tau, additiveReady, clearTimer, hush]);

  // Armed: a settled AMOUNT/SPEED change plays the pass again (see wantRef).
  // Refs, so this effect runs on the control change only — never because a
  // start re-rendered the screen.
  const playRef = useRef(play);
  playRef.current = play;
  useEffect(() => {
    if (!armedRef.current) return;
    const t = setTimeout(() => {
      if (armedRef.current) void playRef.current();
    }, REPLAY_MS);
    return () => clearTimeout(t);
  }, [amount, speedKey]);

  useStopOnClose(stop); // on CLOSE, not blur - keeps playing under other screens (owner 2026-09-29, useStopOnBlur.ts)
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(noteAudioActivity, ACTIVITY_MS);
    return () => clearInterval(id);
  }, [playing]);

  // Where a note ENDS after correction — τ-aware (fix 2026-08-31): the old
  // asymptote-only formula claimed "0¢ — exactly on pitch" at 100% + SLOW
  // while the drawn curve (the EXACT RETUNE MATH badge) ended ~3¢ short.
  const remaining = (c0: number) => Math.round(Math.abs(correctedCents(c0, amount, tau, NOTE_MS / 1000)));
  const togglePlay = () => (playing ? stop() : void play());

  // ── RACK UNIT (APE_LAB_UX_PROPOSAL 2026-08-23) ────────────────────────────
  // The cents grid + its state pin on the stage/bezel; AMOUNT is the pre-bound
  // lane (drag it and every curve re-bends live — cause→effect at zero taps);
  // SPEED is a sticky tray; PLAY is the dock transport key. Prose scrolls.
  return (
    <LabShell
      labId="autotune"
      // FINISH · SEE WHAT'S LEFT under the CHECK; opening it stops the melody (fix round 2026-11-14, S2).
      checkEnd={<LabCheckEnd labId="autotune" labTitle="Autotune Lab" onOpen={stop} />}
      title="AUTOTUNE LAB"
      subtitle="Pitch Correction · Cents Grid · Retune Speed"
      intro={INTRO}
      // AUT-02 (owner 2026-11-15, "build waves 1 thru 3"): the first line under the display explains
      // ¢ in the shared words (plainTerms.ts); it replaces the old caption, so no line is added.
      exploreCaption={`¢ = cents: ${PLAIN_TERMS.cents.short}. Slide AMOUNT, switch SPEED, and watch each note pull onto its gridline.`}
      // Screen Guide (2026-10-31): the ⓘ explains the tab on screen (EXPLORE
      // rack, LEARN reading page, CHECK questions). A CONCEPT lab — the singer
      // is the app's own tone generator and every number is the lab's exact
      // retune curve, nothing read from a mic or a real voice — so the accuracy
      // chip gives its spot to the ⓘ (accuracy chip rule, owner 2026-10-31).
      guide={autotuneScreenGuide}
      accuracy={false}
      headerAction={
        <HeaderPlayButton
          playing={playing}
          disabled={!engineReady}
          onPress={togglePlay}
          label={playing ? 'Stop' : 'Play the out-of-tune melody'}
        />
      }
      rack={{
        initialParam: 'amount',
        onHelp: openLesson,
        stage: {
          // The silent learner's line (fix round 2026-11-14, S3 §1): every EXPLORE step here works with sound off.
          // AUT-03 (owner 2026-11-15, "build waves 1 thru 3"): points the eye at the bend (same slot, no new line).
          soundOffLine: 'Sound off? Switch SPEED and watch each curve replay: FAST snaps, SLOW glides.',
          size: 'L', // the cents grid IS the lab — earns the tall glass
          fullScreen: true, // the rack's ⤢ FULL SCREEN (full-screen build 2026-09-30)
          badge: 'CENTS GRID — THE CURVE SHOWS THE EXACT RETUNING YOU HEAR',
          // Phase 3 (owner decision 3, 2026-11-14, S3 §2): the disclosure as one plain sentence.
          // AUT-01 (owner 2026-11-15, "build waves 1 thru 3"): the one-line key on the display, in the
          // note's own slot, and still the honesty line (amber = what you hear). In the code GRAY is
          // the note AS SUNG and the GRIDLINE is the right note (the target).
          modelNote: 'Each row is one sung note, top to bottom: gray as sung, amber as heard; gridline = right note.',
          onGuide: () => openLesson('cents_grid'),
          bezel: [
            // Plain-word captions on the first visit (fix round 2026-11-14, S3 §4).
            { k: 'AMOUNT', v: fmtAmount(amount), helpKey: 'correction', caption: 'how far pulled' },
            { k: 'SPEED', v: speed.short, helpKey: 'retune_speed', caption: 'how fast' },
            // Live transport readout: which note is being corrected right now.
            {
              k: 'NOTE',
              v: activeNote >= 0 ? midiName(MELODY[activeNote].midi) : '—',
              helpKey: 'cents_grid',
            },
            // The residual: where the worst note (45¢ flat) ENDS after correction.
            { k: 'ENDS', v: `${remaining(MELODY[3].offCents)}¢`, helpKey: 'correction', caption: 'still off by' },
          ],
          render: (w, h) => (
            // Tapping the display toggles play/stop (owner 2026-07-31) — same
            // gate as the header button.
            <Pressable
              onPress={engineReady ? togglePlay : undefined}
              accessibilityRole="button"
              accessibilityLabel={playing ? 'Tap to stop' : 'Tap to play'}
            >
              <CentsGrid amount={amount} tau={tau} activeNote={activeNote} playing={sounding} passId={passId} replayKey={speedKey} width={w} height={h} />
            </Pressable>
          ),
        },
        params: [
          {
            kind: 'fader',
            id: 'amount',
            label: 'AMOUNT',
            // The value IS the lane position — correction amount is linear 0..1.
            value: amount,
            onChange: (v) => {
              // Lockstep rule: a control change ends the running pass; armed, it
              // replays with the new setting (owner 2026-09-29).
              if (playing) hush();
              setAmount(amountFromLane(v));
            },
            format: () => fmtAmount(amount),
            helpKey: 'correction',
          },
          {
            kind: 'options',
            id: 'speed',
            label: 'SPEED',
            valueLabel: speed.short,
            options: SPEEDS.map((s) => ({ id: s.key, label: s.label, blurb: s.blurb })),
            selectedId: speedKey,
            onSelect: (id) => {
              const s = SPEEDS.find((x) => x.key === id);
              if (!s) return;
              if (playing) hush(); // lockstep rule; armed, it replays (above)
              setSpeedKey(s.key);
            },
            sticky: true, // A/B snap vs glide while the curves redraw — the lesson
            helpKey: 'retune_speed',
            // SH-64 (owner 2026-11-15, "build waves 1 thru 3"): with AMOUNT at OFF nothing is pulled,
            // so SPEED changes nothing: the key is grayed and a tap says why.
            locked: amount <= 0.005 ? 'SPEED does nothing while AMOUNT is OFF: raise AMOUNT first.' : undefined,
            // Checker fix (owner 2026-11-15): "LOCKED" reads as members-only. "AMOUNT OFF" does not fit
            // a dock key at 9 pt, so the key says what is true of SPEED itself; a tap gives the reason.
            lockedValue: 'UNUSED',
          },
          {
            // Visible transport (owner 2026-08-05 — the header ▶ alone was easy
            // to miss); the LED shows the melody running. Same handler as the
            // header control and the display tap.
            kind: 'toggle',
            id: 'play',
            label: playing ? 'STOP' : 'PLAY',
            value: playing,
            onToggle: () => {
              if (engineReady) togglePlay();
            },
          },
        ],
      }}
    >
      {!engineReady ? <EngineGate state={gate} /> : null}

      <View style={{ gap: 6 }}>
        <Text style={styles.sectionHead}>READING THE GRID</Text>
        {/* AUT-01 (owner 2026-11-15): the gray / amber key moved onto the display (the note under
            it); AUT-03: switching SPEED replays each curve. */}
        <Text style={styles.caption}>
          Slide the AMOUNT fader and every curve bends again as you move; switch SPEED and watch each curve
          replay from the top as a snap or a glide.
        </Text>
      </View>

      <View style={{ gap: 6 }}>
        <Text style={styles.sectionHead}>THE CORRECTION, IN NUMBERS</Text>
        <Text style={styles.readMain}>
          {fmtAmount(amount)} correction · {speed.label.toLowerCase()} (time constant τ = {tau} s)
        </Text>
        <Text style={styles.caption}>
          At {Math.round(amount * 100)}% correction, a {Math.abs(MELODY[3].offCents)}¢ error ends{' '}
          {remaining(MELODY[3].offCents)}¢ from the line
          {remaining(MELODY[3].offCents) === 0
            ? ' — exactly on pitch'
            : amount === 1
              ? ' — the SLOW glide has not finished by the note’s end (see COMMON MISTAKES in LEARN)'
              : ''}.
        </Text>
      </View>

      {engineReady ? (
        <View style={{ gap: 6 }}>
          <Text style={styles.sectionHead}>THE DEMO SINGER</Text>
          <Text style={styles.caption}>
            GENERATOR DEMO — plays the demo melody with the app’s tone generator (no microphone), so
            the correction you hear is real retuning of a synthesized tone.{' '}
            {additiveReady ? '' : 'This version of the app plays the melody as a pure sine. '}
            Try FAST at 100% for the robotic hard-tune snap, then SLOW for a natural glide. Output{' '}
            {GEN_LEVEL_DB} dBFS · uncalibrated.
          </Text>
          {genError ? <Text style={styles.error}>{genError}</Text> : null}
        </View>
      ) : null}

{/* Retrieval (learning pass 2026-08-31) — NEW COPY, owner review. */}
      <CheckQuestion
        spec={{
          question: 'Why does FAST retune sound robotic?',
          options: [
            'Pitch jumps to the grid faster than a voice moves, so vibrato flattens',
            'It adds distortion to the voice, like an overdriven preamp',
            'It corrects every note to the wrong line on the grid',
          ],
          correctIdx: 0,
          // Checker C2 (2026-11-14): a reason per wrong option, by authored index; never the answer.
          why: {
            1: 'Correction moves pitch, not tone: nothing clips. Play the melody on FAST, then SLOW, and watch the curve shapes.',
            2: 'Each note is still pulled to its nearest line; NOTE names it. Compare how the curves reach the line on FAST and SLOW.',
          },
          reveal:
            'A ~25 ms snap is faster than any human pitch motion, so every scoop, slide and vibrato cycle is flattened almost as soon as it starts. That sudden flatness is what sounds robotic.',
          wrongHint: 'Play the melody on FAST, then SLOW, and watch the curve shapes.',
        }}
      />
      <CheckQuestion
        spec={{
          question: '100% correction on SLOW still leaves a short note a few cents off. Why?',
          options: [
            'The glide takes time, and the note ends before it finishes',
            'SLOW mode caps the correction amount at 90 percent',
            'The singer moved off the note after it was corrected',
          ],
          correctIdx: 0,
          // Checker C2 (2026-11-14): a reason per wrong option, by authored index; never the answer.
          why: {
            1: 'AMOUNT sets how far, and it is at 100%. Read ENDS with AMOUNT at 100%, then switch SPEED to FAST.',
            2: 'The melody is fixed; nothing moves after correction. Watch a note’s curve on SLOW: where is it when the note stops?',
          },
          reveal:
            'Retune speed is a time constant (τ): on SLOW, τ is ~400 ms, and each τ closes most of the remaining gap to the grid. A 1.1 s note ends before the glide is done, and the ENDS readout shows how many cents are left. Slow, natural-sounding tuning keeps the voice’s motion but is less exact.',
          wrongHint: 'Set 100% + SLOW and read ENDS — then switch to FAST.',
        }}
      />

      <GuidedLessonSheet
        visible={lessonOpen}
        lesson={getLabLesson('autotune')}
        controlKey={lessonKey}
        onClose={() => setLessonOpen(false)}
      />
    </LabShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

const TOP_AXIS = 26;
const PAD_X = 16;

/** The vertical cents-grid graph. X = pitch (linear in cents), one vertical
 *  gridline per semitone; each melody note is a row — the gray line is the
 *  sung (offset) pitch, the amber curve bends toward the gridline following
 *  correctedCents() with time running downward through the row. Height-driven
 *  (rack stage contract): rows share whatever height the glass provides. */
function CentsGrid({
  amount,
  tau,
  activeNote,
  playing,
  passId,
  replayKey,
  width,
  height,
}: {
  amount: number;
  tau: number;
  activeNote: number;
  /** A pass is sounding: the pitch dot rides the curves in step with it. */
  playing: boolean;
  /** Changes at every pass start (re-syncs the dot to t = 0). */
  passId: number;
  /** AUT-03: a change (the SPEED key) replays the corrected curves from top to bottom. */
  replayKey?: string;
  /** The stage hands its width in (right on the first frame in FULL SCREEN,
   *  where the grid mounts fresh at a new size); measured when absent. */
  width?: number;
  height: number;
}) {
  // FULL SCREEN (2026-09-30, D35 "everything zooms"): the grid is authored in
  // GLASS pixels and painted through a viewBox of (w ÷ ts) × (h ÷ ts), so the
  // gridlines, curves, row highlight, cents labels and note names are all ×
  // the step. ts = 1 on the glass, so the glass picture is unchanged.
  const ts = useStageTextScale();
  const [measured, setMeasured] = useState(0);
  const pw = width && width > 0 ? width : measured; // pixel width
  const w = pw / ts; // logical (glass-pixel) width
  const h = height / ts; // logical height
  const rowH = (h - TOP_AXIS - 8) / MELODY.length;
  const padY = Math.max(3, Math.min(5, rowH * 0.12)); // row inner breathing room (trimmed 2026-10-16 so each pitch hook runs longer)

  // Pitch range: every semitone from min−1 to max+1 of the melody.
  const midis = MELODY.map((n) => n.midi);
  const loM = Math.min(...midis) - 1;
  const hiM = Math.max(...midis) + 1;
  const loC = loM * 100;
  const hiC = hiM * 100;
  const xOf = useCallback(
    (cents: number) => PAD_X + ((cents - loC) / (hiC - loC)) * (w - 2 * PAD_X),
    [w, loC, hiC],
  );

  // AUT-03 (owner 2026-11-15, "build waves 1 thru 3"): when SPEED changes, the corrected curves
  // redraw from the top of each row to its bottom at the melody's own pace (one note = NOTE_MS),
  // so FAST is SEEN as a snap and SLOW as a glide with sound off. Teaching motion, so it follows
  // the decorative-motion setting (off under Reduce animations / Low-Light: the curves just change).
  const motion = useDecorativeMotion();
  const [reveal, setReveal] = useState(1);
  const firstReplay = useRef(true);
  useEffect(() => {
    if (firstReplay.current) {
      firstReplay.current = false;
      return;
    }
    if (!motion) {
      setReveal(1);
      return;
    }
    let raf = 0;
    const t0 = Date.now();
    const step = () => {
      const p = Math.min(1, (Date.now() - t0) / NOTE_MS);
      setReveal(p);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    setReveal(0);
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      setReveal(1);
    };
  }, [replayKey, motion]);

  // Correction curves — one per note, memoized on the controls.
  const curves = useMemo(() => {
    if (w <= 0) return [];
    const noteSec = NOTE_MS / 1000;
    return MELODY.map((note, i) => {
      const y0 = TOP_AXIS + i * rowH + padY;
      const y1 = TOP_AXIS + (i + 1) * rowH - padY;
      const N = 40;
      const sungX = xOf(note.midi * 100 + note.offCents);
      let d = '';
      const xs: number[] = [];
      const ys: number[] = [];
      // AUT-03: only the revealed part of the row (at least one segment).
      const last = Math.max(1, Math.round(reveal * N));
      for (let k = 0; k <= last; k++) {
        const t = (k / N) * noteSec;
        const c = note.midi * 100 + correctedCents(note.offCents, amount, tau, t);
        const x = xOf(c);
        const y = y0 + (k / N) * (y1 - y0);
        xs.push(x);
        ys.push(y);
        d += k === 0 ? `M${x.toFixed(1)} ${y.toFixed(1)}` : `L${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      // The correction itself, as an area: from the sung pitch over to the
      // curve. A wide amber wedge = a hard, fast pull; a thin sliver = a
      // gentle one (art grading 2026-10-16: the bare hook was easy to miss).
      const fill = `${d}L${sungX.toFixed(1)} ${ys[ys.length - 1].toFixed(1)}L${sungX.toFixed(1)} ${y0.toFixed(1)}Z`;
      return { d, fill, xs, ys, y0, y1, sungX, gridX: xOf(note.midi * 100) };
    });
  }, [w, rowH, padY, amount, tau, xOf, reveal]);

  // ---- The PITCH DOT: where the voice is right now, riding the curves at the
  // melody's real pace (NOTE_MS per note). While a pass plays it restarts at
  // t = 0 with the audio (passId) and runs once; idle, it traces the same
  // pass silently on a loop (decorative pacing — off under Reduce animations,
  // Low-Light, or when the screen is not focused), drawn as a dim ring so it
  // never reads as sound. Native-driver transforms: zero re-renders.
  const isFocused = useIsFocused();
  const dot = useRef(new Animated.Value(0)).current;
  const dotRange = useMemo(() => {
    const input: number[] = [];
    const xs: number[] = [];
    const ys: number[] = [];
    const n = curves.length;
    curves.forEach((c, i) => {
      const N = c.xs.length - 1;
      for (let k = 0; k <= N; k++) {
        // Jump (not slide) between rows: the row's last point sits a hair
        // before the next row's first.
        input.push(Math.min(1, (i + (k / N) * 0.9999) / n));
        xs.push(c.xs[k] * ts);
        ys.push(c.ys[k] * ts);
      }
    });
    return input.length >= 2 ? { input, xs, ys } : null;
  }, [curves, ts]);
  const showDot = dotRange !== null && reveal >= 1 && isFocused && (playing || motion);
  // When the pass's audio started (passId bumps as it starts sounding).
  const passT0 = useRef(Date.now());
  useEffect(() => {
    passT0.current = Date.now();
  }, [passId]);
  useEffect(() => {
    if (!showDot) return;
    const total = NOTE_MS * MELODY.length;
    if (playing) {
      // Mid-pass (e.g. after the redraw that follows a SPEED change), start at
      // the sounding note, not the top (pitchDotFrom, audit B10).
      const from = pitchDotFrom(Date.now() - passT0.current, total);
      dot.setValue(from);
      const rest = Animated.timing(dot, { toValue: 1, duration: (1 - from) * total, easing: Easing.linear, useNativeDriver: true });
      rest.start();
      return () => rest.stop();
    }
    dot.setValue(0);
    const run = Animated.timing(dot, {
      toValue: 1,
      duration: total,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    const anim = Animated.loop(Animated.sequence([run, Animated.delay(900)]));
    anim.start();
    return () => anim.stop();
  }, [showDot, playing, passId, dot]);
  const DOT = 10 * ts;

  return (
    <View onLayout={width && width > 0 ? undefined : (e) => setMeasured(Math.round(e.nativeEvent.layout.width))}>
      {w > 0 ? (
        <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={pw} height={height} viewBox={`0 0 ${w} ${h}`}>
          <Rect x={0} y={0} width={w} height={h} fill="#0c0c0f" />
          {/* Vertical semitone gridlines + note names. */}
          {Array.from({ length: hiM - loM + 1 }, (_, k) => {
            const m = loM + k;
            const x = xOf(m * 100);
            const isTarget = midis.includes(m);
            return (
              <Fragment key={m}>
                <Line
                  x1={x}
                  y1={TOP_AXIS - 4}
                  x2={x}
                  y2={h - 4}
                  stroke={isTarget ? '#4a4a56' : '#2e2f38'}
                  strokeWidth={isTarget ? 1.5 : 1}
                />
                <SvgText
                  x={x}
                  y={16}
                  fill={isTarget ? colors.textSecondary : '#80808c'}
                  fontSize={11}
                  fontFamily={fonts.mono}
                  textAnchor="middle"
                >
                  {midiName(m)}
                </SvgText>
              </Fragment>
            );
          })}
          {/* Note rows: active highlight · sung line · corrected curve · label. */}
          {curves.map((c, i) => (
            <Fragment key={i}>
              {i === activeNote ? (
                <Rect
                  x={2}
                  y={TOP_AXIS + i * rowH + 2}
                  width={w - 4}
                  height={rowH - 4}
                  fill="rgba(255,198,77,.07)"
                  stroke="rgba(255,198,77,.35)"
                  strokeWidth={1}
                  rx={4}
                />
              ) : null}
              {amount > 0 ? <Path d={c.fill} fill={colors.amber} opacity={0.22} /> : null}
              <Line x1={c.sungX} y1={c.y0} x2={c.sungX} y2={c.y1} stroke="#6a6a74" strokeWidth={2.5} opacity={0.75} />
              {/* At AMOUNT OFF the corrected curve coincides with the sung
                  line — dash it so the gray reference stays visible and the
                  legend keeps telling the truth (fix 2026-08-31). */}
              <Path
                d={c.d}
                stroke={colors.amber}
                strokeWidth={2.6}
                fill="none"
                strokeDasharray={amount === 0 ? '4 4' : undefined}
              />
              {/* AUT-01: the notes in order, 1 to 6, at the row's right edge (clear of every gridline label). */}
              <SvgText x={w - 3} y={c.y0 + 11} fill={colors.textSub} fontSize={10} fontFamily={fonts.mono} textAnchor="end">
                {`${i + 1}`}
              </SvgText>
              <SvgText
                x={c.sungX + (MELODY[i].offCents >= 0 ? 6 : -6)}
                y={c.y0 + 11}
                fill="#b4b4be"
                fontSize={11}
                fontFamily={fonts.mono}
                textAnchor={MELODY[i].offCents >= 0 ? 'start' : 'end'}
              >
                {`${MELODY[i].offCents > 0 ? '+' : ''}${MELODY[i].offCents}¢`}
              </SvgText>
            </Fragment>
          ))}
        </Svg>
      ) : (
        <View style={{ height }} />
      )}
      {showDot && dotRange ? (
        <Animated.View
          pointerEvents="none"
          style={[
            playing ? styles.dotLive : styles.dotIdle,
            {
              width: DOT,
              height: DOT,
              borderRadius: DOT / 2,
              left: -DOT / 2,
              top: -DOT / 2,
              transform: [
                { translateX: dot.interpolate({ inputRange: dotRange.input, outputRange: dotRange.xs }) },
                { translateY: dot.interpolate({ inputRange: dotRange.input, outputRange: dotRange.ys }) },
              ],
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 1.5, color: colors.amber },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
  readMain: { fontFamily: fonts.oswaldSemiBold, fontSize: 15, letterSpacing: 0.6, color: colors.textPrimary },
  error: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: '#ff6b5e' },
  // The pitch dot: solid amber while a pass sounds; a dim ring when idle.
  dotLive: { position: 'absolute', backgroundColor: colors.amber, borderWidth: 2, borderColor: '#fff3cf' },
  dotIdle: { position: 'absolute', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.55)', backgroundColor: 'rgba(255,198,77,0.25)' },
});
