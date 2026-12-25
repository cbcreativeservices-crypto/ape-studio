/**
 * CalcResultsScreen — Saved Workflow Results (Phase 4, owner spec 2026-08-06).
 *
 * Reopens a completed run's stored summary WITHOUT recalculating anything —
 * every number shown is exactly what was saved (inputs with sources, results
 * with the step that produced them, warnings, notes). Share re-uses the same
 * formatted-text layout the runner shares.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { BACK_HIT_SLOP } from '../../../components/backHitSlop';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BACK_GLYPH_MAX_SCALE, colors, fonts } from '../../../theme/tokens';
import { AccuracyNote } from '../../../components/AccuracyNote';
import { confirmDialog, notify } from '../../../lib/confirm';
import type { RootStackParamList } from '../../../navigation/types';
import type { SavedRunSummary } from './workflowModel';
import { workflowListUnreadable, workflowStore } from './workflowStore';
import * as shareImage from './shareImage';
import { buildReportFromSummary, reportToText } from './calcReport';
import { ReportCard } from './ReportCard';
// Tablet (owner 2026-09-29): a page of rows/cards - capped at the card column
// and centred instead of stretching rows 990 pt wide. No-op on a phone.
import { cardColumn } from '../../../theme/readingColumn';
import { useLatchedPress } from '../../../lib/latch';
import { shareText as shareTextSheet } from '../../../lib/shareSheet';
import { safeGoBack } from '../../../lib/safeGoBack';
// Screen Guide (2026-10-31): the header ⓘ "this screen, explained". The ✓
// VERIFIED chip stays.
import { ScreenGuideHintAnchor, ScreenGuideHost, ScreenGuideKey } from '../../../features/lab/screenGuide';
import { CALC_SCREEN_GUIDES } from './calcScreenGuides';

type Nav = NativeStackNavigationProp<RootStackParamList>;

/** The shared formatted-text layout — now the professional report (owner spec
 *  2026-08-06). Kept as `summaryToText` so the runner's call site is unchanged. */
/** A saved run's date, or the house unknown glyph when the stored stamp will
 *  not parse (edge-case QA 2026-09-11) — both the visible date and the screen
 *  reader previously read the literal "Invalid Date". */
function fmtRunDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString();
}

export function summaryToText(s: SavedRunSummary): string {
  return reportToText(buildReportFromSummary(s));
}

export function CalcResultsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
  const [results, setResults] = useState<SavedRunSummary[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  // Only one card expands at a time, so one capture ref serves them all.
  const shareRef = useRef<View | null>(null);

  // One share sheet at a time (pattern P9, 2026-10-02): a double tap opened
  // a second sheet, iOS refused it ("another share request is being
  // processed"), captureAndShare answered false and the learner was told
  // image sharing isn't available on this device.
  const shareAsImage = useLatchedPress(async () => {
    const ok = await shareImage.captureAndShare(shareRef.current, 'Workflow results');
    if (!ok) {
      // notify, not Alert.alert: RN-web's Alert is a no-op (B-018/B-062).
      notify('Image sharing unavailable', 'Sharing as an image isn’t available on this device. Use SHARE AS TEXT instead.');
    }
  });

  // Only the NEWEST load may land (pattern P2; calc check B, 2026-10-03): the
  // mount load and each delete's reload overlap, and an older list landing
  // last put a result just deleted back on screen.
  const loadTicket = useRef(0);
  // The LOADING face (hunt 7, 2026-10-03 — the three list faces): until the
  // first read lands the list is the initial [], which said "Nothing saved
  // yet" over every saved result for as long as the read took.
  const [loaded, setLoaded] = useState(false);
  const reload = useCallback(() => {
    const ticket = ++loadTicket.current;
    void workflowStore.listResults().then((list) => {
      if (ticket === loadTicket.current) setResults(list);
      if (ticket === loadTicket.current) setLoaded(true);
    });
  }, []);
  useEffect(reload, [reload]);

  const remove = (r: SavedRunSummary) => {
    confirmDialog(
      'Delete result?',
      `The saved result for “${r.workflowName}” will be removed.`,
      'Delete',
      () =>
        void workflowStore.deleteResult(r.id).then((ok) => {
          if (!ok) return notify('Not deleted', 'The item could not be removed from this device. Nothing was changed — try again.');
          reload();
        }),
      { destructive: true },
    );
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      <ScreenGuideHost regions={false}>
      <ScreenGuideHintAnchor>
      <View style={styles.header}>
        <Pressable onPress={() => safeGoBack(navigation)} hitSlop={BACK_HIT_SLOP} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.back} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>‹</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>SAVED RESULTS</Text>
          <Text style={styles.subtitle}>Completed workflow runs — stored, never recalculated</Text>
        </View>
        <AccuracyNote compact variant="calc" />
        <ScreenGuideKey title="SAVED RESULTS" guide={CALC_SCREEN_GUIDES.results} />
      </View>
      </ScreenGuideHintAnchor>

      {/* A FlatList, not ScrollView + map (perf decisions 2026-10-04): the saved
          list has no upper bound, and only the cards on screen are built. The
          three faces — loading / unreadable / truly empty — are the list's
          empty face, word for word as before; newest-load-wins is unchanged
          (loadTicket above). */}
      <FlatList
        data={loaded ? results : []}
        keyExtractor={(r) => r.id}
        extraData={openId}
        contentContainerStyle={[styles.scroll, cardColumn, { paddingBottom: 34 + insets.bottom }]}
        ListEmptyComponent={!loaded ? (
          <Text style={styles.caption}>Loading saved results…</Text>
        ) : workflowListUnreadable(results) ? (
          // A failed READ is not an empty list (hunt 5, 2026-10-03): it said
          // "Nothing saved yet" over every saved result. Writes refuse on it.
          <Text style={styles.caption}>
            Your saved results could not be read from this device just now — they are not lost, and nothing will be written over them. Leave this screen and come back to try again.
          </Text>
        ) : (
          <Text style={styles.caption}>
            Nothing saved yet — finish a workflow run and tap SAVE RESULT on its report.
          </Text>
        )}
        renderItem={({ item: r }) => {
          const open = openId === r.id;
          return (
            <View style={styles.card}>
              <Pressable
                onPress={() => setOpenId(open ? null : r.id)}
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                aria-expanded={open}
                accessibilityLabel={`${r.workflowName}, ${fmtRunDate(r.completedAt)}`}
              >
                <View style={styles.cardHead}>
                  <Text style={styles.cardName}>{open ? '▾ ' : '▸ '}{r.workflowName}</Text>
                  <Text style={styles.cardDate}>{fmtRunDate(r.completedAt)}</Text>
                </View>
                {r.projectName ? <Text style={styles.caption}>Project: {r.projectName}</Text> : null}
              </Pressable>

              {open ? (
                <>
                  {/* Shared professional report card — captured for SHARE AS
                      IMAGE; every interactive control stays outside it. */}
                  <ReportCard ref={shareRef} report={buildReportFromSummary(r)} />
                  <View style={styles.actionRow}>
                    <ActionBtn label="SHARE AS TEXT" onPress={() => shareTextSheet({ message: summaryToText(r) }).catch(() => {})} />
                    {shareImage.isAvailable() ? <ActionBtn label="SHARE AS IMAGE" onPress={() => void shareAsImage()} /> : null}
                    <ActionBtn label="DELETE" destructive onPress={() => remove(r)} />
                  </View>
                </>
              ) : null}
            </View>
          );
        }}
      />
      </ScreenGuideHost>
    </View>
  );
}

