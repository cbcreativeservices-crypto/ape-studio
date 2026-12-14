/**
 * Lesson 15 drawing — HOW IT LOOKS: the nine workflow steps and the object
 * card (geometry.ts says where). Skia draws the cards, arrows, chips and the
 * stop-work octagon; the words are React Native Text over the canvas (≥ 9 pt,
 * FigLabels). The KEY sits in the same frame (FigureCanvas). A static
 * drawing: no motion, no sound.
 *
 * Art pass 2026-12-02 (the Kick Drum standard, charter §12): each step is a
 * printed process card (soft shadow, a header band in the card's ink, a lit
 * edge) with a small line icon for its step: a site plan with a pin, a
 * clipboard, a magnifier, a sorting tag, a severity dial, a control pyramid,
 * a forked arrow, a status switch and a notebook with a tick. The arrows are
 * round rails with arrowheads; the object card is a printed card with its
 * chips as pill labels and the kit's lit stop octagon. No person (S10).
 */
import type { ReactNode } from 'react';
import { BlurMask, Circle, Group, Line, LinearGradient, Path, RoundedRect, vec } from '@shopify/react-native-skia';
import { FigLabels, FigureCanvas } from '../../../grounding/pages/DecisionCards';
import { FigWords } from '../figureWords';
import { Card, StopSign } from '../../../grounding/art/sharedB/finish';
import { ARROWS, BOX, CARD, CHIP_HEIGHT, DECISION_CHIPS, INK, KEY_SWATCHES, LABELS, STATUS_CHIPS, STEPS, STEP_SIZE, STOP, octagon } from './geometry';

function arrowTip(x1: number, y1: number, x2: number, y2: number): string {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const l = 7;
  const s = 4;
  const bx = x2 - l * Math.cos(a);
  const by = y2 - l * Math.sin(a);
  return `M${x2} ${y2} L${bx + s * Math.sin(a)} ${by - s * Math.cos(a)} L${bx - s * Math.sin(a)} ${by + s * Math.cos(a)} Z`;
}

const ICON = '#b9bec8';

/** A step's icon, drawn in a 16 × 12 box whose center is (cx, cy). */
function StepIcon({ n, cx, cy, tint }: { n: number; cx: number; cy: number; tint: string }) {
  const x = cx - 8;
  const y = cy - 6;
  const st = (d: string, c = ICON, w = 0.9): ReactNode => <Path path={d} style="stroke" strokeWidth={w} strokeCap="round" strokeJoin="round" color={c} />;
  switch (n) {
    case 1: // the site: a plan with rooms and a pin
      return (
        <Group>
          {st(`M${x} ${y + 2} h16 v10 h-16 Z M${x + 7} ${y + 2} v6 M${x} ${y + 8} h7`)}
          <Path path={`M${x + 12} ${y + 7.5} C${x + 9.4} ${y + 4.5} ${x + 9.6} ${y + 1} ${x + 12} ${y + 1} C${x + 14.4} ${y + 1} ${x + 14.6} ${y + 4.5} ${x + 12} ${y + 7.5} Z`} color={INK.title} />
          <Circle cx={x + 12} cy={y + 3.2} r={0.8} color="#16181d" />
        </Group>
      );
    case 2: // the brief: a clipboard
      return (
        <Group>
          <RoundedRect x={x + 3} y={y} width={10} height={12} r={1} color="rgba(111,168,255,0.12)" />
          {st(`M${x + 3} ${y + 1} h10 v11 h-10 Z`, tint)}
          <RoundedRect x={x + 5.5} y={y - 0.8} width={5} height={2} r={0.6} color={tint} />
          {st(`M${x + 5} ${y + 4.5} h6 M${x + 5} ${y + 7} h6 M${x + 5} ${y + 9.5} h4`, tint, 0.6)}
        </Group>
      );
    case 3: // inspect: a magnifier
      return (
        <Group>
          <Circle cx={x + 6.5} cy={y + 5} r={4} color="rgba(159,208,255,0.12)" />
          {st(`M${x + 9.4} ${y + 7.9} L${x + 13.5} ${y + 12}`, ICON, 1.8)}
          <Circle cx={x + 6.5} cy={y + 5} r={4} style="stroke" strokeWidth={1} color={ICON} />
        </Group>
      );
    case 4: // classify: a sorting tag with three tiers
      return (
        <Group>
          {st(`M${x + 2} ${y + 1} h9 l4 5 l-4 5 h-9 Z`)}
          <Circle cx={x + 11.4} cy={y + 6} r={0.9} color={ICON} />
          <RoundedRect x={x + 3.5} y={y + 3} width={5} height={1.2} r={0.5} color="#5bff85" />
          <RoundedRect x={x + 3.5} y={y + 5.4} width={5} height={1.2} r={0.5} color="#ffc64d" />
          <RoundedRect x={x + 3.5} y={y + 7.8} width={5} height={1.2} r={0.5} color="#ff6b5e" />
        </Group>
      );
    case 5: // who and how badly: a severity dial
      return (
        <Group>
          <Path path={`M${x + 1} ${y + 11} A7 7 0 0 1 ${x + 5.2} ${y + 4.6}`} style="stroke" strokeWidth={1.6} color="#5bff85" />
          <Path path={`M${x + 5.2} ${y + 4.6} A7 7 0 0 1 ${x + 10.8} ${y + 4.6}`} style="stroke" strokeWidth={1.6} color="#ffc64d" />
          <Path path={`M${x + 10.8} ${y + 4.6} A7 7 0 0 1 ${x + 15} ${y + 11}`} style="stroke" strokeWidth={1.6} color="#ff6b5e" />
          {st(`M${x + 8} ${y + 11} L${x + 12} ${y + 6.4}`, ICON, 1)}
          <Circle cx={x + 8} cy={y + 11} r={1.2} color={ICON} />
        </Group>
      );
    case 6: // controls: the hierarchy, widest first
      return (
        <Group>
          {[0, 1, 2, 3].map((i) => (
            <RoundedRect key={i} x={x + i * 2} y={y + i * 3} width={16 - i * 4} height={2.2} r={0.6} color={ICON} opacity={1 - i * 0.18} />
          ))}
        </Group>
      );
    case 7: // decision: a forked arrow
      return (
        <Group>
          {st(`M${x + 1} ${y + 6} h6 M${x + 7} ${y + 6} L${x + 13} ${y + 1.5} M${x + 7} ${y + 6} L${x + 13} ${y + 10.5}`, ICON, 1.1)}
          <Path path={arrowTip(x + 7, y + 6, x + 14.5, y + 0.4)} color={ICON} />
          <Path path={arrowTip(x + 7, y + 6, x + 14.5, y + 11.6)} color={ICON} />
        </Group>
      );
    case 8: // simulated state: a status switch
      return (
        <Group>
          <RoundedRect x={x + 1} y={y + 2.5} width={14} height={7} r={3.5} color="rgba(91,255,133,0.18)" />
          <RoundedRect x={x + 1} y={y + 2.5} width={14} height={7} r={3.5} style="stroke" strokeWidth={0.9} color="#5bff85" />
          <Circle cx={x + 11.5} cy={y + 6} r={2.6} color="#e6e6e6" />
        </Group>
      );
    default: // debrief: a notebook with a tick
      return (
        <Group>
          {st(`M${x + 2} ${y} h11 v12 h-11 Z`)}
          {st(`M${x + 4} ${y + 3} h7 M${x + 4} ${y + 5.5} h4`, ICON, 0.6)}
          {st(`M${x + 5.5} ${y + 8.5} l1.6 1.6 l3.4 -3.4`, '#5bff85', 1.1)}
          {[1.5, 5, 8.5].map((t) => (
            <Circle key={t} cx={x + 2} cy={y + t + 1} r={0.6} color="#16181d" />
          ))}
        </Group>
      );
  }
}

