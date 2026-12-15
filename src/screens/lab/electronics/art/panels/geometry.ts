/**
 * Electronics Workbench lab — the INSTRUMENT AND CHART PANELS: where every
 * part of them sits (charter §2 layer 2). PURE: zero React / React Native /
 * Skia, every relative import carries `.ts`, so the node tests load it
 * directly (test/electronicsArtPanels_20261214.test.ts).
 *
 * Coordinates: screen points (dp) inside the panel's own w × h box
 * (BenchPanel.render(w, h, ts)), origin top left, y down. `ts` is the
 * full-screen text scale: every word is pt(base, ts) = max(9, base × ts),
 * never under 9 pt (charter §6). The panels (ScopePanel, GraphPanel,
 * MeterPanel, BlocksPanel) draw exactly what these functions return.
 *
 * Every layout returns `labels` (each word's estimated printed box) and
 * `keepOut` (the screen, the plot, symbols, wires, flags), and
 * `labelClashes(layout)` lists every word that is under 9 pt, runs off the
 * panel, leaves its host (a flag, a block, the display window), covers a
 * symbol or a wire, or touches another word. Widths are estimated on the
 * WIDE side (Oswald advance table in sharedB/textWidth.ts, lower case
 * counted as the widest capital; Share Tech Mono 0.54 em, a non-ASCII
 * character 0.75 em), so a layout that passes here never clips on a phone.
 *
 *   SCOPE   scopeLayout · tracePoints / traceD · traceExtent · divToY
 *           A real 10 × 8 division graticule (DIVS_X × DIVS_Y from
 *           engine/scope.ts), divisions all equal and square-ish (never
 *           wider than SCOPE.MAX_ASPECT × their height). 0 V flags at the
 *           left edge, the trigger flag at the right edge, one end tag per
 *           trace right of the screen ("CH1 INPUT / 500 mV/div" beside the
 *           screen when there is room: 'side'; otherwise a short "CH1" tag
 *           there and the full words in rows under the screen: 'row').
 *           A status row above the screen (OFF SCREEN at the top edge,
 *           NOT TRIGGERED) and the caption row under it (the time base, the
 *           caption, OFF SCREEN at the bottom edge), then the note.
 *   GRAPH   graphLayout · graphX / graphY · curveD · markerAt
 *           A plot with tick labels outside it (a tick LABEL is dropped
 *           when two would touch, never the tick; the first and last are
 *           always labeled), axis titles, band words above the plot, one
 *           end-of-line label per curve right of the plot, and the marker's
 *           value words in the header.
 *   METER   meterLayout · METER_POSITIONS · JACKS
 *           A handheld multimeter at true proportions (1 : 1.8): the
 *           display window, the dial with its five positions (OFF, V DC,
 *           A DC, Ω, BEEP: the shared bench vocabulary), the three jacks
 *           (A, COM, VΩ) and the two leads, each in its own lane, ending in
 *           a probe stub labeled RED and BLACK.
 *   BLOCKS  blocksLayout
 *           Boxes in ONE row when they fit at 9 pt or more, otherwise two
 *           rows read left to right, then down: the arrow leaves the last
 *           box of the first row, turns the corner through the lane between
 *           the rows and enters the first box of the second row. Test
 *           points (TP1 …) sit on the wire with their flag above it.
 *
 *   minHeight(kind, ts) — the least panel height for a representative
 *   content with no clash (the scope also keeps a division ≥ SCOPE.MIN_DIV,
 *   the meter's value ≥ METER.VALUE_MIN_FS). A bench passes
 *   `minH: minHeight(kind)` (text scale 1: BenchStage multiplies it by ts,
 *   and the test proves minHeight(kind, ts) ≤ ts × minHeight(kind)).
 *
 * HOW TO USE: see the report "HOW TO USE THE PANELS" (the panels' own
 * headers repeat one worked call each).
 */
import { oswaldWidth } from '../../../grounding/art/sharedB/textWidth.ts';
import type { Pt, Rect } from '../../../grounding/art/sharedB/fit.ts';
import { DIVS_X, DIVS_Y } from '../../engine/scope.ts';
import { fmtSeconds, fmtVolts, sig } from '../../engine/fmt.ts';
import type { MeterMode, RedJack } from '../../engine/meter.ts';

export type { Pt, Rect };
export type { MeterMode, RedJack };

/* ══ words ══════════════════════════════════════════════════════════════ */

/** The display-text floor (charter §6, theme/legibility MIN_DISPLAY_PT). */
export const MIN_PT = 9;
/** sharedB Lbl: its Text top sits 0.72 × fs above `y`, its line box is 1.35 × fs tall. */
export const LBL_TOP = 0.72;
export const LBL_LINE = 1.35;
/** sharedB Lbl: letter spacing (pt) of the 'label' face (Oswald), not scaled by ts. */
export const LBL_SPACING = 0.5;
/** Share Tech Mono: every ASCII character advances 0.54 em (grounding humScope/geometry). */
export const MONO_EM = 0.54;
/** A character outside ASCII (µ, Ω, ×, −) may come from a fallback font: counted wide. */
export const MONO_WIDE_EM = 0.75;
/** A word box is never closer than this to another (pt). */
export const LABEL_GAP = 0.5;

export type Face = 'label' | 'mono';
export type Align = 'left' | 'center' | 'right';
export type Ink = 'a' | 'b' | 'c';

export type LabelBox = {
  id: string;
  /** What the word is (the panel picks its color from this). */
  role: string;
  text: string;
  /** Lbl's anchor: x by `align`, y as Lbl takes it. */
  x: number;
  y: number;
  fs: number;
  face: Face;
  align: Align;
  /** The printed line's box (estimated wide). */
  box: Rect;
  /** The keepOut id that holds this word (its flag, block, window): the word must stay inside it. */
  host?: string;
  ink?: Ink;
};

export type KeepOut = {
  id: string;
  r: Rect;
  /** Also checked against the other solid ones (two flags, two tags, two blocks). */
  solid?: boolean;
};

/** Anything labelClashes can check. */
export type Clashable = { w: number; h: number; labels: readonly LabelBox[]; keepOut: readonly KeepOut[] };

/** A font size at text scale ts, never under 9 pt. */
export const pt = (base: number, ts: number): number => Math.max(MIN_PT, base * ts);

/** The printed width of `text` (estimated wide). */
export function textWidth(text: string, fs: number, face: Face): number {
  if (face === 'mono') {
    let em = 0;
    for (const ch of text) em += (ch.codePointAt(0) ?? 0) < 128 ? MONO_EM : MONO_WIDE_EM;
    return em * fs;
  }
  return oswaldWidth(text, fs, LBL_SPACING);
}

/** Lbl's y that centers its line box on `cy`. */
export const yFor = (cy: number, fs: number): number => cy - (LBL_LINE * fs) / 2 + LBL_TOP * fs;

export function mkLabel(
  id: string,
  role: string,
  text: string,
  x: number,
  cy: number,
  fs: number,
  face: Face,
  align: Align,
  more: { host?: string; ink?: Ink } = {},
): LabelBox {
  const tw = textWidth(text, fs, face);
  const left = align === 'left' ? x : align === 'right' ? x - tw : x - tw / 2;
  const y = yFor(cy, fs);
  const out: LabelBox = { id, role, text, x, y, fs, face, align, box: { x: left, y: cy - (LBL_LINE * fs) / 2, w: tw, h: LBL_LINE * fs } };
  if (more.host) out.host = more.host;
  if (more.ink) out.ink = more.ink;
  return out;
}

/* ── rectangles ── */

/** Do a and b overlap (touching edges do not; `gap` widens the test)? */
export function overlaps(a: Rect, b: Rect, gap = 0): boolean {
  const e = 1e-6;
  return a.x < b.x + b.w + gap - e && b.x < a.x + a.w + gap - e && a.y < b.y + b.h + gap - e && b.y < a.y + a.h + gap - e;
}
export function contains(outer: Rect, inner: Rect, tol = 0.5): boolean {
  return inner.x >= outer.x - tol && inner.y >= outer.y - tol && inner.x + inner.w <= outer.x + outer.w + tol && inner.y + inner.h <= outer.y + outer.h + tol;
}
const segRect = (a: Pt, b: Pt, half: number): Rect => ({ x: Math.min(a.x, b.x) - half, y: Math.min(a.y, b.y) - half, w: Math.abs(b.x - a.x) + 2 * half, h: Math.abs(b.y - a.y) + 2 * half });
const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));

/** Every legibility problem of a layout (empty = every word reads). */
export function labelClashes(L: Clashable): string[] {
  const out: string[] = [];
  const P: Rect = { x: 0, y: 0, w: L.w, h: L.h };
  const hosts = new Map(L.keepOut.map((k) => [k.id, k.r] as const));
  for (const l of L.labels) {
    if (!(l.fs >= MIN_PT - 1e-9)) out.push(`${l.id}: ${l.fs} pt is under ${MIN_PT} pt`);
    if (!contains(P, l.box, 0.01)) out.push(`${l.id} ("${l.text}") runs off the panel`);
    if (l.host) {
      const hr = hosts.get(l.host);
      if (!hr) out.push(`${l.id}: no host ${l.host}`);
      else if (!contains(hr, l.box)) out.push(`${l.id} ("${l.text}") does not fit inside ${l.host}`);
    }
    for (const k of L.keepOut) {
      if (k.id === l.host) continue;
      if (overlaps(l.box, k.r)) out.push(`${l.id} ("${l.text}") covers ${k.id}`);
    }
  }
  for (let i = 0; i < L.labels.length; i++) {
    for (let j = i + 1; j < L.labels.length; j++) {
      const a = L.labels[i];
      const b = L.labels[j];
      if (overlaps(a.box, b.box, LABEL_GAP)) out.push(`${a.id} ("${a.text}") touches ${b.id} ("${b.text}")`);
    }
  }
  const solid = L.keepOut.filter((k) => k.solid);
  for (let i = 0; i < solid.length; i++) {
    if (!contains(P, solid[i].r, 0.01)) out.push(`${solid[i].id} runs off the panel`);
    for (let j = i + 1; j < solid.length; j++) if (overlaps(solid[i].r, solid[j].r)) out.push(`${solid[i].id} overlaps ${solid[j].id}`);
  }
  return out;
}

/* ── flowing words into lines ── */

type Line = { text: string; x: number; line: number };

/** Greedy word flow: line 0 runs [l0, r0], the next lines [l, r]. A word too
 *  long for a line stands alone on it (and labelClashes then reports it). */
