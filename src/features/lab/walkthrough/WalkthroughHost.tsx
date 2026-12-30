/**
 * WalkthroughHost — the guided walkthrough on a lab page (owner plan
 * 2026-11-29; wave 0 = the Delay lab's EXPLORE page).
 *
 * Mounted by LabShell INSIDE the ScreenGuideHost, on the EXPLORE tab only (H8:
 * none on LEARN / CHECK). It draws in the screen's own tree, never a native
 * Modal (the Screen Guide's reasons: the spots it lights are measured with
 * measureInWindow in the same window; the Low-Light wash reaches it; no
 * Modal-on-Modal).
 *
 *   WHEN (H3, plan 4.7): it takes the page's first-visit slot from the
 *     ScreenGuideHost (useScreenGuideTakeover), so it obeys every gate the
 *     intro card obeys — focus, Low-Light / kill switch, the lab term popup
 *     (whose words it CARRIES on its first card), an open popup, the page's
 *     hold, work already under way — and today's intro card does not also
 *     show. Its own store (walkthroughStore) says whether it is owed: once per
 *     device, resumed once (H5); a failed read auto-starts nothing.
 *   DIM (owner ruling 2026-11-29): the WHOLE screen dims except what is in
 *     focus — on a Tour card the element explained; on a Try step the control
 *     AND the exact part of the display to watch; on a NOTICE what to notice.
 *     The dim never takes a touch (pointerEvents="none"): every control still
 *     works, and the header, HOME and BACK stay live. Dock keys also get the
 *     `walkDim` look (never `locked`). Low-Light: outlines, no extra black.
 *   CARD (H1, H9, H10): the rolling card; SKIP and ✕ everywhere; NEXT only on
 *     Tour cards, NEEDS SOUND notices and a DO that cannot be done now; after
 *     WALK_IDLE_MS idle, "Skip this step ›" and (where the page can set it)
 *     "Show me", which moves the control through the page's own setter.
 *   GUIDE ME (H2): the header ⓘ opens GuideMeMenu (from the start, jump to any
 *     step, EXPLAIN THIS SCREEN); the big button on the page does the first.
 */
