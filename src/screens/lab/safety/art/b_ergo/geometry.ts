/**
 * Lesson 11 drawing, WHERE THINGS ARE. Left: an adjustable studio workstation
 * from the side (chair, desk, display, keyboard and mouse, the console reach
 * area, a foot support), with the two problems the studio cards name drawn
 * in: the display sits low on the desk (its raised place dashed) and the
 * most-used controller sits outside the reach area. Right: the shift timeline
 * from load-in to the drive home. Its break and role-swap slots stay empty
 * ("no breaks planned") until the learner fixes the schedule on its card; the
 * transport plan names the rested driver once the drive-home card is right.
 * No person and no body measurement is drawn.
 *
 * Design units, origin top-left, y down, box 360 × 232. Pure, zero React.
 */
import type { FigLabel, KeySwatch } from '../../../grounding/art/figureKey/types';
import { INK } from '../../../grounding/art/figureKey/types';

export const BOX = { w: 360, h: 232 } as const;
export const LEFT = { x: 4, y: 4, w: 176, h: 224 } as const;
export const RIGHT = { x: 186, y: 4, w: 170, h: 224 } as const;

export const PART = '#b9bec8';
export const SCREEN_BLUE = '#9fd0ff';
export const REACH_GREEN = '#7fe0a0';
export const VAN_AMBER = '#ffc64d';

export const FLOOR_Y = 206;
export const DESK = { x: 74, y: 126, w: 100, h: 5 } as const;
/** The reach area: a quarter-pie in front of the seat. */
export const REACH = { cx: 54, cy: 112, r: 64 } as const;
export const CONTROLLER = { x: 150, y: 117, w: 18, h: 9 } as const;

export const PHASES = ['LOAD-IN', 'REHEARSAL', 'SHOW', 'LOAD-OUT'] as const;
export const PHASE = { x: 214, w: 86, h: 20, y0: 34, step: 34 } as const;
export const SLOT_X = 318;
export const VAN = { x: 210, y: 176, w: 40, h: 22 } as const;

export const LABELS: readonly FigLabel[] = [
  { x: LEFT.x + 8, y: LEFT.y + 5, text: 'WORKSTATION · SIDE VIEW', fs: 9.5, color: INK.title, align: 'left', w: 160 },
  { x: 22, y: 76, text: 'CHAIR', fs: 9, color: PART, align: 'left', w: 50 },
  { x: 126, y: 54, text: 'RAISE IT HERE', fs: 9, color: SCREEN_BLUE, align: 'center', w: 60 },
  { x: 120, y: 107, text: 'DISPLAY', fs: 9, color: SCREEN_BLUE, align: 'center', w: 50 },
  { x: 96, y: 134, text: 'KEYBOARD + MOUSE', fs: 9, color: PART, align: 'center', w: 70 },
  { x: 120, y: 160, text: 'MOST-USED CONTROLLER: OUT OF REACH', fs: 9, color: '#ff9a3c', align: 'center', w: 100 },
  { x: 60, y: 40, text: 'REACH AREA', fs: 9, color: REACH_GREEN, align: 'left', w: 70 },
  { x: 92, y: 210, text: 'FOOT SUPPORT', fs: 9, color: PART, align: 'left', w: 80 },
  { x: RIGHT.x + 8, y: RIGHT.y + 5, text: 'SHIFT TIMELINE', fs: 9.5, color: INK.title, align: 'left', w: 150 },
  ...PHASES.map((p, i): FigLabel => ({ x: PHASE.x + PHASE.w / 2, y: PHASE.y0 + i * PHASE.step + 4, text: p, fs: 9, color: INK.text, align: 'center', w: PHASE.w })),
  { x: SLOT_X, y: 18, text: 'BREAK / SWAP', fs: 9, color: INK.muted, align: 'center', w: 64 },
  { x: 256, y: 176, text: 'DRIVE HOME: TRANSPORT PLAN', fs: 9, color: VAN_AMBER, align: 'left', w: 96 },
];

/** The slot words between phases: empty until the schedule is fixed. */
export const SLOTS = [
  { kind: 'B', word: 'BREAK' },
  { kind: 'R', word: 'SWAP' },
  { kind: 'B', word: 'BREAK' },
] as const;
export const slotY = (i: number) => PHASE.y0 + i * PHASE.step + PHASE.h + 7;

export function dynamicLabels(shiftFixed: boolean, driverFixed: boolean): FigLabel[] {
  return [
    ...SLOTS.map((s, i): FigLabel => ({ x: SLOT_X, y: slotY(i) - 5.5, text: shiftFixed ? s.word : '?', fs: 9, color: shiftFixed ? REACH_GREEN : '#ff9a3c', align: 'center', w: 44 })),
    { x: 256, y: 202, text: driverFixed ? 'RESTED DRIVER' : 'DRIVER AWAKE 20 HOURS', fs: 9, color: driverFixed ? REACH_GREEN : '#ff9a3c', align: 'left', w: 96 },
    ...(shiftFixed ? [] : [{ x: 327, y: 138, text: 'NO BREAKS PLANNED', fs: 9, color: '#ff9a3c', align: 'center' as const, w: 54 }]),
  ];
}

/** One swatch per figure.key line (data/lesson11), same order. */
export const KEY_SWATCHES: readonly KeySwatch[] = [
  { kind: 'chip', text: 'CHAIR', color: PART },
  { kind: 'chip', text: 'SCREEN', color: SCREEN_BLUE },
  { kind: 'chip', text: 'KEYS', color: PART },
  { kind: 'line', color: REACH_GREEN, dash: true },
  { kind: 'chip', text: 'FOOT', color: PART },
  { kind: 'box', fill: INK.panel, stroke: INK.panelEdge, text: 'SHOW', textColor: INK.text },
  { kind: 'letter', text: 'B', color: REACH_GREEN },
  { kind: 'chip', text: 'VAN', color: VAN_AMBER },
];

export const MARK_WORKSTATION = LEFT;
export const MARK_REACH = { x: REACH.cx - 4, y: REACH.cy - REACH.r - 4, w: REACH.r + 12, h: REACH.r + 28 } as const;
export const MARK_TIMELINE = RIGHT;
export const MARK_TRANSPORT = { x: VAN.x - 4, y: VAN.y - 6, w: 146, h: 44 } as const;
