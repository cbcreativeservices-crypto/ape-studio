/**
 * Sound Systems Lab — the home hub (owner brief 2026-09-25).
 *
 * Five modes as cards, and beneath them the WHAT-IS-LEFT summary the owner
 * asked every lab to end with (2026-09-20): what is outstanding for credit,
 * with a link straight to it — never a congratulation for work not done.
 * Navigation is always free; credit is still earned, not given.
 *
 * Reads each mode's PagedLab progress (ape:<labId>:v1), the lab's own
 * progress store (faults, capstones, exercises) and the LEARN check's unit
 * in labCompletion. The page arrays are NOT imported here — the counts come
 * from units.ts — so the hub stays light.
 */
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { SoundOnReminder } from '../../../features/lab/SoundOnReminder';
import { BACK_HIT_SLOP } from '../../../components/backHitSlop';
import { AccuracyNote } from '../../../components/AccuracyNote';
import { HelpKey } from '../../../components/HelpKey';
import { BACK_GLYPH_MAX_SCALE, colors, fonts } from '../../../theme/tokens';
import { readingColumn } from '../../../theme/readingColumn';
import { confirmDialog } from '../../../lib/confirm';
import { isPagedProgressUnreadable, loadPagedProgress, savePagedProgress } from '../../../features/lab/pagedProgress';
import { useLabClearedUnits, useLabCompletionUnreadable } from '../../../features/lab/labCompletion';
import { ProgressLoadingNote, ProgressUnreadableNote } from '../kit/ProgressUnreadableNote';
import { UNDERSTANDING_UNIT } from '../../../features/lab/understanding';
import { SS_OPERATE_EXERCISES, SS_ROUTE_EXERCISES, soundSystemsLabComplete } from '../../../features/soundsystems/labComplete';
import { reportTrainingComplete } from '../../../features/lab/trainingSignal';
import { trainingKeyFor } from '../../../features/lab/trainingLabKeys';
import { useSoundSystemsProgress, useSoundSystemsProgressUnreadable } from '../../../features/soundsystems/progress';
import { CAPSTONES } from '../../../features/soundsystems/capstones';
import { FAULTS } from '../../../features/soundsystems/faults';
import { SS_LEARN_ID, SS_MODES, SS_PAGE_COUNTS, type SsModeId } from './units';
import { GearGlyph, type GlyphKind } from './art/gearArt';
import { clearPageMemory } from './pageMemory';
import { useLabEndGuest } from '../kit/LabEndScreen';
import { accountWhy } from '../kit/labEnd';
import { useGuestWording } from '../../../features/commercial/useTier';
import { useLabPreview } from '../../../features/lab/labPreviewStore';
import { sessionCarryOpen } from '../../../features/lab/sessionCarry';
import { safeGoBack } from '../../../lib/safeGoBack';
// Screen Guide (owner 2026-10-31): the header ⓘ + "this screen, explained".
import { ScreenGuideHintAnchor, ScreenGuideHost, ScreenGuideKey } from '../../../features/lab/screenGuide';
import { SS_HUB_GUIDE } from './soundsystemsScreenGuides';
import { leftWord, SS_CHAIN, SS_START_LINE } from './fixHelpers';

const MODE_GLYPH: Record<SsModeId, GlyphKind> = {
  learn: 'console',
  build: 'passiveSpeaker',
  route: 'stagebox',
  operate: 'amp',
  troubleshoot: 'vocalMic',
};

const ROUTE_EXERCISES = SS_ROUTE_EXERCISES;
const OPERATE_EXERCISES = SS_OPERATE_EXERCISES;

type Row = { id: SsModeId; label: string; done: number; total: number; hint: string };

