/**
 * Lesson 1 circuit — WHERE THINGS ARE (charter §2 layer 2). Pure, zero React /
 * React Native: the node tests import it directly.
 *
 * COORDINATES. Design units (DU), origin top-left, y DOWN, in a 340 × 214 DU
 * box (BOX). One scale for every part: MM = 0.8 DU per millimetre (model.ts
 * PARTS sizes), so the battery, switch, ammeter and resistor keep their true
 * proportions to each other; only the wires' lengths are free. The scene fits
 * BOX into its area with ONE uniform scale (fitBox), so every anchor, label
 * spot and moving part is derived from the same numbers at every size and in
 * FULL SCREEN.
 *
 * THE LOOP (closed): + terminal → left rail → top rail → knife switch →
 * ammeter → right rail → bottom rail → resistor → − terminal. Conventional
 * current runs that way (model SOURCES 'conv.current_dir'). Arrows ride the
 * CURRENT_PATH polyline and hide where it passes through a part's body.
 */
import type { TerminalId } from './model.ts';

export const BOX = { w: 340, h: 214 } as const;
/** Design units per millimetre (one scale for every part). */
export const MM = 0.8;

export type Pt = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number };

/* ── the rails the wires run on ──────────────────────────────────────────── */
export const RAIL = { left: 20, top: 56, right: 320, bottom: 106 } as const;

/* ── the parts (true proportions at MM) ──────────────────────────────────── */

/** Battery: 151 × 94 mm front face → 121 × 75 DU. Two blade terminals on top. */
export const BATTERY = { x: 46, y: 132, w: 151 * MM, h: 94 * MM, lid: 9 } as const;
/** Terminal blades (6.3 mm tabs on a plastic boot). */
export const TERM = {
  pos: { x: 62, bootY: 126, tabTop: 119 },
  neg: { x: 151, bootY: 126, tabTop: 119 },
  bootW: 14,
  bootH: 6,
  tabW: 5,
} as const;

/** Knife switch, side view: an insulating base 100 × 13 mm, a hinge post, a
 *  75 mm copper blade (60 DU) that pivots at the hinge, a clip at its far end
 *  and an insulated handle beyond it. OPEN = the blade lifted BLADE_OPEN_DEG
 *  about the pivot (a rigid part rotating about its pivot, charter §5). */
export const SWITCH = {
  base: { x: 90, y: 51, w: 84, h: 10 },
  screwIn: { x: 96, y: 56 },
  screwOut: { x: 168, y: 56 },
  pivot: { x: 104, y: 45 },
  blade: 60,
  handle: 13,
  clipX: 158,
} as const;
export const BLADE_OPEN_DEG = 35;

/** Panel ammeter: 48 × 29 mm bezel → 38.4 × 23.2 DU, on the top rail. */
export const AMMETER = { x: 217, y: RAIL.top - (29 * MM) / 2, w: 48 * MM, h: 29 * MM } as const;
export const AMMETER_LCD = { x: AMMETER.x + 4, y: AMMETER.y + 3.5, w: AMMETER.w - 8, h: 12 } as const;

/** Cement power resistor: 48 × 10 mm body → 38.4 × 8 DU, on the bottom rail,
 *  with a tinned lead at each end. */
export const RESISTOR = { x: 231, y: RAIL.bottom - (10 * MM) / 2, w: 48 * MM, h: 10 * MM } as const;
export const RES_LEAD = { a: 222, b: 278 } as const;

/** The demo jumper: a clip lead from one resistor lead to the other, hanging
 *  below the resistor (cubic, DU). */
export const JUMPER = { a: { x: 226, y: RAIL.bottom }, b: { x: 274, y: RAIL.bottom }, sag: 26 } as const;

/** Where each terminal is (the model's ids → DU points). A connection is
 *  drawn between two of these, so a test can check every wire's ends. */
