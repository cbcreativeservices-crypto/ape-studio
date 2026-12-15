/**
 * Lesson 3 power distribution — WHERE THINGS ARE (charter §2 layer 2). Pure,
 * zero React / React Native: the node tests import it directly.
 *
 * Laid out in points (not a fixed design box) so the words keep their size:
 * every label is ≥ 9 pt at every size (fitValue keeps the floor), and the
 * parts grow with the glass. Two layouts:
 *   FULL     (the glass has room): per circuit a head row (breaker + its
 *            title), the circuit's wiring, the existing-load column hanging
 *            from it, the outlet → rated cord → strip, and the equipment
 *            cards on the strip in two rows of three, each with its name AND
 *            its nameplate amps on two lines; the meter beside the circuit.
 *   COMPACT  (a short phone glass): the same parts, the cards on one line
 *            each with a short name. FULL SCREEN always has room for FULL.
 * Everything scales by one factor k (≥ 1), from the same numbers.
 */
import { oswaldWidth } from '../sharedB/textWidth.ts';

export type Rect = { x: number; y: number; w: number; h: number };
export type Pt = { x: number; y: number };

export type LaneBox = {
  rect: Rect;
  breaker: Rect;
  title: Pt;
  titleW: number;
  /** The circuit's wiring: from the breaker along busY. */
  busY: number;
  busX0: number;
  busX1: number;
  /** The existing-load column: two slots (the known load; the unknown tag). */
  ex: [Rect, Rect];
  exDropX: number;
  outlet: Rect;
  cordLabel: Pt;
  strip: Rect;
  /** Six card slots, in L03_EQUIPMENT order of placement. */
  cells: Rect[];
  meter: Rect;
  /** Meter rows (y centers) and the bar. */
  m: { title: number; total: number; bar: Rect; limit: number; verdictTop: number };
};

export type DistLayout = {
  mode: 'full' | 'compact';
  k: number;
  lanes: { A: LaneBox; B: LaneBox };
  fs: { title: number; card: number; cardAmps: number; part: number; meterTitle: number; total: number; meterText: number };
  cardH: number;
  /** The drawing's total height (≤ the area's, unless the glass is smaller
   *  than even the COMPACT layout needs). */
  needH: number;
};

const BASE = {
  pad: 5,
  gap: 6,
  meterW: 84,
  meterGap: 6,
  exW: 60,
  exWCompact: 66,
  full: { laneH: 96, head: 14, busY: 17, stripY: 29, stripH: 12, cardsY: 44, cardH: 24, rowGap: 3 },
  compact: { laneH: 67, head: 13, busY: 15, stripY: 24, stripH: 12, cardsY: 39, cardH: 13, rowGap: 2 },
} as const;

/** What the FULL layout needs at k = 1 (pt). */
export const NEED_FULL_H = BASE.pad * 2 + BASE.full.laneH * 2 + BASE.gap;
export const NEED_COMPACT_H = BASE.pad * 2 + BASE.compact.laneH * 2 + BASE.gap;
export const NEED_W = 300;

export function distLayout(w: number, h: number): DistLayout {
  const full = h >= NEED_FULL_H;
  const g = full ? BASE.full : BASE.compact;
  const needH0 = full ? NEED_FULL_H : NEED_COMPACT_H;
  const k = full ? Math.max(1, Math.min(1.7, h / needH0, w / NEED_W)) : 1;
  const pad = BASE.pad * k;
  const gap = BASE.gap * k;
  const meterW = BASE.meterW * k;
  const laneH = g.laneH * k;
  // COMPACT's one-line column tags ("NO OTHER LOADS") need a little more room.
  const exW = (full ? BASE.exW : BASE.exWCompact) * k;
  const lw = Math.max(120, w - pad * 2 - meterW - BASE.meterGap * k);
  const totalH = pad * 2 + laneH * 2 + gap;
  const y0 = Math.max(0, (h - totalH) / 2);
  const lane = (i: 0 | 1): LaneBox => {
    const x0 = pad;
    const ly = y0 + pad + i * (laneH + gap);
    const busY = ly + g.busY * k;
    const stripX = x0 + exW + 8 * k;
    const strip = { x: stripX, y: ly + g.stripY * k, w: lw - exW - 8 * k, h: g.stripH * k };
    const cols = strip.w >= 6 * 62 * k ? 6 : 3;
    const cellW = (strip.w - (cols - 1) * 3 * k) / cols;
    const cardH = g.cardH * k;
    const cells: Rect[] = [];
    for (let c = 0; c < 6; c++) {
      const row = Math.floor(c / cols);
      const col = c % cols;
      cells.push({ x: strip.x + col * (cellW + 3 * k), y: ly + g.cardsY * k + row * (cardH + g.rowGap * k), w: cellW, h: cardH });
    }
    const exTop = full ? ly + 24 * k : ly + g.cardsY * k;
    const ex: [Rect, Rect] = [
      { x: x0, y: exTop, w: exW, h: cardH },
      { x: x0, y: exTop + cardH + g.rowGap * k, w: exW, h: cardH },
    ];
    const outletX = stripX + 10 * k;
    const meterX = w - pad - meterW;
    const mk = full
      ? { title: 8, total: 23, barY: 34, barH: 6, limit: 50, verdictTop: 57 }
      : { title: 6, total: 18, barY: 26, barH: 5, limit: 37, verdictTop: 43 };
    return {
      rect: { x: x0, y: ly, w: lw, h: laneH },
      breaker: { x: x0, y: ly + 1 * k, w: (full ? 9 : 8) * k, h: (full ? 13 : 12) * k },
      title: { x: x0 + 13 * k, y: ly + (full ? 7 : 6.5) * k },
      titleW: lw - 13 * k,
      busY,
      busX0: x0 + 4.5 * k,
      busX1: x0 + lw - 2 * k,
      ex,
      exDropX: x0 + exW / 2,
      outlet: { x: outletX - 4 * k, y: busY + 1.5 * k, w: 8 * k, h: 6 * k },
      cordLabel: { x: outletX + 8 * k, y: busY + (strip.y - busY) / 2 + 1 * k },
      strip,
      cells,
      meter: { x: meterX, y: ly, w: meterW, h: laneH },
      m: {
        title: ly + mk.title * k,
        total: ly + mk.total * k,
        bar: { x: meterX + 6 * k, y: ly + mk.barY * k, w: meterW - 12 * k, h: mk.barH * k },
        limit: ly + mk.limit * k,
        verdictTop: ly + mk.verdictTop * k,
      },
    };
  };
  const fs = full
    ? { title: 10 * k, card: 9.5 * k, cardAmps: 9.5 * k, part: 9.5 * k, meterTitle: 9.5 * k, total: 13 * k, meterText: 9.5 * k }
    : { title: 9.5, card: 9, cardAmps: 9, part: 9, meterTitle: 9, total: 12, meterText: 9 };
  return { mode: full ? 'full' : 'compact', k, lanes: { A: lane(0), B: lane(1) }, fs, cardH: g.cardH * k, needH: totalH };
}

