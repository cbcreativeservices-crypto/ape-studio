/**
 * Electronics Workbench lab: THE SCHEMATIC'S LAYOUT (charter §2 layer 2). Pure,
 * zero React / Skia: the node tests load it.
 *
 *   GLYPH[kind](part)  the symbol's shapes in GRID UNITS in the part's own
 *                      frame (US symbols, default E8), as SVG path strings,
 *                      circles and upright polarity marks. symbols.tsx only
 *                      draws what this returns; a test holds every point of
 *                      every glyph inside the part's body boxes (sheet.ts).
 *   layoutSheet(...)   the sheet fitted to a w × h panel (one uniform scale,
 *                      centered), every part, wire, junction dot, current
 *                      chevron and probe in screen px, and every WORD placed by
 *                      rule: beside what it names, on the side with free room,
 *                      never over a wire, a symbol, a dot, a probe or another
 *                      word, at max(9, ask) × ts pt.
 *   labelClashes(...)  an independent re-check of the finished layout: any
 *                      word under 9 pt, outside the panel, or over anything.
 *
 * Every number that shapes the drawing lives in this file, with what it is.
 * Screen sizes are px at text scale 1 and grow with `ts` (FULL SCREEN).
 */
import { measurePath } from '../../../grounding/art/sharedB/fit.ts';
import {
  axisOf,
  brokenGap,
  junctions,
  localPins,
  netsOf,
  onSeg,
  partRects,
  pinsOf,
  rectToSheet,
  segsOf,
  toSheet,
  type GRect,
  type ProbeLead,
  type Pt,
  type Sheet,
  type SheetPart,
  type Side,
  type TagKind,
  type WireLook,
} from './sheet.ts';

export type Rect = { x: number; y: number; w: number; h: number };

/* ── the numbers ─────────────────────────────────────────────────────────── */

/** px between the panel's edge and the sheet's grid, × ts. */
export const PAD = 6;
/** The most one grid step grows to, px × ts: past it the symbols stop growing and the sheet is centered (a huge
 *  zigzag reads worse, not better). */
export const PITCH_MAX = 34;
/** Stroke widths, px × ts. `rim` is the dark edge drawn each side of a wire so two lanes never merge and a
 *  crossing of two nets shows a clear break. */
export const STROKE = { wire: 1.8, rim: 1.2, body: 1.7, heavy: 2.4, thin: 1.15 } as const;
/** Junction dot radius, px × ts (bigger than a wire and its rim, so a T reads as joined). */
export const DOT_R = 2.8;
/** Space between a word and what it names, px × ts. */
export const GAP = 2.5;
/** Least space between two words, px. */
export const CLEAR = 1;
/** Space between two stacked lines of words, px × ts. */
export const LINE_GAP = 1;
/** The size each word ASKS for, pt (the floor is 9; × ts). */
export const ASK = { name: 9.5, value: 9.5, tag: 9.5, arrow: 9, probe: 9, frame: 9, inner: 9.5, meter: 10, reg: 9 } as const;
/** The floor every word in a drawing keeps (charter: 9 pt on a 375-wide phone). */
export const MIN_PT = 9;
/** Text measure for the label face (Oswald Medium, letter spacing 0.5 in Lbl), on the SAFE side: average advance
 *  per character as a share of the size, the fixed tracking per character in px, and the visible glyph box height
 *  (capitals, digits, µ and Ω) as a share of the size. */
export const GLYPH_MEASURE = { w: 0.58, track: 0.5, h: 1.05 } as const;
/** Extra width handed to each RN Text beyond its measured box (centered, so never seen), so a font that runs a
 *  little wide is never cut off. */
export const TEXT_SLACK = 16;
/** Current chevrons: the scale of the shared Chevron (±3.4 units at k 1), × ts; how close (px) a chevron may come
 *  to a corner, a wire end or a dot; the default spacing in grid steps. */
export const CHEV = { k: 1.15, clear: 7, every: 2.5, max: 4 } as const;
/** A probe drawn touching a point: needle length, body length and body width, px × ts. */
export const PROBE = { needle: 8, body: 16, width: 5.5 } as const;
/** A probe takes the free direction with the most room round it, counted up to this many px × ts (past it, the
 *  first free direction in the usual order wins: up and to the right first). */
export const PROBE_ROOM = 10;
/** The words a probe carries when the sheet gives none. */
export const PROBE_WORD: Record<ProbeLead, string> = { red: 'RED', black: 'BLACK', clip: 'CLIP', scope: 'CH1' };
/** The ✕ badge of a 'fault' part and the heat mark of an 'over' part: size px × ts. */
export const BADGE = { r: 5, heatW: 11, heatH: 9 } as const;

/** Where inner words sit, in the part's own frame (grid units): the anchor and the box they must stay inside. */
export const INNER = {
  meter: { at: { x: 0, y: 0 }, within: { x0: -0.44, y0: -0.44, x1: 0.44, y1: 0.44 } },
  block: { at: { x: 0, y: 0 }, within: { x0: -1.52, y0: -0.72, x1: 1.52, y1: 0.72 } },
  regulator: {
    within: { x0: -1.54, y0: -0.74, x1: 1.54, y1: 0.74 },
    words: [
      { text: 'IN', at: { x: -1.08, y: -0.26 } },
      { text: 'OUT', at: { x: 0.98, y: -0.26 } },
      { text: 'REF', at: { x: 0, y: 0.4 } },
    ],
  },
  /** An op-amp's name and value may sit inside its triangle, left of center, clear of the + and − marks. */
  opamp: { at: { x: -0.5, y: 0 }, within: { x0: -1.26, y0: -0.62, x1: 0.2, y1: 0.62 } },
} as const;

/* ── the symbols' shapes (grid units, the part's own frame) ──────────────── */

export type RingTone = 'body' | 'hollow' | 'ink' | 'red' | 'black' | 'glow';
export type Glyph = {
  /** Filled areas drawn first (a body, a flag). */
  fills: { d: string; tone: 'body' | 'flag' }[];
  /** Circles: 'body' a dark disc with an ink rim, 'hollow' a ring (a terminal), 'ink' a solid dot, 'red' / 'black'
   *  a binding post, 'glow' a lit halo. */
  rings: { x: number; y: number; r: number; tone: RingTone }[];
  /** Strokes at body weight. */
  lines: string;
  /** Strokes at heavy weight (plates, bars, a lever, a strap). */
  heavy: string;
  /** Fine strokes (an LED's light arrows, a wiper). */
  thin: string;
  /** Filled arrowheads. */
  heads: string;
  /** A dashed outline (a removed link). */
  dashed: string;
  /** Short strokes of light round a lit LED or lamp. */
  rays: string;
  /** + and − marks, drawn UPRIGHT whatever the part's rotation. */
  marks: { x: number; y: number; sign: '+' | '−'; size: number }[];
  /** Shapes drawn UPRIGHT around (x, y) (an AC source's sine). */
  upright: { x: number; y: number; d: string }[];
};

