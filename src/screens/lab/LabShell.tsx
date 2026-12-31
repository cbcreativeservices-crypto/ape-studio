/**
 * LabShell — the shared Audio-Learning-Lab screen shell (v4 MASTER §4).
 *
 * LAYOUT v2 (owner 2026-07-29): header (back · title · compact PLAY control
 * top-right) → the four mode tabs DIRECTLY under the header → description →
 * then the lab's Explore content in the standard order (readouts → displays →
 * controls → action buttons), each section collapsible via the exported
 * CollapsibleSection — and the Guided Lesson entry lives at the BOTTOM.
 *
 * DRAG vs SCROLL (owner 2026-07-29: "trying to move things is getting
 * confused with scrolling"): the exported InteractionZone wraps any drag
 * surface and claims the touch AT TOUCH-START, disabling the shell's scroll
 * for the gesture's duration — inside a zone the object wins, everywhere else
 * the screen scrolls. Legacy setScrollLocked stays for custom editors.
 *
 * The shell itself produces no sound; each lab's Explore panel owns its audio
 * lifecycle (the compact header PLAY is supplied BY the lab via headerAction).
 */
import { useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { labProbe } from '../../features/lab/labProbe';
import { Animated, Easing, LayoutAnimation, Platform, Pressable, ScrollView, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NavigationRouteContext, useNavigation } from '@react-navigation/native';
import { useAudioOutputGate } from '../../features/audio/AudioOutputGate';
import { holdForArrivalAsk } from '../../features/audio/arrivalAsk';
import { markSoundAsk } from '../../features/audio/soundSafetyAck';
import { rootModalHoldMs } from '../../components/DimModal';
import { areOverlaysSuppressed } from '../../features/dev/popupSuppressStore';
import { GuidedLessonBody, GuidedLessonSheet, getLabLesson, type LabId } from '../../features/lab/guidedLessons';
import { AccuracyNote } from '../../components/AccuracyNote';
import { HelpKey } from '../../components/HelpKey';
import { CoachMark } from '../../components/CoachMark';
import { COACH_KEYS, useCoachMark } from '../../lib/coachMark';
import { colors, fonts } from '../../theme/tokens';
import { ScrollLockCtx, ScrollLockProvider, useScrollLock } from './scrollLock';
import { RackUnit, useRackLeaveFull } from './rack/RackUnit';
import { readingColumn } from '../../theme/readingColumn';
import { fitValue } from '../../theme/legibility';
import { LabHeader } from './kit/LabNavBar';
import { LabCheckEnd } from './kit/LabCheckEnd';
import { useFirstLabVisit } from './rack/learnFirstStore';
// Screen Guide (owner 2026-10-31): opt-in header ⓘ + stepped overlay.
import { ScreenGuideHintAnchor, ScreenGuideHost, ScreenGuideKey, type ScreenGuide } from '../../features/lab/screenGuide';
import type { DockParam, RackStage } from './rack/rackTypes';
import { LabUnderstandingCheck } from '../../components/LabUnderstandingCheck';
import { UNDERSTANDING_UNIT, hasUnderstandingCheck, understandingFor } from '../../features/lab/understanding';
import { trainingKeyForCheck } from '../../features/lab/trainingLabKeys';
import { reportTrainingComplete } from '../../features/lab/trainingSignal';
import { markLabUnit, registerLabUnits, useLabClearedUnits } from '../../features/lab/labCompletion';
import { GuestStartReminder } from '../../features/lab/GuestStartReminder';
import { getLabPreview } from '../../features/lab/labPreviewStore';
import { isLabTermIntroOwed, useLabTermIntroOwed } from '../../features/intro/screenIntros';
// Guided walkthrough (owner plan 2026-11-29, wave 0): a lab that passes `walk`
// gets it on its EXPLORE tab — the walk host, the big GUIDE ME button at the
// top of the well, and the named spots it lights (the ▶, the tab row).
import { GuideMeButton } from '../../features/lab/walkthrough/GuideMeKey';
import { WalkOpener, WalkthroughHost } from '../../features/lab/walkthrough/WalkthroughHost';
import { useWalkEntry, walkOwnsVisit } from '../../features/lab/walkthrough/walkthroughStore';
import type { WalkBinding } from '../../features/lab/walkthrough/types';
import { useGuideRegion } from '../../features/lab/screenGuide/guideRegions';

/** How long after the last touch the arrival Sound Safety ask waits (SN7). */
export const ARRIVAL_TOUCH_QUIET_MS = 400;

// The scroll-lock context moved to ./scrollLock (2026-08-23, Rack Unit kit —
// avoids an import cycle). Re-exported here so the 30+ existing call sites
// keep importing from LabShell unchanged.
export { ScrollLockProvider, useScrollLock };


// PRACTICE and TEST modes REMOVED app-wide (owner 2026-08-07): they only ever
// led to "in development" placeholder screens — labs show LEARN + EXPLORE.
/**
 * ⛔ 'check' IS CONDITIONAL — see MODES below. It is a real mode, not a
 * placeholder: a lab only offers the tab once its understanding check is
 * authored, because passing it is what COMPLETES the lab (owner 2026-09-20).
 */
export type LabMode = 'learn' | 'explore' | 'check';

const BASE_MODES: { key: LabMode; label: string }[] = [
  { key: 'learn', label: 'LEARN' },
  { key: 'explore', label: 'EXPLORE' },
];

/**
 * The tabs this lab actually offers. CHECK appears only where questions exist.
 *
 * ⛔ NO TAB WITHOUT A TEST. An always-present CHECK tab leading to "coming
 * soon" would promise credit the lab cannot grant — the same fault as an empty
 * checkbox nobody can tick, and worse here because this one is the completion
 * mechanism.
 */
function modesFor(labId: string): { key: LabMode; label: string }[] {
  return hasUnderstandingCheck(labId) ? [...BASE_MODES, { key: 'check' as const, label: 'CHECK' }] : BASE_MODES;
}

/**
 * A stable number per guide OBJECT (D41 #11, owner-approved 2026-11-01). The
 * guide host's resetKey follows the guide on screen, not only the tab: a lab
 * whose EXPLORE guide follows an in-screen MODE (Harmonic MODEL / REAL
 * SIGNAL, Bass fretted / harmonics) closes an open guide when that mode
 * swaps the screen under it. Every guide function returns fixed guide
 * objects, so a re-render never changes the number.
 */
const guideIds = new WeakMap<ScreenGuide, number>();
let nextGuideId = 1;
export function guideIdOf(g: ScreenGuide | undefined): number {
  if (!g) return 0;
  let id = guideIds.get(g);
  if (id === undefined) {
    id = nextGuideId++;
    guideIds.set(g, id);
  }
  return id;
}

/** Fixed per-mode tab color (owner 2026-07-31): LEARN green · EXPLORE amber. */
export const MODE_COLORS: Record<LabMode, string> = {
  learn: colors.green,
  explore: colors.amber,
  // Blue: the check is neither reading nor playing — it is the thing that
  // finishes the lab, and it should not read as a third flavour of either.
  check: colors.blue,
};

/** Shared chip control (SignalGen/HarmonicsView idiom). Long-press opens the
 *  control's Guided Lesson where wired (v4 §5). */
export function LabChip({
  label,
  selected,
  onPress,
  onLongPress,
  photoHint,
  compact,
  disabled,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  /** Show a tiny 📷 to signal "long-press to see a photo" (owner 2026-08-18). */
  photoHint?: boolean;
  /** A chip in a tight equal-width row (Modular's eight SEQ steps): slim side
   *  padding and one line — "+12" wrapped to "+1 / 2" in a 42 dp chip
   *  (follow-up 2026-10-15). Shrinks to fit, never under 9 pt. */
  compact?: boolean;
  /** ADDITIVE (rulings fix 2026-12-02, like DockButton): a chip that cannot
   *  act now. Drawn dimmed, a tap does nothing, and it is announced as
   *  disabled; the label carries the reason ("· PLAY FIRST"). Unset = live,
   *  exactly as before. */
  disabled?: boolean;
}) {
  // In a full-screen rack tray, a lesson/photo long-press leaves full screen
  // first — a sibling Modal over it is refused on iOS (hunt 13, 2026-10-04).
  const leaveFull = useRackLeaveFull();
  return (
    <Pressable
      style={[styles.chip, compact && styles.chipCompact, selected && styles.chipSelected, disabled && { opacity: 0.45 }]}
      onPress={onPress}
      disabled={!!disabled}
      onLongPress={onLongPress && leaveFull ? () => leaveFull(onLongPress) : onLongPress}
      delayLongPress={350}
      // 44pt effective target (design pass 2026-08-31): the chip draws ~33pt.
      hitSlop={{ top: 6, bottom: 6 }}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: !!disabled }}
      aria-disabled={!!disabled}
      aria-pressed={selected}
      accessibilityLabel={
        photoHint
          ? `${label} — long-press to see a photo`
          : onLongPress
            ? `${label} — long-press for its guided lesson`
            : label
      }
    >
      <Text style={[styles.chipText, compact && styles.chipTextCompact, selected && styles.chipTextSelected]} {...(compact ? fitValue(12) : null)}>
        {label}
        {photoHint ? <Text style={styles.chipPhotoHint}> 📷</Text> : null}
      </Text>
    </Pressable>
  );
}

