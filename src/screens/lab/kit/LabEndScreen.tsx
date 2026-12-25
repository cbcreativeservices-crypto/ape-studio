/**
 * LabEndScreen — the shared "what's left" END SCREEN every lab finishes on
 * (owner 2026-09-29).
 *
 *   Owner hard rule: "Labs NEVER block navigation; every lab ends with a
 *   'what's left' screen."
 *   Owner rule 2026-09-29: "always keep credit and progress for users, but
 *   always allow them to review and redo labs for practice (without losing any
 *   previous credit)."
 *
 * Before this, a dozen labs ended on a dead end: PagedLab's FINISH just went
 * back, the module hosts greyed NEXT out on the last module, Foundations and
 * Mic Selection's DONE ✓ just went back, and the section-chip labs had no end
 * at all. Each now opens THIS, in flow (the host swaps it in for its body — no
 * route, no bottom sheet), modelled on the three good examples: the Cable
 * Fundamentals final step (what's-left list with jump links), the Cable
 * Install completion (banked vs this run; REPEAT never removes credit) and
 * the Sound Systems hub.
 *
 * What it draws (the words come from labEnd.ts, which is unit-tested):
 *   • LAB COMPLETE when everything is banked, otherwise WHAT'S LEFT;
 *   • every unit still to do, by name, each a jump link straight to it;
 *   • the banked units collapsed under "✓ n CREDITED" (tap to review any) —
 *     what is done, never "n of N" (owner rule D117; D41 K1 2026-11-01);
 *   • PRACTISE AGAIN (from the start — never clears anything) and DONE, both
 *     always enabled.
 *   • a CHECK row whose check is drawn on this screen (`shownHereId`, the
 *     host's `extra`) moves the screen to it instead of leaving (D41 K6).
 *   • ADDITIVE (lab fix round 2026-11-14, S2; report section 3 row 5): a
 *     state-aware WHERE TO START card (labEnd.whereToStart); the lab's RECAP
 *     (WHAT YOU LEARNED on top once complete, WHAT THIS LAB COVERS under the
 *     rows before that) and a NEXT-LAB card, both from
 *     features/lab/labEndContent by `labId` or from props; the rule many
 *     rows share said ONCE (`howItCounts`, quick win 17). Row labels wrap.
 *
 * Nothing here auto-appears (Low-Light Production Mode): it only ever renders
 * because the learner pressed FINISH / DONE / the WHAT'S LEFT chip, and it has
 * no timers or entrance animation. Text ≥ 9 pt at 390 wide (smallest is 10).
 */
import { useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../../../theme/tokens';
import { readingColumn } from '../../../theme/readingColumn';
import { GlassButton } from '../../../components/GlassButton';
import { isGuestTier } from '../../../features/commercial/tier';
import { useGuestWording, useTier } from '../../../features/commercial/useTier';
import { useLabPreview } from '../../../features/lab/labPreviewStore';
import { sessionCarryOpen } from '../../../features/lab/sessionCarry';
import { endLead, endNote, endTitle, howItCountsHeading, nextHeading, recapHeading, whatsLeft, whereToStart, type LabEndRow, type LabEndUnit } from './labEnd';
import { labEndContentFor, type LabEndNext } from '../../../features/lab/labEndContent';
import { runSoon } from '../../../lib/afterInteractions';
import { LabNextButton, claimLabLeave, useLabNoun } from './LabNavBar';
import { ProgressUnreadableNote } from './ProgressUnreadableNote';
import { DiscussLabLink } from '../../directory/forum/DiscussLabLink';

export type { LabEndUnit } from './labEnd';

/**
 * Should the end screen talk as if nothing is saved? A signed-out guest (house
 * guest rule, owner 2026-08-12) or a members-only preview (PREVIEW EARNS
 * NOTHING, 2026-09-01). The tier is a TRI-STATE (features/commercial/tier,
 * closer A5 of the 2026-10-02 pattern catalog): the entitlement provider
 * boots at 'anonymous', and `isGuestTier` is false while the answer is still
 * unknown, so a signed-in learner is never told otherwise.
 */
export function useLabEndGuest(): boolean {
  return isGuestTier(useTier());
}

export function LabEndScreen({
  labTitle,
  units,
  cleared,
  mode,
  noun: nounProp,
  onJump,
  onPracticeAgain,
  onDone,
  doneLabel = 'DONE · BACK TO LABS',
  guest,
  bottomInset,
  extra,
  completeTitle,
  unreadable,
  shownHereId,
  startOver,
  labId,
  recap: recapProp,
  next: nextProp,
  howItCounts,
  beforeLeave,
}: {
  labTitle: string;
  /** Every unit of the lab, in lab order (checks last). */
  units: readonly LabEndUnit[];
  /** Unit ids already banked (credit) or done (progress). Never mutated. */
  cleared: ReadonlySet<string>;
  /** 'credit' = a certificate-credit lab (rows read CREDITED);
   *  'progress' = a lab that only remembers progress on this device (DONE). */
  mode: 'credit' | 'progress';
  /** What one unit is called in the lead line: module / page / section / step. */
  noun?: string;
  /** Jump straight to a unit (the host leaves the end screen and opens it). */
  onJump: (id: string) => void;
  /** Start the lab again from the first unit — must NOT clear any credit. */
  onPracticeAgain: () => void;
  /** Leave the lab. Always enabled. */
  onDone: () => void;
  doneLabel?: string;
  /** Override the guest reading (tests / hosts that already know). */
  guest?: boolean;
  /** Extra bottom padding when the host has no footer below this. */
  bottomInset?: boolean;
  /** ADDITIVE (Start Here, 2026-09-29): host content under the lead line and
   *  above the what's-left list — the beginner lab's "choose what's next". */
  extra?: ReactNode;
  /** ADDITIVE: the title when nothing is left, for a host that is not a
   *  "lab" to its learner (Start Here reads YOU'RE READY). */
  completeTitle?: string;
  /** The lab's saved progress could NOT BE READ (owner 2026-10-03, "do 2"):
   *  `cleared` is a stand-in, not the learner's record. The shared note
   *  replaces the lead line and the title never claims what is left or done;
   *  every unit is still listed and opens (labs never block navigation). */
  unreadable?: boolean;
  /** ADDITIVE (D41 K6, 2026-11-01): the id of the row whose content is drawn
   *  ON THIS SCREEN as `extra` (Mic Selection, Tube, Amp, a PagedLab credit
   *  check: the understanding check block). Its row moves the screen up to
   *  that block instead of calling onJump — before, it showed › and "Opens
   *  it." and did nothing. */
  shownHereId?: string;
  /** ADDITIVE (D41 K2, 2026-11-01): the lab's CONTENTS has START OVER
   *  (PRACTICE), which clears its ticks — the closing note says so, so
   *  "practicing never clears" is never told where it would be false. */
  startOver?: boolean;
  /** ADDITIVE (lab fix round 2026-11-14, S2): the lab's id in
   *  features/lab/labEndContent — its RECAP and NEXT-LAB lines are read from
   *  there. No entry = nothing extra drawn. */
  labId?: string;
  /** ADDITIVE (2026-11-14): recap lines; win over the labEndContent entry. */
  recap?: readonly string[];
  /** ADDITIVE (2026-11-14): the next-lab card; wins over the entry. */
  next?: LabEndNext;
  /** ADDITIVE (2026-11-14, quick win 17): the rule many rows share, printed
   *  ONCE above the list (never repeated under every row). */
  howItCounts?: string;
  /** ADDITIVE (2026-11-14): run before the NEXT-LAB card leaves (a host in
   *  a Modal layer closes it first — never two screens at once). */
  beforeLeave?: () => void;
}) {
  const insets = useSafeAreaInsets();
  // The lab's ONE unit noun (owner decision 3, 2026-11-14): a host's own
  // `noun` prop wins (LabCheckEnd's "check", ReviewLabEnd's "step");
  // otherwise the noun the lab gave its LabNounProvider (default 'module').
  const labNoun = useLabNoun();
  const noun = nounProp ?? labNoun;
  // WORDING, not behaviour (tier sweep 2026-10-03): "You are not signed in"
  // is said to a KNOWN guest only. A signed-in learner whose membership read
  // failed reads 'guest' on the resolved-based tier — the lab still holds /
  // blocks for them (useLabEndGuest, unchanged) but the end screen tells them
  // the truth: checking, or "couldn't confirm", never "not signed in".
  const wording = useGuestWording();
  const isGuest = guest ?? wording.guest;
  const account = guest === undefined ? wording.account : undefined;
  // A members-only preview is told it earns nothing; a signed-out guest that
  // signing in before closing the app keeps the work (owner 2026-10-01).
  const inPreview = useLabPreview().active;
  const navigation = useNavigation();
  const content = labEndContentFor(labId);
  const recap = recapProp ?? content.recap;
  const next = nextProp ?? content.next;
  const w = whatsLeft(units, cleared);
  // State-aware WHERE TO START (2026-11-14): never shown over an unreadable record.
  const start = whereToStart(w, { noun, unreadable, hasNext: !!next });
  const title = unreadable ? 'YOUR PROGRESS' : w.complete && completeTitle ? completeTitle : endTitle(w);
  const [showCredited, setShowCredited] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  // Where the host's `extra` (the check block, for `shownHereId`) sits in the scroll.
  const extraY = useRef(0);
  const toShownHere = () => scrollRef.current?.scrollTo({ y: Math.max(0, extraY.current - 8), animated: false });
  // ONE exit (bug pass 2026-09-30): a double tap on DONE ran the host's
  // goBack() twice and popped a second screen (Amp, Tuning, Mic Selection,
  // Tube, Mic Principles, Speaker Coverage, every PagedLab).
  // A time window, not a one-way latch, so a host whose DONE does not leave
  // (it just changes page) still works on the next deliberate tap.
  // The window is SHARED with the header ‹ (claimLabLeave, night pass 2
  // 2026-10-01): ‹ + DONE together popped two screens.
  const done = () => {
    if (!claimLabLeave()) return;
    onDone();
  };
  // The NEXT-LAB card leaves this lab for another (the same shared one-exit
  // window as DONE and the header ‹), off this tap, after the host's layer
  // (if any) has started to close.
  // `pop: true` (toddler P2 2026-12-02): when that lab is already lower in
  // the stack (Course end → Sound Playground, opened from the Playground),
  // go BACK to it instead of pushing a second copy; otherwise push as before.
  const openNext = () => {
    if (!next || !claimLabLeave()) return;
    beforeLeave?.();
    runSoon(() =>
      (navigation as unknown as { navigate: (route: string, params?: undefined, opts?: { pop: boolean }) => void }).navigate(
        next.route,
        undefined,
        { pop: true },
      ),
    );
  };
  const jumpTo = (id: string) => (shownHereId !== undefined && id === shownHereId && extra != null ? toShownHere() : onJump(id));
  const recapBlock =
    recap && recap.length > 0 ? (
      <View style={styles.recap} accessibilityRole="summary">
        <Text style={styles.sectionHead}>{recapHeading(w)}</Text>
        {recap.map((line) => (
          <View key={line} style={styles.recapRow}>
            <Text style={styles.recapDot}>•</Text>
            <Text style={styles.recapText}>{line}</Text>
          </View>
        ))}
      </View>
    ) : null;
  const startBody = start ? (
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={styles.sectionHead}>WHERE TO START</Text>
      <Text style={styles.startText}>{start.text}</Text>
    </View>
  ) : null;
  // A guest banks nothing to an account, so their rows never read CREDITED.
  const tag = mode === 'credit' && !isGuest ? 'CREDITED' : 'DONE';

  const row = (r: LabEndRow, dim: boolean) => {
    const here = shownHereId !== undefined && r.id === shownHereId && extra != null;
    return (
      <Pressable
        key={r.id}
        onPress={() => (here ? toShownHere() : onJump(r.id))}
        style={[styles.row, dim && styles.rowDim]}
        accessibilityRole="button"
        accessibilityLabel={`${r.kind === 'check' ? '' : `${noun} ${r.num}, `}${r.label}${r.optional ? ', optional' : ''}${r.credited ? `, ${tag.toLowerCase()}` : ''}. ${r.detail ?? ''} ${here ? 'It is on this screen, above.' : 'Opens it.'}`}
      >
        <Text style={[styles.rowNum, r.kind === 'check' && styles.rowNumCheck]}>
          {r.kind === 'check' ? 'CHECK' : String(r.num).padStart(2, '0')}
        </Text>
        <View style={{ flex: 1, gap: 2 }}>
          {/* Wraps, never cut (G1 Amplitude: its one step was cut at 390). */}
          <Text style={styles.rowLabel}>{r.label}</Text>
          {r.detail ? <Text style={styles.rowDetail}>{r.detail}</Text> : null}
        </View>
        {r.credited ? <Text style={styles.rowTag}>✓ {tag}</Text> : null}
        <Text style={styles.rowGo}>›</Text>
      </Pressable>
    );
  };

  return (
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1 }}
      contentContainerStyle={[styles.scroll, readingColumn, bottomInset && { paddingBottom: insets.bottom + 28 }]}
    >
      <Text style={styles.kicker}>{labTitle.toUpperCase()}</Text>
      <Text style={[styles.title, w.complete && !unreadable && { color: colors.green }]} accessibilityRole="header">
        {title}
      </Text>
      {/* The recap opens the screen once the lab is done (WHAT YOU LEARNED);
          before that it follows the rows (WHAT THIS LAB COVERS). */}
      {w.complete && !unreadable ? recapBlock : null}
      {unreadable ? (
        <ProgressUnreadableNote />
      ) : (
        <Text style={styles.lead}>{endLead(w, { mode, noun, guest: isGuest, preview: inPreview, carry: sessionCarryOpen(), account })}</Text>
      )}
      {start && start.jumpId !== undefined ? (
        <Pressable
          onPress={() => jumpTo(start.jumpId!)}
          style={styles.start}
          accessibilityRole="button"
          accessibilityLabel={`Where to start. ${start.text}`}
        >
          {startBody}
          <Text style={styles.rowGo}>›</Text>
        </Pressable>
      ) : start ? (
        <View style={styles.start} accessibilityLabel={`Where to start. ${start.text}`}>
          {startBody}
        </View>
      ) : null}
      {shownHereId !== undefined && extra != null ? (
        <View collapsable={false} onLayout={(e) => { extraY.current = e.nativeEvent.layout.y; }}>
          {extra}
        </View>
      ) : (
        extra
      )}

      {/* The rule many rows share, ONCE (quick win 17, 2026-11-14). */}
      {howItCounts && w.left.length > 0 ? (
        <View style={styles.howItCounts}>
          <Text style={styles.sectionHead}>{howItCountsHeading(noun)}</Text>
          <Text style={styles.howItCountsText}>{howItCounts}</Text>
        </View>
      ) : null}

      {w.left.length > 0 ? (
        <View style={styles.list} accessibilityLabel={unreadable ? `${w.left.length} to open` : `${w.left.length} still to do`}>
          {w.left.map((r) => row(r, false))}
        </View>
      ) : null}

      {/* ADDITIVE (2026-10-18): OPTIONAL paths still open — never counted,
          never holding LAB COMPLETE (no lab without optional units shows this) */}
      {w.optionalLeft.length > 0 ? (
        <>
          <Text style={styles.optionalHead}>{`OPTIONAL PATHS · ${w.optionalLeft.length} NOT DONE — not needed to complete the lab`}</Text>
          <View style={styles.list}>{w.optionalLeft.map((r) => row(r, false))}</View>
        </>
      ) : null}

      {w.credited.length > 0 ? (
        <>
          <Pressable
            onPress={() => setShowCredited((v) => !v)}
            style={styles.creditedHead}
            accessibilityRole="button"
            accessibilityState={{ expanded: showCredited }}
            aria-expanded={showCredited}
            accessibilityLabel={`${w.credited.length} ${tag.toLowerCase()}. ${showCredited ? 'Hide them' : 'Show them to review'}`}
          >
            {/* What is done, never "n OF N" (owner rule D117; D41 K1). */}
            <Text style={styles.creditedText}>
              ✓ {w.credited.length} {tag}
            </Text>
            <Text style={styles.creditedToggle}>{showCredited ? 'HIDE ▴' : 'REVIEW ▾'}</Text>
          </Pressable>
          {showCredited ? <View style={styles.list}>{w.credited.map((r) => row(r, true))}</View> : null}
        </>
      ) : null}

      {!w.complete || unreadable ? recapBlock : null}

      {next ? (
        <Pressable
          onPress={openNext}
          style={styles.next}
          accessibilityRole="button"
          accessibilityLabel={`${nextHeading(w)}: ${next.title}${next.why ? `, ${next.why}` : ''}. Leaves this lab and opens the next one.`}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.sectionHead}>{nextHeading(w)}</Text>
            <Text style={styles.nextTitle}>{next.title}</Text>
            {next.why ? <Text style={styles.rowDetail}>{next.why}</Text> : null}
          </View>
          <Text style={styles.rowGo}>›</Text>
        </Pressable>
      ) : null}

      <View style={styles.actions}>
        <GlassButton label="PRACTICE AGAIN FROM THE START" tint="gold" height={46} fontSize={12.5} onPress={onPracticeAgain} />
        <GlassButton label={doneLabel} tint="green" height={46} fontSize={12.5} onPress={done} />
      </View>
      <DiscussLabLink labTitle={labTitle} />
      <Text style={styles.note}>
        {isGuest
          ? 'You can practice again, review or leave at any time.'
          : endNote(mode, !!startOver, noun)}
      </Text>
    </ScrollView>
  );
}