const f = (v: number): string => String(Math.round(v * 10000) / 10000);
const M = (x: number, y: number) => `M${f(x)} ${f(y)}`;
const L = (x: number, y: number) => `L${f(x)} ${f(y)}`;
const poly = (pts: readonly [number, number][], close = false) => pts.map(([x, y], i) => (i ? L(x, y) : M(x, y))).join(' ') + (close ? ' Z' : '');

/** A filled arrowhead with its tip at (x1, y1), pointing along (x0, y0) → (x1, y1). */
export function headD(x0: number, y0: number, x1: number, y1: number, len = 0.15, half = 0.075): string {
  const d = Math.hypot(x1 - x0, y1 - y0) || 1;
  const ux = (x1 - x0) / d;
  const uy = (y1 - y0) / d;
  const bx = x1 - ux * len;
  const by = y1 - uy * len;
  return poly(
    [
      [x1, y1],
      [bx - uy * half, by + ux * half],
      [bx + uy * half, by - ux * half],
    ],
    true,
  );
}

/** A rounded box outline (corner radius r) as a path. */
function roundBox(x0: number, y0: number, x1: number, y1: number, r: number): string {
  return [
    M(x0 + r, y0),
    L(x1 - r, y0),
    `Q${f(x1)} ${f(y0)} ${f(x1)} ${f(y0 + r)}`,
    L(x1, y1 - r),
    `Q${f(x1)} ${f(y1)} ${f(x1 - r)} ${f(y1)}`,
    L(x0 + r, y1),
    `Q${f(x0)} ${f(y1)} ${f(x0)} ${f(y1 - r)}`,
    L(x0, y0 + r),
    `Q${f(x0)} ${f(y0)} ${f(x0 + r)} ${f(y0)}`,
    'Z',
  ].join(' ');
}

const blank = (): Glyph => ({ fills: [], rings: [], lines: '', heavy: '', thin: '', heads: '', dashed: '', rays: '', marks: [], upright: [] });

/** The US zigzag: 6 peaks, ±0.24 grid, between x −0.6 and 0.6, leads to the pins at ±1. */
export const ZIGZAG: readonly [number, number][] = [
  [-1, 0],
  [-0.6, 0],
  [-0.5, -0.24],
  [-0.3, 0.24],
  [-0.1, -0.24],
  [0.1, 0.24],
  [0.3, -0.24],
  [0.5, 0.24],
  [0.6, 0],
  [1, 0],
];

/** Four humps of a coil along +x from (x0, y): each 0.4 grid long, bulging to −y by 0.27 (control 0.36). */
function humpsX(x0: number, y: number): string {
  let d = '';
  for (let i = 0; i < 4; i++) {
    const a = x0 + i * 0.4;
    d += ` C${f(a)} ${f(y - 0.36)} ${f(a + 0.4)} ${f(y - 0.36)} ${f(a + 0.4)} ${f(y)}`;
  }
  return d;
}
/** Four humps of a coil along +y from (x, y0), bulging toward x + `toward`. */
function humpsY(x: number, y0: number, toward: number): string {
  let d = '';
  for (let i = 0; i < 4; i++) {
    const a = y0 + i * 0.4;
    d += ` C${f(x + toward)} ${f(a)} ${f(x + toward)} ${f(a + 0.4)} ${f(x)} ${f(a + 0.4)}`;
  }
  return d;
}

/** Eight rays of light round (cx, cy) from radius r0 to r1. */
function raysD(cx: number, cy: number, r0: number, r1: number, from = 0, to = 2 * Math.PI, n = 8): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * (i + 0.5)) / n;
    d += `${M(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0)} ${L(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1)} `;
  }
  return d.trim();
}

const DIODE_BODY = poly(
  [
    [-0.3, -0.32],
    [0.3, 0],
    [-0.3, 0.32],
  ],
  true,
);

