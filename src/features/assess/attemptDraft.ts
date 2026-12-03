/**
 * attemptDraft — the answers a learner has given so far in a quiz or a final
 * exam, kept on the device until that attempt is submitted.
 *
 * ── THE HOLE THIS FILLS ──────────────────────────────────────────────────────
 *
 * Found 2026-09-17 by a bug-hunting pass over the end-to-end journeys.
 *
 * Both screens hold their answers in a `useRef` and their position in a
 * `useState`. The ATTEMPT already survives a relaunch — `startQuizAttempt`
 * stores a client attempt id precisely so a crash rejoins the same attempt and
 * the same served questions — but the ANSWERS did not. So after the app was
 * killed mid-quiz, the learner came back to question 1 of a paper they had
 * half-finished, with everything they had entered gone.
 *
 * It was worse than losing the work, because the CLOCK does not restart: the
 * deadline is computed from the server's `started_at`. If the time limit had
 * passed while the app was closed, the first countdown tick after arriving
 * force-submitted — an empty attempt, scored zero, recorded as a real sitting.
 *
 * ── WHY THIS IS NOT "PAUSING" THE EXAM ──────────────────────────────────────
 *
 * The Final Exam is deliberately unpausable, and its exit dialog says so: leave
 * and your answers are wiped. That rule is about TIME, and time is untouched
 * here — the deadline still runs from `started_at`, a relaunch buys nothing, and
 * an explicit "Leave & wipe" still wipes, because the learner chose it.
 *
 * What this removes is the case nobody chose: a crash, a low-memory kill, a
 * phone call that never came back. Losing an hour's work to that is not a rule,
 * it is an accident, and it has never been part of any design here.
 *
 * ── SHAPE ────────────────────────────────────────────────────────────────────
 *
 * Keyed by ATTEMPT id, not by topic: a draft can only ever be restored into the
 * exact attempt that produced it, so a stale one cannot bleed into a new sitting.
 * Every call is guarded and best-effort — this is a convenience, and a storage
 * failure must never take down a screen someone is being graded on.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const key = (attemptId: string) => `ape:attemptDraft:${attemptId}`;

export type AttemptDraft = {
  /** slot index → the answer, exactly as the submit RPC wants it. */
  answers: Record<string, unknown>;
  /** The question the learner was on. */
  qIdx: number;
};

/**
 * ⛔ A DRAFT THAT COULD NOT BE READ IS NOT "NO DRAFT" (wave 2, 2026-10-02).
 *
 * A throwing read answered `null`, the screen started the attempt from
 * question one with no answers, and the very next answer wrote a one-answer
 * draft OVER the stored one — the earlier answers were gone from the device
 * for good, which is the exact accident this file exists to prevent. Now the
 * read is tried twice; if it still fails the attempt is marked UNREADABLE,
 * and every save for it first reads the stored draft again and MERGES (stored
 * answers kept, this session's answers on top). While the stored draft still
 * cannot be read, a save writes nothing — the stored copy outlives the hiccup.
 * Drafts are keyed by attempt and kept by the account wipe on purpose (see
 * clearLocalAccountData), so they need no generation fence.
 */
const unreadable = new Set<string>();
/**
 * Attempts whose screen STARTED BLIND (the opening read failed) and has not
 * read the draft back since (evening hunt 2, 2026-10-02). Kept apart from
 * `unreadable`: a later save that reads and merges the stored draft clears the
 * SAVE gate, but the screen's in-memory answers still lack the earlier ones —
 * the submit's re-read (isAttemptDraftUnreadable) must still run, or the graded
 * paper goes without them. Cleared only by a load that succeeds, or the clear.
 */
const startedBlind = new Set<string>();
/** One write at a time per attempt, so a merge cannot land after a newer save. */
const chains = new Map<string, Promise<void>>();

