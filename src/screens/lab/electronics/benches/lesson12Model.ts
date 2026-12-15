/**
 * Electronics Workbench lab, Lesson 12 (diodes, LEDs and rectifiers): the PURE
 * half of the bench. Settings (BenchValues) → which of the lesson's states are
 * true, the readouts, the spoken summary and the SCENE (plain data the drawing
 * half draws, so the drawing holds no logic).
 *
 * Every number comes from engine/diode.ts (ledCircuit, rectifier,
 * rectifiedWave, timeAxis, the assumed constants it exports); fmt.ts prints
 * them. No formula lives here.
 *
 * TWO CIRCUITS, ONE POWER. VIEW picks the circuit the drawing and readouts
 * show (not a circuit change). POWER turns on both sources. LED, RESISTOR,
 * RECTIFIER and CAPACITOR change the circuit (`circuit: true`: locked while
 * POWER is ON). A control that belongs to the other view is locked with its
 * reason (LINE too, though it is not a circuit change).
 *
 * RESISTOR NONE is always refused: it stays selectable, and while it is picked
 * the display shows e12_refused_no_resistor FIRST, `refused: true`, every
 * readout NO_READING, in either view (`ledCircuit` refuses it as
 * 'no_series_resistor': the bench powers neither circuit while the LED
 * circuit is unbuilt). The drawing keeps the 330 Ω resistor in place. RESISTOR
 * stays unlocked in the RECTIFIER view while NONE is picked, so the learner can
 * always put the resistor back.
 *
 * THE DIODE DROP. The lesson never quotes its value. No readout key, vA11y or
 * summary here names it; PEAK prints the engine's peak (5.3 V half-wave,
 * 4.6 V bridge) and the source label prints "6 V PEAK AC" (FX4, EX-D-001: an
 * AC source marked plain "6 V AC" means 6 V RMS at a real bench).
 *
 * SMOOTHING: a 100 µF capacitor across a 1 kΩ load (RECT_SMOOTHING below; the
 * drawing prints both values and the lesson text names them), so the ripple is
 * small but visible on the trace, and larger on HALF-WAVE than on FULL-WAVE.
 * No readout or line prints the ripple's size.
 *
 * POWER OFF (e12_off on VIEW LED, e12_off_rectifier on VIEW RECTIFIER): the LED
 * circuit reads 0 mA / 0 W (the engine at a 0 V supply);
 * the rectifier trace is flat at 0 V (a fitted capacitor has drained through
 * the load: time not modeled), PEAK 0 V, RATE NO_READING (nothing repeats).
 */
import {
  LED_EXAMPLE,
  LED_FORWARD_VOLTS_DEFAULT,
  RECT_SOURCE_PEAK_V,
  ledCircuit,
  rectifiedWave,
  rectifier,
  timeAxis,
} from '../engine/diode.ts';
import type { RectParams } from '../engine/diode.ts';
import { NO_READING, fmtAmps, fmtFarads, fmtHertz, fmtOhms, fmtSeconds, fmtVolts, fmtWatts } from '../engine/fmt.ts';
import { isPowered, pick } from '../bench/benchTypes.ts';
import type { BenchValues, DockControl } from '../bench/benchTypes.ts';
import type { BezelItem } from '../../rack/rackTypes';
import type { Ink } from '../art/panels/geometry.ts';
import type { Sheet, SheetArrow, SheetPart, SheetTag, SheetWire } from '../art/schematic/sheet.ts';

/* ── settings ───────────────────────────────────────────────────────────── */

export const START_12: BenchValues = { power: 'off', view: 'led', led: 'right', resistor: 'r330', rectifier: 'half', line: 'hz60', capacitor: 'out' };

