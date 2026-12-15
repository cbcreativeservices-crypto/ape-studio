/**
 * Lesson 10 hum, buzz and interference — WHERE THINGS ARE and how the traces
 * map (charter §2 layer 2). Pure, zero React / React Native: the node tests
 * import it directly.
 *
 * The glass holds three stacked panels, laid out in screen points from the
 * area (like the pilot's AC / DC traces):
 *   WAVEFORM  — the buffer itself on a real time base: 100 ms across, ticks
 *               every 20 ms, ±1 = full scale. Every sample is drawn (each
 *               column shows the min and max of the samples it covers), never
 *               a stylized squiggle.
 *   LOW END   — the spectrum 0–300 Hz on a LINEAR axis, so 50 / 60 / 100 /
 *               120 Hz sit apart; the four are marked, the region's pair lit.
 *   FULL      — the spectrum 20 Hz–20 kHz on a LOG axis (whine, hiss and
 *               crackle live up here); each column shows its strongest bin.
 * Spectrum level: dB re full scale (a full-scale sine reads 0 dB), relative
 * only — never a sound level.
 */
import type { Rect } from '../sharedB/fit.ts';
import { BIN_HZ, HUM_SR, WAVE_WINDOW_MS, fmtHz } from '../../engine/hum.ts';

export const LOW_MAX_HZ = 300;
export const LOG_MIN_HZ = 20;
export const LOG_MAX_HZ = 20000;
export const DB_TOP = 0;
export const DB_BOTTOM = -84;
/** The four marked frequencies; the region key lights one pair. */
export const MARKERS = { 60: [60, 120], 50: [50, 100] } as const;
export const LOG_TICKS = [100, 1000, 10000] as const;

export type ScopeLayout = {
  wave: Rect;
  low: Rect;
  full: Rect;
  gutter: number;
  titleH: number;
  /** y of each panel's title line (center). */
  titles: { wave: number; low: number; full: number };
  /** y of the axis label rows under each panel. */
  axis: { wave: number; low: [number, number]; full: number };
  waveTicks: { ms: number; x: number }[];
};

/** The least height the three panels need (titles, axes, gaps and 60 pt of
 *  panels): the KEY scrolls sooner rather than cover the third panel. */
export const scopeNeedH = (ts: number): number => (13 * 3 + 12 + 23 + 12 + 3 * 4) * ts + 60;

export function scopeLayout(area: Rect, ts: number): ScopeLayout {
  const gutter = 24 * ts;
  const titleH = 13 * ts;
  const axisWave = 12 * ts;
  const axisLow = 23 * ts;
  const axisFull = 12 * ts;
  const gap = 3 * ts;
  const x = area.x + gutter;
  const w = Math.max(60, area.w - gutter - 8 * ts);
  const fixed = titleH * 3 + axisWave + axisLow + axisFull + gap * 4;
  const avail = Math.max(60, area.h - fixed);
  const hw = avail * 0.3;
  const hl = avail * 0.4;
  const hf = avail * 0.3;
  let y = area.y + gap;
  const tWave = y + titleH / 2;
  y += titleH;
  const wave = { x, y, w, h: hw };
  y += hw;
  const aWave = y + axisWave / 2;
  y += axisWave + gap;
  const tLow = y + titleH / 2;
  y += titleH;
  const low = { x, y, w, h: hl };
  y += hl;
  const aLow: [number, number] = [y + axisLow * 0.27, y + axisLow * 0.73];
  y += axisLow + gap;
  const tFull = y + titleH / 2;
  y += titleH;
  const full = { x, y, w, h: hf };
  y += hf;
  const aFull = y + axisFull / 2;
  const waveTicks: { ms: number; x: number }[] = [];
  for (let ms = 0; ms <= WAVE_WINDOW_MS + 1e-9; ms += 20) waveTicks.push({ ms, x: x + (ms / WAVE_WINDOW_MS) * w });
  return { wave, low, full, gutter, titleH, titles: { wave: tWave, low: tLow, full: tFull }, axis: { wave: aWave, low: aLow, full: aFull }, waveTicks };
}

/* ── mapping ─────────────────────────────────────────────────────────────── */