import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { AccessibilityInfo, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../../../theme/tokens';
import { devBypass } from '../../../config/devMode';
import { useBackWhileFocused } from '../../../lib/useBackWhileFocused';
import { runSoon } from '../../../lib/afterInteractions';
import { confirmDialog } from '../../../lib/confirm';
import { useDecorativeMotion } from '../../settings/decorativeMotion';
import { useLowLight } from '../../settings/lowLight';
import {
  finishCarriedLabTerm,
  labTermSignalId,
  setIntroCardOwed,
  setLabTermCarrier,
  setScreenWork,
  type CarriedLabTerm,
} from '../../intro/screenIntros';
import { screenIntroBusyId, setScreenIntroCardBusy } from '../screenGuide/screenIntroCardStore';
import { GuideRegionScope, measureGuideRegion, measureView, type GuideRegionKey, type GuideScope } from '../screenGuide/guideRegions';
import { useScreenGuideTakeover, type ScreenGuideTakeoverHandlers } from '../screenGuide/ScreenGuide';
import { SCREEN_INTRO_TEXT, SCREEN_INTRO_WALK_NOTE } from '../screenGuide/types';
import { leafHolds, ruleLeaves, ruleParams, ruleShowable, showMePlan } from './evaluate';
import { showMeAlreadyRight } from './evaluate';
import { controlName, paramControl, touchSpots, watchSpots, TOUCH_HOLD_MS } from './touch';
import { cardTapTargets, laneHintFor, ownTray, pulseTargets, usedName, type TapContext } from './tapTargets';
import { focusKeys, list, resolveAnchor, viewAnchors, type Resolved } from './spots';
import { cardAsks, leadAfterFirst, noticeRequires, noticeStepOf, stepBlockedReason, stepUnblockedHolds, unmetRequires } from './requires';
import { sliderLanding } from './sliderLanding';
import { createDoneGate, DONE_FLASH_MS, doneAnnouncement, listenButton, NEXT_TASK_LIGHT_MS, nextTaskLabel, nextTaskLit, SEGUE_TEXT, type DoneGate } from './segue';
import { offPage, RevealCard, ScreenFrame, useWalkRevealAttach } from './pageReveal';
import { tallerThanScreen, useWalkPageHeight } from './pageReveal';
import { ATTENTION_PULSE_MS, usePulseStyle } from '../attentionPulse';
import { createWalkRunner, rowWords, walkItems, type WalkRunner, type WalkView } from './flow';
import { inRackWell } from './wellAnchors';
import { CARD_GAP, CARD_MIN_H, cardKeepOut, clipRect, compactHeight, dimPanes, firstSentence, glassRect, NO_FULL_CARD, noteFullCard, overlaps, padRect, placeCard, placeHeights, settleHeight, spotLeadsToTap, TAP_PAD, type CardSlot, type Rect } from './layout';
import { GuideMeMenu } from './GuideMeKey';
import { getRackLane, onWalkStartRequest, onWalkUse, requestRackTrayClose, setRowUnderCard, setWalkFocus, setWalkHandoff, setWalkUp, takeWalkHandoff, useLockedTaps, useRackDrag, useRackFull, useRackLane, useRackTray } from './walkFocus';
import { autoStartFrom, markWalkAt, markWalkEnded, useWalkEntry } from './walkthroughStore';
import { WALK_IDLE_MS, type AnchorId, type DoneRule, type WalkBinding, type WalkStep } from './types';
import { laneForDone, laneOf, requestLane } from './laneRequest';

/** About 62 % black (plan 4.3: 60–65 %): the bright spots lead, the rest stays readable. */
const DIM = 'rgba(0,0,0,0.62)';
/** How often the lit spots are measured again while a card is up: they move
 *  when the well scrolls, a tray opens, the display folds, the phone turns. */
const REMEASURE_MS = 350;
/**
 * The rolling card (H1) folds the step just done's NOTICE away once the
 * student starts on the next DO: a key or the lane used at least
 * NOTICE_KEEP_USE_MS after the flip, or any change NOTICE_KEEP_CHANGE_MS
 * after it (a drag that finished the step keeps sending values for a moment).
 * Until then it stays, so it is read.
 */
const NOTICE_KEEP_USE_MS = 900;
const NOTICE_KEEP_CHANGE_MS = 3000;
/**
 * A key or lane use only counts toward folding the NOTICE when a value really
 * changes within this time of it. A tap that changes nothing ("+" at the end of
 * a slider, a key that only opens its row) never folds it (Pixel 2026-12-15:
 * one tap too many at CENTER 5.0 ms hid Flanger's step 2 NOTICE unread).
 */
const NOTICE_USE_LINK_MS = 1500;
/** After a finger lifts from the slider, the wait before it lands on the asked value (sliderLanding.ts). */
const SLIDER_LAND_MS = 60;
/** "Show me": the pause between two moves, and a glide's length. */
const SHOW_GAP_MS = 750;
const SHOW_GLIDE_MS = 480;
const SHOW_GLIDE_STEPS = 8;

/** The card's words that are the engine's own (not the lab's steps). */
export const WALK_TEXT = {
  skip: 'SKIP',
  next: 'NEXT ›',
  back: '‹ BACK',
  done: 'DONE',
  skipStep: 'Skip this step ›',
  showMe: 'Show me',
  notice: 'NOTICE',
  why: 'WHY',
  needsSound: 'NEEDS SOUND',
  /** The end card (owner 2026-12-04: "there is no conclusion to the walk through stating it is complete"). */
  freePlay: '✓ GUIDE COMPLETE',
  displayHidden: 'The display is hidden: tap ▾ SHOW DISPLAY under the readouts to see it.',
  /** `lane:<name>` while the lane drives something else. */
  /** No "first" here (owner 2026-12-04: "THERE CAN ONLY BE ONE FIRST TIME!! in the instructions"): a card's
   *  lead line may already open with "First, …". */
  laneHint: (label: string) => `Tap ${label} to put it on the slider.`,
  nextHint: 'Tap NEXT › to go on.',
  /** Another key's tray covers a control this step needs (never auto-closed). */
  trayCovers: (label: string) => `Close the ${label} tray (its ✕) to reach this step’s control.`,
  /** The opening card on LEARN (a walk lab's first visit lands there). */
  startOnExplore: 'START ›',
  /** SKIP's confirmation (owner 2026-11-29: the "run it again" line lives here and on the end card). */
  skipTitle: 'Skip the guide?',
  skipYes: 'SKIP GUIDE',
  skipNo: 'KEEP GOING',
  /** More of the NOTICE / WHY than the card has room for (owner 2026-11-29:
   *  "really difficult to scroll and read"): a button that OPENS the card to
   *  its full size, never a tiny scroll window; SHOW LESS puts it back. */
  more: '▾ READ MORE',
  less: '▴ SHOW LESS',
  /** Under a card's scrolling words while there are more below (owner 2026-12-04: "the full guided should
   *  always be available to read. make it scroll if necessary."). Words, not a button: the student scrolls. */
  moreBelow: '▾ SCROLL FOR MORE',
} as const;

/** The step label: its number, never "N of total" (owner rule). `done`:
 *  'done' = really done; 'passed' = moved on with NEXT (its NOTICE still
 *  shows, without a ✓ the student did not earn). */
export function walkStepLabel(n: number, done: false | 'done' | 'passed' = false): string {
  if (done === 'done') return `✓ STEP ${n} DONE`;
  if (done === 'passed') return `STEP ${n} · ${WALK_TEXT.notice}`;
  return `STEP ${n}`;
}

// resolveAnchor / viewAnchors live in spots.ts (pure: the placement ratchet
// imports them); re-exported here for the screens that already import them.
export { resolveAnchor, viewAnchors };


type Lit = { rect: Rect; hard: boolean; key: string; touch?: boolean };
/** `taps`: where each of the card's tap targets is on screen right now. */
type Layout = {
  W: number;
  H: number;
  tabsBottom: number;
  lit: Lit[];
  taps: Lit[];
  /** The dock and the slider lane: the card never sits on them. */
  blocks: Rect[];
  /** The readout / display parts of the controls this card names. */
  watch: Rect[];
  /** Parts this tour card hides completely (TourCard.hide). */
  hidden: Rect[];
  displayMissing: boolean;
  coveredBy: string | null;
  avoid: Rect | null;
  /** The card this was measured for (cardKey): a card is never PLACED from
   *  another card's layout (engine gap A, 2026-11-29: on NEXT the new card
   *  was placed from the last card's spots and tap targets for a moment). */
  forKey: string;
};

const sameRects = (a: readonly Rect[], b: readonly Rect[]) =>
  a.length === b.length && a.every((r, i) => Math.abs(r.x - b[i].x) < 1 && Math.abs(r.y - b[i].y) < 1 && Math.abs(r.w - b[i].w) < 1 && Math.abs(r.h - b[i].h) < 1);

function sameLits(a: Lit[], b: Lit[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((l, i) => {
    const m = b[i];
    return l.key === m.key && !!l.touch === !!m.touch && Math.abs(l.rect.x - m.rect.x) < 1 && Math.abs(l.rect.y - m.rect.y) < 1 && Math.abs(l.rect.w - m.rect.w) < 1 && Math.abs(l.rect.h - m.rect.h) < 1;
  });
}

function sameLayout(a: Layout | null, b: Layout): boolean {
  if (!a) return false;
  if (a.forKey !== b.forKey) return false;
  if (a.W !== b.W || a.H !== b.H || a.tabsBottom !== b.tabsBottom || a.displayMissing !== b.displayMissing || a.coveredBy !== b.coveredBy) return false;
  if (JSON.stringify(a.avoid) !== JSON.stringify(b.avoid)) return false;
  return sameLits(a.lit, b.lit) && sameLits(a.taps, b.taps) && sameRects(a.blocks, b.blocks) && sameRects(a.watch, b.watch) && sameRects(a.hidden, b.hidden);
}

/** Where a card's tap targets are now: each one on screen (clipped to the
 *  root; a spot in the reading well only where the well shows it). */
async function measureTaps(
  targets: readonly AnchorId[],
  lane: string | null,
  glass: Record<string, Resolved['box']> | undefined,
  root: Rect,
  wellR: Rect | null,
  /** A region that is no part of the host's frame (pageReveal.tsx offPage): never measured. */
  off?: (region: string) => boolean,
  /** On a scrolling page: only that page's own views answer (guideRegions.ts GuideRegionScope). */
  scope: GuideScope = null,
): Promise<Lit[]> {
  const out: Lit[] = [];
  for (const a of targets) {
    const r = resolveAnchor(a, lane, glass);
    if (!r) continue;
    if (off?.(r.region)) continue;
    const w = await measureGuideRegion(r.region, scope);
    if (!w) continue;
    let m: Rect | null = { x: w.x - root.x, y: w.y - root.y, w: w.w, h: w.h };
    if (r.box) m = glassRect(m, r.box);
    if ((r.region === 'guideMe' || inRackWell(r.region)) && wellR) {
      const y0 = Math.max(m.y, wellR.y);
      const y1 = Math.min(m.y + m.h, wellR.y + wellR.h);
      m = y1 - y0 >= 4 ? { x: m.x, y: y0, w: m.w, h: y1 - y0 } : null;
    }
    const c = m ? clipRect(m, root.w, root.h) : null;
    if (c) out.push({ rect: padRect(c, TAP_PAD), hard: true, key: a });
  }
  return out;
}

/** The rule's params the page says cannot be used now (▶ on the web). */
function blockedReason(rule: DoneRule | undefined, blocked: WalkBinding['blocked']): string | null {
  if (!rule || !blocked) return null;
  for (const r of ruleLeaves(rule)) {
    const name = 'param' in r ? r.param : 'state' in r ? r.state : null;
    if (name && blocked[name]) return blocked[name];
  }
  return null;
}

export function WalkthroughHost({
  binding,
  session,
  noticeBeside = false,
}: {
  binding: WalkBinding;
  session?: string;
  /**
   * How a done card with a NOTICE is placed on a short phone (owner 2026-12-20, "Yes, those labs only"):
   *   off (the default: Grounding, Safety, Electronics) = his N16 answer, the 11-29 rule: the card may cover the
   *     readout strip and its fixed words never give way to a scroll;
   *   on (LabShell: the effects labs) = the Pixel walk's P-B / L-D / D-A / Ph-A fixes: the NOTICE stays whole, the
   *     next task's words scroll, and the card sits beside the readouts the NOTICE names.
   */
  noticeBeside?: boolean;
}) {
  const { walk, state: pageState, setters, blocked } = binding;
  // On a page that scrolls, the page follows its scroll so each new card can be brought into view (pageReveal.tsx).
  const pageScrolls = useWalkRevealAttach();
  // …and how tall the part of that page on screen is: a card about a part TALLER than that goes above the part,
  // so the page shows the part's top (owner 2026-12-15, E6; revealDelta.ts tallerThanScreen). Null on a rack page.
  const pageH = useWalkPageHeight();
  // …and there the guide measures only that page's own views: never the dock or the slider of a rack left mounted
  // on the screen underneath (guideRegions.ts; Pixel 7 Pro 2026-12-15, the card and the page chased each other).
  const regionScope = useContext(GuideRegionScope);
  // H1: a LOCKED key's tap reaches the walk as `event:lockedtap:<name>`
  // (walkFocus noteLockedTap), merged into what the page reports.
  const lockedTaps = useLockedTaps();
  const state = useMemo(() => (Object.keys(lockedTaps).length ? { ...pageState, ...lockedTaps } : pageState), [pageState, lockedTaps]);
  const bypass = devBypass('alwaysShowIntros');
  const entry = useWalkEntry(walk.id);
  const autoAt = entry === 'loading' || entry === 'unreadable' ? null : autoStartFrom(entry, walk.version);
  const seen: 'loading' | 'unreadable' | boolean =
    entry === 'loading' ? 'loading' : entry === 'unreadable' ? 'unreadable' : bypass ? false : autoAt == null;

  const stateRef = useRef(state);
  stateRef.current = state;
  const runnerRef = useRef<WalkRunner | null>(null);
  // HANDOFF (owner 2026-11-29, one first-visit surface): the LEARN tab's
  // opening card was this walk's first card; the walk carries on here at
  // once, from the very first frame (no gate, no wait: the student tapped).
  const handoffDone = useRef(false);
  const [handoffAt] = useState(() => takeWalkHandoff(walk.id, session));
  if (!handoffDone.current) {
    handoffDone.current = true;
    if (handoffAt != null) runnerRef.current = createWalkRunner(walk, state, handoffAt, { deferDone: true });
  }
  // THE BEAT (segue.ts): a DO is judged on finger lift, and the card waits a
  // moment before it changes.
  const gateRef = useRef<DoneGate | null>(null);
  if (!gateRef.current) gateRef.current = createDoneGate(() => runnerRef.current);
  const [tick, setTick] = useState(0);
  const bump = useCallback(() => setTick((t) => t + 1), []);
  const [running, setRunning] = useState(handoffAt != null);
  const [term, setTermState] = useState<CarriedLabTerm | null>(null);
  const termRef = useRef<CarriedLabTerm | null>(null);
  const setTerm = useCallback((t: CarriedLabTerm | null) => {
    termRef.current = t;
    setTermState(t);
  }, []);
  const [menu, setMenu] = useState<{ explain: () => void } | null>(null);
  /** The one resume this showing is (H5), for the store. */
  const resumedRef = useRef(false);

  const end = useCallback(
    (how: 'done' | 'skipped' | 'left') => {
      if (!runnerRef.current) return;
      runnerRef.current = null;
      setRunning(false);
      const t = termRef.current;
      if (t) finishCarriedLabTerm(t.key);
      setTerm(null);
      if (how !== 'left' && !bypass) void markWalkEnded(walk.id, walk.version, how);
    },
    [bypass, walk.id, walk.version, setTerm],
  );
  const endRef = useRef(end);
  endRef.current = end;

  const start = useCallback(
    (at: number, carried: CarriedLabTerm | null, resumed: boolean) => {
      runnerRef.current = createWalkRunner(walk, stateRef.current, at, { deferDone: true });
      gateRef.current?.reset();
      resumedRef.current = resumed;
      setTerm(carried);
      setMenu(null);
      setRunning(true);
      bump();
    },
    [walk, bump, setTerm],
  );

  // The first-visit slot and the ⓘ key (H2, H3).
  const handlers = useRef<ScreenGuideTakeoverHandlers>({ present: () => {}, onKey: () => {} });
  handlers.current = {
    present: (carried) => {
      // Already running (a handoff from LEARN, GUIDE ME): never a second start.
      if (runnerRef.current) return;
      const at = bypass ? 0 : (autoAt ?? 0);
      const isResume = !bypass && entry !== 'loading' && entry !== 'unreadable' && entry?.s === 'partial' && entry.v >= walk.version;
      start(at, carried, isResume);
    },
    onKey: (explain) => setMenu({ explain }),
  };
  useScreenGuideTakeover(`walk:${walk.id}`, seen, handlers);

  // The big GUIDE ME STEP BY STEP button on the page.
  useEffect(() => onWalkStartRequest(walk.id, () => start(0, null, false)), [walk.id, start]);

  const runner = runnerRef.current;
  const view = running && runner ? runner.view() : null;
  const at = view?.at ?? -1;
  /** Which card is up: a new card (or its NOTICE folding) is a new key. */
  const cardKey = view ? `${view.kind}:${at}:${(view.kind === 'do' || view.kind === 'free') && view.notice ? view.notice.n : ''}` : '';

  // The store: what really showed (never under the dev bypass).
  useEffect(() => {
    if (!running || at < 0 || bypass) return;
    const items = runnerRef.current?.items;
    if (items && items[at]?.kind === 'free') void markWalkEnded(walk.id, walk.version, 'done');
    else void markWalkAt(walk.id, walk.version, at, resumedRef.current);
  }, [running, at, bypass, walk.id, walk.version]);

  // The carried term rides only on the first card; leaving it reads it.
  const viewKind = view?.kind;
  useEffect(() => {
    if (term && viewKind && viewKind !== 'intro') {
      finishCarriedLabTerm(term.key);
      setTerm(null);
    }
  }, [term, viewKind, setTerm]);
  const [carrierId] = useState(labTermSignalId);
  useLayoutEffect(() => {
    setLabTermCarrier(carrierId, term ? 'ready' : 'none');
    return () => setLabTermCarrier(carrierId, 'none');
  }, [carrierId, term]);

  // While up: every other first-open popup waits (setIntroCardOwed), the ⓘ
  // hint waits, and the arrival Sound Safety ask / term popup never open over
  // it (setScreenWork). A ▶ the student taps still asks (a deliberate act).
  const [busyId] = useState(screenIntroBusyId);
  const [signalId] = useState(labTermSignalId);
  useLayoutEffect(() => {
    setIntroCardOwed(signalId, running);
    setScreenIntroCardBusy(busyId, running);
    setScreenWork(signalId, running);
    setWalkUp(running);
    return () => {
      setIntroCardOwed(signalId, false);
      setScreenIntroCardBusy(busyId, false);
      setScreenWork(signalId, false);
      setWalkUp(false);
    };
  }, [running, busyId, signalId]);

  // Leaving the page mid-walk: progress stays where it was (resume once).
  // G4 (Gate builder 2026-11-30: the card vanished mid-walk, store still
  // "partial"): when this host unmounts while the walk runs but the lab visit
  // goes on (a tab switch to LEARN / CHECK and back, a re-layout that remounts
  // the host), the walk hands itself over to the next host of the SAME visit
  // (the `session`), which carries on at the same card — exactly the LEARN
  // opener's handoff. Before, the screen's first-visit slot was already used,
  // so nothing restarted it and the card was simply gone. A new visit has a
  // new session and takes nothing.
  const walkIdRef = useRef(walk.id);
  walkIdRef.current = walk.id;
  const sessionRef = useRef(session);
  sessionRef.current = session;
  useEffect(
    () => () => {
      const r = runnerRef.current;
      const visit = sessionRef.current;
      if (r && visit != null && r.view().kind !== 'free') setWalkHandoff({ walkId: walkIdRef.current, session: visit, at: r.at() });
      endRef.current('left');
    },
    [],
  );

  // ── the page reported a change: check the step (after every change) ──
  const [idle, setIdle] = useState(false);
  const lastActRef = useRef(Date.now());
  const flipAtRef = useRef(0);
  const poke = useCallback(() => {
    lastActRef.current = Date.now();
    setIdle(false);
  }, []);
  // TOUCH LIGHTS (owner 2026-11-29, touch.ts): whatever control the student
  // touches lights up with its readout and display part, at once, while the
  // finger is down and TOUCH_HOLD_MS after the last change.
  const [touched, setTouched] = useState<readonly AnchorId[]>([]);
  const touchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragging = useRackDrag();
  const draggingRef = useRef(dragging);
  draggingRef.current = dragging;
  const scheduleTouchOff = useCallback(() => {
    if (touchTimer.current) clearTimeout(touchTimer.current);
    touchTimer.current = setTimeout(function off() {
      if (draggingRef.current) {
        touchTimer.current = setTimeout(off, TOUCH_HOLD_MS);
        return;
      }
      touchTimer.current = null;
      setTouched([]);
    }, TOUCH_HOLD_MS);
  }, []);
  const lightTouch = useCallback(
    (names: readonly string[]) => {
      const spots = new Set<AnchorId>();
      for (const n of names) for (const a of touchSpots(walk, n)) spots.add(a);
      if (!spots.size) return;
      setTouched((prev) => {
        const all = new Set<AnchorId>([...prev, ...spots]);
        return all.size === prev.length ? prev : [...all];
      });
      scheduleTouchOff();
    },
    [walk, scheduleTouchOff],
  );
  useEffect(() => {
    if (!dragging && touched.length) scheduleTouchOff();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragging]);
  useEffect(
    () => () => {
      if (touchTimer.current) clearTimeout(touchTimer.current);
    },
    [],
  );
  // The controls used since this card came up: a tap target nothing in the
  // step's rule speaks about stops pulsing once used (tapTargets.ts).
  const [used, setUsed] = useState<ReadonlySet<string>>(() => new Set());
  const noteUsed = useCallback((names: readonly string[]) => {
    setUsed((prev) => {
      const add = names.map(usedName).filter((n) => !prev.has(n));
      return add.length ? new Set([...prev, ...add]) : prev;
    });
  }, []);
  useEffect(
    () =>
      onWalkUse((name) => {
        poke();
        if (name) {
          lightTouch([name]);
          noteUsed([name]);
        }
        // Never folds the NOTICE by itself: the change it makes does (the effect below).
        lastUseAtRef.current = Date.now();
      }),
    [poke, bump, lightTouch, noteUsed],
  );
  const prevStateRef = useRef(state);
  /** When a key or the lane was last used (onWalkUse): a change soon after it is the student's own move. */
  const lastUseAtRef = useRef(0);
  /** The NOTICE on the card is replaced by its restore line (requires.ts). */
  const noticeHeldRef = useRef(false);
  const [doneFlash, setDoneFlash] = useState(0);
  /** ▶ ALREADY ON (flow.ts doneOnArrival): bumped when a DO reached forward is already done with the sound
   *  playing, so the effect below judges it at once (with the beat), as if the student had just tapped ▶. */
  const [arrival, setArrival] = useState(0);
  /** Inside the beat: the readouts that get the green ✓ (bezel anchors). */
  const [beat, setBeat] = useState<readonly string[] | null>(null);
  const beatTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const endBeatRef = useRef<() => void>(() => {});
  const endBeat = useCallback(() => {
    beatTimer.current = null;
    // A TIMER THAT FIRES EARLY (code audit 2026-12-08): JS timers can run a
    // millisecond before the wall-clock target, and tick() refuses before
    // `due`; with nothing to call it again the card froze in the beat. Re-arm
    // for what is left instead.
    const due = gateRef.current?.due();
    if (due != null && Date.now() < due) {
      beatTimer.current = setTimeout(() => endBeatRef.current(), due - Date.now() + 1);
      return;
    }
    setBeat(null);
    if (gateRef.current?.tick(Date.now())) {
      flipAtRef.current = Date.now();
      setDoneFlash((n) => n + 1);
      bump();
    }
  }, [bump]);
  endBeatRef.current = endBeat;
  useEffect(
    () => () => {
      if (beatTimer.current) clearTimeout(beatTimer.current);
    },
    [],
  );
  useEffect(() => {
    // A value changed (a tray pick, a toggle, a drag, Show me): light its control.
    const before = prevStateRef.current;
    prevStateRef.current = state;
    let valueMoved = false;
    if (before !== state && runnerRef.current) {
      const changed = Object.keys({ ...before, ...state }).filter((k) => !Object.is(before[k], state[k]));
      valueMoved = changed.length > 0;
      if (changed.length) {
        const names = changed.map((k) => paramControl(walk, k));
        lightTouch(names);
        noteUsed(names);
      }
    }
    const r = runnerRef.current;
    const g = gateRef.current;
    if (!r || !g) return;
    poke();
    // Judged only once the finger is off the slider (never mid-drag).
    const was = r.view();
    const passedBefore = r.passed().length;
    const res = g.change(state, draggingRef.current, Date.now());
    // SEQ PROGRESS moved (a seq passed one more value): the pulse moves on now.
    if (r.passed().length !== passedBefore) bump();
    if (res === 'done') {
      // THE BEAT: the change stays in view, lit, its readout with a green ✓. Then the card changes.
      // NO VIBRATION TICK (owner 2026-12-05: "each guide step creates and audibe deep click sound"; heard with
      // sound off too: the motor's thump on every finished step).
      const params = was.kind === 'do' && was.step.done ? ruleParams(was.step.done) : [];
      const names = [...new Set(params.map((p) => paramControl(walk, p)))];
      lightTouch(names);
      setBeat(names.map((n) => `bezel:${n}`));
      if (beatTimer.current) clearTimeout(beatTimer.current);
      beatTimer.current = setTimeout(endBeat, Math.max(0, (g.due() ?? Date.now()) - Date.now()));
    } else if (res === 'none' && !noticeHeldRef.current && Date.now() - flipAtRef.current >= NOTICE_KEEP_CHANGE_MS && r.dropNotice()) {
      bump();
    } else if (
      res === 'none' &&
      valueMoved &&
      Date.now() - lastUseAtRef.current < NOTICE_USE_LINK_MS &&
      !noticeHeldRef.current && Date.now() - flipAtRef.current >= NOTICE_KEEP_USE_MS &&
      r.dropNotice()
    ) {
      // The student's own key or lane changed a value: the next DO has begun.
      bump();
    }
    // NOTICE PRECONDITIONS (requires.ts): while the NOTICE waits for its
    // restore, it never folds away; the moment it comes back it counts as new,
    // so it stays up to be read.
    const v = r.view();
    const ns = noticeStepOf(v);
    // THE HAND-OFF (requires.ts noticeRequires): never held by a value the
    // next task itself asks the student to change.
    const held = ns ? unmetRequires(noticeRequires(v), state).length > 0 : false;
    if (held || noticeHeldRef.current) flipAtRef.current = Date.now();
    noticeHeldRef.current = held;
    // `dragging`: the finger lifting is a change to judge.
  }, [state, dragging, arrival, poke, bump, lightTouch, noteUsed, walk, endBeat]);

  // A SLIDER LET GO CLOSE TO THE ASKED VALUE LANDS ON IT (owner 2026-12-30; sliderLanding.ts). A moment after the
  // finger lifts, so the page has reported the value it let go at. The move it makes is judged like any other.
  const settersRef = useRef(setters);
  settersRef.current = setters;
  const wasDragging = useRef(false);
  useEffect(() => {
    const lifted = wasDragging.current && !dragging;
    wasDragging.current = dragging;
    if (!lifted) return undefined;
    const t = setTimeout(() => {
      const r = runnerRef.current;
      if (!r || draggingRef.current || r.pending()) return;
      const to = sliderLanding({ walk, view: r.view(), state: stateRef.current, lane: getRackLane(), passed: r.passed(), setters: settersRef.current });
      if (to) settersRef.current[to.param]?.set(to.value);
    }, SLIDER_LAND_MS);
    return () => clearTimeout(t);
  }, [dragging, walk]);

  // H9: idle on a DO step → "Skip this step ›" (+ "Show me").
  useEffect(() => {
    // The step changed (the beat's end, NEXT, skip, back, a jump): no beat left.
    gateRef.current?.reset();
    if (beatTimer.current) clearTimeout(beatTimer.current);
    beatTimer.current = null;
    setBeat(null);
    setIdle(false);
    lastActRef.current = Date.now();
    setUsed(new Set());
    // ▶ ALREADY ON (owner 2026-12-06): the step asks for ▶ and the sound is already playing: it counts now,
    // instead of the student's tap stopping the sound and a second tap starting it again.
    if (runnerRef.current?.doneOnArrival()) setArrival((n) => n + 1);
  }, [at, view?.kind]);
  // ── THE SEGUE (segue.ts) ──
  // DONE: a brief green border flash (motion on) or a steady green border
  // (motion off) on the finished task.
  const motionOk = useDecorativeMotion();
  const [flashOn, setFlashOn] = useState(false);
  useEffect(() => {
    if (!doneFlash || !motionOk) return undefined;
    setFlashOn(true);
    const t = setTimeout(() => setFlashOn(false), DONE_FLASH_MS);
    return () => clearTimeout(t);
  }, [doneFlash, motionOk]);
  // HANDOFF: the next task's controls light and pulse after the NOTICE has had
  // a moment (NEXT_TASK_LIGHT_MS), or at once when one of them is touched.
  const [touchedNext, setTouchedNext] = useState(false);
  const [lightTick, setLightTick] = useState(0);
  const nextNames = useMemo(() => {
    const v = view;
    if (!v || v.kind !== 'do' || !v.notice) return new Set<string>();
    return new Set([...list(v.step.anchor), ...(v.step.tapTargets ?? [])].map((a) => usedName(a)));
  }, [view]);
  const nextNamesRef = useRef(nextNames);
  nextNamesRef.current = nextNames;
  useEffect(() => {
    setTouchedNext(false);
    const wait = NEXT_TASK_LIGHT_MS - (Date.now() - flipAtRef.current);
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setLightTick((n) => n + 1), wait + 20);
    return () => clearTimeout(t);
  }, [doneFlash, at]);
  useEffect(
    () =>
      onWalkUse((name) => {
        if (name && nextNamesRef.current.has(usedName(name))) setTouchedNext(true);
      }),
    [],
  );
  // Free play after a NEEDS SOUND step finished with NEXT TASK ›: still
  // "✓ ALL TASKS DONE" (its NOTICE was read on the step's own card).
  const listenDoneRef = useRef(false);
  if (view?.kind === 'listen') listenDoneRef.current = view.done;
  else if (view && view.kind !== 'free') listenDoneRef.current = false;
  const isDo = view?.kind === 'do';
  // NO "Show me" UNDER NEXT TASK › (owner 2026-12-08, "Yes, fix it"): while a DONE card's NOTICE is up, the
  // student is reading, not stuck. The idle row ("Skip this step ›" + "Show me") waited only for the clock, so it
  // came up on the DONE card, pushed NEXT TASK › up and put "Show me" where NEXT TASK › had been: one tap did
  // the next step for the student. The idle clock now starts when the NOTICE folds away.
  const noticeUp = view?.kind === 'do' && view.notice != null;
  useEffect(() => {
    if (!noticeUp) lastActRef.current = Date.now();
  }, [noticeUp]);
  useEffect(() => {
    if (!isDo || idle || noticeUp) return undefined;
    const t = setInterval(() => {
      if (Date.now() - lastActRef.current >= WALK_IDLE_MS) setIdle(true);
    }, 1000);
    return () => clearInterval(t);
  }, [isDo, idle, at, noticeUp]);

  // Screen reader on: every DO also shows NEXT (plan 4.8). The web answers
  // "on" always, so it is not asked there.
  const [reader, setReader] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    let live = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .then((on) => {
        if (live) setReader(on);
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', (on: boolean) => setReader(on));
    return () => {
      live = false;
      sub?.remove?.();
    };
  }, []);

  // "Done. Notice: …" for the screen reader (plan 4.8).
  useEffect(() => {
    if (!doneFlash || Platform.OS === 'web') return;
    const v = runnerRef.current?.view();
    const n = v && (v.kind === 'do' || v.kind === 'free') ? v.notice : v && v.kind === 'listen' ? { step: v.step } : undefined;
    if (!n) return;
    const unmet = v ? unmetRequires(noticeRequires(v), stateRef.current) : [];
    AccessibilityInfo.announceForAccessibility(unmet.length ? `${doneAnnouncement(n.step)} ${unmet.map((u) => u.restore).join(' ')}` : doneAnnouncement(n.step));
  }, [doneFlash]);

  // ── where things are ──
  const focused = useIsFocused();
  const full = useRackFull();
  const lane = useRackLane();
  const trayOpen = useRackTray();
  const shown = running && focused && !full && !menu;
  // A NOTICE (or Tour line) waiting for its restore: the controls that bring
  // it back light and pulse first (requires.ts).
  // CARD ASKS (requires.ts cardAsks): each ask once (G2), nothing the page
  // says cannot be done now (▶ on the web).
  const rawAsks = view ? cardAsks(view, state, blocked) : null;
  // "Tap X if its settings are closed" only when X's row stood open as the line came up (flow.ts rowWords, C-A).
  // Remembered per line until the card changes, so the words never change under the reader as the row opens.
  const rowsAtLine = useRef<{ key: string; open: Map<string, boolean> }>({ key: '', open: new Map() });
  const lineKey = `${walk.id}:${view?.kind}:${at}`;
  if (rowsAtLine.current.key !== lineKey) rowsAtLine.current = { key: lineKey, open: new Map() };
  const say = (line: string) =>
    rowWords(line, (name) => {
      const seen = rowsAtLine.current.open;
      const k = `${name}|${line}`;
      if (!seen.has(k)) seen.set(k, trayOpen != null && (walk.labels?.[trayOpen] ?? trayOpen.toUpperCase()) === name);
      return seen.get(k) === true;
    });
  const asks = rawAsks
    ? {
        restore: rawAsks.restore ? { ...rawAsks.restore, lines: rawAsks.restore.lines.map(say) } : null,
        doNow: rawAsks.doNow ? { ...rawAsks.doNow, lead: rawAsks.doNow.lead.map(say), text: say(rawAsks.doNow.text) } : null,
      }
    : null;
  const restore = asks?.restore ?? null;
  // PRECONDITIONS (requires.ts stepDoNow): an unmet one leads the DO, and its
  // controls light and pulse first.
  // ONE "FIRST" PER STEP, EVEN AS THE CARD REWRITES ITSELF (requires.ts leadAfterFirst; owner 2026-12-05):
  // the line that led when the step opened is its one "First"; once the lead changes, it reads "Next, ".
  const rawDoNow = asks?.doNow ?? null;
  const stepKey = view?.kind === 'do' ? `${walk.id}:${at}` : '';
  const firstLeadRef = useRef<{ key: string; first: string | null; done: boolean }>({ key: '', first: null, done: false });
  const leadNow = rawDoNow?.lead[0] ?? null;
  if (firstLeadRef.current.key !== stepKey) firstLeadRef.current = { key: stepKey, first: leadNow, done: false };
  else if (!firstLeadRef.current.done && leadNow !== firstLeadRef.current.first) firstLeadRef.current.done = true;
  const firstDone = firstLeadRef.current.done;
  const doNow = useMemo(() => (rawDoNow ? { ...rawDoNow, lead: leadAfterFirst(rawDoNow.lead, firstDone) } : null), [rawDoNow, firstDone]);
  const restoreKey = [...new Set([...(restore?.tap ?? []), ...(doNow?.tap ?? [])])].join('|');
  const anchors = useMemo(
    () => (view ? [...new Set([...viewAnchors(view), ...(restoreKey ? (restoreKey.split('|') as AnchorId[]) : [])])] : []),
    [view, restoreKey],
  );
  // What this card's words tell the student to tap, in order (tapTargets.ts).
  // cardTapTargets: the restore's, the preconditions' and the words' own, all HARD keep-out.
  const tapKey = view ? cardTapTargets(walk, view, state, blocked).join('|') : '';
  const tapList = useMemo(() => (tapKey ? (tapKey.split('|') as AnchorId[]) : []), [tapKey]);
  const [turn, setTurn] = useState(0);
  // A value a step needs kept (its hint is showing): its control and readout
  // are lit with the card, so the student can put it back.
  const keepNames =
    view?.kind === 'do'
      ? (view.step.keep ?? [])
          .filter((k) => !ruleLeaves(k.rule).every((r) => leafHolds(r, state)))
          .flatMap((k) => ruleParams(k.rule).map((p) => paramControl(walk, p)))
      : [];
  const keepKey = keepNames.join('|');
  /** The open tray is this card's own (tapTargets.ts ownTray): HARD keep-out. */
  //  (A broken `keep` asks for its control too: "First, MIX needs to read …".)
  // WHILE A FINISHED STEP'S NOTICE IS UP, THE OPEN TRAY GIVES WAY (owner 2026-12-04, on "✓ STEP 2 DONE" at
  // phone size: "The text in the container is cutoff and does not scroll down to read it"). The card was
  // squeezed into the gap between the display (the NOTICE's spots, never covered) and the open SPEED tray (the
  // next task's own tray, never covered), and its NOTICE was cut. The NOTICE is what is read now and the
  // display is what it points at; the tray is not needed until the next task is started. So while the NOTICE
  // is on the card the tray is not the card's own (the give-up-first tier) and the card has room for the
  // whole NOTICE. NEXT TASK › folds the NOTICE away and the tray is clear again. (`noticeUp` is set above.)
  /** …and the same on the end card: nothing in a tray is needed once the guide is over. */
  // …UNLESS THE STUDENT OPENED THE NEXT TASK'S OWN ROW (owner 2026-12-30, Compression "STEP 1 DONE", NEXT TASK
  // "Tap SPEED": "speed menu does not open to select on first screen. on next screen it worked"). The row did open,
  // under the card. Opening it starts the next task, so the NOTICE folds away, as with NEXT TASK ›. A row left open
  // from the step before never does this, nor a key the next task does not name. A NOTICE waiting for its restore
  // stays, and the row is kept clear of it.
  const [openedRow, setOpenedRow] = useState<string | null>(null);
  const lastRow = useRef(trayOpen);
  useEffect(() => {
    const opened = trayOpen !== lastRow.current ? trayOpen : null;
    lastRow.current = trayOpen;
    if (!noticeUp || !trayOpen) setOpenedRow(null);
    else if (opened) setOpenedRow(opened);
  }, [trayOpen, noticeUp]);
  const nextRow =
    noticeUp && trayOpen != null && ownTray(walk, view, trayOpen, [...tapList, ...keepNames.map((n) => `key:${n}` as AnchorId)], state) ? trayOpen : null;
  const nextRowOpen = nextRow != null && openedRow === nextRow;
  // A row left open from the step before, now under this card: a tap on its key brings it out (walkFocus.ts).
  useEffect(() => {
    if (!shown || !nextRow || nextRowOpen) return undefined;
    setRowUnderCard({ name: nextRow, show: () => setOpenedRow(nextRow) });
    return () => setRowUnderCard(null);
  }, [shown, nextRow, nextRowOpen]);
  useEffect(() => {
    if (!nextRowOpen) return undefined;
    const t = setTimeout(() => {
      if (!noticeHeldRef.current && runnerRef.current?.dropNotice()) bump();
    }, Math.max(0, NOTICE_KEEP_USE_MS - (Date.now() - flipAtRef.current)));
    return () => clearTimeout(t);
  }, [nextRowOpen, bump]);
  const trayGivesWay = (noticeUp && !nextRowOpen) || view?.kind === 'free';
  const trayOwn = view && !trayGivesWay ? ownTray(walk, view, trayOpen, [...tapList, ...keepNames.map((n) => `key:${n}` as AnchorId)], state) : false;
  // A STEP SHOWS ONLY WHAT IT USES (owner 2026-12-08, Compression step 6): a row of settings left open that the
  // new step never names (its anchor, taps or keeps; a keep counts even when it already holds) is closed once,
  // as the step starts. The student may open it again.
  const trayCheckedFor = useRef('');
  useEffect(() => {
    if (!shown || !view || (view.kind !== 'do' && view.kind !== 'listen')) return;
    const key = `${view.kind}:${view.at}`;
    if (trayCheckedFor.current === key) return;
    trayCheckedFor.current = key;
    if (trayOpen && !ownTray(walk, view, trayOpen, [...tapList, ...keepNames.map((n) => `key:${n}` as AnchorId)])) requestRackTrayClose(trayOpen);
    // Only at the step's start: a tray opened later by the student stays open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, view?.kind, view?.at]);
  const resolved = useMemo(() => {
    const keep = keepKey ? keepKey.split('|').flatMap((n) => touchSpots(walk, n)) : [];
    const own = [...new Set([...anchors, ...keep])];
    const out = own.map((a) => resolveAnchor(a, lane, walk.glass)).filter((r): r is Resolved => r != null);
    // Touch lights: lit, never part of the card's placement.
    for (const a of touched) {
      if (own.includes(a)) continue;
      const r = resolveAnchor(a, lane, walk.glass);
      if (r) out.push({ ...r, touch: true });
    }
    // The open tray of a key this card explains, or whose chip it names (a
    // tap target, a precondition, a restore: tapTargets.ts trayNamed), is lit
    // with it and is HARD keep-out (its chips are what the student taps next).
    // A key just touched opens its tray: kept clear while the touch lasts.
    // (Not while a NOTICE or the end card is up: a tray kept clear only for the moment its key's touch light
    // lasts made the card land over the display and then jump down a second later.)
    if (trayOpen && !trayGivesWay && (trayOwn || out.some((r) => r.touch && r.keyName === trayOpen))) out.push({ key: 'tray', region: 'tray', hard: true });
    return out;
  }, [anchors, lane, walk, trayOpen, touched, keepKey, trayOwn, trayGivesWay]);
  // What lights when the controls this card names are touched (touch.ts): the
  // card keeps off those readout / display parts too (KEEP-OUT, below).
  const watchKey = useMemo(() => {
    const names = new Set<string>([
      ...resolved.filter((r) => r.keyName && !r.touch).map((r) => r.keyName as string),
      ...tapList.map((a) => controlName(a)).filter((n): n is string => n != null),
    ]);
    const own = new Set<string>(resolved.filter((r) => !r.touch).map((r) => r.key));
    return [...new Set([...names].flatMap((n) => watchSpots(walk, n)))].filter((a) => !own.has(a)).join('|');
  }, [resolved, tapList, walk]);
  const watchList = useMemo(() => (watchKey ? (watchKey.split('|') as AnchorId[]) : []), [watchKey]);
  // The slider this card or step is about is already on the lane when it
  // opens (owner 2026-12-01: "It should not require an extra click to open up
  // the slider"). Asked once per card; the rack waits for a lifted finger.
  // A LEAD LINE'S SLIDER COMES FIRST (owner 2026-12-04: a card read "First, drag the THRESH slider …" and,
  // under the DO, "Tap THRESH first to put it on the slider": two firsts, and the slider was not there). The
  // slider the card's first unmet ask needs (a precondition's lane, or a broken keep on a slider the step
  // names) is put on the lane; once that ask holds, the step's own slider follows.
  const leadLane =
    view?.kind === 'do'
      ? laneOf([
          ...(doNow?.tap ?? []),
          ...keepNames.filter((n) => (view.step.tapTargets ?? []).includes(`lane:${n}` as AnchorId)).map((n) => `lane:${n}`),
        ])
      : null;
  // THE SLIDER STAYS ON THE FINISHED STEP'S CONTROL WHILE ITS DONE CARD IS UP (Pixel walk 2026-12-15, C1,
  // Compression: at "STEP 5 DONE" the slider had already switched from RATIO to MAKEUP, so more "+" taps
  // finished step 6 and the guide said ALL TASKS DONE before the STEP 6 card ever showed). The next step's
  // slider comes when its card does (NEXT TASK, or a change that folds the NOTICE). A done step with no
  // slider of its own asks for none: the slider stays as the student left it. A step with two sliders keeps
  // the one moved last (laneForDone, G1-4), read when the card comes up, never re-asked as the lane changes.
  const doneCard = view && (view.kind === 'do' || view.kind === 'free') && view.notice?.done ? view.notice.step : null;
  const laneWanted = doneCard
    ? laneOf([...(restore?.tap ?? []), ...list(doneCard.anchor), ...(doneCard.tapTargets ?? [])])
    : leadLane ?? (view?.kind === 'tour' ? laneOf(list(view.card.anchor)) : view?.kind === 'do' || view?.kind === 'listen' ? laneOf(list(view.step.anchor)) : null);
  useEffect(() => {
    const lane = doneCard
      ? laneForDone(restore?.tap ?? [], [...list(doneCard.anchor), ...(doneCard.tapTargets ?? [])], getRackLane())
      : laneWanted;
    if (lane) requestLane(lane);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardKey, laneWanted]);
  // TourCard.hide (owner 2026-12-01): parts covered completely while this card is up.
  const hideKey = view?.kind === 'tour' ? (view.card.hide ?? []).join('|') : '';
  const hideList = useMemo(() => (hideKey ? (hideKey.split('|') as AnchorId[]) : []), [hideKey]);
  const lowLight = useLowLight();
  // The dock keys this card explains keep their normal look.
  useEffect(() => {
    if (!shown || !view) {
      setWalkFocus(false);
      return;
    }
    if (view.kind === 'free' || anchors.includes('dock')) {
      setWalkFocus(false);
      return;
    }
    // VEILED (owner 2026-12-08, Compression step 4: MAKEUP "nearly black"): the guide's grey layer already dims
    // every key it does not light, so the dock adds no fade of its own on top (dimmed ONCE). Low-Light draws no
    // grey layer, so there the dock's own fade is the only one.
    setWalkFocus(true, focusKeys(resolved, [...anchors, ...tapList]), !lowLight, `${walk.id}:${view.kind}:${view.at}`);
  }, [shown, view, anchors, resolved, tapList, lowLight, walk.id]);
  useEffect(() => () => setWalkFocus(false), []);

  const rootRef = useRef<View>(null);
  const [layout, setLayout] = useState<Layout | null>(null);
  const layoutRef = useRef<Layout | null>(null);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );
  /**
   * NEVER MOVES THE STUDENT'S VIEW (owner 2026-11-29: "it changes just because
   * the slider went to an extreme"). The walk only MEASURES: it never
   * scrolls the reading well, opens LAB NOTES, folds or collapses the display.
   * A spot that is not on screen is simply not lit; every step's NOTICE points
   * at the display or the readouts, which are always there.
   */
  const measure = useCallback(async () => {
    const root = await measureView(rootRef);
    if (!alive.current || !root) return;
    const rel = (r: Rect | null) => (r ? { x: r.x - root.x, y: r.y - root.y, w: r.w, h: r.h } : null);
    const [tabs, well, glassWin, trayM, toggleM, dockM, laneM] = await Promise.all([
      measureGuideRegion('tabs', regionScope),
      measureGuideRegion('well', regionScope),
      measureGuideRegion('glassWindow', regionScope),
      trayOpen ? measureGuideRegion('tray', regionScope) : Promise.resolve(null),
      measureGuideRegion('stageToggle', regionScope),
      measureGuideRegion('dock', regionScope),
      measureGuideRegion('lane', regionScope),
    ]);
    const wellR = rel(well);
    const glassWinR = rel(glassWin);
    const trayR = rel(trayM);
    const lit: Lit[] = [];
    let displayMissing = false;
    /** A control this card needs sits under another key's open tray. */
    let coveredBy: string | null = null;
    // ON A SCROLLING PAGE the header's ⓘ is no part of the host's frame (the frame is the page's content, which
    // scrolls under the header): measured from it, ⓘ sits wherever the page is scrolled to, and the card, which
    // never covers a tap target, moved out of its way each time the page was scrolled to the card (pageReveal.tsx).
    const off = pageScrolls ? offPage : undefined;
    for (const r of resolved) {
      if (off?.(r.region)) continue;
      const m = rel(await measureGuideRegion(r.region, regionScope));
      if (!m) {
        if (r.region === 'display') displayMissing = true;
        // The lane gone while another key's tray is open (a tray that takes
        // the lane's room): the card says to close that tray.
        if (r.region === 'lane' && !r.touch && trayOpen && r.keyName !== trayOpen) coveredBy = trayOpen;
        continue;
      }
      if (r.hard && !r.touch && trayR && r.region !== 'tray' && !r.region.startsWith('chip:') && trayOpen && overlaps(m, trayR) && !resolved.some((x) => x.keyName === trayOpen)) {
        coveredBy = trayOpen;
      }
      let rect: Rect | null = r.box ? glassRect(m, r.box) : m;
      // A folded display shows only its middle: light only what shows.
      if (r.region === 'display' && glassWinR && rect) {
        const y0 = Math.max(rect.y, glassWinR.y);
        const y1 = Math.min(rect.y + rect.h, glassWinR.y + glassWinR.h);
        rect = y1 - y0 >= 4 ? { x: rect.x, y: y0, w: rect.w, h: y1 - y0 } : null;
        if (!rect) continue;
      }
      if (inRackWell(r.region) && wellR) {
        // A part of the reading area is lit only where it shows in the well's
        // window, as the student left it (an extra, never the main spot). A page
        // part mounted inside the well too (wellAnchors.ts: Electronics Lesson 20's
        // SERVICE RECORD and DIAGNOSIS, measured behind the display once the well
        // was scrolled, squeezed the DONE card to a 67 pt window, 2026-12-15).
        rect = clipRect({ x: m.x, y: Math.max(m.y, wellR.y), w: m.w, h: Math.min(m.y + m.h, wellR.y + wellR.h) - Math.max(m.y, wellR.y) }, root.w, root.h);
        if (!rect) continue;
      }
      lit.push({ rect: padRect(rect), hard: r.hard, key: r.key, ...(r.touch ? { touch: true } : null) });
    }
    const taps = tapList.length ? await measureTaps(tapList, lane, walk.glass, root, wellR, off, regionScope) : [];
    // The keys' control surface: the dock and the slider lane (− / + included).
    const blocks = [rel(dockM), rel(laneM)].filter((r): r is Rect => r != null).map((r) => padRect(r));
    const watch = watchList.length ? (await measureTaps(watchList, lane, walk.glass, root, wellR, off, regionScope)).map((t) => t.rect) : [];
    const hidden = hideList.length ? (await measureTaps(hideList, lane, walk.glass, root, wellR, off, regionScope)).map((t) => t.rect) : [];
    if (!alive.current) return;
    const tabsR = rel(tabs);
    // ▾ SHOW DISPLAY while the card's hint asks for it: never covered.
    const toggleR = displayMissing ? rel(toggleM) : null;
    if (toggleR) blocks.push(padRect(toggleR));
    // Another key's open tray: given up before any part of the display (MAY).
    const tp = trayR && !lit.some((l) => l.key === 'tray') ? padRect(trayR) : null;
    const avoid = tp ? { x: Math.round(tp.x), y: Math.round(tp.y), w: Math.round(tp.w), h: Math.round(tp.h) } : null;
    const next: Layout = { W: root.w, H: root.h, tabsBottom: tabsR && !pageScrolls ? tabsR.y + tabsR.h : 0, lit, taps, blocks, watch, hidden, displayMissing, coveredBy, avoid, forKey: cardKey };
    if (!sameLayout(layoutRef.current, next)) {
      layoutRef.current = next;
      setLayout(next);
    }
  }, [resolved, trayOpen, tapList, watchList, hideList, lane, walk.glass, cardKey, pageScrolls, regionScope]);
  useEffect(() => {
    if (!shown) return undefined;
    const soon = runSoon(() => void measure());
    const t = setInterval(() => void measure(), REMEASURE_MS);
    return () => {
      soon.cancel();
      clearInterval(t);
    };
  }, [shown, measure]);

  // Android BACK closes the walkthrough first (then BACK leaves, as ever).
  useBackWhileFocused(running && !menu, () => {
    // An open chooser (the SOURCE tray) closes first, as BACK does without a
    // guide (Pixel pass 2026-12-09 B7: BACK closed the whole guide instead).
    if (trayOpen) {
      requestRackTrayClose(trayOpen);
      return true;
    }
    end('skipped');
    return true;
  });

  // ── Show me (H10) ──
  const showTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clearShow = () => {
    for (const t of showTimers.current) clearTimeout(t);
    showTimers.current = [];
  };
  useEffect(() => clearShow, [at]);
  const motion = useDecorativeMotion();
  const showMe = useCallback(
    (step: WalkStep) => {
      if (!step.done) return;
      clearShow();
      // What the step asks for first (its `requires`, such as the SOURCE),
      // then its own task: Gate step 6 asks for PINK NOISE first (four checks,
      // 2026-12-05), and Show me must not drag THRESH on the wrong sound.
      const reqs = (step.requires ?? []).map((r) => r.rule);
      const plan = showMePlan(reqs.length ? { all: [...reqs, step.done] } : step.done, stateRef.current);
      // ALREADY RIGHT (F6, owner 2026-12-15; evaluate.ts showMeAlreadyRight): everything the step asks for is
      // set already, so there is nothing to move and no change would ever be reported: the step is judged now,
      // exactly as after a change (the effect above: the beat, then the DONE card). No setter is called.
      if (!plan.length && showMeAlreadyRight(reqs.length ? { all: [...reqs, step.done] } : step.done, stateRef.current)) {
        setArrival((n) => n + 1);
        return;
      }
      let t0 = 0;
      for (const mv of plan) {
        const setter = setters[mv.param];
        if (!setter) continue;
        const from = stateRef.current[mv.param];
        if (setter.slider && motion && typeof mv.value === 'number' && typeof from === 'number') {
          for (let k = 1; k <= SHOW_GLIDE_STEPS; k++) {
            const v = k === SHOW_GLIDE_STEPS ? mv.value : from + ((mv.value - from) * k) / SHOW_GLIDE_STEPS;
            showTimers.current.push(setTimeout(() => setter.set(v), t0 + (SHOW_GLIDE_MS * k) / SHOW_GLIDE_STEPS));
          }
          t0 += SHOW_GLIDE_MS + SHOW_GAP_MS;
        } else {
          showTimers.current.push(setTimeout(() => setter.set(mv.value), t0));
          t0 += SHOW_GAP_MS;
        }
      }
    },
    [setters, motion],
  );
  useEffect(() => clearShow, []);
  // Pass 1b audit (2026-12-09): queued Show me moves stop when the guide ends
  // (BACK, SKIP, DONE: `end()` clears `running`) and when the student's own
  // finger takes a control on the lane: they never write after the guide is
  // gone or under the student's finger.
  useEffect(() => {
    if (!running) clearShow();
  }, [running]);
  useEffect(() => {
    if (dragging) clearShow();
  }, [dragging]);

  // ── TAP TARGETS (owner 2026-11-29, tapTargets.ts) ──
  // The lit spots hold a steady outline; the ONE control the card's words say
  // to tap next pulses with the house attention pulse (TapPulse below), which
  // rides useDecorativeMotion: reduced motion or Low-Light = a steady bright
  // outline. The turn counter only runs on a card the student reads, where
  // the targets not yet used take turns.
  const turnsOn = motion && shown && !!view && tapList.length > 1 && !(view.kind === 'do' && view.step.done);
  useEffect(() => {
    setTurn(0);
    if (!turnsOn) return undefined;
    const t = setInterval(() => setTurn((n) => n + 1), ATTENTION_PULSE_MS);
    return () => clearInterval(t);
  }, [turnsOn, at]);

  // Screen-reader focus moves to each new card (plan 4.8).
  const cardRef = useRef<View>(null);
  useEffect(() => {
    if (!shown || Platform.OS === 'web') return;
    const t = setTimeout(() => {
      // By instance, never by number: the by-tag lookup (setAccessibilityFocus)
      // can crash Android natively in RN 0.86 (Pixel, 2026-12-25).
      const card = cardRef.current;
      if (card) AccessibilityInfo.sendAccessibilityEvent(card, 'focus');
    }, 120);
    return () => clearTimeout(t);
  }, [shown, at, view?.kind]);

  const insets = useSafeAreaInsets();
  const [cardH, setCardH] = useState(0);
  /** The card's part that never scrolls (the instruction, the NOTICE): placement gives it at least this. */
  const [cardFixedH, setCardFixedH] = useState(0);
  /** The whole card's size, kept while it is shrunk to its DO line (layout.ts noteFullCard: it fed a render loop). */
  const [fullCard, setFullCard] = useState(NO_FULL_CARD);
  /**
   * READ MORE (owner 2026-11-29: the folded NOTICE / WHY was "really difficult
   * to scroll and read"): the student opens the card to its full size. While
   * open it may cover the display and readouts (they are reading, not
   * watching), never a control, a tap target, the dock or the slider lane.
   * It closes on SHOW LESS and on every new card.
   */
  const [expanded, setExpanded] = useState(false);
  const viewKey = cardKey;
  useEffect(() => {
    setExpanded(false);
  }, [viewKey]);

  const runnerNow = runnerRef.current;
  const menuNode = menu ? (
    // On a scrolling page the menu is laid over the part of the page that is on screen (pageReveal.tsx).
    <ScreenFrame>
    <GuideMeMenu
      title={walk.title}
      items={runnerNow?.items ?? walkItems(walk)}
      onClose={() => setMenu(null)}
      onStart={() => start(0, null, false)}
      onJump={(i) => start(i, null, false)}
      onExplain={() => {
        const ex = menu.explain;
        setMenu(null);
        // The stepped guide explains the whole screen: the walk steps aside
        // (its progress stays; GUIDE ME picks it up).
        end('left');
        ex();
      }}
    />
    </ScreenFrame>
  ) : null;

  if (!shown || !view) return menuNode;

  const L = layout;
  /** The layout was measured for THIS card. */
  const placed = L != null && L.forKey === cardKey;
  const step = view.kind === 'do' || view.kind === 'listen' ? view.step : null;
  const stepBlocked = view.kind === 'do' ? blockedReason(view.step.done, blocked) : null;
  // G1: ▶ (or any control the page cannot use now) in the step's `requires`
  // blocks it too (requires.ts stepBlockedReason reads done + requires).
  const blockedNow = stepBlocked ?? (view.kind === 'do' ? stepBlockedReason(view.step, blocked) : null);
  /** Everything this step asks for that CAN be done here already holds. */
  const restHolds = view.kind !== 'do' || stepUnblockedHolds(view.step, state, blocked);
  // "Tap TIME first…" (tapTargets.ts laneHintFor): on a DO only while the
  // step still needs TIME moved; on a Tour card about the slider whenever the
  // slider holds another control (picking CLICK hands it to TEMPO).
  const laneHint = laneHintFor(walk, view, lane, state);
  const label = (n: string) => walk.labels?.[n] ?? n.toUpperCase();
  // The DO as it may be said now (`doNow`, above): preconditions and keep hints lead it.
  const needsDisplay = anchors.some((a) => a === 'display' || a.startsWith('glass:'));
  const canShow = view.kind === 'do' && step?.done != null && ruleShowable(step.done, setters);
  const hints = [
    needsDisplay && L?.displayMissing ? WALK_TEXT.displayHidden : null,
    L?.coveredBy ? WALK_TEXT.trayCovers(label(L.coveredBy)) : null,
    // …never while the next task's own words are still hidden (the hand-off): a hint about its slider alone,
    // under a finished step's NOTICE, pointed at nothing.
    laneHint && !(view.kind === 'do' && view.notice != null && !nextTaskLit({ flipAt: flipAtRef.current, now: Date.now(), touchedNext }))
      ? WALK_TEXT.laneHint(label(laneHint))
      : null,
    blockedNow ? (restHolds ? `${blockedNow} ${WALK_TEXT.nextHint}` : blockedNow) : null,
  ];
  // A blocked step offers NEXT only once the rest of its rule holds, so the
  // NOTICE that rolls in is true (requires.ts stepUnblockedHolds).
  const showNext = view.kind === 'do' ? (blockedNow != null && restHolds) || reader || !view.step.done : true;
  // The one-line form only for a plain DO card: nothing else it must say.
  // …and for one whose idle row ("Skip this step ›", "Show me") has come up (Pixel walk 2026-12-14, G-B: on Gate
  // step 3 with the RANGE row open, that row made the card too tall for its gap, and the instruction was cut to
  // half a line). The words win; the idle row is back as soon as there is room (the row of settings closed).
  const compactOk = view.kind === 'do' && !view.notice && !showNext && hints.every((h) => !h);

  // The end card carrying the last NOTICE keeps that NOTICE's spots clear,
  // exactly as a DO card does (Reverb builder 2026-11-29).
  const rolling = ((view.kind === 'do' || view.kind === 'free') && view.notice != null) || view.kind === 'listen';
  const noticeKeys = new Set<string>(
    (view.kind === 'do' || view.kind === 'free') && view.notice
      ? list(view.notice.step.noticeAnchor ?? view.notice.step.anchor)
      : view.kind === 'listen'
        ? list(view.step.noticeAnchor ?? view.step.anchor)
        : [],
  );
  const dimmed = view.kind !== 'free';
  // TOUCH LIGHTS never move the card: it is placed from the card's own spots.
  const placeLit = L ? L.lit.filter((l) => !l.touch) : [];
  // KEEP-OUT (owner 2026-11-29: "time button options hidden behind the time
  // callout"; layout.ts cardKeepOut): the card never sits on its controls, its
  // tap targets, the dock or the slider lane (a key's control surface), or its
  // own open tray; it shrinks and scrolls inside, then gives up the reading
  // area, before it covers a part of the display it names. The intro and Free
  // play cards keep off the dock, the lane and their tap targets too.
  const readOnly = view.kind === 'intro' || (view.kind === 'free' && !view.notice) || !placeLit.length;
  // A SCROLLING page (pageReveal.tsx): a DO card sits beside the thing it says to tap, and the page brings the
  // two into view together. Seen 2026-12-14 on the Safety lab's pick lists: the card hugged the drawing it lit,
  // and the request it said to open was a screen further down, out of sight. Rack pages are unchanged: there
  // every tap target is already on the one screen.
  const tapRect: Rect | null = pageScrolls && L && view.kind === 'do' && !noticeUp ? (L.taps[0]?.rect ?? null) : null;
  const viewH = pageH != null ? pageH - insets.bottom : null;
  // A tall spot that HOLDS its tap target (Electronics Workbench Lesson 18, 2026-12-15: the spot is a drawing plus
  // the card under it, and the DO says "look at the drawing just above the card, then pick"): placed as a tall
  // part (card above, the spot's top in view, the target's top under it); the rest of the target is reached by
  // scrolling, as the DO says. Fitting the tap target first showed the card and hid the drawing the step names.
  // A long list whose target is far down is not one (layout.ts spotLeadsToTap). "Tall" here is the spot TOGETHER
  // WITH a card: a spot that fits alone but not with the card under it lost its top under the header (Lesson 18
  // step 4 at 375 x 812, 647 pt). The card's height is the fixed CARD_MIN_H, never the measured one, which
  // changes with where the card goes and could flip the placement back and forth.
  const tapInTall =
    !!tapRect && !readOnly && !!placeLit[0] && viewH != null && tallerThanScreen(placeLit[0].rect.h + CARD_MIN_H + CARD_GAP, viewH) && spotLeadsToTap(placeLit[0].rect, tapRect, viewH);
  const tapFirst: Rect | null = tapInTall ? null : tapRect;
  // THE TOP OF A TALL PART (owner 2026-12-15, E6): on a scrolling page, the part this card is about is taller
  // than the screen. Never for a DO card placed beside the thing to tap, and never on a rack page (pageH null).
  const tallPart = pageScrolls && !tapFirst && !readOnly && (tapInTall || tallerThanScreen(placeLit[0]?.rect.h ?? 0, viewH));
  const keepOut = L
    ? cardKeepOut({
        lit: readOnly ? [] : placeLit,
        // …and the next task's chips inside that tray are not kept clear either, until the NOTICE is folded.
        // THE END CARD IS NEVER SQUEEZED BY THE BUTTON IT NAMES (2026-12-04): its conclusion (GUIDE COMPLETE, the
        // closing line, what to do next) was scrolled out of sight at phone size because the card kept clear of
        // ▶ GUIDE ME STEP BY STEP in the reading area, which its last line only mentions.
        taps: L.taps.filter((t) => !(noticeUp && !nextRowOpen && t.key.startsWith('chip:')) && !(view.kind === 'free' && t.key === 'guideMe')).map((t) => t.rect),
        // THE END CARD MAY COVER THE SLIDER (2026-12-04): the guide is over, nothing is left to drag, and at
        // phone size the room down to the slider was a line short, so the last NOTICE was cut. Only the dock
        // (the lowest block) is kept clear there.
        blocks: view.kind === 'free' && L.blocks.length > 1 ? [L.blocks.reduce((a, b) => (b.y > a.y ? b : a))] : L.blocks,
        watch: readOnly ? [] : L.watch,
        avoid: L.avoid,
        // The open tray is the card's own when the card names it (tapTargets.ts trayNamed).
        trayNamed: trayOwn,
        // READ MORE open: the NOTICE's display spots may be covered while reading.
        rolling: rolling && !expanded,
        noticeKeys,
      })
    : null;
  const doWords = view.kind === 'do' ? [...(doNow?.lead ?? []), doNow?.text ?? view.step.do].join(' ') : '';
  const wordsKey = `${cardKey}|${expanded ? 1 : 0}|${doWords}`;
  const placeH = placeHeights(fullCard, wordsKey, cardH, cardFixedH);
  const slot: CardSlot | null =
    L && keepOut
      ? placeCard({
          W: L.W,
          H: L.H,
          topLimit: L.tabsBottom,
          bottomLimit: L.H - insets.bottom,
          hard: keepOut.hard,
          // READ MORE open: only the controls are kept clear (the student is reading).
          soft: expanded ? [] : keepOut.soft,
          may: expanded ? [] : keepOut.may,
          readouts: expanded ? [] : keepOut.readouts,
          primary: tapFirst ?? (readOnly ? null : (placeLit[0]?.rect ?? null)),
          // A part taller than the screen of a scrolling page: its card goes above it (E6, layout.ts `above`).
          above: tallPart,
          cardH: placeH.cardH,
          // A card that asks for it gives way to the display part it names while its own
          // row of settings is open (types.ts TourCard.shrinkBeforeDisplay): no fixed floor,
          // so placement takes the room beside that part and the card scrolls inside.
          minH: view.kind === 'tour' && view.card.shrinkBeforeDisplay && trayOwn ? 0 : placeH.fixedH,
          compactH: view.kind === 'do' ? compactHeight(doWords) : undefined,
          compactOk: compactOk && !expanded,
        })
      : null;

  // TAP TARGETS: what pulses now (tapTargets.ts). Never under the card, never
  // part of its placement (the pulse moves nothing); lit through the dim.
  const cardBox: Rect | null =
    L && slot && cardH > 0 ? { x: 0, y: slot.top != null ? slot.top : L.H - (slot.bottom ?? 0) - cardH, w: L.W, h: cardH } : null;
  const tapCtx: TapContext = {
    walk,
    rule: view.kind === 'do' ? view.step.done : undefined,
    keep: [...(view.kind === 'do' ? (view.step.keep ?? []).map((k) => k.rule) : []), ...(restore?.rules ?? []), ...(doNow?.rules ?? [])],
    state,
    used,
    tray: trayOpen,
    blocked,
    // The runner's seq progress (engine gap E1): a passed seq value is done.
    passed: new Set(runnerRef.current?.passed() ?? []),
  };
  // HANDOFF: until the next task lights, only the NOTICE's spots (and a
  // restore's controls) are lit; placement above already keeps clear of all.
  void lightTick;
  /** Rule 57: a Tour card whose NEXT waits for the setting the next card needs. */
  const tourNextLocked = view?.kind === 'tour' && unmetRequires(view.card.nextRequires, state).length > 0;
  const nextHeld =
    view.kind === 'do' && view.notice != null && !nextTaskLit({ flipAt: flipAtRef.current, now: Date.now(), touchedNext });
  const heldKeys = new Set<string>(
    nextHeld && view.kind === 'do'
      ? [...list(view.step.anchor), ...(doNow?.tap ?? [])].filter((a) => !noticeKeys.has(a) && !(restore?.tap ?? []).includes(a))
      : [],
  );
  // Only THIS card's spots light (owner 2026-12-01: after NEXT "the last button
  // remains highlighted for a while along with the new button. That makes it
  // confusing"). Until the new card is measured, nothing old stays lit.
  const litShown = L && placed ? L.lit.filter((l) => l.touch || !heldKeys.has(l.key)) : [];
  const tapNow = L && placed
    ? pulseTargets(
        nextHeld ? tapList.filter((a) => (restore?.tap ?? []).includes(a)) : tapList,
        tapCtx,
        (a) => {
          const t = L.taps.find((x) => x.key === a);
          return !!t && !(cardBox && overlaps(t.rect, cardBox));
        },
        turn,
        !motion,
      )
        .map((a) => L.taps.find((x) => x.key === a))
        .filter((t): t is Lit => t != null)
    : [];
  // EVERY CONTROL THE STEP NAMES IS LIT (owner 2026-12-04: "It asks to tap SPEED, but speed is not highlighted
  // below - it is grayed out. If the instruction asks user to tap or change something at a step, that function
  // must be available and readily found - and not hidden/darkened out"). On a DO card each key or slider its
  // words name is cut out of the dim for the whole step, done or not; only ONE of them pulses (tapNow).
  const namedNow =
    L && placed && view.kind === 'do' && !nextHeld
      ? L.taps.filter((t) => /^(key|lane):/.test(t.key) && !(cardBox && overlaps(t.rect, cardBox)))
      : [];
  const holes = L ? [...litShown.map((l) => l.rect), ...tapNow.map((t) => t.rect), ...namedNow.map((t) => t.rect)] : [];
  const panes = L && dimmed && !lowLight ? dimPanes(holes, L.W, L.H) : [];

  const next = () => {
    // NEVER A FALSE NOTICE: NEXT on a DO whose rule does not hold (a screen
    // reader's NEXT) passes the step without rolling its NOTICE in.
    if (view.kind === 'do' && !restHolds) runnerRef.current?.skipStep();
    else runnerRef.current?.next();
    bump();
  };
  const skip = () => {
    if (view.kind === 'free') {
      end('done');
      return;
    }
    confirmDialog(WALK_TEXT.skipTitle, SCREEN_INTRO_WALK_NOTE, WALK_TEXT.skipYes, () => end('skipped'), { cancelText: WALK_TEXT.skipNo });
  };

  // SKIP PASSES THIS CARD ONLY (owner 2026-12-30: "Skip only allows skip full guide, not just that task/step <- fix").
  // ✕ is the way out of the whole guide, and it still asks. On a DONE card SKIP goes to the next task, as NEXT TASK ›
  // does, so a step is never passed before its own card was seen. The opening card has no step: SKIP asks, as ✕ does.
  const skipCard = () => {
    const r = runnerRef.current;
    if (!r || view.kind === 'intro' || view.kind === 'free') {
      skip();
      return;
    }
    if (view.kind === 'do') {
      if (!r.dropNotice()) r.skipStep();
    } else r.next();
    bump();
  };

  const body = (
    <WalkCard
      cardRef={cardRef}
      noticeBeside={noticeBeside}
      view={view}
      title={walk.title}
      intro={walk.intro}
      walkIntro={walk.walkIntro}
      term={term}
      freePlay={walk.freePlay}
      endNext={walk.endNext}
      hints={hints}
      primaryLabel={view.kind === 'intro' && walk.walkIntro ? WALK_TEXT.startOnExplore : undefined}
      listen={view.kind === 'listen' ? listenButton(view.n, walk.steps.length) : null}
      restore={restore}
      doNow={doNow}
      nextHidden={nextHeld}
      onRevealNext={() => setTouchedNext(true)}
      onDropNotice={() => {
        if (runnerRef.current?.dropNotice()) bump();
      }}
      nextLocked={tourNextLocked}
      doneGreen={motionOk ? flashOn : true}
      skippedAny={runnerRef.current?.skippedAny() ?? false}
      allDone={view.kind === 'free' && (view.notice ? view.notice.done : listenDoneRef.current)}
      showNext={showNext}
      compact={slot?.compact === true}
      idle={idle && view.kind === 'do' && view.notice == null}
      canShow={canShow}
      onShow={() => step && showMe(step)}
      onSkipStep={() => {
        runnerRef.current?.skipStep();
        bump();
      }}
      onNext={next}
      onBack={() => {
        runnerRef.current?.back();
        bump();
      }}
      onSkip={skip}
      onSkipCard={skipCard}
      onDone={() => end('done')}
      maxHeight={slot?.maxHeight}
      expanded={expanded}
      onToggleMore={() => setExpanded((e) => !e)}
      onHeight={(h, f, small) => {
        // A 1 pt wobble is not a new height (layout.ts settleHeight): it fed a render loop.
        setCardH((p) => settleHeight(p, h));
        setCardFixedH((p) => settleHeight(p, f));
        setFullCard((p) => noteFullCard(p, wordsKey, h, f, small));
      }}
    />
  );

  return (
    <>
      <View ref={rootRef} collapsable={false} style={styles.overlay} pointerEvents="box-none" onLayout={() => void measure()}>
        {panes.map((p, i) => (
          <View key={i} pointerEvents="none" style={[styles.pane, { left: p.x, top: p.y, width: p.w, height: p.h }]} />
        ))}
        {L && L.forKey === cardKey
          ? L.hidden.map((h, i) => (
              // A hidden part takes no touches (owner 2026-12-05: a hidden RATIO slider "is still available").
              <View key={`hide${i}`} pointerEvents="auto" onStartShouldSetResponder={() => true} style={[styles.hidePane, { left: h.x, top: h.y, width: h.w, height: h.h }]} />
            ))
          : null}
        {dimmed && L
          ? litShown.map((l) => (
              <View
                key={l.key}
                pointerEvents="none"
                style={[styles.spot, lowLight && styles.spotLow, { left: l.rect.x, top: l.rect.y, width: l.rect.w, height: l.rect.h }]}
              />
            ))
          : null}
        {tapNow.map((t) => (
          <TapPulse key={t.key} rect={t.rect} lowLight={lowLight} />
        ))}
        {/* THE BEAT: the changed readout's green ✓ (motion on; off = no flash, the beat stays). */}
        {beat && motionOk && L
          ? L.lit
              .filter((l) => beat.includes(l.key))
              .map((l) => (
                <View
                  key={`tick:${l.key}`}
                  pointerEvents="none"
                  style={[styles.tick, { left: l.rect.x, top: l.rect.y, width: l.rect.w, height: l.rect.h }]}
                >
                  <Text style={styles.tickMark}>✓</Text>
                </View>
              ))
          : null}
        {slot ? (
          <View
            // PLACED ONLY FROM ITS OWN LAYOUT (engine gap A): until this card's
            // spots and tap targets are measured it is laid out unseen and
            // takes no touch, so it never shows over the last card's gaps.
            pointerEvents={placed ? 'box-none' : 'none'}
            style={[styles.cardSlot, slot.top != null ? { top: slot.top } : null, slot.bottom != null ? { bottom: slot.bottom } : null, placed ? null : styles.unplaced]}
          >
            {body}
          </View>
        ) : null}
        {/* A SCROLLING page brings each newly placed card, and the part it lights, into view (pageReveal.tsx;
            no provider on a rack page, so nothing runs there). */}
        <RevealCard
          cardRef={cardRef}
          rootRef={rootRef}
          focus={placeLit[0]?.rect ?? null}
          must={tapFirst}
          card={`${cardKey}:${tapList[0] ?? ''}`}
          at={`${cardKey}:${slot?.top ?? ''}:${slot?.bottom ?? ''}:${expanded ? 1 : 0}:${Math.round(cardH)}`}
          ready={placed && slot != null && cardH > 0}
        />
      </View>
      {menuNode}
    </>
  );
}

// ───────────────────────────────────────────────────────── the tap pulse ──

/**
 * The ring round the control to tap next (owner 2026-11-29, tapTargets.ts):
 * the HOUSE attention pulse (attentionPulse.tsx usePulseStyle — Reanimated,
 * brighter / dimmer over ATTENTION_PULSE_MS, the same breath as every slider
 * thumb). It rides useDecorativeMotion inside usePulseStyle: reduced motion or
 * Low-Light holds it at full brightness, a steady bright outline. It takes no
 * touch and moves nothing.
 */
export function TapPulse({ rect, lowLight }: { rect: Rect; lowLight: boolean }) {
  const pulse = usePulseStyle(true);
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.tap, lowLight && styles.tapLow, { left: rect.x, top: rect.y, width: rect.w, height: rect.h }, pulse]}
    />
  );
}

