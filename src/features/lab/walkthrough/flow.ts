/**
 * The walk as a sequence (plan sections 3–4, owner decisions H1, H3, H9):
 *
 *   intro card (today's first-visit card: WHAT YOU'RE LEARNING / WHERE TO
 *     START, carrying the lab's glossary term) → the Tour cards → the Try
 *     steps → Free play.
 *
 * ROLLING CARD (H1): when a step's DO is done the same card flips at once to
 * ✓ NOTICE + WHY, and the NEXT step's DO is shown under it and starts
 * listening — no tap. A NEEDS SOUND step waits on NEXT (you cannot "do"
 * listening). NEXT also stands in for a DO the student cannot do right now
 * (▶ grayed), or with a screen reader on.
 *
 * Pure, no React: the host drives it and the Delay pilot test runs it with
 * scripted values.
 */
import { createDoneCheck, leafHolds, type DoneCheck } from './evaluate';
import type { DoneRule, TourCard, Walk, WalkState, WalkStep } from './types';

export type WalkItem =
  | { kind: 'intro' }
  | { kind: 'tour'; card: TourCard }
  | { kind: 'step'; step: WalkStep; n: number }
  | { kind: 'free' };

export function walkItems(walk: Walk): WalkItem[] {
  return [
    ...(walk.intro ? [{ kind: 'intro' } as const] : []),
    ...walk.tour.map((card) => ({ kind: 'tour', card }) as const),
    ...walk.steps.map((step, i) => ({ kind: 'step', step, n: i + 1 }) as const),
    { kind: 'free' } as const,
  ];
}

/** What the card shows now. */
export type WalkView =
  | { kind: 'intro'; at: number }
  | { kind: 'tour'; at: number; card: TourCard; first: boolean }
  /** A DO step; `notice` = the step just done, rolled in above it (H1).
   *  `done` false = it was passed with NEXT (▶ grayed, a screen reader), so
   *  the card never says "✓ DONE" for something the student did not do. */
  | { kind: 'do'; at: number; step: WalkStep; n: number; notice?: { step: WalkStep; n: number; done: boolean } }
  /** A NEEDS SOUND step done: NOTICE + WHY with NEXT. */
  | { kind: 'listen'; at: number; step: WalkStep; n: number; done: boolean }
  | { kind: 'free'; at: number; notice?: { step: WalkStep; n: number; done: boolean } };

export type WalkRunner = {
  readonly items: readonly WalkItem[];
  view: () => WalkView;
  /** The page reported a change. Returns true when it finished a DO. With
   *  `deferDone`, the card does not change yet: the DO is PENDING until
   *  `finish()` (the host gives the student a beat to see the change land). */
  setState: (s: WalkState) => boolean;
  /** A DO finished but its card not yet changed (deferDone). */
  pending: () => boolean;
  /** Change the card for the pending DO. True when one was pending. */
  finish: () => boolean;
  /** NEXT: a Tour card, a NEEDS SOUND notice, or the DO fallback (counts as done). */
  next: () => void;
  /** ‹ BACK (owner 2026-12-06: "create a way to go backwards in guide steps"): on a Tour card, the card
   *  before; on a step's DO, the step before (or the last Tour card), from its DO, so it can be done again;
   *  on a NEEDS SOUND step's NOTICE, that same step's DO; on the end card, the last step. */
  back: () => void;
  /** "Skip this step ›" (H9): on to the next step's DO, nothing marked. */
  skipStep: () => void;
  /** A step was skipped and never done after (owner 2026-12-30): the end card then leaves out "You’ve tried every
   *  control", which would not be true. Going back and doing the step clears it. */
  skippedAny: () => boolean;
  /** The Guide me list: start at this item. */
  jump: (at: number) => void;
  /** The item index reached (what the store saves). */
  at: () => number;
  /** The seq leaves the student has passed on the current DO (evaluate.ts
   *  DoneCheck.passed): the tap pulse counts them done (engine gap E1). */
  passed: () => DoneRule[];
  /** The student has moved on to the next DO: the step just done's NOTICE
   *  folds away, so the card is the DO alone. True when one was showing. */
  dropNotice: () => boolean;
  /** ▶ ALREADY ON (owner 2026-12-06: "tapping the play button (asked) when already playing makes user hit play
   *  button 2 more times to make work again.... this is awkward"). True on a DO reached FORWARD (a step done,
   *  or NEXT) whose rule asks for ▶ and already holds, the sound playing: the play the step asks for is
   *  already done, so the host counts it at once (with the beat) instead of making the student stop the
   *  sound and start it again. Never after ‹ BACK, a jump or a resume: those take the student to a step on
   *  purpose, to do it. */
  doneOnArrival: () => boolean;
};

/** Does the rule ask for ▶ (a `playing` leaf that must be true), with no `seq` in it? */
function asksForPlay(rule: DoneRule): boolean {
  let play = false;
  const scan = (r: DoneRule): boolean => {
    if ('all' in r) return r.all.every(scan);
    if ('seq' in r) return false;
    if ('state' in r && r.state === 'playing' && (r.eq === undefined || r.eq === true)) play = true;
    return true;
  };
  return scan(rule) && play;
}

/** Does a rule with no `seq` hold right now? */
function holdsNow(rule: DoneRule, s: WalkState): boolean {
  if ('all' in rule) return rule.all.every((r) => holdsNow(r, s));
  if ('seq' in rule) return false;
  return leafHolds(rule, s);
}

/**
 * A step counts as done only when its DO is met AND what its NOTICE needs is
 * on screen (owner 2026-11-29: "ask for preconditions before the task"): the
 * card asks for those first, so the student always gets the real NOTICE.
 */
