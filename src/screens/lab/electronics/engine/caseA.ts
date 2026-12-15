/**
 * Electronics Workbench Lab: final Case A's cable on the service bench
 * (data/caseA.ts CASE_A), the readings its bench can take on each job.
 * Builder BENCH-E5 (TAG BENCHE5), 2026-12-14. PURE TypeScript, zero React.
 * Node-loadable. Deterministic. SI units inside; text only through fmt.ts
 * (by way of meter.ts, which prints with fmtOhms).
 *
 * It holds no circuit algebra of its own: the cable is cable.ts `cableCircuit`
 * (a network.ts Circuit) and every Ω reading is meter.ts `readMeter` on it.
 * Every parameter of those engines is passed EXPLICITLY: the cable's ohm values
 * (CASEA_OHMS, never cable.ts's defaults), `flexed`, the meter mode, the red
 * lead's jack (VΩ), the probe points, `powered: false`, the ideal meter input.
 *
 * MODEL (the case header's MODEL VALUES, exactly):
 *   • A good conductor reads 0.3 Ω end to end; the stray strand between pin 2
 *     and pin 3 (job 2) reads 0.2 Ω, at end A (cable.ts puts its bridge at end
 *     A). These are THIS CASE's values, passed as `CASEA_OHMS`.
 *   • The cable is unplugged at both ends: no source, never powered.
 *   • Faults (the case data's `faultId`s), each mapped to a cable.ts condition:
 *       none                  'good'               (also every job after its repair)
 *       ca_open_pin2          'open_pin2'          (the pin 2 wire is off its pin at end B)
 *       ca_bridge_23          'bridge_2_3'         (a stray strand joins pin 2 and pin 3 at end A)
 *       ca_intermittent_pin3  'intermittent_pin3'  (pin 3 cracked next to its joint at end A)
 *   • The intermittent break opens ONLY while the cable is bent at end A
 *     (INTERMITTENT_BEND): a bend at end B does not reach a crack at end A. So
 *     cable.ts `flexed` = (flex is BEND AT A) and nothing else. cable.ts ignores
 *     `flexed` for the other conditions.
 *   • Strain relief: each connector has a clamp on the cable's jacket. Job 3's
 *     end A clamp is loose (LOOSE_CLAMP): bent at end A, the jacket slides in it.
 *     Every other clamp, and every clamp after a repair, grips the jacket.
 *   • The meter: OFF, Ω or BEEP (readMeter modes 'off', 'ohms', 'beep'). BEEP
 *     shows the meter's continuity mark only (case header): the display is
 *     "BEEP" when this model meter beeps (below meter.ts BEEP_THRESHOLD_OHMS) and
 *     "OL" otherwise, as Lesson 5's bench prints it; the record never takes a
 *     BEEP reading (where a meter beeps differs between meters).
 *   • METER OFF with the cable bent at one end = a look at that end's clamp
 *     (the case's ca_sr_* readings). METER OFF with the cable still = "OFF".
 *
 * READINGS (Ω, the case header's TABLE; "after" = fault none):
 *   probes        none     open_pin2   bridge_23   intermittent_pin3 (still / bend A / bend B)
 *   A1 TO B1      0.3 Ω    0.3 Ω       0.3 Ω       0.3 Ω / 0.3 Ω / 0.3 Ω
 *   A2 TO B2      0.3 Ω    OL          0.3 Ω       0.3 Ω / 0.3 Ω / 0.3 Ω
 *   A3 TO B3      0.3 Ω    0.3 Ω       0.3 Ω       0.3 Ω / OL    / 0.3 Ω
 *   A1 TO A2      OL       OL          OL          OL
 *   A1 TO A3      OL       OL          OL          OL
 *   A2 TO A3      OL       OL          0.2 Ω       OL
 *   (bridge_23, A2 TO B2: the strand's path A2, A3, B3 does not reach B2, so
 *   the reading stays the conductor's own 0.3 Ω.)
 *
 * REFUSALS ({ ok: false, reason, message }, message = learner text):
 *   bad_setting   a fault, METER, PROBES or FLEX value that is not one of the
 *                 lists below; any cable.ts / meter.ts / network.ts refusal is
 *                 passed on unchanged (none is reachable with the lists).
 *
 * RANGES: the lists below only (the cable is fixed; nothing is continuous).
 */
