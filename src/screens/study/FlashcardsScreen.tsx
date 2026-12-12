/**
 * S2 — Flashcards (r6 LOCKED; NO r8 difficulty banner) + Booth change orders
 * 2026-07-07/08:
 *  - Header shows the TOPIC under study as a subtitle.
 *  - Filter row: ABBREVIATED difficulty chips (ALL / BEG / INT / ADV) + order
 *    controls (A–Z / Shuffle; pressing Shuffle re-shuffles).
 *  - Level views (1–6, see LEVEL_LABELS / ALL_LEVELS) carry a labeled subtitle.
 *    In regular flip mode the TERM IS DELIBERATELY HIDDEN (user request
 *    2026-07-24) — term + definition appear together only in the eyeball SOLO
 *    view. (Corrected 2026-09-11: this said "full-word chips" and "(1–5) keep
 *    the term visible", both of which the code contradicts.)
 *  - LED + % readout creep via studyDisplayPct.
 *  - 🔒 NON-DESTRUCTIVE KNOWN MODEL (Booth #3, 2026-07-08): marking a card
 *    known sends known:true (earning progress credit) and hides the card
 *    LOCALLY (persisted per topic). "Unmark"/"Reset All Known" only clear the
 *    LOCAL hidden list so cards return to the deck — known:false is NEVER
 *    emitted, so server progress, the gate, and the LED can never regress.
 *  - Controls pinned to the bottom; card flexes to fill.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { AccessibilityInfo, ActivityIndicator, BackHandler, FlatList, PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
// expo-image, not react-native's Image (perf hunt 2026-10-03): term art is
// prefetched into expo-image's MEMORY + DISK cache, so the next card's picture
// is already decoded when the swipe lands, and a revisit (even after a
// relaunch) paints from disk instead of the network. RN's Image.prefetch kept
// nothing across launches on iOS and decoded on the main thread.
import { Image } from 'expo-image';
// DimModal, not react-native's (bug pass 2, 2026-09-30): the raw Modal was no
// overlay HOST, so a SpeakButton's audio-output gate or a confirm raised from
// inside full screen / the term list could not appear on iOS (and drew behind
// on Android). The Low-Light wash comes with it.
import { Modal } from '../../components/DimModal';
import { HOST_DISMISS_MS } from '../../components/DimModal';
import { rootModalHoldMs } from '../../components/DimModal';
import { ALL_ORIENTATIONS } from '../../components/modalOrientations';
import { confirmDialog, notify } from '../../lib/confirm';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { armSaveFailureReport } from '../../features/storage/saveFailureNotice';
import { TopicWelcomeSheet } from '../../features/intro/TopicWelcomeSheet';
import { FoundationsAutoPopup } from '../../features/foundations/TopicFoundationsSheet';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { menuClearance } from '../../components/nav/circleMenuPlaces';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { GlassButton } from '../../components/GlassButton';
import { LedMeterWell, segmentsForPct } from '../../components/LedMeter';
import { StudioButton } from '../../components/StudioButton';
import { DeckIcon } from '../../components/DeckIcon';
import { AckFlash, useAckTint } from '../../components/AckFlash';
import { useCoachMark } from '../../lib/coachMark';
import { isHazardTerm } from '../../lib/hazard';
import { useShake } from '../../lib/useShake';
import { CautionBadge } from '../../components/CautionBadge';
import { BRAND_MAX_FONT_SCALE, colors, fonts } from '../../theme/tokens';
import { cardColumn } from '../../theme/readingColumn';
import {
  fetchGlossaryItemsByIds,
  fetchMethodState,
  fetchTopicItems,
  fetchTopicMedia,
  fetchTermTopicNames,
  studyDisplayPct,
  type GlossaryItem,
  type ItemStates,
} from '../../features/study/api';
import { studyLoadMessage, studyLoadReason } from '../../features/study/sessionRetry';
import {
  FLAGGED_TOPIC_ID,
  readTermList,
  setInTermList,
  toggleBookmark,
  toggleTermList,
  removeBookmarks,
  removeManyFromTermList,
  useBookmarks,
  useBookmarksUnreadable,
  useTermList,
  useTermListUnreadable,
} from '../../features/flags/flaggedStore';
import { BookmarkIcon, TermSelectIcons } from '../../features/flags/TermSelectIcons';
import { consumeDevPreview } from '../../features/dev/devPreview';
import { devBypass } from '../../config/devMode';
import { IntroSheet, useScreenIntro } from '../../features/intro/ScreenIntroOverlay';
import { useOverlaysSuppressed } from '../../features/dev/popupSuppressStore';
import { INTRO_STORAGE_PREFIX, SCREEN_INTROS } from '../../features/intro/screenIntros';
import { countTopicScopeCard, isTopicScopeTopic, TOPIC_SCOPE_CARDS, TOPIC_SCOPE_LIST_MS } from '../../features/intro/topicScopeNote';
import { emitStudyProgress, StudySession } from '../../features/study/sync';
import { markTermsExempt } from '../../features/study/termsExempt';
import { supabase } from '../../lib/supabase';
import { safeSession } from '../../lib/getSessionSafe';
import { isRealAccount } from '../../features/commercial/realAccount';
import { useGuestWording, useMemberGate, useTier } from '../../features/commercial/useTier';
import { MEMBERSHIP_NOT_CONFIRMED, type MemberGate } from '../../features/commercial/tier';
import {
  loadLocalMethodStates,
  mergeItemStates,
  saveLocalMethodStates,
} from '../../features/study/localProgress';
import { ResetIcon } from '../../components/ResetIcon';
import { LinkIcon } from '../../components/LinkIcon';
import { sendFeedback } from '../../lib/feedback';
import {
  useSessionTimer,
  SessionTimerButton,
  SessionTimerPill,
  SessionTimerModal,
  SessionTimerBanner,
} from '../../features/study/SessionTimer';
import { incBrainOutput, resetBrainOutput, setRunning, usePaceSettings, useRunning } from '../../features/study/paceStore';
import { recordPaceSession } from '../../features/study/paceRecords';
import { PaceTimerBar } from '../../features/study/PaceTimerBar';
import { PaceTimerModal } from '../../features/study/PaceTimerModal';
import { setLastStudyLocation } from '../../features/study/lastStudyLocation';
import { StudyHeader } from './StudyHeader';
import { GuestStartReminder } from '../../features/lab/GuestStartReminder';
import type { StudyStackParamList } from '../../navigation/types';
import { safeGoBack } from '../../lib/safeGoBack';
import { ResearchMoreLink } from '../../features/research/ResearchMoreLink';
import { fsShouldCapture, fsShouldClaim, fsSwipeAction, relatedTermsText, stepSectionLevel } from '../../features/study/flashcardGestures';
import { deckNameIndex, formatAlsoCalled } from '../../features/glossary/alsoCalled';

/**
 * The user's own "Flagged" pseudo-topic (Booth 2026-07-18): the Dashboard's
 * Flagged card studies the shared flagged list through this screen. It has no
 * server achievement row, so server method-state/progress sync is skipped —
 * study here is browse/review (local-only), by design for now.
 * (FLAGGED_TOPIC_ID lives in flaggedStore so the Dashboard doesn't import a
 * screen module; it is imported with the store functions above.)
 */

type Props = NativeStackScreenProps<StudyStackParamList, 'Flashcards'>;

// Six definition views (Booth 2026-07-08: Mistakes and Related Terms split).
const LEVEL_LABELS = [
  'DEFINITION',
  'PLAIN ENGLISH',
  'PURPOSE & APPLICATION',
  'SCENARIOS',
  'MISTAKES',
  'RELATED TERMS',
] as const;
/** Friendly checklist labels for the "show on reveal" FILTERS popup (Booth
 *  2026-07-09d). Index 0..5 → levels 1..6, aligned with LEVEL_LABELS. */
const SECTION_LABELS = [
  'Definition',
  'Plain English',
  'Purpose & Application',
  'Scenarios',
  'Mistakes',
  'Related Terms',
] as const;
const ALL_LEVELS = [1, 2, 3, 4, 5, 6];
/** Which sections show when a card is revealed — a device-global preference. */
const SECTIONS_KEY = 'ape:fcSections';
/** Show/hide term media (images) on the card — device-global (user request
 *  2026-07-17). Default ON. */
const SHOW_MEDIA_KEY = 'ape:fcShowMedia';
/** Show/hide the tappable in-definition glossary links — device-global, default
 *  ON (owner 2026-08-13). Toggling on any card applies to every definition. */
const SHOW_LINKS_KEY = 'ape:fcShowLinks';
/** A saved list (custom / bookmarks / known) whose stored copy could not be
 *  read — the Glossary's CUSTOM_UNREADABLE pattern (toddler 2 2026-12-02). */
const SAVED_LIST_UNREADABLE =
  'This saved list couldn’t be read on this device just now. Nothing has been removed — it’ll show again once the list can be read.';

/**
 * In-definition links: names that link only as the card spells them, keyed by
 * lower-cased name. An all-capitals or one/two-character name is usually an
 * everyday word in another case ("AND", "OR", "IT"; "and", "or", "it"). When a
 * key also has an ordinary spelling ("Pan" beside "PAN"), any case links.
 */
function exactCaseNames(
  items: readonly { term: string; also_called?: readonly string[] | null }[],
): Map<string, Set<string>> {
  const exact = new Map<string, Set<string>>();
  const anyCase = new Set<string>();
  for (const it of items) {
    for (const raw of [it.term, ...(it.also_called ?? [])]) {
      const name = raw.trim();
      const key = name.toLowerCase();
      if (name.length <= 2 || (name === name.toUpperCase() && name !== key)) {
        exact.set(key, (exact.get(key) ?? new Set<string>()).add(name));
      } else {
        anyCase.add(key);
      }
    }
  }
  for (const key of anyCase) exact.delete(key);
  return exact;
}

type Difficulty = 'beginner' | 'intermediate' | 'advanced';

/** The one-time tutorials this screen presents itself (T2, T3, the DAW note). */
type TutorialKey = 'flashcardsCustomize' | 'flashcardsPower' | 'flashcardsTopicScope';

/** Retire a tutorial. Silent on purpose: the app's tutorial seen-flag — a
 *  lost flag offers it once more. Nothing is kept under the dev bypass. */
function markTutorialSeen(key: TutorialKey): void {
  if (!devBypass('alwaysShowIntros')) void AsyncStorage.setItem(INTRO_STORAGE_PREFIX + key, '1').catch(() => {});
}

/** Long-press popup list selectors (Booth 2026-07-11 / 2026-07-18). */
type TermListSelKey =
  | 'all'
  | 'beginner'
  | 'intermediate'
  | 'advanced'
  | 'unseen'
  | 'known'
  | 'bookmark'
  | 'starred';

const hiddenKey = (achievementId: string) => `ape:fcHidden:${achievementId}`;
// The old per-topic bookmarked/flag list (`ape:fcHard:<id>`) is retired — flags now
// live on the ONE shared list in features/flags/flaggedStore (Booth 2026-07-18).


function seededShuffle<T>(arr: T[], seed: number): T[] {
  // Deterministic per seed so the deck doesn't reshuffle on every render.
  const a = [...arr];
  let s = seed || 1;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) % 2147483647;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function levelText(item: GlossaryItem, level: number, gate: MemberGate, guest = false): string {
  const member = gate !== 'locked';
  const join = (a?: string[] | null) => (a && a.length ? a.map((s) => `• ${s}`).join('\n') : null);
  // A side with no authored content used to show the DEFINITION silently under
  // the other side's label ("MISTAKES" reading exactly like "DEFINITION" —
  // eyes-on reader, text audit 2026-09-05). Say why, then show the definition.
  // `common_mistakes` is masked SERVER-SIDE for non-members (glossary_study_v
  // via has_academy_access(), handoff 2026-07-16), so for them the honest
  // reason is the tier, not missing content.
  const fallback = (what: string) => `(No ${what} written for this term yet — here is its definition.)\n\n${item.definition}`;
  const memberOnly = (what: string) => `(${what} are an Academy member feature — here is the definition.)\n\n${item.definition}`;
  // Membership read FAILED (tidy hunt 5, 2026-10-03): the server may have
  // masked the note, so "none written yet" would be a false claim. Say so.
  const notConfirmed = (what: string) =>
    `(${MEMBERSHIP_NOT_CONFIRMED} ${what} can’t be shown until your membership is confirmed — here is the definition.)\n\n${item.definition}`;
  switch (level) {
    case 1:
      return item.definition;
    case 2:
      return item.plain_english ?? fallback('plain-English version');
    case 3:
      return [item.purpose_function, item.practical_application].filter(Boolean).join('\n\n') || fallback('purpose & application note');
    case 4:
      return join(item.scenario_contexts) ?? fallback('scenarios');
    case 5:
      return (
        join(item.common_mistakes) ??
        (gate === 'unconfirmed'
          ? notConfirmed('Common-mistakes notes')
          : gate === 'checking'
            ? `(Checking your account… common-mistakes notes show once it is confirmed — here is the definition.)\n\n${item.definition}`
            : member
              ? fallback('common-mistakes note')
              : guest
                ? // Comp A 2026-12-02: on the free topics (the only ones a
                  // guest can study) the notes need a signed-in account,
                  // not a membership.
                  `(Common-mistakes notes show once you sign in — here is the definition.)\n\n${item.definition}`
                : memberOnly('Common-mistakes notes'))
      );
    case 6:
      // RELATED TERMS shows TERMS only (tester Terry, 2026-10-08): the term's
      // CATEGORY used to be appended here, so "Individual susceptibility" and
      // "Laser…" read "Recording, Mixing & Troubleshooting Concepts" as if it
      // were a related term. An empty list says so honestly.
      return relatedTermsText(item);
    default:
      return item.definition;
  }
}

type ChipTint = 'amber' | 'green' | 'orange' | 'blue' | 'purple' | 'customList';
const CHIP_TINTS: Record<ChipTint, { bg: [string, string]; border: string; fg: string }> = {
  amber: { bg: ['#2a2008', '#1a1405'], border: 'rgba(255,180,0,.65)', fg: '#ffc64d' },
  green: { bg: ['#0c2412', '#081a0c'], border: 'rgba(55,224,95,.65)', fg: '#5bff85' },
  orange: { bg: ['#2b1c0a', '#1c1206'], border: 'rgba(255,138,30,.7)', fg: '#ffa64d' },
  blue: { bg: ['#0e2033', '#081521'], border: 'rgba(47,155,255,.7)', fg: '#7fbfff' },
  purple: { bg: ['#1e1030', '#140a22'], border: 'rgba(180,91,255,.7)', fg: '#c48cff' },
  // The custom list's teal (owner 2026-10-15).
  customList: { bg: ['#0b2a2e', '#071c1f'], border: 'rgba(63,211,230,.7)', fg: '#3fd3e6' },
};

function FilterChip({
  label,
  active,
  onPress,
  onLongPress,
  activeTint = 'amber',
  disabled = false,
  icon,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  /** Long-press = list the terms in this filter's set (Booth 2026-07-11). */
  onLongPress?: () => void;
  /** Active color family — KNOWN goes green, FLAGGED orange (Booth 2026-07-08). */
  activeTint?: ChipTint;
  /** Locked out (e.g. while the reveal SOLO is engaged — user request 2026-07-18). */
  disabled?: boolean;
  /** Render an icon instead of the text label (color passed per active state). */
  icon?: (color: string) => ReactNode;
}) {
  const t = CHIP_TINTS[activeTint];
  const fg = active ? t.fg : '#999999';
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active, disabled }}
      aria-pressed={active}
      aria-disabled={disabled}
      style={disabled ? { opacity: 0.4 } : undefined}
    >
      <LinearGradient
        colors={active ? t.bg : ['#222222', '#161616']}
        style={[chipStyles.chip, { borderColor: active ? t.border : '#3a3a3a' }]}
      >
        {icon ? icon(fg) : (
          <Text style={[chipStyles.text, { color: fg }]} maxFontSizeMultiplier={CHIP_MAX_FONT_SCALE}>
            {label}
          </Text>
        )}
      </LinearGradient>
    </Pressable>
  );
}

/** Eye glyph (user request 2026-07-24) — a pointed almond outline with a
 *  concentric iris ring and a solid round pupil, for the SOLO study-view button. */
function EyeIcon({ color, pupil }: { color: string; pupil: string }) {
  return (
    <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={24} height={29} viewBox="0 0 24 29">
      {/* Natural eye lids (arched upper, flatter lower, slight tilt) — even
          taller so the iris ring + pupil read clearly (user request 2026-07-24). */}
      <Path
        d="M2 15 Q12 2 22 13.5 Q12 25 2 15 Z"
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {/* Iris ring. */}
      <Circle cx={12} cy={14.5} r={5} fill="none" stroke={color} strokeWidth={1.5} />
      {/* Center pupil (color/brightness set by caller). */}
      <Circle cx={12} cy={14.5} r={2.3} fill={pupil} />
    </Svg>
  );
}

/** Full-screen glyph — four corner brackets (an SVG, so it aligns tightly with
 *  the card's other SVG corner icons; user request 2026-07-24). */
