/**
 * Lesson 4 — grounding, bonding and fault paths (spec §7). A read-only
 * comparison of four cases; QUALITATIVE only: which paths carry current,
 * whether the stop-work alert shows, whether protection may operate. No
 * shock numbers, no touch simulation, no ground-defeat control.
 *
 * PURE, zero React / React Native. Case ids are the lesson04 CASE control
 * values and state ids ('normal' | 'fault_pe' | 'pe_missing' | 'class2').
 */

export type FaultCase = 'normal' | 'fault_pe' | 'pe_missing' | 'class2';

export const FAULT_CASES: readonly FaultCase[] = ['normal', 'fault_pe', 'pe_missing', 'class2'];

export type FaultScenarioResult = {
  case: FaultCase;
  /** The lesson04 simulator state to show. */
  stateId: FaultCase;
  /** Device construction: Class I has a PE connection; Class II is designed
   *  without one (double or reinforced insulation). */
  construction: 'class1' | 'class2';
  /** L → load → N back to the source. */
  loadPath: 'carries_current';
  /** PE carries no load current — at most a small leakage — in every case. */
  peCarriesLoadCurrent: false;
  /** Where fault current goes: none (no fault), via chassis and PE back to
   *  the SOURCE (never "into the soil"), or no protective path at all. */
  faultPath: 'none' | 'chassis_pe_to_source' | 'no_protective_path';
  /** Exposed metal may carry a dangerous voltage in this case. */
  exposedMetalMayBeEnergized: boolean;
  /** The breaker or fuse may disconnect the supply — only if the fault path
   *  and the protective device are adequate. */
  protectionMayOperate: boolean;
  /** The stop-work alert shows (lesson04 pe_missing alert). */
  stopWork: boolean;
  notes: string[];
};

const RESULTS: Readonly<Record<FaultCase, Omit<FaultScenarioResult, 'case' | 'stateId'>>> = {
  normal: {
    construction: 'class1',
    loadPath: 'carries_current',
    peCarriesLoadCurrent: false,
    faultPath: 'none',
    exposedMetalMayBeEnergized: false,
    protectionMayOperate: false,
    stopWork: false,
    notes: ['Current flows out on L, through the load, and back on N to the source.', 'PE carries no load current, only a small leakage current at most.'],
  },
  fault_pe: {
    construction: 'class1',
    loadPath: 'carries_current',
    peCarriesLoadCurrent: false,
    faultPath: 'chassis_pe_to_source',
    exposedMetalMayBeEnergized: true,
    protectionMayOperate: true,
    stopWork: false,
    notes: [
      'Fault current flows through the chassis and PE back to the source, not into the soil.',
      'The breaker or fuse may disconnect the supply if the fault path and the protective device are adequate.',
      'Until the supply disconnects, grounded metal can still carry a dangerous voltage.',
    ],
  },
  pe_missing: {
    construction: 'class1',
    loadPath: 'carries_current',
    peCarriesLoadCurrent: false,
    faultPath: 'no_protective_path',
    exposedMetalMayBeEnergized: true,
    protectionMayOperate: false,
    stopWork: true,
    notes: [
      'The PE connection was already broken, so the chassis has no protective path back to the source.',
      'Exposed metal can stay live, and the breaker or fuse may never switch the power off.',
      'Stop work: do not touch it, keep others away, and tell the person responsible for power.',
    ],
  },
  class2: {
    construction: 'class2',
    loadPath: 'carries_current',
    peCarriesLoadCurrent: false,
    faultPath: 'none',
    exposedMetalMayBeEnergized: false,
    protectionMayOperate: false,
    stopWork: false,
    notes: [
      'Double or reinforced insulation keeps live parts away from anything you can touch, so it is designed without PE.',
      'This is a different design, not a Class I device with its ground missing.',
    ],
  },
};

export type FaultScenarioRefusal = { ok: false; reason: 'unknown_case'; message: string };

export function evaluateFaultScenario(c: FaultCase): FaultScenarioResult;
export function evaluateFaultScenario(c: string): FaultScenarioResult | FaultScenarioRefusal;
export function evaluateFaultScenario(c: string): FaultScenarioResult | FaultScenarioRefusal {
  if (!(FAULT_CASES as readonly string[]).includes(c)) {
    return { ok: false, reason: 'unknown_case', message: 'Choose one of the four cases.' };
  }
  const k = c as FaultCase;
  const r = RESULTS[k];
  return { case: k, stateId: k, ...r, notes: [...r.notes] };
}

/** The lesson04 state for a CASE control value (identity, kept for symmetry
 *  with the other lessons' mapping functions). */
export function lesson04StateId(c: FaultCase): FaultCase {
  return evaluateFaultScenario(c).stateId;
}
