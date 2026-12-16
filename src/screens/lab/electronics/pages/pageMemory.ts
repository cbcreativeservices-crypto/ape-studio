/**
 * Electronics Workbench — each page's working state for the session (owner
 * answer to review HOLD 9, 2026-12-16: "Remember the bench").
 *
 * PagedLab mounts one page at a time, so leaving a lesson (NEXT, ‹ BACK,
 * CONTENTS) unmounted it: on the way back the bench was at its starting
 * settings and every YOUR TASK line read "not done", while CONTENTS still
 * showed the lesson as done (bug hunt 2, 2026-12-16). `useEwMemory` is
 * `useState` whose value also lands in a module-level map keyed by page and
 * name, so a page comes back as it was left: the bench settings, the YOUR
 * TASK lines, the quick-check answers, a case's jobs and readings.
 *
 * The Sound Systems lab's rule (soundsystems/pageMemory.ts), kept here:
 *   • Session only. Nothing is written to the device; an app restart starts
 *     clean (D57: guest work is ephemeral). Credit still lives where it did.
 *   • WHOSE work it is: the map is dropped when the shared ledger's epoch
 *     moves (a sign-out, an account change, a fresh Guest Mode), never when a
 *     guest signs in, so the next person never gets the last one's bench (or
 *     a finished page that would credit itself on mount).
 *   • START OVER (PagedLab `onStartOver`) drops it too, so the fresh practice
 *     run really is fresh.
 */
import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { sessionCarryEpoch } from '../../../../features/lab/sessionCarry';

const memory = new Map<string, unknown>();
let memoryEpoch = sessionCarryEpoch();

function liveMemory(): Map<string, unknown> {
  const e = sessionCarryEpoch();
  if (e !== memoryEpoch) {
    memory.clear();
    memoryEpoch = e;
  }
  return memory;
}

/** The memory scope of a lesson page (bench, cards, and Lesson 20's case page all use it). */
export const lessonScope = (num: number): string => `L${num}`;

/** START OVER: every page starts again from its starting state. */
export function clearEwMemory(): void {
  liveMemory().clear();
}

/** What is remembered under a scope and name (tests). */
export function peekEwMemory<T>(scope: string, name: string): T | undefined {
  return liveMemory().get(`${scope}:${name}`) as T | undefined;
}

/** Remember one value (the hook below writes through this). An empty scope remembers nothing. */
export function setEwMemory(scope: string, name: string, value: unknown): void {
  if (scope) liveMemory().set(`${scope}:${name}`, value);
}

/** `useState` that the page finds again when it comes back. An empty scope remembers nothing. */
export function useEwMemory<T>(scope: string, name: string, init: T | (() => T)): [T, Dispatch<SetStateAction<T>>] {
  const key = `${scope}:${name}`;
  const [value, setValue] = useState<T>(() => {
    const mem = liveMemory();
    if (scope && mem.has(key)) return mem.get(key) as T;
    return typeof init === 'function' ? (init as () => T)() : init;
  });
  useEffect(() => {
    setEwMemory(scope, name, value);
  }, [scope, name, value]);
  return [value, setValue];
}
