/**
 * Electronics Workbench lab: THE SCHEMATIC SHEET. One description of a
 * circuit drawing on a grid, which the panel draws (SchematicPanel.tsx) and the
 * DC solver solves (toCircuit → engine/network.ts), so the drawing and the
 * numbers can never disagree.
 *
 * PURE TypeScript, zero React / Skia. Node-loadable (`.ts` on relative imports).
 *
 * COORDINATES are GRID UNITS, origin top-left, y DOWN. The sheet is `cols × rows`
 * grid steps. A part's `at` is its center; every pin offset below is a whole
 * number, so a part placed at a whole-number `at` has every pin on a grid point
 * in all four rotations (sheetProblems checks this). Wires are orthogonal
 * polylines whose points sit on the half grid. Tags, probes and frames may use
 * the half grid.
 *
 * ORIENTATION: `rot` turns the part clockwise on screen (y down). `flip` mirrors
 * the part left to right in its own frame BEFORE it turns, except the op-amp,
 * whose `flip` swaps its two inputs (+ and − trade places; the rails stay with
 * the positive rail on top, as schematics draw them).
 *
 * PIN NAMES (local offsets in grid units at rot 0, no flip):
 *   resistor, capacitor, inductor, switch, lamp, open, link: a (−1, 0), b (1, 0)
 *   pot: a (−1, 0), b (1, 0), w (0, 1) the wiper (0 = at a, 1 = at b)
 *   capacitor_polar: plus (−1, 0), minus (1, 0)
 *   diode, led: a (−1, 0) the anode, k (1, 0) the cathode
 *   npn: b (−1, 0), c (0, −1), e (0, 1)
 *   mosfet_n: g (−1, 0), d (0, −1), s (0, 1)
 *   opamp: plus (−2, −1), minus (−2, 1), out (2, 0), vp (0, −1) positive rail, vn (0, 1) negative rail
 *   source_dc, source_ac, meter: plus (0, −1), minus (0, 1) (meter plus = its red lead, minus = COM)
 *   supply: plus (2, −1), minus (2, 1) (the bench supply's + and − binding posts on its right side)
 *   transformer: p1 (−2, −1), p2 (−2, 1) primary; s1 (2, −1), s2 (2, 1) secondary
 *   regulator: in (−2, 0), out (2, 0), ref (0, 1)
 *   block: in (−2, 0), out (2, 0), top (0, −1), bottom (0, 1) (top / bottom leads drawn only when wired)
 *   reference: p (0, −1) (its stem's top; the symbol hangs below it)
 *   test_point: p (0, 0) (sits ON a wire; its flag stands up and to the right)
 *   terminal: t (0, 0) (a small open circle at a wire's end)
 *
 * NETS. A wire's `net` is the name of the conductor it draws. `netsOf` gives the
 * DRAWN net of every pin (the wire whose end or path touches it). A wire with
 * look 'missing' is drawn dashed because it is NOT there: it connects nothing.
 * A 'broken' wire is drawn with a gap (brokenGap) and conducts on each side of
 * the gap only. `toCircuit` turns the drawing into the solver's circuit by
 * following the conductors themselves: wires of one net that touch are one
 * node; every reference symbol is the same node; terminals with the same name
 * are the same node (power-rail ports); a pin with no wire is a node of its own.
 */
import type { Circuit, Part } from '../../engine/network.ts';

/* ── the description ─────────────────────────────────────────────────────── */

export type Pt = { x: number; y: number };
export type Rot = 0 | 90 | 180 | 270;

export const PART_KINDS = [
  'resistor',
  'pot',
  'capacitor',
  'capacitor_polar',
  'inductor',
  'transformer',
  'diode',
  'led',
  'npn',
  'mosfet_n',
  'opamp',
  'source_dc',
  'source_ac',
  'supply',
  'switch',
  'lamp',
  'reference',
  'test_point',
  'meter',
  'block',
  'regulator',
  'open',
  'link',
  'terminal',
] as const;
export type PartKind = (typeof PART_KINDS)[number];

export type PartLook = 'normal' | 'dim' | 'fault' | 'over' | 'off' | 'lit';

export type SheetPart = {
  id: string;
  kind: PartKind;
  /** The part's center, in grid units. */
  at: Pt;
  rot?: Rot;
  flip?: boolean;
  /** Its designator ("R1"). Reference symbols always read REF. */
  name?: string;
  /** Its value, already formatted by the caller with engine/fmt.ts ("1 kΩ"). */
  value?: string;
  look?: PartLook;
  /** A switch's contact (default open) or a link's strap (default in place). */
  closed?: boolean;
  /** A potentiometer's wiper, 0 (at pin a) to 1 (at pin b). Default 0.5. */
  wiper?: number;
  /** A meter's letter: "V", "A", "Ω". */
  letter?: string;
  /** A block's words ("GAIN ×2"). */
  text?: string;
};

export type WireLook = 'normal' | 'dim' | 'live' | 'broken' | 'missing';
export type SheetWire = { id: string; net: string; pts: readonly Pt[]; look?: WireLook };

export type TagKind = 'volts' | 'amps' | 'name' | 'note';
export type Side = 'above' | 'below' | 'left' | 'right';
export type SheetTag = { at: Pt; text: string; kind: TagKind; side?: Side };

/** Static chevrons along a wire showing which way conventional current goes:
 *  dir 1 = from the wire's first point toward its last, −1 = the other way. */
export type SheetArrow = { wire: string; dir: 1 | -1; count?: number; label?: string };

export type ProbeLead = 'red' | 'black' | 'clip' | 'scope';
export type SheetProbe = { at: Pt; lead: ProbeLead; label?: string };

export type SheetFrame = { x: number; y: number; w: number; h: number; title: string };

export type Sheet = {
  cols: number;
  rows: number;
  parts: readonly SheetPart[];
  wires: readonly SheetWire[];
  tags?: readonly SheetTag[];
  arrows?: readonly SheetArrow[];
  probes?: readonly SheetProbe[];
  frames?: readonly SheetFrame[];
};

/** A box in grid units, by its corners. */
export type GRect = { x0: number; y0: number; x1: number; y1: number };

/* ── footprints: pins and body boxes in the part's own frame ─────────────── */

