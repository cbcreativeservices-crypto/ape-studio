/**
 * Electronics Workbench Lab — Lesson 15 bench, the PURE half ("Preamps,
 * buffers and summing", data/lesson15.ts). Settings → the lesson's states, the
 * readouts, the spoken summary and a plain-data SCENE for the drawing half.
 *
 * Every number comes from engine/stages.ts (summingAmp, summingWave,
 * uncorrelatedSum, differentialReceiver, differentialWave, sourceLoading) and
 * engine/signal.ts (rmsOf), printed with engine/fmt.ts. Node-loadable, pure.
 *
 * Views (VIEW, works with POWER on):
 *   SUMMING       IN 1 and IN 2, 100 mV peak each, through 10 kΩ each into an
 *                 inverting stage with RF 10 kΩ. SAME SIGNAL: both 1 kHz;
 *                 PHASE 180° flips IN 2. DIFFERENT SIGNALS: IN 1 1 kHz, IN 2
 *                 1.5 kHz (unrelated: their RMS adds by power; the trace is the
 *                 stage's output, the sum of the two rendered waves, inverted).
 *   BALANCED  hot +100 mV, cold −100 mV at the signal's peak; NOISE adds
 *                 +200 mV to both; ideal receiver, output = hot − cold.
 *   LOADING       the lesson's pickup: 100 mV behind RS 10 kΩ into RIN 10 kΩ;
 *                 BUFFER IN puts a 1 MΩ, gain 1 buffer between them.
 * START has POWER ON. BUFFER is a circuit change (locked while POWER is ON);
 * a change refused with POWER ON has no state: the lock says why. PHASE and SOURCES work only in
 * SUMMING, NOISE only in BALANCED, BUFFER only in LOADING (`lockedWhen`).
 */
import type { BezelItem } from '../../rack/rackTypes';
import { isPowered, pick, type BenchValues, type DockControl } from '../bench/benchTypes.ts';
import { differentialReceiver, differentialWave, sourceLoading, summingAmp, summingWave, uncorrelatedSum, type Refusal } from '../engine/stages.ts';
import { rmsOf } from '../engine/signal.ts';
import { fmtDb, fmtHertz, fmtOhms, fmtRatio, fmtVolts, NO_READING } from '../engine/fmt.ts';
import { say } from './lesson13Model.ts';
import type { Sheet, SheetPart, SheetTag, SheetWire } from '../art/schematic/sheet.ts';
import type { Ink } from '../art/panels/geometry.ts';

export const START_15: BenchValues = { power: 'on', view: 'summing', phase: '0_deg', sources: 'same', noise: 'off', buffer: 'out' };

const ONLY_IN = (view: string, viewLabel: string, what: string) => (v: BenchValues): string | null =>
  pick(v, 'view') === view ? null : `${what} belongs to the ${viewLabel} view. Pick VIEW ${viewLabel} first.`;

const PHASE_LABEL: Readonly<Record<string, string>> = { '0_deg': '0°', '180_deg': '180°' };

export const CONTROLS_15: readonly DockControl[] = [
  { id: 'power', kind: 'keys', options: [{ id: 'off', label: 'OFF' }, { id: 'on', label: 'ON' }] },
  {
    id: 'view',
    kind: 'keys',
    options: [
      { id: 'summing', label: 'SUMMING' },
      { id: 'differential', label: 'BALANCED' },
      { id: 'loading', label: 'LOADING' },
    ],
  },
  {
    id: 'phase',
    kind: 'keys',
    options: [
      { id: '0_deg', label: PHASE_LABEL['0_deg'] },
      { id: '180_deg', label: PHASE_LABEL['180_deg'] },
    ],
    lockedWhen: ONLY_IN('summing', 'SUMMING', 'PHASE'),
  },
  {
    id: 'sources',
    kind: 'keys',
    options: [
      { id: 'same', label: 'SAME SIGNAL' },
      { id: 'different', label: 'DIFFERENT SIGNALS' },
    ],
    lockedWhen: ONLY_IN('summing', 'SUMMING', 'SOURCES'),
  },
  {
    id: 'noise',
    kind: 'keys',
    options: [
      { id: 'off', label: 'OFF' },
      { id: 'plus_200_mv', label: '+200 mV' },
    ],
    lockedWhen: ONLY_IN('differential', 'BALANCED', 'NOISE'),
  },
  {
    id: 'buffer',
    kind: 'keys',
    circuit: true,
    options: [
      { id: 'out', label: 'OUT' },
      { id: 'in', label: 'IN' },
    ],
    lockedWhen: ONLY_IN('loading', 'LOADING', 'BUFFER'),
  },
];

