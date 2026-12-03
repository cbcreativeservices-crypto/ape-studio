/**
 * enrolledBundlesStore — cert/program BUNDLES the user has enrolled as a whole
 * (user request 2026-07-22). Each bundle = a certificate or program with its
 * topic gs list. Adding a bundle ALSO adds its topics as individual enrollment
 * entries (via addTopics in enrollmentStore) — the bundle is shown as its own
 * container plus its topics.
 *
 * `loaded` = whether the bundle's topics are currently loaded on the Dashboard
 * study swipe (LOAD/UNLOAD). Device-local, persisted.
 *
 * On the shared safe store (pattern catalog 2026-10-02, closer A2): a read
 * that FAILS is unreadable and never written over (it used to start empty and
 * save that over the stored bundles); an edit before the stored list lands is
 * applied on top of it (full-app run 2, 2026-10-01); a read in flight across
 * the account wipe lands nowhere (bug pass 2, 2026-09-30); the wipe reaches
 * the store without a hand entry.
 */
import { useSyncExternalStore } from 'react';
import { createLocalStore } from '../storage/localStore';

export type BundleKind = 'cert' | 'program' | 'subject';
/** `slug` (2026-11-29, required-labs highlight HOLD 4): the credential's
 *  catalog slug, saved at enrolment so the lab menus can read its lab
 *  requirements (labRequirementsFor) offline. OPTIONAL: bundles saved before it
 *  carry none until the Enrollments screen backfills them (setBundleSlugs);
 *  a subject never has one (it requires no labs). */
export type EnrolledBundle = { key: string; kind: BundleKind; name: string; topics: number[]; loaded: boolean; slug?: string };

const KEY = 'ape:enrolledBundles';

export function bundleKey(kind: BundleKind, name: string): string {
  return `${kind}:${name}`;
}

const store = createLocalStore<EnrolledBundle[]>({
  key: KEY,
  empty: () => [],
  parse: (p) => {
    if (!Array.isArray(p)) return [];
    return p
      .filter((b) => b && typeof b.key === 'string' && Array.isArray(b.topics))
      .map((b) => ({
        key: b.key as string,
        kind: b.kind === 'program' ? 'program' : b.kind === 'subject' ? 'subject' : 'cert',
        name: b.name as string,
        topics: b.topics as number[],
        loaded: !!b.loaded,
        // Old saved bundles have no slug and still load; a bad one is dropped.
        ...(typeof b.slug === 'string' && b.slug ? { slug: b.slug as string } : {}),
      }));
  },
});

export function getBundles(): EnrolledBundle[] {
  return store.get();
}
/** Wait for the stored enrollments to be read. False when the copy on the
 *  device could not be read (nothing may then be written over it). Used by
 *  the slug backfill (bundleSlugBackfill), which must not judge "nothing to
 *  fill" from the empty placeholder before the read lands. */
export async function readBundles(): Promise<EnrolledBundle[] | null> {
  await store.hydrate();
  return store.isHydrated() ? store.get() : null;
}
export function isBundleEnrolled(key: string): boolean {
  return store.get().some((b) => b.key === key);
}

/** Add a cert/program bundle. NOT loaded by default (user request 2026-07-22:
 *  topics only join the Dashboard when the user explicitly taps LOAD).
 *  Answers the store's write result (true only when the device accepted the
 *  list) so an ENROLLED ✓ can come from it (owner 2026-12-02); callers that
 *  do not need it may ignore it. An add of a bundle already in the list still
 *  writes the whole list, so a repeat retries a save that failed. */
export function addBundle(kind: BundleKind, name: string, topics: number[], slug?: string): Promise<boolean> {
  const key = bundleKey(kind, name);
  const entry: EnrolledBundle = { key, kind, name, topics, loaded: false, ...(slug ? { slug } : {}) };
  return store.mutate((list) => (list.some((b) => b.key === key) ? list : [...list, entry]));
}

/**
 * BACKFILL (HOLD 4): give each saved certificate / program that has no slug
 * the one `slugFor(kind, name)` finds — the Enrollments screen calls this once
 * its catalog has loaded. A bundle that already has a slug, a subject, or a
 * name the catalog does not know is left as it is. Nothing is written when
 * nothing would change (decided from get() first, then mutated with that
 * intent — the mutation itself re-checks against the hydrated list). The
 * shared store keeps its rules: queued until read, never written over an
 * unreadable copy.
 */
export function setBundleSlugs(slugFor: (kind: BundleKind, name: string) => string | undefined): void {
  const fill = (list: EnrolledBundle[]): EnrolledBundle[] => {
    let changed = false;
    const next = list.map((b) => {
      if (b.slug || b.kind === 'subject') return b;
      const slug = slugFor(b.kind, b.name);
      if (!slug) return b;
      changed = true;
      return { ...b, slug };
    });
    return changed ? next : list;
  };
  const now = store.get();
  if (fill(now) === now) return;
  void store.mutate(fill);
}

/** Answers the write result like addBundle; callers may ignore it. */
export function removeBundle(key: string): Promise<boolean> {
  return store.mutate((list) => (list.some((b) => b.key === key) ? list.filter((b) => b.key !== key) : list));
}

/** Reorder: shift a stored bundle one step up (dir −1) or down (dir +1) in the
 *  list — the drag-to-sort primitive, mirroring enrollmentStore.moveTopic. */
export function moveBundle(key: string, dir: -1 | 1): void {
  void store.mutate((list) => {
    const i = list.findIndex((b) => b.key === key);
    if (i < 0) return list;
    const j = i + dir;
    if (j < 0 || j >= list.length) return list;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  });
}

/** LOAD (true) / UNLOAD (false) — toggles the bundle's topics on the Dashboard. */
export function setBundleLoaded(key: string, loaded: boolean): void {
  void store.mutate((list) => list.map((b) => (b.key === key ? { ...b, loaded } : b)));
}

/** All gs from LOADED bundles — joins the Dashboard's active study swipe. */
export function loadedBundleGs(): number[] {
  return Array.from(new Set(store.get().filter((b) => b.loaded).flatMap((b) => b.topics)));
}

/** Reset the IN-MEMORY cache (account wipe / user switch). The shared store
 *  registers this with the wipe itself; kept exported for callers and tests. */
export function resetLocal(): void {
  store.reset();
}

export function useBundles(): EnrolledBundle[] {
  return store.use();
}

/** Whether the stored bundles have been READ (false while the read is out, or
 *  after it failed). `useBundles()` is `[]` until then, which is not "holds no
 *  credential" — an effect that writes from it must wait (hunt 6, 2026-10-03). */
export function useBundlesHydrated(): boolean {
  return store.useHydrated();
}

/** The three faces of the stored bundles (wrap-up 2026-10-04), the twin of
 *  `useEnrollmentReadState`: `useBundles()` is `[]` while the read is out AND
 *  after it FAILED — neither is "no bundles". */
export type BundlesReadState = 'loading' | 'unreadable' | 'read';
function bundlesReadState(): BundlesReadState {
  return store.isHydrated() ? 'read' : store.isUnreadable() ? 'unreadable' : 'loading';
}
export function useBundlesReadState(): BundlesReadState {
  return useSyncExternalStore(store.subscribe, bundlesReadState, bundlesReadState);
}
