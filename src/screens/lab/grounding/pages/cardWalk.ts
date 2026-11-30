/**
 * The card lessons' walks and anchors (Lessons 2, 5, 9, 11, 12 — Phase 4
 * group C). Pure, no React: the pages import it and the test reads it.
 *
 * ANCHORS. A card lesson has no Rack Unit, so every spot a lesson names
 * ('ge.NN.<id>') is a <WalkAnchor> on the page, under exactly that name. Which
 * part of the page carries which name is this file's LAYOUT for the lesson:
 * the components in DecisionCards.tsx register exactly what the layout says,
 * and `registeredAnchors` lists the same names for the test, so a lesson
 * anchor that nothing registers fails the build.
 *
 *   stack mode (L2, L5) — every card is on the page at once, each wrapped as
 *     'ge.NN.<card id without its lNN_ prefix>' with its choices as
 *     '<that>.choices'; blocks of cards ('ge.02.cards'); the first card's
 *     details / choices and the first critical card's stop-work banner carry
 *     the lesson's generic names ('ge.02.label', 'ge.02.choices', 'ge.02.alert').
 *   pick mode (L9, L11, L12) — a list of cards, ONE open at a time below it
 *     (the walk's 'card' state is the open card's id); the list, the open
 *     slot, its details, a named card's stop-work symbol and pinned cards.
 *
 * DONE RULES come from the lesson's `target` through the engine's own
 * targetRule: control 'card' → the page-reported open card; a card id →
 * that card's answer (the correct id once it is picked, else the last pick).
 * Every card choice and every open is the learner's own: the pages hand the
 * walk NO setters, so "Show me" never picks or opens anything.
 */
import { targetRule } from '../../../../features/lab/walkthrough/adapt';
import { TAP_WORDS } from '../../../../features/lab/walkthrough/tapTargets';
import type { AnchorId, TourCard, Walk, WalkStep } from '../../../../features/lab/walkthrough/types';
import type { DecisionCard, LessonDef } from '../labTypes';

/** Every anchor a card lesson registers: 'ge.NN.<id>' (a WalkAnchor id and
 *  an engine AnchorId at once). */
export type GeAnchor = `ge.${string}`;

/** Two-digit lesson number, as in every anchor ('ge.02.…'). */
export const nn = (num: number): string => String(num).padStart(2, '0');

/** A card's anchor name: its id without the lesson prefix
 *  ('l02_card_amp120' → 'ge.02.card_amp120', 'l05_match_ln' → 'ge.05.match_ln'). */
export function cardAnchor(num: number, cardId: string): GeAnchor {
  return `ge.${nn(num)}.${cardId.replace(new RegExp(`^l${nn(num)}_`), '')}`;
}
/** A card's choice block (a tap target for "pick" / "decide" steps). */
export const choicesAnchor = (num: number, cardId: string): GeAnchor => `${cardAnchor(num, cardId)}.choices`;
/** A card's button in a pick-mode list. */
export const entryAnchor = (num: number, cardId: string): GeAnchor => `${cardAnchor(num, cardId)}.entry`;
/** A card's touch spot on a drawing (Lesson 9's stage plan). */
export const spotAnchor = (num: number, cardId: string): GeAnchor => `${cardAnchor(num, cardId)}.spot`;

type Common = {
  num: number;
  /** The drawing (canvas) and its KEY. */
  figure: GeAnchor;
  key: GeAnchor;
  checks: GeAnchor;
};

export type StackLayout = Common & {
  mode: 'stack';
  /** Blocks of cards, in page order; together they hold every card once. */
  groups: readonly { anchor: GeAnchor; heading?: string; cardIds: readonly string[] }[];
  /** The FIRST card's details / choices; the first CRITICAL card's banner. */
  firstDetails?: GeAnchor;
  firstChoices?: GeAnchor;
  firstStop?: GeAnchor;
};

export type PickLayout = Common & {
  mode: 'pick';
  /** The list of cards. */
  list: GeAnchor;
  /** The open-card slot (the card, or the "pick one" line when none is open). */
  slot?: GeAnchor;
  /** The open card's details (or the "pick one" line). */
  details?: GeAnchor;
  /** The stop-work symbol: the open card's banner when that card is critical,
   *  else the symbol on THIS card's list button. */
  stop?: { anchor: GeAnchor; cardId: string };
  /** A card named on its own: the open card when it is open, else its button. */
  pinned?: readonly { anchor: GeAnchor; cardId: string }[];
  /** The drawing has a touch spot per card (spotAnchor) for these cards. */
  spots?: readonly string[];
};

export type CardLayout = StackLayout | PickLayout;