export function stepRule(step: WalkStep): DoneRule | undefined {
  if (!step.done) return undefined;
  const req = (step.requires ?? []).map((r) => r.rule);
  return req.length ? { all: [step.done, ...req] } : step.done;
}

export function createWalkRunner(walk: Walk, initial: WalkState, startAt = 0, opts?: { deferDone?: boolean }): WalkRunner {
  const items = walkItems(walk);
  let state = initial;
  let at = Math.max(0, Math.min(items.length - 1, startAt));
  let noticeOf: number | null = null;
  let listening = false;
  /** The NOTICE showing belongs to a step really done (not passed with NEXT). */
  let noticeDone = true;
  let check: DoneCheck | null = null;
  let pending = false;
  /** The DO showing was reached forward (a step done, NEXT): see doneOnArrival. */
  let forward = false;
  /** Steps skipped, and steps passed the ordinary way (by item index): see skippedAny. */
  const skipped = new Set<number>();
  const taken = new Set<number>();

  const arm = () => {
    const it = items[at];
    const rule = it.kind === 'step' ? stepRule(it.step) : undefined;
    check = rule ? createDoneCheck(rule) : null;
    check?.prime(state);
    pending = false;
    forward = false;
  };
  arm();

  const stepAt = (i: number) => {
    const it = items[i];
    return it && it.kind === 'step' ? it : null;
  };

  const done = (really = true) => {
    const it = stepAt(at);
    if (!it) return;
    taken.add(at);
    noticeDone = really;
    if (it.step.needsSound) {
      noticeOf = at;
      listening = true;
      check = null;
      return;
    }
    noticeOf = at;
    listening = false;
    at = Math.min(items.length - 1, at + 1);
    arm();
    forward = true;
  };

  const view = (): WalkView => {
    const it = items[at];
    const prev = noticeOf != null ? stepAt(noticeOf) : null;
    const notice = prev && noticeOf !== at ? { step: prev.step, n: prev.n, done: noticeDone } : undefined;
    if (it.kind === 'intro') return { kind: 'intro', at };
    if (it.kind === 'tour') return { kind: 'tour', at, card: it.card, first: at === 0 };
    if (it.kind === 'free') return { kind: 'free', at, notice };
    if (listening) return { kind: 'listen', at, step: it.step, n: it.n, done: noticeDone };
    return { kind: 'do', at, step: it.step, n: it.n, notice };
  };

  return {
    items,
    view,
    setState: (s) => {
      state = s;
      if (!check || listening || pending) return false;
      if (check.update(s)) {
        if (opts?.deferDone) pending = true;
        else done();
        return true;
      }
      return false;
    },
    pending: () => pending,
    finish: () => {
      if (!pending) return false;
      pending = false;
      done();
      return true;
    },
    next: () => {
      const it = items[at];
      if (it.kind === 'step') {
        if (listening) {
          listening = false;
          noticeOf = null;
          at = Math.min(items.length - 1, at + 1);
          arm();
          forward = true;
        } else {
          done(false);
        }
        return;
      }
      if (it.kind === 'free') return;
      noticeOf = null;
      at = Math.min(items.length - 1, at + 1);
      arm();
      forward = true;
    },
    back: () => {
      const it = items[at];
      if (it.kind === 'step' && listening) {
        listening = false;
        noticeOf = null;
        arm();
        return;
      }
      if (at > 0) {
        at -= 1;
        noticeOf = null;
        listening = false;
        arm();
      }
    },
    skipStep: () => {
      if (items[at].kind !== 'step') return;
      // `pending`: the step is done, its card just has not changed yet.
      if (pending) taken.add(at);
      skipped.add(at);
      noticeOf = null;
      listening = false;
      at = Math.min(items.length - 1, at + 1);
      arm();
    },
    skippedAny: () => [...skipped].some((i) => !taken.has(i)),
    jump: (i) => {
      at = Math.max(0, Math.min(items.length - 1, i));
      noticeOf = null;
      listening = false;
      arm();
    },
    at: () => at,
    passed: () => (check ? check.passed() : []),
    dropNotice: () => {
      if (noticeOf == null || listening || items[at].kind !== 'step') return false;
      noticeOf = null;
      return true;
    },
    doneOnArrival: () => {
      const it = items[at];
      if (!forward || listening || pending || !check || it.kind !== 'step') return false;
      const rule = stepRule(it.step);
      return !!rule && state.playing === true && asksForPlay(rule) && holdsNow(rule, state);
    },
  };
}

/**
 * "TAP X IF ITS SETTINGS ARE CLOSED" ONLY WHILE X's ROW IS OPEN (Pixel walk 2026-12-15, C-A: first-time tasks said
 * it before the row had ever been opened). The words are there because a second tap on X closes its row. So the
 * card says them only when that row stood open as the line came up; otherwise "Tap X and pick …", the plain form
 * the other guides use. `rowOpen` is asked with the control's name as the page prints it.
 */
const IF_CLOSED = /([A-Z][A-Z-]*(?: [A-Z][A-Z-]*)*)( \([^)]*\))? if its settings are closed(?:,(?= and pick\b))?/g;
export function rowWords(text: string, rowOpen: (label: string) => boolean): string {
  return text.replace(IF_CLOSED, (all: string, name: string, long: string | undefined) => (rowOpen(name) ? all : `${name}${long ?? ''}`));
}

/** The Guide me list's line for an item (the step's own DO words, numbered
 *  "1", "2" — never "N of total"). */
export function walkItemLabel(it: WalkItem): string {
  if (it.kind === 'intro') return 'WHAT YOU’RE LEARNING';
  if (it.kind === 'tour') return it.card.title;
  if (it.kind === 'step') return `${it.n} · ${rowWords(it.step.do, () => false)}`;
  return 'GUIDE COMPLETE';
}
