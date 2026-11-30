/**
 * Lesson 1's guided walk, built from the lesson's own data (data/lesson01.ts:
 * tour, walkthrough, introduces) for the walkthrough engine
 * (src/features/lab/walkthrough). Pure, no React.
 *
 * ANCHORS. The lesson names every spot 'ge.01.<id>'. On this page:
 *   • the dock's controls are Rack Unit keys, which register themselves as
 *     `key:<id>` (and the shared lane as `lane:<id>` while it drives that
 *     fader), so 'ge.01.volts' → 'lane:volts', 'ge.01.switch' → 'key:switch';
 *   • the bezel strip is the rack's 'readouts';
 *   • everything else keeps its dotted name and is a <WalkAnchor> on the page
 *     (circuit, key, traces in the stage; checks in the well).
 * Done rules come from the lesson's `target` through the engine's own
 * targetRule (adapt.ts); step ids are the lesson's stable ids, prefixed.
 */
import { targetRule } from '../../../../features/lab/walkthrough/adapt';
import type { AnchorId, TourCard, Walk, WalkStep } from '../../../../features/lab/walkthrough/types';
import type { LessonDef } from '../labTypes';

/** Dock / bezel spots of this page, by the lesson's anchor suffix. */
export const GE01_RACK_ANCHORS: Readonly<Record<string, AnchorId>> = {
  volts: 'lane:volts',
  resistance: 'lane:resistance',
  switch: 'key:switch',
  view: 'key:view',
  short: 'key:short',
  readouts: 'readouts',
};

/** The spots this page wraps in <WalkAnchor> (dotted names, unchanged). */
export const GE01_PAGE_ANCHORS = ['ge.01.circuit', 'ge.01.key', 'ge.01.traces', 'ge.01.checks'] as const;

export function ge01Anchor(a: string): AnchorId {
  const m = /^ge\.01\.(.+)$/.exec(a);
  const hit = m ? GE01_RACK_ANCHORS[m[1]] : undefined;
  return hit ?? (a as AnchorId);
}
const anchors = (a: string | readonly string[]): AnchorId | AnchorId[] => (typeof a === 'string' ? ge01Anchor(a) : a.map(ge01Anchor));

const TOUR_TITLES: Readonly<Record<string, string>> = {
  t_circuit: 'THE CIRCUIT',
  t_key: 'THE KEY',
  t_faders: 'VOLTS AND RESISTANCE',
  t_keys: 'SWITCH, VIEW, SHORT (DEMO)',
  t_readouts: 'THE READOUTS',
  t_checks: 'QUICK CHECKS',
};

export function lesson01Walk(lesson: LessonDef, intro?: { learning: string; start: string }): Walk {
  const tour: TourCard[] = lesson.tour.map((t) => ({ id: `ge.01.${t.id}`, anchor: anchors(t.anchor), title: TOUR_TITLES[t.id] ?? t.id.toUpperCase(), line: t.says }));
  const steps: WalkStep[] = lesson.walkthrough.map((s) => {
    const done = s.target ? targetRule(s.target) : undefined;
    return { id: `ge.01.${s.id}`, do: s.do, notice: s.notice, why: s.why, anchor: anchors(s.anchor), ...(done ? { done } : null), ...(s.needsSound ? { needsSound: true as const } : null) };
  });
  const labels: Record<string, string> = {};
  if (lesson.interaction.kind === 'simulator') for (const c of lesson.interaction.controls) labels[c.id] = c.label;
  return {
    id: 'grounding.l01',
    version: 1,
    title: lesson.title.toUpperCase(),
    ...(intro ? { intro } : null),
    tour,
    steps,
    freePlay: 'You’ve tried every control. Explore freely.',
    labels,
    introduces: lesson.introduces.map((id) => ge01Anchor(`ge.01.${id}`)),
  };
}
