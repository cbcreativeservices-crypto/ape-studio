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
import { createDoneCheck, type DoneCheck } from './evaluate';
import type { TourCard, Walk, WalkState, WalkStep } from './types';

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
  /** The page reported a change. Returns true when it finished a DO. */
  setState: (s: WalkState) => boolean;
  /** NEXT: a Tour card, a NEEDS SOUND notice, or the DO fallback (counts as done). */
  next: () => void;
  /** ‹ BACK on a Tour card. */
  back: () => void;
  /** "Skip this step ›" (H9): on to the next step's DO, nothing marked. */
  skipStep: () => void;
  /** The Guide me list: start at this item. */
  jump: (at: number) => void;
  /** The item index reached (what the store saves). */
  at: () => number;
  /** The student has moved on to the next DO: the step just done's NOTICE
   *  folds away, so the card is the DO alone. True when one was showing. */
  dropNotice: () => boolean;
};

export function createWalkRunner(walk: Walk, initial: WalkState, startAt = 0): WalkRunner {
  const items = walkItems(walk);
  let state = initial;
  let at = Math.max(0, Math.min(items.length - 1, startAt));
  let noticeOf: number | null = null;
  let listening = false;
  /** The NOTICE showing belongs to a step really done (not passed with NEXT). */
  let noticeDone = true;
  let check: DoneCheck | null = null;

  const arm = () => {
    const it = items[at];
    check = it.kind === 'step' && it.step.done ? createDoneCheck(it.step.done) : null;
    check?.prime(state);
  };
  arm();

  const stepAt = (i: number) => {
    const it = items[i];
    return it && it.kind === 'step' ? it : null;
  };

  const done = (really = true) => {
    const it = stepAt(at);
    if (!it) return;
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
      if (!check || listening) return false;
      if (check.update(s)) {
        done();
        return true;
      }
      return false;
    },
    next: () => {
      const it = items[at];
      if (it.kind === 'step') {
        if (listening) {
          listening = false;
          noticeOf = null;
          at = Math.min(items.length - 1, at + 1);
          arm();
        } else {
          done(false);
        }
        return;
      }
      if (it.kind === 'free') return;
      noticeOf = null;
      at = Math.min(items.length - 1, at + 1);
      arm();
    },
    back: () => {
      const it = items[at];
      if ((it.kind === 'tour' || it.kind === 'intro') && at > 0) {
        at -= 1;
        noticeOf = null;
        arm();
      }
    },
    skipStep: () => {
      if (items[at].kind !== 'step') return;
      noticeOf = null;
      listening = false;
      at = Math.min(items.length - 1, at + 1);
      arm();
    },
    jump: (i) => {
      at = Math.max(0, Math.min(items.length - 1, i));
      noticeOf = null;
      listening = false;
      arm();
    },
    at: () => at,
    dropNotice: () => {
      if (noticeOf == null || listening || items[at].kind !== 'step') return false;
      noticeOf = null;
      return true;
    },
  };
}

/** The Guide me list's line for an item (the step's own DO words, numbered
 *  "1", "2" — never "N of total"). */
export function walkItemLabel(it: WalkItem): string {
  if (it.kind === 'intro') return 'WHAT YOU’RE LEARNING';
  if (it.kind === 'tour') return it.card.title;
  if (it.kind === 'step') return `${it.n} · ${it.step.do}`;
  return 'FREE PLAY';
}