/** The bezel share of a short input cell (IN 1 PK, IN 2 PK, PICKUP) against 1 for the others. */
export const INPUT_CELL_FLEX_15 = 0.8;

export const ANCHORS_15: readonly string[] = ['drawing'];

/* ── the lesson's values ───────────────────────────────────────────────── */
const R_OHMS = 10_000; // each input resistor and RF
const IN_PEAK_V = 0.1;
const IN1_HZ = 1000;
const IN2_DIFFERENT_HZ = 1500;
const PHASE_DEG: Readonly<Record<string, number>> = { '0_deg': 0, '180_deg': 180 };
const DIFF_SIGNAL_V = 0.1;
const NOISE_V: Readonly<Record<string, number>> = { off: 0, plus_200_mv: 0.2 };
const PICKUP = { sourceOhms: 10_000, loadOhms: 10_000, bufferInputOhms: 1_000_000, sourceVolts: 0.1 } as const;
/** Two cycles of 1 kHz: also the 2 ms repeat of 1 kHz + 1.5 kHz. */
const WAVE_END_S = 0.002;
const WAVE_N = 401;
const SCOPE_BOX = { tEndS: WAVE_END_S, vMin: -0.4, vMax: 0.4, voltsPerDiv: 0.1 } as const;

/* ── the scene ─────────────────────────────────────────────────────────── */
export type Scene15Input = { label: 'IN 1' | 'IN 2'; peakLabel: string; freqLabel: string; resistorLabel: string; phaseLabel: string; flipped: boolean };
export type Scene15Box = { tEndS: number; vMin: number; vMax: number; voltsPerDiv: number };
export type Scene15Summing = {
  view: 'summing';
  powered: boolean;
  sources: 'same' | 'different';
  inputs: readonly [Scene15Input, Scene15Input];
  rf: { label: 'RF'; valueLabel: string };
  sumLabel: 'SUM';
  /** The output in words beside OUT; nulls with the power off. */
  out: {
    /** Size of the sum before the stage turns it upside down ("200 mV"); SAME SIGNAL only. */
    sumPeakLabel: string | null;
    /** The output peak, signed against IN 1 ("−200 mV", "0 V"); SAME SIGNAL only. */
    signedPeakLabel: string | null;
    rmsLabel: string | null;
    /** RMS the same two inputs would give in step (DIFFERENT SIGNALS, for comparison). */
    inStepRmsLabel: string | null;
    cancelled: boolean;
  };
  /** IN 1, IN 2 and OUT over time (volts); null with the power off. */
  scope: (Scene15Box & { t: readonly number[]; in1: readonly number[]; in2: readonly number[]; out: readonly number[] }) | null;
  referenceLabel: 'REF';
};
export type Scene15Differential = {
  view: 'differential';
  powered: boolean;
  /** Values at the signal's peak; nulls with the power off. */
  hot: { label: 'HOT'; peakLabel: string | null };
  cold: { label: 'COLD'; peakLabel: string | null };
  noise: { on: boolean; label: 'NOISE'; valueLabel: string | null };
  out: { valueLabel: string | null };
  scope: (Scene15Box & { t: readonly number[]; hot: readonly number[]; cold: readonly number[]; out: readonly number[] }) | null;
  referenceLabel: 'REF';
};
export type Scene15Loading = {
  view: 'loading';
  powered: boolean;
  source: { label: 'PICKUP'; voltsLabel: string };
  rs: { label: 'RS'; valueLabel: string };
  rin: { label: 'RIN'; valueLabel: string };
  buffer: { in: boolean; label: 'BUF'; inputLabel: string; gainLabel: string };
  /** Volts at the buffer's input and at RIN; nulls with the power off (and at the buffer with BUFFER OUT). */
  atBuffer: string | null;
  atInput: string | null;
  levelDb: string | null;
  referenceLabel: 'REF';
};
/** What a view decides, before its schematic is drawn from it. */
export type Scene15Base = Scene15Summing | Scene15Differential | Scene15Loading;
/** The scene with its schematic (art/schematic) and, in SUMMING and BALANCED, its scope (art/panels
 *  ScopePanel), both drawn as they are. */
export type Scene15 = Scene15Base & { sheet: Sheet; scopePanel: ScopePanel15 | null };
/** A ScopePanel's content: 1 to 3 traces and the time base. */
export type ScopePanel15 = {
  traces: readonly { id: string; label: string; samples: readonly number[]; voltsPerDiv: number; zeroDiv: number; ink: Ink }[];
  timePerDiv: number;
};

export type Model15 = { states: string[]; refused?: boolean; bezel: BezelItem[]; summary: string; keyHere?: boolean[]; scene: Scene15 };
type Model15Raw = Omit<Model15, 'scene'> & { scene: Scene15Base };

