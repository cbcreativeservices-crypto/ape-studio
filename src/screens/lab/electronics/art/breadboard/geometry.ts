/**
 * Electronics Workbench lab: THE BREADBOARD (Lesson 2's BREADBOARD view). Pure, zero React / Skia: the node
 * tests load it. scene.tsx only draws what `boardLayout` returns.
 *
 * WHAT IS DRAWN (a top view, one uniform scale, no perspective):
 *   • the upper half of a solderless breadboard, cropped at its CENTER GAP (the groove along the bottom of the
 *     drawing; the board goes on past it, out of the picture): the two supply rails along the top edge (+ rail
 *     outside, − rail inside), then the numbered rows of five holes, a at the top to e at the bottom. Each row's
 *     five holes are joined inside the board (one node). Both rails are SPLIT in the middle, between positions
 *     `splitAfter` and the next: the printed rail lines stop there, as on a real split-rail board;
 *   • the 5 V source off the board's left edge, its + lead in the + rail and its − lead in the − rail;
 *   • a two-leg slide switch (its knob left = open, right = closed), a ¼ W resistor with its four color bands,
 *     and the jumper wires, each a straight insulated wire from hole to hole in its own lane;
 *   • where the loop is open: a red cross (the schematic kit's fault badge) and, under the source, the same
 *     words the LOOP readout prints ("LOOP OPEN" and where). A jumper that should be there and is not is drawn
 *     DASHED (the schematic kit's missing-wire amber). Two rows that should be one node get an outline each;
 *   • the row numbers under row e, and under them the schematic's node names (A, B, 0 V REF) below the rows
 *     that are those nodes.
 *
 * TRUE PROPORTIONS. Everything is measured in PITCH units: 1 pitch = 2.54 mm, the hole spacing of every
 * breadboard. Hole 1 mm square (0.38 pitch with its rim); rows 1 pitch apart; the rail pair 1 pitch apart; the
 * center gap 0.3 inch wide on a real board (only its upper edge and groove are in the picture). The resistor is a
 * ¼ W part: body 6.3 mm long and 2.4 mm across (2.48 × 0.94 pitch), leads into holes 4 pitches apart (10.16 mm,
 * the usual 0.4 inch). The slide switch body is 7.4 × 2.8 mm with legs 2 pitches apart. A jumper wire is
 * 22 AWG solid wire, 0.64 mm, in insulation 1.4 mm across (0.55 pitch).
 *
 * WORDS are RN Text over the canvas (sharedB Lbl), never under 9 pt × the text scale, each measured with the
 * schematic kit's textBox. `boardClashes` re-checks the finished layout: a word under 9 pt, outside the panel, on
 * another word, or over a part, a wire, a lead or a mark.
 */
import { textBox } from '../schematic/geometry.ts';
import type { BandInk } from '../resistorBands/geometry.ts';

/* ── the description (the bench's model builds it) ───────────────────────── */

export type BbHoleId = 'a' | 'b' | 'c' | 'd' | 'e';
export type BbHole = { kind: 'row'; row: number; hole: BbHoleId } | { kind: 'rail'; rail: 'plus' | 'minus'; pos: number };
export type BbInk = 'red' | 'black';
/** Band colors: the same names and inks as the resistor close up (art/resistorBands). */
export type BbBand = BandInk;
/** Where the red cross goes: between two outlined rows, on the rail split, on the missing wire, or on the switch. */
export type BbOpenAt = 'rows' | 'rail_split' | 'missing' | 'switch';