export const TERMINALS: Readonly<Record<TerminalId, Pt>> = {
  'battery.pos': { x: TERM.pos.x, y: TERM.pos.tabTop },
  'battery.neg': { x: TERM.neg.x, y: TERM.neg.tabTop },
  'switch.hinge': SWITCH.screwIn,
  'switch.clip': SWITCH.screwOut,
  'ammeter.in': { x: AMMETER.x, y: RAIL.top },
  'ammeter.out': { x: AMMETER.x + AMMETER.w, y: RAIL.top },
  'resistor.a': { x: RES_LEAD.a, y: RAIL.bottom },
  'resistor.b': { x: RES_LEAD.b, y: RAIL.bottom },
  'jumper.a': JUMPER.a,
  'jumper.b': JUMPER.b,
};

/* ── the wires (model LOOP ids → polylines, DU) ──────────────────────────── */

export const WIRE_POINTS: Readonly<Record<'w.pos_switch' | 'w.switch_meter' | 'w.meter_res' | 'w.res_neg', readonly Pt[]>> = {
  'w.pos_switch': [TERMINALS['battery.pos'], { x: TERM.pos.x, y: RAIL.bottom }, { x: RAIL.left, y: RAIL.bottom }, { x: RAIL.left, y: RAIL.top }, SWITCH.screwIn],
  'w.switch_meter': [SWITCH.screwOut, TERMINALS['ammeter.in']],
  'w.meter_res': [TERMINALS['ammeter.out'], { x: RAIL.right, y: RAIL.top }, { x: RAIL.right, y: RAIL.bottom }, TERMINALS['resistor.b']],
  'w.res_neg': [TERMINALS['resistor.a'], { x: TERM.neg.x, y: RAIL.bottom }, TERMINALS['battery.neg']],
};

/** An SVG path through `pts` with rounded corners of radius `r` (DU). */
export function roundedPolyline(pts: readonly Pt[], r: number): string {
  if (pts.length === 0) return '';
  let d = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const p0 = pts[i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const l1 = Math.hypot(p1.x - p0.x, p1.y - p0.y);
    const l2 = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const k = Math.min(r, l1 / 2, l2 / 2);
    const a = { x: p1.x - ((p1.x - p0.x) / (l1 || 1)) * k, y: p1.y - ((p1.y - p0.y) / (l1 || 1)) * k };
    const b = { x: p1.x + ((p2.x - p1.x) / (l2 || 1)) * k, y: p1.y + ((p2.y - p1.y) / (l2 || 1)) * k };
    d += ` L${a.x} ${a.y} Q${p1.x} ${p1.y} ${b.x} ${b.y}`;
  }
  const last = pts[pts.length - 1];
  return `${d} L${last.x} ${last.y}`;
}

/** The jumper lead's cubic as an SVG path. */
export function jumperPathD(): string {
  const { a, b, sag } = JUMPER;
  return `M${a.x} ${a.y} C${a.x + 2} ${a.y + sag}, ${b.x - 2} ${b.y + sag}, ${b.x} ${b.y}`;
}
/** Points along the jumper's cubic (for the arrows' path). */
export function jumperPoints(n: number): Pt[] {
  const { a, b, sag } = JUMPER;
  const c1 = { x: a.x + 2, y: a.y + sag };
  const c2 = { x: b.x - 2, y: b.y + sag };
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push({
      x: u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x,
      y: u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y,
    });
  }
  return out;
}

/* ── the path the current arrows ride ────────────────────────────────────── */

export type FlowPath = {
  pts: Pt[];
  /** Arc length at each point. */
  cum: number[];
  length: number;
  /** Arc-length spans where the path is inside a part's body (no arrow). */
  hide: [number, number][];
};

function measure(pts: Pt[]): { cum: number[]; length: number } {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  return { cum, length: cum[cum.length - 1] };
}

/** Arc length at which the path first reaches `p` (a vertex of the path). */
function at(pts: Pt[], cum: number[], p: Pt): number {
  const i = pts.findIndex((q) => Math.abs(q.x - p.x) < 1e-6 && Math.abs(q.y - p.y) < 1e-6);
  return i < 0 ? NaN : cum[i];
}

/** + → … → − in the conventional-current direction. With `short`, the path
 *  leaves the bottom rail at the resistor's right lead, runs the jumper and
 *  rejoins at its left lead: the resistor is bypassed. */
