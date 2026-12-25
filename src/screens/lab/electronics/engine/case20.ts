/**
 * Electronics Workbench Lab: Lesson 20's service-bench unit (data/case20.ts,
 * CASE_20), the readings its bench can take on each job.
 * Builder BENCH-E2 (TAG BENCHE2), 2026-12-14. PURE TypeScript, zero React.
 * Node-loadable. Deterministic. SI units inside; text only through fmt.ts.
 *
 * It holds no circuit algebra of its own: the unit is a network.ts `Circuit`
 * solved by `solveDc`, the scope trace and its RMS come from signal.ts and
 * scope.ts, and the Ω readings from meter.ts `readMeter`. Every parameter of
 * those engines is passed EXPLICITLY (no engine default is relied on).
 *
 * MODEL (ideal; the case header's model, exactly):
 *   GEN  bench signal generator, 1 V RMS sine at 1 kHz, ideal (0 Ω), into TP1.
 *   RV1  10 kΩ linear potentiometer, TP1 (top) to 0 V (bottom), wiper at half:
 *        5 kΩ above the wiper, 5 kΩ below. The wiper contact is its own part
 *        (`rv1_wiper`, TP2 to the track's midpoint net `rv1_w`), so an open
 *        wiper is that part opened.
 *   C1   10 µF coupling capacitor, TP2 to TP3. At the 1 kHz test signal its
 *        reactance is Xc = 1 ÷ (2π · f · C) = 15.92 Ω (the Calculator Lab's
 *        electronics/xc, CALLED) in series with R1's 1 MΩ: treating C1 as a
 *        0 Ω link changes the level by 1 − R1 ÷ √(R1² + Xc²) = 1.3 × 10⁻¹⁰ of
 *        itself, far below the 4 digits a readout prints (c1AtTestSignal pins
 *        it). So for the SIGNAL C1 is a wire (healthy) or an open (failed).
 *        For Ω (POWER OFF, a DC test current) C1 is always an open, as a
 *        settled capacitor reads.
 *   R1   1 MΩ, TP3 to 0 V.
 *   U1   buffer, gain 1, no input current: TP4 = 1 × V(TP3) with POWER ON;
 *        with POWER OFF the unit is off and TP4 reads 0 V.
 *   The network is linear, so a 1 V RMS source gives every point's RMS level
 *   directly (solveDc on the RMS amplitude).
 *   POWER OFF: GEN is treated as unplugged and U1 is off, so the scope shows a
 *   flat 0 V line everywhere and the meter reads the unit's own parts.
 *   Faults: 'none' | 'open_wiper' (RV1's wiper touches nothing) |
 *   'open_c1' (C1 passes nothing).
 *
 * THE SCOPE: probe ×1, scope set ×1, DC coupling, reference clip on the
 *   unit's 0 V point, 0.5 V / div, 0.2 ms / div (two cycles of 1 kHz across
 *   the 10 divisions), trigger 0 V rising (CASE20_SCOPE). Its readout is the
 *   point's RMS level; the trace draws a sine of peak = RMS × √2 (signal.ts
 *   peakFromRms, the Calculator Lab's rmsToPeak), so the two always agree.
 * THE METER: Ω mode, red lead in the VΩ jack, ideal input, POWER OFF.
 *
 * READINGS (what each job shows; the case header's table):
 *   point (POWER)        healthy   open_wiper   open_c1
 *   scope TP1 (ON)       1 V       1 V          1 V
 *   scope TP2 (ON)       498.8 mV  0 V          500 mV
 *   scope TP3 (ON)       498.8 mV  0 V          0 V
 *   scope TP4 (ON)       498.8 mV  0 V          0 V
 *   Ω POT TRACK (OFF)    10 kΩ     10 kΩ        10 kΩ
 *   Ω WIPER TO TRACK     5 kΩ      OL           5 kΩ
 *   Ω TP3 TO 0 V         1 MΩ      1 MΩ         1 MΩ
 *   (TP2 healthy = 0.5 V × 1 MΩ ÷ (1 MΩ + 2.5 kΩ) = 0.498753 V: RV1's wiper
 *   has 5 kΩ ∥ 5 kΩ = 2.5 kΩ behind it and R1 loads it a little.)
 *
 * REFUSALS ({ ok: false, reason, message }, message = learner text):
 *   bad_setting          a fault, tool or point that is not one of the lists
 *   point_not_for_tool   a scope point with the meter, or a meter pair with
 *                        the scope
 *   ohms_on_powered      Ω with POWER ON
 *   no_stable_reading    a point with no path to 0 V (a guard: this unit has
 *                        none)
 *   and any network.ts / meter.ts / signal.ts / scope.ts refusal, passed on.
 *
 * RANGES: the lists above only (the unit is fixed; nothing is continuous).
 */
