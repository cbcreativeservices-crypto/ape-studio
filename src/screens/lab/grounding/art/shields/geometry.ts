/**
 * Lesson 7 shields and phantom power — WHERE THINGS ARE (charter §2 layer 2).
 * Pure, zero React / React Native: the node tests import it directly.
 *
 * COORDINATES. Design units (DU), origin top-left, y DOWN, in a 340 × 214 DU
 * box (BOX), fitted to the glass with one uniform scale (sharedB/fit.ts).
 *
 *   ┌ XLR face (L) ─────── view tag ─────── XLR face (R) ┐   y 0–46
 *   │ LEFT DEVICE │ ← pin 2 / pin 3 pair, pin 1 shield → │ RIGHT DEVICE │  y 54–140
 *   │  cord + PE  │   (transformer block in the middle)  │  cord + PE   │  y 140–200
 *
 * The left device sends (an output, or the mic), the right one receives (an
 * input, or the mixer with phantom on). Each device's XLR is drawn twice: as
 * a MATING-FACE view at the top (where the pins really sit), and as a
 * schematic terminal block on its wall (pins 2, 3, 1 in a column) that the
 * conductors join. The connector shell is drawn as its own body around the
 * terminals and joins nothing.
 */
import type { Pt, Rect } from '../sharedB/fit.ts';
import type { PinNo, Side, Terminal } from './model.ts';

export const BOX = { w: 340, h: 214 } as const;

/* ── the two devices (each one's metal case is its chassis) ──────────────── */
export const DEV: Readonly<Record<Side, Rect>> = {
  L: { x: 6, y: 54, w: 88, h: 86 },
  R: { x: 246, y: 54, w: 88, h: 86 },
};
/** Each device's inner wall, where its XLR sits. */
export const WALL = { L: DEV.L.x + DEV.L.w, R: DEV.R.x } as const;
/** The circuit block inside each device (its output / input stage). */
export const BLOCK: Readonly<Record<Side, Rect>> = {
  L: { x: 14, y: 68, w: 46, h: 36 },
  R: { x: 280, y: 68, w: 46, h: 36 },
};

/** The conductor rows: the pair on top, the shield (pin 1) below it. */
export const ROW: Readonly<Record<PinNo, number>> = { 2: 76, 3: 90, 1: 116 };

/** The connector shell (the metal body around the terminals), at each wall. */
export const SHELL: Readonly<Record<Side, Rect>> = {
  L: { x: WALL.L - 4, y: 68, w: 8, h: 54 },
  R: { x: WALL.R - 4, y: 68, w: 8, h: 54 },
};

/** Pin 1 to the chassis AT the connector: the lead runs in from the pin 1
 *  terminal and down to the chassis mark. */
export const BOND1: Readonly<Record<Side, readonly Pt[]>> = {
  L: [{ x: WALL.L, y: ROW[1] }, { x: 78, y: ROW[1] }, { x: 78, y: 124 }],
  R: [{ x: WALL.R, y: ROW[1] }, { x: 262, y: ROW[1] }, { x: 262, y: 124 }],
};
export const CHASSIS_MARK: Readonly<Record<Side, Pt>> = { L: { x: 78, y: 124 }, R: { x: 262, y: 124 } };

/** Power cords: from the case bottom down to a plug; the PE mark is where the
 *  cord's PE conductor bonds to the case. */
export const CORD: Readonly<Record<Side, { x: number; top: number; plugY: number }>> = {
  L: { x: 30, top: DEV.L.y + DEV.L.h, plugY: 168 },
  R: { x: 310, top: DEV.R.y + DEV.R.h, plugY: 168 },
};
export const PE_MARK: Readonly<Record<Side, Pt>> = { L: { x: 30, y: 131 }, R: { x: 310, y: 131 } };
export const PLUG = { w: 16, h: 10, prong: 6 } as const;

/* ── the XLR mating-face views ───────────────────────────────────────────── */
export const FACE_R = 18;
export const FACE: Readonly<Record<Side, Pt>> = { L: { x: 32, y: 22 }, R: { x: 308, y: 22 } };
/** Pin numbers sit just outside the shell, on the ray through each pin. */
export const FACE_LABEL_R = 25;

/* ── the isolation transformer (setup C and the phantom-through view) ────── */
export const XF: Rect = { x: 146, y: 62, w: 48, h: 64 };
export const XF_COIL = { pri: 152, sec: 188, bulge: 6, top: ROW[2], bottom: ROW[3], turns: 3 } as const;
export const XF_CORE = [168, 172] as const;