import { cableCircuit, type CableCondition, type CableEnd, type CableOhms, type CablePin, type CablePoint } from './cable.ts';
import { readMeter, type MeterMode, type MeterRefusal } from './meter.ts';

/** This case's ohm values (case header MODEL VALUES), passed to cable.ts on every call. */
export const CASEA_OHMS: Readonly<Required<CableOhms>> = { conductorOhms: 0.3, bridgeOhms: 0.2 };

export type CaseAFault = 'none' | 'ca_open_pin2' | 'ca_bridge_23' | 'ca_intermittent_pin3';
export const CASEA_FAULTS: readonly CaseAFault[] = ['none', 'ca_open_pin2', 'ca_bridge_23', 'ca_intermittent_pin3'];

export type CaseAMeter = 'off' | 'ohms' | 'beep';
export const CASEA_METER: readonly CaseAMeter[] = ['off', 'ohms', 'beep'];

export type CaseAProbes = 'a1_b1' | 'a2_b2' | 'a3_b3' | 'a1_a2' | 'a1_a3' | 'a2_a3';
export const CASEA_PROBES: readonly CaseAProbes[] = ['a1_b1', 'a2_b2', 'a3_b3', 'a1_a2', 'a1_a3', 'a2_a3'];

export type CaseAFlex = 'still' | 'bend_a' | 'bend_b';
export const CASEA_FLEX: readonly CaseAFlex[] = ['still', 'bend_a', 'bend_b'];

const P = (end: CableEnd, pin: CablePin): CablePoint => ({ end, pin });

/** Where each PROBES position puts the leads: [red, black]. */
export const PROBE_POINTS: Readonly<Record<CaseAProbes, readonly [CablePoint, CablePoint]>> = {
  a1_b1: [P('A', 1), P('B', 1)],
  a2_b2: [P('A', 2), P('B', 2)],
  a3_b3: [P('A', 3), P('B', 3)],
  a1_a2: [P('A', 1), P('A', 2)],
  a1_a3: [P('A', 1), P('A', 3)],
  a2_a3: [P('A', 2), P('A', 3)],
};

/** The end a FLEX position bends the cable at, or null when it is held still. */
export const BENT_END: Readonly<Record<CaseAFlex, CableEnd | null>> = { still: null, bend_a: 'A', bend_b: 'B' };

/** The cable.ts condition of each fault. */
export const CONDITION: Readonly<Record<CaseAFault, CableCondition>> = {
  none: 'good',
  ca_open_pin2: 'open_pin2',
  ca_bridge_23: 'bridge_2_3',
  ca_intermittent_pin3: 'intermittent_pin3',
};

/** The one FLEX position that opens job 3's cracked pin 3 wire (the crack is next to its joint at end A). */
export const INTERMITTENT_BEND: CaseAFlex = 'bend_a';

/** The clamp that lets the jacket slide, per fault (job 3: end A), or null. */
export const LOOSE_CLAMP: Readonly<Record<CaseAFault, CableEnd | null>> = {
  none: null,
  ca_open_pin2: null,
  ca_bridge_23: null,
  ca_intermittent_pin3: 'A',
};

/** Where each job's repair was done (for the drawing AFTER the repair only: the scene never shows a fault before). */
export const REPAIR_SITE: Readonly<Record<Exclude<CaseAFault, 'none'>, { end: CableEnd; pins: readonly CablePin[]; clampTightened: boolean }>> = {
  ca_open_pin2: { end: 'B', pins: [2], clampTightened: false },
  ca_bridge_23: { end: 'A', pins: [2, 3], clampTightened: false },
  // All three pins: the action cuts the cable back at end A and solders all three wires again (EX2-B-09, FX7 round 3).
  ca_intermittent_pin3: { end: 'A', pins: [1, 2, 3], clampTightened: true },
};

/** The meter's display when it beeps (the continuity mark), as Lesson 5's bench prints it. */
export const BEEP_MARK = 'BEEP';
/** What the record holds for a look at a clamp, and the short word the readout prints. */
export const CLAMP_GRIPS = 'Clamp grips the jacket';
export const CLAMP_SLIDES = 'Jacket slides in the clamp';
export const CLAMP_GRIPS_SHORT = 'GRIPS';
export const CLAMP_SLIDES_SHORT = 'SLIDES';