import { isFiniteNumber, tidy } from '../../grounding/engine/num.ts';
import { WORKSPACES_LEVELS } from '../../calc/workspaces/levels.ts';
import { fmtOhms, fmtVolts } from './fmt.ts';
import { readMeter } from './meter.ts';
import { solveDc, type Circuit, type Part } from './network.ts';
import { scopeTrace, scopeView, type ScopeSettings } from './scope.ts';
import { calcFunction, peakFromRms, refuse, type Refusal, type SignalParams } from './signal.ts';

/* ── the unit ─────────────────────────────────────────────────────────────── */

export const CASE20_GEN_RMS_V = 1;
export const CASE20_GEN_HZ = 1000;
export const CASE20_RV1_OHMS = 10_000;
/** Where RV1's wiper sits on its track (0 = the 0 V end, 1 = the TP1 end). */
export const CASE20_RV1_WIPER = 0.5;
export const CASE20_C1_FARADS = 10e-6;
export const CASE20_C1_RATED_V = 25;
export const CASE20_R1_OHMS = 1e6;
export const CASE20_U1_GAIN = 1;

/** The unit's nets: the four test points, RV1's track midpoint, and 0 V (the reference). */
export const NET = { tp1: 'tp1', w: 'rv1_w', tp2: 'tp2', tp3: 'tp3', tp4: 'tp4', ref: '0v' } as const;

export type Case20Fault = 'none' | 'open_wiper' | 'open_c1';
export const CASE20_FAULTS: readonly Case20Fault[] = ['none', 'open_wiper', 'open_c1'];

export type Case20Tool = 'scope' | 'meter_ohms';
export const CASE20_TOOLS: readonly Case20Tool[] = ['scope', 'meter_ohms'];

export type ScopePoint = 'tp1' | 'tp2' | 'tp3' | 'tp4';
export type MeterPoint = 'pot_track' | 'wiper_track' | 'tp3_0v';
export type Case20Point = ScopePoint | MeterPoint;
export const SCOPE_POINTS: readonly ScopePoint[] = ['tp1', 'tp2', 'tp3', 'tp4'];
export const METER_POINTS: readonly MeterPoint[] = ['pot_track', 'wiper_track', 'tp3_0v'];

/** The two nets each meter position touches: [red, black]. */
export const METER_ACROSS: Readonly<Record<MeterPoint, readonly [string, string]>> = {
  pot_track: [NET.tp1, NET.ref],
  wiper_track: [NET.tp2, NET.ref],
  tp3_0v: [NET.tp3, NET.ref],
};

/** The net each scope point's probe tip touches (the clip is always on 0 V). */
export const SCOPE_NET: Readonly<Record<ScopePoint, string>> = { tp1: NET.tp1, tp2: NET.tp2, tp3: NET.tp3, tp4: NET.tp4 };

/** The scope's settings on this bench (header). */
export const CASE20_SCOPE: ScopeSettings = {
  timePerDiv: 0.2e-3,
  channel: { voltsPerDiv: 0.5, coupling: 'dc', probe: 'x1', scopeSet: 'x1' },
  trigger: { level: 0, slope: 'rising' },
  clipAt: NET.ref,
  referencePoint: NET.ref,
};
/** Points in a drawn trace. */
export const CASE20_TRACE_POINTS = 200;

const isFault = (x: unknown): x is Case20Fault => CASE20_FAULTS.includes(x as Case20Fault);
const isTool = (x: unknown): x is Case20Tool => CASE20_TOOLS.includes(x as Case20Tool);
const isScopePoint = (x: unknown): x is ScopePoint => SCOPE_POINTS.includes(x as ScopePoint);
const isMeterPoint = (x: unknown): x is MeterPoint => METER_POINTS.includes(x as MeterPoint);

/**
 * The unit as a network.ts circuit (U1 has no part: it draws no input current
 * and its output is TP3 × gain). `signal`: C1 as the signal sees it (a wire
 * when healthy); otherwise as a DC test current sees it (always open).
 * `genOn`: GEN plugged into TP1 (POWER ON).
 */
