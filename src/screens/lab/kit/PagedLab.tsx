/**
 * PagedLab — the shared shell for the paged labs: the SHARED LAB NAVIGATION
 * (kit/LabNavBar, owner 2026-09-30 — LabHeader over one strip
 * `[⏮] [‹ PREV]  MODULE / n / N ▾  [NEXT ›]`, CONTENTS from the readout, an
 * in-flow NEXT at the end of the reading, nothing pinned at the bottom),
 * reduced-motion aware, progress in ape:<labId>:v1. Pages are components
 * receiving a small ctx.
 *
 * NEXT marks the page done (unless `manualDone`) and advances — today's
 * semantics, now behind the hook's one 400 ms tap lock. Before the lock a
 * double tap on the second-to-last page marked an UNSEEN last page done and
 * banked its `p<n>` credit through onPageDone (Patchbay, Connector Select).
 * A CONTENTS jump never marks anything.
 *
 * CONSUMERS (checked 2026-09-11) — SEVEN labs, not the original three:
 *   Sound Envelope · Speech & Voice · Smart Processors (De-Esser) ·
 *   Connector Select · Patchbay · Beginning Mixing · Advanced Mixing.
 * It is also no longer "visual-only": Connector Select and Patchbay are
 * assessment-bearing and wired to labCompletion. Re-count the importers
 * before assuming the blast radius of a change here.
 *
 * API contract (all seven labs depend on it — additive changes only):
 *   PageCtx  { reduceMotion, markDone, isDone, goTo? }
 *   PageDef  { title, short, Component, manualDone? }
 *
 * THE LAST PAGE ENDS ON THE WHAT'S-LEFT SCREEN (owner 2026-09-29: "every lab
 * ends with a 'what's left' screen"; keep credit, always allow review and
 * redo). FINISH used to just go back. It now opens LabEndScreen in place of
 * the page: every page not yet done by name with a jump link, the check (if
 * authored) as its own row, PRACTISE AGAIN (page 1, clears nothing) and DONE.
 * FINISH is never held any more — an unpassed check is listed, not a wall.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { AccessibilityInfo, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScrollLockProvider } from '../scrollLock';
import { BRING_MARGIN, BringIntoViewProvider, bringDelta, type BringIntoView } from './bringIntoView';
import { revealDelta, revealStep, WalkRevealProvider, type WalkRevealApi } from '../../../features/lab/walkthrough/pageReveal';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../../../theme/tokens';
// Tablet (owner 2026-09-29): a document page — prose and figures, each
// figure opening full screen — reads in the centred reading column instead of
// running 990 pt wide. No-op on a phone.
import { readingColumn } from '../../../theme/readingColumn';
import { AccuracyNote } from '../../../components/AccuracyNote';
import { useAnimationsAllowed } from '../../../features/settings/a11y';
import { forgetHeldPaged, heldPaged, holdPagedProgress, isPagedProgressUnreadable, loadPagedProgress, resetPagedProgress, savePagedProgress, type PagedProgress } from '../../../features/lab/pagedProgress';
import { useLabCompletionUnreadable } from '../../../features/lab/labCompletion';
import { ProgressUnreadableNote } from './ProgressUnreadableNote';
import { GuestStartReminder } from '../../../features/lab/GuestStartReminder';
import { confirmDialog } from '../../../lib/confirm';
import { useEntitlement } from '../../../features/commercial/EntitlementProvider';

/** The longest a page body waits for the saved place (see awaitingRestore). */
export const RESTORE_WAIT_MS = 200;

export type PageCtx = {
  reduceMotion: boolean;
  markDone: () => void;
  isDone: boolean;
  /** Jump to another page by index (clamped, scrolls to top, persisted).
   *  Optional so any hand-built ctx from before it existed still type-checks. */
  goTo?: (index: number) => void;
  /** ADDITIVE (2026-10-18, DJ Systems Lab): whether page `index` counts as
   *  done — the same test the what's-left screen uses (done here, or its
   *  credit banked). Lets a closing page tick only what was really done. */
  isPageDone?: (index: number) => boolean;
};

export type PageDef = {
  title: string;
  short: string;
  Component: (p: { ctx: PageCtx }) => JSX.Element;
  /** The page marks ITSELF done (a checks page that needs its answers): NEXT /
   *  FINISH will not mark it on the learner's behalf. (FINISH used to stay
   *  disabled until it had; since owner 2026-09-29 it opens the what's-left
   *  screen, which lists the unmarked page instead.) */
  manualDone?: boolean;
  /** ADDITIVE (owner decision 1, 2026-11-14: "done = work done"): the page
   *  has NO goal or check — reading it through (NEXT / FINISH at its foot) is
   *  its work, so NEXT marks it. A page WITH a goal or check is `manualDone`
   *  and calls ctx.markDone() only when it is met. A page that declares
   *  neither keeps the old behavior (NEXT marks it) so nothing earned is lost;
   *  test/labFixes_20261114_S2 lists undeclared pages per lab (shrink-only). */
  reading?: true;
  /** ADDITIVE (2026-10-10, Patchbay rack conversion — the branch
   *  soundsystems/SsPagedLab carried locally): the page renders a RackUnit,
   *  so the shell gives it the FULL HEIGHT and no ScrollView of its own. The
   *  rack pins the display and the dock, owns the scroll well between them,
   *  and draws the in-flow NEXT / FINISH at the well's end (LabNavContext).
   *  The calibration note rides the header as the compact chip. */
  rack?: boolean;
  /** ADDITIVE (owner 2026-10-31, Screen Guide): "this page, explained" — the
   *  header draws the ⓘ key and the stepped guide opens over the page (its
   *  steps measured away from the Rack Unit's display / dock on a `rack`
   *  page). Wins over PagedLab's `pageGuide` for this page. Omitted = no key. */
  guide?: ScreenGuide;
};

/**
 * The OS "reduce motion" switch, subscribed — `animationsAllowed()` is a
 * synchronous read that cannot re-render this shell when the phone setting
 * flips mid-session, so the OS side is mirrored here and ORed in.
 */
