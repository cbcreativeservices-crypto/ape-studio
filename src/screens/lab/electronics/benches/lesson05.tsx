/**
 * Electronics Workbench lab, Lesson 5 (the multimeter on a loop, and a cable checked pin to pin): the bench. It only
 * DRAWS the scene that lesson05Model.ts builds; every number, word and decision is the model's
 * (test/electronicsBenchBPass2_20261214 holds this file to no `Math.`, no engine import and no number formatting).
 * Builder BENCH-B, 2026-12-14 (pass 2).
 *
 * One drawing panel, `ew.05.drawing`, two canvases top to bottom (lesson05Layout.ts shares the height out):
 *   PROBES on the loop   the loop as the schematic kit's Sheet (V1, S1, R1, R2 dashed while OUT, the gap drawn
 *                        'broken' IN SERIES, the RED and BLACK probes where the tips touch) over the meter;
 *   PROBES on the cable  the lettered XLR cable from its two plug faces (art/xlrCable: NEAR END MALE on the left,
 *                        FAR END FEMALE on the right, bent while FLEX is ON, the tips on the pins PROBES names) over
 *                        the meter.
 * The meter is the panels kit's MeterPanel with the model's props (scene.meterPanel): in BEEP with a path the kit
 * draws its sounding mark and the word BEEP (display ''), with no path it shows OL.
 * The KEY's marks are the kits' own swatches, the same marks the drawing uses.
 */
import { View } from 'react-native';
import { INK } from '../../grounding/art/sharedB/parts';
import { MeterPanel } from '../art/panels/MeterPanel';
import { panelSwatch } from '../art/panels/swatches';
import { SchematicPanel } from '../art/schematic/SchematicPanel';
import { keySwatch } from '../art/schematic/symbols';
import { XlrCablePanel, xlrEndsSwatch, xlrFaceSwatch } from '../art/xlrCable/XlrCablePanel';
import type { BenchPanel, KeyCell, LessonBench } from '../bench/benchTypes';
import { LESSON_05 } from '../data/lesson05';
import { ewAnchor } from '../pages/lessonParts';
import { drawingHeights05, drawingMins05 } from './lesson05Layout';
import { CONTROLS_05, START_05, model05, type Scene05 } from './lesson05Model';

const word = (letter: string): KeyCell => ({ swatch: null, letter, letterColor: INK.print });

/** One per line of LESSON_05.figure.key, in order. */
const KEY_CELLS_05: readonly KeyCell[] = [
  keySwatch('source_dc'),
  word('+ −'),
  keySwatch('switch'),
  keySwatch('resistor'),
  word('R1'),
  { ...keySwatch('missing_wire'), letter: 'R2', letterColor: INK.print },
  keySwatch('junction'),
  keySwatch('broken_wire'),
  panelSwatch('meter_dial'),
  word('COM'),
  word('VΩ'),
  word('A'),
  panelSwatch('red_lead'),
  panelSwatch('black_lead'),
  xlrFaceSwatch(),
  xlrEndsSwatch(),
  word('1 2 3'),
  word('OL'),
];

function drawingPanel(s: Scene05): BenchPanel {
  const d = drawingMins05(s.view);
  const m = s.meterPanel;
  return {
    id: 'drawing',
    minH: d.minH,
    anchor: ewAnchor(LESSON_05.num, 'drawing'),
    render: (w, h, ts) => {
      const hs = drawingHeights05(s.view, h);
      return (
        <View style={{ width: w, height: h }}>
          {s.probes.on === 'cable' ? (
            <XlrCablePanel w={w} h={hs.upper} ts={ts} letter={s.cable.letter} flexed={s.cable.flexed} nearPin={s.probes.nearPin} farPin={s.probes.farPin} />
          ) : (
            <SchematicPanel w={w} h={hs.upper} ts={ts} sheet={s.loop.sheet} />
          )}
          <MeterPanel w={w} h={hs.meter} ts={ts} mode={m.mode} display={m.display} sub={m.sub} redJack={m.redJack} refused={m.refused} beep={m.beep} />
        </View>
      );
    },
  };
}

export const BENCH_05: LessonBench = {
  lesson: LESSON_05,
  start: START_05,
  controls: CONTROLS_05,
  keyCells: KEY_CELLS_05,
  view: (v) => {
    const m = model05(v);
    return { states: m.states, ...(m.refused ? { refused: true } : null), bezel: m.bezel, summary: m.summary, keyHere: m.keyHere, panels: [drawingPanel(m.scene)] };
  },
};
