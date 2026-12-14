/**
 * THE GUIDE FINISH (2026-12-14) — what turns a paged lab's bare walk (built
 * from a lesson's own tour + walkthrough data) into a guide at the Compression
 * / Gate standard (docs/walkthrough/CALLOUT_RULEBOOK.md). Pure, no React.
 *
 * A lesson's builder gives the walk its Tour cards and steps. This adds what
 * the standard asks for on top, and nothing else:
 *   • the OPENING CARD (rule 2): one calm sentence on what they will learn
 *     and one on what happens next, no control or screen-part names;
 *   • ABBREVIATIONS (rule 27): every short form the guide's words use, with
 *     what it stands for; the first card that uses one writes it out;
 *   • a DONE LINE on every step the student does ("You set VOLTS to 6 V.");
 *   • KEEP / REQUIRES / a fuller DONE rule where a NOTICE depends on a value
 *     an earlier step left (rules 38, 46, 57: the card never says what the
 *     screen does not show);
 *   • TAP TARGETS wherever a DO says tap / pick / open / drag;
 *   • the CONCLUSION (rule 65.7): where to go when the guide ends, by an
 *     on-screen name.
 *
 * The QUICK CHECKS tour card is left out of a finished guide (`dropTour`): it
 * told the student, before the first step, to answer questions they cannot
 * reach yet, and it scrolled a phone to the bottom of the page and back. The
 * end card sends them there instead (`endNext`), as Gate's and Compression's
 * do. The lesson's own tour data keeps the card.
 *
 * The lesson's words (tour lines, DO / NOTICE / WHY) stay in the lesson's data
 * file: one place for the text, as content.ts is for the FX labs.
 */
import type { AnchorId, DoneRule, Requirement, Walk, WalkStep } from '../../../features/lab/walkthrough/types';

export type StepFinish = {
  /** ≤ 60 characters, "You …" (segue.ts DONE_LINE_MAX). */
  doneLine?: string;
  /** Replaces the builder's done rule (a fuller one: the step's own value AND
   *  the values its NOTICE reads). */
  done?: DoneRule;
  keep?: WalkStep['keep'];
  given?: string;
  requires?: Requirement[];
  tapTargets?: AnchorId[];
  anchor?: AnchorId | AnchorId[];
  noticeAnchor?: AnchorId | AnchorId[];
};

export type TourFinish = {
  requires?: Requirement[];
  nextRequires?: Requirement[];
  tapTargets?: AnchorId[];
  anchor?: AnchorId | AnchorId[];
};

export type GuideFinish = {
  walkIntro: { learn: string; next: string };
  abbreviations?: Readonly<Record<string, string>>;
  /** The end card's "what next" line. */
  endNext: string;
  freePlay?: string;
  /** Tour cards left out of the guide, by the lesson's own tour id. */
  dropTour?: readonly string[];
  /** By the lesson's own tour id ('t_keys'). */
  tour?: Readonly<Record<string, TourFinish>>;
  /** By the lesson's own step id ('close_switch'). */
  steps?: Readonly<Record<string, StepFinish>>;
};

/** A finished guide's version: the bare walks were 1. */
export const GUIDE_VERSION = 2;

/** 'ge.01.close_switch' → 'close_switch'; 'sa.07.t_model' → 't_model'. */
export const localId = (id: string): string => id.replace(/^[a-z]+\.\d\d\./, '');

const strip = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

/**
 * A KEPT SETTING COUNTS (audit pass 2, 2026-12-14, G2-003). A `keep` alone only
 * puts its "First, …" line on the card: the engine judges a step by `done` and
 * `requires` (flow.ts stepRule). So a student who did the DO with a kept
 * setting wrong got DONE and a NOTICE that was not true on their screen
 * (Grounding Lesson 1 step 3 said "I reads 0.06 A" with the switch open). The
 * Gate guide lists its kept rules in every `done` by hand; here each kept rule
 * joins the step's own rule once, so a finish can never forget one.
 */
export function withKeptRules<T extends { done?: DoneRule; keep?: WalkStep['keep'] }>(s: T): T {
  if (!s.done || !s.keep?.length) return s;
  const flat = (r: DoneRule): DoneRule[] => ('all' in r ? r.all.flatMap(flat) : [r]);
  const own = flat(s.done);
  const seen = new Set(own.map((r) => JSON.stringify(r)));
  const kept = s.keep.flatMap((k) => flat(k.rule)).filter((r) => {
    const key = JSON.stringify(r);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return kept.length ? { ...s, done: { all: [...kept, ...own] } } : s;
}

export function finishGuide(walk: Walk, f: GuideFinish): Walk {
  const drop = new Set(f.dropTour ?? []);
  const tour = walk.tour
    .filter((c) => !drop.has(localId(c.id)))
    .map((c) => ({ ...c, ...strip(f.tour?.[localId(c.id)] ?? {}) }));
  const steps = walk.steps.map((s) => withKeptRules({ ...s, ...strip(f.steps?.[localId(s.id)] ?? {}) }));
  // A part only a dropped card named is no longer "introduced" by this guide.
  const list = (a: AnchorId | AnchorId[] | undefined): AnchorId[] => (a == null ? [] : Array.isArray(a) ? a : [a]);
  const named = new Set<AnchorId>([...tour.flatMap((c) => list(c.anchor)), ...steps.flatMap((s) => [...list(s.anchor), ...list(s.noticeAnchor)])]);
  const gone = new Set<AnchorId>(walk.tour.filter((c) => drop.has(localId(c.id))).flatMap((c) => list(c.anchor)).filter((a) => !named.has(a)));
  return {
    ...walk,
    version: GUIDE_VERSION,
    walkIntro: f.walkIntro,
    ...(f.abbreviations ? { abbreviations: { ...f.abbreviations } } : null),
    tour,
    steps,
    freePlay: f.freePlay ?? walk.freePlay,
    freeTapTargets: walk.freeTapTargets ?? ['guideMe', 'info'],
    introduces: walk.introduces.filter((a) => !gone.has(a)),
    endNext: f.endNext,
  };
}

/** Every id a finish names must exist in the walk it finishes (a test calls
 *  this: a renamed lesson step can never silently lose its done line). */
export function unknownFinishIds(walk: Walk, f: GuideFinish): string[] {
  const tourIds = new Set(walk.tour.map((c) => localId(c.id)));
  const stepIds = new Set(walk.steps.map((s) => localId(s.id)));
  return [
    ...(f.dropTour ?? []).filter((id) => !tourIds.has(id)).map((id) => `dropTour:${id}`),
    ...Object.keys(f.tour ?? {}).filter((id) => !tourIds.has(id)).map((id) => `tour:${id}`),
    ...Object.keys(f.steps ?? {}).filter((id) => !stepIds.has(id)).map((id) => `step:${id}`),
  ];
}
