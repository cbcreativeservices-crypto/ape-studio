/**
 * Electronics Workbench lab, Lesson 18 drawings: WHERE THINGS ARE (charter §2
 * layer 2). Pure, zero React / Skia: the node test loads it.
 *
 * Coordinates: design units, origin top-left, y down; each drawing has its own
 * box, 343 units wide (1 unit = 1 pt on a 343 pt column).
 *
 *   MAIN_SPEC   the lesson's reference drawing (with the KEY): a sound joint in
 *               a cut-away side view (PAD, LEAD, SOLDER, TRACK), the iron parked
 *               in its stand with the fume extractor beside it, the back of an
 *               XLR connector (its solder CUPs, pins 1, 2, 3 as molded), an
 *               opened TS plug (TIP, SLEEVE) and a stripped cable end (STRAND).
 *   CARD_SPECS  one drawing per card of LESSON_18 (no key of its own).
 *
 * THE JOINT (cut-away side view, solder side up; the resistor body is under
 * the board, as on a real through-hole board). Board 1.6 mm thick drawn
 * 30 units (18.75 units per mm). Drawn larger than true, so they show: the
 * copper (pads, track, hole plating) is drawn 3 units thick (true: about
 * 0.035 mm), and the clearance between the lead and the plated hole is drawn
 * a little wider. The joint is cut through its middle, so the lead shows inside
 * the solder. A sound joint: a concave fillet that wets the whole pad and runs
 * up the lead in a thin coat that follows the lead's shape, the hole filled. Too little solder: one side only, the hole not filled, bare pad and a
 * gap on the other side. A ball: a round lump on the lead, the pad bare, a gap
 * under the ball. A lifted pad: the pad raised off the board with a gap under
 * it, its track cracked where the copper bends up.
 *
 * THE XLR (charter §4 pin numbering). Pin positions in mm (x right, y down),
 * latch / key at the top, pins on a 4.8 mm radius, insert radius 7.75 mm
 * (the same layout the Cable lab and the Grounding lab already draw):
 *   MALE   mating face (looking at the pins): 1 upper left, 2 upper right, 3 bottom.
 *   FEMALE mating face (looking into the sockets): 2 upper left, 1 upper right, 3 bottom
 *          (the mirror of the male face, because the two faces meet face to face).
 * The SOLDER-CUP (rear) view of a connector is the mirror, left to right, of
 * its own mating face. The drawings show a FEMALE cable connector: its rear
 * insert (1 upper left, 2 upper right, 3 bottom, numbers molded beside the
 * cups) and, on the connectors card, a printed chart of its FRONT (2 upper
 * left, 1 upper right). The lesson does not say which gender; checked against
 * several published pinout references (male pins seen from the front: 1 top
 * left, 2 top right, 3 bottom; female front mirrored) and the two labs'
 * existing drawings. Still to confirm against a connector maker's drawing.
 *
 * THE TS PLUG (a 6.35 mm plug): tip, insulator, sleeve, the threaded collar,
 * and behind it the two solder lugs (the short center lug is the tip's, the
 * long lug with the cable clamp is the sleeve's); the handle shell is
 * unscrewed and slid back on the cable.
 *
 * Words (pass 2, lead 2026-12-14: a drawing carries its key, and nothing a
 * beginner cannot name is drawn without a word): the lesson's key words (PAD,
 * LEAD, SOLDER, TRACK, PART, IRON IN STAND, EXTRACTOR, CUP, 1 2 3, FRONT, REAR,
 * TIP, SLEEVE, STRAND, METER, PROBE), plus words a card's own text explains:
 * IRON, STAND, STATION, DRINK and EYE PROTECTION on the bench-before-work card
 * (the iron is NOT in its stand there, so the key's phrase would be untrue),
 * CHART on the connectors card, and the meter's jack names A, COM and VΩ (the
 * METER key line explains them). A card's words name parts, never a verdict.
 *
 * THE METER (test card) matches the lab's meter (art/panels MeterPanel): jacks
 * A, COM, VΩ from left to right; on continuity the red lead is in VΩ and the
 * black lead in COM. Every lead and wire has its own lane: the signal wires
 * are blue (pin 2) and white (pin 3), the meter leads red and black.
 */
import type { KeySwatch } from '../../../grounding/art/figureKey/types.ts';
import type { Box, DrawingSpec, Lab, Leader, Part, Rect } from '../benchScene/geometry.ts';

export type { Box, DrawingSpec, Lab, Leader, Part, Rect };

/** The words' ink. */
export const WORD = '#eceef2';
export const WORD_DARK = '#1b1c20';
/** Molded numbers on the dark insert. */
export const MOLD = '#d9dbe0';

const L = (id: string, x: number, y: number, text: string, align: 'left' | 'center' | 'right' = 'left', extra: Partial<Lab> = {}): Lab => ({
  id,
  x,
  y,
  text,
  fs: 10,
  align,
  w: Math.max(30, text.length * 7 + 8),
  color: WORD,
  ...extra,
});
const ld = (x1: number, y1: number, x2: number, y2: number): Leader => ({ x1, y1, x2, y2 });

/* ── the joint (cut-away side view) ─────────────────────────────────────── */

export type JointVariant = 'good' | 'little' | 'ball' | 'lifted';

/** The joint's frame (local units = the card's design units). */
export const J = {
  cx: 150,
  boardX0: 20,
  boardX1: 323,
  boardTop: 112,
  boardBot: 142,
  cu: 3,
  holeR: 12,
  plate: 2,
  padOut: 34,
  leadR: 5.5,
  leadTop: 80,
  /** How far the lifted pad stands off the board. */
  lift: 5,
  /** The resistor body under the board: its axis, radius and right end. */
  body: { axisY: 172, r: 19, x1: 104, bendR: 8 },
} as const;

/** The resistor's color bands (x, ink), 7 units wide: three value bands at the left, the tolerance band
 *  at the right, leaving room between them for the word PART. */
export const BODY_BANDS: readonly { x: number; ink: string }[] = [
  { x: 6, ink: '#7a4a22' },
  { x: 15, ink: '#1b1c20' },
  { x: 24, ink: '#c0392b' },
  { x: 84, ink: '#c9a548' },
];
export const BAND_W = 7;

