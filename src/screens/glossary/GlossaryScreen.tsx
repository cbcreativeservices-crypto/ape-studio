/**
 * S17 — Glossary (visuals from 19-s17-glossary.dc.html) + Booth change order
 * 2026-07-07:
 *  - ALL = every term in the corpus (fetched in 1000-row pages past the
 *    PostgREST cap), not just enrolled topics.
 *  - TOPIC filter narrows in place via a topic-chip picker, showing only that
 *    topic's terms. The list is the LIVE v3 curriculum only (owner
 *    2026-08-06) — not a fixed topic count.
 *  - The chip row is ALL · Topic · Bookmarks · Custom · Recent (see `Filter`).
 *  - Reachable with no context (Glossary card on Home); Dashboard entry
 *    preselects its topic.
 * Search by term · empty: "No results for [filter]" · bottom nav visible.
 */
import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { Animated, AppState, BackHandler, FlatList, ImageBackground, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextStyle } from 'react-native';
import { ALL_ORIENTATIONS } from '../../components/modalOrientations';
/**
 * ⛔ DimModal, NOT react-native's Modal (bug hunt 2026-09-30, pass 2). The
 * media viewer, the held-chip list and the bookmark popup were raw Modals with
 * a hand-mounted LowLightDim: the wash was there, but none of them was a
 * HOST. So the notice the bookmark popup raises as it closes ("Removed from
 * list"), or any confirm asked for while one was open, presented a second root
 * Modal over one iOS was still showing or dismissing — refused, nothing
 * appeared, and the app's dialog queue stuck behind it. DimModal carries the
 * wash itself, so the hand-mounted ones are gone.
 */
import { Modal } from '../../components/DimModal';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { armSaveFailureReport } from '../../features/storage/saveFailureNotice';
import { registerLocalStoreReset } from '../../features/storage/localStoreRegistry';
import { LinearGradient } from 'expo-linear-gradient';
// Term illustrations are remote (Supabase storage): expo-image keeps them in a
// memory + disk cache, so re-expanding a term or opening its viewer does not
// download the picture again (perf hunt 2026-10-03).
import { Image as ExpoImage } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { NavIcon, StudyGlyph } from '../../components/nav/NavIcon';
import { useHideCircleMenu } from '../../components/nav/CircleMenu';
import { PlaceArt } from '../../components/nav/CircleMenuPanel';
import { MENU_BUTTON, MENU_BUTTON_LIFT, menuClearance } from '../../components/nav/circleMenuPlaces';
import { AZIndex, azLetterOf } from '../../features/glossary/AZIndex';
import { DeckIcon } from '../../components/DeckIcon';
import { CoachMark } from '../../components/CoachMark';
import { ShareIcon } from '../../components/ShareIcon';
import { LinksToggleLabel } from './LinksToggleLabel';
import { useGlossaryLinksPref } from '../../features/glossary/linksPref';
import { countSearchableNames } from '../../features/glossary/searchableNames';
import { ShareTermSheet, type NamedTerm, type ShareTermPayload } from '../../components/ShareTermSheet';
import type { GlossaryShareTerm } from '../../features/glossary/glossaryShare';
import { BookmarkIcon, HoldHintPressable, TermSelectIcons } from '../../features/flags/TermSelectIcons';
import { SpeakButton, stopAllSpeech } from '../../components/SpeakButton';
import { StudioButton } from '../../components/StudioButton';
import { useEntitlement } from '../../features/commercial/EntitlementProvider';
import { useMemberGate, useUpsellAllowed } from '../../features/commercial/useTier';
import { MEMBERSHIP_NOT_CONFIRMED } from '../../features/commercial/tier';
import { HelpDot, useScreenHelp } from '../../features/help/ScreenHelpSheet';
import {
  getBookmarks,
  listBookmarkContexts,
  toggleBookmark,
  toggleTermList,
  useBookmarks,
  useBookmarksUnreadable,
  useTermList,
  useTermListUnreadable,
} from '../../features/flags/flaggedStore';
import { IntroSheet, useScreenIntro } from '../../features/intro/ScreenIntroOverlay';
import { useGlossaryUseReached } from '../../features/intro/glossaryUseTimer';
import { PrePaywallPrompt } from '../../components/PrePaywallPrompt';
import { COPY } from '../../lib/copy';
import { useCoachMark } from '../../lib/coachMark';
import { sendFeedback } from '../../lib/feedback';
import { afterDialogCloses, confirmDialog, notify, useModalHandoff } from '../../lib/confirm';
import {
  CORPUS_CONTENT_REV,
  corpusRevKey,
  corpusShownKey,
  fetchCorpusTerms,
  fetchDefinitionsFor,
  readShownTotal,
  yieldToUi,
} from '../../features/glossary/corpusFetch';
import {
  aliasMatchLabel,
  formatAlsoCalled,
  indexAliases,
  lookupPhrase,
  lowerNames,
  matchTermOrAlias,
  normPhrase,
  resolveLinkName,
  stripTag,
} from '../../features/glossary/alsoCalled';
import { cancelGlossaryPrefetch } from '../../features/glossary/offlinePrefetch';
import {
  OFFLINE_AVAILABLE,
  alignDefinitionTier,
  corpusStats,
  getMeta as getStoredMeta,
  idsMissingDefinitions,
  loadDefinitions as loadStoredDefinitions,
  loadTerms as loadStoredTerms,
  saveDefinitions as saveStoredDefinitions,
  saveTerms as saveStoredTerms,
  setMeta as setStoredMeta,
} from '../../features/glossary/offlineCorpus';
import {
  GLOSSARY_WARN_AT_USED,
  GLOSSARY_WEEK_MS,
  consumeGlossary,
  getGlossaryStatus,
  type CapMode,
} from '../../features/glossary/glossaryCap';
import { collapsedDefinitionLines, glossaryCoachText } from '../../features/glossary/collapsedLines';
import { recordRecentTerm, useRecentTerms, useRecentTermsUnreadable } from '../../features/glossary/recentTerms';
import { useDecorativeMotion } from '../../features/settings/decorativeMotion';
import { AckFlash, useAckTint } from '../../components/AckFlash';
import { GlossaryLockView } from '../../features/glossary/GlossaryLockView';
import { GlossaryDeviceKeyView } from '../../features/glossary/GlossaryDeviceKeyView';
import {
  deviceKeyState,
  mintDeviceKey,
  readConsent,
  writeConsent,
  type ConsentRecord,
} from '../../features/glossary/deviceKey';
import {
  corpusTable,
  probeGateway,
  readDefinitionOnce,
  resetGatewayProbe,
  SESSION_FALLBACK_CHARGED,
  sessionChargeUnanswered,
  sessionDefinition,
  type GatewayProbe,
} from '../../features/glossary/glossaryGateway';
import {
  CROSS_LINK_CANCEL,
  CROSS_LINK_OPEN,
  crossLinkBody,
  crossLinkPlan,
  crossLinkTitle,
  lookupsLeft,
} from '../../features/glossary/crossLinkCharge';
import { useInFlightLatch } from '../../lib/latch';
import { isHazardTerm } from '../../lib/hazard';
import { CautionBadge } from '../../components/CautionBadge';
import { supabase } from '../../lib/supabase';
import { ExitFullscreenIcon, FullscreenIcon } from '../../components/FullscreenIcon';
import { CUSTOM_CYAN } from '../enrollment/EnrollmentSelection';
import { safeSessionResult } from '../../lib/getSessionSafe';
import { softDeadline } from '../../lib/boundedCall';
import { V3_CURRICULUM_VERSION_ID } from '../../data/v3Curriculum';
import { isCalcBackedTerm, calcLinkForTerm } from '../lab/calc/calcGlossaryLinks';
import { SUPABASE_URL } from '../../lib/env';
import { colors, fonts, STUDY_COLOR } from '../../theme/tokens';
import {
  getLearningProfile,
  ACTION_LABELS,
  type GlossaryAction,
} from '../../features/glossary/learningProfiles';
import { getLabLesson } from '../../features/lab/guidedLessons';
import { glossaryLabMistakes, glossaryLabMistakesClosing } from '../../features/lab/guidedLessons/glossaryHiddenLabMistakes';
import type { StudyStackParamList } from '../../navigation/types';
import { readingColumn, cardColumn } from '../../theme/readingColumn';
import { safeGoBack } from '../../lib/safeGoBack';
import { relatedTermList, relatedTermsText } from '../../features/study/flashcardGestures';
import { ResearchMoreLink } from '../../features/research/ResearchMoreLink';

/** The STUDY tab's headphones (same bundled art as the nav bar). */

const BG_GLOSSARY = require('../../../assets/lab-backgrounds/glossary.webp');

// Search-field dictation button. Loaded via a GUARDED require so a dev client
// that predates the expo-speech-recognition native module shows no mic instead
// of crashing (that module throws at import when the native side is absent —
// see GlossaryDictation.tsx). Resolves to the real button once a build bundles it.
let GlossaryDictation: ComponentType<{ onText: (t: string) => void }> | null = null;
try {
  GlossaryDictation = require('./GlossaryDictation').GlossaryDictation;
} catch {
  GlossaryDictation = null;
}

/** Small framed-image glyph — marks a term that has a media element. */
function MediaGlyph({ color = '#7fbfff', size = 17 }: { color?: string; size?: number }) {
  return (
    <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={size} height={size} viewBox="0 0 20 20">
      <Rect x={2.5} y={3.5} width={15} height={13} rx={2} fill="none" stroke={color} strokeWidth={1.6} />
      <Circle cx={7} cy={8} r={1.6} fill={color} />
      <Path d="M4 15 L8.5 10.5 L11.5 13.5 L14 11 L17 14" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

// ── Session cache (owner 2026-08-10, glossary speed #1) ──────────────────────
// The heavy glossary reads — the ~22.7k-row corpus and the media/formula maps —
// downloaded on EVERY Glossary focus. They now download ONCE per app session:
// each loader memoizes its in-flight/settled Promise at module scope, so a
// second visit (or a concurrent caller) reuses the same result instead of
// re-paging Supabase. The cache lives for the app process only — a relaunch
// re-fetches, and the fuller persistent-cache/delta-sync work is deferred to
// launch prep (#2/#3). A failed load is NOT cached, so it can retry next focus.
let ENTRIES_CACHE: Promise<Entry[]> | null = null;
// WHICH relation the cached corpus came from. Minting a device key can change
// the answer mid-session (the browse view is granted to `authenticated` only),
// and serving a member 120-character teasers out of a stale cache would look
// like the definitions had been truncated. See loadAllEntries.
let ENTRIES_TABLE: 'glossary' | 'glossary_browse_v' | null = null;
// WHOSE definitions have been merged into the cached entries (bug hunt
// 2026-09-30). The table no longer tells a member from a free reader — both
// page `glossary_browse_v`, which masks definitions to a teaser for one of
// them — so the cache outlives an account switch holding the last reader's
// text. See the defTier effect in the screen.
let ENTRIES_DEF_TIER: 'member' | 'free' | null = null;
// …and WHO read them (bug hunt 2026-09-30, pass 3). The tier alone does not
// tell two free readers apart: free reader A's paid lookups put the gateway's
// FULL text on the cached entries, and a different free reader (or a guest)
// on the same phone then heard it read aloud from the collapsed row's speaker
// for nothing — the tier never moved, so nothing was blanked. undefined =
// not yet known.
let ENTRIES_UID: string | null | undefined = undefined;

/** How long a key may stay undecided before the screen admits it is stuck. */
const KEY_WAIT_MS = 9000;

/**
 * True when the device key has sat undecided long enough that the screen
 * should stop showing a spinner. See the note at the call site.
 *
 * 'ask' and 'declined' are NOT stuck — they are answers, and each has its own
 * view. Only the states that show nothing can strand the user.
 */
function useKeyTimeout(keyState: string): boolean {
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    if (keyState === 'ready' || keyState === 'ask' || keyState === 'declined') {
      setStuck(false);
      return;
    }
    const t = setTimeout(() => setStuck(true), KEY_WAIT_MS);
    return () => clearTimeout(t);
  }, [keyState]);
  return stuck;
}
let MEDIA_CACHE: Promise<Record<string, string>> | null = null;
let FORMULA_CACHE: Promise<Record<string, { symbolic: string; words: string | null }>> | null = null;

/**
 * MEMORY RELEASE VALVE (2026-09-05). The three caches above hold the whole
 * 26,847-row corpus plus its derived indexes for the entire process once the
 * Glossary has been opened even briefly, and nothing ever dropped them. That is
 * multi-MB of resident JS heap on a screen the user may have left an hour ago,
 * which is exactly what gets an app OOM-killed on a 2–3 GB device — and a kill
 * counts against the user-perceived crash rate that Play uses for visibility.
 *
 * Freeing on a SUSTAINED background only: a quick app switch (checking a
 * message, answering a call) must not cost the user a corpus reload, so the
 * timer has to elapse first. Coming back to the foreground cancels it. The
 * loaders already handle a cold start with their own progress UI, and a failed
 * load is not cached, so re-entry after a release is the normal cold path.
 *
 * ⛔ 60 SECONDS BROKE THE EXACT CASE THE PARAGRAPH ABOVE PROMISES (owner
 * 2026-09-22: "my iphone froze the app when i received and viewed a sms
 * message - when i returned the app was frozen").
 *
 * Reading and replying to a text takes longer than a minute, so the window
 * named as safe — "checking a message" — was the window that dropped the
 * corpus. Coming back re-paged 26,975 rows over 27 sequential requests while
 * the glossary sat on screen fully drawn and unresponsive, which is what a
 * frozen app looks like from the outside. Sentry APE-STUDIO-F recorded it as
 * "App hanging for at least 2000 ms" with the paging calls as the last
 * breadcrumbs.
 *
 * Five minutes covers reading a message or taking a call and still frees the
 * corpus for someone who has genuinely moved on. It barely weakens the OOM
 * protection this valve exists for: an app idle in the background for five
 * minutes is one iOS is usually about to reclaim anyway, and the release only
 * ever mattered for a much longer absence.
 *
 * The window is not the whole fix. A reload must not freeze the app EITHER —
 * see `yieldToUi` in the loaders and the `setLoading(true)` on re-entry.
 */
const CACHE_RELEASE_MS = 300000;

/**
 * Has the corpus been dropped (or never loaded)?
 *
 * The focus effect asks this so that a reload SHOWS ITSELF. Without it the
 * screen kept the previous list on screen and simply stopped responding —
 * indistinguishable from a crash, and the reason the report above says
 * "frozen" rather than "slow".
 */
function corpusNeedsLoad(table: 'glossary' | 'glossary_browse_v'): boolean {
  // `table` matters: loadAllEntries drops the cache itself when the table
  // changes (a guest signing in swaps teasers for full definitions), and that
  // re-page is just as long as the one after a release.
  return ENTRIES_CACHE === null || ENTRIES_TABLE !== table;
}

let releaseTimer: ReturnType<typeof setTimeout> | null = null;
AppState.addEventListener('change', (st) => {
  if (releaseTimer) {
    clearTimeout(releaseTimer);
    releaseTimer = null;
  }
  if (st !== 'background') return;
  releaseTimer = setTimeout(() => {
    releaseTimer = null;
    ENTRIES_CACHE = null;
    MEDIA_CACHE = null;
    FORMULA_CACHE = null;
  }, CACHE_RELEASE_MS);
});

/**
 * ⛔ THE CACHED CORPUS CARRIES THE LAST READER'S PAID TEXT — DROP IT AT THE
 * ACCOUNT WIPE (hunt 12, 2026-10-04; K5). A metered read patches the full
 * definition onto the cached entry object (see defRev), and the only thing that
 * blanked it for the next person was the screen comparing its reader with
 * ENTRIES_UID. Since hunt 11 a session read that STALLED or could not refresh
 * leaves the reader unknown — right for the same person, but a different
 * reader whose first read is unknown then kept the last reader's full text:
 * shown in the collapsed rows and read aloud by their speakers, for nothing.
 * The wipe runs on every account change; a corpus dropped here reloads from
 * the device copy (terms only, definitions blank). A Glossary still mounted
 * keeps its own list, and its reader-change effect blanks that one.
 */
registerLocalStoreReset(() => {
  ENTRIES_CACHE = null;
});

/** The allowance heads-up (Option A, owner 2026-09-10): at 7 used → 7 left, and
 *  a closing note on the last one. Module scope because BOTH meters — the
 *  device-local one and the server gateway — have to say the same thing. */
function warnUsage(used: number, limit: number): void {
  if (used === GLOSSARY_WARN_AT_USED && used < limit) {
    notify(
      'Heads up — weekly glossary limit',
      `That’s ${used} of ${limit} free definitions this week, with ${limit - used} left for the rest of your week. Academy membership makes the glossary unlimited.`,
    );
  } else if (used >= limit) {
    notify(
      'Weekly glossary limit',
      `That was your last free definition this week (${limit} of ${limit}). Your free definitions reset one week after your first one. Academy membership makes the glossary unlimited.`,
    );
  }
}

/**
 * One term's detail body from `glossary_study_v` (see fetchDetails for why that
 * relation), or null when it is absent, failed, or STALLED. Bounded (full-app
 * run 2, 2026-10-01): a tap is waiting on it, and a request that never answers
 * must still end in the "tap to retry" state rather than "Loading…" forever.
 */
const DETAIL_DEADLINE_MS = 10000;
/** The topic-list read the corpus load waits behind (one small query). */
const TOPICS_DEADLINE_MS = 10000;
async function readStudyDetail(id: string): Promise<Record<string, unknown> | null> {
  const { data } = await softDeadline<{ data: Record<string, unknown> | null }>(
    // `async () =>`: the Supabase builder is a thenable, not a Promise.
    async () => ({
      data: (
        await supabase
          .from('glossary_study_v')
          .select(
            'plain_english, purpose_function, practical_application, scenario_contexts, related_terms, category, common_mistakes',
          )
          .eq('glossary_id', id)
          .limit(1)
          .maybeSingle()
      ).data as Record<string, unknown> | null,
    }),
    { data: null },
    'glossary_study_v detail',
    DETAIL_DEADLINE_MS,
  );
  return data;
}

/** Memoize a loader's Promise for the session; drop the cache if it rejects. */
function sessionCache<T>(slot: () => Promise<T> | null, set: (p: Promise<T> | null) => void, run: () => Promise<T>): Promise<T> {
  const existing = slot();
  if (existing) return existing;
  const p = run().catch((e) => {
    set(null); // don't cache a failure — allow a retry on the next focus
    throw e;
  });
  set(p);
  return p;
}

/** Session-cached corpus load (all tiers), paged past the 1000-row PostgREST cap.
 *
 *  `table` is `glossary_browse_v` once the server gateway is deployed — the same
 *  columns, with the definition masked to a teaser for anyone who is not a
 *  member — and plain `glossary` until then. Changing table invalidates the
 *  cache: a member who just signed in must not keep reading a guest's teasers. */
function loadAllEntries(table: 'glossary' | 'glossary_browse_v'): Promise<Entry[]> {
  if (ENTRIES_TABLE !== table) {
    ENTRIES_CACHE = null;
    ENTRIES_TABLE = table;
  }
  return sessionCache(
    () => ENTRIES_CACHE,
    (p) => (ENTRIES_CACHE = p),
    async () => {
      /**
       * ⛔ TERMS ONLY. DEFINITIONS ARE FETCHED FOR WHAT IS ON SCREEN.
       *
       * Owner 2026-09-22, after Discovery B/C took the corpus from 26,975 to
       * 31,858 terms: "opening the glossary seems to brick the app" — the list
       * drew and then nothing responded.
       *
       * Measured against production: of the ~5.4 MB this select used to pull,
       * `definition` is 3.8 MB of it, and `plain_english` is NULL for all
       * 31,858 rows — it was being requested for every one and never held a
       * value. Building 31,858 objects carrying all of that is what blocked the
       * JS thread; yielding between pages (below) let the UI breathe DURING the
       * load but could not make the load smaller.
       *
       * id + term + achievement_id is ~1.5 MB. Search only ever reads `term`
       * (see searchRank), so nothing about finding a term depends on this, and
       * definitions arrive through `ensureDefinitions` for the rows actually
       * displayed — reusing the same in-place merge + `defRev` repaint that
       * `openViaGateway` already uses for the metered read.
       *
       * ⛔ Do NOT add `definition` back to this select to "simplify" it. The
       * corpus will keep growing; this is the fix that survives that.
       */
      /**
       * ⛔ THE DEVICE COPY COMES FIRST (owner 2026-09-22: "the glossary needs to
       * work offline after being loaded. a user lets say who works on a cruise
       * will not be able to load it every time").
       *
       * Before this there was no persistence of ANY kind — the corpus lived in
       * a module variable, so every cold start re-downloaded all 31,858 terms
       * and a reader with no signal had no glossary at all.
       */
      const stored = await loadStoredTerms(table).catch(() => [] as typeof EMPTY_TERMS);
      if (stored.length) {
        // Revalidate WITHOUT blocking the reader: the device copy opens at once.
        // (2026-11-27, owner: the header must not stay behind Explore) When a
        // changed corpus has been downloaded AND saved, the open Glossary switches
        // to it straight away — header and search together — instead of waiting
        // for the next cold start (see adoptFreshCorpus).
        void revalidateCorpus(table, stored.length);
        return stored.map(corpusRowToEntry);
      }

      const [terms, shown] = await Promise.all([fetchCorpusTerms(table), readShownTotal()]);
      // Best-effort: a failed write costs a re-download next launch, nothing more.
      // The fresh copy is current by definition, so it carries today's version
      // mark and the shown total it was downloaded for (else every new install
      // would re-download once more, D88).
      void saveStoredTerms(table, terms)
        .then(() => setStoredMeta(corpusRevKey(table), CORPUS_CONTENT_REV))
        .then(() => (shown != null ? setStoredMeta(corpusShownKey(table), String(shown)) : undefined))
        .catch(() => {});
      return terms.map(corpusRowToEntry);
    },
  );
}

/** One stored or downloaded corpus row as a list entry (definitions arrive later, for what is on screen). */
function corpusRowToEntry(r: { id: string; term: string; achievement_id: string | null; also_called: readonly string[] }): Entry {
  return {
    id: r.id,
    term: r.term,
    termLower: r.term.toLowerCase(),
    also_called: r.also_called,
    aliasesLower: lowerNames(r.also_called),
    definition: '',
    plain_english: null,
    achievement_id: r.achievement_id,
  };
}

/**
 * The open Glossary listens here for a fresh corpus (owner 2026-11-27: the header
 * "reflects current count and is not static", and must not stay behind Explore).
 */
const freshCorpusListeners = new Set<(table: 'glossary' | 'glossary_browse_v', entries: Entry[]) => void>();

/**
 * A fresh corpus has been downloaded and SAVED: make it this run's list at once.
 * Definitions already fetched for rows on screen are carried over by id, so
 * nothing is read twice (and no metered read is spent again). The in-memory
 * cache is replaced only when it still belongs to the same table.
 */
async function adoptFreshCorpus(
  table: 'glossary' | 'glossary_browse_v',
  rows: { id: string; term: string; achievement_id: string | null; also_called: readonly string[] }[],
): Promise<void> {
  if (ENTRIES_TABLE !== table) return;
  const old = ENTRIES_CACHE ? await ENTRIES_CACHE.catch(() => [] as Entry[]) : [];
  const byId = new Map(old.map((e) => [e.id, e]));
  const fresh = rows.map((r) => {
    const e = corpusRowToEntry(r);
    const was = byId.get(r.id);
    if (was) {
      e.definition = was.definition;
      e.plain_english = was.plain_english;
    }
    return e;
  });
  if (ENTRIES_TABLE !== table) return;
  ENTRIES_CACHE = Promise.resolve(fresh);
  freshCorpusListeners.forEach((fn) => fn(table, fresh));
}

/** A term whose FULL definition could not be read for a share (final round B,
 *  2026-10-02): never shared as a blank or a teaser. A multi-term resolve
 *  rejects with it, and ShareTermSheet says the extra terms did not load. */
type ShareDefinitionUnreadable = Error & { shareUnreadable: true; term: string; fault: string };
function shareDefinitionUnreadable(term: string, fault: string): ShareDefinitionUnreadable {
  return Object.assign(new Error(`definition unreadable: ${term}`), { shareUnreadable: true as const, term, fault });
}
const isShareDefinitionUnreadable = (x: unknown): x is ShareDefinitionUnreadable =>
  !!x && typeof x === 'object' && (x as { shareUnreadable?: unknown }).shareUnreadable === true;
function notifyShareUnreadable(err: ShareDefinitionUnreadable): void {
  notify(
    'Couldn’t share this term',
    err.fault === 'limit-reached'
      ? `This week’s free definitions are used up, so the full definition of “${err.term}” can’t be loaded to share.`
      : err.fault === 'checking'
      ? `Your account is still being checked, so the full definition of “${err.term}” can’t be loaded to share yet. Try again in a moment.`
      : err.fault === 'unconfirmed'
      ? `The full definition of “${err.term}” can’t be loaded to share. ${MEMBERSHIP_NOT_CONFIRMED}`
      : `The full definition of “${err.term}” couldn’t be loaded, so nothing was shared. Check your connection and try again.`,
  );
}

/** Load the first image per term across the whole glossary_media table (paged).
 *  Sparse today (art not fully uploaded), so this is cheap; empty → no icons.
 *  Session-cached (owner 2026-08-10). */
function loadAllGlossaryMedia(): Promise<Record<string, string>> {
  return sessionCache(() => MEDIA_CACHE, (p) => (MEDIA_CACHE = p), fetchAllGlossaryMedia);
}
// Rejects on a failed page (network/permission error) — non-fatal for the
// caller, which just keeps rendering without icons — so sessionCache does NOT
// memoize an empty offline result for the whole session (B-176).
async function fetchAllGlossaryMedia(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const PAGE = 1000;
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('glossary_media')
      .select('glossary_id, media_type, url, sort_order')
      .order('glossary_id')
      .order('sort_order')
      .range(from, from + PAGE - 1);
    if (error) throw error;
    if (!data || data.length === 0) break;
    for (const m of data as { glossary_id: string; media_type: string | null; url: string | null }[]) {
      if (!m.url || (m.media_type && m.media_type !== 'image')) continue;
      if (!out[m.glossary_id]) out[m.glossary_id] = `${SUPABASE_URL}/storage/v1/object/public/${m.url}`;
    }
    if (data.length < PAGE) break;
    await yieldToUi();
  }
  return out;
}

/** The equations filter's title — listed A–Z with the topics (owner 2026-10-11). */
const EQUATIONS_TITLE = 'Terms with Equations & Formulas';

/** Formula map for the "Equations & Formulas" filter: id → the term's symbolic
 *  formula (+ plain-language words). A term counts as an equation/formula when
 *  its `formula_symbolic` is non-empty. Loaded in ONE isolated, NON-FATAL paged
 *  pass, deliberately kept OUT of the main corpus select (loadEntries below) so
 *  a failure here can never break the glossary corpus load.
 *  Session-cached (owner 2026-08-10).
 *
 *  ⛔ FILTER SERVER-SIDE — THIS CAUSED A PRODUCTION APP HANG (2026-09-21).
 *  This pass used to page the ENTIRE corpus unfiltered and throw away the rows
 *  with no formula on the device. Sentry APE-STUDIO-F caught the result on a
 *  tester's iPhone 16 Pro (iOS 27, build 28): 27 sequential 1000-row requests,
 *  ~230 ms apart, each parsed on the JS thread — the last breadcrumb before
 *  "App hanging for at least 2000 ms" is offset=22000, and the device had
 *  112 MiB free at the time.
 *
 *  The two comments this replaces claimed the columns were ungranted and that
 *  "0 of 14,246 rows carry one", so the whole scan looked free. Both went stale
 *  without anyone noticing: verified against production 2026-09-21, anon AND
 *  authenticated hold the SELECT grant on id/formula_symbolic/formula_words,
 *  and 1,911 of 26,975 rows carry a formula. The scan was never free — it just
 *  got slower every time the corpus grew, which is exactly why it surfaced now.
 *
 *  Filtering in the query fetches those 1,911 rows in 2 pages instead of 26,975
 *  in 27. Keep the filter here; do not "simplify" it back to a bare select. */
function loadAllGlossaryFormulas(
  table: 'glossary' | 'glossary_browse_v',
): Promise<Record<string, { symbolic: string; words: string | null }>> {
  return sessionCache(() => FORMULA_CACHE, (p) => (FORMULA_CACHE = p), () => fetchAllGlossaryFormulas(table));
}
// Rejects on a failed page (network error, or a column-grant 403) — the caller
// swallows it and the filter simply shows no terms — so sessionCache does NOT
// memoize an empty failed result for the whole session (B-176).
async function fetchAllGlossaryFormulas(
  table: 'glossary' | 'glossary_browse_v',
): Promise<Record<string, { symbolic: string; words: string | null }>> {
  const out: Record<string, { symbolic: string; words: string | null }> = {};
  const PAGE_F = 1000;
  for (let from = 0; ; from += PAGE_F) {
    const { data, error } = await supabase
      .from(table)
      .select('id, formula_symbolic, formula_words')
      // The filter that keeps this off the main thread — see the block comment.
      // Whitespace-only values still slip through `neq ''`, so the trim check
      // below stays as the authority on what counts as a formula.
      .not('formula_symbolic', 'is', null)
      .neq('formula_symbolic', '')
      .order('id')
      .range(from, from + PAGE_F - 1);
    if (error) throw error;
    if (!data || data.length === 0) break;
    for (const r of data as { id: string; formula_symbolic: string | null; formula_words: string | null }[]) {
      if (r.formula_symbolic && r.formula_symbolic.trim() !== '') {
        out[r.id] = { symbolic: r.formula_symbolic, words: r.formula_words ?? null };
      }
    }
    if (data.length < PAGE_F) break;
    await yieldToUi();
  }
  return out;
}

const EMPTY_TERMS: { id: string; term: string; achievement_id: string | null; also_called: readonly string[] }[] = [];

/**
 * Is the device copy still current? Cheap check, then a full refresh only when
 * it is not.
 *
 * The count comes from `get_glossary_term_count`, the nightly RPC the loading
 * header already uses. ⚠️ It only moves when the NUMBER of terms changes, so an
 * edited definition with no count change will not invalidate — a corpus
 * version or max(updated_at) would be the honest signal and needs a backend
 * column. Recorded rather than pretended: this catches additions and removals,
 * which is what Discovery-style batches actually are.
 */
// The content-version mark, the shown-total mark and readShownTotal live in
// corpusFetch (toddler P2 2026-12-02) so the background save writes the same
// marks as this screen — see the note there.

async function revalidateCorpus(table: 'glossary' | 'glossary_browse_v', haveCount: number): Promise<void> {
  try {
    const rev = await getStoredMeta(corpusRevKey(table)).catch(() => null);
    const revCurrent = rev === CORPUS_CONTENT_REV;
    const shown = await readShownTotal();
    if (revCurrent) {
      const { data, error } = await supabase.rpc('get_glossary_term_count');
      const cardsChanged = !error && typeof data === 'number' && data !== haveCount;
      const lastShown = await getStoredMeta(corpusShownKey(table)).catch(() => null);
      const namesChanged = shown != null && String(shown) !== lastShown;
      if (!cardsChanged && !namesChanged) return;
    }
    const fresh = await fetchCorpusTerms(table);
    await saveStoredTerms(table, fresh);
    // Only after the new copy is fully written: a failed download keeps the
    // old version mark, so the next cold start tries again.
    await setStoredMeta(corpusRevKey(table), CORPUS_CONTENT_REV);
    if (shown != null) await setStoredMeta(corpusShownKey(table), String(shown));
    // Saved: the open Glossary switches to it now, not at the next cold start.
    await adoptFreshCorpus(table, fresh);
  } catch {
    // Offline, or the RPC is unavailable — keep what we have. That is the point.
  }
}

type Props = NativeStackScreenProps<StudyStackParamList, 'Glossary'>;

/**
 * Where the Glossary was opened FROM, when that was outside the Study tab.
 *
 * Tester report: "From home screen, when I clicked on the glossary button, it
 * took me here to the study dashboard". Home's OPEN GLOSSARY has to open the
 * Study stack as [Dashboard, Glossary] (`initial: false`, see
 * CourseSelectionScreen.openGlossary — Glossary as routes[0] is how the STUDY
 * tab used to land on the Glossary), so a plain goBack() from here reveals a
 * Dashboard the person never visited. With `from` set, every way out of the
 * Glossary returns to Home instead. Absent (opened from the Dashboard) the old
 * goBack() is exactly right. Declared here rather than in navigation/types.ts
 * so the two openers can type their params without widening the stack's list.
 */
export type GlossaryParams = StudyStackParamList['Glossary'] & { from?: 'home' | 'notification' };

