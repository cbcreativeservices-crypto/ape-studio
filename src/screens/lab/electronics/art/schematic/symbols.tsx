/**
 * Electronics Workbench lab: THE SCHEMATIC SYMBOLS (charter §2 layer 3). Skia only, no words (every word is an
 * RN Text laid over the canvas by SchematicPanel with Lbl).
 *
 *   One component per PartKind (SYMBOL[kind]), drawn in GRID UNITS in the part's own frame, so a Group's
 *   transform places, turns, mirrors and scales it. The shapes come from geometry.ts glyphOf (pure, tested:
 *   every point inside the part's body boxes); this file only colors and strokes them.
 *   US symbols (default E8): zigzag resistor, flat and curved plates for a polarized capacitor (+ at the flat
 *   one), loops for an inductor, triangle and bar for a diode (two light arrows for an LED), a triangle op-amp
 *   with + and − inputs, a circle with + and − for a DC source, a circle with a sine for an AC source, a stem and
 *   open triangle for the reference point (labeled REF by the panel: the circuit's 0 V point, not earth).
 *   + and − marks and an AC source's sine stay UPRIGHT whatever the part's turn.
 *
 *   Every look also has a cue that is not color: 'dim' is faded; 'fault' gets a ✕ badge; 'over' a heat mark (the
 *   caller adds its words, OVER RATING, as a tag); 'lit' rays and a halo on an LED or lamp; 'off' an unlit grey.
 *
 *   PartAt, ProbeGlyph, FaultBadge, HeatMark: the placed pieces SchematicPanel draws.
 *   keySwatch(name): the KEY's symbol for every kind and for the wire marks, in the key's 24 × 12 box.
 *
 * Static: no animation, no timers.
 */
import type { ReactNode } from 'react';
import { Circle, DashPathEffect, Group, Line, Path, Rect, type SkPath, vec } from '@shopify/react-native-skia';
import { Chevron, INK, mk } from '../../../grounding/art/sharedB/parts';
import type { KeyCell } from '../../bench/benchTypes';
import { PROBE, glyphOf, type Glyph, type ProbeLayout } from './geometry';
import { PART_KINDS, localRects, rectToSheet, unionRects, type PartKind, type ProbeLead, type SheetPart } from './sheet';

/* ── inks ────────────────────────────────────────────────────────────────── */

export const SCH = {
  /** symbol strokes, by look */
  ink: INK.print,
  off: INK.steel,
  fault: INK.orange,
  over: INK.red,
  /** the dark inside of a body (it hides nothing: wires never run under a part) */
  body: '#15171c',
  glass: INK.glass,
  /** a test point's flag (a neutral tint: amber means caution in this lab) */
  flag: INK.shield,
  lit: INK.amber,
  glow: 'rgba(255,198,77,0.26)',
  postRed: '#e0483c',
  postBlack: '#26282e',
  /** wires */
  wire: '#b4b9c3',
  wireLive: '#f4f6fb',
  wireGlow: 'rgba(111,168,255,0.24)',
  wireDim: '#5c606a',
  missing: INK.amber,
  broken: INK.red,
  dot: '#d7dae0',
  /** current chevrons and current words (neutral blue: a reading within range) */
  current: INK.blue,
  /** node-voltage words (lavender, so a voltage never reads as a current; the unit V says it too) */
  volts: '#c4b5ff',
  frame: '#6e7280',
} as const;

const PATHS = new Map<string, SkPath>();
/** One Skia path per path string, made on first use (never at module load) and kept. */
export function pathOf(d: string): SkPath {
  let p = PATHS.get(d);
  if (!p) {
    if (PATHS.size > 600) PATHS.clear();
    p = mk(d);
    PATHS.set(d, p);
  }
  return p;
}

/* ── one glyph ───────────────────────────────────────────────────────────── */

export type SymbolProps = {
  part: SheetPart;
  /** Body stroke width in GRID UNITS (the panel passes px ÷ scale). */
  sw: number;
  /** The pins a wire reaches (a block draws its top / bottom leads only when wired). */
  used?: ReadonlySet<string>;
};

