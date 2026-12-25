/**
 * Electronics Workbench Lab: Lesson 19 "Circuit boards and part identification",
 * the bench MODEL (pure, node-loadable). Builder BENCH-E1 (TAG BENCHE1), 2026-12-14.
 *
 * Settings → which of the lesson's written states are true, the readouts, the
 * spoken summary, which KEY lines are in the drawing, and `Scene19`: the board
 * drawing as plain data. Every number comes from engine/board.ts (which solves
 * the board with network.ts, reads it with meter.ts and takes the gain from
 * opamp.ts); this file holds no formula of its own.
 *
 * STATES (lesson data, header "TASK DONE WHEN"):
 *   e19_ohms_refused  TOOL Ω with POWER ON (whichever was set last), first, `refused: true`.
 *   e19_a_found … e19_f_found  exactly at the header's TASK conditions.
 *   e19_return_c2     SHOW RETURN PATH with C2 selected, on a board that has C2 (not E).
 *   e19_return_open   SHOW RETURN PATH for a part whose loop a crack leaves open (board D, TP3): no loop is drawn.
 *   e19_good          BOARD C.
 *   e19_fault_search  any other board while its found state is not true (the general state the
 *                     lead's rule E2 asks for: its caption quotes no number), so `states` is never empty.
 *   BOARD is a `circuit` control, so its keys are locked while POWER is ON (the bench contract's lock);
 *   the lesson has no state for it.
 *
 * READOUTS (4): BOARD (the letter) · SPOT (where the tool reads) · the reading, keyed by
 * the tool (Ω / V DC / SCOPE; TOOL OFF shows OFF) · BOARD C (the good board's reading at the
 * same tool, spot and power, the bench's known-good comparison).
 */
import type { BezelItem } from '../../rack/rackTypes';
import type { Sheet } from '../art/schematic/sheet.ts';
import { isPowered, pick, type BenchValues, type DockControl } from '../bench/benchTypes.ts';
import {
  BOARD_H_MM,
  BOARD_IDS,
  BOARD_SPOTS,
  BOARD_TOOLS,
  BOARD_W_MM,
  BOARDS,
  BRIDGE_RECT_MM,
  CRACK_PTS_MM,
  CRACK_TRACE,
  DESIGN_TABLE,
  FOOTPRINT_SIZES,
  LABEL_PT,
  NET_WORDS,
  PAD_BY_ID,
  PARTS,
  PLANE_CLEARANCE_MM,
  PLANE_INSET_MM,
  PLANE_TIES,
  PLUS_MARKS,
  SPOT_PART,
  STAGE_PT_PER_MM,
  STAGE_SIGNAL_RMS_V,
  STAGE_SUPPLY_V,
  TRACES,
  U1_NOTCH,
  U1_PIN_LABELS,
  U1_PIN_MAP,
  VIAS,
  bandsOf,
  boardLit,
  boardReading,
  boardReturn,
  boardStage,
  designCircuit,
  electrolyticLeads,
  isFitted,
  listValueText,
  type BoardId,
  type BoardReading,
  type BoardReturn,
  type BoardSpot,
  type BoardTool,
  type DesignNet,
  type FaultKind,
  type FootprintKind,
  type Layer,
  type MmPt,
  type MmRect,
  type ScopeTrace19,
} from '../engine/board.ts';
import { NO_READING, fmtVolts } from '../engine/fmt.ts';
import type { Part } from '../engine/network.ts';
import { BAND_COLORS, type BandColor } from '../engine/resistors.ts';
import { DRAWING_MIN_H_19, STRIP_MIN_H_19, sheet19 } from './lesson19Layout.ts';
import { NARROW_PANEL_W, PHONE_PANEL_W } from '../art/panels/geometry.ts';

/* ── start and dock ───────────────────────────────────────────────────────── */

export const START_19: BenchValues = { select: 'r3', layer: 'top', show: 'board', board: 'c', tool: 'off', power: 'off' };

const LAYER_LOCK = 'SHOW is on SCHEMATIC, which has no copper layers. Pick BOARD or RETURN PATH under SHOW to see a layer.';