function FullscreenIcon({ color }: { color: string }) {
  return (
    <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={23} height={23} viewBox="0 0 24 24">
      {/* Corner-bracket frame — larger within the same button (user 2026-07-24). */}
      <Path
        d="M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6"
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Thin double-sided diagonal arrow (bottom-left ↔︎ top-right), gapped from
          the brackets (user request 2026-07-24). */}
      <Path
        d="M8.5 15.5 L15.5 8.5 M15.5 8.5 L12 8.5 M15.5 8.5 L15.5 12 M8.5 15.5 L12 15.5 M8.5 15.5 L8.5 12"
        fill="none"
        stroke={color}
        strokeWidth={1.3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Shuffle glyph — two crossing arrows (replaces the SHUFFLE text). */
function ShuffleIcon({ color }: { color: string }) {
  return (
    <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={22} height={16} viewBox="0 0 21 16">
      <Path
        d="M2 4 H6 L15 12 H19"
        stroke={color}
        strokeWidth={1.7}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M16 9.5 L19 12 L16 14.5" stroke={color} strokeWidth={1.7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path
        d="M2 12 H6 L15 4 H19"
        stroke={color}
        strokeWidth={1.7}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M16 1.5 L19 4 L16 6.5" stroke={color} strokeWidth={1.7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/**
 * LARGE TEXT ON THE FLASHCARD SCREEN (build 36 tester, iPhone 13 Pro with
 * Larger Text on: "The Flashcard screens are the most difficult for me to
 * navigate and view."). At the accessibility sizes the chrome around the card
 * ate the screen: the filter chips broke onto a third row with the full-screen
 * key alone on a line, the dock keys clipped "BOOKMARK T…", and the term title
 * ran out of the card and behind ‹ PREV / NEXT ›.
 *
 * The chrome follows the OS size to a point and holds there, like the Home
 * deck (BRAND_MAX_FONT_SCALE): the chip labels (short codes beside icon-only
 * chips that do not scale at all) to 1.2 so each filter row stays one line on
 * a 390-pt phone; the dock keys, the progress readouts and the compact
 * CAUTION strip to 1.35. The TERM keeps growing well past that — to 1.6× its
 * 29-pt design size (46 pt, about the size of the largest Dynamic Type body
 * text) — and a long term then shrinks to fit the card instead of spilling.
 * The definition text, the reading surface, is not capped. The full-screen
 * card (the green key) shows everything at the OS size.
 */
const CHIP_MAX_FONT_SCALE = 1.2;
const DOCK_MAX_FONT_SCALE = BRAND_MAX_FONT_SCALE;
const TERM_MAX_FONT_SCALE = 1.6;

const chipStyles = StyleSheet.create({
  // 9 px sides (was 12): each filter row now fits ONE line down to a 375-wide
  // iPhone SE — the last chip of each row (full screen, session timer) used to
  // wrap onto a third line beside a dead black gap (tester, build 30).
  chip: { paddingVertical: 8, paddingHorizontal: 9, borderRadius: 4.5, borderWidth: 1 },
  text: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 0.9 },
});

export function FlashcardsScreen({ navigation, route }: Props) {
  // Real academy standing (not the caps bypass) — decides what the MISTAKES
  // side says when the server-masked common_mistakes is null.
  // `resolved` hold (entitlement roll-out 2026-09-11): the provider boots at
  // 'anonymous', so level 5 on a card with no authored mistakes told a paying
  // member "Common-mistakes notes are an Academy member feature" until the
  // server read landed. Unknown ⇒ read as a member.
  // KNOWN non-member only (tier sweep 2026-10-03): a failed membership read
  // (`resolved`, no tier) was told "an Academy member feature" too.
  const memberGate = useMemberGate();
  // A guest is told to sign in, not to join (levelText, MISTAKES side).
  const guestWords = useGuestWording().guest;
  // The tier the topic terms are cached under (perf decisions 2026-10-04):
  // common_mistakes is membership-masked, so the session cache is keyed by it.
  // A ref, so a tier landing mid-session never reloads the deck.
  const tierForTerms = useTier();
  const tierForTermsRef = useRef(tierForTerms);
  tierForTermsRef.current = tierForTerms;
  const { achievementId, topicName } = route.params;
  const insets = useSafeAreaInsets();
  // The circle menu's MENU button floats over the bottom-left corner (owner
  // 2026-11-20): the content ends above it (circleMenuPlaces.menuClearance).
  const menuClear = menuClearance(insets.bottom);
  const flaggedMode = achievementId === FLAGGED_TOPIC_ID;

  // Remember this exact method+topic so the Enrollments "CONTINUE LEARNING"
  // banner can resume here (re-records on every focus = true last-visited).
  useFocusEffect(
    useCallback(() => {
      setLastStudyLocation({ kind: 'method', route: 'Flashcards', achievementId, topicName });
    }, [achievementId, topicName]),
  );

  const [items, setItems] = useState<GlossaryItem[] | null>(null);
  const [states, setStates] = useState<ItemStates>({});
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  // Flag list (Booth 2026-07-18): the ONE shared flagged set (glossary star ↔︎
  // flashcards flag ↔︎ Flagged dashboard topic) via features/flags/flaggedStore.
  // Replaces the old per-topic `ape:fcHard:<id>` list.
  const bookmarked = useBookmarks(achievementId);
  // ★ starred = the user's notifications list (Booth 2026-07-18) — its own
  // view chip + popup list alongside flagged.
  const starred = useTermList('starred');
  // Global self-assessed ✓ known list (select icons) — the KNOWN chip/popup
  // shows it UNIONED with the per-topic known-hidden cards, so ✓-marks made in
  // any term list show up here too (Booth 2026-07-18 fix).
  const knownList = useTermList('known');
  // A stored list that could NOT be read is the empty stand-in, not the saved
  // list (D51; the Glossary twin, hunt 13): its popup and its filtered deck
  // say so instead of "No terms in this set" / "No cards match" (toddler 2
  // 2026-12-02).
  const bookmarksUnreadable = useBookmarksUnreadable(achievementId);
  const starredUnreadable = useTermListUnreadable('starred');
  const knownUnreadable = useTermListUnreadable('known');
  const [error, setError] = useState<string | null>(null);
  const [idx, setIdx] = useState(0);
  const [level, setLevel] = useState(0);
  const [showKnown, setShowKnown] = useState(false);
  // Multi-select difficulty (Booth 2026-07-08): empty set = ALL.
  const [diffSel, setDiffSel] = useState<Set<Difficulty>>(new Set());
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [starredOnly, setStarredOnly] = useState(false);
  const [orderMode, setOrderMode] = useState<'az' | 'shuffle'>('az');
  const [shuffleNonce, setShuffleNonce] = useState(1);
  // Tracks which cards were revealed this visit. View credit now comes from the
  // term being SHOWN (see viewedThisSession effect), so this is only kept for
  // its incidental resets elsewhere; nothing reads it for completion.
  const [, setRevealedThisVisit] = useState<Set<string>>(new Set());
  // FILTERS popup: which definition sections show when a card is revealed
  // (levels 1..6). Never empty. Device-global preference (Booth 2026-07-09d).
  const [filtersOpen, setFiltersOpen] = useState(false);
  // Full-screen distraction-free mode (Booth 2026-07-11): tap the ⛶ button
  // (the card hold came out 2026-11-05: a resting thumb opened it by accident). A short instruction guide shows the first TWO times
  // the user actually reviews terms in it (2 term-changes); open+close without
  // reviewing does NOT count.
  const [fullscreen, setFullscreen] = useState(false);
  // List-icon acknowledgement (owner 2026-10-24, "like in Glossary"): adding or
  // removing a term on Bookmarks / the Custom list flashes that list's icon in
  // the filter row once. In full screen the row is hidden, so the flash waits
  // and plays once when the row is back.
  const [ack, setAck] = useState<{ fav: number; custom: number }>({ fav: 0, custom: 0 });
  const pendingAck = useRef<'fav' | 'custom' | null>(null);
  const rowHiddenRef = useRef(false);
  rowHiddenRef.current = fullscreen;
  const ackList = useCallback((k: 'fav' | 'custom') => {
    if (rowHiddenRef.current) {
      pendingAck.current = k;
      return;
    }
    setAck((a) => ({ ...a, [k]: a[k] + 1 }));
  }, []);
  useEffect(() => {
    if (fullscreen || !pendingAck.current) return;
    const k = pendingAck.current;
    pendingAck.current = null;
    setAck((a) => ({ ...a, [k]: a[k] + 1 }));
  }, [fullscreen]);
  // …and the Bookmarks icon turns purple for 0.4 s (owner 2026-10-26).
  const favLit = useAckTint(ack.fav);
  // Reveal SOLO (user request 2026-07-18): the red "eye" button opens an inline
  // study view — term + primary definition shown together. Like a mixer solo:
  // it overrides the reveal filters and locks the FILTERS button until cleared.
  const [soloReveal, setSoloReveal] = useState(false);
  // Study Sheet review mode (user request 2026-07-18): a full-screen view that
  // shows the term AND the chosen definition sections together on one screen
  // (no tap-to-flip). Entered from the FILTERS popup.
  const [reviewMode, setReviewMode] = useState(false);
  const [showFsGuide, setShowFsGuide] = useState(false);
  const fsGuideCount = useRef(0);
  // The guide counter's read failed: the count is unknown, so it is not
  // written (a 1 over a stored 2 would replay the guide). Wave 2, 2026-10-02.
  const fsGuideReadFailed = useRef(false);
  const fsReviewed = useRef(0);
  // Long-press a filter chip → list all its terms (Booth 2026-07-11). Only the
  // list KEY is stored — rows are computed LIVE at render (2026-07-18 fix:
  // snapshot rows went stale the moment a select icon changed a list).
  const [termList, setTermList] = useState<{ title: string; key: TermListSelKey } | null>(null);
  // Names for the GLOBAL lists (known/flagged/custom): those lists span every
  // topic, so their members aren't all in THIS deck's `items`. When such a
  // popup opens we fetch the missing term names by id so the full list shows
  // (Booth 2026-07-18 fix — the popup used to intersect with the current deck,
  // hiding terms tagged in other topics). id → term.
  const [listMembers, setListMembers] = useState<Record<string, string>>({});
  /** The off-deck name read for the open list (hunt 13, K2): still under way,
   *  or FAILED — neither is "No terms in this set". */
  const [listFetch, setListFetch] = useState<'loading' | 'failed' | null>(null);
  // Tap a highlighted glossary term inside a definition → its own full-screen
  // definition; closing returns to the exact card position (Booth 2026-07-18).
  const [linkedTerm, setLinkedTerm] = useState<GlossaryItem | null>(null);
  /** Request token for openTermFromList — see there. */
  const openTermReqRef = useRef(0);
  // Leaving the screen cancels a term fetch still in flight: it must not open
  // a viewer, or tell its failure, on a screen the learner has left.
  useEffect(
    () => () => {
      openTermReqRef.current++;
    },
    [],
  );
  // Term images (Booth 2026-07-16): glossary_media url per item; ids whose
  // image failed to load (e.g. art not uploaded yet) fall back to text-only.
  const [mediaByItem, setMediaByItem] = useState<Record<string, string>>({});
  const [badImages, setBadImages] = useState<Set<string>>(new Set());
  const [sections, setSections] = useState<Set<number>>(new Set(ALL_LEVELS));
  // Show/hide term images on the card (user request 2026-07-17) — a FILTERS
  // popup toggle, device-global, default ON.
  const [showMedia, setShowMedia] = useState(true);
  // Show/hide in-definition glossary links (owner 2026-08-13) — device-global,
  // default ON. One toggle governs every card's definition text.
  const [showLinks, setShowLinks] = useState(true);
  // Optional silent session-length countdown (owner 2026-08-13) — flashcards-only.
  const sessionTimer = useSessionTimer();
  // Self-retiring "tap/swipe" hint: hides after 5 reveal round-trips, for the
  // first 5 flashcard opens app-wide (lib/coachMark.ts).
  const coach = useCoachMark('ape:coach:flashcards', 5);

  const session = useRef<StudySession | null>(null);
  /**
   * The stored hidden list could not be READ this visit (wave 2, 2026-10-02).
   * The screen then shows the server-seeded default, and a hide/unhide here
   * must not write that guess over the learner's stored list — so the list is
   * session-only until the next visit reads it.
   */
  const hiddenReadFailed = useRef(false);

  const persistHidden = useCallback(
    (next: Set<string>) => {
      if (hiddenReadFailed.current) return;
      // The learner's hide / unhide: a refusal is told (owner 2026-10-03).
      const reportRefused = armSaveFailureReport();
      void AsyncStorage.setItem(hiddenKey(achievementId), JSON.stringify([...next])).catch(() => reportRefused());
    },
    [achievementId],
  );

  const resetToStart = useCallback(() => {
    setIdx(0);
    setLevel(0);
    setRevealedThisVisit(new Set());
  }, []);

  useEffect(() => {
    let alive = true;
    hiddenReadFailed.current = false;
    (async () => {
      try {
        // Custom List pseudo-topic (user request 2026-07-18): items = the ★
        // starred list; no server method row exists, so method-state is skipped.
        // The list AFTER its read lands (final round C, 2026-10-03): a cold-start
        // tap read the empty placeholder and showed an empty deck.
        const [fetched, methodState, localStates, storedHidden, storedSections, storedShowMedia, storedShowLinks] = await Promise.all([
          flaggedMode ? readTermList('starred').then((ids) => fetchGlossaryItemsByIds([...ids])) : fetchTopicItems(achievementId, tierForTermsRef.current),
          flaggedMode ? Promise.resolve(null) : fetchMethodState(achievementId, 'flashcards'),
          // Device-mirror for the resume merge — SIGNED-IN only (owner ruling
          // 2026-08-17): an account keeps its progress; a no-account guest is
          // factory-reset each session, so guests must NOT resume from the mirror.
          flaggedMode
            ? Promise.resolve(null)
            : safeSession(supabase.auth.getSession(), 'Flashcards')
                .then(({ data }) => (isRealAccount(data.session) ? loadLocalMethodStates(achievementId, 'flashcards') : null))
                .catch(() => null),
          // Each device read is guarded ON ITS OWN (wave 2, 2026-10-02): one
          // that threw rejected this whole Promise.all, and a storage hiccup
          // on a display pref read as "could not load topic" — the topic had
          // loaded fine. A failed pref read degrades to the default; a failed
          // hidden-list read also turns its writes off (hiddenReadFailed).
          AsyncStorage.getItem(hiddenKey(achievementId)).catch(() => {
            if (alive) hiddenReadFailed.current = true;
            return null;
          }),
          AsyncStorage.getItem(SECTIONS_KEY).catch(() => null),
          AsyncStorage.getItem(SHOW_MEDIA_KEY).catch(() => null),
          AsyncStorage.getItem(SHOW_LINKS_KEY).catch(() => null),
        ]);
        if (!alive) return;
        if (storedShowMedia != null) setShowMedia(storedShowMedia !== '0');
        if (storedShowLinks != null) setShowLinks(storedShowLinks !== '0');
        fetched.sort((a, b) => a.term.localeCompare(b.term));
        setItems(fetched);
        /**
         * ⛔ CONFIRMED-EMPTY TOPIC. `fetchTopicItems` RESOLVED, so this is a real
         * "this topic has no terms mapped" answer rather than a failure — a
         * throw, the cold-start 42501 denial, or a guest read all land in the
         * catch below and can never reach here. Without this the topic sits at
         * 0% forever and locks its whole study chain and every credential that
         * requires it (overnight hunt 2026-09-23). Skipped for the Flagged
         * pseudo-topic, which is legitimately empty and has no achievement row.
         */
        if (!flaggedMode && fetched.length === 0) {
          void markTermsExempt(achievementId).then(() => emitStudyProgress());
        }
        // Term images — non-fatal, ungated (all roles read glossary_media);
        // empty map = text-only cards.
        // PREFETCH every image up front (Booth 2026-07-16) so fast swiping
        // shows art instantly from cache instead of streaming per card.
        void fetchTopicMedia(fetched.map((it) => it.id)).then((m) => {
          if (!alive) return;
          setMediaByItem(m);
          const uris = [...new Set(Object.values(m))];
          if (uris.length) Image.prefetch(uris, 'memory-disk').catch(() => {});
        });
        // MERGE the device mirror over the server row (same rule the Dashboard
        // uses for display): resume must survive a server write that is slow,
        // offline-queued, or rejected — otherwise a returning user restarts at
        // card 0 despite having just studied (owner bug 2026-08-17). The merge
        // never regresses a view/known; server truth still governs the gates.
        const st = mergeItemStates(methodState?.itemStates, localStates);
        setStates(st);
        // Local prefs are parsed in their OWN guards: a corrupt device pref must
        // degrade to the default, NOT surface as a "could not load topic" error
        // (the topic itself loaded fine off the server). Owner debug audit.
        if (storedSections != null) {
          try {
            const arr = (JSON.parse(storedSections) as number[]).filter((n) => ALL_LEVELS.includes(n));
            if (arr.length) setSections(new Set(arr));
          } catch {
            /* bad section pref — keep the default selection */
          }
        }
        // Hidden list: persisted local choice wins; first visit seeds it from
        // the server's known flags.
        let hiddenSet: Set<string> | null = null;
        if (storedHidden != null) {
          try {
            hiddenSet = new Set(JSON.parse(storedHidden) as string[]);
          } catch {
            hiddenSet = null; // bad pref → fall through to the server-seeded default
          }
        }
        setHidden(hiddenSet ?? new Set(Object.keys(st).filter((k) => !k.startsWith('_') && st[k]?.known)));
      } catch (e) {
        // ⚠️ LOG THE CAUSE. This catch was bare, and the screen's one message
        // says "check your connection" whatever actually happened — so a
        // permission denial, a bad id and a real outage were indistinguishable
        // from the outside. Finding the cold-start auth race behind it
        // (2026-09-19) took a network trace that this line would have saved.
        console.warn('[flashcards] topic load failed:', e);
        if (alive) setError(studyLoadMessage(studyLoadReason(e)));
      }
    })();

    // No server study session for the Flagged pseudo-topic (no achievement row
    // to write against) — review there is local-only by design (Booth 2026-07-18).
    if (flaggedMode) {
      return () => {
        alive = false;
      };
    }
    const s = new StudySession(achievementId, 'flashcards', () => {});
    s.start();
    session.current = s;
    return () => {
      alive = false;
      void s.stop();
      session.current = null;
    };
  }, [achievementId, flaggedMode]);

  // Mirror progress to the device so the Dashboard reflects it immediately,
  // even before the server write lands (Booth 2026-07-15).
  useEffect(() => {
    if (flaggedMode) return; // pseudo-topic: nothing to mirror
    if (Object.keys(states).length) void saveLocalMethodStates(achievementId, 'flashcards', states);
  }, [states, achievementId, flaggedMode]);

  // Deck = local study ORDER/visibility only; the progress denominator is
  // always all topic items (integrity invariant).
  const deck = useMemo(() => {
    if (!items) return [];
    const filtered = items.filter((it) => {
      // View chips are a UNION (Booth 2026-07-08 fix): KNOWN+FLAGGED lit
      // together = cards that are known OR flagged. Neither lit = the normal
      // deck (known-hidden cards excluded). UNSEEN further narrows to cards
      // never viewed (the ones still needed to reach 100%).
      const inView =
        showKnown || bookmarkedOnly || starredOnly
          ? (showKnown && (hidden.has(it.id) || knownList.has(it.id))) ||
            (bookmarkedOnly && bookmarked.has(it.id)) ||
            (starredOnly && starred.has(it.id))
          : !hidden.has(it.id);
      return (
        inView &&
        (diffSel.size === 0 || diffSel.has(it.difficulty as Difficulty))
      );
    });
    return orderMode === 'shuffle' ? seededShuffle(filtered, shuffleNonce) : filtered; // items pre-sorted A–Z
  }, [items, hidden, bookmarked, starred, knownList, showKnown, diffSel, bookmarkedOnly, starredOnly, orderMode, shuffleNonce]);

  const card = deck[Math.min(idx, Math.max(0, deck.length - 1))];

  // Where you were in the deck when you opened the KNOWN view; on leaving it
  // the deck reopens on that card (or the card now in its place).
  const knownChipPlace = useRef<{ id?: string; idx: number } | null>(null);
  const restorePlace = useRef<{ id?: string; idx: number } | null>(null);
  useEffect(() => {
    const back = restorePlace.current;
    if (!back) return;
    restorePlace.current = null;
    const at = back.id ? deck.findIndex((c) => c.id === back.id) : -1;
    setIdx(at >= 0 ? at : Math.max(0, Math.min(back.idx, deck.length - 1)));
  }, [deck]);

  // Anti-quick-scroll guard (Booth 2026-07-16): a term must be ON SCREEN for
  // 1.5s before it can be marked known or flagged — rapid swipe-tagging no-ops.
  const cardShownAt = useRef(Date.now());
  useEffect(() => {
    cardShownAt.current = Date.now();
  }, [card?.id]);
  // 0.6 s (owner 2026-11-22: "the read the card first needs less time ... it blocks"); was 1.5 s (2026-07-16).
  const dwellOk = () => Date.now() - cardShownAt.current >= 600;

  // Pace timer (practice aid — device-local settings, never blocks study),
  // restored 2026-10-16 (owner: "I had a pace viewer and HZ and BPM
  // readouts"). It sits BESIDE the session-length clock (SessionTimer), which
  // stays: the StudyHeader timer button opens the pace modal, the blue clock in
  // the filter row opens the session length. Flashcards have no graded answer,
  // so answered = a per-window advance counter (each move to another card), and
  // marking a card KNOWN is the brain output.
  const { settings: pace, setEnabled, setPreset } = usePaceSettings('flashcards');
  const running = useRunning('flashcards');
  const [timerOpen, setTimerOpen] = useState(false);
  const [paceAnswered, setPaceAnswered] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const recordedRef = useRef(false);
  const paceShown = pace.enabled;

  // Fresh visit = fresh pace session (B-138, as Fill-in-Blank / Matching): the
  // brain-output tally and the running flag live in the module-level store and
  // would otherwise carry over from the previous visit.
  useEffect(() => {
    resetBrainOutput('flashcards');
    setRunning('flashcards', true);
  }, []);

  // Pace clock: present while ENABLED; only ticks while also RUNNING. When
  // enabled-but-paused the clock HOLDS (elapsed kept); disabling resets to 0.
  useEffect(() => {
    if (!pace.enabled) {
      startRef.current = null;
      elapsedRef.current = 0;
      recordedRef.current = false;
      setElapsed(0);
      resetBrainOutput('flashcards');
      return;
    }
    if (!running) return; // paused → hold the clock where it is
    startRef.current = Date.now() - elapsedRef.current * 1000; // resume from held time
    const id = setInterval(() => {
      if (startRef.current != null) {
        const e = (Date.now() - startRef.current) / 1000;
        elapsedRef.current = e;
        setElapsed(e);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [pace.enabled, running]);

  // RESET zeroes the readout's elapsed + advance counters (a fresh pace
  // window) — earned study progress is untouched.
  const handlePaceReset = useCallback(() => {
    setPaceAnswered(0);
    startRef.current = Date.now();
    elapsedRef.current = 0;
    recordedRef.current = false;
    setElapsed(0);
    resetBrainOutput('flashcards');
  }, []);

  // ENABLING the timer opens a fresh pace window (same as RESET, B-083) —
  // re-baselined once the topic loads too, since a persisted ON timer can
  // hydrate before the cards arrive.
  useEffect(() => {
    if (!pace.enabled) return;
    setPaceAnswered(0);
    startRef.current = Date.now();
    elapsedRef.current = 0;
    recordedRef.current = false;
    setElapsed(0);
    resetBrainOutput('flashcards');
  }, [pace.enabled, items]);

  // STOPWATCH: once a full pass of the deck has been advanced through inside
  // the timed window, log the run once. Trivially short runs are skipped.
  useEffect(() => {
    if (!pace.enabled || pace.preset !== 'stopwatch' || recordedRef.current) return;
    if (deck.length === 0 || startRef.current == null) return;
    if (paceAnswered < deck.length) return;
    const secs = (Date.now() - startRef.current) / 1000;
    if (secs < 2) return;
    recordedRef.current = true;
    void recordPaceSession('flashcards', secs, deck.length);
  }, [pace.enabled, pace.preset, paceAnswered, deck.length]);

  // Long-press a filter chip → the full term list for that filter's set.
  const openTermList = useCallback((title: string, key: TermListSelKey) => {
    setTermList({ title, key });
  }, []);

  // Dev Visual Index: auto-open a popup for preview (TEMPORARY).
  useEffect(() => {
    if (consumeDevPreview('flashcards:filters')) setFiltersOpen(true);
    else if (consumeDevPreview('flashcards:termlist')) openTermList('Bookmarks', 'bookmark');
  }, [openTermList]);

  // ---- Flashcard tutorials T2 (Customize) + T3 (Power Features), user request
  // 2026-07-18. T1 (Flashcards) is the on-entry ScreenIntroOverlay below. Each
  // shows once (persisted), or every time under the dev "alwaysShowIntros" flag.
  const [tutorial, setTutorial] = useState<null | { key: TutorialKey; onDone?: () => void }>(null);
  const t2Done = useRef(false);
  const t3Done = useRef(false);
  // "Don't see a term?" — DAW (the free topic) only, once ever (owner
  // 2026-10-26; features/intro/topicScopeNote). Shown at whichever comes
  // first: the ALL list open 7 s (drawn INSIDE that list's Modal) or the
  // 30th card shown here, counted across visits (the tutorial path).
  const scopeDone = useRef(false);
  const scopeTopic = isTopicScopeTopic(topicName);
  const [scopeInList, setScopeInList] = useState(false);
  const swipeCount = useRef(0);
  // Offer the "Customize Your Deck" tutorial at most ONCE per screen visit — the
  // swipe trigger was re-firing it every swipe past 5 (and every time under the
  // dev always-show-intros bypass), so it kept popping back up (user report
  // 2026-07-23).
  const t2Offered = useRef(false);
  // ⛔ NOTHING AUTO-APPEARS WHERE IT CANNOT BE WANTED (bug hunt 2026-09-29).
  // The 45 s timer and the 5-swipe trigger opened the tutorial in Low-Light
  // mode, on another tab (this screen stays mounted), and over the fullscreen
  // card. While blocked a tutorial is DEFERRED — held, not marked seen — and
  // opens the moment the block lifts.
  const overlaysSuppressed = useOverlaysSuppressed();
  const isFocused = useIsFocused();
  // …and while this screen's own term-list or session-length Modal is up
  // (full-app run 1, 2026-10-01): the 45 s tutorial and the session-expiry
  // banner are Modals too, and a second Modal opened as a sibling of an open
  // one is refused on iOS (nothing shows; the tutorial was still marked seen)
  // and drawn BEHIND it on Android. They wait, exactly as for fullscreen.
  // T1, OWNED HERE (2026-10-04; catalog K10) — the Dashboard's hunt-13 rule.
  // It was a self-contained <ScreenIntroOverlay>, a Modal this screen could
  // not see, so on a first-ever visit the topic welcome presented beside it:
  // iOS refused the second, and the welcome (seen only on dismiss) came back
  // on a later visit instead. The welcome now waits for it.
  const flashIntro = useScreenIntro('flashcards');
  // ⛔ …and while the T1 intro or the topic welcome is UP OR OWED (2026-10-04;
  // catalog K10). The 45 s timer and the 5-swipe trigger could present the
  // tutorial beside either one: iOS refuses the second root Modal. The
  // tutorial waits (deferred, not marked seen — see showTutorial) and, once
  // both have closed, waits out the closing Modal's fade too (rootModalHoldMs,
  // the afterDialogCloses rule) before it presents. Starts owed: the welcome
  // reports in after its lookup (flagged mode has no welcome — it says so).
  const [welcomeOwed, setWelcomeOwed] = useState(true);
  // …and the Topic Foundations popup (D47, 2026-11-03), which itself waits
  // for the T1 intro and the welcome. Starts owed for the same reason.
  const [foundationsOwed, setFoundationsOwed] = useState(true);
  const introsOwed = flashIntro.owed || welcomeOwed;
  const firstVisitOwed = introsOwed || foundationsOwed;
  const [introsSettled, setIntrosSettled] = useState(false);
  useEffect(() => {
    if (firstVisitOwed) {
      setIntrosSettled(false);
      return undefined;
    }
    // Measured after the commit that closed the popup (its Modal's cleanup
    // stamps the close), never less than one dismiss.
    const t = setTimeout(() => setIntrosSettled(true), Math.max(HOST_DISMISS_MS, rootModalHoldMs()));
    return () => clearTimeout(t);
  }, [firstVisitOwed]);
  const tutorialBlocked =
    overlaysSuppressed || !isFocused || fullscreen || !!termList || sessionTimer.configOpen || timerOpen || !introsSettled;
  const tutorialBlockedRef = useRef(tutorialBlocked);
  tutorialBlockedRef.current = tutorialBlocked;
  const [pendingTutorial, setPendingTutorial] = useState<null | TutorialKey>(null);

  useEffect(() => {
    void AsyncStorage.multiGet([
      INTRO_STORAGE_PREFIX + 'flashcardsCustomize',
      INTRO_STORAGE_PREFIX + 'flashcardsPower',
      INTRO_STORAGE_PREFIX + 'flashcardsTopicScope',
    ])
      .then((pairs) => {
        for (const [k, v] of pairs) {
          if (v == null) continue;
          if (k.endsWith('flashcardsTopicScope')) scopeDone.current = true;
          else if (k.endsWith('flashcardsPower')) t3Done.current = true;
          else t2Done.current = true;
        }
      })
      .catch(() => {}); // a failed read just re-offers the tutorials
  }, []);

  const showTutorial = useCallback(
    (key: TutorialKey, onDone?: () => void) => {
      if (tutorialBlockedRef.current) {
        // A long-press still gets what it reached for; the tutorial waits.
        if (onDone) onDone();
        else setPendingTutorial((cur) => cur ?? key);
        return;
      }
      setTutorial((cur) => (cur ? cur : { key, onDone }));
      if (key === 'flashcardsPower') t3Done.current = true;
      else if (key === 'flashcardsTopicScope') scopeDone.current = true;
      else t2Done.current = true;
      markTutorialSeen(key);
    },
    [],
  );
  const showTutorialRef = useRef(showTutorial);
  showTutorialRef.current = showTutorial;
  useEffect(() => {
    if (tutorialBlocked || !pendingTutorial) return;
    setPendingTutorial(null);
    showTutorialRef.current(pendingTutorial);
  }, [tutorialBlocked, pendingTutorial]);

  // The follow-on waits for the tutorial's Modal to finish going (bug pass 3,
  // 2026-09-30): a chip long-press shows T3 first and then opens the term list
  // — a second Modal — and iOS refuses a presentation while the first is still
  // animating away, so the list the learner reached for never appeared.
  const tutorialRef = useRef(tutorial);
  tutorialRef.current = tutorial;
  const dismissTutorial = useCallback(() => {
    const done = tutorialRef.current?.onDone;
    tutorialRef.current = null; // a double tap runs the follow-on once
    setTutorial(null);
    if (done) setTimeout(done, HOST_DISMISS_MS);
  }, []);

  // Trigger 1: the ALL list has been open TOPIC_SCOPE_LIST_MS.
  const allListOpen = termList?.key === 'all';
  useEffect(() => {
    if (!scopeTopic || !allListOpen || scopeDone.current) return undefined;
    const t = setTimeout(() => {
      if (scopeDone.current) return;
      scopeDone.current = true;
      setScopeInList(true);
      markTutorialSeen('flashcardsTopicScope');
    }, TOPIC_SCOPE_LIST_MS);
    return () => clearTimeout(t);
  }, [scopeTopic, allListOpen]);
  useEffect(() => {
    if (!termList) setScopeInList(false);
  }, [termList]);
  // Trigger 2: the TOPIC_SCOPE_CARDS-th card shown in this topic. Presented
  // through showTutorial, so every block above (Low-Light, another tab, full
  // screen, an open list or intro) defers it rather than stacking Modals.
  const scopeCardId = card?.id;
  useEffect(() => {
    if (!scopeTopic || !scopeCardId || scopeDone.current) return undefined;
    let alive = true;
    void countTopicScopeCard().then((n) => {
      if (!alive || n == null || n < TOPIC_SCOPE_CARDS || scopeDone.current) return;
      // Another tutorial is up: the next card asks again.
      if (tutorialRef.current) return;
      showTutorialRef.current('flashcardsTopicScope');
    });
    return () => {
      alive = false;
    };
  }, [scopeTopic, scopeCardId]);

  // T3 opened via a category long-press: show the tutorial first, then continue
  // to the list the user was reaching for. Otherwise open the list directly.
  const handleChipLongPress = useCallback(
    (title: string, key: TermListSelKey) => {
      if (devBypass('alwaysShowIntros') || !t3Done.current) {
        showTutorial('flashcardsPower', () => openTermList(title, key));
      } else {
        openTermList(title, key);
      }
    },
    [showTutorial, openTermList],
  );

  // T3 timed fallback (~45s) if long-press hasn't been discovered.
  useEffect(() => {
    const t = setTimeout(() => {
      if (devBypass('alwaysShowIntros') || !t3Done.current) showTutorialRef.current('flashcardsPower');
    }, 45000);
    return () => clearTimeout(t);
  }, []);

  // Term name lookup for the loaded deck.
  const itemsById = useMemo(
    () => new Map((items ?? []).map((it) => [it.id, it.term] as const)),
    [items],
  );

  // The union of ids a GLOBAL-list popup should show. known = per-topic
  // known-hidden cards ∪ the global ✓ list; flagged / custom are their own
  // global sets. Deck-scoped filters return null (handled below).
  const globalListIds = useMemo<Set<string> | null>(() => {
    if (!termList) return null;
    if (termList.key === 'known') return new Set<string>([...hidden, ...knownList]);
    if (termList.key === 'bookmark') return new Set<string>(bookmarked);
    if (termList.key === 'starred') return new Set<string>(starred);
    return null;
  }, [termList, hidden, knownList, bookmarked, starred]);

  // When a global-list popup opens, fetch names for members that aren't in the
  // current deck so the FULL cross-topic list renders.
  useEffect(() => {
    const missing = globalListIds ? [...globalListIds].filter((id) => !itemsById.has(id) && !listMembers[id]) : [];
    if (missing.length === 0) {
      setListFetch(null);
      return;
    }
    let cancelled = false;
    setListFetch('loading');
    fetchGlossaryItemsByIds(missing)
      .then((rows) => {
        if (cancelled) return;
        setListFetch(null);
        if (rows.length === 0) return;
        setListMembers((prev) => {
          const next = { ...prev };
          for (const r of rows) next[r.id] = r.term;
          return next;
        });
      })
      .catch(() => {
        // ⛔ A FAILED READ IS NOT AN EMPTY LIST (hunt 13, K2). Offline, a
        // ★ / bookmark / known list whose terms all sat in other topics read
        // "No terms in this set." — the learner's saved list, reported gone.
        if (!cancelled) setListFetch('failed');
      });
    return () => {
      cancelled = true;
    };
    // Fetch keyed on which list is open; membership changes while open only add
    // terms from THIS deck (names already local), so no refetch needed.
  }, [globalListIds, itemsById]); // eslint-disable-line react-hooks/exhaustive-deps

  // LIVE rows for the open popup — recomputed on every list change, so tagging
  // a term with the select icons shows up immediately (Booth 2026-07-18 fix).
  const termListRows = useMemo(() => {
    if (!termList) return [];
    const key = termList.key;

    // GLOBAL lists (known / flagged / custom) span every topic — build rows
    // from the full id-set, naming each via the deck or the fetched members.
    if (globalListIds) {
      const rows: { id: string; term: string }[] = [];
      globalListIds.forEach((id) => {
        const term = itemsById.get(id) ?? listMembers[id];
        if (term) rows.push({ id, term });
      });
      return rows.sort((a, b) => a.term.localeCompare(b.term));
    }

    // Deck-scoped filters (difficulty / unseen) stay within the loaded deck.
    if (!items) return [];
    const isUnseen = (id: string) => {
      const s = states[id];
      return !s || ((s.views ?? 0) === 0 && !s.known);
    };
    let sel = items;
    if (key === 'beginner' || key === 'intermediate' || key === 'advanced')
      sel = items.filter((it) => it.difficulty === key);
    else if (key === 'unseen') sel = items.filter((it) => isUnseen(it.id));
    return [...sel]
      .map((it) => ({ id: it.id, term: it.term }))
      .sort((a, b) => a.term.localeCompare(b.term));
  }, [termList, globalListIds, itemsById, listMembers, items, states]);
  /** The open popup's own stored list could not be read (toddler 2 2026-12-02). */
  const popupListUnreadable =
    (termList?.key === 'starred' && starredUnreadable) ||
    (termList?.key === 'bookmark' && bookmarksUnreadable) ||
    (termList?.key === 'known' && knownUnreadable);
  /** A lit list chip whose stored list could not be read (toddler 2 2026-12-02). */
  const deckListUnreadable =
    (starredOnly && starredUnreadable) || (bookmarkedOnly && bookmarksUnreadable) || (showKnown && knownUnreadable);

  // ---- In-definition glossary term links (Booth 2026-07-18) ----
  // Terms of THIS topic appearing inside a definition are highlighted and
  // tappable → that term's full-screen definition (linkedTerm overlay).
  // Matching is scoped to the loaded deck universe (this topic / the flagged
  // list) — a whole-glossary index (14k+ terms) is deliberately not fetched.
  // Terms AND the cards' other names (also_called, 2026-10-29) link; a term
  // always keeps its own card (deckNameIndex files every term first).
  const termIndex = useMemo(() => deckNameIndex(items ?? []), [items]);
  const exactNames = useMemo(() => exactCaseNames(items ?? []), [items]);
  const linkRegex = useMemo(() => {
    if (termIndex.size === 0) return null;
    const names = [...termIndex.keys()]
      .sort((a, b) => b.length - a.length) // longest-first so multiword terms win
      .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return new RegExp(`\\b(${names.join('|')})\\b`, 'gi');
  }, [termIndex]);

  /** Definition text with in-glossary terms as tappable highlighted links. */
  const renderLinked = useCallback(
    (text: string, currentId: string) => {
      if (!linkRegex || !showLinks) return text;
      const parts: (string | ReactElement)[] = [];
      let last = 0;
      let k = 0;
      linkRegex.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = linkRegex.exec(text))) {
        const spellings = exactNames.get(m[1].toLowerCase());
        if (spellings && !spellings.has(m[1])) {
          linkRegex.lastIndex = m.index + 1; // not this name: a shorter one here may still link
          continue;
        }
        const hit = termIndex.get(m[1].toLowerCase());
        if (!hit || hit.id === currentId) continue; // own term stays plain
        if (m.index > last) parts.push(text.slice(last, m.index));
        const item = hit;
        // A linked glossary term is ONE blue definition link — no blue/purple
        // calculator split outside the glossary (owner 2026-08-17: the dual-role
        // split belongs to the glossary screen alone).
        parts.push(
          <Text key={`lnk-${k++}`} style={styles.termLink} onPress={() => { openTermReqRef.current++; setLinkedTerm(item); }}>
            {m[0]}
          </Text>,
        );
        last = m.index + m[0].length;
      }
      if (parts.length === 0) return text;
      parts.push(text.slice(last));
      return parts;
    },
    [linkRegex, termIndex, exactNames, navigation, showLinks],
  );

  // Ordered subset of levels the user chose to see on reveal (never empty).
  const enabledLevels = useMemo(() => {
    const sel = ALL_LEVELS.filter((l) => sections.has(l));
    return sel.length ? sel : [1];
  }, [sections]);

  /** Single writer for the section selection: persists + keeps the visible
   *  level valid (if the shown section was just turned off, jump to the first
   *  enabled one). Empty selection is coerced back to ALL. */
  const updateSections = useCallback((next: Set<number>) => {
    const safe = next.size ? new Set(next) : new Set(ALL_LEVELS);
    setSections(safe);
    const reportRefused = armSaveFailureReport(); // the learner's switch: a refusal is told
    void AsyncStorage.setItem(SECTIONS_KEY, JSON.stringify([...safe])).catch(() => reportRefused());
    setLevel((cur) => (cur !== 0 && !safe.has(cur) ? ALL_LEVELS.filter((l) => safe.has(l))[0] : cur));
  }, []);

  const toggleSection = useCallback(
    (lvl: number) => {
      const next = new Set(sections);
      if (next.has(lvl)) next.delete(lvl);
      else next.add(lvl);
      updateSections(next); // empty → coerced back to ALL (can't hide everything)
    },
    [sections, updateSections],
  );

  /** Show/hide term images (user request 2026-07-17) — persisted device-global. */
  const toggleShowMedia = useCallback(() => {
    setShowMedia((cur) => {
      const next = !cur;
      const reportRefused = armSaveFailureReport(); // the learner's switch: a refusal is told
      void AsyncStorage.setItem(SHOW_MEDIA_KEY, next ? '1' : '0').catch(() => reportRefused());
      return next;
    });
  }, []);

  /** Show/hide the in-definition glossary links — persisted device-global, so
   *  toggling on one card applies to every definition (owner 2026-08-13). */
  const toggleLinks = useCallback(() => {
    setShowLinks((cur) => {
      const next = !cur;
      const reportRefused = armSaveFailureReport(); // the learner's switch: a refusal is told
      void AsyncStorage.setItem(SHOW_LINKS_KEY, next ? '1' : '0').catch(() => reportRefused());
      return next;
    });
  }, []);

  /** Per-card "Report Error" affordance (owner 2026-08-13): behaves like every
   *  other feedback point — opens the mail composer pre-filled, carrying enough
   *  locating data (term + id, topic + id, method, which section) to hunt the
   *  content down. The user reviews and sends. */
  const reportError = useCallback(
    (termId: string, term: string, section: string) => {
      sendFeedback('correction', term, {
        Method: 'Flashcards',
        Topic: topicName,
        'Topic ID': achievementId,
        'Term ID': termId,
        Section: section,
      });
    },
    [achievementId, topicName],
  );

  /** Toggle the current card on the SHARED bookmark list (user request
   *  2026-07-18) — same list as the Glossary bookmark. */
  const toggleBookmarkTerm = useCallback(() => {
    if (!card) return;
    if (!dwellOk()) return; // short dwell before tagging (0.6 s since 2026-11-22)
    // null = refused (the saved list could not be read; the shared notice is up).
    if (toggleBookmark(achievementId, card.id) !== null) ackList('fav');
  }, [card, ackList]);

  /** Toggle the current card on the ★ CUSTOM LIST (starred) — so each term can
   *  be assigned to either list from the card (user request 2026-07-23). */
  const toggleStarTerm = useCallback(() => {
    if (!card) return;
    if (!dwellOk()) return;
    // toggleTermList (not setInTermList): it refuses while the list is
    // unreadable instead of queueing an edit that looks done (night pass 2).
    if (toggleTermList('starred', card.id) !== null) ackList('custom');
  }, [card, ackList]);

  // A full round trip = reveal this card's definition, THEN move to another
  // card (term→definition→next term). Counted in goCard, not on reveal alone.
  const revealedCurrent = useRef(false);

  // VIEW CREDIT = the TERM being SHOWN once (owner 2026-08-11): a user who
  // already knows a term does NOT have to flip to its definition — seeing the
  // term face is enough. Fires once per card per session; the Dashboard
  // flashcards LED completes when every term has been shown at least once.
  // (Homework + quiz still gate on their own completion — this only changes
  // what counts as "seen" for flashcards.)
  const viewedThisSession = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!card || viewedThisSession.current.has(card.id)) return;
    viewedThisSession.current.add(card.id);
    session.current?.addEvent({ item: card.id, kind: 'view' });
    setStates((prev) => ({
      ...prev,
      [card.id]: { ...prev[card.id], views: (prev[card.id]?.views ?? 0) + 1 },
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card?.id]);

  // pos: swipe UP reveals the FIRST enabled section, swipe DOWN the LAST
  // (Booth 2026-07-15). The section filters shape enabledLevels, so both ends
  // respect the user's selection.
  const reveal = useCallback((pos: 'first' | 'last' = 'first') => {
    if (!card) return;
    setLevel(pos === 'first' ? enabledLevels[0] : enabledLevels[enabledLevels.length - 1]);
    revealedCurrent.current = true;
    // View credit is earned when the TERM is shown (see the effect above), so a
    // reveal only registers activity — it no longer gates completion.
    session.current?.touch();
  }, [card, enabledLevels]);

  /**
   * ── THE CARD WAS SILENT (2026-09-18, pass 5 · W12) ────────────────────────
   *
   * Flashcards are the one method that is ENTIRELY gesture-driven: a swipe
   * flips to a section, a swipe moves to the next term, and neither changed
   * anything a screen reader was told about. The card's text is redrawn in
   * place, so VoiceOver and TalkBack keep announcing whatever they focused
   * first. A blind learner swiping through a deck heard nothing change — the
   * report measured fourteen swipes to hear one definition.
   *
   * One announcement covers both gestures, because both end in "the visible
   * face of the card is now X". Level 0 is the term; any other level is that
   * section's label and body. There is no live region anywhere in this screen,
   * so unlike the other W-items this announces on BOTH platforms.
   */
  useEffect(() => {
    if (!card) return;
    const message =
      level === 0
        ? card.term
        : `${LEVEL_LABELS[level - 1]}. ${levelText(card, level, memberGate, guestWords)}`;
    if (message) AccessibilityInfo.announceForAccessibility(message);
  }, [card, level, memberGate]);

  const goCard = useCallback(
    (dir: 1 | -1) => {
      if (deck.length === 0) return;
      session.current?.touch();
      // Completed round trip: definition was revealed, now returning to a term.
      if (revealedCurrent.current) {
        coach.registerAction();
        revealedCurrent.current = false;
      }
      setIdx((i) => (i + dir + deck.length) % deck.length);
      setLevel(0);
      // Pace: each move to another card counts as one item advanced.
      setPaceAnswered((n) => n + 1);
      // T2 trigger: after ~5 swipes, offer the "Customize Your Deck" tutorial.
      swipeCount.current += 1;
      if (
        swipeCount.current >= 5 &&
        !t2Offered.current &&
        (devBypass('alwaysShowIntros') || !t2Done.current)
      ) {
        t2Offered.current = true;
        showTutorialRef.current('flashcardsCustomize');
      }
    },
    [deck.length, coach],
  );

  const onTap = useCallback(() => {
    if (!card) return;
    session.current?.touch();
    if (level === 0) reveal();
    else {
      // Advance through ONLY the enabled sections; after the LAST one, a tap
      // returns to the term (level 0) instead of looping the definition — else
      // a single-section filter feels "stuck" (Booth 2026-07-09e).
      const pos = enabledLevels.indexOf(level);
      if (pos === -1) setLevel(enabledLevels[0]);
      else if (pos >= enabledLevels.length - 1) setLevel(0);
      else setLevel(enabledLevels[pos + 1]);
    }
  }, [card, level, reveal, enabledLevels]);

  // FULL SCREEN section step (tester Terry, 2026-10-08): a horizontal swipe on
  // a section moves between the sections of THIS term, NOT wrapping — a stray
  // swipe can never carry the reader off to another term. Swiping right from
  // the first section returns to the term face. (Replaces the 2026-07-18
  // vertical wrap-around carousel, which also blocked scrolling long text.)
  const stepSection = useCallback(
    (dir: 1 | -1) => {
      if (!card) return;
      const next = stepSectionLevel(level, enabledLevels, dir);
      if (next === level) return;
      setLevel(next);
      // Landing on a definition is activity, not the completion trigger.
      if (next !== 0) revealedCurrent.current = true;
      session.current?.touch();
    },
    [card, level, enabledLevels],
  );

  // Full screen shows the STUDY SHEET when EITHER the sheet was opened directly
  // (reviewMode) OR the red "open study view" solo is engaged (user request
  // 2026-07-18) — both view types lock to the open-study mode.
  // Tap a term in a list popup → open its full definition right there (user
  // request 2026-07-18). Uses the loaded deck when possible, else fetches it.
  // Newest tap wins (bug pass 1, 2026-10-01): a slow fetch for term A could
  // land after the learner had tapped term B (or a deck term, which opens at
  // once) and replace B's definition with A's.
  const openTermFromList = useCallback(
    async (id: string) => {
      const req = ++openTermReqRef.current;
      setTermList(null);
      // A term that is IN the deck opens AS ITS CARD (owner 2026-12-12): the
      // viewer below shows two sections and closed back to the list's deck, so
      // a term picked from ALL could never be reviewed section by section.
      // The deck now stays on that card, term face up, every section a tap away.
      const deckPos = deck.findIndex((it) => it.id === id);
      if (deckPos !== -1) {
        setLinkedTerm(null);
        revealedCurrent.current = false;
        setIdx(deckPos);
        setLevel(0);
        return;
      }
      const local = (items ?? []).find((it) => it.id === id);
      if (local) {
        setLinkedTerm(local);
        return;
      }
      // A read that fails is TOLD (owner 2026-10-04): the list had already
      // closed and nothing opened, silently. Only for the newest tap, and not
      // once the learner has moved on. The shared notice waits out the list
      // popup's dismissal itself (AppDialogHost + rootModalHoldMs, K10).
      let it: GlossaryItem | undefined;
      let failed = false;
      try {
        [it] = await fetchGlossaryItemsByIds([id]);
      } catch {
        failed = true;
      }
      if (req !== openTermReqRef.current) return;
      if (it) setLinkedTerm(it);
      else notify("Couldn't open that term", failed ? 'Check your connection and try again.' : 'Please try again in a moment.');
    },
    [items, deck],
  );
  /** Closing the viewer also cancels a fetch still in flight, so it cannot
   *  reopen the viewer the learner just closed. */
  const closeLinkedTerm = useCallback(() => {
    openTermReqRef.current++;
    setLinkedTerm(null);
  }, []);

  const studyMode = reviewMode || soloReveal;
  const stateRef = useRef({ reveal, goCard, stepSection, level, linkedOpen: false, reviewMode: false });
  stateRef.current = { reveal, goCard, stepSection, level, linkedOpen: !!linkedTerm, reviewMode: studyMode };

  const pan = useRef(
    PanResponder.create({
      // Vertical gestures are claimed ONLY on the term side (swipe ↑ = reveal).
      // On definition views the vertical axis belongs to the text ScrollView —
      // claiming it there froze long-definition scrolling (bug 2026-07-08).
      onMoveShouldSetPanResponder: (_e, g) => {
        // Linked-term viewer open: the deck must NOT move underneath it —
        // closing has to return to the exact card (Booth 2026-07-18).
        if (stateRef.current.linkedOpen) return false;
        const horizontal = Math.abs(g.dx) > 16 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2;
        /**
         * ⛔ `!reviewMode` IS LOAD-BEARING (tester report 2026-09-23).
         *   Jason: "couldn't scroll down on the flashcard"
         *   Frank: "The definition is cut off and I can't scroll any lower.
         *           I have to go to full screen to see it."
         *
         * Vertical is claimed on the TERM side so a swipe ↑ reveals. The test
         * used to be `level === 0` alone — but the SOLO / open-study view
         * (the eyeball) shows term AND definition together while `level` is
         * still 0. So on the one view whose whole point is reading a long
         * definition, this responder took the vertical axis and the text
         * ScrollView beneath it never received a single drag.
         *
         * `stateRef.current.reviewMode` is `reviewMode || soloReveal`, so this
         * releases the axis whenever a definition is actually on screen, and
         * keeps swipe-to-reveal on the bare term card where it belongs.
         * The comment above this responder had ALREADY stated the rule —
         * "on definition views the vertical axis belongs to the text
         * ScrollView" — it just did not cover the solo view.
         */
        const vertical =
          Math.abs(g.dy) > 16 && stateRef.current.level === 0 && !stateRef.current.reviewMode;
        return horizontal || vertical;
      },
      onPanResponderRelease: (_e, g) => {
        const { reveal, goCard, level } = stateRef.current;
        if (Math.abs(g.dy) > Math.abs(g.dx) && level === 0) {
          // Swipe ↑ = first enabled section; swipe ↓ = LAST enabled section
          // (Booth 2026-07-15) — both honour the section filters.
          if (g.dy <= -40) reveal('first');
          else if (g.dy >= 40) reveal('last');
        } else if (g.dx <= -50) goCard(1);
        else if (g.dx >= 50) goCard(-1);
      },
    }),
  ).current;

  // Full-screen pan — rules and history in features/study/flashcardGestures.ts
  // (tester Terry, 2026-10-08). On a SECTION a clear horizontal swipe moves
  // between this term's sections and vertical drags are left to the text
  // ScrollView (a long SCENARIOS list scrolls); on the TERM face a horizontal
  // swipe changes term and ↑/↓ reveals the first/last section.
  const fsPan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => {
        if (stateRef.current.linkedOpen) return false;
        return fsShouldClaim(g, { level: stateRef.current.level, studyMode: stateRef.current.reviewMode });
      },
      // A clear horizontal swipe is taken before the ScrollView under the
      // finger can keep it, and is not handed back (owner 2026-10-29).
      onMoveShouldSetPanResponderCapture: (_e, g) => !stateRef.current.linkedOpen && fsShouldCapture(g),
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_e, g) => {
        const { stepSection, goCard, reveal, level, reviewMode } = stateRef.current;
        const action = fsSwipeAction(g, { level, studyMode: reviewMode });
        if (action === 'nextSection') stepSection(1);
        else if (action === 'prevSection') stepSection(-1);
        else if (action === 'nextCard') goCard(1);
        else if (action === 'prevCard') goCard(-1);
        else if (action === 'revealFirst') reveal('first');
        else if (action === 'revealLast') reveal('last');
      },
    }),
  ).current;

  // Open the Study Sheet (review) full-screen, and close/exit helpers.
  const openStudySheet = useCallback(() => {
    setFiltersOpen(false);
    setReviewMode(true);
    setFullscreen(true);
  }, []);
  const closeFullscreen = useCallback(() => {
    setFullscreen(false);
    setReviewMode(false);
    setShowFsGuide(false); // toddler pass 2026-10-13: never reopen with a stale guide up
  }, []);

  /** Mark known = server credit (known:true) + local hide + global ✓ tag.
   *  Mark unknown = local un-hide + clear the ✓ tag ONLY — never emits
   *  known:false, so server progress cannot regress (locked model). The
   *  global ✓ list (select icons) is kept in sync both ways (Booth 2026-07-18:
   *  the button below a known card flips to MARK UNKNOWN). */
  /** Returns what happened, for the full-screen shake confirmation (owner 2026-11-22). */
  const toggleKnown = useCallback((): 'known' | 'unknown' | 'wait' | null => {
    if (!card) return null;
    if (!dwellOk()) return 'wait'; // short dwell before tagging (0.6 s since 2026-11-22)
    const isKnown = hidden.has(card.id) || knownList.has(card.id);
    const next = new Set(hidden);
    if (isKnown) {
      next.delete(card.id); // back into the deck; server credit stays
      setInTermList('known', card.id, false);
      // In the KNOWN-only view the card leaves the list: stay put, so the next
      // known card slides into place (the last one steps back one), never a
      // jump to card 1 or past the end (toddler hunt 2026-10-14 #31c).
      if (showKnown && !bookmarkedOnly && !starredOnly) {
        setLevel(0);
        setRevealedThisVisit(new Set());
        setIdx((i) => Math.max(0, Math.min(i, deck.length - 2)));
      }
    } else {
      next.add(card.id);
      setInTermList('known', card.id, true);
      // Marking a card KNOWN is the flashcard "correct" signal: it counts one
      // brain output (the 1.5s dwell guards it). (The TIME TRIAL it also fed
      // was removed 2026-10-24 — no pass without doing the work.)
      incBrainOutput('flashcards');
      if (!states[card.id]?.known) {
        session.current?.addEvent({ item: card.id, kind: 'known', value: true });
        setStates((prev) => ({ ...prev, [card.id]: { ...prev[card.id], known: true } }));
      }
      // Bookmarked/Starred-only views keep known cards (toddler pass 2026-10-13):
      // the card did not leave, so do not jump back a card.
      if (!showKnown && !bookmarkedOnly && !starredOnly) {
        setLevel(0);
        setRevealedThisVisit(new Set());
        setIdx((i) => Math.max(0, Math.min(i, deck.length - 2)));
      }
    }
    setHidden(next);
    persistHidden(next);
    return isKnown ? 'unknown' : 'known';
  }, [card, hidden, knownList, states, showKnown, bookmarkedOnly, starredOnly, deck.length, persistHidden, achievementId]);

  // Reconcile "known" marked in ANY popup list (TermSelectIcons → the global
  // knownList) into THIS method's progress (user request 2026-08-13): a ✓ Known in
  // the ALL / Bookmarks / Custom lists must credit the % and hit the server exactly
  // like marking known on the card. Once per term — the `!known` guard matches
  // toggleKnown, so there's no double credit.
  useEffect(() => {
    if (!items) return;
    const newly = items.filter((it) => knownList.has(it.id) && !states[it.id]?.known);
    if (newly.length === 0) return;
    for (const it of newly) session.current?.addEvent({ item: it.id, kind: 'known', value: true });
    setStates((prev) => {
      const nx = { ...prev };
      for (const it of newly) nx[it.id] = { ...nx[it.id], known: true };
      return nx;
    });
    const nextHidden = new Set(hidden);
    for (const it of newly) nextHidden.add(it.id);
    setHidden(nextHidden);
    persistHidden(nextHidden);
  }, [knownList, items, states, hidden, persistHidden]);

  // Resume where they left off (user request 2026-08-13): on FIRST load, start the
  // deck at the first still-UNSEEN card so a returning user doesn't re-cycle cards
  // they already finished — their earned % is untouched. Once; a brand-new topic
  // (all unseen) just starts at 0.
  const resumedRef = useRef(false);
  useEffect(() => {
    if (resumedRef.current || deck.length === 0) return;
    resumedRef.current = true;
    const firstUnseen = deck.findIndex((c) => {
      const s = states[c.id];
      return !s || ((s.views ?? 0) === 0 && !s.known);
    });
    if (firstUnseen > 0) setIdx(firstUnseen);
  }, [deck, states]);

  /** Reset Deck = clear the local known-hidden list AND unflag THIS DECK's
   *  terms. The flag list is now shared app-wide (Booth 2026-07-18), so reset
   *  only removes flags belonging to this topic's items — flags set elsewhere
   *  (other topics / the glossary) are untouched. Earned progress is untouched
   *  — known:false is never emitted. */
  const resetDeck = useCallback(() => {
    const deckFlagIds = (items ?? []).map((it) => it.id).filter((id) => bookmarked.has(id));
    // ✓ KNOWN COMES OFF TOO (owner 2026-12-02, ruling (a)): MARK KNOWN writes
    // the hidden list AND the shared ✓ Known list, so clearing only the hidden
    // list brought the cards back still reading MARK UNKNOWN and still in the
    // KNOWN chip. The deck's own cards only; other topics' ✓ marks are kept.
    const deckKnownIds = (items ?? []).map((it) => it.id).filter((id) => hidden.has(id) || knownList.has(id));
    const knownCount = Math.max(deckKnownIds.length, hidden.size);
    // Nothing hidden/flagged to clear → still restart the deck at card 1 so the
    // button always does something visible (was silently no-op before).
    if (knownCount === 0 && deckFlagIds.length === 0) {
      resetToStart();
      return;
    }
    // confirmDialog, not Alert.alert: RN-web ships Alert as a literal no-op, so
    // on the web build RESET DECK did nothing at all whenever the deck actually
    // had something to reset — the only path that reached a visible result was
    // the empty-deck early return above.
    confirmDialog(
      'Reset deck?',
      `Puts ${knownCount} known card${knownCount === 1 ? '' : 's'} back in the deck (their ✓ Known marks come off too) and clears ${deckFlagIds.length} flag${deckFlagIds.length === 1 ? '' : 's'} from this topic. Progress already earned is kept.`,
      'Reset',
      () => {
        const empty = new Set<string>();
        setHidden(empty);
        persistHidden(empty);
        if (deckKnownIds.length > 0) removeManyFromTermList('known', deckKnownIds);
        removeBookmarks(achievementId, deckFlagIds);
        resetToStart();
      },
      { destructive: true },
    );
  }, [hidden, knownList, bookmarked, items, persistHidden, resetToStart]);

  // ---- Full-screen guide + shake-to-known (Booth 2026-07-11) ----
  useEffect(() => {
    // .catch: an AsyncStorage read CAN reject — unguarded that was an unhandled
    // rejection. A failed read leaves the count at 0 (guide shows again).
    AsyncStorage.getItem('ape:fcFsGuide')
      .then((v) => {
        if (v) fsGuideCount.current = Number(v) || 0;
      })
      .catch(() => {
        fsGuideReadFailed.current = true;
      });
  }, []);
  useEffect(() => {
    if (fullscreen) fsReviewed.current = 0;
  }, [fullscreen]);
  useEffect(() => {
    if (!fullscreen) return;
    fsReviewed.current += 1;
    // DEV BYPASS (Booth 2026-07-18): guide shows every time, counter untouched.
    const alwaysIntro = devBypass('alwaysShowIntros');
    // The guide's "tap to flip" copy doesn't apply to the Study Sheet — skip it there.
    if (!studyMode && !overlaysSuppressed && fsReviewed.current === 2 && (alwaysIntro || fsGuideCount.current < 2)) {
      setShowFsGuide(true);
      if (!alwaysIntro) {
        fsGuideCount.current += 1;
        // Silent on purpose: the app's full-screen guide counter — a lost count shows the guide once more.
        if (!fsGuideReadFailed.current) {
          void AsyncStorage.setItem('ape:fcFsGuide', String(fsGuideCount.current)).catch(() => {});
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);
  // Shake to mark the current card KNOWN, in full screen only.
  //
  // `yieldToMute` (2026-09-17): the same gesture is the app's advertised
  // emergency mute, and this fires at a LOWER threshold — so any shake hard
  // enough to mute also wrote study credit and hid the card, and on an
  // already-known card it un-knew it locally while the server credit stayed.
  // With sound on, the mute owns the gesture; with sound off there is nothing
  // to mute and this still works.
  // SHAKE IS CONFIRMED ON SCREEN (owner 2026-11-22: "show visual confirmation
  // that a term has been marked known when shaken"). A short badge over the card
  // says what the shake did (a banner at the TOP of the screen) — marked Known, put back in the deck, or (inside the
  // 0.6 s dwell) that the card needs a moment first — then fades out.
  const [shakeNote, setShakeNote] = useState<'known' | 'unknown' | 'wait' | null>(null);
  const shakeNoteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (shakeNoteTimer.current) clearTimeout(shakeNoteTimer.current);
  }, []);
  useShake(
    () => {
      // Not while the linked-term viewer is up (toddler 2026-12-01): it covers
      // the card, and the deck must not move under it (2026-07-18) — the
      // swipes already yield to it the same way.
      if (!card || stateRef.current.linkedOpen) return;
      const r = toggleKnown();
      if (!r) return;
      setShakeNote(r);
      if (shakeNoteTimer.current) clearTimeout(shakeNoteTimer.current);
      shakeNoteTimer.current = setTimeout(() => setShakeNote(null), 1600);
    },
    fullscreen,
    { yieldToMute: true },
  );

  // ANDROID BACK CLOSES THE TOP OVERLAY FIRST (bug pass 1, 2026-09-30). The
  // FILTERS popup and the linked-term viewer are plain in-tree views, not
  // Modals, so nothing heard BACK: it popped the whole Flashcards screen out
  // from under a popup the learner was only trying to close. (Inside full
  // screen the Modal's own onRequestClose handles it.) Same rule as the
  // Dashboard's big wheel and upgrade sheet.
  useFocusEffect(
    useCallback(() => {
      if (fullscreen || (!linkedTerm && !filtersOpen)) return undefined;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (linkedTerm) closeLinkedTerm();
        else setFiltersOpen(false);
        return true;
      });
      return () => sub.remove();
    }, [fullscreen, linkedTerm, filtersOpen, closeLinkedTerm]),
  );

  // ONE EXIT for the error / empty-deck Back buttons (night bug pass 3,
  // 2026-10-01) — the Quiz latch. A double tap's second goBack() came from a
  // route already popped and switched tabs. A ref: both taps beat a re-render.
  const leavingRef = useRef(false);
  const leave = useCallback(() => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    safeGoBack(navigation);
  }, [navigation]);

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
        <View style={{ width: 180 }}>
          <StudioButton label="Back" variant="secondary" small onPress={leave} />
        </View>
      </View>
    );
  }
  if (!items) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.amber} />
      </View>
    );
  }
  // [55] (2026-09-07): a topic that genuinely loaded zero cards gets its own
  // message + Back, distinct from the filter-hidden "No cards match" state.
  if (items.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>
          {flaggedMode
            ? 'My Custom List has no terms yet. Add terms from the Glossary to study them here.'
            : 'This topic has no flashcards yet.'}
        </Text>
        <View style={{ width: 180 }}>
          <StudioButton label="Back" variant="secondary" small onPress={leave} />
        </View>
      </View>
    );
  }

  const displayPct = studyDisplayPct(states, items.length, 'flashcards', 1, new Set(items.map((i) => i.id)));
  // Readout shows 0–99 until the RAW value is 100 (same rule as the Dashboard
  // row): Math.round alone read "100%" beside 399 / 400 (B-086).
  const displayPctLabel = displayPct >= 100 ? 100 : Math.min(Math.round(displayPct), 99);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]} {...pan.panHandlers}>
      {/* First open of THIS topic's flashcards: Computer B's welcome, once per
          user per topic (copy lives on achievements.flashcard_welcome_*).
          Skipped for the flagged-terms pseudo-topic, which is the user's own
          list and has no welcome row. Self-suppressing in Low-Light mode. */}
      <TopicWelcomeSheet
        topicId={achievementId}
        enabled={!flaggedMode}
        hold={flashIntro.owed || !!termList || sessionTimer.configOpen || timerOpen || fullscreen || (!!tutorial && !tutorialBlocked)}
        onOwedChange={setWelcomeOwed}
      />
      {/* Topic Foundations (D47, owner 2026-11-03): AFTER the welcome — it
          holds while the T1 intro or the welcome is up or owed, then waits
          out the closing fade (rootModalHoldMs). On every open until "I've
          read this"; LATER keeps the cards usable. A topic with no lesson (or
          no server column yet) shows nothing. Never locks the cards. */}
      <FoundationsAutoPopup
        achievementId={achievementId}
        enabled={!flaggedMode}
        hold={
          flashIntro.owed ||
          welcomeOwed ||
          !!termList ||
          sessionTimer.configOpen ||
          timerOpen ||
          fullscreen ||
          (!!tutorial && !tutorialBlocked)
        }
        onOwedChange={setFoundationsOwed}
      />
      <View style={[styles.body, { paddingBottom: menuClear }]}>
        {/* Pace timer restored 2026-10-16 (owner): the header timer button opens
            the pace modal; the session-length clock (blue clock, filter row)
            is separate and both can run. */}
        <StudyHeader
          method="flashcards"
          title="FLASHCARDS"
          subtitle={`Topic · ${topicName}`}
          onOpenTimer={() => setTimerOpen(true)}
          hideTimerButton={paceShown}
        />
        {/* A known guest (only the two free topics open for them): progress
            here is not saved or carried (owner 2026-10-04). Waits for the T1
            intro and the topic welcome (K10). */}
        <GuestStartReminder activity="study:flashcards" kind="study" hold={!introsSettled} />

        <View style={styles.ledRow}>
          <View style={{ flex: 1 }}>
            <LedMeterWell filled={segmentsForPct(displayPct)} pct={displayPctLabel} label="Flashcards progress" />
          </View>
          <Text style={styles.ledPct} maxFontSizeMultiplier={DOCK_MAX_FONT_SCALE}>{displayPctLabel}%</Text>
          <Text style={styles.counter} maxFontSizeMultiplier={DOCK_MAX_FONT_SCALE}>
            {deck.length === 0 ? 0 : Math.min(idx, deck.length - 1) + 1} / {deck.length}
          </Text>
          {/* Session-timer countdown, when running and set to show (owner 2026-08-13). */}
          <SessionTimerPill timer={sessionTimer} />
        </View>

        {paceShown ? (
          <PaceTimerBar
            method="flashcards"
            topicId={achievementId}
            preset={pace.preset}
            answered={paceAnswered}
            total={deck.length}
            elapsed={elapsed}
            enabled={pace.enabled}
            onReset={handlePaceReset}
            running={running}
            onToggleRunning={() => setRunning('flashcards', !running)}
            onRemove={() => setEnabled(false)}
            onPresetChange={setPreset}
          />
        ) : null}

        {/* Filter rows (Booth 2026-07-08):
            row 1 — ALL · A–Z · SHUFFLE · RESET DECK
            row 2 — BEG · INT · ADV · KNOWN · FLAGGED
            BEG/INT/ADV multi-select (empty = ALL); A–Z/SHUFFLE order the
            visible set; RESET DECK returns known cards + clears flags. */}
        <View style={styles.filterRow}>
          <FilterChip
            label="ALL"
            active={diffSel.size === 0}
            // A plain TAP opens the ALL list (owner 2026-10-26: "should not
            // need a long press"); it still clears the level filters.
            onPress={() => {
              setDiffSel(new Set());
              resetToStart();
              openTermList('All terms', 'all');
            }}
            onLongPress={() => handleChipLongPress('All terms', 'all')}
          />
          <FilterChip label="A–Z" active={orderMode === 'az'} onPress={() => { setOrderMode('az'); resetToStart(); }} />
          <FilterChip
            label="Shuffle"
            active={orderMode === 'shuffle'}
            icon={(c) => <ShuffleIcon color={c} />}
            onPress={() => {
              setOrderMode('shuffle');
              setShuffleNonce((n) => n + 1); // re-press = fresh shuffle
              resetToStart();
            }}
          />
          <FilterChip
            label="Reset deck"
            icon={(c) => <ResetIcon color={c} />}
            active={false}
            onPress={resetDeck}
          />
          {/* Reveal SOLO (user request 2026-07-18): red eye button — shows the
              term + primary definition together (open study view). While ON it
              overrides the reveal filters, so the FILTERS chip is locked out
              until this is cleared, like a mixer solo. */}
          <Pressable hitSlop={6}
            style={[styles.soloBtn, soloReveal && styles.soloBtnOn]}
            onPress={() => setSoloReveal((v) => !v)}
            accessibilityRole="button"
            accessibilityState={{ selected: soloReveal }}
            aria-pressed={soloReveal}
            accessibilityLabel={soloReveal ? 'Close full view' : 'Open full view (term + definition together)'}
          >
            {/* Lit red only when active; neutral grey when off (user request 2026-07-18). */}
            {/* Selected → whole eye red + full-brightness pupil; unselected →
                gray eye with a 50%-brightness red pupil (user request 2026-07-24). */}
            <EyeIcon color={soloReveal ? '#ff5b52' : '#8a8c90'} pupil={soloReveal ? '#ff5b52' : '#7f2d29'} />
          </Pressable>
          <FilterChip
            label="FILTER"
            active={sections.size < ALL_LEVELS.length || !showMedia}
            activeTint="blue"
            disabled={soloReveal}
            onPress={() => setFiltersOpen(true)}
          />
          {/* Full-screen mode — green icon button, right of FILTER (user request
              2026-07-24, moved back here from the card corner). */}
          <Pressable hitSlop={6}
            style={styles.fsBtn}
            onPress={() => setFullscreen(true)}
            accessibilityRole="button"
            accessibilityLabel="Full screen"
          >
            <FullscreenIcon color={colors.green} />
          </Pressable>
        </View>
        <View style={styles.filterRow}>
          {(['beginner', 'intermediate', 'advanced'] as Difficulty[]).map((d) => (
            <FilterChip
              key={d}
              label={d === 'beginner' ? 'BEG' : d === 'intermediate' ? 'INT' : 'ADV'}
              active={diffSel.has(d)}
              onPress={() => {
                setDiffSel((prev) => {
                  const next = new Set(prev);
                  if (next.has(d)) next.delete(d);
                  else next.add(d);
                  return next;
                });
                resetToStart();
              }}
              onLongPress={() => handleChipLongPress(d === 'beginner' ? 'Beginner' : d === 'intermediate' ? 'Intermediate' : 'Advanced', d)}
            />
          ))}
          <FilterChip
            label="KNOWN"
            active={showKnown}
            activeTint="green"
            onPress={() => {
              // Leaving the KNOWN view goes back to the card you were on in
              // the deck — not card 1 (toddler hunt 2026-10-14 #31c).
              if (!showKnown) knownChipPlace.current = { id: card?.id, idx };
              else if (!bookmarkedOnly && !starredOnly) restorePlace.current = knownChipPlace.current;
              if (showKnown) knownChipPlace.current = null;
              setShowKnown((v) => !v);
              resetToStart();
            }}
            onLongPress={() => handleChipLongPress('Known terms', 'known')}
          />
          {/* Icon-only BOOKMARK chip (user request 2026-07-18 — replaces the ⚑
              flag). Filters the deck to bookmarked terms; hold shows the list. */}
          <FilterChip
            label="Bookmarks"
            icon={(c) => (
              <AckFlash n={ack.fav}>
                <BookmarkIcon color={favLit ? colors.purple : c} filled={bookmarkedOnly} />
              </AckFlash>
            )}
            active={bookmarkedOnly}
            activeTint="purple"
            onPress={() => { setBookmarkedOnly((v) => !v); resetToStart(); }}
            onLongPress={() => handleChipLongPress('Bookmarks', 'bookmark')}
          />
          {/* The 3-card deck = the user's CUSTOM LIST (user request 2026-07-24,
              replacing the old ★ symbol). */}
          <FilterChip
            label="Custom list"
            // Icon always the list's light blue; the chip's frame shows "selected" (owner 2026-10-16).
            icon={() => (
              <AckFlash n={ack.custom}>
                <DeckIcon color={colors.customList} size={17} />
              </AckFlash>
            )}
            active={starredOnly}
            activeTint="customList"
            onPress={() => { setStarredOnly((v) => !v); resetToStart(); }}
            onLongPress={() => handleChipLongPress('Custom list', 'starred')}
          />
          {/* Session timer (blue clock) — right of Custom list; opens the length
              picker (owner 2026-08-13). */}
          <SessionTimerButton active={sessionTimer.running} onPress={sessionTimer.openConfig} />
        </View>

        <View style={styles.cardZone}>
          {card ? (
            // 850ms hold to open full screen (user request 2026-07-17: +0.5s
            // over the previous 350ms) so a normal read-hold doesn't trigger it.
            // No button role on the card wrapper (QA night 2026-08-31): it
            // wrapped four real buttons (bookmark/star/links/correction) —
            // invalid <button>-in-<button> on web and the outer role
            // flattened them away from screen readers. Tap-to-reveal keeps
            // working; the inner controls become reachable.
            // ⛔ …ONLY WITH accessible={false} (Sentry APE-STUDIO-W/R/S sweep,
            // 2026-10-08): a Pressable is an accessibility ELEMENT by default
            // on iOS whatever its role, so the card was still one element whose
            // label was every text inside it run together, and the four buttons
            // stayed unreachable. The term itself is the reveal control.
            <Pressable
              onPress={soloReveal ? undefined : onTap}
              style={{ flex: 1 }}
              accessible={false}
            >
              <View style={[styles.card, soloReveal && styles.cardSolo]}>
                {/* Bookmark toggle on the card (user request 2026-07-18) —
                    same shared list as the Glossary bookmark. */}
                <Pressable
                  style={styles.cardFlag}
                  onPress={toggleBookmarkTerm}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel={bookmarked.has(card.id) ? 'Remove bookmark' : 'Bookmark term'}
                >
                  <BookmarkIcon
                    color={bookmarked.has(card.id) ? colors.purple : colors.textMuted}
                    filled={bookmarked.has(card.id)}
                    size={20}
                  />
                </Pressable>
                {/* ★ custom-list toggle next to the bookmark, so a term can go on
                    either list (user request 2026-07-23). */}
                {/* On the card the icon itself is the on/off signal: light blue
                    when the term is on the list, grey when not (owner 2026-10-16). */}
                <Pressable
                  style={styles.cardStar}
                  onPress={toggleStarTerm}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityState={{ selected: starred.has(card.id) }}
                  accessibilityLabel={starred.has(card.id) ? 'Remove from My Custom List' : 'Add to My Custom List'}
                >
                  <DeckIcon
                    color={starred.has(card.id) ? colors.customList : colors.textMuted}
                    size={21}
                    fill={starred.has(card.id) ? 'rgba(63,211,230,0.22)' : 'none'}
                  />
                </Pressable>
                {/* Glossary-link show/hide toggle, LEFT of the custom-list icon
                    (owner 2026-08-13). Global across every definition; default ON. */}
                <Pressable
                  style={styles.cardLink}
                  onPress={toggleLinks}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel={showLinks ? 'Hide glossary links' : 'Show glossary links'}
                >
                  <LinkIcon size={20} color={showLinks ? colors.blue : colors.textMuted} off={!showLinks} />
                </Pressable>
                {isHazardTerm(card.term) ? (
                  <View style={{ marginBottom: 10 }}>
                    <CautionBadge compact />
                  </View>
                ) : null}
                {soloReveal ? (
                  // Open study view: term + primary DEFINITION together.
                  <>
                    {/* Says what the red eye did (owner 2026-10-26, exact text). */}
                    <Text style={styles.fullViewTag} maxFontSizeMultiplier={1.3}>
                      FULL VIEW: Term + Definition Together
                    </Text>
                    <Text
                      style={styles.levelTerm}
                      maxFontSizeMultiplier={TERM_MAX_FONT_SCALE}
                      numberOfLines={3}
                      adjustsFontSizeToFit
                      minimumFontScale={0.6}
                    >
                      {card.term}
                    </Text>
                    <AlsoCalledReveal key={`ac-${card.id}`} names={card.also_called} big={false} />
                    <Text style={styles.levelEyebrow}>{LEVEL_LABELS[0]}</Text>
                    <ScrollView
                      style={{ flex: 1 }}
                      contentContainerStyle={styles.levelScrollContent}
                      showsVerticalScrollIndicator
                      nestedScrollEnabled
                    >
                      <Text style={styles.levelBody}>{renderLinked(levelText(card, 1, memberGate, guestWords), card.id)}</Text>
                    </ScrollView>
                  </>
                ) : level === 0 ? (
                  <>
                    {/* Term image (when the term has one) with the title below
                        it — one group, centered both ways (Booth 2026-07-16). */}
                    <View style={styles.termWrap}>
                      {showMedia && mediaByItem[card.id] && !badImages.has(card.id) ? (
                        <Image accessible
                          source={{ uri: mediaByItem[card.id] }}
                          style={styles.termImage}
                          contentFit="contain"
                          cachePolicy="memory-disk"
                          accessibilityLabel={`${card.term} image`}
                          onError={() =>
                            setBadImages((prev) => new Set(prev).add(card.id))
                          }
                        />
                      ) : null}
                      {/* A11Y (2026-09-06): the card wrapper cannot carry a
                          button role (it wraps four real buttons), so the
                          TERM itself is the screen reader's tap-to-reveal
                          control — the same pattern the Glossary row uses. */}
                      {/* Large text (build 36): grows to TERM_MAX_FONT_SCALE,
                          then a long term shrinks to fit four lines instead of
                          running out of the card behind ‹ PREV / NEXT ›. */}
                      <Text
                        style={styles.term}
                        maxFontSizeMultiplier={TERM_MAX_FONT_SCALE}
                        numberOfLines={4}
                        adjustsFontSizeToFit
                        minimumFontScale={0.5}
                        accessibilityRole="button"
                        accessibilityLabel={card.term}
                        accessibilityHint={soloReveal ? undefined : 'Reveals the definition'}
                        onPress={soloReveal ? undefined : onTap}
                      >
                        {card.term}
                      </Text>
                    </View>
                    {coach.visible && (
                      <Text style={styles.hint} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                        Tap to see definitions  ·  Swipe to change terms
                      </Text>
                    )}
                  </>
                ) : (
                  <>
                    {/* Term name intentionally omitted here (user request
                        2026-07-24) — in regular flip mode only the definition
                        shows; the term + definition appear together only in the
                        eyeball SOLO view. */}
                    <Text style={styles.levelEyebrow}>{LEVEL_LABELS[level - 1]}</Text>
                    {/* The card's other names (2026-10-29); no line when none. */}
                    <AlsoCalledReveal key={`ac-${card.id}`} names={card.also_called} big={false} />
                    {/* Long definitions scroll INSIDE the card instead of
                        running under the footer buttons (Booth 2026-07-08). */}
                    <DefinitionScroll
                      key={`${card.id}:${level}`}
                      onTap={onTap}
                      hint={
                        coach.visible ? (
                          <Text style={styles.hint} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                            Tap to see definitions  ·  Swipe to change terms
                          </Text>
                        ) : null
                      }
                    >
                      {/* In-deck glossary terms inside the text are tappable
                          links to their full-screen definition (2026-07-18). */}
                      <Text style={styles.levelBody}>{renderLinked(levelText(card, level, memberGate, guestWords), card.id)}</Text>
                    </DefinitionScroll>
                  </>
                )}
                {/* Research more (owner 2026-10-24) — on the answer side only,
                    bottom-LEFT, as quiet as "Suggest a correction" opposite. */}
                {soloReveal || level !== 0 ? (
                  <ResearchMoreLink
                    term={card.term}
                    wikipediaUrl={card.wikipedia_url}
                    searchQuery={card.search_query}
                    style={styles.cardResearch}
                    textStyle={styles.cardReportText}
                  />
                ) : null}
                {/* Subtle error-report affordance, bottom-right of the card
                    (owner 2026-08-13). Small, low-contrast text. */}
                <Pressable
                  style={styles.cardReport}
                  onPress={() =>
                    reportError(
                      card.id,
                      card.term,
                      soloReveal ? LEVEL_LABELS[0] : level === 0 ? 'TERM' : LEVEL_LABELS[level - 1],
                    )
                  }
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Suggest a correction for ${card.term}`}
                >
                  <Text style={styles.cardReportText}>Suggest a correction</Text>
                </Pressable>
              </View>
            </Pressable>
          ) : (
            <View style={[styles.card, { justifyContent: 'center' }]}>
              <Text style={styles.term}>No cards match</Text>
              <Text style={styles.hint}>
                {deckListUnreadable ? SAVED_LIST_UNREADABLE : 'Adjust the filter buttons above to see cards'}
              </Text>
            </View>
          )}
        </View>

        {/* Pinned controls — scribble-glass caps, tall 56px thumb targets
            (Booth 2026-07-08). Reset moved up into the filter rows. */}
        <View style={styles.footer}>
          {/* CARD NAVIGATION. Until 2026-09-12 the ONLY way to change card in
              this whole screen was a horizontal swipe — `goCard` was called
              from nothing but the two PanResponders — so a VoiceOver, switch-
              control or any non-dragging user opened a 120-term deck and was
              permanently stuck on card 1. Tapping only cycles term to
              definition and back. WCAG 2.5.7, and the only study method in the
              app without PREV/NEXT: Fill-in-the-Blank and Matching have both
              had them all along, and these are their labels. */}
          <View style={styles.buttonRow}>
            <View style={{ flex: 1 }}>
              <GlassButton label="‹ PREV" tint="gold" maxFontSizeMultiplier={DOCK_MAX_FONT_SCALE} onPress={() => goCard(-1)} disabled={deck.length === 0} />
            </View>
            <View style={{ flex: 1 }}>
              <GlassButton label="NEXT ›" tint="green" maxFontSizeMultiplier={DOCK_MAX_FONT_SCALE} onPress={() => goCard(1)} disabled={deck.length === 0} />
            </View>
          </View>
          <View style={styles.buttonRow}>
            <View style={{ flex: 1 }}>
              <GlassButton
                // Flips on a known card (Booth 2026-07-18) — was RETURN TO DECK.
                label={
                  card && (hidden.has(card.id) || knownList.has(card.id))
                    ? 'MARK UNKNOWN'
                    : 'MARK KNOWN'
                }
                tint="green"
                maxFontSizeMultiplier={DOCK_MAX_FONT_SCALE}
                onPress={toggleKnown}
                disabled={!card}
              />
            </View>
            <View style={{ flex: 1 }}>
              <GlassButton
                label={card && bookmarked.has(card.id) ? 'REMOVE BOOKMARK' : 'BOOKMARK TERM'}
                tint="orange"
                maxFontSizeMultiplier={DOCK_MAX_FONT_SCALE}
                onPress={toggleBookmarkTerm}
                disabled={!card}
              />
            </View>
          </View>
        </View>
      </View>

      {/* FILTERS popup — choose which definition sections appear on reveal
          (Booth 2026-07-09d). Overlays the whole screen. */}
      {filtersOpen ? (
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>SHOW ON REVEAL</Text>
            <Text style={styles.modalSub}>Pick which sections appear when you reveal a card.</Text>

            <Pressable accessibilityRole="button" style={styles.optRow} onPress={() => updateSections(new Set(ALL_LEVELS))}>
              <View style={[styles.checkbox, sections.size === ALL_LEVELS.length && styles.checkboxOn]}>
                {sections.size === ALL_LEVELS.length ? <Text style={styles.checkMark}>✓</Text> : null}
              </View>
              <Text style={[styles.optLabel, styles.optLabelStrong]}>All sections</Text>
            </Pressable>
            <View style={styles.optDivider} />

            {SECTION_LABELS.map((lbl, i) => {
              const lvl = i + 1;
              const on = sections.has(lvl);
              return (
                <Pressable accessibilityRole="button" key={lbl} style={styles.optRow} onPress={() => toggleSection(lvl)}>
                  <View style={[styles.checkbox, on && styles.checkboxOn]}>
                    {on ? <Text style={styles.checkMark}>✓</Text> : null}
                  </View>
                  <Text style={styles.optLabel}>{lbl}</Text>
                </Pressable>
              );
            })}

            {/* Show/hide term images (user request 2026-07-17) — separate from
                the reveal sections; media rides on the TERM side. */}
            <View style={styles.optDivider} />
            <Pressable accessibilityRole="button" style={styles.optRow} onPress={toggleShowMedia}>
              <View style={[styles.checkbox, showMedia && styles.checkboxOn]}>
                {showMedia ? <Text style={styles.checkMark}>✓</Text> : null}
              </View>
              <Text style={styles.optLabel}>Show media (images)</Text>
            </Pressable>

            {/* Study Sheet review mode (user request 2026-07-18): open a
                full-screen view showing the term AND the chosen sections above,
                together, for reading them side by side (no tap-to-flip). */}
            <View style={styles.optDivider} />
            <Pressable style={styles.sheetBtn} onPress={openStudySheet} accessibilityRole="button" accessibilityLabel="Open Study View">
              <Text style={styles.sheetBtnText}>OPEN STUDY VIEW</Text>
              <Text style={styles.sheetBtnSub}>See the term and your chosen sections together, full screen</Text>
            </Pressable>

            <View style={styles.modalActions}>
              <View style={{ flex: 1 }}>
                <StudioButton label="Reset" variant="secondary" small onPress={() => updateSections(new Set(ALL_LEVELS))} />
              </View>
              <View style={{ flex: 1 }}>
                <StudioButton label="Done" variant="primary" small onPress={() => setFiltersOpen(false)} />
              </View>
            </View>
          </View>
        </View>
      ) : null}

      {/* FULL-SCREEN distraction-free mode (Booth 2026-07-11): long-press opens
          it. Only the term / definition — no nav, no prev/next, no progress bar.
          Tap flips, swipe changes term, scroll for long text, X closes. The same
          filtered deck (card/level) is shown. */}
      <Modal supportedOrientations={ALL_ORIENTATIONS} accessibilityViewIsModal visible={fullscreen} animationType="fade" onRequestClose={() => {
        // BACK closes the TOP layer first (toddler pass 2026-10-13).
        if (linkedTerm) closeLinkedTerm();
        else if (showFsGuide) setShowFsGuide(false);
        else closeFullscreen();
      }}>
        {/* fsPan (not pan): full screen uses the looser swipe thresholds. */}
        <View
          style={[styles.fsRoot, { paddingTop: insets.top }]}
          {...fsPan.panHandlers}
          // The owner's 2026-07-11 ruling for this mode is "no nav, no
          // prev/next" — so the non-drag path here is an ASSISTIVE-TECH action
          // rather than visible chrome: invisible to a sighted user, reachable
          // from the screen reader's actions rotor. Without it, full screen was
          // swipe-only with no way out but the X.
          accessible={false}
          accessibilityActions={[
            { name: 'previous', label: 'Previous card' },
            { name: 'next', label: 'Next card' },
          ]}
          onAccessibilityAction={(e) => {
            if (e.nativeEvent.actionName === 'next') goCard(1);
            if (e.nativeEvent.actionName === 'previous') goCard(-1);
          }}
        >
          <Pressable
            onPress={closeFullscreen}
            hitSlop={16}
            style={[styles.fsClose, { top: insets.top + 6 }]}
            accessibilityRole="button"
            accessibilityLabel="Close full screen"
          >
            <Text style={styles.fsCloseText}>✕</Text>
          </Pressable>
          {/* Thin, border-less pace strip pinned to the very top — elapsed +
              signed offset + marker only. Same gate as the in-screen readout. */}
          {paceShown ? (
            <PaceTimerBar
              method="flashcards"
              topicId={achievementId}
              preset={pace.preset}
              answered={paceAnswered}
              total={deck.length}
              elapsed={elapsed}
              onReset={handlePaceReset}
              variant="fullscreen"
            />
          ) : null}
          {/* In Study Sheet mode tapping must NOT flip (term + sections are all
              shown at once); swipe still changes card. */}
          {/* Not ONE button (APE-STUDIO-W/R/S sweep): as one, its label was
              the whole card — term and every section — run together, and the
              study sheet's sections could not be read one by one. The term
              (and the section eyebrow) carry the flip for a screen reader. */}
          {/* A tap flips ONLY on the term face (tester Terry, 2026-10-08): on a
              section a stray touch used to advance it with no easy way back.
              Sections now change by a deliberate horizontal swipe. */}
          {/* ⛔ `disabled` off the term face (owner 2026-10-29: "only a tap
              works" in full screen). With no onPress this Pressable still
              took the responder on every touch-down, and it wraps the section
              / study-sheet ScrollViews — the scroller-inside-a-touchable
              arrangement CardTextPress fixed in the card view (2026-09-25):
              the drag never reached the text. Disabled, it claims nothing and
              the ScrollView owns the touch. The term face has no scroller. */}
          <Pressable accessible={false} onPress={studyMode || level !== 0 ? undefined : onTap} style={styles.fsBody} disabled={studyMode || level !== 0}>
            {card ? (
              studyMode ? (
                // STUDY SHEET: term + every chosen section together, scrollable.
                <ScrollView style={styles.fsScrollView} contentContainerStyle={styles.fsSheetScroll} showsVerticalScrollIndicator>
                  {isHazardTerm(card.term) ? (
                    <View style={{ marginBottom: 12, alignSelf: 'stretch' }}>
                      <CautionBadge />
                    </View>
                  ) : null}
                  {showMedia && mediaByItem[card.id] && !badImages.has(card.id) ? (
                    <Image accessible
                      source={{ uri: mediaByItem[card.id] }}
                      style={styles.fsSheetImage}
                      contentFit="contain"
                      cachePolicy="memory-disk"
                      accessibilityLabel={`${card.term} image`}
                      onError={() => setBadImages((prev) => new Set(prev).add(card.id))}
                    />
                  ) : null}
                  <Text accessibilityRole="header" style={styles.fsTermSmall}>{card.term}</Text>
                  <AlsoCalledReveal key={`ac-${card.id}`} names={card.also_called} big={true} />
                  {enabledLevels.map((lvl) => (
                    <View key={lvl} style={styles.fsSheetSection}>
                      <Text style={styles.linkedEyebrow}>{LEVEL_LABELS[lvl - 1]}</Text>
                      <Text style={styles.fsDef}>{renderLinked(levelText(card, lvl, memberGate, guestWords), card.id)}</Text>
                    </View>
                  ))}
                </ScrollView>
              ) : level === 0 ? (
                <View style={{ alignItems: 'center' }}>
                  {isHazardTerm(card.term) ? (
                    <View style={{ marginBottom: 18, alignSelf: 'stretch' }}>
                      <CautionBadge />
                    </View>
                  ) : null}
                  <Text
                    accessibilityRole="button"
                    accessibilityHint="Reveals the definition"
                    onPress={onTap}
                    style={styles.fsTerm}
                  >
                    {card.term}
                  </Text>
                </View>
              ) : (
                <ScrollView style={styles.fsScrollView} contentContainerStyle={styles.fsScroll} showsVerticalScrollIndicator={false}>
                  {isHazardTerm(card.term) ? (
                    <View style={{ marginBottom: 16, alignSelf: 'stretch' }}>
                      <CautionBadge />
                    </View>
                  ) : null}
                  {/* The term title is the deliberate way back to the term face
                      (from where a swipe changes term). */}
                  <Text
                    accessibilityRole="button"
                    accessibilityHint="Returns to the term"
                    style={styles.fsTermSmall}
                    onPress={() => setLevel(0)}
                  >
                    {card.term}
                  </Text>
                  <AlsoCalledReveal key={`ac-${card.id}`} names={card.also_called} big={true} />
                  {/* WHICH SECTION AM I READING? (Frank 2026-09-23; Terry
                      2026-10-08). Label + "n of N" + one dot per section; a
                      screen reader adjusts it to move between sections. */}
                  <View
                    accessible
                    accessibilityRole="adjustable"
                    accessibilityLabel={`${LEVEL_LABELS[Math.max(0, level - 1)]}, section ${Math.max(1, enabledLevels.indexOf(level) + 1)} of ${enabledLevels.length}`}
                    accessibilityHint="Swipe up or down to change section"
                    accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                    onAccessibilityAction={(e) => {
                      if (e.nativeEvent.actionName === 'increment') stepSection(1);
                      if (e.nativeEvent.actionName === 'decrement') stepSection(-1);
                    }}
                    style={styles.fsSectionInd}
                  >
                    <Text style={styles.fsEyebrow}>
                      {LEVEL_LABELS[Math.max(0, level - 1)]}
                      <Text style={styles.fsEyebrowCount}>
                        {`  ·  ${Math.max(1, enabledLevels.indexOf(level) + 1)} of ${enabledLevels.length}`}
                      </Text>
                    </Text>
                    <View style={styles.fsDots}>
                      {enabledLevels.map((lvl) => (
                        <View key={lvl} style={[styles.fsDot, lvl === level && styles.fsDotOn]} />
                      ))}
                    </View>
                    <Text style={styles.fsSwipeHint}>Swipe left / right for the next section</Text>
                  </View>
                  {/* Term image in the full-screen reveal too (user request
                      2026-07-18) — it only rendered in the study sheet before. */}
                  {showMedia && mediaByItem[card.id] && !badImages.has(card.id) ? (
                    <Image accessible
                      source={{ uri: mediaByItem[card.id] }}
                      style={styles.fsSheetImage}
                      contentFit="contain"
                      cachePolicy="memory-disk"
                      accessibilityLabel={`${card.term} image`}
                      onError={() => setBadImages((prev) => new Set(prev).add(card.id))}
                    />
                  ) : null}
                  <Text style={styles.fsDef}>{renderLinked(levelText(card, level, memberGate, guestWords), card.id)}</Text>
                </ScrollView>
              )
            ) : (
              <Text style={styles.fsTerm}>No cards match</Text>
            )}
          </Pressable>

          {/* Linked-term viewer must render INSIDE this modal while it is up
              (a sibling overlay would sit beneath the native modal). */}
          {linkedTerm ? (
            <LinkedTermOverlay
              item={linkedTerm}
              topInset={insets.top}
              onClose={closeLinkedTerm}
            />
          ) : null}

          {shakeNote ? (
            <View style={[styles.shakeNoteWrap, { top: insets.top + 10 }]} pointerEvents="none">
              <View style={[styles.shakeNote, shakeNote === 'known' ? styles.shakeNoteKnown : styles.shakeNoteOther]} accessibilityLiveRegion="polite">
                <Text style={[styles.shakeNoteText, shakeNote === 'known' ? styles.shakeNoteTextKnown : null]}>
                  {shakeNote === 'known' ? '✓ MARKED KNOWN' : shakeNote === 'unknown' ? 'BACK IN THE DECK' : 'READ THE CARD A MOMENT FIRST'}
                </Text>
              </View>
            </View>
          ) : null}

          {showFsGuide && !studyMode ? (
            <View style={styles.fsGuideBackdrop}>
              <View style={styles.fsGuideCard}>
                <Text style={styles.fsGuideTitle}>FULL SCREEN</Text>
                <Text style={styles.fsGuideLine}>Tap the term to see its sections</Text>
                <Text style={styles.fsGuideLine}>On a section, swipe left / right to move between sections</Text>
                <Text style={styles.fsGuideLine}>Drag up / down to scroll long text</Text>
                <Text style={styles.fsGuideLine}>Tap the term name to go back, then swipe to change term</Text>
                <Text style={styles.fsGuideLine}>Shake to mark the card Known (while sound is on, a shake mutes it instead)</Text>
                <Text style={styles.fsGuideLine}>Tap ✕ (top-right) to exit</Text>
                <Pressable accessibilityRole="button" style={styles.fsGuideBtn} onPress={() => setShowFsGuide(false)}>
                  <Text style={styles.fsGuideBtnText}>GOT IT</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      </Modal>

      {/* Term list — long-press a filter chip to see everything in that set. */}
      {/* animationType="none" + a virtualized FlatList so the popup appears
          INSTANTLY on tap — the old fade + render-every-row ScrollView made long
          lists (ALL, etc.) feel like nothing happened (user request 2026-08-13). */}
      <Modal supportedOrientations={ALL_ORIENTATIONS} accessibilityViewIsModal visible={!!termList} transparent animationType="none" onRequestClose={() => setTermList(null)}>
        <View style={styles.tlBackdrop}>
          <Pressable
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            onPress={() => setTermList(null)}
            accessibilityRole="button"
            accessibilityLabel="Dismiss"
          />
          <View style={styles.tlCard}>
            <Text style={styles.tlTitle}>
              {termList?.title}{popupListUnreadable ? '' : ` · ${termListRows.length}`}
            </Text>
            {popupListUnreadable ? (
              <Text style={styles.tlEmpty}>{SAVED_LIST_UNREADABLE}</Text>
            ) : null}
            {globalListIds && listFetch === 'failed' ? (
              <Text style={styles.tlEmpty}>
                Some terms in this list could not be loaded. Check your connection and open it again.
              </Text>
            ) : null}
            {termListRows.length > 0 ? (
              <FlatList
                style={{ flexGrow: 0 }}
                data={termListRows}
                keyExtractor={(r) => r.id}
                showsVerticalScrollIndicator
                initialNumToRender={14}
                windowSize={7}
                removeClippedSubviews
                renderItem={({ item: r }) => (
                  <View style={styles.tlRow}>
                    {/* Tap the term → open its definition (user request 2026-07-18). */}
                    <Pressable
                      style={{ flex: 1 }}
                      onPress={() => openTermFromList(r.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Open ${r.term}`}
                    >
                      <Text
                        style={[
                          styles.tlItem,
                          styles.tlItemLink,
                          termList?.key === 'bookmark' && { color: '#b45bff' },
                          termList?.key === 'starred' && { color: '#2f9bff' },
                        ]}
                        numberOfLines={1}
                      >
                        {r.term} ›
                      </Text>
                    </Pressable>
                    {/* Select icons (Booth 2026-07-18): tag this term into the
                        user's flagged/heart/notify/known lists. */}
                    <TermSelectIcons id={r.id} bookmarkCtx={achievementId} />
                  </View>
                )}
              />
            ) : globalListIds && listFetch === 'loading' ? (
              <Text style={styles.tlEmpty}>Loading…</Text>
            ) : (globalListIds && listFetch === 'failed') || popupListUnreadable ? null : (
              <Text style={styles.tlEmpty}>No terms in this set.</Text>
            )}
            <Pressable accessibilityRole="button" style={styles.tlClose} onPress={() => setTermList(null)}>
              <Text style={styles.tlCloseText}>CLOSE</Text>
            </Pressable>
          </View>
          {/* "Don't see a term?" drawn INSIDE this Modal (owner 2026-10-26):
              a second root Modal over an open one is refused on iOS. */}
          {scopeInList ? (
            <View style={styles.scopeScrim} accessibilityViewIsModal>
              <View style={styles.scopeCard}>
                <Text style={styles.scopeTitle} accessibilityRole="header">
                  {SCREEN_INTROS.flashcardsTopicScope.title}
                </Text>
                <ScrollView style={{ flexGrow: 0 }} showsVerticalScrollIndicator>
                  <Text style={styles.scopeBody}>{SCREEN_INTROS.flashcardsTopicScope.body}</Text>
                </ScrollView>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="OK, close this note"
                  style={({ pressed }) => [styles.scopeOk, pressed && { opacity: 0.8 }]}
                  onPress={() => setScopeInList(false)}
                >
                  <Text style={styles.scopeOkText}>{SCREEN_INTROS.flashcardsTopicScope.button ?? 'OK'}</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      </Modal>

      {/* Linked-term viewer for the normal (non-fullscreen) card view. */}
      {linkedTerm && !fullscreen ? (
        <LinkedTermOverlay
          item={linkedTerm}
          topInset={insets.top}
          onClose={closeLinkedTerm}
        />
      ) : null}

      {/* T1 on entry; T2/T3 fire on the triggers above. */}
      {flashIntro.visible ? <IntroSheet introKey="flashcards" onDismiss={flashIntro.dismiss} /> : null}
      {tutorial && !tutorialBlocked ? <IntroSheet introKey={tutorial.key} onDismiss={dismissTutorial} /> : null}

      {/* Session timer: length picker + expiry banner (owner 2026-08-13). */}
      <SessionTimerModal timer={sessionTimer} />
      {/* The expiry banner is a Modal that fires on its own clock, so it takes
          the same hold as the tutorials (bug pass 2026-09-30): this screen stays
          mounted on another tab, and it popped "Session time is up" over the
          Lab or Home and swallowed every tap there for 4.5 s — or opened in
          Low-Light, or as a second Modal over the fullscreen card. `expired`
          simply waits and shows when the learner is back here. */}
      {tutorialBlocked ? null : <SessionTimerBanner timer={sessionTimer} />}
      {/* Pace timer settings (header timer button). */}
      <PaceTimerModal visible={timerOpen} onClose={() => setTimerOpen(false)} method="flashcards" topicId={flaggedMode ? undefined : achievementId} />

    </View>
  );
}

