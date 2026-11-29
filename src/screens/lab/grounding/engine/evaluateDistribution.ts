/**
 * Lesson 3 — loads and practical power distribution (spec §6).
 *
 * PURE, zero React / React Native. Adds nameplate currents (amps, as the
 * maker states them — never watts ÷ volts) per circuit, counts the known
 * existing load, and compares the total with the WEAKEST rating in the path
 * (circuit breaker or strip / distribution, whichever is lower).
 *
 * Verdicts are a comparison of numbers: 'within_stated_ratings' | 'exceeds' |
 * 'not_verified'. Never a safety verdict (spec §6, §18; labTypes header). A circuit
 * whose other loads are unknown shows NOT VERIFIED and NO total.
 *
 * The optional continuous-load check (US teaching example, spec §6):
 * non-continuous + 1.25 × continuous ≤ the circuit's breaker rating. Local,
 * not the calculator's: the Calculator Lab's 'safeLoad' gives 0.8 × breaker
 * for an all-continuous load and does not take a mixed load, so it is not
 * this formula. The ampacity calculator's 125 % rule sizes conductors, not
 * a load check either.
 */
import { isFiniteNumber, sumAmps, tidy } from './num.ts';

export type DistributionVerdict = 'within_stated_ratings' | 'exceeds' | 'not_verified';

export const VERDICT_LABEL: Readonly<Record<DistributionVerdict, string>> = {
  within_stated_ratings: 'WITHIN THE STATED RATINGS',
  exceeds: 'EXCEEDS',
  not_verified: 'NOT VERIFIED',
};

export type CircuitIn = {
  id: string;
  /** Branch-circuit (breaker) rating, amps. */
  ratingA: number;
  /** false = what else is on this circuit is unknown (upstream not verified). */
  verified: boolean;
  /** Known load already on the circuit, amps (counted as non-continuous). */
  existingLoadA: number;
  /** Strip / distribution / cord in the path, with its own rating. */
  strip?: { ratingA: number };
};

export type EquipmentIn = { id: string; amps: number };

export type DistributionInput = {
  circuits: readonly CircuitIn[];
  /** equipmentId → circuitId. Equipment not listed is unplaced. */
  placements: Readonly<Record<string, string>>;
  equipment: readonly EquipmentIn[];
  /** Optional US continuous-load teaching check: the equipment ids whose
   *  maximum current is expected to last 3 hours or more. */
  continuous?: { equipmentIds: readonly string[] };
};

export type ContinuousCheck = {
  continuousA: number;
  noncontinuousA: number;
  /** non-continuous + 1.25 × continuous, amps. */
  equivalentA: number;
  breakerRatingA: number;
  verdict: DistributionVerdict;
};

export type CircuitResult = {
  id: string;
  equipmentIds: string[];
  /** Sum of the placed equipment cards, amps. */
  equipmentA: number;
  /** Equipment + existing load, amps. null when NOT VERIFIED (a total without
   *  every load would be a guess). */
  totalA: number | null;
  /** The weakest rating in the path: min(breaker, strip). */
  limitingRatingA: number;
  limitedBy: 'circuit' | 'strip';
  verdict: DistributionVerdict;
  continuous?: ContinuousCheck;
};

export type DistributionResult =
  | { ok: true; circuits: CircuitResult[] }
  | { ok: false; reason: 'invalid_rating' | 'invalid_current' | 'unknown_circuit' | 'unknown_equipment' | 'duplicate_id'; message: string };

const MAX_AMPS = 1000; // bound: no lab card or rating comes near this

const validAmps = (x: unknown, allowZero: boolean): x is number =>
  isFiniteNumber(x) && x <= MAX_AMPS && (allowZero ? x >= 0 : x > 0);

/** The illustrative US continuous-load check (spec §6), alone. */
export function continuousLoadCheck(continuousA: number, noncontinuousA: number, breakerRatingA: number): ContinuousCheck | null {
  if (!validAmps(continuousA, true) || !validAmps(noncontinuousA, true) || !validAmps(breakerRatingA, false)) return null;
  const equivalentA = tidy(noncontinuousA + 1.25 * continuousA);
  return {
    continuousA,
    noncontinuousA,
    equivalentA,
    breakerRatingA,
    verdict: equivalentA <= breakerRatingA ? 'within_stated_ratings' : 'exceeds',
  };
}

