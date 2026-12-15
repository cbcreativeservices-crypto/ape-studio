/**
 * Electronics Workbench Lab: a disconnected three-conductor XLR cable on the meter.
 *
 * Serves Lesson 5 (cable testing) and Case A (dead audio cable). PURE TypeScript, zero React.
 * Node-loadable. The cable is built as a network.ts Circuit and every resistance comes from
 * network.ts equivalentResistance, so the meter (meter.ts) and this table can never disagree.
 *
 * PIN NUMBERS ONLY. Which way a connector is drawn or viewed (from the solder side or the mating
 * side) is NOT this file's business: the drawing maps pin numbers to positions. Here a point is
 * { end: 'A' | 'B', pin: 1 | 2 | 3 }: pin 1 = the shield, pins 2 and 3 = the signal pair.
 *
 * MODEL (simplified, ideal meter, cable unplugged at both ends, POWER never involved):
 *   • A good conductor is a plain resistor of CONDUCTOR_OHMS = 0.2 Ω end to end. That is THIS
 *     MODEL's value for a short cable, not a rule for real cables.
 *   • A bridge (a short between pins 2 and 3) is BRIDGE_OHMS = 0.1 Ω between pins 2 and 3 at
 *     end A. Again this model's value.
 *   • Both values are PARAMETERS (`CableOhms`, optional last argument of cableCircuit,
 *     cableResistance, expectedTable and diagnose); a caller that passes nothing gets the
 *     defaults above. Lesson 5 passes 0 Ω for both (its MODEL line: "each whole cable wire
 *     reads 0 Ω"); a 0 Ω value is built as a network.ts wire. Case A can pass its own values
 *     (for example 0.3 Ω conductors and a 0.2 Ω stray strand). RANGE: each value finite and
 *     0 Ω to 1 kΩ, else the refusal `bad_ohms`.
 *   • No path = { open: true } (the meter shows OL). No leakage, no shell, no capacitance.
 *   • Conditions:
 *       'good'               A1–B1, A2–B2, A3–B3 connected; nothing else.
 *       'open_pin2'          the pin 2 conductor is broken (A2–B2 open).
 *       'swap_2_3'           pins 2 and 3 are reversed at end B (A2–B3 and A3–B2 connected).
 *       'bridge_2_3'         a good cable plus a short between pins 2 and 3 at end A.
 *       'intermittent_pin3'  pin 3 breaks only while the cable is flexed (`flexed` = true);
 *                            unflexed it reads exactly like 'good'.
 *     `flexed` changes nothing for the other four conditions.
 *   • A continuity test like this does not show shielding quality, cable impedance or how the
 *     cable behaves carrying a signal (spec §7 Lesson 5).
 *
 * diagnose(readings, ohms?): names a condition ONLY when (1) the readings rule out every other
 * condition, AND (2) the evidence the lab requires is in: through-continuity on all three
 * conductors (A1–B1, A2–B2, A3–B3) and isolation between every pair of conductors (1–2, 1–3,
 * 2–3, at either end). Pin 1 alone never names anything (spec §12 Case A). Otherwise it returns
 * the readings still missing. A reading matches the model when both are open, or both are
 * numbers within 1e-6 relative (1e-9 Ω absolute): pass the engine's own SI values, not the
 * rounded display text.
 */
import { isFiniteNumber } from '../../grounding/engine/num.ts';
import { equivalentResistance, type Circuit, type Part } from './network.ts';

export type CableCondition = 'good' | 'open_pin2' | 'swap_2_3' | 'bridge_2_3' | 'intermittent_pin3';
export const CABLE_CONDITIONS: readonly CableCondition[] = ['good', 'open_pin2', 'swap_2_3', 'bridge_2_3', 'intermittent_pin3'];

/** Learner names for the five conditions. */
export const CONDITION_LABEL: Readonly<Record<CableCondition, string>> = {
  good: 'No fault: every conductor connects end to end, and no two conductors touch',
  open_pin2: 'Pin 2 open: the pin 2 conductor is broken',
  swap_2_3: 'Pins 2 and 3 swapped at one end',
  bridge_2_3: 'Pins 2 and 3 shorted together',
  intermittent_pin3: 'Pin 3 intermittent: the conductor breaks when the cable is flexed',
};

export type CableEnd = 'A' | 'B';
export type CablePin = 1 | 2 | 3;
export type CablePoint = { end: CableEnd; pin: CablePin };
export type CableReading = { ohms: number; open?: undefined } | { open: true; ohms?: undefined };

