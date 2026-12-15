/**
 * Electronics Workbench Lab: final Case B's service bench, the DRAWING half (pages/CasePage.tsx runs it with CASE_B,
 * "Preamp with the wrong output"). Builder BENCH-E3 (TAG BENCHE3), 2026-12-14.
 *
 * This file decides nothing: `view` returns benches/caseBModel.ts modelB's bezel, summary, reading and keyHere
 * UNCHANGED and turns its `scene` into two panels (rule E3: at most three):
 *   1. 'drawing': the preamp as a kit schematic sheet, <SchematicPanel sheet={scene.sheet} /> (benches/caseBLayout.ts
 *      sheetB: the same preamp on every job; POWER and the probes are what change). Its least height, SHEET_MIN_H_B, is
 *      its true least height at 338 wide; the node test proves it free of clashes at 338 and 353 wide up to 300.
 *   2. the instrument TOOL names: <ScopePanel> (one trace, CH1, ink 'a', the engine's own samples, VOLTS / DIV per test
 *      point, NOT TRIGGERED on a flat line, the bench's words beside the time base when it gives no trace) with the ±4 V
 *      limit lines over its screen at TP3 (caseBLayout.ts limitRulesB: the kit's scope has no limit mark), or
 *      <MeterPanel> (dial on V DC or Ω, red lead in VΩ, REFUSED with its reason), each at the kit's minHeight.
 * The KEY: one cell per figure.key line, each the SAME mark the drawing uses (kit keySwatch; the limit lines' own
 * dashed rule).
 * No Math, no engine import, no number formatting here (test/electronicsCaseE3Pass2_20261214 ratchet).
 */
import { View } from 'react-native';
import { Canvas, DashPathEffect, Line, vec } from '@shopify/react-native-skia';
import { INK } from '../../grounding/art/sharedB/parts';
import { SchematicPanel } from '../art/schematic/SchematicPanel';
import { keySwatch } from '../art/schematic/symbols';
import { MeterPanel } from '../art/panels/MeterPanel';
import { ScopePanel } from '../art/panels/ScopePanel';
import { minHeight } from '../art/panels/geometry';
import type { BenchPanel, CaseBench, KeyCell } from '../bench/benchTypes';
import { CASE_B } from '../data/caseB';
import { LIMIT_RULE, SCOPE_INK_B, SCOPE_ZERO_DIV_B, SHEET_FLEX_B, SHEET_MIN_H_B, limitRulesB } from './caseBLayout';
import { CONTROLS_B, INITIAL_PARAM_B, PART_ACTIONS_B, START_B, STOP_B, modelB, type SceneB } from './caseBModel';

/** The limit lines' ink: the scope's neutral print gray, apart from the yellow trace. */
const LIMIT_INK = INK.dim;

function instrumentPanel(s: SceneB['instrument']): BenchPanel {
  if (s.kind === 'scope') {
    return {
      id: 'scope',
      minH: minHeight('scope'),
      render: (w, h, ts) => {
        const rules = limitRulesB(s, w, h, ts);
        return (
          <View style={{ width: w, height: h }} pointerEvents="none">
            <ScopePanel
              w={w}
              h={h}
              ts={ts}
              traces={[{ id: 'ch1', label: s.label, samples: s.samples, voltsPerDiv: s.voltsPerDiv, zeroDiv: SCOPE_ZERO_DIV_B, ink: SCOPE_INK_B }]}
              timePerDiv={s.timePerDiv}
              trigger={s.trigger}
              caption={s.caption || undefined}
            />
            {rules.length ? (
              <Canvas style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}>
                {rules.map((r) => (
                  <Line key={r.id} p1={vec(r.x0, r.y)} p2={vec(r.x1, r.y)} color={LIMIT_INK} strokeWidth={r.width} strokeCap="butt">
                    <DashPathEffect intervals={r.dash} />
                  </Line>
                ))}
              </Canvas>
            ) : null}
          </View>
        );
      },
    };
  }
  return {
    id: 'meter',
    minH: minHeight('meter'),
    render: (w, h, ts) => <MeterPanel w={w} h={h} ts={ts} mode={s.mode} display={s.display} sub={s.sub} redJack="v_ohm" refused={s.refused} />,
  };
}

/** The drawing for one scene: the schematic, then the one instrument. */
export function panelsB(scene: SceneB): BenchPanel[] {
  return [
    {
      id: 'drawing',
      flex: SHEET_FLEX_B,
      minH: SHEET_MIN_H_B,
      render: (w, h, ts) => <SchematicPanel w={w} h={h} ts={ts} sheet={scene.sheet} />,
    },
    instrumentPanel(scene.instrument),
  ];
}

/** The limit lines' KEY mark: the same dashed rule, in the KEY's 24 × 12 box. */
const LIMIT_SWATCH: KeyCell = {
  swatch: (
    <Line p1={vec(1, 6)} p2={vec(23, 6)} color={LIMIT_INK} strokeWidth={LIMIT_RULE.width} strokeCap="butt">
      <DashPathEffect intervals={[...LIMIT_RULE.dash]} />
    </Line>
  ),
};

/** figure.key order: GEN, TP1 to TP3, TP1, Cin, TP2, Rb, U1, Rg, Rf, TP3, the rails, REF, CH1 and CLIP, RED and
 *  BLACK, the limit lines. */
const KEY_CELLS_B: readonly KeyCell[] = [
  keySwatch('source_ac'),
  keySwatch('test_point'),
  keySwatch('test_point'),
  keySwatch('capacitor_polar'),
  keySwatch('test_point'),
  keySwatch('resistor'),
  keySwatch('opamp'),
  keySwatch('resistor'),
  keySwatch('resistor'),
  keySwatch('test_point'),
  keySwatch('terminal'),
  keySwatch('reference'),
  keySwatch('probe_scope'),
  keySwatch('probe_red'),
  LIMIT_SWATCH,
];

export const CASE_BENCH_B: CaseBench = {
  def: CASE_B,
  stopChoiceId: STOP_B,
  partActions: PART_ACTIONS_B,
  start: START_B,
  controls: CONTROLS_B,
  initialParam: INITIAL_PARAM_B,
  keyCells: KEY_CELLS_B,
  view: (v, jobId, repaired) => {
    const m = modelB(v, jobId, repaired);
    return { bezel: m.bezel, summary: m.summary, reading: m.reading, keyHere: m.keyHere, panels: panelsB(m.scene) };
  },
};
