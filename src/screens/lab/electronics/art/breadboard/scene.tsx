/**
 * Electronics Workbench lab: THE BREADBOARD PANEL (Lesson 2's BREADBOARD view). Skia paints what geometry.ts
 * `boardLayout` returns; every word is RN Text over the canvas (sharedB Lbl, never under 9 pt). Static: nothing
 * moves. Painted in this order: the source box and its leads, the board body and the center gap, the rail
 * stripes (broken at the split), the holes, the outlined rows, the jumpers (each its own straight lane, a dark
 * rim under the insulation), the missing jumper (dashed amber, the schematic kit's missing-wire ink), the switch,
 * the resistor with its bands, the current chevrons, the red crosses where the loop is open.
 *
 * Not accessible itself: the bench gives the picture its words (the model's summary).
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { Canvas, DashPathEffect, Group, Line, Path, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { Chevron, INK, Lbl } from '../../../grounding/art/sharedB/parts';
import { TEXT_SLACK } from '../schematic/geometry';
import { FaultBadge, SCH, pathOf } from '../schematic/symbols';
import { BAND_INK, BODY_EDGE, BODY_INK } from '../resistorBands/geometry';
import { boardLayout, type BbBoard, type BbLabel } from './geometry';

/** Board materials: a light gray plastic body with dark holes; red and blue rail lines as printed on real boards. */
export const BOARD_INK = {
  body: '#d4d6db',
  edge: '#9ea2aa',
  groove: '#b3b6bd',
  hole: '#2a2c31',
  stripePlus: '#d2342a',
  stripeMinus: '#2f62c8',
  outline: INK.orange,
  srcBody: '#23262d',
  srcEdge: '#5a5f69',
  leadRed: '#d2342a',
  leadBlack: '#1b1c20',
  jumperRed: '#d2342a',
  jumperBlack: '#26282e',
  rim: '#0b0c0f',
  switchBody: '#2c2f36',
  switchKnob: '#c9ccd3',
  copper: '#b9bcc2',
} as const;

/** Words on the light board are dark; words on the dark glass are light; the open-point words are red-orange. */
const TONE_INK: Record<BbLabel['tone'], string> = { board: '#1b1c20', glass: INK.print, fault: INK.red };
const LBL_CENTER = 0.045;

