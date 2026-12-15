/**
 * Grounding & Electrical lab, page group B (Lessons 7, 8, 10) — the shared
 * pure layout helpers of its drawings. Pure, zero React / React Native: the
 * node tests import it directly.
 *
 * Every group-B drawing is laid out in design units (DU) in its own box and
 * fitted to the glass with ONE uniform scale (fitBox), and keeps its KEY
 * strip under it, laid out by the pilot's own keyLayout (art/circuit), so the
 * key looks and behaves the same on every page (two columns on a phone,
 * three where the strip is wide, scrolling inside the display on a short
 * glass — every line still there).
 */
import { stageSplit, type KeyLayout } from '../keyStripA/geometry.ts';
import { keyLineW } from './textWidth.ts';

export type Pt = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number };
export type Fit = { s: number; ox: number; oy: number };

/** `box` into `area` with `pad` px each side, one uniform scale, centered. */
export function fitBox(box: { w: number; h: number }, area: Rect, pad: number): Fit {
  const w = Math.max(1, area.w - pad * 2);
  const h = Math.max(1, area.h - pad * 2);
  const s = Math.max(0.05, Math.min(w / box.w, h / box.h));
  return { s, ox: area.x + (area.w - box.w * s) / 2, oy: area.y + (area.h - box.h * s) / 2 };
}
export const toScreen = (f: Fit, p: Pt): Pt => ({ x: f.ox + p.x * f.s, y: f.oy + p.y * f.s });

export type StageSplit = {
  /** The drawing's area (above the key). */
  scene: Rect;
  /** The key strip: its full height, and how much of it shows. */
  key: { y: number; need: number; shown: number };
  layout: KeyLayout;
};

/** The glass split into the drawing and its KEY (the pilot's rule: the
 *  drawing keeps at least 55 % of the glass; the key scrolls if it must).
 *  With the key's `labels`, a line too long for its column wraps onto a
 *  second line instead of being cut off (the group A key strip's layout).
 *  SHARED: the Electronics Workbench's BenchStage calls this too, so it keeps
 *  the measure it always had (a shared layout rule changes for another lab
 *  only with that lab's own per-scene check; independent check 2026-12-15). */
export function splitStage(w: number, h: number, ts: number, keyItems: number, labels?: readonly string[], minScene = 0): StageSplit {
  return stageSplit(w, h, ts, keyItems, labels, minScene);
}

/** The Grounding lab's own split: a KEY line's width is the font's own
 *  (keyLineW; owner answer A7, 2026-12-15), so fewer rows wrap to two lines. */
export function splitStageFont(w: number, h: number, ts: number, keyItems: number, labels?: readonly string[], minScene = 0): StageSplit {
  return stageSplit(w, h, ts, keyItems, labels, minScene, keyLineW);
}

/** An SVG polyline through `pts`. */
export function polylineD(pts: readonly Pt[]): string {
  return pts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');
}

/** Total length of a polyline and the arc length at each vertex. */
export function measurePath(pts: readonly Pt[]): { cum: number[]; length: number } {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  return { cum, length: cum[cum.length - 1] ?? 0 };
}

/** Points at even spacing along a polyline (for static arrows): the point and
 *  its heading (radians) at each of `n` positions, offset half a gap. */
export function evenAlong(pts: readonly Pt[], n: number): { x: number; y: number; a: number }[] {
  const { cum, length } = measurePath(pts);
  const out: { x: number; y: number; a: number }[] = [];
  if (pts.length < 2 || n < 1) return out;
  for (let k = 0; k < n; k++) {
    const d = ((k + 0.5) / n) * length;
    let i = 1;
    while (i < pts.length - 1 && cum[i] < d) i++;
    const seg = cum[i] - cum[i - 1] || 1;
    const t = Math.min(1, Math.max(0, (d - cum[i - 1]) / seg));
    const p0 = pts[i - 1];
    const p1 = pts[i];
    out.push({ x: p0.x + (p1.x - p0.x) * t, y: p0.y + (p1.y - p0.y) * t, a: Math.atan2(p1.y - p0.y, p1.x - p0.x) });
  }
  return out;
}
