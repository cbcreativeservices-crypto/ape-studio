/**
 * Electronics Workbench lab, Lesson 1 drawing: WHERE THINGS ARE (charter §2
 * layer 2). A drawn electronics bench with NO person and no hands (E14). Pure,
 * zero React / Skia: the node test loads it.
 *
 * Coordinates: design units, origin top-left, y down, box 343 × 262 (drawn at
 * 1 unit = 1 pt on a 343 pt column; FigureCanvas scales it to the column).
 * The view is a front view with the bench top seen from a little above
 * (oblique): depth on the bench top runs up the page, one scale for every
 * object (no perspective), so sizes compare truly.
 *
 * Real sizes (typical, generic, rounded; no maker or model): every instrument
 * is drawn at SCALE design units per millimeter from REAL_MM, so a handheld
 * multimeter is much smaller than a bench oscilloscope, as on a real bench.
 *
 * The shelf (a riser on two brackets) holds the oscilloscope, the signal
 * generator and the current-limited bench supply. On the bench top: the fume
 * extractor and the soldering iron resting in its stand (the soldering area,
 * left), the static-control mat with its ground snap and cord (front middle),
 * the magnifier on its weighted base with its lens over the mat, and the
 * handheld multimeter standing on its stand (right).
 *
 * Words: each item's word label is the capital word of its figure.key line
 * (LESSON_01.figure.key), plus LIMIT on the supply's current-limit knob (a
 * word of the BENCH SUPPLY key line). The key line "+ AND −" is the one drawn
 * as a mark, not a word: the + and − molded over the red and black output
 * posts (KEY_MARKS). Nothing else is written in the drawing: no numbers on
 * any display (the displays are drawn dark), no maker names.
 *
 * The second half of this file holds the label-measuring helpers that the
 * Lesson 18 geometry (art/solder/geometry.ts) uses too.
 */
import type { FigLabel, KeySwatch } from '../../../grounding/art/figureKey/types.ts';
import { oswaldWidth } from '../../../grounding/art/sharedB/textWidth.ts';

/* ── shared: a drawing's parts, labels and the label measure ────────────── */

export type Box = { readonly w: number; readonly h: number };
export type Rect = { x: number; y: number; w: number; h: number };
/** A drawn part a word must not cover. `surface`: a flat surface a word may
 *  sit ON when the label names it in `on` (the mat, a front panel). */
export type Part = Rect & { id: string; surface?: boolean };
/** A word in the drawing (FigLabels draws it). `on`: the surface part it sits on. */
export type Lab = FigLabel & { id: string; on?: string };
/** A thin line from a word to the thing it names. */
export type Leader = { x1: number; y1: number; x2: number; y2: number };
export type DrawingSpec = {
  id: string;
  box: Box;
  labels: readonly Lab[];
  parts: readonly Part[];
  leaders: readonly Leader[];
};

/** The words never go under this size on screen (charter §6, FigLabels' floor). */
export const MIN_PT = 9;
/** FigLabels draws a 'label' face word with this letter spacing, in screen pt. */
export const LABEL_SPACING_PT = 0.4;
/** FigLabels' line height, × the font size. */
export const LINE_H = 1.22;
/** The reading column the drawings are designed for (a 375 pt phone, 16 pt margins). */
export const REF_COLUMN = 343;
/** FigureCanvas' scale on a column `col` pt wide (never above 1.6). */
export const scaleFor = (box: Box, col: number) => Math.min(1.6, col / box.w);

/**
 * Where a label's words fall, in DESIGN units, when the drawing is shown at
 * scale k: FigLabels draws them at max(9, fs × k) pt (so a smaller ask grows,
 * and its box `w` grows by the same factor), Oswald, 0.4 pt letter spacing.
 * `fits` is false when the words would need more than the label's box (they
 * would wrap onto a second line).
 */
