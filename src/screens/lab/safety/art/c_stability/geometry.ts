/**
 * Lesson 7 — the stability drawing's layout, in points. PURE, zero React:
 * the node tests import it (inside the glass, nothing overlapping, ≥ 9 pt).
 *
 *   ┌ model banner ────────────────────────────────────────────┐
 *   │ [placement plate]                       [condition/HOLD] │
 *   │                 the side view, one uniform scale (m)      │
 *   │ ════════════════ floor ═══════════════════════════════════│
 *   │     b = 0.4 m ├──────┤      (dimension rows: left labels, │
 *   │     x = 0.25 m ├───┤         right-going arrows from 0)   │
 *   │  −0.8   −0.4    0    0.4   0.8 m   (axis)                 │
 *   └───────────────────────────────────────────────────────────┘
 * One scale for both axes (a true-shape side view), so the "would tip"
 * ghost leans at its real angle.
 */

export type Rect = { x: number; y: number; w: number; h: number };

/** The world the drawing shows (meters). */
export const WORLD = { xMin: -1.05, xMax: 1.05, yTop: 1.42 } as const;

export type StabLayout = {
  ts: number;
  fs: { banner: number; plate: number; dim: number; axis: number };
  banner: Rect;
  plateL: Rect;
  plateR: Rect;
  /** Points per meter, and the floor's center in points. */
  s: number;
  ox: number;
  floorY: number;
  rows: { dimB: number; dimX: number; axis: number };
  rowH: number;
};

export const MODEL_BANNER = 'Idealized and conceptual, not an equipment calculator';

export function stabLayout(w: number, h: number, ts: number): StabLayout {
  const pad = 6 * ts;
  const fs = { banner: 9.5 * ts, plate: 10 * ts, dim: 9.5 * ts, axis: 9 * ts };
  const banner = { x: pad, y: 3 * ts, w: w - 2 * pad, h: fs.banner * 1.3 + 3 * ts };
  const plateH = fs.plate * 1.35 + 4 * ts;
  const plateY = banner.y + banner.h + 4 * ts;
  const plateW = (w - 2 * pad - 6 * ts) / 2;
  const plateL = { x: pad, y: plateY, w: plateW, h: plateH };
  const plateR = { x: w - pad - plateW, y: plateY, w: plateW, h: plateH };
  const rowH = 12.5 * ts;
  const bottom = 3 * rowH + 4 * ts;
  const top = plateY + plateH + 4 * ts;
  const sH = Math.max(10, h - top - bottom) / WORLD.yTop;
  const sW = (w - 2 * pad) / (WORLD.xMax - WORLD.xMin);
  const s = Math.max(20, Math.min(sH, sW));
  const floorY = h - bottom;
  return {
    ts,
    fs,
    banner,
    plateL,
    plateR,
    s,
    ox: w / 2,
    floorY,
    rows: { dimB: floorY + 3 * ts, dimX: floorY + 3 * ts + rowH, axis: floorY + 3 * ts + 2 * rowH },
    rowH,
  };
}

/** World (m) → points. */
export const px = (L: StabLayout, xm: number): number => L.ox + xm * L.s;
export const py = (L: StabLayout, ym: number): number => L.floorY - ym * L.s;
/** A world rect (y up) → a points rect (y down). */
export const pr = (L: StabLayout, r: { x: number; y: number; w: number; h: number }): Rect => ({ x: px(L, r.x), y: py(L, r.y + r.h), w: r.w * L.s, h: r.h * L.s });

/** The axis ticks (m): labels every 0.4 m, minor ticks every 0.2 m. */
export const AXIS_LABELS = [-0.8, -0.4, 0, 0.4, 0.8] as const;
export const AXIS_TICKS = [-1, -0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 1] as const;

/** The least glass height the drawing needs to read. */
export const NEED_H = 170;
