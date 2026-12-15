/**
 * Electronics Workbench Lab: final Case C's service bench ("Noise in an audio device"), the DRAWING half
 * (pages/CasePage.tsx runs it with CASE_C). Builder BENCH-E4 (TAG BENCHE4), 2026-12-14.
 *
 * This file decides nothing: `view` returns benches/caseCModel.ts modelC's bezel, summary, reading and keyHere
 * UNCHANGED and turns its `scene` into two panels (rule E3: at most three):
 *   1. 'drawing': the unit as a kit schematic sheet, <SchematicPanel sheet={scene.sheet} /> (benches/caseCLayout.ts
 *      sheetC: the same unit on every job; POWER, the probe and JOB 3's cracked cover are what change). Its least
 *      height, SHEET_MIN_H, is the TRUE least height: the node test proves every view free of clashes at 338 and 353
 *      wide at every height from it to 300, and one dp less clashes (width ruling 2026-12-15).
 *   2. the instrument TOOL names: <ScopePanel> (one trace, CH1, ink 'a', the engine's own AC-coupled samples) or the
 *      spectrum, <GraphPanel> with caseCLayout.ts spectrumView's axes, curves and bands, and over it the dim lines under
 *      the noise floor (no words). Each at the kit's minHeight.
 * The KEY: one cell per figure.key line, each the SAME mark the drawing uses (kit keySwatch / panelSwatch, the same
 * inks: the scope trace and the SPECTRUM curve ink 'a', the NOISE FLOOR curve ink 'b').
 * No Math, no engine import, no number formatting here (test/electronicsCaseE4Pass2_20261214 ratchet).
 */
import { View } from 'react-native';
import { Canvas, Line, vec } from '@shopify/react-native-skia';
import { SchematicPanel } from '../art/schematic/SchematicPanel';
import { keySwatch } from '../art/schematic/symbols';
import { GraphPanel } from '../art/panels/GraphPanel';
import { ScopePanel } from '../art/panels/ScopePanel';
import { STROKE, minHeight } from '../art/panels/geometry';
import { inkOf, panelSwatch } from '../art/panels/swatches';
import type { BenchPanel, CaseBench, KeyCell } from '../bench/benchTypes';
import { CASE_C } from '../data/caseC';
import { spectrumView } from './caseCLayout';
import { CONTROLS_C, PART_ACTIONS_C, START_C, STOP_C, modelC, type SceneC } from './caseCModel';

/** The schematic's least height at text scale 1 (dp): every view is clash-free at 338 and 353 wide from here to 300. */
export const SHEET_MIN_H = 154;
/** The schematic takes twice the instrument's share of the drawing's height, above both panels' least heights. */
const SHEET_FLEX = 2;
/** The dim lines under the noise floor: the SPECTRUM curve's ink, faint. */
const DIM_OPACITY = 0.3;

type SpectrumScene = Extract<SceneC['instrument'], { kind: 'spectrum' }>;

function SpectrumPanel({ w, h, ts, s }: { w: number; h: number; ts: number; s: SpectrumScene }) {
  const g = spectrumView(s, w, h, ts);
  return (
    <View style={{ width: w, height: h }} pointerEvents="none">
      <GraphPanel w={w} h={h} ts={ts} x={g.x} y={g.y} curves={g.curves} bands={g.bands} />
      <Canvas style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}>
        {g.dim.map((d, i) => (
          <Line key={`d${i}`} p1={vec(d.x, d.y0)} p2={vec(d.x, d.y1)} color={inkOf('a')} opacity={DIM_OPACITY} strokeWidth={STROKE.grid * ts} />
        ))}
      </Canvas>
    </View>
  );
}

function instrumentPanel(s: SceneC['instrument']): BenchPanel {
  if (s.kind === 'scope') {
    return {
      id: 'scope',
      minH: minHeight('scope'),
      render: (w, h, ts) => (
        <ScopePanel
          w={w}
          h={h}
          ts={ts}
          traces={[{ id: 'ch1', label: s.label, samples: s.samples, voltsPerDiv: s.voltsPerDiv, zeroDiv: 0, ink: 'a' }]}
          timePerDiv={s.timePerDiv}
          caption={s.caption}
        />
      ),
    };
  }
  return {
    id: 'spectrum',
    minH: minHeight('graph'),
    render: (w, h, ts) => <SpectrumPanel w={w} h={h} ts={ts} s={s} />,
  };
}

/** The drawing for one scene: the schematic, then the one instrument. */
export function panelsC(scene: SceneC): BenchPanel[] {
  return [
    {
      id: 'drawing',
      flex: SHEET_FLEX,
      minH: SHEET_MIN_H,
      render: (w, h, ts) => <SchematicPanel w={w} h={h} ts={ts} sheet={scene.sheet} />,
    },
    instrumentPanel(scene.instrument),
  ];
}

/** figure.key order: WALL POWER (block), the crack's red cross, RAIL, C1, LOAD arrows, SIGNAL IN, OUTPUT, REF, CH1 and
 *  CLIP, scope trace, SPECTRUM curve, NOISE FLOOR curve, the shading the band words name (review WK2-C-16-05). */
const KEY_CELLS_C: readonly KeyCell[] = [
  keySwatch('block'),
  keySwatch('fault'),
  keySwatch('test_point'),
  keySwatch('capacitor_polar'),
  keySwatch('current_arrow'),
  keySwatch('test_point'),
  keySwatch('test_point'),
  keySwatch('reference'),
  keySwatch('probe_scope'),
  panelSwatch('trace_a'),
  panelSwatch('curve_a'),
  panelSwatch('curve_b'),
  panelSwatch('band'),
];

export const CASE_BENCH_C: CaseBench = {
  def: CASE_C,
  stopChoiceId: STOP_C,
  partActions: PART_ACTIONS_C,
  start: START_C,
  controls: CONTROLS_C,
  keyCells: KEY_CELLS_C,
  view: (v, jobId, repaired) => {
    const m = modelC(v, jobId, repaired);
    return { bezel: m.bezel, summary: m.summary, reading: m.reading, keyHere: m.keyHere, panels: panelsC(m.scene) };
  },
};
