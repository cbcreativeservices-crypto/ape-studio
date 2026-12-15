/**
 * Lesson 10's guided walk, built from the lesson's own data (data/lesson10.ts:
 * tour, walkthrough, introduces) by the group-B builder (groupBWalk.ts), the
 * pilot's way (lesson01Walk.ts). Pure, no React.
 *
 * ANCHORS on this page:
 *   • 'ge.10.sound' / 'ge.10.region' / 'ge.10.ab' / 'ge.10.listen' → the
 *     SOUND, REGION, A / B and LISTEN keys ('key:<id>');
 *   • the waveform, the spectrum, the key (in the stage), the written symptom
 *     and the checks (in the well) keep their dotted names and are
 *     <WalkAnchor>s.
 * The page reports `sound`, `region` (60 or 50, a number), `ab` and `listen`.
 * LISTEN plays the chosen example on a tap (Phase 5). No step needs sound:
 * the A / B step (`listen_b`) is read on the spectrum and its done rule (A,
 * then B) is set in groundingGuides.ts, so the guide works with the sound
 * off. LISTEN never gets a "Show me" setter.
 */
import type { AnchorId, Walk } from '../../../../features/lab/walkthrough/types';
import type { LessonDef } from '../labTypes';
import { anchorOf, buildWalk, type WalkMap } from './groupBWalk';

export const GE10_RACK_ANCHORS: Readonly<Record<string, AnchorId>> = {
  sound: 'key:sound',
  region: 'key:region',
  ab: 'key:ab',
  listen: 'key:listen',
};
export const GE10_PAGE_ANCHORS = ['ge.10.waveform', 'ge.10.spectrum', 'ge.10.key', 'ge.10.symptom', 'ge.10.checks'] as const;
const MAP: WalkMap = { prefix: 'ge.10', rack: GE10_RACK_ANCHORS };
export const ge10Anchor = (a: string): AnchorId => anchorOf(MAP, a);

const TOUR_TITLES: Readonly<Record<string, string>> = {
  t_display: 'WAVEFORM AND SPECTRUM',
  t_key: 'THE KEY',
  t_sound: 'SOUND AND REGION',
  t_listen: 'A / B AND LISTEN',
  t_symptom: 'THE WRITTEN SYMPTOM',
  t_checks: 'QUICK CHECKS',
};

export function lesson10Walk(lesson: LessonDef, intro?: { learning: string; start: string }): Walk {
  const labels: Record<string, string> = {};
  if (lesson.interaction.kind === 'simulator') for (const c of lesson.interaction.controls) labels[c.id] = c.label;
  return buildWalk(lesson, MAP, { id: 'grounding.l10', tourTitles: TOUR_TITLES, labels, intro });
}
