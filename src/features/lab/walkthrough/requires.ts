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
import { leafHolds, ruleLeaves, ruleParams } from './evaluate';
import { stepRule, type WalkView } from './flow';
import type { AnchorId, DoneRule, Requirement, WalkState, WalkStep, WalkValue } from './types';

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

/** The value a leaf asks for (what the student sets to meet it), or undefined. */
function leafTarget(l: DoneRule): WalkValue | undefined {
  if ('param' in l) {
    if ('eq' in l) return l.eq;
    if ('near' in l) return l.near;
    if ('show' in l && l.show != null) return l.show;
    if ('lt' in l) return l.lt - Math.max(1e-6, Math.abs(l.lt) * 1e-3);
    const r = l as { min?: number; max?: number };
    return r.min ?? r.max;
  }
  if ('state' in l) return l.eq === undefined ? true : l.eq;
  return undefined;
}
const leafName = (l: DoneRule): string | null => ('param' in l ? l.param : 'state' in l ? l.state : null);

/** Every value a step's card asks the student to set: its done rule (each
 *  step of a `seq`), its preconditions ("First, …") and its `keep` values. */
export function stepAsks(step: WalkStep): { name: string; value: WalkValue }[] {
  const rules = [...(step.done ? [step.done] : []), ...(step.requires ?? []).map((r) => r.rule), ...(step.keep ?? []).map((k) => k.rule)];
  return rules.flatMap(ruleLeaves).flatMap((l) => {
    const name = leafName(l);
    const value = leafTarget(l);
    return name != null && value !== undefined ? [{ name, value }] : [];
  });
}

/** Does the next step's card ask for a value that breaks this requirement? */
export function nextTaskBreaks(r: Requirement, next: WalkStep): boolean {
  const leaves = ruleLeaves(r.rule);
  return stepAsks(next).some((a) => {
    const mine = leaves.filter((l) => leafName(l) === a.name);
    return mine.length > 0 && !mine.every((l) => leafHolds(l, { [a.name]: a.value }));
  });
}

/**
 * What a view's NOTICE (or Tour line) is judged on right now.
 *
 * THE HAND-OFF (engine gap B, 2026-11-29, Flanger builder): a NOTICE rolled
 * in above the NEXT step's DO is no longer judged on a requirement that the
 * next step's card asks the student to break (its done rule, each step of its
 * `seq`, its "First, …" preconditions, its keep values ask for a value the
 * requirement does not allow). The next card owns that value now: doing the
 * very next task must never flip the NOTICE to "set it back", which would ask
 * the student to undo the task they were just given. Every other requirement
 * is still judged: a stray change, or one the next task agrees with (both
 * need CLICK), still gets its restore line.
 */
export function noticeRequires(v: WalkView): Requirement[] {
  const step = noticeStepOf(v);
  if (!step) return v.kind === 'tour' ? [...(v.card.requires ?? []), ...(v.card.nextRequires ?? [])] : [];
  const reqs = step.requires ?? [];
  if (v.kind !== 'do' || !v.notice) return [...reqs];
  const next = v.step;
  return reqs.filter((r) => !nextTaskBreaks(r, next));
}

/** What the card must say instead (or as well), or null when all is as its words say. */
export function viewRestore(v: WalkView, state: WalkState, blocked?: Blocked): Restore | null {
  const step = noticeStepOf(v);
  // A control the page says cannot be used (▶ on the web) is never asked for:
  // the card's blocked line says why, once (G2).
  const unmet = unmetRequires(noticeRequires(v), state).filter((r) => !blockedBy(r.rule, blocked));
  if (!unmet.length) return null;
  return {
    where: step ? 'notice' : 'tour',
    lines: [...new Set(unmet.map((r) => r.restore))],
    tap: [...new Set(unmet.flatMap((r) => r.tap ?? []))],
    rules: unmet.map((r) => r.rule),
  };
}

const holds = (rule: Requirement['rule'], state: WalkState) => ruleLeaves(rule).every((l) => leafHolds(l, state));
/** The instruction verbs a restore line may open with ("Tap ▶ …", "Drag the slider …"). */
const VERBS = /^(Tap|Drag|Pick|Set|Turn|Press|Switch|Open|Close|Slide|Put|Move|Choose|Select)\b/;
const startsWithVerb = (s: string) => VERBS.test(s);
/** L4: false = "Then tap …" (no comma before an instruction verb). */
export const THEN_COMMA_BEFORE_VERB = false;
/** "To see…" → "to see…"; a name in capitals (CLICK, PING-PONG) keeps its case. */
const lowerFirst = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

/**
 * PRECONDITIONS ASKED BEFORE THE DO (owner 2026-11-29: completion must always
 * show the real NOTICE). The step's requirements that do not hold now, less
 * those its own DO sets (a requirement on a value the DO itself asks for, like
 * PING-PONG ON on the PING-PONG step, is the task, not a precondition).
 */