export type BbBoard = {
  /** Numbered rows, left to right (1..rows). */
  rows: number;
  /** Rail positions, lined up with the rows (1..positions). */
  positions: number;
  /** Each rail is split between position `splitAfter` and the next. */
  splitAfter: number;
  source: { text: string; plus: BbHole; minus: BbHole };
  switch: { a: BbHole; b: BbHole; closed: boolean };
  resistor: { a: BbHole; b: BbHole; bands: readonly BbBand[] };
  /** Jumper wires, each given from → to in the direction conventional current flows through it. */
  jumpers: readonly { id: string; from: BbHole; to: BbHole; ink: BbInk }[];
  /** A jumper that should be there and is not (drawn dashed), or null. */
  missing: { id: string; from: BbHole; to: BbHole } | null;
  /** Rows to outline (two rows that should be one node). */
  outlineRows: readonly number[];
  openAt: BbOpenAt | null;
  /** The LOOP readout's words for the open point, one line each ("LOOP OPEN", "ROWS 4 AND 5"). Empty = none. */
  openWords: readonly string[];
  /** Node names under the rows that are those nodes. */
  nodeTags: readonly { row: number; text: string }[];
  /** Current flows: chevrons along the leads and jumpers. */
  current: boolean;
};

/* ── the board's own measures (pitch units, origin = the board's top-left) ─ */

/** Hole centers: x = row number (or rail position); y by hole letter, and for the rails. */
export const HOLE_Y: Readonly<Record<BbHoleId, number>> = { a: 3.4, b: 4.4, c: 5.4, d: 6.4, e: 7.4 };
export const RAIL_Y = { plus: 0.9, minus: 1.9 } as const;
/** The printed rail lines: red beside the + rail (above it), blue beside the − rail (below it). */
export const STRIPE_Y = { plus: 0.38, minus: 2.42 } as const;
/** A hole's square, with its rim (1 mm hole in a 0.96 mm-wide rim, about 0.38 pitch). */
export const HOLE = 0.38;
/** The board body: right margin past the last row holds the rail end marks; the bottom is the crop at the center gap. */
export const BODY = { x0: 0, x1: 13.7, y0: 0, y1: 11.0 } as const;
/** Row numbers and node names (text centers). */
export const NUM_Y = 8.35;
export const TAG_Y = 9.3;
/** The center gap's groove. */
export const GROOVE = { y0: 10.0, y1: 10.6 } as const;
/** The rail end marks (+, −), right of the last position. */
export const RAIL_MARK_X = 13.1;
/** The source box, off the board's left edge. */
export const SRC = { x: -4.5, y: 0.25, w: 3.0, h: 2.35 } as const;
/** The whole drawing (pitch units): the board plus the source and the words left of it. */
export const EXTENT = { x0: -5.6, x1: 13.9, y0: -0.15, y1: 11.15 } as const;
/** ¼ W resistor body (6.3 mm × 2.4 mm) and where its four bands sit along it (fraction of the length) and how wide. */
export const RES_BODY = { len: 2.48, dia: 0.94 } as const;
export const BAND_AT = [0.22, 0.36, 0.5, 0.79] as const;
export const BAND_W = 0.09;
/** The slide switch body (7.4 × 2.8 mm) and its knob (2 × 1.3 mm). */
export const SW_BODY = { w: 2.9, h: 1.1 } as const;
export const SW_KNOB = { w: 0.8, h: 0.5 } as const;
/** Jumper insulation width and the bare end. */
export const JUMPER_W = 0.55;
export const LEAD_W = 0.25;
/** Outline round a row (its five holes). */
export const OUTLINE = { half: 0.42, y0: 2.95, y1: 7.85 } as const;
/** The words column under the source: right edge, first line. */
export const WORDS = { right: -0.35, badgeY: 3.55, firstY: 4.6, lineH: 1.32 } as const;
/** Where "CENTER GAP" sits: right-aligned just left of the groove. */
export const GAP_WORD = { right: -0.3, y: 10.3 } as const;
/** The fault badge radius (px at text scale 1, as the schematic kit's) and a chevron's size. */
export const BADGE_R = 5;
export const CHEVRON_K = 0.95;
/** Font sizes (pt at text scale 1). */
export const FS = { num: 9, tag: 10, src: 10, mark: 11, words: 9.5, gap: 9 } as const;
export const MIN_PT = 9;
/** The padding round the drawing in the panel (px × ts). */
export const PAD = 6;
/** The board's least panel height (px at text scale 1): the TRUE least height at 338 wide, clean at every height up to 300 at 338 and 353 (EW width ruling 2026-12-15; test/electronicsBenchAPass2 proves it, and that one less clashes). */
export const MIN_H = 164;