// ───────────────────────────────────────────── the LEARN tab's opening card ──

/**
 * ONE FIRST-VISIT SURFACE (owner 2026-11-29: "fix the popup pile-up"). A rack
 * lab's first visit lands on LEARN (owner decision 3, phase 3), where the
 * LEARN tab's own intro card used to show, then the Sound Safety arrival ask,
 * then the walk on EXPLORE. On a lab with a walk, the LEARN tab's first-visit
 * slot now shows the walk's OPENING card instead: the lab's glossary term (it
 * carries it, as the intro card did), WHAT YOU'RE LEARNING, WHERE TO START and
 * the GUIDE ME line, with START ON EXPLORE ›. That button opens EXPLORE and the
 * walk carries on at its next card at once (HANDOFF): no second popup. The
 * walk itself never runs on LEARN (H8): this card is only its opening.
 *   • SKIP / ✕ / Android BACK: the walk is skipped (GUIDE ME still runs it).
 *   • Leaving LEARN any other way while it is up hands the walk over too.
 *   • Not owed (done, skipped, resumed, a failed read): nothing shows, and the
 *     LEARN tab's own intro card does not show either — its words live here.
 *   • While it is up, every other first-open popup waits, and the arrival
 *     Sound Safety ask is dropped (the existing 2026-11-14 rule: an arrival ask
 *     never opens over a card), so the sheet comes on the first ▶ instead —
 *     still before any sound plays.
 */
