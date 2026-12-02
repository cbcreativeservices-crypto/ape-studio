/**
 * Scenarios "homework" data layer (owner spec 2026-08-11).
 *
 * Scenario items live in the admin-only quiz_questions table (usage='scenario'),
 * so all access is via SECURITY DEFINER RPCs. A topic's scenarios are grouped by
 * term (glossary_id); each term has up to 3. The homework is 3 ROUNDS — one
 * scenario per term per round — pre-assigned server-side so all of a term's
 * scenarios are covered across the rounds. Progress is durable (survives
 * reinstall, syncs across devices, resumes mid-round).
 *
 * ROBUSTNESS: a term bucket may hold 0/1/2/3+ scenarios. The server assignment
 * shuffles whatever exists and caps at 3, so a term simply appears in fewer
 * rounds when it has fewer scenarios — the client never assumes exactly 3 and
 * never crashes on a short bucket.
 */
import { supabase } from '../../lib/supabase';
import { emitStudyProgress } from './sync';
import { isAuthDenial, isOfflineError } from './sessionRetry';
import { isCustomListId } from '../commercial/studyGate';

/**
 * A call that never reached the server AS THIS LEARNER (hunt 12, 2026-10-04).
 * `record_scenario_answer` holds no EXECUTE grant for `anon`, so a call that
 * went out without a token — the session not hydrated yet, or a token refresh
 * that could not reach the auth server (offline, a slow network past the
 * client's bound, an auth 5xx) — is refused 42501. That is not the server
 * refusing THIS answer: counted as a try, six answers in such a window gave
 * up the oldest queued answer as "permanently failing" and discarded it.
 * Like offline, it costs no try; the next drain with a session sends it.
 */
const notSentAsLearner = (e: unknown): boolean => isOfflineError(e) || isAuthDenial(e);
import {
  drainScenarioQueue,
  pendingScenarioCount,
  queueScenarioCall,
  scenarioQueueGeneration,
  type RoundAnswer,
  type ScenarioPending,
} from './scenarioQueue';

export const SCENARIO_ROUNDS = 3;

const Q_TYPES = new Set(['mc', 'multi_select', 'sequencing']);

export type ScenarioQ = {
  id: string;
  prompt: string;
  media: { kind: 'audio'; url: string } | { kind: 'image'; url: string } | null;
  type: 'mc' | 'multi_select' | 'sequencing';
  options: string[];
  correct: string[];
  explanation: string;
  term: string | null;
  category: string | null;
};

export type ScenarioAnswer = { round: number; correct: boolean };

export type ScenarioHomework = {
  currentRound: number; // 1..3
  roundsCompleted: number; // 0..3
  cycle: number;
  /** rounds[r-1] = the ordered question list for round r (terms without a
   *  scenario in that slot are simply absent). */
  rounds: ScenarioQ[][];
  answers: Record<string, ScenarioAnswer>;
};

type RawQ = {
  prompt?: string;
  options?: unknown;
  question_type?: string;
  correct_answer?: string | null;
  correct_answers?: unknown;
  explanation?: string | null;
  media_url?: string | null;
  media_type?: string | null;
  term?: string | null;
  category?: string | null;
};

/**
 * Present the options in an order derived from the QUESTION ID, not the order
 * they were authored in.
 *
 * ⛔ WHY: on Pro Audio Safety the correct answer is the FIRST option in 441 of
 * its 447 scenarios — only "Noise susceptibility" and "Occlusion effect"
 * deviate. The screen rendered `options_json` verbatim, so the whole activity
 * was passable by tapping the top option every time; a device run scored
 * 149/149 doing essentially that. DAW Fundamentals is properly distributed
 * (133/109/112/126), so this is an authoring artefact on one topic — but the
 * client should not be defeatable by it either way, and shuffling fixes every
 * topic at once including ones not yet audited.
 *
 * Seeded by question id, NOT random, for two reasons: a mid-round resume shows
 * the learner the same arrangement they left, and a remount mid-question can
 * never move an option out from under a finger that is already travelling.
 *
 * Safe for every type: `mc` compares `opt === correct[0]`, `multi_select` uses
 * `correct.includes(...)`, and `sequencing` compares `sequence[i] === correct[i]`
 * — all by VALUE, none by index into `options`.
 */