/** The smoothing capacitor and the load it feeds (this bench's values, printed on the drawing). */
export const RECT_SMOOTHING = { capacitanceF: 100e-6, loadOhms: 1_000 } as const;
/** The trace: a fixed time window, like a scope's time base, so 60 Hz shows more cycles than 50 Hz. */
export const TRACE_SECONDS = 0.05;
export const TRACE_POINTS = 501;
/** The trace's volts axis (the source swings ±6 V). */
export const TRACE_VOLTS_AXIS = { min: -8, max: 8, step: 2 } as const;
/** The scope: 2 V a division (±8 V on its ±4 divisions), 10 divisions across TRACE_SECONDS (5 ms a division). */
export const SCOPE_VOLTS_PER_DIV = TRACE_VOLTS_AXIS.step;
const SCOPE_DIVS_X = 10;

const LINE_HZ: Readonly<Record<string, number>> = { hz50: 50, hz60: 60 };

const LED_VIEW_LOCK = (label: string) => `${label} belongs to the LED circuit. Pick VIEW LED first.`;
const RECT_VIEW_LOCK = (label: string) => `${label} belongs to the rectifier circuit. Pick VIEW RECTIFIER first.`;
const isLedView = (v: BenchValues) => pick(v, 'view') !== 'rectifier';

export const CONTROLS_12: readonly DockControl[] = [
  {
    id: 'power',
    kind: 'keys',
    options: [
      { id: 'off', label: 'OFF' },
      { id: 'on', label: 'ON' },
    ],
  },
  {
    id: 'view',
    kind: 'keys',
    options: [
      { id: 'led', label: 'LED' },
      { id: 'rectifier', label: 'RECTIFIER' },
    ],
  },
  {
    id: 'led',
    kind: 'keys',
    circuit: true,
    options: [
      { id: 'right', label: 'RIGHT WAY' },
      { id: 'reversed', label: 'REVERSED' },
    ],
    lockedWhen: (v) => (isLedView(v) ? null : LED_VIEW_LOCK('LED')),
  },
  {
    id: 'resistor',
    kind: 'keys',
    circuit: true,
    options: [
      { id: 'r330', label: '330 Ω' },
      { id: 'none', label: 'NONE' },
    ],
    // Never locked while NONE is picked: the way back to 330 Ω stays open in both views.
    lockedWhen: (v) => (isLedView(v) || pick(v, 'resistor') === 'none' ? null : LED_VIEW_LOCK('RESISTOR')),
  },
  {
    id: 'rectifier',
    kind: 'keys',
    circuit: true,
    options: [
      { id: 'half', label: 'HALF-WAVE' },
      { id: 'full', label: 'FULL-WAVE' },
    ],
    lockedWhen: (v) => (isLedView(v) ? RECT_VIEW_LOCK('RECTIFIER') : null),
  },
  {
    id: 'line',
    kind: 'keys',
    options: [
      { id: 'hz50', label: '50 Hz' },
      { id: 'hz60', label: '60 Hz' },
    ],
    lockedWhen: (v) => (isLedView(v) ? RECT_VIEW_LOCK('LINE') : null),
  },
  {
    id: 'capacitor',
    kind: 'keys',
    circuit: true,
    options: [
      { id: 'out', label: 'OUT' },
      { id: 'in', label: 'IN' },
    ],
    lockedWhen: (v) => (isLedView(v) ? RECT_VIEW_LOCK('CAPACITOR') : null),
  },
];

/** The local names of the panels the tour and walkthrough point at. */
export const ANCHORS_12: readonly string[] = ['drawing'];

/* ── the scene ──────────────────────────────────────────────────────────── */

