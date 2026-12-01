/**
 * AudioLearningScreen — the two-way fork that separates AUDIO FUNDAMENTALS from
 * the members-only TRAINING LABS BEFORE the combined lab list (owner 2026-08-02).
 * Reached from the HOME "Audio Fundamentals & Training Lab" card; each destination
 * card routes into EarLab with the matching `section`, so the existing data-driven
 * lab list is reused (never duplicated).
 *
 * Audio Fundamentals is free to START: the core intro labs are free, while the
 * deeper Fundamentals labs carry `member: true` and the whole Training Lab is
 * members-only (owner 2026-08-23). Free users may still open any locked lab in
 * PREVIEW (EarLab enforces the per-lab lock + shared UpgradeSheet); this screen
 * only chooses the path.
 */
import { Image, ImageBackground, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, fonts } from '../../theme/tokens';
import { AccuracyNote } from '../../components/AccuracyNote';
import type { RootStackParamList } from '../../navigation/types';
import { useMemberGate } from '../../features/commercial/useTier';
import { MEMBERSHIP_NOT_CONFIRMED } from '../../features/commercial/tier';
// Tablet (owner 2026-09-29): a page of rows/cards - capped at the card column
// and centred instead of stretching rows 990 pt wide. No-op on a phone.
import { cardColumn, readingText } from '../../theme/readingColumn';
import { useWideOnTablet } from '../../theme/useIsTablet';
import { TabletGrid } from '../../components/TabletGrid';
import { safeGoBack } from '../../lib/safeGoBack';
import { HomeOrBackKey } from '../../components/nav/HomeOrBackKey';
import { ScreenCircleMenu, goHome } from '../../components/nav/CircleMenu';
import { PlaceArt } from '../../components/nav/CircleMenuPanel';
import { menuClearance } from '../../components/nav/circleMenuPlaces';

// Card background art (owner 2026-08-22). Bundled PNGs; each ImageBackground
// carries a LinearGradient scrim so the frame's text and CTA stay legible over
// the art (same treatment as the CourseSelection lab card). A null source just
// renders the card's solid background (graceful until the file is dropped in).
const BG_TRAINING = require('../../../assets/lab-backgrounds/training-labs.webp');
const BG_FUNDAMENTALS: number | null = require('../../../assets/lab-backgrounds/audio-fundamentals.webp');

type Props = NativeStackScreenProps<RootStackParamList, 'AudioLearning'>;

const INTRO =
  'Build your foundational knowledge or strengthen your understanding through ' +
  'interactive practice. Start free with the core Audio Fundamentals; the deeper ' +
  'Fundamentals labs and the Advanced Training Labs come with Academy membership.';

const FUND_DESC =
  'The bedrock of professional audio: how sound behaves, how we hear it, and how ' +
  'signal moves through a system. Core labs are free — the deeper Fundamentals ' +
  'unlock with membership.';
// MEMBER copy (owner 2026-09-29): no "free" / "with membership" marketing to
// people who already pay — same sentences, without the selling half.
const INTRO_MEMBER =
  'Build your foundational knowledge or strengthen your understanding through ' +
  'interactive practice.';
const FUND_DESC_MEMBER =
  'The bedrock of professional audio: how sound behaves, how we hear it, and how ' +
  'signal moves through a system.';
// Owner 2026-11-29: "I want the top Audio Fundamentals lab container more
// highlighted and user aware that that is the required part for all
// certificates and academy programs". Chosen look: the lab menus' REQUIRED
// blue (commit 5e6bddf3) — a blue frame on the whole card, a full-width blue
// band at its top, and a REQUIRED pill by the title. TRUE for everyone (guest
// or member): every af_* lab is required for every credential, all
// certificates and all programs (src/data/labRequirements.ts "The product
// rule"; the Lab Requirements sheet says the same). Not marketing, so no
// upsell branch. Pinned by test/fundamentalsRequiredHighlight_20261129.
export const FUND_REQUIRED_HEADLINE = 'Required for every Academy certificate and program';
export const FUND_REQUIRED_SUB = 'Finish each lab once and it counts toward all of them.';
// Owner 2026-11-29: "The Advance Training Labs need to look now enticing and
// desirable" — chosen: the SHOWCASE card. The photo shows through brighter
// (a clear window at the top), a bold purple frame, and chips naming real
// subjects inside (each is a Training category in labCatalog.ts; pinned by
// test/fundamentalsRequiredHighlight_20261129). Guests also read one line
// that membership opens them; members never see it (no selling to members).
export const TRAIN_CHIPS = ['Mixing', 'Miking', 'EQ', 'Dynamics', 'Synthesis', 'Live Sound', 'Game Audio', 'Ear Training'] as const;
export const TRAIN_GUEST_LINE = 'Academy membership opens every one of them.';
const TRAIN_DESC =
  'Go further: interactive demonstrations, visualizations, hands-on controls, ' +
  'listening exercises, and guided experiments across every audio discipline.';

