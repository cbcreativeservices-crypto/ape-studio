/**
 * Electronics Workbench lab: THE RESISTOR CLOSE UP PANEL (Lesson 3's COLOR BANDS view). Skia paints what
 * geometry.ts `bandsLayout` returns: the leads, the body with rounded end caps, the four bands, a leader from
 * each band to its words. Every word is RN Text over the canvas (sharedB Lbl, never under 9 pt). Static.
 *
 * Not accessible itself: the bench gives the picture its words (the model's summary).
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { Canvas, Group, Line, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { INK, Lbl } from '../../../grounding/art/sharedB/parts';
import { TEXT_SLACK } from '../schematic/geometry';
import { BODY_EDGE, BODY_INK, LEAD_INK, bandsLayout, type BandsInput, type BandsLabel } from './geometry';

const TONE_INK: Record<BandsLabel['tone'], string> = { head: INK.print, sub: INK.dim, part: INK.dim, value: INK.print };
const LBL_CENTER = 0.045;

export function BandsPanel({ w, h, ts, input }: { w: number; h: number; ts: number; input: BandsInput }) {
  const L = useMemo(() => bandsLayout(input, w, h, ts), [input, w, h, ts]);
  const b = L.body;
  return (
    <View style={{ width: w, height: h }} pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants">
      <Canvas style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}>
        {L.leads.map((ld, i) => (
          <Line key={`l${i}`} p1={vec(ld.x0, ld.y)} p2={vec(ld.x1, ld.y)} strokeWidth={ld.w} strokeCap="butt" color={LEAD_INK} />
        ))}
        <Group clip={{ x: b.x, y: b.y, width: b.w, height: b.h }}>
          <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={L.radius} color={BODY_INK} />
          {L.bands.map((bd, i) => (
            <Rect key={`b${i}`} x={bd.x} y={b.y} width={bd.w} height={b.h} color={bd.ink} />
          ))}
        </Group>
        <RoundedRect x={b.x} y={b.y} width={b.w} height={b.h} r={L.radius} style="stroke" strokeWidth={Math.max(1, L.k * 0.12)} color={BODY_EDGE} />
        {L.leaders.map((ld, i) => (
          <Line key={`d${i}`} p1={vec(ld.a.x, ld.a.y)} p2={vec(ld.b.x, ld.b.y)} strokeWidth={Math.max(1, ts)} strokeCap="round" color={INK.faint} />
        ))}
      </Canvas>
      {L.labels.map((l) => (
        <Lbl key={l.id} x={l.x + l.w / 2} y={l.y + l.h / 2 + LBL_CENTER * l.fs} fs={l.fs} width={l.w + TEXT_SLACK * ts} color={TONE_INK[l.tone]}>
          {l.text}
        </Lbl>
      ))}
    </View>
  );
}

export default BandsPanel;