export function flowPath(short: boolean): FlowPath {
  const head: Pt[] = [
    ...WIRE_POINTS['w.pos_switch'],
    ...WIRE_POINTS['w.switch_meter'],
    ...WIRE_POINTS['w.meter_res'].slice(0, -1),
  ];
  const tail: Pt[] = [{ x: TERM.neg.x, y: RAIL.bottom }, TERMINALS['battery.neg']];
  const mid: Pt[] = short
    ? [TERMINALS['resistor.b'], ...jumperPoints(12).reverse(), TERMINALS['resistor.a']]
    : [TERMINALS['resistor.b'], TERMINALS['resistor.a']];
  const pts = [...head, ...mid, ...tail];
  const { cum, length } = measure(pts);
  const hide: [number, number][] = [
    [at(pts, cum, SWITCH.screwIn) - 3, at(pts, cum, SWITCH.screwOut) + 3],
    [at(pts, cum, TERMINALS['ammeter.in']) - 3, at(pts, cum, TERMINALS['ammeter.out']) + 3],
    [0, 7],
    [length - 7, length],
  ];
  if (!short) hide.push([at(pts, cum, TERMINALS['resistor.b']) - 1, at(pts, cum, TERMINALS['resistor.a']) + 1]);
  return { pts, cum, length, hide };
}

/** The point and heading (radians) at arc length `d` along `pts`. A worklet:
 *  the arrows call it on the UI thread every frame (no default parameters,
 *  D76). */
export function pointAlong(pts: readonly Pt[], cum: readonly number[], d: number): { x: number; y: number; a: number } {
  'worklet';
  const n = pts.length;
  if (n === 0) return { x: 0, y: 0, a: 0 };
  if (d <= 0) return { x: pts[0].x, y: pts[0].y, a: Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) };
  for (let i = 1; i < n; i++) {
    if (d <= cum[i] || i === n - 1) {
      const seg = cum[i] - cum[i - 1] || 1;
      const t = Math.min(1, Math.max(0, (d - cum[i - 1]) / seg));
      const p0 = pts[i - 1];
      const p1 = pts[i];
      return { x: p0.x + (p1.x - p0.x) * t, y: p0.y + (p1.y - p0.y) * t, a: Math.atan2(p1.y - p0.y, p1.x - p0.x) };
    }
  }
  return { x: pts[n - 1].x, y: pts[n - 1].y, a: 0 };
}

/** True when arc length `d` is inside a hidden span. A worklet. */
export function hiddenAt(hide: readonly (readonly [number, number])[], d: number): boolean {
  'worklet';
  for (let i = 0; i < hide.length; i++) if (d >= hide[i][0] && d <= hide[i][1]) return true;
  return false;
}

/** How many arrows ride a path, spaced about `gap` DU apart so the loop
 *  tiles exactly (arrow i at phase 1 sits where arrow i+1 sat at phase 0:
 *  the motion never jumps). */
export function arrowCount(length: number, gap: number): number {
  return Math.max(1, Math.round(length / gap));
}

/* ── where the drawing's own words sit (DU anchors; labels are derived) ─── */

export const LABEL_AT = {
  batteryFace: { x: BATTERY.x + BATTERY.w / 2, y: BATTERY.y + BATTERY.lid + 18 },
  batteryNote: { x: BATTERY.x + BATTERY.w / 2, y: BATTERY.y + BATTERY.lid + 40 },
  pos: { x: TERM.pos.x - 12, y: TERM.pos.tabTop + 2 },
  neg: { x: TERM.neg.x + 12, y: TERM.neg.tabTop + 2 },
  switchState: { x: (SWITCH.base.x + SWITCH.base.x + SWITCH.base.w) / 2, y: SWITCH.base.y + SWITCH.base.h + 10 },
  meterI: { x: AMMETER.x + AMMETER.w / 2, y: AMMETER.y - 9 },
  meterLcd: { x: AMMETER_LCD.x + AMMETER_LCD.w / 2, y: AMMETER_LCD.y + AMMETER_LCD.h / 2 },
  resR: { x: RESISTOR.x + RESISTOR.w / 2, y: RESISTOR.y - 10 },
  resP: { x: RESISTOR.x + RESISTOR.w / 2, y: RESISTOR.y + RESISTOR.h + 30 },
} as const;

