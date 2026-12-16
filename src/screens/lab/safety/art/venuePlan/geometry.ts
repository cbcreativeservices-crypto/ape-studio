/**
 * Lesson 6 drawing — WHERE THINGS ARE: a fictional stage, seating and public
 * corridor, top-down, in two views.
 *
 *   BEFORE  a speaker cable crosses the main aisle; a proposed reroute runs
 *           out through the side exit doorway (flagged); cases are stacked in
 *           front of the exit; a wet patch by the bar; the step down to the
 *           wings is unlit; a case narrows the step-free (accessible) route;
 *           a floor panel is open with nothing around it.
 *   AFTER   the cable runs along the wall under the stage lip, with a
 *           protector only on its short floor run beside the mix desk; the
 *           exit path and the accessible route are continuous and clear; the
 *           wet patch and the open panel have barriers; the step edge is
 *           marked and lit; the case is in storage.
 *
 * The ROUTE CHECK box says, in words, whether the exit path and the
 * accessible route are blocked in the view shown. No people are drawn.
 *
 * Design units, origin top-left, y down, box 360 × 330. Pure, zero React.
 */
import type { FigLabel, KeySwatch } from '../../../grounding/art/figureKey/types';
import { SA_INK, type Box, type Zone } from '../sharedA/ink';

export const BOX = { w: 360, h: 330 } as const;
export type View = 'before' | 'after';

export const ROOM: Box = { x: 6, y: 6, w: 348, h: 318 };
export const STAGE: Box = { x: 16, y: 12, w: 264, h: 60 };
export const WINGS: Box = { x: 280, y: 12, w: 66, h: 60 };
export const STEP_EDGE = 'M281 14 V70';
export const LAMP = { x: 290, y: 64 } as const;
export const AISLE: Box = { x: 110, y: 76, w: 40, h: 176 };
export const SEATS: readonly Box[] = [
  ...[82, 100, 118, 136, 196, 214, 232].map((y) => ({ x: 22, y, w: 82, h: 9 })),
  ...[138, 156, 174, 192, 210, 228].map((y) => ({ x: 156, y, w: 62, h: 9 })),
];
export const EXIT_DOOR: Box = { x: 4, y: 150, w: 6, h: 36 };
export const EXIT_PATH: Box = { x: 10, y: 150, w: 100, h: 36 };
export const EXIT_CASES: readonly Box[] = [
  { x: 14, y: 153, w: 20, h: 14 },
  { x: 14, y: 169, w: 20, h: 14 },
];
export const DESK: Box = { x: 230, y: 90, w: 44, h: 22 };
/** BEFORE: the cable as found, across the main aisle. From the same point on
 *  the stage as the other two routes, it runs in front of the stage (between
 *  the stage, which ends at y 72, and the first seat row, from y 82), down the
 *  gap between the seats (to x 104) and the aisle (from x 110), then across
 *  the aisle to the desk. It crosses no seat (S-ART2-009). */
export const CABLE_BEFORE = 'M40 72 V77 H107 V100 H230';
/** BEFORE: the proposed reroute, out through the side exit doorway. */
export const CABLE_PROPOSED = 'M36 72 V77 H15 V168 H3';
/** AFTER: along the wall under the stage lip, then the short floor run to the desk. */
export const CABLE_AFTER = 'M40 66 H252 V90';
export const PROTECTOR: Box = { x: 246, y: 74, w: 12, h: 14 };
export const PANEL: Box = { x: 170, y: 79, w: 24, h: 13 };
export const PANEL_BARRIER: Box = { x: 163, y: 75, w: 38, h: 21 };
export const CORRIDOR: Box = { x: 10, y: 262, w: 340, h: 54 };
export const ENTRANCE: Box = { x: 26, y: 316, w: 34, h: 10 };
/** The corridor's floor-tile joints (an 18-unit grid). */
export const TILE = (() => {
  let d = '';
  for (let x = CORRIDOR.x + 18; x < CORRIDOR.x + CORRIDOR.w; x += 18) d += `M${x} ${CORRIDOR.y} V${CORRIDOR.y + CORRIDOR.h} `;
  for (let y = CORRIDOR.y + 18; y < CORRIDOR.y + CORRIDOR.h; y += 18) d += `M${CORRIDOR.x} ${y} H${CORRIDOR.x + CORRIDOR.w} `;
  return d.trim();
})();
/** The step-free route: entrance → corridor → the end of the main aisle. */
export const ACCESS = 'M43 318 V290 H130 V252';
export const ACCESS_CASE: Box = { x: 76, y: 281, w: 22, h: 18 };
export const STORAGE: Box = { x: 286, y: 126, w: 58, h: 32 };
export const STORED_CASE: Box = { x: 304, y: 138, w: 22, h: 14 };
export const BAR: Box = { x: 292, y: 292, w: 54, h: 20 };
export const WET = { cx: 262, cy: 290, rx: 14, ry: 8 } as const;
export const WET_BARRIER: Box = { x: 243, y: 277, w: 38, h: 26 };
// Three BEFORE lines since Comp B F-0019 (owner 2026-12-16): the box grew upward into the empty floor
// under STORAGE (bottom edge unchanged at 256, clear of the corridor at 262).
export const CHECK_BOX: Box = { x: 226, y: 164, w: 122, h: 92 };
/** Conflict rings (BEFORE): the reroute at the exit doorway, the case on the
 *  accessible route. */
export const CONFLICTS: readonly { x: number; y: number }[] = [
  { x: 12, y: 168 },
  { x: 87, y: 290 },
];

export const ZONES: readonly Zone[] = [{ anchor: 'sa.06.conflicts', ...CHECK_BOX }];

