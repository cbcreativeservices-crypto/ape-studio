/**
 * Electronics Workbench lab, Lesson 9 (capacitors and RC time constants): the bench. It only DRAWS the panels that
 * lesson09Model.ts builds (through lesson08.tsx's `panelsOf`); every number, word and decision is the model's.
 *
 * Two panels, top to bottom (three do not fit a phone's glass, rule E3; lesson09Model.ts says why):
 *   the charging circuit (`ew.09.drawing`: supply, the CHARGE and DISCHARGE contacts, R, the polarized capacitor;
 *   a refused PART keeps its place with both leads dashed, not fitted), then
 *   the curves (VC solid, I dashed, the band τ, the marker at TIME), or, once COUPLING CAP is used and until MODE,
 *   TIME or PART is (`settle09`), the small coupling scope in their place (CH1 the earlier stage, CH2 the next stage).
 */
import { panelSwatch } from '../art/panels/swatches';
import { keySwatch } from '../art/schematic/symbols';
import type { KeyCell, LessonBench } from '../bench/benchTypes';
import { LESSON_09 } from '../data/lesson09';
import { panelsOf } from './lesson08';
import { CONTROLS_09, START_09, model09, settle09 } from './lesson09Model';

/** One per line of LESSON_09.figure.key, in order (the same marks the drawing uses). */
const KEY_CELLS_09: readonly KeyCell[] = [
  keySwatch('supply'),
  keySwatch('capacitor_polar'),
  keySwatch('resistor'),
  keySwatch('switch'),
  panelSwatch('curve_a'),
  panelSwatch('curve_b', { dashed: true }),
  panelSwatch('band'),
  keySwatch('reference'),
  keySwatch('missing_wire'),
  panelSwatch('trace_a'),
  panelSwatch('trace_b'),
  panelSwatch('marker_dot'),
];

export const BENCH_09: LessonBench = {
  lesson: LESSON_09,
  start: START_09,
  controls: CONTROLS_09,
  initialParam: 'time',
  settle: settle09,
  keyCells: KEY_CELLS_09,
  view: (v) => {
    const m = model09(v);
    return { states: m.states, refused: m.refused, bezel: m.bezel, summary: m.summary, keyHere: m.keyHere, panels: panelsOf(LESSON_09.num, m.scene.panels) };
  },
};
