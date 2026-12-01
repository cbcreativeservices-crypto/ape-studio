/**
 * bundleSlugBackfill — fill the credential slug into enrollments saved before
 * the slug was stored, quietly, without the learner opening Enrollments
 * (owner 2026-11-29, OTA list HOLD H1: "Yes, add the fix").
 *
 * Why: the lab menus read each certificate / program's lab requirements by
 * slug (requiredLabsCore). An enrollment saved before 5e6bddf3 has none, so
 * until EnrollmentScreen's own backfill ran, the menus said "Couldn't check
 * which labs your enrollments require." This runs once per app session:
 *   • at app start, from the Dashboard, off the render path (runSoon), and
 *   • from the lab menus, if they find a slug still missing.
 * While it runs, the menus treat the answer as still loading (no line); only a
 * finished attempt that still leaves a slug missing shows the line.
 *
 * Rules kept: the catalog is the server's (fetchV3CertsStrict /
 * fetchV3ProgramsStrict, the same lists EnrollmentScreen matches against),
 * matched by name within its OWN kind (a certificate and a program sharing a
 * name cannot swap); a name the catalog does not know keeps no slug (never a
 * guess); a failed fetch writes nothing and may be retried next session. The
 * store's own rules hold (setBundleSlugs waits for the read and never writes
 * over an unreadable copy). v3Curriculum (and the Supabase client behind it)
 * is require()d on first use so this never adds to the app-start graph.
 */
import { useSyncExternalStore } from 'react';
import { readBundles, setBundleSlugs, type BundleKind, type EnrolledBundle } from './enrolledBundlesStore';

export type SlugBackfillState = 'idle' | 'running' | 'done';

type Credential = { slug: string; name: string };

/** True when some certificate / program enrollment still lacks its slug. Pure. */
export function needsSlugBackfill(bundles: readonly Pick<EnrolledBundle, 'kind' | 'slug'>[]): boolean {
  return bundles.some((b) => b.kind !== 'subject' && !b.slug);
}

/** name → slug within each kind, from the server catalog. Pure. */
export function slugMatcher(
  certs: readonly Credential[],
  programs: readonly Credential[],
): (kind: BundleKind, name: string) => string | undefined {
  const cert = new Map<string, string>();
  const prog = new Map<string, string>();
  for (const c of certs) if (c.slug) cert.set(c.name, c.slug);
  for (const p of programs) if (p.slug) prog.set(p.name, p.slug);
  return (kind, name) => (kind === 'cert' ? cert.get(name) : kind === 'program' ? prog.get(name) : undefined);
}

let state: SlugBackfillState = 'idle';
let inFlight: Promise<void> | null = null;
const listeners = new Set<() => void>();
function setState(next: SlugBackfillState) {
  if (state === next) return;
  state = next;
  for (const l of listeners) l();
}

type CatalogModule = {
  fetchV3CertsStrict: () => Promise<Credential[]>;
  fetchV3ProgramsStrict: () => Promise<Credential[]>;
};

/**
 * Run the backfill once this session (a second call joins the first). Never
 * throws. `loadCatalog` is injectable for tests; the app uses the live one.
 */
export function backfillBundleSlugs(loadCatalog?: () => CatalogModule): Promise<void> {
  if (inFlight) return inFlight;
  if (state === 'done') return Promise.resolve();
  setState('running');
  inFlight = (async () => {
    try {
      // Wait for the device's copy: before the read lands the store shows an
      // empty placeholder, which would wrongly read as "nothing to fill".
      const bundles = await readBundles();
      if (!bundles || !needsSlugBackfill(bundles)) return;
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const cat: CatalogModule = loadCatalog ? loadCatalog() : (require('../../data/v3Curriculum') as CatalogModule);
      const [certs, programs] = await Promise.all([cat.fetchV3CertsStrict(), cat.fetchV3ProgramsStrict()]);
      setBundleSlugs(slugMatcher(certs, programs));
    } catch {
      // Offline or the server said no: nothing is written; the menus show the
      // honest "Couldn't check" line, and the next session tries again.
    } finally {
      inFlight = null;
      setState('done');
    }
  })();
  return inFlight;
}

export function slugBackfillState(): SlugBackfillState {
  return state;
}

/** React: the backfill's state, so the menus can wait while it runs. */
export function useSlugBackfillState(): SlugBackfillState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => state,
  );
}

/** Tests only: forget this session's attempt. */
export function clearSlugBackfillAttemptForTests(): void {
  state = 'idle';
  inFlight = null;
}