/** Every anchor the page registers for this layout (DecisionCards.tsx draws
 *  them; the test checks the lesson's anchors against this list). */
export function registeredAnchors(lesson: LessonDef, layout: CardLayout): Set<string> {
  const cards = lesson.interaction.kind === 'cards' ? lesson.interaction.cards : [];
  const out = new Set<string>([layout.figure, layout.key, layout.checks]);
  if (layout.mode === 'stack') {
    for (const g of layout.groups) out.add(g.anchor);
    for (const c of cards) {
      out.add(cardAnchor(layout.num, c.id));
      out.add(choicesAnchor(layout.num, c.id));
    }
    if (layout.firstDetails) out.add(layout.firstDetails);
    if (layout.firstChoices) out.add(layout.firstChoices);
    if (layout.firstStop && cards.some((c) => c.critical)) out.add(layout.firstStop);
  } else {
    out.add(layout.list);
    for (const c of cards) out.add(entryAnchor(layout.num, c.id));
    if (layout.slot) out.add(layout.slot);
    if (layout.details) out.add(layout.details);
    if (layout.stop) out.add(layout.stop.anchor);
    for (const p of layout.pinned ?? []) out.add(p.anchor);
    for (const id of layout.spots ?? []) out.add(spotAnchor(layout.num, id));
  }
  return out;
}

/** The cards of a lesson (a cards interaction). */
export function lessonCards(lesson: LessonDef): readonly DecisionCard[] {
  return lesson.interaction.kind === 'cards' ? lesson.interaction.cards : [];
}

/** What the page reports for a stack-mode card: its correct id once that is
 *  picked, else its last pick, else nothing. */
export function cardWalkValue(card: DecisionCard, tried: readonly string[] | undefined): string | undefined {
  if (!tried?.length) return undefined;
  return tried.includes(card.correctId) ? card.correctId : tried[tried.length - 1];
}

const asAnchors = (a: string | readonly string[]): AnchorId | AnchorId[] => (typeof a === 'string' ? (a as AnchorId) : (a as AnchorId[]).slice());

/** The spots a "tap / pick / open" step pulses: the card's own choices (a card
 *  answer), its touch spot on the drawing when the step lights the drawing,
 *  else its list button (an open). */
function tapTargetsFor(layout: CardLayout, step: LessonDef['walkthrough'][number]): AnchorId[] | undefined {
  if (!step.target || !TAP_WORDS.test(step.do)) return undefined;
  const { control, value } = step.target;
  if (control === 'card') {
    if (layout.mode !== 'pick') return undefined;
    const lit = typeof step.anchor === 'string' ? [step.anchor] : step.anchor;
    if (layout.spots?.includes(value) && lit.includes(layout.figure)) return [spotAnchor(layout.num, value)];
    return [entryAnchor(layout.num, value)];
  }
  return [choicesAnchor(layout.num, control)];
}

export function cardLessonWalk(
  lesson: LessonDef,
  layout: CardLayout,
  tourTitles: Readonly<Record<string, string>>,
  intro?: { learning: string; start: string },
): Walk {
  const p = `ge.${nn(lesson.num)}`;
  const tour: TourCard[] = lesson.tour.map((t) => ({ id: `${p}.${t.id}`, anchor: asAnchors(t.anchor), title: tourTitles[t.id] ?? t.id.replace(/^t_/, '').toUpperCase(), line: t.says }));
  const steps: WalkStep[] = lesson.walkthrough.map((s) => {
    const done = s.target ? targetRule(s.target) : undefined;
    const taps = tapTargetsFor(layout, s);
    return {
      id: `${p}.${s.id}`,
      do: s.do,
      notice: s.notice,
      why: s.why,
      anchor: asAnchors(s.anchor),
      ...(done ? { done } : null),
      ...(taps ? { tapTargets: taps } : null),
      ...(s.needsSound ? { needsSound: true as const } : null),
    };
  });
  return {
    id: `grounding.l${nn(lesson.num)}`,
    version: 1,
    title: lesson.title.toUpperCase(),
    ...(intro ? { intro } : null),
    tour,
    steps,
    freePlay: 'You’ve seen every part of this page. Explore freely.',
    introduces: lesson.introduces.map((id) => `${p}.${id}` as AnchorId),
  };
}

/** The page index of lesson `num` among the BUILT pages (the lab screen sorts
 *  every built page by its lesson number; capstone = 13), or undefined when
 *  that lesson has no page yet. */
export function pageIndexOf(builtNums: readonly number[], num: number): number | undefined {
  const sorted = [...builtNums].sort((a, b) => a - b);
  const i = sorted.indexOf(num);
  return i >= 0 ? i : undefined;
}

