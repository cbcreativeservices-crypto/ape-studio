/**
 * Electronics Workbench lab — Lesson 16 ("DC power supplies and ripple"): the DRAWING half. Builder BENCH-D2
 * (TAG BENCHD2), pass 2, 2026-12-14.
 *
 * This file decides nothing: `view` returns benches/lesson16Model.ts model16's states, bezel, summary and keyHere
 * UNCHANGED and turns its `scene` into panels (rule E3: at most three):
 *   RIPPLE view     1. 'drawing' (ew.16.drawing): the kit schematic sheet16Ripple (RECT and LOAD as the kit's
 *                      block, C1 the kit's polarized capacitor, REF, the scope probe on the rail and its clip on
 *                      the return);
 *                   2. 'scope' (ew.16.scope): the kit ScopePanel, one AC-coupled trace (CH1 RAIL, AC) of the
 *                      engine's ripple at the panel's own spacing, the caption with P-P and the ripple frequency,
 *                      the note with the short formula's prediction.
 *   SPECTRUM view   1. 'drawing' as in RIPPLE;
 *                   2. 'spectrum' (ew.16.spectrum): the same rail as Case C draws its spectrum (FX6, 2026-12-15):
 *                      <GraphPanel> with benches/caseCLayout.ts spectrumView's axes, curves and bands, and over it
 *                      the dim lines under the noise floor, at the kit's minHeight('graph').
 *   REGULATOR view  1. 'drawing' (ew.16.drawing): the kit schematic sheet16Regulator (SUPPLY, REG with its IN,
 *                      OUT and REF legs, LOAD as the kit's block, REF), the rails' volts, and with POWER ON the
 *                      heat words with the kit's own HeatMark glyph beside them (benches/lesson16Layout.ts
 *                      heatMarkSpot: the kit draws that mark only on a part over its limit, and this regulator
 *                      never is).
 * The KEY: one cell per figure.key line, each the SAME mark the drawing uses (kit keySwatch / panelSwatch).
 * No Math, no engine import, no number formatting here (test/electronicsBenchD2Pass2_20261214 ratchet).
 */
import { View } from 'react-native';
import { Canvas, Group, Line, vec } from '@shopify/react-native-skia';
import { INK } from '../../grounding/art/sharedB/parts';
import { SchematicPanel } from '../art/schematic/SchematicPanel';
import { HeatMark, keySwatch } from '../art/schematic/symbols';
import { GraphPanel } from '../art/panels/GraphPanel';
import { ScopePanel } from '../art/panels/ScopePanel';
import { STROKE, minHeight } from '../art/panels/geometry';
import { inkOf, panelSwatch } from '../art/panels/swatches';
import type { BenchPanel, KeyCell, LessonBench } from '../bench/benchTypes';
import { LESSON_16 } from '../data/lesson16';
import { ewAnchor } from '../pages/lessonParts';
import { spectrumView } from './caseCLayout';
import { SCOPE_MIN_H_16, SHEET_MIN_H_16, SPECTRUM_DIM_OPACITY_16, heatMarkFor } from './lesson16Layout';
import { CONTROLS_16, START_16, model16, type Scene16, type Scene16Regulator, type Scene16Spectrum } from './lesson16Model';

/** The regulator sheet, with the heat mark beside the heat words. */
function RegulatorDrawing({ w, h, ts, s }: { w: number; h: number; ts: number; s: Scene16Regulator }) {
  const mark = s.heat.shown ? heatMarkFor(s.sheet, s.heat.words, w, h, ts) : null;
  return (
    <View style={{ width: w, height: h }} pointerEvents="none">
      <SchematicPanel w={w} h={h} ts={ts} sheet={s.sheet} />
      {mark ? (
        <Canvas style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}>
          <Group>
            <HeatMark x={mark.cx} y={mark.cy} w={mark.w} h={mark.h} sw={mark.sw} />
          </Group>
        </Canvas>
      ) : null}
    </View>
  );
}