export function SoundSystemsLabScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const progress = useSoundSystemsProgress();
  const guest = useLabEndGuest();
  // WORDING only (tier sweep 2026-10-03): `guest` above still decides that
  // nothing is saved; "You are not signed in" needs a KNOWN guest. A
  // signed-in learner whose membership read failed hears the honest state.
  const wording = useGuestWording();
  const inPreview = useLabPreview().active;
  const learnUnits = useLabClearedUnits(SS_LEARN_ID);
  const [pages, setPages] = useState<Record<SsModeId, number>>({ learn: 0, build: 0, route: 0, operate: 0, troubleshoot: 0 });
  // THREE FACES (owner 2026-10-03, "do 2"; D51): before the mode pages are
  // read the counts are not "0 of N" but a quiet line; when ANY of this hub's
  // records could not be read (a mode's pages, the faults / capstones /
  // exercises record, the banked check) the shared note stands where the
  // counts and WHAT IS LEFT would be — never "not started". Every mode stays
  // open to practise.
  const [pagesRead, setPagesRead] = useState<'pending' | 'ok' | 'failed'>('pending');
  const recordUnreadable = useSoundSystemsProgressUnreadable();
  const creditUnreadable = useLabCompletionUnreadable();
  const unreadable = pagesRead === 'failed' || recordUnreadable || creditUnreadable;
  const known = pagesRead === 'ok' && !unreadable;

  const refresh = useCallback(() => {
    let alive = true;
    void Promise.all(SS_MODES.map((m) => loadPagedProgress(m.labId))).then((all) => {
      if (!alive) return;
      const next = { learn: 0, build: 0, route: 0, operate: 0, troubleshoot: 0 } as Record<SsModeId, number>;
      SS_MODES.forEach((m, i) => {
        // Count only the mode's own pages — the appended check page is not one of them.
        next[m.id] = all[i].completed.filter((p) => p < SS_PAGE_COUNTS[m.id]).length;
      });
      setPages(next);
      setPagesRead(SS_MODES.some((m) => isPagedProgressUnreadable(m.labId)) ? 'failed' : 'ok');
    });
    return () => {
      alive = false;
    };
  }, []);
  useFocusEffect(useCallback(() => refresh(), [refresh]));
  useEffect(() => refresh(), [refresh]);

  const checkPassed = learnUnits.has(UNDERSTANDING_UNIT);
  const rows: Row[] = [
    { id: 'learn', label: 'LEARN · chapter pages', done: pages.learn, total: SS_PAGE_COUNTS.learn, hint: 'Each page marks itself done when its goals are met.' },
    { id: 'build', label: 'BUILD · capstones passed', done: progress.capstones.length, total: CAPSTONES.length, hint: 'A capstone passes when every requirement on its checklist is met.' },
    { id: 'route', label: 'ROUTE · exercises', done: progress.route.length, total: ROUTE_EXERCISES, hint: 'Each console exercise completes when its goals are met.' },
    { id: 'operate', label: 'OPERATE · exercises', done: progress.operate.length, total: OPERATE_EXERCISES, hint: 'Power-up, line check, gain, soundcheck, shutdown.' },
    { id: 'troubleshoot', label: 'TROUBLESHOOT · faults solved', done: progress.faults.length, total: FAULTS.length, hint: `${progress.forward.length} solved with a source-forward walk.` },
  ];
  const outstanding = rows.filter((r) => r.done < r.total);
  // The shared rule (features/soundsystems/labComplete.ts) — the same one the
  // certificate credit uses, so the panel and the credit never disagree.
  const allDone = soundSystemsLabComplete(pages.learn, progress, checkPassed);
  // CERTIFICATE CREDIT (owner 2026-10-13): the whole lab, once complete and
  // the records were actually read (never from a stand-in copy).
  useEffect(() => {
    if (known && allDone) reportTrainingComplete(trainingKeyFor('SoundSystemsLab'));
  }, [known, allDone]);

  const go = (route: string) => navigation.navigate(route as never);

  // A PRACTICE reset, never a credit wipe — the owner's answer to exactly
  // this button (2026-09-29: "resets start a fresh practice run; they never
  // wipe banked credit"; bug hunt 2026-09-30 day). It used to delete every
  // page, capstone, exercise and solved fault — the rows WHAT IS LEFT counts
  // toward credit. Now every mode's working state is dropped and each mode
  // reopens at its first page; everything completed stays completed.
  const reset = () => {
    confirmDialog(
      'Start a fresh practice run?',
      'Every mode starts again from its first page. Pages, capstones, exercises and faults you have completed stay credited.',
      'Start over',
      () => {
        clearPageMemory(SS_MODES.map((m) => m.labId));
        void Promise.all(
          SS_MODES.map((m) =>
            loadPagedProgress(m.labId).then((p) => (p.lastPage === 0 ? undefined : savePagedProgress(m.labId, { ...p, lastPage: 0 }))),
          ),
        ).then(refresh);
      },
    );
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      {/* Screen Guide host (no Rack Unit here, so no regions). */}
      <ScreenGuideHost regions={false}>
      <ScreenGuideHintAnchor>
      <View style={styles.header}>
        <Pressable onPress={() => safeGoBack(navigation)} hitSlop={BACK_HIT_SLOP} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.back} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>‹</Text>
        </Pressable>
        <View style={{ flexShrink: 1, flexGrow: 1 }}>
          <Text style={styles.title}>SOUND SYSTEMS LAB</Text>
          <Text style={styles.subtitle}>Live sound reinforcement — from an empty venue to a tuned, working system</Text>
        </View>
        <HelpKey search="lab" />
        <AccuracyNote compact />
        <ScreenGuideKey title="SOUND SYSTEMS LAB" guide={SS_HUB_GUIDE} />
      </View>
      </ScreenGuideHintAnchor>
      <ScrollView contentContainerStyle={[styles.scroll, readingColumn, { paddingBottom: insets.bottom + 28 }]}>
        {/* SS-04 (owner 2026-11-15: "build waves 1 thru 3", D62 adoption plan):
            the whole chain in one line and "start with LEARN" on the page
            itself (they were only in the intro popup). It replaces the lead
            paragraph, which listed skills rather than the one idea. */}
        <View style={styles.chainCard} accessible accessibilityLabel={`The signal chain: ${SS_CHAIN.join(', then ')}. ${SS_START_LINE}`}>
          <Text style={styles.chain}>{SS_CHAIN.join(' → ')}</Text>
          <Text style={styles.lead}>{SS_START_LINE}</Text>
        </View>

        {unreadable ? <ProgressUnreadableNote /> : pagesRead === 'pending' ? <ProgressLoadingNote /> : null}
        {SS_MODES.map((m) => {
          const row = rows.find((r) => r.id === m.id)!;
          return (
            <Pressable key={m.id} onPress={() => go(m.route)} style={styles.card} accessibilityRole="button" accessibilityLabel={`${m.name} mode. ${m.blurb}${known ? ` ${row.done} complete.` : ''}`}>
              <View style={styles.cardGlyph}>
                <GearGlyph kind={MODE_GLYPH[m.id]} size={54} />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <View style={styles.cardHead}>
                  <Text style={styles.cardTitle}>{m.title}</Text>
                  <Text style={[styles.cardCount, known && row.done >= row.total && { color: colors.green }]}>
                    {known ? leftWord(row.done, row.total, '✓ DONE') : '—'}
                  </Text>
                </View>
                <Text style={styles.cardBlurb}>{m.blurb}</Text>
                <View style={styles.bar}>
                  <View style={[styles.barFill, { width: known ? `${Math.round((row.done / row.total) * 100)}%` : '0%' }]} />
                </View>
              </View>
              <Text style={styles.cardGo}>›</Text>
            </Pressable>
          );
        })}

        {/* WHAT IS LEFT — the lab's honest closing screen, always visible here. */}
        {/* Unreadable: the note above stands for it — what is left cannot be
            told from a record that could not be read; the modes stay open. */}
        {unreadable ? null : (
        <View style={[styles.left, allDone && styles.leftDone]}>
          <Text style={styles.leftTitle}>{allDone ? 'SOUND SYSTEMS LAB — COMPLETE' : 'WHAT IS LEFT'}</Text>
          {allDone ? (
            <Text style={styles.leftLead}>
              You finished every chapter, capstone and exercise, solved every fault, and passed the understanding check. You have designed, wired, routed, operated and troubleshot a live sound reinforcement system in this lab.
            </Text>
          ) : (
            <>
              <Text style={styles.leftLead}>
                {/* HOUSE GUEST RULE (bug hunt 2026-09-30 pass 2): a signed-out
                    guest's modes write nothing (setSoundSystemsSaveBlocked), so
                    "everything you have done is saved" was false for them —
                    kit/labEnd's guest wording instead. A guest who signs in
                    before closing the app keeps the session's work (owner
                    ruling 2026-10-01); a members-only preview earns nothing. */}
                {guest
                  ? inPreview
                    ? 'This is a members-only preview, so nothing here is saved or credited. Move through the lab in any order — this list shows what is left to do for the lab’s credit.'
                    : !wording.guest
                      ? `${accountWhy(wording.account ?? 'checking')} Move through the lab in any order — this list shows what is left to do for the lab’s credit.`
                      : sessionCarryOpen() ? 'You are not signed in, so nothing here is saved yet — sign in before you close the app to keep your progress. Move through the lab in any order — this list shows what is left to do for the lab’s credit.' : 'You are not signed in, so nothing here is saved. Move through the lab in any order — this list shows what is left to do for the lab’s credit.'
                  : wording.account // tier not read yet (final round C): never "saved" before it is known
                    ? `${accountWhy(wording.account)} Move through the lab in any order — this list shows what is left to do for the lab’s credit.`
                    : 'Everything you have done is saved. Move through the lab in any order — this list shows what is left to do for the lab’s credit, and each row opens where you left off.'}
              </Text>
              {outstanding.map((r) => (
                <Pressable key={r.id} onPress={() => go(SS_MODES.find((m) => m.id === r.id)!.route)} style={styles.leftRow} accessibilityRole="button" accessibilityLabel={`${r.label}: ${r.done} done. ${r.hint}`}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.leftLabel}>{r.label}</Text>
                    <Text style={styles.leftHint}>{r.hint}</Text>
                  </View>
                  <Text style={styles.leftCount}>
                    {leftWord(r.done, r.total, '✓ DONE')}
                  </Text>
                  <Text style={styles.cardGo}>›</Text>
                </Pressable>
              ))}
              <Pressable onPress={() => go('SoundSystemsLearn')} style={[styles.leftRow, checkPassed && styles.leftRowDone]} accessibilityRole="button" accessibilityLabel={`Understanding check: ${checkPassed ? 'passed' : 'not yet passed'}`}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.leftLabel}>UNDERSTANDING CHECK · the last page of LEARN</Text>
                  <Text style={styles.leftHint}>{checkPassed ? 'Passed. Finish the rest of this list to earn the lab’s credit.' : 'Answer every question correctly; you can retry as often as you need. The lab is complete when this check and the rest of this list are done.'}</Text>
                </View>
                <Text style={[styles.leftCount, checkPassed && { color: colors.green }]}>{checkPassed ? '✓' : '—'}</Text>
                <Text style={styles.cardGo}>›</Text>
              </Pressable>
            </>
          )}
        </View>
        )}

        <Pressable onPress={reset} style={styles.resetRow} accessibilityRole="button" accessibilityLabel="Start a fresh practice run in every mode">
          <Text style={styles.resetText}>START OVER (PRACTICE)</Text>
        </Pressable>
      </ScrollView>
      </ScreenGuideHost>
      <SoundOnReminder introKey="soundReminderSystems" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingBottom: 8 },
  back: { fontFamily: fonts.oswaldSemiBold, fontSize: 30, color: colors.textSub, marginTop: -4, paddingRight: 2 },
  title: { fontFamily: fonts.oswaldSemiBold, fontSize: 17, letterSpacing: 1.4, color: colors.textPrimary },
  subtitle: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: colors.textSub, marginTop: 1 },
  scroll: { padding: 16, paddingTop: 10, gap: 12 },
  lead: { color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 15, lineHeight: 22 },
  chainCard: { borderRadius: 12, borderWidth: 1, borderColor: colors.hairline, backgroundColor: '#101013', padding: 12, gap: 6 },
  chain: { color: colors.cyanBright, fontFamily: fonts.oswaldMedium, fontSize: 12.5, letterSpacing: 0.8, lineHeight: 19 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, borderWidth: 1, borderColor: '#232329', borderTopColor: '#34343c', backgroundColor: '#101014', padding: 10, minHeight: 84 },
  cardGlyph: { width: 60, alignItems: 'center' },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  cardTitle: { color: colors.amber, fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.6 },
  cardCount: { color: colors.textMuted, fontFamily: fonts.mono, fontSize: 12 },
  cardBlurb: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
  bar: { height: 4, borderRadius: 2, backgroundColor: '#050609', overflow: 'hidden', marginTop: 3 },
  barFill: { height: '100%', backgroundColor: colors.green, borderRadius: 2 },
  cardGo: { color: colors.amber, fontFamily: fonts.oswaldSemiBold, fontSize: 20 },
  left: { borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,198,77,.4)', backgroundColor: 'rgba(255,198,77,.05)', padding: 12, gap: 8, marginTop: 4 },
  leftDone: { borderColor: colors.green, backgroundColor: '#0f2416' },
  leftTitle: { color: colors.amberLabel, fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.8 },
  leftLead: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19 },
  leftRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, borderTopWidth: 1, borderTopColor: colors.hairlineDim, paddingTop: 8 },
  leftRowDone: { opacity: 0.75 },
  leftLabel: { color: colors.textPrimary, fontFamily: fonts.oswaldMedium, fontSize: 11.5, letterSpacing: 0.8 },
  leftHint: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 16 },
  leftCount: { color: colors.amber, fontFamily: fonts.mono, fontSize: 13 },
  resetRow: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  resetText: { color: colors.textMuted, fontFamily: fonts.oswaldMedium, fontSize: 11, letterSpacing: 1.2 },
});
