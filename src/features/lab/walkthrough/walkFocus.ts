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
 *   NOTES  (walk → LabShell): open LAB NOTES when a NOTICE points inside it.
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
export type WalkFocus = { active: boolean; keys: ReadonlySet<string> };
const NO_FOCUS: WalkFocus = { active: false, keys: new Set() };
const focus = signal<WalkFocus>(NO_FOCUS);

/** The walk card now on screen lights these dock keys (by anchor name);
 *  `active` false = no walk, every key as normal. */
export function setWalkFocus(active: boolean, keys: readonly string[] = []): void {
  const cur = focus.get();
  if (!active) {
    if (cur.active) focus.set(NO_FOCUS);
    return;
  }
  if (cur.active && cur.keys.size === keys.length && keys.every((k) => cur.keys.has(k))) return;
  focus.set({ active: true, keys: new Set(keys) });
}
export function getWalkFocus(): WalkFocus {
  return focus.get();
}
export function useWalkFocus(): WalkFocus {
  return useSyncExternalStore(focus.subscribe, focus.get, focus.get);
}
/** The `walkDim` rule for one key: a walk is up and this key is not lit. */
export function walkDims(f: WalkFocus, name: string): boolean {
  return f.active && !f.keys.has(name);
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

// ── USE ──────────────────────────────────────────────────────────────────────
const useListeners = new Set<Listener>();
/** A dock key or the lane was used (only matters while a walk is up). */
export function noteWalkUse(): void {
  if (!focus.get().active) return;
  for (const l of Array.from(useListeners)) l();
}
export function onWalkUse(l: Listener): () => void {
  useListeners.add(l);
  return () => {
    useListeners.delete(l);
  };
}

// ── NOTES ────────────────────────────────────────────────────────────────────
const notes = signal(0);
/** Ask LabShell to open LAB NOTES (a NOTICE points inside it). */
export function requestLabNotesOpen(): void {
  notes.set(notes.get() + 1);
}
/** Changes every time LAB NOTES is asked to open (0 = never). */
export function useLabNotesOpenSignal(): number {
  return useSyncExternalStore(notes.subscribe, notes.get, notes.get);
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
