/**
 * Grounding & Electrical Fundamentals — "REACHED ONCE", the page's half of the
 * hands-on part of "done" (owner answers D1 + D5, 2026-12-15; the rule and its
 * words are in handsOnGoal.ts, which stays free of React for the node test).
 *
 * Has the page once been in the state its guide asks for last? It latches:
 * moving on afterwards does not take it back. It lives in the page, beside the
 * quick-check answers, so leaving the page clears both together, and so does
 * START OVER (the lab screen starts a new run: GroundingElectricalLabScreen).
 * It is never stored: a lesson already counted stays counted through the
 * shell's own mark (ctx.isDone), which this never touches.
 */
import { useEffect, useState } from 'react';
import type { Walk, WalkState } from '../../../../features/lab/walkthrough/types';
import { goalHolds } from './handsOnGoal';

export function useGoalReached(walk: Walk, state: WalkState): boolean {
  const holds = goalHolds(walk, state);
  const [reached, setReached] = useState(false);
  useEffect(() => {
    if (holds) setReached(true);
  }, [holds]);
  return reached || holds;
}
