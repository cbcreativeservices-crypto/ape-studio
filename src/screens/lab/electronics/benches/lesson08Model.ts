/**
 * Electronics Workbench lab, Lesson 8 (potentiometers and loading): the PURE
 * half of the bench. Settings → which of the lesson's states are true, the
 * readouts, the spoken summary and a plain-data SCENE the drawing draws with
 * no logic of its own. Node-loadable: no React, `.ts` on every relative
 * import, no random numbers, no clock, no timers.
 *
 * The lesson's model (data/lesson08.ts header): a 1 V test signal source,
 * SOURCE LOW = 0 Ω or 10 kΩ of its own, a 10 kΩ potentiometer (WIPER 0 to
 * 100 %, TAPER, FAULT), LOAD OPEN / 10 kΩ / 100 kΩ. VIEW DIRECT wires the
 * source straight to the load (engine/loading.ts sourceIntoLoad); WITH POT the
 * wiper feeds the load (loading.ts potOutput, dirty spots from seed 1). No
 * POWER key: the test signal always runs. OPEN WIPER: no load = the output
 * floats (no reading, never 0 V); a load fitted = the load holds it at 0 V.
 * WITH POT, FAULT NONE away from the three named settings: the general state
 * e08_pot_turning (rule E2: a lock is never the answer to a missing state).
 *
 * THE DRAWING (pass 2). Every panel is built here as plain data, so the test
 * can lay it out (art/schematic geometry, art/panels geometry) and the `.tsx`
 * only hands it to the kit:
 *   • the schematic (a kit Sheet): the source, RS, the potentiometer turned
 *     upright (its 0 V end at the bottom, the source end at the top, the wiper
 *     on the right), RL hanging from the OUT line, REF on the return. A lost
 *     wiper contact (OPEN WIPER, or DIRTY WIPER inside a dirty spot) is the
 *     wiper's lead drawn as a BROKEN wire (the kit's gap with two red ticks):
 *     the kit's pot symbol cannot lift its wiper, and the broken lead is what
 *     the fault does to the circuit. No special track drawing is needed;
 *   • the taper graph (WITH POT): both taper curves (LINEAR solid, LOG
 *     dashed), the marker at WIPER, and the DIRTY WIPER spots as shaded bands
 *     along the WIPER axis (the kit's GraphPanel bands): where along the turn
 *     the wiper loses contact.
 *
 * Every number comes from the engines; this file only picks engine inputs from
 * the settings and formats with engine/fmt.ts.
 */
import type { BezelItem } from '../../rack/rackTypes';
import type { ElectronicsLessonDef } from '../labTypes';
import { num, pick, type BenchValues, type DockControl } from '../bench/benchTypes.ts';
import { NO_READING, fmtAmps, fmtDb, fmtOhms, fmtRatio, fmtVolts, sig } from '../engine/fmt.ts';
import { potOutput, sourceIntoLoad, taperFraction, type PotFault, type PotOut, type Taper } from '../engine/loading.ts';
import { linAxis, type AxisSpec, type Ink } from '../art/panels/geometry.ts';
import type { Sheet, SheetPart, SheetTag, SheetWire } from '../art/schematic/sheet.ts';

/* ── shared helpers for this group's models (Lessons 8 to 10) ─────────────── */

// fmt.ts rounds before it picks the unit (lead's fix 2026-12-14 23:50), so the readouts call it directly.
export const volts = (x: number): string => fmtVolts(x);
export const amps = (x: number): string => fmtAmps(x);
/** A current on a bench whose currents are all in microamps (Lesson 9's I, Lesson 10's transformer): zero reads "0 µA". */
export const microAmps = (x: number): string => fmtAmps(x, 4, 'µA');
export const ohms = (x: number): string => fmtOhms(x);

