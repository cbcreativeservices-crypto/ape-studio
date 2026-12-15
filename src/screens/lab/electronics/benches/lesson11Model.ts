/**
 * Electronics Workbench lab, Lesson 11 (passive filters): the PURE half of the
 * bench. Settings (BenchValues) → which of the lesson's states are true, the
 * readouts, the spoken summary and the SCENE (plain data the drawing half
 * draws, so the drawing holds no logic).
 *
 * Every number comes from engine/filter.ts (response, sweep) and
 * engine/signal.ts (renderWave for the two sine traces); fmt.ts prints them.
 * No formula lives here.
 *
 * THE FREQ STOP. The lesson wants a stop at the PRESENT cutoff. The contract's
 * `SliderControl.stops` is one fixed list, and the reachable cutoffs 1.592 kHz
 * and 1.751 kHz sit within 3 % of the lane of each other, so a fixed list
 * cannot hold both. The stop is made in `settle11` instead: a FREQ change that
 * lands within FREQ_STOP_REACH (1 %) of the lane of the present cutoff snaps
 * to the cutoff as the CUTOFF readout prints it (1592, 1751, 159.2, 15920 Hz).
 * 1 %, not the shared 3 % (FX4, EX-C-013): on this 3-decade log lane 3 % was
 * ±23 % in frequency, so nothing from 1.29 kHz to 1.96 kHz could be read and
 * the + key's 2 % step snapped straight back. 1 % is ±7 %, and half the + / −
 * keys' least step (rack/laneStep LANE_MIN_STEP 2 %), so a walk of taps always
 * lands on the stop and one tap always leaves it (1.592 kHz to 1.828 kHz). The value is
 * then the same number the guide's target uses ('1592'), and LEVEL / PHASE at
 * that value print the cutoff's −3.01 dB / ±45.0° (−3.84 dB loaded). The
 * slider's two ends (20 Hz, 20 kHz) never snap, so they stay reachable.
 *
 * NO LOCKS (rule E2: a lock is never the answer to a missing state). Every
 * setting has a true state: the lesson data carries general states whose
 * captions quote no fixed number, for the settings between the points the
 * numbered captions name. There is no POWER key: nothing is a circuit lock.
 *
 * STATES (first = the guide's `state`). FREQ and CUTOFF are compared as the
 * readouts print them (4 significant figures).
 * LOAD OPEN with the 1.592 kHz curve (R 1 kΩ + C 100 nF, or R 10 kΩ + C 10 nF):
 *   FREQ printing the cutoff     → e11_low_pass_cutoff / e11_high_pass_cutoff;
 *   LOW-PASS, FREQ 10 kHz or up  → e11_low_pass_far (its caption's 10 kHz and
 *                                  20 kHz levels are marked on the curve);
 *   LOW-PASS, FREQ 20 Hz         → e11_low_pass_band;
 *   HIGH-PASS, FREQ 20 Hz        → e11_high_pass_low;
 *   HIGH-PASS, FREQ 20 kHz       → e11_high_pass_band;
 *   any other FREQ               → e11_low_pass_above / _below,
 *                                  e11_high_pass_above / _below (general);
 *   plus e11_same_product with R 10 kΩ + C 10 nF.
 * LOAD OPEN, R 10 kΩ + C 100 nF or R 1 kΩ + C 10 nF → the general state for
 *   the side of the cutoff FREQ is on (none at the cutoff itself), then
 *   e11_other_parts.
 * LOAD 10 kΩ: R 1 kΩ + C 100 nF → e11_low_pass_loaded / e11_high_pass_loaded;
 *   any other parts → e11_loaded_parts (general).
 *
 * VIEW (CIRCUIT / WAVES) picks what the drawing shows over the level graph:
 * the schematic, or a scope with CH1 IN and CH2 OUT at FREQ (2 to 10 cycles
 * across, the first 1-2-5 time base that shows at least 2). It changes no
 * state, readout or number; only the KEY lines shown (keyHere) follow it.
 */
