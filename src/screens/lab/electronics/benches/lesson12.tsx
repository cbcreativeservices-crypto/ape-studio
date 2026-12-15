/**
 * Electronics Workbench lab, Lesson 12 (diodes, LEDs and rectifiers): the bench. It only DRAWS the scene that
 * lesson12Model.ts builds; every number, word and decision is the model's (test/electronicsBenchC2Pass2 holds this
 * file to no `Math.`, no engine import and no number formatting).
 *
 * One drawing panel, `ew.12.drawing` (lesson12Layout.ts shares the height out):
 *   VIEW LED        the LED circuit's schematic (5 V supply, R, the LED lit or dark, REF; current arrows and the
 *                   anode's voltage while current flows; NONE REFUSED beside R when RESISTOR NONE is picked);
 *   VIEW RECTIFIER  the rectifier's schematic (one diode or the bridge, the 100 µF capacitor when IN, the 1 kΩ load,
 *                   the + / − output rings, REF) over the scope (CH1 SOURCE yellow 'a', CH2 OUT cyan 'b': the
 *                   engine's own samples).
 * The KEY's marks are the kits' own swatches, the same marks the drawing uses.
 */
import { View } from 'react-native';
import { ScopePanel } from '../art/panels/ScopePanel';
import { panelSwatch } from '../art/panels/swatches';
import { SchematicPanel } from '../art/schematic/SchematicPanel';
import { keySwatch } from '../art/schematic/symbols';
import type { BenchPanel, KeyCell, LessonBench } from '../bench/benchTypes';
import { LESSON_12 } from '../data/lesson12';
import { ewAnchor } from '../pages/lessonParts';
import { drawingHeights12, drawingMins12 } from './lesson12Layout';
import { CONTROLS_12, START_12, model12, type Scene12 } from './lesson12Model';

/** One per line of LESSON_12.figure.key, in order. */
const KEY_CELLS_12: readonly KeyCell[] = [
  keySwatch('diode'),
  keySwatch('led'),
  keySwatch('resistor'),
  keySwatch('source_dc'),
  keySwatch('source_ac'),
  keySwatch('diode'),
  keySwatch('capacitor_polar'),
  keySwatch('terminal'),
  keySwatch('reference'),
  keySwatch('current_arrow'),
  panelSwatch('trace_a'),
  panelSwatch('trace_b'),
  panelSwatch('zero_marker'),
];

function drawingPanel(s: Scene12): BenchPanel {
  const d = drawingMins12(s.view);
  const sc = s.rectifier.scope;
  return {
    id: 'drawing',
    minH: d.minH,
    anchor: ewAnchor(LESSON_12.num, 'drawing'),
    render: (w, h, ts) => {
      const hs = drawingHeights12(s.view, h, ts);
      return (
        <View style={{ width: w, height: h }}>
          <SchematicPanel w={w} h={hs.sheet} ts={ts} sheet={s.sheet} />
          {d.scope ? <ScopePanel w={w} h={hs.scope} ts={ts} traces={sc.traces} timePerDiv={sc.timePerDiv} caption={sc.caption} /> : null}
        </View>
      );
    },
  };
}

export const BENCH_12: LessonBench = {
  lesson: LESSON_12,
  start: START_12,
  controls: CONTROLS_12,
  keyCells: KEY_CELLS_12,
  view: (v) => {
    const m = model12(v);
    return { states: m.states, ...(m.refused ? { refused: true } : null), bezel: m.bezel, summary: m.summary, keyHere: m.keyHere, panels: [drawingPanel(m.scene)] };
  },
};