function flowWords(words: readonly string[], fs: number, face: Face, l0: number, r0: number, l: number, r: number, firstLine = 0): Line[] {
  const out: Line[] = [];
  let line = firstLine;
  let cur = '';
  const bounds = (k: number) => (k === 0 ? [l0, r0] : [l, r]);
  for (const w of words) {
    const tryText = cur ? `${cur} ${w}` : w;
    const [a, b] = bounds(line);
    if (textWidth(tryText, fs, face) <= b - a + 1e-9) {
      cur = tryText;
      continue;
    }
    if (cur) out.push({ text: cur, x: a, line });
    else if (line === 0 && firstLine === 0) {
      // the first word does not fit beside the line-0 items: start on line 1
      line++;
      const [a1, b1] = bounds(line);
      if (textWidth(w, fs, face) <= b1 - a1 + 1e-9) {
        cur = w;
        continue;
      }
      out.push({ text: w, x: a1, line });
      line++;
      cur = '';
      continue;
    }
    line++;
    cur = w;
  }
  if (cur) out.push({ text: cur, x: bounds(line)[0], line });
  return out;
}

/** Centers for boxes of height h_i that want centers want_i, kept `gap`
 *  apart inside [top, bottom], in the input order. */
function spread(items: readonly { want: number; h: number }[], top: number, bottom: number, gap: number): number[] {
  const idx = items.map((_, i) => i).sort((a, b) => items[a].want - items[b].want);
  const c = items.map((it) => it.want);
  let prev = -Infinity;
  for (const i of idx) {
    const lo = prev === -Infinity ? top + items[i].h / 2 : prev + gap + items[i].h / 2;
    c[i] = Math.max(c[i], lo);
    prev = c[i] + items[i].h / 2;
  }
  let next = Infinity;
  for (let k = idx.length - 1; k >= 0; k--) {
    const i = idx[k];
    const hi = next === Infinity ? bottom - items[i].h / 2 : next - gap - items[i].h / 2;
    c[i] = Math.min(c[i], hi);
    next = c[i] - items[i].h / 2;
  }
  return c;
}

const f2 = (n: number): string => (Math.round(n * 100) / 100).toString();

/** Line weights and small drawn sizes the panels use (all × ts). */
export const STROKE = {
  /** a scope trace, its phosphor glow under it, and the glow's blur */
  trace: 1.3,
  traceGlow: 3.6,
  glowBlur: 2,
  /** a graph curve */
  curve: 1.6,
  /** an end tag's leader and its line-style sample */
  leader: 0.9,
  swatch: 1.5,
  /** a tag's / a plot's corner radius */
  corner: 2,
  /** grid lines; a tick mark's length outside the plot */
  grid: 0.6,
  tick: 3,
  /** the marker: dot radius, its ring's width, its drop lines */
  markerDot: 3,
  markerRing: 1.4,
  drop: 0.9,
  /** a block's edge, lit edge */
  blockEdge: 1,
  blockLit: 1.8,
  /** a test point's pole, and the probe drawn under a test point (width, gap below the wire) */
  pole: 0.8,
  probeW: 6,
  probeGap: 3,
  /** the meter's selector pointer width, × the knob radius */
  pointer: 0.16,
} as const;

/* ══ SCOPE ══════════════════════════════════════════════════════════════ */

export const SCOPE = {
  /** outer padding of the panel (× ts) */
  PAD: 4,
  /** the glass bezel around the graticule (× ts; ScopeGlass `bezel`) */
  BEZEL: 2,
  /** status, time base and caption words (pt at ts 1) */
  ROW_FS: 9.5,
  /** a status / caption row's height, × its font size */
  ROW_LINE: 1.45,
  /** end tags and channel rows (pt at ts 1) */
  TAG_FS: 9,
  /** the second line of a side tag sits this far (× fs) under the first */
  TAG_STEP: 1.42,
  /** inner padding of a tag (× ts) */
  TAG_PAD: 1,
  /** the 0 V and trigger flags' digit (pt at ts 1) */
  MARK_FS: 9,
  /** a flag's padding around its digit, and the length of its point (× ts) */
  MARK_PAD: 2,
  MARK_POINT: 4,
  /** room between the flags of two channels whose 0 V lines coincide (× ts) */
  MARK_GAP: 1,
  /** the trigger flag column's gap to the tags (× ts) */
  TRIG_GAP: 2,
  /** the leader from the screen's right edge to an end tag (× ts) */
  LEADER: 6,
  /** a line-style sample in a tag or a channel row, and its gap to the words (× ts) */
  SWATCH: 14,
  SWATCH_GAP: 3,
  /** end tags kept this far apart (× ts) */
  TAG_GAP: 2,
  /** gap between word groups in a row (× ts) */
  WORD_GAP: 8,
  /** gap between the screen's bezel and the caption row (× ts) */
  CAPTION_GAP: 2,
  /** the widest a division may be, × its height (square-ish divisions) */
  MAX_ASPECT: 1.6,
  /** a division smaller than this (dp) is too small to read: minHeight keeps it */
  MIN_DIV: 9,
  /** above this many samples, a trace keeps each column's lowest and highest sample */
  MAX_TRACE_POINTS: 4096,
} as const;

export type ScopeTraceSpec = {
  /** "CH1 INPUT" */
  label: string;
  /** volts per division, as printed ("500 mV/div": voltsPerDivText) */
  scale: string;
  /** where 0 V sits, divisions above the screen's center (default 0) */
  zeroDiv?: number;
  /** where the trace ends at the right edge, divisions above the center (traceExtent) */
  endDiv?: number;
  /** the trace left the screen at the top / bottom edge (traceExtent) */
  offTop?: boolean;
  offBottom?: boolean;
  ink?: Ink;
};

export type ScopeOpts = {
  traces?: readonly ScopeTraceSpec[];
  /** "1 ms/div" (timePerDivText) */
  timeBase?: string;
  caption?: string;
  note?: string;
  trigger?: { levelDiv: number; armed: boolean } | null;
};

export type ScopeFlag = { id: string; tip: Pt; r: Rect; dir: 'right' | 'left'; off: 'top' | 'bottom' | null };
export type ScopeTagPlace = { id: string; r: Rect; from: Pt; to: Pt; swatch: { x0: number; x1: number; y: number } | null };

export type ScopeLayout = {
  kind: 'scope';
  w: number;
  h: number;
  ts: number;
  mode: 'side' | 'row';
  /** the graticule (inside the bezel) */
  grat: Rect;
  bezel: number;
  divW: number;
  divH: number;
  cx: number;
  cy: number;
  traces: { name: string; digit: string; ink: Ink; zero: ScopeFlag; tag: ScopeTagPlace; rowSwatch: { x0: number; x1: number; y: number } | null }[];
  trig: ScopeFlag | null;
  labels: LabelBox[];
  keepOut: KeepOut[];
};

const INKS: readonly Ink[] = ['a', 'b', 'c'];

/** "CH2" from "CH2 OUTPUT"; CHn by position otherwise. */
export function chanName(label: string, i: number): string {
  const m = /^CH\s?(\d)/i.exec(label.trim());
  return `CH${m ? m[1] : String(i + 1)}`;
}
/** "500 mV/div" (fmt.ts fmtVolts). */
export const voltsPerDivText = (vpd: number): string => `${fmtVolts(vpd)}/div`;
/** "1 ms/div" (fmt.ts fmtSeconds). */
export const timePerDivText = (tpd: number): string => `${fmtSeconds(tpd)}/div`;

const HALF_Y = DIVS_Y / 2;
const EDGE = HALF_Y * (1 + 1e-9);

/** Where a trace sits in divisions (no layout needed): its end at the right
 *  edge (clamped to the screen) and whether it left the screen. The edge
 *  test is engine/scope.ts's own (± DIVS_Y / 2 divisions, 1e-9 relative). */
export function traceExtent(samples: ArrayLike<number>, voltsPerDiv: number, zeroDiv = 0): { endDiv: number; offTop: boolean; offBottom: boolean } {
  let offTop = false;
  let offBottom = false;
  let last = zeroDiv;
  for (let i = 0; i < samples.length; i++) {
    const v = samples[i];
    if (!Number.isFinite(v)) continue;
    const d = v / voltsPerDiv + zeroDiv;
    if (d > EDGE) offTop = true;
    if (d < -EDGE) offBottom = true;
    last = d;
  }
  return { endDiv: clamp(last, -HALF_Y, HALF_Y), offTop, offBottom };
}

type ScopeGeo = Pick<ScopeLayout, 'grat' | 'divW' | 'divH' | 'cx' | 'cy'>;

/** Divisions above the center → y on the screen (not clamped). */
export const divToY = (L: ScopeGeo, div: number): number => L.cy - div * L.divH;

function clipToBand(raw: readonly Pt[], top: number, bot: number): Pt[] {
  const out: Pt[] = [];
  const cl = (y: number) => clamp(y, top, bot);
  for (let i = 0; i < raw.length; i++) {
    const p = raw[i];
    if (i > 0) {
      const q = raw[i - 1];
      const ts: number[] = [];
      for (const e of [top, bot]) if ((q.y - e) * (p.y - e) < 0) ts.push((e - q.y) / (p.y - q.y));
      ts.sort((a, b) => a - b);
      for (const t of ts) out.push({ x: q.x + (p.x - q.x) * t, y: cl(q.y + (p.y - q.y) * t) });
    }
    out.push({ x: p.x, y: cl(p.y) });
  }
  return out;
}

/**
 * The trace on the screen. `samples` are volts, evenly spaced over the
 * screen's time span with renderWave's spacing (sample i at i ÷ n of the
 * span; the end time itself is not included), so sample i sits at
 * x = left + i ÷ n × width. A trace that runs past the top or bottom is drawn
 * flat along that edge (the crossing point is exact) and its flag is set,
 * as on a real scope. Above SCOPE.MAX_TRACE_POINTS samples each column keeps
 * its lowest and highest sample in time order.
 */
export function tracePoints(samples: ArrayLike<number>, voltsPerDiv: number, zeroDiv: number, L: ScopeGeo): { pts: Pt[]; offTop: boolean; offBottom: boolean; left: boolean } {
  const n = samples.length;
  const raw: Pt[] = [];
  const g = L.grat;
  const yOf = (v: number) => divToY(L, v / voltsPerDiv + zeroDiv);
  if (n <= SCOPE.MAX_TRACE_POINTS) {
    for (let i = 0; i < n; i++) if (Number.isFinite(samples[i])) raw.push({ x: g.x + (i / n) * g.w, y: yOf(samples[i]) });
  } else {
    const cols = Math.max(2, Math.round(g.w));
    for (let c = 0; c < cols; c++) {
      const i0 = Math.floor((c / cols) * n);
      const i1 = Math.max(i0 + 1, Math.floor(((c + 1) / cols) * n));
      let lo = i0;
      let hi = i0;
      for (let i = i0; i < i1 && i < n; i++) {
        if (samples[i] < samples[lo]) lo = i;
        if (samples[i] > samples[hi]) hi = i;
      }
      for (const i of lo <= hi ? [lo, hi] : [hi, lo]) if (Number.isFinite(samples[i])) raw.push({ x: g.x + (i / n) * g.w, y: yOf(samples[i]) });
    }
  }
  const ext = traceExtent(samples, voltsPerDiv, zeroDiv);
  return { pts: clipToBand(raw, g.y, g.y + g.h), offTop: ext.offTop, offBottom: ext.offBottom, left: ext.offTop || ext.offBottom };
}

