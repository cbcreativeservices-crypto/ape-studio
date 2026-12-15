/**
 * Lesson 9 — what the page shows of the routing model, and when (pure: no React, so a node test runs it).
 *
 * Pass-1 redo 2026-12-14:
 *   G-CODE-002  The routing model's words (LOWER RISK, HIGHER RISK, ESCALATE…) and its reasons appear only
 *               once a card is answered CORRECTLY. The right choice of a route card begins with the model's
 *               own word ("Higher risk: …"), so showing the word after any pick gave the answer away on the
 *               first wrong one, in the card's footer and in the RISK LABEL box on the plan. The balance card
 *               is the one exception: each of its answers IS a routing option, so it shows the result of the
 *               option picked last (that is its point), or of the right one once found.
 *   G-CODE-005  With a card open under the stage plan, the box under the ROUTES list says where that card is.
 */
import type { DecisionCard } from '../labTypes';
import { L09_BALANCE_OPTIONS, L09_ROUTES, evaluateRouting, type RoutingResult } from '../engine/evaluateRouting';

/** The picks so far, per card id (DecisionCards' Answers). */
type Picks = Readonly<Record<string, readonly string[]>>;

/** The card whose answers are routing options themselves. */
export const L09_BALANCE_CARD = 'l09_card_balance';

/** What the routing model gives for a card, or null while the page must not show it yet. */
export function modelFor(card: Pick<DecisionCard, 'id' | 'correctId'>, answers: Picks): RoutingResult | null {
  const tried = answers[card.id];
  if (!tried?.length) return null;
  if (card.id === L09_BALANCE_CARD) {
    const pick = tried.includes(card.correctId) ? card.correctId : tried[tried.length - 1];
    const opt = L09_BALANCE_OPTIONS[pick as keyof typeof L09_BALANCE_OPTIONS];
    return opt ? evaluateRouting(opt) : null;
  }
  if (!tried.includes(card.correctId)) return null;
  const route = L09_ROUTES[card.id];
  return route ? evaluateRouting(route) : null;
}

/** The line under the ROUTES list while the open card is drawn under the stage plan. */
export const openUnderPlanLine = (title: string): string => `“${title}” is open under the stage plan.`;