/** The shapes of every kind (grid units, own frame). `used` = the pins a wire reaches (a block's optional leads). */
export function glyphOf(p: SheetPart, used?: ReadonlySet<string>): Glyph {
  const g = blank();
  const look = p.look ?? 'normal';
  switch (p.kind) {
    case 'resistor':
      g.lines = poly(ZIGZAG);
      break;
    case 'pot': {
      g.lines = poly(ZIGZAG);
      const t = Math.min(1, Math.max(0, p.wiper ?? 0.5));
      const xw = -0.55 + 1.1 * t;
      g.thin = poly([
        [0, 1],
        [0, 0.66],
        [xw, 0.66],
        [xw, 0.44],
      ]);
      g.heads = headD(xw, 0.66, xw, 0.3, 0.16, 0.09);
      break;
    }
    case 'capacitor':
      g.lines = `${M(-1, 0)} ${L(-0.12, 0)} ${M(0.12, 0)} ${L(1, 0)}`;
      g.heavy = `${M(-0.12, -0.42)} ${L(-0.12, 0.42)} ${M(0.12, -0.42)} ${L(0.12, 0.42)}`;
      break;
    case 'capacitor_polar':
      // the straight plate is +, the curved plate is − (its middle 0.3 grid from the straight one)
      g.lines = `${M(-1, 0)} ${L(-0.12, 0)} ${M(0.18, 0)} ${L(1, 0)}`;
      g.heavy = `${M(-0.12, -0.42)} ${L(-0.12, 0.42)} ${M(0.32, -0.42)} Q0.04 0 0.32 0.42`;
      g.marks.push({ x: -0.44, y: -0.3, sign: '+', size: 0.12 });
      break;
    case 'inductor':
      g.lines = `${M(-1, 0)} ${L(-0.8, 0)}${humpsX(-0.8, 0)} ${L(1, 0)}`;
      break;
    case 'transformer':
      g.lines = [
        `${M(-2, -1)} ${L(-0.5, -1)} ${L(-0.5, -0.8)}${humpsY(-0.5, -0.8, 0.36)} ${L(-0.5, 1)} ${L(-2, 1)}`,
        `${M(2, -1)} ${L(0.5, -1)} ${L(0.5, -0.8)}${humpsY(0.5, -0.8, -0.36)} ${L(0.5, 1)} ${L(2, 1)}`,
      ].join(' ');
      // an iron core: two lines between the windings
      g.heavy = `${M(-0.08, -0.9)} ${L(-0.08, 0.9)} ${M(0.08, -0.9)} ${L(0.08, 0.9)}`;
      break;
    case 'diode':
    case 'led':
      g.fills.push({ d: DIODE_BODY, tone: 'body' });
      g.lines = `${M(-1, 0)} ${L(-0.3, 0)} ${M(0.3, 0)} ${L(1, 0)} ${DIODE_BODY}`;
      g.heavy = `${M(0.3, -0.32)} ${L(0.3, 0.32)}`;
      if (p.kind === 'led') {
        // two arrows: light leaving the junction
        g.thin = `${M(-0.06, -0.44)} ${L(0.2, -0.72)} ${M(0.18, -0.4)} ${L(0.44, -0.68)}`;
        g.heads = `${headD(-0.06, -0.44, 0.22, -0.74, 0.14, 0.07)} ${headD(0.18, -0.4, 0.46, -0.7, 0.14, 0.07)}`;
        if (look === 'lit') {
          g.rings.unshift({ x: 0, y: 0, r: 0.44, tone: 'glow' });
          g.rays = raysD(0.62, -0.62, 0.06, 0.2, -Math.PI * 0.95, Math.PI * 0.45, 4);
        }
      }
      break;
    case 'npn':
      g.rings.push({ x: -0.15, y: 0, r: 0.62, tone: 'body' });
      g.lines = `${M(-1, 0)} ${L(-0.42, 0)} ${M(-0.42, -0.16)} ${L(0, -0.46)} ${L(0, -1)} ${M(-0.42, 0.16)} ${L(0, 0.46)} ${L(0, 1)}`;
      g.heavy = `${M(-0.42, -0.36)} ${L(-0.42, 0.36)}`;
      // the emitter's arrow points OUT of the base (an NPN)
      g.heads = headD(-0.42, 0.16, -0.06, 0.417, 0.17, 0.085);
      break;
    case 'mosfet_n':
      g.rings.push({ x: -0.16, y: 0, r: 0.6, tone: 'body' });
      g.lines = `${M(-1, 0)} ${L(-0.48, 0)} ${M(-0.32, -0.32)} ${L(0, -0.32)} ${L(0, -1)} ${M(-0.32, 0.32)} ${L(0, 0.32)} ${L(0, 1)} ${M(0, 0.32)} ${L(0, 0)} ${L(-0.2, 0)}`;
      // the gate plate, then the broken channel of an enhancement device
      g.heavy = `${M(-0.48, -0.36)} ${L(-0.48, 0.36)} ${M(-0.32, -0.42)} ${L(-0.32, -0.2)} ${M(-0.32, -0.1)} ${L(-0.32, 0.1)} ${M(-0.32, 0.2)} ${L(-0.32, 0.42)}`;
      // N-channel: the body arrow points IN, toward the channel
      g.heads = headD(-0.02, 0, -0.3, 0, 0.16, 0.08);
      break;
    case 'opamp': {
      const tri = poly(
        [
          [-1.4, -1.5],
          [1.4, 0],
          [-1.4, 1.5],
        ],
        true,
      );
      g.fills.push({ d: tri, tone: 'body' });
      g.lines = `${tri} ${M(-2, -1)} ${L(-1.4, -1)} ${M(-2, 1)} ${L(-1.4, 1)} ${M(1.4, 0)} ${L(2, 0)} ${M(0, -0.75)} ${L(0, -1)} ${M(0, 0.75)} ${L(0, 1)}`;
      const lp = localPins(p);
      g.marks.push({ x: -1.06, y: lp.plus!.y, sign: '+', size: 0.17 }, { x: -1.06, y: lp.minus!.y, sign: '−', size: 0.17 });
      break;
    }
    case 'source_dc':
      g.rings.push({ x: 0, y: 0, r: 0.5, tone: 'body' });
      g.lines = `${M(0, -1)} ${L(0, -0.5)} ${M(0, 0.5)} ${L(0, 1)}`;
      g.marks.push({ x: 0, y: -0.24, sign: '+', size: 0.13 }, { x: 0, y: 0.25, sign: '−', size: 0.13 });
      break;
    case 'source_ac':
      g.rings.push({ x: 0, y: 0, r: 0.5, tone: 'body' });
      g.lines = `${M(0, -1)} ${L(0, -0.5)} ${M(0, 0.5)} ${L(0, 1)}`;
      g.upright.push({ x: 0, y: 0, d: 'M-0.3 0 C-0.2 -0.36 -0.1 -0.36 0 0 C0.1 0.36 0.2 0.36 0.3 0' });
      break;
    case 'supply': {
      const box = roundBox(-1.4, -1.6, 1.3, 1.6, 0.16);
      g.fills.push({ d: box, tone: 'body' });
      g.rings.push({ x: -0.35, y: 0, r: 0.46, tone: 'body' }, { x: 1.05, y: -1, r: 0.16, tone: 'red' }, { x: 1.05, y: 1, r: 0.16, tone: 'black' });
      g.lines = `${box} ${M(-0.35, -0.46)} ${L(-0.35, -1)} ${L(0.89, -1)} ${M(-0.35, 0.46)} ${L(-0.35, 1)} ${L(0.89, 1)} ${M(1.21, -1)} ${L(2, -1)} ${M(1.21, 1)} ${L(2, 1)}`;
      g.marks.push(
        { x: -0.35, y: -0.21, sign: '+', size: 0.12 },
        { x: -0.35, y: 0.23, sign: '−', size: 0.12 },
        { x: 0.62, y: -1.32, sign: '+', size: 0.11 },
        { x: 0.62, y: 1.32, sign: '−', size: 0.11 },
      );
      break;
    }
    case 'switch':
      g.rings.push({ x: -0.45, y: 0, r: 0.07, tone: 'hollow' }, { x: 0.45, y: 0, r: 0.07, tone: 'hollow' });
      g.lines = `${M(-1, 0)} ${L(-0.52, 0)} ${M(0.52, 0)} ${L(1, 0)}`;
      g.heavy = p.closed ? `${M(-0.45, 0)} ${L(0.42, -0.08)}` : `${M(-0.45, 0)} ${L(0.4, -0.4)}`;
      break;
    case 'lamp':
      if (look === 'lit') g.rings.push({ x: 0, y: 0, r: 0.42, tone: 'glow' });
      g.rings.push({ x: 0, y: 0, r: 0.42, tone: 'body' });
      g.lines = `${M(-1, 0)} ${L(-0.42, 0)} ${M(0.42, 0)} ${L(1, 0)} ${M(-0.42, 0)} ${L(-0.2, 0)} ${L(-0.2, -0.06)} ${M(0.42, 0)} ${L(0.2, 0)} ${L(0.2, -0.06)}`;
      // the filament: a loop between its two posts
      g.thin = `${M(-0.2, -0.06)} C-0.2 -0.36 0.2 -0.36 0.2 -0.06`;
      if (look === 'lit') g.rays = raysD(0, 0, 0.52, 0.72);
      break;
    case 'reference':
      // the circuit's reference point: a stem and an open triangle (labeled REF, never an earth mark)
      g.lines = `${M(0, -1)} ${L(0, -0.3)} ${poly(
        [
          [-0.4, -0.3],
          [0.4, -0.3],
          [0, 0.22],
        ],
        true,
      )}`;
      break;
    case 'test_point': {
      const flag = poly(
        [
          [0, -0.95],
          [0.46, -0.8],
          [0, -0.65],
        ],
        true,
      );
      g.rings.push({ x: 0, y: 0, r: 0.11, tone: 'ink' });
      g.fills.push({ d: flag, tone: 'flag' });
      g.lines = `${M(0, -0.11)} ${L(0, -0.95)} ${flag}`;
      break;
    }
    case 'meter':
      g.rings.push({ x: 0, y: 0, r: 0.62, tone: 'body' });
      g.lines = `${M(0, -1)} ${L(0, -0.62)} ${M(0, 0.62)} ${L(0, 1)}`;
      g.marks.push({ x: 0.36, y: -0.84, sign: '+', size: 0.11 });
      break;
    case 'block': {
      const box = roundBox(-1.6, -0.8, 1.6, 0.8, 0.12);
      g.fills.push({ d: box, tone: 'body' });
      g.lines = `${box} ${M(-2, 0)} ${L(-1.6, 0)} ${M(1.6, 0)} ${L(2, 0)}`;
      if (used?.has('top')) g.lines += ` ${M(0, -1)} ${L(0, -0.8)}`;
      if (used?.has('bottom')) g.lines += ` ${M(0, 0.8)} ${L(0, 1)}`;
      break;
    }
    case 'regulator': {
      const box = roundBox(-1.6, -0.8, 1.6, 0.8, 0.08);
      g.fills.push({ d: box, tone: 'body' });
      g.lines = `${box} ${M(-2, 0)} ${L(-1.6, 0)} ${M(1.6, 0)} ${L(2, 0)} ${M(0, 0.8)} ${L(0, 1)}`;
      break;
    }
    case 'open':
      // a visible break: two wire ends, each finished with a small open ring
      g.rings.push({ x: -0.3, y: 0, r: 0.07, tone: 'hollow' }, { x: 0.3, y: 0, r: 0.07, tone: 'hollow' });
      g.lines = `${M(-1, 0)} ${L(-0.37, 0)} ${M(0.37, 0)} ${L(1, 0)}`;
      break;
    case 'link': {
      g.rings.push({ x: -0.5, y: 0, r: 0.11, tone: 'hollow' }, { x: 0.5, y: 0, r: 0.11, tone: 'hollow' });
      g.lines = `${M(-1, 0)} ${L(-0.61, 0)} ${M(0.61, 0)} ${L(1, 0)}`;
      const strap = poly([
        [-0.5, -0.11],
        [-0.5, -0.3],
        [0.5, -0.3],
        [0.5, -0.11],
      ]);
      if (p.closed === false) g.dashed = strap;
      else g.heavy = strap;
      break;
    }
    case 'terminal':
      g.rings.push({ x: 0, y: 0, r: 0.13, tone: 'hollow' });
      break;
  }
  return g;
}

