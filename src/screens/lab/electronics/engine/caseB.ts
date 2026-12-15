/**
 * Electronics Workbench Lab: final Case B's service bench (data/caseB.ts,
 * CASE_B, "Preamp with the wrong output"): what each instrument shows at each
 * test point, for each job, with POWER on or off.
 * Builder BENCH-E3 (TAG BENCHE3), 2026-12-14. PURE TypeScript, zero React.
 * Node-loadable. Deterministic. SI units inside; text only through fmt.ts.
 *
 * It holds no circuit algebra of its own. It sits on top of:
 *   • opamp.ts `caseBReadings` with `CASE_B_PARAMS` (READ-ONLY): every signal
 *     peak, the rails, the output limit, the clipping, and `opampOutput` /
 *     `outputWave` for the output's DC level and the traces;
 *   • network.ts (through meter.ts `readMeter`): the preamp's DC network, for
 *     METER V DC and METER Ω;
 *   • scope.ts `scopeView` / `checkClip`: the scope's peak readout, its trigger
 *     and the reference-clip rule;
 *   • signal.ts `waveStats`: the generator's DC level.
 * Every parameter of those engines is passed EXPLICITLY.
 *
 * MODEL (the case header's model, exactly):
 *   GEN  the bench signal generator, a 1 kHz sine with no DC offset, into TP1,
 *        at the variant's level (500 mV peak; 3 V peak on JOB 3 before the
 *        level is turned down).
 *   Cin  1 µF from TP1 to TP2. For the 1 kHz signal it passes with no loss
 *        (opamp.ts: its corner with Rb, 1 ÷ (2π · 100 kΩ · 1 µF), is 1.592 Hz:
 *        the Calculator Lab's electronics/rcCutoff, CALLED, `cinCorner`).
 *        For DC (METER V DC, METER Ω) a capacitor is an open, healthy or failed.
 *   Rb   100 kΩ from TP2 to 0 V.  Rg 10 kΩ from the − input to 0 V.
 *   Rf   from TP3 (the output) to the − input: 10 kΩ, or 30 kΩ on JOB 1.
 *   U1   the op-amp (opamp.ts, non-inverting, dual ±5 V, output limits ±4 V).
 *        For the DC network its output is a source at the output's DC level
 *        (the middle of its swing, opampOutput (outputHigh + outputLow) ÷ 2,
 *        0 V on every variant) and its inputs and supply pins draw no current
 *        (the supply pins are `open` parts, so the rail nets stay on the
 *        drawing with POWER off).
 *   0 V  the reference net `ref`, marked REF: the one place the scope's
 *        reference clip may go.
 *   POWER ON: the ±5 V supply, U1 and GEN are on. POWER OFF: all three are off
 *        (an off source is an open output, network.ts), so the scope shows a
 *        flat 0 V line at every test point and every rail reads 0 V.
 *
 * THE SCOPE: probe ×1, scope set ×1, DC coupling, 0.2 ms / div (two cycles of
 *   1 kHz across the 10 divisions), trigger 0 V rising (CASEB_SCOPE). VOLTS / DIV
 *   is set PER TEST POINT, the same on every job (so it gives nothing away), on
 *   the scope's 1, 2, 5 steps (CASEB_VOLTS_PER_DIV, lead ruling 2026-12-14):
 *   the largest wave any job shows at that point fits inside the ±4-division
 *   screen, and within that the working unit's wave is as tall as it can be.
 *     TP1, TP2  1 V / div: the largest is JOB 3's 3 V peak (3 divisions); 500 mV
 *               would put it at 6, off the screen. The working 500 mV is 0.5 div.
 *     TP3       2 V / div: the largest is JOB 3's 4 V, flattened at the ±4 V
 *               limit. At 1 V / div the limit would sit ON the screen's edge and
 *               a flattened wave would look like a wave run off the screen; at
 *               2 V / div the limit lines sit at ±2 divisions, inside it. The
 *               working 1 V is 0.5 div, JOB 1's 2 V is 1 div.
 *   The readout is the wave's PEAK (scopeView displayedPeak), as the case's
 *   record prints it.
 * THE METER: V DC or Ω, red lead in the VΩ jack, ideal input.
 *
 * READINGS (the case header's TABLE; "before" = the job's fault, "after" =
 *   'correct', the right action carried out):
 *   point    rf_30k (JOB 1)   input_coupling_open (2)  input_overdriven (3)                  correct
 *   TP1      500 mV peak      500 mV peak              3 V peak                              500 mV peak
 *   TP2      500 mV peak      0 V, no signal           3 V peak                              500 mV peak
 *   TP3      2 V peak, clean  0 V, no signal           4 V peak, flattened at +4 V and −4 V  1 V peak, clean
 *   RAILS    +5 V and −5 V on every variant (POWER ON); 0 V and 0 V with POWER OFF
 *   RF       30 kΩ            10 kΩ                    10 kΩ                                 10 kΩ   (POWER OFF)
 *   METER V DC at TP1, TP2, TP3 and across RF reads 0 V on every variant at
 *   either POWER: the test signal has no steady part, Rb holds TP2 at 0 V and
 *   the output swings evenly about 0 V.
 *
 * REFUSALS ({ ok: false, reason, message }, message = learner text):
 *   bad_setting            a variant, tool, point or clip that is not one of the lists
 *   clip_not_on_reference  the scope with CLIP on OUTPUT (scope.ts, its own words)
 *   point_not_for_scope    the scope at RAILS or RF
 *   ohms_on_powered        METER Ω with POWER on (meter.ts, its own words)
 *   ohms_only_across_rf    METER Ω at TP1, TP2, TP3 or RAILS
 *   and any opamp.ts / network.ts / meter.ts / scope.ts / signal.ts refusal, passed on.
 *   Priority: bad_setting, then the hazard rules (the clip, Ω on a powered
 *   circuit), then the position.
 *
 * RANGES: the lists above only (the unit is fixed; nothing is continuous).
 */
