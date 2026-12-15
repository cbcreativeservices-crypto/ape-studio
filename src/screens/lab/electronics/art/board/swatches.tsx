/**
 * Electronics Workbench lab, Lesson 19: the circuit board's KEY marks, each the same mark the board drawing paints
 * (scene.tsx PCB_INK), in the KEY's 24 × 12 box (bench KeyCell). Static Skia; a letter only where the mark is one.
 *   resistor      a beige body with four bands and its leads       capacitor   an electrolytic can with its stripe
 *   plus          the "+" printed on the board (a letter)           chip        U1's body with its pin-1 notch and pins
 *   header        a 2-pin header with its pads                      test_point  a test point's pad and hole
 *   via           a ring with a dot                                 plane       shaded copper with a clearance
 *   lit           a lit track (glow and bright core)                return      the return loop's line, solid then dashed
 *   seen_through  a faint part over bright bottom copper (the bottom layer seen through the board)
 */
import { Circle, DashPathEffect, Group, Line, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import type { KeyCell } from '../../bench/benchTypes';
import { BAND_INK, BODY_EDGE, BODY_INK, LEAD_INK } from '../resistorBands/geometry';
import { PCB_INK } from './scene';

export type PcbSwatchName = 'resistor' | 'capacitor' | 'plus' | 'chip' | 'header' | 'test_point' | 'via' | 'plane' | 'lit' | 'return' | 'seen_through';

export const PCB_SWATCH_NAMES: readonly PcbSwatchName[] = ['resistor', 'capacitor', 'plus', 'chip', 'header', 'test_point', 'via', 'plane', 'lit', 'return', 'seen_through'];

const board = <Rect x={0.5} y={0.5} width={23} height={11} color={PCB_INK.mask} />;

export function pcbSwatch(name: PcbSwatchName): KeyCell {
  switch (name) {
    case 'resistor':
      return {
        swatch: (
          <Group>
            <Line p1={vec(0.5, 6)} p2={vec(23.5, 6)} strokeWidth={1} color={LEAD_INK} />
            <RoundedRect x={5} y={3.2} width={14} height={5.6} r={2.8} color={BODY_INK} />
            {(['brown', 'black', 'orange', 'gold'] as const).map((b, i) => (
              <Rect key={b} x={5 + [2.2, 4.2, 6.2, 10.9][i]!} y={3.2} width={1.3} height={5.6} color={BAND_INK[b]} />
            ))}
            <RoundedRect x={5} y={3.2} width={14} height={5.6} r={2.8} style="stroke" strokeWidth={0.6} color={BODY_EDGE} />
          </Group>
        ),
      };
    case 'capacitor':
      return {
        swatch: (
          <Group>
            <Circle cx={12} cy={6} r={5.4} color={PCB_INK.cap} />
            <Group clip={{ x: 14.3, y: 0, width: 4, height: 12 }}>
              <Circle cx={12} cy={6} r={5.4} color={PCB_INK.capStripe} />
            </Group>
            <Circle cx={12} cy={6} r={5.4} style="stroke" strokeWidth={0.6} color={PCB_INK.chipEdge} />
          </Group>
        ),
      };
    case 'plus':
      return { swatch: board, letter: '+', letterColor: PCB_INK.silk };
    case 'chip':
      return {
        swatch: (
          <Group>
            {[3, 9, 15, 21].map((x) => (
              <Rect key={x} x={x - 1.1} y={0.3} width={2.2} height={11.4} color={PCB_INK.pad} />
            ))}
            <RoundedRect x={1} y={2.2} width={22} height={7.6} r={1} color={PCB_INK.chip} />
            <Circle cx={1.2} cy={6} r={1.6} color={PCB_INK.mask} />
          </Group>
        ),
      };
    case 'header':
      return {
        swatch: (
          <Group>
            <Rect x={4} y={2} width={16} height={8} color={PCB_INK.header} />
            {[8, 16].map((x) => (
              <Group key={x}>
                <Circle cx={x} cy={6} r={2.6} color={PCB_INK.pad} />
                <Circle cx={x} cy={6} r={1.1} color={PCB_INK.hole} />
              </Group>
            ))}
          </Group>
        ),
      };
    case 'test_point':
      return {
        swatch: (
          <Group>
            {board}
            <Circle cx={12} cy={6} r={4.2} color={PCB_INK.pad} />
            <Circle cx={12} cy={6} r={1.6} color={PCB_INK.hole} />
          </Group>
        ),
      };
    case 'via':
      return {
        swatch: (
          <Group>
            {board}
            <Line p1={vec(1, 6)} p2={vec(23, 6)} strokeWidth={2} color={PCB_INK.copper} />
            <Circle cx={12} cy={6} r={3} color={PCB_INK.pad} />
            <Circle cx={12} cy={6} r={1.2} color={PCB_INK.hole} />
          </Group>
        ),
      };
    case 'plane':
      return {
        swatch: (
          <Group>
            {board}
            <Rect x={1.5} y={1.5} width={21} height={9} color={PCB_INK.plane} />
            <Circle cx={12} cy={6} r={3.4} color={PCB_INK.mask} />
            <Circle cx={12} cy={6} r={2} color={PCB_INK.pad} />
            <Circle cx={12} cy={6} r={0.8} color={PCB_INK.hole} />
          </Group>
        ),
      };
    case 'lit':
      return {
        swatch: (
          <Group>
            {board}
            <Line p1={vec(2, 6)} p2={vec(22, 6)} strokeWidth={4.4} strokeCap="round" color={PCB_INK.litGlow} />
            <Line p1={vec(2, 6)} p2={vec(22, 6)} strokeWidth={2} strokeCap="round" color={PCB_INK.lit} />
          </Group>
        ),
      };
    case 'return':
      return {
        swatch: (
          <Group>
            {board}
            <Line p1={vec(2, 6)} p2={vec(12, 6)} strokeWidth={1.4} strokeCap="round" color={PCB_INK.ret} />
            <Line p1={vec(12, 6)} p2={vec(22, 6)} strokeWidth={1.4} strokeCap="round" color={PCB_INK.ret}>
              <DashPathEffect intervals={[3, 2.2]} />
            </Line>
          </Group>
        ),
      };
    case 'seen_through':
    default:
      return {
        swatch: (
          <Group>
            {board}
            <Rect x={1.5} y={1.5} width={21} height={9} color={PCB_INK.plane} />
            <Line p1={vec(1, 6)} p2={vec(23, 6)} strokeWidth={2} color={PCB_INK.copper} />
            <Group opacity={PCB_INK.bodyFaint}>
              <RoundedRect x={6} y={2.6} width={12} height={6.8} r={3.4} color={BODY_INK} />
            </Group>
          </Group>
        ),
      };
  }
}
