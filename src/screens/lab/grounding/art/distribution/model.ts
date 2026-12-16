/**
 * Lesson 3 power distribution — THE TECHNICAL TRUTH (charter §2 layer 1).
 * Pure, zero React / React Native: the node tests import it directly.
 *
 * A fictional US 120 V venue with two VERIFIED branch circuits (lesson03):
 *   Circuit A: breaker 15 A → cord 15 A → strip 15 A, and a known 2 A load
 *              already on the circuit (elsewhere, not on the strip);
 *   Circuit B: breaker 20 A → cord 20 A → the B STRIP choice: 20 A rack
 *              distribution, or a 15 A strip (the strip then limits the path).
 * The six fictional equipment cards carry their nameplate input current. The
 * totals, the weakest rating and the verdict come from the Phase 3 engine
 * (evaluateLesson03 → evaluateDistribution), never from this file; the drawn
 * ratings below are pinned by a test to agree with the engine's limit.
 *
 * Placing cards is by TAP, never drag-only. ONE RULE (audit G-C-001,
 * 2026-12-14): the CIRCUIT key only chooses where a tap puts a card. Tapping
 * any card, placed or not, puts it on the CIRCUIT key's circuit and selects
 * it. Picking a circuit never moves a card.
 */
import { L03_EQUIPMENT } from '../../engine/evaluateDistribution.ts';

export type CircuitId = 'A' | 'B';
export type StripB = '20' | '15';
export type Upstream = 'verified' | 'unknown';
export type CardId = (typeof L03_EQUIPMENT)[number]['id'];

/** The cards' printed names (full, and short for a small glass). */
export const CARD_NAME: Readonly<Record<string, { full: string; short: string }>> = {
  mixer: { full: 'MIXER', short: 'MIXER' },
  stage_box: { full: 'STAGE BOX', short: 'ST. BOX' },
  speaker_1: { full: 'SPEAKER 1', short: 'SPK 1' },
  speaker_2: { full: 'SPEAKER 2', short: 'SPK 2' },
  sub: { full: 'SUBWOOFER', short: 'SUB' },
  lighting: { full: 'LIGHTING', short: 'LIGHTS' },
};

/** Amps as the drawing prints them: 1.2 A, 10 A, 20.7 A. */
export const fmtA = (a: number): string => `${Number(a.toFixed(1))} A`;

/** Every rating in each circuit's path, as drawn (the cord's rating is the
 *  lesson's own: "each with explicit distribution and cord ratings"). */
export type PathPart = { part: 'breaker' | 'cord' | 'strip' | 'distribution'; label: string; ratingA: number };
/** The short printed name of a part, for a strip too short for its full name
 *  beside the cord's tag. "DIST." is the page's own short word for the rack
 *  distribution (the B STRIP readout: "20 A DIST."). Pass-1 redo G-ART2-004. */
export const PART_SHORT: Readonly<Record<PathPart['part'], string>> = { breaker: 'BREAKER', cord: 'FEED', strip: 'STRIP', distribution: 'DIST.' };
export function pathParts(c: CircuitId, stripB: StripB): PathPart[] {
  if (c === 'A')
    return [
      { part: 'breaker', label: 'BREAKER', ratingA: 15 },
      { part: 'cord', label: 'FEED', ratingA: 15 },
      { part: 'strip', label: 'STRIP', ratingA: 15 },
    ];
  return [
    { part: 'breaker', label: 'BREAKER', ratingA: 20 },
    { part: 'cord', label: 'FEED', ratingA: 20 },
    stripB === '15' ? { part: 'strip', label: 'STRIP', ratingA: 15 } : { part: 'distribution', label: 'DISTRIBUTION', ratingA: 20 },
  ];
}

/** The meter's full scale (A): every total the lesson can reach fits (all six
 *  cards plus the existing load on A = 20.7 A). */
export const METER_FULL_A = 25;

/* ── placing cards by tap ────────────────────────────────────────────────── */

export type Placing = { placements: Readonly<Record<string, CircuitId>>; selected: string | null; circuit: CircuitId };

export const START = { placing: { placements: {}, selected: null, circuit: 'A' } as Placing, stripB: '20' as StripB, upstream: 'verified' as Upstream } as const;

/** Tap a card, placed or not: it goes onto the CIRCUIT key's circuit and is
 *  selected. */
export function tapCard(p: Placing, id: string): Placing {
  if (!L03_EQUIPMENT.some((e) => e.id === id)) return p;
  return { ...p, placements: { ...p.placements, [id]: p.circuit }, selected: id };
}
/** Pick a circuit: it only chooses where the next tap puts a card. It never
 *  moves a card, selected or not. */
export function pickCircuit(p: Placing, c: CircuitId): Placing {
  return { ...p, circuit: c };
}
/** Unplug the selected card. */
export function unplugSelected(p: Placing): Placing {
  if (!p.selected) return p;
  const { [p.selected]: _gone, ...rest } = p.placements;
  return { ...p, placements: rest, selected: null };
}
export function unplugAll(p: Placing): Placing {
  return { ...p, placements: {}, selected: null };
}

/* ── the drawing's KEY: exactly the lesson's figure.key, in its order (9) ── */
export type KeySymbol = 'breaker' | 'circuitTag' | 'cord' | 'strip' | 'card' | 'existing' | 'weakest' | 'total' | 'notVerified';
export const KEY_SYMBOLS: readonly KeySymbol[] = ['breaker', 'circuitTag', 'cord', 'strip', 'card', 'existing', 'weakest', 'total', 'notVerified'];

export function keyHere(sym: KeySymbol, upstream: Upstream, anyPlaced: boolean): boolean {
  if (sym === 'notVerified') return upstream === 'unknown';
  if (sym === 'total') return upstream === 'verified';
  if (sym === 'card') return anyPlaced;
  return true;
}
