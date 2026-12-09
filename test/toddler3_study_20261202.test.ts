/**
 * Rulings fix round, area study (owner rulings 2026-12-02). One block per ruling.
 * Notes: side-session-notes RULINGS_FIX_study.md.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

/* ── R1 (Top 5 #1). No circle MENU over a live topic quiz ───────────────── */
const quiz = read('src/screens/quiz/QuizScreen.tsx');

test('R1 QuizScreen hides the circle MENU while the paper is on screen (shared file untouched)', () => {
  assert.match(quiz, /import \{ useHideCircleMenu \} from '\.\.\/\.\.\/components\/nav\/CircleMenu';/);
  // Checker A (2026-12-02): held from the start call too (loading + submitting),
  // released only on the start-error / no-questions states, blur or unmount.
  assert.match(
    quiz,
    /const quizFocused = useIsFocused\(\);\n\s*const sitting = !startError && !\(payload && payload\.questions\.length === 0\);\n\s*useHideCircleMenu\('topicQuiz', sitting && quizFocused\);/,
  );
  assert.doesNotMatch(quiz, /useHideCircleMenu\('topicQuiz', !!payload/);
  // The hook is the existing one, not a copy.
  assert.match(read('src/components/nav/CircleMenu.tsx'), /export function useHideCircleMenu\(key: string, active: boolean\): void/);
});

/* ── R2. The quiz / exam clock runs on the server's time ─────────────────── */
const draftSrc = read('src/features/assess/attemptDraft.ts');
const clockJs = ts.transpileModule(draftSrc.slice(draftSrc.indexOf('export const SERVER_NOW_FIELD')), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const clockMod: Record<string, any> = {};
new Function('exports', clockJs)(clockMod);
const { serverClockOffsetMs, withServerClock, deviceDeadlineMs, toServerMs, SERVER_NOW_FIELD } = clockMod;

test('R2 the field asked of the server is server_now', () => {
  assert.equal(SERVER_NOW_FIELD, 'server_now');
});

test('R2 no server_now (or an unreadable one) is exactly today: offset 0', () => {
  assert.equal(serverClockOffsetMs(undefined, 1000, 2000), 0);
  assert.equal(serverClockOffsetMs('', 1000, 2000), 0);
  assert.equal(serverClockOffsetMs('not a date', 1000, 2000), 0);
  assert.equal(serverClockOffsetMs(42, 1000, 2000), 0);
  // a round trip that ran backwards (the phone clock moved mid-call)
  assert.equal(serverClockOffsetMs(new Date(5000).toISOString(), 2000, 1000), 0);
  const p = withServerClock({ attempt_id: 'a', started_at: new Date(0).toISOString() }, 1000, 2000);
  assert.equal(p.clock_offset_ms, 0);
  assert.equal(p.attempt_id, 'a');
});

test('R2 a phone clock that agrees with the server (inside the round trip) is not corrected', () => {
  assert.equal(serverClockOffsetMs(new Date(1500).toISOString(), 1000, 2000), 0);
  assert.equal(serverClockOffsetMs(new Date(1000).toISOString(), 1000, 2000), 0);
});

test('R2 a wrong phone clock is corrected, never against the learner', () => {
  const D = 10_000_000; // server deadline (server time)
  for (const skew of [-3_600_000, -120_000, 120_000, 3_600_000]) {
    // phone = server + skew. The call left at server time t0 and came back 400 ms later.
    const t0 = 9_000_000;
    const sent = t0 + skew;
    const recv = t0 + 400 + skew;
    const serverNow = t0 + 250; // the server answered during the trip
    const off = serverClockOffsetMs(new Date(serverNow).toISOString(), sent, recv);
    const devDeadline = deviceDeadlineMs(new Date(D - 600_000).toISOString(), 600, off);
    const phoneNow = recv; // right after the answer
    const shownLeft = devDeadline - phoneNow;
    const trueLeft = D - (t0 + 400);
    assert.ok(shownLeft >= trueLeft, `skew ${skew}: shows ${shownLeft} < true ${trueLeft}`);
    assert.ok(shownLeft - trueLeft <= 400, `skew ${skew}: more than one round trip generous`);
    // The submit stamp is server time: the deadline stamps as the server's deadline or later-safe.
    assert.equal(toServerMs(devDeadline, off), D);
  }
});

test('R2 both start RPCs time the round trip and both papers count down / stamp through it', () => {
  for (const f of ['src/features/quiz/api.ts', 'src/features/finalExam/api.ts']) {
    const s = read(f);
    assert.match(s, /let sentAt = Date\.now\(\);\n\s*let \{ data, error \} = await call\(\);\n\s*let receivedAt = Date\.now\(\);/, f);
    assert.match(s, /sentAt = Date\.now\(\);\n\s*\(\{ data, error \} = await call\(\)\);\n\s*receivedAt = Date\.now\(\);/, `${f}: the retry is re-timed`);
    assert.match(s, /return withServerClock\(data as (AttemptPayload|ExamPayload), sentAt, receivedAt\);/, f);
    assert.match(s, /server_now\?: string;/, f);
  }
  assert.match(quiz, /deviceDeadlineMs\(payload\.started_at, payload\.time_limit_seconds, payload\.clock_offset_ms\)/);
  // 2026-12-08 (code audit): the quiz keeps its finish time for the retry loop, like the exam.
  assert.match(quiz, /const finishMs = submittedAtMs \?\? Date\.now\(\);\n\s*const submittedAt = new Date\(toServerMs\(finishMs, payload\.clock_offset_ms\)\)\.toISOString\(\);/);
  assert.match(quiz, /setRetryFinishMs\(finishMs\);/);
  const exam = read('src/screens/exam/FinalExamScreen.tsx');
  assert.match(exam, /deviceDeadlineMs\(payload\.started_at, payload\.time_limit_seconds \?\? 600, payload\.clock_offset_ms\)/);
  assert.match(exam, /const finishMs = submittedAtMs \?\? Date\.now\(\);\n\s*const submittedAt = new Date\(toServerMs\(finishMs, payload\.clock_offset_ms\)\)\.toISOString\(\);/);
  // the retry loop re-sends the PHONE-clock moment (re-parsing the server stamp would apply the offset twice)
  assert.match(exam, /setRetryFinishMs\(finishMs\);/);
  assert.doesNotMatch(exam, /Date\.parse\(submittedAt\)/);
});

/* ── R3. Flashcards RESET DECK also clears ✓ Known for that deck ──────────── */
const flash = read('src/screens/study/FlashcardsScreen.tsx');

test('R3 RESET DECK removes this deck’s ✓ Known marks and says so', () => {
  const r = flash.slice(flash.indexOf('const resetDeck = useCallback('), flash.indexOf('// ---- Full-screen guide'));
  assert.match(r, /const deckKnownIds = \(items \?\? \[\]\)\.map\(\(it\) => it\.id\)\.filter\(\(id\) => hidden\.has\(id\) \|\| knownList\.has\(id\)\);/);
  assert.match(r, /if \(deckKnownIds\.length > 0\) removeManyFromTermList\('known', deckKnownIds\);/);
  assert.match(r, /\(their ✓ Known marks come off too\)/);
  assert.match(r, /\}, \[hidden, knownList, bookmarked, items, persistHidden, resetToStart\]\);/);
});