function ActionBtn({ label, onPress, destructive }: { label: string; onPress: () => void; destructive?: boolean }) {
  return (
    <Pressable style={[styles.actionBtn, destructive && styles.actionBtnDanger]} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <Text style={[styles.actionText, destructive && styles.actionTextDanger]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingBottom: 8 },
  back: { fontFamily: fonts.oswaldSemiBold, fontSize: 30, color: colors.textSub, marginTop: -4, paddingRight: 2 },
  title: { fontFamily: fonts.oswaldSemiBold, fontSize: 16, letterSpacing: 1.2, color: colors.textPrimary },
  subtitle: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: colors.textSub, marginTop: 1 },
  scroll: { padding: 16, paddingBottom: 34, gap: 10 },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
  card: { borderRadius: 10, borderWidth: 1, borderColor: '#26262c', backgroundColor: '#131316', padding: 12, gap: 8 },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  cardName: { flex: 1, fontFamily: fonts.oswaldMedium, fontSize: 15, letterSpacing: 0.4, color: colors.textPrimary },
  cardDate: { fontFamily: fonts.mono, fontSize: 12, color: colors.textSub },
  sectionTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.4, color: colors.amber, marginTop: 4 },
  // Branded capture card — solid background so the PNG isn't transparent.
  shareCard: { backgroundColor: '#131316', gap: 8, paddingVertical: 4 },
  brandHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 2, color: colors.amber, textAlign: 'center' },
  brandSub: { fontFamily: fonts.barlowRegular, fontSize: 12, color: colors.textSub, textAlign: 'center', marginTop: -2 },
  sumRow: { flexDirection: 'row', gap: 10, borderRadius: 8, borderWidth: 1, borderColor: '#1f1f24', backgroundColor: '#101014', padding: 10 },
  sumLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.8, color: colors.textSecondary, width: 120 },
  sumValue: { fontFamily: fonts.mono, fontSize: 14, color: colors.textPrimary },
  sumResult: { fontFamily: fonts.oswaldMedium, fontSize: 16, color: colors.amber },
  srcLabel: { fontFamily: fonts.barlowRegular, fontSize: 12, color: '#7fa8ff' },
  sumWarn: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 18, color: colors.amber },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  actionBtn: { borderRadius: 8, borderWidth: 1, borderColor: '#3a3a3a', backgroundColor: '#161616', paddingHorizontal: 12, paddingVertical: 9 },
  actionBtnDanger: { borderColor: 'rgba(255,75,58,.5)', backgroundColor: '#1c0f0d' },
  actionText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11.5, letterSpacing: 1, color: colors.textSecondary },
  actionTextDanger: { color: '#ff8d7a' },
});