/* ── the rating tags of one circuit ──────────────────────────────────────── */

/** A tag's box: its words (Oswald Medium, 0.4 pt letter spacing), 3 pt of
 *  padding and a 1 pt ring each side; its one line is 1.25 × the type. */
export const tagW = (text: string, fs: number): number => oswaldWidth(text, fs, 0.4) + 8;
export const tagH = (fs: number): number => fs * 1.25 + 2;
/** The least clear space between the cord's tag and the strip's tag beside it. */
export const TAG_GAP_X = 4;
/** The least clear space between the breaker's tag and the cord's tag under it. */
export const TAG_GAP_Y = 1;

export type LaneTags = {
  circuit: Rect;
  breaker: Rect;
  cord: Rect;
  /** The part of the strip the strip's tag is centered in: right of the cord's tag. */
  stripArea: Rect;
  strip: Rect;
  /** The words the strip's tag prints: its full name, or its short one where
   *  the full name does not fit beside the cord's tag. */
  stripText: string;
};

/**
 * Where the four tags of a circuit sit (pure; the scene places them from
 * this). Pass-1 redo 2026-12-14 (G-ART2-004): the strip's tag was centered
 * on the whole strip, so its dark plate covered the bottom 3 to 4 pt of the
 * cord's tag, across the cord's rating; and on the short layout the cord's
 * tag ran 0.4 pt into the breaker's tag above it.
 *   · The strip's tag is centered in the part of the strip RIGHT of the
 *     cord's tag (TAG_GAP_X clear). Where its full name does not fit there
 *     it prints its short name.
 *   · The cord's tag starts at least TAG_GAP_Y under the breaker's tag.
 */
export function laneTags(L: DistLayout, box: LaneBox, text: { circuit: string; breaker: string; cord: string; strip: string; stripShort: string }): LaneTags {
  const fs = L.fs;
  const rowTop = box.title.y - fs.title * 0.7;
  const rowH = Math.max(tagH(fs.title), tagH(fs.part));
  const circuit = { x: box.title.x, y: rowTop + (rowH - tagH(fs.title)) / 2, w: tagW(text.circuit, fs.title), h: tagH(fs.title) };
  const breaker = { x: circuit.x + circuit.w + 5 * L.k, y: rowTop + (rowH - tagH(fs.part)) / 2, w: tagW(text.breaker, fs.part), h: tagH(fs.part) };
  const cord = { x: box.cordLabel.x, y: Math.max(box.cordLabel.y - fs.part * 0.72 - 1, breaker.y + breaker.h + TAG_GAP_Y), w: tagW(text.cord, fs.part), h: tagH(fs.part) };
  const ax = Math.max(box.strip.x, cord.x + cord.w + TAG_GAP_X);
  const stripArea = { x: ax, y: box.strip.y - 1, w: Math.max(0, box.strip.x + box.strip.w - ax), h: box.strip.h };
  const stripText = tagW(text.strip, fs.part) <= stripArea.w ? text.strip : text.stripShort;
  const sw = tagW(stripText, fs.part);
  const strip = { x: stripArea.x + (stripArea.w - sw) / 2, y: stripArea.y + (stripArea.h - tagH(fs.part)) / 2, w: sw, h: tagH(fs.part) };
  return { circuit, breaker, cord, stripArea, strip, stripText };
}

/** The meter bar's fill share and the limit tick's share (0–1). */
export function meterShares(totalA: number, limitA: number, fullA: number): { fill: number; tick: number } {
  const f = (x: number) => Math.max(0, Math.min(1, x / fullA));
  return { fill: f(totalA), tick: f(limitA) };
}

/** Do two rects overlap (more than a hair)? */
export function overlaps(a: Rect, b: Rect, eps = 0.01): boolean {
  return a.x < b.x + b.w - eps && b.x < a.x + a.w - eps && a.y < b.y + b.h - eps && b.y < a.y + a.h - eps;
}