import { WORKSPACES_LEVELS } from '../../calc/workspaces/levels.ts';
import { tidy } from '../../grounding/engine/num.ts';
import { fmtHertz, fmtOhms, fmtVolts } from './fmt.ts';
import { readMeter } from './meter.ts';
import type { Circuit, Part } from './network.ts';
import { CASE_B_PARAMS, CASE_B_VARIANTS, caseBReadings, opampOutput, outputWave, type CaseBVariant } from './opamp.ts';
import { checkClip, scopeView, type ScopeSettings } from './scope.ts';
import { calcFunction, refuse, waveStats, type Refusal, type SignalParams } from './signal.ts';

export type { CaseBVariant, Refusal };
export { CASE_B_VARIANTS };

/* ── the unit ─────────────────────────────────────────────────────────────── */

export const CASEB_GEN_HZ = 1000;
export const CASEB_CIN_FARADS = 1e-6;
export const CASEB_RB_OHMS = 100_000;

/** The preamp's nets. */
export const NET_B = { tp1: 'tp1', tp2: 'tp2', tp3: 'tp3', inMinus: 'in_minus', vPos: 'v_pos', vNeg: 'v_neg', ref: 'ref' } as const;

export type CaseBTool = 'scope' | 'meter_vdc' | 'meter_ohms';
export type CaseBPoint = 'tp1' | 'tp2' | 'tp3' | 'rails' | 'rf';
export type CaseBClip = 'reference' | 'output';
export type CaseBTestPoint = 'tp1' | 'tp2' | 'tp3';
export const CASEB_TOOLS: readonly CaseBTool[] = ['scope', 'meter_vdc', 'meter_ohms'];
export const CASEB_POINTS: readonly CaseBPoint[] = ['tp1', 'tp2', 'tp3', 'rails', 'rf'];
export const CASEB_CLIPS: readonly CaseBClip[] = ['reference', 'output'];
export const CASEB_TEST_POINTS: readonly CaseBTestPoint[] = ['tp1', 'tp2', 'tp3'];

/** Where each meter position puts the leads: [red, black] pairs (RAILS: one pair per rail, + first). */
export const METER_LEADS_B: Readonly<Record<CaseBPoint, readonly (readonly [string, string])[]>> = {
  tp1: [[NET_B.tp1, NET_B.ref]],
  tp2: [[NET_B.tp2, NET_B.ref]],
  tp3: [[NET_B.tp3, NET_B.ref]],
  rails: [
    [NET_B.vPos, NET_B.ref],
    [NET_B.vNeg, NET_B.ref],
  ],
  rf: [[NET_B.tp3, NET_B.inMinus]],
};

/** The net the scope's probe tip touches at each test point. */
export const SCOPE_TIP_B: Readonly<Record<CaseBTestPoint, string>> = { tp1: NET_B.tp1, tp2: NET_B.tp2, tp3: NET_B.tp3 };

/** Where CLIP puts the scope's reference clip. OUTPUT is TP3. */
export const CLIP_NET_B: Readonly<Record<CaseBClip, string>> = { reference: NET_B.ref, output: NET_B.tp3 };

