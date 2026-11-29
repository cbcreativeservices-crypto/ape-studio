/**
 * Grounding & Electrical Fundamentals Lab — completion units (pure data; this
 * file will be imported by the boot-loaded labCompletion store, so NOTHING
 * React/Skia may ever live here, and it imports nothing).
 *
 * Owner decisions 2026-11-29 (docs/labs/grounding-electrical/DECISIONS.md):
 * key af_grounding_electrical (D12). Server row NOT added yet — it is added on
 * the owner's go with the production OTA after both 1.0.1 approvals (D3);
 * until then mark_lab_complete answers lab_not_found and the app retries.
 *
 * NOT YET WIRED into labCompletion.ts LAB_UNITS (Phase 6). Every unit comes
 * from a solved interaction or check — never from viewing a page.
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

export const GROUNDING_UNITS: readonly string[] = [
  ...Object.values(GROUNDING_LESSON_UNITS).flat(),
  CAPSTONE_UNIT,
];
