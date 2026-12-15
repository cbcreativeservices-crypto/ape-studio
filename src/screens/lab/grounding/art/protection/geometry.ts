/**
 * Lesson 5 drawing — WHERE THINGS ARE. Three protection devices, each with
 * what it watches; a CONCEPTUAL path (blocks and arrows, never an installable
 * schematic): current goes out on L and comes back on N; PE runs from the
 * load's metal chassis back to the source (never "into the soil"); a dashed
 * leakage path returns some other way than N, which is the difference a
 * GFCI/RCD compares. Under it, the inspection points on a cord and the three
 * verdicts. No trip numbers anywhere.
 *
 * Design units, origin top-left, y down, box 360 × 362. Pure, zero React.
 */
import type { FigLabel, KeySwatch } from '../figureKey/types';
import { INK } from '../figureKey/types';

export const BOX = { w: 360, h: 362 } as const;

export const PANELS = [
  { id: 'breaker', x: 4, y: 4, w: 112, h: 114 },
  { id: 'gfci', x: 124, y: 4, w: 112, h: 114 },
  { id: 'spd', x: 244, y: 4, w: 112, h: 114 },
  { id: 'path', x: 4, y: 126, w: 352, h: 136 },
  { id: 'inspect', x: 4, y: 268, w: 352, h: 90 },
] as const;

/** The breaker module (with its lever) and a cartridge fuse beside it. */
export const BREAKER = { x: 22, y: 30, w: 34, h: 60, lever: { x: 34, y: 46, w: 10, h: 20 } } as const;
export const FUSE = { x: 68, y: 52, w: 32, h: 16, cap: 6 } as const;

/** The GFCI / RCD module and its two buttons. */
export const GFCI = { x: 148, y: 30, w: 64, h: 62, test: { x: 156, y: 38, w: 48, h: 18 }, reset: { x: 156, y: 62, w: 48, h: 18 } } as const;

/** The surge device: a waveform with one spike, clamped at a dashed level. */
export const SPD = { x: 262, y: 40, w: 76, h: 50, clampY: 50 } as const;
export function spikeWave(): { base: string; spike: string; clipped: string } {
  const { x, y, w, h } = SPD;
  const mid = y + h * 0.64;
  let base = '';
  for (let i = 0; i <= 60; i++) {
    const px = x + 4 + (i / 60) * (w - 8);
    const py = mid - Math.sin((i / 60) * Math.PI * 4) * 7;
    base += `${i ? 'L' : 'M'}${px.toFixed(2)} ${py.toFixed(2)} `;
  }
  const sx = x + w * 0.56;
  // The spike as it would rise (dashed above the clamp) and what is let through. Both feet stand ON the wave
  // (pass-1 redo G-ART2-012: both were put on the wave's center line, but the wave is 7 units higher at the
  // right foot, so the right leg ran down through the trace and ended below it).
  const [fl, fr] = spikeFeet();
  const spike = `M${fl.x} ${fl.y.toFixed(2)} L${sx} ${y + 2} L${fr.x} ${fr.y.toFixed(2)}`;
  const clipped = `M${fl.x} ${fl.y.toFixed(2)} L${sx - 2.2} ${SPD.clampY} L${sx + 2.2} ${SPD.clampY} L${fr.x} ${fr.y.toFixed(2)}`;
  return { base, spike, clipped };
}
/** The wave's own height at `px` (the trace spikeWave draws). */
export function spdWaveY(px: number): number {
  const { x, y, w, h } = SPD;
  return y + h * 0.64 - Math.sin(((px - x - 4) / (w - 8)) * Math.PI * 4) * 7;
}
/** The spike's two feet: 4 units each side of it, on the wave. */
export function spikeFeet(): [{ x: number; y: number }, { x: number; y: number }] {
  const sx = SPD.x + SPD.w * 0.56;
  return [
    { x: sx - 4, y: spdWaveY(sx - 4) },
    { x: sx + 4, y: spdWaveY(sx + 4) },
  ];
}

/** The conceptual path. */
export const PATH = {
  source: { x: 12, y: 140, w: 46, h: 82 },
  load: { x: 300, y: 140, w: 48, h: 82 },
  lY: 156,
  nY: 182,
  peY: 236,
  leakY: 254,
  breakerOnL: { x: 88, y: 150, w: 20, h: 12 },
  sensor: { cx: 154, cy: 169, rx: 10, ry: 24 },
} as const;

/** Arrowhead pointing right (+1) or left (−1) at (x, y). */
export function arrowHead(x: number, y: number, dir: 1 | -1, s = 6): string {
  return `M${x} ${y} L${x - dir * s} ${y - s * 0.62} L${x - dir * s} ${y + s * 0.62} Z`;
}

/** The inspection strip: a cord with its plug, jacket, connector and tag. */
export const CORD = {
  plug: { x: 22, y: 292, w: 24, h: 18 },
  pins: [{ x: 12, y: 295 }, { x: 12, y: 304 }],
  jacketY: 301,
  jacketX0: 46,
  jacketX1: 290,
  connector: { x: 290, y: 290, w: 34, h: 22 },
  tag: { x: 160, y: 286, w: 40, h: 11 },
  callouts: [
    { n: '1', cx: 112, cy: 291 },
    { n: '2', cx: 14, cy: 286 },
    { n: '3', cx: 334, cy: 290 },
    { n: '4', cx: 210, cy: 284 },
  ],
} as const;

/** "then choose" is printed FIRST, at the left, and the three choices follow it (pass-1 redo G-ART2-013: it was
 *  printed to the right of them, so it read after the choices). */
