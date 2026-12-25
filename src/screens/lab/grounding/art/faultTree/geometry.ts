/**
 * Lesson 11 drawing — WHERE THINGS ARE: the fault tree as boxes and arrows.
 * The first box is always the hazard check; "hazard found" leads down the
 * stop-work path to the stop-work box; "no hazard" leads to the evidence card,
 * the one-variable test and, last, verify and document. No person, no
 * equipment opened, no live test.
 *
 * Design units, origin top-left, y down, box 360 × 266. Pure, zero React.
 */
import type { FigLabel, KeySwatch } from '../figureKey/types';
import { INK } from '../figureKey/types';

export const BOX = { w: 360, h: 266 } as const;

export const NODES = {
  // 176 wide: its longest line is 152.5 pt at the 9 pt floor, wider than a 160-unit box drawn on a 360 or 375 pt
  // phone (audit pass 2, G2-039). Both arrows still leave its bottom edge (x 140 and x 220, inside 92 to 268).
  hazard: { x: 92, y: 8, w: 176, h: 50 },
  stop: { x: 8, y: 96, w: 158, h: 66 },
  // 58 tall for its three lines (owner 2026-12-24, HOLD 8: the same words as the capstone); the two boxes below moved down to match.
  evidence: { x: 194, y: 88, w: 158, h: 58 },
  test: { x: 194, y: 164, w: 158, h: 40 },
  verify: { x: 194, y: 222, w: 158, h: 42 },
} as const;

/** The arrows; `stop` is the stop-work path. */
export const ARROWS = {
  stop: { d: 'M140 58 V74 H87 V90', head: { x: 87, y: 96 } },
  noHazard: { d: 'M220 58 V70 H273 V82', head: { x: 273, y: 88 } },
  toTest: { d: 'M273 146 V158', head: { x: 273, y: 164 } },
  toVerify: { d: 'M273 204 V216', head: { x: 273, y: 222 } },
} as const;

/** A downward arrowhead whose tip is (x, y). */
export function headDown(x: number, y: number, s = 6): string {
  return `M${x} ${y} L${x - s * 0.62} ${y - s} L${x + s * 0.62} ${y - s} Z`;
}

/** Regular octagon (the stop-work symbol) around (cx, cy). */
export function octagon(cx: number, cy: number, r: number): string {
  const pts = Array.from({ length: 8 }, (_, i) => {
    const a = Math.PI / 8 + (i * Math.PI) / 4;
    return `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  });
  return `M${pts.join(' L')} Z`;
}
export const STOP_SYMBOL = { cx: 26, cy: 113, r: 11 } as const;

export const LABELS: readonly FigLabel[] = [
  { x: 180, y: 12, text: 'HAZARD CHECK', fs: 10.5, color: INK.title, align: 'center', w: 156 },
  { x: 180, y: 27, text: 'Shock or tingle? Smoke, arcing, heat?', fs: 9, color: INK.text, align: 'center', w: 156, face: 'body' },
  { x: 180, y: 39, text: 'Wet or damaged gear? Repeated trips?', fs: 9, color: INK.text, align: 'center', w: 156, face: 'body' },
  { x: 92, y: 77, text: 'hazard found', fs: 9, color: INK.stop, align: 'left', w: 74, face: 'bold' },
  { x: 278, y: 61, text: 'no hazard', fs: 9, color: INK.PE, align: 'left', w: 74, face: 'bold' },
  { x: 44, y: 104, text: 'STOP WORK', fs: 10.5, color: INK.stop, align: 'left', w: 118 },
  { x: 16, y: 128, text: 'Avoid contact, secure the area', fs: 9, color: INK.text, align: 'left', w: 148, face: 'body' },
  { x: 16, y: 141, text: 'and tell the responsible person.', fs: 9, color: INK.text, align: 'left', w: 148, face: 'body' },
  { x: 202, y: 93, text: 'EVIDENCE', fs: 10, color: '#9fd0ff', align: 'left', w: 140 },
  { x: 202, y: 107, text: 'Mute, disconnect what the', fs: 9, color: INK.text, align: 'left', w: 140, face: 'body' },
  { x: 202, y: 119, text: 'test does not need, then', fs: 9, color: INK.text, align: 'left', w: 140, face: 'body' },
  { x: 202, y: 131, text: 'observe the symptom.', fs: 9, color: INK.text, align: 'left', w: 140, face: 'body' },
  { x: 202, y: 169, text: 'ONE-VARIABLE TEST', fs: 10, color: '#9fd0ff', align: 'left', w: 146 },
  { x: 202, y: 184, text: 'Change one thing at a time.', fs: 9, color: INK.text, align: 'left', w: 146, face: 'body' },
  { x: 202, y: 227, text: 'VERIFY AND DOCUMENT', fs: 10, color: INK.PE, align: 'left', w: 146 },
  { x: 202, y: 243, text: 'Confirm the fix, write it down.', fs: 9, color: INK.text, align: 'left', w: 146, face: 'body' },
];

export const KEY_SWATCHES: readonly KeySwatch[] = [
  { kind: 'box', fill: '#1a160c', stroke: INK.title, text: 'FIRST', textColor: INK.title },
  { kind: 'arrow', color: INK.stop },
  { kind: 'stop' },
  { kind: 'box', fill: '#0f141c', stroke: '#9fd0ff', text: 'CARD', textColor: '#9fd0ff' },
  { kind: 'box', fill: '#0f141c', stroke: '#9fd0ff', text: 'TEST', textColor: '#9fd0ff' },
  { kind: 'box', fill: '#0d1a12', stroke: INK.PE, text: 'DOC', textColor: INK.PE },
  { kind: 'arrow', color: '#c9ccd2' },
];