const UNIT_WORDS: readonly [string, string][] = [
  ['µV', 'microvolts'], ['mV', 'millivolts'], ['V', 'volts'],
  ['µA', 'microamps'], ['mA', 'milliamps'], ['A', 'amps'],
  ['MΩ', 'megohms'], ['kΩ', 'kilohms'], ['Ω', 'ohms'],
  ['µW', 'microwatts'], ['mW', 'milliwatts'], ['W', 'watts'],
  ['kHz', 'kilohertz'], ['Hz', 'hertz'], ['µs', 'microseconds'], ['ms', 'milliseconds'], ['s', 'seconds'],
  ['µF', 'microfarads'], ['mH', 'millihenries'], ['dB', 'decibels'], ['%', 'percent'],
];

/** A readout as it is read aloud: units in words, the minus sign as "minus", the no-reading mark as words. */
export function spoken(text: string): string {
  if (text === NO_READING) return 'no reading';
  let s = text.replace(/−/g, 'minus ');
  for (const [u, w] of UNIT_WORDS) s = s.replace(new RegExp(`(\\d) ${u}(?![A-Za-zΩ])`, 'g'), `$1 ${w}`);
  // "1 volt", "1 kilohm": exactly one takes the singular
  return s.replace(/(?<![\d.])1 (\w+?)(ies|s)\b/g, (_m, stem: string, end: string) => `1 ${stem}${end === 'ies' ? 'y' : ''}`);
}

/** Whole percent for the WIPER lane and the drawing. */
export const pct = (x: number): string => (Number.isFinite(x) ? `${sig(Math.round(x))} %` : NO_READING);

/** A state's caption from the lesson data (a lock that says the same thing as a refusal state uses its words). */
export function captionOf(lesson: ElectronicsLessonDef, id: string): string {
  const ia = lesson.interaction;
  const s = ia.kind === 'simulator' ? ia.states.find((x) => x.id === id) : undefined;
  if (!s) throw new Error(`no state ${id} in lesson ${lesson.num}`);
  return s.caption;
}

/** A GraphPanel's content (art/panels GraphPanel props without the size). */
export type GraphSpec = {
  x: AxisSpec;
  y: AxisSpec;
  curves: readonly { id: string; label: string; points: readonly { x: number; y: number }[]; ink: Ink; dashed?: boolean }[];
  marker?: { x: number; y: number; label: string };
  bands?: readonly { x0: number; x1: number; label: string }[];
  /** Draw each band again over the plot, evenly shaded and with both edges lined, as its KEY swatch shows it (the
   *  kit's alternating shade is too faint on a phone for narrow bands; FX3, WK-B-8-01). */
  bandEdges?: true;
  title?: string;
};
/** A ScopePanel's content (art/panels ScopePanel props without the size). Samples are evenly spaced over the
 *  screen's 10 divisions (renderWave's spacing). */
export type ScopeSpec = {
  traces: readonly { id: string; label: string; samples: readonly number[]; voltsPerDiv: number; zeroDiv: number; ink: Ink; dashed?: boolean }[];
  timePerDiv: number;
  caption?: string;
  note?: string;
};

type PlanBase = {
  id: string;
  /** Share of the drawing's height. */
  flex: number;
  /** The least height (dp at text scale 1) at which this panel's content has no clash at 359 wide (the test proves it). */
  minH: number;
  /** The guide's local name for this panel (`ew.NN.<anchor>`). */
  anchor?: string;
};
/** A panel the drawing half builds: the kit it uses and its full content. */
export type PanelPlan =
  | (PlanBase & { art: 'schematic'; sheet: Sheet })
  | (PlanBase & { art: 'graph'; graph: GraphSpec })
  | (PlanBase & { art: 'scope'; scope: ScopeSpec });

/** Each panel's TRUE least height (dp at text scale 1; EW width ruling 2026-12-15): from this height up to 300 its
 *  content, at every setting of its lesson, has no label clash on a 338-wide panel (a 360 dp phone) nor on a
 *  353-wide one (a 375 dp phone), and one dp less clashes. FULL SCREEN at text scale 1.6 (338 × 1.6 wide, the
 *  height × 1.6) is clean too. The test rescans every value. */
