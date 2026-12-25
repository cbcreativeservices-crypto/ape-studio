/**
 * TubeReferenceScreen — the Tube Reference library browse screen
 * (spec: docs/APE_TUBE_REFERENCE_SPEC_2026_08_09.md, owner decisions 2026-08-09).
 *
 * 40 owner-produced full-screen tube spec cards, grouped by family with a
 * search box (matches short name, alternates incl. CV numbers, base, role).
 * ALL MEMBER-GATED (owner): Academy entitlement unlocks the cards; everyone
 * else sees the list (so the value is visible) but rows prompt the paywall —
 * the same gate pattern as CalcLab's custom workflows.
 */
import { useMemo, useState } from 'react';
import { BACK_HIT_SLOP } from '../../../components/backHitSlop';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BACK_GLYPH_MAX_SCALE, colors, fonts } from '../../../theme/tokens';
import { afterDialogCloses, confirmDialog, notify } from '../../../lib/confirm';
import type { RootStackParamList } from '../../../navigation/types';
import { GlassButton } from '../../../components/GlassButton';
import { useMemberGate } from '../../../features/commercial/useTier';
import { MEMBERSHIP_NOT_CONFIRMED } from '../../../features/commercial/tier';
import { Image } from 'expo-image';
import { TUBE_FAMILY_META, fetchTubePageUri, searchTubes, type TubeRef, tubeListNum } from './tubeRefs';
import { AccuracyNote } from '../../../components/AccuracyNote';
// Screen Guide (owner 2026-10-31): the header ⓘ explains this screen.
import { ScreenGuideHintAnchor, ScreenGuideHost, ScreenGuideKey } from '../../../features/lab/screenGuide';
import { TUBE_REFERENCE_GUIDE } from './tubeScreenGuides';
// Tablet (owner 2026-09-29): a page of rows/cards - capped at the card column
// and centred instead of stretching rows 990 pt wide. No-op on a phone.
import { cardColumn } from '../../../theme/readingColumn';
import { useWideOnTablet } from '../../../theme/useIsTablet';
import { TabletGrid } from '../../../components/TabletGrid';
import { safeGoBack } from '../../../lib/safeGoBack';