/* KEY lines: triangle, IN 1/IN 2, RF, SUM, HOT/COLD, NOISE, RS, RIN, BUF, REF, then (FX5) the glowing wire
 * (CG-3-021), the voltage beside a wire (EX-D-012), the scope's CH1-CH3 traces and its 0 V flags, the PICKUP frame
 * and OUT (CG-3-030). The scope is drawn in SUMMING and BALANCED (flat traces while the power is off). */
const liveKeys = (powered: boolean, scope: boolean) => [powered, powered, scope, scope];
const keySumming = (powered: boolean) => [true, true, true, true, false, false, false, false, false, true, ...liveKeys(powered, true), false, true];
const keyDifferential = (noise: boolean, powered: boolean) => [true, false, false, false, true, noise, false, false, false, true, ...liveKeys(powered, true), false, true];
const keyLoading = (buf: boolean, powered: boolean) => [buf, false, false, false, false, false, true, true, buf, true, ...liveKeys(powered, false), true, false];

const off = (k: string, kNarrow?: string): BezelItem => ({ k, ...(kNarrow ? { kNarrow } : {}), v: NO_READING, vA11y: 'no reading' });
function must<T>(r: T | Refusal): T {
  if ((r as { ok: boolean }).ok === false) throw new Error('lesson15Model: an engine refused a setting the dock offers');
  return r as T;
}

