/**
 * HelpScreen — the Help hub (Pillar C, plan §4). The operator's manual for the
 * app: a searchable FAQ in six sections, each answer short and, where it can,
 * carrying a jump straight into the relevant screen; a "Still need help?"
 * strip routing to the support inbox through sendFeedback (pre-tagged, so
 * replies arrive with locating context); and the replay-hints reset, mirrored
 * from Settings so recovery help lives where a stuck person actually looks.
 *
 * Reached from Settings (WCAG Consistent Help — the affordance is always in
 * the same place). Gated by HELP_HUB_ENABLED until the owner ratifies the FAQ
 * copy; `#helppreview` renders it in the web harness regardless.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { BACK_HIT_SLOP } from '../../components/backHitSlop';
import { AccessibilityInfo, LayoutAnimation, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { BACK_GLYPH_MAX_SCALE, colors, fonts } from '../../theme/tokens';
import { animationsAllowed } from '../../features/settings/a11y';
import { sendFeedback, SUPPORT_EMAIL } from '../../lib/feedback';
import { notify } from '../../lib/confirm';
import { resetCoachMarks } from '../../lib/coachMark';
import { resetScreenIntros } from '../../features/intro/screenIntros';
import { resetOnboarding } from '../../features/intro/onboardingFlow';
import { resetAmplitudeOrientation } from '../../features/lab/amplitudeOrientation';
import { HELP_CATEGORIES, filterHelp, helpJumpFor, type HelpEntry, type HelpJump } from '../../features/help/helpContent';
import { useEntitlement } from '../../features/commercial/EntitlementProvider';
import { guestWordingAllowed, tierOf } from '../../features/commercial/tier';
import { exitFlowEnabled } from '../../config/exitFlow';
import { readingColumn } from '../../theme/readingColumn';
import { safeGoBack } from '../../lib/safeGoBack';
import { HomeOrBackKey } from '../../components/nav/HomeOrBackKey';
import { ScreenCircleMenu, goHome } from '../../components/nav/CircleMenu';
import { PlaceArt } from '../../components/nav/CircleMenuPanel';
import { menuClearance } from '../../components/nav/circleMenuPlaces';

export function HelpScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  // A screen's "?" key can land here with the search pre-filled (plan §4) —
  // the person edits or clears it like anything they typed themselves.
  const route = useRoute<any>();
  const routeSearch = route.params?.search as string | undefined;
  const [query, setQuery] = useState(routeSearch ?? '');
  // A later "?" key can land on an ALREADY-OPEN Help instance (navigate()
  // returns to the existing modal and only swaps its params — e.g. Help →
  // jump "Open the Tools" → ToolsHub's "?"), so the pre-fill must re-apply
  // when the param changes, not just on first mount (audit 2026-09-13).
  useEffect(() => {
    if (routeSearch !== undefined) setQuery(routeSearch);
  }, [routeSearch]);
  const [open, setOpen] = useState<string | null>(null);
  // Owner ruling 2026-12-02: "How do I cancel?" opens Membership and billing
  // for an account holder; only a KNOWN guest keeps the entry's own jump. The
  // same rule as the Settings row (tierKnown guest hides it). No preview flag:
  // a free learner previewing a lab is still an account.
  const { entitlement, resolved, tierKnown } = useEntitlement();
  const knownGuest = guestWordingAllowed(tierOf(entitlement, resolved), tierKnown);
  const exitFlow = exitFlowEnabled();
  const categories = useMemo(() => filterHelp(query), [query]);
  const searching = query.trim().length > 0;
  const noResults = searching && categories.length === 0;

  /**
   * W16 (2026-09-18): the panel below is `accessibilityLiveRegion`, which is
   * Android-only, so on iOS a VoiceOver user typed into total silence and had
   * no way to know the manual had come up empty.
   *
   * Latched on the TRANSITION into the empty state rather than announced on
   * change: the query updates on every keystroke, and re-announcing per letter
   * would talk over the user while they are still typing.
   */
  const wasEmptyRef = useRef(false);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    if (noResults && !wasEmptyRef.current) {
      AccessibilityInfo.announceForAccessibility('Nothing in the manual matches. Try another word.');
    }
    wasEmptyRef.current = noResults;
  }, [noResults]);

  /** A hints reset is running — see the RESET row. */
  const resetting = useRef(false);

  const toggle = (id: string) => {
    if (animationsAllowed()) LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen((cur) => (cur === id ? null : id));
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      <View style={styles.header}>
        {/* The hubs' top row (owner 2026-11-20): the HOME key (‹ when deeper),
            then the section's menu icon and the title. */}
        <HomeOrBackKey alwaysHome onPress={() => goHome(navigation)} backStyle={styles.back} hitSlop={BACK_HIT_SLOP} />
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <PlaceArt place="help" size={26} />
        </View>
        <View style={{ flexShrink: 1, flexGrow: 1 }}>
          <Text style={styles.title} accessibilityRole="header">HELP</Text>
          <Text style={styles.subtitle}>QUICK ANSWERS · DIRECT LINKS</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: menuClearance(insets.bottom) + 12 }]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Search — filters question + answer text live. */}
        <View style={styles.searchWrap}>
          <TextInput
            style={styles.search}
            value={query}
            onChangeText={setQuery}
            placeholder="FILTER BY KEYWORD"
            placeholderTextColor={colors.textSubAlt}
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Filter the manual by keyword"
            returnKeyType="search"
          />
          {/* Clear shows whenever the box holds ANY text (even whitespace-only,
              which doesn't count as "searching") so typed input is always
              one tap from gone. */}
          {query.length > 0 ? (
            <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear the filter">
              <Text style={styles.clear}>✕</Text>
            </Pressable>
          ) : null}
        </View>

        {/* ── NO DEAD ENDS (owner 2026-09-19) ─────────────────────────────
            This panel already said "browse the full manual below" — and then
            rendered INSTEAD of the manual, so there was nothing below it. The
            copy was false and the screen was a wall. Now the notice sits ABOVE
            the full manual, so the sentence is true and there is always
            something to read. */}
        {noResults ? (
          <View style={styles.emptyPanel}>
            {/* Announced to screen readers when the result set empties —
                otherwise a SR user types into silence (a11y audit 2026-09-13). */}
            <Text style={styles.emptyText} accessibilityRole="alert" accessibilityLiveRegion="polite">
              No entry contains “{query.trim()}”. The whole manual is below — most answers are close by.
            </Text>
          </View>
        ) : null}

        {(noResults ? HELP_CATEGORIES : categories).map((c) => (
            <View key={c.key} style={styles.section}>
              <View style={styles.sectionHead}>
                <View style={styles.sectionTick} />
                <Text style={styles.sectionTitle}>{c.title}</Text>
              </View>
              <View style={styles.panel}>
                {c.entries.map((e, i) => (
                  // `pop: true` (bug hunt 2026-09-30): Help is opened FROM Settings,
                  // and under React Navigation 7 a plain navigate never returns
                  // to a route lower in the stack — "Open Settings" pushed a
                  // SECOND Settings over Help, and Settings → Help → Settings →
                  // Help… grew a back-trail without end. Back to the one below
                  // when it is there; pushed as before when it is not.
                  <Entry key={e.id} entry={e} jump={helpJumpFor(e, { knownGuest, exitFlow })} last={i === c.entries.length - 1} open={open === e.id} onToggle={() => toggle(e.id)} onJump={(route, params) => navigation.navigate(route, params, { pop: true })} />
                ))}
              </View>
            </View>
          ))}

        {/* Still need help? — while searching (incl. a "?" key's pre-filter),
            the route is BACK TO THE FULL MANUAL, never straight to email: the
            manual answers most of this, and the support inbox is one person
            (owner 2026-09-13). Email appears only at the bottom of the full,
            unfiltered manual — the true last resort. */}
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <View style={[styles.sectionTick, { backgroundColor: colors.amber }]} />
            <Text style={styles.sectionTitle}>STILL NEED HELP?</Text>
          </View>
          {searching ? (
            <View style={[styles.panel, styles.supportPanel]}>
              <Text style={styles.supportBody}>
                {/* Live toddler pass 2026-10-13: said "only the entries that match" after a search that matched nothing. */}
                {noResults
                  ? 'Nothing matched that search — the full manual covers accounts, studying, tools, and troubleshooting.'
                  : 'You’re seeing only the entries that match your search — the full manual covers accounts, studying, tools, and troubleshooting.'}
              </Text>
              <Pressable
                style={styles.row}
                onPress={() => setQuery('')}
                accessibilityRole="button"
                accessibilityLabel="See the full manual"
              >
                <Text style={styles.rowLabel}>See the full manual</Text>
                <Text style={styles.monoAction}>SHOW ALL ›</Text>
              </Pressable>
            </View>
          ) : (
            <View style={[styles.panel, styles.supportPanel]}>
              <Text style={styles.supportBody}>
                If the manual truly doesn’t cover it, write to us — a person reads every message. Both buttons open your mail app addressed to
                {' '}<Text style={styles.supportEmail}>{SUPPORT_EMAIL}</Text>.
              </Text>
              <Pressable
                style={[styles.row, styles.rowBorder]}
                onPress={() => sendFeedback('question', undefined, { screen: 'Help' })}
                accessibilityRole="button"
              >
                <Text style={styles.rowLabel}>Ask a question</Text>
                <Text style={styles.monoAction}>WRITE ›</Text>
              </Pressable>
              <Pressable
                style={styles.row}
                onPress={() => sendFeedback('bug', undefined, { screen: 'Help' })}
                accessibilityRole="button"
              >
                <Text style={styles.rowLabel}>Report a bug</Text>
                <Text style={styles.monoAction}>WRITE ›</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Replay hints — recovery lives where the stuck person looks. */}
        <View style={styles.section}>
          <View style={styles.panel}>
            <Pressable
              style={styles.row}
              onPress={() => {
                // One reset at a time (night pass 2, 2026-10-01): a double tap
                // ran it twice and stacked two "Hints reset" popups.
                if (resetting.current) return;
                resetting.current = true;
                Promise.all([resetCoachMarks(), resetScreenIntros(), resetAmplitudeOrientation(), resetOnboarding()])
                  .then(
                    () => notify('Hints reset', 'Screen intros and tips will show again the next time you open each screen. To watch the intro video again, tap Replay intro on Home.'),
                    // Three of these rethrow a storage failure, and there was no
                    // handler: an unhandled rejection and a tap that did nothing
                    // (bug hunt 2026-09-30).
                    () => notify('Couldn’t reset hints', 'Something went wrong on this device. Try again.'),
                  )
                  .finally(() => {
                    resetting.current = false;
                  });
              }}
              accessibilityRole="button"
            >
              <Text style={styles.rowLabel}>Replay onboarding hints</Text>
              <Text style={styles.monoAction}>RESET</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
      {/* The circle menu's MENU button (owner 2026-11-20), lit on this place.
          It lets every other touch through. */}
      <ScreenCircleMenu here="help" />
    </View>
  );
}

