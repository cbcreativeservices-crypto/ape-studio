/**
 * Lesson 6 balanced lines — WHERE THINGS ARE (charter §2 layer 2). Pure, zero
 * React / React Native: the node tests import it directly.
 *
 * Design units (DU), origin top-left, y DOWN, in a 340 × 228 box (BOX), fitted
 * with ONE uniform scale (fitBox) so the drawing, its words and its traces
 * line up at every size and in FULL SCREEN.
 *
 *   LEFT (x 2–90): the XLR mating face (male, pin side), the TRS plug (tip,
 *     ring, sleeve), the noise n arriving, and the cable: a twisted pair in a
 *     shield (one conductor in a shield for UNBALANCED).
 *   RIGHT (x 98–336): three scope panels on ONE time base (10 ms, ticks every
 *     2 ms): V+, V−, and the OUTPUT under the differential receiver.
 */

export const BOX = { w: 340, h: 228 } as const;

export type Pt = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number };

/* ── the scope panels ────────────────────────────────────────────────────── */
const PX = 98;
const PW = 238;
export const PANEL_VP: Rect = { x: PX, y: 4, w: PW, h: 50 };
export const PANEL_VM: Rect = { x: PX, y: 60, w: PW, h: 50 };
export const PANEL_OUT: Rect = { x: PX, y: 160, w: PW, h: 50 };
export const AXIS_Y = PANEL_OUT.y + PANEL_OUT.h + 9;

/** The differential receiver: a triangle pointing right, + over −. */
export const RECEIVER = { x: 150, y: 118, w: 34, h: 34 } as const;
export const RX_IN = { plus: { x: RECEIVER.x, y: RECEIVER.y + 9 }, minus: { x: RECEIVER.x, y: RECEIVER.y + RECEIVER.h - 9 } } as const;
export const RX_OUT: Pt = { x: RECEIVER.x + RECEIVER.w, y: RECEIVER.y + RECEIVER.h / 2 };
/** The leads: V+ and V− come down from their panels into the inputs; the
 *  output goes over and down into the OUTPUT panel. */
export const LEADS = {
  plus: [{ x: 112, y: PANEL_VM.y + PANEL_VM.h + 4 }, { x: 112, y: RX_IN.plus.y }, RX_IN.plus] as const,
  minus: [{ x: 124, y: PANEL_VM.y + PANEL_VM.h + 4 }, { x: 124, y: RX_IN.minus.y }, RX_IN.minus] as const,
  out: [RX_OUT, { x: 300, y: RX_OUT.y }, { x: 300, y: PANEL_OUT.y - 2 }] as const,
} as const;

/* ── the left column ─────────────────────────────────────────────────────── */
export const XLR = { cx: 34, cy: 32, r: 22 } as const;
/** A pin's center from its 0–1 place in the shell's square. */
export const xlrPin = (fx: number, fy: number): Pt => ({ x: XLR.cx - XLR.r + fx * 2 * XLR.r, y: XLR.cy - XLR.r + fy * 2 * XLR.r });
export const XLR_PIN_R = 3.4;

/** The TRS plug, side view, tip at the left. */
export const TRS = {
  y: 86,
  h: 11,
  tip: { x: 4, w: 12 },
  ring: { x: 20, w: 12 },
  sleeve: { x: 36, w: 26 },
  body: { x: 62, w: 26 },
  insulator: 4,
} as const;

export const NOISE_AT = { x: 46, y: 132 } as const;
export const CABLE = { x: 4, y: 160, w: 86, h: 24 } as const;

