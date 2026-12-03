/**
 * S7 — Results (RE-LOCKED v3.7; modal — lives on the ROOT stack so the bottom
 * nav is hidden; visuals from 07-s7-results-partial / 08-s7-results-voided).
 *
 * Branches (the bands themselves are SERVER-decided — this screen only renders
 * result.outcome; [46] 2026-09-11 removed the stale 25-question numbers that
 * were written here, since the ratified shape is QUIZ_SIZE=30 / QUIZ_PASS=28):
 *   partial_pass — clamp notice (locked copy) + [Retake for Trophy] +
 *     [Continue · Provisional]
 *   no_pass — [Retake Quiz] + [Back to Dashboard]
 *   practice — PRACTICE label, [Retake] + [Back], no trophy option
 *   timed_out — "Time expired — not passed" (no lockout)
 *   voided — red ! + "ATTEMPT NOT COUNTED" + live 15-min lockout countdown
 * Scrollable wrong-answer review: question, your answer, correct answer.
 * (Explanations are NOT client-readable — quiz_questions is admin-only; gap
 * D-3 logged for the backend session.)
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StudioButton } from '../../components/StudioButton';
import { colors, fonts } from '../../theme/tokens';
import { clearQuizIntent } from '../../features/quiz/api';
import { isCustomListId } from '../../features/commercial/studyGate';
import type { RootStackParamList } from '../../navigation/types';
import { readingColumn } from '../../theme/readingColumn';
import { toDeviceMs } from '../../features/assess/attemptDraft';

type Props = NativeStackScreenProps<RootStackParamList, 'Results'>;

/** Render any F4 answer shape for the review list. */
function fmtAnswer(v: unknown): string {
  if (v == null || v === '') return '(no answer)'; // a skip records ''
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) {
    if (v.length > 0 && Array.isArray(v[0])) {
      return (v as [string, string][]).map((p) => `${p[0]} → ${p[1]}`).join('\n');
    }
    return (v as string[]).join(', ');
  }
  return String(v);
}