/** tracePoints as an SVG path. */
export function traceD(samples: ArrayLike<number>, voltsPerDiv: number, zeroDiv: number, L: ScopeGeo): { d: string; offTop: boolean; offBottom: boolean; left: boolean } {
  const t = tracePoints(samples, voltsPerDiv, zeroDiv, L);
  return { d: t.pts.map((p, i) => `${i ? 'L' : 'M'}${f2(p.x)} ${f2(p.y)}`).join(' '), offTop: t.offTop, offBottom: t.offBottom, left: t.left };
}

const DEFAULT_SCOPE_TRACE: ScopeTraceSpec = { label: 'CH1', scale: '500 mV/div' };

export function scopeLayout(w: number, h: number, ts: number, opts: ScopeOpts = {}): ScopeLayout {
  const S = SCOPE;
  const tr = (opts.traces && opts.traces.length ? opts.traces : [DEFAULT_SCOPE_TRACE]).slice(0, 3);
  const n = tr.length;
  const pad = S.PAD * ts;
  const bezel = S.BEZEL * ts;
  const fsRow = pt(S.ROW_FS, ts);
  const rowH = fsRow * S.ROW_LINE;
  const fsTag = pt(S.TAG_FS, ts);
  const fsMark = pt(S.MARK_FS, ts);
  const markH = fsMark * LBL_LINE + 2 * S.MARK_PAD * ts;
  const markBody = textWidth('8', fsMark, 'mono') + 2 * S.MARK_PAD * ts;
  const markW = markBody + S.MARK_POINT * ts;
  const names = tr.map((t, i) => chanName(t.label, i));
  const inks = tr.map((t, i) => t.ink ?? INKS[i]);
  const contentL = pad;
  const contentR = w - pad;
  const gapX = S.WORD_GAP * ts;

  // ── the rows under the screen: they span the panel, so they never depend on the screen's size
  const tb = opts.timeBase ?? '';
  const tbW = tb ? textWidth(tb, fsRow, 'mono') : 0;
  const offSlot = textWidth(`${names.join(', ')} OFF SCREEN`, fsRow, 'label');
  const capStart = contentL + (tbW ? tbW + gapX : 0);
  const capLines = flowWords((opts.caption ?? '').split(/\s+/).filter(Boolean), fsRow, 'label', capStart, contentR - offSlot - gapX, contentL, contentR);
  const noteFirst = capLines.length ? capLines[capLines.length - 1].line + 1 : 1;
  const noteLines = flowWords((opts.note ?? '').split(/\s+/).filter(Boolean), fsRow, 'label', contentL, contentR, contentL, contentR, noteFirst);
  const bottomLines = Math.max(1, ...capLines.map((l) => l.line + 1), ...noteLines.map((l) => l.line + 1));

  // channel rows (row mode): "[style] CH1 INPUT 500 mV/div", flowing
  const chanItems = tr.map((t) => `${t.label} ${t.scale}`);
  const chanPlace: { x: number; line: number }[] = [];
  {
    let x = contentL;
    let line = 0;
    for (const text of chanItems) {
      const iw = (S.SWATCH + S.SWATCH_GAP) * ts + textWidth(text, fsTag, 'label');
      if (x > contentL && x + iw > contentR) {
        line++;
        x = contentL;
      }
      chanPlace.push({ x, line });
      x += iw + gapX * 1.5;
    }
  }
  const chanLines = chanPlace.length ? chanPlace[chanPlace.length - 1].line + 1 : 0;
  const chanRowH = fsTag * S.ROW_LINE;

  // ── the right column: trigger flag, then the end tags
  const trigW = opts.trigger ? markW + S.TRIG_GAP * ts : 0;
  const sideTextW = Math.max(...tr.map((t) => Math.max(textWidth(t.label, fsTag, 'label'), textWidth(t.scale, fsTag, 'mono'))));
  const sideTagW = (S.SWATCH + S.SWATCH_GAP + 2 * S.TAG_PAD) * ts + sideTextW;
  const sideTagH = (LBL_LINE + S.TAG_STEP) * fsTag + 2 * S.TAG_PAD * ts;
  const rowTagW = Math.max(...names.map((nm) => textWidth(nm, fsTag, 'label'))) + 4 * S.TAG_PAD * ts;
  const rowTagH = LBL_LINE * fsTag + 2 * S.TAG_PAD * ts;
  const leftM = n * (markW + S.MARK_GAP * ts);

  const fit = (mode: 'side' | 'row') => {
    const rightCol = trigW + S.LEADER * ts + (mode === 'side' ? sideTagW : rowTagW);
    const fixedW = 2 * pad + leftM + 2 * bezel + rightCol;
    const fixedH = 2 * pad + rowH + 2 * bezel + S.CAPTION_GAP * ts + bottomLines * rowH + (mode === 'row' ? chanLines * chanRowH : 0);
    const aw = w - fixedW;
    const ah = h - fixedH;
    const divH = Math.max(0, Math.min(ah / DIVS_Y, aw / DIVS_X));
    const divW = Math.max(0, Math.min(aw / DIVS_X, divH * S.MAX_ASPECT));
    const tagsFit = mode === 'row' || n * sideTagH + (n - 1) * S.TAG_GAP * ts <= DIVS_Y * divH + 2 * bezel;
    return { mode, rightCol, divH, divW, tagsFit };
  };
  const side = fit('side');
  const row = fit('row');
  const F = side.tagsFit && side.divH >= row.divH - 0.5 ? side : row;
  const { mode, divH, divW, rightCol } = F;

  const gw = DIVS_X * divW;
  const gh = DIVS_Y * divH;
  const groupW = leftM + 2 * bezel + gw + rightCol;
  const groupL = Math.max(pad, (w - groupW) / 2);
  const gx = groupL + leftM + bezel;
  const stackH = rowH + 2 * bezel + gh + S.CAPTION_GAP * ts + bottomLines * rowH + (mode === 'row' ? chanLines * chanRowH : 0);
  const top = Math.max(pad, (h - stackH) / 2);
  const gy = top + rowH + bezel;
  const grat: Rect = { x: gx, y: gy, w: gw, h: gh };
  const cx = gx + gw / 2;
  const cy = gy + gh / 2;
  const topCy = top + rowH / 2;
  const bottomTop = gy + gh + bezel + S.CAPTION_GAP * ts;
  const lineCy = (k: number) => bottomTop + (k + 0.5) * rowH;
  const chanTop = bottomTop + bottomLines * rowH;

  const labels: LabelBox[] = [];
  const keepOut: KeepOut[] = [{ id: 'screen', r: { x: gx - bezel, y: gy - bezel, w: gw + 2 * bezel, h: gh + 2 * bezel } }];

  // status row above the screen
  const tops = names.filter((_, i) => tr[i].offTop);
  if (tops.length) labels.push(mkLabel('off_top', 'offscreen', `${tops.join(', ')} OFF SCREEN`, gx, topCy, fsRow, 'label', 'left'));
  if (opts.trigger && !opts.trigger.armed) labels.push(mkLabel('untriggered', 'untriggered', 'NOT TRIGGERED', contentR, topCy, fsRow, 'label', 'right'));

  // caption rows
  if (tb) labels.push(mkLabel('timebase', 'timebase', tb, contentL, lineCy(0), fsRow, 'mono', 'left'));
  capLines.forEach((l, k) => labels.push(mkLabel(`caption${k}`, 'caption', l.text, l.x, lineCy(l.line), fsRow, 'label', 'left')));
  noteLines.forEach((l, k) => labels.push(mkLabel(`note${k}`, 'note', l.text, l.x, lineCy(l.line), fsRow, 'label', 'left')));
  const bots = names.filter((_, i) => tr[i].offBottom);
  if (bots.length) labels.push(mkLabel('off_bottom', 'offscreen', `${bots.join(', ')} OFF SCREEN`, contentR, lineCy(0), fsRow, 'label', 'right'));

  // A flag's body stays inside the screen's band (its point still marks the
  // true level), so a flag at the top or bottom edge never pushes into the rows.
  const flagTop = (y: number) => clamp(y - markH / 2, gy - bezel, Math.max(gy - bezel, gy + gh + bezel - markH));

  // 0 V flags at the left edge: coincident ones stand side by side
  const zeroYs = tr.map((t) => divToY({ grat, divW, divH, cx, cy }, clamp(t.zeroDiv ?? 0, -HALF_Y, HALF_Y)));
  const cols: number[] = new Array(n).fill(0);
  const order = zeroYs.map((_, i) => i).sort((a, b) => zeroYs[a] - zeroYs[b] || a - b);
  const placed: { i: number; col: number }[] = [];
  for (const i of order) {
    let col = 0;
    while (placed.some((p) => p.col === col && Math.abs(flagTop(zeroYs[p.i]) - flagTop(zeroYs[i])) < markH + S.MARK_GAP * ts)) col++;
    cols[i] = col;
    placed.push({ i, col });
  }

  // end tags right of the screen
  const tagX = gx + gw + bezel + trigW + S.LEADER * ts;
  const tagH = mode === 'side' ? sideTagH : rowTagH;
  const tagW = mode === 'side' ? sideTagW : rowTagW;
  const endYs = tr.map((t) => divToY({ grat, divW, divH, cx, cy }, clamp(t.endDiv ?? t.zeroDiv ?? 0, -HALF_Y, HALF_Y)));
  const tagCs = spread(endYs.map((y) => ({ want: y, h: tagH })), gy - bezel, gy + gh + bezel, S.TAG_GAP * ts);

  const traces: ScopeLayout['traces'] = tr.map((t, i) => {
    const name = names[i];
    const digit = name.replace(/^CH/, '');
    const zd = t.zeroDiv ?? 0;
    const tipX = gx - bezel - cols[i] * (markW + S.MARK_GAP * ts);
    const zr: Rect = { x: tipX - markW, y: flagTop(zeroYs[i]), w: markW, h: markH };
    const zero: ScopeFlag = { id: `zero${i}`, tip: { x: tipX, y: zeroYs[i] }, r: zr, dir: 'right', off: zd > HALF_Y ? 'top' : zd < -HALF_Y ? 'bottom' : null };
    keepOut.push({ id: zero.id, r: zr, solid: true });
    labels.push(mkLabel(`zero${i}_digit`, 'zeroDigit', digit, zr.x + markBody / 2, zr.y + markH / 2, fsMark, 'mono', 'center', { host: zero.id, ink: inks[i] }));

    const tc = tagCs[i];
    const r: Rect = { x: tagX, y: tc - tagH / 2, w: tagW, h: tagH };
    const tagId = `tag${i}`;
    keepOut.push({ id: tagId, r, solid: true });
    let swatch: ScopeTagPlace['swatch'] = null;
    if (mode === 'side') {
      const l1 = r.y + S.TAG_PAD * ts + (LBL_LINE * fsTag) / 2;
      swatch = { x0: r.x + S.TAG_PAD * ts, x1: r.x + (S.TAG_PAD + S.SWATCH) * ts, y: l1 };
      const tx = r.x + (S.TAG_PAD + S.SWATCH + S.SWATCH_GAP) * ts;
      labels.push(mkLabel(`tag${i}_label`, 'tagLabel', t.label, tx, l1, fsTag, 'label', 'left', { host: tagId, ink: inks[i] }));
      labels.push(mkLabel(`tag${i}_scale`, 'tagScale', t.scale, tx, l1 + S.TAG_STEP * fsTag, fsTag, 'mono', 'left', { host: tagId, ink: inks[i] }));
    } else {
      labels.push(mkLabel(`tag${i}_name`, 'tagLabel', name, r.x + 2 * S.TAG_PAD * ts, tc, fsTag, 'label', 'left', { host: tagId, ink: inks[i] }));
    }
    const tag: ScopeTagPlace = { id: tagId, r, from: { x: tagX - S.LEADER * ts, y: endYs[i] }, to: { x: tagX, y: tc }, swatch };

    let rowSwatch: ScopeLayout['traces'][number]['rowSwatch'] = null;
    if (mode === 'row') {
      const cp = chanPlace[i];
      const ccy = chanTop + (cp.line + 0.5) * chanRowH;
      rowSwatch = { x0: cp.x, x1: cp.x + S.SWATCH * ts, y: ccy };
      keepOut.push({ id: `chan${i}_style`, r: { x: cp.x, y: ccy - ts, w: S.SWATCH * ts, h: 2 * ts } });
      labels.push(mkLabel(`chan${i}`, 'chanRow', chanItems[i], cp.x + (S.SWATCH + S.SWATCH_GAP) * ts, ccy, fsTag, 'label', 'left', { ink: inks[i] }));
    }
    return { name, digit, ink: inks[i], zero, tag, rowSwatch };
  });

  let trig: ScopeFlag | null = null;
  if (opts.trigger) {
    const ld = opts.trigger.levelDiv;
    const y = divToY({ grat, divW, divH, cx, cy }, clamp(Number.isFinite(ld) ? ld : 0, -HALF_Y, HALF_Y));
    const tip = { x: gx + gw + bezel, y };
    const r: Rect = { x: tip.x, y: flagTop(y), w: markW, h: markH };
    trig = { id: 'trig', tip, r, dir: 'left', off: ld > HALF_Y ? 'top' : ld < -HALF_Y ? 'bottom' : null };
    keepOut.push({ id: 'trig', r, solid: true });
    labels.push(mkLabel('trig_digit', 'trigDigit', 'T', tip.x + S.MARK_POINT * ts + markBody / 2, r.y + markH / 2, fsMark, 'mono', 'center', { host: 'trig' }));
  }

  return { kind: 'scope', w, h, ts, mode, grat, bezel, divW, divH, cx, cy, traces, trig, labels, keepOut };
}

