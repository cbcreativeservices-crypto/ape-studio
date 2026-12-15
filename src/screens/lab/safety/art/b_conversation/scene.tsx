/**
 * Lesson 13 drawing, HOW IT LOOKS: the role badge and the speech box, the
 * reply area (three choice bars and the four parts of a good reply) and the
 * closed loop. No person, no body: the asker is a printed ID badge on its
 * lanyard clip, and the loop is spoken over a two-way radio drawn on its own.
 * Static.
 *
 * Art pass 2026-12-02 (the Kick Drum standard, charter §12): the badge is a
 * printed card in a clear holder (slot punch, colored header band, barcode),
 * hung from a metal clip and strap; the request is a lit speech bubble with
 * its tail toward the badge; the reply choices are printed option rows with
 * recessed radio circles; the loop arrows are round green rails with
 * arrowheads, around a radio (antenna, knobs, screen, grille, side key).
 * Light from the upper left, soft shadows.
 */
import { BlurMask, Circle, Group, Line, LinearGradient, Path, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { Body, Knob, MAT, Recess, RoundRecess, Vents } from '../../../grounding/art/sharedB/finish';
import { INK } from '../../../grounding/art/figureKey/types';
import { BFigure, Badge, Panel } from '../b_common/BFigure';
import { Tube } from '../b_common/kit';
import {
  BOX, CHOICE_Y, KEY_SWATCHES, LABELS, LOOP, LOOP_GREEN, LOOP_STEPS, MARK_LOOP, PARTS, PART_COLORS, PART_STEP, PART_Y0, REPLY, REQUEST_BLUE, ROLE, SPEECH, loopPoint, requestLabels, requestWords,
} from './geometry';

/** An arc of the loop from one step to the next (clockwise), ending in an arrowhead. */
function loopArc(fromDeg: number, toDeg: number) {
  const a0 = fromDeg + 16;
  const a1 = toDeg - 16;
  const p0 = loopPoint(a0);
  const p1 = loopPoint(a1);
  return `M${p0.x.toFixed(2)} ${p0.y.toFixed(2)} A${LOOP.r} ${LOOP.r} 0 0 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
}
function arrowTip(toDeg: number) {
  const a = toDeg - 16;
  const p = loopPoint(a);
  const t = ((a + 90) * Math.PI) / 180; // tangent, clockwise
  const back = { x: p.x - 7 * Math.cos(t), y: p.y - 7 * Math.sin(t) };
  const n = { x: -Math.sin(t) * 4, y: Math.cos(t) * 4 };
  return `M${p.x.toFixed(2)} ${p.y.toFixed(2)} L${(back.x + n.x).toFixed(2)} ${(back.y + n.y).toFixed(2)} L${(back.x - n.x).toFixed(2)} ${(back.y - n.y).toFixed(2)} Z`;
}

/** The role badge: a printed ID card in a clear holder on a lanyard clip. */
function RoleBadge({ critical }: { critical: boolean }) {
  const x = ROLE.x + 3;
  const y = ROLE.y + 4;
  const w = ROLE.w - 6;
  const h = ROLE.h - 6;
  const band = critical ? '#5a2420' : '#1c3a5e';
  let bars = '';
  for (let i = 0; i < 22; i++) {
    const bx = x + 8 + i * 1.5;
    bars += `M${bx.toFixed(2)} ${y + h - 10} l0 ${i % 3 === 0 ? 6 : 4.4} `;
  }
  return (
    <Group>
      {/* the strap and the metal clip above the holder */}
      <Tube d={`M${ROLE.x + ROLE.w / 2 - 6} ${ROLE.y - 6} L${ROLE.x + ROLE.w / 2 - 1.2} ${y - 2}`} w={2.2} base={REQUEST_BLUE} rim="#0b1a2b" />
      <Tube d={`M${ROLE.x + ROLE.w / 2 + 6} ${ROLE.y - 6} L${ROLE.x + ROLE.w / 2 + 1.2} ${y - 2}`} w={2.2} base={REQUEST_BLUE} rim="#0b1a2b" />
      <Body x={ROLE.x + ROLE.w / 2 - 2.5} y={y - 3.4} w={5} h={4.6} r={1} ramp={MAT.chrome} shadow={false} />
      {/* the holder and the printed card */}
      <Body x={x} y={y} w={w} h={h} r={3} ramp={['#20262e', '#171c23', '#12161c', '#0d1015']} outline={REQUEST_BLUE} />
      <Rect x={x + 3} y={y + 3} width={w - 6} height={11} color={band} opacity={0.85} />
      <Recess x={x + w / 2 - 5} y={y + 1.2} w={10} h={1.6} r={0.8} />
      <Path path={bars} style="stroke" strokeWidth={0.7} color="rgba(220,230,240,0.55)" />
      {/* the clear holder's sheen */}
      <Path path={`M${x + 2} ${y + h - 4} L${x + w * 0.45} ${y + 2}`} style="stroke" strokeWidth={2.5} color="rgba(255,255,255,0.05)" />
    </Group>
  );
}

/** A two-way radio handset at the loop's center: antenna, two knobs, the
 *  screen, the speaker grille and the side key. */
function Radio({ cx, cy }: { cx: number; cy: number }) {
  const x = cx - 8;
  const y = cy - 12;
  return (
    <Group>
      <Tube d={`M${x + 4} ${y} L${x + 4} ${y - 10}`} w={2.6} base="#2c2e34" rim="#050506" sheen="rgba(200,206,216,0.35)" />
      <Knob x={x + 11.5} y={y - 1.6} r={2} />
      <Body x={x - 1.4} y={y + 8} w={2} h={7} r={0.8} ramp={MAT.plastic} shadow={false} />
      <Body x={x} y={y} w={16} h={26} r={3} ramp={['#4a4d55', '#2c2e34', '#1b1c20', '#111215']} />
      <Recess x={x + 3} y={y + 3} w={10} h={6} r={1} fill="#0d2236" />
      <Rect x={x + 4} y={y + 4.5} width={5} height={1} color={LOOP_GREEN} opacity={0.7} />
      <Vents x={x + 3} y={y + 12} w={10} h={11} n={5} vertical={false} />
      <RoundRecess cx={x + 8} cy={y + 24.2} r={0.6} />
    </Group>
  );
}

function Drawing({ critical }: { critical: boolean }) {
  const rim = critical ? 'rgba(255,107,94,0.8)' : REQUEST_BLUE;
  const bubble = `M${SPEECH.x + 10} ${SPEECH.y} H${SPEECH.x + SPEECH.w - 10} Q${SPEECH.x + SPEECH.w} ${SPEECH.y} ${SPEECH.x + SPEECH.w} ${SPEECH.y + 10} V${SPEECH.y + SPEECH.h - 10} Q${SPEECH.x + SPEECH.w} ${SPEECH.y + SPEECH.h} ${SPEECH.x + SPEECH.w - 10} ${SPEECH.y + SPEECH.h} H${SPEECH.x + 10} Q${SPEECH.x} ${SPEECH.y + SPEECH.h} ${SPEECH.x} ${SPEECH.y + SPEECH.h - 10} V${SPEECH.y + 34} L${ROLE.x + ROLE.w + 2} ${SPEECH.y + 28} L${SPEECH.x} ${SPEECH.y + 22} V${SPEECH.y + 10} Q${SPEECH.x} ${SPEECH.y} ${SPEECH.x + 10} ${SPEECH.y} Z`;
  return (
    <Group>
      {/* who is asking (a badge, not a person), and the speech bubble with its tail */}
      <RoleBadge critical={critical} />
      <Group transform={[{ translateX: 0.8 }, { translateY: 1.8 }]}>
        <Path path={bubble} color="rgba(0,0,0,0.55)">
          <BlurMask blur={3} style="normal" />
        </Path>
      </Group>
      <Path path={bubble}>
        <LinearGradient start={vec(SPEECH.x, SPEECH.y)} end={vec(SPEECH.x, SPEECH.y + SPEECH.h)} colors={['#15202f', '#0e1622', '#0b111a']} />
      </Path>
      <Line p1={vec(SPEECH.x + 10, SPEECH.y + 1.2)} p2={vec(SPEECH.x + SPEECH.w - 10, SPEECH.y + 1.2)} color="rgba(255,255,255,0.1)" strokeWidth={0.7} />
      <Path path={bubble} style="stroke" strokeWidth={1.4} strokeJoin="round" color={rim} />

      {/* the reply area: three printed option rows, then the four parts of a good reply */}
      <Panel {...REPLY} r={8} />
      {CHOICE_Y.map((y, i) => (
        <Group key={y}>
          <RoundedRect x={REPLY.x + 8} y={y - 6} width={REPLY.w - 16} height={12} r={4} color="rgba(255,255,255,0.025)" />
          <Circle cx={REPLY.x + 16} cy={y} r={4.4} color="#07080a" />
          <Circle cx={REPLY.x + 16} cy={y} r={4} style="stroke" strokeWidth={1.2} color="#8a8e98" />
          <Line p1={vec(REPLY.x + 13.4, y + 2.6)} p2={vec(REPLY.x + 18.6, y + 2.6)} color="rgba(255,255,255,0.12)" strokeWidth={0.5} />
          <RoundedRect x={REPLY.x + 26} y={y - 3} width={180 - (y % 3) * 20} height={6} r={3}>
            <LinearGradient start={vec(0, y - 3)} end={vec(0, y + 3)} colors={['#3a3e48', '#2a2d35', '#202228']} />
          </RoundedRect>
          <RoundedRect x={REPLY.x + 26} y={y - 3} width={(180 - (y % 3) * 20) * (0.55 + i * 0.12)} height={1.2} r={0.6} color="rgba(255,255,255,0.08)" />
        </Group>
      ))}
      <Line p1={vec(REPLY.x + 8, REPLY.y + 60)} p2={vec(REPLY.x + REPLY.w - 8, REPLY.y + 60)} color="#23252b" strokeWidth={1} />
      <Line p1={vec(REPLY.x + 8, REPLY.y + 61)} p2={vec(REPLY.x + REPLY.w - 8, REPLY.y + 61)} color="rgba(255,255,255,0.04)" strokeWidth={0.6} />
      {PARTS.map((p, i) => (
        <Badge key={p} cx={REPLY.x + 17} cy={PART_Y0 + i * PART_STEP} r={6.5} stroke={PART_COLORS[i]} />
      ))}

      {/* the closed loop around a radio handset */}
      <Panel x={LOOP.x} y={LOOP.y} w={LOOP.w} h={LOOP.h} r={8} />
      <Circle cx={LOOP.cx} cy={LOOP.cy} r={LOOP.r - 8} color="rgba(127,224,160,0.04)" />
      {LOOP_STEPS.map((s, i) => {
        const next = LOOP_STEPS[(i + 1) % LOOP_STEPS.length];
        const to = next.a <= s.a ? next.a + 360 : next.a;
        return (
          <Group key={s.word}>
            <Tube d={loopArc(s.a, to)} w={2.2} base={LOOP_GREEN} rim="#0b2e17" sheen="rgba(220,255,230,0.7)" cap="butt" />
            <Path path={arrowTip(to)} color={LOOP_GREEN} />
            <Path path={arrowTip(to)} style="stroke" strokeWidth={0.5} color="#0b2e17" />
          </Group>
        );
      })}
      <Radio cx={LOOP.cx} cy={LOOP.cy + 2} />
      {LOOP_STEPS.map((s) => {
        const p = loopPoint(s.a);
        return <Badge key={s.word} cx={p.x} cy={p.y} r={7} stroke={LOOP_GREEN} fill="#0f2416" />;
      })}
    </Group>
  );
}

export function ConversationFigure({ keyItems, a11yLabel, openId, critical }: { keyItems: readonly string[]; a11yLabel: string; openId?: string; critical: boolean }) {
  return (
    <BFigure
      num={13}
      box={BOX}
      figureAnchor="sa.13.conversation"
      keyAnchor="sa.13.key"
      keyItems={keyItems}
      swatches={KEY_SWATCHES}
      a11yLabel={`${a11yLabel}${requestWords(openId)}`}
      draw={() => <Drawing critical={critical} />}
      labels={[...LABELS, ...requestLabels(openId)]}
      marks={[{ id: 'sa.13.loop', ...MARK_LOOP }]}
    />
  );
}
