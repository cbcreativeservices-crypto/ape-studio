/**
 * Electronics Workbench lab, Lesson 13 (transistors): the bench. It only DRAWS the scene that lesson13Model.ts
 * builds; every number, word and decision is the model's (test/electronicsBenchD1Pass2 holds this file to no `Math.`,
 * no engine import and no number formatting).
 *
 * One drawing panel, `ew.13.drawing` (lesson13Layout.ts shares the height out):
 *   VIEW AMPLIFIER  the schematic (+5 V, RC, the NPN with B, C and E, BASE DRIVE, REF; the collector voltage on the
 *                   collector wire, the collector current's arrow while it flows) over the graph of the collector voltage
 *                   over time (VC solid yellow 'a'; V RC solid cyan 'b'; the 5 V top and the 200 mV floor dashed violet 'c');
 *   VIEW SWITCH     the schematic (+5 V, R, the LED lit or dark, the MOSFET with G, D and S, the GATE voltage, REF).
 * The KEY's marks are the kits' own swatches, the same marks the drawing uses.
 */
import { View } from 'react-native';
import { GraphPanel } from '../art/panels/GraphPanel';
import { panelSwatch } from '../art/panels/swatches';
import { SchematicPanel } from '../art/schematic/SchematicPanel';
import { keySwatch } from '../art/schematic/symbols';
import type { BenchPanel, KeyCell, LessonBench } from '../bench/benchTypes';
import { LESSON_13 } from '../data/lesson13';
import { ewAnchor } from '../pages/lessonParts';
import { drawingHeights13, drawingMins13 } from './lesson13Layout';
import { CONTROLS_13, START_13, model13, type Scene13 } from './lesson13Model';

/** One per line of LESSON_13.figure.key, in order. */
const KEY_CELLS_13: readonly KeyCell[] = [
  keySwatch('npn'),
  keySwatch('npn'),
  keySwatch('terminal'),
  keySwatch('mosfet_n'),
  keySwatch('resistor'),
  keySwatch('terminal'),
  keySwatch('reference'),
  keySwatch('led'),
  keySwatch('resistor'),
  keySwatch('current_arrow'),
  keySwatch('wire_live'),
  panelSwatch('curve_a'),
  panelSwatch('curve_b'),
  panelSwatch('curve_c', { dashed: true }),
];

function drawingPanel(s: Scene13): BenchPanel {
  const d = drawingMins13(s.view);
  return {
    id: 'drawing',
    minH: d.minH,
    anchor: ewAnchor(LESSON_13.num, 'drawing'),
    render: (w, h, ts) => {
      const hs = drawingHeights13(s.view, h, ts);
      return (
        <View style={{ width: w, height: h }}>
          <SchematicPanel w={w} h={hs.sheet} ts={ts} sheet={s.sheet} />
          {s.view === 'amplifier' ? <GraphPanel w={w} h={hs.graph} ts={ts} x={s.graph.x} y={s.graph.y} curves={s.graph.curves} /> : null}
        </View>
      );
    },
  };
}

export const BENCH_13: LessonBench = {
  lesson: LESSON_13,
  start: START_13,
  controls: CONTROLS_13,
  keyCells: KEY_CELLS_13,
  view: (v) => {
    const m = model13(v);
    return { states: m.states, ...(m.refused ? { refused: true } : null), bezel: m.bezel, summary: m.summary, keyHere: m.keyHere, panels: [drawingPanel(m.scene)] };
  },
};
