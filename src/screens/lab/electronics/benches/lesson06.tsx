/**
 * Electronics Workbench lab, Lesson 6 (the scope and the signal generator): the bench. It only DRAWS the scene that
 * lesson06Model.ts builds; every number, word and decision is the model's (test/electronicsBenchBPass2_20261214
 * holds this file to no `Math.`, no engine import and no number formatting). Builder BENCH-B, 2026-12-14 (pass 2).
 *
 * One drawing panel, `ew.06.drawing`, two canvases top to bottom (lesson06Layout.ts shares the height out):
 *   the scope screen (the panels kit's ScopePanel: 10 × 8 divisions, CH1 as the engine draws it, the time base and
 *   the caption "DC COUPLING, SCOPE ×1"); with CLIP on OUTPUT the bench refuses and the screen shows no line;
 *   the hookup (the schematic kit's Sheet): G, the 50 Ω load dashed while LOAD is OPEN, the OUTPUT and REFERENCE
 *   terminals, the probe on OUTPUT carrying its factor as a word ("×10 PROBE"), the clip on REFERENCE or OUTPUT.
 * The KEY's marks are the kits' own swatches, the same marks the drawing uses.
 */
import { View } from 'react-native';
import { INK } from '../../grounding/art/sharedB/parts';
import { ScopePanel } from '../art/panels/ScopePanel';
import { panelSwatch } from '../art/panels/swatches';
import { SchematicPanel } from '../art/schematic/SchematicPanel';
import { keySwatch } from '../art/schematic/symbols';
import type { BenchPanel, KeyCell, LessonBench } from '../bench/benchTypes';
import { LESSON_06 } from '../data/lesson06';
import { ewAnchor } from '../pages/lessonParts';
import { drawingHeights06, drawingMins06 } from './lesson06Layout';
import { CONTROLS_06, START_06, model06, type Scene06 } from './lesson06Model';

/** One per line of LESSON_06.figure.key, in order. */
const KEY_CELLS_06: readonly KeyCell[] = [
  panelSwatch('division'),
  panelSwatch('zero_marker'),
  panelSwatch('trace_a'),
  keySwatch('source_ac'),
  keySwatch('terminal'),
  keySwatch('terminal'),
  keySwatch('probe_scope'),
  keySwatch('probe_clip'),
  { swatch: null, letter: '×10', letterColor: INK.print },
  keySwatch('resistor'),
];

function drawingPanel(s: Scene06): BenchPanel {
  const d = drawingMins06();
  const sp = s.scopePanel;
  return {
    id: 'drawing',
    minH: d.minH,
    anchor: ewAnchor(LESSON_06.num, 'drawing'),
    render: (w, h, ts) => {
      const hs = drawingHeights06(h);
      return (
        <View style={{ width: w, height: h }}>
          <ScopePanel w={w} h={hs.scope} ts={ts} traces={sp.traces} timePerDiv={sp.timePerDiv} timeBaseText={sp.timeBaseText} caption={sp.caption} />
          <SchematicPanel w={w} h={hs.sheet} ts={ts} sheet={s.sheet} />
        </View>
      );
    },
  };
}

export const BENCH_06: LessonBench = {
  lesson: LESSON_06,
  start: START_06,
  controls: CONTROLS_06,
  keyCells: KEY_CELLS_06,
  view: (v) => {
    const m = model06(v);
    return { states: m.states, ...(m.refused ? { refused: true } : null), bezel: m.bezel, summary: m.summary, keyHere: m.keyHere, panels: [drawingPanel(m.scene)] };
  },
};
