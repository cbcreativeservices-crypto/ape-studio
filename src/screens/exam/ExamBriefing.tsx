/**
 * ExamBriefing — what a learner is told before the Final Exam begins.
 *
 * ── WHY THIS EXISTS (owner ruling 2026-09-18) ────────────────────────────────
 *
 * The exam rules are strict: a hard clock, and two app switches void the attempt
 * and lock it for fifteen minutes. A bug-hunt pass recommended softening them.
 * The owner declined, and the reasoning is the design of this screen:
 *
 *   "Employers must trust our grads that they earned it and did not use a
 *    computer to do the work for them (what everyone does now). To hold that
 *    trust the bar must be high. The app is training professionals, so we
 *    already have pro expectations; pro assessment should go hand in hand."
 *
 *   "If we are clear up front, every time, then the user already knows what
 *    happened. And why."
 *
 * So the rules are not relaxed — they are STATED, in full, before the clock
 * starts, every single time. A learner whose attempt is voided should recognise
 * the rule that voided it, not discover it.
 *
 * ── WHY IT IS BEFORE `startFinalExam`, NOT AFTER ─────────────────────────────
 *
 * The deadline runs from the server's `started_at`, which is set by
 * `start_final_exam`. Showing this after the payload arrived would spend the
 * learner's exam time on reading it. The screen therefore gates the RPC: no
 * attempt exists until BEGIN is pressed, and BACK costs nothing at all.
 *
 * ── THE COPY ─────────────────────────────────────────────────────────────────
 *
 * Every rule below is stated from the code that enforces it, not from memory:
 * the 902-second limit (the server's; 15 minutes since 2026-12-30) and the `focus_loss_count >= 2` void with a 15-minute
 * lockout are in `features/finalExam/api.ts`; the two-second grace and the
 * first-switch warning are in `FinalExamScreen`; the wipe-on-leave is
 * `confirmExit`. If one of those changes, this text is wrong and must change
 * with it.
 */
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fetchMyRegistryName, fetchRegistryNameLock } from '../../features/profile/api';
import { colors, fonts } from '../../theme/tokens';
import { CERTIFICATE_REQUIRES_EXAM, readTenureState, type TenureState } from '../../features/finalExam/tenure';
import { readingColumn } from '../../theme/readingColumn';