/* ── fitting the box into the screen ─────────────────────────────────────── */

export type Fit = { s: number; ox: number; oy: number };

/** BOX into `area` with `pad` px each side, one uniform scale, centered. */
export function fitBox(area: Rect, pad: number): Fit {
  const w = Math.max(1, area.w - pad * 2);
  const h = Math.max(1, area.h - pad * 2);
  const s = Math.max(0.05, Math.min(w / BOX.w, h / BOX.h));
  return { s, ox: area.x + (area.w - BOX.w * s) / 2, oy: area.y + (area.h - BOX.h * s) / 2 };
}
export const toScreen = (f: Fit, p: Pt): Pt => ({ x: f.ox + p.x * f.s, y: f.oy + p.y * f.s });

/* ── the stage: drawing area over the KEY strip ──────────────────────────── */

/** Key text size (pt) on the glass; × the full-screen text scale. Never
 *  under 9 pt (fitValue keeps the floor). */
export const KEY_FS = 10;
export const KEY_ROW = 15;
export const KEY_HEAD = 17;
export const KEY_SWATCH = { w: 24, h: 12 } as const;
export const KEY_ITEMS = 12;

export type KeyCell = { i: number; x: number; y: number; w: number; swatch: Rect; textX: number; lines: 1 | 2 };
export type KeyLayout = { cols: number; height: number; cells: KeyCell[]; fs: number };

/** Under this strip width (pt, × the text scale) a KEY line that cannot fit
 *  its cell even at the 9 pt floor takes a second row (a 320 pt wide phone:
 *  the strip is 298 pt). From 330 up every line of this key fits one row. */
export const KEY_WRAP_UNDER = 330;
/** A key line's printed width (pt) once it has shrunk to the 9 pt floor, on
 *  the safe side: this key's lines run 0.41 to 0.474 em a character. */
export const keyTextAtFloor = (text: string): number => text.length * 9 * 0.48;

/** The key's cells, in the lesson's order, down each column. Two columns on
 *  a phone glass; three where the strip is wide (a tablet, FULL SCREEN).
 *  With the key's `labels`, on a strip under KEY_WRAP_UNDER wide a line too
 *  long for its cell wraps onto a second line instead of being cut off, and
 *  that row of the key is drawn two lines tall (as the group A key strip
 *  does; pass-1 redo, G-ART1-015). Without `labels`, or on a wider strip,
 *  the layout is exactly what it was. */