/**
 * The in-flow way to the end screen for labs whose sections are chips rather
 * than a NEXT sequence (Tube, Mic Principles, Speaker Coverage) and for a last
 * module whose own button is held (Amp's Module 8): a plain, always-enabled
 * FINISH link at the bottom of the last section (owner 2026-09-29).
 */
export function LabEndLink({ onPress, label = 'FINISH · SEE WHAT’S LEFT ›' }: { onPress: () => void; label?: string }) {
  // The shared in-flow NEXT / FINISH (kit/LabNavBar, 2026-09-30) — same look,
  // same 48 pt, same a11y label; this export stays for its current callers.
  return <LabNextButton onPress={onPress} label={label} />;
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingTop: 12, paddingBottom: 30, gap: 12 },
  kicker: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 11, letterSpacing: 1.6 },
  title: { color: colors.amber, fontFamily: fonts.oswaldSemiBold, fontSize: 24, letterSpacing: 1.6 },
  lead: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20 },
  list: { borderWidth: 1, borderColor: '#2a2a2e', borderRadius: 10, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingVertical: 9,
    paddingHorizontal: 12,
    backgroundColor: '#141416',
    borderTopWidth: 1,
    borderTopColor: '#1d1d21',
  },
  rowDim: { opacity: 0.7 },
  rowNum: { width: 40, color: colors.amber, fontFamily: fonts.mono, fontSize: 12, letterSpacing: 1 },
  rowNumCheck: { color: colors.cyanBright, fontSize: 10 },
  rowLabel: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 14, lineHeight: 18 },
  rowDetail: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 16 },
  rowTag: { color: colors.green, fontFamily: fonts.mono, fontSize: 10, letterSpacing: 1 },
  rowGo: { color: colors.amber, fontFamily: fonts.oswaldSemiBold, fontSize: 18 },
  sectionHead: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 11, letterSpacing: 1.4 },
  recap: { gap: 6, borderWidth: 1, borderColor: 'rgba(55,224,95,.3)', borderRadius: 10, backgroundColor: '#0f1d14', padding: 12 },
  recapRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  recapDot: { color: colors.green, fontFamily: fonts.barlowMedium, fontSize: 14, lineHeight: 20 },
  recapText: { flex: 1, color: colors.textPrimary, fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20 },
  start: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, borderWidth: 1, borderColor: 'rgba(255,180,0,.45)', borderRadius: 10, backgroundColor: '#1d1708', paddingVertical: 10, paddingHorizontal: 12 },
  startText: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 14, lineHeight: 19 },
  howItCounts: { gap: 3, paddingHorizontal: 2 },
  howItCountsText: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, borderWidth: 1, borderColor: '#2a2a2e', borderRadius: 10, backgroundColor: '#141416', paddingVertical: 10, paddingHorizontal: 12 },
  nextTitle: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 15, lineHeight: 20 },
  optionalHead: { color: colors.textSub, fontFamily: fonts.oswaldMedium, fontSize: 11, letterSpacing: 1.2, marginTop: 4 },
  creditedHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(55,224,95,.35)',
    backgroundColor: '#0f1d14',
  },
  creditedText: { color: colors.green, fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2 },
  creditedToggle: { color: colors.textSub, fontFamily: fonts.oswaldMedium, fontSize: 11, letterSpacing: 1.2 },
  actions: { gap: 8, marginTop: 6 },
  note: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 16, textAlign: 'center' },
});