export function case20Circuit(fault: Case20Fault, signal: boolean, genOn: boolean): Circuit {
  const top = CASE20_RV1_OHMS * (1 - CASE20_RV1_WIPER);
  const bottom = CASE20_RV1_OHMS * CASE20_RV1_WIPER;
  const parts: Part[] = [
    { kind: 'resistor', id: 'rv1_top', a: NET.tp1, b: NET.w, ohms: top },
    { kind: 'resistor', id: 'rv1_bottom', a: NET.w, b: NET.ref, ohms: bottom },
    fault === 'open_wiper' ? { kind: 'open', id: 'rv1_wiper', a: NET.w, b: NET.tp2 } : { kind: 'wire', id: 'rv1_wiper', a: NET.w, b: NET.tp2 },
    signal && fault !== 'open_c1' ? { kind: 'wire', id: 'c1', a: NET.tp2, b: NET.tp3 } : { kind: 'open', id: 'c1', a: NET.tp2, b: NET.tp3 },
    { kind: 'resistor', id: 'r1', a: NET.tp3, b: NET.ref, ohms: CASE20_R1_OHMS },
  ];
  if (genOn) parts.push({ kind: 'source', id: 'gen', plus: NET.tp1, minus: NET.ref, volts: CASE20_GEN_RMS_V });
  return { parts, reference: NET.ref };
}

/** The unit as designed (every job's drawing): the healthy signal circuit with GEN connected. */
export const CASE20_SCHEMATIC: Circuit = case20Circuit('none', true, true);

export type Case20Levels = { ok: true; rms: Readonly<Record<ScopePoint, number>> };

/** RMS volts at TP1 to TP4 for a fault, with POWER ON or OFF. */
export function case20Levels(fault: Case20Fault, powered: boolean): Case20Levels | Refusal {
  if (!isFault(fault) || typeof powered !== 'boolean') return refuse('bad_setting', BAD_SETTING);
  const s = solveDc(case20Circuit(fault, true, powered));
  if (!s.ok) return s;
  const at = (n: string): number | null => s.volts[n] ?? null;
  const tp3 = at(NET.tp3);
  const vals = { tp1: at(NET.tp1), tp2: at(NET.tp2), tp3, tp4: powered && tp3 !== null ? CASE20_U1_GAIN * tp3 : 0 };
  if (Object.values(vals).some((x) => x === null || !isFiniteNumber(x))) return refuse('no_stable_reading', NO_STABLE);
  return { ok: true, rms: { tp1: tidy(vals.tp1!), tp2: tidy(vals.tp2!), tp3: tidy(vals.tp3!), tp4: tidy(vals.tp4!) } };
}

/* ── one reading ──────────────────────────────────────────────────────────── */

export type Case20ScopeReading = {
  ok: true;
  tool: 'scope';
  point: ScopePoint;
  /** The wave's RMS volts, as the scope measures it. */
  volts: number;
  display: string;
  /** No signal: the trace is a flat line on 0 V (and it rolls: nothing to trigger on). */
  flat: boolean;
  /** The wave the trace draws (peak, not RMS). */
  signal: SignalParams;
  /** The trace: x in divisions 0 … 10, y in divisions above the center line. */
  trace: { xDiv: number[]; yDiv: number[]; rolling: boolean };
  voltsPerDiv: number;
  timePerDiv: number;
};

export type Case20MeterReading = {
  ok: true;
  tool: 'meter_ohms';
  point: MeterPoint;
  kind: 'value' | 'open';
  /** Ohms when kind = 'value'. */
  ohms?: number;
  /** The meter's display: fmt.ts ohms, or "OL". */
  display: string;
  across: readonly [string, string];
};

export type Case20Reading = Case20ScopeReading | Case20MeterReading;

const BAD_SETTING = 'Pick TOOL and PROBES from the settings on the dock.';
const NO_STABLE = 'This point has no path to 0 V, so the scope cannot settle on a reading. A point that is not connected is not the same as 0 V.';
export const POINT_NOT_FOR_SCOPE =
  'The scope reads the signal at a test point. POT TRACK, WIPER TO TRACK and TP3 TO 0 V are meter positions. Slide PROBES to TP1, TP2, TP3 or TP4, or tap TOOL and pick METER Ω.';
export const POINT_NOT_FOR_METER =
  'The meter on Ω reads between two points: POT TRACK, WIPER TO TRACK or TP3 TO 0 V. TP1 to TP4 are scope positions. Slide PROBES to one of the meter positions, or tap TOOL and pick SCOPE.';