export type JointShapes = {
  variant: JointVariant;
  /** Board pieces left and right of the hole. */
  board: readonly Rect[];
  /** The hole's air (dark), between the plating. */
  holeAir: Rect;
  barrel: readonly Rect[];
  /** Top pads (left, right), bottom pads (left, right). */
  padsTop: readonly Rect[];
  padsBottom: readonly Rect[];
  /** The track: copper polygons (more than one when cracked). */
  track: readonly string[];
  /** Solder mask (the board's thin green coat) over the board and the track. */
  mask: readonly Rect[];
  /** Dark gaps under a lifted pad and its raised track. */
  gaps: readonly string[];
  /** The crack's jagged line. */
  crack: string | null;
  lead: { x: number; y0: number; w: number };
  /** The lead under the board, bending into the resistor body. */
  leadBelow: string;
  solder: readonly string[];
  ball: { cx: number; cy: number; r: number } | null;
};

const f = (n: number) => +n.toFixed(2);

/** The sound fillet on one side (σ = −1 left, +1 right), raised by dy above the board. */
function fillet(σ: number, dy: number): string {
  const { cx, leadR } = J;
  const pT = J.boardTop - J.cu + dy;
  const c = (x: number) => f(cx + σ * x);
  return [
    `M${c(J.padOut)} ${pT}`,
    `Q${c(12)} ${f(pT - 0.6)} ${c(leadR + 1.4)} ${f(92 + dy)}`,
    `L${c(leadR + 1.4)} ${f(82 + dy)}`,
    `Q${c(leadR + 1.4)} ${f(78.6 + dy)} ${c(2)} ${f(78.4 + dy)}`,
    `L${cx} ${f(78.4 + dy)}`,
    `L${cx} 149`,
    `L${c(leadR)} 149`,
    `Q${c(leadR + 2.5)} 145.4 ${c(22)} 145`,
    `L${c(22)} 142`,
    `L${c(J.padOut)} ${f(J.boardTop + dy * 0)}`,
    'Z',
  ].join(' ');
}

export function joint(variant: JointVariant): JointShapes {
  const { cx, holeR, plate, cu, padOut, boardTop, boardBot, boardX0, boardX1 } = J;
  const dy = variant === 'lifted' ? -J.lift : 0;
  const pT = boardTop - cu;
  const padsTop: Rect[] = [
    { x: cx - padOut, y: pT + dy, w: padOut - holeR, h: cu },
    { x: cx + holeR, y: pT + dy, w: padOut - holeR, h: cu },
  ];
  const padsBottom: Rect[] = [
    { x: cx - padOut, y: boardBot, w: padOut - holeR, h: cu },
    { x: cx + holeR, y: boardBot, w: padOut - holeR, h: cu },
  ];
  const barrelTop = variant === 'lifted' ? boardTop + 4 : pT;
  const barrel: Rect[] = [
    { x: cx - holeR, y: barrelTop, w: plate, h: boardBot + cu - barrelTop },
    { x: cx + holeR - plate, y: barrelTop, w: plate, h: boardBot + cu - barrelTop },
  ];
  const trackX0 = cx + padOut;
  let track: string[];
  let gaps: string[] = [];
  let crack: string | null = null;
  if (variant === 'lifted') {
    // the raised end, then the crack, then the copper bending back down to the board
    const a = { x0: trackX0, x1: trackX0 + 8 };
    const b0 = trackX0 + 9.6;
    const flat = trackX0 + 24;
    track = [
      `M${a.x0} ${pT + dy} L${a.x1} ${f(pT + dy + 0.4)} L${a.x1 + 1.2} ${f(pT + dy + 1.4)} L${a.x1 - 0.2} ${f(pT + dy + 2.2)} L${a.x1 + 0.6} ${f(pT + dy + 3.4)} L${a.x0} ${f(pT + dy + cu)} Z`,
      `M${f(b0 + 0.4)} ${f(pT + dy + 0.9)} L${flat} ${pT} L${boardX1} ${pT} L${boardX1} ${boardTop} L${flat} ${boardTop} L${f(b0 + 1.4)} ${f(pT + dy + 4.1)} L${f(b0 + 0.6)} ${f(pT + dy + 3.4)} L${f(b0 + 1.8)} ${f(pT + dy + 2.2)} Z`,
    ];
    crack = `M${a.x1 + 0.4} ${f(pT + dy - 0.6)} L${f(a.x1 + 1.6)} ${f(pT + dy + 1.4)} L${f(a.x1 + 0.4)} ${f(pT + dy + 2.2)} L${f(a.x1 + 1.2)} ${f(pT + dy + 4)}`;
    // the air under the raised pads and the raised track (down to the board's top)
    gaps = [
      `M${cx - padOut} ${pT + dy + cu} L${cx - holeR} ${pT + dy + cu} L${cx - holeR} ${boardTop} L${cx - padOut - 3} ${boardTop} Z`,
      `M${cx + holeR} ${pT + dy + cu} L${a.x1 + 0.6} ${f(pT + dy + cu + 0.4)} L${flat} ${boardTop} L${cx + holeR} ${boardTop} Z`,
    ];
  } else {
    track = [`M${trackX0 - 1} ${pT} L${boardX1} ${pT} L${boardX1} ${boardTop} L${trackX0 - 1} ${boardTop} Z`];
  }
  const maskY = pT - 1.4;
  const mask: Rect[] = [
    { x: boardX0, y: boardTop - 1.4, w: cx - padOut - 3 - boardX0, h: 1.4 },
    variant === 'lifted' ? { x: trackX0 + 26, y: maskY, w: boardX1 - trackX0 - 26, h: 1.4 } : { x: trackX0 + 4, y: maskY, w: boardX1 - trackX0 - 4, h: 1.4 },
    { x: boardX0, y: boardBot, w: cx - padOut - 3 - boardX0, h: 1.4 },
    { x: cx + padOut + 3, y: boardBot, w: boardX1 - cx - padOut - 3, h: 1.4 },
  ];
  const leadTop = J.leadTop + dy;
  const { axisY, bendR, x1 } = J.body;
  const leadBelow = `M${cx} ${boardBot - 2} L${cx} ${axisY - bendR} Q${cx} ${axisY} ${cx - bendR} ${axisY} L${x1 - 2} ${axisY}`;
  let solder: string[] = [];
  let ball: JointShapes['ball'] = null;
  if (variant === 'good' || variant === 'lifted') solder = [fillet(-1, dy), fillet(1, dy)];
  else if (variant === 'little') {
    solder = [`M${cx - 30} ${pT} Q${cx - 12} ${f(pT - 0.4)} ${f(cx - J.leadR - 1.2)} 100 L${cx - J.leadR} 99 L${cx - J.leadR} 127 L${cx - holeR + plate} 129 L${cx - 20} 129 L${cx - 30} ${pT} Z`];
  } else {
    ball = { cx, cy: 91, r: 13 };
  }
  return {
    variant,
    board: [
      { x: boardX0, y: boardTop, w: cx - holeR - boardX0, h: boardBot - boardTop },
      { x: cx + holeR, y: boardTop, w: boardX1 - cx - holeR, h: boardBot - boardTop },
    ],
    holeAir: { x: cx - holeR + plate, y: pT, w: (holeR - plate) * 2, h: boardBot + cu - pT },
    barrel,
    padsTop,
    padsBottom,
    track,
    mask,
    gaps,
    crack,
    lead: { x: cx - J.leadR, y0: leadTop, w: J.leadR * 2 },
    leadBelow,
    solder,
    ball,
  };
}

