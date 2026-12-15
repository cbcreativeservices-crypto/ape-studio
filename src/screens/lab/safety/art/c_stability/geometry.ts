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

/**
 * The room one character of a plate's words takes, in ems of the plate's type
 * size. Measured 2026-12-14 at 375 x 812: the plates' condensed capitals with
 * their letter spacing run 0.49 to 0.52 em a character on the long lines; 0.54
 * leaves a margin.
 */
export const PLATE_CHAR_EM = 0.54;

/**
 * The two plates, each as wide as its words need (phone walk 2026-12-14: with
 * two equal halves the right plate read "HOLD · PENDING QUALIFIED CORRE…" at
 * 375 wide, while the guide quoted the whole line). Two equal halves whenever
 * both lines fit, so the plates do not change size while the offset slider
 * moves; a line that needs more than half takes it from the other plate, as
 * far as that plate's own words allow.
 */
export function plateRects(L: StabLayout, left: string, right: string): { plateL: Rect; plateR: Rect } {
  const gap = L.plateR.x - (L.plateL.x + L.plateL.w);
  const total = L.plateL.w + L.plateR.w;
  const half = total / 2;
  const need = (t: string) => t.length * L.fs.plate * PLATE_CHAR_EM + 6 * L.ts;
  const nl = need(left);
  const nr = need(right);
  let wl = half;
  if (nr > half && nl <= total - nr) wl = total - nr;
  else if (nl > half && nr <= total - nl) wl = nl;
  else if (nl > half || nr > half) wl = (total * nl) / (nl + nr);
  return {
    plateL: { x: L.plateL.x, y: L.plateL.y, w: wl, h: L.plateL.h },
    plateR: { x: L.plateL.x + wl + gap, y: L.plateR.y, w: total - wl, h: L.plateR.h },
  };
}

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

/** The audience area in the PUBLIC NEARBY scene: a pale strip on the floor,
 *  0.04 m tall, but never thinner than 5 pt (on short glass 0.04 m is
 *  2.4 pt, too thin to see; art audit S-ART1-020). */
export const audienceStripH = (L: StabLayout): number => Math.max(5 * L.ts, 0.04 * L.s);

/* ── the words PIVOT EDGE (art audit S-ART1-002) ─────────────────────────── */

export const PIVOT_TEXT = 'PIVOT EDGE';
/** The label face's caps advance in em, with a margin (measured about 0.47). */
export const PIVOT_CHAR_EM = 0.5;

export type PivotLabel = {
  side: 'outer' | 'inner';
  left: number;
  top: number;
  width: number;
  height: number;
  align: 'left' | 'right' | 'center';
  /** True on the inner side: the text box is a glass-colored backing just
   *  wider than the words, so the stand's post and the tipped outline behind
   *  it do not show through the letters. */
  backing: boolean;
  /** The span the letters themselves cover. */
  ink: { x0: number; x1: number };
};

/**
 * Where the words PIVOT EDGE sit in the OUTSIDE state. They used to sit on
 * the outer side of the edge mark always; the dashed projection line lands
 * beyond that edge whenever the state is OUTSIDE, so in most states it ran
 * straight down through the words. Now the outer side is used only while
 * the line lands beyond the words; otherwise the words sit on the inner side
 * of the edge mark, ending 6 pt before it, lifted clear of the base plate,
 * on a backing 2 pt wider than the words on each side (the stand's post is
 * behind them there in most states). `b` is the base half-width, `x` the
 * offset and `baseH` the base plate's height (model.ts BODY.baseH), all in
 * meters.
 */
export function pivotLabel(L: StabLayout, b: number, x: number, baseH: number): PivotLabel {
  const dir = x >= 0 ? 1 : -1;
  const edge = px(L, dir * b);
  const line = px(L, x);
  const gap = 6 * L.ts;
  const boxW = 60 * L.ts;
  const textW = PIVOT_TEXT.length * L.fs.axis * PIVOT_CHAR_EM;
  const outer = dir * (line - edge) >= gap + textW + 3 * L.ts;
  /** Which way the words run from the edge mark. */
  const run = outer ? dir : -dir;
  const near = edge + run * gap;
  const far = near + run * textW;
  const ink = { x0: Math.min(near, far), x1: Math.max(near, far) };
  const height = 12 * L.ts;
  if (outer) return { side: 'outer', left: run > 0 ? near : near - boxW, top: L.floorY - 15 * L.ts, width: boxW, height, align: run > 0 ? 'left' : 'right', backing: false, ink };
  const pad = 2 * L.ts;
  return { side: 'inner', left: ink.x0 - pad, top: L.floorY - Math.max(15 * L.ts, baseH * L.s + 13 * L.ts), width: textW + 2 * pad, height, align: 'center', backing: true, ink };
}