export const MIN_H_C1 = {
  8: { schematic: 108, graph: 101 },
  9: { schematic: 100, graph: 101, scope: 65 },
  10: { schematic: 74, scope: 65 },
} as const;
/** How the drawing's height is shared (BenchStage): the schematic keeps its least height plus a little, and the
 *  graph or scope below it gets the rest (at 338 × 255 and 353 × 255 a graph's plot and a scope's screen are at
 *  least 70 dp tall; the test holds it). */
export const FLEX_C1 = { schematic: 1, lower: 1.5 } as const;

/** The result every model in this group returns. */
export type ModelOut<S> = { states: string[]; refused?: boolean; bezel: BezelItem[]; summary: string; keyHere?: boolean[]; scene: S };

/** A trace for a small graph: x and y in real units, with the axis ranges to draw. */
export type Trace = { x: readonly number[]; y: readonly number[]; xMin: number; xMax: number; yMin: number; yMax: number };

/* ── Lesson 8 ─────────────────────────────────────────────────────────────── */

export const SOURCE_V_08 = 1;
export const POT_OHMS_08 = 10_000;
export const DIRTY_SEED_08 = 1;
const SOURCE_OHMS: Readonly<Record<string, number>> = { low: 0, r10k: 10_000 };
const LOAD_OHMS: Readonly<Record<string, number | null>> = { open: null, r10k: 10_000, r100k: 100_000 };

export const START_08: BenchValues = { view: 'pot', source: 'low', load: 'open', wiper: 100, taper: 'linear', fault: 'none' };

const potOnly = (what: string) => (v: BenchValues): string | null =>
  pick(v, 'view') === 'direct' ? `${what} works only WITH POT. Tap VIEW and pick WITH POT first.` : null;

export const CONTROLS_08: readonly DockControl[] = [
  {
    id: 'view',
    kind: 'keys',
    circuit: true,
    options: [
      { id: 'pot', label: 'WITH POT' },
      { id: 'direct', label: 'DIRECT' },
    ],
  },
  {
    id: 'source',
    kind: 'keys',
    circuit: true,
    options: [
      { id: 'low', label: 'LOW' },
      { id: 'r10k', label: '10 kΩ' },
    ],
  },
  {
    id: 'load',
    kind: 'keys',
    circuit: true,
    options: [
      { id: 'open', label: 'OPEN' },
      { id: 'r10k', label: '10 kΩ' },
      { id: 'r100k', label: '100 kΩ' },
    ],
  },
  { id: 'wiper', kind: 'slider', min: 0, max: 100, steps: 101, format: pct, lockedWhen: potOnly('WIPER') },
  {
    id: 'taper',
    kind: 'keys',
    circuit: true,
    lockedWhen: potOnly('TAPER'),
    options: [
      { id: 'linear', label: 'LINEAR' },
      { id: 'log', label: 'LOG' },
    ],
  },
  {
    id: 'fault',
    kind: 'keys',
    circuit: true,
    lockedWhen: potOnly('FAULT'),
    options: [
      { id: 'none', label: 'NONE' },
      { id: 'open_wiper', label: 'OPEN WIPER' },
      { id: 'dirty_wiper', label: 'DIRTY WIPER' },
    ],
  },
];

/** The local names of the panels the lesson's tour and guide point at. */
export const ANCHORS_08: readonly string[] = ['drawing'];

/** The KEY's lines (data/lesson08.ts figure.key), by what each names. */
export const KEY_08 = { source: 0, rs: 1, pot: 2, rl: 3, out: 4, ref: 5, linear: 6, log: 7, broken: 8, dirty: 9, dot: 10 } as const;
const KEY_LINES_08 = 11;

