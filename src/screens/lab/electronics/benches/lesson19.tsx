/**
 * Electronics Workbench lab, Lesson 19 (circuit boards and part identification): the bench. Builder BENCH-E1,
 * 2026-12-14. It only DRAWS the scene that lesson19Model.ts builds; every number, word and decision is the model's
 * (test/electronicsBenchE1Pass2 holds this file to no `Math.`, no engine import and no number formatting).
 *
 * TWO PANELS (lesson19Layout.ts: least heights 204 + 56 pt, sharing any extra height 204 : 56):
 *   `ew.19.drawing`  SHOW BOARD or RETURN PATH: the circuit board (art/board BoardPanel), the layer LAYER picks
 *                    bright and the other faint, the words column naming the layer; SHOW SCHEMATIC: the same stage
 *                    drawn with the schematic kit (the model's sheet, SELECT's nets lit);
 *   strip            the selected part's parts-list lines and the instrument: the tool and where it reads, the
 *                    reading, the meter kit's refused state, or the scope trace on TP1.
 * The KEY's marks are the board drawing's own marks (art/board swatches), one per line of LESSON_19.figure.key.
 */
import { BoardPanel, BoardStrip } from '../art/board/scene';
import { pcbSwatch } from '../art/board/swatches';
import { SchematicPanel } from '../art/schematic/SchematicPanel';
import type { BenchPanel, KeyCell, LessonBench } from '../bench/benchTypes';
import { LESSON_19 } from '../data/lesson19';
import { ewAnchor } from '../pages/lessonParts';
import { DRAWING_MIN_H_19, STRIP_MIN_H_19 } from './lesson19Layout';
import { CONTROLS_19, START_19, model19, type Scene19 } from './lesson19Model';

/** One per line of LESSON_19.figure.key, in order. */
const KEY_CELLS_19: readonly KeyCell[] = [
  pcbSwatch('resistor'),
  pcbSwatch('capacitor'),
  pcbSwatch('plus'),
  pcbSwatch('chip'),
  pcbSwatch('header'),
  pcbSwatch('test_point'),
  pcbSwatch('via'),
  pcbSwatch('plane'),
  pcbSwatch('lit'),
  pcbSwatch('return'),
  pcbSwatch('resistor'),
  pcbSwatch('seen_through'),
];

function drawingPanel(s: Scene19): BenchPanel {
  return {
    id: 'drawing',
    flex: DRAWING_MIN_H_19,
    minH: DRAWING_MIN_H_19,
    anchor: ewAnchor(LESSON_19.num, 'drawing'),
    render: (w, h, ts) => (s.view === 'schematic' ? <SchematicPanel w={w} h={h} ts={ts} sheet={s.schematic.sheet} /> : <BoardPanel w={w} h={h} ts={ts} scene={s} />),
  };
}

function stripPanel(s: Scene19): BenchPanel {
  return {
    id: 'strip',
    flex: STRIP_MIN_H_19,
    minH: STRIP_MIN_H_19,
    render: (w, h, ts) => <BoardStrip w={w} h={h} ts={ts} scene={s} />,
  };
}

export const BENCH_19: LessonBench = {
  lesson: LESSON_19,
  start: START_19,
  controls: CONTROLS_19,
  keyCells: KEY_CELLS_19,
  view: (v) => {
    const m = model19(v);
    return { states: m.states, ...(m.refused ? { refused: true } : null), bezel: m.bezel, summary: m.summary, keyHere: m.keyHere, panels: [drawingPanel(m.scene), stripPanel(m.scene)] };
  },
};