// ── each card lesson's layout (which part of its page carries which name) ──

const a = (s: `ge.${string}`): GeAnchor => s;

export const L02_LAYOUT: StackLayout = {
  mode: 'stack',
  num: 2,
  figure: a('ge.02.connectors'),
  key: a('ge.02.key'),
  checks: a('ge.02.checks'),
  groups: [
    {
      anchor: a('ge.02.cards'),
      cardIds: ['l02_card_universal', 'l02_card_amp120', 'l02_card_dc12', 'l02_card_ac_dc', 'l02_card_polarity', 'l02_card_cord', 'l02_card_class2', 'l02_card_no_pe'],
    },
  ],
  firstDetails: a('ge.02.label'),
  firstChoices: a('ge.02.choices'),
  firstStop: a('ge.02.alert'),
};

export const L05_LAYOUT: StackLayout = {
  mode: 'stack',
  num: 5,
  figure: a('ge.05.protection'),
  key: a('ge.05.key'),
  checks: a('ge.05.checks'),
  groups: [
    {
      anchor: a('ge.05.inspect_cards'),
      heading: 'INSPECTION CARDS',
      cardIds: ['l05_card_crushed', 'l05_card_exposed', 'l05_card_no_pin', 'l05_card_hot', 'l05_card_wet', 'l05_card_class2', 'l05_card_ok'],
    },
    {
      anchor: a('ge.05.match_cards'),
      heading: 'MATCH THE PROTECTION',
      cardIds: ['l05_match_overload', 'l05_match_leak', 'l05_match_ln', 'l05_match_chassis'],
    },
  ],
  firstChoices: a('ge.05.verdict'),
};

export const L09_LAYOUT: PickLayout = {
  mode: 'pick',
  num: 9,
  figure: a('ge.09.plan'),
  key: a('ge.09.key'),
  checks: a('ge.09.checks'),
  list: a('ge.09.list'),
  slot: a('ge.09.card'),
  spots: ['l09_card_parallel', 'l09_card_separate', 'l09_card_crossing', 'l09_card_transformer', 'l09_card_balance', 'l09_card_no_route', 'l09_card_reel'],
};

export const L11_LAYOUT: PickLayout = {
  mode: 'pick',
  num: 11,
  figure: a('ge.11.tree'),
  key: a('ge.11.key'),
  checks: a('ge.11.checks'),
  list: a('ge.11.cases'),
  details: a('ge.11.evidence'),
  stop: { anchor: a('ge.11.stop_work'), cardId: 'l11_card_shock' },
};

export const L12_LAYOUT: PickLayout = {
  mode: 'pick',
  num: 12,
  figure: a('ge.12.timeline'),
  key: a('ge.12.key'),
  checks: a('ge.12.checks'),
  list: a('ge.12.cards'),
  details: a('ge.12.details'),
  stop: { anchor: a('ge.12.stop_work'), cardId: 'l12_card_emergency' },
  pinned: [{ anchor: a('ge.12.report'), cardId: 'l12_card_report' }],
};

/** The one card on Lesson 11 whose other choices stay closed until its stop
 *  choice is picked (spec §14: the shock case blocks every diagnostic step). */
export const L11_STOP_FIRST_CARD = 'l11_card_shock';

/** Tour card headings, by lesson number and tour stop id. */
export const TOUR_TITLES_C: Readonly<Record<number, Readonly<Record<string, string>>>> = {
  2: { t_connectors: 'THE CONNECTORS', t_key: 'THE KEY', t_cards: 'THE CARDS', t_label: 'THE LABELS', t_choices: 'THE CHOICES', t_checks: 'QUICK CHECKS' },
  5: { t_protection: 'PROTECTION DEVICES', t_key: 'THE KEY', t_inspect: 'INSPECTION CARDS', t_verdict: 'THE VERDICT', t_match: 'MATCH THE PROTECTION', t_checks: 'QUICK CHECKS' },
  9: { t_plan: 'THE STAGE PLAN', t_key: 'THE KEY', t_list: 'THE ROUTE LIST', t_card: 'THE OPEN CARD', t_checks: 'QUICK CHECKS' },
  11: { t_tree: 'THE FAULT TREE', t_key: 'THE KEY', t_cases: 'THE CASES', t_evidence: 'THE EVIDENCE', t_stop_work: 'STOP WORK', t_checks: 'QUICK CHECKS' },
  12: { t_timeline: 'THE JOB TIMELINE', t_key: 'THE KEY', t_cards: 'THE CARDS', t_stop_work: 'STOP WORK', t_report: 'THE REPORT', t_checks: 'QUICK CHECKS' },
};
