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
 */
export type SafetySession = {
  /** Every unit passed in this visit (a copy: the caller may change it). */
  units: () => Set<string>;
  /** Records units as passed. Only ever adds. */
  bank: (units: Iterable<string>) => void;
  /** START OVER: the fresh practice run starts with nothing passed. */
  reset: () => void;
};

export function createSafetySession(epochNow: () => number = () => 0): SafetySession {
  let banked = new Set<string>();
  let epoch = epochNow();
  /** A sign-out or a change of account since the last look: start empty. */
  const fence = () => {
    const now = epochNow();
    if (now !== epoch) {
      banked = new Set();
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
      epoch = epochNow();
    },
  };
}
