/**
 * Electronics Workbench lab, Lesson 3 (Ohm's law, power and ratings): the bench. It only DRAWS the scene that
 * lesson03Model.ts builds; every number, word and decision is the model's (test/electronicsBenchAPass2 holds this
 * file to no `Math.`, no engine import and no number formatting).
 *
 * One drawing panel, `ew.03.drawing`: the supply's FACE as a strip along its top in both views (lesson03Layout.ts:
 * SET, the CV and CC lamps, the LIMIT knob and its words, the output posts, OUTPUT, and in CC what the load would
 * draw), and under it, by VIEW:
 *   CIRCUIT      the schematic kit's Sheet (scene.sheet): the bench supply wired to R1 with its value and rating,
 *                the output voltage, the current arrows, R1 drawn hot with the words OVER RATING when it is;
 *   COLOR BANDS  art/resistorBands (scene.closeUp): the resistor close up at its true size, each band named.
 * The KEY's marks are the kits' own swatches and the face's own lamp words and knob.
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { Canvas, Circle, Group, Line, vec } from '@shopify/react-native-skia';
import { INK, Lbl } from '../../grounding/art/sharedB/parts';
import { BandsPanel } from '../art/resistorBands/scene';
import { MIN_H as BANDS_MIN_H } from '../art/resistorBands/geometry';
import { bandsSwatch } from '../art/resistorBands/swatches';
import { TEXT_SLACK } from '../art/schematic/geometry';
import { SchematicPanel } from '../art/schematic/SchematicPanel';
import { SCH, keySwatch } from '../art/schematic/symbols';
import type { BenchPanel, KeyCell, LessonBench } from '../bench/benchTypes';
import { LESSON_03 } from '../data/lesson03';
import { ewAnchor } from '../pages/lessonParts';
import { FACE_H, faceLayout, type FaceInput } from './lesson03Layout';
import { CONTROLS_03, SHEET_MIN_H_03, START_03, model03, type Scene03 } from './lesson03Model';

/** The drawing's least height under the face (px at text scale 1): the larger of the close up's and the schematic's
 *  true least heights at 338 wide, so the panel never changes size when VIEW changes. */
const BELOW_MIN_H = SHEET_MIN_H_03 > BANDS_MIN_H ? SHEET_MIN_H_03 : BANDS_MIN_H;
const LBL_CENTER = 0.045;
const FACE_INK = { plate: '#1a1c21', edge: '#3a3e47', knob: '#2c2f36', pointer: INK.print, lampOff: '#4a4e57', postRed: SCH.postRed, postBlack: SCH.postBlack } as const;

/** The LIMIT knob, as the face draws it, for the KEY. */
const KNOB_SWATCH = (
  <Group>
    <Circle cx={12} cy={6} r={5.2} color={FACE_INK.knob} />
    <Circle cx={12} cy={6} r={5.2} style="stroke" strokeWidth={0.8} color={FACE_INK.edge} />
    <Line p1={vec(13.4, 4.6)} p2={vec(15.6, 2.4)} strokeWidth={1.2} strokeCap="round" color={FACE_INK.pointer} />
  </Group>
);

/** One per line of LESSON_03.figure.key, in order. */
const KEY_CELLS_03: readonly KeyCell[] = [
  { swatch: null, letter: '+ −', letterColor: INK.print },
  keySwatch('resistor'),
  { swatch: null, letter: 'CV', letterColor: INK.print },
  { swatch: null, letter: 'CC', letterColor: INK.print },
  { swatch: KNOB_SWATCH },
  keySwatch('over'),
  keySwatch('current_arrow'),
  keySwatch('reference'),
  keySwatch('tag_volts'),
  bandsSwatch('digits'),
  bandsSwatch('multiplier'),
  bandsSwatch('tolerance'),
];

function SupplyFace({ w, h, ts, face }: { w: number; h: number; ts: number; face: FaceInput }) {
  const L = useMemo(() => faceLayout(face, w, h, ts), [face, w, h, ts]);
  return (
    <View style={{ width: w, height: h }} pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants">
      <Canvas style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}>
        <Line p1={vec(0, h - 0.5)} p2={vec(w, h - 0.5)} strokeWidth={1} color={FACE_INK.edge} />
        {L.lamps.map((l) =>
          l.lit ? (
            <Circle key={l.id} cx={l.x} cy={l.y} r={l.r} color={SCH.lit} />
          ) : (
            <Circle key={l.id} cx={l.x} cy={l.y} r={l.r * 0.8} style="stroke" strokeWidth={l.r * 0.3} color={FACE_INK.lampOff} />
          ),
        )}
        <Circle cx={L.knob.x} cy={L.knob.y} r={L.knob.r} color={FACE_INK.knob} />
        <Circle cx={L.knob.x} cy={L.knob.y} r={L.knob.r} style="stroke" strokeWidth={ts} color={FACE_INK.edge} />
        <Line p1={vec(L.knob.p0.x, L.knob.p0.y)} p2={vec(L.knob.p1.x, L.knob.p1.y)} strokeWidth={1.6 * ts} strokeCap="round" color={FACE_INK.pointer} />
        {L.posts.map((p) => (
          <Group key={p.sign}>
            <Circle cx={p.x} cy={p.y} r={p.r} color={p.sign === '+' ? FACE_INK.postRed : FACE_INK.postBlack} />
            <Circle cx={p.x} cy={p.y} r={p.r} style="stroke" strokeWidth={ts} color={FACE_INK.edge} />
          </Group>
        ))}
      </Canvas>
      {L.posts.map((p) => (
        <Lbl key={`s${p.sign}`} x={p.x} y={p.y + LBL_CENTER * 11 * ts} fs={11 * ts} width={p.r * 2 + TEXT_SLACK * ts} color={INK.print}>
          {p.sign}
        </Lbl>
      ))}
      {L.words.map((wd) => (
        <Lbl key={wd.id} x={wd.x + wd.w / 2} y={wd.y + wd.h / 2 + LBL_CENTER * wd.fs} fs={wd.fs} width={wd.w + TEXT_SLACK * ts} color={wd.bright ? INK.print : INK.faint}>
          {wd.text}
        </Lbl>
      ))}
    </View>
  );
}

function drawingPanel(s: Scene03): BenchPanel {
  return {
    id: 'drawing',
    minH: FACE_H + BELOW_MIN_H,
    anchor: ewAnchor(LESSON_03.num, 'drawing'),
    render: (w, h, ts) => {
      const fh = FACE_H * ts;
      const below = h - fh;
      return (
        <View style={{ width: w, height: h }}>
          <SupplyFace w={w} h={fh} ts={ts} face={s.face} />
          {s.view === 'bands' ? <BandsPanel w={w} h={below} ts={ts} input={s.closeUp} /> : <SchematicPanel w={w} h={below} ts={ts} sheet={s.sheet} />}
        </View>
      );
    },
  };
}

export const BENCH_03: LessonBench = {
  lesson: LESSON_03,
  start: START_03,
  controls: CONTROLS_03,
  keyCells: KEY_CELLS_03,
  view: (v) => {
    const m = model03(v);
    return { states: m.states, ...(m.refused ? { refused: true } : null), bezel: m.bezel, summary: m.summary, keyHere: m.keyHere, panels: [drawingPanel(m.scene)] };
  },
};
