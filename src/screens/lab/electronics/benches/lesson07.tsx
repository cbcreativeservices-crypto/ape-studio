/**
 * Electronics Workbench lab, Lesson 7 (signal tracing): the bench. It only DRAWS the scene that lesson07Model.ts
 * builds; every number, word and decision is the model's (test/electronicsBenchBPass2_20261214 holds this file to no
 * `Math.`, no engine import and no number formatting). Builder BENCH-B, 2026-12-14 (pass 2).
 *
 * Two panels (lesson07Layout.ts places everything):
 *   'drawing' (`ew.07.drawing`)  the chain (kit BlocksPanel: G, ATTEN, GAIN on 9 V, OUTPUT, TP1 to
 *                                TP4, the probe on its test point, the stage FOUND IT names lit; the fault is never
 *                                drawn), the LEVEL row under it (what the healthy chain should read at each test
 *                                point with the present TOOL), then the instrument TOOL names (kit ScopePanel or
 *                                kit MeterPanel). Two canvases; the level row is words only.
 *   'record' (`ew.07.record`)    the RECORD, a plain React Native panel (no canvas): TP, TOOL, SHOULD READ, READS
 *                                for every reading of the present job, newest first.
 * The KEY's marks are the kits' own swatches, the same marks the drawing uses.
 */
import { StyleSheet, Text, View } from 'react-native';
import { Circle, Group, Line, RoundedRect, vec } from '@shopify/react-native-skia';
import { fitValue } from '../../../../theme/legibility';
import { colors, fonts } from '../../../../theme/tokens';
import { INK } from '../../grounding/art/sharedB/parts';
import { BlocksPanel } from '../art/panels/BlocksPanel';
import { MeterPanel } from '../art/panels/MeterPanel';
import { ScopePanel } from '../art/panels/ScopePanel';
import { PANEL_INK, PanelWords, panelSwatch } from '../art/panels/swatches';
import type { BenchPanel, KeyCell, LessonBench } from '../bench/benchTypes';
import { LESSON_07 } from '../data/lesson07';
import { ewAnchor } from '../pages/lessonParts';
import { RECORD_BORDER_07, RECORD_COLS_07, RECORD_HEAD_07, RECORD_MIN_H_07, chain07, drawingHeights07, drawingMinH07, levelWords07, recordLines07 } from './lesson07Layout';
import { CONTROLS_07, START_07, model07, settle07, type Scene07 } from './lesson07Model';

/** Shares of the stage: the drawing 4, the record 1 (each lifted to its least height first). */
const DRAWING_FLEX = 4;
const RECORD_FLEX = 1;

const blockCell = (letter: string, letterColor: string = INK.print): KeyCell => ({ ...panelSwatch('block'), letter, letterColor });

/** One per line of LESSON_07.figure.key, in order. */
const KEY_CELLS_07: readonly KeyCell[] = [
  blockCell('G'),
  panelSwatch('block'),
  panelSwatch('signal_path'),
  panelSwatch('tap'),
  { swatch: null, letter: 'V', letterColor: INK.dim },
  blockCell('9 V', INK.dim),
  panelSwatch('block_lit'),
  // the probe as the chain draws it: the amber test point dot, the metal tip and the amber handle below it
  {
    swatch: (
      <Group>
        <Line p1={vec(0, 3)} p2={vec(24, 3)} color={PANEL_INK.signal} strokeWidth={1.2} />
        <Circle cx={12} cy={3} r={1.8} color={PANEL_INK.probe} />
        <Line p1={vec(12, 5)} p2={vec(12, 7)} color="#c8ccd4" strokeWidth={1} />
        <RoundedRect x={10.5} y={7} width={3} height={5} r={1.5} color={PANEL_INK.probe} />
      </Group>
    ),
  },
  panelSwatch('division'),
  panelSwatch('zero_marker'),
  panelSwatch('trace_a'),
  panelSwatch('meter_dial'),
];

