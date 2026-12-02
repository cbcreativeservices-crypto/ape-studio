/**
 * S3* — Home (the card carousel):
 *  - The Lab, Tools, Calculators, Glossary, Career Finder and Start Here
 *    cards, the free topic tasters, then the study-area SHOWCASE cards (see
 *    buildPublicCatalog). A member's Home Setup can place topic and
 *    certificate/program cards of their own.
 *  - Carousel landing is per-SESSION (owner 2026-07-30, see `sessionLanded`):
 *    every cold app start opens on the DEFAULT card (Glossary, or the paid
 *    user's chosen/last-added Home card); an in-session return re-centers the
 *    card you last had centered. Position is deliberately NOT persisted across
 *    app restarts (the old write-only AsyncStorage key was removed 2026-09-11).
 * Snap-to-center, side peek, dot indicator. Tab bar visible (Home tab — the
 * app's opening tab).
 */
import { createContext, memo, useCallback, useContext, useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { officialTopicName } from '../../data/officialTopicNames';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Image,
  ImageBackground,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type ViewToken,
  Platform,
  ToastAndroid,
} from 'react-native';
import { Canvas, Group, RoundedRect, SweepGradient, vec } from '@shopify/react-native-skia';
import { Easing, useDerivedValue, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { menuClearance } from '../../components/nav/circleMenuPlaces';
import { useFocusEffect, useIsFocused, useNavigation } from '@react-navigation/native';
import { secondBackToExit } from '../../lib/focusedBack';
import { useBackWhileFocused } from '../../lib/useBackWhileFocused';
import { BrandLogo } from '../../components/BrandLogo';
import type { GlossaryParams } from '../glossary/GlossaryScreen';
import { GlassButton } from '../../components/GlassButton';
import { CardArt } from '../../components/CardArt';
import { StudioButton } from '../../components/StudioButton';
import { supabase } from '../../lib/supabase';
import { safeSessionResult } from '../../lib/getSessionSafe';
import { isRealAccount } from '../../features/commercial/realAccount';
import { SUPABASE_URL } from '../../lib/env';
import { BRAND_MAX_FONT_SCALE, STUDY_COLOR, colors, fonts } from '../../theme/tokens';
import { StudyGlyph } from '../../components/nav/NavIcon';
import { dotRowFit, cardDimsFor, fitCardToRow, isCompactHeader, type CardDims } from './cardDims';
import { isTabletWindow } from '../../theme/tablet';
import { confirmDialog, notify, useModalHandoff } from '../../lib/confirm';
import { useEntitlement } from '../../features/commercial/EntitlementProvider';
import { useGuestWording, useMemberGate, useTier, useUpsellAllowed } from '../../features/commercial/useTier';
import { UpgradeSheet } from '../../features/commercial/UpgradeSheet';
import { fetchV3Certs, fetchV3Curriculum, fetchV3Programs } from '../../data/v3Curriculum';
import { HOME_SETUP_HIDDEN_FOR_LAUNCH, startHereAfter, useDefaultHomeGs, useHomeBundles, useHomeGs, useHomeOrder } from '../../features/home/homeCardsStore';
import { prefetchCardArt } from '../../features/home/cardArtPrefetch';
import { setBundleLoaded, useBundles } from '../../features/enrollment/enrolledBundlesStore';
import { isFreeEnrollGs, setActiveMany, useEnrollment } from '../../features/enrollment/enrollmentStore';
import { BookIcon } from '../../components/BookIcon';
import { markIntroSeen, useScreenIntro } from '../../features/intro/ScreenIntroOverlay';
import { INTRO_STORAGE_PREFIX, onScreenIntrosReset } from '../../features/intro/screenIntros';
import {
  accountPrivacyIntroKey,
  guestIntroVideoOwed,
  onGuestStart,
  settleGuestIntroVideo,
  settleGuestPrivacyNotice,
  useGuestPrivacyOwed,
} from '../../features/intro/screenIntros';
import { rootModalHoldMs } from '../../components/DimModal';
import {
  fetchIntroVideoSeenOnAccount,
  fetchPrivacyNoticeSeenOnAccount,
  markIntroVideoSeenOnAccount,
  markPrivacyNoticeSeenOnAccount,
} from '../../features/profile/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Path } from 'react-native-svg';
import { PrePaywallPrompt } from '../../components/PrePaywallPrompt';
import { useOverlaysSuppressed } from '../../features/dev/popupSuppressStore';
import { useDecorativeMotion } from '../../features/settings/decorativeMotion';
import { AboutHomeSheet } from '../about/AboutHomeSheet';
import { StudyAreaExplore } from './StudyAreaExplore';
import { COREQ_TOPIC_GS } from '../awards/awardsData';
import { AttractRing, AttractText } from '../../features/onboarding/AttractCue';
import { useHomeAttract, noteHomeSeen, markExploreOpened, markAboutOpened, markEnrolled } from '../../features/onboarding/attractStore';
import { COMMUNITY_VISIBLE } from '../../config/communityVisible';
import { useAcademyMessageUnread, useCommunityInbox } from '../../features/directory/CommunityBadge';
import { badgeA11y, badgeCount } from '../../features/directory/inboxCounts';

// Buttons that lead into Study wear the STUDY icon (StudyGlyph: stacked cards,
// dB and a bulb, owner 2026-11-20; the headphones now mean Labs).

type Card =
  | { kind: 'tools'; id: 'tools' }
  | { kind: 'glossary'; id: 'glossary' }
  /** MY ENROLLMENTS (owner 2026-10-14): right of the Glossary card — the way into
   *  the Enrollments screen from Home (it replaced the green ENROLLMENTS button). */
  | { kind: 'enrollments'; id: 'enrollments' }
  /** Ear Training & Audio Lab — pinned FAR LEFT, left of tools (owner request
   *  2026-07-26; was right of tools/glossary). Opens the 'AudioLearning' fork
   *  (Fundamentals vs Training Labs) → 'EarLab' (NOT a ToolsHub tile). */
  | { kind: 'lab'; id: 'lab' }
  /** START HERE (owner 2026-09-29): the free beginner experience — its own
   *  entity, beside Pro Audio Safety. Always free, never gated, no credit. */
  | { kind: 'startHere'; id: 'startHere' }
  /** Audio Calculator Laboratory (owner 2026-09-30) — its own card, between
   *  Tools and Glossary; PURPLE frame (the calculators' theme). */
  | { kind: 'calculators'; id: 'calculators' }
  /** Audio Career Finder (owner 2026-09-30) — its own card, between Glossary
   *  and Start Here; GREEN frame (free). */
  | { kind: 'careerFinder'; id: 'careerFinder' }
  /** Free-topic taster card (Booth 2026-07-11) — gs0 / gs36, after Glossary. */
  | { kind: 'freeTopic'; id: string; gs: number; name: string; courseOrder: number }
  /** Audio-field topic card (legacy kind name 'comingTopic'; owner 2026-08-10):
   *  a real audio-field TOPIC with its own course-card image. Membership-locked
   *  for non-members — shown but gated, never labeled "coming soon". */
  | { kind: 'comingTopic'; id: string; name: string }
  /** SHOWCASE card (owner 2026-09-05): an ADVERTISEMENT for an area a member
   *  could study — art + an area name ("Worship Audio", "DJ Production"), NOT a
   *  topic or certificate name. Tap opens the curriculum browser. */
  | { kind: 'showcase'; id: string; name: string }
  /** Front-end-only PURPLE program placeholder card (owner 2026-08-01) — a
   *  finalized program slot with no public course/content yet (art supplied
   *  later). Renders locked; tapping raises the membership prompt. */
  | { kind: 'programStub'; id: string; name: string }
  /** Far-right tally card — how many Specialization Certificates a student can
   *  earn (user request 2026-07-22). Tapping opens the Certificates screen. */
  | { kind: 'more'; id: 'more'; count: number }
  /** A user-placed HOME topic card (paid Home customizer, user request
   *  2026-07-22) — a curriculum topic by gs, opened to study. */
  | { kind: 'homeTopic'; id: string; gs: number; name: string; subject: string }
  /** A user-placed HOME cert/program BUNDLE card (user request 2026-07-22) —
   *  one card for the whole cert/program; opening it loads its topics + study. */
  | { kind: 'homeBundle'; id: string; bundleKey: string; bundleKind: 'cert' | 'program' | 'subject'; name: string; topics: number[] };

/**
 * CARD SIZE IS ROTATION- AND SPLIT-VIEW-INVARIANT BY CONSTRUCTION (2026-09-13).
 *
 * Two defects lived in the four lines this replaces.
 *
 * 1. The card was PROPORTIONAL in width (70% x 93% of the window) against a
 *    FIXED 409 pt height. That holds on phones, where the window is 360-430 pt
 *    wide, and breaks the moment it is not: at iPad portrait width the card
 *    computed 500 x 409 and the Home deck - the FIRST screen an App Review
 *    reviewer sees - rendered LANDSCAPE cards carrying portrait artwork.
 *    CARD_MAX_W caps it. 280 is deliberately the value a 430 pt window (the
 *    largest iPhone) already produced, so every phone renders byte-identically
 *    to the device-passed layout and only tablets change.
 *
 * 2. It was measured with `Dimensions.get('window')` at MODULE scope - i.e. at
 *    app BOOT, in whatever geometry the app launched in - and then baked into
 *    `styles.card` / `styles.cardOuter`, which some twenty render sites in this
 *    file consume. Reading the SHORT EDGE of the physical SCREEN instead of the
 *    window's current width removes the staleness rather than papering over it:
 *    `Math.min(w, h)` is unchanged when rotation swaps the two, and `screen` (as
 *    against `window`) does not shrink when an iPad enters Split View. So the
 *    card size genuinely does not depend on the moment it is read, and the
 *    stylesheet can keep holding it.
 *
 * What DOES depend on the live window - where the deck is centred and where it
 * snaps - is read from `useWindowDimensions()` at the carousel instead.
 */
const SCREEN = Dimensions.get('screen');
const BASE_W = Math.min(SCREEN.width, SCREEN.height);
/** Never wider than the largest phone produced - a card stays a card. */
const CARD_MAX_W = 280;
// Cards shrunk 7% (Booth 2026-07-15) to give the carousel vertical room — the
// Awards row had squeezed the eyebrow captions + card bottoms off-screen.
const CARD_W = Math.min(Math.round(BASE_W * 0.7 * 0.93), CARD_MAX_W);
/**
 * ⛔ THE CARD HEIGHT MUST FOLLOW THE SCREEN (owner bug report 2026-09-22).
 *
 * This was a bare `409`, and on a 375x667 phone the carousel only has about
 * 273pt of vertical room. The FlatList centres its items
 * (`contentContainerStyle: { alignItems: 'center' }`), so a card taller than
 * the row does not simply run off the bottom — it overflows EQUALLY at both
 * ends. `styles.card` has `overflow: 'hidden'`, so the result the owner
 * photographed was the first line of the title sliced in half by the top edge
 * ("Professional" above "Audio Glossary") and the OPEN GLOSSARY / OPEN LABS
 * button cut off below. The card looked like a rendering fault, and the
 * primary action on the home screen was unreachable.
 *
 * Note the history directly above: 440 was already shrunk to 409 in July for
 * this same complaint ("the Awards row had squeezed the eyebrow captions +
 * card bottoms off-screen"). A second hardcoded number would fail the same way
 * on the next screen size, so this derives from the screen instead.
 *
 * 394 is the chrome above and below the carousel — brand header, tab row,
 * "Start Learning", the dots and the bottom nav — measured off the owner's
 * screenshot (card top 279pt, row height 273pt, on a 667pt screen). 409 stays
 * the ceiling so nothing changes on the phones where it already fits: an
 * iPhone 16 Pro (852) and 15 Pro Max (932) both clear it comfortably, and the
 * floor only engages on screens shorter than any current iPhone.
 */
const SCREEN_LONG = Math.max(SCREEN.width, SCREEN.height);
const CARD_H = Math.max(260, Math.min(409, SCREEN_LONG - 394)); // was a flat 409
const CARD_GAP = 14;
/**
 * The CENTRED card among the viewable ones (toddler 2 2026-12-02). A wide
 * window (iPad landscape: card 292 of 1180) shows each neighbour 100%, so
 * `viewableItems[0]` was the LEFT neighbour: headline, shimmer, dot, "Card N"
 * and the remembered card all named the card left of centre. The neighbours
 * sit symmetrically, so the centre is the middle one; at either end of the
 * deck only the inner neighbour shows, so the end card is the centre. A phone
 * shows one card, which is that card.
 *
 * `perSide` (checker 2026-12-02): how many neighbours each side pass the
 * viewability threshold on this window (viewablePerSide). A 1280 × 800 tablet
 * shows TWO each side, so near an end the set is lopsided ([0,1,2] is card 0,
 * not 1): with it, the centre is the first viewable + perSide, or — at the
 * deck start — the last viewable − perSide. Without it, the 0/1-per-side rule.
 */
export function centredViewableIndex(
  indices: (number | null | undefined)[],
  perSide?: number,
  count?: number,
): number | null {
  const ids = indices.filter((n): n is number => n != null).sort((a, b) => a - b);
  if (ids.length === 0) return null;
  const first = ids[0];
  const last = ids[ids.length - 1];
  if (perSide === 0) return first; // a phone: exactly the old viewableItems[0]
  if (perSide != null && perSide > 0) {
    if (first > 0) return Math.min(first + perSide, last);
    if (count != null && last < count - 1) return Math.max(last - perSide, first);
  }
  if (ids.length % 2 === 1) return ids[(ids.length - 1) / 2];
  return first === 0 ? 0 : last;
}
/** Neighbours each side of the centred card that are at least `threshold`
 *  visible: the centred card spans [pad, pad + w] of the window, so the j-th
 *  neighbour shows `pad − j·gap − (j−1)·w` of its width. */
export function viewablePerSide(cardW: number, pad: number, gap: number, threshold = 0.6): number {
  if (!(cardW > 0)) return 0;
  let k = 0;
  while (k < 20) {
    const j = k + 1;
    const shown = Math.min(cardW, pad - j * gap - (j - 1) * cardW);
    if (shown / cardW < threshold) break;
    k = j;
  }
  return k;
}
/** Larger Text cap for the whole Home deck — header, chip row, captions, card
 *  titles and keys (build 32 tester; why in BRAND_MAX_FONT_SCALE, tokens.ts).
 *  The deck is fixed-height: past this the chrome pushes the card off its row. */
const HOME_MAX = BRAND_MAX_FONT_SCALE;

/**
 * TABLETS GET A BIGGER CARD (owner iPad report 2026-09-26: "fix the size issue
 * of the carousel cards in the main menu when viewed on an iPad").
 *
 * The 2026-09-13 note above capped the card at the largest PHONE width so an
 * iPad would never render a landscape card carrying portrait art. That cap
 * kept the phone card on a 1024 × 1366 screen — a 280 × 409 card floating in
 * a field of black. The fix keeps the phone card's PROPORTIONS (280 : 409)
 * and lets the card grow into the room the window actually has:
 *
 *   • height-bound: the chrome above and below the deck is the same ≈394 pt
 *     that `CARD_H` already budgets, so `windowH − 394` is the tallest card
 *     that still shows its title and its button (the 2026-09-22 bug);
 *   • width-bound: never more than 46 % of the window, so the neighbouring
 *     cards still show and the deck still reads as a deck;
 *   • capped at 720 pt tall so a 13-inch iPad does not turn a card into a
 *     poster.
 *
 * Read from `useWindowDimensions()` — NOT the physical screen — because on a
 * tablet the answer genuinely changes with rotation and Split View (landscape
 * has less height, so the card must shrink to stay whole). The stylesheet
 * keeps the phone constants; the dims are applied inline at every card site.
 *
 * ✅ NO PIXEL MOVES ON ANY PHONE: `IS_TABLET` is false below a 600 pt short
 * edge (an iPad mini's is 744; the widest phone's is 430), and the phone path
 * returns exactly the constants above.
 */
/**
 * ⛔ THE TABLET TEST AND THE PHONE CARD NOW FOLLOW THE LIVE WINDOW (owner
 * 2026-09-29, Android large-screen pass).
 *
 * `IS_TABLET` used to be `BASE_W >= 600` — the PHYSICAL SCREEN, read ONCE at
 * module scope. That holds on an iPhone and an iPad in full screen, and fails
 * on every Android large-screen shape:
 *   • a FOLDABLE keeps its JS alive across fold/unfold, so a phone booted
 *     folded kept the phone-sized card on the unfolded 673 × 841 inner
 *     screen, and one booted unfolded kept "tablet" when folded shut;
 *   • a Chromebook / desktop-mode WINDOW or an Android split-screen pane is
 *     smaller than the screen: a 400 × 700 window on a 1366 × 768 display
 *     took the tablet branch and drew a 409-pt card with 306 pt of room, so
 *     the title and OPEN button were sliced off (the 2026-09-22 defect again);
 *   • measured in the web preview (which behaves like a desktop window): the
 *     module-scope `Dimensions.get('screen')` came back empty (0) and every card
 *     rendered 0 pt wide — the whole deck collapsed into columns of letters.
 *
 * Now: tablet = `isTabletWindow` of the LIVE window (the shared rule), and the
 * phone card is sized from the live SCREEN only while the window fills it
 * (every phone, full screen — byte-identical to before), else from the live
 * WINDOW (split screen, a desktop window, a zero screen report).
 */
// The arithmetic lives in ./cardDims (pure, so a node test can drive it).
function useCardDims(): CardDims {
  const { width, height } = useWindowDimensions();
  // Read the screen LIVE (a foldable's screen changes under a running app).
  const screen = Dimensions.get('screen');
  const { bottom } = useSafeAreaInsets(); // a solid Android button bar (cardDims.ts)
  return useMemo(() => cardDimsFor(width, height, screen.width, screen.height, bottom), [width, height, screen.width, screen.height, bottom]);
}
/** The deck's card size AFTER fitting the measured carousel row (fitCardToRow,
 *  iPad landscape 2026-10-24). The screen provides it; every card reads it, so
 *  the cards, the centring pad and the snap interval agree. */
const DeckDimsContext = createContext<CardDims | null>(null);
/**
 * The line above the carousel names what the CENTRED card is for (TestFlight
 * feedback 2026-09-30: "Start learning over the labs, Measure audio over audio
 * tools, Look up a term over glossary, Begin here over the new intro to audio
 * lab, Start learning a topic over Pro Audio Safety and DAW Fundamentals,
 * Explore topics to enroll in over the study area cards" — that one became
 * "Learn About the Academy’s Curriculum" on 2026-10-23).
 */
export function deckHeadline(kind: Card['kind'] | undefined): string {
  switch (kind) {
    case 'lab':
      return 'Start Interactive Laboratories'; // owner 2026-09-30
    case 'tools':
      return 'Measure Audio';
    case 'calculators':
      return 'Calculate Audio';
    case 'careerFinder':
      return 'Find Your Audio Career';
    case 'glossary':
      return 'Look Up a Term';
    case 'enrollments':
      return 'Start Studying & Earn Credentials';
    case 'startHere':
      return 'Begin Here';
    case 'freeTopic':
    case 'comingTopic':
    case 'homeTopic':
      return 'Start Learning a Topic';
    case 'showcase':
      return 'Learn About the Academy’s Curriculum'; // owner 2026-10-23
    default:
      return 'Start Learning';
  }
}
// Session landing memory (owner 2026-07-30). These module-level vars survive
// component remounts but RESET when the app process restarts — which is exactly
// the "cold start vs in-session return" signal we need:
//  • Cold app start  → land on the DEFAULT card (Glossary for anyone without a
//    paid Home default; otherwise the paid user's chosen/last-added Home card).
//  • In-session return from a card → restore the card the user last had centered.
let sessionLanded = false;
let lastCenteredId: string | null = null;
// HOME always lands on the GLOSSARY card (Booth 2026-07-11). Found by kind at
// landing time (was a fixed index; the deck head is now [Lab][Tools][Glossary]
// after the 2026-07-26 far-left Lab move, so a hardcoded index would drift).

// AUDIO-FIELD TOPIC CARDS (owner 2026-08-10): each entry is a real audio-field
// TOPIC that gets its OWN course-card image (course-cards bucket, keyed by name)
// and represents that topic in the catalog. These are NOT "coming soon" and
// carry no timeline — for free / non-member accounts they render LOCKED behind
// membership (🔒 ACADEMY MODE), like every other paid topic. Owner is refining
// each card's image/title. The 'comingTopic' kind name is legacy; the behavior
// is a membership-locked topic card.
/**
 * Topic cards in the carousel, beyond the free tasters.
 *
 * Owner 2026-09-03: emptied. The thirteen entries that lived here rendered
 * with a "Specialization Certificate" eyebrow, and the carousel is now topic
 * cards only — no certificate, course or programme cards. Booth is adding
 * topic cards back as he chooses them, and has said this is not a gate.
 *
 * TO ADD ONE: put its name here. It renders as a locked topic card with the
 * shared course-card artwork.
 */
const FIELD_TOPICS: readonly string[] = [];
/** Showcase cards, carousel order — the owner's own left-to-right order
 *  (2026-10-27, picked on the card-order page). Each name is a CARD_IMAGE key;
 *  a name without art is skipped. Mixing & Mastering, Audio Restoration &
 *  Archiving and Acoustics Science were added 2026-09-16 so their credentials
 *  get their own menus. */
const SHOWCASE_CARDS: readonly string[] = [
  'Music Production',
  'Recording Arts',
  'Live Sound Engineering',
  'Worship Audio',
  'Architectural Acoustics',
  'DJ Production',
  'Theatrical Sound Design',
  'Podcasting & Broadcast',
  'Sound for Film & Games',
  'System Design & Maintenance',
  'Sound Reinforcement',
  'Corporate & Event AV',
  'Commercial 70V Systems',
  'Assisted Listening',
  'HiFi & Consumer Audio',
  'Audio Electronics',
  'Vehicle Audio',
  'Audio Technician',
  'Road Crew & Touring',
  'Career & Business',
  'Mixing & Mastering',
  'Audio Restoration & Archiving',
  'Acoustics Science',
];

/** Course-card art in the public `course-cards` bucket — STANDARDIZED WebP set
 *  (backend handoff 2026-07-16): filename = card_id with ':' -> '_' + '.webp',
 *  941x1672 portrait. Full map: ape_course_card_map_FINAL_STANDARDIZED_2026_07_16.json.
 *  Keys below are the CLIENT's card keys (utility cards, free<gs> tasters,
 *  field/showcase names); values are the standardized filenames. Missing →
 *  plain fallback card. */
const CARD_IMAGE: Record<string, string> = {
  tools: 'free_tools.webp',
  glossary: 'free_glossary.webp',
  lab: 'AudioLab.webp',
  /** Generic topic art — the fallback for a member Home topic card whose
   *  topic has no taster art of its own. */
  topic: 'course_intro-to-audio.webp',
  /** Start Here (2026-09-29): the owner's own card art, uploaded to the
   *  course-cards bucket as start_here.webp (941×1672). Until it lands the
   *  card shows its plain fallback style. */
  startHere: 'start_here.webp',
  /** Calculator + Career Finder cards (owner art 2026-09-30, 941×1672). */
  calculators: 'calc_lab.webp',
  careerFinder: 'career_finder.webp',
  // Free-topic taster cards, keyed `free<gs>` (v3 gs: 3060 Pro Audio Safety ·
  // 3970 DAW taster).
  free3060: 'free_safety.webp',
  free3970: 'free_daw.webp',
  // Audio-field topic cards, keyed by DISPLAY NAME (unique).
  'Assisted Listening Systems': 'topic_assist.webp',
  'Commercial 70/100V Systems': 'topic_commercial.webp',
  'Corporate AV': 'topic_corporate.webp',
  DJ: 'topic_dj.webp',
  'Architectural Audio': 'topic_architectural.webp',
  'Vehicle Audio': 'topic_vehicle.webp',
  'HiFi Consumer Audio': 'topic_hifi.webp',
  'Audio Technician': 'topic_audio-tech.webp',
  'Theatrical Sound': 'topic_theatrical.webp',
  'Audio Electronics': 'topic_audio-elect.webp',
  'Road Crew': 'topic_road-crew.webp',
  'Live Sound': 'topic_live-sound.webp',
  'Worship Sound': 'topic_worship.webp',
  // SHOWCASE cards (owner 2026-09-05) — study AREAS, deliberately not topic or
  // certificate names, over the art already in the course-cards bucket.
  'Worship Audio': 'topic_worship.webp',
  'DJ Production': 'topic_dj.webp',
  'Live Sound Engineering': 'topic_live-sound.webp',
  'Theatrical Sound Design': 'topic_theatrical.webp',
  'Music Production': 'course_music-production.webp',
  'Recording Arts': 'course_recording-arts.webp',
  'Podcasting & Broadcast': 'topic_podcast.webp',
  'Sound for Film & Games': 'topic_film.webp',
  'Sound Reinforcement': 'course_sound-reinforcement-systems.webp',
  'System Design & Maintenance': 'course_audio-system-design-and-maintenance.webp',
  'Corporate & Event AV': 'topic_corporate.webp',
  'Architectural Acoustics': 'topic_architectural.webp',
  'Commercial 70V Systems': 'topic_commercial.webp',
  'Assisted Listening': 'topic_assist.webp',
  'HiFi & Consumer Audio': 'topic_hifi.webp',
  'Road Crew & Touring': 'topic_road-crew.webp',
  'Career & Business': 'course_career-and-business.webp',
  // Owner-produced card art (2026-09-16) — uploaded to the same bucket under
  // these names; the card renders its dark fallback until the file lands.
  'Mixing & Mastering': 'area_mixing-and-mastering.webp',
  'Audio Restoration & Archiving': 'area_audio-restoration-and-archiving.webp',
  'Acoustics Science': 'area_acoustics-science.webp',
};
/** Scroll-dot color by card TYPE (Booth 2026-07-15): free = green, program =
 *  purple, topic = amber — so the dot row reads as a color-coded map of the
 *  carousel. */

// Course-select card TITLE overrides (user request 2026-07-22), keyed by the
// title as it renders. Empty since 2026-09-03: the tasters are v3 topics whose
// codified names are already correct.
const CARD_TITLE_RENAMES: Record<string, string> = {};

/** The card's title BEFORE the 2026-07-22 overrides (null for the tally card). */
function rawCardTitle(item: Card): string | null {
  switch (item.kind) {
    case 'tools':
      return 'Measurement and Analysis Tools';
    case 'glossary':
      return 'Professional Audio Glossary';
    case 'enrollments':
      return 'My Enrollments Dashboard';
    case 'lab':
      return 'Audio Fundamentals & Advanced Training Labs';
    case 'startHere':
      return 'Start Here: Your First Steps in Audio';
    case 'calculators':
      return 'Audio Calculator Laboratory';
    case 'careerFinder':
      return 'Audio Career Finder';
    case 'freeTopic':
    case 'comingTopic':
    case 'showcase':
    case 'programStub':
      return item.name;
    default:
      return null; // 'more'
  }
}

/** Display title after the card renames. */
/** Each Home card's KEY WORD, coloured gold in its title (owner 2026-10-14). */
const TITLE_KEYWORD: Partial<Record<Card['kind'], string>> = {
  lab: 'Labs',
  calculators: 'Calculator',
  tools: 'Tools',
  glossary: 'Glossary',
  enrollments: 'Enrollments',
  careerFinder: 'Career Finder',
  startHere: 'First Steps\nin Audio', // gold across the line break (owner 2026-10-23)
};
/** The title text with its key word wrapped in gold (plain when the word is absent). */
function keyedTitle(text: string, kind: Card['kind']): ReactNode {
  const kw = TITLE_KEYWORD[kind];
  const at = kw ? text.lastIndexOf(kw) : -1;
  if (!kw || at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <Text style={styles.cardTitleKey} maxFontSizeMultiplier={HOME_MAX}>{kw}</Text>
      {text.slice(at + kw.length)}
    </>
  );
}

function displayCardTitle(item: Card): string {
  const raw = rawCardTitle(item) ?? '';
  return CARD_TITLE_RENAMES[raw] ?? raw;
}

function dotColorFor(card: Card): string {
  switch (card.kind) {
    case 'glossary':
      return '#5bb0ff'; // the Glossary card's blue frame (owner 2026-10-16)
    case 'enrollments':
      return colors.textPrimary; // the Enrollments card's off-white frame (owner 2026-10-16)
    case 'tools':
    case 'lab':
    case 'startHere':
    case 'careerFinder':
    case 'freeTopic':
      return colors.green; // free / included
    case 'calculators':
      return colors.purple; // the calculators' purple theme
    case 'comingTopic':
    case 'showcase':
      return colors.amber; // standalone topic / study-area showcase
    case 'programStub':
      return colors.purple; // purple program placeholder
    case 'homeTopic':
      return colors.purple; // user-placed Home topic
    case 'homeBundle':
      return card.bundleKind === 'cert' ? colors.blue : card.bundleKind === 'subject' ? colors.amber : colors.purple; // Home bundle
    case 'more':
      return colors.textSubAlt; // the tally card
    default:
      return colors.textMuted;
  }
}

/** The Audio Fundamentals lab-proxy achievement (mirrors DashboardScreen). */
const LAB_PROXY_GS = 3081;
/** Prerequisite topics kept OFF the carousel.
 *
 *  Owner 2026-09-05 hid all four ("only include Pro Audio Safety from the
 *  prereqs"). Owner 2026-09-17 brought gs3970 BACK: DAW Fundamentals & Session
 *  Management is free in exactly the way Pro Audio Safety is, and carries its
 *  own card beside it. The remaining two stay enrolled and studyable, just not
 *  advertised here. */
const CAROUSEL_HIDDEN_PREREQ_GS: readonly number[] = [3070, 4370];

/** The Enrollments first-run cue (after Explore, until the first enrolment) —
 *  moved from the removed green ENROLLMENTS button to the card's button
 *  (owner 2026-10-14). Its own component so the hook is not conditional. */
function EnrollmentsCue() {
  const attract = useHomeAttract();
  return <AttractRing active={attract.enrollments} variant="green" />;
}

/** MY ENROLLMENTS card art (owner 2026-10-14) — bundled, see the card. */
const ENROLLMENTS_CARD_ART = require('../../../assets/home-cards/enrollments_card.webp');
/** Study-area art shipped IN the app (owner 2026-10-23: new Commercial 70V
 *  art). Bundled rather than re-uploaded: the bucket's files are cached
 *  `immutable` for a year by URL, so a same-name replacement would never
 *  reach a phone that already has the old one. Wins over CARD_IMAGE; the
 *  image is the owner's, unprocessed, under the same wash as every card. */
const SHOWCASE_LOCAL_ART: Record<string, number> = {
  'Commercial 70V Systems': require('../../../assets/home-cards/area_commercial-70v.webp'), // owner 2026-11-06: the meeting room, replacing the restaurant
  'Vehicle Audio': require('../../../assets/home-cards/area_vehicle-audio.webp'), // owner 2026-10-23
  // Owner 2026-10-24: replaces course_music-production.webp (its AI-drawn piano
  // keyboard had the wrong black-key layout).
  'Music Production': require('../../../assets/home-cards/area_music-production.webp'),
  // Owner 2026-11-24: new art for both cards (his 941x1672 originals, re-encoded only).
  'Audio Electronics': require('../../../assets/home-cards/area_audio-electronics.jpg'),
  'System Design & Maintenance': require('../../../assets/home-cards/area_system-design-and-maintenance.jpg'),
};
/** Topic-card art shipped IN the app, keyed like CARD_IMAGE (same reason as
 *  SHOWCASE_LOCAL_ART). Owner 2026-10-24: new DAW Fundamentals & Session
 *  Management art — the bucket's free_daw.webp had AI piano-keyboard errors. */
const LOCAL_CARD_ART: Record<string, number> = {
  free3970: require('../../../assets/home-cards/topic_daw-fundamentals.webp'),
};
/** Bundled art when the app ships it, else the bucket image (CardArt). */
function CardArtOrLocal({ local, uri, style, imageStyle, children }: {
  local: number | undefined;
  uri: string | null;
  style: ComponentProps<typeof ImageBackground>['style'];
  imageStyle: ComponentProps<typeof ImageBackground>['imageStyle'];
  children: ReactNode;
}) {
  return local ? (
    <ImageBackground source={local} style={style} imageStyle={imageStyle}>
      {children}
    </ImageBackground>
  ) : (
    <CardArt uri={uri} style={style} imageStyle={imageStyle}>
      {children}
    </CardArt>
  );
}

function cardImageUrl(key: string): string | null {
  const f = CARD_IMAGE[key];
  return f ? `${SUPABASE_URL}/storage/v1/object/public/course-cards/${encodeURIComponent(f)}` : null;
}

// Warm the image cache once, up front, so cards paint fast on the carousel
// instead of streaming in as you swipe (Booth 2026-07-11). Distinct filenames
// only (many keys reuse the same art).
// STAGGERED (owner report 2026-09-05, cards showing a placeholder): this used
// to fire all 26 downloads (3.2 MB) at once at boot, and on iOS the bucket's
// `Cache-Control: no-cache` meant they were re-fetched EVERY launch — so the
// visible cards' own requests queued behind the storm on a weak connection and
// sat on their dark fallback. Now: the five cards the carousel opens on (lab,
// tools, glossary, the two free tasters) warm immediately; everything else
// warms 3 s later, one request every 250 ms, so it never competes with what is
// on screen. CardArt's force-cache keeps a warmed image usable across launches.
let cardArtWarmed = false;
const WARM_FIRST_KEYS = ['lab', 'tools', 'calculators', 'glossary', 'careerFinder', 'startHere'];
/** Exported for Splash (perf hunt 2026-10-03): a signed-in launch starts the
 *  warm-up during the intro hold, so Home lands on cards already in memory.
 *  Idempotent — Home's own call is then a no-op. */
export function warmCardArt() {
  if (cardArtWarmed) return;
  cardArtWarmed = true;
  const first: string[] = [];
  const rest: string[] = [];
  const seen = new Set<string>();
  for (const k of Object.keys(CARD_IMAGE)) {
    const u = cardImageUrl(k);
    if (!u || seen.has(u)) continue;
    seen.add(u);
    (WARM_FIRST_KEYS.includes(k) || k.startsWith('free') ? first : rest).push(u);
  }
  // Into the cache CardArt actually READS (perf hunt 2026-10-03): RN's
  // Image.prefetch filled a cache expo-image never looks at, so every card
  // downloaded twice — see cardArtPrefetch.ts.
  first.forEach((u) => prefetchCardArt(u));
  rest.forEach((u, i) => {
    setTimeout(() => prefetchCardArt(u), 3000 + i * 250);
  });
}

// ── Featured-card shimmer (owner 2026-08-16) ─────────────────────────────────
// Every 13s the HOME-POSITIONED (centered) card gets one soft light-sweep along
// its border — a subtle "this is the featured card" cue, not a spotlight. A thin
// Skia rounded-rect stroke carries a sweep gradient that is transparent except
// for a short warm-white tail; one eased revolution, faded in/out, then dark
// until the next pass. Decorative only: skipped under reduce-motion, invisible
// to the screen reader, and taps pass straight through.
const SHIMMER_EVERY_MS = 37000; // owner 2026-08-16: one pass every 37s
/** Fraction of the border the light travels per pass (owner 2026-08-16: a 97%
 *  arc from the lower-left corner). */
const SHIMMER_ARC = 0.97;
// Owner 2026-08-16: trace slowed 13% (1480 → ~1670ms). The envelope points are
// all pass-relative, so they stretch with it.
const SHIMMER_SWEEP_MS = 1670;
// Intensity envelope (owner 2026-08-16): fade IN over the first 17% of the
// pass; hold; fade OUT starting at 67% of the pass, reaching 0% brightness at
// 99% — all times relative to the pass.
const SHIMMER_FADE_IN = 0.17;
const SHIMMER_FADE_OUT_START = 0.67;
const SHIMMER_FADE_OUT_END = 0.99;
/** Master dim (owner 2026-08-16): the WHOLE trace 57% dimmer. */
const SHIMMER_MASTER = 0.43;
function CardShimmer({ active, dims }: { active: boolean; dims: CardDims }) {
  const { w: cw, h: chh } = dims;
  /** Sweep angle of the card's lower-left corner (start of the pass). */
  const startRad = Math.PI - Math.atan2(chh, cw);
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((v) => {
      if (live) setReduceMotion(v);
    });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      live = false;
      sub.remove();
    };
  }, []);

  // ⛔ LOW-LIGHT GATE (bug pass 3 2026-09-30): the featured-card sweep kept
  // lighting up every 37 s in Low-Light Production Mode, where nothing may
  // draw attention to itself unbidden (AttractCue / LoadPill / LabScopeSweep).
  const suppressed = useOverlaysSuppressed();
  // ⛔ THE APP'S OWN SWITCH (P10b 2026-10-02): `reduceMotion` above is only
  // the PHONE's flag, so Settings → Reduce animations never stopped this
  // sweep. The shared decorative gate carries the app toggle (subscribed).
  const decorative = useDecorativeMotion();
  // ⛔ AND NOT WHILE HOME IS COVERED (hunt 6, 2026-10-03): Home stays mounted
  // under every tab and pushed screen, so the sweep kept firing every
  // SHIMMER_EVERY_MS on a screen nobody could see — the LabScopeSweep /
  // Explore-hub "stops off screen" rule, missed here.
  const focused = useIsFocused();
  const off = reduceMotion || suppressed || !decorative || !focused;

  const angle = useSharedValue(0); // sweep rotation, 0..2π
  const glow = useSharedValue(0); // stroke opacity envelope

  useEffect(() => {
    if (!active || off) {
      glow.value = 0;
      return;
    }
    const run = () => {
      angle.value = 0;
      angle.value = withTiming(SHIMMER_ARC * 2 * Math.PI, { duration: SHIMMER_SWEEP_MS, easing: Easing.inOut(Easing.cubic) });
      // Intensity envelope (owner 2026-08-16): fade in over the first 17% of
      // the pass, hold the (master-dimmed) level until 67%, then fade out to
      // 0% brightness by 99% of the pass.
      glow.value = 0;
      glow.value = withSequence(
        withTiming(SHIMMER_MASTER, { duration: SHIMMER_SWEEP_MS * SHIMMER_FADE_IN, easing: Easing.out(Easing.quad) }),
        withTiming(SHIMMER_MASTER, { duration: SHIMMER_SWEEP_MS * (SHIMMER_FADE_OUT_START - SHIMMER_FADE_IN) }),
        withTiming(0, {
          duration: SHIMMER_SWEEP_MS * (SHIMMER_FADE_OUT_END - SHIMMER_FADE_OUT_START),
          easing: Easing.in(Easing.quad),
        }),
      );
    };
    const first = setTimeout(run, 1200); // settle first, shimmer shortly after landing
    const iv = setInterval(run, SHIMMER_EVERY_MS);
    return () => {
      clearTimeout(first);
      clearInterval(iv);
      glow.value = 0;
    };
  }, [active, off, angle, glow]);

  // Start the pass at the LOWER-LEFT corner (owner 2026-08-16), travelling
  // clockwise — up the left edge, across the top, down the right. The corner's
  // sweep angle in screen coords (y down): π − atan(CARD_H/CARD_W).
  const transform = useDerivedValue(() => [{ rotate: angle.value + startRad }], [startRad]);

  if (!active || off) return null;
  return (
    <Canvas
      pointerEvents="none"
      // style.pointerEvents too: on RN-web the Skia Canvas ignores the legacy
      // prop, so the shimmer swallowed every tap on the CENTERED card's own
      // button (Bug+Hater night E2-01). Native honors the prop; both are kept.
      style={{ position: 'absolute', left: 0, bottom: 0, width: cw, height: chh, pointerEvents: 'none' }}
    >
      <Group opacity={glow}>
        <RoundedRect x={0.75} y={0.75} width={cw - 1.5} height={chh - 1.5} r={15.5} style="stroke" strokeWidth={1.6}>
          <SweepGradient
            c={vec(cw / 2, chh / 2)}
            origin={vec(cw / 2, chh / 2)}
            transform={transform}
            // Mostly transparent ring; a short warm tail rising to a soft
            // white head just behind the sweep point, then a crisp cutoff.
            colors={[
              'rgba(255,224,168,0)',
              'rgba(255,224,168,0)',
              'rgba(255,220,160,0.28)',
              'rgba(255,240,208,0.78)',
              'rgba(255,252,240,0.92)',
              'rgba(255,224,168,0)',
            ]}
            positions={[0, 0.66, 0.85, 0.955, 0.985, 1]}
          />
        </RoundedRect>
      </Group>
    </Canvas>
  );
}

