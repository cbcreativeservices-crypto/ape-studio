/**
 * tuningProgress — Tuning & Temperament Lab persistence (spec Stage 5 §3).
 * AsyncStorage `ape:tuning:v1`. Persists completed chapters, last chapter and
 * overall completion — never audio, animation or drag state.
 *
 * GUESTS (owner ruling 2026-10-01): the screen saves nothing for a guest; it
 * HOLDS the chapters they finish and the place they reach
 * (holdTuningProgress) and the shared ledger (features/lab/sessionCarry)
 * writes them to the account they sign in to in the same app session.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { dropSessionWork, holdSessionWork, peekSessionWork, registerSessionCarry, sessionIsSettledAccount } from '../lab/sessionCarry';
import { armSaveFailureReport, reportUnhandledSaveFailure } from '../storage/saveFailureNotice';

const KEY = 'ape:tuning:v1';

export type TuningProgress = {
  completed: number[];
  lastChapter: number;
  done: boolean;
  /** Basic View / See the Math — a learner setting, kept like the ear lab's toggles. */
  mathView: boolean;
};

const EMPTY: TuningProgress = { completed: [], lastChapter: 0, done: false, mathView: false };

/** The last read of storage itself FAILED (night pass 3, 2026-10-01; the Amp
 *  lab's pass-2 fix). The empty fallback must never be written back: the lab
 *  persists on every chapter move, so one failed read used to overwrite every
 *  completed chapter — credit removed. Saves stay off until a read succeeds.
 *  Not account state: the next lab mount re-reads and clears it. */
const storage = { readFailed: false };

/** True while the last read of storage FAILED (owner 2026-10-03, "do 2"): the
 *  lab says so instead of showing every chapter unstarted. Read-only. */
export function isTuningProgressUnreadable(): boolean {
  return storage.readFailed;
}

export async function loadTuningProgress(): Promise<TuningProgress> {
  let raw: string | null;
  try {
    raw = await AsyncStorage.getItem(KEY);
    storage.readFailed = false;
  } catch {
    storage.readFailed = true;
    return { ...EMPTY, completed: [] };
  }
  if (!raw) return { ...EMPTY, completed: [] };
  const parsed = parseTuning(raw);
  if (parsed) return parsed;
  // DAMAGED (owner ruling 2026-12-02, Top 5 #5 (a)): a copy that will not
  // parse is SET ASIDE under `:damaged` and the lab starts fresh, like
  // createLocalStore. Not UNREADABLE: damaged data never heals, so refusing
  // saves would block START OVER and every chapter for good.
  setAsideDamagedTuning(raw);
  return { ...EMPTY, completed: [] };
}

/** Pure: a stored copy, or null when it will not parse (damaged). */
export function parseTuning(raw: string): TuningProgress | null {
  try {
    const p = JSON.parse(raw) as Partial<TuningProgress> | null;
    if (p == null || typeof p !== 'object' || Array.isArray(p)) return null;
    return {
      completed: Array.isArray(p.completed) ? p.completed.filter((n): n is number => typeof n === 'number') : [],
      lastChapter: typeof p.lastChapter === 'number' ? p.lastChapter : 0,
      done: !!p.done,
      mathView: !!p.mathView,
    };
  } catch {
    return null;
  }
}

/** The damaged copy is kept under `ape:tuning:v1:damaged` (wiped with the
 *  account like every `ape:` key), never silently discarded. Best-effort. */
function setAsideDamagedTuning(raw: string): void {
  void AsyncStorage.setItem(`${KEY}:damaged`, raw).catch(() => {});
}

export async function saveTuningProgress(p: TuningProgress): Promise<void> {
  // The change an unreadable read drops is SAID (hunt 7, 2026-10-03; hunt 6's
  // drum/mastering rule): a chapter's ✓ showed complete and was gone next
  // visit, without a word. The screen saves only after a change (a chapter
  // done, a move, BASIC/MATH).
  if (storage.readFailed) reportUnhandledSaveFailure();
  if (storage.readFailed) return; // never write an unreadable read's empty copy back
  const reportRefused = armSaveFailureReport();
  try {
    // What a guest session held is never dropped by a save from an older copy.
    await AsyncStorage.setItem(KEY, JSON.stringify(withHeldTuning(p, peekSessionWork<HeldTuning>(CARRY_KEY))));
  } catch {
    // A chapter the device refused is told to the learner (owner 2026-10-03).
    reportRefused();
  }
}

