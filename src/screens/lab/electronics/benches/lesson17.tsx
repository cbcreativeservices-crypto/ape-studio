/**
 * Electronics Workbench lab — Lesson 17 ("the analog / digital boundary"): the DRAWING half. Builder BENCH-D2
 * (TAG BENCHD2), pass 2, 2026-12-14.
 *
 * This file decides nothing: `view` returns benches/lesson17Model.ts model17's states, bezel, summary and keyHere
 * UNCHANGED and turns its `scene` into panels (rule E3: at most three):
 *   SAMPLING view  1. 'drawing' (ew.17.drawing): the kit GraphPanel, the test signal going in (dashed), the sample
 *                     dots and the FS lines, and the wave rebuilt from the samples (solid) (benches/lesson17Layout.ts
 *                     samplingGraph);
 *                  2. with LEVEL TOO HOT only: a second GraphPanel, the same samples turned down afterward;
 *                  3. 'cards' (ew.17.cards): the symptom card, kept on screen and dimmed (it works in BLOCKS).
 *   BLOCKS view    1. 'drawing' (ew.17.drawing): the kit BlocksPanel, the signal chain IN to OUT with its test
 *                     points (AAF marked BYPASSED with FILTER OUT, ADC marked OVER past full scale);
 *                  2. the clock strip: CLK and the line it drives to both converters' clock inputs, with TP3;
 *                  3. 'cards' (ew.17.cards): the symptom card, live.
 *   After a right pick the answered block is lit and the probe touches its test point.
 * The symptom card is a plain React Native panel (words only, no canvas).
 * The KEY: one cell per figure.key line, each the SAME mark the drawing uses (kit panelSwatch, and the drawn dot and
 * FS line exactly as lesson17Layout draws them).
 * No Math, no engine import, no number formatting here (test/electronicsBenchD2Pass2_20261214 ratchet).
 */
import { StyleSheet, Text, View } from 'react-native';
import { Group, Line, Path, vec } from '@shopify/react-native-skia';
import { colors, fonts } from '../../../../theme/tokens';
import { INK, mk } from '../../grounding/art/sharedB/parts';
import { BlocksPanel } from '../art/panels/BlocksPanel';
import { GraphPanel } from '../art/panels/GraphPanel';
import { minHeight } from '../art/panels/geometry';
import { inkOf, panelSwatch } from '../art/panels/swatches';
import type { BenchPanel, KeyCell, LessonBench } from '../bench/benchTypes';
import { LESSON_17 } from '../data/lesson17';
import { ewAnchor } from '../pages/lessonParts';
import { CARD_MIN_H_17, CLOCK_MIN_H_17, GRAPH_MIN_H_17, samplingGraph, samplingGraphIds } from './lesson17Layout';
import { CONTROLS_17, START_17, model17, settle17, type Card17, type Scene17, type Strip17 } from './lesson17Model';

/** Shares of the drawing's height: a graph or the chain 2, the clock strip and the card 1. */
const MAIN_FLEX = 2;
const SIDE_FLEX = 1;

/** The symptom card: its heading, the symptom, the readings it quotes, the last pick's result, how to start again. */
function SymptomCard({ w, h, ts, card }: { w: number; h: number; ts: number; card: Card17 }) {
  const f = (n: number) => ({ fontSize: n * ts, lineHeight: n * ts * 1.3 });
  return (
    <View style={[styles.card, { width: w, height: h, padding: 6 * ts }, !card.active && styles.dim]} pointerEvents="none">
      <Text allowFontScaling={false} style={[styles.head, f(10)]}>{card.head}</Text>
      <Text allowFontScaling={false} style={[styles.text, f(11)]}>{card.text}</Text>
      {card.evidenceLine ? <Text allowFontScaling={false} style={[styles.evidence, f(10)]}>{card.evidenceLine}</Text> : null}
      {card.resultLine ? <Text allowFontScaling={false} style={[styles.result, f(10)]}>{card.resultLine}</Text> : null}
      {card.againLine ? <Text allowFontScaling={false} style={[styles.text, f(10)]}>{card.againLine}</Text> : null}
    </View>
  );
}

