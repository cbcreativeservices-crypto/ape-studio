/**
 * Electronics Workbench lab, Lesson 18 drawings: HOW THEY LOOK (charter §2
 * layer 3). Skia paints what geometry.ts lays out; every word is React Native
 * Text over the canvas (FigLabels, never under 9 pt). Static: nothing moves.
 * No person, no hands, no temperatures, no seconds, no wall-power connector.
 *
 *   SolderFigure   the lesson's reference drawing with its KEY (FigureCanvas,
 *                  anchors ew.18.drawing and ew.18.key)
 *   CardDrawing    one card's drawing: a design box scaled to the column the
 *                  way FigureCanvas scales it, with no key of its own (the
 *                  lesson's KEY covers its symbols)
 */
import { useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { BlurMask, Canvas, Circle, Group, Line, LinearGradient, Oval, Path, RadialGradient, Rect, RoundedRect, rect, vec } from '@shopify/react-native-skia';
import { FigLabels, FigureCanvas } from '../../../grounding/pages/DecisionCards';
import { Body, Jacket, Knob, Led, MAT, Plate, Shadow, mkP } from '../../../grounding/art/sharedB/finish';
import {
  BAND_W,
  BODY_BANDS,
  CARD_A11Y,
  CARD_SPECS,
  CHIP,
  CONNECTORS,
  CUP_R,
  J,
  METER_JACKS,
  KEY_SWATCHES,
  MAIN_BOX,
  MAIN_CABLE,
  MAIN_EXTRACTOR,
  MAIN_JOINT,
  MAIN_PANELS,
  MAIN_SPEC,
  MAIN_STAND,
  MAIN_TS,
  MAIN_XLR,
  PINS,
  SETUP,
  TEST,
  TS_MM,
  bridgeBlob,
  coilD,
  cubicD,
  footFillet,
  joint,
  tsSpans,
  type CardId,
  type DrawingSpec,
  type JointVariant,
  type Leader,
  type StandGeom,
  type TsPlug,
  type XlrView,
} from './geometry';

/* ── materials ──────────────────────────────────────────────────────────── */

const COPPER = ['#f0aa72', '#c8783a', '#8a4a1c'] as const;
/** Lead-free solder: a dull, satin gray with no bright shine. */
const SOLDER = ['#b0b4ba', '#959aa2', '#7a7f88'] as const;
const FR4 = ['#a39a6c', '#8b8358', '#736c47'] as const;
const MASK = '#1f6e45';
const AIR = '#050608';
const TIN_ACROSS = ['#6b6f77', '#c9ccd2', '#f1f2f5', '#a3a7ae', '#5d626b'] as const;
const LEADER = '#b9bcc4';

/** A fixed scatter of fine grain for the dull solder surface (no randomness at run time). */
const GRAIN = (() => {
  const out: { x: number; y: number; d: boolean }[] = [];
  let s = 12345;
  const next = () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
  for (let i = 0; i < 260; i++) out.push({ x: 96 + next() * 110, y: 70 + next() * 84, d: next() > 0.5 });
  return out;
})();

function Leaders({ list }: { list: readonly Leader[] }) {
  return (
    <Group>
      {list.map((l, i) => (
        <Line key={i} p1={vec(l.x1, l.y1)} p2={vec(l.x2, l.y2)} color={LEADER} strokeWidth={0.6} strokeCap="round" />
      ))}
    </Group>
  );
}

/* ── the joint, cut away and seen from the side ─────────────────────────── */

function SolderFill({ d }: { d: string }) {
  const p = mkP(d);
  return (
    <Group>
      <Path path={p}>
        <LinearGradient start={vec(120, 78)} end={vec(170, 112)} colors={[...SOLDER]} />
      </Path>
      <Group clip={p}>
        {GRAIN.map((g, i) => (
          <Circle key={i} cx={g.x} cy={g.y} r={0.45} color={g.d ? 'rgba(40,44,50,0.28)' : 'rgba(235,238,242,0.22)'} />
        ))}
      </Group>
      <Path path={p} style="stroke" strokeWidth={0.5} color="#4a4e56" />
    </Group>
  );
}

function CopperRect({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <Group>
      <Rect x={x} y={y} width={w} height={h}>
        <LinearGradient start={vec(x, y)} end={vec(x, y + h)} colors={[...COPPER]} />
      </Rect>
      <Rect x={x} y={y} width={w} height={h} style="stroke" strokeWidth={0.35} color="#5a2c0c" />
    </Group>
  );
}

function JointArt({ v }: { v: JointVariant }) {
  const s = joint(v);
  const { lead } = s;
  const { axisY, r, x1 } = J.body;
  return (
    <Group>
      {/* the resistor body under the board and the lead bending into it */}
      <Path path={mkP(s.leadBelow)} style="stroke" strokeWidth={J.leadR * 2 + 0.8} strokeCap="butt" strokeJoin="round" color="#3a3d44" />
      <Path path={mkP(s.leadBelow)} style="stroke" strokeWidth={J.leadR * 2} strokeCap="butt" strokeJoin="round" color="#b9bdc4" />
      <Path path={mkP(s.leadBelow)} style="stroke" strokeWidth={1.4} strokeCap="butt" strokeJoin="round" color="rgba(255,255,255,0.55)" />
      <Shadow x={-30} y={axisY - r} w={x1 + 30} h={r * 2} r={r} blur={3} />
      <RoundedRect x={-30} y={axisY - r} width={x1 + 30} height={r * 2} r={r}>
        <LinearGradient start={vec(0, axisY - r)} end={vec(0, axisY + r)} colors={['#f3e6c4', '#d8c28e', '#a88f5c']} />
      </RoundedRect>
      {BODY_BANDS.map((b) => (
        <Rect key={b.x} x={b.x} y={axisY - r + 0.6} width={BAND_W} height={r * 2 - 1.2} color={b.ink} opacity={0.92} />
      ))}
      <RoundedRect x={-30} y={axisY - r} width={x1 + 30} height={r * 2} r={r} style="stroke" strokeWidth={0.7} color="#5c4a2a" />

      {/* the hole's air, the solder, then the cut board, its coat, the plating and the copper */}
      <Rect x={s.holeAir.x} y={s.holeAir.y} width={s.holeAir.w} height={s.holeAir.h} color={AIR} />
      {s.solder.map((d, i) => (
        <SolderFill key={i} d={d} />
      ))}
      {s.board.map((b, i) => (
        <Group key={i}>
          <Rect x={b.x} y={b.y} width={b.w} height={b.h}>
            <LinearGradient start={vec(0, b.y)} end={vec(0, b.y + b.h)} colors={[...FR4]} />
          </Rect>
          {/* the glass weave inside the board, seen cut */}
          {[0.25, 0.5, 0.75].map((t) => (
            <Line key={t} p1={vec(b.x, b.y + b.h * t)} p2={vec(b.x + b.w, b.y + b.h * t)} color="rgba(60,55,30,0.35)" strokeWidth={0.5} />
          ))}
        </Group>
      ))}
      {s.mask.map((m, i) => (
        <Rect key={i} x={m.x} y={m.y} width={m.w} height={m.h} color={MASK} />
      ))}
      {s.barrel.map((b, i) => (
        <CopperRect key={i} {...b} />
      ))}
      {s.padsBottom.map((b, i) => (
        <CopperRect key={i} {...b} />
      ))}
      {s.padsTop.map((b, i) => (
        <CopperRect key={i} {...b} />
      ))}
      {s.track.map((d, i) => (
        <Group key={i}>
          <Path path={mkP(d)}>
            <LinearGradient start={vec(0, J.boardTop - J.cu - J.lift)} end={vec(0, J.boardTop)} colors={[...COPPER]} />
          </Path>
          <Path path={mkP(d)} style="stroke" strokeWidth={0.35} color="#5a2c0c" />
        </Group>
      ))}
      {s.gaps.map((d, i) => (
        <Path key={i} path={mkP(d)} color={AIR} />
      ))}
      {s.crack ? <Path path={mkP(s.crack)} style="stroke" strokeWidth={0.8} strokeJoin="miter" color="#140a04" /> : null}

      {/* a ball sits on the lead; the lead passes through it (cut away) */}
      {s.ball ? (
        <Group>
          <Circle cx={s.ball.cx + 0.8} cy={s.ball.cy + 1.2} r={s.ball.r} color="rgba(0,0,0,0.45)">
            <BlurMask blur={1.4} style="normal" />
          </Circle>
          <SolderFill d={`M${s.ball.cx - s.ball.r} ${s.ball.cy} A${s.ball.r} ${s.ball.r} 0 1 0 ${s.ball.cx + s.ball.r} ${s.ball.cy} A${s.ball.r} ${s.ball.r} 0 1 0 ${s.ball.cx - s.ball.r} ${s.ball.cy} Z`} />
        </Group>
      ) : null}
      {/* the lead (a tinned round wire), its clipped end on top */}
      <RoundedRect x={lead.x} y={lead.y0} width={lead.w} height={J.boardBot - lead.y0 + 1} r={1.2}>
        <LinearGradient start={vec(lead.x, 0)} end={vec(lead.x + lead.w, 0)} colors={[...TIN_ACROSS]} />
      </RoundedRect>
      <RoundedRect x={lead.x} y={lead.y0} width={lead.w} height={J.boardBot - lead.y0 + 1} r={1.2} style="stroke" strokeWidth={0.45} color="#3a3d44" />
    </Group>
  );
}

/* ── a chip's row of leads, front view ──────────────────────────────────── */

function ChipArt() {
  const { body, leads, leadW, leadTop, padTop, padW, cu, board, bridge } = CHIP;
  return (
    <Group>
      <Rect x={board.x} y={board.y} width={board.w} height={board.h}>
        <LinearGradient start={vec(0, board.y)} end={vec(0, board.y + board.h)} colors={[...FR4]} />
      </Rect>
      <Rect x={board.x} y={board.y} width={board.w} height={1.6} color={MASK} />
      {leads.map((x, i) => (
        <CopperRect key={`p${i}`} x={x - padW / 2} y={padTop} w={padW} h={cu} />
      ))}
      <Shadow x={body.x} y={body.y} w={body.w} h={body.h} r={3} blur={3} />
      <RoundedRect x={body.x} y={body.y} width={body.w} height={body.h} r={3}>
        <LinearGradient start={vec(0, body.y)} end={vec(0, body.y + body.h)} colors={['#3a3c42', '#1d1e22', '#111215']} />
      </RoundedRect>
      <Line p1={vec(body.x + 3, body.y + 1)} p2={vec(body.x + body.w - 3, body.y + 1)} color="rgba(255,255,255,0.18)" strokeWidth={0.8} />
      <RoundedRect x={body.x} y={body.y} width={body.w} height={body.h} r={3} style="stroke" strokeWidth={0.8} color="#050506" />
      {leads.map((x, i) => (
        <Group key={`l${i}`}>
          <Rect x={x - leadW / 2} y={leadTop} width={leadW} height={padTop - leadTop}>
            <LinearGradient start={vec(x - leadW / 2, 0)} end={vec(x + leadW / 2, 0)} colors={[...TIN_ACROSS]} />
          </Rect>
          {/* the shoulder bend near the body and the foot bend near the pad */}
          <Rect x={x - leadW / 2} y={leadTop + 3} width={leadW} height={2} color="rgba(0,0,0,0.28)" />
          <Rect x={x - leadW / 2} y={padTop - 6} width={leadW} height={2} color="rgba(0,0,0,0.22)" />
          <Rect x={x - leadW / 2} y={leadTop} width={leadW} height={padTop - leadTop} style="stroke" strokeWidth={0.45} color="#3a3d44" />
          {i !== bridge[0] && i !== bridge[1] ? <SolderPlain d={footFillet(x)} /> : null}
        </Group>
      ))}
      <SolderPlain d={bridgeBlob()} />
    </Group>
  );
}

function SolderPlain({ d }: { d: string }) {
  const p = mkP(d);
  return (
    <Group>
      <Path path={p}>
        <LinearGradient start={vec(0, 100)} end={vec(0, 130)} colors={[...SOLDER]} />
      </Path>
      <Path path={p} style="stroke" strokeWidth={0.5} color="#4a4e56" />
    </Group>
  );
}

/* ── the XLR, rear (solder cups) and the printed front chart ────────────── */

function Cup({ x, y, cx, cy }: { x: number; y: number; cx: number; cy: number }) {
  // the cup's cut side faces away from the insert's middle
  const a = Math.atan2(y - cy, x - cx);
  const r = CUP_R;
  const ri = r * 0.6;
  const a0 = a - 0.9;
  const a1 = a + 0.9;
  const P = (ang: number, rr: number) => `${(x + rr * Math.cos(ang)).toFixed(2)} ${(y + rr * Math.sin(ang)).toFixed(2)}`;
  return (
    <Group>
      <Circle cx={x + 0.6} cy={y + 0.9} r={r} color="rgba(0,0,0,0.55)">
        <BlurMask blur={1} style="normal" />
      </Circle>
      <Circle cx={x} cy={y} r={r}>
        <RadialGradient c={vec(x - r * 0.4, y - r * 0.45)} r={r * 1.7} colors={[...MAT.brass]} />
      </Circle>
      <Circle cx={x} cy={y} r={ri} color="#120d04" />
      {/* the open (cut) side of the cup */}
      <Path path={mkP(`M${P(a0, r)} A${r} ${r} 0 0 1 ${P(a1, r)} L${P(a1, ri)} A${ri} ${ri} 0 0 0 ${P(a0, ri)} Z`)} color="#3a2a0c" />
      <Circle cx={x} cy={y} r={r} style="stroke" strokeWidth={0.5} color="#4a3510" />
    </Group>
  );
}

function XlrRear({ v }: { v: XlrView }) {
  return (
    <Group>
      <Circle cx={v.cx + 1.5} cy={v.cy + 2.5} r={v.r + 1} color="rgba(0,0,0,0.6)">
        <BlurMask blur={4} style="normal" />
      </Circle>
      {/* the insert's locating rib at the top (the latch side) */}
      <RoundedRect x={v.cx - 4} y={v.cy - v.r - 3.5} width={8} height={6} r={1} color="#2c2e34" />
      <Circle cx={v.cx} cy={v.cy} r={v.r}>
        <RadialGradient c={vec(v.cx - v.r * 0.35, v.cy - v.r * 0.4)} r={v.r * 1.5} colors={['#44474f', '#2a2c32', '#17181c']} />
      </Circle>
      <Circle cx={v.cx} cy={v.cy} r={v.r - 3} style="stroke" strokeWidth={0.6} color="rgba(0,0,0,0.6)" />
      <Circle cx={v.cx} cy={v.cy} r={v.r - 0.5} style="stroke" strokeWidth={0.8} color="rgba(255,255,255,0.14)" />
      <Circle cx={v.cx} cy={v.cy} r={v.r} style="stroke" strokeWidth={0.9} color="#060708" />
      {PINS.map((p) => (
        <Cup key={p} x={v.cups[p].x} y={v.cups[p].y} cx={v.cx} cy={v.cy} />
      ))}
    </Group>
  );
}

function FrontChart() {
  const c = CONNECTORS.chart;
  const v = CONNECTORS.front;
  const ink = '#1b1c20';
  return (
    <Group>
      <Shadow x={c.x} y={c.y} w={c.w} h={c.h} r={2} blur={3} dx={1.2} dy={2.2} opacity={0.6} />
      <RoundedRect x={c.x} y={c.y} width={c.w} height={c.h} r={2}>
        <LinearGradient start={vec(c.x, c.y)} end={vec(c.x + c.w * 0.3, c.y + c.h)} colors={['#f6f3ea', '#e9e6dc', '#d9d5c9']} />
      </RoundedRect>
      <RoundedRect x={c.x + 3} y={c.y + 3} width={c.w - 6} height={c.h - 6} r={1.5} style="stroke" strokeWidth={0.6} color="#8a857a" />
      {/* the connector drawn from the front: its shell, the latch at the top, the insert and three sockets */}
      <Circle cx={v.cx} cy={v.cy} r={v.r + 6} style="stroke" strokeWidth={1.1} color={ink} />
      <RoundedRect x={v.cx - 5} y={v.cy - v.r - 11} width={10} height={5} r={1} style="stroke" strokeWidth={1} color={ink} />
      <Circle cx={v.cx} cy={v.cy} r={v.r} style="stroke" strokeWidth={0.9} color={ink} />
      <Rect x={v.cx - 2.5} y={v.cy - v.r - 0.5} width={5} height={3.5} color={ink} />
      {PINS.map((p) => (
        <Group key={p}>
          <Circle cx={v.cups[p].x} cy={v.cups[p].y} r={3.4} style="stroke" strokeWidth={1} color={ink} />
          <Circle cx={v.cups[p].x} cy={v.cups[p].y} r={1.6} color={ink} />
        </Group>
      ))}
    </Group>
  );
}

/* ── the TS plug, opened ────────────────────────────────────────────────── */

function TsPlugArt({ p }: { p: TsPlug }) {
  const S = tsSpans(p);
  const X = S.X;
  const yc = p.yc;
  const h = S.half;
  const hn = (4.4 / 2) * p.s;
  const hc = S.collarHalf;
  const m = (mm: number) => mm * p.s;
  const chromeV = (y0: number, y1: number) => <LinearGradient start={vec(0, y0)} end={vec(0, y1)} colors={['#5a5e67', '#f1f3f6', '#b4b8c0', '#6b6f78', '#9a9ea7']} />;
  const nose = `M${X(TS_MM.tipNeck)} ${yc - h} L${X(1.6)} ${yc - h} Q${X(0)} ${yc - h} ${X(0)} ${yc} Q${X(0)} ${yc + h} ${X(1.6)} ${yc + h} L${X(TS_MM.tipNeck)} ${yc + h} Z`;
  // the cable clamp: two ears curling from the end of the sleeve lug
  const lugY0 = yc + m(1.9);
  const lugY1 = yc + m(4.3);
  const ear = `M${X(TS_MM.sleeveLugTo)} ${lugY0} C${X(TS_MM.clampTo)} ${lugY0} ${X(TS_MM.clampTo)} ${yc - m(5)} ${X(TS_MM.sleeveLugTo + 1)} ${yc - m(5.4)} M${X(TS_MM.sleeveLugTo)} ${lugY1} C${X(TS_MM.clampTo)} ${lugY1} ${X(TS_MM.clampTo)} ${yc + m(8.6)} ${X(TS_MM.sleeveLugTo + 1)} ${yc + m(8.8)}`;
  let threads = '';
  for (let mm = TS_MM.sleeveTo + 0.8; mm < TS_MM.collarTo - 0.4; mm += 1) threads += `M${X(mm)} ${yc - hc + 0.6} L${X(mm + 0.6)} ${yc + hc - 0.6} `;
  return (
    <Group>
      <Shadow x={X(0)} y={yc - h} w={X(TS_MM.collarTo) - X(0)} h={h * 2} r={h} blur={2.5} />
      {/* the tip: its rounded end and the narrow neck the jack's contact clicks into */}
      <Path path={mkP(nose)}>{chromeV(yc - h, yc + h)}</Path>
      <Rect x={X(TS_MM.tipNeck)} y={yc - hn} width={m(TS_MM.tipBody - TS_MM.tipNeck)} height={hn * 2}>
        {chromeV(yc - hn, yc + hn)}
      </Rect>
      <Rect x={X(TS_MM.tipBody)} y={yc - h} width={m(TS_MM.tipTo - TS_MM.tipBody)} height={h * 2}>
        {chromeV(yc - h, yc + h)}
      </Rect>
      {/* the insulator between tip and sleeve */}
      <Rect x={X(TS_MM.tipTo)} y={yc - h} width={m(TS_MM.insulTo - TS_MM.tipTo)} height={h * 2}>
        <LinearGradient start={vec(0, yc - h)} end={vec(0, yc + h)} colors={['#3a3d44', '#15161a', '#0b0c0f']} />
      </Rect>
      {/* the sleeve, then the threaded collar the shell screws onto */}
      <Rect x={X(TS_MM.insulTo)} y={yc - h} width={m(TS_MM.sleeveTo - TS_MM.insulTo)} height={h * 2}>
        {chromeV(yc - h, yc + h)}
      </Rect>
      <Rect x={X(TS_MM.sleeveTo)} y={yc - hc} width={m(TS_MM.collarTo - TS_MM.sleeveTo)} height={hc * 2}>
        {chromeV(yc - hc, yc + hc)}
      </Rect>
      <Path path={mkP(threads)} style="stroke" strokeWidth={0.5} color="rgba(40,42,48,0.6)" />
      <Rect x={X(TS_MM.collarTo)} y={yc - hc * 0.85} width={m(TS_MM.washerTo - TS_MM.collarTo)} height={hc * 1.7} color="#15161a" />
      {/* the two solder lugs: the short center one is the tip's, the long one with the clamp is the sleeve's */}
      <RoundedRect x={X(TS_MM.washerTo)} y={yc - m(1.4)} width={m(TS_MM.tipLugTo - TS_MM.washerTo)} height={m(2.8)} r={1}>
        <LinearGradient start={vec(0, yc - m(1.4))} end={vec(0, yc + m(1.4))} colors={[...MAT.tin]} />
      </RoundedRect>
      <Circle cx={X(TS_MM.tipLugTo - 2.2)} cy={yc} r={m(0.75)} color="#101114" />
      <RoundedRect x={X(TS_MM.collarTo - 0.5)} y={lugY0} width={m(TS_MM.sleeveLugTo - TS_MM.collarTo + 0.5)} height={lugY1 - lugY0} r={1}>
        <LinearGradient start={vec(0, lugY0)} end={vec(0, lugY1)} colors={[...MAT.tin]} />
      </RoundedRect>
      <Circle cx={X(TS_MM.sleeveLugTo - 3.5)} cy={(lugY0 + lugY1) / 2} r={m(0.75)} color="#101114" />
      <Path path={mkP(ear)} style="stroke" strokeWidth={m(1.6)} strokeCap="round" color="#7d8189" />
      <Path path={mkP(ear)} style="stroke" strokeWidth={m(1)} strokeCap="round" color="#c9ccd2" />
      {/* the seams: sleeve, insulator and tip are separate parts */}
      {[TS_MM.tipTo, TS_MM.insulTo, TS_MM.sleeveTo].map((mm) => (
        <Line key={mm} p1={vec(X(mm), yc - (mm === TS_MM.sleeveTo ? hc : h))} p2={vec(X(mm), yc + (mm === TS_MM.sleeveTo ? hc : h))} color="#2a2c31" strokeWidth={0.5} />
      ))}
    </Group>
  );
}

/* ── the iron, its stand, its station; the extractor ────────────────────── */

function StandArt({ g }: { g: StandGeom }) {
  const { base, sponge, coilLow, coilHigh } = g;
  const coil = mkP(coilD(g));
  return (
    <Group>
      {g.iron ? (
        <Group>
          <Path path={mkP(g.iron.cord)} style="stroke" strokeWidth={2.2} strokeCap="round" color="#0b0c0f" />
          <Path path={mkP(g.iron.cord)} style="stroke" strokeWidth={1.4} strokeCap="round" color="#3a3d44" />
        </Group>
      ) : null}
      <Body x={base.x} y={base.y} w={base.w} h={base.h} r={2} ramp={MAT.steel} />
      <RoundedRect x={sponge.x} y={sponge.y} width={sponge.w} height={sponge.h} r={1.2}>
        <LinearGradient start={vec(0, sponge.y)} end={vec(0, sponge.y + sponge.h)} colors={['#e7c86e', '#c9a548', '#9c7d2e']} />
      </RoundedRect>
      <Path path={mkP(`M${coilLow.x - 5} ${base.y + 1} L${coilLow.x - 1} ${coilLow.y + 2} M${coilLow.x + 6} ${base.y + 1} L${coilLow.x + 3} ${coilLow.y + 2}`)} style="stroke" strokeWidth={1.8} color="#2a2c31" />
      {g.iron ? (
        <Group>
          <Line p1={vec(g.iron.tip.x, g.iron.tip.y)} p2={vec(coilHigh.x, coilHigh.y)} color="#9ca0a8" strokeWidth={3} strokeCap="round" />
          <Line p1={vec(coilHigh.x, coilHigh.y)} p2={vec(g.iron.handleEnd.x, g.iron.handleEnd.y)} color="#0b0c0f" strokeWidth={7.6} strokeCap="round" />
          <Line p1={vec(coilHigh.x, coilHigh.y)} p2={vec(g.iron.handleEnd.x, g.iron.handleEnd.y)} color="#30343b" strokeWidth={6.6} strokeCap="round" />
        </Group>
      ) : null}
      <Path path={coil} style="stroke" strokeWidth={1.7} strokeJoin="round" color="#2a2c31" />
      <Path path={coil} style="stroke" strokeWidth={1} strokeJoin="round" color="#c8ccd4" />
    </Group>
  );
}

function ExtractorFront({ x, y, w, h, foot }: { x: number; y: number; w: number; h: number; foot: number }) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const r = w * 0.4;
  let guard = '';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    guard += `M${(cx + 3 * Math.cos(a)).toFixed(2)} ${(cy + 3 * Math.sin(a)).toFixed(2)} L${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)} `;
  }
  return (
    <Group>
      <Path path={mkP(`M${x + 5} ${cy} L${x + 3} ${y + h + foot - 1} L${x + w - 3} ${y + h + foot - 1} L${x + w - 5} ${cy}`)} style="stroke" strokeWidth={2.2} color="#2a2c31" />
      <RoundedRect x={x} y={y + h + foot - 2} width={w} height={2.5} r={1} color="#202227" />
      <Body x={x} y={y} w={w} h={h} r={3} ramp={MAT.plastic} />
      <RoundedRect x={x + 3.5} y={y + 3.5} width={w - 7} height={h - 7} r={1.5}>
        <RadialGradient c={vec(cx, cy)} r={w * 0.6} colors={['#2b2d30', '#1d1e21', '#141518']} />
      </RoundedRect>
      <Circle cx={cx} cy={cy} r={r} style="stroke" strokeWidth={0.8} color="#8d929c" />
      <Circle cx={cx} cy={cy} r={r * 0.66} style="stroke" strokeWidth={0.7} color="#7a7f89" />
      <Circle cx={cx} cy={cy} r={r * 0.33} style="stroke" strokeWidth={0.7} color="#7a7f89" />
      <Path path={mkP(guard)} style="stroke" strokeWidth={0.6} color="#7a7f89" />
      <Circle cx={cx} cy={cy} r={3} color="#3a3d44" />
    </Group>
  );
}