/* ── R5. Remove-credential confirm says what really goes and what stays ──── */
const plan = await import('../src/features/enrollment/enrollmentPlan.ts');

test('R5 the plan keeps always-kept, shared and unfinished required topics, and the words match', () => {
  const coreq = [900, 901];
  const bundles = [
    { key: 'cert:A', kind: 'cert', topics: [1, 2, 3, 3060, 900] },
    { key: 'subject:S', kind: 'subject', topics: [2] },
  ];
  const enrolled = new Set([1, 2, 3, 3060, 900, 901]);
  const p = plan.planWholeRemoval({
    key: 'cert:A',
    topics: [1, 2, 3, 3060, 900],
    bundles,
    enrolled,
    isAlwaysKept: (gs: number) => gs === 3060,
    coreLockedNow: (gs: number) => gs === 900 || gs === 901,
    coreqGs: coreq,
  });
  // No cert/program left: the required topics it added go too.
  assert.deepEqual(p.removeOwn, [1, 3, 900]);
  assert.deepEqual(p.removeCoreq, [900, 901]);
  assert.equal(p.goingCount, 3);
  assert.equal(p.coreqGoingCount, 1); // 901 (900 is the bundle's own)
  assert.equal(p.keptAlways, 1);
  assert.equal(p.keptShared, 1);
  assert.equal(p.keptRequired, 0);
  assert.equal(
    plan.wholeRemovalBody('certificate', p),
    'This removes the certificate and 3 of its topics from your enrollment list. The required topic added with it goes too, because nothing left in your list needs it. 2 topics stay in your list: topics that are always part of your list and topics a certificate, program or subject still in your list uses.',
  );
  // Another certificate remains: an unfinished required topic stays.
  const q = plan.planWholeRemoval({
    key: 'cert:A',
    topics: [1, 900],
    bundles: [{ key: 'cert:A', kind: 'cert', topics: [1, 900] }, { key: 'cert:B', kind: 'cert', topics: [7] }],
    enrolled: new Set([1, 900, 7]),
    isAlwaysKept: () => false,
    coreLockedNow: (gs: number) => gs === 900,
    coreqGs: coreq,
  });
  assert.deepEqual(q.removeOwn, [1]);
  assert.deepEqual(q.removeCoreq, []);
  assert.equal(plan.wholeRemovalBody('certificate', q), 'This removes the certificate and 1 of its topics from your enrollment list. 1 topic stays in your list: a required topic you haven’t completed.');
});