function summing(v: BenchValues): Model15Raw {
  const on = isPowered(v);
  const sources = pick(v, 'sources') === 'different' ? 'different' : 'same';
  const phaseId = pick(v, 'phase') === '180_deg' ? '180_deg' : '0_deg';
  const phase = PHASE_DEG[phaseId];
  const f2 = sources === 'different' ? IN2_DIFFERENT_HZ : IN1_HZ;
  const peakL = fmtVolts(IN_PEAK_V);
  const rL = fmtOhms(R_OHMS);
  const inputs: [Scene15Input, Scene15Input] = [
    { label: 'IN 1', peakLabel: peakL, freqLabel: fmtHertz(IN1_HZ), resistorLabel: rL, phaseLabel: PHASE_LABEL['0_deg'], flipped: false },
    { label: 'IN 2', peakLabel: peakL, freqLabel: fmtHertz(f2), resistorLabel: rL, phaseLabel: PHASE_LABEL[phaseId], flipped: phase === 180 },
  ];
  const base = { view: 'summing' as const, sources: sources as Scene15Summing['sources'], inputs, rf: { label: 'RF' as const, valueLabel: rL }, sumLabel: 'SUM' as const, referenceLabel: 'REF' as const };
  const circuit = `SUMMING view: IN 1 and IN 2, ${say(peakL)} peak each, each through its own resistor of ${say(rL)} into an inverting stage with RF ${say(rL)}.`;

  if (!on) {
    return {
      states: ['e15_off'],
      bezel: [off('IN 1 PK', 'IN 1'), off('IN 2 PK', 'IN 2'), off('OUT PK', 'OUT')],
      summary: `${circuit} Power off: the readouts show no reading.`,
      keyHere: keySumming(false),
      scene: { ...base, powered: false, out: { sumPeakLabel: null, signedPeakLabel: null, rmsLabel: null, inStepRmsLabel: null, cancelled: false }, scope: null },
    };
  }

  const wave = must(
    summingWave(
      {
        rf: R_OHMS,
        inputs: [
          { peak: IN_PEAK_V, phaseDeg: 0, rOhms: R_OHMS, freqHz: IN1_HZ },
          { peak: IN_PEAK_V, phaseDeg: phase, rOhms: R_OHMS, freqHz: f2 },
        ],
      },
      WAVE_END_S,
      WAVE_N,
    ),
  );
  const scope = { ...SCOPE_BOX, t: wave.t, in1: wave.inputs[0], in2: wave.inputs[1], out: wave.output };
  // FX5 round 5 (WK3-D-15-02): the spoken label ends on the sub line's own text (1 kHz), so the rack does not read the
  // frequency twice (rack/bezelRules.ts bezelCellSaid reads the sub only when the label lacks it).
  // A short input cell gives room to the 8-character readouts (141.4 mV) so every value fits whole in its cell on a
  // 360 dp phone (338 wide panel, EW_WIDTH_RULING 2026-12-15).
  const in1Item: BezelItem = { k: 'IN 1 PK', kNarrow: 'IN 1', flex: INPUT_CELL_FLEX_15, v: peakL, sub: inputs[0].freqLabel, vA11y: `input 1: ${say(peakL)} peak at ${inputs[0].freqLabel}` };
  const in2Item: BezelItem = {
    k: 'IN 2 PK',
    kNarrow: 'IN 2',
    flex: INPUT_CELL_FLEX_15,
    v: peakL,
    sub: inputs[1].freqLabel,
    vA11y: `input 2: ${say(peakL)} peak at ${inputs[1].freqLabel}${phase === 180 ? ', upside down' : ''}`,
  };

  if (sources === 'same') {
    const s = must(summingAmp({ rf: R_OHMS, inputs: [{ peak: IN_PEAK_V, phaseDeg: 0, rOhms: R_OHMS }, { peak: IN_PEAK_V, phaseDeg: phase, rOhms: R_OHMS }] }));
    const rms = must(rmsOf('sine', s.outputPeak));
    const signedL = fmtVolts(s.signedPeakVsInput1);
    const rmsL = fmtVolts(rms.rms);
    return {
      states: [s.cancelled ? 'e15_sum_cancel' : 'e15_sum_same'],
      bezel: [
        in1Item,
        in2Item,
        { k: 'OUT PK', kNarrow: 'OUT', v: signedL, vA11y: s.cancelled ? 'the output is a flat line at 0 volts' : `${say(fmtVolts(s.outputPeak))} peak out, upside down` },
        { k: 'OUT RMS', kNarrow: 'RMS', v: rmsL, vA11y: `${say(rmsL)} RMS out` },
      ],
      summary: s.cancelled
        ? `${circuit} Power on, IN 2 flipped upside down: the two inputs cancel, and the output is a flat line at 0 volts.`
        : `${circuit} Power on, the two inputs in step: they add to ${say(fmtVolts(s.outputPeak))} peak, and the stage turns the sum upside down, so the output reads ${say(signedL)} peak, ${say(rmsL)} RMS.`,
      keyHere: keySumming(true),
      scene: { ...base, powered: true, out: { sumPeakLabel: fmtVolts(s.outputPeak), signedPeakLabel: signedL, rmsLabel: rmsL, inStepRmsLabel: null, cancelled: s.cancelled }, scope },
    };
  }

  const each = must(rmsOf('sine', IN_PEAK_V));
  const u = must(uncorrelatedSum({ rf: R_OHMS, inputs: [{ rmsVolts: each.rms, rOhms: R_OHMS }, { rmsVolts: each.rms, rOhms: R_OHMS }] }));
  const rmsL = fmtVolts(u.outputRms);
  const stepL = fmtVolts(u.coherentInPhaseRms);
  return {
    states: ['e15_sum_different'],
    bezel: [
      in1Item,
      in2Item,
      { k: 'OUT RMS', kNarrow: 'RMS', v: rmsL, vA11y: `${say(rmsL)} RMS out` },
      { k: 'IN STEP', kNarrow: 'STEP', v: stepL, vA11y: `${say(stepL)} RMS if the two inputs were the same signal in step` },
    ],
    summary: `${circuit} Power on, IN 1 at ${say(inputs[0].freqLabel)} and IN 2 at ${say(inputs[1].freqLabel)}: the output reads ${say(rmsL)} RMS, against ${say(stepL)} RMS for two signals in step.`,
    keyHere: keySumming(true),
    scene: { ...base, powered: true, out: { sumPeakLabel: null, signedPeakLabel: null, rmsLabel: rmsL, inStepRmsLabel: stepL, cancelled: false }, scope },
  };
}

