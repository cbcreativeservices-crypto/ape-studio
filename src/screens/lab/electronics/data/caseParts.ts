/**
 * Electronics Workbench lab — which actions of each service-bench case CHANGE
 * A PART (spec §3: "require POWER off before a simulated part is changed").
 * The case page refuses any of these while POWER is ON, right or wrong, so the
 * refusal never gives the answer away. Pure data.
 *
 * Case A has none: its cable is unplugged at both ends (the hazard card is
 * where that is confirmed) and its bench has no POWER key.
 */
import type { CaseId } from '../labTypes';

export const CASE_PART_ACTIONS: Readonly<Partial<Record<CaseId, readonly string[]>>> = {
  case_a_cable: [],
  case_b_preamp: ['cb_act_rf', 'cb_act_cin', 'cb_act_opamp'],
  case_c_noise: ['cc_act_cap', 'cc_act_stage'],
  l20_troubleshooting: ['act_replace_rv1', 'act_replace_c1', 'act_replace_u1', 'act_replace_all'],
};
