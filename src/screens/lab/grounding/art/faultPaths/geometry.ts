/**
 * Lesson 4 fault paths — WHERE THINGS ARE (charter §2 layer 2). Pure, zero
 * React / React Native: the node tests import it directly.
 *
 * Design units (DU), origin top-left, y DOWN, in a 340 × 214 box (BOX). The
 * scene fits BOX into its area with ONE uniform scale (fitBox), so every
 * anchor, label spot and arrow path comes from the same numbers at every size
 * and in FULL SCREEN. A conceptual picture: the parts are symbols, not to
 * scale (there is no real object whose proportions it claims).
 *
 *   POWER (y 0–148): the SOURCE box (a generator symbol, its L / N / PE
 *     terminals, and the abstract N–PE BOND box — inside the source only),
 *     a BREAKER / FUSE on L, the three conductors, and the DEVICE (a Class I
 *     metal chassis with the LOAD inside, PE bonded to the chassis; or a
 *     Class II insulated enclosure with no PE run to it).
 *   SIGNAL PANEL (y 154–212): separate — a signal cable's braid SHIELD around
 *     its two signal wires, entering a device CHASSIS that holds its circuit
 *     with a SIGNAL REF mark. No connection between them is drawn: inside,
 *     they are the maker's design (lesson04 points).
 */

export const BOX = { w: 340, h: 214 } as const;

export type Pt = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number };

/* ── the source ──────────────────────────────────────────────────────────── */
export const SOURCE = { x: 6, y: 16, w: 74, h: 120 } as const;
/** The three source terminals on its right edge (DU). */
export const ROW: Readonly<Record<'L' | 'N' | 'PE', number>> = { L: 34, N: 74, PE: 120 };
export const SRC_TERM: Readonly<Record<'L' | 'N' | 'PE', Pt>> = {
  L: { x: SOURCE.x + SOURCE.w, y: ROW.L },
  N: { x: SOURCE.x + SOURCE.w, y: ROW.N },
  PE: { x: SOURCE.x + SOURCE.w, y: ROW.PE },
};
/** The generator symbol (a circle with ~) between L and N. */
export const WINDING = { cx: 34, cy: 54, r: 11 } as const;
/** The neutral-to-earth bond: an ABSTRACT box inside the source, joining N
 *  (above it) and PE (below it). Never drawn anywhere else. */
export const BOND = { x: 13, y: 86, w: 62, h: 20 } as const;
export const BOND_X = 58;

/* ── the breaker / fuse on L ─────────────────────────────────────────────── */
export const BREAKER = { x: 104, y: ROW.L - 6, w: 32, h: 12 } as const;

/* ── the device ──────────────────────────────────────────────────────────── */
export const DEVICE = { x: 228, y: 12, w: 104, h: 124 } as const;
/** Where each conductor enters the device's left wall. */
export const DEV_TERM: Readonly<Record<'L' | 'N' | 'PE', Pt>> = {
  L: { x: DEVICE.x, y: ROW.L },
  N: { x: DEVICE.x, y: ROW.N },
  PE: { x: DEVICE.x, y: ROW.PE },
};
export const LOAD = { x: 274, y: 44, w: 24, h: 20 } as const;
export const LOAD_X = LOAD.x + LOAD.w / 2;
/** L inside the device runs close under the chassis top: the fault mark is
 *  the damaged insulation between it and the metal. */
export const L_INNER_Y = 24;
export const FAULT_AT: Pt = { x: 266, y: (L_INNER_Y + DEVICE.y) / 2 };
/** The PE break of the PE MISSING case: a gap just outside the device. */
export const PE_BREAK = { a: 196, b: 212 } as const;
/** Where PE stops for the Class II case (no PE run to the device). */
export const PE_STOP_CLASS2 = 150;

/* ── the conductors (polylines, DU) ──────────────────────────────────────── */

export const WIRES = {
  /** Source L terminal → breaker → device L entry. */
  L: [SRC_TERM.L, DEV_TERM.L] as const,
  N: [SRC_TERM.N, DEV_TERM.N] as const,
  PE: [SRC_TERM.PE, DEV_TERM.PE] as const,
  /** Inside the device: L up under the top, across, down to the load. */
  L_IN: [DEV_TERM.L, { x: 246, y: ROW.L }, { x: 246, y: L_INNER_Y }, { x: LOAD_X, y: L_INNER_Y }, { x: LOAD_X, y: LOAD.y }] as const,
  /** Inside the device: from the load back out on N. */
  N_IN: [{ x: LOAD_X, y: LOAD.y + LOAD.h }, { x: LOAD_X, y: ROW.N }, DEV_TERM.N] as const,
  /** Inside the source: the winding to L and to N; N to the bond; the bond
   *  to PE. */
  SRC_L: [{ x: WINDING.cx, y: WINDING.cy - WINDING.r }, { x: WINDING.cx, y: ROW.L }, SRC_TERM.L] as const,
  SRC_N: [{ x: WINDING.cx, y: WINDING.cy + WINDING.r }, { x: WINDING.cx, y: ROW.N }, SRC_TERM.N] as const,
  BOND_N: [{ x: BOND_X, y: ROW.N }, { x: BOND_X, y: BOND.y }] as const,
  BOND_PE: [{ x: BOND_X, y: BOND.y + BOND.h }, { x: BOND_X, y: ROW.PE }, SRC_TERM.PE] as const,
} as const;