/** Compact header play/stop control (owner 2026-07-29: the play button moves
 *  to the top-right of the title, smaller). Labs pass it via `headerAction`
 *  or render it in their own headers. */
export function HeaderPlayButton({
  playing,
  onPress,
  disabled,
  label,
  pending,
}: {
  playing: boolean;
  onPress: () => void;
  disabled?: boolean;
  /** Optional a11y label override (default Play/Stop). */
  label?: string;
  /** The start is in flight (tap accepted, sound not yet running) — shows "…". */
  pending?: boolean;
}) {
  // TOUCH CONFIRMATION (owner 2026-09-29, iPhone: "the play button … is
  // decorative — add an animation so I can confirm it is receiving input").
  // Three separate signals, so a dead button says WHERE it dies:
  //   1. a ring bursts out the instant a finger lands (onTouchStart on the
  //      wrapper — fires even when the Pressable is disabled). GREEN = the
  //      button was live; AMBER = the touch arrived but the button was
  //      disabled (e.g. stuck "loading").
  //   2. the button itself dips while pressed (Pressable pressed state).
  //   3. the glyph shows "…" once onPress has run and the start is pending.
  // No ring at all = the touch never reached the button.
  const ring = useRef(new Animated.Value(0)).current;
  const [ringLive, setRingLive] = useState(true);
  // The walkthrough's 'play' spot (register-only; nothing runs unless a walk asks).
  const playRef = useRef<View>(null);
  useGuideRegion('play', playRef);
  // BACKUP PRESS (owner 2026-09-29, iPhone: the ring bursts but ▶ never
  // changes and no probe line appears — the touch reaches this button yet the
  // Pressable's onPress never fires; something takes the responder). The
  // wrapper's raw touch events do not go through the responder system, so a
  // short, still tap that ends here with no onPress fires onPress itself.
  // `firedRef` makes the two paths one press, never two.
  const firedRef = useRef(false);
  const touchRef = useRef({ x: 0, y: 0, t: 0 });
  // A finger is on (or just lifted from) the button: only then can the two
  // paths double up, so only then does a press latch (toddler 2026-12-01).
  const touchLiveRef = useRef(false);
  const press = (via: string) => {
    if (firedRef.current) return;
    if (touchLiveRef.current) firedRef.current = true;
    labProbe(`▶ press via ${via}`); // TEMP probe
    onPress();
  };
  // The previous touch's backup timer must die with the next touch (bug hunt
  // 2026-09-30): a fast ▶-then-■ reset firedRef, so touch 1's timer fired a
  // SECOND start from its stale onPress and touch 2's real stop was swallowed.
  const backupRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (backupRef.current) clearTimeout(backupRef.current);
    },
    [],
  );
  const burst = (e: GestureResponderEvent) => {
    if (backupRef.current) {
      clearTimeout(backupRef.current);
      backupRef.current = null;
    }
    firedRef.current = false;
    touchLiveRef.current = true;
    touchRef.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, t: Date.now() };
    labProbe(`▶ touch${disabled ? ' (DISABLED)' : ''}`); // TEMP probe
    setRingLive(!disabled);
    ring.stopAnimation();
    ring.setValue(0);
    Animated.timing(ring, { toValue: 1, duration: 520, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  };
  return (
    <View
      onTouchStart={burst}
      onTouchCancel={() => {
        touchLiveRef.current = false;
        // A cancelled touch never gets a backup press (that is set only in
        // onTouchEnd), so nothing can double up: open the latch (toddler P2).
        firedRef.current = false;
      }}
      onTouchEnd={(e) => {
        const t0 = touchRef.current;
        const moved = Math.hypot(e.nativeEvent.pageX - t0.x, e.nativeEvent.pageY - t0.y);
        const held = Date.now() - t0.t;
        // Let the Pressable's own onPress land first (it fires on release).
        if (backupRef.current) clearTimeout(backupRef.current);
        backupRef.current = setTimeout(() => {
          backupRef.current = null;
          // The Pressable fired for this touch: the gesture is over, so the
          // latch opens again (toddler 2026-12-01). A press with no touch
          // events at all (TalkBack's double-tap, a keyboard, a web mouse)
          // never reaches onTouchStart; left latched, every such ▶ after the
          // first was swallowed — the sound could start but never stop.
          if (firedRef.current) {
            firedRef.current = false;
            touchLiveRef.current = false;
            return;
          }
          // No backup press below: this touch is over. A backup press keeps
          // the latch (a late Pressable press is then never a second one)
          // for a grace window, then opens it (toddler P2 2026-12-02: left
          // shut until the next touch, every TalkBack / keyboard ▶ after a
          // backup press was swallowed). The next touch also opens it.
          if (disabled || moved > 14 || held > 1500) touchLiveRef.current = false;
          if (disabled) {
            labProbe('▶ release — button disabled, no press'); // TEMP probe
            return;
          }
          if (moved > 14 || held > 1500) {
            labProbe(`▶ release ignored (moved ${Math.round(moved)} / ${held} ms)`); // TEMP probe
            return;
          }
          press('backup');
          backupRef.current = setTimeout(() => {
            backupRef.current = null;
            firedRef.current = false;
            touchLiveRef.current = false;
          }, 1000);
        }, 120);
      }}
      style={styles.headerPlayWrap}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.headerPlayRing,
          { borderColor: ringLive ? '#5ee07a' : colors.amber },
          {
            opacity: ring.interpolate({ inputRange: [0, 0.05, 1], outputRange: [0, 0.95, 0] }),
            transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.9] }) }],
          },
        ]}
      />
      <Pressable
        ref={playRef}
        collapsable={false}
        style={({ pressed }) => [
          styles.headerPlay,
          playing && styles.headerPlayOn,
          disabled && styles.headerPlayOff,
          pressed && !disabled && styles.headerPlayPressed,
        ]}
        onPressIn={() => labProbe('▶ pressIn')} // TEMP probe
        onPress={() => press('pressable')}
        disabled={disabled}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityState={{ disabled: !!disabled, busy: !!pending }}
        aria-disabled={!!disabled}
        accessibilityLabel={label ?? (playing ? 'Stop' : 'Play')}
      >
        <Text style={[styles.headerPlayGlyph, (playing || pending) && styles.headerPlayGlyphOn]}>
          {playing ? '■' : pending ? '…' : '▶'}
        </Text>
      </Pressable>
    </View>
  );
}