export function preconditionsUnmet(step: WalkStep, state: WalkState): Requirement[] {
  const own = new Set(step.done ? ruleParams(step.done) : []);
  return unmetRequires(step.requires, state).filter((r) => !ruleParams(r.rule).some((p) => own.has(p)));
}

type Blocked = Readonly<Record<string, string>> | undefined;
const blockedBy = (rule: DoneRule, blocked: Blocked) => !!blocked && ruleParams(rule).some((p) => blocked[p] != null);
/** Two asks are the same when they ask for the same thing: one rule, one value. */
const askKey = (rule: DoneRule) => JSON.stringify(rule);

/**
 * G1 (Gate builder 2026-11-30): the plain reason the page gives for a control
 * this step needs that cannot be used now (▶ on the web), read from the WHOLE
 * step rule — its done rule AND its requires (flow.ts stepRule). So a walk may
 * put ▶ in `requires` ("First, tap ▶") and keep "Show me" for the controls its
 * done rule names, and on the web the step still says why and shows NEXT.
 */
export function stepBlockedReason(step: WalkStep, blocked: Blocked): string | null {
  const rule = stepRule(step);
  if (!rule || !blocked) return null;
  for (const l of ruleLeaves(rule)) {
    const name = leafName(l);
    if (name && blocked[name]) return blocked[name];
  }
  return null;
}

export type DoNow = {
  /** The lines that LEAD the DO, in order ("First, …", "Then …"). */
  lead: string[];
  /** The DO's words to show after them. */
  text: string;
  /** The controls those lines name, to light and pulse first. */
  tap: AnchorId[];
  /** Their rules (the tap-target check: a key is done once it is right). */
  rules: Requirement['rule'][];
};

/**
 * The DO as the card may say it now.
 *   • An unmet precondition (above) LEADS it, as "First, …", and its controls
 *     pulse first: the student sets it before the task, so finishing the task
 *     always shows the real NOTICE (the step does not count until it holds —
 *     flow.ts stepRule). The restore line on the NOTICE stays as a fallback
 *     for a change made after.
 *   • While a `keep` rule is broken (owner 2026-11-29: "TIME is already at
 *     500 ms … while the readouts show 102 ms"), the step's `given` sentence
 *     (which says those values are there) is left out and the keep hints
 *     follow, in the step's own order. A `keep` is also how a step asks for a
 *     value only when it is wrong: never a fix-it line whose condition is
 *     already met ("if it does not, …").
 * When all hold, the whole DO.
 */
export function stepDoNow(step: WalkStep, state: WalkState, onCard?: { asked?: readonly DoneRule[]; blocked?: Blocked }): DoNow {
  // ONE ASK ONCE (G2, Gate builder 2026-11-30): a precondition the card
  // already asks for (the rolled-in NOTICE's restore line right above), or one
  // the page says cannot be done now (▶ on the web: the blocked line says it),
  // is not asked again.
  const asked = new Set((onCard?.asked ?? []).map(askKey));
  const pre = preconditionsUnmet(step, state).filter((r) => !asked.has(askKey(r.rule)) && !blockedBy(r.rule, onCard?.blocked));
  const brokenAll = (step.keep ?? []).filter((k) => !holds(k.rule, state));
  const preKeys = new Set(pre.map((r) => askKey(r.rule)));
  const broken = brokenAll.filter((k) => !asked.has(askKey(k.rule)) && !preKeys.has(askKey(k.rule)) && !blockedBy(k.rule, onCard?.blocked));
  const text = brokenAll.length && step.given && step.do.startsWith(step.given) ? step.do.slice(step.given.length).trim() : step.do;
  if (!pre.length && !broken.length) return { lead: [], text, tap: [], rules: [] };
  // "First, tap …", then "Then tap …": no comma before a plain instruction
  // (Limiter builder L4, 2026-11-30), but "Then, to see the notches, set …"
  // keeps it before a lead-in clause or a name.
  const lead = pre.map((r, i) => (i === 0 ? `First, ${lowerFirst(r.restore)}` : `Then${THEN_COMMA_BEFORE_VERB || !startsWithVerb(r.restore) ? ',' : ''} ${lowerFirst(r.restore)}`));
  for (const k of broken) lead.push(lead.length && k.hint.startsWith('First, ') ? `Then ${k.hint.slice(7)}` : k.hint);
  return { lead, text, tap: [...new Set(pre.flatMap((r) => r.tap ?? []))], rules: pre.map((r) => r.rule) };
}

/**
 * ONE "FIRST" IN THE WHOLE GUIDE (owner 2026-12-04: "IN INSTRUCTIONS: first, first, first. after the first
 * 'first' all the next steps should be 'next'"). A lead line opens with "First, …" on step 1 only. On every
 * later step the same line opens with "Next, …": the learner has already done a first thing. Only the cue
 * word changes; the rest of the line, and the "Then …" lines after it, stay as written.
 */