/** This model's resistance of one good conductor, end to end. */
export const CONDUCTOR_OHMS = 0.2;
/** This model's resistance of the 2–3 bridge. */
export const BRIDGE_OHMS = 0.1;

/** The cable's ohm values; each one left out takes the default above. */
export type CableOhms = { conductorOhms?: number; bridgeOhms?: number };
/** The largest conductor or bridge resistance this model accepts. */
export const CABLE_OHMS_MAX = 1000;

const ohmsOf = (o: CableOhms | undefined): { conductor: number; bridge: number } => ({
  conductor: o?.conductorOhms ?? CONDUCTOR_OHMS,
  bridge: o?.bridgeOhms ?? BRIDGE_OHMS,
});
const okOhms = (o: CableOhms | undefined): boolean => {
  if (o === undefined) return true;
  if (!o || typeof o !== 'object') return false;
  const { conductor, bridge } = ohmsOf(o);
  return [conductor, bridge].every((x) => isFiniteNumber(x) && x >= 0 && x <= CABLE_OHMS_MAX);
};

const net = (p: CablePoint): string => `${p.end}${p.pin}`;
const isEnd = (x: unknown): x is CableEnd => x === 'A' || x === 'B';
const isPin = (x: unknown): x is CablePin => x === 1 || x === 2 || x === 3;
const isPoint = (x: unknown): x is CablePoint =>
  !!x && typeof x === 'object' && isEnd((x as CablePoint).end) && isPin((x as CablePoint).pin);
const isCondition = (x: unknown): x is CableCondition => CABLE_CONDITIONS.includes(x as CableCondition);

export type CableRefusal = { ok: false; reason: 'bad_condition' | 'bad_point' | 'bad_reading' | 'bad_ohms'; message: string };

const REFUSAL: Record<CableRefusal['reason'], string> = {
  bad_condition: 'Pick one of the listed cable conditions.',
  bad_point: 'Each probe goes on pin 1, 2 or 3 at end A or end B of the cable.',
  bad_reading: 'A reading is a resistance of 0 Ω or more, or OL for an open circuit.',
  bad_ohms: 'A cable wire or a stray strand on this bench has a resistance from 0 Ω to 1 kΩ. Pick a value in that range.',
};
const refuse = (reason: CableRefusal['reason']): CableRefusal => ({ ok: false, reason, message: REFUSAL[reason] });

/**
 * The cable as a network.ts circuit: nets A1, A2, A3, B1, B2, B3 (reference A1, unused by ohms).
 * `ohms` sets the conductor and bridge resistances (defaults CONDUCTOR_OHMS, BRIDGE_OHMS); a 0 Ω
 * value is a wire. Out-of-range values reach network.ts, which refuses them (bad_value).
 */
export function cableCircuit(condition: CableCondition, flexed: boolean, ohms?: CableOhms): Circuit {
  const { conductor, bridge } = ohmsOf(ohms);
  const link = (id: string, a: string, b: string, r: number): Part => (r === 0 ? { kind: 'wire', id, a, b } : { kind: 'resistor', id, a, b, ohms: r });
  const cond = (id: string, a: string, b: string, broken: boolean): Part => (broken ? { kind: 'open', id, a, b } : link(id, a, b, conductor));
  const swap = condition === 'swap_2_3';
  const parts: Part[] = [
    cond('conductor_1', 'A1', 'B1', false),
    cond('conductor_2', 'A2', swap ? 'B3' : 'B2', condition === 'open_pin2'),
    cond('conductor_3', 'A3', swap ? 'B2' : 'B3', condition === 'intermittent_pin3' && flexed === true),
  ];
  if (condition === 'bridge_2_3') parts.push(link('bridge_2_3', 'A2', 'A3', bridge));
  return { parts, reference: 'A1' };
}

/** Resistance between any two of the six pins (through-continuity or a same-end short). */
export function cableResistance(
  condition: CableCondition,
  flexed: boolean,
  from: CablePoint,
  to: CablePoint,
  ohms?: CableOhms,
): { ok: true; ohms: number; open?: undefined } | { ok: true; open: true; ohms?: undefined } | CableRefusal {
  if (!isCondition(condition)) return refuse('bad_condition');
  if (!isPoint(from) || !isPoint(to)) return refuse('bad_point');
  if (!okOhms(ohms)) return refuse('bad_ohms');
  const r = equivalentResistance(cableCircuit(condition, flexed === true, ohms), net(from), net(to));
  if (!r.ok) return refuse('bad_point'); // cannot happen: every net exists in cableCircuit
  return r.open ? { ok: true, open: true } : { ok: true, ohms: r.ohms };
}