/** What a word must not cover in a joint drawing (local units). */
export function jointParts(v: JointVariant): Part[] {
  const dy = v === 'lifted' ? -J.lift : 0;
  const { cx } = J;
  const parts: Part[] = [
    { id: 'board', x: J.boardX0, y: J.boardTop - J.cu - 1.4 + Math.min(0, dy), w: J.boardX1 - J.boardX0, h: J.boardBot - J.boardTop + J.cu * 2 + 1.4 - Math.min(0, dy) },
    { id: 'lead', x: cx - J.leadR - 2.4, y: J.leadTop + dy - 1.8, w: J.leadR * 2 + 4.8, h: J.body.axisY - J.leadTop - dy },
    { id: 'body', x: 0, y: J.body.axisY - J.body.r, w: J.body.x1, h: J.body.r * 2, surface: true },
  ];
  if (v === 'good' || v === 'lifted') {
    for (const σ of [-1, 1]) {
      parts.push({ id: `fillet${σ}`, x: σ < 0 ? cx - J.padOut : cx + 8, y: 100 + dy, w: J.padOut - 8, h: 9.5 });
      parts.push({ id: `filletMid${σ}`, x: σ < 0 ? cx - 22 : cx + 6, y: 91 + dy, w: 16, h: 10 });
    }
  }
  if (v === 'little') parts.push({ id: 'fillet', x: cx - 30, y: 98.5, w: 25, h: 10.5 });
  if (v === 'ball') parts.push({ id: 'ball', x: cx - 13, y: 78, w: 26, h: 26 });
  if (v === 'lifted') parts.push({ id: 'crack', x: cx + J.padOut, y: 99, w: 26, h: 13 });
  return parts;
}

/** PART, printed on the resistor body between its bands (dark ink on the light body). */
const partLabel = (x = 58, on = 'body'): Lab => L('part', x, J.body.axisY - 6, 'PART', 'center', { color: WORD_DARK, on, w: 30 });

const JOINT_LABELS: Readonly<Record<JointVariant, { labels: Lab[]; leaders: Leader[] }>> = {
  good: {
    labels: [L('lead', 168, 64, 'LEAD'), L('solder', 128, 76, 'SOLDER', 'right'), L('pad', 112, 94, 'PAD', 'right'), partLabel()],
    leaders: [ld(166, 71, 156.5, 80), ld(129, 83, 134.5, 101.5), ld(113, 100.5, 117.5, 109.6)],
  },
  little: {
    labels: [L('lead', 168, 64, 'LEAD'), L('solder', 124, 82, 'SOLDER', 'right'), L('pad', 173, 92, 'PAD', 'center'), partLabel()],
    leaders: [ld(166, 71, 156.5, 80), ld(125, 89, 133, 105)],
  },
  ball: {
    labels: [L('lead', 168, 60, 'LEAD'), L('solder', 132, 80, 'SOLDER', 'right'), L('pad', 177, 94, 'PAD', 'center'), partLabel()],
    leaders: [ld(166, 67, 156.5, 79), ld(133, 87, 137.5, 89)],
  },
  lifted: {
    labels: [L('lead', 168, 58, 'LEAD'), L('solder', 128, 70, 'SOLDER', 'right'), L('pad', 112, 90, 'PAD', 'right'), L('track', 200, 86, 'TRACK', 'center'), partLabel()],
    leaders: [ld(166, 65, 156.5, 75), ld(129, 77, 134.5, 96.5), ld(113, 96, 117.5, 105.5), ld(199, 98.4, 194, 103.4)],
  },
};

export const JOINT_BOX: Box = { w: 343, h: 200 };

/* ── the chip pads (front view of a chip's row of leads) ────────────────── */

/** 25 units per mm: lead pitch 1.27 mm, leads 0.42 mm wide, pads 0.6 mm wide. */
export const CHIP = (() => {
  const pitch = 31.75;
  const n = 7;
  const first = 172 - (pitch * (n - 1)) / 2;
  const leads = Array.from({ length: n }, (_, i) => f(first + i * pitch));
  return {
    box: { w: 343, h: 168 } as Box,
    body: { x: 62, y: 84.5, w: 220, h: 37.5 },
    leadW: 10.5,
    leadTop: 103,
    padTop: 127,
    padW: 15,
    cu: 3,
    board: { x: 8, y: 130, w: 327, h: 30 },
    leads,
    /** The two neighboring leads the blob joins (indexes into leads). */
    bridge: [5, 6] as const,
  };
})();

/** A small fillet at one lead's foot. */
export function footFillet(x: number): string {
  const { padTop, padW, leadW } = CHIP;
  const h = padW / 2;
  return `M${f(x - h)} ${padTop} Q${f(x - leadW / 2 - 0.5)} ${padTop - 0.5} ${f(x - leadW / 2)} ${padTop - 8} L${f(x + leadW / 2)} ${padTop - 8} Q${f(x + leadW / 2 + 0.5)} ${padTop - 0.5} ${f(x + h)} ${padTop} Z`;
}