export function labelRect(l: FigLabel, k: number): Rect & { fits: boolean; fsScreen: number } {
  const fs = l.fs ?? 10;
  const fsScreen = Math.max(MIN_PT, fs * k);
  const grow = fsScreen / (fs * k);
  const boxW = (l.w ?? 120) * grow;
  const textW = oswaldWidth(l.text, fsScreen, LABEL_SPACING_PT) / k;
  const align = l.align ?? 'left';
  const x = align === 'left' ? l.x : align === 'center' ? l.x - textW / 2 : l.x - textW;
  return { x, y: l.y, w: textW, h: (fsScreen * LINE_H) / k, fits: textW <= boxW + 1e-9, fsScreen };
}

export const rectsOverlap = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export const rectInside = (a: Rect, box: Box) => a.x >= 0 && a.y >= 0 && a.x + a.w <= box.w && a.y + a.h <= box.h;

/* ── the bench ──────────────────────────────────────────────────────────── */

export const BOX: Box = { w: 343, h: 262 };
/** Design units per millimeter of the real object. */
export const SCALE = 0.3;

/** Typical real sizes (width × height as seen from the front, mm). */
export const REAL_MM = {
  oscilloscope: { w: 360, h: 177 },
  generator: { w: 240, h: 107 },
  supply: { w: 200, h: 153 },
  multimeter: { w: 90, h: 180 },
  extractor: { w: 153, h: 153 },
  lens: { w: 93, h: 93 },
  ironStandBase: { w: 160, h: 47 },
} as const;
export type Instrument = keyof typeof REAL_MM;

/** The bench's planes. */
export const PLANES = {
  wall: { x: 0, y: 0, w: 343, h: 130 },
  shelf: { x: 6, y: 98, w: 331, h: 6 },
  brackets: [
    { x: 40, y: 104, w: 16, h: 16 },
    { x: 287, y: 104, w: 16, h: 16 },
  ],
  /** The bench top seen from a little above: its back edge meets the wall. */
  top: { x: 0, y: 130, w: 343, h: 98 },
  apron: { x: 0, y: 228, w: 343, h: 10 },
  floor: { x: 0, y: 238, w: 343, h: 24 },
} as const;

const sz = (i: Instrument) => ({ w: +(REAL_MM[i].w * SCALE).toFixed(1), h: +(REAL_MM[i].h * SCALE).toFixed(1) });

/** The oscilloscope: its screen with a 10 × 8 graticule, four knobs, two inputs. */
export const SCOPE = (() => {
  const { w, h } = sz('oscilloscope');
  const x = 20;
  const y = 98 - 3 - h;
  return {
    body: { x, y, w, h },
    feet: 3,
    screen: { x: x + 5, y: y + 5, w: 62, h: 42 },
    power: { x: x + 71, y: y + 4, w: 6, h: 4 },
    knobs: [
      { x: x + 80, y: y + 15, r: 4.5 },
      { x: x + 96, y: y + 15, r: 4.5 },
      { x: x + 80, y: y + 29, r: 4.5 },
      { x: x + 96, y: y + 29, r: 4.5 },
    ],
    inputs: [
      { x: x + 80, y: y + 44, r: 3.2 },
      { x: x + 96, y: y + 44, r: 3.2 },
    ],
  };
})();

/** The signal generator: a small display with a wave mark, a large knob, keys, its output. */
export const GEN = (() => {
  const { w, h } = sz('generator');
  const x = 144;
  const y = 98 - 3 - h;
  return {
    body: { x, y, w, h },
    lcd: { x: x + 4, y: y + 4, w: 32, h: 12 },
    knob: { x: x + 51, y: y + 13, r: 7 },
    keys: [0, 1, 2, 3].map((i) => ({ x: x + 4 + i * 8.5, y: y + 22, w: 6, h: 4.5 })),
    output: { x: x + 65, y: y + 24, r: 3.2 },
    power: { x: x + 63, y: y + 4, w: 5, h: 4 },
  };
})();