/* ══ GRAPH ══════════════════════════════════════════════════════════════ */

export const GRAPH = {
  /** outer padding (× ts) */
  PAD: 4,
  /** tick labels (Share Tech Mono, pt at ts 1) */
  TICK_FS: 9,
  /** titles, band words, end labels, marker words (pt at ts 1) */
  LABEL_FS: 9.5,
  /** a header / band row's height, × its font size */
  ROW_LINE: 1.45,
  /** a y tick label's right edge to the plot (× ts) */
  TICK_GAP: 3,
  /** the x tick row's gap under the plot (× ts) */
  XROW_GAP: 2,
  /** least space between two x tick labels / two y tick labels (× ts) */
  XLABEL_GAP: 3,
  YLABEL_GAP: 1,
  /** an end label: its leader, its line-style sample, its gap to the words (× ts) */
  END_LEAD: 3,
  END_SWATCH: 12,
  END_GAP: 3,
  /** end labels kept apart (× ts) */
  END_SPACE: 1,
  /** gap between header items / band words (× ts) */
  WORD_GAP: 8,
  /** a plot shorter than this (dp) is reported as a clash */
  MIN_PLOT_H: 24,
} as const;

export type AxisSpec = {
  min: number;
  max: number;
  /** 'log' for frequency (x only) */
  scale?: 'lin' | 'log';
  ticks: readonly number[];
  /** "FREQUENCY (Hz)" */
  label: string;
  /** a tick value → its label (compose fmt.ts) */
  format: (v: number) => string;
};

export type GraphOpts = {
  title?: string;
  /** the marker's value words ("1.592 kHz · −3.01 dB") */
  markerText?: string;
  bands?: readonly { x0: number; x1: number; label: string }[];
  /** one per curve, in order: its end label and the y of its last point */
  curves?: readonly { label: string; endY?: number; ink?: Ink }[];
};

export type GraphLayout = {
  kind: 'graph';
  w: number;
  h: number;
  ts: number;
  plot: Rect;
  x: AxisSpec;
  y: AxisSpec;
  xTicks: { v: number; x: number; labeled: boolean }[];
  yTicks: { v: number; y: number; labeled: boolean }[];
  ends: { i: number; ink: Ink; from: Pt; to: Pt; swatch: { x0: number; x1: number; y: number } }[];
  bands: { i: number; x0: number; x1: number }[];
  labels: LabelBox[];
  keepOut: KeepOut[];
};

/** The audio band's log frequency axis: 20 Hz to 20 kHz, ticks 20 … 20 k. */
export const AUDIO_FREQ_TICKS_HZ: readonly number[] = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10_000, 20_000];
export function freqAxis(label = 'FREQUENCY (Hz)', min = 20, max = 20_000, ticks: readonly number[] = AUDIO_FREQ_TICKS_HZ): AxisSpec {
  return { min, max, scale: 'log', ticks, label, format: (f) => (f >= 1000 ? `${sig(f / 1000)} k` : sig(f)) };
}
/** A level axis in dB: "+3", "0", "−3" … */
export function dbAxis(min: number, max: number, ticks: readonly number[], label = 'LEVEL (dB)'): AxisSpec {
  return { min, max, scale: 'lin', ticks, label, format: (v) => (v > 0 ? `+${sig(v)}` : sig(v)) };
}
/** A linear time axis printed in one unit (the unit is in the axis title). */
export function timeAxis(min: number, max: number, ticks: readonly number[], unit: 'µs' | 'ms' | 's' = 'ms', label = `TIME (${unit})`): AxisSpec {
  const k = unit === 'µs' ? 1e6 : unit === 'ms' ? 1e3 : 1;
  return { min, max, scale: 'lin', ticks, label, format: (t) => sig(t * k) };
}
/** A plain linear axis. */
export function linAxis(min: number, max: number, ticks: readonly number[], label: string, format: (v: number) => string = (v) => sig(v)): AxisSpec {
  return { min, max, scale: 'lin', ticks, label, format };
}

type GraphMap = Pick<GraphLayout, 'plot' | 'x' | 'y'>;

const isLog = (a: AxisSpec) => a.scale === 'log' && a.min > 0 && a.max > a.min;
/** Data x → screen x (not clamped; NaN for a non-positive x on a log axis). */
export function graphX(L: GraphMap, v: number): number {
  const a = L.x;
  const t = isLog(a) ? (v > 0 ? Math.log(v / a.min) / Math.log(a.max / a.min) : NaN) : (v - a.min) / (a.max - a.min);
  return L.plot.x + t * L.plot.w;
}
/** Data y → screen y (not clamped). */
export function graphY(L: GraphMap, v: number): number {
  const a = L.y;
  return L.plot.y + ((a.max - v) / (a.max - a.min)) * L.plot.h;
}
const inAxis = (a: AxisSpec, v: number) => Number.isFinite(v) && v >= Math.min(a.min, a.max) - 1e-9 * Math.abs(a.max - a.min) && v <= Math.max(a.min, a.max) + 1e-9 * Math.abs(a.max - a.min) && (!isLog(a) || v > 0);

/** Keep the first and last label; keep an inner one only when it touches
 *  neither the label kept before it nor the last one. Returns kept flags. */
function dropTouching(boxes: readonly Rect[], horizontal: boolean, gap: number): boolean[] {
  const n = boxes.length;
  const keep = new Array(n).fill(false);
  if (!n) return keep;
  keep[0] = true;
  keep[n - 1] = true;
  const lo = (r: Rect) => (horizontal ? r.x : r.y);
  const hi = (r: Rect) => (horizontal ? r.x + r.w : r.y + r.h);
  let prev = 0;
  for (let i = 1; i < n - 1; i++) {
    if (lo(boxes[i]) >= hi(boxes[prev]) + gap && hi(boxes[i]) + gap <= lo(boxes[n - 1])) {
      keep[i] = true;
      prev = i;
    }
  }
  return keep;
}

