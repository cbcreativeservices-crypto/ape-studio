/**
 * Electronics Workbench lab, Lesson 14 (op-amps): the bench. It only DRAWS the scene that lesson14Model.ts builds;
 * every number, word and decision is the model's (test/electronicsBenchD1Pass2 holds this file to no `Math.`, no
 * engine import and no number formatting).
 *
 * One drawing panel, `ew.14.drawing` (lesson14Layout.ts shares the height out): the schematic (the op-amp, its rails,
 * RF, R1, IN, OUT, REF; in SINGLE SUPPLY C, RB and MID 2.5 V instead of REF; the feedback wire broken with FEEDBACK
 * OPEN) over
 *   the scope   CH1 IN yellow 'a', CH2 ASKS dashed cyan 'b' (the output the gain asks for), CH3 OUT violet 'c'; or,
 *   when the bench refuses SINGLE SUPPLY with INPUT 3 V, the graph of where the input would swing: INPUT 500 mV solid
 *               and INPUT 3 V dashed (yellow 'a'), the RAILS at 0 V and 5 V (cyan 'b').
 * The KEY's marks are the kits' own swatches, the same marks the drawing uses.
 */
import { View } from 'react-native';
import { GraphPanel } from '../art/panels/GraphPanel';
import { ScopePanel } from '../art/panels/ScopePanel';
import { panelSwatch } from '../art/panels/swatches';
import { SchematicPanel } from '../art/schematic/SchematicPanel';
import { keySwatch } from '../art/schematic/symbols';
import type { BenchPanel, KeyCell, LessonBench } from '../bench/benchTypes';
import { LESSON_14 } from '../data/lesson14';
import { ewAnchor } from '../pages/lessonParts';
import { drawingHeights14, drawingMins14 } from './lesson14Layout';
import { CONTROLS_14, START_14, model14, type Scene14 } from './lesson14Model';

/** One per line of LESSON_14.figure.key, in order. */
const KEY_CELLS_14: readonly KeyCell[] = [
  keySwatch('opamp'),
  keySwatch('opamp'),
  keySwatch('terminal'),
  keySwatch('resistor'),
  keySwatch('resistor'),
  keySwatch('reference'),
  keySwatch('terminal'),
  keySwatch('capacitor'),
  keySwatch('wire_live'),
  panelSwatch('trace_a'),
  panelSwatch('trace_b', { dashed: true }),
  panelSwatch('trace_c'),
  panelSwatch('zero_marker'),
  panelSwatch('curve_a', { dashed: true }),
];

function drawingPanel(s: Scene14): BenchPanel {
  const refused = s.refusalGraph !== null;
  const d = drawingMins14(refused);
  return {
    id: 'drawing',
    minH: d.minH,
    anchor: ewAnchor(LESSON_14.num, 'drawing'),
    render: (w, h, ts) => {
      const hs = drawingHeights14(refused, h, ts);
      const g = s.refusalGraph;
      const sc = s.scopePanel;
      return (
        <View style={{ width: w, height: h }}>
          <SchematicPanel w={w} h={hs.sheet} ts={ts} sheet={s.sheet} />
          {g ? <GraphPanel w={w} h={hs.lower} ts={ts} x={g.x} y={g.y} curves={g.curves} title={g.title} /> : null}
          {sc ? <ScopePanel w={w} h={hs.lower} ts={ts} traces={sc.traces} timePerDiv={sc.timePerDiv} caption={sc.caption} /> : null}
        </View>
      );
    },
  };
}

export const BENCH_14: LessonBench = {
  lesson: LESSON_14,
  start: START_14,
  controls: CONTROLS_14,
  keyCells: KEY_CELLS_14,
  view: (v) => {
    const m = model14(v);
    return { states: m.states, ...(m.refused ? { refused: true } : null), bezel: m.bezel, summary: m.summary, keyHere: m.keyHere, panels: [drawingPanel(m.scene)] };
  },
};
