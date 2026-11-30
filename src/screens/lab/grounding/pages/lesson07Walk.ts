/**
 * Lesson 7's guided walk, built from the lesson's own data (data/lesson07.ts:
 * tour, walkthrough, introduces) by the group-B builder (groupBWalk.ts), the
 * pilot's way (lesson01Walk.ts). Pure, no React.
 *
 * ANCHORS on this page:
 *   • 'ge.07.config' → the SETUP key ('key:config': A, B, C);
 *   • 'ge.07.phantom' → the PHANTOM key ('key:phantom': the three views);
 *   • the drawing, its key (in the stage), the caption box and the checks
 *     (in the well) keep their dotted names and are <WalkAnchor>s.
 * Both keys report ONE page value, `config` (the view on the glass), which is
 * what every done rule of the lesson reads (adapt.ts: a page-reported state).
 */
import type { AnchorId, Walk } from '../../../../features/lab/walkthrough/types';
import type { LessonDef } from '../labTypes';
import { anchorOf, buildWalk, type WalkMap } from './groupBWalk';

export const GE07_RACK_ANCHORS: Readonly<Record<string, AnchorId>> = {
  config: 'key:config',
  phantom: 'key:phantom',
};
export const GE07_PAGE_ANCHORS = ['ge.07.drawing', 'ge.07.key', 'ge.07.caption', 'ge.07.checks'] as const;
const MAP: WalkMap = { prefix: 'ge.07', rack: GE07_RACK_ANCHORS };
export const ge07Anchor = (a: string): AnchorId => anchorOf(MAP, a);

/** The dock keys' on-screen names (the card's own hints). */
export const GE07_LABELS: Readonly<Record<string, string>> = { config: 'SETUP', phantom: 'PHANTOM' };

const TOUR_TITLES: Readonly<Record<string, string>> = {
  t_drawing: 'THE DRAWING',
  t_key: 'THE KEY',
  t_config: 'SETUP: A, B, C',
  t_phantom: 'PHANTOM',
  t_caption: 'WHAT THE DISPLAY SHOWS',
  t_checks: 'QUICK CHECKS',
};

export function lesson07Walk(lesson: LessonDef, intro?: { learning: string; start: string }): Walk {
  return buildWalk(lesson, MAP, { id: 'grounding.l07', tourTitles: TOUR_TITLES, labels: GE07_LABELS, intro });
}