export const lowX = (p: Rect, hz: number): number => p.x + (Math.max(0, Math.min(LOW_MAX_HZ, hz)) / LOW_MAX_HZ) * p.w;
export function logX(p: Rect, hz: number): number {
  const f = Math.max(LOG_MIN_HZ, Math.min(LOG_MAX_HZ, hz));
  return p.x + (Math.log10(f / LOG_MIN_HZ) / Math.log10(LOG_MAX_HZ / LOG_MIN_HZ)) * p.w;
}
export function dbY(p: Rect, db: number): number {
  const v = Math.max(DB_BOTTOM, Math.min(DB_TOP, Number.isFinite(db) ? db : DB_BOTTOM));
  return p.y + ((DB_TOP - v) / (DB_TOP - DB_BOTTOM)) * p.h;
}
/** Sample value (±1 full scale) → y in the waveform panel (90 % of the half). */
export function waveY(p: Rect, v: number): number {
  const c = Math.max(-1.1, Math.min(1.1, Number.isFinite(v) ? v : 0));
  return p.y + p.h / 2 - c * (p.h / 2) * 0.9;
}
/** Sample index → x on the time base. */
export function sampleX(p: Rect, i: number): number {
  const t = (i / HUM_SR) * 1000;
  return p.x + (t / WAVE_WINDOW_MS) * p.w;
}

/* ── the peak labels ─────────────────────────────────────────────────────── */

/** Share Tech Mono: every character advances 0.54 em. */
export const PEAK_LABEL_CHAR_EM = 0.54;
/** A peak label starts this far from its triangle (× the text scale). */
export const PEAK_LABEL_OFF = 10;
/** The least clear space between two labels of one panel (× the text scale). */
export const PEAK_LABEL_GAP = 2;

export type PeakLabelPlace = {
  hz: number;
  text: string;
  /** The triangle's x. */
  x: number;
  /** 'left' = the words start right of the triangle; 'right' = they end left of it. */
  align: 'left' | 'right';
  /** The words' own span on the glass. */
  left: number;
  right: number;
};

/**
 * Where each peak label of ONE panel goes (pure). A label sits right of its
 * triangle unless it would end past the panel's right edge or start inside
 * the label before it; then one of the two is drawn LEFT of its triangle.
 *
 * Pass-1 redo 2026-12-14 (G-ART2-002, -003). Radio interference printed
 * "≈ 433 Hz" and "≈ 650 Hz" on top of each other (triangles 19 pt apart,
 * labels 39 pt wide, both to the right); Room hum with REGION 50 Hz printed
 * its third label "300" past the panel's right edge, off the glass.
 * On a clash the EARLIER label moves left when it has room there, so the
 * labels still read in rising order; otherwise the later one moves left.
 */
export function placePeakLabels(panel: Rect, peaks: readonly { hz: number; text: string; x: number }[], ts: number): PeakLabelPlace[] {
  const fs = Math.max(9, 9 * ts);
  const off = PEAK_LABEL_OFF * ts;
  const gap = PEAK_LABEL_GAP * ts;
  const x1 = panel.x + panel.w;
  const out: PeakLabelPlace[] = [];
  const toRight = (p: { hz: number; text: string; x: number }): PeakLabelPlace => ({ ...p, align: 'left', left: p.x + off, right: p.x + off + p.text.length * fs * PEAK_LABEL_CHAR_EM });
  const toLeft = (p: { hz: number; text: string; x: number }): PeakLabelPlace => ({ ...p, align: 'right', left: p.x - off - p.text.length * fs * PEAK_LABEL_CHAR_EM, right: p.x - off });
  const inPanel = (b: PeakLabelPlace) => b.left >= panel.x && b.right <= x1;
  const clear = (b: PeakLabelPlace, before: PeakLabelPlace | undefined) => !before || b.left >= before.right + gap;
  for (const p of peaks) {
    const prev = out[out.length - 1];
    const r = toRight(p);
    const l = toLeft(p);
    if (inPanel(r) && clear(r, prev)) {
      out.push(r);
      continue;
    }
    if (inPanel(r) && prev && prev.align === 'left') {
      // The label before it moves to the left of its own triangle, if it has room there.
      const moved = toLeft(prev);
      if (inPanel(moved) && clear(moved, out[out.length - 2]) && clear(r, moved)) {
        out[out.length - 1] = moved;
        out.push(r);
        continue;
      }
    }
    out.push(inPanel(l) || !inPanel(r) ? l : r);
  }
  return out;
}