/** The bench supply: two dark display windows, VOLTS and LIMIT knobs, + and − output posts, its power switch. */
export const SUPPLY = (() => {
  const { w, h } = sz('supply');
  const x = 234;
  const y = 98 - 3 - h;
  return {
    body: { x, y, w, h },
    displays: [
      { x: x + 4, y: y + 4, w: 30, h: 12 },
      { x: x + 4, y: y + 19, w: 30, h: 12 },
    ],
    voltsKnob: { x: x + 49, y: y + 10, r: 5 },
    limitKnob: { x: x + 49, y: y + 25, r: 5 },
    posts: [
      { x: x + 18, y: y + 39, r: 3.2, plus: true },
      { x: x + 30, y: y + 39, r: 3.2, plus: false },
    ],
    power: { x: x + 3, y: y + 36, w: 6, h: 7 },
  };
})();

/** The fume extractor: a square housing, its filter and fan guard, on a tilting foot. */
export const EXTRACTOR = (() => {
  const { w, h } = sz('extractor');
  const x = 14;
  const y = 190 - 5 - h;
  return { body: { x, y, w, h }, foot: { x: x + 4, y: y + h, w: w - 8, h: 5 }, fan: { cx: x + w / 2, cy: y + h / 2, r: 18 } };
})();

/** The soldering iron resting in its stand: a weighted base with a sponge tray, a coil holder, the iron along the coil's axis. */
export const IRON = (() => {
  const base = { x: 70, y: 198, w: +(REAL_MM.ironStandBase.w * SCALE).toFixed(1), h: 14 };
  const coilLow = { x: 100, y: 197 };
  const coilHigh = { x: 122, y: 165 };
  const len = Math.hypot(coilHigh.x - coilLow.x, coilHigh.y - coilLow.y);
  const ux = (coilHigh.x - coilLow.x) / len;
  const uy = (coilHigh.y - coilLow.y) / len;
  const handleEnd = { x: coilHigh.x + ux * 30, y: coilHigh.y + uy * 30 };
  return {
    base,
    sponge: { x: base.x + 3, y: base.y - 5, w: 22, h: 6 },
    coilLow,
    coilHigh,
    axis: { ux, uy, len },
    coilR: 6.2,
    handleEnd,
    /** The iron's tip sits inside the coil, near its lower end. */
    tip: { x: coilLow.x + ux * 6, y: coilLow.y + uy * 6 },
    /** The iron's cord runs from the handle to the back of the bench. */
    cord: `M${handleEnd.x.toFixed(1)} ${handleEnd.y.toFixed(1)} C${(handleEnd.x + 6).toFixed(1)} ${(handleEnd.y - 8).toFixed(1)} 142 136 146 131`,
  };
})();

/** The static-control mat on the bench top, its ground snap and the snap's cord to the back of the bench. */
export const MAT_AREA = { x: 150, y: 182, w: 120, h: 44, snap: { x: 156, y: 187, r: 2.4 }, cord: 'M156 187 C154 170 162 150 160 131' } as const;

/** The magnifier: a weighted round base, a jointed stand and a round lens over the mat. */
export const MAGNIFIER = (() => {
  const r = +((REAL_MM.lens.w * SCALE) / 2).toFixed(1);
  return {
    base: { cx: 246, cy: 176, rx: 14, ry: 4 },
    stemTop: { x: 246, y: 140 },
    lens: { cx: 205, cy: 150, r },
    arm: { x1: 246, y1: 140, x2: 205 + r + 1.6, y2: 148 },
  };
})();

/** The handheld multimeter standing on its stand: a holster, a display, the dial, three jacks. */
export const METER = (() => {
  const { w, h } = sz('multimeter');
  const x = 292;
  const y = 200 - h;
  return {
    body: { x, y, w, h },
    lcd: { x: x + 4, y: y + 5, w: w - 8, h: 12 },
    dial: { cx: x + w / 2, cy: y + 30, r: 6.5 },
    jacks: [0, 1, 2].map((i) => ({ x: x + 6 + i * 7.5, y: y + h - 7, r: 2.1 })),
  };
})();

