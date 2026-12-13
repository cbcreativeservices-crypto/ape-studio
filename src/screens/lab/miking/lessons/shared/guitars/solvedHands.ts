/**
 * THE GUITARISTS' HANDS, SOLVED AHEAD (2026-12-13, HOLD J of the overnight report; owner: "yes" to cutting the
 * Acoustic Guitar lesson's first-visit wait — 17 s on the Pixel after the thumb search was made faster).
 *
 * Fitting a player's fretting hand and picking hand is a search (players/handModel.fitHand, dozens of trial
 * hands); its answer depends only on the numbers it is given. So the answers for every guitar-family lesson are
 * worked out once, on a computer (scripts/genSolvedHands.mjs), and shipped here (solvedHands.data.ts), each under
 * a fingerprint of the EXACT numbers that went in. A lesson asks `solvedOr` first: the same numbers find the
 * saved answer; any change to them (a new pose, a new instrument) finds nothing and the hand is solved as before
 * — so the table can make a hand slower, never wrong. test/solvedHands_20261213.test.ts solves every saved hand
 * afresh and requires the very same numbers (a change to the solver itself would fail there).
 */
import { SOLVED_HANDS } from './solvedHands.data.ts';

/** Every number as written by JSON, but -0 kept as -0 (JSON would write 0). */
export function encodeSolved(x: unknown): string {
  return JSON.stringify(x, (_k, v) => (typeof v === 'number' && Object.is(v, -0) ? '-0' : v));
}
function decodeSolved<T>(s: string): T {
  return JSON.parse(s, (_k, v) => (v === '-0' ? -0 : v)) as T;
}

/** FNV-1a over the text, 2 × 32 bits (a fingerprint, not a secret). */
function fingerprint(s: string): string {
  let a = 0x811c9dc5;
  let b = 0x01000193 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193);
    b = Math.imul(b ^ c, 0x5bd1e995) ^ (b >>> 13);
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

let mode: 'use' | 'off' | 'record' = 'use';
const recorded = new Map<string, string>();
/** (scripts and tests only) 'off': always solve; 'record': always solve and keep each answer for `takeRecorded`. */
export function setSolvedMode(m: 'use' | 'off' | 'record'): void {
  mode = m;
}
export function takeRecorded(): Map<string, string> {
  return new Map(recorded);
}

/** The saved answer for exactly these inputs, else `compute()`'s. `name` keeps different solvers apart. */
export function solvedOr<T>(name: string, inputs: unknown, compute: () => T): T {
  const key = `${name}:${fingerprint(encodeSolved(inputs))}`;
  if (mode === 'use') {
    const hit = SOLVED_HANDS[key];
    if (hit !== undefined) return decodeSolved<T>(hit);
    return compute();
  }
  const out = compute();
  if (mode === 'record') recorded.set(key, encodeSolved(out));
  return out;
}
