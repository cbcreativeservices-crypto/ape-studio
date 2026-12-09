/**
 * S6 — Topic Quiz (RE-LOCKED v3.7, MASTER; visuals from 06-s6-quiz.dc.html).
 *
 * - "QUESTION n OF <served count>" ([43], 2026-09-07: the size is server-driven —
 *   QUIZ_SIZE=30 / QUIZ_PASS=28 per api.ts; the counter renders payload length,
 *   never a hardcoded 25) + always-visible countdown from payload.time_limit_seconds
 *   (deadline-based off the server's started_at — never pauses) → force-submit at
 *   0:00 (server grades timed_out past the grace).
 * - One question at a time; tap select → 350ms highlight → auto-advance.
 * - Renders served_options per type (Code brief §3): mc/fill = 6 strings pick
 *   1 · multi_select = 6 strings + Confirm · matching = K lefts ↔︎ K rights.
 * - 🔴 F4: answers recorded as the served VALUE strings keyed by slot_index.
 *   Selection is tracked by OPTION INDEX (C1, 2026-09-07) so duplicate display
 *   strings stay independent; the VALUE is what gets submitted.
 * - App-switch: 2s grace; 1st loss = warning, 2nd = immediate submit → server
 *   voids + 15-min lockout.
 * - One sitting: [‹] back OR Android hardware-back = confirm → wipe local
 *   answers immediately (the attempt stays open server-side; re-entry resumes).
 * - Offline submit → queued + "Offline — please reconnect to submit."
 * - MY CUSTOM LIST (D12, 2026-10-27): the same screen, the same clock, app-
 *   switch, offline and resume rules, on the list's own RPCs —
 *   start_custom_list_quiz (the whole stored list + the length chosen on the
 *   Dashboard) and submit_custom_list_quiz. Practice only: always Results,
 *   never a celebration, and nothing is credited.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
// expo-image (perf hunt 2026-10-03): every figure in the paper is prefetched
// into the memory/disk cache when the attempt opens, so the next question's
// figure is on screen the moment the answer advances.
import { Image } from 'expo-image';
import { nextClockMs } from '../../features/assess/clockTick';
import { AccessibilityInfo } from 'react-native';
import { noteHighValueEvent } from '../../features/review/reviewPrompt';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { menuClearance } from '../../components/nav/circleMenuPlaces';
import { useHideCircleMenu } from '../../components/nav/CircleMenu';
import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AnswerCell, type AnswerCellState } from '../../components/AnswerCell';
import { StudioButton } from '../../components/StudioButton';
import { BACK_GLYPH_MAX_SCALE, colors, fonts } from '../../theme/tokens';
import { confirmDialog, notify } from '../../lib/confirm';
import { useBackWhileFocused } from '../../lib/useBackWhileFocused';
import {
  clearQuizIntent,
  enqueueSubmission,
  QuizStartFailure,
  quizStartErrorCopy,
  startCustomListQuiz,
  startQuizAttempt,
  submitCustomListQuiz,
  submitQuiz,
  type AnswerValue,
  type AttemptPayload,
  type MatchingOptions,
  type QuizStartError,
  type ServedQuestion,
} from '../../features/quiz/api';
import { clearAttemptDraft, isAttemptDraftUnreadable, loadAttemptDraft, saveAttemptDraft } from '../../features/assess/attemptDraft';
// The server clock (owner 2026-12-02) lives in attemptDraft: already on the app-start graph.
import { deviceDeadlineMs, toServerMs } from '../../features/assess/attemptDraft';
import type { StudyStackParamList } from '../../navigation/types';
import { parseSubmitError } from '../../features/finalExam/api';
import { QUIZ_SUBMIT_ERROR_COPY, retiredContentCode } from '../../features/quiz/api';
import { readingColumn } from '../../theme/readingColumn';
import { safeGoBack } from '../../lib/safeGoBack';
import { useGuestWording, useTier } from '../../features/commercial/useTier';
import { GUEST_QUIZ_START_REFUSED, remindAsGuest } from '../../features/lab/guestReminderRules';
import { CUSTOM_QUIZ_MIN, isCustomListId } from '../../features/commercial/studyGate';
import { readTermList } from '../../features/flags/flaggedStore';
import { holdUpdateReload } from '../../features/updates/autoUpdate';

type Props = NativeStackScreenProps<StudyStackParamList, 'Quiz'>;

const HIGHLIGHT_MS = 350;
const FOCUS_GRACE_S = 2;

function fmtClock(msLeft: number): string {
  const s = Math.max(0, Math.ceil(msLeft / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function QuizScreen({ navigation, route }: Props) {
  const { achievementId, topicName, customCount } = route.params;
  // MY CUSTOM LIST (D12): the list's own practice quiz, never a topic RPC.
  const customMode = isCustomListId(achievementId);
  const insets = useSafeAreaInsets();
  // The circle menu's MENU button floats over the bottom-left corner (owner
  // 2026-11-20): the content ends above it (circleMenuPlaces.menuClearance).
  const menuClear = menuClearance(insets.bottom);
  // A KNOWN guest only (D52): see GUEST_QUIZ_START_REFUSED.
  const quizAsGuest = remindAsGuest(useTier(), useGuestWording().guest);

  const [payload, setPayload] = useState<AttemptPayload | null>(null);
  // NO CIRCLE MENU DURING A SITTING (owner 2026-12-02, Top 5 #1): MENU could
  // push the Glossary (or any other screen) over a live timed quiz with no
  // focus loss counted, so the answer could be looked up mid-paper. Hidden
  // from the start call (the server's clock may already be running) until the
  // paper is submitted; it comes back on the start-error / no-questions states
  // and when the quiz loses focus (Results, Celebration) or closes.
  const [startError, setStartError] = useState<string | null>(null);
  const quizFocused = useIsFocused();
  const sitting = !startError && !(payload && payload.questions.length === 0);
  useHideCircleMenu('topicQuiz', sitting && quizFocused);

  // [47] (2026-09-11): keep the start-failure CODE too, so a transient failure
  // can offer "Try again" in place while a real gate (lockout, not enrolled,
  // study gate) still only offers Back — a retry there would just re-fail.
  const [startErrorCode, setStartErrorCode] = useState<QuizStartError | null>(null);
  const [startNonce, setStartNonce] = useState(0);
  const [qIdx, setQIdx] = useState(0);
  const [msLeft, setMsLeft] = useState<number>(600_000);
  // Selection is tracked by OPTION INDEX, never by the value string (C1): two
  // options with the same display text must remain independently selectable.
  const [selIdx, setSelIdx] = useState<number | null>(null); // mc/fill transient highlight
  const [multiSel, setMultiSel] = useState<Set<number>>(new Set());
  const [leftSel, setLeftSel] = useState<number | null>(null);
  const [pairs, setPairs] = useState<[number, number][]>([]); // [leftIndex, rightIndex]
  const [submitting, setSubmitting] = useState(false);

  const answers = useRef<Record<string, AnswerValue>>({});
  const focusLossCount = useRef(0);
  const focusLossDuration = useRef(0);
  const blurStartedAt = useRef<number | null>(null);
  const submitted = useRef(false);
  const mountedRef = useRef(true);
  useEffect(() => () => { mountedRef.current = false; }, []);
  // Highlight→advance timer — cleared on unmount so it can't submit/navigate on
  // an unmounted screen (e.g. force-submit or back mid-highlight). Debug audit.
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (advanceTimer.current) clearTimeout(advanceTimer.current); }, []);

  /**
   * ONE EXIT for the plain Back buttons on the start-error and no-questions
   * states (night bug pass 2, 2026-10-01). A double tap ran goBack() twice:
   * the second, from a route already popped, went to the tab navigator and
   * switched tabs, so the learner landed on Home instead of the Dashboard.
   */
  const leavingRef = useRef(false);
  const leave = useCallback(() => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    safeGoBack(navigation);
  }, [navigation]);

  /* ---- attempt start (online-only; idempotent resume) ---- */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        // MY CUSTOM LIST: the WHOLE stored list goes up with the length chosen
        // (30 … the list); the server draws at random and substitutes terms
        // that have no question. A list the phone cannot read is said so,
        // never sent as empty.
        const p = customMode
          ? await readTermList('starred').then(
              (ids) => startCustomListQuiz(ids, customCount ?? CUSTOM_QUIZ_MIN),
              () => {
                throw new QuizStartFailure('custom_list_unreadable');
              },
            )
          : await startQuizAttempt(achievementId);
        if (!alive) return;
        // Warm every figure in the paper now, not on the tap that reaches it.
        const figures = [...new Set(p.questions.map((q) => q.media_url).filter((u): u is string => !!u))];
        if (figures.length) Image.prefetch(figures, 'memory-disk').catch(() => {});
        // RESTORE WHAT WAS ALREADY ANSWERED (2026-09-17). The ATTEMPT already
        // survives a relaunch — `startQuizAttempt` keeps a client attempt id so
        // a crash rejoins the same attempt and the same served questions — but
        // the answers did not, so the learner came back to question 1 of a paper
        // they had half finished. The clock, meanwhile, never restarted: if the
        // limit had passed while the app was closed, the first countdown tick
        // force-submitted an empty attempt and recorded it as a real sitting.
        const draft = await loadAttemptDraft(p.attempt_id);
        if (!alive) return;
        if (draft) {
          answers.current = draft.answers as Record<string, AnswerValue>;
          // Clamped: a draft from a payload with more questions must not index
          // past the end of this one.
          setQIdx(Math.min(draft.qIdx, Math.max(0, p.questions.length - 1)));
        }
        setPayload(p);
      } catch (e) {
        if (!alive) return;
        const code = e instanceof QuizStartFailure ? e.code : 'unknown';
        setStartErrorCode(code);
        setStartError(quizStartErrorCopy(code, customMode));
      }
    })();
    return () => {
      alive = false;
    };
    // startNonce re-runs the start on "Try again". Re-calling with the SAME
    // persisted intent id is idempotent (api.ts header) — it resumes the same
    // attempt and can never draw a fresh question set.
  }, [achievementId, customMode, customCount, startNonce]);

  const deadline = useMemo(
    // On the PHONE's clock, corrected by the server's time when the start
    // answer carried it (assess/attemptDraft SERVER CLOCK; offset 0 = today's behaviour).
    () => (payload ? deviceDeadlineMs(payload.started_at, payload.time_limit_seconds, payload.clock_offset_ms) : null),
    [payload],
  );

  /**
   * Set when a submit failed offline AND could not be queued (port of the
   * Final Exam's retry, code audit 2026-12-08): while it holds the finish
   * time, the screen retries every 15 s with that ORIGINAL time. Before, the
   * learner was told to "try again" on a screen with no Submit control, and
   * after the 0:00 auto-submit nothing could retry at all.
   */
  const [retryFinishMs, setRetryFinishMs] = useState<number | null>(null);
  const retryFinishMsRef = useRef<number | null>(null);
  retryFinishMsRef.current = retryFinishMs;

  const doSubmit = useCallback(
    async (submittedAtMs?: number) => {
      if (!payload || submitted.current) return;
      submitted.current = true;
      setSubmitting(true);
      // A DRAFT THAT COULD NOT BE READ AT THE START (pattern hunt wave 3,
      // 2026-10-02): the attempt opened from question one, but earlier
      // answers may still be on the device. One more read before the paper
      // goes: a draft that comes back now fills in the slots this sitting
      // did not answer — this sitting's answers always win.
      if (isAttemptDraftUnreadable(payload.attempt_id)) {
        const stored = await loadAttemptDraft(payload.attempt_id);
        if (stored) answers.current = { ...(stored.answers as Record<string, AnswerValue>), ...answers.current };
      }
      // Stamped in the SERVER's time (submittedAtMs is a phone-clock moment).
      const finishMs = submittedAtMs ?? Date.now();
      const submittedAt = new Date(toServerMs(finishMs, payload.clock_offset_ms)).toISOString();
      const args = {
        attemptId: payload.attempt_id,
        answers: answers.current,
        submittedAt,
        submittedOffline: false,
        focusLossCount: focusLossCount.current,
        focusLossDuration: Math.round(focusLossDuration.current),
      };
      try {
        // My Custom List grades on its own practice RPC (never submit_quiz).
        const result = await (customMode ? submitCustomListQuiz : submitQuiz)(args);
        retryFinishMsRef.current = null; // a retry loop, if one was running, has done its job
        if (mountedRef.current) setRetryFinishMs(null);
        // The server has it — drop the local copy so nothing can be restored
        // into a finished attempt.
        // Both clears in ONE storage round trip, not two (perf hunt
        // 2026-10-03): the result screen waits on them. Neither can throw.
        await Promise.all([clearAttemptDraft(args.attemptId), clearQuizIntent(achievementId)]);
        // Route per Code brief §2.2: genuine full pass → trophy loop first;
        // everything else (incl. practice, voided, timed_out) → Results (S7).
        // Both live on the ROOT stack (bottom nav hidden); pop the study
        // stack first so no stale quiz screen lingers beneath.
        const questions = payload.questions.map((q) => ({ slot: q.slot_index, text: q.question_text }));
        // Guarded: popToTop on an already-single-route stack raises an
        // unhandled-action redbox (Booth 2026-07-09p).
        if (navigation.canGoBack()) navigation.popToTop();
        // My Custom List is practice only: it never celebrates a topic.
        if (!customMode && result.outcome === 'full_pass' && !payload.is_practice) {
          // A passed quiz is a genuine success — the store-review eligibility
          // counter (launch readiness, 2026-09-06). Never prompts by itself.
          void noteHighValueEvent('quiz_passed');
          // CELEBRATION (owner 2026-09-17): topic-complete replaces the
          // quiz-win Trophy screen. TrophyScreen itself survives as the VIEWER
          // for a trophy opened from the Gallery — that is a different job.
          //
          // A perfect score gets its own celebration rather than the ordinary
          // one. Only ONE of the two is raised here: they are both true, and
          // the queue's rule is that one screen shows, the strongest first —
          // so choosing here is the same decision made earlier, and cheaper.
          // `result.score` is a COUNT of correct answers (the server does
          // `v_score := v_score + 1`), NOT a percentage — ResultsScreen renders
          // it as "28 / 30".
          //
          // The celebration USED to print a percentage, so the same result was
          // reported three ways across three consecutive screens: "93%", then
          // "26 / 28", then a bare "26" on the rack. It now states the same
          // count and denominator the graded surface does.
          //
          // The percentage bug also made `perfect-score` UNREACHABLE once: the
          // test was `score >= 100` against a number whose maximum is the
          // question count.
          const total = questions.length;
          const perfect = total > 0 && result.score >= total;
          (navigation as any).navigate('Celebration', {
            id: perfect ? 'perfect-score' : 'topic-complete',
            values: { topic_name: topicName, score: result.score, size: total },
            // REVIEW RESULTS must reach the graded attempt without asking the
            // server for it again.
            context: {
              results: {
                result,
                topicName,
                achievementId,
                isPractice: payload.is_practice,
                questions,
                clockOffsetMs: payload.clock_offset_ms,
              },
            },
          });
        } else {
          (navigation as any).navigate('Results', {
            result,
            topicName,
            achievementId,
            isPractice: customMode || payload.is_practice,
            questions,
            // Retake on Results asks for the same length again.
            ...(customMode ? { customCount } : null),
            // The lockout countdown runs on the server's clock (Comp A 12-02).
            clockOffsetMs: payload.clock_offset_ms,
          });
        }
      } catch (e) {
        // Widened to the shared transient pattern (2026-09-17): a timeout
        // matched neither "network" nor "fetch", so a finished attempt was
        // never queued at all.
        if (/network|fetch failed|failed to fetch|fetch|timeout|timed out|abort|socket|econn|offline/i.test((e as Error).message)) {
          const queued = enqueueSubmission({ ...args, achievementId });
          // notify / confirmDialog, not Alert.alert: RN-web's Alert is a no-op,
          // so these were silent on the web preview (B-148).
          // [49] (2026-09-11): the web queue is session-scoped and in-memory
          // (submissionQueueStorage.ts — expo-sqlite's web build needs a
          // wa-sqlite wasm setup that is alpha in SDK 57), so a reload before
          // reconnecting loses a FINISHED attempt. Native persists to SQLite and
          // needs no such warning. Say so rather than let it vanish silently.
          if (queued) {
            retryFinishMsRef.current = null;
            setRetryFinishMs(null);
            notify(
              'Offline',
              Platform.OS === 'web'
                ? 'Reconnect to submit your quiz. Keep this tab open until you reconnect; your finished attempt is held in this browser session only.'
                : 'Reconnect to submit your quiz.',
              () => safeGoBack(navigation),
            );
          } else {
            // The queue write failed, so "reconnect to submit" would be a lie.
            // Release the latch and keep the learner here: their answers are
            // still in memory and retrying is the only way they survive.
            submitted.current = false;
            const already = retryFinishMsRef.current != null;
            retryFinishMsRef.current = finishMs;
            setRetryFinishMs(finishMs);
            // Told once: the retry runs every 15 s and `notify` queues.
            if (!already) {
              notify(
                'Could not save your answers',
                'You are offline and this device could not store your finished quiz. Keep this screen open. It will keep trying and will submit the moment you reconnect. Your finish time is preserved.',
                () => {},
              );
            }
          }
        } else {
          // Port of the exam twin's [31] (2026-09-11): release the
          // double-submit latch on a NON-network failure, or a transient
          // server error on a finished quiz is unrecoverable without
          // unmounting the screen. The offline path above stays queued and
          // must keep its latch.
          submitted.current = false;
          // …and stop a retry loop, or this notify would fire every 15 s.
          retryFinishMsRef.current = null;
          setRetryFinishMs(null);
          // ⛔ NOT THE RAW POSTGRES STRING. See QUIZ_SUBMIT_ERROR_COPY —
          //    the codes are shared with the Final Exam, the wording is not.
          //    The retired-content codes are quiz-only and are matched first.
          notify(
            'Submit failed',
            QUIZ_SUBMIT_ERROR_COPY[
              retiredContentCode((e as Error).message ?? '') ?? parseSubmitError((e as Error).message ?? '')
            ] ?? QUIZ_SUBMIT_ERROR_COPY.unknown,
            // STALE ONCE THE SCREEN IS GONE (bug pass 1, 2026-09-30). The latch
            // is released above, so the 0:00 force-submit (or a second app
            // switch) can still land while this dialog is open — and succeed,
            // popping this screen for Results. OK then dispatched goBack from a
            // route that no longer exists; it bubbles up and pops the Results
            // the learner is reading. Same defect as the Leave-quiz confirm.
            () => {
              if (mountedRef.current) safeGoBack(navigation);
            },
          );
        }
      } finally {
        // Port of the exam twin's [32]: the success path navigates away, so
        // guard this against a post-unmount state update.
        if (mountedRef.current) setSubmitting(false);
      }
    },
    [payload, achievementId, topicName, navigation, customMode, customCount],
  );

  /* ---- the retry loop behind "keep this screen open" (Final Exam twin) ---- */
  const doSubmitRef = useRef(doSubmit);
  doSubmitRef.current = doSubmit;
  useEffect(() => {
    if (retryFinishMs == null) return;
    const t = setInterval(() => {
      void doSubmitRef.current(retryFinishMs);
    }, 15000);
    return () => clearInterval(t);
  }, [retryFinishMs]);

  /* ---- countdown (never pauses; force-submit at 0:00) ---- */
  useEffect(() => {
    if (!deadline) return;
    // [43] (2026-09-11): sync the clock the moment the deadline is known. msLeft
    // is seeded with a placeholder 600_000 (the screen can't know the server's
    // time_limit_seconds before the payload lands), and without this the header
    // showed a hardcoded 10:00 until the first 250ms tick.
    setMsLeft(deadline - Date.now());
    const t = setInterval(() => {
      const left = deadline - Date.now();
      setMsLeft((prev) => nextClockMs(prev, left)); // re-render only when the shown clock changes
      if (left <= 0) {
        clearInterval(t);
        void doSubmit(deadline);
      }
    }, 250);
    return () => clearInterval(t);
  }, [deadline, doSubmit]);

  // An attempt in progress is never restarted by a background OTA reload (update audit 2026-11-27).
  useEffect(() => {
    if (!payload) return;
    return holdUpdateReload('quiz');
  }, [payload]);

  /* ---- focus-void handling (2s grace; 1st warn, 2nd void) ---- */
  useEffect(() => {
    if (!payload) return;
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') {
        if (blurStartedAt.current == null) blurStartedAt.current = Date.now();
        return;
      }
      if (blurStartedAt.current == null) return;
      const dur = (Date.now() - blurStartedAt.current) / 1000;
      blurStartedAt.current = null;
      if (dur <= FOCUS_GRACE_S) return; // grace
      focusLossCount.current += 1;
      focusLossDuration.current += dur;
      if (focusLossCount.current === 1) {
        notify(
          'App switch detected',
          'Leaving the app during a quiz is not allowed. One more switch ends this attempt without counting it and locks the quiz for 15 minutes.',
        );
      } else {
        void doSubmit(); // server voids + applies the lockout
      }
    });
    return () => sub.remove();
  }, [payload, doSubmit]);

  /* ---- per-question state helpers ---- */
  const question: ServedQuestion | null = payload?.questions[qIdx] ?? null;

  /**
   * ⛔ A SYNCHRONOUS LATCH, NOT REACT STATE (owner 2026-09-21 bug pass).
   *
   * `pickSingle` guarded on `selIdx !== null`. Two fingers landing in the same
   * frame both read the pre-update `selIdx` — both null — so both passed the
   * guard and both called `recordAndAdvance`: the SECOND option was submitted
   * and graded, while the first was the one the learner saw highlight.
   *
   * The three study screens were given this latch already; the two GRADED
   * screens, where a wrong answer actually costs the learner something, were
   * missed. A ref updates within the same tick, so the second press loses.
   */
  const pickedRef = useRef(false);

  const advance = useCallback(() => {
    pickedRef.current = false; // the next question is open for one press
    setSelIdx(null);
    setMultiSel(new Set());
    setLeftSel(null);
    setPairs([]);
    if (!payload) return;
    if (qIdx + 1 >= payload.questions.length) void doSubmit();
    else {
      // Clamped (bug hunt 2026-09-29): two advances from the same render both
      // read the same `qIdx`, and an unclamped increment ran past the last
      // question into a `!question` spinner that never resolved.
      setQIdx((i) => Math.min(i + 1, payload.questions.length - 1));
      // A11Y (2026-09-06): the counter changed silently — say where we are.
      // W10 (2026-09-18): the counter alone told a screen-reader user that
      // SOMETHING changed but never what — the question text is redrawn in
      // place and was never spoken, so they had to hunt for it by swipe on
      // every single question. Position and question go out together.
      const nextQ = payload.questions[qIdx + 1];
      AccessibilityInfo.announceForAccessibility(
        `Question ${qIdx + 2} of ${payload.questions.length}. ${nextQ?.question_text ?? ''}`,
      );
    }
  }, [payload, qIdx, doSubmit]);

  /* ---- Android hardware-back routes through the exit confirm (M2, 2026-09-07).
     Without this, gestureEnabled:false only blocks the iOS swipe and hardware-
     back drops the learner out of a live timed attempt with no confirm. ---- */
  // Focus-scoped (pattern hunt P13, 2026-10-02): a screen pushed over the
  // attempt gets its own BACK instead of the exit confirm.
  const onQuizBack = useCallback(() => {
    // WHILE SUBMITTING, SWALLOW IT (bug hunt 2026-09-29). This effect used to
    // bail out when `submitting`, leaving Android's system back live: it
    // popped the screen mid-submit and the result had nowhere to land. The
    // submit is bounded (api.ts), so holding here always resolves.
    if (submitting) return true;
    if (submitted.current) return false;
    confirmExit();
    return true; // we handled it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload, submitting]);
  useBackWhileFocused(!!payload, onQuizBack);

  // A11Y (2026-09-06): the last minute was a colour change on the timer only.
  const minuteWarnedRef = useRef(false);
  useEffect(() => {
    if (msLeft < 60_000 && msLeft > 0 && !minuteWarnedRef.current) {
      minuteWarnedRef.current = true;
      AccessibilityInfo.announceForAccessibility('One minute left');
    }
  }, [msLeft]);

  const recordAndAdvance = useCallback(
    (slot: number, value: AnswerValue) => {
      answers.current[String(slot)] = value; // F4: slot-keyed VALUES
      // Persist after every answer. Fire-and-forget — an answer must never wait
      // on a disk write to register.
      // Save the NEXT index, not this one (bug hunt 2026-09-29): the draft is
      // written after this answer is recorded, so resuming at `qIdx` reopened
      // a question already answered. Clamped to the last question: a crash after
      // the final answer resumes there, and answering it again submits.
      if (payload) {
        saveAttemptDraft(payload.attempt_id, {
          answers: answers.current,
          qIdx: Math.min(qIdx + 1, payload.questions.length - 1),
        });
      }
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
      advanceTimer.current = setTimeout(advance, HIGHLIGHT_MS);
    },
    [advance, payload, qIdx],
  );

  const pickSingle = useCallback(
    (idx: number, value: string) => {
      if (!question || pickedRef.current || selIdx !== null) return;
      pickedRef.current = true;
      setSelIdx(idx);
      recordAndAdvance(question.slot_index, value); // submit the served string
    },
    [question, selIdx, recordAndAdvance],
  );

  const toggleMulti = useCallback((idx: number) => {
    if (pickedRef.current) return; // confirmed: the saved answer is final
    setMultiSel((cur) => {
      const next = new Set(cur);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }, []);

  const confirmMulti = useCallback(() => {
    if (!question || pickedRef.current || multiSel.size === 0) return;
    pickedRef.current = true;
    // Preserve served order for determinism (grading is set-based server-side);
    // map the selected INDICES back to their value strings.
    const opts = Array.isArray(question.options) ? (question.options as string[]) : [];
    recordAndAdvance(
      question.slot_index,
      opts.filter((_, i) => multiSel.has(i)),
    );
  }, [question, multiSel, recordAndAdvance]);

  const pickMatch = useCallback(
    (side: 'left' | 'right', idx: number) => {
      if (!question) return;
      const pairedLeft = (i: number) => pairs.some((p) => p[0] === i);
      const pairedRight = (i: number) => pairs.some((p) => p[1] === i);
      if (side === 'left') {
        if (pairedLeft(idx)) return;
        setLeftSel((cur) => (cur === idx ? null : idx));
        return;
      }
      if (leftSel === null || pairedRight(idx)) return;
      const nextPairs: [number, number][] = [...pairs, [leftSel, idx]];
      setPairs(nextPairs);
      setLeftSel(null);
      /* W6 (2026-09-18): making a pair changed only two cells' OPACITY. Pass 4
         made the resulting state speakable (`disabled`), but the act itself was
         still silent, so a screen-reader user had to go back and re-read both
         columns to learn whether their second tap had landed. Say what was
         just joined to what, and how far along the question is. */
      {
        const o = question.options as MatchingOptions;
        const ls = Array.isArray(o?.lefts) ? o.lefts : [];
        const rs = Array.isArray(o?.rights) ? o.rights : [];
        AccessibilityInfo.announceForAccessibility(
          `Paired ${ls[leftSel] ?? ''} with ${rs[idx] ?? ''}. ${nextPairs.length} of ${ls.length}.`,
        );
      }
      const opts = question.options as MatchingOptions;
      const lefts = Array.isArray(opts?.lefts) ? opts.lefts : [];
      const rights = Array.isArray(opts?.rights) ? opts.rights : [];
      const k = lefts.length;
      if (k > 0 && nextPairs.length === k) {
        // F4: submit VALUE tuples, resolved from the index pairs.
        const valuePairs = nextPairs.map(([li, ri]) => [lefts[li], rights[ri]] as [string, string]);
        recordAndAdvance(question.slot_index, valuePairs);
      }
    },
    [question, leftSel, pairs, recordAndAdvance],
  );

  const confirmExit = useCallback(() => {
    confirmDialog(
      'Leave quiz?',
      'Your answers will be wiped immediately. This does not end the attempt — the clock keeps running and coming back puts you into the same sitting with the same questions and less time left.',
      'Leave & wipe',
      () => {
        // STALE ONCE SUBMITTED (bug pass 2026-09-30). The dialog is app-level
        // and outlives this screen: left open until the clock force-submits,
        // it sat over Results/Celebration, and this goBack — dispatched from a
        // route that no longer exists — is unhandled there and bubbles to the
        // parent navigators, where it can pop the result the learner is reading.
        if (submitted.current) return;
        answers.current = {};
        // ⛔ AND THE SAVED DRAFT GOES WITH THEM. Without this the dialog's
        //    promise ("Your answers will be wiped immediately") was true of
        //    memory only: loadAttemptDraft at [117] restores them on re-entry
        //    and the attempt resumes with exactly the answers the learner just
        //    chose to destroy. The draft exists to survive a crash, never to
        //    soften this decision. Fixed in the Final Exam twin first; this
        //    one was the same defect, unreported, in the same shape.
        if (payload) void clearAttemptDraft(payload.attempt_id);
        safeGoBack(navigation);
      },
      { cancelText: 'Keep going', destructive: true },
    );
    // `payload` MUST be in the deps — `navigation` is stable, so without it
    // this callback is built once, when payload is still null, and the
    // clearAttemptDraft above can never run.
  }, [navigation, payload]);

  // M3 (2026-09-07): a malformed options payload renders no controls; record an
  // empty answer for the slot and move on rather than stranding the learner
  // until the 10-minute force-submit.
  //
  // LATCHED (bug hunt 2026-09-29). This called `advance()` directly with no
  // guard, and `advance` re-opens `pickedRef` — so a double tap advanced twice:
  // it skipped a real question, or on the last two ran past the end into an
  // endless spinner. It now goes through the same latch + draft save + timer
  // as a real answer, so the second tap is dropped.
  const skipQuestion = useCallback(() => {
    if (!question || pickedRef.current) return;
    pickedRef.current = true;
    recordAndAdvance(question.slot_index, '');
  }, [question, recordAndAdvance]);

  /* ---- states ---- */
  if (startError) {
    // [47] (2026-09-11): quiz start is online-only, so a brief network hiccup
    // used to eject the learner all the way back to the Dashboard to relaunch.
    // Offer an in-place retry for the transient codes only.
    const canRetryStart =
      startErrorCode === 'offline' || startErrorCode === 'unknown' || startErrorCode === 'custom_list_unreadable';
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>
          {/* A known guest has no account row: "we could not find your
              account record… sign out and back in" is not true of them. */}
          {startErrorCode === 'user_not_found' && quizAsGuest ? GUEST_QUIZ_START_REFUSED : startError}
        </Text>
        <View style={{ width: 200, gap: 10 }}>
          {canRetryStart && (
            <StudioButton
              label="Try again"
              variant="primary"
              small
              onPress={() => {
                setStartError(null);
                setStartErrorCode(null);
                setStartNonce((n) => n + 1);
              }}
            />
          )}
          <StudioButton label="Back" variant="secondary" small onPress={leave} />
        </View>
      </View>
    );
  }
  // Attempt started but the server returned no questions — offer an exit rather
  // than spinning forever (no header/back gesture on this stack). No answers
  // exist yet, so a plain Back is safe (no wipe prompt needed). Launch-triage E6.
  if (payload && payload.questions.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>
          This quiz has no questions available right now. Please try again later.
        </Text>
        <View style={{ width: 200 }}>
          <StudioButton label="Back" variant="secondary" small onPress={leave} />
        </View>
      </View>
    );
  }
  if (!payload || !question || submitting) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.amber} />
        {submitting && <Text style={styles.errorText}>Submitting…</Text>}
      </View>
    );
  }

  const isMatching = question.question_type === 'matching';
  // Runtime shape guards (owner debug audit): `as` casts are compile-time only,
  // so a malformed/partial RPC payload would crash the render on .lefts.map /
  // singleOpts.map. A bad matching payload → renders nothing for that question;
  // a bad single payload → empty option list. Better than a hard crash.
  const rawOpts = question.options as unknown;
  const matching: MatchingOptions | null =
    isMatching &&
    Array.isArray((rawOpts as MatchingOptions)?.lefts) &&
    Array.isArray((rawOpts as MatchingOptions)?.rights)
      ? (rawOpts as MatchingOptions)
      : null;
  const singleOpts: string[] = !isMatching && Array.isArray(rawOpts) ? (rawOpts as string[]) : [];
  const isMulti = question.question_type === 'multi_select';
  // Whether ANY answerable control will render — drives the M3 Skip fallback.
  // A matching payload whose arrays are present but EMPTY (or with fewer rights
  // than lefts) passes the shape guard yet renders nothing pairable and can
  // never reach `nextPairs.length === k`, so it strands the learner exactly the
  // way M3 describes. Served contract is K lefts ↔ K rights.
  const answerable = isMatching
    ? !!matching && matching.lefts.length > 0 && matching.rights.length >= matching.lefts.length
    : singleOpts.length > 0;

  const singleState = (i: number): AnswerCellState => (selIdx === i ? 'selectedBlue' : selIdx !== null ? 'dimmed' : 'default');
  const leftState = (i: number): AnswerCellState =>
    pairs.some((p) => p[0] === i) ? 'dimmed' : leftSel === i ? 'selectedBlue' : 'default';
  const rightState = (i: number): AnswerCellState => (pairs.some((p) => p[1] === i) ? 'dimmed' : 'default');

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header: counter + always-visible countdown */}
      <View style={styles.headerBar}>
        <View style={styles.headerLeft}>
          <Pressable onPress={confirmExit} hitSlop={16} accessibilityRole="button" accessibilityLabel="Leave quiz">
            <Text style={styles.back} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>‹</Text>
          </Pressable>
          <Text style={styles.headerCounter}>
            QUESTION {qIdx + 1} OF {payload.questions.length}
          </Text>
          {payload.is_practice && <Text style={styles.practiceChip}>PRACTICE</Text>}
        </View>
        <Text style={[styles.timer, msLeft < 60_000 && styles.timerLow]}>{fmtClock(msLeft)}</Text>
      </View>

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: menuClear }]}>
        {/* M1 (2026-09-07): this quiz auto-advances on selection and cannot go
            back — say so plainly rather than leave the learner hunting for a
            Previous control. */}
        <Text style={styles.finalNote}>
          Each answer locks when you move on — you can’t return to a question.
        </Text>
        {/* MY CUSTOM LIST: practice, said once at the top; and the honest count
            when the list ran out of terms with a quiz question (the server
            substitutes first, and shortens only then). */}
        {customMode && qIdx === 0 ? (
          <Text style={styles.finalNote}>
            {`Practice on My Custom List: not counted toward anything.${
              payload.requested_count != null && payload.questions.length < payload.requested_count
                ? ` Only ${payload.questions.length} of your terms have quiz questions yet, so this quiz has ${payload.questions.length}.`
                : ''
            }`}
          </Text>
        ) : null}

        {/* RN <Image> does NOT default `accessible` (Image.ios.js:170-171), so
            without it this label never reached the iOS tree and the figure —
            which the question can depend on — was simply absent for a VoiceOver
            user. (2026-09-18, pass 5 · W9) */}
        {question.media_url ? (
          <Image
              source={{ uri: question.media_url }}
              style={styles.media}
              contentFit="contain"
              cachePolicy="memory-disk"
              accessible
              accessibilityRole="image"
              accessibilityLabel="Figure for this question"
            />
        ) : null}

        <Text style={styles.questionText}>{question.question_text}</Text>
        {question.stem && question.stem !== question.question_text ? (
          <Text style={styles.stem}>{question.stem}</Text>
        ) : null}

        {!isMatching && (
          <View style={styles.optionList}>
            {singleOpts.map((opt, i) => (
              <AnswerCell
                key={i}
                label={opt}
                minHeight={48}
                state={
                  isMulti ? (multiSel.has(i) ? 'selectedOrange' : 'default') : singleState(i)
                }
                check={isMulti ? (multiSel.has(i) ? 'checked' : 'unchecked') : 'none'}
                onPress={() => (isMulti ? toggleMulti(i) : pickSingle(i, opt))}
                disabled={!isMulti && selIdx !== null}
              />
            ))}
          </View>
        )}

        {isMulti && answerable && (
          <StudioButton label="Confirm" variant="success" disabled={multiSel.size === 0} onPress={confirmMulti} />
        )}

        {isMatching && matching && answerable && (
          <>
            <View style={styles.matchColumns}>
              <View style={styles.matchColumn}>
                {matching.lefts.map((v, i) => (
                  <AnswerCell
                    key={i}
                    label={v}
                    fontSize={14}
                    borderWidth={1.5}
                    minHeight={48}
                    numberOfLines={3}
                    side="Prompt"
                    state={leftState(i)}
                    // PAIRED-OFF MUST BE ANNOUNCED, NOT JUST DIMMED (2026-09-17,
                    // bug-hunt pass 4/5). `dimmed` is opacity only, so to a
                    // screen reader an already-paired term and an available one
                    // were identical — and tapping the paired one was a silent
                    // no-op. This is a GRADED question, so a learner without
                    // sight could not complete it at all. `disabled` makes the
                    // state part of what is spoken.
                    disabled={pairs.some((pr) => pr[0] === i)}
                    onPress={() => pickMatch('left', i)}
                  />
                ))}
              </View>
              <View style={styles.matchColumn}>
                {matching.rights.map((v, i) => (
                  <AnswerCell
                    key={i}
                    label={v}
                    fontSize={13}
                    borderWidth={1.5}
                    minHeight={48}
                    numberOfLines={3}
                    side="Match"
                    state={rightState(i)}
                    disabled={pairs.some((pr) => pr[1] === i)}
                    onPress={() => pickMatch('right', i)}
                  />
                ))}
              </View>
            </View>
            <Text style={styles.matchHint}>
              PAIR EVERY TERM · {pairs.length} / {matching.lefts.length}
            </Text>
          </>
        )}

        {!answerable && (
          <View style={styles.skipWrap}>
            <Text style={styles.errorText}>
              This question couldn’t be displayed. You can skip it and keep going.
            </Text>
            <StudioButton label="Skip question" variant="secondary" onPress={skipQuestion} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  center: { flex: 1, backgroundColor: colors.screenBg, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  errorText: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 21, color: colors.textSub, textAlign: 'center' },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairlineDim,
    backgroundColor: '#121212',
  },
  // LARGE TEXT (toddler 2026-12-01): the left cluster may shrink and its
  // counter wrap, so the countdown on the right is never pushed off screen.
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 },
  back: { fontFamily: fonts.oswaldMedium, fontSize: 24, color: colors.textSub, marginTop: -2 },
  headerCounter: { flexShrink: 1, fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.3, color: colors.textPrimary },
  practiceChip: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 10,
    letterSpacing: 1,
    color: colors.blue,
    borderWidth: 1,
    borderColor: 'rgba(47,155,255,.6)',
    borderRadius: 4,
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  timer: {
    flexShrink: 0,
    marginLeft: 8,
    fontFamily: fonts.mono,
    fontSize: 18,
    letterSpacing: 1,
    color: colors.amber,
    textShadowColor: 'rgba(255,180,0,.6)',
    textShadowRadius: 10,
    textShadowOffset: { width: 0, height: 0 },
  },
  timerLow: { color: colors.red, textShadowColor: 'rgba(255,75,58,.6)' },
  scroll: { padding: 16, gap: 12, ...readingColumn },
  finalNote: { fontFamily: fonts.barlowItalic, fontSize: 12, lineHeight: 17, color: colors.textSubAlt },
  media: { width: '80%', aspectRatio: 4 / 3, alignSelf: 'center', borderRadius: 6 },
  questionText: { fontFamily: fonts.barlowRegular, fontSize: 16, lineHeight: 26, color: colors.textPrimary },
  stem: { fontFamily: fonts.barlowRegular, fontSize: 15, lineHeight: 24, color: colors.textSecondary },
  optionList: { gap: 10, marginTop: 4 },
  matchColumns: { flexDirection: 'row', gap: 12, marginTop: 4 },
  matchColumn: { flex: 1, gap: 10 },
  matchHint: { fontFamily: fonts.mono, fontSize: 12, color: colors.textSubAlt, textAlign: 'center' },
  skipWrap: { gap: 12, marginTop: 8 },
});