function useOsReduceMotion(): boolean {
  const [rm, setRm] = useState(false);
  useEffect(() => {
    let alive = true;
    void AccessibilityInfo.isReduceMotionEnabled?.()
      .then((v) => { if (alive) setRm(!!v); })
      .catch(() => { /* older platforms do not report it */ });
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (v: boolean) => setRm(!!v));
    return () => { alive = false; sub?.remove?.(); };
  }, []);
  return rm;
}

import { LabUnderstandingCheck } from '../../../components/LabUnderstandingCheck';
import { LabUnderstandingBlock } from '../../../components/LabUnderstandingBlock';
import { UNDERSTANDING_UNIT, understandingFor } from '../../../features/lab/understanding';
import { trainingKeyForCheck } from '../../../features/lab/trainingLabKeys';
import { reportTrainingComplete } from '../../../features/lab/trainingSignal';
import { markLabUnit, registerLabUnits, useLabClearedUnits, useLabKeysDone, type LabKey } from '../../../features/lab/labCompletion';

const NO_KEYS: readonly string[] = [];
/** The end-screen row of a `creditCheckLabId` check (never a page index). */
const CREDIT_CHECK_ROW = 'credit-check';
/** A scroll this page asks for (a guide reveal, a page change) is over within this long: scroll events after
 *  it are the student's own (web only, see `onScroll`). */
const OWN_SCROLL_MS = 1000;
import { LabEndScreen, type LabEndUnit } from './LabEndScreen';
import { pageReadRule, pageTaskRule } from './labEnd';
import { LabHeader, LabNavBar, LabNavProvider, LabNextButton, LabNounProvider, useLabNav, type LabNavUnit } from './LabNavBar';
import type { UnitNoun } from './labNav';
import { safeGoBack } from '../../../lib/safeGoBack';
import { ProNoteButton, ProNoteIntro } from '../../../features/lab/ProNote';
// Screen Guide (owner 2026-10-31): opt-in header ⓘ + stepped overlay.
import { ScreenGuideHost, type ScreenGuide } from '../../../features/lab/screenGuide';