/** The spectrum, drawn as Case C draws its own (benches/caseC.tsx SpectrumPanel): the dim lines in the SPECTRUM
 *  curve's ink, faint. */
function SpectrumDrawing({ w, h, ts, s }: { w: number; h: number; ts: number; s: Scene16Spectrum['spectrum'] }) {
  const g = spectrumView(s, w, h, ts);
  return (
    <View style={{ width: w, height: h }} pointerEvents="none">
      <GraphPanel w={w} h={h} ts={ts} x={g.x} y={g.y} curves={g.curves} bands={g.bands} />
      <Canvas style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}>
        {g.dim.map((d, i) => (
          <Line key={`d${i}`} p1={vec(d.x, d.y0)} p2={vec(d.x, d.y1)} color={inkOf('a')} opacity={SPECTRUM_DIM_OPACITY_16} strokeWidth={STROKE.grid * ts} />
        ))}
      </Canvas>
    </View>
  );
}

/** The drawing for one scene. */
export function panels16(scene: Scene16): BenchPanel[] {
  if (scene.view === 'regulator') {
    return [{ id: 'drawing', minH: SHEET_MIN_H_16, anchor: ewAnchor(16, 'drawing'), render: (w, h, ts) => <RegulatorDrawing w={w} h={h} ts={ts} s={scene} /> }];
  }
  const drawing: BenchPanel = { id: 'drawing', minH: SHEET_MIN_H_16, anchor: ewAnchor(16, 'drawing'), render: (w, h, ts) => <SchematicPanel w={w} h={h} ts={ts} sheet={scene.sheet} /> };
  if (scene.view === 'spectrum') {
    const sp = scene.spectrum;
    return [drawing, { id: 'spectrum', minH: minHeight('graph'), anchor: ewAnchor(16, 'spectrum'), render: (w, h, ts) => <SpectrumDrawing w={w} h={h} ts={ts} s={sp} /> }];
  }
  const sc = scene.scope;
  return [
    drawing,
    {
      id: 'scope',
      minH: SCOPE_MIN_H_16,
      anchor: ewAnchor(16, 'scope'),
      render: (w, h, ts) => (
        <ScopePanel
          w={w}
          h={h}
          ts={ts}
          traces={[{ id: 'rail', label: sc.channel, samples: sc.samples, voltsPerDiv: sc.voltsPerDiv, zeroDiv: 0, ink: 'a' }]}
          timePerDiv={sc.timePerDiv}
          caption={sc.caption}
          note={sc.note}
        />
      ),
    },
  ];
}

/** figure.key order: RECT, C1, LOAD, SUPPLY, REG, REF, sawtooth trace, P-P, heat mark, CH1 and CLIP, SPECTRUM
 *  curve, NOISE FLOOR curve, the shading the band words name (review WK2-C-16-05). */
const KEY_CELLS_16: readonly KeyCell[] = [
  { ...keySwatch('block'), letter: 'RECT', letterColor: INK.print },
  keySwatch('capacitor_polar'),
  { ...keySwatch('block'), letter: 'LOAD', letterColor: INK.print },
  keySwatch('supply'),
  keySwatch('regulator'),
  keySwatch('reference'),
  panelSwatch('trace_a'),
  { swatch: <Group />, letter: 'P-P', letterColor: INK.dim },
  keySwatch('over'),
  keySwatch('probe_scope'),
  panelSwatch('curve_a'),
  panelSwatch('curve_b'),
  panelSwatch('band'),
];

export const BENCH_16: LessonBench = {
  lesson: LESSON_16,
  start: START_16,
  controls: CONTROLS_16,
  keyCells: KEY_CELLS_16,
  view: (v) => {
    const m = model16(v);
    return { states: m.states, bezel: m.bezel, summary: m.summary, keyHere: m.keyHere, panels: panels16(m.scene) };
  },
};
