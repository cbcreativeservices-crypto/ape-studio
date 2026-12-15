/**
 * Electronics Workbench lab, Lesson 19: THE CIRCUIT BOARD DRAWING and THE INSTRUMENT STRIP, their geometry (pure,
 * node-loadable; scene.tsx paints what these return). Builder BENCH-E1, 2026-12-14.
 *
 * Everything comes from the bench model's `Scene19` (benches/lesson19Model.ts): this file adds no fact, only where
 * each thing goes on the screen. Units: points (pt); the board's own data is in mm (engine/board.ts), turned to
 * points with ONE scale `k` (pt per mm), the same in x and y.
 *
 * THE BOARD PANEL (w × h at text scale ts):
 *   • the board on the left at scale k = the smaller of (w − the words column − pads) ÷ 53 mm and (h − pads) ÷ 38 mm;
 *   • the WORDS COLUMN on the right (COL_W × ts wide): "BOARD C", then the layer in words. The bottom layer is drawn
 *     as seen THROUGH the board from above (not mirrored, so every part keeps its place), and the column says so:
 *     "BOTTOM / LAYER, / SEEN / THROUGH / THE BOARD / FROM / ABOVE" (the KEY's last line says it too).
 *   • every printed word is 9 pt × ts: each part's reference name at its engine box (sized for 9 pt at 5.0 pt per
 *     mm, so at any k ≥ 5.0 × ts the word fits inside its box), U1's pin numbers, the "+" beside each electrolytic's
 *     + pad (TOP only).
 * At the drawing's least height, 198 (ts 1), k is 5.0 at 338 wide (a 360 dp phone) and at 353 (a 375 dp phone): the
 * height sets it; a taller panel gives up to 5.13 at 338. At three times 338 × 198 (ts 3) every length and every
 * word is three times larger, so the same proof holds. The test
 * (electronicsBenchE1Pass2) runs `boardClashes` at these sizes and every height up to 300 for every board, layer,
 * SELECT and SHOW setting.
 *
 * NO CLASHES means (boardClashes): every word inside the board (or the column), no two words closer than
 * WORD_GAP; no word within MARK_GAP of a pad, a via, a part's body (a name may touch its own part's body, never
 * cover it; U1's pin numbers sit on U1's body by design, a "+" on its own capacitor's rim), a track of the layer
 * shown, a fault mark, the light's stop mark or a line of the return loop.
 *
 * THE STRIP (w × h): the selected part's parts-list lines on the left (its name and value, then what it joins);
 * the instrument on the right: its first line names the tool and where it reads, then the reading (13 pt), the
 * meter kit's refused state (REFUSED_DASHES and the word REFUSED), or the scope trace in a box with its two words
 * beside it (the line's level and 0 V; no scale, no numbers on the trace itself). The trace is drawn with a fixed
 * headroom of TRACE_HEADROOM levels, so the 9 V line sits at the same height on every board and board E's spikes
 * (engine TP1_SPIKES, ±0.35 of the level) stand at least 7 pt tall at the strip's least height (55 pt): `spikeHeights`.
 */
import type { Scene19 } from '../../benches/lesson19Model.ts';
import type { MmPt, MmRect } from '../../engine/board.ts';
import { textBox } from '../schematic/geometry.ts';

export type Box = { x: number; y: number; w: number; h: number };
export type Pt = { x: number; y: number };

/** Gaps and sizes in pt at text scale 1 (× ts). */
export const PAD = 4;
/** The layer-words column's width: its widest line, "THE BOARD" or "SEEN FROM" at 9 pt, is 52.5 pt. Narrow so the
 *  board keeps 5.0 pt per mm on a 338-wide panel (a 360 dp phone; EW width ruling 2026-12-15): k = 5.13 there. */
