/**
 * Lesson 11 drawing — HOW IT LOOKS: the fault tree. Skia boxes and arrows from
 * geometry.ts (the stop-work path in red, every other arrow gray), the words
 * as Text over it, the KEY (the lesson's figure.key) in the same frame.
 * Static.
 */
import { Group, Path } from '@shopify/react-native-skia';
import { FigLabels, FigureCanvas } from '../../pages/DecisionCards';
import { FigWords } from '../figureKey/figWords';
import { INK } from '../figureKey/types';
import { Card, StopSign, mkP } from '../sharedB/finish';
import { ARROWS, BOX, KEY_SWATCHES, LABELS, NODES, STOP_SYMBOL, headDown, octagon } from './geometry';

const NODE_INK: Record<keyof typeof NODES, { fill: string; edge: string; width: number; head: number }> = {
  hazard: { fill: '#1a160c', edge: INK.title, width: 1.6, head: 16 },
  stop: { fill: '#200c0a', edge: INK.stop, width: 1.8, head: 0 },
  evidence: { fill: '#0f141c', edge: '#9fd0ff', width: 1.2, head: 0 },
  test: { fill: '#0f141c', edge: '#9fd0ff', width: 1.2, head: 0 },
  verify: { fill: '#0d1a12', edge: INK.PE, width: 1.4, head: 0 },
};

function Drawing() {
  const ev = NODES.evidence;
  return (
    <Group>
      {/* arrows first, so each box sits over its arrow's tail */}
      {(Object.keys(ARROWS) as (keyof typeof ARROWS)[]).map((id) => {
        const a = ARROWS[id];
        const c = id === 'stop' ? INK.stop : '#c9ccd2';
        const w = id === 'stop' ? 2.6 : 2;
        return (
          <Group key={id}>
            <Group transform={[{ translateX: 0.8 }, { translateY: 1.2 }]}>
              <Path path={mkP(a.d)} style="stroke" strokeWidth={w + 0.6} strokeJoin="round" color="rgba(0,0,0,0.5)" />
            </Group>
            <Path path={mkP(a.d)} style="stroke" strokeWidth={w} strokeJoin="round" color={c} />
            <Path path={mkP(headDown(a.head.x, a.head.y))} color={c} />
          </Group>
        );
      })}
      {(Object.keys(NODES) as (keyof typeof NODES)[]).map((id) => {
        const n = NODES[id];
        const ink = NODE_INK[id];
        return <Card key={id} x={n.x} y={n.y} w={n.w} h={n.h} r={6} fill={ink.fill} edge={ink.edge} width={ink.width} head={ink.head} />;
      })}
      {/* the evidence card's folded corner: the fold and its shadow */}
      <Path path={mkP(`M${ev.x + ev.w - 14} ${ev.y + 0.5} L${ev.x + ev.w - 0.5} ${ev.y + 14} L${ev.x + ev.w - 14} ${ev.y + 14} Z`)} color="#3a4d66" />
      <Path path={mkP(`M${ev.x + ev.w - 14} ${ev.y + 14} L${ev.x + ev.w - 0.5} ${ev.y + 14} L${ev.x + ev.w - 2} ${ev.y + 16} L${ev.x + ev.w - 14} ${ev.y + 16} Z`)} color="rgba(0,0,0,0.35)" />
      <Path path={mkP(`M${ev.x + ev.w - 14} ${ev.y + 0.5} L${ev.x + ev.w - 0.5} ${ev.y + 14}`)} style="stroke" strokeWidth={0.8} color="#9fd0ff" />
      {/* the stop-work symbol */}
      <StopSign d={octagon(STOP_SYMBOL.cx, STOP_SYMBOL.cy, STOP_SYMBOL.r)} cx={STOP_SYMBOL.cx} cy={STOP_SYMBOL.cy} r={STOP_SYMBOL.r} />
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
      overlay={(k) => (
        // One spoken description per drawing (owner answer F1): the words over it are hidden from a screen reader.
        <FigWords>
          <FigLabels labels={LABELS} k={k} />
        </FigWords>
      )}
    />
  );
}