export const CONTROLS_19: readonly DockControl[] = [
  {
    id: 'select',
    kind: 'keys',
    options: [
      { id: 'r3', label: 'R3' },
      { id: 'c2', label: 'C2' },
      { id: 'c3', label: 'C3' },
      { id: 'u1', label: 'U1' },
      { id: 'tp3', label: 'TP3' },
    ],
  },
  {
    id: 'layer',
    kind: 'keys',
    options: [
      { id: 'top', label: 'TOP' },
      { id: 'bottom', label: 'BOTTOM' },
    ],
    lockedWhen: (v) => (pick(v, 'show') === 'schematic' ? LAYER_LOCK : null),
  },
  {
    id: 'show',
    kind: 'keys',
    options: [
      { id: 'board', label: 'BOARD' },
      { id: 'schematic', label: 'SCHEMATIC' },
      { id: 'return_path', label: 'RETURN PATH' },
    ],
  },
  {
    id: 'board',
    kind: 'keys',
    circuit: true,
    options: BOARD_IDS.map((b) => ({ id: b, label: BOARDS[b].letter })),
  },
  {
    id: 'tool',
    kind: 'keys',
    options: [
      { id: 'off', label: 'OFF' },
      { id: 'ohms', label: 'Ω' },
      { id: 'vdc', label: 'V DC' },
      { id: 'scope', label: 'SCOPE' },
    ],
  },
  {
    id: 'power',
    kind: 'keys',
    options: [
      { id: 'off', label: 'OFF' },
      { id: 'on', label: 'ON' },
    ],
  },
];

/** Panel names the lesson's tour and walkthrough point at that are not dock controls, readouts or the KEY. */
export const ANCHORS_19: readonly string[] = ['drawing'];

/** The bezel's three cells, relative widths: BOARD holds one letter; the tool's reading and BOARD C's hold up to
 *  "19.09 kΩ" and the sub line "CLEAN LINE" (test/electronicsBenchE1Pass2 proves each whole at 338 and 353 wide). */
export const BEZEL_FLEX_19 = { BOARD: 0.6, TOOL: 1, BOARD_C: 1 } as const;

/* ── the scene ────────────────────────────────────────────────────────────── */

/** The drawing's size rules in points, at text scale 1 (art/board/geometry.ts and lesson19Layout.ts use them):
 *  two panels, the DRAWING (board or schematic) over the instrument STRIP. The two least heights add up to 260
 *  (lesson19Layout.ts); BenchStage never squeezes a panel under its least height. */
export const STAGE_19 = {
  /** The two phone panel widths every layout is proved at (art/panels/geometry.ts; EW width ruling 2026-12-15):
   *  338 on a 360 dp phone (the narrowest, where the board's scale is least) and 353 on a 375 dp phone. */
  w: NARROW_PANEL_W,
  phoneW: PHONE_PANEL_W,
  drawingMinH: DRAWING_MIN_H_19,
  stripMinH: STRIP_MIN_H_19,
  /** The board's smallest scale (pt per mm) and the board's size (mm). */
  ptPerMm: STAGE_PT_PER_MM,
  boardMm: { w: BOARD_W_MM, h: BOARD_H_MM },
  /** Every printed name is at least this size (pt). */
  labelPt: LABEL_PT,
} as const;

export type ScenePad19 = {
  id: string;
  pin: string;
  at: MmPt;
  shape: 'round' | 'square' | 'rect';
  w: number;
  h: number;
  /** Through-hole pads show on both layers; surface-mount pads on TOP only. */
  through: boolean;
  /** The design net; null for U1's unconnected pins. */
  net: DesignNet | null;
  /** Lit by SELECT (joined by copper to the selected part on THIS board). */
  lit: boolean;
  /** Joined to the 0 V plane on the bottom layer. */
  toPlane: boolean;
};

export type ScenePart19 = {
  id: string;
  kind: FootprintKind;
  /** The real size assumed (engine/board.ts FOOTPRINT_SIZES). */
  realSize: string;
  body: { kind: 'rect'; rect: MmRect } | { kind: 'circle'; c: MmPt; r: number };
  /** Reference name (silkscreen), its box in mm at STAGE_19.ptPerMm; printed at STAGE_19.labelPt × text scale. */
  label: { text: string; rect: MmRect };
  pads: ScenePad19[];
  /** False when the part is missing from this board (its pads stay, empty). */
  fitted: boolean;
  /** The part SELECT picks. */
  selected: boolean;
  /** A resistor's four bands on THIS board, first band nearest pad 1 (drawn on the TOP view). */
  bands: readonly BandColor[] | null;
  /** An electrolytic's stripe: the pad its striped (−) lead sits in on THIS board. */
  stripePad: string | null;
};