function Entry({
  entry,
  jump,
  last,
  open,
  onToggle,
  onJump,
}: {
  entry: HelpEntry;
  /** The jump for THIS person (helpJumpFor) — may differ from the entry's own. */
  jump: HelpJump | undefined;
  last: boolean;
  open: boolean;
  onToggle: () => void;
  onJump: (route: string, params?: Record<string, unknown>) => void;
}) {
  return (
    <View style={!last && styles.rowBorder}>
      <Pressable
        style={styles.row}
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        accessibilityLabel={entry.q}
      >
        <Text style={[styles.question, open && { color: colors.amber }]}>{entry.q}</Text>
        <Text style={[styles.chevron, open && styles.chevronOpen]}>›</Text>
      </Pressable>
      {open ? (
        <View style={styles.answerWrap}>
          <Text style={styles.answer}>{entry.a}</Text>
          {jump ? (
            <Pressable
              style={styles.jump}
              onPress={() => onJump(jump.route, jump.params)}
              accessibilityRole="button"
              accessibilityLabel={jump.label}
            >
              <Text style={styles.jumpText}>{jump.label.toUpperCase()} ›</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingBottom: 10 },
  back: { fontFamily: fonts.oswaldSemiBold, fontSize: 28, lineHeight: 28, color: colors.textSubAlt },
  title: { fontFamily: fonts.oswaldSemiBold, fontSize: 18, letterSpacing: 1.6, color: colors.textPrimary },
  subtitle: { fontFamily: fonts.mono, fontSize: 10, letterSpacing: 1.2, color: colors.textSubAlt, marginTop: 2 },
  scroll: { paddingHorizontal: 16, gap: 4, ...readingColumn },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#101010',
    borderWidth: 1,
    borderColor: colors.hairlineDim,
    borderRadius: 10,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  search: {
    flex: 1,
    fontFamily: fonts.mono,
    fontSize: 12.5,
    letterSpacing: 1,
    color: colors.textPrimary,
    paddingVertical: 12,
  },
  clear: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, color: colors.textSubAlt, padding: 4 },
  section: { marginBottom: 14 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6, paddingLeft: 2 },
  sectionTick: { width: 3, height: 12, borderRadius: 1.5, backgroundColor: `${colors.amber}88` },
  sectionTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.6, color: colors.textPrimary },
  panel: {
    backgroundColor: '#161616',
    borderWidth: 1,
    borderColor: colors.hairlineDim,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.hairlineDim },
  question: { flex: 1, fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 20, color: colors.textPrimary },
  chevron: { fontFamily: fonts.oswaldSemiBold, fontSize: 18, color: colors.textSubAlt },
  chevronOpen: { transform: [{ rotate: '90deg' }], color: colors.amber },
  answerWrap: { paddingBottom: 14, gap: 10 },
  answer: { fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 20, color: colors.textSubAlt },
  jump: { alignSelf: 'flex-start', borderWidth: 1, borderColor: `${colors.amber}66`, borderRadius: 8, paddingVertical: 6, paddingHorizontal: 12 },
  jumpText: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1.2, color: colors.amber },
  rowLabel: { flex: 1, fontFamily: fonts.barlowMedium, fontSize: 14.5, color: colors.textPrimary },
  monoAction: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1.2, color: colors.amber },
  supportPanel: { paddingTop: 12 },
  supportBody: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 19, color: colors.textSubAlt, paddingBottom: 4 },
  supportEmail: { fontFamily: fonts.mono, fontSize: 12, color: colors.textPrimary },
  emptyPanel: {
    backgroundColor: '#161616',
    borderWidth: 1,
    borderColor: colors.hairlineDim,
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
  },
  emptyText: { fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 20, color: colors.textSubAlt },
});
