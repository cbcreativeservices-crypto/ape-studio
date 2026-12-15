/**
 * Electronics Workbench lab, Lesson 10 (inductors and transformers): the bench. It only DRAWS the panels that
 * lesson10Model.ts builds (through lesson08.tsx's `panelsOf`); every number, word and decision is the model's.
 *
 * Panels, top to bottom:
 *   PART INDUCTOR     the schematic (`ew.10.drawing`: the source, AC or STEADY DC, straight across the 10 mH coil);
 *   PART TRANSFORMER  the schematic (source, PRI, the core, SEC, no wire between the sides, RL or open terminals,
 *                     REF on the primary side), then the small scope of the secondary voltage (the engine's own
 *                     samples; on STEADY DC its caption says the pulse's timing is not measured).
 */
import { panelSwatch } from '../art/panels/swatches';
import { keySwatch } from '../art/schematic/symbols';
import type { KeyCell, LessonBench } from '../bench/benchTypes';
import { LESSON_10 } from '../data/lesson10';
import { panelsOf } from './lesson08';
import { CONTROLS_10, START_10, model10 } from './lesson10Model';

/** One per line of LESSON_10.figure.key, in order (the same marks the drawing uses). */
const KEY_CELLS_10: readonly KeyCell[] = [
  keySwatch('source_ac'),
  keySwatch('inductor'),
  keySwatch('transformer'),
  keySwatch('inductor'),
  keySwatch('inductor'),
  keySwatch('transformer'),
  keySwatch('resistor'),
  keySwatch('reference'),
  panelSwatch('trace_a'),
];

export const BENCH_10: LessonBench = {
  lesson: LESSON_10,
  start: START_10,
  controls: CONTROLS_10,
  keyCells: KEY_CELLS_10,
  view: (v) => {
    const m = model10(v);
    return { states: m.states, bezel: m.bezel, summary: m.summary, keyHere: m.keyHere, panels: panelsOf(LESSON_10.num, m.scene.panels) };
  },
};