export function BreadboardPanel({ w, h, ts, board }: { w: number; h: number; ts: number; board: BbBoard }) {
  const L = useMemo(() => boardLayout(board, w, h, ts), [board, w, h, ts]);
  const sw = Math.max(1, L.p * 0.06);
  return (
    <View style={{ width: w, height: h }} pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants">
      <Canvas style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}>
        {/* the source, off the board's left edge */}
        <RoundedRect x={L.source.box.x} y={L.source.box.y} width={L.source.box.w} height={L.source.box.h} r={L.p * 0.25} color={BOARD_INK.srcBody} />
        <RoundedRect x={L.source.box.x} y={L.source.box.y} width={L.source.box.w} height={L.source.box.h} r={L.p * 0.25} style="stroke" strokeWidth={sw} color={BOARD_INK.srcEdge} />
        {/* the board body and its center gap */}
        <RoundedRect x={L.body.x} y={L.body.y} width={L.body.w} height={L.body.h} r={L.p * 0.3} color={BOARD_INK.body} />
        <RoundedRect x={L.body.x} y={L.body.y} width={L.body.w} height={L.body.h} r={L.p * 0.3} style="stroke" strokeWidth={sw} color={BOARD_INK.edge} />
        <Rect x={L.groove.x} y={L.groove.y} width={L.groove.w} height={L.groove.h} color={BOARD_INK.groove} />
        {/* rail lines, broken where the rails are split */}
        {L.stripes.map((s, i) => (
          <Line key={`s${i}`} p1={vec(s.x0, s.y)} p2={vec(s.x1, s.y)} strokeWidth={Math.max(1.2, L.p * 0.1)} color={s.rail === 'plus' ? BOARD_INK.stripePlus : BOARD_INK.stripeMinus} />
        ))}
        {L.holes.map((ho, i) => (
          <Rect key={`h${i}`} x={ho.x - ho.s / 2} y={ho.y - ho.s / 2} width={ho.s} height={ho.s} color={BOARD_INK.hole} />
        ))}
        {/* two rows that should be one node: an outline round each */}
        {L.outlines.map((r, i) => (
          <RoundedRect key={`o${i}`} x={r.x} y={r.y} width={r.w} height={r.h} r={L.p * 0.2} style="stroke" strokeWidth={Math.max(1.4, L.p * 0.09)} color={BOARD_INK.outline} />
        ))}
        {/* the source's leads into the rails */}
        {[
          { s: L.source.plus, c: BOARD_INK.leadRed },
          { s: L.source.minus, c: BOARD_INK.leadBlack },
        ].map(({ s, c }, i) => (
          <Group key={`l${i}`}>
            <Line p1={vec(s.a.x, s.a.y)} p2={vec(s.b.x, s.b.y)} strokeWidth={s.w + 2} strokeCap="round" color={BOARD_INK.rim} />
            <Line p1={vec(s.a.x, s.a.y)} p2={vec(s.b.x, s.b.y)} strokeWidth={s.w} strokeCap="round" color={c} />
          </Group>
        ))}
        {/* jumpers: each a straight insulated wire in its own lane, bare ends in the holes */}
        {L.jumpers.map((j) => (
          <Group key={j.id}>
            <Line p1={vec(j.seg.a.x, j.seg.a.y)} p2={vec(j.seg.b.x, j.seg.b.y)} strokeWidth={j.seg.w + 2} strokeCap="round" color={BOARD_INK.rim} />
            <Line p1={vec(j.seg.a.x, j.seg.a.y)} p2={vec(j.seg.b.x, j.seg.b.y)} strokeWidth={j.seg.w} strokeCap="round" color={j.ink === 'red' ? BOARD_INK.jumperRed : BOARD_INK.jumperBlack} />
          </Group>
        ))}
        {L.missing ? (
          <Path path={pathOf(`M${L.missing.seg.a.x} ${L.missing.seg.a.y} L${L.missing.seg.b.x} ${L.missing.seg.b.y}`)} style="stroke" strokeWidth={L.missing.seg.w} strokeCap="butt" color={SCH.missing}>
            <DashPathEffect intervals={[L.p * 0.35, L.p * 0.25]} />
          </Path>
        ) : null}
        {/* the slide switch: body, legs, and the knob (left = open, right = closed) */}
        <RoundedRect x={L.switch.body.x} y={L.switch.body.y} width={L.switch.body.w} height={L.switch.body.h} r={L.p * 0.12} color={BOARD_INK.switchBody} />
        <RoundedRect x={L.switch.knob.x} y={L.switch.knob.y} width={L.switch.knob.w} height={L.switch.knob.h} r={L.p * 0.08} color={BOARD_INK.switchKnob} />
        {/* the resistor: leads, body, bands */}
        {L.resistor.leads.map((s, i) => (
          <Line key={`rl${i}`} p1={vec(s.a.x, s.a.y)} p2={vec(s.b.x, s.b.y)} strokeWidth={s.w} strokeCap="round" color={BOARD_INK.copper} />
        ))}
        <RoundedRect x={L.resistor.body.x} y={L.resistor.body.y} width={L.resistor.body.w} height={L.resistor.body.h} r={L.resistor.body.h / 2} color={BODY_INK} />
        {L.resistor.bands.map((b, i) => (
          <Rect key={`b${i}`} x={b.x} y={L.resistor.body.y} width={b.w} height={L.resistor.body.h} color={BAND_INK[b.band]} />
        ))}
        <RoundedRect x={L.resistor.body.x} y={L.resistor.body.y} width={L.resistor.body.w} height={L.resistor.body.h} r={L.resistor.body.h / 2} style="stroke" strokeWidth={Math.max(0.8, sw * 0.7)} color={BODY_EDGE} />
        {L.chevrons.map((c, i) => (
          <Chevron key={`c${i}`} x={c.x} y={c.y} a={c.a} k={c.k} color={SCH.current} />
        ))}
        {L.badges.map((b, i) => (
          <FaultBadge key={`f${i}`} x={b.x} y={b.y} r={L.badgeR} />
        ))}
      </Canvas>
      {L.labels.map((l) => (
        <Lbl key={l.id} x={l.x + l.w / 2} y={l.cy + LBL_CENTER * l.fs} fs={l.fs} width={l.w + TEXT_SLACK * ts} color={TONE_INK[l.tone]}>
          {l.text}
        </Lbl>
      ))}
    </View>
  );
}

export default BreadboardPanel;