/**
 * A card's caption above the frame, ALWAYS one line (small-screen pass
 * 2026-09-30): "FREE · NEW TO AUDIO? (BEG LEVEL)" wrapped to two clipped lines
 * on a 360-wide Android phone. The house 2.2 letter-spacing tightens to fit
 * the card width (estimate: Oswald SemiBold 12 ≈ 6.1 pt a glyph), and on
 * native the font may shrink a little more if a device font runs wide.
 */
function Eyebrow({ text, color, w }: { text: string; color: string; w: number }) {
  const n = Math.max(1, text.length);
  const avail = w - 8;
  const ls = Math.max(0.3, Math.min(2.2, (avail - n * 6.1) / Math.max(1, n - 1)));
  return (
    <Text style={[styles.cardAboveText, { color, letterSpacing: ls }]} maxFontSizeMultiplier={HOME_MAX} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
      {text}
    </Text>
  );
}

/** One carousel card — full-bleed art (when available) + gradient + overlay. */
function CourseCardView({
  item,
  onOpenGlossary,
  onOpenTools,
  onOpenLab,
  onOpenStartHere,
  onOpenCalculators,
  onOpenCareerFinder,
  onOpenEnrollments,
  onOpenPublic,
  onLockedPress,
  onOpenMore,
  onOpenShowcase,
  onOpenTopic,
  onOpenBundle,
  academy,
}: {
  item: Card;
  onOpenGlossary: () => void;
  onOpenTools: () => void;
  /** Open the Ear Training & Critical Listening Lab (Phase 1 SHELL). */
  onOpenLab: () => void;
  /** Open Start Here: Your First Steps in Audio (free, guests included). */
  onOpenStartHere: () => void;
  /** Open the Audio Calculator Laboratory. */
  onOpenCalculators: () => void;
  /** Open the Audio Career Finder. */
  onOpenCareerFinder: () => void;
  /** Open My Enrollments Dashboard (the Enrollments page of the pager). */
  onOpenEnrollments: () => void;
  /** CM6: open a public course → its commercial dashboard. `isFreeTopic` marks
   *  the free-topic taster cards, which a guest may open (paid cards are gated). */
  onOpenPublic: (order: number, isFreeTopic?: boolean, focusGs?: number) => void;
  /** CM2/CM3: academy-locked tap → the upgrade surface. */
  onLockedPress: () => void;
  /** The "+ XX other" tally card → open the full Curriculum. */
  onOpenMore: () => void;
  /** Showcase card key → the curriculum browser. */
  /** EXPLORE on a Study Area card — opens that area's credential picker. */
  onOpenShowcase: (area: string) => void;
  /** A user-placed Home topic card → open study for that topic gs (2026-07-22). */
  onOpenTopic: (gs: number) => void;
  /** A user-placed Home bundle card → load its topics + study (2026-07-22). */
  onOpenBundle: (key: string, topics: number[]) => void;
  /** Academy mode signal — drives the Home-Setup deck + locked-tap behavior. */
  academy: boolean;
}) {
  // CM3: the card RENDERS entitlement capabilities (server-owned once live) —
  // it never decides them.
  const { caps } = useEntitlement();
  // "Free" / membership copy and the 🔒 ACADEMY MODE sell only once a read has
  // actually PRODUCED a non-member tier (tier sweep 2026-10-03). `!isMember`
  // alone also matched the boot window and a member whose membership read
  // FAILED (no remembered tier) — they were marketed the membership they hold.
  const upsell = useUpsellAllowed();
  const ownDims = useCardDims();
  const cd = useContext(DeckDimsContext) ?? ownDims;

  // "+ XX other" tally card — its own compact look, far right of the deck.
  // (After the hook above so hook order stays stable.)
  if (item.kind === 'more') {
    return (
      <View style={[styles.cardOuter, cd.outer]}>
        <View style={styles.cardAbove}>
          <Eyebrow color={'#5bb0ff'} w={cd.w} text={'SPECIALIZATION CERTIFICATES'} />
          <View style={[styles.cardAboveRule, { backgroundColor: '#5bb0ff' }]} />
        </View>
        <Pressable
          style={[styles.card, cd.card, styles.moreCard]}
          onPress={onOpenMore}
          accessibilityRole="button"
          accessibilityLabel={`Plus ${item.count} other certificates — view certificates`}
        >
          <Text style={styles.moreCount} maxFontSizeMultiplier={HOME_MAX}>+{item.count}</Text>
          <Text style={styles.moreLabel} maxFontSizeMultiplier={HOME_MAX}>OTHER SPECIALIZATION CERTIFICATES AVAILABLE</Text>
          <View style={{ height: 14 }} />
          <Text style={styles.moreCta} maxFontSizeMultiplier={HOME_MAX}>VIEW CERTIFICATES ›</Text>
        </Pressable>
      </View>
    );
  }


  // Purple PROGRAM placeholder card (owner 2026-08-01) — a finalized program
  // slot with no public course/content yet. Renders exactly like the other
  // Professional Program Certificate cards but always locked; art fills in later
  // via CARD_IMAGE[item.id]. Tapping raises the membership prompt.
  if (item.kind === 'programStub') {
    const stubUrl = cardImageUrl(item.id);
    // An academy MEMBER already has access — the stub is just unreleased content,
    // so don't upsell them the membership they hold (owner launch-triage). Members
    // see "COMING SOON"; non-members keep the "ACADEMY MODE" → paywall path.
    // Tier sweep 2026-10-03: the paywall path only for a KNOWN non-member
    // (`upsell`); a member, the boot window and a failed read get COMING SOON.
    const onStubPress = upsell
      ? onLockedPress
      : () => notify('Coming soon', `${item.name} is on the way — it'll appear here when it's ready.`);
    const stubInner = (
      <>
        <LinearGradient
          colors={['rgba(8,8,10,0.55)', 'rgba(8,8,10,0)', 'rgba(8,8,10,0.45)', 'rgba(8,8,10,0.95)']}
          locations={[0, 0.3, 0.58, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.lockTint} />
        <View>
          <Text style={styles.cardTitle} maxFontSizeMultiplier={HOME_MAX}>{item.name}</Text>
        </View>
        <View style={{ alignItems: 'center' }}>
          <View style={{ width: cd.btnW }}>
            <GlassButton maxFontSizeMultiplier={HOME_MAX}
              label={upsell ? '🔒 MEMBERSHIP' : 'CAN’T LOAD'}
              tint="steel"
              height={50}
              fontSize={13}
              onPress={onStubPress}
            />
          </View>
        </View>
      </>
    );
    return (
      <View style={[styles.cardOuter, cd.outer]}>
        <View style={styles.cardAbove}>
          <Eyebrow color={'#c4a2ff'} w={cd.w} text={'Professional Program Certificate'} />
          <View style={[styles.cardAboveRule, { backgroundColor: '#c4a2ff' }]} />
        </View>
        {/* Not announced as a button — same reason as the other cards: it
            wrapped the "ACADEMY MODE" key's own <button>. The title above still
            reads as text and the key still announces itself, so nothing is
            lost and the nesting is gone. */}
        <Pressable onPress={onStubPress} accessible={false}>
        {stubUrl ? (
          <CardArt
            uri={stubUrl}
            style={[styles.card, cd.card, { borderColor: 'rgba(196,162,255,.65)' }]}
            imageStyle={[styles.cardImg, { opacity: 0.7 }]}
          >
            {stubInner}
          </CardArt>
        ) : (
          <View style={[styles.card, cd.card, styles.cardNoImg, { borderColor: 'rgba(196,162,255,.65)' }]}>{stubInner}</View>
        )}
        </Pressable>
      </View>
    );
  }

  // User-placed HOME topic card (paid Home customizer, user request 2026-07-22)
  // — a simple filled card with the book icon; tap opens study for that topic.
  if (item.kind === 'homeTopic') {
    // ART (owner 2026-09-05): this card used to be a plain filled tile with a
    // book icon — on the member Home deck, "Pro Audio Safety" and "DAW Skills"
    // therefore looked like broken image placeholders next to the image-backed
    // Lab / Tools / Glossary cards. It now carries real art like every other
    // card: the topic's own taster art where it exists (free3060 / free3970),
    // otherwise the generic topic art, so no topic card is ever bare.
    const topicArt = cardImageUrl(`free${item.gs}`) ?? cardImageUrl('topic');
    return (
      <View style={[styles.cardOuter, cd.outer]}>
        <View style={styles.cardAbove}>
          <Eyebrow color={'#c4a2ff'} w={cd.w} text={'MY TOPIC'} />
          <View style={[styles.cardAboveRule, { backgroundColor: '#c4a2ff' }]} />
        </View>
        <Pressable onPress={() => onOpenTopic(item.gs)} accessibilityRole="button" accessibilityLabel={`Study ${item.name}`}>
          <CardArtOrLocal local={LOCAL_CARD_ART[`free${item.gs}`]} uri={topicArt} style={[styles.card, cd.card, { borderColor: 'rgba(196,162,255,.65)' }]} imageStyle={styles.cardImg}>
            <LinearGradient
              colors={['rgba(8,8,10,0.55)', 'rgba(8,8,10,0)', 'rgba(8,8,10,0.45)', 'rgba(8,8,10,0.95)']}
              locations={[0, 0.3, 0.58, 1]}
              style={StyleSheet.absoluteFill}
            />
            <View>
              <Text style={styles.cardTitle} maxFontSizeMultiplier={HOME_MAX}>{item.name}</Text>
              {item.subject ? <Text style={styles.homeTopicSubject} maxFontSizeMultiplier={HOME_MAX}>{item.subject}</Text> : null}
            </View>
            <View style={{ alignItems: 'center' }}>
              <Text style={styles.homeTopicCta} maxFontSizeMultiplier={HOME_MAX}>STUDY ›</Text>
            </View>
          </CardArtOrLocal>
        </Pressable>
      </View>
    );
  }

  // User-placed HOME cert/program BUNDLE card (user request 2026-07-22) — one
  // card for the whole cert/program; tapping loads its topics + opens study.
  if (item.kind === 'homeBundle') {
    const cert = item.bundleKind === 'cert';
    const subject = item.bundleKind === 'subject';
    const tint = cert ? '#5bb0ff' : subject ? '#ffc64d' : '#c4a2ff';
    const label = cert ? 'CERTIFICATE' : subject ? 'SUBJECT' : 'PROGRAM';
    const bg = cert ? '#0e1a26' : subject ? '#1c1708' : '#161225';
    return (
      <View style={[styles.cardOuter, cd.outer]}>
        <View style={styles.cardAbove}>
          <Eyebrow color={tint} w={cd.w} text={label} />
          <View style={[styles.cardAboveRule, { backgroundColor: tint }]} />
        </View>
        <Pressable
          style={[styles.card, cd.card, styles.homeTopicCard, { borderColor: tint, backgroundColor: bg }]}
          onPress={() => onOpenBundle(item.bundleKey, item.topics)}
          accessibilityRole="button"
          accessibilityLabel={`Open ${item.name}`}
        >
          <BookIcon color={tint} filled size={54} />
          <Text style={styles.homeTopicName} maxFontSizeMultiplier={HOME_MAX}>{item.name}</Text>
          <Text style={styles.homeTopicSubject} maxFontSizeMultiplier={HOME_MAX}>{item.topics.length} topics</Text>
          <View style={{ height: 12 }} />
          <Text style={[styles.homeTopicCta, { color: tint }]} maxFontSizeMultiplier={HOME_MAX}>LOAD & STUDY ›</Text>
        </Pressable>
      </View>
    );
  }
  // Ear Training & Critical Listening Lab (Phase 1 SHELL) — pinned card with a
  // simple themed treatment (no external art; ear-training GREEN + a headphones
  // motif); tap opens the Lab route. Rendered like the other self-contained
  // pinned cards (more / homeTopic) rather than the image-backed tools/glossary.
  if (item.kind === 'lab') {
    // Image-backed card (AudioLab.webp in course-cards) matching tools/glossary:
    // art + legibility scrim + title + green OPEN LAB key (user request 2026-07-26).
    const labUrl = cardImageUrl('lab');
    return (
      <View style={[styles.cardOuter, cd.outer]}>
        <View style={styles.cardAbove}>
          {/* Owner 2026-09-17: this card's eyebrow is no longer the same
              sentence as Tools and Glossary. Those two are free outright; the
              labs are free to START — the Fundamentals core opens to everyone
              and the Advanced labs come with membership — so the wording says
              that rather than implying the whole shelf is included. */}
          {/* Members never see "free" marketing (owner 2026-09-29): it tells a
              free user what membership adds, and only points out to a member
              what they could have had for nothing. */}
          <Eyebrow color={'#5bff85'} w={cd.w} text={upsell ? 'FREE: TRAINING LABS' : 'TRAINING LABS'} />
          <View style={[styles.cardAboveRule, { backgroundColor: '#5bff85' }]} />
        </View>
        {/* Whole-card tap, but NOT announced as a button: the real button is
            the OPEN LAB key inside. Giving this wrapper accessibilityRole
            "button" made react-native-web render a <button> around another
            <button> (invalid HTML, and React logs a hydration error), and its
            accessibilityLabel REPLACED the children — so a screen reader heard
            one vague "… — open" and never learned an OPEN LAB button existed.
            As a plain touch target it renders a <div>, the inner key keeps its
            own label, and the large tap area survives. */}
        <Pressable onPress={onOpenLab} accessible={false}>
        <CardArt
          uri={labUrl}
          style={[styles.card, cd.card, { borderColor: 'rgba(55,224,95,.6)' }]}
          imageStyle={styles.cardImg}
        >
          <LinearGradient
            colors={['rgba(8,8,10,0.55)', 'rgba(8,8,10,0)', 'rgba(8,8,10,0.45)', 'rgba(8,8,10,0.95)']}
            locations={[0, 0.3, 0.58, 1]}
            style={StyleSheet.absoluteFill}
          />
          <View>
            <Text style={styles.cardTitle} maxFontSizeMultiplier={HOME_MAX}>{keyedTitle('Audio Fundamentals & Advanced Training Labs', 'lab')}</Text>
          </View>
          <View style={{ alignItems: 'center' }}>
            <View style={{ width: cd.btnW }}>
              {/* Plural (owner 2026-09-17): the card opens a shelf of labs. */}
              <GlassButton maxFontSizeMultiplier={HOME_MAX} label="OPEN LABS" tint="green" height={50} onPress={onOpenLab} />
            </View>
          </View>
        </CardArt>
        </Pressable>
      </View>
    );
  }
  // START HERE (owner 2026-09-29): the free beginner experience. Same
  // image-backed card language as the lab card; green = free, like the tasters.
  if (item.kind === 'startHere') {
    const startUrl = cardImageUrl('startHere');
    const startInner = (
      <>
        <LinearGradient
          // A little more wash than the other cards (owner 2026-10-27): this art
          // is brighter, so it stood out from the rest of the row.
          colors={['rgba(8,8,10,0.66)', 'rgba(8,8,10,0.16)', 'rgba(8,8,10,0.56)', 'rgba(8,8,10,0.95)']}
          locations={[0, 0.3, 0.58, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View>
          {/* Owner 2026-10-23: three lines — Your First Steps / in Audio / Start Here. */}
          <Text style={styles.cardTitle} maxFontSizeMultiplier={HOME_MAX}>{keyedTitle('Your First Steps\nin Audio\nStart Here', 'startHere')}</Text>
        </View>
        <View style={{ alignItems: 'center' }}>
          <View style={{ width: cd.btnW }}>
            <GlassButton maxFontSizeMultiplier={HOME_MAX} label="START HERE" tint="green" height={50} onPress={onOpenStartHere} />
          </View>
        </View>
      </>
    );
    return (
      <View style={[styles.cardOuter, cd.outer]}>
        <View style={styles.cardAbove}>
          <Eyebrow color={'#5bff85'} w={cd.w} text={upsell ? 'FREE: NEW TO AUDIO? (BEG LEVEL)' : 'NEW TO AUDIO? (BEG LEVEL)'} />
          <View style={[styles.cardAboveRule, { backgroundColor: '#5bff85' }]} />
        </View>
        {/* Whole-card tap without a button role — the START HERE key inside is
            the real button (same reason as the lab card above). */}
        <Pressable onPress={onOpenStartHere} accessible={false}>
          {startUrl ? (
            <CardArt uri={startUrl} style={[styles.card, cd.card, { borderColor: 'rgba(55,224,95,.6)' }]} imageStyle={styles.cardImg}>
              {startInner}
            </CardArt>
          ) : (
            <View style={[styles.card, cd.card, styles.cardNoImg, { borderColor: 'rgba(55,224,95,.6)' }]}>{startInner}</View>
          )}
        </Pressable>
      </View>
    );
  }
  // CALCULATORS + CAREER FINDER (owner 2026-09-30): each its own card, same
  // image-backed language as Start Here. Calculators wear the calculators'
  // PURPLE; the Career Finder GREEN (free). Owner art: calc_lab.webp /
  // career_finder.webp in the course-cards bucket.
  // MY ENROLLMENTS (owner 2026-10-14) — same image-backed language as the
  // Calculators / Career Finder cards, Enrollments GREEN. The art ships inside
  // the app (assets/home-cards) rather than the course-cards bucket: an upload
  // is a publish, and none happens while a store build is in review (D74).
  if (item.kind === 'enrollments') {
    const color = '#5bff85';
    // Off-white frame (owner 2026-10-16: frame only — the eyebrow, title and
    // OPEN ENROLLMENTS button keep their colours). Its carousel dot matches.
    const border = 'rgba(240,240,240,.6)';
    const inner = (
      <>
        <LinearGradient
          colors={['rgba(8,8,10,0.55)', 'rgba(8,8,10,0)', 'rgba(8,8,10,0.45)', 'rgba(8,8,10,0.95)']}
          locations={[0, 0.3, 0.58, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View>
          <Text style={styles.cardTitle} maxFontSizeMultiplier={HOME_MAX}>{keyedTitle(displayCardTitle(item), item.kind)}</Text>
        </View>
        <View style={{ alignItems: 'center' }}>
          <View style={{ width: cd.btnW }}>
            {/* The first-run "open your enrollments" cue the green button used to carry. */}
            <EnrollmentsCue />
            <GlassButton maxFontSizeMultiplier={HOME_MAX}
              label="OPEN ENROLLMENTS"
              tint="green"
              height={50}
              fontSize={13}
              onPress={onOpenEnrollments}
            />
          </View>
        </View>
      </>
    );
    return (
      <View style={[styles.cardOuter, cd.outer]}>
        <View style={styles.cardAbove}>
          <Eyebrow color={color} w={cd.w} text={upsell ? 'FREE: SET UP WHAT YOU STUDY' : 'SET UP WHAT YOU STUDY'} />
          <View style={[styles.cardAboveRule, { backgroundColor: color }]} />
        </View>
        <Pressable onPress={onOpenEnrollments} accessible={false}>
          <ImageBackground source={ENROLLMENTS_CARD_ART} style={[styles.card, cd.card, { borderColor: border }]} imageStyle={styles.cardImg}>
            {inner}
          </ImageBackground>
        </Pressable>
      </View>
    );
  }
  if (item.kind === 'calculators' || item.kind === 'careerFinder') {
    const calc = item.kind === 'calculators';
    const url = cardImageUrl(item.kind);
    const color = calc ? '#c4a2ff' : '#5bff85';
    const border = calc ? 'rgba(150,90,220,.6)' : 'rgba(55,224,95,.6)';
    // Calculators read like the Glossary / Tools cards (owner 2026-10-16):
    // "INCLUDED FOR EVERYONE" — members still get the plain name (no
    // free/included copy to members, owner 2026-09-29).
    // Owner 2026-11-22: green and purple tiles read "FREE: …" for guests and free users (members: plain names).
    const eyebrow = calc ? (upsell ? 'FREE: AUDIO CALCULATORS' : 'AUDIO CALCULATORS') : upsell ? 'FREE: CAREER DISCOVERY' : 'CAREER DISCOVERY';
    const onPress = calc ? onOpenCalculators : onOpenCareerFinder;
    const inner = (
      <>
        <LinearGradient
          // The Calculators art (owner 2026-10-27) gets a lighter wash: the
          // standard one deepened its purple stage light too much. Frame,
          // eyebrow and button are unchanged.
          colors={
            calc
              ? ['rgba(8,8,10,0.49)', 'rgba(8,8,10,0)', 'rgba(8,8,10,0.36)', 'rgba(8,8,10,0.91)']
              : ['rgba(8,8,10,0.55)', 'rgba(8,8,10,0)', 'rgba(8,8,10,0.45)', 'rgba(8,8,10,0.95)']
          }
          locations={[0, 0.3, 0.58, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View>
          <Text style={styles.cardTitle} maxFontSizeMultiplier={HOME_MAX}>{keyedTitle(displayCardTitle(item), item.kind)}</Text>
        </View>
        <View style={{ alignItems: 'center' }}>
          <View style={{ width: cd.btnW }}>
            <GlassButton maxFontSizeMultiplier={HOME_MAX}
              label={calc ? 'OPEN CALCULATORS' : 'OPEN CAREER FINDER'}
              tint={calc ? 'purple' : 'green'}
              height={50}
              fontSize={13}
              onPress={onPress}
            />
          </View>
        </View>
      </>
    );
    return (
      <View style={[styles.cardOuter, cd.outer]}>
        <View style={styles.cardAbove}>
          <Eyebrow color={color} w={cd.w} text={eyebrow} />
          <View style={[styles.cardAboveRule, { backgroundColor: color }]} />
        </View>
        {/* Whole-card tap without a button role — the key inside is the real
            button (same reason as the lab card above). */}
        <Pressable onPress={onPress} accessible={false}>
          {url ? (
            <CardArt uri={url} style={[styles.card, cd.card, { borderColor: border }]} imageStyle={styles.cardImg}>
              {inner}
            </CardArt>
          ) : (
            <View style={[styles.card, cd.card, styles.cardNoImg, { borderColor: border }]}>{inner}</View>
          )}
        </Pressable>
      </View>
    );
  }
  // SHOWCASE (owner 2026-09-05): an advertisement for an area of study, in
  // full colour for everyone — it tempts, it does not gate. EXPLORE (owner
  // 2026-09-16) opens the area's certificate/program picker — or the single
  // credential's popup when there is only one (StudyAreaExplore).
  if (item.kind === 'showcase') {
    const showUrl = cardImageUrl(item.name);
    const localArt = SHOWCASE_LOCAL_ART[item.name];
    const openArea = () => onOpenShowcase(item.name);
    const showBody = (
      <>
        {/* The legibility wash, on every study-area card — bundled art too
            (owner 2026-10-23, the warmer 70V art: "Same art WITH the wash the
            other cards get"). */}
        <LinearGradient
          colors={['rgba(8,8,10,0.55)', 'rgba(8,8,10,0)', 'rgba(8,8,10,0.45)', 'rgba(8,8,10,0.95)']}
          locations={[0, 0.3, 0.58, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View>
          <Text style={styles.cardTitle} maxFontSizeMultiplier={HOME_MAX}>{item.name}</Text>
        </View>
        <View style={{ alignItems: 'center' }}>
          <View style={{ width: cd.btnW }}>
            <GlassButton maxFontSizeMultiplier={HOME_MAX} label="CERTIFICATES & PROGRAMS ›" tint="gold" height={50} fontSize={13} onPress={openArea} />
          </View>
        </View>
      </>
    );
    return (
      <View style={[styles.cardOuter, cd.outer]}>
        <View style={styles.cardAbove}>
          {/* Owner 2026-10-23: the line above the card says what it opens (was
              "STUDY AREA"); the same subtitle inside the card is gone. */}
          <Eyebrow color={'#ffc64d'} w={cd.w} text={'Explore Certificates & Programs'} />
          <View style={[styles.cardAboveRule, { backgroundColor: '#ffc64d' }]} />
        </View>
        <Pressable onPress={openArea} accessible={false}>
          {localArt ? (
            <ImageBackground source={localArt} style={[styles.card, cd.card, { borderColor: 'rgba(255,198,77,.55)' }]} imageStyle={styles.cardImg}>
              {showBody}
            </ImageBackground>
          ) : (
            <CardArt uri={showUrl} style={[styles.card, cd.card, { borderColor: 'rgba(255,198,77,.55)' }]} imageStyle={styles.cardImg}>
              {showBody}
            </CardArt>
          )}
        </Pressable>
      </View>
    );
  }
  const isTools = item.kind === 'tools';
  const isGlossary = item.kind === 'glossary';
  const free = item.kind === 'freeTopic' ? item : null;
  const coming = item.kind === 'comingTopic' ? item : null;
  const key = isTools
    ? 'tools'
    : isGlossary
      ? 'glossary'
      : free
        ? `free${free.gs}`
        : coming!.name;
  const url = cardImageUrl(key);
  // Dev diagnostic (owner report 2026-09-05: topic cards on a placeholder) —
  // a card with NO art url never even requests an image, so CardArt's own
  // load log stays silent. Name the key here so the Metro log shows the gap.
  if (__DEV__ && !url) console.log(`[cardart] NO URL for card key="${key}" (kind=${item.kind})`);
  // Free-topic tasters are ALWAYS unlocked + full-color (Booth 2026-07-11).
  // Audio-field topic cards are membership-locked for non-members (owner
  // 2026-08-10) — shown, but gated behind Academy access, never "coming soon".
  const locked = !!coming;

  // Whole-card tap (user request): pressing anywhere on the card does what its
  // primary key does. Mirrors the button handlers in `inner` below exactly.
  const onCardPress: (() => void) | null = free
    ? () => onOpenPublic(free.courseOrder, true, free.gs)
    : isTools
      ? onOpenTools
      : isGlossary
        ? onOpenGlossary
        : coming
          ? upsell
            ? onLockedPress
            : () => notify('Topics didn’t load', 'Your account didn’t finish loading, so this card can’t open yet. Check your connection and reopen the app.')
          : null;

  // Audio-field topic cards match the Awards' Specialization Certificate BLUE
  // (user request 2026-07-18) — border + eyebrow, locked or not.
  const isSpecCert = !!coming;

  const accent = isGlossary
    ? 'rgba(91,176,255,.65)'
    : // Measurement tools now share the free topics' GREEN (Booth 2026-07-11 #5).
      free || isTools
      ? 'rgba(55,224,95,.6)'
      : isSpecCert
        ? 'rgba(91,176,255,.65)'
        : 'rgba(255,180,0,.6)';
  const eyebrowColor = isGlossary
    ? '#7fd4ff'
    : free || isTools
      ? '#5bff85'
      : isSpecCert
        ? '#5bb0ff'
        : '#ffc64d';
  // Cards the student can mark into their own deck (academy mode).
  // Members get plain descriptions, never "free"/"included" marketing
  // (owner 2026-09-29).
  const eyebrow = isTools
    ? upsell ? 'FREE: MEASUREMENT TOOLS' : 'MEASUREMENT TOOLS'
    : isGlossary
      ? upsell ? 'FREE: INCLUDED FOR EVERYONE' : 'REFERENCE'
      : free
        ? upsell
          ? 'FREE TOPIC' // keep the free-topic subtitle for free users (2026-07-18 fix)
          : // Members (owner 2026-10-27): say WHY these two topics sit on Home,
            // without "free" wording. Safety is a standing requirement of every
            // certificate (award_standing_requirements); DAW is the open start.
            free.gs === 3060
            ? 'REQUIRED FOR EVERY CERTIFICATE'
            : free.gs === 3970
              ? 'WHERE MOST LEARNERS START'
              : 'TOPIC'
        : // NEW COPY 2026-09-03, owner review. The audio-field cards used to
          // read "Specialization Certificate", which the carousel rule now
          // forbids: only topic cards belong here. They are topic cards, so
          // they say so. Matches the "FREE TOPIC" eyebrow on the tasters.
          'TOPIC';
  // Title with the 2026-07-22 card renames applied (Career → "+ N programs").
  const title = displayCardTitle(item);
  const inner = (
    <>
      {/* Legibility gradient — light top, dark bottom (for the status/button). */}
      <LinearGradient
        colors={['rgba(8,8,10,0.55)', 'rgba(8,8,10,0)', 'rgba(8,8,10,0.45)', 'rgba(8,8,10,0.95)']}
        locations={[0, 0.3, 0.58, 1]}
        style={StyleSheet.absoluteFill}
      />
      {/* Locked: a faint neutral-gray wash (10%) over the art to read as
          grayed-out — no color cast, purple stays on the frame only. Sits above
          the image + its 15% dim, below the text/button (Booth 2026-07-09c). */}
      {locked && <View style={styles.lockTint} />}
      <View>
        <Text style={styles.cardTitle} maxFontSizeMultiplier={HOME_MAX}>{keyedTitle(title, item.kind)}</Text>
        {/* Tools tutorial line lives INSIDE the card, below the title (Booth
            2026-07-15) — blue, over the art. */}
        {isTools && upsell ? (
          <Text style={styles.cardToolsSub} maxFontSizeMultiplier={HOME_MAX}>Learn how to use them with tutorials included in Academy membership</Text>
        ) : null}
      </View>
      <View>
        {/* Status subtitle removed (Booth 2026-07-09r). Card actions use the
            scribble-strip GLASS KEY aesthetic (Booth 2026-07-09u — same as the
            Fill-in-Blank Prev/Next caps), each in its ORIGINAL state color:
            amber continue · green review · blue glossary. */}
        <View style={{ alignItems: 'center' }}>
          {free ? (
            // Always unlocked, full colour. The key read INCLUDED FREE from
            // Booth 2026-07-11 until the owner changed it on 2026-09-17: the
            // eyebrow above already says FREE TOPIC, so the button should say
            // what it DOES rather than repeat the price.
            <View style={{ width: cd.btnW }}>
              {/* The Study tab's colour + the tab's own icon, so the button and the
                  STUDY nav icon below read as the same place (owner 2026-10-16);
                  orange since owner 2026-11-24 (GlassButton tint "study"). */}
              <GlassButton
                maxFontSizeMultiplier={HOME_MAX}
                label="STUDY NOW"
                tint="study"
                height={50}
                icon={<StudyGlyph size={22} />}
                onPress={() => onOpenPublic(free.courseOrder, true, free.gs)}
              />
            </View>
          ) : isTools ? (
            // Audio Tools is ALWAYS FREE to open (Booth 2026-07-11 #4); the
            // per-tutorial locks live INSIDE the hub, not on this card.
            <View style={{ width: cd.btnW }}>
              <GlassButton maxFontSizeMultiplier={HOME_MAX} label="OPEN TOOLS" tint="green" height={50} onPress={onOpenTools} />
            </View>
          ) : isGlossary ? (
            <View style={{ width: cd.btnW }}>
              <GlassButton maxFontSizeMultiplier={HOME_MAX} label="OPEN GLOSSARY" tint="blue" height={50} onPress={onOpenGlossary} />
            </View>
          ) : coming ? (
            // Audio-field topic card — membership-locked for non-members (owner
            // 2026-08-10). Members are NOT upsold the membership they hold
            // (QA night 2026-08-31 — mirrors the program-stub ruling above):
            // they see COMING SOON instead of the paywall path.
            <View style={{ width: cd.btnW }}>
              <GlassButton maxFontSizeMultiplier={HOME_MAX}
                label={upsell ? '🔒 MEMBERSHIP' : 'CAN’T LOAD'}
                tint="steel"
                height={50}
                fontSize={13}
                onPress={
                  upsell
                    ? onLockedPress
                    : () => notify('Topics didn’t load', 'Your account didn’t finish loading, so this card can’t open yet. Check your connection and reopen the app.')
                }
              />
            </View>
          ) : null}
        </View>
      </View>
    </>
  );

  const localArt = LOCAL_CARD_ART[key];
  const cardBody = url || localArt ? (
    <CardArtOrLocal
      local={localArt}
      uri={url}
      style={[styles.card, cd.card, { borderColor: accent }]}
      // Locked: no color wash — show the art but clearly grayed-out: image dimmed
      // 30% + a neutral gray overlay (below). Purple stays on the frame only
      // (Booth 2026-07-09c → deepened 07-09d, cards read too "active").
      imageStyle={[styles.cardImg, locked && { opacity: 0.7 }]}
    >
      {inner}
    </CardArtOrLocal>
  ) : (
    <View style={[styles.card, cd.card, styles.cardNoImg, { borderColor: accent }, locked && { opacity: 0.55 }]}>
      {inner}
    </View>
  );

  // Whole-card tap: pressing anywhere fires the same action as the visible key.
  // The inner GlassButton still works (RN routes the touch to the innermost
  // responder, so there is no double-fire).
  //
  // This wrapper is deliberately NOT a button. It used to carry
  // accessibilityRole="button" plus a label, which nested a <button> inside the
  // key's own <button> on web — invalid HTML, and React logged a hydration
  // error on every card — while the label REPLACED the card's contents for a
  // screen reader, hiding the actual key. `accessible={false}` keeps the large
  // tap area and lets the key speak for itself.
  const pressableBody =
    onCardPress != null ? (
      <Pressable onPress={onCardPress} accessible={false}>
        {cardBody}
      </Pressable>
    ) : (
      cardBody
    );

  // COURSE / TOPIC (and FREE…) label sits ABOVE the card as a small caption with
  // a thin rule, keeping the per-type font colour (Booth 2026-07-11).
  return (
    <View style={[styles.cardOuter, cd.outer]}>
      {free ? (
        // The two free topics (owner 2026-10-23): green "Free", then the Study
        // tab's own icon + "Study Topic", both orange (owner 2026-11-24) — replaces the in-card amber
        // "Study Topic" line. Members never see "Free" (owner 2026-09-29).
        <View style={styles.cardAbove}>
          <View style={styles.freeTopicRow} accessible accessibilityLabel={upsell ? 'Free. Study topic' : 'Study topic'}>
            {upsell ? <Text style={[styles.freeTopicText, styles.freeTopicFree]} maxFontSizeMultiplier={HOME_MAX} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>Free</Text> : null}
            <View style={styles.freeTopicIcon}>
              <StudyGlyph size={15} />
            </View>
            <Text style={[styles.freeTopicText, styles.freeTopicStudy]} maxFontSizeMultiplier={HOME_MAX} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>Study Topic</Text>
          </View>
          <View style={[styles.cardAboveRule, { backgroundColor: eyebrowColor }]} />
        </View>
      ) : eyebrow ? (
        <View style={styles.cardAbove}>
          <Eyebrow color={eyebrowColor} w={cd.w} text={eyebrow} />
          <View style={[styles.cardAboveRule, { backgroundColor: eyebrowColor }]} />
        </View>
      ) : null}
      {/* Glossary card wears a subtle blue outer glow (user request 2026-07-18)
          — on a wrapper because the card itself clips its own shadow. */}
      {isGlossary ? <View style={styles.glossaryGlow}>{pressableBody}</View> : pressableBody}
    </View>
  );
}

/**
 * ⚡ ONE SWIPE RE-RENDERED EVERY CARD (perf hunt 2026-10-03). The carousel's
 * `extraData` carries the centred index, so each settle re-runs renderItem for
 * every mounted cell — all ~30 cards with their art, gradients and captions —
 * to move one shimmer. The card's props are the item plus stable callbacks, so
 * memo lets only the shimmer (which reads the index) re-render. The card still
 * re-renders on its own hooks (entitlement, tier, window size).
 */
const MemoCourseCardView = memo(CourseCardView);

/** The onboarding video is launched at most once per app session. */
let introVideoLaunched = false;
// A reset of the screen intros (Settings, or a brand-new account — owner
// 2026-10-23) owes the video again, even within this app session.
onScreenIntrosReset(() => {
  introVideoLaunched = false;
});
// Every guest sign-in owes the video again, after its privacy notice (owner
// 2026-11-20) [MD:D72]: guestIntroVideoOwed() launches it past its device
// flag; this releases the per-session latch.
onGuestStart(() => {
  introVideoLaunched = false;
});

/** Owner 2026-11-05: hide Audio Community and New Messages on Home until the
 *  next store build and the forum go live. One switch: config/communityVisible. */
const SHOW_COMMUNITY_ON_HOME = COMMUNITY_VISIBLE;

export function CourseSelectionScreen() {
  const insets = useSafeAreaInsets();
  // The one thing about the deck that genuinely depends on the LIVE window (the
  // card size does not - see CARD_W above): the padding that centres the first
  // and last card. Read from the hook so rotation and an iPad Split View drag
  // re-centre the deck instead of leaving it offset by half the width change.
  const { width: windowW, height: windowH } = useWindowDimensions();
  // Short window (split screen / small desktop window): drop the logo, the
  // eyebrow line and "Start Learning" so the card fits (owner 2026-09-29).
  const screenDims = Dimensions.get('screen');
  const compactHeader = isCompactHeader(windowW, windowH, screenDims.width, screenDims.height);
  // The carousel row's REAL height (onLayout) — the card never outgrows it,
  // or the caption strip above each card is cut off (iPad landscape 2026-10-24).
  const [deckRowH, setDeckRowH] = useState<number | null>(null);
  const baseDims = useCardDims();
  const tabletWindow = isTabletWindow(windowW, windowH);
  const cd = useMemo(() => fitCardToRow(baseDims, deckRowH, tabletWindow), [baseDims, deckRowH, tabletWindow]);
  const sidePad = Math.max(0, Math.round((windowW - cd.w) / 2));
  const navigation = useNavigation();
  // Android only: a sideways swipe from the edge is the system BACK, so the first
  // one on Home asks instead of leaving (owner 2026-11-05). iPhone has no BACK.
  const homeBack = useMemo(() => secondBackToExit(() => ToastAndroid.show('Swipe back again to leave', ToastAndroid.SHORT)), []);
  useBackWhileFocused(Platform.OS === 'android', homeBack);
  const [cards, setCards] = useState<Card[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  // The Study Area whose EXPLORE picker/popup is open (owner 2026-09-16).
  const [exploreArea, setExploreArea] = useState<string | null>(null);
  // M7 (2026-09-07): gs → { name, subject } from the LIVE v3 curriculum, so a
  // member's custom Home cards show their real topic name/subject.
  // officialTopicName(gs, liveName) stays the final fallback in displayDeck.
  const [v3NameIndex, setV3NameIndex] = useState<Map<number, { name: string; subject: string }>>(new Map());
  // A persisted session with no student record / no enrollment: self-healed to
  // the public catalog, with a non-blocking banner (register or sign out).
  const [activeIdx, setActiveIdx] = useState(0);
  const listRef = useRef<FlatList<Card>>(null);

  // Changing the centring pad re-lays out the deck while the scroll offset stays
  // where it was in PIXELS, so the card the user was looking at ends up sitting
  // half off the center line. Re-snap to it. Skipped on mount so it never races
  // the session-landing scroll below.
  const lastDeckW = useRef(0);
  useEffect(() => {
    if (lastDeckW.current === 0) { lastDeckW.current = windowW; return; }
    if (lastDeckW.current === windowW) return;
    lastDeckW.current = windowW;
    // After the re-layout at the new pad has been committed, not before.
    requestAnimationFrame(() => listRef.current?.scrollToIndex({ index: activeIdx, animated: false }));
  }, [windowW, activeIdx]);
  // CM2 — membership entitlement (provider reads server truth).
  const { entitlement, caps, resolved, setEntitlement } = useEntitlement();
  const upsell = useUpsellAllowed();
  // New Messages (owner 2026-11-01): the PROFILE tab badge's own count.
  const inbox = useCommunityInbox();
  const academyUnread = useAcademyMessageUnread();
  // iPad/iPhone drawing warm-up (Sentry App Hanging, 2026-11-18) [MD:D69]:
  // a few seconds after the main menu settles, build the graphics chip's
  // drawing instructions off-screen so the first lab drawing does not freeze.
  // Lazy require: the app-start graph stays the same; no-op off iOS.
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { scheduleGpuWarmup } = require('../../lib/gpuWarmup') as typeof import('../../lib/gpuWarmup');
    return scheduleGpuWarmup();
  }, []);
  // Members get AUDIO COMMUNITY in the Membership corner (owner 2026-11-01).
  const memberOpen = useMemberGate() === 'open';
  // A signed-in account that has not paid (owner 2026-11-02): keeps the
  // Membership button, and gets Audio Community on the row below whenever no
  // New Messages is showing there. A guest has neither (no account).
  const homeTier = useTier();
  const freeAccount = upsell && homeTier === 'free';
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  /** Stable, so the memoised cards are not re-rendered by a fresh closure. */
  const openUpgrade = useCallback(() => setUpgradeOpen(true), []);
  // Top-left "About" text button → the About popup (owner 2026-08-12).
  const [aboutOpen, setAboutOpen] = useState(false);
  // Onboarding video (owner 2026-10-09): plays once, on the first Academy menu
  // visit. useScreenIntro holds it while Low-Light is on or the menu is not
  // focused; the seen-flag is written only when the video plays to the end
  // (IntroVideoScreen), so a failed play is offered again on the next launch.
  const introVideo = useScreenIntro('introVideo');
  // ONCE PER ACCOUNT (owner 2026-10-26, D99 item 7; it was once per device).
  // For a signed-in account the server's mark decides, asked BEFORE the video
  // can launch: already seen → no video (and this phone remembers); not seen
  // but this phone has played it → that counts, and the account is marked.
  // No answer (signed out, offline, or the server has no mark yet) → today's
  // per-device flag decides, unchanged. A brand-new account still gets the
  // video: sign-up resets the intros (AuthScreen, owner 2026-10-23).
  // `resolved`, not `tierKnown`: a FAILED membership read must not hold the
  // video forever (a first launch offline still gets it, as today).
  const [authNonce, setAuthNonce] = useState(0);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') setAuthNonce((n) => n + 1);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  /** null = still asking; 'seen' blocks the launch; 'free' = the device flag decides. */
  const [accountVideo, setAccountVideo] = useState<'seen' | 'free' | null>(null);
  useEffect(() => {
    if (!resolved) {
      setAccountVideo(null);
      return undefined;
    }
    let alive = true;
    setAccountVideo(null);
    void (async () => {
      const onAccount = await fetchIntroVideoSeenOnAccount();
      if (onAccount == null) {
        if (alive) setAccountVideo('free');
        return;
      }
      let onDevice: string | null = null;
      try {
        onDevice = await AsyncStorage.getItem(INTRO_STORAGE_PREFIX + 'introVideo');
      } catch {
        onDevice = null;
      }
      if (onAccount) {
        if (onDevice == null) markIntroSeen('introVideo');
        if (alive) setAccountVideo('seen');
        return;
      }
      if (onDevice != null) {
        void markIntroVideoSeenOnAccount();
        if (alive) setAccountVideo('seen');
        return;
      }
      if (alive) setAccountVideo('free');
    })();
    return () => {
      alive = false;
    };
  }, [resolved, authNonce]);
  // ⛔ THE PRIVACY NOTICE COMES FIRST (owner 2026-11-20) [MD:D72].
  //  • GUEST: every guest sign-in (oweGuestStart in AuthScreen), then the
  //    video again.
  //  • ACCOUNT: once per account — the server's mark decides
  //    (my_privacy_notice_seen, Comp A); no answer → this phone's flag for
  //    that account. A brand-new account sees it, then its first video; an
  //    existing account sees it alone, once.
  // The video waits while either is owed, then for the popup's fade.
  const guestPrivacyOwed = useGuestPrivacyOwed();
  const privacyWording = useGuestWording();
  const privacyGuest = privacyWording.guest;
  const homeFocused = useIsFocused();
  const homeSuppressed = useOverlaysSuppressed();
  /** 'show' = owed to the signed-in account; 'no' = not owed (or a guest);
   *  null = still asking. */
  const [accountPrivacy, setAccountPrivacy] = useState<{ state: 'show' | 'no' | null; uid: string | null }>({
    state: null,
    uid: null,
  });
  useEffect(() => {
    if (!resolved) {
      setAccountPrivacy({ state: null, uid: null });
      return undefined;
    }
    let alive = true;
    setAccountPrivacy({ state: null, uid: null });
    void (async () => {
      const {
        result: { data: sess },
        timedOut,
      } = await safeSessionResult(supabase.auth.getSession(), 'Home/privacyNotice');
      // An UNKNOWN session is never decided either way: nothing shows.
      if (timedOut || !isRealAccount(sess.session) || !sess.session) {
        if (alive) setAccountPrivacy({ state: 'no', uid: null });
        return;
      }
      const uid = sess.session.user.id;
      const onAccount = await fetchPrivacyNoticeSeenOnAccount();
      // This phone's flag for this account. A FAILED read counts as seen (the
      // safe side for a seen-flag: nothing shows, nothing is written).
      let onDevice: string | null = '1';
      try {
        onDevice = await AsyncStorage.getItem(INTRO_STORAGE_PREFIX + accountPrivacyIntroKey(uid));
      } catch {
        onDevice = '1';
      }
      if (onAccount === true) {
        if (onDevice == null) markIntroSeen(accountPrivacyIntroKey(uid));
        if (alive) setAccountPrivacy({ state: 'no', uid });
        return;
      }
      // Seen on this phone before the server could keep it (or a lost mark):
      // it counts, and the account is marked — the intro video's rule.
      if (onDevice != null) {
        if (onAccount === false) void markPrivacyNoticeSeenOnAccount();
        if (alive) setAccountPrivacy({ state: 'no', uid });
        return;
      }
      if (alive) setAccountPrivacy({ state: 'show', uid });
    })();
    return () => {
      alive = false;
    };
  }, [resolved, authNonce]);
  const accountPrivacyOwed = !privacyGuest && accountPrivacy.state !== 'no';
  const privacyFirst = (guestPrivacyOwed && privacyGuest) || accountPrivacyOwed;
  const answerAccountPrivacy = useCallback(() => {
    const uid = accountPrivacy.uid;
    setAccountPrivacy({ state: 'no', uid });
    if (uid) markIntroSeen(accountPrivacyIntroKey(uid));
    void markPrivacyNoticeSeenOnAccount();
  }, [accountPrivacy.uid]);
  /** Which popup is due now, if any. The account one only once the tier says
   *  ACCOUNT (never while checking / unconfirmed). */
  const privacyVariant: 'guest' | 'account' | null =
    !homeFocused || homeSuppressed
      ? null
      : guestPrivacyOwed && privacyGuest
        ? 'guest'
        : !privacyGuest && privacyWording.account == null && accountPrivacy.state === 'show'
          ? 'account'
          : null;
  // Owed to THIS guest sign-in even though the phone has seen it: the same
  // focus / Low-Light gates as useScreenIntro, read here.
  const guestVideo = privacyGuest && homeFocused && !homeSuppressed && guestIntroVideoOwed();
  const videoDue = introVideo.visible || guestVideo;
  // A Home sheet OPEN holds the video (toddler 2 2026-12-02): IntroVideo is a
  // stack screen, so pushed while About / Upgrade / a study-area sheet is up
  // (the account read landing after the tap) it played BEHIND that sheet.
  // rootModalHoldMs below covers only a sheet that is closing. The
  // PrivacyNotice already holds on the same three.
  const homeSheetOpen = aboutOpen || upgradeOpen || exploreArea != null;
  useEffect(() => {
    if (homeSheetOpen) return undefined;
    if (accountVideo !== 'free' || !videoDue || introVideoLaunched || privacyFirst) return undefined;
    const launch = () => {
      if (introVideoLaunched) return;
      introVideoLaunched = true;
      settleGuestIntroVideo();
      (navigation as any).navigate('IntroVideo');
    };
    const wait = rootModalHoldMs();
    if (wait <= 0) {
      launch();
      return undefined;
    }
    const t = setTimeout(launch, wait);
    return () => clearTimeout(t);
  }, [accountVideo, videoDue, navigation, privacyFirst, homeSheetOpen]);
  // First-run "start here" cues (owner 2026-09-14): Explore breathes until first
  // opened; About breathes until opened OR one week after this first Home view.
  const attract = useHomeAttract();
  useEffect(() => {
    noteHomeSeen();
  }, []);
  // A session-less GUEST may study the FREE topics only; opening any paid topic
  // shows a friendly sign-up prompt (set in load(), keyed on the real session).
  const [isGuest, setIsGuest] = useState(false);
  const [guestGateOpen, setGuestGateOpen] = useState(false);
  // A LAPSED (cancelled) member keeps their Home cards as they set them up (the
  // store persists), but can no longer open them — a "Membership Expired" warning
  // fires instead (user request 2026-07-23).
  const lapsed = entitlement === 'lapsed';

  // Academy signal (`caps.allTopics`) — drives the Home-Setup deck below. Card
  // selection + default position live in the Home Setup screen.
  const academy = caps.allTopics;

  const load = useCallback(async () => {
    setError(null);
    warmCardArt(); // prefetch card art up front
    // M7 (2026-09-07): build the gs → {name, subject} index from the LIVE v3
    // curriculum for the member Home deck. Non-fatal — a failed fetch leaves the
    // index empty and displayDeck falls back to officialTopicName(gs).
    void fetchV3Curriculum().then((fields) => {
      const m = new Map<number, { name: string; subject: string }>();
      for (const f of fields) for (const s of f.subjects) for (const t of s.topics) m.set(t.gs, { name: t.name, subject: s.subject });
      setV3NameIndex(m);
    });
    // The carousel is seeded from the PUBLIC catalog — the utility cards + free
    // topics + showcase cards — with NO user/enrollment/progress queries. Those
    // would throw 'user_not_found' for a guest, which used to blank the whole Home with a "complete registration"
    // error (fix 2026-07-26: Guest Mode landed on the academy path). Keyed on the
    // real session, NOT entitlement, since returning authed users also default to
    // the mock 'anonymous' entitlement.
    const { result: { data: sessData }, timedOut: sessionUnknown } = await safeSessionResult(supabase.auth.getSession(), 'Home');
    // …and NOT on the mere presence of one either: the glossary's temporary
    // device key is an anonymous session, and reading it as "signed in" would
    // put a guest back on the academy path this line exists to keep them off.
    // ⛔ An UNKNOWN read (stall / rejection / offline refresh — the session is
    // still stored) is not a guest (safe-session sweep, 2026-10-03): it leaves
    // the guest flag as it was and takes the ordinary path below, so a member
    // is never handed the guest sign-up gate. The Study tab's own load says
    // "couldn't reach your account" (Dashboard, hunt 7).
    if (!sessionUnknown) setIsGuest(!isRealAccount(sessData.session));
    // The PUBLIC-catalog builder — used for guests AND as the
    // self-heal fallback when an authed load fails on a broken session.
    const buildPublicCatalog = async () => {
      // The one taster the carousel shows (Pro Audio Safety, gs 3060) is built
      // directly from officialTopicName(3060) (M7 Fix B, 2026-09-07).
      // OWNER RULING 2026-09-03: the carousel is a MARKETING surface, not a
      // catalogue of everything the app holds. Only TOPIC cards belong here —
      // no certificate, course or programme cards. That removed the purple
      // "AI Audio and Emerging Production" programme placeholder and the
      // far-right "N Specialization Certificates" tally card, which linked to
      // the Certificates screen. Both of those screens are still reachable from
      // the Certificates and Programs tabs in the header.
      //
      // Booth is choosing which topic cards appear; until that list arrives the
      // deck is the three utility cards, the two free tasters, and the
      // audio-field topic cards below.
      // Audio-field topic cards (owner 2026-08-10): each field is its own topic
      // card — course-card image, membership-locked for non-members, A–Z.
      const topicCards = FIELD_TOPICS.map((name, i) => ({
        kind: 'comingTopic' as const,
        id: `field-${i}`,
        name,
      })).sort((a, b) => a.name.localeCompare(b.name));
      setCards([
        // Ear Training & Audio Lab — pinned FAR LEFT, left of tools (owner
        // request 2026-07-26).
        { kind: 'lab', id: 'lab' },
        { kind: 'tools', id: 'tools' },
        // Owner 2026-09-30: Calculators between Tools and Glossary; Career
        // Finder between Glossary and Start Here — each its own card.
        { kind: 'calculators', id: 'calculators' },
        { kind: 'glossary', id: 'glossary' },
        // MY ENROLLMENTS (owner 2026-10-14): right of the Glossary card.
        { kind: 'enrollments', id: 'enrollments' },
        { kind: 'careerFinder', id: 'careerFinder' },
        // START HERE (owner 2026-09-29: "next to Pro Audio Safety") — the free
        // beginner experience, first of the free run so a new learner meets
        // it in the Glossary card's right-hand peek on the very first screen.
        { kind: 'startHere', id: 'startHere' },
        // The two FREE topics, right after Glossary (Booth 2026-07-11), in this
        // order: Pro Audio Safety then DAW Fundamentals & Session Management
        // (owner 2026-09-17 — "the DAW card to the right of the pro audio
        // card"). Both are genuinely free, both green, both identical apart
        // from title and art. Names come straight from the v3 codified names.
        {
          kind: 'freeTopic' as const,
          id: 'free-3060',
          gs: 3060,
          name: officialTopicName(3060),
          courseOrder: 1,
        },
        {
          kind: 'freeTopic' as const,
          id: 'free-3970',
          gs: 3970,
          name: officialTopicName(3970),
          courseOrder: 1,
        },
        // A–Z topic group (empty since 2026-09-03).
        ...topicCards,
        // SHOWCASE run to the right (owner 2026-09-05): advertisements for
        // areas of study, over the art already in the bucket.
        ...SHOWCASE_CARDS.filter((name) => !!CARD_IMAGE[name]).map((name, i) => ({ kind: 'showcase' as const, id: `show-${i}`, name })),
      ]);
    };
    // The MENU ALWAYS builds the PUBLIC catalog, for guests AND signed-in users.
    // buildPublicCatalog only assembles static card descriptors (no network),
    // so this can't blank the carousel.
    try {
      await buildPublicCatalog();
    } catch {
      // buildPublicCatalog makes no network call (see above), so a failure
      // here is a code fault, not the user's router.
      setError(
        'The menu could not be built. Restart the app, and email info@proaudiotrainingacademy.com if it happens again.',
      );
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      // Leaving Home drops a pending Study Area EXPLORE (overnight hunt
      // 2026-09-30): tapped on a slow network, the picker stays invisible
      // until the catalog lands — and if the user had already tapped away
      // (Certificates, a tab), it then popped up over THAT screen, or its
      // fallback yanked them to Explore.
      return () => setExploreArea(null);
    }, [load]),
  );

  // The DISPLAYED deck. In academy mode, once the student has marked cards,
  // their marked cards become the deck (tools + glossary stay; everything else
  // collapses behind a recomputed "+ XX other" card). Otherwise the full deck
  // from load() is shown as-is (user request 2026-07-18).
  // Paid Home customizer (user request 2026-07-22): when the user has placed
  // topics and/or cert/program bundles, the Home deck becomes Tools + Glossary
  // (locked) + those topic cards + bundle cards.
  const homeGs = useHomeGs();
  // The same saved order WITH Start Here's slot (owner 2026-10-04).
  const homeOrder = useHomeOrder();
  const homeBundleKeys = useHomeBundles();
  const defaultHomeGs = useDefaultHomeGs();
  const bundles = useBundles();
  // Onboarding (owner 2026-09-14): the Enrollments cue retires once the user has
  // added their OWN first topic/bundle — i.e. anything beyond the two auto-seeded
  // FREE topics. Detected here and marked once, so it sticks even if later removed.
  const enrolledTopics = useEnrollment();
  const addedOwnEnrollment = useMemo(
    () => bundles.length > 0 || enrolledTopics.some((t) => !isFreeEnrollGs(t.gs)),
    [bundles, enrolledTopics],
  );
  useEffect(() => {
    // Only AFTER Explore has been opened (!attract.explore === exploreDone). This
    // keeps the sequence intact: Enrollments stays gray until Explore is done, so
    // an account that ALREADY has enrollments doesn't turn it green "from the
    // start" and skip the explore-first onboarding (owner 2026-09-14).
    if (!attract.explore && addedOwnEnrollment) markEnrolled();
  }, [attract.explore, addedOwnEnrollment]);
  const displayDeck = useMemo<Card[] | null>(() => {
    if (!cards) return cards;
    // HOME is LOCKED to the DEFAULT deck (all cards) for everyone EXCEPT an
    // ACTIVE PAID academy member (user request 2026-07-26). Only entitlement
    // 'academy' unlocks the custom Home deck; free / guest / anonymous / LAPSED
    // all fall through to the default. Gate on the REAL entitlement, never the
    // __DEV__-bypassed `caps` (which forces academy on in dev). When a
    // subscription expires (lapsed) Home reverts to the default automatically.
    // ⛔ Not while Home Setup is hidden for launch (owner 2026-10-23): the
    // saved list could still switch a member onto the old custom deck — no
    // MY ENROLLMENTS, no DAW Fundamentals. One standard deck for everyone.
    if (!HOME_SETUP_HIDDEN_FOR_LAUNCH && entitlement === 'academy' && (homeGs.length > 0 || homeBundleKeys.length > 0)) {
      // Pinned head cards survive the custom deck: Lab (far left, owner request
      // 2026-07-26) + Tools + Glossary, in deck order.
      const fixed = cards.filter(
        (c) =>
          c.kind === 'lab' ||
          c.kind === 'tools' ||
          c.kind === 'calculators' ||
          c.kind === 'glossary' ||
          c.kind === 'careerFinder',
      );
      // START HERE is on this deck too (always free, and its own Home card is
      // the way in — owner 2026-09-29), but it is NOT pinned any more (owner
      // 2026-10-04: "home is default, stays where user last left it after
      // they move it"). Home Setup moves it like a topic row and its slot is
      // saved in the Home order (HOME_START_HERE). Never placed → its default
      // place, right after Career Finder; placed → right after the topic card
      // the learner left it below.
      const startHere = cards.filter((c) => c.kind === 'startHere');
      const shAfter = startHereAfter(
        homeOrder,
        (gs) => COREQ_TOPIC_GS.includes(gs) || gs === LAB_PROXY_GS || CAROUSEL_HIDDEN_PREREQ_GS.includes(gs),
      );
      // gs3081 "Audio Fundamentals" is the LAB-PROXY topic: it exists only so
      // finishing every Audio Fundamentals lab can mark one achievement complete
      // for the certificate core. It is not a study topic and must never be a
      // clickable card (owner 2026-09-05) — the OPEN LAB card is its real face.
      const topicCards: Card[] = homeGs
        .filter((gs) => gs !== LAB_PROXY_GS && !CAROUSEL_HIDDEN_PREREQ_GS.includes(gs))
        .map((gs) => ({
        kind: 'homeTopic',
        id: `home-${gs}`,
        gs,
        name: officialTopicName(gs, v3NameIndex.get(gs)?.name),
        subject: v3NameIndex.get(gs)?.subject ?? '',
      }));
      const byKey = new Map(bundles.map((b) => [b.key, b] as const));
      const bundleCards: Card[] = homeBundleKeys
        .map((key) => byKey.get(key))
        .filter((b): b is NonNullable<typeof b> => !!b)
        .map((b) => ({
          kind: 'homeBundle',
          id: `homeb-${b.key}`,
          bundleKey: b.key,
          bundleKind: b.kind,
          name: b.name,
          topics: b.topics,
        }));
      // The showcase run (owner 2026-09-05) follows on the member deck as well:
      // it is advertising, and it belongs to the right of the member's own cards.
      const showcase = cards.filter((c) => c.kind === 'showcase');
      const anchor = shAfter == null ? -1 : topicCards.findIndex((c) => c.kind === 'homeTopic' && c.gs === shAfter);
      if (anchor < 0) return [...fixed, ...startHere, ...bundleCards, ...topicCards, ...showcase];
      return [
        ...fixed,
        ...bundleCards,
        ...topicCards.slice(0, anchor + 1),
        ...startHere,
        ...topicCards.slice(anchor + 1),
        ...showcase,
      ];
    }
    // No Home-Setup cards placed → the default deck from load(). Home Setup
    // owns card selection + default position.
    return cards;
  }, [cards, entitlement, homeGs, homeOrder, homeBundleKeys, bundles, v3NameIndex]);
  const dotFit = dotRowFit(displayDeck?.length ?? 0, windowW);


  // Dot-row scrub: a finger's x along the row picks the card under it.
  const dotRowRef = useRef<View>(null);
  const dotRowBox = useRef({ x: 0, w: 0 });
  const scrubIdx = useRef(-1);
  const scrubDots = (pageX: number) => {
    const n = deckRef.current?.length ?? 0;
    const { x, w } = dotRowBox.current;
    if (n < 2 || w <= 0) return;
    const contentW = n * dotFit.size + 11 + (n - 1) * dotFit.gap;
    const start = x + Math.max(0, (w - contentW) / 2);
    const idx = Math.min(n - 1, Math.max(0, Math.floor(((pageX - start) / Math.min(w, contentW)) * n)));
    if (idx === scrubIdx.current) return;
    scrubIdx.current = idx;
    setActiveIdx(idx);
    listRef.current?.scrollToIndex({ index: idx, animated: false });
  };

  // Latest deck for the (stable) onViewableItemsChanged callback to read.
  const deckRef = useRef(displayDeck);
  deckRef.current = displayDeck;

  // The DEFAULT card: the paid user's chosen Home default, else their
  // latest-added Home card (homeGs appends, so the last entry is the newest),
  // else Glossary. Shared by the cold-start landing and the HOME tab reset.
  const defaultLandingIdx = useCallback(
    (deck: Card[]) => {
      const findId = (id: string) => deck.findIndex((c) => c.id === id);
      let target = Math.max(0, deck.findIndex((c) => c.kind === 'glossary'));
      if (defaultHomeGs != null) {
        const i = findId(`home-${defaultHomeGs}`);
        if (i >= 0) target = i;
      } else if (homeGs.length > 0) {
        const i = findId(`home-${homeGs[homeGs.length - 1]}`);
        if (i >= 0) target = i;
      }
      return Math.min(target, deck.length - 1);
    },
    [defaultHomeGs, homeGs],
  );

  // Tapping HOME in the tab bar resets the carousel to the default card (UX
  // review 2026-10-15). Already on Home → scroll there now; coming from another
  // tab → re-arm the cold-start landing, which runs when the menu reloads on focus.
  useEffect(() => {
    const unsub = (navigation as any).addListener?.('tabPress', () => {
      lastCenteredId = null;
      if (!(navigation as any).isFocused?.()) {
        sessionLanded = false;
        return;
      }
      const deck = deckRef.current;
      if (!deck || deck.length === 0) return;
      const target = defaultLandingIdx(deck);
      setActiveIdx(target);
      listRef.current?.scrollToIndex({ index: target, animated: true });
    });
    return () => unsub?.();
  }, [navigation, defaultLandingIdx]);

  // Landing card (owner 2026-07-30). `load()` re-runs on every focus and rebuilds
  // `cards`, so this effect fires on focus/reload. We branch on `sessionLanded`:
  //  • First landing this SESSION (cold app start) → the DEFAULT card: the paid
  //    user's chosen Home default, else their last-added Home card, else Glossary
  //    (which is where free users always land). Free users have no Home cards, so
  //    they fall straight through to Glossary on every cold start, as required.
  //  • Any later landing (returning from a card, tab switch) → restore the card
  //    the user last had centered, so going back returns you where you were.
  useEffect(() => {
    const deck = displayDeck;
    if (!deck || deck.length === 0) return;
    const findId = (id: string) => deck.findIndex((c) => c.id === id);
    // EVERY open lands on Glossary, the first one included (owner 2026-10-04,
    // replacing the 2026-09-29 "first open lands on Start Here"). Start Here
    // sits in the Glossary card's right-hand peek. A member's own Home default
    // / latest Home card still wins below.
    const glossaryIdx = Math.max(0, deck.findIndex((c) => c.kind === 'glossary'));
    // ⛔ WAIT FOR `resolved` (overnight hunt 2026-09-30). The deck is not
    // mounted until the entitlement read lands (spinner below), so a landing
    // run before then scrolled a null list AND spent `sessionLanded` — the
    // cold start then opened on the far-left Lab card instead of Glossary,
    // and a member's deck was measured before it was theirs.
    if (!resolved) return;
    let target: number;
    if (!sessionLanded) {
      target = defaultLandingIdx(deck);
      sessionLanded = true;
    } else {
      const i = lastCenteredId ? findId(lastCenteredId) : -1;
      target = i >= 0 ? i : glossaryIdx;
    }
    target = Math.min(Math.max(0, target), deck.length - 1);
    setActiveIdx(target);
    const t = setTimeout(() => listRef.current?.scrollToIndex({ index: target, animated: false }), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards, defaultHomeGs, resolved]);

  // Neighbours per side passing the 60% threshold on THIS window (read by the
  // stable callback below; 0 on every phone).
  const perSideRef = useRef(0);
  perSideRef.current = viewablePerSide(cd.w, sidePad, CARD_GAP, 0.6);
  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    const idx = centredViewableIndex(
      viewableItems.map((v) => v.index),
      perSideRef.current,
      deckRef.current?.length,
    );
    if (idx != null) {
      setActiveIdx(idx);
      // Remember the centered card (by id) so an in-session return re-centers it.
      const id = deckRef.current?.[idx]?.id;
      if (id) lastCenteredId = id;
    }
  }).current;

  const openGlossary = useCallback(() => {
    // STUDY-tab regression #5, root fix v2 (Booth 2026-07-18): `initial: false`
    // makes the stack mount its own initialRouteName (Dashboard) as routes[0]
    // BENEATH Glossary, atomically. The previous two-step navigate could batch
    // into a single mount in React Navigation v7, leaving Glossary as
    // routes[0] — which is exactly how STUDY kept landing on the Glossary
    // (popToTopOnBlur "popped" to a Glossary root).
    // `from: 'home'` (tester 2026-09-27: "From home screen, when I clicked on
    // the glossary button, it took me here to the study dashboard"): the
    // Dashboard mounted beneath is only there to keep the STUDY tab sane, so
    // the Glossary's exits and Android back return HERE, not to it. See
    // GlossaryParams in GlossaryScreen.
    const params: GlossaryParams = { from: 'home' };
    (navigation as any).navigate('Study', { screen: 'Glossary', params, initial: false });
  }, [navigation]);

  const openTools = useCallback(() => {
    (navigation as any).navigate('ToolsHub');
  }, [navigation]);

  const openStartHere = useCallback(() => {
    (navigation as any).navigate('StartHere');
  }, [navigation]);

  const openCalculators = useCallback(() => {
    (navigation as any).navigate('CalcLab');
  }, [navigation]);

  const openCareerFinder = useCallback(() => {
    (navigation as any).navigate('CareerFinder');
  }, [navigation]);

  // MY ENROLLMENTS card (owner 2026-10-14) — what the green ENROLLMENTS button did.
  const openEnrollments = useCallback(() => {
    (navigation as any).navigate('Awards', { category: 'enrollment' });
  }, [navigation]);

  const openLab = useCallback(() => {
    // The HOME lab card now opens the Audio Learning fork (free Fundamentals vs
    // members-only Training Labs) before the combined list (owner 2026-08-02).
    (navigation as any).navigate('AudioLearning');
  }, [navigation]);

  const openMore = useCallback(() => {
    // The far-right tally card links to the Certificates screen (user request
    // 2026-07-22).
    (navigation as any).navigate('Awards', { category: 'specialization' });
  }, [navigation]);

  // NOTE (2026-09-11): the "+ N other programs" card kind was never built, so
  // its openPrograms handler + onOpenPrograms prop were dead wiring and were
  // removed. If that card returns, route it to
  // navigate('Awards', { category: 'program' }).

  // A lapsed member's saved Home cards stay put but can't be opened (user request
  // 2026-07-23).
  // RENEW → Paywall waits out the dialog's own Modal (bug pass 3 2026-09-30):
  // the Paywall is a modal presentation, and iOS refuses one while the
  // confirm dialog is still fading out, so RENEW did nothing. Same hand-off
  // as GlossaryScreen; one at a time, and dropped if Home unmounts first —
  // the shared useModalHandoff (pattern P5, 2026-10-02), which also holds the
  // dialog queue so a queued dialog cannot block the Paywall.
  const renewHandoff = useModalHandoff();
  const membershipExpired = useCallback(() => {
    // Alert.alert is a no-op on RN-web — a lapsed user's tap did nothing at all
    // on the web preview (QA night 2026-09-01).
    confirmDialog(
      'Your membership has ended',
      'Renew to keep studying your topics.',
      'Renew',
      () => renewHandoff(() => (navigation as any).navigate('Paywall')),
      { cancelText: 'Not now' },
    );
  }, [navigation, renewHandoff]);

  // A user-placed Home topic card → the study area (best-effort; per-topic
  // deep-link is a follow-up). user request 2026-07-22.
  const openTopic = useCallback(
    (gs: number) => {
      // Expired members KEEP the free content — Pro Audio Safety + DAW (and Tools/
      // Glossary elsewhere); everything else is locked (user ruling 2026-07-23).
      if (lapsed && !isFreeEnrollGs(gs)) return membershipExpired();
      // Tapping a card opens the Dashboard ON THAT CARD'S TOPIC (owner
      // 2026-09-01) — the deck order is untouched; only the landing position
      // follows the tap.
      (navigation as any).navigate('Study', { screen: 'Dashboard', params: { focusGs: gs } });
    },
    [navigation, lapsed, membershipExpired],
  );

  // Opening a Home bundle card LOADS its topics onto the Dashboard, then goes to
  // study (user request 2026-07-22).
  const openBundle = useCallback(
    (key: string, topics: number[]) => {
      if (lapsed) return membershipExpired();
      setActiveMany(topics, true);
      setBundleLoaded(key, true);
      (navigation as any).navigate('Study', { screen: 'Dashboard' });
    },
    [navigation, lapsed, membershipExpired],
  );

  // Open a topic card on the Study tab. The Study tab builds from v3
  // enrollments and the focused topic alone.
  const openPublicCourse = useCallback(
    async (_order: number, isFreeTopic = false, focusGs?: number) => {
      // A session-less GUEST may study the FREE topics only. Opening any non-free
      // (paid) topic shows a friendly sign-up prompt instead of dropping them into
      // a topic with no on-device study path (owner decision 2026-07-26).
      if (isGuest && !isFreeTopic) {
        setGuestGateOpen(true);
        return;
      }
      // A single-topic card fronts its own topic (owner 2026-09-01); without
      // a focus topic the Dashboard lands on the last-known topic.
      (navigation as any).navigate('Study', {
        screen: 'Dashboard',
        params: focusGs != null ? { focusGs } : undefined,
      });
    },
    [navigation, isGuest],
  );

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
        <View style={{ width: 180 }}>
          <StudioButton label="Retry" variant="secondary" small onPress={load} />
        </View>
      </View>
    );
  }
  // Hold first paint until BOTH the cards and the first entitlement read land:
  // painting before `resolved` would render a real member at the 'anonymous'
  // rung (topic locks, upsell deck) for a frame, then snap to unlocked (M6
  // first-paint guard; launch audit 2026-09-09). The entitlement read is
  // typically faster than the card fetch, so this adds no perceptible delay.
  if (!cards || !resolved) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.amber} />
      </View>
    );
  }

  return (
    // The dots keep the place they had above the 60-pt bottom bar: the
    // circle menu's MENU button sits below them now (owner 2026-11-20).
    <View style={[styles.root, { paddingTop: insets.top + 16, paddingBottom: menuClearance(insets.bottom) + 2 }]}>
      {/* Top-left About button (owner 2026-08-12): a plain text button in the
          corner → the About popup. Absolutely positioned so the centered hero
          below is undisturbed. */}
      <Pressable
        style={[styles.aboutBtn, { top: insets.top + 8 }]}
        onPress={() => {
          markAboutOpened();
          setAboutOpen(true);
        }}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel="About Pro Audio Training Academy"
      >
        <AttractText active={attract.about} glow style={styles.aboutBtnText} maxFontSizeMultiplier={HOME_MAX}>
          About
        </AttractText>
      </Pressable>
      {/* Replay intro video (owner 2026-10-09): small text + icon, right below
          About. Plays the onboarding video again, then its landing page. */}
      <Pressable
        style={[styles.replayBtn, { top: insets.top + 36 }]}
        onPress={() => (navigation as any).navigate('IntroVideo', { replay: true })}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Replay intro video"
      >
        {/* The replay arrow, inline: a ResetIcon import would add a module to
            the app-start graph (capped at 260, perfStartTrim). */}
        <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={12} height={12} viewBox="0 0 24 24">
          <Path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z" fill={REPLAY_GREEN} />
        </Svg>
        <Text style={styles.replayBtnText} maxFontSizeMultiplier={HOME_MAX}>Replay intro</Text>
      </Pressable>
      <AboutHomeSheet visible={aboutOpen} onClose={() => setAboutOpen(false)} />
      {privacyVariant
        ? (() => {
            // Loaded on demand: the app-start graph stays inside its cap (perfStartTrim).
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            const { PrivacyNotice } = require('../../features/intro/PrivacyNotice') as typeof import('../../features/intro/PrivacyNotice');
            return (
              <PrivacyNotice
                variant={privacyVariant}
                wanted
                hold={aboutOpen || upgradeOpen || exploreArea != null}
                onGotIt={privacyVariant === 'guest' ? settleGuestPrivacyNotice : answerAccountPrivacy}
              />
            );
          })()
        : null}

      {/* Top-right Membership button (owner 2026-08-12): opposite About →
          opens the academy Paywall. Same absolute-corner treatment.
          NOT for members (owner 2026-09-30): they manage their membership
          from Settings › MEMBERSHIP. Hidden until the tier is KNOWN — a
          failed read (resolved, no tier) is not a non-member (tier sweep
          2026-10-03). */}
      {upsell ? (
        <Pressable
          style={[styles.membershipBtn, { top: insets.top + 8 }]}
          onPress={() => (navigation as any).navigate('Paywall')}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Membership"
        >
          <Text style={styles.aboutBtnText} maxFontSizeMultiplier={HOME_MAX}>Membership</Text>
        </Pressable>
      ) : SHOW_COMMUNITY_ON_HOME && memberOpen ? (
        // Members (owner 2026-11-01): the same corner opens the Audio
        // Community on EXPLORE, where Membership stands for everyone else.
        // Only on a CONFIRMED membership (useMemberGate 'open').
        <Pressable
          style={[styles.membershipBtn, { top: insets.top + 8 }]}
          onPress={() => (navigation as any).navigate('AudioCommunityDirectory', { tab: 'explore' })}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Audio Community"
        >
          <Text style={styles.aboutBtnText} maxFontSizeMultiplier={HOME_MAX}>Audio Community</Text>
        </Pressable>
      ) : null}
      {/* New Messages (owner 2026-11-01): a text button on the right, on the
          Replay intro row, ONLY while a contact request or an unread message
          is waiting (the same server count as the PROFILE tab badge; an
          unknown count shows nothing). Opens the directory on REQUESTS. */}
      {/* The academy's message (owner 2026-11-17) [MD:D68]: while it is
          unread, New Messages opens it, for everyone (guests too). Once it is
          read, this row goes back to the inbox / Audio Community below. */}
      {academyUnread ? (
        <Pressable
          style={[styles.newMsgBtn, { top: insets.top + 36 }]}
          onPress={() => (navigation as any).navigate('AcademyMessage')}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="New messages. A message from the academy."
        >
          <View style={styles.newMsgDot} />
          <Text style={styles.newMsgText} maxFontSizeMultiplier={HOME_MAX}>New Messages</Text>
        </Pressable>
      ) : !SHOW_COMMUNITY_ON_HOME ? null : (badgeCount(inbox) ?? 0) > 0 ? (
        <Pressable
          style={[styles.newMsgBtn, { top: insets.top + 36 }]}
          onPress={() => (navigation as any).navigate('AudioCommunityDirectory', { tab: 'requests' })}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`New messages. ${badgeA11y(inbox)}`}
        >
          <View style={styles.newMsgDot} />
          <Text style={styles.newMsgText} maxFontSizeMultiplier={HOME_MAX}>New Messages</Text>
        </Pressable>
      ) : freeAccount ? (
        // Unpaid accounts (owner 2026-11-02): the same row takes turns —
        // New Messages while something is waiting, otherwise Audio Community
        // (members have it in the Membership corner instead).
        <Pressable
          style={[styles.newMsgBtn, { top: insets.top + 36 }]}
          onPress={() => (navigation as any).navigate('AudioCommunityDirectory', { tab: 'explore' })}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Audio Community"
        >
          <Text style={styles.communityText} maxFontSizeMultiplier={HOME_MAX}>Audio Community</Text>
        </Pressable>
      ) : null}

      {/* Home-screen hero: large, centered logo + wordmark, dropped a little
          lower so this reads as the app's front door, not a small header
          (Booth 2026-07-09d). */}
      <View style={styles.hero}>
        {/* DEV-ONLY hidden toggle (no-op in release — the provider setter is
            __DEV__-guarded): long-press WORDMARK = cycle mock entitlement. */}
        <View accessibilityRole="image" accessibilityLabel="Pro Audio Training Academy">
          {compactHeader ? null : <BrandLogo size={54} />}
        </View>
        <Pressable
          onLongPress={() => {
            if (!__DEV__) return;
            const order = ['anonymous', 'free', 'academy', 'lapsed'] as const;
            const next = order[(order.indexOf(entitlement) + 1) % order.length];
            setEntitlement(next);
            notify('DEV', `entitlement → ${next}`);
          }}
          delayLongPress={600}
        >
          {/* One line at any text size: wrapping added a ~43-pt second line
              that pushed the fixed-height card off its row. */}
          <Text style={styles.heroWordmark} maxFontSizeMultiplier={HOME_MAX} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            Pro Audio <Text style={styles.heroAccent}>Training Academy</Text>
          </Text>
        </Pressable>
      </View>

      {/* Two links above the course carousel (user request 2026-07-17): the
          per-category award buttons are replaced by CURRICULUM (academic goals
          + programs) and AWARDS (the awards pages, swipeable between all
          categories). */}
      <View style={styles.awards}>
        {/* Top nav buttons (user request 2026-07-22): Explore · Certificates ·
            Programs · Pro Registry · Enrollments — each opens the shared swipe
            pager on its page. */}
        <View style={styles.awardsRow}>
          <Pressable
            style={styles.awardBtn}
            onPress={() => {
              markExploreOpened();
              (navigation as any).navigate('Awards', { category: 'curriculum' });
            }}
            accessibilityRole="button"
            accessibilityLabel="Explore the Academy"
          >
            <AttractRing active={attract.explore} />
            <Text
              style={[styles.awardBtnText, attract.explore && styles.awardBtnTextAttract]}
              maxFontSizeMultiplier={HOME_MAX}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.6}
            >
              Explore
            </Text>
          </Pressable>
          <Pressable
            style={styles.awardBtn}
            onPress={() => (navigation as any).navigate('Awards', { category: 'specialization' })}
            accessibilityRole="button"
            accessibilityLabel="Specialization certificates"
          >
            <Text style={styles.awardBtnText} maxFontSizeMultiplier={HOME_MAX} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
              Certificates
            </Text>
          </Pressable>
          <Pressable
            style={styles.awardBtn}
            onPress={() => (navigation as any).navigate('Awards', { category: 'program' })}
            accessibilityRole="button"
            accessibilityLabel="Certificate programs"
          >
            <Text style={styles.awardBtnText} maxFontSizeMultiplier={HOME_MAX} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
              Programs
            </Text>
          </Pressable>
          <Pressable
            style={styles.awardBtn}
            onPress={() => (navigation as any).navigate('Awards', { category: 'directory' })}
            accessibilityRole="button"
            accessibilityLabel="Pro Registry — get discovered"
          >
            <Text style={styles.awardBtnText} maxFontSizeMultiplier={HOME_MAX} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
              Pro Registry
            </Text>
          </Pressable>
          {/* The green ENROLLMENTS button moved to its own Home card, right of the
              Glossary card (owner 2026-10-14). */}
        </View>
      </View>

      {compactHeader ? null : (
        <Text style={styles.academyTitle} accessibilityLiveRegion="polite" maxFontSizeMultiplier={HOME_MAX} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {deckHeadline(displayDeck?.[activeIdx]?.kind)}
        </Text>
      )}

      {/* M8 (2026-09-07): the "stranded session" recovery banner was dead code
          (setStrandedSession was only ever called with false) and REMOVED — a
          saved account with a missing student record must NOT be told it's
          stranded (owner ruling 2026-09-05, see DashboardScreen); it self-heals
          to the usable public catalog below, which is the intended behaviour. */}

      <DeckDimsContext.Provider value={cd}>
      <FlatList
        ref={listRef}
        onLayout={(e) => {
          const h = Math.round(e.nativeEvent.layout.height);
          setDeckRowH((prev) => (prev === h ? prev : h));
        }}
        data={displayDeck}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(c) => c.id}
        extraData={[activeIdx, cd.w]}
        snapToInterval={cd.w + CARD_GAP}
        decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: sidePad, gap: CARD_GAP, alignItems: 'center' }}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
        getItemLayout={(_d, i) => ({ length: cd.w + CARD_GAP, offset: (cd.w + CARD_GAP) * i, index: i })}
        // ⛔ WINDOWED (Sentry APE-STUDIO-W/R/S, 2026-10-07): the list's
        // defaults (initialNumToRender 10, windowSize 21) mounted all ~30 cards
        // — art, gradients, captions, keys — and an accessibility client walks
        // every one of them. Three screens' width either side of the centred
        // card is plenty for a fling; getItemLayout keeps scrollToIndex exact.
        initialNumToRender={3}
        maxToRenderPerBatch={3}
        windowSize={7}
        renderItem={({ item, index }) => (
          <View>
            <MemoCourseCardView
              item={item}
              onOpenGlossary={openGlossary}
              onOpenTools={openTools}
              onOpenLab={openLab}
              onOpenStartHere={openStartHere}
              onOpenCalculators={openCalculators}
              onOpenCareerFinder={openCareerFinder}
              onOpenEnrollments={openEnrollments}
              onOpenPublic={openPublicCourse}
              onLockedPress={openUpgrade}
              onOpenMore={openMore}
              onOpenShowcase={setExploreArea}
              onOpenTopic={openTopic}
              onOpenBundle={openBundle}
              academy={academy}
            />
            {/* Featured-card shimmer — overlays the CARD (bottom CARD_H of the
                cell; the caption strip sits above), taps pass through. */}
            <CardShimmer active={index === activeIdx} dims={cd} />
          </View>
        )}
      />
      </DeckDimsContext.Provider>

      {/* Study Area EXPLORE (owner 2026-09-16): the area's credential picker /
          popup. Fallback = the curriculum browser EXPLORE opened before. */}
      <StudyAreaExplore
        area={exploreArea}
        onClose={() => setExploreArea(null)}
        onProgress={(c) => (navigation as any).navigate('AwardProgress', { awardType: c.kind, awardId: c.id, awardName: c.name })}
        // Once enrolled: straight into the dashboard with this credential's
        // FIRST topic already loaded, or across to My Enrollments.
        onStudy={(c) => {
          // First STUDYABLE topic — never a core / the lab requirement (gs3081),
          // whose focus would never land (night pass 2 2026-10-01, hardening).
          const first = c.topics.find((gs) => !COREQ_TOPIC_GS.includes(gs));
          (navigation as any).navigate('Study', {
            screen: 'Dashboard',
            params: first != null ? { focusGs: first } : undefined,
          });
        }}
        onEnrollments={() => (navigation as any).navigate('Awards', { category: 'enrollment' })}
        onFallback={() => {
          setExploreArea(null);
          (navigation as any).navigate('Awards', { category: 'curriculum' });
        }}
      />

      {/* ONE ROW of dots, always (small-screen pass 2026-09-30): the two new
          cards made the row wrap on a 375-wide phone, and the second row pushed
          the carousel down and clipped the card captions. */}
      {/* Push the scroll dots down to sit just above the bottom nav bar. */}
      <View style={{ flex: 1 }} />

      {/* The dots are a page indicator: ONE accessible element that says the
          position, instead of ~30 unlabelled views (APE-STUDIO-W/R/S). */}
      <View
        ref={dotRowRef}
        style={[styles.dots, { gap: dotFit.gap }]}
        // Drag along the dots to move through the cards (UX review 2026-10-15).
        hitSlop={{ top: 14, bottom: 8 }}
        onStartShouldSetResponder={() => (displayDeck?.length ?? 0) > 1}
        onResponderGrant={(e) => {
          const px = e.nativeEvent.pageX;
          scrubIdx.current = -1;
          dotRowRef.current?.measureInWindow((x, _y, w) => {
            dotRowBox.current = { x, w };
            scrubDots(px);
          });
        }}
        onResponderMove={(e) => scrubDots(e.nativeEvent.pageX)}
        accessible={!!displayDeck?.length}
        accessibilityElementsHidden={!displayDeck?.length}
        accessibilityLabel={displayDeck?.length ? `Card ${activeIdx + 1} of ${displayDeck.length}` : undefined}
      >
        {(displayDeck ?? []).map((c, i) => {
          const color = dotColorFor(c);
          const active = i === activeIdx;
          return (
            <View
              key={c.id}
              style={[
                styles.dot,
                { width: dotFit.size, height: dotFit.size, backgroundColor: color, opacity: active ? 1 : 0.4 },
                active && {
                  width: dotFit.size + 11,
                  shadowColor: color,
                  shadowOpacity: 1,
                  shadowRadius: 6,
                  shadowOffset: { width: 0, height: 0 },
                },
              ]}
            />
          );
        })}
      </View>

      {/* CM2: academy-locked tap → upgrade surface (verbatim §2 copy). Auth
          affordances omitted here — this surface shows post-sign-in too; the
          paywall route lands in CM7. */}
      <UpgradeSheet
        visible={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        onSeePlans={() => {
          setUpgradeOpen(false);
          (navigation as any).navigate('Paywall');
        }}
      />

      {/* Guest sign-up gate (owner decision 2026-07-26): a session-less guest
          tapping a non-free topic is invited to create a free account rather than
          dropped into a paid topic. Free topics open normally into Study. */}
      <PrePaywallPrompt
        visible={guestGateOpen}
        onClose={() => setGuestGateOpen(false)}
        title="This topic is part of Academy membership"
        lines={[
          'Start with a free account, then add membership. Pro Audio Safety and DAW Fundamentals & Session Management are open to explore right now.',
        ]}
        primaryLabel="CREATE FREE ACCOUNT"
        onPrimary={() => {
          setGuestGateOpen(false);
          (navigation as any).navigate('Auth');
        }}
        dismissLabel="NOT NOW"
      />

      {/* "Our Commitment to You" moved to the Glossary (owner 2026-10-09): it
          appears once, after ~4 minutes of first-time Glossary use
          (glossaryUseTimer.ts). New users meet the intro video and its landing
          page first. */}
    </View>
  );
}

