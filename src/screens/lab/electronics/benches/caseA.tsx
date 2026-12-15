/**
 * Electronics Workbench Lab: final Case A's service bench, the DRAWING half (pages/CasePage.tsx runs it with CASE_A).
 * Builder BENCH-E5 (TAG BENCHE5), 2026-12-14. A final case has no guide and no "explain this screen" page.
 *
 * This file decides nothing: `view` returns benches/caseAModel.ts modelA's bezel, summary, reading and keyHere
 * UNCHANGED and turns its `scene` into two panels:
 *   1. 'drawing': the cable (art/micCable): END A and END B seen from the front with their pins, the probes on the
 *      pins PROBES names and their leads down to the meter, both clamps, the arch where FLEX bends the cable, the
 *      close-up of one clamp during a clamp look, REWORKED after the repair. Its least height, MIC_CABLE_MIN_H, is
 *      the height the node test proves free of clashes at 338 and 353 wide (and at 3x).
 *   2. 'meter': the kit's <MeterPanel> (dial at METER, red lead in VΩ) at the kit's minHeight. In BEEP the scene
 *      passes an empty value and `beep` when there is a path (the kit draws the sounding mark and the word BEEP),
 *      OL with no mark when there is none. `leadsUp`: each lead runs from its jack up to the panel's top edge at the
 *      x where the drawing's same lead meets its bottom edge (art/micCable leadExitsPx, one function for both panels;
 *      BenchStage stacks the panels with no gap at the same width): ONE lead from jack to pin, never crossing.
 * The KEY: one cell per figure.key line, each the SAME mark the drawing (or the meter panel) makes.
 * No Math, no engine import, no number formatting here (test/electronicsCaseE5Pass2_20261214 ratchet).
 */
import { MeterPanel } from '../art/panels/MeterPanel';
import { minHeight } from '../art/panels/geometry';
import { MIC_CABLE_MIN_H, leadExitsPx } from '../art/micCable/geometry';
import { MicCablePanel, micKeyCell } from '../art/micCable/scene';
import type { BenchPanel, CaseBench, KeyCell } from '../bench/benchTypes';
import { CASE_A } from '../data/caseA';
import { CONTROLS_A, INITIAL_PARAM_A, PART_ACTIONS_A, START_A, STOP_A, modelA, type SceneA } from './caseAModel';

/** The drawing takes twice the meter's share of the stage's height, above both panels' least heights. */
const DRAWING_FLEX = 2;

/** The drawing for one scene: the cable, then the meter. */
export function panelsA(scene: SceneA): BenchPanel[] {
  return [
    {
      id: 'drawing',
      flex: DRAWING_FLEX,
      minH: MIC_CABLE_MIN_H,
      render: (w, h, ts) => <MicCablePanel w={w} h={h} ts={ts} scene={scene} />,
    },
    {
      id: 'meter',
      minH: minHeight('meter'),
      render: (w, h, ts) => (
        <MeterPanel
          w={w}
          h={h}
          ts={ts}
          mode={scene.meter.mode}
          display={scene.meter.display}
          redJack={scene.meter.redJack}
          refused={scene.meter.refused}
          beep={scene.meter.beep}
          leadsUp={leadExitsPx(scene.probes, w, ts)}
        />
      ),
    },
  ];
}

/** figure.key order: END A FRONT, END B FRONT, 1 2 3, pin 1, pins 2 and 3, the probes, Ω, OL, clamp, arch,
 *  close-up box, REWORKED. */
export const KEY_CELLS_A: readonly KeyCell[] = [
  micKeyCell('end_a'),
  micKeyCell('end_b'),
  micKeyCell('numbers'),
  micKeyCell('pin1'),
  micKeyCell('pair'),
  micKeyCell('probes'),
  micKeyCell('ohms'),
  micKeyCell('ol'),
  micKeyCell('clamp'),
  micKeyCell('arch'),
  micKeyCell('closeup'),
  micKeyCell('rework'),
];

export const CASE_BENCH_A: CaseBench = {
  def: CASE_A,
  stopChoiceId: STOP_A,
  partActions: PART_ACTIONS_A,
  start: START_A,
  controls: CONTROLS_A,
  initialParam: INITIAL_PARAM_A,
  keyCells: KEY_CELLS_A,
  view: (v, jobId, repaired) => {
    const m = modelA(v, jobId, repaired);
    return { bezel: m.bezel, summary: m.summary, reading: m.reading, keyHere: m.keyHere, panels: panelsA(m.scene) };
  },
};
