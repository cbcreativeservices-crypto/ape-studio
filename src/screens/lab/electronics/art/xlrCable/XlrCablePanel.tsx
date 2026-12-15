/**
 * Electronics Workbench lab, Lesson 5: THE LETTERED XLR CABLE panel. Draws what art/xlrCable/geometry.ts lays out:
 * the near plug's face (MALE: three metal pins in a dark insert, the latch slot at the top of the shell), the cable,
 * the far plug's face (FEMALE: three socket holes in a lighter insert, the latch tab at the top), the molded pin
 * numbers, and the probe tips (a ring on the touched pin, a metal needle out past the shell, the lead's word).
 * Static, no timers. Every word is a LabelBox of the layout (PanelWords draws them).
 * Builder BENCH-B, 2026-12-14 (pass 2).
 *
 *   <XlrCablePanel w={w} h={h} ts={ts} letter="C" flexed={false} nearPin={2} farPin={2} />
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { Canvas, Circle, Group, Line, RoundedRect, vec } from '@shopify/react-native-skia';
import { INK } from '../../../grounding/art/sharedB/parts';
import { JACKET, Jacket, RoundRecess } from '../../../grounding/art/sharedB/finish';
import type { LabelBox } from '../panels/geometry';
import { PANEL_INK, PanelWords } from '../panels/swatches';
import type { KeyCell } from '../../bench/benchTypes';
import { XLR_MALE_FRONT } from '../solder/geometry';
import { XLR_MM, xlrLayout, type PinNo, type XlrFace, type XlrLayout } from './geometry';

export type XlrCablePanelProps = { w: number; h: number; ts: number; letter: string; flexed: boolean; nearPin: PinNo; farPin: PinNo };

const SHELL = { base: '#9aa0aa', edge: '#3c4048' } as const;
const INSERT = { male: '#121317', female: '#2a2c33' } as const;
const METAL = '#d9c27a';
const NEEDLE = '#c8ccd4';

function wordColor(l: LabelBox): string {
  switch (l.role) {
    case 'leadRed':
      return PANEL_INK.redWord;
    case 'leadBlack':
      return PANEL_INK.blackWord;
    case 'end':
      return INK.dim;
    default:
      return INK.print;
  }
}

/** One plug seen from its face. */
function Face({ F }: { F: XlrFace }) {
  const male = F.gender === 'male';
  return (
    <Group>
      <Circle cx={F.c.x} cy={F.c.y} r={F.shellR} color={SHELL.base} />
      <Circle cx={F.c.x} cy={F.c.y} r={F.shellR} style="stroke" strokeWidth={0.8} color={SHELL.edge} />
      <Circle cx={F.c.x} cy={F.c.y} r={F.insertR} color={male ? INSERT.male : INSERT.female} />
      {/* the latch: a slot cut into the male shell, a tab standing on the female insert */}
      <RoundedRect x={F.key.x} y={F.key.y} width={F.key.w} height={F.key.h} r={F.key.w * 0.2} color={male ? INSERT.male : SHELL.base} />
      {([1, 2, 3] as const).map((p) =>
        male ? (
          <Circle key={p} cx={F.pins[p].x} cy={F.pins[p].y} r={F.pinR} color={METAL} />
        ) : (
          <Group key={p}>
            <Circle cx={F.pins[p].x} cy={F.pins[p].y} r={F.pinR * 1.25} color="#4a4d55" />
            <RoundRecess cx={F.pins[p].x} cy={F.pins[p].y} r={F.pinR} />
          </Group>
        ),
      )}
    </Group>
  );
}

export function XlrCablePanel({ w, h, ts, letter, flexed, nearPin, farPin }: XlrCablePanelProps) {
  const L = useMemo<XlrLayout>(() => xlrLayout(w, h, ts, { letter, flexed, nearPin, farPin }), [w, h, ts, letter, flexed, nearPin, farPin]);
  const d = L.cable.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');
  return (
    <View style={{ width: w, height: h }} pointerEvents="none">
      <Canvas style={{ width: w, height: h }}>
        <Jacket d={d} w={L.cableW} ink={JACKET.gray} cap="butt" />
        <Face F={L.near} />
        <Face F={L.far} />
        {L.probes.map((p) => {
          const ink = p.lead === 'red' ? PANEL_INK.redWord : PANEL_INK.blackWord;
          return (
            <Group key={p.lead}>
              <Line p1={vec(p.from.x, p.from.y)} p2={vec(p.to.x, p.to.y)} color={NEEDLE} strokeWidth={Math.max(1, 1.2 * ts)} strokeCap="round" />
              <Circle cx={p.pin.x} cy={p.pin.y} r={p.ringR} style="stroke" strokeWidth={Math.max(1, 1.1 * ts)} color={ink} />
            </Group>
          );
        })}
      </Canvas>
      <PanelWords labels={L.labels} color={wordColor} />
    </View>
  );
}

/** The KEY cell for "XLR plug": a male face as the drawing shows it. */
export function xlrFaceSwatch(): KeyCell {
  const c = { x: 12, y: 6 };
  const r = 5.6;
  const s = r / XLR_MM.shellR;
  const pins = ([1, 2, 3] as const).map((n) => ({ x: c.x + XLR_MALE_FRONT[n].x * s, y: c.y + XLR_MALE_FRONT[n].y * s }));
  return {
    swatch: (
      <Group>
        <Circle cx={c.x} cy={c.y} r={r} color={SHELL.base} />
        <Circle cx={c.x} cy={c.y} r={XLR_MM.insertR * s} color={INSERT.male} />
        {pins.map((p, i) => (
          <Circle key={i} cx={p.x} cy={p.y} r={Math.max(0.9, XLR_MM.pinR * s)} color={METAL} />
        ))}
      </Group>
    ),
  };
}

/** The KEY cell for "NEAR and FAR": a short cable between two plugs, as the drawing shows it. */
export function xlrEndsSwatch(): KeyCell {
  return {
    swatch: (
      <Group>
        <Jacket d="M5 6 L19 6" w={2.2} ink={JACKET.gray} cap="butt" />
        <Circle cx={4} cy={6} r={3.4} color={SHELL.base} />
        <Circle cx={20} cy={6} r={3.4} color={SHELL.base} />
      </Group>
    ),
  };
}