export type Scene08 = {
  view: 'pot' | 'direct';
  /** Top to bottom: the schematic (the guide's `drawing`), then the taper graph WITH POT only. */
  panels: readonly PanelPlan[];
  /** The circle-with-a-wave source and its value label ("1 V"). */
  source: { label: string };
  /** RS, the source's own output resistance, always drawn, with its value ("0 Ω" for SOURCE LOW). */
  rs: { ohms: number; label: string };
  /** WITH POT: the 10 kΩ track and its wiper; null in VIEW DIRECT (the potentiometer is out of the drawing). */
  pot: null | {
    totalLabel: string;
    /** where the wiper arrow sits along the track: 0 = the 0 V end, 100 = the source end */
    wiperPct: number;
    wiperLabel: string;
    taper: Taper;
    /** the two legs of the track for this TAPER and WIPER: source end to wiper, wiper to 0 V */
    upperLabel: string;
    lowerLabel: string;
    fault: PotFault;
    /** false with OPEN WIPER, or with DIRTY WIPER inside a dropout spot: the wiper's lead is drawn broken */
    wiperTouching: boolean;
    /** DIRTY WIPER: the dirty spots along the track, in percent of the turn (empty otherwise) */
    dropoutSpotsPct: readonly { from: number; to: number }[];
  };
  /** RL; `open` = nothing connected: draw the OUT terminal with no part across it. */
  load: { open: true } | { open: false; ohms: number; label: string };
  /** The OUT point: what the readout says there, and whether it floats (connected to nothing). */
  out: { reading: string; floating: boolean; heldAtZero: boolean };
  reference: { label: string };
};

type Readout = { out: string; ratio: string; level: string; why: string | null; ratioN: number | null; floating: boolean; heldAtZero: boolean };

function readPot(o: PotOut | null | undefined): Readout {
  if (!o) return { out: NO_READING, ratio: NO_READING, level: NO_READING, why: 'no reading', ratioN: null, floating: false, heldAtZero: false };
  if (o.kind === 'floating') return { out: NO_READING, ratio: NO_READING, level: NO_READING, why: 'no reading: the output is connected to nothing', ratioN: null, floating: true, heldAtZero: false };
  if (o.kind === 'dropout') return { out: NO_READING, ratio: NO_READING, level: NO_READING, why: 'no reading: the wiper has lost contact at this position', ratioN: null, floating: true, heldAtZero: false };
  return {
    out: volts(o.ratio * SOURCE_V_08),
    ratio: fmtRatio(o.ratio),
    level: o.db === null ? NO_READING : fmtDb(o.db),
    why: o.db === null ? 'no reading: no signal reaches the output' : null,
    ratioN: o.ratio,
    floating: false,
    heldAtZero: o.ratio === 0,
  };
}

const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;

function taperPoints(taper: Taper): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i <= 100; i++) {
    const f = taperFraction(taper, i / 100);
    out.push({ x: i, y: f.ok ? f.fraction : 0 });
  }
  return out;
}
const CURVES_08 = { linear: taperPoints('linear'), log: taperPoints('log') } as const;
/** The taper graph's axes (made once: the same settings give the same scene). */
const X_WIPER_08 = linAxis(0, 100, [0, 25, 50, 75, 100], 'WIPER (%)');
// The y axis is the share of the track's RESISTANCE below the wiper (the taper itself; the share of the track's
// length is WIPER, the x axis: FX3, EX2-A-003). It equals RATIO only with SOURCE LOW and LOAD OPEN, so it is not
// titled RATIO (FX3, EX-C-001: SOURCE 10 kΩ, WIPER 100 % reads RATIO 0.5 with the dot at 1). The curves and the dot
// stay a share (0 to 1); each tick prints that share of the 10 kΩ track in ohms, so no number on the axis is bare
// (FX3 round 5, WK3-B-8-01: "0.5" was read as 0.5 Ω).
const Y_RATIO_08 = linAxis(0, 1, [0, 0.25, 0.5, 0.75, 1], 'RESISTANCE BELOW WIPER', (v) => ohms(v * POT_OHMS_08));

