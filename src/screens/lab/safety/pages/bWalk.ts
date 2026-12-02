/**
 * Pro Audio Safety Lab, page group B (Lessons 9 to 14): the card lessons' walks
 * and anchors. Pure, no React: the pages import it and
 * test/screenGuide_safetyB_20261201.test.ts reads it.
 *
 * Same idea as the Grounding lab's pages/cardWalk.ts (owner-approved pattern),
 * with the Safety lab's own anchor prefix ('sa.NN.<id>') and walk ids
 * ('safety.lNN'). cardWalk.ts builds 'ge.' names only, so the small walk
 * builder is copied here (copied part: `cardLessonWalk` and `tapTargetsFor`).
 *
 * Every lesson here is PICK mode: a list of cards (one section, or Lesson 14's
 * two sections: "find it before work", then the emergencies) and ONE card open
 * below it. The walk's 'card' state is the open card's id. The pages hand the
 * walk NO setters, so "Show me" never opens or picks anything: every safety
 * decision is the learner's own.
 */
import { targetRule } from '../../../../features/lab/walkthrough/adapt';
import { TAP_WORDS } from '../../../../features/lab/walkthrough/tapTargets';
import type { AnchorId, TourCard, Walk, WalkStep } from '../../../../features/lab/walkthrough/types';
import type { DecisionCard, SafetyLessonDef } from '../labTypes';

/** Every anchor a group B page registers. */
export type SaAnchor = `sa.${string}`;

export const nn = (num: number): string => String(num).padStart(2, '0');

/** A card's own name: its id without the lesson prefix ('s09_card_chair' → 'sa.09.card_chair'). */
export function cardAnchor(num: number, cardId: string): SaAnchor {
  return `sa.${nn(num)}.${cardId.replace(new RegExp(`^s${nn(num)}_`), '')}`;
}
/** A card's button in the list. */
export const entryAnchor = (num: number, cardId: string): SaAnchor => `${cardAnchor(num, cardId)}.entry`;
/** A card's touch spot on the drawing. */
export const spotAnchor = (num: number, cardId: string): SaAnchor => `${cardAnchor(num, cardId)}.spot`;

export type BLayout = {
  num: number;
  /** The drawing (canvas) and its KEY. */
  figure: SaAnchor;
  key: SaAnchor;
  checks: SaAnchor;
  /** The whole card list. */
  list: SaAnchor;
  /** The list in sections (in page order; together every card once). Absent = one list. */
  sections?: readonly { anchor: SaAnchor; heading: string; cardIds: readonly string[] }[];
  /** The open card's details (or the "open one" line while none is open). */
  details?: SaAnchor;
  /** The open card's choices (or the "open one" line while none is open). */
  choices?: SaAnchor;
  /** The stop-work symbol: the open card's banner when that card is critical,
   *  else the symbol on THIS card's list button. */
  stop?: { anchor: SaAnchor; cardId: string };
  /** Cards with a touch spot on the drawing (spotAnchor). */
  spots?: readonly string[];
  /** Named parts OF the drawing (a tag, a zone, a panel), placed by the scene. */
  marks?: readonly SaAnchor[];
  /** Cards whose other choices stay closed until the stop choice is picked. */
  stopFirst?: readonly string[];
};

export function lessonCards(lesson: SafetyLessonDef): readonly DecisionCard[] {
  return lesson.interaction.kind === 'cards' ? lesson.interaction.cards : [];
}

/** Every anchor the page registers for this layout (BCardParts.tsx and the
 *  scenes draw them; the test checks the lesson's anchors against this list). */
export function registeredAnchors(lesson: SafetyLessonDef, layout: BLayout): Set<string> {
  const out = new Set<string>([layout.figure, layout.key, layout.checks, layout.list]);
  for (const s of layout.sections ?? []) out.add(s.anchor);
  for (const c of lessonCards(lesson)) out.add(entryAnchor(layout.num, c.id));
  if (layout.details) out.add(layout.details);
  if (layout.choices) out.add(layout.choices);
  if (layout.stop) out.add(layout.stop.anchor);
  for (const id of layout.spots ?? []) out.add(spotAnchor(layout.num, id));
  for (const m of layout.marks ?? []) out.add(m);
  return out;
}

const asAnchors = (a: string | readonly string[]): AnchorId | AnchorId[] => (typeof a === 'string' ? (a as AnchorId) : (a as AnchorId[]).slice());

/** The spot an "open" step pulses: the card's spot on the drawing when the
 *  step lights the drawing, else its list button. */
function tapTargetsFor(layout: BLayout, step: SafetyLessonDef['walkthrough'][number]): AnchorId[] | undefined {
  if (!step.target || !TAP_WORDS.test(step.do)) return undefined;
  const { control, value } = step.target;
  if (control !== 'card') return undefined;
  const lit = typeof step.anchor === 'string' ? [step.anchor] : step.anchor;
  if (layout.spots?.includes(value) && lit.includes(layout.figure)) return [spotAnchor(layout.num, value) as AnchorId];
  return [entryAnchor(layout.num, value) as AnchorId];
}