/**
 * Full-screen definition for a term tapped INSIDE another definition (Booth
 * 2026-07-18). A plain absolute overlay (not a Modal) so it can also sit on
 * top of the full-screen study modal. Closing changes no deck state, so the
 * user lands back on the exact card/level they were on.
 */
/**
 * CardTextPress — the card's tap, moved INSIDE the definition's
 * ScrollView (tester report 2026-09-25, iPhone 15, iOS 26.6.2: "I'm only
 * getting the part of the text that first shows up when you tap for
 * definitions… I can't see the words that would scroll from below… If I tap
 * again it goes to the next aspect… if I swipe it goes to the next term").
 *
 * The whole card is a Pressable, and the definition's ScrollView sat inside
 * it. On iOS a scroller INSIDE a touchable is the unreliable arrangement: the
 * touchable becomes the responder on touch-down and the drag never reaches the
 * text. A touchable inside a scroller is the one every list uses — the
 * ScrollView takes the gesture over the moment it moves and cancels the press.
 * So the text carries its own press (innermost wins: one tap, one step), and
 * the outer card Pressable still answers taps on the padding around it.
 * 2026-09-23's fix (the pan responder releasing the vertical axis on the solo
 * view) stays — this is the other half of the same symptom.
 */
/**
 * A definition that can be read to the END (tester reports, build 30:
 * "when you touch to scroll you lose the text to the next card"). The text
 * was a tap-to-advance target, so the touch that starts a scroll could flip
 * the card before the last lines were ever seen. Now, while the text is
 * longer than the card and not yet scrolled to its end, a tap does NOT
 * advance — it pages the text down — and a fading "more ↓" cue says there is
 * more; once the end has been reached (or the text fits), a tap advances as
 * before.
 */