function differential(v: BenchValues): Model15Raw {
  const on = isPowered(v);
  const noiseId = pick(v, 'noise') === 'plus_200_mv' ? 'plus_200_mv' : 'off';
  const cm = NOISE_V[noiseId];
  const noiseOn = cm !== 0;
  const circuit = `BALANCED view: a hot wire and a cold wire into a differential receiver${noiseOn ? ', with 200 millivolts of interference on both wires' : ''}.`;
  const base = { view: 'differential' as const, referenceLabel: 'REF' as const };
  if (!on) {
    return {
      states: ['e15_off'],
      bezel: [off('HOT'), off('COLD'), off('NOISE'), off('OUT')],
      summary: `${circuit} Power off: the readouts show no reading.`,
      keyHere: keyDifferential(noiseOn, false),
      scene: {
        ...base,
        powered: false,
        hot: { label: 'HOT', peakLabel: null },
        cold: { label: 'COLD', peakLabel: null },
        noise: { on: noiseOn, label: 'NOISE', valueLabel: null },
        out: { valueLabel: null },
        scope: null,
      },
    };
  }
  const d = must(differentialReceiver({ plusSignal: DIFF_SIGNAL_V, minusSignal: -DIFF_SIGNAL_V, commonMode: cm }));
  const w = must(differentialWave({ signalPeak: DIFF_SIGNAL_V, commonMode: cm }, WAVE_END_S, WAVE_N));
  const hotL = fmtVolts(d.plusTotal);
  const coldL = fmtVolts(d.minusTotal);
  const noiseL = fmtVolts(cm);
  const outL = fmtVolts(d.output);
  return {
    states: [noiseOn ? 'e15_diff_noise' : 'e15_diff_clean'],
    bezel: [
      { k: 'HOT', v: hotL, vA11y: `the hot wire reads ${say(hotL)} at the signal's peak` },
      { k: 'COLD', v: coldL, vA11y: `the cold wire reads ${say(coldL)} at the signal's peak` },
      { k: 'NOISE', v: noiseL, vA11y: `${say(noiseL)} of interference on both wires` },
      { k: 'OUT', v: outL, vA11y: `the receiver puts out ${say(outL)}` },
    ],
    summary: `${circuit} Power on: at the signal's peak the hot wire reads ${say(hotL)} and the cold wire ${say(coldL)}, and the receiver puts out the difference, ${say(outL)}.`,
    keyHere: keyDifferential(noiseOn, true),
    scene: {
      ...base,
      powered: true,
      hot: { label: 'HOT', peakLabel: hotL },
      cold: { label: 'COLD', peakLabel: coldL },
      noise: { on: noiseOn, label: 'NOISE', valueLabel: noiseOn ? `+${noiseL}` : null },
      out: { valueLabel: outL },
      scope: { ...SCOPE_BOX, t: w.t, hot: w.hot, cold: w.cold, out: w.output },
    },
  };
}

function loading(v: BenchValues): Model15Raw {
  const on = isPowered(v);
  const buffered = pick(v, 'buffer') === 'in';
  const l = must(sourceLoading({ ...PICKUP, buffered }));
  const srcL = fmtVolts(PICKUP.sourceVolts);
  const rsL = fmtOhms(PICKUP.sourceOhms);
  const rinL = fmtOhms(PICKUP.loadOhms);
  const bufInL = fmtOhms(PICKUP.bufferInputOhms);
  const sceneBase = {
    view: 'loading' as const,
    source: { label: 'PICKUP' as const, voltsLabel: srcL },
    rs: { label: 'RS' as const, valueLabel: rsL },
    rin: { label: 'RIN' as const, valueLabel: rinL },
    buffer: { in: buffered, label: 'BUF' as const, inputLabel: bufInL, gainLabel: fmtRatio(1) },
    referenceLabel: 'REF' as const,
  };
  const circuit = `LOADING view: a pickup making ${say(srcL)}, with ${say(rsL)} of source impedance, feeding an input of ${say(rinL)}${buffered ? ` through a buffer with a ${say(bufInL)} input and a gain of 1` : ' directly'}.`;
  if (!on) {
    return {
      states: ['e15_off'],
      bezel: buffered ? [off('PICKUP'), off('BUF IN'), off('INPUT'), off('LEVEL')] : [off('PICKUP'), off('INPUT'), off('LEVEL')],
      summary: `${circuit} Power off: the readouts show no reading.`,
      keyHere: keyLoading(buffered, false),
      scene: { ...sceneBase, powered: false, atBuffer: null, atInput: null, levelDb: null },
    };
  }
  const atL = fmtVolts(l.loadVolts);
  const dbL = fmtDb(l.keptDb);
  // The short PICKUP cell gives room to the 8-character readouts (99.01 mV, −0.09 dB) at 338 wide (EW_WIDTH_RULING).
  const pickup: BezelItem = { k: 'PICKUP', flex: INPUT_CELL_FLEX_15, v: srcL, vA11y: `the pickup makes ${say(srcL)}` };
  const input: BezelItem = { k: 'INPUT', v: atL, vA11y: `the input of ${say(rinL)} receives ${say(atL)}` };
  const level: BezelItem = { k: 'LEVEL', v: dbL, vA11y: `${say(dbL)} against the pickup's own level` };
  return {
    states: [buffered ? 'e15_load_buffered' : 'e15_load_direct'],
    bezel: buffered ? [pickup, { k: 'BUF IN', kNarrow: 'BUF', v: atL, vA11y: `the buffer's input receives ${say(atL)}` }, input, level] : [pickup, input, level],
    summary: `${circuit} Power on: the input of ${say(rinL)} receives ${say(atL)}, ${say(dbL)} against the pickup's own ${say(srcL)}.`,
    keyHere: keyLoading(buffered, true),
    scene: { ...sceneBase, powered: true, atBuffer: buffered ? atL : null, atInput: atL, levelDb: dbL },
  };
}

/* ── the schematics (grid units; pins from art/schematic/sheet.ts PINS) ── */

