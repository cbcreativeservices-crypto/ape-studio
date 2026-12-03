/**
 * useRequiredLabMarks — the lab menus' REQUIRED / REQUIRED LESSONS marks for
 * this learner's enrollments (owner 2026-11-29: "Yes, start the build"; spec
 * Downloads/2026-11-29_REQUIRED_LABS_HIGHLIGHT_PROPOSAL.md, HOLDs accepted).
 *
 * The rules are the pure core's (requiredLabsCore.ts); this only feeds it the
 * live stores: the saved enrollments with their read state, and the device's
 * done record for exactly the keys behind the marks, and whether that record
 * can be trusted yet (owner ruling 2026-12-02: while the device copy is
 * unreadable or the server's lab record is not back, no tile is marked and
 * the menu says it couldn't check — withDoneRecord). It writes nothing itself;
 * it only starts the once-per-session slug backfill (bundleSlugBackfill).
 */
import { useEffect, useMemo } from 'react';
import { useBundles, useBundlesReadState } from '../enrollment/enrolledBundlesStore';
import { backfillBundleSlugs, useSlugBackfillState } from '../enrollment/bundleSlugBackfill';
import { useLabCompletionUnreadable, useLabKeysDone, useLabServerCreditRead } from './labCompletion';
import { requiredKeysFor, requiredLabMarks, withDoneRecord, type RequiredMarks } from './requiredLabsCore';

export type { RequiredMarks } from './requiredLabsCore';

export function useRequiredLabMarks(): RequiredMarks {
  const bundles = useBundles();
  const readState = useBundlesReadState();
  // Memoised on the store's snapshot: useLabKeysDone re-subscribes per array.
  const keys = useMemo(() => requiredKeysFor(bundles), [bundles]);
  const done = useLabKeysDone(keys);
  // Mounting either hook reads again after a failure (the device copy, the
  // server's lab record), so coming back to the menu is the retry.
  const deviceUnreadable = useLabCompletionUnreadable();
  const serverRead = useLabServerCreditRead();
  const marks = useMemo(
    () => withDoneRecord(requiredLabMarks({ readState, bundles, isDone: (k) => done.has(k) }), { deviceUnreadable, serverRead }),
    [readState, bundles, done, deviceUnreadable, serverRead],
  );
  // OTA list H1 (owner 2026-11-29, "Yes, add the fix"): an enrollment saved
  // before the slug was stored gets it filled quietly (bundleSlugBackfill).
  // Until that attempt has FINISHED, a missing slug reads as still loading —
  // no "Couldn't check" line; only a finished attempt that still leaves one
  // missing shows it. The attempt runs once per app session.
  const backfill = useSlugBackfillState();
  const missingSlug = marks.kind === 'unknown' && marks.reason === 'noSlug';
  useEffect(() => {
    if (missingSlug && backfill === 'idle') void backfillBundleSlugs();
  }, [missingSlug, backfill]);
  return missingSlug && backfill !== 'done' ? { kind: 'unknown', reason: 'loading' } : marks;
}