export type Scene12 = {
  view: 'led' | 'rectifier';
  powered: boolean;
  /** RESISTOR NONE picked: the bench refuses (the drawing keeps the 330 Ω resistor, marked as refused to remove). */
  refused: boolean;
  /** What the reference point stands for in each circuit (the drawing's REF symbol). */
  zeroLabel: '0 V';
  led: {
    /** The 5 V supply (a battery-style DC source, + at the top). */
    supplyLabel: string;
    /** Always drawn: the bench never builds the LED circuit without it. */
    resistorLabel: string;
    /** RESISTOR NONE was asked for and refused: the resistor stays drawn, with the note NONE REFUSED beside it. */
    resistorRefused: boolean;
    /** 'right': the triangle points along the current, from + through the resistor to 0 V; 'reversed': it points back. */
    orientation: 'right' | 'reversed';
    lit: boolean;
    /** The LED's assumed drop, printed beside it. */
    dropLabel: string;
    /** Current chevrons along the loop (static), only while current flows. */
    currentFlows: boolean;
    currentLabel: string;
  };
  rectifier: {
    mode: 'half' | 'full';
    /** 1 diode (HALF-WAVE) or a bridge of 4 drawn as two columns of two (FULL-WAVE). */
    diodeCount: 1 | 4;
    lineHz: number;
    lineLabel: string;
    /** The isolated AC source (circle with a sine), never wall power. */
    sourceLabel: string;
    loadLabel: string;
    /** The smoothing capacitor across the output, + lead to the output's + side; null when OUT. */
    capacitor: { label: string; plusTo: 'output_positive' } | null;
    /** Output polarity marks. */
    outPlus: '+';
    outMinus: '−';
    /** How many times a second the pulses (or the ripple) repeat; null with POWER OFF. */
    pulseHz: number | null;
    rateLabel: string;
    /** The output's highest voltage (a dotted line on the trace), or null when nothing is powered. */
    peak: { volts: number; label: string } | null;
    trace: {
      /** seconds, 0 to TRACE_SECONDS inclusive */
      t: readonly number[];
      tEnd: number;
      timeLabel: string;
      vAxis: { min: number; max: number; step: number };
      /** the AC source (drawn thin, behind); all 0 with POWER OFF */
      source: readonly number[];
      /** the rectified pulses across the load */
      output: readonly number[];
      /** the capacitor's voltage (drawn bold) when the capacitor is IN, else null */
      smoothed: readonly number[] | null;
      sourceLabel: 'CH1 SOURCE';
      outputLabel: 'CH2 OUT';
    };
    /** The ScopePanel's content (VIEW RECTIFIER): CH1 the source, CH2 the output across the load (the capacitor's
     *  voltage when it is IN), TRACE_SECONDS over the 10 divisions (the last sample, at TRACE_SECONDS itself, is
     *  left out: the panel puts sample i at i ÷ n of the width). */
    scope: ScopeSpec12;
  };
  /** The schematic of the circuit VIEW shows. */
  sheet: Sheet;
};

/** What the ScopePanel draws (its props without w, h, ts). */
export type ScopeSpec12 = {
  traces: readonly { id: string; label: string; samples: readonly number[]; voltsPerDiv: number; zeroDiv: number; ink: Ink }[];
  timePerDiv: number;
  caption: string;
};

export type Model12 = { states: string[]; refused?: boolean; bezel: BezelItem[]; summary: string; keyHere: boolean[]; scene: Scene12 };

/**
 * VIEW LED (grid units): the 5 V supply V1 at x 1, R on the top rail at x 4, the LED from the top rail down to the
 * return at x 7 (anode up when fitted the right way, so current runs down through it), REF under the return.
 * While current flows: chevrons with the current along the top rail and the return, and the anode's voltage from
 * REF as a tag. RESISTOR NONE: a note at R that the bench refuses NONE (the resistor stays drawn).
 */