export const COL_W = 54;
export const COL_GAP = 4;
/** Every word on the board and in the column (the house floor); the strip's title and reading. */
export const FS = { word: 9, title: 10, reading: 13 } as const;
/** Line spacing under a word (pt). */
export const LINE_GAP = 2;
/** Least gap between two words, and between a word and anything drawn (pt × ts). */
export const WORD_GAP = 0.8;
export const MARK_GAP = 0.4;
/** The return loop's line width and the lit track's glow width (pt × ts); the light's stop mark radius (mm). */
export const RETURN_W = 1.4;
export const STOP_R_MM = 0.9;
/** The scope trace: margin inside its box (pt × ts) and the headroom above the 0 V line, in levels. */
export const TRACE_MARGIN = 2;
export const TRACE_HEADROOM = 1.4;
/** The meter kit's refused dashes (art/panels/geometry.ts REFUSED_DASHES) and its word. */
export const REFUSED_DASHES = '----';
export const REFUSED_WORD = 'REFUSED';

export type WordRole = 'name' | 'pin' | 'plus' | 'column';
export type Word = { id: string; text: string; role: WordRole; fs: number; x: number; y: number; w: number; h: number; cx: number; cy: number; owner: string };
export type Obstacle = { id: string; kind: 'pad' | 'via' | 'body' | 'track' | 'fault' | 'stop' | 'return'; r: Box; owner: string };

export type BoardLayout = {
  w: number;
  h: number;
  ts: number;
  /** pt per mm */
  k: number;
  /** the board's outline on screen */
  board: Box;
  /** the words column */
  col: Box;
  words: Word[];
  obstacles: Obstacle[];
};

const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
export const overlaps = (a: Box, b: Box, gap = 0): boolean => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
const inside = (outer: Box, r: Box, eps = 0.01): boolean => r.x >= outer.x - eps && r.y >= outer.y - eps && r.x + r.w <= outer.x + outer.w + eps && r.y + r.h <= outer.y + outer.h + eps;

/** The board's scale and position in a panel. */
export function boardFit(w: number, h: number, ts: number, boardMm: { w: number; h: number }): { k: number; board: Box; col: Box } {
  const pad = PAD * ts;
  const k = Math.min((w - COL_W * ts - COL_GAP * ts - 2 * pad) / boardMm.w, (h - 2 * pad) / boardMm.h);
  const bw = boardMm.w * k;
  const bh = boardMm.h * k;
  const board = box(pad, (h - bh) / 2, bw, bh);
  const cx = board.x + bw + COL_GAP * ts;
  return { k, board, col: box(cx, board.y, w - cx - pad, bh) };
}

/** The words the column prints, top down. */
export function columnLines(s: Scene19): string[] {
  const head = `BOARD ${s.board.letter}`;
  return s.layer === 'bottom' ? [head, 'BOTTOM', 'LAYER,', 'SEEN', 'THROUGH', 'THE BOARD', 'FROM', 'ABOVE'] : [head, 'TOP', 'LAYER,', 'SEEN FROM', 'ABOVE'];
}

/** A mm point on screen. */
export const toScreen = (L: { k: number; board: Box }, p: MmPt): Pt => ({ x: L.board.x + p.x * L.k, y: L.board.y + p.y * L.k });
const rectOnScreen = (L: { k: number; board: Box }, r: MmRect): Box => box(L.board.x + r.x * L.k, L.board.y + r.y * L.k, r.w * L.k, r.h * L.k);
function segBox(L: { k: number; board: Box }, a: MmPt, b: MmPt, widthPt: number): Box {
  const p = toScreen(L, a);
  const q = toScreen(L, b);
  return box(Math.min(p.x, q.x) - widthPt / 2, Math.min(p.y, q.y) - widthPt / 2, Math.abs(p.x - q.x) + widthPt, Math.abs(p.y - q.y) + widthPt);
}
const ptsBox = (L: { k: number; board: Box }, pts: readonly MmPt[], padMm: number): Box => {
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x0 = Math.min(...xs) - padMm;
  const y0 = Math.min(...ys) - padMm;
  return rectOnScreen(L, { x: x0, y: y0, w: Math.max(...xs) + padMm - x0, h: Math.max(...ys) + padMm - y0 });
};

