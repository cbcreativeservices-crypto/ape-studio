/**
 * Electronics Workbench Lab: Lesson 20's service bench, the DRAWING half (pages/CasePage.tsx runs it with CASE_20 and
 * LESSON_20). Builder BENCH-E2 (TAG BENCHE2), 2026-12-14.
 *
 * This file decides nothing: `view` returns benches/case20Model.ts model20's bezel, summary, reading and keyHere
 * UNCHANGED and turns its `scene` into two panels (rule E3: at most three):
 *   1. 'drawing' (anchor ew.20.drawing, the tour's t_drawing card): the unit as a kit schematic sheet,
 *      <SchematicPanel sheet={scene.sheet} /> (benches/case20Layout.ts sheet20: the same unit on every job; POWER, the
 *      probes and JOB 3's scorch mark are what change). Its least height, SHEET_MIN_H, is the smallest the node test
 *      proves free of clashes at 338 and 353 wide (360 and 375 dp phones).
 *   2. the instrument TOOL names: <ScopePanel> (one trace, CH1, ink 'a', the engine's own samples) or <MeterPanel>
 *      (dial on Ω, red lead in VΩ, REFUSED with its reason), the meter at METER_MIN_H and the scope at SCOPE_MIN_H.
 * The KEY: one cell per figure.key line, each the SAME mark the drawing uses (kit keySwatch).
 * No Math, no engine import, no number formatting here (test/electronicsCaseE2Pass2_20261214 ratchet).
 */
import { SchematicPanel } from '../art/schematic/SchematicPanel';
import { keySwatch } from '../art/schematic/symbols';
import { MeterPanel } from '../art/panels/MeterPanel';
import { ScopePanel } from '../art/panels/ScopePanel';
import type { BenchPanel, CaseBench, KeyCell } from '../bench/benchTypes';
import { CASE_20 } from '../data/case20';
import { LESSON_20 } from '../data/lesson20';
import { ANCHORS_20, CONTROLS_20, INITIAL_PARAM_20, PART_ACTIONS_20, START_20, STOP_20, lessonStates20, model20, settle20, type Scene20 } from './case20Model';

/* TRUE LEAST HEIGHTS (EW width ruling, 2026-12-15), dp at text scale 1, measured with THIS bench's content at 338
 * wide (a 360 dp phone) and 353 (a 375 dp phone): every height from the value to 300 is clash-free for every view,
 * and one dp less clashes for some view (test/electronicsCaseE2Pass2_20261214 proves both). One value per panel for
 * every view, so the drawing never jumps when a setting changes. */
/** The schematic. */
export const SHEET_MIN_H = 102;
/** The scope: one trace plus this bench's NO READING / PROBE PARKED / STOP WORK note row, every division at the kit's
 *  9 dp floor (the kit's minHeight('scope') of 114 is for two traces with no note). */
export const SCOPE_MIN_H = 128;
/** The meter: this bench's one display and one sub word (the kit's minHeight('meter') of 166 is for its widest sample). */
export const METER_MIN_H = 144;
/** The schematic takes twice the instrument's share of the drawing's height, above both panels' least heights. */
const SHEET_FLEX = 2;

const DRAWING_ANCHOR = `ew.20.${ANCHORS_20[0]}` as const;

function instrumentPanel(s: Scene20['instrument']): BenchPanel {
  if (s.kind === 'scope') {
    return {
      id: 'scope',
      minH: SCOPE_MIN_H,
      render: (w, h, ts) => (
        <ScopePanel
          w={w}
          h={h}
          ts={ts}
          traces={[{ id: 'ch1', label: s.label, samples: s.samples, voltsPerDiv: s.voltsPerDiv, zeroDiv: s.zeroDiv, ink: 'a' }]}
          timePerDiv={s.timePerDiv}
          trigger={s.trigger}
          note={s.note}
        />
      ),
    };
  }
  return {
    id: 'meter',
    minH: METER_MIN_H,
    render: (w, h, ts) => <MeterPanel w={w} h={h} ts={ts} mode={s.mode} display={s.display} sub={s.sub} redJack={s.redJack} refused={s.refused} />,
  };
}

/** The drawing for one scene: the schematic, then the one instrument. */
export function panels20(scene: Scene20): BenchPanel[] {
  return [
    {
      id: 'drawing',
      flex: SHEET_FLEX,
      minH: SHEET_MIN_H,
      anchor: DRAWING_ANCHOR,
      render: (w, h, ts) => <SchematicPanel w={w} h={h} ts={ts} sheet={scene.sheet} />,
    },
    instrumentPanel(scene.instrument),
  ];
}

/** figure.key order: GEN, RV1, C1, R1, U1, TP1 to TP4, REF, OUT, INLET, CH1 and CLIP, RED and BLACK, heat mark. */
const KEY_CELLS_20: readonly KeyCell[] = [
  keySwatch('source_ac'),
  keySwatch('pot'),
  keySwatch('capacitor_polar'),
  keySwatch('resistor'),
  keySwatch('opamp'),
  keySwatch('test_point'),
  keySwatch('reference'),
  keySwatch('terminal'),
  keySwatch('terminal'),
  keySwatch('probe_scope'),
  keySwatch('probe_red'),
  keySwatch('over'),
];

export const CASE_BENCH_20: CaseBench = {
  def: CASE_20,
  lesson: LESSON_20,
  lessonStates: lessonStates20,
  stopChoiceId: STOP_20,
  partActions: PART_ACTIONS_20,
  start: START_20,
  controls: CONTROLS_20,
  initialParam: INITIAL_PARAM_20,
  settle: settle20,
  keyCells: KEY_CELLS_20,
  view: (v, jobId, repaired) => {
    const m = model20(v, jobId, repaired);
    return { bezel: m.bezel, summary: m.summary, reading: m.reading, keyHere: m.keyHere, panels: panels20(m.scene) };
  },
};