/** Every kind's pins at rot 0, no flip (whole numbers: see the header). */
export const PINS: { readonly [K in PartKind]: Readonly<Record<string, Pt>> } = {
  resistor: { a: { x: -1, y: 0 }, b: { x: 1, y: 0 } },
  pot: { a: { x: -1, y: 0 }, b: { x: 1, y: 0 }, w: { x: 0, y: 1 } },
  capacitor: { a: { x: -1, y: 0 }, b: { x: 1, y: 0 } },
  capacitor_polar: { plus: { x: -1, y: 0 }, minus: { x: 1, y: 0 } },
  inductor: { a: { x: -1, y: 0 }, b: { x: 1, y: 0 } },
  transformer: { p1: { x: -2, y: -1 }, p2: { x: -2, y: 1 }, s1: { x: 2, y: -1 }, s2: { x: 2, y: 1 } },
  diode: { a: { x: -1, y: 0 }, k: { x: 1, y: 0 } },
  led: { a: { x: -1, y: 0 }, k: { x: 1, y: 0 } },
  npn: { b: { x: -1, y: 0 }, c: { x: 0, y: -1 }, e: { x: 0, y: 1 } },
  mosfet_n: { g: { x: -1, y: 0 }, d: { x: 0, y: -1 }, s: { x: 0, y: 1 } },
  opamp: { plus: { x: -2, y: -1 }, minus: { x: -2, y: 1 }, out: { x: 2, y: 0 }, vp: { x: 0, y: -1 }, vn: { x: 0, y: 1 } },
  source_dc: { plus: { x: 0, y: -1 }, minus: { x: 0, y: 1 } },
  source_ac: { plus: { x: 0, y: -1 }, minus: { x: 0, y: 1 } },
  supply: { plus: { x: 2, y: -1 }, minus: { x: 2, y: 1 } },
  switch: { a: { x: -1, y: 0 }, b: { x: 1, y: 0 } },
  lamp: { a: { x: -1, y: 0 }, b: { x: 1, y: 0 } },
  reference: { p: { x: 0, y: -1 } },
  test_point: { p: { x: 0, y: 0 } },
  meter: { plus: { x: 0, y: -1 }, minus: { x: 0, y: 1 } },
  block: { in: { x: -2, y: 0 }, out: { x: 2, y: 0 }, top: { x: 0, y: -1 }, bottom: { x: 0, y: 1 } },
  regulator: { in: { x: -2, y: 0 }, out: { x: 2, y: 0 }, ref: { x: 0, y: 1 } },
  open: { a: { x: -1, y: 0 }, b: { x: 1, y: 0 } },
  link: { a: { x: -1, y: 0 }, b: { x: 1, y: 0 } },
  terminal: { t: { x: 0, y: 0 } },
};

const R = (x0: number, y0: number, x1: number, y1: number): GRect => ({ x0, y0, x1, y1 });

/**
 * The body boxes of each kind at rot 0 (grid units): the drawn symbol with its
 * leads, so every pin lies on a box's edge (a wire that ends at a pin never
 * enters a box; a wire that crosses a box runs through the symbol). Shaped
 * parts use more than one box (the op-amp's triangle, a transistor's leads).
 * The symbols (geometry.ts GLYPH) are drawn inside these boxes; a test holds
 * every drawn point inside them.
 */
export function localRects(p: SheetPart): GRect[] {
  switch (p.kind) {
    case 'resistor':
      return [R(-1, -0.3, 1, 0.3)];
    case 'pot':
      return [R(-1, -0.3, 1, 0.3), R(-0.68, 0.3, 0.68, 1)];
    case 'capacitor':
      return [R(-1, -0.46, 1, 0.46)];
    case 'capacitor_polar':
      return [R(-1, -0.5, 1, 0.46)];
    case 'inductor':
      return [R(-1, -0.4, 1, 0.1)];
    case 'transformer':
      return [R(-2, -1, 2, 1)];
    case 'diode':
      return [R(-1, -0.36, 1, 0.36)];
    case 'led':
      return [R(-1, -0.86, 1, p.look === 'lit' ? 0.48 : 0.36)];
    case 'npn':
      return [R(-1, -0.66, 0.5, 0.66), R(-0.12, -1, 0.12, 1)];
    case 'mosfet_n':
      return [R(-1, -0.64, 0.46, 0.64), R(-0.12, -1, 0.12, 1)];
    case 'opamp':
      return [R(-2, -1.5, 0, 1.5), R(0, -0.76, 2, 0.76)];
    case 'source_dc':
    case 'source_ac':
      return [R(-0.56, -1, 0.56, 1)];
    case 'supply':
      return [R(-1.4, -1.6, 1.3, 1.6), R(1.3, -1.12, 2, -0.88), R(1.3, 0.88, 2, 1.12)];
    case 'switch':
      return [R(-1, -0.46, 1, 0.14)];
    case 'lamp':
      return [p.look === 'lit' ? R(-1, -0.76, 1, 0.76) : R(-1, -0.46, 1, 0.46)];
    case 'reference':
      return [R(-0.46, -1, 0.46, 0.3)];
    case 'test_point':
      // The flag only: the pin itself sits on the wire it marks.
      return [R(-0.12, -1, 0.5, -0.16)];
    case 'meter':
      return [R(-0.66, -1, 0.66, 1)];
    case 'block':
      return [R(-2, -0.8, 2, 0.8), R(-0.12, -1, 0.12, -0.8), R(-0.12, 0.8, 0.12, 1)];
    case 'regulator':
      return [R(-2, -0.8, 2, 0.8), R(-0.12, 0.8, 0.12, 1)];
    case 'open':
      return [R(-1, -0.16, 1, 0.16)];
    case 'link':
      return [R(-1, -0.44, 1, 0.16)];
    case 'terminal':
      return [R(-0.16, -0.16, 0.16, 0.16)];
  }
}

