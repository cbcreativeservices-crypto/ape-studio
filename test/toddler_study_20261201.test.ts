/**
 * Toddler pass 1, area #3 study (2026-12-01 night). One block per fix.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

/** The text of a `const name = useCallback(...)` block, up to its closing deps. */
function callback(src: string, name: string): string {
  const start = src.indexOf(`const ${name} = useCallback(`);
  assert.ok(start >= 0, `${name} not found`);
  const end = src.indexOf('\n  }, [', start);
  assert.ok(end > start, `${name} has no end`);
  return src.slice(start, end);
}

/* ── 1. Final Exam multi_select: the quiz twin's latch (2026-11-05) ─────────── */
const exam = read('src/screens/exam/FinalExamScreen.tsx');

test('exam confirmMulti is single-fire: refuses a latched press, then latches before recording', () => {
  const body = callback(exam, 'confirmMulti');
  const guard = body.search(/if \([^)]*pickedRef\.current[^)]*\) return;/);
  const latch = body.indexOf('pickedRef.current = true;');
  const record = body.indexOf('recordAndAdvance(');
  assert.ok(guard >= 0, 'confirmMulti must return when pickedRef is set');
  assert.ok(latch > guard, 'confirmMulti must set pickedRef after the guard');
  assert.ok(record > latch, 'the latch must be set before the answer is recorded');
  assert.ok(body.indexOf('multiSel.size === 0') < latch, 'an empty Confirm must not close the latch');
});

test('exam toggleMulti is dead once the answer is confirmed', () => {
  const body = callback(exam, 'toggleMulti');
  const guard = body.indexOf('if (pickedRef.current) return;');
  assert.ok(guard >= 0 && guard < body.indexOf('setMultiSel('), 'toggleMulti must refuse after Confirm');
});

/* ── 2. Flashcards: a shake never marks the card under the linked-term viewer ─ */
const flash = read('src/screens/study/FlashcardsScreen.tsx');

test('flashcards shake yields to the linked-term viewer, like the swipes', () => {
  const at = flash.indexOf('useShake(');
  assert.ok(at > 0, 'useShake call not found');
  const body = flash.slice(at, flash.indexOf('toggleKnown()', at));
  assert.match(body, /if \(!card \|\| stateRef\.current\.linkedOpen\) return;/);
});

/* ── 3. Explore hero: the glossary total is the searchable-names count only ── */
const curriculum = read('src/screens/curriculum/CurriculumScreen.tsx');

test('the Academy at a Glance glossary figure never falls back to the cards-only count', () => {
  assert.match(curriculum, /hero=\{\{ id: 'terms', value: academy\.terms \}\}/);
  assert.doesNotMatch(curriculum, /academy\.terms \?\? stats\.totalTerms/);
});

/* ── 4. Enrollments: an unread list is never counted as 0 / "No terms yet" ─── */
const enroll = read('src/screens/enrollment/EnrollmentScreen.tsx');

test('deck chips show a dash, not 0, until the enrollments are read', () => {
  assert.match(enroll, /label: `\$\{enrollRead === 'read' \? enrolled\.length : '—'\} Topics`/);
  assert.match(enroll, /enrollRead === 'read' \? `\$\{enrolledProgramCount\} Program/);
  assert.match(enroll, /enrollRead === 'read' \? `\$\{enrolledCertCount\} Certificate/);
  // Pass 2 (2026-12-02): loading counts as unknown too — see toddler2_study.
  assert.match(enroll, /`\$\{starredCountKnown \? starredTerms\.size : '—'\} Custom List`/);
});

test('the MY CUSTOM LIST panel says "could not be read", never "No terms yet", for an unreadable list', () => {
  assert.match(enroll, /const starredUnreadable = useTermListUnreadable\('starred'\);/);
  const panel = enroll.slice(enroll.indexOf('<View style={styles.customPanel}>'));
  const unreadable = panel.indexOf('{starredUnreadable ? (');
  const empty = panel.indexOf('starredTerms.size === 0 ? (');
  assert.ok(unreadable >= 0 && empty > unreadable, 'the unreadable branch must come before the empty one');
  assert.match(panel.slice(unreadable, empty), /couldn’t be read on this device just now/);
});

test('the Final Exam tap lists outstanding requirements only from READ progress', () => {
  assert.match(enroll, /const progressRead = reqRows\.every\(\(r\) => prog\.has\(r\.gs\)\);/);
  assert.match(enroll, /const outstanding = progressRead \? reqRows\.filter\(\(r\) => pctFor\(r\.gs\) < 100\) : \[\];/);
});

/* ── 5. Slug backfill: once per ACCOUNT per session ────────────────────────── */
const backfill = read('src/features/enrollment/bundleSlugBackfill.ts');

test('the account wipe sends the slug backfill back to idle, and a stale run marks nothing done', () => {
  assert.match(backfill, /registerLocalStoreReset\(\(\) => \{\n  generation\+\+;\n  inFlight = null;\n  setState\('idle'\);\n\}\);/);
  assert.match(backfill, /if \(gen !== generation\) return; \/\/ the account changed meanwhile\n      setBundleSlugs\(/);
  assert.match(backfill, /finally \{\n      if \(gen === generation\) \{\n        inFlight = null;\n        setState\('done'\);/);
});

/* ── 6. Scenario round report: the WHOLE answer for multi / sequencing ─────── */
import ts from 'typescript';
const scen = read('src/features/study/scenarioHomework.ts');

test('a missed multi_select or sequencing scenario reports every correct option, in order', () => {
  const start = scen.indexOf('export function buildRoundReport(');
  const end = scen.indexOf('\n}\n', start);
  assert.ok(start >= 0 && end > start, 'buildRoundReport not found');
  const js = ts.transpileModule(scen.slice(start, end + 2).replace('export function', 'function'), {
    compilerOptions: { target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const build = new Function(`${js}; return buildRoundReport;`)() as (
    r: number,
    q: unknown[],
    a: Record<string, { round: number; correct: boolean }>,
  ) => { missed: { answer: string }[] };
  const q = (id: string, correct: string[]) => ({ id, prompt: id, media: null, type: 'mc', options: correct, correct, explanation: '', term: null, category: null });
  const r = build(1, [q('mc', ['Gain']), q('multi', ['Phase', 'Polarity']), q('seq', ['Mute', 'Patch', 'Unmute'])], {});
  assert.deepEqual(r.missed.map((m) => m.answer), ['Gain', 'Phase, Polarity', 'Mute, Patch, Unmute']);
});

/* ── 7. Quiz / Final Exam header: the countdown stays on screen at large text ─ */
test('the quiz and exam headers let the counter wrap and never shrink the clock', () => {
  for (const p of ['src/screens/quiz/QuizScreen.tsx', 'src/screens/exam/FinalExamScreen.tsx']) {
    const src = read(p);
    assert.match(src, /headerLeft: \{ flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 \}/, p);
    assert.match(src, /headerCounter: \{ flexShrink: 1,/, p);
    assert.match(src, /timer: \{\n    flexShrink: 0,/, p);
  }
});

test('the selection head shows a dash for an unread topics / custom-list count', () => {
  const sel = read('src/screens/enrollment/EnrollmentSelection.tsx');
  assert.match(sel, /countUnknown\?: boolean;/);
  assert.match(sel, /\{card\.countUnknown\n\s+\? `— \$\{isCustom \? 'terms' : 'topics'\}`/);
  assert.match(enroll, /topicCount: enrolled\.length,\n\s+countUnknown: enrollRead !== 'read',/);
  assert.match(enroll, /topicCount: starredTerms\.size,\n\s+countUnknown: !starredCountKnown,/);
});