/** The blob that runs from one pad across the gap to its neighbor. */
export function bridgeBlob(): string {
  const { leads, padTop, padW, leadW, bridge, board } = CHIP;
  const a = leads[bridge[0]];
  const b = leads[bridge[1]];
  const h = padW / 2;
  const mid = (a + b) / 2;
  return [
    `M${f(a - h)} ${padTop}`,
    `Q${f(a - leadW / 2 - 1)} ${padTop - 1} ${f(a - leadW / 2)} ${padTop - 14}`,
    `C${f(a)} ${padTop - 17} ${f(mid - 6)} ${padTop - 19} ${f(mid)} ${padTop - 18}`,
    `C${f(mid + 6)} ${padTop - 19} ${f(b)} ${padTop - 17} ${f(b + leadW / 2)} ${padTop - 14}`,
    `Q${f(b + leadW / 2 + 1)} ${padTop - 1} ${f(b + h)} ${padTop}`,
    `L${f(b + h)} ${board.y}`,
    `L${f(a - h)} ${board.y}`,
    'Z',
  ].join(' ');
}

/* ── the XLR (rear and front) ───────────────────────────────────────────── */

export type PinNo = 1 | 2 | 3;
export const PINS: readonly PinNo[] = [1, 2, 3];
export const XLR_PIN_R_MM = 4.8;
export const XLR_INSERT_R_MM = 7.75;
const PX = +(XLR_PIN_R_MM * Math.cos(Math.PI / 6)).toFixed(2); // 4.16
const PY = +(XLR_PIN_R_MM * Math.sin(Math.PI / 6)).toFixed(2); // 2.4

/** Pin positions on the MATING FACE, mm, x right, y down, latch at the top. */
export const XLR_MALE_FRONT: Readonly<Record<PinNo, { x: number; y: number }>> = {
  1: { x: -PX, y: -PY },
  2: { x: PX, y: -PY },
  3: { x: 0, y: XLR_PIN_R_MM },
};
export const mirrorLR = (m: Readonly<Record<PinNo, { x: number; y: number }>>): Record<PinNo, { x: number; y: number }> => ({
  1: { x: -m[1].x, y: m[1].y },
  2: { x: -m[2].x, y: m[2].y },
  3: { x: -m[3].x, y: m[3].y },
});
/** The female face meets the male face face to face: its mirror. */
export const XLR_FEMALE_FRONT = mirrorLR(XLR_MALE_FRONT);
/** The solder-cup side of the female connector: the mirror of its own front. */
export const XLR_FEMALE_REAR = mirrorLR(XLR_FEMALE_FRONT);

/** Design units per mm for the XLR drawings. */
export const XLR_SCALE = 5.5;
export const CUP_R = 7;

export type XlrView = {
  cx: number;
  cy: number;
  /** The insert's radius in design units. */
  r: number;
  cups: Readonly<Record<PinNo, { x: number; y: number }>>;
  /** Where each molded number sits (its center), toward the middle of the insert from its cup. */
  numbers: Readonly<Record<PinNo, { x: number; y: number }>>;
};

/** A view of an XLR insert: `face` in mm (front or rear layout), drawn at `scale` units per mm. */
export function xlrView(cx: number, cy: number, face: Readonly<Record<PinNo, { x: number; y: number }>>, scale = XLR_SCALE, numberGap = 15): XlrView {
  const cups = {} as Record<PinNo, { x: number; y: number }>;
  const numbers = {} as Record<PinNo, { x: number; y: number }>;
  for (const p of PINS) {
    const x = face[p].x * scale;
    const y = face[p].y * scale;
    const d = Math.hypot(x, y);
    cups[p] = { x: f(cx + x), y: f(cy + y) };
    numbers[p] = { x: f(cx + x - (x / d) * numberGap), y: f(cy + y - (y / d) * numberGap) };
  }
  return { cx, cy, r: f(XLR_INSERT_R_MM * scale), cups, numbers };
}

/** The molded numbers as labels (centered on their spot). */
function numberLabels(v: XlrView, prefix: string, color = MOLD, fs = 10): Lab[] {
  return PINS.map((p) => ({ id: `${prefix}${p}`, x: v.numbers[p].x, y: f(v.numbers[p].y - (fs * 1.22) / 2), text: String(p), fs, align: 'center' as const, w: 16, color, on: `${prefix}insert` }));
}

const circlePart = (id: string, cx: number, cy: number, r: number, surface = false): Part => ({ id, x: cx - r, y: cy - r, w: r * 2, h: r * 2, surface });
function xlrParts(v: XlrView, prefix: string): Part[] {
  return [circlePart(`${prefix}insert`, v.cx, v.cy, v.r + 2, true), ...PINS.map((p) => circlePart(`${prefix}cup${p}`, v.cups[p].x, v.cups[p].y, CUP_R + 1))];
}

/* ── the TS plug (opened) ───────────────────────────────────────────────── */

/** Lengths along the plug, mm from the tip's end (typical 6.35 mm plug). */
export const TS_MM = { tipEnd: 0, tipNeck: 4, tipBody: 5.6, tipTo: 8.4, insulTo: 11.4, sleeveTo: 31, collarTo: 38, washerTo: 39.5, tipLugTo: 47, sleeveLugTo: 55, clampTo: 59, dia: 6.35, collarDia: 9 } as const;

export type TsPlug = { x0: number; yc: number; s: number };
/** The tip and sleeve, in design units, for the labels. */
export function tsSpans(p: TsPlug) {
  const X = (mm: number) => f(p.x0 + mm * p.s);
  return {
    tip: { x0: X(0), x1: X(TS_MM.tipTo) },
    sleeve: { x0: X(TS_MM.insulTo), x1: X(TS_MM.sleeveTo) },
    half: f((TS_MM.dia / 2) * p.s),
    collarHalf: f((TS_MM.collarDia / 2) * p.s),
    end: X(TS_MM.clampTo),
    X,
  };
}
function tsParts(p: TsPlug, id: string): Part[] {
  const s = tsSpans(p);
  return [{ id, x: p.x0 - 1, y: p.yc - s.collarHalf - 4, w: s.end - p.x0 + 2, h: s.collarHalf * 2 + 8 }];
}

/* ── the iron in its stand, the extractor (side and front) ─────────────── */

export type StandGeom = {
  base: Rect;
  sponge: Rect;
  coilLow: { x: number; y: number };
  coilHigh: { x: number; y: number };
  coilR: number;
  /** null: the stand is empty. */
  iron: { handleEnd: { x: number; y: number }; tip: { x: number; y: number }; cord: string } | null;
};

