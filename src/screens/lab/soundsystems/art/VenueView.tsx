/**
 * VenueView — the lab's signature plot: a stage plan the way a production
 * drawing reads it. The deck across the top with its drum riser, masking
 * legs and offstage wings (racks and stagebox in the stage-left wing, power
 * in the stage-right wing); the audience below in seating blocks with a
 * centre aisle and a cross-aisle; front of house on the center line
 * two-thirds back. Every loudspeaker is a plan glyph rotated to its aim,
 * its coverage drawn as the −6 dB sector lit from the cabinet and fading
 * with distance, subwoofers as a broad glow, the floor tinted by the
 * summed field on the app's amplitude ramp. Live boxes launch wavefronts.
 *
 * ⛔ STAGE LEFT IS THE PERFORMER'S LEFT — the plot's right. House left and
 * right are the audience's. The plot labels both.
 *
 * Pure react-native-svg + the lab's motion helpers. Tap targets carry
 * accessibility labels (the only accessibility prop react-native-svg
 * elements accept), so a screen reader — and the browser harness — can
 * place gear by name.
 */
// (figure V2, wave 7 of D78: the performers are cast members, the approved top view in SVG)
import { PersonAboveSvg } from '../../../../features/lab/figureV2Svg';
import { castFor } from '../../miking/lessons/shared/figureV2/cast';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Line, LinearGradient, Path, Pattern, Polygon, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '../../../../theme/tokens';
import { heatColor } from '../../../../features/tools/levelColor';
import { SLOTS, slotDef } from '../../../../features/soundsystems/system';
import { fieldValue, overlapValue, patternOutline, type Beam } from '../../../../features/soundsystems/coverage';
import type { Link, Placed, SignalLevel, SlotId } from '../../../../features/soundsystems/types';
import { gearSpec } from '../../../../features/soundsystems/gear';
import { PlanGlyph } from './planArt';
import { Wavefronts } from './motion';
import { placedRotation } from '../plot';

export const PLOT_W = 360;
export const PLOT_H = 330;
/** Every word on the plot. The plot draws at ~0.715 px per unit in the
 *  phone's 250 pt glass (236 px tall inside StageFit's pad), so 13 units is
 *  9.3 pt — the floor the owner set on 2026-09-25 for display text. Overlays
 *  drawn on the plot use it too. */
export const PLOT_FS = 13;

/* the room's furniture, in plot units */
/** The plan's mm scale, taken from its wedge glyph (a 600 mm wedge drawn
 *  26/64 of a 20-unit box): a performer is drawn at the same scale. */
const PERSON_PX_PER_MM = (20 * 26) / 64 / 600;
/** Owner 2026-10-16: on the venue plan the PEOPLE are drawn 2.5× their true
 *  size so they read on a phone (at true scale a performer is ~6 units
 *  across); the gear and the room stay true scale, and the plot says so
 *  (PEOPLE_NOTE). */
export const PEOPLE_ENLARGED = 2.5;
export const PEOPLE_NOTE = 'people enlarged for clarity';
const DECK = { x: 70, y: 14, w: 220, h: 94 }; // the stage deck; lip at y = 108
const LIP_Y = DECK.y + DECK.h;
const AUD = { top: 140, bottom: 314, left: 22, right: 338 };
const AISLE = { left: 172, right: 188 }; // centre aisle
/** Floor-field levels per unit of the window — one <Path> per level drawn. */
const FIELD_LEVELS = 48;
const CROSS = { top: 206, bottom: 222 }; // cross-aisle (the delays stand in it)

export type PlotBeam = Beam & {
  color: string;
  /** Feed tag printed beside the loudspeaker (L, R, SUB, FILL…; in BUILD the
   *  console output its cable carries — AUX 2, MAIN L, OUT ?). */
  feed?: string;
  /** Where the tag prints, from the box's centre (default 0, +26, middle —
   *  under the box). BUILD moves a tag that would meet a neighbour. */
  feedDx?: number;
  feedDy?: number;
  feedAnchor?: 'start' | 'middle' | 'end';
  /** Set delay, ms (delays only). */
  delayMs?: number;
  /** A feed tag with no loudspeaker behind it (an in-ear pack, SS-R2-13):
   *  no coverage, no share of the floor field. */
  tagOnly?: boolean;
  /** A live box launches wavefronts; a silent one is drawn dark. */
  live?: boolean;
  /** How far past the throw distance the sector is drawn (default 1.8 — a
   *  main reaches the back wall; a monitor stops at the performer). */
  reach?: number;
};

export type VenueViewProps = {
  placed?: readonly Placed[];
  links?: readonly Link[];
  beams?: readonly PlotBeam[];
  /** Tint the audience floor by the summed field. */
  field?: boolean;
  /** Draw the seam where the first two directional beams overlap. */
  seam?: boolean;
  /** Empty slots to offer as targets (drawn as dotted rings). */
  targets?: readonly SlotId[];
  selectedId?: string | null;
  /** Ids a trace found live (lit) vs silent (dimmed). */
  liveIds?: ReadonlySet<string>;
  /** Draw performer marks at the stage source slots (monitor pages). */
  performers?: boolean;
  onTapSlot?: (slot: SlotId) => void;
  onTapPlaced?: (id: string) => void;
  onTapLink?: (link: Link) => void;
  /** What a cable carries, read with its tap target (BUILD: "carries AUX 2"). */
  linkA11y?: (link: Link) => string | undefined;
  /** A tag plate printed beside one cable (BUILD: the output each of two
   *  cables between the same pair carries — AUX 9 and AUX 10 into the in-ear
   *  transmitter, owner 2026-10-21). Undefined = no tag on that cable. */
  cableTag?: (link: Link) => string | undefined;
  /** Extra overlay, drawn last (timing rings, callouts). */
  overlay?: React.ReactNode;
  badge?: string;
  caption?: string;
  /** One line printed over the plot's top-left: what am I looking at. */
  orientation?: string;
  a11y: string;
  /** Run the wavefront animations. */
  animate?: boolean;
};

const LEVEL_COLOR: Record<SignalLevel, string> = {
  acoustic: '#8a8b93',
  mic: colors.greenBright,
  instrument: '#9ad36a',
  line: colors.amber,
  speaker: '#ff7a5c',
  digital: '#6fa8ff',
  wireless: '#7fd4ff',
};

function xy(slot: SlotId) {
  const s = slotDef(slot);
  return { x: s.x, y: s.y };
}

/** Centre-to-centre spacing of cables that share a route or a device: 2× the
 *  2-unit stroke, so the floor shows between them (owner 2026-10-10: every
 *  cable stays its own line, like a wiring drawing). */
const CABLE_GAP = 4;
/** The wall loom's outer lane, hard on the stage-left wall, and the back
 *  run's outer lane just above front of house. */
const LOOM_WALL_X = 355;
const LOOM_BACK_Y = 266;
/** The stage runs. RISER FRONT: just downstage of the riser and its label,
 *  through the stage-left masking gap (y 58–72) into the wing; lanes step
 *  downstage. LIP: along the downstage edge behind the wedges, lanes step
 *  upstage from the lip. */
const RISER_LANE_Y = 66;
const LIP_LANE_Y = 105;
/** The RISER label (x 180, baseline 64.5): no drop is run through it. */
const RISER_LABEL = { x0: 152, x1: 208, y0: 52, y1: 67 };
/** The BARRIER word (start at x 40, baseline 174, ≈ 51 units wide at
 *  PLOT_FS): under the barrier line at the house-LEFT end. At the house-right
 *  end the stage-left wall loom's inner lanes (LOOM_WALL_X − CABLE_GAP·k, as
 *  many as there are runs to front of house) ran over it (owner list
 *  2026-10-21). The house-left wall carries only the house-left loudspeaker
 *  runs (four slots), x ≤ SR_WALL_X + 3·CABLE_GAP, so the word stays clear. */
const BARRIER_LABEL = { x: AUD.left + 18, y: 174, x0: 36, x1: 96, y0: 163, y1: 176 };
/** The plot's printed words (SL, LIP, RISER, BARRIER): a run never lies
 *  along one. */
const LABEL_BOXES = [
  { x0: 310, x1: 336, y0: 14, y1: 27 },
  { x0: 92, x1: 130, y0: 113, y1: 126 },
  RISER_LABEL,
  BARRIER_LABEL,
];
const alongLabel = (vertical: boolean, c: number, a: number, b: number) =>
  LABEL_BOXES.some((r) => (vertical ? c > r.x0 && c < r.x1 && Math.max(a, b) > r.y0 && Math.min(a, b) < r.y1 : c > r.y0 && c < r.y1 && Math.max(a, b) > r.x0 && Math.min(a, b) < r.x1));
/** The stage-RIGHT wall loom and the upstage crossover that reaches it: a
 *  rack or stagebox feed to a house-left loudspeaker crosses behind the
 *  stage and comes down the far wall, never across the deck or the seats. */
const SR_WALL_X = 5;
const CROSSOVER_Y = 6;
/** Ordinary bend radius at a square turn. */
const BEND = 5;

const f1 = (n: number) => Math.round(n * 10) / 10;

type Pt = { x: number; y: number };

export type CableRoutes = {
  /** Path per link, keyed `${from}-${to}` — a second cable between the same
   *  pair `${from}-${to}#2` (see `cableKeys`). */
  paths: Map<string, string>;
  /** Each link's key into `paths`. */
  keys: Map<Link, string>;
  /** Links drawn by their twin: the console → stagebox / snake return that
   *  rides the same network cable (or multicore jacket) as the stagebox →
   *  console link (round-2 grade SS-R2-12) — keyed as `paths`, painted once. */
  merged: Set<string>;
  /** Tape / tie marks across bundled lanes, at even intervals. */
  ties: string[];
};