function readingAt(condition: CableCondition, flexed: boolean, a: CablePoint, b: CablePoint, ohms?: CableOhms): CableReading {
  const r = cableResistance(condition, flexed, a, b, ohms);
  return r.ok && !r.open ? { ohms: r.ohms! } : { open: true };
}

export type SameEndPairs = { '1-2': CableReading; '1-3': CableReading; '2-3': CableReading };
export type CableTable = {
  /** endToEnd[i][j] = A pin (i + 1) to B pin (j + 1). */
  endToEnd: CableReading[][];
  /** Same-end pairs at each end. */
  sameEnd: { A: SameEndPairs; B: SameEndPairs };
};

/** The full table for one condition. */
export function expectedTable(condition: CableCondition, flexed: boolean, ohms?: CableOhms): CableTable | CableRefusal {
  if (!isCondition(condition)) return refuse('bad_condition');
  if (!okOhms(ohms)) return refuse('bad_ohms');
  const pins: CablePin[] = [1, 2, 3];
  const endToEnd = pins.map((i) => pins.map((j) => readingAt(condition, flexed, { end: 'A', pin: i }, { end: 'B', pin: j }, ohms)));
  const same = (end: CableEnd): SameEndPairs => ({
    '1-2': readingAt(condition, flexed, { end, pin: 1 }, { end, pin: 2 }, ohms),
    '1-3': readingAt(condition, flexed, { end, pin: 1 }, { end, pin: 3 }, ohms),
    '2-3': readingAt(condition, flexed, { end, pin: 2 }, { end, pin: 3 }, ohms),
  });
  return { endToEnd, sameEnd: { A: same('A'), B: same('B') } };
}

// ── diagnosis ───────────────────────────────────────────────────────────────

export type CableObservation = { from: CablePoint; to: CablePoint; flexed?: boolean; reading: CableReading };
/** A reading the learner still needs: two pins, and whether the cable is flexed. */
export type NeededReading = { from: CablePoint; to: CablePoint; flexed: boolean; label: string };

export type DiagnoseResult =
  | {
      ok: true;
      /** The condition, only when the evidence is complete and rules out every other one. */
      named: CableCondition | null;
      /** Conditions the readings so far still fit. */
      candidates: CableCondition[];
      /** Readings still needed, in the order to take them. Empty when named, or when nothing fits. */
      missing: NeededReading[];
      message: string;
    }
  | CableRefusal;

const P = (end: CableEnd, pin: CablePin): CablePoint => ({ end, pin });

/** All 15 pairs in teaching order: through, end A pairs, crossed, end B pairs. */
const ALL_PAIRS: [CablePoint, CablePoint][] = [
  [P('A', 1), P('B', 1)],
  [P('A', 2), P('B', 2)],
  [P('A', 3), P('B', 3)],
  [P('A', 1), P('A', 2)],
  [P('A', 1), P('A', 3)],
  [P('A', 2), P('A', 3)],
  [P('A', 1), P('B', 2)],
  [P('A', 1), P('B', 3)],
  [P('A', 2), P('B', 1)],
  [P('A', 2), P('B', 3)],
  [P('A', 3), P('B', 1)],
  [P('A', 3), P('B', 2)],
  [P('B', 1), P('B', 2)],
  [P('B', 1), P('B', 3)],
  [P('B', 2), P('B', 3)],
];

const pairKey = (a: CablePoint, b: CablePoint): string => [net(a), net(b)].sort().join('-');

const pairLabel = (a: CablePoint, b: CablePoint, flexed: boolean): string =>
  `End ${a.end} pin ${a.pin} to end ${b.end} pin ${b.pin}${flexed ? ', with the cable flexed' : ''}`;

function sameReading(expected: CableReading, observed: CableReading): boolean {
  if (expected.open || observed.open) return expected.open === true && observed.open === true;
  const e = expected.ohms!;
  const o = observed.ohms!;
  return Math.abs(e - o) <= Math.max(1e-9, 1e-6 * Math.abs(e));
}