/* ── the arrow paths ─────────────────────────────────────────────────────── */

export type FlowPath = { pts: Pt[]; cum: number[]; length: number; hide: [number, number][] };

function measure(pts: Pt[]): { cum: number[]; length: number } {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  return { cum, length: cum[cum.length - 1] };
}

/** Arc length where a polyline first passes x on a horizontal run at y. */
function arcAtX(pts: Pt[], cum: number[], x: number, y: number): number {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if (Math.abs(a.y - y) < 1e-6 && Math.abs(b.y - y) < 1e-6 && (x - a.x) * (x - b.x) <= 0) return cum[i - 1] + Math.abs(x - a.x);
  }
  return NaN;
}
function arcAtY(pts: Pt[], cum: number[], x: number, y: number): number {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if (Math.abs(a.x - x) < 1e-6 && Math.abs(b.x - x) < 1e-6 && (y - a.y) * (y - b.y) <= 0) return cum[i - 1] + Math.abs(y - a.y);
  }
  return NaN;
}

/** The NORMAL path: the source → L → breaker → the load → N → the source. */
export function normalPath(): FlowPath {
  const pts: Pt[] = [...WIRES.SRC_L, ...WIRES.L_IN, ...WIRES.N_IN.slice(1), { x: WINDING.cx, y: ROW.N }, { x: WINDING.cx, y: WINDING.cy + WINDING.r }];
  // SRC_L ends at the L terminal; L_IN starts at the device L entry: the
  // straight run between them is the L conductor itself.
  const { cum, length } = measure(pts);
  const hide: [number, number][] = [
    [arcAtX(pts, cum, BREAKER.x, ROW.L) - 1, arcAtX(pts, cum, BREAKER.x + BREAKER.w, ROW.L) + 1],
    [arcAtY(pts, cum, LOAD_X, LOAD.y) - 1, arcAtY(pts, cum, LOAD_X, LOAD.y + LOAD.h) + 1],
  ];
  return { pts, cum, length, hide };
}

/** The FAULT path (PE intact): the source → L → breaker → the fault mark →
 *  the chassis (round its far side) → the PE bond → PE → the source's PE
 *  terminal → the bond box → N → the source. It ENDS IN THE SOURCE: fault
 *  current returns to its source, never into the soil. */
export function faultPath(): FlowPath {
  const pts: Pt[] = [
    ...WIRES.SRC_L,
    DEV_TERM.L,
    { x: 246, y: ROW.L },
    { x: 246, y: L_INNER_Y },
    { x: FAULT_AT.x, y: L_INNER_Y },
    { x: FAULT_AT.x, y: DEVICE.y },
    { x: DEVICE.x + DEVICE.w, y: DEVICE.y },
    { x: DEVICE.x + DEVICE.w, y: DEVICE.y + DEVICE.h },
    { x: DEVICE.x, y: DEVICE.y + DEVICE.h },
    DEV_TERM.PE,
    SRC_TERM.PE,
    { x: BOND_X, y: ROW.PE },
    { x: BOND_X, y: BOND.y + BOND.h },
    { x: BOND_X, y: BOND.y },
    { x: BOND_X, y: ROW.N },
    { x: WINDING.cx, y: ROW.N },
    { x: WINDING.cx, y: WINDING.cy + WINDING.r },
  ];
  const { cum, length } = measure(pts);
  const hide: [number, number][] = [
    [arcAtX(pts, cum, BREAKER.x, ROW.L) - 1, arcAtX(pts, cum, BREAKER.x + BREAKER.w, ROW.L) + 1],
    [arcAtY(pts, cum, BOND_X, BOND.y + BOND.h) - 1, arcAtY(pts, cum, BOND_X, BOND.y) + 1],
  ];
  return { pts, cum, length, hide };
}

/** The point and heading (radians) at arc length `d` along `pts`. A worklet
 *  (no default parameters, D76). */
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

export function arrowCount(length: number, gap: number): number {
  return Math.max(1, Math.round(length / gap));
}