export function stand(base: Rect, coilLow: { x: number; y: number }, coilHigh: { x: number; y: number }, coilR: number, withIron: boolean, cordEnd?: { x: number; y: number }): StandGeom {
  const len = Math.hypot(coilHigh.x - coilLow.x, coilHigh.y - coilLow.y);
  const ux = (coilHigh.x - coilLow.x) / len;
  const uy = (coilHigh.y - coilLow.y) / len;
  const handleEnd = { x: f(coilHigh.x + ux * 34), y: f(coilHigh.y + uy * 34) };
  const ce = cordEnd ?? { x: handleEnd.x - 10, y: handleEnd.y - 20 };
  return {
    base,
    sponge: { x: base.x + 4, y: base.y - 5, w: base.w * 0.42, h: 6 },
    coilLow,
    coilHigh,
    coilR,
    iron: withIron
      ? { handleEnd, tip: { x: f(coilLow.x + ux * 7), y: f(coilLow.y + uy * 7) }, cord: `M${handleEnd.x} ${handleEnd.y} C${f(handleEnd.x + ux * 10)} ${f(handleEnd.y + uy * 10)} ${f(ce.x + 6)} ${f(ce.y + 8)} ${ce.x} ${ce.y}` }
      : null,
  };
}

/** A coil holder's spiral from its lower to its upper end, seen from the side. */
export function coilD(g: Pick<StandGeom, 'coilLow' | 'coilHigh' | 'coilR'>, turns = 8): string {
  const len = Math.hypot(g.coilHigh.x - g.coilLow.x, g.coilHigh.y - g.coilLow.y);
  const ux = (g.coilHigh.x - g.coilLow.x) / len;
  const uy = (g.coilHigh.y - g.coilLow.y) / len;
  const n = turns * 16;
  let d = '';
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const off = g.coilR * Math.sin(t * turns * Math.PI * 2);
    d += `${i ? 'L' : 'M'}${f(g.coilLow.x + ux * t * len - uy * off)} ${f(g.coilLow.y + uy * t * len + ux * off)} `;
  }
  return d.trim();
}

/* ── the reference drawing (with the KEY) ───────────────────────────────── */

export const MAIN_BOX: Box = { w: 343, h: 312 };
/** The joint panel shows the joint at this scale, from this local window. */
export const MAIN_JOINT = { s: 0.76, win: { x: 40, y: 60, w: 249, h: 135 }, at: { x: 6, y: 18 } } as const;
const MJ = (x: number, y: number) => ({ x: f(MAIN_JOINT.at.x + (x - MAIN_JOINT.win.x) * MAIN_JOINT.s), y: f(MAIN_JOINT.at.y + (y - MAIN_JOINT.win.y) * MAIN_JOINT.s) });

export const MAIN_PANELS = [
  { id: 'joint', x: 4, y: 4, w: 194, h: 148 },
  { id: 'bench', x: 202, y: 4, w: 137, h: 148 },
  { id: 'xlr', x: 4, y: 156, w: 118, h: 152 },
  { id: 'ts', x: 126, y: 156, w: 213, h: 152 },
] as const;

export const MAIN_STAND = stand({ x: 210, y: 120, w: 70, h: 13 }, { x: 266, y: 119 }, { x: 240, y: 80 }, 7, true, { x: 206, y: 24 });
export const MAIN_EXTRACTOR = { x: 292, y: 66, w: 42, h: 42, foot: 5 } as const;
export const MAIN_XLR = xlrView(62, 222, XLR_FEMALE_REAR);
export const MAIN_TS: TsPlug = { x0: 134, yc: 196, s: 2.6 };
/** The stripped cable end (for the TS plug), its shell slid back on it. */
export const MAIN_CABLE = (() => {
  const yc = 262;
  return {
    yc,
    jacket: { x0: 246, x1: 339, r: 7.8 },
    shell: { x0: 282, x1: 339, r: 15 },
    braid: `M246 ${yc - 3} C236 ${yc - 4} 228 ${yc - 12} 220 ${yc - 16}`,
    insulation: { x0: 230, x1: 246, y: yc + 2, r: 3.6 },
    /** The bare strands of the inner conductor, fanned a little at their ends. */
    strands: Array.from({ length: 7 }, (_, i) => {
      const dy = (i - 3) * 0.9;
      return `M231 ${f(yc + 2 + dy * 0.6)} C224 ${f(yc + 2 + dy * 0.8)} 218 ${f(yc + 2 + dy * 1.6)} ${f(212 - Math.abs(i - 3) * 0.6)} ${f(yc + 2 + dy * 2.6)}`;
    }),
  };
})();

const mainTs = tsSpans(MAIN_TS);
export const MAIN_SPEC: DrawingSpec = {
  id: 'e18_main',
  box: MAIN_BOX,
  labels: [
    // the joint
    { ...L('lead', MJ(168, 0).x, MJ(0, 62).y, 'LEAD') },
    { ...L('solder', MJ(128, 0).x, MJ(0, 72).y, 'SOLDER', 'right') },
    { ...L('pad', MJ(112, 0).x, MJ(0, 91).y, 'PAD', 'right') },
    { ...L('track', MJ(262, 0).x, MJ(0, 90).y, 'TRACK', 'center') },
    { ...partLabel(MJ(62, 0).x, 'joint.body'), y: MJ(0, J.body.axisY).y - 6 },
    // the iron and the extractor
    L('iron', 245, 137, 'IRON IN STAND', 'center'),
    L('extractor', MAIN_EXTRACTOR.x + MAIN_EXTRACTOR.w / 2, 46, 'EXTRACTOR', 'center'),
    // the XLR rear
    ...numberLabels(MAIN_XLR, 'xlr'),
    L('rear', MAIN_XLR.cx, 158, 'REAR', 'center', { w: 36 }),
    L('cup', MAIN_XLR.cx, 289, 'CUP', 'center'),
    // the TS plug and the cable end
    L('tip', (mainTs.tip.x0 + mainTs.tip.x1) / 2, 166, 'TIP', 'center'),
    L('sleeve', (mainTs.sleeve.x0 + mainTs.sleeve.x1) / 2, 166, 'SLEEVE', 'center'),
    L('strand', 204, 276, 'STRAND', 'right'),
  ],
  parts: [
    ...jointParts('good').map((p) => {
      const a = MJ(p.x, p.y);
      return { ...p, id: `joint.${p.id}`, x: Math.max(a.x, MAIN_PANELS[0].x), y: a.y, w: p.w * MAIN_JOINT.s, h: p.h * MAIN_JOINT.s };
    }),
    { id: 'stand', x: MAIN_STAND.base.x, y: 50, w: MAIN_STAND.base.w, h: MAIN_STAND.base.y + MAIN_STAND.base.h - 50 },
    { id: 'extractor', x: MAIN_EXTRACTOR.x, y: MAIN_EXTRACTOR.y, w: MAIN_EXTRACTOR.w, h: MAIN_EXTRACTOR.h + MAIN_EXTRACTOR.foot },
    ...xlrParts(MAIN_XLR, 'xlr'),
    ...tsParts(MAIN_TS, 'ts'),
    { id: 'cable', x: 210, y: MAIN_CABLE.yc - 18, w: 129, h: 36 },
  ],
  leaders: [
    ld(MJ(166, 0).x, MJ(0, 69).y, MJ(156.5, 0).x, MJ(0, 80).y),
    ld(MJ(129, 0).x, MJ(0, 79).y, MJ(134.5, 0).x, MJ(0, 101.5).y),
    ld(MJ(113, 0).x, MJ(0, 98).y, MJ(117.5, 0).x, MJ(0, 109.6).y),
    ld(MAIN_XLR.cx, 288, MAIN_XLR.cx, MAIN_XLR.cups[3].y + CUP_R + 0.5),
    ld(205, 282, 212.5, 265.5),
  ],
};

