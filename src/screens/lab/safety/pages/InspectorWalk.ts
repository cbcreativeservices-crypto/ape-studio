/**
 * Lesson 15 (Safety Inspector) — its walk and anchors. Pure, no React: the
 * page imports it and test/screenGuide_safetyD_20261201 reads it.
 *
 * ANCHORS ('sa.15.<id>'), each a <WalkAnchor> on the page:
 *   workflow  the workflow drawing          key       its KEY (same frame)
 *   status    the status-tag legend         decision  the decision legend
 *   sites     the site picker               brief     the brief (or its prompt)
 *   debrief   the debrief (or its prompt)   checks    the quick checks
 *   cards     the PRACTICE CARDS list; each line in it is 'sa.15.card_<id>.entry'
 * Every one is on the page from the first render, so a tour card never points
 * at nothing.
 *
 * DONE RULES come from the lesson's `target` through the engine's own
 * targetRule: 'card' → the practice card the learner opened; 'site' → 'any'
 * once a site is chosen. The page hands the walk NO setters: every open, every
 * answer and every site choice is the learner's own (no "Show me").
 */
import { targetRule } from '../../../../features/lab/walkthrough/adapt';
import type { AnchorId, TourCard, Walk, WalkStep } from '../../../../features/lab/walkthrough/types';
import type { SafetyLessonDef } from '../labTypes';

/** Every anchor Lesson 15's page registers. */
export const L15_ANCHORS = ['sa.15.workflow', 'sa.15.key', 'sa.15.status', 'sa.15.decision', 'sa.15.cards', 'sa.15.sites', 'sa.15.brief', 'sa.15.debrief', 'sa.15.checks'] as const;

/** A practice card's line in the PRACTICE CARDS list (what an "open" step lights):
 *  's15_card_inspected' → 'sa.15.card_inspected.entry'. */
export const practiceEntryAnchor = (cardId: string): `sa.15.${string}.entry` => `sa.15.${cardId.replace(/^s15_/, '')}.entry`;

/** The final assessment page's own regions (no walk; named for the guide). */
export const ASSESSMENT_ANCHORS = ['sa.18.scene', 'sa.18.key', 'sa.18.debrief'] as const;

/** Tour card headings, by tour stop id. */
export const L15_TOUR_TITLES: Readonly<Record<string, string>> = {
  t_workflow: 'THE WORKFLOW',
  t_key: 'THE KEY',
  t_brief: 'THE BRIEF',
  t_status: 'STATUS TAGS',
  t_decision: 'THE DECISIONS',
  t_checks: 'QUICK CHECKS',
};

/** The value the page reports for the 'site' control once one is chosen. */
export const SITE_CHOSEN = 'any';

const asAnchors = (a: string | readonly string[]): AnchorId | AnchorId[] => (typeof a === 'string' ? (a as AnchorId) : (a as AnchorId[]).slice());

export function inspectorWalk(lesson: SafetyLessonDef, intro?: { learning: string; start: string }): Walk {
  const p = `sa.${String(lesson.num).padStart(2, '0')}`;
  const tour: TourCard[] = lesson.tour.map((t) => ({ id: `${p}.${t.id}`, anchor: asAnchors(t.anchor), title: L15_TOUR_TITLES[t.id] ?? t.id.replace(/^t_/, '').toUpperCase(), line: t.says }));
  const steps: WalkStep[] = lesson.walkthrough.map((s) => {
    const done = s.target ? targetRule(s.target) : undefined;
    return {
      id: `${p}.${s.id}`,
      do: s.do,
      notice: s.notice,
      why: s.why,
      anchor: asAnchors(s.anchor),
      ...(done ? { done } : null),
      ...(s.needsSound ? { needsSound: true as const } : null),
    };
  });
  return {
    id: `safety.l${String(lesson.num).padStart(2, '0')}`,
    version: 1,
    title: lesson.title.toUpperCase(),
    ...(intro ? { intro } : null),
    tour,
    steps,
    freePlay: 'You’ve seen every part of this page. Explore freely.',
    introduces: lesson.introduces.map((id) => `${p}.${id}` as AnchorId),
  };
}
