/**
 * Lesson 8 drawing — WHERE THINGS ARE: a fictional route from the stage door
 * to a truck, top-down. The stage door and corridor (the heavy road case with
 * one questionable caster waits there), the loading dock with a marked
 * PEDESTRIAN LANE beside an active LIFT-TRUCK LANE (the lift truck and its
 * authorized operator in it), the dock edge with its drop to the yard, the
 * loading ramp rising to the truck (slope arrow) and the DOWNHILL PATH a
 * rolling case would take. Crew are position marks in the pedestrian lane
 * and beside the ramp — never in a vehicle's or a load's path. No body, no
 * hands.
 *
 * Design units, origin top-left, y down, box 360 × 300. Pure, zero React.
 */
import type { FigLabel, KeySwatch } from '../../../grounding/art/figureKey/types';
import { SA_INK, type Box, type Zone } from '../sharedA/ink';

export const BOX = { w: 360, h: 300 } as const;

export const AREA: Box = { x: 6, y: 6, w: 348, h: 288 };
export const STAGE_DOOR: Box = { x: 6, y: 48, w: 8, h: 44 };
export const CORRIDOR: Box = { x: 14, y: 48, w: 96, h: 44 };
export const CASE: Box = { x: 24, y: 58, w: 26, h: 22 };
/** The caster in question (a red ring) and the three others. */
export const BAD_CASTER = { x: 47, y: 77 } as const;
export const CASTERS: readonly { x: number; y: number }[] = [
  { x: 27, y: 61 },
  { x: 47, y: 61 },
  { x: 27, y: 77 },
];
export const DOCK: Box = { x: 110, y: 18, w: 152, h: 182 };
export const PED_LANE: Box = { x: 110, y: 48, w: 152, h: 44 };
export const TRUCK_LANE: Box = { x: 110, y: 108, w: 152, h: 56 };
export const LIFT_TRUCK: Box = { x: 196, y: 118, w: 34, h: 26 };
export const FORKS = ['M230 123 H250', 'M230 139 H250'] as const;
export const OPERATOR = { x: 210, y: 131 } as const;
export const DOCK_EDGE = 'M110 200 H262';
/** The dock edge's line (y), drawn as the striped edge with its bumpers. */
export const DOCK_EDGE_Y = 200;
export const YARD: Box = { x: 110, y: 204, w: 240, h: 86 };
export const RAMP: Box = { x: 262, y: 48, w: 38, h: 44 };
/** The slope arrow on the ramp: it rises toward the truck. */
export const SLOPE = { x0: 268, x1: 294, y: 82 } as const;
export const TRUCK: Box = { x: 300, y: 26, w: 52, h: 88 };
/** The path a case would take rolling back down the ramp. */
export const DOWNHILL = { x0: 262, x1: 214, y: 64 } as const;
export const CREW: readonly { x: number; y: number }[] = [
  { x: 126, y: 82 },
  { x: 146, y: 82 },
  { x: 281, y: 104 },
];

export const ZONES: readonly Zone[] = [
  { anchor: 'sa.08.lanes', x: 108, y: 46, w: 156, h: 120 },
  { anchor: 'sa.08.downhill', x: 206, y: 54, w: 60, h: 32 },
];

export const LABELS: readonly FigLabel[] = [
  { x: 8, y: 32, text: 'STAGE DOOR', fs: 9, color: SA_INK.text, align: 'left', w: 80 },
  { x: 84, y: 51, text: 'CORRIDOR', fs: 9, color: SA_INK.muted, align: 'center', w: 52 },
  { x: 14, y: 95, text: 'CASE: WOBBLY CASTER', fs: 9, color: '#ffd0c8', align: 'left', w: 94, face: 'bold' },
  { x: 114, y: 50, text: 'PEDESTRIAN LANE', fs: 9, color: SA_INK.ok, align: 'left', w: 90 },
  // y 67: the second line (PATH) stays above the pedestrian lane's lower border at y 92 (S-ART2-034)
  { x: 236, y: 67, text: 'DOWNHILL PATH', fs: 9, color: '#ffb3a8', align: 'center', w: 66, face: 'bold' },
  { x: 156, y: 76, text: 'CREW', fs: 9, color: SA_INK.crew, align: 'left', w: 40 },
  { x: 282, y: 112, text: 'CREW', fs: 9, color: SA_INK.crew, align: 'center', w: 36 },
  { x: 114, y: 110, text: 'LIFT-TRUCK LANE', fs: 9, color: SA_INK.vehicle, align: 'left', w: 80 },
  { x: 213, y: 148, text: 'OPERATOR', fs: 9, color: SA_INK.lead, align: 'center', w: 70 },
  { x: 114, y: 176, text: 'DOCK', fs: 9, color: SA_INK.muted, align: 'left', w: 40 },
  { x: 186, y: 205, text: 'DOCK EDGE · DROP', fs: 9, color: SA_INK.edge, align: 'center', w: 110, face: 'bold' },
  { x: 230, y: 250, text: 'YARD (LOWER LEVEL)', fs: 9, color: SA_INK.muted, align: 'center', w: 120 },
  { x: 278, y: 32, text: 'RAMP · UP', fs: 9, color: SA_INK.grip, align: 'center', w: 44 },
  { x: TRUCK.x + TRUCK.w / 2, y: TRUCK.y + 38, text: 'TRUCK', fs: 9.5, color: SA_INK.text, align: 'center', w: TRUCK.w },
];

/** One swatch per figure.key line, in the lesson's order. */
export const KEY_SWATCHES: readonly KeySwatch[] = [
  { kind: 'box', fill: '#2a2d35', stroke: '#9a9faa', text: 'DOOR' },
  { kind: 'box', fill: '#1b1e25', stroke: '#3a3d45' },
  { kind: 'line', color: SA_INK.edge, dash: true, width: 4 },
  { kind: 'box', fill: 'rgba(91,255,133,0.10)', stroke: SA_INK.ok, text: 'PED', textColor: SA_INK.ok },
  { kind: 'box', fill: SA_INK.vehicleFill, stroke: SA_INK.vehicle, text: 'LIFT', textColor: SA_INK.vehicle },
  { kind: 'arrow', color: SA_INK.grip },
  { kind: 'box', fill: '#9a9ea8', stroke: '#c9ccd2', text: 'TRUCK', textColor: '#111215' },
  { kind: 'box', fill: '#41444c', stroke: SA_INK.stop, text: 'CASE' },
  { kind: 'arrow', color: SA_INK.stop },
  { kind: 'dots', color: SA_INK.lead, fill: true },
];