export type SceneTrace19 = {
  id: string;
  layer: Layer;
  pts: readonly MmPt[];
  widthMm: number;
  net: DesignNet;
  /** On the layer LAYER shows (draw bright); the other layer is drawn faint or not at all. */
  onShownLayer: boolean;
  lit: boolean;
};

export type SceneFault19 = {
  board: BoardId;
  fault: FaultKind;
  layer: Layer;
  /** Where the clue is, in words (the drawing's tag beside the mark, and the summary). */
  where: string;
  mark:
    | { kind: 'bands'; part: 'R3'; bands: readonly BandColor[] }
    | { kind: 'solder_blob'; rect: MmRect }
    | { kind: 'crack'; pts: readonly MmPt[] }
    | { kind: 'empty_pads'; part: 'C2'; pads: readonly string[] }
    | { kind: 'stripe_on_plus'; part: 'C3'; pad: string };
};

export type Scene19 = {
  /** The drawing's size rules (STAGE_19). */
  stageSize: typeof STAGE_19;
  /** SHOW: the board (with or without the return loop) or the schematic. */
  view: 'board' | 'schematic';
  layer: Layer;
  board: { id: BoardId; letter: string; outline: { w: number; h: number; cornerMm: number } };
  parts: ScenePart19[];
  traces: SceneTrace19[];
  vias: { id: string; at: MmPt; padMm: number; drillMm: number; lit: boolean }[];
  /** The bottom layer's 0 V sheet: the board less PLANE_INSET_MM at the edge, with PLANE_CLEARANCE_MM cut round every
   *  copper item not on 0 V (pads, vias, the bottom track). `ties` = pads and vias joined to it. */
  plane: { layer: 'bottom'; insetMm: number; clearanceMm: number; ties: readonly string[]; lit: boolean; onShownLayer: boolean };
  /** Silkscreen marks on the TOP view. */
  silk: { plus: typeof PLUS_MARKS; u1PinNumbers: typeof U1_PIN_LABELS; u1Notch: MmPt };
  /** SELECT: the part, where its light stops short (board D's crack), and its parts-list callout. */
  selected: {
    spot: BoardSpot;
    part: string;
    litTraces: readonly string[];
    litVias: readonly string[];
    planeLit: boolean;
    bridgeLit: boolean;
    /** The node where the light stops at a break in the copper, or null. */
    stopsAt: { node: string; at: MmPt } | null;
    /** The parts-list lines the instrument strip prints: the part's name and value, then its connections
     *  (one line per pad; U1: its five used pins, two to a line). */
    callout: { title: string; joins: string[] };
  };
  /** RETURN PATH: the loop, out and back, as segments per layer ('inside' = through U1, 'offboard' = through the
   *  bench supply beyond J3). Null unless SHOW is RETURN PATH. */
  returnPath: BoardReturn | null;
  /** Fault marks the learner can see NOW (board view, the layer where the lesson says the clue shows). */
  faults: SceneFault19[];
  /** The schematic (SHOW SCHEMATIC): the engine's own parts with the board's reference names, plus U1, the
   *  connectors and the test points, which the solver does not need as parts. */
  schematic: {
    parts: readonly Part[];
    values: Readonly<Record<string, string>>;
    opamp: { id: 'U1'; pins: typeof U1_PIN_MAP };
    connectors: readonly { id: string; name: string; pins: Readonly<Record<string, DesignNet>> }[];
    testPoints: readonly { id: string; net: DesignNet }[];
    /** The selected part and the design nets of its pads, lit on the schematic. */
    lit: { part: string; nets: readonly DesignNet[] };
    /** The drawn sheet (lesson19Layout.ts `sheet19`): these values, these lit nets. */
    sheet: Sheet;
  };
  /** The instrument strip. */
  instrument: {
    tool: BoardTool;
    /** The two points the probes touch (pad ids; red first, black second), or null for TOOL OFF. */
    probes: readonly [string, string] | null;
    display: string;
    /** The strip's first line: the tool and where it reads ("Ω · R3 PADS", "SCOPE · TP1 TO TP4", "TOOL OFF"). */
    words: string;
    /** Ω with POWER ON: the strip shows the meter kit's refused state (dashes and REFUSED), no reading. */
    refused: boolean;
    /** SCOPE only: the trace (no scale, no numbers), whether it carries the spikes, and the two words beside
     *  it: the line's level (the reading) and the 0 V line. */
    scope: { trace: ScopeTrace19; spikes: boolean; level: string; zero: string } | null;
  };
  /** The circuit's facts on THIS board (engine-derived): the supply, the good board's bias, this board's gain
   *  and the design gain, the good board's signal at TP3. */
  circuit: { supply: string; bias: string; gain: number; designGain: number; signalAtTp3: string };
};