/** Compact header TEXT control beside the play button — a labelled pill of the
 *  same height (Cymatics SAVE, 2026-09-17). Labs compose it with
 *  HeaderPlayButton in a row inside `headerAction`. */
export function HeaderTextButton({ label, onPress, disabled, accessibilityLabel }: { label: string; onPress: () => void; disabled?: boolean; accessibilityLabel?: string }) {
  return (
    <Pressable
      style={[styles.headerPill, disabled && styles.headerPlayOff]}
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityLabel={accessibilityLabel ?? label}
    >
      <Text style={styles.headerPillText}>{label}</Text>
    </Pressable>
  );
}

/** Collapsible content section (owner 2026-07-29: every section collapsible).
 *  Standard section titles across labs: DESCRIPTION · READOUTS · DISPLAY ·
 *  CONTROLS · ACTIONS — but any title works. */
export function CollapsibleSection({
  title,
  children,
  startOpen = true,
  onHelp,
  keepMounted = false,
}: {
  title: string;
  children: ReactNode;
  startOpen?: boolean;
  /** Keep the body mounted (zero height) while collapsed — for bodies that
   *  own sheets/Modals which must still open from elsewhere. */
  keepMounted?: boolean;
  /** Optional ⓘ on the section header row. */
  onHelp?: () => void;
}) {
  const [open, setOpen] = useState(startOpen);
  return (
    <View style={styles.section}>
      {/* Expand and help are two SEPARATE buttons side by side, not one inside
          the other. Nesting them put a <button> inside a <button> — invalid on
          web, and a screen reader announced "… section, expanded" as one
          control while the ⓘ inside it was unreachable as its own action.
          The row is a plain View; each button owns its own hit area. */}
      <View style={styles.sectionHead}>
        <Pressable
          style={styles.sectionHeadMain}
          onPress={() => {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            setOpen((o) => !o);
          }}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          aria-expanded={open}
          accessibilityLabel={`${title} section, ${open ? 'expanded' : 'collapsed'}`}
        >
          <Text style={styles.sectionCaret}>{open ? '▾' : '▸'}</Text>
          <Text style={styles.sectionTitle}>{title}</Text>
        </Pressable>
        {onHelp ? (
          <Pressable
            onPress={onHelp}
            hitSlop={12}
            style={styles.sectionHelpBtn}
            accessibilityRole="button"
            accessibilityLabel={`${title} help`}
          >
            <Text style={styles.sectionHelp}>ⓘ</Text>
          </Pressable>
        ) : null}
      </View>
      {open ? (
        <View style={styles.sectionBody}>{children}</View>
      ) : keepMounted ? (
        // Collapsed but MOUNTED (bug hunt 2026-09-30): the rack well's LAB
        // NOTES carry the lab's own sheets (guided lesson, THD, viewer).
        // Unmounting them made every ⓘ / long-press / inset tap dead while
        // collapsed — and the sheet popped up by itself on the next expand.
        // Zero height, not display:none, so a sheet's Modal still presents.
        <View style={styles.sectionBodyCollapsed} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {children}
        </View>
      ) : null}
    </View>
  );
}

/** The LEARN tab's fold (owner 2026-11-21: "Build all 40", collapsed-sections
 *  proposal): CONTROLS, COMMON MISTAKES, PRO TIPS and FORMULA / CONCEPT start
 *  CLOSED under their own titles, so the first visit reads what it is, the
 *  outcomes and the GUIDED STEPS first. Every word is kept; nothing is
 *  remembered (each visit starts the same). */
function LearnFold({ title, children }: { title: string; children: ReactNode }) {
  return (
    <CollapsibleSection title={title} startOpen={false}>
      {children}
    </CollapsibleSection>
  );
}

/** API handed to a render-prop Explore child. `setScrollLocked` lets an
 *  interactive panel disable the shell's ScrollView while a gesture is in
 *  flight, so the drag wins over scroll. */
export type LabShellExploreApi = { setScrollLocked: (locked: boolean) => void };