const inkOf = (p: SheetPart): string => (p.look === 'over' ? SCH.over : p.look === 'fault' ? SCH.fault : p.look === 'off' ? SCH.off : SCH.ink);

function Upright({ x, y, rot, mirror, children }: { x: number; y: number; rot: number; mirror: boolean; children: ReactNode }) {
  // The parent turns by `rot` and may mirror: undo both round (x, y), so the mark reads upright.
  return <Group transform={[{ translateX: x }, { translateY: y }, { scaleX: mirror ? -1 : 1 }, { rotate: (-rot * Math.PI) / 180 }]}>{children}</Group>;
}

function GlyphView({ g, part, sw }: { g: Glyph; part: SheetPart; sw: number }) {
  const ink = inkOf(part);
  const lit = part.look === 'lit';
  const rot = part.rot ?? 0;
  const mirror = !!part.flip && part.kind !== 'opamp';
  const ringFill: Record<string, string> = { body: SCH.body, hollow: SCH.glass, ink, red: SCH.postRed, black: SCH.postBlack, glow: SCH.glow };
  return (
    <Group>
      {g.rings
        .filter((r) => r.tone === 'glow')
        .map((r, i) => (
          <Circle key={`g${i}`} cx={r.x} cy={r.y} r={r.r + sw * 1.6} color={SCH.glow} />
        ))}
      {g.fills.map((fl, i) => (
        <Path key={`f${i}`} path={pathOf(fl.d)} color={fl.tone === 'flag' ? SCH.flag : SCH.body} />
      ))}
      {g.rings
        .filter((r) => r.tone !== 'glow')
        .map((r, i) => (
          <Group key={`r${i}`}>
            <Circle cx={r.x} cy={r.y} r={r.r} color={ringFill[r.tone]} />
            {r.tone !== 'ink' ? <Circle cx={r.x} cy={r.y} r={r.r} style="stroke" strokeWidth={r.r < 0.2 ? sw * 0.8 : sw} color={r.tone === 'red' ? SCH.postRed : ink} /> : null}
          </Group>
        ))}
      {g.lines ? <Path path={pathOf(g.lines)} style="stroke" strokeWidth={sw} strokeJoin="round" strokeCap="round" color={ink} /> : null}
      {g.heavy ? <Path path={pathOf(g.heavy)} style="stroke" strokeWidth={sw * 1.4} strokeJoin="round" strokeCap="round" color={ink} /> : null}
      {g.thin ? <Path path={pathOf(g.thin)} style="stroke" strokeWidth={sw * 0.7} strokeJoin="round" strokeCap="round" color={lit ? SCH.lit : ink} /> : null}
      {g.heads ? <Path path={pathOf(g.heads)} color={lit && part.kind === 'led' ? SCH.lit : ink} /> : null}
      {g.dashed ? (
        <Path path={pathOf(g.dashed)} style="stroke" strokeWidth={sw * 0.8} strokeCap="butt" color={SCH.off}>
          <DashPathEffect intervals={[sw * 2.2, sw * 1.8]} />
        </Path>
      ) : null}
      {g.rays ? <Path path={pathOf(g.rays)} style="stroke" strokeWidth={sw * 0.8} strokeCap="round" color={SCH.lit} /> : null}
      {g.marks.map((m, i) => (
        <Upright key={`m${i}`} x={m.x} y={m.y} rot={rot} mirror={mirror}>
          <Path path={pathOf(m.sign === '+' ? `M${-m.size} 0 L${m.size} 0 M0 ${-m.size} L0 ${m.size}` : `M${-m.size} 0 L${m.size} 0`)} style="stroke" strokeWidth={sw * 0.8} strokeCap="butt" color={ink} />
        </Upright>
      ))}
      {g.upright.map((u, i) => (
        <Upright key={`u${i}`} x={u.x} y={u.y} rot={rot} mirror={mirror}>
          <Path path={pathOf(u.d)} style="stroke" strokeWidth={sw * 0.85} strokeCap="round" color={ink} />
        </Upright>
      ))}
    </Group>
  );
}