/* ── helpers ──────────────────────────────────────────────────────────────── */

const SPOT_LABEL: Readonly<Record<BoardSpot, string>> = {
  r3: 'R3 PADS',
  c2: 'C2 PADS',
  c3: 'C3 − TO TP2',
  u1: 'PIN 3 TO 4',
  tp3: 'PIN 6 TO TP3',
};
const SPOT_SAID: Readonly<Record<BoardSpot, string>> = {
  r3: "across R3's two pads",
  c2: "across C2's two pads",
  c3: "from C3's striped lead to TP2",
  u1: 'from U1 pin 3 to pin 4',
  tp3: 'from U1 pin 6 to TP3',
};
const FAULT_WHERE: Readonly<Record<FaultKind, string>> = {
  none: '',
  wrong_resistor: "R3's color bands",
  solder_bridge: 'solder across U1 pin 3 and pin 4',
  open_track: 'a crack in the bottom track from U1 pin 6 to TP3',
  missing_part: "C2's empty pads",
  reversed_part: "C3's stripe on the pad marked +",
};
const TOOL_KEY: Readonly<Record<BoardTool, string>> = { off: 'TOOL', ohms: 'Ω', vdc: 'V DC', scope: 'SCOPE' };

const oneOf = <T extends string>(list: readonly T[], x: string, dflt: T): T => (list.includes(x as T) ? (x as T) : dflt);

const said = (display: string): string =>
  display === NO_READING ? 'no reading' : display === 'OL' ? 'OL, an open circuit' : display.replace('Ω', 'ohms').replace(/\bk ?ohms/, 'kilohms').replace(' V', ' volts');

/** The U1 pins on each design net (the callout's "U1 pin 7"). */
const U1_PINS_ON: Readonly<Record<string, string[]>> = (() => {
  const out: Record<string, string[]> = {};
  for (const [pin, net] of Object.entries(U1_PIN_MAP)) if (net) (out[net] ??= []).push(pin);
  return out;
})();

/** U1's pins in the strip's short words (the KEY's own words for this board's pin map). */
const PIN_WORDS: Readonly<Record<DesignNet, string>> = { IN: 'IN', IN_P: '+ input', IN_N: '− input', BIAS: 'bias', AMP_OUT: 'output', OUT: 'OUT', '+9V': '+9 V', '0V': '0 V' };

/** A resistor's bands in words, as fitted on this board ("brown, black, yellow, gold"): the board never relies on
 *  color alone (review EX-E-016, FX6 2026-12-15). */
function bandWords(board: BoardId, part: string): string | null {
  const bands = bandsOf(board, part);
  if (!bands) return null;
  return bands.map((b) => (BAND_COLORS.find((c) => c.id === b)?.label ?? b).toLowerCase()).join(', ');
}

function calloutFor(part: string, board: BoardId): { title: string; joins: string[] } {
  const p = PARTS.find((x) => x.id === part)!;
  const value = listValueText(part);
  const title = value ? `${part} ${value}` : part;
  const bands = bandWords(board, part);
  if (part === 'U1') {
    const pins = Object.entries(U1_PIN_MAP)
      .filter(([, n]) => n)
      .map(([pin, n]) => `pin ${pin} ${PIN_WORDS[n as DesignNet]}`);
    const joins: string[] = [];
    for (let i = 0; i < pins.length; i += 2) joins.push(pins.slice(i, i + 2).join(', '));
    return { title, joins };
  }
  const joins = p.pads.map((padId) => {
    const net = PAD_BY_ID.get(padId)!.net!;
    const pins = U1_PINS_ON[net] ?? [];
    return pins.length ? `${NET_WORDS[net]}, U1 pin ${pins.join(', ')}` : NET_WORDS[net];
  });
  return { title, joins: bands ? [...joins, bands] : joins };
}

