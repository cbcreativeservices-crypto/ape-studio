/**
 * Lesson 6 — balanced and unbalanced interconnections (spec §9). The
 * differential receiver outputs V+ − V−.
 *
 *   differential:        V+ = 0.5s + (1 + m)·n,  V− = −0.5s + n  → out = s + m·n
 *   impedance-balanced:  V+ = s + (1 + m)·n,     V− = n          → out = s + m·n
 *   unbalanced:          V+ = s + n (one conductor, return in the shield),
 *                        V− = 0 (the reference)                 → out = s + n
 *
 * m is the MISMATCH (how much more noise one leg picks up), 0 – 0.10. With
 * m = 0 the identical noise cancels and out = s exactly. A balanced line is
 * defined by matched impedances to the reference, so the impedance-balanced
 * source is balanced even with all the signal on one leg.
 *
 * PURE, zero React / React Native. No calculator implements a differential
 * receiver, so this is local. Outputs are trimmed of float noise (tidy) so
 * an exact cancellation reads exactly.
 */
import { isFiniteNumber, seededRandom, tidy } from './num.ts';

export type SourceType = 'differential' | 'impedance_balanced' | 'unbalanced';

export const SOURCE_TYPES: readonly SourceType[] = ['differential', 'impedance_balanced', 'unbalanced'];

/** MISMATCH control: 0–10 %, as a fraction 0–0.10. */
export const MISMATCH_MAX = 0.1;

/** Sample bound: traces are normalised to about ±1; anything past ±1000 is a
 *  caller error, refused rather than drawn. */
const SAMPLE_MAX = 1000;

export const SOURCE_EXPLANATION: Readonly<Record<SourceType, string>> = {
  differential:
    'The signal is split between the two legs, and the noise arrives the same on both. Subtracting one leg from the other keeps the signal and cancels the noise.',
  impedance_balanced:
    'All the signal is on one leg, but both legs have matched impedances to the reference, so noise arrives equally on both. With MISMATCH at 0 % it cancels. This is a balanced line.',
  unbalanced:
    'One signal conductor inside a shield that carries the return. Noise picked up along the way has no matching partner to cancel against, so it reaches the input.',
};

export type DiffSample = { vPlus: number; vMinus: number; out: number };

export type DiffRefusal = { ok: false; reason: 'not_a_number' | 'out_of_range' | 'unknown_source' | 'length_mismatch'; message: string };

function check(mismatch: number, source: string): DiffRefusal | null {
  if (!isFiniteNumber(mismatch)) return { ok: false, reason: 'not_a_number', message: 'Mismatch must be a number.' };
  if (mismatch < 0 || mismatch > MISMATCH_MAX) return { ok: false, reason: 'out_of_range', message: 'Mismatch runs from 0 % to 10 %.' };
  if (!(SOURCE_TYPES as readonly string[]).includes(source)) return { ok: false, reason: 'unknown_source', message: 'Choose a source type.' };
  return null;
}

const sampleOk = (x: unknown): x is number => isFiniteNumber(x) && Math.abs(x) <= SAMPLE_MAX;

function one(s: number, n: number, m: number, source: SourceType): DiffSample {
  let vPlus: number;
  let vMinus: number;
  if (source === 'differential') {
    vPlus = 0.5 * s + (1 + m) * n;
    vMinus = -0.5 * s + n;
  } else if (source === 'impedance_balanced') {
    vPlus = s + (1 + m) * n;
    vMinus = n;
  } else {
    vPlus = s + n;
    vMinus = 0;
  }
  // out from the unrounded legs, so trimming V+ and V− never shifts it.
  return { vPlus: tidy(vPlus), vMinus: tidy(vMinus), out: tidy(vPlus - vMinus) };
}

/** One sample, or whole traces when s and n are arrays of equal length. */
export function differentialSignal(s: number, n: number, mismatch: number, source: SourceType): ({ ok: true } & DiffSample) | DiffRefusal;
export function differentialSignal(
  s: readonly number[],
  n: readonly number[],
  mismatch: number,
  source: SourceType,
): { ok: true; vPlus: number[]; vMinus: number[]; out: number[] } | DiffRefusal;
export function differentialSignal(
  s: number | readonly number[],
  n: number | readonly number[],
  mismatch: number,
  source: SourceType,
): ({ ok: true } & DiffSample) | { ok: true; vPlus: number[]; vMinus: number[]; out: number[] } | DiffRefusal {
  const bad = check(mismatch, source);
  if (bad) return bad;
  if (typeof s === 'number' || typeof n === 'number') {
    if (typeof s !== 'number' || typeof n !== 'number') {
      return { ok: false, reason: 'length_mismatch', message: 'Signal and noise must both be single values or both be traces.' };
    }
    if (!sampleOk(s) || !sampleOk(n)) return { ok: false, reason: 'not_a_number', message: 'Signal and noise must be real numbers within range.' };
    return { ok: true, ...one(s, n, mismatch, source) };
  }
  if (s.length !== n.length) return { ok: false, reason: 'length_mismatch', message: 'Signal and noise traces must be the same length.' };
  const vPlus: number[] = [];
  const vMinus: number[] = [];
  const out: number[] = [];
  for (let i = 0; i < s.length; i++) {
    if (!sampleOk(s[i]) || !sampleOk(n[i])) return { ok: false, reason: 'not_a_number', message: 'Signal and noise must be real numbers within range.' };
    const r = one(s[i], n[i], mismatch, source);
    vPlus.push(r.vPlus);
    vMinus.push(r.vMinus);
    out.push(r.out);
  }
  return { ok: true, vPlus, vMinus, out };
}

/** A reproducible noise trace in [−amount, +amount] (NOISE control 0–100 % →
 *  amount 0–1). Same seed, same trace. */
export function noiseTrace(length: number, amount: number, seed = 1): number[] {
  const len = isFiniteNumber(length) ? Math.max(0, Math.min(48000, Math.trunc(length))) : 0;
  const a = isFiniteNumber(amount) ? Math.max(0, Math.min(1, amount)) : 0;
  const rnd = seededRandom(seed);
  return Array.from({ length: len }, () => tidy(a * (rnd() * 2 - 1)));
}

/** A sine signal trace of `cycles` cycles over `length` samples, peak 1. */
export function sineTrace(length: number, cycles = 2): number[] {
  const len = isFiniteNumber(length) ? Math.max(0, Math.min(48000, Math.trunc(length))) : 0;
  const c = isFiniteNumber(cycles) ? cycles : 0;
  return Array.from({ length: len }, (_, i) => {
    const v = Math.sin((2 * Math.PI * c * i) / Math.max(1, len));
    return Math.abs(v) < 1e-12 ? 0 : tidy(v); // sin(π) is 1.2e-16 in floats: a zero crossing reads 0
  });
}

/** The lesson06 simulator state for the SOURCE / MISMATCH controls
 *  (mismatchPct 0–10). Returns null when the inputs are refused. */
export function lesson06StateId(source: SourceType, mismatchPct: number): 'ideal' | 'mismatch' | 'imp_balanced' | 'unbalanced' | null {
  if (check(isFiniteNumber(mismatchPct) ? mismatchPct / 100 : NaN, source)) return null;
  if (source === 'unbalanced') return 'unbalanced';
  if (source === 'impedance_balanced') return 'imp_balanced';
  return mismatchPct > 0 ? 'mismatch' : 'ideal';
}
