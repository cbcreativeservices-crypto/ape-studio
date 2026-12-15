/**
 * The done-rule checker (plan 4.1 / 4.4): pure, no React, the tests import it
 * directly.
 *
 * A step's rule is checked AFTER EVERY CHANGE the page reports, never at the
 * moment the step appears: a rule that already happens to hold when its step
 * shows does not flip the card by itself (the student does the DO, or moves
 * anything, and it counts). `prime` records the starting point (event
 * counters; how far a `seq` already stands), `update` answers "done now?".
 *
 * `seq` (one after the other): it advances one rule per change, and only while
 * the rules beside it in an `all` hold (Delay step 4: TIME 500 and MIX 50 %
 * held while FDBK goes 25 % → 75 %). Going BACK — an earlier rule holds again
 * while the last one reached no longer does — sets it back to that earlier
 * rule, so "then" means then.
 */
import type { DoneRule, WalkState, WalkValue } from './types';
import { WALK_NEAR_PCT } from './types';

const EPS = 1e-9;

function num(v: WalkValue | undefined): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

/** The allowed band of a `near` rule. */
export function nearBand(r: { near: number; tolPct?: number; tol?: number }): [number, number] {
  const tol = r.tol ?? (Math.abs(r.near) * (r.tolPct ?? WALK_NEAR_PCT)) / 100;
  return [r.near - tol, r.near + tol];
}

/** Does a leaf (non-compound) rule hold for this state? */
export function leafHolds(rule: DoneRule, s: WalkState): boolean {
  if ('param' in rule) {
    const raw = s[rule.param];
    if ('eq' in rule) {
      const n = num(raw);
      if (typeof rule.eq === 'number' && n != null) return Math.abs(n - rule.eq) < EPS;
      // A page that reports a number as text ('6'), or the reverse, still matches.
      return raw === rule.eq || (raw != null && String(raw) === String(rule.eq));
    }
    const n = num(raw);
    if (n == null) return false;
    if ('near' in rule) {
      const [lo, hi] = nearBand(rule);
      return n >= lo - EPS && n <= hi + EPS;
    }
    if ('lt' in rule) return n < rule.lt - EPS;
    const r = rule as { min?: number; max?: number };
    if (r.min != null && n < r.min - EPS) return false;
    if (r.max != null && n > r.max + EPS) return false;
    return true;
  }
  if ('state' in rule) return rule.eq === undefined ? s[rule.state] === true : s[rule.state] === rule.eq;
  if ('tray' in rule) return s.tray === rule.tray;
  return false;
}

/** A stateful checker for one rule. */
export type DoneCheck = {
  /** Record where the student starts (no answer). */
  prime: (s: WalkState) => void;
  /** After a change: is the rule done now? `gate` false holds a `seq` still. */
  update: (s: WalkState, gate?: boolean) => boolean;
  /** SEQ PROGRESS (engine gap E1, Phaser builder 2026-11-29): the leaves of
   *  every `seq` the student has already passed, in order (the same objects
   *  as in the rule). The tap pulse counts them done, so it moves on to the
   *  next target ("DEPTH 50% then 100%, then RATE") instead of pulsing DEPTH
   *  until the whole step is done. */
  passed: () => DoneRule[];
};

export function createDoneCheck(rule: DoneRule): DoneCheck {
  if ('all' in rule) {
    const kids = rule.all.map((r) => ({ r, c: createDoneCheck(r), seq: 'seq' in r }));
    // Non-seq children are plain conditions; a seq child advances only while
    // they all hold.
    const plain = (s: WalkState) => kids.every((k) => k.seq || leafOrAll(k.r, s));
    return {
      prime: (s) => {
        const g = plain(s);
        for (const k of kids) {
          // A seq counts where the student already stands only while the
          // rules beside it hold — a seq nested in an inner `all` too (H2).
          if ((!k.seq && !('all' in k.r)) || g) k.c.prime(s);
        }
      },
      update: (s, gate = true) => {
        const g = gate && plain(s);
        let ok = g;
        for (const k of kids) {
          if (k.seq) {
            if (!k.c.update(s, g)) ok = false;
            // H2 (EQ builder 2026-11-29): a nested `all` (a step's done rule
            // wrapped with its requires, flow.ts stepRule) gets THIS gate, so
            // its seq advances only while every rule beside it holds — never
            // while a requirement is broken, to complete the moment it is put back.
          } else if (!k.c.update(s, g)) ok = false;
        }
        return ok;
      },
      passed: () => kids.flatMap((k) => k.c.passed()),
    };
  }
  if ('seq' in rule) {
    const n = rule.seq.length;
    let k = 0;
    const step = (s: WalkState, gate: boolean) => {
      if (k >= n) return true;
      if (!gate) return false;
      if (leafOrAll(rule.seq[k], s)) {
        k += 1;
        return k >= n;
      }
      // Gone back: an earlier rule holds again and the last reached does not.
      if (k >= 2 && !leafOrAll(rule.seq[k - 1], s)) {
        for (let j = k - 2; j >= 0; j--) {
          if (leafOrAll(rule.seq[j], s)) {
            k = j + 1;
            break;
          }
        }
      }
      return false;
    };
    return {
      prime: (s) => {
        k = 0;
        step(s, true);
        // Priming never completes a sequence by itself.
        if (k >= n) k = n - 1;
      },
      update: (s, gate = true) => step(s, gate),
      passed: () => rule.seq.slice(0, k).flatMap(ruleLeaves),
    };
  }
  if ('event' in rule) {
    let base = 0;
    const count = (s: WalkState) => num(s[`event:${rule.event}`]) ?? 0;
    return {
      prime: (s) => {
        base = count(s);
      },
      update: (s) => count(s) > base,
      passed: () => [],
    };
  }
  return { prime: () => {}, update: (s) => leafHolds(rule, s), passed: () => [] };
}