/* ── one component per kind ──────────────────────────────────────────────── */

function draw(props: SymbolProps) {
  return <GlyphView g={glyphOf(props.part, props.used)} part={props.part} sw={props.sw} />;
}

export const Resistor = (p: SymbolProps) => draw(p);
export const Potentiometer = (p: SymbolProps) => draw(p);
export const Capacitor = (p: SymbolProps) => draw(p);
export const PolarCapacitor = (p: SymbolProps) => draw(p);
export const Inductor = (p: SymbolProps) => draw(p);
export const Transformer = (p: SymbolProps) => draw(p);
export const Diode = (p: SymbolProps) => draw(p);
export const LedSymbol = (p: SymbolProps) => draw(p);
export const Npn = (p: SymbolProps) => draw(p);
export const MosfetN = (p: SymbolProps) => draw(p);
export const OpAmp = (p: SymbolProps) => draw(p);
export const DcSource = (p: SymbolProps) => draw(p);
export const AcSource = (p: SymbolProps) => draw(p);
export const BenchSupply = (p: SymbolProps) => draw(p);
export const SwitchSymbol = (p: SymbolProps) => draw(p);
export const Lamp = (p: SymbolProps) => draw(p);
export const Reference = (p: SymbolProps) => draw(p);
export const TestPoint = (p: SymbolProps) => draw(p);
export const Meter = (p: SymbolProps) => draw(p);
export const BlockSymbol = (p: SymbolProps) => draw(p);
export const Regulator = (p: SymbolProps) => draw(p);
export const OpenBreak = (p: SymbolProps) => draw(p);
export const LinkSymbol = (p: SymbolProps) => draw(p);
export const Terminal = (p: SymbolProps) => draw(p);

export const SYMBOL: { readonly [K in PartKind]: (p: SymbolProps) => ReactNode } = {
  resistor: Resistor,
  pot: Potentiometer,
  capacitor: Capacitor,
  capacitor_polar: PolarCapacitor,
  inductor: Inductor,
  transformer: Transformer,
  diode: Diode,
  led: LedSymbol,
  npn: Npn,
  mosfet_n: MosfetN,
  opamp: OpAmp,
  source_dc: DcSource,
  source_ac: AcSource,
  supply: BenchSupply,
  switch: SwitchSymbol,
  lamp: Lamp,
  reference: Reference,
  test_point: TestPoint,
  meter: Meter,
  block: BlockSymbol,
  regulator: Regulator,
  open: OpenBreak,
  link: LinkSymbol,
  terminal: Terminal,
};

/** A part placed on screen: its center (x, y) px, `s` px per grid step, stroke `swPx` px. */
export function PartAt({ part, x, y, s, swPx, used }: { part: SheetPart; x: number; y: number; s: number; swPx: number; used?: ReadonlySet<string> }) {
  const Sym = SYMBOL[part.kind];
  const mirror = !!part.flip && part.kind !== 'opamp';
  return (
    <Group opacity={part.look === 'dim' ? 0.38 : 1} transform={[{ translateX: x }, { translateY: y }, { rotate: ((part.rot ?? 0) * Math.PI) / 180 }, { scaleX: mirror ? -1 : 1 }, { scale: s }]}>
      <Sym part={part} sw={swPx / s} used={used} />
    </Group>
  );
}

/* ── placed marks in screen px ───────────────────────────────────────────── */

/** The 'fault' badge: a red disc with a dark ✕, radius r px. */
export function FaultBadge({ x, y, r }: { x: number; y: number; r: number }) {
  const k = r * 0.45;
  return (
    <Group>
      <Circle cx={x} cy={y} r={r + 1} color={SCH.glass} />
      <Circle cx={x} cy={y} r={r} color={INK.red} />
      <Path path={pathOf(`M${x - k} ${y - k} L${x + k} ${y + k} M${x + k} ${y - k} L${x - k} ${y + k}`)} style="stroke" strokeWidth={Math.max(1.2, r * 0.32)} strokeCap="round" color={SCH.glass} />
    </Group>
  );
}