/**
 * "Also called" on a card being STUDIED (owner 2026-10-29): hidden behind a
 * tap, because the other names would hint at the answer. Keyed by card at the
 * call site, so it closes again on the next card. The glossary and the
 * linked-term viewer are reference, not a test, and show the line openly.
 */
function AlsoCalledReveal({ names, big }: { names: readonly string[] | undefined; big: boolean }) {
  const [open, setOpen] = useState(false);
  const text = formatAlsoCalled(names);
  if (!text) return null;
  if (open) return <Text style={big ? styles.fsAlsoCalled : styles.alsoCalled}>{text}</Text>;
  return (
    <Pressable
      onPress={() => setOpen(true)}
      accessibilityRole="button"
      accessibilityLabel="Show the other names for this term"
      hitSlop={8}
      style={[styles.alsoChip, big && styles.alsoChipBig]}
    >
      <Text style={styles.alsoChipText}>ALSO CALLED · TAP TO SHOW</Text>
    </Pressable>
  );
}

function DefinitionScroll({
  onTap,
  hint,
  children,
}: {
  onTap: () => void;
  hint: ReactNode;
  children: ReactNode;
}) {
  const [viewH, setViewH] = useState(0);
  const [contentH, setContentH] = useState(0);
  const [atEnd, setAtEnd] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const offsetRef = useRef(0);
  // The 22 px bottom padding is blank space, not text — it must not count.
  const overflow = viewH > 0 && contentH - 22 > viewH + 4;
  const canAdvance = !overflow || atEnd;
  // A tap before the end PAGES the text down (a tap always does something
  // useful); at the end it flips the card as before (QA 2026-09-26).
  const pageDown = () => {
    const next = Math.min(contentH - viewH, offsetRef.current + viewH * 0.8);
    scrollRef.current?.scrollTo({ y: Math.max(0, next), animated: true });
  };
  return (
    <>
      <View style={{ flex: 1 }}>
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={styles.levelScrollContent}
          showsVerticalScrollIndicator
          nestedScrollEnabled
          scrollEventThrottle={32}
          onLayout={(e) => setViewH(e.nativeEvent.layout.height)}
          onContentSizeChange={(_w, h) => setContentH(h)}
          onScroll={(e) => {
            const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
            offsetRef.current = contentOffset.y;
            if (contentOffset.y + layoutMeasurement.height >= contentSize.height - 8) setAtEnd(true);
          }}
        >
          <CardTextPress onPress={canAdvance ? onTap : pageDown}>
            {children}
          </CardTextPress>
        </ScrollView>
        {overflow && !atEnd ? (
          <View pointerEvents="none" style={styles.moreFade} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <LinearGradient colors={['rgba(27,27,27,0)', '#1b1b1b']} style={StyleSheet.absoluteFill} />
            <Text style={styles.moreText}>more ↓</Text>
          </View>
        ) : null}
      </View>
      {/* Always keep the hint's space: hiding it on overflow grew the scroller,
          the text then fit, the hint came back — a flicker loop (QA). */}
      {hint}
    </>
  );
}