/** Every coordinate a glyph draws through (path points and control points, circle extents), own frame. For the
 *  test that holds a symbol inside its boxes. */
export function glyphPoints(g: Glyph): Pt[] {
  const out: Pt[] = [];
  const fromD = (d: string, dx = 0, dy = 0) => {
    const nums = (d.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
    for (let i = 0; i + 1 < nums.length; i += 2) out.push({ x: nums[i]! + dx, y: nums[i + 1]! + dy });
  };
  for (const fl of g.fills) fromD(fl.d);
  for (const d of [g.lines, g.heavy, g.thin, g.heads, g.dashed, g.rays]) fromD(d);
  for (const r of g.rings) out.push({ x: r.x - r.r, y: r.y - r.r }, { x: r.x + r.r, y: r.y + r.r });
  for (const m of g.marks) out.push({ x: m.x - m.size, y: m.y - m.size }, { x: m.x + m.size, y: m.y + m.size });
  for (const u of g.upright) fromD(u.d, u.x, u.y);
  return out;
}

/* ── the layout ──────────────────────────────────────────────────────────── */

export type Fit = { s: number; ox: number; oy: number };

export type LabelRole = 'name' | 'value' | 'inner' | 'tag_volts' | 'tag_amps' | 'tag_name' | 'tag_note' | 'probe' | 'frame' | 'arrow';

export type LabelBox = {
  id: string;
  text: string;
  role: LabelRole;
  /** What the word belongs to: a part id, `wire:<id>`, `tag:<i>`, `probe:<i>`, `frame:<i>`. */
  owner: string;
  /** The visible glyph box (screen px). */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Its center: where Lbl is placed. */
  cx: number;
  cy: number;
  /** The final font size (pt), ≥ 9. */
  fs: number;
  /** A probe word's lead (its color). */
  lead?: ProbeLead;
  /** A word drawn inside its own part: the box it must stay in. */
  within?: Rect;
};

export type PartLayout = {
  id: string;
  part: SheetPart;
  /** The part's center on screen, its turn (degrees, clockwise), and the scale (px per grid step). */
  x: number;
  y: number;
  rot: number;
  flip: boolean;
  /** Body boxes on screen. */
  rects: Rect[];
  bounds: Rect;
  /** Pins a wire reaches. */
  used: string[];
  /** The 'fault' ✕ badge or the 'over' heat mark, on screen. */
  badge?: { kind: 'fault' | 'over'; x: number; y: number };
};

export type WireLayout = { id: string; net: string; look: WireLook; pts: Pt[]; gap?: { a: Pt; b: Pt } };
export type Chevron = { x: number; y: number; a: number; k: number; wire: string };
export type ProbeLayout = { lead: ProbeLead; tip: Pt; dir: Pt; needleEnd: Pt; end: Pt; body: Rect; word: string };
export type FrameLayout = { rect: Rect; title: string };
export type Obstacle = { r: Rect; kind: 'wire' | 'part' | 'dot' | 'chevron' | 'probe' | 'badge' | 'frame'; owner: string };

export type SheetLayout = {
  w: number;
  h: number;
  ts: number;
  fit: Fit;
  /** Stroke widths for this size (px). */
  stroke: { wire: number; rim: number; body: number; heavy: number; thin: number };
  parts: PartLayout[];
  wires: WireLayout[];
  dots: Pt[];
  dotR: number;
  chevrons: Chevron[];
  probes: ProbeLayout[];
  frames: FrameLayout[];
  labels: LabelBox[];
  obstacles: Obstacle[];
  /** Words the placer could not put anywhere free (labelClashes repeats them). */
  unplaced: string[];
};

/** A word's visible box size at `fs` pt. */
export function textBox(text: string, fs: number): { w: number; h: number } {
  const n = [...text].length;
  return { w: n * fs * GLYPH_MEASURE.w + n * GLYPH_MEASURE.track + 1, h: fs * GLYPH_MEASURE.h };
}

const rr = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h });
const inflate = (r: Rect, d: number): Rect => ({ x: r.x - d, y: r.y - d, w: r.w + 2 * d, h: r.h + 2 * d });
export const overlaps = (a: Rect, b: Rect, clear = 0): boolean => a.x < b.x + b.w + clear && b.x < a.x + a.w + clear && a.y < b.y + b.h + clear && b.y < a.y + a.h + clear;
const contains = (outer: Rect, r: Rect, eps = 0.5): boolean => r.x >= outer.x - eps && r.y >= outer.y - eps && r.x + r.w <= outer.x + outer.w + eps && r.y + r.h <= outer.y + outer.h + eps;
const unionR = (rs: readonly Rect[]): Rect => {
  const x0 = Math.min(...rs.map((r) => r.x));
  const y0 = Math.min(...rs.map((r) => r.y));
  const x1 = Math.max(...rs.map((r) => r.x + r.w));
  const y1 = Math.max(...rs.map((r) => r.y + r.h));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
};