/* ── the signal panel ────────────────────────────────────────────────────── */
export const PANEL = { x: 4, y: 154, w: 332, h: 58 } as const;
export const PANEL_DEVICE = { x: 236, y: 166, w: 94, h: 40 } as const;
/** The braid (a tube around the two signal wires), entering the device. */
export const BRAID = { x: 40, y: 182, w: PANEL_DEVICE.x - 40, h: 12 } as const;
/** The two signal wires, leaving the braid at its left end. */
export const SIGNAL_WIRES = { x0: 14, y: [185.5, 190.5] as const } as const;
// y 180 (was 186): the board sits 2 DU under the top of the chassis's dark
// inside, which leaves room UNDER it for the SIGNAL REF word, inside the
// chassis box. At 186 that word lay across the box's bottom edge (pass-1
// redo, G-ART1-009). The board is a picture only: nothing is wired to it.
export const BOARD = { x: 256, y: 180, w: 66, h: 12 } as const;
export const SIGNAL_REF: Pt = { x: 304, y: BOARD.y + BOARD.h / 2 };

/* ── where the drawing's own words sit (DU anchors) ──────────────────────── */
export const LABEL_AT = {
  source: { x: SOURCE.x + SOURCE.w / 2, y: SOURCE.y + 7 },
  bond: { x: BOND.x + BOND.w / 2, y: BOND.y + BOND.h / 2 },
  // High enough that the near L label under it (x 92) stays clear.
  breaker: { x: BREAKER.x + BREAKER.w / 2, y: BREAKER.y - 15 },
  cond: {
    L: { x: 168, y: ROW.L - 7 },
    N: { x: 168, y: ROW.N - 7 },
    PE: { x: 168, y: ROW.PE - 7 },
  },
  condNear: {
    L: { x: 92, y: ROW.L - 7 },
    N: { x: 92, y: ROW.N - 7 },
    PE: { x: 92, y: ROW.PE - 7 },
  },
  // Left of the load, level with its middle, read right-aligned: its letters
  // end 4 DU before the load. Under the load it sat on the neutral wire that
  // leaves the load there (pass-1 redo, G-ART1-005).
  load: { x: LOAD.x - 4, y: LOAD.y + LOAD.h / 2 },
  device: { x: DEVICE.x + DEVICE.w / 2, y: DEVICE.y + DEVICE.h - 9 },
  fault: { x: FAULT_AT.x + 14, y: FAULT_AT.y + 1 },
  peBreak: { x: (PE_BREAK.a + PE_BREAK.b) / 2, y: ROW.PE + 9 },
  peStop: { x: (PE_STOP_CLASS2 + DEVICE.x) / 2, y: ROW.PE + 9 },
  /** The STOP WORK plate: over the chassis's lower half, 3 DU under the
   *  neutral wire's run (y 77, was 78: the plate now carries one more line,
   *  the chassis's own words, and must still end above the signal panel). */
  stopPlate: { x: DEVICE.x + 4, y: 77, w: DEVICE.w - 8, h: 44 } as Rect,
  panelTitle: { x: PANEL.x + 6, y: PANEL.y + 7 },
  braid: { x: (BRAID.x + BRAID.x + BRAID.w) / 2, y: BRAID.y - 7 },
  wires: { x: SIGNAL_WIRES.x0, y: BRAID.y + BRAID.h + 8 },
  panelDevice: { x: PANEL_DEVICE.x + PANEL_DEVICE.w / 2, y: PANEL_DEVICE.y + 7 },
  signalRef: { x: BOARD.x + 2, y: BOARD.y + BOARD.h + 6 },
} as const;

/* ── fitting the box into the screen ─────────────────────────────────────── */
export type Fit = { s: number; ox: number; oy: number };
export function fitBox(area: Rect, pad: number): Fit {
  const w = Math.max(1, area.w - pad * 2);
  const h = Math.max(1, area.h - pad * 2);
  const s = Math.max(0.05, Math.min(w / BOX.w, h / BOX.h));
  return { s, ox: area.x + (area.w - BOX.w * s) / 2, oy: area.y + (area.h - BOX.h * s) / 2 };
}
export const toScreen = (f: Fit, p: Pt): Pt => ({ x: f.ox + p.x * f.s, y: f.oy + p.y * f.s });

/** An SVG polyline path through `pts`. */
export function polyD(pts: readonly Pt[]): string {
  return pts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');
}

/** Is a point inside a rect (edges included)? */
export const inside = (p: Pt, r: Rect, eps = 1e-6): boolean => p.x >= r.x - eps && p.x <= r.x + r.w + eps && p.y >= r.y - eps && p.y <= r.y + r.h + eps;
