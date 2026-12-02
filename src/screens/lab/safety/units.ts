/**
 * Pro Audio Safety Lab — completion units (pure data; will be imported by the
 * boot-loaded labCompletion store, so it imports nothing).
 *
 * Key af_pro_audio_safety (DEFAULT, PAUSED for owner review — DECISIONS.md S1).
 * NOT wired into labCompletion (that is the credit-wiring phase, owner's go).
 * Every unit comes from a solved interaction or check, never from viewing.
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

export const SAFETY_UNITS: readonly string[] = [
  ...Object.values(SAFETY_LESSON_UNITS).flat(),
  ...REQUIRED_INSPECTIONS,
  ASSESSMENT_UNIT,
  FINAL_INSPECTION_UNIT,
];