function CardTextPress({ onPress, children }: { onPress?: () => void; children: ReactNode }) {
  return (
    <Pressable onPress={onPress} style={{ flexGrow: 1 }} accessible={false}>
      {children}
    </Pressable>
  );
}

function LinkedTermOverlay({
  item,
  topInset,
  onClose,
}: {
  item: GlossaryItem;
  topInset: number;
  onClose: () => void;
}) {
  // Resolve the TOPIC(s) this external term belongs to (owner 2026-08-06).
  const [topics, setTopics] = useState<string[]>([]);
  useEffect(() => {
    let alive = true;
    setTopics([]);
    void fetchTermTopicNames(item.id).then((names) => {
      if (alive) setTopics(names);
    });
    return () => {
      alive = false;
    };
  }, [item.id]);
  return (
    <View style={[styles.linkedRoot, { paddingTop: topInset }]}>
      <Pressable
        onPress={onClose}
        hitSlop={16}
        style={[styles.fsClose, { top: topInset + 6 }]}
        accessibilityRole="button"
        accessibilityLabel="Close term definition"
      >
        <Text style={styles.fsCloseText}>✕</Text>
      </Pressable>
      <ScrollView contentContainerStyle={styles.fsScroll} showsVerticalScrollIndicator={false}>
        {isHazardTerm(item.term) ? (
          <View style={{ marginBottom: 16, alignSelf: 'stretch' }}>
            <CautionBadge />
          </View>
        ) : null}
        <Text style={styles.fsTermSmall}>{item.term}</Text>
        {formatAlsoCalled(item.also_called) ? (
          <Text style={styles.fsAlsoCalled}>{formatAlsoCalled(item.also_called)}</Text>
        ) : null}
        {topics.length ? (
          <>
            <Text style={styles.linkedEyebrow}>{topics.length > 1 ? 'TOPICS' : 'TOPIC'}</Text>
            <Text style={styles.fsDef}>{topics.join(' · ')}</Text>
          </>
        ) : null}
        <Text style={styles.linkedEyebrow}>DEFINITION</Text>
        <Text style={styles.fsDef}>{item.definition}</Text>
        {item.plain_english ? (
          <>
            <Text style={styles.linkedEyebrow}>PLAIN ENGLISH</Text>
            <Text style={styles.fsDef}>{item.plain_english}</Text>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  // Full-screen distraction-free mode.
  fsRoot: { flex: 1, backgroundColor: '#0a0a0b' },
  fsClose: { position: 'absolute', right: 16, zIndex: 2, padding: 8 },
  fsCloseText: { fontFamily: fonts.oswaldSemiBold, fontSize: 24, color: '#c8c8c8' },
  fsBody: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  // A ScrollView needs a BOUNDED height to scroll — stretch it to fill fsBody
  // (fix 2026-07-18: long study-view content ran off-screen with no scroll).
  fsScrollView: { flex: 1, alignSelf: 'stretch', width: '100%' },
  fsScroll: { flexGrow: 1, justifyContent: 'center', paddingVertical: 48, alignItems: 'center' },
  // Study Sheet (review mode): term + every chosen section, top-aligned scroll.
  fsSheetScroll: { paddingVertical: 44, paddingBottom: 72, alignItems: 'center', gap: 18 },
  fsSheetImage: { width: '86%', height: 180, borderRadius: 12, marginBottom: 2 },
  fsSheetSection: { alignSelf: 'stretch', gap: 6 },
  // Full-screen icon button in the filter row.
  fsBtn: {
    width: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    backgroundColor: '#141414',
  },
  fsBtnIcon: { fontSize: 18, color: '#7fbfff' },
  // Reveal SOLO eye button (user request 2026-07-18) — neutral when OFF, lit
  // red only when engaged, like an audio solo lighting up.
  soloBtn: {
    width: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#3a3a3a',
    backgroundColor: '#161616',
  },
  soloBtnOn: { borderColor: '#ff6a5e', backgroundColor: '#2a1210' },
  // The card wears a red frame while the reveal solo is engaged.
  cardSolo: { borderColor: 'rgba(255,106,94,.75)' },
  // First-run guide overlay.
  // A top-of-screen notification (owner 2026-11-22: "do a top of the screen notification of known").
  shakeNoteWrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center', zIndex: 50, elevation: 50 },
  shakeNote: { paddingHorizontal: 22, paddingVertical: 12, borderRadius: 12, borderWidth: 1.5 },
  shakeNoteKnown: { backgroundColor: 'rgba(10,40,18,0.94)', borderColor: colors.green },
  shakeNoteOther: { backgroundColor: 'rgba(20,20,22,0.94)', borderColor: colors.amber },
  shakeNoteText: { fontFamily: fonts.oswaldSemiBold, fontSize: 18, letterSpacing: 1.5, color: colors.amber },
  shakeNoteTextKnown: { color: colors.green },
  fsGuideBackdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.72)', alignItems: 'center', justifyContent: 'center', padding: 28 },
  fsGuideCard: { backgroundColor: '#16171a', borderRadius: 14, borderWidth: 1, borderColor: '#2c2d31', padding: 22, gap: 8, width: '100%', maxWidth: 340 },
  fsGuideTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 2, color: colors.amber, marginBottom: 4 },
  fsGuideLine: { fontFamily: fonts.barlowRegular, fontSize: 15, lineHeight: 22, color: colors.textSecondary },
  fsGuideBtn: { marginTop: 12, backgroundColor: '#1d1607', borderWidth: 1, borderColor: 'rgba(255,180,0,.5)', borderRadius: 8, paddingVertical: 11, alignItems: 'center' },
  fsGuideBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.4, color: colors.amber },
  // Term-list overlay (long-press a filter chip).
  tlBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  // maxHeight keeps long lists on-screen; the ScrollView inside owns the drag.
  tlCard: { width: '100%', maxWidth: 400, maxHeight: '78%', backgroundColor: '#161719', borderRadius: 14, borderWidth: 1, borderColor: '#2c2d31', padding: 18 },
  tlTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.4, color: colors.amber, marginBottom: 10 },
  tlItem: { fontFamily: fonts.barlowRegular, fontSize: 15, lineHeight: 26, color: colors.textSecondary },
  // Tappable term in a list popup (user request 2026-07-18).
  tlItemLink: { color: '#7fbfff' },
  // Term-list row: name + the ⚑ ♥ ★ ✓ ✗ select icons (Booth 2026-07-18).
  tlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#202022',
    paddingVertical: 2,
  },
  tlEmpty: { fontFamily: fonts.barlowItalic, fontSize: 14, color: colors.textMuted },
  tlClose: { marginTop: 12, alignItems: 'center', paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#3a3a3a' },
  tlCloseText: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.4, color: colors.textSubAlt },
  // "Don't see a term?" over the ALL list (owner 2026-10-26) — the list's own
  // card grammar, one step forward.
  scopeScrim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  scopeCard: { width: '100%', maxWidth: 400, maxHeight: '82%', backgroundColor: '#1a1b1e', borderRadius: 14, borderWidth: 1, borderColor: `${colors.amber}88`, padding: 20, gap: 12 },
  scopeTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 20, letterSpacing: 0.4, color: colors.textPrimary },
  scopeBody: { fontFamily: fonts.barlowRegular, fontSize: 15, lineHeight: 23, color: colors.textSecondary },
  scopeOk: { alignSelf: 'stretch', alignItems: 'center', paddingVertical: 12, borderRadius: 8, backgroundColor: colors.amber },
  scopeOkText: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, letterSpacing: 1.6, color: '#111' },
  fsTerm: { fontFamily: fonts.oswaldMedium, fontSize: 36, letterSpacing: 0.5, color: colors.textPrimary, textAlign: 'center' },
  fsTermSmall: { fontFamily: fonts.oswaldMedium, fontSize: 25, color: colors.amber, textAlign: 'center', marginBottom: 16 },
  // "Also called: …" under the full-screen term (2026-10-29).
  alsoChip: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.steelBorder,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 4,
    marginBottom: 6,
  },
  alsoChipBig: { alignSelf: 'center', marginTop: -10, marginBottom: 16 },
  alsoChipText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.2, color: colors.textSub },
  fsAlsoCalled: { fontFamily: fonts.barlowItalic, fontSize: 16, lineHeight: 22, color: colors.textSub, textAlign: 'center', marginTop: -10, marginBottom: 16 },
  fsEyebrow: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 12,
    letterSpacing: 1.8,
    color: colors.amberLabel,
    textAlign: 'center',
    marginBottom: 6,
  },
  fsEyebrowCount: { fontFamily: fonts.oswaldMedium, fontSize: 11, letterSpacing: 1, color: colors.textMuted },
  fsSectionInd: { alignItems: 'center', marginBottom: 14 },
  fsDots: { flexDirection: 'row', gap: 6, marginBottom: 6 },
  fsDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.22)' },
  fsDotOn: { backgroundColor: colors.amber, width: 16 },
  fsSwipeHint: { fontFamily: fonts.oswaldMedium, fontSize: 11, color: colors.textMuted, textAlign: 'center' },
  // alignSelf 'stretch' (tester report 2026-09-25, "Impairment" linked card:
  // "…prohibited on safety-sensi" — the rest missing on iPhone). Inside the
  // alignItems:'center' scroll the Text was shrink-wrapped to its measured
  // width; iOS measured a hair narrower than it drew, so the last line lost
  // its tail. Full width + textAlign center reads the same and cannot clip.
  fsDef: { fontFamily: fonts.barlowMedium, fontSize: 22, lineHeight: 34, color: colors.textSecondary, textAlign: 'center', alignSelf: 'stretch' },
  center: { flex: 1, backgroundColor: colors.screenBg, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  errorText: { fontFamily: fonts.barlowRegular, fontSize: 14, color: colors.textSub, textAlign: 'center' },
  // Tablet (owner 2026-09-29): the study surface - card, answers and its
  // buttons - sits in the centred card column instead of a 992 pt card with
  // 380 pt buttons. No-op on a phone.
  body: { flex: 1, padding: 16, gap: 12, ...cardColumn },

  ledRow: { flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'stretch' },
  ledPct: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, color: colors.amber, minWidth: 44, textAlign: 'right' },

  // One line each at normal text size (chips 9 px sides, gap 5); `wrap` stays
  // as the fallback so large system text wraps instead of pushing the timer
  // off-screen (QA 2026-09-26).
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },

  cardZone: { flex: 1 },
  card: {
    flex: 1,
    backgroundColor: '#1b1b1b',
    borderWidth: 1,
    borderColor: colors.deepBorder,
    borderRadius: 10,
    // A bit more inset so the term title/text clear all four corner icons, with
    // extra headroom up top before the term title (user request 2026-07-24).
    padding: 24,
    paddingTop: 32,
    gap: 12,
    // Last guard (build 36, large text): nothing on the card is ever drawn
    // outside it — over the filter chips or behind ‹ PREV / NEXT ›.
    overflow: 'hidden',
  },
  // Card flag star (Booth 2026-07-18) — mirrors the Glossary's star.
  cardFlag: { position: 'absolute', top: 8, right: 10, zIndex: 2 },
  // Top-left corner, tops aligned with the bookmark/custom icons on the right
  // (user request 2026-07-24) — pulled up and out so it clears the term title.
  cardFsBtn: { position: 'absolute', top: 6, left: 8, zIndex: 3 },
  // ★ custom-list toggle, sitting just left of the bookmark (user request 2026-07-23).
  cardStar: { position: 'absolute', top: 6, right: 40, zIndex: 2 },  cardStarText: { fontSize: 21, lineHeight: 23, color: colors.textMuted },
  // Glossary-links toggle, one slot left of the custom-list icon (owner 2026-08-13).
  cardLink: { position: 'absolute', top: 7, right: 70, zIndex: 2 },
  // Subtle bottom-right "Report Error" text button (owner 2026-08-13).
  cardReport: { position: 'absolute', bottom: 6, right: 10, zIndex: 2, paddingVertical: 2, paddingHorizontal: 2 },
  cardResearch: { position: 'absolute', bottom: 6, left: 10, zIndex: 2, paddingVertical: 2, paddingHorizontal: 2 },
  cardReportText: {
    fontFamily: fonts.oswaldMedium,
    fontSize: 10,
    letterSpacing: 0.3,
    color: 'rgba(255,255,255,0.28)',
  },
  cardStarOn: { color: colors.amber },
  cardFlagStar: { fontSize: 20, color: colors.textMuted },
  cardFlagStarOn: {
    color: colors.amber,
    textShadowColor: 'rgba(255,180,0,.5)',
    textShadowRadius: 7,
    textShadowOffset: { width: 0, height: 0 },
  },
  pilotDot: {
    position: 'absolute',
    top: 7,
    left: 7,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#4a4a4a',
    borderWidth: 1,
    borderColor: '#222222',
  },
  // Image + title render as one centered group (Booth 2026-07-16).
  termWrap: { flex: 1, minHeight: 0, alignSelf: 'stretch', justifyContent: 'center', alignItems: 'center', gap: 16 },
  termImage: { width: '88%', height: 190, borderRadius: 12 },
  // Larger body copy for the available card real estate (Booth 2026-07-08).
  // Sizes chosen so typical single audio terms still fit one line (no
  // mid-word breaks); multi-word terms wrap at spaces.
  term: { textAlign: 'center', fontFamily: fonts.oswaldMedium, fontSize: 29, letterSpacing: 0.7, color: colors.textPrimary },
  levelTerm: {
    fontFamily: fonts.oswaldMedium,
    fontSize: 21,
    letterSpacing: 0.6,
    color: colors.amber,
    textShadowColor: 'rgba(255,180,0,.35)',
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 0 },
  },
  levelEyebrow: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.8, color: colors.amberLabel },
  // "Also called: …" (2026-10-29) — a quiet secondary line, the hint's size.
  alsoCalled: { fontFamily: fonts.barlowItalic, fontSize: 14, lineHeight: 20, color: colors.textSub, marginTop: 4, marginBottom: 6 },
  // The red eye's own label (owner 2026-10-26): the eye's red, so the two read
  // as one control.
  fullViewTag: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: '#ff5b52', marginBottom: 6 },
  // flexGrow: short text still fills the scroller, so a tap below it is the
  // text's own press (see CardTextPress).
  // 22 px bottom: the last line clears the absolute "Suggest a correction"
  // link in the card's corner (tester, build 30: text covered at the bottom).
  levelScrollContent: { flexGrow: 1, paddingBottom: 22 },
  levelBody: { fontFamily: fonts.barlowRegular, fontSize: 21, lineHeight: 33, color: colors.textSecondary },
  // In-definition glossary term link (Booth 2026-07-18) — glossary blue,
  // underlined, tappable → LinkedTermOverlay.
  termLink: { color: '#7fbfff', textDecorationLine: 'underline' },
  // Right half of a split dual-role word (owner 2026-08-10) — calculator purple.
  // Linked-term full-screen viewer (absolute overlay, not a Modal, so it can
  // cover the full-screen study modal too).
  linkedRoot: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
    backgroundColor: '#0a0a0b',
    paddingHorizontal: 28,
  },
  linkedEyebrow: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 12,
    letterSpacing: 1.8,
    color: colors.amberLabel,
    textAlign: 'center',
    marginTop: 18,
    marginBottom: 8,
  },
  moreFade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 34, alignItems: 'center', justifyContent: 'flex-end' },
  moreText: { fontFamily: fonts.oswaldMedium, fontSize: 11, letterSpacing: 0.8, color: '#9aa0a8', paddingBottom: 2 },
  hint: { textAlign: 'center', fontFamily: fonts.barlowCondensedRegular, fontSize: 14, color: '#8a8a8a' },

  footer: { gap: 10 },
  counter: { fontFamily: fonts.mono, fontSize: 12, color: colors.textSubAlt, minWidth: 56, textAlign: 'right' },
  buttonRow: { flexDirection: 'row', gap: 10, marginBottom: 8 },

  // FILTERS popup (Booth 2026-07-09d).
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.74)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#151515',
    borderWidth: 1,
    borderColor: colors.deepBorder,
    borderRadius: 12,
    padding: 20,
  },
  modalTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 15, letterSpacing: 1.6, color: '#7fbfff' },
  modalSub: { fontFamily: fonts.barlowRegular, fontSize: 13, color: colors.textSub, marginTop: 4, marginBottom: 6 },
  optRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#4a4a4a',
    backgroundColor: '#0e0e0e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: { borderColor: 'rgba(47,155,255,.9)', backgroundColor: 'rgba(47,155,255,.18)' },
  checkMark: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, color: '#7fbfff' },
  optLabel: { fontFamily: fonts.barlowRegular, fontSize: 16, color: colors.textSecondary },
  optLabelStrong: { fontFamily: fonts.oswaldSemiBold, letterSpacing: 0.5, color: colors.textPrimary },
  optDivider: { height: 1, backgroundColor: '#2a2a2a', marginVertical: 4 },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  // "Open Study Sheet" button in the FILTERS popup (user request 2026-07-18).
  sheetBtn: {
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'rgba(47,155,255,.6)',
    backgroundColor: '#0e2033',
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 3,
    marginTop: 4,
  },
  sheetBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, letterSpacing: 1, color: '#7fbfff' },
  sheetBtnSub: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
});
