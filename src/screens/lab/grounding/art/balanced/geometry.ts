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

// 122 (was 132): the three bolts are 23 DU tall, so they end at 145, above
// the SHIELD word over the cable (its letters start at about 147). At 132
// they ran through that word (pass-1 redo, G-ART1-007).
export const NOISE_AT = { x: 46, y: 122 } as const;
export const CABLE = { x: 4, y: 160, w: 86, h: 24 } as const;

/* ── where the drawing's own words sit (DU anchors) ──────────────────────── */
export const LABEL_AT = {
  xlrHead: { x: XLR.cx, y: XLR.cy + XLR.r + 6 },
  shell: { x: XLR.cx + XLR.r + 2, y: XLR.cy - XLR.r + 4 },
  tip: { x: TRS.tip.x + TRS.tip.w / 2, y: TRS.y + TRS.h + 8 },
  ring: { x: TRS.ring.x + TRS.ring.w / 2, y: TRS.y + TRS.h + 8 },
  sleeve: { x: TRS.sleeve.x + TRS.sleeve.w / 2, y: TRS.y + TRS.h + 8 },
  // 7 above the bolts (was 8): with the bolts moved up, the label keeps about
  // 2.5 pt clear of the T · R · S letters over it on a phone (G-ART1-007).
  noise: { x: NOISE_AT.x, y: NOISE_AT.y - 7 },
  shield: { x: CABLE.x + CABLE.w / 2, y: CABLE.y - 9 },
  pair: { x: CABLE.x + CABLE.w / 2, y: CABLE.y + CABLE.h + 8 },
  panelTitle: (p: Rect): Pt => ({ x: p.x + 4, y: p.y + 7 }),
  receiver: { x: RECEIVER.x + RECEIVER.w + 6, y: RECEIVER.y + 9 },
  // +30 (was +22): the output wire runs at RX_OUT.y (RECEIVER.y + 17), and
  // at +22 it ran along the tops of these letters, under half a point of air
  // between them (pass-1 redo, G-ART1-006).
  receiverSub: { x: RECEIVER.x + RECEIVER.w + 6, y: RECEIVER.y + 30 },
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

/* ── the XLR face's words (pass-1 redo, G-ART1-001 and -011) ─────────────── */

/** The head under the XLR face ("XLR MALE · PIN SIDE") is centered on the
 *  face, so its box is twice the room on the tighter side: the trace panels
 *  on the right, the glass's own left edge (2 pt in) on the left. On a phone
 *  the left side is the tight one (the face's center is about 39 pt from the
 *  edge), and the head takes two lines instead of starting off the glass. */
export function xlrHeadW(f: Fit): number {
  const cx = toScreen(f, { x: XLR.cx, y: 0 }).x;
  return Math.min(96 * f.s + 16, 2 * (toScreen(f, { x: PANEL_VP.x - 2, y: 0 }).x - cx), 2 * (cx - 2));
}

/** A digit of the drawing's mono face, in em: its advance width, the height
 *  of its ink, and how far under the ink's center a label's `y` sits (the
 *  scene's labels start 0.72 em above `y` on a 1.35 em line). */
export const MONO_DIGIT = { w: 0.54, h: 0.7, lblY: 0.0735 } as const;

/**
 * Where each pin's NUMBER sits on the XLR face: the center of the digit's
 * ink, in pt from the face's center, for a drawing at scale `s` with `fs` pt
 * digits. The numbers are a fixed size and the face is small, so on a phone:
 *   - a pin in the upper half has its number ABOVE it, 3 pt toward the key
 *     slot (beside it, toward the edge, the number would lie 2.5 to 3 pt out
 *     on the metal shell, and the shell is NOT pin 1);
 *   - a pin in the lower half has its number BESIDE it, on the right.
 * Every number is then on the dark insert, 1.5 to 2 pt clear of its own pin.
 * Where the insert is too small for that (a short phone glass, scale under
 * about 0.93: still open, G-ART1-019), the numbers stay under their pins as
 * before. The pins themselves are never moved here.
 */
export function xlrPinNumbers(pins: readonly { pin: 1 | 2 | 3; x: number; y: number }[], s: number, fs: number): { pin: 1 | 2 | 3; dx: number; dy: number }[] {
  const k = fs / 9;
  const pr = XLR_PIN_R * s;
  const hw = (MONO_DIGIT.w * fs) / 2;
  const hh = (MONO_DIGIT.h * fs) / 2;
  const at = pins.map((p) => {
    const c = xlrPin(p.x, p.y);
    return { pin: p.pin, x: (c.x - XLR.cx) * s, y: (c.y - XLR.cy) * s };
  });
  const placed = at.map((p) =>
    p.y < 0
      ? { pin: p.pin, dx: p.x - Math.sign(p.x) * 3 * k, dy: p.y - pr - 1.5 * k - hh }
      : { pin: p.pin, dx: p.x + pr + 2 * k + hw, dy: p.y - 1.5 * k },
  );
  const insert = (XLR.r - 4) * s;
  const fits = placed.every((n) => Math.hypot(Math.abs(n.dx) + hw, Math.abs(n.dy) + hh) <= insert);
  return fits ? placed : at.map((p) => ({ pin: p.pin, dx: p.x, dy: p.y + (XLR_PIN_R + 5) * s - MONO_DIGIT.lblY * fs }));
}