/* ── layout ──────────────────────────────────────────────────────────────── */

export type Pt = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number };
export type BbLabel = { id: string; text: string; x: number; y: number; w: number; h: number; cx: number; cy: number; fs: number; align: 'center' | 'left' | 'right'; tone: 'board' | 'glass' | 'fault' };
export type BbSeg = { a: Pt; b: Pt; w: number };
export type BbLayout = {
  w: number;
  h: number;
  ts: number;
  /** px per pitch, and the board's origin on screen. */
  p: number;
  ox: number;
  oy: number;
  body: Rect;
  groove: Rect;
  holes: { x: number; y: number; s: number; kind: 'row' | 'rail' }[];
  stripes: { rail: 'plus' | 'minus'; x0: number; x1: number; y: number }[];
  /** Where each rail is split (its stripe gap), screen x. */
  splitX: number;
  source: { box: Rect; plus: BbSeg; minus: BbSeg };
  switch: { body: Rect; knob: Rect; legs: BbSeg[] };
  resistor: { body: Rect; leads: BbSeg[]; bands: { x: number; w: number; band: BbBand }[] };
  jumpers: { id: string; seg: BbSeg; ink: BbInk; ends: Pt[] }[];
  missing: { id: string; seg: BbSeg } | null;
  outlines: Rect[];
  badges: Pt[];
  badgeR: number;
  chevrons: { x: number; y: number; a: number; k: number }[];
  labels: BbLabel[];
};

const holeAt = (h: BbHole): Pt => (h.kind === 'row' ? { x: h.row, y: HOLE_Y[h.hole] } : { x: h.pos, y: RAIL_Y[h.rail] });