export function WalkOpener({ binding, session, onGoExplore }: { binding: WalkBinding; session?: string; onGoExplore: () => void }) {
  const { walk } = binding;
  const bypass = devBypass('alwaysShowIntros');
  const entry = useWalkEntry(walk.id);
  const fresh = entry !== 'loading' && entry !== 'unreadable' && (!entry || entry.v < walk.version);
  const seen: 'loading' | 'unreadable' | boolean =
    entry === 'loading' ? 'loading' : entry === 'unreadable' ? 'unreadable' : bypass ? false : !fresh;
  const [shown, setShown] = useState<{ term: CarriedLabTerm | null } | null>(null);
  const shownRef = useRef(shown);
  shownRef.current = shown;
  const handlers = useRef<ScreenGuideTakeoverHandlers>({ present: () => {}, onKey: () => {} });
  handlers.current = {
    present: (term) => {
      setShown({ term });
      if (!bypass) void markWalkAt(walk.id, walk.version, 0);
    },
    // On LEARN the ⓘ explains the page, as before.
    onKey: (explain) => explain(),
  };
  useScreenGuideTakeover(`walk:${walk.id}:learn`, seen, handlers);
  const nextAt = walk.intro ? 1 : 0;
  const finishTerm = () => {
    const t = shownRef.current?.term;
    if (t) finishCarriedLabTerm(t.key);
  };
  const go = () => {
    finishTerm();
    setWalkHandoff({ walkId: walk.id, session: session ?? '', at: nextAt });
    shownRef.current = null;
    setShown(null);
    onGoExplore();
  };
  const skip = () => {
    finishTerm();
    shownRef.current = null;
    setShown(null);
    if (!bypass) void markWalkEnded(walk.id, walk.version, 'skipped');
  };
  // Off LEARN some other way while it is up: the walk carries on in EXPLORE.
  useEffect(
    () => () => {
      if (!shownRef.current) return;
      const t = shownRef.current.term;
      if (t) finishCarriedLabTerm(t.key);
      setWalkHandoff({ walkId: walk.id, session: session ?? '', at: nextAt });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const up = shown != null;
  const [busyId] = useState(screenIntroBusyId);
  const [signalId] = useState(labTermSignalId);
  useLayoutEffect(() => {
    setIntroCardOwed(signalId, up);
    setScreenIntroCardBusy(busyId, up);
    setScreenWork(signalId, up);
    setLabTermCarrier(signalId, up && shown?.term ? 'ready' : 'none');
    return () => {
      setIntroCardOwed(signalId, false);
      setScreenIntroCardBusy(busyId, false);
      setScreenWork(signalId, false);
      setLabTermCarrier(signalId, 'none');
    };
  }, [up, shown, busyId, signalId]);
  useBackWhileFocused(up, () => {
    skip();
    return true;
  });
  const insets = useSafeAreaInsets();
  const rootRef = useRef<View>(null);
  const [top, setTop] = useState<number | null>(null);
  const [rootH, setRootH] = useState(0);
  const [rootW, setRootW] = useState(0);
  // Layout only (not a press): where the card sits under the tab row.
  const placeOpener = useCallback(() => {
    void Promise.all([measureView(rootRef), measureGuideRegion('tabs')]).then(([root, tabs]) => {
      if (!root) return;
      setRootH(root.h);
      setRootW(root.w);
      setTop(tabs ? tabs.y + tabs.h - root.y + CARD_GAP : insets.top + CARD_GAP);
    });
  }, [insets.top]);
  // TAP TARGETS (tapTargets.ts): the card's GUIDE ME line names the header ⓘ
  // (and the big button, which lives on EXPLORE): the ones on screen pulse
  // with the house pulse, taking turns; motion off = steady outlines together.
  const motion = useDecorativeMotion();
  const lowLight = useLowLight();
  const introTaps = walk.introTapTargets ?? [];
  const tapKey = introTaps.join('|');
  const [taps, setTaps] = useState<Lit[]>([]);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (!shown || !tapKey) return undefined;
    const targets = tapKey.split('|') as AnchorId[];
    const look = () =>
      void measureView(rootRef).then(async (root) => {
        if (!root) return;
        const t = await measureTaps(targets, null, undefined, root, null);
        setTaps((prev) => (sameLits(prev, t) ? prev : t));
      });
    const soon = runSoon(look);
    const iv = setInterval(look, REMEASURE_MS);
    return () => {
      soon.cancel();
      clearInterval(iv);
    };
  }, [shown, tapKey]);
  const turnsOn = motion && !!shown && taps.length > 1;
  useEffect(() => {
    setTurn(0);
    if (!turnsOn) return undefined;
    const t = setInterval(() => setTurn((n) => n + 1), ATTENTION_PULSE_MS);
    return () => clearInterval(t);
  }, [turnsOn]);
  const [openerH, setOpenerH] = useState(0);
  const cardRef = useRef<View>(null);
  if (!shown) return null;
  const openerBox: Rect | null = top != null && openerH > 0 ? { x: 0, y: top, w: rootW, h: openerH } : null;
  const tapNow = pulseTargets(
    introTaps,
    { walk, state: binding.state, used: new Set(), tray: null },
    (a) => {
      const t = taps.find((x) => x.key === a);
      return !!t && !(openerBox && overlaps(t.rect, openerBox));
    },
    turn,
    !motion,
  )
    .map((a) => taps.find((x) => x.key === a))
    .filter((t): t is Lit => t != null);
  return (
    <View ref={rootRef} collapsable={false} style={styles.overlay} pointerEvents="box-none" onLayout={placeOpener}>
      {/* The whole page dims, but for a tap target the card names; the dim
          takes no touch (tabs, header live). */}
      {tapNow.length && rootW > 0 && rootH > 0 ? (
        dimPanes(
          tapNow.map((t) => t.rect),
          rootW,
          rootH,
        ).map((p, i) => <View key={i} pointerEvents="none" style={[styles.pane, { left: p.x, top: p.y, width: p.w, height: p.h }]} />)
      ) : (
        <View pointerEvents="none" style={[styles.pane, StyleSheet.absoluteFill]} />
      )}
      {tapNow.map((t) => (
        <TapPulse key={t.key} rect={t.rect} lowLight={lowLight} />
      ))}
      {top != null ? (
        <View pointerEvents="box-none" style={[styles.cardSlot, { top }]}>
          <WalkCard
            cardRef={cardRef}
            view={{ kind: 'intro', at: 0 }}
            title={walk.title}
            intro={walk.intro}
            walkIntro={walk.walkIntro}
            term={shown.term}
            freePlay={walk.freePlay}
            hints={[]}
            showNext
            idle={false}
            canShow={false}
            onShow={() => {}}
            onSkipStep={() => {}}
            onNext={go}
            onBack={() => {}}
            onSkip={() => confirmDialog(WALK_TEXT.skipTitle, SCREEN_INTRO_WALK_NOTE, WALK_TEXT.skipYes, skip, { cancelText: WALK_TEXT.skipNo })}
            onDone={() => {}}
            maxHeight={rootH > 0 ? Math.max(CARD_MIN_H, rootH - top - insets.bottom - CARD_GAP) : undefined}
            onHeight={setOpenerH}
            primaryLabel={WALK_TEXT.startOnExplore}
          />
        </View>
      ) : null}
    </View>
  );
}

