/**
 * Pro Audio Safety Lab — the walks and anchors of page group A's card lessons
 * (Lessons 1, 3, 4, 5, 6, 8; owner build go 2026-12-01). Pure, no React: the
 * page imports it and test/screenGuide_safetyA_20261201 reads it.
 *
 * Same pattern as the Grounding lab's card lessons (grounding/pages/cardWalk.ts),
 * whose anchor helpers are fixed to the 'ge.' prefix; this file carries the
 * smallest copy of them for the 'sa.' prefix (anchor names, the registered
 * list, the walk builder). Shared, prefix-free helpers are imported.
 *
 * ANCHORS. Every spot a lesson names ('sa.NN.<id>') is a <WalkAnchor> on the
 * page under exactly that name. Stack mode (every card on the page at once):
 *   • each card 'sa.NN.<card id without its sNN_ prefix>', its choices
 *     '<that>.choices';
 *   • the blocks of cards ('sa.NN.cards', Lesson 4's 'sa.04.tools');
 *   • the FIRST card's choices carry the generic 'sa.NN.choices', the first
 *     CRITICAL card's stop-work banner 'sa.NN.alert';
 *   • the drawing 'sa.NN.<figure>', its KEY 'sa.NN.key', the checks;
 *   • `drawing`: the parts of a drawing that a lesson names on their own
 *     (status tags, the meter, the lanes…) — each scene registers exactly
 *     these (its geometry's ZONES, plus Lesson 1's response strip and
 *     Lesson 6's BEFORE / AFTER switch).
 *
 * DONE RULES come from the lesson's `target` through the engine's targetRule:
 * a card id → that card's answer (the correct id once it is picked, else the
 * last pick). The pages hand the walk NO setters: every card choice is the
 * learner's own (showMe:false on every card step).
 */
import { targetRule } from '../../../../features/lab/walkthrough/adapt';
import { TAP_WORDS } from '../../../../features/lab/walkthrough/tapTargets';
import type { AnchorId, TourCard, Walk, WalkStep } from '../../../../features/lab/walkthrough/types';
import { nn } from '../../grounding/pages/cardWalk';
import type { DecisionCard, SafetyLessonDef } from '../labTypes';

export { nn };
export { cardWalkValue } from '../../grounding/pages/cardWalk';

/** Every anchor a safety card lesson registers: 'sa.NN.<id>'. */
export type SaAnchor = `sa.${string}`;

/** A card's anchor name: its id without the lesson prefix
 *  ('s01_card_cable_aisle' → 'sa.01.card_cable_aisle'). */
export function cardAnchor(num: number, cardId: string): SaAnchor {
  return `sa.${nn(num)}.${cardId.replace(new RegExp(`^s${nn(num)}_`), '')}`;
}
/** A card's choice block (a tap target for "pick" / "tap" steps). */
export const choicesAnchor = (num: number, cardId: string): SaAnchor => `${cardAnchor(num, cardId)}.choices`;

export type SafetyStackLayout = {
  num: number;
  /** The drawing (canvas) and its KEY. */
  figure: SaAnchor;
  key: SaAnchor;
  checks: SaAnchor;
  /** Blocks of cards, in page order; together they hold every card once. */
  groups: readonly { anchor: SaAnchor; heading?: string; cardIds: readonly string[] }[];
  /** The FIRST card's choices; the first CRITICAL card's banner. */
  firstChoices: SaAnchor;
  firstStop: SaAnchor;
  /** Parts of the drawing named on their own (registered by the scene). */
  drawing: readonly SaAnchor[];
};

/** The cards of a lesson (a cards interaction). */
export function lessonCards(lesson: SafetyLessonDef): readonly DecisionCard[] {
  return lesson.interaction.kind === 'cards' ? lesson.interaction.cards : [];
}

/** Every anchor the page registers for this layout (the test checks the
 *  lesson's anchors against this list). */