type Zone = 'foh' | 'wing' | 'box' | 'stage' | 'house';
function zoneOf(slot: SlotId): Zone {
  if (slot === 'foh') return 'foh';
  if (slot === 'stageBox') return 'box';
  const { x, y } = xy(slot);
  if (y >= LIP_Y) return 'house';
  if (x >= 294) return 'wing';
  return 'stage';
}

/** An orthogonal run through `pts`, each square turn eased by a bend radius
 *  (shortened where a leg is too short to take it). */
function squarePath(pts: readonly Pt[], r = BEND): string {
  const p: Pt[] = [];
  for (const q of pts) {
    const last = p[p.length - 1];
    if (last && Math.abs(last.x - q.x) < 0.05 && Math.abs(last.y - q.y) < 0.05) continue;
    p.push(q);
  }
  if (p.length < 2) return '';
  let d = `M ${f1(p[0].x)} ${f1(p[0].y)}`;
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i - 1];
    const c = p[i];
    const b = p[i + 1];
    const lin = Math.hypot(c.x - a.x, c.y - a.y);
    const lout = Math.hypot(b.x - c.x, b.y - c.y);
    const rr = Math.min(r, lin / 2, lout / 2);
    const s = { x: c.x - ((c.x - a.x) / lin) * rr, y: c.y - ((c.y - a.y) / lin) * rr };
    const e = { x: c.x + ((b.x - c.x) / lout) * rr, y: c.y + ((b.y - c.y) / lout) * rr };
    d += ` L ${f1(s.x)} ${f1(s.y)} Q ${f1(c.x)} ${f1(c.y)} ${f1(e.x)} ${f1(e.y)}`;
  }
  const z = p[p.length - 1];
  return `${d} L ${f1(z.x)} ${f1(z.y)}`;
}

/** The bundle a cable belongs to (rule book R8): mic/line, loudspeaker and
 *  data run as separate groups, so tape only ever ties lanes of ONE group
 *  (round-8 grade R7-SS-12: speaker, line and network lanes were taped into
 *  one loom). */
export type TieGroup = 'line' | 'speaker' | 'data';
export function tieGroup(level: SignalLevel): TieGroup {
  return level === 'speaker' ? 'speaker' : level === 'digital' ? 'data' : 'line';
}
export type TieLane = { c: number; a: number; b: number; g?: TieGroup };

/** Tape across parallel lanes, every `step` units wherever two or more of
 *  the SAME group ride side by side, kept clear of each lane's ends and
 *  bends. At each mark the riding lanes are taken across in order; a tie
 *  closes at a lane of another group, so tape never wraps a speaker run in
 *  with a line or a data run, nor crosses one to reach its own kind. */
export function tieMarks(lanes: readonly TieLane[], vertical: boolean, step = 34): string[] {
  if (lanes.length < 2) return [];
  const lo = Math.min(...lanes.map((l) => l.a));
  const hi = Math.max(...lanes.map((l) => l.b));
  const out: string[] = [];
  const tie = (run: readonly TieLane[], s: number) => {
    if (run.length < 2) return;
    const c0 = Math.min(...run.map((l) => l.c)) - 2.2;
    const c1 = Math.max(...run.map((l) => l.c)) + 2.2;
    out.push(vertical ? `M ${f1(c0)} ${f1(s)} L ${f1(c1)} ${f1(s)}` : `M ${f1(s)} ${f1(c0)} L ${f1(s)} ${f1(c1)}`);
  };
  for (let s = lo + step / 2; s < hi; s += step) {
    const on = lanes.filter((l) => s > l.a + 7 && s < l.b - 7).sort((p, q) => p.c - q.c);
    if (on.length < 2) continue;
    let run: TieLane[] = [];
    for (const l of on) {
      if (run.length && (run[0].g ?? 'line') !== (l.g ?? 'line')) {
        tie(run, s);
        run = [];
      }
      run.push(l);
    }
    tie(run, s);
  }
  return out;
}

/** Every cable's own key: `${from}-${to}` for the first between a pair, then
 *  `${from}-${to}#2`, … for a second run between the same two devices (owner
 *  2026-10-21: stagebox → in-ear transmitter on Aux 9 and Aux 10) — so two
 *  cables are routed as two lanes, never drawn over each other. */
export function cableKeys(links: readonly Link[]): Map<Link, string> {
  const seen = new Map<string, number>();
  const out = new Map<Link, string>();
  for (const l of links) {
    const base = `${l.from}-${l.to}`;
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    out.set(l, n === 1 ? base : `${base}#${n}`);
  }
  return out;
}

/** Cables follow the room the way a stage tech dresses them (owner
 *  2026-10-10: every cable its own traceable line, run professionally):
 *
 *   · WALL LOOM — every run to or from FRONT OF HOUSE, and every rack or
 *     stagebox feed to a house loudspeaker, rides the stage-left wall in
 *     parallel lanes; a FOH run continues along the back of the house and
 *     drops into the console on its own point (both corners concentric), a
 *     loudspeaker feed peels off square at its own row.
 *   · FAR WALL — a feed to a house-left loudspeaker rises out of the rack,
 *     crosses upstage behind the deck and comes down the stage-right wall.
 *   · STAGE RUNS — stage devices reach the stagebox and the stage-left racks
 *     along the riser front (through the masking gap) or along the lip behind
 *     the wedges, so every feed leaves from the same side as the stagebox;
 *     each drops square onto its lane and rises square into its own jack.
 *   · Anything else is a square L between the two devices; a radio link is
 *     not a cable and stays a dashed arc.
 *
 *  No two cables share a line: lanes in a bundle are CABLE_GAP apart, each
 *  end takes its own connector (offset across the device until its leg is
 *  clear of every other leg), and bundles carry tape at even intervals. */