export function graphLayout(w: number, h: number, ts: number, axes: { x: AxisSpec; y: AxisSpec }, opts: GraphOpts = {}): GraphLayout {
  const G = GRAPH;
  const pad = G.PAD * ts;
  const fsT = pt(G.TICK_FS, ts);
  const fsL = pt(G.LABEL_FS, ts);
  const rowH = fsL * G.ROW_LINE;
  const gapW = G.WORD_GAP * ts;
  const xs = axes.x;
  const ys = axes.y;
  const xTv = xs.ticks.filter((v) => inAxis(xs, v)).slice().sort((a, b) => a - b);
  const yTv = ys.ticks.filter((v) => inAxis(ys, v)).slice().sort((a, b) => b - a); // top to bottom
  const yText = yTv.map((v) => ys.format(v));
  const gutter = Math.max(0, ...yText.map((t) => textWidth(t, fsT, 'mono'))) + G.TICK_GAP * ts;
  const curves = opts.curves ?? [];
  const endW = curves.length ? (G.END_LEAD + G.END_SWATCH + G.END_GAP) * ts + Math.max(...curves.map((c) => textWidth(c.label, fsL, 'label'))) : 2 * ts;
  const plotX = pad + gutter;
  const plotR = w - pad - endW;
  const plotW = Math.max(1, plotR - plotX);
  const xMap = (v: number) => graphX({ plot: { x: plotX, y: 0, w: plotW, h: 1 }, x: xs, y: ys }, v);

  const labels: LabelBox[] = [];
  // ── header: title lines, then the y axis title (left) and the marker's words (right)
  const titleLines = flowWords((opts.title ?? '').split(/\s+/).filter(Boolean), fsL, 'label', pad, w - pad, pad, w - pad);
  let headerLines = titleLines.length ? titleLines[titleLines.length - 1].line + 1 : 0;
  const yLabW = textWidth(ys.label, fsL, 'label');
  const mkW = opts.markerText ? textWidth(opts.markerText, fsL, 'label') : 0;
  const axisLine = headerLines;
  const markerLine = opts.markerText && pad + yLabW + gapW + mkW > w - pad ? axisLine + 1 : axisLine;
  headerLines = markerLine + 1;

  // ── band words: over each band's visible middle, a second row when two would touch
  const bandPlace: { i: number; x0: number; x1: number; cx: number; row: number; tw: number }[] = [];
  (opts.bands ?? []).forEach((b, i) => {
    const a0 = clamp(Math.min(b.x0, b.x1), xs.min, xs.max);
    const a1 = clamp(Math.max(b.x0, b.x1), xs.min, xs.max);
    if (!(a1 > a0)) return;
    const x0 = xMap(a0);
    const x1 = xMap(a1);
    const tw = textWidth(b.label, fsL, 'label');
    const cx = clamp((x0 + x1) / 2, plotX + tw / 2, plotR - tw / 2);
    let row = 0;
    while (row < 1 && bandPlace.some((p) => p.row === row && Math.abs(p.cx - cx) < (p.tw + tw) / 2 + gapW / 2)) row++;
    bandPlace.push({ i, x0, x1, cx, row, tw });
  });
  const bandRows = bandPlace.length ? Math.max(...bandPlace.map((b) => b.row)) + 1 : 0;

  // ── vertical
  const top = pad + headerLines * rowH + bandRows * rowH;
  const plotY = top + 0.7 * fsT;
  const xTickCy = (pb: number) => pb + G.XROW_GAP * ts + LBL_LINE * fsT * 0.5 + 0.675 * fsT;
  const bottomStack = G.XROW_GAP * ts + LBL_LINE * fsT + 0.675 * fsT + G.XROW_GAP * ts + LBL_LINE * fsL + pad;
  const plotH = Math.max(1, h - plotY - bottomStack);
  const plot: Rect = { x: plotX, y: plotY, w: plotW, h: plotH };
  const L0: GraphMap = { plot, x: xs, y: ys };
  const plotB = plot.y + plot.h;

  titleLines.forEach((l, k) => labels.push(mkLabel(`title${k}`, 'title', l.text, l.x, pad + (l.line + 0.5) * rowH, fsL, 'label', 'left')));
  labels.push(mkLabel('ylabel', 'axisTitle', ys.label, pad, pad + (axisLine + 0.5) * rowH, fsL, 'label', 'left'));
  if (opts.markerText) labels.push(mkLabel('marker_words', 'markerWords', opts.markerText, w - pad, pad + (markerLine + 0.5) * rowH, fsL, 'label', 'right'));
  bandPlace.forEach((b) => {
    const rcy = pad + headerLines * rowH + (b.row + 0.5) * rowH;
    labels.push(mkLabel(`band${b.i}`, 'band', (opts.bands ?? [])[b.i].label, b.cx, rcy, fsL, 'label', 'center'));
  });

  // y tick labels: right-aligned in the gutter
  const yPos = yTv.map((v) => graphY(L0, v));
  const yBoxes = yTv.map((v, k) => mkLabel(`ytick${k}`, 'tick', yText[k], plotX - G.TICK_GAP * ts, yPos[k], fsT, 'mono', 'right'));
  const yKeep = dropTouching(yBoxes.map((b) => b.box), false, G.YLABEL_GAP * ts);
  yBoxes.forEach((b, k) => yKeep[k] && labels.push(b));

  // x tick labels: centered on the tick, shifted inside the panel
  const xPos = xTv.map((v) => graphX(L0, v));
  const xcy = xTickCy(plotB);
  const xBoxes = xTv.map((v, k) => {
    const text = xs.format(v);
    const tw = textWidth(text, fsT, 'mono');
    const cxk = clamp(xPos[k], pad + tw / 2, w - pad - tw / 2);
    return mkLabel(`xtick${k}`, 'tick', text, cxk, xcy, fsT, 'mono', 'center');
  });
  const xKeep = dropTouching(xBoxes.map((b) => b.box), true, G.XLABEL_GAP * ts);
  xBoxes.forEach((b, k) => xKeep[k] && labels.push(b));

  // x axis title, centered under the plot
  const xtCy = xcy + 0.675 * fsT + G.XROW_GAP * ts + 0.675 * fsL;
  const xtW = textWidth(xs.label, fsL, 'label');
  labels.push(mkLabel('xlabel', 'axisTitle', xs.label, clamp(plot.x + plot.w / 2, pad + xtW / 2, w - pad - xtW / 2), xtCy, fsL, 'label', 'center'));

  // end-of-line labels right of the plot
  const keepOut: KeepOut[] = [{ id: 'plot', r: plot }];
  const endWant = curves.map((c) => clamp(graphY(L0, Number.isFinite(c.endY) ? (c.endY as number) : ys.min), plot.y, plotB));
  const endH = LBL_LINE * fsL;
  const endCs = spread(endWant.map((y) => ({ want: y, h: endH })), plot.y - 0.5 * endH, plotB + 0.5 * endH, G.END_SPACE * ts);
  const ends: GraphLayout['ends'] = curves.map((c, i) => {
    const ink = c.ink ?? INKS[i % 3];
    const sx0 = plot.x + plot.w + G.END_LEAD * ts;
    const sx1 = sx0 + G.END_SWATCH * ts;
    keepOut.push({ id: `end${i}_style`, r: { x: sx0, y: endCs[i] - ts, w: sx1 - sx0, h: 2 * ts } });
    labels.push(mkLabel(`end${i}`, 'endLabel', c.label, sx1 + G.END_GAP * ts, endCs[i], fsL, 'label', 'left', { ink }));
    return { i, ink, from: { x: plot.x + plot.w, y: endWant[i] }, to: { x: sx0, y: endCs[i] }, swatch: { x0: sx0, x1: sx1, y: endCs[i] } };
  });

  const L: GraphLayout = {
    kind: 'graph',
    w,
    h,
    ts,
    plot,
    x: xs,
    y: ys,
    xTicks: xTv.map((v, k) => ({ v, x: xPos[k], labeled: xKeep[k] })),
    yTicks: yTv.map((v, k) => ({ v, y: yPos[k], labeled: yKeep[k] })),
    ends,
    bands: bandPlace.map((b) => ({ i: b.i, x0: b.x0, x1: b.x1 })),
    labels,
    keepOut,
  };
  if (plot.h < G.MIN_PLOT_H) L.keepOut.push({ id: `plot_too_short_${f2(plot.h)}`, r: { x: -1, y: -1, w: 0.5, h: 0.5 }, solid: true });
  return L;
}

function clipSeg(p: Pt, q: Pt, r: Rect): [Pt, Pt] | null {
  let t0 = 0;
  let t1 = 1;
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const P = [-dx, dx, -dy, dy];
  const Q = [p.x - r.x, r.x + r.w - p.x, p.y - r.y, r.y + r.h - p.y];
  for (let i = 0; i < 4; i++) {
    if (P[i] === 0) {
      if (Q[i] < 0) return null;
    } else {
      const t = Q[i] / P[i];
      if (P[i] < 0) {
        if (t > t1) return null;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return null;
        if (t < t1) t1 = t;
      }
    }
  }
  return [
    { x: p.x + t0 * dx, y: p.y + t0 * dy },
    { x: p.x + t1 * dx, y: p.y + t1 * dy },
  ];
}

/** A curve through data points, clipped to the plot (a break where it leaves). */
export function curveD(points: readonly { x: number; y: number }[], L: GraphMap): string {
  const S: (Pt | null)[] = points.map((p) => {
    const x = graphX(L, p.x);
    const y = graphY(L, p.y);
    return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
  });
  let d = '';
  let pen: Pt | null = null;
  for (let i = 1; i < S.length; i++) {
    const a = S[i - 1];
    const b = S[i];
    if (!a || !b) {
      pen = null;
      continue;
    }
    const c = clipSeg(a, b, L.plot);
    if (!c) {
      pen = null;
      continue;
    }
    if (!pen || Math.abs(pen.x - c[0].x) > 1e-6 || Math.abs(pen.y - c[0].y) > 1e-6) d += `M${f2(c[0].x)} ${f2(c[0].y)} `;
    d += `L${f2(c[1].x)} ${f2(c[1].y)} `;
    pen = c[1];
  }
  return d.trim();
}

/** The marker: its dot and its two drop lines (down to the x axis, left to the y axis). */
export function markerAt(x: number, y: number, L: GraphMap): { dot: Pt; inside: boolean; dropX: [Pt, Pt]; dropY: [Pt, Pt] } {
  const p = L.plot;
  const sx = graphX(L, x);
  const sy = graphY(L, y);
  const inside = Number.isFinite(sx) && Number.isFinite(sy) && sx >= p.x - 1e-6 && sx <= p.x + p.w + 1e-6 && sy >= p.y - 1e-6 && sy <= p.y + p.h + 1e-6;
  const dot = { x: clamp(Number.isFinite(sx) ? sx : p.x, p.x, p.x + p.w), y: clamp(Number.isFinite(sy) ? sy : p.y + p.h, p.y, p.y + p.h) };
  return { dot, inside, dropX: [dot, { x: dot.x, y: p.y + p.h }], dropY: [dot, { x: p.x, y: dot.y }] };
}

/* ══ METER ══════════════════════════════════════════════════════════════ */

/** The meter in design units (DU): a handheld 100 wide × 180 tall (1 : 1.8, a
 *  real handheld's proportion: about 90 × 160 to 90 × 190 mm). */
export const METER = {
  PAD: 4,
  BODY_W: 100,
  BODY_H: 180,
  /** the holster's corner radius */
  BODY_R: 11,
  /** the face plate inset inside the holster */
  FACE_INSET: 5,
  /** the display window */
  WIN: { x: 8, y: 11, w: 84, h: 44, r: 3 },
  /** inside the window (DU) */
  WIN_PAD: 2.5,
  /** the selector: knob radius, the ring of position dots, where the words start */
  DIAL: { cx: 50, cy: 98, knob: 14, dots: 19, dotR: 1.3, words: 22.5 },
  /** jack centers (19 mm banana spacing is about 21 DU; these are 26 DU apart), hole and ring radii */
  JACK_Y: 150,
  JACK_X: { amp: 24, com: 50, v_ohm: 76 } as const,
  JACK_HOLE: 3,
  JACK_RING: 5.5,
  /** a plug's boot over its jack */
  PLUG_R: 6.5,
  /** the two cable lanes across the face (the upper one turns first) */
  LANES: [163, 171] as const,
  CABLE_W: 4,
  /** words on the face and the leads (pt at ts 1) */
  LABEL_FS: 9,
  SUB_FS: 9,
  WORD_FS: 9.5,
  /** the value's Text line height, × its font size */
  VALUE_LH: 1.12,
  /** the BEEP sounding mark's width (× ts) */
  BEEP_MARK: 9,
  /** minHeight keeps the value at least this big */
  VALUE_MIN_FS: 16,
  /** the leads right of the body (× ts): first riser after the body, the second riser, to the stub, stub length (max, min), probe thickness, the stub rows */
  STUB: { gap: 12, step: 9, toStub: 10, len: 70, minLen: 44, thick: 7, upper: 0.36, rowGap: 30 },
  /** a cable's rounded corner (× ts) */
  CORNER: 5,
  /** drawing details (DU): the face plate's corner, the two face screws (inset from the face's bottom corners, radius), the window recess's margin and corner */
  FACE_R: 7,
  SCREW_INSET: 4,
  SCREW_R: 1.6,
  RECESS_GROW: 1.2,
  RECESS_R: 3.5,
  /** a probe stub's parts, × the stub's length (handle, where the finger guard starts) and × its thickness (guard width, guard height) */
  PROBE: { handle: 0.78, guardAt: 0.74, guardW: 0.5, guardH: 1.4 },
} as const;

