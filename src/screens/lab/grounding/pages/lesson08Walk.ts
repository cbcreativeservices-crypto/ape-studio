/**
 * Lesson 8's guided walk, built from the lesson's own data (data/lesson08.ts:
 * tour, walkthrough, introduces) by the group-B builder (groupBWalk.ts), the
 * pilot's way (lesson01Walk.ts). Pure, no React.
 *
 * ANCHORS on this page:
 *   • 'ge.08.scenario' → the SCENARIO key ('key:scenario', its five choices);
 *   • 'ge.08.paths' → the SHOW PATHS key ('key:paths');
 *   • the drawing, the modeled noise meter, the key (in the stage) and the
 *     checks (in the well) keep their dotted names and are <WalkAnchor>s.
 * The page reports `scenario` (a page-reported state, adapt.ts) and `paths`.
 */
import type { AnchorId, Walk } from '../../../../features/lab/walkthrough/types';
import type { LessonDef } from '../labTypes';
import { anchorOf, buildWalk, type WalkMap } from './groupBWalk';

export const GE08_RACK_ANCHORS: Readonly<Record<string, AnchorId>> = {
  scenario: 'key:scenario',
  paths: 'key:paths',
};
export const GE08_PAGE_ANCHORS = ['ge.08.drawing', 'ge.08.meter', 'ge.08.key', 'ge.08.checks'] as const;
const MAP: WalkMap = { prefix: 'ge.08', rack: GE08_RACK_ANCHORS };
export const ge08Anchor = (a: string): AnchorId => anchorOf(MAP, a);

const TOUR_TITLES: Readonly<Record<string, string>> = {
  t_drawing: 'THE DRAWING',
  t_key: 'THE KEY',
  t_scenario: 'SCENARIO',
  t_paths: 'SHOW PATHS',
  t_meter: 'THE NOISE METER',
  t_checks: 'QUICK CHECKS',
};

export function lesson08Walk(lesson: LessonDef, intro?: { learning: string; start: string }): Walk {
  const labels: Record<string, string> = {};
  if (lesson.interaction.kind === 'simulator') for (const c of lesson.interaction.controls) labels[c.id] = c.label;
  return buildWalk(lesson, MAP, { id: 'grounding.l08', tourTitles: TOUR_TITLES, labels, intro });
}