function useLockoutCountdown(lockoutUntil?: string, clockOffsetMs?: number) {
  // lockout_until is the SERVER's time; count it down on the phone's clock
  // using the offset measured when this attempt started (Comp A 12-02: the
  // submit answer carries no server_now). No offset → today's behaviour.
  const left = () => {
    if (!lockoutUntil) return 0;
    const ms = new Date(lockoutUntil).getTime();
    return Number.isFinite(ms) ? Math.max(0, toDeviceMs(ms, clockOffsetMs) - Date.now()) : 0;
  };
  const [msLeft, setMsLeft] = useState(left);
  useEffect(() => {
    if (!lockoutUntil) return;
    const t = setInterval(() => setMsLeft(left()), 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lockoutUntil, clockOffsetMs]);
  const s = Math.ceil(msLeft / 1000);
  return { msLeft, clock: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` };
}

export function ResultsScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { result, topicName, achievementId, isPractice, customCount } = route.params;
  // MY CUSTOM LIST (D12): a practice quiz — counted toward nothing, no credit
  // and no certificate wording; Retake asks for the same length again.
  const customList = isCustomListId(achievementId);
  // [45] (2026-09-07): default questions so .find() can't crash if the route is
  // ever entered without them (wrong_answers is already coalesced below).
  const questions = route.params.questions ?? [];
  const { msLeft, clock } = useLockoutCountdown(result.lockout_until, route.params.clockOffsetMs);

  const wrongSlots = Object.entries(result.wrong_answers ?? {}).sort(
    (a, b) => Number(a[0]) - Number(b[0]),
  );
  const questionText = (slot: string) =>
    questions.find((q) => q.slot === Number(slot))?.text ?? `Question ${slot}`;

  /**
   * ONE EXIT PER SCREEN (bug pass 2026-09-30). Both buttons RESET the root,
   * and a RESET is honoured even from a screen that is already gone — so a
   * double tap rebuilt the whole tab shell twice, and on Retake mounted two
   * QuizScreens back to back, each starting an attempt with its own freshly
   * minted intent id (the first had not been persisted when the second read
   * it). A ref, because the second tap lands before any re-render.
   */
  const leavingRef = useRef(false);

  const toDashboard = useCallback(() => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    navigation.reset({ index: 0, routes: [{ name: 'Main', params: { screen: 'Study', params: { screen: 'Dashboard' } } }] });
  }, [navigation]);

  const retake = useCallback(async () => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    await clearQuizIntent(achievementId); // new attempt intent = fresh draw
    // `initial: false` (same root fix as CourseSelectionScreen → Glossary):
    // the fresh Study stack mounts its initialRouteName (Dashboard) as
    // routes[0] BENEATH Quiz. Without it the stack initialises as [Quiz]
    // alone, so the quiz's own 'Leave & wipe' goBack has no target and a tab
    // switch cannot pop the quiz — it stays mounted and its clock later
    // force-submits an empty attempt from a hidden screen (B-040, B-132).
    navigation.reset({
      index: 0,
      routes: [
        {
          name: 'Main',
          params: {
            screen: 'Study',
            params: {
              screen: 'Quiz',
              params: { achievementId, topicName, ...(customList ? { customCount } : null) },
              initial: false,
            },
          },
        },
      ],
    });
  }, [navigation, achievementId, topicName, customList, customCount]);

  /* ---- voided: dedicated full-screen state (08-s7-results-voided) ---- */
  if (result.outcome === 'voided') {
    return (
      <View style={[styles.rootCenter, { paddingTop: insets.top, paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.voidBang}>
          <Text style={styles.voidBangText}>!</Text>
        </View>
        {/* Popup review 2 D5 (2026-10-27): "not counted", never "voided". */}
        <Text style={styles.voidTitle}>ATTEMPT NOT COUNTED</Text>
        <Text style={styles.voidBody}>
          You left the app twice during the quiz, so this attempt isn’t counted. You can try again when the timer
          below runs out.
        </Text>
        <View style={styles.lockoutCard}>
          <Text style={styles.lockoutEyebrow}>LOCKOUT</Text>
          <Text style={styles.lockoutClock}>{clock}</Text>
          <Text style={styles.lockoutSub}>UNTIL YOU CAN RETRY</Text>
        </View>
        <View style={styles.buttonCol}>
          {msLeft <= 0 && <StudioButton label="Retake Quiz" variant="primary" onPress={retake} />}
          <StudioButton label="Back to Study Dashboard" variant="secondary" onPress={toDashboard} />
        </View>
      </View>
    );
  }

  /* ---- scored states ---- */
  //
  // THE DENOMINATOR IS WHAT WAS ACTUALLY SERVED (2026-09-17, bug-hunt pass 2).
  //
  // This printed the hardcoded QUIZ_SIZE / QUIZ_PASS. Those describe the
  // ratified 30-question shape, and the live server does not require it for v3:
  // `submit_quiz` accepts any size 1-30 and grades `pass_mark = greatest(1,
  // n - 2)`, while the draw is capped at the topic's quizzable term count. So an
  // 18-question topic counted "QUESTION 1 OF 18" during the quiz and then
  // reported "16 / 30" here — and told the learner to "Score 28+" on a quiz
  // that cannot produce 28.
  //
  // `questions` is the array actually served, handed to this screen by
  // QuizScreen.
  //
  // ⚠️ AND WHEN WE DO NOT KNOW IT, WE DO NOT PRINT IT. The fallback to the
  // hardcoded QUIZ_SIZE/QUIZ_PASS stated "24 / 30" as fact on a quiz whose
  // real size the payload never told us. A bare score is honest; a made-up
  // denominator on a graded surface is not.
  const servedCount = questions.length > 0 ? questions.length : null;
  const passMark = questions.length > 0 ? Math.max(1, questions.length - 2) : null;

  const timedOut = result.outcome === 'timed_out';
  // S7: the screen had a voided state, a timed-out line and a partial-pass
  // block — and no PASS state at all. A learner arriving from the celebration
  // read a bare score with "Retake Quiz" as the primary action, one screen
  // after being told the topic was banked.
  const passed = result.outcome === 'full_pass' || result.outcome === 'partial_pass';

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.scoreBlock}>
          <Text style={styles.resultsEyebrow}>{isPractice ? 'RESULTS · PRACTICE' : 'RESULTS'}</Text>
          <View style={styles.scoreRow}>
            <Text style={styles.scoreBig}>{result.score}</Text>
            {servedCount === null ? null : <Text style={styles.scoreOf}>/ {servedCount}</Text>}
          </View>
          {timedOut && <Text style={styles.timedOut}>Time expired — not passed</Text>}
        </View>

        {customList ? (
          <Text style={styles.practiceNote}>
            Practice on My Custom List: not counted toward anything, and nothing is recorded as progress.
          </Text>
        ) : null}

        {passed && !isPractice && (
          <View style={styles.clampNotice}>
            <Text style={styles.clampBody}>
              <Text style={styles.clampLead}>PASSED — </Text>
              {passMark === null
                ? 'this topic is banked toward its certificate.'
                : `${passMark}+ needed. This topic is banked toward its certificate.`}
            </Text>
          </View>
        )}

        <View style={styles.buttonCol}>
          {passed && !isPractice ? (
            // On a pass, leaving is the sensible next step — "Retake Quiz" as
            // the primary action read as though something had gone wrong.
            <>
              <StudioButton label="Back to Study Dashboard" variant="primary" onPress={toDashboard} />
              <StudioButton label="Retake Quiz" variant="secondary" onPress={retake} />
            </>
          ) : (
            <>
              <StudioButton label={isPractice ? 'Retake' : 'Retake Quiz'} variant="primary" onPress={retake} />
              <StudioButton label="Back to Study Dashboard" variant="secondary" onPress={toDashboard} />
            </>
          )}
        </View>

        {wrongSlots.length > 0 && (
          <>
            <Text style={styles.reviewHeader}>REVIEW — {wrongSlots.length} INCORRECT</Text>
            {wrongSlots.map(([slot, wa]) => (
              <View key={slot} style={styles.reviewCard}>
                <Text style={styles.reviewQuestion}>{questionText(slot)}</Text>
                <Text style={styles.reviewYours}>Your answer: {fmtAnswer(wa.selected)}</Text>
                <Text style={styles.reviewCorrect}>Correct: {fmtAnswer(wa.correct)}</Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  rootCenter: {
    flex: 1,
    backgroundColor: colors.screenBg,
    justifyContent: 'center',
    gap: 20,
    padding: 24,
  },
  scroll: { paddingHorizontal: 16, paddingTop: 20, gap: 16, ...readingColumn },

  scoreBlock: { alignItems: 'center' },
  resultsEyebrow: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 3, color: colors.textSubAlt },
  scoreRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 4 },
  scoreBig: {
    fontFamily: fonts.mono,
    fontSize: 48,
    color: colors.amber,
    textShadowColor: 'rgba(255,180,0,.6)',
    textShadowRadius: 16,
    textShadowOffset: { width: 0, height: 0 },
  },
  scoreOf: { fontFamily: fonts.oswaldSemiBold, fontSize: 18, letterSpacing: 1.4, color: '#777777' },
  timedOut: { fontFamily: fonts.barlowMedium, fontSize: 14, color: colors.red, marginTop: 8 },
  practiceNote: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 21, color: colors.textSub, textAlign: 'center' },

  clampNotice: {
    backgroundColor: '#1d1607',
    borderWidth: 1,
    borderColor: 'rgba(255,194,51,.55)',
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  clampLead: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.5, color: colors.amber },
  clampBody: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 22, color: '#ffd27a' },

  buttonCol: { gap: 10 },

  reviewHeader: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 12,
    letterSpacing: 1.8,
    color: colors.textSubAlt,
    marginTop: 4,
  },
  reviewCard: {
    backgroundColor: '#181818',
    borderWidth: 1,
    borderColor: colors.hairlineAlt,
    borderRadius: 8,
    padding: 14,
    gap: 6,
  },
  reviewQuestion: { fontFamily: fonts.barlowMedium, fontSize: 14, lineHeight: 20, color: colors.textPrimary },
  reviewYours: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 19, color: '#ff6b5b' },
  reviewCorrect: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 19, color: colors.greenBright },

  voidBang: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  voidBangText: {
    fontFamily: fonts.oswaldBold,
    fontSize: 30,
    color: colors.red,
    textShadowColor: 'rgba(255,75,58,.7)',
    textShadowRadius: 10,
    textShadowOffset: { width: 0, height: 0 },
  },
  voidTitle: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 22,
    letterSpacing: 1.8,
    color: colors.red,
    textAlign: 'center',
    textShadowColor: 'rgba(255,75,58,.5)',
    textShadowRadius: 12,
    textShadowOffset: { width: 0, height: 0 },
  },
  voidBody: {
    fontFamily: fonts.barlowRegular,
    fontSize: 14,
    lineHeight: 22,
    color: '#cccccc',
    textAlign: 'center',
  },
  lockoutCard: {
    backgroundColor: '#190d0d',
    borderWidth: 1,
    borderColor: 'rgba(255,75,58,.5)',
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
  },
  lockoutEyebrow: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 2.6, color: colors.textSubAlt },
  lockoutClock: {
    fontFamily: fonts.mono,
    fontSize: 36,
    color: colors.red,
    marginTop: 4,
    textShadowColor: 'rgba(255,75,58,.6)',
    textShadowRadius: 14,
    textShadowOffset: { width: 0, height: 0 },
  },
  lockoutSub: { fontFamily: fonts.barlowCondensedMedium, fontSize: 12, letterSpacing: 0.9, color: colors.textSubAlt, marginTop: 4 },
});