/** The 'over' heat mark: three rising wavy strokes, w × h px centered on (x, y). */
export function HeatMark({ x, y, w, h, sw }: { x: number; y: number; w: number; h: number; sw: number }) {
  let d = '';
  for (let i = 0; i < 3; i++) {
    const cx = x - w / 2 + (w * (i + 0.5)) / 3;
    const y0 = y + h / 2;
    const q = h / 4;
    d += `M${cx} ${y0} Q${cx - w / 9} ${y0 - q} ${cx} ${y0 - 2 * q} Q${cx + w / 9} ${y0 - 3 * q} ${cx} ${y - h / 2} `;
  }
  return <Path path={pathOf(d.trim())} style="stroke" strokeWidth={sw} strokeCap="round" color={SCH.over} />;
}

const LEAD_INK: Record<ProbeLead, string> = { red: SCH.postRed, black: '#2b2d33', clip: '#c3c8d2', scope: '#3a3d44' };
/** The words' color for each lead (SchematicPanel prints the word). */
export const LEAD_WORD_INK: Record<ProbeLead, string> = { red: '#ff8a80', black: '#c3c8d2', clip: '#c3c8d2', scope: '#ffd75e' };

/**
 * A meter lead or scope probe touching a point (screen px): RED and BLACK leads are a needle and an insulated
 * handle; the scope probe a slim body with its channel ring and a hook tip; its reference CLIP a pair of jaws on
 * the point and a black boot.
 */
export function ProbeGlyph({ p, ts }: { p: ProbeLayout; ts: number }) {
  const { tip, needleEnd: a, end: b, dir: u, lead } = p;
  const wBody = PROBE.width * ts;
  const nx = -u.y;
  const ny = u.x;
  const body = (ink: string, rim: string) => (
    <Group>
      <Line p1={vec(a.x, a.y)} p2={vec(b.x, b.y)} color={rim} strokeWidth={wBody + 1.6 * ts} strokeCap="round" />
      <Line p1={vec(a.x, a.y)} p2={vec(b.x, b.y)} color={ink} strokeWidth={wBody} strokeCap="round" />
      <Line p1={vec(a.x + nx * wBody * 0.22, a.y + ny * wBody * 0.22)} p2={vec(b.x + nx * wBody * 0.22, b.y + ny * wBody * 0.22)} color="rgba(255,255,255,0.28)" strokeWidth={wBody * 0.2} strokeCap="round" />
    </Group>
  );
  if (lead === 'clip') {
    // jaws: two short blades opening from the point, then the boot
    const j = PROBE.needle * ts;
    const spread = 0.42;
    const j1 = { x: tip.x + (u.x * Math.cos(spread) - u.y * Math.sin(spread)) * j, y: tip.y + (u.x * Math.sin(spread) + u.y * Math.cos(spread)) * j };
    const j2 = { x: tip.x + (u.x * Math.cos(-spread) - u.y * Math.sin(-spread)) * j, y: tip.y + (u.x * Math.sin(-spread) + u.y * Math.cos(-spread)) * j };
    return (
      <Group>
        <Line p1={vec(tip.x, tip.y)} p2={vec(j1.x, j1.y)} color="#d7dae0" strokeWidth={1.6 * ts} strokeCap="round" />
        <Line p1={vec(tip.x, tip.y)} p2={vec(j2.x, j2.y)} color="#d7dae0" strokeWidth={1.6 * ts} strokeCap="round" />
        <Line p1={vec(j1.x, j1.y)} p2={vec(a.x, a.y)} color="#d7dae0" strokeWidth={1.2 * ts} strokeCap="round" />
        <Line p1={vec(j2.x, j2.y)} p2={vec(a.x, a.y)} color="#d7dae0" strokeWidth={1.2 * ts} strokeCap="round" />
        {body('#1d1f24', '#a6a8b0')}
      </Group>
    );
  }
  const needle = <Line p1={vec(tip.x, tip.y)} p2={vec(a.x, a.y)} color="#d7dae0" strokeWidth={1.3 * ts} strokeCap="round" />;
  if (lead === 'scope') {
    const r1 = { x: a.x + u.x * wBody * 0.9, y: a.y + u.y * wBody * 0.9 };
    return (
      <Group>
        <Circle cx={tip.x} cy={tip.y} r={1.9 * ts} style="stroke" strokeWidth={1.1 * ts} color="#d7dae0" />
        {needle}
        {body(LEAD_INK.scope, '#a6a8b0')}
        <Line p1={vec(a.x, a.y)} p2={vec(r1.x, r1.y)} color={LEAD_WORD_INK.scope} strokeWidth={wBody + 0.4 * ts} strokeCap="butt" />
      </Group>
    );
  }
  return (
    <Group>
      {needle}
      {body(LEAD_INK[lead], lead === 'black' ? '#a6a8b0' : '#0b0c0f')}
    </Group>
  );
}

