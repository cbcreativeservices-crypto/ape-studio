/**
 * Lesson 11 drawing — HOW IT LOOKS: the fault tree. Skia boxes and arrows from
 * geometry.ts (the stop-work path in red, every other arrow gray), the words
 * as Text over it, the KEY (the lesson's figure.key) in the same frame.
 * Static.
 */
import { Group, Path, RoundedRect } from '@shopify/react-native-skia';
import { FigLabels, FigureCanvas } from '../../pages/DecisionCards';
import { INK } from '../figureKey/types';
import { ARROWS, BOX, KEY_SWATCHES, LABELS, NODES, STOP_SYMBOL, headDown, octagon } from './geometry';

const NODE_INK: Record<keyof typeof NODES, { fill: string; edge: string; width: number }> = {
  hazard: { fill: '#1a160c', edge: INK.title, width: 1.6 },
  stop: { fill: '#200c0a', edge: INK.stop, width: 1.8 },
  evidence: { fill: '#0f141c', edge: '#9fd0ff', width: 1.2 },
  test: { fill: '#0f141c', edge: '#9fd0ff', width: 1.2 },
  verify: { fill: '#0d1a12', edge: INK.PE, width: 1.4 },
};

function Drawing() {
  const ev = NODES.evidence;
  return (
    <Group>
      {(Object.keys(NODES) as (keyof typeof NODES)[]).map((id) => {
        const n = NODES[id];
        const ink = NODE_INK[id];
        return (
          <Group key={id}>
            <RoundedRect x={n.x} y={n.y} width={n.w} height={n.h} r={6} color={ink.fill} />
            <RoundedRect x={n.x + 0.5} y={n.y + 0.5} width={n.w - 1} height={n.h - 1} r={6} style="stroke" strokeWidth={ink.width} color={ink.edge} />
          </Group>
        );
      })}
      {/* the evidence card's folded corner */}
      <Path path={`M${ev.x + ev.w - 14} ${ev.y + 0.5} L${ev.x + ev.w - 0.5} ${ev.y + 14} L${ev.x + ev.w - 14} ${ev.y + 14} Z`} color="#2b3a4f" />
      {/* the stop-work symbol */}
      <Path path={octagon(STOP_SYMBOL.cx, STOP_SYMBOL.cy, STOP_SYMBOL.r)} color="#d8362a" />
      <Path path={octagon(STOP_SYMBOL.cx, STOP_SYMBOL.cy, STOP_SYMBOL.r)} style="stroke" strokeWidth={1} color="#ffd0c8" />
      <RoundedRect x={STOP_SYMBOL.cx - 6} y={STOP_SYMBOL.cy - 1.6} width={12} height={3.2} r={0.6} color="#ffffff" />
      {/* arrows */}
      {(Object.keys(ARROWS) as (keyof typeof ARROWS)[]).map((id) => {
        const a = ARROWS[id];
        const c = id === 'stop' ? INK.stop : '#c9ccd2';
        return (
          <Group key={id}>
            <Path path={a.d} style="stroke" strokeWidth={id === 'stop' ? 2.6 : 2} strokeJoin="round" color={c} />
            <Path path={headDown(a.head.x, a.head.y)} color={c} />
          </Group>
        );
      })}
    </Group>
  );
}

export function FaultTreeFigure({ keyItems, a11yLabel }: { keyItems: readonly string[]; a11yLabel: string }) {
  return (
    <FigureCanvas
      box={BOX}
      figureAnchor="ge.11.tree"
      keyAnchor="ge.11.key"
      keyItems={keyItems}
      swatches={KEY_SWATCHES}
      a11yLabel={a11yLabel}
      draw={() => <Drawing />}
      overlay={(k) => <FigLabels labels={LABELS} k={k} />}
    />
  );
}