/** Which way the part's long axis runs at rot 0 (its labels go beside it). */
export const AXIS: { readonly [K in PartKind]: 'h' | 'v' } = {
  resistor: 'h',
  pot: 'h',
  capacitor: 'h',
  capacitor_polar: 'h',
  inductor: 'h',
  transformer: 'h',
  diode: 'h',
  led: 'h',
  npn: 'v',
  mosfet_n: 'v',
  opamp: 'h',
  source_dc: 'v',
  source_ac: 'v',
  supply: 'v',
  switch: 'h',
  lamp: 'h',
  reference: 'v',
  test_point: 'v',
  meter: 'v',
  block: 'h',
  regulator: 'h',
  open: 'h',
  link: 'h',
  terminal: 'v',
};

/** Parts that only MARK a point (they are not components of the circuit). */
export const MARKERS: ReadonlySet<PartKind> = new Set<PartKind>(['reference', 'test_point', 'terminal']);

/* ── placing a part on the sheet ─────────────────────────────────────────── */

/** Kills float dust (0.1 + 0.2) and −0, so grid tests compare exactly. */
export const snap = (v: number): number => {
  const r = Math.round(v * 1e9) / 1e9;
  return r === 0 ? 0 : r;
};

/** A point of the part's own frame (rot 0, no flip) placed on the sheet. */
export function toSheet(p: SheetPart, q: Pt): Pt {
  const x = p.flip && p.kind !== 'opamp' ? -q.x : q.x;
  const y = q.y;
  let rx = x;
  let ry = y;
  switch (p.rot ?? 0) {
    case 90:
      rx = -y;
      ry = x;
      break;
    case 180:
      rx = -x;
      ry = -y;
      break;
    case 270:
      rx = y;
      ry = -x;
      break;
    default:
      break;
  }
  return { x: snap(p.at.x + rx), y: snap(p.at.y + ry) };
}

/** A box of the part's own frame placed on the sheet. */
export function rectToSheet(p: SheetPart, r: GRect): GRect {
  const a = toSheet(p, { x: r.x0, y: r.y0 });
  const b = toSheet(p, { x: r.x1, y: r.y1 });
  return { x0: Math.min(a.x, b.x), y0: Math.min(a.y, b.y), x1: Math.max(a.x, b.x), y1: Math.max(a.y, b.y) };
}

/** The part's pins in its own frame, after an op-amp's input swap. */
export function localPins(p: SheetPart): Record<string, Pt> {
  const base = PINS[p.kind];
  const out: Record<string, Pt> = {};
  for (const k of Object.keys(base)) out[k] = { ...base[k]! };
  if (p.kind === 'opamp' && p.flip) {
    const plus = out.plus!;
    out.plus = out.minus!;
    out.minus = plus;
  }
  return out;
}

/** Every terminal of the part, in grid units on the sheet (names: see the header). */
export function pinsOf(p: SheetPart): Record<string, Pt> {
  const loc = localPins(p);
  const out: Record<string, Pt> = {};
  for (const k of Object.keys(loc)) out[k] = toSheet(p, loc[k]!);
  return out;
}

/** The part's body boxes on the sheet. */
export function partRects(p: SheetPart): GRect[] {
  return localRects(p).map((r) => rectToSheet(p, r));
}

/** One box around the whole part. */
export function partBounds(p: SheetPart): GRect {
  return unionRects(partRects(p));
}

export function unionRects(rs: readonly GRect[]): GRect {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const r of rs) {
    x0 = Math.min(x0, r.x0);
    y0 = Math.min(y0, r.y0);
    x1 = Math.max(x1, r.x1);
    y1 = Math.max(y1, r.y1);
  }
  return { x0, y0, x1, y1 };
}

/** The part's long axis on the sheet, after its rotation. */
export function axisOf(p: SheetPart): 'h' | 'v' {
  const a = AXIS[p.kind];
  const turned = (p.rot ?? 0) === 90 || (p.rot ?? 0) === 270;
  return turned ? (a === 'h' ? 'v' : 'h') : a;
}

/* ── small geometry ──────────────────────────────────────────────────────── */

const EPS = 1e-6;
export const samePt = (a: Pt, b: Pt): boolean => Math.abs(a.x - b.x) < EPS && Math.abs(a.y - b.y) < EPS;
const key = (p: Pt): string => `${snap(p.x)},${snap(p.y)}`;

export type Seg = { a: Pt; b: Pt };

export function segsOf(pts: readonly Pt[]): Seg[] {
  const out: Seg[] = [];
  for (let i = 1; i < pts.length; i++) out.push({ a: pts[i - 1]!, b: pts[i]! });
  return out;
}

const isH = (s: Seg): boolean => Math.abs(s.a.y - s.b.y) < EPS;
const isV = (s: Seg): boolean => Math.abs(s.a.x - s.b.x) < EPS;

/** Is `p` on the orthogonal segment (ends included)? */
export function onSeg(p: Pt, s: Seg): boolean {
  if (isV(s)) return Math.abs(p.x - s.a.x) < EPS && p.y >= Math.min(s.a.y, s.b.y) - EPS && p.y <= Math.max(s.a.y, s.b.y) + EPS;
  if (isH(s)) return Math.abs(p.y - s.a.y) < EPS && p.x >= Math.min(s.a.x, s.b.x) - EPS && p.x <= Math.max(s.a.x, s.b.x) + EPS;
  return false;
}

/** Is `p` strictly inside the segment (not at an end)? */
const insideSeg = (p: Pt, s: Seg): boolean => onSeg(p, s) && !samePt(p, s.a) && !samePt(p, s.b);

export const onPath = (p: Pt, pts: readonly Pt[]): boolean => segsOf(pts).some((s) => onSeg(p, s));

/** Where a horizontal and a vertical segment cross, both strictly inside. */
function crossing(s: Seg, t: Seg): Pt | null {
  const h = isH(s) && isV(t) ? s : isV(s) && isH(t) ? t : null;
  if (!h) return null;
  const v = h === s ? t : s;
  const p = { x: v.a.x, y: h.a.y };
  return insideSeg(p, h) && insideSeg(p, v) ? p : null;
}

