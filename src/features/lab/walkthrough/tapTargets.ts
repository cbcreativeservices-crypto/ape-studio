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
import { cardAsks } from './requires';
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

/**
 * EVERY tap target the card names right now, in pulse order (engine gap A,
 * 2026-11-29): a waiting NOTICE's restore controls, then the DO's unmet
 * preconditions ("First, …"), then the card's own words. The host's pulse
 * list, its placement keep-out (all HARD) and the placement ratchet all use
 * this one list, so a precondition's chip is never covered by its own card.
 */
export function cardTapTargets(walk: Walk, v: WalkView, state: WalkState, blocked?: Readonly<Record<string, string>>): AnchorId[] {
  const { restore, doNow } = cardAsks(v, state, blocked);
  return [...new Set([...(restore?.tap ?? []), ...(doNow?.tap ?? []), ...viewTapTargets(walk, v)])];
}

/**
 * Is the open tray one the card names (engine gap A, 2026-11-29)? True when
 * the card lights or names its key (`key:<tray>`) or a chip inside it
 * (`chip:<tray>`, or `chip:<param>` whose control is that key: RATE inside
 * SWEEP). Such a tray is the card's own: HARD keep-out, never the give-up-first
 * MAY tier, wherever the naming comes from (a step's words, a precondition, a
 * restore line, a lit anchor).
 */
export function trayNamed(walk: Walk, tray: string | null, named: readonly AnchorId[]): boolean {
  if (!tray) return false;
  return named.some((a) => {
    if (a.startsWith('key:')) return a.slice(4) === tray;
    if (a.startsWith('chip:')) {
      const n = a.slice(5);
      return n === tray || paramControl(walk, n) === tray;
    }
    return false;
  });
}

/**
 * THE CARD'S OWN TRAY (gap A + H3, EQ builder 2026-11-30): an open tray is
 * HARD keep-out only when the card asks the student to work in it — a key or
 * chip among its tap targets (its words, a precondition, a restore) or among
 * the controls its own Tour card / DO lights. A tray named only by a NOTICE
 * (a rolled-in one, the end card's) or left open from before is not the
 * card's: it is given up first (the MAY tier), so a tray the student left open
 * never squeezes the NOTICE or the end card down to its buttons.
 */
export function ownTray(walk: Walk, v: WalkView, tray: string | null, taps: readonly AnchorId[], state?: WalkState): boolean {
  const list = (a: AnchorId | AnchorId[] | undefined): AnchorId[] => (a == null ? [] : Array.isArray(a) ? a : [a]);
  const own = v.kind === 'tour' ? list(v.card.anchor) : v.kind === 'do' ? list(v.step.anchor) : [];
  let named = [...own, ...taps];
  // A KEPT value already right (Phase builder 2026-11-30): a control the step
  // names only for its `keep` counts only while that keep is broken (its hint
  // shows), so a tray left open on a value that is fine never squeezes the card.
  if (state && v.kind === 'do' && v.step.keep?.length) {
    const doneLeaves = v.step.done ? ruleLeaves(v.step.done) : [];
    const keepLeaves = v.step.keep.flatMap((k) => ruleLeaves(k.rule));
    named = named.filter((a) => {
      if (!a.startsWith('key:') && !a.startsWith('chip:')) return true;
      if (doneLeaves.some((l) => leafIsFor(walk, a, l))) return true;
      const mine = keepLeaves.filter((l) => leafIsFor(walk, a, l));
      return !mine.length || !mine.every((l) => leafHolds(l, state));
    });
  }
  return trayNamed(walk, tray, named);
}

/**
 * "Tap X first to put it on the slider" (engine gap, Reverb builder
 * 2026-11-29): the control whose slider the card asks for while the shared
 * slider lane holds another control (picking CLICK hands it to TEMPO). A DO
 * step: a `lane:<n>` it lights or pulses that its rule still needs moved. A
 * Tour card: any `lane:<n>` it lights or pulses (a card about the slider says
 * "drag the slider", so it must say how to get it). null when none.
 */
export function laneHintFor(walk: Walk, v: WalkView, lane: string | null, state: WalkState): string | null {
  if (v.kind !== 'do' && v.kind !== 'tour') return null;
  const anchors = v.kind === 'do' ? v.step.anchor : v.card.anchor;
  const named = [...(anchors == null ? [] : Array.isArray(anchors) ? anchors : [anchors]), ...viewTapTargets(walk, v)];
  if (v.kind === 'do') {
    // IN THE ORDER THE CARD ASKS (owner 2026-12-08, Compression steps 1 and 5: "Drag THRESH back down…"
    // with "Tap RATIO to put it on the slider" under it): a restore line first, then a "First, …" line,
    // then the step's own controls. The hint names the FIRST slider still needed; when the slider already
    // holds it, no hint (the next one is asked for once the first is done).
    const { restore, doNow } = cardAsks(v, state);
    const asked = [...(restore?.tap ?? []), ...(doNow?.tap ?? [])].filter((a) => a.startsWith('lane:')).map((a) => a.slice(5));
    const own = [...viewTapTargets(walk, v), ...named].filter((a) => a.startsWith('lane:')).map((a) => a.slice(5)).filter((n) => !tapTargetDone(`lane:${n}`, { walk, rule: v.step.done, keep: (v.step.keep ?? []).map((k) => k.rule), state, used: new Set(), tray: null }));
    const first = [...asked, ...own][0];
    return first == null || first === lane ? null : first;
  }
  const lanes = [...new Set(named.filter((a) => a.startsWith('lane:')).map((a) => a.slice(5)))];
  for (const n of lanes) {
    if (n === lane) continue;
    return n;
  }
  return null;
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
  if (a.startsWith('chip:')) {
    // A value set on the control's slider, never by a chip (Walk.laneParams).
    if (walk.laneParams?.includes(n)) return false;
    return n === name || paramControl(walk, n) === name;
  }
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
  /** The seq leaves already passed (the runner's progress, flow.ts passed()):
   *  a leaf inside a `seq` counts as done once the seq has passed it, never
   *  by holding now (a seq's ends never hold at once). Without it, a seq leaf
   *  counts only while it holds. */
  passed?: ReadonlySet<DoneRule>;
  blocked?: Readonly<Record<string, string>>;
};

/** Is this target done (it stops pulsing)? */
export function tapTargetDone(a: AnchorId, ctx: TapContext): boolean {
  const name = tapName(a);
  if (ctx.blocked && Object.keys(ctx.blocked).some((k) => paramControl(ctx.walk, k) === name)) return true;
  const rules = [...(ctx.rule ? [ctx.rule] : []), ...(ctx.keep ?? [])];
  const leaves = rules.flatMap((r) => ruleLeaves(r)).filter((l) => leafIsFor(ctx.walk, a, l));
  if (leaves.length) {
    if (leaves.every((l) => ctx.passed?.has(l) || leafHolds(l, ctx.state))) return true;
    // Its tray is open: the pick inside it is the next thing to tap.
    return a.startsWith('key:') && ctx.tray === name;
  }
  // A card the student reads: a key is done once it was used, and also while
  // its tray is already open (left open by the card before): a second tap
  // would close the row of settings the card is about (2026-12-04, Flanger's
  // DEPTH card: "tap SWEEP if they are closed").
  return ctx.used.has(name) || (a.startsWith('key:') && ctx.tray === name);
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
