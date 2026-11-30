/**
 * Lesson 4's guided walk, built from the lesson's own data (data/lesson04.ts)
 * by the group's builder (walkA.ts). Pure, no React.
 *
 * ANCHORS on this page: CASE is a Rack Unit key ('key:case'); the paths, the
 * key, the signal panel and the alert spot (over the chassis, where the
 * STOP WORK plate appears) are <WalkAnchor>s in the stage; the checks one in
 * the well. Every step's rule is a page-reported CASE (a state rule), so no
 * step offers "Show me" — and the PE MISSING step is a stop-work view the
 * learner always reaches by their own tap (lesson04 showMe: false).
 */
import type { AnchorId, Walk } from '../../../../features/lab/walkthrough/types';
import type { LessonDef } from '../labTypes';
import { anchorFor, buildWalk, type WalkMap } from './walkA';

export const GE04_RACK_ANCHORS: Readonly<Record<string, AnchorId>> = {
  case: 'key:case',
  readouts: 'readouts',
};
export const GE04_PAGE_ANCHORS = ['ge.04.paths', 'ge.04.key', 'ge.04.shield_panel', 'ge.04.alert', 'ge.04.checks'] as const;

export const GE04_MAP: WalkMap = {
  nn: '04',
  rack: GE04_RACK_ANCHORS,
  page: GE04_PAGE_ANCHORS,
  titles: {
    t_paths: 'THE PATHS',
    t_key: 'THE KEY',
    t_case: 'CASE',
    t_shield_panel: 'THE SIGNAL PANEL',
    t_alert: 'STOP WORK',
    t_checks: 'QUICK CHECKS',
  },
  taps: {
    t_case: ['ge.04.case'],
    case_normal: ['ge.04.case'],
    case_fault_pe: ['ge.04.case'],
    case_pe_missing: ['ge.04.case'],
    case_class2: ['ge.04.case'],
  },
};

export const ge04Anchor = (a: string): AnchorId => anchorFor(GE04_MAP, a);

export function lesson04Walk(lesson: LessonDef, intro?: { learning: string; start: string }): Walk {
  return buildWalk(lesson, GE04_MAP, intro);
}