/** The length two collinear segments share (0 when they do not run together). */
function overlapLen(s: Seg, t: Seg): number {
  if (isH(s) && isH(t) && Math.abs(s.a.y - t.a.y) < EPS) {
    const lo = Math.max(Math.min(s.a.x, s.b.x), Math.min(t.a.x, t.b.x));
    const hi = Math.min(Math.max(s.a.x, s.b.x), Math.max(t.a.x, t.b.x));
    return Math.max(0, hi - lo);
  }
  if (isV(s) && isV(t) && Math.abs(s.a.x - t.a.x) < EPS) {
    const lo = Math.max(Math.min(s.a.y, s.b.y), Math.min(t.a.y, t.b.y));
    const hi = Math.min(Math.max(s.a.y, s.b.y), Math.max(t.a.y, t.b.y));
    return Math.max(0, hi - lo);
  }
  return 0;
}

/** Does the segment pass through the OPEN inside of the box? */
export function segThroughRect(s: Seg, r: GRect): boolean {
  if (isH(s)) {
    const y = s.a.y;
    if (!(y > r.y0 + EPS && y < r.y1 - EPS)) return false;
    return Math.max(Math.min(s.a.x, s.b.x), r.x0) < Math.min(Math.max(s.a.x, s.b.x), r.x1) - EPS;
  }
  if (isV(s)) {
    const x = s.a.x;
    if (!(x > r.x0 + EPS && x < r.x1 - EPS)) return false;
    return Math.max(Math.min(s.a.y, s.b.y), r.y0) < Math.min(Math.max(s.a.y, s.b.y), r.y1) - EPS;
  }
  return false;
}

const rectsOverlap = (a: GRect, b: GRect): boolean => Math.max(a.x0, b.x0) < Math.min(a.x1, b.x1) - EPS && Math.max(a.y0, b.y0) < Math.min(a.y1, b.y1) - EPS;

/** Do two polylines touch (a point of one on the other, or a crossing)? */
function pathsTouch(p: readonly Pt[], q: readonly Pt[]): boolean {
  if (p.some((v) => onPath(v, q)) || q.some((v) => onPath(v, p))) return true;
  for (const s of segsOf(p)) for (const t of segsOf(q)) if (crossing(s, t)) return true;
  return false;
}

class UF {
  private parent: number[];
  constructor(n: number) {
    this.parent = Array.from({ length: n }, (_, i) => i);
  }
  find(i: number): number {
    let r = i;
    while (this.parent[r] !== r) r = this.parent[r]!;
    let c = i;
    while (c !== r) {
      const n = this.parent[c]!;
      this.parent[c] = r;
      c = n;
    }
    return r;
  }
  union(a: number, b: number): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent[Math.max(ra, rb)] = Math.min(ra, rb);
  }
}

/* ── wires ───────────────────────────────────────────────────────────────── */

/** A wire that is drawn as present (every look but 'missing'). */
export const conducts = (w: SheetWire): boolean => (w.look ?? 'normal') !== 'missing';

/** Length of the gap a 'broken' wire is drawn with (grid units). */
export const BROKEN_GAP = 0.5;

/** Where a 'broken' wire's gap is: centered on its longest segment. */
export function brokenGap(w: SheetWire): { seg: number; a: Pt; b: Pt } | null {
  const segs = segsOf(w.pts);
  if (!segs.length) return null;
  let best = 0;
  let bestLen = -1;
  segs.forEach((s, i) => {
    const len = Math.abs(s.b.x - s.a.x) + Math.abs(s.b.y - s.a.y);
    if (len > bestLen + EPS) {
      best = i;
      bestLen = len;
    }
  });
  const s = segs[best]!;
  const gap = Math.min(BROKEN_GAP, bestLen / 2);
  const ux = Math.sign(s.b.x - s.a.x);
  const uy = Math.sign(s.b.y - s.a.y);
  const mx = (s.a.x + s.b.x) / 2;
  const my = (s.a.y + s.b.y) / 2;
  return { seg: best, a: { x: snap(mx - (ux * gap) / 2), y: snap(my - (uy * gap) / 2) }, b: { x: snap(mx + (ux * gap) / 2), y: snap(my + (uy * gap) / 2) } };
}

/** The conducting pieces of the sheet's wires: a 'missing' wire has none, a
 *  'broken' wire two (one each side of its gap). */
export function wirePieces(sheet: Sheet): { wire: string; net: string; pts: Pt[] }[] {
  const out: { wire: string; net: string; pts: Pt[] }[] = [];
  for (const w of sheet.wires) {
    if (!conducts(w)) continue;
    if ((w.look ?? 'normal') === 'broken') {
      const g = brokenGap(w);
      if (g) {
        out.push({ wire: w.id, net: w.net, pts: [...w.pts.slice(0, g.seg + 1), g.a] });
        out.push({ wire: w.id, net: w.net, pts: [g.b, ...w.pts.slice(g.seg + 1)] });
        continue;
      }
    }
    out.push({ wire: w.id, net: w.net, pts: [...w.pts] });
  }
  return out;
}

/* ── netsOf ──────────────────────────────────────────────────────────────── */

/** The DRAWN net of every pin: the first present wire whose end or path
 *  touches it ('missing' wires connect nothing); null = no wire there. */
export function netsOf(sheet: Sheet): Record<string, Record<string, string | null>> {
  const out: Record<string, Record<string, string | null>> = {};
  const wires = sheet.wires.filter(conducts);
  for (const p of sheet.parts) {
    const pins = pinsOf(p);
    const row: Record<string, string | null> = {};
    for (const [name, at] of Object.entries(pins)) {
      const w = wires.find((x) => onPath(at, x.pts));
      row[name] = w ? w.net : null;
    }
    out[p.id] = row;
  }
  return out;
}

/* ── junctions ───────────────────────────────────────────────────────────── */

/**
 * The junction dots, computed: a point where three or more conductor arms of
 * the SAME net meet (a wire end = 1 arm, a wire passing through = 2, a part's
 * pin = 1; a test point's own ring is its mark, so it adds none). A corner (2)
 * or two wires meeting end to end (2) get none; a crossing of two different
 * nets gets none. 'missing' wires add nothing (they are not there).
 */