/** The drawn size of each instrument (for the size-order test). */
export const DRAWN: Readonly<Record<Instrument, { w: number; h: number }>> = {
  oscilloscope: SCOPE.body,
  generator: GEN.body,
  supply: SUPPLY.body,
  multimeter: METER.body,
  extractor: EXTRACTOR.body,
  lens: { w: MAGNIFIER.lens.r * 2, h: MAGNIFIER.lens.r * 2 },
  ironStandBase: { w: IRON.base.w, h: IRON.base.h },
};

const circ = (c: { x: number; y: number; r: number }, id: string): Part => ({ id, x: c.x - c.r, y: c.y - c.r, w: c.r * 2, h: c.r * 2 });

/** Everything a word must not cover (and the two surfaces words sit on). */
export const PARTS: readonly Part[] = [
  { id: 'shelf', ...PLANES.shelf },
  ...PLANES.brackets.map((b, i) => ({ id: `bracket${i}`, ...b })),
  { id: 'scope', ...SCOPE.body, h: SCOPE.body.h + SCOPE.feet },
  { id: 'gen', ...GEN.body, h: GEN.body.h + 3 },
  { id: 'supply', ...SUPPLY.body, h: SUPPLY.body.h + 3, surface: true },
  ...SUPPLY.displays.map((d, i) => ({ id: `supply.display${i}`, ...d })),
  circ(SUPPLY.voltsKnob, 'supply.volts'),
  circ(SUPPLY.limitKnob, 'supply.limit'),
  ...SUPPLY.posts.map((p, i) => circ(p, `supply.post${i}`)),
  { id: 'supply.power', ...SUPPLY.power },
  { id: 'extractor', x: EXTRACTOR.body.x, y: EXTRACTOR.body.y, w: EXTRACTOR.body.w, h: EXTRACTOR.body.h + EXTRACTOR.foot.h },
  { id: 'iron', x: IRON.base.x, y: IRON.handleEnd.y - 2, w: IRON.handleEnd.x + 3 - IRON.base.x, h: IRON.base.y + IRON.base.h - (IRON.handleEnd.y - 2) },
  { id: 'mat', ...MAT_AREA, surface: true },
  { id: 'magnifier.lens', x: MAGNIFIER.lens.cx - MAGNIFIER.lens.r - 2, y: MAGNIFIER.lens.cy - MAGNIFIER.lens.r - 2, w: MAGNIFIER.lens.r * 2 + 4, h: MAGNIFIER.lens.r * 2 + 4 },
  { id: 'magnifier.stand', x: MAGNIFIER.arm.x2, y: MAGNIFIER.stemTop.y - 2, w: MAGNIFIER.base.cx + MAGNIFIER.base.rx - MAGNIFIER.arm.x2, h: MAGNIFIER.base.cy + MAGNIFIER.base.ry - MAGNIFIER.stemTop.y + 2 },
  { id: 'meter', ...METER.body },
];

/** The words' ink: light print on the dark drawing. */
export const WORD = '#eceef2';