export const LATER_STEP_CUE = 'Next, ';
export function leadForStep(lead: readonly string[], n: number): string[] {
  return lead.map((l, i) => (i === 0 && n > 1 && l.startsWith('First, ') ? `${LATER_STEP_CUE}${l.slice(7)}` : l));
}

/**
 * …AND ONE "FIRST" ON A CARD THAT REWRITES ITSELF (owner 2026-12-05, three phone shots of STEP 1: "each step
 * becomes 'first' ONLY THE VERY FIRST instruction can be first. all of the following are NEXT"). STEP 1 opened
 * with "First, drag the MAKEUP slider …"; once that was done the card rewrote itself to "First, drag the
 * THRESH slider …", then to "First, tap SPEED …". The first line a step shows is its one "First". Once the
 * line leading it changes (the student did it, or a new ask arrived), whatever leads opens with "Next, ",
 * for the rest of that step. `firstDone` is the host's record of that (WalkthroughHost, firstLeadRef).
 */
export function leadAfterFirst(lead: readonly string[], firstDone: boolean): string[] {
  return firstDone ? leadForStep(lead, 2) : [...lead];
}

/**
 * Everything one card asks for right now, each ask ONCE (G2): the waiting
 * NOTICE's restore lines, then the DO's preconditions and keep hints without
 * the ones the restore already asks, and nothing the page says cannot be done
 * (▶ on the web). The host and the tap-target list both use it.
 */
export function cardAsks(v: WalkView, state: WalkState, blocked?: Blocked): { restore: Restore | null; doNow: DoNow | null } {
  const restore = viewRestore(v, state, blocked);
  const doNow = v.kind === 'do' ? stepDoNow(v.step, state, { asked: restore?.where === 'notice' ? restore.rules : [], blocked }) : null;
  return {
    restore: restore ? { ...restore, lines: restore.lines.map((l) => liveWords(l, state)) } : null,
    doNow: doNow ? { ...doNow, lead: leadForStep(doNow.lead, v.kind === 'do' ? v.n : 1).map((l) => liveWords(l, state)), text: liveWords(doNow.text, state) } : null,
  };
}

/**
 * THE CHIP AS SHOWN (Limiter builder 2026-11-30): the SOURCE chip of a lab's
 * CLICK reads its LIVE tempo ("CLICK 95" once the student moved it), while a
 * walk's words name the opening one ("CLICK 120"). Every ask the card makes
 * (a restore line, a "First, …" line, the DO) names the chip exactly as it is
 * drawn now: `CLICK <n>` → `CLICK <the page's tempo>`. A walk that needs the
 * opening tempo itself says so with its own tempo requirement and restore.
 */
export function liveWords(text: string, state: WalkState): string {
  const t = state.tempo;
  return typeof t === 'number' && t > 0 ? text.replace(/\bCLICK \d+\b/g, `CLICK ${Math.round(t)}`) : text;
}

/** Does a rule hold at its END (each `seq` at its last value), skipping the
 *  leaves `skip` says cannot be done here (▶ on the web)? */
export function ruleEndHolds(rule: DoneRule, state: WalkState, skip: (name: string) => boolean = () => false): boolean {
  if ('all' in rule) return rule.all.every((r) => ruleEndHolds(r, state, skip));
  if ('seq' in rule) return rule.seq.length === 0 || ruleEndHolds(rule.seq[rule.seq.length - 1], state, skip);
  if ('event' in rule) return true;
  const name = leafName(rule);
  if (name && skip(name)) return true;
  return leafHolds(rule, state);
}

/**
 * NEVER A FALSE NOTICE ON A PASSED STEP (Limiter gap 2 + the Distortion
 * builder's rule, 2026-11-30): a step the page cannot finish (▶ blocked on the
 * web) offers NEXT only once everything else its rule asks for already holds,
 * so the NOTICE that rolls in describes what is on screen. Any other NEXT on a
 * DO whose rule does not hold (a screen reader's) passes the step WITHOUT its
 * NOTICE. A step with no done rule (a NEXT step) always holds.
 */
export function stepUnblockedHolds(step: WalkStep, state: WalkState, blocked: Blocked): boolean {
  const rule = stepRule(step);
  return !rule || ruleEndHolds(rule, state, (n) => !!blocked && blocked[n] != null);
}

/** The words that say a NOTICE or a Tour line describes the display's marks
 *  (a click, an echo, a lane, a stem): such words must declare `requires`.
 *  Lower case on purpose: the SOURCE names (CLICK, PINK NOISE) are labels. */
export const DESCRIBES_MARKS = /\b(click|clicks|echo|echoes|lane|lanes|stem|stems)\b/;