/** The KEY's swatches, one per LESSON_18.figure.key line, same order. */
export const KEY_SWATCHES: readonly KeySwatch[] = [
  { kind: 'box', fill: '#c8783a', stroke: '#6e3410' },
  { kind: 'line', color: '#c9ccd2', width: 3 },
  { kind: 'box', fill: '#9a9ea6', stroke: '#5d626b' },
  { kind: 'line', color: '#c8783a', width: 3 },
  { kind: 'box', fill: '#d8c28e', stroke: '#5c4a2a' },
  { kind: 'box', fill: '#202227', stroke: '#6a6e78', text: 'IRON' },
  { kind: 'box', fill: '#202227', stroke: '#6a6e78', text: 'FAN' },
  { kind: 'dots', color: '#d9b45a', n: 3 },
  { kind: 'chip', text: '1 2 3', color: MOLD },
  { kind: 'chip', text: 'REAR', color: WORD },
  { kind: 'chip', text: 'T S', color: '#c9ccd2' },
  { kind: 'line', color: '#d9894a', width: 1 },
  { kind: 'box', fill: '#33363d', stroke: '#cf9238', text: 'BEEP' },
];

/* ── the card drawings ──────────────────────────────────────────────────── */

export const CARD_IDS = ['e18_card_good', 'e18_card_bridge', 'e18_card_little', 'e18_card_ball', 'e18_card_lifted', 'e18_card_setup', 'e18_card_connectors', 'e18_card_test'] as const;
export type CardId = (typeof CARD_IDS)[number];

const jointSpec = (id: CardId, v: JointVariant): DrawingSpec => ({ id, box: JOINT_BOX, labels: JOINT_LABELS[v].labels, parts: jointParts(v), leaders: JOINT_LABELS[v].leaders });

/* the bench before work starts (e18_card_setup): EXACTLY the card's conditions */
export const SETUP = {
  box: { w: 343, h: 200 } as Box,
  wallH: 58,
  apronY: 186,
  /** The empty stand at the back left. */
  stand: stand({ x: 22, y: 104, w: 50, h: 12 }, { x: 60, y: 103 }, { x: 82, y: 72 }, 6, false),
  /** The iron's station, switched on (its lamp lit, its switch at ON). */
  station: { x: 96, y: 68, w: 56, h: 40, lamp: { x: 108, y: 80 }, rocker: { x: 136, y: 76, w: 8, h: 12 } },
  /** The iron lying loose on the bench, its tip toward the board (not touching it). */
  iron: { tip: { x: 138, y: 151 }, gripStart: { x: 104, y: 158 }, end: { x: 62, y: 166 } },
  cord: 'M124 108 C118 132 72 140 62 166',
  board: { x: 150, y: 126, w: 86, h: 46 },
  /** The open drink beside the board. */
  drink: { x: 246, top: 132, base: 170, wTop: 22, wBase: 17 },
  /** The extractor, seen from its side, its fan face turned away from the board (to the right); switched off. */
  extractor: { x: 276, y: 76, depth: 20, h: 42, face: 12, foot: 5 },
  /** The eye protection in its case, the lid open. */
  case: { x: 278, y: 156, w: 60, h: 26 },
} as const;

/* the connectors card: the XLR rear with its cups and molded numbers, a chart of its front, the TS plug opened */
export const CONNECTORS = {
  box: { w: 343, h: 214 } as Box,
  rear: xlrView(72, 82, XLR_FEMALE_REAR),
  chart: { x: 168, y: 18, w: 128, h: 124 },
  front: xlrView(232, 80, XLR_FEMALE_FRONT, 4.4, 12),
  ts: { x0: 22, yc: 176, s: 3.2 } as TsPlug,
} as const;

/* the meter test: the finished cable's rear, the stray strand, the meter's probes on cups 2 and 3 */
export type JackId = 'amp' | 'com' | 'v_ohm';
/** The meter's jacks, left to right, as on the lab's meter (art/panels MeterPanel JACKS): A, COM, VΩ. */
export const METER_JACKS: readonly { id: JackId; label: string }[] = [
  { id: 'amp', label: 'A' },
  { id: 'com', label: 'COM' },
  { id: 'v_ohm', label: 'VΩ' },
];
export type Pt = { x: number; y: number };
/** A cable as cubic segments: its start, then (control, control, end) for each segment. */
export type Cubic = readonly Pt[];
export function cubicD(pts: Cubic): string {
  let d = `M${pts[0]!.x} ${pts[0]!.y}`;
  for (let i = 1; i + 2 < pts.length; i += 3) d += ` C${pts[i]!.x} ${pts[i]!.y} ${pts[i + 1]!.x} ${pts[i + 1]!.y} ${pts[i + 2]!.x} ${pts[i + 2]!.y}`;
  return d;
}
/** Points along a cable (n per segment), for the tests' lane checks. */
export function sampleCubic(pts: Cubic, n = 24): Pt[] {
  const out: Pt[] = [pts[0]!];
  for (let i = 1; i + 2 < pts.length; i += 3) {
    const [a, b, c, e] = [pts[i - 1]!, pts[i]!, pts[i + 1]!, pts[i + 2]!];
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      const m = 1 - t;
      out.push({ x: m * m * m * a.x + 3 * m * m * t * b.x + 3 * m * t * t * c.x + t * t * t * e.x, y: m * m * m * a.y + 3 * m * m * t * b.y + 3 * m * t * t * c.y + t * t * t * e.y });
    }
  }
  return out;
}

