/**
 * Electronics Workbench lab, Lesson 15 (preamp stages): the bench. It only DRAWS the scene that lesson15Model.ts
 * builds; every number, word and decision is the model's (test/electronicsBenchD1Pass2 holds this file to no `Math.`,
 * no engine import and no number formatting).
 *
 * One drawing panel, `ew.15.drawing` (lesson15Layout.ts shares the height out):
 *   VIEW SUMMING       the schematic (IN 1 and IN 2, each through 10 kΩ to the SUM point, the op-amp with RF, OUT,
 *                      REF) over the scope (CH1 IN 1 yellow 'a', CH2 IN 2 cyan 'b', CH3 OUT violet 'c');
 *   VIEW BALANCED  the schematic (HOT and COLD into a four-resistor differential receiver, the NOISE sources in
 *                      series when NOISE is on) over the scope (CH1 HOT, CH2 COLD, CH3 OUT);
 *   VIEW LOADING       the schematic (the PICKUP frame: its source and RS; BUF when BUFFER is IN; RIN; REF).
 * The KEY's marks are the kits' own swatches, the same marks the drawing uses.
 */
import { View } from 'react-native';
import { ScopePanel } from '../art/panels/ScopePanel';
import { panelSwatch } from '../art/panels/swatches';
import { SchematicPanel } from '../art/schematic/SchematicPanel';
import { keySwatch } from '../art/schematic/symbols';
import type { BenchPanel, KeyCell, LessonBench } from '../bench/benchTypes';
import { LESSON_15 } from '../data/lesson15';
import { ewAnchor } from '../pages/lessonParts';
import { drawingHeights15, drawingMins15 } from './lesson15Layout';
import { CONTROLS_15, START_15, model15, type Scene15 } from './lesson15Model';

/** One per line of LESSON_15.figure.key, in order. */
const KEY_CELLS_15: readonly KeyCell[] = [
  keySwatch('opamp'),
  keySwatch('terminal'),
  keySwatch('resistor'),
  keySwatch('junction'),
  keySwatch('terminal'),
  keySwatch('source_dc'),
  keySwatch('resistor'),
  keySwatch('resistor'),
  keySwatch('opamp'),
  keySwatch('reference'),
  keySwatch('wire_live'),
  keySwatch('tag_volts'),
  panelSwatch('trace_a'),
  panelSwatch('zero_marker'),
  keySwatch('frame'),
  keySwatch('terminal'),
];

function drawingPanel(s: Scene15): BenchPanel {
  const d = drawingMins15(s.view);
  return {
    id: 'drawing',
    minH: d.minH,
    anchor: ewAnchor(LESSON_15.num, 'drawing'),
    render: (w, h, ts) => {
      const hs = drawingHeights15(s.view, h, ts);
      const sc = s.scopePanel;
      return (
        <View style={{ width: w, height: h }}>
          <SchematicPanel w={w} h={hs.sheet} ts={ts} sheet={s.sheet} />
          {sc ? <ScopePanel w={w} h={hs.scope} ts={ts} traces={sc.traces} timePerDiv={sc.timePerDiv} /> : null}
        </View>
      );
    },
  };
}

export const BENCH_15: LessonBench = {
  lesson: LESSON_15,
  start: START_15,
  controls: CONTROLS_15,
  keyCells: KEY_CELLS_15,
  view: (v) => {
    const m = model15(v);
    return { states: m.states, ...(m.refused ? { refused: true } : null), bezel: m.bezel, summary: m.summary, keyHere: m.keyHere, panels: [drawingPanel(m.scene)] };
  },
};
