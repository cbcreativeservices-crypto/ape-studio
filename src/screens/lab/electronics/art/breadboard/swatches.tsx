/**
 * Electronics Workbench lab: the breadboard's KEY marks, each the same mark the board drawing uses, in the key's
 * 24 × 12 box (bench KeyCell). Static Skia, no words.
 *   row        a row of five joined holes (one node), one above the other as on the board, on its light body
 *   rails      the + rail's red line over its holes and the − rail's blue line under its holes
 *   rail_gap   a rail line broken in the middle (a split rail)
 *   open       the red cross the board puts where its loop is open (the schematic draws the design, never a fault:
 *              CG-1-009, 2026-12-15)
 */
import { Group, Line, Rect, vec } from '@shopify/react-native-skia';
import type { KeyCell } from '../../bench/benchTypes';
import { FaultBadge } from '../schematic/symbols';
import { BOARD_INK } from './scene';

export type BoardSwatchName = 'row' | 'rails' | 'rail_gap' | 'open';

/** The row mark's five holes, a at the top to e at the bottom, one above the other as the board draws a row
 *  (a numbered row is a vertical column of five holes; only the rails run across). */
export const ROW_YS = [2, 4, 6, 8, 10] as const;

const holes = (y: number, xs: readonly number[]) => xs.map((x, i) => <Rect key={`h${y}${i}`} x={x - 1.3} y={y - 1.3} width={2.6} height={2.6} color={BOARD_INK.hole} />);

export function boardSwatch(name: BoardSwatchName): KeyCell {
  switch (name) {
    case 'row':
      return {
        swatch: (
          <Group>
            <Rect x={0.5} y={0.5} width={23} height={11} color={BOARD_INK.body} />
            {ROW_YS.map((y) => (
              <Rect key={`r${y}`} x={12 - 0.8} y={y - 0.8} width={1.6} height={1.6} color={BOARD_INK.hole} />
            ))}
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
            <FaultBadge x={12} y={6} r={4.6} />
          </Group>
        ),
      };
  }
}