function parseDraft(raw: string | null): AttemptDraft | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<AttemptDraft>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.answers !== 'object' || !parsed.answers) {
      return null;
    }
    const qIdx = Number.isInteger(parsed.qIdx) && (parsed.qIdx as number) >= 0 ? (parsed.qIdx as number) : 0;
    return { answers: parsed.answers as Record<string, unknown>, qIdx };
  } catch {
    // A draft we cannot PARSE is treated as absent rather than as a reason to
    // fail: starting from question one is bad, refusing to open the exam is
    // worse. (Damaged, not unreadable: there is nothing usable to keep.)
    return null;
  }
}

/** Read the draft for this attempt, or null if there is none to restore. */
export async function loadAttemptDraft(attemptId: string): Promise<AttemptDraft | null> {
  if (!attemptId) return null;
  for (let i = 0; i < 2; i++) {
    try {
      const raw = await AsyncStorage.getItem(key(attemptId));
      unreadable.delete(attemptId);
      startedBlind.delete(attemptId);
      return parseDraft(raw);
    } catch {
      /* read failed — try once more, then mark the attempt unreadable */
    }
  }
  unreadable.add(attemptId);
  startedBlind.add(attemptId);
  return null;
}

/** True when the last LOAD of this attempt's draft FAILED: the screen is
 *  showing a fresh start, but earlier answers may still be on the device —
 *  even after a save has since merged onto them (see `startedBlind`). */
export function isAttemptDraftUnreadable(attemptId: string): boolean {
  return startedBlind.has(attemptId);
}

/**
 * Store the draft. Fire-and-forget on purpose: this is called on every answer,
 * and an answer must never wait on a disk write to register. Resolves true
 * only when the device accepted the write (callers may ignore it).
 */
export function saveAttemptDraft(attemptId: string, draft: AttemptDraft): Promise<boolean> {
  if (!attemptId) return Promise.resolve(false);
  // Snapshot now: the caller keeps mutating its answers object.
  const snap: AttemptDraft = { answers: { ...draft.answers }, qIdx: draft.qIdx };
  const prev = chains.get(attemptId) ?? Promise.resolve();
  let ok = false;
  const run = prev.then(async () => {
    try {
      let out = snap;
      if (unreadable.has(attemptId)) {
        let stored: AttemptDraft | null;
        try {
          stored = parseDraft(await AsyncStorage.getItem(key(attemptId)));
        } catch {
          return; // still unreadable: write nothing over the stored draft
        }
        unreadable.delete(attemptId);
        if (stored) {
          out = {
            answers: { ...stored.answers, ...snap.answers },
            qIdx: Math.max(stored.qIdx, snap.qIdx),
          };
        }
      }
      await AsyncStorage.setItem(key(attemptId), JSON.stringify(out));
      ok = true;
    } catch {
      /* best-effort */
    }
  });
  const settled = run.then(() => {
    if (chains.get(attemptId) === settled) chains.delete(attemptId);
  });
  chains.set(attemptId, settled);
  return run.then(() => ok);
}

/** Drop the draft. Call after a submit lands, and after an explicit wipe. */
export async function clearAttemptDraft(attemptId: string): Promise<void> {
  if (!attemptId) return;
  // Behind any save still queued for this attempt, so a late save cannot
  // re-create the draft after the submit cleared it.
  await (chains.get(attemptId) ?? Promise.resolve());
  unreadable.delete(attemptId);
  startedBlind.delete(attemptId);
  try {
    await AsyncStorage.removeItem(key(attemptId));
  } catch {
    /* best-effort */
  }
}