/* ── the reference drawing ──────────────────────────────────────────────── */

function MainDrawing() {
  const mj = MAIN_JOINT;
  const jp = MAIN_PANELS[0];
  const c = MAIN_CABLE;
  return (
    <Group>
      {MAIN_PANELS.map((p) => (
        <Plate key={p.id} x={p.x} y={p.y} w={p.w} h={p.h} />
      ))}
      <Group clip={rect(jp.x + 1, jp.y + 1, jp.w - 2, jp.h - 2)}>
        <Group transform={[{ translateX: mj.at.x - mj.win.x * mj.s }, { translateY: mj.at.y - mj.win.y * mj.s }, { scale: mj.s }]}>
          <JointArt v="good" />
        </Group>
      </Group>
      <StandArt g={MAIN_STAND} />
      <ExtractorFront {...MAIN_EXTRACTOR} />
      <XlrRear v={MAIN_XLR} />
      <TsPlugArt p={MAIN_TS} />
      {/* the cable end: the shell slid back on the jacket, the shield twisted into one lead, the inner wire stripped to its strands */}
      <Jacket d={`M${c.jacket.x0} ${c.yc} L${c.jacket.x1} ${c.yc}`} w={c.jacket.r * 2} cap="butt" />
      <RoundedRect x={c.shell.x0} y={c.yc - c.shell.r} width={c.shell.x1 - c.shell.x0} height={c.shell.r * 2} r={3}>
        <LinearGradient start={vec(0, c.yc - c.shell.r)} end={vec(0, c.yc + c.shell.r)} colors={['#5a5e67', '#eef1f6', '#9aa0ab', '#4a4e57', '#c8ccd4']} />
      </RoundedRect>
      <Oval x={c.shell.x0 - 3} y={c.yc - c.shell.r} width={6} height={c.shell.r * 2} color="#1b1c20" />
      <Path path={mkP(c.braid)} style="stroke" strokeWidth={3.4} strokeCap="round" color="#4a4e57" />
      <Path path={mkP(c.braid)} style="stroke" strokeWidth={2.6} strokeCap="round" color="#a9adb5" />
      <Path path={mkP(c.braid)} style="stroke" strokeWidth={2.6} strokeCap="butt" color="#6b6f78" />
      <RoundedRect x={c.insulation.x0} y={c.insulation.y - c.insulation.r} width={c.insulation.x1 - c.insulation.x0} height={c.insulation.r * 2} r={1.2}>
        <LinearGradient start={vec(0, c.insulation.y - c.insulation.r)} end={vec(0, c.insulation.y + c.insulation.r)} colors={['#e8675c', '#c23a30', '#7a1a14']} />
      </RoundedRect>
      {c.strands.map((d, i) => (
        <Path key={i} path={mkP(d)} style="stroke" strokeWidth={0.75} strokeCap="round" color={i % 2 ? '#d9894a' : '#ffcf9a'} />
      ))}
      <Leaders list={MAIN_SPEC.leaders} />
    </Group>
  );
}

