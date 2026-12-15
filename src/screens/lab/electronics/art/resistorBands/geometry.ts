/**
 * Electronics Workbench lab: A RESISTOR CLOSE UP, its four color bands named in words (Lesson 3's COLOR BANDS view;
 * the breadboard draws its resistor's bands with the same inks). Pure, zero React / Skia: the node tests load it.
 *
 * WHAT IS DRAWN (side view, one uniform scale):
 *   • the resistor lying flat across the panel, its two leads running out to the panel's sides;
 *   • its four bands, each with a thin leader line to its words: band 1 and band 3 above the part, band 2 and
 *     band 4 below it (so no two leaders cross), each as two lines ("BAND 1: BROWN", "FIRST DIGIT 1");
 *   • the part's size name above it ("¼ W PART") and, at the bottom, the value the bands give with its tolerance
 *     range ("1 kΩ ±5 %: 950 Ω TO 1.05 kΩ").
 *
 * TRUE DIMENSIONS, one scale for both parts so the 2 W part is drawn larger than the ¼ W part, as on a bench:
 * a ¼ W carbon film resistor is 6.3 mm long and 2.4 mm across; a 2 W metal oxide resistor is 15 mm long and 5 mm
 * across. The scale is fitted to the 2 W part. Bands sit at the usual places along the body (BAND_AT) and are
 * about a tenth of the body long each.
 *
 * Every word comes from the caller (the bench's model). Words are RN Text over the canvas, never under 9 pt × the
 * text scale; `bandsClashes` re-checks the finished layout: a word under 9 pt, outside the panel, on another
 * word, on the part or its leads, or on another band's leader.
 */
import { textBox } from '../schematic/geometry.ts';

export type BandInk = 'black' | 'brown' | 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'violet' | 'gray' | 'white' | 'gold' | 'silver';

/** Paint for each band color (the words beside every band carry the meaning; color never does alone). */
export const BAND_INK: Readonly<Record<BandInk, string>> = {
  black: '#1b1b1d',
  brown: '#7a4a24',
  red: '#d2342a',
  orange: '#ef7d22',
  yellow: '#f3d23a',
  green: '#2f9a4a',
  blue: '#2f62c8',
  violet: '#8a4cc2',
  gray: '#8d9096',
  white: '#f4f4f2',
  gold: '#c9a227',
  silver: '#c3c7cc',
};
/** The body paint (a beige carbon film / metal oxide coating) and its outline. */
export const BODY_INK = '#d9c7a0';
export const BODY_EDGE = '#8a7a58';
export const LEAD_INK = '#b9bcc2';

/** Real part sizes (mm). */
export const PART_MM = {
  quarter_w: { len: 6.3, dia: 2.4 },
  two_w: { len: 15, dia: 5 },
} as const;
export type PartSize = keyof typeof PART_MM;
/** Where the four bands sit along the body (fraction of its length, band centers) and each band's length. */
export const BAND_AT = [0.22, 0.36, 0.5, 0.79] as const;
export const BAND_LEN = 0.09;
/** Lead wire: 0.6 mm (¼ W) and 0.8 mm (2 W) across. */
export const LEAD_MM = { quarter_w: 0.6, two_w: 0.8 } as const;

export type BandsInput = {
  part: PartSize;
  /** The part's size name, drawn above it ("¼ W PART"). */
  partText: string;
  bands: readonly { ink: BandInk; head: string; sub: string }[];
  /** The value line at the bottom ("1 kΩ ±5 %: 950 Ω TO 1.05 kΩ"). */
  valueText: string;
};

export const FS = { head: 10, sub: 9.5, part: 10, value: 10.5 } as const;
export const MIN_PT = 9;
const PAD = 6;
const LINE_GAP = 1;
/** The least space between a label block and the body for its leader (px × ts). */
const LEADER_MIN = 10;
/** The close up's least panel height (px at text scale 1): the TRUE least height at 338 wide, clean at every height up to 300 at 338 and 353 (EW width ruling 2026-12-15; test/electronicsBenchAPass2 proves it, and that one less clashes). */
export const MIN_H = 87;

