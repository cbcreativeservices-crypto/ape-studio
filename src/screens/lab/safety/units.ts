/**
 * Pro Audio Safety Lab — completion units (pure data; imported by the
 * boot-loaded labCompletion store, so it imports nothing).
 *
 * Key af_pro_audio_safety (decision S1, accepted by the owner 2026-12-15).
 * Server row NOT added yet (S8): until it exists mark_lab_complete answers
 * lab_not_found and the app keeps the finished lab unsent and retries.
 *
 * CREDIT (Phase 6, owner's go 2026-12-15): WIRED into labCompletion.ts
 * LAB_UNITS as ONE UNIT PER COUNTED PAGE (SAFETY_CREDIT_UNITS; the Patchbay /
 * Connector Select pattern): `p1` … `p15` for Lessons 1 to 15 and `p18` for
 * the final assessment. The two reference pages (16 and 17) are reading only
 * and are NOT units. A page's unit is earned when the page itself counts (its
 * own done rule), never from viewing it. The names further down
 * (SAFETY_LESSON_UNITS, REQUIRED_INSPECTIONS, ASSESSMENT_UNIT,
 * FINAL_INSPECTION_UNIT) are the steps INSIDE a page, which the inspection
 * and assessment engines use; they are not credit units.
 */
export const SAFETY_LAB_KEY = 'af_pro_audio_safety' as const;

export const SAFETY_LESSON_UNITS: Readonly<Record<string, readonly string[]>> = {
  s01_culture_risk: ['s01_task', 's01_check'],
  s02_hearing: ['s02_task', 's02_check'],
  s03_monitors_audience: ['s03_task', 's03_check'],
  s04_ppe_tools: ['s04_task', 's04_check'],
  s05_lifting: ['s05_task', 's05_check'],
  s06_slips_trips: ['s06_task', 's06_check'],
  s07_stability: ['s07_task', 's07_check'],
  s08_docks_transport: ['s08_task', 's08_check'],
  s09_heights_rigging: ['s09_task', 's09_check'],
  s10_electrical_fire: ['s10_task', 's10_check'],
  s11_ergonomics: ['s11_task', 's11_check'],
  s12_outdoor: ['s12_task', 's12_check'],
  s13_communication: ['s13_task', 's13_check'],
  s14_emergency: ['s14_task', 's14_check'],
  s15_inspector: ['s15_task', 's15_check'],
};

/** Required guided inspections (DEFAULT S4: two contrasting environments). */
export const REQUIRED_INSPECTIONS = ['inspect_studio', 'inspect_touring'] as const;

/** Final practical assessment: decisions gate and final-inspection gate (S5). */
export const ASSESSMENT_UNIT = 'assessment_pass';
export const FINAL_INSPECTION_UNIT = 'final_inspection_pass';

/** Every step inside the pages. NOT the credit units: see SAFETY_CREDIT_UNITS. */
export const SAFETY_UNITS: readonly string[] = [
  ...Object.values(SAFETY_LESSON_UNITS).flat(),
  ...REQUIRED_INSPECTIONS,
  ASSESSMENT_UNIT,
  FINAL_INSPECTION_UNIT,
];

/** The lab's pages: Lessons 1 to 15, reference pages 16 and 17, the final
 *  assessment 18. The screen dev-checks this against its real page array. */
export const SAFETY_PAGE_COUNT = 18;

/** The reference pages (page NUMBERS, 1-based): reading only, never a unit. */
export const SAFETY_REFERENCE_PAGES: readonly number[] = [16, 17];

/** The lab's credit units, one per counted page: 'p1' … 'p15', then 'p18'. */
export const SAFETY_CREDIT_UNITS: readonly string[] = Array.from({ length: SAFETY_PAGE_COUNT }, (_, i) => i + 1)
  .filter((n) => !SAFETY_REFERENCE_PAGES.includes(n))
  .map((n) => `p${n}`);