export function routeCables(placed: readonly Placed[], links: readonly Link[]): CableRoutes {
  const byId = new Map(placed.map((x) => [x.id, x]));
  const keys = cableKeys(links);
  const key = (l: Link) => keys.get(l) ?? `${l.from}-${l.to}`;
  const paths = new Map<string, string>();
  const ties: string[] = [];
  const merged = new Set<string>();

  /* every straight leg drawn so far, to keep the next one off it */
  type Seg = { v: boolean; c: number; a: number; b: number };
  const segs: Seg[] = [];
  const clash = (v: boolean, c: number, a: number, b: number) => {
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    return alongLabel(v, c, lo, hi) || segs.some((s) => s.v === v && Math.abs(s.c - c) < CABLE_GAP - 0.5 && Math.min(s.b, hi) - Math.max(s.a, lo) > 0.5);
  };
  const addLegs = (pts: readonly Pt[]) => {
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1];
      const q = pts[i];
      if (Math.abs(p.x - q.x) < 0.05 && Math.abs(p.y - q.y) > 0.05) segs.push({ v: true, c: p.x, a: Math.min(p.y, q.y), b: Math.max(p.y, q.y) });
      else if (Math.abs(p.y - q.y) < 0.05 && Math.abs(p.x - q.x) > 0.05) segs.push({ v: false, c: p.y, a: Math.min(p.x, q.x), b: Math.max(p.x, q.x) });
    }
  };
  /* each device's connectors in use, per axis */
  const used = new Map<string, { x: number[]; y: number[] }>();
  const OFFSETS = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5].map((k) => k * CABLE_GAP);
  const port = (dev: Placed, axis: 'x' | 'y', base: number, ok: (c: number) => boolean = () => true): number => {
    const u = used.get(dev.id) ?? { x: [], y: [] };
    used.set(dev.id, u);
    const taken = u[axis];
    const free = (c: number) => taken.every((t) => Math.abs(t - c) >= CABLE_GAP - 0.5);
    const pick = OFFSETS.map((o) => base + o).find((c) => free(c) && ok(c)) ?? OFFSETS.map((o) => base + o).find(free) ?? base;
    taken.push(pick);
    return pick;
  };

  type Run = { l: Link; a: Placed; b: Placed };
  type WallRun = { l: Link; top: Placed; foh: Placed | null; house: Placed | null };
  type StageRun = { l: Link; s: Placed; f: Placed; lip: boolean };
  const wall: WallRun[] = [];
  const farWall: WallRun[] = [];
  /** Front of house → a house-LEFT loudspeaker: along the back of the house
   *  and up the house-left wall, never across the stage front (SS-R2-13: the
   *  stage-left loom's run to main left crossed the wedges' feed tags). */
  const fohFar: WallRun[] = [];
  const stageRuns: StageRun[] = [];
  const ls: Run[] = [];
  const radio: Run[] = [];
  const side = (z: Zone) => z === 'wing' || z === 'box';
  for (const l of links) {
    const a = byId.get(l.from);
    const b = byId.get(l.to);
    if (!a || !b) continue;
    // The console's returns ride the SAME cable as the inputs (the network
    // link, or the return pairs in the multicore): drawn once.
    if (a.kind === 'console' && (b.kind === 'stagebox' || b.kind === 'snake') && links.some((m) => m.from === l.to && m.to === l.from)) {
      merged.add(key(l));
      continue;
    }
    if (l.level === 'wireless') {
      radio.push({ l, a, b });
      continue;
    }
    const za = zoneOf(a.slot);
    const zb = zoneOf(b.slot);
    if ((za === 'foh') !== (zb === 'foh')) {
      const foh = za === 'foh' ? a : b;
      const top = foh === a ? b : a;
      if (zoneOf(top.slot) === 'house' && xy(top.slot).x < 170) fohFar.push({ l, top, foh, house: top });
      else wall.push({ l, top, foh, house: null });
    } else if ((side(za) && zb === 'house') || (side(zb) && za === 'house')) {
      const top = side(za) ? a : b;
      const house = top === a ? b : a;
      (xy(house.slot).x < 170 ? farWall : wall).push({ l, top, foh: null, house });
    }
    else if (za === 'stage' && side(zb)) stageRuns.push({ l, s: a, f: b, lip: xy(a.slot).y >= 90 });
    else if (zb === 'stage' && side(za)) stageRuns.push({ l, s: b, f: a, lip: xy(b.slot).y >= 90 });
    else ls.push({ l, a, b });
  }

  /* ── the wall loom ── */
  {
    const exitOf = (w: WallRun) => (w.house ? xy(w.house.slot).y : Infinity);
    // Lanes: the longest runs (down to front of house) outermost; then by where they join.
    const lanes = [...wall].sort((p, q) => exitOf(q) - exitOf(p) || xy(p.top.slot).y - xy(q.top.slot).y);
    const nf = lanes.filter((w) => w.foh).length;
    const laneK = new Map(lanes.map((w, k) => [w, k]));
    // Rows: each joins the wall on its own row, top to bottom.
    const rows = [...wall].sort((p, q) => xy(p.top.slot).y - xy(q.top.slot).y || xy(q.top.slot).x - xy(p.top.slot).x);
    let lastRow = -Infinity;
    const rTop = 6;
    const rMin = 5;
    const vLanes: TieLane[] = [];
    const hLanes: TieLane[] = [];
    for (const w of rows) {
      const t = xy(w.top.slot);
      const k = laneK.get(w)!;
      const x = LOOM_WALL_X - CABLE_GAP * k;
      const rowY = port(w.top, 'y', Math.max(t.y, lastRow + CABLE_GAP), (c) => c >= lastRow + CABLE_GAP - 0.5 && !clash(false, c, t.x, x));
      lastRow = rowY;
      const start: Pt[] = Math.abs(rowY - t.y) <= 10 ? [{ x: t.x, y: rowY }] : [t, { x: t.x, y: rowY }];
      if (w.foh) {
        const foh = xy(w.foh.slot);
        const y = LOOM_BACK_Y - CABLE_GAP * k;
        const rk = rMin + CABLE_GAP * (nf - 1 - k);
        const endX = foh.x + 2 + CABLE_GAP * ((nf - 1) / 2 - k);
        const rd = rMin + CABLE_GAP * k;
        const s0 = start[0];
        const d =
          `M ${f1(s0.x)} ${f1(s0.y)}${start.length > 1 ? ` L ${f1(start[1].x)} ${f1(start[1].y)}` : ''}` +
          ` L ${f1(x - rTop)} ${f1(rowY)} Q ${f1(x)} ${f1(rowY)} ${f1(x)} ${f1(rowY + rTop)}` +
          ` L ${f1(x)} ${f1(y - rk)} A ${f1(rk)} ${f1(rk)} 0 0 1 ${f1(x - rk)} ${f1(y)}` +
          ` L ${f1(endX + rd)} ${f1(y)} A ${f1(rd)} ${f1(rd)} 0 0 0 ${f1(endX)} ${f1(y + rd)} L ${f1(endX)} ${f1(foh.y)}`;
        paths.set(key(w.l), d);
        addLegs([...start, { x, y: rowY }, { x, y }, { x: endX, y }, { x: endX, y: foh.y }]);
        vLanes.push({ c: x, a: rowY + rTop, b: y - rk, g: tieGroup(w.l.level) });
        hLanes.push({ c: y, a: endX + rd, b: x - rk, g: tieGroup(w.l.level) });
      } else {
        const h = w.house!;
        const hp = xy(h.slot);
        const exitY = port(h, 'y', hp.y, (c) => !clash(false, c, hp.x, x) && !clash(true, x, rowY, c));
        const pts: Pt[] = [...start, { x, y: rowY }, { x, y: exitY }, { x: hp.x, y: exitY }];
        paths.set(key(w.l), squarePath(pts, rTop));
        addLegs(pts);
        vLanes.push({ c: x, a: rowY + rTop, b: exitY - rTop, g: tieGroup(w.l.level) });
      }
    }
    ties.push(...tieMarks(vLanes, true), ...tieMarks(hLanes, false));
  }

  /* ── the far wall: up from the rack, across upstage, down stage right ── */
  {
    // Outer lane (top of the crossover, hard on the wall) to the longest run.
    const lanes = [...farWall].sort((p, q) => xy(q.house!.slot).y - xy(p.house!.slot).y || xy(q.top.slot).x - xy(p.top.slot).x);
    const rT = 6;
    const vLanes: TieLane[] = [];
    const hLanes: TieLane[] = [];
    lanes.forEach((w, k) => {
      const t = xy(w.top.slot);
      const h = w.house!;
      const hp = xy(h.slot);
      const cy = CROSSOVER_Y + CABLE_GAP * k;
      const wx = SR_WALL_X + CABLE_GAP * k;
      const ux = port(w.top, 'x', t.x, (c) => !clash(true, c, t.y, cy));
      const exitY = port(h, 'y', hp.y, (c) => !clash(false, c, wx, hp.x) && !clash(true, wx, cy, c));
      const pts: Pt[] = [{ x: ux, y: t.y }, { x: ux, y: cy }, { x: wx, y: cy }, { x: wx, y: exitY }, { x: hp.x, y: exitY }];
      paths.set(key(w.l), squarePath(pts, rT));
      addLegs(pts);
      hLanes.push({ c: cy, a: wx + rT, b: ux - rT, g: tieGroup(w.l.level) });
      vLanes.push({ c: wx, a: cy + rT, b: exitY - rT, g: tieGroup(w.l.level) });
    });
    ties.push(...tieMarks(vLanes, true), ...tieMarks(hLanes, false));
  }

  /* ── front of house to house left: back of the house, up the house-left wall ── */
  {
    // Concentric: the highest row takes the outer wall lane, the outer back
    // lane and the leftmost drop, so no two runs cross.
    const lanes = [...fohFar].sort((p, q) => xy(p.house!.slot).y - xy(q.house!.slot).y || xy(p.house!.slot).x - xy(q.house!.slot).x);
    const rT = 6;
    const vLanes: TieLane[] = [];
    const hLanes: TieLane[] = [];
    lanes.forEach((w, k) => {
      const h = w.house!;
      const hp = xy(h.slot);
      const foh = xy(w.foh!.slot);
      const by = LOOM_BACK_Y - CABLE_GAP * k;
      let wx = SR_WALL_X + CABLE_GAP * k;
      const exitY = port(h, 'y', hp.y, (c) => !clash(false, c, wx, hp.x));
      while (clash(true, wx, exitY, by)) wx += CABLE_GAP;
      const dx = port(w.foh!, 'x', foh.x - 12 - CABLE_GAP * (lanes.length - 1 - k), (c) => c < foh.x - 4 && !clash(true, c, by, foh.y) && !clash(false, by, wx, c));
      const pts: Pt[] = [{ x: hp.x, y: exitY }, { x: wx, y: exitY }, { x: wx, y: by }, { x: dx, y: by }, { x: dx, y: foh.y }];
      paths.set(key(w.l), squarePath(pts, rT));
      addLegs(pts);
      vLanes.push({ c: wx, a: exitY + rT, b: by - rT, g: tieGroup(w.l.level) });
      hLanes.push({ c: by, a: wx + rT, b: dx - rT, g: tieGroup(w.l.level) });
    });
    ties.push(...tieMarks(vLanes, true), ...tieMarks(hLanes, false));
  }

  /* ── stage runs: riser front and lip, out to stage left ── */
  const throughLabel = (x: number, y0: number, y1: number) => x > RISER_LABEL.x0 && x < RISER_LABEL.x1 && Math.max(y0, y1) > RISER_LABEL.y0 && Math.min(y0, y1) < RISER_LABEL.y1;
  for (const lip of [false, true]) {
    const runs = stageRuns.filter((r) => r.lip === lip);
    if (!runs.length) continue;
    const base = lip ? LIP_LANE_Y : RISER_LANE_Y;
    const sy = (r: StageRun) => xy(r.s.slot).y;
    const sx = (r: StageRun) => xy(r.s.slot).x;
    // Top to bottom: drops from upstage (the later the join, the higher the
    // lane), then drops from downstage (the later the join, the lower).
    const above = runs.filter((r) => sy(r) < base).sort((p, q) => sx(q) - sx(p));
    const below = runs.filter((r) => sy(r) >= base).sort((p, q) => sx(p) - sx(q));
    const order = [...above, ...below];
    const n = order.length;
    const hLanes: TieLane[] = [];
    order.forEach((r, i) => {
      const y = lip ? base - CABLE_GAP * (n - 1 - i) : base + CABLE_GAP * i;
      const s = xy(r.s.slot);
      const f = xy(r.f.slot);
      const pts: Pt[] = [];
      if (!lip && throughLabel(s.x, s.y, y)) {
        // Off the riser beside its label, never through it: along the riser
        // to its stage-left side, then down.
        const py = port(r.s, 'y', s.y, (c) => !clash(false, c, s.x, RISER_LABEL.x1 + 2));
        let jx = RISER_LABEL.x1 + 2;
        while (clash(true, jx, py, y)) jx += CABLE_GAP;
        pts.push({ x: s.x, y: py }, { x: jx, y: py }, { x: jx, y });
      } else {
        const px = port(r.s, 'x', s.x, (c) => !clash(true, c, s.y, y) && !throughLabel(c, s.y, y));
        pts.push({ x: px, y: s.y }, { x: px, y });
      }
      const xs = pts[pts.length - 1].x;
      const fx = port(r.f, 'x', f.x, (c) => !clash(true, c, y, f.y));
      pts.push({ x: fx, y }, { x: fx, y: f.y });
      paths.set(key(r.l), squarePath(pts));
      addLegs(pts);
      hLanes.push({ c: y, a: Math.min(xs, fx) + BEND, b: Math.max(xs, fx) - BEND, g: tieGroup(r.l.level) });
    });
    ties.push(...tieMarks(hLanes, false));
  }

  /* ── square Ls between neighbours ── */
  for (const { l, a, b } of ls) {
    const pa = xy(a.slot);
    const pb = xy(b.slot);
    let pts: Pt[];
    if (Math.abs(pa.y - pb.y) < 0.5) {
      const y = port(a, 'y', pa.y, (c) => !clash(false, c, pa.x, pb.x));
      port(b, 'y', y);
      pts = [{ x: pa.x, y }, { x: pb.x, y }];
    } else if (Math.abs(pa.x - pb.x) < 0.5) {
      const x = port(a, 'x', pa.x, (c) => !clash(true, c, pa.y, pb.y));
      port(b, 'x', x);
      pts = [{ x, y: pa.y }, { x, y: pb.y }];
    } else {
      const y = port(a, 'y', pa.y, (c) => !clash(false, c, pa.x, pb.x));
      const x = port(b, 'x', pb.x, (c) => !clash(true, c, y, pb.y));
      pts = [{ x: pa.x, y }, { x, y }, { x, y: pb.y }];
    }
    paths.set(key(l), squarePath(pts));
    addLegs(pts);
  }

  /* ── radio: no cable, a dashed arc ── */
  for (const { l, a, b } of radio) {
    const pa = xy(a.slot);
    const pb = xy(b.slot);
    const dx = pb.x - pa.x;
    const dy = pb.y - pa.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    const bow = Math.min(10, len * 0.12);
    paths.set(key(l), `M ${f1(pa.x)} ${f1(pa.y)} Q ${f1((pa.x + pb.x) / 2 - (dy / len) * bow)} ${f1((pa.y + pb.y) / 2 + (dx / len) * bow)} ${f1(pb.x)} ${f1(pb.y)}`);
  }
  for (const k of merged) {
    const [l] = links.filter((x) => key(x) === k);
    const d = paths.get(`${l.to}-${l.from}`);
    if (d) paths.set(k, d);
  }
  // R5-SS-02: two cables between one pair lie in OUTPUT order — the later
  // output (AUX 10) on the lane routed first, the earlier (AUX 9) on its
  // twin's — whichever was plugged first, so their plates (placeCableTags)
  // can read AUX 9, AUX 10 with leaders that never cross. Both lanes join
  // the same two devices, so only which cable takes which lane changes.
  const pairs = new Map<string, Link[]>();
  for (const l of links) pairs.set(`${l.from}-${l.to}`, [...(pairs.get(`${l.from}-${l.to}`) ?? []), l]);
  for (const [, ls] of pairs) {
    if (ls.length !== 2 || !ls[0].out || !ls[1].out) continue;
    const [a, b] = ls;
    const da = paths.get(key(a));
    const db = paths.get(key(b));
    if (da && db && twinOrder(a.out!, b.out!) < 0) {
      paths.set(key(a), db);
      paths.set(key(b), da);
    }
  }
  return { paths, keys, ties, merged };
}