/** The sheet's grid fitted to the panel: one uniform scale, centered. */
export function fitSheet(sheet: Sheet, w: number, h: number, ts: number): Fit {
  const pad = PAD * ts;
  const s = Math.max(1, Math.min((w - 2 * pad) / sheet.cols, (h - 2 * pad) / sheet.rows, PITCH_MAX * ts));
  return { s, ox: (w - sheet.cols * s) / 2, oy: (h - sheet.rows * s) / 2 };
}

type Side4 = Side;
type Align = 'mid' | 'start' | 'end';

/** Boxes for stacked lines beside box B on one side. */
function beside(B: Rect, sizes: readonly { w: number; h: number }[], side: Side4, align: Align, gap: number, lg: number): Rect[] {
  const H = sizes.reduce((a, s) => a + s.h, 0) + lg * (sizes.length - 1);
  const out: Rect[] = [];
  let top: number;
  if (side === 'above') top = B.y - gap - H;
  else if (side === 'below') top = B.y + B.h + gap;
  else top = align === 'mid' ? B.y + B.h / 2 - H / 2 : align === 'start' ? B.y : B.y + B.h - H;
  for (const s of sizes) {
    let x: number;
    if (side === 'right') x = B.x + B.w + gap;
    else if (side === 'left') x = B.x - gap - s.w;
    else x = align === 'mid' ? B.x + B.w / 2 - s.w / 2 : align === 'start' ? B.x : B.x + B.w - s.w;
    out.push(rr(x, top, s.w, s.h));
    top += s.h + lg;
  }
  return out;
}

const SIDES_H: [Side4, Align][] = [
  ['above', 'mid'],
  ['below', 'mid'],
  ['above', 'start'],
  ['above', 'end'],
  ['below', 'start'],
  ['below', 'end'],
  ['right', 'mid'],
  ['left', 'mid'],
  ['right', 'start'],
  ['right', 'end'],
  ['left', 'start'],
  ['left', 'end'],
];
const SIDES_V: [Side4, Align][] = [
  ['right', 'mid'],
  ['left', 'mid'],
  ['right', 'start'],
  ['right', 'end'],
  ['left', 'start'],
  ['left', 'end'],
  ['above', 'mid'],
  ['below', 'mid'],
  ['above', 'start'],
  ['above', 'end'],
  ['below', 'start'],
  ['below', 'end'],
];

/** A box-shaped part with wires on its terminal side (the bench supply): its words stack above or below it. */
const SIDES_BOX: [Side4, Align][] = [
  ['above', 'mid'],
  ['below', 'mid'],
  ['above', 'start'],
  ['above', 'end'],
  ['below', 'start'],
  ['below', 'end'],
  ['left', 'mid'],
  ['right', 'mid'],
];

/** A candidate placement: one box per line; `own` = a part whose boxes it may lie on, inside `within`. */
type Cand = { rects: Rect[]; own?: string; within?: Rect };