export type CaseARefusal = { ok: false; reason: 'bad_setting'; message: string };
export const BAD_SETTING = 'Pick METER, PROBES and FLEX from the settings on the dock.';
const refuse = (): CaseARefusal => ({ ok: false, reason: 'bad_setting', message: BAD_SETTING });

const isFault = (x: unknown): x is CaseAFault => CASEA_FAULTS.includes(x as CaseAFault);
const isMeter = (x: unknown): x is CaseAMeter => CASEA_METER.includes(x as CaseAMeter);
const isProbes = (x: unknown): x is CaseAProbes => CASEA_PROBES.includes(x as CaseAProbes);
const isFlex = (x: unknown): x is CaseAFlex => CASEA_FLEX.includes(x as CaseAFlex);

/** cable.ts `flexed` for this fault and FLEX position (see header: only a bend at end A reaches job 3's crack). */
export const flexedFor = (flex: CaseAFlex): boolean => flex === INTERMITTENT_BEND;

export type CaseAMeterReading = {
  ok: true;
  kind: 'meter';
  mode: CaseAMeter;
  /** 'value' = a resistance in `ohms`; 'open' = OL; 'none' = the meter is off. */
  result: 'value' | 'open' | 'none';
  /** Ohms when the meter found a path (in BEEP too, for the tests; the display shows only the mark). */
  ohms?: number;
  /** BEEP mode: the meter sounds. */
  beep: boolean;
  /** The meter's display: fmt.ts ohms, "OL", "BEEP" or "OFF". */
  display: string;
  red: CablePoint;
  black: CablePoint;
};

export type CaseALook = {
  ok: true;
  kind: 'look';
  /** The bent end whose clamp is looked at. */
  end: CableEnd;
  grips: boolean;
  /** What the record holds. */
  display: string;
  /** The readout's short word. */
  short: string;
};

export type CaseAReading = CaseAMeterReading | CaseALook;

/** Whether this end's clamp grips the jacket for a fault. */
export const clampGrips = (fault: CaseAFault, end: CableEnd): boolean => LOOSE_CLAMP[fault] !== end;

/** What the bench shows for a fault and the three dock settings (header). */
export function caseAReading(p: { fault: CaseAFault; meter: CaseAMeter; probes: CaseAProbes; flex: CaseAFlex }): CaseAReading | CaseARefusal | MeterRefusal {
  if (!p || typeof p !== 'object' || !isFault(p.fault) || !isMeter(p.meter) || !isProbes(p.probes) || !isFlex(p.flex)) return refuse();
  const [red, black] = PROBE_POINTS[p.probes];
  const end = BENT_END[p.flex];
  if (p.meter === 'off' && end !== null) {
    const grips = clampGrips(p.fault, end);
    return { ok: true, kind: 'look', end, grips, display: grips ? CLAMP_GRIPS : CLAMP_SLIDES, short: grips ? CLAMP_GRIPS_SHORT : CLAMP_SLIDES_SHORT };
  }
  const mode: MeterMode = p.meter;
  const r = readMeter({
    circuit: cableCircuit(CONDITION[p.fault], flexedFor(p.flex), CASEA_OHMS),
    mode,
    jack: 'v_ohm',
    connection: { across: [`${red.end}${red.pin}`, `${black.end}${black.pin}`] },
    powered: false,
    inputOhms: null,
  });
  if (!r.ok) return r;
  if (r.kind === 'none') return { ok: true, kind: 'meter', mode: p.meter, result: 'none', beep: false, display: r.display, red, black };
  if (r.kind === 'open') return { ok: true, kind: 'meter', mode: p.meter, result: 'open', beep: false, display: r.display, red, black };
  const beep = r.beep === true;
  return {
    ok: true,
    kind: 'meter',
    mode: p.meter,
    result: 'value',
    ohms: r.value,
    beep,
    // BEEP shows the continuity mark only: "BEEP", or "OL" when this model meter stays silent (Lesson 5's bench).
    display: p.meter === 'beep' ? (beep ? BEEP_MARK : 'OL') : r.display,
    red,
    black,
  };
}