export function SolderFigure({ keyItems, a11yLabel }: { keyItems: readonly string[]; a11yLabel: string }) {
  return (
    <FigureCanvas
      box={MAIN_BOX}
      figureAnchor="ew.18.drawing"
      keyAnchor="ew.18.key"
      keyItems={keyItems}
      swatches={KEY_SWATCHES}
      a11yLabel={a11yLabel}
      draw={() => <MainDrawing />}
      overlay={(k) => <FigLabels labels={MAIN_SPEC.labels} k={k} />}
    />
  );
}

/* ── the card drawings ──────────────────────────────────────────────────── */

function JointCard({ v, spec }: { v: JointVariant; spec: DrawingSpec }) {
  return (
    <Group>
      <Plate x={0} y={0} w={spec.box.w} h={spec.box.h} r={0} />
      <Group clip={rect(0, 0, spec.box.w, spec.box.h)}>
        <JointArt v={v} />
      </Group>
      <Leaders list={spec.leaders} />
    </Group>
  );
}

function SetupCard() {
  const S = SETUP;
  const st = S.station;
  const e = S.extractor;
  const d = S.drink;
  const cs = S.case;
  const b = S.board;
  const ir = S.iron;
  const dl = d.x + (d.wTop - d.wBase) / 2;
  return (
    <Group>
      <Rect x={0} y={0} width={S.box.w} height={S.wallH}>
        <LinearGradient start={vec(0, 0)} end={vec(0, S.wallH)} colors={['#1d2027', '#141619']} />
      </Rect>
      <Rect x={0} y={S.wallH} width={S.box.w} height={S.apronY - S.wallH}>
        <LinearGradient start={vec(0, S.wallH)} end={vec(0, S.apronY)} colors={['#3b3e45', '#4a4e56', '#565a63']} />
      </Rect>
      <Line p1={vec(0, S.wallH + 0.4)} p2={vec(S.box.w, S.wallH + 0.4)} color="rgba(0,0,0,0.7)" strokeWidth={0.9} />
      <Rect x={0} y={S.apronY} width={S.box.w} height={S.box.h - S.apronY}>
        <LinearGradient start={vec(0, S.apronY)} end={vec(0, S.box.h)} colors={['#70747d', '#4a4e56', '#2e3036']} />
      </Rect>

      {/* the iron's station: switched on, its lamp lit and its switch pressed at the I (on) end */}
      <Body x={st.x} y={st.y} w={st.w} h={st.h} r={3} ramp={MAT.plastic} />
      <Led x={st.lamp.x} y={st.lamp.y} r={2.2} color="#ff9a3c" on />
      <Knob x={st.x + 18} y={st.y + 25} r={6} angle={0.6} />
      <RoundedRect x={st.rocker.x} y={st.rocker.y} width={st.rocker.w} height={st.rocker.h} r={1} color="#0b0c0f" />
      <RoundedRect x={st.rocker.x + 0.8} y={st.rocker.y + st.rocker.h / 2} width={st.rocker.w - 1.6} height={st.rocker.h / 2 - 0.8} r={0.6} color="#4a4d55" />
      <Line p1={vec(st.rocker.x + st.rocker.w / 2, st.rocker.y + 1.6)} p2={vec(st.rocker.x + st.rocker.w / 2, st.rocker.y + st.rocker.h / 2 - 1.4)} color="#d9dbe0" strokeWidth={0.8} />
      <Circle cx={st.rocker.x + st.rocker.w / 2} cy={st.rocker.y + st.rocker.h * 0.74} r={1.5} style="stroke" strokeWidth={0.6} color="#d9dbe0" />

      {/* the empty stand */}
      <StandArt g={S.stand} />

      {/* the circuit board, seen from above, waiting for work */}
      <Shadow x={b.x} y={b.y} w={b.w} h={b.h} r={1.5} blur={1.5} dx={0.6} dy={1.2} />
      <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={1.5}>
        <LinearGradient start={vec(b.x, b.y)} end={vec(b.x + b.w * 0.3, b.y + b.h)} colors={['#2f8a5a', '#1f6e45', '#185a38']} />
      </RoundedRect>
      <RoundedRect x={b.x + 30} y={b.y + 12} width={26} height={12} r={1} color="#15161a" />
      {[0, 1, 2, 3].map((i) => (
        <Group key={i}>
          <Rect x={b.x + 32 + i * 6.4} y={b.y + 9.5} width={2} height={2.5} color="#c9ccd2" />
          <Rect x={b.x + 32 + i * 6.4} y={b.y + 24} width={2} height={2.5} color="#c9ccd2" />
        </Group>
      ))}
      {[0, 1].map((i) => (
        <Group key={`r${i}`}>
          <Line p1={vec(b.x + 8, b.y + 32 + i * 7)} p2={vec(b.x + 26, b.y + 32 + i * 7)} color="#c9ccd2" strokeWidth={0.8} />
          <RoundedRect x={b.x + 12} y={b.y + 30 + i * 7} width={10} height={4} r={2} color="#d8c28e" />
        </Group>
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <Circle key={`p${i}`} cx={b.x + 62 + (i % 4) * 5} cy={b.y + 34 + Math.floor(i / 4) * 6} r={1.4} color="#d9b45a" />
      ))}

      {/* the iron's cord, then the iron lying loose on the bench */}
      <Path path={mkP(S.cord)} style="stroke" strokeWidth={2.2} strokeCap="round" color="#0b0c0f" />
      <Path path={mkP(S.cord)} style="stroke" strokeWidth={1.4} strokeCap="round" color="#3a3d44" />
      <Line p1={vec(ir.end.x + 1, ir.end.y + 3)} p2={vec(ir.tip.x + 1, ir.tip.y + 3)} color="rgba(0,0,0,0.45)" strokeWidth={5} strokeCap="round" />
      <Line p1={vec(ir.gripStart.x, ir.gripStart.y)} p2={vec(ir.tip.x, ir.tip.y)} color="#9ca0a8" strokeWidth={2.6} strokeCap="round" />
      <Line p1={vec(ir.end.x, ir.end.y)} p2={vec(ir.gripStart.x, ir.gripStart.y)} color="#0b0c0f" strokeWidth={7.4} strokeCap="round" />
      <Line p1={vec(ir.end.x, ir.end.y)} p2={vec(ir.gripStart.x, ir.gripStart.y)} color="#30343b" strokeWidth={6.4} strokeCap="round" />

      {/* the open drink */}
      <Shadow x={dl} y={d.base - 2} w={d.wBase} h={3} blur={1.5} />
      <Path path={mkP(`M${d.x} ${d.top} L${d.x + d.wTop} ${d.top} L${dl + d.wBase} ${d.base} L${dl} ${d.base} Z`)}>
        <LinearGradient start={vec(d.x, 0)} end={vec(d.x + d.wTop, 0)} colors={['#c9ccd2', '#f1f2f5', '#b4b8c0']} />
      </Path>
      <Rect x={d.x + 2} y={d.top + 12} width={d.wTop - 4} height={7} color="#b84a3a" opacity={0.8} />
      <Oval x={d.x} y={d.top - 3} width={d.wTop} height={6} color="#e6e7ea" />
      <Oval x={d.x + 1.4} y={d.top - 2} width={d.wTop - 2.8} height={4} color="#5a3518" />

      {/* the extractor from its side: switched off, its fan face turned to the right, away from the board */}
      <RoundedRect x={e.x - 2} y={e.y + e.h + e.foot - 2} width={e.depth + e.face + 4} height={2.5} r={1} color="#202227" />
      <Line p1={vec(e.x + e.depth / 2, e.y + e.h)} p2={vec(e.x + e.depth / 2, e.y + e.h + e.foot)} color="#2a2c31" strokeWidth={3} />
      <Body x={e.x} y={e.y} w={e.depth} h={e.h} r={3} ramp={MAT.plastic} />
      <Path path={mkP(`M${e.x + e.depth} ${e.y + 2} L${e.x + e.depth + e.face} ${e.y - 3} L${e.x + e.depth + e.face} ${e.y + e.h + 3} L${e.x + e.depth} ${e.y + e.h - 2} Z`)}>
        <LinearGradient start={vec(e.x + e.depth, 0)} end={vec(e.x + e.depth + e.face, 0)} colors={['#2a2c32', '#1d1e21']} />
      </Path>
      {[0.25, 0.45, 0.65].map((t) => (
        <Oval key={t} x={e.x + e.depth + e.face * (0.5 - t * 0.35)} y={e.y + e.h / 2 - e.h * t * 0.75} width={e.face * t * 0.7} height={e.h * t * 1.5} style="stroke" strokeWidth={0.6} color="#7a7f89" />
      ))}
      <Path path={mkP(`M${e.x + e.depth} ${e.y + 2} L${e.x + e.depth + e.face} ${e.y - 3} L${e.x + e.depth + e.face} ${e.y + e.h + 3} L${e.x + e.depth} ${e.y + e.h - 2} Z`)} style="stroke" strokeWidth={0.8} color="#060708" />
      <Led x={e.x + 6} y={e.y + 7} r={1.3} on={false} />
      <RoundedRect x={e.x + 4} y={e.y + 12} width={6} height={9} r={0.8} color="#0b0c0f" />
      <RoundedRect x={e.x + 4.7} y={e.y + 12.7} width={4.6} height={3.8} r={0.5} color="#4a4d55" />

      {/* the eye protection, folded in its case, the lid open */}
      <RoundedRect x={cs.x + 3} y={cs.y - 16} width={cs.w - 6} height={18} r={5}>
        <LinearGradient start={vec(0, cs.y - 16)} end={vec(0, cs.y + 2)} colors={['#2a2c32', '#1b1c20']} />
      </RoundedRect>
      <RoundedRect x={cs.x + 6} y={cs.y - 13} width={cs.w - 12} height={13} r={4} color="#3a3350" />
      <Body x={cs.x} y={cs.y} w={cs.w} h={cs.h} r={6} ramp={MAT.plastic} />
      <RoundedRect x={cs.x + 4} y={cs.y + 3} width={cs.w - 8} height={cs.h - 7} r={4} color="#3a3350" />
      {[cs.x + 10, cs.x + cs.w / 2 + 2].map((lx, i) => (
        <Group key={i}>
          <RoundedRect x={lx} y={cs.y + 5} width={cs.w / 2 - 12} height={13} r={5} color="rgba(190,215,235,0.35)" />
          <RoundedRect x={lx} y={cs.y + 5} width={cs.w / 2 - 12} height={13} r={5} style="stroke" strokeWidth={1} color="#c9ccd2" />
        </Group>
      ))}
      <Line p1={vec(cs.x + 9, cs.y + 19.5)} p2={vec(cs.x + cs.w - 9, cs.y + 19.5)} color="#8d929c" strokeWidth={1.2} />
      <Line p1={vec(cs.x + 9, cs.y + 21.5)} p2={vec(cs.x + cs.w - 9, cs.y + 21.5)} color="#8d929c" strokeWidth={1.2} />
    </Group>
  );
}