export function registeredAnchors(lesson: SafetyLessonDef, layout: SafetyStackLayout): Set<string> {
  const cards = lessonCards(lesson);
  const out = new Set<string>([layout.figure, layout.key, layout.checks, layout.firstChoices, ...layout.drawing]);
  for (const g of layout.groups) out.add(g.anchor);
  for (const c of cards) {
    out.add(cardAnchor(layout.num, c.id));
    out.add(choicesAnchor(layout.num, c.id));
  }
  if (cards.some((c) => c.critical)) out.add(layout.firstStop);
  return out;
}

const asAnchors = (a: string | readonly string[]): AnchorId | AnchorId[] => (typeof a === 'string' ? (a as AnchorId) : (a as AnchorId[]).slice());

/** A "tap / pick" step on a card pulses that card's own choices. */
function tapTargetsFor(layout: SafetyStackLayout, step: SafetyLessonDef['walkthrough'][number]): AnchorId[] | undefined {
  if (!step.target || !TAP_WORDS.test(step.do)) return undefined;
  return [choicesAnchor(layout.num, step.target.control)];
}

export function safetyCardWalk(
  lesson: SafetyLessonDef,
  layout: SafetyStackLayout,
  tourTitles: Readonly<Record<string, string>>,
  intro?: { learning: string; start: string },
): Walk {
  const p = `sa.${nn(lesson.num)}`;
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
    id: `safety.l${nn(lesson.num)}`,
    version: 1,
    title: lesson.title.toUpperCase(),
    ...(intro ? { intro } : null),
    tour,
    steps,
    freePlay: 'You’ve seen every part of this page. Explore freely.',
    introduces: lesson.introduces.map((id) => `${p}.${id}` as AnchorId),
  };
}

// ── each lesson's layout (which part of its page carries which name) ────────

const a = (s: `sa.${string}`): SaAnchor => s;

export const SA01_LAYOUT: SafetyStackLayout = {
  num: 1,
  figure: a('sa.01.drawing'),
  key: a('sa.01.key'),
  checks: a('sa.01.checks'),
  groups: [
    {
      anchor: a('sa.01.cards'),
      cardIds: ['s01_card_cable_aisle', 's01_card_cable_who', 's01_card_case_exit', 's01_card_overhead', 's01_card_overhead_risk', 's01_card_authorized'],
    },
  ],
  firstChoices: a('sa.01.choices'),
  firstStop: a('sa.01.alert'),
  drawing: [a('sa.01.response')],
};

export const SA03_LAYOUT: SafetyStackLayout = {
  num: 3,
  figure: a('sa.03.path'),
  key: a('sa.03.key'),
  checks: a('sa.03.checks'),
  groups: [
    {
      anchor: a('sa.03.cards'),
      cardIds: ['s03_card_start', 's03_card_patch', 's03_card_verify', 's03_card_test_signal', 's03_card_bring_up', 's03_card_spike', 's03_card_one_ear', 's03_card_audience'],
    },
  ],
  firstChoices: a('sa.03.choices'),
  firstStop: a('sa.03.alert'),
  drawing: [a('sa.03.status'), a('sa.03.meter'), a('sa.03.audience')],
};

export const SA04_LAYOUT: SafetyStackLayout = {
  num: 4,
  figure: a('sa.04.panels'),
  key: a('sa.04.key'),
  checks: a('sa.04.checks'),
  groups: [
    {
      anchor: a('sa.04.cards'),
      heading: 'TASK CARDS',
      cardIds: ['s04_card_drums', 's04_card_truck', 's04_card_sharp', 's04_card_overhead_zone', 's04_card_editing', 's04_card_dust'],
    },
    { anchor: a('sa.04.tools'), heading: 'TOOL CHECK', cardIds: ['s04_card_tie', 's04_card_defective'] },
  ],
  firstChoices: a('sa.04.choices'),
  firstStop: a('sa.04.alert'),
  drawing: [],
};