/** Lay the sheet out in a w × h panel at text scale ts. */
export function layoutSheet(sheet: Sheet, w: number, h: number, ts: number): SheetLayout {
  const fit = fitSheet(sheet, w, h, ts);
  const { s } = fit;
  const S = (p: Pt): Pt => ({ x: fit.ox + p.x * s, y: fit.oy + p.y * s });
  const SR = (g: GRect): Rect => rr(fit.ox + g.x0 * s, fit.oy + g.y0 * s, (g.x1 - g.x0) * s, (g.y1 - g.y0) * s);
  const stroke = { wire: STROKE.wire * ts, rim: STROKE.rim * ts, body: STROKE.body * ts, heavy: STROKE.heavy * ts, thin: STROKE.thin * ts };
  const wireHalf = stroke.wire / 2 + stroke.rim;
  const gap = GAP * ts;
  const lg = LINE_GAP * ts;
  const obstacles: Obstacle[] = [];
  const nets = netsOf(sheet);

  // parts
  const parts: PartLayout[] = sheet.parts.map((p) => {
    const rects = partRects(p).map(SR);
    const bounds = unionR(rects);
    const c = S(p.at);
    const used = Object.entries(nets[p.id] ?? {})
      .filter(([, n]) => n != null)
      .map(([k]) => k);
    const pl: PartLayout = { id: p.id, part: p, x: c.x, y: c.y, rot: p.rot ?? 0, flip: !!p.flip, rects, bounds, used };
    for (const r of rects) obstacles.push({ r: inflate(r, stroke.body / 2), kind: 'part', owner: p.id });
    if (p.look === 'fault' || p.look === 'over') {
      const sz = p.look === 'fault' ? BADGE.r * 2 * ts : BADGE.heatH * ts;
      const sw = p.look === 'fault' ? BADGE.r * 2 * ts : BADGE.heatW * ts;
      const bx = axisOf(p) === 'h' ? bounds.x + bounds.w / 2 : bounds.x + bounds.w + sw / 2 + 1;
      const by = axisOf(p) === 'h' ? bounds.y - sz / 2 - 1 : bounds.y + bounds.h / 2;
      pl.badge = { kind: p.look, x: bx, y: by };
      obstacles.push({ r: rr(bx - sw / 2, by - sz / 2, sw, sz), kind: 'badge', owner: p.id });
    }
    return pl;
  });

  // wires
  const wires: WireLayout[] = sheet.wires.map((wr) => {
    const look = wr.look ?? 'normal';
    const pts = wr.pts.map(S);
    const wl: WireLayout = { id: wr.id, net: wr.net, look, pts };
    if (look === 'broken') {
      const g = brokenGap(wr);
      if (g) wl.gap = { a: S(g.a), b: S(g.b) };
    }
    for (const sg of segsOf(pts)) {
      const x0 = Math.min(sg.a.x, sg.b.x);
      const y0 = Math.min(sg.a.y, sg.b.y);
      obstacles.push({ r: inflate(rr(x0, y0, Math.abs(sg.b.x - sg.a.x), Math.abs(sg.b.y - sg.a.y)), wireHalf), kind: 'wire', owner: `wire:${wr.id}` });
    }
    return wl;
  });

  // junction dots
  const dotR = DOT_R * ts;
  const dotsG = junctions(sheet);
  const dots = dotsG.map(S);
  for (const d of dots) obstacles.push({ r: rr(d.x - dotR, d.y - dotR, 2 * dotR, 2 * dotR), kind: 'dot', owner: 'dot' });

  // frames (their edges are obstacles for every word but their own title)
  const frames: FrameLayout[] = (sheet.frames ?? []).map((fr, i) => {
    const r = SR({ x0: fr.x, y0: fr.y, x1: fr.x + fr.w, y1: fr.y + fr.h });
    const e = 1;
    for (const edge of [rr(r.x, r.y, r.w, 0), rr(r.x, r.y + r.h, r.w, 0), rr(r.x, r.y, 0, r.h), rr(r.x + r.w, r.y, 0, r.h)]) obstacles.push({ r: inflate(edge, e), kind: 'frame', owner: `frame:${i}` });
    return { rect: r, title: fr.title };
  });

  // current chevrons: static, evenly along the wire, clear of corners, ends and dots
  const chevrons: Chevron[] = [];
  const chevK = CHEV.k * ts;
  const chevHalf = 3.6 * chevK;
  for (const a of sheet.arrows ?? []) {
    const wl = wires.find((x) => x.id === a.wire);
    if (!wl || wl.look === 'missing') continue;
    const pts = a.dir === -1 ? [...wl.pts].reverse() : wl.pts;
    const { cum, length } = measurePath(pts);
    const n = Math.max(1, Math.min(CHEV.max, a.count ?? Math.round(length / s / CHEV.every)));
    const clear = CHEV.clear * ts;
    const banned: number[] = [...cum];
    for (const d of dots) {
      for (let i = 1; i < pts.length; i++) {
        const sg = { a: pts[i - 1]!, b: pts[i]! };
        if (onSeg(d, sg)) banned.push(cum[i - 1]! + Math.hypot(d.x - sg.a.x, d.y - sg.a.y));
      }
    }
    if (wl.gap) {
      const mid = { x: (wl.gap.a.x + wl.gap.b.x) / 2, y: (wl.gap.a.y + wl.gap.b.y) / 2 };
      for (let i = 1; i < pts.length; i++) if (onSeg(mid, { a: pts[i - 1]!, b: pts[i]! })) banned.push(cum[i - 1]! + Math.hypot(mid.x - pts[i - 1]!.x, mid.y - pts[i - 1]!.y));
    }
    const ok = (d: number) => d >= clear && d <= length - clear && banned.every((b) => Math.abs(b - d) >= clear);
    for (let k = 0; k < n; k++) {
      const d0 = ((k + 0.5) / n) * length;
      let d = d0;
      for (let step = 0; step <= length; step += 1) {
        if (ok(d0 + step)) {
          d = d0 + step;
          break;
        }
        if (ok(d0 - step)) {
          d = d0 - step;
          break;
        }
      }
      let i = 1;
      while (i < pts.length - 1 && cum[i]! < d) i++;
      const p0 = pts[i - 1]!;
      const p1 = pts[i]!;
      const seg = cum[i]! - cum[i - 1]! || 1;
      const t = Math.min(1, Math.max(0, (d - cum[i - 1]!) / seg));
      const c = { x: p0.x + (p1.x - p0.x) * t, y: p0.y + (p1.y - p0.y) * t, a: Math.atan2(p1.y - p0.y, p1.x - p0.x), k: chevK, wire: a.wire };
      chevrons.push(c);
      obstacles.push({ r: rr(c.x - chevHalf, c.y - chevHalf, 2 * chevHalf, 2 * chevHalf), kind: 'chevron', owner: `wire:${a.wire}` });
    }
  }

  const labels: LabelBox[] = [];
  const unplaced: string[] = [];
  const panel = rr(0, 0, w, h);

  const isFree = (c: Cand, owner: string): boolean => {
    for (const r of c.rects) {
      if (!contains(panel, r, 0)) return false;
      if (c.within && !contains(c.within, r)) return false;
      for (const o of obstacles) {
        if (o.kind === 'part' && c.own && o.owner === c.own) continue;
        if (o.kind === 'frame' && o.owner === owner) continue;
        if (overlaps(r, o.r)) return false;
      }
      for (const l of labels) if (overlaps(r, rr(l.x, l.y, l.w, l.h), CLEAR)) return false;
    }
    return true;
  };

  /** The clear distance (px) from these boxes to the nearest obstacle or word that is not their own. */
  const roomAround = (rs: readonly Rect[], owner: string): number => {
    let best = Infinity;
    const gapTo = (a: Rect, b: Rect) => Math.hypot(Math.max(0, b.x - (a.x + a.w), a.x - (b.x + b.w)), Math.max(0, b.y - (a.y + a.h), a.y - (b.y + b.h)));
    for (const r of rs) {
      for (const o of obstacles) if (o.owner !== owner) best = Math.min(best, gapTo(r, o.r));
      for (const l of labels) best = Math.min(best, gapTo(r, rr(l.x, l.y, l.w, l.h)));
      best = Math.min(best, r.x, r.y, w - (r.x + r.w), h - (r.y + r.h));
    }
    return best;
  };

  const sizesFor = (ask: number): number[] => {
    const a = Math.max(MIN_PT, Math.max(MIN_PT, ask) * ts);
    const floor = Math.max(MIN_PT, MIN_PT * ts);
    return a > floor ? [a, floor] : [a];
  };

  type Want = { owner: string; lines: { id: string; text: string; role: LabelRole; lead?: ProbeLead }[]; ask: number; cands: (sizes: { w: number; h: number }[]) => Cand[] };
  const commit = (want: Want, c: Cand, fs: number) => {
    want.lines.forEach((ln, i) => {
      const r = c.rects[i]!;
      const lb: LabelBox = { id: ln.id, text: ln.text, role: ln.role, owner: want.owner, x: r.x, y: r.y, w: r.w, h: r.h, cx: r.x + r.w / 2, cy: r.y + r.h / 2, fs };
      if (ln.lead) lb.lead = ln.lead;
      if (c.within) lb.within = c.within;
      labels.push(lb);
    });
  };
  const place = (want: Want): boolean => {
    if (!want.lines.length) return true;
    for (const fs of sizesFor(want.ask)) {
      const sizes = want.lines.map((l) => textBox(l.text, fs));
      for (const c of want.cands(sizes)) {
        if (isFree(c, want.owner)) {
          commit(want, c, fs);
          return true;
        }
      }
    }
    const fs = sizesFor(want.ask).slice(-1)[0]!;
    const first = want.cands(want.lines.map((l) => textBox(l.text, fs)))[0];
    if (first) commit(want, first, fs);
    unplaced.push(`no free place for "${want.lines.map((l) => l.text).join(' / ')}" (${want.owner})`);
    return false;
  };

  // 1. words inside parts (fixed spots)
  for (const pl of parts) {
    const p = pl.part;
    const inner = (text: string, at: Pt, within: GRect, ask: number, id: string) => {
      const c = S(toSheet(p, at));
      const win = SR(rectToSheet(p, within));
      place({
        owner: p.id,
        ask,
        lines: [{ id, text, role: 'inner' }],
        cands: ([sz]) => [{ rects: [rr(c.x - sz!.w / 2, c.y - sz!.h / 2, sz!.w, sz!.h)], own: p.id, within: win }],
      });
    };
    if (p.kind === 'meter' && p.letter) inner(p.letter, INNER.meter.at, INNER.meter.within, ASK.meter, `${p.id}:letter`);
    if (p.kind === 'regulator') INNER.regulator.words.forEach((wd) => inner(wd.text, wd.at, INNER.regulator.within, ASK.reg, `${p.id}:${wd.text}`));
    if (p.kind === 'block' && p.text) {
      const c = S(toSheet(p, INNER.block.at));
      const win = SR(rectToSheet(p, INNER.block.within));
      const words = p.text.split(' ');
      const split = (): string[] => {
        if (words.length < 2) return [p.text!];
        let best = 1;
        let bestD = Infinity;
        for (let k = 1; k < words.length; k++) {
          const d = Math.abs(words.slice(0, k).join(' ').length - words.slice(k).join(' ').length);
          if (d < bestD) {
            bestD = d;
            best = k;
          }
        }
        return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
      };
      const one = [p.text];
      const two = split();
      for (const lines of two.length > 1 ? [one, two] : [one]) {
        const want: Want = {
          owner: p.id,
          ask: ASK.inner,
          lines: lines.map((t, i) => ({ id: `${p.id}:text${i}`, text: t, role: 'inner' as const })),
          cands: (sizes) => {
            const H = sizes.reduce((a, z) => a + z.h, 0) + lg * (sizes.length - 1);
            let top = c.y - H / 2;
            const rects = sizes.map((z) => {
              const r = rr(c.x - z.w / 2, top, z.w, z.h);
              top += z.h + lg;
              return r;
            });
            return [{ rects, own: p.id, within: win }];
          },
        };
        const fits = sizesFor(ASK.inner).some((fs) => isFree(want.cands(lines.map((t) => textBox(t, fs)))[0]!, p.id));
        if (fits || lines === two || two.length === 1) {
          place(want);
          break;
        }
      }
    }
  }

  // 2. probes: the lead's body points away from the tip into free room, its word at the far end
  const probes: ProbeLayout[] = [];
  const DIRS: Pt[] = [
    { x: 1, y: -1 },
    { x: -1, y: -1 },
    { x: 1, y: 1 },
    { x: -1, y: 1 },
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
  ];
  (sheet.probes ?? []).forEach((pr, i) => {
    const tip = S(pr.at);
    const word = pr.label ?? PROBE_WORD[pr.lead];
    const owner = `probe:${i}`;
    const bodyOf = (d: Pt) => {
      const n = Math.hypot(d.x, d.y);
      const u = { x: d.x / n, y: d.y / n };
      const a = { x: tip.x + u.x * PROBE.needle * ts, y: tip.y + u.y * PROBE.needle * ts };
      const b = { x: a.x + u.x * PROBE.body * ts, y: a.y + u.y * PROBE.body * ts };
      const half = (PROBE.width * ts) / 2;
      const body = rr(Math.min(a.x, b.x) - half, Math.min(a.y, b.y) - half, Math.abs(b.x - a.x) + 2 * half, Math.abs(b.y - a.y) + 2 * half);
      return { u, a, b, body };
    };
    const wordAt = (d: Pt, b: Pt, sz: { w: number; h: number }): Rect => {
      const g = 2 * ts;
      const x = d.x > 0 ? b.x + g : d.x < 0 ? b.x - g - sz.w : b.x - sz.w / 2;
      const y = d.y > 0 ? b.y + g : d.y < 0 ? b.y - g - sz.h : b.y - sz.h / 2;
      return rr(x, y, sz.w, sz.h);
    };
    let chosen: Pt | null = null;
    const commitDir = (d: Pt, fs: number) => {
      const { body, b } = bodyOf(d);
      const wr = wordAt(d, b, textBox(word, fs));
      chosen = d;
      obstacles.push({ r: body, kind: 'probe', owner });
      labels.push({ id: `${owner}:word`, text: word, role: 'probe', owner, x: wr.x, y: wr.y, w: wr.w, h: wr.h, cx: wr.x + wr.w / 2, cy: wr.y + wr.h / 2, fs, lead: pr.lead });
    };
    // Of the free directions, the one with the most room round it (up to PROBE_ROOM): a lead points into
    // empty space, so the words placed after it still find theirs. Ties keep the DIRS order.
    const sizes = sizesFor(ASK.probe);
    let done = false;
    for (const fs of sizes) {
      let best: Pt | null = null;
      let bestRoom = -1;
      for (const d of DIRS) {
        const { body, b } = bodyOf(d);
        const c: Cand = { rects: [body, wordAt(d, b, textBox(word, fs))] };
        if (!isFree(c, owner)) continue;
        const room = Math.min(PROBE_ROOM * ts, roomAround(c.rects, owner));
        if (room > bestRoom + 0.5) {
          best = d;
          bestRoom = room;
        }
      }
      if (best) {
        commitDir(best, fs);
        done = true;
        break;
      }
    }
    if (!done) {
      commitDir(DIRS[0]!, sizes[sizes.length - 1]!);
      unplaced.push(`no free room for the ${pr.lead} probe at (${pr.at.x}, ${pr.at.y})`);
    }
    const d = chosen ?? DIRS[0]!;
    const { u, a, b, body } = bodyOf(d);
    probes.push({ lead: pr.lead, tip, dir: u, needleEnd: a, end: b, body, word });
  });

  // 3. tags at points
  const wireDirAt = (pt: Pt): 'h' | 'v' | null => {
    for (const wr of sheet.wires) for (const sg of segsOf(wr.pts)) if (onSeg(pt, sg)) return Math.abs(sg.a.y - sg.b.y) < 1e-9 ? 'h' : 'v';
    return null;
  };
  const tagRole: Record<TagKind, LabelRole> = { volts: 'tag_volts', amps: 'tag_amps', name: 'tag_name', note: 'tag_note' };
  (sheet.tags ?? []).forEach((tg, i) => {
    const P = S(tg.at);
    const B = rr(P.x - wireHalf, P.y - wireHalf, 2 * wireHalf, 2 * wireHalf);
    const dir = wireDirAt(tg.at);
    const order: Side4[] = dir === 'h' ? ['above', 'below', 'right', 'left'] : dir === 'v' ? ['right', 'left', 'above', 'below'] : ['above', 'right', 'below', 'left'];
    const sides = tg.side ? [tg.side, ...order.filter((x) => x !== tg.side)] : order;
    place({
      owner: `tag:${i}`,
      ask: ASK.tag,
      lines: [{ id: `tag:${i}`, text: tg.text, role: tagRole[tg.kind] }],
      cands: (sz) => sides.flatMap((sd) => (['mid', 'start', 'end'] as Align[]).map((al) => ({ rects: beside(B, sz, sd, al, gap, lg) }))),
    });
  });

  // 4. arrow labels, beside the middle chevron
  (sheet.arrows ?? []).forEach((a, i) => {
    if (!a.label) return;
    const mine = chevrons.filter((c) => c.wire === a.wire);
    const c = mine[Math.floor((mine.length - 1) / 2)];
    if (!c) return;
    const B = rr(c.x - chevHalf, c.y - chevHalf, 2 * chevHalf, 2 * chevHalf);
    const horiz = Math.abs(Math.sin(c.a)) < 0.5;
    const sides: Side4[] = horiz ? ['above', 'below'] : ['right', 'left'];
    place({
      owner: `arrow:${i}`,
      ask: ASK.arrow,
      lines: [{ id: `arrow:${i}`, text: a.label, role: 'arrow' }],
      cands: (sz) => sides.flatMap((sd) => (['mid', 'start', 'end'] as Align[]).map((al) => ({ rects: beside(B, sz, sd, al, gap, lg) }))),
    });
  });

  // 5. part names and values
  for (const pl of parts) {
    const p = pl.part;
    if (p.kind === 'reference') {
      place({ owner: p.id, ask: ASK.name, lines: [{ id: `${p.id}:name`, text: 'REF', role: 'name' }], cands: (sz) => SIDES_V.map(([sd, al]) => ({ rects: beside(inflate(pl.bounds, stroke.body / 2), sz, sd, al, gap, lg) })) });
      continue;
    }
    const lines: Want['lines'] = [];
    if (p.name) lines.push({ id: `${p.id}:name`, text: p.name, role: 'name' });
    if (p.value) lines.push({ id: `${p.id}:value`, text: p.value, role: 'value' });
    if (!lines.length) continue;
    const B = inflate(p.kind === 'test_point' ? pl.rects[0]! : pl.bounds, stroke.body / 2);
    const order = p.kind === 'supply' ? SIDES_BOX : axisOf(p) === 'h' ? SIDES_H : SIDES_V;
    place({
      owner: p.id,
      ask: ASK.name,
      lines,
      cands: (sz) => {
        const out: Cand[] = [];
        if (p.kind === 'opamp') {
          const c = S(toSheet(p, INNER.opamp.at));
          const H = sz.reduce((a, z) => a + z.h, 0) + lg * (sz.length - 1);
          let top = c.y - H / 2;
          const rects = sz.map((z) => {
            const r = rr(c.x - z.w / 2, top, z.w, z.h);
            top += z.h + lg;
            return r;
          });
          out.push({ rects, own: p.id, within: SR(rectToSheet(p, INNER.opamp.within)) });
        }
        if (sz.length === 2 && axisOf(p) === 'h') {
          for (const al of ['mid', 'start', 'end'] as Align[]) out.push({ rects: [...beside(B, [sz[0]!], 'above', al, gap, lg), ...beside(B, [sz[1]!], 'below', al, gap, lg)] });
        }
        for (const [sd, al] of order) out.push({ rects: beside(B, sz, sd, al, gap, lg) });
        if (sz.length === 2 && axisOf(p) === 'v' && p.kind !== 'supply') {
          out.push({ rects: [...beside(B, [sz[0]!], 'above', 'mid', gap, lg), ...beside(B, [sz[1]!], 'below', 'mid', gap, lg)] });
        }
        return out;
      },
    });
  }

  // 6. frame titles, set into the frame's top (or bottom) edge
  frames.forEach((fr, i) => {
    const r = fr.rect;
    const inset = 6 * ts;
    place({
      owner: `frame:${i}`,
      ask: ASK.frame,
      lines: [{ id: `frame:${i}`, text: fr.title, role: 'frame' }],
      cands: ([sz]) => [
        { rects: [rr(r.x + inset, r.y - sz!.h / 2, sz!.w, sz!.h)] },
        { rects: [rr(r.x + r.w - inset - sz!.w, r.y - sz!.h / 2, sz!.w, sz!.h)] },
        { rects: [rr(r.x + r.w / 2 - sz!.w / 2, r.y - sz!.h / 2, sz!.w, sz!.h)] },
        { rects: [rr(r.x + inset, r.y + r.h - sz!.h / 2, sz!.w, sz!.h)] },
        { rects: [rr(r.x + r.w - inset - sz!.w, r.y + r.h - sz!.h / 2, sz!.w, sz!.h)] },
      ],
    });
  });

  return { w, h, ts, fit, stroke, parts, wires, dots, dotR, chevrons, probes, frames, labels, obstacles, unplaced };
}

