/**
 * Page group A (Lessons 3, 4, 6) — one guided-walk builder, the pilot's
 * (pages/lesson01Walk.ts) generalized to a lesson number. Pure, no React.
 *
 * ANCHORS. A lesson names every spot 'ge.NN.<id>'. On a Rack Unit page:
 *   • a dock control is a Rack Unit key, `key:<id>` (or the shared lane,
 *     `lane:<id>`, for a fader); the page lists them in `rack`;
 *   • the bezel strip is the rack's 'readouts';
 *   • everything else keeps its dotted name and is a <WalkAnchor> on the page
 *     (`page`).
 * Done rules come from the lesson's `target` through the engine's own
 * targetRule (adapt.ts). Step ids are the lesson's stable ids, prefixed.
 *
 * ADDITIVE over the pilot (the engine's own fields, types.ts): each Tour card
 * names the controls it introduces (touch lights, touch.ts), and a card or
 * step whose words say tap / pick / switch / open lists those controls as its
 * tapTargets (tapTargets.ts), in the order its words name them.
 */
import { targetRule } from '../../../../features/lab/walkthrough/adapt';
import { TAP_WORDS } from '../../../../features/lab/walkthrough/tapTargets';
import type { AnchorId, TourCard, Walk, WalkStep } from '../../../../features/lab/walkthrough/types';
import type { LessonDef } from '../labTypes';

export type WalkMap = {
  /** Lesson number, two digits ('03'). */
  nn: string;
  /** Dock / bezel spots, by the lesson's anchor suffix. */
  rack: Readonly<Record<string, AnchorId>>;
  /** The spots the page wraps in <WalkAnchor> (dotted names, unchanged). */
  page: readonly string[];
  /** Tour card headings, by tour id. */
  titles: Readonly<Record<string, string>>;
  /** Tap targets by tour / step id, in the order its words name them. */
  taps?: Readonly<Record<string, readonly string[]>>;
};

export function anchorFor(m: WalkMap, a: string): AnchorId {
  const re = new RegExp(`^ge\\.${m.nn}\\.(.+)$`);
  const hit = re.exec(a);
  const r = hit ? m.rack[hit[1]] : undefined;
  return r ?? (a as AnchorId);
}

const isControl = (a: string) => /^(key|lane):/.test(a);

export function buildWalk(lesson: LessonDef, m: WalkMap, intro?: { learning: string; start: string }): Walk {
  const one = (a: string) => anchorFor(m, a);
  const many = (a: string | readonly string[]): AnchorId | AnchorId[] => (typeof a === 'string' ? one(a) : a.map(one));
  const list = (a: string | readonly string[]) => (typeof a === 'string' ? [a] : [...a]).map(one);
  const taps = (id: string) => (m.taps?.[id] ?? []).map(one);
  const tour: TourCard[] = lesson.tour.map((t) => {
    const introduces = list(t.anchor).filter(isControl);
    const tt = taps(t.id);
    return {
      id: `ge.${m.nn}.${t.id}`,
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
      id: `ge.${m.nn}.${s.id}`,
      do: s.do,
      notice: s.notice,
      why: s.why,
      anchor: many(s.anchor),
      ...(done ? { done } : null),
      ...(s.needsSound ? { needsSound: true as const } : null),
      ...(tt.length ? { tapTargets: tt } : null),
    };
  });
  const labels: Record<string, string> = {};
  if (lesson.interaction.kind === 'simulator') for (const c of lesson.interaction.controls) labels[c.id] = c.label;
  return {
    id: `grounding.l${m.nn}`,
    version: 1,
    title: lesson.title.toUpperCase(),
    ...(intro ? { intro } : null),
    tour,
    steps,
    freePlay: 'You’ve tried every control. Explore freely.',
    labels,
    introduces: lesson.introduces.map((id) => one(`ge.${m.nn}.${id}`)),
  };
}

/** Does this text tell the student to tap / pick / switch / open something
 *  (so it must list tap targets)? */
export const needsTapTargets = (text: string): boolean => TAP_WORDS.test(text);