function Drawing() {
  return (
    <Group>
      {ARROWS.map(([x1, y1, x2, y2], i) => (
        <Group key={i}>
          <Line p1={vec(x1 + 0.6, y1 + 1.2)} p2={vec(x2 + 0.6, y2 + 1.2)} color="rgba(0,0,0,0.55)" strokeWidth={2.4} />
          <Line p1={vec(x1, y1)} p2={vec(x2, y2)} color={INK.arrow} strokeWidth={1.8} />
          <Path path={arrowTip(x1, y1, x2, y2)} color={INK.arrow} />
        </Group>
      ))}
      {STEPS.map((s) => {
        const ink = s.brief ? INK.brief : INK.step;
        return (
          <Group key={s.n}>
            <Card x={s.x} y={s.y} w={STEP_SIZE.w} h={STEP_SIZE.h} r={6} fill={ink.fill} edge={ink.stroke} width={1.2} head={19} />
            <StepIcon n={s.n} cx={s.n === 5 ? s.x + STEP_SIZE.w - 14 : s.x + STEP_SIZE.w / 2} cy={s.n === 5 ? s.y + 32 : s.y + 31} tint={ink.stroke} />
          </Group>
        );
      })}

      <Card x={CARD.x} y={CARD.y} w={CARD.w} h={CARD.h} r={8} fill={INK.card.fill} edge={INK.card.stroke} width={1.2} head={16} />
      {/* a punched hole and the card's corner fold, as on a printed inspection card */}
      <Circle cx={CARD.x + CARD.w - 10} cy={CARD.y + 8} r={2.4} color="#07080a" />
      <Circle cx={CARD.x + CARD.w - 10} cy={CARD.y + 8} r={2.4} style="stroke" strokeWidth={0.6} color={INK.card.stroke} />
      {[...STATUS_CHIPS, ...DECISION_CHIPS].map((c) => (
        <Group key={c.text}>
          <RoundedRect x={c.x + 0.5} y={c.y + 0.5} width={c.w - 1} height={CHIP_HEIGHT - 1} r={4}>
            <LinearGradient start={vec(0, c.y)} end={vec(0, c.y + CHIP_HEIGHT)} colors={['rgba(255,255,255,0.07)', 'rgba(255,255,255,0.01)']} />
          </RoundedRect>
          <RoundedRect x={c.x + 0.5} y={c.y + 0.5} width={c.w - 1} height={CHIP_HEIGHT - 1} r={4} style="stroke" strokeWidth={1.2} color={c.color} />
        </Group>
      ))}
      <Circle cx={STOP.cx} cy={STOP.cy} r={STOP.r + 2} color="rgba(216,54,42,0.18)">
        <BlurMask blur={3} style="normal" />
      </Circle>
      <StopSign d={octagon(STOP.cx, STOP.cy, STOP.r)} cx={STOP.cx} cy={STOP.cy} r={STOP.r} />
    </Group>
  );
}

export function WorkflowFigure({ keyItems, a11yLabel }: { keyItems: readonly string[]; a11yLabel: string }) {
  return (
    <FigureCanvas
      box={BOX}
      figureAnchor="sa.15.workflow"
      keyAnchor="sa.15.key"
      keyItems={keyItems}
      swatches={KEY_SWATCHES}
      a11yLabel={a11yLabel}
      draw={() => <Drawing />}
      overlay={(k) => (
        <FigWords>
          <FigLabels labels={LABELS} k={k} />
        </FigWords>
      )}
    />
  );
}