function drawingPanel(s: Scene07): BenchPanel {
  const c = chain07(s);
  return {
    id: 'drawing',
    flex: DRAWING_FLEX,
    minH: drawingMinH07(s.tool),
    anchor: ewAnchor(LESSON_07.num, 'drawing'),
    render: (w, h, ts) => {
      const hs = drawingHeights07(s.tool, h, ts);
      const level = levelWords07(s, w, hs.blocks, ts);
      const sp = s.scopePanel;
      const mp = s.meterPanel;
      return (
        <View style={{ width: w, height: h }}>
          <BlocksPanel w={w} h={hs.blocks} ts={ts} blocks={c.blocks} taps={c.taps} active={c.active} probeAt={c.probeAt} />
          <View style={{ width: w, height: hs.level }} pointerEvents="none">
            <PanelWords labels={level.labels} color={() => INK.dim} />
          </View>
          {sp ? <ScopePanel w={w} h={hs.tool} ts={ts} traces={sp.traces} timePerDiv={sp.timePerDiv} caption={sp.caption} /> : null}
          {mp ? <MeterPanel w={w} h={hs.tool} ts={ts} mode={mp.mode} display={mp.display} sub={mp.sub} redJack={mp.redJack} refused={mp.refused} beep={mp.beep} /> : null}
        </View>
      );
    },
  };
}

/** The RECORD: a heading line, then the readings newest first, as many as fit. */
function Record({ w, h, ts, s }: { w: number; h: number; ts: number; s: Scene07 }) {
  const r = recordLines07(s.record, h, ts);
  const t = { fontSize: r.fs, lineHeight: r.lineH };
  return (
    <View style={[styles.record, { width: w, height: h, paddingHorizontal: r.pad, paddingVertical: r.pad }]} pointerEvents="none">
      <View style={styles.row}>
        <Text allowFontScaling={false} style={[styles.head, t, styles.cTp]}>{RECORD_HEAD_07.tp}</Text>
        <Text allowFontScaling={false} style={[styles.head, t, styles.cTool]}>{RECORD_HEAD_07.tool}</Text>
        <Text allowFontScaling={false} style={[styles.head, t, styles.cNum]}>{RECORD_HEAD_07.predicted}</Text>
        <Text allowFontScaling={false} style={[styles.head, t, styles.cNum]}>{RECORD_HEAD_07.read}</Text>
      </View>
      {r.lines.map((l) => (
        <View key={l.key} style={styles.row}>
          <Text allowFontScaling={false} style={[styles.cell, t, styles.cTp]}>{l.tp}</Text>
          <Text allowFontScaling={false} {...fitValue(r.fs)} style={[styles.cell, t, styles.cTool]}>
            {l.tool}
          </Text>
          <Text allowFontScaling={false} {...fitValue(r.fs)} style={[styles.num, t, styles.cNum]}>
            {l.predicted}
          </Text>
          <Text allowFontScaling={false} {...fitValue(r.fs)} style={[styles.num, t, styles.cNum]}>
            {l.read}
          </Text>
        </View>
      ))}
      {r.hidden ? <Text allowFontScaling={false} style={[styles.head, t]}>{r.hidden}</Text> : null}
    </View>
  );
}

function recordPanel(s: Scene07): BenchPanel {
  return { id: 'record', flex: RECORD_FLEX, minH: RECORD_MIN_H_07, anchor: ewAnchor(LESSON_07.num, 'record'), render: (w, h, ts) => <Record w={w} h={h} ts={ts} s={s} /> };
}

export const BENCH_07: LessonBench = {
  lesson: LESSON_07,
  start: START_07,
  controls: CONTROLS_07,
  settle: settle07,
  keyCells: KEY_CELLS_07,
  view: (v) => {
    const m = model07(v);
    return { states: m.states, ...(m.refused ? { refused: true } : null), bezel: m.bezel, summary: m.summary, keyHere: m.keyHere, panels: [drawingPanel(m.scene), recordPanel(m.scene)] };
  },
};

const styles = StyleSheet.create({
  record: { borderRadius: 6, borderWidth: RECORD_BORDER_07, borderColor: '#2a2d34', backgroundColor: '#101216', overflow: 'hidden' },
  row: { flexDirection: 'row' },
  head: { fontFamily: fonts.oswaldMedium, color: colors.amber, letterSpacing: 0.4 },
  cell: { fontFamily: fonts.oswaldMedium, color: INK.print, letterSpacing: 0.4 },
  num: { fontFamily: fonts.mono, color: INK.print },
  cTp: { flex: RECORD_COLS_07.tp },
  cTool: { flex: RECORD_COLS_07.tool },
  cNum: { flex: RECORD_COLS_07.read, textAlign: 'right' },
});