export function TubeReferenceScreen() {
  const insets = useSafeAreaInsets();
  // Tablet (owner iPad report 2026-10-06): the tube index takes the iPad's
  // width — each family's cards in columns. Phone: unchanged (`wide` null,
  // TabletGrid a Fragment).
  const wide = useWideOnTablet();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  // Unknown tier ⇒ render the UNLOCKED index (entitlement roll-out
  // 2026-09-11): the provider boots at 'anonymous', so a member first-saw every
  // row greyed with an "ACADEMY" chevron and the membership note on top. The
  // rows themselves are public either way — TubeCardScreen is the real gate —
  // so holding the member-favouring state here leaks nothing.
  // KNOWN non-members only (tier sweep 2026-10-03): `resolved` also flips on a
  // FAILED read, and a member with no remembered tier then saw every row
  // locked and the upgrade card. A failed read gets the honest note instead.
  const gate = useMemberGate();
  const unlocked = gate !== 'locked';
  const [query, setQuery] = useState('');

  const hits = useMemo(() => searchTubes(query), [query]);

  const openTube = (r: TubeRef) => {
    if (gate === 'unconfirmed') {
      notify('Membership not confirmed', MEMBERSHIP_NOT_CONFIRMED);
      return;
    }
    if (!unlocked) {
      // confirmDialog, not Alert.alert: RN-web's Alert is a no-op, so locked
      // rows were silent taps on the web preview (B-018/B-062).
      confirmDialog(
        'Part of Academy membership',
        'The full-screen tube reference cards are a feature of Academy membership.',
        'See membership',
        afterDialogCloses(() => navigation.navigate('Paywall')),
        { cancelText: 'Not now' },
      );
      return;
    }
    navigation.navigate('TubeCard', { id: r.id });
  };

  // Warm the card on touch-down (perf hunt 2026-10-03): the signed URL is
  // fetched and the image starts downloading while the finger is still on the
  // row, and the viewer reuses that same URL — about one server round trip
  // (plus part of the download) sooner on screen. Members only; best-effort.
  const warmTube = (r: TubeRef) => {
    if (gate !== 'open') return;
    void fetchTubePageUri(r.stem, 1).then((u) => {
      if (u) Image.prefetch(u, 'memory-disk').catch(() => {});
    });
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      {/* Screen Guide (owner 2026-10-31): no Rack Unit here, so no regions —
          the steps sit in a bottom card. */}
      <ScreenGuideHost regions={false} resetKey="tubeRef">
      <ScreenGuideHintAnchor>
      <View style={styles.header}>
        <Pressable onPress={() => safeGoBack(navigation)} hitSlop={BACK_HIT_SLOP} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.back} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>‹</Text>
        </Pressable>
        <View style={{ flexShrink: 1, flexGrow: 1 }}>
          <Text style={styles.title}>TUBE REFERENCE</Text>
          <Text style={styles.subtitle}>40 tubes · structure, pins, ratings, substitutions</Text>
        </View>
        {/* The ratings on these cards are the kind of number someone wires a
            high-voltage circuit from. VacuumTubeLabScreen carries the note;
            the reference library that shows the actual figures did not. */}
        <AccuracyNote compact variant="about" label="ABOUT THESE CARDS" detail="These cards are a STUDY REFERENCE, not a data sheet. Plate voltages, dissipation limits and substitutions vary by manufacturer and by production run, and tube circuits carry lethal voltages. Work from the manufacturer's own data sheet for anything you build, service or power up. Only a qualified technician should work inside tube gear." />
        {/* The chip STAYS (owner rule 2026-10-31: real-world numbers — these
            cards carry published data-sheet ratings); the ⓘ sits beside it. */}
        <ScreenGuideKey title="TUBE REFERENCE" guide={TUBE_REFERENCE_GUIDE} />
      </View>
      </ScreenGuideHintAnchor>

      {/* Search — matches short name, alternates (ECC83, GZ34, CV5220…), base, role. */}
      <View style={styles.searchWrap}>
        <TextInput
          style={styles.search}
          value={query}
          onChangeText={setQuery}
          placeholder="Search — 12AX7, ECC83, GZ34, octal…"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Search tubes"
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search">
            <Text style={styles.clear}>✕</Text>
          </Pressable>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={[styles.scroll, cardColumn, wide, { paddingBottom: 34 + insets.bottom }]} keyboardShouldPersistTaps="handled">
        {gate === 'unconfirmed' ? (
          <View style={styles.lockCard}>
            <Text style={styles.lockEyebrow}>MEMBERSHIP NOT CONFIRMED</Text>
            <Text style={styles.lockBody}>{MEMBERSHIP_NOT_CONFIRMED}</Text>
          </View>
        ) : null}
        {!unlocked ? (
          <View style={styles.lockCard}>
            <Text style={styles.lockEyebrow}>ACADEMY MEMBERS</Text>
            <Text style={styles.lockTitle}>The Tube Reference Library</Text>
            <Text style={styles.lockBody}>
              Forty full-screen reference cards cover the tubes behind much of recorded music. Each one shows the internal structure, the pin layout and what each pin does, key ratings, safe substitutions, and what to watch for. An Academy membership unlocks every card.
            </Text>
            <View style={{ marginTop: 6 }}>
              <GlassButton label="UPGRADE TO ACADEMY" tint="gold" height={48} fontSize={14} onPress={() => navigation.navigate('Paywall')} />
            </View>
          </View>
        ) : null}

        {TUBE_FAMILY_META.map((fam) => {
          const items = hits.filter((r) => r.family === fam.key);
          if (items.length === 0) return null;
          return (
            <View key={fam.key} style={{ gap: 8 }}>
              <Text style={styles.famTitle}>{fam.title}</Text>
              <Text style={styles.caption}>{fam.note}</Text>
              <TabletGrid minTile={300} maxCols={3} gap={8}>
              {items.map((r) => (
                <Pressable
                  key={r.id}
                  style={[styles.row, !unlocked && styles.rowLocked]}
                  onPress={() => openTube(r)}
                  onPressIn={() => warmTube(r)}
                  accessibilityRole="button"
                  accessibilityLabel={`${r.short} — ${r.role}${unlocked ? '' : ' (Academy membership required)'}`}
                >
                  <Text style={styles.rowNum}>{String(tubeListNum(r)).padStart(2, '0')}</Text>
                  <View style={{ flex: 1, gap: 1 }}>
                    <Text style={styles.rowName}>
                      {r.short}
                      {r.alt.length ? <Text style={styles.rowAlt}>   {r.alt.join(' · ')}</Text> : null}
                    </Text>
                    <Text style={styles.rowMeta}>{r.role}</Text>
                    <Text style={styles.rowBase}>{r.base}</Text>
                  </View>
                  <Text style={styles.rowChevron}>{unlocked ? '›' : 'ACADEMY'}</Text>
                </Pressable>
              ))}
              </TabletGrid>
            </View>
          );
        })}

        {hits.length === 0 ? (
          <Text style={styles.caption}>No tube matches “{query.trim()}” — try the short name (12AX7), an equivalent (ECC83), or a family (rectifier).</Text>
        ) : null}

        <Text style={styles.footNote}>
          Ratings and pinouts are transcribed onto each card from published data sheets — always
          check them against your amplifier’s own manual. Tube amps hold deadly voltages, even when
          unplugged: only a qualified technician should work inside one.
        </Text>
      </ScrollView>
      </ScreenGuideHost>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingBottom: 8 },
  back: { fontFamily: fonts.oswaldSemiBold, fontSize: 30, color: colors.textSub, marginTop: -4, paddingRight: 2 },
  title: { fontFamily: fonts.oswaldSemiBold, fontSize: 16, letterSpacing: 1.2, color: colors.textPrimary },
  subtitle: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: colors.textSub, marginTop: 1 },

  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 6,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#3a3d4a',
    backgroundColor: '#17181d',
    paddingHorizontal: 12,
  },
  search: { flex: 1, fontFamily: fonts.barlowMedium, fontSize: 14.5, color: colors.textPrimary, paddingVertical: 9 },
  clear: { fontFamily: fonts.oswaldSemiBold, fontSize: 15, color: colors.textSub },

  scroll: { padding: 16, paddingTop: 10, paddingBottom: 34, gap: 12 },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
  famTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.4, color: colors.amber, marginTop: 4 },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#131316',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  rowLocked: { opacity: 0.62 },
  rowNum: { fontFamily: fonts.mono, fontSize: 13, color: colors.textMuted, width: 24, textAlign: 'center' },
  rowName: { fontFamily: fonts.oswaldMedium, fontSize: 16, letterSpacing: 0.5, color: colors.textPrimary },
  rowAlt: { fontFamily: fonts.barlowMedium, fontSize: 12, letterSpacing: 0, color: colors.cyanBright },
  rowMeta: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSecondary },
  rowBase: { fontFamily: fonts.barlowRegular, fontSize: 11.5, color: colors.textSub },
  rowChevron: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1, color: colors.textSub },

  lockCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(91,176,255,.45)',
    backgroundColor: '#0b1420',
    padding: 16,
    gap: 8,
  },
  lockEyebrow: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 2.2, color: '#7fd4ff' },
  lockTitle: { fontFamily: fonts.oswaldMedium, fontSize: 20, color: colors.textPrimary },
  lockBody: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20.5, color: colors.textSecondary },

  footNote: { fontFamily: fonts.barlowRegular, fontSize: 11.5, lineHeight: 16, color: colors.textMuted, marginTop: 6 },
});
