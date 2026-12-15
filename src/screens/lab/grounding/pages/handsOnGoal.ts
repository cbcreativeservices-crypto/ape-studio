/**
 * Grounding & Electrical Fundamentals — THE HANDS-ON PART OF "DONE" (owner
 * answers D1 + D5, 2026-12-15: "the interaction units are earned").
 *
 * A lesson with a simulator or an interactive drawing (a Rack Unit page with
 * controls in the dock: Lessons 1, 3, 4, 6, 7, 8 and 10) counts as done only
 * when its quick checks are all right AND the page has once been in the state
 * its guide asks for last, with the guide or without it. The card lessons
 * (2, 5, 9, 11, 12) and the capstone are unchanged.
 *
 *   • THE STATE is the done rule of the guide's last step that HAS a rule
 *     (with what that step requires and keeps), read from the lesson's
 *     finished guide (groundingGuides.ts GROUNDING_WALKS), so the rule and
 *     the guide can never drift apart. Lesson 7's guide ends on a reading
 *     step ("Find … in the key"), which asks for no state: its state is the
 *     step before it.
 *   • REACHED ONCE is kept by the page beside its quick-check answers
 *     (DecisionCards.useGoalReached): leaving the page clears both, and so
 *     does START OVER (the lab screen starts a new run).
 *   • A lesson already counted stays counted (credit is never removed): the
 *     page never un-marks itself, and the line below is not shown on it.
 *
 * THE LINE that tells the student what is still missing is one fixed sentence
 * (the Safety lab's, safety/pages/simGoal.ts SIM_GOAL_LEFT, word for word)
 * followed by the guide's own words for that step as its card would say them
 * now (requires.ts stepDoNow: a "First, …" line for a setting the step counts
 * on that is off, then the step's DO).
 *
 * Pure, no React: the node test loads it.
 */
import { stepRule } from '../../../../features/lab/walkthrough/flow';
import { ruleParams } from '../../../../features/lab/walkthrough/evaluate';
import { ruleEndHolds, stepDoNow, unmetRequires } from '../../../../features/lab/walkthrough/requires';
import type { Walk, WalkState, WalkStep } from '../../../../features/lab/walkthrough/types';

/** The lessons the hands-on rule applies to: each is a Rack Unit page with controls in the dock. */
export const HANDS_ON_LESSONS = [1, 3, 4, 6, 7, 8, 10] as const;

/** The guide's last step that asks for a screen state (a reading step, which has no rule, is passed over). */
export function goalStep(walk: Walk): WalkStep | undefined {
  for (let i = walk.steps.length - 1; i >= 0; i--) if (walk.steps[i].done) return walk.steps[i];
  return undefined;
}

/** Is the page in that state now? (a guide with no rule-step never counts) */
export function goalHolds(walk: Walk, state: WalkState): boolean {
  const step = goalStep(walk);
  const rule = step ? stepRule(step) : undefined;
  return !!rule && ruleEndHolds(rule, state);
}

/** Shown under the quick checks once they are all right and the state has not been reached yet. */
export const GOAL_LEFT = 'The quick checks are done. One step is left to finish the lesson.';
export function goalLine(walk: Walk, state: WalkState): string {
  const step = goalStep(walk);
  return step ? stepLeftLine(GOAL_LEFT, step, state) : GOAL_LEFT;
}

/** The fixed sentence, then what the step still needs NOW (shared with the
 *  Safety lab's simulators, safety/pages/simGoal.ts). */
export function stepLeftLine(left: string, step: WalkStep, state: WalkState): string {
  const now = stepDoNow(step, state);
  // The step's own setting is already there and only a setting it counts on
  // is off (Lesson 10: SOUND is right, A / B is still on A): ask for that one
  // thing only, as a plain instruction, never for what is already set
  // (independent check 2026-12-15).
  const asked = new Set([
    ...unmetRequires(step.requires, state).flatMap((r) => ruleParams(r.rule)),
    ...(step.keep ?? []).filter((k) => !ruleEndHolds(k.rule, state)).flatMap((k) => ruleParams(k.rule)),
  ]);
  if (now.lead.length && step.done && ruleEndHolds(step.done, state, (name) => asked.has(name))) {
    const lead = now.lead.map((l, i) => (i === 0 && l.startsWith('First, ') ? l.charAt(7).toUpperCase() + l.slice(8) : l));
    return [left, ...lead].join(' ');
  }
  return [left, ...now.lead, now.text].join(' ');
}