function sectorPath(cx: number, cy: number, r0: number, r1: number, aimDeg: number, halfDeg: number): string {
  const a0 = ((aimDeg - halfDeg) * Math.PI) / 180;
  const a1 = ((aimDeg + halfDeg) * Math.PI) / 180;
  const large = halfDeg * 2 > 180 ? 1 : 0;
  const p = (r: number, a: number) => `${cx + Math.sin(a) * r} ${cy + Math.cos(a) * r}`;
  if (r0 <= 0) return `M ${cx} ${cy} L ${p(r1, a0)} A ${r1} ${r1} 0 ${large} 0 ${p(r1, a1)} Z`;
  return `M ${p(r0, a0)} L ${p(r1, a0)} A ${r1} ${r1} 0 ${large} 0 ${p(r1, a1)} L ${p(r0, a1)} A ${r0} ${r0} 0 ${large} 1 ${p(r0, a0)} Z`;
}

/** The LIP word's box (x 111, baseline 124, ~22 units wide at PLOT_FS). */
const LIP_BOX = { x0: 99, x1: 123, y0: 113, y1: 125 };
/* ── feed tags clear of the cable lanes (round-3 grade R3-SS-04) ─────────── */

type Box = { x0: number; x1: number; y0: number; y1: number };
type Anchor = 'start' | 'middle' | 'end';
/** Where one feed tag prints: its baseline point, anchor and plate box. */
export type TagPlace = { x: number; y: number; anchor: Anchor; box: Box; clear: boolean };

/** The keyline plate around a tag: the tag's own width (Oswald SemiBold
 *  advances, in ems, at PLOT_FS plus letter-spacing 1 — measured on the
 *  rendered plot: MONO ≈34 units, MAIN R ≈40, AUX1 ≈29), cap height ≈10,
 *  padded so a lane that must pass under it reads as passing under. */
export const TAG_PAD = 2.5;
const ADV: Record<string, number> = { M: 0.66, W: 0.72, O: 0.55, Q: 0.55, D: 0.53, G: 0.52, N: 0.53, H: 0.53, U: 0.53, I: 0.24, L: 0.4, T: 0.42, E: 0.42, F: 0.41, S: 0.46, J: 0.33, '1': 0.36, ' ': 0.3, '?': 0.42, '·': 0.24 };
export function tagWidth(text: string): number {
  return [...text].reduce((w, ch) => w + (ADV[ch] ?? 0.5) * PLOT_FS + 1, 0);
}
/** A tag may break into lines at '\n' (the stereo in-ear pack's "AUX" over
 *  "9+10", R4-SS-02): each further line prints TAG_LINE lower, all on one
 *  plate as wide as the widest line. */
export const TAG_LINE = 12.5;
function tagBox(text: string, x: number, y: number, anchor: Anchor): Box {
  const lines = text.split('\n');
  const w = Math.max(...lines.map(tagWidth));
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  return { x0: x0 - TAG_PAD, x1: x0 + w + TAG_PAD, y0: y - 10 - TAG_PAD, y1: y + (lines.length - 1) * TAG_LINE + TAG_PAD };
}
const overlaps = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
const inset = (b: Box, d: number): Box => ({ x0: b.x0 + d, x1: b.x1 - d, y0: b.y0 + d, y1: b.y1 - d });

/** A cable path (M / L / Q / A, as routeCables writes them) → its straight
 *  pieces; a bend's control point stands in for the curve. */
export function pathSegments(d: string): [number, number, number, number][] {
  const tok = d.match(/[MLQA]|-?[\d.]+/g) ?? [];
  const segs: [number, number, number, number][] = [];
  let pts: [number, number][] = [];
  const flush = () => {
    for (let k = 1; k < pts.length; k++) segs.push([pts[k - 1][0], pts[k - 1][1], pts[k][0], pts[k][1]]);
    pts = [];
  };
  let cmd = '';
  let i = 0;
  while (i < tok.length) {
    if (/[MLQA]/.test(tok[i])) {
      cmd = tok[i++];
      if (cmd === 'M') flush();
      continue;
    }
    const n = (k: number) => Number(tok[i + k]);
    if (cmd === 'M' || cmd === 'L') {
      pts.push([n(0), n(1)]);
      i += 2;
    } else if (cmd === 'Q') {
      pts.push([n(0), n(1)], [n(2), n(3)]);
      i += 4;
    } else if (cmd === 'A') {
      pts.push([n(5), n(6)]);
      i += 7;
    } else i++;
  }
  flush();
  return segs;
}

/** Does a straight piece cross a box (Liang–Barsky)? */
export function segmentHitsBox(seg: readonly number[], r: Box): boolean {
  const [ax, ay, bx, by] = seg;
  let t0 = 0;
  let t1 = 1;
  const clip = (p: number, q: number) => {
    if (p === 0) return q > 0;
    const t = q / p;
    if (p < 0) {
      if (t > t1) return false;
      if (t > t0) t0 = t;
    } else {
      if (t < t0) return false;
      if (t < t1) t1 = t;
    }
    return true;
  };
  return clip(-(bx - ax), ax - r.x0) && clip(bx - ax, r.x1 - ax) && clip(-(by - ay), ay - r.y0) && clip(by - ay, r.y1 - ay) && t0 < t1;
}

/** Spots a tag may move to when its own spot sits on a lane, from the
 *  device's centre, nearest first: under, over, inboard / outboard at the
 *  device's row, the lower and upper corners, then one step farther. */
const TAG_SPOTS: readonly (readonly [number, number, Anchor])[] = [
  [0, 26, 'middle'],
  [0, -16, 'middle'],
  [-15, 4, 'end'],
  [15, 4, 'start'],
  [-4, 26, 'end'],
  [4, 26, 'start'],
  [-4, -16, 'end'],
  [4, -16, 'start'],
  [-15, -8, 'end'],
  [15, -8, 'start'],
  [-15, 16, 'end'],
  [15, 16, 'start'],
  [0, 38, 'middle'],
  [0, -28, 'middle'],
];
/** The SR word (LABEL_BOXES holds SL, LIP, RISER and BARRIER). */
const SR_BOX: Box = { x0: 24, x1: 50, y0: 54, y1: 67 };
/** A plan glyph's footprint, generously (the largest, a sub or a rotated
 *  main, is ≈20 × 15 units). */
const GLYPH_HALF = { x: 10, y: 7.5 };

/** Where each beam's feed tag prints. A tag keeps the spot its page gave it
 *  (feedDx / feedDy / feedAnchor) unless that spot sits on a cable lane or
 *  on another tag; then it takes the nearest spot clear of every lane, every
 *  other tag and device, the plot's words and its edges. When no spot is
 *  clear it keeps its own, and its keyline plate (drawn when the plot has
 *  cables) carries it over the lanes. One rule for every scene, so a
 *  learner's own build gets it too (R3-SS-04). */