test('R5 the screen runs the same plan for the remove and the confirm', () => {
  const enr = read('src/screens/enrollment/EnrollmentScreen.tsx');
  const whole = enr.slice(enr.indexOf('const removeWhole = '), enr.indexOf('const removeBundleEntry'));
  assert.match(whole, /const plan = planRemoval\(kind, name, topics\);/);
  assert.match(whole, /plan\.removeOwn\.forEach\(\(gs\) => removeTopic\(gs\)\);\n\s*plan\.removeCoreq\.forEach\(\(gs\) => removeTopic\(gs\)\);/);
  assert.match(enr, /const body = wholeRemovalBody\(word, planRemoval\(b\.kind, b\.name, b\.topics\)\);/);
  assert.doesNotMatch(enr, /and all \$\{b\.topics\.length\} of its topics/);
});

/* ── R6. Every paced method has RESET (and the full-screen strip's long-press) ─ */
test('R6 Matching, Scenarios, Flashcards and Fill in the Blank all pass onReset', () => {
  const m = read('src/screens/study/MatchingScreen.tsx');
  const sc = read('src/screens/study/ScenariosScreen.tsx');
  const fib = read('src/screens/study/FillInBlankScreen.tsx');
  assert.match(m, /const handlePaceReset = useCallback\(\(\) => \{\n\s*answeredBaseRef\.current = answeredRef\.current;[\s\S]*?resetBrainOutput\('matching'\);\n\s*\}, \[\]\);/);
  assert.match(sc, /const handlePaceReset = useCallback\(\(\) => \{[\s\S]*?resetBrainOutput\('scenarios'\);\n\s*\}, \[\]\);/);
  for (const [name, s, bars] of [['Matching', m, 2], ['Scenarios', sc, 1], ['Flashcards', flash, 2], ['Fill in the Blank', fib, 2]] as const) {
    const n = (s.match(/<PaceTimerBar\b/g) ?? []).length;
    const withReset = s
      .split('<PaceTimerBar')
      .slice(1)
      .filter((b) => b.slice(0, b.indexOf('/>')).includes('onReset={handlePaceReset}')).length;
    assert.equal(n, bars, `${name}: bar count`);
    assert.equal(withReset, n, `${name}: every pace bar (in-screen and full-screen) has RESET`);
  }
});