// ───────────────────────────────────────────────────────────────── the card ──

function WalkCard({
  cardRef,
  view,
  title,
  intro,
  term,
  freePlay,
  endNext,
  hints,
  showNext,
  idle,
  canShow,
  onShow,
  onSkipStep,
  onNext,
  onBack,
  onSkip,
  onSkipCard = onSkip,
  onDone,
  maxHeight,
  onHeight,
  primaryLabel,
  listen = null,
  walkIntro,
  compact = false,
  restore = null,
  doNow = null,
  nextHidden = false,
  nextLocked = false,
  onRevealNext,
  onDropNotice,
  doneGreen = false,
  allDone: lastDone = false,
  skippedAny = false,
  expanded = false,
  onToggleMore,
  noticeBeside = false,
}: {
  /** WalkthroughHost.noticeBeside: the effects labs' rule for a squeezed NOTICE card. */
  noticeBeside?: boolean;
  /** READ MORE: the card opened to its full size by the student. */
  expanded?: boolean;
  onToggleMore?: () => void;
  /** Free play reached with the last task done (segue.ts): "✓ ALL TASKS DONE". */
  allDone?: boolean;
  /** A step was skipped (flow.ts): the end card claims neither "ALL TASKS DONE" nor its `freePlay` line, which
   *  says every control was tried (owner 2026-12-30: "Leave the line out"). */
  skippedAny?: boolean;
  /** DONE (segue.ts): the green border — a brief flash, or steady with motion off. */
  doneGreen?: boolean;
  /** The DO as it may be said now (requires.ts stepDoNow): preconditions and keep hints first. */
  doNow?: { lead: string[]; text: string } | null;
  /** The NEXT TASK block waits (segue.ts NEXT_TASK_LIGHT_MS): its room is
   *  kept, hidden, with a "NEXT TASK ›" link that shows it at once. */
  nextHidden?: boolean;
  /** NEXT is locked until the card's nextRequires hold (rule 57). */
  nextLocked?: boolean;
  onRevealNext?: () => void;
  /** NEXT TASK › once the next task shows: fold the finished step's NOTICE away (the card becomes the next DO). */
  onDropNotice?: () => void;
  /** What the card says instead of the NOTICE (or under the Tour line) while
   *  the screen does not show what its words describe (requires.ts). */
  restore?: { where: 'notice' | 'tour'; lines: string[] } | null;
  /** The intro card's primary button words (the LEARN opener: START ON EXPLORE ›). */
  primaryLabel?: string;
  /** A needs-sound step's button: NEXT TASK ›, or FINISH › on the last step (segue.ts listenButton). */
  listen?: { text: string; label: string } | null;
  /** The one-line DO card (layout.ts CARD_COMPACT_H): STEP n, its DO, ✕. */
  compact?: boolean;
  cardRef: RefObject<View | null>;
  view: WalkView;
  title: string;
  intro?: { learning: string; start: string };
  /** The calm opening card's two lines (Walk.walkIntro): used instead of the
   *  screen intro's WHAT YOU'RE LEARNING / WHERE TO START when present. */
  walkIntro?: { learn: string; next: string };
  term: CarriedLabTerm | null;
  freePlay: string;
  /** The end card's "what next" line (Walk.endNext). */
  endNext?: string;
  hints: (string | null)[];
  showNext: boolean;
  idle: boolean;
  canShow: boolean;
  onShow: () => void;
  onSkipStep: () => void;
  onNext: () => void;
  onBack: () => void;
  /** Out of the whole guide (✕), after asking. */
  onSkip: () => void;
  /** SKIP: past this card only. Without it (the opening card) SKIP does what ✕ does. */
  onSkipCard?: () => void;
  onDone: () => void;
  maxHeight?: number;
  onHeight: (h: number, fixedH: number, compact: boolean) => void;
}) {
  const allDoneProp = lastDone && !skippedAny;
  const head =
    view.kind === 'intro'
      ? title
      : view.kind === 'tour'
        ? view.card.title
        : view.kind === 'free'
          ? allDoneProp
            ? SEGUE_TEXT.allDone
            : view.notice
              ? walkStepLabel(view.notice.n, view.notice.done ? 'done' : 'passed')
              : WALK_TEXT.freePlay
          : view.kind === 'listen'
            ? walkStepLabel(view.n, view.done ? 'done' : 'passed')
            : view.notice
              ? walkStepLabel(view.notice.n, view.notice.done ? 'done' : 'passed')
              : walkStepLabel(view.n);
  const noticeOf = view.kind === 'listen' ? { step: view.step } : (view.kind === 'do' || view.kind === 'free') && view.notice ? view.notice : null;
  /** A task really done (not passed with NEXT): DONE in green, with its line. */
  const justDone = view.kind === 'listen' ? view.done : (view.kind === 'do' || view.kind === 'free') && view.notice ? view.notice.done : false;
  const allDone = view.kind === 'free' && allDoneProp;
  const shownHints = hints.filter((h): h is string => !!h);
  // The NATURAL height = the card as laid out, less its scroll's window, plus
  // everything the scroll holds: placeCard needs the unscrolled size.
  const [layH, setLayH] = useState(0);
  const [viewH, setViewH] = useState(0);
  const [contentH, setContentH] = useState(0);
  /** Which card the two heights above were measured on: a height left from the card before is never trusted. */
  const cardKey = `${view.kind}:${view.at}`;
  const [viewAt, setViewAt] = useState('');
  const [contentAt, setContentAt] = useState('');
  /**
   * NOTHING TRUNCATED (owner 2026-11-29: "the current truncated version is not
   * clear enough"): the instruction (a Tour line, a DO), the done line and the
   * NOTICE are never cut, folded or hidden behind ▾ MORE. Only the WHY (and
   * the intro card's reading) sits in the scroll that may fold. The card
   * reports its FIXED height so placement gives it at least that room.
   * 2026-12-04 (owner: "The text in the container is cutoff and does not scroll
   * down to read it"): only the NOTICE's first sentence was fixed; the rest sat
   * in the fold and showed cut mid-line. Now the WHOLE NOTICE is fixed, and a
   * folded WHY is hidden whole behind ▾ READ MORE, never shown as a cut line.
   */
  const hasWhy = noticeOf != null && restore?.where !== 'notice';
  const hasScroll = view.kind === 'intro' || hasWhy;
  const [topH, setTopH] = useState(0);
  const [botH, setBotH] = useState(0);
  /** The controls at the foot (Skip this step › / Show me, ‹ BACK / NEXT ›). */
  const [ctlH, setCtlH] = useState(0);
  const CARD_PAD = 16;
  const CARD_GAP_IN = 6;
  /** The card's 1 pt border, top and bottom. */
  const CARD_BORDER = 2;
  // ‹ BACK on every card that has one before it (owner 2026-12-06: "I cannot go backwards and I want to").
  const canBack = view.kind === 'tour' || ((view.kind === 'do' || view.kind === 'listen' || view.kind === 'free') && view.at > 0);
  /** NEXT › (or DONE): unchanged; BACK alone never brings NEXT onto a DO the student must do. */
  const fwd = view.kind === 'tour' || view.kind === 'free' || view.kind === 'intro' || showNext;
  const nav = fwd || canBack;
  // More words than room: the scroll bar shows for a moment (phones hide it).
  const scrollRef = useRef<ScrollView>(null);
  // A WHY WITH NO ROOM AT ALL DOES NOT FIT EITHER (2026-12-04, seen at 375 x 812 on step 1's NOTICE card, Gate
  // and Compression): the test was "viewH > 0", so a scroll squeezed to 0 pt never counted, and the card showed
  // neither the WHY nor READ MORE. "Measured on this card" is the guard now (the scroll is a new one per card).
  const overflows = viewAt === cardKey && contentAt === cardKey && contentH > viewH + 2;
  const [scrollY, setScrollY] = useState(0);
  useEffect(() => {
    setScrollY(0);
  }, [view.at, view.kind]);
  useEffect(() => {
    if (overflows) scrollRef.current?.flashScrollIndicators?.();
  }, [overflows, view.at, view.kind]);
  /** Words that do not fit: a READ MORE button opens the card (never a
   *  scroll the student has to work); SHOW LESS while it is open. */
  void scrollY;
  // LATCHED for the card: the button's own room changes the fit, so it would
  // blink on and off; once words were folded it stays until the next card.
  const [folded, setFolded] = useState(false);
  useEffect(() => {
    setFolded(false);
  }, [view.at, view.kind]);
  useEffect(() => {
    if (overflows) setFolded(true);
  }, [overflows]);
  /**
   * READ MORE'S OWN ROOM IS COUNTED WHETHER OR NOT IT IS DRAWN (2026-12-04, seen at 375 x 812): a squeezed card
   * draws no READ MORE, so its fixed part got shorter, the card fitted again, the button came back, and so on.
   * A hold on the first tight frame cured the flicker but took READ MORE away from a phone that has room for it
   * (the one frame before placement answers the button's new room is tight too). Now the row is counted
   * whenever it is OWED (the WHY did not fit), so both layouts report the same fixed height and the card
   * settles on its own: READ MORE where its row fits, the one scroll where it does not.
   */
  const [botHadMore, setBotHadMore] = useState(false);
  const [moreRowH, setMoreRowH] = useState(0);
  const moreOwed = hasScroll && onToggleMore != null && (expanded || overflows || folded);
  /** The words under the scroll without the READ MORE row (styles.group's gap is CARD_GAP_IN too). */
  const botBase = botHadMore ? Math.max(0, botH - moreRowH - (botH > moreRowH + 0.5 ? CARD_GAP_IN : 0)) : botH;
  const botNeed = moreOwed ? botBase + moreRowH + (botBase > 0 && moreRowH > 0 ? CARD_GAP_IN : 0) : botBase;
  const fixedH = compact
    ? Math.round(layH)
    : topH > 0
      ? Math.round(CARD_PAD + CARD_BORDER + topH + botNeed + (botNeed > 0 ? CARD_GAP_IN : 0) + (ctlH > 0 ? ctlH + CARD_GAP_IN : 0) + (hasScroll ? CARD_GAP_IN : 0))
      : 0;
  /**
   * SQUEEZED (Reverb builder 2026-11-29: "Skip this step ›" / "Show me" cut
   * off at the card's foot; Flanger step 1: NEXT › cut off): when placement
   * has less room than the card's fixed part, the controls at the foot NEVER
   * give way. The words above them (head, instruction, NOTICE, WHY) scroll
   * together instead, the scroll bar flashing so the student sees there is more.
   */
  const tight = !compact && maxHeight != null && fixedH > 0 && maxHeight < fixedH - 1;
  /**
   * HELD only as a net against a flicker (2026-12-04): the fixed height above is the same in both layouts, so
   * a card settles on its own. Should it still go tight a 4th time on one card, it keeps the one-scroll
   * layout until the next card (or READ MORE / SHOW LESS). A single tight frame never holds: that frame is
   * normal while placement answers a card that grew (READ MORE appearing, the next task showing).
   */
  const [sqHeld, setSqHeld] = useState(false);
  const tightTimes = useRef(0);
  useEffect(() => {
    tightTimes.current = 0;
    setSqHeld(false);
  }, [view.at, view.kind, expanded]);
  useEffect(() => {
    if (!tight) return;
    tightTimes.current += 1;
    if (tightTimes.current >= 4) setSqHeld(true);
  }, [tight, view.at, view.kind, expanded]);
  const squeezed = tight || sqHeld;
  /**
   * THE INSTRUCTION STAYS (rule 14; Limiter gap 1, Distortion, 2026-11-30: on
   * a hand-off card the NEXT TASK's DO scrolled out of sight; the end card's
   * last line went under DONE): squeezed, the head, the DONE line and the
   * NOTICE scroll FIRST, while the next task's words (or the end card's) and
   * the foot stay whole — as long as that leaves the scroll a usable window.
   * Only on a card too small even for that do the words scroll as well.
   */
  /** 150 since 2026-12-04 (owner: "the full guided should always be available to read. make it scroll if
   *  necessary."): at 44 a short phone (375 x 667) showed one line of the NOTICE in a slit. Under 150 (the
   *  MORE BELOW line plus about 120 pt to read in) every word scrolls together in the card's whole height. */
  const SQUEEZE_WINDOW = 150;
  const keepWords = squeezed && maxHeight != null && maxHeight - (CARD_PAD + CARD_BORDER + botH + (ctlH > 0 ? ctlH + CARD_GAP_IN : 0) + 2 * CARD_GAP_IN) >= SQUEEZE_WINDOW;
  /**
   * THE NOTICE IS NEVER CUT (rule 65; Pixel walk 2026-12-15, D-A Distortion step 2 and Ph-A Phase step 2: the
   * display is tall, the done card was squeezed, and its NOTICE stopped mid-sentence behind "SCROLL FOR MORE"
   * while the next task's words stayed whole). On a card with a NOTICE, the head, DONE line and NOTICE stay
   * whole and fixed; the next task's words (and the WHY) scroll under them, and NEXT TASK › and ‹ BACK stay in
   * the foot. The next task's words are whole again on its own card. Only where even that leaves no window to
   * read in does the older layout come back.
   */
  const NOTICE_WHOLE_WINDOW = 56;
  /** The ▾ SCROLL FOR MORE line (styles.moreBelow minHeight). */
  const MORE_CUE_H = 22;
  /** The least height that still shows the NOTICE whole (0 = this card has no NOTICE, is not measured, or its lab
   *  keeps the 11-29 rule: noticeBeside off). */
  const noticeWholeMin =
    noticeBeside && !compact && fixedH > 0 && topH > 0 && (view.kind === 'do' || view.kind === 'free') && view.notice != null
      ? Math.round(CARD_PAD + CARD_BORDER + topH + (ctlH > 0 ? ctlH + CARD_GAP_IN : 0) + 3 * CARD_GAP_IN + MORE_CUE_H + NOTICE_WHOLE_WINDOW)
      : 0;
  const noticeWhole = squeezed && maxHeight != null && noticeWholeMin > 0 && maxHeight >= noticeWholeMin;
  const squeezeRef = useRef<ScrollView>(null);
  useEffect(() => {
    if (squeezed) squeezeRef.current?.flashScrollIndicators?.();
  }, [squeezed, view.at, view.kind]);
  /**
   * THE WHOLE CARD CAN BE READ (owner 2026-12-04: "the full guided should always be available to read. make it
   * scroll if necessary."): squeezed, no word is hidden behind a button. The WHY scrolls with the rest, and a
   * ▾ SCROLL FOR MORE line under the scroll says there is more (phones hide the scroll bar). The host never
   * scrolls for the student (rule: the walk never moves the student's view): a new card starts at its top
   * because its scroll is a new one (sqKey).
   */
  const [sqViewH, setSqViewH] = useState(0);
  const [sqContentH, setSqContentH] = useState(0);
  const [sqY, setSqY] = useState(0);
  const onSqLayout = (e: { nativeEvent: { layout: { height: number } } }) => setSqViewH(e.nativeEvent.layout.height);
  const onSqSize = (_w: number, h: number) => setSqContentH(h);
  const onSqScroll = (e: { nativeEvent: { contentOffset: { y: number } } }) => setSqY(e.nativeEvent.contentOffset.y);
  useEffect(() => {
    setSqY(0);
  }, [view.at, view.kind]);
  const sqKey = `sq:${view.kind}:${view.at}`;
  const sqOverflows = squeezed && sqViewH > 0 && sqContentH > sqViewH + 2;
  const sqMoreBelow = sqOverflows && sqContentH - (sqY + sqViewH) > 8;
  const natural = fixedH > 0 ? Math.round(fixedH + (hasScroll && !compact ? contentH : 0)) : 0;
  // PLACEMENT'S FLOOR (layout.ts placeCard minH): a card with a NOTICE needs only the room that keeps the NOTICE
  // whole (noticeWhole, below), so it sits BESIDE the display and the readouts the NOTICE talks about rather than
  // over them (Pixel walk 2026-12-15, P-B: Phaser step 3's done card covered the lit DIPS readout; L-D: Limiter's
  // end card covered the GR graph). Every other card's floor is its whole fixed part, as before.
  const placeFloor = noticeWholeMin > 0 ? Math.min(fixedH, noticeWholeMin) : fixedH;
  useEffect(() => {
    if (natural > 0) onHeight(natural, placeFloor, compact);
  }, [natural, placeFloor, onHeight, compact]);
  // Shrunk to the DO line, the whole card's parts are gone: when it comes back it is measured fresh, never placed
  // by sizes left over from before (layout.ts noteFullCard).
  useEffect(() => {
    if (!compact) return;
    setTopH(0);
    setBotH(0);
    setCtlH(0);
  }, [compact]);
  // A squeezed card draws no READ MORE (owner 2026-12-04: "the full guided should always be available to
  // read. make it scroll if necessary."): every word, the WHY too, is already in its one scroll, so the
  // button would have nothing more to show. ▴ SHOW LESS stays while the card is open.
  const moreBtn = hasScroll && onToggleMore != null && (expanded || ((overflows || folded) && !squeezed));
  /** The WHY does not fit: hidden whole until READ MORE (never a cut line). The intro card's reading still scrolls.
   *  Not on a squeezed card (2026-12-04): there every word, the WHY too, is in the one scroll. */
  const whyFolded = hasWhy && view.kind !== 'intro' && folded && !expanded && !squeezed;
  if (compact && view.kind === 'do') {
    return (
      <View
        ref={cardRef}
        collapsable={false}
        style={[styles.card, styles.cardCompact]}
        onLayout={(e) => setLayH(e.nativeEvent.layout.height)}
        accessibilityLabel={`${walkStepLabel(view.n)}: ${[...(doNow?.lead ?? []), doNow?.text ?? view.step.do].join(' ')}`}
      >
        <Text style={[styles.doText, styles.compactText]}>
          <Text style={styles.label}>{walkStepLabel(view.n)}  </Text>
          {doNow?.lead.length ? `${doNow.lead.join(' ')} ` : ''}
          {doNow?.text ?? view.step.do}
        </Text>
        <Pressable onPress={onSkip} hitSlop={10} style={styles.closeX} accessibilityRole="button" accessibilityLabel="Close the guide">
          <Text style={styles.closeXText}>✕</Text>
        </Pressable>
      </View>
    );
  }
  // TOP (fixed): head, the Tour line, DONE, the whole NOTICE.
  const topEl = (
      <View style={styles.group} onLayout={(e) => setTopH(e.nativeEvent.layout.height)}>
      <View style={styles.cardHead}>
        <Text style={[styles.headText, justDone || allDone ? styles.headDone : null]} accessibilityRole="header" numberOfLines={2}>
          {head}
        </Text>
        {view.kind === 'listen' ? <Text style={styles.soundTag}>{WALK_TEXT.needsSound}</Text> : null}
        {/* SKIP on every card (past this card only, owner 2026-12-30) and ✕ (out
            of the guide): up here, so the card stays short on a small phone. */}
        {view.kind === 'free' ? null : (
          <Pressable onPress={onSkipCard} hitSlop={8} style={styles.skipBtn} accessibilityRole="button" accessibilityLabel={view.kind === 'intro' ? 'Skip the guide' : view.kind === 'tour' ? 'Skip this card' : 'Skip this step'}>
            <Text style={styles.skipText}>{WALK_TEXT.skip}</Text>
          </Pressable>
        )}
        <Pressable onPress={onSkip} hitSlop={10} style={styles.closeX} accessibilityRole="button" accessibilityLabel="Close the guide">
          <Text style={styles.closeXText}>✕</Text>
        </Pressable>
      </View>
      {/* The Tour line: the instruction, never in the scroll. */}
      {view.kind === 'tour' ? <Text style={styles.lead}>{view.card.line}</Text> : null}
      {view.kind === 'tour' && restore?.where === 'tour'
        ? restore.lines.map((l) => (
            <Text key={l} style={styles.hint} accessibilityLiveRegion="polite">
              {l}
            </Text>
          ))
        : null}
      {/* DONE and the NOTICE: never in the scroll (only the WHY may fold). */}
      {noticeOf && justDone && noticeOf.step.doneLine ? <Text style={styles.doneLine}>{noticeOf.step.doneLine}</Text> : null}
      {noticeOf && restore?.where === 'notice' ? (
        <View style={styles.part}>
          <Text style={styles.label}>{WALK_TEXT.notice}</Text>
          {restore.lines.map((l) => (
            <Text key={l} style={styles.hint} accessibilityLiveRegion="polite">
              {l}
            </Text>
          ))}
        </View>
      ) : noticeOf ? (
        <View style={styles.part}>
          <Text style={styles.label}>{WALK_TEXT.notice}</Text>
          <Text style={styles.text}>{firstSentence(noticeOf.step.notice)[0]}</Text>
          {firstSentence(noticeOf.step.notice)[1] ? <Text style={styles.text}>{firstSentence(noticeOf.step.notice)[1]}</Text> : null}
        </View>
      ) : null}
      </View>
  );
  const scrollInner = (
    <>
        {view.kind === 'intro' ? (
          <>
            {term ? (
              <View style={styles.part}>
                <Text style={[styles.termTitle, walkIntro ? styles.termTitleSmall : null]} accessibilityRole="header">
                  {term.title}
                </Text>
                <View style={styles.termRule} />
                <Text style={[styles.termBody, walkIntro ? styles.termBodySmall : null]}>{term.plainEnglish}</Text>
              </View>
            ) : null}
            {walkIntro ? (
              <>
                {/* CALM (owner 2026-11-29): what they'll learn, what happens next. */}
                <Text style={styles.lead}>{walkIntro.learn}</Text>
                <Text style={styles.text}>{walkIntro.next}</Text>
              </>
            ) : intro ? (
              <>
                <View style={styles.part}>
                  <Text style={styles.label}>{SCREEN_INTRO_TEXT.learning}</Text>
                  <Text style={styles.lead}>{intro.learning}</Text>
                </View>
                <View style={styles.part}>
                  <Text style={styles.label}>{SCREEN_INTRO_TEXT.start}</Text>
                  <Text style={styles.text}>{intro.start}</Text>
                </View>
              </>
            ) : null}
          </>
        ) : null}
        {hasWhy && noticeOf ? (
          <View style={styles.part}>
            <Text style={styles.label}>{WALK_TEXT.why}</Text>
            <Text style={styles.textSub}>{noticeOf.step.why}</Text>
          </View>
        ) : null}
    </>
  );
  // BOTTOM (fixed): ▾ MORE, the next task's DO, hints.
  const wordsEl = (
      <View
        style={styles.group}
        onLayout={(e) => {
          setBotH(e.nativeEvent.layout.height);
          setBotHadMore(!!moreBtn);
        }}
      >
      {moreBtn ? (
        <Pressable
          onPress={onToggleMore}
          onLayout={(e) => setMoreRowH(e.nativeEvent.layout.height)}
          hitSlop={8}
          style={styles.moreBtn}
          accessibilityRole="button"
          accessibilityLabel={expanded ? 'Show less' : 'Read more'}
        >
          <Text style={styles.more}>{expanded ? WALK_TEXT.less : WALK_TEXT.more}</Text>
        </Pressable>
      ) : null}
      {/* The DO line stays OUTSIDE the scroll: always in view. */}
        {view.kind === 'do' ? (
          <View style={[styles.part, view.notice ? styles.nextDo : null]}>
            {/* NEXT TASK waits for a beat or a tap (segue.ts): hidden, its room kept. */}
            <View
              style={[styles.part, view.notice && nextHidden ? styles.nextWaiting : null]}
              accessibilityElementsHidden={view.notice != null && nextHidden}
              importantForAccessibility={view.notice && nextHidden ? 'no-hide-descendants' : 'auto'}
            >
              {view.notice ? <Text style={styles.label}>{nextTaskLabel(view.n)}</Text> : null}
              {(doNow?.lead ?? []).map((l) => (
                <Text key={l} style={styles.keepLead} accessibilityLiveRegion="polite">
                  {l}
                </Text>
              ))}
              <Text style={styles.doText}>{doNow?.text ?? view.step.do}</Text>
            </View>
            {/* NEXT TASK › is in the foot now (ctlEl), never in a scroll. */}
          </View>
        ) : null}
        {view.kind === 'free' ? (
          <View style={[styles.part, view.notice ? styles.nextDo : null]}>
            {view.notice || allDone ? <Text style={[styles.label, styles.labelDone]}>{SEGUE_TEXT.freePlay}</Text> : null}
            {skippedAny ? null : <Text style={styles.doText}>{freePlay}</Text>}
            {endNext ? <Text style={styles.doText}>{endNext}</Text> : null}
            {/* Names GUIDE ME (owner 2026-11-29): run it again from the big button or the ⓘ. */}
            <Text style={styles.note}>{SCREEN_INTRO_WALK_NOTE}</Text>
          </View>
        ) : null}
        {shownHints.map((h) => (
          <Text key={h} style={styles.hint} accessibilityLiveRegion="polite">
            {h}
          </Text>
        ))}
      </View>
  );
  // NEXT TASK › stays for as long as the NOTICE is up (2026-12-04): first it shows the next task, then it folds
  // the NOTICE away, so a card that covers an open tray always has a way on.
  // IN THE FOOT, NEVER IN A SCROLL (Pixel walk 2026-12-15, G-C: on Gate step 5's done card NEXT TASK › sat
  // below "SCROLL FOR MORE", so the student had to scroll to go on). It is drawn with ‹ BACK, which never scrolls.
  const nextTaskBtn =
    view.kind === 'do' && view.notice && (nextHidden || (onDropNotice != null && !showNext)) ? (
      <Pressable
        onPress={nextHidden ? onRevealNext : onDropNotice}
        hitSlop={8}
        style={nextHidden ? styles.revealNext : styles.goNext}
        accessibilityRole="button"
        accessibilityLabel={nextHidden ? 'Show the next task' : 'Go to the next task'}
      >
        <Text style={styles.revealNextText}>{SEGUE_TEXT.nextTaskButton}</Text>
      </Pressable>
    ) : null;
  /** Beside a lone ‹ BACK it shares BACK's row, so the foot is no taller than before. */
  const taskInRow = nextTaskBtn != null && nav && !fwd;
  // THE FOOT (fixed, never clipped): NEXT TASK ›, the idle row and the nav buttons.
  const ctlEl = (
      <View style={styles.group} onLayout={(e) => setCtlH(e.nativeEvent.layout.height)}>
      {nextTaskBtn && !taskInRow ? nextTaskBtn : null}
      {idle ? (
        <View style={styles.idleRow}>
          <Pressable onPress={onSkipStep} hitSlop={6} style={styles.linkBtn} accessibilityRole="button" accessibilityLabel="Skip this step">
            <Text style={styles.linkText}>{WALK_TEXT.skipStep}</Text>
          </Pressable>
          {canShow ? (
            <Pressable onPress={onShow} hitSlop={6} style={[styles.navBtn, styles.primary, styles.showBtn]} accessibilityRole="button" accessibilityLabel="Show me: set it for me">
              <Text style={[styles.navText, styles.primaryText]}>{WALK_TEXT.showMe}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {nav ? (
        <View style={styles.navRow}>
          {canBack ? (
            <Pressable onPress={onBack} style={[styles.navBtn, fwd ? null : styles.backAlone]} accessibilityRole="button" accessibilityLabel="Back: the card before">
              <Text style={styles.navText}>{WALK_TEXT.back}</Text>
            </Pressable>
          ) : null}
          {taskInRow ? <View style={styles.navTask}>{nextTaskBtn}</View> : null}
          {!fwd ? null : view.kind === 'free' ? (
            <Pressable onPress={onDone} style={[styles.navBtn, styles.primary]} accessibilityRole="button" accessibilityLabel="Done">
              <Text style={[styles.navText, styles.primaryText]}>{WALK_TEXT.done}</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={nextLocked ? undefined : onNext}
              disabled={nextLocked}
              style={[styles.navBtn, styles.primary, nextLocked ? { opacity: 0.35 } : null]}
              accessibilityRole="button"
              accessibilityState={{ disabled: nextLocked }}
              accessibilityLabel={primaryLabel ?? (view.kind === 'listen' ? (listen?.label ?? 'Next task') : 'Next')}
            >
              <Text style={[styles.navText, styles.primaryText]}>{primaryLabel ?? (view.kind === 'listen' ? (listen?.text ?? SEGUE_TEXT.nextTaskButton) : WALK_TEXT.next)}</Text>
            </Pressable>
          )}
        </View>
      ) : null}
      </View>
  );
  // ▾ SCROLL FOR MORE: its own line under the scroll, never over a word. The line stays while the words
  // overflow (only its text goes at the end), so reaching the end does not resize the scroll under the finger.
  const moreCue = sqOverflows ? (
    <View
      style={styles.moreBelow}
      accessibilityElementsHidden={!sqMoreBelow}
      importantForAccessibility={sqMoreBelow ? 'auto' : 'no-hide-descendants'}
    >
      <Text style={styles.moreBelowText} accessibilityLabel="More below: scroll down to read it">
        {sqMoreBelow ? WALK_TEXT.moreBelow : ' '}
      </Text>
    </View>
  ) : null;
  return (
    <View
      ref={cardRef}
      collapsable={false}
      style={[styles.card, maxHeight ? { maxHeight } : null, justDone && doneGreen ? styles.cardDone : null]}
      onLayout={(e) => setLayH(e.nativeEvent.layout.height)}
      accessibilityLabel={head}
    >
      {noticeWhole ? (
        <>
          {topEl}
          <ScrollView ref={squeezeRef} style={styles.squeezeScroll} key={sqKey} contentContainerStyle={styles.squeezeBody} showsVerticalScrollIndicator onLayout={onSqLayout} onContentSizeChange={onSqSize} onScroll={onSqScroll} scrollEventThrottle={64}>
            {wordsEl}
            {hasScroll && !whyFolded ? scrollInner : null}
          </ScrollView>
          {moreCue}
        </>
      ) : squeezed && keepWords ? (
        <>
          <ScrollView ref={squeezeRef} style={styles.squeezeScroll} key={sqKey} contentContainerStyle={styles.squeezeBody} showsVerticalScrollIndicator onLayout={onSqLayout} onContentSizeChange={onSqSize} onScroll={onSqScroll} scrollEventThrottle={64}>
            {topEl}
            {hasScroll && !whyFolded ? scrollInner : null}
          </ScrollView>
          {moreCue}
          {wordsEl}
        </>
      ) : squeezed ? (
        <>
          <ScrollView ref={squeezeRef} style={styles.squeezeScroll} key={sqKey} contentContainerStyle={styles.squeezeBody} showsVerticalScrollIndicator onLayout={onSqLayout} onContentSizeChange={onSqSize} onScroll={onSqScroll} scrollEventThrottle={64}>
            {topEl}
            {hasScroll && !whyFolded ? scrollInner : null}
            {wordsEl}
          </ScrollView>
          {moreCue}
        </>
      ) : (
        <>
          {topEl}
          {hasScroll ? (
      <ScrollView
        ref={scrollRef}
        key={`body:${cardKey}`}
        style={[styles.bodyScroll, whyFolded ? styles.bodyFolded : null]}
        contentContainerStyle={styles.body}
        showsVerticalScrollIndicator
        onLayout={(e) => {
          setViewH(e.nativeEvent.layout.height);
          setViewAt(cardKey);
        }}
        onContentSizeChange={(_w, h) => {
          setContentH(h);
          setContentAt(cardKey);
        }}
        onScroll={(e) => setScrollY(e.nativeEvent.contentOffset.y)}
        scrollEventThrottle={64}
      >
            {scrollInner}
      </ScrollView>
          ) : null}
          {wordsEl}
        </>
      )}
      {ctlEl}
    </View>
  );
}

const styles = StyleSheet.create({
  // Below the Screen Guide's own overlay (zIndex 100), above the rack's trays.
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 90, elevation: 90 },
  pane: { position: 'absolute', backgroundColor: DIM },
  hidePane: { position: 'absolute', backgroundColor: '#000', borderRadius: 6 },
  spot: { position: 'absolute', borderWidth: 1.5, borderColor: 'rgba(255,198,77,.9)', borderRadius: 10 },
  spotLow: { borderWidth: 2 },
  // READY (owner 2026-11-29: "the slider is not undimmed and in a ready
  // state"): an outline only, outside the control — nothing is ever drawn
  // over the control itself, so it looks exactly as with no walk running.
  tap: { position: 'absolute', borderWidth: 3, borderColor: colors.amber, borderRadius: 12 },
  tapLow: {},
  cardSlot: { position: 'absolute', left: CARD_GAP, right: CARD_GAP, alignItems: 'center' },
  unplaced: { opacity: 0 },
  // SQUEEZED card: the words scroll together above the foot's controls.
  squeezeScroll: { flexShrink: 1, flexGrow: 0 },
  // paddingRight: the words (and NEXT TASK ›) keep clear of the scroll bar.
  squeezeBody: { gap: 6, paddingRight: 8 },
  // ▾ SCROLL FOR MORE: a line of its own under the scroll (11.5 pt, 22 pt tall).
  moreBelow: { alignSelf: 'center', minHeight: 22, justifyContent: 'center', paddingHorizontal: 14, flexShrink: 0 },
  moreBelowText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11.5, letterSpacing: 1, color: colors.amber },
  card: {
    width: '100%',
    maxWidth: 480,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,198,77,.6)',
    backgroundColor: '#101014',
    paddingHorizontal: 13,
    // A little tighter (2026-11-29): the whole instruction fits on a 375 x 667 phone.
    paddingTop: 8,
    paddingBottom: 8,
    gap: 6,
    overflow: 'hidden',
  },
  // The card's fixed parts, grouped so their true height is measured.
  group: { gap: 6, flexShrink: 0 },
  cardCompact: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 7, paddingBottom: 7 },
  compactText: { flex: 1, fontSize: 13, lineHeight: 17 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headText: { flex: 1, fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 1.1, color: colors.amber },
  soundTag: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 10.5,
    letterSpacing: 1,
    color: colors.textSub,
    borderWidth: 1,
    borderColor: '#3a3a44',
    borderRadius: 5,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  skipBtn: { minHeight: 30, paddingHorizontal: 9, borderRadius: 8, borderWidth: 1, borderColor: '#2a2a31', alignItems: 'center', justifyContent: 'center' },
  skipText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11.5, letterSpacing: 1.1, color: colors.textSecondary },
  closeX: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: '#2a2a31', alignItems: 'center', justifyContent: 'center' },
  closeXText: { fontFamily: fonts.barlowSemiBold, fontSize: 14, color: colors.textSecondary },
  bodyScroll: { flexGrow: 0, flexShrink: 1 },
  body: { gap: 6 },
  part: { gap: 2 },
  // READ MORE: a real button (≥ 32 pt tall to tap), not a hint.
  moreBtn: { alignSelf: 'flex-end', minHeight: 32, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,198,77,.55)' },
  more: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: colors.amber },
  // HANDOFF: the next task in its own block, under a clear divider.
  nextDo: { borderTopWidth: 1.5, borderTopColor: 'rgba(255,198,77,.35)', paddingTop: 8, marginTop: 2 },
  nextWaiting: { opacity: 0 },
  revealNext: { minHeight: 34, justifyContent: 'center' },
  navTask: { flex: 1, alignItems: 'flex-end', justifyContent: 'center' },
  // …and once the next task's words show, the same button sits under them, in the flow (never on top of a line).
  goNext: { alignSelf: 'flex-end', minHeight: 30, justifyContent: 'center' },
  revealNextText: { fontFamily: fonts.barlowSemiBold, fontSize: 14, color: colors.amber },
  tick: { position: 'absolute', borderWidth: 2.5, borderColor: colors.green, borderRadius: 10 },
  tickMark: { position: 'absolute', top: -11, right: -7, fontFamily: fonts.barlowSemiBold, fontSize: 16, lineHeight: 18, color: colors.green },
  // A value the step needs back: said first, in amber, before the DO.
  keepLead: { fontFamily: fonts.barlowSemiBold, fontSize: 13.5, lineHeight: 18, color: colors.amber },
  // DONE: green head, the line saying what was done, the green border.
  headDone: { color: colors.green },
  labelDone: { color: colors.green },
  // The WHY, folded: hidden whole (never a line cut in half); READ MORE opens the card.
  bodyFolded: { height: 0, flexGrow: 0, flexShrink: 0 },
  doneLine: { fontFamily: fonts.barlowSemiBold, fontSize: 14, lineHeight: 19, color: colors.green },
  cardDone: { borderColor: colors.green },
  label: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.2, color: colors.amber },
  labelGap: { marginTop: 4 },
  lead: { fontFamily: fonts.barlowMedium, fontSize: 14, lineHeight: 19, color: colors.textPrimary },
  text: { fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 18, color: colors.textPrimary },
  textSub: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 17, color: colors.textSecondary },
  doText: { fontFamily: fonts.barlowSemiBold, fontSize: 14, lineHeight: 19, color: colors.textPrimary },
  note: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSecondary },
  hint: { fontFamily: fonts.barlowMedium, fontSize: 12.5, lineHeight: 17, color: colors.amber },
  termTitle: { fontFamily: fonts.oswaldMedium, fontSize: 19, lineHeight: 24, color: colors.textPrimary },
  termTitleSmall: { fontSize: 15, lineHeight: 19 },
  termBodySmall: { fontSize: 12.5, lineHeight: 17 },
  termRule: { width: 36, height: 2, backgroundColor: colors.amber, borderRadius: 1, marginVertical: 2 },
  termBody: { fontFamily: fonts.barlowMedium, fontSize: 14, lineHeight: 19, color: colors.textSecondary },
  idleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  linkBtn: { flex: 1, minHeight: 34, justifyContent: 'center' },
  linkText: { fontFamily: fonts.barlowSemiBold, fontSize: 13, color: colors.textSecondary },
  showBtn: { flex: 0, minWidth: 104, paddingHorizontal: 16 },
  navRow: { flexDirection: 'row', gap: 8 },
  /** ‹ BACK with no NEXT beside it: a small key at the left, never a full-width bar over the task. */
  // Both ways once broke it. Web: `flex: 0` alone is a 0-wide basis, and the key shrank to its padding with
  // "‹" and "BACK" on two lines (seen 2026-12-14 at 375 wide), so the longhands are spelled out.
  // Phone: the longhands alone do not undo navBtn's `flex: 1` (native layout reads an 'auto' basis with
  // a positive flex as 0): an empty tall box, "‹ BACK" clipped one letter a line (Pixel 2026-12-14, Gate
  // STEP 1), so `flex: 0` is there too. minWidth keeps the words whole on both.
  backAlone: { flex: 0, flexGrow: 0, flexShrink: 0, flexBasis: 'auto', minWidth: 96, alignSelf: 'flex-start', paddingHorizontal: 18 },
  navBtn: { flex: 1, minHeight: 36, borderRadius: 8, borderWidth: 1, borderColor: '#2a2a31', alignItems: 'center', justifyContent: 'center' },
  primary: { borderColor: 'rgba(255,198,77,.5)', backgroundColor: 'rgba(255,198,77,.12)' },
  navText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.1, color: colors.textSecondary },
  primaryText: { color: colors.amber },
});