/** A guest's work this session (deltas only). */
export type HeldTuning = { completed: number[]; lastChapter?: number; mathView?: boolean; /** the set was once complete (kept through a START OVER) */ done?: boolean };
const CARRY_KEY = 'tuning';

/** Hold a chapter finished, the chapter reached, or the BASIC/MATH pick. */
export function holdTuningProgress(d: { done?: number; lastChapter?: number; mathView?: boolean }): void {
  holdSessionWork<HeldTuning>(CARRY_KEY, (prev) => {
    const completed = prev?.completed ?? [];
    return {
      completed: d.done != null && !completed.includes(d.done) ? [...completed, d.done].sort((a, b) => a - b) : [...completed],
      lastChapter: d.lastChapter ?? prev?.lastChapter,
      mathView: d.mathView ?? prev?.mathView,
      done: prev?.done,
    };
  });
}

/** START OVER (PRACTICE) clears the chapter marks held this session too
 *  (owner ruling 2026-12-02, labsSound [LEAD]; the pagedProgress
 *  forgetHeldPaged rule): otherwise the sign-in hand-off, or the next save
 *  of a learner who signed in this session, put the cleared ✓ marks back.
 *  The BASIC/MATH pick and a once-complete set (`done`, sticky) stay held. */
export function forgetHeldTuningChapters(): void {
  const prev = peekSessionWork<HeldTuning>(CARRY_KEY);
  dropSessionWork(CARRY_KEY);
  if (!prev) return;
  // A settled account: the reset's own save writes `done` and the pick. A
  // re-hold would flush the hand-off writer, whose read of the OLD copy lands
  // after that save and puts the cleared marks back (checker, 2026-12-02).
  if (sessionIsSettledAccount()) return;
  const done =!!prev.done || (chapterTotal != null && prev.completed.length >= chapterTotal);
  if (prev.mathView == null && !done) return;
  holdSessionWork<HeldTuning>(CARRY_KEY, () => ({ completed: [], mathView: prev.mathView, done: done || undefined }));
}

/** Pure: a copy plus held work — chapters a union (`done` recomputed from
 *  the chapter count when given, never cleared). `takePlace`: the hand-off
 *  itself puts the learner where the guest session left them. */
export function withHeldTuning(p: TuningProgress, h: HeldTuning | undefined, takePlace = false, chapterCount?: number): TuningProgress {
  if (!h) return p;
  const completed = [...new Set([...p.completed, ...h.completed])].sort((a, b) => a - b);
  return {
    completed,
    lastChapter: takePlace && h.lastChapter != null ? h.lastChapter : p.lastChapter,
    done: p.done || !!h.done || (chapterCount != null && completed.length >= chapterCount),
    mathView: takePlace && h.mathView != null ? h.mathView : p.mathView,
  };
}

let chapterTotal: number | undefined;
/** The lab's chapter count (the screen tells the store), so a hand-off that
 *  completes the set marks the lab done. */
export function setTuningChapterCount(n: number): void {
  chapterTotal = n;
}

registerSessionCarry<HeldTuning>(CARRY_KEY, async (h) => {
  const reportRefused = armSaveFailureReport();
  let raw: string | null;
  try {
    raw = await AsyncStorage.getItem(KEY);
  } catch {
    return false; // never over a copy that could not be read
  }
  let stored: TuningProgress = { ...EMPTY, completed: [] };
  if (raw) {
    const parsed = parseTuning(raw);
    if (parsed) stored = parsed;
    else setAsideDamagedTuning(raw); // damaged: set aside, then start fresh, like a load
  }
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(withHeldTuning(stored, h, true, chapterTotal)));
    return true;
  } catch {
    reportRefused(); // the guest's carried chapters
    return false;
  }
});

/** Pure: START OVER (PRACTICE) — owner ruling 2026-10-14, #20. The chapter
 *  marks and the place go; `done` (the lab once completed — its credit is
 *  banked in labCompletion) and the BASIC/MATH setting stay. */
export function tuningResetForPractice(p: TuningProgress, firstChapter = 0): TuningProgress {
  return { completed: [], lastChapter: firstChapter, done: p.done, mathView: p.mathView };
}

export async function resetTuningProgress(): Promise<void> {
  const reportRefused = armSaveFailureReport();
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {
    // The learner's practice reset did not stick: told, not silent.
    reportRefused();
  }
}