/* ── the KEY's swatches (24 × 12 box) ────────────────────────────────────── */

/** Kinds drawn turned in the key so their long side lies along the 24 × 12 box. */
const KEY_TURN: Partial<Record<PartKind, 0 | 270>> = { source_dc: 270, source_ac: 270, meter: 270 };

function partSwatch(part: SheetPart): ReactNode {
  const b = unionRects(localRects(part).map((r) => rectToSheet(part, r)));
  const k = Math.min(22 / (b.x1 - b.x0), 10.5 / (b.y1 - b.y0));
  const cx = (b.x0 + b.x1) / 2;
  const cy = (b.y0 + b.y1) / 2;
  return <PartAt part={part} x={12 - cx * k} y={6 - cy * k} s={k} swPx={1.1} used={new Set(['top', 'bottom'])} />;
}

const line = (x0: number, y0: number, x1: number, y1: number, color: string, w: number) => <Line p1={vec(x0, y0)} p2={vec(x1, y1)} color={color} strokeWidth={w} strokeCap="round" />;

export type SwatchName =
  | PartKind
  | `meter:${string}`
  | 'wire'
  | 'wire_live'
  | 'wire_dim'
  | 'junction'
  | 'crossing'
  | 'current_arrow'
  | 'probe_red'
  | 'probe_black'
  | 'probe_clip'
  | 'probe_scope'
  | 'missing_wire'
  | 'broken_wire'
  | 'frame'
  | 'fault'
  | 'over'
  | 'lit'
  | 'switch_closed'
  | 'link_removed'
  | 'tag_volts'
  | 'tag_amps';

const probeSw = (lead: ProbeLead): ReactNode => {
  const tip = { x: 1.5, y: 6 };
  const a = { x: 1.5 + PROBE.needle * 0.55, y: 6 };
  const b = { x: 22.5, y: 6 };
  return <ProbeGlyph p={{ lead, tip, dir: { x: 1, y: 0 }, needleEnd: a, end: b, body: { x: 0, y: 0, w: 0, h: 0 }, word: '' }} ts={0.75} />;
};

/** The KEY cell for one thing the drawing shows: every part kind (as its symbol), `meter:V` (a meter with its
 *  letter), the wire marks, probes and looks. */
