/**
 * useWalkState — what a page reports to its walk (plan 4.4): its controls by
 * name in REAL units (ms, %, Hz, on/off — a rack fader only knows a 0–1 lane
 * position, so the page reports the numbers), plus `playing` and `source`.
 *
 * Returns the same object while nothing changed (a shallow compare), so the
 * walk checks its rule after every real change and never on a mere re-render.
 */
import { useRef } from 'react';
import type { WalkState, WalkValue } from './types';

export function sameWalkState(a: WalkState, b: WalkState): boolean {
  const ka = Object.keys(a);
  if (ka.length !== Object.keys(b).length) return false;
  return ka.every((k) => Object.is(a[k], b[k]));
}

export function useWalkState(raw: Record<string, WalkValue | undefined>): WalkState {
  const ref = useRef<WalkState>(raw);
  if (!sameWalkState(ref.current, raw)) ref.current = raw;
  return ref.current;
}

/** The walk name of a control from its dock label: lower case, letters and
 *  digits only ("PING-PONG" → "pingpong", "REPEAT DAMPING" → "repeatdamping"). */
export function walkName(label: string): string {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, '');
}
