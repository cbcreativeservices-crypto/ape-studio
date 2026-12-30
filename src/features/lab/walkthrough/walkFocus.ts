/**
 * The walkthrough's small signals to and from the shared lab frame (plan 4.2 /
 * 4.3 / 4.4). Pure module state, React only — a LEAF: the Rack Unit is shared
 * by every lab, so it imports this and costs nothing unless a walk is up.
 *
 *   FOCUS  (walk → dock): while a walk card is up, every dock key NOT in focus
 *          draws its `walkDim` look (DockButton) — a look only, never `locked`:
 *          a dimmed key still works (owner ruling "dimmed, not hidden").
 *   RACK   (dock → walk): which key the shared lane is bound to (`lane:<name>`
 *          anchors), and whether FULL SCREEN is open (the walk pauses there).
 *   USE    (dock → walk): a key was used — the H9 idle clock starts over.
 *   UP     (walk → dock): a walk card is up, so the display stays unfolded.
 *   HANDOFF (LEARN opener → EXPLORE host): the walk carries on at the next card.
 *   START  (Guide me button → walk host): start a walk from the beginning.
 */
import { useSyncExternalStore } from 'react';

type Listener = () => void;
function signal<T>(initial: T) {
  let value = initial;
  const ls = new Set<Listener>();
  return {
    get: () => value,
    set: (v: T) => {
      if (Object.is(v, value)) return;
      value = v;
      for (const l of Array.from(ls)) l();
    },
    subscribe: (l: Listener) => {
      ls.add(l);
      return () => {
        ls.delete(l);
      };
    },
  };
}

// ── FOCUS ────────────────────────────────────────────────────────────────────
export type WalkFocus = { active: boolean; keys: ReadonlySet<string>; veiled?: boolean; /** Which card is up (a new one = a new string). */ card?: string };
const NO_FOCUS: WalkFocus = { active: false, keys: new Set() };
const focus = signal<WalkFocus>(NO_FOCUS);

/** The walk card now on screen lights these dock keys (by anchor name);
 *  `active` false = no walk, every key as normal. */
export function setWalkFocus(active: boolean, keys: readonly string[] = [], veiled = false, card = ''): void {
  const cur = focus.get();
  if (!active) {
    if (cur.active) focus.set(NO_FOCUS);
    return;
  }
  if (cur.active && cur.veiled === veiled && cur.card === card && cur.keys.size === keys.length && keys.every((k) => cur.keys.has(k))) return;
  focus.set({ active: true, keys: new Set(keys), veiled, card });
}
export function getWalkFocus(): WalkFocus {
  return focus.get();
}
export function useWalkFocus(): WalkFocus {
  return useSyncExternalStore(focus.subscribe, focus.get, focus.get);
}
/** The `walkDim` rule for one key: a walk is up, this key is not lit, and the guide draws no grey layer over
 *  the dock itself (`veiled`, owner 2026-12-08: an unused key is dimmed ONCE, never twice to near black). */
export function walkDims(f: WalkFocus, name: string): boolean {
  return f.active && !f.veiled && !f.keys.has(name);
}

/** Does the key of the slider on the lane wear its amber "on the slider" look (Pixel walk 2026-12-13, C4: on
 *  Compression steps 1 and 2 MAKEUP stayed lit from an earlier card while the card named another control)?
 *  Always with no guide up. While a card is up: when the card names it, or the student tapped it since the card
 *  came (`tapped`). A LOOK only: the slider stays where it is and its lane still names it. */
export function laneKeyLit(f: WalkFocus, name: string, tapped: boolean): boolean {
  return !f.active || tapped || f.keys.has(name);
}

// ── RACK ─────────────────────────────────────────────────────────────────────
const lane = signal<string | null>(null);
const full = signal(false);
const tray = signal<string | null>(null);
export function reportRackLane(name: string | null): void {
  lane.set(name);
}
/** The key whose tray is open (by anchor name), or null. */
export function reportRackTray(name: string | null): void {
  tray.set(name);
}
export function useRackTray(): string | null {
  return useSyncExternalStore(tray.subscribe, tray.get, tray.get);
}
export function reportRackFull(on: boolean): void {
  full.set(on);
}
export function getRackLane(): string | null {
  return lane.get();
}
export function useRackLane(): string | null {
  return useSyncExternalStore(lane.subscribe, lane.get, lane.get);
}
export function useRackFull(): boolean {
  return useSyncExternalStore(full.subscribe, full.get, full.get);
}

// ── LOCKED TAPS (dock → walk) ───────────────────────────────────────────────
// H1 (EQ builder 2026-11-30): a tap on a LOCKED key changes no value, so the
// walk never saw it. Every such tap bumps a counter the walk reads as the
// event `event:lockedtap:<name>` (WalkthroughHost merges it into the page's
// state), so a step can count "tap GAIN: it says why it is locked".
const lockedTaps = signal<Readonly<Record<string, number>>>({});
export function noteLockedTap(name: string | undefined): void {
  if (!name) return;
  const cur = lockedTaps.get();
  const k = `event:lockedtap:${name}`;
  lockedTaps.set({ ...cur, [k]: (cur[k] ?? 0) + 1 });
}
export function useLockedTaps(): Readonly<Record<string, number>> {
  return useSyncExternalStore(lockedTaps.subscribe, lockedTaps.get, lockedTaps.get);
}
/** Is this dock key one the walk card now on screen names (it is in focus)? */
export function walkNames(f: WalkFocus, name: string | undefined): boolean {
  return !!name && f.active && f.keys.has(name);
}