function readingText(r: BoardReading | { ok: false }): string {
  return r.ok ? r.display : NO_READING;
}

/* ── the model ────────────────────────────────────────────────────────────── */

export type Model19 = {
  states: string[];
  refused?: boolean;
  bezel: BezelItem[];
  summary: string;
  keyHere: boolean[];
  scene: Scene19;
};

export function model19(v: BenchValues): Model19 {
  const spot = oneOf(BOARD_SPOTS, pick(v, 'select'), 'r3');
  const layer = oneOf<Layer>(['top', 'bottom'], pick(v, 'layer'), 'top');
  const show = oneOf(['board', 'schematic', 'return_path'] as const, pick(v, 'show'), 'board');
  const board = oneOf(BOARD_IDS, pick(v, 'board'), 'c');
  const tool = oneOf(BOARD_TOOLS, pick(v, 'tool'), 'off');
  const powered = isPowered(v);
  const def = BOARDS[board];

  const reading = boardReading({ board, tool, spot, powered });
  const refused = !reading.ok && (reading.reason === 'ohms_on_powered' || reading.reason === 'power_on_with_ohms');
  const ref = boardReading({ board: 'c', tool, spot, powered });
  // The return loop, as the real board carries it: a loop a crack leaves open carries no current, so none is lit
  // (review WK3-C-19-01, FX6 round 5: the loop was drawn round board D through TP3's cracked track).
  const loop = show === 'return_path' ? boardReturn(board, spot) : null;

  /* states */
  const states: string[] = [];
  if (refused) {
    states.push('e19_ohms_refused');
  } else {
    const off = !powered;
    if (board === 'a' && spot === 'r3' && tool === 'ohms' && off) states.push('e19_a_found');
    if (board === 'b' && spot === 'u1' && tool === 'ohms' && off) states.push('e19_b_found');
    if (board === 'd' && spot === 'tp3' && tool === 'ohms' && off) states.push('e19_d_found');
    if (board === 'e' && spot === 'c2' && tool === 'scope' && powered) states.push('e19_e_found');
    if (board === 'f' && spot === 'c3' && tool === 'ohms' && off) states.push('e19_f_found');
    if (show === 'return_path' && spot === 'c2' && isFitted(board, 'C2')) states.push('e19_return_c2');
    if (loop && !loop.complete) states.push('e19_return_open');
  }
  if (board === 'c') states.push('e19_good');
  else if (!states.some((s) => s.endsWith('_found'))) states.push('e19_fault_search');

  /* readouts */
  const shown = refused ? NO_READING : readingText(reading);
  const refShown = refused ? NO_READING : readingText(ref);
  const spikes = reading.ok && reading.tool === 'scope' ? reading.spikes : false;
  const refSpikes = ref.ok && ref.tool === 'scope' ? ref.spikes : false;
  const spotLabel = tool === 'off' ? NO_READING : tool === 'ohms' ? SPOT_LABEL[spot] : tool === 'vdc' ? 'TP3 TO TP4' : 'TP1 TO TP4';
  const stripWords = tool === 'off' ? 'TOOL OFF' : `${TOOL_KEY[tool]} · ${spotLabel}`;
  const spotSaid = tool === 'off' ? 'no probes on the board' : tool === 'ohms' ? `probes ${SPOT_SAID[spot]}` : tool === 'vdc' ? 'probes on TP3 and TP4' : 'scope probe on TP1, its clip on TP4';
  const scopeSub = (sp: boolean, txt: string) => (tool === 'scope' && txt !== NO_READING ? { sub: sp ? 'SPIKES' : 'CLEAN LINE' } : {});
  const scopeSaid = (sp: boolean, txt: string) => (tool === 'scope' && txt !== NO_READING ? `a ${sp ? '' : 'clean '}line at ${said(txt)}${sp ? ' with small fast spikes' : ''}` : said(txt));
  // Three cells (EW width ruling 2026-12-15): at 338 wide four cells left SPOT's "PIN 6 TO TP3" no room. Where the
  // probes are is the strip's first line ("Ω · PIN 6 TO TP3") and the spoken summary.
  const bezel: BezelItem[] = [
    { k: 'BOARD', v: def.letter, vA11y: `board ${def.letter}`, flex: BEZEL_FLEX_19.BOARD },
    { k: TOOL_KEY[tool], v: tool === 'off' ? 'OFF' : shown, vA11y: tool === 'off' ? 'tool off' : refused ? 'no reading, because POWER is ON' : `${scopeSaid(spikes, shown)}, ${spotSaid}`, flex: BEZEL_FLEX_19.TOOL, ...scopeSub(spikes, shown) },
    {
      k: 'BOARD C',
      kNarrow: 'C',
      flex: BEZEL_FLEX_19.BOARD_C,
      v: tool === 'off' ? 'OFF' : refShown,
      vA11y: tool === 'off' ? 'tool off' : refused ? 'no reading' : `the good board, C, reads ${scopeSaid(refSpikes, refShown)} here`,
      ...scopeSub(refSpikes, refShown),
    },
  ];

  /* scene */
  const lit = boardLit(board, spot);
  const litSet = new Set(lit.nodes);
  const view: Scene19['view'] = show === 'schematic' ? 'schematic' : 'board';
  const st = boardStage(board, true);
  const good = boardStage('c', true);
  const parts: ScenePart19[] = PARTS.map((p) => ({
    id: p.id,
    kind: p.kind,
    realSize: FOOTPRINT_SIZES[p.kind],
    body: p.body,
    label: p.label,
    pads: p.pads.map((id) => {
      const d = PAD_BY_ID.get(id)!;
      return { id, pin: d.pin, at: d.at, shape: d.shape, w: d.w, h: d.h, through: d.through, net: d.net, lit: litSet.has(id), toPlane: PLANE_TIES.includes(id) };
    }),
    fitted: isFitted(board, p.id),
    selected: p.id === lit.part,
    bands: bandsOf(board, p.id),
    stripePad: p.id === 'C3' || p.id === 'C4' ? electrolyticLeads(board, p.id).stripedLead : null,
  }));
  const stopNode = litSet.has('K2') && !litSet.has('K1') ? 'K2' : litSet.has('K1') && !litSet.has('K2') ? 'K1' : null;
  const crack = TRACES.find((t) => t.id === CRACK_TRACE)!;
  const faults: SceneFault19[] = [];
  if (view === 'board' && def.visibleOn.includes(layer)) {
    const mark: SceneFault19['mark'] | null =
      def.fault === 'wrong_resistor'
        ? { kind: 'bands', part: 'R3', bands: bandsOf(board, 'R3')! }
        : def.fault === 'solder_bridge'
          ? { kind: 'solder_blob', rect: BRIDGE_RECT_MM }
          : def.fault === 'open_track'
            ? { kind: 'crack', pts: CRACK_PTS_MM }
            : def.fault === 'missing_part'
              ? { kind: 'empty_pads', part: 'C2', pads: ['C2.1', 'C2.2'] }
              : def.fault === 'reversed_part'
                ? { kind: 'stripe_on_plus', part: 'C3', pad: electrolyticLeads(board, 'C3').stripedLead }
                : null;
    if (mark) faults.push({ board, fault: def.fault, layer, where: FAULT_WHERE[def.fault], mark });
  }
  const designNets = [...new Set(PARTS.find((p) => p.id === lit.part)!.pads.map((id) => PAD_BY_ID.get(id)!.net).filter((n): n is DesignNet => n !== null))];
  const scene: Scene19 = {
    stageSize: STAGE_19,
    view,
    layer,
    board: { id: board, letter: def.letter, outline: { w: BOARD_W_MM, h: BOARD_H_MM, cornerMm: 1.5 } },
    parts,
    traces: TRACES.map((t) => ({ id: t.id, layer: t.layer, pts: t.pts, widthMm: t.widthMm, net: t.net, onShownLayer: t.layer === layer, lit: lit.traces.includes(t.id) })),
    vias: VIAS.map((x) => ({ id: x.id, at: x.at, padMm: x.padMm, drillMm: x.drillMm, lit: lit.vias.includes(x.id) })),
    plane: { layer: 'bottom', insetMm: PLANE_INSET_MM, clearanceMm: PLANE_CLEARANCE_MM, ties: PLANE_TIES, lit: lit.plane, onShownLayer: layer === 'bottom' },
    silk: { plus: PLUS_MARKS, u1PinNumbers: U1_PIN_LABELS, u1Notch: U1_NOTCH },
    selected: {
      spot,
      part: lit.part,
      litTraces: lit.traces,
      litVias: lit.vias,
      planeLit: lit.plane,
      bridgeLit: lit.bridge,
      stopsAt: stopNode ? { node: stopNode, at: crack.pts[stopNode === 'K1' ? 0 : crack.pts.length - 1]! } : null,
      callout: calloutFor(lit.part, board),
    },
    returnPath: loop && loop.complete ? loop : null,
    faults,
    schematic: {
      parts: designCircuit(false).parts,
      values: Object.fromEntries(DESIGN_TABLE.map((d) => [d.id, listValueText(d.id)])),
      opamp: { id: 'U1', pins: U1_PIN_MAP },
      connectors: [
        { id: 'J1', name: 'IN', pins: { tip: 'IN', sleeve: '0V' } },
        { id: 'J2', name: 'OUT', pins: { tip: 'OUT', sleeve: '0V' } },
        { id: 'J3', name: 'POWER', pins: { '1': '+9V', '2': '0V' } },
      ],
      testPoints: [
        { id: 'TP1', net: '+9V' },
        { id: 'TP2', net: 'BIAS' },
        { id: 'TP3', net: 'AMP_OUT' },
        { id: 'TP4', net: '0V' },
      ],
      lit: { part: lit.part, nets: designNets },
      sheet: sheet19(Object.fromEntries(DESIGN_TABLE.map((d) => [d.id, listValueText(d.id)])), designNets),
    },
    instrument: {
      tool,
      probes: reading.ok && reading.tool !== 'off' ? reading.probes : null,
      display: tool === 'off' ? 'OFF' : shown,
      words: stripWords,
      refused,
      scope: reading.ok && reading.tool === 'scope' ? { trace: reading.trace, spikes: reading.spikes, level: reading.display, zero: fmtVolts(0) } : null,
    },
    circuit: {
      supply: fmtVolts(STAGE_SUPPLY_V),
      bias: good.ok && good.tp2Volts !== null ? fmtVolts(good.tp2Volts) : NO_READING,
      gain: st.ok ? st.gain : 2,
      designGain: good.ok ? good.gain : 2,
      signalAtTp3: good.ok ? `${Math.round(good.signalRmsAtTp3 * 1000)} mV` : NO_READING,
    },
  };

  /* KEY lines in the drawing now (lesson figure.key order) */
  const onBoard = view === 'board';
  const keyHere = [
    true, // R1 to R6
    true, // C1 to C4, stripe
    onBoard && layer === 'top', // + on the board (top silkscreen)
    true, // U1 pin map
    true, // J1 to J3
    true, // TP1 to TP4
    onBoard, // via
    onBoard && layer === 'bottom', // 0 V plane
    true, // bright outline: selected
    !!loop && loop.complete, // bright loop: return path (none for a loop a crack leaves open)
    (onBoard && layer === 'top') || lit.part === 'R3', // R3's bands (on the top layer, and in R3's callout)
    onBoard && layer === 'bottom', // BOTTOM LAYER seen through the board
  ];

  /* spoken summary */
  const viewSaid = view === 'schematic' ? 'the schematic' : `the ${layer} layer of board ${def.letter}${show === 'return_path' ? ', with SHOW on RETURN PATH' : ''}`;
  const c = scene.selected.callout;
  const litSaid = `${c.title} is selected. Its connections and markings: ${c.joins.join('; ')}.${stopNode && view === 'board' ? ' The lit track stops at a crack on the bottom layer.' : ''}`;
  const rp = scene.returnPath;
  const rpSaid = rp
    ? ` The return loop runs ${rp.words}.`
    : loop
      ? ' The crack leaves this part’s return loop open: no current can flow around it, so no return path is lit.'
      : '';
  const faultSaid = faults.length ? ` On the ${layer} layer you can see ${faults[0]!.where}.` : '';
  const toolSaid =
    tool === 'off'
      ? 'TOOL is OFF.'
      : refused
        ? 'TOOL is on Ω with POWER ON: refused, no reading.'
        : `TOOL ${TOOL_KEY[tool]} reads ${scopeSaid(spikes, shown)}, ${spotSaid}; board C reads ${scopeSaid(refSpikes, refShown)} there.`;
  const summary = `Showing ${viewSaid}, POWER ${powered ? 'ON' : 'OFF'}. ${litSaid}${rpSaid}${faultSaid} ${toolSaid}`;

  return refused ? { states, refused: true, bezel, summary, keyHere, scene } : { states, bezel, summary, keyHere, scene };
}
