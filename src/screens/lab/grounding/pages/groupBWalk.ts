/**
 * Grounding & Electrical lab, page group B — one builder for the guided walks
 * of Lessons 7, 8 and 10, written the pilot's way (pages/lesson01Walk.ts):
 * built from the lesson's own data (tour, walkthrough, introduces) for the
 * walkthrough engine (src/features/lab/walkthrough). Pure, no React.
 *
 * ANCHORS. A lesson names every spot 'ge.NN.<id>'. On a Rack Unit page:
 *   • a dock control is a key, which registers itself as `key:<id>`;
 *   • the bezel strip is the rack's 'readouts';
 *   • everything else keeps its dotted name and is a <WalkAnchor> on the page.
 * Done rules come from the lesson's `target` through the engine's own
 * targetRule (adapt.ts); step ids are the lesson's stable ids, prefixed.
 *
 * TAP TARGETS (tapTargets.ts): a card or step whose words say tap / pick /
 * press / open / switch / slide lists the dock keys among its anchors, in
 * the anchors' order.
 */
import { targetRule } from '../../../../features/lab/walkthrough/adapt';
import { TAP_WORDS } from '../../../../features/lab/walkthrough/tapTargets';
import type { AnchorId, TourCard, Walk, WalkStep } from '../../../../features/lab/walkthrough/types';
import type { LessonDef } from '../labTypes';

export type WalkMap = {
  /** 'ge.07' */
  prefix: string;
  /** Dock / bezel spots of the page, by the lesson's anchor suffix. */
  rack: Readonly<Record<string, AnchorId>>;
};

export function anchorOf(map: WalkMap, a: string): AnchorId {
  const m = new RegExp(`^${map.prefix.replace('.', '\\.')}\\.(.+)$`).exec(a);
  const hit = m ? map.rack[m[1]] : undefined;
  return hit ?? (a as AnchorId);
}

const anchorsOf = (map: WalkMap, a: string | readonly string[]): AnchorId | AnchorId[] => (typeof a === 'string' ? anchorOf(map, a) : a.map((x) => anchorOf(map, x)));

/** The dock keys among a card's anchors, when its words call for a tap. */
function tapsFor(map: WalkMap, text: string, a: string | readonly string[]): AnchorId[] | undefined {
  if (!TAP_WORDS.test(text)) return undefined;
  const keys = [a].flat().map((x) => anchorOf(map, x)).filter((x) => x.startsWith('key:') || x.startsWith('lane:'));
  return keys.length ? keys : undefined;
}

export function buildWalk(
  lesson: LessonDef,
  map: WalkMap,
  opts: { id: string; tourTitles: Readonly<Record<string, string>>; labels: Readonly<Record<string, string>>; intro?: { learning: string; start: string } },
): Walk {
  const tour: TourCard[] = lesson.tour.map((t) => {
    const taps = tapsFor(map, t.says, t.anchor);
    return { id: `${map.prefix}.${t.id}`, anchor: anchorsOf(map, t.anchor), title: opts.tourTitles[t.id] ?? t.id.toUpperCase(), line: t.says, ...(taps ? { tapTargets: taps } : null) };
  });
  const steps: WalkStep[] = lesson.walkthrough.map((s) => {
    const done = s.target ? targetRule(s.target) : undefined;
    const taps = tapsFor(map, s.do, s.anchor);
    return {
      id: `${map.prefix}.${s.id}`,
      do: s.do,
      notice: s.notice,
      why: s.why,
      anchor: anchorsOf(map, s.anchor),
      ...(done ? { done } : null),
      ...(s.needsSound ? { needsSound: true as const } : null),
      ...(taps ? { tapTargets: taps } : null),
    };
  });
  return {
    id: opts.id,
    version: 1,
    title: lesson.title.toUpperCase(),
    ...(opts.intro ? { intro: opts.intro } : null),
    tour,
    steps,
    freePlay: 'You’ve tried every control. Explore freely.',
    labels: { ...opts.labels },
    introduces: lesson.introduces.map((id) => anchorOf(map, `${map.prefix}.${id}`)),
  };
}