// ── USE ──────────────────────────────────────────────────────────────────────
type UseListener = (name?: string) => void;
const useListeners = new Set<UseListener>();
/** A dock key or the lane was used (only matters while a walk is up). `name`
 *  = what was touched: a key's anchor ('fdbk') or the lane ('lane:time'). */
export function noteWalkUse(name?: string): void {
  if (!focus.get().active && !up.get()) return;
  for (const l of Array.from(useListeners)) l(name);
}
export function onWalkUse(l: UseListener): () => void {
  useListeners.add(l);
  return () => {
    useListeners.delete(l);
  };
}

// ── DRAG ─────────────────────────────────────────────────────────────────────
// A finger is on the shared lane: the touched control stays lit meanwhile.
const drag = signal(false);
export function reportRackDrag(on: boolean): void {
  drag.set(on);
}
export function useRackDrag(): boolean {
  return useSyncExternalStore(drag.subscribe, drag.get, drag.get);
}

// ── UP ───────────────────────────────────────────────────────────────────────
// A walk card is on screen (any card, Free play included). The Rack Unit keeps
// its display unfolded meanwhile: what a callout points at must be on screen
// (owner 2026-11-29). The walk never scrolls, folds or collapses anything.
const up = signal(false);
export function setWalkUp(on: boolean): void {
  up.set(on);
}
export function useWalkUp(): boolean {
  return useSyncExternalStore(up.subscribe, up.get, up.get);
}

// ── CLOSE TRAY (walk → dock) ────────────────────────────────────────────────
// A STEP SHOWS ONLY WHAT IT USES (owner 2026-12-08, Compression step 6: the SOURCE row left open from step 4
// stood empty over the step, its choices under the guide card): when a step starts with a row of settings open
// that the step never names, the walk asks the rack to close it. Once, at the step's start; the student may
// open any row again.
type TrayCloseListener = (name: string) => void;
const trayCloses = new Set<TrayCloseListener>();
/** Close the open tray of this key (by anchor name), if it is still the open one. */
export function requestRackTrayClose(name: string): void {
  for (const l of Array.from(trayCloses)) l(name);
}
export function onRackTrayCloseRequest(l: TrayCloseListener): () => void {
  trayCloses.add(l);
  return () => {
    trayCloses.delete(l);
  };
}

// ── A ROW UNDER THE CARD (dock → walk) ──────────────────────────────────────
// Owner 2026-12-30 ("speed menu does not open"): on a DONE card the row the NEXT task names can already be open,
// left from the step before and partly under the card. The task says "Tap SPEED"; that tap used to CLOSE the row.
// Now it brings the row out: the walk folds its NOTICE away and the row stays open.
let rowUnder: { name: string; show: () => void } | null = null;
export function setRowUnderCard(r: { name: string; show: () => void } | null): void {
  rowUnder = r;
}
/** The key of an open row was tapped. True = the walk brought the row out; do not close it. */
export function showRowUnderCard(name: string): boolean {
  if (!rowUnder || rowUnder.name !== name) return false;
  rowUnder.show();
  return true;
}

// ── START ────────────────────────────────────────────────────────────────────
const starts = new Map<string, Set<Listener>>();
/** The big GUIDE ME button: start this walk from the beginning. */
export function requestWalkStart(walkId: string): boolean {
  const ls = starts.get(walkId);
  if (!ls || ls.size === 0) return false;
  for (const l of Array.from(ls)) l();
  return true;
}
export function onWalkStartRequest(walkId: string, l: Listener): () => void {
  const ls = starts.get(walkId) ?? new Set<Listener>();
  ls.add(l);
  starts.set(walkId, ls);
  return () => {
    ls.delete(l);
  };
}

// ── HANDOFF ──────────────────────────────────────────────────────────────────
// The LEARN tab's opening card (a walk lab's first visit lands on LEARN, owner
// decision 3 of phase 3) is the walk's first card. "START ON EXPLORE ›" (or any
// way off LEARN while it is up) hands the walk to the EXPLORE host, which
// carries on at the next card at once: no second popup, no wait. Keyed by the
// LabShell instance, so a stale handoff never starts a walk on a later visit.
type Handoff = { walkId: string; session: string; at: number };
let handoff: Handoff | null = null;
export function setWalkHandoff(h: Handoff | null): void {
  handoff = h;
}
/** The item to carry on at, once (null = no handoff for this host). */
export function takeWalkHandoff(walkId: string, session: string | undefined): number | null {
  const h = handoff;
  if (!h || h.walkId !== walkId || h.session !== session) return null;
  handoff = null;
  return h.at;
}

// ── ANCHOR TAPS ──────────────────────────────────────────────────────────────
// A tap inside a WalkAnchor (a spot tip moves on when the student taps the very
// control it is about, owner 2026-11-29). Only a short, still touch counts: a
// scroll that starts on the control is not a tap. Nothing listens unless a tip
// is up.
type AnchorTapListener = (id: string) => void;
const anchorTaps = new Set<AnchorTapListener>();
export function noteAnchorTap(id: string): void {
  for (const l of [...anchorTaps]) l(id);
}
export function onAnchorTap(l: AnchorTapListener): () => void {
  anchorTaps.add(l);
  return () => {
    anchorTaps.delete(l);
  };
}
export function anchorTapListening(): boolean {
  return anchorTaps.size > 0;
}
