/**
 * Capstone scoring (spec §16; owner decision D5): pass = at least 12 of the
 * 15 decisions correct AND every critical decision correct, on the same
 * attempt. A missing answer fails the attempt. Scored by the stable answer
 * id, never by the position a choice is shown in (D13).
 *
 * PURE, zero React / React Native. A pass never certifies a real setup — it
 * records that the learner made these decisions in the virtual production.
 */
import type { CapstoneItem } from '../labTypes.ts';
import { CAPSTONE } from '../data/capstone.ts';
import { CAPSTONE_UNIT } from '../units.ts';

/** D5: 12 of 15. */
export const CAPSTONE_PASS_MIN_CORRECT = 12;

export type CapstoneResult = {
  correct: number;
  total: number;
  /** Every critical item answered with its correct id. */
  criticalAllCorrect: boolean;
  passed: boolean;
  /** Critical items answered with a wrong (or unknown) id. */
  wrongCritical: string[];
  /** Every item answered with a wrong (or unknown) id, critical or not. */
  wrong: string[];
  /** Items with no answer (a missing answer fails the attempt). */
  missing: string[];
};

export function evaluateCapstone(
  answers: Readonly<Record<string, string | undefined>>,
  bank: readonly CapstoneItem[] = CAPSTONE,
): CapstoneResult {
  const given = answers ?? {};
  let correct = 0;
  const wrong: string[] = [];
  const wrongCritical: string[] = [];
  const missing: string[] = [];
  let criticalAllCorrect = true;
  for (const item of bank) {
    const a = Object.hasOwn(given, item.id) ? given[item.id] : undefined;
    if (typeof a !== 'string' || a === '') {
      missing.push(item.id);
      if (item.critical) criticalAllCorrect = false;
      continue;
    }
    // An id that is not one of this item's choices can never be correct.
    if (a === item.correctId && item.choices.some((c) => c.id === a)) {
      correct++;
    } else {
      wrong.push(item.id);
      if (item.critical) {
        wrongCritical.push(item.id);
        criticalAllCorrect = false;
      }
    }
  }
  const passed = bank.length > 0 && missing.length === 0 && criticalAllCorrect && correct >= CAPSTONE_PASS_MIN_CORRECT;
  return { correct, total: bank.length, criticalAllCorrect, passed, wrongCritical, wrong, missing };
}

/** Records a passing attempt as the 'capstone_pass' unit. It only ever ADDS:
 *  units already earned are never removed (credit is kept, D14), a failed
 *  attempt changes nothing, and a second pass adds nothing new. Returns a
 *  new set; the input is not changed. */
export function recordCapstonePass(
  bankedUnits: ReadonlySet<string>,
  result: Pick<CapstoneResult, 'passed'>,
): { units: Set<string>; added: boolean } {
  const units = new Set(bankedUnits);
  if (!result.passed || units.has(CAPSTONE_UNIT)) return { units, added: false };
  units.add(CAPSTONE_UNIT);
  return { units, added: true };
}