/** VOLTS / DIV at each test point, the same on every job (header). */
export const CASEB_VOLTS_PER_DIV: Readonly<Record<CaseBTestPoint, number>> = { tp1: 1, tp2: 1, tp3: 2 };

/** The scope's settings on this bench (header). `clipAt` and the channel's VOLTS / DIV are set per reading. */
export const CASEB_SCOPE: ScopeSettings = {
  timePerDiv: 0.2e-3,
  channel: { voltsPerDiv: CASEB_VOLTS_PER_DIV.tp1, coupling: 'dc', probe: 'x1', scopeSet: 'x1' },
  trigger: { level: 0, slope: 'rising' },
  clipAt: NET_B.ref,
  referencePoint: NET_B.ref,
};
/** Points in a drawn trace: sample i sits at i ÷ N of the screen's width. */
export const CASEB_TRACE_POINTS = 200;

const isVariant = (x: unknown): x is CaseBVariant => CASE_B_VARIANTS.includes(x as CaseBVariant);
const isTool = (x: unknown): x is CaseBTool => CASEB_TOOLS.includes(x as CaseBTool);
const isPoint = (x: unknown): x is CaseBPoint => CASEB_POINTS.includes(x as CaseBPoint);
const isClip = (x: unknown): x is CaseBClip => CASEB_CLIPS.includes(x as CaseBClip);
const isTestPoint = (x: unknown): x is CaseBTestPoint => CASEB_TEST_POINTS.includes(x as CaseBTestPoint);

/* ── words (learner text) ─────────────────────────────────────────────────── */

const BAD_SETTING = 'Pick TOOL, TEST POINT and CLIP from the settings on the dock.';
export const SCOPE_NOT_AT_RAILS =
  'The scope reads the signal at TP1, TP2 or TP3. RAILS are the two steady supply voltages: read them with METER V DC. Slide TEST POINT to TP1, TP2 or TP3, or tap TOOL and pick METER V DC.';
export const SCOPE_NOT_ACROSS_RF =
  'RF is read across the feedback resistor, and neither of its two ends is REF, the only place the scope’s reference clip may go. Read RF with METER Ω and POWER off, or slide TEST POINT to TP1, TP2 or TP3.';
export const OHMS_ONLY_ACROSS_RF =
  'On this bench METER Ω reads one part: RF, the feedback resistor, with POWER off. From a test point or a rail to 0 V the meter would also measure through the op-amp’s own pins, and this model gives no value for those. Slide TEST POINT to RF.';

/** "+5 V" for a positive voltage, "−5 V" for a negative one, "0 V" for zero (fmt.ts prints the number). */
export const signedVolts = (v: number): string => (v > 0 ? `+${fmtVolts(v)}` : fmtVolts(v));

/** The record's words for a wave on the scope: "500 mV peak", "1 V peak, clean", "0 V, no signal", "4 V peak, flattened at +4 V and −4 V". */
export function scopeWords(peakVolts: number, shape: 'plain' | 'clean' | 'flattened' | 'no_signal', limitVolts: number): string {
  if (shape === 'no_signal') return `${fmtVolts(0)}, no signal`;
  const pk = `${fmtVolts(peakVolts)} peak`;
  if (shape === 'clean') return `${pk}, clean`;
  if (shape === 'flattened') return `${pk}, flattened at ${signedVolts(limitVolts)} and ${signedVolts(-limitVolts)}`;
  return pk;
}

/* ── the DC network (METER V DC, METER Ω) ─────────────────────────────────── */

/**
 * The preamp as DC sees it: Cin open, the generator and U1's output as sources at their DC levels, the rails as
 * sources, U1's supply pins as opens. With `powered` false every source is left out (an off source is an open).
 */
export function caseBDcCircuit(variant: CaseBVariant, powered: boolean): Circuit | Refusal {
  if (!isVariant(variant) || typeof powered !== 'boolean') return refuse('bad_setting', BAD_SETTING);
  const p = CASE_B_PARAMS[variant];
  const r = opampOutput(p);
  if (!r.ok) return r;
  const gen = waveStats({ wave: 'sine', peak: p.inputPeak, offset: 0 });
  if (!gen.ok) return gen;
  const parts: Part[] = [
    { kind: 'open', id: 'cin', a: NET_B.tp1, b: NET_B.tp2 },
    { kind: 'resistor', id: 'rb', a: NET_B.tp2, b: NET_B.ref, ohms: CASEB_RB_OHMS },
    { kind: 'resistor', id: 'rg', a: NET_B.inMinus, b: NET_B.ref, ohms: p.rg as number },
    { kind: 'resistor', id: 'rf', a: NET_B.tp3, b: NET_B.inMinus, ohms: p.rf as number },
    { kind: 'open', id: 'u1_vpos', a: NET_B.vPos, b: NET_B.ref },
    { kind: 'open', id: 'u1_vneg', a: NET_B.ref, b: NET_B.vNeg },
  ];
  if (powered) {
    parts.push(
      { kind: 'source', id: 'gen', plus: NET_B.tp1, minus: NET_B.ref, volts: tidy(gen.average) },
      { kind: 'source', id: 'u1_out', plus: NET_B.tp3, minus: NET_B.ref, volts: tidy((r.outputHigh + r.outputLow) / 2) },
      { kind: 'source', id: 'rail_pos', plus: NET_B.vPos, minus: NET_B.ref, volts: r.railVolts.high },
      { kind: 'source', id: 'rail_neg', plus: NET_B.ref, minus: NET_B.vNeg, volts: -r.railVolts.low },
    );
  }
  return { parts, reference: NET_B.ref };
}

