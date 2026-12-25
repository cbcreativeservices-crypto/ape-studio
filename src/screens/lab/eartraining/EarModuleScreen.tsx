/**
 * EarModuleScreen — the generic trial shell that runs every ear-training
 * module (spec §3). One screen: LISTEN FOR objective, transport chips, answer
 * chips, feedback with the truth + targeted miss line + "See it" panel,
 * 10-trial rounds with a summary, level ladder, fatigue nudge.
 *
 * State machine: rendering → answering → feedback → (next). The NEXT trial's
 * buffers are computed during feedback so the answer UI never blocks.
 * All sound goes through the app-wide audio gate on EVERY play (the gate
 * resolves instantly once enabled, and a mid-session mute must still bite);
 * buffers are freed on exit. All strings NEW COPY — owner review.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../../../theme/tokens';
import type { RootStackParamList } from '../../../navigation/types';
import { useAudioOutputGate } from '../../../features/audio/AudioOutputGate';
import { useStopWhenSilenced } from '../../../features/audio/useStopWhenSilenced';
import { useStopOnBlur } from '../../../features/audio/useStopOnBlur';
import { armFence, type FenceBlock } from '../../../features/audio/startFenced';
import { EarClipPlayer } from '../../../features/ear/earPlayer';
import { AUDIO_UNAVAILABLE_MESSAGE } from '../../../../modules/ape-dsp';
import { isStereo } from '../../../features/ear/earDsp';
import { EAR_MODULES, earModuleById } from '../../../features/ear/modules/registry';
import type { EarModuleId, EarTrial } from '../../../features/ear/earTypes';
import { safeGoBack } from '../../../lib/safeGoBack';
import { useBackWhileFocused } from '../../../lib/useBackWhileFocused';
import { earAnswersUnlocked, earCreditedIds, earEndUnits, earPlayFirstLine, earScoreWindowLabel } from './earLabEnd';
import { NeedsSoundTag, useSoundOff } from '../rack/silentPath';
import {
  applyTrial, emptyModuleProgress, isEarProgressUnreadable, loadEarProgress, recentAccuracy, saveEarProgress, setEarSaveBlocked,
  type EarProgressState,
} from '../../../features/ear/earProgress';
import { LabEndLink, LabEndScreen, useLabEndGuest } from '../kit/LabEndScreen';
import { LabHeader } from '../kit/LabNavBar';
import { useEntitlement } from '../../../features/commercial/EntitlementProvider';
import { SeeItView } from './SeeItView';
import { useIsTablet } from '../../../theme/useIsTablet';
import { cardColumn } from '../../../theme/readingColumn';
// Screen Guide (owner 2026-10-31): the ⓘ "this screen, explained" key, one
// guide per module (the what's-left guide while FINISH is open). The chip rule
// keeps AccuracyNote for live-mic tools and real-world measurements only; these
// drills play clips the app renders, so the ⓘ takes the chip's spot and the
// playback honesty it carried lives in EAR_HOME_GUIDE.teaches.
import { ScreenGuideHost } from '../../../features/lab/screenGuide';
import { EAR_END_GUIDE, EAR_SCREEN_GUIDES } from './earTrainingScreenGuides';
import { useLabClipBuffer } from '../../../features/lab/useLabClipBuffer';
import {
  EAR_SOURCES, earSourceById, programFromClip, resolveEarSource, type EarSourceId,
} from '../../../features/ear/earPrograms';
import type { EarProgram } from '../../../features/ear/earTypes';
import { REQUIRED_EAR_LEVEL, earModuleKey } from '../../../features/lab/trainingLabKeys';
import { reportTrainingComplete } from '../../../features/lab/trainingSignal';

const FATIGUE_MS = 15 * 60 * 1000;
const TOP_LEVEL_REPLAYS = 2;
/** Spec §1: rounds are ten trials — a bounded set with a summary gives the
 *  session a shape and a natural place to stop. */
const ROUND = 10;
/** Spec §1 anti-gaming: never the same parameter twice in a row. */
const NO_REPEAT_TRIES = 4;

type Phase = 'rendering' | 'answering' | 'feedback';

/** The parameters a trial tests, for the no-repeat rule. */
const trialKey = (t: EarTrial) => `${t.question}|${t.reveal}`;

/**
 * Chips per row from the LONGEST label, so "12.5 kHz" on a 25-chip grid or
 * "RF interference (emulation)" never truncates to an ellipsis (the honesty
 * tag is the part that got cut). Decks over 12 use the compact chip.
 */
function chipLayout(labels: string[]): { perRow: number; compact: boolean } {
  const n = labels.length;
  if (n <= 3) return { perRow: Math.max(1, n), compact: false };
  if (n <= 4) return { perRow: 2, compact: false };
  const compact = n > 12;
  const maxLen = Math.max(...labels.map((l) => l.length));
  const pxPerChar = compact ? 6.9 : 7.5;
  const pad = compact ? 12 : 20;
  const est = Math.floor((328 + 8) / (maxLen * pxPerChar + pad + 8));
  return { perRow: Math.max(2, Math.min(5, est)), compact };
}

/** Targeted miss feedback — where the pick sat relative to the truth. */
// NEW COPY
function missLine(trial: EarTrial, picked: number): string | null {
  if (picked === trial.correct) return null;
  const pick = trial.answers[picked]?.label ?? '—';
  const ans = trial.answers[trial.correct].label;
  if (trial.ordered) {
    const u = trial.ordered.unit;
    const pa = u?.at[picked];
    const ca = u?.at[trial.correct];
    // a real unit (semitones) when the trial gives one; else chip steps
    const d = u && pa != null && ca != null ? pa - ca : picked - trial.correct;
    const n = Math.abs(d);
    const word = u && pa != null && ca != null ? u.word : 'step';
    return `You picked ${pick} — ${n} ${word}${n > 1 ? 's' : ''} ${d < 0 ? trial.ordered.low : trial.ordered.high}. It was ${ans}.`;
  }
  return `You picked ${pick}. It was ${ans}.`;
}