export function junctions(sheet: Sheet): Pt[] {
  const byNet = new Map<string, SheetWire[]>();
  for (const w of sheet.wires) {
    if (!conducts(w)) continue;
    if (!byNet.has(w.net)) byNet.set(w.net, []);
    byNet.get(w.net)!.push(w);
  }
  const pins: Pt[] = [];
  for (const p of sheet.parts) if (p.kind !== 'test_point') pins.push(...Object.values(pinsOf(p)));
  const out: Pt[] = [];
  const seen = new Set<string>();
  for (const wires of byNet.values()) {
    const segs = wires.flatMap((w) => segsOf(w.pts).map((s) => ({ s, w: w.id })));
    const cands: Pt[] = [];
    for (const w of wires) cands.push(...w.pts);
    for (const p of pins) if (wires.some((w) => onPath(p, w.pts))) cands.push(p);
    for (let i = 0; i < segs.length; i++)
      for (let j = i + 1; j < segs.length; j++) {
        if (segs[i]!.w === segs[j]!.w) continue;
        const c = crossing(segs[i]!.s, segs[j]!.s);
        if (c) cands.push(c);
      }
    const done = new Set<string>();
    for (const c of cands) {
      const k = key(c);
      if (done.has(k)) continue;
      done.add(k);
      let arms = 0;
      for (const { s } of segs) {
        if (samePt(c, s.a) || samePt(c, s.b)) arms += samePt(c, s.a) && samePt(c, s.b) ? 0 : 1;
        else if (onSeg(c, s)) arms += 2;
      }
      for (const p of pins) if (samePt(p, c)) arms += 1;
      if (arms >= 3 && !seen.has(k)) {
        seen.add(k);
        out.push({ x: snap(c.x), y: snap(c.y) });
      }
    }
  }
  return out;
}

/* ── problems ────────────────────────────────────────────────────────────── */

const onHalfGrid = (v: number): boolean => Number.isFinite(v) && Math.abs(v * 2 - Math.round(v * 2)) < 1e-9;
const onWholeGrid = (v: number): boolean => Number.isFinite(v) && Math.abs(v - Math.round(v)) < 1e-9;
const fmtPt = (p: Pt): string => `(${snap(p.x)}, ${snap(p.y)})`;

/** Everything wrong with the sheet as a drawing (empty = sound). For builders
 *  and tests: these strings are never shown to a learner. */