/** The preamp as designed (every job's drawing): the healthy DC network with POWER on. */
export const CASEB_SCHEMATIC = caseBDcCircuit('correct', true) as Circuit;

/* ── one reading ──────────────────────────────────────────────────────────── */

export type CaseBScopeReading = {
  ok: true;
  tool: 'scope';
  point: CaseBTestPoint;
  /** The wave's peak, as the scope reads it (0 = a flat line). */
  peakVolts: number;
  /** The record's words for it. */
  display: string;
  /** The peak alone, as a readout prints it ("4 V"). */
  peakDisplay: string;
  shape: 'clean' | 'flattened' | 'no_signal';
  /** False on a flat line: nothing crosses the trigger level, so the trace rolls. */
  triggered: boolean;
  /** The trace in volts: sample i at i ÷ CASEB_TRACE_POINTS of the screen, 0 V on the center line. */
  samples: number[];
  voltsPerDiv: number;
  timePerDiv: number;
  /** The output limit (±4 V), for the dashed lines at TP3. */
  limitVolts: number;
};

export type CaseBVdcReading = {
  ok: true;
  tool: 'meter_vdc';
  point: CaseBPoint;
  /** One value per lead pair (RAILS: the + rail, then the − rail). */
  volts: number[];
  /** Each value as the meter prints it ("+5 V", "−5 V", "0 V"). */
  displays: string[];
  /** The record's words: one value, or "+5 V and −5 V" at RAILS. */
  display: string;
};

export type CaseBOhmsReading = { ok: true; tool: 'meter_ohms'; point: 'rf'; ohms: number; display: string };

export type CaseBBenchReading = CaseBScopeReading | CaseBVdcReading | CaseBOhmsReading;

export type CaseBBenchInput = { variant: CaseBVariant; tool: CaseBTool; point: CaseBPoint; clip: CaseBClip; powered: boolean };

function scopeReading(variant: CaseBVariant, point: CaseBTestPoint, clip: CaseBClip, powered: boolean): CaseBScopeReading | Refusal {
  const b = caseBReadings(variant);
  if (!b.ok) return b;
  const tEnd = (10 * CASEB_SCOPE.timePerDiv * (CASEB_TRACE_POINTS - 1)) / CASEB_TRACE_POINTS;
  const w = outputWave(b.params, tEnd, CASEB_TRACE_POINTS, CASEB_GEN_HZ);
  if (!w.ok) return w;
  const peakAt: Record<CaseBTestPoint, number> = { tp1: b.sourcePeakVolts, tp2: b.opInputPeakVolts, tp3: b.outputPeakVolts };
  const waveAt: Record<CaseBTestPoint, number[]> = { tp1: w.input, tp2: w.opInput, tp3: w.output };
  const truePeak = powered ? peakAt[point] : 0;
  // The scope reads the wave at the probe (a sine of that peak; at TP3 the flattened wave reaches the same peak and
  // crosses 0 V rising at the same instant, so the trigger sees the same crossing).
  const signal: SignalParams = { wave: 'sine', freq: CASEB_GEN_HZ, peak: truePeak, offset: 0, phaseDeg: 0 };
  const voltsPerDiv = CASEB_VOLTS_PER_DIV[point];
  const view = scopeView(signal, { ...CASEB_SCOPE, channel: { ...CASEB_SCOPE.channel, voltsPerDiv }, clipAt: CLIP_NET_B[clip] });
  if (!view.ok) return view;
  const peak = view.displayedPeak;
  const flattened = powered && point === 'tp3' && b.clips;
  const shape: CaseBScopeReading['shape'] = peak === 0 ? 'no_signal' : flattened ? 'flattened' : 'clean';
  const words = scopeWords(peak, shape === 'clean' && point !== 'tp3' ? 'plain' : shape, b.outputLimitVolts);
  return {
    ok: true,
    tool: 'scope',
    point,
    peakVolts: peak,
    display: words,
    peakDisplay: fmtVolts(peak),
    shape,
    triggered: view.triggered,
    samples: powered ? waveAt[point].map((x) => tidy(x)) : waveAt[point].map(() => 0),
    voltsPerDiv,
    timePerDiv: CASEB_SCOPE.timePerDiv,
    limitVolts: b.outputLimitVolts,
  };
}