function ledSheet(o: { supply: string; resistor: string; reversed: boolean; lit: boolean; flows: boolean; current: string; anode: string; refused: boolean }): Sheet {
  const parts: SheetPart[] = [
    { id: 'v1', kind: 'source_dc', at: { x: 1, y: 3 }, value: o.supply },
    { id: 'r', kind: 'resistor', at: { x: 4, y: 1 }, name: 'R', value: o.resistor },
    { id: 'led', kind: 'led', at: { x: 7, y: 3 }, rot: o.reversed ? 270 : 90, name: 'LED', ...(o.lit ? { look: 'lit' as const } : null) },
    { id: 'ref', kind: 'reference', at: { x: 4, y: 6 } },
  ];
  const wires: SheetWire[] = [
    { id: 'w_plus', net: 'plus', pts: [{ x: 1, y: 2 }, { x: 1, y: 1 }, { x: 3, y: 1 }] },
    { id: 'w_led', net: 'led', pts: [{ x: 5, y: 1 }, { x: 7, y: 1 }, { x: 7, y: 2 }] },
    { id: 'w_ret', net: 'ref', pts: [{ x: 7, y: 4 }, { x: 7, y: 5 }, { x: 1, y: 5 }, { x: 1, y: 4 }] },
  ];
  const tags: SheetTag[] = [];
  const arrows: SheetArrow[] = [];
  if (o.flows) {
    tags.push({ at: { x: 6, y: 1 }, text: o.anode, kind: 'volts', side: 'above' });
    arrows.push({ wire: 'w_plus', dir: 1, label: o.current }, { wire: 'w_ret', dir: 1 });
  }
  if (o.refused) tags.push({ at: { x: 2, y: 1 }, text: 'NONE REFUSED', kind: 'note', side: 'above' });
  return { cols: 9, rows: 7, parts, wires, tags, arrows };
}

/**
 * VIEW RECTIFIER (grid units). The output side is the same in both modes: the + rail (y 1) and the − rail (y 5)
 * run right to the output rings at x 16; the capacitor (+ plate up) at x 10 and the 1 kΩ load at x 13 hang between
 * them; REF sits on the − rail.
 *   HALF-WAVE: the source V1 at x 1, one diode on the + rail at x 4 (anode toward the source).
 *   FULL-WAVE: the bridge as two columns of two diodes (x 4 and x 8, every cathode pointing up toward the + rail),
 *   the source lying between them (its two terminals reach the middle of each column).
 */
function rectSheet(o: { mode: 'half' | 'full'; line: string; source: string; load: string; cap: string | null }): Sheet {
  const src: SheetPart =
    o.mode === 'half'
      ? { id: 'v1', kind: 'source_ac', at: { x: 1, y: 3 }, name: o.line, value: o.source }
      : { id: 'v1', kind: 'source_ac', at: { x: 6, y: 3 }, rot: 90, name: o.line, value: o.source };
  const diodes: SheetPart[] =
    o.mode === 'half'
      ? [{ id: 'd1', kind: 'diode', at: { x: 4, y: 1 } }]
      : [
          { id: 'd1', kind: 'diode', at: { x: 4, y: 2 }, rot: 270 },
          { id: 'd3', kind: 'diode', at: { x: 4, y: 4 }, rot: 270 },
          { id: 'd2', kind: 'diode', at: { x: 8, y: 2 }, rot: 270 },
          { id: 'd4', kind: 'diode', at: { x: 8, y: 4 }, rot: 270 },
        ];
  const parts: SheetPart[] = [
    src,
    ...diodes,
    ...(o.cap ? [{ id: 'c', kind: 'capacitor_polar', at: { x: 10, y: 3 }, rot: 90, name: 'C', value: o.cap } as SheetPart] : []),
    { id: 'rl', kind: 'resistor', at: { x: 13, y: 3 }, rot: 90, name: 'RL', value: o.load },
    { id: 'out_plus', kind: 'terminal', at: { x: 16, y: 1 }, name: '+' },
    { id: 'out_minus', kind: 'terminal', at: { x: 16, y: 5 }, name: '−' },
    { id: 'ref', kind: 'reference', at: { x: 11, y: 6 } },
  ];
  const input: SheetWire[] =
    o.mode === 'half'
      ? [
          { id: 'w_src', net: 'ac1', pts: [{ x: 1, y: 2 }, { x: 1, y: 1 }, { x: 3, y: 1 }] },
          { id: 'w_pos', net: 'pos', pts: [{ x: 5, y: 1 }, { x: 16, y: 1 }] },
          { id: 'w_neg', net: 'neg', pts: [{ x: 1, y: 4 }, { x: 1, y: 5 }, { x: 16, y: 5 }] },
        ]
      : [
          { id: 'w_ac1', net: 'ac1', pts: [{ x: 5, y: 3 }, { x: 4, y: 3 }] },
          { id: 'w_ac2', net: 'ac2', pts: [{ x: 7, y: 3 }, { x: 8, y: 3 }] },
          { id: 'w_pos', net: 'pos', pts: [{ x: 4, y: 1 }, { x: 16, y: 1 }] },
          { id: 'w_neg', net: 'neg', pts: [{ x: 4, y: 5 }, { x: 16, y: 5 }] },
        ];
  const wires: SheetWire[] = [
    ...input,
    ...(o.cap
      ? [
          { id: 'w_c', net: 'pos', pts: [{ x: 10, y: 1 }, { x: 10, y: 2 }] },
          { id: 'w_cr', net: 'neg', pts: [{ x: 10, y: 4 }, { x: 10, y: 5 }] },
        ]
      : []),
    { id: 'w_rl', net: 'pos', pts: [{ x: 13, y: 1 }, { x: 13, y: 2 }] },
    { id: 'w_rlr', net: 'neg', pts: [{ x: 13, y: 4 }, { x: 13, y: 5 }] },
  ];
  return { cols: 17, rows: 7, parts, wires };
}

