/**
 * Grounding & Electrical Fundamentals Lab — completion units (pure data; this
 * file is imported by the boot-loaded labCompletion store, so NOTHING
 * React/Skia may ever live here, and it imports nothing).
 *
 * Owner decisions 2026-11-29 (docs/labs/grounding-electrical/DECISIONS.md):
 * key af_grounding_electrical (D12). Server row NOT added yet — it is added on
 * the owner's go with the production OTA after both 1.0.1 approvals (D3);
 * until then mark_lab_complete answers lab_not_found and the app retries.
 *
 * CREDIT (Phase 6, owner's go 2026-12-15): WIRED into labCompletion.ts
 * LAB_UNITS as ONE UNIT PER PAGE, `p1` … `p13` (GROUNDING_CREDIT_UNITS; the
 * Patchbay / Connector Select pattern). A page's unit is earned when the page
 * itself counts (its own done rule: every quick check answered correctly,
 * plus, on the seven lessons with dock controls, the guide's last screen state
 * reached once: pages/handsOnGoal.ts, owner answers D1 + D5; the capstone on
 * a pass), never from viewing it. The names further down
 * (GROUNDING_LESSON_UNITS, CAPSTONE_UNIT) are the steps INSIDE a page, which
 * the lesson data and the capstone engine use; they are not credit units.
 */
export const GROUNDING_LAB_KEY = 'af_grounding_electrical' as const;

/** Per lesson: its interaction unit(s), then its quick-check unit. */
export const GROUNDING_LESSON_UNITS: Readonly<Record<string, readonly string[]>> = {
  l01_electricity: ['l01_sim', 'l01_check'],
  l02_sources_ratings: ['l02_match', 'l02_check'],
  l03_distribution: ['l03_sim', 'l03_check'],
  l04_grounding_paths: ['l04_sim', 'l04_check'],
  l05_faults_protection: ['l05_inspect', 'l05_check'],
  l06_balanced: ['l06_sim', 'l06_check'],
  l07_shields_phantom: ['l07_configs', 'l07_check'],
  l08_ground_loops: ['l08_sim', 'l08_check'],
  l09_routing: ['l09_route', 'l09_check'],
  l10_hum_buzz: ['l10_identify', 'l10_check'],
  l11_troubleshooting: ['l11_tree', 'l11_check'],
  l12_safe_operation: ['l12_scenarios', 'l12_check'],
};

/** Capstone passed: ≥ 12 of 15 AND all 9 critical on the same attempt (D5). */
export const CAPSTONE_UNIT = 'capstone_pass';

/** Every step inside the pages (25). NOT the credit units: see GROUNDING_CREDIT_UNITS. */
export const GROUNDING_UNITS: readonly string[] = [
  ...Object.values(GROUNDING_LESSON_UNITS).flat(),
  CAPSTONE_UNIT,
];

/** The lab's pages: Lessons 1 to 12, then the capstone. The screen dev-checks
 *  this against its real page array (units.ts cannot import the pages). */
export const GROUNDING_PAGE_COUNT = 13;

/** The lab's credit units, one per page: 'p1' … 'p13' (p13 = the capstone). */
export const GROUNDING_CREDIT_UNITS: readonly string[] = Array.from(
  { length: GROUNDING_PAGE_COUNT },
  (_, i) => `p${i + 1}`,
);
