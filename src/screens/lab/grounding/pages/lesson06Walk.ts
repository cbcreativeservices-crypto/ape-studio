/**
 * Lesson 6's guided walk, built from the lesson's own data (data/lesson06.ts)
 * by the group's builder (walkA.ts). Pure, no React.
 *
 * ANCHORS on this page: NOISE and MISMATCH are faders ('lane:noise',
 * 'lane:mismatch'); SOURCE and the CABLE PICKER are Rack Unit keys
 * ('key:source', 'key:job'); the traces, the output and the key are
 * <WalkAnchor>s in the stage; the picker's answer and the checks are in the
 * well. The CABLE PICKER step is a choice with an answer: a page-reported
 * state rule with no setter, so it never offers "Show me" (lesson06
 * showMe: false).
 */
import type { AnchorId, Walk } from '../../../../features/lab/walkthrough/types';
import type { LessonDef } from '../labTypes';
import { anchorFor, buildWalk, type WalkMap } from './walkA';

export const GE06_RACK_ANCHORS: Readonly<Record<string, AnchorId>> = {
  noise: 'lane:noise',
  mismatch: 'lane:mismatch',
  source: 'key:source',
  job: 'key:job',
  readouts: 'readouts',
};
export const GE06_PAGE_ANCHORS = ['ge.06.traces', 'ge.06.output', 'ge.06.key', 'ge.06.answer', 'ge.06.checks'] as const;

export const GE06_MAP: WalkMap = {
  nn: '06',
  rack: GE06_RACK_ANCHORS,
  page: GE06_PAGE_ANCHORS,
  titles: {
    t_traces: 'THE INPUT TRACES',
    t_output: 'THE OUTPUT',
    t_key: 'THE KEY',
    t_controls: 'NOISE, MISMATCH, SOURCE',
    t_picker: 'THE CABLE PICKER',
    t_checks: 'QUICK CHECKS',
  },
  taps: {
    t_controls: ['ge.06.noise', 'ge.06.mismatch', 'ge.06.source'],
    source_impedance_balanced: ['ge.06.source'],
    pick_guitar_cable: ['ge.06.job'],
  },
};

export const ge06Anchor = (a: string): AnchorId => anchorFor(GE06_MAP, a);

export function lesson06Walk(lesson: LessonDef, intro?: { learning: string; start: string }): Walk {
  return buildWalk(lesson, GE06_MAP, intro);
}