export function sheetProblems(sheet: Sheet): string[] {
  const out: string[] = [];
  const parts = sheet.parts;
  const wires = sheet.wires;
  const inside = (p: Pt) => p.x >= -EPS && p.y >= -EPS && p.x <= sheet.cols + EPS && p.y <= sheet.rows + EPS;

  if (!(sheet.cols > 0 && sheet.rows > 0)) out.push('the sheet needs cols and rows above 0');

  // ids
  const ids = new Set<string>();
  for (const x of [...parts.map((p) => p.id), ...wires.map((w) => w.id)]) {
    if (ids.has(x)) out.push(`id "${x}" is used twice`);
    ids.add(x);
  }

  // parts
  const allPins: { part: SheetPart; pin: string; at: Pt }[] = [];
  // A part with no known kind or no position has no pins or body: the checks after the parts cannot run on it.
  let unreadable = false;
  for (const p of parts) {
    if (!(PART_KINDS as readonly string[]).includes(p.kind)) {
      out.push(`part ${p.id}: unknown kind "${String(p.kind)}"`);
      unreadable = true;
      continue;
    }
    if (![0, 90, 180, 270].includes(p.rot ?? 0)) out.push(`part ${p.id}: rot must be 0, 90, 180 or 270`);
    if (!Number.isFinite(p.at.x) || !Number.isFinite(p.at.y)) {
      out.push(`part ${p.id}: its position is not a number`);
      unreadable = true;
      continue;
    }
    if (p.wiper != null && !(p.wiper >= 0 && p.wiper <= 1)) out.push(`part ${p.id}: wiper must be 0 to 1`);
    for (const [pin, at] of Object.entries(pinsOf(p))) {
      allPins.push({ part: p, pin, at });
      if (!onWholeGrid(at.x) || !onWholeGrid(at.y)) out.push(`part ${p.id}: pin ${pin} at ${fmtPt(at)} is not on a grid point`);
    }
    for (const r of partRects(p)) {
      if (!inside({ x: r.x0, y: r.y0 }) || !inside({ x: r.x1, y: r.y1 })) {
        out.push(`part ${p.id}: it runs outside the ${sheet.cols} × ${sheet.rows} sheet`);
        break;
      }
    }
  }
  if (unreadable) return out;
  for (let i = 0; i < parts.length; i++)
    for (let j = i + 1; j < parts.length; j++) {
      const a = partRects(parts[i]!);
      const b = partRects(parts[j]!);
      if (a.some((r) => b.some((q) => rectsOverlap(r, q)))) out.push(`parts ${parts[i]!.id} and ${parts[j]!.id} overlap`);
    }

  // wires: shape
  for (const w of wires) {
    if (w.pts.length < 2) {
      out.push(`wire ${w.id}: it needs two points or more`);
      continue;
    }
    w.pts.forEach((p) => {
      if (!onHalfGrid(p.x) || !onHalfGrid(p.y)) out.push(`wire ${w.id}: point ${fmtPt(p)} is not on the half grid`);
      if (!inside(p)) out.push(`wire ${w.id}: point ${fmtPt(p)} is outside the sheet`);
    });
    for (const s of segsOf(w.pts)) {
      if (samePt(s.a, s.b)) out.push(`wire ${w.id}: a segment of length 0 at ${fmtPt(s.a)}`);
      else if (!isH(s) && !isV(s)) out.push(`wire ${w.id}: segment ${fmtPt(s.a)} to ${fmtPt(s.b)} is not horizontal or vertical`);
    }
  }
  const good = wires.filter((w) => w.pts.length >= 2);

  // wires: where their ends land
  for (const w of good) {
    for (const end of [w.pts[0]!, w.pts[w.pts.length - 1]!]) {
      const onPin = allPins.some((q) => samePt(q.at, end));
      const onSame = good.some((o) => o !== w && o.net === w.net && onPath(end, o.pts));
      if (!onPin && !onSame) out.push(`wire ${w.id}: its end ${fmtPt(end)} lands on no pin and no wire of net ${w.net}`);
    }
  }

  // wires of different nets: never along each other, never touching
  for (let i = 0; i < good.length; i++)
    for (let j = i + 1; j < good.length; j++) {
      const a = good[i]!;
      const b = good[j]!;
      if (a.net === b.net) continue;
      let along = false;
      for (const s of segsOf(a.pts)) for (const t of segsOf(b.pts)) if (overlapLen(s, t) > EPS) along = true;
      if (along) out.push(`wires ${a.id} (${a.net}) and ${b.id} (${b.net}) run on top of each other`);
      else {
        const touch = a.pts.find((p) => onPath(p, b.pts)) ?? b.pts.find((p) => onPath(p, a.pts));
        if (touch) out.push(`wires ${a.id} (${a.net}) and ${b.id} (${b.net}) touch at ${fmtPt(touch)}`);
      }
    }

  // a pin touched by two different nets
  for (const q of allPins) {
    const nets = new Set(good.filter((w) => conducts(w) && onPath(q.at, w.pts)).map((w) => w.net));
    if (nets.size > 1) out.push(`part ${q.part.id}: pin ${q.pin} touches nets ${[...nets].join(' and ')}`);
  }

  // wires through bodies
  for (const w of good)
    for (const s of segsOf(w.pts))
      for (const p of parts) {
        if (!PART_KINDS.includes(p.kind)) continue;
        // a wire may end at (or pass through) a terminal's ring: that is how a terminal is wired
        if (p.kind === 'terminal' && onSeg(pinsOf(p).t!, s)) continue;
        if (partRects(p).some((r) => segThroughRect(s, r))) out.push(`wire ${w.id}: it runs through part ${p.id}`);
      }

  // every reference symbol is on a net
  const nets = netsOf(sheet);
  for (const p of parts) if (p.kind === 'reference' && !nets[p.id]?.p) out.push(`reference ${p.id}: no wire reaches it`);

  // a net drawn in separate pieces (not joined by touching, REF symbols or same-named terminals)
  {
    const present = good.filter(conducts);
    const uf = new UF(present.length);
    for (let i = 0; i < present.length; i++)
      for (let j = i + 1; j < present.length; j++)
        if (present[i]!.net === present[j]!.net && pathsTouch(present[i]!.pts, present[j]!.pts)) uf.union(i, j);
    const joinAt = (pts: Pt[]) => {
      const idx = present.map((w, i) => (pts.some((p) => onPath(p, w.pts)) ? i : -1)).filter((i) => i >= 0);
      for (let k = 1; k < idx.length; k++) if (present[idx[0]!]!.net === present[idx[k]!]!.net) uf.union(idx[0]!, idx[k]!);
    };
    joinAt(parts.filter((p) => p.kind === 'reference').map((p) => pinsOf(p).p!));
    const tNames = new Map<string, Pt[]>();
    for (const p of parts)
      if (p.kind === 'terminal' && p.name) {
        if (!tNames.has(p.name)) tNames.set(p.name, []);
        tNames.get(p.name)!.push(pinsOf(p).t!);
      }
    for (const pts of tNames.values()) joinAt(pts);
    for (const q of allPins) joinAt([q.at]);
    const pieces = new Map<string, Set<number>>();
    present.forEach((w, i) => {
      if (!pieces.has(w.net)) pieces.set(w.net, new Set());
      pieces.get(w.net)!.add(uf.find(i));
    });
    for (const [net, roots] of pieces) if (roots.size > 1) out.push(`net ${net} is drawn in ${roots.size} separate pieces`);
  }

  // tags, probes, arrows, frames
  const onSomething = (p: Pt) => good.some((w) => onPath(p, w.pts)) || allPins.some((q) => samePt(q.at, p));
  for (const t of sheet.tags ?? []) {
    if (!onSomething(t.at)) out.push(`tag "${t.text}" at ${fmtPt(t.at)} is on no wire and no pin`);
    if (!inside(t.at)) out.push(`tag "${t.text}" is outside the sheet`);
  }
  for (const p of sheet.probes ?? []) {
    if (!onSomething(p.at)) out.push(`probe ${p.lead} at ${fmtPt(p.at)} is on no wire and no pin`);
    if (!inside(p.at)) out.push(`probe ${p.lead} is outside the sheet`);
  }
  for (const a of sheet.arrows ?? []) {
    const w = wires.find((x) => x.id === a.wire);
    if (!w) out.push(`arrow: no wire "${a.wire}"`);
    else if (!conducts(w)) out.push(`arrow on wire ${a.wire}: a missing wire carries no current`);
  }
  for (const f of sheet.frames ?? []) {
    const fr: GRect = { x0: f.x, y0: f.y, x1: f.x + f.w, y1: f.y + f.h };
    if (!(f.w > 0 && f.h > 0) || !inside({ x: fr.x0, y: fr.y0 }) || !inside({ x: fr.x1, y: fr.y1 })) out.push(`frame "${f.title}" is outside the sheet`);
    const edges: Seg[] = [
      { a: { x: fr.x0, y: fr.y0 }, b: { x: fr.x1, y: fr.y0 } },
      { a: { x: fr.x1, y: fr.y0 }, b: { x: fr.x1, y: fr.y1 } },
      { a: { x: fr.x0, y: fr.y1 }, b: { x: fr.x1, y: fr.y1 } },
      { a: { x: fr.x0, y: fr.y0 }, b: { x: fr.x0, y: fr.y1 } },
    ];
    for (const p of parts) if (edges.some((e) => partRects(p).some((r) => segThroughRect(e, r)))) out.push(`frame "${f.title}" cuts through part ${p.id}`);
  }
  return out;
}

/* ── toCircuit ───────────────────────────────────────────────────────────── */

export type ElectricalValues = Readonly<Record<string, { ohms?: number; volts?: number }>>;

export type SheetCircuit = {
  circuit: Circuit;
  /** Components the DC solver does not model (capacitors, op-amps, a V or Ω meter…). Markers (reference,
   *  test_point, terminal) are not components and are not listed. */
  skipped: string[];
  /** Components left out because `electrical` has no value for them (a resistor without ohms…). */
  missing: string[];
  /** The ELECTRICAL node of every pin (the solver's net names): read `solution.volts[netOf[id][pin]]`. */
  netOf: Record<string, Record<string, string>>;
  /** The electrical node of each present wire (its first piece). */
  wireNet: Record<string, string>;
};

