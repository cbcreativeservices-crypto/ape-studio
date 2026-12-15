/**
 * Electronics Workbench lab, Lesson 4 (series, parallel, the voltage divider and the potentiometer): the bench.
 * It only DRAWS the scene that lesson04Model.ts builds; every number, word and decision is the model's
 * (test/electronicsBenchAPass2 holds this file to no `Math.`, no engine import and no number formatting).
 *
 * One drawing panel, `ew.04.drawing`: the schematic kit's Sheet for the CIRCUIT picked (scene.sheet): SERIES,
 * PARALLEL (R1 on the LEFT, R2 on the RIGHT, as the readouts I LEFT and I RIGHT name them), DIVIDER (OUT at the
 * right, the LOAD from OUT to the return, and LOAD NONE's OUT beside it for comparison) or POT (the 2 kΩ track
 * with its wiper at POT %). Current arrows carry the engine's values while POWER is ON.
 * The KEY's marks are the schematic kit's own swatches, the same marks the drawing uses.
 */
import { INK } from '../../grounding/art/sharedB/parts';
import { SchematicPanel } from '../art/schematic/SchematicPanel';
import { keySwatch } from '../art/schematic/symbols';
import type { BenchPanel, KeyCell, LessonBench } from '../bench/benchTypes';
import { LESSON_04 } from '../data/lesson04';
import { ewAnchor } from '../pages/lessonParts';
import { CONTROLS_04, SHEET_MIN_H_04, START_04, model04, settle04, type Scene04 } from './lesson04Model';

/** One per line of LESSON_04.figure.key, in order. */
const KEY_CELLS_04: readonly KeyCell[] = [
  { swatch: null, letter: '+ −', letterColor: INK.print },
  keySwatch('resistor'),
  keySwatch('pot'),
  keySwatch('terminal'),
  keySwatch('resistor'),
  keySwatch('reference'),
  keySwatch('junction'),
  keySwatch('current_arrow'),
  keySwatch('tag_volts'),
  { swatch: null, letter: 'NONE', letterColor: INK.print },
];

function drawingPanel(s: Scene04): BenchPanel {
  return {
    id: 'drawing',
    minH: SHEET_MIN_H_04,
    anchor: ewAnchor(LESSON_04.num, 'drawing'),
    render: (w, h, ts) => <SchematicPanel w={w} h={h} ts={ts} sheet={s.sheet} />,
  };
}

export const BENCH_04: LessonBench = {
  lesson: LESSON_04,
  start: START_04,
  controls: CONTROLS_04,
  keyCells: KEY_CELLS_04,
  settle: settle04,
  view: (v) => {
    const m = model04(v);
    return { states: m.states, ...(m.refused ? { refused: true } : null), bezel: m.bezel, summary: m.summary, keyHere: m.keyHere, panels: [drawingPanel(m.scene)] };
  },
};