// NEW COPY
function roundVerdict(pct: number): string {
  if (pct >= 0.8) return 'sharp listening. Scores like this move you up a level.';
  if (pct >= 0.5) return 'solid. Next round, replay each miss with the answer in mind before you move on.';
  return 'a tough round. Play each clip again after the reveal. Hearing it with the answer in mind is how this skill grows.';
}

export function EarModuleScreen() {
  const insets = useSafeAreaInsets();
  // Tablet pass (owner 2026-09-29): the drill sits in the 760 card column and
  // its answer grid keeps fixed cells instead of stretching to the edges.
  const isTablet = useIsTablet();
  const route = useRoute<RouteProp<RootStackParamList, 'EarModule'>>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const mod = earModuleById(route.params.id);
  const { requestAudioOutput } = useAudioOutputGate();
  // HOUSE GUEST RULE (bug hunt 2026-09-30 pass 2): a signed-out guest's
  // ladder is neither restored nor written (see earProgress).
  setEarSaveBlocked(useLabEndGuest());

  const playerRef = useRef<EarClipPlayer | null>(null);
  /** FALSE once the screen has torn down. beginTrial now spans several ticks
   *  (the yield before synthesis, makeFresh's retries, the sliced base64 inside
   *  load) — so leaving a module mid-render used to let an in-flight beginTrial
   *  reach `player()` AFTER the boot effect's cleanup had disposed and nulled
   *  the ref. `??=` then RE-CREATED an EarClipPlayer that nothing ever disposes:
   *  a leaked expo-audio player per clip plus its cache WAVs, every time. The
   *  accessor now hands back null after teardown, and every await in beginTrial
   *  re-checks this flag (same shape as the file's prerenderToken guard). */
  const aliveRef = useRef(true);
  const player = (): EarClipPlayer | null =>
    aliveRef.current ? (playerRef.current ??= new EarClipPlayer()) : null;
  const stateRef = useRef<EarProgressState | null>(null);
  const nextTrialRef = useRef<EarTrial | null>(null);
  /** Bumped whenever a pre-render becomes stale (a new trial started, or the
   *  sub-bass setting changed). The pre-render now spans several ticks, so a
   *  fast NEXT can outrun it; without this it could file a trial drawn for the
   *  OLD level/setting after the new trial had already begun. */
  const prerenderToken = useRef(0);
  const lastKeyRef = useRef<string | null>(null);
  const busyRef = useRef(false);
  const seedRef = useRef((Date.now() ^ 0x5f3759df) >>> 0);
  const startedAt = useRef(Date.now());
  const scrollRef = useRef<ScrollView | null>(null);

  const [phase, setPhase] = useState<Phase>('rendering');
  const [trial, setTrial] = useState<EarTrial | null>(null);
  const [level, setLevel] = useState(1);
  const [picked, setPicked] = useState<number | null>(null);
  const [playing, setPlaying] = useState<number | null>(null);
  /** One token per play (bug hunt 2026-09-29): the clear-timer compared only
   *  the clip INDEX, so a stale timer from an earlier play of the same clip
   *  (■ then ▶ again inside its length) dropped the chip back to ▶ while the
   *  replay was still sounding. Only the latest play's timer may clear it. */
  const playTokenRef = useRef(0);
  /** Synchronous twins of `phase` / `playing` for the tap handlers (bug hunt
   *  2026-09-30 day): a same-frame double tap reads the render-time closure,
   *  so a doubled answer tap scored the trial TWICE (streak, level ladder and
   *  the saved history all counted it twice) and a doubled ▶ spent two of the
   *  top level's two replays on one listen. */
  const answeredRef = useRef(false);
  const playReqRef = useRef(false);
  const playingNowRef = useRef<number | null>(null);
  /** The trial's clips could NOT be loaded (K8, hunt 11 2026-10-04): a WAV
   *  write failing (disk full, cache cleared) used to be swallowed, and ▶
   *  then lit ■ over silence — or over the PREVIOUS trial's player, whose
   *  file load() had already deleted. Now the learner is told, and ▶ tries
   *  the load again before it asks for sound. */
  const loadFailedRef = useRef(false);
  const [clipError, setClipError] = useState<string | null>(null);
  // Shake-to-mute / idle lock / background silence the clip from outside;
  // put the chip back to ▶ with them (see useStopWhenSilenced).
  useStopWhenSilenced(playing != null, () => {
    playTokenRef.current++;
    playerRef.current?.stop();
    setPlaying(null);
  });
  // Leaving the screen (a pushed lesson/glossary, not only BACK) silences the
  // clip — it used to stop only on unmount (owner 2026-09-29 sound audit).
  useStopOnBlur(() => {
    playTokenRef.current++;
    playerRef.current?.stop();
    setPlaying(null);
  });
  playingNowRef.current = playing;
  const [plays, setPlays] = useState<number[]>([]);
  const [streak, setStreak] = useState(0);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  // How many answers the score pill rests on (earScoreWindowLabel).
  const [scoreAnswers, setScoreAnswers] = useState(0);
  const [levelMsg, setLevelMsg] = useState<string | null>(null);
  const [fatigued, setFatigued] = useState(false);
  const [subBassOk, setSubBassOk] = useState(true);
  const [phonesAcked, setPhonesAcked] = useState(false);
  const [roundAnswered, setRoundAnswered] = useState(0);
  const [roundScore, setRoundScore] = useState(0);

  // PROGRAM SOURCE (2026-10-01, modules with `realSources`): the synth stays
  // the default and the fallback; a recorded source is fetched only once the
  // learner picks it, and is used from the next trial on once it is ready.
  const [sourceId, setSourceId] = useState<EarSourceId>('synth');
  const source = earSourceById(sourceId);
  const clip = useLabClipBuffer(
    mod?.realSources ? source.labKey ?? null : null,
    mod?.realSources ? source.assetKey ?? null : null,
  );
  const program = useMemo<EarProgram | null>(
    () => (clip.status === 'ready' && clip.buffer ? programFromClip(source.name, clip.buffer) : null),
    [clip.status, clip.buffer, source.name],
  );
  const resolvedSource = resolveEarSource(source, clip, program);
  /** Read by makeFresh, so a pre-render always uses the CURRENT choice. */
  const programRef = useRef<EarProgram | undefined>(undefined);
  programRef.current = resolvedSource.program;
  /** Which recording each trial was DRAWN with (undefined = synth) — a trial
   *  can fall back to pink noise inside the module, so trial.source alone
   *  cannot say whether the learner's pick has reached the drill yet. */
  const drawnWith = useRef(new WeakMap<EarTrial, string | undefined>()).current;
  // The program a pre-render was drawn with changed (picked, loaded, failed):
  // drop the pre-render so NEXT TRIAL draws from the current source.
  useEffect(() => {
    prerenderToken.current++;
    nextTrialRef.current = null;
  }, [resolvedSource.program]);
  const pickSource = useCallback(
    (id: EarSourceId) => {
      // Tapping the chosen source after a failure is the retry.
      if (id === sourceId) {
        if (clip.status === 'error') clip.retry();
        return;
      }
      setSourceId(id);
    },
    [sourceId, clip],
  );

  const nextSeed = () => (seedRef.current = (seedRef.current * 1664525 + 1013904223) >>> 0);

  /** A trial that does not repeat the previous one's parameters.
   *
   *  ONE makeTrial is already a big synchronous DSP burst — measured in Node
   *  at 76 ms for `defect`, 54 ms for `clipping`, 47 ms for `band`. Running
   *  the no-repeat retries back-to-back in one tick measured 421 ms (worst
   *  496 ms) for `defect`, which on a phone's JS thread is seconds of a
   *  completely frozen app — no scroll, no BACK. Breathe between attempts so
   *  only ONE render is ever in flight per tick. The retries are rare, so the
   *  common path is unchanged; the trial produced is identical either way
   *  (the seed sequence and the key test are untouched). */
  const makeFresh = useCallback(
    async (lvl: number, subOk: boolean): Promise<EarTrial | null> => {
      if (!mod) return null;
      const program = programRef.current;
      let t = mod.makeTrial(lvl, nextSeed(), { subBassOk: subOk, program });
      for (let i = 0; i < NO_REPEAT_TRIES && trialKey(t) === lastKeyRef.current; i++) {
        await new Promise<void>((r) => setTimeout(r, 0));
        t = mod.makeTrial(lvl, nextSeed(), { subBassOk: subOk, program });
      }
      drawnWith.set(t, program?.name);
      return t;
    },
    [mod, drawnWith],
  );

  const beginTrial = useCallback(
    async (lvl: number, subOk: boolean, prerendered?: EarTrial | null) => {
      if (!mod || busyRef.current) return;
      busyRef.current = true;
      try {
        setPhase('rendering');
        setPicked(null);
        // Stop the clip too, not only the chip (bug hunt 2026-09-30): NEXT
        // during a replay left it sounding, and expo-audio's replace() on a
        // PLAYING player resumes — so the next trial's clip started unasked.
        playTokenRef.current++;
        playerRef.current?.stop();
        setPlaying(null);
        // Trial synthesis is a synchronous DSP burst — measured up to ~110 ms
        // per trial in Node (several times that on a phone), and makeFresh
        // retries up to NO_REPEAT_TRIES times when the key repeats. Without a
        // yield it runs in the SAME tick as setPhase('rendering'), so that
        // state can never paint and module entry reads as a frozen screen
        // (the class that froze the mixing lab's null test on device,
        // 2026-09-11). The pre-rendered path — the common answer→NEXT case,
        // already warmed in onAnswer — skips the yield and stays instant.
        if (!prerendered) await new Promise<void>((r) => setTimeout(r, 0));
        // The screen may have been left during that yield (and during every
        // await below) — a dead screen must never touch the player again.
        if (!aliveRef.current) return;
        // Any pre-render still in flight is for the trial AFTER this one and
        // was drawn before this level/setting — discard it (see onAnswer).
        prerenderToken.current++;
        const t = prerendered ?? (await makeFresh(lvl, subOk));
        if (!aliveRef.current) return;
        nextTrialRef.current = null;
        if (!t) return;
        lastKeyRef.current = trialKey(t);
        setPlays(t.clips.map(() => 0));
        let loadOk = true;
        try {
          await player()?.load(t.clips.map((c) => c.buf));
        } catch {
          // A failed load must never wedge the screen — the trial still shows,
          // the learner is TOLD (AUDIO_UNAVAILABLE_MESSAGE), and ▶ retries it.
          loadOk = false;
        }
        if (!aliveRef.current) return;
        loadFailedRef.current = !loadOk;
        setClipError(loadOk ? null : AUDIO_UNAVAILABLE_MESSAGE);
        answeredRef.current = false;
        setTrial(t);
        setPhase('answering');
      } finally {
        busyRef.current = false;
      }
    },
    [mod, makeFresh],
  );

  // Boot: progress + first trial.
  // ⛔ WAITS FOR `resolved` (bug pass 3, 2026-09-30; the kit/PagedLab fix):
  // before the tier is known the save-block flag reads false, so a signed-out
  // device restored — and then kept saving over — the previous account's
  // ladder. `resolved` flips once, bounded; the screen shows RENDERING.
  const { resolved } = useEntitlement();
  useEffect(() => {
    if (!resolved) return;
    aliveRef.current = true;
    let alive = true;
    (async () => {
      const s = await loadEarProgress();
      if (!alive || !mod) return;
      stateRef.current = s;
      const p = s.modules[mod.id] ?? emptyModuleProgress();
      const lvl = Math.min(p.level, mod.levels);
      setLevel(lvl);
      setStreak(p.streak);
      setAccuracy(recentAccuracy(p));
      setScoreAnswers(p.trials.length);
      setSubBassOk(s.subBassOk);
      void beginTrial(lvl, s.subBassOk);
    })();
    return () => {
      alive = false;
      aliveRef.current = false;
      playerRef.current?.dispose();
      playerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolved]);

  // 15-minute fatigue nudge (spec §1) — checked once a minute.
  useEffect(() => {
    const t = setInterval(() => {
      if (Date.now() - startedAt.current > FATIGUE_MS) setFatigued(true);
    }, 60000);
    return () => clearInterval(t);
  }, []);

  const replayCap = mod && level >= mod.levels ? TOP_LEVEL_REPLAYS : Infinity;

  const onPlay = useCallback(
    async (i: number) => {
      if (!trial) return;
      // The ■ chip means STOP — tapping the clip that is playing stops it.
      if (playing === i || playingNowRef.current === i) {
        player()?.stop();
        playingNowRef.current = null;
        setPlaying(null);
        return;
      }
      if (phase === 'answering' && plays[i] >= replayCap) return;
      // One start at a time: the second tap of a double tap is dropped, not
      // counted as a second replay (see answeredRef).
      if (playReqRef.current) return;
      playReqRef.current = true;
      let okOut = false;
      let fence: (() => FenceBlock | null) | null = null;
      try {
        // The trial's load failed: try it again BEFORE the gate ask, so a
        // play still starts synchronously after the gate's answer. A load
        // never sounds. Still failing → the shared message, and no ■.
        if (loadFailedRef.current) {
          if (busyRef.current) return;
          busyRef.current = true;
          try {
            await player()?.load(trial.clips.map((c) => c.buf));
            loadFailedRef.current = false;
            if (aliveRef.current) setClipError(null);
          } catch {
            if (aliveRef.current) setClipError(AUDIO_UNAVAILABLE_MESSAGE);
            return;
          } finally {
            busyRef.current = false;
          }
          if (!aliveRef.current) return;
        }
        // The fence (armFence): a stop-all, or a screen pushed over the drill while the gate was
        // open, wins — the clip never starts behind the learner (toddler P1 2026-12-01).
        fence = armFence(() => navigation.isFocused());
        okOut = await requestAudioOutput();
      } finally {
        playReqRef.current = false;
      }
      // The gate is an await — the learner can leave while it is open, or tap
      // NEXT TRIAL: a play landing while beginTrial is swapping the clips
      // started the PLAYING player that replace() then resumed into the next
      // trial's clip, unasked (bug pass 2026-10-01).
      if (!okOut || !aliveRef.current || busyRef.current) return;
      if (!fence || fence() !== null) return;
      player()?.play(i);
      playingNowRef.current = i;
      setPlaying(i);
      const my = ++playTokenRef.current;
      if (phase === 'answering') setPlays((p) => p.map((n, j) => (j === i ? n + 1 : n)));
      const buf = trial.clips[i].buf;
      const ms = (isStereo(buf) ? buf.l.length : buf.length) / 48;
      setTimeout(() => {
        // A screen left mid-clip takes no update (pattern hunt P10, 2026-10-02).
        if (aliveRef.current && my === playTokenRef.current) setPlaying((cur) => (cur === i ? null : cur));
      }, ms + 60);
    },
    [trial, phase, plays, playing, replayCap, requestAudioOutput],
  );

  const onAnswer = useCallback(
    (i: number) => {
      // PLAY FIRST (owner decision 4): no answer before every clip has sounded.
      if (!mod || !trial || phase !== 'answering' || answeredRef.current || !earAnswersUnlocked(plays)) return;
      answeredRef.current = true;
      player()?.stop();
      setPlaying(null);
      setPicked(i);
      setPhase('feedback');
      const score = i === trial.correct ? 1 : trial.near?.includes(i) ? 0.5 : 0;
      const s = stateRef.current ?? { modules: {}, subBassOk: true };
      const p = s.modules[mod.id] ?? emptyModuleProgress();
      const { next, leveledUp, leveledDown } = applyTrial(p, mod.levels, score);
      s.modules[mod.id] = next;
      stateRef.current = s;
      void saveEarProgress(s);
      // CERTIFICATE CREDIT (owner 2026-10-13): a module counts once its
      // mastered level reaches REQUIRED_EAR_LEVEL (trainingLabKeys — why 2).
      // Preview earns nothing; a guest's report is held for the sign-in hand-off.
      if (next.mastered >= REQUIRED_EAR_LEVEL) reportTrainingComplete(earModuleKey(mod.id));
      setStreak(next.streak);
      setAccuracy(recentAccuracy(next));
      setScoreAnswers(next.trials.length);
      setLevel(next.level);
      setRoundAnswered((n) => n + 1);
      setRoundScore((v) => v + score);
      setLevelMsg(
        leveledUp
          ? `Level up — ${mod.levelNames[next.level - 1] ?? `level ${next.level}`}`
          : leveledDown
            ? 'Stepping back a level — score 80 % over 20 answers to move up again'
            : null,
      );
      // Pre-render the next trial while the learner reads the feedback.
      const lvl = next.level;
      const subOk = s.subBassOk;
      const my = ++prerenderToken.current;
      setTimeout(() => {
        // The learner can leave during these 50 ms. makeFresh is a 47-110 ms
        // SYNCHRONOUS DSP burst (measured, see makeFresh) — running it for a
        // dead screen just steals the JS thread during the back transition
        // (perf audit 2026-09-11).
        if (!aliveRef.current) return;
        void (async () => {
          try {
            const t = await makeFresh(lvl, subOk);
            if (my === prerenderToken.current) nextTrialRef.current = t;
          } catch {
            if (my === prerenderToken.current) nextTrialRef.current = null;
          }
        })();
      }, 50);
    },
    [mod, trial, phase, makeFresh, plays],
  );

  // PLAY FIRST (owner decision 4, 2026-11-14): see earAnswersUnlocked.
  const unlocked = earAnswersUnlocked(plays);
  const soundOff = useSoundOff();

  const roundDone = roundAnswered >= ROUND;

  /**
   * WHAT'S LEFT (emulator pass 2026-10-14): rounds used to loop on NEXT ROUND
   * with no end. FINISH · SEE WHAT'S LEFT (always offered at feedback, never
   * required) swaps the shared LabEndScreen in for the drill; the drill keeps
   * its state underneath, so CARRY ON returns to it as left. The
   * rows come from THIS screen's ladder (stateRef — a guest's session ladder
   * included) through the lab's existing credit rule (earLabEnd).
   */
  const [ending, setEnding] = useState(false);
  const openEnd = useCallback(() => {
    playTokenRef.current++;
    playerRef.current?.stop();
    setPlaying(null);
    setEnding(true);
  }, []);
  // Android BACK on the end screen returns to the drill (not out of the lab).
  const closeEnd = useCallback(() => {
    setEnding(false);
    return true;
  }, []);
  useBackWhileFocused(ending, closeEnd);
  const jumpTo = useCallback(
    (id: string) => {
      setEnding(false);
      if (!mod || id === mod.id) return;
      navigation.replace('EarModule', { id: id as EarModuleId });
    },
    [mod, navigation],
  );

  const onNext = useCallback(() => {
    if (!mod || busyRef.current) return;
    if (roundDone) {
      setRoundAnswered(0);
      setRoundScore(0);
    }
    void beginTrial(level, subBassOk, nextTrialRef.current);
  }, [mod, level, subBassOk, roundDone, beginTrial]);

  const toggleSubBass = useCallback(() => {
    const s = stateRef.current;
    if (!s) return;
    s.subBassOk = !s.subBassOk;
    setSubBassOk(s.subBassOk);
    // The pre-rendered next trial was drawn under the old setting — and so is
    // any pre-render still in flight.
    prerenderToken.current++;
    nextTrialRef.current = null;
    void saveEarProgress(s);
  }, []);

  const layout = useMemo(() => chipLayout(trial?.answers.map((a) => a.label) ?? []), [trial]);

  if (!mod) {
    return (
      <View style={styles.root}>
        <Text style={styles.title}>This module couldn’t be opened. Go back to the module list and try again.</Text>
      </View>
    );
  }

  const needsAck = mod.phones === 'required' && !phonesAcked;
  const trialNo = Math.min(ROUND, roundAnswered + (phase === 'feedback' ? 0 : 1));
  const roundPct = roundAnswered ? roundScore / roundAnswered : 0;

  // The transport is built ONCE and handed to the page AND to the SEE IT
  // panel's full-screen dock, so the learner can hear the clip again while
  // the plot is enlarged (D35, full-screen pass 2026-09-30) — same element,
  // same state.
  const transport = trial ? (
    <View style={styles.transportRow}>
      {trial.clips.map((c, i) => {
        const capped = phase === 'answering' && plays[i] >= replayCap;
        const name = c.label === '▶' ? 'the clip' : `clip ${c.label}`;
        return (
          <Pressable
            key={i}
            onPress={() => void onPlay(i)}
            disabled={capped}
            style={[styles.clipChip, playing === i && styles.clipChipActive, capped && styles.clipChipCapped]}
            accessibilityRole="button"
            accessibilityLabel={playing === i ? `Stop ${name}` : `Play ${name}`}
            accessibilityHint={capped ? 'No replays left at this level' : undefined}
            accessibilityState={{ disabled: capped }}
            // Twin of accessibilityState, which RNW 0.21 drops. The value
            // the DOM actually gets comes from the `disabled` prop above
            // (RNW's Pressable emits its own aria-disabled after spreading
            // props); both say `capped`, so the two agree.
            aria-disabled={capped}
          >
            <Text style={[styles.clipText, playing === i && styles.clipTextActive]}>
              {playing === i ? '■' : '▶'} {c.label !== '▶' ? c.label : ''}
            </Text>
            {phase === 'answering' && replayCap !== Infinity ? (
              <Text style={styles.capText}>{Math.max(0, replayCap - plays[i])} left</Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  ) : null;

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      <ScreenGuideHost regions={false} resetKey={ending ? 'end' : mod.id}>
      {/* The shared lab header (kit/LabNavBar, 2026-09-30): ‹ leaves the
          module back to the hub, which IS the menu — so no strip here, and
          NEXT › below means a lab move only; the drill's own button reads
          NEXT TRIAL › / NEXT ROUND ›. The ⓘ guide key sits after the
          accuracy pill (the uncalibrated-playback note moved into the
          guide under the chip rule, owner 2026-10-31). */}
      <LabHeader
        title={mod.title.toUpperCase()}
        subtitle={`Level ${level} · ${mod.levelNames[level - 1] ?? ''}`}
        guide={ending ? EAR_END_GUIDE : EAR_SCREEN_GUIDES[mod.id]}
        guideTitle={ending ? 'WHAT’S LEFT' : undefined}
        right={
          <>
            <View
              style={styles.statPill}
              accessible
              accessibilityLabel={accuracy != null ? `Accuracy ${Math.round(accuracy * 100)} percent ${earScoreWindowLabel(scoreAnswers).a11y}` : 'No trials yet'}
            >
              <Text style={styles.statText}>
                {accuracy != null ? `${Math.round(accuracy * 100)}%` : '—'}
              </Text>
              <Text style={styles.statSub}>{accuracy != null ? earScoreWindowLabel(scoreAnswers).sub : 'last 20'}</Text>
            </View>
          </>
        }
      />

      {ending ? (
        <View style={{ flex: 1 }}>
          {(() => {
            const s = stateRef.current;
            const unread = !s || isEarProgressUnreadable(s);
            return (
              <LabEndScreen
                labId="ear-training"
                labTitle="Ear Training Lab"
                units={unread ? EAR_MODULES.map((m) => ({ id: m.id, label: m.title })) : earEndUnits(EAR_MODULES, s.modules)}
                cleared={unread ? new Set<string>() : earCreditedIds(EAR_MODULES, s.modules)}
                unreadable={!!s && unread}
                mode="credit"
                noun="module"
                // The way back to the drill as it was left (also: this
                // module's own row, and Android BACK). The header ‹ still
                // leaves to the module list, as everywhere.
                extra={<LabEndLink label={`CARRY ON · ${mod.title.toUpperCase()} ›`} onPress={() => setEnding(false)} />}
                onJump={jumpTo}
                onPracticeAgain={() => jumpTo(EAR_MODULES[0].id)}
                onDone={() => safeGoBack(navigation)}
                doneLabel="DONE · BACK TO THE MODULE LIST"
                bottomInset
              />
            );
          })()}
        </View>
      ) : (
      <ScrollView ref={scrollRef} contentContainerStyle={[styles.scroll, cardColumn, { paddingBottom: insets.bottom + 24 }]}>
        {needsAck ? (
          <View style={styles.ackCard}>
            <Text style={styles.ackTitle}>HEADPHONES REQUIRED</Text>
            <Text style={styles.body}>
              This module trains your ear for the stereo image. Phone speakers collapse it, so scoring only
              counts on headphones.
            </Text>
            <Pressable style={styles.ackBtn} onPress={() => setPhonesAcked(true)} accessibilityRole="button">
              <Text style={styles.ackBtnText}>I'M ON HEADPHONES</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.noteRow}>
              <Text style={styles.note}>
                {mod.phones === 'required' ? '🎧 required' : mod.phones === 'recommended' ? '🎧 suggested' : '🔊 any playback'} · {mod.playbackNote}
              </Text>
            </View>
            <View style={styles.objective}>
              <Text style={styles.objectiveEyebrow}>LISTEN FOR</Text>
              <Text style={styles.objectiveText}>{mod.listenFor}</Text>
            </View>
            {mod.hasSubBassTrials ? (
              <Pressable
                onPress={toggleSubBass}
                style={styles.subBassRow}
                accessibilityRole="switch"
                accessibilityState={{ checked: !subBassOk }}
                // RNW 0.21 drops the accessibilityState object; aria-checked is what
                // reaches the DOM, and it is valid (and required) on role=switch.
                aria-checked={!subBassOk}
                accessibilityLabel="My playback can't reproduce sub-bass — skip trials at or below 80 hertz"
              >
                <Text style={[styles.subBassBox, !subBassOk && styles.subBassBoxOn]} importantForAccessibility="no">{!subBassOk ? '✓' : ''}</Text>
                <Text style={styles.subBassText} importantForAccessibility="no">My playback can't reproduce sub-bass (skip ≤80 Hz trials)</Text>
              </Pressable>
            ) : null}
            {mod.realSources ? (
              <View style={styles.srcBlock}>
                <View style={styles.srcRow} accessibilityRole="radiogroup" accessibilityLabel="Sound source">
                  <Text style={styles.srcEyebrow} importantForAccessibility="no">SOURCE</Text>
                  {EAR_SOURCES.map((s) => {
                    const on = s.id === sourceId;
                    return (
                      <Pressable
                        key={s.id}
                        onPress={() => pickSource(s.id)}
                        style={[styles.srcChip, on && styles.srcChipOn]}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: on }}
                        // RNW 0.21 drops accessibilityState; aria-checked reaches the DOM.
                        aria-checked={on}
                        accessibilityLabel={s.id === 'synth' ? 'Synthesized source' : `Recorded ${s.name}`}
                      >
                        <Text style={[styles.srcText, on && styles.srcTextOn]}>{s.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                {resolvedSource.note ? (
                  <Text style={styles.srcNote}>{resolvedSource.note}</Text>
                ) : sourceId !== 'synth' && trial && phase !== 'rendering' && drawnWith.get(trial) !== source.name ? (
                  // NEW COPY
                  <Text style={styles.srcNote}>The recorded {source.name} starts with the next trial.</Text>
                ) : null}
              </View>
            ) : null}
            {fatigued ? (
              <Text style={styles.fatigue} accessibilityRole="alert">
                You’re 15 minutes in, and ears tire fast during careful listening. A 5-minute break makes the next round sharper.
              </Text>
            ) : null}

            {phase === 'rendering' || !trial ? (
              <Text style={styles.rendering}>Rendering the clips…</Text>
            ) : (
              <>
                {/* Every drill is a listening task (fix round 2026-11-14, S3 §2): the question's NEEDS SOUND tag turns amber while sound is off. Phase 3: no "of 10" progress counter. */}
                <Text style={styles.roundLine}>
                  Trial {trialNo} · Streak {streak}
                </Text>
                <Text style={styles.question}>{trial.question} <NeedsSoundTag /></Text>
                {transport}
                {clipError ? (
                  <Text style={styles.clipError} accessibilityRole="alert">
                    {clipError}
                  </Text>
                ) : null}
                {/* PLAY FIRST (owner decision 4, 2026-11-14): the answers open once every
                    clip has sounded; with sound off the drill says so and offers a way on. */}
                {phase === 'answering' && !unlocked ? (
                  <View style={{ gap: 6 }}>
                    <Text style={styles.playFirst} accessibilityLiveRegion="polite">{earPlayFirstLine(soundOff)}</Text>
                    {soundOff ? (
                      // Not the retired back-arrow word (labNavLaw); the header ‹ still leaves the lab.
                      <Pressable onPress={() => safeGoBack(navigation)} accessibilityRole="button" accessibilityLabel="Go to the module list" style={styles.playFirstBack}>
                        <Text style={styles.playFirstBackText}>TO THE MODULE LIST ›</Text>
                      </Pressable>
                    ) : null}
                  </View>
                ) : null}

                <View style={styles.answerWrap}>
                  {trial.answers.map((a, i) => {
                    const isCorrect = phase === 'feedback' && i === trial.correct;
                    const isWrongPick = phase === 'feedback' && picked === i && i !== trial.correct;
                    return (
                      <Pressable
                        key={i}
                        onPress={() => onAnswer(i)}
                        disabled={phase !== 'answering' || !unlocked}
                        style={[
                          styles.answerChip,
                          layout.compact && styles.answerChipCompact,
                          { minWidth: `${Math.floor(100 / layout.perRow) - 2}%` },
                          // Tablet (owner 2026-09-29): a row's LAST chip grew to the
                          // full width ("16 kHz" was a 770 pt bar). Fixed cells.
                          isTablet && { flexGrow: 0, width: `${Math.floor(100 / layout.perRow) - 2}%` },
                          isCorrect && styles.answerCorrect,
                          isWrongPick && styles.answerWrong,
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={`${a.label}${isCorrect ? ', correct answer' : isWrongPick ? ', your pick, not correct' : ''}`}
                        accessibilityState={{ disabled: phase !== 'answering' || !unlocked, selected: picked === i }}
                        // Twin of accessibilityState, which RNW 0.21 drops. aria-disabled's
                        // DOM value comes from the `disabled` prop above (RNW's Pressable
                        // emits its own after spreading props); both say the same thing.
                        // Correctness/your-pick is also carried in accessibilityLabel, which
                        // is what actually announces on web. The chosen/not-chosen state uses
                        // aria-pressed: aria-selected is invalid (and inert) on role=button.
                        aria-disabled={phase !== 'answering' || !unlocked}
                        aria-pressed={picked === i}
                      >
                        <Text
                          style={[
                            styles.answerText,
                            layout.compact && styles.answerTextCompact,
                            isCorrect && styles.answerTextOn,
                            isWrongPick && styles.answerTextWrong,
                          ]}
                          numberOfLines={2}
                        >
                          {a.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {phase === 'feedback' ? (
                  <View
                    style={styles.feedback}
                    onLayout={(e) => {
                      // Long grids push the verdict below the fold — bring it up.
                      scrollRef.current?.scrollTo({ y: Math.max(0, e.nativeEvent.layout.y - 12), animated: true });
                    }}
                  >
                    <Text
                      style={picked === trial.correct ? styles.verdictGood : trial.near?.includes(picked ?? -1) ? styles.verdictNear : styles.verdictBad}
                      accessibilityRole="header"
                    >
                      {picked === trial.correct ? 'CORRECT' : trial.near?.includes(picked ?? -1) ? 'CLOSE — half credit' : 'NOT THIS TIME'}
                    </Text>
                    {levelMsg ? <Text style={styles.levelMsg}>{levelMsg}</Text> : null}
                    {picked != null && picked !== trial.correct ? (
                      <Text style={styles.miss}>{missLine(trial, picked)}</Text>
                    ) : null}
                    <Text style={styles.reveal}>{trial.reveal}</Text>
                    <Text style={styles.hearAgain}>Hear it again with the answer in mind — the ▶ buttons above still play.</Text>
                    <SeeItView trial={trial} controls={transport} />
                    {roundDone ? (
                      <View style={styles.roundCard} accessible accessibilityRole="summary">
                        <Text style={styles.roundTitle}>ROUND COMPLETE</Text>
                        <Text style={styles.roundText}>
                          {roundScore % 1 === 0 ? roundScore : roundScore.toFixed(1)} right this round — {roundVerdict(roundPct)}
                        </Text>
                      </View>
                    ) : null}
                    <Pressable
                      style={styles.nextBtn}
                      onPress={onNext}
                      accessibilityRole="button"
                      accessibilityLabel={roundDone ? 'Start the next round' : 'Next trial'}
                    >
                      <Text style={styles.nextText}>{roundDone ? 'NEXT ROUND ›' : 'NEXT TRIAL ›'}</Text>
                    </Pressable>
                    {/* Every lab ends with a "what's left" screen — offered
                        here at every reveal, never required. */}
                    <LabEndLink onPress={openEnd} />
                  </View>
                ) : null}
              </>
            )}
          </>
        )}
      </ScrollView>
      )}
      </ScreenGuideHost>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  // header / back / subtitle now live in kit/LabNavBar's LabHeader; `title`
  // stays for the "Module not found" fallback.
  title: { color: colors.textPrimary, fontFamily: fonts.oswaldSemiBold, fontSize: 17, letterSpacing: 1 },
  statPill: {
    alignItems: 'center', borderWidth: 1, borderColor: colors.hairline, borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 4, backgroundColor: '#121214',
  },
  statText: { color: colors.green, fontFamily: fonts.oswaldMedium, fontSize: 15 },
  statSub: { color: colors.textMuted, fontFamily: fonts.barlowCondensedRegular, fontSize: 10.5 },
  scroll: { paddingHorizontal: 16, gap: 10 },
  noteRow: { paddingVertical: 2 },
  note: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 12 },
  objective: {
    borderLeftWidth: 2, borderLeftColor: colors.amberLabel, paddingLeft: 10, paddingVertical: 2, gap: 2,
  },
  objectiveEyebrow: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 1.5 },
  objectiveText: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18 },
  subBassRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4, minHeight: 44 },
  subBassBox: {
    width: 20, height: 20, borderRadius: 4, borderWidth: 1, borderColor: colors.steelBorder,
    color: colors.green, textAlign: 'center', lineHeight: 18, fontSize: 13, backgroundColor: '#101012',
  },
  subBassBoxOn: { borderColor: colors.green },
  subBassText: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 12.5, flex: 1 },
  srcBlock: { gap: 4 },
  srcRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  srcEyebrow: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 1.5, marginRight: 2 },
  srcChip: {
    minHeight: 36, minWidth: 64, borderRadius: 10, borderWidth: 1, borderColor: colors.hairline,
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#131315', paddingHorizontal: 12,
  },
  srcChipOn: { borderColor: colors.green, backgroundColor: '#0f2416' },
  srcText: { color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 13.5 },
  srcTextOn: { color: colors.green },
  srcNote: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 16 },
  fatigue: { color: colors.gold, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
  rendering: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 14, paddingVertical: 30, textAlign: 'center' },
  roundLine: { color: colors.textMuted, fontFamily: fonts.barlowCondensedMedium, fontSize: 12, letterSpacing: 0.5, marginTop: 2 },
  playFirst: { color: colors.gold, fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18 },
  playFirstBack: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.hairline },
  playFirstBackText: { color: colors.textSecondary, fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 1 },
  question: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 17, lineHeight: 23 },
  transportRow: { flexDirection: 'row', gap: 12, marginVertical: 8 },
  clipChip: {
    minWidth: 72, minHeight: 52, borderRadius: 12, borderWidth: 1.5, borderColor: colors.steelBorder,
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#141416', paddingHorizontal: 14,
  },
  clipChipActive: { borderColor: colors.green, backgroundColor: '#12241a' },
  clipChipCapped: { opacity: 0.4 },
  clipText: { color: colors.textPrimary, fontFamily: fonts.oswaldMedium, fontSize: 17 },
  clipTextActive: { color: colors.green },
  capText: { color: colors.textMuted, fontFamily: fonts.barlowCondensedRegular, fontSize: 10.5, marginTop: 1 },
  clipError: { color: '#ff6b5e', fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
  answerWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  answerChip: {
    minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: colors.hairline,
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#131315',
    paddingHorizontal: 10, paddingVertical: 8, flexGrow: 1,
  },
  answerChipCompact: { paddingHorizontal: 6, paddingVertical: 6 },
  answerCorrect: { borderColor: colors.green, backgroundColor: '#0f2416' },
  answerWrong: { borderColor: colors.red, backgroundColor: '#241012' },
  answerText: { color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 14, textAlign: 'center' },
  answerTextCompact: { fontSize: 13 },
  answerTextOn: { color: colors.green },
  answerTextWrong: { color: colors.red },
  feedback: { marginTop: 6, gap: 6 },
  verdictGood: { color: colors.green, fontFamily: fonts.oswaldSemiBold, fontSize: 16, letterSpacing: 1 },
  verdictNear: { color: colors.gold, fontFamily: fonts.oswaldSemiBold, fontSize: 16, letterSpacing: 1 },
  verdictBad: { color: colors.red, fontFamily: fonts.oswaldSemiBold, fontSize: 16, letterSpacing: 1 },
  levelMsg: { color: colors.cyanBright, fontFamily: fonts.barlowMedium, fontSize: 13.5 },
  miss: { color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 14, lineHeight: 20 },
  reveal: { color: colors.textPrimary, fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20 },
  hearAgain: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 12 },
  roundCard: {
    marginTop: 10, borderRadius: 12, borderWidth: 1, borderColor: colors.steelBorder,
    backgroundColor: '#131315', padding: 14, gap: 4,
  },
  roundTitle: { color: colors.amberLabel, fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.5 },
  roundText: { color: colors.textPrimary, fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20 },
  nextBtn: {
    marginTop: 10, minHeight: 48, borderRadius: 12, backgroundColor: '#173021',
    borderWidth: 1, borderColor: colors.green, alignItems: 'center', justifyContent: 'center',
  },
  nextText: { color: colors.green, fontFamily: fonts.oswaldSemiBold, fontSize: 16, letterSpacing: 2 },  ackCard: {
    marginTop: 20, borderRadius: 14, borderWidth: 1, borderColor: colors.steelBorder,
    backgroundColor: '#131315', padding: 18, gap: 10,
  },
  ackTitle: { color: colors.gold, fontFamily: fonts.oswaldSemiBold, fontSize: 15, letterSpacing: 1.5 },
  body: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19 },
  ackBtn: {
    minHeight: 48, borderRadius: 12, backgroundColor: '#173021', borderWidth: 1, borderColor: colors.green,
    alignItems: 'center', justifyContent: 'center',
  },
  ackBtnText: { color: colors.green, fontFamily: fonts.oswaldSemiBold, fontSize: 14, letterSpacing: 1.5 },
});