function ConnectorsCard() {
  const box = CONNECTORS.box;
  return (
    <Group>
      <Plate x={0} y={0} w={box.w} h={box.h} r={0} />
      <XlrRear v={CONNECTORS.rear} />
      <FrontChart />
      <TsPlugArt p={CONNECTORS.ts} />
      <Leaders list={CARD_SPECS.e18_card_connectors.leaders} />
    </Group>
  );
}

function TestCard() {
  const T = TEST;
  const m = T.meter;
  const dial = m.dial;
  // the continuity mark the dial points at: a dot with sound arcs
  const mark = { x: dial.cx + 15, y: dial.cy - 12 };
  const arcs = (x: number, y: number, n: number, r0: number) =>
    Array.from({ length: n }, (_, i) => `M${x + r0 + i * 3.2} ${y - 3 - i * 1.6} A${3 + i * 2.6} ${3 + i * 2.6} 0 0 1 ${x + r0 + i * 3.2} ${y + 3 + i * 1.6}`).join(' ');
  const INK = { red: '#c23a30', black: '#2a2c31' } as const;
  const probe = (tip: { x: number; y: number }, end: { x: number; y: number }, color: 'red' | 'black') => {
    const len = Math.hypot(end.x - tip.x, end.y - tip.y);
    const ux = (end.x - tip.x) / len;
    const uy = (end.y - tip.y) / len;
    const shoulder = { x: tip.x + ux * 9, y: tip.y + uy * 9 };
    return (
      <Group key={color}>
        <Line p1={vec(tip.x, tip.y)} p2={vec(shoulder.x, shoulder.y)} color="#c9ccd2" strokeWidth={1.4} strokeCap="round" />
        <Line p1={vec(shoulder.x, shoulder.y)} p2={vec(end.x, end.y)} color="#0b0c0f" strokeWidth={6.6} strokeCap="round" />
        <Line p1={vec(shoulder.x, shoulder.y)} p2={vec(end.x, end.y)} color={INK[color]} strokeWidth={5.6} strokeCap="round" />
      </Group>
    );
  };
  return (
    <Group>
      <Plate x={0} y={0} w={T.box.w} h={T.box.h} r={0} />
      <XlrRear v={T.xlr} />
      {/* the cable: its jacket at the left, the shield twisted into cup 1, the blue wire into cup 2, the white wire into cup 3 */}
      <Jacket d={`M${T.jacket.x0} ${T.jacket.yc} L${T.jacket.x1} ${T.jacket.yc}`} w={T.jacket.r * 2} cap="butt" />
      <Path path={mkP(T.shield)} style="stroke" strokeWidth={3.4} strokeCap="round" color="#4a4e57" />
      <Path path={mkP(T.shield)} style="stroke" strokeWidth={2.6} strokeCap="round" color="#a9adb5" />
      {[
        { d: T.wire2, end: T.wire2End, c: T.wireInk[2] },
        { d: T.wire3, end: T.wire3End, c: T.wireInk[3] },
      ].map((w, i) => (
        <Group key={i}>
          <Path path={mkP(w.d)} style="stroke" strokeWidth={4.4} strokeCap="butt" color="#050506" />
          <Path path={mkP(w.d)} style="stroke" strokeWidth={3.6} strokeCap="butt" color={w.c} />
          <Path path={mkP(w.end)} style="stroke" strokeWidth={2.2} strokeCap="round" color="#a9adb5" />
        </Group>
      ))}
      {/* the solder in each cup */}
      {PINS.map((p) => (
        <Circle key={p} cx={T.xlr.cups[p].x} cy={T.xlr.cups[p].y} r={CUP_R * 0.62} color="#9a9ea6" />
      ))}
      {/* the stray strand from the pin 2 wire, touching cup 3 */}
      <Path path={mkP(T.strand)} style="stroke" strokeWidth={1.3} strokeCap="round" color="#3a1a06" />
      <Path path={mkP(T.strand)} style="stroke" strokeWidth={0.8} strokeCap="round" color="#e9a06a" />
      {T.probes.map((p) => probe(p.tip, p.end, p.color))}

      {/* the meter, on continuity, beeping */}
      <Body x={m.x} y={m.y} w={m.w} h={m.h} r={6} ramp={['#e8b25a', '#cf9238', '#a87224', '#7c5418']} />
      <Body x={m.x + 4} y={m.y + 4} w={m.w - 8} h={m.h - 8} r={4} ramp={['#4d5059', '#33363d', '#24262b', '#18191d']} shadow={false} />
      <RoundedRect x={m.lcd.x} y={m.lcd.y} width={m.lcd.w} height={m.lcd.h} r={2} color="#10140f" />
      <Path path={mkP(`M${m.lcd.x + 5} ${m.lcd.y + 13} L${m.lcd.x + 10} ${m.lcd.y + 13} ${arcs(m.lcd.x + 10, m.lcd.y + 13, 3, 2)}`)} style="stroke" strokeWidth={0.9} color="rgba(170,230,190,0.9)" />
      <Knob x={dial.cx} y={dial.cy} r={dial.r} angle={Math.atan2(mark.x - dial.cx, -(mark.y - dial.cy))} />
      <Path path={mkP(`M${mark.x - 3} ${mark.y} L${mark.x} ${mark.y} ${arcs(mark.x, mark.y, 2, 1.5)}`)} style="stroke" strokeWidth={0.8} color="#e9eaee" />
      {METER_JACKS.map((j) => (
        <Group key={j.id}>
          <Circle cx={m.jackX[j.id]} cy={m.jackY} r={m.jackRing} color={j.id === 'v_ohm' ? '#8a2a22' : '#3a3d44'} />
          <Circle cx={m.jackX[j.id]} cy={m.jackY} r={3} color="#050506" />
        </Group>
      ))}
      {/* the leads, each in its own lane (the red one below the black one all the way), each plug's boot over its jack */}
      {T.probes.map((p) => (
        <Group key={p.color}>
          <Path path={mkP(cubicD(p.lead))} style="stroke" strokeWidth={2.4} strokeCap="round" color="#050506" />
          <Path path={mkP(cubicD(p.lead))} style="stroke" strokeWidth={1.7} strokeCap="round" color={INK[p.color]} />
          <Circle cx={m.jackX[p.jack]} cy={m.jackY} r={4.2} color="#050506" />
          <Circle cx={m.jackX[p.jack]} cy={m.jackY} r={3.5} color={INK[p.color]} />
          <Circle cx={m.jackX[p.jack] - 1} cy={m.jackY - 1} r={1.2} color="rgba(255,255,255,0.25)" />
        </Group>
      ))}
      <Path path={mkP(arcs(T.beep.x, T.beep.y, 3, 0))} style="stroke" strokeWidth={1.1} strokeCap="round" color="#ffc64d" />
      <Leaders list={CARD_SPECS.e18_card_test.leaders} />
    </Group>
  );
}