export function placeFeedTags(beams: readonly PlotBeam[], placed: readonly Placed[], routes: CableRoutes): Map<PlotBeam, TagPlace> {
  const lanes = [...routes.paths].filter(([k]) => !routes.merged.has(k)).flatMap(([, d]) => pathSegments(d));
  const onLane = (b: Box) => lanes.some((s) => segmentHitsBox(s, b));
  const glyphs: Box[] = placed.map((x) => {
    const q = xy(x.slot);
    return { x0: q.x - GLYPH_HALF.x, x1: q.x + GLYPH_HALF.x, y0: q.y - GLYPH_HALF.y, y1: q.y + GLYPH_HALF.y };
  });
  const words: Box[] = [...LABEL_BOXES, SR_BOX];
  const tagged = beams.filter((b) => !!b.feed);
  const out = new Map<PlotBeam, TagPlace>();
  for (const b of tagged) {
    const x = b.x + (b.feedDx ?? 0);
    const y = b.y + (b.feedDy ?? 26);
    const anchor = b.feedAnchor ?? 'middle';
    const box = tagBox(b.feed!, x, y, anchor);
    out.set(b, { x, y, anchor, box, clear: !onLane(box) });
  }
  for (const b of tagged) {
    const cur = out.get(b)!;
    // Two plates may meet edge to edge (inset 1), never overlap.
    const others = tagged.filter((o) => o !== b).map((o) => inset(out.get(o)!.box, 1));
    if (cur.clear && !others.some((o) => overlaps(o, cur.box))) continue;
    const free = (box: Box) =>
      box.x0 >= 4 && box.x1 <= PLOT_W - 4 && box.y0 >= 4 && box.y1 <= PLOT_H - 4 && !onLane(box) && !others.some((o) => overlaps(o, box)) && !glyphs.some((g) => overlaps(g, box)) && !words.some((w) => overlaps(w, box));
    for (const [dx, dy, anchor] of TAG_SPOTS) {
      const box = tagBox(b.feed!, b.x + dx, b.y + dy, anchor);
      if (free(box)) {
        out.set(b, { x: b.x + dx, y: b.y + dy, anchor, box, clear: true });
        break;
      }
    }
  }
  return out;
}

/** A cable tag's plate, and — when it had to stand off its cable — the
 *  leader from the plate to a dot on its own cable. */
export type CableTagPlace = TagPlace & { text: string; leader?: { x0: number; y0: number; x1: number; y1: number } };

/** Where each tagged cable's plate prints (owner 2026-10-21: two cables
 *  between the same pair, each tagged with the output it carries). A plate
 *  sits BESIDE its own cable — on the side away from its twin, so the two
 *  read apart — at the first spot along the run (middle of a straight leg
 *  first) that is clear of every lane, every feed tag and other cable tag,
 *  every device, the plot's words and its edges. Where a run is packed
 *  between other runs and racks (the stagebox → rack feeds), the plate
 *  stands off in the nearest clear spot with a leader to a dot on its own
 *  cable — the leader crossing as few other runs as it can — so a plate
 *  never sits on a cable it does not name. Keyed by the cable's key.
 *  R5-SS-02: twins between one pair read in OUTPUT order (AUX 9, then
 *  AUX 10): the later output's plate is placed first (nearest its cable),
 *  then the earlier one's BEFORE it — above it, or left of it on the same
 *  line (routeCables lays the twins in output order so this is reachable;
 *  only if no such spot exists does it fall back to any clear spot). A
 *  leader's dot never lands where another run crosses. */
export function placeCableTags(tagged: readonly (readonly [Link, string])[], placed: readonly Placed[], routes: CableRoutes, feedTags: Iterable<TagPlace>): Map<string, CableTagPlace> {
  const out = new Map<string, CableTagPlace>();
  const glyphs: Box[] = placed.map((x) => {
    const q = xy(x.slot);
    return { x0: q.x - GLYPH_HALF.x, x1: q.x + GLYPH_HALF.x, y0: q.y - GLYPH_HALF.y, y1: q.y + GLYPH_HALF.y };
  });
  const words: Box[] = [...LABEL_BOXES, SR_BOX];
  const taken: Box[] = [...feedTags].map((t) => inset(t.box, 1));
  const lanes = [...routes.paths].filter(([k]) => !routes.merged.has(k)).flatMap(([, d]) => pathSegments(d));
  // R5-SS-02: twins latest output first (a stable sort: other cables keep theirs)
  const pairOf = (l: Link) => `${l.from}>${l.to}`;
  const ordered = [...tagged].sort((a, b) => (pairOf(a[0]) === pairOf(b[0]) ? twinOrder(b[1], a[1]) : 0));
  const prevOfPair = new Map<string, Box>();
  for (const [l, text] of ordered) {
    const k = routes.keys.get(l);
    const d = k ? routes.paths.get(k) : undefined;
    if (!k || !d) continue;
    const own = pathSegments(d);
    const prev = prevOfPair.get(pairOf(l));
    // the earlier output reads before its sibling: above it, or left of it on its line
    const readsBefore = (box: Box) => !prev || box.y1 <= prev.y0 + 1 || (box.y0 < prev.y1 && box.y1 > prev.y0 && box.x1 <= prev.x0 - 3);
    const clearOf = (box: Box) =>
      box.x0 >= 4 && box.x1 <= PLOT_W - 4 && box.y0 >= 4 && box.y1 <= PLOT_H - 4 && !lanes.some((sg) => segmentHitsBox(sg, box)) && !taken.some((o) => overlaps(o, box)) && !glyphs.some((g) => overlaps(g, box)) && !words.some((w) => overlaps(w, box));
    const inOrder = (box: Box) => readsBefore(box) && clearOf(box);
    // Straight legs, longest first; spots along each from its middle out.
    const legs = own
      .filter(([ax, ay, bx, by]) => Math.abs(ax - bx) < 0.05 || Math.abs(ay - by) < 0.05)
      .map((sg) => ({ sg, len: Math.hypot(sg[2] - sg[0], sg[3] - sg[1]) }))
      .filter((x) => x.len >= 8)
      .sort((p, q) => q.len - p.len);
    const GAP = 1.6 + TAG_PAD;
    const spotFor = (free: (b: Box) => boolean): { place: TagPlace; leader?: CableTagPlace['leader'] } | null => {
      for (const { sg } of legs) {
        const [ax, ay, bx, by] = sg;
        const vertical = Math.abs(ax - bx) < 0.05;
        for (const t of [0.5, 0.35, 0.65, 0.2, 0.8]) {
          const px = ax + (bx - ax) * t;
          const py = ay + (by - ay) * t;
          const spots: [number, number, Anchor][] = vertical
            ? [
                [px - GAP, py + 5, 'end'],
                [px + GAP, py + 5, 'start'],
              ]
            : [
                [px, py - GAP, 'middle'],
                [px, py + GAP + 10, 'middle'],
              ];
          for (const [x, y, anchor] of spots) {
            const box = tagBox(text, x, y, anchor);
            if (free(box)) return { place: { x, y, anchor, box, clear: true } };
          }
        }
      }
      return calloutSpot(text, own, lanes, free, glyphs, taken, [...out.values()].flatMap((t) => (t.leader ? [t.leader] : [])));
    };
    const found = spotFor(inOrder) ?? (prev ? spotFor(clearOf) : null);
    let place: TagPlace;
    const leader = found?.leader;
    if (found) place = found.place;
    else {
      const [ax, ay, bx, by] = (legs[0]?.sg ?? own[0]) as [number, number, number, number];
      const x = (ax + bx) / 2;
      const y = (ay + by) / 2 + 5;
      place = { x, y, anchor: 'middle', box: tagBox(text, x, y, 'middle'), clear: false };
    }
    out.set(k, { ...place, text, leader });
    taken.push(inset(place.box, 1));
    prevOfPair.set(pairOf(l), place.box);
  }
  return out;
}

/** R5-SS-02: two twins' tags in output order — AUX 9 before AUX 10 (the
 *  numbers compared as numbers), an unchosen "OUT ?" last. */
export function twinOrder(a: string, b: string): number {
  const q = (t: string) => (t.includes('?') ? 1 : 0);
  return q(a) - q(b) || a.localeCompare(b, 'en', { numeric: true });
}

/** The nearest clear spot for a cable tag that cannot sit beside its cable,
 *  with the leader to its cable: scored by the leader’s length plus a cost
 *  for every other run it crosses. Searched on a 2-unit grid within 110
 *  units of the cable; the dot lands on the cable where it shows (never under
 *  a device), and a leader never runs over a device, under another plate or
 *  across another leader. */
