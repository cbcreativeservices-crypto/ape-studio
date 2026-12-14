/**
 * Safety Inspector scene — the TOUCH AREA of each object badge (code audit
 * S-C-009, 2026-12-14). Pure, zero React; node-loadable.
 *
 * Every badge used to carry a 44 pt square centered on it. On a 375-wide
 * phone the squares of nine object pairs overlapped, and the square drawn
 * later took the taps on a strip of its neighbor's badge, so a tap on one
 * badge could open the other object.
 *
 * Now no two touch areas overlap, and NO BADGE MOVES (the art is untouched):
 *   1. where two 44 pt squares would overlap, each gives way at the line
 *      halfway between the two badges, on the axis they are farther apart
 *      on: a tap between two badges opens the nearer one;
 *   2. an area that gave way grows back on its free side, so it is still
 *      44 pt wide and tall wherever there is room. It never grows into
 *      another area, and never past the drawing's edge.
 * A badge that stands alone keeps exactly the square it had.
 *
 * Screen points throughout (the badge points already × the drawing's scale).
 */
export const BADGE = 26;
export const SPOT = 44;

export type SpotRect = { left: number; top: number; width: number; height: number };
type Pt = { x: number; y: number };
type Edges = { l: number; t: number; r: number; b: number };

const EPS = 1e-6;

export function spotRects(points: readonly Pt[], bounds?: { w: number; h: number }, spot: number = SPOT): SpotRect[] {
  const h = spot / 2;
  const e: Edges[] = points.map((p) => ({ l: p.x - h, t: p.y - h, r: p.x + h, b: p.y + h }));

  // 1. overlapping squares give way at the midline, on the axis of greater separation
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const dx = points[j].x - points[i].x;
      const dy = points[j].y - points[i].y;
      if (Math.abs(dx) >= spot || Math.abs(dy) >= spot) continue;
      if (Math.abs(dx) >= Math.abs(dy)) {
        const mid = (points[i].x + points[j].x) / 2;
        const [lo, hi] = dx >= 0 ? [e[i], e[j]] : [e[j], e[i]];
        lo.r = Math.min(lo.r, mid);
        hi.l = Math.max(hi.l, mid);
      } else {
        const mid = (points[i].y + points[j].y) / 2;
        const [lo, hi] = dy >= 0 ? [e[i], e[j]] : [e[j], e[i]];
        lo.b = Math.min(lo.b, mid);
        hi.t = Math.max(hi.t, mid);
      }
    }
  }

  // 2. grow back on the free side, up to the full size, never into another area
  const rowsMeet = (a: Edges, b: Edges) => a.t < b.b - EPS && b.t < a.b - EPS;
  const colsMeet = (a: Edges, b: Edges) => a.l < b.r - EPS && b.l < a.r - EPS;
  for (let i = 0; i < e.length; i++) {
    const a = e[i];
    let need = spot - (a.r - a.l);
    if (need > EPS) {
      let roomL = bounds ? Math.max(0, a.l) : need;
      let roomR = bounds ? Math.max(0, bounds.w - a.r) : need;
      for (let j = 0; j < e.length; j++) {
        if (j === i || !rowsMeet(a, e[j])) continue;
        if (e[j].r <= a.l + EPS) roomL = Math.min(roomL, a.l - e[j].r);
        if (e[j].l >= a.r - EPS) roomR = Math.min(roomR, e[j].l - a.r);
      }
      const gl = Math.max(0, Math.min(need, roomL));
      a.l -= gl;
      need -= gl;
      a.r += Math.max(0, Math.min(need, roomR));
    }
    need = spot - (a.b - a.t);
    if (need > EPS) {
      let roomT = bounds ? Math.max(0, a.t) : need;
      let roomB = bounds ? Math.max(0, bounds.h - a.b) : need;
      for (let j = 0; j < e.length; j++) {
        if (j === i || !colsMeet(a, e[j])) continue;
        if (e[j].b <= a.t + EPS) roomT = Math.min(roomT, a.t - e[j].b);
        if (e[j].t >= a.b - EPS) roomB = Math.min(roomB, e[j].t - a.b);
      }
      const gt = Math.max(0, Math.min(need, roomT));
      a.t -= gt;
      need -= gt;
      a.b += Math.max(0, Math.min(need, roomB));
    }
  }

  return e.map((a) => ({ left: a.l, top: a.t, width: a.r - a.l, height: a.b - a.t }));
}

/** Do two touch areas share any area? (Touching edges do not count.) */
export function spotsOverlap(a: SpotRect, b: SpotRect): boolean {
  return a.left < b.left + b.width - EPS && b.left < a.left + a.width - EPS && a.top < b.top + b.height - EPS && b.top < a.top + a.height - EPS;
}