export function keyLayout(w: number, ts: number, items: number, labels?: readonly string[]): KeyLayout {
  const fs = KEY_FS * ts;
  const row = KEY_ROW * ts;
  const head = KEY_HEAD * ts;
  const cols = w >= 600 * ts ? 3 : 2;
  const rows = Math.ceil(items / cols);
  const colW = (w - 12 * ts) / cols;
  // The room the scene gives a line: the cell less its swatch and margins.
  const textW = colW - (2 + KEY_SWATCH.w + 6 + 2) * ts;
  const narrow = w < KEY_WRAP_UNDER * ts;
  const linesOf = (i: number): 1 | 2 => (narrow && labels && labels[i] != null && keyTextAtFloor(labels[i]) > textW ? 2 : 1);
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

export type StageLayout = {
  /** The drawing's area (above the key). */
  scene: Rect;
  /** The key strip: its full height, and how much of it shows (it scrolls
   *  inside the display on a short glass, every line still there). */
  key: { y: number; need: number; shown: number };
  layout: KeyLayout;
};

/** The least height the drawing keeps (px) while the glass has it: what a 360 x 800 phone already gave it, so no
 *  tall phone changes. On a short phone the KEY shows less and scrolls more (owner answer R15, 2026-12-20). */
export const MIN_SCENE_H = 183;
/** … and on a short display (a phone under 760 pt tall) as much as leaves the KEY its heading and first lines. */
export const minSceneH = (h: number): number => (h < 260 ? 205 : MIN_SCENE_H);

export function stageLayout(w: number, h: number, ts: number, labels?: readonly string[]): StageLayout {
  const layout = keyLayout(w, ts, KEY_ITEMS, labels);
  // The drawing keeps at least 55 % of the glass; the key scrolls if it must.
  // Wrapped lines make the key longer, never the drawing smaller: the key
  // shows what its one-line layout would and scrolls the rest.
  const shown = Math.min(keyLayout(w, ts, KEY_ITEMS).height, Math.max(40, h * 0.45), Math.max(40, h - minSceneH(h)));
  return { scene: { x: 0, y: 0, w, h: h - shown }, key: { y: h - shown, need: layout.height, shown }, layout };
}

/** The ammeter LCD's digits at drawing scale `s`: their size (pt) and whether
 *  they are drawn. The size follows the LCD window (78 % of its height, at
 *  most 13 pt × the text scale) and is never under 9 pt, the display-text
 *  floor. The digits are left out only where the window itself is too short
 *  for a 9 pt digit (under 10.5 pt tall: a short phone glass, still open as
 *  G-ART1-016). Before, a 360 pt wide phone (window 11.5 pt, digits 8.97 pt)
 *  showed a blank meter (pass-1 redo, G-ART1-003). */
export function lcdText(s: number, ts: number): { fs: number; shown: boolean } {
  const win = AMMETER_LCD.h * s;
  return { fs: Math.max(9, Math.min(win * 0.78, 13 * ts)), shown: win >= 10.5 };
}

/* ── the AC / DC picture ─────────────────────────────────────────────────── */

export type TraceLayout = {
  dc: Rect;
  ac: Rect;
  /** x of each time tick (ms) and the baseline the tick labels sit under. */
  ticks: { ms: number; x: number }[];
  axisY: number;
  noteY: number;
  gutter: number;
  titleH: number;
};

/** Two stacked scope panels on one time base (50 ms, ticks every 10 ms). */
export function traceLayout(area: Rect, ts: number, windowMs: number, tickMs: number): TraceLayout {
  const gutter = 18 * ts;
  const titleH = 16 * ts;
  const axisH = 15 * ts;
  const noteH = 15 * ts;
  const gap = 6 * ts;
  const x = area.x + gutter;
  const w = Math.max(40, area.w - gutter - 8 * ts);
  const panelsH = Math.max(40, area.h - axisH - noteH - gap - 6 * ts - titleH * 2);
  const ph = panelsH / 2;
  const dc = { x, y: area.y + 4 * ts + titleH, w, h: ph };
  const ac = { x, y: dc.y + ph + gap + titleH, w, h: ph };
  const ticks: { ms: number; x: number }[] = [];
  for (let ms = 0; ms <= windowMs + 1e-9; ms += tickMs) ticks.push({ ms, x: x + (ms / windowMs) * w });
  return { dc, ac, ticks, axisY: ac.y + ac.h + 2 * ts, noteY: ac.y + ac.h + axisH, gutter, titleH };
}

/** The DC trace's height in its panel: `volts` of 12 V full scale above the
 *  zero line (one polarity: it never goes below zero). */
export function dcLevelY(panel: Rect, volts: number, fullScale: number): number {
  const mid = panel.y + panel.h / 2;
  const v = Math.max(0, Math.min(fullScale, volts));
  return mid - (v / fullScale) * (panel.h / 2) * 0.9;
}

/** A REAL sine on the stated time base: v(t) = sin(2π f t), t over the
 *  window, peak at 90 % of the half-panel. Returns an SVG path. */
export function acTracePathD(panel: Rect, hz: number, windowMs: number, samples: number): string {
  const mid = panel.y + panel.h / 2;
  const amp = (panel.h / 2) * 0.9;
  let d = '';
  for (let i = 0; i <= samples; i++) {
    const tMs = (i / samples) * windowMs;
    const v = Math.sin(2 * Math.PI * hz * (tMs / 1000));
    const x = panel.x + (tMs / windowMs) * panel.w;
    const y = mid - v * amp;
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)} `;
  }
  return d.trim();
}

/** Zero crossings of the AC example in the window (ms): every half cycle. */
export function acZeroCrossingsMs(hz: number, windowMs: number): number[] {
  const half = 1000 / hz / 2;
  const out: number[] = [];
  for (let t = 0; t <= windowMs + 1e-9; t += half) out.push(Number(t.toFixed(6)));
  return out;
}