/**
 * Builds the solver's circuit from the drawing (see the header for how nodes are
 * found). Modeled: resistor (ohms); pot (ohms = the whole track: two resistors
 * `<id>:aw` and `<id>:wb` split by the wiper; a 0 Ω side is a wire); source_dc
 * and supply (volts); switch (closed, default open); link (in place unless
 * closed: false, then an open); open; meter with letter "A" (an ideal ammeter: a
 * wire whose current is the reading, id = the meter's id); lamp only when given
 * ohms. `reference` is a drawn net name; '' = the net of the first reference
 * symbol.
 */
export function toCircuit(sheet: Sheet, electrical: ElectricalValues, reference: string): SheetCircuit {
  const pieces = wirePieces(sheet);
  const uf = new UF(pieces.length);
  for (let i = 0; i < pieces.length; i++)
    for (let j = i + 1; j < pieces.length; j++)
      if (pieces[i]!.net === pieces[j]!.net && pathsTouch(pieces[i]!.pts, pieces[j]!.pts)) uf.union(i, j);
  const touching = (at: Pt) => pieces.map((pc, i) => (onPath(at, pc.pts) ? i : -1)).filter((i) => i >= 0);
  const joinAll = (idx: number[]) => {
    for (let k = 1; k < idx.length; k++) uf.union(idx[0]!, idx[k]!);
  };
  // a pin joins every conductor that reaches it
  for (const p of sheet.parts) for (const at of Object.values(pinsOf(p))) joinAll(touching(at));
  // every reference symbol is one node; same-named terminals are one node
  joinAll(sheet.parts.filter((p) => p.kind === 'reference').flatMap((p) => touching(pinsOf(p).p!)));
  const tNames = new Map<string, number[]>();
  for (const p of sheet.parts)
    if (p.kind === 'terminal' && p.name) {
      if (!tNames.has(p.name)) tNames.set(p.name, []);
      tNames.get(p.name)!.push(...touching(pinsOf(p).t!));
    }
  for (const idx of tNames.values()) joinAll(idx);

  // name each node after its first piece's net (a second island of one net gets "~2", …)
  const nameOf = new Map<number, string>();
  const used = new Set<string>();
  pieces.forEach((pc, i) => {
    const r = uf.find(i);
    if (nameOf.has(r)) return;
    let n = pc.net;
    for (let k = 2; used.has(n); k++) n = `${pc.net}~${k}`;
    used.add(n);
    nameOf.set(r, n);
  });
  const nodeOfPiece = (i: number) => nameOf.get(uf.find(i))!;

  const netOf: Record<string, Record<string, string>> = {};
  for (const p of sheet.parts) {
    const row: Record<string, string> = {};
    for (const [pin, at] of Object.entries(pinsOf(p))) {
      const t = touching(at);
      row[pin] = t.length ? nodeOfPiece(t[0]!) : `${p.id}.${pin}`;
    }
    netOf[p.id] = row;
  }
  const wireNet: Record<string, string> = {};
  pieces.forEach((pc, i) => {
    if (wireNet[pc.wire] === undefined) wireNet[pc.wire] = nodeOfPiece(i);
  });

  const out: Part[] = [];
  const skipped: string[] = [];
  const missing: string[] = [];
  const ohms = (id: string) => electrical[id]?.ohms;
  const volts = (id: string) => electrical[id]?.volts;
  const fin = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
  for (const p of sheet.parts) {
    const n = netOf[p.id]!;
    switch (p.kind) {
      case 'resistor': {
        const r = ohms(p.id);
        if (fin(r)) out.push({ kind: 'resistor', id: p.id, a: n.a!, b: n.b!, ohms: r });
        else missing.push(p.id);
        break;
      }
      case 'pot': {
        const r = ohms(p.id);
        if (!fin(r)) {
          missing.push(p.id);
          break;
        }
        const t = Math.min(1, Math.max(0, p.wiper ?? 0.5));
        const aw = r * t;
        const wb = r * (1 - t);
        out.push(aw > 0 ? { kind: 'resistor', id: `${p.id}:aw`, a: n.a!, b: n.w!, ohms: aw } : { kind: 'wire', id: `${p.id}:aw`, a: n.a!, b: n.w! });
        out.push(wb > 0 ? { kind: 'resistor', id: `${p.id}:wb`, a: n.w!, b: n.b!, ohms: wb } : { kind: 'wire', id: `${p.id}:wb`, a: n.w!, b: n.b! });
        break;
      }
      case 'source_dc':
      case 'supply': {
        const v = volts(p.id);
        if (fin(v)) out.push({ kind: 'source', id: p.id, plus: n.plus!, minus: n.minus!, volts: v });
        else missing.push(p.id);
        break;
      }
      case 'switch':
        out.push({ kind: 'switch', id: p.id, a: n.a!, b: n.b!, closed: p.closed === true });
        break;
      case 'link':
        out.push(p.closed === false ? { kind: 'open', id: p.id, a: n.a!, b: n.b! } : { kind: 'wire', id: p.id, a: n.a!, b: n.b! });
        break;
      case 'open':
        out.push({ kind: 'open', id: p.id, a: n.a!, b: n.b! });
        break;
      case 'meter':
        if ((p.letter ?? '').toUpperCase() === 'A') out.push({ kind: 'wire', id: p.id, a: n.plus!, b: n.minus! });
        else skipped.push(p.id);
        break;
      case 'lamp': {
        const r = ohms(p.id);
        if (fin(r)) out.push({ kind: 'resistor', id: p.id, a: n.a!, b: n.b!, ohms: r });
        else skipped.push(p.id);
        break;
      }
      default:
        if (!MARKERS.has(p.kind)) skipped.push(p.id);
        break;
    }
  }

  let ref = reference;
  if (ref === '') {
    const first = sheet.parts.find((p) => p.kind === 'reference');
    ref = first ? netOf[first.id]!.p! : '';
  } else {
    const i = pieces.findIndex((pc) => pc.net === reference);
    if (i >= 0) ref = nodeOfPiece(i);
  }
  return { circuit: { parts: out, reference: ref }, skipped, missing, netOf, wireNet };
}