type Entry = {
  id: string;
  term: string;
  definition: string;
  /** Spoken by the TTS speaker (Feature 2) — falls back to definition when unauthored. */
  plain_english: string | null;
  achievement_id: string | null;
  /** `term.toLowerCase()`, computed ONCE when the corpus loads (perf hunt
   *  2026-10-03): search used to lower-case all ~31,858 terms on every
   *  keystroke. Optional so an entry built anywhere else still searches. */
  termLower?: string;
  /** The card's other names (2026-10-29): "Also called" on the open card, and
   *  matched by search and cross-links. Absent = none. */
  also_called?: readonly string[];
  /** `also_called` lower-cased once at load, for the same reason as termLower. */
  aliasesLower?: readonly string[];
};

/** Feature-2 utterance: the term, then a definition. DEFAULT = the first
 *  official definition (ADV); the header TTS switch selects the plain-English
 *  version instead (BEG) — Booth 2026-07-10. */
const speakTextFor = (e: Entry, beginner: boolean) =>
  `${e.term}. ${beginner ? e.plain_english || e.definition : e.definition}`;

const TTS_MODE_KEY = 'ape:ttsBeg';

// ---- FEATURE 1: term index + longest-match link segmentation (kickoff
// 2026-07-10). Precomputed ONCE per entries load (never per render); links go
// in the `definition` and `plain_english` fields only. ----

type TermIndex = {
  /** normalized full term (incl. parenthetical) → single id */
  exact: Map<string, string>;
  /** normalized base name (parenthetical stripped) → all sense ids */
  base: Map<string, string[]>;
  /** normalized phrases whose TERM is a short all-caps acronym (AND, IT, OR…) —
   *  linked only when the prose itself is upper-case, never the English word
   *  (QA night 2026-08-31: "and"/"it"/"or" linked in nearly every definition). */
  caseExact: Set<string>;
  /** normalized other names (also_called, as written and "(tag)"-stripped) →
   *  ids. Consulted only when no TERM matches (see alsoCalled.lookupPhrase). */
  alias: Map<string, string[]>;
  maxWords: number;
};

/** Mid-word substring matching kicks in only at this query length (owner
 *  2026-08-01). Short queries — acronyms like "SSL" — match at word boundaries
 *  ONLY, so they don't drag in unrelated terms whose NAME merely contains the
 *  letters (e.g. "lo·ssl·ess" → Apple Lossless / ATRAC Advanced Lossless). At 5+
 *  chars, mid-word substrings are almost always intentional, so "polar" finds
 *  "bipolar", "linear" finds "nonlinearity", etc. */
const SUBSTRING_MIN_LEN = 5;

/** [a-z0-9] — a character inside a search token (see searchRank). */
const isWordChar = (c: number) => (c >= 97 && c <= 122) || (c >= 48 && c <= 57);
/** Is the query one token's worth of [a-z0-9]? Cached per query string, since
 *  searchRank asks it once per term. */
let wordyQ = '';
let wordyQAns = false;
function queryIsWordy(q: string): boolean {
  if (q !== wordyQ) {
    wordyQ = q;
    wordyQAns = /^[a-z0-9]+$/.test(q);
  }
  return wordyQAns;
}

/**
 * NUMBER-STYLE SEARCH (owner 2026-12-11: "searching for 7.1 gave no results …
 * we can't have that"). Names carry numbers written with punctuation — 7.1,
 * 5.1.4, MIDI 2.0, 1/4", +4 dBu, 24-bit — and a reader types them however the
 * keyboard lets them: "7. 1" (keyboards that add a space after a full stop),
 * "7,1" (a comma decimal), "24 bit", 1/4 inch, or a shared link's "7-1".
 *
 * `looseForm` folds all of those to one spelling: inch marks → "inch", dash
 * variants and spaces → one space, no space around "." or "/", a comma between
 * digits → ".", digits split by one space → "7.1", and a number runs into the
 * unit after it ("48 khz" → "48khz", "24 bit" → "24bit"). It is only a second
 * chance (rank 4, below every exact spelling) and only for a query with a
 * digit that is not ALL digits, so word searches rank exactly as before.
 */