function calloutSpot(
  text: string,
  own: readonly (readonly number[])[],
  lanes: readonly (readonly number[])[],
  free: (b: Box) => boolean,
  glyphs: readonly Box[],
  plates: readonly Box[],
  leaders: readonly NonNullable<CableTagPlace['leader']>[],
): { place: TagPlace; leader: NonNullable<CableTagPlace['leader']> } | null {
  const probe = tagBox(text, 0, 0, 'start');
  const w = probe.x1 - probe.x0;
  const h = probe.y1 - probe.y0;
  const xs = own.flatMap((sg) => [sg[0], sg[2]]);
  const ys = own.flatMap((sg) => [sg[1], sg[3]]);
  const R = 110;
  const others = lanes.filter((sg) => !own.some((o) => o.every((v, i) => Math.abs(v - sg[i]) < 0.01)));
  const crossings = (x0: number, y0: number, x1: number, y1: number) =>
    others.filter((sg) => {
      const b = { x0: Math.min(sg[0], sg[2]) - 0.3, x1: Math.max(sg[0], sg[2]) + 0.3, y0: Math.min(sg[1], sg[3]) - 0.3, y1: Math.max(sg[1], sg[3]) + 0.3 };
      return segmentHitsBox([x0, y0, x1, y1], b);
    }).length;
  // Points along the cable a leader may land on, every 3 units, clear of devices.
  const dots: [number, number][] = [];
  for (const sg of own) {
    const n = Math.max(1, Math.floor(Math.hypot(sg[2] - sg[0], sg[3] - sg[1]) / 3));
    for (let i = 0; i <= n; i++) {
      const tx = sg[0] + ((sg[2] - sg[0]) * i) / n;
      const ty = sg[1] + ((sg[3] - sg[1]) * i) / n;
      // R5-SS-02: never under a device, nor where another run crosses (the dot names ONE cable)
      if (!glyphs.some((g) => tx > g.x0 - 1 && tx < g.x1 + 1 && ty > g.y0 - 1 && ty < g.y1 + 1) && !others.some((o) => segmentHitsBox(o, { x0: tx - 1.5, x1: tx + 1.5, y0: ty - 1.5, y1: ty + 1.5 }))) dots.push([tx, ty]);
    }
  }
  const crossesLeader = (x0: number, y0: number, x1: number, y1: number) =>
    leaders.some((q) => {
      const d = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      return d(x0, y0, x1, y1, q.x0, q.y0) * d(x0, y0, x1, y1, q.x1, q.y1) < 0 && d(q.x0, q.y0, q.x1, q.y1, x0, y0) * d(q.x0, q.y0, q.x1, q.y1, x1, y1) < 0;
    });
  let best: { score: number; place: TagPlace; leader: NonNullable<CableTagPlace['leader']> } | null = null;
  for (let bx0 = Math.max(4, Math.min(...xs) - R - w); bx0 + w <= Math.min(PLOT_W - 4, Math.max(...xs) + R); bx0 += 2) {
    for (let by0 = Math.max(4, Math.min(...ys) - R - h); by0 + h <= Math.min(PLOT_H - 4, Math.max(...ys) + R); by0 += 2) {
      const box = { x0: bx0, x1: bx0 + w, y0: by0, y1: by0 + h };
      if (!free(box)) continue;
      const cx = (box.x0 + box.x1) / 2;
      const cy = (box.y0 + box.y1) / 2;
      for (const [tx, ty] of dots) {
        // the plate's edge toward the dot
        const ex = Math.min(Math.max(tx, box.x0), box.x1);
        const ey = Math.min(Math.max(ty, box.y0), box.y1);
        const len = Math.hypot(tx - ex, ty - ey);
        if (len > R) continue;
        if (plates.some((pb) => segmentHitsBox([ex, ey, tx, ty], pb)) || glyphs.some((g) => segmentHitsBox([ex, ey, tx, ty], inset(g, 2.5))) || crossesLeader(ex, ey, tx, ty)) continue;
        const score = len + 6 * crossings(ex, ey, tx, ty);
        if (!best || score < best.score) {
          const x = box.x0 + TAG_PAD;
          const y = box.y0 + 10 + TAG_PAD;
          best = { score, place: { x, y, anchor: 'start', box, clear: true }, leader: { x0: ex, y0: ey, x1: tx, y1: ty } };
        }
      }
    }
  }
  return best ? { place: best.place, leader: best.leader } : null;
}

/** A word printed on the plot, with a dark halo under it so the floor tint
 *  and the coverage fans never veil it (drawn twice: halo, then the fill —
 *  paint-order is not available on every react-native-svg target). */
export function PlotLabel({ children, ...t }: { x: number; y: number; fontSize: number; fill: string; fontFamily: string; textAnchor: 'start' | 'middle' | 'end'; letterSpacing: number; children: string }) {
  return (
    <>
      <SvgText {...t} stroke="#0a0b0e" strokeWidth={3} strokeLinejoin="round" opacity={0.85}>{children}</SvgText>
      <SvgText {...t}>{children}</SvgText>
    </>
  );
}