/* ── the schematic (grid units; see art/schematic/sheet.ts for the pin table) ── */

/** Where each part sits. The pot is turned 270°: pin a (its 0 V end) at the bottom, b (the source end) at the top,
 *  the wiper w on the right; the kit's `wiper` runs 0 (at a) to 1 (at b), so WIPER % ÷ 100 puts it where the
 *  lesson says. */
const AT_08 = {
  src: { x: 1, y: 3 },
  rs: { x: 3, y: 1 },
  pot: { x: 6, y: 3 },
  rl: { x: 9, y: 4 },
  out: { x: 11, y: 3 },
  ref: { x: 4, y: 6 },
} as const;
const SHEET_08 = { cols: 12, rows: 7 } as const;

export function sheet08(s: Pick<Scene08, 'view' | 'source' | 'rs' | 'pot' | 'load' | 'out' | 'reference'>): Sheet {
  const parts: SheetPart[] = [
    { id: 'src', kind: 'source_ac', at: AT_08.src, value: s.source.label },
    { id: 'rs', kind: 'resistor', at: AT_08.rs, name: 'RS', value: s.rs.label },
    { id: 'out', kind: 'terminal', at: AT_08.out, name: 'OUT' },
    { id: 'ref', kind: 'reference', at: AT_08.ref },
  ];
  const wires: SheetWire[] = [{ id: 'w_src', net: 'src', pts: [{ x: 1, y: 2 }, { x: 1, y: 1 }, { x: 2, y: 1 }] }];
  const loadOn = !s.load.open;
  if (s.load.open === false) parts.push({ id: 'rl', kind: 'resistor', at: AT_08.rl, rot: 90, name: 'RL', value: s.load.label });
  if (s.pot) {
    parts.push({ id: 'pot', kind: 'pot', at: AT_08.pot, rot: 270, value: s.pot.totalLabel, wiper: s.pot.wiperPct / 100 });
    wires.push(
      { id: 'w_top', net: 'top', pts: [{ x: 4, y: 1 }, { x: 6, y: 1 }, { x: 6, y: 2 }] },
      { id: 'w_wiper', net: 'out', pts: [{ x: 7, y: 3 }, { x: 8, y: 3 }], ...(s.pot.wiperTouching ? null : { look: 'broken' as const }) },
      { id: 'w_out', net: 'out', pts: [{ x: 8, y: 3 }, { x: 11, y: 3 }] },
      { id: 'w_pot0', net: 'ref', pts: [{ x: 6, y: 4 }, { x: 6, y: 5 }] },
    );
  } else {
    wires.push({ id: 'w_out', net: 'out', pts: [{ x: 4, y: 1 }, { x: 6, y: 1 }, { x: 6, y: 3 }, { x: 11, y: 3 }] });
  }
  // the return: from the source's − side along the bottom to the furthest part on it
  const retEnd = loadOn ? 9 : s.pot ? 6 : AT_08.ref.x;
  wires.push({ id: 'w_ret', net: 'ref', pts: [{ x: 1, y: 4 }, { x: 1, y: 5 }, { x: retEnd, y: 5 }] });
  const tags: SheetTag[] = [{ at: { x: 2.5, y: 5 }, text: s.reference.label, kind: 'volts', side: 'below' }];
  if (s.out.reading !== NO_READING) tags.push({ at: { x: 10, y: 3 }, text: s.out.reading, kind: 'volts', side: 'above' });
  return { ...SHEET_08, parts, wires, tags };
}