/* ── the sheet in words (screen-reader fallback) ─────────────────────────── */

export const KIND_WORDS: { readonly [K in PartKind]: string } = {
  resistor: 'resistor',
  pot: 'potentiometer',
  capacitor: 'capacitor',
  capacitor_polar: 'polarized capacitor',
  inductor: 'inductor',
  transformer: 'transformer',
  diode: 'diode',
  led: 'LED',
  npn: 'NPN transistor',
  mosfet_n: 'N-channel MOSFET',
  opamp: 'op-amp',
  source_dc: 'DC voltage source',
  source_ac: 'AC signal source',
  supply: 'bench supply',
  switch: 'switch',
  lamp: 'lamp',
  reference: 'reference point',
  test_point: 'test point',
  meter: 'meter',
  block: 'block',
  regulator: 'voltage regulator',
  open: 'break in the wire',
  link: 'removable link',
  terminal: 'terminal',
};

const PROBE_WORDS: Record<ProbeLead, string> = { red: 'The red meter lead', black: 'The black meter lead', clip: 'The scope probe’s reference clip', scope: 'The scope probe' };

/** "a" or "an" by how the first word is SAID ("an 8 V", "a 1 kΩ", "an LED", "an NPN", "a DC"). */
function article(words: string): string {
  const first = words.split(/[\s-]/)[0] ?? '';
  if (/^\d/.test(first)) return /^(8|11|18)/.test(first) ? 'an' : 'a';
  if (/^[A-Z]{2,}/.test(first)) return /^[AEFHILMNORSX]/.test(first) ? 'an' : 'a';
  return /^[aeiou]/i.test(first) ? 'an' : 'a';
}

function listWords(xs: string[]): string {
  if (xs.length <= 1) return xs[0] ?? '';
  return `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
}

/** What the sheet shows, in plain words, for the screen reader. */
export function sheetSummary(sheet: Sheet): string {
  const nets = netsOf(sheet);
  const label = (p: SheetPart) => (p.kind === 'reference' ? 'REF' : p.name ?? `the ${KIND_WORDS[p.kind]}`);
  const partsOnNet = (net: string | null) => (net == null ? [] : sheet.parts.filter((p) => p.kind !== 'test_point' && Object.values(nets[p.id] ?? {}).includes(net)).map(label));
  const netAt = (pt: Pt): string | null => sheet.wires.filter(conducts).find((w) => onPath(pt, w.pts))?.net ?? null;
  const placeOf = (pt: Pt) => {
    const on = [...new Set(partsOnNet(netAt(pt)))];
    const where = on.length >= 2 ? `the point joining ${listWords(on)}` : on.length === 1 ? `the lead of ${on[0]}` : 'a point with nothing connected';
    // a test point drawn on that very spot names it
    const tp = sheet.parts.find((p) => p.kind === 'test_point' && p.name && samePt(p.at, pt));
    return tp ? `test point ${tp.name} (${where})` : where;
  };

  const items = sheet.parts
    .filter((p) => p.kind !== 'reference')
    .map((p) => {
      const value = p.value ? `${p.value} ` : '';
      const name = p.name ? ` ${p.name}` : '';
      // its state in brackets, so a list of parts never reads as a list of states ("an LED D1 (lit) and …")
      const state: string[] = [];
      if (p.kind === 'switch') state.push(p.closed ? 'closed' : 'open');
      if (p.kind === 'link') state.push(p.closed === false ? 'removed' : 'in place');
      if (p.kind === 'meter' && p.letter) state.push(`set to ${p.letter}`);
      if (p.kind === 'pot') state.push(`wiper at ${Math.round((p.wiper ?? 0.5) * 100)} percent of the way from end a to end b`);
      if ((p.kind === 'block' || p.kind === 'regulator') && p.text) state.push(p.text);
      const look = p.look === 'over' ? 'over its rating' : p.look === 'fault' ? 'marked faulty' : p.look === 'lit' ? 'lit' : p.look === 'off' ? 'dark' : '';
      if (look) state.push(look);
      const st = state.length ? ` (${state.join(', ')})` : '';
      return `${article(value + KIND_WORDS[p.kind])} ${value}${KIND_WORDS[p.kind]}${name}${st}`;
    });
  const refs = sheet.parts.filter((p) => p.kind === 'reference').length;
  if (refs) items.push('the reference point REF, the point every voltage is measured from');
  const lines: string[] = [`A schematic with ${listWords(items)}.`];

  for (const w of sheet.wires) {
    const look = w.look ?? 'normal';
    if (look !== 'missing' && look !== 'broken') continue;
    const ends = [w.pts[0]!, w.pts[w.pts.length - 1]!].map((e) => {
      const hit = sheet.parts.find((p) => Object.values(pinsOf(p)).some((q) => samePt(q, e)));
      return hit ? label(hit) : null;
    });
    const where = ends[0] && ends[1] ? ` between ${ends[0]} and ${ends[1]}` : '';
    lines.push(look === 'missing' ? `A wire is missing${where}: it is drawn dashed.` : `A wire is broken${where}.`);
  }
  for (const t of sheet.tags ?? []) lines.push(`${t.text} at ${placeOf(t.at)}.`);
  for (const a of sheet.arrows ?? []) {
    const w = sheet.wires.find((x) => x.id === a.wire);
    if (!w) continue;
    const ends = (a.dir === 1 ? [w.pts[0]!, w.pts[w.pts.length - 1]!] : [w.pts[w.pts.length - 1]!, w.pts[0]!]).map((e) => {
      const hit = sheet.parts.find((p) => p.kind !== 'test_point' && Object.values(pinsOf(p)).some((q) => samePt(q, e)));
      return hit ? label(hit) : null;
    });
    const path = ends[0] && ends[1] ? ` from ${ends[0]} toward ${ends[1]}` : '';
    lines.push(`Arrows show the current${path}${a.label ? `, ${a.label}` : ''}.`);
  }
  for (const p of sheet.probes ?? []) lines.push(`${PROBE_WORDS[p.lead]}${p.label ? ` (${p.label})` : ''} touches ${placeOf(p.at)}.`);
  return lines.join(' ');
}