export type JackId = 'amp' | 'com' | 'v_ohm';
export const JACKS: readonly { id: JackId; label: string }[] = [
  { id: 'amp', label: 'A' },
  { id: 'com', label: 'COM' },
  { id: 'v_ohm', label: 'VΩ' },
];
/** The dial's five positions (the shared bench vocabulary), degrees from 12 o'clock, clockwise. */
export const METER_POSITIONS: readonly { mode: MeterMode; label: string; deg: number }[] = [
  { mode: 'off', label: 'OFF', deg: -120 },
  { mode: 'vdc', label: 'V DC', deg: -60 },
  { mode: 'adc', label: 'A DC', deg: 0 },
  { mode: 'ohms', label: 'Ω', deg: 60 },
  { mode: 'beep', label: 'BEEP', deg: 120 },
];
export const REFUSED_DASHES = '----';

export type MeterOpts = {
  display?: string;
  sub?: string;
  refused?: boolean;
  beep?: boolean;
  redJack?: RedJack;
  mode?: MeterMode;
  /** OPTIONAL (Case A, BENCH-E5, 2026-12-15; unset = the meter exactly as before): the leads leave the panel's TOP
   *  edge at these x (panel px), to probes drawn in the panel above. The body is centered (and kept clear of both x by
   *  the lane gap), each lead runs from its jack down to a lane under the jacks, out past the body and straight up to
   *  the top edge at its x; no probe stubs, no RED / BLACK words (the drawing above names them). Two leads on the same
   *  side never cross when the one whose jack is farther from that side goes to the outer x (red outer on the left,
   *  black outer on the right). */
  leadsUp?: { red: number; black: number };
};

export type MeterLead = { color: 'red' | 'black'; jack: JackId; d: string; pts: Pt[]; stub: Rect; tip: Pt };

export type MeterLayout = {
  kind: 'meter';
  w: number;
  h: number;
  ts: number;
  /** DU → screen scale */
  s: number;
  body: Rect;
  face: Rect;
  win: Rect;
  winInner: Rect;
  dial: { cx: number; cy: number; knob: number; dots: { mode: MeterMode; x: number; y: number; r: number; deg: number }[] };
  pointerDeg: number;
  jacks: { id: JackId; x: number; y: number; hole: number; ring: number }[];
  plugR: number;
  cableW: number;
  leads: MeterLead[];
  /** the value's font size and box (Text top = box.y, lineHeight = box.h) */
  value: { fs: number; box: Rect; text: string };
  beepMark: Rect | null;
  labels: LabelBox[];
  keepOut: KeepOut[];
  /** Present (true) only with `leadsUp`: the leads end at the top edge, and the stubs are empty (nothing to draw). */
  leadsUp?: true;
};