/** Which parts' words are printed on this layer: every reference name and U1's pin numbers on both (the drawing's
 *  labels); the "+" marks on TOP only (they are top silkscreen, and the KEY line for them is lit on TOP only). */
export function boardLayout(s: Scene19, w: number, h: number, ts: number): BoardLayout {
  const { k, board, col } = boardFit(w, h, ts, s.stageSize.boardMm);
  const L = { k, board };
  const fs = FS.word * ts;
  const words: Word[] = [];
  const word = (id: string, text: string, role: WordRole, x: number, y: number, owner: string, fsz = fs) => {
    const tb = textBox(text, fsz);
    words.push({ id, text, role, fs: fsz, x, y, w: tb.w, h: tb.h, cx: x + tb.w / 2, cy: y + tb.h / 2, owner });
  };
  for (const p of s.parts) {
    const at = toScreen(L, p.label.rect);
    word(`name:${p.id}`, p.label.text, 'name', at.x, at.y, p.id);
  }
  for (const n of s.silk.u1PinNumbers) {
    const at = toScreen(L, n.rect);
    word(`pin:${n.pin}`, n.pin, 'pin', at.x, at.y, 'U1');
  }
  if (s.layer === 'top')
    for (const m of s.silk.plus) {
      const at = toScreen(L, m.rect);
      word(`plus:${m.part}`, '+', 'plus', at.x, at.y, m.part);
    }
  columnLines(s).forEach((t, i) => word(`col:${i}`, t, 'column', col.x, col.y + i * (fs * 1.05 + LINE_GAP * ts), 'column'));

  const obstacles: Obstacle[] = [];
  for (const p of s.parts) {
    const b = p.body.kind === 'rect' ? p.body.rect : { x: p.body.c.x - p.body.r, y: p.body.c.y - p.body.r, w: 2 * p.body.r, h: 2 * p.body.r };
    if (p.kind !== 'test_point') obstacles.push({ id: `body:${p.id}`, kind: 'body', r: rectOnScreen(L, b), owner: p.id });
    for (const pad of p.pads) obstacles.push({ id: `pad:${pad.id}`, kind: 'pad', r: rectOnScreen(L, { x: pad.at.x - pad.w / 2, y: pad.at.y - pad.h / 2, w: pad.w, h: pad.h }), owner: p.id });
  }
  for (const v of s.vias) obstacles.push({ id: `via:${v.id}`, kind: 'via', r: rectOnScreen(L, { x: v.at.x - v.padMm / 2, y: v.at.y - v.padMm / 2, w: v.padMm, h: v.padMm }), owner: v.id });
  for (const t of s.traces) {
    if (!t.onShownLayer) continue;
    for (let i = 0; i + 1 < t.pts.length; i++) obstacles.push({ id: `track:${t.id}:${i}`, kind: 'track', r: segBox(L, t.pts[i]!, t.pts[i + 1]!, t.widthMm * k), owner: t.id });
  }
  for (const f of s.faults) {
    const m = f.mark;
    if (m.kind === 'solder_blob') obstacles.push({ id: 'fault:blob', kind: 'fault', r: rectOnScreen(L, m.rect), owner: 'fault' });
    if (m.kind === 'crack') obstacles.push({ id: 'fault:crack', kind: 'fault', r: ptsBox(L, m.pts, 0.15), owner: 'fault' });
  }
  if (s.selected.stopsAt && s.layer === 'bottom') {
    const c = s.selected.stopsAt.at;
    obstacles.push({ id: 'stop', kind: 'stop', r: rectOnScreen(L, { x: c.x - STOP_R_MM, y: c.y - STOP_R_MM, w: 2 * STOP_R_MM, h: 2 * STOP_R_MM }), owner: 'stop' });
  }
  if (s.returnPath)
    s.returnPath.segments.forEach((seg, j) => {
      if (seg.layer === 'inside') return; // drawn as U1's outline lit, never a line across its pin numbers
      for (let i = 0; i + 1 < seg.pts.length; i++) obstacles.push({ id: `return:${j}:${i}`, kind: 'return', r: segBox(L, seg.pts[i]!, seg.pts[i + 1]!, RETURN_W * ts), owner: 'return' });
    });
  return { w, h, ts, k, board, col, words, obstacles };
}

