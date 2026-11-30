/**
 * Lesson 3's guided walk, built from the lesson's own data (data/lesson03.ts)
 * by the group's builder (walkA.ts). Pure, no React.
 *
 * ANCHORS on this page: EQUIPMENT, CIRCUIT, B STRIP and UPSTREAM are Rack
 * Unit keys ('key:cards', 'key:circuit', 'key:strip_b', 'key:upstream'); the
 * drawing, its key and the two meters are <WalkAnchor>s in the stage; the
 * checks one in the well. The card steps are page-reported states (the
 * engine's lesson03StateId), so they never offer "Show me": placing loads is
 * the learner's own work. B STRIP has a setter; UPSTREAM does not — UNKNOWN
 * is the "stop and ask" view, always the learner's own tap.
 */
import type { AnchorId, Walk } from '../../../../features/lab/walkthrough/types';
import type { LessonDef } from '../labTypes';
import { anchorFor, buildWalk, type WalkMap } from './walkA';

export const GE03_RACK_ANCHORS: Readonly<Record<string, AnchorId>> = {
  cards: 'key:cards',
  circuit: 'key:circuit',
  strip_b: 'key:strip_b',
  upstream: 'key:upstream',
  readouts: 'readouts',
};
export const GE03_PAGE_ANCHORS = ['ge.03.drawing', 'ge.03.key', 'ge.03.meter', 'ge.03.checks'] as const;

export const GE03_MAP: WalkMap = {
  nn: '03',
  rack: GE03_RACK_ANCHORS,
  page: GE03_PAGE_ANCHORS,
  titles: {
    t_drawing: 'TWO CIRCUITS',
    t_key: 'THE KEY',
    t_cards: 'EQUIPMENT AND CIRCUIT',
    t_settings: 'B STRIP AND UPSTREAM',
    t_meter: 'THE METERS',
    t_checks: 'QUICK CHECKS',
  },
  taps: {
    t_cards: ['ge.03.cards', 'ge.03.circuit'],
    set_strip_15: ['ge.03.strip_b'],
  },
};

export const ge03Anchor = (a: string): AnchorId => anchorFor(GE03_MAP, a);

export function lesson03Walk(lesson: LessonDef, intro?: { learning: string; start: string }): Walk {
  return buildWalk(lesson, GE03_MAP, intro);
}