export const TEST = (() => {
  const v = xlrView(110, 100, XLR_FEMALE_REAR);
  const c = v.cups;
  const meter = { x: 232, y: 24, w: 76, h: 136 };
  const jackY = 148;
  /** Jack centers 21 units apart (19 mm banana spacing, drawn a little wide). */
  const jackX: Readonly<Record<JackId, number>> = { amp: 249, com: 270, v_ohm: 291 };
  const shield: Cubic = [{ x: 30, y: 97 }, { x: 50, y: 95 }, { x: 66, y: c[1].y }, { x: c[1].x, y: c[1].y }];
  const wire2: Cubic = [{ x: 30, y: 100 }, { x: 52, y: 48 }, { x: c[2].x - 30, y: 30 }, { x: c[2].x, y: f(c[2].y - 16) }];
  const wire3: Cubic = [{ x: 30, y: 103 }, { x: 58, y: 116 }, { x: c[3].x - 34, y: c[3].y + 4 }, { x: c[3].x - 12, y: c[3].y }];
  return {
    box: { w: 343, h: 214 } as Box,
    xlr: v,
    jacket: { x0: 0, x1: 30, yc: 100, r: 9 },
    /** The shield (braid twisted into one lead) into cup 1; the signal wires: blue into cup 2, white into cup 3. */
    shieldPts: shield,
    shield: cubicD(shield),
    wire2Pts: wire2,
    wire2: cubicD(wire2),
    wire2End: `M${c[2].x} ${f(c[2].y - 16)} L${c[2].x} ${c[2].y}`,
    wire3Pts: wire3,
    wire3: cubicD(wire3),
    wire3End: `M${c[3].x - 12} ${c[3].y} L${c[3].x} ${c[3].y}`,
    /** The signal wires' inks (never the meter leads' red and black). */
    wireInk: { 2: '#3f7fe0', 3: '#e6e6e6' } as const,
    /** One stray strand of the pin 2 wire, from cup 2's lower right down to the rim of cup 3. */
    strand: `M${c[2].x + 4} ${c[2].y + 5} C${c[2].x + 14} ${c[2].y + 16} ${c[3].x + 22} ${c[3].y - 16} ${f(c[3].x + 5.6)} ${f(c[3].y - 4.2)}`,
    meter: {
      ...meter,
      lcd: { x: meter.x + 9, y: meter.y + 10, w: meter.w - 18, h: 26 },
      dial: { cx: meter.x + meter.w / 2, cy: meter.y + 66, r: 13 },
      jackY,
      jackX,
      jackRing: 5.5,
    },
    /** The black probe on cup 2, its lead to COM; the red probe on cup 3, its lead to VΩ (the continuity setup).
     *  The red lead runs below the black one all the way, so the two never cross. */
    probes: [
      {
        color: 'black' as const,
        jack: 'com' as JackId,
        tip: { x: f(c[2].x + 6.6), y: f(c[2].y - 3.8) },
        end: { x: 186, y: 50 },
        lead: [{ x: 186, y: 50 }, { x: 212, y: 62 }, { x: 210, y: 180 }, { x: 240, y: 180 }, { x: 258, y: 180 }, { x: 270, y: 170 }, { x: 270, y: jackY }] as Cubic,
      },
      {
        color: 'red' as const,
        jack: 'v_ohm' as JackId,
        tip: { x: f(c[3].x + 5.6), y: f(c[3].y + 4.6) },
        end: { x: 162, y: 164 },
        lead: [{ x: 162, y: 164 }, { x: 178, y: 198 }, { x: 232, y: 200 }, { x: 264, y: 198 }, { x: 286, y: 196 }, { x: 291, y: 176 }, { x: 291, y: jackY }] as Cubic,
      },
    ],
    /** The beep: three short arcs off the meter's top right. */
    beep: { x: 314, y: 40 },
  };
})();