import { sweep, response } from '../engine/filter.ts';
import type { FilterPoint, FilterResponse, FilterType } from '../engine/filter.ts';
import { period, renderWave } from '../engine/signal.ts';
import { TIME_DIV_STEPS_S } from '../engine/scope.ts';
import { NO_READING, fmtDb, fmtDegrees, fmtFarads, fmtHertz, fmtOhms, fmtRatio, sig } from '../engine/fmt.ts';
import { pick, toLane } from '../bench/benchTypes.ts';
import type { BenchValues, DockControl, SliderControl } from '../bench/benchTypes.ts';
import type { BezelItem } from '../../rack/rackTypes';
import { dbAxis, freqAxis, type AxisSpec, type Ink } from '../art/panels/geometry.ts';
import type { Sheet, SheetPart, SheetWire } from '../art/schematic/sheet.ts';

/* ── settings ───────────────────────────────────────────────────────────── */

export const START_11: BenchValues = { type: 'high_pass', freq: 100, r: 'r1k', c: 'c100n', load: 'open', view: 'circuit' };

const R_OHMS: Readonly<Record<string, number>> = { r1k: 1_000, r10k: 10_000 };
const C_FARADS: Readonly<Record<string, number>> = { c10n: 10e-9, c100n: 100e-9 };
const LOAD_OHMS: Readonly<Record<string, number | undefined>> = { open: undefined, r10k: 10_000 };
export const FREQ_MIN = 20;
export const FREQ_MAX = 20_000;
/** Points the sweep curve is drawn from (log-spaced, 20 Hz to 20 kHz). */
export const SWEEP_POINTS = 121;
/** Points in each sine trace (over the scope's 10 divisions), and the fewest cycles of FREQ the screen shows: the
 *  time base is the first 1-2-5 step of the scope engine (TIME_DIV_STEPS_S) that shows at least this many. */
export const TRACE_POINTS = 400;
export const TRACE_MIN_CYCLES = 2;
/** The test signal's peak the traces are drawn against (LEVEL is a ratio, so any peak reads the same). */
export const TRACE_INPUT_PEAK_V = 1;
/** The scope's volts per division for both waves: the 1 V peak input spans 2 of the screen's 4 divisions above 0 V. */
export const SCOPE_VOLTS_PER_DIV = 0.5;
/** The scope's divisions across (engine/scope.ts DIVS_X). */
const SCOPE_DIVS_X = 10;
/** The graph's level axis: −60 dB (the lowest reachable level is −58.8 dB: HIGH-PASS, R 1 kΩ, C 10 nF, LOAD 10 kΩ,
 *  at 20 Hz) up to DB_MAX, a tick every 10 dB from 0 dB down. DB_MAX sits 6 dB over the top tick (no tick there: a
 *  passive filter never passes more than its input) so the curve's end label, at 0 dB on a HIGH-PASS, keeps clear
 *  of the dot's words in the header (test/electronicsBenchC2Pass2 proves no clash). */
const DB_MIN = -60;
const DB_MAX = 6;
const DB_TICKS = [0, -10, -20, -30, -40, -50, -60];

/** How near the cutoff (as a share of the lane) a FREQ change must land to snap to it (see the header). */
export const FREQ_STOP_REACH = 0.01;

const FREQ_CONTROL: SliderControl = {
  id: 'freq',
  kind: 'slider',
  min: FREQ_MIN,
  max: FREQ_MAX,
  taper: 'log',
  format: (x) => fmtHertz(x),
  formatShort: (x) => fmtHertz(x, 3),
};

export const CONTROLS_11: readonly DockControl[] = [
  {
    id: 'type',
    kind: 'keys',
    options: [
      { id: 'low_pass', label: 'LOW-PASS' },
      { id: 'high_pass', label: 'HIGH-PASS' },
    ],
  },
  FREQ_CONTROL,
  {
    id: 'r',
    kind: 'keys',
    options: [
      { id: 'r1k', label: '1 kΩ' },
      { id: 'r10k', label: '10 kΩ' },
    ],
  },
  {
    id: 'c',
    kind: 'keys',
    options: [
      { id: 'c10n', label: '10 nF' },
      { id: 'c100n', label: '100 nF' },
    ],
  },
  {
    id: 'load',
    kind: 'keys',
    options: [
      { id: 'open', label: 'OPEN' },
      { id: 'r10k', label: '10 kΩ' },
    ],
  },
  {
    id: 'view',
    kind: 'keys',
    options: [
      { id: 'circuit', label: 'CIRCUIT' },
      { id: 'waves', label: 'WAVES' },
    ],
  },
];

