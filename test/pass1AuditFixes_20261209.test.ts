/**
 * Pass-1 code audit fixes (2026-12-09) — four verified findings.
 *
 *   1. HIGH   — the forced sign-out (SingleDeviceGuard) sent only study time
 *               before the wipe; the topic-quiz queue, the scenario queue and
 *               the unsent lab credit were dropped. It now sends the same four
 *               queues as Settings › Log out and the Dashboard sign-out, bounded.
 *   2. MEDIUM — resetAllLocalStores: a throwing SQLite clear skipped every
 *               reset after it (hearing-safety ack, generator cap). Guarded.
 *   3. LOW    — the scenario queue at its 500 cap dropped a call and reported
 *               it kept. It now reports not kept.
 *   4. LOW    — a quiz graded during a sign-out flush was never reported; a
 *               Dashboard load that joined that pass got []. Results are kept
 *               for the reporting screen (`{ report: true }`), wiped with the
 *               account.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const g = globalThis as Record<string, unknown>;
const AS = new Map<string, string>();
g.__P1A_AS__ = AS;

const FAKE_AS =
  'data:text/javascript,' +
  encodeURIComponent(
    `const s = globalThis.__P1A_AS__;
     export default {
       async getItem(k) { return s.has(k) ? s.get(k) : null; },
       async setItem(k, v) { s.set(k, v); },
       async removeItem(k) { s.delete(k); },
       async getAllKeys() { return [...s.keys()]; },
       async multiGet(keys) { return keys.map((k) => [k, s.has(k) ? s.get(k) : null]); },
       async multiRemove(keys) { for (const k of keys) s.delete(k); },
     };`,
  );
const CRYPTO =
  'data:text/javascript,' +
  encodeURIComponent(`let n = 0; export function randomUUID() { n += 1; return 'minted-' + n; }`);
const SUPABASE =
  'data:text/javascript,' +
  encodeURIComponent(`export const supabase = {
    auth: { async getSession() { return { data: { session: { user: { id: 'u' }, access_token: 't' } }, error: null }; } },
    async rpc(name, args) { return globalThis.__P1A_RPC__(name, args); },
  };`);
const TELEMETRY = 'data:text/javascript,' + encodeURIComponent(`export function trackEvent() {}`);
const REACT =
  'data:text/javascript,' +
  encodeURIComponent(`export function useSyncExternalStore(sub, get) { sub(() => {}); return get(); }
    export default {};`);

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'react') return { url: REACT, shortCircuit: true };
    if (specifier === './sync') return { url: new URL('./_stub-sync.mjs', import.meta.url).href, shortCircuit: true };
    if (specifier === '@react-native-async-storage/async-storage') return { url: FAKE_AS, shortCircuit: true };
    if (specifier === 'expo-crypto') return { url: CRYPTO, shortCircuit: true };
    if (specifier.endsWith('lib/supabase')) return { url: SUPABASE, shortCircuit: true };
    if (specifier.endsWith('telemetry/telemetry')) return { url: TELEMETRY, shortCircuit: true };
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const quiz = await import('../src/features/quiz/api.ts');
const scenarioQueue = await import('../src/features/study/scenarioQueue.ts');
const registry = await import('../src/features/storage/localStoreRegistry.ts');

const read = (rel: string) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

/* ── 1. Forced sign-out sends all four queues, bounded, before the wipe ───── */

