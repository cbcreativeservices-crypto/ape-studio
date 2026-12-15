/**
 * SAFETY & ELECTRICAL RELEASE GATE (Phase 6, owner's go 2026-12-15, must-do
 * D89; Grounding decision D3 "Preview channel only before that
 * (MIKING_PUBLIC-style switch)", Safety decision S8).
 *
 * The two labs of the Audio Fundamentals subject "Safety & Electrical"
 * (Pro Audio Safety Lab, Grounding & Electrical Fundamentals) are HIDDEN in
 * store builds until the owner approves them: no subject, no row, no place on
 * the learning path, no UP NEXT card pointing at them. They show in
 * development, and in a Pixel test update only when that update is published
 * with EXPO_PUBLIC_SAFETY_ELECTRICAL_PREVIEW=1 on the `preview` branch.
 * Its OWN variable, on purpose (independent check, 2026-12-15): the older
 * EXPO_PUBLIC_MIKING_PREVIEW has been harmless since Miking and Mixing went
 * public, so a shell that still has it set must not be able to put these two
 * unapproved labs on a store user's menu.
 *
 * ON THE OWNER'S APPROVAL, TWO STEPS IN ONE SITTING (each needs his go):
 *   1. set SAFETY_ELECTRICAL_PUBLIC to true and publish an update (JS only,
 *      no new build), so every supported app version can open both labs;
 *   2. right after, Comp A switches the two `labs` rows to active (they are
 *      seeded INACTIVE: docs/APE_*_SEED_2026_12_15.sql).
 * Why this order: an ACTIVE row raises the Audio Fundamentals requirement for
 * every learner at once (trigger trg_labs_recompute_af), so a row switched on
 * while the labs are still hidden would ask learners for a lab they cannot
 * open and keep their Final Exam closed (server check 2026-11-29).
 * Why "one sitting": while a row is missing or inactive, mark_lab_complete
 * answers lab_not_found; the finished lab stays unsent and is retried
 * (labCompletion.ts fireCompleteOnce), and until then the sign-out dialog
 * counts it as unsaved work and blames being offline, which is false
 * (independent check CK1-01). Keep the gap between the two steps short.
 *
 * Its own file, with no imports, so the two readers that cannot import each
 * other can both read it: labCatalog.ts (which re-exports it, the house
 * pattern) and features/lab/labEndContent.ts (pure data that tests import
 * without a resolver).
 */
export const SAFETY_ELECTRICAL_PUBLIC = false; // hidden in store builds until the owner's approval
export function safetyElectricalVisible(): boolean {
  return (
    SAFETY_ELECTRICAL_PUBLIC ||
    (typeof __DEV__ !== 'undefined' && __DEV__) ||
    process.env.EXPO_PUBLIC_SAFETY_ELECTRICAL_PREVIEW === '1'
  );
}