export function bLessonWalk(
  lesson: SafetyLessonDef,
  layout: BLayout,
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

// ── each lesson's layout (which part of its page carries which name) ──────

const a = (s: `sa.${string}`): SaAnchor => s;

export const B09_LAYOUT: BLayout = {
  num: 9,
  figure: a('sa.09.scenes'),
  key: a('sa.09.key'),
  checks: a('sa.09.checks'),
  list: a('sa.09.cards'),
  details: a('sa.09.details'),
  stop: { anchor: a('sa.09.stop_work'), cardId: 's09_card_damaged_ladder' },
  spots: ['s09_card_approved', 's09_card_damaged_ladder', 's09_card_chair', 's09_card_fixture', 's09_card_array', 's09_card_below'],
  marks: [a('sa.09.paperwork'), a('sa.09.exclusion')],
};

export const B10_LAYOUT: BLayout = {
  num: 10,
  figure: a('sa.10.items'),
  key: a('sa.10.key'),
  checks: a('sa.10.checks'),
  list: a('sa.10.list'),
  details: a('sa.10.details'),
  choices: a('sa.10.responses'),
  stop: { anchor: a('sa.10.stop_work'), cardId: 's10_card_contact' },
  spots: [
    's10_card_class2', 's10_card_missing_pe', 's10_card_cord', 's10_card_tingle', 's10_card_wet', 's10_card_trip',
    's10_card_warm', 's10_card_smoke', 's10_card_battery', 's10_card_lockout', 's10_card_contact',
  ],
  marks: [a('sa.10.earth_pin'), a('sa.10.lock_tag')],
  stopFirst: ['s10_card_contact'],
};

export const B11_LAYOUT: BLayout = {
  num: 11,
  figure: a('sa.11.drawing'),
  key: a('sa.11.key'),
  checks: a('sa.11.checks'),
  list: a('sa.11.cards'),
  details: a('sa.11.details'),
  stop: { anchor: a('sa.11.stop_work'), cardId: 's11_card_driver' },
  marks: [a('sa.11.workstation'), a('sa.11.reach'), a('sa.11.timeline'), a('sa.11.transport')],
};

export const B12_LAYOUT: BLayout = {
  num: 12,
  figure: a('sa.12.site'),
  key: a('sa.12.key'),
  checks: a('sa.12.checks'),
  list: a('sa.12.timeline'),
  details: a('sa.12.details'),
  stop: { anchor: a('sa.12.stop_work'), cardId: 's12_card_heatstroke' },
  marks: [a('sa.12.weather'), a('sa.12.thunder_clock'), a('sa.12.shelter')],
  stopFirst: ['s12_card_heatstroke', 's12_card_thunder'],
};

export const B13_LAYOUT: BLayout = {
  num: 13,
  figure: a('sa.13.conversation'),
  key: a('sa.13.key'),
  checks: a('sa.13.checks'),
  list: a('sa.13.requests'),
  details: a('sa.13.request'),
  choices: a('sa.13.replies'),
  stop: { anchor: a('sa.13.stop_work'), cardId: 's13_card_insist' },
  marks: [a('sa.13.loop')],
};

export const B14_LAYOUT: BLayout = {
  num: 14,
  figure: a('sa.14.map'),
  key: a('sa.14.key'),
  checks: a('sa.14.checks'),
  list: a('sa.14.cards'),
  sections: [
    { anchor: a('sa.14.locate'), heading: 'FIND IT BEFORE WORK', cardIds: ['s14_card_exits', 's14_card_assembly', 's14_card_aed', 's14_card_alarm_lead'] },
    { anchor: a('sa.14.emergencies'), heading: 'EMERGENCIES · PRACTICE ONLY', cardIds: ['s14_card_energized', 's14_card_collapse', 's14_card_smoke', 's14_card_fall', 's14_card_crowd'] },
  ],
  details: a('sa.14.details'),
  stop: { anchor: a('sa.14.stop_work'), cardId: 's14_card_energized' },
  marks: [a('sa.14.exits'), a('sa.14.aed')],
};

/** Tour card headings, by lesson number and tour stop id. */
export const TOUR_TITLES_B: Readonly<Record<number, Readonly<Record<string, string>>>> = {
  9: { t_scenes: 'THE SCENES', t_key: 'THE KEY', t_paperwork: 'THE PAPERWORK TAG', t_exclusion: 'THE KEEP-OUT AREA', t_stop_work: 'STOP WORK', t_checks: 'QUICK CHECKS' },
  10: { t_items: 'THE NUMBERED ITEMS', t_key: 'THE KEY', t_responses: 'THE THREE RESPONSES', t_stop_work: 'STOP WORK', t_checks: 'QUICK CHECKS' },
  11: { t_workstation: 'THE WORKSTATION', t_key: 'THE KEY', t_reach: 'THE REACH AREA', t_timeline: 'THE SHIFT TIMELINE', t_checks: 'QUICK CHECKS' },
  12: { t_timeline: 'THE FESTIVAL DAY', t_key: 'THE KEY', t_weather: 'THE WEATHER PANEL', t_thunder_clock: 'THE THUNDER CLOCK', t_shelter: 'SHELTER', t_checks: 'QUICK CHECKS' },
  13: { t_request: 'THE REQUEST', t_key: 'THE KEY', t_replies: 'THE REPLIES', t_loop: 'THE CLOSED LOOP', t_stop_work: 'STOP WORK', t_checks: 'QUICK CHECKS' },
  14: { t_map: 'THE THEATER MAP', t_key: 'THE KEY', t_locate: 'FIND IT BEFORE WORK', t_emergencies: 'THE EMERGENCIES', t_stop_work: 'STOP WORK', t_checks: 'QUICK CHECKS' },
};
