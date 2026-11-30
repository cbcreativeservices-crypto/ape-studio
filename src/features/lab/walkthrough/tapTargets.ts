/**
 * TAP TARGETS (owner 2026-11-29: "at every stage where it says 'tap' the
 * button make that button pulse so they see the connection and where to tap
 * more clearly").
 *
 * Data, not text-guessing: every card and step that tells the student to tap,
 * press, open, pick, switch or slide something lists those controls in
 * `tapTargets`, IN THE ORDER ITS WORDS NAME THEM (a ratchet checks each such
 * text declares one). While the card is up, ONE of them pulses with the house
 * attention pulse (attentionPulse.tsx: brighter / dimmer, ATTENTION_PULSE_MS,
 * gated by useDecorativeMotion — reduced motion or Low-Light: a steady bright
 * outline instead). It never moves, resizes or scrolls anything.
 *
 *   • A DO step: the targets go in order. Each pulses until it is done, then
 *     the next one starts; done ones stop. A target is done when every part
 *     of the step's rule (and its `keep` rules) about its control holds —
 *     so one already set is skipped — or, for a key whose tray holds the
 *     pick, when that tray is open (the pick inside it is next). A target the
 *     rule says nothing about is done once the student has used it.
 *   • A card the student only reads (the intro, a Tour card): a target is done
 *     once used; the ones not done take turns, one pulse each, in order (the
 *     intro's "tap ▶ GUIDE ME STEP BY STEP … or ⓘ": the big button, then the
 *     ⓘ, wherever each is on screen).
 *   • A target that is not on screen right now (a tray's choices while it is
 *     shut, the big button scrolled away) is passed over, never hunted for:
 *     the walk does not scroll or open anything (owner 2026-11-29).
 *   • A control the page says cannot be used (`blocked`: ▶ on the web) never
 *     pulses: the card says why in words.
 *
 * Pure, no React: the tests import it.
 */
import { leafHolds, ruleLeaves } from './evaluate';
import type { WalkView } from './flow';
import { controlName, paramControl } from './touch';
import type { AnchorId, DoneRule, Walk, WalkState } from './types';

/** The instruction words that call for a tap target (case-insensitive).
 *  "Long-press one for its lesson" is an aside about the lessons, not a step
 *  to do, so it is not one. */
export const TAP_WORDS = /(?<!long-)\b(tap|taps|tapping|press|presses|open|opens|pick|picks|switch|switches|slide|slides|drag|drags)\b/i;

/** The tap targets of what is on screen now. */
export function viewTapTargets(walk: Walk, v: WalkView): AnchorId[] {
  if (v.kind === 'intro') return walk.introTapTargets ?? [];
  if (v.kind === 'tour') return v.card.tapTargets ?? [];
  if (v.kind === 'do') return v.step.tapTargets ?? [];
  if (v.kind === 'free') return walk.freeTapTargets ?? [];
  return [];
}

/** The control a target belongs to: 'key:fdbk' / 'lane:fdbk' → 'fdbk';
 *  'chip:pingpong' → 'pingpong'; 'play' → 'play'; otherwise the anchor
 *  itself ('guideMe', 'info', 'ge.08.scenario'). */
export function tapName(a: string): string {
  const c = controlName(a);
  if (c) return c;
  return a.startsWith('chip:') ? a.slice(5) : a;
}

const leafName = (r: DoneRule): string | null => ('param' in r ? r.param : 'state' in r ? r.state : null);

/** Does a rule leaf speak about this target's control? */
function leafIsFor(walk: Walk, a: string, leaf: DoneRule): boolean {
  const n = leafName(leaf);
  if (n == null) return false;
  const name = tapName(a);
  if (a.startsWith('chip:')) return n === name || paramControl(walk, n) === name;
  return paramControl(walk, n) === name;
}

export type TapContext = {
  walk: Walk;
  /** The step's done rule (a DO step); undefined on a card the student reads. */
  rule?: DoneRule;
  /** The step's `keep` rules: values it needs left where they are. */
  keep?: readonly DoneRule[];
  state: WalkState;
  /** Control names the student used since this card came up. */
  used: ReadonlySet<string>;
  /** The open tray's key name, or null. */
  tray: string | null;
  blocked?: Readonly<Record<string, string>>;
};

/** Is this target done (it stops pulsing)? */
export function tapTargetDone(a: AnchorId, ctx: TapContext): boolean {
  const name = tapName(a);
  if (ctx.blocked && Object.keys(ctx.blocked).some((k) => paramControl(ctx.walk, k) === name)) return true;
  const rules = [...(ctx.rule ? [ctx.rule] : []), ...(ctx.keep ?? [])];
  const leaves = rules.flatMap((r) => ruleLeaves(r)).filter((l) => leafIsFor(ctx.walk, a, l));
  if (leaves.length) {
    if (leaves.every((l) => leafHolds(l, ctx.state))) return true;
    // Its tray is open: the pick inside it is the next thing to tap.
    return a.startsWith('key:') && ctx.tray === name;
  }
  return ctx.used.has(name);
}

/**
 * The target(s) marked now. `present`: is it on screen now (and not under the
 * card). A DO step: the first one not done that shows — one at a time, in
 * order. A card the student reads: the ones not done take turns, one per
 * pulse period (`turn` counts them); with motion off (`still`: reduced motion
 * or Low-Light) nothing alternates — each one not done holds a steady
 * outline together.
 */
export function pulseTargets(targets: readonly AnchorId[], ctx: TapContext, present: (a: AnchorId) => boolean, turn = 0, still = false): AnchorId[] {
  const open = targets.filter((a) => !tapTargetDone(a, ctx));
  if (ctx.rule) {
    const first = open.find(present);
    return first ? [first] : [];
  }
  const shown = open.filter(present);
  if (!shown.length) return [];
  if (still) return shown;
  return [shown[((turn % shown.length) + shown.length) % shown.length]];
}

/** Normalize a used name ('lane:time' / 'key:time' / 'time') to its control. */
export function usedName(n: string): string {
  return tapName(n);
}
