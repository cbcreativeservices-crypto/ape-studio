/**
 * Electronics Workbench lab, Lesson 8 (potentiometers and loading): the bench. It only DRAWS the panels that
 * lesson08Model.ts builds; every number, word and decision is the model's (test/electronicsBenchC1Pass2 holds this
 * file, lesson09.tsx and lesson10.tsx to no `Math.`, no engine import and no number formatting).
 *
 * Panels, top to bottom (the model's `scene.panels`):
 *   WITH POT  the schematic (`ew.08.drawing`: source, RS, the potentiometer upright with its wiper on the right, RL,
 *             OUT, REF; a lost wiper contact is the wiper's lead drawn broken), then the taper graph (LINEAR solid,
 *             LOG dashed, the marker at WIPER, the DIRTY WIPER spots as shaded bands);
 *   DIRECT    the schematic only (the source straight into the load).
 * `panelsOf` is the one mapping from the group's panel plans to the art kits; Lessons 9 and 10 use it too.
 */
import { GraphPanel } from '../art/panels/GraphPanel';
import { ScopePanel } from '../art/panels/ScopePanel';
import { panelSwatch } from '../art/panels/swatches';
import { SchematicPanel } from '../art/schematic/SchematicPanel';
import { keySwatch } from '../art/schematic/symbols';
import type { BenchPanel, KeyCell, LessonBench } from '../bench/benchTypes';
import { LESSON_08 } from '../data/lesson08';
import { ewAnchor } from '../pages/lessonParts';
import { CONTROLS_08, START_08, model08, type PanelPlan } from './lesson08Model';

/** The art kit for each of the model's panel plans, at the size the stage gives it. */
export function panelsOf(num: number, plans: readonly PanelPlan[]): BenchPanel[] {
  return plans.map((p) => ({
    id: p.id,
    flex: p.flex,
    minH: p.minH,
    ...(p.anchor ? { anchor: ewAnchor(num, p.anchor) } : null),
    render: (w: number, h: number, ts: number) =>
      p.art === 'schematic' ? (
        <SchematicPanel w={w} h={h} ts={ts} sheet={p.sheet} />
      ) : p.art === 'graph' ? (
        <GraphPanel w={w} h={h} ts={ts} x={p.graph.x} y={p.graph.y} curves={p.graph.curves} marker={p.graph.marker} bands={p.graph.bands} title={p.graph.title} />
      ) : (
        <ScopePanel w={w} h={h} ts={ts} traces={p.scope.traces} timePerDiv={p.scope.timePerDiv} caption={p.scope.caption} note={p.scope.note} />
      ),
  }));
}

/** One per line of LESSON_08.figure.key, in order (the same marks the drawing uses). */
const KEY_CELLS_08: readonly KeyCell[] = [
  keySwatch('source_ac'),
  keySwatch('resistor'),
  keySwatch('pot'),
  keySwatch('resistor'),
  keySwatch('terminal'),
  keySwatch('reference'),
  panelSwatch('curve_a'),
  panelSwatch('curve_b', { dashed: true }),
  keySwatch('broken_wire'),
  panelSwatch('band'),
];

export const BENCH_08: LessonBench = {
  lesson: LESSON_08,
  start: START_08,
  controls: CONTROLS_08,
  initialParam: 'wiper',
  keyCells: KEY_CELLS_08,
  view: (v) => {
    const m = model08(v);
    return { states: m.states, bezel: m.bezel, summary: m.summary, keyHere: m.keyHere, panels: panelsOf(LESSON_08.num, m.scene.panels) };
  },
};