export type Rect = { x: number; y: number; w: number; h: number };
export type BandsLabel = { id: string; text: string; x: number; y: number; w: number; h: number; fs: number; tone: 'head' | 'sub' | 'part' | 'value' };
export type BandsLayout = {
  w: number;
  h: number;
  ts: number;
  /** px per mm. */
  k: number;
  body: Rect;
  /** Body corner radius (the end caps are rounded). */
  radius: number;
  leads: { x0: number; x1: number; y: number; w: number }[];
  bands: { x: number; w: number; ink: string; band: BandInk }[];
  leaders: { a: { x: number; y: number }; b: { x: number; y: number } }[];
  labels: BandsLabel[];
};

/** The close up fitted to a w × h panel at text scale ts. */
export function bandsLayout(inp: BandsInput, w: number, h: number, ts: number): BandsLayout {
  const pad = PAD * ts;
  const fs = (ask: number) => Math.max(MIN_PT, ask) * ts;
  const hb = (t: string, ask: number) => textBox(t, fs(ask));
  // text bands: part name on top, two label rows (above and below the body), value line at the bottom
  const two = (i: number) => {
    const b = inp.bands[i];
    if (!b) return { w: 0, h: 0 };
    const a = hb(b.head, FS.head);
    const c = hb(b.sub, FS.sub);
    return { w: Math.max(a.w, c.w), h: a.h + LINE_GAP * ts + c.h };
  };
  const upH = Math.max(two(0).h, two(2).h);
  const dnH = Math.max(two(1).h, two(3).h);
  const partBox = hb(inp.partText, FS.part);
  const valBox = hb(inp.valueText, FS.value);
  const leader = LEADER_MIN * ts;
  const textH = partBox.h + 3 * ts + upH + leader + leader + dnH + 4 * ts + valBox.h;
  // scale: the 2 W part (plus 3 mm of lead each side) across the width; its diameter in the height left over
  const big = PART_MM.two_w;
  const k = Math.max(1, Math.min((w - 2 * pad) / (big.len + 6), (h - 2 * pad - textH) / big.dia));
  const mm = PART_MM[inp.part];
  const bw = mm.len * k;
  const bh = mm.dia * k;
  // the body's center sits where the label rows above and below fit
  const top = pad + partBox.h + 3 * ts + upH + leader;
  const room = h - 2 * pad - textH; // height left for the body row
  const cy = top + room / 2 + leader * 0; // centered in its row
  const cx = w / 2;
  const body: Rect = { x: cx - bw / 2, y: cy - bh / 2, w: bw, h: bh };
  const leadW = LEAD_MM[inp.part] * k;
  const leads = [
    { x0: 0, x1: body.x, y: cy, w: leadW },
    { x0: body.x + bw, x1: w, y: cy, w: leadW },
  ];
  const bands = inp.bands.slice(0, 4).map((b, i) => ({ x: body.x + bw * (BAND_AT[i]! - BAND_LEN / 2), w: bw * BAND_LEN, ink: BAND_INK[b.ink], band: b.ink }));

  const labels: BandsLabel[] = [];
  const put = (id: string, text: string, x: number, y: number, ask: number, tone: BandsLabel['tone']) => {
    const tb = hb(text, ask);
    labels.push({ id, text, x, y, w: tb.w, h: tb.h, fs: fs(ask), tone });
    return tb;
  };
  // part name, centered over the panel
  put('part', inp.partText, cx - partBox.w / 2, pad, FS.part, 'part');
  // label blocks: band 1 upper left, band 3 upper right, band 2 lower left, band 4 lower right
  const upY = pad + partBox.h + 3 * ts;
  const dnY = cy + room / 2 + leader;
  const leaders: BandsLayout['leaders'] = [];
  const colX = (left: boolean, bw0: number) => (left ? Math.max(pad, cx - bw0 - 14 * ts - Math.max(0, bw / 2 - 30 * ts)) : Math.min(w - pad - bw0, cx + 14 * ts + Math.max(0, bw / 2 - 30 * ts)));
  const SLOTS: { i: number; left: boolean; up: boolean }[] = [
    { i: 0, left: true, up: true },
    { i: 2, left: false, up: true },
    { i: 1, left: true, up: false },
    { i: 3, left: false, up: false },
  ];
  for (const s of SLOTS) {
    const b = inp.bands[s.i];
    if (!b) continue;
    const blk = two(s.i);
    const x = colX(s.left, blk.w);
    const y = s.up ? upY + (upH - blk.h) : dnY;
    const a = hb(b.head, FS.head);
    put(`band${s.i}:head`, b.head, x, y, FS.head, 'head');
    put(`band${s.i}:sub`, b.sub, x, y + a.h + LINE_GAP * ts, FS.sub, 'sub');
    // the leader runs from the band's edge to the near end of the label block's edge
    const band = bands[s.i]!;
    const bx = band.x + band.w / 2;
    const tx = s.left ? x + blk.w * 0.75 : x + blk.w * 0.25;
    leaders.push({ a: { x: bx, y: s.up ? body.y : body.y + bh }, b: { x: tx, y: s.up ? y + blk.h + 2 * ts : y - 2 * ts } });
  }
  put('value', inp.valueText, cx - valBox.w / 2, h - pad - valBox.h, FS.value, 'value');
  return { w, h, ts, k, body, radius: Math.min(bh / 2, bw * 0.12), leads, bands, leaders, labels };
}

