/**
 * Page group A drawings (Lessons 3, 4, 6) — the KEY strip's layout, the same
 * rules as the Lesson 1 pilot (art/circuit/geometry.ts keyLayout /
 * stageLayout) with the item count as a parameter. Pure, zero React: the node
 * tests import it.
 *
 * The key is always part of the drawing (owner rule 2026-11-12): it sits
 * under the picture inside the pinned display and in FULL SCREEN, and on a
 * short glass it scrolls INSIDE the display with every line still there.
 */

export type Rect = { x: number; y: number; w: number; h: number };

/** Key text size (pt) on the glass; × the full-screen text scale. Never
 *  under 9 pt. */
export const KEY_FS = 10;
export const KEY_ROW = 15;
export const KEY_HEAD = 17;
export const KEY_SWATCH = { w: 24, h: 12 } as const;

export type KeyCell = { i: number; x: number; y: number; w: number; swatch: Rect; textX: number; lines: 1 | 2 | 3 };
export type KeyLayout = { cols: number; height: number; cells: KeyCell[]; fs: number };

/** A key line's printed width (pt), estimated on the safe side (Barlow
 *  Medium runs ≈ 0.41–0.46 em a character; 0.5 em leaves room). */
export const keyTextW = (text: string, fs: number): number => text.length * fs * 0.5;
/** How wide a key line prints at `fs` pt. The default is the first estimate
 *  above; the Grounding drawings pass the font's own widths (owner answer A7,
 *  2026-12-15: art/sharedB/textWidth.ts keyLineW). Every other caller (the
 *  Safety drawings) keeps the estimate and lays out exactly as before. */
export type KeyMeasure = (text: string, fs: number) => number;

/** The key's cells, in the lesson's order, down each column. Two columns on
 *  a phone glass; three where the strip is wide (a tablet, FULL SCREEN). A
 *  line too long for its column wraps onto a second line (never cut off):
 *  that row of the key is drawn two lines tall (browser check 2026-11-29).
 *  `maxLines` 3 is opt-in, per lab: the Safety drawings (Lessons 2 and 7) have
 *  key lines two lines cannot hold on a phone ("…model, no…", 2026-12-25). */
export function keyLayout(w: number, ts: number, items: number, labels?: readonly string[], measure: KeyMeasure = keyTextW, maxLines: 2 | 3 = 2): KeyLayout {
  const fs = KEY_FS * ts;
  const row = KEY_ROW * ts;
  const head = KEY_HEAD * ts;
  const cols = w >= 600 * ts ? 3 : 2;
  const rows = Math.ceil(items / cols);
  const colW = (w - 12 * ts) / cols;
  const textW = colW - (2 + KEY_SWATCH.w + 6 + 2) * ts;
  const linesOf = (i: number): 1 | 2 | 3 => {
    const need = labels && labels[i] != null ? measure(labels[i], fs) : 0;
    return maxLines === 3 && need > 2 * textW ? 3 : need > textW ? 2 : 1;
  };
  const rowLines: number[] = [];
  for (let i = 0; i < items; i++) {
    const r = i % rows;
    rowLines[r] = Math.max(rowLines[r] ?? 1, linesOf(i));
  }
  const rowY: number[] = [];
  let acc = head;
  for (let r = 0; r < rows; r++) {
    rowY[r] = acc;
    acc += row * (rowLines[r] ?? 1);
  }
  const cells: KeyCell[] = [];
  for (let i = 0; i < items; i++) {
    const c = Math.floor(i / rows);
    const r = i % rows;
    const x = 6 * ts + c * colW;
    const y = rowY[r];
    const rh = row * (rowLines[r] ?? 1);
    const sw = { x: x + 2 * ts, y: y + (rh - KEY_SWATCH.h * ts) / 2, w: KEY_SWATCH.w * ts, h: KEY_SWATCH.h * ts };
    cells.push({ i, x, y, w: colW, swatch: sw, textX: sw.x + sw.w + 6 * ts, lines: linesOf(i) });
  }
  return { cols, height: acc + 5 * ts, cells, fs };
}

export type StageSplit = {
  /** The drawing's area (above the key). */
  scene: Rect;
  /** The key strip: its full height, and how much of it shows. */
  key: { y: number; need: number; shown: number };
  layout: KeyLayout;
};

/** The drawing keeps at least 55 % of the glass — and at least `minScene`
 *  (what the drawing itself needs) when the glass has room for it; the key
 *  scrolls if it must, never covering the drawing. */
export function stageSplit(w: number, h: number, ts: number, items: number, labels?: readonly string[], minScene = 0, measure: KeyMeasure = keyTextW, maxLines: 2 | 3 = 2): StageSplit {
  const layout = keyLayout(w, ts, items, labels, measure, maxLines);
  const cap = Math.max(40, h * 0.45);
  const room = minScene > 0 ? Math.max(40, h - minScene) : cap;
  // Wrapped lines make the key longer, not the drawing smaller: unless the
  // whole key fits in 40 % of the glass (FULL SCREEN, a tablet), it shows
  // what its one-line layout would and scrolls the rest.
  const showOf = (need: number): number => {
    const all = Math.min(need, cap, room);
    return all <= h * 0.4 ? all : Math.min(keyLayout(w, ts, items).height, cap, room);
  };
  let shown = showOf(layout.height);
  // A truer measure makes the key SHORTER (fewer doubled rows); it never
  // makes a drawing smaller. Where the shorter key would now fit in 40 % of
  // the glass and so be shown whole, it keeps the height it had with the
  // first estimate and scrolls the rest (owner answer A7, 2026-12-15: the
  // per-scene table in the fix report has every drawing before and after).
  if (measure !== keyTextW) shown = Math.min(shown, showOf(keyLayout(w, ts, items, labels).height));
  return { scene: { x: 0, y: 0, w, h: h - shown }, key: { y: h - shown, need: layout.height, shown }, layout };
}
