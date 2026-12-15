/**
 * Pro Audio Safety Lab — what was PASSED IN THIS VISIT to the lab (code audit
 * S-C-001 / S-C-002, 2026-12-14). PURE, zero React; node-loadable.
 *
 * The final assessment's two gates (page 18) and the two required guided
 * inspections (Lesson 15) are each recorded on their own, and the page says so
 * ("Part 1 is recorded. It stays recorded, whatever happens on a later
 * attempt."). They used to live only inside the page component, so PREV /
 * NEXT / CONTENTS or a "Taught in Lesson N" link threw them away and the page
 * came back reading "not passed yet".
 *
 * One of these is made by the lab screen (SafetyLabScreen) and handed to the
 * pages, so a pass lasts as long as the lab screen does:
 *   • a pass is only ever ADDED (like recordAssessmentPass and
 *     recordInspectionPass): a failed attempt takes nothing away. The one
 *     thing that empties it is the learner's own START OVER, which clears the
 *     lab's page marks for a fresh practice run (PagedLab `onStartOver`), so
 *     page 18 and Lesson 15 start fresh with every other page;
 *   • it lives in memory only: no device storage, no server write, no credit
 *     (credit wiring is a later, owner-approved phase). Leaving the lab ends it;
 *   • WHOSE passes they are: `epochNow` is the session ledger's epoch
 *     (features/lab/sessionCarry `sessionCarryEpoch`), which changes on a
 *     sign-out or a change of account. A pass banked before that is dropped,
 *     so the next person never inherits it. A guest who signs in keeps theirs
 *     (the epoch does not change), like every other lab's session work.
 *
 * WORK IN PROGRESS is kept the same way (owner answers F3 + B6, 2026-12-15):
 * the Lesson 15 practice answers, an inspection in progress and Part 1 of the
 * final assessment used to be lost the moment the student followed a "Taught
 * in Lesson N ›" link. `keep` / `kept` / `drop` hold a page's own unfinished
 * state by name for as long as the lab screen is mounted:
 *   • memory only, exactly like the passes: no storage, no server, no credit;
 *   • the same fence: a sign-out or a change of account empties it;
 *   • START OVER (`reset`) empties it with the passes, and a page's own START
 *     AGAIN / TAKE THE DECISIONS AGAIN drops its own entries;
 *   • leaving the lab ends it: nothing here outlives the lab screen.
 * Kept work is never a pass: only `bank` records one.
 */
export type SafetySession = {
  /** Every unit passed in this visit (a copy: the caller may change it). */
  units: () => Set<string>;
  /** Records units as passed. Only ever adds. */
  bank: (units: Iterable<string>) => void;
  /** START OVER: the fresh practice run starts with nothing passed and no work kept. */
  reset: () => void;
  /** Work in progress kept for this visit under `key` (undefined when none). */
  kept: <T>(key: string) => T | undefined;
  /** Keeps a page's unfinished work under `key` for this visit. Never a pass. */
  keep: (key: string, value: unknown) => void;
  /** Drops the work kept under `key` and under every `key/…` name (a page's own START AGAIN). */
  drop: (key: string) => void;
};

export function createSafetySession(epochNow: () => number = () => 0): SafetySession {
  let banked = new Set<string>();
  let work = new Map<string, unknown>();
  let epoch = epochNow();
  /** A sign-out or a change of account since the last look: start empty. */
  const fence = () => {
    const now = epochNow();
    if (now !== epoch) {
      banked = new Set();
      work = new Map();
      epoch = now;
    }
  };
  return {
    units: () => {
      fence();
      return new Set(banked);
    },
    bank: (units) => {
      fence();
      for (const u of units) banked.add(u);
    },
    reset: () => {
      banked = new Set();
      work = new Map();
      epoch = epochNow();
    },
    kept: <T>(key: string) => {
      fence();
      return work.get(key) as T | undefined;
    },
    keep: (key, value) => {
      fence();
      work.set(key, value);
    },
    drop: (key) => {
      fence();
      for (const k of [...work.keys()]) if (k === key || k.startsWith(`${key}/`)) work.delete(k);
    },
  };
}