export function evaluateDistribution(input: DistributionInput): DistributionResult {
  const circuitIds = new Set<string>();
  for (const c of input.circuits) {
    if (circuitIds.has(c.id)) return { ok: false, reason: 'duplicate_id', message: `Circuit ${c.id} is listed twice.` };
    circuitIds.add(c.id);
    if (!validAmps(c.ratingA, false) || (c.strip && !validAmps(c.strip.ratingA, false))) {
      return { ok: false, reason: 'invalid_rating', message: `Circuit ${c.id} needs a real current rating above 0 A.` };
    }
    if (!validAmps(c.existingLoadA, true)) {
      return { ok: false, reason: 'invalid_current', message: `Circuit ${c.id}'s existing load must be a real current of 0 A or more.` };
    }
  }
  const amps = new Map<string, number>();
  for (const e of input.equipment) {
    if (amps.has(e.id)) return { ok: false, reason: 'duplicate_id', message: `Equipment ${e.id} is listed twice.` };
    if (!validAmps(e.amps, true)) {
      return { ok: false, reason: 'invalid_current', message: `${e.id} needs its nameplate current: a real number of amps, 0 or more.` };
    }
    amps.set(e.id, e.amps);
  }
  for (const [eq, circ] of Object.entries(input.placements)) {
    if (!amps.has(eq)) return { ok: false, reason: 'unknown_equipment', message: `There is no equipment card called ${eq}.` };
    if (!circuitIds.has(circ)) return { ok: false, reason: 'unknown_circuit', message: `There is no circuit called ${circ}.` };
  }
  const continuousIds = new Set(input.continuous?.equipmentIds ?? []);

  const circuits = input.circuits.map((c): CircuitResult => {
    const equipmentIds = input.equipment.filter((e) => input.placements[e.id] === c.id).map((e) => e.id);
    const equipmentA = sumAmps(equipmentIds.map((id) => amps.get(id) as number));
    const stripA = c.strip?.ratingA;
    const limitedBy = stripA !== undefined && stripA < c.ratingA ? 'strip' : 'circuit';
    const limitingRatingA = limitedBy === 'strip' ? (stripA as number) : c.ratingA;
    if (!c.verified) {
      return { id: c.id, equipmentIds, equipmentA, totalA: null, limitingRatingA, limitedBy, verdict: 'not_verified' };
    }
    const totalA = sumAmps([equipmentA, c.existingLoadA]);
    const result: CircuitResult = {
      id: c.id,
      equipmentIds,
      equipmentA,
      totalA,
      limitingRatingA,
      limitedBy,
      verdict: totalA <= limitingRatingA ? 'within_stated_ratings' : 'exceeds',
    };
    if (input.continuous) {
      const contA = sumAmps(equipmentIds.filter((id) => continuousIds.has(id)).map((id) => amps.get(id) as number));
      const nonA = sumAmps([totalA, -contA]);
      const check = continuousLoadCheck(contA, nonA, c.ratingA);
      if (check) result.continuous = check;
    }
    return result;
  });
  return { ok: true, circuits };
}

// ── Lesson 3 preset (lesson03.ts: fictional US 120 V venue) ──────────────────

/** The six fictional equipment cards (spec §6). */
export const L03_EQUIPMENT: readonly EquipmentIn[] = [
  { id: 'mixer', amps: 1.2 },
  { id: 'stage_box', amps: 0.5 },
  { id: 'speaker_1', amps: 3.5 },
  { id: 'speaker_2', amps: 3.5 },
  { id: 'sub', amps: 6 },
  { id: 'lighting', amps: 4 },
];

export const L03_FIRST_FOUR = ['mixer', 'stage_box', 'speaker_1', 'speaker_2'] as const;

/** Circuit A: 15 A with a known 2 A load. Circuit B: 20 A through the B STRIP
 *  choice (20 A distribution or a 15 A strip). UPSTREAM applies to both. */
export function l03Circuits(stripB: '20' | '15', upstream: 'verified' | 'unknown'): CircuitIn[] {
  const verified = upstream === 'verified';
  return [
    { id: 'A', ratingA: 15, verified, existingLoadA: 2 },
    { id: 'B', ratingA: 20, verified, existingLoadA: 0, strip: { ratingA: stripB === '15' ? 15 : 20 } },
  ];
}

export type L03Input = { placements: Readonly<Record<string, string>>; stripB: '20' | '15'; upstream: 'verified' | 'unknown' };

export function evaluateLesson03(i: L03Input): DistributionResult {
  return evaluateDistribution({ circuits: l03Circuits(i.stripB, i.upstream), placements: i.placements, equipment: L03_EQUIPMENT });
}

/** The lesson03 simulator state for these placements, or null for a free-play
 *  layout that has no named state (the meters still show the engine result).
 *  'adjacent' is a teaching card about the outlet next door; no control
 *  layout reaches it, so it is never returned here. */
export function lesson03StateId(i: L03Input): 'all_on_a' | 'first_four' | 'first_five' | 'split' | 'strip_limit' | 'not_verified' | null {
  if (i.upstream === 'unknown') return 'not_verified';
  const on = (circ: string) => L03_EQUIPMENT.filter((e) => i.placements[e.id] === circ).map((e) => e.id).sort().join(',');
  const set = (ids: readonly string[]) => [...ids].sort().join(',');
  const a = on('A');
  const b = on('B');
  if (a === set(L03_EQUIPMENT.map((e) => e.id)) && b === '') return 'all_on_a';
  if (a === set(L03_FIRST_FOUR) && b === '') return 'first_four';
  if (a === set([...L03_FIRST_FOUR, 'sub']) && b === '') return 'first_five';
  if (a === set(L03_FIRST_FOUR) && b === set(['sub', 'lighting'])) return i.stripB === '15' ? 'strip_limit' : 'split';
  return null;
}