/** The labeled peaks of a state, split over the two spectrum panels and
 *  placed. In the low panel only the first label carries its unit. */
export function peakLabelRows(L: ScopeLayout, peaks: readonly { hz: number }[], ts: number): { low: PeakLabelPlace[]; full: PeakLabelPlace[] } {
  const low = peaks.filter((p) => p.hz <= LOW_MAX_HZ).map((p, i) => ({ hz: p.hz, text: i === 0 ? fmtHz(p.hz) : fmtHz(p.hz).replace(' Hz', ''), x: lowX(L.low, p.hz) }));
  const full = peaks.filter((p) => p.hz > LOW_MAX_HZ && p.hz <= LOG_MAX_HZ).map((p) => ({ hz: p.hz, text: fmtHz(p.hz), x: logX(L.full, p.hz) }));
  return { low: placePeakLabels(L.low, low, ts), full: placePeakLabels(L.full, full, ts) };
}

/* ── the traces as SVG paths ─────────────────────────────────────────────── */

const f2 = (n: number) => n.toFixed(2);

/** The waveform: one column per point, through the min and the max of the
 *  samples it covers, in time order — every sample is represented. */
export function wavePathD(p: Rect, x: ArrayLike<number>): string {
  const n = x.length;
  if (n === 0) return '';
  const cols = Math.max(2, Math.round(p.w));
  let d = '';
  for (let c = 0; c < cols; c++) {
    const i0 = Math.floor((c / cols) * n);
    const i1 = Math.max(i0 + 1, Math.floor(((c + 1) / cols) * n));
    let lo = Infinity;
    let hi = -Infinity;
    let loI = i0;
    let hiI = i0;
    for (let i = i0; i < i1 && i < n; i++) {
      if (x[i] < lo) {
        lo = x[i];
        loI = i;
      }
      if (x[i] > hi) {
        hi = x[i];
        hiI = i;
      }
    }
    const first = loI <= hiI ? lo : hi;
    const second = loI <= hiI ? hi : lo;
    const xc = p.x + ((c + 0.5) / cols) * p.w;
    d += `${c ? 'L' : 'M'}${f2(xc)} ${f2(waveY(p, first))} L${f2(xc)} ${f2(waveY(p, second))} `;
  }
  return d.trim();
}

/** The low-end spectrum: every 1 Hz bin from 0 to 300 Hz. */
export function lowSpecPathD(p: Rect, db: ArrayLike<number>): string {
  const last = Math.min(db.length - 1, Math.round(LOW_MAX_HZ / BIN_HZ));
  let d = '';
  for (let k = 0; k <= last; k++) d += `${k ? 'L' : 'M'}${f2(lowX(p, k * BIN_HZ))} ${f2(dbY(p, db[k]))} `;
  return d.trim();
}

/** The full-range spectrum on a log axis: each column shows the strongest
 *  bin it covers (a column narrower than a bin reads its nearest bin). */
export function logSpecPathD(p: Rect, db: ArrayLike<number>): string {
  const cols = Math.max(2, Math.round(p.w));
  const r = Math.log10(LOG_MAX_HZ / LOG_MIN_HZ);
  let d = '';
  for (let c = 0; c < cols; c++) {
    const fLo = LOG_MIN_HZ * Math.pow(10, (c / cols) * r);
    const fHi = LOG_MIN_HZ * Math.pow(10, ((c + 1) / cols) * r);
    let k0 = Math.ceil(fLo / BIN_HZ);
    let k1 = Math.floor(fHi / BIN_HZ);
    if (k1 < k0) k0 = k1 = Math.round((fLo + fHi) / 2 / BIN_HZ);
    let best = -Infinity;
    for (let k = k0; k <= k1 && k < db.length; k++) best = Math.max(best, db[k]);
    const xc = p.x + ((c + 0.5) / cols) * p.w;
    d += `${c ? 'L' : 'M'}${f2(xc)} ${f2(dbY(p, best))} `;
  }
  return d.trim();
}