/**
 * SUMMING: U at (11, 4), drawn with its − input on top (flip): − (9, 3), + (9, 5), output (13, 4). IN 1 and IN 2 are
 * terminals on the rows y 2 and y 4, each through its own 10 kΩ resistor to the SUM node, the upright wire at x 8,
 * whose middle runs into the − input; RF runs along the top row from the SUM node to the output's feedback wire.
 * The + input's short wire ends on REF. Each input's wire carries its frequency (and, under it, 180° on a flipped IN 2); the
 * output wire carries the output peak (SAME SIGNAL) or its RMS (DIFFERENT SIGNALS) while the power is on.
 */
export function summingSheet(sc: Scene15Summing): Sheet {
  const look = sc.powered ? ('live' as const) : undefined;
  const [a, b] = sc.inputs;
  const tags: SheetTag[] = [
    { at: { x: 2.5, y: 2 }, text: a.freqLabel, kind: 'note', side: 'above' },
    { at: { x: 2.5, y: 4 }, text: b.freqLabel, kind: 'note', side: 'above' },
    { at: { x: 8, y: 3 }, text: sc.sumLabel, kind: 'name', side: 'left' },
  ];
  if (b.flipped) tags.push({ at: { x: 2.5, y: 4 }, text: b.phaseLabel, kind: 'note', side: 'below' });
  const outWords = sc.out.signedPeakLabel ?? (sc.out.rmsLabel ? `${sc.out.rmsLabel} RMS` : null);
  if (sc.powered && outWords) tags.push({ at: { x: 15.5, y: 4 }, text: outWords, kind: 'volts', side: 'above' });
  return {
    cols: 18,
    rows: 7,
    parts: [
      { id: 'in1', kind: 'terminal', at: { x: 1, y: 2 }, name: a.label },
      { id: 'in2', kind: 'terminal', at: { x: 1, y: 4 }, name: b.label },
      { id: 'r1', kind: 'resistor', at: { x: 5, y: 2 }, value: a.resistorLabel },
      { id: 'r2', kind: 'resistor', at: { x: 5, y: 4 }, value: b.resistorLabel },
      { id: 'rf', kind: 'resistor', at: { x: 11, y: 1 }, name: sc.rf.label, value: sc.rf.valueLabel },
      { id: 'u', kind: 'opamp', at: { x: 11, y: 4 }, flip: true },
      { id: 'out', kind: 'terminal', at: { x: 17, y: 4 }, name: 'OUT' },
      { id: 'ref', kind: 'reference', at: { x: 8, y: 6 } },
    ],
    wires: [
      { id: 'w_in1', net: 'in1', pts: [{ x: 1, y: 2 }, { x: 4, y: 2 }], look },
      { id: 'w_in2', net: 'in2', pts: [{ x: 1, y: 4 }, { x: 4, y: 4 }], look },
      { id: 'w_sum', net: 'sum', pts: [{ x: 10, y: 1 }, { x: 8, y: 1 }, { x: 8, y: 4 }, { x: 6, y: 4 }], look },
      { id: 'w_s1', net: 'sum', pts: [{ x: 6, y: 2 }, { x: 8, y: 2 }], look },
      { id: 'w_sm', net: 'sum', pts: [{ x: 8, y: 3 }, { x: 9, y: 3 }], look },
      { id: 'w_p', net: 'ref', pts: [{ x: 9, y: 5 }, { x: 8, y: 5 }] },
      { id: 'w_out', net: 'out', pts: [{ x: 13, y: 4 }, { x: 17, y: 4 }], look },
      { id: 'w_fb', net: 'out', pts: [{ x: 14, y: 4 }, { x: 14, y: 1 }, { x: 12, y: 1 }], look },
    ],
    tags,
  };
}

/**
 * BALANCED: a difference amplifier with four equal resistors (gain 1). U at (13, 4), − input on top (flip):
 * COLD runs along y 2 through 10 kΩ and steps down into the − input, RF on the top row back from the output; HOT runs
 * along y 6 through 10 kΩ and steps up into the + input (rows 2 and 6 leave room for both NOISE sources' words at
 * 338 wide, EW_WIDTH_RULING 2026-12-15), which a fourth 10 kΩ holds to REF. With NOISE on, a NOISE source of +200 mV sits
 * in series on each wire, the same on both. Each wire carries its reading at the signal's peak while the power is on.
 */
