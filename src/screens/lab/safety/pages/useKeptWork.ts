/**
 * A page's WORK IN PROGRESS, kept for this visit to the lab (owner answers
 * F3 + B6, 2026-12-15; engine/sessionUnits `keep` / `kept` / `drop`).
 *
 * `useKeptState(key, initial)` is `useState` whose value is also held by the
 * lab screen's session under `key`: the Lesson 15 practice answers, an
 * inspection in progress and Part 1 of the final assessment come back when the
 * student leaves the page (PREV / NEXT / CONTENTS, a "Taught in Lesson N ›"
 * link) and returns. Memory only: no storage, no server, no credit, and
 * nothing outlives the lab screen. START OVER empties the session; a page's
 * own START AGAIN drops its own names (`session.drop`).
 *
 * With no key, or on a page drawn without the lab screen around it (no
 * session), it is plain `useState`, exactly as before.
 *
 * The value is written to the session in the same call that sets it (through
 * a mirror of the latest value), never from inside a state updater: a write
 * queued in an updater is lost when the page is left before it is drawn again.
 */
import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { useSafetySession } from './safetySession';

export function useKeptState<T>(key: string | undefined, initial: T | (() => T)): [T, Dispatch<SetStateAction<T>>] {
  const session = useSafetySession();
  const [value, setValue] = useState<T>(() => {
    const kept = key ? session?.kept<T>(key) : undefined;
    return kept !== undefined ? kept : typeof initial === 'function' ? (initial as () => T)() : (initial as T);
  });
  const latest = useRef(value);
  const set = useCallback<Dispatch<SetStateAction<T>>>(
    (next) => {
      const v = typeof next === 'function' ? (next as (prev: T) => T)(latest.current) : next;
      latest.current = v;
      if (key) session?.keep(key, v);
      setValue(v);
    },
    [key, session],
  );
  return [value, set];
}
