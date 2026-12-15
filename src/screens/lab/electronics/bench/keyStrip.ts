/**
 * Electronics Workbench lab — the KEY strip's layout, in numbers only (pure, so a node test can pin it;
 * KeyStripEW.tsx draws by it).
 *
 * WHY THIS LAB HAS ITS OWN. The Grounding lab's key strip (art/keyStripA) gives a line one or two lines of room
 * and cuts the rest with "…". Its key lines are short names. This lab's key lines say what a mark means, and
 * more than half of them need a third line in a phone's half-width column: measured in the browser on
 * 2026-12-15 at 375 × 812, Lesson 6's "REFERENCE: …" line needed five lines and showed two. A key line is never
 * cut here: it takes the lines it needs, and the strip scrolls inside the display (▼ MORE) as before.
 *
 * The rules:
 *  1. As many columns as the width allows (three where the strip is wide, two on a phone) WHILE every line fits
 *     in two lines; otherwise ONE column, each line as tall as it needs. A phone-wide line of words reads better
 *     than a five-line column.
 *  2. A line's height is counted with the font's own advance widths (BARLOW_ADV, held to the font file by the
 *     test), wrapped word by word as the text engine wraps, in WRAP_SAFE of the column so a line never needs one
 *     more row than was counted.
 *  3. The strip's own measures (text size, row, header, swatch box) are the Grounding strip's, so the two labs'
 *     keys look alike.
 *
 * The drawing's area is NOT decided here: BenchStage keeps the shared split, so the height the key is SHOWN in is
 * unchanged and no panel moved when this layout came in.
 */
import { KEY_FS, KEY_HEAD, KEY_ROW, KEY_SWATCH, type Rect } from '../../grounding/art/keyStripA/geometry.ts';

/** Barlow Medium advance widths in 1/1000 em for U+0020 … U+007E (rounded up). The test reads the font file. */
const FIRST = 0x20;
// prettier-ignore
const BARLOW_ADV: readonly number[] = [
  200, 328, 297, 669, 563, 839, 675, 145, 291, 291, 398, 495, 264, 400, 275, 426, 566, 352, 544, 524, 570, 523, 523, 481, 527, 525, 348, 312, 495, 495, 495, 482,
  823, 630, 624, 607, 618, 598, 565, 613, 645, 260, 579, 616, 570, 715, 673, 622, 593, 582, 613, 588, 574, 641, 601, 878, 604, 585, 551, 393, 426, 393, 458, 498,
  209, 517, 553, 526, 553, 536, 367, 543, 542, 255, 248, 512, 235, 826, 542, 555, 558, 558, 371, 487, 369, 538, 491, 743, 499, 476, 451, 329, 179, 329, 513,
];
/** The other characters the lab's key lines use. */
const BARLOW_EXTRA: Readonly<Record<string, number>> = {
  '−': 495, 'Ω': 639, 'µ': 548, '×': 430, '±': 495, '→': 1000, '°': 379, '·': 219, '’': 163, '‘': 163, '“': 301, '”': 301,
  '–': 460, '÷': 495, '≤': 495, '≥': 495, '≈': 513, 'π': 651, 'Δ': 646, '∞': 747, '≠': 495, '½': 798, 'τ': 402, '√': 763, '²': 332, '…': 815,
};
/** A character in neither table counts as a full em (wider than any Barlow letter). */
const UNKNOWN = 1000;

/** The characters the tables cover (the test measures exactly these against the font file). */
export const BARLOW_TABLE_CHARS: string = Array.from({ length: BARLOW_ADV.length }, (_, i) => String.fromCharCode(FIRST + i)).join('') + Object.keys(BARLOW_EXTRA).join('');

/** The printed width of `text` in Barlow Medium at `fs` pt (no kerning counted, so never under the real line). */
export function barlowWidth(text: string, fs: number): number {
  let units = 0;
  for (const ch of text) units += BARLOW_EXTRA[ch] ?? BARLOW_ADV[(ch.codePointAt(0) ?? 0) - FIRST] ?? UNKNOWN;
  return (units / 1000) * fs;
}