export function differentialSheet(sc: Scene15Differential): Sheet {
  const look = sc.powered ? ('live' as const) : undefined;
  const r = fmtOhms(R_OHMS);
  const parts: SheetPart[] = [
    { id: 'cold', kind: 'terminal', at: { x: 1, y: 2 }, name: sc.cold.label },
    { id: 'hot', kind: 'terminal', at: { x: 1, y: 6 }, name: sc.hot.label },
    { id: 'rc', kind: 'resistor', at: { x: 8, y: 2 }, value: r },
    { id: 'rh', kind: 'resistor', at: { x: 8, y: 6 }, value: r },
    { id: 'rf', kind: 'resistor', at: { x: 13, y: 1 }, name: 'RF', value: r },
    { id: 'rp', kind: 'resistor', at: { x: 13, y: 6 }, value: r },
    { id: 'u', kind: 'opamp', at: { x: 13, y: 4 }, flip: true },
    { id: 'out', kind: 'terminal', at: { x: 19, y: 4 }, name: 'OUT' },
    { id: 'ref', kind: 'reference', at: { x: 15, y: 7 } },
  ];
  const wires: SheetWire[] = [];
  if (sc.noise.on) {
    const value = sc.noise.valueLabel ?? undefined;
    parts.push(
      { id: 'nc', kind: 'source_dc', at: { x: 3, y: 2 }, rot: 90, name: sc.noise.label, value },
      { id: 'nh', kind: 'source_dc', at: { x: 3, y: 6 }, rot: 90, name: sc.noise.label, value },
    );
    wires.push(
      { id: 'w_c0', net: 'cold0', pts: [{ x: 1, y: 2 }, { x: 2, y: 2 }], look },
      { id: 'w_c', net: 'cold', pts: [{ x: 4, y: 2 }, { x: 7, y: 2 }], look },
      { id: 'w_h0', net: 'hot0', pts: [{ x: 1, y: 6 }, { x: 2, y: 6 }], look },
      { id: 'w_h', net: 'hot', pts: [{ x: 4, y: 6 }, { x: 7, y: 6 }], look },
    );
  } else {
    wires.push(
      { id: 'w_c', net: 'cold', pts: [{ x: 1, y: 2 }, { x: 7, y: 2 }], look },
      { id: 'w_h', net: 'hot', pts: [{ x: 1, y: 6 }, { x: 7, y: 6 }], look },
    );
  }
  wires.push(
    { id: 'w_m', net: 'minus', pts: [{ x: 9, y: 2 }, { x: 10, y: 2 }, { x: 10, y: 3 }, { x: 11, y: 3 }], look },
    { id: 'w_rf', net: 'minus', pts: [{ x: 10, y: 2 }, { x: 10, y: 1 }, { x: 12, y: 1 }], look },
    { id: 'w_p', net: 'plus', pts: [{ x: 9, y: 6 }, { x: 10, y: 6 }, { x: 10, y: 5 }, { x: 11, y: 5 }], look },
    { id: 'w_rp', net: 'plus', pts: [{ x: 10, y: 6 }, { x: 12, y: 6 }], look },
    { id: 'w_ref', net: 'ref', pts: [{ x: 14, y: 6 }, { x: 15, y: 6 }] },
    { id: 'w_out', net: 'out', pts: [{ x: 15, y: 4 }, { x: 19, y: 4 }], look },
    { id: 'w_fb', net: 'out', pts: [{ x: 16, y: 4 }, { x: 16, y: 1 }, { x: 14, y: 1 }], look },
  );
  const tags: SheetTag[] = [];
  if (sc.powered) {
    if (sc.cold.peakLabel) tags.push({ at: { x: 5.5, y: 2 }, text: sc.cold.peakLabel, kind: 'volts', side: 'above' });
    if (sc.hot.peakLabel) tags.push({ at: { x: 5.5, y: 6 }, text: sc.hot.peakLabel, kind: 'volts', side: 'above' });
    if (sc.out.valueLabel) tags.push({ at: { x: 17.5, y: 4 }, text: sc.out.valueLabel, kind: 'volts', side: 'above' });
  }
  return { cols: 20, rows: 8, parts, wires, tags };
}

/**
 * LOADING: the pickup is drawn as what this model says it is, inside a dashed frame named PICKUP: a 100 mV source and
 * its 10 kΩ source impedance RS in series. RS feeds the input row y 2; RIN (upright) runs from that row down to the
 * return wire y 5, which carries REF and comes back to the source. BUFFER IN puts BUF, an op-amp wired as a follower
 * (its output fed straight back to its − input), between RS and RIN, its input impedance printed under its name
 * ("IN 1 MΩ"); the sheet widens to make room for it. The voltage tags sit on the wire each one
 * names: at the buffer's input, and at RIN.
 */