/** The local names of the panels the tour and walkthrough point at. */
export const ANCHORS_11: readonly string[] = ['drawing'];

/* ── reading the settings ───────────────────────────────────────────────── */

type View11 = 'circuit' | 'waves';
type Parts = { type: FilterType; freq: number; R: number; C: number; load: number | undefined; rId: string; cId: string; loadId: string; view: View11 };

function partsOf(v: BenchValues): Parts {
  const typeRaw = pick(v, 'type');
  const type: FilterType = typeRaw === 'low_pass' ? 'low_pass' : 'high_pass';
  const view: View11 = pick(v, 'view') === 'waves' ? 'waves' : 'circuit';
  const rId = pick(v, 'r') in R_OHMS ? pick(v, 'r') : String(START_11.r);
  const cId = pick(v, 'c') in C_FARADS ? pick(v, 'c') : String(START_11.c);
  const loadId = pick(v, 'load') in LOAD_OHMS ? pick(v, 'load') : String(START_11.load);
  const fRaw = typeof v.freq === 'number' && Number.isFinite(v.freq) ? v.freq : Number(START_11.freq);
  const freq = Math.min(FREQ_MAX, Math.max(FREQ_MIN, fRaw));
  return { type, freq, R: R_OHMS[rId]!, C: C_FARADS[cId]!, load: LOAD_OHMS[loadId], rId, cId, loadId, view };
}

/** The cutoff this circuit really has (the CUTOFF readout), from the engine. */
function actualCutoff(p: Pick<Parts, 'type' | 'R' | 'C' | 'load'>): number {
  const r = response(p.type, p.R, p.C, [1000], p.load);
  return r.ok ? r.actualCutoffHz : Number.NaN;
}

/** The FREQ stop: the present cutoff as the CUTOFF readout prints it (4 significant figures), in hertz. */
export function cutoffStop(v: BenchValues): number {
  return Number(sig(actualCutoff(partsOf(v))));
}

/** The stop at the PRESENT cutoff (see the header): a FREQ change near it lands on it. */
export function settle11(next: BenchValues, changed: string): BenchValues {
  if (changed !== 'freq') return next;
  const x = next.freq;
  if (typeof x !== 'number' || !Number.isFinite(x)) return next;
  // the slider's two ends always stay reachable (R 1 kΩ + C 10 nF with LOAD 10 kΩ has its cutoff at 17.51 kHz)
  if (x <= FREQ_MIN || x >= FREQ_MAX) return next;
  const stop = cutoffStop(next);
  if (!Number.isFinite(stop) || stop < FREQ_MIN || stop > FREQ_MAX) return next;
  if (Math.abs(toLane(FREQ_CONTROL, x) - toLane(FREQ_CONTROL, stop)) <= FREQ_STOP_REACH) return { ...next, freq: stop };
  return next;
}

/* ── the scene ──────────────────────────────────────────────────────────── */

export type CurvePoint = { freq: number; db: number; phaseDeg: number };
/** A labeled point on the curve (the cutoff, a point a caption quotes, the FREQ dot). */
export type MarkedPoint = { freq: number; db: number; phaseDeg: number; freqLabel: string; levelLabel: string; phaseLabel: string };

/** What the GraphPanel draws (its props without w, h, ts). */
export type GraphSpec11 = {
  x: AxisSpec;
  y: AxisSpec;
  curves: readonly { id: string; label: string; points: readonly { x: number; y: number }[]; ink: Ink; dashed?: boolean }[];
  marker: { x: number; y: number; label: string };
  /** VIEW CIRCUIT only: in VIEW WAVES the same words are the scope's note, so the graph keeps the room for its plot. */
  title?: string;
};
/** What the ScopePanel draws (its props without w, h, ts). */
export type ScopeSpec11 = {
  traces: readonly { id: string; label: string; samples: readonly number[]; voltsPerDiv: number; zeroDiv: number; ink: Ink }[];
  timePerDiv: number;
  caption: string;
  /** VIEW WAVES: the graph's title words (the facts the shown captions quote that no readout prints). */
  note?: string;
};