/** The board fitted to a w × h panel at text scale ts. */
export function boardLayout(b: BbBoard, w: number, h: number, ts: number): BbLayout {
  const pad = PAD * ts;
  const ew = EXTENT.x1 - EXTENT.x0;
  const eh = EXTENT.y1 - EXTENT.y0;
  const p = Math.max(1, Math.min((w - 2 * pad) / ew, (h - 2 * pad) / eh));
  const ox = (w - ew * p) / 2 - EXTENT.x0 * p;
  const oy = (h - eh * p) / 2 - EXTENT.y0 * p;
  const S = (q: Pt): Pt => ({ x: ox + q.x * p, y: oy + q.y * p });
  const R = (x: number, y: number, rw: number, rh: number): Rect => ({ x: ox + x * p, y: oy + y * p, w: rw * p, h: rh * p });
  const seg = (a: Pt, c: Pt, wd: number): BbSeg => ({ a: S(a), b: S(c), w: wd * p });

  const holes: BbLayout['holes'] = [];
  for (let r = 1; r <= b.rows; r++) for (const id of ['a', 'b', 'c', 'd', 'e'] as const) holes.push({ ...S({ x: r, y: HOLE_Y[id] }), s: HOLE * p, kind: 'row' });
  for (let q = 1; q <= b.positions; q++) for (const rail of ['plus', 'minus'] as const) holes.push({ ...S({ x: q, y: RAIL_Y[rail] }), s: HOLE * p, kind: 'rail' });

  const split = b.splitAfter + 0.5;
  const stripes: BbLayout['stripes'] = [];
  for (const rail of ['plus', 'minus'] as const) {
    stripes.push({ rail, x0: S({ x: 0.55, y: 0 }).x, x1: S({ x: split - 0.28, y: 0 }).x, y: S({ x: 0, y: STRIPE_Y[rail] }).y });
    stripes.push({ rail, x0: S({ x: split + 0.28, y: 0 }).x, x1: S({ x: b.positions + 0.45, y: 0 }).x, y: S({ x: 0, y: STRIPE_Y[rail] }).y });
  }

  // the source, off the left edge: a lead from its right side to each rail hole
  const box = R(SRC.x, SRC.y, SRC.w, SRC.h);
  const srcRight = SRC.x + SRC.w;
  const plusHole = holeAt(b.source.plus);
  const minusHole = holeAt(b.source.minus);
  const source = { box, plus: seg({ x: srcRight, y: plusHole.y }, plusHole, LEAD_W * 1.6), minus: seg({ x: srcRight, y: minusHole.y }, minusHole, LEAD_W * 1.6) };

  // the switch: legs in its two holes, the body between them
  const sa = holeAt(b.switch.a);
  const sb = holeAt(b.switch.b);
  const smx = (sa.x + sb.x) / 2;
  const body = R(smx - SW_BODY.w / 2, sa.y - SW_BODY.h / 2, SW_BODY.w, SW_BODY.h);
  const kx = b.switch.closed ? smx + 0.3 : smx - 0.3 - SW_KNOB.w;
  const knob = R(kx, sa.y - SW_KNOB.h / 2, SW_KNOB.w, SW_KNOB.h);
  const sw = { body, knob, legs: [seg(sa, { x: sa.x, y: sa.y }, LEAD_W), seg(sb, { x: sb.x, y: sb.y }, LEAD_W)] };

  // the resistor: lying flat along its row-letter line, centered between its two holes
  const ra = holeAt(b.resistor.a);
  const rb = holeAt(b.resistor.b);
  const rmx = (ra.x + rb.x) / 2;
  const rx0 = rmx - RES_BODY.len / 2;
  const rbody = R(rx0, ra.y - RES_BODY.dia / 2, RES_BODY.len, RES_BODY.dia);
  const resistor = {
    body: rbody,
    leads: [seg(ra, { x: rx0, y: ra.y }, LEAD_W), seg({ x: rx0 + RES_BODY.len, y: rb.y }, rb, LEAD_W)],
    bands: b.resistor.bands.slice(0, 4).map((band, i) => ({ x: ox + (rx0 + RES_BODY.len * BAND_AT[i]! - BAND_W * RES_BODY.len * 0.5) * p, w: BAND_W * RES_BODY.len * p, band })),
  };

  const jumpers = b.jumpers.map((j) => {
    const a = holeAt(j.from);
    const c = holeAt(j.to);
    return { id: j.id, seg: seg(a, c, JUMPER_W), ink: j.ink, ends: [S(a), S(c)] };
  });
  const missing = b.missing ? { id: b.missing.id, seg: seg(holeAt(b.missing.from), holeAt(b.missing.to), LEAD_W * 1.6) } : null;

  const outlines = b.outlineRows.map((r) => R(r - OUTLINE.half, OUTLINE.y0, OUTLINE.half * 2, OUTLINE.y1 - OUTLINE.y0));

  // the red cross where the loop is open, and one beside the words
  const badges: Pt[] = [];
  const mid = (s: BbSeg): Pt => ({ x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2 });
  if (b.openAt === 'rows' && b.outlineRows.length >= 2) badges.push(S({ x: (b.outlineRows[0]! + b.outlineRows[1]!) / 2, y: 5.9 }));
  else if (b.openAt === 'rail_split') badges.push(S({ x: split, y: RAIL_Y.minus }));
  else if (b.openAt === 'missing' && missing) badges.push(mid(missing.seg));
  else if (b.openAt === 'switch') badges.push(S({ x: smx, y: sa.y }));

  const chevrons: BbLayout['chevrons'] = [];
  if (b.current) {
    const along = (s: BbSeg, reverse: boolean) => {
      const m = mid(s);
      const a = Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x) + (reverse ? Math.PI : 0);
      chevrons.push({ x: m.x, y: m.y, a, k: CHEVRON_K * ts });
    };
    // conventional current: out of the + lead into the board, back into the − lead
    along(source.plus, false);
    along(source.minus, true);
    // each jumper is described from → to in the direction conventional current flows through it
    for (const j of jumpers) along(j.seg, false);
  }

  // ── words
  const labels: BbLabel[] = [];
  const fsOf = (ask: number) => Math.max(MIN_PT, ask) * ts;
  const put = (id: string, text: string, at: Pt, ask: number, align: BbLabel['align'], tone: BbLabel['tone']) => {
    const fs = fsOf(ask);
    const tb = textBox(text, fs);
    const c = S(at);
    const x = align === 'center' ? c.x - tb.w / 2 : align === 'right' ? c.x - tb.w : c.x;
    labels.push({ id, text, x, y: c.y - tb.h / 2, w: tb.w, h: tb.h, cx: c.x, cy: c.y, fs, align, tone });
  };
  for (let r = 1; r <= b.rows; r++) put(`num:${r}`, String(r), { x: r, y: NUM_Y }, FS.num, 'center', 'board');
  for (const t of b.nodeTags) put(`tag:${t.row}`, t.text, { x: t.row, y: TAG_Y }, FS.tag, 'center', 'board');
  put('src', b.source.text, { x: SRC.x + SRC.w * 0.4, y: SRC.y + SRC.h / 2 }, FS.src, 'center', 'glass');
  put('src:+', '+', { x: srcRight - 0.65, y: plusHole.y }, FS.mark, 'center', 'glass');
  put('src:−', '−', { x: srcRight - 0.65, y: minusHole.y }, FS.mark, 'center', 'glass');
  put('rail:+', '+', { x: RAIL_MARK_X, y: RAIL_Y.plus }, FS.mark, 'center', 'board');
  put('rail:−', '−', { x: RAIL_MARK_X, y: RAIL_Y.minus }, FS.mark, 'center', 'board');
  put('gap', 'CENTER GAP', { x: GAP_WORD.right, y: GAP_WORD.y }, FS.gap, 'right', 'glass');
  b.openWords.forEach((t, i) => put(`open:${i}`, t, { x: WORDS.right, y: WORDS.firstY + i * WORDS.lineH }, FS.words, 'right', 'fault'));
  // the cross beside the words: the same mark as on the board, at the words' right edge above them
  if (b.openWords.length && badges.length) badges.push(S({ x: WORDS.right - 0.35, y: WORDS.badgeY }));

  return {
    w,
    h,
    ts,
    p,
    ox,
    oy,
    body: R(BODY.x0, BODY.y0, BODY.x1 - BODY.x0, BODY.y1 - BODY.y0),
    groove: R(BODY.x0, GROOVE.y0, BODY.x1 - BODY.x0, GROOVE.y1 - GROOVE.y0),
    holes,
    stripes,
    splitX: S({ x: split, y: 0 }).x,
    source,
    switch: sw,
    resistor,
    jumpers,
    missing,
    outlines,
    badges,
    badgeR: BADGE_R * ts,
    chevrons,
    labels,
  };
}