export function loadingSheet(sc: Scene15Loading): Sheet {
  const look = sc.powered ? ('live' as const) : undefined;
  const rinX = sc.buffer.in ? 17 : 13;
  const parts: SheetPart[] = [
    { id: 'src', kind: 'source_ac', at: { x: 1, y: 3 }, value: sc.source.voltsLabel },
    { id: 'rs', kind: 'resistor', at: { x: 5, y: 2 }, name: sc.rs.label, value: sc.rs.valueLabel },
    { id: 'rin', kind: 'resistor', at: { x: rinX, y: 3 }, rot: 90, name: sc.rin.label, value: sc.rin.valueLabel },
    { id: 'ref', kind: 'reference', at: { x: 9, y: 6 } },
  ];
  const wires: SheetWire[] = [
    { id: 'w_src', net: 'src', pts: [{ x: 1, y: 2 }, { x: 4, y: 2 }], look },
    { id: 'w_ret', net: 'ref', pts: [{ x: rinX, y: 4 }, { x: rinX, y: 5 }, { x: 1, y: 5 }, { x: 1, y: 4 }], look },
  ];
  const tags: SheetTag[] = [];
  if (sc.buffer.in) {
    parts.push({ id: 'buf', kind: 'opamp', at: { x: 12, y: 3 }, name: sc.buffer.label, value: `IN ${sc.buffer.inputLabel}` });
    wires.push(
      { id: 'w_bin', net: 'bufin', pts: [{ x: 6, y: 2 }, { x: 10, y: 2 }], look },
      { id: 'w_bout', net: 'in', pts: [{ x: 14, y: 3 }, { x: 15, y: 3 }, { x: 15, y: 2 }, { x: rinX, y: 2 }], look },
      { id: 'w_bfb', net: 'in', pts: [{ x: 15, y: 3 }, { x: 15, y: 4.5 }, { x: 9, y: 4.5 }, { x: 9, y: 4 }, { x: 10, y: 4 }], look },
    );
    if (sc.atBuffer) tags.push({ at: { x: 8.5, y: 2 }, text: sc.atBuffer, kind: 'volts', side: 'above' });
  } else {
    wires.push({ id: 'w_in', net: 'in', pts: [{ x: 6, y: 2 }, { x: rinX, y: 2 }], look });
  }
  if (sc.atInput) tags.push({ at: { x: rinX - 1.5, y: 2 }, text: sc.atInput, kind: 'volts', side: 'above' });
  return { cols: rinX + 2, rows: 7, parts, wires, tags, frames: [{ x: 0, y: 0.5, w: 6.5, h: 4, title: sc.source.label }] };
}

/**
 * The scope as drawn (SUMMING: CH1 IN 1, CH2 IN 2, CH3 OUT; BALANCED: CH1 HOT, CH2 COLD, CH3 OUT; inks a, b, c
 * in channel order), 100 mV a division with 0 V on the center line, 200 µs a division. Each wave's last point
 * (t = 2 ms) is dropped: the panel spreads its samples evenly over the 10 divisions. With the power off the three
 * traces lie flat at 0 V, as a scope shows an unpowered circuit. LOADING has no scope.
 */
export function scopePanel15(sc: Scene15Base): ScopePanel15 | null {
  if (sc.view === 'loading') return null;
  const box = SCOPE_BOX;
  const flat = Array.from({ length: WAVE_N - 1 }, () => 0);
  const tr = (id: string, label: string, w: readonly number[] | null, ink: Ink) => ({ id, label, samples: w ? w.slice(0, -1) : flat, voltsPerDiv: box.voltsPerDiv, zeroDiv: 0, ink });
  const timePerDiv = box.tEndS / 10;
  if (sc.view === 'summing') {
    const s = sc.scope;
    return { traces: [tr('in1', 'CH1 IN 1', s?.in1 ?? null, 'a'), tr('in2', 'CH2 IN 2', s?.in2 ?? null, 'b'), tr('out', 'CH3 OUT', s?.out ?? null, 'c')], timePerDiv };
  }
  const d = sc.scope;
  return { traces: [tr('hot', 'CH1 HOT', d?.hot ?? null, 'a'), tr('cold', 'CH2 COLD', d?.cold ?? null, 'b'), tr('out', 'CH3 OUT', d?.out ?? null, 'c')], timePerDiv };
}

function withSheet(m: Model15Raw): Model15 {
  const sc = m.scene;
  const sheet = sc.view === 'summing' ? summingSheet(sc) : sc.view === 'differential' ? differentialSheet(sc) : loadingSheet(sc);
  return { ...m, scene: { ...sc, sheet, scopePanel: scopePanel15(sc) } };
}

/** Settings → what the page shows. Total and pure. */
export function model15(v: BenchValues): Model15 {
  const view = pick(v, 'view');
  if (view === 'differential') return withSheet(differential(v));
  if (view === 'loading') return withSheet(loading(v));
  return withSheet(summing(v));
}
