/**
 * Electronics Workbench lab, Lesson 8 (potentiometers and loading): the bench. It only DRAWS the panels that
 * lesson08Model.ts builds; every number, word and decision is the model's (test/electronicsBenchC1Pass2 holds this
 * file, lesson09.tsx and lesson10.tsx to no `Math.`, no engine import and no number formatting).
 *
 * Panels, top to bottom (the model's `scene.panels`):
 *   WITH POT  the schematic (`ew.08.drawing`: source, RS, the potentiometer upright with its wiper on the right, RL,
 *             OUT, REF; a lost wiper contact is the wiper's lead drawn broken), then the taper graph (LINEAR solid,
 *             LOG dashed, the marker at WIPER, the DIRTY WIPER spots as shaded bands, drawn again by BandEdges
 *             evenly shaded with both edges lined, as the KEY swatch shows them: FX3, WK-B-8-01);
 *   DIRECT    the schematic only (the source straight into the load).
 * `panelsOf` is the one mapping from the group's panel plans to the art kits; Lessons 9 and 10 use it too.
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { Canvas, Group, Line, Rect, vec } from '@shopify/react-native-skia';
import { GraphPanel } from '../art/panels/GraphPanel';
import { STROKE, graphLayout } from '../art/panels/geometry';
import { ScopePanel } from '../art/panels/ScopePanel';
import { panelSwatch } from '../art/panels/swatches';
import { SchematicPanel } from '../art/schematic/SchematicPanel';
import { keySwatch } from '../art/schematic/symbols';
import type { BenchPanel, KeyCell, LessonBench } from '../bench/benchTypes';
import { LESSON_08 } from '../data/lesson08';
import { ewAnchor } from '../pages/lessonParts';
import { CONTROLS_08, START_08, model08, type GraphSpec, type PanelPlan } from './lesson08Model';

/** The band's shade laid over the kit's own (the two add up), and its edges: the KEY swatch's edge color. */
const BAND_FILL = 'rgba(111,168,255,0.12)';
const BAND_EDGE = 'rgba(111,168,255,0.5)';

/** The graph's bands drawn again over the plot (GraphSpec.bandEdges): one even shade and a line at each edge, at the
 *  places the kit's own layout gives them (graphLayout with the panel's same title, marker words, bands and end labels). */
function BandEdges({ w, h, ts, g }: { w: number; h: number; ts: number; g: GraphSpec }) {
  const L = useMemo(
    () => graphLayout(w, h, ts, { x: g.x, y: g.y }, { title: g.title, markerText: g.marker?.label, bands: g.bands, curves: g.curves.slice(0, 3).map((c) => ({ label: c.label, ink: c.ink })) }),
    [w, h, ts, g],
  );
  const p = L.plot;
  const sw = STROKE.grid * ts;
  return (
    <Canvas style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}>
      {L.bands.map((b) => (
        <Group key={`be${b.i}`}>
          <Rect x={b.x0} y={p.y} width={b.x1 - b.x0} height={p.h} color={BAND_FILL} />
          <Line p1={vec(b.x0, p.y)} p2={vec(b.x0, p.y + p.h)} color={BAND_EDGE} strokeWidth={sw} />
          <Line p1={vec(b.x1, p.y)} p2={vec(b.x1, p.y + p.h)} color={BAND_EDGE} strokeWidth={sw} />
        </Group>
      ))}
    </Canvas>
  );
}

function graphOf(w: number, h: number, ts: number, g: GraphSpec) {
  const panel = <GraphPanel w={w} h={h} ts={ts} x={g.x} y={g.y} curves={g.curves} marker={g.marker} bands={g.bands} title={g.title} />;
  if (!g.bandEdges || !g.bands?.length) return panel;
  return (
    <View style={{ width: w, height: h }} pointerEvents="none">
      {panel}
      <BandEdges w={w} h={h} ts={ts} g={g} />
    </View>
  );
}

/** The art kit for each of the model's panel plans, at the size the stage gives it. */
export function panelsOf(num: number, plans: readonly PanelPlan[]): BenchPanel[] {
  return plans.map((p) => ({
    id: p.id,
    flex: p.flex,
    minH: p.minH,
    ...(p.anchor ? { anchor: ewAnchor(num, p.anchor) } : null),
    render: (w: number, h: number, ts: number) =>
      p.art === 'schematic' ? (
        <SchematicPanel w={w} h={h} ts={ts} sheet={p.sheet} />
      ) : p.art === 'graph' ? (
        graphOf(w, h, ts, p.graph)
      ) : (
        <ScopePanel w={w} h={h} ts={ts} traces={p.scope.traces} timePerDiv={p.scope.timePerDiv} caption={p.scope.caption} note={p.scope.note} />
      ),
  }));
}

/** One per line of LESSON_08.figure.key, in order (the same marks the drawing uses). */
const KEY_CELLS_08: readonly KeyCell[] = [
  keySwatch('source_ac'),
  keySwatch('resistor'),
  keySwatch('pot'),
  keySwatch('resistor'),
  keySwatch('terminal'),
  keySwatch('reference'),
  panelSwatch('curve_a'),
  panelSwatch('curve_b', { dashed: true }),
  keySwatch('broken_wire'),
  panelSwatch('band'),
  panelSwatch('marker_dot'),
];

export const BENCH_08: LessonBench = {
  lesson: LESSON_08,
  start: START_08,
  controls: CONTROLS_08,
  initialParam: 'wiper',
  keyCells: KEY_CELLS_08,
  view: (v) => {
    const m = model08(v);
    return { states: m.states, bezel: m.bezel, summary: m.summary, keyHere: m.keyHere, panels: panelsOf(LESSON_08.num, m.scene.panels) };
  },
};