export type Scene11 = {
  /** LOW-PASS: R in series, C from OUT to 0 V. HIGH-PASS: C in series, R from OUT to 0 V. */
  type: FilterType;
  /** VIEW CIRCUIT: the schematic over the graph. VIEW WAVES: the scope (IN and OUT at FREQ) over the graph. */
  view: View11;
  circuit: {
    /** Which part is in series from the source to OUT, and which one is across the output (OUT to 0 V). */
    seriesPart: 'resistor' | 'capacitor';
    shuntPart: 'resistor' | 'capacitor';
    sourceLabel: string;
    resistorLabel: string;
    capacitorLabel: string;
    /** RL across the output, or null with LOAD OPEN. */
    load: { label: string } | null;
    outLabel: 'OUT';
    /** The schematic: source left, the series part on the top rail, the shunt part (and RL) from OUT down to the REF rail. */
    sheet: Sheet;
  };
  graph: {
    /** The GraphPanel's content: LEVEL against FREQUENCY, the dashed cutoff line, the dot at FREQ, and (VIEW CIRCUIT)
     *  a title line with the facts the shown captions quote that no readout prints (10 kHz and 20 kHz levels, the
     *  pass band, the share of the input at the cutoff). In VIEW WAVES those words are the scope's note instead,
     *  so the graph under the scope keeps a plot at least 70 dp tall on a phone. */
    panel: GraphSpec11;
    /** The response curve: n points, log-spaced from 20 Hz to 20 kHz (engine sweep). */
    curve: readonly CurvePoint[];
    /** The pass band: the level the filter passes (1 = 0.00 dB with LOAD OPEN; 0.9091 for the loaded low-pass). */
    passband: { gain: number; gainLabel: string; db: number; dbLabel: string };
    /** The cutoff: the curve's point 3.01 dB below the pass band, with the share of the input there. */
    cutoff: MarkedPoint & { ratio: number; ratioLabel: string };
    /** The dashed line, 3.01 dB below the pass band (the cutoff's level). */
    dashed: { db: number; label: string };
    /** The dot at FREQ. */
    dot: MarkedPoint;
    /** Points a shown caption quotes (20 Hz, 10 kHz, 20 kHz), labeled with their level (and phase where quoted). */
    refPoints: readonly (MarkedPoint & { showPhase: boolean })[];
  };
  /** The two sine traces at FREQ over the scope's 10 divisions, input peak TRACE_INPUT_PEAK_V volts. */
  traces: {
    /** The ScopePanel's content (VIEW WAVES). */
    panel: ScopeSpec11;
    freq: number;
    /** seconds per division: a 1-2-5 step showing at least TRACE_MIN_CYCLES cycles */
    timePerDiv: number;
    tEnd: number;
    /** seconds */
    t: readonly number[];
    input: readonly number[];
    output: readonly number[];
    /** volts; both traces fit in ±vMax */
    vMax: number;
    outPeak: number;
    /** + = the output's wave runs ahead of the input's */
    phaseDeg: number;
    inLabel: 'CH1 IN';
    outLabel: 'CH2 OUT';
  };
};

export type Model11 = { states: string[]; refused?: boolean; bezel: BezelItem[]; summary: string; keyHere: boolean[]; scene: Scene11 };

/** The schematic (grid units, six rows so it needs little height): source V1 at x 1 between the top rail (y 1) and
 *  the return (y 4), the series part at x 4 on the top rail, the shunt part at x 7 and RL at x 9 from the OUT rail
 *  down to the return, OUT at x 11, REF under the return. The source carries no words (FREQ prints on the lane, the
 *  graph's dot and the scope's caption; the KEY names the symbol): its value label set the sheet's least height. */