/**
 * Every legibility fault of a finished layout (empty = every word ≥ 9 pt, inside the panel, and clear of every
 * other word, wire, symbol, dot, chevron, probe, badge and frame edge but its own).
 */
export function labelClashes(L: SheetLayout): string[] {
  const out: string[] = [...L.unplaced];
  const panel = rr(0, 0, L.w, L.h);
  L.labels.forEach((l, i) => {
    const r = rr(l.x, l.y, l.w, l.h);
    const tag = `"${l.text}" (${l.owner})`;
    if (!(l.fs >= MIN_PT)) out.push(`${tag} is ${l.fs} pt, under ${MIN_PT}`);
    if (!contains(panel, r, 0)) out.push(`${tag} runs outside the panel`);
    if (l.within && !contains(l.within, r)) out.push(`${tag} does not fit inside its part`);
    for (const o of L.obstacles) {
      if (o.owner === l.owner && (o.kind === 'frame' || (o.kind === 'part' && l.within) || o.kind === 'probe')) continue;
      if (overlaps(r, o.r)) out.push(`${tag} covers a ${o.kind} (${o.owner})`);
    }
    for (let j = i + 1; j < L.labels.length; j++) {
      const m = L.labels[j]!;
      if (overlaps(r, rr(m.x, m.y, m.w, m.h), 0)) out.push(`${tag} overlaps "${m.text}" (${m.owner})`);
    }
  });
  return [...new Set(out)];
}

/** Every pin of every part, on screen (for a bench that wants to point at one). */
export function pinsOnScreen(L: SheetLayout): Record<string, Record<string, Pt>> {
  const out: Record<string, Record<string, Pt>> = {};
  for (const pl of L.parts) {
    const pins = pinsOf(pl.part);
    const row: Record<string, Pt> = {};
    for (const [k, p] of Object.entries(pins)) row[k] = { x: L.fit.ox + p.x * L.fit.s, y: L.fit.oy + p.y * L.fit.s };
    out[pl.id] = row;
  }
  return out;
}