/** The share of a column a line is wrapped in: the rest is slack for a text engine that breaks a little sooner. */
export const WRAP_SAFE = 0.96;

/** How many lines `text` takes in a box `w` wide: word by word, as the text engine breaks it. A word wider than the
 *  box is broken inside (it takes the lines its width needs). */
export function keyLines(text: string, fs: number, w: number): number {
  const room = Math.max(1, w * WRAP_SAFE);
  let lines = 1;
  let cur = 0;
  const space = barlowWidth(' ', fs);
  for (const word of text.split(' ')) {
    const ww = barlowWidth(word, fs);
    if (cur === 0) {
      if (ww > room) {
        const n = Math.ceil(ww / room);
        lines += n - 1;
        cur = ww - (n - 1) * room;
      } else cur = ww;
    } else if (cur + space + ww <= room) cur += space + ww;
    else {
      lines++;
      if (ww > room) {
        const n = Math.ceil(ww / room);
        lines += n - 1;
        cur = ww - (n - 1) * room;
      } else cur = ww;
    }
  }
  return lines;
}

/** One line's text is `KEY_FS × LINE_H` tall. */
export const LINE_H = 1.3;

export type KeyCellEW = { i: number; x: number; y: number; w: number; h: number; swatch: Rect; textX: number; textW: number; lines: number };
export type KeyLayoutEW = { cols: number; height: number; cells: KeyCellEW[]; fs: number };

/** A row `n` lines tall: the Grounding strip's own row for one line and for two, then one text line more each. */
const rowH = (n: number, ts: number): number => (n <= 2 ? KEY_ROW * n : KEY_FS * LINE_H * n + 4) * ts;

function layoutIn(cols: number, w: number, ts: number, labels: readonly string[]): KeyLayoutEW & { maxLines: number } {
  const fs = KEY_FS * ts;
  const items = labels.length;
  const rows = Math.ceil(items / cols);
  const colW = (w - 12 * ts) / cols;
  const textW = Math.max(10, colW - (2 + KEY_SWATCH.w + 6 + 2) * ts);
  const lines = labels.map((t) => keyLines(t, fs, textW));
  const rowLines: number[] = [];
  for (let i = 0; i < items; i++) rowLines[i % rows] = Math.max(rowLines[i % rows] ?? 1, lines[i]);
  const rowY: number[] = [];
  let acc = KEY_HEAD * ts;
  for (let r = 0; r < rows; r++) {
    rowY[r] = acc;
    acc += rowH(rowLines[r] ?? 1, ts);
  }
  const cells: KeyCellEW[] = [];
  for (let i = 0; i < items; i++) {
    const c = Math.floor(i / rows);
    const r = i % rows;
    const x = 6 * ts + c * colW;
    const h = rowH(rowLines[r] ?? 1, ts);
    const swatch = { x: x + 2 * ts, y: rowY[r] + (h - KEY_SWATCH.h * ts) / 2, w: KEY_SWATCH.w * ts, h: KEY_SWATCH.h * ts };
    cells.push({ i, x, y: rowY[r], w: colW, h, swatch, textX: swatch.x + swatch.w + 6 * ts, textW, lines: lines[i] });
  }
  return { cols, height: acc + 5 * ts, cells, fs, maxLines: Math.max(1, ...lines) };
}

/** The key's cells, in the lesson's order, down each column (rule 1 in the header). */
export function keyLayoutEW(w: number, ts: number, labels: readonly string[]): KeyLayoutEW {
  const tries = w >= 600 * ts ? [3, 2] : [2];
  for (const cols of tries) {
    const L = layoutIn(cols, w, ts, labels);
    if (L.maxLines <= 2) return { cols: L.cols, height: L.height, cells: L.cells, fs: L.fs };
  }
  const L = layoutIn(1, w, ts, labels);
  return { cols: 1, height: L.height, cells: L.cells, fs: L.fs };
}
