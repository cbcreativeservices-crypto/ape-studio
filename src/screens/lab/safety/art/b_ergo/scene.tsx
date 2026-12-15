/**
 * Lesson 11 drawing, HOW IT LOOKS: the workstation from the side and the
 * shift timeline. Furniture and equipment only: no person, no body
 * measurement. Static: the display, the controller, the timeline's break /
 * swap slots and the driver line change only when the learner answers their
 * cards (owner answer B9, 2026-12-15: the two studio cards draw their fix).
 *
 * Art pass 2026-12-02 (the Kick Drum standard, charter §12): an adjustable
 * task chair (contoured back, seat cushion, gas column with its lever and
 * up / down marks, five-star base on casters); a wood desk with its legs and
 * feet; a pole mount clamped to the desk's back edge holding the display low
 * (its raised place dashed); a keyboard and mouse; the most-used controller
 * with faders and knobs beyond the reach area; a ribbed foot support. The
 * timeline is a schedule rail with printed phase cards and slot pills, and
 * the drive home is a side-view van. Light from the upper left, shadows.
 */
import { Circle, Group, Line, LinearGradient, Oval, Path, RadialGradient, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { Body, Knob, MAT } from '../../../grounding/art/sharedB/finish';
import { INK } from '../../../grounding/art/figureKey/types';
import { BFigure, Panel, Stroke } from '../b_common/BFigure';
import { FloorShadow, Tube } from '../b_common/kit';
import {
  BOX, CONTROLLER, CONTROLLER_IN, DESK, DISPLAY_LOW, DISPLAY_UP, FLOOR_Y, KEY_SWATCHES, LABELS, LEFT, MARK_REACH, MARK_TIMELINE, MARK_TRANSPORT, MARK_WORKSTATION, PART, PHASE, PHASES, REACH,
  REACH_GREEN, RIGHT, SCREEN_BLUE, SLOTS, SLOT_X, VAN, VAN_AMBER, dynamicLabels, slotY, stateWords, workLabels, workWords,
} from './geometry';

const UPHOLSTERY = ['#5a6070', '#454a56', '#353943', '#2a2d35'] as const;
const WOOD = ['#8a6a44', '#6e5232', '#5a4228', '#45321e'] as const;

function reachPath() {
  const { cx, cy, r } = REACH;
  const a1 = (-60 * Math.PI) / 180;
  const a2 = (20 * Math.PI) / 180;
  const p = (a: number) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
  return `M${cx} ${cy} L${p(a1)} A${r} ${r} 0 0 1 ${p(a2)} Z`;
}

/** A caster from the side: the wheel, its hub and the swivel fork. */
function Caster({ x }: { x: number }) {
  return (
    <Group>
      <Rect x={x - 1} y={190.5} width={2} height={3} color="#3b3f47" />
      <Circle cx={x} cy={198} r={4.2}>
        <RadialGradient c={vec(x - 1.4, 196.4)} r={6} colors={['#4a4d55', '#1b1c20', '#0b0c0f']} />
      </Circle>
      <Circle cx={x} cy={198} r={1.4} color="#8d929c" />
    </Group>
  );
}

/** The most-used controller: its case, faders and a knob. */
function Controller({ at }: { at: { x: number; y: number; w: number; h: number } }) {
  return (
    <Group>
      <Body x={at.x} y={at.y} w={at.w} h={at.h} r={1.5} ramp={['#ffc27a', '#ff9a3c', '#c4650f', '#8a4508']} />
      {[3, 7, 11].map((dx) => (
        <RoundedRect key={dx} x={at.x + dx} y={at.y - 2.4} width={2.2} height={2.6} r={0.5} color="#e9eaee" />
      ))}
      <Knob x={at.x + 15.5} y={at.y - 0.8} r={1.4} />
    </Group>
  );
}

function Workstation({ displayFixed, reachFixed }: { displayFixed: boolean; reachFixed: boolean }) {
  const D = displayFixed ? DISPLAY_UP : DISPLAY_LOW;
  // the arm meets the display just below its middle
  const armY = D.y + 12;
  return (
    <Group>
      {/* the reach area, drawn first so the furniture sits over it */}
      <Path path={reachPath()} color="rgba(127,224,160,0.10)" />
      <Stroke d={reachPath()} color={REACH_GREEN} w={1.2} dash={[4, 3]} />

      {/* the floor, with a soft shade under the furniture */}
      <Rect x={LEFT.x + 4} y={FLOOR_Y} width={LEFT.w - 8} height={LEFT.h - (FLOOR_Y - LEFT.y) - 4}>
        <LinearGradient start={vec(0, FLOOR_Y)} end={vec(0, LEFT.y + LEFT.h)} colors={['#23252b', '#15171b']} />
      </Rect>
      <Line p1={vec(LEFT.x + 6, FLOOR_Y)} p2={vec(LEFT.x + LEFT.w - 6, FLOOR_Y)} color="#4a4e58" strokeWidth={1} />
      <FloorShadow cx={46} y={FLOOR_Y} w={56} h={4} />
      <FloorShadow cx={124} y={FLOOR_Y} w={104} h={4} />

      {/* the chair: five-star base and casters, gas column with lever and up / down marks */}
      <Caster x={28} />
      <Caster x={46} />
      <Caster x={64} />
      <Tube d="M26 190 L66 190" w={3} base="#4a4e57" rim="#0b0c0f" sheen="rgba(200,206,216,0.45)" />
      <Body x={42.5} y={157} w={6} h={30} r={1.2} ramp={MAT.chrome} />
      <Body x={41.5} y={180} w={8} h={8} r={1.5} ramp={MAT.plastic} shadow={false} />
      <Tube d="M49 161 L58 163" w={1.2} base="#2c2e34" />
      <Stroke d="M54 168 v16 M51 172 l3 -4 l3 4 M51 180 l3 4 l3 -4" color={PART} w={1.2} />
      {/* the seat and the contoured back on its upright */}
      <Tube d="M30 152 L27 140" w={2.4} base="#3b3f47" rim="#0b0c0f" sheen="rgba(200,206,216,0.4)" />
      <Body x={24} y={148} w={44} h={8} r={3.5} ramp={UPHOLSTERY} />
      <Path path="M22 92 Q30 90 31 100 Q29 118 32 130 Q31 144 25 144 Q20 140 21 118 Q20 100 22 92 Z">
        <LinearGradient start={vec(20, 90)} end={vec(32, 144)} colors={[...UPHOLSTERY]} />
      </Path>
      <Path path="M22 92 Q30 90 31 100 Q29 118 32 130 Q31 144 25 144 Q20 140 21 118 Q20 100 22 92 Z" style="stroke" strokeWidth={0.9} color="#0b0c0f" />
      <Path path="M23.5 96 Q22.4 112 23 130" style="stroke" strokeWidth={0.6} color="rgba(255,255,255,0.2)" />

      {/* the desk: the wood top with its edge band, the legs and their feet */}
      <Tube d={`M${DESK.x + 4} ${DESK.y + DESK.h} L${DESK.x + 4} ${FLOOR_Y - 1.5}`} w={2.6} base="#6b707a" />
      <Tube d={`M${DESK.x + DESK.w - 4} ${DESK.y + DESK.h} L${DESK.x + DESK.w - 4} ${FLOOR_Y - 1.5}`} w={2.6} base="#6b707a" />
      <RoundedRect x={DESK.x - 2} y={FLOOR_Y - 2.4} width={12} height={2.4} r={1} color="#3b3f47" />
      <RoundedRect x={DESK.x + DESK.w - 10} y={FLOOR_Y - 2.4} width={12} height={2.4} r={1} color="#3b3f47" />
      <Body x={DESK.x} y={DESK.y} w={DESK.w} h={DESK.h} r={1.2} ramp={WOOD} />
      <Line p1={vec(DESK.x + 2, DESK.y + 0.8)} p2={vec(DESK.x + DESK.w - 2, DESK.y + 0.8)} color="rgba(255,236,200,0.35)" strokeWidth={0.5} />

      {/* the pole mount clamped to the desk's back edge, holding the display: low as found, raised once
          “Studio: the low display” is answered right (B9) */}
      <Body x={166} y={131} w={7} h={7} r={1} ramp={MAT.steel} />
      <Tube d={`M170 ${DESK.y} L170 66`} w={2.6} base="#9aa0aa" />
      {displayFixed ? (
        <Group>
          {/* where it was (dashed) and the way up */}
          <Stroke d={`M${DISPLAY_LOW.x} ${DISPLAY_LOW.y} h${DISPLAY_LOW.w} v${DISPLAY_LOW.h} h${-DISPLAY_LOW.w} Z`} color={SCREEN_BLUE} w={1} dash={[3, 2.5]} />
          <Stroke d="M139.5 112 L139.5 76" color={SCREEN_BLUE} w={1} dash={[3, 2.5]} />
          <Path path="M139.5 70.5 L136.9 75.6 L142.1 75.6 Z" color={SCREEN_BLUE} />
        </Group>
      ) : null}
      <Tube d={`M170 ${armY} L151 ${armY + 1}`} w={2.2} base="#6b707a" />
      <RoundedRect x={150} y={armY - 3} width={3} height={8} r={0.8} color="#3b3f47" />
      <Body x={D.x} y={D.y} w={D.w} h={D.h} r={1} ramp={MAT.plastic} />
      <Line p1={vec(D.x + 0.3, D.y + 1)} p2={vec(D.x + 0.3, D.y + D.h - 1)} color={SCREEN_BLUE} strokeWidth={0.9} />

      {/* the most-used controller once “Studio: the long reach” is right: beside the keyboard, whose far half
          stands in front of it in this side view; its old place stays dashed (B9) */}
      {reachFixed ? (
        <Group>
          <Stroke d={`M${CONTROLLER.x} ${CONTROLLER.y} h${CONTROLLER.w} v${CONTROLLER.h} h${-CONTROLLER.w} Z`} color="#ff9a3c" w={1} dash={[3, 2.5]} />
          <Controller at={CONTROLLER_IN} />
        </Group>
      ) : null}

      {/* keyboard and mouse */}
      <Path path="M86 126 L116 126 L116 122.6 L87 124.4 Z">
        <LinearGradient start={vec(86, 122)} end={vec(86, 126)} colors={['#d9dbdf', '#8d929c']} />
      </Path>
      <Path path="M86 126 L116 126 L116 122.6 L87 124.4 Z" style="stroke" strokeWidth={0.5} color="#1b1c20" />
      {[90, 95, 100, 105, 110].map((x) => (
        <Rect key={x} x={x} y={123.6 - (x - 88) * 0.055} width={3.4} height={0.9} color="#3b3f47" />
      ))}
      <Oval x={120} y={122.2} width={9} height={4} color="#c9ccd3" />
      <Oval x={120} y={122.2} width={9} height={4} style="stroke" strokeWidth={0.5} color="#1b1c20" />

      {/* the most-used controller as found: outside the reach area */}
      {reachFixed ? null : <Controller at={CONTROLLER} />}

      {/* the foot support: a ribbed, angled platform */}
      <Path path="M92 206 L128 206 L128 198.5 Z">
        <LinearGradient start={vec(92, 198)} end={vec(128, 206)} colors={['#c9ccd3', '#8d929c', '#5d626b']} />
      </Path>
      <Path path="M100 204.4 L102 204 M108 203.1 L110 202.4 M116 201.6 L118 200.9 M122 200.6 L124 199.8" style="stroke" strokeWidth={0.6} color="#3b3f47" />
      <Path path="M92 206 L128 206 L128 198.5 Z" style="stroke" strokeWidth={0.6} color="#1b1c20" />
    </Group>
  );
}

/** The drive home: a van from the side, its outline in the KEY's van amber. */
function Van() {
  const { x, y, w, h } = VAN;
  const body = `M${x} ${y + 4} h${w - 10} l10 6 v${h - 14} h${-w} Z`;
  return (
    <Group>
      <FloorShadow cx={x + w / 2} y={y + h} w={w + 6} h={3} />
      <Path path={body}>
        <LinearGradient start={vec(x, y + 4)} end={vec(x, y + h - 4)} colors={['#4a4e57', '#2c2f36', '#1b1c20']} />
      </Path>
      <Path path={`M${x + w - 9} ${y + 5.2} l7.4 4.4 v3 h-7.4 Z`} color="#0e1a26" />
      <Rect x={x + 4} y={y + 6} width={14} height={4.5} color="#0e1a26" />
      <Line p1={vec(x + 2, y + 12.5)} p2={vec(x + w - 1, y + 12.5)} color="rgba(255,255,255,0.12)" strokeWidth={0.5} />
      <Circle cx={x + w - 1.2} cy={y + h - 7} r={0.9} color="#fff1c2" />
      <Path path={body} style="stroke" strokeWidth={1.2} color={VAN_AMBER} />
      {[x + 9, x + w - 9].map((cx) => (
        <Group key={cx}>
          <Circle cx={cx} cy={y + h - 3} r={3.6}>
            <RadialGradient c={vec(cx - 1, y + h - 4)} r={5} colors={['#4a4d55', '#1b1c20', '#0b0c0f']} />
          </Circle>
          <Circle cx={cx} cy={y + h - 3} r={1.5} color="#8d929c" />
        </Group>
      ))}
    </Group>
  );
}

function Drawing({ shiftFixed, displayFixed, reachFixed }: { shiftFixed: boolean; displayFixed: boolean; reachFixed: boolean }) {
  return (
    <Group>
      <Panel {...LEFT} r={8} />
      <Panel {...RIGHT} r={8} />
      <Workstation displayFixed={displayFixed} reachFixed={reachFixed} />

      {/* the shift timeline: a schedule rail, its nodes and the printed phase cards */}
      <Tube d="M204 30 L204 166" w={2} base="#6a6e78" />
      {PHASES.map((p, i) => {
        const y = PHASE.y0 + i * PHASE.step;
        return (
          <Group key={p}>
            <Line p1={vec(204, y + PHASE.h / 2)} p2={vec(PHASE.x, y + PHASE.h / 2)} color="#3a3e48" strokeWidth={1} />
            <Circle cx={204} cy={y + PHASE.h / 2} r={3.4}>
              <RadialGradient c={vec(203, y + PHASE.h / 2 - 1.2)} r={4.4} colors={['#ffe29a', INK.title, '#a87a1a']} />
            </Circle>
            <Panel x={PHASE.x} y={y} w={PHASE.w} h={PHASE.h} r={4} fill="#14161b" stroke={INK.panelEdge} />
            <Rect x={PHASE.x + 1} y={y + 1} width={3} height={PHASE.h - 2} color={INK.title} opacity={0.55} />
          </Group>
        );
      })}
      {SLOTS.map((s, i) => (
        <Panel key={i} x={SLOT_X - 21} y={slotY(i) - 6.5} w={42} h={13} r={6} fill={shiftFixed ? '#0f2416' : 'none'} stroke={shiftFixed ? REACH_GREEN : '#ff9a3c'} sw={1} dash={!shiftFixed} />
      ))}

      {/* the drive home: the transport plan (a van) */}
      <Tube d="M204 166 L204 186 L208 186" w={2} base="#6a6e78" />
      <Van />
    </Group>
  );
}

export function ErgoFigure({
  keyItems,
  a11yLabel,
  shiftFixed,
  driverFixed,
  displayFixed,
  reachFixed,
}: {
  keyItems: readonly string[];
  a11yLabel: string;
  shiftFixed: boolean;
  driverFixed: boolean;
  /** “Studio: the low display” is answered right: the display is drawn raised. */
  displayFixed: boolean;
  /** “Studio: the long reach” is answered right: the controller is drawn inside the reach area. */
  reachFixed: boolean;
}) {
  return (
    <BFigure
      num={11}
      box={BOX}
      figureAnchor="sa.11.drawing"
      keyAnchor="sa.11.key"
      keyItems={keyItems}
      swatches={KEY_SWATCHES}
      a11yLabel={`${a11yLabel}${workWords(displayFixed, reachFixed)}${stateWords(shiftFixed, driverFixed)}`}
      draw={() => <Drawing shiftFixed={shiftFixed} displayFixed={displayFixed} reachFixed={reachFixed} />}
      labels={[...LABELS, ...workLabels(displayFixed, reachFixed), ...dynamicLabels(shiftFixed, driverFixed)]}
      marks={[
        { id: 'sa.11.workstation', ...MARK_WORKSTATION },
        { id: 'sa.11.reach', ...MARK_REACH },
        { id: 'sa.11.timeline', ...MARK_TIMELINE },
        { id: 'sa.11.transport', ...MARK_TRANSPORT },
      ]}
    />
  );
}
