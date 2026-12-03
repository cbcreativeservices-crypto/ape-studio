/**
 * S13 — Scenarios as HOMEWORK (owner spec 2026-08-11).
 *
 * A topic's scenarios are grouped by term (up to 3 each). The homework is THREE
 * ROUNDS — one scenario per term per round — pre-assigned server-side so all of
 * a term's scenarios are covered across the rounds. Each round is a full pass
 * (one item per term); finishing a round shows an encouraging, concept-clustered
 * report; completing all 3 fills the Dashboard scenarios LED (rounds ÷ 3).
 *
 * Robustness: rounds are built from whatever scenarios exist per term (0/1/2/3),
 * so short buckets just yield shorter later rounds — never a crash.
 *
 * In-round: inline ✓/✕ + explanation, no retry; NEXT › moves on (no auto-advance since 2026-09-30). Progress persists
 * server-side (mid-round resume). The Ear Training (S12) method was retired
 * (Booth 2026-07-26).
 *
 * MY CUSTOM LIST (D12, server live 2026-10-27): achievementId 'flagged' runs
 * the same three rounds on `get_custom_list_scenarios` with the list's current
 * terms. Practice only — nothing is recorded: no record_scenario_answer, no
 * complete_scenario_round, no local method mirror, no exemption.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
// expo-image + a prefetch of every figure in the homework (perf hunt
// 2026-10-03): the next question's figure is already in the memory/disk cache
// when Next lands, instead of starting its download on that tap.
import { Image } from 'expo-image';
import { screenReaderOn } from '../../features/settings/a11y';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { menuClearance } from '../../components/nav/circleMenuPlaces';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AnswerCell, type AnswerCellState } from '../../components/AnswerCell';
import { AudioPlayer } from '../../components/AudioPlayer';
import { LedMeterWell } from '../../components/LedMeter';
import { StudioButton } from '../../components/StudioButton';
import { colors, fonts } from '../../theme/tokens';
import {
  SCENARIO_ROUNDS,
  buildRoundReport,
  completeScenarioRound,
  fetchCustomListScenarios,
  fetchScenarioHomework,
  recordScenarioAnswer,
  type RoundReport,
  type ScenarioAnswer,
  type ScenarioHomework,
  type ScenarioQ,
} from '../../features/study/scenarioHomework';
import { setLastStudyLocation } from '../../features/study/lastStudyLocation';
import { markScenariosExempt } from '../../features/study/scenarioExempt';
import { emitStudyProgress } from '../../features/study/sync';
import { saveLocalMethodStates } from '../../features/study/localProgress';
import {
  SCENARIO_ANSWERED_KEY,
  SCENARIO_TOTAL_KEY,
  scenarioAnsweredCounts,
} from '../../features/dashboard/topicPct';
import { SuggestCorrectionButton } from '../../features/study/SuggestCorrectionButton';
import type { ItemStates } from '../../features/study/api';
import { incBrainOutput, resetBrainOutput, setRunning, usePaceSettings, useRunning } from '../../features/study/paceStore';
import { PaceTimerBar } from '../../features/study/PaceTimerBar';
import { PaceTimerModal } from '../../features/study/PaceTimerModal';
import { StudyHeader } from './StudyHeader';
import { GuestStartReminder } from '../../features/lab/GuestStartReminder';
import type { StudyStackParamList } from '../../navigation/types';
import { readingColumn } from '../../theme/readingColumn';
import { isCustomListId } from '../../features/commercial/studyGate';
import { readTermList } from '../../features/flags/flaggedStore';

type Props = NativeStackScreenProps<StudyStackParamList, 'Scenarios'>;

const EXPLANATION_MS = 3000;

type Feedback = { correct: boolean; text: string };
type View5 = 'loading' | 'nocontent' | 'play' | 'report' | 'done';

export function ScenariosScreen({ route }: Props) {
  const { achievementId, topicName } = route.params;
  // MY CUSTOM LIST (D12): the list's terms, its own RPC, nothing recorded.
  const customMode = isCustomListId(achievementId);
  const insets = useSafeAreaInsets();
  // The circle menu's MENU button floats over the bottom-left corner (owner
  // 2026-11-20): the content ends above it (circleMenuPlaces.menuClearance).
  const menuClear = menuClearance(insets.bottom);
  const navigation = useNavigation();

  useFocusEffect(
    useCallback(() => {
      setLastStudyLocation({ kind: 'method', route: 'Scenarios', achievementId, topicName });
    }, [achievementId, topicName]),
  );

  const [hw, setHw] = useState<ScenarioHomework | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState<View5>('loading');
  const [activeRound, setActiveRound] = useState(1);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [multiSel, setMultiSel] = useState<Set<string>>(new Set());
  const [sequence, setSequence] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [report, setReport] = useState<RoundReport | null>(null);
  /** Did the server actually record the round this report is for?
   *  `null` = still asking. Drives the honest line on the report card. */
  const [roundSaved, setRoundSaved] = useState<boolean | null>(null);
  /** When the round did NOT reach the server: did the device at least KEEP
   *  it (the answers and the round, in the durable retry queue)? False =
   *  held in memory only — gone if the app closes first — and the report
   *  must not say "saved on this device" (pattern hunt wave 3, 2026-10-02). */
  const [roundKept, setRoundKept] = useState(true);
  /** An answer of the round in play that the device could not queue. */
  const answerUnkeptRef = useRef(false);
  /** Which finishRound the pending save belongs to — see finishRound. */
  const roundSaveTokenRef = useRef(0);
  // Why the nocontent view is showing: 'empty' = topic genuinely has no
  // scenarios (marked exempt so the quiz can still unlock); 'error' = the
  // homework failed to load (recoverable, NOT exempt).
  const [noContentReason, setNoContentReason] = useState<'empty' | 'error'>('empty');

  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const answersRef = useRef<Record<string, ScenarioAnswer>>({});
  // Local method-state mirror (parity with fill-in-blank / matching): the
  // Dashboard reads this for immediate scenarios engagement and it powers the
  // dev fast-complete flow (owner 2026-08-13). Production % still reads the
  // server round-based completion_pct — this mirror is inert there.
  const scenarioStatesRef = useRef<ItemStates>({});
  /** Latest homework for mirrorAnswered (a ref so judge's deps don't churn). */
  const hwRef = useRef<ScenarioHomework | null>(null);
  /**
   * MID-ROUND PROGRESS (TestFlight build 32, Frank): the server scenarios % only
   * moves when a whole round is completed, so the Dashboard / topic card /
   * Enrollments read 0% while a learner was nearly through round 1. Stamp the
   * answered and total counts (all rounds) into the local mirror; topicPct's
   * methodDisplayPct shows the larger of that share (capped at 99, display
   * only) and the server step. See SCENARIO_ANSWERED_KEY in topicPct.ts.
   */
  const mirrorAnswered = useCallback(() => {
    const { answered, total } = scenarioAnsweredCounts(hwRef.current?.rounds ?? [], answersRef.current);
    scenarioStatesRef.current[SCENARIO_ANSWERED_KEY] = { attempts: answered };
    scenarioStatesRef.current[SCENARIO_TOTAL_KEY] = { attempts: total };
  }, []);
  hwRef.current = hw;
  const initedRef = useRef(false);
  // Synchronous per-item guard (QA night 2026-08-31): same-tick multi-taps
  // saw batched state and could judge one question twice. Declared here (with
  // the other refs) so clearInteraction() can release it — see below.
  const answeredItemRef = useRef<string | null>(null);

  // Pace timer (practice aid — device-local, never blocks study). Available on
  // the 3 HOMEWORK methods, Scenarios included (owner 2026-08-13).
  const { settings: pace, setEnabled, setPreset } = usePaceSettings('scenarios');
  const running = useRunning('scenarios');
  const [timerOpen, setTimerOpen] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);

  // Fresh visit = fresh pace session: the clock (startRef/elapsedRef) is
  // per-instance and starts at 0 on mount, but the brain-output tally and the
  // running flag live in the module-level store and would otherwise carry over
  // from the previous visit (stale AHEAD/BEHIND offset at 0:00, or a paused
  // readout). Zero the tally and start running so the readout is consistent (B-138).
  useEffect(() => {
    resetBrainOutput('scenarios');
    setRunning('scenarios', true);
  }, []);

  // Pace clock: present while ENABLED; only ticks while also RUNNING. When
  // enabled-but-paused the clock HOLDS; disabling resets to 0.
  useEffect(() => {
    if (!pace.enabled) {
      startRef.current = null;
      elapsedRef.current = 0;
      setElapsed(0);
      resetBrainOutput('scenarios');
      return;
    }
    if (!running) return;
    startRef.current = Date.now() - elapsedRef.current * 1000;
    const id = setInterval(() => {
      if (startRef.current != null) {
        const e = (Date.now() - startRef.current) / 1000;
        elapsedRef.current = e;
        setElapsed(e);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [pace.enabled, running]);

  // RESET (owner 2026-12-02: every paced method has RESET) — the clock, the
  // pace bar's answered count and the brain-output tally go back to 0 (as
  // Fill in the Blank / Matching). Answers and progress are kept.
  const paceBaseRef = useRef<{ round: number; count: number }>({ round: 0, count: 0 });
  const handlePaceReset = useCallback(() => {
    paceBaseRef.current = { round: activeRoundRef.current, count: answeredInRoundRef.current };
    startRef.current = Date.now();
    elapsedRef.current = 0;
    setElapsed(0);
    resetBrainOutput('scenarios');
  }, []);

  const roundQuestions: ScenarioQ[] = hw?.rounds[activeRound - 1] ?? [];
  const total = roundQuestions.length;
  const answeredInRound = useMemo(
    () => roundQuestions.filter((q) => answersRef.current[q.id]).length,
    // recompute as the pointer moves / round changes
    [roundQuestions, idx, activeRound, view],
  );
  const answeredInRoundRef = useRef(answeredInRound);
  answeredInRoundRef.current = answeredInRound;
  const activeRoundRef = useRef(activeRound);
  activeRoundRef.current = activeRound;
  // The base only applies inside the round RESET was pressed in.
  const paceAnswered =
    paceBaseRef.current.round === activeRound
      ? Math.max(0, answeredInRound - paceBaseRef.current.count)
      : answeredInRound;

  /** Progress across the WHOLE homework — all 3 rounds, not the round you are in
   *  (owner 2026-09-20). The "Scenario progress" meter was filling from
   *  answeredInRound/total, so it ran 0->full three separate times and read
   *  "full" at the end of round 1 when two thirds of the work was still to come.
   *  `rounds` is always length SCENARIO_ROUNDS (assembleRounds seeds [[],[],[]]),
   *  so this counts the future rounds too. The per-item strip and the
   *  "ITEM n OF m · ROUND r OF 3" line stay per-round on purpose — they say
   *  which round they mean. */
  const { answeredAll, totalAll } = useMemo(() => {
    let answered = 0;
    let count = 0;
    for (const round of hw?.rounds ?? []) {
      count += round.length;
      for (const q of round) if (answersRef.current[q.id]) answered++;
    }
    return { answeredAll: answered, totalAll: count };
    // same recompute triggers as answeredInRound: answersRef is a ref
  }, [hw, idx, activeRound, view]);

  const clearInteraction = () => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    advanceTimer.current = null;
    // Release the per-item answer latch. It was only ever SET, so a question id
    // served again after "Start a fresh set" re-shuffled the same pool stayed
    // permanently un-answerable: taps did nothing and the round could not be
    // finished. Every transition point (advance / enterRound / finishRound)
    // runs through here, and the item is always changing at those points.
    answeredItemRef.current = null;
    setPicked(null);
    setMultiSel(new Set());
    setSequence([]);
    setFeedback(null);
  };

  const finishRound = useCallback(
    (rq: ScenarioQ[], r: number) => {
      clearInteraction();
      setReport(buildRoundReport(r, rq, answersRef.current));
      setRoundSaved(null); // asking; the report says so until we know
      // Only THIS round's answer may set the flag (bug pass 1, 2026-09-30): the
      // save is an unbounded network call, so on a slow link round 1's reply
      // could land on round 2's report (or the done screen) and state the
      // wrong round as saved or unsaved.
      const token = ++roundSaveTokenRef.current;
      setView('report');
      // My Custom List: practice only — no round to save, no mirror (D12).
      if (customMode) {
        setRoundSaved(true);
        return;
      }
      // Local "round finished" sentinel so the Dashboard's dev fast-complete can
      // treat scenarios as done even on topics with very few questions (owner
      // 2026-08-13). Inert in production (scenarios % reads server completion_pct).
      scenarioStatesRef.current._done = { correct: 1 };
      void saveLocalMethodStates(achievementId, 'scenarios', scenarioStatesRef.current);
      // The answers of THIS round that the device refused to queue, read once
      // for the report and cleared for the next round.
      const answersKept = !answerUnkeptRef.current;
      answerUnkeptRef.current = false;
      // This round's answers go along, so a round the server says is
      // incomplete (an answer that never landed) can be re-sent (R5).
      const roundAnswers = rq
        .filter((q) => answersRef.current[q.id])
        .map((q) => ({ questionId: q.id, correct: answersRef.current[q.id].correct }));
      void completeScenarioRound(achievementId, r, roundAnswers).then(({ roundsCompleted, saved, queued }) => {
        // Only advance the local rounds count when the SERVER took it. Bumping
        // it on a queued-but-unsent round is what made the Dashboard LED and
        // the report disagree with the database.
        if (saved) {
          setHw((prev) =>
            prev ? { ...prev, roundsCompleted: Math.max(prev.roundsCompleted, roundsCompleted) } : prev,
          );
        }
        if (token === roundSaveTokenRef.current) {
          setRoundSaved(saved);
          // "Saved on this device" only when the device KEPT it (wave 3).
          setRoundKept(saved || (queued !== false && answersKept));
        }
      });
    },
    [achievementId, customMode],
  );

  /** Set up play for round r: resume at the first unanswered item, or finish the
   *  round outright if there's nothing (short/empty bucket) left to answer. */
  const enterRound = useCallback(
    (rq: ScenarioQ[], r: number) => {
      const first = rq.findIndex((q) => !answersRef.current[q.id]);
      /**
       * ⛔ RECORD THE ROUND BEFORE THE EARLY RETURN (owner 2026-09-21 bug pass).
       *
       * `setActiveRound` used to sit below the `first === -1` branch, so
       * entering a round whose questions are ALREADY answered — which is what
       * resuming a part-finished topic does — reported that round and left
       * `activeRound` at its initial 1.
       *
       * The next-round button reads `activeRound`, so it then offered
       * `rounds[1]` again: "Begin Round 3" re-ran Round 2, which was also
       * already answered, which reported and again left `activeRound` at 1.
       * Round 3 was unreachable, and since Scenarios is a hard requirement for
       * the quiz, the whole topic dead-ended for anyone who left mid-way.
       *
       * `finishRound` takes the round explicitly and never reads this state,
       * so setting it first changes nothing else.
       */
      setActiveRound(r);
      if (rq.length === 0 || first === -1) {
        finishRound(rq, r);
        return;
      }
      clearInteraction();
      setIdx(first);
      setView('play');
    },
    [finishRound],
  );

  // initial load
  useEffect(() => {
    let alive = true;
    // My Custom List: the stored list's current terms (an unreadable list is
    // the honest "couldn't load" face, never an empty one).
    (customMode
      ? readTermList('starred').then((ids) => fetchCustomListScenarios(ids), () => null)
      : fetchScenarioHomework(achievementId)
    ).then((h) => {
      if (!alive) return;
      setHw(h);
      setLoaded(true);
      // Warm every image figure in all rounds; failures are silent (the
      // <Image> still loads on its own when shown).
      const figures = [
        ...new Set(
          (h?.rounds ?? []).flat().flatMap((q) => (q.media?.kind === 'image' ? [q.media.url] : [])),
        ),
      ];
      if (figures.length) Image.prefetch(figures, 'memory-disk').catch(() => {});
    });
    return () => {
      alive = false;
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
    };
  }, [achievementId, customMode]);

  // one-time setup once the plan is loaded
  useEffect(() => {
    if (!loaded || initedRef.current) return;
    initedRef.current = true;
    if (!hw) {
      // Homework failed to load (RPC error / no auth / offline). This is NOT a
      // confirmation that the topic lacks scenarios — do NOT exempt it, or a
      // transient failure would falsely unlock the quiz. Recoverable: leaving
      // and re-entering re-fetches.
      setNoContentReason('error');
      setView('nocontent');
      return;
    }
    if (!hw.rounds.some((r) => r.length > 0)) {
      // Homework loaded but the topic genuinely has zero scenario questions.
      // Record the exemption (owner launch-triage E4) so the Dashboard stops
      // treating scenarios as an unsatisfiable term of the quiz gate, then nudge
      // any live Dashboard to recompute the unlock.
      setNoContentReason('empty');
      // The list has no quiz gate to exempt (D12): nothing is written for it.
      if (!customMode) void markScenariosExempt(achievementId).then(() => emitStudyProgress());
      setView('nocontent');
      return;
    }
    answersRef.current = { ...hw.answers };
    // Answers already on the server (resume / another device) count too.
    hwRef.current = hw;
    mirrorAnswered();
    if (!customMode) void saveLocalMethodStates(achievementId, 'scenarios', scenarioStatesRef.current);
    if (hw.roundsCompleted >= SCENARIO_ROUNDS) {
      setRoundSaved(true); // the server's own count says every round is in
      setView('done');
      return;
    }
    enterRound(hw.rounds[hw.currentRound - 1] ?? [], Math.min(SCENARIO_ROUNDS, hw.currentRound));
  }, [loaded, hw, enterRound, mirrorAnswered, achievementId, customMode]);

  const item = view === 'play' ? roundQuestions[idx] : null;

  const nextUnanswered = (from: number) => {
    for (let j = from; j < roundQuestions.length; j++) {
      if (!answersRef.current[roundQuestions[j].id]) return j;
    }
    return -1;
  };

  const advance = useCallback(() => {
    // ONE ADVANCE PER ANSWER (bug pass 3, 2026-09-30). NEXT and the verdict
    // banner both call this, and a double tap lands before the re-render that
    // hides them — on the round's last item that ran finishRound twice: two
    // complete_scenario_round calls, or two queued 'complete' entries offline.
    // The answer latch is set by every judge and cleared by clearInteraction()
    // below, so the second call finds it already released.
    if (answeredItemRef.current === null) return;
    clearInteraction();
    const nextI = nextUnanswered(idx + 1);
    if (nextI === -1) finishRound(roundQuestions, activeRound);
    else {
      setIdx(nextI);
      // The card is redrawn in place, so say that it is a new one (W4).
      AccessibilityInfo.announceForAccessibility(
        `Scenario ${nextI + 1} of ${roundQuestions.length}`,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, roundQuestions, activeRound, finishRound]);

  const judge = useCallback(
    (correct: boolean) => {
      if (!item) return;
      answersRef.current[item.id] = { round: activeRound, correct };
      // False = neither sent nor kept in the durable queue (held in memory
      // only): the round report must not claim "saved on this device".
      // My Custom List records nothing (D12).
      if (!customMode) {
        void recordScenarioAnswer(achievementId, item.id, activeRound, correct).then((kept) => {
          if (!kept) answerUnkeptRef.current = true;
        });
      }
      // Mirror engagement locally so the Dashboard reflects scenarios progress
      // right away (and dev fast-complete can reach the quiz).
      scenarioStatesRef.current[item.id] = {
        attempts: (scenarioStatesRef.current[item.id]?.attempts ?? 0) + 1,
        correct: correct ? 1 : (scenarioStatesRef.current[item.id]?.correct ?? 0),
      };
      mirrorAnswered();
      if (!customMode) void saveLocalMethodStates(achievementId, 'scenarios', scenarioStatesRef.current);
      if (correct) incBrainOutput('scenarios');
      setFeedback({ correct, text: item.explanation });
      /* ── THE VERDICT AND THE TEACHING WERE BOTH SILENT ───────────────────
         (2026-09-18, pass 5 · W4)

         Scenarios shows the verdict and the explanation, then auto-advances in
         three seconds. Neither is announced and neither moves focus, so a
         screen-reader user answered, heard nothing, and the question changed
         underneath them. The explanation IS the teaching in this method — a
         scenario you got wrong and were never told why about is worth less
         than not answering it.

         Said as one utterance so the verdict cannot be cut off by the
         explanation starting. */
      /* W18 (2026-09-18): EXPLANATION_MS is three seconds, which is how long a
         SIGHTED learner needs to register a colour. It is not how long a screen
         reader needs to read the explanation — and in this method the
         explanation IS the lesson, so the teaching was being cut off mid-word
         by the next question. With a reader on, the banner waits; it is already
         a Pressable onPress={advance}, so there is a way onward and nobody is
         stranded. */
      AccessibilityInfo.announceForAccessibility(
        `${correct ? 'Correct' : 'Incorrect'}. ${item.explanation}${
          screenReaderOn() ? ' Double tap to continue.' : ''
        }`,
      );
      // NO AUTO-ADVANCE (TestFlight 2026-09-29: "the correct or wrong answer
      // disappears and I'm just trying to scroll down to read it"). The
      // explanation stays until the learner taps NEXT — for everyone now, not
      // only screen-reader users (W18 above).
    },
    [item, activeRound, achievementId, advance, mirrorAnswered, customMode],
  );

  const answerSingle = useCallback(
    (opt: string) => {
      if (!item || picked || feedback || answeredItemRef.current === item.id) return;
      answeredItemRef.current = item.id;
      setPicked(opt);
      judge(opt === item.correct[0]);
    },
    [item, picked, feedback, judge],
  );

  const confirmMulti = useCallback(() => {
    // answeredItemRef, not `feedback`: only the single-choice path had the
    // synchronous latch, so a double tap on CONFIRM judged a multi-select
    // question twice — two record_scenario_answer writes, attempts +2 and two
    // pace ticks for one decision.
    if (!item || multiSel.size === 0 || feedback || answeredItemRef.current === item.id) return;
    answeredItemRef.current = item.id;
    const sel = [...multiSel].sort();
    const correct = sel.length === item.correct.length && sel.every((s) => item.correct.includes(s));
    judge(correct);
  }, [item, multiSel, feedback, judge]);

  const tapStep = useCallback(
    (opt: string) => {
      if (!item || feedback) return;
      setSequence((cur) => (cur.includes(opt) ? cur.filter((s) => s !== opt) : [...cur, opt]));
    },
    [item, feedback],
  );

  const confirmSequence = useCallback(() => {
    // Same synchronous latch as confirmMulti — see there.
    if (!item || sequence.length !== item.options.length || feedback || answeredItemRef.current === item.id) return;
    answeredItemRef.current = item.id;
    judge(sequence.every((s, i) => s === item.correct[i]));
  }, [item, sequence, feedback, judge]);

  const continueFromReport = () => {
    if (activeRound >= SCENARIO_ROUNDS) {
      setView('done');
      return;
    }
    enterRound(hw?.rounds[activeRound] ?? [], activeRound + 1);
  };

  /**
   * ⛔ "START A FRESH SET" WAS REMOVED (owner 2026-09-22).
   *
   * It was the one place in the app where a learner's progress could go
   * BACKWARDS. The button called `start_scenario_cycle`, which does this:
   *
   *     update student_method_progress
   *        set completion_pct = 0
   *      where ... and method_key = 'scenarios';
   *
   * Scenarios is the last stage of the power sequence, so zeroing it powered
   * the TOPIC QUIZ back off. A learner who had finished everything, unlocked
   * the quiz, and then tapped a primary-styled button offering more practice
   * silently lost the unlock — with nothing on screen warning them.
   *
   * ⚠️ IF PRACTICE-AGAIN COMES BACK, IT MUST NOT RESET completion_pct. Re-shuffle
   * the assignment and leave the meter alone; the RPC needs changing first, not
   * just the button. `startScenarioCycle` in features/study/scenarioHomework.ts
   * is left in place, unwired, with the same warning.
   */

  /* ---- loading ---- */
  // Header + spinner (parity with fill-in-blank / matching): a bare empty View
  // was a blank screen with no RETURN for as long as the homework RPC took (B-052).
  if (view === 'loading') {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <StudyHeader method="scenarios" title="SCENARIO" />
        <ActivityIndicator color={colors.amber} style={{ marginTop: 40 }} />
      </View>
    );
  }

  /* ---- no content ---- */
  if (view === 'nocontent') {
    const isError = noContentReason === 'error';
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <StudyHeader method="scenarios" title="SCENARIO" />
        <Text style={styles.emptyTitle}>
          {isError ? 'SCENARIOS UNAVAILABLE' : customMode ? 'NO SCENARIOS FOR THESE TERMS' : 'NO SCENARIOS FOR THIS TOPIC'}
        </Text>
        <Text style={styles.emptyBody}>
          {isError
            ? "We couldn't load the scenario drills right now. Check your connection, then go back and open Scenarios again — your other study methods are unaffected."
            : customMode
              ? 'None of the terms in My Custom List have scenario drills yet. Add more terms from the Glossary, or study your list with the other methods.'
              : "This topic doesn't include scenario drills, so this method counts as complete — the quiz unlocks once your other methods are done."}
        </Text>
      </View>
    );
  }

  /* ---- end-of-round report ---- */
  if (view === 'report' && report) {
    const pct = report.total > 0 ? Math.round((report.score / report.total) * 100) : 100;
    const headline =
      pct >= 90 ? 'Outstanding work.' : pct >= 70 ? 'Strong round.' : pct >= 50 ? 'Good progress.' : "You're building the picture.";
    const lastRound = report.round >= SCENARIO_ROUNDS;
    return (
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: menuClear }]}>
          <StudyHeader method="scenarios" title="SCENARIO" />
          <Text style={styles.reportRound}>
            ROUND {report.round} OF {SCENARIO_ROUNDS} · {roundSaved === false ? 'NOT SAVED YET' : 'COMPLETE'}
          </Text>
          <Text style={styles.reportHead}>{headline}</Text>
          {/* Tell the truth when the round did not reach the server. It used to
           *  say COMPLETE either way — a learner was congratulated for a round
           *  the database had no record of. */}
          {roundSaved === false && !roundKept ? (
            <Text style={styles.reportUnsaved}>
              Your answers haven’t reached your account, and this device could not keep them for a
              retry — they are held in memory for now and will be lost if you close the app before
              you’re back online. This round won’t count toward the quiz until it reaches your
              account.
            </Text>
          ) : roundSaved === false ? (
            <Text style={styles.reportUnsaved}>
              Your answers are saved on this device but haven’t reached your account yet. They’ll
              sync automatically next time you’re online — this round won’t count toward the quiz
              until they do.
            </Text>
          ) : null}
          {report.total > 0 ? (
            <Text style={styles.reportScore}>
              You answered <Text style={styles.reportScoreNum}>{report.score}</Text> of {report.total} correctly.
            </Text>
          ) : null}

          {report.strengths.length > 0 && (
            <View style={[styles.card, styles.cardGood]}>
              <Text style={styles.cardTitleGood}>WHAT YOU'VE GOT DOWN</Text>
              {report.strengths.map((s) => (
                <Text key={s.category} style={styles.cardLine}>
                  • {s.category} — {s.correct}/{s.total}
                </Text>
              ))}
            </View>
          )}

          {report.toReview.length > 0 && (
            <View style={[styles.card, styles.cardReview]}>
              <Text style={styles.cardTitleReview}>REVISIT THESE TO SEE THE BIGGER PICTURE</Text>
              <Text style={styles.cardSub}>
                A little review here connects the details into the whole. Focus your next pass on:
              </Text>
              {report.toReview.map((s) => (
                <Text key={s.category} style={styles.cardLine}>
                  • {s.category} — {s.correct}/{s.total}
                </Text>
              ))}
            </View>
          )}

          {report.missed.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>WORTH A SECOND LOOK</Text>
              {report.missed.map((m, i) => (
                <View key={i} style={styles.missItem}>
                  {m.term ? <Text style={styles.missTerm}>{m.term}</Text> : null}
                  <Text style={styles.missPrompt}>{m.prompt}</Text>
                  <Text style={styles.missAnswer}>Answer: {m.answer}</Text>
                  {m.explanation ? <Text style={styles.missExp}>{m.explanation}</Text> : null}
                </View>
              ))}
            </View>
          )}

          <View style={{ marginTop: 6 }}>
            <StudioButton
              label={lastRound ? (customMode ? 'Finish' : 'Finish homework') : `Begin Round ${report.round + 1}`}
              variant="success"
              onPress={continueFromReport}
            />
          </View>
        </ScrollView>
      </View>
    );
  }

  /* ---- all 3 rounds done ---- */
  if (view === 'done') {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <StudyHeader method="scenarios" title="SCENARIO" />
        <Text style={styles.doneTitle}>ALL THREE ROUNDS COMPLETE</Text>
        {/* Branched (bug hunt 2026-09-29): when the last round did not reach the
         *  server, the meter is NOT full and the quiz is NOT unlocked yet — the
         *  report screen already says so; this one used to contradict it. */}
        <Text style={styles.emptyBody}>
          {customMode
            ? 'You’ve worked through every scenario for the terms in My Custom List. It’s practice, so nothing is recorded — open Scenarios again any time for a fresh set.'
            : roundSaved === false && !roundKept
            ? // Not KEPT either (toddler 2 2026-12-02): the report just said the
              // device could not keep the round — this must not say "saved".
              'You’ve worked through every scenario for this topic. Your last round hasn’t reached your account, and this device could not keep it for a retry — the scenarios meter fills and the topic quiz unlocks only once it reaches your account.'
            : roundSaved === false
            ? 'You’ve worked through every scenario for this topic. Your last round is saved on this device but hasn’t reached your account yet — the scenarios meter fills and the topic quiz unlocks once it syncs, next time you’re online.'
            : roundSaved === null
            ? // Still asking the server (toddler 2 2026-12-02): "full" and
              // "unlocked" only from the write's answer.
              'You’ve worked through every scenario for this topic. Your last round is on its way to your account — the scenarios meter fills and the topic quiz unlocks once it lands.'
            : "You've worked through every scenario for this topic — the scenarios meter on your Study Dashboard is full, and the topic quiz is unlocked."}
        </Text>
        <View style={{ width: 240, marginTop: 8, gap: 10 }}>
          <StudioButton
            label="Back to Study Dashboard"
            variant="secondary"
            small
            // popTo: RN7 navigate() would push a second Dashboard (see StudyHeader).
            onPress={() => (navigation as any).popTo('Dashboard')}
          />
        </View>
      </View>
    );
  }

  /* ---- play ---- */
  if (!item) return <View style={[styles.center, { paddingTop: insets.top }]} />;

  const isMulti = item.type === 'multi_select';
  const isSeq = item.type === 'sequencing';

  const cellState = (opt: string): AnswerCellState => {
    if (isSeq) return sequence.includes(opt) ? 'selectedBlue' : 'default';
    if (isMulti) return multiSel.has(opt) ? 'selectedOrange' : 'default';
    if (!picked) return 'default';
    // A CORRECT ANSWER MUST READ AS CORRECT (2026-09-17, bug-hunt pass 4).
    //
    // This returned 'selectedBlue' — the "you have chosen this" colour — for a
    // RIGHT answer, where every other method returns 'correctGreen'. So the
    // green card and the ✓ never appeared, and, worse, `AnswerCell` appends
    // ", correct" to its accessibility label only for 'correctGreen': a learner
    // using a screen reader was told nothing at all about whether they were
    // right, on a method that auto-advances in three seconds.
    //
    // Fill-in-Blank and Matching were both fixed for this on 2026-09-05.
    // Scenarios was missed.
    if (opt === picked) return feedback?.correct ? 'correctGreen' : 'wrongRed';
    return 'dimmed';
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: menuClear }]}>
        <StudyHeader
          method="scenarios"
          title="SCENARIO"
          onOpenTimer={() => setTimerOpen(true)}
          hideTimerButton={pace.enabled}
        />
        {/* A known guest: progress here is not saved or carried (owner 2026-10-04). */}
        <GuestStartReminder activity="study:scenarios" kind="study" style={{ alignSelf: 'stretch' }} />
        <View style={{ alignSelf: 'stretch' }}>
          <LedMeterWell
            filled={Math.round((answeredAll / Math.max(1, totalAll)) * 21)}
            pct={(answeredAll / Math.max(1, totalAll)) * 100}
            label="Scenario progress"
          />
        </View>

        {pace.enabled ? (
          <PaceTimerBar
            method="scenarios"
            topicId={achievementId}
            preset={pace.preset}
            answered={paceAnswered}
            total={total}
            elapsed={elapsed}
            enabled={pace.enabled}
            onOpenSettings={() => setTimerOpen(true)}
            onReset={handlePaceReset}
            running={running}
            onToggleRunning={() => setRunning('scenarios', !running)}
            onRemove={() => setEnabled(false)}
            onPresetChange={setPreset}
          />
        ) : null}

        {item.term ? <Text style={styles.termTag}>{item.term.toUpperCase()}</Text> : null}

        {item.media?.kind === 'audio' && <AudioPlayer key={item.id} uri={item.media.url} />}
        {item.media?.kind === 'image' && (
          <Image accessible
              source={{ uri: item.media.url }}
              style={styles.mediaImage}
              contentFit="contain"
              cachePolicy="memory-disk"
              accessibilityRole="image"
              accessibilityLabel="Scenario figure"
            />
        )}

        <Text style={styles.prompt}>{item.prompt}</Text>

        <View style={styles.optionList}>
          {item.options.map((opt) => (
            <View key={opt} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {isSeq && (
                <View style={[styles.seqBadge, sequence.includes(opt) && styles.seqBadgeActive]}>
                  <Text style={styles.seqBadgeText}>
                    {sequence.includes(opt) ? sequence.indexOf(opt) + 1 : '·'}
                  </Text>
                </View>
              )}
              <AnswerCell
                label={opt}
                state={cellState(opt)}
                minHeight={48}
                check={isMulti ? (multiSel.has(opt) ? 'checked' : 'unchecked') : 'none'}
                onPress={() =>
                  isSeq
                    ? tapStep(opt)
                    : isMulti
                      ? // Frozen once judged (bug pass 2026-09-30): the cells stay
                        // live for multi-select, so taps after CONFIRM re-coloured
                        // the verdict's selection into one that was never graded.
                        !feedback &&
                        setMultiSel((cur) => {
                          const next = new Set(cur);
                          if (next.has(opt)) next.delete(opt);
                          else next.add(opt);
                          return next;
                        })
                      : answerSingle(opt)
                }
                disabled={!!feedback && !isSeq && !isMulti}
              />
            </View>
          ))}
        </View>

        {isMulti && !feedback && (
          <StudioButton label="Confirm" variant="success" disabled={multiSel.size === 0} onPress={confirmMulti} />
        )}
        {isSeq && !feedback && (
          <StudioButton
            label="Confirm Order"
            variant="success"
            disabled={sequence.length !== item.options.length}
            onPress={confirmSequence}
          />
        )}

        {feedback && (
          <Pressable accessibilityRole="button" onPress={advance}>
            <View style={[styles.banner, feedback.correct ? styles.bannerOk : styles.bannerWrong]}>
              <Text style={[styles.bannerText, { color: feedback.correct ? '#7dffa1' : '#ffb3a8' }]}>
                {feedback.correct ? '✓ Correct — ' : '✕ Not quite — '}
                {feedback.text}
              </Text>
            </View>
          </Pressable>
        )}
        {feedback && <StudioButton label="Next ›" variant="success" onPress={advance} />}

        <Text style={styles.counter}>
          ITEM {idx + 1} OF {total} · ROUND {activeRound} OF {SCENARIO_ROUNDS}
        </Text>

        {/* Suggest a correction — bottom-right of the answers area (owner
            2026-08-13). Scenarios auto-advances, so there is no Prev/Next. */}
        <SuggestCorrectionButton
          tag={item.term || `Round ${activeRound} · Item ${idx + 1}`}
          context={{
            Method: 'Scenarios',
            Topic: topicName,
            'Topic ID': achievementId,
            'Item ID': item.id,
            Round: `${activeRound} of ${SCENARIO_ROUNDS}`,
            Prompt: item.prompt,
          }}
        />
      </ScrollView>
      <PaceTimerModal visible={timerOpen} onClose={() => setTimerOpen(false)} method="scenarios" topicId={customMode ? undefined : achievementId} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  center: { flex: 1, backgroundColor: colors.screenBg, padding: 16, gap: 14, alignItems: 'center' },
  emptyTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, letterSpacing: 2, color: colors.textMuted, marginTop: 40 },
  doneTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 15, letterSpacing: 2, color: '#37e05f', marginTop: 40 },
  emptyBody: {
    fontFamily: fonts.barlowRegular,
    fontSize: 14,
    lineHeight: 22,
    color: colors.textSub,
    textAlign: 'center',
    maxWidth: 300,
  },
  scroll: { padding: 16, gap: 16, ...readingColumn },
  termTag: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.4, color: colors.textSubAlt },
  mediaImage: { width: '80%', aspectRatio: 4 / 3, alignSelf: 'center', borderRadius: 6 },
  prompt: {
    fontFamily: fonts.barlowRegular,
    fontSize: 16,
    lineHeight: 25,
    color: colors.textSecondary,
    backgroundColor: '#181818',
    borderWidth: 1,
    borderColor: colors.hairlineAlt,
    borderRadius: 8,
    padding: 14,
  },
  optionList: { gap: 10 },
  seqBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3a3a3a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  seqBadgeActive: { borderColor: 'rgba(47,155,255,.8)', backgroundColor: '#132638' },
  seqBadgeText: { fontFamily: fonts.mono, fontSize: 12, color: '#d6ecff' },
  banner: { borderWidth: 1, borderRadius: 8, paddingVertical: 12, paddingHorizontal: 14 },
  bannerOk: { backgroundColor: '#0d1f12', borderColor: 'rgba(55,224,95,.5)' },
  bannerWrong: { backgroundColor: '#210f0b', borderColor: 'rgba(255,75,58,.5)' },
  bannerText: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 20 },
  bannerHint: { color: '#5a5a5a' },
  counter: { fontFamily: fonts.mono, fontSize: 12, color: colors.textSubAlt, textAlign: 'center' },

  // ---- report ----
  reportRound: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1.4, color: colors.textSubAlt, marginTop: 4 },
  reportHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 22, color: colors.textPrimary },
  reportScore: { fontFamily: fonts.barlowRegular, fontSize: 15, lineHeight: 23, color: colors.textSecondary },
  // Amber, not red: nothing is lost, it just has not synced yet.
  reportUnsaved: {
    fontFamily: fonts.barlowRegular,
    fontSize: 14,
    lineHeight: 21,
    color: '#ffb350',
    borderLeftWidth: 2,
    borderLeftColor: 'rgba(255,176,80,.55)',
    paddingLeft: 10,
  },
  reportScoreNum: { fontFamily: fonts.oswaldSemiBold, color: '#37e05f' },
  card: { borderRadius: 10, borderWidth: 1, borderColor: colors.hairlineAlt, backgroundColor: '#161616', padding: 14, gap: 6 },
  cardGood: { borderColor: 'rgba(55,224,95,.35)', backgroundColor: '#0e1a12' },
  cardReview: { borderColor: 'rgba(255,176,80,.35)', backgroundColor: '#1c150b' },
  cardTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: colors.textSub },
  cardTitleGood: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: '#7dffa1' },
  cardTitleReview: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: '#ffcf8a' },
  cardSub: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 19, color: colors.textSub },
  cardLine: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 21, color: colors.textSecondary },
  missItem: { gap: 2, paddingVertical: 6, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.05)' },
  missTerm: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1, color: colors.textSubAlt },
  missPrompt: { fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 20, color: colors.textSecondary },
  missAnswer: { fontFamily: fonts.barlowSemiBold, fontSize: 13, color: '#7dffa1' },
  missExp: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 19, color: colors.textSub },
});