export const VERDICT_LEAD = { text: 'then choose', x: 12, w: 62 } as const;
export const VERDICTS = [
  { text: 'KEEP', x: 78, w: 54, color: INK.PE },
  { text: 'REMOVE', x: 138, w: 68, color: '#ff8a1e' },
  { text: 'ESCALATE', x: 212, w: 82, color: INK.stop },
] as const;
export const VERDICT_Y = 336;
export const VERDICT_H = 18;

export const LABELS: readonly FigLabel[] = [
  { x: 60, y: 8, text: 'BREAKER / FUSE', fs: 10, color: INK.title, align: 'center', w: 110 },
  { x: 60, y: 97, text: 'watches: current too high', fs: 9, color: INK.text, align: 'center', w: 110, face: 'body' },
  { x: 180, y: 8, text: 'GFCI / RCD', fs: 10, color: INK.title, align: 'center', w: 110 },
  { x: 180, y: 40, text: 'TEST', fs: 9, color: '#ffffff', align: 'center', w: 46, face: 'bold' },
  { x: 180, y: 64, text: 'RESET', fs: 9, color: '#ffffff', align: 'center', w: 46, face: 'bold' },
  // Owner answer A8 (2026-12-15): words, not the ≠ sign. 86.2 pt wide at 9 pt, on one line in the 110 pt box.
  { x: 180, y: 97, text: 'watches: a difference', fs: 9, color: INK.text, align: 'center', w: 110, face: 'body' },
  { x: 300, y: 8, text: 'SURGE PROTECTIVE', fs: 10, color: INK.title, align: 'center', w: 112 },
  { x: 300, y: 21, text: 'DEVICE', fs: 10, color: INK.title, align: 'center', w: 112 },
  { x: 300, y: 97, text: 'watches: voltage spikes', fs: 9, color: INK.text, align: 'center', w: 110, face: 'body' },

  { x: 35, y: 175, text: 'SOURCE', fs: 9, color: INK.text, align: 'center', w: 46 },
  { x: 324, y: 150, text: 'LOAD', fs: 9.5, color: INK.text, align: 'center', w: 48 },
  { x: 324, y: 166, text: 'metal', fs: 9, color: INK.muted, align: 'center', w: 48, face: 'body' },
  { x: 324, y: 178, text: 'chassis', fs: 9, color: INK.muted, align: 'center', w: 48, face: 'body' },
  { x: 196, y: 141, text: 'L · out', fs: 9.5, color: INK.L, align: 'left', w: 80, face: 'bold' },
  { x: 196, y: 186, text: 'N · back', fs: 9.5, color: INK.N, align: 'left', w: 80, face: 'bold' },
  { x: 98, y: 135, text: 'breaker', fs: 9, color: INK.muted, align: 'center', w: 60, face: 'body' },
  { x: 154, y: 196, text: 'GFCI / RCD', fs: 9, color: INK.muted, align: 'center', w: 70, face: 'body' },
  { x: 154, y: 207, text: 'compares', fs: 9, color: INK.muted, align: 'center', w: 70, face: 'body' },
  { x: 100, y: 222, text: 'PE', fs: 9.5, color: INK.PE, align: 'center', w: 30, face: 'bold' },
  { x: 180, y: 240, text: 'LEAKAGE PATH (not on N)', fs: 9, color: INK.stop, align: 'center', w: 170, face: 'bold' },

  { x: 40, y: 270, text: 'INSPECT FIRST', fs: 10, color: INK.title, align: 'left', w: 100 },
  { x: CORD.callouts[0].cx, y: CORD.callouts[0].cy - 6, text: '1', fs: 9, color: '#1b1c20', align: 'center', w: 14, face: 'bold' },
  { x: CORD.callouts[1].cx, y: CORD.callouts[1].cy - 6, text: '2', fs: 9, color: '#1b1c20', align: 'center', w: 14, face: 'bold' },
  { x: CORD.callouts[2].cx, y: CORD.callouts[2].cy - 6, text: '3', fs: 9, color: '#1b1c20', align: 'center', w: 14, face: 'bold' },
  { x: CORD.callouts[3].cx, y: CORD.callouts[3].cy - 6, text: '4', fs: 9, color: '#1b1c20', align: 'center', w: 14, face: 'bold' },
  { x: 12, y: 318, text: '1 jacket · 2 plug pins · 3 connector body · 4 rating label', fs: 9, color: INK.text, align: 'left', w: 340, face: 'body' },
  { x: VERDICT_LEAD.x, y: 338, text: VERDICT_LEAD.text, fs: 9, color: INK.muted, align: 'left', w: VERDICT_LEAD.w, face: 'body' },
  ...VERDICTS.map((v): FigLabel => ({ x: v.x + v.w / 2, y: VERDICT_Y + 2.5, text: v.text, fs: 9, color: v.color, align: 'center', w: v.w, face: 'bold' })),
];

export const KEY_SWATCHES: readonly KeySwatch[] = [
  { kind: 'breaker' },
  { kind: 'box', fill: '#d8d9dc', stroke: '#8a8d94', text: 'TEST', textColor: '#b23a30' },
  { kind: 'spike' },
  { kind: 'letter', text: 'L', color: INK.L },
  { kind: 'letter', text: 'N', color: INK.N },
  { kind: 'letter', text: 'PE', color: INK.PE },
  { kind: 'line', color: INK.stop, dash: true, width: 2.4 },
  { kind: 'chip', text: '1–4', color: INK.title },
  { kind: 'trio', colors: [INK.PE, '#ff8a1e', INK.stop] },
];
