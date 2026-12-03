/**
 * Comp A's reply to the toddler server items (2026-12-02), wired app-side.
 *
 *  1. `server_now` is live on the three start answers; the SUBMIT answers do
 *     not carry it, so the lockout countdown (quiz Results) and the "Locked
 *     until" time (Final Exam result) reuse the offset measured at the start.
 *  2. The Audio Fundamentals banner comes back on a new phone from the
 *     learner's own saved credit row (student_achievement_progress, achievement
 *     acc16ff3-…, status 'complete'), which never goes back; mark_lab_complete's
 *     flag can turn false after a lab is added, so it may only turn `af` ON.
 *  3. global_sequence is unique only within one curriculum version (a draft
 *     exists): the gs→id lookups filter on the active version.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');

// The clock helpers alone (attemptDraft also imports storage; same pattern as
// test/toddler3_study_20261202).
const draftSrc = read('src/features/assess/attemptDraft.ts');
const clockJs = ts.transpileModule(draftSrc.slice(draftSrc.indexOf('export const SERVER_NOW_FIELD')), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const clockMod: Record<string, any> = {};
new Function('exports', clockJs)(clockMod);
const { deviceDeadlineMs, toDeviceMs, toServerMs, serverClockOffsetMs } = clockMod;
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('1. lockouts run on the server clock measured at the start', () => {
  it('toDeviceMs is the inverse of toServerMs; no offset changes nothing', () => {
    assert.equal(toDeviceMs(1_000_000, undefined), 1_000_000);
    assert.equal(toDeviceMs(1_000_000, 0), 1_000_000);
    assert.equal(toDeviceMs(toServerMs(123_456, 90_000), 90_000), 123_456);
    // A phone 5 minutes slow (server = phone + 300 s): a lockout ending at
    // server 12:15 ends at phone 12:10.
    const lock = Date.parse('2026-12-03T12:15:00.000Z');
    assert.equal(toDeviceMs(lock, 300_000), Date.parse('2026-12-03T12:10:00.000Z'));
  });

  it('Comp A\'s live format ("…Z" with milliseconds) is read', () => {
    const sent = Date.parse('2026-12-03T02:38:10.000Z');
    const back = sent + 200;
    // Server inside the round trip: no correction.
    assert.equal(serverClockOffsetMs('2026-12-03T02:38:10.100Z', sent, back), 0);
    // Phone 60 s slow: positive offset, deadline moves earlier on the phone clock.
    const off = serverClockOffsetMs('2026-12-03T02:39:10.987Z', sent, back);
    assert.equal(off, Date.parse('2026-12-03T02:39:10.987Z') - back);
    assert.ok(deviceDeadlineMs('2026-12-03T02:38:00.000Z', 600, off) < deviceDeadlineMs('2026-12-03T02:38:00.000Z', 600, 0));
  });

  it('both result screens receive the attempt\'s offset and use it', () => {
    const quiz = code('src/screens/quiz/QuizScreen.tsx');
    assert.equal((quiz.match(/clockOffsetMs: payload\.clock_offset_ms/g) ?? []).length, 2, 'Results and the Celebration hand-off');
    assert.match(code('src/screens/exam/FinalExamScreen.tsx'), /replace\('FinalExamResult', \{[\s\S]*?clockOffsetMs: payload\.clock_offset_ms/);
    const results = code('src/screens/results/ResultsScreen.tsx');
    assert.match(results, /useLockoutCountdown\(result\.lockout_until, route\.params\.clockOffsetMs\)/);
    assert.match(results, /toDeviceMs\(ms, clockOffsetMs\) - Date\.now\(\)/);
    const exam = code('src/screens/exam/FinalExamResultScreen.tsx');
    assert.match(exam, /fmtLockout\(result\.lockout_until, clockOffsetMs\)/);
    assert.match(exam, /new Date\(toDeviceMs\(serverMs, clockOffsetMs\)\)/);
    const types = code('src/navigation/types.ts');
    assert.equal((types.match(/clockOffsetMs\?: number;/g) ?? []).length, 2);
  });
});

describe('2. the Fundamentals banner comes back from the saved credit row', () => {
  const s = code('src/features/lab/labCompletion.ts');
  it('reads the learner\'s own progress row (named owner) for the AF topic; labCompletion does not import it', () => {
    const r = code('src/features/lab/FundamentalsCreditBanner.tsx');
    assert.match(r, /AF_CREDIT_ACHIEVEMENT_ID = 'acc16ff3-2dfe-4646-8516-14d0636d9c86'/);
    assert.match(r, /from\('student_achievement_progress'\)\s*\.select\('status'\)\s*\.eq\('user_id', userId\)\s*\.eq\('achievement_id', AF_CREDIT_ACHIEVEMENT_ID\)/);
    assert.match(r, /r\?\.status === 'complete'/);
    assert.match(r, /if \(error \|\| !Array\.isArray\(data\)\) return null;/, 'a failed read is not "not earned"');
    assert.doesNotMatch(s, /myUserRow/, 'labCompletion (start graph) does not import the reader');
    const b = code('src/features/lab/FundamentalsCreditBanner.tsx');
    assert.match(b, /if \(!earned\) void restoreAfCredit\(readAfCreditEarned\);/);
  });
  it('the store only turns af ON, once per account, fenced by the account generation', () => {
    const fn = s.slice(s.indexOf('let afRestoredGen'), s.indexOf('export type LabServerRead'));
    assert.match(fn, /gen !== completionGen \|\| earned === null/);
    assert.match(fn, /v\.af \? v : \{ \.\.\.v, af: true \}/);
    assert.doesNotMatch(fn, /af: false/);
    assert.match(fn, /onSessionCarrySettled\(\(\) => \{\s*if \(afReader\) void runAfRestore\(afReader\);\s*\}\);/);
  });
  it('mark_lab_complete\'s flag can turn af on, never off', () => {
    assert.match(s, /af: af === true \|\| v\.af/);
    assert.doesNotMatch(s, /typeof af === 'boolean' \? af : v\.af/);
  });
});

describe('4. a guest on a free topic is told to sign in, not to join', () => {
  it('the MISTAKES side has a guest branch, fed at every levelText call', () => {
    const s = code('src/screens/study/FlashcardsScreen.tsx');
    assert.match(s, /function levelText\(item: GlossaryItem, level: number, gate: MemberGate, guest = false\)/);
    assert.match(s, /: guest\s*\?[^`]{0,200}`\(Common-mistakes notes show once you sign in — here is the definition\.\)\\n\\n\$\{item\.definition\}`\s*: memberOnly\('Common-mistakes notes'\)/);
    assert.match(s, /const guestWords = useGuestWording\(\)\.guest;/);
    const calls = s.match(/levelText\(card, [a-z0-9]+, memberGate(, guestWords)?\)/g) ?? [];
    assert.ok(calls.length >= 5);
    for (const c of calls) assert.match(c, /guestWords/, c);
  });
});

describe('3. gs → topic lookups use the active curriculum version', () => {
  it('curriculumStats and the dashboard filter on V3_CURRICULUM_VERSION_ID', () => {
    assert.match(
      code('src/features/curriculum/curriculumStats.ts'),
      /\.eq\('curriculum_version_id', V3_CURRICULUM_VERSION_ID\)\s*\.in\('global_sequence'/,
    );
    // The dashboard API is on the app-start graph, so it carries the id inline.
    const dash = code('src/features/dashboard/api.ts');
    assert.match(dash, /\.eq\('curriculum_version_id', ACTIVE_CURRICULUM_VERSION_ID\)\s*\.in\('global_sequence'/);
    const ID = 'a7c1f2e0-9b34-4d55-8e21-0c4f6a9b1d72';
    assert.match(read('src/data/v3Curriculum.ts'), new RegExp(`V3_CURRICULUM_VERSION_ID = '${ID}'`));
    assert.match(dash, new RegExp(`const ACTIVE_CURRICULUM_VERSION_ID = '${ID}'`), 'the two copies agree');
  });
});
