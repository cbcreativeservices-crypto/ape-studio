/**
 * Electronics Workbench lab: the close up's KEY marks, the same body and bands the drawing uses, in the key's
 * 24 × 12 box (bench KeyCell). Each swatch is a short resistor body with ONE band picked out by a tick above it,
 * so the key line's words (band 1 and 2, band 3, band 4) match a place on the part, not a color alone.
 */
import { Group, Line, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { INK } from '../../../grounding/art/sharedB/parts';
import type { KeyCell } from '../../bench/benchTypes';
import { BAND_INK, BODY_EDGE, BODY_INK, LEAD_INK, type BandInk } from './geometry';

export type BandsSwatchName = 'digits' | 'multiplier' | 'tolerance';

const BANDS: readonly { x: number; ink: BandInk }[] = [
  { x: 7.2, ink: 'brown' },
  { x: 9.6, ink: 'black' },
  { x: 12, ink: 'red' },
  { x: 16.6, ink: 'gold' },
];
const PICK: Readonly<Record<BandsSwatchName, readonly number[]>> = { digits: [0, 1], multiplier: [2], tolerance: [3] };

export function bandsSwatch(name: BandsSwatchName): KeyCell {
  return {
    swatch: (
      <Group>
        <Line p1={vec(0.5, 7.5)} p2={vec(23.5, 7.5)} strokeWidth={1} color={LEAD_INK} />
        <RoundedRect x={5} y={4.5} width={14} height={6} r={2.4} color={BODY_INK} />
        {BANDS.map((b, i) => (
          <Rect key={i} x={b.x - 0.75} y={4.5} width={1.5} height={6} color={BAND_INK[b.ink]} />
        ))}
        <RoundedRect x={5} y={4.5} width={14} height={6} r={2.4} style="stroke" strokeWidth={0.6} color={BODY_EDGE} />
        {PICK[name].map((i) => (
          <Line key={`t${i}`} p1={vec(BANDS[i]!.x, 0.6)} p2={vec(BANDS[i]!.x, 3.4)} strokeWidth={1.1} strokeCap="round" color={INK.print} />
        ))}
      </Group>
    ),
  };
}
