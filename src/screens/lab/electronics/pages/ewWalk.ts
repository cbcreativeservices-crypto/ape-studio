/**
 * Electronics Workbench lab — ONE guided-walk builder for every lesson (the
 * Grounding lab's pages/walkA.ts, for this lab's `ew.NN.<id>` names). Pure,
 * no React: the node tests import it.
 *
 * ANCHORS. A lesson names every spot `ew.NN.<id>`:
 *   • `<id>` = a dock control's id → the Rack Unit's own key (`key:<id>`), or
 *     the shared lane for a slider or a stepped selector (`lane:<id>`);
 *   • `readouts` → the bezel strip (the rack's 'readouts');
 *   • everything else keeps its dotted name and is a <WalkAnchor> on the page
 *     (the drawing's panels, `key`, `task`, `checks`, `record`, a card's id).
 * Done rules come from the lesson's `target` through the engine's own
 * targetRule (adapt.ts). Step ids are the lesson's stable ids, prefixed.
 *
 * The lesson's WORDS (tour lines, DO / NOTICE / WHY) stay in its data file;
 * the opening card, done lines, kept settings, tap targets and the ending are
 * added by kit/guideFinish.ts from pages/guides/guideNN.ts.
 */
import { targetRule } from '../../../../features/lab/walkthrough/adapt';
import type { AnchorId, TourCard, Walk, WalkStep } from '../../../../features/lab/walkthrough/types';
import type { ScreenGuide } from '../../../../features/lab/screenGuide/types';
import type { GuideFinish } from '../../kit/guideFinish';
import type { ElectronicsLessonDef } from '../labTypes';

/** How a dock control is shown: a tap key (also an action key), or the lane (a slider, a stepped selector). */
export type DockKind = 'keys' | 'steps' | 'slider' | 'action';

export type EwWalkMap = {
  /** Every dock control of the page, by id (a case page adds `job` and `log`). */
  dock: Readonly<Record<string, DockKind>>;
  /** Tour card headings, by tour id (ALL CAPS, the on-screen names). */
  titles: Readonly<Record<string, string>>;
  /** Tap targets by tour / step id, as the lesson's own `ew.NN.<id>` names, in the order its words name them. */
  taps?: Readonly<Record<string, readonly string[]>>;
};

/** One lesson's guide, beyond the words in its data file (pages/guides/guideNN.ts): where its named spots are, the
 *  finish (opening card, done lines, kept settings, tap targets, ending) and the page's "explain this screen" guide. */
export type EwGuide = { num: number; map: EwWalkMap; finish: GuideFinish; screen: ScreenGuide };

export const nn = (num: number): string => String(num).padStart(2, '0');

/** `ew.NN.<id>` → the engine's anchor for it on this page. */
export function ewAnchorFor(num: number, m: Pick<EwWalkMap, 'dock'>, a: string): AnchorId {
  const hit = new RegExp(`^ew\\.${nn(num)}\\.(.+)$`).exec(a);
  if (!hit) return a as AnchorId;
  const local = hit[1]!;
  if (local === 'readouts') return 'readouts';
  const kind = m.dock[local];
  if (kind === 'keys' || kind === 'action') return `key:${local}`;
  if (kind === 'slider' || kind === 'steps') return `lane:${local}`;
  return a as AnchorId;
}

const isControl = (a: string) => /^(key|lane):/.test(a);

/** The dotted names the PAGE must register as <WalkAnchor>s for this lesson's guide (not dock controls, not the bezel). */
export function pageAnchorsOf(lesson: ElectronicsLessonDef, m: Pick<EwWalkMap, 'dock'>): string[] {
  const all = [...lesson.tour.flatMap((t) => (typeof t.anchor === 'string' ? [t.anchor] : [...t.anchor])), ...lesson.walkthrough.flatMap((s) => (typeof s.anchor === 'string' ? [s.anchor] : [...s.anchor]))];
  return [...new Set(all.map((a) => ewAnchorFor(lesson.num, m, a)).filter((a) => /^ew\./.test(a)))];
}

export function buildEwWalk(lesson: ElectronicsLessonDef, m: EwWalkMap): Walk {
  const num = lesson.num;
  const one = (a: string) => ewAnchorFor(num, m, a);
  const many = (a: string | readonly string[]): AnchorId | AnchorId[] => (typeof a === 'string' ? one(a) : a.map(one));
  const list = (a: string | readonly string[]) => (typeof a === 'string' ? [a] : [...a]).map(one);
  const taps = (id: string) => (m.taps?.[id] ?? []).map(one);
  const tour: TourCard[] = lesson.tour.map((t) => {
    const introduces = list(t.anchor).filter(isControl);
    const tt = taps(t.id);
    return {
      id: `ew.${nn(num)}.${t.id}`,
      anchor: many(t.anchor),
      title: m.titles[t.id] ?? t.id.toUpperCase(),
      line: t.says,
      ...(introduces.length ? { introduces } : null),
      ...(tt.length ? { tapTargets: tt } : null),
    };
  });
  const steps: WalkStep[] = lesson.walkthrough.map((s) => {
    const done = s.target ? targetRule(s.target) : undefined;
    const tt = taps(s.id);
    return {
      id: `ew.${nn(num)}.${s.id}`,
      do: s.do,
      notice: s.notice,
      why: s.why,
      anchor: many(s.anchor),
      ...(done ? { done } : null),
      ...(tt.length ? { tapTargets: tt } : null),
    };
  });
  const labels: Record<string, string> = {};
  if (lesson.interaction.kind === 'simulator') for (const c of lesson.interaction.controls) labels[c.id] = c.label;
  return {
    id: `electronics.l${nn(num)}`,
    version: 1,
    title: lesson.title.toUpperCase(),
    tour,
    steps,
    freePlay: 'You’ve done every guided step. Now try anything you like on this page.',
    labels,
    introduces: lesson.introduces.map((id) => one(`ew.${nn(num)}.${id}`)),
  };
}