/** Wrap ANY drag/touch-interactive surface: the moment a finger lands inside,
 *  the shell's scroll is disabled until release/cancel — the object wins over
 *  the page (owner 2026-07-29 drag-vs-scroll fix). Purely additive: children
 *  keep their own PanResponders/gestures; this only silences the ScrollView.
 *  Works automatically inside LabShell; outside it (custom hosts), pass
 *  `onLock` explicitly. */
export function InteractionZone({
  children,
  onLock,
}: {
  children: ReactNode;
  onLock?: (locked: boolean) => void;
}) {
  const ctxLock = useContext(ScrollLockCtx);
  const lock = onLock ?? ctxLock ?? undefined;
  const locked = useRef(false);
  const set = (v: boolean) => {
    if (locked.current === v) return;
    locked.current = v;
    lock?.(v);
  };
  return (
    <View
      // Capture-phase notification only — we return false so children still
      // receive the touch and their own responders work unchanged.
      onStartShouldSetResponderCapture={() => {
        set(true);
        return false;
      }}
      onTouchEnd={() => set(false)}
      onTouchCancel={() => set(false)}
    >
      {children}
    </View>
  );
}

export function LabShell({
  labId,
  title,
  subtitle,
  intro,
  exploreCaption,
  headerAction,
  rack,
  checkEnd,
  checkTitle,
  guide,
  guideTitle,
  accuracy = true,
  walk,
  children,
}: {
  labId: LabId;
  /** GUIDED WALKTHROUGH (ADDITIVE, owner plan 2026-11-29): the EXPLORE page's
   *  walk and the page's live values / setters (FxLabScreen). Rack labs only;
   *  absent = exactly as before. */
  walk?: WalkBinding;
  /** Drawn under the CHECK — the lab's "what's left" link, so CHECK never
   *  ends on a dead card (every lab ends with a what's-left screen). */
  checkEnd?: ReactNode;
  /** The title on the CHECK card, when it is not the screen's own title: one
   *  lab-wide check shown on several screens says that it covers the whole lab. */
  checkTitle?: string;
  title: string;
  subtitle: string;
  intro: string;
  /** One-liner above the Explore panel. */
  exploreCaption: string;
  /** Compact control rendered top-right of the header (typically
   *  <HeaderPlayButton/> — owner 2026-07-29). */
  headerAction?: ReactNode;
  /** SCREEN GUIDE opt-in (owner 2026-10-31): "this screen, explained". A
   *  plain ScreenGuide explains the EXPLORE screen and its ⓘ shows on the
   *  EXPLORE tab only (LEARN and CHECK are reading pages); a function picks
   *  a guide per tab (undefined = no key on that tab). The shell wraps
   *  itself in ScreenGuideHost (regions measured from the Rack Unit when
   *  `rack` is set) and hangs the one-time hint under the header. Absent =
   *  exactly the old header. */
  guide?: ScreenGuide | ((mode: LabMode) => ScreenGuide | undefined);
  /** The guide card's title; defaults to `title`. */
  guideTitle?: string;
  /** The compact AccuracyNote chip in the header. Default true (unchanged).
   *  A CONCEPT lab with a guide passes false so the ⓘ takes the chip's spot;
   *  live-mic / real-measurement labs keep it (owner 2026-10-31). */
  accuracy?: boolean;
  /** RACK UNIT opt-in (APE_LAB_UX_PROPOSAL 2026-08-23): when present, Explore
   *  renders as a pinned instrument faceplate — stage + bezel readouts pinned
   *  on top, the dock (lane + value-buttons) pinned at the bottom, and the
   *  children become the SCROLL WELL between them. Absent → exact legacy
   *  behavior; migration is opt-in per lab. */
  rack?: {
    stage: RackStage;
    params: DockParam[];
    initialParam: string;
    /** Guided-lesson router for dock/bezel long-presses (helpKey → lesson). */
    onHelp?: (helpKey?: string) => void;
    /** PINNED at the very top of the well, above the caption and OUTSIDE every
     *  disclosure — for the task the learner arrived to perform (the guided
     *  experiment). Owner 2026-09-17: a step sheet folded inside LAB NOTES is a
     *  step sheet the learner hunts for, leaves, and comes back to. Keep this
     *  slot short; everything that is reading, not doing, belongs in the notes.
     *  ADDITIVE (beginner waves 2026-11-15, SN-4 from F8a HAR-01): like the
     *  children, it may be a FUNCTION of the shell API, so a drag surface here
     *  (Harmonics' stems) can lock the well's scroll. A plain node renders
     *  as before. */
    wellTop?: ReactNode | ((api: LabShellExploreApi) => ReactNode);
  };
  /** The lab's interactive Explore content. A function child receives the
   *  shell API (scroll-lock control for drag editors); a plain node renders
   *  as-is. In rack mode this content is the scroll WELL. */
  children: ReactNode | ((api: LabShellExploreApi) => ReactNode);
}) {
  const insets = useSafeAreaInsets();
  // Every scroll here ends on a key (the CHECK's answers, GUIDED LESSON):
  // + the bottom inset so Android's three-button bar never covers it
  // (toddler pass 2026-10-13). The rack's well pads itself (RackUnit).
  const scrollPad = { paddingBottom: 28 + insets.bottom };
  const navigation = useNavigation();
  const outputGate = useAudioOutputGate();
  // The arrival ask starts no sound, so it never shows the audio notice (B1).
  const requestAudioOutput = outputGate.requestOutputOnly ?? outputGate.requestAudioOutput;
  const [mode, setMode] = useState<LabMode>('explore');
  // FIRST VISIT OPENS ON LEARN (phase 3, owner's decision 3; report section 3
  // row 11): a rack lab's plain explanation sits on LEARN, and a newcomer
  // landed on EXPLORE. Once known (rack/learnFirstStore), a first visit turns
  // to LEARN unless the learner already picked a tab; later visits open on
  // EXPLORE as before.
  // A LOCKED PREVIEW never takes the first visit (toddler 2026-12-01, the
  // owner's 2026-12-01 rule "the display of each lab is the visual bait" —
  // the intro card and the Amplitude gate already step aside): turning to
  // LEARN put the membership scrim over a text page instead of the real
  // display, and recorded the visit, so the member's own first visit later
  // opened on EXPLORE. Read once, at mount (the lab mounts behind an armed
  // preview); nothing is written, and the first real visit still turns.
  const [previewAtOpen] = useState(() => getLabPreview().active);
  const firstVisit = useFirstLabVisit(labId, !!rack && !previewAtOpen);
  const pickedTabRef = useRef(false);
  useEffect(() => {
    if (firstVisit === true && !pickedTabRef.current) setMode('learn');
  }, [firstVisit]);
  const modes = modesFor(labId);
  const hasCheck = modes.some((m) => m.key === 'check');
  /** "Done here? Try CHECK ›" (SN-5): exactly what pressing the CHECK tab does. */
  const openCheck = () => {
    pickedTabRef.current = true;
    setScrollLocked(false);
    setMode('check');
  };
  const shownGuide = typeof guide === 'function' ? guide(mode) : mode === 'explore' ? guide : undefined;
  // The walkthrough's card never covers the header or the tabs (their foot is
  // its top limit).
  const tabRowRef = useRef<View>(null);
  useGuideRegion('tabs', tabRowRef);
  const walkOn = !!walk && !!rack && mode === 'explore';
  // ONE first-visit surface (owner 2026-11-29): on LEARN the walk's opening
  // card takes the intro card's slot; START ON EXPLORE › hands the walk over.
  const walkOpenerOn = !!walk && !!rack && mode === 'learn';
  // THE VISIT = THIS SCREEN ON THE STACK (owner 2026-12-05: "having to agree to turn on sound lost my spot
  // in the guide. it did not return to the step i was on"): the guide's hand-over is keyed by the screen's
  // route key, so the step survives anything that remounts the lab while the learner stays on it (a gate
  // above the lab re-rendering it, a hold page for a beat). A per-mount id was lost with the mount, the one
  // resume had been used, and the guide was gone. Leaving and coming back is a new route key: a new visit.
  const routeKey = useContext(NavigationRouteContext)?.key;
  const [mountSession] = useState(() => `${Date.now()}:${Math.random()}`);
  const walkSession = routeKey ? `route:${routeKey}` : mountSession;
  /**
   * Already passed on an earlier visit?
   *
   * ⛔ `useLabDone`, NOT a one-shot `useState(() => isLabDone(...))`. The
   * completion store hydrates from AsyncStorage ASYNCHRONOUSLY, so a lazy
   * initializer reads it before it is loaded and answers `false` on every cold
   * start — re-asking a learner for a check they had already passed. The hook
   * exists precisely because the store is async and subscribes to it.
   *
   * ⛔ And the UNIT, not `useLabDone` (toddler pass 2026-10-13): a LabShell
   * labId ('compression', 'cymatics', …) has no static unit list — its
   * [UNDERSTANDING_UNIT] is registered only in onPassed, i.e. never on a cold
   * start — and is never "sent" (not a server key), so `useLabDone` answered
   * false on every relaunch and re-asked a passed check. The banked unit is
   * the record (LabUnderstandingBlock reads it the same way).
   */
  const alreadyPassed = useLabClearedUnits(labId).has(UNDERSTANDING_UNIT);
  const [justPassed, setJustPassed] = useState(false);
  const checkPassed = alreadyPassed || justPassed;
  // Drag editors lock the ScrollView while dragging so the gesture wins over
  // scroll. Owned here so a tab switch always frees it.
  const [scrollLocked, setScrollLocked] = useState(false);
  const [lessonOpen, setLessonOpen] = useState(false);
  // A tap on the lesson row while `lessonOpen` is already true proves the
  // sheet is NOT on screen (a visible sheet covers the row) — a presentation
  // iOS refused, e.g. while another Modal was up. Close and reopen so the tap
  // is never dead (bug hunt 2026-09-29; the gate's re-present, same idea).
  const openLesson = () => {
    if (!lessonOpen) {
      setLessonOpen(true);
      return;
    }
    setLessonOpen(false);
    setTimeout(() => setLessonOpen(true), 60);
  };
  const lesson = getLabLesson(labId);
  // Pillar B coach mark (plan §3), LEGACY labs only: in-panel drag editors look
  // like diagrams until touched. One shared key across every LabShell lab.
  // Rack-mode labs skip it — the pinned faceplate + first-move caption already
  // teach themselves, and the pill would sit on the dock. Taught action = a
  // drag editor claiming the touch (the scroll lock engaging).
  const labCoach = useCoachMark(COACH_KEYS.labControls, 2);
  const { registerAction: labCoachAction } = labCoach;
  useEffect(() => {
    if (scrollLocked) labCoachAction();
  }, [scrollLocked, labCoachAction]);

  // Audio-output prompt on entry (owner-confirmed 2026-07-25): non-blocking.
  // AFTER the push transition (2026-09-27): asked during the slide-in, the
  // gate's popup could fail to present on iOS, leaving the request open with
  // nothing on screen — and every later tap on the lab's ▶ was refused as
  // "already asking" (owner report, Bass Guitar Lab: "the play button does
  // not work"). The gate now also re-presents on such a tap; this removes the
  // cause.
  //
  // ⛔ AND "AFTER" MEANS THE NATIVE STACK'S transitionEnd (second report,
  // same day: still dead after three restarts — and `?` and `ⓘ` dead with it,
  // everything else live). All three PRESENT something (`ⓘ` a Modal, `?` the
  // Help screen as `presentation: 'modal'`, ▶ the gate), so the pattern is
  // iOS refusing every new presentation: the gate's entry popup, presented
  // mid-push, stuck half-presented and invisible, and UIKit declines to present
  // anything else while one presentation is still "in progress". The
  // InteractionManager wait tried first does not see native-stack animations
  // (react-native-screens runs them natively), so it fired mid-push anyway.
  // transitionEnd is the real signal; the timer covers a screen with no push
  // animation (the web harness, a restored state).
  //
  // ⛔ AND AFTER THE LAB'S FIRST-OPEN TERM POPUP (owner 2026-10-19: the
  // glossary definition comes "first … then a continue button and on into
  // the lab"). While it is owed the ask waits; once CONTINUE clears it the
  // effect runs again and asks (the fallback timer also waits out the popup's
  // fade). Asked at most once per visit.
  const labTermFirst = useLabTermIntroOwed();
  const entryAskedRef = useRef(false);
  // THE GUIDE OWNS THE VISIT (owner rule 1 + the Delay ruling; Phaser builder
  // E2, 2026-11-30: a RESUMED walk got the arrival sheet): when this lab's walk
  // will run on this visit (a first visit, or the one resume), the arrival ask
  // is never made — Sound Safety comes at the first ▶ (the gate asks then, a
  // deliberate tap). 'loading' = the walk store is still being read: wait.
  const walkEntryNow = useWalkEntry(walk?.walk.id ?? '');
  const walkHold = walk && rack ? walkOwnsVisit(walkEntryNow, walk.walk.version) : false;
  // S1's SN1 (lab fix round 1, 2026-11-14, row 2; owner: "Once per session
  // (Recommended)"): the arrival ask is an `auto` ask (it never counts as a
  // tap on ▶), and once a first-open card has closed it asks RIGHT AWAY (after
  // any closing Modal's fade, rootModalHoldMs), so the sheet is up before the
  // page takes a tap — never 1.2 s later, on the learner's next tap.
  const waitedRef = useRef(false);
  // Told to the "First lesson in audio" reminder, which waits until this ask is answered (arrivalAsk.ts).
  const arrivalOver = useRef<() => void>(() => undefined);
  useEffect(() => {
    arrivalOver.current = holdForArrivalAsk();
    return () => arrivalOver.current();
  }, []);
  useEffect(() => {
    if (walkHold === true) arrivalOver.current(); // no arrival ask on a visit the guide owns
  }, [walkHold]);
  // NEVER UNDER A FINGER (S1's SN7; checker K4: on Oscillators the first
  // EXPLORE tap raised the sheet and the tab stayed on LEARN). The fallback
  // timer can fire while a press is in flight; the sheet's Modal then lands
  // under the finger and the press never completes. The ask waits until no
  // finger is down and the last one lifted ARRIVAL_TOUCH_QUIET_MS ago.
  const touchingRef = useRef(false);
  const touchAtRef = useRef(0);
  useEffect(() => {
    if (walkHold === true) {
      entryAskedRef.current = true; // this visit's sheet comes at the first ▶
      return undefined;
    }
    if (walkHold === 'loading') return undefined; // re-runs once the store is read
    if (labTermFirst) {
      waitedRef.current = true;
      return undefined;
    }
    if (entryAskedRef.current) return undefined;
    let done = false;
    let later: ReturnType<typeof setTimeout> | null = null;
    const ask = () => {
      if (done) return;
      if (touchingRef.current || Date.now() - touchAtRef.current < ARRIVAL_TOUCH_QUIET_MS) {
        if (later) clearTimeout(later);
        later = setTimeout(ask, ARRIVAL_TOUCH_QUIET_MS + 50);
        return;
      }
      done = true;
      // Low-Light Production Mode (and the dev popup kill-switch): nothing
      // auto-appears — bug hunt 2026-09-29. The gate still asks when the
      // learner taps ▶, which is a deliberate act.
      if (areOverlaysSuppressed()) return;
      if (isLabTermIntroOwed()) return; // the effect re-runs when it clears
      entryAskedRef.current = true;
      markSoundAsk('auto'); // an ask nobody tapped for (owner 2026-11-14: once per session)
      void requestAudioOutput();
      arrivalOver.current(); // from here its popup is an open Modal, which the reminder waits for too
    };
    // A first-open card just closed: ask NOW (after any closing Modal's fade).
    if (waitedRef.current) {
      const t = setTimeout(ask, rootModalHoldMs());
      return () => {
        done = true;
        clearTimeout(t);
        if (later) clearTimeout(later);
      };
    }
    const unsub = (navigation as any).addListener('transitionEnd', (e: { data?: { closing?: boolean } }) => {
      if (!e?.data?.closing) setTimeout(ask, 120);
    });
    // The web preview sends no transitionEnd, so it asks after a short beat;
    // iOS and Android keep the same 1200 ms fallback (platform parity).
    const fallback = setTimeout(ask, Platform.OS === 'web' ? 150 : 1200);
    return () => {
      done = true;
      clearTimeout(fallback);
      if (later) clearTimeout(later);
      unsub?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [labTermFirst, walkHold]);

  // The header, built once: wrapped in the Screen Guide hint anchor only when
  // this lab passes a `guide` (no guide = exactly the old tree).
  const header = (
    <LabHeader
      title={title}
      subtitle={subtitle}
      right={
        // Consistent per-screen help (Pillar C) — lands in the hub with lab
        // answers surfaced.
        <View style={styles.headerRight}>
          <HelpKey search="lab" />
          {/* Accuracy/calibration note — global honesty affordance (owner 2026-08-09).
              A concept lab with a screen guide opts out (`accuracy={false}`). */}
          {accuracy ? <AccuracyNote compact /> : null}
          {shownGuide ? <ScreenGuideKey title={guideTitle ?? title} guide={shownGuide} /> : null}
          {headerAction ? <View style={styles.headerAction}>{headerAction}</View> : null}
        </View>
      }
    />
  );

  return (
    <View
      style={[styles.root, { paddingTop: insets.top + 10 }]}
      onTouchStart={() => {
        touchingRef.current = true;
        touchAtRef.current = Date.now();
      }}
      onTouchEnd={() => {
        touchingRef.current = false;
        touchAtRef.current = Date.now();
      }}
      onTouchCancel={() => {
        touchingRef.current = false;
        touchAtRef.current = Date.now();
      }}
      // The browser preview has a mouse and react-native-web sends it no
      // touch events: the same guard listens to it there (web only).
      {...(Platform.OS === 'web'
        ? ({
            onMouseDown: () => {
              touchingRef.current = true;
              touchAtRef.current = Date.now();
            },
            onMouseUp: () => {
              touchingRef.current = false;
              touchAtRef.current = Date.now();
            },
          } as object)
        : null)}
    >
      {/* Screen Guide host (opt-in `guide`): its overlay renders as this
          root's last child; a tab switch, or an in-screen MODE that swaps
          the guide (guideIdOf), closes an open guide. Regions only when the
          Rack Unit is on screen. */}
      <ScreenGuideHost resetKey={`${mode}:${guideIdOf(shownGuide)}`} regions={!!rack && mode === 'explore'}>
      {/* The shared lab header (kit/LabNavBar, 2026-09-30): the same ‹ in
          every lab — LEAVE THE LAB, BACK_HIT_SLOP, double-tap latched. The
          TEMP touch probe and its readout were removed (copy audit
          2026-11-10). */}
      {guide ? <ScreenGuideHintAnchor off={!shownGuide}>{header}</ScreenGuideHintAnchor> : header}

      {/* Mode tabs directly under the header (owner 2026-07-29 order). */}
      <View ref={tabRowRef} collapsable={false} style={styles.tabRow} accessibilityRole="tablist">
        {modes.map((m) => {
          const selected = mode === m.key;
          const c = MODE_COLORS[m.key];
          return (
            <Pressable
              key={m.key}
              // Selected tab is boxed in its own mode color; the label always
              // carries that color (dimmed a touch when not selected).
              style={[styles.tab, selected && { borderColor: c, backgroundColor: c + '1e' }]}
              onPress={() => {
                // A tab press can land mid-drag; free the scroll lock too.
                pickedTabRef.current = true;
                setScrollLocked(false);
                setMode(m.key);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              aria-selected={selected}
              accessibilityLabel={`${m.label} mode`}
            >
              <Text style={[styles.tabText, { color: c, opacity: selected ? 1 : 0.72 }]}>{m.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* A known guest is told, before they begin, that this session's
          progress is not saved or credited unless they sign in (owner
          2026-10-04): a popup once per lab per session, an inline note in
          Low-Light. Nothing for anyone else. */}
      <GuestStartReminder activity={`lab:${labId}`} style={styles.guestNote} />

      {rack ? (
        // RACK MODE: the frame owns the layout — stage + dock pinned, children
        // scroll in the well. No outer ScrollView (RackUnit owns the well's).
        // RackUnit stays MOUNTED across LEARN↔EXPLORE (hidden, not unmounted)
        // so the bound lane, open tray, and well scroll survive a tab hop
        // (review 2026-08-23).
        <>
          {hasCheck ? (
            // CHECK stays MOUNTED across tab hops (hidden, not unmounted; D41
            // #13, owner-approved 2026-11-01), like the RackUnit below: the
            // answers already right survive a trip to LEARN or EXPLORE. Only
            // the pass is saved (as before); leaving the lab starts an
            // unfinished check over.
            // LEARN and CHECK are pure reading: the tablet reading column
            // (owner 2026-09-29, tablet pass). No-op on a phone.
            <View style={mode === 'check' ? styles.rackFill : styles.rackHidden}>
            <ScrollView contentContainerStyle={[styles.scroll, readingColumn, scrollPad]}>
              <View style={styles.panel}>
                <LabUnderstandingCheck
                  labTitle={checkTitle ?? title}
                  questions={understandingFor(labId) ?? []}
                  passed={checkPassed}
                  onPassed={() => {
                    setJustPassed(true);
                    registerLabUnits(labId as never, [UNDERSTANDING_UNIT]);
                    markLabUnit(labId as never, UNDERSTANDING_UNIT);
                    // Certificate credit (owner 2026-10-13): the lab's tr_ key, when this
                    // check is what completes a whole training lab (trainingLabKeys).
                    reportTrainingComplete(trainingKeyForCheck(labId));
                  }}
                />
                {/* Every check ends on FINISH · SEE WHAT'S LEFT (lab fix round 1,
                    2026-11-14, quick win 4, S2's SHARED NEED; owner: "Begin
                    fixing all bugs found and do obvious ... fixes as you
                    suggested in the report"): a lab that passes no checkEnd of
                    its own gets the shared what's-left layer. */}
                {checkEnd ?? <LabCheckEnd labId={labId} labTitle={checkTitle ?? title} />}
              </View>
            </ScrollView>
            </View>
          ) : null}
          {mode === 'learn' ? (
            <ScrollView contentContainerStyle={[styles.scroll, readingColumn, scrollPad]}>
              <View style={styles.panel}>
                {/* SN-5 (F7a EQ-05; owner 2026-11-15: "build waves 1 thru 3",
                    D62): a line in, a line out. The caption that only repeated
                    the section heads below it ("definitions, common mistakes,
                    pro tips, and the formula") is gone; the reading ends on
                    one step to the CHECK tab instead. */}
                <GuidedLessonBody lesson={lesson} fold={LearnFold} />
                {hasCheck ? <TryCheckLine onPress={openCheck} /> : null}
              </View>
            </ScrollView>
          ) : null}
          <View style={mode === 'explore' ? styles.rackFill : styles.rackHidden}>
            <RackUnit
              stage={rack.stage}
              params={rack.params}
              initialParam={rack.initialParam}
              onHelp={rack.onHelp}
              active={mode === 'explore'}
            >
              {(api) => (
                <View style={styles.panel}>
                  {/* ONE collapsible for the entire well (owner 2026-08-23):
                      description + every teaching block + the lesson entry
                      collapse together, so once the text is read the well goes
                      quiet and the dock/stage own the screen. */}
                  {/* The first-move instruction stays OUTSIDE the disclosure
                      (house rule, design pass 2026-08-31): an instruction
                      inside a collapsed section is an instruction unread. */}
                  {/* H2: the large, spelled-out way into the walk, first in
                      the well (the header ⓘ is the other way in). */}
                  {walk ? <GuideMeButton walkId={walk.walk.id} /> : null}
                  {typeof rack.wellTop === 'function' ? rack.wellTop(api) : rack.wellTop}
                  <Text style={styles.caption}>{exploreCaption}</Text>
                  <CollapsibleSection title="LAB NOTES" keepMounted>
                    <Text style={styles.intro}>{intro}</Text>
                    {typeof children === 'function' ? children(api) : children}
                    {/* Guided-lesson entry lives at the BOTTOM (owner 2026-07-29). */}
                    <Pressable
                      style={styles.lessonRow}
                      onPress={openLesson}
                      accessibilityRole="button"
                      accessibilityLabel="Open the guided lesson"
                    >
                      <Text style={styles.lessonRowText}>ⓘ GUIDED LESSON — long-press any control for its own entry</Text>
                    </Pressable>
                    {/* SN-5: the notes end on one step to CHECK. Inside the
                        disclosure, so the open well gains nothing. */}
                    {hasCheck ? <TryCheckLine onPress={openCheck} /> : null}
                  </CollapsibleSection>
                </View>
              )}
            </RackUnit>
          </View>
        </>
      ) : (
        <ScrollLockCtx.Provider value={setScrollLocked}>
          <ScrollView contentContainerStyle={[styles.scroll, scrollPad]} scrollEnabled={!scrollLocked}>
            {mode === 'learn' ? (
              <View style={styles.panel}>
                {/* SN-5: the caption that repeated the section heads is gone
                    here too. No CHECK line: this (non-rack) branch draws no
                    CHECK view. */}
                <GuidedLessonBody lesson={lesson} fold={LearnFold} />
              </View>
            ) : null}

            {mode === 'explore' ? (
              <View style={styles.panel}>
                <Text style={styles.caption}>{exploreCaption}</Text>
                <CollapsibleSection title="DESCRIPTION">
                  <Text style={styles.intro}>{intro}</Text>
                </CollapsibleSection>
                {typeof children === 'function' ? children({ setScrollLocked }) : children}
              </View>
            ) : null}

            {/* Guided-lesson entry lives at the BOTTOM (owner 2026-07-29). */}
            <Pressable
              style={styles.lessonRow}
              onPress={openLesson}
              accessibilityRole="button"
              accessibilityLabel="Open the guided lesson"
            >
              <Text style={styles.lessonRowText}>ⓘ GUIDED LESSON — long-press any control for its own entry</Text>
            </Pressable>
          </ScrollView>
        </ScrollLockCtx.Provider>
      )}

      {/* Drag-editor reveal (Pillar B, plan §3) — legacy explore mode only. */}
      {!rack && mode === 'explore' && labCoach.visible && !lessonOpen ? (
        <CoachMark text="The controls are live — drag a slider and watch the lab respond" bottom={insets.bottom + 20} />
      ) : null}

      <GuidedLessonSheet visible={lessonOpen} lesson={lesson} onClose={() => setLessonOpen(false)} />
      {/* The guided walkthrough, EXPLORE only (H8: none on LEARN / CHECK). */}
      {walkOn && walk ? <WalkthroughHost binding={walk} session={walkSession} noticeBeside /> : null}
      {walkOpenerOn && walk ? (
        <WalkOpener
          binding={walk}
          session={walkSession}
          onGoExplore={() => {
            pickedTabRef.current = true;
            setScrollLocked(false);
            setMode('explore');
          }}
        />
      ) : null}
      </ScreenGuideHost>
    </View>
  );
}

/** One short step from the end of LEARN or of LAB NOTES to the CHECK tab
 *  (SN-5 from F7a EQ-05, beginner waves 2026-11-15; owner: "build waves 1
 *  thru 3", D62). Drawn in the CHECK tab's own blue. Only in a lab that has a
 *  CHECK tab. */
function TryCheckLine({ onPress }: { onPress: () => void }) {
  return (
    <Pressable style={styles.tryCheck} onPress={onPress} hitSlop={6} accessibilityRole="button" accessibilityLabel="Done here? Open the CHECK tab">
      <Text style={styles.tryCheckText}>Done here? Try CHECK ›</Text>
    </Pressable>
  );
}

/** PHONE SPEAKER OUTPUT tickbox — flips a readout between the reference (ideal)
 *  view and the speaker-output view (the signal after the low-frequency
 *  protective high-pass). The honesty control (§1.7): the filter is shown, never
 *  hidden. `sub` is an optional one-liner shown under the label. */
export function SpeakerOutputToggle({
  value,
  onChange,
  sub,
  title = 'PHONE SPEAKER OUTPUT',
}: {
  value: boolean;
  onChange: (v: boolean) => void;
  sub?: string;
  /** Override the tickbox title (e.g. "PHONE SPEAKER OUTPUT (REALITY)"). */
  title?: string;
}) {
  return (
    <Pressable
      style={styles.spkToggle}
      onPress={() => onChange(!value)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: value }}
      aria-checked={value}
      accessibilityLabel={title}
    >
      <View style={[styles.spkBox, value && styles.spkBoxOn]}>
        {value ? <Text style={styles.spkCheck}>✓</Text> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.spkLabel, value && styles.spkLabelOn]}>{title}</Text>
        {sub ? <Text style={styles.spkSub}>{sub}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  // header / back / title / subtitle now live in kit/LabNavBar's LabHeader.
  headerAction: { marginLeft: 8 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerPlay: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    borderColor: '#3a3a44',
    backgroundColor: '#17171c',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerPill: {
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    borderColor: 'rgba(255,198,77,.6)',
    backgroundColor: '#17171c',
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerPillText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: colors.amber },
  headerPlayOn: { borderColor: 'rgba(255,198,77,.8)', backgroundColor: '#1a1409' },
  headerPlayWrap: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  headerPlayRing: { position: 'absolute', width: 38, height: 38, borderRadius: 19, borderWidth: 3 },
  headerPlayPressed: { transform: [{ scale: 0.88 }], backgroundColor: '#23232b' },
  headerPlayOff: { opacity: 0.35 },
  headerPlayGlyph: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, color: colors.textSecondary, marginLeft: 2 },
  headerPlayGlyphOn: { color: colors.amber, marginLeft: 0 },

  scroll: { padding: 16, paddingTop: 12, paddingBottom: 28, gap: 14 },
  intro: { fontFamily: fonts.barlowRegular, fontSize: 14.5, lineHeight: 21, color: colors.textSecondary },

  tabRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 4 },
  guestNote: { marginHorizontal: 16 },
  tab: {
    flex: 1,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#131316',
    paddingVertical: 9,
    alignItems: 'center',
  },
  tabText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: colors.textSecondary },

  panel: { gap: 12 },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19, color: colors.textSub },
  // Rack mode: the frame fills the shell; hidden (not unmounted) during LEARN.
  rackFill: { flex: 1 },
  rackHidden: { display: 'none' },
  /** SN-5: "Done here? Try CHECK ›", in the CHECK tab's blue. */
  tryCheck: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  tryCheckText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: MODE_COLORS.check },

  section: { borderRadius: 10, borderWidth: 1, borderColor: '#232329', backgroundColor: '#101014' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 },
  sectionHeadMain: { flexDirection: 'row', alignItems: 'center', gap: 8, flexGrow: 1, paddingVertical: 11, minHeight: 44 },
  sectionHelpBtn: { minWidth: 44, minHeight: 44, alignItems: 'flex-end', justifyContent: 'center' },
  sectionCaret: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, color: colors.amber, width: 12 },
  sectionTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 11.5, letterSpacing: 1.3, color: colors.textSecondary, flexGrow: 1 },
  sectionHelp: { fontFamily: fonts.barlowMedium, fontSize: 14, color: colors.textSub },
  sectionBody: { paddingHorizontal: 12, paddingBottom: 12, gap: 10 },
  sectionBodyCollapsed: { height: 0, overflow: 'hidden' },

  lessonRow: {
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#131316',
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 4,
  },
  lessonRowText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.9, color: colors.textSecondary },

  placeholder: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#131316',
    padding: 20,
    alignItems: 'center',
  },
  placeholderText: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.4, color: colors.textSub },

  // LabChip
  chip: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#131316',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  chipCompact: { paddingHorizontal: 3, alignItems: 'center' },
  chipTextCompact: { letterSpacing: 0.3, textAlign: 'center' },
  chipSelected: { borderColor: 'rgba(255,198,77,.65)', backgroundColor: '#1a1409' },
  chipText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 0.8, color: colors.textSecondary },
  chipTextSelected: { color: colors.amber },
  chipPhotoHint: { fontSize: 9 },

  // PHONE SPEAKER OUTPUT tickbox
  spkToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2c2c33',
    backgroundColor: '#131316',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  spkBox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#3a3a44',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spkBoxOn: { borderColor: colors.amber, backgroundColor: 'rgba(255,198,77,.15)' },
  spkCheck: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, color: colors.amber, marginTop: -1 },
  spkLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: colors.textSecondary },
  spkLabelOn: { color: colors.amber },
  spkSub: { fontFamily: fonts.barlowRegular, fontSize: 11.5, lineHeight: 15, color: colors.textSub, marginTop: 1 },
});
