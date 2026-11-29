/**
 * Walks written in the SCENE-PAGE format (the Grounding & Electrical lab's
 * draft, src/screens/lab/grounding/labTypes.ts WalkStep, 2026-11-29) → this
 * engine's steps. Pure, no React; the tests import it.
 *
 *   anchor 'ge.NN.<id>'          → a free-form named spot: the page wraps that
 *                                  part in <WalkAnchor id="ge.NN.<id>">;
 *   target { control, value }    → a done rule: { param: control, eq: value },
 *                                  a number when the value is a number ('6' → 6);
 *   control 'state' | 'card' |   → a page-reported state: { state: control,
 *     'config' | 'case' | …        eq: value } (the page reports it by name);
 *   control 'listen'             → a NEEDS SOUND step: NEXT, never a rule (you
 *                                  cannot "do" listening);
 *   no target                    → a NEXT step;
 *   tapTargets ['ge.NN.<id>', …] → carried as they are (tapTargets.ts): the
 *                                  spots the DO tells the student to tap, in
 *                                  its words' order; each pulses in turn.
 * None of these has a setter unless the page hands one over, so "Show me"
 * (H10) only ever moves what the page allows — never a safety pick.
 */
import type { AnchorId, DoneRule, WalkStep } from './types';

export type ScenePageStep = {
  anchor: string;
  do: string;
  notice: string;
  why: string;
  target?: { control: string; value: string };
  needsSound?: true;
  /** What the DO tells the student to tap / pick / open, in its words' order
   *  (WalkAnchor ids on the page). Required wherever the DO says tap, press,
   *  open, pick, switch or slide. */
  tapTargets?: string[];
};

/** A page-reported value read by name (no slider): carried as a state rule. */
const STATE_CONTROLS = new Set(['state', 'card', 'config', 'case', 'scenario', 'job']);

export function targetRule(t: { control: string; value: string }): DoneRule | undefined {
  if (t.control === 'listen') return undefined;
  const n = Number(t.value);
  const value = t.value.trim() !== '' && Number.isFinite(n) ? n : t.value;
  if (STATE_CONTROLS.has(t.control)) return { state: t.control, eq: value };
  return { param: t.control, eq: value };
}

export function fromScenePage(steps: readonly ScenePageStep[], idPrefix: string): WalkStep[] {
  return steps.map((s, i) => {
    const done = s.target ? targetRule(s.target) : undefined;
    const listen = s.needsSound || s.target?.control === 'listen';
    return {
      id: `${idPrefix}.${i + 1}`,
      do: s.do,
      notice: s.notice,
      why: s.why,
      anchor: s.anchor as AnchorId,
      ...(done ? { done } : null),
      ...(listen ? { needsSound: true as const } : null),
      ...(s.tapTargets?.length ? { tapTargets: s.tapTargets as AnchorId[] } : null),
    };
  });
}