/** A printed value in words for a screen reader ("9.091 mA" → "9.091 milliamps"). */
export function spoken(s: string): string {
  if (s === NO_READING) return 'no reading';
  return s
    .replace(/−/g, 'minus ')
    .replace(/ mA\b/g, ' milliamps')
    .replace(/ µA\b/g, ' microamps')
    .replace(/ mW\b/g, ' milliwatts')
    .replace(/ µW\b/g, ' microwatts')
    .replace(/ mV\b/g, ' millivolts')
    .replace(/ Hz\b/g, ' hertz')
    .replace(/ W\b/g, ' watts')
    .replace(/ V\b/g, ' volts');
}

/** Settings → the display (total and pure). */
export function model12(v: BenchValues): Model12 {
  const powered = isPowered(v);
  const view: 'led' | 'rectifier' = isLedView(v) ? 'led' : 'rectifier';
  const reversed = pick(v, 'led') === 'reversed';
  const noResistor = pick(v, 'resistor') === 'none';
  const mode: 'half' | 'full' = pick(v, 'rectifier') === 'full' ? 'full' : 'half';
  const lineHz = LINE_HZ[pick(v, 'line')] ?? 60;
  const capIn = pick(v, 'capacitor') === 'in';

  // ── the LED circuit (the engine decides the refusal and every number) ──
  const led = ledCircuit({ supplyVolts: powered ? LED_EXAMPLE.supplyVolts : 0, resistorOhms: noResistor ? null : LED_EXAMPLE.resistorOhms, reversed });
  const refused = !led.ok && led.reason === 'no_series_resistor';
  if (!led.ok && !refused) throw new Error(`lesson12Model: the diode engine refused the LED circuit (${led.reason})`);

  // ── the rectifier ──
  const params: RectParams = { mode, lineHz, diodes: 'drop', smoothing: capIn ? { ...RECT_SMOOTHING } : null };
  const rect = rectifier(params);
  if (!rect.ok) throw new Error(`lesson12Model: the diode engine refused the rectifier (${rect.reason})`);
  const live = powered && !refused;
  let source: number[];
  let output: number[];
  let smoothed: number[] | null;
  if (live) {
    const w = rectifiedWave(params, TRACE_SECONDS, TRACE_POINTS);
    if (!w.ok) throw new Error(`lesson12Model: the diode engine refused the trace (${w.reason})`);
    source = w.source;
    output = w.output;
    smoothed = w.smoothed;
  } else {
    const zeros = timeAxis(TRACE_SECONDS, TRACE_POINTS).map(() => 0);
    source = zeros;
    output = zeros;
    smoothed = capIn ? zeros : null;
  }

  const supplyLabel = fmtVolts(LED_EXAMPLE.supplyVolts);
  const resistorLabel = fmtOhms(LED_EXAMPLE.resistorOhms);
  const dropLabel = fmtVolts(led.ok ? led.forwardVolts : LED_FORWARD_VOLTS_DEFAULT);
  const iTxt = led.ok ? fmtAmps(led.amps) : NO_READING;
  const pTxt = led.ok ? fmtWatts(led.resistorWatts) : NO_READING;
  const peakTxt = refused ? NO_READING : live ? fmtVolts(rect.peakVolts) : fmtVolts(0);
  const rateTxt = live ? fmtHertz(rect.pulseHz) : NO_READING;
  const lineTxt = fmtHertz(lineHz);
  const sourceLabel = `${fmtVolts(RECT_SOURCE_PEAK_V)} PEAK AC`;
  // The schematic's value label: the circle with a wave already means AC (the KEY says so), and "6 V PEAK AC" has no
  // free place beside the FULL-WAVE bridge at 338 wide.
  const sheetSourceLabel = `${fmtVolts(RECT_SOURCE_PEAK_V)} PEAK`;
  const loadTxt = fmtOhms(RECT_SMOOTHING.loadOhms);

  // ── states ──
  let states: string[];
  if (refused) states = ['e12_refused_no_resistor'];
  else if (!powered) states = [view === 'led' ? 'e12_off' : 'e12_off_rectifier'];
  else if (view === 'led') states = [reversed ? 'e12_led_reversed' : 'e12_led_lit'];
  else if (mode === 'half') states = capIn ? ['e12_half_wave_smoothed', 'e12_half_wave'] : ['e12_half_wave'];
  else states = capIn ? ['e12_full_wave_smoothed', 'e12_full_wave'] : ['e12_full_wave'];

  // ── readouts ──
  const bezel: BezelItem[] =
    view === 'led'
      ? [
          { k: 'I', v: iTxt, vA11y: refused ? 'current: no reading, the bench refuses this circuit' : `current ${spoken(iTxt)} through the LED and the resistor` },
          { k: 'P', v: pTxt, vA11y: refused ? 'resistor heat: no reading, the bench refuses this circuit' : `${spoken(pTxt)} of heat in the resistor` },
        ]
      : [
          { k: 'PEAK', v: peakTxt, vA11y: refused ? 'peak: no reading, the bench refuses this circuit' : `${spoken(peakTxt)} at the output’s highest point` },
          {
            k: 'RATE',
            v: rateTxt,
            vA11y: refused ? 'rate: no reading, the bench refuses this circuit' : live ? `rate ${spoken(rateTxt)}: how many times a second the output’s pulses repeat` : 'rate: no reading, POWER is OFF so nothing repeats',
          },
        ];

  // ── the summary a blind learner hears ──
  const powerTxt = powered ? 'POWER is ON' : 'POWER is OFF';
  let summary: string;
  if (view === 'led') {
    const fitted = `a ${supplyLabel} supply, the ${resistorLabel} resistor and an LED fitted ${reversed ? 'the wrong way round' : 'the right way'}`;
    summary = refused
      ? `LED circuit: ${fitted}. The bench refuses RESISTOR NONE, so the ${resistorLabel} resistor stays in and I and P show no reading.`
      : `LED circuit: ${fitted}. ${powerTxt} and the LED is ${led.ok && led.lit ? 'lit' : 'dark'}. I reads ${iTxt} and P reads ${pTxt}.`;
  } else {
    const parts = `an isolated ${sourceLabel} source at ${lineTxt} feeds ${mode === 'full' ? 'a bridge of four diodes' : 'one diode'} and a ${loadTxt} load, ${capIn ? `with a ${fmtFarads(RECT_SMOOTHING.capacitanceF)} smoothing capacitor` : 'with no capacitor'}`;
    summary = refused
      ? `Rectifier circuit: ${parts}. The bench refuses RESISTOR NONE in the LED circuit, so PEAK and RATE show no reading.`
      : live
        ? `Rectifier circuit: ${parts}. ${powerTxt}. PEAK reads ${peakTxt} and RATE reads ${rateTxt}.`
        : `Rectifier circuit: ${parts}. ${powerTxt}, so the trace is flat at 0 V and PEAK reads 0 V.`;
  }

  const scene: Scene12 = {
    view,
    powered,
    refused,
    zeroLabel: '0 V',
    led: {
      supplyLabel,
      resistorLabel,
      resistorRefused: refused,
      orientation: reversed ? 'reversed' : 'right',
      lit: led.ok && led.lit,
      dropLabel,
      currentFlows: led.ok && led.amps > 0,
      currentLabel: iTxt,
    },
    rectifier: {
      mode,
      diodeCount: mode === 'full' ? 4 : 1,
      lineHz,
      lineLabel: lineTxt,
      sourceLabel,
      loadLabel: loadTxt,
      capacitor: capIn ? { label: fmtFarads(RECT_SMOOTHING.capacitanceF), plusTo: 'output_positive' } : null,
      outPlus: '+',
      outMinus: '−',
      pulseHz: live ? rect.pulseHz : null,
      rateLabel: rateTxt,
      peak: refused ? null : { volts: live ? rect.peakVolts : 0, label: peakTxt },
      trace: {
        t: timeAxis(TRACE_SECONDS, TRACE_POINTS),
        tEnd: TRACE_SECONDS,
        timeLabel: fmtSeconds(TRACE_SECONDS),
        vAxis: { ...TRACE_VOLTS_AXIS },
        source,
        output,
        smoothed,
        sourceLabel: 'CH1 SOURCE',
        outputLabel: 'CH2 OUT',
      },
      scope: {
        traces: [
          { id: 'source', label: 'CH1 SOURCE', samples: source.slice(0, -1), voltsPerDiv: SCOPE_VOLTS_PER_DIV, zeroDiv: 0, ink: 'a' },
          { id: 'out', label: 'CH2 OUT', samples: (smoothed ?? output).slice(0, -1), voltsPerDiv: SCOPE_VOLTS_PER_DIV, zeroDiv: 0, ink: 'b' },
        ],
        timePerDiv: TRACE_SECONDS / SCOPE_DIVS_X,
        caption: `${sourceLabel} · ${lineTxt}`,
      },
    },
    sheet:
      view === 'led'
        ? ledSheet({ supply: supplyLabel, resistor: resistorLabel, reversed, lit: led.ok && led.lit, flows: led.ok && led.amps > 0, current: iTxt, anode: dropLabel, refused })
        : rectSheet({ mode, line: lineTxt, source: sheetSourceLabel, load: loadTxt, cap: capIn ? fmtFarads(RECT_SMOOTHING.capacitanceF) : null }),
  };

  // KEY lines (lesson figure.key, in order): diode, LED, resistor, 5 V supply, AC source, bridge, smoothing
  // capacitor, output rings, REF, current arrows, CH1 SOURCE, CH2 OUT, the 0 V flags.
  const flows = led.ok && led.amps > 0;
  const keyHere =
    view === 'led'
      ? [false, true, true, true, false, false, false, false, true, flows, false, false, false]
      : [true, false, true, false, true, mode === 'full', capIn, true, true, false, true, true, true];
  return { states, ...(refused ? { refused: true } : null), bezel, summary, keyHere, scene };
}