/** The ROUTE CHECK words for a view. */
export function routeCheck(view: View): { text: string; blocked: boolean }[] {
  return view === 'before'
    ? [
        { text: 'Cases at the exit door: BLOCKS EXIT', blocked: true },
        { text: 'Reroute through the exit door: BLOCKS EXIT', blocked: true },
        { text: 'Case on the step-free route: BLOCKS ACCESS', blocked: true },
      ]
    : [
        { text: 'Exit path: CLEAR', blocked: false },
        { text: 'Step-free route: CLEAR', blocked: false },
      ];
}

export const VIEW_WORDS: Readonly<Record<View, string>> = { before: 'BEFORE', after: 'AFTER' };

export function labelsFor(view: View): FigLabel[] {
  const after = view === 'after';
  const out: FigLabel[] = [
    { x: 22, y: 16, text: VIEW_WORDS[view], fs: 11, color: SA_INK.title, align: 'left', w: 70, face: 'bold' },
    { x: 148, y: 30, text: 'STAGE', fs: 9.5, color: SA_INK.muted, align: 'center', w: 60 },
    { x: 313, y: 28, text: 'WINGS', fs: 9, color: SA_INK.muted, align: 'center', w: 60 },
    { x: 313, y: 48, text: after ? 'STEP · LIT' : 'STEP · DARK', fs: 9, color: after ? SA_INK.edge : SA_INK.muted, align: 'center', w: 62 },
    { x: 130, y: 236, text: 'AISLE', fs: 9, color: '#9fbede', align: 'center', w: 40 },
    { x: DESK.x + DESK.w / 2, y: DESK.y + 5, text: 'MIX DESK', fs: 9, color: SA_INK.text, align: 'center', w: 60 },
    { x: 60, y: 174, text: 'EXIT PATH', fs: 9, color: SA_INK.exit, align: 'left', w: 50 },
    { x: 14, y: 188, text: 'EXIT', fs: 9.5, color: SA_INK.exit, align: 'left', w: 40, face: 'bold' },
    { x: 180, y: 300, text: 'PUBLIC CORRIDOR', fs: 9, color: SA_INK.muted, align: 'center', w: 100 },
    { x: 62, y: 304, text: 'ENTRANCE', fs: 9, color: SA_INK.text, align: 'left', w: 60 },
    { x: 136, y: 270, text: 'STEP-FREE ROUTE', fs: 9, color: SA_INK.access, align: 'left', w: 90 },
    { x: BAR.x + BAR.w / 2, y: BAR.y + 4, text: 'BAR', fs: 9, color: SA_INK.text, align: 'center', w: BAR.w },
    { x: 262, y: 264, text: after ? 'WET · BARRIER' : 'WET', fs: 9, color: '#9fc4ff', align: 'center', w: 80 },
    // AFTER: under the barrier, clear of the seats, the aisle and the desk (to
    // the barrier's left it lay over the first seat row; to its right are the
    // protector, the cable and the desk; S-ART2-038). BEFORE: right of the
    // panel, above the desk, clear of the cable's leg at x 107 (S-ART2-009).
    after
      ? { x: 190, y: 98, text: 'PANEL · BARRIER', fs: 9, color: '#ffb37a', align: 'center', w: 76 }
      : { x: 198, y: 76, text: 'OPEN PANEL', fs: 9, color: '#ffb37a', align: 'left', w: 72 },
    { x: CHECK_BOX.x + 6, y: CHECK_BOX.y + 4, text: 'ROUTE CHECK', fs: 9.5, color: SA_INK.title, align: 'left', w: CHECK_BOX.w - 12 },
  ];
  if (after) {
    out.push({ x: 120, y: 52, text: 'CABLE UNDER THE STAGE LIP', fs: 9, color: SA_INK.cable, align: 'left', w: 150 });
    out.push({ x: 262, y: 76, text: 'PROTECTOR', fs: 9, color: SA_INK.cable, align: 'left', w: 60 });
    out.push({ x: STORAGE.x + STORAGE.w / 2, y: STORAGE.y + 2, text: 'STORAGE', fs: 9, color: SA_INK.muted, align: 'center', w: STORAGE.w });
  } else {
    out.push({ x: 156, y: 104, text: 'CABLE ACROSS AISLE', fs: 9, color: SA_INK.cable, align: 'left', w: 70 });
    out.push({ x: 20, y: 124, text: 'PROPOSED REROUTE', fs: 9, color: SA_INK.cable, align: 'left', w: 84 });
  }
  routeCheck(view).forEach((r, i) => {
    out.push({ x: CHECK_BOX.x + 6, y: CHECK_BOX.y + 18 + i * 25, text: r.text, fs: 9, color: r.blocked ? '#ffb3a8' : SA_INK.ok, align: 'left', w: CHECK_BOX.w - 12, face: 'bold' });
  });
  return out;
}

/** One swatch per figure.key line, in the lesson's order. */
export const KEY_SWATCHES: readonly KeySwatch[] = [
  { kind: 'box', fill: SA_INK.exitFill, stroke: SA_INK.exit, text: 'EXIT', textColor: SA_INK.exit },
  { kind: 'line', color: SA_INK.access, width: 3 },
  { kind: 'line', color: SA_INK.cable, width: 3 },
  { kind: 'line', color: SA_INK.cable, dash: true, width: 2 },
  { kind: 'box', fill: '#c98a2a', stroke: SA_INK.cable },
  { kind: 'box', fill: SA_INK.wet, stroke: SA_INK.vehicle, text: 'WET' },
  { kind: 'line', color: SA_INK.edge, width: 4 },
  { kind: 'box', fill: '#050506', stroke: SA_INK.vehicle, text: 'PANEL', textColor: '#ffb37a' },
  { kind: 'dots', color: SA_INK.stop },
  { kind: 'chip', text: 'VIEW', color: SA_INK.title },
];