/** Everything that breaks the no-clash rule (empty = clean). */
export function boardClashes(L: BoardLayout, minK = 5.0): string[] {
  const out: string[] = [];
  if (L.k < minK * L.ts - 1e-9) out.push(`scale ${L.k.toFixed(3)} pt/mm is under ${minK} × ${L.ts}: the names would outgrow their boxes`);
  const wg = WORD_GAP * L.ts;
  const mg = MARK_GAP * L.ts;
  for (let i = 0; i < L.words.length; i++) {
    const a = L.words[i]!;
    if (a.fs < 9) out.push(`${a.id} at ${a.fs} pt`);
    const r = box(a.x, a.y, a.w, a.h);
    if (!inside(a.role === 'column' ? L.col : L.board, r)) out.push(`${a.id} "${a.text}" leaves its ${a.role === 'column' ? 'column' : 'board'}`);
    for (let j = i + 1; j < L.words.length; j++) {
      const b = L.words[j]!;
      if (overlaps(r, box(b.x, b.y, b.w, b.h), wg)) out.push(`${a.id} "${a.text}" and ${b.id} "${b.text}" clash`);
    }
    if (a.role === 'column') continue;
    for (const o of L.obstacles) {
      if (a.role === 'pin' && o.kind === 'body' && o.owner === 'U1') continue;
      if (a.role === 'plus' && o.kind === 'body' && o.owner === a.owner) continue;
      // a name may sit right against its own part's body (as silkscreen does), never on it
      const gap = a.role === 'name' && o.kind === 'body' && o.owner === a.owner ? 0 : mg;
      if (overlaps(r, o.r, gap)) out.push(`${a.id} "${a.text}" covers ${o.id}`);
    }
  }
  return out;
}

/* ── the instrument strip ─────────────────────────────────────────────────── */

export type StripWord = { id: string; text: string; fs: number; x: number; y: number; w: number; h: number; cx: number; cy: number; tone: 'title' | 'line' | 'reading' | 'refused' | 'level' };
export type StripLayout = {
  w: number;
  h: number;
  ts: number;
  words: StripWord[];
  /** The scope trace's box, its polyline on screen, and its 0 V and level lines (pt), or null. */
  trace: { box: Box; pts: Pt[]; zeroY: number; levelY: number; unit: number } | null;
  /** The two halves (left: the parts list; right: the instrument). */
  left: Box;
  right: Box;
};

const lineH = (fs: number, ts: number) => fs * 1.05 + LINE_GAP * ts;