function stripPanel(id: string, strip: Strip17, flex: number, minH: number, anchor?: `${string}.${string}`): BenchPanel {
  return {
    id,
    flex,
    minH,
    ...(anchor ? { anchor } : {}),
    render: (w, h, ts) => <BlocksPanel w={w} h={h} ts={ts} blocks={strip.blocks} taps={strip.taps} active={strip.active} probeAt={strip.probeAt ?? undefined} />,
  };
}

/** The drawing for one scene. */
export function panels17(scene: Scene17): BenchPanel[] {
  const card: BenchPanel = { id: 'cards', minH: CARD_MIN_H_17, flex: SIDE_FLEX, anchor: ewAnchor(17, 'cards'), render: (w, h, ts) => <SymptomCard w={w} h={h} ts={ts} card={scene.card} /> };
  if (scene.view === 'blocks') {
    return [stripPanel('drawing', scene.chain, MAIN_FLEX, minHeight('blocks'), ewAnchor(17, 'drawing')), stripPanel('clock', scene.clockStrip, SIDE_FLEX, CLOCK_MIN_H_17), card];
  }
  const graphs: BenchPanel[] = samplingGraphIds(scene).map((gid, i) => ({
    id: gid,
    flex: MAIN_FLEX,
    minH: GRAPH_MIN_H_17,
    ...(i === 0 ? { anchor: ewAnchor(17, 'drawing') } : {}),
    render: (w, h, ts) => {
      const g = samplingGraph(scene, gid, w, h, ts);
      return <GraphPanel w={w} h={h} ts={ts} x={g.x} y={g.y} curves={g.curves} title={g.title} />;
    },
  }));
  return [...graphs, card];
}

/** A block of the chain, with its short name on it. */
const blockCell = (letter: string): KeyCell => ({ ...panelSwatch('block'), letter, letterColor: INK.print });

/** figure.key order: IN, AAF, ADC, CLK, DSP, DAC, REC, OUT, TP, dashed line, dots, solid line, FS lines, OVER. */
const KEY_CELLS_17: readonly KeyCell[] = [
  blockCell('IN'),
  blockCell('AAF'),
  blockCell('ADC'),
  blockCell('CLK'),
  blockCell('DSP'),
  blockCell('DAC'),
  blockCell('REC'),
  blockCell('OUT'),
  panelSwatch('tap'),
  panelSwatch('curve_a', { dashed: true }),
  // the sample dot as the graph draws it: a diamond outline in curve b's ink
  { swatch: <Path path={mk('M12 3 L15 6 L12 9 L9 6 Z')} style="stroke" strokeWidth={1.3} strokeJoin="round" color={inkOf('b')} /> },
  panelSwatch('curve_c'),
  // the FS line as the graph draws it: a straight rule in curve b's ink
  {
    swatch: (
      <Group>
        <Line p1={vec(1, 6)} p2={vec(23, 6)} color={inkOf('b')} strokeWidth={1.3} />
      </Group>
    ),
  },
  // OVER as the chain draws it: the word under ADC on its block, in the block's sub-word ink
  { ...panelSwatch('block'), letter: 'OVER', letterColor: INK.dim },
];

export const BENCH_17: LessonBench = {
  lesson: LESSON_17,
  start: START_17,
  controls: CONTROLS_17,
  settle: settle17,
  keyCells: KEY_CELLS_17,
  view: (v) => {
    const m = model17(v);
    return { states: m.states, bezel: m.bezel, summary: m.summary, keyHere: m.keyHere, panels: panels17(m.scene) };
  },
};

const styles = StyleSheet.create({
  card: { borderRadius: 6, borderWidth: 1, borderColor: colors.amber, backgroundColor: '#101216', justifyContent: 'center' },
  dim: { opacity: 0.4 },
  head: { fontFamily: fonts.oswaldMedium, color: colors.amber, letterSpacing: 0.6 },
  text: { fontFamily: fonts.barlowMedium, color: INK.print },
  evidence: { fontFamily: fonts.mono, color: INK.print },
  result: { fontFamily: fonts.oswaldMedium, color: INK.dim, letterSpacing: 0.4 },
});
