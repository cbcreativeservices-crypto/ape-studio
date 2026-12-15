/**
 * Lesson 12 drawing — HOW IT LOOKS: the job timeline, the emergency card and
 * the report card. Skia panels, ticks and the stop-work symbol from
 * geometry.ts; the words as Text over it; the KEY (the lesson's figure.key)
 * in the same frame. No person is drawn (D10). Static.
 */
import { Circle, Group, Line, LinearGradient, Path, RoundedRect, vec } from '@shopify/react-native-skia';
import { FigLabels, FigureCanvas } from '../../pages/DecisionCards';
import { FigWords } from '../figureKey/figWords';
import { INK } from '../figureKey/types';
import { octagon } from '../faultTree/geometry';
import { Card, Shadow, StopSign, mkP } from '../sharedB/finish';
import { BAR, BOX, COL, COLUMNS, EMERGENCY, ITEM, KEY_SWATCHES, LABELS, REPORT } from './geometry';

function Drawing() {
  const s = EMERGENCY.stop;
  return (
    <Group>
      {/* the timeline bar: a raised rail with an arrowhead (the job runs left to right) */}
      <Line p1={vec(BAR.x0 + 0.6, BAR.y + 1.2)} p2={vec(BAR.x1 - 6, BAR.y + 1.2)} color="rgba(0,0,0,0.5)" strokeWidth={3} />
      <RoundedRect x={BAR.x0} y={BAR.y - 1.4} width={BAR.x1 - 6 - BAR.x0} height={2.8} r={1.4}>
        <LinearGradient start={vec(0, BAR.y - 1.4)} end={vec(0, BAR.y + 1.4)} colors={['#9a9faa', '#6a6e78', '#3a3d44']} />
      </RoundedRect>
      <Path path={mkP(`M${BAR.x1} ${BAR.y} L${BAR.x1 - 8} ${BAR.y - 5} L${BAR.x1 - 8} ${BAR.y + 5} Z`)} color="#6a6e78" />
      {COLUMNS.map((c) => (
        <Group key={c.id}>
          {/* the stage's marker on the bar */}
          <Circle cx={c.x + COL.w / 2 + 0.5} cy={BAR.y + 0.8} r={4.4} color="rgba(0,0,0,0.5)" />
          <Circle cx={c.x + COL.w / 2} cy={BAR.y} r={4.2}>
            <LinearGradient start={vec(c.x + COL.w / 2 - 4, BAR.y - 4)} end={vec(c.x + COL.w / 2 + 4, BAR.y + 4)} colors={['#ffe08a', INK.title, '#b07a14']} />
          </Circle>
          {/* the column: a printed checklist card with a header band */}
          <Card x={c.x} y={COL.y} w={COL.w} h={COL.h} r={7} fill={INK.panel} edge={INK.panelEdge} width={1} head={18} />
          {c.items.map((_, i) => {
            const y = ITEM.y0 + i * ITEM.step;
            return (
              <Group key={i}>
                {/* a tick box with its check: a recessed square, the tick drawn in */}
                <RoundedRect x={c.x + 8} y={y} width={ITEM.tick} height={ITEM.tick} r={2} color="#0a0b0e" />
                <RoundedRect x={c.x + 8} y={y} width={ITEM.tick} height={ITEM.tick} r={2} style="stroke" strokeWidth={1.4} color={INK.title} />
                <Path path={mkP(`M${c.x + 10.2} ${y + 5.6} L${c.x + 12.8} ${y + 8.4} L${c.x + 17} ${y + 2.6}`)} style="stroke" strokeWidth={1.6} strokeCap="round" strokeJoin="round" color={INK.title} />
                {i < c.items.length - 1 ? <Line p1={vec(c.x + 8, y + ITEM.step - 8)} p2={vec(c.x + COL.w - 8, y + ITEM.step - 8)} color="rgba(255,255,255,0.05)" strokeWidth={0.6} /> : null}
              </Group>
            );
          })}
        </Group>
      ))}

      {/* the emergency card, with the stop-work symbol */}
      <Card x={EMERGENCY.x} y={EMERGENCY.y} w={EMERGENCY.w} h={EMERGENCY.h} r={8} fill="#200c0a" edge={INK.stop} width={1.6} head={24} />
      <StopSign d={octagon(s.cx, s.cy, s.r)} cx={s.cx} cy={s.cy} r={s.r} />

      {/* the report card: a form with its six numbered lines ruled */}
      <Card x={REPORT.x} y={REPORT.y} w={REPORT.w} h={REPORT.h} r={8} fill="#1a160c" edge={INK.title} width={1.4} head={22} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Line key={i} p1={vec(REPORT.x + 10, REPORT.y + 41 + i * 15.5)} p2={vec(REPORT.x + REPORT.w - 10, REPORT.y + 41 + i * 15.5)} color="rgba(255,198,77,0.14)" strokeWidth={0.6} />
      ))}
      <Shadow x={REPORT.x + REPORT.w - 22} y={REPORT.y - 4} w={14} h={8} r={1.5} blur={1} dx={0.5} dy={1} />
      <RoundedRect x={REPORT.x + REPORT.w - 22} y={REPORT.y - 4} width={14} height={8} r={1.5}>
        <LinearGradient start={vec(0, REPORT.y - 4)} end={vec(0, REPORT.y + 4)} colors={['#c9ccd2', '#7d8189']} />
      </RoundedRect>
    </Group>
  );
}

export function JobTimelineFigure({ keyItems, a11yLabel }: { keyItems: readonly string[]; a11yLabel: string }) {
  return (
    <FigureCanvas
      box={BOX}
      figureAnchor="ge.12.timeline"
      keyAnchor="ge.12.key"
      keyItems={keyItems}
      swatches={KEY_SWATCHES}
      a11yLabel={a11yLabel}
      draw={() => <Drawing />}
      overlay={(k) => (
        // One spoken description per drawing (owner answer F1): the words over it are hidden from a screen reader.
        <FigWords>
          <FigLabels labels={LABELS} k={k} />
        </FigWords>
      )}
    />
  );
}
