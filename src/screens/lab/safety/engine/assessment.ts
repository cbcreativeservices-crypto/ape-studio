/**
 * Pro Audio Safety Lab — the final practical assessment (spec §11; defaults
 * S5 and S6 in docs/labs/pro-audio-safety/DECISIONS.md, PAUSED for the
 * owner's review). PURE, zero React; node-loadable (`.ts` imports).
 *
 * Two separate gates, each recorded on its own:
 *   1. THE DECISIONS (F01–F18): pass = every critical decision correct AND at
 *      least 15 of the 18 correct, on the same attempt. A missing answer
 *      fails the attempt. Scored by the stable answer id, never by position.
 *      A high ordinary score never makes up for a wrong critical answer.
 *   2. THE FINAL INSPECTION: one unmarked inspection of a vetted variant
 *      (data/environments.ts INSPECT_VARIANTS), scored by engine/inspection
 *      in assessment mode (no count, no markers).
 * Overall pass = both gates banked. Untimed, unlimited retakes; a retake is a
 * fresh attempt. `recordAssessmentPass` only ever ADDS ASSESSMENT_UNIT /
 * FINAL_INSPECTION_UNIT, never removes one (credit is kept).
 *
 * A pass never certifies a real site and never authorizes hazardous or
 * qualified work (ASSESSMENT_DISCLAIMER, shown before and after).
 */
import type { AssessmentItem, InspectEnvironment, InspectVariant } from '../labTypes.ts';
import { ASSESSMENT } from '../data/assessment.ts';
import { ASSESSMENT_UNIT, FINAL_INSPECTION_UNIT } from '../units.ts';
import { environmentById, evaluateInspection, pickVariant, type InspectionRecords, type InspectionResult } from './inspection.ts';

/** S5: at least 15 of the 18 decisions. */
export const ASSESSMENT_PASS_MIN_CORRECT = 15;

export type DecisionsResult = {
  correct: number;
  total: number;
  criticalAllCorrect: boolean;
  passed: boolean;
  /** Critical items answered with a wrong (or unknown) id. */
  wrongCritical: string[];
  /** Every item answered with a wrong (or unknown) id. */
  wrong: string[];
  /** Items with no answer (a missing answer fails the attempt). */
  missing: string[];
};

export function evaluateDecisions(
  answers: Readonly<Record<string, string | undefined>>,
  bank: readonly AssessmentItem[] = ASSESSMENT,
): DecisionsResult {
  const given = answers ?? {};
  let correct = 0;
  const wrong: string[] = [];
  const wrongCritical: string[] = [];
  const missing: string[] = [];
  for (const item of bank) {
    const a = Object.hasOwn(given, item.id) ? given[item.id] : undefined;
    if (typeof a !== 'string' || a === '') {
      missing.push(item.id);
      continue;
    }
    // An id that is not one of this item's choices can never be correct.
    if (a === item.correctId && item.choices.some((c) => c.id === a)) correct++;
    else {
      wrong.push(item.id);
      if (item.critical) wrongCritical.push(item.id);
    }
  }
  const criticalAllCorrect = bank.filter((i) => i.critical).every((i) => !wrongCritical.includes(i.id) && !missing.includes(i.id));
  const passed = bank.length > 0 && missing.length === 0 && criticalAllCorrect && correct >= ASSESSMENT_PASS_MIN_CORRECT;
  return { correct, total: bank.length, criticalAllCorrect, passed, wrongCritical, wrong, missing };
}

// ── the final inspection ────────────────────────────────────────────────────

export type FinalInspection = { seed: number; variant: InspectVariant; env: InspectEnvironment };

/** The final inspection for a seed (reproducible), never the variant just
 *  tried when another exists. */
export function finalInspectionFor(seed: number, exclude?: string): FinalInspection {
  const variant = pickVariant(seed, exclude);
  const env = environmentById(variant.env);
  if (!env) throw new Error(`variant ${variant.id}: unknown environment ${variant.env}`);
  return { seed, variant, env };
}

/** Scores the final inspection: only the variant's objects count. */
export function evaluateFinalInspection(fi: Pick<FinalInspection, 'variant' | 'env'>, records: InspectionRecords): InspectionResult {
  return evaluateInspection(fi.env, records, fi.variant.objectIds);
}

// ── what a scored Part 1 attempt shows (owner answer B5, 2026-12-15) ─────────

/** What a scored choice shows. A PASSED attempt marks the right choice on
 *  every item (as before). An attempt that is NOT passed marks only the
 *  student's own pick, right or wrong, and leaves every other choice
 *  unmarked: a retake cannot be passed by copying the first result. */
export type ScoredTone = 'right' | 'wrong' | 'stop' | 'idle';
export function scoredTone(p: { passed: boolean; selected: boolean; isRightChoice: boolean; stops: boolean }): ScoredTone {
  if (p.selected) return p.isRightChoice ? 'right' : p.stops ? 'stop' : 'wrong';
  return p.passed && p.isRightChoice ? 'right' : 'idle';
}

/** What a screen reader adds after a scored choice. "The correct decision" is
 *  spoken only on a passed attempt; on an attempt that is not passed, only
 *  the student's own pick gets a verdict. */
export function scoredVerdict(p: { passed: boolean; selected: boolean; isRightChoice: boolean }): string {
  if (p.passed) return p.isRightChoice ? '. The correct decision.' : p.selected ? '. Your answer, not correct.' : '';
  return p.selected ? (p.isRightChoice ? '. Your answer, correct.' : '. Your answer, not correct.') : '';
}

/** The line a NOT PASSED result adds, so the unmarked items make sense at first sight. */
export const OWN_PICKS_LINE = 'This result shows only your own answers. Each answer that is not correct is explained below, with the lesson that teaches it.';

/** Only a passed attempt prints an item's rationale: it says which choice is right. */
export function rationaleShown(result: Pick<DecisionsResult, 'passed'>): boolean {
  return result.passed;
}

// ── credit ──────────────────────────────────────────────────────────────────

/** Records whichever gates this attempt passed. It only ever ADDS: a failed
 *  gate changes nothing, a repeat pass adds nothing, nothing is removed.
 *  Returns a new set and the units it added; the input is not changed. */
export function recordAssessmentPass(
  banked: ReadonlySet<string>,
  passed: { decisions?: Pick<DecisionsResult, 'passed'> | null; inspection?: Pick<InspectionResult, 'passed'> | null },
): { units: Set<string>; added: string[] } {
  const units = new Set(banked);
  const added: string[] = [];
  const add = (u: string) => {
    if (!units.has(u)) {
      units.add(u);
      added.push(u);
    }
  };
  if (passed.decisions?.passed) add(ASSESSMENT_UNIT);
  if (passed.inspection?.passed) add(FINAL_INSPECTION_UNIT);
  return { units, added };
}

/** The final assessment is passed once BOTH gates are banked. */
export function assessmentPassed(units: ReadonlySet<string>): boolean {
  return units.has(ASSESSMENT_UNIT) && units.has(FINAL_INSPECTION_UNIT);
}