export function keySwatch(name: SwatchName): KeyCell {
  if (name.startsWith('meter:')) return { swatch: partSwatch({ id: 'key', kind: 'meter', at: { x: 0, y: 0 }, rot: 270 }), letter: name.slice(6), letterColor: INK.print };
  if ((PART_KINDS as readonly string[]).includes(name)) {
    const kind = name as PartKind;
    const part: SheetPart = { id: 'key', kind, at: { x: 0, y: 0 }, rot: KEY_TURN[kind] ?? 0, wiper: 0.5 };
    return { swatch: partSwatch(part) };
  }
  switch (name) {
    case 'switch_closed':
      return { swatch: partSwatch({ id: 'key', kind: 'switch', at: { x: 0, y: 0 }, closed: true }) };
    case 'link_removed':
      return { swatch: partSwatch({ id: 'key', kind: 'link', at: { x: 0, y: 0 }, closed: false }) };
    case 'lit':
      return { swatch: partSwatch({ id: 'key', kind: 'led', at: { x: 0, y: 0 }, look: 'lit' }) };
    case 'wire':
      return { swatch: <Group>{line(1, 6, 23, 6, SCH.glass, 3.6)}{line(1, 6, 23, 6, SCH.wire, 1.6)}</Group> };
    case 'wire_live':
      return { swatch: <Group>{line(1, 6, 23, 6, SCH.wireGlow, 4.4)}{line(1, 6, 23, 6, SCH.wireLive, 1.8)}</Group> };
    case 'wire_dim':
      return { swatch: line(1, 6, 23, 6, SCH.wireDim, 1.6) };
    case 'junction':
      return {
        swatch: (
          <Group>
            {line(1, 3, 23, 3, SCH.wire, 1.6)}
            {line(12, 3, 12, 11.5, SCH.wire, 1.6)}
            <Circle cx={12} cy={3} r={2.4} color={SCH.dot} />
          </Group>
        ),
      };
    case 'crossing':
      return {
        swatch: (
          <Group>
            {line(1, 6, 23, 6, SCH.wire, 1.6)}
            {line(12, 0.5, 12, 11.5, SCH.glass, 3.6)}
            {line(12, 0.5, 12, 11.5, SCH.wire, 1.6)}
          </Group>
        ),
      };
    case 'current_arrow':
      return {
        swatch: (
          <Group>
            {line(1, 6, 23, 6, SCH.wire, 1.4)}
            <Chevron x={8} y={6} a={0} color={SCH.current} k={0.95} />
            <Chevron x={17} y={6} a={0} color={SCH.current} k={0.95} />
          </Group>
        ),
      };
    case 'probe_red':
      return { swatch: probeSw('red') };
    case 'probe_black':
      return { swatch: probeSw('black') };
    case 'probe_clip':
      return { swatch: probeSw('clip') };
    case 'probe_scope':
      return { swatch: probeSw('scope') };
    case 'missing_wire':
      return {
        swatch: (
          <Path path={pathOf('M1 6 L23 6')} style="stroke" strokeWidth={1.6} strokeCap="butt" color={SCH.missing}>
            <DashPathEffect intervals={[3.2, 2.4]} />
          </Path>
        ),
      };
    case 'broken_wire':
      return {
        swatch: (
          <Group>
            {line(1, 6, 9.5, 6, SCH.wire, 1.6)}
            {line(14.5, 6, 23, 6, SCH.wire, 1.6)}
            {line(9.5, 3, 9.5, 9, SCH.broken, 1.3)}
            {line(14.5, 3, 14.5, 9, SCH.broken, 1.3)}
          </Group>
        ),
      };
    case 'frame':
      return {
        swatch: (
          <Rect x={1.5} y={1.5} width={21} height={9} style="stroke" strokeWidth={1} color={SCH.frame}>
            <DashPathEffect intervals={[2.6, 2]} />
          </Rect>
        ),
      };
    case 'fault':
      return { swatch: <FaultBadge x={12} y={6} r={4.6} /> };
    case 'over':
      return { swatch: <HeatMark x={12} y={6} w={11} h={10} sw={1.2} /> };
    case 'tag_volts':
      return { swatch: <Group />, letter: 'V', letterColor: SCH.volts };
    case 'tag_amps':
      return { swatch: <Group />, letter: 'mA', letterColor: SCH.current };
    default:
      return { swatch: <Group /> };
  }
}

/** Every name keySwatch draws a KEY cell for (each part kind, `meter:V`, the wire marks, probes and looks). */
export const SWATCH: readonly SwatchName[] = [
  ...PART_KINDS,
  'meter:V',
  'wire',
  'wire_live',
  'wire_dim',
  'junction',
  'crossing',
  'current_arrow',
  'probe_red',
  'probe_black',
  'probe_clip',
  'probe_scope',
  'missing_wire',
  'broken_wire',
  'frame',
  'fault',
  'over',
  'lit',
  'switch_closed',
  'link_removed',
  'tag_volts',
  'tag_amps',
];

/** The same list under its longer name. */
export const SWATCH_NAMES = SWATCH;
