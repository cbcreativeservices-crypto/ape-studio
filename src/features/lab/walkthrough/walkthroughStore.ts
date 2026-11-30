/**
 * Which walks this device has run (plan 4.5; owner H5 "resume once").
 *
 * On the shared safe store (createLocalStore, house rule D47), KEY
 * `ape:intro:walkthroughs`, in the `ape:intro:*` family:
 *   • it SURVIVES both wipes, an account switch and the guest wipe
 *     (isOnboardingFlag in clearLocalAccountData.ts keeps `ape:intro:*`);
 *   • Settings → "Reset onboarding hints" removes the key and, through
 *     onScreenIntrosReset, drops this store's memory: every walk runs again.
 *
 * Per walk: how it ended ('done' | 'skipped'), or 'partial' with the item it
 * reached, whether that partial walk was already resumed once, and the walk's
 * version. Only a walk that really showed on screen writes.
 *
 * A failed READ is UNREADABLE: nothing auto-starts and nothing is written
 * over the stored list (createLocalStore's rule). "Guide me" still works.
 */
import { useSyncExternalStore } from 'react';
import { createLocalStore } from '../../storage/localStore';
import { onScreenIntrosReset } from '../../intro/screenIntros';

export const WALKTHROUGH_STORE_KEY = 'ape:intro:walkthroughs';

export type WalkEntry = {
  v: number;
  s: 'done' | 'skipped' | 'partial';
  /** The item index reached (partial only). */
  at: number;
  /** A partial walk already resumed once: it never auto-runs again (H5). */
  resumed?: boolean;
};
type Saved = Readonly<Record<string, WalkEntry>>;

function cleanEntry(x: unknown): WalkEntry | null {
  if (!x || typeof x !== 'object') return null;
  const e = x as Record<string, unknown>;
  const s = e.s;
  if (s !== 'done' && s !== 'skipped' && s !== 'partial') return null;
  const v = typeof e.v === 'number' && Number.isFinite(e.v) ? e.v : 1;
  const at = typeof e.at === 'number' && Number.isFinite(e.at) && e.at >= 0 ? Math.floor(e.at) : 0;
  return { v, s, at, ...(e.resumed === true ? { resumed: true } : null) };
}

const store = createLocalStore<Saved>({
  key: WALKTHROUGH_STORE_KEY,
  empty: () => ({}),
  parse: (parsed) => {
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('walkthrough list is not an object');
    const out: Record<string, WalkEntry> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      const e = cleanEntry(v);
      if (e && k) out[k] = e;
    }
    return out;
  },
  // Nothing saved until a walk has shown.
  serialize: (v) => (Object.keys(v).length ? JSON.stringify(v) : null),
});

onScreenIntrosReset(() => store.reset());

/**
 * Where an AUTO start begins, or null for "does not run by itself":
 *   nothing saved (or an older version) → from the start;
 *   left halfway, not yet resumed → where they left, once (H5);
 *   done, skipped, or already resumed → null ("Guide me" still replays it).
 */
export function autoStartFrom(entry: WalkEntry | undefined, version: number): number | null {
  if (!entry || entry.v < version) return 0;
  if (entry.s === 'partial' && !entry.resumed) return entry.at;
  return null;
}

/**
 * Does the walk own this visit (it will run: a first visit, or the one
 * resume)? Then nothing else claims the arrival — the Sound Safety arrival ask
 * is not made; it comes at the first ▶ (owner rule 1; Phaser builder E2,
 * 2026-11-30: a resumed walk got the arrival sheet). 'loading' while the
 * store is read; a failed read owns nothing (nothing auto-starts).
 */
export function walkOwnsVisit(entry: 'loading' | 'unreadable' | WalkEntry | undefined, version: number): boolean | 'loading' {
  if (entry === 'loading') return 'loading';
  if (entry === 'unreadable') return false;
  return autoStartFrom(entry, version) != null;
}

/** 'loading' | 'unreadable' | the saved entry (undefined = never run). */
export function useWalkEntry(id: string): 'loading' | 'unreadable' | WalkEntry | undefined {
  const saved = store.use();
  const hydrated = store.useHydrated();
  // Subscribed on its own: a failed read changes neither the value nor
  // `hydrated` (the screenIntroCardStore lesson).
  const unreadable = useSyncExternalStore(store.subscribe, store.isUnreadable, store.isUnreadable);
  if (!hydrated) return unreadable ? 'unreadable' : 'loading';
  return saved[id];
}

/** The walk is on screen at item `at`. `resumed` = this showing is the one
 *  resume H5 allows. Never turns a finished walk back into a partial one (a
 *  "Guide me" replay of a finished walk changes nothing). */
export function markWalkAt(id: string, version: number, at: number, resumed = false): Promise<boolean> {
  return store.mutate((cur) => {
    const old = cur[id];
    if (old && old.v >= version && old.s !== 'partial') return cur;
    const keepResumed = resumed || (old?.v === version && old.resumed === true);
    const next: WalkEntry = { v: version, s: 'partial', at: Math.max(0, Math.floor(at)), ...(keepResumed ? { resumed: true } : null) };
    if (old && old.v === next.v && old.s === next.s && old.at === next.at && !!old.resumed === !!next.resumed) return cur;
    return { ...cur, [id]: next };
  });
}

/** The walk ended: finished (Free play reached) or skipped (SKIP, ✕, BACK). A
 *  skip never overwrites a finish. */
export function markWalkEnded(id: string, version: number, how: 'done' | 'skipped'): Promise<boolean> {
  return store.mutate((cur) => {
    const old = cur[id];
    if (old && old.v >= version && (old.s === how || (old.s === 'done' && how === 'skipped'))) return cur;
    return { ...cur, [id]: { v: version, s: how, at: 0 } };
  });
}

// ─────────────────────────────────────────────────── for tests / dev index ──
export function walkEntryNow(id: string): WalkEntry | undefined {
  return store.get()[id];
}
export function walkStoreHydrate(): Promise<void> {
  return store.hydrate();
}
export function walkStoreUnreadable(): boolean {
  return store.isUnreadable();
}
