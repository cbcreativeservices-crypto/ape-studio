/**
 * NOTICE PRECONDITIONS (owner 2026-11-29: "it says each gray click — but there
 * isn't any shown"). A step's NOTICE, and a Tour card's line, describe what
 * the display shows — but the student may have changed the source, PING-PONG
 * or the click's tempo along the way (the normal way of trying things). Each
 * step and card says, as data (`requires`), what its words assume. While a
 * requirement is not met:
 *   • a step's NOTICE (and its WHY) is not shown: the card shows the
 *     requirement's `restore` line instead, and its controls light and pulse;
 *     once it is met again the NOTICE shows. The same check runs all the time a
 *     NOTICE is up, so a change made while reading it swaps it to the restore
 *     line and back;
 *   • a Tour card keeps its line and adds the restore line under it (what is
 *     showing instead, and how to get the clicks back).
 *
 * Pure, no React: the tests import it.
 */
import { leafHolds, ruleLeaves } from './evaluate';
import type { WalkView } from './flow';
import type { AnchorId, Requirement, WalkState, WalkStep } from './types';

/** The requirements among `reqs` that do not hold right now. */
export function unmetRequires(reqs: readonly Requirement[] | undefined, state: WalkState): Requirement[] {
  return (reqs ?? []).filter((r) => !ruleLeaves(r.rule).every((l) => leafHolds(l, state)));
}

/** The step whose NOTICE this view shows, if any. */
export function noticeStepOf(v: WalkView): WalkStep | null {
  if (v.kind === 'listen') return v.step;
  if ((v.kind === 'do' || v.kind === 'free') && v.notice) return v.notice.step;
  return null;
}

export type Restore = {
  /** 'notice' = the NOTICE is replaced; 'tour' = added under the line. */
  where: 'notice' | 'tour';
  lines: string[];
  /** What to light and pulse, in order. */
  tap: AnchorId[];
  /** The rules, for the tap-target check (a key is done once it is right). */
  rules: Requirement['rule'][];
};

/** What the card must say instead (or as well), or null when all is as its words say. */
export function viewRestore(v: WalkView, state: WalkState): Restore | null {
  const step = noticeStepOf(v);
  const reqs = step ? step.requires : v.kind === 'tour' ? v.card.requires : undefined;
  const unmet = unmetRequires(reqs, state);
  if (!unmet.length) return null;
  return {
    where: step ? 'notice' : 'tour',
    lines: [...new Set(unmet.map((r) => r.restore))],
    tap: [...new Set(unmet.flatMap((r) => r.tap ?? []))],
    rules: unmet.map((r) => r.rule),
  };
}

/**
 * The DO as the card may say it now (owner 2026-11-29: "TIME is already at
 * 500 ms … while the readouts show 102 ms"). While a `keep` rule is broken,
 * the step's `given` sentence (which says those values are there) is left
 * out and the keep hints LEAD, in the step's own order; the rest of the DO
 * follows. When all hold, the whole DO.
 */
export function stepDoNow(step: WalkStep, state: WalkState): { lead: string[]; text: string } {
  const broken = (step.keep ?? []).filter((k) => !ruleLeaves(k.rule).every((l) => leafHolds(l, state)));
  if (!broken.length) return { lead: [], text: step.do };
  const text = step.given && step.do.startsWith(step.given) ? step.do.slice(step.given.length).trim() : step.do;
  return { lead: broken.map((k) => k.hint), text };
}

/** The words that say a NOTICE or a Tour line describes the display's marks
 *  (a click, an echo, a lane, a stem): such words must declare `requires`.
 *  Lower case on purpose: the SOURCE names (CLICK, PINK NOISE) are labels. */
export const DESCRIBES_MARKS = /\b(click|clicks|echo|echoes|lane|lanes|stem|stems)\b/;