export function VenueView(p: VenueViewProps) {
  const placed = p.placed ?? [];
  const links = p.links ?? [];
  const beams = p.beams ?? [];
  const animate = p.animate ?? true;
  const byId = useMemo(() => new Map(placed.map((x) => [x.id, x])), [placed]);
  const routes = useMemo(() => routeCables(placed, links), [placed, links]);
  // The field's inputs as one string. Pages rebuild their beams array on
  // every render (a fader step, a card opening), so keying on array identity
  // recomputed the ~780-cell field for nothing — on the alignment page every
  // DELAY step did it though no beam had moved. Only what moves the field
  // counts here; colour, feed tag and delay text are drawn elsewhere.
  const beamKey = beams.map((b) => (b.live === false || b.tagOnly ? '' : [b.x, b.y, b.aimDeg, b.coverDeg, b.gain ?? 1, b.throw ?? '', b.spread ?? '', b.rig ?? '', b.pattern ?? ''].join(','))).join('|');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const liveBeams = useMemo(() => beams.filter((b) => b.live !== false && !b.tagOnly), [beamKey]);

  // The field over the whole room — the deck included, because a sub
  // arrangement's rear rejection (or an omni sub's stage rumble) is the
  // teaching. A cell below the window's floor is left transparent — dark
  // means "not covered".
  // The cells are drawn as ONE path per level, not one rect per cell
  // (2026-09-25): ~780 individually reconciled <Rect>s cost ~1,500 DOM
  // attribute writes on every step of the COVERAGE and AIM faders — the
  // slowest ride in the lab. Level is quantised to FIELD_LEVELS steps of the
  // window (an opacity step of ~0.013 and a colour step the eye cannot
  // separate); the seam hatch is a second path over the seam cells.
  const cells = useMemo(() => {
    if (!p.field || liveBeams.length === 0) return { fills: [] as { k: string; d: string; c: string; o: number }[], hatch: '' };
    const cols = 30;
    const top = DECK.y;
    const rows = Math.round((AUD.bottom - top) / 11.6);
    const cw = (AUD.right - AUD.left) / cols;
    const ch = (AUD.bottom - top) / rows;
    const buckets = new Map<number, string[]>();
    let hatch = '';
    const dir = liveBeams.filter((b) => b.coverDeg < 360);
    // On the deck only the subwoofers count: a top's rear at mid/high
    // frequencies is below the window, and drawing it would read as leakage.
    const subs = liveBeams.filter((b) => b.coverDeg >= 360 || (b.pattern && b.pattern !== 'horn'));
    const w = (cw + 0.7).toFixed(2);
    const hh = (ch + 0.7).toFixed(2);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = AUD.left + c * cw;
        const y = top + r * ch;
        const px = x + cw / 2;
        const py = y + ch / 2;
        const onDeck = py < LIP_Y + 4;
        if (onDeck && subs.length === 0) continue;
        const v = fieldValue(onDeck ? subs : liveBeams, px, py);
        if (v <= 0.03) continue;
        const cell = `M${x.toFixed(2)} ${y.toFixed(2)}h${w}v${hh}h-${w}z`;
        const q = Math.round(v * FIELD_LEVELS);
        const list = buckets.get(q);
        if (list) list.push(cell);
        else buckets.set(q, [cell]);
        if (!!p.seam && dir.length >= 2 && overlapValue(dir[0], dir[1], px, py) > 0.5) hatch += cell;
      }
    }
    const fills = [...buckets.entries()].map(([q, parts]) => {
      const v = q / FIELD_LEVELS;
      return { k: `f${q}`, d: parts.join(''), c: heatColor(v), o: 0.18 + v * 0.62 };
    });
    return { fills, hatch };
  }, [liveBeams, p.field, p.seam]);

  const occupied = new Set(placed.map((x) => x.slot));
  // Feed tags clear of the cable lanes (R3-SS-04); on a plot with cables
  // each sits on a dark keyline plate, so a lane that must pass under one
  // still reads as passing under.
  const tags = useMemo(() => placeFeedTags(beams, placed, routes), [beams, placed, routes]);
  const plated = links.length > 0;
  const cableTagOf = p.cableTag;
  const cableTags = useMemo(() => {
    const tagged = cableTagOf ? links.map((l) => [l, cableTagOf(l)] as const).filter((x): x is readonly [Link, string] => !!x[1]) : [];
    return tagged.length ? placeCableTags(tagged, placed, routes, tags.values()) : new Map<string, CableTagPlace>();
  }, [cableTagOf, links, placed, routes, tags]);
  const lipClear = ![...tags.values(), ...cableTags.values()].some((t) => overlaps(inset(t.box, TAG_PAD), LIP_BOX));

  return (
    <View style={styles.wrap} accessible accessibilityRole="image" accessibilityLabel={p.a11y}>
      {p.orientation ? <Text style={styles.orientText}>{p.orientation}</Text> : null}
      <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width="100%" viewBox={`0 0 ${PLOT_W} ${PLOT_H}`} style={{ aspectRatio: PLOT_W / PLOT_H }}>
        <Defs>
          <LinearGradient id="vv-deck" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#1e2331" />
            <Stop offset="1" stopColor="#12151d" />
          </LinearGradient>
          <LinearGradient id="vv-floor" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#0f1116" />
            <Stop offset="1" stopColor="#0a0b0e" />
          </LinearGradient>
          <ClipPath id="vv-room">
            <Rect x={3} y={3} width={PLOT_W - 6} height={PLOT_H - 6} rx={11} />
          </ClipPath>
          <Pattern id="vv-hatch" patternUnits="userSpaceOnUse" width={4} height={4}>
            <Path d="M0 4 L4 0" stroke="#fff" strokeWidth={0.6} opacity={0.35} />
          </Pattern>
        </Defs>

        {/* the room */}
        <Rect x={0} y={0} width={PLOT_W} height={PLOT_H} rx={12} fill="url(#vv-floor)" />
        <Rect x={0.5} y={0.5} width={PLOT_W - 1} height={PLOT_H - 1} rx={12} fill="none" stroke={colors.hairline} />

        {/* wings, offstage */}
        <Rect x={8} y={DECK.y} width={58} height={DECK.h} fill="#0e1016" />
        <Rect x={294} y={DECK.y} width={58} height={DECK.h} fill="#0e1016" />
        {/* the deck and its riser */}
        <Rect x={DECK.x} y={DECK.y} width={DECK.w} height={DECK.h} fill="url(#vv-deck)" stroke="#2a3040" strokeWidth={1} />
        <Rect x={118} y={20} width={124} height={34} rx={2} fill="#222838" stroke="#2f3646" strokeWidth={0.8} />
        {/* masking legs, with the entrance gap */}
        {[66, 290].map((x) => (
          <G key={x}>
            <Rect x={x} y={DECK.y} width={4} height={44} fill="#05060a" />
            <Rect x={x} y={DECK.y + 58} width={4} height={36} fill="#05060a" />
          </G>
        ))}
        {/* lip highlight and apron face */}
        <Line x1={DECK.x} y1={LIP_Y - 1} x2={DECK.x + DECK.w} y2={LIP_Y - 1} stroke="#fff" strokeWidth={1.2} opacity={0.14} />
        <Rect x={DECK.x} y={LIP_Y} width={DECK.w} height={4} fill="#0a0b0e" />
        {/* the barrier: the sub line (and an end-fire's front box) stands in the pit before it */}
        <Line x1={AUD.left} y1={162} x2={AUD.right} y2={162} stroke="#2a2e38" strokeWidth={0.8} />

        {/* seating blocks, aisles, the center line and the mix riser */}
        {Array.from({ length: 12 }, (_, i) => 170 + i * 12).map((y) =>
          y > CROSS.top - 4 && y < CROSS.bottom + 4 ? null : (
            <G key={y}>
              <Line x1={AUD.left + 4} y1={y} x2={AISLE.left - 4} y2={y} stroke="#fff" strokeWidth={0.6} opacity={0.07} />
              <Line x1={AISLE.right + 4} y1={y} x2={AUD.right - 4} y2={y} stroke="#fff" strokeWidth={0.6} opacity={0.07} />
            </G>
          ),
        )}
        <Line x1={180} y1={LIP_Y + 4} x2={180} y2={PLOT_H - 8} stroke="#fff" strokeWidth={0.7} opacity={0.12} strokeDasharray="2 4" />
        <Rect x={156} y={268} width={48} height={30} rx={2} fill="none" stroke="#3a3f4a" strokeWidth={0.7} strokeDasharray="2 2" />

        {/* the floor field and the seam */}
        {cells.fills.map((c) => (
          <Path key={c.k} d={c.d} fill={c.c} opacity={c.o} />
        ))}
        {cells.hatch ? <Path d={cells.hatch} fill="url(#vv-hatch)" /> : null}

        {/* coverage: the −6 dB sector of each loudspeaker, lit from the cabinet */}
        <G clipPath="url(#vv-room)">
          {beams.map((b, i) => {
            if (b.tagOnly) return null;
            const omni = b.coverDeg >= 360 || b.pattern === 'omni' || b.pattern === 'cardioid' || b.pattern === 'endfire';
            const live = b.live !== false;
            const thr = b.throw ?? 120;
            const R = omni ? thr * 1.3 : thr * (b.reach ?? 1.8);
            const d0 = b.rig === 'flown' ? 22 : 0;
            const half = b.coverDeg / 2;
            const gid = `vv-bm-${i}`;
            const tint = live ? 1 : 0.25;
            const a = (b.aimDeg * Math.PI) / 180;
            const ax = Math.sin(a);
            const ay = Math.cos(a);
            const tipX = b.x + ax * R * 0.7;
            const tipY = b.y + ay * R * 0.7;
            return (
              <G key={i}>
                <Defs>
                  <RadialGradient id={gid} gradientUnits="userSpaceOnUse" cx={b.x} cy={b.y} r={R}>
                    <Stop offset="0" stopColor={b.color} stopOpacity={0.32 * tint} />
                    <Stop offset={String(Math.max(0.05, d0 / R))} stopColor={b.color} stopOpacity={0.32 * tint} />
                    <Stop offset="0.55" stopColor={b.color} stopOpacity={0.13 * tint} />
                    <Stop offset="1" stopColor={b.color} stopOpacity="0" />
                  </RadialGradient>
                </Defs>
                {omni ? (
                  <Polygon points={patternOutline(b, R).map((q) => `${q.x},${q.y}`).join(' ')} fill={`url(#${gid})`} />
                ) : (
                  <>
                    <Path d={sectorPath(b.x, b.y, d0, R * 0.92, b.aimDeg, half * 1.3)} fill={`url(#${gid})`} opacity={0.35} />
                    <Path d={sectorPath(b.x, b.y, d0, R, b.aimDeg, half)} fill={`url(#${gid})`} />
                    <Path d={sectorPath(b.x, b.y, d0, R, b.aimDeg, half * 0.55)} fill={`url(#${gid})`} opacity={0.5} />
                    {[-half, half].map((k) => {
                      const e = ((b.aimDeg + k) * Math.PI) / 180;
                      return <Line key={k} x1={b.x + Math.sin(e) * d0} y1={b.y + Math.cos(e) * d0} x2={b.x + Math.sin(e) * R} y2={b.y + Math.cos(e) * R} stroke={b.color} strokeWidth={0.7} opacity={0.5 * tint} />;
                    })}
                    <G opacity={0.45 * tint}>
                      <Line x1={b.x + ax * d0} y1={b.y + ay * d0} x2={tipX} y2={tipY} stroke={b.color} strokeWidth={0.8} strokeDasharray="1.5 3" />
                      <Polygon points={`${tipX},${tipY} ${tipX - ax * 5 - ay * 2.5},${tipY - ay * 5 + ax * 2.5} ${tipX - ax * 5 + ay * 2.5},${tipY - ay * 5 - ax * 2.5}`} fill={b.color} />
                    </G>
                  </>
                )}
                {live ? <Wavefronts cx={b.x} cy={b.y} aimDeg={b.aimDeg} coverDeg={omni ? 360 : b.coverDeg} color={b.color} run={animate} reach={omni ? R * 0.8 : R * 0.75} period={omni ? 3600 : 2400} /> : null}
              </G>
            );
          })}
        </G>

        {/* labels — both conventions, because the plot uses both. Drawn at
            PLOT_FS so each reads at 9 pt or more on a phone (owner 2026-09-25);
            each sits where no position's glyph or target ring can land — SR
            mid-wing (the power distro takes the wing's top), SL above the
            amp racks, LIP between the house-left sub and the front fill. The
            wing is the dark offstage band the SR / SL label sits in. Drawn
            over the floor field and the coverage so the tint never veils them. */}
        <PlotLabel x={37} y={65} fontSize={PLOT_FS} fill={colors.textMuted} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={2}>SR</PlotLabel>
        <PlotLabel x={323} y={25} fontSize={PLOT_FS} fill={colors.textMuted} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={2}>SL</PlotLabel>
        {/* The LIP word steps aside for a feed tag printed over it (BUILD:
            a wedge at Wedge 1 tags its aux right here) — the lip line stays. */}
        {lipClear ? <PlotLabel x={111} y={124} fontSize={PLOT_FS} fill={colors.textMuted} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={2}>LIP</PlotLabel> : null}
        <PlotLabel x={44} y={PLOT_H - 8} fontSize={PLOT_FS} fill={colors.textMuted} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={1}>HOUSE L</PlotLabel>
        <PlotLabel x={316} y={PLOT_H - 8} fontSize={PLOT_FS} fill={colors.textMuted} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={1}>HOUSE R</PlotLabel>
        <PlotLabel x={180} y={PLOT_H - 8} fontSize={PLOT_FS} fill={colors.textMuted} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={1}>FOH · MIX</PlotLabel>

        {/* RISER sits under the riser's front edge: inside it, it would sit under the drum-riser positions. */}
        <PlotLabel x={180} y={64.5} fontSize={PLOT_FS} fill="#6a7186" fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={1.6}>RISER</PlotLabel>
        <PlotLabel x={BARRIER_LABEL.x} y={BARRIER_LABEL.y} fontSize={PLOT_FS} fill={colors.textMuted} fontFamily={fonts.oswaldMedium} textAnchor="start" letterSpacing={1}>BARRIER</PlotLabel>

        {/* cables */}
        {links.map((l) => {
          const a = byId.get(l.from);
          const b = byId.get(l.to);
          if (!a || !b) return null;
          // A cable that wears a tag plate is drawn lit, so it can be followed to its tag.
          const live = !p.liveIds || p.liveIds.has(b.id) || !!p.cableTag?.(l);
          const col = LEVEL_COLOR[l.level];
          // Each cable its own key: a second run between the same pair is its own lane.
          const k = routes.keys.get(l) ?? `${l.from}-${l.to}`;
          const d = routes.paths.get(k);
          if (!d) return null;
          // A merged return shares its twin's drawn cable: the twin draws it,
          // and a tap on it removes both directions — it is one cable.
          if (routes.merged.has(`${l.from}-${l.to}`)) return null;
          const back = routes.merged.has(`${l.to}-${l.from}`) ? links.find((m) => m.from === l.to && m.to === l.from) : undefined;
          return (
            <G key={k}>
              <Path d={d} stroke="#000" strokeWidth={3} fill="none" opacity={0.45} />
              <Path d={d} stroke={col} strokeWidth={2} fill="none" opacity={live ? 0.95 : 0.35} strokeDasharray={l.level === 'wireless' ? '3 4' : undefined} strokeLinecap="round" strokeLinejoin="round" />
              {live && l.level !== 'wireless' ? <Path d={d} stroke="#fff" strokeWidth={0.6} fill="none" opacity={0.3} /> : null}
              {p.onTapLink ? (
                <Path
                  d={d}
                  stroke="transparent"
                  strokeWidth={14}
                  fill="none"
                  onPress={() => {
                    p.onTapLink?.(l);
                    if (back) p.onTapLink?.(back);
                  }}
                  accessibilityLabel={`Connection from ${gearSpec(a.kind).name} to ${gearSpec(b.kind).name}, ${l.level} signal${back ? ', carrying the console’s outputs back the same way' : ''}${p.linkA11y?.(l) ? `, ${p.linkA11y(l)}` : ''} — tap to remove`}
                />
              ) : null}
            </G>
          );
        })}

        {/* tape across bundled lanes — the runs are bundled, each still its own line */}
        {routes.ties.map((d) => (
          <G key={d}>
            <Path d={d} stroke="#000" strokeWidth={2.6} opacity={0.5} strokeLinecap="round" />
            <Path d={d} stroke="#c9ccd4" strokeWidth={1.4} opacity={0.85} strokeLinecap="round" />
          </G>
        ))}

        {/* tag plates on the cables that need one (two between the same pair):
            the feed tags' keyline plate, in the cable's own colour */}
        {links.map((l) => {
          const k = routes.keys.get(l);
          const t = k ? cableTags.get(k) : undefined;
          if (!t) return null;
          const col = LEVEL_COLOR[l.level];
          return (
            <G key={`tag-${k}`}>
              {t.leader ? (
                <>
                  <Line x1={t.leader.x0} y1={t.leader.y0} x2={t.leader.x1} y2={t.leader.y1} stroke="#0a0b0e" strokeWidth={2.2} opacity={0.8} strokeLinecap="round" />
                  <Line x1={t.leader.x0} y1={t.leader.y0} x2={t.leader.x1} y2={t.leader.y1} stroke={col} strokeWidth={0.9} strokeLinecap="round" />
                  <Circle cx={t.leader.x1} cy={t.leader.y1} r={2.2} fill={col} stroke="#0a0b0e" strokeWidth={0.8} />
                </>
              ) : null}
              <Rect x={t.box.x0} y={t.box.y0} width={t.box.x1 - t.box.x0} height={t.box.y1 - t.box.y0} rx={3} fill="#0a0b0e" opacity={0.82} stroke={col} strokeOpacity={0.6} strokeWidth={0.75} />
              <PlotLabel x={t.x} y={t.y} fontSize={PLOT_FS} fill={col} fontFamily={fonts.oswaldSemiBold} textAnchor={t.anchor} letterSpacing={1}>
                {t.text}
              </PlotLabel>
            </G>
          );
        })}

        {/* target slots */}
        {(p.targets ?? []).map((s) => {
          if (occupied.has(s)) return null;
          const { x, y } = xy(s);
          const def = slotDef(s);
          // No name under the ring: at a legible size the names of neighbouring
          // positions overlap. The in-hand card in the well lists them.
          return (
            <G key={s}>
              <Circle cx={x} cy={y} r={13} fill={colors.amber} opacity={0.08} />
              <Circle cx={x} cy={y} r={13} fill="none" stroke={colors.amber} strokeWidth={1} strokeDasharray="3 3" opacity={0.85} />
            </G>
          );
        })}

        {/* every other empty slot: a faint ring so the plot reads as a plan */}
        {SLOTS.filter((s) => !occupied.has(s.id) && !(p.targets ?? []).includes(s.id)).map((s) => (
          <Circle key={s.id} cx={s.x} cy={s.y} r={3} fill="none" stroke="#2f343f" strokeWidth={0.8} />
        ))}

        {/* performers on the stage source slots, facing the house */}
        {p.performers
          ? (['stageC', 'stageL', 'stageR', 'riserC'] as SlotId[]).map((s) => {
              const q = xy(s);
              return (
                // The house plan figure from above at the wedges' own scale
                // (art fix 2026-10-16: was a head-and-shoulders UI glyph),
                // facing the house.
                <PersonAboveSvg key={s} x={q.x} y={q.y} pxPerMm={PERSON_PX_PER_MM * PEOPLE_ENLARGED} halo="#c3cde2" who={castFor(`venue.${s}` as 'venue.stageC')} />
              );
            })
          : null}
        {p.performers ? (
          // The plain note that the people (only) are enlarged: at the plot's
          // own word size (13 units ≈ 9.3 pt), in the open house.
          <PlotLabel x={180} y={CROSS.top - 8} fontSize={PLOT_FS} fill={colors.textMuted} fontFamily={fonts.barlowRegular} textAnchor="middle" letterSpacing={0}>
            {PEOPLE_NOTE}
          </PlotLabel>
        ) : null}

        {/* placed gear, as plan glyphs rotated to aim */}
        {placed.map((x) => {
          const { x: px, y: py } = xy(x.slot);
          const spec = gearSpec(x.kind);
          const live = !p.liveIds || p.liveIds.has(x.id) || !spec.radiates;
          const sel = p.selectedId === x.id;
          const beam = beams.find((b) => Math.abs(b.x - px) < 0.5 && Math.abs(b.y - py) < 0.5);
          const tag = beam ? tags.get(beam) : undefined;
          return (
            <G key={x.id}>
              <PlanGlyph kind={x.kind} id={`vv-${x.id}`} x={px} y={py} rotateDeg={placedRotation(x)} dim={!live} lit={live} rig={beam?.rig === 'flown' ? 'flown' : 'stack'} highlight={sel ? colors.cyanBright : undefined} />
              {beam?.feed && tag ? (
                <>
                  {plated ? <Rect x={tag.box.x0} y={tag.box.y0} width={tag.box.x1 - tag.box.x0} height={tag.box.y1 - tag.box.y0} rx={3} fill="#0a0b0e" opacity={0.82} stroke={beam.color} strokeOpacity={0.6} strokeWidth={0.75} /> : null}
                  {beam.feed.split('\n').map((line, i) => (
                    <PlotLabel key={i} x={tag.x} y={tag.y + i * TAG_LINE} fontSize={PLOT_FS} fill={beam.color} fontFamily={fonts.oswaldSemiBold} textAnchor={tag.anchor} letterSpacing={1}>
                      {line}
                    </PlotLabel>
                  ))}
                </>
              ) : null}
              {beam?.delayMs != null ? (
                <PlotLabel x={px} y={py + 39} fontSize={PLOT_FS} fill={colors.textMuted} fontFamily={fonts.mono} textAnchor="middle" letterSpacing={0}>
                  {`${beam.delayMs} ms`}
                </PlotLabel>
              ) : null}
              <Circle cx={px} cy={py} r={22} fill="transparent" onPress={() => p.onTapPlaced?.(x.id)} accessibilityLabel={`${spec.name} at ${slotDef(x.slot).label}${sel ? ', selected' : ''}${spec.radiates ? (live ? ', live' : ', silent') : ''}`} />
            </G>
          );
        })}

        {/* The target rings' tap areas, drawn AFTER the placed gear so a
            free position wins over a neighbour's 22-unit tap circle while a
            part is in hand (lab fix round 2026-11-14, F2: capstone 2's
            "Sub · center" sits 18 units under the Center cluster box, and
            the box swallowed every tap meant for the sub). Only the ring
            itself (13 units) is the target, so the box's own glyph centre,
            18 units away, still selects the box. */}
        {(p.targets ?? []).map((s) => {
          if (occupied.has(s)) return null;
          const { x, y } = xy(s);
          const near = placed.some((q) => {
            const o = xy(q.slot);
            return Math.hypot(o.x - x, o.y - y) < 18 + 22;
          });
          return <Circle key={`hit-${s}`} cx={x} cy={y} r={near ? 14 : 18} fill="transparent" onPress={() => p.onTapSlot?.(s)} accessibilityLabel={`Place at ${slotDef(s).label}`} />;
        })}

        {p.overlay}
      </Svg>
      {p.badge ? (
        <View style={styles.badge} pointerEvents="none">
          <Text style={styles.badgeText}>{p.badge}</Text>
        </View>
      ) : null}
      {p.caption ? <Text style={styles.caption}>{p.caption}</Text> : null}
    </View>
  );
}