export function seededOrder<T>(items: T[], seed: string): T[] {
  // xmur3-style string hash → 32-bit state for a mulberry32 PRNG.
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let state = h >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function mapQ(id: string, r: RawQ): ScenarioQ | null {
  if (!r || !r.prompt || !Array.isArray(r.options) || r.options.length === 0) return null;
  const type: ScenarioQ['type'] = Q_TYPES.has(r.question_type ?? '') ? (r.question_type as ScenarioQ['type']) : 'mc';
  const correct: string[] =
    Array.isArray(r.correct_answers) && r.correct_answers.length > 0
      ? (r.correct_answers as string[]).map(String)
      : r.correct_answer != null
        ? [String(r.correct_answer)]
        : [];
  if (correct.length === 0) return null;
  const media: ScenarioQ['media'] = r.media_url
    ? { kind: r.media_type === 'audio' ? 'audio' : 'image', url: r.media_url }
    : null;
  return {
    id,
    prompt: r.prompt,
    media,
    type,
    options: seededOrder((r.options as unknown[]).map(String), id),
    correct,
    explanation: r.explanation ?? '',
    term: r.term ?? null,
    category: r.category ?? null,
  };
}

/** Assemble the 3 round question-lists from the server assignment + hydrated
 *  question map. Rounds are ordered by term name (stable, so mid-round resume
 *  lands in the same place next session). */
function assembleRounds(
  assignment: Record<string, string[]>,
  questions: Record<string, RawQ>,
): ScenarioQ[][] {
  const rounds: ScenarioQ[][] = [[], [], []];
  for (const [, qids] of Object.entries(assignment ?? {})) {
    if (!Array.isArray(qids)) continue;
    for (let r = 0; r < SCENARIO_ROUNDS; r++) {
      const qid = qids[r];
      if (!qid) continue; // term has no scenario for this round — fine
      const q = mapQ(qid, questions?.[qid] ?? {});
      if (q) rounds[r].push(q);
    }
  }
  const byTerm = (a: ScenarioQ, b: ScenarioQ) => (a.term ?? '').localeCompare(b.term ?? '') || a.id.localeCompare(b.id);
  return rounds.map((list) => list.sort(byTerm));
}

function parseHomework(data: any): ScenarioHomework | null {
  if (!data || data.error) return null;
  return {
    currentRound: Math.min(SCENARIO_ROUNDS, Math.max(1, Number(data.current_round) || 1)),
    roundsCompleted: Math.min(SCENARIO_ROUNDS, Math.max(0, Number(data.rounds_completed) || 0)),
    cycle: Number(data.cycle) || 1,
    rounds: assembleRounds(data.assignment ?? {}, data.questions ?? {}),
    answers: (data.answers ?? {}) as Record<string, ScenarioAnswer>,
  };
}

/** Load (creating on first entry) the user's scenario homework for a topic.
 *  Returns null on error / no auth so the screen shows an honest empty state. */
export async function fetchScenarioHomework(achievementId: string): Promise<ScenarioHomework | null> {
  // ⛔ Never the My Custom List pseudo-id (not a topic uuid): its scenarios are
  // fetchCustomListScenarios (D12).
  if (isCustomListId(achievementId)) return null;
  try {
    const { data, error } = await supabase.rpc('get_scenario_homework', { p_achievement_id: achievementId });
    if (error) return null;
    return parseHomework(data);
  } catch {
    return null;
  }
}

/** A glossary row id (the list stores them; the RPC takes uuid[]). */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * MY CUSTOM LIST scenarios (owner 2026-10-19; server live, D12 2026-10-27).
 *
 * `get_custom_list_scenarios(p_glossary_ids uuid[])` answers in the
 * get_scenario_homework question shape — up to 3 scenarios per term of the
 * list, drawn fresh on every call — and STORES NOTHING: no homework row, no
 * rounds, no answers (owner: "practice only", "no progress stored"). So the
 * plan always starts at round 1 with no answers, and the screen never calls
 * record_scenario_answer / complete_scenario_round for the list.
 * Members only on the server (`academy_required` → null, the honest
 * "couldn't load" face, like any other failure).
 */
export async function fetchCustomListScenarios(glossaryIds: Iterable<string>): Promise<ScenarioHomework | null> {
  try {
    // uuid[] on the server: one malformed stored id must not fail the whole call.
    const ids = [...new Set(glossaryIds)].filter((x) => UUID_RE.test(x));
    const { data, error } = await supabase.rpc('get_custom_list_scenarios', { p_glossary_ids: ids });
    if (error) return null;
    return parseHomework(data);
  } catch {
    return null;
  }
}

/** The raw RPCs, with no queueing — used by the drain and by the wrappers.
 *  'offline' = the call never reached the server (evening hunt 3,
 *  2026-10-02): the queue must not count it toward giving the call up. */
async function sendAnswer(achievementId: string, questionId: string, round: number, correct: boolean): Promise<boolean | 'offline'> {
  try {
    // supabase-js RESOLVES with { error } rather than throwing, so the catch
    // below never sees an RPC error — check `error` explicitly or a failed
    // persist (mid-round resume relies on it) would pass completely silently.
    const { error } = await supabase.rpc('record_scenario_answer', {
      p_achievement_id: achievementId,
      p_question_id: questionId,
      p_round: round,
      p_correct: correct,
    });
    if (error) {
      console.warn('[scenario] record_scenario_answer failed:', error.message);
      return notSentAsLearner(error) ? 'offline' : false;
    }
    return true;
  } catch (e) {
    console.warn('[scenario] record_scenario_answer threw:', (e as Error).message);
    return notSentAsLearner(e) ? 'offline' : false;
  }
}

async function sendComplete(achievementId: string, round: number): Promise<number | null | 'offline'> {
  try {
    const { data, error } = await supabase.rpc('complete_scenario_round', {
      p_achievement_id: achievementId,
      p_round: round,
    });
    if (error) return notSentAsLearner(error) ? 'offline' : null;
    /**
     * ⛔ 0 IS "NOTHING WAS WRITTEN", NOT SUCCESS (bug pass 2026-09-30).
     *
     * `complete_scenario_round` returns 0 — with no error — when it did nothing:
     * no auth uid, no `users` row yet (the cold start before
     * register_commercial_user), or no homework row. Its own comment says "the
     * client retries". This read `Number(data) || round`, which turned that 0
     * into the round number: the round was reported saved, never queued, never
     * retried, and the scenarios meter (so the quiz) stayed where it was.
     */
    const n = Number(data);
    if (!Number.isFinite(n) || n <= 0) return null;
    emitStudyProgress(); // refresh any live Dashboard LED
    return n;
  } catch (e) {
    return notSentAsLearner(e) ? 'offline' : null;
  }
}

/**
 * Complete a round; when the server answers 0, re-send the round's answers and
 * ask once more (must-do R5, 2026-10-27).
 *
 * Since R5 the server no longer takes the phone's word for a round: it advances
 * only when its own `answers` holds every question it assigned to that round,
 * and returns 0 otherwise. An answer that never landed (an old build's lost
 * write, a dropped request) would leave that 0 forever — the queued complete
 * retried six times and gave up, and the quiz stayed locked. The screen still
 * holds the round's answers, so it sends them again; `record_scenario_answer`
 * overwrites by question id, so a re-send of one that did land is harmless.
 */
async function sendCompleteResending(
  achievementId: string,
  round: number,
  answers: readonly RoundAnswer[] | undefined,
): Promise<number | null | 'offline'> {
  const n = await sendComplete(achievementId, round);
  if (n !== null || !answers || answers.length === 0) return n;
  for (const a of answers) {
    if ((await sendAnswer(achievementId, a.questionId, round, a.correct)) === 'offline') return 'offline';
  }
  return sendComplete(achievementId, round);
}

/** Send one queued scenario call. Shape-dispatched by the drain. */
async function sendPending(item: ScenarioPending): Promise<boolean | 'offline'> {
  if (item.kind === 'answer') return sendAnswer(item.achievementId, item.questionId, item.round, item.correct);
  const n = await sendCompleteResending(item.achievementId, item.round, item.answers);
  if (n === 'offline') return 'offline';
  return n !== null;
}

/**
 * Push everything scenarios could not send earlier.
 *
 * ⛔ CALL THIS BEFORE A NEW CALL, not only on a timer: the queue must stay in
 * order, and a fresh answer sent ahead of an older queued one would land out
 * of sequence.
 */
export function flushScenarioQueue(): Promise<number> {
  return drainScenarioQueue(sendPending);
}

/** Unsent scenario calls still on this device. */
export { pendingScenarioCount };

/**
 * Persist one answered scenario (drives mid-round resume).
 *
 * ⛔ QUEUES ON FAILURE. This used to warn and return, and scenarios was the
 * ONLY study method that could lose a learner's work outright — see the note
 * at the top of scenarioQueue.ts.
 */
export async function recordScenarioAnswer(
  achievementId: string,
  questionId: string,
  round: number,
  correct: boolean,
): Promise<boolean> {
  // My Custom List stores no scenario progress (D12): nothing to send or keep.
  if (isCustomListId(achievementId)) return true;
  // THE ACCOUNT THIS ANSWER BELONGS TO (pattern hunt wave 3, 2026-10-02): the
  // two awaits below are network calls, and a sign-out that lands while they
  // are out used to queue the departing learner's answer under the NEXT
  // account — the queue is durable and the drain sends it as that account.
  // Capture the queue's generation first; a moved generation drops it.
  const gen = scenarioQueueGeneration();
  // Anything already waiting goes first, so order is preserved.
  const stillPending = await flushScenarioQueue();
  if (gen !== scenarioQueueGeneration()) return false;
  if (stillPending === 0 && (await sendAnswer(achievementId, questionId, round, correct)) === true) return true;
  if (gen !== scenarioQueueGeneration()) return false;
  // True only when the device accepted the queue write — a `false` here means
  // the answer is held in memory until the queue can be read, and is lost
  // if the app closes first (the screen says so).
  return queueScenarioCall({ kind: 'answer', achievementId, questionId, round, correct, at: Date.now() });
}

/**
 * Mark a round complete → advances the round + moves the Dashboard LED to
 * rounds/3.
 *
 * ⛔ QUEUES ON FAILURE, like the answers it completes — and SAYS SO. This
 * returned a bare `number`, `round` unchanged, on both the success and the
 * failure path, so the caller could not tell them apart and the round report
 * congratulated the learner either way. Observed on a device 2026-09-20:
 * "Outstanding work. You answered 149 of 149 correctly." for a round the
 * server had no record of, on the one method whose queue file exists
 * specifically to stop that happening.
 *
 * `saved` is the honest bit. Callers must render differently when it is false.
 */
export async function completeScenarioRound(
  achievementId: string,
  round: number,
  answers?: readonly RoundAnswer[],
): Promise<{ roundsCompleted: number; saved: boolean; queued?: boolean }> {
  // My Custom List stores no rounds (D12): there is nothing to save.
  if (isCustomListId(achievementId)) return { roundsCompleted: round, saved: true };
  // Same generation fence as recordScenarioAnswer (wave 3, 2026-10-02).
  const gen = scenarioQueueGeneration();
  const stillPending = await flushScenarioQueue();
  if (gen !== scenarioQueueGeneration()) return { roundsCompleted: round, saved: false, queued: false };
  if (stillPending === 0) {
    const n = await sendCompleteResending(achievementId, round, answers);
    if (typeof n === 'number') return { roundsCompleted: n, saved: true };
    if (gen !== scenarioQueueGeneration()) return { roundsCompleted: round, saved: false, queued: false };
  }
  // `queued` (wave 3): did the device KEEP the round for the retry? False
  // means it is held in memory only until the queue can be read — the
  // report must not say "saved on this device".
  const queued = await queueScenarioCall({
    kind: 'complete',
    achievementId,
    round,
    at: Date.now(),
    ...(answers && answers.length > 0 ? { answers: [...answers] } : {}),
  });
  return { roundsCompleted: round, saved: false, queued };
}

/** Re-shuffle a fresh 3-round cycle after all 3 are done. Returns the new plan. */
/**
 * ⛔ UNWIRED ON PURPOSE (owner 2026-09-22) — DO NOT CALL AS-IS.
 *
 * This maps to `start_scenario_cycle`, which re-shuffles the assignment AND
 * does this:
 *
 *     update student_method_progress set completion_pct = 0
 *      where ... and method_key = 'scenarios';
 *
 * Scenarios is the last stage of the Dashboard power sequence, so zeroing it
 * powers the TOPIC QUIZ back off. Its only caller was a primary-styled
 * "Start a fresh set" button on the scenarios completion screen, which meant a
 * learner who had finished everything and unlocked the quiz could silently lose
 * that unlock by accepting an offer of more practice. It was the one place in
 * the app where progress could go backwards, so the button was removed.
 *
 * Kept, rather than deleted, because it is an honest wrapper over a live RPC
 * and the knowledge is worth more than the line count. If practice-again
 * returns, change the RPC FIRST so it re-shuffles without touching
 * completion_pct — a new button over this behaviour re-creates the bug.
 */
export async function startScenarioCycle(achievementId: string): Promise<ScenarioHomework | null> {
  try {
    const { data, error } = await supabase.rpc('start_scenario_cycle', { p_achievement_id: achievementId });
    if (error) return null;
    emitStudyProgress();
    return parseHomework(data);
  } catch {
    return null;
  }
}

// ─────────────────────────────────────────── end-of-round analysis ──────────
export type CategoryStat = { category: string; correct: number; total: number; pct: number };
export type RoundReport = {
  round: number;
  score: number;
  total: number;
  strengths: CategoryStat[]; // high accuracy — encourage
  toReview: CategoryStat[]; // lower accuracy — the concepts to revisit
  missed: { term: string | null; prompt: string; answer: string; explanation: string }[];
};

/** Build the encouraging, concept-clustered report for a just-finished round.
 *  Groups the round's answers by term category; strengths vs. revisit are split
 *  by accuracy so the copy can point at the concepts blocking the bigger view. */
export function buildRoundReport(
  round: number,
  questions: ScenarioQ[],
  answers: Record<string, ScenarioAnswer>,
): RoundReport {
  const byCat = new Map<string, { correct: number; total: number }>();
  const missed: RoundReport['missed'] = [];
  let score = 0;
  for (const q of questions) {
    const a = answers[q.id];
    const correct = !!a?.correct;
    if (correct) score++;
    const cat = q.category ?? 'General';
    const c = byCat.get(cat) ?? { correct: 0, total: 0 };
    c.total++;
    if (correct) c.correct++;
    byCat.set(cat, c);
    if (!correct) {
      // EVERY correct option (toddler 2026-12-01): a multi_select has several
      // and a sequencing item's answer is the whole order, so `correct[0]`
      // printed one option as if it were the whole answer. In served order.
      missed.push({ term: q.term, prompt: q.prompt, answer: q.correct.join(', '), explanation: q.explanation });
    }
  }
  const stats: CategoryStat[] = [...byCat.entries()]
    .map(([category, v]) => ({ category, correct: v.correct, total: v.total, pct: Math.round((v.correct / Math.max(1, v.total)) * 100) }))
    .sort((a, b) => b.pct - a.pct);
  const strengths = stats.filter((s) => s.pct >= 80);
  const toReview = stats.filter((s) => s.pct < 80).sort((a, b) => a.pct - b.pct);
  return { round, score, total: questions.length, strengths, toReview, missed };
}