function looseForm(s: string): string {
  return s
    .replace(/[″”“"]/g, ' inch ')
    .replace(/[‐‑‒–—−]/g, '-')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/\binches\b/g, 'inch')
    .replace(/[\s_-]+/g, ' ')
    .replace(/ ?([./]) ?/g, '$1')
    .replace(/(\d) (?=\d)/g, '$1.')
    .replace(/(\d) (?=[a-z])/g, '$1')
    .trim();
}
/** looseForm of each term, made on first use (only number-style queries ask). */
const LOOSE_TERMS = new Map<string, string>();
function looseTerm(termLower: string): string {
  let v = LOOSE_TERMS.get(termLower);
  if (v === undefined) {
    v = looseForm(termLower);
    LOOSE_TERMS.set(termLower, v);
  }
  return v;
}
/** Per query, cached like queryIsWordy: can it begin a word (has any [a-z0-9]),
 *  and its loose form for the second chance ('' = no second chance). */
let shapeQ = '\u0000';
let shapeStartsWord = false;
let shapeLoose = '';
function queryShape(q: string): void {
  if (q !== shapeQ) {
    shapeQ = q;
    shapeStartsWord = /[a-z0-9]/.test(q);
    shapeLoose = /[0-9]/.test(q) && !/^[0-9]+$/.test(q) ? looseForm(q) : '';
  }
}
/** Does `q` sit in `t` at position 0 or right after a non-[a-z0-9] character? */
function atWordStart(t: string, q: string): boolean {
  if (t.startsWith(q)) return true;
  for (let i = t.indexOf(q, 1); i !== -1; i = t.indexOf(q, i + 1)) {
    if (!isWordChar(t.charCodeAt(i - 1))) return true;
  }
  return false;
}

/**
 * Search relevance rank for a term against a lowercased query (lower = better;
 * 99 = no match, excluded). Tiers:
 *   0 exact · 1 term starts with query · 2 a WORD in the term starts with query
 *   · 3 substring anywhere (ONLY for queries ≥ SUBSTRING_MIN_LEN chars)
 *   · 4 the same, with number-style spelling folded (looseForm).
 * Callers break ties alphabetically within a tier.
 */
function searchRank(termLower: string, q: string): number {
  if (termLower === q) return 0;
  if (termLower.startsWith(q)) return 1;
  // Word-boundary prefix: q sits right after a non-[a-z0-9] character.
  // PERF (2026-10-03): the same answer as splitting the term into words, with
  // no per-term regex split or word array — this runs for every term on every
  // keystroke (position 0 is the startsWith case above).
  // 2026-12-11: not only all-[a-z0-9] queries. "7.1" is a word start in
  // "5.1 / 7.1 Surround Sound", "2.0" in "MIDI 2.0", "+4 dbu" in "Line Level
  // (+4 dBu)". Before this, a short query with a "." in it matched only at the
  // very start of a name. A query with no [a-z0-9] at all ("-", " ") still
  // never matches mid-name.
  queryShape(q);
  if (queryIsWordy(q) || shapeStartsWord) {
    for (let i = termLower.indexOf(q, 1); i !== -1; i = termLower.indexOf(q, i + 1)) {
      if (!isWordChar(termLower.charCodeAt(i - 1))) return 2;
    }
  }
  // Mid-word substring only for longer queries (short acronyms stay clean).
  if (q.length >= SUBSTRING_MIN_LEN && termLower.includes(q)) return 3;
  // Second chance for number-style queries ("7. 1", "7,1", "24 bit", 1/4 inch).
  if (shapeLoose && atWordStart(looseTerm(termLower), shapeLoose)) return 4;
  return 99;
}

/** Everyday English words that are ALSO single-word glossary entries with a
 *  technical sense (Source = a FET terminal, Current, Return, Form, Common…).
 *  In prose their everyday sense dominates, so they link only inside a longer
 *  phrase ("common-source stage"), never on their own (Bug+Hater night E2-02). */
const GENERIC_SINGLE_WORDS = new Set([
  'source', 'current', 'return', 'form', 'common', 'load', 'run', 'key', 'tap', 'feed',
  'path', 'lead', 'field', 'range', 'note', 'stage', 'line', 'ring', 'drop', 'head', 'tail', 'sink',
]);

function buildTermIndex(entries: Entry[]): TermIndex {
  const exact = new Map<string, string>();
  const base = new Map<string, string[]>();
  const caseExact = new Set<string>();
  const alias = new Map<string, string[]>();
  let maxWords = 1;
  for (const e of entries) {
    const full = normPhrase(e.term);
    exact.set(full, e.id);
    if (/^[A-Z]{2,4}$/.test(e.term.trim())) caseExact.add(full);
    const baseName = normPhrase(stripTag(e.term));
    if (baseName) {
      const list = base.get(baseName);
      if (list) list.push(e.id);
      else base.set(baseName, [e.id]);
      maxWords = Math.max(maxWords, baseName.split(' ').length, full.split(' ').length);
    }
    // Other names link too (2026-10-29), under the same acronym rule as a term.
    if (e.also_called?.length) {
      indexAliases(alias, e.id, e.also_called);
      for (const n of e.also_called) {
        if (/^[A-Z]{2,4}$/.test(n.trim())) caseExact.add(normPhrase(n));
        maxWords = Math.max(maxWords, normPhrase(n).split(' ').length);
      }
    }
  }
  return { exact, base, caseExact, alias, maxWords: Math.min(maxWords, 6) };
}

type LinkSeg = { text: string; ids?: string[] };

/** Split text into plain/linked segments: case-insensitive, whole-word,
 *  LONGEST match wins, no self-link, FIRST occurrence per field only
 *  (kickoff default — noted as the chosen open-question answer). */
function linkSegments(text: string, index: TermIndex, selfId: string): LinkSeg[] {
  const tokens = [...text.matchAll(/[A-Za-z0-9][A-Za-z0-9'’\-/&+]*/g)];
  const segs: LinkSeg[] = [];
  const linkedOnce = new Set<string>();
  let cursor = 0;
  let i = 0;
  while (i < tokens.length) {
    let hit: { ids: string[]; endTok: number; key: string } | null = null;
    const jMax = Math.min(i + index.maxWords - 1, tokens.length - 1);
    for (let j = jMax; j >= i; j--) {
      const start = tokens[i].index!;
      const end = tokens[j].index! + tokens[j][0].length;
      const phrase = normPhrase(text.slice(start, end));
      const idsRaw = lookupPhrase(phrase, index);
      const ids = idsRaw?.filter((id) => id !== selfId);
      // "and" must never link to AND: acronym terms need caps in the prose.
      const raw = text.slice(start, end);
      if (index.caseExact.has(phrase) && raw !== raw.toUpperCase()) continue;
      // A generic everyday word links only as part of a longer phrase (E2-02).
      if (!phrase.includes(' ') && GENERIC_SINGLE_WORDS.has(phrase)) continue;
      if (ids && ids.length > 0) {
        if (!linkedOnce.has(phrase)) hit = { ids, endTok: j, key: phrase };
        break; // longest hit decides — already-linked phrases stay plain
      }
    }
    if (hit) {
      const start = tokens[i].index!;
      const end = tokens[hit.endTok].index! + tokens[hit.endTok][0].length;
      if (start > cursor) segs.push({ text: text.slice(cursor, start) });
      segs.push({ text: text.slice(start, end), ids: hit.ids });
      linkedOnce.add(hit.key);
      cursor = end;
      i = hit.endTok + 1;
    } else {
      i++;
    }
  }
  if (cursor < text.length) segs.push({ text: text.slice(cursor) });
  return segs;
}

/** Resolve a RELATED TERMS entry to its glossary id(s) (exact term, else base
 *  name → all senses), excluding self (Booth 2026-07-11). Since 2026-10-29 a
 *  name with a "(tag)" also tries its bare name, and a name no term has
 *  resolves through the cards' other names (also_called) — resolveLinkName. */
function linkIdsFor(term: string, index: TermIndex, selfId: string): string[] {
  return resolveLinkName(term, index).filter((id) => id !== selfId);
}

/** Definition/plain-English text with tappable in-line term links. */
/**
 * Search-hit highlighter (owner 2026-08-01): wrap every case-insensitive
 * occurrence of `q` inside `text` in a GREEN span so the searched word/letters
 * pop in each result — the reader spots it instantly instead of hunting for it.
 * Returns the plain string when there's no query or no match (no array overhead).
 */
function highlightNodes(text: string, q: string): React.ReactNode {
  if (!q || !text) return text;
  const ql = q.toLowerCase();
  const lower = text.toLowerCase();
  const out: React.ReactNode[] = [];
  let i = 0;
  let idx = lower.indexOf(ql);
  let key = 0;
  if (idx === -1) return text;
  while (idx !== -1) {
    if (idx > i) out.push(text.slice(i, idx));
    out.push(
      <Text key={`h${key++}`} style={styles.hlMatch}>
        {text.slice(idx, idx + ql.length)}
      </Text>,
    );
    i = idx + ql.length;
    idx = lower.indexOf(ql, i);
  }
  if (i < text.length) out.push(text.slice(i));
  return out;
}

function LinkedText({
  text,
  style,
  selfId,
  index,
  onLink,
  onOpenCalc,
  highlight = '',
  linksOn = true,
}: {
  text: string;
  style: StyleProp<TextStyle>;
  selfId: string;
  index: TermIndex | null;
  onLink: (ids: string[]) => void;
  /** When provided, a calculator/equation word links DIRECTLY to its calculator
   *  workspace (purple), instead of the normal blue glossary cross-link. */
  onOpenCalc?: (workspaceId: string) => void;
  /** Active search query — occurrences are highlighted green in plain segments. */
  highlight?: string;
  /** SHOW/HIDE LINKS (owner 2026-08-07) — when false the definition renders as
   *  plain prose: no blue cross-links, no purple calculator words. Search
   *  highlighting still applies. */
  linksOn?: boolean;
}) {
  const segs = useMemo(
    () => (index && linksOn ? linkSegments(text, index, selfId) : [{ text } as LinkSeg]),
    [text, index, selfId, linksOn],
  );
  return (
    <Text style={style}>
      {segs.map((s, i) => {
        if (!s.ids) return <Text key={i}>{highlightNodes(s.text, highlight)}</Text>;
        // A word that is BOTH a glossary term AND calculator-backed is SPLIT
        // (owner 2026-08-10): the LEFT half of its letters is BLUE and opens the
        // glossary definition; the RIGHT half is PURPLE and opens the calculator
        // using it — one word, both doors, in the app's existing color code.
        // (Previously the purple calculator link replaced the blue one entirely,
        // losing the definition path.)
        const calc = onOpenCalc ? calcLinkForTerm(s.text) : null;
        if (calc) {
          // A word that is BOTH a glossary term AND calculator-backed (owner
          // 2026-09-14): the WHOLE word is the BLUE glossary-definition link, and
          // a small PURPLE Σ right after it opens the calculator. Replaces the old
          // mid-word blue/purple letter split — one word, two doors, and (unlike a
          // blue-word/purple-underline split) it reads the same on iOS and Android.
          return (
            <Text key={i}>
              <Text
                style={styles.termLink}
                suppressHighlighting
                accessibilityLabel={`${s.text} — open the glossary definition`}
                onPress={() => onLink(s.ids!)}
              >
                {s.text}
              </Text>
              {' '}
              {/* Squared Σ — an inline View matching the top Σ (calculator) button:
                  rounded square, purple border + faint purple fill; the Σ inside is
                  the calculator tap target. */}
              <View style={styles.calcSigmaBox}>
                <Text
                  style={styles.calcSigmaChar}
                  suppressHighlighting
                  accessibilityLabel={`${s.text} — open in the calculator`}
                  onPress={() => onOpenCalc!(calc.workspaceId)}
                >
                  Σ
                </Text>
              </View>
            </Text>
          );
        }
        return (
          <Text key={i} style={styles.termLink} suppressHighlighting onPress={() => onLink(s.ids!)}>
            {s.text}
          </Text>
        );
      })}
    </Text>
  );
}
type TopicRef = { id: string; name: string };
type Filter = 'all' | 'topic' | 'equations' | 'favorites' | 'custom' | 'recent';

// Flagged-terms key now lives in features/flags/flaggedStore (FLAGGED_KEY) —
// same 'ape:glossaryFavs' storage, shared app-wide (Booth 2026-07-18).
// The Recent list lives on the shared safe store: features/glossary/recentTerms.
// Set when a locked user taps "Get membership" from the lock view; read once
// after they return as a member, to reopen the term they were last on, then
// cleared (owner 2026-09-10).
const RETURN_TERM_KEY = 'ape:glossaryReturnTerm';
/** "Search where?" (owner 2026-12-11) — asked when a search starts while a
 *  narrowed list (a topic, Bookmarks, Custom, Recent, Equations) is showing. */
const SEARCH_WHERE_TITLE = 'Search where?';
const SEARCH_WHERE_ALL = 'ALL TERMS';
const searchWhereBody = (list: string) =>
  `You are looking at ${list}. Search every term in the glossary, or only ${list}?`;
const searchWhereOnly = (list: string) => `ONLY ${list.toUpperCase()}`;
/** The button under "No results" in a narrowed list: the same words, every term. */
const SEARCH_ALL_INSTEAD = 'SEARCH ALL TERMS';
/** The Recent views' face when the stored list could not be read (hunt 12, K2). */
const RECENT_UNREADABLE =
  'Your recent terms couldn’t be read on this device. Nothing has been removed — they’ll show again once the list can be read.';

/** The Custom (★) and Bookmarks views' faces when the stored list could not be
 *  read (hunt 13, K2 — the same pattern as RECENT_UNREADABLE). */
/** The Custom tab with nothing on it and nothing searched. */
const CUSTOM_EMPTY =
  'My Custom List is empty. Tap the three-card icon beside any term to add it. This button then shows just those terms.';
const CUSTOM_UNREADABLE =
  'My Custom List couldn’t be read on this device. Nothing has been removed — it’ll show again once the list can be read.';
const BOOKMARKS_UNREADABLE =
  'Your bookmarks couldn’t be read on this device. Nothing has been removed — they’ll show again once the list can be read.';
/** The topic picker's face when its list could not be read (hunt 13, K2). */
const TOPICS_UNREADABLE =
  'The topic list couldn’t be loaded — check your connection and open the Glossary again.';

/** Full record behind an expanded term (lazy-fetched on first tap). */
type EntryDetail = {
  plain_english: string | null;
  purpose_function: string | null;
  practical_application: string | null;
  scenario_contexts: string[] | null;
  common_mistakes: string[] | null;
  related_terms: string[] | null;
  category: string | null;
  difficulty: string | null;
};

const PAGE = 1000;

/** The light blue of a cross-link inside a definition. Single source of truth
 *  (owner 2026-08-07): `styles.termLink` paints the words with it, and the
 *  SHOW/HIDE LINKS icon lights up in the same blue when links are on, so the
 *  control visibly names what it controls. */
const LINK_BLUE = '#9fbede';

// iOS ScrollViews delay touch delivery to child buttons by default, making
// taps feel slow/unresponsive. This turns it off. (Valid RN prop; RN 0.86's
// type defs omit it, so it's spread untyped.)
const NO_TOUCH_DELAY = { delaysContentTouches: false } as Record<string, unknown>;
// FlatList `strictMode` (perf hunt 2026-10-03): memoizes the row renderer it
// wraps renderItem in, so a mounted row re-renders only when renderItem or
// extraData actually changed. A real RN 0.86 FlatList prop its type defs omit,
// so it is spread untyped like the one above.
const STRICT_ROWS = { strictMode: true } as Record<string, unknown>;

/** One labeled category inside an expanded term (mirrors flashcard levels). */
function DetailSection({ label, text }: { label: string; text: string | null }) {
  if (!text) return null;
  return (
    <View style={styles.detailSection}>
      <Text style={styles.detailEyebrow}>{label}</Text>
      <Text style={styles.detailBody}>{text}</Text>
    </View>
  );
}

/** The 5 definition-category sections for an expanded term (shared by the
 *  list inline expand and the card-view popup). PLAIN ENGLISH gets cross-links
 *  when link props are provided (Feature 1 — linked fields are definition +
 *  plain_english ONLY, per the kickoff ruling). */
// "Behind the curtain" veil for locked content (Booth 2026-07-11): every letter
// / digit is replaced with a literal 'x' — NOT scrambled (Booth 2026-07-11 rule
// change). Bullets, spaces, newlines and punctuation are preserved so the reader
// sees the veiled *shape* of the wisdom they're missing, but none of the words.
function veilText(text: string): string {
  return text.replace(/[A-Za-z0-9]/g, 'x');
}
// Shown veiled when a term has no stored mistakes, so the section still teases.
const VEIL_PLACEHOLDER =
  '• The mistake that trips up almost everyone the first time.\n' +
  '• A subtle habit the manuals never warn you about.\n' +
  '• Get this right and you will sound like a seasoned pro.';
/** Under a definition that is only the browse view's opening because its
 *  metered read failed (see `shortRead`). The 'unanswered' words are the term
 *  popup's own. */
function ShortReadNote({ kind }: { kind: 'unanswered' | 'other' | undefined }) {
  if (!kind) return null;
  return (
    <Text style={styles.shortReadNote}>
      {kind === 'unanswered'
        ? 'This is the opening of the entry — the full definition didn’t arrive. Close the term and open it again to retry: a term you opened in the last 24 hours is never counted twice.'
        : 'This is the opening of the entry — the full definition couldn’t be loaded just now. Close the term and open it again to retry.'}
    </Text>
  );
}
/** The veil's line for a KNOWN non-member (see TermDetails' mistakesLockLine). */
const MISTAKES_LOCK_LINE = `🔒 ${COPY.lockCommonMistakes}`;

function TermDetails({
  d,
  selfId,
  index,
  onLink,
  definition,
  begFirst = false,
  mistakesReadable = false,
  mistakesLockLine = MISTAKES_LOCK_LINE,
  term,
  onLabAction,
  onOpenCalc,
  linksOn = true,
}: {
  d: EntryDetail;
  /** The term name — auto-tagged into a "suggest a correction" report. */
  term?: string;
  selfId?: string;
  index?: TermIndex | null;
  onLink?: (ids: string[]) => void;
  /** The official definition — used as the FIRST detail section in BEG mode,
   *  where plain-English is promoted to the top (Booth 2026-07-11). */
  definition?: string;
  /** BEG order: plain-English is at the top block, so the first detail section
   *  is the technical DEFINITION (adv order = the reverse). */
  begFirst?: boolean;
  /** COMMON MISTAKES is ALWAYS shown (major selling point, owner 2026-07-29):
   *  the section renders for everyone; only a current paying member reads the
   *  text — everyone else sees the veiled tease + upgrade CTA. `true` iff the
   *  viewer is an academy member (gated on real entitlement, never caps). */
  mistakesReadable?: boolean;
  /** The line under the veil. The 🔒 "available in academy mode" line only
   *  for a KNOWN non-member (hunt 6, 2026-10-03 — the tier sweep's rule, "never
   *  a 🔒 or an upsell to a member"): a learner whose membership is still being
   *  checked, or whose read failed, gets the honest words instead. The veil
   *  itself stays — nothing unlocks on an unconfirmed read. */
  mistakesLockLine?: string;
  /** Audio-lab action handler. Present ⇒ the action row MAY render (only for
   *  terms with a READY Learning Profile — honest-metrics §1.7). Absent (e.g.
   *  no navigation context) ⇒ never rendered. */
  onLabAction?: (action: GlossaryAction) => void;
  /** Deep-link to the Calc Lab workspace that covers this term. Present ⇒ the
   *  "Open in Calculator" row MAY render (only for calculator-covered terms).
   *  Absent (no navigation context) ⇒ never rendered. */
  onOpenCalc?: (workspaceId: string) => void;
  /** SHOW/HIDE LINKS (owner 2026-08-07) — delinks the definition prose. The
   *  RELATED TERMS pills are a deliberate list, not inline links, so they stay. */
  linksOn?: boolean;
}) {
  const linkable = selfId != null && index != null && onLink != null;
  // Calculator deep-link — ONLY for terms an actual Calc Lab workspace covers
  // (owner 2026-08-07). The purple styling of the term title implies this link
  // exists, so the affordance must match that same calculator-backed set.
  const calcLink = term ? calcLinkForTerm(term) : null;
  // Audio-lab action row — ONLY for terms whose lab link is functional today.
  const labProfile = onLabAction ? getLearningProfile(term) : null;
  // Lab-lesson Common Mistakes (roadmap 2026-07-26): for a term genuinely taught
  // by a live lab, surface that lab's authored Common-Mistakes list from the
  // guided-lesson registry. Client-authored + always available (NOT the
  // academy-gated DB `common_mistakes` below), so it's honest to show for free.
  const labLesson = labProfile ? getLabLesson(labProfile.lab) : null;
  // On a glossary card the lines that only make sense inside the lab (they
  // name its controls, presets or readouts) are hidden, and the section ends
  // with one plain line saying where the rest are (owner 2026-11-23). The lab
  // itself still shows every line: glossaryHiddenLabMistakes.ts.
  const labMistakesText = labLesson?.commonMistakes?.length
    ? glossaryLabMistakes(labLesson).map((s) => `• ${s}`).join('\n')
    : null;
  const mistakesText = d.common_mistakes?.length
    ? d.common_mistakes.map((s) => `• ${s}`).join('\n')
    : null;
  // First section swaps with the mode: ADV shows PLAIN ENGLISH here (the
  // official definition sits at the top block); BEG shows the DEFINITION here
  // (plain-English sits at the top block).
  const firstLabel = begFirst ? 'DEFINITION' : 'PLAIN ENGLISH';
  const firstText = begFirst ? definition ?? null : d.plain_english;
  return (
    <View style={styles.detailBlock}>
      {isHazardTerm(term) ? <CautionBadge /> : null}
      {/* AUDIO LEARNING LAB action row — rendered ONLY for terms with a ready,
          functional lab link (getLearningProfile). Never shown for planned-but-
          unwired or unrelated terms (owner directive 2026-07-26). */}
      {labProfile && onLabAction ? (
        <View style={styles.labActionWrap}>
          <Text style={styles.detailEyebrow}>AUDIO FUNDAMENTALS & ADVANCED TRAINING LABS</Text>
          <View style={styles.labActionRow}>
            {labProfile.actions.map((action) => (
              <Pressable
                key={action.kind}
                style={styles.labActionBtn}
                onPress={() => onLabAction(action)}
                accessibilityRole="button"
                accessibilityLabel={ACTION_LABELS[action.kind].replace(/\s+/g, ' ').trim()}
              >
                <Text style={styles.labActionText}>{ACTION_LABELS[action.kind]}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
      {/* OPEN IN CALCULATOR (owner 2026-08-07) — an equation/calculator term
          links straight to the Calc Lab workspace that computes it. Purple to
          match the equation title styling; shown only for covered terms. */}
      {calcLink && onOpenCalc ? (
        <Pressable
          style={styles.calcLinkBtn}
          onPress={() => onOpenCalc(calcLink.workspaceId)}
          accessibilityRole="button"
          accessibilityLabel={`Open ${calcLink.workspaceName} in the Audio Calculator Laboratory`}
        >
          <Text style={styles.calcLinkSigma}>Σ</Text>
          <Text style={styles.calcLinkText}>OPEN IN CALCULATOR · {calcLink.workspaceName.toUpperCase()}</Text>
        </Pressable>
      ) : null}
      {linkable && firstText ? (
        <View style={styles.detailSection}>
          <Text style={styles.detailEyebrow}>{firstLabel}</Text>
          <LinkedText
            text={firstText}
            style={styles.detailBody}
            selfId={selfId!}
            index={index!}
            onLink={onLink!}
            onOpenCalc={onOpenCalc}
            linksOn={linksOn}
          />
        </View>
      ) : (
        <DetailSection label={firstLabel} text={firstText} />
      )}
      <DetailSection
        label="PURPOSE & APPLICATION"
        text={[d.purpose_function, d.practical_application].filter(Boolean).join('\n\n') || null}
      />
      <DetailSection
        label="SCENARIOS"
        text={d.scenario_contexts?.length ? d.scenario_contexts.map((s) => `• ${s}`).join('\n') : null}
      />
      {/* COMMON MISTAKES — ALWAYS shown (major selling point, owner 2026-07-29).
          Members read the real text; everyone else sees the VEILED tease + the
          upgrade CTA (restoring the garble that regressed). The server only
          sends common_mistakes for academy access, so the veil is enciphered
          from a PLACEHOLDER (never real content) — the tease drives conversion
          without leaking the wisdom behind the curtain. */}
      <View style={styles.detailSection}>
        <Text style={styles.detailEyebrow}>COMMON MISTAKES</Text>
        {mistakesReadable ? (
          <Text style={styles.detailBody}>{mistakesText ?? '—'}</Text>
        ) : (
          <View style={styles.veilWrap}>
            <Text style={styles.veilText} selectable={false} accessibilityElementsHidden>
              {veilText(VEIL_PLACEHOLDER)}
            </Text>
            <LinearGradient
              pointerEvents="none"
              colors={['rgba(15,15,17,0)', 'rgba(15,15,17,0.85)']}
              style={styles.veilFade}
            />
            <Text style={styles.veilLock}>{mistakesLockLine}</Text>
          </View>
        )}
      </View>
      {/* LAB COMMON MISTAKES (roadmap 2026-07-26) — the linked lab's authored
          Common-Mistakes list, shown for lab-taught terms only. Grouped WITH the
          term's own Common Mistakes above (owner 2026-08-06 — it used to sit
          above Plain English, which read as a misplaced duplicate). Free client
          content (NOT the entitlement-gated DB mistakes), so the eyebrow names
          its source lab. */}
      {labMistakesText !== null && labLesson ? (
        <View style={styles.detailSection}>
          <Text style={styles.detailEyebrow}>COMMON MISTAKES · {labLesson.name.toUpperCase()} LAB</Text>
          {labMistakesText ? <Text style={styles.detailBody}>{labMistakesText}</Text> : null}
          <Text style={[styles.detailBody, styles.labMistakesClosing]}>{glossaryLabMistakesClosing(labLesson.name)}</Text>
        </View>
      ) : null}
      {d.related_terms?.length && linkable ? (
        // RELATED TERMS are TAPPABLE — each opens that term in the glossary
        // (Booth 2026-07-11). Terms with no glossary match render as plain pills.
        <View style={styles.detailSection}>
          <Text style={styles.detailEyebrow}>RELATED TERMS</Text>
          <View style={styles.relatedWrap}>
            {d.related_terms.map((t, i) => {
              const ids = linkIdsFor(t, index!, selfId!);
              return ids.length > 0 ? (
                <Text key={i} style={styles.relatedLink} suppressHighlighting onPress={() => onLink!(ids)}>
                  {t}
                </Text>
              ) : (
                <Text key={i} style={styles.relatedPlain}>
                  {t}
                </Text>
              );
            })}
          </View>
        </View>
      ) : (
        // TERMS only — the category name used to be appended and read as a
        // related term (tester Terry, 2026-10-08; same fix as Flashcards).
        <DetailSection
          label="RELATED TERMS"
          text={relatedTermList(d).length ? relatedTermsText(d) : null}
        />
      )}
      {/* Research more (owner 2026-10-24): Wikipedia / Google in the browser.
          The exact article when the server has one (`wikipedia_url`). */}
      <ResearchMoreLink
        term={term ?? ''}
        wikipediaUrl={(d as { wikipedia_url?: string | null }).wikipedia_url}
        searchQuery={(d as { search_query?: string | null }).search_query}
        style={styles.researchRow}
      />
      {/* Suggest a correction — auto-tags the term so it's clear which one
          (Booth 2026-07-11). Opens the mail composer pre-filled. */}
      <Pressable
        onPress={() => sendFeedback('correction', term, { Screen: 'Glossary', Term: term, 'Term ID': selfId })}
        accessibilityRole="button"
        accessibilityLabel="Suggest a correction"
        style={styles.suggestRow}
      >
        <Text style={styles.suggestIcon}>✎</Text>
        <Text style={styles.suggestText}>Suggest a correction</Text>
      </Pressable>
    </View>
  );
}

// AckFlash (the list-icon acknowledgement) is shared: src/components/AckFlash.tsx.

function Chip({
  label,
  active,
  onPress,
  onLongPress,
  accent = '#ffc64d',
  icon,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  /** Active tint for this chip (default academy amber). */
  accent?: string;
  /** Render an icon (receives the resolved foreground colour) instead of/around
   *  the text label — used by the Bookmark filter chip (user request 2026-07-22). */
  icon?: (color: string) => ReactNode;
}) {
  const activeBg: [string, string] =
    accent === '#ffc64d' ? ['#2a2008', '#1a1405'] : ['#232323', '#161616'];
  const fg = active ? accent : '#999999';
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      // A11Y (2026-09-06): 40 pt chips reach the 44 pt target, and the
      // long-press-only lists (Bookmarks / Custom / Recent) are now discoverable.
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={onLongPress ? 'Double tap and hold to open the list' : undefined}
      accessibilityState={{ selected: active }}
      aria-pressed={active}
    >
      <LinearGradient
        colors={active ? activeBg : ['#222222', '#161616']}
        style={[styles.chip, { borderColor: active ? accent : '#3a3a3a' }]}
      >
        {icon ? icon(fg) : <Text style={[styles.chipText, { color: fg }]}>{label.toUpperCase()}</Text>}
      </LinearGradient>
    </Pressable>
  );
}

/** Animated "…" — cycles 1→3 dots so a loading state never looks frozen. */
function useDots(intervalMs = 400): string {
  const [n, setN] = useState(1);
  // A decorative loop (P10b 2026-10-02): under reduced motion or Low-Light it
  // holds a steady "…" — the label beside it still says it is loading.
  const motion = useDecorativeMotion();
  useEffect(() => {
    if (!motion) return;
    const id = setInterval(() => setN((x) => (x % 3) + 1), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs, motion]);
  return '.'.repeat(motion ? n : 3);
}

/** Full-width "loading the corpus" panel (owner 2026-08-05) — shown in the term
 *  list area while the ~21k definitions page in, so it never just looks paused. */
function GlossaryLoading({ count, landed }: { count: number | null; landed: boolean }) {
  const dots = useDots();
  // Shows the cached daily total once we have it, otherwise "the full corpus"
  // (owner 2026-09-14: the header count-up that used to gate this was removed).
  const subject = landed && count != null ? `${count.toLocaleString()} terms` : 'the full corpus';
  return (
    <View style={styles.loadingBox}>
      <Text style={styles.loadingKicker}>PRO AUDIO GLOSSARY</Text>
      <Text style={styles.loadingTitle}>Loading{dots}</Text>
      <Text style={styles.loadingSub}>
        Fetching every term and definition — {subject}. The first open takes a little longer while
        the whole library streams in; terms appear the moment they arrive, and it opens instantly
        next time.
      </Text>
    </View>
  );
}

/**
 * One term row of the held-chip term list / single-bookmark popups.
 *
 * Virtualization (2026-09-11): both popups used to render EVERY row eagerly
 * inside a ScrollView, so a member with hundreds of bookmarks paid the whole
 * mount cost (each row carries a TermSelectIcons with four store subscriptions)
 * every time the popup opened. They are FlatLists now — this row lives at module
 * scope and is memoized so cell reuse isn't defeated by a fresh component
 * identity on each parent render. Markup is byte-for-byte what it was.
 */
const TermPopupRow = memo(function TermPopupRow({
  id,
  term,
  color,
  bookmarkCtx,
  onOpen,
}: {
  id: string;
  term: string;
  /** Optional tlItem colour override (bookmark purple / custom-list blue). */
  color?: string;
  bookmarkCtx: string;
  onOpen: (id: string) => void;
}) {
  return (
    <View style={styles.tlRow}>
      <Pressable
        style={{ flex: 1 }}
        onPress={() => onOpen(id)}
        accessibilityRole="button"
        accessibilityLabel={`Open ${term}`}
      >
        <Text style={[styles.tlItem, color ? { color } : null]} numberOfLines={1}>
          {term} ›
        </Text>
      </Pressable>
      <TermSelectIcons id={id} bookmarkCtx={bookmarkCtx} hideKnown />
    </View>
  );
});

/** One "OTHER LISTS" switcher row of the single-bookmark popup. */
const BmSwitchRow = memo(function BmSwitchRow({
  ctx,
  count,
  name,
  onSwitch,
}: {
  ctx: string;
  count: number;
  name: string;
  onSwitch: (ctx: string) => void;
}) {
  return (
    <Pressable
      style={styles.tlRow}
      onPress={() => onSwitch(ctx)}
      accessibilityRole="button"
      accessibilityLabel={`Switch to ${name}, ${count} bookmark${count === 1 ? '' : 's'}`}
    >
      <Text style={[styles.tlItem, { color: '#b45bff', flex: 1 }]} numberOfLines={1}>
        {name} ›
      </Text>
      <Text style={styles.tlCount}>{count}</Text>
    </Pressable>
  );
});

/** Flattened row model for the single-bookmark popup's one FlatList: the
 *  selected context's terms, then the OTHER LISTS section (its header carries
 *  the bmOtherWrap rule/spacing the wrapping View used to draw). */
type BmPopupRow =
  | { kind: 'term'; entry: Entry }
  | { kind: 'empty' }
  | { kind: 'otherHeader' }
  | { kind: 'switch'; ctx: string; count: number };

export function GlossaryScreen({ route, navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { achievementId: presetTopicId, query: presetQuery } = route.params ?? {};
  const openedFrom = (route.params as GlossaryParams | undefined)?.from;

  const [entries, setEntries] = useState<Entry[]>([]);
  const [topics, setTopics] = useState<TopicRef[]>([]);
  /** The latest topic-list read failed (hunt 13, K2) — see the focus effect. */
  const [topicsUnreadable, setTopicsUnreadable] = useState(false);
  const [loading, setLoading] = useState(true);
  // Distinguish a failed corpus fetch from an empty glossary: offline on the
  // first open of a session used to render as "No results" with a blank count,
  // indistinguishable from a 0-term glossary (launch audit 2026-09-09).
  const [loadError, setLoadError] = useState(false);
  // Cached total term count (owner 2026-08-02): the corpus load pages ~21k rows
  // before visible.length can show a number, so the "N Terms" header lagged. A
  // nightly DB job (get_glossary_term_count RPC, refreshed ~1:30 AM PT) gives an
  // instant total to display while the full corpus is still streaming in; once
  // loaded we fall through to the exact live visible.length below.
  const [cachedCount, setCachedCount] = useState<number | null>(null);
  // A deep-linked term (`/glossary/<slug>`) arrives as the initial search text.
  const [search, setSearch] = useState(presetQuery ?? '');
  const searchRef = useRef<TextInput>(null);
  // Search-field colour (owner 2026-08-01): the typed query goes GREEN once the
  // search has SETTLED (results shown), and reverts to WHITE while the user is
  // editing (any keystroke/delete) or when the field is empty. A short debounce
  // detects "done typing"; each edit resets it back to white first.
  const [searchGreen, setSearchGreen] = useState(false);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // SEARCH WHERE? (owner 2026-12-11: "searching for 7.1 gave no results … this
  // was because search stayed in [a narrowed list], did not go back to ALL …
  // have a pop up to ask where to search"). A search used to run silently
  // inside whatever list was showing (a topic, Bookmarks, the Custom list,
  // Recent, Equations), so a term the glossary HAS read as "No results". The
  // first character typed while such a list is showing now asks: every term,
  // or only this list. Asked once per search; clearing the field re-arms it.
  const askedWhereRef = useRef(false);
  /** The showing list, named the way the chips name it. */
  const whereLabel = () =>
    filter === 'custom' ? 'My Custom List' : filter === 'recent' ? 'Recent terms' : filterLabel;
  /** Leave the narrowed list; the typed search now runs over every term. */
  const searchAllTerms = () => {
    setFilter('all');
    setTopicPickerOpen(false);
  };
  const askWhereToSearch = () => {
    const narrowed = filter === 'topic' ? selTopicId != null : filter !== 'all';
    if (!narrowed) return;
    askedWhereRef.current = true;
    const where = whereLabel();
    confirmDialog(SEARCH_WHERE_TITLE, searchWhereBody(where), SEARCH_WHERE_ALL, searchAllTerms, {
      cancelText: searchWhereOnly(where),
    });
  };
  const onSearchChange = (text: string) => {
    if (!text.trim()) askedWhereRef.current = false;
    else if (!search.trim() && !askedWhereRef.current) askWhereToSearch();
    setSearch(text);
    setSearchGreen(false); // editing → white immediately
    if (settleTimer.current) clearTimeout(settleTimer.current);
    if (text.trim().length > 0) {
      settleTimer.current = setTimeout(() => setSearchGreen(true), 400); // settled → green
    }
  };
  const clearSearch = () => {
    if (settleTimer.current) clearTimeout(settleTimer.current);
    setSearchGreen(false);
    askedWhereRef.current = false;
    setSearch('');
  };
  // Fetch the precomputed daily total once on mount — a single cheap RPC that
  // returns instantly, unlike the full corpus paging below. Non-fatal: if it
  // fails, the header just waits for visible.length like before.
  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        // The DISPLAY total (academy_stats.terms, the curriculum hero's number),
        // not get_glossary_term_count, which stays cards-only for the device-copy
        // check (owner 2026-11-27: the count includes every searchable name).
        const n = await readShownTotal();
        if (alive && n != null) setCachedCount(n);
      } catch {
        /* non-fatal: the header waits for the live visible.length instead */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => () => {
    if (settleTimer.current) clearTimeout(settleTimer.current);
  }, []);

  // M16 (2026-09-07): a preset topic (opened from a Dashboard topic) must
  // actually narrow the list — start on the 'topic' filter, not 'all', so the
  // full corpus isn't shown with the Topic chip unchecked. (Corpus size is
  // stated inconsistently elsewhere in this file — 22.7k vs 26,847; don't
  // re-assert a figure here.)
  const [filter, setFilter] = useState<Filter>(presetTopicId ? 'topic' : 'all');
  const [topicPickerOpen, setTopicPickerOpen] = useState(false);
  // The filter that was showing when the Topic chip was tapped (owner ruling
  // 2026-12-02, (a)): closing the topic list with NOTHING picked goes back to
  // it, instead of leaving the whole list headed "· Topic" with Topic lit.
  const preTopicFilterRef = useRef<Filter>('all');
  // Member gate for the topic filter (user request 2026-07-25): free/lapsed/
  // anonymous commercial users may VIEW the topic list but not activate a topic;
  // tapping a locked row raises this brief membership hint.
  const [topicGate, setTopicGate] = useState(false);
  const [cardView, setCardView] = useState(false); // list (default) ↔︎ card view
  // TTS reads the OFFICIAL definition by default (ADV); BEG = plain English.
  const [ttsBeg, setTtsBeg] = useState(false);
  // SHOW / HIDE LINKS (owner 2026-08-07): the cross-links inside definitions
  // can be switched off so a definition reads as clean prose. The control lives
  // in each term's icon row but the setting is GLOBAL — one flag for the whole
  // glossary — and is REMEMBERED across launches (defaults to showing links).
  const [linksOn, setLinksOn] = useGlossaryLinksPref();
  // CM4: Common Mistakes gating. Server owns entitlement; we render.
  const { isMember, entitlement, resolved, tierReadFailed } = useEntitlement();
  // Membership copy (SEE MEMBERSHIP, 🔒 MEMBERS, the upgrade hint) only for a
  // KNOWN non-member (tier sweep 2026-10-03): `resolved && !isMember` also
  // matched a member whose membership read FAILED — they were sold their own
  // membership. A failed read gets the honest words; nothing unlocks.
  const upsell = useUpsellAllowed();
  const tierUnconfirmedCopy = tierReadFailed ? MEMBERSHIP_NOT_CONFIRMED : 'Checking your account…';
  // The Common Mistakes veil's line (hunt 6): the 🔒 lock line only for a known
  // non-member, like the topic picker's hint below; the veil stays either way.
  const mistakesLockLine = upsell ? MISTAKES_LOCK_LINE : tierUnconfirmedCopy;
  /**
   * ⛔ THE CLIENT METERS ONLY A KNOWN NON-MEMBER (owner 2026-10-03 #1).
   * 'locked' = a read produced a non-member tier (or this account's last
   * confirmed 'free' was restored). 'checking' / 'unconfirmed' — a signed-in
   * learner whose membership read failed — is NOT capped here: no client lock,
   * no "limit reached", no upsell. The SERVER still decides the charge itself
   * (get_glossary_definition exempts members through has_academy_access), so
   * a real member is never charged whatever this phone thinks.
   */
  const memberGate = useMemberGate();
  const meterKnown = memberGate === 'locked';
  // Real membership: gate the mistakes veil + topic-filter links on true
  // standing (provider isMember), never on caps (dev-bypassed) — that regression
  // hid both selling points. See the isMember doc in EntitlementProvider.

  // ---- TEMPORARY DEVICE KEY (owner 2026-09-13) ----
  // The glossary is the one screen that asks for it, because it is the one
  // screen the gateway protects. The gateway is LIVE (checked 2026-10-27:
  // glossary_browse_v exists, anon SELECT on glossary revoked), so
  // `probeGateway()` answers 'deployed' and a guest is asked for a device key.
  // It answers 'absent' only on an old schema or a failed probe.
  const [gateway, setGateway] = useState<GatewayProbe | undefined>(undefined);
  const [consent, setConsent] = useState<ConsentRecord | undefined>(undefined);
  const [hasSession, setHasSession] = useState<boolean | undefined>(undefined);
  /** The signed-in uid (a device key's too); undefined until the first read. */
  const [readerUid, setReaderUid] = useState<string | null | undefined>(undefined);
  const [declinedThisVisit, setDeclinedThisVisit] = useState(false);
  // Set when minting failed. FAIL OPEN: a guest must never be locked out of the
  // glossary because anonymous sign-ins are switched off in the dashboard, or
  // because their train went into a tunnel mid-dialog.
  const [keyFailedOpen, setKeyFailedOpen] = useState(false);
  // One dialog per visit, however many times the state recomputes.
  const askingRef = useRef(false);
  const mintingRef = useRef(false);

  useEffect(() => {
    let alive = true;
    void probeGateway().then((g) => alive && setGateway(g));
    void readConsent().then((c) => alive && setConsent(c));
    /**
     * ⛔ "COULDN'T READ THE SESSION" IS NOT A DIFFERENT READER (hunt 11,
     * 2026-10-04; K1). A stalled read, or an expired token whose refresh could
     * not reach the server (AuthRetryableFetchError — the session stays
     * STORED), read as no session, and `readerUid` went to null. The
     * reader-change effect took that as a sign-out: it blanked every
     * definition and detail on screen, forgot the session's fallback charges,
     * stopped SAVE ALL and dropped reads in flight — and did it all again when
     * the token refreshed and the same uid came back. Unknown leaves the
     * reader as it was. (`hasSession` keeps its old answer: the device-key
     * machine fails open on it, the same as mintDeviceKey's own unknown.)
     */
    void safeSessionResult(supabase.auth.getSession(), 'Glossary')
      .then(({ result: { data }, timedOut }) => {
        if (!alive) return;
        setHasSession(!!data.session);
        if (timedOut) return;
        setReaderUid(data.session?.user?.id ?? null);
      })
      .catch(() => alive && setHasSession(false));
    // The key can appear (minted here) or vanish (purged after 7 days, or the
    // user signed in) while this screen is mounted.
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      // Every new listener is handed INITIAL_SESSION, and auth-js sends it as
      // NULL whenever its session read ERRORS (the expired-token-offline case
      // above) — not a sign-out. The read above answers that question safely.
      if (event === 'INITIAL_SESSION' && !session) return;
      setHasSession(!!session);
      setReaderUid(session?.user?.id ?? null);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const keyState = deviceKeyState({
    gatewayDeployed: keyFailedOpen ? false : gateway === undefined ? undefined : gateway === 'deployed',
    isGuest: entitlement === 'anonymous',
    resolved,
    hasSession: hasSession === true,
    consent: hasSession === undefined ? undefined : consent,
    declinedThisVisit,
  });

  /** AGREE, or ALLOW from the NOT NOW card. Mints the key and, on failure,
   *  opens the glossary anyway rather than stranding the reader. */
  const grantDeviceKey = useCallback(async () => {
    // ⚠️ Claim the in-flight flag BEFORE anything that can re-render. Writing
    // the consent record below flips keyState to 'mint' (consent on file, no
    // session yet) and the effect would fire a second mint against the same
    // tap — which it did, on the first live run: two anonymous users 67
    // microseconds apart. mintDeviceKey() now dedupes as well; this keeps the
    // effect from even trying.
    mintingRef.current = true;
    /**
     * ⛔ AND THE DIALOG'S FLAG (bug hunt 2026-09-30, pass 2). ALLOW TEMPORARY
     * ID on the NOT NOW card clears `declinedThisVisit` while no consent is on
     * file yet (it is written just below), so keyState passed through 'ask'
     * and the effect raised the consent dialog AGAIN over a mint already under
     * way — and a NOT NOW there answered "nothing was stored" after the consent
     * and the key had both been written. The reader has already answered.
     */
    askingRef.current = true;
    setDeclinedThisVisit(false);
    await writeConsent();
    setConsent({ granted: true, at: Date.now() });
    const r = await mintDeviceKey();
    mintingRef.current = false;
    askingRef.current = false;
    if (r.ok) {
      // The corpus source changes with the key (the browse view is granted to
      // `authenticated`), so the cached probe answer has to be re-taken.
      setHasSession(true); // a key in hand — see the renewal branch below
      resetGatewayProbe();
      void probeGateway().then(setGateway);
      return;
    }
    console.warn('[glossary] device key mint failed:', r.reason, r.message);
    setKeyFailedOpen(true);
  }, []);

  // 'ask' → raise the dialog once; 'mint' → do it silently (consent on file).
  useEffect(() => {
    if (keyState === 'ask' && !askingRef.current) {
      askingRef.current = true;
      confirmDialog(
        COPY.glossaryDeviceKeyTitle,
        `${COPY.glossaryDeviceKeyBody}

${COPY.glossaryFreeAllowance}`,
        COPY.glossaryDeviceKeyAgree,
        () => {
          askingRef.current = false;
          void grantDeviceKey();
        },
        {
          cancelText: COPY.glossaryDeviceKeyNotNow,
          // NOT NOW raises the device-key card, a Modal of its own — after this
          // dialog's Modal has faded out (night pass 3, 2026-10-01). Raised at
          // once, iOS refused to present it over the closing dialog, and with
          // `visible` already true it never tried again: the guest sat on a
          // glossary that would not load, with no card and no way back in.
          // `askingRef` stays claimed through the wait so nothing re-asks.
          onCancel: afterDialogCloses(() => {
            askingRef.current = false;
            // NOT NOW writes NOTHING — "nothing was stored" has to be true.
            setDeclinedThisVisit(true);
          }),
        },
      );
    }
    if (keyState === 'mint' && !mintingRef.current) {
      mintingRef.current = true;
      void mintDeviceKey().then((r) => {
        mintingRef.current = false;
        if (r.ok) {
          /**
           * ⛔ SAY THE KEY IS HERE (bug hunt 2026-09-30). `mintDeviceKey` returns
           * ok WITHOUT minting when a session is already stored — which is the
           * normal case after the gateway's `sign_in_required` set hasSession
           * false over a session the client still holds (the cold-start anon
           * race). No auth event fires for a key that never changed, so
           * nothing flipped hasSession back and the screen sat in 'mint' for
           * the rest of the visit: keyReady false, the focus reload skipped.
           */
          setHasSession(true);
          resetGatewayProbe();
          void probeGateway().then(setGateway);
        } else {
          console.warn('[glossary] device key renewal failed:', r.reason, r.message);
          setKeyFailedOpen(true);
        }
      });
    }
  }, [keyState, grantDeviceKey]);

  /** True once it is safe to read the corpus: either the gateway is absent (the
   *  world as it was) or this device holds a key. */
  const keyReady = keyState === 'ready';

  /**
   * ⛔ A KEY THAT NEVER RESOLVES USED TO FREEZE THIS SCREEN (owner 2026-09-19:
   * "glossary is not loading in — stalled and froze").
   *
   * The corpus effect bails when the key is not ready, and its `finally`
   * cleared `loading` only `if (keyReady)` — so in the one case where the
   * screen has nothing to show, it also never stopped showing the spinner.
   * `unknown` is reachable and sticky: the gateway probe, the entitlement
   * read and the stored-consent read each hold it there, and a request that
   * hangs rather than fails holds it forever. The result is a dead screen
   * with no message and no retry.
   *
   * So: give it a deadline. If no decision arrives in KEY_WAIT_MS the screen
   * stops pretending to load and shows the error card it already has, which
   * carries a RETRY. 'ask' and 'declined' are excluded — those are decisions,
   * with their own UI, and are not stuck.
   */
  const keyStuck = useKeyTimeout(keyState);
  /** Which relation the corpus comes from, given what the probe found. */
  const table = corpusTable(keyFailedOpen ? 'absent' : (gateway ?? 'absent'));
  /** The SERVER counts the open when the gateway is live — the client must not
   *  also charge `glossary_consume()`, or a free week would be seven. */
  const serverMeters = !keyFailedOpen && gateway === 'deployed';
  /** Read inside callbacks that must not re-create when the meter changes. */
  const serverMetersRef = useRef(false);
  serverMetersRef.current = serverMeters;
  /**
   * Bumped when a metered read replaces a teaser with the real definition.
   *
   * ⚠️ WHY A COUNTER AND A MUTATION. Once `glossary_browse_v` is live, the
   * corpus carries a 120-character TEASER for anyone who is not a member, and
   * the full text arrives one term at a time through the gateway. Eight places
   * render `entry.definition` — the expanded row, the collapsed clamp, card
   * view, the popup, TermDetails, the share sheet, TTS — and threading a second
   * source through all eight is how one of them gets missed and quietly shows a
   * truncated definition as if it were the whole thing.
   *
   * So the entry object itself is patched, in place, and this counter (in
   * `rowExtraData`) tells the FlatList to repaint. Replacing the `entries` array
   * instead would rebuild the 26k-term link index on every definition opened.
   */
  const [defRev, setDefRev] = useState(0);
  /** Indirection to ensureDefinitions, which is declared further down but is
   *  needed by the popup handlers above it. Assigned during render; every
   *  caller runs from an event, long after that. */
  const ensureDefsRef = useRef<(ids: string[]) => void>(() => {});
  /** Forward handle to the metered read. The implementation needs the detail
   *  state, which is declared further down; the gate needs to CALL it from up
   *  here. A ref is the cheap way to cross that without reordering the screen. */
  const openViaGatewayRef = useRef<(id: string) => Promise<boolean>>(async () => true);

  // ---- GLOSSARY WEEKLY LOOKUP CAP (owner 2026-09-10) ----
  // Free / lapsed / guest get 14 definition OPENS per rolling week; academy is
  // unlimited. Gate on REAL standing (isMember), never caps — same rule as the
  // mistakes veil above. Signed-in free/lapsed count on the SERVER
  // (glossary_consume); anonymous guests count DEVICE-LOCAL. Waits for the first
  // entitlement read (`resolved`) so we never charge a member on first paint.
  // `meterKnown`, not `resolved && !isMember` (owner 2026-10-03 #1): that also
  // matched a paying member whose membership read FAILED, who was then capped,
  // clamped and locked like a free reader. See `memberGate` above.
  const capped = meterKnown;
  // …and once the gateway meters, even a guest is counted on the SERVER: they
  // hold a device key, so there is a uid to count against. 'local' is only for
  // the world before the gateway exists.
  const capMode: CapMode = entitlement === 'anonymous' && !serverMeters ? 'local' : 'server';
  // Terms already charged this SESSION — re-opening one is free (owner: a term
  // you already looked up this session doesn't cost again). Module level, per
  // reader (final round D, 2026-10-03): a per-mount ref forgot every term on
  // the next visit and charged it again. See SESSION_FALLBACK_CHARGED.
  const consumed = SESSION_FALLBACK_CHARGED;
  // Blocks a same-tick double-consume (two taps racing the async RPC).
  const gateOpeningRef = useRef(false);
  // HARD LOCK (owner 2026-09-10): once a capped user is out of weekly lookups the
  // glossary locks — the body is replaced by GlossaryLockView (no scroll/search/
  // lists), the only ways out are exit or membership. `resetAt` drives the
  // countdown. `lastViewedTermRef` = the term to reopen after they upgrade.
  const [locked, setLocked] = useState(false);
  // The lock stands aside while GET ACADEMY MEMBERSHIP hands over to the
  // Paywall (see lockOverlay); re-armed every time the Glossary regains focus.
  const [lockHandoff, setLockHandoff] = useState(false);
  // Every popup → Paywall hand-off here (the lock, the topic gate) goes through
  // the shared useModalHandoff (pattern P5, 2026-10-02): it waits out the
  // popup's fade, holds the dialog queue, runs once and is dropped on unmount.
  const paywallHandoff = useModalHandoff();
  const isFocused = useIsFocused();
  // Intros (owner 2026-10-09): the Glossary welcome first; "Our Commitment to
  // You" once, after ~4 minutes of first-time Glossary use (see below). Both hold behind
  // the device-key decision and the weekly lock, and never stack (one root
  // Modal at a time — iOS refuses the second).
  const introHold = keyState !== 'ready' || locked;
  const glossaryIntro = useScreenIntro('glossary', false, introHold);
  const commitmentReached = useGlossaryUseReached(isFocused && !introHold && !glossaryIntro.owed);
  useFocusEffect(
    useCallback(() => {
      setLockHandoff(false);
    }, []),
  );
  const [resetAt, setResetAt] = useState<number | null>(null);
  // The weekly limit the meter itself reported when the lock went up (owner
  // ruling 2026-12-02): the lock card says "all N" from the server's answer
  // when it has one; null = not known, and the card uses the app's constant.
  const [lockLimit, setLockLimit] = useState<number | null>(null);
  const lastViewedTermRef = useRef<string | null>(null);
  /**
   * This reader's weekly count as last REPORTED by the meter itself — the
   * focus status read, a fallback consume, or a metered gateway read. Only
   * ever a number the meter answered; null until one has (and after a reader
   * change). The cross-link warning (owner 2026-10-04) says "You have N left
   * this week" only from this, never from a guess.
   */
  const meterCountRef = useRef<{ used: number; limit: number } | null>(null);

  /** Charge one lookup before revealing a definition. Returns false when a
   *  capped user is out of lookups — the glossary LOCKS and the caller does NOT
   *  open the term. Members / dev / pre-resolve always pass free. */
  const gateDefinitionOpen = useCallback(
    async (id: string): Promise<boolean> => {
      // ⚠️ WHEN THE SERVER METERS, THE CLIENT MUST NOT. The gateway RPC counts
      // the open itself; charging glossary_consume() here as well would make a
      // free week seven definitions instead of fourteen. The metered read
      // happens HERE rather than after the row opens, so a refusal stops the
      // open instead of revealing an empty row and then locking.
      if (serverMeters) return openViaGatewayRef.current(id);
      if (!capped) return true;
      if (consumed.has(id)) return true; // already looked up this session
      /**
       * ⛔ 'absent' MAY ONLY HAVE BEEN A SLOW PROBE (hunt 6, 2026-10-03). The
       * probe answers 'absent' for a transient fault too (a stall past its 8 s,
       * a dropped link) and does not cache it — but this screen kept that answer
       * for the whole visit. With the gateway live, every open then charged
       * glossary_consume() and showed only the browse view's 120-character
       * teaser as the definition: a lookup spent, the full text never fetched,
       * and a term already read this session through the gateway paid again.
       * Ask once more before charging the fallback meter; a gateway that is
       * there takes the open (one charge, the full text, the session cache).
       * Not after a failed key mint — that reader has no key to read it with.
       */
      if (!keyFailedOpen && (await probeGateway()) === 'deployed') {
        setGateway('deployed');
        return openViaGatewayRef.current(id);
      }
      if (gateOpeningRef.current) return false; // a consume is in flight — ignore the double-tap
      gateOpeningRef.current = true;
      // The reset must be unconditional (network audit 2026-09-11). consumeGlossary
      // fails open today, but if it ever threw, this flag stayed true and EVERY
      // later tap returned false — the glossary would silently stop opening terms
      // for the rest of the session with no error anywhere.
      let u: Awaited<ReturnType<typeof consumeGlossary>>;
      try {
        u = await consumeGlossary(capMode);
      } finally {
        gateOpeningRef.current = false;
      }
      if (u.unavailable) {
        // Server/store unreachable or SQL not yet deployed → fail open: allow,
        // and don't re-hit it for this term again this session.
        consumed.add(id);
        lastViewedTermRef.current = id;
        return true;
      }
      meterCountRef.current = { used: u.used, limit: u.limit };
      if (!u.allowed) {
        // Out of lookups → LOCK the glossary (owner 2026-09-10). Don't open.
        setResetAt(u.windowStart != null ? u.windowStart + GLOSSARY_WEEK_MS : null);
        setLockLimit(u.limit);
        setLocked(true);
        return false;
      }
      consumed.add(id);
      lastViewedTermRef.current = id; // where they were last located (for post-upgrade return)
      warnUsage(u.used, u.limit);
      return true;
    },
    [capped, capMode, serverMeters, keyFailedOpen],
  );

  const listRef = useRef<FlatList<Entry>>(null);
  // Multiple simultaneous expansions in list view (user request 2026-07-18);
  // `focusedId` = the most-recently opened term (drives scroll + view-toggle).
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, EntryDetail>>({});
  // SYNCHRONOUS mirror of `details`. The metered gateway read fills a term's
  // detail and the caller then runs the legacy fetch in the SAME tick — reading
  // `details` there would still see the old object and re-fetch from `glossary`,
  // which after the revokes is a 42501 that would paint a retry button over a
  // row that already has its content. Merge, never replace: entries are only
  // ever added, so a render landing mid-write cannot drop one.
  const detailsRef = useRef<Record<string, EntryDetail>>({});
  detailsRef.current = { ...detailsRef.current, ...details };
  /**
   * ⛔ WHICH READER A READ BELONGS TO (bug hunt 2026-10-01, pass 1). Bumped by
   * the reader-change effect below when it blanks the last reader's text. A
   * metered read or a detail read still in flight across a sign-out / account
   * switch used to land AFTER that blank and put the previous reader's text
   * back: a free reader's paid full definition (or a member's unmasked Common
   * Mistakes) shown — and cached as "already read, free" — for the next
   * person on the phone. Every async read checks this before it writes.
   */
  const readerGenRef = useRef(0);
  const putDetail = useCallback((id: string, d: EntryDetail) => {
    detailsRef.current = { ...detailsRef.current, [id]: d };
    setDetails((prev) => ({ ...prev, [id]: d }));
  }, []);
  // [72] (2026-09-07): ids whose detail fetch FAILED. Without this the expanded
  // row / popup sat on "Loading…" forever after a transient failure, with no
  // error and no retry the user could see.
  const [detailErrs, setDetailErrs] = useState<Record<string, true>>({});
  /**
   * ⛔ A FAILED METERED READ LEAVES THE OPENING ON SCREEN — SAY SO (hunt 8,
   * 2026-10-03; the term popup's `partial` note, here on the screen). For
   * anyone who is not a member the row holds the browse view's 120-character
   * opening; when the gateway read faults the term still opens (fail open),
   * and that opening showed as the whole definition with nothing to say it was
   * cut — after a timed-out read for the rest of the session, since that term
   * is not re-sent (owner 2026-10-03 #2). id → which note; cleared by a good
   * read and by a reader change.
   */
  const [shortRead, setShortRead] = useState<Record<string, 'unanswered' | 'other'>>({});
  // Term media (glossary_media): id → first image URL. Drives the media icon
  // next to a term and the in-definition image (user request 2026-07-18).
  const [mediaById, setMediaById] = useState<Record<string, string>>({});
  const [mediaPopup, setMediaPopup] = useState<string | null>(null); // URL shown in the tap-to-close viewer
  useEffect(() => {
    // Non-fatal: a failed load leaves the map empty (no icons) and is NOT
    // session-cached, so the next Glossary open retries it (B-176).
    loadAllGlossaryMedia()
      .then(setMediaById)
      .catch(() => {
        /* terms simply render without a media icon */
      });
  }, []);
  // Equations & Formulas (user request 2026-07-26): id → symbolic/words for any
  // term that carries a formula. Loaded once, isolated + non-fatal (see
  // loadAllGlossaryFormulas) so a missing column-grant never breaks the corpus.
  const [formulaById, setFormulaById] = useState<Record<string, { symbolic: string; words: string | null }>>({});
  useEffect(() => {
    // Waits for the device key for the same reason the corpus does: without one
    // the read is a guaranteed 42501 once the revokes land.
    if (!keyReady) return;
    // Non-fatal: a failed load (incl. the column-grant 403) leaves the map
    // empty and is NOT session-cached, so the next Glossary open retries (B-176).
    loadAllGlossaryFormulas(table)
      .then(setFormulaById)
      .catch(() => {
        /* the Equations & Formulas filter simply shows no terms */
      });
  }, [keyReady, table]);
  // Flagged terms (Booth 2026-07-18): ONE list shared with Flashcards and the
  // custom "Flagged" dashboard topic — lives in features/flags/flaggedStore
  // (same ape:glossaryFavs key, so previously starred terms carry over).
  const bookmarks = useBookmarks('glossary');
  // ★ Custom list (starred) — its own per-term toggle (user request 2026-07-18).
  const starred = useTermList('starred');
  // Self-retiring hint: "click term to expand" — hides after 2 expands, for
  // the first 5 glossary opens app-wide (lib/coachMark.ts).
  const coach = useCoachMark('ape:coach:glossary', 2);
  const recent = useRecentTerms();
  // Its stored copy could not be read (hunt 12, K2): the Recent views say so
  // rather than "Nothing yet" — the history is still on the phone, unread.
  const recentUnreadable = useRecentTermsUnreadable();
  // Held filter chip → internal list of just that set's terms, like Flashcards
  // (user request 2026-07-22). kind picks which set the rows come from.
  const [termListModal, setTermListModal] = useState<{ title: string; kind: 'bookmark' | 'starred' | 'recent'; bookmarkCtx?: string } | null>(null);
  // Single bookmark popup (redesign, user request 2026-07-25): ONE modal that
  // shows the SELECTED context's bookmarked terms up top and an "other lists"
  // switcher below. Defaults to the glossary's own bookmark list; switching a
  // context swaps the terms shown. Replaces the old two-level bmPicker flow.
  const [bmOpen, setBmOpen] = useState(false);
  const [bmCtx, setBmCtx] = useState('glossary');
  const [bmContexts, setBmContexts] = useState<{ ctx: string; count: number }[]>([]);
  // Baseline membership of the CURRENTLY-selected list, captured when the popup
  // opens or the selected list changes — confirm-on-close compares against it to
  // count how many shown terms were removed (task 4).
  const bmBaseline = useRef<ReadonlySet<string>>(new Set());
  const bmBookmarks = useBookmarks(bmCtx);
  const pickedBookmarks = useBookmarks(termListModal?.bookmarkCtx ?? 'glossary');
  // The stored copies could not be read (hunt 13, K2 — the Recent rule, hunt
  // 12): the Custom / Bookmarks views say so rather than "No terms yet". The
  // saved lists are untouched (the store never writes over an unread copy).
  const starredUnreadable = useTermListUnreadable('starred');
  const bookmarksUnreadable = useBookmarksUnreadable('glossary');
  const bmUnreadable = useBookmarksUnreadable(bmCtx);
  const pickedBookmarksUnreadable = useBookmarksUnreadable(termListModal?.bookmarkCtx ?? 'glossary');
  const topicsById = useMemo(() => new Map(topics.map((t) => [t.id, t.name])), [topics]);
  const ctxName = (ctx: string) =>
    ctx === 'glossary' ? 'Glossary' : ctx === 'flagged' ? 'My Custom List' : topicsById.get(ctx) ?? 'Topic';

  // null = refused (the saved list could not be read; flaggedStore raised the
  // shared notice) — the row must not flash as if it worked (night pass 2).
  const toggleFav = useCallback((id: string) => toggleBookmark('glossary', id), []);

  // Share a term — opens the SHARE HUB (owner spec 2026-08-06): section toggles,
  // text/image/copy, and multi-term selection from lists/related. The actual
  // handler (shareTerm) lives further down, once entryById and termIndex are in scope.
  const [sharePayload, setSharePayload] = useState<ShareTermPayload | null>(null);

  // On the shared safe store (evening hunt 1, 2026-10-02): an open before the
  // list has loaded, or after a read that failed, no longer writes a one-term
  // list over the stored history. See recentTerms.ts.
  const recordRecent = useCallback((id: string) => {
    void recordRecentTerm(id);
  }, []);

  /**
   * The METERED read. One RPC returns the definition, every detail field the
   * two legacy queries used to fetch, and this week's count — the server
   * charges it, and refuses when the allowance is gone.
   *
   * Returns false ONLY for a refusal that must stop the term from opening.
   * Everything else FAILS OPEN and leaves the legacy path to fill the detail:
   * a reader must never lose the glossary because the gateway had a bad minute.
   */
  const readViaGateway = useCallback(
    async (id: string): Promise<boolean> => {
      const gen = readerGenRef.current;
      // Through the SESSION cache (evening hunt 2, 2026-10-02): this screen's
      // own memory is per visit, so a term read on an earlier visit — or in a
      // lab/calculator popup — used to be charged again. A cached answer is
      // not a new charge, so it does not repeat the allowance heads-up.
      const fresh = !sessionDefinition(id, isMember);
      const r = await readDefinitionOnce(id, isMember);
      // The reader changed while this was out: it was the last reader's read.
      if (gen !== readerGenRef.current) return false;
      if (r.state === 'ok') {
        const { used, lim, window_start, ...detail } = r.row;
        putDetail(id, detail as unknown as EntryDetail);
        // The real definition replaces the teaser everywhere at once (see defRev).
        const entry = entryByIdRef.current.get(id);
        if (entry && r.row.definition && r.row.definition !== entry.definition) {
          entry.definition = r.row.definition;
          setDefRev((n) => n + 1);
        }
        setDetailErrs((prev) => {
          if (!prev[id]) return prev;
          const next = { ...prev };
          delete next[id];
          return next;
        });
        setShortRead((prev) => {
          if (!prev[id]) return prev;
          const next = { ...prev };
          delete next[id];
          return next;
        });
        lastViewedTermRef.current = id;
        // The meter's own count, for the cross-link warning (a cached read
        // carries the count from when it was charged, so only a fresh one).
        if (fresh && typeof used === 'number' && typeof lim === 'number') meterCountRef.current = { used, limit: lim };
        /**
         * ⛔ THE HEADS-UP IS FOR A KNOWN NON-MEMBER ONLY (hunt 12, 2026-10-04;
         * K3, owner 2026-10-03 #1). The server sends the week's count with any
         * read it metered, and this raised "Weekly glossary limit … Academy
         * membership makes the glossary unlimited" off that count alone — to a
         * learner whose membership is still being checked or could not be
         * confirmed. The refusal below already refuses to say "limit reached"
         * or sell to that reader; the heads-up now follows the same rule
         * (`meterKnown`, exactly as the fallback meter, which only ever runs
         * when `capped`).
         */
        if (fresh && meterKnown && typeof used === 'number' && typeof lim === 'number') warnUsage(used, lim);
        return true;
      }
      if (r.fault === 'limit-reached') {
        // Not while the membership is unconfirmed (owner 2026-10-03 #1): no
        // "limit reached" lock and no upsell to a learner who may have paid.
        // The term still does not open — say so honestly instead.
        // Only 'checking' is "still being checked" (final round D, 2026-10-03):
        // an 'open' gate the server refuses (a refund the client has not seen
        // yet) said "still being checked" here while the popup said
        // MEMBERSHIP_NOT_CONFIRMED. Both now say the same honest thing.
        if (!meterKnown) {
          const checking = memberGate === 'checking';
          notify(
            checking ? 'Checking your account…' : 'Membership not confirmed',
            checking ? 'Your account is still being checked. Try this term again in a moment.' : MEMBERSHIP_NOT_CONFIRMED,
          );
          return false;
        }
        // Same lock as the device-local meter, driven by the server's count.
        const st = await getGlossaryStatus('server');
        if (!st.unavailable) meterCountRef.current = { used: st.used, limit: st.limit };
        setResetAt(!st.unavailable && st.windowStart != null ? st.windowStart + GLOSSARY_WEEK_MS : null);
        setLockLimit(st.unavailable ? null : st.limit);
        setLocked(true);
        return false;
      }
      if (r.fault === 'sign-in-required') {
        // The key was purged (or never took). Drop back to the state machine,
        // which mints a new one under the consent already on file.
        setHasSession(false);
        return false;
      }
      // 'not-deployed' / 'denied' / 'error' → let the legacy detail fetch try.
      // A member's browse row is already whole, and 'not-deployed' reads the
      // legacy table's full text; anyone else is left with the opening.
      if (!isMember && r.fault !== 'not-deployed') {
        const note = r.fault === 'error' && sessionChargeUnanswered(id) ? 'unanswered' : 'other';
        setShortRead((prev) => (prev[id] === note ? prev : { ...prev, [id]: note }));
      }
      return true;
    },
    [putDetail, isMember, meterKnown, memberGate],
  );
  // In-flight metered reads, keyed by term (bug hunt 2026-09-29). Every gateway
  // call CHARGES a weekly lookup, and `detailsRef` only fills once the first
  // read lands — so a double-tap on a row/card used to spend two or three
  // lookups on one term. A second tap now shares the pending read.
  const gatewayInFlightRef = useRef<Map<string, Promise<boolean>>>(new Map());
  const openViaGateway = useCallback(
    (id: string): Promise<boolean> => {
      /**
       * Already read THROUGH THE GATEWAY this session — free. ⛔ Not merely "has
       * a detail" (hunt 7, 2026-10-03): an unmetered cross-link hop (since
       * 2026-10-04 only for a reader who is not metered) fills the detail from glossary_study_v, which carries no definition —
       * the row still holds the browse view's 120-character teaser. A free
       * reader who hopped to a term and later opened it was then never sent
       * the metered read: the teaser showed as the whole definition, silently,
       * for the rest of the visit. A member's browse text is already whole.
       */
      if (detailsRef.current[id] && (isMember || sessionDefinition(id, isMember))) return Promise.resolve(true);
      const pending = gatewayInFlightRef.current.get(id);
      if (pending) return pending;
      const p: Promise<boolean> = readViaGateway(id).finally(() => {
        // Only its own entry: the map is replaced on a reader change, and a
        // new reader's read of the same term must not be dropped from it.
        if (gatewayInFlightRef.current.get(id) === p) gatewayInFlightRef.current.delete(id);
      });
      gatewayInFlightRef.current.set(id, p);
      return p;
    },
    [readViaGateway, isMember],
  );
  openViaGatewayRef.current = openViaGateway;

  /** Set below, once the definition refs exist: corrects a changed definition
   *  from an opened term's live read (owner 2026-11-10). */
  const correctSavedDefRef = useRef<(id: string, definition: string | null) => void>(() => {});
  const fetchDetails = useCallback(
    async (id: string) => {
      if (detailsRef.current[id]) return;
      const gen = readerGenRef.current;
      /**
       * ⛔ `glossary_study_v`, NOT `glossary` / `glossary_full_v`.
       *
       * VERIFIED ON THE LIVE PROJECT 2026-09-20: neither `public.glossary` nor
       * `public.glossary_full_v` grants SELECT to `anon` OR `authenticated` —
       * both return 42501. This is the only path that fills a term's detail
       * body, and the cross-link hop (`hopToLinked`) calls it directly — an
       * UNMETERED reader's hop (a member, 'checking' / 'unconfirmed') must not
       * spend a lookup; a metered reader's hop is charged first, by choice
       * (owner ruling 2026-10-04, see `openLinked`). The free
       * route WAS those two direct table reads, so when the grants went, every
       * cross-link hop became "Couldn't load details — tap to retry"
       * permanently, for members and free users alike, with a retry button
       * that re-ran the same denied query. Cross-links are on by default.
       *
       * `glossary_study_v` is granted to both roles, carries every field this
       * needs INCLUDING common_mistakes, and already applies the free/member
       * mask through `has_academy_access()` inside the view — so this is one
       * query where there used to be two, with the same visibility rules.
       *
       * ⚠️ It keys on `glossary_id`, not `id`, and joins the topic rows: 353
       * of 26,831 terms have more than one row. Hence limit(1).maybeSingle()
       * rather than single(), which would throw for those.
       */
      // ⛔ BOUNDED (full-app run 2, 2026-10-01). [72] below only reaches the
      // retry for a read that ANSWERS; a stalled one never did, so the
      // expanded row / popup sat on "Loading…" for good with no retry. A stall
      // now reads as the failure it is.
      const data = await readStudyDetail(id);
      if (gen !== readerGenRef.current) return; // the last reader's detail
      // [72]: mark the failure so the row can offer a retry instead of "Loading…".
      if (!data) {
        setDetailErrs((prev) => ({ ...prev, [id]: true }));
        return;
      }
      setDetailErrs((prev) => {
        if (!prev[id]) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
      // common_mistakes now rides along in the same masked row — the separate
      // glossary_full_v query it used to need is gone with the grant.
      putDetail(id, data as unknown as EntryDetail);
      correctSavedDefRef.current(id, (data as { definition?: string | null }).definition ?? null);
    },
    [putDetail],
  );

  /** [72]: clear the failure marker and try the detail fetch again. Re-fetching
   *  costs nothing extra — the gate already charged this term when it opened. */
  const retryDetails = useCallback(
    (id: string) => {
      setDetailErrs((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      void fetchDetails(id);
    },
    [fetchDetails],
  );

  const expandedIdsRef = useRef(expandedIds);
  expandedIdsRef.current = expandedIds;
  const toggleExpand = useCallback(
    async (id: string) => {
      const isOpen = expandedIdsRef.current.has(id);
      if (isOpen) {
        // Collapsing is always free; others stay open.
        setExpandedIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
        if (focusedId === id) setFocusedId(null);
        return;
      }
      // Opening = a lookup. A capped user out of lookups is stopped here.
      if (!(await gateDefinitionOpen(id))) return;
      setExpandedIds((prev) => {
        const next = new Set(prev);
        next.add(id);
        return next;
      });
      setFocusedId(id);
      recordRecent(id); // opening a term counts as "viewed"
      // The first term a reader ever opens retires the hint for good (owner
      // 2026-11-20): the old "expand ×2 on five visits" rule left it parked
      // under the list long after the lesson was learned.
      coach.retire();
      void fetchDetails(id);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [focusedId, recordRecent, fetchDetails, gateDefinitionOpen],
  );

  // ---- FEATURE 1 (Booth kickoff 2026-07-10): in-definition cross-links ----
  // Link-opened terms show in the POPUP with a back trail; each trail entry
  // remembers its popup scroll offset, so unwinding returns the reader to
  // exactly where they were. The popup lives INSIDE this screen (no stack
  // pushes) — the list/scroll position beneath is untouched by design, and the
  // STUDY-tab nav rules stay unviolated.
  const [popupTrail, setPopupTrail] = useState<{ id: string; offset: number }[]>([]);

  /** Is a definition open right now — an expanded row in LIST view, or the
   *  card popup in CARDS view? Both are "expanded and viewed" to a reader.
   *  Declared here because popupTrail is, and the search field reads it. */
  const anyExpanded = expandedIds.size > 0 || popupTrail.length > 0;
  // Filter-chip acknowledgement (owner 2026-10-23). While a CARD popup hides
  // the filter row the flash is held, and plays once when the row is back.
  const [ack, setAck] = useState<{ fav: number; custom: number }>({ fav: 0, custom: 0 });
  const pendingAck = useRef<'fav' | 'custom' | null>(null);
  const rowHiddenRef = useRef(false);
  rowHiddenRef.current = popupTrail.length > 0;
  const ackList = useCallback((k: 'fav' | 'custom') => {
    if (rowHiddenRef.current) {
      pendingAck.current = k;
      return;
    }
    setAck((a) => ({ ...a, [k]: a[k] + 1 }));
  }, []);
  useEffect(() => {
    if (popupTrail.length > 0 || pendingAck.current == null) return;
    const k = pendingAck.current;
    pendingAck.current = null;
    setAck((a) => ({ ...a, [k]: a[k] + 1 }));
  }, [popupTrail.length]);
  // …and the Bookmarks icon turns purple for 0.4 s (owner 2026-10-26).
  const favLit = useAckTint(ack.fav);
  // "Our Commitment to You" (owner 2026-10-09): once the ~4 minutes are
  // reached it waits for the reader to CLOSE their next definition — a natural
  // pause, never in the middle of a lookup or on the way somewhere else.
  const openDefs = expandedIds.size + (popupTrail.length > 0 ? 1 : 0);
  const prevOpenDefsRef = useRef(openDefs);
  const [closedAfterReached, setClosedAfterReached] = useState(false);
  useEffect(() => {
    if (commitmentReached && openDefs < prevOpenDefsRef.current) setClosedAfterReached(true);
    prevOpenDefsRef.current = openDefs;
  }, [openDefs, commitmentReached]);
  const commitmentIntro = useScreenIntro('commitment', false, introHold || glossaryIntro.owed || !closedAfterReached);
  // First tap on CUSTOM STUDY LIST explains it (owner 2026-10-15). Held until
  // that filter is on and behind the welcome sheet. "Our Commitment" stays owed
  // for ~4 minutes of reading, so only its being ON SCREEN holds this one.
  const customIntro = useScreenIntro('glossaryCustom', false, introHold || filter !== 'custom' || glossaryIntro.owed || commitmentIntro.visible);
  const [chooser, setChooser] = useState<string[] | null>(null); // ambiguous sense ids
  const popupScrollRef = useRef<ScrollView>(null);
  const popupScrollY = useRef(0);
  // Set true when a term LINK is tapped, so the body's tap-to-go-back handler
  // (which also fires) skips the back and lets the link navigate FORWARD instead
  // (Booth 2026-07-11). Auto-clears as a safety net.
  const suppressBack = useRef(false);

  /** Open a term in the popup as the trail ROOT (card tap / list-link first hop). */
  // Only the LATEST root open lands (bug hunt 2026-09-30, pass 2): tap card A
  // (slow read), then card B (fast) — A's read used to arrive last and replace
  // B on screen. A still counts as read (its detail is cached, re-opening it is
  // free); it just no longer jumps in over the term the reader picked after it.
  const openSeqRef = useRef(0);
  const registerCoach = coach.retire; // first open retires the hint (owner 2026-11-20)
  const openPopupRoot = useCallback(
    async (id: string) => {
      const seq = ++openSeqRef.current;
      if (!(await gateDefinitionOpen(id))) return; // opening = a lookup
      if (seq !== openSeqRef.current) return;
      recordRecent(id);
      registerCoach();
      void fetchDetails(id);
      ensureDefsRef.current([id]); // a cross-link hop may never have been on screen
      popupScrollY.current = 0;
      setPopupTrail([{ id, offset: 0 }]);
    },
    // ⛔ `coach.registerAction`, NOT `coach` (pass 2): useCoachMark returns a
    // fresh object every render, which re-created this callback every render —
    // and with it the return-to-term effect below, which re-read AsyncStorage
    // on every keystroke and every repaint of this screen.
    [recordRecent, registerCoach, fetchDetails, gateDefinitionOpen],
  );

  /** The hop itself: remember where we are, then push the new term on the
   *  trail. Updates "last viewed" so a post-upgrade return lands on this term.
   *  Charges nothing — every caller has already decided what the hop costs. */
  const hopToLinked = useCallback(
    (id: string) => {
      openSeqRef.current += 1; // a root open still in flight must not land over this hop
      lastViewedTermRef.current = id;
      ensureDefsRef.current([id]); // hopped-to term may never have been rendered
      setChooser(null);
      recordRecent(id);
      void fetchDetails(id);
      setPopupTrail((t) => {
        if (t.length === 0) return [{ id, offset: 0 }];
        const held = { ...t[t.length - 1], offset: popupScrollY.current };
        return [...t.slice(0, -1), held, { id, offset: 0 }];
      });
      popupScrollY.current = 0;
    },
    [recordRecent, fetchDetails],
  );

  /** A METERED hop: charged exactly like any other open (gateDefinitionOpen →
   *  the gateway read, or the fallback meter), and only the LATEST open lands
   *  (openSeqRef, as openPopupRoot). A refusal leaves the trail as it was —
   *  the existing limit-reached handling (the lock) is already going up. */
  const openLinkedMetered = useCallback(
    async (id: string) => {
      const seq = ++openSeqRef.current;
      if (!(await gateDefinitionOpen(id))) return;
      if (seq !== openSeqRef.current) return;
      hopToLinked(id);
    },
    [gateDefinitionOpen, hopToLinked],
  );

  // ⛔ ONE ASK, ONE CHARGE (K11). A same-frame double tap on a link — or a tap
  // on a second link while the first dialog is up — must not raise two
  // dialogs; claimed synchronously, released by the dialog's own answer.
  // The latch then holds the charged open itself, so it runs once.
  const crossLinkAskingRef = useRef(false);
  const crossLinkLatch = useInFlightLatch();

  /**
   * Follow a cross-link (owner ruling 2026-10-04, replacing the free hop of
   * 2026-09-10): "before opening the crosslinked other glossary term from the
   * link in the description, warn that opening the new term link will count as
   * another credit. the user can decide then to close or go to the other term
   * and use the credit."
   *
   * - Not metered (a member; 'checking' / 'unconfirmed', owner 2026-10-03 #2):
   *   the old free hop — no dialog, no charge.
   * - Metered, term already opened this session: free, no dialog; it opens
   *   through the session cache (full text, nothing charged).
   * - Metered, week known to be used up: straight to the lock, no dialog.
   * - Otherwise: ask. Cancel changes nothing; Open charges and shows the full
   *   definition. The dialog is the house confirmDialog; this popup is an
   *   in-tree overlay, not a Modal, so there is no Modal-over-Modal (K10).
   */
  const openLinked = useCallback(
    (id: string) => {
      const metered = meterKnown && (serverMeters || capped);
      // A sent-but-never-answered term is not "already opened" (2026-10-04):
      // it is read again now, and one that never reached the server would be
      // charged — so the reader is asked first, like any new term.
      const alreadyOpened =
        sessionDefinition(id, isMember) != null ||
        (!serverMeters && SESSION_FALLBACK_CHARGED.has(id));
      const left = lookupsLeft(meterCountRef.current);
      const plan = crossLinkPlan({ metered, alreadyOpened, left });
      if (plan === 'free-hop') {
        hopToLinked(id);
        return;
      }
      if (plan !== 'ask') {
        void crossLinkLatch.run(() => openLinkedMetered(id)).catch(() => {});
        return;
      }
      if (crossLinkAskingRef.current || crossLinkLatch.busy()) return;
      crossLinkAskingRef.current = true;
      const term = entryByIdRef.current.get(id)?.term ?? 'this term';
      confirmDialog(
        crossLinkTitle(term),
        crossLinkBody(left),
        CROSS_LINK_OPEN,
        () => {
          void crossLinkLatch
            .run(() => openLinkedMetered(id))
            .catch(() => {})
            .finally(() => {
              crossLinkAskingRef.current = false;
            });
        },
        {
          cancelText: CROSS_LINK_CANCEL,
          // Cancel / scrim / BACK: nothing charged, nothing moved.
          onCancel: () => {
            crossLinkAskingRef.current = false;
          },
        },
      );
    },
    [meterKnown, serverMeters, capped, isMember, hopToLinked, openLinkedMetered, crossLinkLatch],
  );

  /** One link tap: single sense → open; multiple senses → chooser. Marks the
   *  body-back handler to skip this tap (link goes forward, not back). */
  const onLinkPress = useCallback(
    (ids: string[]) => {
      suppressBack.current = true;
      setTimeout(() => {
        suppressBack.current = false;
      }, 350);
      if (ids.length === 1) openLinked(ids[0]);
      else setChooser(ids);
    },
    [openLinked],
  );

  /** Open the audio lab for a glossary action. Only READY terms surface actions
   *  (getLearningProfile), and every current action opens its live lab screen;
   *  HarmonicLab is a RootStack route, reached from this nested Glossary by
   *  letting the navigate bubble to the root navigator. */
  const onLabAction = useCallback(
    (action: GlossaryAction) => {
      (navigation as unknown as { navigate: (name: string) => void }).navigate(action.route);
    },
    [navigation],
  );

  /** Open the Calc Lab workspace that computes an equation term (owner
   *  2026-08-07). CalcWorkspace is a RootStack route taking { id }; letting the
   *  navigate bubble from this nested Glossary reaches the root navigator. */
  const onOpenCalc = useCallback(
    (workspaceId: string) => {
      (navigation as unknown as { navigate: (name: string, params?: object) => void }).navigate(
        'CalcWorkspace',
        { id: workspaceId },
      );
    },
    [navigation],
  );
  /** The same, from inside the term popup: its body is the tap-to-go-back
   *  handler, so a Σ tap marks itself the way a term link does (onLinkPress)
   *  and the hop the reader is on is still there when they come back. */
  const popupOpenCalc = useCallback(
    (workspaceId: string) => {
      suppressBack.current = true;
      setTimeout(() => {
        suppressBack.current = false;
      }, 350);
      onOpenCalc(workspaceId);
    },
    [onOpenCalc],
  );

  /** Unwind one hop (back pill / tap on popup body); closes at the root. A tap
   *  that hit a term link is suppressed so the link navigates forward instead. */
  const popupBack = useCallback(() => {
    if (suppressBack.current) {
      suppressBack.current = false;
      return;
    }
    setChooser(null);
    setPopupTrail((t) => t.slice(0, -1));
  }, []);

  const popupTop = popupTrail.length > 0 ? popupTrail[popupTrail.length - 1] : null;

  // Restore the remembered scroll offset when unwinding to a previous term.
  useEffect(() => {
    if (!popupTop) return;
    const y = popupTop.offset;
    requestAnimationFrame(() => popupScrollRef.current?.scrollTo({ y, animated: false }));
  }, [popupTop?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [selTopicId, setSelTopicId] = useState<string | null>(presetTopicId ?? null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      // Recently-viewed hydrates via recentTerms (the shared safe store) and
      // flagged terms via flaggedStore (shared with Flashcards — Booth 2026-07-18).
      AsyncStorage.getItem(TTS_MODE_KEY)
        .then((v) => {
          if (alive && v != null) setTtsBeg(v === '1');
        })
        .catch(() => {
          /* TTS mode just stays at its default */
        });
      (async () => {
        try {
          if (alive) setLoadError(false);
          // ⚠️ NOTHING is read until this device is allowed to read it. Before
          // the consent is given (or while the probe is still out), every query
          // below would be a guaranteed 42501 once the revokes land — and the
          // guest would see "check your connection" over a perfectly good one.
          // The screen stays in its loading state behind the dialog.
          if (!keyReady) {
            // …until the key is STUCK (pass 2). keyStuck promised "the error
            // card it already has, which carries a RETRY", but only `loading`
            // was cleared here — so the empty list said "No results for All.
            // Try a shorter word" to someone who had searched for nothing,
            // with no retry. Say it is a load problem.
            if (alive && keyStuck) setLoadError(true);
            return;
          }
          // Full corpus — session-cached (owner 2026-08-10): downloads once per
          // app session, so re-focusing the Glossary is instant instead of
          // re-paging ~22.7k rows every visit.
          //
          // ⛔ SAY SO WHEN THE CACHE IS GONE (owner 2026-09-22 freeze report).
          // On a re-focus `loading` is already false, so a dropped cache re-paged
          // the whole corpus with the OLD list still on screen and nothing
          // responding — the app looked frozen rather than busy. This is a
          // no-op on the normal cache hit, which is the common path.
          //
          // PERF (2026-10-03): STARTED FIRST, AND PAINTED THE MOMENT IT LANDS.
          // It used to start only after the lock check AND the topic-list read
          // had both come back — two server round trips (the topic read alone
          // may take its full 10 s deadline on a bad link) in front of the
          // device copy, which on a cold open is a local read. The load now
          // overlaps both; the list still waits for the LOCK decision (so a
          // reader out of lookups never sees it drawn before the lock), but no
          // longer for the topic chip.
          if (alive && corpusNeedsLoad(table)) setLoading(true);
          let lockDecided!: () => void;
          const lockKnown = new Promise<void>((resolve) => (lockDecided = resolve));
          const corpus = Promise.all([loadAllEntries(table), lockKnown]).then(([all]) => {
            if (!alive) return;
            setEntries(all);
            refreshOfflineStats();
            setLoading(false); // keyReady is true on this path
          });
          // Awaited at the end of this block (its failure lands in the catch);
          // this only stops it reading as unhandled while the reads below run.
          corpus.catch(() => {});
          // GLOSSARY LOCK (owner 2026-09-10): detect whether a capped user is out
          // of weekly lookups → show the lock card. The corpus STILL loads so the
          // lock sits over a real, dimmed glossary ("full screen lock over a
          // dimmed glossary"). Re-entering from a menu while locked lands here too.
          if (capped) {
            const st = await getGlossaryStatus(capMode);
            if (!alive) return;
            meterCountRef.current = st.unavailable ? null : { used: st.used, limit: st.limit };
            if (!st.unavailable && !st.allowed) {
              setResetAt(st.windowStart != null ? st.windowStart + GLOSSARY_WEEK_MS : null);
              setLockLimit(st.limit);
              setLocked(true);
            } else {
              setLocked(false);
            }
          } else {
            setLocked(false); // member / dev / pre-resolve is never locked
          }
          lockDecided();
          // ⛔ BOUNDED (full-app run 2, 2026-10-01). The corpus load used to wait
          // on this (it no longer does — perf hunt 2026-10-03), so a STALLED topic read (not a failed one) held the whole
          // Glossary on its loading card — the device copy included, which is
          // the cruise-ship case it exists for. A stall now just leaves the
          // topic chip empty for this visit, as a failed read already did.
          const [{ data: topicRows }] = await Promise.all([
            // TOPIC filter = the LIVE v3 curriculum only (owner 2026-08-06). The
            // old query pulled ALL achievements (v2 + v3 + draft), so the list was
            // a mix and many rows resolved to the wrong/empty curriculum.
            softDeadline<{ data: unknown[] | null }>(
              async () => ({
                data: (
                  await supabase
                    .from('achievements')
                    .select('id, name, global_sequence')
                    .eq('curriculum_version_id', V3_CURRICULUM_VERSION_ID)
                    .eq('is_active', true)
                    .order('global_sequence')
                ).data,
              }),
              { data: null },
              'glossary topic list',
              TOPICS_DEADLINE_MS,
            ),
          ]);
          if (!alive) return;
          /**
           * ⛔ A FAILED TOPIC READ IS NOT "NO TOPICS" (hunt 13, 2026-10-04; K2).
           * This runs on EVERY focus (back from Σ, a lab action, the Paywall),
           * and a failed or stalled read wrote `[]` over the list an earlier
           * focus had read: the picker went blank but for Equations, the chip
           * dropped "Topic ✓" for a topic still filtering the list, and the
           * duplicate-id union (topicIdsByName) fell back to one id — terms
           * filed under the twin quietly vanished. A failed read keeps what
           * is held; with nothing held the picker says the list is unread.
           */
          if (topicRows == null) {
            setTopicsUnreadable(true);
            await corpus;
            return;
          }
          setTopicsUnreadable(false);
          setTopics(
            (topicRows as { id: string; name: string; global_sequence: number }[])
              .map((t) => ({ id: t.id, name: t.name }))
              .sort((a, b) => a.name.localeCompare(b.name)),
          );

          // The corpus started above; a failed load still ends in the error card.
          await corpus;
        } catch (e) {
          console.warn('[glossary] load failed:', (e as Error).message);
          if (alive) setLoadError(true);
        } finally {
          // ⚠️ `|| keyStuck` — see the note on keyStuck. Without it the one
          // path that shows nothing is also the one that never stops loading.
          if (alive && (keyReady || keyStuck)) setLoading(false);
        }
      })();
      return () => {
        alive = false;
        stopAllSpeech(); // leaving the glossary silences any TTS in progress
      };
    }, [capped, capMode, keyReady, keyStuck, table]),
  );

  // After a locked user upgrades and returns as a member, reopen the term they
  // were last on (owner 2026-09-10). The key is written only when they leave via
  // the lock view's membership button, and cleared here on the single reopen.
  useEffect(() => {
    // `!resolved` too (bug hunt 2026-09-30): `capped` is false BEFORE the
    // entitlement read lands, so on a cold open a reader who left the lock for
    // the paywall and never bought had the key consumed and the term opened in
    // that window — past the lock, before the meter knew who they were.
    // …and not while the membership is still 'checking' / 'unconfirmed' (hunt
    // 5, 2026-10-03): since `capped` became "a KNOWN non-member" it is false
    // there too, so a reader whose standing no read had confirmed (a guest who
    // left the lock and then signed in, mid-read) had the key consumed and the
    // term opened — a lookup spent that they never tapped for.
    if (!resolved || capped || memberGate === 'checking' || memberGate === 'unconfirmed') return;
    let alive = true;
    AsyncStorage.getItem(RETURN_TERM_KEY)
      .then((id) => {
        if (!alive || !id) return;
        // Silent on purpose: removing a one-shot hand-off the app set itself.
        void AsyncStorage.removeItem(RETURN_TERM_KEY).catch(() => {});
        void openPopupRoot(id);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [resolved, capped, memberGate, openPopupRoot]);

  const selTopic = topics.find((t) => t.id === selTopicId) ?? null;
  // DATA ISSUE (confirmed 2026-07-18): the `achievements` table has DUPLICATE
  // rows — 28 topic names appear twice (2 different ids), and
  // several hold terms under BOTH ids. The backend is frozen, so we can't merge
  // them; instead the picker shows each name ONCE and selecting it filters by
  // the UNION of every id with that name, so no terms are hidden.
  const topicIdsByName = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const t of topics) m.set(t.name, [...(m.get(t.name) ?? []), t.id]);
    return m;
  }, [topics]);
  const topicsAZ = useMemo(() => {
    const withTerms = new Set(entries.map((e) => e.achievement_id));
    const byName = new Map<string, TopicRef>();
    for (const t of [...topics].sort((a, b) => a.name.localeCompare(b.name))) {
      const existing = byName.get(t.name);
      // Keep one representative per name, preferring an id that has terms.
      if (!existing || (!withTerms.has(existing.id) && withTerms.has(t.id))) byName.set(t.name, t);
    }
    return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [topics, entries]);
  // Free / lapsed / anonymous commercial users get the topic filter as VIEW-ONLY
  // (user request 2026-07-25): the A–Z list stays fully readable, but the rows
  // don't ACTIVATE the filter — each carries a MEMBERS lock and, on tap, a brief
  // membership hint. Only SELECTING a topic is gated; viewing is fine. Academy
  // members select normally.
  // Topic list is ALWAYS visible + readable to everyone (owner 2026-07-29);
  // only ACTIVATING a topic filter is member-gated. Gate on real entitlement
  // so free/lapsed/anonymous users see the readable A–Z list with 🔒 MEMBERS
  // per row (a membership sell point).
  // `resolved` guard (entitlement gate roll-out 2026-09-11) — same rule as
  // `capped` above: the provider boots at 'anonymous', so without it a member
  // opening the topic picker in the pre-resolve window got the view-only list
  // with a 🔒 MEMBERS row lock and an upgrade hint for the membership they hold.
  const topicLinksLocked = resolved && !isMember;

  // "Equations & Formulas" pseudo-topic (user request 2026-07-26): the count of
  // corpus terms that carry a symbolic formula. DELIBERATELY NOT member-gated —
  // it's a cross-topic reference list of free-value content, so it stays
  // selectable for everyone even when the per-topic links are locked.
  const equationCount = useMemo(
    () => entries.reduce((n, e) => (formulaById[e.id] ? n + 1 : n), 0),
    [entries, formulaById],
  );
  const selectEquations = useCallback(() => {
    setFilter('equations');
    setSelTopicId(null); // a clean cross-topic view — no lingering topic selection
    setTopicPickerOpen(false);
  }, []);
  /**
   * Close the topic list WITHOUT picking (✕ on the view-only list, Android
   * BACK). Owner ruling 2026-12-02 (a): with no topic chosen — always the case
   * for a non-member, whose rows only show the members hint — the screen goes
   * back to the filter that was showing before Topic was tapped (All,
   * Equations & Formulas, Bookmarks…). A topic already chosen stays chosen.
   */
  const closeTopicPicker = useCallback(() => {
    setTopicPickerOpen(false);
    if (selTopicId == null) {
      const prev = preTopicFilterRef.current;
      setFilter(prev === 'topic' ? 'all' : prev);
    }
  }, [selTopicId]);
  // Sits IN the A–Z topic list under its full title, with the T's (owner
  // 2026-10-11) — no longer pinned at the top. Index of the first topic that
  // sorts after it; -1 = it goes last.
  const equationsAt = useMemo(
    () => topicsAZ.findIndex((t) => t.name.localeCompare(EQUATIONS_TITLE) > 0),
    [topicsAZ],
  );

  // A–Z fast-scroll for the topic list (UX review 2026-10-15): the y of the
  // first topic of each letter, measured as the rows lay out.
  const topicScrollRef = useRef<ScrollView>(null);
  const topicLetterY = useRef<Record<string, number>>({});
  const { topicLetters, topicFirstOfLetter } = useMemo(() => {
    const letters = new Set<string>();
    const first = new Set<string>();
    for (const t of topicsAZ) {
      const l = azLetterOf(t.name);
      if (!letters.has(l)) first.add(t.id);
      letters.add(l);
    }
    return { topicLetters: letters, topicFirstOfLetter: first };
  }, [topicsAZ]);
  const jumpToTopicLetter = useCallback((letter: string) => {
    const y = topicLetterY.current[letter];
    if (y != null) topicScrollRef.current?.scrollTo({ y, animated: false });
  }, []);
  const equationsRow = (
    <Pressable
      key="__equations"
      style={styles.equationsRow}
      onPress={selectEquations}
      accessibilityRole="button"
      accessibilityLabel={`${EQUATIONS_TITLE}, ${equationCount} term${equationCount === 1 ? '' : 's'}`}
    >
      <Text style={styles.equationsRowText}>∑  {EQUATIONS_TITLE}</Text>
      <Text style={styles.equationsCount}>{equationCount}</Text>
    </Pressable>
  );

  const filterLabel =
    filter === 'equations'
      ? EQUATIONS_TITLE
      : filter === 'all'
      ? 'All'
      : filter === 'topic'
          ? (selTopic?.name ?? 'Topic')
          : filter === 'favorites'
            ? 'Bookmarks'
            : filter === 'custom'
              ? 'Custom'
              : 'Recent';

  // Feature 1: the cross-link index — computed ONCE per corpus load.
  // PERF (2026-10-03): built from a DEFERRED copy of `entries`. The index walks
  // every term with three regexes (~65 ms in an interpreter, more on a phone)
  // and only expanded definitions read it — but as a plain memo it ran inside
  // the very render that first draws the list, holding the list off screen.
  // Deferred, the list paints first and the index lands in the next pass.
  const indexEntries = useDeferredValue(entries);
  const termIndex = useMemo(
    () => (indexEntries.length ? buildTermIndex(indexEntries) : null),
    [indexEntries],
  );
  const entryById = useMemo(() => new Map(entries.map((e) => [e.id, e])), [entries]);

  // --- Sharing (owner spec 2026-08-06) --------------------------------------
  // Refs keep the async share/resolve closures reading CURRENT data even though
  // resolve() can fire long after the sheet opened (e.g. list picker → share).
  const entryByIdRef = useRef(entryById);
  entryByIdRef.current = entryById;
  /**
   * Fill in definitions for rows the reader can actually see.
   *
   * The corpus load carries terms only (see loadAllEntries). This pulls the
   * definitions for a batch of ids and merges them IN PLACE, then bumps
   * `defRev` — the same repaint seam `openViaGateway` uses when the metered
   * read replaces a teaser. `visible` is derived from `entries`, and the row
   * renderer reads `item.definition`, so an in-place merge plus a defRev bump
   * is what makes the text appear without rebuilding a 31,858-entry array.
   *
   * `requestedRef` holds ids already asked for, so scrolling back over rows
   * does not refetch them. A FAILED batch is dropped from that set, so the
   * rows retry the next time they scroll into view rather than staying blank
   * forever.
   */
  /**
   * SAVE THE WHOLE GLOSSARY TO THE DEVICE (owner 2026-09-22, the cruise case).
   *
   * Definitions are otherwise only kept as they are read, so a reader who goes
   * offline has whatever they happened to scroll past — useless to someone who
   * knew in advance they would lose signal. This walks the ids with no stored
   * definition and fills them in, a page at a time.
   *
   * ⛔ Not automatic. It is ~4 MB, and deciding on someone's behalf to spend
   * their data is exactly the kind of thing that should be asked for.
   */
  const [offlineStats, setOfflineStats] = useState<{ terms: number; definitions: number } | null>(null);
  const [savingOffline, setSavingOffline] = useState(false);
  const cancelSaveRef = useRef(false);

  const refreshOfflineStats = useCallback(() => {
    if (!OFFLINE_AVAILABLE) return;
    void corpusStats(table).then(setOfflineStats, () => {});
  }, [table]);

  // Retry for the offline empty-state card. loadAllEntries() does NOT cache a
  // rejection, so re-running it after reconnecting genuinely re-fetches.
  // Declared after refreshOfflineStats (toddler P2 2026-12-02): a successful
  // Retry refreshes the offline counts too, as the focus load does — before,
  // the offline footer stayed hidden until the screen was left and re-entered.
  const reloadCorpus = useCallback(async () => {
    setLoadError(false);
    setLoading(true);
    try {
      const all = await loadAllEntries(table);
      setEntries(all);
      refreshOfflineStats();
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [table, refreshOfflineStats]);

  // A fresh corpus landed while this Glossary is open (owner 2026-11-27): show it
  // now — the header count and the search move together, so the number shown is
  // always one a reader can search, and it matches Explore without a restart.
  useEffect(() => {
    const onFresh = (t: 'glossary' | 'glossary_browse_v', list: Entry[]) => {
      if (t !== table) return;
      setEntries(list);
      refreshOfflineStats();
    };
    freshCorpusListeners.add(onFresh);
    return () => {
      freshCorpusListeners.delete(onFresh);
    };
  }, [table, refreshOfflineStats]);

  // Synchronous twin of `savingOffline` (bug hunt 2026-09-30): a double tap on
  // SAVE ALL lands both taps in the same render, both read `savingOffline`
  // false, and two loops downloaded the same pages side by side — twice the
  // data on exactly the metered connection this feature warns about.
  const savingRef = useRef(false);
  // Leaving the screen stops the save ("Keep this screen open"), rather than
  // leaving an unstoppable loop running with nothing on screen to stop it.
  useEffect(() => () => {
    cancelSaveRef.current = true;
  }, []);
  const saveWholeGlossary = useCallback(async () => {
    if (savingOffline || savingRef.current) {
      // Only a tap on "SAVING — TAP TO STOP" stops it (pass 2). A double tap
      // on SAVE ALL lands its second tap in the same render as the first —
      // before that label exists — and read as STOP: the save quit after one
      // page and the button went back to SAVE ALL, as if it had never started.
      if (savingOffline) cancelSaveRef.current = true;
      return;
    }
    // Belt and braces: the control is already member-only, but a saved-off
    // entitlement or a future caller must not be able to start a 4 MB download
    // the reader is not entitled to. The UI is not the enforcement.
    if (resolved && !isMember) return;
    savingRef.current = true;
    cancelSaveRef.current = false;
    const gen = readerGenRef.current;
    // The screen takes over from the background save (pass 2): both walk
    // idsMissingDefinitions from the same first page, so running side by side
    // downloaded every page twice on the metered link this warns about.
    cancelGlossaryPrefetch();
    setSavingOffline(true);
    try {
      // Teasers a free reader left behind would otherwise count as saved.
      if (resolved) await alignDefinitionTier(table, 'member');
      // Bounded rather than `while (true)`: a server that keeps returning the
      // same ids (a definition that is NULL upstream) would otherwise spin
      // forever. 80 passes x 400 covers 32,000 terms.
      for (let pass = 0; pass < 80; pass += 1) {
        if (cancelSaveRef.current) break;
        const ids = await idsMissingDefinitions(table, 400);
        if (!ids.length) break;
        const rows = await fetchDefinitionsFor(table, ids);
        // A page that lands after a READER CHANGE is not stored (pass 1,
        // 2026-10-01): after a switch to a free reader it landed behind their
        // tier clear and filed a member's full text as the free reader's
        // offline copy. (After STOP it is still kept — it was paid for.)
        if (gen !== readerGenRef.current) break;
        await saveStoredDefinitions(table, rows);
        // Stop if a whole page came back with nothing storable — otherwise the
        // same ids return next pass and this never ends.
        if (!rows.some((r) => r.definition)) break;
        void corpusStats(table).then(setOfflineStats, () => {});
        await yieldToUi();
      }
      refreshOfflineStats();
    } catch {
      // Not after the reader has left the screen or tapped STOP (pass 2): a
      // page still in flight then failed and this popped up, unasked, over
      // whatever they had moved on to (Low-Light: nothing auto-appears).
      if (!cancelSaveRef.current) {
        notify(
          'Couldn’t finish saving',
          'The glossary is partly saved and what was stored is kept. Try again when you have a steadier connection.',
        );
      }
      refreshOfflineStats();
    } finally {
      savingRef.current = false;
      setSavingOffline(false);
      cancelSaveRef.current = false;
    }
  }, [table, savingOffline, refreshOfflineStats, resolved, isMember]);

  const requestedDefsRef = useRef<Set<string>>(new Set());
  /**
   * ⛔ DRIVEN BY renderItem, NOT BY onViewableItemsChanged.
   *
   * The viewability callback was tried first and never fired a single request
   * (verified in the browser: no network call at all, on first paint or on
   * scroll). `renderItem` runs for exactly the rows RN decides to mount, which
   * is the signal we actually want and needs no config to agree with.
   *
   * Ids are coalesced on a timer so one screenful is ONE request rather than
   * ~15.
   */
  const pendingDefsRef = useRef<Set<string>>(new Set());
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const queueDefinition = useCallback((id: string) => {
    if (requestedDefsRef.current.has(id) || pendingDefsRef.current.has(id)) return;
    pendingDefsRef.current.add(id);
    if (flushTimerRef.current) return;
    flushTimerRef.current = setTimeout(() => {
      flushTimerRef.current = null;
      const ids = [...pendingDefsRef.current];
      pendingDefsRef.current.clear();
      ensureDefsRef.current(ids);
    }, 60);
  }, []);
  /** Whose definitions the browse view hands this reader: 'member' gets the
   *  text, 'free' the teaser. null until entitlement resolves. */
  const defTier: 'member' | 'free' | null = resolved ? (isMember ? 'member' : 'free') : null;
  const defTierRef = useRef(defTier);
  defTierRef.current = defTier;

  /**
   * BEG PREVIEWS (owner 2026-10-14: "when BEG/ADV changes, the definitions
   * below show their preview correctly"). The corpus never carries
   * plain_english (see loadAllEntries), so a collapsed row always previewed the
   * official definition. While BEG is on, the plain-English text of the rows on
   * screen is fetched in one coalesced read and kept here. Every term HAS one
   * (all 32,119, checked 2026-10-14); the study view returns it to members and,
   * for everyone, on the two free topics. Everyone else gets
   * `plain_english_preview` (Comp A #15, live 2026-10-23: a half-length
   * teaser + "…", the same shape as the definition preview — owner: "free
   * users get both definitions"), so their previews switch too.
   */
  const [plainById, setPlainById] = useState<ReadonlyMap<string, string>>(() => new Map());
  const plainAskedRef = useRef<Set<string>>(new Set());
  const plainPendingRef = useRef<Set<string>>(new Set());
  const plainTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const plainGenRef = useRef(0);
  const queuePlain = useCallback((id: string) => {
    if (!defTierRef.current) return; // entitlement not resolved yet
    if (plainAskedRef.current.has(id) || plainPendingRef.current.has(id)) return;
    plainPendingRef.current.add(id);
    if (plainTimerRef.current) return;
    plainTimerRef.current = setTimeout(() => {
      plainTimerRef.current = null;
      const ids = [...plainPendingRef.current];
      plainPendingRef.current.clear();
      for (const i of ids) plainAskedRef.current.add(i);
      const gen = plainGenRef.current;
      type PlainRow = { glossary_id: string; plain_english: string | null; plain_english_preview: string | null };
      void softDeadline<{ data: PlainRow[] | null }>(
        async () => ({
          data: (
            await supabase.from('glossary_study_v').select('glossary_id, plain_english, plain_english_preview').in('glossary_id', ids)
          ).data as PlainRow[] | null,
        }),
        { data: null },
        'glossary_study_v plain previews',
        DETAIL_DEADLINE_MS,
      ).then(({ data }) => {
        if (gen !== plainGenRef.current) return;
        if (!data) {
          for (const i of ids) plainAskedRef.current.delete(i); // retry when redrawn
          return;
        }
        const found = data.filter((r) => r.plain_english ?? r.plain_english_preview);
        if (!found.length) return;
        setPlainById((prev) => {
          const next = new Map(prev);
          for (const r of found) next.set(r.glossary_id, (r.plain_english ?? r.plain_english_preview) as string);
          return next;
        });
      });
    }, 60);
  }, []);
  // A different reader never keeps the last one's plain-English text.
  useEffect(() => {
    plainGenRef.current += 1;
    plainAskedRef.current = new Set();
    setPlainById(new Map());
  }, [defTier, readerUid]);
  /**
   * ⛔ THE DEVICE COPY IS RE-TAGGED ONLY ON A SETTLED TIER (wrap-up 2026-10-04).
   * A member whose membership read FAILED with no remembered tier resolves as
   * 'anonymous', so `defTier` reads 'free' — and the align below then DELETED
   * the member's saved offline definitions (the ship-with-no-signal case the
   * offline save exists for). Only an 'open' / 'locked' gate (a read produced
   * the tier, or this account's remembered one) may align or save; while it is
   * 'checking' / 'unconfirmed' the device copy is neither read nor touched and
   * the rows come from the network alone (the server masks by real standing).
   */
  const defSettledRef = useRef(false);
  /**
   * AN OPENED TERM CORRECTS ITS SAVED DEFINITION (owner 2026-11-10, "Yes, fix
   * it"). The row's definition comes from the phone first, and a saved one was
   * never re-read, so a term the academy corrected kept its old line. The
   * opened term's live read carries the current text: for a MEMBER it is the
   * same full text the browse view gives (both views unmask for members), so
   * it replaces the row's line and the phone's copy. A free reader's line is a
   * teaser from a different mask, so it is left alone (the weekly recheck in
   * offlinePrefetch covers members' whole saved glossary).
   */
  correctSavedDefRef.current = (id, definition) => {
    if (!definition || defTierRef.current !== 'member') return;
    const e = entryByIdRef.current.get(id);
    if (!e || !e.definition || e.definition === definition) return;
    e.definition = definition;
    setDefRev((n) => n + 1);
    if (defSettledRef.current) {
      void alignDefinitionTier(table, 'member')
        .then(() => saveStoredDefinitions(table, [{ id, definition }]))
        .catch(() => {});
    }
  };
  defSettledRef.current = memberGate === 'open' || memberGate === 'locked';
  const ensureDefinitions = useCallback(
    (ids: string[]) => {
      // Nothing until we know whose text this is: the browse view answers a
      // member with the definition and everyone else with a 120-character
      // teaser, and both are stored under the same table. The defTier effect
      // repaints the rows (and so re-queues them) once entitlement resolves.
      const tier = defTierRef.current;
      const gen = readerGenRef.current; // …and whose (pass 1, 2026-10-01)
      if (!tier) return;
      /**
       * ⛔ A TERM ALREADY PAID FOR THIS SESSION GETS ITS FULL TEXT BACK (hunt 10,
       * 2026-10-03). The metered read patches the full definition onto the
       * entry OBJECT — and the 5-minute background release drops the corpus
       * while this screen stays mounted (Σ to the Calculator Lab, the Paywall).
       * Coming back re-loads fresh entries with blank definitions, and this
       * filled the blank with the browse view's 120-character TEASER: a term
       * the reader had paid a lookup for — even one still expanded on screen —
       * showed the opening as the whole definition, with no note, and a re-tap
       * never re-read it (the session cache already answers "read"). The text
       * is still in that cache, for this reader and this standing: use it.
       */
      let refilled = false;
      for (const id of ids) {
        const e = entryByIdRef.current.get(id);
        const paid = e && e.definition === '' ? sessionDefinition(id, tier === 'member') : null;
        if (e && paid?.definition) {
          e.definition = paid.definition;
          refilled = true;
        }
      }
      if (refilled) setDefRev((n) => n + 1);
      const want = ids.filter((id) => {
        if (requestedDefsRef.current.has(id)) return false;
        const e = entryByIdRef.current.get(id);
        return !!e && e.definition === '';
      });
      if (!want.length) return;
      for (const id of want) requestedDefsRef.current.add(id);

      /**
       * ⛔ FILL BLANKS ONLY (bug hunt 2026-09-30, pass 2). A free reader who
       * tapped a row before this batch landed had the gateway's FULL text put
       * on the entry — and this merge then overwrote it with the 120-character
       * teaser the browse view returns, on a term they had just paid a lookup
       * for. A tier change blanks every entry first, so a blank is the only
       * thing this ever needs to fill.
       */
      const merge = (rows: { id: string; definition: string | null }[]): boolean => {
        let changed = false;
        for (const r of rows) {
          const e = entryByIdRef.current.get(r.id);
          if (e && r.definition && e.definition === '') {
            e.definition = r.definition;
            changed = true;
          }
        }
        return changed;
      };

      void (async () => {
        try {
          // 1. THE DEVICE FIRST. On a ship with no signal this is the only step
          //    that runs, and it is why the glossary still works there.
          //    Only once the device copy is known to be THIS tier's text.
          const diskOk = defSettledRef.current
            ? await alignDefinitionTier(table, tier).then(
                () => true,
                () => false,
              )
            : false;
          const stored = diskOk
            ? await loadStoredDefinitions(table, want).catch(() => new Map<string, string>())
            : new Map<string, string>();
          const fromDisk = [...stored.entries()].map(([id, definition]) => ({ id, definition }));
          // Same guard as the network step below: the reader can change while
          // the disk is read, and a stale tier's text must not fill the blanks
          // the tier change just made.
          if (defTierRef.current !== tier || gen !== readerGenRef.current) {
            for (const id of want) requestedDefsRef.current.delete(id);
            return;
          }
          if (merge(fromDisk)) setDefRev((n) => n + 1);

          // 2. Only what the device did not have.
          const missing = want.filter((id) => !stored.has(id));
          if (!missing.length) return;
          const rows = await fetchDefinitionsFor(table, missing);
          // The reader changed mid-fetch (signed out / joined): this text is
          // the previous tier's — drop it and let the rows ask again.
          if (defTierRef.current !== tier || gen !== readerGenRef.current) {
            for (const id of want) requestedDefsRef.current.delete(id);
            return;
          }
          if (merge(rows)) setDefRev((n) => n + 1);
          // 3. Keep them, so this reader never pays for them twice.
          if (diskOk) void saveStoredDefinitions(table, rows).catch(() => {});
        } catch {
          // Network miss: let these ids be retried the next time the rows are
          // drawn. Anything already served from disk stays on screen.
          for (const id of want) requestedDefsRef.current.delete(id);
        }
      })();
    },
    [table],
  );

  ensureDefsRef.current = ensureDefinitions;

  // A new corpus (sign-in swaps the table) invalidates what we have asked for.
  // ⛔ …and so does a RELOADED one (full-app run 1, 2026-10-01). The 5-minute
  // background release drops the cache while this screen can stay mounted (Σ to
  // the Calculator Lab, a lab action, the Paywall); coming back re-loads fresh
  // entries with blank definitions, and every id still in this set was skipped
  // by queueDefinition — each term the reader had already scrolled past showed
  // an empty definition for the rest of the visit.
  useEffect(() => {
    requestedDefsRef.current = new Set();
  }, [table, entries]);

  // A different reader (sign-out, a new account, joining mid-session) must not
  // keep the last one's definitions: the session cache is shared across mounts
  // and holds teasers for one tier and full text for the other. Blank them so
  // the rows re-ask; the bump also re-queues rows that were drawn before
  // entitlement resolved, when ensureDefinitions deliberately did nothing.
  useEffect(() => {
    if (!defTier || !entries.length) return;
    const readerChanged = readerUid !== undefined && ENTRIES_UID !== undefined && ENTRIES_UID !== readerUid;
    if ((ENTRIES_DEF_TIER !== null && ENTRIES_DEF_TIER !== defTier) || readerChanged) {
      for (const e of entries) e.definition = '';
      requestedDefsRef.current = new Set();
      /**
       * ⛔ THE DETAIL BODIES ARE THE LAST READER'S TOO (bug hunt 2026-09-30,
       * pass 2). A free reader who tapped COMMON MISTAKES' lock, bought, and
       * came back to the still-mounted Glossary re-opened the same term and
       * read "—": its detail was cached from the free read (common_mistakes
       * masked), and a cached detail short-circuits every re-read. Drop them,
       * and the "already charged" set with them, then refill whatever is open
       * right now through the unmetered detail read.
       */
      detailsRef.current = {};
      setDetails({});
      setShortRead({}); // the last reader's notes, over text just blanked
      SESSION_FALLBACK_CHARGED.clear();
      meterCountRef.current = null; // the last reader's weekly count
      // Reads still out for the last reader must not land after this blank
      // (see readerGenRef), and a new reader's tap must not share one.
      readerGenRef.current += 1;
      gatewayInFlightRef.current = new Map();
      // SAVE ALL is the last reader's download, under their tier: stop it.
      cancelSaveRef.current = true;
      const open = new Set([...expandedIdsRef.current, ...popupTrail.map((p) => p.id)]);
      for (const id of open) void fetchDetails(id);
      if (open.size) ensureDefsRef.current([...open]);
    }
    ENTRIES_DEF_TIER = defTier;
    if (readerUid !== undefined) ENTRIES_UID = readerUid;
    setDefRev((n) => n + 1);
    // popupTrail / fetchDetails are read at the moment the tier flips, not tracked.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defTier, entries, readerUid]);

  const termIndexRef = useRef(termIndex);
  termIndexRef.current = termIndex;
  const isMemberRef = useRef(isMember);
  isMemberRef.current = isMember;
  const memberGateRef = useRef(memberGate);
  memberGateRef.current = memberGate;
  const bookmarksRef = useRef(bookmarks);
  bookmarksRef.current = bookmarks;
  const starredRef = useRef(starred);
  starredRef.current = starred;
  const recentRef = useRef(recent);
  recentRef.current = recent;

  /** Fetch (or reuse) a term's full detail and RETURN it (fetchDetails only
   *  caches). Same two-query shape: base fields from `glossary` (all tiers) +
   *  the academy-gated `common_mistakes` from `glossary_full_v` (non-fatal).
   *
   *  ⚠️ Called by the SHARE sheet, which can reach a term the reader never
   *  opened (from a bookmark list). Once the gateway is live those two queries
   *  are revoked, so the metered read is the only way to fill it — meaning
   *  sharing an unopened term now spends one of the free 14. There is no
   *  unmetered path left, and a share does reveal the definition, so this is
   *  the honest reading of the rule rather than a loophole. A term already read
   *  this session is free, as always. */
  const getDetail = useCallback(async (id: string): Promise<EntryDetail | null> => {
    const cached = detailsRef.current[id];
    if (cached) return cached;
    const gen = readerGenRef.current;
    if (serverMetersRef.current) {
      await openViaGatewayRef.current(id);
      const filled = detailsRef.current[id];
      if (filled) return filled;
      // A refusal (out of lookups) or an outage — fall through, and let the
      // legacy read decide. After the revokes it returns nothing, which the
      // share sheet already handles as "no detail".
    }
    /**
     * ⛔ `glossary_study_v`, for the same reason as fetchDetails.
     *
     * The comment above says "after the revokes it returns nothing, which the
     * share sheet already handles as no detail" — and it did return nothing,
     * because `glossary` and `glossary_full_v` grant SELECT to neither `anon`
     * nor `authenticated` (probed live 2026-09-20). Handling that gracefully
     * is not the same as it being right: sharing a term you had not opened
     * lost every detail field, silently.
     *
     * `glossary_study_v` IS granted to both roles and applies the same
     * free/member mask internally, so this fallback works again without
     * spending a lookup and without widening what a free user can see.
     */
    // Bounded like fetchDetails: the share hub waits on this before it opens,
    // so a stalled read made SHARE do nothing at all (full-app run 2).
    const data = await readStudyDetail(id);
    if (!data || gen !== readerGenRef.current) return null;
    const detail = data as unknown as EntryDetail;
    putDetail(id, detail);
    return detail;
  }, [putDetail]);

  /** Resolve one term id → shareable content. Definitions are used verbatim;
   *  Common Mistakes are included ONLY for a permitted (academy) viewer. */
  const buildShareTerm = useCallback(
    async (id: string): Promise<GlossaryShareTerm | null> => {
      const e = entryByIdRef.current.get(id);
      if (!e) return null;
      // THE FULL DEFINITION, never the row's copy (final round B, 2026-10-02):
      // `e.definition` is '' for a term never drawn on screen and the
      // 120-character teaser after a gateway fault, so the shared card
      // silently dropped or cut the definition. Through the shared session
      // cache (a term already read is not read again); one that cannot be
      // read THROWS — the caller says so instead of sharing a short card.
      // A MEMBER's row is never a teaser (hunt 4, 2026-10-03): the browse
      // view and the saved-offline copy hand a member the whole text, and on
      // a ship with no signal the gateway read could only fail — SHARE on a
      // term the member was reading said "couldn't be loaded". Used as-is.
      let definition: string | null =
        defTierRef.current === 'member' && e.definition.trim() ? e.definition : null;
      if (definition == null) {
        // ⛔ SHARING IS NEVER AN EXTRA CHARGE (owner ruling 2026-10-03 #1). The
        // reader's open of this term already SENT the metered read and it
        // never answered (timeout / dropped link) — the server may have
        // counted it. Reading again here would spend a second lookup on one
        // term (and a multi-term share would do it per term). Said, not
        // retried; re-opening the term is the reader's own retry.
        // A member is never metered, so a member's re-read costs nothing.
        if (!isMemberRef.current && sessionChargeUnanswered(id)) throw shareDefinitionUnreadable(e.term, 'error');
        const gen = readerGenRef.current;
        const r = await readDefinitionOnce(id, isMemberRef.current);
        if (gen !== readerGenRef.current) return null;
        if (r.state === 'ok') definition = r.row.definition?.trim() ? r.row.definition : null;
        else if (r.fault === 'not-deployed') definition = e.definition.trim() ? e.definition : null; // legacy table: full text
        /**
         * ⛔ "LOOKUPS ARE USED UP" ONLY TO A KNOWN NON-MEMBER (hunt 13,
         * 2026-10-04; K3/K6, owner 2026-10-03 #1). A term whose detail came
         * from an unmetered cross-link hop skips the open above and is read here;
         * a refusal then told a reader whose membership is being checked, or
         * could not be confirmed, that their week was used up — the words
         * readViaGateway and the term popup already refuse to say to them.
         */
        const fault =
          r.state === 'ok'
            ? 'error'
            : r.fault === 'limit-reached' && memberGateRef.current !== 'locked'
              ? memberGateRef.current === 'checking'
                ? 'checking'
                : 'unconfirmed'
              : r.fault;
        if (definition == null) throw shareDefinitionUnreadable(e.term, fault);
      }
      const d = await getDetail(id);
      const purpose = [d?.purpose_function, d?.practical_application].filter(Boolean).join('\n\n') || null;
      return {
        term: e.term,
        definition,
        plainEnglish: d?.plain_english ?? e.plain_english ?? null,
        purpose,
        relatedTerms: d?.related_terms ?? [],
        commonMistakes: isMemberRef.current && d?.common_mistakes?.length ? d.common_mistakes : [],
      };
    },
    [getDetail],
  );

  const resolveShareTerms = useCallback(
    async (ids: string[]): Promise<GlossaryShareTerm[]> => {
      const out: GlossaryShareTerm[] = [];
      for (const id of ids) {
        const t = await buildShareTerm(id);
        if (t) out.push(t);
      }
      return out;
    },
    [buildShareTerm],
  );

  const namedFrom = useCallback((ids: Iterable<string>): NamedTerm[] => {
    const out: NamedTerm[] = [];
    for (const id of ids) {
      const e = entryByIdRef.current.get(id);
      if (e) out.push({ id: e.id, term: e.term });
    }
    return out;
  }, []);

  /** Open the share hub for a SINGLE term, offering list/related sources so the
   *  user can expand it into a multi-term share. */
  const shareTerm = useCallback(
    async (e: Entry) => {
      // A refused metered read (out of lookups → the lock is going up; or the
      // key needs renewing) must not open the share sheet anyway (pass 2): it
      // opened ON TOP of the lock, offering the 120-character teaser as the
      // term's definition. openViaGateway answers false only for those two.
      if (serverMetersRef.current && !detailsRef.current[e.id]) {
        // Opened earlier this session, charged, never answered (owner ruling
        // 2026-10-03 #1): not a second gateway read — see buildShareTerm.
        if (defTierRef.current !== 'member' && sessionChargeUnanswered(e.id)) {
          notifyShareUnreadable(shareDefinitionUnreadable(e.term, 'error'));
          return;
        }
        if (!(await openViaGatewayRef.current(e.id))) return;
        // ⛔ ONE LOOKUP PER SHARE (owner ruling 2026-10-03: sharing "counts as
        // 1 use … not extra to share — just that they opened that term's
        // definition"). The read above is that one use. When it FAILED it
        // still answers true (a term open fails open to the legacy detail),
        // and buildShareTerm would then read the gateway AGAIN — a second
        // charge for one share whenever the first read timed out after the
        // server had already counted it. A failed read is said, not retried.
        if (!detailsRef.current[e.id] && !sessionDefinition(e.id, isMemberRef.current)) {
          notifyShareUnreadable(shareDefinitionUnreadable(e.term, 'error'));
          return;
        }
      }
      let primary: GlossaryShareTerm | null;
      try {
        primary = await buildShareTerm(e.id);
      } catch (err) {
        if (isShareDefinitionUnreadable(err)) notifyShareUnreadable(err);
        return;
      }
      if (!primary) return;
      const index = termIndexRef.current;
      const related: NamedTerm[] = index
        ? primary.relatedTerms
            .map((name) => ({ name, ids: linkIdsFor(name, index, e.id) }))
            .filter((r) => r.ids.length > 0)
            .map((r) => ({ id: r.ids[0], term: r.name }))
        : [];
      setSharePayload({
        terms: [primary],
        mistakesAllowed: isMemberRef.current,
        lists: {
          bookmarks: namedFrom(bookmarksRef.current),
          custom: namedFrom(starredRef.current),
          recent: namedFrom(recentRef.current),
        },
        related,
        resolve: resolveShareTerms,
      });
    },
    [buildShareTerm, namedFrom, resolveShareTerms],
  );


  // PERF (2026-09-05): this memo filters and sorts all 26,847 entries, and it
  // ran synchronously on EVERY keystroke — the only debounce in this screen is
  // the cosmetic one that turns the field green. Deferring the search term lets
  // React keep the typed character responsive and re-run the scan when the JS
  // thread is free. `search` still drives the input; only the scan lags.
  const deferredSearch = useDeferredValue(search);
  const visible = useMemo(() => {
    let list = entries;
    if (filter === 'topic' && selTopicId) {
      // Union of all ids sharing the selected topic's name (dedup — see above).
      const name = topics.find((t) => t.id === selTopicId)?.name;
      const ids = new Set(name ? topicIdsByName.get(name) ?? [selTopicId] : [selTopicId]);
      list = list.filter((e) => e.achievement_id != null && ids.has(e.achievement_id));
    }
    if (filter === 'equations') {
      // ONLY terms that ARE equations/formulas (non-empty formula_symbolic),
      // as a flat cross-topic list sorted ALPHABETICALLY by term.
      list = list
        .filter((e) => formulaById[e.id] != null)
        .sort((a, b) => a.term.localeCompare(b.term));
    }
    if (filter === 'favorites') list = list.filter((e) => bookmarks.has(e.id));
    if (filter === 'custom') list = list.filter((e) => starred.has(e.id));
    if (filter === 'recent') {
      const order = new Map(recent.map((id, i) => [id, i]));
      list = list
        .filter((e) => order.has(e.id))
        .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0)); // newest first
    }
    const q = deferredSearch.trim().toLowerCase();
    if (q) {
      // Relevance ranking (not raw substring order): exact → prefix → word-prefix
      // → substring, ties A–Z. Keeps the L-word you typed at the top instead of
      // burying it under every term that merely contains the letters.
      list = list
        // A card is found by its term OR any of its other names (2026-10-29).
        .map((e) => ({ e, r: matchTermOrAlias(searchRank(e.termLower ?? e.term.toLowerCase(), q), e.also_called, e.aliasesLower, q, searchRank).rank }))
        .filter((x) => x.r < 99)
        .sort((a, b) => a.r - b.r || a.e.term.localeCompare(b.e.term))
        .map((x) => x.e);
    }
    return list;
  }, [entries, filter, deferredSearch, selTopicId, bookmarks, starred, recent, topics, topicIdsByName, formulaById]);
  // Every searchable term: each card's headword AND its "Also called" names,
  // each different name once (owner 2026-11-27). Once per corpus load.
  const searchableTotal = useMemo(() => countSearchableNames(entries), [entries]);
  // Which results were found by one of the card's OTHER names (2026-10-29):
  // the row keeps its real term and says "matches: <that name>" under it. Only
  // cards that have other names are asked, so this costs nothing today.
  const aliasHitById = useMemo(() => {
    const out = new Map<string, string>();
    const q = deferredSearch.trim().toLowerCase();
    if (!q) return out;
    for (const e of visible) {
      if (!e.also_called?.length) continue;
      const m = matchTermOrAlias(searchRank(e.termLower ?? e.term.toLowerCase(), q), e.also_called, e.aliasesLower, q, searchRank);
      if (m.alias) out.set(e.id, m.alias);
    }
    return out;
  }, [visible, deferredSearch]);

  // Rows for the held-chip term list overlay (user request 2026-07-22): the
  // members of one set (Bookmarks / Custom / Recent), independent of the main
  // list's active filter/search. Recent keeps newest-first order; the others
  // stay A–Z (entries are already term-sorted).
  const termListRows = useMemo(() => {
    if (!termListModal) return [] as Entry[];
    if (termListModal.kind === 'bookmark') return entries.filter((e) => pickedBookmarks.has(e.id));
    if (termListModal.kind === 'starred') return entries.filter((e) => starred.has(e.id));
    const order = new Map(recent.map((id, i) => [id, i]));
    return entries
      .filter((e) => order.has(e.id))
      .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  }, [termListModal, entries, pickedBookmarks, starred, recent]);

  // Members of the SELECTED bookmark context (single bookmark popup). Reacts to
  // both the ctx selection (bmBookmarks is useBookmarks(bmCtx)) and edits.
  const bmRows = useMemo(() => entries.filter((e) => bmBookmarks.has(e.id)), [entries, bmBookmarks]);

  // Every SELECTABLE bookmark list for the OTHER LISTS switcher (user request
  // 2026-07-25): the canonical set — the Glossary plus every topic (each topic
  // id is a bookmark context TermSelectIcons writes to) — UNIONed with any other
  // context that currently holds bookmarks. Empty lists show a 0 count so they
  // stay selectable; the previous build listed ONLY non-empty contexts, so an
  // empty list could never be switched to. Order: Glossary first, topics A–Z by
  // name, then any remaining non-empty contexts. The selected list is excluded
  // (it's shown up top).
  const bmSwitcherRows = useMemo(() => {
    const counts = new Map(bmContexts.map((b) => [b.ctx, b.count]));
    const ordered: string[] = [
      'glossary',
      ...[...topicsById.keys()].sort((a, b) => ctxName(a).localeCompare(ctxName(b))),
      ...bmContexts.map((b) => b.ctx),
    ];
    const seen = new Set<string>();
    const rows: { ctx: string; count: number }[] = [];
    for (const ctx of ordered) {
      if (ctx === bmCtx || seen.has(ctx)) continue;
      seen.add(ctx);
      rows.push({ ctx, count: counts.get(ctx) ?? 0 });
    }
    return rows;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bmContexts, topicsById, bmCtx]);

  // Tapping a term in the overlay opens it in the popup (the popup overlay
  // renders in both list and card mode) and closes the overlay.
  const openTermFromList = useCallback(
    (id: string) => {
      setTermListModal(null);
      openPopupRoot(id);
    },
    [openPopupRoot],
  );

  // Open a term straight from the bookmark popup.
  const openTermFromBm = useCallback(
    (id: string) => {
      setBmOpen(false);
      openPopupRoot(id);
    },
    [openPopupRoot],
  );

  // Open the single bookmark popup, defaulting to the glossary's own list.
  const openBookmarkPopup = useCallback(() => {
    setBmCtx('glossary');
    bmBaseline.current = new Set(getBookmarks('glossary'));
    setBmOpen(true);
    // Unreadable storage leaves the switcher at its zero counts rather than
    // surfacing as an unhandled rejection (pass 2).
    void listBookmarkContexts().then(setBmContexts, () => {});
  }, []);

  // Switch the popup to another context's bookmarks; re-baseline so removals are
  // counted per-list (task 4).
  const switchBmCtx = useCallback((ctx: string) => {
    bmBaseline.current = new Set(getBookmarks(ctx));
    setBmCtx(ctx);
  }, []);

  // ── Virtualized popup lists (2026-09-11) ────────────────────────────────
  // The held-chip term list and the single-bookmark popup are FlatLists now
  // (they were ScrollView + .map()). Keys/renderers are memoized so cells can
  // actually be reused; the row components themselves live at module scope.
  const termListColor =
    termListModal?.kind === 'bookmark'
      ? '#b45bff'
      : termListModal?.kind === 'starred'
        ? '#2f9bff'
        : undefined;
  const termListCtx = termListModal?.bookmarkCtx ?? 'glossary';
  const termListKey = useCallback((e: Entry) => e.id, []);
  const renderTermListRow = useCallback(
    ({ item }: { item: Entry }) => (
      <TermPopupRow
        id={item.id}
        term={item.term}
        color={termListColor}
        bookmarkCtx={termListCtx}
        onOpen={openTermFromList}
      />
    ),
    [termListColor, termListCtx, openTermFromList],
  );

  // One flat row list for the bookmark popup: the selected context's terms (or
  // the empty line), then the OTHER LISTS section. Both used to share a single
  // ScrollView, so folding them into one FlatList keeps the scroll behaviour
  // identical AND virtualizes the ~167-row switcher too.
  const bmPopupRows = useMemo<BmPopupRow[]>(() => {
    const rows: BmPopupRow[] =
      bmRows.length > 0 ? bmRows.map((e) => ({ kind: 'term' as const, entry: e })) : [{ kind: 'empty' }];
    if (bmSwitcherRows.length > 0) {
      rows.push({ kind: 'otherHeader' });
      for (const b of bmSwitcherRows) rows.push({ kind: 'switch', ctx: b.ctx, count: b.count });
    }
    return rows;
  }, [bmRows, bmSwitcherRows]);

  const bmPopupKey = useCallback(
    (r: BmPopupRow) =>
      r.kind === 'term' ? `t:${r.entry.id}` : r.kind === 'switch' ? `s:${r.ctx}` : r.kind,
    [],
  );
  const renderBmPopupRow = useCallback(
    ({ item }: { item: BmPopupRow }) => {
      if (item.kind === 'term') {
        return (
          <TermPopupRow
            id={item.entry.id}
            term={item.entry.term}
            color="#b45bff"
            bookmarkCtx={bmCtx}
            onOpen={openTermFromBm}
          />
        );
      }
      if (item.kind === 'empty') {
        return (
          <Text style={styles.tlEmpty}>
            {/* Loading face first (toddler pass 2026-10-13): entries are [] until
                the corpus loads, which read as "no bookmarks". */}
            {loading
              ? 'Your terms are still loading — open this list again in a moment.'
              : loadError
              ? 'Your terms couldn’t be loaded. Nothing has been removed from this list — check your connection and open it again.'
              : bmUnreadable
                ? BOOKMARKS_UNREADABLE
                : 'No bookmarks in this list yet — tap ⚑ on any term to add it.'}
          </Text>
        );
      }
      if (item.kind === 'otherHeader') {
        // OTHER LISTS — EVERY selectable list (Glossary + all topics), even empty
        // ones, plus any other non-empty context; tap to switch the terms shown
        // above. Empty lists read count 0 (user request 2026-07-25). This row
        // carries the rule + spacing the bmOtherWrap container drew.
        return (
          <View style={styles.bmOtherWrap}>
            <Text style={styles.bmOtherLabel}>OTHER LISTS</Text>
          </View>
        );
      }
      return <BmSwitchRow ctx={item.ctx} count={item.count} name={ctxName(item.ctx)} onSwitch={switchBmCtx} />;
    },
    // ctxName is a plain per-render closure over topicsById; it is covered by
    // bmSwitcherRows/topicsById upstream, so it is deliberately not a dep.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bmCtx, openTermFromBm, switchBmCtx, topicsById, bmUnreadable, loadError, loading],
  );

  // Confirm-on-close (task 4): if ≥1 term was removed from the currently-shown
  // list since it was opened/selected, ask before closing. A fresh read via
  // getBookmarks avoids any stale hook snapshot.
  const requestCloseBookmarkPopup = useCallback(() => {
    const current = getBookmarks(bmCtx);
    let removed = 0;
    for (const id of bmBaseline.current) if (!current.has(id)) removed++;
    /**
     * ⛔ CLOSE FIRST, THEN TELL THEM. THIS WAS AN ANDROID TRAP.
     *
     * `setBmOpen(false)` used to live ONLY inside a confirmDialog raised while
     * this popup was still open — and all three exits (backdrop, CLOSE, and
     * the hardware BACK) routed through it. On Android every RN <Modal> is its
     * own Dialog window, and AppDialogHost is mounted as a SIBLING in the
     * navigator's screenLayout, so it attaches to the activity window BELOW
     * this open Dialog. PrePaywallPrompt:9-14 records that behaviour as
     * device-verified on 2026-09-19.
     *
     * So the dialog holding the only way out was drawn underneath the sheet
     * it was asked about: remove one term from a bookmark list, tap CLOSE, and
     * nothing happens. Backdrop, nothing. BACK, nothing. Force-quit.
     *
     * Closing first and reporting afterwards costs the "Keep open" option,
     * which is worth a great deal less than an exit — and nothing is destroyed
     * here anyway; the removals already happened as they were tapped.
     */
    setBmOpen(false);
    if (removed >= 1) {
      notify(
        'Removed from list',
        `You removed ${removed} term${removed === 1 ? '' : 's'} from ${ctxName(bmCtx)}.`,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bmCtx]);

  // Booth ruling: the STUDY nav button must NEVER land on the Glossary. The
  // tab-level navigate can't reliably move a stack that's already focused
  // here, so the screen itself listens for the parent tabPress and navigates
  // to the Dashboard from WITHIN its own live stack (documented RN pattern —
  // no stale keys, no unhandled actions). Booth 2026-07-09r.
  // useFocusEffect (not useEffect): getParent() is reliably ready AFTER focus,
  // so the listener always attaches — the earlier mount-time useEffect could
  // race getParent() and miss, letting STUDY land on Glossary "once in a while"
  // (Booth 2026-07-11 hardening).
  useFocusEffect(
    useCallback(() => {
      const nav = navigation as any;
      const parent = nav.getParent?.();
      if (!parent) return;
      const go = () => {
        // Pop the Study stack back to its Dashboard root on ANY tab press.
        // Guard on THIS stack's own depth (QA night 2026-08-31): canGoBack()
        // answers for the whole navigator chain, so an already-at-root stack
        // still fired POP_TO_TOP and logged the unhandled-action warning.
        const st = nav.getState?.();
        if (st && typeof st.index === 'number' && st.index > 0) nav.popToTop?.();
        nav.navigate('Dashboard');
      };
      const subs = [parent.addListener('tabPress', go)];
      // Also cover a grandparent tab navigator if the stack is nested deeper.
      const grand = parent.getParent?.();
      if (grand) subs.push(grand.addListener('tabPress', go));
      return () => subs.forEach((u) => u && u());
    }, [navigation]),
  );

  // The one way OUT of the Glossary (see GlossaryParams). Opened from outside
  // the Study tab → back to Home; the Study tab's blur then resets its stack to
  // the Dashboard (MainTabs resetToRootOnBlur), so STUDY still opens clean.
  // Opened from the Dashboard → goBack(), as before.
  const exitGlossary = useCallback(() => {
    if (openedFrom) (navigation as any).navigate('Home');
    else safeGoBack(navigation);
  }, [navigation, openedFrom]);

  // Android hardware back takes the same way out. Only claimed when `from` is
  // set — otherwise the stack's own pop already lands on the Dashboard the
  // person came from. Registered on focus so a root screen pushed over the
  // Glossary (CalcLab via Σ, the Paywall) keeps its own back.
  //
  // ⛔ AN OPEN OVERLAY COMES FIRST (bug hunt 2026-09-30). The term popup, the
  // WHICH SENSE? chooser and the topic list are in-tree Views, not Modals, so
  // nothing else claims BACK while they are up — and BACK left the whole
  // Glossary with a definition open, instead of closing it the way ✕ / the
  // back pill do. Read through a ref so the listener is not re-registered on
  // every hop.
  // The circle menu's MENU button floats over this screen (owner 2026-11-20);
  // while one of these in-tree overlays is up it steps aside.
  useHideCircleMenu('glossary', !!chooser || popupTrail.length > 0 || (filter === 'topic' && topicPickerOpen));

  const overlayBackRef = useRef<() => boolean>(() => false);
  overlayBackRef.current = () => {
    if (chooser) {
      setChooser(null);
      return true;
    }
    if (popupTrail.length > 0) {
      setPopupTrail((t) => t.slice(0, -1)); // one hop, like the back pill
      return true;
    }
    if (filter === 'topic' && topicPickerOpen) {
      closeTopicPicker();
      return true;
    }
    return false;
  };
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (overlayBackRef.current()) return true;
        if (!openedFrom) return false;
        exitGlossary();
        return true;
      });
      return () => sub.remove();
    }, [openedFrom, exitGlossary]),
  );

  // Jump back to the top whenever the visible set changes filter/search, so the
  // result of tapping a filter is immediately obvious (Booth 2026-07-09).
  // Staggered retries (Booth 2026-07-16): a single scrollToOffset could land
  // BEFORE the FlatList re-measured the new (shorter) result set, leaving the
  // list parked a few rows down — the same fix pattern as scrollTermToTop.
  useEffect(() => {
    const go = () => listRef.current?.scrollToOffset({ offset: 0, animated: false });
    go();
    requestAnimationFrame(go);
    const t = setTimeout(go, 150);
    return () => clearTimeout(t);
    // NOTE: cardView is intentionally NOT a dep — toggling views preserves the
    // focused term's position instead of resetting to the top (Booth 2026-07-09c).
  }, [filter, selTopicId, deferredSearch]);

  // Justify a list-mode term to the very top (just below the filters). Fires a
  // few staggered attempts so it survives a card→list layout switch, where the
  // FlatList needs a beat to re-measure rows before scrollToIndex can land
  // (Booth 2026-07-09c). onScrollToIndexFailed backstops early attempts.
  const scrollTermToTop = (id: string) => {
    const idx = visible.findIndex((e) => e.id === id);
    if (idx < 0) return;
    const go = () => listRef.current?.scrollToIndex({ index: idx, viewPosition: 0, animated: false });
    requestAnimationFrame(go);
    setTimeout(go, 120);
    setTimeout(go, 320);
  };

  // ── The main list's row renderer (perf hunt 2026-10-03) ─────────────────
  // It was an inline arrow, and FlatList without `strictMode` re-wraps
  // renderItem every render anyway — so EVERY parent render (each keystroke in
  // search, each dictation partial, the search field's settle-to-green, a popup
  // scroll) re-rendered every mounted row: icons, SVG glyphs, highlighted text.
  // Now it is memoized on exactly what a row reads, the list runs in
  // strictMode, and the search highlight follows `deferredSearch` (the same
  // query `visible` was filtered by) — so a keystroke repaints the field at
  // once and the rows only when the results themselves change.
  const scrollTermToTopRef = useRef(scrollTermToTop);
  scrollTermToTopRef.current = scrollTermToTop;
  const renderEntryRow = useCallback(
    ({ item }: { item: Entry }) => {
      // Ask for this row's definition the first time it is drawn.
      if (!item.definition) queueDefinition(item.id);
      if (ttsBeg) queuePlain(item.id);
      // List view expands INLINE; card view stays compact and opens the
      // popup overlay instead (below).
      const expanded = !cardView && expandedIds.has(item.id);
      const d = details[item.id];
      const mediaUrl = mediaById[item.id];
      // Active search query → highlight its occurrences GREEN in the term
      // and definition so the reader spots it (owner 2026-08-01).
      const hq = deferredSearch.trim();
      return (
        <Pressable
          style={cardView ? styles.cardItem : [styles.entry, expanded && styles.entryExpanded]}
          onPress={() => {
            if (cardView) {
              openPopupRoot(item.id); // card tap = popup trail root
              return;
            }
            const willExpand = !expandedIds.has(item.id);
            toggleExpand(item.id);
            // List mode: justify the just-opened term to the top, right
            // below the filters, moving earlier terms out of the way
            // (Booth 2026-07-09b). Scrolling afterward is unaffected.
            if (willExpand) scrollTermToTopRef.current(item.id);
          }}
          // Demoted from a button (QA night 2026-09-01): this row wraps
          // real buttons — the links toggle, bookmark/star holds, speak,
          // share, media and (expanded) suggest-a-correction. As a button
          // it was invalid nesting on web and its label swallowed those
          // controls for screen readers. Semantics live on the term text;
          // its tap bubbles here (the ratified accordion pattern).
          accessible={false}
        >
          <View style={styles.entryHeader}>
            <View style={styles.entryTermWrap}>
              <Text
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                aria-expanded={expanded}
                style={[
                  styles.term,
                  { flexShrink: 1 },
                  cardView && styles.cardTerm,
                  expanded && styles.termExpanded,
                  // Calculator-backed terms used to turn the title purple
                  // (owner 2026-08-07); a CALCULATOR tag says it in words now
                  // (UX review 2026-10-15), so the title keeps its normal colour.
                ]}
              >
                {highlightNodes(item.term, hq)}
              </Text>
              {/* Every term a Calc Lab workspace covers carries a CALCULATOR
                  tag (UX review 2026-10-15) — the calculator link is inside. */}
              {isCalcBackedTerm(item.term) ? (
                <View style={styles.calcTag} accessibilityLabel="Calculator available">
                  <Text style={styles.calcTagText} maxFontSizeMultiplier={1.35}>CALCULATOR</Text>
                </View>
              ) : null}
              {/* Danger flag sits right next to the term (Booth 2026-07-15). */}
              {isHazardTerm(item.term) ? <CautionBadge iconOnly /> : null}
              {/* Media icon (user request 2026-07-18) — a term with art
                  shows a framed-image glyph; tap → media popup. */}
              {mediaUrl ? (
                <Pressable
                  onPress={() => setMediaPopup(mediaUrl)}
                  hitSlop={14}
                  accessibilityRole="button"
                  accessibilityLabel={`View ${item.term} image`}
                >
                  <MediaGlyph />
                </Pressable>
              ) : null}
            </View>
            <View style={styles.entryActions}>
              {/* The links toggle moved to the ONE "Glossary Links" button in
                  the count row (owner 2026-09-14) — no longer per-term. */}
              <SpeakButton text={speakTextFor(item, ttsBeg)} size={19} />
              {/* Share this term + definition (Booth 2026-07-18) — the
                  familiar box-with-up-arrow share glyph. */}
              <Pressable
                onPress={() => void shareTerm(item)}
                hitSlop={14}
                accessibilityRole="button"
                accessibilityLabel={`Share ${item.term}`}
              >
                <ShareIcon size={18} color={colors.textMuted} />
              </Pressable>
              {/* Hold-to-confirm (user request 2026-07-17): holding the
                  bookmark shows what it does before you commit. */}
              <HoldHintPressable
                onPress={() => {
                  if (toggleFav(item.id) !== null) ackList('fav');
                }}
                hint={bookmarks.has(item.id) ? 'Removes from Bookmarks' : 'Adds to Bookmarks'}
                selected={bookmarks.has(item.id)}
                accessibilityLabel={bookmarks.has(item.id) ? 'Remove bookmark' : 'Bookmark term'}
              >
                {/* Bookmark glyph sized down further vs the other row
                    icons (share 18 / speak 19 / star 19) — user request
                    2026-07-22. */}
                <BookmarkIcon
                  color={bookmarks.has(item.id) ? colors.purple : colors.textMuted}
                  filled={bookmarks.has(item.id)}
                  size={15}
                />
              </HoldHintPressable>
              {/* ★ Custom list toggle (user request 2026-07-18) — was
                  missing from the glossary row. */}
              <HoldHintPressable
                onPress={() => {
                  if (toggleTermList('starred', item.id) !== null) ackList('custom');
                }}
                hint={starred.has(item.id) ? 'Removes from My Custom List' : 'Adds to My Custom List'}
                selected={starred.has(item.id)}
                accessibilityLabel={starred.has(item.id) ? 'Remove from My Custom List' : 'Add to My Custom List'}
              >
                <DeckIcon
                  color={starred.has(item.id) ? colors.customList : colors.textMuted}
                  size={19}
                  fill={starred.has(item.id) ? 'rgba(63,211,230,0.22)' : 'none'}
                />
              </HoldHintPressable>
              {/* The +/- expand toggle was removed (user request
                  2026-07-23) — tapping the term row already shows/hides it. */}
            </View>
          </View>
          {/* Found by another name (2026-10-29): the card's real term above,
              the name that matched here. */}
          {aliasHitById.has(item.id) ? (
            <Text style={styles.alsoCalled}>{highlightNodes(aliasMatchLabel(aliasHitById.get(item.id)!), hq)}</Text>
          ) : null}
          {expanded && formatAlsoCalled(item.also_called) ? (
            <Text style={styles.alsoCalled}>{formatAlsoCalled(item.also_called)}</Text>
          ) : null}
          {/* When expanded, the term's media image sits right after the
              term for identification (user request 2026-07-18). */}
          {expanded && mediaUrl ? (
            <ExpoImage accessible
              source={{ uri: mediaUrl }}
              style={styles.inlineMedia}
              contentFit="contain"
              cachePolicy="memory-disk"
              transition={120}
              accessibilityRole="image"
              accessibilityLabel="Illustration for this term"
            />
          ) : null}
          {expanded ? (
            // Feature 1: cross-links live in the EXPANDED definition
            // (collapsed rows stay plain — the row tap owns them).
            // BEG order (Booth 2026-07-11): plain-English on top.
            <>
              <LinkedText
                text={ttsBeg ? plainById.get(item.id) || details[item.id]?.plain_english || item.plain_english || item.definition : item.definition}
                style={[styles.definition, ttsBeg && styles.definitionBeg]}
                selfId={item.id}
                index={termIndex}
                onLink={onLinkPress}
                onOpenCalc={onOpenCalc}
                highlight={hq}
                linksOn={linksOn}
              />
              <ShortReadNote kind={shortRead[item.id]} />
            </>
          ) : (
            /**
             * COLLAPSED ROW — clamped for a CAPPED reader (bug hunt
             * 2026-09-13, owner ruling the same night).
             *
             * This row used to print the COMPLETE definition with
             * `numberOfLines={cardView ? 2 : undefined}` — unclamped in
             * LIST view, which is the default. A guest could scroll all
             * 26,855 definitions in full and spend NONE of their weekly
             * fourteen, because the allowance is charged in toggleExpand
             * and nothing here opened anything. The 14/week was therefore
             * metering the EXPANDED breakdown only, while About, the
             * paywall, the upgrade sheet and the Auth guest line all said
             * "Free use includes 14 definitions a week".
             *
             * The owner's call was to make the app match the copy rather
             * than the copy match the accident: a preview identifies the
             * term, and reading it spends a lookup. The coach toast
             * ("Tap a term to expand … the complete definition") is true
             * for the first time.
             *
             * Gated on `capped`, NOT on cardView: that is
             * `meterKnown` (a KNOWN non-member), the same
             * predicate gateDefinitionOpen charges against — so members
             * and dev keep full collapsed definitions, and nothing clamps
             * before entitlement resolves.
             */
            <Text
              style={[styles.definition, ttsBeg && styles.definitionBeg]}
              numberOfLines={collapsedDefinitionLines(cardView, capped)}
            >
              {highlightNodes(ttsBeg ? plainById.get(item.id) || details[item.id]?.plain_english || item.plain_english || item.definition : item.definition, hq)}
            </Text>
          )}

          {/* In the Equations & Formulas view, surface the term's symbolic
              formula (and its plain-language form) right on the row. */}
          {filter === 'equations' && formulaById[item.id] ? (
            <View style={styles.formulaWrap}>
              <Text style={styles.formulaSymbolic}>{formulaById[item.id].symbolic}</Text>
              {formulaById[item.id].words ? (
                <Text style={styles.formulaWords}>{formulaById[item.id].words}</Text>
              ) : null}
            </View>
          ) : null}

          {expanded &&
            (d ? (
              <TermDetails
                d={d}
                term={item.term}
                selfId={item.id}
                index={termIndex}
                onLink={onLinkPress}
                definition={item.definition}
                begFirst={ttsBeg}
                mistakesReadable={isMember}
                mistakesLockLine={mistakesLockLine}
                onLabAction={onLabAction}
                onOpenCalc={onOpenCalc}
                linksOn={linksOn}
              />
            ) : detailErrs[item.id] ? (
              // [72]: a failed detail fetch — say so and give a retry, not
              // a "Loading…" that never resolves.
              <Pressable
                onPress={() => retryDetails(item.id)}
                accessibilityRole="button"
                accessibilityLabel={`Couldn't load details for ${item.term}. Tap to retry.`}
                style={styles.detailRetryHit}
              >
                <Text style={styles.detailError}>Couldn’t load details — tap to retry</Text>
              </Pressable>
            ) : (
              <Text style={styles.detailLoading}>Loading…</Text>
            ))}
        </Pressable>
      );
    },
    // `defRev`: definitions merge INTO the entry objects, so the bump is the
    // only signal that a row's text changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [queueDefinition, cardView, expandedIds, details, mediaById, deferredSearch, openPopupRoot, toggleExpand, ttsBeg, plainById, queuePlain, shareTerm, toggleFav, ackList, bookmarks, starred, termIndex, onLinkPress, onOpenCalc, linksOn, shortRead, capped, filter, formulaById, isMember, mistakesLockLine, onLabAction, detailErrs, retryDetails, aliasHitById, defRev],
  );

  // Help for this screen (internal-help pass, owner 2026-09-08).
  const glossaryHelp = useScreenHelp({
    title: 'Using the Glossary',
    intro:
      'Every professional-audio term in one place — search it, follow the links between related terms, switch how definitions read, and save the ones you want to keep.',
    sections: [
      { heading: 'SEARCH', body: 'Type any term in the search box. Results rank by the closest match, and the letters you typed are highlighted.' },
      { heading: 'BEG / ADV', body: 'Tap BEG/ADV above the list to switch between plain English (BEG) and the official, technical wording (ADV).' },
      { heading: 'CARD VIEW', body: 'The green full-screen button opens card view, one term at a time; the inward-arrows button takes you back to the full list. Tap a term in the list to open its definition and learning levels.' },
      { heading: 'GLOSSARY LINKS', body: 'Inside a definition, words that have their own entry show in blue — tap one to jump straight to that term. Use the LINKS button beside BEG/ADV to turn those links on or off everywhere; it glows blue when they’re on.' },
      { heading: 'CALCULATOR (Σ)', body: 'A blue word followed by a small purple Σ can also be calculated: tap the word for its definition, or tap the Σ to open that term’s calculator in the Audio Calculator Laboratory.' },
      { heading: 'SAVE & FILTER', body: 'Bookmark a term, or tap the three-card icon to add it to My Custom List. Then use the All, Topic, Bookmarks, CUSTOM STUDY LIST and Recent buttons to show just those terms. Press and hold Bookmarks or CUSTOM STUDY LIST to see the whole list.' },
    ],
    links: [{ label: 'Open the Audio Calculator Laboratory', onPress: () => (navigation as any).navigate('CalcLab') }],
  });

  // Stable FlatList extraData (launch audit 2026-09-09): this was a fresh array
  // literal every render, which FlatList compares by reference — so any parent
  // state change (popup trail, media viewer, coach marks, scroll) forced a
  // re-render of every mounted row. Memoizing restores the bail-out. IMPORTANT:
  // it must list EVERY reactive value the row reads — bookmarks, starred and
  // isMember included (they drive the star/bookmark glyphs and the Common-
  // Mistakes body), which the old always-new array silently covered.
  // `capped` is listed as well as `isMember` and it is NOT redundant: capped is
  // `meterKnown` (a KNOWN non-member), so it flips when ENTITLEMENT
  // RESOLVES even though isMember never moved. It drives the collapsed row's
  // clamp — leave it out and a guest's rows keep rendering full definitions for
  // the rest of the session, which is the exact hole this clamp closes.
  const rowExtraData = useMemo(
    () => [expandedIds, focusedId, details, cardView, ttsBeg, plainById, termIndex, mediaById, filter, formulaById, deferredSearch, aliasHitById, detailErrs, linksOn, bookmarks, starred, isMember, capped, shortRead, defRev, mistakesLockLine],
    [expandedIds, focusedId, details, cardView, ttsBeg, plainById, termIndex, mediaById, filter, formulaById, deferredSearch, aliasHitById, detailErrs, linksOn, bookmarks, starred, isMember, capped, shortRead, defRev, mistakesLockLine],
  );

  // GLOSSARY LOCK (owner 2026-09-10): a full-screen lock card over the DIMMED
  // glossary. Rendered as a Modal (below, just before </ImageBackground>) so it
  // sits above everything and captures all touches — no scroll / search / lists
  // — while the glossary stays mounted and dimmed behind it. The reopen-after-
  // upgrade effect returns the user to their last term after they buy in.
  //
  // ⛔ FOCUS-GATED (bug hunt 2026-09-30, pass 2). GET ACADEMY MEMBERSHIP pushes
  // the Paywall — a `presentation: 'modal'` screen — while this lock's own
  // Modal stayed visible: iOS will not present over an open Modal, so the
  // conversion button did nothing at all (Android drew the Paywall beneath
  // the lock). Hidden while the Glossary is not the focused screen; coming
  // back still locked shows it again, and the focus effect re-checks the week.
  const lockOverlay = (
    <GlossaryLockView
      visible={locked && isFocused && !lockHandoff}
      resetAt={resetAt}
      limit={lockLimit}
      onExit={exitGlossary}
      onMembership={() => {
        if (lockHandoff) return; // a second tap during the hand-off
        if (lastViewedTermRef.current) {
          // Silent on purpose: a one-shot return-to-term hand-off the app sets itself, not the user's change.
          void AsyncStorage.setItem(RETURN_TERM_KEY, lastViewedTermRef.current).catch(() => {});
        }
        // Close the lock FIRST and present the Paywall once its dismissal has
        // finished — iOS refuses a presentation while a Modal animates away.
        setLockHandoff(true);
        paywallHandoff(() => (navigation as unknown as { navigate: (r: string) => void }).navigate('Paywall'));
      }}
      onExpired={() => {
        // Window elapsed while sitting on the lock → re-check; if the user now
        // has lookups, lift the lock AND ensure the corpus is loaded.
        void getGlossaryStatus(capMode).then((u) => {
          if (!u.unavailable && u.allowed) {
            setLocked(false);
            if (entries.length === 0) void reloadCorpus();
          }
        });
      }}
    />
  );

  // NOT NOW (owner 2026-09-13). A Modal for the same reason the lock is one:
  // it has to cover the glossary completely — there is nothing behind it the
  // reader is entitled to yet — while staying re-askable and escapable.
  const deviceKeyOverlay = (
    <GlossaryDeviceKeyView
      visible={keyState === 'declined'}
      onAllow={() => void grantDeviceKey()}
      onSignIn={() =>
        // The same route Settings' "Sign in / create account" takes. Splash now
        // reads an anonymous session as NO account, so this lands on Auth.
        (navigation as unknown as { reset: (s: object) => void }).reset({
          index: 0,
          routes: [{ name: 'Splash' }],
        })
      }
      onExit={exitGlossary}
    />
  );

  /** CARDS/LIST and ADV/BEG — rendered in the filter row (owner 2026-10-14), or in
   *  the header while a card popup hides that row. */
  // Σ (the Calculator Laboratory shortcut) was removed from the Glossary (owner 2026-10-14).
  const cardsToggle = (inRow: boolean) => (
    <>
          {/* Cards/List toggle lives here now — always visible, both modes, so it
              stays reachable even while a term/popup is expanded (Booth 2026-07-09b). */}
          <Pressable
            style={[styles.headerToggle, inRow && styles.rowToggle, styles.cardsToggleGreen]}
            onPress={() => {
              // Toggle the view ONLY — keep the focused term (Booth 2026-07-09c).
              // Popup trail ⇄ inline list expansion carry the focused term.
              const goingToList = cardView;
              setCardView((v) => !v);
              if (goingToList) {
                const top = popupTrail.length ? popupTrail[popupTrail.length - 1].id : null;
                if (top) {
                  setPopupTrail([]);
                  setExpandedIds((prev) => new Set(prev).add(top));
                  setFocusedId(top);
                  void fetchDetails(top);
                  scrollTermToTop(top);
                } else if (focusedId) {
                  scrollTermToTop(focusedId);
                }
              } else if (focusedId && popupTrail.length === 0) {
                openPopupRoot(focusedId); // inline term follows into card view
              }
            }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={cardView ? 'Switch to list view' : 'Switch to cards view'}
          >
            {/* The Flashcards full-screen glyph to open card view, inward arrows to leave it
              (owner 2026-10-14, replacing the CARDS / LIST words). */}
          {cardView ? (
            <ExitFullscreenIcon color={colors.green} size={20} />
          ) : (
            <FullscreenIcon color={colors.green} size={20} />
          )}
          </Pressable>
    </>
  );
  /** SHOW / HIDE LINKS in the filter row (owner 2026-11-10: "clear but not
   *  take up too much space"). ONE control for the whole glossary (2026-09-14);
   *  beside BEG/ADV: both change how the definition text reads, and the first line has room for it at phone width. On: blue border, fill and
   *  word, the blue of the linked words. Off: grey outline, slashed icon. The
   *  colour still sweeps across the word (2026-09-29). */
  const linksToggle = (
    <Pressable
      onPress={() => setLinksOn(!linksOn)}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityState={{ selected: linksOn }}
      accessibilityLabel={linksOn ? 'Turn glossary definition links off' : 'Turn glossary definition links on'}
      style={[styles.headerToggle, styles.rowToggle, linksOn ? styles.linksRowOn : styles.linksRowOff]}
    >
      <LinksToggleLabel on={linksOn} onColor={LINK_BLUE} label="LINKS" fontSize={13} />
    </Pressable>
  );
  const begToggle = (inRow: boolean) => (
    <>
          {/* Which definition the speakers read (Booth 2026-07-10):
              ADV = official definition (default) · BEG = plain English. */}
          <Pressable
            style={[styles.headerToggle, inRow && styles.rowToggle]}
            onPress={() => {
              const next = !ttsBeg;
              setTtsBeg(next);
              // The user's switch: a refusal is told (owner 2026-10-03).
              const reportRefused = armSaveFailureReport();
              void AsyncStorage.setItem(TTS_MODE_KEY, next ? '1' : '0').catch(() => reportRefused());
              // Swapping BEG/ADV changes the open definition's length, which used
              // to shove it off-screen (owner 2026-08-05). Re-anchor the focused
              // term to the top so the definition just swaps in place.
              if (!cardView && focusedId) scrollTermToTop(focusedId);
            }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={
              ttsBeg
                ? 'Beginner mode: plain-English shown first and read aloud. Switch to advanced.'
                : 'Advanced mode: the official definition shown first and read aloud. Switch to beginner.'
            }
          >
            {/* BEG/ADV label now uses the standard amber header colour — the
                purple/blue tinting was removed (user request 2026-07-22). */}
            {/* Both modes named, the live one lit (owner 2026-10-14: "BEG/ADV"). */}
          <Text style={[styles.headerToggleText, inRow && styles.rowToggleText]}>
            <Text style={ttsBeg ? null : styles.toggleOff}>BEG</Text>
            <Text style={styles.toggleOff}>/</Text>
            <Text style={ttsBeg ? styles.toggleOff : null}>ADV</Text>
          </Text>
          </Pressable>
    </>
  );
  return (
    <ImageBackground
      source={loading ? BG_GLOSSARY : undefined}
      // paddingBottom: the bottom nav (which carried the home-indicator inset)
      // is hidden on this screen since 2026-10-11.
      style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      imageStyle={styles.bgImage}
      // resizeMode as a PROP (owner 2026-09-29, tablet pass): react-native-web
      // ignores it inside imageStyle, so the art sat as a narrow strip on a
      // wide landscape iPad in the preview. The prop works on every platform.
      resizeMode="cover"
    >
      {glossaryHelp.sheet}
      <View style={styles.header}>
        {/* HOME key (owner 2026-10-11) in place of the glossary book mark. */}
        <Pressable
          onPress={() => (navigation as any).navigate('Home')}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Home"
        >
          <NavIcon icon="Home" lit />
        </Pressable>
        {/* The Glossary's mark (owner 2026-10-14) BEFORE the title, as on the
            hubs ("🎧 LEARNING LABS"), owner 2026-11-20: the circle menu's open
            A–Z book. Decorative. */}
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <PlaceArt place="gloss" size={30} />
        </View>
        {/* Shrinks to its line rather than "GL…" at the largest text sizes
            (build 36 tester); at font scale 2 it fits at full size. */}
        <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>GLOSSARY</Text>
        {/* BEG/ADV and full screen sit in the filter row (owner 2026-10-14); they
            come up here only while a CARD popup hides that row, so LIST is always reachable. */}
        {popupTrail.length > 0 ? (
          <>
            {begToggle(false)}
            {cardsToggle(false)}
          </>
        ) : null}
        <View style={{ flex: 1 }} />
        {/* The term count lives ONLY above the list now (single source of truth).
            The duplicate header count was removed (owner 2026-09-14) — it could
            even disagree with the list count during paging. */}
        <HelpDot onPress={glossaryHelp.open} label="Help — using the glossary" />
      </View>

      {/* The search field shows in BOTH list and card view (owner 2026-10-23:
          "Search should be visible in both modes" — reverses 2026-10-14). */}
      <View style={styles.searchBox}>
        {/* Search glyph always on the left (Booth 2026-07-15). */}
        <Text style={styles.searchGlyph}>⌕</Text>
        <TextInput
          style={[
            styles.searchInput,
            searchGreen && styles.searchInputDone,
            // Bold while a definition is open; back to regular when it closes.
            anyExpanded && styles.searchInputExpanded,
          ]}
          value={search}
          onChangeText={onSearchChange}
          placeholder="Search by term"
          placeholderTextColor={colors.textMuted}
          autoCorrect={false}
          returnKeyType="done"
          ref={searchRef}
          accessibilityLabel="Search by term"
        />
        {/* Clear ✕ moved to the RIGHT; the keyboard's own Return/Done key (and
            drag-to-dismiss) replaces the old DONE button (Booth 2026-07-15). */}
        {search.length > 0 ? (
          <Pressable
            onPress={clearSearch}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
          >
            <Text style={styles.searchClear}>✕</Text>
          </Pressable>
        ) : null}
        {/* Tap to dictate the search instead of typing (owner 2026-08-01).
            Absent until a build bundles the speech-recognition native module. */}
        {GlossaryDictation ? <GlossaryDictation onText={onSearchChange} /> : null}
      </View>

      {/* Filters never scroll — they wrap in place (Booth 2026-07-09b). In LIST
          mode they stay visible even while a definition is expanded (the term
          justifies up just below them); only a CARD popup hides them. */}
      {popupTrail.length === 0 && (
        <>
      <View style={styles.chipRow}>
        {begToggle(true)}
        {linksToggle}
        <Chip
          label="All"
          accent="#37e05f"
          active={filter === 'all'}
          onPress={() => {
            setFilter('all');
            setTopicPickerOpen(false);
          }}
        />
        <Chip
          // The topic LIST button (owner 2026-08-06): always reads "Topic" and
          // never morphs into "Equations ✓" — that relabel made the list button
          // look like it disappeared. The Equations & Formulas view is still
          // reachable inside this picker; while it's active the chip stays
          // "Topic ✓" (amber) so the list button is consistent and re-openable.
          label={(filter === 'topic' && selTopic) || filter === 'equations' ? 'Topic ✓' : 'Topic'}
          active={filter === 'topic' || filter === 'equations'}
          accent="#ffc64d"
          onPress={() => {
            // Remember what was showing, so closing with nothing picked can go
            // back to it (owner ruling 2026-12-02). Re-opening the list while a
            // topic is already shown keeps the older answer.
            if (filter !== 'topic') preTopicFilterRef.current = filter;
            setFilter('topic');
            setTopicPickerOpen(true); // reopen the A–Z list to re-pick
          }}
        />
        {/* Bookmark filter — the bookmark glyph up top (user request 2026-07-22).
            Tap filters to bookmarked terms; HOLD opens the internal list. */}
        <Chip
          label="Bookmarks"
          accent="#b45bff"
          active={filter === 'favorites'}
          icon={(c) => (
            // Icon only — count removed; the total is shown in the top-right
            // "# Terms" readout (user request 2026-07-24).
            <AckFlash n={ack.fav}>
              <View style={styles.chipIconWrap}>
                <BookmarkIcon color={favLit ? colors.purple : c} filled={filter === 'favorites'} size={17} />
              </View>
            </AckFlash>
          )}
          onPress={() => {
            setFilter('favorites');
            setTopicPickerOpen(false);
          }}
          onLongPress={openBookmarkPopup}
        />
        {/* Custom list (★ starred) filter — new (user request 2026-07-22). */}
        <Chip
          label="Custom Study List"
          accent={CUSTOM_CYAN}
          active={filter === 'custom'}
          icon={(c) => (
            // [deck] CUSTOM STUDY [headphones] LIST (owner 2026-10-16): the deck
            // leads; STUDY is in the Study orange (owner 2026-11-24, "orange everywhere"),
            // tying the list to studying. Count lives in the "# Terms" readout.
            <View style={styles.chipIconWrap}>
              {/* The deck stays cyan, as on Enrollments, lit or not (owner 2026-10-14). */}
              <AckFlash n={ack.custom}>
                <DeckIcon color={CUSTOM_CYAN} size={16} fill={filter === 'custom' ? `${CUSTOM_CYAN}33` : 'none'} />
              </AckFlash>
              <Text style={[styles.chipText, { color: c }]}>
                CUSTOM <Text style={{ color: STUDY_COLOR }}>STUDY</Text>
              </Text>
              <View style={{ marginLeft: -2 }}>
                <StudyGlyph size={14} />
              </View>
              <Text style={[styles.chipText, { color: c }]}>LIST</Text>
            </View>
          )}
          onPress={() => {
            setFilter('custom');
            setTopicPickerOpen(false);
          }}
          onLongPress={() => setTermListModal({ title: 'My Custom List', kind: 'starred' })}
        />
        <Chip
          label="Recent"
          accent="#ffffff"
          active={filter === 'recent'}
          onLongPress={() => setTermListModal({ title: 'Recent', kind: 'recent' })}
          onPress={() => {
            setFilter('recent');
            setTopicPickerOpen(false);
          }}
        />
        {cardsToggle(true)}
      </View>

        </>
      )}

      {/* Results region — the topic picker OVERLAYS it at full height so the
          A–Z list is never cut off (Booth 2026-07-07). */}
      <View style={styles.resultsRegion}>
        <FlatList
          ref={listRef}
          data={visible}
          keyExtractor={(e) => e.id}
          // The last term scrolls clear of the MENU button (the root already
          // pads the bottom inset).
          contentContainerStyle={[cardView ? styles.cardList : styles.list, { paddingBottom: menuClearance(insets.bottom) - insets.bottom }]}
          initialNumToRender={20}
          maxToRenderPerBatch={30}
          windowSize={7}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          onScrollToIndexFailed={(info) => {
            // Variable row heights → the target may be unmeasured. Nudge toward
            // it, then retry once layout settles (Booth 2026-07-09b).
            listRef.current?.scrollToOffset({
              offset: info.averageItemLength * info.index,
              animated: false,
            });
            setTimeout(
              () => listRef.current?.scrollToIndex({ index: info.index, viewPosition: 0, animated: true }),
              80,
            );
          }}
          {...NO_TOUCH_DELAY}
          // Cite the number of returns above the generated list (user request
          // 2026-07-17). Hidden while loading or when the list is empty (the
          // empty component covers that case).
          ListHeaderComponent={
            // While the corpus pages in, keep the "please wait" banner visible as
            // the header even after the first rows arrive (owner 2026-08-06 — the
            // message used to vanish the instant any term showed, because it only
            // lived in the empty slot). Once loaded, show the result count.
            loading ? (
              <GlossaryLoading count={cachedCount} landed={cachedCount != null} />
            ) : visible.length === 0 ? null : (
              <View style={styles.resultHeaderRow}>
                <Text style={styles.resultCount}>
                  {filter === 'all' && !search.trim()
                    ? // Unfiltered: every searchable term, "Also called" names included (owner 2026-11-27).
                      `${searchableTotal.toLocaleString()} term${searchableTotal === 1 ? '' : 's'}`
                    : // A filter or search is active — these are RESULTS, labeled by what narrowed them.
                      `${visible.length.toLocaleString()} result${visible.length === 1 ? '' : 's'} · ${filterLabel}`}
                </Text>
                {/* The definition-links toggle moved to the filter row (owner
                    2026-11-10): see linksToggle below. */}
              </View>
            )
          }
          ListFooterComponent={
            /* OFFLINE READOUT + the save control. Below the list rather than in
               the header: it is a one-off action, not something to step over on
               every visit. Hidden entirely on web, where the store cannot
               outlive a reload and the offer would be a lie. */
            !OFFLINE_AVAILABLE || loading || !offlineStats?.terms ? null : (
              <View style={styles.offlineRow}>
                <Text style={styles.offlineLabel}>USE THE GLOSSARY WITH NO SIGNAL</Text>
                {/* ⛔ OFFERED TO EVERYONE, DONE BY MEMBERS (owner 2026-09-22:
                    "only member can save all to phone - yes offer the option -
                    let user decide"). Hiding it from non-members would leave
                    them never knowing the app can do this; the decision is
                    theirs to make, which needs them to know it exists.
                    `!resolved ||` keeps the member view during the entitlement
                    round-trip — the house rule, since flashing a lock at
                    somebody who has paid is the worse error. */}
                {!resolved || isMember || !upsell ? (
                  <>
                    <Text style={styles.offlineStat}>
                      {offlineStats.definitions >= offlineStats.terms
                        ? `Saved on this device — all ${Math.max(searchableTotal, offlineStats.terms).toLocaleString()} terms work with no connection.`
                        : `${offlineStats.definitions.toLocaleString()} of ${offlineStats.terms.toLocaleString()} definitions saved on this device.`}
                    </Text>
                    {offlineStats.definitions >= offlineStats.terms || (resolved && !isMember) ? null : (
                      <Pressable
                        onPress={() => void saveWholeGlossary()}
                        accessibilityRole="button"
                        accessibilityLabel={
                          savingOffline
                            ? 'Stop saving the glossary to this device'
                            : 'Save the whole glossary to this device for use with no signal'
                        }
                        style={({ pressed }) => [styles.offlineBtn, pressed && { opacity: 0.7 }]}
                      >
                        <Text style={styles.offlineBtnText}>
                          {savingOffline ? 'SAVING — TAP TO STOP' : 'SAVE ALL FOR OFFLINE'}
                        </Text>
                      </Pressable>
                    )}
                    <Text style={styles.offlineHint}>
                      {resolved && !isMember
                        ? tierUnconfirmedCopy
                        : savingOffline
                        ? 'Keep this screen open. You can carry on reading while it saves.'
                        : 'Working on a ship, on a flight, or out on a tour with no wi-fi? Save the whole glossary now and every term stays readable with no signal at all. About 4 MB. Terms you read are kept automatically either way.'}
                    </Text>
                  </>
                ) : (
                  <>
                    <Text style={styles.offlineStat}>
                      {/* Every searchable name, like the other totals (owner 2026-11-27), and
                          "this device" (owner 2026-11-21) — toddler P1 2026-12-01. */}
                      Academy members can save all {Math.max(searchableTotal, offlineStats.terms).toLocaleString()} terms to this
                      device and read them with no connection.
                    </Text>
                    <Text style={styles.offlineHint}>
                      Working on a ship, on a flight, or out on a tour with no wi-fi — the glossary keeps
                      working when nothing else does. Terms you have already read stay on this device
                      either way.
                    </Text>
                    <Pressable
                      onPress={() => {
                        if (lastViewedTermRef.current) {
                          // Silent on purpose: a one-shot return-to-term hand-off the app sets itself, not the user's change.
                          void AsyncStorage.setItem(RETURN_TERM_KEY, lastViewedTermRef.current).catch(() => {});
                        }
                        (navigation as unknown as { navigate: (r: string) => void }).navigate('Paywall');
                      }}
                      accessibilityRole="button"
                      accessibilityLabel="See Academy membership, which lets you save the whole glossary to this device"
                      style={({ pressed }) => [styles.offlineBtn, pressed && { opacity: 0.7 }]}
                    >
                      <Text style={styles.offlineBtnText}>SEE MEMBERSHIP</Text>
                    </Pressable>
                  </>
                )}
              </View>
            )
          }
          ListEmptyComponent={
            loading ? null : loadError && entries.length === 0 ? (
              <View style={styles.offlineCard}>
                <Text style={styles.offlineText}>
                  Couldn’t load the glossary right now. Nothing you’ve saved is affected — check
                  your connection and retry, and email info@proaudiotrainingacademy.com if it
                  keeps failing.
                </Text>
                <View style={{ width: 180 }}>
                  <StudioButton label="Retry" variant="secondary" small onPress={reloadCorpus} />
                </View>
              </View>
            ) : filter === 'recent' && recentUnreadable && !search.trim() ? (
              // An unreadable Recent list is not an empty one (hunt 12, K2).
              <Text style={styles.empty}>{RECENT_UNREADABLE}</Text>
            ) : filter === 'custom' && starredUnreadable && !search.trim() ? (
              // …nor the Custom (★) list or the Bookmarks (hunt 13, K2).
              <Text style={styles.empty}>{CUSTOM_UNREADABLE}</Text>
            ) : filter === 'favorites' && bookmarksUnreadable && !search.trim() ? (
              <Text style={styles.empty}>{BOOKMARKS_UNREADABLE}</Text>
            ) : filter === 'custom' && !search.trim() ? (
              // An empty Custom list with no search is not a failed search
              // (toddler hunt 2026-10-14 #31e) — say how to add terms.
              <Text style={styles.empty}>{CUSTOM_EMPTY}</Text>
            ) : (
              // Empty state as help (Pillar C): say what to do next, and turn a
              // genuinely missing term into a suggestion instead of a dead end.
              <View style={{ paddingTop: 12, gap: 10 }}>
                <Text style={[styles.empty, { paddingTop: 0 }]}>
                  No results for {search.trim() || filterLabel}
                  {search.trim() && (filter === 'topic' ? selTopicId != null : filter !== 'all') ? ` in ${whereLabel()}.` : '. Try a shorter word or a different spelling.'}
                </Text>
                {/* A search inside a narrowed list (owner 2026-12-11): one tap runs
                    the same words over every term instead of a dead end. */}
                {search.trim() && (filter === 'topic' ? selTopicId != null : filter !== 'all') ? (
                  <View style={{ width: 220 }}>
                    <StudioButton label={SEARCH_ALL_INSTEAD} variant="secondary" small onPress={searchAllTerms} />
                  </View>
                ) : null}
                {/* "Suggest as a new term" only after a search of EVERY term: in a
                    narrowed list the term may well exist (Pixel check 2026-12-11,
                    "7.1" in Recent offered to suggest 7.1). */}
                {search.trim() && !(filter === 'topic' ? selTopicId != null : filter !== 'all') ? (
                  <Pressable
                    onPress={() => sendFeedback('term', search.trim(), { screen: 'Glossary' })}
                    accessibilityRole="button"
                    accessibilityLabel={`Suggest ${search.trim()} as a new term`}
                    style={{ alignSelf: 'flex-start' }}
                  >
                    <Text style={{ fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1.2, color: colors.amber }}>
                      SUGGEST “{search.trim().toUpperCase()}” AS A NEW TERM ›
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            )
          }
          extraData={rowExtraData}
          renderItem={renderEntryRow}
          // With a memoized renderItem, strictMode lets each mounted row skip
          // a parent render that changed nothing it shows (perf hunt 2026-10-03).
          {...STRICT_ROWS}
        />

        {/* Term popup — card taps AND cross-link hops land here (Feature 1).
            The trail unwinds one hop per back (pill or tap on the body),
            restoring each term's scroll position; ✕ closes the whole trail.
            The list beneath is untouched, so closing returns the reader to
            exactly where they were. */}
        {popupTop
          ? (() => {
              const item = entryById.get(popupTop.id);
              if (!item) return null;
              const d = details[popupTop.id];
              const prev =
                popupTrail.length > 1 ? entryById.get(popupTrail[popupTrail.length - 2].id) : null;
              return (
                <View style={styles.cardPopupBackdrop}>
                  <View style={styles.cardPopup}>
                    <View style={styles.cardPopupBar}>
                      {prev ? (
                        <Pressable
                          onPress={popupBack}
                          hitSlop={14}
                          accessibilityRole="button"
                          accessibilityLabel={`Back to ${prev.term}`}
                          style={styles.popupBackPill}
                        >
                          <Text style={styles.popupBackText} numberOfLines={1}>
                            ‹ {prev.term}
                          </Text>
                        </Pressable>
                      ) : (
                        <View />
                      )}
                      <Pressable
                        onPress={() => setPopupTrail([])}
                        hitSlop={{ top: 22, bottom: 22, left: 22, right: 22 }}
                        accessibilityRole="button"
                        accessibilityLabel="Close"
                        style={styles.cardPopupClose}
                      >
                        <Text style={styles.cardPopupCloseText}>✕</Text>
                      </Pressable>
                    </View>
                    <ScrollView
                      ref={popupScrollRef}
                      style={{ flex: 1 }}
                      contentContainerStyle={styles.cardPopupContent}
                      showsVerticalScrollIndicator
                      keyboardShouldPersistTaps="handled"
                      onScroll={(e) => {
                        popupScrollY.current = e.nativeEvent.contentOffset.y;
                      }}
                      scrollEventThrottle={32}
                    >
                      {/* Term row sits OUTSIDE the back handler: tapping the
                          term NAME re-roots to that term's definition (stays,
                          drops the back trail); the speaker just speaks (Booth
                          2026-07-11). */}
                      <View style={styles.cardPopupTermRow}>
                        <Pressable
                          onPress={() => openPopupRoot(item.id)}
                          style={{ flexShrink: 1 }}
                          accessibilityRole="button"
                          accessibilityLabel={`${item.term} definition`}
                        >
                          <Text style={styles.cardPopupTerm}>{item.term}</Text>
                        </Pressable>
                        {/* Danger flag next to the term (Booth 2026-07-15). */}
                        {isHazardTerm(item.term) ? <CautionBadge iconOnly /> : null}
                        {mediaById[item.id] ? (
                          <Pressable
                            onPress={() => setMediaPopup(mediaById[item.id])}
                            hitSlop={14}
                            accessibilityRole="button"
                            accessibilityLabel={`View ${item.term} image`}
                          >
                            <MediaGlyph />
                          </Pressable>
                        ) : null}
                        <SpeakButton text={speakTextFor(item, ttsBeg)} size={24} />
                        {/* Share from the open card too, not only the list (owner 2026-10-14). */}
                        <Pressable
                          onPress={() => void shareTerm(item)}
                          hitSlop={14}
                          accessibilityRole="button"
                          accessibilityLabel={`Share ${item.term}`}
                        >
                          <ShareIcon size={22} color={colors.textMuted} />
                        </Pressable>
                      </View>
                      {/* The card's other names (2026-10-29); no line when none. */}
                      {formatAlsoCalled(item.also_called) ? (
                        <Text style={styles.alsoCalled}>{formatAlsoCalled(item.also_called)}</Text>
                      ) : null}
                      {/* Media image right after the term (user request 2026-07-18). */}
                      {mediaById[item.id] ? (
                        <ExpoImage accessible
                    source={{ uri: mediaById[item.id] }}
                    style={styles.inlineMedia}
                    contentFit="contain"
                    cachePolicy="memory-disk"
                    transition={120}
                    accessibilityRole="image"
                    accessibilityLabel={`Illustration for ${item.term}`}
                  />
                      ) : null}
                      {/* Tap anywhere on the definition/details → go BACK one hop;
                          tapping a term LINK navigates forward instead
                          (onLinkPress sets suppressBack, popupBack skips). */}
                      {/* ⛔ NOT an accessibility element (APE-STUDIO-W/R/S
                          nested-element sweep, 2026-10-08): as the "Back"
                          button it WRAPPED the definition and every detail,
                          link, lab and calculator key — so on iOS a screen
                          reader heard one element, "Back", and the definition
                          was never read. The text and keys now read on their
                          own; the escape gesture goes back one hop. */}
                      <Pressable onPress={popupBack} accessible={false} onAccessibilityEscape={popupBack}>
                        <LinkedText
                          text={ttsBeg ? plainById.get(item.id) || details[item.id]?.plain_english || item.plain_english || item.definition : item.definition}
                          style={styles.cardPopupDef}
                          selfId={item.id}
                          index={termIndex}
                          onLink={onLinkPress}
                          // Honor the links toggle here too (user bug 2026-08-12:
                          // the card popup's main definition ignored it).
                          linksOn={linksOn}
                          onOpenCalc={popupOpenCalc}
                        />
                        <ShortReadNote kind={shortRead[item.id]} />
                        {d ? (
                          <TermDetails
                            d={d}
                            term={item.term}
                            selfId={item.id}
                            index={termIndex}
                            onLink={onLinkPress}
                            definition={item.definition}
                            begFirst={ttsBeg}
                            mistakesReadable={isMember}
                            mistakesLockLine={mistakesLockLine}
                            onLabAction={onLabAction}
                            onOpenCalc={popupOpenCalc}
                            linksOn={linksOn}
                          />
                        ) : detailErrs[item.id] ? (
                          // [72]: retry instead of a permanent "Loading…".
                          // suppressBack so this tap doesn't also pop the trail
                          // (same trick the in-definition term links use).
                          <Pressable
                            onPress={() => {
                              suppressBack.current = true;
                              retryDetails(item.id);
                            }}
                            accessibilityRole="button"
                            accessibilityLabel={`Couldn't load details for ${item.term}. Tap to retry.`}
                            style={styles.detailRetryHit}
                          >
                            <Text style={styles.detailError}>Couldn’t load details — tap to retry</Text>
                          </Pressable>
                        ) : (
                          <Text style={styles.detailLoading}>Loading…</Text>
                        )}
                      </Pressable>
                    </ScrollView>
                  </View>
                </View>
              );
            })()
          : null}

        {/* Feature 1 — disambiguation chooser: a matched word with multiple
            senses opens this small sheet; picking a sense opens it. */}
        {chooser ? (
          <View style={styles.chooserBackdrop}>
            <Pressable accessibilityRole="button" style={{ flex: 1 }} onPress={() => setChooser(null)} accessibilityLabel="Dismiss" />
            <View style={styles.chooserSheet}>
              <Text style={styles.chooserTitle}>WHICH SENSE?</Text>
              {chooser.map((id) => {
                const e = entryById.get(id);
                if (!e) return null;
                return (
                  <Pressable
                    key={id}
                    style={styles.chooserRow}
                    onPress={() => openLinked(id)}
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${e.term}`}
                  >
                    <Text style={styles.chooserTerm} numberOfLines={1}>
                      {e.term}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {filter === 'topic' && topicPickerOpen && (
          topicLinksLocked ? (
            // View-only for non-members (user request 2026-07-25): the topic list
            // stays FULLY readable, but the rows don't ACTIVATE the filter — each
            // shows a MEMBERS lock and, on tap, raises a brief membership hint
            // (viewing is fine; only selecting a topic is gated). A ✕ closes it,
            // since a row tap no longer selects/closes.
            <View style={styles.topicOverlay}>
              <View style={styles.topicLockedHeader}>
                <Text style={styles.topicOverlayTitle}>SELECT A TOPIC · A–Z</Text>
                <Pressable
                  onPress={closeTopicPicker}
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel="Close topic list"
                >
                  <Text style={styles.cardPopupCloseText}>✕</Text>
                </Pressable>
              </View>
              <Text style={styles.topicLockHint}>{upsell ? COPY.upgradePhrase : tierUnconfirmedCopy}</Text>
              <View style={styles.topicListRow}>
              <ScrollView ref={topicScrollRef} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" {...NO_TOUCH_DELAY}>
                {topicsUnreadable && topicsAZ.length === 0 ? <Text style={styles.empty}>{TOPICS_UNREADABLE}</Text> : null}
                {/* Terms with Equations & Formulas is a free cross-topic
                    reference list, so it stays SELECTABLE even here where
                    per-topic links are member-locked (user request 2026-07-26). */}
                {topicsAZ.map((t, i) => [
                  i === equationsAt ? equationsRow : null,
                  <Pressable
                    key={t.id}
                    style={styles.topicRow}
                    onLayout={topicFirstOfLetter.has(t.id) ? (e) => (topicLetterY.current[azLetterOf(t.name)] = e.nativeEvent.layout.y) : undefined}
                    onPress={() =>
                      upsell
                        ? setTopicGate(true)
                        : tierReadFailed
                          ? notify('Membership not confirmed', MEMBERSHIP_NOT_CONFIRMED)
                          : notify('One moment', 'Still checking your account. Try again in a moment.')
                    }
                    accessibilityRole="button"
                    accessibilityLabel={upsell ? `${t.name} — active membership required to filter` : t.name}
                  >
                    <Text style={styles.topicRowText}>{t.name}</Text>
                    {upsell ? <Text style={styles.topicMembersTag}>🔒 MEMBERS</Text> : null}
                  </Pressable>,
                ])}
                {equationsAt === -1 ? equationsRow : null}
              </ScrollView>
              {/* A–Z fast-scroll strip (UX review 2026-10-15). */}
              {topicsAZ.length > 12 ? <AZIndex present={topicLetters} onPick={jumpToTopicLetter} /> : null}
              </View>
            </View>
          ) : (
            <View style={styles.topicOverlay}>
              <Text style={styles.topicOverlayTitle}>SELECT A TOPIC · A–Z</Text>
              <View style={styles.topicListRow}>
              <ScrollView ref={topicScrollRef} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" {...NO_TOUCH_DELAY}>
                {topicsUnreadable && topicsAZ.length === 0 ? <Text style={styles.empty}>{TOPICS_UNREADABLE}</Text> : null}
                {/* The cross-topic filter (only the terms that ARE
                    equations/formulas) sits A–Z with the T's. Not member-gated. */}
                {topicsAZ.map((t, i) => {
                  const active = selTopicId === t.id;
                  return [
                    i === equationsAt ? equationsRow : null,
                    <Pressable
                      key={t.id}
                      style={[styles.topicRow, active && styles.topicRowActive]}
                      onLayout={topicFirstOfLetter.has(t.id) ? (e) => (topicLetterY.current[azLetterOf(t.name)] = e.nativeEvent.layout.y) : undefined}
                      onPress={() => {
                        setSelTopicId(t.id);
                        setTopicPickerOpen(false);
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      aria-pressed={active}
                    >
                      <Text style={[styles.topicRowText, active && { color: colors.amber }]}>{t.name}</Text>
                    </Pressable>,
                  ];
                })}
                {equationsAt === -1 ? equationsRow : null}
              </ScrollView>
              {/* A–Z fast-scroll strip (UX review 2026-10-15). */}
              {topicsAZ.length > 12 ? <AZIndex present={topicLetters} onPick={jumpToTopicLetter} /> : null}
              </View>
            </View>
          )
        )}
      </View>

      {coach.visible && (
        // Docked under the list (toddler hunt 2026-10-14 #31d): floating, it
        // covered the rows; the root's insets.bottom padding keeps it clear of
        // Android's three-button bar.
        // Owner 2026-11-20: the hint says what a tap does IN THIS VIEW (card
        // view opens the popup; a metered list row is clamped, so a tap
        // expands it; a member's list row already shows the whole definition,
        // so a tap opens its learning levels), and a tap on the pill retires it.
        // It sits above the MENU button in the corner.
        <CoachMark
          docked
          text={glossaryCoachText(cardView, capped)}
          bottom={MENU_BUTTON_LIFT + MENU_BUTTON + 8}
          onDismiss={coach.retire}
        />
      )}

      {/* Share preview pop-up (user request 2026-07-17). */}
      <ShareTermSheet payload={sharePayload} onClose={() => setSharePayload(null)} />

      {/* Media viewer (user request 2026-07-18) — tap anywhere to close. */}
      <Modal supportedOrientations={ALL_ORIENTATIONS} accessibilityViewIsModal visible={!!mediaPopup} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setMediaPopup(null)}>
        {/* ONE element: the backdrop says what is shown AND how to close it.
            The image inside was a second element nested in this one —
            unreachable on iOS (APE-STUDIO-W/R/S nested-element sweep). */}
        <Pressable
          style={styles.mediaBackdrop}
          onPress={() => setMediaPopup(null)}
          accessibilityRole="button"
          accessibilityLabel="Enlarged term illustration. Tap to close."
          onAccessibilityEscape={() => setMediaPopup(null)}
        >
          {mediaPopup ? (
            <ExpoImage accessible={false}
              source={{ uri: mediaPopup }}
              style={styles.mediaFull}
              contentFit="contain"
              cachePolicy="memory-disk"
            />
          ) : null}
          <Text style={styles.mediaHint}>TAP TO CLOSE</Text>
        </Pressable>
      </Modal>

      {/* Held-chip term list (user request 2026-07-22) — the members of one set
          (Bookmarks / Custom / Recent). Tap a term to open it; the select icons
          re-tag it into any list. Mirrors the Flashcards held-chip list. */}
      <Modal supportedOrientations={ALL_ORIENTATIONS} accessibilityViewIsModal visible={!!termListModal} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setTermListModal(null)}>
        <View style={styles.tlBackdrop}>
          <Pressable
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            onPress={() => setTermListModal(null)}
            accessibilityRole="button"
            accessibilityLabel="Dismiss"
          />
          <View style={styles.tlCard}>
            <Text style={styles.tlTitle}>
              {(termListModal?.title ?? '').toUpperCase()} · {termListRows.length}
            </Text>
            {/* Virtualized 2026-09-11: this set can hold hundreds of terms (the
                corpus is ~21k), and every row was mounted on open. Nothing
                nests it — the popup card is a plain View inside the Modal — so
                the FlatList simply replaces the ScrollView; same style,
                scrollbar, touch-delay and empty copy. */}
            <FlatList
              data={termListRows}
              keyExtractor={termListKey}
              renderItem={renderTermListRow}
              extraData={termListModal}
              style={{ flexGrow: 0 }}
              showsVerticalScrollIndicator
              // The card is height-capped (tlCard maxHeight 78%) and the list is
              // flexGrow:0, so its viewport is content-driven: render enough on
              // the first pass to overflow that cap, or the card would size to a
              // short first batch and then visibly grow. ~24 rows ≈ 740pt.
              initialNumToRender={24}
              maxToRenderPerBatch={12}
              windowSize={7}
              ListEmptyComponent={
                // Empty state as help (Pillar C): each list says how it fills.
                <Text style={styles.tlEmpty}>
                  {loading
                    ? 'Your terms are still loading — open this list again in a moment.'
                    : loadError
                    ? 'Your terms couldn’t be loaded. Nothing has been removed from this list — check your connection and open it again.'
                    : termListModal?.kind === 'recent' && recentUnreadable
                      ? RECENT_UNREADABLE
                      : termListModal?.kind === 'starred' && starredUnreadable
                      ? CUSTOM_UNREADABLE
                      : termListModal?.kind === 'bookmark' && pickedBookmarksUnreadable
                      ? BOOKMARKS_UNREADABLE
                      : termListModal?.kind === 'starred'
                      ? (
                          // The custom list's own 3-card icon, not a ★ (owner 2026-10-16).
                          <>
                            No terms yet — tap <DeckIcon color={colors.customList} size={15} /> on any term to build My
                            Custom List.
                          </>
                        )
                      : termListModal?.kind === 'recent'
                        ? 'Nothing yet — terms you open will appear here.'
                        : 'No terms in this set.'}
                </Text>
              }
              {...NO_TOUCH_DELAY}
            />
            <Pressable style={styles.tlClose} onPress={() => setTermListModal(null)} accessibilityRole="button" accessibilityLabel="Close list">
              <Text style={styles.tlCloseText}>CLOSE</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Single bookmark popup (redesign, user request 2026-07-25) — the SELECTED
          context's bookmarked terms up top (each re-taggable via the select
          icons), then an OTHER LISTS switcher for every other context that holds
          bookmarks. Closing confirms if terms were removed from the shown list. */}
      <Modal supportedOrientations={ALL_ORIENTATIONS} accessibilityViewIsModal visible={bmOpen} transparent animationType="fade" statusBarTranslucent onRequestClose={requestCloseBookmarkPopup}>
        <View style={styles.tlBackdrop}>
          <Pressable
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            onPress={requestCloseBookmarkPopup}
            accessibilityRole="button"
            accessibilityLabel="Dismiss"
          />
          <View style={styles.tlCard}>
            <Text style={styles.tlTitle}>{ctxName(bmCtx).toUpperCase()} · {bmRows.length}</Text>
            {/* Virtualized 2026-09-11. The OTHER LISTS switcher scrolls in the
                SAME scroller as the bookmarks (it always did), and it alone is
                ~167 rows — Glossary + every topic — so it is folded into the one
                FlatList as flattened rows rather than left as a non-virtualized
                footer. The 'otherHeader' row draws the rule/spacing the wrapping
                bmOtherWrap View used to draw, so the layout is unchanged. */}
            <FlatList
              data={bmPopupRows}
              keyExtractor={bmPopupKey}
              renderItem={renderBmPopupRow}
              extraData={bmCtx}
              style={{ flexGrow: 0 }}
              showsVerticalScrollIndicator
              // See the held-chip list above: enough on the first pass to fill
              // the height-capped card, so it never sizes short and then grows.
              initialNumToRender={24}
              maxToRenderPerBatch={12}
              windowSize={7}
              {...NO_TOUCH_DELAY}
            />
            <Pressable style={styles.tlClose} onPress={requestCloseBookmarkPopup} accessibilityRole="button" accessibilityLabel="Close list">
              <Text style={styles.tlCloseText}>CLOSE</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Topic-filter member gate (user request 2026-07-25) — a brief hint that
          selecting a topic needs active membership; the optional EXPLORE button
          routes to the paywall (user-initiated, never automatic). */}
      <PrePaywallPrompt
        visible={topicGate}
        onClose={() => setTopicGate(false)}
        title="Members only"
        lines={['Filtering the glossary by topic is an active-membership feature.', COPY.upgradePhrase]}
        primaryLabel="EXPLORE MEMBERSHIP?"
        onPrimary={() => {
          // Same hand-off as the weekly lock's (pass 2): the Paywall is a
          // modal presentation, and iOS refuses one while this prompt's own
          // Modal is still fading out — EXPLORE MEMBERSHIP did nothing.
          setTopicGate(false);
          paywallHandoff(() => (navigation as any).navigate('Paywall'));
        }}
      />

      {/* Glossary intro placeholder (Booth 2026-07-18).
          ⛔ HELD until the reader can actually use the glossary (owner
          2026-09-22). On a fresh install this drew at the same instant as the
          device-key consent dialog — two overlays through each other, AGREE and
          NOT NOW lost inside a paragraph of welcome copy. It is held for the
          whole key decision ('unknown' while probing, 'ask' while the dialog is
          up, 'mint' mid-mint, 'declined' behind the NOT NOW card) and for the
          weekly lock, because an intro about using the glossary makes no sense
          on top of something saying you cannot. Holding only defers it — the
          seen flag is written on dismiss, so it still appears, once, after. */}
      {glossaryIntro.visible ? (
        <IntroSheet introKey="glossary" onDismiss={glossaryIntro.dismiss} />
      ) : commitmentIntro.visible ? (
        <IntroSheet introKey="commitment" onDismiss={commitmentIntro.dismiss} />
      ) : customIntro.visible ? (
        <IntroSheet introKey="glossaryCustom" onDismiss={customIntro.dismiss} />
      ) : null}
      {/* Weekly-lookup HARD LOCK over the dimmed glossary (owner 2026-09-10). */}
      {lockOverlay}
      {deviceKeyOverlay}
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg, paddingHorizontal: 16, gap: 12 },
  bgImage: { resizeMode: 'cover' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingTop: 16 },
  // flexShrink so the GLOSSARY title yields FIRST when the row is tight — the
  // right-side "N Terms" count stays fully anchored on the right (owner 2026-08-01).
  title: { flexShrink: 1, marginLeft: 10, fontFamily: fonts.oswaldSemiBold, fontSize: 17, letterSpacing: 1.4, color: colors.textPrimary },
  headerToggle: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4.5,
    borderWidth: 1,
    borderColor: colors.amber,
    backgroundColor: 'rgba(216,160,74,0.12)',
  },
  // In the filter row: the chips' fixed height and type (owner 2026-10-14).
  rowToggle: { height: 40, paddingVertical: 0, paddingHorizontal: 14, justifyContent: 'center' },
  rowToggleText: { fontSize: 13 },
  /** Card view: the active search, shown small with a clear ✕ (2026-10-15). */
  /** Full screen / ✕ wears the Flashcards green (owner 2026-10-14). */
  cardsToggleGreen: { borderColor: colors.green, backgroundColor: 'rgba(55,224,95,0.10)' },
  /** The mode that is NOT live, on the BEG/ADV key. */
  toggleOff: { opacity: 0.38 },
  /** ✕ = leave card view (the Flashcards full-screen close). */
  cardViewClose: { fontSize: 16, letterSpacing: 0 },
  headerToggleText: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.amber,
  },
  // Σ → Audio Calculator Laboratory (owner 2026-07-29), purple to set it apart
  // from the amber view toggles; sized to match the toggle buttons' height.
  sigmaBtn: {
    paddingHorizontal: 11,
    paddingVertical: 3,
    borderRadius: 4.5,
    borderWidth: 1,
    borderColor: colors.purple,
    backgroundColor: 'rgba(180,91,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sigmaText: { fontFamily: fonts.oswaldSemiBold, fontSize: 16, lineHeight: 20, color: colors.purple },
  // Nudged in from the right edge so the "ms" of "Terms" clears the phone's
  // Right-justified, NEVER shrinks (flexShrink 0) so it can't be pushed off the
  // right/beveled edge — it stays anchored right and grows inward/leftward as the
  // number gets larger (owner 2026-08-01).
  searchBox: {
    height: 44,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#3a3a3a',
    backgroundColor: '#101010',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 10,
  },
  searchGlyph: { fontSize: 16, color: colors.textMuted },
  searchClear: { fontSize: 15, color: colors.textSub, paddingHorizontal: 1 },
  searchInput: { flex: 1, fontFamily: fonts.barlowRegular, fontSize: 15, color: colors.textPrimary, paddingVertical: 0 },
  // GREEN once a search has settled and its results are shown (owner 2026-08-01).
  /**
   * The settled search text turns the same green as the highlight it produced.
   * Measured in the browser: the colour was ALREADY identical in both places —
   * rgb(55,224,95) — so only the WEIGHT ever differed.
   */
  searchInputDone: { color: '#37e05f' },
  /**
   * BOLD ONLY WHILE A DEFINITION IS OPEN (owner 2026-09-22: "expanded def =
   * bold. compacted definitions = regular").
   *
   * The weight tracks the reading state, not the search state: it thickens
   * while a definition is expanded and drops back the moment it closes, so the
   * field echoes what the reader is actually looking at. An earlier pass tied
   * it to the search having settled, which left it permanently bold and said
   * nothing.
   */
  searchInputExpanded: { fontFamily: fonts.barlowSemiBold },
  // Constrain the horizontal filter scroller so it can't grow to fill the
  // column and shove the list down (Booth 2026-07-09 black-gap fix).
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  pickerWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 2 },
  resultsRegion: { flex: 1 },
  topicListRow: { flex: 1, flexDirection: 'row' },
  topicOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.screenBg,
    borderWidth: 1,
    borderColor: 'rgba(255,180,0,.35)',
    borderRadius: 8,
  },
  topicOverlayTitle: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 12,
    letterSpacing: 1.8,
    color: colors.amberLabel,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairlineDim,
  },
  topicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 15, // generous target — easy, imprecise tapping
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  topicRowActive: { backgroundColor: '#1d1607' },
  // "Terms with Equations & Formulas" row, A–Z in the topic picker — PURPLE
  // accent (owner 2026-08-07: equations/calculator = purple), so it reads as a
  // special cross-topic filter, not a topic.
  equationsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 15,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(168,130,255,0.28)',
    backgroundColor: 'rgba(168,130,255,0.07)',
  },
  equationsRowText: {
    flexShrink: 1,
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 14,
    letterSpacing: 0.6,
    color: colors.purple,
  },
  equationsCount: { fontFamily: fonts.mono, fontSize: 13, color: colors.purple },
  // Formula shown on a row in the Equations & Formulas view.
  formulaWrap: { marginTop: 8, gap: 2 },
  formulaSymbolic: { fontFamily: fonts.mono, fontSize: 16, lineHeight: 24, color: colors.cyanBright },
  formulaWords: { fontFamily: fonts.barlowItalic, fontSize: 14, lineHeight: 20, color: colors.textSub },
  // "Also called: …" / "matches: …" (2026-10-29) — the quiet secondary line,
  // in the formula words' type.
  alsoCalled: { fontFamily: fonts.barlowItalic, fontSize: 14, lineHeight: 20, color: colors.textSub, marginTop: 2 },
  topicRowText: { flexShrink: 1, fontFamily: fonts.barlowMedium, fontSize: 15, color: colors.textSecondary },
  // View-only topic overlay header: title + ✕ (rows no longer close it).
  topicLockedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.hairlineDim,
    paddingRight: 12,
  },
  // Small "MEMBERS" lock tag on each non-selectable topic row (view-only mode).
  topicMembersTag: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 10.5,
    letterSpacing: 1,
    color: colors.amberLabel,
  },
  // Veiled topic row for free users — enciphered + blurred, unreadable.
  topicRowVeiled: {
    fontFamily: fonts.mono,
    color: 'rgba(232,206,140,0.4)',
    textShadowColor: 'rgba(232,206,140,0.5)',
    textShadowRadius: 5,
    textShadowOffset: { width: 0, height: 0 },
    letterSpacing: 1,
  },
  topicLockHint: {
    fontFamily: fonts.barlowItalic,
    fontSize: 12.5,
    lineHeight: 17,
    color: '#7fd4ff',
    paddingHorizontal: 14,
    paddingBottom: 10,
  },
  // minHeight + centering so the icon-only Bookmarks chip is the SAME height
  // as the text chips beside it — top/bottom edges align (owner 2026-07-29).
  chip: {
    // Fixed height (owner 2026-08-05): a minHeight let the text chips grow a
    // touch taller than the icon-only Bookmarks chip, so it looked short. A fixed
    // height gives every filter button identical top/bottom edges.
    height: 40,
    paddingVertical: 0,
    paddingHorizontal: 14,
    borderRadius: 4.5,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1 },
  // Tablet (owner 2026-09-29): the term list and its expanded definitions sit
  // in the centred card column instead of running 990 pt wide. No-op on a phone.
  list: { paddingBottom: 16, ...cardColumn },
  empty: { fontFamily: fonts.barlowRegular, fontSize: 14, color: colors.textSub, paddingTop: 12 },
  offlineRow: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 28, gap: 8 },
  offlineLabel: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 10,
    letterSpacing: 1.8,
    color: colors.textMutedDeep,
    marginBottom: 2,
  },
  offlineStat: { fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18, color: colors.textSub },
  offlineBtn: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.amber,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: 'center',
  },
  offlineBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: colors.amber },
  offlineHint: { fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 16, color: colors.textMuted },
  offlineCard: { alignItems: 'center', gap: 14, paddingTop: 28, paddingHorizontal: 16 },
  offlineText: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 21, color: colors.textSub, textAlign: 'center' },
  // Loading panel (owner 2026-08-05) — shown while the corpus pages in.
  loadingBox: {
    marginTop: 64,
    alignSelf: 'center',
    maxWidth: 380,
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    // Translucent glass so the new background reads through the panel.
    backgroundColor: 'rgba(12,12,15,0.62)',
    gap: 10,
  },
  loadingKicker: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 2.4, color: colors.amber },
  loadingTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 24, letterSpacing: 0.6, color: colors.textPrimary },
  loadingSub: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 21, color: colors.textSecondary, textAlign: 'center' },
  // Result count above the list (user request 2026-07-17).
  resultCount: {
    // Barlow, not condensed Oswald (owner 2026-09-14): Oswald is the app's
    // UPPERCASE-label face and read cramped/odd for a number + lowercase word
    // ("26,855 terms"). Barlow is the readable body face used across the screen,
    // so the count now sits naturally with the rest of the content.
    fontFamily: fonts.barlowMedium,
    fontSize: 12.5,
    letterSpacing: 0.2,
    // Green (owner 2026-09-14).
    color: colors.green,
    paddingBottom: 8,
    paddingLeft: 2,
  },
  resultHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  // "Glossary Links" text button (owner 2026-09-14) — the single global toggle for
  // definition cross-links, sitting where SELECT used to. Icon + label share the
  // light-blue link colour when lit, grey when dimmed (colour set inline).
  linksRowOn: { borderColor: '#9fbede', backgroundColor: 'rgba(159,190,222,0.12)', paddingHorizontal: 8 },
  linksRowOff: { borderColor: colors.textMuted, backgroundColor: 'transparent', paddingHorizontal: 8 },
  entry: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#1a1a1a' },
  // Expanded rows get a BORDER around the whole term+definition (like the card
  // popup), persisting on scroll; several can be open at once (user request
  // 2026-07-18).
  entryExpanded: {
    backgroundColor: '#141210',
    marginHorizontal: -8,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,180,0,.45)',
    borderBottomColor: 'rgba(255,180,0,.45)',
    marginVertical: 4,
  },
  // In-definition media image, shown right after the term.
  inlineMedia: { width: '100%', height: 190, borderRadius: 10, marginTop: 8, marginBottom: 4, backgroundColor: '#0d0d0d' },
  // Full-screen media viewer.
  mediaBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,.92)', alignItems: 'center', justifyContent: 'center', padding: 16, gap: 16 },
  mediaFull: { width: '100%', height: '78%' },
  mediaHint: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 2, color: colors.textSub },
  // Card view
  viewToggleRow: { flexDirection: 'row', justifyContent: 'flex-end' },
  viewToggle: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#3a3a3a',
  },
  viewToggleText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: '#b9b9b9' },
  cardList: { paddingBottom: 16, gap: 12, ...cardColumn },
  cardItem: {
    backgroundColor: '#171717',
    borderWidth: 1,
    borderColor: colors.hairlineAlt,
    borderRadius: 12,
    padding: 16,
    // Very subtle gray lift so each card reads as its own surface (owner 2026-08-01).
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.28,
    shadowRadius: 3,
    elevation: 2,
  },
  cardItemExpanded: { backgroundColor: '#1a160e', borderColor: 'rgba(255,180,0,.35)', paddingVertical: 20 },
  cardTerm: { fontSize: 18 },
  cardPopupBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.screenBg, // opaque — hides the card list behind
  },
  cardPopup: {
    flex: 1,
    marginHorizontal: 4,
    marginTop: 4,
    marginBottom: 8,
    backgroundColor: '#1a160e',
    borderWidth: 1,
    borderColor: 'rgba(255,180,0,.4)',
    borderRadius: 14,
    overflow: 'hidden',
  },
  cardPopupContent: { padding: 20, paddingTop: 8, paddingBottom: 32, ...readingColumn },
  // Popup header bar: back pill (trail) left · ✕ right (Feature 1).
  cardPopupBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 4,
    gap: 10,
  },
  popupBackPill: {
    flexShrink: 1,
    borderRadius: 4.5,
    borderWidth: 1,
    borderColor: 'rgba(91,176,255,.5)',
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  popupBackText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 0.6, color: '#7fbfff' },
  // In-definition cross-links (Feature 1) — distinct but not heavy. Color is
  // the halfway point between link blue #7fbfff and body text #e6e6e6 so
  // dense text still reads smoothly (Booth 2026-07-10).
  // Search-hit highlight (owner 2026-08-01): the matched letters print GREEN
  // (colour only, so they keep the surrounding font) so they stand out in the
  // term + definition and the reader spots the searched word instantly.
  hlMatch: { color: '#37e05f' },
  termLink: {
    // One shade darker blue (user request 2026-07-18).
    color: LINK_BLUE,
    textDecorationLine: 'underline',
    textDecorationColor: 'rgba(159,190,222,0.35)',
  },
  // Squared purple Σ that trails a calculator-backed link word (owner 2026-09-14),
  // matching the top Σ (calculator) button — an inline View (true square) with the
  // same rounded corners, purple border, and faint purple fill. Tapping opens the
  // word's calculator.
  calcSigmaBox: {
    width: 16,
    height: 16,
    borderRadius: 4.5,
    borderWidth: 1,
    borderColor: colors.purple,
    backgroundColor: 'rgba(180,91,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    // Oswald caps sit low in their line box; paddingBottom shrinks the centering
    // area at the bottom so the flex-centered Σ lifts to sit optically centered
    // (deterministic, unlike transform/margin on a flex child). Tuned on device.
    paddingBottom: 2,
    // Inline views sit on the baseline; nudge down slightly so the box centers on
    // the x-height of the surrounding definition text.
    transform: [{ translateY: 3 }],
  },
  calcSigmaChar: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 12,
    lineHeight: 12,
    color: colors.purple,
    textAlign: 'center',
    includeFontPadding: false,
  },
  // Disambiguation chooser sheet.
  chooserBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  chooserSheet: {
    backgroundColor: '#161616',
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    borderWidth: 1,
    borderColor: '#2c2c2c',
    padding: 16,
    paddingBottom: 24,
    gap: 4,
  },
  chooserTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.8, color: colors.amberLabel, marginBottom: 6 },
  chooserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#2a2a2a',
  },
  chooserTerm: { flexShrink: 1, fontFamily: fonts.oswaldMedium, fontSize: 16, color: colors.textPrimary },
  chooserCode: { fontFamily: fonts.mono, fontSize: 12, color: colors.textMuted },
  cardPopupCloseLegacy: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Bigger, looser close-button target (Booth 2026-07-11).
  cardPopupClose: { paddingVertical: 6, paddingHorizontal: 10, marginRight: -4 },
  cardPopupCloseText: { fontFamily: fonts.oswaldSemiBold, fontSize: 19, color: colors.amber },
  cardPopupTermRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardPopupTerm: {
    fontFamily: fonts.oswaldMedium,
    fontSize: 26,
    letterSpacing: 0.4,
    color: colors.amber,
    textShadowColor: 'rgba(255,180,0,.35)',
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 0 },
  },
  cardPopupDef: {
    fontFamily: fonts.barlowMedium,
    fontSize: 17,
    lineHeight: 26,
    color: colors.textSecondary,
    marginTop: 8,
  },
  cardPopupHint: {
    fontFamily: fonts.barlowCondensedMedium,
    fontSize: 12,
    letterSpacing: 0.8,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 20,
  },
  entryHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  entryTermWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  entryActions: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  entryChevron: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, color: colors.textSubAlt },
  // Custom-list star (starred) — amber when on, muted otherwise.
  customStar: { fontSize: 19, color: colors.textMuted },
  customStarOn: {
    color: colors.amber,
    textShadowColor: 'rgba(255,180,0,.5)',
    textShadowRadius: 7,
    textShadowOffset: { width: 0, height: 0 },
  },
  // Expand/collapse +/− — deliberately a touch smaller than the action icons.
  entryExpand: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 15,
    lineHeight: 18,
    color: colors.textSubAlt,
    width: 14,
    textAlign: 'center',
  },
  favStar: { fontSize: 18, color: colors.textMuted },
  favStarOn: {
    color: colors.amber,
    textShadowColor: 'rgba(255,180,0,.5)',
    textShadowRadius: 7,
    textShadowOffset: { width: 0, height: 0 },
  },
  // Glossary text +1pt (Booth 2026-07-08): term 15→16, definition 13→14,
  // detail body 14→15 for readability.
  term: { fontFamily: fonts.oswaldMedium, fontSize: 17, letterSpacing: 0.4, color: colors.textPrimary },
  termExpanded: {
    fontSize: 21,
    color: colors.amber,
    textShadowColor: 'rgba(255,180,0,.35)',
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 0 },
  },
  // CALCULATOR tag beside a calculator-backed term (replaced the purple title,
  // UX review 2026-10-15). Purple = the calculator colour app-wide.
  calcTag: {
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: 'rgba(168,130,255,.7)',
    backgroundColor: 'rgba(168,130,255,.12)',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  calcTagText: { fontFamily: fonts.oswaldSemiBold, fontSize: 10, letterSpacing: 1, color: colors.purple },
  // Same text style as the detail sections — the primary definition must not
  // read dimmer than the rest (Booth 2026-07-10). The purple (technical) / blue
  // (plain English) tinting was removed — both now use the standard body colour
  // (user request 2026-07-22).
  definition: { fontFamily: fonts.barlowMedium, fontSize: 16, lineHeight: 25, color: colors.textSecondary, marginTop: 4 },
  definitionBeg: {},
  detailBlock: { marginTop: 10, gap: 12 },
  detailSection: { gap: 4 },
  detailEyebrow: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.6, color: colors.amberLabel },
  // Audio Learning Lab action row (only on READY terms — learningProfiles.ts).
  labActionWrap: { gap: 7 },
  labActionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  labActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,198,77,.5)',
    backgroundColor: '#17140c',
    paddingVertical: 9,
    paddingHorizontal: 13,
  },
  labActionText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 0.5, color: colors.amber },
  // "Open in Calculator" deep-link (owner 2026-08-07) — purple to match the
  // equation title styling; the Σ echoes the glossary's global calculator button.
  calcLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(168,130,255,.5)',
    backgroundColor: '#15111f',
    paddingVertical: 9,
    paddingHorizontal: 13,
    marginBottom: 4,
  },
  calcLinkSigma: { fontFamily: fonts.oswaldSemiBold, fontSize: 16, lineHeight: 18, color: colors.purple },
  calcLinkText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 0.5, color: colors.purple },
  detailBody: { fontFamily: fonts.barlowMedium, fontSize: 16, lineHeight: 25, color: colors.textSecondary },
  /** The plain line that closes the lab's Common Mistakes on a card. */
  labMistakesClosing: { marginTop: 8 },
  // "Suggest a correction" affordance at the foot of each detail reveal.
  researchRow: { marginTop: 14 },
  suggestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 12,
    paddingVertical: 4,
  },
  suggestIcon: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, color: '#7fd4ff' },
  suggestText: { fontFamily: fonts.barlowMedium, fontSize: 13.5, color: '#7fd4ff' },
  // RELATED TERMS as tappable pills (Booth 2026-07-11).
  relatedWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  relatedLink: {
    fontFamily: fonts.barlowMedium,
    fontSize: 14,
    color: '#5bb0ff',
    borderWidth: 1,
    borderColor: 'rgba(91,176,255,.4)',
    borderRadius: 6,
    paddingVertical: 5,
    paddingHorizontal: 10,
    overflow: 'hidden',
  },
  relatedPlain: {
    fontFamily: fonts.barlowMedium,
    fontSize: 14,
    color: colors.textSub,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 6,
    paddingVertical: 5,
    paddingHorizontal: 10,
    overflow: 'hidden',
  },
  // CM4: entitlement-locked section body (verbatim §2 copy).
  lockedBody: {
    fontFamily: fonts.barlowItalic,
    fontSize: 14.5,
    lineHeight: 21,
    color: colors.textSub,
    borderLeftWidth: 2,
    borderLeftColor: 'rgba(255,180,0,.45)',
    paddingLeft: 8,
  },
  // Veiled (locked) Common Mistakes — the enciphered real lines, smeared blurry
  // and faint-gold, with a bottom fade + upgrade CTA (Booth 2026-07-11).
  veilWrap: {
    borderLeftWidth: 2,
    borderLeftColor: 'rgba(255,180,0,.45)',
    paddingLeft: 8,
    paddingBottom: 4,
    overflow: 'hidden',
  },
  veilText: {
    fontFamily: fonts.mono,
    fontSize: 14,
    lineHeight: 22,
    letterSpacing: 1,
    color: 'rgba(232,206,140,0.42)',
    // Heavy shadow smears the enciphered glyphs into an unreadable blur.
    textShadowColor: 'rgba(232,206,140,0.55)',
    textShadowRadius: 5,
    textShadowOffset: { width: 0, height: 0 },
  },
  veilFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 22,
    height: 34,
  },
  veilLock: {
    fontFamily: fonts.barlowItalic,
    fontSize: 13.5,
    lineHeight: 19,
    color: colors.amber,
    marginTop: 6,
  },
  detailLoading: { fontFamily: fonts.mono, fontSize: 12, color: colors.textMuted, marginTop: 10 },
  // Same voice as the term popup's `partial` note: amber = the thing to act on.
  shortReadNote: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 18, color: colors.amber, marginTop: 8 },
  // [72]: failed detail fetch — amber (never colour alone: it also says "retry")
  // on a 44pt-tall hit area.
  detailError: { fontFamily: fonts.mono, fontSize: 12, color: colors.amberLabel },
  detailRetryHit: { marginTop: 10, minHeight: 44, justifyContent: 'center' },
  // Bookmark filter chip: glyph + optional count, laid out in a row.
  chipIconWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  // Held-chip term list overlay (user request 2026-07-22) — mirrors Flashcards.
  tlBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  tlCard: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '78%',
    backgroundColor: '#161719',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#2c2d31',
    padding: 18,
  },
  tlTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.4, color: colors.amber, marginBottom: 10 },
  tlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#202022',
    paddingVertical: 2,
  },
  tlItem: { flex: 1, fontFamily: fonts.barlowRegular, fontSize: 15, lineHeight: 26, color: '#7fbfff' },
  tlCount: { fontFamily: fonts.mono, fontSize: 13, color: colors.textSecondary, marginLeft: 8 },
  tlEmpty: { fontFamily: fonts.barlowItalic, fontSize: 14, color: colors.textMuted },
  // "OTHER LISTS" switcher inside the single bookmark popup (user request 2026-07-25).
  bmOtherWrap: { marginTop: 14, borderTopWidth: 1, borderTopColor: '#242427', paddingTop: 10 },
  bmOtherLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.4, color: colors.textMuted, marginBottom: 4 },
  tlClose: { marginTop: 12, alignItems: 'center', paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#3a3a3a' },
  tlCloseText: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.4, color: colors.textSubAlt },
});