/* ── R7. Final Exam starts again after "See membership plans" ────────────── */
test('R7 coming back from the plans re-runs the start (and offers Try again on that refusal)', () => {
  const exam = read('src/screens/exam/FinalExamScreen.tsx');
  assert.match(exam, /navigation\.addListener\('focus', \(\) => \{\n\s*if \(!plansVisitedRef\.current\) return;\n\s*plansVisitedRef\.current = false;\n\s*setStartError\(null\);\n\s*setStartErrorCode\(null\);\n\s*setStartNonce\(\(n\) => n \+ 1\);/);
  assert.match(exam, /plansVisitedRef\.current = true;\n\s*setPlansVisited\(true\);\n\s*\(navigation as any\)\.navigate\('Paywall'\);/);
  assert.match(exam, /\(startErrorCode === 'academy_required' && plansVisited\)/);
});

/* ── R8 + R10. Explore topic popup wording, true and cleared on close ────── */
const tdm = read('src/screens/curriculum/TopicDetailModal.tsx');

test('R8 a failed add says it will save with the next change, and the line clears on close', () => {
  assert.match(tdm, /'In your list for now, but this device could not save it yet\. It will save with your next change\.'/);
  assert.doesNotMatch(tdm, /Close this and add it again/);
  assert.match(tdm, /useEffect\(\(\) => \{\n\s*if \(topic != null\) return;\n\s*writeTap\.current\+\+;\n\s*setWriteState\(/);
  // TRUE: a store write is always the whole current value (so the kept topic saves next time).
  const ls = read('src/features/storage/localStore.ts');
  assert.match(ls, /function scheduleWrite\(report: boolean\): Promise<boolean> \{\n\s*const gen = generation;\n\s*const v = value;/);
});

test('R10 "In your list —", not "Saved to your list —"', () => {
  assert.match(tdm, /'In your list — studying this topic needs Academy membership\.'/);
  assert.doesNotMatch(tdm, /Saved to your list/);
});

/* ── R9. SafeSearch on every research link ───────────────────────────────── */
const urls = await import('../src/features/research/researchUrls.ts');

test('R9 Google, Scholar and Images all carry safe=active', () => {
  assert.match(urls.googleUrlFor('Gain'), /[?&]safe=active&/);
  assert.match(urls.googleScholarUrlFor('Gain'), /[?&]safe=active&/);
  assert.match(urls.googleImagesUrlFor('Gain'), /[?&]safe=active&/);
});

/* ── R11 + R12 + cross-area. Study area explore ──────────────────────────── */
const sae = read('src/screens/courses/StudyAreaExplore.tsx');

test('R11 the explore sheet shows a loading sign until the catalog arrives', () => {
  assert.match(sae, /const loading = !!area && catalog == null;/);
  assert.match(sae, /const visible = !!area && !fallingBack && \(loading \|\| list\.length > 0\);/);
  assert.match(sae, /<Text style=\{styles\.loadingText\}>Loading this study area…<\/Text>/);
  // the fallback runs only once the sheet has closed
  assert.match(sae, /setFallingBack\(true\);\n\s*afterClose\(\(\) => onFallback\(\)\);/);
});

test('R12 ENROLLED ✓ only from the save result, and a confirm before unenrolling', () => {
  assert.match(sae, /\(c: CredentialDetail\) => bundlesRead === 'read' && bundleKeys\.has\(credKey\(c\)\) && !enrollWrite\[credKey\(c\)\]/);
  assert.match(sae, /const write = addBundle\(kind, c\.name, c\.topics, c\.slug \|\| undefined\);/);
  assert.match(sae, /if \(state === 'pending'\) return;/);
  assert.match(sae, /confirmDialog\(\n\s*`Unenroll from \$\{c\.name\}\?`,\n\s*`This takes the \$\{word\} off your enrollment list\. Its topics stay in your list, and progress already earned is kept\.`,/);
  const store = read('src/features/enrollment/enrolledBundlesStore.ts');
  assert.match(store, /export function addBundle\(kind: BundleKind, name: string, topics: number\[\], slug\?: string\): Promise<boolean> \{/);
  assert.match(store, /return store\.mutate\(\(list\) => \(list\.some\(\(b\) => b\.key === key\) \? list : \[\.\.\.list, entry\]\)\);/);
});

test('cross-area (profile): the thumbnail’s enrolled border waits for the bundle read', () => {
  assert.match(sae, /const bundlesRead = useBundlesReadState\(\);/);
  assert.match(sae, /<View style=\{\[styles\.thumb, isCredEnrolled\(c\) && \{ borderColor: accent \}\]\}>/);
});

/* ── R14. Enrollment selection head drops the total ───────────────────────── */
test('R14 requirementSummary says "n complete", never "n of m complete"', () => {
  const enr = read('src/screens/enrollment/EnrollmentScreen.tsx');
  const fn = enr.slice(enr.indexOf('const requirementSummary = '), enr.indexOf('const requirementRows = '));
  assert.match(fn, /return '— complete';/);
  assert.match(fn, /return `\$\{done\} complete`;/);
  assert.doesNotMatch(fn, / of \$\{all\.length\}/);
});

/* ── Checker B (2026-12-02) additions ─────────────────────────────────────── */
test('R6 Scenarios RESET also zeroes the pace bar’s answered count (no 240 Q/min at 0:01)', () => {
  const sc = read('src/screens/study/ScenariosScreen.tsx');
  assert.match(sc, /paceBaseRef\.current = \{ round: activeRoundRef\.current, count: answeredInRoundRef\.current \};/);
  assert.match(sc, /paceBaseRef\.current\.round === activeRound\n\s*\? Math\.max\(0, answeredInRound - paceBaseRef\.current\.count\)\n\s*: answeredInRound;/);
  const bar = sc.slice(sc.indexOf('<PaceTimerBar'), sc.indexOf('/>', sc.indexOf('<PaceTimerBar')));
  assert.match(bar, /answered=\{paceAnswered\}/);
});

test('R5 one kept topic reads in the singular', () => {
  const one = { removeOwn: [], removeCoreq: [], goingCount: 0, coreqGoingCount: 0, keptAlways: 1, keptShared: 0, keptRequired: 0 };
  assert.equal(plan.wholeRemovalBody('program', one), 'This removes the program from your enrollment list. 1 topic stays in your list: a topic that is always part of your list.');
});

test('R12 (Awards Certificates / Programs) ENROLLED ✓ only from the save result, confirm before unenrolling', () => {
  const aw = read('src/screens/awards/AwardsScreen.tsx');
  const fn = aw.slice(aw.indexOf('const isCredEnrolled = useCallback('), aw.indexOf('STUDY NOW / GO TO MY ENROLLMENTS — the two onward doors'));
  assert.match(fn, /\(c: CredentialDetail\) => bundlesRead === 'read' && bundleKeys\.has\(credKey\(c\)\) && !enrollWrite\[credKey\(c\)\]/);
  assert.match(fn, /if \(bundlesRead !== 'read'\) return;/);
  assert.match(fn, /if \(state === 'pending'\) return;/);
  assert.match(fn, /if \(bundleKeys\.has\(key\) && state !== 'failed'\) \{/);
  assert.match(fn, /confirmDialog\(\n\s*`Unenroll from \$\{c\.name\}\?`,\n\s*`This takes the \$\{word\} off your enrollment list\. Its topics stay in your list, and progress already earned is kept\.`,\n\s*'Unenroll',/);
  assert.match(fn, /const write = addBundle\(kind, c\.name, c\.topics, c\.slug \|\| undefined\);/);
  assert.match(fn, /if \(!ok\) return \{ \.\.\.m, \[key\]: 'failed' \};/);
  // the one-tap unenroll is gone
  assert.doesNotMatch(fn, /\n\s*removeBundle\(credKey\(c\)\);/);
  assert.match(aw, /import \{ confirmDialog \} from '\.\.\/\.\.\/lib\/confirm';/);
});