test('1. SingleDeviceGuard sends the four queues inside a bounded softDeadline before signing out', () => {
  const s = read('src/features/account/SingleDeviceGuard.tsx');
  const flush = s.search(
    /await softDeadline\(\s*async \(\) => \{\s*await Promise\.allSettled\(\[replayQueue\(\), replayQuizSubmissions\(\), flushScenarioQueue\(\), retryUnsentLabCredit\(\)\]\);\s*\},\s*undefined,\s*'forced sign-out flush',\s*5000,\s*\);/,
  );
  assert.ok(flush > 0, 'the four-queue flush is there, bounded at 5 s');
  const signOut = s.indexOf('await signOutThisDevice();');
  const wipe = s.indexOf('await clearLocalAccountData();');
  assert.ok(flush < signOut && signOut < wipe, 'flush → sign out → wipe');
  assert.doesNotMatch(s, /softDeadline\(\(\) => replayQueue\(\)/, 'the study-only flush is gone');
});

/* ── 2. Every reset step runs even when a SQLite clear throws ─────────────── */

test('2. resetAllLocalStores guards both synchronous SQLite clears; the safety resets sit after them', () => {
  const s = read('src/features/account/clearLocalAccountData.ts');
  const body = s.slice(s.indexOf('export function resetAllLocalStores'));
  assert.match(body, /try \{\s*clearQueuedBatches\(\);\s*\} catch \{/);
  assert.match(body, /try \{\s*clearQueuedSubmissions\(\);\s*\} catch \{/);
  // No bare (unguarded) call left.
  assert.doesNotMatch(body, /\n  clearQueuedBatches\(\);/);
  assert.doesNotMatch(body, /\n  clearQueuedSubmissions\(\);/);
  const clears = body.indexOf('clearQueuedSubmissions();');
  for (const reset of ['resetSoundSafetyAck();', 'resetGenCapSession();', 'resetAppUserIdMemo();']) {
    assert.ok(body.indexOf(reset) > clears, `${reset} still runs after the guarded clears`);
  }
});

/* ── 3. The scenario queue says "not kept" at its cap ─────────────────────── */

test('3. the 501st scenario call is reported NOT kept, and the queue holds 500', async () => {
  AS.clear();
  scenarioQueue.resetLocal();
  const call = (i: number) =>
    ({ kind: 'answer', achievementId: 'a1', questionId: `q${i}`, round: 1, correct: true, at: i }) as const;
  for (let i = 0; i < 500; i++) assert.equal(await scenarioQueue.queueScenarioCall(call(i)), true);
  assert.equal(await scenarioQueue.queueScenarioCall(call(500)), false, 'a dropped call is never reported kept');
  assert.equal(await scenarioQueue.pendingScenarioCount(), 500);
  // The oldest are what is kept (sheds the newest).
  const stored = JSON.parse(AS.get([...AS.keys()].find((k) => k.includes('cenario'))!) as string);
  assert.equal(stored[0].questionId, 'q0');
  assert.equal(stored.length, 500);
  scenarioQueue.resetLocal();
});

/* ── 4. A quiz graded during a sign-out flush is reported to the Dashboard ── */

type Resolver = (v: { data: unknown; error: null }) => void;
let pending: Resolver[] = [];
function rpcGrades(defer: boolean) {
  pending = [];
  g.__P1A_RPC__ = (name: string, args: Record<string, unknown>) => {
    const v = {
      data: { attempt_id: args.p_attempt_id, kind: 'topic', score: 27, outcome: 'full_pass', wrong_answers: {} },
      error: null,
    };
    if (!defer) return v;
    return new Promise((resolve) => pending.push(resolve as Resolver)).then(() => v);
  };
}
function queueOne(id: string) {
  assert.equal(
    quiz.enqueueSubmission({
      attemptId: id,
      achievementId: 'topic-uuid',
      answers: { '1': 'A' },
      submittedAt: new Date().toISOString(),
      submittedOffline: true,
      focusLossCount: 0,
      focusLossDuration: 0,
    }),
    true,
  );
}
const tick = () => new Promise((r) => setTimeout(r, 0));

test('4a. results of a flush pass (default call) are taken by the next reporting call, once', async () => {
  AS.clear();
  rpcGrades(false);
  queueOne('att-flush');
  const flushed = await quiz.replayQuizSubmissions();
  assert.equal(flushed.length, 1, 'the default starter still gets its results');
  const shown = await quiz.replayQuizSubmissions({ report: true });
  assert.deepEqual(shown.map((r) => r.result.score), [27], 'the Dashboard is told the score');
  assert.deepEqual(await quiz.replayQuizSubmissions({ report: true }), [], 'never reported twice');
});

test('4b. a reporting call that JOINS a flush pass in flight gets its results', async () => {
  AS.clear();
  rpcGrades(true);
  queueOne('att-join');
  const flush = quiz.replayQuizSubmissions();
  await tick();
  const dash = quiz.replayQuizSubmissions({ report: true });
  const dash2 = quiz.replayQuizSubmissions({ report: true });
  while (pending.length === 0) await tick();
  pending.forEach((r) => r({ data: null, error: null }));
  assert.equal((await flush).length, 1);
  assert.equal((await dash).length, 1, 'the joiner that reports gets the result');
  assert.deepEqual(await dash2, [], 'a second reporting joiner does not repeat it');
});

test('4c. the account wipe drops unreported results, and a pass running across the wipe keeps nothing', async () => {
  AS.clear();
  rpcGrades(false);
  queueOne('att-wiped');
  await quiz.replayQuizSubmissions();
  registry.resetRegisteredLocalStores();
  assert.deepEqual(await quiz.replayQuizSubmissions({ report: true }), [], 'the next person never sees it');

  AS.clear();
  rpcGrades(true);
  queueOne('att-across');
  const flush = quiz.replayQuizSubmissions();
  while (pending.length === 0) await tick();
  registry.resetRegisteredLocalStores();
  pending.forEach((r) => r({ data: null, error: null }));
  await flush;
  assert.deepEqual(await quiz.replayQuizSubmissions({ report: true }), []);
});

test('4d. the Dashboard load asks with { report: true }; the sign-out flushes keep the default call', () => {
  const dash = read('src/screens/dashboard/DashboardScreen.tsx');
  assert.match(dash, /const replayed = replayOk \? await replayQuizSubmissions\(\{ report: true \}\)\.catch\(\(\) => \[\]\) : \[\];/);
  assert.match(dash, /Promise\.allSettled\(\[replayQueue\(\), replayQuizSubmissions\(\), flushScenarioQueue\(\), retryUnsentLabCredit\(\)\]\)/);
  const settings = read('src/screens/settings/SettingsScreen.tsx');
  assert.match(settings, /Promise\.allSettled\(\[replayQueue\(\), replayQuizSubmissions\(\), flushScenarioQueue\(\), retryUnsentLabCredit\(\)\]\)/);
  const api = read('src/features/quiz/api.ts');
  assert.match(api, /registerLocalStoreReset\(\(\) => \{\s*unreportedQuizResults = \[\];\s*\}\);/);
});