/** Legend row for cable colours — paired with words, never colour alone. */
export function CableLegend({ levels }: { levels: readonly SignalLevel[] }) {
  const words: Record<SignalLevel, string> = {
    acoustic: 'air',
    mic: 'mic level',
    instrument: 'instrument',
    line: 'line level',
    speaker: 'SPEAKER LEVEL',
    digital: 'network',
    wireless: 'radio',
  };
  return (
    <View style={styles.legend} accessibilityRole="list">
      {levels.map((l) => (
        <View key={l} style={styles.legendItem} accessible accessibilityLabel={`Color key: ${words[l]}`}>
          <View style={[styles.swatch, { backgroundColor: LEVEL_COLOR[l] }]} />
          <Text style={styles.legendText}>{words[l]}</Text>
        </View>
      ))}
    </View>
  );
}

/** How the floor tint reads — printed under every field plot. */
export function FieldKey() {
  const rows = [
    { c: heatColor(0.98), w: 'too hot' },
    { c: heatColor(0.63), w: 'in the window' },
    { c: heatColor(0.44), w: 'the −6 dB edge' },
    { c: heatColor(0.25), w: 'quiet' },
    { c: '#0a0b0e', w: 'not covered' },
  ];
  return (
    <View style={styles.legend} accessibilityRole="list">
      {rows.map((r) => (
        <View key={r.w} style={styles.legendItem} accessible accessibilityLabel={r.w}>
          <View style={[styles.swatchSq, { backgroundColor: r.c }]} />
          <Text style={styles.legendText}>{r.w}</Text>
        </View>
      ))}
    </View>
  );
}

export const CABLE_COLORS = LEVEL_COLOR;

const styles = StyleSheet.create({
  wrap: { width: '100%', gap: 6 },
  badge: { position: 'absolute', top: 30, right: 10, borderRadius: 6, borderWidth: 1, borderColor: 'rgba(255,198,77,.45)', backgroundColor: 'rgba(12,12,14,.85)', paddingHorizontal: 7, paddingVertical: 3 },
  badgeText: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 9, letterSpacing: 1 },
  orientText: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 1.2, textTransform: 'uppercase' },
  caption: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  swatch: { width: 14, height: 4, borderRadius: 2 },
  swatchSq: { width: 10, height: 10, borderRadius: 2, borderWidth: 0.5, borderColor: '#2a2e38' },
  legendText: { color: colors.textMuted, fontFamily: fonts.oswaldMedium, fontSize: 10, letterSpacing: 0.8 },
});