export function stripLayout(s: Scene19, w: number, h: number, ts: number): StripLayout {
  const pad = PAD * ts;
  const half = (w - 3 * pad) / 2;
  const left = box(pad, pad, half, h - 2 * pad);
  const right = box(2 * pad + half, pad, w - 3 * pad - half, h - 2 * pad);
  const words: StripWord[] = [];
  const put = (id: string, text: string, fs: number, x: number, y: number, tone: StripWord['tone']) => {
    const tb = textBox(text, fs);
    words.push({ id, text, fs, x, y, w: tb.w, h: tb.h, cx: x + tb.w / 2, cy: y + tb.h / 2, tone });
    return tb;
  };
  // left: the parts-list lines, centered in the strip's height
  const c = s.selected.callout;
  const lines = [{ t: c.title, fs: FS.title * ts, tone: 'title' as const }, ...c.joins.map((t) => ({ t, fs: FS.word * ts, tone: 'line' as const }))];
  const total = lines.reduce((a, l) => a + lineH(l.fs, ts), 0) - LINE_GAP * ts;
  let y = left.y + (left.h - total) / 2;
  lines.forEach((l, i) => {
    put(`part:${i}`, l.t, l.fs, left.x, y, l.tone);
    y += lineH(l.fs, ts);
  });
  // right: the tool line, then the reading / refused / trace
  const ins = s.instrument;
  const fs = FS.word * ts;
  put('tool', ins.words, fs, right.x, right.y, 'line');
  const below = right.y + lineH(fs, ts);
  let trace: StripLayout['trace'] = null;
  if (ins.refused) {
    const rf = FS.reading * ts;
    const d = put('dashes', REFUSED_DASHES, rf, right.x, below, 'refused');
    put('refused', REFUSED_WORD, fs, right.x + d.w + 4 * ts, below + (rf * 1.05 - fs * 1.05) / 2, 'refused');
  } else if (ins.scope) {
    const levelW = Math.max(textBox(ins.scope.level, fs).w, textBox(ins.scope.zero, fs).w);
    const bx = box(right.x + levelW + 3 * ts, below, right.x + right.w - (right.x + levelW + 3 * ts), right.y + right.h - below);
    const m = TRACE_MARGIN * ts;
    // the 0 V line sits half a word above the box's floor, so its "0 V" word stays inside the strip
    const floor = Math.max(m, (fs * 1.05) / 2);
    const unit = (bx.h - m - floor) / TRACE_HEADROOM;
    const zeroY = bx.y + bx.h - floor;
    const levelY = zeroY - unit;
    const pts = ins.scope.trace.pts.map((p) => ({ x: bx.x + m + p.x * (bx.w - 2 * m), y: zeroY - p.y * unit }));
    const flat = ins.scope.trace.pts.every((p) => p.y === 0);
    put('zero', ins.scope.zero, fs, right.x, zeroY - (fs * 1.05) / 2, 'level');
    if (!flat) put('level', ins.scope.level, fs, right.x, levelY - (fs * 1.05) / 2, 'level');
    trace = { box: bx, pts, zeroY, levelY, unit };
  } else {
    put('reading', ins.display, FS.reading * ts, right.x, below, 'reading');
  }
  return { w, h, ts, words, trace, left, right };
}

/** Every spike's height above or below the level line, in pt (the proof that the spikes can be seen). */
export function spikeHeights(S: StripLayout): number[] {
  if (!S.trace) return [];
  const { pts, levelY } = S.trace;
  return pts.filter((p) => Math.abs(p.y - levelY) > 1e-6 && p.y !== S.trace!.zeroY).map((p) => Math.abs(p.y - levelY));
}

export function stripClashes(S: StripLayout): string[] {
  const out: string[] = [];
  const wg = WORD_GAP * S.ts;
  const frame = box(0, 0, S.w, S.h);
  S.words.forEach((a, i) => {
    if (a.fs < 9) out.push(`${a.id} at ${a.fs} pt`);
    const r = box(a.x, a.y, a.w, a.h);
    const half = a.id.startsWith('part:') ? S.left : S.right;
    if (!inside(half, r)) out.push(`${a.id} "${a.text}" leaves its half of the strip`);
    if (!inside(frame, r)) out.push(`${a.id} "${a.text}" leaves the strip`);
    for (const b of S.words.slice(i + 1)) if (overlaps(r, box(b.x, b.y, b.w, b.h), wg)) out.push(`${a.id} "${a.text}" and ${b.id} "${b.text}" clash`);
    if (S.trace && overlaps(r, S.trace.box, 0)) out.push(`${a.id} "${a.text}" covers the trace`);
  });
  if (S.trace) {
    const t = S.trace;
    if (!inside(S.right, t.box)) out.push('the trace leaves the strip');
    for (const p of t.pts) if (p.y < t.box.y - 1e-6 || p.y > t.box.y + t.box.h + 1e-6) out.push(`the trace leaves its box at y ${p.y.toFixed(1)}`);
  }
  return out;
}