/* ── the clash check ─────────────────────────────────────────────────────── */

const overlaps = (a: Rect, b: Rect, clear = 0): boolean => a.x < b.x + b.w + clear && b.x < a.x + a.w + clear && a.y < b.y + b.h + clear && b.y < a.y + a.h + clear;

/** Does a thick segment touch the box? (sampled along its length) */
function segHits(s: BbSeg, r: Rect): boolean {
  const n = Math.max(2, Math.ceil(Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y) / 2));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = s.a.x + (s.b.x - s.a.x) * t;
    const y = s.a.y + (s.b.y - s.a.y) * t;
    if (overlaps({ x: x - s.w / 2, y: y - s.w / 2, w: s.w, h: s.w }, r)) return true;
  }
  return false;
}

/** Everything wrong with the finished layout's words (empty = every word clear and readable). */
export function boardClashes(L: BbLayout): string[] {
  const out: string[] = [];
  const panel: Rect = { x: 0, y: 0, w: L.w, h: L.h };
  const inside = (r: Rect) => r.x >= panel.x - 0.5 && r.y >= panel.y - 0.5 && r.x + r.w <= panel.w + 0.5 && r.y + r.h <= panel.h + 0.5;
  const segs: { id: string; s: BbSeg }[] = [
    { id: 'lead+', s: L.source.plus },
    { id: 'lead−', s: L.source.minus },
    ...L.resistor.leads.map((s, i) => ({ id: `rlead${i}`, s })),
    ...L.jumpers.map((j) => ({ id: j.id, s: j.seg })),
    ...(L.missing ? [{ id: L.missing.id, s: L.missing.seg }] : []),
  ];
  const boxes: { id: string; r: Rect }[] = [
    { id: 'switch', r: L.switch.body },
    { id: 'resistor', r: L.resistor.body },
    { id: 'groove', r: L.groove },
    ...L.outlines.map((r, i) => ({ id: `outline${i}`, r })),
    ...L.badges.map((b, i) => ({ id: `badge${i}`, r: { x: b.x - L.badgeR - 1, y: b.y - L.badgeR - 1, w: 2 * L.badgeR + 2, h: 2 * L.badgeR + 2 } })),
    ...L.chevrons.map((c, i) => ({ id: `chev${i}`, r: { x: c.x - 4 * c.k, y: c.y - 4 * c.k, w: 8 * c.k, h: 8 * c.k } })),
    ...L.holes.map((h, i) => ({ id: `hole${i}`, r: { x: h.x - h.s / 2, y: h.y - h.s / 2, w: h.s, h: h.s } })),
  ];
  for (const l of L.labels) {
    const r: Rect = { x: l.x, y: l.y, w: l.w, h: l.h };
    if (l.fs < MIN_PT * Math.min(1, L.ts) - 1e-9) out.push(`${l.id} "${l.text}" is ${l.fs} pt`);
    if (!inside(r)) out.push(`${l.id} "${l.text}" runs outside the panel`);
    for (const s of segs) if (segHits(s.s, r)) out.push(`${l.id} "${l.text}" lies on ${s.id}`);
    for (const b of boxes) if (overlaps(r, b.r)) out.push(`${l.id} "${l.text}" lies on ${b.id}`);
    // the source's own words sit inside its box; every other word stays off it
    if (!l.id.startsWith('src') && overlaps(r, L.source.box)) out.push(`${l.id} "${l.text}" lies on the source`);
    if (l.id.startsWith('src') && !(r.x >= L.source.box.x && r.x + r.w <= L.source.box.x + L.source.box.w && r.y >= L.source.box.y && r.y + r.h <= L.source.box.y + L.source.box.h)) out.push(`${l.id} "${l.text}" leaves the source box`);
  }
  for (let i = 0; i < L.labels.length; i++)
    for (let j = i + 1; j < L.labels.length; j++) {
      const a = L.labels[i]!;
      const c = L.labels[j]!;
      if (overlaps(a, c, 1)) out.push(`${a.id} "${a.text}" and ${c.id} "${c.text}" overlap`);
    }
  // a word drawn on the light board (row numbers, node names, rail marks) stays on the board
  for (const l of L.labels) if (l.tone === 'board' && !(l.x >= L.body.x && l.x + l.w <= L.body.x + L.body.w && l.y >= L.body.y && l.y + l.h <= L.body.y + L.body.h)) out.push(`${l.id} "${l.text}" leaves the board`);
  return out;
}
