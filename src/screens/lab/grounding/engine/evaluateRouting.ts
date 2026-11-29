/**
 * Lesson 9 — cable routing for electrical performance (spec §12).
 * QUALITATIVE only: 'lower' | 'moderate' | 'higher' risk plus the reasons,
 * from source strength, parallel length, separation, susceptibility and
 * balance. No decibels, no measured values, no legal or universal spacing
 * distance, no verdict on a system. A route that is not allowed is never
 * scored: the answer is 'escalate'.
 *
 * PURE, zero React / React Native. No calculator models interference
 * coupling, so the scoring is local and deliberately coarse (points add,
 * then fall into three bands).
 */

export type Strength = 'low' | 'moderate' | 'high';
/** How the signal line meets the source: no shared length, one short crossing
 *  near a right angle, a short side-by-side stretch, or a long one. */
export type ParallelLength = 'none' | 'crossing' | 'short' | 'long';
export type Separation = 'close' | 'moderate' | 'far';
/** Low-level or high-impedance signals are more susceptible. */
export type Susceptibility = 'low' | 'high';
export type Balance = 'balanced' | 'unbalanced';

export type Route = {
  sourceStrength: Strength;
  parallelLength: ParallelLength;
  separation: Separation;
  susceptibility: Susceptibility;
  balance: Balance;
  /** false = the venue's rules or an approved design do not allow this path. */
  allowed?: boolean;
  /** A heavily loaded power reel left wound up nearby: a HEAT issue per its
   *  maker, not a noise issue. Adds a note, never changes the noise risk. */
  coiledPowerReelUnderLoad?: boolean;
};

export type RouteRisk = 'lower' | 'moderate' | 'higher';

export type RoutingResult =
  | { result: 'risk'; risk: RouteRisk; reasons: string[]; notes: string[] }
  | { result: 'escalate'; reasons: string[]; notes: string[] }
  | { result: 'refused'; message: string };

export const RISK_LABEL: Readonly<Record<RouteRisk, string>> = {
  lower: 'LOWER RISK',
  moderate: 'MODERATE RISK',
  higher: 'HIGHER RISK',
};

const STRENGTH = { low: 0, moderate: 1, high: 2 } as const;
const LENGTH = { none: 0, crossing: 0, short: 1, long: 2 } as const;
const SEP = { far: 0, moderate: 1, close: 2 } as const;

const ESCALATE_REASONS = [
  'There is no allowed route. Stop and ask the venue’s responsible person for an approved route rather than forcing one.',
];

function valid(r: Route): boolean {
  return (
    r != null &&
    Object.hasOwn(STRENGTH, r.sourceStrength) &&
    Object.hasOwn(LENGTH, r.parallelLength) &&
    Object.hasOwn(SEP, r.separation) &&
    (r.susceptibility === 'low' || r.susceptibility === 'high') &&
    (r.balance === 'balanced' || r.balance === 'unbalanced')
  );
}

export function evaluateRouting(r: Route): RoutingResult {
  if (!valid(r)) return { result: 'refused', message: 'Describe the route with each of its five factors.' };
  const notes: string[] = [];
  if (r.coiledPowerReelUnderLoad) {
    notes.push(
      'A heavily loaded power reel left wound up can overheat. That is a heat issue, not a noise issue: follow its maker’s limits for coiled and fully unwound use.',
    );
  }
  if (r.allowed === false) return { result: 'escalate', reasons: [...ESCALATE_REASONS], notes };

  const reasons: string[] = [];
  const src = STRENGTH[r.sourceStrength];
  let exposure: number;
  if (r.parallelLength === 'crossing') {
    exposure = 0;
    reasons.push('A short crossing near a right angle exposes very little cable. It reduces coupling a lot, but does not cancel it.');
  } else {
    exposure = LENGTH[r.parallelLength] + SEP[r.separation];
    if (r.parallelLength === 'long') reasons.push('A long side-by-side run gives the fields the most cable to couple into.');
    else if (r.parallelLength === 'short') reasons.push('A short side-by-side stretch gives the fields some cable to couple into.');
    if (r.separation === 'close') reasons.push('Running close to the source: fields are strongest nearby.');
    else if (r.separation === 'far') reasons.push('Distance from the source: fields weaken with distance.');
  }
  if (r.sourceStrength === 'high') reasons.push('A strong source, such as a busy power feeder, dimmers or a transformer.');
  else if (r.sourceStrength === 'low') reasons.push('A weak source nearby.');
  let receiver = 0;
  if (r.susceptibility === 'high') {
    receiver += 1;
    reasons.push('A low-level or high-impedance signal is more easily disturbed.');
  }
  if (r.balance === 'unbalanced') {
    receiver += 2;
    reasons.push('An unbalanced line has no matching leg, so pickup reaches the input.');
  } else {
    reasons.push('A balanced line rejects much of the pickup, but its rejection is finite, so separation still helps.');
  }
  if (r.sourceStrength !== 'low' && r.parallelLength !== 'crossing' && r.separation !== 'far') {
    reasons.push('A shield alone does little against low-frequency magnetic fields.');
  }

  const score = src + exposure + receiver; // 0 … 8
  let risk: RouteRisk = score >= 6 ? 'higher' : score >= 4 ? 'moderate' : 'lower';
  if (r.sourceStrength === 'low' && risk === 'higher') risk = 'moderate';
  return { result: 'risk', risk, reasons, notes };
}