/** A polyline with rounded corners as an SVG path. */
function roundedD(pts: readonly Pt[], r: number): string {
  if (pts.length < 2) return '';
  let d = `M${f2(pts[0].x)} ${f2(pts[0].y)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const c = pts[i + 1];
    const l1 = Math.hypot(b.x - a.x, b.y - a.y);
    const l2 = Math.hypot(c.x - b.x, c.y - b.y);
    const k = Math.min(r, l1 / 2, l2 / 2);
    const p1 = { x: b.x + ((a.x - b.x) / (l1 || 1)) * k, y: b.y + ((a.y - b.y) / (l1 || 1)) * k };
    const p2 = { x: b.x + ((c.x - b.x) / (l2 || 1)) * k, y: b.y + ((c.y - b.y) / (l2 || 1)) * k };
    d += ` L${f2(p1.x)} ${f2(p1.y)} Q${f2(b.x)} ${f2(b.y)} ${f2(p2.x)} ${f2(p2.y)}`;
  }
  const z = pts[pts.length - 1];
  return `${d} L${f2(z.x)} ${f2(z.y)}`;
}

export function meterLayout(w: number, h: number, ts: number, opts: MeterOpts = {}): MeterLayout {
  const M = METER;
  const pad = M.PAD * ts;
  const fsLbl = pt(M.LABEL_FS, ts);
  const fsSub = pt(M.SUB_FS, ts);
  const fsWord = pt(M.WORD_FS, ts);
  const up = opts.leadsUp;
  const fixedStub = (M.STUB.gap + M.STUB.step + M.STUB.toStub) * ts;
  // leadsUp: the body alone, centered, its half width kept a lane gap (and a cable) short of the nearer exit x
  // and its two lanes no farther apart than the two exits (two leads on one side keep that spacing up the riser)
  const upRoom = up ? Math.min(Math.abs(up.red - w / 2), Math.abs(up.black - w / 2)) - M.STUB.gap * ts : 0;
  const upLane = up ? Math.abs(up.red - up.black) / (M.LANES[1] - M.LANES[0]) : 0;
  const s = up
    ? Math.max(0.05, Math.min((h - 2 * pad) / M.BODY_H, (w - 2 * pad) / M.BODY_W, (2 * upRoom) / (M.BODY_W + M.CABLE_W), upLane))
    : Math.max(0.05, Math.min((h - 2 * pad) / M.BODY_H, (w - 2 * pad - fixedStub - M.STUB.minLen * ts) / M.BODY_W));
  const bw = M.BODY_W * s;
  const bh = M.BODY_H * s;
  const stubLen = clamp(w - 2 * pad - bw - fixedStub, M.STUB.minLen * ts, M.STUB.len * ts);
  const groupW = up ? bw : bw + fixedStub + stubLen;
  const ox = Math.max(pad, (w - groupW) / 2);
  const oy = Math.max(pad, (h - bh) / 2);
  const X = (du: number) => ox + du * s;
  const Y = (du: number) => oy + du * s;
  const body: Rect = { x: ox, y: oy, w: bw, h: bh };
  const fi = M.FACE_INSET * s;
  const face: Rect = { x: ox + fi, y: oy + fi, w: bw - 2 * fi, h: bh - 2 * fi };
  const win: Rect = { x: X(M.WIN.x), y: Y(M.WIN.y), w: M.WIN.w * s, h: M.WIN.h * s };
  const wp = M.WIN_PAD * s;
  const winInner: Rect = { x: win.x + wp, y: win.y + wp, w: win.w - 2 * wp, h: win.h - 2 * wp };
  const labels: LabelBox[] = [];
  const keepOut: KeepOut[] = [{ id: 'window', r: win, solid: true }];

  // ── the display: the value line, the sub line under it
  const subCy = winInner.y + winInner.h - (LBL_LINE * fsSub) / 2;
  const valTop = winInner.y;
  const valH = winInner.h - LBL_LINE * fsSub - 1 * s;
  const refused = !!opts.refused;
  const text = refused ? REFUSED_DASHES : (opts.display ?? '');
  const wordW = refused ? textWidth('REFUSED', fsWord, 'label') + 4 * ts : 0;
  const emW = textWidth(text || '0', 1, 'mono');
  const fsV = Math.max(0, Math.min(valH / M.VALUE_LH, (winInner.w - wordW) / emW));
  const vw = textWidth(text, fsV, 'mono');
  const vRight = winInner.x + winInner.w - wordW;
  const vBox: Rect = { x: vRight - vw, y: valTop + (valH - fsV * M.VALUE_LH) / 2, w: vw, h: fsV * M.VALUE_LH };
  if (text) labels.push({ id: 'value', role: 'value', text, x: vRight, y: vBox.y, fs: fsV, face: 'mono', align: 'right', box: vBox, host: 'window' });
  if (refused) labels.push(mkLabel('refused', 'refused', 'REFUSED', winInner.x + winInner.w, vBox.y + vBox.h / 2, fsWord, 'label', 'right', { host: 'window' }));
  // BEEP: the sounding mark (a speaker with two arcs, M.BEEP_MARK × ts wide) and the word, right on the sub line
  let beepMark: Rect | null = null;
  if (opts.beep) {
    const bl = mkLabel('beep', 'beep', 'BEEP', winInner.x + winInner.w, subCy, fsSub, 'label', 'right', { host: 'window' });
    labels.push(bl);
    const mw = M.BEEP_MARK * ts;
    beepMark = { x: bl.box.x - 2 * ts - mw, y: subCy - 0.4 * fsSub, w: mw, h: 0.8 * fsSub };
    keepOut.push({ id: 'beep_mark', r: beepMark });
  }
  // The sub line is a LABEL: where BEEP leaves it no room it is dropped, never run under the mark (seen at 359 wide,
  // "CONTINUITY" under BEEP, lead 2026-12-14). The dial still names the mode.
  const subRoom = (beepMark ? beepMark.x - 2 * ts : winInner.x + winInner.w) - winInner.x;
  if (opts.sub && textWidth(opts.sub, fsSub, 'label') <= subRoom) labels.push(mkLabel('sub', 'sub', opts.sub, winInner.x, subCy, fsSub, 'label', 'left', { host: 'window' }));

  // ── the dial
  const dcx = X(M.DIAL.cx);
  const dcy = Y(M.DIAL.cy);
  const knob = M.DIAL.knob * s;
  keepOut.push({ id: 'knob', r: { x: dcx - knob, y: dcy - knob, w: 2 * knob, h: 2 * knob } });
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dots = METER_POSITIONS.map((p) => {
    const r = M.DIAL.dots * s;
    const x = dcx + r * Math.sin(rad(p.deg));
    const y = dcy - r * Math.cos(rad(p.deg));
    const dr = Math.max(1.2, M.DIAL.dotR * s);
    keepOut.push({ id: `dot_${p.mode}`, r: { x: x - dr, y: y - dr, w: 2 * dr, h: 2 * dr } });
    return { mode: p.mode, x, y, r: dr, deg: p.deg };
  });
  for (const p of METER_POSITIONS) {
    const r = M.DIAL.words * s + 1 * ts;
    const x = dcx + r * Math.sin(rad(p.deg));
    const y = dcy - r * Math.cos(rad(p.deg));
    if (Math.abs(p.deg) < 1) labels.push(mkLabel(`dial_${p.mode}`, 'dial', p.label, x, y - (LBL_LINE * fsLbl) / 2, fsLbl, 'label', 'center'));
    else labels.push(mkLabel(`dial_${p.mode}`, 'dial', p.label, x, y, fsLbl, 'label', p.deg < 0 ? 'right' : 'left'));
  }
  const pointerDeg = (METER_POSITIONS.find((p) => p.mode === opts.mode) ?? METER_POSITIONS[0]).deg;

  // ── the jacks and their words
  const jy = Y(M.JACK_Y);
  const jacks = JACKS.map((j) => ({ id: j.id, x: X(M.JACK_X[j.id]), y: jy, hole: M.JACK_HOLE * s, ring: M.JACK_RING * s }));
  for (const j of jacks) {
    keepOut.push({ id: `jack_${j.id}`, r: { x: j.x - j.ring, y: j.y - j.ring, w: 2 * j.ring, h: 2 * j.ring }, solid: true });
    const lbl = JACKS.find((k) => k.id === j.id)!.label;
    // above the jack, clear of a plug's boot
    labels.push(mkLabel(`jack_${j.id}_word`, 'jack', lbl, j.x, j.y - Math.max(j.ring, M.PLUG_R * s) - 1.5 * ts - (LBL_LINE * fsLbl) / 2, fsLbl, 'label', 'center'));
  }

  // ── the leads: black in COM, red in its jack; each in its own lane, the upper lane turns first
  const red: JackId = opts.redJack === 'amp' ? 'amp' : 'v_ohm';
  const redRight = M.JACK_X[red] > M.JACK_X.com;
  const order: ('red' | 'black')[] = redRight ? ['red', 'black'] : ['black', 'red']; // upper lane first
  const riser0 = ox + bw + M.STUB.gap * ts;
  const stubX = riser0 + (M.STUB.step + M.STUB.toStub) * ts;
  const upperY = oy + bh * M.STUB.upper;
  const rows = [upperY, upperY + M.STUB.rowGap * ts];
  const thick = M.STUB.thick * ts;
  if (up) {
    // each lead: its jack, down to its lane under the jacks, out past the body, straight up to the top edge at its x
    const mid = ox + bw / 2;
    const exitOf = (c: 'red' | 'black') => (c === 'red' ? up.red : up.black);
    const sameSide = exitOf('red') < mid === exitOf('black') < mid;
    const upLeads: MeterLead[] = (['red', 'black'] as const).map((color) => {
      const jack: JackId = color === 'red' ? red : 'com';
      const jx = X(M.JACK_X[jack]);
      const ex = exitOf(color);
      const other = exitOf(color === 'red' ? 'black' : 'red');
      // same side: the outer exit takes the lower lane; split: black the upper lane, red the lower one
      const outer = ex < mid ? ex < other : ex > other;
      const k = sameSide ? (outer ? 1 : 0) : color === 'black' ? 0 : 1;
      const pr = M.PLUG_R * s;
      keepOut.push({ id: `plug_${color}`, r: { x: jx - pr, y: jy - pr, w: 2 * pr, h: 2 * pr } });
      const lane = Y(M.LANES[k]);
      const pts: Pt[] = [
        { x: jx, y: jy },
        { x: jx, y: lane },
        { x: ex, y: lane },
        { x: ex, y: 0 },
      ];
      const half = (M.CABLE_W * s) / 2;
      for (let i = 1; i < pts.length; i++) keepOut.push({ id: `cable_${color}_${i}`, r: segRect(pts[i - 1], pts[i], half) });
      return { color, jack, d: roundedD(pts, M.CORNER * ts), pts, stub: { x: ex, y: 0, w: 0, h: 0 }, tip: { x: ex, y: 0 } };
    });
    return {
      kind: 'meter',
      w,
      h,
      ts,
      s,
      body,
      face,
      win,
      winInner,
      dial: { cx: dcx, cy: dcy, knob, dots },
      pointerDeg,
      jacks,
      plugR: M.PLUG_R * s,
      cableW: M.CABLE_W * s,
      leads: upLeads,
      value: { fs: fsV, box: vBox, text },
      beepMark,
      labels,
      keepOut,
      leadsUp: true,
    };
  }
  const leads: MeterLead[] = order.map((color, k) => {
    const jack: JackId = color === 'red' ? red : 'com';
    const jx = X(M.JACK_X[jack]);
    const pr = M.PLUG_R * s;
    keepOut.push({ id: `plug_${color}`, r: { x: jx - pr, y: jy - pr, w: 2 * pr, h: 2 * pr } });
    const lane = Y(M.LANES[k]);
    const rx = riser0 + k * M.STUB.step * ts;
    const ry = rows[k];
    const pts: Pt[] = [
      { x: jx, y: jy },
      { x: jx, y: lane },
      { x: rx, y: lane },
      { x: rx, y: ry },
      { x: stubX, y: ry },
    ];
    const stub: Rect = { x: stubX, y: ry - thick / 2, w: stubLen, h: thick };
    keepOut.push({ id: `stub_${color}`, r: stub, solid: true });
    const half = (M.CABLE_W * s) / 2;
    for (let i = 1; i < pts.length; i++) keepOut.push({ id: `cable_${color}_${i}`, r: segRect(pts[i - 1], pts[i], half) });
    labels.push(mkLabel(`lead_${color}`, color === 'red' ? 'leadRed' : 'leadBlack', color === 'red' ? 'RED' : 'BLACK', stubX, ry - thick / 2 - 1.5 * ts - (LBL_LINE * fsLbl) / 2, fsLbl, 'label', 'left'));
    return { color, jack, d: roundedD(pts, M.CORNER * ts), pts, stub, tip: { x: stubX + stubLen, y: ry } };
  });

  return {
    kind: 'meter',
    w,
    h,
    ts,
    s,
    body,
    face,
    win,
    winInner,
    dial: { cx: dcx, cy: dcy, knob, dots },
    pointerDeg,
    jacks,
    plugR: M.PLUG_R * s,
    cableW: M.CABLE_W * s,
    leads,
    value: { fs: fsV, box: vBox, text },
    beepMark,
    labels,
    keepOut,
  };
}

/* ══ BLOCKS ═════════════════════════════════════════════════════════════ */

export const BLOCKS = {
  PAD: 4,
  /** a block's name (pt at ts 1), and the size it may drop to (the floor) before the blocks take two rows */
  LABEL_FS: 10,
  LABEL_FS_MIN: 9,
  /** a block's second line (pt at ts 1) */
  SUB_FS: 9,
  /** the lead-in / lead-out wire when no test point sits on it (× ts) */
  STUB_MIN: 14,
  /** a test point's word (pt at ts 1) */
  TAP_FS: 9,
  /** inside a block (× ts): sides (the ✕ badge reaches BADGE_R − BADGE_OUT into the corner), top and bottom */
  PAD_X: 4.5,
  PAD_Y: 4,
  /** line slot inside a block, × the line's font size (Lbl's line box is 1.35, so two lines stay 0.05 × fs apart each side) */
  LINE_STEP: 1.45,
  /** the least wire between two blocks (× ts) and the room a test point's word needs beyond its width */
  GAP_MIN: 20,
  TAP_ROOM: 10,
  /** the arrowhead's length (× ts) */
  ARROW: 6,
  /** the lane between two rows, where the arrow turns the corner (× ts) */
  LANE_GAP: 16,
  /** the wire's stroke (× ts) and a test point's dot radius */
  WIRE: 1.6,
  DOT_R: 2.4,
  /** a test point's word sits this far above the wire (× ts) */
  TAP_LIFT: 3,
  /** the ✕ badge on a faulty block: its radius, and how far its center sits out of the top right corner (× ts) */
  BADGE_R: 5.5,
  BADGE_OUT: 1,
  /** the most lines a block's name may take */
  MAX_LINES: 2,
} as const;

export type BlockSpec = { id: string; label: string; sub?: string };
export type TapSpec = { id: string; after: number; label: string };

export type BlocksLayout = {
  kind: 'blocks';
  w: number;
  h: number;
  ts: number;
  rows: number;
  blocks: { id: string; i: number; row: number; r: Rect; wireY: number; badge: { cx: number; cy: number; r: number } }[];
  /** wires in signal order: wire k enters block k (k = n is the output lead) */
  wires: { to: number; pts: Pt[] }[];
  taps: { id: string; after: number; wire: number; at: Pt; flagTop: number }[];
  arrow: number;
  wireW: number;
  dotR: number;
  labels: LabelBox[];
  keepOut: KeepOut[];
};

function wrapInto(text: string, fs: number, maxW: number): string[] | null {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (textWidth(w, fs, 'label') > maxW + 1e-9) return null;
    const t = cur ? `${cur} ${w}` : w;
    if (textWidth(t, fs, 'label') <= maxW + 1e-9) cur = t;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines.length <= BLOCKS.MAX_LINES ? lines : null;
}

export function blocksLayout(w: number, h: number, ts: number, blocks: readonly BlockSpec[], taps: readonly TapSpec[] = []): BlocksLayout {
  const B = BLOCKS;
  const n = blocks.length;
  const pad = B.PAD * ts;
  const fsS = pt(B.SUB_FS, ts);
  const fsT = pt(B.TAP_FS, ts);
  const padX = B.PAD_X * ts;
  const padY = B.PAD_Y * ts;
  const tapW = Math.max(0, ...taps.map((t) => textWidth(t.label, fsT, 'label')));
  // every wire between two blocks is as long as the widest test point's word needs (or GAP_MIN);
  // the lead-in and lead-out are that long only when a test point sits on them
  const gapW = taps.length ? Math.max(B.GAP_MIN * ts, tapW + B.TAP_ROOM * ts) : B.GAP_MIN * ts;
  const stubL = taps.some((t) => Math.round(t.after) < 0) ? gapW : B.STUB_MIN * ts;

  // ONE row at the block font, then at the 9 pt floor; otherwise two rows (same order)
  const tryRows = (rows: number, fsL: number) => {
    const per = Math.ceil(n / rows);
    const stubR = taps.some((t) => Math.round(t.after) >= n - 1 || (rows > 1 && Math.round(t.after) === per - 1)) ? gapW : B.STUB_MIN * ts;
    const need1 = Math.max(1, ...blocks.map((b) => Math.max(textWidth(b.label, fsL, 'label'), b.sub ? textWidth(b.sub, fsS, 'mono') : 0))) + 2 * padX;
    const avail = w - 2 * pad - stubL - stubR - (per - 1) * gapW;
    const bw = Math.min(need1, avail / Math.max(1, per));
    const inner = bw - 2 * padX;
    const wrapped = blocks.map((b) => wrapInto(b.label, fsL, inner));
    const ok = bw > 0 && wrapped.every((x) => x !== null) && blocks.every((b) => !b.sub || textWidth(b.sub, fsS, 'mono') <= inner + 1e-9);
    return { rows, per, bw, fsL, stubR, wrapped: wrapped.map((x, i) => x ?? [blocks[i].label]), ok };
  };
  const tries = [
    [1, pt(B.LABEL_FS, ts)],
    [1, pt(B.LABEL_FS_MIN, ts)],
    [2, pt(B.LABEL_FS, ts)],
    [2, pt(B.LABEL_FS_MIN, ts)],
  ] as const;
  let T = tryRows(1, pt(B.LABEL_FS, ts));
  for (const [r, f] of tries) {
    if (r > 1 && n < 2) break;
    T = tryRows(r, f);
    if (T.ok) break;
  }
  const { rows, per, bw, wrapped, fsL, stubR } = T;

  // A block's words stack in slots LINE_STEP × fs tall (the name's lines, then the sub line).
  const slots = (i: number): number[] => [...wrapped[i].map(() => B.LINE_STEP * fsL), ...(blocks[i].sub ? [B.LINE_STEP * fsS] : [])];
  const contentH = (i: number) => slots(i).reduce((a, b) => a + b, 0);
  const badgeR = B.BADGE_R * ts;
  const badgeIn = (B.BADGE_R - B.BADGE_OUT) * ts;
  // tall enough that a test point's word (above the wire, between two blocks) stays under the ✕ badge's reach
  const bh = Math.max(2 * (LBL_LINE * fsT + B.TAP_LIFT * ts + badgeIn + 1 * ts), ...blocks.map((_, i) => contentH(i) + 2 * padY));
  const laneGap = B.LANE_GAP * ts;
  const totalH = rows * bh + (rows - 1) * laneGap;
  // the ✕ badge sits on a block's top right corner: keep it on the panel
  const top = Math.max(pad + badgeR + B.BADGE_OUT * ts, (h - totalH) / 2);
  const rowW = stubL + per * bw + (per - 1) * gapW + stubR;
  const x0 = Math.max(pad, (w - rowW) / 2);

  const labels: LabelBox[] = [];
  const keepOut: KeepOut[] = [];
  const out: BlocksLayout['blocks'] = blocks.map((b, i) => {
    const row = Math.floor(i / per);
    const col = i - row * per;
    const r: Rect = { x: x0 + stubL + col * (bw + gapW), y: top + row * (bh + laneGap), w: bw, h: bh };
    const id = `block_${b.id}`;
    keepOut.push({ id, r, solid: true });
    const sl = slots(i);
    let y = r.y + (bh - contentH(i)) / 2;
    wrapped[i].forEach((line, k) => {
      labels.push(mkLabel(`${id}_l${k}`, 'blockLabel', line, r.x + bw / 2, y + sl[k] / 2, fsL, 'label', 'center', { host: id }));
      y += sl[k];
    });
    if (b.sub) labels.push(mkLabel(`${id}_sub`, 'blockSub', b.sub, r.x + bw / 2, y + sl[sl.length - 1] / 2, fsS, 'mono', 'center', { host: id }));
    const badge = { cx: r.x + bw + B.BADGE_OUT * ts, cy: r.y - B.BADGE_OUT * ts, r: badgeR };
    // a ✕ badge may be drawn here (fault): no word may sit under it
    keepOut.push({ id: `badge_${b.id}`, r: { x: badge.cx - badgeR, y: badge.cy - badgeR, w: 2 * badgeR, h: 2 * badgeR } });
    return { id: b.id, i, row, r, wireY: r.y + bh / 2, badge };
  });

  // wires, in signal order
  const wires: BlocksLayout['wires'] = [];
  const half = (B.WIRE * ts) / 2;
  for (let k = 0; k <= n; k++) {
    let pts: Pt[];
    if (n === 0) break;
    if (k === 0) {
      const b = out[0];
      pts = [{ x: x0, y: b.wireY }, { x: b.r.x, y: b.wireY }];
    } else if (k === n) {
      const b = out[n - 1];
      pts = [{ x: b.r.x + b.r.w, y: b.wireY }, { x: b.r.x + b.r.w + stubR, y: b.wireY }];
    } else {
      const a = out[k - 1];
      const b = out[k];
      if (a.row === b.row) pts = [{ x: a.r.x + a.r.w, y: a.wireY }, { x: b.r.x, y: b.wireY }];
      else {
        const turn = a.r.x + a.r.w + stubR;
        const lane = a.r.y + bh + laneGap / 2;
        pts = [
          { x: a.r.x + a.r.w, y: a.wireY },
          { x: turn, y: a.wireY },
          { x: turn, y: lane },
          { x: x0, y: lane },
          { x: x0, y: b.wireY },
          { x: b.r.x, y: b.wireY },
        ];
      }
    }
    wires.push({ to: k, pts });
    for (let i = 1; i < pts.length; i++) keepOut.push({ id: `wire${k}_${i}`, r: segRect(pts[i - 1], pts[i], half) });
  }

  // test points: on the first run of the wire that leaves block `after`
  const dotR = B.DOT_R * ts;
  const tapOut: BlocksLayout['taps'] = [];
  for (const t of taps) {
    const k = clamp(Math.round(t.after) + 1, 0, n);
    const wv = wires[k];
    if (!wv) continue;
    const a = wv.pts[0];
    const b = wv.pts[1];
    const at = { x: (a.x + b.x) / 2, y: a.y };
    const lcy = at.y - B.TAP_LIFT * ts - (LBL_LINE * fsT) / 2;
    labels.push(mkLabel(`tap_${t.id}`, 'tap', t.label, at.x, lcy, fsT, 'label', 'center'));
    keepOut.push({ id: `tapdot_${t.id}`, r: { x: at.x - dotR, y: at.y - dotR, w: 2 * dotR, h: 2 * dotR } });
    tapOut.push({ id: t.id, after: t.after, wire: k, at, flagTop: lcy + (LBL_LINE * fsT) / 2 });
  }

  return { kind: 'blocks', w, h, ts, rows, blocks: out, wires, taps: tapOut, arrow: B.ARROW * ts, wireW: B.WIRE * ts, dotR, labels, keepOut };
}

/* ══ the least height of each panel ════════════════════════════════════ */

export type PanelKind = 'scope' | 'graph' | 'meter' | 'blocks';

const SAMPLE_SCOPE: ScopeOpts = {
  traces: [
    { label: 'CH1 INPUT', scale: '500 mV/div', zeroDiv: 0, endDiv: 0, offTop: true },
    { label: 'CH2 OUTPUT', scale: '2 V/div', zeroDiv: 0, endDiv: 0, offBottom: true },
  ],
  timeBase: '500 µs/div',
  caption: '1 kHz SINE',
  trigger: { levelDiv: 0, armed: false },
};
const SAMPLE_GRAPH = {
  axes: { x: freqAxis(), y: dbAxis(-24, 3, [3, 0, -3, -6, -12, -18, -24]) },
  opts: { title: 'RC LOW-PASS', markerText: '1.592 kHz · −3.01 dB', bands: [{ x0: 20, x1: 1591.55, label: 'PASSED' }, { x0: 1591.55, x1: 20000, label: 'REDUCED' }], curves: [{ label: 'INPUT', endY: 0 }, { label: 'OUTPUT', endY: -22 }] } as GraphOpts,
};
const SAMPLE_METERS: readonly MeterOpts[] = [
  { display: '707.1 mV', sub: 'DC VOLTS', redJack: 'v_ohm', mode: 'vdc' },
  { display: 'OL', sub: 'OPEN', beep: true, redJack: 'v_ohm', mode: 'beep' },
  { refused: true, sub: 'POWER IS ON', redJack: 'amp', mode: 'ohms' },
];
const SAMPLE_BLOCKS: { blocks: BlockSpec[]; taps: TapSpec[] } = {
  blocks: [
    { id: 'mic', label: 'MIC', sub: '2 mV' },
    { id: 'pre', label: 'PREAMP', sub: '×100' },
    { id: 'eq', label: 'EQ' },
    { id: 'fader', label: 'FADER' },
    { id: 'bus', label: 'MIX BUS' },
    { id: 'amp', label: 'POWER AMP' },
    { id: 'xo', label: 'CROSSOVER' },
    { id: 'spk', label: 'SPEAKER' },
  ],
  taps: [
    { id: 'tp1', after: 0, label: 'TP1' },
    { id: 'tp2', after: 3, label: 'TP2' },
    { id: 'tp3', after: 7, label: 'TP3' },
  ],
};

function sampleClashes(kind: PanelKind, w: number, h: number, ts: number): boolean {
  if (kind === 'scope') {
    const L = scopeLayout(w, h, ts, SAMPLE_SCOPE);
    return labelClashes(L).length > 0 || L.divH < SCOPE.MIN_DIV;
  }
  if (kind === 'graph') {
    const L = graphLayout(w, h, ts, SAMPLE_GRAPH.axes, SAMPLE_GRAPH.opts);
    return labelClashes(L).length > 0;
  }
  if (kind === 'meter') {
    return SAMPLE_METERS.some((o) => {
      const L = meterLayout(w, h, ts, o);
      return labelClashes(L).length > 0 || (!o.refused && L.value.fs < METER.VALUE_MIN_FS);
    });
  }
  return labelClashes(blocksLayout(w, h, ts, SAMPLE_BLOCKS.blocks, SAMPLE_BLOCKS.taps)).length > 0;
}

/** The rack's own side room around the display: 10 dp of padding and a 1 dp border on each side (RackUnit's
 *  stageWrap). A panel is the window's width less this. */
export const STAGE_SIDE_ROOM = 22;
/** The panel on a 375 dp phone. It was 359 until 2026-12-15: the rack's side room was under-counted, and in the
 *  browser at 375 wide Lesson 7's four blocks wrapped onto a second row that the panel had no height for. */
export const PHONE_PANEL_W = 375 - STAGE_SIDE_ROOM;
/** The narrowest panel the lab is drawn for: a 360 dp phone (the most common small Android width). Every drawing
 *  is clash-free from here up, and minHeight is measured here, where a panel needs the most height. */
export const NARROW_PANEL_W = 360 - STAGE_SIDE_ROOM;
const MIN_H_CACHE = new Map<string, number>();

/** The least height (dp at text scale ts) a panel of this kind needs for a
 *  representative content (two traces with a trigger, both off the screen;
 *  a log graph with bands, a marker and two curves; the meter showing
 *  707.1 mV, OL with BEEP, and REFUSED; eight blocks on two rows with three
 *  test points), on a panel PHONE_PANEL_W × ts wide (a text scale above 1 is
 *  full screen, where the panel is wider in proportion). */
export function minHeight(kind: PanelKind, ts = 1): number {
  const key = `${kind}@${ts}`;
  const hit = MIN_H_CACHE.get(key);
  if (hit !== undefined) return hit;
  let found = 600;
  for (let hh = 60; hh <= 600; hh += 2) {
    if (!sampleClashes(kind, NARROW_PANEL_W * Math.max(1, ts), hh, ts)) {
      found = hh;
      break;
    }
  }
  MIN_H_CACHE.set(key, found);
  return found;
}