function sheet11(p: Parts, rTxt: string, cTxt: string, loadTxt: string | null): Sheet {
  const lp = p.type === 'low_pass';
  const rPart = (at: { x: number; y: number }, rot?: 90): SheetPart => ({ id: 'r', kind: 'resistor', at, ...(rot ? { rot } : null), name: 'R', value: rTxt });
  const cPart = (at: { x: number; y: number }, rot?: 90): SheetPart => ({ id: 'c', kind: 'capacitor', at, ...(rot ? { rot } : null), name: 'C', value: cTxt });
  const parts: SheetPart[] = [
    { id: 'v1', kind: 'source_ac', at: { x: 1, y: 2 } },
    lp ? rPart({ x: 4, y: 1 }) : cPart({ x: 4, y: 1 }),
    lp ? cPart({ x: 7, y: 2 }, 90) : rPart({ x: 7, y: 2 }, 90),
    ...(loadTxt ? [{ id: 'rl', kind: 'resistor', at: { x: 9, y: 2 }, rot: 90, name: 'RL', value: loadTxt } as SheetPart] : []),
    { id: 'out', kind: 'terminal', at: { x: 11, y: 1 }, name: 'OUT' },
    { id: 'ref', kind: 'reference', at: { x: 4, y: 5 } },
  ];
  const xEnd = loadTxt ? 9 : 7;
  const wires: SheetWire[] = [
    { id: 'w_in', net: 'in', pts: [{ x: 1, y: 1 }, { x: 3, y: 1 }] },
    { id: 'w_out', net: 'out', pts: [{ x: 5, y: 1 }, { x: 11, y: 1 }] },
    { id: 'w_ret', net: 'ref', pts: [{ x: 1, y: 3 }, { x: 1, y: 4 }, { x: xEnd, y: 4 }, { x: xEnd, y: 3 }] },
    ...(loadTxt ? [{ id: 'w_shunt_ret', net: 'ref', pts: [{ x: 7, y: 3 }, { x: 7, y: 4 }] }] : []),
  ];
  return { cols: 12, rows: 6, parts, wires };
}

/** The scope's time base: the first 1-2-5 step that shows at least TRACE_MIN_CYCLES cycles of `freq`. */
function timePerDivFor(freq: number): number {
  return TIME_DIV_STEPS_S.find((s) => SCOPE_DIVS_X * s * freq >= TRACE_MIN_CYCLES) ?? TIME_DIV_STEPS_S[TIME_DIV_STEPS_S.length - 1]!;
}

function marked(p: FilterPoint): MarkedPoint {
  return { freq: p.freq, db: p.db, phaseDeg: p.phaseDeg, freqLabel: fmtHertz(p.freq), levelLabel: fmtDb(p.db), phaseLabel: fmtDegrees(p.phaseDeg) };
}

/** The frequencies each caption quotes a level at (and whether it quotes the phase there too). */
const REF_POINTS: Readonly<Record<string, readonly { freq: number; showPhase: boolean }[]>> = {
  e11_low_pass_far: [
    { freq: 10_000, showPhase: false },
    { freq: 20_000, showPhase: false },
  ],
  e11_low_pass_band: [{ freq: 20, showPhase: true }],
  e11_high_pass_low: [{ freq: 20, showPhase: false }],
  e11_high_pass_band: [{ freq: 20_000, showPhase: true }],
};

/** The far point a caption quotes for the low-pass (10 kHz and above, as FREQ prints). */
const LP_FAR_HZ = 10_000;

function statesOf(p: Parts, fcA: number): string[] {
  const lp = p.type === 'low_pass';
  const lessonParts = p.rId === 'r1k' && p.cId === 'c100n';
  if (p.loadId === 'r10k') return lessonParts ? [lp ? 'e11_low_pass_loaded' : 'e11_high_pass_loaded'] : ['e11_loaded_parts'];
  const lessonCurve = lessonParts || (p.rId === 'r10k' && p.cId === 'c10n');
  // FREQ and CUTOFF as the readouts print them (4 significant figures)
  const fShown = Number(sig(p.freq));
  const atCutoff = fmtHertz(p.freq) === fmtHertz(fcA);
  const above = !atCutoff && p.freq > fcA;
  const below = !atCutoff && !above;
  if (!lessonCurve) {
    if (atCutoff) return ['e11_other_parts'];
    const general = lp ? (above ? 'e11_low_pass_above' : 'e11_low_pass_below') : above ? 'e11_high_pass_above' : 'e11_high_pass_below';
    return [general, 'e11_other_parts'];
  }
  let region: string;
  if (atCutoff) region = lp ? 'e11_low_pass_cutoff' : 'e11_high_pass_cutoff';
  else if (lp && above) region = fShown >= LP_FAR_HZ ? 'e11_low_pass_far' : 'e11_low_pass_above';
  else if (lp && below) region = fShown === FREQ_MIN ? 'e11_low_pass_band' : 'e11_low_pass_below';
  else if (above) region = fShown === FREQ_MAX ? 'e11_high_pass_band' : 'e11_high_pass_above';
  else region = fShown === FREQ_MIN ? 'e11_high_pass_low' : 'e11_high_pass_below';
  return p.rId === 'r10k' ? [region, 'e11_same_product'] : [region];
}

