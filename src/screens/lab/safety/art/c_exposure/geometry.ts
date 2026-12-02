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