/**
 * ── SERVER CLOCK ── (folded in here 2026-12-02: this module is already on the
 * app-start graph, a new one would pass the start-graph cap, test/perfStartTrim)
 *
 * The quiz / Final Exam clock runs on the SERVER's time (owner 2026-12-02).
 *
 * The deadline is `started_at + time_limit_seconds`, both set by the server.
 * The screens used to count it down against the PHONE's clock, so a phone set
 * ahead by more than the limit force-submitted a blank paper on the first tick
 * (stamped on time), and a phone set behind showed extra minutes and sent the
 * paper "late". ExamBriefing promises the clock "runs from the server".
 *
 * The fix: the start answer may carry the server's own time, `server_now`
 * (an ISO timestamp, read when the start RPC answers). The start call notes
 * when it left and when it came back (phone clock). The server's moment must
 * lie inside that round trip; if it does, the phone's clock is right to within
 * the measurement and NOTHING is corrected. Only a phone clock that is
 * provably wrong is corrected, measured against the moment the answer came
 * back. Whether the phone is ahead or behind, that errs toward MORE time by
 * at most one round trip, never less: a slow network can never take time
 * away from a learner.
 * The screens then:
 *   - count down to `started_at + limit - offset` on the phone's clock, and
 *   - stamp a submit at `phone time + offset` (server time).
 *
 * BACKWARD COMPATIBLE: no `server_now` (today's server) or a value that cannot
 * be read gives an offset of 0, which is exactly today's behaviour.
 *
 * The field the server must add to the start_quiz_attempt,
 *   start_custom_list_quiz and start_final_exam answers: `server_now`
 *   (timestamptz, e.g. `now()` / `clock_timestamp()` as ISO 8601).
 */
export const SERVER_NOW_FIELD = 'server_now' as const;

/** The offset in ms, defined so that server time = phone time + offset. */
export function serverClockOffsetMs(serverNow: unknown, sentAtMs: number, receivedAtMs: number): number {
  if (typeof serverNow !== 'string' || serverNow.length === 0) return 0;
  const serverMs = Date.parse(serverNow);
  if (!Number.isFinite(serverMs) || !Number.isFinite(sentAtMs) || !Number.isFinite(receivedAtMs)) return 0;
  // A round trip that went backwards (the phone clock was changed mid-call)
  // cannot be trusted to place the server's moment: fall back to today.
  if (receivedAtMs < sentAtMs) return 0;
  // Inside the round trip: the phone's clock agrees with the server.
  if (serverMs >= sentAtMs && serverMs <= receivedAtMs) return 0;
  // Outside it (phone ahead: server before the send; phone behind: server
  // after the answer): measured to the answer's arrival, which under-corrects
  // a slow phone and over-corrects a fast one by at most the round trip, so
  // the countdown can only ever show a little MORE time than is true.
  return Math.round(serverMs - receivedAtMs);
}

/**
 * Attach the offset to a start payload (a copy; the server's fields are kept).
 * `clock_offset_ms` is 0 when the answer carries no `server_now`.
 */
export function withServerClock<T extends object>(
  payload: T,
  sentAtMs: number,
  receivedAtMs: number,
): T & { clock_offset_ms: number } {
  const serverNow = (payload as Record<string, unknown>)[SERVER_NOW_FIELD];
  return { ...payload, clock_offset_ms: serverClockOffsetMs(serverNow, sentAtMs, receivedAtMs) };
}

/** The deadline on the PHONE's clock: server deadline minus the offset. */
export function deviceDeadlineMs(startedAt: string, limitSeconds: number, offsetMs: number | undefined): number {
  return new Date(startedAt).getTime() + limitSeconds * 1000 - (offsetMs ?? 0);
}

/**
 * A server moment (e.g. a quiz or exam `lockout_until`) on the PHONE's clock,
 * so a countdown or a "locked until" time matches the phone. The submit
 * answers carry no `server_now` (Comp A, 2026-12-02): the screens reuse the
 * offset measured at the start of the same attempt. No offset → unchanged.
 */
export function toDeviceMs(serverMs: number, offsetMs: number | undefined): number {
  return serverMs - (offsetMs ?? 0);
}

/** A phone-clock moment as the server's time (the submit stamp). */
export function toServerMs(deviceMs: number, offsetMs: number | undefined): number {
  return deviceMs + (offsetMs ?? 0);
}