function BridgeCard() {
  const box = CHIP.box;
  return (
    <Group>
      <Plate x={0} y={0} w={box.w} h={box.h} r={0} />
      <ChipArt />
      <Leaders list={CARD_SPECS.e18_card_bridge.leaders} />
    </Group>
  );
}

const CARD_ART: Readonly<Record<CardId, () => ReactNode>> = {
  e18_card_good: () => <JointCard v="good" spec={CARD_SPECS.e18_card_good} />,
  e18_card_bridge: () => <BridgeCard />,
  e18_card_little: () => <JointCard v="little" spec={CARD_SPECS.e18_card_little} />,
  e18_card_ball: () => <JointCard v="ball" spec={CARD_SPECS.e18_card_ball} />,
  e18_card_lifted: () => <JointCard v="lifted" spec={CARD_SPECS.e18_card_lifted} />,
  e18_card_setup: () => <SetupCard />,
  e18_card_connectors: () => <ConnectorsCard />,
  e18_card_test: () => <TestCard />,
};

/**
 * A card's drawing: the design box scaled to the column (k ≤ 1.6, as
 * FigureCanvas does), the words over it (≥ 9 pt), one accessibility label.
 * No key: the lesson's KEY above covers its symbols.
 */
export function CardDrawing({ cardId }: { cardId: string }) {
  const [w, setW] = useState(0);
  const spec = (CARD_SPECS as Record<string, DrawingSpec | undefined>)[cardId];
  const art = (CARD_ART as Record<string, (() => ReactNode) | undefined>)[cardId];
  if (!spec || !art) return null;
  // The width comes from the card column, never from the drawing: the frame stretches across its parent (also in a
  // parent that centers its children), and the measured box is the frame's inside, so the drawing can never widen it.
  const onLayout = (e: LayoutChangeEvent) => {
    const nw = Math.floor(e.nativeEvent.layout.width);
    if (nw > 0 && Math.abs(nw - w) > 1) setW(nw);
  };
  const k = w > 0 ? Math.min(1.6, w / spec.box.w) : 0;
  const h = spec.box.h * k;
  return (
    <View style={styles.frame}>
      <View style={styles.inside} onLayout={onLayout}>
      {k > 0 ? (
        <View style={{ width: spec.box.w * k, height: h, alignSelf: 'center' }}>
          <View accessible accessibilityRole="image" accessibilityLabel={(CARD_A11Y as Record<string, string>)[cardId]} style={StyleSheet.absoluteFill}>
            <Canvas style={{ width: spec.box.w * k, height: h }}>
              <Group transform={[{ scale: k }]}>{art()}</Group>
            </Canvas>
          </View>
          <FigLabels labels={spec.labels} k={k} />
        </View>
      ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { alignSelf: 'stretch', width: '100%', borderRadius: 12, borderWidth: 1, borderColor: '#26262d', backgroundColor: '#0a0b0e', overflow: 'hidden' },
  inside: { alignSelf: 'stretch', width: '100%' },
});