/** The primary coil (bulging toward the core) and the secondary (its mirror). */
export function coilD(x: number, dir: 1 | -1, top: number, bottom: number, turns: number, bulge: number): string {
  const h = (bottom - top) / turns;
  let d = `M${x} ${top}`;
  for (let i = 0; i < turns; i++) {
    const y0 = top + i * h;
    d += ` C${x + dir * bulge} ${y0}, ${x + dir * bulge} ${y0 + h}, ${x} ${y0 + h}`;
  }
  return d;
}

/* ── the phantom feed inside the mixer (right device) ─────────────────────── */
export const FEED = {
  /** Resistor bodies on rows 2 and 3. */
  res: { x: 256, w: 16, h: 6 },
  /** The node bus that joins the two resistors to +48 V. */
  busX: 288,
  busTop: 70,
  /** The supply symbol (a DC source) and its leads. */
  supply: { x: 316, y: 86, r: 7 },
} as const;

/** The terminals the conductors join (model ids → DU points). */
export const TERMINALS: Readonly<Partial<Record<Terminal, Pt>>> = {
  'L.p1': { x: WALL.L, y: ROW[1] },
  'L.p2': { x: WALL.L, y: ROW[2] },
  'L.p3': { x: WALL.L, y: ROW[3] },
  'R.p1': { x: WALL.R, y: ROW[1] },
  'R.p2': { x: WALL.R, y: ROW[2] },
  'R.p3': { x: WALL.R, y: ROW[3] },
  'T.pri.a': { x: XF.x, y: ROW[2] },
  'T.pri.b': { x: XF.x, y: ROW[3] },
  'T.sec.a': { x: XF.x + XF.w, y: ROW[2] },
  'T.sec.b': { x: XF.x + XF.w, y: ROW[3] },
  'T.pri.shield': { x: XF.x, y: ROW[1] },
  'T.sec.shield': { x: XF.x + XF.w, y: ROW[1] },
};

/** Setup B: where the shield stops (drawn open) before the input end. */
export const OPEN_END = { x: 229, r: 2.6 } as const;
/** The pin 1 break of the "pin 1 open" view. */
export const BREAK = { x0: 163, x1: 177 } as const;

/* ── the drawing's own words (DU anchors; labels are derived) ─────────────── */
export const LABEL_AT = {
  tag: { x: 170, y: 10 },
  // Under the MALE / FEMALE · MATING FACE rows, so the lines never run together.
  tag2: { x: 170, y: 37 },
  name: { L: { x: 50, y: 61 }, R: { x: 290, y: 61 } },
  faceText: { L: { x: 60, y: 14 }, R: { x: 280, y: 14 } },
  pinsL: { x: WALL.L + 6 },
  pinsR: { x: WALL.R - 6 },
  status: { x: 37, y: 112 },
  below1: { x: 170, y: 132 },
  below2: { x: 170, y: 144 },
  // PRIMARY ends and SECONDARY starts at the core (x 170), so neither is cut.
  primary: { x: 167, y: 54 },
  secondary: { x: 173, y: 54 },
  // The two words under the phantom feed share one small space: 61 pt on a
  // phone between the connector shell (x 250) and the 0 V return lead (x 316),
  // 21 pt between the lower feed resistor (y 93) and the pin 1 row (y 116).
  // Side by side they need 59 pt, so they are stacked: MATCHED under its
  // resistors, then "+48 V", read right-aligned so it ends 3 DU before the
  // 0 V lead. Centered on x 308 it had that lead running through it (pass-1
  // redo, G-ART1-004).
  plus48: { x: 313, y: 110 },
  matched: { x: 272, y: 99.5 },
  pe: { L: { x: 40, y: 154 }, R: { x: 300, y: 154 } },
  cord: { L: { x: 8, y: 196 }, R: { x: 332, y: 196 } },
  noCord: { x: 8, y: 152 },
  onPair: { whole: 170, mixer_side: 220 },
} as const;

/** Where the phantom DC arrows sit (p_normal): out on pins 2 and 3 toward
 *  the mic (right → left), back on pin 1 (left → right). */
export const DC_ARROWS: readonly { x: number; y: number; a: number }[] = [
  { x: 128, y: ROW[2], a: Math.PI },
  { x: 214, y: ROW[2], a: Math.PI },
  { x: 128, y: ROW[3], a: Math.PI },
  { x: 214, y: ROW[3], a: Math.PI },
  { x: 128, y: ROW[1], a: 0 },
  { x: 214, y: ROW[1], a: 0 },
];
