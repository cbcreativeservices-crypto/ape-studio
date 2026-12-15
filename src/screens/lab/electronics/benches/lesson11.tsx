/**
 * Electronics Workbench lab, Lesson 11 (passive filters): the bench. It only DRAWS the scene that
 * lesson11Model.ts builds; every number, word and decision is the model's (test/electronicsBenchC2Pass2 holds this
 * file to no `Math.`, no engine import and no number formatting).
 *
 * One drawing panel, `ew.11.drawing`, two canvases top to bottom (lesson11Layout.ts shares the height out):
 *   VIEW CIRCUIT  the schematic (source, R, C, RL when in, OUT, REF) over the level graph;
 *   VIEW WAVES    the scope (CH1 IN, CH2 OUT at FREQ, the engine's own samples; the graph's title words as its
 *                 note) over the level graph.
 * The upper canvas gets its least height plus a little, the graph the rest (lesson11Layout.ts).
 * The KEY's marks are the kits' own swatches, the same marks the drawing uses (graph inks: LEVEL and its dashed
 * cutoff line violet 'c'; scope inks: CH1 yellow 'a', CH2 cyan 'b').
 */
import { View } from 'react-native';
import { GraphPanel } from '../art/panels/GraphPanel';
import { ScopePanel } from '../art/panels/ScopePanel';
import { panelSwatch } from '../art/panels/swatches';
import { SchematicPanel } from '../art/schematic/SchematicPanel';
import { keySwatch } from '../art/schematic/symbols';
import type { BenchPanel, KeyCell, LessonBench } from '../bench/benchTypes';
import { LESSON_11 } from '../data/lesson11';
import { ewAnchor } from '../pages/lessonParts';
import { drawingHeights11, drawingMins11 } from './lesson11Layout';
import { CONTROLS_11, START_11, model11, settle11, type Scene11 } from './lesson11Model';

/** One per line of LESSON_11.figure.key, in order. */
const KEY_CELLS_11: readonly KeyCell[] = [
  keySwatch('source_ac'),
  keySwatch('resistor'),
  keySwatch('capacitor'),
  keySwatch('terminal'),
  keySwatch('resistor'),
  keySwatch('reference'),
  panelSwatch('curve_c'),
  panelSwatch('marker_dot'),
  panelSwatch('curve_c', { dashed: true }),
  panelSwatch('trace_a'),
  panelSwatch('trace_b'),
  panelSwatch('zero_marker'),
];

function drawingPanel(s: Scene11): BenchPanel {
  const d = drawingMins11(s.view);
  const g = s.graph.panel;
  return {
    id: 'drawing',
    minH: d.minH,
    anchor: ewAnchor(LESSON_11.num, 'drawing'),
    render: (w, h, ts) => {
      const hs = drawingHeights11(s.view, h, ts);
      return (
        <View style={{ width: w, height: h }}>
          {d.upper === 'scope' ? (
            <ScopePanel w={w} h={hs.upper} ts={ts} traces={s.traces.panel.traces} timePerDiv={s.traces.panel.timePerDiv} caption={s.traces.panel.caption} note={s.traces.panel.note} />
          ) : (
            <SchematicPanel w={w} h={hs.upper} ts={ts} sheet={s.circuit.sheet} />
          )}
          <GraphPanel w={w} h={hs.graph} ts={ts} x={g.x} y={g.y} curves={g.curves} marker={g.marker} title={g.title} />
        </View>
      );
    },
  };
}

export const BENCH_11: LessonBench = {
  lesson: LESSON_11,
  start: START_11,
  controls: CONTROLS_11,
  initialParam: 'freq',
  settle: settle11,
  keyCells: KEY_CELLS_11,
  view: (v) => {
    const m = model11(v);
    return { states: m.states, bezel: m.bezel, summary: m.summary, keyHere: m.keyHere, panels: [drawingPanel(m.scene)] };
  },
};
