/**
 * A SLIDER LET GO CLOSE TO THE VALUE THE CARD ASKS FOR LANDS ON IT (owner
 * 2026-12-30, Compression step 2 on the Pixel: "Does not allow user to finish
 * and progress. I tried stated settings several time and could never get a
 * next"). The card asked for THRESH -40 dB and the finger let go at -39. The
 * numbers a NOTICE quotes hold at the exact value only, so the rule stays
 * exact and the slider helps the finger instead.
 *
 * Only when a finger lifts from the slider (never for a tap on - or +, never
 * mid-drag), only for a value the card up now asks for, and only within
 * LAND_WITHIN of the slider's travel. Pure: the host drives it.
 */
import { leafHolds } from './evaluate';
import { stepRule, type WalkView } from './flow';
import { viewRestore } from './requires';
import { paramControl } from './touch';
import type { DoneRule, Walk, WalkSetters, WalkState } from './types';

/** The share of the slider's travel a finger may miss by (THRESH: 2 dB of 40). */
export const LAND_WITHIN = 0.05;

/** The leaves that count right now: of a `seq`, only the next one to reach. */
function askedNow(rule: DoneRule, passed: ReadonlySet<DoneRule>): DoneRule[] {
  if ('all' in rule) return rule.all.flatMap((r) => askedNow(r, passed));
  if ('seq' in rule) {
    const next = rule.seq.find((r) => !passed.has(r));
    return next ? askedNow(next, passed) : [];
  }
  return [rule];
}

/** The number a leaf wants, or the nearest end of its range; null = not a number. */
function wanted(l: DoneRule, now: number): number | null {
  if (!('param' in l)) return null;
  if ('near' in l) return l.near;
  if ('eq' in l) return typeof l.eq === 'number' ? l.eq : null;
  if ('lt' in l) return null;
  const r = l as { min?: number; max?: number };
  if (r.min != null && now < r.min) return r.min;
  if (r.max != null && now > r.max) return r.max;
  return null;
}

/** Where the slider named `lane` should land after a finger lifts, or null to leave it. */
export function sliderLanding(i: {
  walk: Walk;
  view: WalkView;
  state: WalkState;
  lane: string | null;
  passed: readonly DoneRule[];
  setters: WalkSetters;
}): { param: string; value: number } | null {
  const { walk, view, state, lane, setters } = i;
  if (!lane) return null;
  const rules: DoneRule[] = [...(viewRestore(view, state)?.rules ?? [])];
  if (view.kind === 'do') {
    const r = stepRule(view.step);
    if (r) rules.push(r);
    for (const k of view.step.keep ?? []) rules.push(k.rule);
  }
  const passed = new Set(i.passed);
  let best: { param: string; value: number; off: number } | null = null;
  for (const l of rules.flatMap((r) => askedNow(r, passed))) {
    if (!('param' in l) || paramControl(walk, l.param) !== lane) continue;
    const now = state[l.param];
    const pos = setters[l.param]?.pos;
    if (typeof now !== 'number' || !pos || leafHolds(l, state)) continue;
    const value = wanted(l, now);
    if (value == null) continue;
    const off = Math.abs(pos(value) - pos(now));
    if (off <= LAND_WITHIN + 1e-9 && (!best || off < best.off)) best = { param: l.param, value, off };
  }
  return best ? { param: best.param, value: best.value } : null;
}
