/**
 * A wait that a STOP can end at once (pass-1 redo 2026-12-14, G-CODE-003).
 *
 * Lesson 10's LISTEN press is latched while its example loads (useLatchedPress:
 * one run at a time). The first load of an example takes about a second (the
 * clip is synthesized and written). A second tap stopped the press, but the
 * stopped run still waited for its clip before it returned, so the latch stayed
 * held and a third tap inside that second did nothing: LISTEN stayed off, with
 * no sound and no line.
 *
 * `wait(p)` resolves or rejects with `p`, unless `cancel()` is called first:
 * then it rejects at once with "superseded". `p` itself is NOT cancelled: the
 * clip keeps being written in the background and stays in the player's cache,
 * so the next press finds it. This holds no sound and starts none; the fence
 * (startFenced) and the press token are untouched.
 *
 * Pure (no React, no native module), so a node test can run it.
 */
export type StoppableWait = {
  /** `p`, or a rejection the moment `cancel()` is called. One wait at a time: a new wait ends the one before it. */
  wait<T>(p: Promise<T>): Promise<T>;
  /** Ends the wait in flight (if any) now. Safe to call when nothing waits. */
  cancel(): void;
};

export function createStoppableWait(): StoppableWait {
  let end: (() => void) | null = null;
  const cancel = () => {
    const e = end;
    end = null;
    e?.();
  };
  return {
    wait<T>(p: Promise<T>): Promise<T> {
      cancel();
      const mine: { end: (() => void) | null } = { end: null };
      const gone = new Promise<never>((_, reject) => {
        mine.end = () => reject(new Error('superseded'));
      });
      end = mine.end;
      return Promise.race([p, gone]).finally(() => {
        if (end === mine.end) end = null;
      });
    },
    cancel,
  };
}