export function AudioLearningScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const gate = useMemberGate();
  // Until the first entitlement read lands, don't assert non-membership: a real
  // member would otherwise see the 🔒 / "PREVIEW" framing flash for a frame
  // before snapping to the unlocked "EXPLORE" view (M6 first-paint guard; launch
  // audit 2026-09-09). The card is tappable by everyone either way (EarLab
  // enforces the per-lab lock), so the neutral pre-resolve view is the member one.
  //
  // KNOWN, not merely resolved (tier sweep 2026-10-03): `resolved` also flips
  // on a FAILED read, and a member with no remembered tier then saw the 🔒
  // ACADEMY MEMBERSHIP badge and the free copy. A failed read keeps the
  // neutral member view and is told plainly that the check failed.
  const locked = gate === 'locked';
  // Tablet: the two paths side by side across the iPad (owner iPad report
  // 2026-10-06 — no dead gutters on a menu). Phone: unchanged.
  const wide = useWideOnTablet();

  const goFundamentals = () => navigation.navigate('EarLab', { section: 'fundamentals' });
  const goTraining = () => navigation.navigate('EarLab', { section: 'training' });

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      {/* Owner 2026-10-31: the screen shows ITS OWN title at the top, not a
          repeat of the app title and logo (the CompactBrandBar is gone). The
          way out leads the title row, top-left: HOME when back lands on
          Home, ‹ deeper in (HomeOrBackKey, owner rule 2026-10-14). */}

      <View style={styles.header}>
        {/* HOME, always (owner 2026-11-20): the house, back to Home. */}
        <HomeOrBackKey alwaysHome onPress={() => goHome(navigation)} backStyle={styles.back} />
        <View style={{ flexShrink: 1, flexGrow: 1 }}>
          {/* Owner 2026-10-09: "Learning Labs", with the official Labs icon;
              since 2026-11-20 that icon is the blue headphones, as in the menu. */}
          <View style={styles.titleRow}>
            <PlaceArt place="labs" size={20} />
            <Text style={styles.title}>LEARNING LABS</Text>
          </View>
          <Text style={styles.subtitle}>Choose your path</Text>
        </View>
        <AccuracyNote compact />
      </View>

      <ScrollView contentContainerStyle={[styles.scroll, cardColumn, wide, { paddingBottom: menuClearance(insets.bottom) + 8 }]}>
        {/* Prose keeps the reading measure inside the wide menu (tablet only). */}
        <Text style={[styles.intro, wide && readingText]}>{locked ? INTRO : INTRO_MEMBER}</Text>
        {gate === 'unconfirmed' ? <Text style={[styles.intro, wide && readingText]}>{MEMBERSHIP_NOT_CONFIRMED}</Text> : null}

        <TabletGrid minTile={360} maxCols={2} gap={16}>
        {/* ── Audio Fundamentals — free to start (core labs free) ──────── */}
        <Pressable
          key="fundamentals"
          onPress={goFundamentals}
          accessibilityRole="button"
          accessibilityLabel={`Audio Fundamentals. ${FUND_REQUIRED_HEADLINE}. ${FUND_REQUIRED_SUB} ${locked ? 'Free to start. ' : ''}Explore fundamentals.`}
          style={({ pressed }) => [styles.card, styles.cardFree, styles.cardRequired, pressed && styles.cardPressed]}
        >
          <ImageBackground
            source={BG_FUNDAMENTALS ?? undefined}
            style={styles.cardBg}
            imageStyle={styles.cardImg}
          >
            {BG_FUNDAMENTALS != null ? (
              <LinearGradient
                colors={['rgba(10,17,13,0.78)', 'rgba(10,17,13,0.42)', 'rgba(10,17,13,0.88)']}
                locations={[0, 0.5, 1]}
                style={StyleSheet.absoluteFill}
              />
            ) : null}
            {/* The REQUIRED band: flush with the card's top and sides. */}
            <View style={styles.requiredBand}>
              <View style={styles.requiredBandRow}>
                <Text style={styles.requiredBandGlyph}>🎓</Text>
                <Text style={styles.requiredBandTitle}>{FUND_REQUIRED_HEADLINE.toUpperCase()}</Text>
              </View>
              <Text style={styles.requiredBandSub}>{FUND_REQUIRED_SUB}</Text>
            </View>
            <View style={styles.cardHead}>
              <View style={{ gap: 6 }}>
                <View style={styles.titleWithPill}>
                  <Text style={styles.cardTitle}>Audio Fundamentals</Text>
                  <Text style={styles.requiredPill}>REQUIRED</Text>
                </View>
                {locked ? (
                  <View style={[styles.badge, styles.badgeFree]}>
                    <Text style={styles.badgeFreeText}>FREE TO START</Text>
                  </View>
                ) : null}
              </View>
            </View>
            <Text style={styles.cardDesc}>{locked ? FUND_DESC : FUND_DESC_MEMBER}</Text>
            <View style={[styles.cta, styles.ctaFree]}>
              <Text style={[styles.ctaText, styles.ctaTextFree]}>EXPLORE FUNDAMENTALS</Text>
              <Text style={[styles.ctaChevron, styles.ctaTextFree]}>›</Text>
            </View>
          </ImageBackground>
        </Pressable>

        {/* ── Advanced Training Labs — members; free users preview ─────── */}
        <Pressable
          key="training"
          onPress={goTraining}
          accessibilityRole="button"
          accessibilityLabel={
            !locked
              ? `Advanced Training Labs. Includes ${TRAIN_CHIPS.join(', ')}. Explore the advanced training labs.`
              : `Advanced Training Labs. Includes ${TRAIN_CHIPS.join(', ')}. ${TRAIN_GUEST_LINE} Preview advanced training labs.`
          }
          style={({ pressed }) => [styles.card, styles.cardMember, styles.cardShowcase, pressed && styles.cardPressed]}
        >
          <ImageBackground
            source={undefined}
            style={styles.cardBg}
            imageStyle={styles.cardImg}
          >
            {/* The art's subject (tube, rack, waveforms) is on its RIGHT half;
                a centred cover crop showed only the dark left. Pinned to the
                right edge, 300 pt tall, instead (same on every platform). */}
            {BG_TRAINING != null ? <Image source={BG_TRAINING} style={styles.trainArt} resizeMode="cover" accessible={false} /> : null}
            {BG_TRAINING != null ? (
              <LinearGradient
                colors={['rgba(20,15,26,0.12)', 'rgba(20,15,26,0.10)', 'rgba(20,15,26,0.80)', 'rgba(20,15,26,0.94)']}
                locations={[0, 0.22, 0.5, 1]}
                style={StyleSheet.absoluteFill}
              />
            ) : null}
            {/* The photo's clear window: the art is the invitation. */}
            {BG_TRAINING != null ? <View style={styles.photoWindow} /> : null}
            <View style={styles.cardHead}>
              <View style={{ gap: 6 }}>
                <Text style={styles.cardTitle}>Advanced Training Labs</Text>
                {locked ? (
                  <View style={[styles.badge, styles.badgeMember]}>
                    <Text style={styles.badgeMemberText}>🔒 ACADEMY MEMBERSHIP</Text>
                  </View>
                ) : null}
              </View>
            </View>
            <Text style={styles.cardDesc}>{TRAIN_DESC}</Text>
            <View style={styles.chipRow}>
              {TRAIN_CHIPS.map((c) => (
                <Text key={c} style={styles.chip}>{c}</Text>
              ))}
            </View>
            {locked ? <Text style={styles.guestLine}>{TRAIN_GUEST_LINE}</Text> : null}
            {/* Free users PREVIEW → green (they can look); Academy members OPEN → purple (matches the card). */}
            <View style={[styles.cta, !locked ? styles.ctaMember : styles.ctaFree]}>
              <Text style={[styles.ctaText, !locked ? styles.ctaTextMember : styles.ctaTextFree]}>
                {!locked ? 'EXPLORE ADVANCED LABS' : 'PREVIEW ADVANCED LABS'}
              </Text>
              <Text style={[styles.ctaChevron, !locked ? styles.ctaTextMember : styles.ctaTextFree]}>›</Text>
            </View>
          </ImageBackground>
        </Pressable>
        </TabletGrid>
      </ScrollView>
      {/* The circle menu's MENU button (owner 2026-11-20: Audio Tools, Calculator
          Lab and Labs carry it too, on their landing screens only). Last, so
          it sits over the content; it lets every other touch through. */}
      <ScreenCircleMenu here="labs" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingBottom: 10 },
  back: { fontFamily: fonts.oswaldSemiBold, fontSize: 30, color: colors.textSub, marginTop: -4, paddingRight: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontFamily: fonts.oswaldSemiBold, fontSize: 16, letterSpacing: 1.2, color: colors.textPrimary },
  subtitle: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: colors.textSub, marginTop: 1 },
  scroll: { padding: 16, paddingBottom: 32, gap: 16 },
  intro: { fontFamily: fonts.barlowRegular, fontSize: 14.5, lineHeight: 21, color: colors.textSecondary },

  card: {
    borderRadius: 14,
    borderWidth: 1,
    // Art is full-bleed inside the frame; padding + spacing live on cardBg so
    // the image reaches the rounded border. overflow:hidden clips it.
    overflow: 'hidden',
  },
  cardFree: { borderColor: 'rgba(55,224,95,.5)', backgroundColor: '#0f1712' },
  cardMember: { borderColor: 'rgba(180,91,255,.5)', backgroundColor: '#140f1a' },
  cardPressed: { opacity: 0.85 },
  cardBg: { padding: 16, gap: 12 },
  cardImg: { borderRadius: 14 },

  // The icon circles were removed (owner 2026-09-17: "no icon, no circle"),
  // so the head is no longer a row wrapping a badge and a text column.
  cardHead: { gap: 6 },

  cardTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 19, letterSpacing: 0.6, color: colors.textPrimary },

  badge: { alignSelf: 'flex-start', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1 },
  badgeFree: { borderColor: 'rgba(55,224,95,.5)', backgroundColor: 'rgba(55,224,95,.12)' },
  badgeFreeText: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 1.2, color: '#5bff85' },
  badgeMember: { borderColor: 'rgba(180,91,255,.5)', backgroundColor: 'rgba(180,91,255,.12)' },
  badgeMemberText: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 1.2, color: '#c98bff' },

  cardDesc: { fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19, color: colors.textSecondary },

  // REQUIRED (owner 2026-11-29): the lab menus' REQUIRED blue (colors.blue,
  // EarLabScreen requiredPill / tileRequired), a step bolder here because it
  // marks the whole section, not one tile. No Platform branch: identical on
  // iOS, Android and web.
  cardRequired: { borderWidth: 2, borderColor: colors.blue },
  requiredBand: {
    marginTop: -16,
    marginHorizontal: -16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 3,
    backgroundColor: 'rgba(47,155,255,.22)',
    borderBottomWidth: 1,
    borderBottomColor: colors.blue,
  },
  requiredBandRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  requiredBandGlyph: { fontSize: 15, lineHeight: 19 },
  requiredBandTitle: {
    flexShrink: 1,
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 13.5,
    lineHeight: 19,
    letterSpacing: 0.9,
    color: '#ffffff',
  },
  requiredBandSub: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18, color: colors.textSecondary, paddingLeft: 23 },
  titleWithPill: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  // UP NEXT's shape, as on the lab menus.
  requiredPill: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 10.5,
    letterSpacing: 1.2,
    color: colors.blue,
    borderWidth: 1,
    borderColor: colors.blue,
    borderRadius: 4,
    overflow: 'hidden',
    paddingHorizontal: 6,
    paddingVertical: 1,
  },

  // SHOWCASE (owner 2026-11-29): a bold purple frame (a border, not a shadow,
  // so iOS, Android and web match), a clear photo window, subject chips.
  cardShowcase: { borderWidth: 2, borderColor: '#b45bff' },
  photoWindow: { height: 84 },
  // 300 pt tall, right-anchored: the tube AND the rack sit in the photo window.
  trainArt: { position: 'absolute', top: 0, right: 0, height: 300, aspectRatio: 1290 / 726 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 11.5,
    letterSpacing: 0.6,
    color: '#e6ccff',
    borderWidth: 1,
    borderColor: 'rgba(180,91,255,.6)',
    backgroundColor: 'rgba(180,91,255,.18)',
    borderRadius: 999,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  guestLine: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18, color: '#c98bff' },

  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  ctaFree: { borderColor: 'rgba(55,224,95,.5)', backgroundColor: 'rgba(55,224,95,.10)' },
  ctaMember: { borderColor: 'rgba(180,91,255,.5)', backgroundColor: 'rgba(180,91,255,.10)' },
  ctaText: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, letterSpacing: 1 },
  ctaTextFree: { color: '#5bff85' },
  ctaTextMember: { color: '#c98bff' },
  ctaChevron: { fontFamily: fonts.oswaldSemiBold, fontSize: 20 },
});