// Replay intro (owner 2026-10-09): a dimmer green than the app's success green.
const REPLAY_GREEN = '#2a9a48';

const styles = StyleSheet.create({
  // Tighter vertical rhythm (Booth 2026-07-15) so the shrunk cards + their
  // eyebrow captions all fit without clipping.
  root: { flex: 1, backgroundColor: colors.screenBg, gap: 14, paddingBottom: 16 },
  center: {
    flex: 1,
    backgroundColor: colors.screenBg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
  },
  errorText: { fontFamily: fonts.barlowRegular, fontSize: 14, color: colors.textSub, textAlign: 'center' },
  hero: { alignItems: 'center', gap: 8, marginTop: 6, paddingHorizontal: 24 },
  // Top-left About text button — absolute so it sits in the corner without
  // pushing the centered hero down (owner 2026-08-12).
  // `top` is set inline from insets.top so the buttons clear the status bar
  // (clock / battery / Wi-Fi) — absolute children anchor to the screen's top
  // edge, not the root's safe-area padding (owner 2026-08-12 fix).
  aboutBtn: { position: 'absolute', left: 8, zIndex: 10, paddingVertical: 6, paddingHorizontal: 6 },
  aboutBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 0.6, color: colors.amberLabel },
  replayBtn: { position: 'absolute', left: 8, zIndex: 10, flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 6 },
  replayBtnText: { fontFamily: fonts.barlowMedium, fontSize: 11, letterSpacing: 0.3, color: REPLAY_GREEN },
  membershipBtn: { position: 'absolute', right: 8, zIndex: 10, paddingVertical: 6, paddingHorizontal: 6 },
  newMsgBtn: { position: 'absolute', right: 8, zIndex: 10, flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 4, paddingHorizontal: 6 },
  // Red dot (owner 2026-11-01): the house alert red (peak readouts, #ff5a48).
  newMsgDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#ff5a48' },
  newMsgText: { fontFamily: fonts.barlowMedium, fontSize: 11, letterSpacing: 0.3, color: colors.amber },
  communityText: { fontFamily: fonts.barlowMedium, fontSize: 11, letterSpacing: 0.3, color: colors.amberLabel },
  // Curriculum + Awards links row above the carousel (user request 2026-07-17).
  awards: { marginTop: 8, paddingHorizontal: 20, gap: 6, alignItems: 'center' },
  // 5 buttons now (user request 2026-07-22) — tighter gap/padding to fit.
  awardsRow: { flexDirection: 'row', gap: 5, alignSelf: 'stretch' },
  awardBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 3,
    borderRadius: 8,
    backgroundColor: '#161616',
    borderWidth: 1,
    borderColor: '#2c2c2c',
  },
  awardBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11.5, letterSpacing: 0.3, color: colors.textSecondary },
  // Explore's label goes amber while its first-run "start here" cue is active.
  awardBtnTextAttract: { color: '#ffc64d' },
  // Enrollment button green when the user is paid (academy); gray otherwise.
  enrollBtnOn: { borderColor: 'rgba(55,224,95,.7)', backgroundColor: 'rgba(55,224,95,.1)' },
  enrollBtnTextOn: { color: '#37e05f' },
  heroWordmark: {
    fontFamily: fonts.oswaldBold,
    fontSize: 24,
    letterSpacing: 0.5,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  heroAccent: {
    fontFamily: fonts.oswaldMedium,
    color: colors.amber,
    textShadowColor: 'rgba(255,180,0,.4)',
    textShadowRadius: 8,
    textShadowOffset: { width: 0, height: 0 },
  },
  // Sized to match the AWARDS label and dropped lower / closer to the cards
  // below it (Booth 2026-07-15).
  academyTitle: {
    fontFamily: fonts.oswaldMedium,
    fontSize: 14,
    letterSpacing: 1.2,
    color: '#fff',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: -6,
  },
  // Full-bleed image card (Booth 2026-07-09 redesign).
  cardOuter: { width: CARD_W },
  // Small type caption + thin rule ABOVE each card (Booth 2026-07-11).
  cardAbove: { marginBottom: 9, paddingHorizontal: 3 },
  cardAboveText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 2.2, marginBottom: 5 },
  cardAboveRule: { height: 1, borderRadius: 1, opacity: 0.55 },
  card: {
    width: CARD_W,
    height: CARD_H,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    padding: 20,
    justifyContent: 'space-between',
  },
  cardImg: { borderRadius: 16 },
  // Subtle warm-blue outer glow around the Glossary card's blue frame (user
  // request 2026-07-18) — small radius, low opacity so it only whispers.
  glossaryGlow: {
    borderRadius: 16,
    shadowColor: '#6bb8ff',
    shadowOpacity: 0.45,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
  cardNoImg: { backgroundColor: '#141414' }, // fallback when a course has no art
  // "+ XX other" tally card (user request 2026-07-18).
  moreCard: {
    backgroundColor: '#141416',
    borderColor: '#33343a',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  moreCount: { fontFamily: fonts.oswaldBold, fontSize: 56, color: colors.textPrimary, letterSpacing: 0.5 },
  moreLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 15, letterSpacing: 2, color: colors.textSecondary },
  moreSub: { fontFamily: fonts.barlowRegular, fontSize: 13, color: colors.textSub },
  moreCta: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: '#5bb0ff' },
  // User-placed Home topic card (paid Home customizer, user request 2026-07-22).
  homeTopicCard: {
    backgroundColor: '#161225',
    borderColor: 'rgba(196,162,255,.5)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  homeTopicName: {
    fontFamily: fonts.oswaldMedium,
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: 0.3,
    color: '#ffffff',
    textAlign: 'center',
    paddingHorizontal: 8,
    marginTop: 6,
  },
  homeTopicSubject: { fontFamily: fonts.barlowRegular, fontSize: 13, color: '#b7a7e0', textAlign: 'center' },
  homeTopicCta: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.2, color: '#c4a2ff' },
  // Ear Training & Critical Listening Lab card (Phase 1 SHELL) — ear-training
  // green, self-contained (no external art).
  labCard: {
    backgroundColor: '#0e1a12',
    borderColor: 'rgba(55,224,95,.5)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  labIcon: { fontSize: 52, marginBottom: 4 },
  labTitle: {
    fontFamily: fonts.oswaldMedium,
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: 0.3,
    color: '#ffffff',
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  labSub: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18, color: '#9fe6b5', textAlign: 'center', paddingHorizontal: 10 },
  labCta: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.2, color: '#5bff85' },
  lockTint: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(120,120,120,0.24)',
  },
  cardEyebrow: {
    fontFamily: fonts.mono,
    fontSize: 13,
    letterSpacing: 1.3,
    textShadowColor: 'rgba(0,0,0,.8)',
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 1 },
  },
  // The gold key word inside a card title (owner 2026-10-14).
  cardTitleKey: { color: colors.gold },
  // The free topics' caption above the card: green Free · Study icon + Study Topic (owner 2026-10-23),
  // in the Study orange since owner 2026-11-24 ("Orange everywhere").
  freeTopicRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 5 },
  // Same face as the Eyebrow caption; three short words, so one line at every width.
  freeTopicText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.6 },
  freeTopicFree: { color: '#5bff85', marginRight: 10 },
  freeTopicIcon: { width: 15, height: 15, marginRight: 5 },
  freeTopicStudy: { color: STUDY_COLOR },
  cardTitle: {
    fontFamily: fonts.oswaldMedium,
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: 0.4,
    color: '#ffffff',
    marginTop: 8,
    textShadowColor: 'rgba(0,0,0,.85)',
    textShadowRadius: 8,
    textShadowOffset: { width: 0, height: 1 },
  },
  // Tools-card subtitle under the title (Booth 2026-07-11).
  cardSubtitle: {
    fontFamily: fonts.barlowRegular,
    fontSize: 13.5,
    lineHeight: 18,
    color: '#e6e6e6',
    marginTop: 5,
    textShadowColor: 'rgba(0,0,0,.85)',
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 1 },
  },
  // Tools tutorial line, inside the card below the title — deeper glossary blue
  // with a shadow so it stays legible over the card art (Booth 2026-07-15).
  cardToolsSub: {
    fontFamily: fonts.barlowRegular,
    fontSize: 13.5,
    lineHeight: 18,
    color: '#5bb0ff',
    marginTop: 6,
    textShadowColor: 'rgba(0,0,0,.85)',
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 1 },
  },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center', flexWrap: 'wrap' },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#2e2e2e' },
});
