/**
 * Lesson 12 drawing — HOW IT LOOKS: the job timeline, the emergency card and
 * the report card. Skia panels, ticks and the stop-work symbol from
 * geometry.ts; the words as Text over it; the KEY (the lesson's figure.key)
 * in the same frame. No person is drawn (D10). Static.
 */
import { Group, Line, Path, RoundedRect, vec } from '@shopify/react-native-skia';
import { FigLabels, FigureCanvas } from '../../pages/DecisionCards';
import { INK } from '../figureKey/types';
import { octagon } from '../faultTree/geometry';
import { BAR, BOX, COL, COLUMNS, EMERGENCY, ITEM, KEY_SWATCHES, LABELS, REPORT } from './geometry';

function Drawing() {
  const s = EMERGENCY.stop;
  return (
    <Group>
      {/* the timeline bar */}
      <Line p1={vec(BAR.x0, BAR.y)} p2={vec(BAR.x1 - 6, BAR.y)} color="#6a6e78" strokeWidth={2} />
      <Path path={`M${BAR.x1} ${BAR.y} L${BAR.x1 - 8} ${BAR.y - 5} L${BAR.x1 - 8} ${BAR.y + 5} Z`} color="#6a6e78" />
      {COLUMNS.map((c) => (
        <Group key={c.id}>
          <Line p1={vec(c.x + COL.w / 2, BAR.y - 5)} p2={vec(c.x + COL.w / 2, BAR.y + 5)} color={INK.title} strokeWidth={2} />
          <RoundedRect x={c.x} y={COL.y} width={COL.w} height={COL.h} r={7} color={INK.panel} />
          <RoundedRect x={c.x + 0.5} y={COL.y + 0.5} width={COL.w - 1} height={COL.h - 1} r={7} style="stroke" strokeWidth={1} color={INK.panelEdge} />
          {c.items.map((_, i) => {
            const y = ITEM.y0 + i * ITEM.step;
            return (
              <Group key={i}>
                <RoundedRect x={c.x + 8} y={y} width={ITEM.tick} height={ITEM.tick} r={2} style="stroke" strokeWidth={1.4} color={INK.title} />
                <Path path={`M${c.x + 10.2} ${y + 5.6} L${c.x + 12.8} ${y + 8.4} L${c.x + 17} ${y + 2.6}`} style="stroke" strokeWidth={1.6} color={INK.title} />
              </Group>
            );
          })}
        </Group>
      ))}

      {/* the emergency card, with the stop-work symbol */}
      <RoundedRect x={EMERGENCY.x} y={EMERGENCY.y} width={EMERGENCY.w} height={EMERGENCY.h} r={8} color="#200c0a" />
      <RoundedRect x={EMERGENCY.x + 0.75} y={EMERGENCY.y + 0.75} width={EMERGENCY.w - 1.5} height={EMERGENCY.h - 1.5} r={8} style="stroke" strokeWidth={1.6} color={INK.stop} />
      <Path path={octagon(s.cx, s.cy, s.r)} color="#d8362a" />
      <Path path={octagon(s.cx, s.cy, s.r)} style="stroke" strokeWidth={1} color="#ffd0c8" />
      <RoundedRect x={s.cx - 5.5} y={s.cy - 1.5} width={11} height={3} r={0.6} color="#ffffff" />

      {/* the report card */}
      <RoundedRect x={REPORT.x} y={REPORT.y} width={REPORT.w} height={REPORT.h} r={8} color="#1a160c" />
      <RoundedRect x={REPORT.x + 0.75} y={REPORT.y + 0.75} width={REPORT.w - 1.5} height={REPORT.h - 1.5} r={8} style="stroke" strokeWidth={1.4} color={INK.title} />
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
      overlay={(k) => <FigLabels labels={LABELS} k={k} />}
    />
  );
}