/* ── the clash check ─────────────────────────────────────────────────────── */

const overlaps = (a: Rect, b: Rect, clear = 0): boolean => a.x < b.x + b.w + clear && b.x < a.x + a.w + clear && a.y < b.y + b.h + clear && b.y < a.y + a.h + clear;

function lineHits(a: { x: number; y: number }, b: { x: number; y: number }, r: Rect): boolean {
  const n = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) return true;
  }
  return false;
}

/** Everything wrong with the finished layout (empty = every word clear and readable, no leader crossing a word). */
export function bandsClashes(L: BandsLayout): string[] {
  const out: string[] = [];
  const inside = (r: Rect) => r.x >= -0.5 && r.y >= -0.5 && r.x + r.w <= L.w + 0.5 && r.y + r.h <= L.h + 0.5;
  for (const l of L.labels) {
    if (l.fs < MIN_PT * Math.min(1, L.ts) - 1e-9) out.push(`${l.id} "${l.text}" is ${l.fs} pt`);
    if (!inside(l)) out.push(`${l.id} "${l.text}" runs outside the panel`);
    if (overlaps(l, L.body, 1)) out.push(`${l.id} "${l.text}" lies on the part`);
    for (const ld of L.leads) if (overlaps(l, { x: ld.x0, y: ld.y - ld.w / 2, w: ld.x1 - ld.x0, h: ld.w }, 1)) out.push(`${l.id} "${l.text}" lies on a lead`);
    L.leaders.forEach((ld, i) => {
      // a leader may touch only its own label block
      if (l.id.startsWith(`band${[0, 2, 1, 3][i]}:`)) return;
      if (lineHits(ld.a, ld.b, l)) out.push(`${l.id} "${l.text}" is crossed by leader ${i}`);
    });
  }
  for (let i = 0; i < L.labels.length; i++)
    for (let j = i + 1; j < L.labels.length; j++) if (overlaps(L.labels[i]!, L.labels[j]!, 1)) out.push(`"${L.labels[i]!.text}" and "${L.labels[j]!.text}" overlap`);
  // a leader must leave from its band and never run through the body
  L.leaders.forEach((ld, i) => {
    const inner: Rect = { x: L.body.x, y: L.body.y + 1, w: L.body.w, h: L.body.h - 2 };
    if (lineHits({ x: ld.a.x + (ld.b.x - ld.a.x) * 0.05, y: ld.a.y + (ld.b.y - ld.a.y) * 0.05 }, ld.b, inner)) out.push(`leader ${i} runs through the part`);
  });
  return out;
}
