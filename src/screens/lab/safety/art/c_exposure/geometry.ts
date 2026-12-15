/**
 * Lesson 2 — the planner drawing's layout, in points. PURE, zero React: the
 * node tests import it (everything inside the glass, nothing overlapping,
 * text ≥ 9 pt).
 *
 *   ┌ model banner (one or two lines) ─────────────────────────────┐
 *   │ % axis │ col 1 │ col 2 │ … │ TOTAL │   ← a waterfall: each bar spans
 *   │        │       │       │   │       │     the running total before and
 *   │ 100% ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ │     after its segment; TOTAL is
 *   │   0%   │       │       │   │       │     the whole day's sum
 *   │ name / level / time / share rows under each column           │
 *   └──────────────────────────────────────────────────────────────┘
 */

export type Rect = { x: number; y: number; w: number; h: number };
export type Col = { x: number; w: number };

export type ExpLayout = {
  ts: number;
  fs: { banner: number; cell: number; axis: number; total: number; big: number };
  banner: Rect;
  bannerLines: 1 | 2;
  /** The plot area for the bars (the 0 % line is its bottom). */
  chart: Rect;
  /** The % labels' column, left of the chart. */
  axis: Rect;
  cols: Col[];
  total: Col;
  /** Text rows under the chart (top y of each). */
  rows: { name: number; level: number; time: number; share: number };
  rowH: number;
  yMax: number;
};

/** The chart's top value (percent). Bars above it are clipped with a mark
 *  and their number printed in words. */
export const Y_STEPS = [125, 150, 200, 300, 400] as const;
export function niceMax(maxPct: number): number {
  const m = Number.isFinite(maxPct) ? maxPct : 0;
  return Y_STEPS.find((s) => s >= m * 1.04) ?? Y_STEPS[Y_STEPS.length - 1];
}

/** Characters a banner line holds at this size (Barlow Medium ≈ 0.47 em). */
const lineChars = (w: number, fs: number) => Math.floor(w / (fs * 0.47));

export const BANNER_TEXT = 'A recommended occupational exposure model, not a legal compliance meter';

export function expLayout(w: number, h: number, ts: number, n: number, maxPct: number): ExpLayout {
  const pad = 6 * ts;
  const fs = { banner: 9.5 * ts, cell: 9.5 * ts, axis: 9 * ts, total: 11 * ts, big: 10.5 * ts };
  const bannerLines: 1 | 2 = lineChars(w - 2 * pad, fs.banner) >= BANNER_TEXT.length ? 1 : 2;
  const banner = { x: pad, y: 3 * ts, w: w - 2 * pad, h: bannerLines * fs.banner * 1.3 + 3 * ts };
  const rowH = 12.5 * ts;
  const rowsTop = h - 4 * rowH - 3 * ts;
  const axisW = 30 * ts;
  const chartTop = banner.y + banner.h + 9 * ts;
  const chartBottom = rowsTop - 4 * ts;
  const chart = { x: pad + axisW, y: chartTop, w: w - 2 * pad - axisW, h: Math.max(10, chartBottom - chartTop) };
  const axis = { x: pad, y: chartTop, w: axisW - 3 * ts, h: chart.h };
  const slots = Math.max(1, n) + 1.25;
  const gap = 3 * ts;
  const unit = (chart.w - gap * Math.max(1, n)) / slots;
  const cols: Col[] = [];
  for (let i = 0; i < n; i++) cols.push({ x: chart.x + i * (unit + gap), w: unit });
  const totalX = chart.x + Math.max(1, n) * (unit + gap);
  const total = { x: totalX, w: chart.x + chart.w - totalX };
  return {
    ts,
    fs,
    banner,
    bannerLines,
    chart,
    axis,
    cols,
    total,
    rows: { name: rowsTop, level: rowsTop + rowH, time: rowsTop + 2 * rowH, share: rowsTop + 3 * rowH },
    rowH,
    yMax: niceMax(maxPct),
  };
}

/** The y of a percent on the chart (clipped to the plot). */
export function yOf(L: ExpLayout, pct: number): number {
  const v = Math.max(0, Math.min(L.yMax, Number.isFinite(pct) ? pct : 0));
  return L.chart.y + L.chart.h * (1 - v / L.yMax);
}

/** The least glass height the drawing needs to read (banner, a chart, rows). */
export const NEED_H = 150;

/* ── a cell's text, in a form that fits its column (art audit S-ART1-001) ── */

/** The mono face's advance per character, in em (as c_stability's plates). */
export const CELL_CHAR_EM = 0.54;
/** The smallest size a cell's text is drawn at (theme/legibility
 *  MIN_DISPLAY_PT; a number here so this file stays pure). */
export const CELL_FLOOR_PT = 9;
/** How much wider than its column a cell's text box is (scene.tsx Cell). */
export const CELL_EXTRA_W = 2;

/** Does this mono text fit a column `colW` wide at the 9 pt floor? */
export function fitsCell(text: string, colW: number): boolean {
  return text.length * CELL_FLOOR_PT * CELL_CHAR_EM <= colW + CELL_EXTRA_W;
}

/** The first form that fits the column; the last (shortest) one if none does. */
export function fitForm(forms: readonly string[], colW: number): string {
  return forms.find((f) => fitsCell(f, colW)) ?? forms[forms.length - 1];
}

/** A duration with hours AND minutes ("1 h 30 min") was cut to "1 h 30 m…"
 *  in a narrow column. Its forms, longest first: "1 h 30 min", "1 h 30 m",
 *  "1h 30m". A one-unit time ("45 min", "2 h") is short enough everywhere
 *  and keeps its one form. */
export function timeForms(full: string): string[] {
  const m = /^(\d+) h (\d+) min$/.exec(full);
  return m ? [full, `${m[1]} h ${m[2]} m`, `${m[1]}h ${m[2]}m`] : [full];
}

/** A level cell: "< 80 dBA" may close up to "<80 dBA" in a narrow column. */
export function levelForms(full: string): string[] {
  return full.startsWith('< ') ? [full, `<${full.slice(2)}`] : [full];
}

/* ── the unmeasured segment's box and its "?" (art audit S-ART1-014) ─────── */

/** The dashed "not measured" box over a segment that starts at the running
 *  total `beforePct`, and the "?" in it. Near the top of the scale the box
 *  shrinks to the room that is left; the "?" used to keep its full height
 *  from the same top, so it hung below its own box. Now the "?" is centered
 *  on the box, and is taller than it only where the box is too short to
 *  hold the glyph. */
export function unknownBox(L: ExpLayout, beforePct: number): { top: number; h: number; markTop: number; markH: number } {
  const bottom = yOf(L, beforePct);
  const top = Math.max(L.chart.y, bottom - 22 * L.ts);
  const h = bottom - top;
  return { top, h, markTop: top, markH: Math.max(h, 16 * L.ts) };
}
