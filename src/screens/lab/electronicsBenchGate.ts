/**
 * ELECTRONICS WORKBENCH RELEASE GATE (Phase 6, owner's go 2026-12-20, must-do
 * D89; Electronics decisions E1, E17, E23 in docs/labs/electronics-workbench/
 * DECISIONS.md). The same pattern as safetyElectricalGate.ts.
 *
 * The Electronics Workbench (server key tr_electronics_bench: the owner ruled
 * 2026-12-20 that this build IS the P12 "Electronics Bench & Repair" lab) is
 * an OPTIONAL members-only Training lab under Audio Electronics (E1). It is
 * HIDDEN in store builds until the owner approves it: no Labs-menu row, no
 * place on the learning path. It shows in development, and in a Pixel test
 * update only when that update is published with
 * EXPO_PUBLIC_ELECTRONICS_BENCH_PREVIEW=1 on the `preview` branch. Its OWN
 * variable, on purpose: neither the Safety & Electrical preview variable nor
 * the older Miking one may put this unapproved lab on a store user's menu.
 *
 * ON THE OWNER'S APPROVAL (each step needs his go):
 *   1. Comp A makes sure the server `labs` row for tr_electronics_bench exists
 *      (read-only check first: Downloads 2026-12-20_FOR_COMP_A_ELECTRONICS_
 *      BENCH_READ_ONLY_CHECK.zip). A Training key raises no requirement for
 *      anyone by itself, so the row may come first; until it exists,
 *      mark_lab_complete answers lab_not_found and the finished lab is kept
 *      unsent and retried (labCompletion.ts), never dropped.
 *   2. set ELECTRONICS_BENCH_PUBLIC to true and publish an update (JS only,
 *      no new build).
 * No credential requires this key in the app (src/data/labRequirements.ts).
 * A requirement row is a separate owner decision (P12 suggested 13).
 *
 * Its own file, with no imports, so any reader (labCatalog.ts, which
 * re-exports it, and pure-data modules tests import without a resolver) can
 * read it.
 */
export const ELECTRONICS_BENCH_PUBLIC = false; // hidden in store builds until the owner's approval
export function electronicsBenchVisible(): boolean {
  return (
    ELECTRONICS_BENCH_PUBLIC ||
    (typeof __DEV__ !== 'undefined' && __DEV__) ||
    process.env.EXPO_PUBLIC_ELECTRONICS_BENCH_PREVIEW === '1'
  );
}