function vdcReading(variant: CaseBVariant, point: CaseBPoint, powered: boolean): CaseBVdcReading | Refusal {
  const circuit = caseBDcCircuit(variant, powered);
  if ('ok' in circuit) return circuit;
  const volts: number[] = [];
  const displays: string[] = [];
  for (const [red, black] of METER_LEADS_B[point]) {
    const r = readMeter({ circuit, mode: 'vdc', jack: 'v_ohm', connection: { across: [red, black] }, powered, inputOhms: null });
    if (!r.ok) return r;
    if (r.kind !== 'value' || r.value === undefined) return refuse('no_stable_reading', r.note ?? BAD_SETTING);
    volts.push(r.value);
    displays.push(point === 'rails' ? signedVolts(r.value) : r.display);
  }
  return { ok: true, tool: 'meter_vdc', point, volts, displays, display: displays.join(' and ') };
}

function ohmsReading(variant: CaseBVariant, point: CaseBPoint, powered: boolean): CaseBOhmsReading | Refusal {
  const circuit = caseBDcCircuit(variant, powered);
  if ('ok' in circuit) return circuit;
  const [red, black] = METER_LEADS_B[point === 'rf' ? 'rf' : point][0]!;
  if (powered) {
    // meter.ts refuses Ω on a powered circuit, in its own words.
    const r = readMeter({ circuit, mode: 'ohms', jack: 'v_ohm', connection: { across: [red, black] }, powered: true, inputOhms: null });
    if (!r.ok) return r;
  }
  if (point !== 'rf') return refuse('ohms_only_across_rf', OHMS_ONLY_ACROSS_RF);
  const r = readMeter({ circuit, mode: 'ohms', jack: 'v_ohm', connection: { across: [red, black] }, powered: false, inputOhms: null });
  if (!r.ok) return r;
  if (r.kind !== 'value' || r.value === undefined) return refuse('no_stable_reading', r.note ?? BAD_SETTING);
  return { ok: true, tool: 'meter_ohms', point: 'rf', ohms: r.value, display: fmtOhms(r.value) };
}

/** What the bench's instrument shows for a variant, a tool, a position, the scope's clip and the power. */
export function caseBBench(p: CaseBBenchInput): CaseBBenchReading | Refusal {
  if (!p || !isVariant(p.variant) || !isTool(p.tool) || !isPoint(p.point) || !isClip(p.clip) || typeof p.powered !== 'boolean') {
    return refuse('bad_setting', BAD_SETTING);
  }
  if (p.tool === 'scope') {
    const clipBad = checkClip(CLIP_NET_B[p.clip], NET_B.ref);
    if (clipBad) return clipBad;
    if (p.point === 'rails') return refuse('point_not_for_scope', SCOPE_NOT_AT_RAILS);
    if (p.point === 'rf') return refuse('point_not_for_scope', SCOPE_NOT_ACROSS_RF);
    return scopeReading(p.variant, p.point, p.clip, p.powered);
  }
  if (p.tool === 'meter_vdc') return vdcReading(p.variant, p.point, p.powered);
  return ohmsReading(p.variant, p.point, p.powered);
}

/** True when the scope can read this position (a test point, with the clip on REF). */
export const scopeCanRead = (point: string, clip: string): boolean => isTestPoint(point) && clip === 'reference';

/* ── Cin at the test signal (why the coupling capacitor passes 1 kHz with no loss) ── */

const RC_CUTOFF = calcFunction(WORKSPACES_LEVELS as never, 'electronics', 'rcCutoff');

/** The corner frequency of Cin with Rb (the Calculator Lab's electronics/rcCutoff, C in µF). */
export function cinCorner(): { ok: true; hz: number; display: string } {
  const hz = RC_CUTOFF({ r: CASEB_RB_OHMS, cap: CASEB_CIN_FARADS * 1e6 }, 'CUTOFF FREQUENCY (−3 dB)');
  return { ok: true, hz: tidy(hz), display: fmtHertz(hz) };
}