/** A plain condition: a leaf, or an `all` of plain conditions (a `seq`
 *  inside counts as holding — it is tracked by its own checker). */
function leafOrAll(rule: DoneRule, s: WalkState): boolean {
  if ('all' in rule) return rule.all.every((r) => ('seq' in r ? true : leafOrAll(r, s)));
  if ('seq' in rule) return true;
  return leafHolds(rule, s);
}

/** Every leaf rule (for the content tests and Show me). */
export function ruleLeaves(rule: DoneRule): DoneRule[] {
  if ('all' in rule) return rule.all.flatMap(ruleLeaves);
  if ('seq' in rule) return rule.seq.flatMap(ruleLeaves);
  return [rule];
}

/** The params a rule reads. */
export function ruleParams(rule: DoneRule): string[] {
  return [...new Set(ruleLeaves(rule).flatMap((r) => ('param' in r ? [r.param] : 'state' in r ? [r.state] : [])))];
}

/** The value "Show me" sets for a leaf, or null when it cannot be shown. */
export function showValue(rule: DoneRule): WalkValue | null {
  if (!('param' in rule)) return null;
  if ('eq' in rule) return rule.eq;
  if ('near' in rule) return rule.near;
  if ('show' in rule && rule.show != null) return rule.show;
  return null;
}

/** H10: can "Show me" do this whole rule? Only when EVERY leaf is a param the
 *  page can set and has a show value. ▶ (`state`), a tray, an event: never. */
export function ruleShowable(rule: DoneRule, setters: Readonly<Record<string, unknown>>): boolean {
  return ruleLeaves(rule).every((r) =>
    'param' in r
      ? setters[r.param] != null && showValue(r) != null
      : // A picked state with a setter (SOURCE: `{ state: 'source', eq: 'click' }`,
        // Limiter builder 2026-11-30) can be shown; ▶ (`playing`, no value) never.
        'state' in r && r.eq !== undefined && setters[r.state] != null,
  );
}

/**
 * Is this a rule "Show me" has NOTHING to set for, because every setting it
 * asks for is ALREADY RIGHT? (F6, owner 2026-12-15: "Yes: fix Show me in the
 * shared engine".)
 *
 * A rule is checked after every change, never when its step appears (the top
 * of this file), so a step whose settings are already right waits for the
 * student to move something: after ‹ BACK to a step just done, after a jump
 * from the Guide me list, or when the student had set it before the guide.
 * "Show me" moved nothing there (showMePlan skips every leaf that holds: it
 * never changes a setting that is already right), so the step went on waiting
 * for a tap or for "Skip this step ›". The host now counts such a step when
 * "Show me" is pressed, through the same judging as any change (the beat,
 * then the DONE card).
 *
 * True only when the rule has no `seq` (a sequence is something to go
 * through, and showMePlan always plays it) and every leaf holds: so never for
 * an `event`, and never while ▶ or anything else the rule asks for is missing.
 * Whenever this is true, showMePlan of the same rule and state is empty.
 */
export function showMeAlreadyRight(rule: DoneRule, s: WalkState): boolean {
  if ('all' in rule) return rule.all.every((r) => showMeAlreadyRight(r, s));
  if ('seq' in rule) return false;
  return leafHolds(rule, s);
}

/**
 * The moves "Show me" makes, in order, from the current state: each leaf
 * that does not already hold is set to its value; a `seq` sets every one of
 * its rules in turn (the student sees 25 % and then 75 %) — inside an `all`,
 * after the plain rules, so the sequence plays out with its conditions true.
 */
export function showMePlan(rule: DoneRule, s: WalkState): { param: string; value: WalkValue }[] {
  const out: { param: string; value: WalkValue }[] = [];
  const visit = (r: DoneRule, inSeq: boolean) => {
    if ('all' in r) {
      for (const k of r.all) if (!('seq' in k)) visit(k, inSeq);
      for (const k of r.all) if ('seq' in k) visit(k, inSeq);
      return;
    }
    if ('seq' in r) {
      for (const k of r.seq) visit(k, true);
      return;
    }
    if ('state' in r) {
      // A picked state (the source): set like a choice key, once, first.
      if (r.eq !== undefined && !leafHolds(r, s)) out.push({ param: r.state, value: r.eq });
      return;
    }
    if (!('param' in r)) return;
    const v = showValue(r);
    if (v == null) return;
    if (!inSeq && leafHolds(r, s)) return;
    out.push({ param: r.param, value: v });
  };
  visit(rule, false);
  return out;
}
