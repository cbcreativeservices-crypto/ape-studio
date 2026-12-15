/**
 * Electronics Workbench lab: the breadboard's KEY marks, each the same mark the board drawing uses, in the key's
 * 24 × 12 box (bench KeyCell). Static Skia, no words.
 *   row        a row of five joined holes (one node), with the board's light body behind it
 *   rails      the + rail's red line over its holes and the − rail's blue line under its holes
 *   rail_gap   a rail line broken in the middle (a split rail)
 *   open       the red cross where the loop is open, beside a wire broken with two red ticks
 */
import { Group, Line, Rect, vec } from '@shopify/react-native-skia';
import type { KeyCell } from '../../bench/benchTypes';
import { FaultBadge, SCH } from '../schematic/symbols';
import { BOARD_INK } from './scene';

export type BoardSwatchName = 'row' | 'rails' | 'rail_gap' | 'open';

const holes = (y: number, xs: readonly number[]) => xs.map((x, i) => <Rect key={`h${y}${i}`} x={x - 1.3} y={y - 1.3} width={2.6} height={2.6} color={BOARD_INK.hole} />);

export function boardSwatch(name: BoardSwatchName): KeyCell {
  switch (name) {
    case 'row':
      return {
        swatch: (
          <Group>
            <Rect x={0.5} y={0.5} width={23} height={11} color={BOARD_INK.body} />
            <Rect x={2.5} y={4} width={19} height={4} color={BOARD_INK.groove} />
            {holes(6, [4, 8, 12, 16, 20])}
          </Group>
        ),
      };
    case 'rails':
      return {
        swatch: (
          <Group>
            <Rect x={0.5} y={0.5} width={23} height={11} color={BOARD_INK.body} />
            <Line p1={vec(2, 1.8)} p2={vec(22, 1.8)} strokeWidth={1.2} color={BOARD_INK.stripePlus} />
            {holes(4.3, [4, 9, 14, 19])}
            {holes(7.7, [4, 9, 14, 19])}
            <Line p1={vec(2, 10.2)} p2={vec(22, 10.2)} strokeWidth={1.2} color={BOARD_INK.stripeMinus} />
          </Group>
        ),
      };
    case 'rail_gap':
      return {
        swatch: (
          <Group>
            <Rect x={0.5} y={0.5} width={23} height={11} color={BOARD_INK.body} />
            <Line p1={vec(2, 3)} p2={vec(9.5, 3)} strokeWidth={1.2} color={BOARD_INK.stripeMinus} />
            <Line p1={vec(14.5, 3)} p2={vec(22, 3)} strokeWidth={1.2} color={BOARD_INK.stripeMinus} />
            {holes(7, [4, 8, 16, 20])}
          </Group>
        ),
      };
    case 'open':
      return {
        swatch: (
          <Group>
            <FaultBadge x={5.5} y={6} r={4.6} />
            <Line p1={vec(11.5, 6)} p2={vec(15.5, 6)} strokeWidth={1.6} strokeCap="round" color={SCH.wire} />
            <Line p1={vec(19.5, 6)} p2={vec(23.5, 6)} strokeWidth={1.6} strokeCap="round" color={SCH.wire} />
            <Line p1={vec(15.5, 3)} p2={vec(15.5, 9)} strokeWidth={1.3} strokeCap="round" color={SCH.broken} />
            <Line p1={vec(19.5, 3)} p2={vec(19.5, 9)} strokeWidth={1.3} strokeCap="round" color={SCH.broken} />
          </Group>
        ),
      };
  }
}
