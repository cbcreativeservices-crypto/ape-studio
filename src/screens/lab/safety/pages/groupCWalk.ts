/**
 * Pro Audio Safety Lab, page group C (Lessons 2 and 7) — the guided walks,
 * built from each lesson's own data (tour, walkthrough, introduces) by the
 * Grounding lab's builder rules (grounding/pages/walkA.ts), with the safety
 * lab's anchor prefix 'sa.NN.<id>'. Pure, no React.
 *
 * ANCHORS. On a Rack Unit page:
 *   • a dock control is a Rack Unit key `key:<id>` (a fader: the shared lane
 *     `lane:<id>`), listed in `rack`;
 *   • the bezel strip is the rack's 'readouts';
 *   • everything else keeps its dotted name and is a <WalkAnchor> on the page
 *     (`page`).
 * Done rules come from the lesson's `target` through the engine's targetRule;
 * "Show me" exists only for a control with a setter, and the RESPONSE pick
 * (a hold decision, showMe: false) never gets one.
 */
import { targetRule } from '../../../../features/lab/walkthrough/adapt';
import type { AnchorId, TourCard, Walk, WalkStep } from '../../../../features/lab/walkthrough/types';
import type { SafetyLessonDef } from '../labTypes';

export type WalkMapC = {
  /** Lesson number, two digits ('02'). */
  nn: string;
  rack: Readonly<Record<string, AnchorId>>;
  page: readonly string[];
  titles: Readonly<Record<string, string>>;
  /** Tap targets by tour / step id, in the order its words name them. */
  taps?: Readonly<Record<string, readonly string[]>>;
};

export function anchorForC(m: WalkMapC, a: string): AnchorId {
  const hit = new RegExp(`^sa\\.${m.nn}\\.(.+)$`).exec(a);
  const r = hit ? m.rack[hit[1]] : undefined;
  return r ?? (a as AnchorId);
}

const isControl = (a: string) => /^(key|lane):/.test(a);

export function buildWalkC(lesson: SafetyLessonDef, m: WalkMapC, intro?: { learning: string; start: string }): Walk {
  const one = (a: string) => anchorForC(m, a);
  const many = (a: string | readonly string[]): AnchorId | AnchorId[] => (typeof a === 'string' ? one(a) : a.map(one));
  const list = (a: string | readonly string[]) => (typeof a === 'string' ? [a] : [...a]).map(one);
  const taps = (id: string) => (m.taps?.[id] ?? []).map(one);
  const tour: TourCard[] = lesson.tour.map((t) => {
    const introduces = list(t.anchor).filter(isControl);
    const tt = taps(t.id);
    return {
      id: `sa.${m.nn}.${t.id}`,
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
      id: `sa.${m.nn}.${s.id}`,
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
    id: `safety.l${m.nn}`,
    version: 1,
    title: lesson.title.toUpperCase(),
    ...(intro ? { intro } : null),
    tour,
    steps,
    freePlay: 'You’ve tried every control. Explore freely.',
    labels,
    introduces: lesson.introduces.map((id) => one(`sa.${m.nn}.${id}`)),
  };
}

// ── Lesson 2 · Daily Sound Exposure Planner ────────────────────────────────

export const SA02_RACK_ANCHORS: Readonly<Record<string, AnchorId>> = {
  segments: 'key:segments',
  level: 'lane:level',
  duration: 'lane:duration',
  distance: 'key:distance',
  break: 'key:break',
  measured: 'key:measured',
  readouts: 'readouts',
};
export const SA02_PAGE_ANCHORS = ['sa.02.timeline', 'sa.02.key', 'sa.02.meter', 'sa.02.banner', 'sa.02.checks'] as const;

export const SA02_MAP: WalkMapC = {
  nn: '02',
  rack: SA02_RACK_ANCHORS,
  page: SA02_PAGE_ANCHORS,
  titles: {
    t_timeline: 'THE TIMELINE',
    t_key: 'THE KEY',
    t_controls: 'SEGMENTS, LEVEL, DURATION',
    t_meter: 'THE DOSE METER',
    t_options: 'DISTANCE, QUIET BREAK, MEASURED',
    t_checks: 'QUICK CHECKS',
  },
  taps: {
    // t_options pulses nothing (S2-010): its card asks for no tap, and a student who tapped a pulsing key met
    // step 1 with a repair line before the first instruction.
    build_example_day: ['sa.02.segments'],
    add_break: ['sa.02.break'],
    mark_unmeasured: ['sa.02.measured'],
  },
};

export const sa02Anchor = (a: string): AnchorId => anchorForC(SA02_MAP, a);
export const lesson02Walk = (lesson: SafetyLessonDef, intro?: { learning: string; start: string }): Walk => buildWalkC(lesson, SA02_MAP, intro);

// ── Lesson 7 · Static stability model ───────────────────────────────────────

export const SA07_RACK_ANCHORS: Readonly<Record<string, AnchorId>> = {
  half_width: 'lane:half_width',
  offset: 'lane:offset',
  condition: 'key:condition',
  scene: 'key:scene',
  response: 'key:response',
  readout: 'readouts',
};
export const SA07_PAGE_ANCHORS = ['sa.07.model', 'sa.07.banner', 'sa.07.key', 'sa.07.hold', 'sa.07.checks'] as const;

export const SA07_MAP: WalkMapC = {
  nn: '07',
  rack: SA07_RACK_ANCHORS,
  page: SA07_PAGE_ANCHORS,
  titles: {
    t_model: 'THE MODEL',
    t_key: 'THE KEY',
    t_sliders: 'HALF-WIDTH AND OFFSET',
    t_condition: 'CONDITION AND HOLD',
    t_scenes: 'SCENE AND RESPONSE',
    t_checks: 'QUICK CHECKS',
  },
  taps: {
    add_unknown_rating: ['sa.07.offset', 'sa.07.condition'],
    respond_public: ['sa.07.scene', 'sa.07.response'],
  },
};

export const sa07Anchor = (a: string): AnchorId => anchorForC(SA07_MAP, a);
export const lesson07Walk = (lesson: SafetyLessonDef, intro?: { learning: string; start: string }): Walk => buildWalkC(lesson, SA07_MAP, intro);
