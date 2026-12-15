/**
 * Electronics Workbench lab, Lesson 2 (reading a schematic and building it on a breadboard): the bench. It only
 * DRAWS the scene that lesson02Model.ts builds; every number, word and decision is the model's
 * (test/electronicsBenchAPass2 holds this file to no `Math.`, no engine import and no number formatting).
 *
 * One drawing panel, `ew.02.drawing`, by VIEW:
 *   SCHEMATIC   the schematic kit's Sheet (scene.sheet): the circuit as designed, whatever the WIRING (CG-1-009):
 *               V1, S1, R1, the nodes A and B, REF, current arrows when the board carries current;
 *   BREADBOARD  art/breadboard (scene.boardArt): the board as built at true hole pitch, the source off its left
 *               edge, the switch, the resistor with its bands, the jumpers, a missing jumper dashed, the open point
 *               marked with a red cross and named in words.
 * The KEY's marks are the kits' own swatches, the same marks the drawings use.
 */
import { INK } from '../../grounding/art/sharedB/parts';
import { BreadboardPanel } from '../art/breadboard/scene';
import { MIN_H as BOARD_MIN_H } from '../art/breadboard/geometry';
import { boardSwatch } from '../art/breadboard/swatches';
import { SchematicPanel } from '../art/schematic/SchematicPanel';
import { keySwatch } from '../art/schematic/symbols';
import type { BenchPanel, KeyCell, LessonBench } from '../bench/benchTypes';
import { LESSON_02 } from '../data/lesson02';
import { ewAnchor } from '../pages/lessonParts';
import { CONTROLS_02, SHEET_MIN_H_02, START_02, model02, type Scene02 } from './lesson02Model';


/** One per line of LESSON_02.figure.key, in order. */
const KEY_CELLS_02: readonly KeyCell[] = [
  { swatch: null, letter: '+ −', letterColor: INK.print },
  keySwatch('source_dc'),
  keySwatch('resistor'),
  keySwatch('switch'),
  { swatch: null, letter: 'A B', letterColor: INK.print },
  keySwatch('reference'),
  keySwatch('junction'),
  keySwatch('current_arrow'),
  boardSwatch('row'),
  boardSwatch('rails'),
  boardSwatch('rail_gap'),
  keySwatch('missing_wire'),
  boardSwatch('open'),
];

function drawingPanel(s: Scene02): BenchPanel {
  const board = s.view === 'breadboard';
  return {
    id: 'drawing',
    minH: board ? BOARD_MIN_H : SHEET_MIN_H_02,
    anchor: ewAnchor(LESSON_02.num, 'drawing'),
    render: (w, h, ts) => (board ? <BreadboardPanel w={w} h={h} ts={ts} board={s.boardArt} /> : <SchematicPanel w={w} h={h} ts={ts} sheet={s.sheet} />),
  };
}

export const BENCH_02: LessonBench = {
  lesson: LESSON_02,
  start: START_02,
  controls: CONTROLS_02,
  keyCells: KEY_CELLS_02,
  view: (v) => {
    const m = model02(v);
    return { states: m.states, ...(m.refused ? { refused: true } : null), bezel: m.bezel, summary: m.summary, keyHere: m.keyHere, panels: [drawingPanel(m.scene)] };
  },
};
