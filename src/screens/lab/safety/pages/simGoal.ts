/**
 * Pro Audio Safety Lab, Lessons 2 and 7 (the two simulators) — THE HANDS-ON
 * PART OF "DONE" (owner answer D1, 2026-12-15).
 *
 * A simulator page counts as done only when its quick checks are all right AND
 * the simulator has once been in the state the guide's LAST step asks for,
 * with the guide or without it. The state is that step's own done rule (with
 * what the step keeps and requires), read from the lesson's finished guide
 * (safetyGuides.ts SAFETY_WALKS), so the rule and the guide can never drift
 * apart. The page keeps "reached once" beside its quick-check answers: it is
 * cleared when they are (leaving the page, START OVER).
 *
 * The line that tells the student what is still missing is the guide's own
 * words for that step as its card would say them now, after one fixed
 * sentence: never a setting that is already there (independent check
 * 2026-12-15; grounding/pages/handsOnGoal.ts stepLeftLine, shared). Pure, no
 * React: the test loads it.
 */
import { stepRule } from '../../../../features/lab/walkthrough/flow';
import { ruleEndHolds } from '../../../../features/lab/walkthrough/requires';
import type { Walk, WalkState, WalkStep } from '../../../../features/lab/walkthrough/types';
import { stepLeftLine } from '../../grounding/pages/handsOnGoal';

/** The guide's last step: the one whose screen state the lesson asks for. */
export function simGoalStep(walk: Walk): WalkStep | undefined {
  return walk.steps[walk.steps.length - 1];
}

/** Is the simulator in that state now? (a step with no rule never counts) */
export function simGoalHolds(walk: Walk, state: WalkState): boolean {
  const step = simGoalStep(walk);
  const rule = step ? stepRule(step) : undefined;
  return !!rule && ruleEndHolds(rule, state);
}

/** Shown under the quick checks once they are all right and the state has not been reached yet. */
export const SIM_GOAL_LEFT = 'The quick checks are done. One step is left to finish the lesson.';
export function simGoalLine(walk: Walk, state: WalkState): string {
  const step = simGoalStep(walk);
  if (!step) return SIM_GOAL_LEFT;
  // Both simulators' last steps ask for two settings in two sentences, one
  // per part of the done rule, in the same order ("Tap SEGMENTS and select
  // LOAD-IN. Then tap MEASURED and pick UNMEASURED."): name only the part
  // that is not there yet, as its own instruction.
  const parts = step.done && 'all' in step.done ? step.done.all : null;
  const said = step.do.split(/(?<=\.)\s+(?=Then )/);
  if (parts && parts.length === said.length) {
    const left = said.filter((_, i) => !ruleEndHolds(parts[i], state)).map((t, i) => (i === 0 ? t.replace(/^Then t/, 'T') : t));
    if (left.length && left.length < said.length) return [SIM_GOAL_LEFT, ...left].join(' ');
  }
  return stepLeftLine(SIM_GOAL_LEFT, step, state);
}