export const CARD_SPECS: Readonly<Record<CardId, DrawingSpec>> = {
  e18_card_good: jointSpec('e18_card_good', 'good'),
  e18_card_little: jointSpec('e18_card_little', 'little'),
  e18_card_ball: jointSpec('e18_card_ball', 'ball'),
  e18_card_lifted: jointSpec('e18_card_lifted', 'lifted'),
  e18_card_bridge: {
    id: 'e18_card_bridge',
    box: CHIP.box,
    labels: [L('lead', 8, 96, 'LEAD'), L('pad', 8, 114, 'PAD'), L('solder', 300, 116, 'SOLDER')],
    parts: [
      { id: 'body', ...CHIP.body },
      { id: 'leads', x: CHIP.leads[0] - CHIP.leadW / 2, y: CHIP.leadTop, w: CHIP.leads[CHIP.leads.length - 1] - CHIP.leads[0] + CHIP.leadW, h: CHIP.padTop - CHIP.leadTop },
      { id: 'pads', x: CHIP.leads[0] - CHIP.padW / 2, y: CHIP.padTop - 10, w: CHIP.leads[CHIP.leads.length - 1] - CHIP.leads[0] + CHIP.padW, h: 13 },
      { id: 'board', ...CHIP.board },
    ],
    leaders: [ld(31, 102, 72.5, 108), ld(27, 120, 69.8, 128.4), ld(299, 122, 274.2, 124)],
  },
  e18_card_setup: {
    id: 'e18_card_setup',
    box: SETUP.box,
    labels: [
      L('iron', 90, 172, 'IRON', 'center'),
      L('stand', 46, 118, 'STAND', 'center'),
      L('station', SETUP.station.x + SETUP.station.w / 2, 54, 'STATION', 'center', { w: 52 }),
      L('extractor', 296, 54, 'EXTRACTOR', 'center'),
      L('drink', SETUP.drink.x + SETUP.drink.wTop / 2, 115, 'DRINK', 'center', { w: 36 }),
      L('eye', 340, 184, 'EYE PROTECTION', 'right', { w: 76 }),
    ],
    parts: [
      { id: 'stand', x: SETUP.stand.base.x, y: 64, w: 90 - SETUP.stand.base.x, h: SETUP.stand.base.y + SETUP.stand.base.h - 64 },
      { id: 'station', x: SETUP.station.x, y: SETUP.station.y, w: SETUP.station.w, h: SETUP.station.h },
      { id: 'iron', x: SETUP.iron.end.x - 3, y: SETUP.iron.tip.y - 4, w: SETUP.iron.tip.x - SETUP.iron.end.x + 6, h: SETUP.iron.end.y - SETUP.iron.tip.y + 8 },
      { id: 'board', ...SETUP.board },
      { id: 'drink', x: SETUP.drink.x, y: SETUP.drink.top - 3, w: SETUP.drink.wTop, h: SETUP.drink.base - SETUP.drink.top + 3 },
      { id: 'extractor', x: SETUP.extractor.x, y: SETUP.extractor.y - 3, w: SETUP.extractor.depth + SETUP.extractor.face + 4, h: SETUP.extractor.h + SETUP.extractor.foot + 6 },
      { id: 'case', x: SETUP.case.x, y: SETUP.case.y - 16, w: SETUP.case.w, h: SETUP.case.h + 16 },
    ],
    leaders: [],
  },
  e18_card_connectors: {
    id: 'e18_card_connectors',
    box: CONNECTORS.box,
    labels: [
      ...numberLabels(CONNECTORS.rear, 'rear'),
      ...numberLabels(CONNECTORS.front, 'front', WORD_DARK),
      L('cup', 24, 74, 'CUP', 'right'),
      L('rear', CONNECTORS.rear.cx, 128, 'REAR', 'center', { w: 36 }),
      L('chart', CONNECTORS.front.cx, 21, 'CHART: FRONT', 'center', { color: WORD_DARK, on: 'frontinsert', w: 86 }),
      L('tip', tsSpans(CONNECTORS.ts).tip.x0 + 12, 196, 'TIP', 'center'),
      L('sleeve', (tsSpans(CONNECTORS.ts).sleeve.x0 + tsSpans(CONNECTORS.ts).sleeve.x1) / 2, 196, 'SLEEVE', 'center'),
    ],
    parts: [
      ...xlrParts(CONNECTORS.rear, 'rear'),
      { id: 'frontinsert', ...CONNECTORS.chart, surface: true },
      ...PINS.map((p) => circlePart(`front.hole${p}`, CONNECTORS.front.cups[p].x, CONNECTORS.front.cups[p].y, 4)),
      ...tsParts(CONNECTORS.ts, 'ts'),
    ],
    leaders: [ld(25, 80, 41, 72)],
  },
  e18_card_test: {
    id: 'e18_card_test',
    box: TEST.box,
    labels: [
      ...numberLabels(TEST.xlr, 'xlr'),
      L('strand', 158, 104, 'STRAND', 'left', { w: 40 }),
      L('rear', 84, 146, 'REAR', 'center', { w: 36 }),
      L('probe', 150, 30, 'PROBE', 'left', { w: 40 }),
      L('meter', TEST.meter.x + TEST.meter.w / 2, 8, 'METER', 'center', { w: 43 }),
      ...METER_JACKS.map((j) => L(`jack_${j.id}`, TEST.meter.jackX[j.id], 128, j.label, 'center', { on: 'meter', w: j.label.length * 7 + 1, fs: 10 })),
    ],
    parts: [
      ...xlrParts(TEST.xlr, 'xlr'),
      { id: 'meter', x: TEST.meter.x, y: TEST.meter.y, w: TEST.meter.w, h: TEST.meter.h, surface: true },
      { id: 'meter.lcd', ...TEST.meter.lcd },
      circlePart('meter.dial', TEST.meter.dial.cx, TEST.meter.dial.cy, TEST.meter.dial.r + 1),
      ...METER_JACKS.map((j) => circlePart(`meter.jack_${j.id}`, TEST.meter.jackX[j.id], TEST.meter.jackY, TEST.meter.jackRing)),
      ...TEST.probes.map((p) => ({ id: `probe_${p.color}`, x: Math.min(p.tip.x, p.end.x) - 4, y: Math.min(p.tip.y, p.end.y) - 4, w: Math.abs(p.end.x - p.tip.x) + 8, h: Math.abs(p.end.y - p.tip.y) + 8 })),
      { id: 'jacket', x: 0, y: 91, w: 30, h: 18 },
    ],
    leaders: [ld(157, 110, 146, 106), ld(171, 43, 173, 55)],
  },
};

/** One or two plain sentences per card drawing (what it shows, never the verdict). */
export const CARD_A11Y: Readonly<Record<CardId, string>> = {
  e18_card_good:
    'A side view, cut through the middle, of a resistor lead through its pad, with the resistor itself under the board. The solder spreads over the whole pad and up the lead in a low, curved slope that follows the shape of the lead, the hole is filled, and the surface is dull gray.',
  e18_card_bridge:
    'A side view of a row of chip leads, each standing on its own pad. At the right end, one blob of solder covers two neighboring pads and fills the gap between them.',
  e18_card_little:
    'A cut-away side view of a lead through its pad. Solder covers the pad on the left side only; on the right side the pad is bare, and an open gap shows between the lead and the pad where the hole is not filled.',
  e18_card_ball:
    'A cut-away side view of a lead through its pad. A round ball of solder sits on the lead above the board, and the pad around the lead is bare copper with a gap under the ball.',
  e18_card_lifted:
    'A cut-away side view of a soldered lead whose pad is raised off the board, with a thin gap under the pad. The copper track that runs to the pad has a crack where it bends up.',
  e18_card_setup:
    'The bench before work starts: the soldering iron lies loose on the bench beside its empty stand, and its station is switched on with the lamp lit. The fume extractor is switched off and faces away from the board, an open drink stands next to the board, and the eye protection is in its open case.',
  e18_card_connectors:
    'The rear of the cable’s female XLR connector (the end with three holes), where three solder cups sit: the molded numbers put pin 1 at the upper left, pin 2 at the upper right and pin 3 at the bottom. A printed chart beside it shows the same connector from the front, with pin 2 at the upper left and pin 1 at the upper right, and below is an opened TS plug with its tip and its sleeve.',
  e18_card_test:
    'The rear of the finished cable’s female XLR connector (the end with three holes): the shield is soldered in cup 1, a blue wire in cup 2 and a white wire in cup 3, and one loose strand from the pin 2 wire touches cup 3. A meter set to continuity, its red lead in VΩ and its black lead in COM, has its probes on cups 2 and 3 and is beeping.',
};
