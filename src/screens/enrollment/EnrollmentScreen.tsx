/**
 * Enrollment — the user's enrollment MANAGEMENT screen. 5th page of the Awards
 * swipe pager.
 *
 * 2026-07-22 pass (user feedback): slim "Continue Learning" banner (no top
 * Last-Study/Return row), all containers compacted vertically, ☰ drag handle to
 * reorder (PanResponder — no lib), filter chips (A–Z · Favorites · Completed ·
 * Not started), shrunk LED meters. Colour = free/on: GREEN when a topic is
 * accessible (free OR member) and active — the ACTIVE pill + Study button follow
 * that state (gray otherwise). Free = the two free enrollment topics; among the
 * core courses only Professional Audio Safety is free.
 *
 * Non-paid users browse/search freely; any WRITE opens PrePaywallPrompt.
 * FOLLOW-UPS: "Continue"/"Study" open the study Dashboard (not the exact topic);
 * drag uses an estimated row height (no gesture lib).
 */
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { officialTopicName } from '../../data/officialTopicNames';
import { ActivityIndicator, Animated, LayoutAnimation, PanResponder, Pressable, ScrollView, StyleSheet, Text, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import { animationsAllowed } from '../../features/settings/a11y';
import { useDecorativeMotion } from '../../features/settings/decorativeMotion';
import { useOverlaysSuppressed } from '../../features/dev/popupSuppressStore';
import { Modal } from '../../components/DimModal';
import { HoldToActivate } from '../../components/HoldToActivate';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { BACK_GLYPH_MAX_SCALE, STUDY_COLOR, colors, fonts, studyRgba } from '../../theme/tokens';
import { PrePaywallPrompt } from '../../components/PrePaywallPrompt';
import { HomeSetupSheet } from './HomeSetupSheet';
import { DeckIcon } from '../../components/DeckIcon';
import { HomeIcon } from '../../components/HomeIcon';
import { NavIcon } from '../../components/nav/NavIcon';
import { LedMeter, segmentsForPct } from '../../components/LedMeter';
import { fetchV3CurriculumStrict, fetchV3ProgramsStrict, fetchV3CertsStrict, type V3Field, type V3Credential } from '../../data/v3Curriculum';
import {
  COREQ_TOPIC_GS,
} from '../awards/awardsData';
import { useEntitlement } from '../../features/commercial/EntitlementProvider';
import { useGuestWording, useMemberGate } from '../../features/commercial/useTier';
import { useEnrollmentProgress } from '../../features/enrollment/enrollmentProgress';
import {
  addTopics,
  addTopicsUnloaded,
  getEnrollment,
  isEnrolled as isEnrolledNow,
  isFreeEnrollGs,
  moveTopic,
  pruneInvalidGs,
  removeTopic,
  resetEnrollment,
  setActiveMany,
  toggleActive,
  toggleTopic,
  useEnrollment,
  useEnrollmentReadState,
  type EnrollTopic,
} from '../../features/enrollment/enrollmentStore';
import { planWholeRemoval, removableOnBundleDrop, wholeRemovalBody } from '../../features/enrollment/enrollmentPlan';
import { useEnrollGate } from '../../features/commercial/MembershipGate';
import {
  addBundle,
  bundleKey,
  getBundles,
  moveBundle,
  removeBundle,
  setBundleLoaded,
  setBundleSlugs,
  useBundles,
  useBundlesHydrated,
  useBundlesReadState,
  type BundleKind,
  type EnrolledBundle,
} from '../../features/enrollment/enrolledBundlesStore';
import {
  HOME_MAX,
  ensureHome,
  removeHome,
  removeHomeBundle,
  toggleHome,
  toggleHomeBundle,
  useHomeBundles,
  useHomeGs,
} from '../../features/home/homeCardsStore';
import { FLAGGED_TOPIC_ID, FLAGGED_TOPIC_NAME, readTermList, useTermList, useTermListUnreadable } from '../../features/flags/flaggedStore';
import { TermSelectIcons } from '../../features/flags/TermSelectIcons';
import { fetchGlossaryItemsByIds } from '../../features/study/api';
import { useLastStudyLocation } from '../../features/study/lastStudyLocation';
import { confirmDialog, notify, useModalHandoff } from '../../lib/confirm';
import { CERT_BLUE, CUSTOM_CYAN, EnrollmentSelection, PROGRAM_PURPLE, type CarouselCard } from './EnrollmentSelection';
import { chipForKind, firstIndexOfKind, stepDeck } from './deckNav';
import { RowTint, LAB_TINT, COREQ_TINT } from './RowTint';
import { LabScopeSweep } from './LabScopeSweep';
import { LabRequirementsSheet } from '../../components/LabRequirementsSheet';
import { requirementsForCredential, type LabRequirementRow } from '../../features/lab/labRequirementList';
import { labRequirementsFor } from '../../data/labRequirements';
import { AttractRing } from '../../features/onboarding/AttractCue';
import { markDeckStepped, useHomeAttract } from '../../features/onboarding/attractStore';
import { readingColumn } from '../../theme/readingColumn';
import { CERTIFICATE_REQUIRES_EXAM } from '../../features/finalExam/tenure';
import { HOME_SETUP_HIDDEN_FOR_LAUNCH } from '../../features/home/homeCardsStore';
import { menuClearance } from '../../components/nav/circleMenuPlaces';

/**
 * Audio Fundamentals — the one REQUIRED LAB in the shared core (the other
 * three co-requisites are ordinary study topics). It is gs 3081 within
 * COREQ_TOPIC_GS; named here so the lab-row branch and the ordering do not
 * each carry a bare number.
 */
const LAB_REQUIREMENT_GS = 3081;

const GREEN = '#37e05f';
const BLUE = '#7fbfff';
const GRAY = '#6b6b6b';


/** The deck load state as a framed text toggle (owner 2026-09-13): LOADED
 *  lights AMBER (blue until 2026-09-20 — it collided with this screen's STUDY
 *  blue), UNLOADED sits gray. Replaces the 3-card icon everywhere it
 *  meant "in the Dashboard deck" — the icon itself now belongs ONLY to My
 *  Custom List, whose identity it is. `dim` = core-locked (can't toggle). */
function LoadPill({ on, small, dim, live = true }: { on: boolean; small?: boolean; dim?: boolean; live?: boolean }) {
  // UNLOADED pills stay STATIC — the gray text + frame + fill never change shade
  // (owner 2026-09-14). Instead a soft light glow breathes AROUND the pill over an
  // 11 s cycle so an unloaded deck reads as "tap to load" without touching the type.
  // LOADED (amber) shows no glow; reduce-motion holds the glow at a steady mid level.
  const glow = useRef(new Animated.Value(0)).current;
  /**
   * ⛔ LOW-LIGHT GATE, not just reduced motion. This checked
   * `animationsAllowed()` alone, so in Low-Light Production Mode every
   * unloaded row kept an 11-second halo breathing — in the one mode whose
   * entire rule is that nothing may draw attention to itself unbidden.
   * The static resting opacity below is already the correct fallback.
   */
  const suppressed = useOverlaysSuppressed();
  // The motion half is the SUBSCRIBED shared gate (P10b 2026-10-02): the
  // per-render read missed a toggle made in the Settings modal.
  const decorative = useDecorativeMotion();
  // …and only while the page is SHOWING (hunt 6, 2026-10-03): every unloaded
  // row kept its loop running off-page in the Awards pager and under a pushed
  // screen — the `sweepLive` rule the lab row's sweep already follows.
  const animate = !on && !suppressed && decorative && live;
  useEffect(() => {
    if (!animate) return;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 5500, useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0, duration: 5500, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [animate, glow]);
  // Dimmed 79% (owner 2026-09-14): the breathing range + the reduce-motion resting
  // level are scaled to 21% of their prior values so the halo is a faint shimmer.
  const glowOpacity = useMemo(() => glow.interpolate({ inputRange: [0, 1], outputRange: [0.046, 0.151] }), [glow]);
  return (
    <View style={styles.loadPillWrap}>
      {on ? null : (
        <Animated.View
          pointerEvents="none"
          style={[styles.loadPillGlow, { opacity: animate ? glowOpacity : 0.095 }]}
        />
      )}
      <View
        style={[
          styles.loadPill,
          small && styles.loadPillSmall,
          on && styles.loadPillOn,
          dim && styles.loadPillDim,
        ]}
      >
        <Text style={[styles.loadPillText, small && styles.loadPillTextSmall, on && styles.loadPillTextOn]}>
          {on ? 'LOADED' : 'UNLOADED'}
        </Text>
      </View>
    </View>
  );
}
const PURPLE = '#c4a2ff';

/**
 * ⛔ THE CUSTOM HOME-SCREEN SETUP IS HIDDEN FOR LAUNCH (owner 2026-09-19:
 * "remove the home setup button… leave the function and screens behind, but
 * do not have any button showing that goes to it… after launch we will work
 * on this and get that function going").
 *
 * NOTHING IS DELETED. `HomeSetupSheet`, the home store, `toggleOnHome`, the
 * 'home' filter branch and every piece of state behind them are untouched
 * and still compile — only the three things a member could SEE are gone:
 *
 *   1. the ⌂ HOME SETUP button beside MY ENROLLMENT
 *   2. the ⌂ On Home filter chip
 *   3. the per-topic ⌂ toggle in an expanded card
 *
 * Search this constant to find all three. Flipping it back on is putting
 * three JSX blocks back; the logic underneath never stopped working, so
 * there is nothing to re-derive and no data to migrate.
 *
 * ⚠️ The Help answers about HOME SETUP are pulled too — see helpContent.ts,
 * same marker. A searchable answer describing a control nobody can find is
 * worse than no answer.
 */
// The switch itself lives in homeCardsStore.ts, shared with the Home screen (owner 2026-10-23).
/** '#rrggbb' + alpha -> 'rgba(r,g,b,a)'. Used for the deck chips' lit wash so
 *  one tint constant drives both the border and the fill behind it. */
function withAlpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}
const DRAG_ROW_H = 84; // drag distance per reorder step (tuned for collapsed + expanded cards)
/** ADD ALL ⇄ REMOVE ALL: a second press inside this window is a double tap. */
const BULK_REPEAT_MS = 700;

type FilterKey = 'az' | 'home' | 'done' | 'new';

/** A subject in the matrix shape the browse renders, built from the LIVE v3
 *  curriculum (owner 2026-08-06). `order` is a stable synthetic index across
 *  fields; `field` is carried for the field/subject grouping label. */
type FlatSubject = { order: number; name: string; field: string; topics: { gs: number; name: string }[] };

function flatSubjectsFromV3(fields: V3Field[]): FlatSubject[] {
  let order = 0;
  const out: FlatSubject[] = [];
  for (const f of fields) {
    for (const s of f.subjects) {
      out.push({
        order: order++,
        name: s.subject,
        field: f.field,
        topics: s.topics.map((t) => ({ gs: t.gs, name: t.name })),
      });
    }
  }
  return out;
}

/**
 * Hold-to-remove button that FILLS left→right while held, showing the elapsed
 * time until the removal fires (when the fill reaches the right edge) — user
 * request 2026-07-23. Releasing early rewinds the fill and cancels.
 */
function HoldToRemove({
  onComplete,
  label = 'Hold to Remove',
  accessibilityLabel,
  duration = 1100,
}: {
  onComplete: () => void;
  label?: string;
  accessibilityLabel?: string;
  duration?: number;
}) {
  const anim = useRef(new Animated.Value(0)).current;
  const holding = useRef(false);
  const fired = useRef(false);
  const begin = () => {
    holding.current = true;
    fired.current = false;
    anim.setValue(0);
    Animated.timing(anim, { toValue: 1, duration, useNativeDriver: false }).start(({ finished }) => {
      if (finished && holding.current && !fired.current) {
        fired.current = true;
        onComplete();
      }
    });
  };
  const end = () => {
    holding.current = false;
    anim.stopAnimation();
    Animated.timing(anim, { toValue: 0, duration: 140, useNativeDriver: false }).start();
  };
  const fillWidth = anim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  return (
    <Pressable
      onPressIn={begin}
      onPressOut={end}
      // Don't let this touch bubble to the row wrapper's hold-to-LIFT timer
      // (night audit 2026-09-13): the lift hold (500 ms) is now SHORTER than
      // this button's 1100 ms remove hold, so holding Remove used to lift the
      // whole card mid-hold and then remove it while lifted — unmounting the
      // row with the finger still down, stranding liftedId set and the
      // screen's scroll locked (scrollEnabled={liftedId == null}).
      onTouchStart={(ev) => ev.stopPropagation()}
      style={styles.removeHoldBtn}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint="Press and hold to remove"
    >
      <Animated.View pointerEvents="none" style={[styles.holdFill, { width: fillWidth }]} />
      <Text style={styles.removeText}>{label}</Text>
    </Pressable>
  );
}

// Module-level UI-state cache (owner 2026-07-30): the enrollment screen's
// collapsed/expanded state persists across RETURNS to the screen — it survives
// component remounts (navigate away + back) and resets only on app restart — so
// the user comes back to exactly the collapse/expand layout they left.
const enrollUi = {
  collapsed: [] as string[],
  /** Topic rows that have already been given their default collapsed state.
   *  Lives here, beside the collapse set it guards, so returning to the
   *  screen does not re-collapse rows the user deliberately opened. */
  collapseSeeded: [] as string[],
  recordOpen: false,
  browseOpen: false,
  browseTab: 'cert' as 'cert' | 'program' | 'subject' | 'field' | 'topic',
  openItem: null as string | null,
  openSubject: null as number | null,
  openField: null as number | null,
};

/**
 * The two free enrollment topics (FREE_ENROLL_GS: Pro Audio Safety, DAW Fundamentals
 * & Session Management) say under their title that they are included and already
 * loaded (owner 2026-11-22), on the EXPANDED card only (a collapsed row is too
 * narrow to read it). Members never see "free" (no-marketing-to-members rule).
 */
function freeIncludedLine(member: boolean): string {
  return member ? 'Included · already loaded into your enrollments' : 'Included free · already loaded into your enrollments';
}

/**
 * One browse add/remove topic row (perf hunt 2026-10-03). Memoised: its props
 * are primitives plus one stable handler, so a tap on one topic re-renders
 * that row only. The press rules live in the parent's `onTopicRowPress`.
 */
const TopicAddRow = memo(function TopicAddRow({
  gs,
  name,
  on,
  started,
  coreLocked,
  locked,
  onRowPress,
}: {
  gs: number;
  name: string;
  on: boolean;
  started: boolean;
  coreLocked: boolean;
  locked: boolean;
  onRowPress: (gs: number, locked: boolean, coreLocked: boolean) => void;
}) {
  return (
    <View style={styles.topicRow}>
      <Pressable
        style={styles.topicRowMain}
        onPress={() => onRowPress(gs, locked, coreLocked)}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        aria-pressed={on}
        accessibilityLabel={on ? `Remove ${name}` : `Add ${name}`}
      >
        <Text style={[styles.topicCheck, on && styles.topicCheckOn]}>{on ? '✓' : '+'}</Text>
        <Text style={[styles.topicName, on && styles.topicNameOn]} numberOfLines={1}>
          {name}
        </Text>
        {started ? <Text style={styles.inProgress}>(in progress)</Text> : null}
      </Pressable>
      {/* Explicit remove-from-enrollment icon — hidden for required cores until
          they are completed (user request 2026-07-22). */}
      {on && !locked ? (
        <Pressable
          style={styles.topicRemove}
          onPress={() => removeTopic(gs)}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${name} from enrollment`}
        >
          <Text style={styles.topicRemoveText}>✕</Text>
        </Pressable>
      ) : null}
    </View>
  );
});

// Memoised (perf decisions 2026-10-04): the Awards pager re-renders on every
// page change; its props here are stable (goToPage, a boolean), so a page
// that is not the one changing is not rebuilt.
export const EnrollmentView = memo(function EnrollmentView({
  showBrand = true,
  onOpenCategory,
  onScreen = true,
  openBrowseOnMount = false,
}: {
  showBrand?: boolean;
  /** Onboarding landing (owner 2026-10-09): open the browser and scroll down to it. */
  openBrowseOnMount?: boolean;
  /**
   * Move the Awards pager to another page.
   *
   * ⛔ REQUIRED WHEN THIS VIEW IS RENDERED INSIDE THE AWARDS PAGER, which it is.
   * `navigation.navigate('Awards', …)` from in here targets the route that is
   * ALREADY focused: RN7 reuses it and only swaps params, and AwardsScreen
   * reads `route.params.category` once into `useState` with nothing watching
   * it — so the tap did nothing whatsoever. That is what made the glowing
   * "FINAL EXAM · EARN CERTIFICATE AWARD" button dead for exactly the learner
   * who had finished a certificate. Falls back to navigate() only for a
   * standalone mount, where the route really is not focused yet.
   */
  onOpenCategory?: (key: 'curriculum' | 'specialization' | 'program' | 'directory' | 'enrollment') => void;
  /** False while the Awards pager shows another page — the lab row's sweep
   *  stops (see LabScopeSweep `live`). */
  onScreen?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  // A screen pushed over this one leaves it mounted (night pass 3 2026-10-01).
  const isFocused = useIsFocused();
  const sweepLive = onScreen && isFocused;
  // `resolved` hold (entitlement roll-out 2026-09-11): the provider boots at
  // 'anonymous', so before the server read landed every row painted as locked
  // for a paying member and any LOAD / Home-toggle tap raised PrePaywallPrompt
  // — the pay sheet, for a membership they already hold. Unknown ⇒ read as
  // paid. `paidResolved` below is the STRICT value, kept for the one place
  // where guessing "member" would hand out access rather than withhold a lock.
  // KNOWN non-member only (hunt 5, 2026-10-03): `resolved` also flips on a
  // FAILED membership read, so a member with no remembered tier saw every row
  // locked, "· Free" marketing and the pay sheet on any write. Checking /
  // unconfirmed read as paid here (a lock withheld, never access handed out:
  // the strict `paidResolved` still guards the Dashboard bypass below).
  const { isMember: paidResolved } = useEntitlement();
  const paid = useMemberGate() !== 'locked';
  // The one enrollment gate (owner 2026-10-11: adding is for members).
  const { guardEnroll, locked: enrollLocked } = useEnrollGate();

  const enrolled = useEnrollment();
  // An unread list is not "No topics yet" (D51, hunt 7 2026-10-03).
  const enrollTopicsRead = useEnrollmentReadState();
  // …and the bundles are the other half of that list (wrap-up 2026-10-04): an
  // unread bundle list is not "no bundles" either. The empty face below is
  // honest only when BOTH have been read.
  const bundlesReadState = useBundlesReadState();
  const enrollRead =
    enrollTopicsRead === 'unreadable' || bundlesReadState === 'unreadable'
      ? 'unreadable'
      : enrollTopicsRead === 'loading' || bundlesReadState === 'loading'
        ? 'loading'
        : 'read';
  // LIVE v3 curriculum (owner 2026-08-06) — replaces the retired bundled v2 matrix.
  /** LAB REQUIREMENTS sheet (owner 2026-09-20). */
  const [labReqOpen, setLabReqOpen] = useState(false);
  const [v3Subjects, setV3Subjects] = useState<FlatSubject[]>([]);
  // LIVE v3 programs + certs (owner 2026-08-06) — replace the retired v2 award
  // data; aliased to the field names the browse already uses.
  const [v3Programs, setV3Programs] = useState<V3Credential[]>([]);
  const [v3Certs, setV3Certs] = useState<V3Credential[]>([]);
  // BROWSE & ADD triad (audit 2026-09-13): loading / error+RETRY / genuinely-
  // empty are three distinct states — the CurriculumScreen M15 machine, ported.
  // The lenient v3 helpers used to swallow failures into [], so offline every
  // browse tab rendered a silent blank. One state covers all three catalog
  // fetches (curriculum + programs + certs); RETRY re-runs them all. A real v3
  // curriculum is never empty (171 topics), so empty curriculum ⇒ error.
  const [browseState, setBrowseState] = useState<'loading' | 'ready' | 'error'>('loading');
  const browseAlive = useRef(true);
  useEffect(() => {
    browseAlive.current = true;
    return () => {
      browseAlive.current = false;
    };
  }, []);
  const loadBrowse = useCallback(async () => {
    setBrowseState('loading');
    try {
      const [fields, progs, certs] = await Promise.all([
        fetchV3CurriculumStrict(),
        fetchV3ProgramsStrict(),
        fetchV3CertsStrict(),
      ]);
      if (!browseAlive.current) return;
      setV3Subjects(flatSubjectsFromV3(fields));
      setV3Programs(progs);
      setV3Certs(certs);
      setBrowseState(fields.length > 0 ? 'ready' : 'error');
    } catch {
      if (browseAlive.current) setBrowseState('error');
    }
  }, []);
  useEffect(() => {
    void loadBrowse();
  }, [loadBrowse]);
  const topicIndex = useMemo(() => {
    const m = new Map<number, { name: string; subject: string }>();
    for (const s of v3Subjects) for (const t of s.topics) m.set(t.gs, { name: t.name, subject: s.name });
    return m;
  }, [v3Subjects]);
  // Self-heal (owner 2026-08-10): once the LIVE v3 curriculum has loaded, drop
  // any enrolled topic whose gs isn't an active v3 topic — stale pre-v3 rows
  // that would otherwise render as "Topic gsN". Guarded on a loaded index so we
  // never prune mid-fetch (empty index = still loading, not "all invalid").
  useEffect(() => {
    if (topicIndex.size === 0) return;
    pruneInvalidGs(new Set(topicIndex.keys()));
  }, [topicIndex]);
  const PROGRAM_PATHS = useMemo(
    () => v3Programs.map((p) => ({ name: p.name, slug: p.slug, requiredTopics: p.topicsGs })),
    [v3Programs],
  );
  const SPECIALIZED_CERTIFICATES = useMemo(
    () => v3Certs.map((c) => ({ name: c.name, slug: c.slug, specializationTopics: c.topicsGs })),
    [v3Certs],
  );
  const [openSubject, setOpenSubject] = useState<number | null>(enrollUi.openSubject);
  // Second browse list — Fields (owner 2026-08-18). Which field card is expanded
  // (by order index), mirroring openSubject.
  const [openField, setOpenField] = useState<number | null>(enrollUi.openField);
  const [payPrompt, setPayPrompt] = useState(false);
  // The pending EXPLORE MEMBERSHIP → Paywall hand-off (see the prompt below).
  // Cleared on unmount: leaving the screen mid-hand-off must not throw the
  // Paywall up over wherever the user went. The shared useModalHandoff
  // (pattern P5, 2026-10-02).
  const payHandoff = useModalHandoff();
  const [homeSetupOpen, setHomeSetupOpen] = useState(false);
  const [homeFull, setHomeFull] = useState(false);
  // Clear-list confirm popup (owner 2026-08-01): the bottom red ✕ is now a fixed
  // SQUARE button that opens this popup; the destructive hold-to-confirm lives
  // INSIDE the popup, so the ✕ never grows/reflows the bottom action row.
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [filters, setFilters] = useState<Set<FilterKey>>(new Set());
  /**
   * Which deck position is centred. 0 is always ALL TOPICS, so a member who
   * never swipes sees exactly the list they saw before this redesign.
   */
  const [deckIndex, setDeckIndex] = useState(0);
  // First-run cue on the deck pager — see the AttractRing below.
  const attract = useHomeAttract();
  /**
   * The deck's own filter (owner 2026-09-19): All / Programs / Certificates.
   * Separate from the chips below, which filter the TOPIC list — these two
   * were deliberately not merged because they act on different things and
   * sharing one control would make each of them lie about the other.
   */
  const dragAccum = useRef(0);
  // Reorder step = the REAL measured height of each container (owner 2026-08-05
  // "reorder not working"): the old fixed DRAG_ROW_H=84 mismatched the true card
  // heights (collapsed cards are thin, expanded ones are much taller), so a
  // one-card drag fired the wrong number of ±1 swaps. Each container reports its
  // height via onLayout; we step by the lifted card's own height, falling back
  // to DRAG_ROW_H until measured.
  const rowHeights = useRef<Map<string, number>>(new Map());
  // The RENDERED order of reorderable rows, per section — refreshed every
  // render (below, after the display arrays are computed) and mutated in
  // step with each committed swap, so a multi-row drag can size every step
  // by the height of the row it is actually passing (owner 2026-09-13:
  // dragging past more than one topic mis-stepped — the old math used the
  // LIFTED card's height for every step, wrong the moment a thin collapsed
  // row sits next to a tall expanded one).
  const rowOrder = useRef<{ topics: string[]; bundles: string[] }>({ topics: [], bundles: [] });
  const rowLayoutProps = (id: string) => ({
    onLayout: (ev: LayoutChangeEvent) => rowHeights.current.set(id, ev.nativeEvent.layout.height),
  });
  // Press-hold-to-lift reorder (owner 2026-07-31; timing revised 2026-09-13):
  // hold a topic still and it POPS out (springs up + shadow) to become a
  // draggable object; then drag up/down to reorder and release to drop it.
  // The timer starts on touch, is cancelled if the finger moves (= a scroll)
  // or lifts early, and fires the pop before any movement; liftedIdRef marks
  // the lifted row for the drag responder.
  //
  // ⚠️ Timing is load-bearing on DEVICE (owner report 2026-09-13: "not
  // selecting"): the original 2 s still-hold was uncompletable on real glass —
  // Android's ScrollView steals any touch that drifts past its ~8 dp slop, and
  // nobody holds a thumb that still for 2 s, so the timer died before firing
  // (a mouse in the web preview has no tremor, which hid it). 500 ms matches
  // platform long-press norms; the cancel slop widens 12 → 20 dp.
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The lifted container is keyed by the SAME id used for collapse (`t:<gs>` for
  // topics, the bundle key for awards) so ONE mechanism reorders both, whether the
  // card is collapsed or expanded.
  const liftedIdRef = useRef<string | null>(null);
  const touchStartRef = useRef({ x: 0, y: 0 });
  const liftAnim = useRef(new Animated.Value(0)).current;
  // The lifted card FOLLOWS the finger (owner 2026-09-13: stepping a row at a
  // time "feels very clunky"): dragY carries finger-minus-committed-steps so
  // the card rides under the thumb while the list re-sorts beneath it.
  const dragY = useRef(new Animated.Value(0)).current;
  const [liftedId, setLiftedId] = useState<string | null>(null);
  // A hold that LIFTS and then releases without dragging used to fall through
  // as a tap on whatever Pressable sat under the thumb (collapse, LOADED,
  // Study…). Set on lift, cleared on the next touch; inner presses on a
  // reorderable row go through unlessLifted (bug hunt 2026-09-29).
  const liftConsumedRef = useRef(false);
  const unlessLifted = (fn: () => void) => () => {
    if (liftConsumedRef.current) return;
    fn();
  };
  const beginLift = (id: string) => {
    liftedIdRef.current = id;
    liftConsumedRef.current = true;
    dragY.setValue(0);
    setLiftedId(id);
    Animated.spring(liftAnim, { toValue: 1, useNativeDriver: true, friction: 5, tension: 90 }).start();
  };
  const endLift = () => {
    if (holdTimer.current) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
    if (liftedIdRef.current == null) return;
    liftedIdRef.current = null;
    // Drop: the card springs the last few px into its slot while the pop
    // relaxes — a settle, not a snap.
    Animated.parallel([
      Animated.timing(liftAnim, { toValue: 0, duration: 160, useNativeDriver: true }),
      Animated.spring(dragY, { toValue: 0, useNativeDriver: true, friction: 6, tension: 120 }),
    ]).start(() => setLiftedId(null));
  };
  // Clear a pending hold timer on unmount.
  useEffect(() => () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
  }, []);
  const scrollRef = useRef<ScrollView>(null);
  const browseY = useRef(0);
  // Onboarding landing → "Enroll…": once, after the first layout has measured
  // where the browser sits, scroll down to it (it is already open).
  useEffect(() => {
    if (!openBrowseOnMount) return;
    const t = setTimeout(() => scrollRef.current?.scrollTo({ y: Math.max(0, browseY.current - 8), animated: true }), 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Pinned BROWSE & ADD tab bar — shown as an absolute overlay (outside the
  // ScrollView, so its taps aren't eaten like a sticky header) once the browse
  // section scrolls to the top (user request 2026-07-22).
  const [pinned, setPinned] = useState(false);
  // Per-container collapse (thin title + % only) — keyed by `t:<gs>` for topics
  // and by bundle key for awards (user request 2026-07-22).
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set(enrollUi.collapsed));

  /**
   * ⛔ EVERYTHING BELOW THE DECK OPENS COLLAPSED (owner 2026-09-19; the two free
   * topics excepted since 2026-11-22, see below) — topics,
   * the required co-requisites and the free topics alike, with no exceptions.
   * The old screen opened as a wall of expanded cards, which is the reason
   * the deck exists at all; letting the list underneath do the same thing
   * would hand the problem straight back.
   *
   * PER TOPIC, not once per run. A single one-shot seed looked right on the
   * first render and then failed the moment it mattered: enrolling in a
   * certificate adds its topics, and on the preview those arrived EXPANDED
   * while everything around them was closed (caught 2026-09-19). So each gs
   * is collapsed the first time it is ever seen, and remembered in
   * `enrollUi.collapseSeeded` — which means a row the user deliberately
   * opened stays open when they navigate away and back, while anything newly
   * enrolled still arrives closed.
   */
  /**
   * A KNOWN GUEST (owner 2026-10-14): their list is only the two free topics
   * (Pro Audio Safety, DAW Fundamentals) and they cannot add to it, so those
   * open EXPANDED, and no 🔒 "required until completed" mark shows — to a
   * guest it read as "locked", when both are free to use and complete.
   */
  const { guest } = useGuestWording();
  useEffect(() => {
    if (guest) {
      // Open them (a guest's earlier collapse, if any, is undone too).
      setCollapsed((prev) => {
        const keys = enrolled.map((e) => `t:${e.gs}`);
        if (!keys.some((k) => prev.has(k))) return prev;
        const next = new Set(prev);
        for (const k of keys) next.delete(k);
        return next;
      });
      return;
    }
    const seen = new Set(enrollUi.collapseSeeded);
    const fresh = enrolled.map((e) => `t:${e.gs}`).filter((k) => !seen.has(k));
    if (fresh.length === 0) return;
    enrollUi.collapseSeeded = [...seen, ...fresh];
    // EXCEPT the two free topics (owner 2026-11-22: "make sure both containers
    // default to expanded when first viewed so the entire text can be seen"):
    // they open the first time, so their "Included … already loaded" line is
    // read; a row the learner then closes stays closed (it is seeded as seen).
    const toClose = fresh.filter((k) => !isFreeEnrollGs(Number(k.slice(2))));
    if (toClose.length === 0) return;
    setCollapsed((prev) => {
      const next = new Set(prev);
      for (const k of toClose) next.add(k);
      return next;
    });
  }, [enrolled, guest]);
  // MY RECORD folder — the completion archive at the bottom (user request
  // 2026-07-23). Collapsed by default.
  const [recordOpen, setRecordOpen] = useState(enrollUi.recordOpen);
  // BROWSE & ADD list collapse (user request 2026-07-23) — the title + tabs stay,
  // the list below hides. Open by default.
  const [browseOpen, setBrowseOpen] = useState(openBrowseOnMount || enrollUi.browseOpen); // collapsed on open (user request 2026-07-24); open from the onboarding landing
  const toggleCollapse = (id: string) =>
    setCollapsed((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  // Unified per-container gesture (owner 2026-07-31). ONE PanResponder handles
  // both: a QUICK horizontal flick toggles collapse (left = collapse an expanded
  // card, right = expand a collapsed one); a 2 s STILL-HOLD lifts the container
  // (pop) and a vertical drag then reorders the list — works collapsed OR
  // expanded, for topics AND awards. `move` reorders by ±1 (moveTopic/moveBundle);
  // pass null for the read-only "you qualify" derived cards (swipe only, no sort).
  // The pager is locked on this page, so nothing competes for the horizontal drag.
  const containerPan = (id: string, move: ((dir: -1 | 1) => void) | null) =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => {
        if (liftedIdRef.current === id) return true; // lifted → drag to reorder
        return Math.abs(g.dx) > 16 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6; // horizontal flick
      },
      // CAPTURE horizontal flicks (and the lifted drag) so the container's own
      // swipe ALWAYS wins over the parent screen-pager — the pager can never steal
      // a container swipe on this page (owner 2026-08-01).
      onMoveShouldSetPanResponderCapture: (_e, g) =>
        liftedIdRef.current === id || (Math.abs(g.dx) > 16 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6),
      onPanResponderTerminationRequest: () => liftedIdRef.current !== id,
      onPanResponderGrant: () => {
        dragAccum.current = 0;
      },
      onPanResponderMove: (e) => {
        if (liftedIdRef.current !== id || !move) return; // only while lifted
        // ⛔ Finger travel from the TOUCH START, not g.dy (bug hunt 2026-09-29).
        // containerPan builds a NEW PanResponder every render, and every
        // committed swap re-renders — the new one's gestureState.dy starts
        // back at 0 while dragAccum kept the swap, so the next event read a
        // full row of travel the other way and swapped straight back (the
        // "jumps / swaps back" drag). pageY − touchStart survives re-renders.
        const dy = e.nativeEvent.pageY - touchStartRef.current.y;
        // Multi-row drag (owner 2026-09-13): each step is sized by the height
        // of the NEIGHBOR being passed, read from the rendered order — a thin
        // collapsed row next to a tall expanded one needs different travel.
        // The order array is swapped locally on each committed move so the
        // loop (and later events, until the re-render rebuilds it) stays in
        // step with what move() just did to the state.
        const arr = id.startsWith('t:') ? rowOrder.current.topics : rowOrder.current.bundles;
        let animated = false;
        for (let guard = 0; guard < 24; guard++) {
          const remaining = dy - dragAccum.current;
          const dir: -1 | 1 = remaining > 0 ? 1 : -1;
          const i = arr.indexOf(id);
          const nb = i >= 0 ? arr[i + dir] : undefined;
          if (nb == null) break; // end of the list in this direction
          const nbH = rowHeights.current.get(nb) || DRAG_ROW_H;
          if (Math.abs(remaining) < nbH) break; // not past the neighbor yet
          if (!animated && animationsAllowed()) {
            // The displaced neighbor SLIDES into its new slot instead of
            // teleporting. configureNext must precede the state change.
            LayoutAnimation.configureNext({
              duration: 140,
              update: { type: LayoutAnimation.Types.easeInEaseOut },
            });
            animated = true;
          }
          move(dir);
          [arr[i], arr[i + dir]] = [arr[i + dir], arr[i]]; // mirror the swap locally
          dragAccum.current += dir * nbH;
        }
        // Ride under the thumb: finger travel minus the distance already
        // committed as swaps.
        dragY.setValue(dy - dragAccum.current);
      },
      onPanResponderRelease: (_e, g) => {
        if (liftedIdRef.current === id) {
          endLift();
          return;
        }
        if (Math.abs(g.dx) < 44) return;
        const isColl = collapsed.has(id);
        if (isColl && g.dx > 0) toggleCollapse(id); // swipe right → expand
        else if (!isColl && g.dx < 0) toggleCollapse(id); // swipe left → collapse
      },
      onPanResponderTerminate: () => {
        if (liftedIdRef.current === id) endLift();
      },
    });
  // The 2 s hold-to-lift timer, attached as touch props to reorderable containers
  // only when the list is in its raw custom order (no filters).
  const reorderTouchProps = (id: string) => ({
    onTouchStart: (ev: GestureResponderEvent) => {
      touchStartRef.current = { x: ev.nativeEvent.pageX, y: ev.nativeEvent.pageY };
      liftConsumedRef.current = false; // a fresh touch — taps count again
      if (holdTimer.current) clearTimeout(holdTimer.current);
      holdTimer.current = setTimeout(() => beginLift(id), 500);
    },
    onTouchMove: (ev: GestureResponderEvent) => {
      if (liftedIdRef.current === id) return; // already dragging
      const dx = ev.nativeEvent.pageX - touchStartRef.current.x;
      const dy = ev.nativeEvent.pageY - touchStartRef.current.y;
      if (Math.hypot(dx, dy) > 20 && holdTimer.current) {
        clearTimeout(holdTimer.current); // moved before the hold fired → a scroll
        holdTimer.current = null;
      }
    },
    onTouchEnd: () => {
      if (holdTimer.current) {
        clearTimeout(holdTimer.current);
        holdTimer.current = null;
      }
      if (liftedIdRef.current === id) endLift();
    },
    onTouchCancel: () => {
      if (holdTimer.current) {
        clearTimeout(holdTimer.current);
        holdTimer.current = null;
      }
      if (liftedIdRef.current === id) endLift();
    },
  });
  // The lift pop transform, shared by every liftable container.
  const liftStyle = (id: string) =>
    liftedId === id
      ? [
          styles.cardLifted,
          {
            transform: [
              { scale: liftAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) },
              { translateY: Animated.add(dragY, liftAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -4] })) },
            ],
          },
        ]
      : null;
  // Mirror the collapse/expand UI state into the module cache so RETURNING to the
  // screen restores it exactly as the user left it (owner 2026-07-30).
  useEffect(() => {
    enrollUi.collapsed = [...collapsed];
  }, [collapsed]);
  useEffect(() => {
    enrollUi.recordOpen = recordOpen;
  }, [recordOpen]);
  useEffect(() => {
    enrollUi.browseOpen = browseOpen;
  }, [browseOpen]);
  useEffect(() => {
    enrollUi.openSubject = openSubject;
  }, [openSubject]);
  useEffect(() => {
    enrollUi.openField = openField;
  }, [openField]);

  const homeGs = useHomeGs();
  const homeSet = useMemo(() => new Set(homeGs), [homeGs]);
  const bundles = useBundles();
  const bundleKeySet = useMemo(() => new Set(bundles.map((b) => b.key)), [bundles]);
  const homeBundleKeys = useHomeBundles();
  const homeBundleSet = useMemo(() => new Set(homeBundleKeys), [homeBundleKeys]);
  // Default to Certificates (far-left tab) on first load (user request 2026-07-22).
  const [browseTab, setBrowseTab] = useState<'cert' | 'program' | 'subject' | 'field' | 'topic'>(enrollUi.browseTab);
  const [openItem, setOpenItem] = useState<string | null>(enrollUi.openItem);
  useEffect(() => {
    enrollUi.browseTab = browseTab;
  }, [browseTab]);
  useEffect(() => {
    enrollUi.openItem = openItem;
  }, [openItem]);
  // Per-card book toggle: place/remove the topic on the Home screen (paid only;
  // enforces the 20-card cap). user request 2026-07-22.
  const toggleOnHome = (gs: number) =>
    guard(() => {
      if (toggleHome(gs) === 'full') setHomeFull(true);
    });

  // Fields — the top-level Field→Subject→Topic grouping (owner 2026-08-18),
  // derived from the same v3 curriculum as Subjects. Each field aggregates the
  // topics of every subject in it. Field order = first-seen (alphabetical data).
  const v3Fields = useMemo(() => {
    const out: { order: number; name: string; topics: { gs: number; name: string }[] }[] = [];
    const idx = new Map<string, number>();
    for (const s of v3Subjects) {
      let i = idx.get(s.field);
      if (i === undefined) { i = out.length; idx.set(s.field, i); out.push({ order: i, name: s.field, topics: [] }); }
      out[i].topics.push(...s.topics);
    }
    return out;
  }, [v3Subjects]);

  // Topics of the currently EXPANDED browse item (cert / program / subject) — so
  // browse rows can show "(in progress)" from real study progress even for
  // topics that aren't (or are no longer) enrolled (user request 2026-07-22).
  const expandedBrowseGs = useMemo<number[]>(() => {
    if (browseTab === 'subject') {
      const s = v3Subjects.find((x) => x.order === openSubject);
      return s ? s.topics.map((t) => t.gs) : [];
    }
    if (browseTab === 'field') {
      const f = v3Fields.find((x) => x.order === openField);
      return f ? f.topics.map((t) => t.gs) : [];
    }
    if (!openItem) return [];
    if (browseTab === 'cert') {
      const c = SPECIALIZED_CERTIFICATES.find((x) => `cert:${x.name}` === openItem);
      return c ? c.specializationTopics : [];
    }
    if (browseTab === 'program') {
      const p = PROGRAM_PATHS.find((x) => `program:${x.name}` === openItem);
      return p ? p.requiredTopics : [];
    }
    return [];
  }, [browseTab, openItem, openSubject, openField, v3Subjects, v3Fields, PROGRAM_PATHS, SPECIALIZED_CERTIFICATES]);

  const allGs = useMemo(
    () => Array.from(new Set([...COREQ_TOPIC_GS, ...enrolled.map((e) => e.gs), ...expandedBrowseGs])),
    [enrolled, expandedBrowseGs],
  );
  const prog = useEnrollmentProgress(allGs);
  const pctFor = (gs: number) => prog.get(gs)?.pct ?? 0;
  /**
   * The % as SHOWN (hunt 12, 2026-10-04). `prog` is EMPTY until the progress
   * read lands — and stays empty when it fails (offline) — and `pctFor` reads a
   * missing entry as 0, so an offline open printed "0%" on every row, "0 of 12
   * complete" and "CONTINUE LEARNING · 0%" over work the learner had done. A
   * failed read is not zero: an unread % shows a dash (the house "—").
   */
  const pctText = (gs: number) => (prog.has(gs) ? `${pctFor(gs)}%` : '—');

  const enrolledGs = useMemo(() => new Set(enrolled.map((e) => e.gs)), [enrolled]);
  // Topics currently ACTIVE (= loaded into the Dashboard study deck). Drives the
  // per-topic open-book state and the award "STUDY ALL / REMOVE ALL" toggle
  // (user request 2026-07-23).
  const activeGs = useMemo(() => new Set(enrolled.filter((e) => e.active).map((e) => e.gs)), [enrolled]);
  const activeCount = enrolled.filter((e) => e.active).length;

  // Every incomplete required core course is force-loaded into the Dashboard deck
  // and stays active until completed (user request 2026-07-24) — a student must
  // finish them, so they can't be deactivated or removed while incomplete.
  // ⛔ ONLY ON A KNOWN %, never on "not loaded yet" (night pass 2026-10-01).
  // `prog` starts as an EMPTY map until the progress read lands (and stays
  // empty offline), and a missing entry read as 0% — so every open of this
  // screen re-loaded a COMPLETED core the learner had deliberately unloaded,
  // and nothing ever unloaded it again once the real 100% arrived.
  useEffect(() => {
    const toActivate = COREQ_TOPIC_GS.filter(
      (gs) => enrolledGs.has(gs) && prog.has(gs) && (prog.get(gs)?.pct ?? 0) < 100 && !activeGs.has(gs),
    );
    if (toActivate.length) setActiveMany(toActivate, true);
  }, [enrolledGs, prog, activeGs]);

  // Required core courses auto-RESERVE a Home slot while incomplete, and auto-
  // free it once completed (user request 2026-07-22) — so 3 of the 20 Home
  // slots stay reserved for cores. Their cards carry no manual Home toggle.
  // Owner 2026-07-30: the requisite cores appear in the menu ONLY WHILE the user
  // holds a certificate/program — added when the first credential is enrolled,
  // gone when they complete it OR when the LAST certificate is removed from the
  // "my enrollments" list. (Pro Audio Safety's free taster card is separate and
  // always present regardless.)
  const hasCredential = bundles.some((b) => b.kind === 'cert' || b.kind === 'program');
  // ⛔ AN UNREAD CREDENTIAL LIST DECIDES NOTHING EITHER (hunt 6, 2026-10-03).
  // `bundles` is [] until the stored list is read — and stays [] when that
  // read FAILS — which read as "no credential held": every core was pulled
  // off Home and, through removeHome, a core chosen as the Home DEFAULT was
  // cleared for good. Wait for a real read.
  const bundlesRead = useBundlesHydrated();
  useEffect(() => {
    if (!bundlesRead) return;
    for (const gs of COREQ_TOPIC_GS) {
      // Unknown % (progress not loaded / offline) decides nothing — it used to
      // read as 0% and re-pin a COMPLETED core onto Home (night pass 2026-10-01).
      if (hasCredential && !prog.has(gs)) continue;
      const done = (prog.get(gs)?.pct ?? 0) >= 100;
      if (hasCredential && !done) ensureHome(gs);
      else removeHome(gs);
    }
  }, [bundlesRead, hasCredential, prog]);
  const nameFor = (gs: number) => officialTopicName(gs, topicIndex.get(gs)?.name);
  const subjectFor = (gs: number) => topicIndex.get(gs)?.subject ?? '';

  const guard = (action: () => void) => {
    if (paid) action();
    else setPayPrompt(true);
  };
  // ADD ALL flips to REMOVE ALL in place, so a double tap added a whole
  // credential and then stripped it (and its topics) straight back out — no
  // confirm, since REMOVE ALL has none (bug pass 2026-09-30). A repeat press
  // within BULK_REPEAT_MS of the last bulk action is ignored.
  const lastBulkAt = useRef(0);
  const bulkOnce = (fn: () => void) => {
    const now = Date.now();
    if (now - lastBulkAt.current < BULK_REPEAT_MS) return;
    lastBulkAt.current = now;
    fn();
  };
  // Same guard for a single browse row's ＋/✓ toggle, keyed by the row.
  const lastRowTap = useRef<{ gs: number; at: number }>({ gs: -1, at: 0 });

  // Bundles (cert/program) — user request 2026-07-22. Adding a bundle records it
  // AND enrolls its topics individually. LOAD/UNLOAD bulk-toggle those topics'
  // active state (= on the Dashboard study swipe). Home toggle places the single
  // bundle CARD on Home. All ungated to ADD (free users build a list); LOAD/
  // UNLOAD + Home are gated.
  // Adding the first cert/program also brings in the other required cores
  // (Grounding & Electrical + Workplace Skills join Safety) — user request
  // 2026-07-22. addTopics is idempotent, so repeat adds are harmless.
  //
  // ⛔ ADDING IS FOR MEMBERS (owner 2026-10-11) — this reverses "All ungated to
  // ADD (free users build a list)" above. Every ADD ALL goes through the one
  // shared gate: a non-member's tap changes nothing and the members-only popup
  // says why. REMOVE ALL is never gated.
  // The credential's slug is saved with it (required-labs highlight, HOLD 4,
  // 2026-11-29), so the lab menus can read its requirements offline.
  const addWholeCert = (name: string, topics: number[], slug?: string) =>
    guardEnroll(() => {
      addBundle('cert', name, topics, slug || undefined);
      // NEW topics only, not loaded onto the Dashboard until LOAD; a shared topic
      // already loaded for another credential keeps its state (bug hunt 2026-09-29).
      addTopicsUnloaded(topics);
      addTopics([...COREQ_TOPIC_GS]);
    }, topics);
  const addWholeProgram = (name: string, topics: number[], slug?: string) =>
    guardEnroll(() => {
      addBundle('program', name, topics, slug || undefined);
      addTopicsUnloaded(topics);
      addTopics([...COREQ_TOPIC_GS]);
    }, topics);
  // Whole SUBJECT — all its topics as one amber subject bundle (user request
  // 2026-07-22), mirroring cert/program add-all.
  const addWholeSubject = (name: string, topics: number[]) =>
    guardEnroll(() => {
      addBundle('subject', name, topics);
      addTopicsUnloaded(topics);
    }, topics);
  // Whole FIELD — enroll its topics (owner 2026-08-18). Fields do NOT create a
  // bundle card (unlike subjects); toggle state derives from enrollment.
  const addWholeField = (topics: number[]) => guardEnroll(() => { addTopicsUnloaded(topics); }, topics);
  const addAllLabel = enrollLocked ? '🔒 ADD ALL' : 'ADD ALL';
  // A required co-requisite under 100% — the same lock the topic row applies
  // ("Required co-requisites stay in your list until you complete them").
  const coreLockedNow = (gs: number) => COREQ_TOPIC_GS.includes(gs) && pctFor(gs) < 100;
  // Field REMOVE ALL keeps what the bundle REMOVE ALL keeps (evening hunt
  // 2026-10-02): it stripped every topic of the field — the topics an enrolled
  // certificate / program / subject still lists (the bundle stayed, its topics
  // were gone, and the server master list then refused their study) and an
  // incomplete required co-requisite the row itself refuses to remove.
  const removeWholeField = (topics: number[]) => {
    const keep = (gs: number) => isFreeEnrollGs(gs) || coreLockedNow(gs);
    const removable = removableOnBundleDrop(topics, bundles.map((b) => b.topics), keep);
    removable.forEach((gs) => removeTopic(gs));
    // Said, not silent: when every topic is kept, REMOVE ALL would otherwise
    // do nothing visible at all.
    if (topics.some((gs) => enrolledGs.has(gs) && !isFreeEnrollGs(gs) && !removable.includes(gs))) {
      notify(
        'Some topics stay',
        'These stay in your list: topics a certificate, program or subject in your list still uses, and required topics you haven’t completed.',
      );
    }
  };
  // REMOVE ALL — drop a cert/program/subject bundle AND its topics from the
  // enrollment list (user request 2026-07-22). The two mandatory free topics are
  // kept (they can never be un-enrolled).
  // The rules live in planWholeRemoval (enrollmentPlan.ts) so the confirm can
  // say exactly what goes and what stays (owner 2026-12-02):
  //   - a topic another still-enrolled bundle contains stays (bug hunt
  //     2026-09-29) — removing a program used to strip the shared topics out
  //     of the certificate that also lists them;
  //   - while another certificate / program remains, an incomplete required
  //     co-requisite this bundle happens to list stays (evening hunt
  //     2026-10-02): it was removed here although the topic row refuses to;
  //   - the core co-requisites were auto-enrolled (and locked) FOR a
  //     certificate or program. Once no cert/program bundle remains they are
  //     no longer required and go too, or they sit as permanently
  //     un-removable "Required 🔒" rows (Bug+Hater night C1-03) — unless a
  //     remaining subject bundle lists one (bug hunt 2026-09-29). The
  //     mandatory free topics always stay.
  const planRemoval = (kind: BundleKind, name: string, topics: number[]) =>
    planWholeRemoval({
      key: bundleKey(kind, name),
      topics,
      bundles,
      enrolled: enrolledGs,
      isAlwaysKept: isFreeEnrollGs,
      coreLockedNow,
      coreqGs: COREQ_TOPIC_GS,
    });
  const removeWhole = (kind: BundleKind, name: string, topics: number[]) => {
    const key = bundleKey(kind, name);
    const plan = planRemoval(kind, name, topics);
    removeBundle(key);
    removeHomeBundle(key);
    plan.removeOwn.forEach((gs) => removeTopic(gs));
    plan.removeCoreq.forEach((gs) => removeTopic(gs));
  };
  const removeBundleEntry = (key: string) => {
    removeBundle(key);
    removeHomeBundle(key);
  };
  // Whole-container remove with a confirm (user request 2026-07-26): the ✕ on a
  // cert/program/subject header drops the WHOLE award AND its topics at once —
  // a bulk destructive action (unlike a single topic's instant ✕), so it asks
  // first. Mirrors the topic ✕ affordance but available even while collapsed.
  const confirmRemoveWhole = (b: { kind: BundleKind; name: string; topics: number[] }) => {
    const word = b.kind === 'cert' ? 'certificate' : b.kind === 'program' ? 'program' : 'subject';
    const title = `Remove ${b.name}?`;
    // Says what REALLY goes and what stays (owner 2026-12-02) — it used to say
    // "all N of its topics" while the remove kept some of them.
    const body = wholeRemovalBody(word, planRemoval(b.kind, b.name, b.topics));
    // confirmDialog carries its own web fallback AND renders in the app's own
    // dialog, so this no longer shows the OS grey card (owner 2026-09-19).
    confirmDialog(title, body, 'Remove', () => removeWhole(b.kind, b.name, b.topics), { destructive: true });
  };
  // Loading topics into the study deck is UNGATED (user request 2026-07-23): a
  // free user with an account can set up everything; it persists so nothing
  // breaks when they later pay. The Dashboard still only SHOWS accessible topics.
  const setBundleLoad = (b: EnrolledBundle, loaded: boolean) => {
    setActiveMany(b.topics, loaded);
    setBundleLoaded(b.key, loaded);
  };
  const toggleBundleHome = (key: string) =>
    guard(() => {
      if (toggleHomeBundle(key) === 'full') setHomeFull(true);
    });
  const toggleFilter = (k: FilterKey) =>
    setFilters((prev) => {
      const n = new Set(prev);
      if (n.has(k)) {
        n.delete(k);
      } else {
        n.add(k);
        // Completed and Not-started are mutually exclusive (user request 2026-07-22).
        if (k === 'done') n.delete('new');
        if (k === 'new') n.delete('done');
      }
      return n;
    });

  // Open the Dashboard; with a focus target (topic gs, or FLAGGED_TOPIC_ID for
  // the custom list) the Dashboard fronts that topic immediately (user 2026-07-24).
  // popTo, not navigate: under React Navigation 7 navigate('Main') PUSHES a
  // second tab shell on top of the Awards pager; popTo returns to the existing one.
  const goStudy = (focusGs?: number | string) =>
    navigation.popTo('Main', {
      screen: 'Study',
      params: { screen: 'Dashboard', params: focusGs != null ? { focusGs } : undefined },
    });

  // CONTINUE LEARNING banner: resume the EXACT last spot. If the learner last
  // sat inside a study METHOD screen, jump straight there with its topic;
  // otherwise (last on the Dashboard, or nothing recorded) fall back to the
  // Dashboard resume behavior.
  const lastLoc = useLastStudyLocation();
  const resumeLastOrDashboard = () => {
    // Deep-resuming straight into a method screen BYPASSES the Dashboard's
    // membership gate (owner launch-triage): a lapsed/free user could re-enter
    // paid study that way. Only academy members jump directly into a method;
    // everyone else routes through the Dashboard, which applies the free-topic /
    // paywall gate for the resumed topic (free topics still open one tap away).
    // STRICT standing here, not the optimistic `paid`: this branch deliberately
    // BYPASSES the Dashboard's membership gate, so an unresolved tier must fall
    // through to the Dashboard (which gates correctly and still opens the topic
    // one tap away) rather than guess the user in. Withholding a shortcut is
    // not withholding access.
    if (lastLoc?.kind === 'method' && paidResolved) {
      // `initial: false` (same root fix as CourseSelectionScreen → Glossary,
      // regression #5): when the Study tab has never been mounted this launch
      // the stack would otherwise initialise as [<method>] alone, so RETURN /
      // back has no Dashboard beneath it. With it the stack mounts its own
      // initialRouteName (Dashboard) as routes[0] BENEATH the method (B-054).
      navigation.popTo('Main', {
        screen: 'Study',
        params: {
          screen: lastLoc.route,
          params: { achievementId: lastLoc.achievementId, topicName: lastLoc.topicName },
          initial: false,
        },
      });
    } else {
      goStudy(resume?.gs);
    }
  };

  /** The ★ list, for the MY CUSTOM LIST selection's count (owner 2026-10-14). */
  const starredTerms = useTermList('starred');
  /** The ★ list's stored copy could not be read: `starredTerms` is then the
   *  empty stand-in, never "No terms yet" / "0" (toddler 2026-12-01). */
  const starredUnreadable = useTermListUnreadable('starred');
  /** …and while it is still LOADING `starredTerms` is the same empty stand-in:
   *  the chip, card and panel said "0 Custom List" / "0 terms" / "No terms
   *  yet" over a saved list until the read landed (toddler 2 2026-12-02).
   *  readTermList resolves once the read lands (rejects when it failed); it
   *  re-runs when an unreadable list later reads, so the count comes back. */
  const [starredRead, setStarredRead] = useState(false);
  useEffect(() => {
    if (starredUnreadable) return;
    let alive = true;
    readTermList('starred').then(
      () => { if (alive) setStarredRead(true); },
      () => {},
    );
    return () => { alive = false; };
  }, [starredUnreadable]);
  /** The ★ count is a fact only once the list has been read. */
  const starredCountKnown = starredRead && !starredUnreadable;

  // SEE & EDIT → a term-list popup of the custom list (like a flashcards filter's
  // held list); the TermSelectIcons row lets the user edit membership inline.
  const [customListOpen, setCustomListOpen] = useState(false);
  const [customListRows, setCustomListRows] = useState<{ id: string; term: string }[] | null>(null);
  // FAILED-LOAD ≠ EMPTY. The catch used to set [], so a dropped fetch rendered
  // "MY CUSTOM LIST · 0" and "No terms yet" to somebody whose list is not
  // empty — a false count stated as fact about their own saved work.
  const [customListFailed, setCustomListFailed] = useState(false);
  /** Newest open wins: a slow read from an earlier open never fills this one. */
  const customListTicket = useRef(0);
  const openCustomList = async () => {
    const ticket = ++customListTicket.current;
    setCustomListOpen(true);
    setCustomListRows(null);
    setCustomListFailed(false);
    try {
      // The list AFTER its read lands (hunt 13, K2 — Flashcards' final round C
      // fix, never ported here): `useTermList` is the empty placeholder until
      // the ★ list hydrates and stays empty when that read FAILED, so a cold
      // SEE & EDIT read "MY CUSTOM LIST · 0 — No terms yet" over a saved list.
      // readTermList waits for the read and throws when it is unreadable.
      const ids = await readTermList('starred');
      const items = await fetchGlossaryItemsByIds([...ids]);
      if (ticket !== customListTicket.current) return;
      setCustomListRows(items.map((i) => ({ id: i.id, term: i.term })));
    } catch {
      if (ticket === customListTicket.current) setCustomListFailed(true);
    }
  };

  // Continue Learning: best active topic to resume.
  //
  // ⛔ NEVER THE LAB (2026-09-27 audit). The Audio Fundamentals lab-proxy
  // (LAB_REQUIREMENT_GS) is an ordinary active enrollment with a partial %, so
  // it regularly WON "highest partial" — but the Dashboard drops it from its
  // deck (DashboardScreen, AUDIO_FUNDAMENTALS_LAB_GS), so `focusGs: 3081` was
  // never found and the banner's "Resume Audio Fundamentals" opened the
  // Dashboard on some other topic, the miss left armed. The lab is advanced
  // in the labs (its row's OPEN LABS), never from here.
  const resume = useMemo(() => {
    const actives = enrolled.filter((e) => e.active && e.gs !== LAB_REQUIREMENT_GS);
    if (actives.length === 0) return null;
    let best: { gs: number; pct: number } | null = null;
    for (const e of actives) {
      const pct = prog.get(e.gs)?.pct ?? 0;
      if (pct > 0 && pct < 100 && (!best || pct > best.pct)) best = { gs: e.gs, pct };
    }
    if (best) return best;
    const first = actives.find((e) => (prog.get(e.gs)?.pct ?? 0) < 100) ?? actives[0];
    return { gs: first.gs, pct: prog.get(first.gs)?.pct ?? 0 };
  }, [enrolled, prog]);

  // Filtered / sorted display list. Drag only when showing the raw custom order.
  const customOrder = filters.size === 0;
  const displayed = useMemo(() => {
    // Completed topics move to the MY RECORD folder (user request 2026-07-23), so
    // the main list never shows them.
    let list = enrolled.filter((e) => (prog.get(e.gs)?.pct ?? 0) < 100);
    if (filters.has('home')) list = list.filter((e) => homeSet.has(e.gs));
    if (filters.has('new')) list = list.filter((e) => (prog.get(e.gs)?.pct ?? 0) === 0);
    if (filters.has('az')) list = [...list].sort((a, b) => nameFor(a.gs).localeCompare(nameFor(b.gs)));
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enrolled, filters, prog, homeSet]);

  // Bundles filtered by the same chips (user request 2026-07-22) — Completed
  // shows only bundles whose topics are all complete, etc.
  const displayedBundles = useMemo(() => {
    let bs = bundles;
    if (filters.has('home')) bs = bs.filter((b) => homeBundleSet.has(b.key));
    if (filters.has('done')) bs = bs.filter((b) => b.topics.length > 0 && b.topics.every((gs) => (prog.get(gs)?.pct ?? 0) >= 100));
    if (filters.has('new')) bs = bs.filter((b) => b.topics.every((gs) => (prog.get(gs)?.pct ?? 0) === 0));
    if (filters.has('az')) bs = [...bs].sort((a, b) => a.name.localeCompare(b.name));
    return bs;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bundles, filters, prog, homeBundleSet]);

  // Certs/programs the user QUALIFIES for by accumulated topics but hasn't
  // explicitly added yet (user request 2026-07-22) — surfaced read-only at the
  // very bottom. Excludes any already stored as a bundle.
  const derivedBundles = useMemo(() => {
    const out: { key: string; kind: 'cert' | 'program'; name: string; topics: number[] }[] = [];
    const covered = (topics: number[]) => topics.length > 0 && topics.every((gs) => enrolledGs.has(gs));
    for (const c of SPECIALIZED_CERTIFICATES) {
      const key = `cert:${c.name}`;
      if (!bundleKeySet.has(key) && covered(c.specializationTopics)) {
        out.push({ key, kind: 'cert', name: c.name, topics: c.specializationTopics });
      }
    }
    for (const p of PROGRAM_PATHS) {
      const key = `program:${p.name}`;
      if (!bundleKeySet.has(key) && covered(p.requiredTopics)) {
        out.push({ key, kind: 'program', name: p.name, topics: p.requiredTopics });
      }
    }
    return out;
  }, [enrolledGs, bundleKeySet, PROGRAM_PATHS, SPECIALIZED_CERTIFICATES]);

  // Derived containers respect the filter chips too (bug fix 2026-07-23): they
  // used to ignore them, so incomplete awards leaked into Completed and On Home.
  // Derived awards are never on Home (they aren't added), so 'home' hides them.
  // Keep the rendered-order ref current (assignment-during-render is this
  // file's own idiom for render-derived refs).
  rowOrder.current.topics = displayed.map((e) => `t:${e.gs}`);
  // Only bundles actually RENDERED as reorderable rows: completed bundles are
  // filtered out of the list below (they live in MY RECORD), so they must not
  // appear here either — a done bundle in this array would be treated as a
  // phantom neighbor: one visual drag step would swap past it in the store
  // and consume finger travel with nothing moving on screen (night audit
  // 2026-09-13).
  rowOrder.current.bundles = displayedBundles
    .filter((b) => !(b.topics.length > 0 && b.topics.every((gs) => (prog.get(gs)?.pct ?? 0) >= 100)))
    .map((b) => b.key);

  // displayedDerived (the chip-filtered copy of derivedBundles) went with the
  // vertical list it fed, 2026-09-19. The chips filter the TOPIC list; the
  // deck deliberately does not answer to them, so derivedBundles goes into
  // deckCards unfiltered.

  // MY RECORD — every fully-completed topic/award/subject, moved out of the main
  // list into the completion folder at the bottom (user request 2026-07-23).
  // Unfiltered (the record persists regardless of the active chips).
  const recordItems = useMemo(() => {
    const isDone = (topics: number[]) => topics.length > 0 && topics.every((gs) => (prog.get(gs)?.pct ?? 0) >= 100);
    const items: { id: string; kind: 'topic' | 'cert' | 'program' | 'subject'; name: string }[] = [];
    for (const e of enrolled) {
      if ((prog.get(e.gs)?.pct ?? 0) >= 100) items.push({ id: `t:${e.gs}`, kind: 'topic', name: nameFor(e.gs) });
    }
    for (const b of bundles) {
      if (isDone(b.topics)) items.push({ id: b.key, kind: b.kind, name: b.name });
    }
    for (const d of derivedBundles) {
      if (isDone(d.topics)) items.push({ id: d.key, kind: d.kind, name: d.name });
    }
    return items;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enrolled, bundles, derivedBundles, prog]);

  // Award containers (cert/program/subject) OPEN COLLAPSED by default (user
  // request 2026-07-23) — topics stay expanded. Collapse each bundle key the
  // first time we see it this session; user-expands afterward stick.
  const knownBundleKeys = useRef<Set<string>>(new Set());
  useEffect(() => {
    const fresh = bundles.map((b) => b.key).filter((k) => !knownBundleKeys.current.has(k));
    if (fresh.length === 0) return;
    fresh.forEach((k) => knownBundleKeys.current.add(k));
    setCollapsed((prev) => {
      const n = new Set(prev);
      fresh.forEach((k) => n.add(k));
      return n;
    });
  }, [bundles]);

  // All topics A–Z for the "Topics" browse tab.
  const allTopicsAZ = useMemo(
    () => v3Subjects.flatMap((s) => s.topics.map((t) => ({ gs: t.gs, name: t.name }))).sort((a, b) => a.name.localeCompare(b.name)),
    [v3Subjects],
  );
  // One add/remove topic row (shared by every browse tab). ADDING is members-only
  // since 2026-10-11 (useEnrollGate); it was ungated from 2026-07-22.
  //
  // PERF (2026-10-03): the row is a memoised <TopicAddRow> with STABLE press
  // handlers, so tapping one topic re-renders that row, not all ~170 in the
  // Topics A–Z tab. Every rule below is unchanged; only where it lives moved.
  const onTopicRowPress = useCallback((gs: number, locked: boolean, coreLocked: boolean) => {
    if (locked) {
      notify(
        'This topic stays',
        coreLocked
          ? 'This is a required topic, so it stays in your list until you complete it.'
          : 'This topic is always part of your list.',
      );
      return;
    }
    // The row toggles (＋ ⇄ ✓), so a double tap added the topic and
    // removed it again (bug pass 2 2026-09-30). A repeat on the SAME
    // row inside BULK_REPEAT_MS is ignored; other rows stay quick.
    const now = Date.now();
    if (lastRowTap.current.gs === gs && now - lastRowTap.current.at < BULK_REPEAT_MS) return;
    lastRowTap.current = { gs, at: now };
    // Removing is never gated; ADDING is for members (owner 2026-10-11).
    // guardEnroll is stable, so this handler keeps its [] deps.
    if (isEnrolledNow(gs)) removeTopic(gs);
    else guardEnroll(() => toggleTopic(gs), [gs]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- guardEnroll is stable (useEnrollGate)
  }, []);
  const topicAddRow = (gs: number, label?: string) => {
    const on = enrolledGs.has(gs);
    // Any study progress → "(in progress)" so the user still sees it here after
    // removing it from their enrollment list (user request 2026-07-22).
    const started = (prog.get(gs)?.pct ?? 0) > 0;
    // Required cores can't be removed UNTIL completed; then the ✕ can hide them
    // from the list above (user request 2026-07-22).
    const coreLocked = COREQ_TOPIC_GS.includes(gs) && (prog.get(gs)?.pct ?? 0) < 100;
    // A row tap on an enrolled locked core or free topic used to REMOVE it —
    // the ✕ was hidden but the row itself still toggled (bug hunt 2026-09-29).
    const locked = on && (coreLocked || isFreeEnrollGs(gs));
    return (
      <TopicAddRow
        key={gs}
        gs={gs}
        name={label ?? nameFor(gs)}
        on={on}
        started={started}
        coreLocked={coreLocked}
        locked={locked}
        onRowPress={onTopicRowPress}
      />
    );
  };

  // "Completed" chip removed (user request 2026-07-23) — completed items now live
  // in the MY RECORD folder at the bottom.
  const FILTER_CHIPS: { key: FilterKey; label: string }[] = [
    { key: 'az', label: 'A–Z' },
    // ⌂ On Home — hidden for launch; see HOME_SETUP_HIDDEN_FOR_LAUNCH. The
    // 'home' FilterKey and both of its filter branches are left intact, so
    // restoring the chip is restoring this one line.
    ...(HOME_SETUP_HIDDEN_FOR_LAUNCH ? [] : [{ key: 'home' as FilterKey, label: '⌂ On Home' }]),
    { key: 'new', label: 'Not started' },
  ];

  // An award is "done" when every one of its topics is at 100% (user request
  // 2026-07-22) — drives top (incomplete) vs. bottom (completed) placement.
  const isBundleDone = (topics: number[]) =>
    topics.length > 0 && topics.every((gs) => (prog.get(gs)?.pct ?? 0) >= 100);

  // Reorder movers that STEP OVER hidden rows (night audit 2026-09-13).
  // moveTopic/moveBundle swap ADJACENT entries of the FULL store arrays, but
  // the reorder UI renders a subset: completed topics and completed bundles
  // live in MY RECORD, not the list. With plain ±1 swaps, a completed topic
  // sitting between two displayed ones consumed one whole visual step —
  // finger travel spent, dragAccum advanced, NOTHING moved on screen (the
  // lifted card snapped back a row under the finger), and a longer drag then
  // landed the card one displayed row short of where the travel said. One
  // visual step must swap past every hidden entry up to and including the
  // next VISIBLE neighbor. Reads the stores LIVE (not this render's
  // snapshot) so multiple steps inside one move event compound correctly.
  const moveTopicVisible = (gs: number, dir: -1 | 1) => {
    const live = getEnrollment();
    const i = live.findIndex((x) => x.gs === gs);
    if (i < 0) return;
    let j = i + dir;
    while (j >= 0 && j < live.length && (prog.get(live[j].gs)?.pct ?? 0) >= 100) j += dir;
    if (j < 0 || j >= live.length) return; // only hidden rows that way — stay put
    for (let k = i; k !== j; k += dir) moveTopic(gs, dir);
  };
  const moveBundleVisible = (key: string, dir: -1 | 1) => {
    const live = getBundles();
    const i = live.findIndex((b) => b.key === key);
    if (i < 0) return;
    let j = i + dir;
    while (j >= 0 && j < live.length && isBundleDone(live[j].topics)) j += dir;
    if (j < 0 || j >= live.length) return;
    for (let k = i; k !== j; k += dir) moveBundle(key, dir);
  };

  // If the LIFTED row leaves the rendered list mid-lift — e.g. a remove
  // control fires while the card is held, or its topic completes — the row
  // unmounts with the finger still down and its touch-end never dispatches:
  // liftedId would stay set forever and scrollEnabled={liftedId == null}
  // would freeze the screen's scroll for good (night audit 2026-09-13).
  // Drop the lift the moment its row is no longer rendered.
  useEffect(() => {
    if (liftedId == null) return;
    const rows = liftedId.startsWith('t:') ? rowOrder.current.topics : rowOrder.current.bundles;
    if (!rows.includes(liftedId)) endLift();
    // rowOrder.current is rebuilt from these during render, so they are the
    // right dependencies for "the rendered set changed".
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liftedId, displayed, displayedBundles]);

  // A stored cert/program/subject container.
  /**
   * NAME → SLUG for the card artwork. Bundles are keyed by NAME (they carry no
   * id), and the art is keyed by the credential SLUG, so the live v3 catalog
   * already in state is the bridge. A credential whose slug we cannot resolve
   * simply shows the plain frame — never a guessed filename.
   */
  const slugByName = useMemo(() => {
    const m = new Map<string, string>();
    for (const c of v3Certs) if (c.slug) m.set(c.name, c.slug);
    for (const pgm of v3Programs) if (pgm.slug) m.set(pgm.name, pgm.slug);
    return m;
  }, [v3Certs, v3Programs]);

  /**
   * SLUG BACKFILL (required-labs highlight, HOLD 4, 2026-11-29). A bundle
   * saved before the slug was stored has none, and the lab menus then say
   * "Couldn't check which labs your enrollments require" for it. Once this
   * screen's catalog has loaded AND the stored bundles have been read, each
   * certificate / program without a slug gets the one its name matches —
   * by kind, so a certificate and a program sharing a name cannot swap. A
   * name the catalog does not know keeps no slug (never a guess). The store
   * writes nothing when nothing changes, queues behind its read, and never
   * writes over an unreadable copy.
   */
  useEffect(() => {
    if (browseState !== 'ready' || bundlesReadState !== 'read') return;
    if (!bundles.some((b) => b.kind !== 'subject' && !b.slug)) return;
    const certSlug = new Map<string, string>();
    const progSlug = new Map<string, string>();
    for (const c of v3Certs) if (c.slug) certSlug.set(c.name, c.slug);
    for (const pgm of v3Programs) if (pgm.slug) progSlug.set(pgm.name, pgm.slug);
    setBundleSlugs((kind, name) => (kind === 'cert' ? certSlug.get(name) : kind === 'program' ? progSlug.get(name) : undefined));
  }, [browseState, bundlesReadState, bundles, v3Certs, v3Programs]);

  /**
   * Member labs required across EVERY credential this learner holds or is
   * working toward, de-duplicated. A lab wanted by three of their credentials
   * appears once — the owner's ruling is that finishing it once satisfies all
   * of them, and a list that repeated it would say the opposite.
   *
   * `why` keeps the FIRST reason seen rather than concatenating: three
   * near-identical justifications stacked under one row is noise, and the
   * learner only needs one good reason to accept the requirement.
   */
  const { labReqExtra, labReqFor } = useMemo(() => {
    const byKey = new Map<string, { key: string; why?: string }>();
    const names: string[] = [];
    for (const b of bundles) {
      const slug = slugByName.get(b.name) ?? null;
      if (!slug) continue;
      names.push(b.name);
      for (const r of labRequirementsFor(slug)) if (!byKey.has(r.key)) byKey.set(r.key, r);
    }
    return {
      labReqExtra: [...byKey.values()],
      // One credential: name it. Several: say how many, rather than picking a
      // favourite or running a title off the edge of the sheet.
      labReqFor:
        names.length === 1 ? names[0] : names.length > 1 ? `${names.length} credentials` : null,
    };
  }, [bundles, slugByName]);

  /**
   * The deck. Column 0 is ALL TOPICS and is always present; then one card per
   * enrolled credential IN ADD ORDER — `bundles`, deliberately NOT the
   * filtered/sorted `displayedBundles`, because a filter chip must not
   * reshuffle or hide the user's own deck (the chips belong to the topic list
   * below, which is what they have always filtered).
   */
  const deckCards = useMemo<CarouselCard[]>(() => {
    const topicPct = enrolled.length
      ? Math.round(enrolled.reduce((sum, e) => sum + (prog.get(e.gs)?.pct ?? 0), 0) / enrolled.length)
      : 0;
    const all: CarouselCard = {
      key: '__topics__',
      kind: 'topics',
      title: 'My Enrolled Topics',
      slug: null,
      pct: topicPct,
      topicCount: enrolled.length,
      countUnknown: enrollRead !== 'read',
      allLoaded: enrolled.length > 0 && enrolled.every((e) => activeGs.has(e.gs)),
      // Shown under the title (owner 2026-10-15): enrolled + loaded into study.
      loadedCount: enrolled.filter((e) => activeGs.has(e.gs)).length,
    };
    /**
     * ⛔ ENROLLED **AND** DERIVED (owner 2026-09-19). The derived ones — the
     * credentials you already hold every topic for — used to render as a
     * VERTICAL stack of containers below the deck, which is exactly the list
     * the owner asked to make horizontal. They are credentials; they belong
     * in the same run of selections you step through with ‹ ›, not in a
     * second list underneath with a different shape.
     *
     * Enrolled first, then derived, each in its own order. `bundleKeySet`
     * already keeps derivedBundles free of anything enrolled, so no dedupe
     * is needed here — but the key space is shared (`cert:<name>`), so if
     * that ever changes this is where it would show up as a duplicate card.
     */
    const credentials = [
      ...bundles.map((b) => ({ b, derived: false })),
      ...derivedBundles.map((d) => ({ b: { ...d, loaded: false } as EnrolledBundle, derived: true })),
    ];
    /**
     * ⛔ ONE WHOLE DECK, ALWAYS — the chips no longer cut it down (owner
     * 2026-09-19, "programs and certificates is a: jump to, not a filter").
     * ALL TOPICS is index 0 every time, so ‹ › traverse the same run of
     * cards whatever chip is lit and can never be left with nowhere to go.
     *
     * No credentials yet: show the ghost so the deck still says what the
     * ‹ › lead to. See EnrollmentSelection's placeholder.
     */
    const ghost: CarouselCard = {
      key: '__none__',
      kind: 'placeholder',
      title: '',
      slug: null,
      pct: 0,
      topicCount: 0,
      allLoaded: false,
    };
    /**
     * MY CUSTOM LIST — a selection of its own, always LAST (owner 2026-10-14:
     * "add my custom list as another MY ENROLLMENT category"). It replaced the
     * blue "My Custom List" bar that used to sit above the area.
     */
    const custom: CarouselCard = {
      key: '__custom__',
      kind: 'custom',
      title: FLAGGED_TOPIC_NAME,
      slug: null,
      pct: 0,
      topicCount: starredTerms.size,
      countUnknown: !starredCountKnown,
      // Always in study (owner 2026-10-19) — never offered as UNLOAD.
      allLoaded: true,
    };
    if (credentials.length === 0) return [all, ghost, custom];
    // (ghost is otherwise unused — a deck with credentials never shows it)
    return [
      all,
      ...credentials.map(({ b, derived }) => ({
        key: b.key,
        kind: b.kind as CarouselCard['kind'],
        title: b.name,
        slug: slugByName.get(b.name) ?? null,
        pct: b.topics.length
          ? Math.round(b.topics.reduce((sum, gs) => sum + (prog.get(gs)?.pct ?? 0), 0) / b.topics.length)
          : 0,
        topicCount: b.topics.length,
        allLoaded: b.topics.length > 0 && b.topics.every((gs) => activeGs.has(gs)),
        derived,
      })),
      custom,
    ];
  }, [bundles, derivedBundles, enrolled, prog, activeGs, slugByName, starredTerms, enrollRead, starredCountKnown]);

  /**
   * ⛔ CLAMP IN RENDER, NOT IN AN EFFECT. An effect resetting this runs one
   * render too late: the render that follows a filter change has already read
   * deckCards[safeDeckIndex], found undefined, drawn no selection and fallen
   * through to the ALL TOPICS list. Derived, it can never be out of range.
   */
  const safeDeckIndex = Math.min(Math.max(deckIndex, 0), Math.max(0, deckCards.length - 1));
  /** The deck's shape, for the chips' jump targets. */
  const deckKinds = useMemo(() => deckCards.map((c) => c.kind), [deckCards]);
  /** How many the learner ENROLLED in, for the chips (owner 2026-10-14) — not the derived ones. */
  const enrolledProgramCount = bundles.filter((b) => b.kind === 'program').length;
  const enrolledCertCount = bundles.filter((b) => b.kind === 'cert').length;
  /** The centred selection is My Custom List. */
  const customCentred = deckCards[safeDeckIndex]?.kind === 'custom';
  /**
   * Is there a REAL credential to step to? A deck with none is `[topics,
   * ghost]` — the ghost being the "Your certificates and programs" placeholder
   * — so the pager is technically live but leads only to an empty promise.
   *
   * Owner 2026-09-20: "it makes no sense to touch it beforehand." The pager
   * cue below keys on this, and so does retiring it: a press made while the
   * only other page was the ghost must NOT burn the one-time cue, or the
   * learner never gets pointed at the pager on the day they finally have a
   * certificate to find behind it.
   */
  /** The accent of whatever card is centred — green / purple / blue. Faded to
   *  the same weight the old fixed green had, so only the hue changes. */
  const frameAccent = useMemo(() => {
    const kind = deckKinds[safeDeckIndex] ?? 'topics';
    // The real accents (EnrollmentSelection's PROGRAM_PURPLE / CERT_BLUE), at
    // the same weight the fixed green had — only the hue changes.
    if (kind === 'program') return 'rgba(176,108,255,.6)'; // #b06cff
    if (kind === 'cert') return 'rgba(47,155,255,.6)'; // #2f9bff
    if (kind === 'custom') return 'rgba(63,211,230,.6)'; // CUSTOM_CYAN #3fd3e6
    return 'rgba(55,224,95,.55)';
  }, [deckKinds, safeDeckIndex]);
  const hasCredentialCard = useMemo(
    () => deckKinds.some((k) => k !== 'topics' && k !== 'placeholder' && k !== 'custom'),
    [deckKinds],
  );

  /**
   * ⛔ NO SECOND CORRECTION HERE. There used to be an effect that also fixed
   * an out-of-range index, but to a DIFFERENT value (0) than the clamp above
   * (the last card). Removing the credential you were sitting on therefore
   * rendered the new last card, then jumped to ALL TOPICS one render later —
   * one visible flash of the wrong selection and an `n/m` readout that moved
   * twice for one action.
   *
   * The clamp is the one that stays: it is load-bearing (it is what prevents
   * the out-of-range render documented above) and it cannot run late. Two
   * rules for one condition is how they drift apart; `deckCards` is never
   * empty, so the clamp alone is sufficient and `deckIndex` may safely sit
   * past the end until the next interaction moves it.
   */

  /** The credential the deck is sitting on — resolved through the VISIBLE
   *  deck, since a filter changes what index 1, 2, 3 mean. */
  /**
   * ONE TOPIC ROW — collapsed or expanded, with its deck toggle, its study
   * icon and its meter.
   *
   * ⛔ THE SAME FUNCTION FOR EVERY LIST ON THIS SCREEN (owner 2026-09-19:
   * "just how under ALL TOPICS it has the topics that can be expanded and
   * collapsed, that is exactly what is supposed to happen under each of the
   * programs and certs"). ALL TOPICS and each credential's requirement list
   * render through here, so a topic looks and behaves identically wherever
   * it appears.
   *
   * That also gives the owner's other requirement for free: a topic shared
   * by several credentials shows the SAME progress everywhere, because the
   * row reads `pctFor(gs)` and the collapse key is `t:<gs>` — one topic, one
   * state, however many lists it appears in.
   */
  /**
   * ⛔ `reorderable` MUST BE FALSE FOR A REQUIREMENT LIST.
   *
   * Both lists render through this one function, but only ALL TOPICS is
   * reorderable. `rowOrder.current.topics` is built from `displayed` — the
   * ALL TOPICS list — while a credential's rows come from
   * `requirementRows()`, a different and partly SYNTHESISED set. Holding a
   * requirement row therefore did one of two wrong things:
   *
   *   · a row absent from `displayed` (a completed co-req, or one never
   *     enrolled) lifted and was dropped again on the next render, because
   *     the lift-cleanup effect could not find its id — reorder simply dead;
   *   · a row that happened to BE in `displayed` dragged against the
   *     neighbours of the OTHER list and silently rewrote the member's
   *     ALL TOPICS order, while nothing moved on screen, because
   *     `requirementRows` builds a fixed derived order that never reads the
   *     store.
   *
   * The second is the dangerous one: a gesture on one screen quietly
   * reordering a different list, with no feedback that anything happened.
   *
   * ⚠️ `move` becomes null rather than the row losing its PanResponder — the
   * horizontal swipe-to-collapse flick is still wanted on requirement rows.
   */
  const renderTopicRow = (e: EnrollTopic, reorderable = true) => {
    /**
     * ⛔ THE LAB IS NOT A STUDY TOPIC (owner 2026-09-19). Audio Fundamentals
     * is a required LAB: it sits on the enrollment checklist because every
     * credential needs it, but it is completed by working through the Audio
     * Fundamentals labs, NOT from the study dashboard. So it gets no deck
     * toggle and no STUDY — both would send the member somewhere that cannot
     * advance it — and in that space an OPEN LABS button that goes where the
     * work actually happens. Framed blue to say plainly that it is a
     * different kind of thing from the rows around it, and pinned to the top
     * of every requirement list.
     */
    if (e.gs === LAB_REQUIREMENT_GS) {
      const labPct = pctFor(e.gs);
      return (
        <View key={e.gs} style={[styles.card, styles.labCard]}>
          {/* An oscilloscope trace crosses the frame now and then — the one
              row here that is instrumentation rather than reading. Gated on
              reduced motion and Low-Light mode; see LabScopeSweep. */}
          {/* Light blue wash — see RowTint. FIRST child, so it sits behind
              the trace and the text. */}
          <RowTint color={LAB_TINT} />
          <LabScopeSweep color={colors.blue} live={sweepLive} />
          {/* Title, meter and % are the SAME sizes as a collapsed topic row
              below it (owner 2026-09-19), so the lab reads as one of the list
              rather than as a panel that wandered in. */}
          <View style={styles.labTop}>
            <Text style={styles.labTag}>LAB</Text>
            <Text style={styles.collapsedTitle} numberOfLines={1}>
              {nameFor(e.gs)}
            </Text>
            <LedMeter filled={segmentsForPct(labPct)} segWidth={3} />
            {/* CENTRED here, not right-aligned (owner 2026-09-20). The shared
                cardPct is right-aligned in a 38 px box because it ENDS its
                row everywhere else; on this row a button follows it, so the
                figure sat hard against LAB REQUIREMENTS with all the slack
                pooled on the meter side. Centring in a slightly wider box
                puts equal air either side. */}
            <Text style={[styles.cardPct, styles.labPct]}>{pctText(e.gs)}</Text>
            {/* ⛔ ALWAYS FULL BLUE, NEVER DISABLED (owner 2026-09-19). It sits
                where every other row carries LOADED / UNLOADED, and that chip
                is a STATE — it dims, it toggles, it tells you where the topic
                is. This is not: the labs are open whatever this row's progress
                says, so anything that greys out here would read as the lab
                being closed to you. Same size and slot as the pill so the
                column still lines up. */}
            {/* LAB REQUIREMENTS, not OPEN LABS (owner 2026-09-20). Jumping
                straight to the labs menu answered "where are the labs" and
                left the real question — WHICH of them does my credential
                need, and which have I already done — for the learner to work
                out from a catalogue. The sheet answers that, and still
                carries a way through to the labs. */}
            <Pressable
              style={styles.openLabsBtn}
              onPress={() => setLabReqOpen(true)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Lab requirements for your credential"
            >
              <Text style={styles.openLabsText}>LAB REQUIREMENTS</Text>
            </Pressable>
          </View>
          <Text style={styles.labHint}>Completed in the Audio Fundamentals labs, not from the Study Dashboard.</Text>
        </View>
      );
    }
          const free = isFreeEnrollGs(e.gs);
          const acc = paid || free;
          // Required core courses (Safety, Grounding, Workplace Skills) are
          // LOCKED into the Dashboard deck and can't be deactivated OR removed
          // until completed — then they unlock (user request 2026-07-24). All
          // other topics can always be removed.
          const pct = pctFor(e.gs);
          const isCore = COREQ_TOPIC_GS.includes(e.gs);
          /**
           * ⛔ A REQUIREMENT YOU ARE NOT ENROLLED IN IS NOT "LOADED".
           *
           * `requirementRows` synthesises a row for any requirement the
           * member has not enrolled in, and its comment says that row "still
           * says honestly that it is not in the study deck". It did the
           * opposite: every co-requisite under 100% satisfied `coreLocked`,
           * which forced `showActive` true, so the row painted the green
           * LOADED pill, a lit study icon and the label "Locked in your study
           * deck until completed" — for a topic absent from the enrollment
           * list entirely. The pill is disabled, so the screen offered no way
           * to correct what it had just claimed.
           *
           * Gating both on real enrollment lets the synthesised state show.
           */
          const isEnrolled = enrolledGs.has(e.gs);
          const coreLocked = isCore && pct < 100 && isEnrolled;
          const showActive = (coreLocked || e.active) && isEnrolled;
          const activeGreen = acc && showActive;
          // A synthesised (not enrolled) requirement row's UNLOADED pill was a
          // dead control: toggleActive only flips topics already in the list.
          // Tapping it now enrols the topic LOADED (bug pass 2026-09-30).
          const toggleDeck = () => (isEnrolled ? toggleActive(e.gs) : void guardEnroll(() => addTopics([e.gs]), [e.gs]));
          // Reorder (custom order only): hold 2 s to lift, drag to sort. The
          // gesture lives on the container wrapper via containerPan/reorderTouch.
          const tid = `t:${e.gs}`;
          const moveThis = (dir: -1 | 1) => moveTopicVisible(e.gs, dir);
          if (collapsed.has(tid)) {
            return (
              <Animated.View
                key={e.gs}
                {...containerPan(tid, reorderable ? moveThis : null).panHandlers}
                {...(reorderable && customOrder ? reorderTouchProps(tid) : {})}
                {...rowLayoutProps(tid)}
                style={liftStyle(tid)}
              >
              {/* The three co-requisites indent, and the lock sits in the
                  space that opens up (owner 2026-09-20). Outside the card on
                  purpose: it is a fact ABOUT the row — this one is required
                  and cannot be removed until it is complete — not another
                  control inside it. pointerEvents none so it never steals the
                  press that expands the row. */}
              {isCore && !guest ? (
                <Text style={styles.coreLock} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no">
                  🔒
                </Text>
              ) : null}
              {/* ONE element per collapsed row (APE-STUDIO-W/R/S nested-element
                  sweep, 2026-10-08). The two keys inside used to be nested in
                  this button, which on iOS made them unreachable to a screen
                  reader; they now ride on the row as custom actions, and the
                  label says the row's state instead of only "Expand …". */}
              <Pressable
                style={[styles.card, !e.active && styles.cardInactive, isCore && styles.cardCore, isCore && guest && styles.cardCoreFlush, styles.collapsedCard]}
                onPress={unlessLifted(() => toggleCollapse(tid))}
                accessibilityRole="button"
                accessibilityLabel={`${nameFor(e.gs)}, ${pctText(e.gs)}, ${coreLocked ? 'locked on your Study Dashboard' : showActive ? 'on your Study Dashboard' : 'not on your Study Dashboard'}`}
                accessibilityHint="Expands the topic"
                accessibilityActions={[
                  ...(coreLocked ? [] : [{ name: 'deck', label: showActive ? 'Remove from Study Dashboard' : 'Add to Study Dashboard' }]),
                  ...(showActive ? [{ name: 'study', label: `Study ${nameFor(e.gs)}` }] : []),
                ]}
                // A screen-reader action is never mid-drag, so no lift guard.
                onAccessibilityAction={(ev) => {
                  if (ev.nativeEvent.actionName === 'deck' && !coreLocked) toggleDeck();
                  else if (ev.nativeEvent.actionName === 'study' && showActive) goStudy(e.gs);
                }}
              >
                {isCore ? <RowTint color={COREQ_TINT} /> : null}
                <Text style={styles.collapseTri}>▸</Text>
                <Text style={styles.collapsedTitle} numberOfLines={1}>
                  {nameFor(e.gs)}
                </Text>
                {/* Owner 2026-09-19: a topic shows its meter whether collapsed
                    or expanded. The bare % was the only progress a collapsed
                    row carried, and a number is not a glance. */}
                <LedMeter filled={segmentsForPct(pct)} segWidth={3} />
                <Text style={styles.cardPct}>{pctText(e.gs)}</Text>
                {/* Deck toggle right in the collapsed row (user request 2026-07-24):
                    add/remove from the study deck without expanding. Core-locked
                    topics stay on and can't be toggled. */}
                <Pressable
                  onPress={coreLocked ? undefined : unlessLifted(toggleDeck)}
                  disabled={coreLocked}
                  hitSlop={8}
                  accessible={false}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: coreLocked, selected: showActive }}
                  aria-disabled={coreLocked}
                  aria-pressed={showActive}
                  accessibilityLabel={coreLocked ? 'Locked on your Study Dashboard' : showActive ? 'Remove from Study Dashboard' : 'Add to Study Dashboard'}
                >
                  <LoadPill on={showActive} small dim={coreLocked} live={sweepLive} />
                </Pressable>
                {/* Study icon alongside the 3-card icon (owner 2026-08-01): lit +
                    opens the Dashboard when the topic is in the deck. */}
                <Pressable
                  onPress={showActive ? unlessLifted(() => goStudy(e.gs)) : undefined}
                  disabled={!showActive}
                  hitSlop={8}
                  accessible={false}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !showActive }}
                  aria-disabled={!showActive}
                  accessibilityLabel={showActive ? `Study ${nameFor(e.gs)}` : 'Load into the deck to study'}
                >
                  <NavIcon icon="Study" lit={showActive} showLabel={false} />
                </Pressable>
              </Pressable>
              </Animated.View>
            );
          }
          return (
            <Animated.View
              key={e.gs}
              {...containerPan(tid, reorderable ? moveThis : null).panHandlers}
              {...(reorderable && customOrder ? reorderTouchProps(tid) : {})}
              {...rowLayoutProps(tid)}
              style={liftStyle(tid)}
            >
            {/* The three co-requisites indent, and the lock sits in the
                space that opens up (owner 2026-09-20). Outside the card on
                purpose: it is a fact ABOUT the row — this one is required
                and cannot be removed until it is complete — not another
                control inside it. pointerEvents none so it never steals the
                press that expands the row. */}
            {isCore && !guest ? (
                <Text style={styles.coreLock} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no">
                  🔒
                </Text>
              ) : null}
            <View
              style={[
                styles.card,
                !e.active && styles.cardInactive,
                isCore && styles.cardCore,
                isCore && guest && styles.cardCoreFlush,
              ]}
            >
              {isCore ? <RowTint color={COREQ_TINT} /> : null}
              {/* Row 1 — collapse triangle · white title. Press-HOLD the card
                  still (500 ms) to lift it, then drag up/down to reorder (user
                  request 2026-07-23; the ☰ handle was removed). */}
              <View style={styles.cardTop}>
                <Pressable style={styles.collapseBtn} onPress={unlessLifted(() => toggleCollapse(tid))} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Collapse ${nameFor(e.gs)}`}>
                  <Text style={styles.collapseTri}>▾</Text>
                </Pressable>
                <Text style={[styles.cardName, !e.active && styles.dim]} numberOfLines={2}>
                  {nameFor(e.gs)}
                  {/* Completed (100%) → amber SPECIALIST after the name (user
                      request 2026-07-25). */}
                  {pct >= 100 ? <Text style={styles.specialistTag}>  SPECIALIST</Text> : null}
                </Text>
                {/* ⛔ THE REQUIRED BADGE LIVES UP HERE (owner 2026-09-20).
                    It used to share the meta row with the subject, the LOADED
                    pill and the STUDY icon — four things across one line on a
                    360 dp phone — so BOTH captions ellipsized: the subject to
                    "Safety & Elect…" and the lock to "🔒 until comp…". A rule
                    the learner cannot finish reading is not telling them the
                    rule.

                    The title row beside a short name like "Pro Audio Safety"
                    is empty, which is exactly the space this needed. The
                    subject now has the meta row to itself. */}
                {isCore ? (
                  <View style={styles.reqBadge}>
                    <Text style={styles.requiredTag}>Required</Text>
                    {coreLocked && !guest ? (
                      <Text style={styles.lockCaption} numberOfLines={1}>
                        🔒 until completed
                      </Text>
                    ) : null}
                  </View>
                ) : null}
              </View>
              {free ? <Text style={[styles.freeIncluded, styles.freeIncludedCard]}>{freeIncludedLine(paid)}</Text> : null}
              {/* Row 2 — subject on the left; ACTIVE + Study dropped BELOW the
                  title on the right (user request 2026-07-22). */}
              <View style={styles.cardActionRow}>
                <Text style={[styles.cardSubject, !showActive && styles.dimMore]} numberOfLines={1}>
                  {subjectFor(e.gs)}
                  {free && !isCore && !paid ? '  ·  Free' : ''}
                </Text>
                {/* ("Required" + the "🔒 until completed" caption moved to the
                    title row above — owner 2026-09-20. The toggle is still
                    disabled while core-locked; see coreLocked below.) */}
                <View style={{ flex: 1 }} />
                {/* Deck-of-cards = loaded into the Dashboard deck. Green when in
                    the deck, gray when not; tap toggles (user request 2026-07-23). */}
                <Pressable hitSlop={6}
                  style={styles.bookToggle}
                  onPress={coreLocked ? undefined : unlessLifted(toggleDeck)}
                  disabled={coreLocked}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: coreLocked, selected: showActive }}
                  aria-disabled={coreLocked}
                  aria-pressed={showActive}
                  accessibilityLabel={
                    coreLocked ? 'Locked on your Study Dashboard until completed' : showActive ? 'Remove from Study Dashboard' : 'Add to Study Dashboard'
                  }
                >
                  <LoadPill on={showActive} dim={coreLocked} live={sweepLive} />
                </Pressable>
                {/* Study icon LINKED to the deck toggle (user request 2026-07-23):
                    blue when the topic is loaded into the deck, gray when not;
                    blue = tap to open the Dashboard with it loaded. */}
                <Pressable hitSlop={6}
                  style={[styles.studyNavBtn, !showActive && styles.dimMore]}
                  onPress={showActive ? unlessLifted(() => goStudy(e.gs)) : undefined}
                  disabled={!showActive}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !showActive }}
                  aria-disabled={!showActive}
                  accessibilityLabel={showActive ? `Study ${nameFor(e.gs)}` : 'Load into the deck to study'}
                >
                  <NavIcon icon="Study" lit={showActive} />
                </Pressable>
              </View>
              {/* Row 3 — progress meter, Home toggle, and the LOWERED, press-
                  HOLD-to-confirm Remove (safe from accidental taps near Study,
                  user request 2026-07-22). */}
              <View style={styles.cardMeterRow}>
                <View style={!showActive && styles.dimMore}>
                  <LedMeter filled={segmentsForPct(pct)} segWidth={5} />
                </View>
                <Text style={[styles.cardPct, !showActive && styles.dimMore]}>{pctText(e.gs)}</Text>
                <View style={{ flex: 1 }} />
                {/* Cores carry NO manual Home toggle — their slots are auto-
                    reserved/freed (user request 2026-07-22). And for launch
                    NOBODY does: hidden with the rest of the Home setup, see
                    HOME_SETUP_HIDDEN_FOR_LAUNCH. `toggleOnHome` is still
                    here and still correct. */}
                {!isCore && !HOME_SETUP_HIDDEN_FOR_LAUNCH ? (
                  <Pressable
                    style={[styles.homeToggle, !showActive && styles.dimMore]}
                    onPress={unlessLifted(() => toggleOnHome(e.gs))}
                    accessibilityRole="button"
                    accessibilityState={{ selected: homeSet.has(e.gs) }}
                    aria-pressed={homeSet.has(e.gs)}
                    accessibilityLabel={homeSet.has(e.gs) ? 'Remove from Home screen' : 'Add to Home screen'}
                  >
                    <HomeIcon color={homeSet.has(e.gs) ? colors.amber : GRAY} filled={homeSet.has(e.gs)} size={20} />
                  </Pressable>
                ) : null}
                {/* Not on a synthesised (un-enrolled) row: there is nothing to
                    remove, so the hold did nothing (bug pass 2026-09-30). */}
                {!coreLocked && isEnrolled ? (
                  <HoldToRemove onComplete={() => removeTopic(e.gs)} accessibilityLabel="Remove from enrollment" />
                ) : null}
              </View>
            </View>
            </Animated.View>
          );
  };
  /**
   * The rows a credential's requirement list is made of: the shared core
   * first, then the credential's own topics, de-duplicated (a credential may
   * legitimately list a core topic among its own).
   *
   * A gs the member has not enrolled in has no EnrollTopic, so one is
   * synthesised as inactive — the row still renders, still shows its meter,
   * and still says honestly that it is not in the study deck. Dropping it
   * instead would hide a requirement, which is the one thing this list must
   * never do.
   */
  /**
   * The required LAB leads every list it appears in (owner 2026-09-19: "keep
   * it at top"). ALL TOPICS has its own ordering — custom order, or whatever
   * the chips sorted — so pinning it in requirementRows alone left it sitting
   * seventh here.
   */
  const labFirst = (rows: EnrollTopic[]): EnrollTopic[] => {
    const i = rows.findIndex((r) => r.gs === LAB_REQUIREMENT_GS);
    return i <= 0 ? rows : [rows[i], ...rows.slice(0, i), ...rows.slice(i + 1)];
  };

  /**
   * "n complete" for a credential, counting the shared core alongside its own
   * topics. It moved onto the selection head when the requirements container
   * was removed — the number is worth keeping, the second copy of the meter
   * beside it was not. NO TOTAL (owner rule "progress never shows N of total",
   * ruled 2026-12-02): it read "n of m complete".
   */
  const requirementSummary = (b: EnrolledBundle): string => {
    const all = requirementRows(b);
    // Unread progress is not "0 complete" (hunt 12): the dash, as on the rows.
    if (all.some((r) => !prog.has(r.gs))) return '— complete';
    const done = all.filter((r) => pctFor(r.gs) >= 100).length;
    return `${done} complete`;
  };

  const requirementRows = (b: EnrolledBundle): EnrollTopic[] => {
    const seen = new Set<number>();
    // LAB FIRST (owner 2026-09-19: "put audio fundamentals at the top of the
    // list"), then the rest of the shared core, then the credential's own.
    const order = [LAB_REQUIREMENT_GS, ...COREQ_TOPIC_GS, ...b.topics].filter((gs) => {
      if (seen.has(gs)) return false;
      seen.add(gs);
      return true;
    });
    const byGs = new Map(enrolled.map((e) => [e.gs, e]));
    return order.map((gs) => byGs.get(gs) ?? { gs, favorite: false, active: false });
  };

  const centredBundle = (() => {
    const card = deckCards[safeDeckIndex];
    if (!card || card.kind === 'topics' || card.kind === 'placeholder') return null;
    const enrolledMatch = bundles.find((b) => b.key === card.key);
    if (enrolledMatch) return enrolledMatch;
    const derivedMatch = derivedBundles.find((d) => d.key === card.key);
    return derivedMatch ? ({ ...derivedMatch, loaded: false } as EnrolledBundle) : null;
  })();

  // renderBundle (the old per-credential container) was removed with the
  // carousel on 2026-09-19 -- the deck replaced every one of its call
  // sites. It is in git if the deck is ever reverted.

  // renderDerived (the vertical "you qualify for this" container) was
  // removed 2026-09-19: those credentials are deck selections now, so the
  // list it drew no longer exists. In git if it is ever needed.

  // Shared BROWSE & ADD tab row — used both in-flow and in the pinned overlay.
  const renderBrowseTabs = () => (
    <View style={styles.browseTabs} accessibilityRole="tablist">
      {([['cert', 'Certificates', BLUE], ['program', 'Programs', PURPLE], ['subject', 'Subjects', colors.amber], ['field', 'Fields', colors.green], ['topic', 'Topics', colors.textPrimary]] as const).map(([k, label, tint]) => {
        const on = browseTab === k;
        return (
          <Pressable
            key={k}
            style={[styles.browseTab, on && { borderColor: tint, backgroundColor: 'rgba(255,255,255,.05)' }]}
            onPress={() => {
              setBrowseTab(k);
              setOpenSubject(null);
              setOpenField(null);
              setOpenItem(null);
              setBrowseOpen(true); // clicking a filter auto-reveals the list (user request 2026-07-24)
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            aria-selected={on}
          >
            {/* Type-coloured tabs: cert blue, program purple, subject amber, topic white. */}
            <Text style={[styles.browseTabText, { color: tint, opacity: on ? 1 : 0.7 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        // Ends above the circle menu's MENU button (owner 2026-11-20).
        contentContainerStyle={[styles.scroll, { paddingBottom: menuClearance(insets.bottom) + 8 }]}
        // While a card is LIFTED for reorder the screen must not scroll: on
        // device the native ScrollView intercepts the vertical drag and the
        // lifted card never receives it — reorder "did nothing" on the Pixel
        // (owner 2026-09-13). Same fix as the labs' drag editors (LabShell
        // scroll lock). The web preview can't show this — native interception
        // does not exist there.
        scrollEnabled={liftedId == null}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          const shouldPin = browseY.current > 0 && y >= browseY.current;
          setPinned((prev) => (prev === shouldPin ? prev : shouldPin));
        }}
      >
        {/* NOTE: the BROWSE & ADD header was previously a ScrollView sticky
            header, but sticky-header touch handling was intercepting taps on the
            tab buttons (user report 2026-07-22) — so it now scrolls normally. */}
        <View style={styles.topBlock}>
        {/* The "My Custom List" bar and the "Continue Learning" banner that sat
            here were removed (owner 2026-10-14): My Custom List is now a
            selection inside MY ENROLLMENT, which is the very top of the screen. */}

        {/* The standalone "REQUIRED CORE COURSES" section was removed (user
            request 2026-07-22) — the cores now live in the My Enrollment list
            below as green "Required" cards. */}

        {/* My enrollment + filters. The right-side master button opens the Home
            screen customizer (user request 2026-07-22). The whole My Enrollment
            area (title → last container) is framed in a green border (user
            request 2026-07-22). */}
        {/* ── FRAMELESS HEADER (owner 2026-09-19) ────────────────────────
            The title and its two buttons sit ABOVE the green container now,
            with no frame of their own: they act on the whole area, so being
            boxed inside it read as if they belonged to the list. */}
        <View style={styles.listHead}>
          <View>
            <Text style={styles.sectionHead}>MY ENROLLMENT</Text>
            {/* The "N Loaded · N Topics Enrolled" line and its study icon moved
                into the My Enrolled Topics card, under its title (owner
                2026-10-15). */}
          </View>
          <View style={{ flex: 1 }} />
          {/* Jump down to the browse/add list (user request 2026-07-22). */}
          <Pressable
            style={styles.jumpBtn}
            onPress={() => scrollRef.current?.scrollTo({ y: Math.max(0, browseY.current - 8), animated: true })}
            accessibilityRole="button"
            accessibilityLabel="Jump to browse and add topics"
          >
            <Text style={styles.jumpText}>BROWSE & ADD ▾</Text>
          </Pressable>
          {/* ⌂ HOME SETUP — hidden for launch; see
              HOME_SETUP_HIDDEN_FOR_LAUNCH. The sheet it opened is still
              mounted below and still works; this is the only way in. */}
          {!HOME_SETUP_HIDDEN_FOR_LAUNCH ? (
            <Pressable
              style={styles.homeSetupBtn}
              onPress={() => setHomeSetupOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Home setup — choose which topics appear on the Home screen"
            >
              <Text style={styles.homeSetupText}>⌂ HOME SETUP ›</Text>
            </Pressable>
          ) : null}
        </View>

        {/* ── DECK NAVIGATION (owner 2026-09-19) ─────────────────────────
            What the deck shows, and a way to step it without swiping. Also
            frameless, directly above the container it drives. */}
        <View style={styles.deckNav}>
          {/*
             ⛔ EACH CHIP WEARS ITS OWN KIND'S COLOUR (owner 2026-09-19:
             "the Program button should be purple and the certificates
             button blue to match their assigned colors"). Purple and blue
             are what a program and a certificate ARE everywhere else on
             this screen — the card eyebrow, the selection accent, the
             deck. A row of identically green chips said only "filter",
             and made the one thing the chips are about invisible.

             ⚠️ The SAME constants the cards use, imported rather than
             re-typed. Two hex strings for one meaning is how a palette
             comes apart.
          */}
          {/* Four chips (owner 2026-10-14) wrap into their own block so the ‹ ›
              beside them never leave the screen. */}
          <View style={styles.deckChips}>
          {([
            // "All" alone read as "all of everything" beside Programs and
            // Certificates; it jumps to the ALL TOPICS card (owner 2026-09-20).
            // Each chip names HOW MANY the learner is enrolled in, and My
            // Custom List is the fourth (owner 2026-10-14).
            // A list not read yet (or unreadable) counts as "—", never 0
            // (toddler 2026-12-01: a failed read is not "nothing enrolled").
            { k: 'all', label: `${enrollRead === 'read' ? enrolled.length : '—'} Topics`, tint: GREEN, name: 'All Topics' },
            { k: 'program', label: enrollRead === 'read' ? `${enrolledProgramCount} Program${enrolledProgramCount === 1 ? '' : 's'}` : '— Programs', tint: PROGRAM_PURPLE, name: 'Programs' },
            { k: 'cert', label: enrollRead === 'read' ? `${enrolledCertCount} Certificate${enrolledCertCount === 1 ? '' : 's'}` : '— Certificates', tint: CERT_BLUE, name: 'Certificates' },
            { k: 'custom', label: `${starredCountKnown ? starredTerms.size : '—'} Custom List`, tint: CUSTOM_CYAN, name: 'My Custom List' },
          ] as const).map((t) => {
            /**
             * A JUMP, and a readout of where you are — not a filter. The chip
             * lights because the card you are on is of that kind, so stepping
             * ‹ › off the last program onto the first certificate moves the
             * highlight with you. See deckNav.ts for why.
             */
            const target = firstIndexOfKind(deckKinds, t.k);
            const on = chipForKind(deckCards[safeDeckIndex]?.kind) === t.k;
            const none = target < 0;
            return (
              <Pressable
                key={t.k}
                style={[
                  styles.deckNavBtn,
                  // The colour is on the LABEL at all times; the lit state
                  // adds the outline and wash, so the chip says what it is
                  // and, separately, whether you are there.
                  on && { borderColor: t.tint, backgroundColor: withAlpha(t.tint, 0.12) },
                  none && styles.deckNavBtnOff,
                ]}
                onPress={() => setDeckIndex(target)}
                disabled={none}
                accessibilityRole="button"
                accessibilityState={{ selected: on, disabled: none }}
                aria-pressed={on}
                accessibilityLabel={none ? `No ${t.name.toLowerCase()} yet` : `Jump to ${t.name}, ${t.label}`}
              >
                {/* ⚠️ The disabled chip keeps its colour and only loses
                    brightness — the 0.4 on the container does that. Greying
                    the text as well threw the purple away entirely on an
                    account with no programs yet, which is exactly when
                    "Programs is the purple one" most needs saying. */}
                <Text style={[styles.deckNavText, { color: t.tint }]}>{t.label}</Text>
              </Pressable>
            );
          })}
          </View>
          {/* ── THE ONLY WAY THROUGH (owner 2026-09-19) ──────────────────
              With the carousel gone these are not a convenience any more —
              they are how you move between selections, so they are large,
              square and plainly buttons. Disabled at the ends rather than
              wrapping: a list that jumps from last back to first loses any
              sense of where you are in it. The count between them replaces
              the dots the deck used to carry. */}
          {/* ⛔ THE COUNT SITS ABOVE THE ARROWS (owner 2026-09-20). Between
              them it was a third thing in the tap zone, pushing ‹ and › apart
              so the pair no longer read as one control — and on a 13-page deck
              the widening "12/13" kept nudging them. Above, the arrows sit
              together and the count is a label on the pair rather than an
              obstacle between them. */}
          <View style={styles.deckStepCol}>
            {deckCards.length > 1 ? (
              <Text style={styles.deckCount} accessibilityLabel={`${safeDeckIndex + 1} of ${deckCards.length}`}>
                {safeDeckIndex + 1}/{deckCards.length}
              </Text>
            ) : null}
            <View style={styles.deckStepRow}>
          <Pressable
            style={[styles.deckStep, safeDeckIndex <= 0 && styles.deckStepOff]}
            onPress={() => {
              if (hasCredentialCard) markDeckStepped();
              setDeckIndex(stepDeck(safeDeckIndex, -1, deckCards.length));
            }}
            disabled={safeDeckIndex <= 0}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityState={{ disabled: safeDeckIndex <= 0 }}
            accessibilityLabel="Previous"
          >
            <Text style={[styles.deckStepText, safeDeckIndex <= 0 && styles.deckStepTextOff]} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>‹</Text>
          </Pressable>
          <Pressable
            style={[styles.deckStep, safeDeckIndex >= deckCards.length - 1 && styles.deckStepOff]}
            onPress={() => {
              if (hasCredentialCard) markDeckStepped(); // found it — the cue never returns
              setDeckIndex(stepDeck(safeDeckIndex, +1, deckCards.length));
            }}
            disabled={safeDeckIndex >= deckCards.length - 1}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityState={{ disabled: safeDeckIndex >= deckCards.length - 1 }}
            accessibilityLabel="Next"
          >
            {/* FIRST-RUN CUE (owner 2026-09-20), the Explore chip's breathe.
                This `›` is the only way to reach pages 2…13 of the deck, and a
                static green square beside a static green square reads as
                decoration. A gold ring sits just outside the green frame —
                touching it, so the two read as one object — and breathes until
                the pager is stepped ONCE, ever. Nothing on the last page,
                where the button is dead anyway — and nothing until a real
                certificate or program exists to step TO (hasCredentialCard),
                since the only other page before that is the empty ghost. */}
            <AttractRing
              active={attract.deckNext && hasCredentialCard && safeDeckIndex < deckCards.length - 1}
              inset={-2}
              radius={12}
              width={2}
            />
            <Text style={[styles.deckStepText, safeDeckIndex >= deckCards.length - 1 && styles.deckStepTextOff]}>›</Text>
          </Pressable>
            </View>
          </View>
        </View>

        {/* The chips filter the TOPIC list. With a credential centred they
            would appear to work and change nothing, so they are not shown.
            Owner 2026-09-19: they sit UP HERE with the nav row now, outside
            the frame, since every other control that acts on the area moved
            out and leaving these behind read as though they belonged to the
            deck. */}
        {centredBundle || customCentred ? null : (
        <View style={styles.filterRow}>
          {FILTER_CHIPS.map((c) => {
            const on = filters.has(c.key);
            return (
              <Pressable
                key={c.key}
                style={[styles.chip, on && styles.chipOn]}
                onPress={() => toggleFilter(c.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                aria-pressed={on}
                accessibilityLabel={c.label}
              >
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{c.label}</Text>
              </Pressable>
            );
          })}
        </View>
        )}

        {/* ⛔ THE FRAME NAMES WHAT IS INSIDE IT (owner 2026-09-20). One green
            border around every card meant the only thing telling you whether
            you were looking at your topics, a program or a certificate was
            the eyebrow text — while the app already has a colour for each and
            uses it everywhere else. The frame now carries the same accent the
            eyebrow, the thumbnail and the meter already use: green for your
            topics, purple for a program, blue for a certificate. */}
        <View style={[styles.myEnrollArea, { borderColor: frameAccent }]}>
        {/* ── THE SELECTION HEAD (owner 2026-09-19) ────────────────────────
            One thing at a time, full width, with no frame of its own — it is
            the panel's heading, not a card inside it. ALL TOPICS is first,
            then each credential in the order it was added. Whatever is
            selected owns the list below, and the ‹ › above move between
            them — there is no deck to swipe and nothing off to the sides. */}
        <EnrollmentSelection
          card={deckCards[safeDeckIndex] ?? null}
          summary={centredBundle ? requirementSummary(centredBundle) : null}
          onOpenAward={
            centredBundle && centredBundle.kind !== 'subject'
              ? () => {
                  /**
                   * ⛔ SAY WHY IT IS SHUT, AND NAME WHAT IS LEFT
                   * (owner 2026-09-21).
                   *
                   * The button is always live — deliberately, it is the point
                   * of the whole card — so a learner who is not finished
                   * pressed it and landed on the award page with no exam and
                   * no explanation. "Nothing happened" is the worst possible
                   * answer to the most motivated tap on the screen.
                   *
                   * It lists the ACTUAL outstanding requirements rather than
                   * restating the policy, because the learner already knows
                   * there are requirements; what they cannot see from here is
                   * WHICH ones they still owe.
                   */
                  // An UNREAD % is not 0 (toddler 2026-12-01; see pctText): offline,
                  // or before the progress read lands, this listed finished topics
                  // as outstanding. With any row unread, name nothing and go on to
                  // the credential's page, which reads its own progress.
                  const reqRows = requirementRows(centredBundle);
                  const progressRead = reqRows.every((r) => prog.has(r.gs));
                  const outstanding = progressRead ? reqRows.filter((r) => pctFor(r.gs) < 100) : [];
                  if (outstanding.length > 0) {
                    const named = outstanding.slice(0, 6).map((r) => '•  ' + nameFor(r.gs));
                    const rest = outstanding.length - named.length;
                    const list = rest > 0 ? [...named, '•  and ' + rest + ' more'] : named;
                    notify(
                      'Final Exam not open yet',
                      'Every requirement on this card has to reach 100% before the Final Exam opens.' +
                        '\n\nStill outstanding:\n' +
                        list.join('\n') +
                        // Gated on the real server flag (bug pass 2026-09-30),
                        // like AwardProgressScreen and ExamBriefing: while it is
                        // false the paid-month rule is not enforced, so stating
                        // it here was false.
                        (CERTIFICATE_REQUIRES_EXAM
                          ? '\n\nThe certificate itself also needs one complete paid month of membership. You can still take the exam before that month is over.'
                          : ''),
                    );
                    return;
                  }
                  const cat = centredBundle.kind === 'program' ? 'program' : 'specialization';
                  // Callback first — a repeat navigate() to the focused route
                  // is a silent no-op. See onOpenCategory.
                  if (onOpenCategory) onOpenCategory(cat);
                  else navigation.navigate('Awards', { category: cat });
                }
              : undefined
          }
          onRemove={
            centredBundle && bundles.some((b) => b.key === centredBundle.key)
              ? () => confirmRemoveWhole(centredBundle)
              : undefined
          }
          /**
           * ⛔ RESOLVE THROUGH `centredBundle`, NEVER THROUGH `bundles`.
           *
           * The deck deliberately carries DERIVED credentials — the ones you
           * already hold every topic for — and `derivedBundles` is built by
           * EXCLUDING everything in `bundleKeySet`, so `bundles.find(...)` on
           * a derived card is always undefined. These two callbacks did that
           * and were therefore dead on exactly those cards: LOAD ALL TOPICS
           * did nothing while reading "UNLOAD ALL TOPICS" in green (allLoaded
           * is computed from the real topics, so the label was right and the
           * action was missing), and STUDY ALL opened the dashboard having
           * loaded nothing, after announcing that it would.
           *
           * `centredBundle` already falls back to the derived list and is by
           * definition this card — the summary, the requirement list and
           * FINAL EXAM have all been using it correctly. Only these two were
           * missed.
           */
          onToggleLoad={(card) => {
            // MY CUSTOM LIST cannot be unloaded (owner 2026-10-19); its card
            // shows no LOAD / UNLOAD control, and this refuses it too.
            if (card.kind === 'custom') return;
            if (card.kind === 'topics') {
              setActiveMany(enrolled.map((e) => e.gs), !card.allLoaded);
              return;
            }
            if (centredBundle) setBundleLoad(centredBundle, !card.allLoaded);
          }}
          onStudy={(card) => {
            if (card.kind === 'custom') {
              // Studying it puts it on the dashboard (the old bar's study icon
              // only worked once it was ON).
              goStudy(FLAGGED_TOPIC_ID);
              return;
            }
            if (card.kind === 'topics') {
              // The first topic the Dashboard will actually SHOW: active, and
              // not the lab-proxy it never decks (see `resume`). enrolled[0]
              // could be the lab, and a focus the Dashboard cannot find stays
              // armed instead of landing. With nothing active, the first
              // non-lab topic still goes — the Dashboard activates an inactive
              // focus itself, which is what enrolled[0] relied on before.
              const studyable = enrolled.filter((e) => e.gs !== LAB_REQUIREMENT_GS);
              goStudy((studyable.find((e) => e.active) ?? studyable[0])?.gs);
              return;
            }
            // STUDY ALL "loads its N topics and opens your dashboard" (its own
            // label) — it only ever navigated, so an UNLOADED credential opened
            // the dashboard with one topic in the deck (bug pass 2026-09-30).
            if (centredBundle) setBundleLoad(centredBundle, true);
            goStudy(centredBundle?.topics.find((gs) => gs !== LAB_REQUIREMENT_GS));
          }}
        />

        {/* WHAT THE CENTRED CARD REQUIRES. Opens COLLAPSED every time (owner:
            "always default to showing topics below collapsed instead of
            default expanded") — the old screen opened as a wall of expanded
            containers. */}
        {centredBundle ? (
          <>
            {/* ⛔ THE SAME ROWS AS ALL TOPICS, not a second list idiom (owner
                2026-09-19). Every requirement expands and collapses exactly
                like a topic does above, because it IS a topic — rendered by
                renderTopicRow, so the deck toggle, the study icon, the meter
                and the collapse state all behave identically wherever a topic
                appears. Shared topics therefore read the same in every
                credential that requires them.

                PRE-REQUISITES ALWAYS FIRST: they gate every credential, so
                they head the list rather than sitting wherever the credential
                happens to order them. */}
            {(() => {
              /**
               * ONCE ALL THREE CO-REQUISITES ARE DONE THEY COLLAPSE INTO ONE
               * GREEN LINE (owner 2026-09-20).
               *
               * Three finished rows, each carrying a meter, a pill, a study
               * icon and a lock, is three rows of furniture saying the same
               * settled thing. Collapsed, the list gets back to what is still
               * outstanding — which is the only reason to open it.
               *
               * ⚠️ It collapses ONLY when every one is complete. A partial
               * collapse would hide the very rows the learner still has to
               * act on, which is the opposite of the point.
               */
              const rows = requirementRows(centredBundle);
              const coreRows = rows.filter((r) => COREQ_TOPIC_GS.includes(r.gs));
              const allCoreDone =
                coreRows.length === COREQ_TOPIC_GS.length && coreRows.every((r) => pctFor(r.gs) >= 100);
              if (!allCoreDone) return rows.map((e) => renderTopicRow(e, false));
              const rest = rows.filter((r) => !COREQ_TOPIC_GS.includes(r.gs));
              return (
                <>
                  {rest.map((e) => renderTopicRow(e, false))}
                  <View
                    style={[styles.card, styles.cardCore, styles.coreDoneCard]}
                    accessible
                    accessibilityLabel={`Co-requisites complete. All ${COREQ_TOPIC_GS.length} shared requirements are finished.`}
                  >
                    {/* Same green LED check the study dashboard uses for a
                        finished method — one completion mark across the app. */}
                    <Text style={styles.coreDoneCheck} accessibilityElementsHidden importantForAccessibility="no">
                      ✓
                    </Text>
                    <Text style={styles.coreDoneText}>Co-Requisites Complete</Text>
                  </View>
                </>
              );
            })()}
          </>
        ) : null}

        {/* MY CUSTOM LIST selected (owner 2026-10-14): its terms, not topics. */}
        {customCentred ? (
          <View style={styles.customPanel}>
            <Text style={styles.customPanelText}>
              {starredUnreadable ? (
                // Unreadable is not empty (toddler 2026-12-01; SEE & EDIT below
                // already says so) — the quiz's own sentence for it.
                'My Custom List couldn’t be read on this device just now. Nothing has been removed — try again in a moment.'
              ) : !starredRead ? (
                // Loading is not empty either (toddler 2 2026-12-02).
                'Loading My Custom List…'
              ) : starredTerms.size === 0 ? (
                // The custom list's own 3-card icon, not a ★ (owner 2026-10-16).
                <>
                  No terms yet. Tap <DeckIcon color={colors.customList} size={15} /> on any glossary term or flashcard to
                  add it here.
                </>
              ) : `${starredTerms.size} term${starredTerms.size === 1 ? '' : 's'} in My Custom List. It is always on your Study Dashboard: open Study and turn the topic dial to it.`}
            </Text>
            <Pressable
              style={styles.customPanelBtn}
              onPress={openCustomList}
              accessibilityRole="button"
              accessibilityLabel="See and edit my custom list"
            >
              <Text style={styles.customPanelBtnText}>SEE &amp; EDIT TERMS ›</Text>
            </Pressable>
          </View>
        ) : null}

        {centredBundle || customCentred ? null : displayed.length === 0 && displayedBundles.length === 0 ? (
          <Text style={styles.empty}>
            {enrolled.length === 0 && bundles.length === 0
              ? enrollRead === 'unreadable'
                ? 'Your enrolled topics could not be read from this device just now — they are not lost, and nothing is written over them. Leave this screen and come back to try again.'
                : enrollRead === 'loading'
                  ? 'Loading your topics…'
                  : 'No topics yet — open BROWSE & ADD below to enroll in your first one.'
              : 'Nothing matches those filters.'}
          </Text>
        ) : (
          // ⚠️ NOT `.map(renderTopicRow)` — map passes the INDEX as the second
          // argument, which would land in `reorderable`: row 0 falsy, every
          // other row truthy. tsc caught it; the arrow keeps it explicit.
          labFirst(displayed).map((e) => renderTopicRow(e))
        )}

        {/* MY RECORD — the completion folder, pinned to the bottom of the My
            Enrollment area. Appears once the first item is completed (user
            request 2026-07-23). Completed items are color-coded by kind. */}
        {recordItems.length > 0 ? (
          <View style={styles.recordFolder}>
            <Pressable
              style={styles.recordHead}
              onPress={() => setRecordOpen((v) => !v)}
              accessibilityRole="button"
              accessibilityState={{ expanded: recordOpen }}
              aria-expanded={recordOpen}
              accessibilityLabel={`My Record — ${recordItems.length} completed`}
            >
              <Text style={styles.recordTri}>{recordOpen ? '▾' : '▸'}</Text>
              <Text style={styles.recordFolderIcon}>🗂</Text>
              <Text style={styles.recordTitle}>MY RECORD</Text>
              <View style={{ flex: 1 }} />
              <Text style={styles.recordCount}>{recordItems.length}</Text>
            </Pressable>
            {recordOpen ? (
              <View style={styles.recordBody}>
                {recordItems.map((it) => {
                  const c =
                    it.kind === 'cert' ? BLUE : it.kind === 'program' ? PURPLE : it.kind === 'subject' ? colors.amber : '#ffffff';
                  const label =
                    it.kind === 'cert' ? 'CERT' : it.kind === 'program' ? 'PROGRAM' : it.kind === 'subject' ? 'SUBJECT' : 'TOPIC';
                  return (
                    <View key={it.id} style={styles.recordRow}>
                      <Text style={[styles.recordKind, { color: c, borderColor: c }]}>{label}</Text>
                      <Text style={styles.recordRowText} numberOfLines={1}>
                        {it.name}
                      </Text>
                      <Text style={styles.recordCheck}>✓</Text>
                    </View>
                  );
                })}
              </View>
            ) : null}
          </View>
        ) : null}

        </View>
        </View>

        {/* BROWSE & ADD header + tabs. Certificates/Programs can be added whole
            (ADD ALL → a bundle) or expanded to add topics. */}
        {/* ── BROWSE & ADD, FRAMED (owner 2026-09-19) ───────────────────────
            A white frame, peer to the green MY ENROLLMENT one above: those
            are the screen's two halves — what you are studying, and what you
            could add.

            ⛔ THE BOTTOM ACTION ROW STAYS OUTSIDE IT. ✕ / TOP / EXPAND ALL /
            COLLAPSE ALL act on the WHOLE screen — the enrollment list as much
            as this section — so boxing them in here would say they belonged
            to browsing, which they do not.

            onLayout moved off browseHeader onto the frame, so the jump lands
            on the frame rather than just inside it. */}
        <View style={styles.browseFrame} onLayout={(e) => (browseY.current = e.nativeEvent.layout.y)}>
        <View style={styles.browseHeader}>
          {/* White collapse triangle — hides the LIST while keeping the title +
              filter tabs (user request 2026-07-23). */}
          <Pressable
            style={styles.browseTitleRow}
            onPress={() => setBrowseOpen((v) => !v)}
            accessibilityRole="button"
            accessibilityState={{ expanded: browseOpen }}
            aria-expanded={browseOpen}
            accessibilityLabel="Collapse or expand the browse list"
          >
            <Text style={styles.browseTri}>{browseOpen ? '▾' : '▸'}</Text>
            <Text style={styles.sectionHead}>BROWSE & ADD</Text>
          </Pressable>
          {renderBrowseTabs()}
        </View>

        {/* Browse list — hidden when collapsed. Triad (audit 2026-09-13):
            loading / error+RETRY / genuinely-empty render distinctly — offline
            must never be a silent blank tab (CurriculumScreen M15, ported). */}
        {browseOpen && browseState === 'loading' ? (
          <View style={styles.browseStatus}>
            <ActivityIndicator color={colors.amber} />
            <Text style={styles.browseStatusText}>Loading the catalog…</Text>
          </View>
        ) : null}
        {browseOpen && browseState === 'error' ? (
          <View style={styles.browseStatus}>
            <Text style={styles.browseStatusText}>Couldn’t load this right now. Nothing you’ve earned is affected — check your connection and retry, and email info@proaudiotrainingacademy.com if it keeps failing.</Text>
            <Pressable
              style={styles.browseRetry}
              onPress={() => void loadBrowse()}
              accessibilityRole="button"
              accessibilityLabel="Retry loading the catalog"
            >
              <Text style={styles.browseRetryText}>RETRY</Text>
            </Pressable>
          </View>
        ) : null}
        {browseOpen && browseState === 'ready' ? (
        <View>
          {browseTab === 'cert'
            ? SPECIALIZED_CERTIFICATES.length === 0
              ? <Text style={styles.browseEmptyText}>No certificates are published yet.</Text>
              : SPECIALIZED_CERTIFICATES.map((c) => {
                const key = `cert:${c.name}`;
                // Marked (REMOVE ALL) when the whole award is in the list — either
                // a stored bundle OR every topic already enrolled — so the entire
                // award can be deleted from here (user request 2026-07-23).
                const added =
                  bundleKeySet.has(key) ||
                  (c.specializationTopics.length > 0 && c.specializationTopics.every((gs) => enrolledGs.has(gs)));
                const open = openItem === key;
                return (
                  <View key={c.name} style={styles.subjectCard}>
                    <View style={styles.browseItemHead}>
                      <Pressable style={styles.browseItemName} onPress={() => setOpenItem(open ? null : key)} accessibilityRole="button" accessibilityLabel={c.name}>
                        <Text style={styles.subjectChevron}>{open ? '▾' : '▸'}</Text>
                        <Text style={[styles.subjectName, { color: BLUE }]} numberOfLines={1}>
                          {c.name}
                        </Text>
                      </Pressable>
                      <Pressable style={[styles.addAllBtn, added && styles.removeAllBtn]} onPress={() => bulkOnce(() => (added ? removeWhole('cert', c.name, c.specializationTopics) : addWholeCert(c.name, c.specializationTopics, c.slug)))} accessibilityRole="button" accessibilityLabel={added ? `Remove all ${c.name}` : `Add whole ${c.name}`}>
                        <Text style={[styles.addAllText, added && styles.removeAllText]}>{added ? 'REMOVE ALL' : addAllLabel}</Text>
                      </Pressable>
                    </View>
                    {open ? c.specializationTopics.map((gs) => topicAddRow(gs)) : null}
                  </View>
                );
              })
            : browseTab === 'program'
              ? PROGRAM_PATHS.length === 0
                ? <Text style={styles.browseEmptyText}>No programs are published yet.</Text>
                : PROGRAM_PATHS.map((p) => {
                  const key = `program:${p.name}`;
                  const added =
                    bundleKeySet.has(key) ||
                    (p.requiredTopics.length > 0 && p.requiredTopics.every((gs) => enrolledGs.has(gs)));
                  const open = openItem === key;
                  return (
                    <View key={p.name} style={styles.subjectCard}>
                      <View style={styles.browseItemHead}>
                        <Pressable style={styles.browseItemName} onPress={() => setOpenItem(open ? null : key)} accessibilityRole="button" accessibilityLabel={p.name}>
                          <Text style={styles.subjectChevron}>{open ? '▾' : '▸'}</Text>
                          <Text style={[styles.subjectName, { color: PURPLE }]} numberOfLines={1}>
                            {p.name}
                          </Text>
                        </Pressable>
                        <Pressable style={[styles.addAllBtn, added && styles.removeAllBtn]} onPress={() => bulkOnce(() => (added ? removeWhole('program', p.name, p.requiredTopics) : addWholeProgram(p.name, p.requiredTopics, p.slug)))} accessibilityRole="button" accessibilityLabel={added ? `Remove all ${p.name}` : `Add whole ${p.name}`}>
                          <Text style={[styles.addAllText, added && styles.removeAllText]}>{added ? 'REMOVE ALL' : addAllLabel}</Text>
                        </Pressable>
                      </View>
                      {open ? p.requiredTopics.map((gs) => topicAddRow(gs)) : null}
                    </View>
                  );
                })
              : browseTab === 'topic'
                ? <View style={styles.subjectCard}>{allTopicsAZ.map((t) => topicAddRow(t.gs, t.name))}</View>
                : browseTab === 'field'
                ? v3Fields.map((f) => {
                    const open = openField === f.order;
                    const fieldGs = f.topics.map((t) => t.gs);
                    const addable = fieldGs.filter((gs) => !isFreeEnrollGs(gs));
                    const added = addable.length > 0 && addable.every((gs) => enrolledGs.has(gs));
                    return (
                      <View key={f.order} style={styles.subjectCard}>
                        <View style={styles.browseItemHead}>
                          <Pressable style={styles.browseItemName} onPress={() => setOpenField((prev) => (prev === f.order ? null : f.order))} accessibilityRole="button" accessibilityState={{ expanded: open }} aria-expanded={open} accessibilityLabel={f.name}>
                            <Text style={styles.subjectChevron}>{open ? '▾' : '▸'}</Text>
                            <Text style={[styles.subjectName, { color: colors.green }]} numberOfLines={2}>{f.name}</Text>
                          </Pressable>
                          <Pressable style={[styles.addAllBtn, added && styles.removeAllBtn]} onPress={() => bulkOnce(() => (added ? removeWholeField(fieldGs) : addWholeField(fieldGs)))} accessibilityRole="button" accessibilityLabel={added ? `Remove all topics in ${f.name}` : `Add all topics in ${f.name}`}>
                            <Text style={[styles.addAllText, added && styles.removeAllText]}>{added ? 'REMOVE ALL' : addAllLabel}</Text>
                          </Pressable>
                        </View>
                        {open ? f.topics.map((t) => topicAddRow(t.gs, t.name)) : null}
                      </View>
                    );
                  })
                : v3Subjects.map((s, i) => {
                    const open = openSubject === s.order;
                    // Whole-subject add (user request 2026-07-22) — amber ADD ALL
                    // mirroring certs/programs; creates one subject bundle.
                    const key = `subject:${s.name}`;
                    const added = bundleKeySet.has(key);
                    const subjectGs = s.topics.map((t) => t.gs);
                    // Field header shown once per field group (owner 2026-08-06:
                    // browse is organized FIELD → SUBJECT → TOPIC).
                    const showField = i === 0 || v3Subjects[i - 1].field !== s.field;
                    return (
                      <View key={s.order} style={styles.subjectCard}>
                        {showField ? (
                          <Text style={[styles.subjectName, { color: colors.textSub, fontSize: 12, letterSpacing: 1, marginBottom: 4 }]} numberOfLines={1}>
                            {s.field.toUpperCase()}
                          </Text>
                        ) : null}
                        <View style={styles.browseItemHead}>
                          <Pressable style={styles.browseItemName} onPress={() => setOpenSubject((prev) => (prev === s.order ? null : s.order))} accessibilityRole="button" accessibilityState={{ expanded: open }} aria-expanded={open} accessibilityLabel={s.name}>
                            <Text style={styles.subjectChevron}>{open ? '▾' : '▸'}</Text>
                            <Text style={[styles.subjectName, { color: colors.amber }]} numberOfLines={1}>
                              {s.name}
                            </Text>
                          </Pressable>
                          <Pressable style={[styles.addAllBtn, added && styles.removeAllBtn]} onPress={() => bulkOnce(() => (added ? removeWhole('subject', s.name, subjectGs) : addWholeSubject(s.name, subjectGs)))} accessibilityRole="button" accessibilityLabel={added ? `Remove all ${s.name}` : `Add all topics in ${s.name}`}>
                            <Text style={[styles.addAllText, added && styles.removeAllText]}>{added ? 'REMOVE ALL' : addAllLabel}</Text>
                          </Pressable>
                        </View>
                        {open ? s.topics.map((t) => topicAddRow(t.gs, t.name)) : null}
                      </View>
                    );
                  })}
        </View>
        ) : null}
        </View>

        {/* Bottom actions: return to top + global expand/collapse of every
            enrollment-list container (user request 2026-07-24). */}
        <View style={styles.bottomActions}>
          {/* Bottom-left: a fixed SQUARE red ✕. Tapping it opens the clear-list
              confirm popup (with a press-hold to confirm) — it never grows or
              reflows the row (owner 2026-08-01). */}
          <Pressable hitSlop={6}
            style={styles.clearSquareBtn}
            onPress={() => setClearConfirmOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Clear enrollment list"
          >
            <Text style={styles.clearSquareText}>✕</Text>
          </Pressable>
          <Pressable
            style={styles.bottomBtn}
            onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
            accessibilityRole="button"
            accessibilityLabel="Return to top"
          >
            <Text style={styles.returnTopText}>↑ TOP</Text>
          </Pressable>
          <Pressable
            style={styles.bottomBtn}
            onPress={() => setCollapsed(new Set())}
            accessibilityRole="button"
            accessibilityLabel="Expand all cards"
          >
            <Text style={styles.returnTopText}>▾ EXPAND ALL</Text>
          </Pressable>
          <Pressable
            style={styles.bottomBtn}
            onPress={() =>
              setCollapsed(new Set([...enrolled.map((e) => `t:${e.gs}`), ...bundles.map((b) => b.key)]))
            }
            accessibilityRole="button"
            accessibilityLabel="Collapse all cards"
          >
            <Text style={styles.returnTopText}>▸ COLLAPSE ALL</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Pinned BROWSE & ADD tab bar — an absolute overlay OUTSIDE the ScrollView
          (so its buttons stay tappable, unlike a sticky header). Appears once the
          browse section scrolls to the top (user request 2026-07-22). */}
      {pinned ? (
        <View style={styles.pinnedBar}>
          <Text style={styles.pinnedLabel}>BROWSE & ADD</Text>
          {renderBrowseTabs()}
        </View>
      ) : null}

      <PrePaywallPrompt
        visible={payPrompt}
        onClose={() => setPayPrompt(false)}
        title="Create Your Learning Path"
        lines={[
          'Custom enrollment lets you organize exactly what you want to study and track your progress across the academy.',
          'This feature is included with an active membership.',
        ]}
        primaryLabel="EXPLORE MEMBERSHIP?"
        onPrimary={() => {
          // The Paywall is a modal presentation, and iOS refuses one while
          // this prompt's own Modal is still fading out — EXPLORE MEMBERSHIP
          // did nothing (bug pass 3 2026-09-30; GlossaryScreen's hand-off).
          // One hand-off at a time: a double tap must not queue two Paywalls.
          setPayPrompt(false);
          payHandoff(() => navigation.navigate('Paywall'));
        }}
        dismissLabel="RETURN"
      />

      {/* Home screen full (20-card cap) — brief warning. */}
      <PrePaywallPrompt
        visible={homeFull}
        onClose={() => setHomeFull(false)}
        title="Home screen is full"
        lines={[`You can place up to ${HOME_MAX} topics on your Home screen.`, 'Remove one first to add another.']}
      />

      {/* Clear-list confirm popup — press-and-HOLD the red bar to confirm the
          reset; the ✕ square opens it (owner 2026-08-01). */}
      <Modal accessibilityViewIsModal
        visible={clearConfirmOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setClearConfirmOpen(false)}
      >
        <View style={styles.clearBackdrop}>
          <Pressable accessibilityRole="button" style={StyleSheet.absoluteFill} onPress={() => setClearConfirmOpen(false)} accessibilityLabel="Dismiss" />
          <View style={styles.clearCard}>
            <Text style={styles.clearTitle}>Clear enrollment list?</Text>
            <Text style={styles.clearBody}>
              This resets your enrollment list to the starting list every new account gets. Your progress is kept — add any
              topic back from the Browse &amp; Add lists below.
            </Text>
            <HoldToActivate
              label="HOLD TO CLEAR LIST"
              holdingLabel="CLEARING"
              tint="#e0342f"
              onComplete={() => {
                setClearConfirmOpen(false);
                resetEnrollment();
                // The new-user default holds no certificates or programs
                // either. resetEnrollment clears topics only, so every
                // credential stayed in the deck — now listing its requirements
                // as un-enrolled rows, still REMOVE ALL in Browse, and still
                // pinning the co-requisites to Home (bug pass 3 2026-09-30).
                getBundles().forEach((b) => removeBundleEntry(b.key));
              }}
            />
            <Pressable style={styles.clearCancel} onPress={() => setClearConfirmOpen(false)} accessibilityRole="button" accessibilityLabel="Cancel">
              <Text style={styles.clearCancelText}>CANCEL</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Home screen customizer (paid). */}
      <HomeSetupSheet visible={homeSetupOpen} onClose={() => setHomeSetupOpen(false)} paid={paid} />

      {/* Custom-list terms popup — SEE & EDIT (user request 2026-07-24). Mirrors
          the flashcards held-filter list; TermSelectIcons edit membership inline. */}
      <Modal accessibilityViewIsModal visible={customListOpen} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setCustomListOpen(false)}>
        <View style={styles.clBackdrop}>
          <Pressable
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            onPress={() => setCustomListOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Dismiss"
          />
          <View style={styles.clCard}>
            {/* No count while the read has failed — we do not know it. */}
            <Text style={styles.clTitle}>
              MY CUSTOM LIST{customListRows ? ` · ${customListRows.length}` : ''}
            </Text>
            <ScrollView style={{ flexGrow: 0 }} showsVerticalScrollIndicator>
              {customListFailed ? (
                <Text style={styles.clEmpty}>
                  Couldn’t load My Custom List. Your saved terms are safe. Close this and open it
                  again.
                </Text>
              ) : customListRows == null ? (
                <Text style={styles.clEmpty}>Loading…</Text>
              ) : customListRows.length > 0 ? (
                customListRows.map((r) => (
                  <View key={r.id} style={styles.clRow}>
                    <Text style={styles.clItem} numberOfLines={1}>
                      {r.term}
                    </Text>
                    {/* Enrollments can't bookmark terms — show ONLY the custom-list
                        icon (no bookmark, no ✓/✗) (user request 2026-07-25). */}
                    <TermSelectIcons id={r.id} bookmarkCtx="glossary" hideBookmark hideKnown />
                  </View>
                ))
              ) : (
                <Text style={styles.clEmpty}>
                  {/* “Add to My Custom List” is only the icon’s screen-reader label (D13). */}
                  No terms yet. Tap <DeckIcon color={colors.customList} size={15} /> beside a term in the Glossary, or on a
                  flashcard while you study any of your other topics, to build this list.
                </Text>
              )}
            </ScrollView>
            <Pressable style={styles.clClose} onPress={() => setCustomListOpen(false)} accessibilityRole="button" accessibilityLabel="Close">
              <Text style={styles.clCloseText}>CLOSE</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/*
        LAB REQUIREMENTS — the fundamentals every credential needs, plus the
        member labs this one specifically needs.

        The member list is the UNION across every credential the learner is
        enrolled in — one lab, listed once, however many of their credentials
        want it. That is the owner's rule made literal: complete it once and
        it counts for all of them.
      */}
      <LabRequirementsSheet
        visible={labReqOpen}
        credentialName={labReqFor}
        {...requirementsForCredential(labReqExtra)}
        onOpenLab={(row: LabRequirementRow) => {
          setLabReqOpen(false);
          if (row.route) navigation.navigate(row.route as never, row.params as never);
        }}
        onOpenLabsMenu={() => {
          setLabReqOpen(false);
          navigation.navigate('AudioLearning');
        }}
        onClose={() => setLabReqOpen(false)}
      />
    </View>
  );
});

/** How far the three co-requisite rows indent, and therefore how wide the
 *  gutter their lock sits in is. One constant so the two can never disagree. */
const CORE_INDENT = 26;

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingTop: 4, gap: 8, ...readingColumn },
  // Top block above the sticky BROWSE & ADD header — keeps the inter-card rhythm
  // the ScrollView's own gap used to provide (user request 2026-07-22).
  topBlock: { gap: 8 },
  // Green frame around the whole My Enrollment area — title → last container
  // (user request 2026-07-22).
  // borderWidth 1.5 → 2.5 (owner 2026-09-13: 1pt thicker).
  // The border colour is set per-render from the centred card's accent — see
  // the note at the <View>. The green here is the ALL TOPICS default.
  myEnrollArea: { gap: 8, borderWidth: 2.5, borderColor: 'rgba(55,224,95,.55)', borderRadius: 12, padding: 10 },
  // MY RECORD folder — white nested container of completed items (user request 2026-07-23).
  recordFolder: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,.5)', borderRadius: 10, backgroundColor: '#131313', overflow: 'hidden', marginTop: 2 },
  recordHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, paddingHorizontal: 12 },
  recordTri: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, color: colors.textSecondary },
  recordFolderIcon: { fontSize: 15 },
  recordTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.4, color: colors.textPrimary },
  recordCount: { fontFamily: fonts.mono, fontSize: 12.5, color: colors.textSub },
  recordBody: { borderTopWidth: 1, borderTopColor: '#242424' },
  recordRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingHorizontal: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#1e1e1e' },
  recordKind: { fontFamily: fonts.oswaldSemiBold, fontSize: 9, letterSpacing: 0.6, borderWidth: 1, borderRadius: 4, paddingVertical: 1.5, paddingHorizontal: 5, overflow: 'hidden' },
  recordRowText: { flex: 1, fontFamily: fonts.barlowMedium, fontSize: 14, color: colors.textSecondary },
  recordCheck: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, color: '#37e05f' },
  // BROWSE & ADD header (scrolls normally — no longer a sticky header, whose
  // touch handling was eating tab taps; user report 2026-07-22).
  /* Peer to myEnrollArea above — same weight and radius, white instead of
     green, so the two sections read as a pair rather than as a framed one
     and a loose one. */
  browseFrame: { marginTop: 10, borderWidth: 2.5, borderColor: 'rgba(255,255,255,.5)', borderRadius: 12, padding: 10, gap: 8 },
  browseHeader: { paddingTop: 4, paddingBottom: 6 },
  // BROWSE & ADD collapse row — white triangle + title (user request 2026-07-23).
  browseTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  browseTri: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, color: '#ffffff' },
  // BROWSE & ADD triad states (audit 2026-09-13) — mirrors CurriculumScreen's
  // treeStatus/treeRetry idiom so the two curriculum surfaces read the same.
  browseStatus: { alignItems: 'center', gap: 12, paddingVertical: 28, paddingHorizontal: 16 },
  browseStatusText: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 21, color: colors.textSub, textAlign: 'center' },
  browseRetry: { borderWidth: 1, borderColor: colors.steelBorder, borderRadius: 9, paddingVertical: 10, paddingHorizontal: 28, backgroundColor: '#141414' },
  browseRetryText: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1, color: colors.textSecondary },
  browseEmptyText: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 21, color: colors.textSub, textAlign: 'center', paddingVertical: 20 },
  // Pinned tab bar — absolute overlay at the very top, above the ScrollView.
  pinnedBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.screenBg,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#242424',
    zIndex: 50,
    elevation: 12,
  },
  pinnedLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.6, color: GREEN, marginBottom: 4 },
  // Bottom action row: return-to-top + expand/collapse all.
  bottomActions: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  bottomBtn: {
    borderWidth: 1,
    borderColor: '#3a3a3a',
    backgroundColor: '#161616',
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  // Fixed SQUARE red ✕ that opens the clear-list confirm popup (owner 2026-08-01)
  // — a constant size, so it never grows or wraps the bottom action row.
  clearSquareBtn: {
    width: 38,
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0342f',
    backgroundColor: '#1a0f0e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearSquareText: { fontFamily: fonts.oswaldSemiBold, fontSize: 17, lineHeight: 20, color: '#e0342f' },
  clearBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  clearCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#3a2020',
    backgroundColor: '#151517',
    padding: 18,
    gap: 12,
  },
  clearTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 17, letterSpacing: 0.4, color: colors.textPrimary },
  clearBody: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  clearCancel: { alignSelf: 'center', paddingVertical: 8, paddingHorizontal: 16 },
  clearCancelText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: colors.textSub },
  returnTopBtn: {
    alignSelf: 'center',
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#3a3a3a',
    backgroundColor: '#161616',
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 18,
  },
  returnTopText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 0.6, color: colors.textSecondary },

  // Slim Continue banner (notification height).
  // flexShrink 1 so the meter beside it keeps its full width and the NAME
  // ellipsizes instead — RN defaults flexShrink to 0.
  continueText: { flex: 1, flexShrink: 1 },
  continueBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    // WHITE container border (owner 2026-07-31); the eyebrow stays amber, the
    // name white, and the Study icon blue — only the border colour changes.
    borderColor: 'rgba(255,255,255,.85)',
    backgroundColor: '#1c1708',
    borderRadius: 10,
    paddingVertical: 4,
    paddingHorizontal: 12,
  },
  /* ── BOTH BARS RUN THINNER (owner 2026-09-20) ──────────────────────────
     "they are pushing my enrollments container down the screen." These two
     are signposts, not content: one resumes where you were, the other opens
     a list. Trimmed ~30% of their height — padding 9 → 4, name 16 → 13,
     eyebrow 10.5 → 9.5, and the 1px nudge under the eyebrow removed.
     ⛔ Keep the CONTINUE and CUSTOM values identical. They sit one above the
     other and read as a pair; a 1px difference between them is visible. */
  continueEyebrow: { fontFamily: fonts.oswaldSemiBold, fontSize: 9.5, letterSpacing: 1.4, color: colors.amber },
  continueName: { fontFamily: fonts.oswaldMedium, fontSize: 13, color: colors.textPrimary },
  continueCta: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 0.6, color: colors.amber },

  // "My Custom List" bar — blue-framed sibling of the continue banner.
  customBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(127,191,255,.55)',
    backgroundColor: '#0d1626',
    borderRadius: 10,
    paddingVertical: 4,
    paddingHorizontal: 12,
  },
  customIcon: { width: 40, alignItems: 'center', justifyContent: 'center' },
  customEyebrow: { fontFamily: fonts.oswaldSemiBold, fontSize: 9.5, letterSpacing: 1.4, color: BLUE },
  customName: { fontFamily: fonts.oswaldMedium, fontSize: 13, color: colors.textPrimary },
  customSeeEdit: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.6, color: BLUE },
  // MY CUSTOM LIST selected inside MY ENROLLMENT (owner 2026-10-14).
  customPanel: { gap: 10, paddingVertical: 4 },
  customPanelText: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  customPanelBtn: { alignSelf: 'flex-start', borderWidth: 1, borderColor: CUSTOM_CYAN, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 14 },
  customPanelBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 0.8, color: CUSTOM_CYAN },
  // OFF state: gray border + dimmed (de-blued) background.
  customBarOff: { borderColor: 'rgba(255,255,255,.18)', backgroundColor: '#141619' },
  // SEE & EDIT term-list popup.
  clBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  clCard: { width: '100%', maxWidth: 460, maxHeight: '80%', backgroundColor: '#141414', borderRadius: 12, borderWidth: 1, borderColor: '#2a2a2a', padding: 14, gap: 8 },
  // The custom list's teal (owner 2026-10-15) — was the certificate blue.
  clTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.2, color: CUSTOM_CYAN, marginBottom: 2 },
  clRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#1e1e1e' },
  clItem: { flex: 1, fontFamily: fonts.barlowRegular, fontSize: 15, color: CUSTOM_CYAN },
  clEmpty: { fontFamily: fonts.barlowItalic, fontSize: 14, color: colors.textSub, paddingVertical: 10 },
  clClose: { marginTop: 8, alignItems: 'center', paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#3a3a3a' },
  clCloseText: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.4, color: colors.textSubAlt },

  sectionHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.6, color: GREEN, marginTop: 4 },

  /* paddingHorizontal 12 puts this row's left edge at 28 — the same edge as
     the container's content below (scroll 16 + border 2.5 + padding 10).
     marginTop 14 opens 22 above the group against 8 within it, so the four
     rows read as one block instead of three floating bands. */
  // marginTop 14 → 2 (owner 2026-10-15: the dark band under the title).
  listHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2, paddingHorizontal: 12 },
  listCountRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 1 },
  listCount: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 0.6, color: colors.textSecondary },
  // HOME SETUP — amber (user request 2026-07-23).
  homeSetupBtn: { borderWidth: 1, borderColor: 'rgba(255,198,77,.6)', borderRadius: 8, paddingHorizontal: 10, minHeight: 44, justifyContent: 'center' },
  homeSetupText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.6, color: colors.amber },
  // BROWSE & ADD jump button — green (user request 2026-07-22).
  jumpBtn: { paddingHorizontal: 8, minHeight: 44, justifyContent: 'center' },
  jumpText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.6, color: colors.textSub },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 12 },
  /* Deck navigation — frameless, above the green container it drives. */
  deckNav: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12 },
  deckChips: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  deckNavBtn: { borderWidth: 1, borderColor: colors.hairline, borderRadius: 9, backgroundColor: '#131313', paddingVertical: 6, paddingHorizontal: 11, minHeight: 36, justifyContent: 'center' },
  deckNavText: { fontFamily: fonts.oswaldMedium, fontSize: 12.5, color: colors.textSub },
  /* Nothing of that kind enrolled yet — the chip has nowhere to jump, so it
     reads as unavailable rather than looking live and moving nothing. Opacity
     only: it dims, it does not lose its kind's colour. */
  deckNavBtnOff: { opacity: 0.4 },
  deckStep: {
    width: 54,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(55,224,95,.55)',
    backgroundColor: 'rgba(55,224,95,.09)',
    borderRadius: 10,
  },
  deckStepOff: { borderColor: colors.hairline, backgroundColor: 'transparent', opacity: 0.45 },
  deckStepText: { fontFamily: fonts.oswaldSemiBold, fontSize: 27, color: GREEN, lineHeight: 31, marginTop: -3 },
  deckStepTextOff: { color: colors.textSub },
  /* Count above, arrows together beneath it — see the note at the markup. */
  deckStepCol: { alignItems: 'center', gap: 3 },
  deckStepRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  // GREEN, matching the ‹ › beneath it (owner 2026-09-20): it is a label ON
  // that control, so it should belong to it rather than read as stray text.
  deckCount: { fontFamily: fonts.mono, fontSize: 12.5, color: GREEN, minWidth: 36, textAlign: 'center' },
  chip: { borderWidth: 1, borderColor: '#333', borderRadius: 14, paddingVertical: 4, paddingHorizontal: 11, backgroundColor: '#161616' },
  chipOn: { borderColor: colors.amber, backgroundColor: 'rgba(255,198,77,.12)' },
  chipText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.6, color: colors.textSub },
  chipTextOn: { color: colors.amber },
  empty: { fontFamily: fonts.barlowItalic, fontSize: 13.5, color: colors.textSub },

  // Collapse control + collapsed (thin title + %) row (user request 2026-07-22).
  collapseBtn: { paddingRight: 2, paddingVertical: 2 },
  /* The lock in the co-requisite gutter. Absolute inside the row wrapper, so
     it sits in the indent WITHOUT taking part in the card's own row layout —
     which is what kept the title, meter and pill on the same grid as every
     other topic. */
  coreLock: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: CORE_INDENT,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: 13,
    lineHeight: 44,
    opacity: 0.75,
  },
  /* The collapsed "all three done" line. Keeps cardCore's indent and lighter
     fill so it still reads as the co-requisite band, just settled. */
  coreDoneCard: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderColor: 'rgba(63,224,106,.45)' },
  coreDoneCheck: {
    fontFamily: fonts.barlowCondensedSemiBold,
    fontSize: 22,
    lineHeight: 22,
    color: '#3fe06a',
    textShadowColor: 'rgba(63,224,106,0.75)',
    textShadowRadius: 10,
  },
  coreDoneText: { flex: 1, fontFamily: fonts.oswaldMedium, fontSize: 14.5, color: '#3fe06a' },
  collapseTri: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, color: colors.textSub },
  collapsedCard: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 11 },
  collapsedTitle: { flex: 1, fontFamily: fonts.oswaldMedium, fontSize: 14.5, color: colors.textPrimary },
  // The two free enrollment topics say so under their title (owner 2026-11-22).
  freeIncluded: { fontFamily: fonts.barlowMedium, fontSize: 12, letterSpacing: 0, color: colors.green },
  freeIncludedCard: { marginTop: 2, marginLeft: 26 },
  /* The required LAB — blue frame so it reads as a different kind of thing
     from the study topics it sits above. Meter only: see renderTopicRow. */
  labCard: { borderColor: 'rgba(47,155,255,.7)', gap: 7 },
  labTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  labTag: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 9.5,
    letterSpacing: 1.1,
    color: colors.blue,
    borderWidth: 1,
    borderColor: colors.blue,
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    overflow: 'hidden',
  },
  labHint: { fontFamily: fonts.barlowRegular, fontSize: 11.5, lineHeight: 15, color: colors.textSub },
  /* Matches loadPill's box so the LAB row lines up with the topic rows, but
     solid blue and with no dim/off variant — see the note at the call site. */
  openLabsBtn: {
    borderWidth: 1,
    borderColor: BLUE,
    backgroundColor: 'rgba(127,191,255,0.18)',
    borderRadius: 7,
    paddingVertical: 5,
    paddingHorizontal: 9,
  },
  openLabsText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.6, color: BLUE },
  // Enrollment TOPIC cards — WHITE border (border key: cert=blue · program=purple
  // · topic=white · subject=amber) — user request 2026-07-23.
  card: { borderWidth: 1, borderColor: 'rgba(255,255,255,.5)', borderRadius: 11, backgroundColor: '#161616', paddingVertical: 9, paddingHorizontal: 11, gap: 4 },
  cardInactive: { backgroundColor: '#111', borderColor: 'rgba(255,255,255,.18)' },
  /* Required co-requisites. The fill was green (2026-07-23); the owner asked
     for a light gray on 2026-09-19, with a very subtle breathing wash over it
     — see RowTint. Border stays WHITE from `card`, as it always has. */
  /* Fill lightened one more step (owner 2026-09-20): #161616 card → #1b1b1d →
     #212124. Still clearly darker than the LOADED pills, still a gray rather
     than a tint, so the subtle RowTint wash over it stays visible.
     `marginLeft` opens the gutter the lock lives in — the indent IS what
     separates a requirement from a topic you chose, before any icon is read. */
  cardCore: { backgroundColor: '#212124', marginLeft: CORE_INDENT },
  // A guest's rows carry no lock, so no lock gutter: flush with the free topic (owner 2026-10-14).
  cardCoreFlush: { marginLeft: 0 },
  // The 4th requisite Foundations LAB container (owner 2026-07-30): green like a
  // core, a hair brighter border to read as a link, no 3-card deck icon.
  // Lifted (held) card during reorder — pops out with a shadow (user request 2026-07-23).
  cardLifted: {
    borderColor: 'rgba(255,255,255,.95)',
    backgroundColor: '#20201c',
    zIndex: 30,
    elevation: 16,
    shadowColor: '#000',
    shadowOpacity: 0.6,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
  },
  // "Required" label inside a core card — green.
  requiredTag: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.6, color: GREEN },
  // flexShrink so on a narrow phone (~360 dp) the caption ellipsizes instead
  // of pushing the LOADED/UNLOADED pill + STUDY icon past the card edge — the
  // pill is ~30 px wider than the 42 px deck icon it replaced (2026-09-13).
  lockCaption: { flexShrink: 0, fontFamily: fonts.oswaldSemiBold, fontSize: 9, letterSpacing: 0.2, color: GREEN },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardName: { flex: 1, fontFamily: fonts.oswaldMedium, fontSize: 16, letterSpacing: 0.2, color: colors.textPrimary },
  /* The Required / 🔒 badge on the title row. flexShrink 0 — the NAME yields
     (it has two lines to wrap into); the rule must never be the thing that
     gets clipped, which is the whole reason it moved up here. */
  reqBadge: { flexShrink: 0, flexDirection: 'row', alignItems: 'center', gap: 5 },
  // "SPECIALIST" badge appended to a completed topic's name — amber.
  specialistTag: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: colors.amberDeep },
  handle: { paddingHorizontal: 4, paddingVertical: 2 },
  handleIcon: { fontFamily: fonts.oswaldSemiBold, fontSize: 17, color: colors.textSub },
  // flexShrink so a long subject truncates instead of pushing the deck/study
  // icons off the right edge on narrow screens (user report 2026-07-25, Pixel).
  cardSubject: { flexShrink: 1, fontFamily: fonts.barlowRegular, fontSize: 12, color: colors.textSub },
  dim: { opacity: 0.5 },
  // UNLOADED-card secondary elements: 37% dimmer than the base `dim` (0.5 → 0.315)
  // so an unloaded container's supporting bits (subject, meter, %, home/study
  // icons) recede while the title, UNLOADED pill and Remove stay legible
  // (owner 2026-09-14). The LED meter, which carried no dim, is brought here too.
  dimMore: { opacity: 0.315 },
  cardSubRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  // Subject + ACTIVE/Study buttons row, dropped below the full-width title.
  cardActionRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  cardMeterRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  cardPct: { fontFamily: fonts.mono, fontSize: 12.5, color: colors.textSecondary, minWidth: 38, textAlign: 'right' },
  /* The LAB row's figure sits BETWEEN two things — see the note at the Text. */
  labPct: { minWidth: 46, textAlign: 'center' },
  pill: { borderWidth: 1, borderRadius: 6, paddingVertical: 4, paddingHorizontal: 9 },
  activeOn: { borderColor: 'rgba(55,224,95,.55)', backgroundColor: 'rgba(55,224,95,.1)' },
  activeOff: { borderColor: '#333', backgroundColor: '#121212' },
  pillText: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 0.8 },
  studyBtn: { borderRadius: 6, paddingVertical: 4, paddingHorizontal: 10, borderWidth: 1 },
  // Study control that mirrors the bottom-nav STUDY icon (user request 2026-07-23).
  // Fixed-width slots so every row's study icon + deck toggle line up in
  // vertical columns on the right (user request 2026-07-24).
  studyNavBtn: { width: 42, paddingVertical: 0, alignItems: 'center', justifyContent: 'center' },
  // Open-book toggle = topic loaded into the study deck (user request 2026-07-23).
  bookToggle: { paddingVertical: 3, alignItems: 'center', justifyContent: 'center' },
  // LOADED/UNLOADED framed toggle (owner 2026-09-13) — lights when loaded.
  // Wrapper hosts the breathing glow layer behind the (opaque) pill.
  loadPillWrap: { position: 'relative', alignSelf: 'center' },
  // Soft light halo behind an UNLOADED pill (owner 2026-09-14). Sits slightly
  // proud of the pill so its edge-ring + blurred boxShadow read as a glow; the
  // opaque pill covers the center. Its opacity breathes on an 11 s loop.
  loadPillGlow: {
    position: 'absolute', top: -2, left: -2, right: -2, bottom: -2,
    borderRadius: 9,
    backgroundColor: 'rgba(200,212,236,0.22)',
    boxShadow: '0px 0px 10px 2px rgba(200,212,236,0.75)',
  },
  loadPill: { borderWidth: 1, borderColor: '#3a3a3a', backgroundColor: '#1c1c1c', borderRadius: 7, paddingVertical: 5, paddingHorizontal: 9 },
  // AMBER, not blue (owner 2026-09-20). Blue was this screen's STUDY colour
  // then — the headphones icon, STUDY ALL, SEE & EDIT — so a blue LOADED pill
  // sat in a row of blue controls and read as another button rather than as
  // state. STUDY is orange since owner 2026-11-24 (STUDY_COLOR); this pill
  // stays amber (#ffc64d), a different hue from the orange (#ff8a1e).
  loadPillOn: { borderColor: colors.amber, backgroundColor: 'rgba(255,198,77,0.13)' },
  loadPillDim: { opacity: 0.55 },
  loadPillSmall: { paddingVertical: 3, paddingHorizontal: 6 },
  loadPillText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.6, color: GRAY },
  loadPillTextSmall: { fontSize: 10.5, letterSpacing: 0.4 },
  loadPillTextOn: { color: colors.amber },
  // Award "STUDY ALL" (Study orange, owner 2026-11-24) — loads every topic into the deck.
  studyAllBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: studyRgba(0.6), backgroundColor: studyRgba(0.12), borderRadius: 7, paddingVertical: 5, paddingHorizontal: 10 },
  studyAllText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.6, color: STUDY_COLOR },
  // Award "ADD TOPICS" / "REMOVE TOPICS" (light gray) — list membership.
  addTopicsBtn: { borderWidth: 1, borderColor: '#3a3a3a', backgroundColor: '#1c1c1c', borderRadius: 7, paddingVertical: 6, paddingHorizontal: 10 },
  addTopicsText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.6, color: colors.textSecondary },
  removeTopicsBtn: { borderWidth: 1, borderColor: '#3a3a3a', backgroundColor: '#1c1c1c', borderRadius: 7, paddingVertical: 6, paddingHorizontal: 10 },
  removeTopicsText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.6, color: colors.textSecondary },
  // Gray, inactive "Take Final Exam" placeholder in award containers.
  finalExamBtn: { alignSelf: 'stretch', alignItems: 'center', borderWidth: 1, borderColor: '#3a3a3a', backgroundColor: '#1a1a1a', borderRadius: 7, paddingVertical: 8, marginTop: 2, opacity: 0.7 },
  finalExamText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: colors.textMuted },
  studyOn: { backgroundColor: studyRgba(0.14), borderColor: studyRgba(0.6) }, // Study orange (owner 2026-11-24)
  studyOff: { backgroundColor: '#121212', borderColor: '#333' },
  studyText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11.5, letterSpacing: 0.6 },
  homeToggle: { paddingVertical: 3, paddingHorizontal: 4 },
  removeBtn: { paddingVertical: 4, paddingHorizontal: 5 },
  // Press-HOLD remove — bordered so it reads as a deliberate action, lowered
  // onto the meter row away from Study (user request 2026-07-22). overflow clips
  // the animated fill to the rounded corners.
  removeHoldBtn: { borderWidth: 1, borderColor: '#3a2a2a', borderRadius: 6, paddingVertical: 4, paddingHorizontal: 8, overflow: 'hidden' },
  // The left→right fill that grows while the button is held (user request 2026-07-23).
  holdFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: 'rgba(255,107,107,0.32)' },
  removeText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.6, color: colors.textSub },

  cardControls: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  // Bundle (cert/program) registry containers.
  bundleCard: { borderWidth: 1.5, borderRadius: 12, paddingVertical: 9, paddingHorizontal: 11, gap: 5 },
  bundleCert: { borderColor: 'rgba(127,191,255,.6)', backgroundColor: '#0e1a26' },
  bundleProgram: { borderColor: 'rgba(196,162,255,.6)', backgroundColor: '#161225' },
  bundleSubject: { borderColor: 'rgba(255,198,77,.6)', backgroundColor: '#1c1708' },
  // Completed award — green FILL, type border kept (user request 2026-07-22).
  // Muted (not neon) green so the blue/purple border + light text stay legible.
  bundleDone: { backgroundColor: '#123322' },
  doneBadge: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.8, color: '#8fe6a8' },
  bundleTag: { fontFamily: fonts.oswaldSemiBold, fontSize: 9.5, letterSpacing: 0.8, borderWidth: 1, borderRadius: 5, paddingVertical: 2, paddingHorizontal: 6, overflow: 'hidden' },
  bundleMeta: { fontFamily: fonts.barlowRegular, fontSize: 12, color: colors.textSub },

  // Browse tabs + cert/program add-all rows.
  browseTabs: { flexDirection: 'row', gap: 6, marginTop: 8, marginBottom: 4 },
  browseTab: { flex: 1, borderWidth: 1, borderColor: '#333', borderRadius: 8, paddingVertical: 6, paddingHorizontal: 3, alignItems: 'center', backgroundColor: '#161616' },
  browseTabOn: { borderColor: colors.amber, backgroundColor: 'rgba(255,198,77,.12)' },
  browseTabText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.4, color: colors.textSub },
  browseTabTextOn: { color: colors.amber },
  browseItemHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, paddingHorizontal: 12 },
  browseItemName: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  addAllBtn: { borderWidth: 1, borderColor: 'rgba(55,224,95,.6)', backgroundColor: 'rgba(55,224,95,.1)', borderRadius: 6, paddingVertical: 5, paddingHorizontal: 9 },
  addedBtn: { borderColor: '#333', backgroundColor: '#121212' },
  addAllText: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 0.6, color: GREEN },
  addedText: { color: colors.textSub },
  // REMOVE ALL state — red (user request 2026-07-22).
  removeAllBtn: { borderColor: 'rgba(255,107,107,.6)', backgroundColor: 'rgba(255,107,107,.1)' },
  removeAllText: { color: '#ff6b6b' },

  // Browse menu.
  subjectCard: { borderWidth: 1, borderColor: '#232323', borderRadius: 9, backgroundColor: '#141414', overflow: 'hidden' },
  subjectHead: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 12 },
  subjectChevron: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, color: colors.textSub, width: 14 },
  subjectName: { flex: 1, fontFamily: fonts.oswaldMedium, fontSize: 15, color: colors.amber },
  subjectCount: { fontFamily: fonts.mono, fontSize: 12.5, color: colors.textSub },
  topicRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, paddingHorizontal: 14, borderTopWidth: 1, borderTopColor: '#1e1e1e' },
  topicRowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  topicCheck: { fontFamily: fonts.oswaldSemiBold, fontSize: 15, color: colors.textMuted, width: 16, textAlign: 'center' },
  topicCheckOn: { color: GREEN },
  topicName: { flex: 1, fontFamily: fonts.barlowMedium, fontSize: 14.5, color: colors.textSecondary },
  topicNameOn: { color: colors.textPrimary },
  // "(in progress)" marker — amber italic (user request 2026-07-22).
  inProgress: { fontFamily: fonts.barlowMediumItalic, fontSize: 11.5, color: colors.amber },
  // Explicit remove-from-enrollment ✕ on browse rows.
  topicRemove: { paddingHorizontal: 6, paddingVertical: 2 },
  topicRemoveText: { fontFamily: fonts.oswaldSemiBold, fontSize: 15, color: '#ff6b6b' },
});