export const OHMS_ON_POWERED =
  'The bench will not take an Ω reading while POWER is ON. On a powered circuit a resistance reading means nothing and can damage the meter. Tap POWER and pick OFF first.';

/** RMS volts → the scope's RMS readout and its trace. */
function scopeReading(point: ScopePoint, rms: number): Case20ScopeReading | Refusal {
  const pk = peakFromRms('sine', rms);
  if (!pk.ok) return pk;
  const signal: SignalParams = { wave: 'sine', freq: CASE20_GEN_HZ, peak: pk.peak, offset: 0, phaseDeg: 0 };
  const view = scopeView(signal, CASE20_SCOPE);
  if (!view.ok) return view;
  const tr = scopeTrace(signal, CASE20_SCOPE, CASE20_TRACE_POINTS);
  if (!tr.ok) return tr;
  const volts = tidy(rms);
  return {
    ok: true,
    tool: 'scope',
    point,
    volts,
    display: fmtVolts(volts),
    flat: view.displayedPeak === 0,
    signal,
    trace: { xDiv: Array.from(tr.xDiv, (x) => tidy(x)), yDiv: Array.from(tr.yDiv, (y) => tidy(y)), rolling: tr.rolling },
    voltsPerDiv: CASE20_SCOPE.channel.voltsPerDiv,
    timePerDiv: CASE20_SCOPE.timePerDiv,
  };
}

/** Ω between two nets of the unit, POWER OFF (also used by the tests for the reading the bench does not offer). */
export function case20Ohms(fault: Case20Fault, across: readonly [string, string]): { ok: true; kind: 'value' | 'open'; ohms?: number; display: string } | Refusal {
  if (!isFault(fault)) return refuse('bad_setting', BAD_SETTING);
  const r = readMeter({ circuit: case20Circuit(fault, false, true), mode: 'ohms', jack: 'v_ohm', connection: { across: [across[0], across[1]] }, powered: false, inputOhms: null });
  if (!r.ok) return r;
  if (r.kind === 'open') return { ok: true, kind: 'open', display: r.display };
  if (r.kind !== 'value' || !isFiniteNumber(r.value)) return refuse('no_stable_reading', NO_STABLE);
  return { ok: true, kind: 'value', ohms: r.value, display: fmtOhms(r.value) };
}

/** What the bench's instrument shows for a fault, a tool, a probe position and the power. */
export function case20Reading(p: { fault: Case20Fault; tool: Case20Tool; point: Case20Point; powered: boolean }): Case20Reading | Refusal {
  if (!p || !isFault(p.fault) || !isTool(p.tool) || !(isScopePoint(p.point) || isMeterPoint(p.point)) || typeof p.powered !== 'boolean') {
    return refuse('bad_setting', BAD_SETTING);
  }
  if (p.tool === 'scope') {
    if (!isScopePoint(p.point)) return refuse('point_not_for_tool', POINT_NOT_FOR_SCOPE);
    const lv = case20Levels(p.fault, p.powered);
    if (!lv.ok) return lv;
    return scopeReading(p.point, lv.rms[p.point]);
  }
  if (!isMeterPoint(p.point)) return refuse('point_not_for_tool', POINT_NOT_FOR_METER);
  if (p.powered) return refuse('ohms_on_powered', OHMS_ON_POWERED);
  const across = METER_ACROSS[p.point];
  const r = case20Ohms(p.fault, across);
  if (!r.ok) return r;
  return r.kind === 'open'
    ? { ok: true, tool: 'meter_ohms', point: p.point, kind: 'open', display: r.display, across }
    : { ok: true, tool: 'meter_ohms', point: p.point, kind: 'value', ohms: r.ohms, display: r.display, across };
}

/* ── C1 at the test signal (why the signal model treats a good C1 as a wire) ── */

const XC = calcFunction(WORKSPACES_LEVELS as never, 'electronics', 'xc');

/** C1's reactance at the 1 kHz test signal, and how much it changes a level, as a fraction of that level. */
export function c1AtTestSignal(): { ok: true; xcOhms: number; display: string; relativeError: number } {
  const xc = XC({ f: CASE20_GEN_HZ, cap: CASE20_C1_FARADS * 1e6 }, 'CAPACITIVE REACTANCE');
  const relativeError = 1 - CASE20_R1_OHMS / Math.sqrt(CASE20_R1_OHMS * CASE20_R1_OHMS + xc * xc);
  return { ok: true, xcOhms: tidy(xc), display: fmtOhms(xc), relativeError };
}