/* ── where the drawing's own words sit (DU anchors) ──────────────────────── */
export const LABEL_AT = {
  xlrHead: { x: XLR.cx, y: XLR.cy + XLR.r + 6 },
  shell: { x: XLR.cx + XLR.r + 2, y: XLR.cy - XLR.r + 4 },
  tip: { x: TRS.tip.x + TRS.tip.w / 2, y: TRS.y + TRS.h + 8 },
  ring: { x: TRS.ring.x + TRS.ring.w / 2, y: TRS.y + TRS.h + 8 },
  sleeve: { x: TRS.sleeve.x + TRS.sleeve.w / 2, y: TRS.y + TRS.h + 8 },
  noise: { x: NOISE_AT.x, y: NOISE_AT.y - 8 },
  shield: { x: CABLE.x + CABLE.w / 2, y: CABLE.y - 9 },
  pair: { x: CABLE.x + CABLE.w / 2, y: CABLE.y + CABLE.h + 8 },
  panelTitle: (p: Rect): Pt => ({ x: p.x + 4, y: p.y + 7 }),
  receiver: { x: RECEIVER.x + RECEIVER.w + 6, y: RECEIVER.y + 9 },
  receiverSub: { x: RECEIVER.x + RECEIVER.w + 6, y: RECEIVER.y + 22 },
  plus: { x: RECEIVER.x + 6, y: RX_IN.plus.y },
  minus: { x: RECEIVER.x + 6, y: RX_IN.minus.y },
} as const;

/* ── traces ──────────────────────────────────────────────────────────────── */

/** The y of a value in a panel: ± fullScale over 90 % of the half panel,
 *  clamped to the panel. */
export function valueY(panel: Rect, v: number, fullScale: number): number {
  const mid = panel.y + panel.h / 2;
  const c = Math.max(-fullScale, Math.min(fullScale, Number.isFinite(v) ? v : 0));
  return mid - (c / fullScale) * (panel.h / 2) * 0.9;
}

/** A trace as an SVG path across the whole panel (sample i at x = i / (n−1)
 *  of the width: the time base). */
export function tracePathD(panel: Rect, values: readonly number[], fullScale: number): string {
  const n = values.length;
  if (n === 0) return '';
  let d = '';
  for (let i = 0; i < n; i++) {
    const x = panel.x + (n > 1 ? i / (n - 1) : 0) * panel.w;
    d += `${i ? 'L' : 'M'}${x.toFixed(2)} ${valueY(panel, values[i], fullScale).toFixed(2)} `;
  }
  return d.trim();
}

/** The time ticks (ms) under the panels. */
export function ticks(windowMs: number, tickMs: number): { ms: number; x: number }[] {
  const out: { ms: number; x: number }[] = [];
  for (let ms = 0; ms <= windowMs + 1e-9; ms += tickMs) out.push({ ms, x: PX + (ms / windowMs) * PW });
  return out;
}

/* ── the twisted pair: two strands crossing along the cable ─────────────── */
export function strandPathD(phase: 0 | 1, turns: number): string {
  const y0 = CABLE.y + CABLE.h / 2;
  const a = CABLE.h * 0.26;
  let d = '';
  const n = 60;
  for (let i = 0; i <= n; i++) {
    const x = CABLE.x + 3 + (i / n) * (CABLE.w - 6);
    const y = y0 + a * Math.sin((i / n) * turns * 2 * Math.PI + phase * Math.PI);
    d += `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)} `;
  }
  return d.trim();
}

/* ── fitting ─────────────────────────────────────────────────────────────── */
export type Fit = { s: number; ox: number; oy: number };
export function fitBox(area: Rect, pad: number): Fit {
  const w = Math.max(1, area.w - pad * 2);
  const h = Math.max(1, area.h - pad * 2);
  const s = Math.max(0.05, Math.min(w / BOX.w, h / BOX.h));
  return { s, ox: area.x + (area.w - BOX.w * s) / 2, oy: area.y + (area.h - BOX.h * s) / 2 };
}
export const toScreen = (f: Fit, p: Pt): Pt => ({ x: f.ox + p.x * f.s, y: f.oy + p.y * f.s });
export function polyD(pts: readonly Pt[]): string {
  return pts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');
}