export function model08(v: BenchValues): ModelOut<Scene08> {
  const view = pick(v, 'view') === 'direct' ? 'direct' : 'pot';
  const srcId = pick(v, 'source');
  const loadId = pick(v, 'load');
  const rs = SOURCE_OHMS[srcId] ?? Number.NaN;
  const rl = loadId in LOAD_OHMS ? LOAD_OHMS[loadId]! : Number.NaN;
  const wiper = num(v, 'wiper');
  const taper = pick(v, 'taper') as Taper;
  const fault = pick(v, 'fault') as PotFault;
  const loadOpen = rl === null;

  const states: string[] = [];
  let rd: Readout;
  let potScene: Scene08['pot'] = null;
  let graph: GraphSpec | null = null;

  if (view === 'direct') {
    const r = sourceIntoLoad(loadOpen ? { sourceOhms: rs, open: true, openCircuitVolts: SOURCE_V_08 } : { sourceOhms: rs, loadOhms: rl as number, openCircuitVolts: SOURCE_V_08 });
    rd = r.ok
      ? { out: volts(r.loadedVolts ?? r.ratio * SOURCE_V_08), ratio: fmtRatio(r.ratio), level: r.db === null ? NO_READING : fmtDb(r.db), why: null, ratioN: r.ratio, floating: false, heldAtZero: false }
      : readPot(null);
    if (r.ok) {
      if (loadOpen) states.push('e08_direct_open');
      else if (srcId === 'low') states.push('e08_direct_low_source');
      else if (srcId === 'r10k' && loadId === 'r10k') states.push('e08_matching');
      else if (srcId === 'r10k' && loadId === 'r100k') states.push('e08_bridging');
    }
  } else {
    const p = potOutput({
      totalOhms: POT_OHMS_08,
      position: wiper / 100,
      taper,
      sourceOhms: rs,
      fault,
      seed: DIRTY_SEED_08,
      ...(loadOpen ? {} : { loadOhms: rl as number }),
    });
    if (p.ok) {
      const out = loadOpen ? p.unloaded : p.loaded;
      rd = readPot(out);
      const spots = p.dropoutSpots.map((s) => ({ from: s.from * 100, to: s.to * 100 }));
      const touching = fault !== 'open_wiper' && !(fault === 'dirty_wiper' && p.unloaded.kind === 'dropout');
      potScene = {
        totalLabel: ohms(POT_OHMS_08),
        wiperPct: wiper,
        wiperLabel: pct(wiper),
        taper,
        upperLabel: ohms(p.upperOhms),
        lowerLabel: ohms(p.lowerOhms),
        fault,
        wiperTouching: touching,
        dropoutSpotsPct: spots,
      };
      graph = {
        x: X_WIPER_08,
        y: Y_RATIO_08,
        curves: [
          { id: 'linear', label: 'LINEAR', points: CURVES_08.linear, ink: 'a' },
          { id: 'log', label: 'LOG', points: CURVES_08.log, ink: 'b', dashed: true },
        ],
        // The dot alone marks WIPER on the selected curve. Words beside it would need a header row of their own (both
        // curves end at the top right, where their end labels stack), and the graph needs that row for its plot.
        marker: { x: wiper, y: p.resistanceFraction, label: '' },
        ...(spots.length ? { bands: spots.map((s) => ({ x0: s.from, x1: s.to, label: 'DIRTY' })), bandEdges: true as const } : null),
      };
      // the lesson's states, most important first
      if (fault === 'open_wiper') states.push(loadOpen ? 'e08_open_wiper_unloaded' : 'e08_open_wiper_loaded');
      if (fault === 'dirty_wiper') states.push(touching ? 'e08_dirty_wiper' : 'e08_dirty_dropout');
      const level = out?.kind === 'level';
      const half = near(wiper, 50) && srcId === 'low' && fault !== 'open_wiper' && level;
      if (half && taper === 'linear' && loadOpen) states.push('e08_pot_linear_half');
      if (half && taper === 'log' && loadOpen) states.push('e08_pot_log_half');
      if (half && taper === 'linear' && loadId === 'r10k') states.push('e08_pot_loaded');
      // anywhere else on the turn: the general state, true at every WIPER setting
      if (!states.length) states.push('e08_pot_turning');
    } else {
      rd = readPot(null);
    }
  }

  const rsLabel = ohms(rs);
  const loadScene: Scene08['load'] = loadOpen ? { open: true } : { open: false, ohms: rl as number, label: ohms(rl as number) };
  const bezel: BezelItem[] = [
    { k: 'OUT', v: rd.out, vA11y: `${rd.why && rd.out === NO_READING ? rd.why : `${spoken(rd.out)} at the output`}` },
    { k: 'RATIO', v: rd.ratio, vA11y: `${rd.ratio === NO_READING ? 'no reading' : `${rd.ratio} of the 1 volt source`}` },
    { k: 'LEVEL', v: rd.level, vA11y: `${rd.level === NO_READING ? rd.why ?? 'no reading' : spoken(rd.level)}` },
  ];

  const loadWords = loadOpen ? 'no load (LOAD OPEN)' : `a ${ohms(rl as number)} load`;
  const srcWords = `the 1 V test signal source with its own resistance of ${rsLabel}`;
  const what =
    view === 'direct'
      ? `VIEW DIRECT: ${srcWords} is wired straight to the output, with ${loadWords}.`
      : `${srcWords[0]!.toUpperCase()}${srcWords.slice(1)} feeds the ${ohms(POT_OHMS_08)} potentiometer, wiper at ${pct(wiper)} on the ${taper === 'log' ? 'LOG' : 'LINEAR'} taper, with ${loadWords}.${
          fault === 'open_wiper' ? ' FAULT: OPEN WIPER, the wiper does not touch the track.' : fault === 'dirty_wiper' ? ` FAULT: DIRTY WIPER, the wiper ${potScene?.wiperTouching ? 'touches the track at this position' : 'loses contact at this position'}.` : ''
        }`;
  const reads =
    rd.out === NO_READING
      ? rd.floating
        ? 'OUT shows no reading: the output is connected to nothing.'
        : 'OUT shows no reading.'
      : `OUT reads ${rd.out}, RATIO reads ${rd.ratio} and LEVEL ${rd.level === NO_READING ? 'shows no reading' : `reads ${rd.level}`}.`;
  const summary = `${what} ${reads}`;

  const keyHere = new Array<boolean>(KEY_LINES_08).fill(true);
  if (view === 'direct') {
    keyHere[KEY_08.pot] = false;
    keyHere[KEY_08.linear] = false;
    keyHere[KEY_08.log] = false;
    keyHere[KEY_08.dot] = false;
  }
  if (loadOpen) keyHere[KEY_08.rl] = false;
  keyHere[KEY_08.broken] = !!potScene && !potScene.wiperTouching;
  keyHere[KEY_08.dirty] = !!potScene && potScene.dropoutSpotsPct.length > 0;

  const base = {
    view,
    source: { label: volts(SOURCE_V_08) },
    rs: { ohms: rs, label: rsLabel },
    pot: potScene,
    load: loadScene,
    out: { reading: rd.out, floating: rd.floating, heldAtZero: rd.heldAtZero },
    reference: { label: volts(0) },
  } as const;
  const sheet = sheet08(base);
  const panels: PanelPlan[] = graph
    ? [
        { id: 'circuit', art: 'schematic', flex: FLEX_C1.schematic, minH: MIN_H_C1[8].schematic, anchor: 'drawing', sheet },
        { id: 'taper', art: 'graph', flex: FLEX_C1.lower, minH: MIN_H_C1[8].graph, graph },
      ]
    : [{ id: 'circuit', art: 'schematic', flex: FLEX_C1.schematic, minH: MIN_H_C1[8].schematic, anchor: 'drawing', sheet }];

  return { states, bezel, summary, keyHere, scene: { ...base, panels } };
}