export function PagedLab({ labId, title, subtitle, pages, onPageDone, onStartOver, creditLabKey, pageCreditKeys = NO_KEYS, proNote = false, handsOnDetail, pageDetail, accuracyDetail, optionalPage, labDoneKey, creditCheckLabId, creditCheckTitle, pageGuide, endGuide, accuracy = true, accuracyVariant, unitNoun = 'module' }: {
  labId: string;
  title: string;
  subtitle: string;
  pages: PageDef[];
  /** ADDITIVE (2026-09-10, Patchbay lab-credit bridge): fires once each time a
   *  page is newly marked done — lets a lab feed external completion tracking
   *  (labCompletion units) without touching the shell's own persistence. */
  onPageDone?: (index: number) => void;
  /** ADDITIVE (2026-12-14, Pro Audio Safety Lab, code audit S-C-001): fires
   *  each time a START OVER practice reset has cleared this lab's page marks —
   *  lets a lab that keeps visit-only progress OUTSIDE its pages (the Safety
   *  lab's passed assessment gates) clear it with them, so the fresh run
   *  really starts fresh. Omitted = nothing more happens, exactly as before. */
  onStartOver?: () => void;
  /** ADDITIVE (owner 2026-09-29, the what's-left screen): the labCompletion
   *  key this lab banks certificate credit under, one unit per page named
   *  `p<n>` (1-based — the Patchbay / Connector Select convention). Banked
   *  pages read CREDITED on the end screen even after START OVER (PRACTICE). */
  creditLabKey?: LabKey;
  /** ADDITIVE (toddler pass 2026-10-13): a lab whose credit is ONE KEY PER
   *  PAGE (Mixing: mxb_/mxa_, in page order — a STABLE module-level array).
   *  A page whose key is done reads CREDITED after START OVER (PRACTICE),
   *  exactly like creditLabKey's `p<n>` units. */
  pageCreditKeys?: readonly string[];
  /** ADDITIVE (owner 2026-10-07): a Mixing-family lab — shows the "Knowing When
   *  to Bring In a Pro" note on first open (once per device, shared flag) and a
   *  small link to it on the first page (src/features/lab/ProNote.tsx). */
  proNote?: boolean;
  /** ADDITIVE (owner ruling 2026-10-14, #16): the what's-left line under a
   *  HANDS-ON page (`manualDone`, not the check) that is not done yet. NEXT
   *  still moves on — it just does not count that page — so the end screen
   *  says plainly why it is still listed. Since the lab fix round 2026-11-14
   *  (quick win 17) it is printed ONCE above the list (HOW A PAGE COUNTS),
   *  never under each row. Omitted = the shared pageTaskRule(unitNoun). */
  handsOnDetail?: string;
  /** ADDITIVE (2026-10-18, DJ Systems Lab, learning review X5): the what's-
   *  left line for page `index` when it is not done — e.g. its unmet goals by
   *  name: the row's OWN "what is missing" line (2026-11-14: the only line a
   *  row carries; undefined = no line under that row). A page that is done
   *  (or banked) shows no line at all (2026-10-19). */
  pageDetail?: (index: number) => string | undefined;
  /** ADDITIVE (2026-10-18, DJ Systems Lab): the lab's own calibration caveat,
   *  shown emphasised at the top of the ⚖️ note (AccuracyNote `detail`) on
   *  every page. Omitted = the standard note, exactly as before. */
  accuracyDetail?: string;
  /** ADDITIVE (2026-10-18, DJ Systems Lab): page `index` is an OPTIONAL path
   *  (an equipment path a learner may skip). CONTENTS marks it optional, the
   *  what's-left screen lists it under OPTIONAL PATHS without counting it,
   *  and the lab counts as done once every OTHER page is. Omitted = every
   *  page is required, exactly as before. */
  optionalPage?: (index: number) => boolean;
  /** ADDITIVE (2026-10-27, DJ Systems Lab [MD:R3]): the WHOLE-LAB training key
   *  (trainingLabKeys, e.g. tr_dj) this lab completes once every required page
   *  is done — the same "lab done" rule as `optionalPage` above. Reported
   *  through reportTrainingComplete, so the labCompletion queue's rules hold
   *  (guests held for the sign-in hand-off, preview earns nothing, an unsent
   *  key is retried). Omitted = the lab reports no whole-lab key, as before. */
  labDoneKey?: string;
  /** ADDITIVE (owner 2026-10-31, Screen Guide): the guide for page `index`
   *  (undefined = no ⓘ on that page) — for a lab that keeps its guides in its
   *  own content file instead of on each PageDef. `PageDef.guide` wins. The
   *  appended check page and the what's-left screen never show a key unless
   *  this returns one for the check's index. */
  pageGuide?: (index: number) => ScreenGuide | undefined;
  /** ADDITIVE (owner 2026-10-31): the guide for the what's-left screen. */
  endGuide?: ScreenGuide;
  /** ADDITIVE (owner 2026-10-31): the AccuracyNote — the compact header chip
   *  on a rack page, the in-flow note on a reading page. Default true
   *  (unchanged). A CONCEPT lab with guides passes false so the ⓘ takes the
   *  chip's spot; live-mic / real-measurement labs keep it. */
  accuracy?: boolean;
  /** ADDITIVE (lab fix round 2026-11-14, S3's shared need): which AccuracyNote
   *  the pages show — 'tool' (the default, unchanged) or 'about' (a CONCEPT
   *  lesson's plain scope note). Passed to both AccuracyNote calls below. */
  accuracyVariant?: 'tool' | 'about';
  /** ADDITIVE (owner decision 3, 2026-11-14: one name per unit of progress):
   *  the lab's ONE unit noun — module (default) / lesson / chapter / step. The
   *  strip, CONTENTS, the end screen (lead, WHERE TO START, HOW A … COUNTS)
   *  all use it. Before, the strip said MODULE while the end screen said page. */
  unitNoun?: UnitNoun;
  /** ADDITIVE (D41 K8, 2026-11-01): the lab whose understanding check is this
   *  lab's CERTIFICATE credit when this lab has no check of its own (De-Esser
   *  → 'smart-processors'). With questions authored there, the what's-left
   *  screen lists that check as its own CHECK row (cleared from its banked
   *  unit, never removed) and draws the check right on the end screen, so
   *  LAB COMPLETE never shows above an unpassed check. Omitted = as before. */
  creditCheckLabId?: string;
  /** The heading on that check (default: this lab's title). */
  creditCheckTitle?: string;
}) {
  // The note is owed: the guest reminder waits, so two popups never present together.
  const [proNoteOwed, setProNoteOwed] = useState(proNote);
  /**
   * ⛔ THE UNDERSTANDING CHECK IS APPENDED HERE, FOR ALL 33 PagedLab LABS AT
   * ONCE (owner 2026-09-20). Member labs recorded no progress at all, so a
   * credential that required one could never be satisfied; passing this check
   * is what completes the lab.
   *
   * It is opt-in BY DATA, not by flag: a lab gets the page the moment Computer
   * B authors its questions, and until then there is no page and no promise of
   * one. Stubbing a placeholder test would be worse than having none, because
   * this one grants credit.
   */
  const check = understandingFor(labId);
  const pagesWithCheck = useMemo(
    () =>
      check
        ? [
            ...pages,
            {
              title: 'Check your understanding',
              short: 'CHECK',
              // Self-marking: NEXT / FINISH never mark it; the what's-left
              // screen lists it until every question is right.
              manualDone: true,
              Component: ({ ctx }: { ctx: PageCtx }) => (
                <LabUnderstandingCheck
                  labTitle={title}
                  questions={check}
                  passed={ctx.isDone}
                  onPassed={() => {
                    ctx.markDone();
                    // Server credit rides the same queue every af_* lab uses,
                    // so an offline pass is retried rather than lost.
                    registerLabUnits(labId as never, [UNDERSTANDING_UNIT]);
                    markLabUnit(labId as never, UNDERSTANDING_UNIT);
                    // Certificate credit (owner 2026-10-13): the lab's tr_ key, when this
                    // check is what completes a whole training lab (trainingLabKeys).
                    reportTrainingComplete(trainingKeyForCheck(labId));
                  }}
                />
              ),
            } satisfies PageDef,
          ]
        : pages,
    [check, pages, labId, title],
  );


  // Every page done — or, with optional paths, every REQUIRED page done.
  const optionalRef = useRef(optionalPage);
  optionalRef.current = optionalPage;
  const allDone = useCallback(
    (completed: readonly number[]): boolean => {
      const opt = optionalRef.current;
      if (!opt) return completed.length >= pagesWithCheck.length;
      return pagesWithCheck.every((_, i) => opt(i) || completed.includes(i));
    },
    [pagesWithCheck],
  );

  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [progress, setProgress] = useState<PagedProgress | null>(null);
  /** This lab's saved pages could NOT BE READ (owner 2026-10-03, "do 2";
   *  D51): the strip's ticks and the what's-left list are a stand-in, so the
   *  shared note says so — never "not started". Every page stays open. */
  const [pagesUnreadable, setPagesUnreadable] = useState(false);
  // Latest persisted state, so two writes in one tap (mark done + advance)
  // never clobber each other through a stale render closure.
  const progressRef = useRef<PagedProgress | null>(null);
  // HOUSE GUEST RULE (bug pass 2026-09-30): a signed-out guest's place is
  // neither restored nor saved — the end screen tells them "nothing here is
  // saved". `resolved` REQUIRED: the provider boots at 'anonymous', and a
  // signed-in learner must not be treated as a guest before the tier is known.
  const { entitlement, resolved } = useEntitlement();
  const guestRef = useRef(false);
  const isGuest = resolved && entitlement === 'anonymous';
  guestRef.current = isGuest;
  // A copy restored AS A GUEST is the empty guest copy. If the tier later turns
  // out signed-in (a failed first read reads 'anonymous'), saving it would
  // write that empty copy over real progress — credit is never removed. So a
  // guest-loaded copy is never saved (bug pass 3, 2026-09-30).
  const loadedAsGuestRef = useRef(false);
  // A GUEST'S PAGES REACH THE ACCOUNT (owner ruling 2026-10-01: "if in same
  // session guest signs in then current session is saved and stored").
  // Instead of saving, a guest's finished pages and place are HELD
  // (holdPagedProgress) by the shared ledger, features/lab/sessionCarry,
  // which writes them to the first account signed into in this app session
  // — and to the same account when a signed-in learner's tier read failed
  // and later lands. The ledger also owns WHOSE work it is: a sign-out drops
  // it and nothing done after a sign-out is held, so a sign-out → sign-in
  // (as anybody) carries nothing (the night pass 3 rule, 2026-10-01, now
  // enforced in one place for every lab).
  const [page, setPage] = useState(0);
  // The what's-left end screen (owner 2026-09-29) — shown in place of the page.
  const [ending, setEnding] = useState(false);
  /**
   * PAINT THE LEARNER'S PAGE, NOT PAGE 1 THEN A JUMP (perf hunt 2026-10-03).
   * Most visits RESTORE a later page, and the shell mounted page 1 in full —
   * its drawings, its controls, its on-mount work — only to tear it down a
   * storage read later and mount the restored page. When the tier is already
   * known at mount (the usual case), the page body waits for that one read,
   * bounded by RESTORE_WAIT_MS so a slow device still shows page 1 as before.
   * The header and the nav strip draw at once, and a tap on them ends the wait.
   */
  const [awaitingRestore, setAwaitingRestore] = useState(() => resolved);
  useEffect(() => {
    if (!awaitingRestore) return;
    const t = setTimeout(() => setAwaitingRestore(false), RESTORE_WAIT_MS);
    return () => clearTimeout(t);
  }, [awaitingRestore]);
  // CERTIFICATE CREDIT (labDoneKey): the whole lab, once every required page
  // is done in the progress this shell holds — a failed read hands it an empty
  // stand-in, so only pages really done can complete it. Fires on the FINISH
  // that ends the last page, and again on any later visit (idempotent).
  const labComplete = !!progress && allDone(progress.completed);
  useEffect(() => {
    if (labDoneKey && labComplete) reportTrainingComplete(labDoneKey);
  }, [labDoneKey, labComplete]);
  const bankedPages = useLabClearedUnits(creditLabKey ?? labId);
  const bankedCheck = useLabClearedUnits(labId);
  const bankedPageKeys = useLabKeysDone(pageCreditKeys);
  // K8: another lab's check is this lab's credit — only when this lab has
  // none of its own and that one is authored (opt-in by data, like `check`).
  const creditCheckId = !check && creditCheckLabId && understandingFor(creditCheckLabId) ? creditCheckLabId : undefined;
  const bankedCreditCheck = useLabClearedUnits(creditCheckId ?? labId);
  // The banked credit (Patchbay / Connector Select pages, a passed check)
  // could not be read either — the same note, never a missing ✓ as "not done".
  const creditUnreadable = useLabCompletionUnreadable();
  const unreadable = pagesUnreadable || ((!!creditLabKey || !!check || pageCreditKeys.length > 0) && creditUnreadable);
  // K8: the credit check's banked record is only read on the end screen.
  const endUnreadable = unreadable || (!!creditCheckId && creditUnreadable);
  // Drag-vs-scroll lock (owner device pass 2026-09-11): the mixing console's
  // fader and pan pot live INSIDE this page scroller, and on device the native
  // scroll view steals a vertical gesture before any JS responder can argue -
  // the fader "wanted to scroll the screen instead of move". Same systemic fix
  // as LabShell/RackUnit (owner 2026-07-30): drag primitives grab the nearest
  // ScrollLockProvider and freeze the page for exactly the gesture's duration.
  const [dragLocked, setDragLocked] = useState(false);
  // A new page never inherits a frozen scroller (night pass 2, 2026-10-01):
  // a drag on the old page's fader/pot plus a second finger on NEXT / PREV /
  // CONTENTS unmounted the control mid-gesture, its release never came, and
  // the new page could not scroll.
  useEffect(() => setDragLocked(false), [page, ending]);
  const scrollRef = useRef<ScrollView>(null);
  const osReduceMotion = useOsReduceMotion();
  const motionAllowed = useAnimationsAllowed(); // subscribed: the app toggle reaches a mounted lab (P10b 2026-10-02)
  const reduceMotion = osReduceMotion || !motionAllowed;
  // A GUIDE ON A SCROLLING PAGE (audit 2026-12-14, pageReveal.tsx): the guide's card is placed beside the part
  // it explains, which can be far below the fold, and nothing scrolled to it. While a page's guide host is
  // mounted the scroller reports its position (never otherwise: no page without a guide pays for it), and each
  // newly placed card is brought into view by the least scroll that shows it.
  const scrollYRef = useRef(0);
  const [guideOnPage, setGuideOnPage] = useState(false);
  /** The GUIDE ME menu is up over this page: the page holds still under it. */
  const [guideHold, setGuideHold] = useState(false);
  // Every page change scrolls to the top (goTo, START OVER): the position a page WITHOUT a guide left behind is
  // never carried to the next page's guide.
  /** When the student last began to scroll the page by hand. */
  const handScrollAtRef = useRef(0);
  /** Until when a scroll is one this page asked for itself (a reveal, a page change): see `onScroll`. */
  const ownScrollUntilRef = useRef(0);
  useEffect(() => {
    scrollYRef.current = 0;
  }, [page, ending]);
  const reduceMotionRef = useRef(reduceMotion);
  reduceMotionRef.current = reduceMotion;
  const bottomInsetRef = useRef(insets.bottom);
  bottomInsetRef.current = insets.bottom;
  // A page part that opened away from the finger asks to be shown (kit/bringIntoView; pass-1 redo 2026-12-14).
  const bringIntoView = useCallback<BringIntoView>((node, when = 'ifHidden') => {
    type Measurable = { measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void };
    const sv = scrollRef.current as unknown as (Measurable & { getScrollableNode?: () => unknown; getInnerViewRef?: () => unknown }) | null;
    const part = node as unknown as (Measurable & { measureLayout?: (rel: unknown, ok: (x: number, y: number) => void, fail?: () => void) => void }) | null;
    if (!sv || !part || typeof sv.measureInWindow !== 'function' || typeof part.measureInWindow !== 'function') return;
    const go = (y: number) => {
      ownScrollUntilRef.current = Date.now() + OWN_SCROLL_MS;
      scrollRef.current?.scrollTo({ y: Math.max(0, y), animated: !reduceMotionRef.current });
    };
    sv.measureInWindow((_x, top, _w, h) => {
      if (!(h > 0)) return;
      part.measureInWindow?.((_px, py, _pw, ph) => {
        if (!(ph > 0)) return;
        const d = bringDelta(top, h, py, when);
        if (d === 0) return;
        // On the web the page's position can be read; on a phone it is only followed while a guide is on the
        // page, so there the part's place in the page's own content is measured instead.
        const dom = typeof sv.getScrollableNode === 'function' ? (sv.getScrollableNode() as { scrollTop?: unknown } | null) : null;
        if (dom && typeof dom.scrollTop === 'number') return go(dom.scrollTop + d);
        const inner = typeof sv.getInnerViewRef === 'function' ? sv.getInnerViewRef() : null;
        if (!inner || typeof part.measureLayout !== 'function') return;
        try {
          part.measureLayout(inner, (_lx, ly) => go(ly - BRING_MARGIN), () => {});
        } catch {
          // not measurable on this platform: the page stays where it is
        }
      });
    });
  }, []);
  const walkReveal = useMemo<WalkRevealApi>(() => {
    type Scroller = { measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void; getScrollableNode?: () => unknown };
    const scroller = () => scrollRef.current as unknown as Scroller | null;
    // The page's position NOW: on the web the scroller can be read directly; on a phone it is the last
    // position the scroller reported.
    const position = () => {
      const sv = scroller();
      const node = sv && typeof sv.getScrollableNode === 'function' ? (sv.getScrollableNode() as { scrollTop?: unknown } | null) : null;
      return node && typeof node.scrollTop === 'number' ? node.scrollTop : scrollYRef.current;
    };
    return {
      attach: () => {
        setGuideOnPage(true);
        return () => setGuideOnPage(false);
      },
      position,
      stop: () => {
        ownScrollUntilRef.current = Date.now() + OWN_SCROLL_MS;
        scrollRef.current?.scrollTo({ y: position(), animated: false });
      },
      reveal: (card, focus, must, look) =>
        new Promise((resolve) => {
          const sv = scroller();
          if (!sv || typeof sv.measureInWindow !== 'function') return resolve('done');
          // A later look at the same card never undoes a scroll the student has made since the card was shown.
          if (look.later && handScrollAtRef.current > look.since) return resolve('done');
          sv.measureInWindow((_x, y, _w, h) => {
            if (!(h > 0)) return resolve('done');
            const to = revealStep(look.from, position(), revealDelta({ top: y, bottom: y + h - bottomInsetRef.current }, card, focus, must));
            if (to === 'moved') return resolve('moved');
            if (to != null) {
              ownScrollUntilRef.current = Date.now() + OWN_SCROLL_MS;
              scrollRef.current?.scrollTo({ y: to, animated: !reduceMotionRef.current });
            }
            resolve('done');
          });
        }),
      viewport: () =>
        new Promise((resolve) => {
          const sv = scrollRef.current as unknown as { measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void } | null;
          if (!sv || typeof sv.measureInWindow !== 'function') return resolve(null);
          sv.measureInWindow((_x, y, _w, h) => resolve(h > 0 ? { top: y, bottom: y + h } : null));
        }),
      hold: setGuideHold,
    };
  }, []);

  /**
   * Taps that land BEFORE saved progress has loaded (bug hunt 2026-09-29).
   * persist()/markDone() used to return early with no base, so a NEXT or a
   * page-done in that window was simply dropped — and then the restore below
   * snapped the learner back to their saved page. Now: once the learner has
   * navigated, the restore keeps THEIR page, and done-marks / the last page
   * made before the load are merged in and saved when it resolves.
   */
  const navigatedRef = useRef(false);
  const preloadRef = useRef<{ lastPage?: number; done: Set<number> }>({ done: new Set() });
  const onPageDoneRef = useRef(onPageDone);
  onPageDoneRef.current = onPageDone;

  useEffect(() => {
    navigatedRef.current = false;
    preloadRef.current = { done: new Set() };
  }, [labId, pagesWithCheck.length]);

  // ⛔ WAIT FOR `resolved` BEFORE RESTORING (bug pass 3, 2026-09-30). A load
  // that landed first read guestRef as false (the tier was still unknown), so
  // a signed-out device restored the PREVIOUS account's place. `resolved` flips
  // once, bounded, after the first read attempt — a signed-in learner is never
  // held, and taps made meanwhile are kept by preloadRef and merged here.
  useEffect(() => {
    if (!resolved) return;
    let alive = true;
    void loadPagedProgress(labId).then((loaded) => {
      if (!alive) return;
      // GUEST → SIGNED-IN mid-visit (night pass 2, 2026-10-01; owner ruling
      // 2026-10-01): the pages finished as a guest were on screen; the re-load
      // replaced them with the stored copy and they vanished. What the ledger
      // HOLDS for this lab is merged in like taps made before a load — the
      // ledger's own hand-off may not have written it yet. It holds nothing
      // across a sign-out, so a different person signing in carries nothing.
      const carried = loadedAsGuestRef.current && !guestRef.current ? heldPaged(labId)?.completed ?? [] : [];
      loadedAsGuestRef.current = guestRef.current;
      const p: PagedProgress = guestRef.current ? { completed: [], lastPage: 0, done: false } : loaded;
      const pre = preloadRef.current;
      for (const i of carried) pre.done.add(i);
      preloadRef.current = { done: new Set() };
      let next = p;
      if (navigatedRef.current || pre.done.size > 0) {
        const fresh = [...pre.done].filter((i) => !p.completed.includes(i));
        const completed = [...p.completed, ...fresh].sort((a, b) => a - b);
        next = {
          ...p,
          completed,
          done: allDone(completed),
          lastPage: pre.lastPage ?? p.lastPage,
        };
        if (!guestRef.current && !loadedAsGuestRef.current) void savePagedProgress(labId, next);
        else holdPaged(p, next);
        // Same rule as markDone: the appended check page is not a lab page.
        for (const i of fresh) if (i < pages.length) onPageDoneRef.current?.(i);
      }
      progressRef.current = next;
      setPagesUnreadable(!guestRef.current && isPagedProgressUnreadable(labId));
      setProgress(next);
      if (!navigatedRef.current) setPage(Math.min(p.lastPage, pagesWithCheck.length - 1));
      setAwaitingRestore(false); // same batch: the restored page is the first one mounted
    });
    return () => { alive = false; };
    // pages.length only feeds the check-page rule above; it moves with
    // pagesWithCheck.length.
    // `isGuest` (bug pass 2026-10-01): the tier can change after the first
    // load — a signed-in learner whose boot read failed resolves 'anonymous'
    // and later reads their real tier; a member can sign out mid-lab. Without
    // re-loading, the first stayed on the empty guest copy for the whole visit
    // and the second kept saving the old account's place as a guest.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [labId, pagesWithCheck.length, resolved, isGuest]);

  /** A guest's work, held for the sign-in hand-off as DELTAS from `base`:
   *  the pages newly finished, the page reached, the lab finished. */
  const holdPaged = useCallback((base: PagedProgress, next: PagedProgress) => {
    for (const i of next.completed) if (!base.completed.includes(i)) holdPagedProgress(labId, { done: i });
    if (next.lastPage !== base.lastPage) holdPagedProgress(labId, { lastPage: next.lastPage });
    if (next.done && !base.done) holdPagedProgress(labId, { labDone: true });
  }, [labId]);
  const persist = useCallback((patch: Partial<PagedProgress>) => {
    const base = progressRef.current;
    if (!base) {
      // Not loaded yet — remember the place; the load merges it (see above).
      if (patch.lastPage != null) preloadRef.current.lastPage = patch.lastPage;
      return;
    }
    const next = { ...base, ...patch };
    progressRef.current = next;
    setProgress(next);
    if (!guestRef.current && !loadedAsGuestRef.current) void savePagedProgress(labId, next);
    else holdPaged(base, next);
  }, [labId, holdPaged]);
  const goTo = useCallback((i: number) => {
    const idx = Math.max(0, Math.min(pagesWithCheck.length - 1, Math.round(i)));
    navigatedRef.current = true;
    setEnding(false);
    setPage(idx);
    ownScrollUntilRef.current = Date.now() + OWN_SCROLL_MS;
    scrollRef.current?.scrollTo({ y: 0, animated: !reduceMotion });
    persist({ lastPage: idx });
  }, [pagesWithCheck.length, persist, reduceMotion]);
  const markDone = useCallback(() => {
    const base = progressRef.current;
    if (!base) {
      preloadRef.current.done.add(page); // merged + saved once the load resolves
      return;
    }
    const fresh = !base.completed.includes(page);
    const completed = fresh ? [...base.completed, page].sort((a, b) => a - b) : base.completed;
    persist({ completed, done: allDone(completed) });
    /**
     * ⛔ THE APPENDED CHECK PAGE IS NOT ONE OF THE LAB'S PAGES
     * (owner 2026-09-21 bug pass — latent until the first check is authored).
     *
     * Callers implement onPageDone as `markLabUnit(lab, 'p' + (index + 1))`
     * against a unit list that ends at their real page count, so firing it for
     * the check page banked credit under a `p17` / `p24` that no lab registers.
     * The check page already marks its own UNDERSTANDING_UNIT above, which is
     * the unit that actually exists.
     */
    if (fresh && page < pages.length) onPageDone?.(page);
  }, [page, persist, pagesWithCheck.length, pages.length, onPageDone, allDone]);
  // Bug pass 2026-10-01: (1) a guest's reset is in memory only — the stored
  // copy is device-wide, so removing it as a guest erased the previous
  // account's place (a guest copy is never written, and a removal is a write);
  // (2) START OVER from CONTENTS on the what's-left screen left `ending` on,
  // so the learner stayed on the end screen at "page 1".
  const doReset = () => {
    const skipStore = guestRef.current || loadedAsGuestRef.current;
    // A practice reset lets go of the guest's held page marks too (credit is
    // banked elsewhere and is never touched).
    if (skipStore) forgetHeldPaged(labId);
    void (skipStore ? Promise.resolve() : resetPagedProgress(labId)).then(() => {
      const fresh: PagedProgress = { completed: [], lastPage: 0, done: false };
      progressRef.current = fresh;
      setProgress(fresh);
      setEnding(false);
      setPage(0);
      ownScrollUntilRef.current = Date.now() + OWN_SCROLL_MS;
      scrollRef.current?.scrollTo({ y: 0, animated: false });
      onStartOver?.();
    });
  };
  // A PRACTICE reset: the page marks kept on this device for this lab are
  // cleared and the lab starts from page 1. Credit already banked to the
  // account (Patchbay / Connector Select pages, a passed check) is never
  // removed and still reads CREDITED on the end screen.
  // The words say only what happens (D41 K3, 2026-11-01). Page credit
  // (creditLabKey / pageCreditKeys): a credited page keeps its ✓ (endCleared
  // reads the banked unit). Only a check banks credit (Envelope, De-Esser):
  // the page ticks clear, the check stays. Neither: the ticks clear.
  const pageCredit = !!creditLabKey || pageCreditKeys.length > 0;
  const checkCredit = !!check || !!creditCheckId;
  const confirmReset = () => {
    const message = pageCredit
      ? `Starts ${title} again from its first ${unitNoun}. Credited ${unitNoun}s keep their ✓.`
      : checkCredit
        ? `Starts ${title} again from its first ${unitNoun} and clears its ${unitNoun} check marks. Credit you have already earned stays.`
        : `Starts ${title} again from its first ${unitNoun} and clears its ${unitNoun} check marks.`;
    if (Platform.OS === 'web') {
      // react-native-web's Alert is a no-op: keep the guard with the browser's confirm.
      const confirm = (globalThis as unknown as { confirm?: (m: string) => boolean }).confirm;
      if (typeof confirm !== 'function' || confirm(`Start a fresh practice run? ${message}`)) doReset();
      return;
    }
    confirmDialog('Start a fresh practice run?', message, 'Start over', doReset);
  };

  const def = pagesWithCheck[page];
  const Page = def.Component;
  // See awaitingRestore: nothing of a page is mounted until its place is known.
  const holdPageBody = awaitingRestore && progress == null && !navigatedRef.current;
  const isDone = !!progress?.completed.includes(page);

  // What's-left inputs: a page counts when it is done in this shell's own
  // progress OR its credit unit is banked (so START OVER, which clears only
  // the page marks, never makes banked credit read as missing).
  const endCleared = new Set<string>();
  pagesWithCheck.forEach((_, i) => {
    const banked = check && i === pages.length
      ? bankedCheck.has(UNDERSTANDING_UNIT)
      : (!!creditLabKey && bankedPages.has(`p${i + 1}`)) || (!!pageCreditKeys[i] && bankedPageKeys.has(pageCreditKeys[i]));
    if (banked || progress?.completed.includes(i)) endCleared.add(String(i));
  });
  if (creditCheckId && bankedCreditCheck.has(UNDERSTANDING_UNIT)) endCleared.add(CREDIT_CHECK_ROW);
  // A lab's own per-page line (pageDetail) is the row's only line (the
  // shared hands-on rule goes once into howItCounts). It is a WHAT'S-LEFT line, so a page that is already done carries none
  // (owner 2026-10-19: a redo is a fresh practice run, and its empty chips
  // are never listed as "left" under a page that keeps its mark) — the
  // shared handsOnDetail line included (D41 K4, 2026-11-01: finished rows
  // under REVIEW ▾ still read "Counts once…").
  const pageDetailOf = (i: number): { detail: string | undefined } | null => {
    if (endCleared.has(String(i))) return { detail: undefined };
    const d = pageDetail?.(i);
    return d ? { detail: d } : null;
  };
  // QUICK WIN 17 (lab fix round 2026-11-14; owner approval "Begin fixing all
  // bugs found and do obvious ... fixes as you suggested in the report"): the
  // lab's shared `handsOnDetail` rule is printed ONCE above the list
  // (howItCounts), never under every row — Beginning Mixing printed it 13
  // times. A row names its own missing piece only through the lab's
  // `pageDetail` line (phase 2 fills it in, SHARED_API.md section S2).
  const endUnits: LabEndUnit[] = pagesWithCheck.map((p, i) =>
    check && i === pages.length
      ? { id: String(i), label: 'Check your understanding', kind: 'check', detail: 'Get every answer right — retry as often as you need.' }
      : { id: String(i), label: p.title },
  );
  const endRows: LabEndUnit[] = endUnits.map((u, i) => (check && i === pages.length ? u : { ...u, ...pageDetailOf(i), ...(optionalPage?.(i) ? { optional: true } : null) }));
  if (creditCheckId) {
    endRows.push({ id: CREDIT_CHECK_ROW, label: 'Check your understanding', kind: 'check', detail: 'The questions are above on this screen. Answer every one correctly. You can retry until you do.' });
  }
  // The rules the still-listed pages share, said once (quick win 17): the
  // reading-page rule (NEXT marks a page; a CONTENTS jump does not — G7
  // Envelope / Speech read "not done" with no reason) and the lab's own
  // hands-on rule.
  const leftPages = pagesWithCheck.filter((p, i) => !(check && i === pages.length) && !endCleared.has(String(i)) && !optionalPage?.(i));
  const howItCounts = [
    leftPages.some((p) => !p.manualDone) ? pageReadRule(unitNoun) : null,
    leftPages.some((p) => p.manualDone) ? handsOnDetail ?? pageTaskRule(unitNoun) : null,
  ].filter(Boolean).join(' ') || undefined;
  const ctx: PageCtx = { reduceMotion, markDone, isDone, goTo, isPageDone: (i: number) => endCleared.has(String(i)) };
  // A lab that banks certificate credit — `p<n>` units OR one key per page
  // (Mixing, owner ruling 2026-10-14 #17) — reads CREDITED, like every other
  // credit lab; only a device-progress lab reads DONE.
  const creditMode: 'credit' | 'progress' = creditLabKey || pageCreditKeys.length > 0 ? 'credit' : 'progress';

  // ⛔ pagesWithCheck, NOT pages: CONTENTS must list the appended check page
  // too, or it is unreachable except by NEXT off the page before it.
  const navUnits: LabNavUnit[] = pagesWithCheck.map((p, i) => ({
    id: String(i),
    title: optionalPage?.(i) ? `${p.title} (optional)` : p.title,
    done: endCleared.has(String(i)),
    kind: check && i === pages.length ? 'check' : 'unit',
  }));
  const finish = useCallback(() => setEnding(true), []);
  const unEnd = useCallback(() => setEnding(false), []);
  // NEXT / FINISH mark the page on the learner's behalf unless it marks
  // itself (a check page). Runs under the hook's tap lock, never on a
  // CONTENTS jump. `from` is the page the tap landed on — always `page`.
  const beforeAdvance = useCallback(
    (from: number) => {
      if (!pagesWithCheck[from]?.manualDone) markDone();
    },
    [pagesWithCheck, markDone],
  );
  const nav = useLabNav({
    units: navUnits,
    index: page,
    ending,
    go: goTo,
    beforeAdvance,
    finish,
    unEnd,
    reset: { label: 'START OVER (PRACTICE)', run: confirmReset },
  });

  // Screen Guide for this page, or the what's-left screen's own.
  const guide = ending ? endGuide : def.guide ?? pageGuide?.(page);

  return (
    <LabNounProvider value={unitNoun}>
    <LabNavProvider value={nav}>
      <View style={[styles.root, { paddingTop: insets.top + 8 }]}>
        {/* Screen Guide host (opt-in): the overlay renders as this root's last
            child; a page change closes an open guide. Regions = the page's
            Rack Unit, when it has one. */}
        <ScreenGuideHost resetKey={ending ? 'end' : String(page)} regions={!!def.rack && !ending}>
        <LabHeader title={ending ? 'Where you are' : def.title}
          subtitle={title}
          right={accuracy && def.rack && !ending ? <AccuracyNote compact detail={accuracyDetail} variant={accuracyVariant} /> : undefined}
          guide={guide}
          guideTitle={ending ? 'WHERE YOU ARE' : def.title.toUpperCase()}
        />
        <LabNavBar nav={nav} />
        {unreadable && !ending ? <ProgressUnreadableNote style={styles.unreadable} /> : null}
        {/* Before a guest begins (owner 2026-10-04): progress here is not
            saved or credited unless they sign in this session. Once per lab
            per session; inline in Low-Light; nothing for anyone else. */}
        {ending ? null : <GuestStartReminder activity={`paged:${labId}`} kind={creditMode} hold={proNote && proNoteOwed} style={styles.unreadable} />}
        {ending ? (
          <LabEndScreen
            labTitle={title}
            units={endRows}
            cleared={endCleared}
            unreadable={endUnreadable}
            mode={creditMode}
            noun={unitNoun}
            onJump={(id) => goTo(Number(id))}
            onPracticeAgain={() => goTo(0)}
            onDone={() => safeGoBack(navigation)}
            bottomInset
            startOver
            // Lab fix round 2026-11-14 (S2): the recap / next lab come from
            // features/lab/labEndContent by this labId; the shared rule once.
            labId={labId}
            howItCounts={howItCounts}
            // The credit check's row moves to the check drawn here, never to a page (D41 K6/K8).
            shownHereId={creditCheckId ? CREDIT_CHECK_ROW : undefined}
            extra={creditCheckId ? <LabUnderstandingBlock labId={creditCheckId} labTitle={creditCheckTitle ?? title} /> : undefined}
          />
        ) : def.rack ? (
          // Rack page (PageDef.rack): full height, no scroll of its own — its
          // RackUnit owns the well (and its scroll lock) and the in-flow NEXT.
          <View style={styles.rackFill}>{holdPageBody ? null : <Page ctx={ctx} />}</View>
        ) : (
          <ScrollView
            ref={scrollRef}
            scrollEnabled={!dragLocked && !guideHold}
            // On the web a wheel or trackpad scroll begins no drag, so a scroll this page did not ask for is the
            // student's own there too (pass-1 redo 2026-12-14, S-CODE-015). A phone reports its drags itself.
            onScroll={guideOnPage ? (e) => { scrollYRef.current = e.nativeEvent.contentOffset.y; if (Platform.OS === 'web' && Date.now() > ownScrollUntilRef.current) handScrollAtRef.current = Date.now(); } : undefined}
            onScrollBeginDrag={guideOnPage ? () => { handScrollAtRef.current = Date.now(); } : undefined}
            scrollEventThrottle={guideOnPage ? 16 : undefined}
            contentContainerStyle={[styles.scroll, readingColumn, { paddingBottom: insets.bottom + 24 }]}
          >
            <WalkRevealProvider value={walkReveal}>
            <BringIntoViewProvider value={bringIntoView}>
            <ScrollLockProvider value={setDragLocked}>
              {/* THE NOTE IS NOT PAGE-ONE FURNITURE (corrected 2026-09-17). It was
                  inside the `page === 0` block with the subtitle — and this shell
                  RESTORES `lastPage`, so a learner returning to the lab, which is most
                  of them after the first sitting, never saw it again. The subtitle is
                  genuinely a first-page thing; the calibration note is a standing
                  statement about every page. */}
              {accuracy ? <AccuracyNote style={styles.accuracy} detail={accuracyDetail} variant={accuracyVariant} /> : null}
              {holdPageBody ? null : (
                <>
                  {/* No subtitle, no line: an empty Text can keep a line of
                      height on Android (SN-3 from F4, 2026-11-15; Beginning
                      Mixing passes subtitle=""). */}
                  {page === 0 && subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
                  {page === 0 && proNote ? <ProNoteButton /> : null}
                  <Page ctx={ctx} />
                  {/* The in-flow NEXT / FINISH at the end of the reading (nothing is
                      pinned at the bottom any more). */}
                  <LabNextButton nav={nav} />
                </>
              )}
            </ScrollLockProvider>
            </BringIntoViewProvider>
            </WalkRevealProvider>
          </ScrollView>
        )}
        </ScreenGuideHost>
      </View>
      {proNote ? <ProNoteIntro onOwed={setProNoteOwed} /> : null}
    </LabNavProvider>
    </LabNounProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  subtitle: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 12.5, marginBottom: 2 },
  accuracy: { marginTop: 6, marginBottom: 4, alignSelf: 'flex-start' },
  unreadable: { marginHorizontal: 12, marginBottom: 6 },
  scroll: { paddingHorizontal: 16, paddingTop: 6, gap: 10 },
  rackFill: { flex: 1 },
});