export function ExamBriefing({
  awardName,
  onBegin,
  onBack,
}: {
  awardName: string;
  onBegin: () => void;
  onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  // Starts 'unknown', which renders the policy and nothing about this person —
  // so the screen is correct from its first frame and only ever gets MORE
  // specific. It never has to take a claim back.
  const [tenure, setTenure] = useState<TenureState>('unknown');
  // CHECK YOUR NAME (owner 2026-12-30: "Lock, with a check first"). `name`: undefined = still reading,
  // false = could not be read, null = none saved. The lock is mentioned only when the server says it has one.
  const [name, setName] = useState<string | null | false | undefined>(undefined);
  const [lock, setLock] = useState<'open' | 'locked' | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void fetchMyRegistryName().then(
        (n) => alive && setName(n),
        () => alive && setName(false),
      );
      void fetchRegistryNameLock().then((l) => alive && setLock(l));
      return () => {
        alive = false;
      };
    }, []),
  );

  useEffect(() => {
    /**
     * ⛔ ONLY ASK WHEN THE RULE IS ACTUALLY IN FORCE.
     *
     * `certificate_requires_exam` is FALSE on production, and while it is the
     * server awards the credential the moment the exam is passed — it never
     * holds a paper and never discards one. This screen was not flag-aware, so
     * a genuine day-one paying member was shown a red card immediately before
     * the one-sitting capstone saying their paper would be "held, unopened"
     * and "discarded" if they left. Three sentences, all false, at the worst
     * moment in the product.
     *
     * 'complete' is the state that shows no reminder. The whole tenure
     * briefing below is the owner's 2026-09-18 ruling and is correct for the
     * day the flag flips — flip CERTIFICATE_REQUIRES_EXAM with it and it all
     * comes back, unchanged.
     */
    if (!CERTIFICATE_REQUIRES_EXAM) {
      setTenure('complete');
      return;
    }
    let alive = true;
    void readTenureState().then((t) => {
      if (alive) setTenure(t);
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <View style={[styles.root, { paddingTop: insets.top + 8 }]}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 24 }]}>
        <Text style={styles.kicker}>FINAL EXAM</Text>
        <Text style={styles.title}>{awardName}</Text>

        {/* ── Why it is like this ─────────────────────────────────────────── */}
        <Text style={styles.lead}>
          This exam is held to a professional standard. Please read this before you begin. It is the same
          every time, so nothing here can take you by surprise later.
        </Text>

        <Text style={styles.h}>WHY THIS EXAM IS STRICT</Text>
        <Text style={styles.body}>
          A credential is only worth what an employer believes about it. When someone hires a
          graduate of this Academy, they are trusting that the person in front of them did the work
          themselves — and that trust is easy to lose and almost impossible to rebuild.
        </Text>
        <Text style={styles.body}>
          This app trains professionals to a professional standard, so it assesses to one. The rules
          below exist to protect the value of the credential you are about to earn, for you and for
          everyone who has already earned it.
        </Text>

        {/* ── The rules, exactly as enforced ──────────────────────────────── */}
        <Text style={styles.h}>THE RULES</Text>

        {/* ⚠️ RULE 1: the auto-submit at 0:00 is a CLIENT timer (FinalExamScreen).
            With the app backgrounded or killed nothing fires, and
            `submit_final_exam` then marks the late paper `timed_out` and does
            not grade it — so promising a graded partial paper for exactly the
            scenario the sentence before describes was false. The duration
            itself is server-owned and deliberately not hardcoded here. */}
        <Rule
          n="1"
          title="There is a time limit, and it does not pause."
          body="The clock starts when you press BEGIN and runs from the server, not from this device. Closing the app, locking the screen or losing signal does not stop it. The time limit is shown on screen the moment the exam begins. If the exam is open when the clock reaches zero, it submits whatever you have answered and is graded — if the app is not open at that moment, the paper arrives late and cannot be graded at all, so stay on this screen until you submit."
        />
        <Rule
          n="2"
          title="Leaving the app twice ends the attempt."
          body="The first time you switch away, you get one warning. The second time, the attempt is not counted (it is not graded or scored) and the exam locks for 15 minutes before you can try again. Switches of two seconds or less are ignored, but don’t rely on that."
        />
        <Rule
          n="3"
          title="Going back wipes your answers."
          body="If you leave this exam deliberately, you will be asked to confirm, and then everything you have entered is erased. There is no pause and no save."
        />
        <Rule
          n="4"
          title="You need a connection to start."
          body="The exam cannot begin offline. If you lose your connection mid-exam your answers are kept and submitted when you reconnect, with your real finish time."
        />

        <Text style={styles.h}>THE NAME ON YOUR CERTIFICATE</Text>
        <View style={styles.tenureCard}>
          {name ? <Text style={styles.certName}>{name}</Text> : null}
          <Text style={styles.tenureBody}>
            {name === undefined
              ? 'Reading your saved name…'
              : name === false
                ? 'Your saved name could not be read just now. Check it in your Profile before you begin.'
                : name === null
                  ? 'You have not saved a name yet. Without one, your certificate says “Academy Member”.'
                  : lock === 'locked'
                    ? 'This is the name that prints on your certificate. It locked when you earned your first one. To correct it, email info@proaudiotrainingacademy.com.'
                    : 'This is the name that will print on your certificate. Check the spelling.'}
          </Text>
          {name !== undefined && lock !== 'locked' ? (
            <Text style={styles.tenureWarn}>
              {lock === 'open' && name ? 'When you earn your first certificate, this name locks. After that, only we can change it. ' : ''}
              {name ? 'To change it now' : 'To add or check your name'}, press NOT YET, then open Profile and PUBLIC PROFILE.
            </Text>
          ) : null}
        </View>

        {/* ── When the certificate is issued ──────────────────────────────
            ⛔ THE HEADING IS INSIDE THE CONDITIONAL. It used to sit outside
            it, above a branch that renders `null` for a 'complete' tenure — so
            a long-standing member saw the words BEFORE YOUR CERTIFICATE IS
            ISSUED with nothing whatsoever underneath, immediately before a
            one-sitting graded capstone. Latent before today; gating the
            reminder on CERTIFICATE_REQUIRES_EXAM made it universal, which is
            how copy pass 2 caught it. */}
        <Text style={styles.h}>
          {tenure === 'complete' ? 'WHEN YOUR CERTIFICATE IS ISSUED' : 'BEFORE YOUR CERTIFICATE IS ISSUED'}
        </Text>

        {tenure === 'incomplete' ? (
          <View style={styles.tenureCard}>
            <Text style={styles.tenureHead}>YOUR FIRST MONTH IS NOT COMPLETE YET</Text>
            <Text style={styles.tenureBody}>
              A certificate requires one complete paid month of membership. You have not reached that
              yet — and you are welcome to take the exam now.
            </Text>
            <Text style={styles.tenureBody}>
              Your paper is graded when you submit it, and the result is held until your first month
              completes. Then it is released, and if you passed, your certificate is issued.
            </Text>
            <Text style={styles.tenureWarn}>
              {/* No attempt cap exists — `start_final_exam` never compares
                  attempt_number to anything — so reassuring about one only
                  planted the idea that there is one. */}
              If you end your membership before that month completes, this exam's result is discarded
              and is not applied to your record.
            </Text>
          </View>
        ) : tenure === 'complete' ? (
          /**
           * ⛔ SAY SOMETHING TRUE HERE — `null` left the heading bare.
           *
           * And this is what the server actually does today: `submit_final_exam`
           * is the ONLY code path that writes a credential_awards row.
           * `evaluate_user_credentials` has two, but while
           * `certificate_requires_exam` is false it takes the ELSE branch,
           * which its own comment calls "deliberately still the stale"
           * hardcoded draft list that a v3 learner can never satisfy. So
           * passing this exam is not merely one route to the certificate — it
           * is the route.
           */
          <Text style={styles.body}>
            Pass this exam and the certificate is issued to your record right away. It appears in
            My Progress and on your Profile, and you can download it as a PDF.
          </Text>
        ) : (
          // 'unknown' — state the policy, claim nothing about this person.
          <Text style={styles.body}>
            A certificate requires one complete paid month of membership. If your first month is not
            yet complete, your result is held until it is, then released, and a pass issues the certificate. Ending your
            membership before that month completes discards the result.
          </Text>
        )}

        <Text style={styles.close}>
          If you are ready, press BEGIN. The clock starts immediately.
        </Text>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 10 }]}>
        <Pressable
          onPress={onBack}
          style={[styles.btn, styles.btnSecondary]}
          accessibilityRole="button"
          accessibilityLabel="Go back without starting the exam"
        >
          <Text style={styles.btnTextSecondary}>NOT YET</Text>
        </Pressable>
        <Pressable
          onPress={onBegin}
          style={[styles.btn, styles.btnPrimary]}
          accessibilityRole="button"
          accessibilityLabel="Begin the Final Exam. The clock starts now."
        >
          <Text style={styles.btnTextPrimary}>BEGIN</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Rule({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    // One accessibility node per rule: a screen reader should hear "Rule 2,
    // leaving the app twice ends the attempt, …" as one statement rather than
    // three fragments.
    <View style={styles.rule} accessible accessibilityLabel={`Rule ${n}. ${title} ${body}`}>
      <Text style={styles.ruleNum}>{n}</Text>
      <View style={styles.ruleBody}>
        <Text style={styles.ruleTitle}>{title}</Text>
        <Text style={styles.ruleText}>{body}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  scroll: { paddingHorizontal: 18, gap: 10, ...readingColumn },

  kicker: { fontFamily: fonts.oswaldSemiBold, fontSize: 11.5, letterSpacing: 1.8, color: colors.amberLabel },
  title: { fontFamily: fonts.oswaldSemiBold, fontSize: 21, lineHeight: 27, color: colors.textPrimary },
  lead: {
    fontFamily: fonts.barlowMedium,
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
    marginTop: 4,
  },

  h: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 12,
    letterSpacing: 1.3,
    color: colors.textMuted,
    marginTop: 18,
  },
  body: { fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 20, color: colors.textSecondary },

  rule: { flexDirection: 'row', gap: 11, marginTop: 10 },
  ruleNum: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 13,
    color: colors.amberLabel,
    width: 16,
    textAlign: 'center',
    marginTop: 1,
  },
  ruleBody: { flex: 1, gap: 3 },
  ruleTitle: { fontFamily: fonts.barlowMedium, fontSize: 13.5, lineHeight: 19, color: colors.textPrimary },
  ruleText: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 19, color: colors.textSecondary },

  /** The tenure card is bordered because it is the one section that is about
   *  THIS learner rather than about the exam, and it carries a consequence. */
  tenureCard: {
    marginTop: 8,
    padding: 13,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,192,74,0.55)',
    backgroundColor: 'rgba(255,192,74,0.07)',
    gap: 8,
  },
  certName: { fontFamily: fonts.oswaldSemiBold, fontSize: 19, lineHeight: 26, color: colors.textPrimary },
  tenureHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: '#ffc04a' },
  tenureBody: { fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 20, color: colors.textSecondary },
  tenureWarn: { fontFamily: fonts.barlowMedium, fontSize: 13.5, lineHeight: 20, color: '#ffc04a' },

  close: {
    fontFamily: fonts.barlowMedium,
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.textSecondary,
    marginTop: 20,
  },

  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#232326',
    backgroundColor: colors.screenBg,
  },
  btn: { flex: 1, borderRadius: 9, paddingVertical: 13, alignItems: 'center', borderWidth: 1.5 },
  btnSecondary: { borderColor: '#3a3a3a', backgroundColor: '#141414' },
  btnPrimary: { borderColor: colors.green, backgroundColor: `${colors.green}1f` },
  btnTextSecondary: { fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 0.9, color: colors.textSecondary },
  btnTextPrimary: { fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 0.9, color: colors.green },
});
