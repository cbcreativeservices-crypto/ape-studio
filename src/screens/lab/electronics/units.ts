/**
 * Electronics Workbench Lab — completion units (pure data; this file will be
 * imported by the boot-loaded labCompletion store at Phase 8, so NOTHING
 * React/Skia may ever live here, and it imports nothing).
 *
 * PAUSED for the owner's review [MD:D89] (docs/labs/electronics-workbench/
 * DECISIONS.md, HOLD 1–3): the key below is the suggested one for a Training
 * Lab ("Audio Electronics"); it becomes `af_electronics_workbench` if the
 * owner rules the lab required for everyone. A key is permanent once the
 * server row exists, so nothing reads this constant until Phase 8.
 *
 * NOT WIRED into labCompletion.ts, the Labs menu or navigation. Every unit
 * comes from a solved hands-on task, a set of quick checks answered right, or
 * a passed case — never from viewing a page.
 */
export const ELECTRONICS_LAB_KEY = 'tr_electronics_workbench' as const;

/** The id PagedLab keeps this lab's page progress under (device-local). */
export const ELECTRONICS_LAB_ID = 'electronics_workbench' as const;

/** Per lesson: its hands-on unit, then its quick-check unit. */
export const ELECTRONICS_LESSON_UNITS: Readonly<Record<string, readonly string[]>> = {
  e01_bench: ['e01_bench_safety', 'e01_check'],
  e02_schematic: ['e02_build', 'e02_check'],
  e03_ohm_ratings: ['e03_ratings', 'e03_check'],
  e04_series_parallel: ['e04_networks', 'e04_check'],
  e05_multimeter: ['e05_measure', 'e05_check'],
  e06_scope: ['e06_scope', 'e06_check'],
  e07_tracing: ['e07_trace', 'e07_check'],
  e08_pots_loading: ['e08_loading', 'e08_check'],
  e09_capacitors: ['e09_rc', 'e09_check'],
  e10_inductors_transformers: ['e10_reactance', 'e10_check'],
  e11_filters: ['e11_filter', 'e11_check'],
  e12_diodes: ['e12_diodes', 'e12_check'],
  e13_transistors: ['e13_bias', 'e13_check'],
  e14_opamps: ['e14_gain', 'e14_check'],
  e15_preamps: ['e15_stages', 'e15_check'],
  e16_power_supplies: ['e16_ripple', 'e16_check'],
  e17_digital_boundary: ['e17_blocks', 'e17_check'],
  e18_soldering: ['e18_joints', 'e18_check'],
  e19_boards: ['e19_board', 'e19_check'],
  e20_troubleshooting: ['e20_jobs', 'e20_check'],
};

/** One unit per final case, banked when every job of the case is passed. */
export const CASE_UNITS = {
  case_a_cable: 'case_a_pass',
  case_b_preamp: 'case_b_pass',
  case_c_noise: 'case_c_pass',
} as const;

export const ELECTRONICS_UNITS: readonly string[] = [
  ...Object.values(ELECTRONICS_LESSON_UNITS).flat(),
  ...Object.values(CASE_UNITS),
];
