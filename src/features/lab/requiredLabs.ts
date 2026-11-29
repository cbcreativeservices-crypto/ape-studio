/**
 * useRequiredLabMarks — the lab menus' REQUIRED / REQUIRED LESSONS marks for
 * this learner's enrollments (owner 2026-11-29: "Yes, start the build"; spec
 * Downloads/2026-11-29_REQUIRED_LABS_HIGHLIGHT_PROPOSAL.md, HOLDs accepted).
 *
 * The rules are the pure core's (requiredLabsCore.ts); this only feeds it the
 * live stores: the saved enrollments with their read state, and the device's
 * done record for exactly the keys behind the marks. Read-only: nothing is
 * written from here.
 */
import { useMemo } from 'react';
import { useBundles, useBundlesReadState } from '../enrollment/enrolledBundlesStore';
import { useLabKeysDone } from './labCompletion';
import { requiredKeysFor, requiredLabMarks, type RequiredMarks } from './requiredLabsCore';

export type { RequiredMarks } from './requiredLabsCore';

export function useRequiredLabMarks(): RequiredMarks {
  const bundles = useBundles();
  const readState = useBundlesReadState();
  // Memoised on the store's snapshot: useLabKeysDone re-subscribes per array.
  const keys = useMemo(() => requiredKeysFor(bundles), [bundles]);
  const done = useLabKeysDone(keys);
  return useMemo(() => requiredLabMarks({ readState, bundles, isDone: (k) => done.has(k) }), [readState, bundles, done]);
}