/** Every word on the drawing: the item names (key words) and LIMIT. */
export const LABELS: readonly Lab[] = [
  { id: 'oscilloscope', x: SCOPE.body.x + SCOPE.body.w / 2, y: 26, text: 'OSCILLOSCOPE', fs: 10, align: 'center', w: 110, color: WORD },
  { id: 'generator', x: GEN.body.x + GEN.body.w / 2, y: 47, text: 'SIGNAL GENERATOR', fs: 10, align: 'center', w: 110, color: WORD },
  { id: 'supply', x: SUPPLY.body.x + SUPPLY.body.w / 2, y: 33, text: 'BENCH SUPPLY', fs: 10, align: 'center', w: 90, color: WORD },
  { id: 'limit', x: SUPPLY.limitKnob.x, y: SUPPLY.limitKnob.y + SUPPLY.limitKnob.r + 1.5, text: 'LIMIT', fs: 9, align: 'center', w: 30, on: 'supply', color: WORD },
  { id: 'extractor', x: 6, y: 124, text: 'FUME EXTRACTOR', fs: 10, align: 'left', w: 100, color: WORD },
  { id: 'iron', x: IRON.base.x + IRON.base.w / 2, y: 214, text: 'IRON IN STAND', fs: 10, align: 'center', w: 90, color: WORD },
  { id: 'mat', x: MAT_AREA.x + MAT_AREA.w / 2, y: 207, text: 'STATIC-CONTROL MAT', fs: 10, align: 'center', w: 112, on: 'mat', color: WORD },
  { id: 'magnifier', x: MAGNIFIER.lens.cx, y: 121, text: 'MAGNIFIER', fs: 10, align: 'center', w: 70, color: WORD },
  { id: 'meter', x: METER.body.x + METER.body.w / 2, y: 203, text: 'MULTIMETER', fs: 10, align: 'center', w: 70, color: WORD },
];

export const SPEC: DrawingSpec = { id: 'e01_bench', box: BOX, labels: LABELS, parts: PARTS, leaders: [] };

/** The key line's word for each line, in LESSON_01.figure.key order. */
export const KEY_WORDS = ['MULTIMETER', 'OSCILLOSCOPE', 'SIGNAL GENERATOR', 'BENCH SUPPLY', '+ AND −', 'FUME EXTRACTOR', 'IRON IN STAND', 'MAGNIFIER', 'STATIC-CONTROL MAT'] as const;
/** Key lines drawn as a MARK, not written as a word: the + and − molded over the supply's red and black
 *  output posts (pass 2, lead 2026-12-14: a key line for the posts). Every other key word is a label. */
export const KEY_MARKS: readonly string[] = ['+ AND −'];

/** The KEY's swatches, one per LESSON_01.figure.key line, same order. */
export const KEY_SWATCHES: readonly KeySwatch[] = [
  { kind: 'box', fill: '#2a2c31', stroke: '#e0a640', text: 'V A Ω' },
  { kind: 'box', fill: '#08110b', stroke: '#6fcf97', text: 'SCOPE' },
  { kind: 'box', fill: '#202227', stroke: '#6a6e78', text: 'GEN' },
  { kind: 'box', fill: '#202227', stroke: '#6a6e78', text: 'LIMIT' },
  { kind: 'chip', text: '+ −', color: '#ff8a7a' },
  { kind: 'box', fill: '#202227', stroke: '#6a6e78', text: 'FAN' },
  { kind: 'box', fill: '#202227', stroke: '#6a6e78', text: 'IRON' },
  { kind: 'dots', color: '#c9ccd2' },
  { kind: 'box', fill: '#3c5970', stroke: '#7fa3bf', text: 'MAT' },
];

/** The scope's trace: two cycles of a sine across the screen, 2.5 divisions high (a steady test tone). */
export function scopeTrace(): string {
  const s = SCOPE.screen;
  const amp = (s.h / 8) * 2.5;
  const cy = s.y + s.h / 2;
  const n = 120;
  let d = '';
  for (let i = 0; i <= n; i++) {
    const x = s.x + (i / n) * s.w;
    const y = cy - amp * Math.sin((i / n) * Math.PI * 4);
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)} `;
  }
  return d.trim();
}

/** The coil holder's spiral: turns around the axis from its lower to its upper end, seen from the side. */
export function coilPath(): string {
  const { coilLow, axis, coilR } = IRON;
  const turns = 7;
  const n = turns * 16;
  // the normal to the axis, in the drawing plane
  const nx = -axis.uy;
  const ny = axis.ux;
  let d = '';
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const along = t * axis.len;
    const off = coilR * Math.sin(t * turns * Math.PI * 2);
    const x = coilLow.x + axis.ux * along + nx * off;
    const y = coilLow.y + axis.uy * along + ny * off;
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)} `;
  }
  return d.trim();
}