const isReading = (x: unknown): x is CableReading => {
  if (!x || typeof x !== 'object') return false;
  const r = x as { ohms?: unknown; open?: unknown };
  if (r.open === true) return r.ohms === undefined;
  return isFiniteNumber(r.ohms) && r.ohms >= 0;
};

/** Names the cable's condition only from enough evidence (see header). */
export function diagnose(readings: readonly CableObservation[], ohms?: CableOhms): DiagnoseResult {
  if (!Array.isArray(readings)) return refuse('bad_reading');
  if (!okOhms(ohms)) return refuse('bad_ohms');
  const readingOf = (c: CableCondition, flexed: boolean, a: CablePoint, b: CablePoint): CableReading => readingAt(c, flexed, a, b, ohms);
  for (const r of readings) {
    if (!r || !isPoint(r.from) || !isPoint(r.to)) return refuse('bad_point');
    if (!isReading(r.reading)) return refuse('bad_reading');
  }
  const taken = new Set(readings.map((r) => `${pairKey(r.from, r.to)}|${r.flexed === true}`));
  const takenAnyFlex = new Set(readings.map((r) => pairKey(r.from, r.to)));

  const candidates = CABLE_CONDITIONS.filter((c) =>
    readings.every((r) => sameReading(readingOf(c, r.flexed === true, r.from, r.to), r.reading)),
  );

  if (candidates.length === 0) {
    return {
      ok: true,
      named: null,
      candidates,
      missing: [],
      message:
        'These readings do not fit any cable this bench models. Take them again with the meter on Ω or BEEP, the red lead in the VΩ jack, and one probe on each pin.',
    };
  }

  // Required evidence: continuity on all three conductors, isolation between every pair.
  const missing: NeededReading[] = [];
  const need = (a: CablePoint, b: CablePoint, flexed: boolean) => missing.push({ from: a, to: b, flexed, label: pairLabel(a, b, flexed) });
  for (const pin of [1, 2, 3] as CablePin[]) {
    if (!takenAnyFlex.has(pairKey(P('A', pin), P('B', pin)))) need(P('A', pin), P('B', pin), false);
  }
  for (const [x, y] of [[1, 2], [1, 3], [2, 3]] as [CablePin, CablePin][]) {
    const either = takenAnyFlex.has(pairKey(P('A', x), P('A', y))) || takenAnyFlex.has(pairKey(P('B', x), P('B', y)));
    if (!either) need(P('A', x), P('A', y), false);
  }
  const evidenceComplete = missing.length === 0;

  // Readings that would still tell the remaining candidates apart.
  if (candidates.length > 1) {
    const splits: NeededReading[] = [];
    let flexSplit = false;
    for (const flexed of [false, true]) {
      for (const [a, b] of ALL_PAIRS) {
        if (taken.has(`${pairKey(a, b)}|${flexed}`)) continue;
        const first = readingOf(candidates[0]!, flexed, a, b);
        const differs = candidates.some((c) => !sameReading(first, readingOf(c, flexed, a, b)));
        if (!differs) continue;
        if (flexed && a.end !== b.end && a.pin === b.pin) {
          flexSplit = true; // listed below as a flex test of every conductor
          continue;
        }
        if (!missing.some((m) => pairKey(m.from, m.to) === pairKey(a, b) && m.flexed === flexed)) {
          splits.push({ from: a, to: b, flexed, label: pairLabel(a, b, flexed) });
        }
      }
    }
    if (flexSplit) {
      // A flex test checks every conductor, so the list does not point at one pin.
      for (const pin of [1, 2, 3] as CablePin[]) {
        if (!taken.has(`${pairKey(P('A', pin), P('B', pin))}|true`)) splits.push({ from: P('A', pin), to: P('B', pin), flexed: true, label: pairLabel(P('A', pin), P('B', pin), true) });
      }
    }
    missing.push(...splits);
  }

  if (candidates.length === 1 && evidenceComplete) {
    const c = candidates[0]!;
    return {
      ok: true,
      named: c,
      candidates,
      missing: [],
      message: `The readings rule out every other condition this bench models: ${CONDITION_LABEL[c]}.`,
    };
  }
  return {
    ok: true,
    named: null,
    candidates,
    missing,
    message: evidenceComplete
      ? 'The readings so far fit more than one condition. Take the readings still listed before you name a fault.'
      : 'Not enough evidence yet to name the cable condition. A cable check needs continuity on all three conductors and isolation between every pair of conductors, not pin 1 alone. Take the readings still listed.',
  };
}
