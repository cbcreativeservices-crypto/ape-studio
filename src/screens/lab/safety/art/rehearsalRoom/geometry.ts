/**
 * Lesson 1 drawing — WHERE THINGS ARE: a fictional crowded rehearsal room,
 * top-down. The stage at the top with an overhead fixture whose attachment
 * was not checked (and the area below it, dashed); the main aisle down the
 * middle; a loose cable crossing the aisle to the mix desk; the exit door on
 * the right wall with its required clear path, narrowed by a heavy road case.
 * Three numbered hazard markers, each with its words. People are position
 * marks standing well clear of every hazard (no body, no hands).
 *
 * Design units, origin top-left, y down, box 360 × 300. Pure, zero React.
 */
import type { FigLabel, KeySwatch } from '../../../grounding/art/figureKey/types';
import { SA_INK, type Box } from '../sharedA/ink';

export const BOX = { w: 360, h: 300 } as const;

export const ROOM: Box = { x: 6, y: 6, w: 346, h: 288 };
/** The room's wall thickness (drawn as solid plan poché). */
export const WALL = 4;
export const STAGE: Box = { x: 18, y: 16, w: 254, h: 72 };
export const FIXTURE: Box = { x: 152, y: 38, w: 36, h: 14 };
/** The truss span the fixture hangs from (plan, centerline y). */
export const TRUSS = { x0: 96, x1: 212, y: 30 } as const;
/** The area below the overhead fixture (its footprint on the stage). */
export const BELOW: Box = { x: 132, y: 24, w: 76, h: 58 };
export const AISLE: Box = { x: 146, y: 88, w: 52, h: 200 };
export const DESK: Box = { x: 286, y: 112, w: 50, h: 22 };
/** The loose cable: from the stage edge, down the gap between the left seat
 *  rows (which end at x 138) and the aisle (from x 146), then across the aisle
 *  to the mix desk. It crosses no seat (S-ART2-010). */
export const CABLE = 'M142 90 V116 Q142 123 149 123 H286';
/** The cable's two connector ends (pointing out of the run). The stage end
 *  starts 2 units below the stage edge so the connector's tip stays clear of
 *  the dashed AREA BELOW box (its lower edge is at y 82). */
export const CABLE_ENDS = [
  { x: 142, y: 90, dx: 0, dy: -1 },
  { x: 286, y: 123, dx: 1, dy: 0 },
] as const;
/** The exit door (a gap in the right wall) and its required clear path. */
export const EXIT_DOOR: Box = { x: 344, y: 150, w: 10, h: 38 };
export const EXIT_PATH: Box = { x: 198, y: 150, w: 146, h: 38 };
export const CASE: Box = { x: 298, y: 153, w: 30, h: 19 };

/** Seat rows: left block and right block (below the exit path). */
export const SEATS_LEFT: readonly Box[] = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ x: 26, y: 100 + i * 26, w: 112, h: 9 }));
export const SEATS_RIGHT: readonly Box[] = [0, 1, 2, 3].map((i) => ({ x: 206, y: 204 + i * 22, w: 138, h: 9 }));

export const PEOPLE: readonly { x: number; y: number; who: 'crew' | 'performer' | 'public' }[] = [
  { x: 58, y: 54, who: 'performer' },
  { x: 320, y: 100, who: 'crew' },
  { x: 70, y: 218, who: 'public' },
  { x: 270, y: 262, who: 'public' },
];

/** The numbered hazard markers (centers). */
export const MARKS: readonly { n: number; x: number; y: number }[] = [
  { n: 1, x: 172, y: 106 },
  { n: 2, x: 313, y: 141 },
  { n: 3, x: 222, y: 44 },
];

export const LABELS: readonly FigLabel[] = [
  { x: 26, y: 20, text: 'STAGE', fs: 9.5, color: SA_INK.muted, align: 'left', w: 60 },
  { x: 170, y: 54, text: 'FIXTURE', fs: 9, color: SA_INK.title, align: 'center', w: 60 },
  { x: 170, y: 68, text: 'AREA BELOW', fs: 9, color: SA_INK.stop, align: 'center', w: 72 },
  { x: 232, y: 30, text: 'OVERHEAD, NOT CHECKED', fs: 9, color: '#ffd0c8', align: 'left', w: 76, face: 'bold' },
  { x: 204, y: 92, text: 'CABLE ACROSS AISLE', fs: 9, color: '#ffd0c8', align: 'left', w: 78, face: 'bold' },
  { x: 302, y: 135, text: 'CASE AT EXIT', fs: 9, color: '#ffd0c8', align: 'right', w: 96, face: 'bold' },
  { x: DESK.x + DESK.w / 2, y: DESK.y + 5, text: 'MIXER', fs: 9, color: SA_INK.text, align: 'center', w: 60 },
  { x: CASE.x + CASE.w / 2, y: CASE.y + 3, text: 'CASE', fs: 9, color: SA_INK.text, align: 'center', w: CASE.w + 10 },
  { x: 206, y: 175, text: 'EXIT PATH', fs: 9, color: SA_INK.exit, align: 'left', w: 70 },
  { x: 350, y: 190, text: 'EXIT', fs: 9.5, color: SA_INK.exit, align: 'right', w: 40, face: 'bold' },
  { x: 172, y: 272, text: 'MAIN AISLE', fs: 9, color: '#9fbede', align: 'center', w: 64 },
  { x: 68, y: 48, text: 'PERFORMER', fs: 9, color: SA_INK.performer, align: 'left', w: 60 },
  { x: 320, y: 80, text: 'CREW', fs: 9, color: SA_INK.crew, align: 'center', w: 40 },
  { x: 80, y: 212, text: 'PUBLIC', fs: 9, color: SA_INK.public, align: 'left', w: 50 },
  { x: 260, y: 254, text: 'PUBLIC', fs: 9, color: SA_INK.public, align: 'right', w: 50 },
  ...MARKS.map((m): FigLabel => ({ x: m.x, y: m.y - 6.5, text: String(m.n), fs: 9.5, color: '#ffffff', align: 'center', w: 16, face: 'bold' })),
];

/** One swatch per figure.key line, in the lesson's order. */
export const KEY_SWATCHES: readonly KeySwatch[] = [
  { kind: 'box', fill: '#1d2430', stroke: '#5a6a80' },
  { kind: 'line', color: SA_INK.cable, width: 3 },
  { kind: 'box', fill: SA_INK.exitFill, stroke: SA_INK.exit, text: 'EXIT', textColor: SA_INK.exit },
  { kind: 'box', fill: SA_INK.gear, stroke: SA_INK.gearEdge, text: 'CASE' },
  { kind: 'box', fill: '#2b2410', stroke: SA_INK.title },
  { kind: 'line', color: SA_INK.stop, dash: true, width: 2 },
  { kind: 'trio', colors: [SA_INK.crew, SA_INK.performer, SA_INK.public] },
  { kind: 'letter', text: '1', color: SA_INK.stop },
];

/** The shared response steps, read from the lesson's own key idea
 *  ("The shared response is how every lesson in this lab handles a hazard. It has seven steps, in this order: Recognize; …; Resume …").
 *  The steps are separated by a semicolon: learner text carries no arrows. */
export function responseSteps(points: readonly string[]): string[] {
  const p = points.find((x) => x.startsWith('The shared response')) ?? '';
  const body = p.slice(p.indexOf(':') + 1).trim().replace(/\.$/, '');
  return body ? body.split(/\s*;\s*/) : [];
}
