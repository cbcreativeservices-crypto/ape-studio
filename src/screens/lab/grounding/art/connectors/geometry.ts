/**
 * Lesson 2 drawing — WHERE THINGS ARE (charter §2 layer 2). Generic power
 * connectors seen from their MATING FACE (the side that plugs in), the Class II
 * mark and a DC supply label. No terminals, no wiring, no wire colors.
 *
 * Coordinates: design units, origin top-left, y down, box 360 × 300 (scaled to
 * the reading column by FigureCanvas). Pure, zero React.
 *
 * What is drawn as known, and what is not:
 *   • NEMA 5-15 plug, mating face, ground pin down: the narrow blade (L) on
 *     the LEFT and the wide blade (N) on the RIGHT — the mirror of the outlet
 *     face (outlet, ground down: narrow slot on the right). Blades 12.7 mm
 *     apart, narrow 6.3 mm, wide 7.9 mm, the round ground pin 11.9 mm below
 *     the blades' center line (2.2 units/mm). Checked 2026-12-15 (owner
 *     answer A2) against the connector standard's dimensioned figure and a
 *     second reference: the face and the sides were right and stay as drawn;
 *     only the ground pin's distance was off (14.1 mm drawn) and moved.
 *   • IEC C14 inlet face: PE is the middle pin, offset toward the edge with the
 *     two chamfered corners; L and N are the two pins by the square edge.
 *     Corrected 2026-12-25 (owner approved G-01) against photos of a real C13
 *     and C14; the chamfers were drawn on the other edge. Which of the two is L
 *     is NOT drawn (the label says "L / N"), so nothing unverified is shown.
 *   • Locking connector: a generic twist-lock face; the PE blade is the one
 *     with the bent tip. Its other two blades read "L / N" for the same reason.
 */
import type { FigLabel, KeySwatch } from '../figureKey/types';
import { INK } from '../figureKey/types';

export const BOX = { w: 360, h: 300 } as const;

/** The three connector panels (top row) and the bottom row. */
export const PANELS = [
  { id: 'nema', x: 4, y: 4, w: 112, h: 136 },
  { id: 'iec', x: 124, y: 4, w: 112, h: 136 },
  { id: 'lock', x: 244, y: 4, w: 112, h: 136 },
  { id: 'class2', x: 4, y: 148, w: 112, h: 148 },
  { id: 'label', x: 124, y: 148, w: 232, h: 148 },
] as const;

const MM = 2.2;
/** NEMA 5-15 plug face (center x 60). */
export const NEMA = {
  body: { x: 30, y: 44, w: 60, h: 72, r: 10 },
  /** The narrow blade: line (L), on the left of the mating face. */
  bladeL: { cx: 60 - (12.7 / 2) * MM, cy: 65, len: 6.3 * MM, thick: 3.4 },
  /** The wide blade: neutral (N), on the right. */
  bladeN: { cx: 60 + (12.7 / 2) * MM, cy: 65, len: 7.9 * MM, thick: 3.4 },
  /** The round ground pin: PE, 11.9 mm (15/32 in) below the blades' center line. */
  ground: { cx: 60, cy: 65 + 11.9 * MM, r: 5.2 },
} as const;

/** IEC C14 inlet face (center x 180): outline with the two chamfered corners. */
export const IEC = {
  bezel: { x: 146, y: 50, w: 68, h: 58, r: 4 },
  outline: 'M162 56 L198 56 L208 66 L208 102 L152 102 L152 66 Z',
  pe: { cx: 180, y0: 64, y1: 78 },
  pinA: { cx: 166, y0: 82, y1: 95 },
  pinB: { cx: 194, y0: 82, y1: 95 },
  thick: 3.4,
} as const;

/** Locking connector face (center 300, 82). Angles in degrees, y-down. */
export const LOCK = {
  cx: 300,
  cy: 82,
  rOuter: 32,
  rFace: 26,
  rSlot: 15,
  /** PE: the blade with the bent tip (top). */
  pe: { from: -118, to: -62, tipAt: -62 },
  a: { from: 8, to: 58 },
  b: { from: 122, to: 172 },
} as const;