/** Settings → the display (total and pure). */
export function model11(v: BenchValues): Model11 {
  const p = partsOf(v);
  const lp = p.type === 'low_pass';
  const at = response(p.type, p.R, p.C, [p.freq], p.load);
  const sw = sweep(p.type, p.R, p.C, p.load, SWEEP_POINTS);
  // Every reachable setting is inside the engine's ranges; a refusal here would be a bench fault.
  if (!at.ok || !sw.ok) throw new Error(`lesson11Model: the filter engine refused ${JSON.stringify(v)}`);
  const fcA = at.actualCutoffHz;
  const atCut = response(p.type, p.R, p.C, [fcA], p.load) as FilterResponse;
  const cutPt = atCut.points[0]!;
  const here = at.points[0]!;
  const states = statesOf(p, fcA);

  const refFreqs = states.flatMap((id) => REF_POINTS[id] ?? []);
  const refResp = refFreqs.length ? (response(p.type, p.R, p.C, refFreqs.map((r) => r.freq), p.load) as FilterResponse) : null;
  const refPoints = refFreqs.map((r, i) => ({ ...marked(refResp!.points[i]!), showPhase: r.showPhase }));

  const per = period(p.freq);
  if (!per.ok) throw new Error('lesson11Model: the signal engine refused the period');
  const timePerDiv = timePerDivFor(p.freq);
  const tEnd = SCOPE_DIVS_X * timePerDiv;
  const inW = renderWave({ wave: 'sine', freq: p.freq, peak: TRACE_INPUT_PEAK_V, offset: 0 }, 0, tEnd, TRACE_POINTS);
  const outW = renderWave({ wave: 'sine', freq: p.freq, peak: TRACE_INPUT_PEAK_V * here.magnitude, offset: 0, phaseDeg: here.phaseDeg }, 0, tEnd, TRACE_POINTS);
  if (!inW.ok || !outW.ok) throw new Error('lesson11Model: the signal engine refused a trace');
  const t = Array.from(inW.samples, (_, i) => inW.tStart + i * inW.dt);

  const cutoffTxt = fmtHertz(fcA);
  const levelTxt = fmtDb(here.db);
  const phaseTxt = fmtDegrees(here.phaseDeg);
  const bezel: BezelItem[] = [
    { k: 'CUTOFF', v: cutoffTxt, vA11y: `cutoff frequency ${spoken(cutoffTxt)}` },
    { k: 'LEVEL', v: levelTxt, vA11y: `level ${spoken(levelTxt)}, output against input` },
    { k: 'PHASE', v: phaseTxt, vA11y: `phase ${spoken(phaseTxt)}, ${here.phaseDeg > 0.05 ? 'the output runs ahead of the input' : here.phaseDeg < -0.05 ? 'the output runs behind the input' : 'the output in step with the input'}` },
  ];

  const rTxt = fmtOhms(p.R);
  const cTxt = fmtFarads(p.C);
  const loadTxt = p.load === undefined ? 'LOAD OPEN' : `a ${fmtOhms(p.load)} load across the output`;
  const freqTxt = fmtHertz(p.freq);
  const waves = p.view === 'waves';
  const summary =
    `A test signal feeds the ${rTxt} resistor and the ${cTxt} capacitor in series, with the output taken across the ${lp ? 'capacitor (LOW-PASS)' : 'resistor (HIGH-PASS)'} and ${loadTxt}. ` +
    `At ${freqTxt}, LEVEL reads ${levelTxt} and PHASE reads ${phaseTxt}. CUTOFF reads ${cutoffTxt}. ` +
    (waves ? 'The display shows the level graph and, on the scope, the input and output waves at FREQ.' : 'The display shows the circuit and the level graph.');

  const dot = marked(here);
  const cutoff = { ...marked(cutPt), ratio: cutPt.magnitude, ratioLabel: fmtRatio(cutPt.magnitude) };
  const passband = { gain: at.passbandGain, gainLabel: fmtRatio(at.passbandGain), db: at.passbandDb, dbLabel: fmtDb(at.passbandDb) };
  const dashed = { db: cutPt.db, label: fmtDb(cutPt.db) };
  const curve = sw.points.map((q) => ({ freq: q.freq, db: q.db, phaseDeg: q.phaseDeg }));
  // The title line: the levels a shown caption quotes at a point other than FREQ; otherwise the loaded pass band;
  // otherwise the share of the input at the cutoff.
  const offDot = refPoints.filter((r) => r.freqLabel !== dot.freqLabel);
  const title = offDot.length
    ? offDot.map((r) => `${r.freqLabel}: ${r.levelLabel}`).join(' · ')
    : passband.gainLabel !== fmtRatio(1)
      ? `PASS-BAND LEVEL: ${passband.gainLabel} OF THE INPUT`
      : `AT THE CUTOFF: ${cutoff.ratioLabel} OF THE INPUT`;
  const graphPanel: GraphSpec11 = {
    x: freqAxis(),
    y: dbAxis(DB_MIN, DB_MAX, DB_TICKS),
    curves: [
      { id: 'level', label: 'LEVEL', points: curve.map((q) => ({ x: q.freq, y: q.db })), ink: 'c' },
      { id: 'cutoff_line', label: dashed.label, points: [{ x: FREQ_MIN, y: dashed.db }, { x: FREQ_MAX, y: dashed.db }], ink: 'c', dashed: true },
    ],
    marker: { x: here.freq, y: here.db, label: `${dot.freqLabel} · ${dot.levelLabel}` },
    ...(waves ? null : { title }),
  };
  const input = Array.from(inW.samples);
  const output = Array.from(outW.samples);
  const scopePanel: ScopeSpec11 = {
    traces: [
      { id: 'in', label: 'CH1 IN', samples: input, voltsPerDiv: SCOPE_VOLTS_PER_DIV, zeroDiv: 0, ink: 'a' },
      { id: 'out', label: 'CH2 OUT', samples: output, voltsPerDiv: SCOPE_VOLTS_PER_DIV, zeroDiv: 0, ink: 'b' },
    ],
    timePerDiv,
    caption: `${freqTxt} TEST SIGNAL`,
    ...(waves ? { note: title } : null),
  };
  const loadLabel = p.load === undefined ? null : fmtOhms(p.load);

  const scene: Scene11 = {
    type: p.type,
    view: p.view,
    circuit: {
      seriesPart: lp ? 'resistor' : 'capacitor',
      shuntPart: lp ? 'capacitor' : 'resistor',
      sourceLabel: 'TEST SIGNAL',
      resistorLabel: rTxt,
      capacitorLabel: cTxt,
      load: loadLabel === null ? null : { label: loadLabel },
      outLabel: 'OUT',
      sheet: sheet11(p, rTxt, cTxt, loadLabel),
    },
    graph: { panel: graphPanel, curve, passband, cutoff, dashed, dot, refPoints },
    traces: {
      panel: scopePanel,
      freq: p.freq,
      timePerDiv,
      tEnd,
      t,
      input,
      output,
      vMax: TRACE_INPUT_PEAK_V,
      outPeak: TRACE_INPUT_PEAK_V * here.magnitude,
      phaseDeg: here.phaseDeg,
      inLabel: 'CH1 IN',
      outLabel: 'CH2 OUT',
    },
  };

  // KEY lines (lesson figure.key, in order): source, R, C, OUT, RL, REF (VIEW CIRCUIT; RL only with the load in);
  // curve, dot, dashed line (always); CH1 IN, CH2 OUT, the 0 V flags (VIEW WAVES).
  const c = !waves;
  const keyHere = [c, c, c, c, c && p.load !== undefined, c, true, true, true, waves, waves, waves];
  return { states, bezel, summary, keyHere, scene };
}

/** A printed value in words for a screen reader ("−3.01 dB" → "minus 3.01 decibels"). */
export function spoken(s: string): string {
  if (s === NO_READING) return 'no reading';
  return s
    .replace(/−/g, 'minus ')
    .replace(/\+(?=\d)/g, 'plus ')
    .replace(/ kHz\b/g, ' kilohertz')
    .replace(/ Hz\b/g, ' hertz')
    .replace(/ dB\b/g, ' decibels')
    .replace(/°/g, ' degrees');
}