export const SA05_LAYOUT: SafetyStackLayout = {
  num: 5,
  figure: a('sa.05.map'),
  key: a('sa.05.key'),
  checks: a('sa.05.checks'),
  groups: [
    {
      anchor: a('sa.05.cards'),
      cardIds: ['s05_card_mic_case', 's05_card_console', 's05_card_sub', 's05_card_rack', 's05_card_transport', 's05_card_route', 's05_card_team', 's05_card_alone'],
    },
  ],
  firstChoices: a('sa.05.choices'),
  firstStop: a('sa.05.alert'),
  drawing: [a('sa.05.lead'), a('sa.05.pinch')],
};

export const SA06_LAYOUT: SafetyStackLayout = {
  num: 6,
  figure: a('sa.06.plan'),
  key: a('sa.06.key'),
  checks: a('sa.06.checks'),
  groups: [
    {
      anchor: a('sa.06.cards'),
      cardIds: ['s06_card_exit', 's06_card_aisle', 's06_card_reroute_exit', 's06_card_wet', 's06_card_step', 's06_card_access', 's06_card_panel', 's06_card_during'],
    },
  ],
  firstChoices: a('sa.06.choices'),
  firstStop: a('sa.06.alert'),
  drawing: [a('sa.06.conflicts'), a('sa.06.before_after')],
};

export const SA08_LAYOUT: SafetyStackLayout = {
  num: 8,
  figure: a('sa.08.map'),
  key: a('sa.08.key'),
  checks: a('sa.08.checks'),
  groups: [
    {
      anchor: a('sa.08.cards'),
      cardIds: ['s08_card_caster', 's08_card_lanes', 's08_card_dock_ready', 's08_card_ramp', 's08_card_near_miss', 's08_card_runaway', 's08_card_secure', 's08_card_fatigue'],
    },
  ],
  firstChoices: a('sa.08.choices'),
  firstStop: a('sa.08.alert'),
  drawing: [a('sa.08.lanes'), a('sa.08.downhill')],
};

/** Tour card headings, by lesson number and tour stop id. */
export const TOUR_TITLES_SA: Readonly<Record<number, Readonly<Record<string, string>>>> = {
  1: { t_drawing: 'THE REHEARSAL ROOM', t_key: 'THE KEY', t_cards: 'THE CARDS', t_alert: 'STOP-WORK DECISION', t_checks: 'QUICK CHECKS' },
  3: { t_path: 'THE MONITOR PATH', t_key: 'THE KEY', t_status: 'STATUS AND METER', t_cards: 'THE CARDS', t_audience: 'THE AUDIENCE', t_checks: 'QUICK CHECKS' },
  4: { t_panels: 'THE TASK PANELS', t_key: 'THE KEY', t_cards: 'TASK CARDS', t_tools: 'TOOL CHECK', t_alert: 'STOP-WORK DECISION', t_checks: 'QUICK CHECKS' },
  5: { t_map: 'THE LOAD-IN MAP', t_key: 'THE KEY', t_cards: 'THE CARDS', t_lead: 'THE CREW LEAD', t_alert: 'STOP-WORK DECISION', t_checks: 'QUICK CHECKS' },
  6: { t_plan: 'THE VENUE PLAN', t_key: 'THE KEY', t_cards: 'THE CARDS', t_conflicts: 'ROUTE CHECK', t_views: 'BEFORE AND AFTER', t_alert: 'STOP-WORK DECISION', t_checks: 'QUICK CHECKS' },
  8: { t_map: 'THE ROUTE MAP', t_key: 'THE KEY', t_lanes: 'THE LANES', t_cards: 'THE CARDS', t_alert: 'STOP-WORK DECISION', t_checks: 'QUICK CHECKS' },
};

/** Card-detail heads, per lesson (page chrome). */
export const DETAILS_HEAD_SA: Readonly<Record<number, string>> = {
  1: 'WHAT YOU SEE',
  3: 'AT THE CONSOLE',
  4: 'THE TASK',
  5: 'THE LOAD AND THE ROUTE',
  6: 'WHAT YOU FIND',
  8: 'ON THE ROUTE',
};