export function arcPath(cx: number, cy: number, r: number, fromDeg: number, toDeg: number): string {
  const p = (d: number) => [cx + r * Math.cos((d * Math.PI) / 180), cy + r * Math.sin((d * Math.PI) / 180)];
  const [x0, y0] = p(fromDeg);
  const [x1, y1] = p(toDeg);
  const large = Math.abs(toDeg - fromDeg) > 180 ? 1 : 0;
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

/** The Class II mark: a square inside a square (center 60, 200). */
export const CLASS2 = { outer: { x: 38, y: 178, s: 44 }, inner: { x: 48, y: 188, s: 24 } } as const;

/** The DC label sticker and its polarity symbol (center pin +). */
export const DCLABEL = {
  plate: { x: 134, y: 172, w: 212, h: 114, r: 4 },
  sym: { cx: 244, cy: 246, rC: 9, rDot: 3, minusX: 206, plusX: 280 },
} as const;

/** The C of the polarity symbol, open to the right (toward +). */
export function polarityC(cx: number, cy: number, r: number): string {
  const a = (35 * Math.PI) / 180;
  const x = cx + r * Math.cos(a);
  return `M${x.toFixed(2)} ${(cy - r * Math.sin(a)).toFixed(2)} A${r} ${r} 0 1 0 ${x.toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
}

/** Every word on the drawing (the KEY is separate, under it). */
export const LABELS: readonly FigLabel[] = [
  { x: 60, y: 8, text: 'NEMA 5-15 PLUG', fs: 10, color: INK.title, align: 'center', w: 110 },
  { x: 60, y: 22, text: 'mating face', fs: 9.5, color: INK.muted, align: 'center', w: 110, face: 'body' },
  { x: NEMA.bladeL.cx, y: 76, text: 'L', fs: 11, color: INK.L, align: 'center', w: 20, face: 'bold' },
  { x: NEMA.bladeN.cx, y: 76, text: 'N', fs: 11, color: INK.N, align: 'center', w: 20, face: 'bold' },
  // 1 unit under the ground pin, as before the pin moved up 4.8 units (answer A2)
  { x: 60, y: 97.2, text: 'PE', fs: 10, color: INK.PE, align: 'center', w: 26, face: 'bold' },
  { x: 60, y: 121, text: 'L left · N right', fs: 9, color: INK.muted, align: 'center', w: 110, face: 'body' },

  { x: 180, y: 8, text: 'IEC C13 / C14', fs: 10, color: INK.title, align: 'center', w: 110 },
  { x: 180, y: 22, text: 'mating face', fs: 9.5, color: INK.muted, align: 'center', w: 110, face: 'body' },
  { x: 186, y: 62, text: 'PE', fs: 9.5, color: INK.PE, align: 'left', w: 24, face: 'bold' },
  { x: 180, y: 108, text: 'L / N', fs: 10, color: INK.text, align: 'center', w: 60, face: 'bold' },
  { x: 180, y: 121, text: 'C14 inlet on the device', fs: 9, color: INK.muted, align: 'center', w: 110, face: 'body' },

  { x: 300, y: 8, text: 'LOCKING CONNECTOR', fs: 10, color: INK.title, align: 'center', w: 112 },
  { x: 300, y: 22, text: 'mating face', fs: 9.5, color: INK.muted, align: 'center', w: 110, face: 'body' },
  // 3 units lower than it was (72): the PE blade's bent tip ended about 1.5 pt from the top right of these
  // letters, and on a 320 pt wide phone (larger words) they met. Pass-1 redo G-ART2-020.
  { x: 300, y: 75, text: 'PE', fs: 9.5, color: INK.PE, align: 'center', w: 24, face: 'bold' },
  { x: 300, y: 117, text: 'L / N', fs: 10, color: INK.text, align: 'center', w: 60, face: 'bold' },

  { x: 60, y: 154, text: 'CLASS II MARK', fs: 10, color: INK.title, align: 'center', w: 110 },
  { x: 60, y: 232, text: 'double insulated', fs: 9.5, color: INK.text, align: 'center', w: 108, face: 'body' },
  { x: 60, y: 247, text: 'no ground pin, by design', fs: 9, color: INK.muted, align: 'center', w: 108, face: 'body' },

  { x: 134, y: 154, text: 'DC SUPPLY RATING LABEL', fs: 10, color: INK.title, align: 'left', w: 220 },
  { x: 142, y: 178, text: 'POWER SUPPLY', fs: 10, color: '#1b1c20', align: 'left', w: 200 },
  { x: 142, y: 194, text: 'INPUT: 100–240 V ~ 50/60 Hz 0.5 A', fs: 9.5, color: '#1b1c20', align: 'left', w: 200, face: 'body' },
  { x: 142, y: 211, text: 'OUTPUT: 12 V DC 3 A', fs: 11, color: '#1b1c20', align: 'left', w: 200, face: 'bold' },
  { x: DCLABEL.sym.minusX - 6, y: 236, text: '−', fs: 13, color: '#1b1c20', align: 'center', w: 14, face: 'bold' },
  { x: DCLABEL.sym.plusX + 6, y: 236, text: '+', fs: 13, color: '#1b1c20', align: 'center', w: 14, face: 'bold' },
  { x: 244, y: 262, text: 'center pin +', fs: 9.5, color: '#1b1c20', align: 'center', w: 120, face: 'body' },
];

/** The KEY's swatches, one per lesson figure.key line, same order. */
export const KEY_SWATCHES: readonly KeySwatch[] = [
  { kind: 'letter', text: 'L', color: INK.L },
  { kind: 'letter', text: 'N', color: INK.N },
  { kind: 'letter', text: 'PE', color: INK.PE },
  { kind: 'box', fill: '#202227', stroke: '#6a6e78', text: '5-15' },
  { kind: 'box', fill: '#202227', stroke: '#6a6e78', text: 'C14' },
  { kind: 'box', fill: '#202227', stroke: '#6a6e78', text: 'LOCK' },
  { kind: 'class2' },
  { kind: 'polarity' },
  { kind: 'box', fill: '#e9e6dc', stroke: '#9a958a', text: 'V Hz A', textColor: '#1b1c20' },
];
