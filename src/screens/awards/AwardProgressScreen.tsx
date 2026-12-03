/**
 * Award Progress — the earn path for one certificate or program (R6b, A4).
 *
 * Three states, driven entirely by server data:
 *   1. In progress   → required-topic checklist, exam button disabled
 *   2. All complete  → "Take Final Exam" opens the capstone
 *   3. Earned        → credential panel; the exam button is gone
 *
 * The required set comes from award_required_topics, which already merges the
 * four universal standing requirements (Safety, Grounding, Workplace Skills,
 * Audio Fundamentals Lab) into the award's own topics — this screen must not
 * add them again.
 *
 * The unlock shown here is a convenience only. start_final_exam re-checks
 * entitlement, completion and lockout server-side, so a stale screen can never
 * grant an exam it shouldn't.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { BACK_HIT_SLOP } from '../../components/backHitSlop';
import { supabase } from '../../lib/supabase';
import { safeSessionResult } from '../../lib/getSessionSafe';
import { isRealAccount } from '../../features/commercial/realAccount';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StudioButton } from '../../components/StudioButton';
import { colors, fonts } from '../../theme/tokens';
import { fetchAwardProgress, type AwardProgress } from '../../features/awards/api';
import {
  exportCertificate,
  isAvailable as certificateExportAvailable,
} from '../../features/credentials/certificatePdf';
import type { RootStackParamList } from '../../navigation/types';
import { CERTIFICATE_REQUIRES_EXAM } from '../../features/finalExam/tenure';
import { readingColumn } from '../../theme/readingColumn';
import { safeGoBack } from '../../lib/safeGoBack';
import { HomeOrBackKey } from '../../components/nav/HomeOrBackKey';

type Props = NativeStackScreenProps<RootStackParamList, 'AwardProgress'>;

function fmtDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' });
}

export function AwardProgressScreen({ navigation, route }: Props) {
  const { awardType, awardId, awardName } = route.params;
  const insets = useSafeAreaInsets();

  const [progress, setProgress] = useState<AwardProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);
  // Certificate export (owner-approved 2026-08-29). Declared here with the other
  // hooks — ABOVE the loading/error early returns — so hook order is stable.
  const [exporting, setExporting] = useState(false);
  const [certMessage, setCertMessage] = useState<string | null>(null);
  const [noSession, setNoSession] = useState(false);

  // KEEP WHAT IS ON SCREEN (night pass 2 2026-10-01). This reloads on every
  // focus — e.g. back from the Final Exam — and a dropped read there replaced a
  // loaded checklist (or the EARNED box) with "Could not load". A failure only
  // decides what an EMPTY screen shows; same rule as the Trophy Gallery. (No
  // account any more still clears it — that record is not this viewer's.)
  const haveProgress = useRef(false);
  const load = useCallback(async () => {
    setFailed(false);
    // ⛔ A REJECTED READ IS A FAILED READ (hunt 13, 2026-10-04; K2).
    // fetchAwardProgress RE-THROWS a rejected award_required_topics call (the
    // client's deadline) for a signed-in learner. Uncaught here, load()
    // rejected: the focus effect never reached setLoading(false), so a first
    // open on a slow connection spun forever with no Retry (and a pull-to-
    // refresh stayed "refreshing"), as an unhandled rejection. It now takes
    // the same keep / retry path as any other failed read.
    let p: AwardProgress | null;
    try {
      p = await fetchAwardProgress(awardType, awardId);
    } catch {
      p = null;
    }
    if (p == null) {
      // No account is the COMMON null here (guests 401 on the student read) --
      // blaming "your connection" was misleading (QA night 2026-08-31).
      // A STALLED or failed session read is not "signed out" (hunt 7,
      // 2026-10-03; the final-round-D rule): it told a signed-in member to
      // "Create a free account" and dropped a loaded checklist or EARNED box.
      // Unknown identity takes the connection path — keep / retry.
      const { result: got, timedOut } = await safeSessionResult(supabase.auth.getSession(), 'awards/progress');
      // A guest holding the glossary's temporary device key still has no
      // account — so they get the "no account" message, not "your connection".
      const signedOut = !timedOut && !isRealAccount(got.data?.session);
      if (!signedOut && haveProgress.current) return; // a dropped reload: keep it
      haveProgress.current = false;
      setNoSession(signedOut);
      setFailed(true);
    } else {
      haveProgress.current = true;
    }
    setProgress(p);
  }, [awardType, awardId]);

  // `disabled={exporting}` lands a render late: a double tap fired two
  // exports, i.e. two PDF renders and two share sheets (night pass 2026-10-01).
  const exportingRef = useRef(false);
  const onExportCertificate = useCallback(async () => {
    if (exportingRef.current) return;
    exportingRef.current = true;
    const cred = progress?.credential ?? null;
    setCertMessage(null);
    setExporting(true);
    const res = await exportCertificate({
      credentialName: awardName,
      awardType,
      earnedAt: cred?.issuedAt ?? cred?.earnedAt ?? null,
    });
    exportingRef.current = false;
    setExporting(false);
    if (res.ok) return;
    setCertMessage(
      res.reason === 'needs_build'
        ? 'Certificate download isn’t available on this device. Your certificate is safely recorded on your account.'
        : res.reason === 'no_share_target'
          ? 'No app on this device can open a PDF.'
          : 'Could not prepare the certificate. Try again.',
    );
  }, [awardName, awardType, progress]);

  // Reload on focus so returning from a topic quiz or the Final Exam shows the
  // new state immediately rather than a stale checklist.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        await load();
        if (alive) setLoading(false);
      })();
      return () => {
        alive = false;
      };
    }, [load]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  // Header is shared by every state (B-035): while load() is pending or has
  // failed the user still needs the ‹ control, not a bare spinner.
  const headerBar = (
    <View style={styles.headerBar}>
      {/* HOME key when opened from Home (Study Area EXPLORE), ‹ from the
          Awards pager (owner rule 2026-10-14). */}
      <HomeOrBackKey onPress={() => safeGoBack(navigation)} hitSlop={BACK_HIT_SLOP} backStyle={styles.back} />
      <Text style={styles.headerKicker}>
        {awardType === 'program' ? 'PROGRAM' : 'CERTIFICATE'}
      </Text>
      <View style={{ width: 14 }} />
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.root, { paddingTop: insets.top }]}>
        {headerBar}
        <View style={styles.center}>
          <ActivityIndicator color={colors.amber} />
        </View>
      </View>
    );
  }

  if (failed || !progress) {
    /**
     * ⛔ THIS STATE USED TO BE A DEAD END (owner 2026-09-22, reported from the
     * app: "blank screen with a signin text and a back button").
     *
     * Three things were wrong, and the third was the worst:
     *
     *  1. NO WAY TO DO THE THING IT ASKED FOR. It said "Sign in with a free
     *     account" and offered only Back. The app told the learner what to do
     *     and gave them no way to do it — and the row they tapped on the
     *     Credential Wall had ALREADY told them the same sentence, so the tap
     *     achieved nothing but a round trip.
     *  2. IT NEVER SAID WHICH AWARD. `awardName` is right there in the route
     *     params and was rendered only in the success branch, so someone who
     *     tapped a specific certificate landed on a screen with no subject.
     *  3. "PULL TO RETRY" WAS FALSE. The RefreshControl lives on the ScrollView
     *     in the SUCCESS branch; this branch is a plain View with nothing to
     *     pull. It instructed the user to perform a gesture that does not
     *     exist — the same dead-control class as a button that does nothing.
     *
     * Now: the award is named, and each case gets the action it actually needs
     * — sign-in for a guest, a real retry for a failed load.
     */
    return (
      <View style={[styles.root, { paddingTop: insets.top }]}>
        {headerBar}
        <View style={styles.center}>
          <Text style={styles.awardNameEmpty} numberOfLines={3}>
            {awardName}
          </Text>
          <Text style={styles.muted}>
            {noSession
              ? 'Sign in with a free account to track your progress toward this. It is free, and your progress is kept. Sitting the Final Exam also needs Academy membership.'
              : "Could not load this award's requirements right now — check your connection and try again."}
          </Text>
          <View style={{ width: 240, gap: 10 }}>
            {noSession ? (
              <StudioButton
                label="Create a free account"
                variant="primary"
                small
                onPress={() => (navigation as any).navigate('Auth')}
              />
            ) : (
              <StudioButton
                label={refreshing ? 'Trying…' : 'Try again'}
                variant="primary"
                small
                disabled={refreshing}
                onPress={() => void onRefresh()}
              />
            )}
            <StudioButton label="Back" variant="secondary" small onPress={() => safeGoBack(navigation)} />
          </View>
        </View>
      </View>
    );
  }

  const { topics, completeCount, totalCount, allComplete, credential } = progress;


  const earned = credential != null;
  const earnedOn = fmtDate(credential?.issuedAt ?? credential?.earnedAt ?? null);
  const pct = totalCount > 0 ? Math.round((completeCount / totalCount) * 100) : 0;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {headerBar}

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: 48 + insets.bottom }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.amber} />}
      >
        <Text style={styles.awardName}>{awardName}</Text>

        {earned ? (
          <View style={styles.credentialBox}>
            <Text style={styles.credentialLabel}>EARNED</Text>
            {earnedOn && <Text style={styles.credentialDate}>{earnedOn}</Text>}
            <Text style={styles.credentialBody}>
              This credential is part of your permanent record.
            </Text>

            {/* Certificate document (owner-approved 2026-08-29). The button is
                shown only when this build actually has the native print/share
                modules — an older dev client gets an honest line instead of a
                control that would do nothing. */}
            {certificateExportAvailable() ? (
              <View style={styles.certRow}>
                <StudioButton
                  label={exporting ? 'PREPARING…' : 'DOWNLOAD CERTIFICATE'}
                  onPress={onExportCertificate}
                  disabled={exporting}
                />
              </View>
            ) : (
              <Text style={styles.certNote}>
                Certificate download isn’t available on this device. Your certificate is safely recorded on your account.
              </Text>
            )}
            {certMessage != null && <Text style={styles.certNote}>{certMessage}</Text>}
          </View>
        ) : (
          <>
            {/* Rulings 2026-12-02 (D117): progress says what was DONE, never
                "3 / 12" or "25%". The bar stays as a picture only. */}
            <View style={styles.progressRow}>
              {completeCount > 0 ? (
                <Text style={styles.progressCount}>
                  {completeCount}
                  <Text style={styles.progressOf}> done</Text>
                </Text>
              ) : (
                <Text style={styles.progressOf}>Not started yet</Text>
              )}
            </View>
            <View style={styles.track} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <View style={[styles.fill, { width: `${pct}%` }]} />
            </View>
          </>
        )}

        {/* “& LABS” because the merged set includes the Audio Fundamentals
            lab proxy, which is not a topic. */}
        <Text style={styles.sectionLabel}>REQUIRED TOPICS &amp; LABS</Text>
        {totalCount === 0 ? (
          <Text style={styles.muted}>
            No requirements are published for this award yet.
          </Text>
        ) : (
          <View style={styles.list}>
            {topics.map((t) => (
              <View key={t.achievementId} style={styles.row}>
                <Text style={[styles.mark, t.complete ? styles.markDone : styles.markTodo]}>
                  {t.complete ? '✓' : '○'}
                </Text>
                <Text style={[styles.rowName, t.complete && styles.rowNameDone]} numberOfLines={2}>
                  {t.name}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* [17] (2026-09-07): with no requirements published, don't show the
            locked Final Exam gate — the "not available yet" line above stands alone. */}
        {!earned && totalCount > 0 && (
          <View style={styles.actions}>
            {allComplete ? (
              <StudioButton
                label="Take Final Exam"
                variant="success"
                onPress={() =>
                  (navigation as any).navigate('FinalExam', { awardType, awardId, awardName })
                }
              />
            ) : (
              <>
                <StudioButton label="Take Final Exam" variant="secondary" disabled onPress={() => {}} />
                <Text style={styles.gateNote}>
                  Complete every required topic and lab to unlock the Final Exam.
                </Text>
              </>
            )}
            {/* ⛔ NO HARDCODED SIZE OR TIME LIMIT (2026-09-20).
                This read "30 questions · 10 minutes · one sitting". Both
                numbers are SERVER-OWNED — ExamPayload carries `size` and
                `time_limit_seconds`, and FinalExamScreen deliberately derives
                the pass mark from the payload rather than the rendered count
                so "the two screens can no longer drift". This screen restated
                them as a fact from a literal, and it is the screen a learner
                reads BEFORE committing to a one-sitting attempt — the worst
                possible place for a stale number.

                ExamBriefing states no size at all, which is the right
                precedent: the exam itself shows both the moment it starts. */}
            <Text style={styles.examNote}>
              One sitting · timed · no pause
            </Text>
            {/* The grant rule, said where the exam is actually taken (owner
                2026-09-17). It has been on the Awards screen since 2026-07-22,
                but that is a different screen from this one, and a member who
                completes every topic in their first fortnight meets the gate
                here rather than there. Stated as a fact up front, so nobody
                finishes the work and only then learns about it.

                Deliberately no date: the server owns the arithmetic, and the
                clock restarts if a membership lapses, so anything computed on
                this side would be wrong for exactly the people it matters to. */}
            {/* ⛔ GATED ON THE REAL SERVER FLAG. `certificate_requires_exam`
                is FALSE on production, and while it is, the server issues the
                credential the moment its requirements are met — so stating the
                paid-month rule unconditionally was simply false. The copy is
                the owner's 2026-09-18 ruling and returns the day the flag
                flips; see CERTIFICATE_REQUIRES_EXAM in features/finalExam/tenure. */}
            <Text style={styles.grantNote}>
              {CERTIFICATE_REQUIRES_EXAM
                ? 'Credentials are granted after one complete month of paid membership.'
                : 'Passing the Final Exam issues this credential to your record immediately.'}
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  /** The award name in the empty/failed state — so the screen has a subject. */
  awardNameEmpty: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 19,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: 4,
  },
  root: { flex: 1, backgroundColor: colors.screenBg },
  center: {
    flex: 1,
    backgroundColor: colors.screenBg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
  },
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
  back: { fontFamily: fonts.oswaldMedium, fontSize: 24, color: colors.textSub, marginTop: -2 },
  headerKicker: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.8, color: colors.textSubAlt },
  scroll: { padding: 20, gap: 14, paddingBottom: 48, ...readingColumn },
  awardName: { fontFamily: fonts.oswaldSemiBold, fontSize: 22, lineHeight: 29, color: colors.textPrimary },
  progressRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 4 },
  progressCount: { fontFamily: fonts.mono, fontSize: 30, color: colors.textPrimary },
  progressOf: { fontSize: 18, color: colors.textSubAlt },
  track: { height: 6, borderRadius: 3, backgroundColor: '#1e1e1e', overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.green },
  sectionLabel: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 11,
    letterSpacing: 1.8,
    color: colors.textSubAlt,
    marginTop: 12,
  },
  list: { gap: 10 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  mark: { fontFamily: fonts.mono, fontSize: 15, lineHeight: 22, width: 16 },
  markDone: { color: colors.green },
  markTodo: { color: colors.textSubAlt },
  rowName: { flex: 1, fontFamily: fonts.barlowRegular, fontSize: 15, lineHeight: 22, color: colors.textSecondary },
  rowNameDone: { color: colors.textSubAlt },
  actions: { gap: 10, marginTop: 22 },
  gateNote: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 20, color: colors.textSubAlt, textAlign: 'center' },
  examNote: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1.2, color: colors.textSubAlt, textAlign: 'center' },
  /** Matches the AwardsScreen grant note, so the rule reads the same in both places. */
  grantNote: {
    fontFamily: fonts.barlowRegular,
    fontSize: 12,
    lineHeight: 18,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 6,
  },
  credentialBox: {
    borderWidth: 1,
    borderColor: 'rgba(55,224,95,.5)',
    borderRadius: 8,
    padding: 18,
    gap: 6,
    marginTop: 6,
  },
  credentialLabel: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 12,
    letterSpacing: 2,
    color: colors.green,
    textAlign: 'center',
  },
  credentialDate: { fontFamily: fonts.mono, fontSize: 13, color: colors.textSecondary, textAlign: 'center' },
  certRow: { marginTop: 16, alignSelf: 'stretch' },
  certNote: {
    marginTop: 10,
    fontFamily: fonts.barlowRegular,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.textMuted,
    textAlign: 'center',
  },
  credentialBody: {
    fontFamily: fonts.barlowRegular,
    fontSize: 14,
    lineHeight: 22,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  muted: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 22, color: colors.textSub, textAlign: 'center' },
});