/** Picks the lowest-risk ALLOWED route, or 'escalate' when none is allowed.
 *  Ties keep the first listed. */
export function chooseRoute(routes: readonly Route[]): { index: number; result: RoutingResult } | { index: -1; result: RoutingResult } {
  const order: Record<RouteRisk, number> = { lower: 0, moderate: 1, higher: 2 };
  let best: { index: number; result: Extract<RoutingResult, { result: 'risk' }> } | null = null;
  for (let index = 0; index < routes.length; index++) {
    const res = evaluateRouting(routes[index]);
    if (res.result !== 'risk') continue;
    if (!best || order[res.risk] < order[best.result.risk]) best = { index, result: res };
  }
  if (best) return best;
  return { index: -1, result: { result: 'escalate', reasons: [...ESCALATE_REASONS], notes: [] } };
}

// ── Lesson 9 presets: each route card (lesson09.ts) as engine inputs ────────

export const L09_ROUTES: Readonly<Record<string, Route>> = {
  /** Route A — mic line right next to a busy lighting feeder for most of the stage. */
  l09_card_parallel: { sourceStrength: 'high', parallelLength: 'long', separation: 'close', susceptibility: 'high', balance: 'balanced' },
  /** Route B — its own path on the far side of the stage. */
  l09_card_separate: { sourceStrength: 'high', parallelLength: 'none', separation: 'far', susceptibility: 'high', balance: 'balanced' },
  /** Route C — crosses the feeder once near a right angle. */
  l09_card_crossing: { sourceStrength: 'high', parallelLength: 'crossing', separation: 'close', susceptibility: 'high', balance: 'balanced' },
  /** Route D — right alongside a dimmer rack with a large transformer. */
  l09_card_transformer: { sourceStrength: 'high', parallelLength: 'short', separation: 'close', susceptibility: 'high', balance: 'balanced' },
  /** No allowed route — the only path is a power tray the venue forbids. */
  l09_card_no_route: { sourceStrength: 'high', parallelLength: 'long', separation: 'close', susceptibility: 'high', balance: 'balanced', allowed: false },
  /** The coiled power reel (heat note; the audio cable itself is not the issue). */
  l09_card_reel: { sourceStrength: 'low', parallelLength: 'none', separation: 'moderate', susceptibility: 'high', balance: 'balanced', coiledPowerReelUnderLoad: true },
};

/** The balanced-or-unbalanced card's three options as engine inputs (the
 *  stage has a lighting feeder; "the long line" is ~100 ft). */
export const L09_BALANCE_OPTIONS: Readonly<Record<'a_unbal' | 'b_anywhere' | 'c_di', Route>> = {
  a_unbal: { sourceStrength: 'high', parallelLength: 'none', separation: 'moderate', susceptibility: 'high', balance: 'unbalanced' },
  b_anywhere: { sourceStrength: 'high', parallelLength: 'long', separation: 'close', susceptibility: 'high', balance: 'balanced' },
  c_di: { sourceStrength: 'high', parallelLength: 'none', separation: 'far', susceptibility: 'high', balance: 'balanced' },
};

/** The lesson09 card a preset belongs to (routing is a cards interaction;
 *  its "states" are the card ids). */
export function lesson09CardId(preset: string): string | null {
  if (Object.hasOwn(L09_ROUTES, preset)) return preset;
  if (Object.hasOwn(L09_BALANCE_OPTIONS, preset)) return 'l09_card_balance';
  return null;
}
